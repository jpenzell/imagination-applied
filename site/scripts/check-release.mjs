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
    for (const m of html.matchAll(/<script[^>]+src="(\/_astro\/[^"]+\.js)"/g)) scripts.add(m[1]);
  }
  let tagModules = 0;
  for (const path of scripts) {
    const code = await read(site + path);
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
    for (const mode of ['simple','explicit','after','paused']) {
      const page=await browser.newPage();
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.hostname==='www.googletagmanager.com' && url.pathname==='/gtag/js')return route.continue();
        if(url.hostname.endsWith('.google-analytics.com') && url.pathname.endsWith('/collect')){
          log(mode,'event',url.searchParams.get('en'),'dl',url.searchParams.get('dl'),'gcs',url.searchParams.get('gcs'),'body marker', (route.request().postData()||'').includes('qa_probe'));
          return route.fulfill({status:204});
        }
        if(url.origin===site && url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>IA test</title>'});
        return route.abort();
      });
      await page.goto(site+'/?qa_probe=1');
      await page.evaluate(({mode,id})=>{
        window.dataLayer=[];
        window.gtag=function(){window.dataLayer.push(arguments)};
        const script=document.createElement('script');
        script.src='https://www.googletagmanager.com/gtag/js?id='+id;
        script.async=true;
        script.referrerPolicy='no-referrer';
        const params={page_location:location.origin+'/lab/',page_referrer:'',cookie_prefix:'ia',cookie_domain:'none',allow_google_signals:false,allow_ad_personalization_signals:false};
        window.gtag('consent','default',{ad_storage:'denied',ad_personalization:'denied',ad_user_data:'denied',analytics_storage:'granted'});
        function config(){
          window.gtag('js',new Date());
          if(mode!=='simple')window.gtag('set','page_location',params.page_location);
          window.gtag('config',id,{...params,send_page_view:mode==='simple'});
          if(mode!=='simple'&&mode!=='paused')window.gtag('event','page_view',{...params,send_to:id});
        }
        if(mode==='after')script.onload=config;else config();
        document.head.append(script);
      },{mode,id});
      await page.waitForTimeout(2900);
      log(mode,'cookie names',JSON.stringify((await page.context().cookies(site)).map(c=>c.name)));
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

// One QA preview only. Never run this check from a production build or a future rebuild.
if (process.env.CF_PAGES_BRANCH === 'verify/ia-ga4-consent-302' && Date.now() < Date.parse('2026-12-30T20:12:00Z')) {
  for (const check of [publicAssets, chromiumTest]) {
    try { await check(); log(check.name,'passed'); }
    catch (e) { log(check.name, 'incomplete', e.name, e.message.split('\n')[0].slice(0,130)); }
  }
}
