import { personFromText, parseLinkedInText, buildInferences, emptyFacts, findMarkets } from './extract.js';
import { findMyPerson } from './match.js';
import { createPerson, sanitizePerson, initials, firstName } from './model.js';
import { DEMO_PROFILES } from './demo-data.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'swt.people.v1', ME_KEY = 'swt.me.v1';

// ---------- State ----------
let people = load();
let meId = safeGet(ME_KEY);
if (!people.some((p) => p.id === meId)) meId = null;

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode: in-memory only */ } }
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw).map(sanitizePerson); } catch { /* ignore */ }
  return demoPeople();
}
function demoPeople() {
  return DEMO_PROFILES.map((d, i) => {
    const p = personFromText(d.text, { isDemo: true, sourceType: 'demo' });
    p.id = 'demo_' + i;
    p.current = { ...p.current, ...d.current };
    return p;
  });
}
function save() { safeSet(KEY, JSON.stringify(people)); safeSet(ME_KEY, meId); render(); }

// ---------- Rendering ----------
const PALETTE = [['#ff6b5b', '#ff4f8b'], ['#8b5cf6', '#6366f1'], ['#06b6d4', '#3b82f6'], ['#10b981', '#06b6d4'], ['#f59e0b', '#ef4444'], ['#ec4899', '#8b5cf6']];
function avatar(p, cls = '') {
  const name = p.facts.name || '?';
  if (p.facts.photo) return `<div class="avatar ${cls}" style="background-image:url('${esc(p.facts.photo)}')" aria-label="${esc(name)}"></div>`;
  const h = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length;
  return `<div class="avatar ${cls}" style="background:linear-gradient(135deg,${PALETTE[h][0]},${PALETTE[h][1]})" aria-hidden="true">${esc(initials(name))}</div>`;
}
const roleLine = (p) => [p.facts.currentRole, p.facts.company].filter(Boolean).join(' @ ') || p.facts.headline || '';
const firstSentence = (t) => (t || '').split(/(?<=[.!?])\s|\n/)[0];
const dd = (v) => (v ? esc(v) : '<span class="none">Not given</span>');

function render() {
  $('#count').textContent = `· ${people.length} ${people.length === 1 ? 'person' : 'people'}`;
  $('#whoRow').innerHTML = people.length
    ? people.map((p) => `<button class="who-chip" role="radio" aria-checked="${p.id === meId}" data-me="${p.id}">${avatar(p)}<span>${esc(p.facts.name || 'Unnamed')}</span></button>`).join('')
    : '<p class="hint">Add at least two people to start.</p>';
  const me = people.find((p) => p.id === meId);
  $('#findBtn').disabled = !me || people.length < 2;
  $('#findSub').textContent = !me ? 'Pick yourself above first' : people.length < 2 ? 'Add at least one more person' : `as ${me.facts.name} · scanning ${people.length - 1} ${people.length - 1 === 1 ? 'person' : 'people'}`;

  $('#grid').innerHTML = people.length ? people.map(cardHTML).join('') : '<div class="empty">No one here yet. Click <b>+ Add person</b> and paste a LinkedIn profile.</div>';
}

