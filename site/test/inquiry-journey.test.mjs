import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingPlacements, companyLink, inquiryJourney } from '../src/lib/inquiry-attribution.ts';
import { onRequest as contact } from '../functions/api/contact.ts';
import { onRequestGet as formPage } from '../functions/contact/index.ts';

test('external campaign survives a company → Josh → company handoff, an internal navigation and incomplete tags', () => {
  const external = inquiryJourney('/lab/', '?utm_source=linkedin&utm_campaign=research', '', null);
  const returned = inquiryJourney('/rehearsal-room/', '?utm_source=joshpenzell.com&utm_medium=referral&utm_campaign=shared_lab&utm_content=takeaway', '', external);
  const final = inquiryJourney('/contact/', '?utm_content=unrelated', 'https://imaginationapplied.ai/rehearsal-room/', returned);
  assert.deepEqual(final, {
    entry: '/lab/', firstTouch: { landingPage: '/lab/', utm_source: 'linkedin', utm_campaign: 'research' },
    latestTouch: { landingPage: '/rehearsal-room/', utm_source: 'joshpenzell.com', utm_medium: 'referral', utm_campaign: 'shared_lab', utm_content: 'takeaway' },
  });
  assert.deepEqual(inquiryJourney('/contact/', '', '', undefined), { entry: '/contact/' });
  assert.deepEqual(inquiryJourney('/lab/', '', 'https://joshpenzell.com/', null).firstTouch, undefined);
});

test('six scheduler placements and speaking handoffs send bounded website labels only when permitted', () => {
  const scheduler = 'https://meetings-na2.hubspot.com/josh-penzell/consultation';
  const byPlacement = { home_primary:'general', company_chat:'general', focused_hero:'rehearsal_room', focused_closing:'rehearsal_room', advisory_hero:'executive_advisory', advisory_closing:'executive_advisory' };
  assert.deepEqual(bookingPlacements, byPlacement);
  for (const [placement,campaign] of Object.entries(byPlacement)) {
    const active = companyLink(scheduler, placement, '', '', true);
    assert.deepEqual(Object.fromEntries(new URL(active).searchParams), {utm_source:'imaginationapplied.ai',utm_medium:'booking_link',utm_campaign:campaign,utm_content:placement});
    assert.equal(companyLink(active, placement, '', '', false), scheduler);
  }
  assert.equal(companyLink(scheduler, 'toString', '', '', true), scheduler);
  const speak = 'https://www.joshpenzell.com/speaking';
  const active = companyLink(speak, '', 'keynotes_stage', '', true);
  assert.equal(new URL(active).searchParams.get('utm_campaign'), 'speaking');
  assert.equal(companyLink(active, '', 'keynotes_stage', '', false), speak);
  const lab = 'https://www.joshpenzell.com/lab/who-did-the-thinking';
  assert.equal(new URL(companyLink(lab, '', '', 'who_did_the_thinking', true)).searchParams.get('utm_campaign'), 'shared_lab');
});

test('a form render creates one non-cacheable retry ID even with JavaScript disabled', async t => {
  class FixtureRewriter {
    on(selector, handler) { assert.equal(selector, 'input[name="submissionId"]'); this.handler = handler; return this; }
    transform(response) {
      let key;
      this.handler.element({setAttribute(name, value) {assert.equal(name,'value'); key=value;}});
      return new Response(key,{headers:response.headers});
    }
  }
  const installed = globalThis.HTMLRewriter;
  globalThis.HTMLRewriter = FixtureRewriter;
  t.after(() => { if (installed) globalThis.HTMLRewriter = installed; else delete globalThis.HTMLRewriter; });
  const render = () => formPage({ next: async () => new Response('<form></form>',{headers:{'content-type':'text/html','etag':'static'}}) });
  const a = await render(), b = await render();
  assert.match(a.headers.get('cache-control'), /no-store/);
  assert.equal(a.headers.has('etag'),false);
  const first=await a.text(), second=await b.text();
  assert.match(first,/^[0-9a-f-]{36}$/);
  assert.notEqual(first,second);
});

