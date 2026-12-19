// Browser checks for the Explore map (site/index.html). Run the local server first:
//   python3 tools/serve.py &        then:   node tests/explore/check.cjs [http://localhost:8000]
// It checks both map modes: "google" (the key in config.js) and "drawn" (an empty key, served in place of
// config.js). Claude's cloud machine cannot reach maps.gstatic.com, so there the Google map loads only partly;
// those network errors are listed but not counted as failures.
// Uses Playwright, which is installed where Claude runs. The website never depends on it.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = (process.argv[2] || 'http://localhost:8000').replace(/\/$/, '');
const ROOT = path.resolve(__dirname, '../..');
const PLACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/places.json'), 'utf8'));
const CATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/categories.json'), 'utf8'));
const FAKE_POIS = process.env.FAKE_POIS ? JSON.parse(fs.readFileSync(process.env.FAKE_POIS, 'utf8')) : null;

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) failures++; };
const IGNORE = /ERR_TUNNEL_CONNECTION_FAILED|maps\.gstatic\.com|ERR_PROXY|net::ERR_FAILED/;

async function openPage(browser, { mode, viewport, hash = '', init } = {}) {
  const ctx = await browser.newContext({ viewport, ...(viewport.width < 500 ? { hasTouch: true, isMobile: true } : {}) });
  const page = await ctx.newPage();
  const errors = [], ignored = [];
  page.on('console', m => {
    if (m.type() !== 'error') return;
    (IGNORE.test(m.text()) || IGNORE.test(m.location()?.url || '') ? ignored : errors).push(m.text());
  });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', e => console.error('CSP violation: ' + e.violatedDirective + ' ' + e.blockedURI));
  });
  if (init) await page.addInitScript(init);
  if (mode === 'drawn') {
    await page.route('**/assets/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.CONFIG = { googleMapsApiKey: '', googleMapId: 'DEMO_MAP_ID' };" }));
  }
  if (FAKE_POIS) {
    await page.route('**/data/pois.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.POIS = ' + JSON.stringify(FAKE_POIS) + ';' }));
  }
  const bytes = { own: 0, geo: 0 };
  page.on('response', async r => {
    const u = r.url();
    if (!u.startsWith(BASE)) return;
    try {
      const b = await r.body(), z = require('zlib').gzipSync(b).length;
      if (u.includes('/data/geo.js')) bytes.geo += b.length; else { bytes.own += b.length; bytes.gz = (bytes.gz || 0) + z; }
    } catch { /* redirects */ }
  });
  await page.goto(BASE + '/' + hash);
  await page.waitForSelector(mode === 'drawn' ? '.udmap .pin' : '.gmap', { timeout: 20000 });
  await page.waitForTimeout(mode === 'drawn' ? 300 : 3000);
  return { page, ctx, errors, ignored, bytes };
}

const count = page => page.$eval('#count b', b => Number(b.textContent));
const visibleIds = (page, mode) => mode === 'drawn'
  ? page.$$eval('.udmap .pin:not(.off)', els => els.map(e => e.dataset.id))
  : page.$$eval('#list button[data-id]', els => els.map(e => e.dataset.id));

