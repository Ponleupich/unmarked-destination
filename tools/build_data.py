"""Check the data in data/*.json and write the public copies the website reads into site/data/.

Run from the repository root after any change to data/*.json:

    python3 tools/build_data.py

What it writes (all generated, never edit by hand):
    site/data/places.js   window.CATS, window.STYLES, window.PLACES, window.POPULAR  (for <script> tags)
    site/data/pois.js     window.POIS
    site/data/trails.js   window.TRAILS
    site/data/*.json      the same data as JSON, for fetch() from ES modules
                          (any other data/*.json, such as trips.json, is copied there too)

Private fields are left out of everything it writes: any key that starts with "_", and "notes".
They still live in data/ and in the git repository, so never put personal data in data/ at all.

It stops with a list of problems if the data breaks a rule in docs/DATA.md, and writes nothing then.
It also prints warnings that do not stop the build: likely duplicates (two records within 200 m with similar
names), advisories not re-checked for over a month, places without sources, and provinces with fewer than 3 places
or no base town.
Standard library only, so it runs on any computer with Python 3.8+.
"""
import json, math, re, sys
from datetime import date
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data'            # the source of truth, edited by people
SITE = ROOT / 'site'           # the folder Cloudflare Pages serves
OUT = SITE / 'data'            # generated public copies

LAT, LON = (9.9, 14.8), (102.2, 107.8)          # Cambodia with its islands, generous
ID = re.compile(r'^[a-z0-9]+(-[a-z0-9]+)*$')
DAY = re.compile(r'^\d{4}-\d{2}-\d{2}$')

SURFACES = {'paved', 'gravel', 'dirt', 'boat', 'trail'}
VEHICLES = {'bus', 'car', 'motorbike', 'offroad', 'bicycle', 'boat', 'foot'}
POI_TYPES = {'cafe', 'restaurant', 'hotel', 'guesthouse', 'rental-motorbike', 'rental-car', 'rental-offroad',
             'rental-bicycle', 'fuel', 'rest-stop', 'atm', 'clinic', 'hospital', 'boat-pier', 'bus-station', 'border',
             'airport'}
PARTNER_TIERS = {'basic', 'featured'}
BOOKING = {'booking', 'agoda', 'getyourguide', 'klook', '12go'}
ACTIVITIES = {'dirtbike', '4x4', 'mountain-bike', 'hike'}
DIFFICULTY = {'easy', 'moderate', 'hard', 'expert'}
TRAIL_SURFACES = {'red-dirt', 'sand', 'rock', 'mud', 'river-crossing', 'single-track', 'paved'}
WAYPOINT_TYPES = {'fuel', 'water', 'rest', 'viewpoint', 'hazard', 'village'}
PROVINCES = {'Banteay Meanchey', 'Battambang', 'Kampong Cham', 'Kampong Chhnang', 'Kampong Speu', 'Kampong Thom',
             'Kampot', 'Kandal', 'Kep', 'Koh Kong', 'Kratie', 'Mondulkiri', 'Oddar Meanchey', 'Pailin', 'Phnom Penh',
             'Preah Sihanouk', 'Preah Vihear', 'Prey Veng', 'Pursat', 'Ratanakiri', 'Siem Reap', 'Stung Treng',
             'Svay Rieng', 'Takeo', 'Tbong Khmum'}   # the 25, spelled as in docs/DATA.md
