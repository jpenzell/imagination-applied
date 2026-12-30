import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest as start } from '../functions/api/inquiry-start.ts';
import { onRequest as contact } from '../functions/api/contact.ts';
import { START_EVENT, RECEIPT_EVENT, allowsFormCounts } from '../src/lib/inquiry-counts.ts';
import { watchInquiryCounts } from '../src/lib/watch-inquiry-counts.ts';

const origin = 'https://example.invalid';
const originHeaders = { Origin: origin, 'Sec-Fetch-Site': 'same-origin' };

test('privacy signals or unavailable preferences suppress counting', () => {
  const none = () => null;
  assert.equal(allowsFormCounts({}, none), false);
  assert.equal(allowsFormCounts({doNotTrack: '0'}, () => '{"analytics":true}'), true);
  for (const dnt of ['1', 'yes']) assert.equal(allowsFormCounts({doNotTrack: dnt}, none), false);
  assert.equal(allowsFormCounts({globalPrivacyControl: true}, none), false);
  for (const pref of ['{"analytics":false}', '{', 'null']) assert.equal(allowsFormCounts({}, () => pref), false);
  assert.equal(allowsFormCounts({}, () => { throw new Error('Storage unavailable'); }), false);
});

test('start endpoint accepts only the same-origin empty fixed event; its log has no request data', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  const req = (extra = {}, init = {}, query = '') => start({waitUntil() {}, request: new Request(origin + '/api/inquiry-start' + query, {
    method: 'POST', headers: {...originHeaders, 'X-IA-Event': START_EVENT, ...extra}, ...init,
  })});
  assert.equal((await req({}, { method: 'GET' })).status, 405);
  for (const hdr of [{Origin: 'null'}, {Origin: 'https://other.invalid'}, {'Sec-Fetch-Site': 'cross-site'}]) {
    assert.equal((await req(hdr)).status, 403);
  }
  assert.equal((await req({}, { headers: {'X-IA-Event': START_EVENT} })).status, 403);
  assert.equal((await req({'X-IA-Event': 'something_else'})).status, 400);
  assert.equal((await req({'Content-Type':'application/json'}, {body:'{"message":"test"}'})).status, 400);
  assert.equal((await req({}, {body:new Uint8Array([1,2])})).status, 400);
  assert.equal((await req({}, {}, '?topic=other')).status, 400);
  for (const hdr of [{}, {'X-IA-Daily':'0'}, {'X-IA-Daily':'1','Sec-GPC':'1'}, {'X-IA-Daily':'1',DNT:'1'}, {'X-IA-Daily':'1',DNT:'yes'}]) {
    const result = await req(hdr);
    assert.equal(result.status, 204);
    assert.equal(result.headers.get('X-IA-Counted'), null);
  }
  assert.equal(log.mock.callCount(), 0);
  const result = await req({'X-IA-Daily':'1'});
  assert.equal(result.headers.get('X-IA-Counted'), '1');
  assert.deepEqual(log.mock.calls.map(c => c.arguments), [[JSON.stringify({event: START_EVENT})]]);
});

test('one real edit marks one eligible native submission, even before the start response', async (t) => {
  const pending = Promise.withResolvers();
  const fetch = t.mock.method(globalThis, 'fetch', () => pending.promise);
  const events = new Map();
  let allowed = true;
  watchInquiryCounts({addEventListener(name, fn) { events.set(name, fn); }}, () => allowed);
  const input = (name, isTrusted = true) => events.get('input')({isTrusted, target:{name}});
  const serialize = () => { const formData = new FormData(); events.get('formdata')({formData}); return formData.get('countedStart'); };
  input('company_website'); input('topic', false); input('allow-form-counts');
  assert.equal(events.has('focus'), false);
  assert.equal(fetch.mock.callCount(), 0);
  allowed = false; input('name'); assert.equal(fetch.mock.callCount(), 0);
  allowed = true; input('message'); input('organization');
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/inquiry-start'); assert.equal(options.credentials, 'omit'); assert.equal(options.body, undefined);
  assert.deepEqual(options.headers, {'X-IA-Event': START_EVENT, 'X-IA-Daily':'1'});
  assert.equal(serialize(), null); // inspecting FormData is not a submission
  allowed = false; events.get('submit')(); assert.equal(serialize(), null);
  allowed = true; events.get('submit')(); assert.equal(serialize(), '1');
  pending.resolve(new Response(null, {status:204, headers:{'X-IA-Counted':'1'}}));
  await pending.promise;
  events.get('submit')(); assert.equal(serialize(), null); // a late response cannot rearm the marker
});

test('only accepted measured submissions log a receipt, without contact data or lead ID', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({success:true, leadId:7}, {status:201}));
  const req = (markers, headers = {}, honeypot = false, daily = ['1']) => {
    const body = new URLSearchParams({name:'Buyer',email:'buyer@example.invalid',message:'Local fixture'});
    daily.forEach(value => body.append('dailyCount', value));
    markers.forEach(value => body.append('countedStart', value));
    if (honeypot) body.set('company_website', 'filled');
    return contact({waitUntil() {}, request: new Request(origin + '/api/contact', {method:'POST',headers:{...originHeaders,...headers},body}), env:{PARTNER_SECRET:'fixture', LEADS_ENDPOINT:origin+'/receiver'}});
  };
  for (const args of [[['1'], {}, false, []], [['1'], {}, false, ['1','0']], [[]], [['0']], [['1','1']], [['1'], {DNT:'1'}], [['1'], {'Sec-GPC':'1'}], [['1'], {Origin:'https://other.invalid'}], [['1'], {}, true]]) {
    assert.equal((await req(...args)).status, 303);
  }
  assert.equal(log.mock.callCount(), 0);
  assert.equal((await req(['1'])).status, 303);
  assert.deepEqual(log.mock.calls[0].arguments, [JSON.stringify({event: RECEIPT_EVENT})]);
  assert.equal(JSON.parse(fetch.mock.calls.at(-1).arguments[1].body).countedStart, undefined);
  fetch.mock.mockImplementation(async () => Response.json({success:true},{status:201}));
  assert.equal((await req(['1'])).status, 502);
  assert.equal(log.mock.callCount(), 1);
});
