import assert from 'node:assert/strict';
import test from 'node:test';
import { initGoogleAnalytics } from '../src/lib/google-analytics.ts';

const both = '{"analytics":true,"googleAnalytics":true}';
const origin = 'https://www.imaginationapplied.ai';
const disabled = 'ga-disable-G-T0B1PVRBKN';

function fixture(pref, browser = {}, path = '/', host = origin, cookies = '_ga=123; _ga_T0B1PVRBKN=abc; unrelated=1', search = '', referrer = '') {
  const tags = [];
  const removed = [];
  const listeners = {};
  const win = {
    location: { origin: host, pathname: path, search, hash: '#private' },
    navigator: browser,
    localStorage: { getItem: () => typeof pref === 'function' ? pref() : pref },
    addEventListener: (key, fn) => { listeners[key] = fn; },
    document: {
      referrer,
      addEventListener: (key, fn) => { listeners[key] = fn; },
      get cookie() { return cookies; },
      set cookie(value) { removed.push(value); },
      createElement: name => ({name}),
      head: { append: node => tags.push(node) },
    },
  };
  initGoogleAnalytics(win, () => win.localStorage.getItem('cookieConsent'));
  return {
    win, tags, removed,
    show: () => listeners.pageshow(),
    dispatch: key => listeners[key](),
    change(value) {
      pref = value;
      listeners['ia-usage-preference-change']();
    },
  };
}

test('Google is never contacted on missing, legacy, incomplete, blocked or invalid consent', () => {
  for (const pref of [null, '{}', '{', 'null', '{"analytics":true}', '{"googleAnalytics":true}',
    '{"analytics":false,"googleAnalytics":true}', '{"analytics":true,"googleAnalytics":"true"}',
    () => { throw Error('storage unavailable'); }]) {
    const {win,tags} = fixture(pref);
    assert.equal(tags.length, 0);
    assert.equal(win.dataLayer, undefined);
  }
  for (const signal of [{globalPrivacyControl:true}, {doNotTrack:'1'}, {doNotTrack:'YES'}]) {
    assert.equal(fixture(both, signal).tags.length, 0);
  }
});

test('Google tag is limited to public paths on production hosts', () => {
  for (const path of ['/contact/thanks/', '/404/', '/unrecognized/']) {
    assert.equal(fixture(both, {}, path).tags.length, 0);
  }
  for (const host of ['http://localhost:4321', 'https://imagination-applied.pages.dev', origin + '.example']) {
    assert.equal(fixture(both, {}, '/', host).tags.length, 0);
  }
  assert.equal(fixture(both, {}, '/', 'https://imaginationapplied.ai').tags.length, 1);
});

test('consent loads GA once, omits private URL details and denies ads', () => {
  const ctx = fixture(null, {}, '/lab/');
  ctx.change(both);
  ctx.show();
  ctx.change(both);
  assert.equal(ctx.tags.length, 1);
  assert.equal(ctx.tags[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-T0B1PVRBKN');
  assert.equal(ctx.tags[0].async, true);
  assert.equal(ctx.tags[0].referrerPolicy, 'no-referrer');
  const queue = ctx.win.dataLayer;
  assert.deepEqual(queue.map(a => a[0]), ['consent', 'js', 'config']);
  assert.equal(queue[0][2].ad_storage, 'denied');
  assert.equal(queue[0][2].ad_user_data, 'denied');
  assert.equal(queue[0][2].ad_personalization, 'denied');
  assert.equal(queue[2][1], 'G-T0B1PVRBKN');
  assert.equal(queue[2][2].page_location, origin + '/lab/');
  assert.equal(queue[2][2].page_referrer, '');
  assert.equal(JSON.stringify(queue).includes('private'), false);
});

test('withdrawal disables measurement and removes only IA cookies, even after a page restore', () => {
  const ctx = fixture(both);
  assert.equal(ctx.win[disabled], false);
  ctx.change('{"analytics":true,"googleAnalytics":false}');
  assert.equal(ctx.win[disabled], true);
  assert.equal(ctx.win.dataLayer.at(-1)[2].analytics_storage, 'denied');
  assert.deepEqual(ctx.removed.map(value => value.split('=')[0]), ['_ga_T0B1PVRBKN', '_ga_T0B1PVRBKN', '_ga', '_ga']);
  assert.equal(ctx.removed.filter(value => value.includes('Domain=imaginationapplied.ai')).length, 2);
  ctx.change(both);
  assert.equal(ctx.win[disabled], false);
  assert.equal(ctx.win.dataLayer.at(-1)[2].analytics_storage, 'granted');
  ctx.win.navigator.globalPrivacyControl = true;
  ctx.show();
  assert.equal(ctx.win[disabled], true);
  assert.equal(ctx.tags.length, 1);
  assert.equal(ctx.win.dataLayer.filter(a => a[0] === 'config').length, 1);
});

test('an opt-out on a page outside the count list still removes GA cookies', () => {
  const ctx = fixture(both, {}, '/lab/box/');
  assert.equal(ctx.tags.length, 0);
  assert.equal(ctx.removed.length, 0);
  ctx.change('{"analytics":false,"googleAnalytics":false}');
  assert.equal(ctx.removed.length, 4);
  assert.equal(ctx.tags.length, 0);
});

test('a failed opt-out write pauses Google even if the old permission can still be read', () => {
  const ctx = fixture(both);
  ctx.dispatch('ia-usage-save-error');
  ctx.show();
  assert.equal(ctx.win[disabled], true);
  ctx.change('{"analytics":true,"googleAnalytics":false}');
  ctx.dispatch('ia-usage-saved');
  assert.equal(ctx.win[disabled], true);
});

test('cleanup recognizes prefixed names and leaves other analytics cookies alone', () => {
  const other = fixture(null, {}, '/', origin, '_ga=123; _ga_OTHER=abc');
  assert.equal(other.removed.length, 0);
  const prefixed = fixture(null, {}, '/', origin, 'ia_ga=123; ia_ga_T0B1PVRBKN=abc; _ga=321; _ga_OTHER=abc');
  assert.deepEqual(prefixed.removed.map(value => value.split('=')[0]), ['ia_ga_T0B1PVRBKN', 'ia_ga_T0B1PVRBKN', 'ia_ga', 'ia_ga']);
  const shared = fixture(null, {}, '/', origin, '_ga=123; _ga_OTHER=abc; _ga_T0B1PVRBKN=def');
  assert.deepEqual(shared.removed.map(value => value.split('=')[0]), ['_ga_T0B1PVRBKN', '_ga_T0B1PVRBKN']);
});

test('the library cannot collect a query from the current URL or referring page', () => {
  for (const [search, referrer] of [['?email=private', ''], ['', origin + '/?token=private']]) {
    const ctx = fixture(both, {}, '/', origin, '', search, referrer);
    ctx.show();
    assert.equal(ctx.tags.length, 0);
    assert.equal(ctx.win.dataLayer, undefined);
  }
});
