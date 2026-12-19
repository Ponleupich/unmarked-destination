// Trip planner page (plan.html): the form, the plan, the map, editing and exports.
// The planning itself happens in the pure modules next to this file.

import { MODES, fmtHours, fmtClock, fmtKm } from './geo.js';
import { PACES } from './days.js';
import { planTrip, planFromStops, DEFAULT_START } from './plan.js';
import { decodeTrip, encodeTrip, shareUrl, saveTrip, loadTrip, takeMustSee } from './trip.js';
import { googleMapsLinks, toGpx } from './export.js';
import { isBaseTown } from './score.js';
import { loadGeo, createDrawnMap, createGoogleMap, dayColor } from './mapview.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
const dataUrl = f => new URL('../../../data/' + f, import.meta.url);
async function getJSON(f, fallback) {
  try { const r = await fetch(dataUrl(f)); if (!r.ok) throw new Error(r.status); return await r.json(); } catch { return fallback; }
}
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const about = h => 'about ' + fmtHours(h);
const aboutKm = km => 'about ' + fmtKm(km);

const MODE_HINT = {
  bus: 'Buses between towns, tuk-tuks for day trips', driver: 'Someone else does the driving', car: 'You drive',
  motorbike: 'Shorter days, more breaks', offroad: 'Dirt bike or 4x4', bicycle: 'Short days',
};
const MOVE = { bus: 'Bus', tuktuk: 'Tuk-tuk', boat: 'Boat', drive: { motorbike: 'Ride', offroad: 'Ride', bicycle: 'Cycle' } };
const WARN_KINDS = new Set(['advisory', 'fit', 'short', 'long', 'night', 'access']);

let data = { places: [], pois: [], trails: [] }, byId = new Map(), nameToId = new Map();
const state = { must: [], avoid: [], custom: null, plan: null, map: null, focus: null };