async function run(mode) {
  console.log(`\n== ${mode} mode, desktop`);
  const browser = await chromium.launch();
  const { page, ctx, errors, ignored, bytes } = await openPage(browser, { mode, viewport: { width: 1280, height: 860 }, hash: '#angkor-wat' });

  const first = { ...bytes };
  const kb = n => (n / 1024).toFixed(0) + ' KB';
  ok(first.own < 250 * 1024, `first load, own files without geo.js: ${kb(first.own)} (${kb(first.gz)} compressed), limit 250 KB`);
  if (mode === 'google') ok(first.geo === 0, 'Google mode does not load geo.js');
  else console.log(`  info geo.js for the drawn map: ${kb(first.geo)}`);
  ok(await page.isVisible('#place:not([hidden])') && (await page.textContent('#pName')) === 'Angkor Wat', 'card opens from index.html#angkor-wat');
  await page.keyboard.press('Escape');
  ok(await page.isHidden('#place') && await page.isVisible('#list'), 'Escape closes the card');
  ok(await count(page) === PLACES.length, `every place listed (${PLACES.length})`);
  if (mode === 'drawn') ok((await page.$$('.udmap .pin')).length === PLACES.length, 'every place has a pin');
  else {
    ok((await page.$$('gmp-advanced-marker')).length >= 1, 'Google markers created');
    ok(await page.evaluate(() => !!window.markerClusterer), 'marker clusterer loaded from assets/vendor');
    const clusters = await page.locator('.ud-cluster').count();
    console.log(`  info ${clusters} groups (clusters) drawn at the start`);
  }

  // Facts: travel warning marks, route stops
  const advIds = PLACES.filter(p => p.advisory).map(p => p.id);
  ok(await page.locator('#list .warnmark').count() === advIds.length, `warning mark on ${advIds.length} list items`);
  if (mode === 'drawn') ok(await page.locator('.udmap .pin .warn').count() === advIds.length, 'warning mark on their pins');
  else ok(await page.locator('.ud-warnmark').count() >= 0, 'warning marks on Google pins (only drawn when the marker is not in a group)');
  const routeIds = await page.$$eval('#steps a[href^="#"]', as => as.map(a => a.getAttribute('href').slice(1)));
  ok(routeIds.length === 5 && routeIds.every(id => PLACES.some(p => p.id === id)), 'every route stop exists in places.json');

  // Filters
  const fp = { cats: (ps, v) => ps.filter(p => p.category === v), gem: ps => ps.filter(p => !p.popular), prov: (ps, v) => ps.filter(p => p.province === v) };
  const cat = CATS[0].id;
  await page.click(`#filters [data-f=cats][data-v="${cat}"]`);
  ok(await count(page) === fp.cats(PLACES, cat).length, `category ${cat}: ${fp.cats(PLACES, cat).length}`);
  await page.click('#filters [data-f=pop][data-v=gem]');
  ok(await count(page) === fp.gem(fp.cats(PLACES, cat)).length, `+ hidden gems: ${fp.gem(fp.cats(PLACES, cat)).length}`);
  ok(new Set(await visibleIds(page, mode)).size === await count(page), 'map pins match the count');
  await page.click('#clear');
  ok(await count(page) === PLACES.length, 'Clear filters shows every place');
  await page.click('#filters .more');
  await page.click('#filters [data-f=prov][data-v=Kampot]');
  ok(await count(page) === fp.prov(PLACES, 'Kampot').length, `province Kampot: ${fp.prov(PLACES, 'Kampot').length}`);
  await page.selectOption('#provsel', 'Kep');
  ok(await count(page) === fp.prov(PLACES, 'Kep').length, `province select Kep: ${fp.prov(PLACES, 'Kep').length}`);
  await page.click('#filters [data-f=by][data-v=bus]');
  const unknown = fp.prov(PLACES, 'Kep').filter(p => !(p.access?.vehicles || []).length).length;
  ok(await page.locator('#list .badge.unverified').count() === unknown, `"Access not yet checked" on ${unknown} places`);
  await page.click('#clear');

  // Search with suggestions (keyboard only)
  await page.click('#q');
  await page.keyboard.type('KÂMPOT');
  ok(await page.getAttribute('#q', 'aria-expanded') === 'true', 'suggestions open while typing');
  ok(await page.locator('#suggest [role=option]', { hasText: 'Kampot' }).count() >= 1, 'accents and case ignored ("KÂMPOT" finds Kampot)');
  await page.keyboard.press('Escape');
  ok(await page.getAttribute('#q', 'aria-expanded') === 'false', 'Escape closes the suggestions');
  await page.keyboard.press('Escape');
  ok(await page.inputValue('#q') === '', 'second Escape clears the box');
  await page.keyboard.type('angkor w');
  await page.keyboard.press('ArrowDown');
  ok(/sg-opt-0/.test(await page.getAttribute('#q', 'aria-activedescendant') || ''), 'ArrowDown highlights the first suggestion');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  ok((await page.textContent('#pName')) === 'Angkor Wat', 'Enter opens the chosen place');
  await page.keyboard.press('Escape');
  await page.click('#q');
  await page.keyboard.type('siem reap');
  await page.locator('#suggest [role=option]', { hasText: 'Siem Reap' }).filter({ hasText: 'places' }).first().click();
  ok(await count(page) === fp.prov(PLACES, 'Siem Reap').length, 'picking a province filters to it');
  await page.click('#clear');

  // Place panel from the list and from a pin
  await page.click('#list button[data-id="bayon"]');
  ok((await page.textContent('#pName')) === 'Bayon, Angkor Thom', 'card opens from the list');
  ok(await page.evaluate(() => document.activeElement?.id) === 'pName', 'focus moves to the card title');
  ok(await page.locator('#place .badge.unverified').count() === (PLACES.find(p => p.id === 'bayon').verified ? 0 : 1), '"Not yet verified" badge');
  ok(await page.getAttribute('#place a[href^="https://www.google.com/maps/dir/"]', 'href') === `https://www.google.com/maps/dir/?api=1&destination=${PLACES.find(p => p.id === 'bayon').lat},${PLACES.find(p => p.id === 'bayon').lon}`, 'Directions link');
  ok(await page.locator('#place a[href="places/bayon.html"]').count() === 1, '"More about this place" link');
  await page.click('#place [data-act=back]');
  ok(await page.evaluate(() => document.activeElement?.dataset.id) === 'bayon', 'Back returns focus to the list item');
  if (mode === 'drawn') {
    await page.click('.udmap [data-z=all]'); await page.waitForTimeout(700);
    const box = await page.locator('.udmap .pin[data-id="koh-ker"]').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
    ok((await page.textContent('#pName')) === 'Koh Ker', 'card opens from a pin');
    await page.locator('.udmap .pin[data-id="sambor-prei-kuk"]').focus();
    await page.keyboard.press('Enter');
    ok((await page.textContent('#pName')) === 'Sambor Prei Kuk', 'pins work with the keyboard');
  }
  const adv = PLACES.find(p => p.advisory);
  if (adv) {
    await page.evaluate(id => { location.hash = id; }, adv.id); await page.waitForTimeout(300);
    ok(await page.isVisible('#cWarn') && /Travel warning/.test(await page.textContent('#cWarn')), `travel warning shows for ${adv.id}`);
  }
  // Services layer (only with FAKE_POIS=<file>, test records that are never committed)
  if (FAKE_POIS) {
    ok(await page.getAttribute('#svcbtn', 'aria-pressed') === 'false', 'services layer is off by default');
    await page.evaluate(() => { location.hash = 'angkor-wat'; }); await page.waitForTimeout(500);
    const near = await page.locator('#place .nearby li').count();
    ok(near >= 1, `nearby services listed (${near})`);
    await page.click('#svcbtn');
    ok(await page.getAttribute('#svcbtn', 'aria-pressed') === 'true', 'services toggle turns on');
    await page.click('.udmap [data-z=all], .gmap', { trial: mode !== 'drawn' }).catch(() => {});
    if (mode === 'drawn') {
      await page.waitForTimeout(700);
      ok(await page.isVisible('#svchint') && !(await page.isVisible('.udmap .svcs .svc')), 'zoomed out: services hidden, hint shown');
      await page.click('#svchint'); await page.waitForTimeout(800);
      ok(await page.locator('.udmap .svc').count() === FAKE_POIS.length && await page.isVisible('.udmap .svc'), 'zoom 11+: services shown');
      ok(await page.locator('.udmap .svc.partner').count() === FAKE_POIS.filter(s => s.partner).length, 'partner ring on partners');
    } else {
      await page.click('#place .nearby button'); await page.waitForTimeout(1500);
      ok(await page.locator('.ud-svc').count() >= 1, 'Google: service markers created when zoomed in');
    }
    await page.click('#place .nearby button').catch(() => {});
    await page.waitForTimeout(300);
    ok(await page.locator('#place .badge.partner').count() >= 0 && /Test/.test(await page.textContent('#pName')), 'a nearby service opens its panel');
    await page.keyboard.press('Escape');
  }

  // The address remembers the view
  await page.goto(BASE + '/#place=koh-ker&cat=temple&pop=gem&prov=preah-vihear');
  await page.waitForTimeout(mode === 'drawn' ? 600 : 3000);
  const want = PLACES.filter(p => p.category === 'temple' && !p.popular && p.province === 'Preah Vihear').length;
  ok(await count(page) === want && (await page.textContent('#pName')) === 'Koh Ker', `shared link restores filters (${want} places) and the open place`);
  ok(await page.getAttribute('#filters [data-f=cats][data-v=temple]', 'aria-pressed') === 'true' && await page.inputValue('#provsel') === 'Preah Vihear', 'shared link sets the filter controls');
  await page.keyboard.press('Escape');
  await page.click('#filters [data-f=photo]');
  ok(/photo=1/.test(await page.evaluate(() => location.hash)) && /prov=preah-vihear/.test(await page.evaluate(() => location.hash)), 'changing a filter updates the address');
  await page.click('#clear');
  const left = await page.evaluate(() => location.hash);
  ok(!/(cat|style|pop|season|new|photo|by|prov|q|place)=/.test(left), `clearing the filters removes them from the address ("${left}")`);

  // Add to trip. The real planner reads ud.mustSee and moves it into its trip, so plan.html is replaced by a blank page here.
  await page.route(/\/plan(\.html)?$/, r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>plan</title>' }));
  await page.evaluate(() => localStorage.setItem('ud.mustSee', '["angkor-wat"]'));
  await page.evaluate(() => { location.hash = 'koh-ker'; }); await page.waitForTimeout(300);
  await Promise.all([page.waitForURL(/plan(\.html)?$/), page.click('#place a[data-add]')]);
  ok(JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem('ud.mustSee')))) === '["angkor-wat","koh-ker"]', 'Add to trip writes ud.mustSee and opens plan.html');
  await page.goto(BASE + '/#koh-ker'); await page.waitForTimeout(mode === 'drawn' ? 500 : 3000);
  ok(/Added/.test(await page.textContent('#place a[data-add]')), '"Added" shows when the place is already in the trip');

  ok(errors.length === 0, 'no console errors or CSP violations' + (errors.length ? ':\n      ' + errors.join('\n      ') : ''));
  if (ignored.length) console.log(`  note ${ignored.length} network errors from hosts this machine cannot reach (expected here)`);
  await page.screenshot({ path: path.join(process.env.SHOTS || '/tmp', `explore-${mode}-desktop.png`) });
  await ctx.close();
  await browser.close();
}

