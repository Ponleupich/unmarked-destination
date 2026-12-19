// Phones and small tablets: the side panel becomes a bottom sheet over a full-screen map.
// It snaps to three heights: peek (search and count), half, and full.
// Drag the handle, or use it with the keyboard: Enter or Space steps through the heights, arrow keys go up or down.
const SNAPS = ['peek', 'half', 'full'];
const LABEL = { peek: 'Show more of the list', half: 'Show the whole list', full: 'Show more of the map' };
const STATE = { peek: 'Panel lowered.', half: 'Panel half open.', full: 'Panel fully open.' };

export function initSheet({ panel, explore, grab, onChange = () => {} }) {
  const mq = matchMedia('(max-width: 900px)');
  const status = document.getElementById('sheetStatus');
  let snap = 'peek';

  const peekPx = () => parseFloat(getComputedStyle(panel).getPropertyValue('--peek')) || 156;
  const maxPx = () => explore.clientHeight - 8;
  const heightFor = s => (s === 'full' ? maxPx() : s === 'half' ? Math.round(explore.clientHeight * 0.5) : peekPx());

  function apply(h) {
    panel.style.height = Math.max(peekPx(), Math.min(maxPx(), h)) + 'px';
  }
  function set(s, { announce = false } = {}) {
    snap = s;
    panel.dataset.snap = s;
    if (!mq.matches) { panel.style.height = ''; return; }
    apply(heightFor(s));
    grab.setAttribute('aria-label', LABEL[s]);
    if (announce) status.textContent = STATE[s];
    onChange(s);
  }
  const step = d => set(SNAPS[Math.max(0, Math.min(2, SNAPS.indexOf(snap) + d))], { announce: true });

  // Drag the handle
  let start = null;
  grab.addEventListener('pointerdown', e => {
    if (!mq.matches) return;
    start = { y: e.clientY, h: panel.offsetHeight, moved: 0 };
    grab.setPointerCapture(e.pointerId);
    panel.classList.add('dragging');
  });
  grab.addEventListener('pointermove', e => {
    if (!start) return;
    start.moved = Math.max(start.moved, Math.abs(e.clientY - start.y));
    apply(start.h - (e.clientY - start.y));
  });
  const end = e => {
    if (!start) return;
    panel.classList.remove('dragging');
    const moved = start.moved;
    start = null;
    if (moved < 6) return;                     // a tap: the click handler below steps up
    const h = panel.offsetHeight;
    const nearest = SNAPS.reduce((a, b) => (Math.abs(heightFor(b) - h) < Math.abs(heightFor(a) - h) ? b : a));
    set(nearest, { announce: true });
    grab.dataset.dragged = '1';
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
  grab.addEventListener('click', () => {
    if (grab.dataset.dragged) { delete grab.dataset.dragged; return; }
    set(snap === 'full' ? 'peek' : SNAPS[SNAPS.indexOf(snap) + 1], { announce: true });
  });
  grab.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); step(-1); }
  });

  // Keyboard users who tab into the list from the peek height get to see it
  panel.addEventListener('focusin', e => {
    if (mq.matches && snap === 'peek' && e.target.closest('#list, #place')) set('half');
  });

  mq.addEventListener('change', () => set(snap));
  new ResizeObserver(() => set(snap)).observe(explore);
  set('peek');

  return {
    set,
    get: () => snap,
    isSheet: () => mq.matches,
    /** Share of the map's height the sheet covers (0 on desktop), for centring pins above it. */
    cover: () => (mq.matches ? panel.offsetHeight / (explore.clientHeight || 1) : 0)
  };
}
