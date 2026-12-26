// LinkedIn text -> structured Person facts, plus clearly-labelled inferences.
// Rule: a fact is only ever a string that literally appears in the source text.
import { TOPICS, MARKETS, ARCHETYPES, kwRegex, archetypeById } from './taxonomy.js';
import { createPerson } from './model.js';

const HEADERS = {
  about: ['about', 'summary'],
  experience: ['experience'],
  education: ['education'],
  skills: ['skills', 'top skills'],
  languages: ['languages'],
  certifications: ['certifications', 'licenses & certifications', 'licenses and certifications'],
  projects: ['projects'],
  volunteering: ['volunteering', 'volunteer experience'],
  honors: ['honors & awards', 'honors-awards', 'honours & awards', 'honors and awards'],
  publications: ['publications'],
  organizations: ['organizations', 'organisations'],
  interests: ['interests'],
  activity: ['activity'],
  featured: ['featured'],
  recommendations: ['recommendations'],
  contact: ['contact', 'contact info'],
  causes: ['causes'],
  courses: ['courses'],
};
const HEADER_LOOKUP = Object.fromEntries(Object.entries(HEADERS).flatMap(([k, v]) => v.map((h) => [h, k])));
const BODY_SECTIONS = new Set(['about', 'experience', 'activity', 'featured']);

const NOISE = [
  /^·?\s*(1st|2nd|3rd)(\s+degree connection)?$/i, /^\d+\+?\s+(connections|followers)$/i, /connections$/i, /followers$/i,
  /^(message|follow|connect|more|pending|show all.*|…?see more|see more|show more|show less|open to|add profile section|contact info|view profile)$/i,
  /^page \d+ of \d+$/i, /^endorsed by/i, /^\d+ endorsements?$/i, /^(he\/him|she\/her|they\/them)$/i, /^-+$/, /^•$/,
];

const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE_RANGE = new RegExp(`((${MONTH})\\s+)?(19|20)\\d{2}\\s*[-–—]\\s*(present|current|now|((${MONTH})\\s+)?(19|20)\\d{2})`, 'i');
const DURATION = /^(\d+\s+(yrs?|years?|mos?|months?)\s*)+$/i;
const EMP_TYPE = /\s*·\s*(full-time|part-time|self-employed|freelance|contract|internship|apprenticeship|seasonal)\s*$/i;
const ROLE_WORDS = /\b(founder|ceo|cto|coo|cfo|engineer|developer|manager|director|head|lead|consultant|designer|officer|president|partner|investor|analyst|specialist|organi[sz]er|marketing|sales|student|lecturer|professor|researcher|advisor|adviser|coach|owner|executive|associate|intern|at|of|and|&|\|)\b/i;

