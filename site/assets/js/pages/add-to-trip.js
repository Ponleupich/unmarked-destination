// "Add to trip" on place pages (contract in AGENTS.md): add the place id to localStorage['ud.mustSee']
// (a JSON array of ids, no duplicates), then open the trip planner. Without JavaScript the link
// simply opens plan.html.
const KEY = 'ud.mustSee';

function readList() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(x => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
}

document.querySelectorAll('a[data-add-trip]').forEach(link => {
  link.addEventListener('click', event => {
    const id = link.dataset.addTrip;
    if (!id) return;
    try {
      const list = readList();
      if (!list.includes(id)) list.push(id);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) {
      // Storage blocked (private mode): still open the planner, the visitor can pick the place there.
      return;
    }
    const note = document.querySelector('[data-added-note]');
    if (note) {
      note.textContent = 'Added to your trip. Opening the planner…';
      note.hidden = false;
    }
    event.preventDefault();
    window.location.href = link.href;
  });
});
