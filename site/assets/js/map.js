// Map page (index.html): Google Maps with the drawn SVG map as fallback, filters, list, place card, route.
// Reads window.CONFIG (assets/js/config.js), window.KH_GEO (data/geo.js) and window.CATS/PLACES/POPULAR (data/places.js).
{
const G = window.GEO, CATS = window.CATS, PLACES = window.PLACES;
const NS = 'http://www.w3.org/2000/svg';
const catOf = Object.fromEntries(CATS.map(c => [c.id, c]));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const proj = (lat, lon) => [(lon - G.L0) * G.K * G.S, (G.A1 - lat) * G.S];

const EN = {'Rôtânôkiri':'Ratanakiri','Môndól Kiri':'Mondulkiri','Krâchéh':'Kratie','Kâmpóng Cham':'Kampong Cham','Svay Rieng':'Svay Rieng','Prey Vêng':'Prey Veng','Kândal':'Kandal','Takêv':'Takeo','Kâmpôt':'Kampot','Otdar Mean Chey':'Oddar Meanchey','Preah Vihéar':'Preah Vihear','Siemréab':'Siem Reap','Bântéay Méanchey':'Banteay Meanchey','Kaôh Kong':'Koh Kong','Pouthisat':'Pursat','Batdâmbâng':'Battambang','Krong Pailin':'Pailin','Stœng Trêng':'Stung Treng','Krong Preah Sihanouk':'Preah Sihanouk','Kep':'Kep','Kâmpóng Chhnang':'Kampong Chhnang','Kâmpóng Thum':'Kampong Thom','Kâmpóng Spœ':'Kampong Speu','Phnom Penh':'Phnom Penh'};

// --- base map
const base = document.getElementById('base');
base.innerHTML =
  `<path class="nb" d="${G.neighbors}"/>` +
  G.provinces.map(p => `<path class="prov" data-n="${esc(EN[p.n] || p.n)}" d="${p.d}"/>`).join('') +
  `<path class="lake" d="${G.lakes}"/><path class="river" d="${G.rivers}"/><path class="border" d="${G.country}"/>`;

const L = [
  ['Thailand', 14.75, 102.15, 'sea', 18], ['Laos', 14.85, 106.2, 'sea', 18], ['Vietnam', 12.2, 107.75, 'sea', 18],
  ['Gulf of Thailand', 10.05, 102.75, 'sea', 18], ['Tonle Sap', 12.95, 104.05, 'water', 13], ['Mekong', 13.05, 105.88, 'water', 13],
  ['Phnom Penh', 11.53, 104.98, 'town', 14], ['Siem Reap', 13.30, 103.80, 'town', 13], ['Battambang', 13.02, 103.02, 'town', 13], ['Kratie', 12.45, 106.06, 'town', 12]

];
document.getElementById('labels').innerHTML = L.map(([t, la, lo, k, s]) => {
  const [x, y] = proj(la, lo);
  return `<text class="lbl ${k}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" data-fs="${s}">${esc(t)}</text>`;
}).join('');

// --- pins
const pinG = document.getElementById('pins');
const pinPath = 'M0 0C-2-7-9-11-9-18a9 9 0 0 1 18 0c0 7-7 11-9 18z';
pinG.innerHTML = PLACES.map(p => {
  const [x, y] = proj(p.lat, p.lon);
  p.x = x; p.y = y;
  return `<g class="pin" data-id="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}" style="--c:${catOf[p.cat].color}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><g class="s"><path class="head" d="${pinPath}"/><circle class="core" cy="-18" r="3.4"/></g></g>`;
}).join('');
const pinEls = Object.fromEntries([...pinG.children].map(el => [el.dataset.id, el]));
// draw southern pins on top
[...pinG.children].sort((a, b) => PLACES.find(p=>p.id===a.dataset.id).y - PLACES.find(p=>p.id===b.dataset.id).y).forEach(el => pinG.appendChild(el));

// --- view box pan & zoom
const svg = document.getElementById('svg'), mapEl = document.getElementById('map');
const full = { x: -10, y: -10, w: G.W + 20, h: G.H + 20 };
let vb = { ...full };
function fitFull() {
  const r = mapEl.getBoundingClientRect(), ar = r.width / r.height;
  // fit Cambodia's own bounds with a margin
  const cx = 508, cy = 415, cw = 860, ch = 720;
  let w = cw, h = cw / ar; if (h < ch) { h = ch; w = ch * ar; }
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
function apply() {
  svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const r = mapEl.getBoundingClientRect();
  const k = vb.w / (r.width || 1); // svg units per css px
  const s = Math.min(1.25, k * 1.25);
  for (const el of pinG.children) el.firstChild.setAttribute('transform', `scale(${s})`);
  for (const t of document.querySelectorAll('#labels text')) {
    t.style.fontSize = (t.dataset.fs * k) + 'px';
    t.style.strokeWidth = (3 * k) + 'px';
  }
}
function zoomAt(f, px, py) {
  const r = mapEl.getBoundingClientRect();
  const minW = 60, maxW = fitFull().w * 1.6;
  let nw = Math.max(minW, Math.min(maxW, vb.w * f));
  f = nw / vb.w;
  const ux = vb.x + (px / r.width) * vb.w, uy = vb.y + (py / r.height) * vb.h;
  vb = { x: ux - (ux - vb.x) * f, y: uy - (uy - vb.y) * f, w: vb.w * f, h: vb.h * f };
  apply();
}
let anim;
function flyTo(target) {
  cancelAnimationFrame(anim);
  const from = { ...vb }, t0 = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = reduce ? 1 : 600;
  const step = now => {
    let t = Math.min(1, (now - t0) / D); t = 1 - (1 - t) ** 3;
    vb = { x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t, w: from.w + (target.w - from.w) * t, h: from.h + (target.h - from.h) * t };
    apply(); if (t < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function focusPlace(p) {
  if (gm) { gm.panTo({ lat: p.lat, lng: p.lon }); if (gm.getZoom() < 11) gm.setZoom(11); return; }
  const r = mapEl.getBoundingClientRect(), ar = r.width / r.height;
  const w = Math.min(vb.w, 260), h = w / ar;
  // keep the pin above the info card on small screens
  const yOff = r.width < 560 ? h * 0.18 : 0;
  flyTo({ x: p.x - w / 2, y: p.y - h / 2 + yOff, w, h });
}

let gm = null, gmMarkers = {};
mapEl.addEventListener('wheel', e => {
  if (gm) return;
  e.preventDefault();
  const r = mapEl.getBoundingClientRect();
  zoomAt(Math.exp(e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

const pts = new Map(); let moved = 0, lastPinch = 0;
mapEl.addEventListener('pointerdown', e => {
  if (gm || e.target.closest('.tools,.card')) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
  mapEl.setPointerCapture(e.pointerId); mapEl.classList.add('drag');
});
mapEl.addEventListener('pointermove', e => {
  if (gm) return;
  if (!pts.has(e.pointerId)) { hoverTip(e); return; }
  const prev = pts.get(e.pointerId), r = mapEl.getBoundingClientRect();
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 1) {
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    moved += Math.abs(dx) + Math.abs(dy);
    vb.x -= dx * vb.w / r.width; vb.y -= dy * vb.h / r.height; apply();
  } else if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (lastPinch) zoomAt(lastPinch / d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    lastPinch = d; moved = 99;
  }
});
const up = e => { pts.delete(e.pointerId); lastPinch = 0; if (!pts.size) mapEl.classList.remove('drag'); };
mapEl.addEventListener('pointerup', e => {
  const wasTap = moved < 6 && pts.size === 1;
  up(e);
  if (wasTap) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pin');
    if (el) select(el.dataset.id, true);
  }
});
mapEl.addEventListener('pointercancel', up);

const tip = document.getElementById('tip');
function hoverTip(e) {
  const el = e.target.closest('.pin, .prov');
  if (!el) { tip.style.opacity = 0; return; }
  const r = mapEl.getBoundingClientRect();
  tip.textContent = el.classList.contains('pin') ? PLACES.find(p => p.id === el.dataset.id).name : el.dataset.n + ' province';
  tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.opacity = 1;
}
mapEl.addEventListener('pointerleave', () => tip.style.opacity = 0);
pinG.addEventListener('keydown', e => {
  const el = e.target.closest('.pin');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(el.dataset.id, true); }
});

const center = () => { const r = mapEl.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
document.getElementById('zin').onclick = () => zoomAt(0.6, ...center());
document.getElementById('zout').onclick = () => zoomAt(1 / 0.6, ...center());
document.getElementById('zreset').onclick = () => gm ? gm.fitBounds(KH_BOUNDS) : flyTo(fitFull());
const KH_BOUNDS = { south: 10.35, west: 102.3, north: 14.72, east: 107.65 };

// --- filters and list
const on = new Set(CATS.map(c => c.id));
let mode = 'all';
const segEl = document.getElementById('seg');
segEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  mode = b.dataset.v;
  for (const x of segEl.children) x.setAttribute('aria-pressed', x === b);
  render();
});
const qEl = document.getElementById('q'), listEl = document.getElementById('list'), chipsEl = document.getElementById('chips');
try { const s = JSON.parse(localStorage.getItem('kh-cats')); if (Array.isArray(s) && s.length) { on.clear(); s.forEach(c => catOf[c] && on.add(c)); } } catch (e) {}
let current = null, visible = PLACES;

function renderChips() {
  chipsEl.innerHTML = CATS.map(c => `<button class="chip" data-c="${c.id}" aria-pressed="${on.has(c.id)}" style="--c:${c.color}"><i></i>${esc(c.name)} <b>${PLACES.filter(p => p.cat === c.id).length}</b></button>`).join('');
}
function render() {
  const q = qEl.value.trim().toLowerCase();
  visible = PLACES.filter(p => on.has(p.cat) && (mode === 'all' || (mode === 'gem') === p.gem) && (!q || (p.name + ' ' + p.prov + ' ' + p.desc).toLowerCase().includes(q)));
  const ids = new Set(visible.map(p => p.id));
  for (const id in pinEls) pinEls[id].classList.toggle('off', !ids.has(id));
  for (const id in gmMarkers) gmMarkers[id].map = ids.has(id) ? gm : null;
  document.getElementById('n').textContent = visible.length;
  listEl.innerHTML = visible.length ? visible.map(p => `<li><button data-id="${p.id}" aria-current="${p.id === current}" style="--c:${catOf[p.cat].color}"><i></i><div><strong>${esc(p.name)}</strong><span>${esc(p.prov)}${p.gem ? '<b class="gemtag">Hidden gem</b>' : ''}</span></div><em>${esc(p.time)}</em></button></li>`).join('')
    : `<li class="empty">No places match “${esc(qEl.value)}”. Try a province name such as Kampot, or turn more categories on.</li>`;
}
chipsEl.addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const c = b.dataset.c;
  if (on.has(c) && on.size === 1) CATS.forEach(x => on.add(x.id)); else on.has(c) ? on.delete(c) : on.add(c);
  try { localStorage.setItem('kh-cats', JSON.stringify([...on])); } catch (e) {}
  renderChips(); render();
});
qEl.addEventListener('input', render);
listEl.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) { select(b.dataset.id, true); if (innerWidth <= 900) mapEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });

// --- detail card
const card = document.getElementById('card');
function select(id, fly) {
  const p = PLACES.find(x => x.id === id); if (!p) return;
  current = id;
  for (const k in pinEls) pinEls[k].classList.toggle('on', k === id);
  highlightMarker(id);
  pinG.appendChild(pinEls[id]);
  const c = catOf[p.cat];
  card.style.setProperty('--c', c.color);
  document.getElementById('cMeta').textContent = c.name + (p.gem ? ', hidden gem' : '');
  document.getElementById('cName').textContent = p.name;
  document.getElementById('cDesc').textContent = p.desc;
  const warn = document.getElementById('cWarn');
  warn.hidden = !p.advisory;
  warn.textContent = p.advisory ? 'Travel warning: ' + p.advisory.text + ' (checked ' + new Date(p.advisory.checkedOn + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) + ')' : '';
  document.getElementById('cProv').textContent = p.prov;
  document.getElementById('cTime').textContent = p.time;
  document.getElementById('cLink').href = 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lon;
  card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  for (const b of listEl.querySelectorAll('button[data-id]')) b.setAttribute('aria-current', b.dataset.id === id);
  if (fly) focusPlace(p);
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}
function closeCard() {
  card.classList.remove('show'); current = null;
  for (const k in pinEls) pinEls[k].classList.remove('on');
  highlightMarker(null);
  for (const b of listEl.querySelectorAll('button[aria-current=true]')) b.setAttribute('aria-current', false);
  history.replaceState(null, '', location.pathname + location.search);
}
document.getElementById('close').onclick = closeCard;
const shift = d => { const list = visible.length ? visible : PLACES; let i = list.findIndex(p => p.id === current); i = (i + d + list.length) % list.length; select(list[i].id, true); };
document.getElementById('prev').onclick = () => shift(-1);
document.getElementById('next').onclick = () => shift(1);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) closeCard(); });