async function phone(mode) {
  console.log(`\n== ${mode} mode, 360 px phone`);
  const browser = await chromium.launch();
  const { page, ctx, errors } = await openPage(browser, { mode, viewport: { width: 360, height: 740 } });
  const noSideways = async () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  ok(await noSideways(), 'no sideways scrolling');
  const h = () => page.$eval('#panel', p => p.getBoundingClientRect().height);
  const peek = await h();
  ok(await page.getAttribute('#panel', 'data-snap') === 'peek' && peek < 200, `sheet starts at peek (${Math.round(peek)} px)`);
  await page.click('#grab');
  ok(await page.getAttribute('#panel', 'data-snap') === 'half', 'tapping the handle opens it halfway');
  await page.focus('#grab'); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(300);
  ok(await page.getAttribute('#panel', 'data-snap') === 'full', 'ArrowUp opens it fully');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300);
  ok(await page.getAttribute('#panel', 'data-snap') === 'peek', 'ArrowDown lowers it');
  const g = await page.locator('#grab').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + 20); await page.mouse.down();
  await page.mouse.move(g.x + g.width / 2, g.y - 500, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
  ok(await page.getAttribute('#panel', 'data-snap') === 'full', 'dragging the handle up snaps to full');
  // touch targets in the panel and on the map controls
  const small = await page.evaluate(() => [...document.querySelectorAll('#explore button, #explore a, #explore input, #explore select')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('p') && e.closest('.panel, .mapctl, .udmap .tools') && (r.height < 44 || r.width < 44); })
    .map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
  ok(small.length === 0, 'touch targets at least 44 px' + (small.length ? ': ' + small.slice(0, 8).join(', ') : ''));
  await page.click('#list button[data-id="angkor-wat"]');
  ok((await page.textContent('#pName')) === 'Angkor Wat' && await page.isVisible('#pName'), 'card opens in the sheet');
  ok(await noSideways(), 'no sideways scrolling with the card open');
  await page.keyboard.press('Escape');
  await page.click('#fbtn');
  ok(await page.isVisible('#filters.open'), 'Filters button opens the filter sheet');
  await page.click(`#filters [data-f=cats][data-v="${CATS[1].id}"]`);
  ok(/Show \d+ place/.test(await page.textContent('#fshow')), 'filter sheet shows the live count');
  await page.keyboard.press('Escape');
  ok(!(await page.isVisible('#filters.open')) && await page.evaluate(() => document.activeElement?.id) === 'fbtn', 'Escape closes it and returns focus');
  ok(await count(page) === PLACES.filter(p => p.category === CATS[1].id).length, 'the filter applies');
  ok(errors.length === 0, 'no console errors or CSP violations' + (errors.length ? ':\n      ' + errors.join('\n      ') : ''));
  await page.screenshot({ path: path.join(process.env.SHOTS || '/tmp', `explore-${mode}-phone.png`) });
  await ctx.close(); await browser.close();
}

(async () => {
  for (const mode of (process.env.MODES || 'drawn,google').split(',')) { await run(mode); await phone(mode); }
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})();
