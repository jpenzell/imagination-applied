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

// These are independent aggregate events. A quick submission can reach the server before
// the first-edit request finishes; delivery and its receipt must not wait for that request.
export function watchInquiryCounts(form: HTMLFormElement, allowed: () => boolean, allowDaily: () => boolean = () => false): void {
  let attempted = false;
  let receiptEligible = false;
  let submitting = false;
  const controls = new Set(['name', 'email', 'organization', 'topic', 'message']);
  form.addEventListener('input', event => {
    if (attempted || !event.isTrusted || !controls.has((event.target as HTMLInputElement | null)?.name ?? '') || !allowed()) return;
    attempted = true;
    receiptEligible = true;
    void fetch('/api/inquiry-start', {
      method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'origin', keepalive: true,
      headers: { 'X-IA-Event': START_EVENT, ...(allowDaily() && { 'X-IA-Daily': '1' }) },
    }).catch(() => {});
  });
  form.addEventListener('submit', () => { submitting = receiptEligible && allowed(); });
  form.addEventListener('formdata', event => {
    if (submitting && allowed()) {
      event.formData.set('countedStart', '1');
      if (allowDaily()) event.formData.set('dailyCount', '1');
      receiptEligible = false;
    }
    submitting = false;
  });
}
