// Which places suit a trip, and how well. Pure functions, no DOM.
// Empty data means "unknown", never "none" (docs/DATA.md "Empty fields").

import { MODES } from './geo.js';

/** A town where the planner may end a day: tagged base-town (falls back to category city, see basesOf). */
export const isBaseTown = p => !!p && (p.tags || []).includes('base-town');

/** Places of 24 h or more are stays: a town or beach you base yourself in, not a stop you tick off. */
export const isStay = p => (p.visitHours || 0) >= 24;
/** Suggested number of days for a stay (Kampot 48 h -> 2). */
export const stayDays = p => Math.max(1, Math.round((p.visitHours || 0) / 24));
/** Hours to plan for a normal visit. Stays get a first look of 3 h; their extra days come later. */
export const STAY_FIRST_LOOK_H = 3;
export function visitHours(p) {
  if (!p || p.enroute) return 0;
  if (isStay(p)) return STAY_FIRST_LOOK_H;
  return Math.max(0, Number(p.visitHours) || 1);
}

/** Islands and other places reached by boat. */
export function isBoatOnly(p) {
  const a = p.access || {}, v = a.vehicles || [];
  return a.surface === 'boat' || p.category === 'island' || (v.length > 0 && v.every(x => x === 'boat' || x === 'foot'));
}

// Which entries in access.vehicles let each travel mode through. A car road is fine for a motorbike, and so on.
const OK_VEHICLES = {
  bus: ['bus', 'car', 'boat'],            // tuk-tuks use the same roads as cars
  driver: ['car', 'bus', 'boat'],
  car: ['car', 'bus', 'boat'],
  motorbike: ['motorbike', 'car', 'bus', 'boat'],
  offroad: ['offroad', 'motorbike', 'car', 'bus', 'boat'],
  bicycle: ['bicycle', 'motorbike', 'car', 'bus', 'boat'],
};
/** {ok, unknown}: can this travel mode reach the place? Empty access.vehicles = not yet checked = allowed. */
export function access(p, mode) {
  const v = (p.access && p.access.vehicles) || [];
  if (!v.length) return { ok: true, unknown: true };
  const okList = OK_VEHICLES[mode] || OK_VEHICLES.car;
  return { ok: v.some(x => okList.includes(x)), unknown: false };
}

/** The calendar months (1-12) a trip touches, from an ISO start date and a number of days. */
export function tripMonths(startDate, days) {
  const out = new Set();
  const d0 = startDate ? new Date(startDate + 'T12:00:00Z') : null;
  if (!d0 || isNaN(d0)) return out;
  for (let i = 0; i < Math.max(1, days); i++) out.add(new Date(d0.getTime() + i * 864e5).getUTCMonth() + 1);
  return out;
}
/** 'in', 'out' or 'unknown' (empty bestMonths). In season if any trip month is a best month. */
export function seasonFit(p, months) {
  const best = p.bestMonths || [];
  if (!best.length || !months.size) return 'unknown';
  return [...months].some(m => best.includes(m)) ? 'in' : 'out';
}

const GEM_STYLES = ['explore', 'photo', 'offroad'];

/**
 * Score every place for a trip.
 * opts: { styles: [], mustSee: [], avoid: [], mode, months: Set }
 * Returns { ranked, excluded, mustSee } where
 *   ranked: [{ place, score, must, match, flags }] candidates the planner may add, best first
 *   excluded: [{ place, reason }] places it must not add by itself (advisory, no access, avoided)
 *   mustSee: [{ place, flags }] the traveller's must-see places that exist (also in ranked unless avoided)
 */
export function scorePlaces(places, opts = {}) {
  const styles = opts.styles || [], must = new Set(opts.mustSee || []), avoid = new Set(opts.avoid || []);
  const mode = MODES[opts.mode] ? opts.mode : 'car';
  const months = opts.months || new Set();
  const likesGems = styles.some(s => GEM_STYLES.includes(s));
  const ranked = [], excluded = [], mustSee = [];

  for (const p of places) {
    const isMust = must.has(p.id);
    const acc = access(p, mode);
    const season = seasonFit(p, months);
    const flags = { accessUnknown: acc.unknown, noAccess: !acc.ok, season, advisory: p.advisory || null, boat: isBoatOnly(p) };
    if (avoid.has(p.id)) { excluded.push({ place: p, reason: 'avoid' }); continue; }
    if (isMust) mustSee.push({ place: p, flags });
    if (!isMust && p.advisory) { excluded.push({ place: p, reason: 'advisory' }); continue; }
    if (!isMust && !acc.ok) { excluded.push({ place: p, reason: 'access' }); continue; }

    const match = styles.length ? (p.styles || []).filter(s => styles.includes(s)).length : 0;
    let score = 0;
    if (styles.length) score += match ? 4 + 2 * (match - 1) : 0;
    else score += 2;
    score += p.popular ? 1.5 : (likesGems ? 1.5 : 0.5);
    if (season === 'in') score += 1.5;
    if (season === 'out') score -= 3;
    if (acc.unknown) score -= 0.25;
    if (isMust) score += 100;
    // A place joins the trip by itself only if it matches the chosen styles (or none were chosen and it is popular).
    const eligible = isMust || (styles.length ? match > 0 : !!p.popular);
    if (!eligible) continue;
    ranked.push({ place: p, score, must: isMust, match, flags });
  }
  ranked.sort((a, b) => b.score - a.score || a.place.id.localeCompare(b.place.id));
  return { ranked, excluded, mustSee };
}
