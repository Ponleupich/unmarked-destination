// The trip planner: inputs in, day-by-day plan out. Pure functions, no DOM.
// planTrip() chooses and orders places; planFromStops() lays out a fixed list (saved, shared or edited trips).

import { MODES, haversineKm, driveEstimate, roadFactor, TUKTUK_KMH, BOAT_KMH, BOAT_BOARD_H } from './geo.js';
import { scorePlaces, tripMonths, isBaseTown, isStay, stayDays, isBoatOnly, access, seasonFit, visitHours } from './score.js';
import { insertCheapest, twoOpt, cheapestInsertion } from './route.js';
import { PACES, splitDays, simulateDay, midwayNight } from './days.js';
import { breakSpot, staysNear } from './stops.js';
import { photoPointsAlong, spotsAt } from './points.js';

export const DEFAULT_START = 'phnom-penh';
export const BUS_DAYTRIP_KM = 30;      // bus mode: day trips by tuk-tuk within about this far (straight line) of the base town
const CLUSTER_KM = 25;                 // places this close count as one area when choosing where to go
const DETOUR_WEIGHT = 0.5;             // score points lost per extra hour of travel
const DIRECT_BOAT_KM = 40;             // two islands closer than this: one boat ride between them
const GATEWAY_KM = 60;                 // how far a pier or harbour town may be from an island
const ROUGH = ['dirt', 'gravel', 'trail'];
const TRAIL_ROUGH = ['red-dirt', 'sand', 'rock', 'mud', 'river-crossing', 'single-track'];

/** Fill in defaults and keep values in range. */
export function normalizeInput(input = {}, data = { places: [] }) {
  const has = id => data.places.some(p => p.id === id);
  const start = has(input.start) ? input.start : DEFAULT_START;
  const days = Math.min(14, Math.max(1, Math.round(Number(input.days) || 4)));
  const maxDrive = Number(input.maxDrive);
  return {
    start, end: has(input.end) ? input.end : start, days,
    date: /^\d{4}-\d{2}-\d{2}$/.test(input.date || '') ? input.date : '',
    mode: MODES[input.mode] ? input.mode : 'car',
    pace: PACES[input.pace] ? input.pace : 'normal',
    styles: [...new Set(input.styles || [])],
    mustSee: [...new Set(input.mustSee || [])].filter(has).filter(id => id !== start || false),
    avoid: [...new Set(input.avoid || [])].filter(has),
    maxDrive: maxDrive >= 1 && maxDrive <= 12 ? maxDrive : 0,
  };
}

/** Off-road trails as stops: ride from the trailhead to its end, timed by distance and surface. */
export function trailStops(trails) {
  return (trails || []).filter(t => t.start && t.end && t.distanceKm > 0).map(t => {
    const rough = (t.surface || []).some(s => TRAIL_ROUGH.includes(s)) || !(t.surface || []).length;
    const ride = t.distanceKm / (rough ? 20 : 40);
    return { id: t.id, name: t.name, category: 'trail', province: t.province, lat: t.start.lat, lon: t.start.lon,
      exit: { lat: t.end.lat, lon: t.end.lon }, popular: false, styles: ['offroad', 'explore'], visitHours: +ride.toFixed(2),
      visit: '', bestMonths: t.bestMonths || [], seasonNote: '', access: { surface: 'trail', vehicles: ['offroad'] },
      tags: [], photoSpots: [], trail: t, advisory: t.advisory || null };
  });
}

