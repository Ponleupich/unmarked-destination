// Filter state for the Explore map: what it is, how a place matches it, and how it is saved.
import { fold, store } from './util.js';

const NEW_DAYS = 60;            // "New" means added in the last 60 days

/** Every filter, with its "off" value. Arrays are OR inside one filter; different filters combine with AND. */
export const DEFAULTS = Object.freeze({
  cats: [],        // category ids
  styles: [],      // travel style ids
  pop: 'all',      // 'all' | 'popular' | 'gem'
  season: false,   // in season this month
  fresh: false,    // added in the last 60 days ("New")
  photo: false,    // has photo spots
  by: [],          // reachable by: bus, car, motorbike, offroad
  prov: '',        // one province name
  q: '',           // search words
  svc: false       // show the services layer
});

export function createState() {
  const s = structuredClone(DEFAULTS);
  // Category choice from earlier visits. Older versions saved it as 'kh-cats'; move it to 'ud.cats' once.
  let saved = store.get('ud.cats');
  const old = store.get('kh-cats');
  if (old !== null) { if (saved === null) { saved = old; store.set('ud.cats', old); } store.remove('kh-cats'); }
  if (Array.isArray(saved)) s.cats = saved.filter(x => typeof x === 'string');
  return s;
}

/** Keep only ids that exist, and treat "every category chosen" as no category filter. */
export function tidyCats(s, CATS) {
  const ids = new Set(CATS.map(c => c.id));
  s.cats = [...new Set(s.cats)].filter(c => ids.has(c));
  if (s.cats.length === CATS.length) s.cats = [];
}

export const saveCats = s => store.set('ud.cats', s.cats);

/** How many filters are on (search and the services layer are not counted). */
export function activeCount(s) {
  return s.cats.length + s.styles.length + s.by.length + (s.pop !== 'all') + s.season + s.fresh + s.photo + !!s.prov;
}

export function clearFilters(s) {
  Object.assign(s, structuredClone(DEFAULTS), { q: s.q, svc: s.svc });
}

/** Does place p pass the filters? `now` is a Date (passed in so tests can fix the day). */
export function matches(p, s, now = new Date()) {
  if (s.cats.length && !s.cats.includes(p.category)) return false;
  if (s.styles.length && !s.styles.some(x => (p.styles || []).includes(x))) return false;
  if (s.pop === 'popular' && !p.popular) return false;
  if (s.pop === 'gem' && p.popular) return false;
  if (s.season && !inSeason(p, now)) return false;
  if (s.fresh && !isNew(p, now)) return false;
  if (s.photo && !(p.photoSpots || []).length) return false;
  if (s.by.length && !reachable(p, s.by)) return false;
  if (s.prov && p.province !== s.prov) return false;
  if (s.q && !textMatch(p, s.q)) return false;
  return true;
}

/** Empty bestMonths means "any time or not yet known", so it counts as in season. */
export const inSeason = (p, now = new Date()) => !(p.bestMonths || []).length || p.bestMonths.includes(now.getMonth() + 1);

export function isNew(p, now = new Date()) {
  if (!p.addedOn) return false;
  const added = Date.parse(p.addedOn + 'T00:00:00Z');
  return !isNaN(added) && now - added <= NEW_DAYS * 864e5 && now - added >= -864e5;
}

/** Empty access.vehicles means "not yet checked": keep the place, the list shows a note. */
export const accessUnknown = p => !(p.access?.vehicles || []).length;
export const reachable = (p, by) => accessUnknown(p) || by.some(v => p.access.vehicles.includes(v));

export function textMatch(p, q) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  const hay = fold([p.name, p.province, p.description, (p.tags || []).join(' ')].join(' '));
  return words.every(w => hay.includes(w));
}
