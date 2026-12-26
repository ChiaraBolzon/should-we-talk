// Matching engine. Complementarity first: a reason to talk exists only when
// what one person NEEDS is something the other can demonstrably DO.
// Similarity alone never produces a match.
import { computeSignals, inferArchetypes } from './extract.js';
import { topicById, COMPLEMENTS } from './taxonomy.js';
import { firstName, STRENGTH } from './model.js';

const DAMPEN = { community: 0.8 }; // generic topics count for less
const NEVER_A_REASON = new Set(['startups']); // "both are into startups" is not a reason to talk
const T = { STRONG_SCORE: 0.75, STRONG_LINK: 0.45, POSSIBLE_SCORE: 0.3, POSSIBLE_LINK: 0.15 };
export const THRESHOLDS = T;

const short = (s, n = 90) => (s && s.length > n ? s.slice(0, n - 1).trim() + '…' : s || '');
const lc = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const label = (t) => topicById[t].label;

function prep(person) {
  return { p: person, sig: computeSignals(person), arch: inferArchetypes(person) };
}

// All the ways `provider` can help `needer`.
function links(needer, provider) {
  const out = [];
  const N = needer.sig, P = provider.sig;
  for (const [t, n] of Object.entries(N.strength.need)) {
    const c = P.strength.cap[t];
    if (!c || NEVER_A_REASON.has(t)) continue;
    out.push({ topic: t, type: 'need', value: n * c * (DAMPEN[t] || 1), needEv: N.need[t][0], capEv: P.cap[t][0] });
  }
  // Current work that the other person has deep, demonstrated capability in (and the needer lacks).
  for (const [t, w] of Object.entries(N.strength.work)) {
    if (NEVER_A_REASON.has(t) || N.strength.need[t] || (N.strength.cap[t] || 0) >= 0.6) continue;
    const c = P.strength.cap[t];
    if (!c || c < 0.7 || w < 0.5) continue;
    out.push({ topic: t, type: 'work', value: 0.4 * w * c * (DAMPEN[t] || 1), needEv: N.work[t][0], capEv: P.cap[t][0] });
  }
  return out.sort((a, b) => b.value - a.value);
}
const diminish = (ls) => ls.slice(0, 3).reduce((s, l, i) => s + l.value / 2 ** i, 0);

function capSet(x, min = 0.5) {
  return new Set(Object.entries(x.sig.strength.cap).filter(([, v]) => v >= min).map(([t]) => t));
}
function jaccard(a, b) {
  const inter = [...a].filter((x) => b.has(x)).length;
  const uni = new Set([...a, ...b]).size;
  return uni ? inter / uni : 0;
}
const regionOf = (m) => m.replace(/\s*\(.*\)$/, '');

function commonGround(A, B) {
  const out = [];
  const bRegions = new Set(B.p.facts.markets.map(regionOf));
  const shared = A.p.facts.markets.map(regionOf).filter((r) => bRegions.has(r));
  if (shared.length) out.push({ kind: 'market', markets: shared, text: `Shared markets: ${shared.join(', ')}`, value: Math.min(0.1, 0.05 * shared.length),
    evidence: [ev(A.p, 'Places mentioned in profile', A.p.facts.markets.filter((m) => shared.includes(regionOf(m))).join(', '), 'fact'),
      ev(B.p, 'Places mentioned in profile', B.p.facts.markets.filter((m) => shared.includes(regionOf(m))).join(', '), 'fact')] });
  const aComm = A.p.facts.communities.map((c) => c.toLowerCase());
  for (const c of B.p.facts.communities) {
    const hit = aComm.find((x) => x.length < 80 && (x === c.toLowerCase() || (c.length < 80 && (c.toLowerCase().includes(x) || x.includes(c.toLowerCase())))));
    if (hit) out.push({ kind: 'community', text: `Shared community: ${c}`, value: 0.1, evidence: [ev(A.p, 'Communities', hit, 'fact'), ev(B.p, 'Communities', c, 'fact')] });
  }
  for (const [t, w] of Object.entries(A.sig.strength.work)) {
    const w2 = B.sig.strength.work[t];
    if (w >= 0.5 && w2 >= 0.5 && !DAMPEN[t] && !NEVER_A_REASON.has(t)) out.push({ kind: 'work', topic: t, text: `Both currently working in ${label(t).toLowerCase()}`, value: 0.1,
      evidence: [ev(A.p, A.sig.work[t][0].source, A.sig.work[t][0].quote, A.sig.work[t][0].kind), ev(B.p, B.sig.work[t][0].source, B.sig.work[t][0].quote, B.sig.work[t][0].kind)] });
  }
  for (const [x, y, why] of COMPLEMENTS) {
    const ax = A.arch.find((a) => a.id === x), by = B.arch.find((a) => a.id === y);
    const ay = A.arch.find((a) => a.id === y), bx = B.arch.find((a) => a.id === x);
    if ((ax && by) || (ay && bx)) {
      out.push({ kind: 'archetype', text: why, value: 0.1, inferred: true,
        evidence: [ev(A.p, 'Role (inferred archetype)', (ax || ay).evidence, 'inference'), ev(B.p, 'Role (inferred archetype)', (by || bx).evidence, 'inference')] });
      break;
    }
  }
  return out;
}
function ev(person, source, quote, kind) {
  return { person: person.facts.name || 'Unnamed', personId: person.id, source, quote: quote || '', kind };
}

