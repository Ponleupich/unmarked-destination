// Explore page (index.html): starts the map, filters, search, list and place panel.
// Data comes from data/places.js and data/pois.js (window.CATS, STYLES, PLACES, POIS), loaded before this module.
import { $, km, store } from './util.js';
import { createState, tidyCats, matches, clearFilters, saveCats } from './state.js';
import { loadGeo, createDrawnMap } from './drawn.js';
import { loadGoogle, createGoogleMap } from './gmap.js';
import { initFilters } from './filters.js';
import { initList } from './list.js';
import { initPanel, NEARBY_KM } from './panel.js';
import { renderRoute, renderRain } from './home.js';
import { initSearch } from './search.js';
import { typeLabel } from './icons.js';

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
const pinItems = () => PLACES.map(p => ({ id: p.id, name: p.name, lat: p.lat, lon: p.lon, color: catOf[p.category]?.color || '#666', mark: null }));
const mapEvents = { onSelect: id => select(id, { fly: true }), onSelectService: id => selectService(id) };
const sheetCover = () => 0;          // how much of the map the phone sheet covers (step 7)

function syncMap() {
  if (!mapApi) return;
  mapApi.setPins(pinItems());
  mapApi.setVisible(new Set(visible.map(p => p.id)));
  mapApi.highlight(current || currentSvc);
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
    const geo = await loadGeo();
    mapApi = createDrawnMap(canvas, { geo, label: 'Map of Cambodia with pins for places to visit', ...mapEvents });
    syncMap();
  } catch (e) {
    note.textContent = 'The map could not load. The list of places still works.'; note.hidden = false;
  }
}

async function useGoogle(key) {
  mapKind = 'google-loading';
  try {
    await loadGoogle(key, { onAuthFail: () => useDrawn('Google Maps did not accept the API key, so the drawn map is shown instead. Check the key and its allowed websites in assets/js/config.js.') });
    if (mapKind !== 'google-loading') return;
    const api = await createGoogleMap(canvas, { mapId: window.CONFIG?.googleMapId || 'DEMO_MAP_ID', ...mapEvents });
    if (mapKind !== 'google-loading') { api.destroy(); return; }
    mapKind = 'google'; mapApi = api;
    mapBox.classList.add('google');
    syncMap();
  } catch (e) {
    useDrawn('Google Maps could not load here, so the drawn map is shown instead.');
  }
}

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
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}

function selectService(id, { focus = false } = {}) {
  const s = svcById.get(id); if (!s) return;
  const near = PLACES.map(p => [p, km(p.lat, p.lon, s.lat, s.lon)]).sort((a, b) => a[1] - b[1])[0];
  currentSvc = id; current = null;
  showPanel();
  panel.service(s, { near: near && near[1] <= NEARBY_KM ? near[0].name : null });
  mapApi?.highlight(id);
  mapApi?.zoomTo(s, 12);
  if (focus) panel.focusTitle();
}

function closePanel(restoreFocus) {
  const was = current;
  panel.hide();
  current = null; currentSvc = null;
  listView.hidden = false;
  scroller.scrollTop = listScroll;
  mapApi?.highlight(null);
  list.mark(null);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (restoreFocus) (document.querySelector(`#list button[data-id="${CSS.escape(was || '')}"]`) || qEl).focus();
}
function shift(d) {
  const l = visible.length ? visible : PLACES;
  let i = l.findIndex(p => p.id === current);
  i = (i + d + l.length) % l.length;
  select(l[i].id, { fly: true });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (current || currentSvc)) closePanel(true); });

function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (byId.has(id)) { scrollTo({ top: 0 }); select(id, { fly: true }); }
}
window.addEventListener('hashchange', fromHash);

renderRoute($('#steps'), new Set(byId.keys()));
renderRain($('#bars'));
render();
fromHash();

const KEY = window.CONFIG?.googleMapsApiKey;
if (KEY) useGoogle(KEY);
else { console.info('Add a Google Maps API key in assets/js/config.js to show Google Maps.'); useDrawn(); }
