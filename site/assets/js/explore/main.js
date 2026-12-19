// Explore page (index.html): starts the map, filters, list and place card.
// Data comes from data/places.js and data/pois.js (window.CATS, STYLES, PLACES, POIS), loaded before this module.
import { $ } from './util.js';
import { createState, tidyCats, matches, clearFilters, saveCats } from './state.js';
import { loadGeo, createDrawnMap } from './drawn.js';
import { loadGoogle, createGoogleMap } from './gmap.js';
import { initFilters } from './filters.js';
import { initList } from './list.js';
import { initCard } from './card.js';
import { renderRoute, renderRain } from './home.js';
import { initSearch } from './search.js';
import { typeLabel } from './icons.js';

const CATS = window.CATS || [], STYLES = window.STYLES || [], PLACES = window.PLACES || [], POIS = window.POIS || [];
const catOf = Object.fromEntries(CATS.map(c => [c.id, c]));
const byId = new Map(PLACES.map(p => [p.id, p]));
const state = createState();
tidyCats(state, CATS);

let visible = PLACES, current = null, mapApi = null, mapKind = null;
const mapBox = $('#map'), canvas = $('#canvas'), note = $('#gnote'), qEl = $('#q');
const phone = () => innerWidth < 560;

// ---- map: Google when the key works, otherwise the drawn map
const pinItems = () => PLACES.map(p => ({ id: p.id, name: p.name, lat: p.lat, lon: p.lon, color: catOf[p.category]?.color || '#666', mark: null }));
const mapEvents = { onSelect: id => select(id, true) };

function syncMap() {
  if (!mapApi) return;
  mapApi.setPins(pinItems());
  mapApi.setVisible(new Set(visible.map(p => p.id)));
  mapApi.highlight(current);
  if (current) mapApi.focus(byId.get(current), { bottom: phone() ? 0.36 : 0 });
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

// ---- filters, list and card
const list = initList({ catOf, onPick: id => { select(id, true); if (innerWidth <= 900) mapBox.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, onClear: clearAll });
const filters = initFilters({ state, CATS, STYLES, PLACES, onChange: render });
const card = initCard({ catOf, onClose: closeCard, onPrev: () => shift(-1), onNext: () => shift(1) });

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
  onPlace: id => select(id, true),
  onProvince: name => { state.prov = name; render(); mapApi?.fitPoints(visible); },
  onService: id => selectService(id)
});
function selectService(id) { /* the services panel arrives in step 5 */ }

function select(id, fly) {
  const p = byId.get(id); if (!p) return;
  current = id;
  mapApi?.highlight(id);
  card.open(p);
  list.mark(id);
  if (fly) mapApi?.focus(p, { bottom: phone() ? 0.36 : 0 });
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}
function closeCard() {
  card.close(); current = null;
  mapApi?.highlight(null);
  list.mark(null);
  history.replaceState(null, '', location.pathname + location.search);
}
function shift(d) {
  const l = visible.length ? visible : PLACES;
  let i = l.findIndex(p => p.id === current);
  i = (i + d + l.length) % l.length;
  select(l[i].id, true);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) closeCard(); });

function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (byId.has(id)) { $('#top').scrollIntoView(); select(id, true); }
}
window.addEventListener('hashchange', fromHash);

renderRoute($('#steps'), new Set(byId.keys()));
renderRain($('#bars'));
render();
fromHash();

const KEY = window.CONFIG?.googleMapsApiKey;
if (KEY) useGoogle(KEY);
else { console.info('Add a Google Maps API key in assets/js/config.js to show Google Maps.'); useDrawn(); }
