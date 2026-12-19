// The trip map: Google Maps when it loads, otherwise our own drawn map of Cambodia (site/data/geo.js).
// Each day's route is a straight line in its own colour, because the times and distances are estimates.

const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DAY_COLORS = ['#b5402a', '#1f5fae', '#7a3db8', '#2e7a4c', '#c2185b', '#8a5a00', '#0b7285', '#5c6b00', '#a23e8c', '#3b5bdb', '#9c4221', '#2b8a3e', '#6741d9', '#c92a2a'];
export const dayColor = n => DAY_COLORS[(n - 1) % DAY_COLORS.length];
const KH = { south: 10.35, west: 102.3, north: 14.72, east: 107.65 };

/** Load site/data/geo.js once (it sets window.GEO). */
let geoPromise = null;
export function loadGeo() {
  if (window.GEO) return Promise.resolve(window.GEO);
  geoPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('../../../data/geo.js', import.meta.url).href;
    s.onload = () => (window.GEO ? resolve(window.GEO) : reject(new Error('no GEO')));
    s.onerror = () => { geoPromise = null; reject(new Error('geo.js did not load')); };
    document.head.appendChild(s);
  });
  return geoPromise;
}

/**
 * The drawn map. lines: [{ color, label, points: [{ lat, lon, name, kind: 'start'|'stop'|'night'|'end' }] }]
 */
export function createDrawnMap(box, G) {
  box.textContent = '';
  const wrap = document.createElement('div');
  wrap.className = 'pl-drawn';
  wrap.innerHTML = `<svg aria-hidden="true" focusable="false"><g class="base"></g><g class="routes"></g><g class="marks"></g></svg>
    <div class="pl-zoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">&minus;</button><button type="button" data-z="fit" aria-label="Show the whole trip">&#x2922;</button></div>`;
  box.appendChild(wrap);
  const svg = wrap.querySelector('svg'), [baseG, routeG, markG] = ['base', 'routes', 'marks'].map(c => wrap.querySelector('g.' + c));
  const P = (lat, lon) => [(lon - G.L0) * G.K * G.S, (G.A1 - lat) * G.S];
  baseG.innerHTML = `<path class="nb" d="${G.neighbors}"/>` + G.provinces.map(p => `<path class="prov" d="${p.d}"/>`).join('') +
    `<path class="lake" d="${G.lakes}"/><path class="river" d="${G.rivers}"/><path class="border" d="${G.country}"/>`;

  let vb = { x: 0, y: 0, w: G.W, h: G.H }, fit = vb, lines = [];
  const scale = () => vb.w / (wrap.getBoundingClientRect().width || 1);
  const apply = () => {
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const k = scale();
    routeG.querySelectorAll('polyline').forEach(l => l.setAttribute('stroke-width', (3.5 * k).toFixed(2)));
    markG.querySelectorAll('circle').forEach(c => { c.setAttribute('r', ((c.dataset.big ? 7 : 5) * k).toFixed(2)); c.setAttribute('stroke-width', (2 * k).toFixed(2)); });
    markG.querySelectorAll('text').forEach(t => { t.style.fontSize = (12 * k) + 'px'; t.style.strokeWidth = (3 * k) + 'px'; });
    baseG.style.strokeWidth = k;
  };
  const fitTo = pts => {
    const r = wrap.getBoundingClientRect(), ar = (r.width || 1) / (r.height || 1);
    if (!pts.length) { vb = { x: 0, y: 0, w: G.W, h: G.H }; }
    else {
      const xy = pts.map(p => P(p.lat, p.lon)), xs = xy.map(a => a[0]), ys = xy.map(a => a[1]);
      let w = Math.max(Math.max(...xs) - Math.min(...xs), 60) * 1.3 + 160, h = Math.max(Math.max(...ys) - Math.min(...ys), 60) * 1.3 + 40;
      if (w / h < ar) w = h * ar; else h = w / ar;
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      vb = { x: cx - w / 2, y: cy - h / 2, w, h };
    }
    fit = { ...vb }; apply();
  };
  const zoom = (f, cx = 0.5, cy = 0.5) => {
    const nw = Math.min(G.W * 2, Math.max(20, vb.w * f)); f = nw / vb.w;
    const ux = vb.x + cx * vb.w, uy = vb.y + cy * vb.h;
    vb = { x: ux - (ux - vb.x) * f, y: uy - (uy - vb.y) * f, w: vb.w * f, h: vb.h * f }; apply();
  };
  wrap.querySelector('.pl-zoom').addEventListener('click', e => {
    const z = e.target.closest('button')?.dataset.z;
    if (z === 'in') zoom(0.6); else if (z === 'out') zoom(1 / 0.6); else if (z === 'fit') { vb = { ...fit }; apply(); }
  });
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = wrap.getBoundingClientRect();
    zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { passive: false });
  let drag = null;
  svg.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, vb: { ...vb } }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const k = scale();
    vb = { ...drag.vb, x: drag.vb.x - (e.clientX - drag.x) * k, y: drag.vb.y - (e.clientY - drag.y) * k }; apply();
  });
  svg.addEventListener('pointerup', () => { drag = null; });
  svg.addEventListener('pointercancel', () => { drag = null; });
  new ResizeObserver(() => { if (lines.length) show(lines); }).observe(wrap);

  function show(ls) {
    lines = ls;
    routeG.innerHTML = ls.map(l => `<polyline fill="none" stroke="${esc(l.color)}" stroke-linecap="round" stroke-linejoin="round" points="${l.points.map(p => P(p.lat, p.lon).map(v => v.toFixed(1)).join(',')).join(' ')}"><title>${esc(l.label)}</title></polyline>`).join('');
    const seen = new Set();
    let marks = '';
    ls.forEach(l => l.points.forEach(p => {
      const key = p.lat + ',' + p.lon;
      if (seen.has(key) && p.kind === 'stop') return;
      seen.add(key);
      const [x, y] = P(p.lat, p.lon), big = p.kind !== 'stop';
      marks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" fill="${big ? '#fff' : esc(l.color)}" stroke="${esc(l.color)}"${big ? ' data-big="1"' : ''}><title>${esc(p.name)}</title></circle>`;
      if (p.kind === 'night' || p.kind === 'start' || p.kind === 'end') marks += `<text x="${(x + 0.1).toFixed(1)}" y="${y.toFixed(1)}" dx="0.6em" dy="0.35em">${esc(p.label || p.name)}</text>`;
    }));
    markG.innerHTML = marks;
    fitTo(ls.flatMap(l => l.points));
  }
  return { kind: 'drawn', show };
}

