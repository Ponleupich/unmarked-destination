"""Write a page for every partner business: site/local/<id>.html.

    python3 tools/build_data.py      # first: checks data/ and writes site/data/
    python3 tools/build_local.py     # then: writes site/local/<id>.html

A service in data/pois.json gets a page when it has a `partner` entry that is active today
(`since` empty or in the past, `until` empty or today or later). Pages for businesses that are no
longer partners are deleted (only pages this script wrote, recognised by their generator tag).

Each page has: photos with credit, what they offer, opening hours and price level (only if given),
contact buttons (WhatsApp, Telegram, phone, website, Facebook), a map link, the partner badge and
"Report a change". Links to other sites use rel="noopener"; paid links (featured partners and
booking links) use rel="sponsored noopener". A booking link appears only when its provider is
switched on in data/affiliates.json, and it is labelled "Affiliate link".

Options for testing on a copy:  --data DIR  --site DIR  --today YYYY-MM-DD
Standard library only. Owned by the Partners workstream (docs/workstreams/partners.md).
"""
import argparse, datetime as dt, html, json, re, sys
from pathlib import Path
from urllib.parse import quote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = 'https://unmarkeddestination.com'
EMAIL = 'hello@unmarkeddestination.com'
GENERATOR = '<meta name="generator" content="tools/build_local.py">'
ID = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
DAY = re.compile(r'^\d{4}-\d{2}-\d{2}$')
TG_NAME = re.compile(r'^[A-Za-z][A-Za-z0-9_]{4,31}$')
LICENCE_LINKS = {
    'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/', 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
    'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}
LICENCES = set(LICENCE_LINKS) | {'own', 'partner'}
TYPE_NAMES = {
    'cafe': 'Café', 'restaurant': 'Restaurant', 'hotel': 'Hotel', 'guesthouse': 'Guesthouse',
    'rental-motorbike': 'Motorbike rental', 'rental-car': 'Car rental', 'rental-offroad': 'Off-road rental',
    'rental-bicycle': 'Bicycle rental', 'fuel': 'Fuel station', 'rest-stop': 'Rest stop', 'atm': 'ATM',
    'clinic': 'Clinic', 'hospital': 'Hospital', 'boat-pier': 'Boat pier', 'bus-station': 'Bus station',
    'border': 'Border crossing', 'airport': 'Airport',
}
PRICE_WORDS = {1: 'budget', 2: 'moderate', 3: 'expensive', 4: 'very expensive'}


def esc(x):
    return html.escape(str(x), quote=True)


def full_date(day):
    d = dt.date.fromisoformat(day)
    return f'{d.day} {d.strftime("%B")} {d.year}'


def json_ld(data):
    text = json.dumps(data, ensure_ascii=False, indent=1)
    return text.replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')


# ---------- Contact links ----------
def phone_digits(raw):
    """'+855 12 345 678' or '012 345 678' -> '85512345678' (Cambodia's code for local numbers)."""
    digits = re.sub(r'\D', '', str(raw or ''))
    if not digits:
        return ''
    if str(raw).strip().startswith('+'):
        return digits
    if digits.startswith('00'):
        return digits[2:]
    if digits.startswith('0'):
        return '855' + digits[1:]
    return digits


def whatsapp_url(raw):
    d = phone_digits(raw)
    return f'https://wa.me/{d}' if 8 <= len(d) <= 15 else ''


def telegram_url(raw):
    s = str(raw or '').strip()
    s = re.sub(r'^(https?://)?(t\.me|telegram\.me)/', '', s).lstrip('@').strip('/')
    if TG_NAME.match(s):
        return f'https://t.me/{s}'
    if re.fullmatch(r'\+?[\d ()-]{8,20}', s):
        d = phone_digits(s if s.startswith('+') else s)
        return f'https://t.me/+{d}' if 8 <= len(d) <= 15 else ''
    return ''


def tel_url(raw):
    d = phone_digits(raw)
    return f'tel:+{d}' if 8 <= len(d) <= 15 else ''


def web_url(raw):
    s = str(raw or '').strip()
    return s if re.match(r'^https?://[^\s/$.?#][^\s"<>]*$', s, re.I) else ''


# ---------- Affiliates ----------
def load_affiliates(data_dir):
    path = data_dir / 'affiliates.json'
    if not path.is_file():
        return {}
    raw = json.loads(path.read_text(encoding='utf-8'))
    return {p['id']: p for p in raw.get('providers', []) if p.get('id')}


def booking_link(booking, providers):
    """A labelled affiliate link for a service's `booking`, only when the provider is switched on."""
    if not booking:
        return ''
    p = providers.get(booking.get('provider'))
    url = web_url(booking.get('url'))
    if not p or p.get('enabled') is not True or not str(p.get('affiliateId', '')).strip() or not url.startswith('https://'):
        return ''
    host = (urlsplit(url).hostname or '').lower()
    if not any(host == d or host.endswith('.' + d) for d in p.get('domains', [])):
        return ''   # a booking link may only point to the provider's own site
    template = p.get('deepLink') or ''
    if '{url}' in template:
        href = template.replace('{affiliateId}', quote(str(p['affiliateId']), safe='')).replace('{url}', quote(url, safe=''))
    else:
        param = p.get('param')
        if not param:
            return ''
        href = url + ('&' if '?' in url else '?') + f'{quote(param)}={quote(str(p["affiliateId"]), safe="")}'
    return (f'<p class="aff-link"><a class="btn-secondary" href="{esc(href)}" rel="sponsored noopener" target="_blank">'
            f'Book on {esc(p["name"])}<span class="sr-only"> (opens in a new tab)</span></a>'
            f'<span class="aff-badge">Affiliate link</span></p>'
            f'<p class="aff-note">{esc(p.get("disclosure", ""))}</p>')


# ---------- Checks ----------
def problems_for(s, site_dir):
    out, warn = [], []
    sid = s.get('id', '?')
    if not ID.match(str(s.get('id', ''))):
        out.append('id must be kebab-case')
    for k in ('name', 'type', 'province'):
        if not str(s.get(k, '')).strip():
            out.append(f'{k} is missing')
    part = s.get('partner') or {}
    if part.get('tier') not in ('basic', 'featured'):
        out.append('partner.tier must be basic or featured')
    for k in ('since', 'until'):
        if part.get(k) and not DAY.match(str(part[k])):
            out.append(f'partner.{k} must be YYYY-MM-DD')
    for n, ph in enumerate(s.get('photos', []) or [], 1):
        src = str(ph.get('src', ''))
        if not src.startswith('assets/img/') or not (site_dir / src).is_file():
            out.append(f'photo {n}: file not found in site/ ({src})')
        if not str(ph.get('alt', '')).strip() or not str(ph.get('credit', '')).strip():
            out.append(f'photo {n}: alt and credit are needed')
        if ph.get('license') not in LICENCES:
            out.append(f'photo {n}: license must be one of {sorted(LICENCES)}')
    c = s.get('contact') or {}
    checks = [('whatsapp', whatsapp_url), ('telegram', telegram_url), ('phone', tel_url),
              ('website', web_url), ('facebook', web_url)]
    for key, fn in checks:
        if c.get(key) and not fn(c[key]):
            warn.append(f'contact.{key} "{c[key]}" is not usable and is left off the page')
    if not s.get('verified'):
        warn.append('not verified yet: the page shows "Not yet verified"')
    return [f'{sid}: {p}' for p in out], [f'{sid}: {w}' for w in warn]


def is_active(partner, today):
    if not partner:
        return False
    since, until = partner.get('since') or '', partner.get('until') or ''
    return (not since or since <= today) and (not until or until >= today)


# ---------- The page ----------
def photo_html(ph):
    w, h = ph.get('width'), ph.get('height')
    size = f' width="{int(w)}" height="{int(h)}"' if isinstance(w, int) and isinstance(h, int) else ''
    lic = ph.get('license')
    lic_text = {'own': 'Photo by Unmarked Destination', 'partner': 'Photo used with permission'}.get(lic)
    if lic in LICENCE_LINKS:
        lic_html = f'<a href="{LICENCE_LINKS[lic]}" rel="noopener license">{esc(lic)}</a>'
    else:
        lic_html = esc(lic_text)
    credit = esc(ph['credit'])
    if web_url(ph.get('sourceUrl')):
        credit = f'<a href="{esc(ph["sourceUrl"])}" rel="noopener">{credit}</a>'
    return (f'<figure><img src="../{esc(ph["src"])}" alt="{esc(ph["alt"])}"{size} loading="lazy" decoding="async">'
            f'<figcaption>{credit}, {lic_html}</figcaption></figure>')


def page(s, providers, today):
    sid, name = s['id'], s['name']
    part = s['partner']
    featured = part.get('tier') == 'featured'
    rel = 'sponsored noopener' if featured else 'noopener'
    type_name = TYPE_NAMES.get(s['type'], s['type'].replace('-', ' ').capitalize())
    where = f'{type_name} in {s["province"]}, Cambodia'
    desc = str(s.get('description', '')).strip()
    meta_desc = (desc or where)[:160]
    url = f'{BASE_URL}/local/{sid}'
    c = s.get('contact') or {}

    links = []   # (href, visible text, hidden text, external)
    if whatsapp_url(c.get('whatsapp')):
        links.append((whatsapp_url(c['whatsapp']), 'WhatsApp', f' {name} (opens in a new tab)', True))
    if telegram_url(c.get('telegram')):
        links.append((telegram_url(c['telegram']), 'Telegram', f' {name} (opens in a new tab)', True))
    if tel_url(c.get('phone')):
        links.append((tel_url(c['phone']), f'Call {str(c["phone"]).strip()}', '', False))
    if web_url(c.get('website')):
        links.append((c['website'], 'Website', f' of {name} (opens in a new tab)', True))
    if web_url(c.get('facebook')):
        links.append((c['facebook'], 'Facebook', f' page of {name} (opens in a new tab)', True))
    buttons = []
    for i, (href, text, hidden, external) in enumerate(links):
        cls = 'btn' if i == 0 else 'btn-secondary'
        extra = f' rel="{rel}" target="_blank"' if external else ''
        sr = f'<span class="sr-only">{esc(hidden)}</span>' if hidden else ''
        buttons.append(f'<a class="{cls}" href="{esc(href)}"{extra}>{esc(text)}{sr}</a>')

    maps = f'https://www.google.com/maps/search/?api=1&query={s["lat"]},{s["lon"]}' if s.get('lat') is not None else ''
    facts = [('Type', type_name), ('Province', s['province'])]
    if str(s.get('hours', '')).strip():
        facts.append(('Opening hours', s['hours']))
    if s.get('priceLevel') in PRICE_WORDS:
        n = s['priceLevel']
        facts.append(('Price level', f'<span aria-hidden="true">{"$" * n}</span><span class="sr-only">{n} of 4,</span> {PRICE_WORDS[n]}'))
    facts_html = ''.join(f'<div><dt>{esc(k)}</dt><dd>{v if k == "Price level" else esc(v)}</dd></div>' for k, v in facts)

    badge = 'Featured partner' if featured else 'Partner'
    badges = f'<span class="badge partner">{badge}</span>'
    if not s.get('verified'):
        badges += ' <span class="badge unverified" title="We have not yet checked this business on the ground.">Not yet verified</span>'
    note = ('This is a featured partner listing: the business pays us to be shown more prominently, and links to it are marked as sponsored.'
            if featured else 'This business has a listing agreement with Unmarked Destination.')
    photos = ''.join(photo_html(p) for p in (s.get('photos') or []))
    updated = s.get('updatedOn') or s.get('addedOn') or today
    report = f'mailto:{EMAIL}?subject=' + quote(f'Report a change: {name} (local/{sid}.html)')

    ld = {'@context': 'https://schema.org', '@type': 'LocalBusiness', 'name': name, 'url': url,
          'address': {'@type': 'PostalAddress', 'addressRegion': s['province'], 'addressCountry': 'KH'}}
    if desc:
        ld['description'] = desc
    if s.get('lat') is not None:
        ld['geo'] = {'@type': 'GeoCoordinates', 'latitude': s['lat'], 'longitude': s['lon']}
    if tel_url(c.get('phone')):
        ld['telephone'] = '+' + phone_digits(c['phone'])
    same = [c[k] for k in ('website', 'facebook') if web_url(c.get(k))]
    if same:
        ld['sameAs'] = same
    if str(s.get('hours', '')).strip():
        ld['openingHours'] = s['hours']   # free text as the business gave it

    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{GENERATOR}
<title>{esc(name)}, {esc(type_name.lower())} in {esc(s["province"])} | Unmarked Destination</title>
<meta name="description" content="{esc(meta_desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(name)}, {esc(s["province"])}">
<meta property="og:description" content="{esc(meta_desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE_URL}/assets/img/og/default.png">
<meta property="og:image:alt" content="Unmarked Destination: a map guide to Cambodia">
<meta property="og:site_name" content="Unmarked Destination">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/site.css">
<link rel="stylesheet" href="../assets/css/pages.css">
<link rel="stylesheet" href="../assets/css/partners.css">
<script type="application/ld+json">
{json_ld(ld)}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
  <div class="wrap">
    <a class="logo" href="../index.html"><img src="../favicon.svg" alt="">Unmarked Destination</a>
    <nav aria-label="Main"><a href="../index.html">Explore</a><a href="../plan.html">Plan a trip</a><a href="../offroad.html">Off-road</a><a href="../guides/index.html">Guides</a><a href="../partners.html">For businesses</a><a href="../about.html">About</a></nav>
  </div>
</header>
<main id="main" class="local">
<div class="hero page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../index.html">Home</a></li><li><span aria-current="page">{esc(name)}</span></li></ol></nav>
    <h1>{esc(name)}</h1>
    <p class="lead">{esc(where)}</p>
    <p class="badges">{badges}</p>
  </div>
</div>
<div class="wrap">
  <article class="page-main local-main">
    {f'<div class="photos">{photos}</div>' if photos else ''}
    {f'<p class="intro">{esc(desc)}</p>' if desc else ''}
    {f'<h2>Contact</h2><div class="actions">{"".join(buttons)}</div>' if buttons else ''}
    {f'<p class="actions"><a class="btn-secondary" href="{esc(maps)}" rel="noopener" target="_blank">Open in Google Maps<span class="sr-only"> (opens in a new tab)</span></a></p>' if maps else ''}
    {booking_link(s.get('booking'), providers)}
    <h2>Good to know</h2>
    <dl class="facts">{facts_html}</dl>
    <div class="box partner-note"><p><span class="badge partner">{badge}</span> {esc(note)} Partners never pay for a better description or a place in our recommendations. <a href="../partners.html#rules">How partner listings work</a>.</p></div>
    <p class="updated">Last updated {full_date(updated)}. Details come from the business. Check prices and opening hours with them before you go.</p>
    <p><a class="btn-secondary" href="{esc(report)}">Report a change</a></p>
  </article>
</div>
</main>
<footer>
  <div class="wrap">
    <span>Unmarked Destination, a travel guide to Cambodia.</span>
    <nav aria-label="Footer"><a href="../about.html">About</a><a href="../contact.html">Contact</a><a href="../privacy.html">Privacy policy</a><a href="../terms.html">Terms of use</a></nav>
  </div>
</footer>
</body>
</html>
'''


def build(data_dir, site_dir, today):
    pois = json.loads((data_dir / 'pois.json').read_text(encoding='utf-8'))
    providers = load_affiliates(data_dir)
    partners = [s for s in pois if is_active(s.get('partner'), today)]
    errors, warnings = [], []
    for s in partners:
        e, w = problems_for(s, site_dir)
        errors += e
        warnings += w
    if errors:
        print('build_local.py found problems, nothing written:')
        for e in errors:
            print('  -', e)
        return 1
    out = site_dir / 'local'
    out.mkdir(parents=True, exist_ok=True)
    wanted = set()
    for s in partners:
        path = out / f'{s["id"]}.html'
        path.write_text(page(s, providers, today), encoding='utf-8')
        wanted.add(path.name)
    removed = 0
    for old in out.glob('*.html'):
        if old.name not in wanted and GENERATOR in old.read_text(encoding='utf-8', errors='replace'):
            old.unlink()
            removed += 1
    for w in warnings:
        print('  note:', w)
    print(f'OK: {len(partners)} partner page(s) in {out.relative_to(site_dir.parent) if site_dir.parent in out.parents else out}'
          + (f', {removed} old page(s) removed' if removed else '') + '.')
    return 0


def main():
    ap = argparse.ArgumentParser(description='Write site/local/<id>.html for partner businesses.')
    ap.add_argument('--data', type=Path, default=ROOT / 'data')
    ap.add_argument('--site', type=Path, default=ROOT / 'site')
    ap.add_argument('--today', default=dt.date.today().isoformat())
    a = ap.parse_args()
    sys.exit(build(a.data.resolve(), a.site.resolve(), a.today))


if __name__ == '__main__':
    main()
