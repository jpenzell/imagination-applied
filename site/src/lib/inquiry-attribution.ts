const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;
export type InquiryAttribution = Partial<Record<typeof campaignKeys[number], string>> & { landingPage: string };
export interface InquiryJourney {
  entry: string;
  firstTouch?: InquiryAttribution;
  latestTouch?: InquiryAttribution;
}

export function campaignToken(value: unknown): string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(value) ? value : '';
}

export function landingPath(value: unknown): string {
  return typeof value === 'string' && /^\/[a-z0-9/-]{0,239}$/i.test(value) && !value.includes('//') ? value : '';
}

// Keep only known path and campaign primitives. A URL, identifier or message is never required.
export function cleanTouch(value: unknown): InquiryAttribution | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const fields = value as Record<string, unknown>;
  const landingPage = landingPath(fields.landingPage);
  if (!landingPage || !campaignToken(fields.utm_source)) return;
  const touch: InquiryAttribution = { landingPage };
  for (const key of campaignKeys) {
    const tag = campaignToken(fields[key]);
    if (tag) touch[key] = tag;
  }
  return touch;
}

const house = new Set(['joshpenzell.com', 'press.imaginationapplied.ai', 'imaginationapplied.ai']);
const internal = (touch?: InquiryAttribution) => !!touch?.utm_source && house.has(touch.utm_source.toLowerCase().replace(/^www\./, ''));

export function touchForRole(value: unknown, role: 'firstTouch' | 'latestTouch'): InquiryAttribution | undefined {
  const touch = cleanTouch(value);
  return touch && internal(touch) === (role === 'latestTouch') ? touch : undefined;
}

const referrals = new Map<string, [string, string]>([
  ['joshpenzell.com', ['joshpenzell.com', 'referral']],
  ['press.imaginationapplied.ai', ['press.imaginationapplied.ai', 'referral']],
  ['linkedin.com', ['linkedin', 'referral']], ['lnkd.in', ['linkedin', 'referral']],
  ['google.com', ['google', 'organic']], ['bing.com', ['bing', 'organic']],
  ['duckduckgo.com', ['duckduckgo', 'organic']],
]);

export function inquiryJourney(pathname: string, search: string, referrer: string, saved: unknown): InquiryJourney {
  const path = landingPath(pathname) || '/';
  const prior = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const legacy = cleanTouch(prior);
  const first = cleanTouch(prior.firstTouch) ?? legacy;
  const latest = cleanTouch(prior.latestTouch) ?? legacy;
  const journey: InquiryJourney = { entry: landingPath(prior.entry) || landingPath(prior.landingPage) || path };
  if (first && !internal(first)) journey.firstTouch = first;
  if (latest && internal(latest)) journey.latestTouch = latest;
  const params = new URLSearchParams(search);
  let arrival = cleanTouch({ ...Object.fromEntries(params), landingPage: path });
  if (!arrival) {
    try {
      const url = new URL(referrer);
      const category = referrals.get(url.hostname.replace(/^www\./, ''));
      if (url.protocol === 'https:' && category) arrival = { landingPage: path, utm_source: category[0], utm_medium: category[1] };
    } catch { /* Direct and unrecognized visits have no attributed source. */ }
  }
  if (arrival) {
    if (internal(arrival)) journey.latestTouch = arrival;
    else if (!journey.firstTouch) journey.firstTouch = arrival;
  }
  return journey;
}

// Original form fields remain readable by older receivers.
export function inquiryAttribution(pathname: string, search: string, referrer: string, saved: unknown): InquiryAttribution {
  const journey = inquiryJourney(pathname, search, referrer, saved);
  return journey.firstTouch ?? journey.latestTouch ?? { landingPage: journey.entry };
}

export const bookingPlacements: Readonly<Record<string, string>> = {
  home_primary: 'general', company_chat: 'general',
  focused_hero: 'rehearsal_room', focused_closing: 'rehearsal_room',
  advisory_hero: 'executive_advisory', advisory_closing: 'executive_advisory',
};

// Only fixed brand and placement labels leave this domain. Original acquisition stays in its tab.
export function companyLink(href: string, booking: string, speaking: string, lab: string, permitted: boolean): string {
  const url = new URL(href);
  const source = 'imaginationapplied.ai';
  let medium = 'referral', campaign = '', placement = '';
  if (url.origin === 'https://meetings-na2.hubspot.com' && url.pathname === '/josh-penzell/consultation' && Object.hasOwn(bookingPlacements, booking)) {
    medium = 'booking_link';
    campaign = bookingPlacements[booking];
    placement = booking;
  } else if (url.origin === 'https://www.joshpenzell.com' && /^\/speaking\/?$/.test(url.pathname) && campaignToken(speaking)) {
    campaign = 'speaking'; placement = speaking;
  } else if (url.origin === 'https://www.joshpenzell.com' && campaignToken(lab)) {
    campaign = 'shared_lab'; placement = lab;
  } else {
    return href;
  }
  for (const key of campaignKeys) url.searchParams.delete(key);
  if (permitted) {
    url.searchParams.set('utm_source', source);
    url.searchParams.set('utm_medium', medium);
    url.searchParams.set('utm_campaign', campaign);
    url.searchParams.set('utm_content', placement);
  }
  return url.href;
}
