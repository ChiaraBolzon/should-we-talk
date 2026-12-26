// Knowledge taxonomy used by the rule-based extraction + matching engine.
// Every topic is detected by keyword; nothing here is ever attributed to a
// person unless one of these keywords actually appears in their text.

export const TOPICS = [
  { id: 'fundraising', label: 'Fundraising & investment', help: 'raising capital and investor readiness',
    kw: ['fundraising', 'fundraise', 'raising capital', 'raising funds', 'raising our', 'raising a', 'raise capital', 'pre-seed', 'seed round', 'seed funding', 'series a', 'venture capital', 'vc', 'angel investor', 'angel investing', 'angel', 'investor', 'investors', 'investment', 'invests', 'investing', 'funding round', 'term sheet', 'cap table'] },
  { id: 'grants', label: 'Grants & public funding', help: 'grant applications and public innovation funding',
    kw: ['grant', 'grants', 'innovate uk', 'invest ni', 'enterprise ireland', 'horizon europe', 'public funding', 'innovation funding', 'r&d tax'] },
  { id: 'sales', label: 'Sales & business development', help: 'sales, pipeline and business development',
    kw: ['sales', 'business development', 'bizdev', 'pipeline', 'lead generation', 'account executive', 'closing deals', 'b2b sales', 'enterprise sales', 'new business'] },
  { id: 'gtm', label: 'Go-to-market strategy', help: 'go-to-market and market entry',
    kw: ['go-to-market', 'go to market', 'gtm', 'market entry', 'product-market fit', 'positioning', 'launch strategy'] },
  { id: 'marketing', label: 'Marketing & brand', help: 'marketing, brand and content',
    kw: ['marketing', 'brand', 'branding', 'content strategy', 'content marketing', 'social media', 'seo', 'growth marketing', 'digital marketing', 'storytelling', 'copywriting', 'demand generation', 'personal branding'] },
  { id: 'pr', label: 'PR & communications', help: 'PR, media and communications',
    kw: ['public relations', 'pr', 'press', 'media relations', 'communications', 'comms'] },
  { id: 'customers', label: 'Pilot customers & early adopters', help: 'finding pilot customers and design partners',
    kw: ['pilot customer', 'pilot customers', 'pilots', 'pilot', 'design partner', 'design partners', 'early adopters', 'beta users', 'first customers', 'proof of concept', 'poc'] },
  { id: 'procurement', label: 'Enterprise buying & procurement', help: 'how enterprises buy, procurement and running corporate pilots',
    kw: ['procurement', 'vendor selection', 'open innovation', 'corporate innovation', 'innovation lab', 'scouting startups', 'startup partnerships', 'enterprise adoption'] },
  { id: 'product', label: 'Product management', help: 'product strategy and discovery',
    kw: ['product management', 'product manager', 'product strategy', 'product discovery', 'roadmap', 'product owner', 'user research'] },
  { id: 'engineering', label: 'Software engineering', help: 'software engineering and technical architecture',
    kw: ['software engineering', 'software engineer', 'software development', 'developer', 'full-stack', 'full stack', 'backend', 'back-end', 'frontend', 'front-end', 'python', 'javascript', 'typescript', 'react', 'node.js', 'java', 'golang', 'kubernetes', 'microservices', 'api design', 'system architecture', 'mvp build', 'building mvps'] },
  { id: 'cloud', label: 'Cloud & DevOps', help: 'cloud infrastructure and DevOps',
    kw: ['aws', 'azure', 'gcp', 'google cloud', 'cloud infrastructure', 'devops', 'terraform', 'ci/cd', 'site reliability'] },
  { id: 'ai', label: 'AI & machine learning', help: 'AI / machine learning',
    kw: ['artificial intelligence', 'ai', 'machine learning', 'ml', 'llm', 'llms', 'generative ai', 'genai', 'nlp', 'computer vision', 'deep learning', 'ai agents'] },
  { id: 'data', label: 'Data & analytics', help: 'data, analytics and modelling',
    kw: ['data science', 'data scientist', 'analytics', 'data engineering', 'data analysis', 'sql', 'dashboards', 'business intelligence', 'modelling', 'modeling', 'gis', 'geospatial'] },
  { id: 'security', label: 'Cybersecurity', help: 'cybersecurity and compliance',
    kw: ['cybersecurity', 'cyber security', 'infosec', 'penetration testing', 'iso 27001', 'soc 2', 'gdpr', 'security'] },
  { id: 'design', label: 'Design & UX', help: 'product design and UX',
    kw: ['ux', 'ui design', 'user experience', 'product design', 'figma', 'design thinking', 'service design'] },
  { id: 'talent', label: 'Hiring & talent', help: 'hiring and building teams',
    kw: ['hiring', 'recruitment', 'recruiting', 'recruiter', 'talent acquisition', 'talent', 'headhunting', 'building teams', 'first hires'] },
  { id: 'cofounder', label: 'Co-founder search', help: 'finding a co-founder',
    kw: ['co-founder', 'cofounder', 'technical cofounder', 'technical co-founder'] },
  { id: 'community', label: 'Community & events', help: 'community building and events',
    kw: ['community', 'communities', 'events', 'event', 'meetup', 'meetups', 'conference', 'tech week', 'ecosystem', 'organiser', 'organizer', 'hackathon'] },
  { id: 'speaking', label: 'Speaking & media', help: 'public speaking and media',
    kw: ['public speaking', 'speaker', 'keynote', 'panel', 'panellist', 'podcast', 'webinar', 'spoke at', 'tedx'] },
  { id: 'legal', label: 'Legal & IP', help: 'legal, contracts and IP',
    kw: ['legal', 'lawyer', 'solicitor', 'intellectual property', 'patent', 'patents', 'contracts', 'compliance', 'regulatory'] },
  { id: 'finance', label: 'Finance & accounting', help: 'finance, accounting and financial modelling',
    kw: ['finance', 'accounting', 'accountant', 'cfo', 'financial modelling', 'financial modeling', 'bookkeeping', 'fp&a'] },
  { id: 'insurance', label: 'Insurance', help: 'the insurance industry',
    kw: ['insurance', 'insurer', 'insurtech', 'underwriting', 'reinsurance'] },
  { id: 'fintech', label: 'Fintech & payments', help: 'fintech and payments',
    kw: ['fintech', 'payments', 'banking', 'open banking', 'lending', 'trading platform'] },
  { id: 'health', label: 'Health & medtech', help: 'healthcare and medtech',
    kw: ['healthcare', 'health tech', 'healthtech', 'medtech', 'clinical', 'nhs', 'hospital', 'medical', 'digital health', 'maternal health'] },
  { id: 'education', label: 'Education & training', help: 'education, training and course design',
    kw: ['education', 'edtech', 'training', 'teaching', 'course', 'courses', 'curriculum', 'e-learning', 'workshops'] },
  { id: 'climate', label: 'Climate & sustainability', help: 'climate and sustainability',
    kw: ['climate', 'sustainability', 'sustainable', 'net zero', 'net-zero', 'carbon', 'renewable', 'cleantech', 'climate tech', 'climate-tech', 'flood', 'esg'] },
  { id: 'international', label: 'International expansion', help: 'international expansion and new markets',
    kw: ['international expansion', 'expand internationally', 'expansion', 'export', 'new markets', 'global markets', 'cross-border', 'localisation', 'localization'] },
  { id: 'hardware', label: 'Hardware & manufacturing', help: 'hardware and manufacturing',
    kw: ['hardware', 'manufacturing', 'iot', 'embedded', 'internet of things', 'robotics', 'supply chain'] },
  { id: 'research', label: 'Research & academia', help: 'research and academic partnerships',
    kw: ['research', 'researcher', 'phd', 'university', 'lecturer', 'academic', 'professor', 'ktp'] },
  { id: 'mentoring', label: 'Mentoring & advisory', help: 'mentoring and advisory',
    kw: ['mentor', 'mentoring', 'mentorship', 'advisor', 'adviser', 'advisory', 'coaching', 'coach', 'board member', 'non-executive'] },
  { id: 'operations', label: 'Operations & scaling', help: 'operations and scaling a company',
    kw: ['operations', 'scaling', 'scale-up', 'scaleup', 'process improvement', 'coo', 'operational'] },
  { id: 'ecommerce', label: 'E-commerce & retail', help: 'e-commerce and retail',
    kw: ['e-commerce', 'ecommerce', 'retail', 'shopify', 'dtc', 'd2c', 'marketplace'] },
  { id: 'tourism', label: 'Travel & tourism', help: 'travel and tourism',
    kw: ['tourism', 'travel', 'hospitality', 'digital nomad', 'digital nomads', 'remote work'] },
  { id: 'founder_network', label: 'Access to founders & deal flow', help: 'introductions to startup founders',
    kw: ['deal flow', 'dealflow', 'founders', 'portfolio companies', 'portfolio founders', 'startup founders', 'accelerator', 'incubator', 'cohort'] },
  { id: 'startups', label: 'Startups & entrepreneurship', help: 'building a startup from zero',
    kw: ['startup', 'startups', 'start-up', 'entrepreneur', 'entrepreneurship', 'founder', 'founders', 'founding', 'bootstrapped', 'accelerator', 'incubator'] },
];