// ---------- Scoring one pair ----------
export function scorePair(meP, themP, cache = new Map()) {
  const get = (p) => (cache.has(p.id) ? cache.get(p.id) : cache.set(p.id, prep(p)).get(p.id));
  const A = get(meP), B = get(themP);
  const theyHelp = links(A, B), youHelp = links(B, A);
  const th = diminish(theyHelp), yh = diminish(youHelp);
  const cg = commonGround(A, B);
  const anyLink = theyHelp.length + youHelp.length > 0;
  const cgScore = Math.min(0.25, cg.filter((c) => c.kind !== 'archetype' || anyLink).reduce((s, c) => s + c.value, 0));
  const score = th + yh + 0.5 * Math.min(th, yh) + (anyLink ? cgScore : 0);

  const all = [...theyHelp.map((l) => ({ ...l, dir: 'theyHelp' })), ...youHelp.map((l) => ({ ...l, dir: 'youHelp' }))].sort((a, b) => b.value - a.value);
  const bestStated = all.find((l) => l.needEv.kind !== 'inference' && l.capEv.kind !== 'inference');
  let strength = STRENGTH.NONE;
  if (score >= T.STRONG_SCORE && bestStated && bestStated.value >= T.STRONG_LINK) strength = STRENGTH.STRONG;
  else if (score >= T.POSSIBLE_SCORE && all[0] && all[0].value >= T.POSSIBLE_LINK) strength = STRENGTH.POSSIBLE;

  const similarity = jaccard(capSet(A), capSet(B));
  const sameArch = A.arch.some((a) => B.arch.some((b) => b.id === a.id));
  const sharedWork = cg.filter((c) => c.kind === 'work' || c.kind === 'community').length;
  const aOnly = [...capSet(A, 0.6)].filter((t) => !(B.sig.strength.cap[t] >= 0.3)).length;
  const bOnly = [...capSet(B, 0.6)].filter((t) => !(A.sig.strength.cap[t] >= 0.3)).length;
  const dims = {
    theyHelp: th, youHelp: yh, similarity,
    knowledge: Math.min(th, yh),
    collaboration: sharedWork && aOnly && bOnly && anyLink ? 0.2 * sharedWork + th + yh : 0,
    unexpected: bestStated && bestStated.value >= 0.3 && !sameArch ? (1 - similarity) * bestStated.value : 0,
  };
  return { A, B, theyHelp, youHelp, all, cg, score, strength, dims, sameArch };
}

