// Filter controls: category chips and the All / Popular / Hidden gems switch.
import { esc } from './util.js';
import { saveCats } from './state.js';

export function initFilters({ state, CATS, PLACES, onChange }) {
  const chips = document.getElementById('chips'), seg = document.getElementById('seg');
  const all = CATS.map(c => c.id);
  function render() {
    const on = state.cats.length ? state.cats : all;
    chips.innerHTML = CATS.map(c => `<button type="button" class="chip" data-c="${esc(c.id)}" aria-pressed="${on.includes(c.id)}" style="--c:${esc(c.color)}"><i></i>${esc(c.name)} <b>${PLACES.filter(p => p.category === c.id).length}</b></button>`).join('');
    for (const b of seg.children) b.setAttribute('aria-pressed', b.dataset.v === state.pop);
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const c = b.dataset.c;
    let on = new Set(state.cats.length ? state.cats : all);
    if (on.has(c) && on.size === 1) on = new Set(all); else on.has(c) ? on.delete(c) : on.add(c);
    state.cats = on.size === all.length ? [] : [...on];
    saveCats(state);
    render(); onChange();
  });
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.pop = b.dataset.v;
    render(); onChange();
  });
  render();
  return { render };
}
