// The drawn SVG map of Cambodia, used when Google Maps cannot load.
//
// It works on its own, so the planner and the place pages can reuse it:
//
//   import { loadGeo, createDrawnMap } from '../explore/drawn.js';
//   const geo = await loadGeo();                       // loads site/data/geo.js once
//   const map = createDrawnMap(document.getElementById('box'), { geo, onSelect: id => ... });
//   map.setPins([{ id, name, lat, lon, color, gem: true, warn: false }]);   // gem: star, warn: red "!" badge
//
// The box needs a size (for example height: 400px). The map brings its own styles (injected once),
// so no extra CSS file is needed. Everything it draws is escaped or set as attributes.
import { esc } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
const PIN = 'M0 0C-2-7-9-11-9-18a9 9 0 0 1 18 0c0 7-7 11-9 18z';
const STAR = 'M0-23.2l1.5 3.1 3.4.5-2.5 2.4.6 3.4L0-15.4l-3 1.6.6-3.4-2.5-2.4 3.4-.5z';

// Province names in geo.js are transliterations; show the spellings travellers know.
const EN = { 'Rôtânôkiri': 'Ratanakiri', 'Môndól Kiri': 'Mondulkiri', 'Krâchéh': 'Kratie', 'Kâmpóng Cham': 'Kampong Cham', 'Prey Vêng': 'Prey Veng', 'Kândal': 'Kandal', 'Takêv': 'Takeo', 'Kâmpôt': 'Kampot', 'Otdar Mean Chey': 'Oddar Meanchey', 'Preah Vihéar': 'Preah Vihear', 'Siemréab': 'Siem Reap', 'Bântéay Méanchey': 'Banteay Meanchey', 'Kaôh Kong': 'Koh Kong', 'Pouthisat': 'Pursat', 'Batdâmbâng': 'Battambang', 'Krong Pailin': 'Pailin', 'Stœng Trêng': 'Stung Treng', 'Krong Preah Sihanouk': 'Preah Sihanouk', 'Kâmpóng Chhnang': 'Kampong Chhnang', 'Kâmpóng Thum': 'Kampong Thom', 'Kâmpóng Spœ': 'Kampong Speu' };

const LABELS = [
  ['Thailand', 14.75, 102.15, 'sea', 18], ['Laos', 14.85, 106.2, 'sea', 18], ['Vietnam', 12.2, 107.75, 'sea', 18],
  ['Gulf of Thailand', 10.05, 102.75, 'sea', 18], ['Tonle Sap', 12.95, 104.05, 'water', 13], ['Mekong', 13.05, 105.88, 'water', 13],
  ['Phnom Penh', 11.53, 104.98, 'town', 14], ['Siem Reap', 13.30, 103.80, 'town', 13], ['Battambang', 13.02, 103.02, 'town', 13], ['Kratie', 12.45, 106.06, 'town', 12]
];

