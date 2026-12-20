// Explore page (index.html): starts the map, filters, search, list and place panel.
// Data comes from data/places.js and data/pois.js (window.CATS, STYLES, PLACES, POIS), loaded before this module.
import { $, km, store } from './util.js';
import { createState, tidyCats, matches, clearFilters, saveCats, toHash, fromHash } from './state.js';
import { initFilters, PROVINCES } from './filters.js';
import { initList } from './list.js';
import { initPanel, NEARBY_KM } from './panel.js';
import { renderRoute, renderRain } from './home.js';
import { initSearch } from './search.js';
import { typeLabel, typeIcon } from './icons.js';
import { initSheet } from './sheet.js';

const CATS = window.CATS || [], STYLES = window.STYLES || [], PLACES = window.PLACES || [], POIS = window.POIS || [];
const catOf = Object.fromEntries(CATS.map(c => [c.id, c]));
const byId = new Map(PLACES.map(p => [p.id, p]));
const svcById = new Map(POIS.map(s => [s.id, s]));
const state = createState();
tidyCats(state, CATS);

let visible = PLACES, current = null, currentSvc = null, mapApi = null, mapKind = null, listScroll = 0;
const mapBox = $('#map'), canvas = $('#canvas'), note = $('#gnote'), qEl = $('#q');
const listView = $('#listview'), scroller = $('#pscroll');

// ---- "Add to trip" (contract in AGENTS.md): add the id to localStorage['ud.mustSee'], then open plan.html
const mustSee = () => { const l = store.get('ud.mustSee'); return Array.isArray(l) ? l.filter(x => typeof x === 'string') : []; };
function addToTrip(id) {
  const l = mustSee();
  if (!l.includes(id)) { l.push(id); store.set('ud.mustSee', l); }
  location.href = 'plan.html';
}

// ---- map: Google when the key works, otherwise the drawn map
const pinItems = () => PLACES.map(p => ({
  id: p.id, name: p.name, lat: p.lat, lon: p.lon, color: catOf[p.category]?.color || '#666',
  gem: !p.popular, warn: !!p.advisory,
  label: p.name + (p.advisory ? ', travel warning' : '') + (p.popular ? '' : ', hidden gem')
}));
const mapEvents = { onSelect: id => select(id, { fly: true }), onSelectService: id => selectService(id), onView: () => updateSvcHint() };
// ---- phones: the panel is a bottom sheet over the map
const header = document.querySelector('body > header');
const setHead = () => document.documentElement.style.setProperty('--head', header.offsetHeight + 'px');
new ResizeObserver(setHead).observe(header); setHead();
const sheet = initSheet({ panel: $('#panel'), explore: $('#explore'), grab: $('#grab') });
const sheetCover = () => sheet.cover();
const openSheet = () => { if (sheet.isSheet() && sheet.get() === 'peek') sheet.set('half'); };
const SERVICE_ZOOM = 11;             // services show from this Google zoom level
const today = new Date().toISOString().slice(0, 10);
const isPartner = s => !!s.partner && (!s.partner.until || s.partner.until >= today) && (!s.partner.since || s.partner.since <= today);
const svcItems = () => POIS.map(s => ({ id: s.id, name: s.name, lat: s.lat, lon: s.lon, icon: typeIcon(s.type), partner: isPartner(s),
  label: `${s.name}, ${typeLabel(s.type)}${isPartner(s) ? ', partner' : ''}` }));

function syncMap() {
  if (!mapApi) return;
  mapApi.setPins(pinItems());
  mapApi.setVisible(new Set(visible.map(p => p.id)));
  mapApi.setServices(state.svc ? svcItems() : null);
  mapApi.highlight(current || currentSvc);
  updateSvcHint();
  const p = byId.get(current) || svcById.get(currentSvc);
  if (p) mapApi.focus(p, { bottom: sheetCover() });
}

async function useDrawn(msg) {
  if (mapKind === 'drawn') return;
  mapKind = 'drawn';
  mapApi?.destroy(); mapApi = null;
  mapBox.classList.remove('google');
  if (msg) { note.textContent = msg; note.hidden = false; }
  try {
    const { loadGeo, createDrawnMap } = await import('./drawn.js');     // loaded only when needed
    const geo = await loadGeo();
    mapApi = createDrawnMap(canvas, { geo, label: 'Map of Cambodia with pins for places to visit', serviceZoom: SERVICE_ZOOM, ...mapEvents });
    syncMap();
  } catch (e) {
    note.textContent = 'The map could not load. The list of places still works.'; note.hidden = false;
  }
}

async function useGoogle(key) {
  mapKind = 'google-loading';
  try {
    const { loadGoogle, createGoogleMap } = await import('./gmap.js');  // loaded only when needed
    await loadGoogle(key, { onAuthFail: () => {
      // For the owner: the allowed websites are set on the key in Google Cloud, not in config.js.
      console.warn(`Google Maps refused the key at ${location.origin}. If Google's error above says RefererNotAllowedMapError, add this address to the key's website list in Google Cloud (HANDOVER.md, section 7, step 3).`);
      useDrawn('Google Maps did not accept the API key, so the drawn map is shown instead.');
    } });
    if (mapKind !== 'google-loading') return;
    const api = await createGoogleMap(canvas, { mapId: window.CONFIG?.googleMapId || 'DEMO_MAP_ID', serviceZoom: SERVICE_ZOOM, ...mapEvents });
    if (mapKind !== 'google-loading') { api.destroy(); return; }
    mapKind = 'google'; mapApi = api;
    mapBox.classList.add('google');
    syncMap();
  } catch (e) {
    useDrawn('Google Maps could not load here, so the drawn map is shown instead.');
  }
}

