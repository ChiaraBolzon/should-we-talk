// Core data shapes. Person and Match are plain JSON so a future version can
// store an entire event's attendee list in any database or API.

/**
 * Person
 * {
 *   id, isDemo,
 *   source:  { type: 'paste'|'pdf'|'url-only'|'manual'|'demo', importedAt },
 *   facts:   { name, headline, currentRole, company, location, industry, about, linkedinUrl, photo,
 *              experience:[{title, company, dates, current, description}], education[], skills[],
 *              languages[], certifications[], projects[], communities[], activity[], markets[], rawText }
 *              -> ONLY text found in the LinkedIn-derived input (or typed by the user in the review form)
 *   current: { workingOn, needHelp, canHelp }   -> self-reported answers, weighted above LinkedIn history
 * }
 * Inferences are never stored: they are recomputed from facts (see extract.buildInferences) so they can
 * never drift into being treated as facts.
 */
export function createPerson({ facts = {}, current = {}, source = {}, isDemo = false, id } = {}) {
  return {
    id: id || 'p_' + Math.random().toString(36).slice(2, 10),
    isDemo,
    source: { type: 'manual', importedAt: new Date().toISOString(), ...source },
    facts: {
      name: '', headline: '', currentRole: '', company: '', location: '', industry: '', about: '', linkedinUrl: '', photo: '',
      experience: [], education: [], skills: [], languages: [], certifications: [], projects: [], communities: [], activity: [], markets: [],
      rawText: '', ...facts,
    },
    current: { workingOn: '', needHelp: '', canHelp: '', ...current },
  };
}

// Imported files and saved data are untrusted: keep only the expected shapes, so a crafted
// file can't inject markup, script links or remote images into the page.
const str = (v) => (typeof v === 'string' ? v : '');
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
export function sanitizePerson(x) {
  const src = x && typeof x === 'object' ? x : {};
  const f = src.facts && typeof src.facts === 'object' ? src.facts : {};
  const c = src.current && typeof src.current === 'object' ? src.current : {};
  const s = src.source && typeof src.source === 'object' ? src.source : {};
  const facts = {};
  for (const k of ['name', 'headline', 'currentRole', 'company', 'location', 'industry', 'about', 'rawText']) facts[k] = str(f[k]);
  for (const k of ['education', 'skills', 'languages', 'certifications', 'projects', 'communities', 'activity', 'markets']) facts[k] = list(f[k]);
  facts.linkedinUrl = /^https?:\/\//i.test(str(f.linkedinUrl)) ? f.linkedinUrl : '';
  facts.photo = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(str(f.photo)) ? f.photo : '';
  facts.experience = (Array.isArray(f.experience) ? f.experience : []).filter((e) => e && typeof e === 'object')
    .map((e) => ({ title: str(e.title), company: str(e.company), dates: str(e.dates), current: e.current === true, description: str(e.description) }));
  return createPerson({
    id: /^[\w-]{1,40}$/.test(str(src.id)) ? src.id : undefined,
    isDemo: src.isDemo === true,
    source: { type: str(s.type) || 'manual', ...(str(s.importedAt) && { importedAt: s.importedAt }) },
    facts,
    current: { workingOn: str(c.workingOn), needHelp: str(c.needHelp), canHelp: str(c.canHelp) },
  });
}

/**
 * Match (A's perspective: "should A talk to B?")
 * {
 *   fromId, toId, score (0..1+), strength: 'strong'|'possible'|'none',
 *   why, headline, theyCanHelp[{text, evidence[]}], youCanHelp[...], commonGround[{text, evidence[]}],
 *   opportunity {text, basis}, topics[], opener, evidence[{person, source, quote, kind}], caveats[],
 *   dims: { theyHelp, youHelp, collaboration, knowledge, unexpected, similarity }
 * }
 */
export const STRENGTH = { STRONG: 'strong', POSSIBLE: 'possible', NONE: 'none' };

export const initials = (name) =>
  (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
export const firstName = (name) => (name || 'They').split(/\s+/)[0];