const CSS = `
.udmap{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;background:var(--sea,light-dark(#0e4a55,#0a2e35));
  --ud-land:light-dark(#e6ecc8,#2b4a3a);--ud-land2:light-dark(#dbe3b6,#264233);--ud-near:light-dark(#2f6670,#173f46);
  --ud-water:light-dark(#5fa9b8,#3d8796);--ud-ink:light-dark(#16241f,#e9efe4);--ud-panel:light-dark(#fff,#152a2d)}
.udmap.drag{cursor:grabbing}
.udmap>svg{width:100%;height:100%;display:block}
.udmap .prov{fill:var(--ud-land);stroke:light-dark(#fff,#3c5e4c);stroke-width:1.2;vector-effect:non-scaling-stroke;transition:fill .15s}
.udmap .prov:nth-child(even){fill:var(--ud-land2)}
.udmap .prov:hover{fill:light-dark(#d4dea3,#335a45)}
.udmap .nb{fill:var(--ud-near);stroke:light-dark(#0e4a55,#0a2e35);stroke-width:1;vector-effect:non-scaling-stroke}
.udmap .lake{fill:var(--ud-water)}
.udmap .river{fill:none;stroke:var(--ud-water);stroke-width:2.2;vector-effect:non-scaling-stroke;stroke-linecap:round}
.udmap .border{fill:none;stroke:light-dark(#16241f,#cfe0c4);stroke-width:1.6;vector-effect:non-scaling-stroke;opacity:.7}
.udmap .lbl{fill:#cfe3e4;font-weight:500;pointer-events:none;letter-spacing:.04em}
.udmap .lbl.water{font-style:italic;fill:light-dark(#2d6f7d,#8fc6d1);font-weight:400}
.udmap .lbl.sea{fill:#9fc8cf;font-style:italic;font-weight:400}
.udmap .lbl.town{fill:var(--ud-ink);font-weight:600;letter-spacing:0;paint-order:stroke;stroke:var(--ud-land);stroke-linejoin:round}
.udmap .pin,.udmap .svc{cursor:pointer;outline:none}
.udmap .pin .head{fill:var(--c);stroke:#fff;stroke-width:1.6}
.udmap .pin .core{fill:#fff}
.udmap .pin:hover .head,.udmap .pin.on .head{stroke:var(--ud-ink);stroke-width:2.4}
.udmap .pin:focus-visible .head,.udmap .svc:focus-visible circle{stroke:#e6a019;stroke-width:3.5}
.udmap .pin .warn circle{fill:#b5402a;stroke:#fff;stroke-width:1.4}
.udmap .pin .warn text{fill:#fff;font-size:8px;font-weight:700;text-anchor:middle}
.udmap .pin.off,.udmap .svc.off{display:none}
.udmap .svc circle{fill:#5d6b66;stroke:#fff;stroke-width:1.4}
.udmap .svc.partner circle{stroke:#e6a019;stroke-width:2.6}
.udmap .svc.on circle{fill:#16241f}
.udmap .svc path{fill:none;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
.udmap .svc text{font-size:8px;font-weight:600;fill:#7a4f00;paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
.udmap .tools{position:absolute;right:16px;top:16px;display:flex;flex-direction:column;gap:6px}
.udmap .tools button{width:44px;height:44px;border-radius:10px;border:0;background:var(--ud-panel);color:var(--ud-ink);font:22px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);display:grid;place-items:center}
.udmap .tools button:focus-visible{outline:3px solid #e6a019;outline-offset:2px}
.udmap .tools svg{width:20px;height:20px}
.udmap .tip{position:absolute;pointer-events:none;background:var(--ud-ink);color:var(--ud-panel);padding:5px 10px;border-radius:6px;font-size:14px;white-space:nowrap;transform:translate(-50%,-140%);opacity:0;transition:opacity .1s}
@media(prefers-reduced-motion:reduce){.udmap *{transition:none!important}}
`;

function addStyles() {
  if (document.getElementById('udmap-style')) return;
  const s = document.createElement('style');
  s.id = 'udmap-style';
  s.textContent = CSS;
  document.head.appendChild(s);
}

let geoPromise = null;
/** Load site/data/geo.js (about 190 KB) once, and resolve with window.GEO. */
export function loadGeo(src = new URL('../../../data/geo.js', import.meta.url).href) {
  if (window.GEO) return Promise.resolve(window.GEO);
  geoPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => (window.GEO ? resolve(window.GEO) : reject(new Error('geo.js loaded without GEO')));
    s.onerror = () => { geoPromise = null; reject(new Error('Could not load ' + src)); };
    document.head.appendChild(s);
  });
  return geoPromise;
}

const el = (name, attrs = {}) => {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};

/**
 * Draw the map inside `box` and return its controls.
 * Options: geo (required), label (for screen readers), onSelect(id), onSelectService(id), onView(),
 * serviceZoom (Google-style zoom level from which services show, default 11).
 */
