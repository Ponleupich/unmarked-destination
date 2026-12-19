import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeTrip, decodeTrip, normalizeTrip, saveTrip, loadTrip, takeMustSee, shareUrl, TRIP_KEY, MUST_KEY } from '../../site/assets/js/planner/trip.js';

const trip = { v: 1, start: 'phnom-penh', days: 4, mode: 'car', pace: 'normal', styles: ['beach', 'cafe'],
  stops: [['phnom-penh'], ['kampot', 'kampot-pepper'], ['kep-beach', 'kep-crab'], ['otres']] };

function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
}

test('encode and decode round trip', () => {
  const hash = '#' + encodeTrip(trip);
  assert.match(hash, /^#trip=[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeTrip(hash), trip);
  const full = { ...trip, end: 'siem-reap', date: '2027-01-10', must: ['angkor-wat'], avoid: ['bokor'], maxDrive: 4, nights: ['kampot', null, 'kep-beach', null] };
  assert.deepEqual(decodeTrip(encodeTrip(full)), full);
  assert.equal(shareUrl('https://unmarkeddestination.com/plan#old', trip), 'https://unmarkeddestination.com/plan#' + encodeTrip(trip));
});

test('bad or hostile links are rejected or cleaned', () => {
  assert.equal(decodeTrip('#trip=%%%'), null);
  assert.equal(decodeTrip('#nothing'), null);
  assert.equal(decodeTrip('#trip=' + Buffer.from('{"v":2,"start":"x","days":3}').toString('base64url')), null);
  assert.equal(normalizeTrip({ ...trip, days: 40 }), null);
  const dirty = normalizeTrip({ ...trip, mode: 'rocket', styles: ['<img src=x>', 'beach'], stops: [['ok-id', 'BAD ID', '"><script>']] });
  assert.equal(dirty.mode, 'car');
  assert.deepEqual(dirty.styles, ['beach']);
  assert.deepEqual(dirty.stops, [['ok-id']]);
});

test('save and load ud.trip', () => {
  const s = memoryStorage();
  assert.equal(loadTrip(s), null);
  assert.ok(saveTrip(s, trip));
  assert.deepEqual(JSON.parse(s.getItem(TRIP_KEY)), trip);
  assert.deepEqual(loadTrip(s), trip);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(saveTrip(broken, trip), false);
  assert.equal(loadTrip(broken), null);
});

test('ud.mustSee is read once, then cleared', () => {
  const s = memoryStorage();
  s.setItem(MUST_KEY, JSON.stringify(['angkor-wat', 'bayon', 'angkor-wat', 'Bad Id']));
  assert.deepEqual(takeMustSee(s), ['angkor-wat', 'bayon']);
  assert.equal(s.getItem(MUST_KEY), null);
  assert.deepEqual(takeMustSee(s), []);
  s.setItem(MUST_KEY, 'not json');
  assert.deepEqual(takeMustSee(s), []);
});