/** Everything the day planner needs for one set of inputs. */
export function makeContext(input, data) {
  const mode = input.mode, M = MODES[mode], pace = PACES[input.pace];
  const places = data.places;
  const usable = p => !p.advisory && !p.enroute;
  let bases = places.filter(p => isBaseTown(p) && usable(p));
  const cities = places.filter(p => p.category === 'city' && !isBaseTown(p) && usable(p));
  if (!bases.length) bases = cities.slice();
  const mainlandBases = bases.filter(p => !isBoatOnly(p));
  const piers = (data.pois || []).filter(s => s.type === 'boat-pier' && !s.advisory);
  const driveLimit = input.maxDrive || +(pace.drive * M.limitFactor).toFixed(2);

  const nearest = (pt, list) => {
    let best = null, bd = Infinity;
    for (const b of list) { const d = haversineKm(pt, b); if (d < bd) { bd = d; best = b; } }
    return best;
  };
  const baseOf = (p, mainland = false) => (!mainland && isBaseTown(p)) || (mainland && isBaseTown(p) && !isBoatOnly(p)) ? p
    : nearest(p, mainland ? mainlandBases : bases) || p;

  const gatewayCache = new Map();
  const gateway = p => {
    if (gatewayCache.has(p.id)) return gatewayCache.get(p.id);
    let g = nearest(p, piers);
    if (g && haversineKm(g, p) > GATEWAY_KM) g = null;
    if (!g) {
      g = nearest(p, [...mainlandBases, ...cities.filter(c => !isBoatOnly(c))]);
      if (g && haversineKm(g, p) > GATEWAY_KM) g = null;
    }
    const out = g ? { id: 'pier-' + g.id, name: g.name, lat: g.lat, lon: g.lon, pier: true } : null;
    gatewayCache.set(p.id, out);
    return out;
  };

  const surfaceOf = p => (p.access && p.access.surface) || '';
  const drivePart = (a, b, kind = 'drive') => {
    const surface = surfaceOf(b);
    if (kind === 'tuktuk') { const km = haversineKm(a, b) * roadFactor(surface); return { kind, from: a, to: b, km, hours: km / TUKTUK_KMH, toPlace: b }; }
    const est = driveEstimate(a, b, kind === 'bus' ? 'bus' : mode, surface);
    return { kind, from: a, to: b, km: est.km, hours: est.hours, toPlace: b, surface };
  };
  const groundParts = (a, b) => {
    if (haversineKm(a, b) < 0.05) return [];
    if (mode !== 'bus') return [drivePart(a, b)];
    const A = baseOf(a, true), B = baseOf(b, true);
    if (!A || !B || A.id === B.id || haversineKm(A, B) < 1) return [drivePart(a, b, 'tuktuk')];
    const parts = [];
    if (haversineKm(a, A) > 0.3) parts.push(drivePart(a, A, 'tuktuk'));
    parts.push({ kind: 'board', what: 'bus', from: A, hours: M.board || 0.5 });
    parts.push(drivePart(A, B, 'bus'));
    if (haversineKm(B, b) > 0.3) parts.push(drivePart(B, b, 'tuktuk'));
    return parts;
  };
  const boatPart = (a, b) => {
    const km = haversineKm(a, b) * 1.1;
    return [{ kind: 'board', what: 'boat', from: a, hours: BOAT_BOARD_H }, { kind: 'boat', from: a, to: b, km, hours: km / BOAT_KMH, toPlace: b }];
  };

  const legCache = new Map();
  const leg = (a0, b) => {
    const key = `${a0.id}@${a0.lat},${a0.lon}>${b.id}@${b.lat},${b.lon}`; // stand-in towns share ids, so include the position
    if (legCache.has(key)) return legCache.get(key);
    const a = a0.exit ? { ...a0.exit, id: a0.id + '-end', name: a0.name } : a0;
    const ia = isBoatOnly(a0), ib = isBoatOnly(b);
    let parts;
    if (a0.id === b.id) parts = [];
    else if (!ia && !ib) parts = groundParts(a, b);
    else if (ia && ib && haversineKm(a, b) < DIRECT_BOAT_KM) parts = boatPart(a, b);
    else {
      parts = [];
      let from = a;
      const ga = ia ? gateway(a0) : null, gb = ib ? gateway(b) : null;
      if (ia && ga) { parts.push(...boatPart(a, ga)); from = ga; }
      const to = ib && gb ? gb : b;
      parts.push(...groundParts(from, to));
      if (ib && gb) parts.push(...boatPart(gb, b));
    }
    const out = { parts, hours: parts.reduce((s, p) => s + p.hours, 0), km: parts.reduce((s, p) => s + (p.km || 0), 0) };
    legCache.set(key, out);
    return out;
  };
  const legHours = (a, b) => leg(a, b).hours;

  const nightPool = [...bases, ...cities];
  const nights = (last, next) => {
    if (mode === 'bus') return [baseOf(last)];
    const direct = legHours(last, next);
    return nightPool
      // Least detour, then the nearest to where the day ends (less driving in the evening). Cities without the tag come last.
      .map(b => ({ b, c: legHours(last, b) + legHours(b, next) - direct + 0.25 * legHours(last, b) + (isBaseTown(b) ? 0 : 0.5) }))
      .sort((x, y) => x.c - y.c || x.b.id.localeCompare(y.b.id))
      .slice(0, 6).map(x => x.b);
  };

  const spot = (pt, a, b, kind) => breakSpot(pt, a, b, data, kind);
  return { mode, M, pace, input, data, depart: pace.depart, arrive: pace.arrive, driveLimit, breakEvery: M.breakEvery,
    visitsPerDay: pace.visits, leg, legHours, nights, bases, baseOf, spot, maxDays: 30 };
}