const key = '8e7f9640-430b-4bf9-839c-4c87fd348898';
const anotherKey = '0d85d2e5-59bd-4a52-8eea-0135558bf150';
const form = (fields = {}, headers = {}) => contact({
  request: new Request('https://fixture.invalid/api/contact', {method:'POST',headers:{Origin:'https://fixture.invalid',...headers},body:new URLSearchParams({
    name:'Buyer',email:'buyer@example.invalid',topic:'consulting',message:'A scoped review.',submissionId:key,...fields
  })}),
  env:{PARTNER_SECRET:'fixture', LEADS_ENDPOINT:'https://receiver.invalid/partner'},
});

test('uncertain messages replay the identical UUID; fresh and duplicate acknowledgements are correlated', async t => {
  const bodies=[];
  const fetch=t.mock.method(globalThis,'fetch', async (_endpoint, req) => {bodies.push(JSON.parse(req.body));return new Response(null,{status:503});});
  const pending=await form({message:'Review "<scope>" please.'});
  assert.equal(pending.status,502);
  const html=await pending.text();
  assert.ok(html.includes('Retry this message'));
  assert.ok(html.includes(`name="submissionId" value="${key}"`));
  assert.ok(html.includes('&quot;&lt;scope&gt;&quot;'));
  fetch.mock.mockImplementation(async (_endpoint, req) => {bodies.push(JSON.parse(req.body));return Response.json({success:true,leadId:1,submissionId:key,duplicate:true},{status:200});});
  assert.equal((await form({message:'Review "<scope>" please.'})).status,303);
  assert.deepEqual(bodies[0],bodies[1]);
  fetch.mock.mockImplementation(async () => Response.json({success:true,leadId:1,submissionId:anotherKey,duplicate:false},{status:201}));
  assert.equal((await form()).status,502);
  assert.equal((await form({submissionId:anotherKey})).status,303);
  fetch.mock.mockImplementation(async () => new Response(null,{status:409}));
  assert.equal((await form()).status,409);
  assert.equal((await form({submissionId:'invalid'})).status,400);
});

test('server forwards both sanitized touches and drops campaign fields for privacy signals', async t => {
  const bodies=[];
  t.mock.method(globalThis,'fetch',async (_url,req) => {bodies.push(JSON.parse(req.body));return Response.json({success:true,leadId:1,submissionId:key,duplicate:false},{status:201});});
  const fields={allowAttribution:'1',firstTouch:JSON.stringify({landingPage:'/lab/',utm_source:'linkedin',name:'drop',utm_campaign:'research'}),
    latestTouch:JSON.stringify({landingPage:'/rehearsal-room/',utm_source:'joshpenzell.com',utm_medium:'referral',utm_content:'lab_offer'}),
    utm_source:'untrusted_disagreement',landingPage:'/other/'};
  assert.equal((await form(fields)).status,303);
  assert.deepEqual(bodies[0].firstTouch,{landingPage:'/lab/',utm_source:'linkedin',utm_campaign:'research'});
  assert.deepEqual(bodies[0].latestTouch,JSON.parse(fields.latestTouch));
  assert.equal(bodies[0].campaign.source,'linkedin'); assert.equal(bodies[0].landingPage,'/lab/');
  assert.equal((await form({allowAttribution:'1',firstTouch:fields.latestTouch,latestTouch:fields.firstTouch})).status,303);
  assert.equal(bodies.at(-1).firstTouch,undefined); assert.equal(bodies.at(-1).latestTouch,undefined);
  for (const allowAttribution of ['', '0']) {
    assert.equal((await form({...fields,allowAttribution})).status,303);
    assert.equal(bodies.at(-1).firstTouch,undefined);
    assert.equal(bodies.at(-1).campaign.source,'');
  }
  for (const headers of [{'Sec-GPC':'1'},{DNT:'1'},{Origin:'https://other.invalid'}]) {
    assert.equal((await form(fields,headers)).status,303);
    const body=bodies.at(-1);assert.equal(body.firstTouch,undefined);assert.equal(body.latestTouch,undefined);
    assert.equal(body.campaign.source,'');assert.equal(body.landingPage,'/contact/');
  }
});
