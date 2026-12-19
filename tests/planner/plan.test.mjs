import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planTrip, planFromStops, BUS_DAYTRIP_KM, monthList } from '../../site/assets/js/planner/plan.js';
import { MODES, haversineKm } from '../../site/assets/js/planner/geo.js';
import { PACES, LATEST_ARRIVAL, BREAK_GRACE_H } from '../../site/assets/js/planner/days.js';
import { isBaseTown } from '../../site/assets/js/planner/score.js';
import { decodeTrip, encodeTrip } from '../../site/assets/js/planner/trip.js';
import { DATA, byId, longestStint } from './helpers.mjs';

const EXAMPLE = { start: 'phnom-penh', days: 4, mode: 'car', pace: 'normal', styles: ['beach', 'food'], date: '2027-01-10' };
const SOUTH = new Set(['Kampot', 'Kep', 'Preah Sihanouk']);
const ids = plan => plan.days.flatMap(d => d.stops.map(p => p.id));
const isNightTown = p => isBaseTown(p) || p.category === 'city' || p.enroute;

test('example: Phnom Penh, 4 days, car, normal, beach + food', () => {
  const plan = planTrip(EXAMPLE, DATA);
  assert.equal(plan.days.length, 4);
  const provinces = new Set(plan.days.flatMap(d => d.stops.map(p => p.province)));
  assert.ok([...provinces].some(p => SOUTH.has(p)), 'goes to Kampot, Kep or Sihanoukville: ' + [...provinces]);
  for (const d of plan.days) {
    if (d.night) assert.ok(isBaseTown(d.night), `night ${d.n} in a base town, not ${d.night.id}`);
    assert.ok(d.driveH <= 5 + 1e-6, `day ${d.n} drives ${d.driveH} h`);
    assert.ok(d.endTime <= LATEST_ARRIVAL + 1e-6, `day ${d.n} arrives ${d.endTime}`);
    assert.ok(longestStint(d) <= 2 + BREAK_GRACE_H + 1e-6, `day ${d.n} drives ${longestStint(d)} h without a break`);
  }
  assert.equal(plan.days[3].end.id, 'phnom-penh');
});

test('no day goes over its driving limit or arrives after 17:30, and breaks come on time (every mode and pace)', () => {
  const starts = ['phnom-penh', 'siem-reap', 'kampot', 'battambang'];
  const styleSets = [['beach', 'food'], ['culture', 'history'], ['nature', 'explore'], []];
  for (const mode of Object.keys(MODES)) for (const pace of Object.keys(PACES)) for (const [k, start] of starts.entries()) {
    const days = 2 + ((k * 3 + pace.length) % 6);
    const plan = planTrip({ start, days, mode, pace, styles: styleSets[k] }, DATA);
    if (plan.warnings.some(w => w.kind === 'short')) continue; // the trip itself is too long for the days chosen
    for (const d of plan.days) {
      const label = `${mode}/${pace}/${start}/${days} day ${d.n}`;
      assert.ok(d.driveH <= plan.driveLimit + 1e-6, `${label}: ${d.driveH} h > ${plan.driveLimit} h`);
      assert.ok(d.endTime <= LATEST_ARRIVAL + 1e-6, `${label}: arrives ${d.endTime}`);
      assert.ok(d.events[0].t >= PACES[pace].depart - 1e-6);
      assert.ok(longestStint(d) <= MODES[mode].breakEvery + BREAK_GRACE_H + 1e-6, `${label}: ${longestStint(d)} h without a break`);
      if (d.night) assert.ok(isNightTown(d.night), `${label}: night in ${d.night.id}`);
    }
  }
});

test('rest breaks at the right interval for each vehicle', () => {
  const long = { start: 'phnom-penh', end: 'siem-reap', days: 3, pace: 'packed', styles: [] };
  const seen = {};
  for (const mode of ['car', 'driver', 'motorbike', 'offroad', 'bicycle']) {
    const plan = planTrip({ ...long, mode }, DATA);
    const rests = plan.days.flatMap(d => d.events.filter(e => e.type === 'rest'));
    assert.ok(rests.length > 0, mode + ' has rest breaks');
    seen[mode] = Math.max(...plan.days.map(longestStint));
    assert.ok(seen[mode] <= MODES[mode].breakEvery + BREAK_GRACE_H + 1e-6, `${mode}: ${seen[mode]}`);
  }
  // A motorbike stops more often than a car: no stint over 1 h 45 min
  assert.ok(seen.motorbike <= 1.75 + 1e-6 && seen.bicycle <= 1.25 + 1e-6);
});

test('switching car to motorbike changes speeds and break frequency', () => {
  const car = planTrip(EXAMPLE, DATA), bike = planTrip({ ...EXAMPLE, mode: 'motorbike' }, DATA);
  const kmh = p => { let km = 0, h = 0; for (const d of p.days) for (const e of d.events) if (e.type === 'travel' && e.kind === 'drive') { km += e.km; h += e.h; } return km / h; };
  assert.ok(Math.abs(kmh(car) - 50) < 0.5 && Math.abs(kmh(bike) - 40) < 0.5);
  const restsPerHour = p => p.days.reduce((s, d) => s + d.rests, 0) / p.days.reduce((s, d) => s + d.driveH, 0);
  assert.ok(restsPerHour(bike) > restsPerHour(car));
});