// Places are "markets". They count as common ground, never as a reason on their own.
export const MARKETS = [
  ['Belfast', 'Northern Ireland'], ['Northern Ireland', 'Northern Ireland'], ['Derry', 'Northern Ireland'],
  ['Dublin', 'Ireland'], ['Republic of Ireland', 'Ireland'], ['Ireland', 'Ireland'], ['Cork', 'Ireland'], ['Galway', 'Ireland'],
  ['London', 'United Kingdom'], ['Manchester', 'United Kingdom'], ['Edinburgh', 'United Kingdom'], ['Glasgow', 'United Kingdom'],
  ['United Kingdom', 'United Kingdom'], ['UK', 'United Kingdom'], ['Scotland', 'United Kingdom'], ['England', 'United Kingdom'], ['Wales', 'United Kingdom'],
  ['United States', 'United States'], ['USA', 'United States'], ['US', 'United States'], ['New York', 'United States'], ['San Francisco', 'United States'], ['Boston', 'United States'],
  ['Canada', 'Canada'], ['Toronto', 'Canada'],
  ['Spain', 'Spain'], ['Madrid', 'Spain'], ['Barcelona', 'Spain'], ['Valencia', 'Spain'],
  ['Italy', 'Italy'], ['Milan', 'Italy'], ['Rome', 'Italy'],
  ['Germany', 'Germany'], ['Berlin', 'Germany'], ['Munich', 'Germany'],
  ['France', 'France'], ['Paris', 'France'], ['Netherlands', 'Netherlands'], ['Amsterdam', 'Netherlands'],
  ['Portugal', 'Portugal'], ['Lisbon', 'Portugal'], ['Nordics', 'Nordics'], ['Sweden', 'Nordics'], ['Denmark', 'Nordics'],
  ['Europe', 'Europe'], ['EU', 'Europe'], ['EMEA', 'Europe'],
  ['Latin America', 'Latin America'], ['LATAM', 'Latin America'], ['Argentina', 'Latin America'], ['Buenos Aires', 'Latin America'],
  ['Mexico', 'Latin America'], ['Brazil', 'Latin America'], ['Chile', 'Latin America'], ['Colombia', 'Latin America'],
  ['India', 'India'], ['Singapore', 'Asia-Pacific'], ['Australia', 'Asia-Pacific'], ['Japan', 'Asia-Pacific'],
  ['Middle East', 'Middle East'], ['Dubai', 'Middle East'], ['UAE', 'Middle East'], ['Africa', 'Africa'], ['Nigeria', 'Africa'], ['Kenya', 'Africa'],
];