/** Choose, order and split places into days. */
export function planTrip(rawInput, rawData) {
  const data = withTrails(rawData, rawInput.mode);
  const input = normalizeInput(rawInput, data);
  const ctx = makeContext(input, data);
  const byId = new Map(data.places.map(p => [p.id, p]));
  const S = byId.get(input.start), E = byId.get(input.end);
  const months = tripMonths(input.date, input.days);
  const scored = scorePlaces(data.places, { styles: input.styles, mustSee: input.mustSee, avoid: input.avoid, mode: input.mode, months });
  const N = input.days;
  const cost = ctx.legHours;
  const fits = r => { const sp = splitDays(r, { ...ctx, maxDays: N }); return sp.ok ? sp : null; };
  const busOk = p => input.mode !== 'bus' || isBaseTown(p) || haversineKm(p, ctx.baseOf(p)) <= BUS_DAYTRIP_KM;

  let route = [S, E];
  let split = fits(route);
  const notFit = [], tooFar = [];
  if (!split) {
    const sp = splitDays(route, ctx);
    return finish(ctx, input, S, E, sp.days, { tooShort: sp.days.length, notFit: input.mustSee.map(id => byId.get(id)), scored, months });
  }
  // 1. Must-see places, in score order.
  for (const it of scored.ranked.filter(x => x.must)) {
    const p = it.place;
    if (p.id === S.id || p.id === E.id) continue;
    if (!busOk(p)) { tooFar.push(p); notFit.push(p); continue; }
    const r2 = twoOpt(insertCheapest(route, p, cost), cost);
    const sp = fits(r2);
    if (sp) { route = r2; split = sp; } else notFit.push(p);
  }
  // 2. Everything else: best value first (score, balance of popular and hidden gems, minus the extra hours).
  const pool = scored.ranked.filter(x => !x.must && x.place.id !== S.id && x.place.id !== E.id && busOk(x.place));
  const maxVisits = Math.max(1, Math.round(N * ctx.pace.visits * 0.6));
  const likesGems = input.styles.some(s => ['explore', 'photo', 'offroad'].includes(s));
  const gemTarget = likesGems ? 0.5 : 0.3;
  const inRoute = () => route.slice(1, -1);
  while (pool.length) {
    const chosen = inRoute();
    const nonStay = chosen.filter(p => !isStay(p)).length;
    const gemShare = chosen.length ? chosen.filter(p => !p.popular).length / chosen.length : 0;
    let bestI = -1, bestV = -Infinity;
    for (let k = 0; k < pool.length; k++) {
      const p = pool[k].place;
      if (!isStay(p) && nonStay >= maxVisits) continue;
      const ins = cheapestInsertion(route, p, cost);
      const balance = !p.popular && gemShare < gemTarget ? 1.5 : 0;
      // Places with other good places nearby are worth the drive: half their neighbours' scores count too.
      let cluster = 0;
      for (const q of pool) if (q.place !== p && haversineKm(q.place, p) <= CLUSTER_KM) cluster += Math.max(0, q.score) * 0.5;
      const v = pool[k].score + balance + cluster - DETOUR_WEIGHT * ins.added;
      if (v > bestV) { bestV = v; bestI = k; }
    }
    if (bestI < 0) break;
    const p = pool.splice(bestI, 1)[0].place;
    const r2 = twoOpt(insertCheapest(route, p, cost), cost);
    const sp = fits(r2);
    if (sp) { route = r2; split = sp; }
  }
  return finish(ctx, input, S, E, split.days, { notFit, tooFar, scored, months });
}