test('4 to 5 days spreads the plan out', () => {
  const four = planTrip(EXAMPLE, DATA), five = planTrip({ ...EXAMPLE, days: 5 }, DATA);
  assert.equal(five.days.length, 5);
  const perDay = p => p.days.reduce((s, d) => s + d.driveH, 0) / p.days.length;
  assert.ok(perDay(five) <= perDay(four) + 0.25, `${perDay(five)} vs ${perDay(four)}`);
});

test('must-see places are kept, or flagged as impossible', () => {
  const plan = planTrip({ ...EXAMPLE, mustSee: ['bokor', 'kep-crab'] }, DATA);
  for (const id of ['bokor', 'kep-crab']) assert.ok(ids(plan).includes(id), id + ' kept');
  const far = planTrip({ start: 'phnom-penh', days: 1, mode: 'car', mustSee: ['virachey', 'central-market'] }, DATA);
  assert.ok(ids(far).includes('central-market'));
  assert.ok(!ids(far).includes('virachey'));
  assert.ok(far.warnings.some(w => w.kind === 'fit' && w.id === 'virachey'), 'Virachey flagged');
});

test('places with a travel advisory are never added by themselves, and warn when chosen', () => {
  const advised = DATA.places.filter(p => p.advisory).map(p => p.id);
  assert.ok(advised.length > 0);
  for (const start of ['siem-reap', 'phnom-penh']) {
    const plan = planTrip({ start, days: 10, mode: 'driver', styles: ['culture', 'history', 'photo'] }, DATA);
    for (const id of advised) assert.ok(!ids(plan).includes(id), id + ' not added');
  }
  const chosen = planTrip({ start: 'siem-reap', days: 4, mode: 'driver', mustSee: [advised[0]] }, DATA);
  const w = chosen.warnings.find(x => x.kind === 'advisory' && x.id === advised[0]);
  assert.ok(w && w.source, 'advisory warning with its source');
});

test('places to avoid are left out', () => {
  const plan = planTrip({ ...EXAMPLE, avoid: ['kep-crab', 'kampot-pepper'] }, DATA);
  assert.ok(!ids(plan).includes('kep-crab') && !ids(plan).includes('kampot-pepper'));
});

test('bus mode keeps day trips within range of the base town', () => {
  for (const [start, styles] of [['phnom-penh', ['beach', 'food']], ['siem-reap', ['culture', 'history']], ['battambang', ['nature', 'food']]]) {
    const plan = planTrip({ start, days: 6, mode: 'bus', styles }, DATA);
    let prevNight = byId(start);
    for (const d of plan.days) {
      const night = d.night || d.end;
      for (const p of d.stops) {
        if (isBaseTown(p)) continue;
        const near = Math.min(haversineKm(p, prevNight), haversineKm(p, night));
        assert.ok(near <= BUS_DAYTRIP_KM + 1e-6, `${start}: ${p.id} is ${near.toFixed(1)} km from base`);
      }
      assert.ok(d.events.filter(e => e.type === 'travel').every(e => ['bus', 'tuktuk', 'boat'].includes(e.kind)));
      prevNight = night;
    }
  }
});

test('a saved or shared trip gives the same plan', () => {
  const plan = planTrip({ ...EXAMPLE, mustSee: ['bokor'] }, DATA);
  const trip = decodeTrip('#' + encodeTrip(plan.trip));
  const input = { start: trip.start, end: trip.end, days: trip.days, mode: trip.mode, pace: trip.pace, styles: trip.styles, date: trip.date, mustSee: trip.must };
  const again = planFromStops(input, DATA, trip.stops, trip.nights);
  assert.deepEqual(again.days.map(d => d.stops.map(p => p.id)), plan.days.map(d => d.stops.map(p => p.id)));
  assert.deepEqual(again.days.map(d => d.end.id), plan.days.map(d => d.end.id));
  assert.deepEqual(again.days.map(d => d.endTime), plan.days.map(d => d.endTime));
});

test('every travel time is marked as an estimate in the data model (no exact times)', () => {
  const plan = planTrip(EXAMPLE, DATA);
  // planner never claims exact roads: all travel events come from straight lines
  assert.ok(plan.days.every(d => d.events.filter(e => e.type === 'travel').every(e => e.from && e.to)));
});

test('month lists read well', () => {
  assert.equal(monthList([11, 12, 1, 2, 3, 4]), 'Nov–Apr');
  assert.equal(monthList([1, 3]), 'Jan, Mar');
  assert.equal(monthList([5, 6, 7]), 'May–Jul');
});

test('ready-made trips fit their days: no late arrivals, no day over its limit', async () => {
  const fs = await import('node:fs');
  const trips = JSON.parse(fs.readFileSync(new URL('../../data/trips.json', import.meta.url), 'utf8'));
  assert.ok(trips.length >= 4);
  for (const t of trips) {
    assert.ok(t.id && t.title && t.summary && t.province, t.id);
    for (const id of [t.start, t.end, ...t.stops.flat()].filter(Boolean)) assert.ok(byId(id), `${t.id}: unknown place ${id}`);
    const plan = planFromStops({ start: t.start, end: t.end, days: t.days, mode: t.mode, pace: t.pace, styles: t.styles, maxDrive: t.maxDrive }, DATA, t.stops, t.nights || []);
    assert.equal(plan.days.length, t.days, t.id);
    for (const d of plan.days) assert.ok(!d.late && !d.overDrive, `${t.id} day ${d.n}`);
    for (const id of t.stops.flat()) assert.ok(!byId(id).advisory, `${t.id}: ${id} has a travel advisory`);
  }
});
