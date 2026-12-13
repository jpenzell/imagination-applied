import { companyPages } from './usage-counts.ts';

export const maxQuestionLength = 1000;
export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type ChatLink = { label: string; href: string };
type Reply = { answer: string; links: ChatLink[]; mode: 'guide' | 'public-ai' };

const destinations = new Set<string>(companyPages.filter(path => path !== '/transformation-consulting/'));
for (const topic of ['speaking', 'consulting', 'advisory', 'learning-design', 'research', 'other']) {
  destinations.add('/contact/?topic=' + topic);
}
for (const example of ['inclusion-academy', 'adoption-sprint', 'full-day-lab', 'half-day-workshop', 'work-sample']) {
  destinations.add('/case-studies/#' + example);
}

function replyFrom(body: unknown, usePublicAI: boolean): Reply {
  if (!body || typeof body !== 'object' || !('answer' in body) || typeof body.answer !== 'string') {
    throw new Error('The company guide returned no answer.');
  }
  const answer = body.answer.trim();
  if (!answer || answer.length > 4000) throw new Error('The company guide returned an invalid answer.');
  const mode = 'mode' in body ? body.mode : usePublicAI ? undefined : 'guide';
  if (mode !== 'guide' && !(mode === 'public-ai' && usePublicAI)) {
    throw new Error('The answer did not identify the selected service.');
  }
  const links: ChatLink[] = [];
  if ('links' in body && Array.isArray(body.links)) {
    for (const item of body.links) {
      if (item && typeof item.label === 'string' && item.label.trim() && item.label.length <= 120 &&
          destinations.has(item.href) && !links.some(link => link.href === item.href)) {
        links.push({ label: item.label.trim(), href: item.href });
      }
      if (links.length === 3) break;
    }
  }
  return { answer, links, mode };
}

export async function requestCompanyReply(question: string, history: ChatMessage[], signal: AbortSignal, usePublicAI = false): Promise<Reply> {
  const message = question.trim();
  if (!message || message.length > maxQuestionLength) throw new Error('Check the length of your question.');
  const response = await fetch('/api/chat', {
    method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'no-referrer',
    cache: 'no-store', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ message, ...(usePublicAI && {usePublicAI: true}), history: history.slice(-6).map(turn => ({
      role: turn.role, content: turn.content.slice(0, turn.role === 'assistant' ? 2000 : maxQuestionLength),
    })) }),
  });
  if (!response.ok || response.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    throw new Error('The company guide is unavailable.');
  }
  return replyFrom(await response.json(), usePublicAI);
}
