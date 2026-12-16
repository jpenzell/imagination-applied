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
  hero: "Turn AI's possibilities into useful work, with imagination and judgment.",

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
  { href: '/keynotes-and-workshops/', label: 'Workshops & keynotes' },
  { href: '/rehearsal-room/', label: 'The Rehearsal Room' },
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
    title: 'Interactive workshops and keynotes',
    for: 'Give people a decision to make together. In a workshop, they try a response, hear what someone else understood, then try again under pressure.',
    outcome: 'Two versions of a reply, a way to spot an unsupported promise and a decision to practice back at work.',
    cta: 'Explore workshops and keynotes',
  },
  {
    href: '/rehearsal-room/',
    title: 'Focused working engagements',
    for: 'Change one part of a workflow. Josh prepares with your sponsor, works through an example with the team and comes back after you try the change.',
    outcome: 'A worked example, a named owner and a review of what happened so you can decide what to keep or revise.',
    cta: 'Explore a focused engagement',
  },
  {
    href: '/executive-advisory/',
    title: 'Ongoing advisory and coaching',
    for: 'Bring recurring decisions to an advisor who knows the history. Review actual work, get a recommendation or rehearse a conversation with Josh.',
    outcome: 'Regular conversations, agreed access between meetings and a record of decisions to revisit after you act.',
    cta: 'Explore advisory and coaching',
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
      'Adoption without confidence? AI use, attitudes and trust across four annual surveys',
    author: 'Josh Penzell',
    edition: 'Four-year edition',
    datePublished: '2026-11-16',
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
