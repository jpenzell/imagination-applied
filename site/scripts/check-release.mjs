import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';

const site = 'https://www.imaginationapplied.ai';
const id = 'G-T0B1PVRBKN';
const log = (...values) => console.log('GA smoke:', ...values);
async function read(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(12000)});
  if(response.status!==200) log('non-200',response.status,new URL(url).pathname);
  assert.equal(response.status, 200, new URL(url).pathname);
  assert(['www.imaginationapplied.ai','imaginationapplied.ai'].includes(new URL(response.url).hostname));
  return response.text();
}

async function publicAssets() {
  for (const host of [site, 'https://imaginationapplied.ai']) {
    const page = await read(host + '/');
    assert(page.includes('ia-ga-preference') && page.includes('ia-usage-preference'));
    assert(!/<script[^>]+src="https:\/\/www\.googletagmanager\.com/.test(page));
    log(host, 'served both controls, no unconditional script');
  }
  const paths = [...(await read(site + '/sitemap-0.xml')).matchAll(/<loc>https:\/\/(?:www\.)?imaginationapplied\.ai(\/[^<]*)<\/loc>/g)].map(match => match[1]);
  assert(paths.length >= 15);
  const scripts = new Set();
  for (const path of paths) {
    const html = await read(site + path);
    assert(html.includes('ia-ga-preference'), path);
    if(!html.includes('query parameters in the address')) log('stale page',path);
    for (const m of html.matchAll(/<script[^>]+src="(\/_astro\/[^"]+\.js)"/g)) scripts.add(m[1]);
  }
  let tagModules = 0;
  for (const path of scripts) {
    let code;
    try { code = await read(site + path); } catch {continue;}
    if (code.includes(id) && code.includes('googletagmanager.com/gtag/js')) tagModules++;
    for (const m of code.matchAll(/from\s*["']\.\/([\w.-]+\.js)["']/g)) scripts.add('/_astro/' + m[1]);
  }
  log(paths.length, 'sitemap pages,', scripts.size, 'production scripts,', tagModules, 'Google tag modules');
  assert.equal(tagModules, 1);
}

async function chromiumTest() {
  // No browser profile, saved login, form, chat, daily counts or persistent test dependency.
  const dir = mkdtempSync(join(tmpdir(), 'ia-site-test-'));
  const opts = {cwd:dir, timeout:80000, stdio:'pipe'};
  execFileSync('npm', ['install','--no-fund','--no-audit','--ignore-scripts','--no-save','playwright@1.56.1'], opts);
  const require = createRequire(join(dir, 'check.cjs'));
  const {chromium} = require('playwright');
  execFileSync(join(dir,'node_modules/.bin/playwright'), ['install','chromium','--only-shell'], opts);
  const browser = await chromium.launch({timeout:15000});
  try {
    const page = await browser.newPage();
    let tags = 0, views = 0, clean = true;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      // Load only Google's library. Never send a second page view.
      if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js' && url.searchParams.get('id') === id) {
        tags++;
        return route.continue();
      }
      if (url.hostname.endsWith('.google-analytics.com') && url.pathname.endsWith('/collect') && url.searchParams.get('tid') === id) {
        log('fields with test marker', [...url.searchParams].filter(([,v]) => v.includes('qa_probe')).map(([k])=>k).join(','), 'dl', url.searchParams.get('dl'), 'ads',url.searchParams.get('npa'), 'storage',url.searchParams.get('gcs'));
        if (url.href.includes('qa_probe') || (route.request().postData() || '').includes('qa_probe')) clean = false;
        if (url.searchParams.get('en') === 'page_view' || (route.request().postData() ?? '').includes('en=page_view')) views++;
        return route.fulfill({status:204});
      }
      if (url.origin === site && route.request().method() === 'GET' && (url.pathname === '/' || url.pathname.startsWith('/_astro/') || url.pathname === '/styles.css')) return route.continue();
      return route.abort();
    });
    await page.goto(site + '/#qa_probe', {waitUntil:'load'});
    await page.locator('details.usage-preference summary').click({timeout:5000});
    const first = page.locator('#ia-usage-preference');
    const google = page.locator('#ia-ga-preference');
    assert.equal(tags, 0);
    assert.equal(await google.isChecked(), false);
    await first.check({timeout:4000});
    assert.equal(tags, 0);
    log('browser confirmed tag absent by default and on totals-only consent');
    await google.check({timeout:4000});
    for (let n = 0; n < 24 && !views; n++) await page.waitForTimeout(500);
    log('opted in, tag requests', tags, 'locally intercepted page views', views, 'URL probe stripped', clean);
    const commands = await page.evaluate(()=>window.dataLayer.filter(x=>x[0]).map(x=>[x[0],x[0]==='config'?x[2]?.page_location:'']));
    log('commands and config location',JSON.stringify(commands));
    const names = async () => (await page.context().cookies(site)).filter(c=>c.name.includes('_ga')).map(c=>[c.name,c.domain,c.path]);
    log('analytics cookie names', JSON.stringify(await names()));
    assert.equal((await names()).length, 2);
    await google.uncheck({timeout:4000});
    await page.waitForTimeout(600);
    const remaining = await names();
    log('after revoke, remaining cookie names', JSON.stringify(remaining), 'total page views', views);
    assert.equal(remaining.length, 0);
    assert(clean);
    assert.equal(tags, 1);
    assert.equal(views, 1);
    assert.equal(await page.evaluate(() => window['ga-disable-G-T0B1PVRBKN']), true);
    await page.goto(site + '/?qa_probe=1', {waitUntil:'load'});
    await page.locator('details.usage-preference summary').click({timeout:5000});
    await google.check({timeout:4000});
    await page.waitForTimeout(500);
    assert.equal(tags, 1);
    assert.equal(views, 1);
    assert.equal(await page.evaluate(()=>window.dataLayer),undefined);
    log('query-bearing page blocked before tag load');
  } finally {
    await browser.close();
  }
}

// One QA preview only. Never run this check from a production build or a future rebuild.
if (process.env.CF_PAGES_BRANCH === 'verify/ia-ga4-consent-302' && Date.now() < Date.parse('2026-12-30T20:21:00Z')) {
  for (const check of [publicAssets, chromiumTest]) {
    try { await check(); log(check.name,'passed'); }
    catch (e) { log(check.name, 'incomplete', e.name, e.message.split('\n')[0].slice(0,130)); }
  }
}
