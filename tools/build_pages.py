"""Build the static place, province and guide pages, the season calendar and the sitemap.

Run from the repository root, after tools/build_data.py:

    python3 tools/build_pages.py              # every page, then site/sitemap.xml
    python3 tools/build_pages.py --sitemap    # only site/sitemap.xml (after another chat adds a page)

What it reads:
    data/places.json, data/pois.json, data/categories.json, data/styles.json   (the map data)
    data/provinces.json      intros and "getting there" for the 25 provinces
    data/trips.json          ready-made trips, once the Trip planner adds them (optional)
    site/data/geo.js         the Cambodia outline, for the small location maps (drawn here, no Google request)
    tools/templates/         base.html, place.html, province.html, content.html, guides/*.html, seasons.html

What it writes (all generated, never edit by hand, commit the output):
    site/places/<id>.html and site/places/index.html
    site/provinces/<slug>.html and site/provinces/index.html
    site/guides/<slug>.html and site/guides/index.html
    site/seasons.html
    site/sitemap.xml         every public page in site/ (skips 404.html and pages marked noindex)

Running it twice gives the same files: dates come from the data ("updatedOn") or from git, never from today.
Pages it no longer generates (a place that was removed) are deleted from site/places/ and site/provinces/.
Standard library only.
"""
import argparse, html, json, math, re, subprocess, sys
from datetime import date
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
SITE = ROOT / 'site'
TPL = ROOT / 'tools' / 'templates'
BASE_URL = 'https://unmarkeddestination.com'
EMAIL = 'hello@unmarkeddestination.com'
OG_DEFAULT = BASE_URL + '/assets/img/og/default.png'
OG_DEFAULT_ALT = 'Unmarked Destination: a map guide to Cambodia'

MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
          'October', 'November', 'December']
VEHICLE_NAMES = {'bus': 'bus', 'car': 'car', 'motorbike': 'motorbike', 'offroad': 'off-road vehicle',
                 'bicycle': 'bicycle', 'boat': 'boat', 'foot': 'on foot'}
SURFACE_NAMES = {'paved': 'Paved road', 'gravel': 'Gravel road', 'dirt': 'Dirt road', 'boat': 'By boat',
                 'trail': 'Walking or riding trail'}
POI_NAMES = {'cafe': 'Café', 'restaurant': 'Restaurant', 'hotel': 'Hotel', 'guesthouse': 'Guesthouse',
             'rental-motorbike': 'Motorbike rental', 'rental-car': 'Car rental', 'rental-offroad': 'Off-road rental',
             'rental-bicycle': 'Bicycle rental', 'fuel': 'Fuel', 'rest-stop': 'Rest stop', 'atm': 'ATM',
             'clinic': 'Clinic', 'hospital': 'Hospital', 'boat-pier': 'Boat pier', 'bus-station': 'Bus station',
             'border': 'Border crossing', 'airport': 'Airport'}
# Province names in site/data/geo.js (Natural Earth spellings) -> the 25 names in docs/DATA.md.
# Tbong Khmum has no outline of its own there (it was part of Kampong Cham until 2013).
GEO_NAMES = {'Rôtânôkiri': 'Ratanakiri', 'Môndól Kiri': 'Mondulkiri', 'Krâchéh': 'Kratie', 'Kâmpóng Cham': 'Kampong Cham',
             'Svay Rieng': 'Svay Rieng', 'Prey Vêng': 'Prey Veng', 'Kândal': 'Kandal', 'Takêv': 'Takeo', 'Kâmpôt': 'Kampot',
             'Otdar Mean Chey': 'Oddar Meanchey', 'Preah Vihéar': 'Preah Vihear', 'Siemréab': 'Siem Reap',
             'Bântéay Méanchey': 'Banteay Meanchey', 'Kaôh Kong': 'Koh Kong', 'Pouthisat': 'Pursat',
             'Batdâmbâng': 'Battambang', 'Krong Pailin': 'Pailin', 'Stœng Trêng': 'Stung Treng',
             'Krong Preah Sihanouk': 'Preah Sihanouk', 'Kep': 'Kep', 'Kâmpóng Chhnang': 'Kampong Chhnang',
             'Kâmpóng Thum': 'Kampong Thom', 'Kâmpóng Spœ': 'Kampong Speu', 'Phnom Penh': 'Phnom Penh'}
NEARBY_KM, NEARBY_MAX = 50, 6
# Friendly names for sources given only as a URL
SOURCE_NAMES = {'gov.uk': 'UK government travel advice (GOV.UK)', 'smartraveller.gov.au': 'Australian government, Smartraveller',
                'travel.state.gov': 'US Department of State', 'travel.gc.ca': 'Government of Canada, travel advice',
                'whc.unesco.org': 'UNESCO World Heritage Centre', 'en.wikipedia.org': 'Wikipedia',
                'wikidata.org': 'Wikidata', 'commons.wikimedia.org': 'Wikimedia Commons'}
SERVICES_KM, SERVICES_MAX = 25, 8


# ---------------------------------------------------------------- small helpers
def esc(value):
    return html.escape(str(value), quote=True)


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def long_date(iso):
    d = date.fromisoformat(iso)
    return f'{d.day} {MONTHS[d.month - 1]} {d.year}'


def load_json(path, default=None):
    if not path.is_file():
        return default
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def render(template, **values):
    """Fill {{name}} slots. Every slot must have a value, so a typo fails loudly."""
    def fill(m):
        key = m.group(1)
        if key not in values:
            sys.exit(f'build_pages: template slot {{{{{key}}}}} has no value')
        return str(values[key])
    return re.sub(r'\{\{(\w+)\}\}', fill, template)


def template(name):
    return (TPL / name).read_text(encoding='utf-8')