// ---------- Explaining one pair ----------
function needPhrase(e, you) {
  const pos = you ? 'your' : 'their';
  if (e.kind === 'answer') return `${you ? 'you' : 'they'} said: “${short(e.quote, 110)}”`;
  if (e.kind === 'inference') return `inferred from ${pos} role, not stated`;
  return `${pos} profile says: “${short(e.quote, 110)}”`;
}
function capPhrase(e, name, you) {
  const S = you ? 'You' : name;
  if (e.kind === 'answer') return `${S} ${you ? 'say you' : 'says they'} can help: “${short(e.quote, 110)}”`;
  if (e.kind === 'inference') return `${S} probably can (${e.source.replace(/^Inferred: /, '')})`;
  const q = `: “${short(e.quote, 110)}”`;
  if (/^Past role/.test(e.source)) return `${S} did this in a previous role (${e.source.replace(/^Past role: /, '')})${q}`;
  if (/^Current role/.test(e.source)) return `${S} ${you ? 'do' : 'does'} this today (${e.source.replace(/^Current role: /, '')})${q}`;
  if (e.source === 'Skills') return `${S} ${you ? 'list' : 'lists'} it as a skill${q}`;
  return `${you ? 'Your' : `${name}'s`} ${e.source.toLowerCase()} shows it${q}`;
}
function workPhrase(p) {
  const w = p.current.workingOn && p.current.workingOn.split(/[.\n]/)[0].trim();
  if (w) return /^\w+ing\b/i.test(w) ? lc(short(w, 80)) : `working on ${lc(short(w, 70))}`;
  const f = p.facts;
  if (f.currentRole && f.company) return `${f.currentRole} at ${f.company}`;
  return f.headline ? lc(short(f.headline, 70)) : 'here';
}
function linkItem(l, needer, provider) {
  return {
    topic: l.topic,
    text: label(l.topic),
    detail: `${firstName(needer.facts.name)}: “${short(l.needEv.quote, 110)}” → ${firstName(provider.facts.name)}: “${short(l.capEv.quote, 110)}”`,
    weak: l.needEv.kind === 'inference' || l.capEv.kind === 'inference' || l.value < 0.3,
    evidence: [ev(needer, l.needEv.source, l.needEv.quote, l.needEv.kind), ev(provider, l.capEv.source, l.capEv.quote, l.capEv.kind)],
  };
}

function opportunity(r, me, them) {
  const top = r.all[0];
  if (!top) return null;
  const has = (p, id) => (p === me ? r.A : r.B).arch.some((a) => a.id === id);
  const founder = has(me, 'founder') ? me : has(them, 'founder') ? them : null;
  const other = founder === me ? them : me;
  const topics = new Set(r.all.slice(0, 3).map((l) => l.topic));
  const fn = (p) => firstName(p.facts.name);
  const co = (p) => p.facts.company || `${fn(p)}'s company`;
  if (topics.has('founder_network')) {
    const [needer, provider] = r.all.find((l) => l.topic === 'founder_network').dir === 'theyHelp' ? [me, them] : [them, me];
    return `Introductions: ${fn(provider)} is close to the founders ${fn(needer)} wants to meet — a warm intro could beat any cold outreach.`;
  }
  if (founder && (topics.has('customers') || topics.has('procurement')) && (founder === me ? has(them, 'corporate') : has(me, 'corporate')))
    return `A pilot: ${co(founder)} could test its product with ${co(other)}'s team.`;
  if (founder && topics.has('fundraising') && (founder === me ? has(them, 'investor') : has(me, 'investor')))
    return `An investment conversation — or, at minimum, honest investor-readiness feedback for ${co(founder)}.`;
  if (topics.has('talent') || topics.has('cofounder'))
    return `A hiring conversation: first hires, an advisor, or even a co-founder.`;
  if (r.theyHelp.length && r.youHelp.length)
    return `A two-way knowledge swap: ${label(r.theyHelp[0].topic).toLowerCase()} for ${label(r.youHelp[0].topic).toLowerCase()}.`;
  const [needer, provider] = top.dir === 'theyHelp' ? [me, them] : [them, me];
  const consultant = (provider === me ? r.A : r.B).arch.some((a) => a.id === 'consultant' || a.id === 'marketer');
  return consultant
    ? `A client–provider fit: ${fn(provider)} could help ${co(needer)} with ${topicById[top.topic].help}.`
    : `A 20-minute working session: ${fn(provider)} shares what they know about ${topicById[top.topic].help}; ${fn(needer)} brings a live problem.`;
}

