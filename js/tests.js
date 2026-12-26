// Test suite. Open tests.html in a browser, or run: node run-tests.js
import { parseLinkedInText, personFromText, buildInferences, computeSignals } from './extract.js';
import { findMyPerson, scorePair, explain } from './match.js';
import { createPerson, sanitizePerson } from './model.js';
import { DEMO_PROFILES } from './demo-data.js';

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, ok: true }); }
  catch (e) { results.push({ name, ok: false, err: e.message }); console.error(name, e); }
}
function assert(c, msg) { if (!c) throw new Error(msg); }
const eq = (a, b, msg) => assert(a === b, `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const demo = DEMO_PROFILES.map((d) => { const p = personFromText(d.text, { isDemo: true }); p.current = { ...p.current, ...d.current }; return p; });
const byName = (n) => demo.find((p) => p.facts.name.startsWith(n));

// ---- Extraction ----
test('Parser: extracts name, headline, location, role, company from web paste', () => {
  const f = byName('Aoife').facts;
  eq(f.name, 'Aoife Kearney', 'name');
  assert(/Founder & CEO at Tidewell/.test(f.headline), 'headline');
  eq(f.location, 'Belfast, Northern Ireland, United Kingdom', 'location');
  eq(f.currentRole, 'Founder & CEO', 'role');
  eq(f.company, 'Tidewell', 'company');
  eq(f.experience.length, 2, 'experience count');
  assert(f.experience[0].current && !f.experience[1].current, 'current flags');
  assert(f.skills.includes('GIS'), 'skills');
});

test('Parser: handles LinkedIn PDF export layout (sidebar sections first)', () => {
  const pdf = `Contact
www.linkedin.com/in/example
Top Skills
Product Strategy
User Research
Languages
English (Native)
Jordan Example Person
Product Manager at Acme Robotics
Dublin, County Dublin, Ireland
Summary
I help robotics teams turn prototypes into products.
Experience
Acme Robotics
Product Manager
January 2021 - Present (4 years 9 months)
Dublin, Ireland
Page 1 of 2`;
  const f = parseLinkedInText(pdf);
  eq(f.name, 'Jordan Example Person', 'name');
  eq(f.headline, 'Product Manager at Acme Robotics', 'headline');
  assert(/Dublin/.test(f.location), 'location');
  eq(f.experience[0].title, 'Product Manager', 'title');
  eq(f.experience[0].company, 'Acme Robotics', 'company');
  assert(f.skills.includes('Product Strategy'), 'top skills captured');
});

// ---- Test 3: missing information ----
test('Missing info: sparse profile yields empty fields, never invented ones', () => {
  const p = personFromText(`Sam Quinn\nConsultant`);
  eq(p.facts.name, 'Sam Quinn', 'name');
  eq(p.facts.company, '', 'company stays empty');
  eq(p.facts.location, '', 'location stays empty');
  eq(p.facts.experience.length, 0, 'no experience invented');
  eq(p.facts.skills.length, 0, 'no skills invented');
  eq(p.facts.industry, '', 'industry not invented as fact');
  const r = findMyPerson(p, [p, ...demo]);
  assert(r.status !== 'strong', 'no strong match from an empty profile');
});

test('Missing info: a URL-only profile stores the URL and nothing else', () => {
  const p = createPerson({ facts: { linkedinUrl: 'https://www.linkedin.com/in/someone' }, source: { type: 'url-only' } });
  eq(p.facts.name, '', 'no name invented');
  eq(p.facts.linkedinUrl, 'https://www.linkedin.com/in/someone', 'url kept as metadata');
  const r = findMyPerson(p, [p, ...demo]);
  eq(r.status, 'none', 'URL alone cannot produce a match');
});

// ---- Test 4: facts vs inferences ----
test('Facts vs inferences: every fact string appears in the source text', () => {
  for (const p of demo) {
    const src = p.facts.rawText;
    for (const k of ['name', 'headline', 'currentRole', 'company', 'location']) {
      if (p.facts[k]) assert(src.includes(p.facts[k]), `${p.facts.name}.${k} "${p.facts[k]}" not in source`);
    }
    p.facts.skills.forEach((s) => assert(src.includes(s), `skill ${s} not in source`));
  }
});
test('Facts vs inferences: inferred items are kept separate and carry evidence', () => {
  const inf = buildInferences(byName('Marcus'));
  assert(inf.archetypes.some((a) => a.id === 'corporate'), 'corporate archetype inferred from "Head of Innovation"');
  assert(inf.expertise.length > 0 && inf.expertise.every((e) => e.evidence), 'expertise has evidence');
  eq(byName('Marcus').facts.industry, '', 'industry is NOT written into facts');
  assert(inf.industry && inf.industry.label === 'Insurance', 'industry offered as inference');
  const sig = computeSignals(personFromText('Alex Doe\nFounder at Tiny Co'));
  assert(sig.need.customers?.every((e) => e.kind === 'inference'), 'role-based need is flagged as inference');
});
test('Self-reported answers outweigh old LinkedIn history', () => {
  const sig = computeSignals(byName('Aoife'));
  const need = sig.need.customers[0];
  eq(need.kind, 'answer', 'top need evidence comes from the answer');
  assert(sig.strength.need.customers === 1, 'answer weight 1.0');
  const past = sig.cap.data.find((e) => /^Past role/.test(e.source));
  assert(!past || past.w < 1, 'past role weighted lower');
});

// ---- Test 1: strong complementary ----
test('Strong complementary: founder needing insurer pilots ↔ insurer innovation head', () => {
  const r = findMyPerson(byName('Aoife'), demo);
  eq(r.status, 'strong', 'status');
  eq(r.person(r.top.toId).facts.name, 'Marcus Doyle', 'top match');
  assert(r.top.theyCanHelp.length > 0 && r.top.youCanHelp.length > 0, 'help flows both ways');
  assert(r.top.topics.length >= 2, '2+ topics');
  assert(r.top.opener.startsWith('Apparently'), 'opener');
  assert(r.top.evidence.length >= 4, 'evidence listed');
  assert(r.top.evidence.every((e) => e.quote), 'every evidence item has a quote');
});

// ---- Test 2: superficial similarity ----
test('Superficially similar engineers are NOT a strong match', () => {
  const priya = byName('Priya'), tom = byName('Tom');
  const m = explain(scorePair(priya, tom));
  assert(m.strength !== 'strong', `Priya↔Tom should not be strong (got ${m.strength}, score ${m.score})`);
  assert(m.dims.similarity >= 0.4, 'but they are recognised as similar');
  const r = findMyPerson(priya, [priya, tom]);
  eq(r.status, 'none', 'no match when only similar');
  eq(r.lookalike?.name, 'Tom Reilly', 'look-alike explained');
});

// ---- Test 5: no strong match ----
test('A profile with no strong match returns NO STRONG MATCH YET', () => {
  const loner = personFromText(`Nora Blake\nMedieval Manuscript Conservator at the County Archive\nAbout\nI restore 14th-century manuscripts and bind books by hand.`);
  loner.current = { workingOn: 'Restoring a book of hours.', needHelp: 'Vellum suppliers.', canHelp: 'Bookbinding techniques.' };
  const r = findMyPerson(loner, [loner, ...demo]);
  eq(r.status, 'none', 'status');
  eq(r.top, null, 'no top match invented');
  eq(Object.keys(r.secondary).length, 0, 'no secondary results without evidence');
});

test('Secondary results only appear with evidence', () => {
  const r = findMyPerson(byName('Aoife'), demo);
  for (const [k, m] of Object.entries(r.secondary)) {
    assert(m.evidence.length > 0, `${k} has evidence`);
    assert(m.strength !== 'none', `${k} not from a non-match`);
  }
});

test('No output text contains unfilled template placeholders', () => {
  for (const p of demo) {
    const r = findMyPerson(p, demo);
    const txt = JSON.stringify(r.ranked);
    assert(!/undefined|null”|NaN|\$\{/.test(txt), `bad text for ${p.facts.name}`);
  }
});

// ---- Untrusted imports ----
test('Import: a crafted file cannot carry markup ids, script links or remote images', () => {
  const p = sanitizePerson({ id: '"><img src=x onerror=alert(1)>', facts: { name: 'Eve', linkedinUrl: 'javascript:alert(1)', photo: 'https://example.com/track.png', skills: 'not a list', experience: [null, { title: 5 }] } });
  assert(/^[\w-]+$/.test(p.id), 'unsafe id replaced');
  eq(p.facts.linkedinUrl, '', 'script link dropped');
  eq(p.facts.photo, '', 'remote image dropped');
  eq(p.facts.skills.length, 0, 'wrong type becomes an empty list');
  eq(p.facts.experience[0].title, '', 'wrong type becomes empty text');
});
test('Import: a normal export survives a round trip unchanged', () => {
  for (const p of demo) eq(JSON.stringify(sanitizePerson(JSON.parse(JSON.stringify(p)))), JSON.stringify(p), p.facts.name);
});

export function run() { return results; }
export { results };