function cardHTML(p) {
  const f = p.facts, inf = buildInferences(p);
  const summary = f.headline && f.headline !== roleLine(p) ? f.headline : firstSentence(f.about);
  const exp = f.skills.length
    ? f.skills.slice(0, 4).map((s) => `<span class="chip">${esc(s)}</span>`).join('')
    : inf.expertise.slice(0, 3).map((e) => `<span class="chip" title="${esc(e.evidence)}">${esc(e.label)} <span class="pill inferred">inferred</span></span>`).join('');
  return `<article class="card ${p.id === meId ? 'me' : ''}">
    ${p.isDemo ? '<span class="demo-badge" title="Fictional demo profile">DEMO · FICTIONAL</span>' : ''}
    <div class="card-top">${avatar(p)}<div><h3>${esc(f.name || 'Unnamed')}</h3><div class="role">${esc(roleLine(p)) || '<i>Role not in profile</i>'}</div></div></div>
    ${summary ? `<p class="summary">${esc(summary)}</p>` : ''}
    ${exp ? `<div class="chips">${exp}</div>` : ''}
    <dl class="kv">
      <dt>Current goal</dt><dd>${dd(p.current.workingOn)}</dd>
      <dt>Needs</dt><dd>${dd(p.current.needHelp)}</dd>
      <dt>Can help with</dt><dd>${dd(p.current.canHelp)}</dd>
      ${f.linkedinUrl ? `<dt>LinkedIn</dt><dd><a href="${esc(f.linkedinUrl)}" target="_blank" rel="noopener noreferrer">Profile ↗</a></dd>` : ''}
    </dl>
    <div class="card-actions">
      <button class="btn sm ${p.id === meId ? 'primary' : ''}" data-me="${p.id}">${p.id === meId ? '✓ This is me' : 'This is me'}</button>
      <button class="btn sm ghost" data-edit="${p.id}">Edit</button>
      <button class="btn sm ghost" data-del="${p.id}">Remove</button>
    </div>
  </article>`;
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-me],[data-edit],[data-del],[data-open-match]');
  if (!t) return;
  if (t.dataset.me) { meId = t.dataset.me; save(); }
  else if (t.dataset.edit) openEditor(people.find((p) => p.id === t.dataset.edit));
  else if (t.dataset.del) {
    const p = people.find((x) => x.id === t.dataset.del);
    if (confirm(`Remove ${p.facts.name || 'this person'}?`)) { people = people.filter((x) => x !== p); if (meId === p.id) meId = null; save(); }
  } else if (t.dataset.openMatch) showMatch(t.dataset.openMatch);
});

// ---------- Data menu ----------
$('#dataBtn').onclick = () => { $('#dataMenu').hidden = !$('#dataMenu').hidden; };
$('#dataMenu').onclick = (e) => {
  const act = e.target.dataset.act; $('#dataMenu').hidden = true;
  if (act === 'export') {
    const blob = new Blob([JSON.stringify(people, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'should-we-talk-people.json' });
    a.click(); URL.revokeObjectURL(a.href);
  } else if (act === 'import') $('#importFile').click();
  else if (act === 'clear-demo') { people = people.filter((p) => !p.isDemo); if (!people.some((p) => p.id === meId)) meId = null; save(); toast('Demo people removed'); }
  else if (act === 'reset' && confirm('Replace everyone with the fictional demo data?')) { people = demoPeople(); meId = null; save(); }
};
$('#importFile').onchange = async (e) => {
  try {
    const arr = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(arr)) throw new Error('Expected a list of people');
    const incoming = arr.map(sanitizePerson);
    people = [...people.filter((p) => !incoming.some((q) => q.id === p.id)), ...incoming];
    save(); toast(`Imported ${incoming.length}`);
  } catch (err) { alert('Could not import: ' + err.message); }
  e.target.value = '';
};

// ---------- Add / edit ----------
const dlg = $('#personDlg');
let draft = null; // Person being edited
let activeTab = 'paste';

$('#addBtn').onclick = () => openEditor(null);
function openEditor(person) {
  draft = person ? structuredClone(person) : null;
  $('#dlgTitle').textContent = person ? `Edit ${person.facts.name || 'person'}` : 'Add a person';
  $('#pasteText').value = ''; $('#urlInput').value = ''; $('#urlNotice').hidden = true; $('#srcErr').hidden = true; $('#revErr').hidden = true;
  $('#dropText').textContent = 'Drop the PDF here, or click to choose';
  setTab('paste');
  if (person) showReview(); else { $('#stepSource').hidden = false; $('#stepReview').hidden = true; }
  dlg.showModal();
}
function setTab(t) {
  activeTab = t;
  $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $$('.tab-body').forEach((b) => { b.hidden = b.dataset.body !== t; });
  $('#extractBtn').textContent = t === 'url' ? 'Save URL & continue →' : 'Extract profile →';
}
$$('.tabs button').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });

