// Trip format v1 (docs/DATA.md "Itineraries"): share links, localStorage['ud.trip'] and ud.mustSee.
// Pure functions; storage functions take the storage object so they can be tested.
//
// { v: 1, start, days, mode, pace, styles, stops: [[id, ...] per day] }
// Optional fields (same version, readers ignore what they do not know):
//   end (finish id, default start), date (YYYY-MM-DD), must, avoid (id lists), maxDrive (hours), nights ([id|null] per day)

import { MODES } from './geo.js';
import { PACES } from './days.js';

export const TRIP_KEY = 'ud.trip';
export const MUST_KEY = 'ud.mustSee';
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isId = x => typeof x === 'string' && x.length <= 80 && ID.test(x);
const ids = (a, max = 200) => Array.isArray(a) ? [...new Set(a.filter(isId))].slice(0, max) : [];

/** Clean and check a trip object. Returns a valid v1 trip, or null. */
export function normalizeTrip(t) {
  if (!t || typeof t !== 'object' || t.v !== 1 || !isId(t.start)) return null;
  const days = Math.round(Number(t.days));
  if (!(days >= 1 && days <= 14)) return null;
  const out = {
    v: 1, start: t.start, days,
    mode: MODES[t.mode] ? t.mode : 'car',
    pace: PACES[t.pace] ? t.pace : 'normal',
    styles: ids(t.styles, 20),
    stops: Array.isArray(t.stops) ? t.stops.slice(0, 14).map(d => ids(d, 30)) : [],
  };
  if (isId(t.end)) out.end = t.end;
  if (typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) out.date = t.date;
  if (t.must) out.must = ids(t.must, 30);
  if (t.avoid) out.avoid = ids(t.avoid, 100);
  const md = Number(t.maxDrive);
  if (md >= 1 && md <= 12) out.maxDrive = md;
  if (Array.isArray(t.nights)) out.nights = t.nights.slice(0, 14).map(x => (isId(x) ? x : null));
  return out;
}

// base64url of UTF-8 text, without padding
function b64urlEncode(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

/** The hash part of a share link: "trip=<base64url JSON>". */
export function encodeTrip(trip) {
  return 'trip=' + b64urlEncode(JSON.stringify(trip));
}
/** Read a trip from a hash like "#trip=..." (or "trip=..."). Returns a valid trip or null. */
export function decodeTrip(hash) {
  const m = /(?:^|[#&])trip=([A-Za-z0-9_-]+)/.exec(hash || '');
  if (!m || m[1].length > 20000) return null;
  try { return normalizeTrip(JSON.parse(b64urlDecode(m[1]))); } catch { return null; }
}
/** A full share link for a page URL such as https://unmarkeddestination.com/plan */
export function shareUrl(pageUrl, trip) {
  return pageUrl.split('#')[0] + '#' + encodeTrip(trip);
}

/** Save to localStorage['ud.trip']. Storage can be missing or full; never throws. */
export function saveTrip(storage, trip) {
  try { storage.setItem(TRIP_KEY, JSON.stringify(trip)); return true; } catch { return false; }
}
export function loadTrip(storage) {
  try { return normalizeTrip(JSON.parse(storage.getItem(TRIP_KEY) || 'null')); } catch { return null; }
}
/** Read the ids the map's "Add to trip" left in localStorage['ud.mustSee'], then clear it. */
export function takeMustSee(storage) {
  let out = [];
  try {
    out = ids(JSON.parse(storage.getItem(MUST_KEY) || '[]'), 30);
    storage.removeItem(MUST_KEY);
  } catch { /* storage blocked or bad JSON: nothing to take */ }
  return out;
}
