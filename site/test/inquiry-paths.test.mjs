import assert from 'node:assert/strict';
import test from 'node:test';
import { inquiryAttribution } from '../src/lib/inquiry-attribution.ts';
import { inquiryPrompt, inquiryReference } from '../src/lib/inquiry.ts';
import { onRequest as contact } from '../functions/api/contact.ts';

test('explicit campaign and entry page survive an internal inquiry link', () => {
  for (const [path, source, medium, campaign, content] of [
    ['/rehearsal-room/', 'joshpenzell.com', 'referral', 'shared_lab', 'who_did_the_thinking_takeaway'],
    ['/publications/adoption-without-confidence/', 'linkedin', 'organic_social', 'adoption_without_confidence', 'company_research_link'],
  ]) {
    const tags = { utm_source: source, utm_medium: medium, utm_campaign: campaign, utm_content: content };
    const arrival = inquiryAttribution(path, new URLSearchParams(tags).toString(), '', null);
    assert.deepEqual(arrival, { landingPage: path, ...tags });
    assert.deepEqual(inquiryAttribution('/contact/', '?topic=consulting&context=adoption-research', 'https://imaginationapplied.ai' + path, arrival), arrival);
  }
});

test('untagged referrals record fixed service labels without retaining a URL, query or private hostname', () => {
  const visit = referrer => inquiryAttribution('/case-studies/', '', referrer, null);
  assert.deepEqual(visit('https://www.google.com/search?q=private'), { landingPage: '/case-studies/', utm_source: 'google', utm_medium: 'organic' });
  assert.deepEqual(visit('https://www.linkedin.com/in/private-name'), { landingPage: '/case-studies/', utm_source: 'linkedin', utm_medium: 'referral' });
  for (const referrer of ['', 'https://unspecified.example/private', 'https://linkedin.com.example/', 'https://imaginationapplied.ai/']) {
    assert.deepEqual(visit(referrer), { landingPage: '/case-studies/' });
  }
  const saved = { landingPage: '/lab/', utm_source: 'joshpenzell.com', utm_content: 'lab_company_cta' };
  assert.deepEqual(inquiryAttribution('/contact/', '', 'https://www.google.com/', saved), { landingPage: '/contact/', utm_source: 'google', utm_medium: 'organic' });
  assert.deepEqual(inquiryAttribution('/lab/', '?utm_source=linkedin', '', saved), { landingPage: '/lab/', utm_source: 'linkedin' });
});

test('only approved, included references reach intake, separately from the original message and campaign', async (t) => {
  const deliver = t.mock.method(globalThis, 'fetch', async () => Response.json({success: true, leadId: 1}, {status: 201}));
  for (const [context, label] of [['adoption-sprint', 'AI adoption sprint'], ['adoption-research', 'Adoption Without Confidence'], ['https://private.invalid/', undefined], ['constructor', undefined], ['', undefined]]) {
    const fields = {name: 'Buyer', email: 'buyer@example.invalid', message: 'Our own words.', topic: 'consulting', allowAttribution:'1', utm_content: 'lab_company_cta'};
    if (context) fields.context = context;
    const response = await contact({request: new Request('https://example.invalid/api/contact', {method: 'POST', headers:{Origin:'https://example.invalid'}, body: new URLSearchParams(fields)}), env: {PARTNER_SECRET: 'fixture', LEADS_ENDPOINT: 'https://example.invalid/receiver'}});
    assert.equal(response.status, 303);
    const payload = JSON.parse(deliver.mock.calls.at(-1).arguments[1].body);
    assert.equal(payload.inquiryContext, label);
    assert.equal(payload.sourceDetail, 'imaginationapplied.ai/contact' + (label ? '#' + context : ''));
    assert.equal(payload.message, fields.message);
    assert.equal(payload.campaign.content, fields.utm_content);
  }
  assert.match(inquiryPrompt('speaking'), /workshop/);
  assert.match(inquiryPrompt('advisory'), /decision/);
  assert.equal(inquiryReference('learning-review'), 'Learning design review');
});

test('public case, learning, Lab and research links offer only approved intake references', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const [page, expected] of [
    ['case-studies', ['learning-design/inclusion-academy', 'consulting/adoption-sprint', 'speaking/full-day-lab', 'speaking/half-day-workshop']],
    ['learning-design', ['learning-design/learning-review', 'learning-design/learning-prototype', 'learning-design/learning-build', 'learning-design/inclusion-academy']],
    ['lab', ['consulting/team-lab', 'speaking/team-lab']],
    ['publications/adoption-without-confidence/index', ['consulting/adoption-research', 'research/adoption-research']],
  ]) {
    const source = await readFile(new URL(`../src/pages/${page}.astro`, import.meta.url), 'utf8');
    const options = [];
    for (const [, href] of source.matchAll(/href="(\/contact\/\?[^"\n]+)"/g)) {
      const params = new URL(href.replaceAll('&amp;', '&'), 'https://example.invalid').searchParams;
      const context = params.get('context');
      if (!context) continue;
      assert.ok(inquiryReference(context), context);
      options.push(`${params.get('topic')}/${context}`);
    }
    assert.deepEqual(options.sort(), expected.sort(), page);
  }
});
