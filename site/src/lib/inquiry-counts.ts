// These are aggregate event names. Neither event carries a visitor or form identifier.
export const START_EVENT = 'company_inquiry_form_start';
export const RECEIPT_EVENT = 'company_inquiry_form_receipt';
const optedOutDnt = (value: string | null | undefined) => value === '1' || value?.toLowerCase() === 'yes';

export function privateRequest(headers: Headers): boolean {
  return headers.get('Sec-GPC') === '1' || optedOutDnt(headers.get('DNT'));
}

export function sameOriginRequest(request: Request): boolean {
  const site = request.headers.get('Sec-Fetch-Site');
  return request.headers.get('Origin') === new URL(request.url).origin && (site === null || site === 'same-origin');
}

export function allowsFormCounts(browser: { globalPrivacyControl?: boolean; doNotTrack?: string | null }, readPreference: () => string | null): boolean {
  if (browser.globalPrivacyControl || optedOutDnt(browser.doNotTrack)) return false;
  try {
    const preference = readPreference();
    return preference === null || JSON.parse(preference)?.analytics === true;
  } catch { return false; }
}
