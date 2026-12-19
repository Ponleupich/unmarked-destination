// Search box with suggestions for places, provinces and services.
// ARIA 1.2 combobox: arrow keys move through the suggestions, Enter picks one, Escape closes them
// (or clears the box when they are already closed). Accents and letter case are ignored.
import { esc, fold } from './util.js';
import { PROVINCES } from './filters.js';

const MAX = { place: 6, prov: 3, svc: 4 };

/** Score how well `name` matches the folded words: 3 starts with, 2 a word starts with, 1 contains, 0 no. */
function score(name, words, extra = '') {
  const n = fold(name), all = n + ' ' + fold(extra);
  if (!words.every(w => all.includes(w))) return 0;
  const q = words.join(' ');
  if (n.startsWith(q)) return 3;
  if (n.split(/[\s,()-]+/).some(part => part.startsWith(words[0]))) return 2;
  return n.includes(words[0]) ? 1.5 : 1;
}

export function initSearch({ input, PLACES, POIS, typeLabel, onInput, onPlace, onProvince, onService }) {
  const box = document.createElement('div');
  box.className = 'suggest';
  box.id = 'suggest';
  box.setAttribute('role', 'listbox');
  box.setAttribute('aria-label', 'Suggestions');
  box.hidden = true;
  input.closest('.search').after(box);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', 'suggest');

  let options = [], active = -1;

  function build() {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    if (!words.length) return close();
    const rank = (items, name, extra) => items.map(x => [x, score(name(x), words, extra(x))]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x);
    const places = rank(PLACES, p => p.name, p => p.province + ' ' + (p.tags || []).join(' ')).slice(0, MAX.place);
    const provs = rank(PROVINCES, p => p, () => '').slice(0, MAX.prov);
    const svcs = rank(POIS, s => s.name, s => typeLabel(s.type) + ' ' + s.province).slice(0, MAX.svc);
    options = [
      ...places.map(p => ({ kind: 'place', id: p.id, label: p.name, sub: p.province })),
      ...provs.map(p => ({ kind: 'prov', id: p, label: p, sub: `${PLACES.filter(x => x.province === p).length} places` })),
      ...svcs.map(s => ({ kind: 'svc', id: s.id, label: s.name, sub: typeLabel(s.type) + ', ' + s.province }))
    ];
    if (!options.length) {
      box.innerHTML = '<p class="sgnone">No suggestions. The list below shows any place that mentions these words.</p>';
    } else {
      const group = (kind, title) => {
        const opts = options.map((o, i) => [o, i]).filter(([o]) => o.kind === kind);
        if (!opts.length) return '';
        return `<div role="group" aria-labelledby="sg-${kind}"><div class="sgh" role="presentation" id="sg-${kind}">${title}</div>` +
          opts.map(([o, i]) => `<div role="option" id="sg-opt-${i}" data-i="${i}" aria-selected="false"><span>${esc(o.label)}</span><small>${esc(o.sub)}</small></div>`).join('') + '</div>';
      };
      box.innerHTML = group('place', 'Places') + group('prov', 'Provinces') + group('svc', 'Services');
    }
    active = -1;
    input.removeAttribute('aria-activedescendant');
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function close() {
    box.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function move(d) {
    if (box.hidden) build();
    if (!options.length) return;
    active = active < 0 ? (d > 0 ? 0 : options.length - 1) : (active + d + options.length) % options.length;
    for (const o of box.querySelectorAll('[role=option]')) o.setAttribute('aria-selected', o.dataset.i == active);
    const el = box.querySelector(`#sg-opt-${active}`);
    input.setAttribute('aria-activedescendant', el.id);
    el.scrollIntoView({ block: 'nearest' });
  }
  function pick(i) {
    const o = options[i]; if (!o) return;
    close();
    input.value = '';
    onInput();
    if (o.kind === 'place') onPlace(o.id);
    else if (o.kind === 'prov') onProvince(o.id);
    else onService(o.id);
  }

  input.addEventListener('input', () => { onInput(); build(); });
  input.addEventListener('focus', () => { if (input.value.trim()) build(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (!box.hidden && active >= 0) pick(active); else close();
    } else if (e.key === 'Escape') {
      if (!box.hidden) { e.stopPropagation(); close(); }
      else if (input.value) { e.stopPropagation(); input.value = ''; onInput(); }
    } else if (e.key === 'Tab') close();
  });
  // mousedown, not click, so the input keeps focus and the choice wins over blur
  box.addEventListener('mousedown', e => {
    const o = e.target.closest('[role=option]');
    e.preventDefault();
    if (o) pick(Number(o.dataset.i));
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
  return { close };
}