/** Lay out a fixed list of stops (ids per day) and nights (ids or null). */
export function planFromStops(rawInput, rawData, stopIds, nightIds = []) {
  const data = withTrails(rawData, rawInput.mode);
  const input = normalizeInput(rawInput, data);
  const ctx = makeContext(input, data);
  const byId = new Map(data.places.map(p => [p.id, p]));
  const S = byId.get(input.start), E = byId.get(input.end);
  const dayStops = (stopIds.length ? stopIds : [[]]).map(d => d.map(id => byId.get(id)).filter(Boolean));
  const nights = dayStops.map((_, d) => byId.get(nightIds[d]) || null);
  const days = layOut(ctx, S, E, dayStops, nights);
  const months = tripMonths(input.date, input.days);
  const scored = scorePlaces(data.places, { styles: input.styles, mustSee: input.mustSee, avoid: input.avoid, mode: input.mode, months });
  return finish(ctx, input, S, E, days, { scored, months, fixed: true });
}

function withTrails(data, mode) {
  const today = data.today || new Date().toISOString().slice(0, 10);
  if (mode !== 'offroad' || !(data.trails || []).length) return { ...data, today };
  const ids = new Set(data.places.map(p => p.id));
  return { ...data, today, places: [...data.places, ...trailStops(data.trails).filter(t => !ids.has(t.id))] };
}

/** Simulate fixed days. Shorten the longest visit of a day that runs late; sleep part-way if a stretch is too long. */
function layOut(ctx, S, E, dayStops, nights) {
  const days = [];
  let cur = S, enrouteN = 0;
  dayStops.forEach((stops, d) => {
    const last = d === dayStops.length - 1;
    let end = last ? E : nights[d];
    if (!end) {
      const from = stops.length ? stops[stops.length - 1] : cur;
      const next = (dayStops[d + 1] && dayStops[d + 1][0]) || E;
      end = ctx.nights(from, next).find(b => simulateDay(cur, stops, b, ctx).ok) || ctx.nights(from, next)[0] || from;
      if (!stops.length && !simulateDay(cur, [], end, ctx).ok) end = midwayNight(cur, next, ctx, ++enrouteN);
    }
    let sim = simulateDay(cur, stops, end, ctx);
    if (sim.late && stops.length) {
      const longest = stops.filter(p => !(p.id === end.id && isStay(p))).sort((a, b) => visitHours(b) - visitHours(a))[0];
      for (let h = longest ? visitHours(longest) - 0.5 : 0; longest && h >= 0.5 && sim.late; h -= 0.5)
        sim = simulateDay(cur, stops, end, ctx, { visit: { [longest.id]: h } });
    }
    days.push({ ...sim, night: last ? null : end });
    cur = end;
  });
  return days;
}

