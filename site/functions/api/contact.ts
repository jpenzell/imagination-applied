import { forwardCount } from '../_lib/site-count.ts';
import { RECEIPT_EVENT, privateRequest, sameOriginRequest } from '../../src/lib/inquiry-counts.ts';
import { inquiryReference } from '../../src/lib/inquiry.ts';
import { campaignToken, landingPath, touchForRole } from '../../src/lib/inquiry-attribution.ts';
import { leadReceipt } from '../../src/lib/lead-receipt.ts';

// Cloudflare Pages Function — POST /api/contact
//
// The contact and book-interest forms run as Pages Functions. This form requires no
// client JavaScript: the form is a plain HTML POST and this replies with a
// 303 redirect.
//
// Submissions go into the joshpenzell.com leads system rather than to an
// inbox, so an enquiry from here lands in the same place as every other lead,
// with the same scoring, attribution and HubSpot sync. One admin, one CRM.
//
// It posts to /api/partner/leads, not the public /api/leads: that route
// requires a solved proof-of-work token (botCheckMiddleware) which a server
// has no browser to solve. The partner route authenticates with a shared
// secret instead, which is stronger for a caller that can hold one.
//
// Environment (set in the Cloudflare Pages dashboard, never in the repo):
//   PARTNER_SECRET   — must equal IA_PARTNER_SECRET on joshpenzell.com
//   LEADS_ENDPOINT   — optional override, defaults to production
//   CONTACT_FALLBACK — optional email address shown if delivery fails

interface Env {
  PARTNER_SECRET?: string;
  LEADS_ENDPOINT?: string;
  CONTACT_FALLBACK?: string;
}

const DEFAULT_ENDPOINT = 'https://joshpenzell.com/api/partner/leads';
const MAX = { name: 120, email: 200, organization: 200, topic: 40, message: 6000 } as const;

const TOPICS = new Set(['learning-design', 'rehearsal-day', 'rehearsal-30', 'practice', 'advisory', 'prototype', 'capability', 'consulting', 'workshop', 'speaking', 'research', 'other']);

function page(title: string, body: string, status: number): Response {
  // Plain HTML so a failure is readable without JavaScript, and styled with
  // the site's own stylesheet so it does not look like a crash.
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Imagination Applied</title>
<link rel="stylesheet" href="/styles.css"></head>
<body><main id="main"><section class="wrap page-head">
<h1>${title}</h1>${body}
</section></main></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } }
  );
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function problem(message: string, status: number, env: Env, retryFields?: Record<string, string>): Response {
  const retry = retryFields ? `<form method="post" action="/api/contact">${Object.entries(retryFields).map(([key, value]) =>
    `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value)}">`).join('')}<button type="submit">Retry this message</button></form>` : '';
  const fallback = env.CONTACT_FALLBACK
    ? ` Or email <a href="mailto:${escapeHtml(env.CONTACT_FALLBACK)}">${escapeHtml(env.CONTACT_FALLBACK)}</a>.`
    : '';
  return page(
    'That did not go through',
    `<p class="lede">${message}</p>${retry}<p><a href="/contact/">Back to the contact form</a>.${fallback}</p>`,
    status
  );
}

function field(form: FormData, key: keyof typeof MAX): string {
  const raw = form.get(key);
  return typeof raw === 'string' ? raw.trim().slice(0, MAX[key]) : '';
}

// Anything that is not a POST gets a plain 405 rather than falling through to
// the static asset handler, which would otherwise serve a page (or the 404) at
// a URL that is not a page at all.
export const onRequest: PagesFunction<Env> = async (ctx) => {
  if (ctx.request.method === 'POST') return onRequestPost(ctx);
  return new Response('Method Not Allowed. This endpoint accepts POST from the contact form.', {
    status: 405,
    headers: { allow: 'POST', 'content-type': 'text/plain; charset=utf-8' },
  });
};

