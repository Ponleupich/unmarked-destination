// Shared test helpers: the real public data, plus small made-up places for exact checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(root, 'site/data', f), 'utf8')); } catch { return []; } };
export const places = read('places.json');
export const pois = read('pois.json');
export const trails = read('trails.json');
export const DATA = { places, pois, trails, today: '2026-12-19' };
export const byId = id => places.find(p => p.id === id);

/** Continuous ground travel (drive, bus, tuk-tuk) between stops, breaks, lunch or boarding, in hours. */
export function longestStint(day) {
  let run = 0, max = 0;
  for (const e of day.events) {
    if (e.type === 'travel' && e.kind !== 'boat') { run += e.h; max = Math.max(max, run); }
    else if (e.type !== 'photo') run = 0;
  }
  return max;
}
