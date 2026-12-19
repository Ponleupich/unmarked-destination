// Rest breaks, lunch and places to stay along the route. Pure functions, no DOM.
// Services come from window.POIS / data/pois.json. Partners come first and are always labelled "Partner".

import { haversineKm, distToSegmentKm } from './geo.js';

export const REST_BREAK_H = 0.25;   // "Rest break, about 15 min"
export const LUNCH_H = 1;
export const LUNCH_FROM = 12;       // lunch starts between 12:00 ...
export const LUNCH_LATEST = 13.5;   // ... and 13:30

const BREAK_TYPES = ['cafe', 'rest-stop', 'fuel', 'restaurant'];
const LUNCH_TYPES = ['restaurant', 'cafe', 'rest-stop'];
const STAY_TYPES = ['hotel', 'guesthouse'];

/** A partner agreement that is running on `today` (YYYY-MM-DD). */
export function isActivePartner(poi, today = '') {
  const p = poi && poi.partner;
  if (!p) return false;
  if (today && p.since && p.since > today) return false;
  if (today && p.until && p.until < today) return false;
  return true;
}

/**
 * The best service for a break near `point` on the straight stretch a-b.
 * It must be within 5 km of the route and within 15 km of the point where the break is due.
 * Order: partners first, then the type order (café, rest stop, fuel, restaurant), then the nearest.
 */
export function findService(point, a, b, pois, kind = 'rest', today = '') {
  const types = kind === 'lunch' ? LUNCH_TYPES : BREAK_TYPES;
  const found = [];
  for (const s of pois || []) {
    if (!types.includes(s.type) || s.advisory) continue;
    const off = distToSegmentKm(s, a, b).km;
    const near = haversineKm(s, point);
    if (off <= 5 && near <= 15) found.push({ s, near, partner: isActivePartner(s, today), rank: types.indexOf(s.type) });
  }
  found.sort((x, y) => (y.partner - x.partner) || (x.rank - y.rank) || (x.near - y.near));
  return found.length ? { poi: found[0].s, partner: found[0].partner } : null;
}

/** The nearest place in our guide within `maxKm` of a point (towns first), or null. */
export function nearestPlace(point, places, maxKm = 10) {
  let best = null;
  for (const p of places || []) {
    if (p.advisory || p.enroute) continue;
    const d = haversineKm(p, point) - (p.category === 'city' || (p.tags || []).includes('base-town') ? 3 : 0);
    if (d <= maxKm && (!best || d < best.d)) best = { p, d };
  }
  return best ? best.p : null;
}

/**
 * Where a rest break or lunch goes: { type: 'service', poi, partner } | { type: 'place', place } | { type: 'plain' }.
 * "plain" means: stop where it is convenient, about 15 min (or bring lunch / eat in the next town).
 */
export function breakSpot(point, a, b, data, kind = 'rest') {
  const s = findService(point, a, b, data.pois, kind, data.today);
  if (s) return { type: 'service', poi: s.poi, partner: s.partner };
  const p = nearestPlace(point, data.places, 10);
  if (p) return { type: 'place', place: p };
  return { type: 'plain' };
}

/** Hotels and guesthouses within 5 km of a town, partners first. */
export function staysNear(place, pois, today = '', maxKm = 5) {
  return (pois || [])
    .filter(s => STAY_TYPES.includes(s.type) && !s.advisory && haversineKm(s, place) <= maxKm)
    .map(s => ({ poi: s, partner: isActivePartner(s, today), d: haversineKm(s, place) }))
    .sort((x, y) => (y.partner - x.partner) || (x.d - y.d));
}
