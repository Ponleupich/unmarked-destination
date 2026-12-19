// Distance and travel-time estimates for the trip planner. Pure functions, no DOM.
// Every number this produces is an ESTIMATE: straight-line distance times a road factor,
// at an average speed per vehicle (docs/PLAN.md section 4.2). The page must always say so.

const R = 6371.0088; // mean Earth radius, km
const rad = d => d * Math.PI / 180;

/** Great-circle distance in km between two {lat, lon} points. */
export function haversineKm(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Road distance is longer than a straight line. 1.35 paved, 1.6 dirt or gravel, 1.4 when unknown. */
export const ROAD_FACTOR = { paved: 1.35, dirt: 1.6, gravel: 1.6, trail: 1.6, unknown: 1.4 };
export function roadFactor(surface) {
  return ROAD_FACTOR[surface] || ROAD_FACTOR.unknown;
}
const isRough = s => s === 'dirt' || s === 'gravel' || s === 'trail';

/**
 * How people travel. `speed` is km/h; off-road depends on the surface.
 * `breakEvery` is hours of driving before a rest break. `limitFactor` shortens the daily driving limit.
 * `vehicle` is the value looked up in a place's access.vehicles.
 */
export const MODES = {
  bus:       { label: 'Public bus + tuk-tuk', short: 'bus', vehicle: 'bus', speed: 45, board: 0.5, breakEvery: 2, limitFactor: 1, local: 'tuktuk' },
  driver:    { label: 'Car or van with driver', short: 'car with driver', vehicle: 'car', speed: 50, breakEvery: 2, limitFactor: 1 },
  car:       { label: 'Self-drive car', short: 'car', vehicle: 'car', speed: 50, breakEvery: 2, limitFactor: 1 },
  motorbike: { label: 'Motorbike', short: 'motorbike', vehicle: 'motorbike', speed: 40, breakEvery: 1.5, limitFactor: 0.8 },
  offroad:   { label: 'Off-road (dirt bike or 4x4)', short: 'off-road', vehicle: 'offroad', speed: { paved: 40, rough: 20, unknown: 30 }, breakEvery: 1.5, limitFactor: 0.8 },
  bicycle:   { label: 'Bicycle', short: 'bicycle', vehicle: 'bicycle', speed: 14, breakEvery: 1, limitFactor: 0.8 },
};
export const TUKTUK_KMH = 25;   // local rides in bus mode
export const BOAT_KMH = 25;     // ferries and speedboats to the islands
export const BOAT_BOARD_H = 0.5;

/** Speed in km/h for a mode on a surface. */
export function speedFor(mode, surface) {
  const m = MODES[mode] || MODES.car;
  if (typeof m.speed === 'number') return m.speed;
  if (surface === 'paved') return m.speed.paved;
  return isRough(surface) ? m.speed.rough : m.speed.unknown;
}

/** Road km and hours for one stretch driven by `mode` (no boarding time, no breaks). */
export function driveEstimate(a, b, mode, surface = '') {
  const km = haversineKm(a, b) * roadFactor(surface);
  return { km, hours: km / speedFor(mode, surface) };
}

/** A point part-way along the straight line from a to b (t from 0 to 1). */
export function lerp(a, b, t) {
  return { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
}

/**
 * Distance in km from point p to the segment a-b, and where along it (t from 0 to 1) the nearest point is.
 * Uses a local flat projection, which is accurate enough inside Cambodia.
 */
export function distToSegmentKm(p, a, b) {
  const k = Math.cos(rad((a.lat + b.lat) / 2));
  const ax = a.lon * k, ay = a.lat, bx = b.lon * k, by = b.lat, px = p.lon * k, py = p.lat;
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { km: haversineKm(p, lerp(a, b, t)), t };
}

/** Format hours as "3 h 40 min" (rounded to 5 minutes). */
export function fmtHours(h) {
  let min = Math.round(h * 60 / 5) * 5;
  if (min < 5) min = 5;
  const hh = Math.floor(min / 60), mm = min % 60;
  return hh ? (mm ? `${hh} h ${mm} min` : `${hh} h`) : `${mm} min`;
}
/** Format a clock time given in hours since midnight: 7.5 -> "07:30". */
export function fmtClock(h) {
  let min = Math.round(h * 60 / 5) * 5;
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
/** Round km for display: 4 -> "4 km", 183 -> "185 km". */
export function fmtKm(km) {
  return km < 20 ? `${Math.max(1, Math.round(km))} km` : `${Math.round(km / 5) * 5} km`;
}
