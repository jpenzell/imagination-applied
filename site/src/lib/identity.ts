import { SITE } from '../consts';

// Shared with the personal site's canonical Person and company Organization.
// A person and a company are related entities, not sameAs identities.
export const PERSON_ID = `${SITE.founderSite}/#person`;
export const ORGANIZATION_ID = `${SITE.origin}/#organization`;
export const WEBSITE_ID = `${SITE.origin}/#website`;

export const ENTITY_GRAPH = [
  {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE.name,
    url: SITE.origin,
    description: SITE.description,
    slogan: SITE.hero,
    founder: { '@id': PERSON_ID },
    employee: { '@id': PERSON_ID },
    sameAs: [SITE.linkedin],
    knowsAbout: [
      'Artistic Intelligence', 'Creativity', 'Innovation', 'Human judgment',
      'TheaterThink', 'Work design', 'Organizational change',
      'Leadership development', 'Artificial intelligence',
    ],
  },
  {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE.founder,
    url: SITE.founderSite,
    jobTitle: 'Principal, Innovation & Enablement',
    worksFor: { '@id': ORGANIZATION_ID },
    sameAs: ['https://www.linkedin.com/in/josh-penzell/'],
  },
  {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE.origin,
    name: SITE.name,
    publisher: { '@id': ORGANIZATION_ID },
    inLanguage: 'en',
  },
];
