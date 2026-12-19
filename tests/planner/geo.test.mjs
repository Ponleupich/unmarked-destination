import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haversineKm, roadFactor, speedFor, driveEstimate, distToSegmentKm, fmtHours, fmtClock } from '../../site/assets/js/planner/geo.js';

test('haversine: zero, symmetric, known distances', () => {
  const pp = { lat: 11.564, lon: 104.931 }, sr = { lat: 13.354, lon: 103.855 };
  assert.equal(haversineKm(pp, pp), 0);
  assert.equal(haversineKm(pp, sr), haversineKm(sr, pp));
  // 1 degree of longitude on the equator is about 111.2 km
  assert.ok(Math.abs(haversineKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }) - 111.2) < 0.1);
  // Phnom Penh to Siem Reap in a straight line is about 230 km
  assert.ok(Math.abs(haversineKm(pp, sr) - 230) < 10, haversineKm(pp, sr));
});

test('road factors and speeds follow the plan', () => {
  assert.equal(roadFactor('paved'), 1.35);
  assert.equal(roadFactor('dirt'), 1.6);
  assert.equal(roadFactor('gravel'), 1.6);
  assert.equal(roadFactor(''), 1.4);
  assert.equal(speedFor('bus', ''), 45);
  assert.equal(speedFor('car', 'paved'), 50);
  assert.equal(speedFor('driver', 'dirt'), 50);
  assert.equal(speedFor('motorbike', ''), 40);
  assert.equal(speedFor('offroad', 'dirt'), 20);
  assert.equal(speedFor('offroad', 'paved'), 40);
  assert.equal(speedFor('bicycle', ''), 14);
});

test('drive estimate = straight line x road factor / speed', () => {
  const a = { lat: 11, lon: 104 }, b = { lat: 11.5, lon: 104 };
  const e = driveEstimate(a, b, 'car', 'paved');
  assert.ok(Math.abs(e.km - haversineKm(a, b) * 1.35) < 1e-9);
  assert.ok(Math.abs(e.hours - e.km / 50) < 1e-9);
});

test('distance to a segment', () => {
  const a = { lat: 11, lon: 104 }, b = { lat: 11, lon: 105 };
  const d = distToSegmentKm({ lat: 11.1, lon: 104.5 }, a, b);
  assert.ok(Math.abs(d.km - 11.1) < 0.2, d.km);
  assert.ok(Math.abs(d.t - 0.5) < 0.01);
  assert.equal(distToSegmentKm({ lat: 11, lon: 103 }, a, b).t, 0);
});

test('formatting', () => {
  assert.equal(fmtHours(3 + 40 / 60), '3 h 40 min');
  assert.equal(fmtHours(2), '2 h');
  assert.equal(fmtHours(0.25), '15 min');
  assert.equal(fmtClock(7.5), '07:30');
  assert.equal(fmtClock(17.5), '17:30');
});