def km_between(a, b):
    r = 6371.0
    la1, la2 = math.radians(a['lat']), math.radians(b['lat'])
    dla, dlo = la2 - la1, math.radians(b['lon'] - a['lon'])
    h = math.sin(dla / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dlo / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def month_ranges(months):
    """[11, 12, 1, 2, 3] -> 'November to March'; [1, 2, 6] -> 'January to February, June'."""
    ms = sorted(set(m for m in months if 1 <= m <= 12))
    if not ms or len(ms) == 12:
        return ''
    runs, run = [], [ms[0]]
    for m in ms[1:]:
        if m == run[-1] + 1:
            run.append(m)
        else:
            runs.append(run)
            run = [m]
    runs.append(run)
    if len(runs) > 1 and runs[0][0] == 1 and runs[-1][-1] == 12:     # wrap round the new year
        runs[0] = runs.pop() + runs[0]
    return ', '.join(MONTHS[r[0] - 1] if len(r) == 1 else f'{MONTHS[r[0] - 1]} to {MONTHS[r[-1] - 1]}' for r in runs)


def trim(text, limit=158):
    """Shorten to whole sentences, or whole words with an ellipsis, for meta descriptions."""
    text = ' '.join(str(text).split())
    if len(text) <= limit:
        return text
    sentences = re.split(r'(?<=[.!?])\s+', text)
    out = ''
    for s in sentences:
        if len(out) + len(s) + (1 if out else 0) > limit:
            break
        out = (out + ' ' + s).strip()
    if out:
        return out
    return text[:limit - 1].rsplit(' ', 1)[0].rstrip(',;:') + '…'


def pick_title(*candidates, limit=60):
    for c in candidates:
        if c and len(c) <= limit:
            return c
    return candidates[-1]


def jsonld(*objects):
    out = ''
    for obj in objects:
        text = json.dumps(obj, ensure_ascii=False, indent=1).replace('</', '<\\/')
        out += f'<script type="application/ld+json">\n{text}\n</script>\n'
    return out


def abs_url(path):
    """Site path ('places/angkor-wat.html', 'guides/index.html') -> the public address Cloudflare serves."""
    if path == 'index.html':
        return BASE_URL + '/'
    if path.endswith('/index.html'):
        return f'{BASE_URL}/{path[:-len("index.html")]}'
    return f'{BASE_URL}/{path[:-5] if path.endswith(".html") else path}'


def report_link(label, path):
    subject = f'Report a change: {label} ({path})'
    return f'mailto:{EMAIL}?subject=' + quote(subject)


def nav_html(root, current=''):
    items = [('index.html', 'Explore'), ('plan.html', 'Plan a trip'), ('offroad.html', 'Off-road'),
             ('guides/index.html', 'Guides'), ('partners.html', 'For businesses'), ('about.html', 'About')]
    return ''.join(f'<a href="{root}{href}"' + (' aria-current="page"' if href == current else '') + f'>{text}</a>'
                   for href, text in items)


def breadcrumbs(root, trail):
    """trail: [(label, href or None)], the last one is the current page."""
    parts = []
    for i, (label, href) in enumerate(trail):
        if i == len(trail) - 1:
            parts.append(f'<li><span aria-current="page">{esc(label)}</span></li>')
        else:
            parts.append(f'<li><a href="{root}{href}">{esc(label)}</a></li>')
    return f'<nav class="crumbs" aria-label="Breadcrumb"><ol>{"".join(parts)}</ol></nav>'


def breadcrumb_ld(trail):
    """trail: [(label, site path)]"""
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': label, 'item': abs_url(path)}
        for i, (label, path) in enumerate(trail)]}


def page(*, root, path, title, description, body, og_title=None, og_type='website', og_image=None,
         og_image_alt=None, ld=(), nav_current='', scripts='', head_extra=''):
    return render(template('base.html'), root=root, title=esc(title), description=esc(description),
                  canonical=abs_url(path), og_type=og_type, og_title=esc(og_title or title),
                  og_image=esc(og_image or OG_DEFAULT), og_image_alt=esc(og_image_alt or OG_DEFAULT_ALT),
                  jsonld=jsonld(*ld), head_extra=head_extra, nav=nav_html(root, nav_current), body=body,
                  scripts=scripts)


# ---------------------------------------------------------------- the drawn location maps
class Geo:
    """The Cambodia outline from site/data/geo.js, projected exactly like the home page's drawn map."""

    def __init__(self):
        text = (SITE / 'data' / 'geo.js').read_text(encoding='utf-8')
        g = json.loads(text[text.index('{'):].rstrip().rstrip(';'))
        self.g = g
        self.W, self.H = g['W'], g['H']
        self.country = self.parse(g['country'])
        self.lakes = self.parse(g['lakes'])
        self.provinces = {GEO_NAMES.get(p['n'], p['n']): self.parse(p['d']) for p in g['provinces']}

    def proj(self, lat, lon):
        g = self.g
        return (lon - g['L0']) * g['K'] * g['S'], (g['A1'] - lat) * g['S']

    @staticmethod
    def parse(d):
        rings = []
        for part in re.findall(r'M[^M]+', d):
            pts = [(float(x), float(y)) for x, y in re.findall(r'(-?[\d.]+),(-?[\d.]+)', part)]
            if len(pts) > 1:
                rings.append(pts)
        return rings

    @staticmethod
    def simplify(pts, tol):
        """Douglas-Peucker: drop points closer than tol to the line, so small maps stay small."""
        if len(pts) < 3:
            return pts
        keep = [False] * len(pts)
        keep[0] = keep[-1] = True
        stack = [(0, len(pts) - 1)]
        while stack:
            a, b = stack.pop()
            (x1, y1), (x2, y2) = pts[a], pts[b]
            dx, dy = x2 - x1, y2 - y1
            norm = math.hypot(dx, dy) or 1e-9
            best, idx = 0.0, None
            for i in range(a + 1, b):
                x0, y0 = pts[i]
                dist = abs(dy * x0 - dx * y0 + x2 * y1 - y2 * x1) / norm if (dx or dy) else math.hypot(x0 - x1, y0 - y1)
                if dist > best:
                    best, idx = dist, i
            if idx is not None and best > tol:
                keep[idx] = True
                stack += [(a, idx), (idx, b)]
        return [p for p, k in zip(pts, keep) if k]

    def path(self, rings, tol, min_size=0):
        out = []
        for ring in rings:
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]
            if max(xs) - min(xs) < min_size and max(ys) - min(ys) < min_size:
                continue                                   # skip specks of islands smaller than a pixel
            pts = self.simplify(ring, tol)
            if len(pts) < 3:
                continue
            out.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
        return ''.join(out)

    def bbox(self, rings):
        xs = [x for r in rings for x, _ in r]
        ys = [y for r in rings for _, y in r]
        return min(xs), min(ys), max(xs), max(ys)