export function createDrawnMap(box, { geo: G, label = 'Map of Cambodia', onSelect = () => {}, onSelectService = () => {}, onView = () => {}, serviceZoom = 11 } = {}) {
  addStyles();
  const root = document.createElement('div');
  root.className = 'udmap';
  root.innerHTML = `
    <svg role="group" aria-label="${esc(label)}">
      <rect x="-2000" y="-2000" width="5000" height="5000" fill="transparent"/>
      <g class="base"></g><g class="labels"></g><g class="extra"></g><g class="svcs"></g><g class="pins"></g>
    </svg>
    <div class="tools">
      <button type="button" data-z="in" aria-label="Zoom in">+</button>
      <button type="button" data-z="out" aria-label="Zoom out">&minus;</button>
      <button type="button" data-z="all" aria-label="Show the whole country"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
    </div>
    <div class="tip" aria-hidden="true"></div>`;
  box.appendChild(root);
  const svg = root.querySelector('svg'), tip = root.querySelector('.tip');
  const [baseG, labelG, extraG, svcG, pinG] = ['base', 'labels', 'extra', 'svcs', 'pins'].map(c => root.querySelector('g.' + c));

  const project = (lat, lon) => [(lon - G.L0) * G.K * G.S, (G.A1 - lat) * G.S];

  baseG.innerHTML =
    `<path class="nb" d="${G.neighbors}"/>` +
    G.provinces.map(p => `<path class="prov" data-n="${esc(EN[p.n] || p.n)}" d="${p.d}"/>`).join('') +
    `<path class="lake" d="${G.lakes}"/><path class="river" d="${G.rivers}"/><path class="border" d="${G.country}"/>`;
  labelG.innerHTML = LABELS.map(([t, la, lo, k, s]) => {
    const [x, y] = project(la, lo);
    return `<text class="lbl ${k}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" data-fs="${s}">${esc(t)}</text>`;
  }).join('');

  // ---- view box, pan and zoom
  let vb = { x: 0, y: 0, w: G.W, h: G.H }, anim = 0, hasView = false;
  const rect = () => root.getBoundingClientRect();
  const pxPerDegree = () => G.K * G.S * (rect().width || 1) / vb.w;
  const zoom = () => Math.log2(pxPerDegree() * 360 / 256);       // the Google Maps zoom level this view matches
  function fitFull() {
    const r = rect(), ar = (r.width || 1) / (r.height || 1);
    const cx = 508, cy = 415, cw = 860, ch = 720;                  // Cambodia's own bounds with a margin
    let w = cw, h = cw / ar; if (h < ch) { h = ch; w = ch * ar; }
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  function apply() {
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const k = vb.w / (rect().width || 1);                          // svg units per css px
    const s = Math.min(1.25, k * 1.25);
    for (const g of pinG.children) g.firstChild.setAttribute('transform', `scale(${s})`);
    for (const g of svcG.children) g.firstChild.setAttribute('transform', `scale(${Math.min(1.4, k * 1.4)})`);
    for (const t of labelG.children) { t.style.fontSize = (t.dataset.fs * k) + 'px'; t.style.strokeWidth = (3 * k) + 'px'; }
    showServices();
    onView();
  }
  function zoomAt(f, px, py) {
    const r = rect(), full = fitFull();
    const minW = G.K * G.S * (r.width || 1) / (256 * 2 ** 14 / 360);  // closest: about Google zoom 14
    const nw = Math.max(minW, Math.min(full.w * 1.6, vb.w * f));
    f = nw / vb.w;
    const ux = vb.x + (px / r.width) * vb.w, uy = vb.y + (py / r.height) * vb.h;
    vb = { x: ux - (ux - vb.x) * f, y: uy - (uy - vb.y) * f, w: vb.w * f, h: vb.h * f };
    apply();
  }
  function flyTo(target) {
    cancelAnimationFrame(anim);
    const from = { ...vb }, t0 = performance.now();
    const D = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 600;
    const step = now => {
      let t = Math.min(1, (now - t0) / D); t = 1 - (1 - t) ** 3;
      vb = { x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t, w: from.w + (target.w - from.w) * t, h: from.h + (target.h - from.h) * t };
      apply(); if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  const center = () => { const r = rect(); return [r.width / 2, r.height / 2]; };
  root.querySelector('.tools').addEventListener('click', e => {
    const z = e.target.closest('button')?.dataset.z;
    if (z === 'in') zoomAt(0.6, ...center());
    else if (z === 'out') zoomAt(1 / 0.6, ...center());
    else if (z === 'all') flyTo(fitFull());
  });

  root.addEventListener('wheel', e => {
    e.preventDefault();
    const r = rect();
    zoomAt(Math.exp(e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  const pts = new Map(); let moved = 0, lastPinch = 0;
  root.addEventListener('pointerdown', e => {
    if (e.target.closest('.tools')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
    root.setPointerCapture(e.pointerId); root.classList.add('drag');
  });
  root.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) { hoverTip(e); return; }
    const prev = pts.get(e.pointerId), r = rect();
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
  const up = e => { pts.delete(e.pointerId); lastPinch = 0; if (!pts.size) root.classList.remove('drag'); };
  root.addEventListener('pointerup', e => {
    const wasTap = moved < 6 && pts.size === 1;
    up(e);
    if (!wasTap) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const pin = hit?.closest('.udmap .pin'), svc = hit?.closest('.udmap .svc');
    if (pin) onSelect(pin.dataset.id);
    else if (svc) onSelectService(svc.dataset.id);
  });
  root.addEventListener('pointercancel', up);
  root.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const pin = e.target.closest('.pin'), svc = e.target.closest('.svc');
    if (!pin && !svc) return;
    e.preventDefault();
    pin ? onSelect(pin.dataset.id) : onSelectService(svc.dataset.id);
  });

  const names = new Map();
  function hoverTip(e) {
    const t = e.target.closest('.pin, .svc, .prov');
    if (!t) { tip.style.opacity = 0; return; }
    const r = rect();
    tip.textContent = t.classList.contains('prov') ? t.dataset.n + ' province' : names.get(t.dataset.id) || '';
    tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.opacity = 1;
  }

  // ---- pins
  let pinEls = {}, pinItems = {};
  function setPins(items) {
    pinEls = {}; pinItems = {};
    pinG.textContent = '';
    for (const p of [...items].sort((a, b) => b.lat - a.lat)) {       // southern pins drawn on top
      const [x, y] = project(p.lat, p.lon);
      const g = el('g', { class: 'pin', 'data-id': p.id, tabindex: '0', role: 'button', 'aria-label': p.label || p.name, transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
      g.style.setProperty('--c', p.color);
      const s = el('g');
      s.appendChild(el('path', { class: 'head', d: PIN }));
      const gem = p.gem || p.mark === 'gem', warn = p.warn || p.mark === 'warn';
      s.appendChild(gem ? el('path', { class: 'core', d: STAR }) : el('circle', { class: 'core', cy: '-18', r: '3.4' }));
      if (warn) {
        const w = el('g', { class: 'warn' });
        w.appendChild(el('circle', { cx: '8', cy: '-25', r: '5.2' }));
        const t = el('text', { x: '8', y: '-22.2' }); t.textContent = '!';
        w.appendChild(t); s.appendChild(w);
      }
      g.appendChild(s);
      pinG.appendChild(g);
      pinEls[p.id] = g; pinItems[p.id] = { ...p, x, y };
      names.set(p.id, p.name);
    }
    apply();
  }
  function setVisible(ids) {
    for (const id in pinEls) pinEls[id].classList.toggle('off', !!ids && !ids.has(id));
  }
  function highlight(id) {
    for (const k in pinEls) pinEls[k].classList.toggle('on', k === id);
    if (pinEls[id]) pinG.appendChild(pinEls[id]);
    for (const g of svcG.children) g.classList.toggle('on', g.dataset.id === id);
  }
  /** Fly to a point. `bottom` is how much of the map (0–1) a panel covers at the bottom. */
  function focus({ lat, lon }, { bottom = 0 } = {}) {
    const [x, y] = project(lat, lon);
    const r = rect(), ar = (r.width || 1) / (r.height || 1);
    const w = Math.min(vb.w, 260), h = w / ar;
    flyTo({ x: x - w / 2, y: y - h / 2 + h * bottom / 2, w, h });
  }

  // ---- services (cafés, stays, rentals...), shown from serviceZoom
  let svcOn = false;
  function setServices(items) {
    svcG.textContent = '';
    svcOn = !!items;
    for (const s of items || []) {
      const [x, y] = project(s.lat, s.lon);
      const g = el('g', { class: 'svc' + (s.partner ? ' partner' : ''), 'data-id': s.id, tabindex: '0', role: 'button', 'aria-label': s.label || s.name, transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
      const inner = el('g');
      inner.appendChild(el('circle', { r: '8' }));
      if (s.icon) inner.appendChild(el('path', { d: s.icon, transform: 'translate(-6,-6) scale(.5)' }));
      if (s.partner) { const t = el('text', { x: '11', y: '3' }); t.textContent = 'Partner'; inner.appendChild(t); }
      g.appendChild(inner);
      svcG.appendChild(g);
      names.set(s.id, s.name);
    }
    apply();
  }
  function showServices() {
    const show = svcOn && zoom() >= serviceZoom - 0.01;
    svcG.style.display = show ? '' : 'none';
  }
  function setServiceVisible(ids) {
    for (const g of svcG.children) g.classList.toggle('off', !!ids && !ids.has(g.dataset.id));
  }

  const ro = new ResizeObserver(() => { if (!hasView) vb = fitFull(); apply(); });
  ro.observe(root);
  vb = fitFull(); apply();
  root.addEventListener('pointerdown', () => { hasView = true; }, { once: true });
  root.addEventListener('wheel', () => { hasView = true; }, { once: true });

  return {
    kind: 'drawn',
    element: root,
    project, setPins, setVisible, highlight, setServices, setServiceVisible, zoom,
    focus(p, o) { hasView = true; focus(p, o); },
    fitAll() { hasView = false; flyTo(fitFull()); },
    /** Show all these points ({lat, lon}), with a margin. */
    fitPoints(points) {
      if (!points.length) return;
      hasView = true;
      const xy = points.map(p => project(p.lat, p.lon));
      const xs = xy.map(a => a[0]), ys = xy.map(a => a[1]), r = rect(), ar = (r.width || 1) / (r.height || 1);
      const pad = 40;
      let w = Math.max(Math.max(...xs) - Math.min(...xs) + pad * 2, 120), h = Math.max(Math.max(...ys) - Math.min(...ys) + pad * 2, 120);
      if (w / h < ar) w = h * ar; else h = w / ar;
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      flyTo({ x: cx - w / 2, y: cy - h / 2, w, h });
    },
    /** Zoom so the map shows at least Google zoom `z` around a point (used to reveal services). */
    zoomTo({ lat, lon }, z) {
      hasView = true;
      const [x, y] = project(lat, lon), r = rect();
      const w = G.K * G.S * (r.width || 1) / (256 * 2 ** z / 360), h = w * (r.height || 1) / (r.width || 1);
      flyTo({ x: x - w / 2, y: y - h / 2, w, h });
    },
    /** Zoom in around the middle of the view to at least Google zoom `z`. */
    zoomIn(z) {
      hasView = true;
      const r = rect(), w = Math.min(vb.w, G.K * G.S * (r.width || 1) / (256 * 2 ** z / 360)), h = w * (r.height || 1) / (r.width || 1);
      flyTo({ x: vb.x + (vb.w - w) / 2, y: vb.y + (vb.h - h) / 2, w, h });
    },
    /** An empty SVG group under the pins, for routes or areas drawn by other pages. */
    layer() { const g = el('g'); extraG.appendChild(g); return g; },
    destroy() { ro.disconnect(); cancelAnimationFrame(anim); root.remove(); }
  };
}
