// Split a route into days and lay out each day's timeline. Pure functions, no DOM.
//
// A day leaves at 07:30 (08:30 when relaxed), never drives after dark (arrive by 17:30), stays under its
// driving limit, takes a rest break after `breakEvery` hours of driving, has lunch between 12:00 and 13:30
// and ends in a base town. All times are estimates.

import { lerp } from './geo.js';
import { isStay, visitHours, STAY_FIRST_LOOK_H } from './score.js';
import { REST_BREAK_H, LUNCH_H, LUNCH_FROM, LUNCH_LATEST } from './stops.js';

export const PACES = {
  relaxed: { label: 'Relaxed', depart: 8.5, arrive: 17.5, drive: 3, visits: 2 },
  normal:  { label: 'Normal',  depart: 7.5, arrive: 17.5, drive: 5, visits: 3 },
  packed:  { label: 'Packed',  depart: 7.5, arrive: 17.5, drive: 7, visits: 5 },
};
export const LATEST_ARRIVAL = 17.5;
const EPS = 1e-6;
export const BREAK_GRACE_H = 0.25;
const GROUND = new Set(['drive', 'bus', 'tuktuk']);

/**
 * Lay out one day: leave `from`, visit `stops` in order, end at `end` (a base town, or the trip's finish).
 * ctx: { depart, arrive, driveLimit, breakEvery, leg(a, b) -> { parts }, spot(point, a, b, kind) -> where }
 * opts.visit: { [id]: hours } overrides planned visit hours (for shortened visits).
 * Returns { from, stops, end, events, endTime, driveH, boatH, km, visits, late, overDrive, ok }.
 */
