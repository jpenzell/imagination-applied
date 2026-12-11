import { forwardCount, type CountEnv } from '../_lib/site-count.ts';
import { START_EVENT, privateRequest, sameOriginRequest } from '../../src/lib/inquiry-counts.ts';

// A fixed header and an empty body leave no input text or analytics identifier to store.
export const onRequest: PagesFunction<CountEnv> = async ({ request, env, waitUntil }) => {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (request.method !== 'POST') {
    headers.set('Allow', 'POST');
    return new Response(null, { status: 405, headers });
  }
  if (!sameOriginRequest(request)) return new Response(null, { status: 403, headers });
  if (new URL(request.url).search || Number(request.headers.get('Content-Length')) > 0 || request.headers.has('Content-Type') || request.headers.get('X-IA-Event') !== START_EVENT) {
    return new Response(null, { status: 400, headers });
  }
  if (request.body) {
    const reader = request.body.getReader();
    const first = await reader.read();
    if (!first.done) {
      await reader.cancel();
      return new Response(null, { status: 400, headers });
    }
  }
  if (!privateRequest(request.headers)) {
    console.log(JSON.stringify({ event: START_EVENT }));
    headers.set('X-IA-Counted', '1');
    if (request.headers.get('X-IA-Daily') === '1') {
      waitUntil(forwardCount(env, new URL(request.url).origin, 'form_start', '/contact/', 'unknown'));
    }
  }
  return new Response(null, { status: 204, headers });
};