function topicsToDiscuss(r, me, them) {
  const out = [], seen = new Set();
  for (const l of r.all) {
    const key = l.capEv.quote + '|' + l.needEv.quote;
    if (seen.has(key) || out.length >= 3 || l.value < 0.1) continue;
    seen.add(key);
    const [needer, provider] = l.dir === 'theyHelp' ? [me, them] : [them, me];
    if (l.needEv.kind === 'inference') {
      out.push(`${label(l.topic)}: not stated by ${needer === me ? 'you' : firstName(them.facts.name)}, only inferred from the role — worth asking before offering help.`);
      continue;
    }
    out.push(l.dir === 'theyHelp'
      ? `${label(l.topic)}: ask ${firstName(them.facts.name)} about “${short(l.capEv.quote, 80)}” — and whether it fits your “${short(l.needEv.quote, 70)}”.`
      : `${label(l.topic)}: ${firstName(them.facts.name)} is dealing with “${short(l.needEv.quote, 80)}”. Share what you learned from “${short(l.capEv.quote, 70)}”.`);
    void needer; void provider;
  }
  for (const c of r.cg) {
    if (out.length >= 3) break;
    if (c.kind === 'community') out.push(`${c.text.replace('Shared community: ', '')}: you're both involved — who else there should the other meet?`);
    if (c.kind === 'work') out.push(`You're both working in ${label(c.topic).toLowerCase()} right now — compare what's actually working.`);
    if (c.kind === 'market' && out.length < 2) out.push(`${c.markets.join(' / ')}: you both have ties there — who in that market should the other know?`);
  }
  return out;
}

function opener(r, me, them) {
  const top = r.all[0];
  if (!top) return '';
  const you = workPhrase(them).replace(/\b(our|my)\b/gi, 'your').replace(/\bwe\b/gi, 'you'), mine = workPhrase(me);
  const help = topicById[top.topic].help;
  if (top.dir === 'theyHelp')
    return top.needEv.kind === 'answer'
      ? `Apparently an algorithm thinks we need each other. You're ${you}, and I'm ${mine} — and right now I'm trying to crack this: “${short(top.needEv.quote.replace(/[.…]+$/, ''), 90)}”. Something tells me you're the person to ask.`
      : `Apparently an algorithm thinks we need each other. You're ${you}, and I'm ${mine}. I hear you know a thing or two about ${help} — which is exactly where I'm stuck.`;
  return `Apparently an algorithm thinks we should talk. It says you could use help with ${help} — and that's something I actually do. Buy you a coffee and trade notes?`;
}