// --- route
const ROUTE = [
  ['Siem Reap & Angkor', 'Days 1–4', 'Sunrise at Angkor Wat, the faces of the Bayon, Ta Prohm, then Banteay Srei and Phnom Kulen.', 'angkor-wat'],
  ['Battambang', 'Days 5–6', 'Boat or bus across the countryside, ride the bamboo train and watch the bats leave Phnom Sampov.', 'battambang'],
  ['Phnom Penh', 'Days 7–9', 'The Royal Palace, the National Museum, Tuol Sleng and Choeung Ek, and the riverside markets.', 'phnom-penh'],
  ['Kampot & Kep', 'Days 10–11', 'Pepper farms, Bokor mountain and crab with green pepper at the Kep market.', 'kampot'],
  ['Koh Rong Sanloem', 'Days 12–14', 'A ferry from Sihanoukville to soft sand and warm water before you fly home.', 'koh-rong-sanloem']
];
document.getElementById('steps').innerHTML = ROUTE.map(([t, d, p, id]) => `<li><div class="d">${d}</div><h3>${t}</h3><p>${p}</p><p><a href="#${id}">See it on the map</a></p></li>`).join('');

// --- rainfall
const RAIN = [12, 7, 40, 77, 134, 155, 171, 160, 224, 257, 127, 45];
const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DRY = new Set([0, 1, 2, 3, 10, 11]);
document.getElementById('bars').innerHTML = RAIN.map((v, i) => `<div class="${DRY.has(i) ? 'dry' : ''}" title="${M[i]}: about ${v} mm"><small>${v}</small><span style="height:${(v / 257 * 78).toFixed(1)}%"></span>${M[i]}</div>`).join('');

