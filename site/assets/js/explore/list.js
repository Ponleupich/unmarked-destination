// The list of places beside the map.
import { esc } from './util.js';

export function initList({ catOf, onPick }) {
  const box = document.getElementById('list');
  box.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) onPick(b.dataset.id); });
  return {
    render(places, current, q) {
      box.innerHTML = places.length ? places.map(p => `<li><button type="button" data-id="${esc(p.id)}" aria-current="${p.id === current}" style="--c:${esc(catOf[p.category].color)}"><i></i><div><strong>${esc(p.name)}</strong><span>${esc(p.province)}${p.popular ? '' : '<b class="gemtag">Hidden gem</b>'}</span></div><em>${esc(p.visit)}</em></button></li>`).join('')
        : `<li class="empty">No places match “${esc(q)}”. Try a province name such as Kampot, or turn more categories on.</li>`;
    },
    mark(current) { for (const b of box.querySelectorAll('button[data-id]')) b.setAttribute('aria-current', b.dataset.id === current); }
  };
}
