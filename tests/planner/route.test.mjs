import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routeCost, twoOpt, insertCheapest, buildRoute } from '../../site/assets/js/planner/route.js';
import { haversineKm } from '../../site/assets/js/planner/geo.js';

// Small seeded random numbers so the test is the same every run.
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const cost = (a, b) => haversineKm(a, b);

test('2-opt never makes a route longer, and keeps start and finish', () => {
  const r = rng(42);
  for (let n = 0; n < 200; n++) {
    const pts = Array.from({ length: 3 + Math.floor(r() * 12) }, (_, i) => ({ id: 'p' + i, lat: 10.5 + r() * 4, lon: 102.5 + r() * 4.5 }));
    const before = routeCost(pts, cost);
    const after = twoOpt(pts, cost);
    assert.ok(routeCost(after, cost) <= before + 1e-9);
    assert.equal(after[0], pts[0]);
    assert.equal(after[after.length - 1], pts[pts.length - 1]);
    assert.equal(new Set(after).size, pts.length);
  }
});

test('2-opt removes a crossing', () => {
  const A = { id: 'a', lat: 0, lon: 0 }, B = { id: 'b', lat: 0, lon: 1 }, C = { id: 'c', lat: 1, lon: 0 }, D = { id: 'd', lat: 1, lon: 1 };
  const crossed = [A, D, C, B];          // A-D and C-B cross; A-C-D-B does not
  const fixed = twoOpt(crossed, cost);
  assert.ok(routeCost(fixed, cost) < routeCost(crossed, cost));
});

test('cheapest insertion puts a point between its neighbours', () => {
  const S = { id: 's', lat: 0, lon: 0 }, E = { id: 'e', lat: 0, lon: 2 }, M = { id: 'm', lat: 0.01, lon: 1 };
  assert.deepEqual(insertCheapest([S, E], M, cost).map(p => p.id), ['s', 'm', 'e']);
  assert.deepEqual(buildRoute(S, E, [M], cost).map(p => p.id), ['s', 'm', 'e']);
});
