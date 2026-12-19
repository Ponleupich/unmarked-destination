// The place panel: everything about one place (or one service), shown in the side panel
// on desktop and in the bottom sheet on phones. All text goes through esc().
import { esc, longDate, MONTHS } from './util.js';
import { inSeason, isNew, accessUnknown } from './state.js';
import { typeLabel, typeIcon } from './icons.js';

// The Pages chat generates site/places/<id>.html. Set to false to hide the "More about this place" link.
export const PLACE_PAGES_LIVE = true;
export const NEARBY_KM = 10;

const SURFACE = { paved: 'paved road', gravel: 'gravel road', dirt: 'dirt road', boat: 'by boat', trail: 'walking trail' };
const VEHICLE = { bus: 'bus', car: 'car', motorbike: 'motorbike', offroad: 'off-road vehicle', bicycle: 'bicycle', boat: 'boat', foot: 'on foot' };
const NEW_TAB = '<span class="sr-only"> (opens in a new tab)</span>';
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : '');
const gmaps = (lat, lon) => 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lon;
const directions = (lat, lon) => 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lon;

/** [11,12,1,2,3,7] → "Nov–Mar, Jul". */
export function monthsText(list) {
  const set = new Set((list || []).filter(m => m >= 1 && m <= 12));
  if (set.size === 12) return 'All year';
  const runs = [];
  for (let m = 1; m <= 12; m++) {
    const prev = m === 1 ? 12 : m - 1;
    if (!set.has(m) || set.has(prev)) continue;
    let end = m;
    while (set.has(end % 12 + 1) && end % 12 + 1 !== m) end = end % 12 + 1;
    runs.push(end === m ? MONTHS[m - 1] : MONTHS[m - 1] + '–' + MONTHS[end - 1]);
  }
  return runs.join(', ');
}

const listText = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
const kmText = d => (d < 0.975 ? Math.round(d * 1000 / 50) * 50 + ' m' : d.toFixed(1) + ' km');

function accessText(p) {
  const surface = SURFACE[p.access?.surface];
  if (accessUnknown(p)) return surface ? `The last stretch is ${surface}. Which vehicles can get there is not yet checked.` : 'Access not yet checked.';
  const by = p.access.vehicles.map(v => VEHICLE[v] || v);
  return (surface ? `The last stretch is ${surface}. ` : '') + `Reachable by ${listText(by)}.`;
}