const LINKEDIN_RE = /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub)\/[^\s/]+\/?/i;
let pendingUrl = '';
$('#extractBtn').onclick = () => {
  const err = (m) => { $('#srcErr').textContent = m; $('#srcErr').hidden = !m; };
  err('');
  if (activeTab === 'url') {
    const u = $('#urlInput').value.trim();
    if (!LINKEDIN_RE.test(u)) return err('That doesn\'t look like a LinkedIn profile URL (https://www.linkedin.com/in/…).');
    pendingUrl = u;
    $('#urlNotice').hidden = false;
    setTab('paste'); $('#urlNotice').hidden = false;
    toast('URL saved — now paste the profile text');
    $('#pasteText').focus();
    return;
  }
  const text = $('#pasteText').value.trim();
  if (text.length < 15) return err(activeTab === 'pdf' ? 'Upload a PDF first.' : 'Paste some profile text first.');
  const p = personFromText(text, { linkedinUrl: pendingUrl, sourceType: activeTab === 'pdf' ? 'pdf' : 'paste' });
  if (draft) { p.id = draft.id; p.current = draft.current; p.isDemo = false; }
  draft = p;
  showReview();
};
$('#manualBtn').onclick = () => {
  draft = createPerson({ facts: { linkedinUrl: pendingUrl || $('#urlInput').value.trim() }, source: { type: pendingUrl ? 'url-only' : 'manual' } });
  showReview();
};
$('#backBtn').onclick = () => { $('#stepSource').hidden = false; $('#stepReview').hidden = true; };

const form = $('#personForm');
const FIELDS = ['name', 'headline', 'currentRole', 'company', 'location', 'industry', 'linkedinUrl', 'about'];
function showReview() {
  $('#stepSource').hidden = true; $('#stepReview').hidden = false;
  const f = draft.facts;
  FIELDS.forEach((k) => { form.elements[k].value = f[k] || ''; });
  form.elements.skills.value = f.skills.join(', ');
  ['workingOn', 'needHelp', 'canHelp'].forEach((k) => { form.elements[k].value = draft.current[k] || ''; });
  const list = (label, arr, fmt = (x) => x) => (arr?.length ? `<div class="fact-list"><b>${label}</b><ul>${arr.slice(0, 8).map((x) => `<li>${esc(fmt(x))}</li>`).join('')}</ul></div>` : '');
  $('#factLists').innerHTML =
    list('Experience (found in text)', f.experience, (e) => `${e.title}${e.company ? ' @ ' + e.company : ''} · ${e.dates}${e.current ? ' (current)' : ''}`) +
    list('Education', f.education) + list('Projects', f.projects) + list('Communities', f.communities) +
    list('Speaking / activity', f.activity) + list('Markets / places mentioned', f.markets) + list('Languages', f.languages) + list('Certifications', f.certifications) ||
    '<p class="help">No experience, education or other sections were found in the text.</p>';
  $('#photoPreview').outerHTML = avatar(draft, 'lg').replace('class="avatar lg"', 'class="avatar lg" id="photoPreview"');
  refreshInferences();
}
function readForm() {
  const p = structuredClone(draft);
  FIELDS.forEach((k) => { p.facts[k] = form.elements[k].value.trim(); });
  p.facts.skills = form.elements.skills.value.split(',').map((s) => s.trim()).filter(Boolean);
  ['workingOn', 'needHelp', 'canHelp'].forEach((k) => { p.current[k] = form.elements[k].value.trim(); });
  // Keep markets in sync with any location typed by hand.
  p.facts.markets = [...new Set([...findMarkets([p.facts.location, p.facts.rawText].join('\n'))])];
  return p;
}
function refreshInferences() {
  const inf = buildInferences(readForm());
  const sec = (title, items) => (items.length ? `<h4>${title}</h4><ul>${items.map((i) => `<li>${esc(i.label)} <small>— ${esc(i.evidence)}</small></li>`).join('')}</ul>` : '');
  $('#inferPanel').innerHTML =
    sec('Role type', inf.archetypes.map((a) => ({ label: a.label, evidence: `“${a.evidence}”` }))) +
    (inf.industry ? sec('Likely industry', [inf.industry]) : '') +
    sec('Areas of expertise', inf.expertise) +
    sec('Appears able to help others with', inf.canHelpWith) +
    sec('Potential resources / network', inf.network) +
    sec('Possible needs (guess — not stated)', inf.possibleNeeds) || '<p>Not enough text to infer anything. That\'s fine — the three questions work on their own.</p>';
}
let infTimer;
form.addEventListener('input', () => { clearTimeout(infTimer); infTimer = setTimeout(refreshInferences, 250); });

