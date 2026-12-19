// The list of places beside the map.
import { esc } from './util.js';
import { accessUnknown } from './state.js';

export function initList({ catOf, onPick, onClear }) {
  const box = document.getElementById('list');
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.id) onPick(b.dataset.id);
    else if (b.dataset.act === 'clear') onClear();
  });
  return {
    render(places, current, state) {
      if (!places.length) {
        box.innerHTML = `<li class="empty">${state.q ? `No places match “${esc(state.q)}” with these filters.` : 'No places match these filters.'} Try a province name such as Kampot, or clear the filters.<br><button type="button" class="btn-secondary" data-act="clear">Clear filters and search</button></li>`;
        return;
      }
      const showAccess = state.by.length > 0;
      box.innerHTML = places.map(p => `<li><button type="button" data-id="${esc(p.id)}" aria-current="${p.id === current}" style="--c:${esc(catOf[p.category]?.color || '#666')}"><i></i><div><strong>${esc(p.name)}${p.advisory ? '<span class="warnmark" title="Travel warning">!</span><span class="sr-only"> (travel warning)</span>' : ''}</strong><span class="sub">${esc(p.province)}` +
        (p.popular ? '' : '<span class="badge gem">Hidden gem</span>') +
        (showAccess && accessUnknown(p) ? '<span class="badge unverified">Access not yet checked</span>' : '') +
        `</span></div><em>${esc(p.visit)}</em></button></li>`).join('');
    },
    mark(current) { for (const b of box.querySelectorAll('button[data-id]')) b.setAttribute('aria-current', b.dataset.id === current); }
  };
}