export function explain(r) {
  const me = r.A.p, them = r.B.p;
  const top = r.all[0];
  let why = 'Nothing in either profile connects what one of you needs with what the other can do.';
  let headline = '';
  if (top) {
    const [needer, provider] = top.dir === 'theyHelp' ? [me, them] : [them, me];
    const tn = firstName(them.facts.name), meNeeds = needer === me;
    void provider;
    headline = `${label(top.topic)}: ${meNeeds ? 'you need it, they have it' : 'they need it, you have it'}`;
    why = `${meNeeds ? 'You need' : `${tn} needs`} help with ${topicById[top.topic].help} (${needPhrase(top.needEv, meNeeds)}). ${capPhrase(top.capEv, tn, !meNeeds)}.`;
    const back = r.all.find((l) => l.dir !== top.dir && l.value >= 0.2);
    if (back) why += ` And it runs both ways: ${back.dir === 'theyHelp' ? 'you need' : `${tn} needs`} help with ${topicById[back.topic].help}, which ${back.dir === 'theyHelp' ? tn : 'you'} can offer.`;
  }
  const caveats = [];
  const usedEv = r.all.slice(0, 4).flatMap((l) => [l.needEv, l.capEv]);
  if (usedEv.some((e) => e.kind === 'inference')) caveats.push('Some needs are inferred from job titles, not stated — confirm them in conversation.');
  if (!['workingOn', 'needHelp', 'canHelp'].some((k) => me.current[k] || them.current[k])) caveats.push('Based only on LinkedIn history — neither person has answered the three "right now" questions.');
  if (top && /^Past role/.test(top.capEv.source)) caveats.push('The key experience comes from a past role, so it may be dated.');
  if (r.strength === STRENGTH.POSSIBLE) caveats.push('Evidence is thin. Treat this as a hunch, not a recommendation.');

  const evidence = [];
  const pushEv = (e) => { if (!evidence.some((x) => x.personId === e.personId && x.quote === e.quote)) evidence.push(e); };
  const merge = (items) => items.reduce((acc, i) => {
    const same = acc.find((x) => x.detail === i.detail);
    if (same) same.text += ' · ' + i.text; else acc.push(i);
    return acc;
  }, []);
  const theyCanHelp = merge(r.theyHelp.slice(0, 4).map((l) => linkItem(l, me, them))).slice(0, 3);
  const youCanHelp = merge(r.youHelp.slice(0, 4).map((l) => linkItem(l, them, me))).slice(0, 3);
  [...theyCanHelp, ...youCanHelp].forEach((i) => i.evidence.forEach(pushEv));
  r.cg.forEach((c) => c.evidence.forEach(pushEv));

  return {
    fromId: me.id, toId: them.id,
    score: +r.score.toFixed(3), strength: r.strength,
    headline, why,
    theyCanHelp, youCanHelp,
    commonGround: r.cg.map((c) => ({ text: c.text, inferred: !!c.inferred, evidence: c.evidence })),
    opportunity: r.strength === STRENGTH.NONE ? null : { text: opportunity(r, me, them), basis: 'Inferred from the evidence above' },
    topics: r.strength === STRENGTH.NONE ? [] : topicsToDiscuss(r, me, them),
    opener: r.strength === STRENGTH.NONE ? '' : opener(r, me, them),
    evidence, caveats,
    dims: Object.fromEntries(Object.entries(r.dims).map(([k, v]) => [k, +v.toFixed(3)])),
  };
}

// ---------- FIND MY PERSON ----------
export function findMyPerson(me, people) {
  const cache = new Map();
  const others = people.filter((p) => p.id !== me.id);
  const raw = others.map((p) => scorePair(me, p, cache)).sort((a, b) => b.score - a.score);
  const ranked = raw.map(explain);
  const byId = (id) => others.find((p) => p.id === id);
  const best = ranked[0];
  const status = !best ? 'empty' : best.strength === STRENGTH.STRONG ? 'strong' : best.strength === STRENGTH.POSSIBLE ? 'possible' : 'none';

  const pick = (key, min, exclude) => {
    const c = [...ranked].filter((m) => m.strength !== STRENGTH.NONE && m.dims[key] >= min).sort((a, b) => b.dims[key] - a.dims[key]);
    return c.find((m) => !exclude.includes(m.toId)) || null;
  };
  const used = best && status === 'strong' ? [best.toId] : [];
  const secondary = {};
  if (status !== 'empty') {
    const col = pick('collaboration', 0.4, used); if (col) { secondary.collaboration = col; used.push(col.toId); }
    const kno = pick('knowledge', 0.25, used); if (kno) { secondary.knowledge = kno; used.push(kno.toId); }
    const unx = pick('unexpected', 0.25, used); if (unx) secondary.unexpected = unx;
  }
  // Explain a "no strong match": is anyone merely similar?
  let lookalike = null;
  const sim = raw.filter((r) => r.dims.similarity >= 0.4 && r.strength === STRENGTH.NONE).sort((a, b) => b.dims.similarity - a.dims.similarity)[0];
  if (sim) lookalike = { personId: sim.B.p.id, name: sim.B.p.facts.name, similarity: +sim.dims.similarity.toFixed(2),
    shared: [...capSet(sim.A)].filter((t) => capSet(sim.B).has(t)).map(label) };
  const hasOwnAnswers = ['workingOn', 'needHelp', 'canHelp'].some((k) => me.current[k]);

  return { me: me.id, status, top: status === 'strong' ? best : null, closest: status === 'possible' ? best : null,
    ranked, secondary, lookalike, hasOwnAnswers, scanned: others.length, person: byId };
}
