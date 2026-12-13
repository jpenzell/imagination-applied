import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/chat.ts';

const origin = 'https://imaginationapplied.ai';
const credential = 'unit-fixture-partner-value';
const env = { PARTNER_SECRET: credential, LEADS_ENDPOINT: 'https://wrong.invalid/api' };
const message = 'How would a leadership workshop work?';
const publicEndpoint = 'https://www.joshpenzell.com/api/partner/public-chat';

async function post(data, options = {}) {
  const site = options.origin ?? origin;
  const request = new Request(site + '/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site, ...options.headers },
    body: JSON.stringify(data),
  });
  const response = await onRequest({ request, env: options.env ?? env });
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.equal(response.headers.get('Set-Cookie'), null);
  return { status: response.status, result: await response.json() };
}

test('forwarding is off by default and requires a bound secret and the canonical company origin', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  for (const optIn of [{}, {usePublicAI:false}]) {
    const {status,result} = await post({message,...optIn});
    assert.equal(status,200);
    assert.deepEqual(Object.keys(result).sort(), ['answer','links']);
  }
  for (const options of [{env:{}}, {env:{PARTNER_SECRET:'   '}}, {origin:'http://localhost:8788'},
    {origin:'https://preview.pages.dev'}, {origin:'https://www.imaginationapplied.ai'},
    {origin:'https://imaginationapplied.ai.example'}, {origin:'http://imaginationapplied.ai'},
    {origin:'https://imaginationapplied.ai:444'}]) {
    const {status,result} = await post({message,usePublicAI:true},options);
    assert.equal(status,200);
    assert.equal(result.mode,'guide');
    assert.ok(result.links.length > 0);
  }
  assert.equal((await post({message,usePublicAI:true},{headers:{Origin:'https://elsewhere.invalid'}})).status,403);
  assert.equal(network.mock.callCount(),0);
});

test('a single opted-in request forwards only cleaned text and the latest six public turns', async t => {
  const answer = 'A short conversation about team decisions can help frame the workshop.';
  const network = t.mock.method(globalThis, 'fetch', async () => Response.json({answer}));
  const recent = Array.from({length:6},(_,i) => ({role:i % 2 ? 'assistant':'user',content:'Turn ' + i}));
  const history = [{role:'user',content:'discarded@example.invalid'},...recent];
  history.at(-1).content += '\u0000 retained';
  const headers = {Cookie:'tracking=fixture', Referer:'https://company.invalid/page?tracking=fixture', 'x-partner-secret':'attacker-fixture', Authorization:'Bearer browser-only'};
  const {status,result} = await post({message:'  What is IA?\u202e  ',usePublicAI:true,history}, {headers});
  assert.equal(status,200);
  assert.equal(result.mode,'public-ai');
  assert.equal(result.answer,answer);
  const guide = await post({message:'What is IA?',history});
  assert.deepEqual(result.links,guide.result.links);
  assert.equal(network.mock.callCount(),1);
  const [url, init] = network.mock.calls[0].arguments;
  assert.equal(url,publicEndpoint);
  assert.equal(init.method,'POST');
  assert.equal(init.redirect,'error');
  assert.equal(init.credentials,'omit');
  assert.equal(init.referrerPolicy,'no-referrer');
  assert.equal(init.cache,'no-store');
  assert.ok(init.signal instanceof AbortSignal);
  assert.deepEqual(Object.fromEntries(new Headers(init.headers)), {'content-type':'application/json','x-partner-secret':credential});
  const forwarded = JSON.parse(init.body);
  assert.deepEqual(forwarded,{message:'What is IA?', history:recent.map(turn=>({...turn,content:turn.content.replace('\u0000',' ')}))});
  assert.doesNotMatch(init.body,/tracking|browser-only|discarded|fixture|usePublicAI/);
});

test('fails closed on malformed opt-in, unsupported roles, empty turns and extra fields', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  for (const extra of [{usePublicAI:null},{usePublicAI:'true'},{usePublicAI:1},{usePublicAI:[]},{usePublicAI:{}},
    {admin:true}, {consent:true}, {sessionId:'unused'},{user:{id:1}},
    {history:[{role:'system',content:'Test rule'}]}, {history:[{role:'user',content:'hi',name:'Visitor'}]},
    {history:[{role:'user',content:' \u0000'}]}, {message:'\u0000\u202e'}, {history:'past'}]) {
    assert.equal((await post({message,usePublicAI:true,...extra})).status,400);
  }
  assert.equal(network.mock.callCount(),0);
});

test('keeps likely credentials and direct contact details on the company guide and offers private contact', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  for (const sensitive of ['someone+test@example.invalid', '+1 (212) 555-0149', 'access_token=private_fixture_value',
    'Bearer test_fixture_only', '-----BEGIN PRIVATE KEY-----', credential]) {
    for (const data of [{message:'Help with ' + sensitive}, {message,history:[{role:'user',content:sensitive}]},
      {message,history:[{role:'assistant',content:sensitive}]}]) {
      const {result} = await post({...data,usePublicAI:true});
      assert.equal(result.mode,'guide');
      assert.ok(result.links.some(link=>link.href === '/contact/'));
      assert.match(result.answer,/Clear the chat/);
      assert.ok(!JSON.stringify(result).includes(sensitive));
    }
  }
  assert.equal(network.mock.callCount(),0);
});

test('invalid partner bodies, redirects, failures and timeouts return the same local guide without a retry', async t => {
  const local = (await post({message})).result;
  const responses = [
    () => Response.json({answer:'ok'},{status:401}),
    () => Response.json({answer:'ok'},{status:429}),
    () => Response.redirect('https://other.invalid'),
    () => Response.json({answer:'   '}),
    () => Response.json({answer:'.'.repeat(4001)}),
    () => Response.json({answer:'ok',links:[{label:'Unapproved',href:'https://other.invalid'}]}),
    () => Response.json({answer:'ok',debug:'provider detail'}),
    () => Response.json({answer:'Bearer test_fixture_only'}),
    () => Response.json({answer:'Your secret ' + credential}),
    () => Response.json({answer:{text:'bad type'}}),
    () => Response.json(['ok']),
    () => new Response('{"answer":"ok"}',{headers:{'Content-Type':'text/html'}}),
    () => new Response('{broken',{headers:{'Content-Type':'application/json'}}),
    () => new Response(new Uint8Array([255]),{headers:{'Content-Type':'application/json'}}),
    () => Response.json({answer:'ok'},{headers:{'Content-Length':'10000000'}}),
    () => Response.json({answer:'x'.repeat(33*1024)}),
    () => { throw new DOMException('Stopped test fixture','TimeoutError'); },
  ];
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  for (const implementation of responses) {
    network.mock.mockImplementationOnce(implementation);
    const {status,result} = await post({message,usePublicAI:true});
    assert.equal(status,200);
    assert.deepEqual(result,{...local,mode:'guide'});
  }
  assert.equal(network.mock.callCount(),responses.length);
});

test('guide explains both privacy modes without promising provider retention or starting an inquiry', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  const {result} = await post({message:'Who reads this chat?'});
  assert.match(result.answer,/up to six/);
  assert.match(result.answer,/AI provider/);
  assert.match(result.answer,/does not store the conversation or create an inquiry/);
  assert.equal(network.mock.callCount(),0);
});
