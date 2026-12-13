import assert from 'node:assert/strict';
import test from 'node:test';
import { initCompanyChat } from '../src/lib/company-chat-dialog.ts';

// The fixture supplies the dialog controls used by the controller. These tests use
// no network, layout engine, browser profile, or site build.
function setup(t) {
  class Control extends EventTarget {
    children = [];
    selectors = new Map();
    dataset = {};
    value = '';
    checked = false;
    scrollHeight = 0;
    clientHeight = 0;
    scrollTop = 0;
    get childElementCount() { return this.children.length; }
    querySelector(key) { return this.selectors.get(key); }
    append(...items) { this.children.push(...items); }
    replaceChildren() { this.children = []; }
    getBoundingClientRect() { return {top:0}; }
    focus() {}
    click() { this.dispatchEvent(new Event('click')); }
  }
  const doc = new Control();
  doc.createElement = () => new Control();
  const add = (parent, key) => {
    const node = new Control();
    parent.selectors.set(key, node);
    return node;
  };
  const launcher = add(doc, '[data-company-chat-open]');
  const dialog = add(doc, '#company-chat');
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.dispatchEvent(new Event('close')); };
  add(dialog, '#company-chat-title');
  add(dialog, '.chat-body');
  const transcript = add(dialog, '.conversation');
  add(dialog, '.starters');
  const status = add(dialog, '[role="status"]');
  const publicAI = add(dialog, '#company-chat-public-ai');
  const close = add(dialog, '[data-chat-close]');
  const form = add(dialog, 'form');
  const question = add(form, 'textarea');
  add(form, '[type="submit"]');
  const clear = add(form, '[data-chat-clear]');
  const view = Object.assign(new EventTarget(), {setTimeout, clearTimeout});
  const original = new Map();
  for (const [name, value] of Object.entries({
    document:doc, window:view, Element:Control,
    navigator:{doNotTrack:'0'}, localStorage:{getItem:() => null},
  })) {
    original.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
    Object.defineProperty(globalThis,name,{value,configurable:true});
  }
  t.after(() => {
    for (const [name, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis,name,descriptor);
      else delete globalThis[name];
    }
  });
  const pending = [];
  t.mock.method(globalThis, 'fetch', (url, options) => {
    assert.equal(url,'/api/chat');
    const response = Promise.withResolvers();
    pending.push({payload:JSON.parse(options.body),signal:options.signal,respond:response.resolve});
    return response.promise;
  });
  const usage = [];
  doc.addEventListener('ia-chat-usage',event=>usage.push(event.detail));
  initCompanyChat();
  launcher.click();
  return {
    clear, close, launcher, pending, question, transcript, publicAI, usage, status, view,
    choose(value) { publicAI.checked=value; publicAI.dispatchEvent(new Event('change')); },
    ask(value) { question.value=value; form.dispatchEvent(new Event('submit',{cancelable:true})); },
    async answer(index, value) {
      pending[index].respond(Response.json(value));
      await new Promise(resolve=>setImmediate(resolve));
    },
  };
}

test('changing mode discards drafts, local history and late answers in both directions', async t => {
  const ui=setup(t);
  assert.equal(ui.publicAI.checked,false);
  ui.ask('Old local question');
  await ui.answer(0,{answer:'Old local reply'});
  ui.question.value='Unsent local draft';
  ui.choose(true);
  assert.equal(ui.question.value,'');
  assert.equal(ui.transcript.childElementCount,0);
  assert.equal(ui.pending.length,1);
  ui.ask('New public question');
  assert.deepEqual(ui.pending[1].payload,{message:'New public question',usePublicAI:true,history:[]});
  ui.choose(false);
  assert.equal(ui.pending[1].signal.aborted,true);
  ui.ask('New guide question');
  await ui.answer(1,{answer:'Stale public reply',mode:'public-ai'});
  await ui.answer(2,{answer:'Current guide reply'});
  assert.deepEqual(ui.pending[2].payload,{message:'New guide question',history:[]});
  assert.equal(ui.transcript.childElementCount,2);
  assert.equal(ui.transcript.children[1].children[0].textContent,'Company guide');
  ui.ask('Pending local question');
  ui.choose(true);
  assert.equal(ui.pending[3].signal.aborted,true);
  await ui.answer(3,{answer:'Stale local reply'});
  assert.equal(ui.transcript.childElementCount,0);
  assert.deepEqual(ui.usage,[]);
});

test('fallback stays local, actual answer sources are labelled, and a new dialog requires fresh AI consent', async t => {
  const ui=setup(t);
  ui.choose(true);
  ui.ask('Synthetic public question');
  await ui.answer(0,{answer:'Public response',mode:'public-ai'});
  assert.equal(ui.transcript.children[1].children[0].textContent,'Public JoshP.GPT (AI)');
  ui.ask('Synthetic locally handled question');
  assert.deepEqual(ui.pending[1].payload.history,[
    {role:'user',content:'Synthetic public question'}, {role:'assistant',content:'Public response'},
  ]);
  await ui.answer(1,{answer:'Local fallback response',mode:'guide'});
  assert.equal(ui.transcript.children[3].children[0].textContent,'Company guide (fallback)');
  ui.ask('An unrelated next question');
  assert.deepEqual(ui.pending[2].payload.history,[]);
  ui.close.click(); ui.launcher.click();
  assert.equal(ui.publicAI.checked,false);
  assert.equal(ui.pending[2].signal.aborted,true);
  await ui.answer(2,{answer:'Stale public reply after reopening',mode:'public-ai'});
  assert.equal(ui.transcript.childElementCount,0);
  ui.choose(true);
  ui.clear.click();
  assert.equal(ui.publicAI.checked,false);
  ui.choose(true);
  ui.view.dispatchEvent(new Event('pagehide'));
  assert.equal(ui.publicAI.checked,false);
  assert.deepEqual(ui.usage,[]);
});
