import { sameOriginRequest } from '../../src/lib/inquiry-counts.ts';
import { companyReply, type ChatInput, type Turn } from '../_lib/company-chat.ts';

const MAX_BODY_BYTES = 48 * 1024;
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const errorReply = (status: number, message: string) => Response.json({ error: message }, {
  status, headers: status === 405 ? { ...headers, Allow: 'POST' } : headers,
});

function parseInput(value: unknown): ChatInput | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { message, history = [] } = value as Record<string, unknown>;
  if (typeof message !== 'string' || !message.trim() || message.length > 1000 || !Array.isArray(history)) return;
  const recent: Turn[] = [];
  for (const turn of history.slice(-6)) {
    if (!turn || (turn.role !== 'user' && turn.role !== 'assistant') || typeof turn.content !== 'string'
      || turn.content.length > (turn.role === 'user' ? 1000 : 2000)) return;
    recent.push({ role: turn.role, content: turn.content });
  }
  return { message: message.trim(), history: recent };
}

export async function onRequest({ request }: { request: Request }): Promise<Response> {
  if (request.method !== 'POST') return errorReply(405, 'Send a POST request.');
  if (!sameOriginRequest(request)) return errorReply(403, 'Open the guide on this site.');
  if (new URL(request.url).search) return errorReply(400, 'Send your question in the request body.');
  if (request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    return errorReply(415, 'Use a JSON request.');
  }
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return errorReply(413, 'The request is too large.');
  const reader = request.body?.getReader();
  if (!reader) return errorReply(400, 'Enter a question.');
  let bytes = 0;
  let text = '';
  const decode = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return errorReply(413, 'The request is too large.');
      }
      text += decode.decode(value, { stream: true });
    }
    const input = parseInput(JSON.parse(text + decode.decode()));
    if (!input) return errorReply(400, 'Use a question of 1–1,000 characters and valid recent turns.');
    return Response.json(companyReply(input), { headers });
  } catch {
    return errorReply(400, 'Use valid UTF-8 JSON for the question and recent turns.');
  }
}