export function normaliseText(raw) {
  return String(raw || '')
    .replace(/\r/g, '')
    .replace(/[  ]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const isNoise = (l) => NOISE.some((re) => re.test(l));
const headerOf = (l) => HEADER_LOOKUP[l.toLowerCase().replace(/[:\s]+$/, '')] || null;

function looksLikeName(l) {
  if (!l || l.length > 40 || /\d|@|http|[|·,:]/.test(l)) return false;
  if (ROLE_WORDS.test(l)) return false;
  const words = l.split(/\s+/);
  return words.length >= 2 && words.length <= 5 && words.every((w) => /^[A-ZÀ-Ý][\p{L}'’.-]*$/u.test(w));
}
function looksLikeLocation(l) {
  if (!l || l.length > 80 || /[|@]|http/.test(l) || / at /i.test(l)) return false;
  const clean = l.replace(/·\s*contact info/i, '').trim();
  if (/\b(area|metropolitan|region)\b/i.test(clean)) return true;
  const hitsMarket = MARKETS.some(([name]) => kwRegex(name).test(clean));
  return hitsMarket && clean.split(/\s+/).length <= 8 && !ROLE_WORDS.test(clean.replace(/\b(and|of)\b/gi, ''));
}

export function splitSentences(text) {
  return String(text || '').split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 2);
}

// Parse "Key: value" lines (manual / demo format) as authoritative facts.
const LABELLED = {
  name: 'name', headline: 'headline', location: 'location', company: 'company', role: 'currentRole', 'current role': 'currentRole',
  industry: 'industry', linkedin: 'linkedinUrl', 'linkedin url': 'linkedinUrl', photo: 'photo',
};

export function parseLinkedInText(raw) {
  const text = normaliseText(raw);
  const facts = emptyFacts();
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l && !isNoise(l));

  // 1) Labelled lines ("Name: Jane Doe") win if present.
  const rest = [];
  for (const l of lines) {
    const m = l.match(/^([A-Za-z ]{2,14}):\s*(.+)$/);
    const key = m && LABELLED[m[1].toLowerCase().trim()];
    if (key) facts[key] = m[2].trim();
    else rest.push(l);
  }

  // 2) Split into sections.
  const sections = { intro: [] };
  const order = [];
  let cur = 'intro';
  for (const l of rest) {
    const h = headerOf(l);
    if (h) { cur = h; sections[cur] = sections[cur] || []; order.push(h); continue; }
    sections[cur].push(l);
  }

  // 3) Head block: web-paste has it in intro; PDF export puts it just before Summary/Experience.
  let head = sections.intro;
  if (!head.length) {
    const firstBody = order.find((s) => BODY_SECTIONS.has(s));
    const prev = firstBody ? order[order.indexOf(firstBody) - 1] : null;
    if (prev && sections[prev]) {
      const block = sections[prev];
      const nameIdx = findLastIndex(block, looksLikeName, Math.max(0, block.length - 6));
      if (nameIdx >= 0) { head = block.slice(nameIdx); sections[prev] = block.slice(0, nameIdx); }
    }
  }
  if (!facts.name) facts.name = head.find(looksLikeName) || '';
  const afterName = facts.name ? head.slice(Math.max(0, head.indexOf(facts.name) + 1)) : head;
  if (!facts.location) {
    const loc = afterName.find(looksLikeLocation);
    if (loc) facts.location = loc.replace(/·\s*contact info/i, '').trim();
  }
  if (!facts.headline) {
    const hl = afterName.filter((l) => l !== facts.location && !looksLikeLocation(l));
    facts.headline = hl[0] || '';
  }

  // 4) Sections.
  facts.about = (sections.about || []).join('\n');
  facts.experience = parseExperience(sections.experience || []);
  facts.education = cleanList(sections.education, 120).filter((l) => !DATE_RANGE.test(l) && !/^\(?\d{4}/.test(l));
  facts.skills = cleanList(sections.skills, 60).filter((l) => !/endorse|^\d+$/i.test(l));
  facts.languages = cleanList(sections.languages, 60);
  facts.certifications = cleanList(sections.certifications, 120).filter((l) => !/^issued/i.test(l));
  facts.projects = cleanList(sections.projects, 160).filter((l) => !DATE_RANGE.test(l));
  facts.communities = [...cleanList(sections.organizations, 120), ...cleanList(sections.volunteering, 120).filter((l) => !DATE_RANGE.test(l) && !DURATION.test(l))];
  facts.activity = cleanList([...(sections.activity || []), ...(sections.publications || []), ...(sections.honors || [])], 200);

  const current = facts.experience.filter((e) => e.current);
  if (!facts.currentRole && current[0]) facts.currentRole = current[0].title;
  if (!facts.company && current[0]) facts.company = current[0].company;
  if ((!facts.currentRole || !facts.company) && facts.headline) {
    const m = facts.headline.match(/^(.+?)\s+(?:at|@)\s+([^|,·]+)/i);
    if (m) { facts.currentRole ||= m[1].trim(); facts.company ||= m[2].trim(); }
  }

  // Communities + speaking also appear in free text; capture the literal sentences.
  const allSentences = splitSentences([facts.about, ...facts.experience.map((e) => e.description)].join('\n'));
  for (const s of allSentences) {
    if (/\b(member of|organi[sz]er of|co-organi[sz]e|ambassador|board of|chapter|volunteer)\b/i.test(s) && !facts.communities.includes(s)) facts.communities.push(s);
    if (/\b(speaker|spoke at|keynote|panel|podcast|webinar|tedx|published|author of)\b/i.test(s) && !facts.activity.includes(s)) facts.activity.push(s);
    if (/\b(launched|built|project)\b/i.test(s) && facts.projects.length < 6 && !facts.projects.includes(s)) facts.projects.push(s);
  }

  // Markets literally mentioned anywhere.
  facts.markets = findMarkets(text);
  facts.rawText = text;
  return facts;
}

function findLastIndex(arr, fn, min = 0) {
  for (let i = arr.length - 1; i >= min; i--) if (fn(arr[i])) return i;
  return -1;
}
function cleanList(arr, max) {
  return [...new Set((arr || []).map((l) => l.replace(/^[•\-–·]\s*/, '').trim()).filter((l) => l && l.length <= max && !DURATION.test(l)))];
}

export function parseExperience(lines) {
  const idx = lines.map((l, i) => (DATE_RANGE.test(l) ? i : -1)).filter((i) => i >= 0);
  const out = [];
  idx.forEach((i, n) => {
    const p1 = lines[i - 1] || '', p2 = lines[i - 2] || '', p3 = lines[i - 3] || '';
    let title, company;
    if (/^(self-employed|freelance|full-time|part-time|contract)$/i.test(p1)) { company = ''; title = p2; }
    else if (/·/.test(p1) || EMP_TYPE.test(p1)) { company = p1.replace(EMP_TYPE, '').split('·')[0].trim(); title = p2; }
    else { title = p1; company = DURATION.test(p2) ? p3 : p2; }
    if (company && DATE_RANGE.test(company)) company = '';
    const next = idx[n + 1] ?? lines.length + 2;
    const descLines = lines.slice(i + 1, Math.max(i + 1, next - 2)).filter((l) => !DURATION.test(l) && !looksLikeLocation(l));
    out.push({
      title: (title || '').replace(EMP_TYPE, '').trim(),
      company: (company || '').trim(),
      dates: lines[i].match(DATE_RANGE)[0],
      current: /present|current|now/i.test(lines[i]),
      description: descLines.join('\n'),
    });
  });
  return out;
}

export function findMarkets(text) {
  const found = new Map();
  const t = text.replace(/Northern Ireland/gi, 'N.I.');
  for (const [name, region] of MARKETS) {
    const re = kwRegex(name);
    const hay = name === 'Northern Ireland' ? text : t;
    if (re.test(hay) && !found.has(region)) found.set(region, name);
  }
  return [...found.entries()].map(([region, name]) => (region === name ? region : `${region} (${name})`));
}

export function emptyFacts() {
  return {
    name: '', headline: '', currentRole: '', company: '', location: '', industry: '', about: '', linkedinUrl: '', photo: '',
    experience: [], education: [], skills: [], languages: [], certifications: [], projects: [], communities: [], activity: [], markets: [],
    rawText: '',
  };
}

// ---------- Topic signals (shared by inferences + matching) ----------

export function snippetAround(text, kw, max = 140) {
  const sentences = splitSentences(text);
  const re = kwRegex(kw);
  const s = sentences.find((x) => re.test(x)) || text;
  return s.length > max ? s.slice(0, max - 1).trim() + '…' : s;
}

export function topicsIn(text) {
  const hits = [];
  if (!text) return hits;
  for (const t of TOPICS) {
    const kw = t.kw.find((k) => kwRegex(k).test(text));
    if (kw) hits.push({ topic: t.id, kw });
  }
  return hits;
}

const NEED_RE = /\b(looking for|seeking|searching for|hiring|we'?re hiring|raising|need|needs|would love (to meet|to connect|help)|open to (meeting|connecting)|want to meet|keen to (meet|connect)|introductions? to)\b/i;
const OFFER_RE = /\b(i help|we help|helping|help (founders|companies|startups|teams|businesses)|specialis(e|ing)|specializ(e|ing)|expert in|expertise in|experience (in|with)|advis(e|ing)|i (build|run|lead|teach)|we (build|run|offer|provide)|my background)\b/i;

// Returns signals: { cap: {topic:[ev]}, need: {...}, work: {...} } where ev = {w, kind, source, quote}
export function computeSignals(person) {
  const f = person.facts, a = person.current || {};
  const sig = { cap: {}, need: {}, work: {} };
  const add = (bucket, text, w, kind, source) => {
    for (const { topic, kw } of topicsIn(text)) {
      (sig[bucket][topic] ||= []).push({ w, kind, source, quote: snippetAround(text, kw), kw });
    }
  };
  // Self-reported answers: highest weight — they describe NOW.
  add('work', a.workingOn, 1.0, 'answer', 'Working on right now');
  add('need', a.needHelp, 1.0, 'answer', 'Needs help with right now');
  add('cap', a.canHelp, 1.0, 'answer', 'Can help others with right now');
  // Profile facts.
  add('cap', f.headline, 0.8, 'fact', 'Headline');
  (f.experience || []).forEach((e) => {
    const label = `${e.current ? 'Current' : 'Past'} role: ${e.title}${e.company ? ' @ ' + e.company : ''}`;
    add('cap', e.title, e.current ? 0.8 : 0.5, 'fact', label);
    add('cap', e.description, e.current ? 0.6 : 0.4, 'fact', label);
    if (e.current) add('work', `${e.title} ${e.company}`, 0.5, 'fact', label);
  });
  if (f.skills?.length) add('cap', f.skills.join('. '), 0.7, 'fact', 'Skills');
  add('cap', (f.certifications || []).join('. '), 0.5, 'fact', 'Certifications');
  add('cap', (f.projects || []).join('. '), 0.5, 'fact', 'Projects');
  for (const s of splitSentences(f.about)) {
    if (NEED_RE.test(s)) add('need', s, 0.7, 'fact', 'About (stated need)');
    else if (OFFER_RE.test(s)) add('cap', s, 0.85, 'fact', 'About (stated expertise)');
    else { add('cap', s, 0.45, 'fact', 'About'); add('work', s, 0.3, 'fact', 'About'); }
  }
  for (const s of splitSentences((f.experience || []).filter((e) => e.current).map((e) => e.description).join('\n'))) {
    if (NEED_RE.test(s)) add('need', s, 0.6, 'fact', 'Current role (stated need)');
  }
  // Archetype-based guesses: explicitly inferred, very low weight.
  for (const arch of inferArchetypes(person)) {
    for (const t of archetypeById[arch.id].maybeNeeds) {
      if (!sig.need[t]) (sig.need[t] ||= []).push({ w: 0.2, kind: 'inference', source: `Inferred from being a ${arch.label.toLowerCase()}`, quote: arch.evidence, kw: '' });
    }
  }
  for (const arch of inferArchetypes(person)) {
    for (const t of archetypeById[arch.id].provides || []) {
      if (!sig.cap[t]) (sig.cap[t] ||= []).push({ w: 0.4, kind: 'inference', source: `Inferred: as a ${arch.label.toLowerCase()} they likely offer this`, quote: arch.evidence, kw: '' });
    }
  }
  // Collapse to strength per topic (max weight + small bonus for corroboration).
  sig.strength = {};
  for (const b of ['cap', 'need', 'work']) {
    sig.strength[b] = {};
    for (const [t, evs] of Object.entries(sig[b])) {
      evs.sort((x, y) => y.w - x.w);
      sig.strength[b][t] = Math.min(1, evs[0].w + 0.05 * (evs.length - 1));
    }
  }
  return sig;
}

export function inferArchetypes(person) {
  const f = person.facts;
  const text = [f.headline, f.currentRole, ...(f.experience || []).filter((e) => e.current).map((e) => e.title)].filter(Boolean).join(' | ')
    .replace(/\b(former|ex-|ex|previously|retired)\s*[\w&-]+/gi, '');
  const out = [];
  for (const a of ARCHETYPES) {
    const kw = a.kw.find((k) => kwRegex(k).test(text));
    if (kw) out.push({ id: a.id, label: a.label, evidence: snippetAround(text, kw, 100) });
  }
  return out;
}

// Human-readable inferences for the profile screen. Each item carries its evidence.
export function buildInferences(person) {
  const sig = computeSignals(person);
  const factCaps = Object.entries(sig.cap)
    .map(([t, evs]) => [t, evs.filter((e) => e.kind === 'fact')])
    .filter(([, evs]) => evs.length)
    .sort((a, b) => b[1][0].w + b[1].length * 0.05 - (a[1][0].w + a[1].length * 0.05));
  const topic = (id) => TOPICS.find((t) => t.id === id);
  const archetypes = inferArchetypes(person);
  const industryCandidates = ['insurance', 'fintech', 'health', 'climate', 'education', 'ecommerce', 'tourism', 'hardware', 'security', 'ai'];
  const industryHit = factCaps.find(([t]) => industryCandidates.includes(t));
  return {
    archetypes,
    expertise: factCaps.slice(0, 6).map(([t, evs]) => ({ label: topic(t).label, evidence: `${evs[0].source}: “${evs[0].quote}”` })),
    canHelpWith: factCaps.filter(([, evs]) => evs[0].w >= 0.6).slice(0, 4).map(([t, evs]) => ({ label: topic(t).help, evidence: evs[0].source })),
    industry: person.facts.industry ? null : industryHit ? { label: topic(industryHit[0]).label, evidence: industryHit[1][0].source } : null,
    network: archetypes.filter((a) => archetypeById[a.id].network).map((a) => ({ label: archetypeById[a.id].network, evidence: `Role: “${a.evidence}”` })),
    possibleNeeds: Object.entries(sig.need).filter(([, evs]) => evs.every((e) => e.kind === 'inference'))
      .map(([t, evs]) => ({ label: topic(t).label, evidence: evs[0].source })),
  };
}

export function personFromText(raw, meta = {}) {
  const facts = parseLinkedInText(raw);
  if (meta.linkedinUrl) facts.linkedinUrl = meta.linkedinUrl;
  return createPerson({ facts, source: { type: meta.sourceType || 'paste', importedAt: new Date().toISOString() }, isDemo: !!meta.isDemo });
}