// Professional archetypes inferred from headline / titles. Used only as
// clearly-labelled inferences and as a small bonus on top of real evidence.
export const ARCHETYPES = [
  { id: 'founder', label: 'Founder', kw: ['founder', 'co-founder', 'cofounder', 'founding'],
    network: null, maybeNeeds: ['customers', 'fundraising', 'talent'] },
  { id: 'investor', label: 'Investor', kw: ['investor', 'angel', 'venture partner', 'general partner', 'vc', 'venture capital', 'principal at', 'invests'],
    network: 'Likely access to other investors and portfolio founders', maybeNeeds: [], provides: ['founder_network', 'fundraising'] },
  { id: 'organizer', label: 'Community / event organiser', kw: ['organiser', 'organizer', 'community manager', 'community lead', 'head of community', 'event director', 'events manager', 'curator', 'tech week', 'meetup'],
    network: 'Likely access to the local ecosystem: speakers, sponsors and attendees', maybeNeeds: ['speaking', 'marketing'], provides: ['founder_network', 'community'] },
  { id: 'corporate', label: 'Corporate innovation / enterprise buyer', kw: ['head of innovation', 'innovation manager', 'innovation director', 'open innovation', 'chief innovation', 'procurement', 'partnerships lead', 'head of partnerships'],
    network: 'Likely access to budget holders and pilot opportunities inside a larger organisation', maybeNeeds: [], provides: ['customers'] },
  { id: 'engineer', label: 'Engineer / technical', kw: ['engineer', 'developer', 'cto', 'architect', 'programmer', 'tech lead'],
    network: null, maybeNeeds: [] },
  { id: 'marketer', label: 'Marketing / growth', kw: ['marketing', 'growth', 'brand', 'content', 'cmo', 'communications'],
    network: null, maybeNeeds: ['customers'] },
  { id: 'consultant', label: 'Consultant / service provider', kw: ['consultant', 'consultancy', 'freelance', 'agency', 'advisor', 'adviser', 'coach'],
    network: null, maybeNeeds: ['customers'] },
  { id: 'recruiter', label: 'Recruiter', kw: ['recruiter', 'talent acquisition', 'headhunter', 'recruitment', 'head of talent', 'talent partner', 'people partner'],
    network: 'Likely access to candidates and hiring managers', maybeNeeds: ['customers'], provides: ['talent'] },
  { id: 'researcher', label: 'Researcher / academic', kw: ['researcher', 'lecturer', 'professor', 'phd', 'research fellow', 'scientist'],
    network: 'Likely access to university labs and research funding programmes', maybeNeeds: [] },
  { id: 'public', label: 'Public sector / support agency', kw: ['invest ni', 'council', 'government', 'civil service', 'enterprise ireland', 'catapult', 'public sector'],
    network: 'Likely access to public funding programmes and support schemes', maybeNeeds: [] },
];