const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem('We could not read the form submission.', 400, env);
  }

  // Honeypot: a real person never sees this field. Return the success page so
  // a bot learns nothing from the difference.
  if ((form.get('company_website') as string | null)?.trim()) {
    return Response.redirect(new URL('/contact/thanks/', request.url).href, 303);
  }

  const name = field(form, 'name');
  const email = field(form, 'email');
  const organization = field(form, 'organization');
  const topicRaw = field(form, 'topic');
  const message = field(form, 'message');

  if (!name || !email || !message) {
    return problem('Please include your name, your email address, and a message.', 400, env);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return problem('That email address does not look right.', 400, env);
  }

  const context = form.get('context');
  const reference = inquiryReference(context);
  const topic = TOPICS.has(topicRaw) ? topicRaw : 'other';

  if (!env.PARTNER_SECRET) {
    console.error('contact: PARTNER_SECRET is not configured');
    return problem('The contact form is not finished being set up.', 500, env);
  }

  const suppliedId = form.get('submissionId');
  const validId = typeof suppliedId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(suppliedId);
  if (suppliedId && !validId) return problem('Please open a fresh contact form and try again.', 400, env);
  const submissionId = validId ? suppliedId : crypto.randomUUID();
  const attribution = form.getAll('allowAttribution');
  const collect = attribution.length === 1 && attribution[0] === '1' &&
    sameOriginRequest(request) && !privateRequest(request.headers);
  const readTouch = (key: 'firstTouch' | 'latestTouch') => {
    const raw = form.get(key);
    if (!collect || typeof raw !== 'string' || raw.length > 1024) return;
    try { return touchForRole(JSON.parse(raw), key); } catch { return; }
  };
  const firstTouch = readTouch('firstTouch');
  const latestTouch = readTouch('latestTouch');
  const active = firstTouch ?? latestTouch;
  const campaignField = (key: 'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_content') =>
    collect ? campaignToken(active ? active[key] : form.get(key)) : '';
  const campaign = {
    source: campaignField('utm_source'), medium: campaignField('utm_medium'),
    name: campaignField('utm_campaign'), content: campaignField('utm_content'),
  };
  const landingPage = active?.landingPage || (collect && landingPath(form.get('landingPage'))) || '/contact/';
  const retryFields: Record<string, string> = {
    name, email, organization, topic, message, submissionId, landingPage,
    utm_source: campaign.source, utm_medium: campaign.medium, utm_campaign: campaign.name, utm_content: campaign.content,
  };
  if (collect) retryFields.allowAttribution = '1';
  if (reference && typeof context === 'string') retryFields.context = context;
  if (firstTouch) retryFields.firstTouch = JSON.stringify(firstTouch);
  if (latestTouch) retryFields.latestTouch = JSON.stringify(latestTouch);

  let res: Response;
  try {
    res = await fetch(env.LEADS_ENDPOINT ?? DEFAULT_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-partner-secret': env.PARTNER_SECRET,
      },
      body: JSON.stringify({
        submissionId, firstTouch, latestTouch,
        email,
        name,
        organization,
        topic,
        message,
        sourceDetail: reference ? `imaginationapplied.ai/contact#${context}` : 'imaginationapplied.ai/contact',
        ...(reference && { inquiryContext: reference }),
        campaign, landingPage,
      }),
    });
  } catch (err) {
    console.error('contact: leads endpoint unreachable', err);
    return problem('We could not deliver that message. Please try again shortly.', 502, env, retryFields);
  }

  if (!res.ok) {
    console.error('contact: leads endpoint returned', res.status);
    // 429 is the rate limiter, and is worth saying plainly rather than
    // reporting as a generic failure the sender cannot act on.
    if (res.status === 409) return problem('This submission was already used for a different inquiry. Open a fresh contact form to send a new message.', 409, env);
    if (res.status === 429) {
      return problem('That is a few more messages than we allow at once. Please try again in a little while.', 429, env, retryFields);
    }
    return problem('We could not deliver that message. Please try again shortly.', 502, env, retryFields);
  }

  const receipt = await leadReceipt(res, validId ? submissionId : undefined);
  if (!receipt) {
    console.error('contact: leads endpoint returned no confirmation');
    return problem('We could not confirm that we received your message.', 502, env, retryFields);
  }

  const counted = form.getAll('countedStart');
  const daily = form.getAll('dailyCount');
  if (receipt === 'created' && counted.length === 1 && counted[0] === '1' &&
      daily.length === 1 && daily[0] === '1' && sameOriginRequest(request) && !privateRequest(request.headers)) {
    console.log(JSON.stringify({ event: RECEIPT_EVENT }));
    waitUntil(forwardCount(env, new URL(request.url).origin, 'form_receipt', '/contact/', 'unknown'));
  }
  return Response.redirect(new URL('/contact/thanks/', request.url).href, 303);
};
