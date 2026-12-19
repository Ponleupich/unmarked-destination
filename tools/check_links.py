"""Check that every local link and file reference in site/ points to a real file, plus basic SEO tags.

    python3 tools/check_links.py

It reads every .html page in site/ (and site/sitemap.xml) and checks:
- every local href and src (also links to https://unmarkeddestination.com/...) resolves to a file,
  the way Cloudflare Pages serves them: /plan -> plan.html, /guides/ -> guides/index.html
- every page has exactly one <h1>, a <title>, a meta description and a canonical link (warnings)
- every JSON-LD block is valid JSON (error)

Links to other websites are not fetched. It exits with status 1 if a link is broken or JSON-LD is invalid,
so it can run before every push. Standard library only.
"""
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
DOMAIN = ('https://unmarkeddestination.com', 'https://www.unmarkeddestination.com')
SKIP = ('mailto:', 'tel:', 'data:', 'javascript:', 'blob:', 'sms:', 'whatsapp:')


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs = []          # (attribute, value, line)
        self.h1 = 0
        self.title = False
        self.description = False
        self.canonical = False
        self.noindex = False
        self.ld = []            # JSON-LD texts
        self._in_ld = False
        self._buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        line = self.getpos()[0]
        for name in ('href', 'src'):
            if a.get(name) is not None:
                self.refs.append((name, a[name], line))
        if a.get('srcset'):
            for part in a['srcset'].split(','):
                if part.strip():
                    self.refs.append(('srcset', part.strip().split()[0], line))
        if tag == 'meta' and a.get('property') in ('og:image', 'og:url') and a.get('content'):
            self.refs.append((a['property'], a['content'], line))
        if tag == 'h1':
            self.h1 += 1
        elif tag == 'title':
            self.title = True
        elif tag == 'meta' and a.get('name') == 'description' and a.get('content', '').strip():
            self.description = True
        elif tag == 'meta' and a.get('name') == 'robots' and 'noindex' in a.get('content', ''):
            self.noindex = True
        elif tag == 'link' and 'canonical' in (a.get('rel') or '').split():
            self.canonical = True
            self.refs.append(('canonical', a.get('href', ''), line))
        elif tag == 'script' and a.get('type') == 'application/ld+json':
            self._in_ld, self._buf = True, []

    def handle_data(self, data):
        if self._in_ld:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self._in_ld:
            self.ld.append(''.join(self._buf))
            self._in_ld = False


def resolve(page_file, ref):
    """Return the file a reference points to, None if it is external or not checkable, or False if missing."""
    ref = ref.strip()
    if not ref or ref.startswith('#') or ref.lower().startswith(SKIP) or '{{' in ref:
        return None
    for d in DOMAIN:
        if ref.startswith(d):
            ref = ref[len(d):] or '/'
            break
    parts = urlsplit(ref)
    if parts.scheme or parts.netloc:
        return None                                             # another website
    path = unquote(parts.path)
    if not path:
        return None
    base = SITE if path.startswith('/') else page_file.parent
    target = (base / path.lstrip('/')).resolve()
    try:
        target.relative_to(SITE)
    except ValueError:
        return False                                            # points outside site/
    candidates = [target]
    if path.endswith('/'):
        candidates = [target / 'index.html']
    elif not target.suffix:
        candidates += [target.with_name(target.name + '.html'), target / 'index.html']
    for c in candidates:
        if c.is_file():
            return c
    return False


def main():
    errors, warnings, checked = [], [], 0
    pages = sorted(SITE.rglob('*.html'))
    for f in pages:
        rel = f.relative_to(SITE).as_posix()
        p = Page()
        p.feed(f.read_text(encoding='utf-8', errors='replace'))
        for kind, ref, line in p.refs:
            result = resolve(f, ref)
            if result is None:
                continue
            checked += 1
            if result is False:
                errors.append(f'{rel}:{line}: broken {kind} -> {ref}')
        for i, text in enumerate(p.ld):
            try:
                json.loads(text)
            except json.JSONDecodeError as e:
                errors.append(f'{rel}: JSON-LD block {i + 1} is not valid JSON ({e.msg}, line {e.lineno})')
        if rel != '404.html' and not p.noindex:
            if p.h1 != 1:
                warnings.append(f'{rel}: has {p.h1} <h1> headings (should be exactly 1)')
            for ok, what in ((p.title, '<title>'), (p.description, 'meta description'), (p.canonical, 'canonical link')):
                if not ok:
                    warnings.append(f'{rel}: no {what}')
    sitemap = SITE / 'sitemap.xml'
    if sitemap.is_file():
        for loc in re.findall(r'<loc>([^<]+)</loc>', sitemap.read_text(encoding='utf-8')):
            checked += 1
            if resolve(sitemap, loc.replace('&amp;', '&')) is False:
                errors.append(f'sitemap.xml: {loc} has no page')
    for w in warnings:
        print('warning: ' + w)
    for e in errors:
        print('ERROR: ' + e)
    print(f'Checked {checked} local links in {len(pages)} pages: {len(errors)} broken, {len(warnings)} warnings.')
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()
