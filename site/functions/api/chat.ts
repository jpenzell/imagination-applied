import { sameOriginRequest } from '../../src/lib/inquiry-counts.ts';
import { companyReply, type ChatInput, type Turn } from '../_lib/company-chat.ts';

const COMPANY_ORIGIN = 'https://imaginationapplied.ai';
const PUBLIC_CHAT = 'https://www.joshpenzell.com/api/partner/public-chat';
const MAX_BODY_BYTES = 48 * 1024;
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const errorReply = (status: number, message: string) => Response.json({ error: message }, {
  status, headers: status === 405 ? { ...headers, Allow: 'POST' } : headers,
});

function hasOnlyKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => keys.includes(key));
}

function cleanText(value: unknown, limit: number): string | undefined {
  if (typeof value !== 'string' || value.length > limit) return;
  // Preserve ordinary paragraphs, tabs and international text.
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').trim() || undefined;
}

function parseInput(value: unknown): (ChatInput & { usePublicAI: boolean }) | undefined {
  if (!hasOnlyKeys(value, ['message', 'history', 'usePublicAI'])) return;
  const { history = [], usePublicAI = false } = value;
  const message = cleanText(value.message, 1000);
  if (!message || !Array.isArray(history) || typeof usePublicAI !== 'boolean') return;
  const turns: Turn[] = [];
  for (const turn of history) {
    if (!hasOnlyKeys(turn, ['role', 'content']) || (turn.role !== 'user' && turn.role !== 'assistant')) return;
    const content = cleanText(turn.content, turn.role === 'user' ? 1000 : 2000);
    if (!content) return;
    turns.push({ role: turn.role, content });
  }
  return { message, history: turns.slice(-6), usePublicAI };
}

const jsonContent = (headers: Headers) =>
  headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase() === 'application/json';

class BodyTooLarge extends Error {}

// Count actual UTF-8 bytes even for chunked transfers, on both sides of the handoff.
async function readJson(input: Request | Response, limit: number): Promise<unknown> {
  if (Number(input.headers.get('Content-Length')) > limit) throw new BodyTooLarge();
  const reader = input.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false });
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new BodyTooLarge();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

const email = /[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/;
const phone = /(?:^|[^\p{L}\d])\+?(?:\(?\d\)?[ .-]?){9,14}\d(?![\p{L}\d])/u;
const credential = /\b(?:bearer\s+\S{6,}|(?:password|passcode|api[ _-]?key|access[ _-]?token|client[ _-]?secret|private[ _-]?key|token|secret)\s*[:=]\s*\S+|(?:sk-(?:ant-)?|github_pat_|gh[pousr]_|xox[baprs]-)[\w-]{10,}|AKIA[A-Z0-9]{16}|eyJ[\w-]+\.[\w-]+\.[\w-]+)|-----BEGIN [^-]*PRIVATE KEY-----/i;
function containsPrivateDetail(text: string, secret?: string): boolean {
  return email.test(text) || phone.test(text) || credential.test(text) || (!!secret && text.includes(secret));
}

async function publicAnswer(input: ChatInput, secret: string): Promise<string | undefined> {
  try {
    const response = await fetch(PUBLIC_CHAT, {
      // Workers only supports "manual" to block redirects. Start a fresh POST
      // with the two headers below. Do not inherit the visitor's request.
      method: 'POST', redirect: 'manual',
      signal: AbortSignal.timeout(18_000),
      headers: { 'Content-Type': 'application/json', 'x-partner-secret': secret },
      body: JSON.stringify({ message: input.message, history: input.history }),
    });
    if (response.status !== 200 || response.redirected || !jsonContent(response.headers)) return;
    const result = await readJson(response, 32 * 1024);
    if (!hasOnlyKeys(result, ['answer'])) return;
    const answer = cleanText(result.answer, 4000);
    if (answer && !containsPrivateDetail(answer, secret)) return answer;
  } catch {
    // Timeouts, auth failures and malformed responses use the local answer. Never log request content.
  }
}

export async function onRequest({ request, env }: { request: Request; env?: { PARTNER_SECRET?: string } }): Promise<Response> {
  if (request.method !== 'POST') return errorReply(405, 'Send a POST request.');
  if (!sameOriginRequest(request)) return errorReply(403, 'Open the guide on this site.');
  const url = new URL(request.url);
  if (url.search) return errorReply(400, 'Send your question in the request body.');
  if (!jsonContent(request.headers)) return errorReply(415, 'Use a JSON request.');

  let input: ReturnType<typeof parseInput>;
  try {
    input = parseInput(await readJson(request, MAX_BODY_BYTES));
  } catch (error) {
    if (error instanceof BodyTooLarge) return errorReply(413, 'The request is too large.');
    return errorReply(400, 'Use valid UTF-8 JSON for the question and recent turns.');
  }
  if (!input) return errorReply(400, 'Use a question of 1–1,000 characters and valid recent turns.');
  const guide = companyReply(input);
  if (!input.usePublicAI) return Response.json(guide, { headers });

  const secret = env?.PARTNER_SECRET;
  if ([input.message, ...input.history.map(turn => turn.content)].some(text => containsPrivateDetail(text, secret))) {
    const contact = { label: 'Discuss your work with Josh', href: '/contact/' };
    const links = [contact, ...guide.links.filter(link => link.href !== contact.href)].slice(0, 3);
    return Response.json({
      mode: 'guide', links,
      answer: 'This conversation appears to contain contact details or a credential, so it stayed with the company guide. Clear the chat and ask again without those details to use public AI. For a private inquiry, use the contact form and leave credentials out.\n\n' + guide.answer,
    }, { headers });
  }
  if (url.origin === COMPANY_ORIGIN && typeof secret === 'string' && secret.trim()) {
    const answer = await publicAnswer(input, secret);
    if (answer) return Response.json({ answer, links: guide.links, mode: 'public-ai' }, { headers });
  }
  return Response.json({ ...guide, mode: 'guide' }, { headers });
}
