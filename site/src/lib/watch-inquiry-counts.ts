import { START_EVENT } from './inquiry-counts.ts';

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