PIN = 'M0 0C-2-7-9-11-9-18a9 9 0 0 1 18 0c0 7-7 11-9 18z'


def pin_svg(x, y, scale, color, label=None, href=None):
    g = (f'<g class="pin" transform="translate({x:.1f},{y:.1f}) scale({scale:.3f})" style="--c:{color}">'
         f'<path d="{PIN}"/><circle cy="-18" r="3.6"/></g>')
    if href:
        return f'<a href="{href}" aria-label="{esc(label)}">{g}<title>{esc(label)}</title></a>'
    return g


def country_map(geo, place, color):
    """Whole-country map with the place's province shaded and one pin."""
    tol = 1.2
    prov = geo.provinces.get(place['province'])
    x, y = geo.proj(place['lat'], place['lon'])
    label = f'Map of Cambodia showing where {place["name"]} is, in {place["province"]} province'
    parts = [f'<svg class="geo" viewBox="0 0 {geo.W} {geo.H:.0f}" role="img" aria-label="{esc(label)}">',
             f'<path class="land" d="{geo.path(geo.country, tol, 3)}"/>']
    if prov:
        parts.append(f'<path class="hl" d="{geo.path(prov, tol, 3)}"/>')
    parts.append(f'<path class="lake" d="{geo.path(geo.lakes, tol)}"/>')
    parts.append(pin_svg(x, y, 2.4, color))
    parts.append('</svg>')
    return ''.join(parts)


def province_map(geo, name, places, cat_color, root):
    """Zoomed map of one province with its neighbours and a linked pin for each place."""
    rings = geo.provinces.get(name)
    pts = [geo.proj(p['lat'], p['lon']) for p in places]
    if rings:
        x0, y0, x1, y1 = geo.bbox(rings)
    else:
        x0, y0, x1, y1 = geo.W, geo.H, 0, 0
    for x, y in pts:                                      # islands and places outside the outline
        x0, y0, x1, y1 = min(x0, x), min(y0, y), max(x1, x), max(y1, y)
    if x1 <= x0:
        x0, y0, x1, y1 = 0, 0, geo.W, geo.H
    w, h = x1 - x0, y1 - y0
    side = max(w, h * 1.0, 60) * 1.18                     # square-ish view with a margin
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    vx, vy, vw, vh = cx - side / 2, cy - side / 2, side, side
    scale = side / 1000
    tol = max(0.25, 1.0 * scale)
    out = [f'<svg class="geo" viewBox="{vx:.1f} {vy:.1f} {vw:.1f} {vh:.1f}" role="group" '
           f'aria-label="{esc("Map of " + name + " with " + str(len(places)) + " places")}">',
           f'<path class="land" d="{geo.path(geo.country, tol)}"/>']
    for other, other_rings in sorted(geo.provinces.items()):
        cls = 'hl' if other == name else 'prov'
        out.append(f'<path class="{cls}" d="{geo.path(other_rings, tol)}"/>')
    out.append(f'<path class="lake" d="{geo.path(geo.lakes, tol)}"/>')
    for p, (x, y) in sorted(zip(places, pts), key=lambda t: t[1][1]):
        out.append(pin_svg(x, y, 1.6 * scale * 2.2, cat_color(p), p['name'], f'{root}places/{p["id"]}.html'))
    out.append('</svg>')
    return ''.join(out)


# ---------------------------------------------------------------- shared bits of HTML
def photo_block(place, root, color, cat_name):
    photos = place.get('photos') or []
    if not photos:
        return (f'<figure class="ph" style="--c:{color}"><div class="ph-art" aria-hidden="true"></div>'
                f'<figcaption>No photo yet. Have one you took here? '
                f'<a href="{esc(report_link(place["name"] + " (photo)", "places/" + place["id"]))}">Send it to us</a>.</figcaption></figure>')
    out = ['<div class="gallery">']
    for i, ph in enumerate(photos):
        credit = esc(ph.get('credit', ''))
        lic = esc(ph.get('license', ''))
        if ph.get('sourceUrl'):
            credit = f'<a href="{esc(ph["sourceUrl"])}" rel="noopener">{credit}</a>'
        size = ''
        if ph.get('width') and ph.get('height'):
            size = f' width="{int(ph["width"])}" height="{int(ph["height"])}"'
        loading = '' if i == 0 else ' loading="lazy"'
        out.append(f'<figure class="photo"><img src="{root}{esc(ph["src"])}" alt="{esc(ph.get("alt", ""))}"{size}{loading} decoding="async">'
                   f'<figcaption>Photo: {credit}{", " + lic if lic else ""}</figcaption></figure>')
    out.append('</div>')
    return ''.join(out)


def card(place, root, cat, extra=''):
    color = cat['color'] if cat else '#888'
    photos = place.get('photos') or []
    if photos:
        img = f'<img src="{root}{esc(photos[0]["src"])}" alt="" loading="lazy" decoding="async">'
    else:
        img = f'<div class="ph-thumb" style="--c:{color}" aria-hidden="true"></div>'
    badges = ''
    if not place.get('popular'):
        badges += ' <span class="badge gem">Hidden gem</span>'
    if place.get('advisory'):
        badges += ' <span class="badge warn">Travel warning</span>'
    facts = esc(cat['name'] if cat else '') + (f' · {esc(place["visit"])}' if place.get('visit') else '')
    return (f'<li class="card">{img}<div class="body"><h3><a href="{root}places/{place["id"]}.html">{esc(place["name"])}</a></h3>'
            f'<p>{facts}{extra}</p>{"<p>" + badges.strip() + "</p>" if badges else ""}</div></li>')