// Archetype pairs that are complementary by nature. Only ever shown as an
// inference, and only counted when there is at least one real evidence link.
export const COMPLEMENTS = [
  ['founder', 'investor', 'Founder ↔ investor: one builds, one backs builders'],
  ['founder', 'corporate', 'Startup ↔ corporate buyer: a potential pilot or customer relationship'],
  ['founder', 'engineer', 'Founder ↔ technical talent: product-building capacity'],
  ['founder', 'organizer', 'Founder ↔ ecosystem organiser: visibility, stage time and introductions'],
  ['founder', 'researcher', 'Startup ↔ research: commercialising knowledge'],
  ['founder', 'public', 'Startup ↔ support agency: funding and programmes'],
  ['consultant', 'founder', 'Service provider ↔ potential client'],
  ['marketer', 'founder', 'Growth expertise ↔ a company that needs to grow'],
  ['recruiter', 'founder', 'Talent access ↔ a team that needs to hire'],
  ['organizer', 'marketer', 'Ecosystem organiser ↔ marketer: audience and reach'],
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cache = new Map();
export function kwRegex(kw) {
  if (!cache.has(kw)) {
    // Short all-caps-style keywords (ai, ml, pr, vc, us, uk, eu) must match case-sensitively as words.
    const short = kw.length <= 3 && /^[a-z&/]+$/i.test(kw);
    const body = escapeRe(kw);
    cache.set(kw, short
      ? new RegExp(`(^|[^A-Za-z0-9])(${body.toUpperCase()})(?![A-Za-z0-9])`)
      : new RegExp(`(^|[^A-Za-z0-9])(${body})(?![A-Za-z0-9])`, 'i'));
  }
  return cache.get(kw);
}

export const topicById = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const archetypeById = Object.fromEntries(ARCHETYPES.map((a) => [a.id, a]));