// ---------------------------------------------------------------------------------------------- form
function buildForm(styles) {
  const sorted = [...data.places].filter(p => !p.advisory).sort((a, b) => a.name.localeCompare(b.name));
  const towns = sorted.filter(p => isBaseTown(p) || p.category === 'city');
  const others = sorted.filter(p => !towns.includes(p));
  const opts = list => list.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  const groups = `<optgroup label="Towns">${opts(towns)}</optgroup><optgroup label="Other places">${opts(others)}</optgroup>`;
  $('f-start').innerHTML = groups;
  $('f-end').insertAdjacentHTML('beforeend', groups);
  $('f-start').value = byId.has(DEFAULT_START) ? DEFAULT_START : (towns[0] || sorted[0]).id;
  $('f-days').innerHTML = Array.from({ length: 14 }, (_, i) => `<option value="${i + 1}">${i + 1} ${i ? 'days' : 'day'}</option>`).join('');
  $('f-days').value = '4';
  const today = new Date();
  $('f-date').value = new Date(today.getTime() - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  $('f-modes').innerHTML = Object.entries(MODES).map(([id, m]) =>
    `<label class="pl-mode"><input type="radio" name="mode" value="${id}"${id === 'car' ? ' checked' : ''}><span><strong>${esc(m.label)}</strong><small>${esc(MODE_HINT[id])}</small></span></label>`).join('');
  $('f-pace').innerHTML = Object.entries(PACES).map(([id, p]) =>
    `<label class="chip pl-radio"><input type="radio" name="pace" value="${id}"${id === 'normal' ? ' checked' : ''}>${esc(p.label)}</label>`).join('');
  $('f-styles').innerHTML = styles.map(s =>
    `<label class="chip pl-check" title="${esc(s.description)}"><input type="checkbox" name="styles" value="${esc(s.id)}">${esc(s.name)}</label>`).join('');
  const seen = new Map();
  for (const p of sorted) seen.set(p.name, (seen.get(p.name) || 0) + 1);
  $('place-names').innerHTML = sorted.map(p => {
    const label = seen.get(p.name) > 1 ? `${p.name} (${p.province})` : p.name;
    nameToId.set(label.toLowerCase(), p.id);
    return `<option value="${esc(label)}"></option>`;
  }).join('');
  maxDriveOptions();
}

function maxDriveOptions() {
  const mode = MODES[val('mode')] || MODES.car, pace = PACES[val('pace')] || PACES.normal;
  const def = pace.drive * mode.limitFactor, cur = $('f-maxdrive').value;
  $('f-maxdrive').innerHTML = `<option value="">Pace default, ${fmtHours(def)}</option>` +
    [2, 3, 4, 5, 6, 7, 8, 9, 10].map(h => `<option value="${h}">${h} hours</option>`).join('');
  $('f-maxdrive').value = cur;
}

const val = name => (document.querySelector(`[name="${name}"]:checked`) || {}).value;
function readForm() {
  return {
    start: $('f-start').value, end: $('f-end').value || $('f-start').value,
    days: +$('f-days').value, date: $('f-date').value, mode: val('mode'), pace: val('pace'),
    styles: [...document.querySelectorAll('[name="styles"]:checked')].map(x => x.value),
    mustSee: state.must.slice(), avoid: state.avoid.slice(), maxDrive: +$('f-maxdrive').value || 0,
  };
}
function setForm(t) {
  if (byId.has(t.start)) $('f-start').value = t.start;
  $('f-end').value = t.end && t.end !== t.start && byId.has(t.end) ? t.end : '';
  $('f-days').value = String(t.days || 4);
  if (t.date) $('f-date').value = t.date;
  for (const el of document.querySelectorAll('[name="mode"]')) el.checked = el.value === (t.mode || 'car');
  for (const el of document.querySelectorAll('[name="pace"]')) el.checked = el.value === (t.pace || 'normal');
  for (const el of document.querySelectorAll('[name="styles"]')) el.checked = (t.styles || []).includes(el.value);
  state.must = (t.must || []).filter(id => byId.has(id));
  state.avoid = (t.avoid || []).filter(id => byId.has(id));
  maxDriveOptions();
  $('f-maxdrive').value = t.maxDrive ? String(t.maxDrive) : '';
  renderTags();
}

function findPlace(text) {
  const q = text.trim().toLowerCase();
  if (!q) return null;
  if (nameToId.has(q)) return nameToId.get(q);
  const hit = data.places.find(p => p.name.toLowerCase().includes(q));
  return hit ? hit.id : null;
}
function renderTags() {
  const tag = (list, kind) => list.map(id => {
    const p = byId.get(id);
    return `<li><span>${esc(p.name)}</span><button type="button" class="pl-x" data-${kind}="${esc(id)}" aria-label="Remove ${esc(p.name)}">&times;</button></li>`;
  }).join('');
  $('must-list').innerHTML = tag(state.must, 'unmust');
  $('avoid-list').innerHTML = tag(state.avoid, 'unavoid');
}
function addTo(kind) {
  const input = $(kind === 'must' ? 'f-must' : 'f-avoid');
  const id = findPlace(input.value);
  if (!id) { status(`No place called "${input.value}" on our map yet.`); return; }
  const [list, other] = kind === 'must' ? [state.must, state.avoid] : [state.avoid, state.must];
  if (!list.includes(id)) list.push(id);
  const i = other.indexOf(id);
  if (i >= 0) other.splice(i, 1);
  input.value = '';
  renderTags();
  changed();
}

// ---------------------------------------------------------------------------------------------- planning
let timer = 0;
function changed() { state.custom = null; clearTimeout(timer); timer = setTimeout(replan, 30); }

function replan() {
  const input = readForm();
  let plan;
  try {
    plan = state.custom ? planFromStops(input, data, state.custom.stops, state.custom.nights) : planTrip(input, data);
  } catch (err) {
    console.error(err);
    $('plan-sum').textContent = 'Something went wrong while planning. Please change a setting and try again.';
    return;
  }
  state.plan = plan;
  render(plan);
  if (storage) saveTrip(storage, plan.trip);
  try { history.replaceState(null, '', '#' + encodeTrip(plan.trip)); } catch { /* file:// or sandboxed */ }
}

// ---------------------------------------------------------------------------------------------- results
function dateOf(plan, n) {
  if (!plan.input.date) return '';
  const d = new Date(plan.input.date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n - 1);
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

function render(plan) {
  const { input } = plan;
  const km = plan.days.reduce((s, d) => s + d.km, 0), h = plan.days.reduce((s, d) => s + d.driveH + d.boatH, 0);
  const places = new Set(plan.days.flatMap(d => d.stops.map(p => p.id)).filter(id => id !== plan.start.id && id !== plan.end.id)).size;
  const back = plan.end.id === plan.start.id ? `back to ${plan.start.name}` : `ending in ${plan.end.name}`;
  $('plan-title').textContent = `${plan.days.length} ${plan.days.length === 1 ? 'day' : 'days'} from ${plan.start.name}`;
  $('plan-sum').innerHTML = `${esc(plan.mode.label)}, ${esc(plan.pace.label.toLowerCase())} pace, ${esc(back)}. ` +
    `${places} ${places === 1 ? 'place' : 'places'}, ${esc(aboutKm(km))} and ${esc(about(h))} of travel in total <span class="estimate">(estimates)</span>.`;
  status(`Plan updated: ${plan.days.length} days, ${places} places.`);
  $('fit-more').disabled = input.pace === 'packed';
  $('more-relaxed').disabled = input.pace === 'relaxed' && input.days >= 14;
  $('more-relaxed').textContent = input.pace === 'relaxed' ? 'Add a day' : 'More relaxed';
  $('share-box').hidden = true;

  // warnings
  const items = plan.warnings.map(w => {
    const src = w.source ? ` <a href="${esc(w.source)}" rel="noopener">Source</a>${w.checkedOn ? ` (checked ${esc(longDate(w.checkedOn))})` : ''}.` : '';
    return `<li class="notice${WARN_KINDS.has(w.kind) ? ' warn' : ''}">${esc(w.text)}${src}</li>`;
  });
  if (plan.accessUnknown.length) items.push(`<li class="notice">Access to ${plan.accessUnknown.length === 1 ? 'one place' : plan.accessUnknown.length + ' places'} in this plan is not yet checked. They are marked on the stop.</li>`);
  $('warnings').innerHTML = items.join('');
  $('warnings').hidden = !items.length;

  $('days').innerHTML = plan.days.map(d => dayHtml(plan, d)).join('');
  drawMap(plan);
  if (state.focus) {
    const f = state.focus; state.focus = null;
    const el = document.querySelector(`[data-act="${f.act}"][data-id="${CSS.escape(f.id)}"]`) || document.querySelector(`[data-id="${CSS.escape(f.id)}"]`) || $('days');
    el.focus();
  }
}

function placeLink(p) {
  if (!p || p.enroute || p.pier) return esc(p ? p.name : '');
  if (p.trail) return `<a href="offroad.html">${esc(p.name)}</a>`;
  return `<a href="index.html#${esc(p.id)}">${esc(p.name)}</a>`;
}
function spotText(spot, kind) {
  const what = kind === 'lunch' ? 'Lunch' : 'Rest break';
  if (spot.type === 'bus') return kind === 'lunch' ? 'Lunch stop (the bus company chooses where)' : 'Rest stop, about 15 min (the bus company chooses where)';
  if (spot.type === 'service') return `${what} at ${esc(spot.poi.name)}${spot.partner ? ' <span class="badge partner">Partner</span>' : ''}`;
  if (spot.type === 'place') return `${what} near ${placeLink(spot.place)}`;
  return kind === 'lunch' ? 'Lunch break: eat in the nearest town, or bring food' : 'Rest break, about 15 min';
}

function dayHtml(plan, d) {
  const nPlaces = new Set(d.stops.map(p => p.id)).size;
  const color = dayColor(d.n), date = dateOf(plan, d.n), last = d.n === plan.days.length;
  const title = d.free ? `Free day in ${esc(d.end.name)}` : `${esc(d.from.name)} to ${esc(d.end.name)}`;
  const li = [];
  const stopIndex = new Map(d.stops.map((p, i) => [p, i]));
  for (const e of d.events) {
    const t = `<time>${fmtClock(e.t)}</time>`;
    if (e.type === 'depart') li.push(`<li class="ev depart">${t}<span>${d.n === 1 ? 'Start in' : 'Leave'} ${placeLink(e.place)}</span></li>`);
    else if (e.type === 'travel') {
      const verb = e.kind === 'drive' ? (MOVE.drive[plan.input.mode] || 'Drive') : MOVE[e.kind];
      const to = e.toPlace && Math.abs(e.to.lat - e.toPlace.lat) < 1e-9 && Math.abs(e.to.lon - e.toPlace.lon) < 1e-9 ? ` to ${placeLink(e.toPlace)}` : '';
      li.push(`<li class="ev travel ${e.kind}">${t}<span>${verb}${to}, ${esc(aboutKm(e.km))}, ${esc(about(e.h))} <span class="estimate">estimate</span></span></li>`);
    } else if (e.type === 'board') li.push(`<li class="ev board">${t}<span>${e.what === 'boat' ? 'Boat from' : 'Bus from'} ${placeLink(e.at)}: allow ${esc(about(e.h))} to buy a ticket and board</span></li>`);
    else if (e.type === 'rest') li.push(`<li class="ev rest">${t}<span>${spotText(e.spot, 'rest')}</span></li>`);
    else if (e.type === 'lunch') li.push(`<li class="ev lunch">${t}<span>${spotText(e.spot, 'lunch')}, about 1 h</span></li>`);
    else if (e.type === 'photo') {
      const s = e.spot;
      li.push(`<li class="ev photo">${t}<span>Photo stop (optional): ${esc(s.title)}${s.place && s.place.name !== s.title ? ` near ${placeLink(s.place)}` : ''}${s.bestTime ? `. Best: ${esc(s.bestTime)}` : ''}</span></li>`);
    } else if (e.type === 'visit') li.push(visitHtml(plan, d, e, t, stopIndex));
    else if (e.type === 'arrive') {
      if (last) li.push(`<li class="ev arrive">${t}<span>Arrive in ${placeLink(e.place)}. End of the trip.</span></li>`);
      else {
        const stays = d.stays.slice(0, 3).map(s => `${esc(s.poi.name)}${s.partner ? ' <span class="badge partner">Partner</span>' : ''}`).join(', ');
        const where = e.place.enroute ? 'Night in a town on the way (not in our guide yet): find a guesthouse there' : `Night in ${placeLink(e.place)}`;
        li.push(`<li class="ev night">${t}<span>${where}${stays ? `. Places to stay: ${stays}` : ''}</span></li>`);
      }
    }
  }
  const travel = plan.input.mode === 'bicycle' ? 'bicycling' : 'driving';
  const links = googleMapsLinks(d.points.map(p => ({ lat: p.lat, lon: p.lon })), travel);
  const linkHtml = links.length === 0 ? '' : links.length === 1
    ? `<a class="btn-secondary" href="${esc(links[0].url)}" rel="noopener" target="_blank">Open day ${d.n} in Google Maps</a>`
    : links.map((l, i) => `<a class="btn-secondary" href="${esc(l.url)}" rel="noopener" target="_blank">Day ${d.n} in Google Maps, part ${i + 1}</a>`).join('');
  const totals = `${esc(aboutKm(d.km))}, ${esc(about(d.driveH + d.boatH))} of travel` +
    ` · ${nPlaces} ${nPlaces === 1 ? 'place' : 'places'} · ${d.rests} rest ${d.rests === 1 ? 'stop' : 'stops'} · ${d.photos} photo ${d.photos === 1 ? 'point' : 'points'} <span class="estimate">(estimates)</span>`;
  return `<article class="pl-day" style="--day:${color}" aria-labelledby="day-${d.n}">
    <div class="pl-dayhead"><h3 id="day-${d.n}" tabindex="-1"><span class="pl-daynum">Day ${d.n}</span>${date ? ` <span class="pl-date">${esc(date)}</span>` : ''}<span class="pl-route">${title}</span></h3>
    <p class="pl-totals">${d.km < 0.5 && !d.boatH ? `No travel · ${nPlaces} ${nPlaces === 1 ? 'place' : 'places'}` : totals}</p></div>
    <ol class="pl-tl">${li.join('')}</ol>
    ${linkHtml ? `<p class="pl-gm">${linkHtml}</p>` : ''}
  </article>`;
}

function visitHtml(plan, d, e, t, stopIndex) {
  const p = e.place;
  if (e.part === 2) return `<li class="ev visit">${t}<span>Back to ${placeLink(p)} after lunch, ${esc(about(e.h))}</span></li>`;
  let text;
  if (e.free) text = `Free day in ${placeLink(p)}: explore at your own pace`;
  else if (e.evening) text = `Evening in ${placeLink(p)}`;
  else if (e.stay) text = `Explore ${placeLink(p)}, ${esc(about(e.h))}`;
  else text = `Visit ${placeLink(p)}, ${esc(about(e.h))}${p.visit ? ` <span class="pl-suggest">(suggested: ${esc(p.visit)})</span>` : ''}`;
  const badges = [];
  if (p.advisory) badges.push('<span class="badge pl-adv">Travel warning</span>');
  if (!p.popular && !p.trail) badges.push('<span class="badge gem">Hidden gem</span>');
  if (e.shortened) badges.push('<span class="badge season">Shorter visit than suggested</span>');
  if (!p.trail && !((p.access && p.access.vehicles) || []).length) badges.push('<span class="badge unverified">Access not yet checked</span>');
  const spots = (e.spots || []).map(s => `<li>Photo spot: ${esc(s.title)}${s.bestTime ? `, best ${esc(s.bestTime)}` : ''}${s.tip ? `. ${esc(s.tip)}` : ''}</li>`).join('');
  const i = stopIndex.get(p);
  const name = esc(p.name);
  const ctrl = i == null ? '' : `<span class="pl-ctrl">
      <button type="button" data-act="up" data-day="${d.n - 1}" data-i="${i}" data-id="${esc(p.id)}" aria-label="Move ${name} earlier"${d.n === 1 && i === 0 ? ' disabled' : ''}>&uarr;</button>
      <button type="button" data-act="down" data-day="${d.n - 1}" data-i="${i}" data-id="${esc(p.id)}" aria-label="Move ${name} later"${d.n === plan.days.length && i === d.stops.length - 1 ? ' disabled' : ''}>&darr;</button>
      <button type="button" data-act="remove" data-day="${d.n - 1}" data-i="${i}" data-id="${esc(p.id)}" aria-label="Remove ${name}">&times;</button></span>`;
  return `<li class="ev visit${e.free ? ' free' : ''}">${t}<span>${text}${badges.length ? ' ' + badges.join(' ') : ''}${spots ? `<ul class="pl-spots">${spots}</ul>` : ''}</span>${ctrl}</li>`;
}

// ---------------------------------------------------------------------------------------------- editing
function edit(act, day, i, id) {
  const stops = state.plan.days.map(d => d.stops.map(p => p.id));
  const row = stops[day];
  if (act === 'remove') {
    row.splice(i, 1);
    if (!state.avoid.includes(id)) state.avoid.push(id);
    state.must = state.must.filter(x => x !== id);
    renderTags();
    state.focus = { id: `day-${day + 1}`, act: '' };
  } else if (act === 'up') {
    if (i > 0) [row[i - 1], row[i]] = [row[i], row[i - 1]];
    else if (day > 0) { row.splice(i, 1); stops[day - 1].push(id); }
    state.focus = { id, act };
  } else if (act === 'down') {
    if (i < row.length - 1) [row[i + 1], row[i]] = [row[i], row[i + 1]];
    else if (day < stops.length - 1) { row.splice(i, 1); stops[day + 1].unshift(id); }
    state.focus = { id, act };
  }
  state.custom = { stops, nights: [] };
  replan();
}

// ---------------------------------------------------------------------------------------------- map
async function initMap() {
  const box = $('trip-map');
  try { state.map = createDrawnMap(box, await loadGeo()); } catch { $('map-note').textContent = 'The map could not load. The day plans below have everything you need.'; }
  if (state.plan) drawMap(state.plan);
  const cfg = window.CONFIG || {};
  if (!cfg.googleMapsApiKey) return;
  try {
    const g = await createGoogleMap(box, cfg.googleMapsApiKey, cfg.googleMapId, async () => {
      state.map = createDrawnMap(box, await loadGeo()); if (state.plan) drawMap(state.plan);
    });
    state.map = g;
    if (state.plan) drawMap(state.plan);
  } catch {
    // Google Maps could not load (blocked, offline or the key is not allowed here): keep the drawn map.
  }
}
function drawMap(plan) {
  if (!state.map) return;
  state.map.show(plan.days.map(d => ({
    color: dayColor(d.n), label: `Day ${d.n}`,
    points: d.points.map((p, k) => ({ lat: p.lat, lon: p.lon, name: `Day ${d.n}: ${p.name}`, label: p.name,
      kind: k === 0 ? (d.n === 1 ? 'start' : 'night') : k === d.points.length - 1 ? (d.night ? 'night' : 'end') : 'stop' })),
  })));
}

// ---------------------------------------------------------------------------------------------- exports
function status(text) { $('plan-status').textContent = text; }
function longDate(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
async function share() {
  const url = shareUrl(location.href, state.plan.trip);
  $('share-url').value = url;
  $('share-box').hidden = false;
  try { await navigator.clipboard.writeText(url); status('Share link copied.'); $('share').textContent = 'Link copied'; setTimeout(() => { $('share').textContent = 'Copy share link'; }, 2500); }
  catch { $('share-url').focus(); $('share-url').select(); status('Copy the link from the box.'); }
}
function gpx() {
  const plan = state.plan;
  const text = toGpx(`Cambodia trip from ${plan.start.name}, ${plan.days.length} days`, plan.days.map(d => ({
    name: `Day ${d.n}: ${d.from.name} to ${d.end.name}`, points: d.points.map(p => ({ lat: p.lat, lon: p.lon, name: p.name })),
  })));
  const url = URL.createObjectURL(new Blob([text], { type: 'application/gpx+xml' }));
  const a = document.createElement('a');
  a.href = url; a.download = `cambodia-trip-${plan.start.id}-${plan.days.length}-days.gpx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  status('GPX file downloaded.');
}

// ---------------------------------------------------------------------------------------------- ready-made trips
function renderReady(trips) {
  const list = (trips || []).filter(t => byId.has(t.start) && t.title);
  $('ready').innerHTML = list.map(t => `<article class="card pl-trip"><div class="body">
      <h3>${esc(t.title)}</h3>
      <p class="pl-tripfacts">${t.days} ${t.days === 1 ? 'day' : 'days'} · ${esc((MODES[t.mode] || MODES.car).label)} · from ${esc(byId.get(t.start).name)}</p>
      <p>${esc(t.summary || '')}</p>
      <p><button type="button" class="btn-secondary" data-trip="${esc(t.id)}">Use this trip</button></p></div></article>`).join('');
  $('ready').closest('section').hidden = !list.length;
  $('ready').addEventListener('click', e => {
    const b = e.target.closest('[data-trip]');
    if (!b) return;
    const t = list.find(x => x.id === b.dataset.trip);
    setForm(t);
    state.custom = t.stops && t.stops.length ? { stops: t.stops, nights: t.nights || [] } : null;
    replan();
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('results').focus({ preventScroll: true });
  });
}

// ---------------------------------------------------------------------------------------------- start
async function init() {
  const [places, pois, trails, styles, trips] = await Promise.all([
    getJSON('places.json', []), getJSON('pois.json', []), getJSON('trails.json', []), getJSON('styles.json', []), getJSON('trips.json', []),
  ]);
  if (!places.length) { $('plan-sum').textContent = 'The places could not load. Please reload the page.'; return; }
  const today = new Date().toISOString().slice(0, 10);
  data = { places, pois, trails, today };
  byId = new Map(places.map(p => [p.id, p]));
  buildForm(styles);

  const loadTripObj = t => { setForm(t); state.custom = t.stops && t.stops.some(d => d.length) ? { stops: t.stops, nights: t.nights || [] } : null; };
  const fromLink = decodeTrip(location.hash), saved = storage && loadTrip(storage), added = storage ? takeMustSee(storage) : [];
  if (fromLink || saved) loadTripObj(fromLink || saved);
  const newMust = added.filter(id => byId.has(id) && !state.must.includes(id));
  if (newMust.length) {
    state.must.push(...newMust);
    state.avoid = state.avoid.filter(id => !newMust.includes(id));
    state.custom = null;
    renderTags();
    status(`Added to your trip: ${newMust.map(id => byId.get(id).name).join(', ')}.`);
  }
  replan();
  renderReady(trips);

  const form = $('trip-form');
  form.addEventListener('change', e => {
    if (e.target.id === 'f-must' || e.target.id === 'f-avoid') return;
    if (e.target.name === 'mode' || e.target.name === 'pace') maxDriveOptions();
    changed();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    replan();
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('results').focus({ preventScroll: true });
  });
  $('add-must').addEventListener('click', () => addTo('must'));
  $('add-avoid').addEventListener('click', () => addTo('avoid'));
  for (const [input, kind] of [['f-must', 'must'], ['f-avoid', 'avoid']]) {
    $(input).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addTo(kind); } });
  }
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-unmust],[data-unavoid]');
    if (!b) return;
    if (b.dataset.unmust) state.must = state.must.filter(x => x !== b.dataset.unmust);
    else state.avoid = state.avoid.filter(x => x !== b.dataset.unavoid);
    renderTags();
    changed();
    $(b.dataset.unmust ? 'f-must' : 'f-avoid').focus();
  });
  $('days').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (b && !b.disabled) edit(b.dataset.act, +b.dataset.day, +b.dataset.i, b.dataset.id);
  });
  $('more-relaxed').addEventListener('click', () => {
    const order = Object.keys(PACES), i = order.indexOf(val('pace'));
    if (i > 0) document.querySelector(`[name="pace"][value="${order[i - 1]}"]`).checked = true;
    else $('f-days').value = String(Math.min(14, +$('f-days').value + 1));
    maxDriveOptions(); changed();
  });
  $('fit-more').addEventListener('click', () => {
    const order = Object.keys(PACES), i = order.indexOf(val('pace'));
    if (i < order.length - 1) document.querySelector(`[name="pace"][value="${order[i + 1]}"]`).checked = true;
    maxDriveOptions(); changed();
  });
  $('share').addEventListener('click', share);
  $('gpx').addEventListener('click', gpx);
  $('print').addEventListener('click', () => window.print());
  window.addEventListener('hashchange', () => {
    const t = decodeTrip(location.hash);
    if (t && JSON.stringify(t) !== JSON.stringify(state.plan && state.plan.trip)) { loadTripObj(t); replan(); }
  });
  initMap();
}

init();