def sources_block(sources, checked=None, heading='Sources'):
    items = []
    for s in sources or []:
        if isinstance(s, str):
            s = {'url': s}
        url = s.get('url', '')
        host = re.sub(r'^https?://(www\.)?', '', url).split('/')[0]
        name = s.get('name') or SOURCE_NAMES.get(host, host)
        if not s.get('name') and host.endswith('wikipedia.org') and '/wiki/' in url:
            name = 'Wikipedia: ' + unquote(url.split('/wiki/', 1)[1]).replace('_', ' ')
        note = f' {esc(s["note"])}' if s.get('note') else ''
        if url:
            items.append(f'<li><a href="{esc(url)}" rel="noopener">{esc(name)}</a>{note}</li>')
        else:
            items.append(f'<li>{esc(name)}{note}</li>')
    if not items:
        return ''
    when = f'<p class="checked">Checked on {long_date(checked)}.</p>' if checked else ''
    return f'<section class="sources"><h2>{esc(heading)}</h2><ul>{"".join(items)}</ul>{when}</section>'


def advisory_block(adv):
    if not adv:
        return ''
    src = adv.get('source', '')
    link = f' <a href="{esc(src)}" rel="noopener">Read the official advice</a>.' if src else ''
    when = f' Checked on {long_date(adv["checkedOn"])}.' if adv.get('checkedOn') else ''
    return f'<div class="notice warn" role="note"><strong>Travel warning.</strong> {esc(adv.get("text", ""))}{link}{when}</div>'


def unverified_badge():
    return '<span class="badge unverified" title="We have not yet checked this place on the ground or against an official source.">Not yet verified</span>'


# ---------------------------------------------------------------- the site model
class Site:
    def __init__(self):
        self.places = sorted(load_json(DATA / 'places.json', []), key=lambda p: p['id'])
        self.pois = sorted(load_json(DATA / 'pois.json', []), key=lambda p: p['id'])
        self.cats = {c['id']: c for c in load_json(DATA / 'categories.json', [])}
        self.styles = {s['id']: s for s in load_json(DATA / 'styles.json', [])}
        self.provinces = {p['name']: p for p in load_json(DATA / 'provinces.json', [])}
        trips = load_json(DATA / 'trips.json', [])
        self.trips = trips if isinstance(trips, list) else trips.get('trips', [])
        self.by_id = {p['id']: p for p in self.places}
        self.geo = Geo()
        # a province gets a page once it has at least one place and an entry in data/provinces.json
        self.with_pages = sorted({p['province'] for p in self.places if p['province'] in self.provinces})
        self.skipped = sorted(set(self.provinces) - set(self.with_pages))

    def cat(self, place):
        return self.cats.get(place.get('category'))

    def color(self, place):
        c = self.cat(place)
        return c['color'] if c else '#888888'

    def province_link(self, root, name):
        if name in self.with_pages:
            return f'<a href="{root}provinces/{self.provinces[name]["slug"]}.html">{esc(name)}</a>'
        return esc(name)


# ---------------------------------------------------------------- place pages
def place_title(p):
    name, prov = p['name'], p['province']
    with_prov = prov not in name and name not in prov
    return pick_title(f'{name}, {prov}, Cambodia | Unmarked Destination' if with_prov else '',
                      f'{name}, {prov} | Unmarked Destination' if with_prov else '',
                      f'{name}, Cambodia | Unmarked Destination',
                      f'{name} | Unmarked Destination', name)


def facts_list(site, p, root):
    cat = site.cat(p)
    rows = [('Province', site.province_link(root, p['province'])),
            ('Type of place', esc(cat['name']) if cat else 'Not set')]
    rows.append(('Time to allow', esc(p['visit']) if p.get('visit') else 'Not yet known'))
    best = month_ranges(p.get('bestMonths') or [])
    rows.append(('Best months', esc(best) if best else 'Any time, or not yet known'))
    if p.get('seasonNote'):
        rows.append(('Season', esc(p['seasonNote'])))
    acc = p.get('access') or {}
    vehicles = [VEHICLE_NAMES.get(v, v) for v in acc.get('vehicles') or []]
    if vehicles or acc.get('surface'):
        bits = []
        if acc.get('surface'):
            bits.append(SURFACE_NAMES.get(acc['surface'], acc['surface']) + '.')
        if vehicles:
            bits.append('Reachable by ' + ', '.join(vehicles) + '.')
        rows.append(('Getting there', esc(' '.join(bits))))
    else:
        rows.append(('Getting there', 'Access not yet checked. Ordinary roads are likely; ask locally before you set off.'))
    styles = [site.styles[s]['name'] for s in p.get('styles') or [] if s in site.styles]
    if styles:
        rows.append(('Good for', esc(', '.join(styles))))
    if p.get('fee'):
        rows.append(('Entry fee', esc(p['fee'])))
    return '<dl class="facts">' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in rows) + '</dl>'


def photo_spots_block(p):
    spots = p.get('photoSpots') or []
    if not spots:
        return ''
    items = []
    for s in spots:
        when = f' <span class="when">Best: {esc(s["bestTime"])}</span>' if s.get('bestTime') else ''
        tip = f'<br>{esc(s["tip"])}' if s.get('tip') else ''
        items.append(f'<li><strong>{esc(s.get("title", "Photo spot"))}</strong>{when}{tip}</li>')
    return f'<h2>Photo spots</h2><ul class="spots">{"".join(items)}</ul>'


def nearby_block(site, p, root):
    near = sorted(((km_between(p, q), q) for q in site.places if q['id'] != p['id']), key=lambda t: (t[0], t[1]['id']))
    near = [(d, q) for d, q in near if d <= NEARBY_KM][:NEARBY_MAX]
    if not near:
        return ''
    cards = ''.join(card(q, root, site.cat(q), f' · about {max(1, round(d))} km') for d, q in near)
    return (f'<h2>Nearby places</h2><p class="estimate">Distances are in a straight line. By road it is usually further.</p>'
            f'<ul class="grid cards">{cards}</ul>')


def services_block(site, p, root):
    near = sorted(((km_between(p, s), s) for s in site.pois), key=lambda t: (t[0], t[1]['id']))
    near = [(d, s) for d, s in near if d <= SERVICES_KM][:SERVICES_MAX]
    if not near:
        return ''
    items = []
    for d, s in near:
        name = esc(s['name'])
        if (SITE / 'local' / f'{s["id"]}.html').is_file():
            name = f'<a href="{root}local/{s["id"]}.html">{name}</a>'
        badges = ''
        if s.get('partner'):
            badges += ' <span class="badge partner">Partner</span>'
        if not s.get('verified'):
            badges += ' ' + unverified_badge()
        items.append(f'<li><strong>{name}</strong>{badges}<br><span class="estimate">{esc(POI_NAMES.get(s.get("type"), s.get("type", "")))} · about {max(1, round(d))} km</span></li>')
    return f'<h2>Services nearby</h2><ul class="services">{"".join(items)}</ul>'