$('#photoFile').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const img = await createImageBitmap(file);
  const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
  const s = Math.min(img.width, img.height);
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
  draft.facts.photo = c.toDataURL('image/jpeg', 0.85);
  $('#photoPreview').outerHTML = avatar(draft, 'lg').replace('class="avatar lg"', 'class="avatar lg" id="photoPreview"');
};

$('#saveBtn').onclick = () => {
  const p = sanitizePerson(readForm());
  if (!p.facts.name) { $('#revErr').textContent = 'A name is needed (type it if it wasn\'t found).'; $('#revErr').hidden = false; return; }
  p.isDemo = false;
  const i = people.findIndex((x) => x.id === p.id);
  if (i >= 0) people[i] = p; else people.push(p);
  if (!meId && people.length === 1) meId = p.id;
  pendingUrl = '';
  dlg.close(); save(); toast(`${p.facts.name} saved`);
};

// PDF / TXT upload
const drop = $('#drop');
['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
drop.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
$('#pdfFile').onchange = (e) => e.target.files[0] && handleFile(e.target.files[0]);

async function handleFile(file) {
  $('#dropText').textContent = `Reading ${file.name}…`;
  try {
    const text = /\.pdf$/i.test(file.name) || file.type === 'application/pdf' ? await pdfToText(file) : await file.text();
    if (text.trim().length < 15) throw new Error('No readable text found (scanned image PDFs are not supported — paste the text instead).');
    $('#pasteText').value = text;
    $('#dropText').textContent = `✓ ${file.name} read (${text.length.toLocaleString()} characters)`;
    $('#extractBtn').click();
  } catch (err) {
    $('#dropText').textContent = 'Could not read that file';
    $('#srcErr').textContent = err.message; $('#srcErr').hidden = false;
  }
}
let pdfjsReady;
function loadPdfJs() {
  pdfjsReady ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.integrity = 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e';
    s.crossOrigin = 'anonymous';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = () => { pdfjsReady = null; rej(new Error('PDF reader could not load (offline?). Open the PDF, copy all text, and use "Paste profile text" instead.')); };
    document.head.appendChild(s);
  });
  return pdfjsReady;
}
async function pdfToText(file) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false /* CVE-2024-4367 */ }).promise;
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const { items } = await page.getTextContent();
    // Two-column LinkedIn PDFs: sidebar (left) first, then main column, each top-to-bottom.
    const width = page.getViewport({ scale: 1 }).width;
    const cols = [items.filter((i) => i.transform[4] < width * 0.33), items.filter((i) => i.transform[4] >= width * 0.33)];
    for (const col of cols) {
      let lastY = null, line = '';
      for (const it of col.sort((a, b) => b.transform[5] - a.transform[5] || a.transform[4] - b.transform[4])) {
        const y = Math.round(it.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 2) { out.push(line.trim()); line = ''; }
        line += (line && !line.endsWith(' ') ? ' ' : '') + it.str;
        lastY = y;
      }
      if (line.trim()) out.push(line.trim());
    }
  }
  return out.filter(Boolean).join('\n');
}

// ---------- FIND MY PERSON ----------
let lastResult = null;
$('#findBtn').onclick = runFind;
$('#closeResult').onclick = closeResult;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#result').hidden) closeResult(); });
function closeResult() { $('#result').hidden = true; document.body.style.overflow = ''; }

async function runFind() {
  const me = people.find((p) => p.id === meId);
  if (!me) return;
  const r = findMyPerson(me, people);
  lastResult = r;
  $('#result').hidden = false; document.body.style.overflow = 'hidden';
  $('#scan').hidden = false; $('#reveal').hidden = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lines = [`Reading ${r.scanned} ${r.scanned === 1 ? 'profile' : 'profiles'}…`, 'Matching what you need with what others know…',
    ...people.filter((p) => p.id !== me.id).slice(0, 4).map((p) => `Checking ${p.facts.name}…`), 'Weighing the evidence…'];
  for (const l of reduced ? [] : lines) { $('#scanText').textContent = l; await new Promise((res) => setTimeout(res, 380)); }
  $('#scan').hidden = true; $('#reveal').hidden = false;
  $('#result').scrollTop = 0;
  $('#reveal').innerHTML = r.top ? matchHTML(me, r.top, r, true) : noMatchHTML(me, r);
}

