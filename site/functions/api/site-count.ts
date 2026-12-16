import { isChatUsageEvent, knownPage } from '../../src/lib/usage-counts.ts';
import { privateRequest, sameOriginRequest } from '../../src/lib/inquiry-counts.ts';
import { forwardCount, type CountEnv } from '../_lib/site-count.ts';

export const onRequest: PagesFunction<CountEnv> = async ({request, env}) => {
  const reply = (status: number) => new Response(null, {status, headers: {'Cache-Control': 'no-store'}});
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (!sameOriginRequest(request)) return reply(403);
  if (privateRequest(request.headers)) return reply(204);
  const url = new URL(request.url);
  if (url.search || request.headers.get('content-type') !== 'application/json') return reply(400);
  const body = request.body?.getReader();
  if (!body) return reply(400);
  let text = '';
  for (;;) {
    const { value, done } = await body.read();
    if (done) break;
    if (text.length + value.byteLength > 256) { await body.cancel(); return reply(413); }
    text += new TextDecoder().decode(value);
  }
  let input;
  try { input = JSON.parse(text); } catch { return reply(400); }
  if (!input || Object.keys(input).length !== 3 ||
      !knownPage(input.page) || !['unknown','linkedin','josh','press','internal','other'].includes(input.source)) return reply(400);
  if (!isChatUsageEvent(input.event) && !['page_view','booking_click'].includes(input.event)) return reply(400);
  // The browser sends the same explicit opt-in marker for every daily category.
  if (request.headers.get('X-IA-Daily') !== '1') return reply(204);
  return reply(await forwardCount(env, url.origin, input.event, input.page, input.source) ? 204 : 503);
};
