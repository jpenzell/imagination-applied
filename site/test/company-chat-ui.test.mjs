import test from 'node:test';
import assert from 'node:assert/strict';
import { requestCompanyReply } from '../src/lib/company-chat.ts';

const signal = new AbortController().signal;

test('chat sends only the current question and six bounded prior messages to the company origin', async t => {
  const send = t.mock.method(globalThis, 'fetch', async () => Response.json({answer:'Example answer'}));
  const history = Array.from({length:8}, (_, n) => ({
    role: n % 2 ? 'assistant' : 'user',
    content: n === 7 ? 'A'.repeat(2400) : n === 6 ? 'Q'.repeat(1200) : 'Message ' + n,
  }));
  assert.deepEqual(await requestCompanyReply(' Which workshop? ', history, signal), {answer:'Example answer',links:[],mode:'guide'});
  const [endpoint, options] = send.mock.calls[0].arguments;
  assert.equal(endpoint,'/api/chat');
  assert.equal(options.method,'POST');
  assert.equal(options.mode,'same-origin'); assert.equal(options.redirect,'error');
  assert.equal(options.credentials,'omit'); assert.equal(options.cache,'no-store');
  assert.equal(options.referrerPolicy,'no-referrer'); assert.equal(options.signal,signal);
  assert.deepEqual(JSON.parse(options.body), {message:'Which workshop?',history:[
    ...history.slice(2,6),{role:'user',content:'Q'.repeat(1000)},{role:'assistant',content:'A'.repeat(2000)},
  ]});
  for (const invalid of ['  ', 'a'.repeat(1001)]) await assert.rejects(requestCompanyReply(invalid, [], signal));
  assert.equal(send.mock.callCount(),1);
});

test('replies render as plain text and only offer exact approved routes, reference fragments and topic choices', async t => {
  const safe = [
    {label:'Work sample',href:'/case-studies/#work-sample'},
    {label:'Contact about learning design',href:'/contact/?topic=learning-design'},
    {label:'Workshop options',href:'/keynotes-and-workshops/'},
  ];
  const unsafe = ['javascript:alert(1)','//example.invalid','https://example.invalid','/contact/?message=private',
    '/contact/?topic=other&name=person','/contact/thanks/','/case-studies/#nonexistent','/pedestrian/../contact/','/lab/%2f../'];
  t.mock.method(globalThis,'fetch',async () => Response.json({
    answer:'Use the project example. <em>Returned literally.</em>',
    links:[...unsafe.map(href=>({href,label:'Unapproved'})),safe[0],safe[0],...safe.slice(1),{href:'/lab/',label:'Fourth'}],
  }));
  assert.deepEqual(await requestCompanyReply('Examples?',[],signal),{
    answer:'Use the project example. <em>Returned literally.</em>',links:safe,mode:'guide',
  });
});

test('public AI requires an explicit request flag and a recognized answer source', async t => {
  const send = t.mock.method(globalThis, 'fetch', async () => Response.json({answer:'A public answer',mode:'public-ai'}));
  const answer = await requestCompanyReply('Synthetic question', [], signal, true);
  assert.equal(answer.mode, 'public-ai');
  const [endpoint, options] = send.mock.calls[0].arguments;
  assert.equal(endpoint, '/api/chat');
  assert.deepEqual(JSON.parse(options.body), {message:'Synthetic question', history:[], usePublicAI:true});
  assert.equal(options.credentials, 'omit');
  assert.equal(options.referrerPolicy, 'no-referrer');
  await assert.rejects(requestCompanyReply('Synthetic question', [], signal));
  assert.equal('usePublicAI' in JSON.parse(send.mock.calls[1].arguments[1].body), false);
  for (const mode of [undefined, 'unknown', false]) {
    send.mock.mockImplementation(async () => Response.json({answer:'Unknown service', mode}));
    await assert.rejects(requestCompanyReply('Synthetic question', [], signal, true));
  }
  send.mock.mockImplementation(async () => Response.json({answer:'Local fallback', mode:'guide'}));
  assert.equal((await requestCompanyReply('Synthetic question', [], signal, true)).mode, 'guide');
});

test('missing answers, non-JSON page fallbacks, non-success and network errors leave the question retryable', async t => {
  const send=t.mock.method(globalThis,'fetch');
  for(const reply of [Response.json({answer:' '}),Response.json({answer:42}),Response.json({answer:'x'.repeat(4001)}),
    new Response('<h1>Contact us</h1>',{headers:{'content-type':'text/html'}}),
    Response.json({answer:'Temporarily unavailable'},{status:503})]) {
    send.mock.mockImplementation(async()=>reply);
    await assert.rejects(requestCompanyReply('Examples?',[],signal));
  }
  send.mock.mockImplementation(async()=>{throw Error('Offline')});
  await assert.rejects(requestCompanyReply('Examples?',[],signal));
});
