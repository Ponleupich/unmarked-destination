// Tests for data/affiliates.json and site/assets/js/partners/affiliate.js. Run: node --test tests/partners/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isReady, targetUrl, affiliateHref, affiliateLink, mountAffiliateLinks, LABEL, REL } from '../../site/assets/js/partners/affiliate.js';

const settings = JSON.parse(readFileSync(new URL('../../data/affiliates.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(settings.providers.map(p => [p.id, p]));
const on = (id, extra = {}) => ({ ...byId[id], enabled: true, affiliateId: 'ID 42', ...extra });

// A very small stand-in for the browser DOM, enough for affiliateLink() and mountAffiliateLinks().
class El {
  constructor(tag, doc) { this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.children = []; this.attrs = {}; this.dataset = {}; this.hidden = false; this._text = ''; }
  set textContent(t) { this._text = String(t); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...kids) { this.children.push(...kids); }
  replaceChildren() { this.children = []; this._text = ''; }
  querySelectorAll() { return this.ownerDocument.spots; }
}
const fakeDoc = () => { const d = { spots: [] }; d.createElement = tag => new El(tag, d); d.querySelectorAll = () => d.spots; return d; };

test('the settings file lists the five providers, all switched off', () => {
  assert.deepEqual(Object.keys(byId).sort(), ['12go', 'agoda', 'booking', 'getyourguide', 'klook']);
  for (const p of settings.providers) {
    assert.equal(p.enabled, false, `${p.id} must stay off until the owner joins`);
    assert.equal(p.affiliateId, '', `${p.id} affiliateId must be empty`);
    assert.match(p.disclosure, /^Affiliate link: .*commission/, `${p.id} disclosure`);
    assert.ok(p.domains.length, `${p.id} domains`);
    for (const k of ['search', 'route', 'deepLink']) {
      if (p[k]) assert.match(p[k], /^https:\/\//, `${p.id} ${k} must be https`);
    }
    assert.equal(isReady(p), false);
  }
});

test('nothing is built while a provider is off or has no id', () => {
  assert.equal(affiliateHref(byId.booking, { query: 'Kampot' }), null);
  assert.equal(affiliateHref({ ...byId.agoda, enabled: true }, { url: 'https://www.agoda.com/x' }), null);
  assert.equal(affiliateHref({ ...byId.agoda, affiliateId: '9' }, { url: 'https://www.agoda.com/x' }), null);
  assert.equal(affiliateHref(on('klook'), { query: 'Siem Reap' }), null, 'no param and no deepLink yet');
});

test('param links add the id to a page on the provider\'s own site', () => {
  assert.equal(affiliateHref(on('agoda'), { url: 'https://www.agoda.com/hotel/x.html?checkin=2027-01-02' }),
    'https://www.agoda.com/hotel/x.html?checkin=2027-01-02&cid=ID+42');
  assert.equal(affiliateHref(on('getyourguide'), { query: 'Angkor Wat sunrise' }),
    'https://www.getyourguide.com/s/?q=Angkor+Wat+sunrise&partner_id=ID+42');
  assert.equal(affiliateHref(on('12go', { param: 'z' }), { from: 'Phnom Penh', to: 'Kampot' }),
    'https://12go.asia/en/travel/phnom-penh/kampot?z=ID+42');
});

test('links to other sites, or plain http, are refused', () => {
  assert.equal(affiliateHref(on('agoda'), { url: 'https://evil.example/agoda.com' }), null);
  assert.equal(affiliateHref(on('agoda'), { url: 'https://agoda.com.evil.example/' }), null);
  assert.equal(affiliateHref(on('agoda'), { url: 'http://www.agoda.com/x' }), null);
  assert.equal(affiliateHref(on('agoda'), { url: 'javascript:alert(1)' }), null);
  assert.equal(targetUrl(byId.booking, {}), null);
});

test('network deep links wrap the encoded target page', () => {
  const p = on('booking', { deepLink: 'https://www.awin1.com/cread.php?awinmid=6776&awinaffid={affiliateId}&ued={url}' });
  assert.equal(affiliateHref(p, { query: 'Kep' }),
    'https://www.awin1.com/cread.php?awinmid=6776&awinaffid=ID%2042&ued=' + encodeURIComponent('https://www.booking.com/searchresults.html?ss=Kep'));
});

test('a link element is labelled, sponsored and safe', () => {
  const doc = fakeDoc();
  const el = affiliateLink(doc, on('getyourguide'), { query: 'Kampot' }, 'Tours in Kampot <img>');
  const a = el.children[0];
  assert.equal(a.rel, REL);
  assert.equal(a.rel, 'sponsored noopener');
  assert.equal(a.target, '_blank');
  assert.match(a.textContent, /^Tours in Kampot <img> \(affiliate link to GetYourGuide/);
  assert.equal(el.children[1].className, 'aff-badge');
  assert.equal(el.children[1].textContent, LABEL);
  assert.equal(affiliateLink(doc, byId.getyourguide, { query: 'Kampot' }, 'x'), null);
});

test('mountAffiliateLinks fills only switched-on spots and hides the rest', async () => {
  const doc = fakeDoc();
  const spot = (data) => { const e = doc.createElement('p'); Object.assign(e.dataset, data); e.hidden = true; doc.spots.push(e); return e; };
  const a = spot({ affiliate: 'getyourguide', query: 'Kratie', text: 'Tours in Kratie' });
  const b = spot({ affiliate: 'booking', query: 'Kratie' });
  const c = spot({ affiliate: 'unknown' });
  const shown = await mountAffiliateLinks(doc, { providers: [on('getyourguide'), byId.booking] });
  assert.equal(shown, 1);
  assert.equal(a.hidden, false);
  assert.match(a.textContent, /Tours in Kratie.*Affiliate link Affiliate link: if you book through it, GetYourGuide pays us/);
  assert.equal(b.hidden, true);
  assert.equal(b.children.length, 0);
  assert.equal(c.hidden, true);
});

test('with the real settings no spot shows a link today', async () => {
  const doc = fakeDoc();
  for (const id of Object.keys(byId)) { const e = doc.createElement('p'); e.dataset.affiliate = id; e.dataset.query = 'Kampot'; doc.spots.push(e); }
  assert.equal(await mountAffiliateLinks(doc, { providers: settings.providers }), 0);
});