def build_place(site, p, descriptions):
    root = '../'
    path = f'places/{p["id"]}.html'
    cat = site.cat(p)
    cat_name = cat['name'] if cat else 'Place'
    desc = trim(p.get('description') or f'{p["name"]} in {p["province"]}, Cambodia.')
    if desc in descriptions:
        desc = trim(f'{p["name"]}, {p["province"]}: {p.get("description", "")}')
    descriptions.add(desc)
    prov_path = (f'provinces/{site.provinces[p["province"]]["slug"]}.html' if p['province'] in site.with_pages else None)
    trail = [('Home', 'index.html')] + ([(p['province'], prov_path)] if prov_path else []) + [(p['name'], path)]
    crumbs = breadcrumbs(root, [(label, href) for label, href in trail])
    badges = '<span class="badge popular">Popular</span>' if p.get('popular') else '<span class="badge gem">Hidden gem</span>'
    if not p.get('verified'):
        badges += ' ' + unverified_badge()
    lat, lon = p['lat'], p['lon']
    gmaps = f'https://www.google.com/maps/search/?api=1&query={lat},{lon}'
    attraction = {'@context': 'https://schema.org', '@type': 'TouristAttraction', 'name': p['name'],
                  'description': p.get('description', ''), 'url': abs_url(path),
                  'geo': {'@type': 'GeoCoordinates', 'latitude': lat, 'longitude': lon},
                  'address': {'@type': 'PostalAddress', 'addressRegion': p['province'], 'addressCountry': 'KH'}}
    photos = p.get('photos') or []
    if photos:
        attraction['image'] = [f'{BASE_URL}/{ph["src"]}' for ph in photos]
    body = render(template('place.html'), root=root, id=p['id'], name=esc(p['name']), breadcrumbs=crumbs,
                  kicker=f'{esc(cat_name)} in {esc(p["province"])}, Cambodia', badges=badges,
                  advisory=advisory_block(p.get('advisory')), photos=photo_block(p, root, site.color(p), cat_name),
                  description=esc(p.get('description', '')), gmaps=esc(gmaps), facts=facts_list(site, p, root),
                  photo_spots=photo_spots_block(p), nearby=nearby_block(site, p, root),
                  services=services_block(site, p, root), sources=sources_block(p.get('sources')),
                  updated=long_date(p['updatedOn']), report=esc(report_link(p['name'], path)),
                  map=country_map(site.geo, p, site.color(p)),
                  map_caption=f'{esc(p["name"])} in {site.province_link(root, p["province"])}. '
                              f'<a href="{root}index.html#{p["id"]}">See it on the big map</a>.')
    og_image = f'{BASE_URL}/{photos[0]["src"]}' if photos else None
    return page(root=root, path=path, title=place_title(p), description=desc, body=body,
                og_title=f'{p["name"]}, {p["province"]}', og_image=og_image,
                og_image_alt=photos[0].get('alt') if photos else None,
                ld=[attraction, breadcrumb_ld(trail)],
                scripts=f'<script type="module" src="{root}assets/js/pages/add-to-trip.js"></script>\n')


def build_places_index(site):
    root = '../'
    path = 'places/index.html'
    groups = []
    for cid, cat in site.cats.items():
        items = [p for p in site.places if p.get('category') == cid]
        if not items:
            continue
        items.sort(key=lambda p: (not p.get('popular'), p['name']))
        groups.append(f'<h2 id="{esc(cid)}">{esc(cat["name"])}</h2><ul class="grid cards">'
                      + ''.join(card(p, root, cat, f' · {esc(p["province"])}') for p in items) + '</ul>')
    body = render(template('content.html'), h1='All places', breadcrumbs=breadcrumbs(root, [('Home', 'index.html'), ('All places', path)]),
                  lead=f'Every one of the {len(site.places)} places on our map of Cambodia, from Angkor to river islands most visitors never reach.',
                  body=''.join(groups), sources='', updated_line='Places marked "Hidden gem" are ones most visitors have not heard of yet.',
                  report=esc(report_link('All places', path)))
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Places in Cambodia',
          'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': abs_url(f'places/{p["id"]}.html'), 'name': p['name']}
                              for i, p in enumerate(sorted(site.places, key=lambda p: p['name']))]}
    return page(root=root, path=path, title='All places to visit in Cambodia | Unmarked Destination',
                description=f'All {len(site.places)} places on the Unmarked Destination map of Cambodia: temples, nature, beaches, towns and markets, popular sights and hidden gems.',
                body=body, ld=[ld, breadcrumb_ld([('Home', 'index.html'), ('All places', path)])])


