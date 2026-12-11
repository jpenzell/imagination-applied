// Public categories only. Never forward an arbitrary path, campaign, referrer or query.
export const companyPages = [
  '/', '/about/', '/case-studies/', '/contact/', '/executive-advisory/', '/how-we-work/',
  '/keynotes-and-workshops/', '/lab/', '/learning-design/', '/press/',
  '/press/artistic-intelligence/', '/publications/', '/publications/adoption-without-confidence/',
  '/rehearsal-room/', '/transformation-consulting/',
] as const;

export function knownPage(value: string): boolean {
  return companyPages.some(page => page === value);
}

export function usageBucket(search: string, referrer: string): string {
  const tag = new URLSearchParams(search).get('utm_source')?.toLowerCase();
  let host = '';
  try { host = referrer ? new URL(referrer).hostname.toLowerCase().replace(/^www\./, '') : ''; } catch { /* Unknown. */ }
  const source = tag || host;
  if (!source) return 'unknown';
  if (['linkedin', 'linkedin.com', 'lnkd.in'].includes(source)) return 'linkedin';
  if (['joshpenzell.com', 'www.joshpenzell.com'].includes(source)) return 'josh';
  if (source === 'press.imaginationapplied.ai') return 'press';
  if (source === 'imaginationapplied.ai') return 'internal';
  return 'other';
}

export function analyticsSignalBlocked(browser: {globalPrivacyControl?: boolean; doNotTrack?: string | null}) {
  return browser.globalPrivacyControl === true || ['1','yes'].includes(browser.doNotTrack?.toLowerCase() ?? '');
}

export function optedIn(browser: {globalPrivacyControl?: boolean; doNotTrack?: string | null}, read: () => string | null): boolean {
  if (analyticsSignalBlocked(browser)) return false;
  try { return JSON.parse(read() ?? '{}')?.analytics === true; } catch { return false; }
}