LICENCES = {'own', 'CC0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'partner'}


def load(name):
    path = SRC / name
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except json.JSONDecodeError as e:
        sys.exit(f'{path}: not valid JSON (line {e.lineno}, column {e.colno}): {e.msg}')


def public(value):
    """Copy without private fields: keys starting with "_" and "notes", at any depth."""
    if isinstance(value, dict):
        return {k: public(v) for k, v in value.items() if not k.startswith('_') and k != 'notes'}
    if isinstance(value, list):
        return [public(v) for v in value]
    return value


def in_cambodia(lat, lon):
    return isinstance(lat, (int, float)) and isinstance(lon, (int, float)) and LAT[0] <= lat <= LAT[1] and LON[0] <= lon <= LON[1]


class Checker:
    def __init__(self):
        self.errs, self.warns, self.seen = [], [], set()

    def err(self, where, msg):
        self.errs.append(f'{where}: {msg}')

    def warn(self, where, msg):
        self.warns.append(f'{where}: {msg}')

    def advisory(self, x, where):
        adv = x.get('advisory')
        if adv is None:
            return
        if not (isinstance(adv, dict) and str(adv.get('text', '')).strip() and str(adv.get('source', '')).startswith('https://')
                and DAY.match(str(adv.get('checkedOn', '')))):
            self.err(where, 'advisory needs text, an https source and checkedOn (YYYY-MM-DD)')
        elif (date.today() - date.fromisoformat(adv['checkedOn'])).days > 31:
            self.warn(where, f'advisory last checked {adv["checkedOn"]}: re-check it (monthly)')

    def common(self, x, where, need_coords=True):
        i = x.get('id')
        if not isinstance(i, str) or not ID.match(i):
            self.err(where, 'id must be kebab-case (a-z, 0-9 and single dashes)')
        elif i in self.seen:
            self.err(where, 'id is used twice (ids are shared by places, services and trails)')
        self.seen.add(i)
        if not str(x.get('name', '')).strip():
            self.err(where, 'name is missing')
        if need_coords and not in_cambodia(x.get('lat'), x.get('lon')):
            self.err(where, 'lat/lon missing or outside Cambodia')
        if not isinstance(x.get('verified', False), bool):
            self.err(where, 'verified must be true or false')
        for k in ('addedOn', 'updatedOn'):
            v = x.get(k)
            if v is not None and not (isinstance(v, str) and DAY.match(v)):
                self.err(where, f'{k} must be YYYY-MM-DD')
        for s in x.get('sources', []):
            if not str(s).startswith(('https://', 'http://')):
                self.err(where, f'source is not a link: {s}')
        for m in x.get('bestMonths', []):
            if m not in range(1, 13):
                self.err(where, 'bestMonths must be numbers 1-12')

    def styles(self, x, where, style_ids):
        for s in x.get('styles', []):
            if s not in style_ids:
                self.err(where, f'unknown style "{s}" (see data/styles.json)')

    def photos(self, x, where):
        for n, ph in enumerate(x.get('photos', [])):
            w = f'{where} photo {n + 1}'
            src = str(ph.get('src', ''))
            if not src.startswith('assets/img/'):
                self.err(w, 'src must start with assets/img/ (a path inside site/)')
            elif not (SITE / src).is_file():
                self.err(w, f'file not found: site/{src}')
            if not str(ph.get('alt', '')).strip():
                self.err(w, 'alt text is missing')
            if not str(ph.get('credit', '')).strip():
                self.err(w, 'credit is missing')
            if ph.get('license') not in LICENCES:
                self.err(w, f'license must be one of: {", ".join(sorted(LICENCES))}')
        for n, sp in enumerate(x.get('photoSpots', [])):
            if not in_cambodia(sp.get('lat'), sp.get('lon')):
                self.err(f'{where} photoSpot {n + 1}', 'lat/lon missing or outside Cambodia')


def check_places(c, places, cat_ids, style_ids):
    for n, p in enumerate(places):
        where = f"places.json #{n + 1} ({p.get('id', '?')})"
        c.common(p, where)
        c.styles(p, where, style_ids)
        c.photos(p, where)
        if p.get('category') not in cat_ids:
            c.err(where, f'unknown category "{p.get("category")}" (see data/categories.json)')
        for k in ('province', 'description', 'visit'):
            if not str(p.get(k, '')).strip():
                c.err(where, f'{k} is missing')
        if p.get('province') and p['province'] not in PROVINCES:
            c.err(where, f'province "{p["province"]}" is not one of the 25 names in docs/DATA.md')
        if not isinstance(p.get('visitHours'), (int, float)) or p['visitHours'] <= 0:
            c.err(where, 'visitHours must be a positive number')
        c.advisory(p, where)
        if not p.get('sources'):
            c.warn(where, 'no sources yet')
        if not isinstance(p.get('popular', False), bool):
            c.err(where, 'popular must be true or false')
        acc = p.get('access', {})
        if acc.get('surface') and acc['surface'] not in SURFACES:
            c.err(where, f'access.surface must be one of {sorted(SURFACES)}')
        for v in acc.get('vehicles', []):
            if v not in VEHICLES:
                c.err(where, f'unknown vehicle "{v}"')


def check_pois(c, pois, style_ids):
    for n, s in enumerate(pois):
        where = f"pois.json #{n + 1} ({s.get('id', '?')})"
        c.common(s, where)
        c.styles(s, where, style_ids)
        c.photos(s, where)   # partner services may carry photos in the same format as places
        if s.get('province') and s['province'] not in PROVINCES:
            c.err(where, f'province "{s["province"]}" is not one of the 25 names in docs/DATA.md')
        if s.get('type') not in POI_TYPES:
            c.err(where, f'type must be one of {sorted(POI_TYPES)}')
        partner = s.get('partner')
        if partner is not None and partner.get('tier') not in PARTNER_TIERS:
            c.err(where, 'partner.tier must be basic or featured')
        booking = s.get('booking')
        if booking is not None and (booking.get('provider') not in BOOKING or not str(booking.get('url', '')).startswith('https://')):
            c.err(where, f'booking needs a provider from {sorted(BOOKING)} and an https url')
        c.advisory(s, where)
        lvl = s.get('priceLevel')
        if lvl is not None and lvl not in (1, 2, 3, 4):
            c.err(where, 'priceLevel must be 1-4')


def check_trails(c, trails):
    for n, t in enumerate(trails):
        where = f"trails.json #{n + 1} ({t.get('id', '?')})"
        c.common(t, where, need_coords=False)
        if t.get('activity') not in ACTIVITIES:
            c.err(where, f'activity must be one of {sorted(ACTIVITIES)}')
        if t.get('difficulty') not in DIFFICULTY:
            c.err(where, f'difficulty must be one of {sorted(DIFFICULTY)}')
        for s in t.get('surface', []):
            if s not in TRAIL_SURFACES:
                c.err(where, f'unknown surface "{s}"')
        for k in ('start', 'end'):
            pt = t.get(k) or {}
            if not in_cambodia(pt.get('lat'), pt.get('lon')):
                c.err(where, f'{k} lat/lon missing or outside Cambodia')
        for w in t.get('waypoints', []):
            if w.get('type') not in WAYPOINT_TYPES or not in_cambodia(w.get('lat'), w.get('lon')):
                c.err(where, f'waypoint "{w.get("name", "?")}" needs a known type and a location in Cambodia')
        track = t.get('track')
        if track and not (SITE / track).is_file():
            c.err(where, f'track file not found: site/{track} (run tools/build_trails.py)')


def km(a, b):
    """Distance in km between two records with lat/lon (good enough for short distances)."""
    x = math.radians(b['lon'] - a['lon']) * math.cos(math.radians((a['lat'] + b['lat']) / 2))
    return 6371 * math.hypot(x, math.radians(b['lat'] - a['lat']))


def simple(name):
    return re.sub(r'[^a-z0-9 ]', '', name.lower().replace('kh', 'k').replace('ph', 'p'))


def check_duplicates(c, records):
    """Warn when two records are within 200 m and have similar names."""
    pts = [r for r in records if in_cambodia(r.get('lat'), r.get('lon'))]
    for i, a in enumerate(pts):
        for b in pts[i + 1:]:
            if abs(a['lat'] - b['lat']) > 0.003 or km(a, b) > 0.2:
                continue
            na, nb = simple(a['name']), simple(b['name'])
            if na in nb or nb in na or SequenceMatcher(None, na, nb).ratio() > 0.6:
                c.warn(f"{a['id']} / {b['id']}", f'within {km(a, b) * 1000:.0f} m with similar names: duplicate?')


def coverage(places):
    """Places per province, and provinces still under 3 places or without a base town."""
    count, base = {p: 0 for p in sorted(PROVINCES)}, set()
    for p in places:
        if p.get('province') in count:
            count[p['province']] += 1
            if 'base-town' in p.get('tags', []):
                base.add(p['province'])
    low = [f'{p} ({n})' for p, n in count.items() if n < 3]
    nobase = [p for p in count if p not in base]
    lines = []
    if low:
        lines.append('provinces with fewer than 3 places: ' + ', '.join(low))
    if nobase:
        lines.append('provinces without a base-town: ' + ', '.join(nobase))
    return lines


def write(name, text):
    (OUT / name).write_text(text, encoding='utf-8')


def main():
    cats, styles = load('categories.json'), load('styles.json')
    places, pois, trails = load('places.json'), load('pois.json'), load('trails.json')
    cat_ids, style_ids = {x['id'] for x in cats}, {x['id'] for x in styles}

    c = Checker()
    check_places(c, places, cat_ids, style_ids)
    check_pois(c, pois, style_ids)
    check_trails(c, trails)
    check_duplicates(c, places + pois)
    if c.errs:
        print(f'{len(c.errs)} data problem(s), nothing written:\n  ' + '\n  '.join(c.errs))
        sys.exit(1)

    places, pois, trails = public(places), public(pois), public(trails)
    OUT.mkdir(parents=True, exist_ok=True)
    head = '// Generated by tools/build_data.py from data/*.json. Do not edit by hand.\n'
    dump = lambda v: json.dumps(v, ensure_ascii=False)

    # places.js keeps the shape the map page has always read: short keys (cat, prov, time, desc) and p.gem.
    legacy = [dict(p, cat=p['category'], prov=p['province'], time=p['visit'], desc=p['description'],
                   gem=not p.get('popular')) for p in places]
    write('places.js', head
          + f'window.CATS = {dump(cats)};\n'
          + f'window.STYLES = {dump(styles)};\n'
          + 'window.PLACES = [\n' + ',\n'.join('  ' + dump(p) for p in legacy) + '\n];\n'
          + 'window.POPULAR = new Set(window.PLACES.filter(p => p.popular).map(p => p.id));\n')
    write('pois.js', head + 'window.POIS = [\n' + ',\n'.join('  ' + dump(s) for s in pois) + '\n];\n')
    write('trails.js', head + 'window.TRAILS = [\n' + ',\n'.join('  ' + dump(t) for t in trails) + '\n];\n')
    known = {'categories.json': cats, 'styles.json': styles, 'places.json': places, 'pois.json': pois, 'trails.json': trails}
    for name, value in known.items():
        write(name, json.dumps(value, ensure_ascii=False, indent=1) + '\n')
    # Any other data/*.json (for example trips.json from the planner) is copied as it is, minus private fields.
    # Its own workstream checks its content (see its brief in docs/workstreams/).
    extra = sorted(f.name for f in SRC.glob('*.json') if f.name not in known)
    for name in extra:
        write(name, json.dumps(public(load(name)), ensure_ascii=False, indent=1) + '\n')

    more = f" Also copied: {', '.join(extra)}." if extra else ''
    print(f'OK: {len(places)} places, {len(pois)} services, {len(trails)} trails. Wrote site/data/.{more}')
    notes = c.warns + coverage(places)
    if notes:
        print(f'{len(notes)} warning(s), not blocking:\n  ' + '\n  '.join(notes))


if __name__ == '__main__':
    main()
