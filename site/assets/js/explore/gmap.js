// Google Maps for the Explore page. It offers the same controls as drawn.js, so main.js can use either.
// Loads the Maps JavaScript API with the browser key from assets/js/config.js (window.CONFIG).

const CLUSTERER = new URL('../../vendor/markerclusterer-2.6.2/markerclusterer.min.js', import.meta.url).href;
const KH_BOUNDS = { south: 10.35, west: 102.3, north: 14.72, east: 107.65 };
const LOAD_TIMEOUT_MS = 15000;     // give up and draw our own map after this long

let loading = null;
/**
 * Load the Maps JavaScript API once. Resolves with window.google, rejects if it fails or takes too long.
 * `onAuthFail` runs if Google later rejects the key (it can happen after the map has appeared).
 */
export function loadGoogle(key, { onAuthFail = () => {} } = {}) {
  window.gm_authFailure = onAuthFail;
  loading ||= new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Google Maps took too long to load')), LOAD_TIMEOUT_MS);
    window.udGoogleReady = () => { clearTimeout(timer); resolve(window.google); };
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&loading=async&callback=udGoogleReady';
    s.async = true;
    s.onerror = () => { clearTimeout(timer); reject(new Error('Google Maps could not load')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** Load the marker clusterer (copied into assets/vendor/). Resolves with null if it cannot load. */
function loadClusterer() {
  if (window.markerClusterer) return Promise.resolve(window.markerClusterer);
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src = CLUSTERER;
    s.onload = () => resolve(window.markerClusterer || null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
}

/**
 * Create the map in `box`. Options: mapId, label, onSelect(id), onSelectService(id), onView(), serviceZoom.
 * Resolves with controls that match drawn.js: setPins, setVisible, highlight, focus, fitAll, setServices...
 */
export async function createGoogleMap(box, { mapId = 'DEMO_MAP_ID', onSelect = () => {}, onSelectService = () => {}, onView = () => {}, serviceZoom = 11 } = {}) {
  const { Map } = await google.maps.importLibrary('maps');
  const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary('marker');
  const div = document.createElement('div');
  div.className = 'gmap';
  box.appendChild(div);
  const map = new Map(div, {
    mapId, center: { lat: 12.6, lng: 104.9 }, zoom: 7,
    mapTypeControl: true, streetViewControl: false, fullscreenControl: false,
    gestureHandling: 'greedy', clickableIcons: false,
    // keep Google's buttons at the top, clear of the bottom sheet on phones
    zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_TOP },
    cameraControlOptions: { position: google.maps.ControlPosition.RIGHT_TOP }
  });
  map.fitBounds(KH_BOUNDS);
  const MC = await loadClusterer();
  // Numbered circles for groups of places. The open place is never hidden inside a group.
  const clusterer = MC && new MC.MarkerClusterer({
    map,
    algorithmOptions: { maxZoom: 10, radius: 48, minPoints: 3 },
    renderer: {
      render({ count, position }) {
        const el = document.createElement('div');
        el.className = 'ud-cluster';
        el.textContent = count;
        if (count >= 10) el.classList.add('lg');
        return new AdvancedMarkerElement({ position, content: el, title: `${count} places here. Select to zoom in.`, zIndex: 500 + count, gmpClickable: true });
      }
    }
  });
  const nodeOf = pin => (pin instanceof HTMLElement ? pin : pin.element);
  const glyphKey = 'glyphText' in PinElement.prototype ? 'glyphText' : 'glyph';

  let markers = {}, visible = null, current = null;
  function setPins(items) {
    clusterer?.clearMarkers(true);
    for (const id in markers) markers[id].map = null;
    markers = {}; shownKey = '';
    for (const p of items) {
      const opts = { background: p.color, borderColor: '#ffffff', glyphColor: '#ffffff' };
      if (p.mark === 'gem') opts[glyphKey] = '★';
      const pin = new PinElement(opts);
      let content = nodeOf(pin);
      if (p.mark === 'warn') {
        const wrap = document.createElement('div');
        wrap.className = 'ud-gpin';
        const badge = document.createElement('span');
        badge.className = 'ud-warnmark';
        badge.textContent = '!';
        wrap.append(content, badge);
        content = wrap;
      }
      const m = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lon }, content, title: p.label || p.name, gmpClickable: true });
      m.udPin = pin;
      m.addEventListener('gmp-click', () => onSelect(p.id));
      markers[p.id] = m;
    }
    show();
  }
  let shownKey = '';
  function show() {
    const ids = Object.keys(markers).filter(id => (!visible || visible.has(id)) && id !== current);
    if (!clusterer) { for (const id in markers) markers[id].map = ids.includes(id) || id === current ? map : null; return; }
    // The clusterer redraws only when its set of markers changes, so only touch it then.
    const key = ids.join('|') + '#' + current;
    if (key === shownKey) return;
    shownKey = key;
    clusterer.clearMarkers(true);
    for (const id in markers) markers[id].map = null;
    clusterer.addMarkers(ids.map(id => markers[id]), true);
    clusterer.render();
    if (markers[current]) markers[current].map = map;    // the open place stays visible outside any group
  }
  function setVisible(ids) { visible = ids; show(); }
  function highlight(id) {
    const changed = current !== id;
    current = id;
    if (changed && clusterer) show();
    for (const k in markers) {
      const m = markers[k];
      m.udPin.scale = k === id ? 1.5 : 1;
      m.zIndex = k === id ? 1000 : null;
    }
    for (const k in svc) svc[k].content.classList.toggle('on', k === id);
  }
  function focus({ lat, lon }, { bottom = 0 } = {}) {
    map.panTo({ lat, lng: lon });
    if (map.getZoom() < 11) map.setZoom(11);
    if (bottom) map.panBy(0, Math.round(div.clientHeight * bottom / 2));
  }

  // ---- services, shown from serviceZoom
  let svc = {}, svcVisible = null;
  function setServices(items) {
    for (const id in svc) svc[id].map = null;
    svc = {};
    for (const s of items || []) {
      const node = document.createElement('div');
      node.className = 'ud-svc' + (s.partner ? ' partner' : '');
      const dot = document.createElement('span');
      dot.className = 'dot';
      if (s.icon) dot.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.icon}"/></svg>`;   // icon paths are our own constants
      node.appendChild(dot);
      if (s.partner) { const t = document.createElement('span'); t.className = 'plabel'; t.textContent = 'Partner'; node.appendChild(t); }
      const m = new AdvancedMarkerElement({ position: { lat: s.lat, lng: s.lon }, content: node, title: s.label || s.name, gmpClickable: true, zIndex: -1 });
      m.addEventListener('gmp-click', () => onSelectService(s.id));
      svc[s.id] = m;
    }
    showServices();
  }
  function showServices() {
    const on = map.getZoom() >= serviceZoom;
    for (const id in svc) svc[id].map = on && (!svcVisible || svcVisible.has(id)) ? map : null;
  }
  function setServiceVisible(ids) { svcVisible = ids; showServices(); }
  map.addListener('zoom_changed', showServices);
  map.addListener('idle', () => onView());

  return {
    kind: 'google',
    element: div,
    setPins, setVisible, highlight, focus, setServices, setServiceVisible,
    zoom: () => map.getZoom(),
    fitAll: () => map.fitBounds(KH_BOUNDS),
    fitPoints(points) {
      if (!points.length) return;
      const b = new google.maps.LatLngBounds();
      for (const p of points) b.extend({ lat: p.lat, lng: p.lon });
      map.fitBounds(b, 60);
      if (points.length === 1) map.setZoom(11);
    },
    zoomIn: z => map.setZoom(Math.max(map.getZoom(), z)),
    zoomTo: ({ lat, lon }, z) => { map.panTo({ lat, lng: lon }); map.setZoom(Math.max(map.getZoom(), z)); },
    current: () => current,
    destroy() {
      clusterer?.clearMarkers();
      clusterer?.setMap(null);
      for (const id in markers) markers[id].map = null;
      for (const id in svc) svc[id].map = null;
      div.remove();
    }
  };
}
