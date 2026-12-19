// Photo spots and viewpoints within 3 km of the route. Pure functions, no DOM.

import { distToSegmentKm } from './geo.js';

const isViewpoint = p => p.category === 'viewpoint' || (p.tags || []).includes('viewpoint');

/** The recorded photo spots of one place: [{ title, lat, lon, bestTime, tip, place }]. */
export function spotsAt(place) {
  return (place.photoSpots || []).map(s => ({ ...s, place }));
}

/**
 * Photo spots and viewpoints within `maxKm` of the straight stretch a-b, in driving order.
 * Spots of the two end places are left out (they show with the visit itself), as are places in `skip`.
 */
export function photoPointsAlong(a, b, places, pois = [], maxKm = 3, skip = new Set()) {
  const out = [];
  for (const p of places || []) {
    if (p.advisory || p.id === a.id || p.id === b.id || skip.has(p.id)) continue;
    for (const s of p.photoSpots || []) {
      const d = distToSegmentKm(s, a, b);
      if (d.km <= maxKm) out.push({ title: s.title, lat: s.lat, lon: s.lon, bestTime: s.bestTime || '', tip: s.tip || '', place: p, t: d.t });
    }
    if (isViewpoint(p)) {
      const d = distToSegmentKm(p, a, b);
      if (d.km <= maxKm) out.push({ title: p.name, lat: p.lat, lon: p.lon, bestTime: '', tip: '', place: p, t: d.t });
    }
  }
  for (const s of pois || []) {
    if (!(s.styles || []).includes('photo') || s.advisory) continue;
    const d = distToSegmentKm(s, a, b);
    if (d.km <= maxKm) out.push({ title: s.name, lat: s.lat, lon: s.lon, bestTime: '', tip: '', poi: s, t: d.t });
  }
  return out.sort((x, y) => x.t - y.t);
}
