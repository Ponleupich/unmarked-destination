// Browser check for the off-road pages, with Playwright (installed where Claude runs; the site never needs it).
//   python3 tests/offroad/preview.py &        (fake trail on port 8002)
//   python3 tools/serve.py --port 8001 &      (the real site, which has no trails yet)
//   node tests/offroad/browser-check.mjs [screenshot folder]
// Fails on console errors, CSP violations, sideways scrolling at 360 px or missing parts of the pages.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';

const shots = process.argv[2];
const browser = await chromium.launch();
const problems = [];

async function check(url, size, test) {
  const page = await browser.newPage({ viewport: size });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  // Google Maps cannot load here (no network / key not allowed for localhost); that is expected.
  const real = errors.filter(e => !/maps\.googleapis|Google Maps|ERR_|net::|Failed to load resource/i.test(e) || /Content-Security-Policy/i.test(e));
  if (real.length) problems.push(`${url} @${size.width}: ${real.join(' | ')}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 0) problems.push(`${url} @${size.width}: scrolls sideways by ${wide}px`);
  try { await test(page); } catch (e) { problems.push(`${url} @${size.width}: ${e.message}`); }
  if (shots) await page.screenshot({ path: `${shots}/${url.split('/').pop() || 'home'}-${size.width}.png`, fullPage: true });
  await page.close();
}

for (const size of [{ width: 1280, height: 900 }, { width: 360, height: 740 }]) {
  await check('http://localhost:8001/offroad', size, async page => {
    assert.ok(await page.isVisible('#trail-empty'), 'empty state visible');
    assert.ok(await page.isHidden('#trail-filters'), 'filters hidden with no trails');
    assert.equal(await page.locator('#safety-title').count(), 1, 'safety block');
    assert.ok(await page.locator('.sources a[href^="https://www.gov.uk"]').count() >= 1, 'FCDO source');
  });
  await check('http://localhost:8002/offroad', size, async page => {
    assert.ok(await page.isVisible('#trail-filters'), 'filters visible');
    assert.equal(await page.locator('.trail-card').count(), 1, 'one card');
    await page.selectOption('#f-activity', 'hike');
    assert.ok(await page.isVisible('#trail-none'), 'no-match message');
    await page.selectOption('#f-activity', 'dirtbike');
    assert.equal(await page.locator('.trail-card').count(), 1, 'card back');
    assert.match(page.url(), /activity=dirtbike/);
  });
  await check('http://localhost:8002/offroad/fake-test-track', size, async page => {
    assert.ok(await page.locator('#trail-svg polyline.core').count() === 1 || await page.isVisible('#trail-gmap'), 'track drawn');
    assert.ok(await page.isVisible('text=Guide recommended'), 'guide notice');
    assert.ok(await page.isVisible('#season-now'), 'season note');
    assert.equal(await page.locator('.nearby-list li').count(), 1, 'fake rental listed');
    assert.equal(await page.locator('.nearby-list .badge.partner').count(), 1, 'partner labelled');
    assert.equal(await page.locator('a[download]').getAttribute('href'), '../data/trails/fake-test-track.gpx');
    const gpx = await page.request.get('http://localhost:8002/data/trails/fake-test-track.gpx');
    assert.equal(gpx.status(), 200);
    assert.ok(!(await gpx.text()).includes('<time'), 'no times in the download');
  });
}
// Keyboard: the filters and links can be reached with Tab and show a focus ring.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://localhost:8002/offroad');
  let reached = false;
  for (let i = 0; i < 25 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement && document.activeElement.id === 'f-activity');
  }
  if (!reached) problems.push('keyboard: could not Tab to the activity filter');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  if (outline === 'none') problems.push('keyboard: no visible focus on the filter');
  await page.close();
}
await browser.close();
if (problems.length) { console.error('PROBLEMS:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('Browser check OK: off-road directory (empty and with the fake trail) and the fake trail page, 1280 px and 360 px.');
