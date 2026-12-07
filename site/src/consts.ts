// Site-wide constants.
//
// Copy in this file is drawn from Josh_Penzell_Imagination_Applied_Brand_Guide_2026.docx
// (v2.2, December 6, 2026), which the guide itself declares authoritative over older
// website copy. Where a line is quoted from the guide it is marked. Do not
// replace guide language with a paraphrase without updating the guide first.

export const SITE = {
  /** Legal/brand name. No trademark symbol -- guide, Naming and Trademark Rules. */
  name: 'Imagination Applied',
  origin: 'https://imaginationapplied.ai',

  /** Guide, section 3, "Recommended description". */
  description:
    "Imagination Applied helps leaders and teams turn AI's possibilities into useful work, with imagination and judgment.",

  /** Guide, section 12, "Company Boilerplate". */
  boilerplate:
    "Imagination Applied brings Artistic Intelligence into organizations through speaking, focused change engagements, and ongoing advisory and coaching. Engagements are shaped around the client's actual work and the people involved.",

  /** Company promise. */
  hero: "Turn AI's possibilities into useful work.",

  /** Guide, section 3, "Optional internal line". */
  tagline: 'Artistic Intelligence, applied.',

  founder: 'Josh Penzell',
  founderSite: 'https://www.joshpenzell.com',
  consultation: 'https://meetings-na2.hubspot.com/josh-penzell/consultation',
  linkedin: 'https://www.linkedin.com/company/imaginationapplied',

  /**
   * The address shown on the contact page. Confirmed by Josh 2026-08-10.
   * The live value is the ia.global.contactEmail block; this is the fallback.
   */
  contactEmail: 'josh@imaginationapplied.ai',

  repo: 'https://github.com/jpenzell/imagination-applied',

  /** Fallback social card image. */
  ogImage: '/og-default.png',
} as const;

export const NAV = [
  { href: '/keynotes-and-workshops/', label: 'Keynotes' },
  { href: '/rehearsal-room/', label: 'Focused engagements' },
  { href: '/executive-advisory/', label: 'Advisory & coaching' },
  { href: '/learning-design/', label: 'Learning design' },
  { href: '/case-studies/', label: 'Work' },
  { href: '/how-we-work/', label: 'How we work' },
  { href: '/lab/', label: 'Lab' },
  { href: '/publications/', label: 'Research' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
] as const;

export const DOORS = [
  {
    href: '/keynotes-and-workshops/',
    title: 'Keynotes and interactive workshops',
    for: "Open up what's possible. Give your audience a new way to understand AI and a practical opportunity to use their own judgment. Relevant examples and live exploration connect the ideas to their work.",
    outcome: 'Relevant possibilities, shared language, participation, and a useful next step.',
    cta: 'Bring Josh to your stage',
  },
  {
    href: '/rehearsal-room/',
    title: 'Focused working engagements',
    for: "Kickstart a meaningful change. Choose where AI could make a useful difference and get a real attempt underway. We prepare with your sponsor, work with your team's material, and follow up after you try the approach.",
    outcome: 'An agreed priority, a worked example or approach, clear responsibilities, and review after an actual attempt.',
    cta: 'Explore a focused engagement',
  },
  {
    href: '/executive-advisory/',
    title: 'Ongoing advisory and coaching',
    for: 'Keep moving with an advisor who knows your work. Bring the decisions and difficulties that emerge as you put AI to work. Regular conversations, review of actual work, and agreed access between meetings give you a continuing thinking partner.',
    outcome: 'Regular working conversations, review of real work, coaching, and agreed access between meetings.',
    cta: 'Explore ongoing advisory',
  },
] as const;

/** Canonical working arc, brand guide v2.0. */
export const PRACTICE = [
 {name:'Direct',subtitle:'What play are we in?',oneLiner:'Name what matters before asking people or AI to act.',move:'Define the point, audience, stakes, boundaries and evidence of a good result.'},
 {name:'Cast',subtitle:'Who and what belong in the room?',oneLiner:'Compose the ensemble the work needs.',move:'Bring together people, AI, data, tools, permissions and different perspectives.'},
 {name:'Rehearse',subtitle:'What happens when the work moves?',oneLiner:'Try the workflow while the cost of being wrong is low.',move:'Run a normal scene and a pressure scene, including ambiguity, exceptions and failure.'},
 {name:'Interpret',subtitle:'What did the attempt teach us?',oneLiner:'Read the evidence and decide what deserves to happen next.',move:'Notice consequences and choose: Pilot, Revise or Stop.'},
] as const;

/** Current research revision. The frozen 2025 release remains linked on its page. */
export const PUBLICATIONS = [
  {
    slug: 'adoption-without-confidence',
    title: 'Adoption Without Confidence',
    subtitle: 'AI use, attitudes and trust across four annual Stack Overflow Developer Surveys, 2023 to 2026',
    description:
      'Frequent use alone does not establish enthusiasm, dependable reliance or better work. From 2023 to 2025, use became more common while favorable attitudes and trust in accuracy fell among users. In 2026, the figures again combine widespread use with less favorable views, under redesigned questions.',
    ogTitle: 'Using AI every day tells us only part of the story',
    ogDescription:
      'Four annual Stack Overflow Developer Surveys, 2023 to 2026: AI use, attitudes and trust. Read the executive brief, full whitepaper, methods and limits.',
    formalTitle:
      'Adoption Without Confidence? Favorable Stance, Trust, and Reported AI-Use Frequency in the 2025 and 2026 Stack Overflow Surveys',
    author: 'Josh Penzell',
    version: '3.2.0',
    datePublished: '2026-08-12',
    dateModified: '2026-11-16',
    series: 'Open Research Series',
    license: 'MIT',
    licenseUrl: 'https://opensource.org/licenses/MIT',
    doi: null as string | null,
    previousVersionDoi: '10.5281/zenodo.21896528',
    conceptDoi: '10.5281/zenodo.21896527',
    researchRepo: 'https://github.com/jpenzell/ai-adoption-paradox/tree/v3.2.0',
    researchRelease: 'https://github.com/jpenzell/ai-adoption-paradox/releases/tag/v3.2.0',
    ogImage: '/publications/adoption-without-confidence/daily-use-by-attitude-2026.png',
  },
] as const;
