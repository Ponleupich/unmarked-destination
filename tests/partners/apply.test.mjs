// Tests for functions/api/apply.js. Run: node --test tests/partners/
// Turnstile (fetch) and D1 (env.DB) are replaced by fakes; nothing goes over the network.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequest, validate, TYPES, PROVINCES, INTERESTS, MAX_BYTES } from '../../functions/api/apply.js';

const URL_ = 'https://unmarkeddestination.com/api/apply';
const good = () => ({
  name: 'Example Rentals', type: 'rental-motorbike', province: 'Kampot', location: '10.61, 104.18',
  contactName: 'Test Person', phone: '+855 12 000 000', telegram: '', email: '', website: 'example.com',
  offer: 'Scooter rental with helmets.', languages: 'English, Khmer', interests: ['listing', 'nonsense'],
  consent: true, fax: '', token: 'token-ok',
});

function fakeDB({ fail = false } = {}) {
  const db = { calls: [] };
  db.prepare = sql => ({
    bind: (...args) => ({
      run: async () => { if (fail) throw new Error('D1 broke'); db.calls.push({ sql, args }); return { success: true }; },
    }),
  });
  return db;
}

let realFetch, turnstileCalls, turnstileAnswer, errors, realError;
beforeEach(() => {
  realFetch = globalThis.fetch;
  turnstileCalls = [];
  turnstileAnswer = { success: true, action: 'apply' };
  globalThis.fetch = async (url, init) => {
    turnstileCalls.push({ url, form: Object.fromEntries(init.body.entries()) });
    return new Response(JSON.stringify(turnstileAnswer), { headers: { 'Content-Type': 'application/json' } });
  };
  errors = [];
  realError = console.error;
  console.error = (...a) => errors.push(a.join(' '));
});
afterEach(() => { globalThis.fetch = realFetch; console.error = realError; });

function post(body, headers = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request(URL_, {
    method: 'POST', body: text,
    headers: { 'Content-Type': 'application/json', Origin: 'https://unmarkeddestination.com', 'CF-Connecting-IP': '203.0.113.9', ...headers },
  });
}
const env = (extra = {}) => ({ DB: fakeDB(), TURNSTILE_SECRET_KEY: 'test-secret', ...extra });
const call = (request, e = env()) => onRequest({ request, env: e });

function checkHeaders(res) {
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.match(res.headers.get('Content-Type'), /^application\/json/);
}

test('a good application is verified and stored', async () => {
  const e = env();
  const res = await call(post(good()), e);
  checkHeaders(res);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(turnstileCalls.length, 1);
  assert.equal(turnstileCalls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.deepEqual(turnstileCalls[0].form, { secret: 'test-secret', response: 'token-ok', remoteip: '203.0.113.9' });
  assert.equal(e.DB.calls.length, 1);
  const args = e.DB.calls[0].args;
  assert.equal(args[0], 'Example Rentals');
  assert.equal(args[1], 'rental-motorbike');
  assert.equal(args[11], 'listing', 'unknown interests are dropped');
  assert.match(args[12], /^\d{4}-\d\d-\d\dT/);
  assert.equal(args.length, 14);
  assert.match(e.DB.calls[0].sql, /INSERT INTO applications/);
});

test('other methods get 405 with Allow: POST', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = await call(new Request(URL_, { method }));
    checkHeaders(res);
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('Allow'), 'POST');
  }
});

test('answers 503 not-configured until D1 and the Turnstile secret are set', async () => {
  for (const e of [{}, { DB: fakeDB() }, { TURNSTILE_SECRET_KEY: 'x' }]) {
    const res = await call(post(good()), e);
    checkHeaders(res);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'not-configured');
  }
  assert.equal(turnstileCalls.length, 0);
});

test('a post from another website is refused', async () => {
  const res = await call(post(good(), { Origin: 'https://evil.example' }));
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, 'origin');
});

test('only JSON is accepted', async () => {
  const res = await call(post('name=x', { 'Content-Type': 'application/x-www-form-urlencoded' }));
  assert.equal(res.status, 415);
});

test('broken JSON gets 400', async () => {
  for (const body of ['{oops', '"just a string"', 'null']) {
    const res = await call(post(body));
    assert.equal(res.status, 400, body);
  }
});

test('too big is refused before reading, and after reading', async () => {
  const big = { ...good(), offer: 'x'.repeat(MAX_BYTES) };
  let res = await call(post(big));
  assert.equal(res.status, 413);
  res = await call(post(good(), { 'Content-Length': String(MAX_BYTES + 1) }));
  assert.equal(res.status, 413);
});

test('the hidden trap field pretends success and stores nothing', async () => {
  const e = env();
  const res = await call(post({ ...good(), fax: 'buy now' }), e);
  assert.equal(res.status, 200);
  assert.equal(e.DB.calls.length, 0);
  assert.equal(turnstileCalls.length, 0);
});

