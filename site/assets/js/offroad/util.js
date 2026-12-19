// Small helpers for the off-road pages (copied here on purpose; see "Small helpers" in AGENTS.md).

/** Escape text before it goes into HTML. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Straight-line distance in km between two points. */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180;
  const h = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** [11, 12, 1, 2] -> "Nov–Feb"; the same rule as months_text() in tools/build_trails.py, in short form. */
export function monthsShort(months) {
  const ms = [...new Set(months)].filter(m => m >= 1 && m <= 12).sort((a, b) => a - b);
  if (!ms.length) return '';
  if (ms.length === 12) return 'All year';
  const runs = [];
  for (const m of ms) {
    const last = runs[runs.length - 1];
    if (last && m === last[last.length - 1] + 1) last.push(m); else runs.push([m]);
  }
  if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1].slice(-1)[0] === 12) runs[0] = runs.pop().concat(runs[0]);
  const s = m => MONTHS[m - 1].slice(0, 3);
  return runs.map(r => r.length === 1 ? s(r[0]) : `${s(r[0])}–${s(r[r.length - 1])}`).join(', ');
}
