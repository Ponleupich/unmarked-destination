// Tests for tools/build_local.py on a fake partner in a temporary folder (never in data/).
// Run: node --test tests/partners/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOL = fileURLToPath(new URL('../../tools/build_local.py', import.meta.url));

const fake = (extra = {}) => ({
  id: 'example-test-rentals', name: 'Example Test Rentals <b>', type: 'rental-motorbike', province: 'Kampot',
  lat: 10.6104, lon: 104.1815, verified: true, sources: [], addedOn: '2026-12-01', updatedOn: '2026-12-10',
  description: 'Fake business for tests: scooters & helmets.',
  contact: { phone: '012 345 678', whatsapp: '+855 12 345 678', telegram: '@example_test_shop', website: 'https://example.com/', facebook: 'javascript:alert(1)' },
  hours: '8:00–18:00 daily', priceLevel: 2,
  photos: [{ src: 'assets/img/local/example-test-rentals/1.webp', alt: 'Row of scooters', credit: 'Example Owner', license: 'partner', width: 1200, height: 800 }],
  partner: { tier: 'basic', since: '2026-12-01', until: '' },
  ...extra,
});

function setup(pois, affiliates) {
  const dir = mkdtempSync(join(tmpdir(), 'ud-local-'));
  mkdirSync(join(dir, 'data'));
  mkdirSync(join(dir, 'site/assets/img/local/example-test-rentals'), { recursive: true });
  writeFileSync(join(dir, 'site/assets/img/local/example-test-rentals/1.webp'), 'x');
  writeFileSync(join(dir, 'data/pois.json'), JSON.stringify(pois));
  if (affiliates) writeFileSync(join(dir, 'data/affiliates.json'), JSON.stringify(affiliates));
  return dir;
}
function run(dir, today = '2026-12-19') {
  try {
    return { code: 0, out: execFileSync('python3', [TOOL, '--data', join(dir, 'data'), '--site', join(dir, 'site'), '--today', today], { encoding: 'utf8' }) };
  } catch (e) { return { code: e.status, out: String(e.stdout) }; }
}
const read = (dir, id = 'example-test-rentals') => readFileSync(join(dir, `site/local/${id}.html`), 'utf8');

test('a partner gets a correct, labelled page', () => {
  const dir = setup([fake(), { ...fake({ id: 'not-a-partner' }), partner: undefined }]);
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /OK: 1 partner page/);
  const html = read(dir);
  assert.ok(!existsSync(join(dir, 'site/local/not-a-partner.html')));
  assert.match(html, /<title>Example Test Rentals &lt;b&gt;, motorbike rental in Kampot \| Unmarked Destination<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/unmarkeddestination.com\/local\/example-test-rentals">/);
  assert.match(html, /<span class="badge partner">Partner<\/span>/);
  assert.match(html, /href="https:\/\/wa\.me\/85512345678" rel="noopener" target="_blank"/);
  assert.match(html, /href="https:\/\/t\.me\/example_test_shop" rel="noopener"/);
  assert.match(html, /href="tel:\+85512345678"/);
  assert.match(html, /href="https:\/\/example\.com\/" rel="noopener"/);
  assert.doesNotMatch(html, /javascript:/, 'unsafe links are dropped');
  assert.match(html, /google\.com\/maps\/search\/\?api=1&amp;query=10\.6104,104\.1815/);
  assert.match(html, /Opening hours<\/dt><dd>8:00–18:00 daily/);
  assert.match(html, /Price level<\/dt><dd><span aria-hidden="true">\$\$<\/span>/);
  assert.match(html, /<img src="\.\.\/assets\/img\/local\/example-test-rentals\/1\.webp" alt="Row of scooters" width="1200" height="800" loading="lazy"/);
  assert.match(html, /<figcaption>Example Owner, Photo used with permission<\/figcaption>/);
  assert.match(html, /Report a change/);
  assert.match(html, /Last updated 10 December 2026/);
  assert.doesNotMatch(html, /<script(?! type="application\/ld\+json")/, 'no scripts except JSON-LD');
  assert.doesNotMatch(html, /onclick|<b>/);
  assert.doesNotMatch(html, /Not yet verified/);
  rmSync(dir, { recursive: true });
});

test('featured partners get sponsored links and say they pay', () => {
  const dir = setup([fake({ partner: { tier: 'featured', since: '2026-12-01' } })]);
  assert.equal(run(dir).code, 0);
  const html = read(dir);
  assert.match(html, /Featured partner<\/span>/);
  assert.match(html, /href="https:\/\/wa\.me\/85512345678" rel="sponsored noopener"/);
  assert.match(html, /pays us to be shown more prominently/);
  rmSync(dir, { recursive: true });
});

test('unverified partners are labelled', () => {
  const dir = setup([fake({ verified: false })]);
  const r = run(dir);
  assert.match(r.out, /not verified yet/);
  assert.match(read(dir), /Not yet verified/);
  rmSync(dir, { recursive: true });
});

test('ended partnerships lose their page; hand-made files are left alone', () => {
  const dir = setup([fake()]);
  assert.equal(run(dir).code, 0);
  writeFileSync(join(dir, 'site/local/hand-made.html'), '<p>not generated</p>');
  writeFileSync(join(dir, 'data/pois.json'), JSON.stringify([fake({ partner: { tier: 'basic', since: '2026-01-01', until: '2026-12-18' } })]));
  const r = run(dir);
  assert.match(r.out, /OK: 0 partner page.*1 old page/);
  assert.ok(!existsSync(join(dir, 'site/local/example-test-rentals.html')));
  assert.ok(existsSync(join(dir, 'site/local/hand-made.html')));
  rmSync(dir, { recursive: true });
});

test('a partner that starts later has no page yet', () => {
  const dir = setup([fake({ partner: { tier: 'basic', since: '2027-01-01' } })]);
  assert.match(run(dir).out, /OK: 0 partner page/);
  rmSync(dir, { recursive: true });
});

test('a missing photo stops the build and writes nothing', () => {
  const dir = setup([fake({ photos: [{ src: 'assets/img/nope.webp', alt: 'x', credit: 'y', license: 'own' }] })]);
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /file not found/);
  assert.ok(!existsSync(join(dir, 'site/local/example-test-rentals.html')));
  rmSync(dir, { recursive: true });
});

test('booking links appear only for switched-on providers, labelled as affiliate', () => {
  const booking = { provider: 'agoda', url: 'https://www.agoda.com/example-hotel/hotel/kampot-kh.html' };
  const providers = on => ({ providers: [{ id: 'agoda', name: 'Agoda', domains: ['agoda.com'], enabled: on, affiliateId: on ? '12345' : '', param: 'cid', disclosure: 'Affiliate link: we may earn a commission.' }] });
  let dir = setup([fake({ booking })], providers(false));
  assert.equal(run(dir).code, 0);
  assert.doesNotMatch(read(dir), /agoda/i);
  rmSync(dir, { recursive: true });

  dir = setup([fake({ booking })], providers(true));
  assert.equal(run(dir).code, 0);
  const html = read(dir);
  assert.match(html, /href="https:\/\/www\.agoda\.com\/example-hotel\/hotel\/kampot-kh\.html\?cid=12345" rel="sponsored noopener"/);
  assert.match(html, /<span class="aff-badge">Affiliate link<\/span>/);
  assert.match(html, /we may earn a commission/);
  rmSync(dir, { recursive: true });
});

test('the real data builds without errors', () => {
  const out = execFileSync('python3', [TOOL, '--site', mkdtempSync(join(tmpdir(), 'ud-real-'))], { encoding: 'utf8' });
  assert.match(out, /^OK:/m);
});