export function simulateDay(from, stops, end, ctx, opts = {}) {
  const ev = [];
  let t = ctx.depart, drive = 0, boat = 0, km = 0, since = 0, lunch = false, visits = 0;
  const spot = (pt, a, b, kind) => (ctx.spot ? ctx.spot(pt, a, b, kind) : { type: 'plain' });
  const doLunch = (pt, a, b) => {
    ev.push({ type: 'lunch', t, h: LUNCH_H, at: pt, spot: spot(pt, a, b, 'lunch') });
    t += LUNCH_H; since = 0; lunch = true;
  };
  const lunchDue = () => !lunch && t >= LUNCH_FROM - EPS && t <= LUNCH_LATEST + EPS;

  ev.push({ type: 'depart', t, place: from });
  let pos = from;

  const travel = (a, b) => {
    if (a.id === b.id) return;
    const leg = ctx.leg(a, b);
    for (const part of leg.parts) {
      if (part.kind === 'board') {
        if (lunchDue()) doLunch(part.from, part.from, part.from);
        ev.push({ type: 'board', t, h: part.hours, what: part.what, at: part.from });
        t += part.hours; since = 0;
        continue;
      }
      const H = part.hours, needsBreak = GROUND.has(part.kind);
      let done = 0;
      if (lunchDue() && t + H > 13 + EPS) doLunch(part.from, part.from, part.to);
      while (H - done > EPS) {
        const rem = H - done;
        // A break is due after breakEvery hours, unless the stop is less than 15 minutes further on.
        const untilBreak = needsBreak && since + rem > ctx.breakEvery + BREAK_GRACE_H ? Math.max(0, ctx.breakEvery - since) : Infinity;
        // Lunch interrupts a drive only if we would otherwise arrive after 13:00.
        const untilLunch = (!lunch && t + rem > 13 + EPS && t < LUNCH_LATEST) ? Math.max(0, LUNCH_FROM - t) : Infinity;
        const step = Math.min(rem, untilBreak, untilLunch);
        if (step > EPS) {
          const f0 = done / H, f1 = (done + step) / H;
          ev.push({ type: 'travel', kind: part.kind, t, h: step, km: part.km * (f1 - f0),
            from: lerp(part.from, part.to, f0), to: lerp(part.from, part.to, f1), toPlace: part.toPlace || null, partOf: b });
          t += step; done += step; km += part.km * (f1 - f0);
          if (GROUND.has(part.kind)) drive += step; else boat += step;
          if (needsBreak) since += step;
        }
        if (H - done <= EPS) break;
        const pt = lerp(part.from, part.to, done / H);
        if (untilLunch <= untilBreak && part.kind === 'bus') {
          ev.push({ type: 'lunch', t, h: LUNCH_H, at: pt, spot: { type: 'bus' } });
          t += LUNCH_H; since = 0; lunch = true;
        } else if (untilLunch <= untilBreak) doLunch(pt, part.from, part.to);
        else if (part.kind === 'drive' || part.kind === 'tuktuk') {
          ev.push({ type: 'rest', t, h: REST_BREAK_H, at: pt, spot: spot(pt, part.from, part.to, 'rest') });
          t += REST_BREAK_H; since = 0;
        } else { // a bus: the bus company decides where it stops
          ev.push({ type: 'rest', t, h: REST_BREAK_H, at: pt, spot: { type: 'bus' } });
          t += REST_BREAK_H; since = 0;
        }
      }
    }
  };

  const visit = (p, isLast) => {
    if (lunchDue()) doLunch(p, p, p);
    let h = opts.visit && opts.visit[p.id] != null ? opts.visit[p.id] : visitHours(p);
    const info = { type: 'visit', place: p };
    if (isLast && p.id === end.id && isStay(p)) {
      // A stay where we also sleep: a free day fills the day; otherwise the rest of the afternoon, up to 3 h.
      if (from.id === p.id && stops.length === 1) {
        info.free = true;
        h = Math.max(0, ctx.arrive - t - (lunch ? 0 : LUNCH_H));
      } else {
        h = Math.max(0, Math.min(STAY_FIRST_LOOK_H, ctx.arrive - t));
        if (h < 0.5) { info.evening = true; h = 0; }
      }
      info.stay = true;
    } else visits++;
    if (opts.visit && opts.visit[p.id] != null) info.shortened = true;
    if (!lunch && t < LUNCH_FROM && t + h > LUNCH_LATEST + EPS && !info.evening) {
      const first = LUNCH_FROM - t;
      ev.push({ ...info, t, h: first, part: 1 }); t += first;
      doLunch(p, p, p);
      ev.push({ ...info, t, h: h - first, part: 2 }); t += h - first;
    } else {
      ev.push({ ...info, t, h }); t += h;
    }
    since = 0;
    if (lunchDue() && !(isLast && p.id === end.id)) doLunch(p, p, p);
  };

  stops.forEach((p, i) => { travel(pos, p); visit(p, i === stops.length - 1); pos = p; });
  travel(pos, end);
  if (lunchDue() && t <= LUNCH_LATEST + EPS && t > LUNCH_FROM) doLunch(end, end, end);
  ev.push({ type: 'arrive', t, place: end });

  const late = t > ctx.arrive + EPS, overDrive = drive > ctx.driveLimit + EPS;
  return { from, stops, end, events: ev, endTime: t, driveH: drive, boatH: boat, km, visits, late, overDrive, ok: !late && !overDrive };
}

/** A stand-in for a night in a town that is not in our guide yet, part-way from a to b. */
export function enroutePlace(a, b, f, n) {
  const p = lerp(a, b, f);
  return { id: `enroute-${n}`, name: 'A town on the way', lat: +p.lat.toFixed(4), lon: +p.lon.toFixed(4),
    enroute: true, tags: ['base-town'], category: 'city', visitHours: 0 };
}

/**
 * Split a route [start, ...places, finish] into days.
 * ctx adds: nights(last, next) -> base towns to try for the night, best first; bases; legHours(a, b);
 * visitsPerDay; maxDays.
 * Returns { days: [sim + { night }], ok, enroute, dropped }. ok is false if it ran out of days (maxDays)
 * or had to leave out a place that can never fit in one day (listed in dropped).
 */