/** Load the Maps JavaScript API once. */
let gPromise = null;
function loadGoogle(key) {
  gPromise ||= new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 15000);
    window.udPlannerGoogle = () => { clearTimeout(timer); resolve(window.google); };
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&loading=async&callback=udPlannerGoogle';
    s.async = true;
    s.onerror = () => { clearTimeout(timer); reject(new Error('load failed')); };
    document.head.appendChild(s);
  });
  return gPromise;
}

/** Google Maps version with the same show(lines). Rejects if Google cannot load. */
export async function createGoogleMap(box, key, mapId, onAuthFail) {
  window.gm_authFailure = onAuthFail;
  const google = await loadGoogle(key);
  const { Map, Polyline } = await google.maps.importLibrary('maps');
  const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
  box.textContent = '';
  const el = document.createElement('div');
  el.className = 'pl-gmap';
  box.appendChild(el);
  const map = new Map(el, { mapId: mapId || 'DEMO_MAP_ID', center: { lat: 12.6, lng: 104.9 }, zoom: 7, mapTypeControl: false,
    streetViewControl: false, fullscreenControl: true, gestureHandling: 'cooperative', clickableIcons: false });
  map.fitBounds(KH);
  let drawn = [];
  return {
    kind: 'google', map, google,
    show(ls) {
      drawn.forEach(o => (o.setMap ? o.setMap(null) : (o.map = null)));
      drawn = [];
      const bounds = new google.maps.LatLngBounds();
      for (const l of ls) {
        const path = l.points.map(p => ({ lat: p.lat, lng: p.lon }));
        path.forEach(p => bounds.extend(p));
        drawn.push(new Polyline({ map, path, strokeColor: l.color, strokeOpacity: 0.9, strokeWeight: 4, geodesic: false }));
        for (const p of l.points) {
          const dot = document.createElement('div');
          dot.className = 'pl-gdot' + (p.kind === 'stop' ? '' : ' big');
          dot.style.setProperty('--c', l.color);
          drawn.push(new AdvancedMarkerElement({ map, position: { lat: p.lat, lng: p.lon }, content: dot, title: p.name }));
        }
      }
      if (!bounds.isEmpty()) map.fitBounds(bounds, 40);
    },
    /** Draw a real road path for one day (from the Routes library), replacing its straight line. */
    showPath(color, path) {
      drawn.push(new Polyline({ map, path, strokeColor: color, strokeOpacity: 1, strokeWeight: 5 }));
    },
  };
}