// ---- services layer (cafés, stays, rentals, fuel...): off by default, shown when zoomed in
const svcBtn = $('#svcbtn'), svcHint = $('#svchint');
svcBtn.hidden = !POIS.length;
function setSvc(on) {
  state.svc = on;
  svcBtn.setAttribute('aria-pressed', on);
  mapApi?.setServices(on ? svcItems() : null);
  updateSvcHint();
  writeHash();
}
function updateSvcHint() {
  svcHint.hidden = !(state.svc && mapApi && mapApi.zoom() < SERVICE_ZOOM - 0.01);
}
svcBtn.addEventListener('click', () => setSvc(!state.svc));
svcHint.addEventListener('click', () => mapApi?.zoomIn(SERVICE_ZOOM));

// ---- filters, search and list
const list = initList({ catOf, onPick: id => select(id, { fly: true, focus: true }), onClear: clearAll });
const filters = initFilters({ state, CATS, STYLES, PLACES, onChange: render });

function render() {
  state.q = qEl.value.trim();
  visible = PLACES.filter(p => matches(p, state));
  const n = visible.length;
  $('#count').innerHTML = `<b>${n}</b> ${n === 1 ? 'place' : 'places'}` + (n < PLACES.length ? ` of ${PLACES.length}` : '');
  filters.setCount(n);
  filters.sync();
  list.render(visible, current, state);
  mapApi?.setVisible(new Set(visible.map(p => p.id)));
  writeHash();
}
function clearAll() { clearFilters(state); saveCats(state); qEl.value = ''; render(); }

initSearch({
  input: qEl, PLACES, POIS, typeLabel,
  onInput: render,
  onPlace: id => select(id, { fly: true, focus: true }),
  onProvince: name => { state.prov = name; render(); mapApi?.fitPoints(visible); },
  onService: id => selectService(id, { focus: true })
});

// ---- the place panel
const panel = initPanel({
  box: $('#place'), catOf,
  onBack: () => closePanel(true),
  onPrev: () => shift(-1),
  onNext: () => shift(1),
  onAddTrip: addToTrip,
  onService: id => selectService(id, { focus: true })
});

function nearbyServices(p) {
  return POIS.filter(s => s.id !== p.id).map(s => ({ s, d: km(p.lat, p.lon, s.lat, s.lon) }))
    .filter(x => x.d <= NEARBY_KM).sort((a, b) => a.d - b.d).slice(0, 8);
}
function showPanel() {
  openSheet();
  if (!listView.hidden) listScroll = scroller.scrollTop;
  listView.hidden = true;
  scroller.scrollTop = 0;
}

function select(id, { fly = false, focus = false } = {}) {
  const p = byId.get(id); if (!p) return;
  current = id; currentSvc = null;
  showPanel();
  panel.place(p, { nearby: nearbyServices(p), inTrip: mustSee().includes(id) });
  mapApi?.highlight(id);
  list.mark(id);
  if (fly) mapApi?.focus(p, { bottom: sheetCover() });
  if (focus) panel.focusTitle();
  writeHash();
}

function selectService(id, { focus = false } = {}) {
  const s = svcById.get(id); if (!s) return;
  const near = PLACES.map(p => [p, km(p.lat, p.lon, s.lat, s.lon)]).sort((a, b) => a[1] - b[1])[0];
  currentSvc = id; current = null;
  if (!state.svc) setSvc(true);
  showPanel();
  panel.service(s, { near: near && near[1] <= NEARBY_KM ? near[0].name : null });
  mapApi?.highlight(id);
  mapApi?.zoomTo(s, 12);
  if (focus) panel.focusTitle();
  writeHash();
}

function closePanel(restoreFocus) {
  const was = current;
  panel.hide();
  current = null; currentSvc = null;
  listView.hidden = false;
  scroller.scrollTop = listScroll;
  mapApi?.highlight(null);
  list.mark(null);
  writeHash();
  if (restoreFocus) (document.querySelector(`#list button[data-id="${CSS.escape(was || '')}"]`) || qEl).focus();
}
function shift(d) {
  const l = visible.length ? visible : PLACES;
  let i = l.findIndex(p => p.id === current);
  i = (i + d + l.length) % l.length;
  select(l[i].id, { fly: true });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (current || currentSvc)) closePanel(true); });

// ---- the address remembers the open place and the filters (see toHash in state.js)
let hashReady = false;               // do not overwrite the address before it has been read
function writeHash() {
  if (!hashReady) return;
  const h = toHash(state, { place: current, service: currentSvc });
  const url = location.pathname + location.search + (h ? '#' + h : '');
  if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
}
function applyHash() {
  const r = fromHash(location.hash, { CATS, STYLES, PROVINCES, placeIds: byId, serviceIds: svcById });
  if (r.filters) {
    clearFilters(state);
    Object.assign(state, r.filters);
    qEl.value = state.q;
    filters.expand();
    render();
  }
  if (r.services !== null && r.services !== state.svc) setSvc(r.services);
  if (r.place || r.service) scrollTo({ top: 0 });
  if (r.place) select(r.place, { fly: true });
  else if (r.service) selectService(r.service);
  else if (r.filters) writeHash();
}
window.addEventListener('hashchange', applyHash);

renderRoute($('#steps'), new Set(byId.keys()));
renderRain($('#bars'));
render();
applyHash();
hashReady = true;
writeHash();

const KEY = window.CONFIG?.googleMapsApiKey;
if (KEY) useGoogle(KEY);
else { console.info('Add a Google Maps API key in assets/js/config.js to show Google Maps.'); useDrawn(); }