test('missing and wrong fields come back by name, without calling Turnstile', async () => {
  const res = await call(post({ ...good(), name: '', type: 'casino', province: 'Bangkok', consent: 'yes', phone: 'abc' }));
  assert.equal(res.status, 400);
  const out = await res.json();
  assert.equal(out.error, 'invalid');
  assert.deepEqual(Object.keys(out.fields).sort(), ['consent', 'name', 'phone', 'province', 'type']);
  assert.equal(turnstileCalls.length, 0);
});

test('at least one way to reach the business is needed', async () => {
  const r = validate({ ...good(), phone: '', telegram: '', email: '' });
  assert.equal(r.ok, false);
  assert.ok(r.fields.phone);
  assert.equal(validate({ ...good(), phone: '', telegram: '@example_shop' }).ok, true);
  assert.equal(validate({ ...good(), phone: '', email: 'shop@example.com' }).ok, true);
  assert.equal(validate({ ...good(), phone: '', email: 'not-an-email' }).ok, false);
});

test('website, telegram and lengths are checked', async () => {
  assert.equal(validate({ ...good(), website: 'javascript:alert(1)' }).ok, false);
  assert.equal(validate({ ...good(), website: 'https://www.facebook.com/example' }).ok, true);
  assert.equal(validate({ ...good(), telegram: 'two words' }).ok, false);
  assert.equal(validate({ ...good(), telegram: '+855 12 000 000' }).ok, true);
  assert.equal(validate({ ...good(), offer: 'short' }).ok, false);
  assert.equal(validate({ ...good(), name: 'x'.repeat(121) }).ok, false);
});

test('control characters are removed and text is trimmed', () => {
  const r = validate({ ...good(), name: '  Example\u0000 Rentals  ', offer: 'Line one\r\n\n\n\nLine two\u0007 ok' });
  assert.equal(r.ok, true);
  assert.equal(r.value.name, 'Example Rentals');
  assert.equal(r.value.offer, 'Line one\n\nLine two ok');
});

test('a failed Turnstile check is refused and nothing is stored', async () => {
  turnstileAnswer = { success: false, 'error-codes': ['invalid-input-response'] };
  const e = env();
  const res = await call(post(good()), e);
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, 'check-failed');
  assert.equal(e.DB.calls.length, 0);
});

test('a token made for another form action is refused', async () => {
  turnstileAnswer = { success: true, action: 'login' };
  const res = await call(post(good()));
  assert.equal(res.status, 403);
});

test('a missing token is refused without asking Cloudflare', async () => {
  const res = await call(post({ ...good(), token: '' }));
  assert.equal(res.status, 403);
  assert.equal(turnstileCalls.length, 0);
});

test('Turnstile being unreachable counts as failed', async () => {
  globalThis.fetch = async () => { throw new Error('offline'); };
  const res = await call(post(good()));
  assert.equal(res.status, 403);
});

test('a database error answers 500 and logs no personal data', async () => {
  const res = await call(post(good()), env({ DB: fakeDB({ fail: true }) }));
  checkHeaders(res);
  assert.equal(res.status, 500);
  assert.equal((await res.json()).error, 'storage');
  assert.equal(errors.length, 1);
  for (const secret of ['Example Rentals', 'Test Person', '+855', '203.0.113.9', 'D1 broke']) {
    assert.ok(!errors[0].includes(secret), `log must not contain ${secret}`);
  }
});

test('the form on partners.html offers exactly the types, provinces and interests the server accepts', () => {
  const html = readFileSync(new URL('../../site/partners.html', import.meta.url), 'utf8');
  const select = id => {
    const m = html.match(new RegExp(`<select id="${id}"[\\s\\S]*?</select>`));
    return [...m[0].matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g)].map(o => o[1] ?? o[2]).filter(Boolean);
  };
  assert.deepEqual(select('f-type'), TYPES);
  assert.deepEqual(select('f-province'), PROVINCES);
  const interests = [...html.matchAll(/name="interests" value="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(interests, INTERESTS);
  const names = [...html.matchAll(/<(?:input|select|textarea)[^>]*\sname="([^"]+)"/g)].map(m => m[1]);
  for (const n of ['name', 'type', 'province', 'location', 'contactName', 'phone', 'telegram', 'email', 'website', 'offer', 'languages', 'consent', 'fax']) {
    assert.ok(names.includes(n), `form field ${n}`);
  }
});

test('no secret is written in the function', () => {
  const src = readFileSync(new URL('../../functions/api/apply.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /0x4AAA|1x0000000000000000000000000000000AA/);
  assert.doesNotMatch(src, /console\.(log|info|warn)\(/);
});