function showMatch(toId) {
  const me = people.find((p) => p.id === meId);
  const m = lastResult.ranked.find((x) => x.toId === toId);
  $('#reveal').innerHTML = matchHTML(me, m, lastResult, false);
  $('#result').scrollTop = 0;
}

const KIND = { fact: ['fact', 'From profile'], answer: ['answer', 'Their “right now” answer'], inference: ['inferred', 'Inferred'] };
function meter(m) {
  const n = m.strength === 'strong' ? (m.score > 2 ? 5 : m.score > 1.2 ? 4 : 3) : m.strength === 'possible' ? 2 : 0;
  return `<span class="meter" aria-label="${n} of 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
}
function helpList(items, emptyText) {
  if (!items.length) return `<p class="hint">${emptyText}</p>`;
  return `<ul class="help-list">${items.map((i) => `<li><b>${esc(i.text)}</b> ${i.weak ? '<span class="pill weak">weak evidence</span>' : ''}<p>${esc(i.detail)}</p></li>`).join('')}</ul>`;
}

function matchHTML(me, m, r, isTop) {
  const them = people.find((p) => p.id === m.toId);
  const tn = firstName(them.facts.name);
  const factCount = m.evidence.filter((e) => e.kind !== 'inference').length;
  const secondary = isTop ? secondaryHTML(r) : '';
  const label = isTop ? 'YOU SHOULD TALK TO' : m.strength === 'strong' ? 'YOU SHOULD ALSO TALK TO' : 'WORTH A HELLO — WEAK EVIDENCE';
  return `
  <div class="hero">
    <div class="eyebrow">${label}</div>
    <div class="pair">${avatar(me, 'xl')}<div class="spark">✦</div>${avatar(them, 'xl')}</div>
    <h2 class="big-name">${esc(them.facts.name)}</h2>
    <p class="big-role">${esc(roleLine(them))}</p>
    <span class="strength">${meter(m)} ${m.strength === 'strong' ? 'Strong match' : 'Possible match'} · ${factCount} pieces of evidence</span>
  </div>
  <div class="sec"><h3>WHY YOU TWO SHOULD TALK</h3>${m.headline ? `<p class="why-head">${esc(m.headline)}</p>` : ''}<p class="why">${esc(m.why)}</p></div>
  <div class="cols">
    <div class="sec"><h3>YOU CAN HELP ${esc(tn.toUpperCase())} WITH</h3>${helpList(m.youCanHelp, `Nothing specific found in the profiles — ask what ${tn} is stuck on.`)}</div>
    <div class="sec"><h3>${esc(tn.toUpperCase())} CAN HELP YOU WITH</h3>${helpList(m.theyCanHelp, 'Nothing specific found in the profiles.')}</div>
  </div>
  <div class="cols">
    <div class="sec"><h3>COMMON GROUND</h3>${m.commonGround.length ? `<div class="chips">${m.commonGround.map((c) => `<span class="chip">${esc(c.text)}${c.inferred ? ' <span class="pill inferred">inferred</span>' : ''}</span>`).join('')}</div>` : '<p class="hint">None found in the profiles.</p>'}</div>
    <div class="sec"><h3>POTENTIAL OPPORTUNITY <span class="pill inferred">inferred</span></h3><p>${esc(m.opportunity?.text || 'Not enough evidence to suggest one.')}</p></div>
  </div>
  <div class="sec"><h3>WHAT TO TALK ABOUT</h3><ol class="topics">${m.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
  <div class="sec opener-sec"><div class="row"><h3>SKIP THE SMALL TALK</h3><button class="btn sm" id="copyOpener">Copy</button></div><p class="opener" id="openerText">“${esc(m.opener)}”</p></div>
  <div class="sec">
    <details class="evidence"><summary>Show the evidence (${m.evidence.length}) — every claim traced to a source</summary>
      <ul class="ev-list">${m.evidence.map((e) => `<li><span class="pill ${KIND[e.kind][0]}">${e.person === them.facts.name && e.kind === 'answer' ? KIND.answer[1] : e.kind === 'answer' ? 'Your “right now” answer' : KIND[e.kind][1]}</span> <b>${esc(e.person)}</b> <small>· ${esc(e.source)}</small><br>“${esc(e.quote)}”</li>`).join('')}</ul>
    </details>
    ${m.caveats.length ? `<h3 style="margin-top:14px">CAVEATS</h3><ul class="caveats">${m.caveats.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
  </div>
  ${secondary}
  <div class="result-actions">
    ${isTop ? '' : `<button class="btn" id="backTop">← Back to my top match</button>`}
    <button class="btn primary" id="doneBtn">Done</button>
  </div>`;
}

function secondaryHTML(r) {
  const defs = [['collaboration', 'BEST COLLABORATION'], ['knowledge', 'BEST KNOWLEDGE EXCHANGE'], ['unexpected', 'MOST UNEXPECTED MATCH']];
  const cards = defs.filter(([k]) => r.secondary[k]).map(([k, title]) => {
    const m = r.secondary[k], p = people.find((x) => x.id === m.toId);
    return `<button class="mini" data-open-match="${m.toId}"><div class="k">${title}</div><div class="n">${esc(p.facts.name)}</div><p>${esc(m.headline || m.why)}</p></button>`;
  });
  if (!cards.length) return '<div class="sec"><h3>MORE MATCHES</h3><p class="hint">No other connection has enough evidence to recommend.</p></div>';
  return `<div class="sec" style="background:none;border:0;padding:0"><h3>ALSO WORTH YOUR TIME</h3><div class="secondary">${cards.join('')}</div></div>`;
}

function noMatchHTML(me, r) {
  const tips = [];
  if (!r.hasOwnAnswers) tips.push('Answer the three “right now” questions on your profile — what you need today matters more than your LinkedIn history.');
  tips.push('Add more attendees: the more people in the room, the better the odds.');
  const closest = r.closest;
  const cp = closest && people.find((p) => p.id === closest.toId);
  return `
  <div class="hero nomatch">
    <div class="eyebrow">RESULT FOR ${esc((me.facts.name || '').toUpperCase())}</div>
    <h2 class="big-name">NO STRONG MATCH YET</h2>
    <p class="big-role">We checked ${r.scanned} ${r.scanned === 1 ? 'person' : 'people'} and won't invent a reason to talk.</p>
  </div>
  ${r.lookalike ? `<div class="sec"><h3>LOOKS SIMILAR, ISN'T A MATCH</h3><p><b>${esc(r.lookalike.name)}</b> looks a lot like you on paper (${esc(r.lookalike.shared.join(', ') || 'similar background')}). But similarity isn't a reason to talk — neither profile shows one of you needing what the other has.</p></div>` : ''}
  ${cp ? `<div class="sec"><h3>CLOSEST POSSIBILITY <span class="pill weak">weak evidence</span></h3><p><b>${esc(cp.facts.name)}</b> — ${esc(closest.why)}</p><button class="btn sm" data-open-match="${cp.id}">See the thin evidence</button></div>` : ''}
  <div class="sec"><h3>TO GET A MATCH</h3><ul>${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
  <div class="result-actions"><button class="btn primary" id="doneBtn">Done</button></div>`;
}

$('#reveal').addEventListener('click', (e) => {
  if (e.target.id === 'doneBtn') closeResult();
  if (e.target.id === 'backTop') runFind();
  if (e.target.id === 'copyOpener') {
    const t = $('#openerText').textContent.replace(/^“|”$/g, '');
    navigator.clipboard?.writeText(t).then(() => toast('Opening line copied'), () => toast('Copy failed — select the text instead'));
  }
});

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2200);
}

render();
// Exposed for debugging / future integrations (e.g. an attendee API).
window.SWT = { get people() { return people; }, findMyPerson, parseLinkedInText, emptyFacts };
