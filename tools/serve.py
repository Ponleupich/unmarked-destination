"""Run the website on your computer the way Cloudflare Pages will run it.

    python3 tools/serve.py                 # then open http://localhost:8000
    python3 tools/serve.py --port 8001

What it does, like Cloudflare Pages:
- serves the site/ folder (nothing outside it: docs/, tools/ and data/ stay private)
- short addresses: /plan shows plan.html, and /plan.html redirects to /plan
- an address that does not exist gets site/404.html with status 404
- adds the headers from site/_headers (security rules), so a blocked script shows up here first
- never serves _headers, _redirects, _routes.json or hidden files (except .well-known/)

It listens on this computer only (127.0.0.1). Press Ctrl+C to stop it.
A plain `python3 -m http.server 8000 --directory site` also works, but without the headers and short addresses.
Standard library only.
"""
import argparse, mimetypes, posixpath, re, sys
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = (Path(__file__).resolve().parent.parent / 'site').resolve()
PRIVATE = {'_headers', '_redirects', '_routes.json'}

for ext, kind in {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
                  '.geojson': 'application/geo+json', '.gpx': 'application/gpx+xml', '.svg': 'image/svg+xml',
                  '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.xml': 'application/xml',
                  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain'}.items():
    mimetypes.add_type(kind, ext)


def load_header_rules():
    """Read site/_headers into [(regex, {name: value}, [names to remove])]."""
    rules, path = [], SITE / '_headers'
    if not path.is_file():
        return rules
    current = None
    for raw in path.read_text(encoding='utf-8').splitlines():
        line = raw.rstrip()
        if not line or line.lstrip().startswith('#'):
            continue
        if not raw[0].isspace():                       # a URL pattern
            pattern = re.escape(line).replace(r'\*', '.*')
            pattern = re.sub(r'\\?:[A-Za-z]\w*', '[^/.]+', pattern)   # :placeholder = one name
            current = (re.compile('^' + pattern + '$'), {}, [])
            rules.append(current)
        elif current is not None:
            text = line.strip()
            if text.startswith('!'):
                current[2].append(text[1:].strip().lower())
            elif ':' in text:
                name, value = text.split(':', 1)
                current[1][name.strip()] = value.strip()
    return rules


class Handler(SimpleHTTPRequestHandler):
    server_version = 'UnmarkedDestinationLocal'
    sys_version = ''
    rules = []

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    # Work out what a request means: ('file', path, status) or ('redirect', location) ----------------
    def route(self):
        parts = urlsplit(self.path)
        url_path = posixpath.normpath(unquote(parts.path)) if parts.path not in ('', '/') else '/'
        if parts.path.endswith('/') and url_path != '/':
            url_path += '/'
        query = ('?' + parts.query) if parts.query else ''
        names = [n for n in url_path.split('/') if n]
        if any((n.startswith('.') and n != '.well-known') or n in PRIVATE for n in names):
            return self.not_found()
        target = SITE.joinpath(*names)
        try:
            target.resolve().relative_to(SITE)
        except ValueError:
            return self.not_found()

        if url_path.endswith('/index.html'):
            return ('redirect', url_path[:-len('index.html')] + query)
        if url_path.endswith('.html') and target.is_file():
            return ('redirect', url_path[:-len('.html')] + query)
        if url_path.endswith('/'):
            if (target / 'index.html').is_file():
                return ('file', target / 'index.html', 200)
            if url_path != '/' and target.with_name(target.name + '.html').is_file():
                return ('redirect', url_path.rstrip('/') + query)
            return self.not_found()
        if target.is_file():
            return ('file', target, 200)
        if target.with_name(target.name + '.html').is_file():
            return ('file', target.with_name(target.name + '.html'), 200)
        if (target / 'index.html').is_file():
            return ('redirect', url_path + '/' + query)
        return self.not_found()

    def not_found(self):
        page = SITE / '404.html'
        return ('file', page, 404) if page.is_file() else ('missing',)

    # Answer ------------------------------------------------------------------------------------------
    def do_GET(self):
        self.answer(send_body=True)

    def do_HEAD(self):
        self.answer(send_body=False)

    def answer(self, send_body):
        what = self.route()
        if what[0] == 'redirect':
            self.send_response(HTTPStatus.PERMANENT_REDIRECT)
            self.send_header('Location', what[1])
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        if what[0] == 'missing':
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        _, path, status = what
        data = path.read_bytes()
        kind = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
        if kind.startswith('text/') or kind in ('application/json', 'application/xml', 'image/svg+xml', 'application/geo+json'):
            kind += '; charset=utf-8'
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-cache')
        for name, value in self.site_headers().items():
            self.send_header(name, value)
        self.end_headers()
        if send_body:
            self.wfile.write(data)

    def site_headers(self):
        url = 'http://' + (self.headers.get('Host') or 'localhost') + urlsplit(self.path).path
        out = {}
        for regex, headers, remove in self.rules:
            if regex.match(urlsplit(self.path).path) or regex.match(url):
                for name in remove:
                    out = {k: v for k, v in out.items() if k.lower() != name}
                for name, value in headers.items():
                    out[name] = (out[name] + ', ' + value) if name in out else value
        return out

    def log_message(self, fmt, *args):
        sys.stderr.write('  %s\n' % (fmt % args))


def main():
    ap = argparse.ArgumentParser(description='Run site/ locally like Cloudflare Pages.')
    ap.add_argument('--port', type=int, default=8000)
    ap.add_argument('--host', default='127.0.0.1', help='127.0.0.1 = this computer only (default)')
    args = ap.parse_args()
    Handler.rules = load_header_rules()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f'Unmarked Destination is running at http://localhost:{args.port}  (Ctrl+C to stop)')
    print(f'Serving {SITE} with {len(Handler.rules)} header rule(s) from site/_headers')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')


if __name__ == '__main__':
    main()
