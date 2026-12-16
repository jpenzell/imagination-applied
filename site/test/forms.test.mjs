import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest as contact } from '../functions/api/contact.ts';
import { onRequest as waitlist } from '../functions/api/waitlist.ts';

for (const [path, handler, thanks] of [
  ['contact', contact, '/contact/thanks/'],
  ['waitlist', waitlist, '/press/artistic-intelligence/thanks/'],
]) {
  test(path + ' confirms only accepted partner responses', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch');
    const request = () => handler({
      request: new Request('https://example.invalid/api/' + path, {
        method: 'POST',
        body: new URLSearchParams({ name: 'Test', email: 'test@example.invalid', message: 'Example' }),
      }),
      env: { PARTNER_SECRET: 'local-test', LEADS_ENDPOINT: 'https://example.invalid/partner' },
    });

    const fallback = new Response('<html>Home</html>', { headers: { 'content-type': 'text/html' } });
    const malformed = new Response('<html>Home</html>', { headers: { 'content-type': 'application/json' } });
    const unconfirmed = [
      null, false, 42, "wrong shape", [],
      {},
      { success: false, leadId: 10 },
      { status: 'failed' },
      { success: true },
      { success: true, leadId: 0 },
      { success: true, leadId: '10' },
      { ok: true, leadId: 10 },
    ].map(value => Response.json(value, { status: 201 }));
    const wrongStatus = Response.json({ success: true, leadId: 10 }, { status: 200 });
    for (const upstream of [fallback, malformed, wrongStatus, ...unconfirmed]) {
      fetch.mock.mockImplementation(async () => upstream);
      assert.equal((await request()).status, 502);
    }
    fetch.mock.mockImplementation(async () => new Response('', { status: 429 }));
    assert.equal((await request()).status, 429);

    for (const receipt of [{ success: true, leadId: 10 }, { success: true, leadId: 23, topic: 'consulting' }]) {
      fetch.mock.mockImplementation(async () => Response.json(receipt, { status: 201 }));
      const confirmed = await request();
      assert.equal(confirmed.status, 303);
      assert.equal(new URL(confirmed.headers.get('location')).pathname, thanks);
    }
  });
}
