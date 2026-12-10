import assert from 'node:assert/strict';
import test from 'node:test';
import { text } from '../src/lib/content.ts';

test('simultaneous content reads wait for the same published snapshot', async (t) => {
  const { promise, resolve } = Promise.withResolvers();
  const fetch = t.mock.method(globalThis, 'fetch', () => promise);
  const first = text('a', 'fallback-a');
  const second = text('b', 'fallback-b');
  resolve(Response.json([
    { blockId: 'a', liveValue: 'published-a' },
    { blockId: 'b', liveValue: 'published-b' },
  ]));
  assert.deepEqual(await Promise.all([first, second]), ['published-a', 'published-b']);
  assert.equal(await text('unknown', 'default'), 'default');
  assert.equal(fetch.mock.callCount(), 1);
});