export function splitDays(route, ctx) {
  const S = route[0], E = route[route.length - 1], places = route.slice(1, -1);
  const days = [], enroute = [], dropped = [];
  const maxDays = ctx.maxDays || 30, visitsMax = ctx.visitsPerDay || 3;
  let cur = S, i = 0;

  const withNight = (stops, next, opts) => {
    const last = stops.length ? stops[stops.length - 1] : cur;
    for (const b of ctx.nights(last, next)) {
      // Sleeping in a town worth a stay (Kampot, Kep): spend the rest of the afternoon there too.
      if (isStay(b) && b.id !== next.id && !stops.includes(b) && !(b.id === cur.id && !stops.length)) {
        const sim = simulateDay(cur, [...stops, b], b, ctx, opts);
        if (sim.ok) return sim;
      }
      const sim = simulateDay(cur, stops, b, ctx, opts);
      if (sim.ok) return sim;
    }
    return null;
  };
  const finish = (stops, opts) => {
    const s = simulateDay(cur, stops, E, ctx, opts);
    return s.ok ? { ...s, finished: true } : null;
  };

  while (days.length < maxDays) {
    let stops = [], best = null;
    while (i < places.length) {
      const cand = [...stops, places[i]];
      const counted = cand.filter((p, k) => !(k === cand.length - 1 && isStay(p))).length;
      if (counted > visitsMax) break;
      const sim = (i === places.length - 1 && finish(cand)) || withNight(cand, places[i + 1] || E);
      if (!sim) break;
      stops = cand; best = sim; i++;
    }
    if (i >= places.length) {
      const fin = (best && best.finished) ? best : finish(stops);
      if (fin) { days.push({ ...fin, night: null }); return { days, ok: !dropped.length, enroute, dropped }; }
    }
    if (best) { days.push({ ...best, night: best.end }); cur = best.end; continue; }

    // Nothing fits in a fresh day from here: the next stretch is too long, or the visit is.
    const next = places[i] || E;
    if (!simulateDay(cur, [], next, ctx).ok) {
      const night = midwayNight(cur, next, ctx, enroute.length + 1);
      if (night.enroute) enroute.push(night);
      const look = isStay(night) && night.id !== cur.id ? simulateDay(cur, [night], night, ctx) : null;
      days.push({ ...(look && look.ok ? look : simulateDay(cur, [], night, ctx)), night }); cur = night;
      continue;
    }
    if (i >= places.length) { // cannot happen: the direct drive to the finish fits
      days.push({ ...simulateDay(cur, [], E, ctx), night: null }); return { days, ok: !dropped.length, enroute, dropped };
    }
    const place = places[i], isLast = i === places.length - 1;
    let sim = null;
    for (let h = visitHours(place) - 0.5; h >= 0.5 && !sim; h -= 0.5) {
      const opts = { visit: { [place.id]: h } };
      sim = (isLast && finish([place], opts)) || withNight([place], places[i + 1] || E, opts);
    }
    i++;
    if (!sim) { dropped.push(place); continue; } // this place can never fit in a day: leave it out, and say so
    if (sim.finished) { days.push({ ...sim, night: null }); return { days, ok: !dropped.length, enroute, dropped }; }
    days.push({ ...sim, night: sim.end }); cur = sim.end;
  }
  return { days, ok: false, enroute, dropped };
}

/** Where to sleep when the next stretch is too long for one day: a base town closer to `next`, or a town on the way. */
export function midwayNight(cur, next, ctx, n) {
  const direct = ctx.legHours(cur, next);
  // A base town that is closer to `next` and reachable today.
  let best = null;
  for (const b of ctx.bases) {
    if (b.id === cur.id || b.id === next.id) continue;
    const toNext = ctx.legHours(b, next);
    if (toNext >= direct - 0.25) continue;
    const sim = simulateDay(cur, [], b, ctx);
    if (sim.ok && (!best || toNext < best.toNext)) best = { b, toNext };
  }
  if (best) return best.b;
  for (let f = Math.min(0.9, ctx.driveLimit / Math.max(direct, 0.01)); f > 0.05; f -= 0.05) {
    const p = enroutePlace(cur, next, f, n);
    if (simulateDay(cur, [], p, ctx).ok) return p;
  }
  return enroutePlace(cur, next, 0.1, n);
}

/**
 * Lay out days from fixed stops (a saved trip, a ready-made trip, or after the traveller edited the plan).
 * dayStops: [[place, ...], ...]; nights: [place|null, ...] (null = work it out). The last day ends at `finish`.
 */
export function buildDays(start, finish, dayStops, nights, ctx) {
  const days = [];
  let cur = start;
  dayStops.forEach((stops, d) => {
    const lastDay = d === dayStops.length - 1;
    let end = lastDay ? finish : nights[d];
    if (!end) {
      const last = stops.length ? stops[stops.length - 1] : cur;
      const next = (dayStops[d + 1] && dayStops[d + 1][0]) || finish;
      end = ctx.nights(last, next)[0] || last;
    }
    const sim = simulateDay(cur, stops, end, ctx);
    days.push({ ...sim, night: lastDay ? null : end });
    cur = end;
  });
  return days;
}
