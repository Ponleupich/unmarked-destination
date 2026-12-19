// The sections under the map: the two-week route, the seasons chart and the travel tips.
import { esc } from './util.js';

// Every id here must exist in data/places.json (checked when the page loads and in the tests).
export const ROUTE = [
  ['Siem Reap & Angkor', 'Days 1–4', 'Sunrise at Angkor Wat, the faces of the Bayon, Ta Prohm, then Banteay Srei and Phnom Kulen.', 'angkor-wat'],
  ['Battambang', 'Days 5–6', 'Boat or bus across the countryside, ride the bamboo train and watch the bats leave Phnom Sampov.', 'battambang'],
  ['Phnom Penh', 'Days 7–9', 'The Royal Palace, the National Museum, Tuol Sleng and Choeung Ek, and the riverside markets.', 'phnom-penh'],
  ['Kampot & Kep', 'Days 10–11', 'Pepper farms, Bokor mountain and crab with green pepper at the Kep market.', 'kampot'],
  ['Koh Rong Sanloem', 'Days 12–14', 'A ferry from Sihanoukville to soft sand and warm water before you fly home.', 'koh-rong-sanloem']
];

export function renderRoute(box, placeIds) {
  box.innerHTML = ROUTE.map(([t, d, p, id]) => `<li><div class="d">${esc(d)}</div><h3>${esc(t)}</h3><p>${esc(p)}</p>` +
    (placeIds.has(id) ? `<p><a href="#${esc(id)}">See it on the map</a></p>` : '') + '</li>').join('');
  const missing = ROUTE.filter(r => !placeIds.has(r[3])).map(r => r[3]);
  if (missing.length) console.warn('Route stops missing from places.json:', missing.join(', '));
}

// Average monthly rainfall at Phnom Penh in mm, 1982–2024, from the World Meteorological Organization,
// the same figures as the Pages chat's guide (site/guides/weather.html). Dry season November to April.
export const RAIN_SOURCE = 'https://worldweather.wmo.int/en/city.html?cityId=348';
const RAIN = [20, 3, 63, 54, 117, 138, 149, 153, 253, 242, 94, 29];
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DRY = new Set([0, 1, 2, 3, 10, 11]);
export function renderRain(box) {
  const max = Math.max(...RAIN);
  box.innerHTML = RAIN.map((v, i) => `<div class="${DRY.has(i) ? 'dry' : ''}"><small>${v}</small><span style="height:${(v / max * 78).toFixed(1)}%"></span>${M[i]}</div>`).join('');
}
