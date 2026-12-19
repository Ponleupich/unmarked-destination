// The place card that opens over the map.
import { longDate } from './util.js';

export function initCard({ catOf, onClose, onPrev, onNext }) {
  const card = document.getElementById('card');
  const $ = id => document.getElementById(id);
  $('close').addEventListener('click', onClose);
  $('prev').addEventListener('click', onPrev);
  $('next').addEventListener('click', onNext);
  return {
    open(p) {
      const c = catOf[p.category];
      card.style.setProperty('--c', c.color);
      $('cMeta').textContent = c.name + (p.popular ? '' : ', hidden gem');
      $('cName').textContent = p.name;
      $('cDesc').textContent = p.description;
      const warn = $('cWarn');
      warn.hidden = !p.advisory;
      warn.textContent = p.advisory ? 'Travel warning: ' + p.advisory.text + ' (checked ' + longDate(p.advisory.checkedOn) + ')' : '';
      $('cProv').textContent = p.province;
      $('cTime').textContent = p.visit;
      $('cLink').href = 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lon;
      card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    },
    close() { card.classList.remove('show'); },
    isOpen: () => card.classList.contains('show')
  };
}