function gallery(photos) {
  if (!photos?.length) return '';
  return `<div class="gallery" role="group" aria-label="Photos">` + photos.map(ph => {
    const src = safeUrl(ph.sourceUrl);
    const credit = esc(ph.credit) + (ph.license ? ', ' + esc(ph.license === 'own' ? 'own photo' : ph.license) : '');
    return `<figure><img src="${esc(ph.src)}" alt="${esc(ph.alt)}" width="${Number(ph.width) || 1600}" height="${Number(ph.height) || 1067}" loading="lazy" decoding="async">` +
      `<figcaption>${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${credit}${NEW_TAB}</a>` : credit}</figcaption></figure>`;
  }).join('') + '</div>';
}

function nearbyList(nearby) {
  if (!nearby.length) return '';
  return `<section class="psec"><h3>Nearby services</h3><ul class="nearby">` + nearby.map(({ s, d }) =>
    `<li><button type="button" data-svc="${esc(s.id)}"><span class="sicon${s.partner ? ' partner' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${typeIcon(s.type)}"/></svg></span>` +
    `<span><strong>${esc(s.name)}</strong><small>${esc(typeLabel(s.type))}${s.partner ? ' <span class="badge partner">Partner</span>' : ''}</small></span>` +
    `<em>${kmText(d)}</em></button></li>`).join('') +
    `</ul><p class="estimate">Straight-line distances. A partner has a listing agreement with Unmarked Destination.</p></section>`;
}

export function initPanel({ box, catOf, onBack, onPrev, onNext, onAddTrip, onService }) {
  box.addEventListener('click', e => {
    const b = e.target.closest('button, a[data-add]');
    if (!b) return;
    if (b.dataset.act === 'back') onBack();
    else if (b.dataset.act === 'prev') onPrev();
    else if (b.dataset.act === 'next') onNext();
    else if (b.dataset.svc) onService(b.dataset.svc);
    else if (b.dataset.add) { e.preventDefault(); onAddTrip(b.dataset.add); }
  });

  const top = backLabel => `<div class="ptop"><button type="button" class="back" data-act="back">${esc(backLabel)}</button></div>`;
  const report = '<p class="report">Something out of date? <a href="contact.html">Report a change</a></p>';

  function show(html, color) {
    box.innerHTML = html;
    box.style.setProperty('--c', color);
    box.hidden = false;
    box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  }

  return {
    /** Show a place. ctx: { nearby: [{ s, d }], inTrip: boolean, now: Date } */
    place(p, { nearby = [], inTrip = false, now = new Date() } = {}) {
      const c = catOf[p.category] || { name: p.category, color: '#666' };
      const badges = [
        p.popular ? '' : '<span class="badge gem">Hidden gem</span>',
        isNew(p, now) ? '<span class="badge new">New</span>' : '',
        p.bestMonths?.length && inSeason(p, now) ? '<span class="badge season">In season now</span>' : '',
        p.verified ? '' : '<span class="badge unverified">Not yet verified</span>'
      ].join('');
      const adv = p.advisory;
      const advSrc = safeUrl(adv?.source);
      const facts = [
        ['Province', esc(p.province)],
        ['Time to allow', esc(p.visit)],
        p.bestMonths?.length ? ['Best months', esc(monthsText(p.bestMonths))] : null,
        p.fee ? ['Entry fee', esc(p.fee)] : null
      ].filter(Boolean);
      const spots = (p.photoSpots || []).length ? `<section class="psec"><h3>Photo spots</h3><ul class="spots">` + p.photoSpots.map(s =>
        `<li><strong>${esc(s.title)}</strong>${s.bestTime ? `<span class="badge season">${esc(s.bestTime)}</span>` : ''}${s.tip ? `<p>${esc(s.tip)}</p>` : ''}</li>`).join('') + '</ul></section>' : '';
      show(`${top('Back to the list')}
        ${gallery(p.photos)}
        <div class="pbody">
          <p class="meta"><i></i>${esc(c.name)}</p>
          <h2 id="pName" tabindex="-1">${esc(p.name)}</h2>
          ${badges ? `<p class="badges">${badges}</p>` : ''}
          ${adv ? `<div class="advisory" id="cWarn" role="note"><strong><span class="warnmark" aria-hidden="true">!</span> Travel warning</strong><p>${esc(adv.text)}</p><p class="small">Checked ${esc(longDate(adv.checkedOn))}${advSrc ? ` · <a href="${esc(advSrc)}" target="_blank" rel="noopener">Official travel advice${NEW_TAB}</a>` : ''}</p></div>` : ''}
          <p class="desc">${esc(p.description)}</p>
          <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
          ${p.seasonNote ? `<p class="notice"><strong>Season:</strong> ${esc(p.seasonNote)}</p>` : ''}
          <section class="psec"><h3>Getting there</h3><p>${esc(accessText(p))}</p></section>
          ${spots}
          ${nearbyList(nearby)}
          <div class="actions">
            <a class="btn" href="plan.html" data-add="${esc(p.id)}">${inTrip ? '✓ Added to trip' : 'Add to trip'}</a>
            <a class="btn-secondary" href="${directions(p.lat, p.lon)}" target="_blank" rel="noopener">Directions${NEW_TAB}</a>
            <a class="btn-secondary" href="${gmaps(p.lat, p.lon)}" target="_blank" rel="noopener">Open in Google Maps${NEW_TAB}</a>
          </div>
          ${PLACE_PAGES_LIVE ? `<p class="more-link"><a href="places/${encodeURIComponent(p.id)}.html">More about this place</a></p>` : ''}
          <div class="pnav"><button type="button" class="btn-secondary" data-act="prev">Previous place</button><button type="button" class="btn-secondary" data-act="next">Next place</button></div>
          ${report}
        </div>`, c.color);
    },

    /** Show a service (café, stay, rental...). Contact details only as the business published them. */
    service(s, { near = null } = {}) {
      const ct = s.contact || {};
      const links = [
        safeUrl(ct.website) && [ct.website, 'Website'],
        safeUrl(ct.facebook) && [ct.facebook, 'Facebook'],
        ct.whatsapp && ['https://wa.me/' + String(ct.whatsapp).replace(/\D/g, ''), 'WhatsApp'],
        ct.telegram && ['https://t.me/' + String(ct.telegram).replace(/^@/, '').replace(/[^\w]/g, ''), 'Telegram']
      ].filter(Boolean);
      const book = s.booking && safeUrl(s.booking.url);
      const advSrc = safeUrl(s.advisory?.source);
      show(`${top('Back')}
        <div class="pbody">
          <p class="meta"><span class="sicon${s.partner ? ' partner' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${typeIcon(s.type)}"/></svg></span>${esc(typeLabel(s.type))}</p>
          <h2 id="pName" tabindex="-1">${esc(s.name)}</h2>
          <p class="badges">${s.partner ? '<span class="badge partner">Partner</span>' : ''}${s.verified ? '' : '<span class="badge unverified">Not yet verified</span>'}</p>
          ${s.advisory ? `<div class="advisory" role="note"><strong><span class="warnmark" aria-hidden="true">!</span> Travel warning</strong><p>${esc(s.advisory.text)}</p>${s.advisory.checkedOn ? `<p class="small">Checked ${esc(longDate(s.advisory.checkedOn))}${advSrc ? ` · <a href="${esc(advSrc)}" target="_blank" rel="noopener">Official travel advice${NEW_TAB}</a>` : ''}</p>` : ''}</div>` : ''}
          ${s.description ? `<p class="desc">${esc(s.description)}</p>` : ''}
          <dl class="facts"><div><dt>Province</dt><dd>${esc(s.province)}</dd></div>${s.hours ? `<div><dt>Opening hours</dt><dd>${esc(s.hours)}</dd></div>` : ''}${s.priceLevel ? `<div><dt>Price level</dt><dd>${'$'.repeat(Math.min(4, Number(s.priceLevel) || 0))}</dd></div>` : ''}${near ? `<div><dt>Near</dt><dd>${esc(near)}</dd></div>` : ''}</dl>
          ${ct.phone ? `<p>Phone: <a href="tel:${esc(String(ct.phone).replace(/[^\d+]/g, ''))}">${esc(ct.phone)}</a></p>` : ''}
          ${links.length ? `<p class="clinks">${links.map(([u, n]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}${NEW_TAB}</a>`).join('')}</p>` : ''}
          <div class="actions">
            ${book ? `<a class="btn" href="${esc(book)}" target="_blank" rel="sponsored noopener">Book${NEW_TAB}</a>` : ''}
            <a class="btn-secondary" href="${directions(s.lat, s.lon)}" target="_blank" rel="noopener">Directions${NEW_TAB}</a>
            <a class="btn-secondary" href="${gmaps(s.lat, s.lon)}" target="_blank" rel="noopener">Open in Google Maps${NEW_TAB}</a>
          </div>
          ${book ? '<p class="estimate">Affiliate link: we may earn a commission if you book, at no extra cost to you.</p>' : ''}
          ${report}
        </div>`, '#5d6b66');
    },

    hide() { box.hidden = true; box.classList.remove('show'); box.innerHTML = ''; },
    focusTitle() { box.querySelector('#pName')?.focus({ preventScroll: true }); }
  };
}
