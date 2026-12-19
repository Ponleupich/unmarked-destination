// Affiliate (booking) links, switched off until the owner joins each programme.
// Settings live in data/affiliates.json (copied to site/data/affiliates.json by tools/build_data.py).
// A link is made only when its provider has enabled: true, an affiliateId, and a way to add the id
// (param or deepLink). Every link says "Affiliate link", uses rel="sponsored noopener" and carries
// the provider's disclosure text. Owned by the Partners workstream.
//
// Use from any page (ES module):
//   <p data-affiliate="booking" data-query="Kampot" data-text="Find a place to stay in Kampot" hidden></p>
//   <p data-affiliate="12go" data-from="phnom-penh" data-to="kampot" data-text="Bus and van tickets" hidden></p>
//   <p data-affiliate="agoda" data-url="https://www.agoda.com/..." data-text="See this hotel" hidden></p>
//   import { mountAffiliateLinks } from './assets/js/partners/affiliate.js';
//   mountAffiliateLinks(document, { dataUrl: 'data/affiliates.json' });
// Elements stay hidden and empty while the provider is off. Or call affiliateHref() and affiliateLink() yourself.

export const LABEL = 'Affiliate link';
export const REL = 'sponsored noopener';

export async function loadProviders(dataUrl = 'data/affiliates.json') {
  try {
    const res = await fetch(dataUrl);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.providers) ? data.providers : [];
  } catch (e) {
    return [];
  }
}

export function isReady(p) {
  return Boolean(p && p.enabled === true && String(p.affiliateId || '').trim()
    && (p.param || String(p.deepLink || '').includes('{url}')));
}

function onDomain(p, href) {
  let host;
  try {
    const u = new URL(href);
    if (u.protocol !== 'https:') return false;
    host = u.hostname.toLowerCase();
  } catch (e) { return false; }
  return (p.domains || []).some(d => host === d || host.endsWith('.' + d));
}

const slug = s => String(s || '').trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The page to send people to, before the affiliate id is added. */
export function targetUrl(p, { url, query, from, to } = {}) {
  if (url) return onDomain(p, url) ? url : null;
  if (query && p.search && p.search.includes('{query}')) return p.search.replace('{query}', encodeURIComponent(String(query).trim()));
  if (from && to && p.route) return p.route.replace('{from}', slug(from)).replace('{to}', slug(to));
  return null;
}

/** The full affiliate link, or null when the provider is off or the target is not allowed. */
export function affiliateHref(p, target = {}) {
  if (!isReady(p)) return null;
  const page = targetUrl(p, target);
  if (!page || !onDomain(p, page)) return null;
  const id = encodeURIComponent(String(p.affiliateId).trim());
  if (p.deepLink && p.deepLink.includes('{url}')) {
    return p.deepLink.replace('{affiliateId}', id).replace('{url}', encodeURIComponent(page));
  }
  const u = new URL(page);
  u.searchParams.set(p.param, String(p.affiliateId).trim());
  return u.toString();
}

/** A labelled link element: <span class="aff-link"><a rel="sponsored noopener">text</a><span class="aff-badge">Affiliate link</span></span> */
export function affiliateLink(doc, p, target, text) {
  const href = affiliateHref(p, target);
  if (!href) return null;
  const wrap = doc.createElement('span');
  wrap.className = 'aff-link';
  const a = doc.createElement('a');
  a.href = href;
  a.rel = REL;
  a.target = '_blank';
  a.textContent = text || `Book on ${p.name}`;
  const sr = doc.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = ` (${LABEL.toLowerCase()} to ${p.name}, opens in a new tab)`;
  a.append(sr);
  const badge = doc.createElement('span');
  badge.className = 'aff-badge';
  badge.textContent = LABEL;
  badge.setAttribute('aria-hidden', 'true');
  wrap.append(a, badge);
  return wrap;
}

/** Fill every [data-affiliate] element under root. Returns how many links were shown. */
export async function mountAffiliateLinks(root = document, { providers, dataUrl } = {}) {
  const spots = [...root.querySelectorAll('[data-affiliate]')];
  if (!spots.length) return 0;
  const list = providers || await loadProviders(dataUrl);
  const byId = new Map(list.map(p => [p.id, p]));
  let shown = 0;
  for (const el of spots) {
    const p = byId.get(el.dataset.affiliate);
    const d = el.dataset;
    const link = p && affiliateLink(el.ownerDocument, p, { url: d.url, query: d.query, from: d.from, to: d.to }, d.text);
    el.replaceChildren();
    if (!link) { el.hidden = true; continue; }
    const note = el.ownerDocument.createElement('span');
    note.className = 'aff-note';
    note.textContent = ' ' + (p.disclosure || `${LABEL}: we may earn a commission.`);
    el.append(link, note);
    el.hidden = false;
    shown++;
  }
  return shown;
}
