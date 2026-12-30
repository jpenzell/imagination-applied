import assert from 'node:assert/strict';
import { test } from 'node:test';
import { optedIn } from '../src/lib/usage-counts.ts';
import { allowsFormCounts } from '../src/lib/inquiry-counts.ts';

const key = 'cookieConsent';
const grant = '{"other":1,"analytics":true}';
const memory = (initial = []) => {
  const values = new Map(initial);
  return {
    getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value),
    removeItem: key => values.delete(key),
  };
};
function check({readUsagePreference: read}, expected) {
  assert.equal(optedIn({}, read), expected);
  assert.equal(allowsFormCounts({}, read), expected);
}
let serial = 0;
const page = () => import(`../src/lib/usage-preference.ts?document=${serial++}`);

test('a failed withdrawal disables counts immediately and on reload', async () => {
  for (const blockedWrite of [() => { throw Error('blocked'); }, () => {}]) {
    globalThis.localStorage = memory([[key, grant]]);
    globalThis.sessionStorage = memory();
    const current = await page();
    check(current, true);
    const write = localStorage.setItem;
    localStorage.setItem = blockedWrite;
    assert.equal(current.saveUsagePreference(false), false);
    check(current, false);
    assert.equal(localStorage.getItem(key), grant);
    check(await page(), false);
    delete globalThis.sessionStorage;
    check(current, false);
    check(await page(), false);
    localStorage.setItem = write;
    assert.equal(current.saveUsagePreference(false), true);
    check(current, false);
    assert.deepEqual(JSON.parse(localStorage.getItem(key)), {other:1, analytics:false});
    assert.equal(current.saveUsagePreference(true), true);
    check(current, true);
  }
});

test('quota fallback persists a denial without removing other preferences', async () => {
  globalThis.localStorage = memory([[key, grant]]);
  const current = await page();
  check(current, true);
  const write = localStorage.setItem;
  localStorage.setItem = (name, data) => {
    if (data.length > grant.length) throw Error('quota');
    write(name, data);
  };
  assert.equal(current.saveUsagePreference(false), true);
  check(current, false);
  check(await page(), false);
  assert.deepEqual(JSON.parse(localStorage.getItem(key)), {other:1});
});

test('empty or denied preferences never cause test writes', async () => {
  for (const raw of [null, '{"analytics":false}', '{}', 'invalid']) {
    globalThis.localStorage = memory([[key, raw]]);
    let writes = 0;
    localStorage.setItem = () => { writes++; };
    const current = await page();
    assert.equal(optedIn({}, current.readUsagePreference), false);
    assert.equal(writes, 0);
  }
});

test('an additional Google opt-in cannot outlive a withdrawal or a failed save', async () => {
  const { allowsGoogleAnalytics } = await import('../src/lib/google-analytics.ts');
  globalThis.localStorage = memory([[key, grant]]);
  globalThis.sessionStorage = memory();
  const current = await page();
  const google = doc => allowsGoogleAnalytics({}, doc.readUsagePreference);
  assert.equal(google(current), false);
  assert.equal(current.saveUsagePreference(true, true), true);
  assert.equal(google(current), true);
  assert.equal(current.saveUsagePreference(false, true), true);
  assert.equal(google(current), false);
  assert.equal(current.saveUsagePreference(true), true);
  assert.equal(google(current), false);
  assert.equal(current.saveUsagePreference(true, true), true);
  localStorage.setItem = () => { throw Error('blocked'); };
  assert.equal(current.saveUsagePreference(true, false), false);
  check(current, false);
  assert.equal(google(current), false);
  assert.equal(google(await page()), false);
});
