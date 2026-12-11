const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;
export type InquiryAttribution = Partial<Record<typeof campaignKeys[number], string>> & { landingPage: string };

export function campaignToken(value: unknown): string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(value) ? value : '';
}

export function landingPath(value: unknown): string {
  return typeof value === 'string' && /^\/[a-z0-9/-]{0,239}$/i.test(value) && !value.startsWith('//') ? value : '';
}

// Categorize known public services locally. Never store an external URL, host supplied by a
// visitor, search term, account name or other referral detail.
const referrals = new Map<string, [string, string]>([
  ['joshpenzell.com', ['joshpenzell.com', 'referral']],
  ['press.imaginationapplied.ai', ['press.imaginationapplied.ai', 'referral']],
  ['linkedin.com', ['linkedin', 'referral']], ['lnkd.in', ['linkedin', 'referral']],
  ['google.com', ['google', 'organic']], ['bing.com', ['bing', 'organic']],
  ['duckduckgo.com', ['duckduckgo', 'organic']],
]);

export function inquiryAttribution(pathname: string, search: string, referrer: string, saved: unknown): InquiryAttribution {
  const landingPage = landingPath(pathname) || '/';
  const params = new URLSearchParams(search);
  const tagged: InquiryAttribution = { landingPage };
  for (const key of campaignKeys) {
    const value = campaignToken(params.get(key));
    if (value) tagged[key] = value;
  }
  if (campaignKeys.some(key => tagged[key])) return tagged;

  const previous: InquiryAttribution = { landingPage };
  if (saved && typeof saved === 'object' && 'landingPage' in saved) {
    previous.landingPage = landingPath(saved.landingPage) || landingPage;
    const fields = saved as Record<string, unknown>;
    for (const key of campaignKeys) {
      const value = campaignToken(fields[key]);
      if (value) previous[key] = value;
    }
    if (campaignKeys.some(key => previous[key])) return previous;
  }
  try {
    const url = new URL(referrer);
    const category = referrals.get(url.hostname.replace(/^www\./, ''));
    if (url.protocol === 'https:' && category) {
      return { landingPage, utm_source: category[0], utm_medium: category[1] };
    }
  } catch { /* Direct visits have no referrer. */ }
  return previous;
}