# ---------------------------------------------------------------- province pages
def build_province(site, name):
    root = '../'
    prov = site.provinces[name]
    path = f'provinces/{prov["slug"]}.html'
    places = [p for p in site.places if p['province'] == name]
    popular = sorted([p for p in places if p.get('popular')], key=lambda p: p['name'])
    gems = sorted([p for p in places if not p.get('popular')], key=lambda p: p['name'])
    trail = [('Home', 'index.html'), ('Provinces', 'provinces/index.html'), (name, path)]

    intro = ''.join(('<p class="intro">' if i == 0 else '<p>') + esc(t) + '</p>' for i, t in enumerate(prov.get('intro') or []))
    sections = []
    if popular:
        sections.append('<h2>Popular places</h2><ul class="grid cards">' +
                        ''.join(card(p, root, site.cat(p)) for p in popular) + '</ul>')
    if gems:
        sections.append('<h2>Hidden gems</h2><ul class="grid cards">' +
                        ''.join(card(p, root, site.cat(p)) for p in gems) + '</ul>')
    bases = sorted({p['id']: p for p in places if 'base-town' in (p.get('tags') or [])}.values(), key=lambda p: p['name'])
    if not bases:
        bases = sorted([p for p in places if p.get('category') == 'city'], key=lambda p: p['name'])
    if bases:
        stay = ('<h2>Where to stay</h2><p>Towns and islands in ' + esc(name) + ' with places to stay, good as a base for day trips:</p><ul>' +
                ''.join(f'<li><a href="{root}places/{b["id"]}.html">{esc(b["name"])}</a>: {esc(trim(b.get("description", ""), 120))}</li>' for b in bases) +
                '</ul><p class="estimate">Partner guesthouses and hotels will be listed here soon.</p>')
    elif prov.get('capital'):
        stay = (f'<h2>Where to stay</h2><p>The provincial town, {esc(prov["capital"])}, is the usual base. '
                'Partner guesthouses and hotels will be listed here soon.</p>')
    else:
        stay = ''
    getting = ''
    if prov.get('gettingThere'):
        getting = '<h2>Getting there</h2>' + ''.join(f'<p>{esc(t)}</p>' for t in prov['gettingThere'])
        getting += f'<p>More in our guide to <a href="{root}guides/getting-around.html">getting between cities</a>.</p>' if (TPL / 'guides' / 'getting-around.html').is_file() else ''
    ids = {p['id'] for p in places}
    trips = [t for t in site.trips if ids & {i for day in t.get('stops', []) for i in (day if isinstance(day, list) else [day])}]
    trips_html = ''
    if trips:
        items = []
        for t in sorted(trips, key=lambda t: t.get('id', '')):
            href = f'{root}trips/{t["id"]}.html' if (SITE / 'trips' / f'{t["id"]}.html').is_file() else f'{root}plan.html'
            label = t.get('title') or t.get('name') or t.get('id')
            sub = f' <span class="estimate">{esc(t["summary"])}</span>' if t.get('summary') else ''
            items.append(f'<li><a href="{href}">{esc(label)}</a>{sub}</li>')
        trips_html = '<h2>Ready-made trips</h2><ul>' + ''.join(items) + '</ul>'
    kicker = f'Province of Cambodia. Provincial town: {esc(prov["capital"])}.' if prov.get('capital') and prov['capital'] != name else 'Capital of Cambodia.' if name == 'Phnom Penh' else 'Province of Cambodia.'
    adv = prov.get('advisory')
    body = render(template('province.html'), root=root, name=esc(name), breadcrumbs=breadcrumbs(root, trail), kicker=kicker,
                  advisory=advisory_block(adv), intro=intro, places=''.join(sections), stay=stay, getting_there=getting,
                  trips=trips_html, sources=sources_block(prov.get('sources'), prov.get('checkedOn')),
                  updated=long_date(max([prov['updatedOn']] + [p['updatedOn'] for p in places])),
                  report=esc(report_link(name + ' province', path)),
                  map=province_map(site.geo, name, places, site.color, root),
                  map_caption=f'{len(places)} place{"s" if len(places) != 1 else ""} on our map. Select a pin to open its page.')
    first = (prov.get('intro') or [''])[0]
    desc = trim(f'Things to do in {name}, Cambodia: {len(popular)} popular sights and {len(gems)} hidden gems. ' + first)
    ld = {'@context': 'https://schema.org', '@type': 'TouristDestination', 'name': f'{name} province, Cambodia', 'url': abs_url(path),
          'description': first, 'containedInPlace': {'@type': 'Country', 'name': 'Cambodia'},
          'includesAttraction': [{'@type': 'TouristAttraction', 'name': p['name'], 'url': abs_url(f'places/{p["id"]}.html')} for p in popular + gems]}
    title = pick_title(f'{name}, Cambodia: places to visit | Unmarked Destination', f'{name} province | Unmarked Destination', name)
    return page(root=root, path=path, title=title, description=desc, body=body, og_title=f'{name}, Cambodia',
                ld=[ld, breadcrumb_ld(trail)])


def build_provinces_index(site):
    root = '../'
    path = 'provinces/index.html'
    items = []
    for name in site.with_pages:
        prov = site.provinces[name]
        n = sum(1 for p in site.places if p['province'] == name)
        cap = f'Provincial town: {esc(prov["capital"])} · ' if prov.get('capital') and prov['capital'] != name else ''
        items.append(f'<li class="card"><div class="body"><h3><a href="{root}provinces/{prov["slug"]}.html">{esc(name)}</a></h3>'
                     f'<p>{cap}{n} place{"s" if n != 1 else ""}</p></div></li>')
    later = ''
    if site.skipped:
        later = ('<h2>Coming soon</h2><p>We are still adding places in ' + esc(', '.join(site.skipped)) +
                 '. Their pages appear as soon as they have at least one place on the map.</p>')
    body = render(template('content.html'), h1='Provinces of Cambodia', breadcrumbs=breadcrumbs(root, [('Home', 'index.html'), ('Provinces', path)]),
                  lead='Cambodia has 24 provinces plus the capital, Phnom Penh. Pick one to see its places, where to stay and how to get there.',
                  body='<ul class="grid cards">' + ''.join(items) + '</ul>' + later, sources='', updated_line='',
                  report=esc(report_link('Provinces', path)))
    return page(root=root, path=path, title='Provinces of Cambodia | Unmarked Destination',
                description='Cambodia province by province: the popular sights, hidden gems, places to stay and how to get there in each of the 25 provinces.',
                body=body, ld=[breadcrumb_ld([('Home', 'index.html'), ('Provinces', path)])])


# ---------------------------------------------------------------- guides and seasons
def read_content(path):
    """A content template starts with <!--meta {json} -->, then the HTML body."""
    text = path.read_text(encoding='utf-8')
    m = re.match(r'\s*<!--meta\s*(\{.*?\})\s*-->\s*', text, re.S)
    if not m:
        sys.exit(f'build_pages: {path} must start with <!--meta {{...}} -->')
    try:
        meta = json.loads(m.group(1))
    except json.JSONDecodeError as e:
        sys.exit(f'build_pages: {path}: meta is not valid JSON ({e})')
    return meta, text[m.end():].strip()


