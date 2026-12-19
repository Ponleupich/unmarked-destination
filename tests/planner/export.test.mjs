import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleMapsLinks, toGpx } from '../../site/assets/js/planner/export.js';
import { planTrip } from '../../site/assets/js/planner/plan.js';
import { DATA } from './helpers.mjs';

const pt = (i, name = 'P' + i) => ({ lat: 11 + i / 10, lon: 104 + i / 10, name });

test('Google Maps links: origin, destination, at most 3 waypoints per link', () => {
  const one = googleMapsLinks([pt(0), pt(1), pt(2)]);
  assert.equal(one.length, 1);
  const u = new URL(one[0].url);
  assert.equal(u.origin + u.pathname, 'https://www.google.com/maps/dir/');
  assert.equal(u.searchParams.get('api'), '1');
  assert.equal(u.searchParams.get('origin'), '11.00000,104.00000');
  assert.equal(u.searchParams.get('destination'), '11.20000,104.20000');
  assert.equal(u.searchParams.get('waypoints'), '11.10000,104.10000');
  assert.equal(u.searchParams.get('travelmode'), 'driving');
  const many = googleMapsLinks(Array.from({ length: 9 }, (_, i) => pt(i)));
  assert.ok(many.length >= 2);
  for (const l of many) assert.ok((new URL(l.url).searchParams.get('waypoints') || '').split('|').filter(Boolean).length <= 3);
  // parts join up: each part starts where the previous one ended
  for (let i = 1; i < many.length; i++) assert.equal(many[i].from, many[i - 1].to);
  assert.deepEqual(googleMapsLinks([pt(0)]), []);
});

test('GPX: waypoints and one route per day, text escaped', () => {
  const gpx = toGpx('Trip <A & B>', [{ name: 'Day 1', points: [pt(0, 'Start'), pt(1, 'Café "Kep" & co')] }, { name: 'Day 2', points: [pt(1, 'Café "Kep" & co'), pt(2, 'End')] }]);
  assert.match(gpx, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(gpx, /<gpx version="1.1"/);
  assert.equal((gpx.match(/<wpt /g) || []).length, 3);
  assert.equal((gpx.match(/<rte>/g) || []).length, 2);
  assert.ok(gpx.includes('Trip &lt;A &amp; B&gt;'));
  assert.ok(gpx.includes('Café &quot;Kep&quot; &amp; co'));
  assert.ok(!gpx.includes('<A &'));
});

test('off-road mode can use trails as stops, timed by distance and surface', () => {
  const trail = { id: 'test-trail', name: 'Test trail', province: 'Kampot', activity: 'dirtbike', difficulty: 'moderate', distanceKm: 40,
    surface: ['red-dirt'], bestMonths: [], start: { lat: 10.65, lon: 104.15, name: 'A' }, end: { lat: 10.7, lon: 104.3, name: 'B' },
    guideRecommended: true, verified: false };
  const data = { ...DATA, trails: [trail] };
  const plan = planTrip({ start: 'kampot', days: 2, mode: 'offroad', styles: ['offroad'] }, data);
  const visit = plan.days.flatMap(d => d.events).find(e => e.type === 'visit' && e.place.id === 'test-trail');
  assert.ok(visit, 'trail used as a stop');
  assert.equal(visit.place.visitHours, 2); // 40 km at 20 km/h on red dirt
  assert.ok(plan.warnings.some(w => w.id === 'test-trail' && /guide/.test(w.text)));
  const car = planTrip({ start: 'kampot', days: 2, mode: 'car', styles: ['offroad'] }, data);
  assert.ok(!car.days.some(d => d.stops.some(p => p.id === 'test-trail')), 'trails only in off-road mode');
});
