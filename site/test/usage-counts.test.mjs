import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/site-count.ts';
import { isChatUsageEvent, knownPage, optedIn, usageBucket } from '../src/lib/usage-counts.ts';

const origin = 'https://imaginationapplied.ai';
const env = { PARTNER_SECRET: 'local-fixture-only', LEADS_ENDPOINT: 'https://fixture.invalid/api/partner/leads' };
const event = { event: 'page_view', page: '/rehearsal-room/', source: 'josh' };
const headers = { Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' };

function request(body = event, options = {}) {
  return new Request(options.url ?? origin + '/api/site-count', {
    method: 'POST', headers: { ...headers, ...options.headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('page counts require explicit opt-in and honor browser and storage privacy choices', () => {
  for (const preference of [null, '', '{}', 'null', 'false', '{"analytics":false}', '{"analytics":"true"}', '{']) {
    assert.equal(optedIn({}, () => preference), false);
  }
  assert.equal(optedIn({}, () => { throw Error('Storage unavailable'); }), false);
  const allow = () => '{"analytics":true,"unrelated":true}';
  assert.equal(optedIn({}, allow), true);
  for (const browser of [{globalPrivacyControl:true}, {doNotTrack:'1'}, {doNotTrack:'YES'}]) {
    assert.equal(optedIn(browser, allow), false);
  }
});

test('categorization discards free text, URL paths, query values and unknown page names', () => {
  assert.equal(knownPage('/rehearsal-room/'), true);
  for (const privatePath of ['/contact/thanks/', '/customer-name/', '/lab/?session=value']) assert.equal(knownPage(privatePath), false);
  for (const [search, referrer, source] of [
    ['', '', 'unknown'], ['', 'https://www.linkedin.com/feed/?record=private', 'linkedin'],
    ['', 'https://www.joshpenzell.com/speaking?booking=private', 'josh'],
    ['', 'https://press.imaginationapplied.ai/books/example', 'press'],
    ['', 'https://imaginationapplied.ai/lab/', 'internal'], ['', 'https://example.invalid/private', 'other'],
    ['?utm_source=LinkedIn&utm_content=private', 'https://joshpenzell.com/about', 'linkedin'],
    ['?utm_source=unlisted-campaign', '', 'other'],
  ]) assert.equal(usageBucket(search, referrer), source);
});

test('the page counter forwards only permitted event categories to the partner route', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status:204}));
  const warnings = t.mock.method(console, 'warn', () => {});
  const enabled = {headers:{'X-IA-Daily':'1'}};
  for (const allowed of [event, {...event,event:'booking_click',source:'linkedin'}]) {
    const initial = upstream.mock.callCount();
    for (const gate of [{}, {'X-IA-Daily':'0'}, {'X-IA-Daily':'1, 0'}, {'X-IA-Daily':'1', DNT:'1'}, {'X-IA-Daily':'1', 'Sec-GPC':'1'}]) {
      assert.equal((await onRequest({request:request(allowed,{headers:gate}),env})).status,204);
    }
    assert.equal(upstream.mock.callCount(),initial);
    const result = await onRequest({request:request(allowed,enabled),env});
    assert.equal(upstream.mock.callCount(),initial+1);
    assert.equal(result.status,204);
    assert.equal(result.headers.get('cache-control'),'no-store');
    const [url, options] = upstream.mock.calls.at(-1).arguments;
    assert.equal(url.toString(),'https://fixture.invalid/api/partner/site-counts');
    assert.deepEqual(options.headers,{'Content-Type':'application/json','x-partner-secret':env.PARTNER_SECRET});
    assert.deepEqual(JSON.parse(options.body),allowed);
  }
  const before = upstream.mock.callCount();
  for (const body of [{...event, profile:'example'}, {...event,event:'form_receipt'}, {...event,page:'/private/'},
    {...event,source:'public@example.invalid'}, {event:'page_view',page:'/'}, [], null, 'malformed']) {
    assert.equal((await onRequest({request:request(body),env})).status,400);
  }
  assert.equal((await onRequest({request:request('a'.repeat(257)),env})).status,413);
  assert.equal((await onRequest({request:request(event,{url:origin+'/api/site-count?extra=private'}),env})).status,400);
  assert.equal((await onRequest({request:request(event,{headers:{Origin:'https://other.invalid'}}),env})).status,403);
  assert.equal((await onRequest({request:new Request(origin+'/api/site-count'),env})).status,405);
  for (const signal of [{'Sec-GPC':'1'},{DNT:'1'},{DNT:'yes'}]) {
    assert.equal((await onRequest({request:request(event,{headers:signal}),env})).status,204);
  }
  assert.equal(warnings.mock.callCount(),0);
  assert.equal((await onRequest({request:request(event,enabled),env:{}})).status,503);
  const preview = 'https://preview.example.invalid';
  assert.equal((await onRequest({request:request(event,{url:preview+'/api/site-count',headers:{Origin:preview,...enabled.headers}}),env})).status,503);
  assert.equal(upstream.mock.callCount(),before);
  assert.deepEqual(warnings.mock.calls.map(call => call.arguments), [['company daily count failed:', 'unconfigured']]);
});

test('failed opted-in forwards expose only fixed diagnostic categories', async t => {
  const warnings = t.mock.method(console, 'warn', () => {});
  const partner = t.mock.method(globalThis, 'fetch');
  const failures = [[301,'redirect'],[401,'authorization'],[403,'authorization'],[400,'rejected'],
    [200,'rejected'],[500,'unavailable'],[null,'unavailable']];
  for (const [status] of failures) {
    partner.mock.mockImplementation(async () => {
      if (!status) throw new Error('fixture details');
      return new Response('fixture details',{status});
    });
    const result = await onRequest({request:request(event,{headers:{'X-IA-Daily':'1'}}),env});
    assert.equal(result.status,503);
    assert.equal(await result.text(),'');
  }
  assert.deepEqual(warnings.mock.calls.map(call => call.arguments),failures.map(([,reason]) => ['company daily count failed:',reason]));
});

test('chat counts require the daily opt-in marker and send only a category, public page and source', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status:204}));
  for (const name of ['chat_open','chat_message','chat_handoff']) {
    assert.equal(isChatUsageEvent(name), true);
    const body = {...event, event:name};
    const before = upstream.mock.callCount();
    for (const gate of [{}, {'X-IA-Daily':'0'}, {'X-IA-Daily':'1', DNT:'1'}, {'X-IA-Daily':'1', 'Sec-GPC':'1'}]) {
      assert.equal((await onRequest({request:request(body,{headers:gate}),env})).status,204);
    }
    assert.equal(upstream.mock.callCount(),before);
    const enabled = {headers:{'X-IA-Daily':'1'}};
    for (const invalid of [{...body, transcript:'fixture text'}, {...body, source:'not-a-source'}, {...body, page:'/private/'}]) {
      assert.equal((await onRequest({request:request(invalid,enabled),env})).status,400);
    }
    assert.equal(upstream.mock.callCount(),before);
    assert.equal((await onRequest({request:request(body,enabled),env})).status,204);
    assert.equal(upstream.mock.callCount(),before+1);
    assert.deepEqual(JSON.parse(upstream.mock.calls.at(-1).arguments[1].body),body);
  }
  for (const invalid of ['page_view','chat_text',{event:'chat_open',text:'fixture'},null]) {
    assert.equal(isChatUsageEvent(invalid),false);
  }
});

