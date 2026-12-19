// Browser check of the application form on partners.html, end to end.
// Run: node tests/partners/form-browser.mjs   (needs Playwright, which is installed where Claude runs)
// It starts tools/serve.py, then in Chromium at 1280 px and 360 px:
//   1. no Turnstile key (today): the form checks fields and falls back to email, with no network call
//   2. Turnstile blocked: the page explains and falls back to email
//   3. Turnstile working (fake widget) + the real functions/api/apply.js with a fake D1: the application is stored
//   4. server missing (405 from Pages): falls back to email
// and fails on any console error or Content-Security-Policy message. Not part of `node --test`.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { onRequest } from '../../functions/api/apply.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PORT = 8000 + Math.floor(Math.random() * 900) + 50;
const BASE = `http://localhost:${PORT}`;
const FAKE_WIDGET = `window.turnstile = {
  render(sel, opts) { const el = document.querySelector(sel); el.textContent = 'Fake check passed'; this.opts = opts; return 'w1'; },
  getResponse() { return 'XXXX.DUMMY.TOKEN.XXXX'; }, reset() {} };`;

let failures = 0;
const fail = msg => { failures++; console.log('  FAIL:', msg); };

const server = spawn('python3', ['tools/serve.py', '--port', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

async function fillGood(page) {
  await page.fill('#f-name', 'Example Rentals (test)');
  await page.selectOption('#f-type', 'rental-motorbike');
  await page.selectOption('#f-province', 'Kampot');
  await page.fill('#f-location', '10.61, 104.18');
  await page.fill('#f-contact', 'Test Person');
  await page.fill('#f-telegram', '@example_shop');
  await page.fill('#f-offer', 'Scooter rental with helmets.');
  await page.check('input[value="listing"]');
  await page.check('#f-consent');
}

async function scenario(browser, width, name, { siteKey = '', turnstile = 'none', api = 'none' }) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const problems = [];
  const stored = [];
  let apiCalls = 0;
  page.on('console', m => { if (m.type() === 'error' || /Content-Security-Policy/i.test(m.text())) problems.push(m.text()); });
  page.on('pageerror', e => problems.push(e.message));
  if (siteKey) {
    await page.route('**/assets/js/config.js', route => route.fulfill({
      contentType: 'text/javascript', body: `window.CONFIG = { turnstileSiteKey: '${siteKey}' };` }));
  }
  await page.route('https://challenges.cloudflare.com/**', route => (turnstile === 'fake'
    ? route.fulfill({ contentType: 'text/javascript', body: FAKE_WIDGET }) : route.abort()));
  await page.route('**/api/apply', async route => {
    apiCalls++;
    if (api === 'missing') return route.fulfill({ status: 405, body: '' });
    const req = route.request();
    const request = new Request(req.url(), { method: req.method(), headers: req.headers(), body: req.postData() });
    const db = { prepare: () => ({ bind: (...a) => ({ run: async () => { stored.push(a); } }) }) };
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ success: true }));   // Turnstile test secret answer
    const res = await onRequest({ request, env: { DB: db, TURNSTILE_SECRET_KEY: 'test' } });
    globalThis.fetch = realFetch;
    return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
  });

  await page.goto(BASE + '/partners');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (sw > 0) fail(`${name} @${width}: sideways scroll ${sw}px`);
  await fillGood(page);
  if (turnstile === 'fake') await page.waitForSelector('text=Fake check passed');
  await page.click('#apply-submit');
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => ({
    done: !document.getElementById('apply-done').hidden,
    fallback: !document.getElementById('apply-fallback').hidden,
    why: document.getElementById('fallback-why').textContent,
    status: document.getElementById('apply-status').textContent,
  }));
  const shownProblems = problems.filter(p => !/fonts\.g|net::ERR|challenges\.cloudflare\.com|405/.test(p));
  console.log(`${name} @${width}px:`, JSON.stringify({ ...state, apiCalls, stored: stored.length, problems: shownProblems }));
  if (shownProblems.length) fail(`${name}: console problems`);
  await page.close();
  return { ...state, apiCalls, stored };
}

const browser = await chromium.launch();
try {
  for (const width of [1280, 360]) {
    let r = await scenario(browser, width, 'no key yet', {});
    if (!r.fallback || r.apiCalls !== 0) fail('no key: expected email fallback and no API call');
    r = await scenario(browser, width, 'turnstile blocked', { siteKey: '1x00000000000000000000AA', turnstile: 'blocked', api: 'real' });
    if (!r.fallback || !/spam check could not load/.test(r.why)) fail('blocked Turnstile: expected fallback');
    r = await scenario(browser, width, 'working', { siteKey: '1x00000000000000000000AA', turnstile: 'fake', api: 'real' });
    if (!r.done || r.stored.length !== 1 || r.stored[0][0] !== 'Example Rentals (test)') fail('working: expected stored application');
    r = await scenario(browser, width, 'server missing', { siteKey: '1x00000000000000000000AA', turnstile: 'fake', api: 'missing' });
    if (!r.fallback || r.apiCalls !== 1) fail('server missing: expected fallback');
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(failures ? `FAILED (${failures})` : 'ALL OK');
process.exit(failures ? 1 : 0);
