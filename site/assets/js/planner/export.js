// Exports: Google Maps links for each day and a GPX file. Pure functions, no DOM.

const ll = p => `${(+p.lat).toFixed(5)},${(+p.lon).toFixed(5)}`;

/**
 * Google Maps directions links for one day: origin, stops in order, destination.
 * Phones accept as few as 3 waypoints, so long days are split into parts (default 3 waypoints per link).
 * travel: 'driving' | 'two-wheeler' | 'bicycling' | 'transit'. Returns [{ url, from, to }].
 */
export function googleMapsLinks(points, travel = 'driving', maxWaypoints = 3) {
  const pts = points.filter((p, i) => i === 0 || ll(p) !== ll(points[i - 1]));
  if (pts.length < 2) return [];
  const links = [];
  for (let i = 0; i < pts.length - 1; i += maxWaypoints + 1) {
    const chunk = pts.slice(i, i + maxWaypoints + 2);
    const origin = chunk[0], dest = chunk[chunk.length - 1], way = chunk.slice(1, -1);
    let url = 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(ll(origin)) +
      '&destination=' + encodeURIComponent(ll(dest)) + '&travelmode=' + travel;
    if (way.length) url += '&waypoints=' + way.map(p => encodeURIComponent(ll(p))).join('%7C');
    links.push({ url, from: origin, to: dest });
  }
  return links;
}

const xml = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

/**
 * A GPX 1.1 file: one waypoint per stop and one route per day.
 * days: [{ name, points: [{ lat, lon, name, desc }] }]
 */
export function toGpx(title, days) {
  const seen = new Set(), wpts = [];
  for (const d of days) for (const p of d.points) {
    const k = ll(p) + p.name;
    if (seen.has(k)) continue;
    seen.add(k);
    wpts.push(`  <wpt lat="${(+p.lat).toFixed(5)}" lon="${(+p.lon).toFixed(5)}"><name>${xml(p.name)}</name>${p.desc ? `<desc>${xml(p.desc)}</desc>` : ''}</wpt>`);
  }
  const rtes = days.map(d => `  <rte><name>${xml(d.name)}</name>\n` +
    d.points.map(p => `    <rtept lat="${(+p.lat).toFixed(5)}" lon="${(+p.lon).toFixed(5)}"><name>${xml(p.name)}</name></rtept>`).join('\n') +
    '\n  </rte>');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<gpx version="1.1" creator="Unmarked Destination trip planner" xmlns="http://www.topografix.com/GPX/1/1">\n' +
    `  <metadata><name>${xml(title)}</name><desc>Estimated route with straight lines between stops. Not a recorded track: follow roads and local advice.</desc></metadata>\n` +
    wpts.join('\n') + '\n' + rtes.join('\n') + '\n</gpx>\n';
}