// --- hash routing
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (pinEls[id]) {
    document.getElementById('top').scrollIntoView();
    select(id, true);
  }
}
window.addEventListener('hashchange', fromHash);

renderChips(); render();
const ro = new ResizeObserver(() => { if (!current) vb = fitFull(); apply(); });
ro.observe(mapEl);
vb = fitFull(); apply();
fromHash();

// --- Google Maps
function highlightMarker(id) {
  for (const k in gmMarkers) {
    const m = gmMarkers[k];
    m.content.scale = k === id ? 1.5 : 1;
    m.zIndex = k === id ? 1000 : null;
  }
}
const note = document.getElementById('gnote');
function useDrawnMap(msg) {
  gm = null; gmMarkers = {};
  mapEl.classList.remove('google');
  note.textContent = msg; note.hidden = false;
}
window.gm_authFailure = () => useDrawnMap('Google Maps did not accept the API key, so the drawn map is shown instead. Check the key and its allowed websites in assets/js/config.js.');
window.initGoogleMap = async () => {
  try {
    const { Map } = await google.maps.importLibrary('maps');
    const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary('marker');
    const map = new Map(document.getElementById('gmap'), {
      mapId: (window.CONFIG && CONFIG.googleMapId) || 'DEMO_MAP_ID',
      center: { lat: 12.6, lng: 104.9 }, zoom: 7,
      mapTypeControl: true, streetViewControl: false, fullscreenControl: true,
      gestureHandling: 'cooperative', clickableIcons: false
    });
    map.fitBounds(KH_BOUNDS);
    for (const p of PLACES) {
      const c = catOf[p.cat];
      const pin = new PinElement({ background: c.color, borderColor: '#ffffff', glyphColor: '#ffffff' });
      const m = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lon }, content: pin, title: p.name, gmpClickable: true });
      m.addEventListener('gmp-click', () => select(p.id, true));
      gmMarkers[p.id] = m;
    }
    gm = map;
    mapEl.classList.add('google');
    render();
    if (current) { highlightMarker(current); focusPlace(PLACES.find(p => p.id === current)); }
  } catch (err) {
    useDrawnMap('Google Maps could not load, so the drawn map is shown instead.');
  }
};
const KEY = window.CONFIG && CONFIG.googleMapsApiKey;
if (KEY) {
  const s = document.createElement('script');
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(KEY) + '&v=weekly&loading=async&callback=initGoogleMap';
  s.async = true;
  s.onerror = () => useDrawnMap('Google Maps could not load here, so the drawn map is shown instead.');
  document.head.appendChild(s);
} else {
  console.info('Add a Google Maps API key in assets/js/config.js to show Google Maps.');
}
}