def guide_list():
    out = []
    for f in sorted((TPL / 'guides').glob('*.html')):
        meta, body = read_content(f)
        out.append((f.stem, meta, body))
    out.sort(key=lambda t: (t[1].get('order', 99), t[0]))
    return out


def build_guide(slug_, meta, body, all_guides):
    root = '../'
    path = f'guides/{slug_}.html'
    trail = [('Home', 'index.html'), ('Travel guides', 'guides/index.html'), (meta['h1'], path)]
    related = [g for g in all_guides if g[0] != slug_]
    more = ('<nav class="more-guides" aria-label="More travel guides"><h2>More travel guides</h2><ul>' +
            ''.join(f'<li><a href="{root}guides/{s}.html">{esc(m["h1"])}</a></li>' for s, m, _ in related) + '</ul></nav>')
    body = body.replace('{{root}}', root)
    html_body = render(template('content.html'), h1=esc(meta['h1']), breadcrumbs=breadcrumbs(root, trail), lead=esc(meta['lead']),
                       body=body + more, sources=sources_block(meta.get('sources'), meta.get('checked'), 'Sources'),
                       updated_line=f'Last updated {long_date(meta["updated"])}. Rules and prices change, so always check the official sources above before you travel.',
                       report=esc(report_link(meta['h1'], path)))
    article = {'@context': 'https://schema.org', '@type': 'Article', 'headline': meta['h1'], 'description': meta['description'],
               'url': abs_url(path), 'dateModified': meta['updated'], 'inLanguage': 'en',
               'publisher': {'@type': 'Organization', 'name': 'Unmarked Destination', 'url': BASE_URL + '/'},
               'about': {'@type': 'Country', 'name': 'Cambodia'}}
    return page(root=root, path=path, title=meta['title'], description=meta['description'], body=html_body,
                og_type='article', og_title=meta['h1'], ld=[article, breadcrumb_ld(trail)], nav_current='guides/index.html')


def build_guides_index(guides):
    root = '../'
    path = 'guides/index.html'
    items = ''.join(f'<li class="card"><div class="body"><h3><a href="{root}guides/{s}.html">{esc(m["h1"])}</a></h3>'
                    f'<p>{esc(m["lead"])}</p></div></li>' for s, m, _ in guides)
    seasons = ''
    if (TPL / 'seasons.html').is_file():
        seasons = (f'<h2>When to go</h2><p>Our <a href="{root}seasons.html">month-by-month season calendar</a> shows the dry and green seasons, '
                   'the big festivals, and which places are at their best each month.</p>')
    body = render(template('content.html'), h1='Cambodia travel guides', breadcrumbs=breadcrumbs(root, [('Home', 'index.html'), ('Travel guides', path)]),
                  lead='Practical, checked advice for your trip: visas, money, getting around, riding a motorbike, staying safe and more.',
                  body=f'<ul class="grid cards guides">{items}</ul>{seasons}', sources='',
                  updated_line='Every guide lists its official sources and the date we checked them.',
                  report=esc(report_link('Travel guides', path)))
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Cambodia travel guides',
          'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': abs_url(f'guides/{s}.html'), 'name': m['h1']}
                              for i, (s, m, _) in enumerate(guides)]}
    return page(root=root, path=path, title='Cambodia travel guides | Unmarked Destination',
                description='Practical travel guides to Cambodia: visa and entry, money and SIM cards, getting around, motorbikes, safety, temple etiquette, budget, food and weather.',
                body=body, ld=[ld, breadcrumb_ld([('Home', 'index.html'), ('Travel guides', path)])], nav_current='guides/index.html')


def season_collections(site, root):
    """Lists built from the data, so they grow as the Data chat adds places, tags and trails."""
    def tagged(tag):
        return [p for p in site.places if tag in (p.get('tags') or [])]
    sunrise = [p for p in site.places if 'sunrise' in (p.get('tags') or [])
               or any('sunrise' in (s.get('bestTime') or '').lower() for s in p.get('photoSpots') or [])]
    waterfalls = [p for p in site.places if p.get('category') == 'waterfall' or 'waterfall' in (p.get('tags') or [])]
    groups = [
        ('Green-season waterfalls', 'Waterfalls are at their fullest from about June to October.', waterfalls),
        ('Sunrise spots', 'Places where the first light is worth the early alarm.', sunrise),
        ('Lotus season', 'Lotus ponds in flower.', tagged('lotus')),
    ]
    out = ['<h2>Collections</h2>']
    for title, intro, items in groups:
        if not items:
            continue
        items = sorted({p['id']: p for p in items}.values(), key=lambda p: (not p.get('popular'), p['name']))
        out.append(f'<h3>{esc(title)}</h3><p>{esc(intro)}</p><ul class="grid cards">'
                   + ''.join(card(p, root, site.cat(p), f' · {esc(p["province"])}') for p in items) + '</ul>')
    trails = load_json(DATA / 'trails.json', []) or []
    dry = [t for t in trails if t.get('bestMonths') and set(t['bestMonths']) & {11, 12, 1, 2, 3, 4}]
    out.append('<h3>Dry-season trails</h3>')
    if dry:
        items = []
        for t in sorted(dry, key=lambda t: t['name']):
            href = f'{root}offroad/{t["id"]}.html' if (SITE / 'offroad' / f'{t["id"]}.html').is_file() else f'{root}offroad.html'
            items.append(f'<li><a href="{href}">{esc(t["name"])}</a> <span class="estimate">{esc(t.get("province", ""))}</span></li>')
        out.append('<p>Most off-road trails are only passable in the dry season, from about November to April.</p><ul>' + ''.join(items) + '</ul>')
    else:
        out.append(f'<p>Most off-road trails are only passable in the dry season, from about November to April. '
                   f'We publish trails only from real GPS recordings: see the <a href="{root}offroad.html">off-road section</a>.</p>')
    return ''.join(out)