/** Add free days, photo stops, totals and warnings. */
function finish(ctx, input, S, E, rawDays, info) {
  let days = rawDays;
  const N = input.days;
  // Spare days go to the stays the route sleeps in (Kampot "2 days" gets its second day), else at the finish.
  if (!info.fixed && !info.tooShort && days.length < N) {
    const dayStops = days.map(d => d.stops), nights = days.map(d => d.night);
    for (let extra = N - days.length; extra > 0; extra--) {
      const count = id => nights.filter(n => n && n.id === id).length;
      let best = -1, bestV = -Infinity;
      nights.forEach((n, d) => {
        if (!n || n.enroute) return;
        const v = (isStay(n) ? stayDays(n) - count(n.id) : -2) + (n.popular ? 0.1 : 0);
        if (v > bestV) { bestV = v; best = d; }
      });
      if (best >= 0) { dayStops.splice(best + 1, 0, isStay(nights[best]) ? [nights[best]] : []); nights.splice(best + 1, 0, nights[best]); }
      else { nights[nights.length - 1] = E; dayStops.push(isStay(E) ? [E] : []); nights.push(null); }
    }
    days = layOut(ctx, S, E, dayStops, nights);
  }

  const data = ctx.data, warnings = [];
  const planned = new Map();
  const out = days.map((d, k) => {
    const events = [];
    let rests = 0, photos = 0;
    const seenPhoto = new Set(), visited = new Set(d.stops.map(p => p.id));
    for (const e of d.events) {
      if (e.type === 'visit') { e.spots = e.part === 2 ? [] : spotsAt(e.place); photos += e.spots.length; planned.set(e.place.id, e.place); }
      events.push(e);
      if (e.type === 'rest') rests++;
      if (e.type === 'travel' && e.kind !== 'boat') {
        for (const s of photoPointsAlong(e.from, e.to, data.places, data.pois, 3, visited)) {
          const key = s.title + s.lat + s.lon;
          if (seenPhoto.has(key)) continue;
          seenPhoto.add(key); photos++;
          events.push({ type: 'photo', t: e.t + e.h * s.t, at: { lat: s.lat, lon: s.lon }, spot: s, optional: true });
        }
      }
    }
    const free = d.from.id === d.end.id && (d.stops.length === 0 || (d.stops.length === 1 && d.stops[0].id === d.end.id));
    const points = [d.from, ...d.stops.filter((p, i) => !(i === 0 && p.id === d.from.id)), d.end]
      .map(p => p.exit ? [p, { ...p.exit, name: p.name + ' (trail end)' }] : [p]).flat();
    return { n: k + 1, from: d.from, stops: d.stops, end: d.end, night: d.night, events, km: d.km, driveH: d.driveH, boatH: d.boatH,
      visits: d.visits, rests, photos, endTime: d.endTime, late: d.late, overDrive: d.overDrive, free,
      stays: d.night ? staysNear(d.night, data.pois, data.today) : [], points };
  });

  // Warnings ------------------------------------------------------------------------------------------
  if (info.tooShort) warnings.push({ kind: 'short', text: `Getting from ${S.name} to ${E.name} takes about ${info.tooShort} days at this pace, longer than the ${N} you chose. Add days, choose a faster way to travel or a packed pace.` });
  if (!info.tooShort && out.length > N) warnings.push({ kind: 'short', text: `This plan needs ${out.length} days, more than the ${N} you chose.` });
  for (const p of info.tooFar || []) warnings.push({ kind: 'fit', id: p.id, text: `${p.name} is more than about ${BUS_DAYTRIP_KM} km from a town where the planner can stop for the night, so it is hard to reach by public bus and tuk-tuk. Try a car with driver.` });
  for (const p of (info.notFit || []).filter(p => !(info.tooFar || []).includes(p))) warnings.push({ kind: 'fit', id: p.id, text: `${p.name} does not fit in ${N} days at this pace. Add a day, choose "Fit more in", or travel a faster way.` });
  for (const m of (info.scored && info.scored.mustSee) || []) {
    if (m.place.advisory) warnings.push({ kind: 'advisory', id: m.place.id, text: `${m.place.name}: ${m.place.advisory.text}`, source: m.place.advisory.source, checkedOn: m.place.advisory.checkedOn });
    if (m.flags.noAccess) warnings.push({ kind: 'access', id: m.place.id, text: `${m.place.name} may not be reachable by ${MODES[input.mode].short}. Check locally before you go.` });
  }
  for (const p of planned.values()) {
    const fit = seasonFit(p, info.months || new Set());
    if (fit === 'out') warnings.push({ kind: 'season', id: p.id, text: `${p.name} is best in ${monthList(p.bestMonths)}.${p.seasonNote ? ' ' + p.seasonNote : ''}` });
    else if (p.seasonNote) warnings.push({ kind: 'season', id: p.id, text: `${p.name}: ${p.seasonNote}` });
    const surf = p.access && p.access.surface;
    if (ROUGH.includes(surf) && !p.trail) warnings.push({ kind: 'offroad', id: p.id, text: input.mode === 'offroad' ? `Off-road section: the last stretch to ${p.name} is ${surf}.` : `The last stretch to ${p.name} is a ${surf} road. It can be slow or closed after rain.` });
    if (p.trail) {
      warnings.push({ kind: 'offroad', id: p.id, text: `Off-road trail: ${p.name}, about ${Math.round(p.trail.distanceKm)} km. Stay on used tracks: landmines and unexploded ordnance remain in some rural areas.` });
      if (p.trail.guideRecommended) warnings.push({ kind: 'offroad', id: p.id, text: `${p.name}: ride with a local guide.` });
    }
  }
  out.forEach(d => {
    if (d.late) warnings.push({ kind: 'long', day: d.n, text: `Day ${d.n} runs past ${fmtClockShort(ctx.arrive)}. Remove a stop or add a day: driving after dark in rural Cambodia is unsafe.` });
    else if (d.overDrive) warnings.push({ kind: 'long', day: d.n, text: `Day ${d.n} has more time on the road than your daily limit.` });
    else if (d.driveH > ctx.driveLimit * 0.85) warnings.push({ kind: 'long', day: d.n, text: `Day ${d.n} is a long travel day.` });
    if (d.night && d.night.enroute) warnings.push({ kind: 'night', day: d.n, text: `Night ${d.n} is in a town on the way that is not in our guide yet. Look for a guesthouse there before you set off.` });
  });
  const accessUnknown = [...planned.values()].filter(p => !p.trail && !((p.access && p.access.vehicles) || []).length).map(p => p.id);

  const trip = { v: 1, start: S.id, days: N, mode: input.mode, pace: input.pace, styles: input.styles,
    stops: out.map(d => d.stops.map(p => p.id)) };
  if (E.id !== S.id) trip.end = E.id;
  if (input.date) trip.date = input.date;
  if (input.mustSee.length) trip.must = input.mustSee;
  if (input.avoid.length) trip.avoid = input.avoid;
  if (input.maxDrive) trip.maxDrive = input.maxDrive;
  trip.nights = out.map(d => (d.night && !d.night.enroute ? d.night.id : null));

  return { input, start: S, end: E, days: out, warnings, accessUnknown, driveLimit: ctx.driveLimit, pace: ctx.pace, mode: ctx.M, trip };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** [11,12,1,2] -> "Nov–Feb"; [1,3] -> "Jan, Mar". */
export function monthList(ms) {
  const s = [...new Set(ms)].filter(m => m >= 1 && m <= 12);
  if (!s.length) return '';
  // find a run that wraps around the year
  const inSet = m => s.includes(((m - 1 + 12) % 12) + 1);
  let start = s.find(m => !inSet(m - 1));
  if (start === undefined) return 'all year';
  const runs = [];
  const seen = new Set();
  for (let k = 0; k < 12; k++) {
    const m = ((start - 1 + k) % 12) + 1;
    if (!inSet(m) || seen.has(m)) continue;
    if (!inSet(m - 1) || !runs.length) runs.push([m, m]); else runs[runs.length - 1][1] = m;
    seen.add(m);
  }
  return runs.map(([a, b]) => a === b ? MONTHS[a - 1] : `${MONTHS[a - 1]}–${MONTHS[b - 1]}`).join(', ');
}
const fmtClockShort = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
