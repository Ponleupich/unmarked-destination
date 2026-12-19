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

// ---- The address (URL hash) remembers the view, so any view can be shared:
//   #place=angkor-wat&cat=temple,beach&style=photo&pop=gem&season=1&new=1&photo=1&by=bus,car&prov=kampot&q=crab&services=1
// The old form #angkor-wat still opens that place.
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Build the hash (without "#") for the current view. Empty when nothing is chosen. */
export function toHash(s, { place = null, service = null } = {}) {
  const parts = [];
  const add = (k, v) => { if (v !== '' && v !== null && v !== undefined && v !== false && !(Array.isArray(v) && !v.length)) parts.push(k + '=' + (v === true ? '1' : Array.isArray(v) ? v.map(encodeURIComponent).join(',') : encodeURIComponent(v))); };
  add('place', place);
  add('service', service);
  add('cat', s.cats);
  add('style', s.styles);
  if (s.pop !== 'all') add('pop', s.pop);
  add('season', s.season);
  add('new', s.fresh);
  add('photo', s.photo);
  add('by', s.by);
  add('prov', s.prov && slug(s.prov));
  add('q', s.q);
  add('services', s.svc);
  return parts.join('&');
}

/**
 * Read a hash. Returns { place, service, filters, services } where filters is null when the hash sets no filter
 * (then the current filters stay). Unknown ids and values are dropped.
 */
export function fromHash(hash, { CATS, STYLES, PROVINCES, placeIds, serviceIds }) {
  const raw = String(hash || '').replace(/^#/, '');
  const out = { place: null, service: null, filters: null, services: null };
  if (!raw) return out;
  let legacy = raw;
  try { legacy = decodeURIComponent(raw); } catch { /* keep raw */ }
  if (!raw.includes('=')) { if (placeIds.has(legacy)) out.place = legacy; return out; }
  const p = new URLSearchParams(raw);
  const list = (k, ok) => (p.get(k) || '').split(',').map(x => x.trim()).filter(x => x && ok(x));
  const catIds = new Set(CATS.map(c => c.id)), styleIds = new Set(STYLES.map(x => x.id));
  if (placeIds.has(p.get('place'))) out.place = p.get('place');
  if (serviceIds.has(p.get('service'))) out.service = p.get('service');
  if (p.has('services')) out.services = p.get('services') === '1';
  const keys = ['cat', 'style', 'pop', 'season', 'new', 'photo', 'by', 'prov', 'q'];
  if (keys.some(k => p.has(k))) {
    const f = structuredClone(DEFAULTS);
    f.cats = list('cat', x => catIds.has(x));
    f.styles = list('style', x => styleIds.has(x));
    f.pop = ['popular', 'gem'].includes(p.get('pop')) ? p.get('pop') : 'all';
    f.season = p.get('season') === '1';
    f.fresh = p.get('new') === '1';
    f.photo = p.get('photo') === '1';
    f.by = list('by', x => ['bus', 'car', 'motorbike', 'offroad'].includes(x));
    f.prov = PROVINCES.find(n => slug(n) === slug(p.get('prov') || '')) || '';
    f.q = (p.get('q') || '').slice(0, 100);
    delete f.svc;
    out.filters = f;
  }
  return out;
}
