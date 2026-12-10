// Retail titles, availability and purchase links are maintained by the Press store.
export const SERIES = [
  {
    slug: 'forgotten-playbook-library',
    collection: 'https://press.imaginationapplied.ai/collections/forgotten-playbook/',
    name: 'The Forgotten Playbook Library',
    tagline:
      'Overlooked public-domain ideas, rebuilt for modern families, educators, facilitators and communities.',
    audience: 'Anyone running a room: parents, teachers, librarians, camp and group leaders.',
  },
  {
    slug: 'the-past-tests-you',
    collection: 'https://press.imaginationapplied.ai/collections/past-tests-you/',
    name: 'The Past Tests You',
    tagline: 'First answer the archive. Then judge the archive.',
    audience:
      'Readers who want history to be playable rather than recited — and are willing to be graded by it.',
  },
  {
    slug: 'stories-that-rehearsed-tomorrow',
    collection: 'https://press.imaginationapplied.ai/collections/stories-that-rehearsed-tomorrow/',
    name: 'Stories That Rehearsed Tomorrow',
    tagline:
      'Annotated documentary editions of the moments when people imagined a technology before they had it.',
    audience:
      'Readers of technology history and speculative fiction.',
  },
] as const;

export const BOOK = {
  title: 'Artistic Intelligence',
  subtitle: 'A Manifesto',
  author: 'Josh Penzell',
  status: 'Forthcoming',
  premise:
    'Artistic Intelligence is what we use when the answer is not waiting to be found—it has to be made.',
} as const;