def build_seasons(site):
    meta, body = read_content(TPL / 'seasons.html')
    root = ''
    path = 'seasons.html'
    # one list of places per month, from bestMonths in the data
    months = []
    for m in range(1, 13):
        best = sorted([p for p in site.places if m in (p.get('bestMonths') or []) and len(p['bestMonths']) < 12],
                      key=lambda p: (not p.get('popular'), p['name']))
        if best:
            links = ', '.join(f'<a href="{root}places/{p["id"]}.html">{esc(p["name"])}</a>' for p in best[:12])
            more = f' and {len(best) - 12} more' if len(best) > 12 else ''
            months.append(f'<p class="best"><strong>At their best:</strong> {links}{more}.</p>')
        else:
            months.append('')
    for m in range(12):
        body = body.replace('{{best_' + str(m + 1) + '}}', months[m])
    body = body.replace('{{collections}}', season_collections(site, root)).replace('{{root}}', root)
    trail = [('Home', 'index.html'), ('Seasons', path)]
    html_body = render(template('content.html'), h1=esc(meta['h1']), breadcrumbs=breadcrumbs(root, trail), lead=esc(meta['lead']),
                       body=body, sources=sources_block(meta.get('sources'), meta.get('checked')),
                       updated_line=f'Last updated {long_date(meta["updated"])}. Weather varies from year to year; festival dates follow the lunar calendar.',
                       report=esc(report_link('Season calendar', path)))
    article = {'@context': 'https://schema.org', '@type': 'Article', 'headline': meta['h1'], 'description': meta['description'],
               'url': abs_url(path), 'dateModified': meta['updated'], 'inLanguage': 'en',
               'publisher': {'@type': 'Organization', 'name': 'Unmarked Destination', 'url': BASE_URL + '/'}}
    return page(root=root, path=path, title=meta['title'], description=meta['description'], body=html_body,
                og_type='article', og_title=meta['h1'], ld=[article, breadcrumb_ld(trail)])


# ---------------------------------------------------------------- sitemap
def git_date(path):
    try:
        out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', str(path)], cwd=ROOT,
                             capture_output=True, text=True, timeout=20).stdout.strip()
        return out or None
    except (OSError, subprocess.SubprocessError):
        return None


def build_sitemap(lastmods):
    """Every public .html page in site/, skipping 404.html and pages with a robots noindex tag."""
    entries = []
    for f in sorted(SITE.rglob('*.html')):
        rel = f.relative_to(SITE).as_posix()
        if rel == '404.html' or any(part.startswith(('.', '_')) for part in f.relative_to(SITE).parts):
            continue
        head = f.read_text(encoding='utf-8', errors='replace')[:6000]
        if re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', head, re.I):
            continue
        when = lastmods.get(rel) or git_date(f)
        entries.append((abs_url(rel), when))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, when in sorted(entries, key=lambda e: (e[0] != BASE_URL + '/', e[0])):
        lines.append(f'  <url><loc>{esc(loc)}</loc>' + (f'<lastmod>{when}</lastmod>' if when else '') + '</url>')
    lines.append('</urlset>')
    return '\n'.join(lines) + '\n', len(entries)


# ---------------------------------------------------------------- writing
def write_all(files, managed_dirs):
    changed = 0
    for rel, text in sorted(files.items()):
        target = SITE / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.is_file() or target.read_text(encoding='utf-8') != text:
            target.write_text(text, encoding='utf-8')
            changed += 1
    removed = 0
    for d in managed_dirs:
        for f in sorted((SITE / d).glob('*.html')):
            if f.relative_to(SITE).as_posix() not in files:
                f.unlink()
                removed += 1
    return changed, removed


def known_lastmods(site, guides):
    """Dates for the pages this tool makes, from the data rather than from git."""
    out = {}
    for p in site.places:
        out[f'places/{p["id"]}.html'] = p['updatedOn']
    if site.places:
        out['places/index.html'] = max(p['updatedOn'] for p in site.places)
    for name in site.with_pages:
        prov = site.provinces[name]
        dates = [prov['updatedOn']] + [p['updatedOn'] for p in site.places if p['province'] == name]
        out[f'provinces/{prov["slug"]}.html'] = max(dates)
    if site.with_pages:
        out['provinces/index.html'] = max(out[f'provinces/{site.provinces[n]["slug"]}.html'] for n in site.with_pages)
    for s, m, _ in guides:
        out[f'guides/{s}.html'] = m['updated']
    if guides:
        out['guides/index.html'] = max(m['updated'] for _, m, _ in guides)
    if (TPL / 'seasons.html').is_file():
        meta, _ = read_content(TPL / 'seasons.html')
        out['seasons.html'] = meta['updated']
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--sitemap', action='store_true', help='only rebuild site/sitemap.xml')
    args = ap.parse_args()

    site = Site()
    guides = guide_list()
    lastmods = known_lastmods(site, guides)
    if not args.sitemap:
        files = {}
        descriptions = set()
        for p in site.places:
            files[f'places/{p["id"]}.html'] = build_place(site, p, descriptions)
        files['places/index.html'] = build_places_index(site)
        for name in site.with_pages:
            files[f'provinces/{site.provinces[name]["slug"]}.html'] = build_province(site, name)
        if site.with_pages:
            files['provinces/index.html'] = build_provinces_index(site)
        for s, m, b in guides:
            files[f'guides/{s}.html'] = build_guide(s, m, b, guides)
        if guides:
            files['guides/index.html'] = build_guides_index(guides)
        if (TPL / 'seasons.html').is_file():
            files['seasons.html'] = build_seasons(site)
        changed, removed = write_all(files, ['places', 'provinces', 'guides'])
        print(f'Pages: {len(site.places)} places, {len(site.with_pages)} provinces, {len(guides)} guides'
              f'{", seasons" if "seasons.html" in files else ""}. {changed} written, {removed} removed.')
        no_places = sorted(set(site.provinces) - set(site.with_pages))
        if no_places:
            print('Provinces skipped (no places yet): ' + ', '.join(no_places))
        missing = sorted({p['province'] for p in site.places} - set(site.provinces))
        if missing:
            print('Provinces with places but no entry in data/provinces.json: ' + ', '.join(missing))
    text, count = build_sitemap(lastmods)
    sm = SITE / 'sitemap.xml'
    if not sm.is_file() or sm.read_text(encoding='utf-8') != text:
        sm.write_text(text, encoding='utf-8')
        print(f'Sitemap: {count} pages (updated).')
    else:
        print(f'Sitemap: {count} pages (no change).')


if __name__ == '__main__':
    main()
