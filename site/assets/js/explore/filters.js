// Filter controls. Desktop: chips in the side panel, with "More filters" for the longer groups.
// Phones: the same controls in a full-screen sheet opened by the Filters button.
import { esc } from './util.js';
import { activeCount, clearFilters, saveCats } from './state.js';

export const PROVINCES = ['Banteay Meanchey', 'Battambang', 'Kampong Cham', 'Kampong Chhnang', 'Kampong Speu', 'Kampong Thom',
  'Kampot', 'Kandal', 'Kep', 'Koh Kong', 'Kratie', 'Mondulkiri', 'Oddar Meanchey', 'Pailin', 'Phnom Penh', 'Preah Sihanouk',
  'Preah Vihear', 'Prey Veng', 'Pursat', 'Ratanakiri', 'Siem Reap', 'Stung Treng', 'Svay Rieng', 'Takeo', 'Tbong Khmum'];
const BIG = ['Siem Reap', 'Phnom Penh', 'Preah Sihanouk', 'Kampot', 'Kep', 'Battambang', 'Mondulkiri', 'Ratanakiri'];
const VEHICLES = [['bus', 'Bus'], ['car', 'Car'], ['motorbike', 'Motorbike'], ['offroad', 'Off-road']];

const chip = (f, v, label, extra = '') => `<button type="button" class="chip" data-f="${f}" data-v="${esc(v)}" aria-pressed="false"${extra}>${label}</button>`;

export function initFilters({ state, CATS, STYLES, PLACES, onChange }) {
  const box = document.getElementById('filters'), fbtn = document.getElementById('fbtn');
  const clearBtn = document.getElementById('clear'), fcount = document.getElementById('fcount');
  const nCat = id => PLACES.filter(p => p.category === id).length;
  const nProv = name => PLACES.filter(p => p.province === name).length;

  box.innerHTML = `
    <div class="fhead"><h2 id="fTitle">Filters</h2><button type="button" class="iconbtn" data-act="close" aria-label="Close filters">&times;</button></div>
    <div class="fbody">
      <fieldset class="fgroup"><legend>Show</legend>
        <div class="seg">${[['all', 'All places'], ['popular', 'Popular'], ['gem', 'Hidden gems']].map(([v, n]) => `<button type="button" data-f="pop" data-v="${v}" aria-pressed="false">${n}</button>`).join('')}</div>
      </fieldset>
      <fieldset class="fgroup"><legend>What</legend><div class="chips">
        ${CATS.map(c => chip('cats', c.id, `<span class="dot"></span>${esc(c.name)} <span class="n">${nCat(c.id)}</span>`, ` style="--c:${esc(c.color)}"`)).join('')}
      </div></fieldset>
      <fieldset class="fgroup"><legend>Only</legend><div class="chips">
        ${chip('season', '1', `In season now`)}${chip('fresh', '1', 'New')}${chip('photo', '1', 'Photo spots')}
      </div></fieldset>
      <button type="button" class="more" aria-expanded="false" aria-controls="fextra">More filters <span class="fcount"></span></button>
      <div class="extra" id="fextra" hidden>
        <fieldset class="fgroup"><legend>Travel style</legend><div class="chips">
          ${STYLES.map(s => chip('styles', s.id, esc(s.name), ` title="${esc(s.description || '')}"`)).join('')}
        </div></fieldset>
        <fieldset class="fgroup"><legend>Reachable by</legend><div class="chips">
          ${VEHICLES.map(([v, n]) => chip('by', v, n)).join('')}
        </div></fieldset>
        <fieldset class="fgroup"><legend>Province</legend><div class="chips">
          ${BIG.map(p => chip('prov', p, esc(p))).join('')}
        </div>
          <label class="sr-only" for="provsel">Province</label>
          <select class="provsel" id="provsel"><option value="">All provinces</option>${PROVINCES.map(p => `<option value="${esc(p)}">${esc(p)} (${nProv(p)})</option>`).join('')}</select>
        </fieldset>
      </div>
    </div>
    <div class="ffoot"><button type="button" class="linkbtn" data-act="clear">Clear filters</button><button type="button" class="btn" data-act="close" id="fshow">Show places</button></div>`;

  const more = box.querySelector('.more'), extra = box.querySelector('#fextra'), sel = box.querySelector('#provsel');
  const moreCount = more.querySelector('.fcount');

  function sync() {
    for (const b of box.querySelectorAll('[data-f]')) {
      const v = state[b.dataset.f];
      const on = Array.isArray(v) ? v.includes(b.dataset.v) : typeof v === 'boolean' ? v : v === b.dataset.v;
      b.setAttribute('aria-pressed', on);
    }
    sel.value = state.prov;
    const n = activeCount(state), nExtra = state.styles.length + state.by.length + !!state.prov;
    fcount.textContent = n || '';
    moreCount.textContent = nExtra || '';
    clearBtn.hidden = !n && !state.q;
  }

  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'close') return close();
    if (b.dataset.act === 'clear') return clear();
    const f = b.dataset.f; if (!f) return;
    const v = b.dataset.v, cur = state[f];
    if (Array.isArray(cur)) state[f] = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
    else if (typeof cur === 'boolean') state[f] = !cur;
    else if (f === 'prov') state.prov = cur === v ? '' : v;
    else state[f] = v;
    if (f === 'cats') { if (state.cats.length === CATS.length) state.cats = []; saveCats(state); }
    changed();
  });
  sel.addEventListener('change', () => { state.prov = sel.value; changed(); });
  more.addEventListener('click', () => {
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', open); extra.hidden = !open;
  });
  function clear() { clearFilters(state); saveCats(state); changed(); }
  clearBtn.addEventListener('click', () => { clear(); document.getElementById('q').value = ''; onChange(); });
  function changed() { sync(); onChange(); }

  // ---- the phone sheet
  const outside = () => document.querySelectorAll('body > header, body > footer, #map, #list, main > section, .phead > :not(#filters)');
  function open() {
    box.classList.add('open');
    fbtn.setAttribute('aria-expanded', 'true');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'fTitle');
    for (const n of outside()) n.inert = true;
    box.querySelector('.iconbtn').focus();
  }
  function close() {
    if (!box.classList.contains('open')) return;
    box.classList.remove('open');
    fbtn.setAttribute('aria-expanded', 'false');
    box.setAttribute('role', 'region'); box.removeAttribute('aria-modal'); box.removeAttribute('aria-labelledby');
    for (const n of outside()) n.inert = false;
    fbtn.focus();
  }
  fbtn.addEventListener('click', () => (box.classList.contains('open') ? close() : open()));
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { e.stopPropagation(); close(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) close(); });

  if (state.styles.length || state.by.length || state.prov) { more.setAttribute('aria-expanded', 'true'); extra.hidden = false; }
  sync();
  return {
    sync,
    /** Open "More filters" when one of its filters is on (used when a shared link sets them). */
    expand() { if (state.styles.length || state.by.length || state.prov) { more.setAttribute('aria-expanded', 'true'); extra.hidden = false; } },
    setCount(n) { box.querySelector('#fshow').textContent = n === 1 ? 'Show 1 place' : `Show ${n} places`; }
  };
}
