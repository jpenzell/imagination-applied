import { maxQuestionLength, requestCompanyReply, type ChatLink, type ChatMessage } from './company-chat.ts';
import { optedIn } from './usage-counts.ts';
import { readUsagePreference } from './usage-preference.ts';

type UsageEvent = 'chat_open' | 'chat_message' | 'chat_handoff';

export function initCompanyChat() {
  const launcher = document.querySelector<HTMLButtonElement>('[data-company-chat-open]');
  const dialog = document.querySelector<HTMLDialogElement>('#company-chat');
  if (!launcher || !dialog || typeof dialog.showModal !== 'function') return;

  const title = dialog.querySelector<HTMLElement>('#company-chat-title')!;
  const body = dialog.querySelector<HTMLElement>('.chat-body')!;
  const log = dialog.querySelector<HTMLElement>('.conversation')!;
  const starters = dialog.querySelector<HTMLElement>('.starters')!;
  const form = dialog.querySelector('form')!;
  const input = form.querySelector('textarea')!;
  const send = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const clear = form.querySelector<HTMLButtonElement>('[data-chat-clear]')!;
  const publicAI = dialog.querySelector<HTMLInputElement>('#company-chat-public-ai')!;
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!;
  const counted = new Set<UsageEvent>();
  let history: ChatMessage[] = [];
  let pending: AbortController | null = null;
  let usePublicAI = false;
  publicAI.checked = false;

  function record(event: UsageEvent) {
    if (counted.has(event) || !optedIn(navigator, readUsagePreference)) return;
    counted.add(event);
    document.dispatchEvent(new CustomEvent('ia-chat-usage', { detail: event }));
  }

  function syncControls() {
    input.readOnly = !!pending;
    send.disabled = !!pending || !input.value.trim();
    clear.disabled = !pending && !log.childElementCount && !input.value;
  }

  function addTurn(turn: ChatMessage, speakerLabel: string, links: ChatLink[] = []) {
    const article = document.createElement('article');
    article.dataset.role = turn.role;
    const speaker = document.createElement('strong');
    speaker.textContent = speakerLabel;
    const paragraph = document.createElement('p');
    paragraph.textContent = turn.content;
    article.append(speaker, paragraph);
    if (links.length) {
      const list = document.createElement('ul');
      for (const link of links) {
        const item = document.createElement('li');
        const anchor = document.createElement('a');
        anchor.href = link.href;
        anchor.textContent = link.label;
        item.append(anchor);
        list.append(item);
      }
      article.append(list);
    }
    log.append(article);
    if (turn.role === 'assistant') {
      // Short viewports scroll the whole dialog. Start a reply at its first line in either layout.
      const viewport = body.scrollHeight > body.clientHeight ? body : dialog!;
      viewport.scrollTop += article.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    } else {
      body.scrollTop = body.scrollHeight;
    }
    return article;
  }

  function clearTranscript() {
    pending?.abort();
    pending = null;
    history = [];
    log.replaceChildren();
    input.value = '';
    status.textContent = '';
    starters.hidden = false;
    syncControls();
  }

  function reset() {
    clearTranscript();
    counted.clear();
    publicAI.checked = false;
    usePublicAI = false;
  }

  publicAI.addEventListener('change', () => {
    clearTranscript();
    usePublicAI = publicAI.checked;
    status.textContent = usePublicAI
      ? 'Public JoshP.GPT selected. Start a new question.'
      : 'Company guide selected. Start a new question.';
  });

  launcher.addEventListener('click', () => {
    // Browsers may deliver the previous dialog's close event after it is reopened.
    if (usePublicAI) reset();
    dialog.showModal();
    title.focus({preventScroll: true});
    record('chat_open');
  });
  dialog.querySelector('[data-chat-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (usePublicAI) reset();
    launcher.focus({preventScroll: true});
  });
  clear.addEventListener('click', () => {
    reset();
    status.textContent = 'Conversation cleared. Company guide selected.';
    input.focus();
  });
  window.addEventListener('pagehide', () => {
    reset();
    if (dialog.open) dialog.close();
  });
  input.addEventListener('input', syncControls);

  starters.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest('button');
    if (!button || pending) return;
    input.value = button.textContent ?? '';
    syncControls();
    input.focus();
    form.requestSubmit();
  });
  dialog.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a[href]')) {
      record('chat_handoff');
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) dialog.close();
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (pending || !message || message.length > maxQuestionLength) return;
    const request = new AbortController();
    const askedPublicAI = usePublicAI;
    pending = request;
    const user: ChatMessage = { role: 'user', content: message };
    starters.hidden = true;
    const question = addTurn(user, 'You');
    input.value = '';
    input.focus({preventScroll: true});
    status.textContent = askedPublicAI ? 'Asking public JoshP.GPT…' : 'Finding an answer…';
    syncControls();
    const timeout = window.setTimeout(() => request.abort(), askedPublicAI ? 23000 : 15000);
    try {
      const reply = await requestCompanyReply(message, history, request.signal, askedPublicAI);
      if (pending !== request) return;
      const assistant: ChatMessage = { role: 'assistant', content: reply.answer };
      const localFallback = askedPublicAI && reply.mode === 'guide';
      const speaker = reply.mode === 'public-ai' ? 'Public JoshP.GPT (AI)' : localFallback ? 'Company guide (fallback)' : 'Company guide';
      addTurn(assistant, speaker, reply.links);
      // A locally handled question may contain material that the public service should never receive.
      history = localFallback ? [] : [...history, user, assistant].slice(-6);
      status.textContent = '';
      record('chat_message');
    } catch {
      if (pending !== request) return;
      question.remove();
      input.value = message;
      starters.hidden = !!log.childElementCount;
      status.textContent = askedPublicAI
        ? 'JoshP.GPT could not answer. Try again, switch to the company guide, or contact Josh below.'
        : 'The guide could not answer. Try again or use the contact link below.';
    } finally {
      window.clearTimeout(timeout);
      if (pending === request) {
        pending = null;
        syncControls();
      }
    }
  });
  launcher.hidden = false;
}