test('confirmed form events join the daily report only with a separate explicit choice', async t => {
  const { onRequest: start } = await import('../functions/api/inquiry-start.ts');
  const { onRequest: contact } = await import('../functions/api/contact.ts');
  const { START_EVENT } = await import('../src/lib/inquiry-counts.ts');
  const { randomUUID } = await import('node:crypto');
  const submissionId = randomUUID();
  let receiptStatus = 201;
  const totals = [];
  const intake = [];
  const tasks = [];
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (new URL(url).pathname === '/api/partner/site-counts') {
      totals.push(JSON.parse(options.body));
      return new Response(null, {status:204});
    }
    intake.push(JSON.parse(options.body));
    return Response.json({success:true, leadId:1, submissionId, duplicate: receiptStatus === 200}, {status:receiptStatus});
  });
  const ctx = request => ({request,env,waitUntil:task => tasks.push(task)});
  for (const [extra, want] of [[{},0],[{'X-IA-Daily':'1','Sec-GPC':'1'},0],[{'X-IA-Daily':'1'},1]]) {
    const result = await start(ctx(new Request(origin + '/api/inquiry-start',{
      method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'same-origin','X-IA-Event':START_EVENT,...extra},
    })));
    assert.equal(result.status,204);
    await Promise.all(tasks);
    assert.equal(totals.length,want);
  }
  for (const [marked,daily,privacy,status,expected] of [
    [false,true,false,201,1], [true,false,false,201,1], [true,true,true,201,1],
    [true,'ambiguous',false,201,1], [true,true,false,201,2], [true,true,false,200,2],
  ]) {
    receiptStatus = status;
    const body = new URLSearchParams({name:'Fixture',email:'fixture@example.invalid',message:'Local validation',submissionId});
    if (marked) body.set('countedStart','1');
    if (daily) body.set('dailyCount','1');
    if (daily === 'ambiguous') body.append('dailyCount','0');
    const result = await contact(ctx(new Request(origin + '/api/contact',{
      method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'same-origin',...(privacy && {DNT:'1'})},body,
    })));
    assert.equal(result.status,303);
    await Promise.all(tasks);
    assert.equal(totals.length,expected);
  }
  assert.deepEqual(totals,[
    {event:'form_start',page:'/contact/',source:'unknown'},
    {event:'form_receipt',page:'/contact/',source:'unknown'},
  ]);
  assert.ok(intake.length > 0);
  assert.ok(intake.every(row => !('dailyCount' in row) && !('countedStart' in row)));
});

test('Workers can forward an opted-in count and will never follow a partner redirect', async t => {
  const { forwardCount } = await import('../functions/_lib/site-count.ts');
  t.mock.method(console, 'warn', () => {});
  let calls=0;
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.equal(init.redirect, 'manual');
    assert.deepEqual(Object.keys(init).sort(), ['body','headers','method','redirect','signal']);
    calls++;
    return calls===1 ? new Response(null,{status:204}) : Response.redirect('https://example.invalid',307);
  });
  assert.equal(await forwardCount(env,origin,event.event,event.page,event.source),true);
  assert.equal(await forwardCount(env,origin,event.event,event.page,event.source),false);
  assert.equal(calls,2);
});
