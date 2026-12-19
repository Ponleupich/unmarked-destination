"""Preview a trail page made from the FAKE test fixture, without touching data/ or site/.

    python3 tests/offroad/preview.py            # then open http://localhost:8002/offroad/fake-test-track
    python3 tests/offroad/preview.py --port 8003

It copies site/ to a temporary folder, builds the fake trail into that copy (with a fake record and a fake
rental so the "nearby" list shows), and serves the copy with the same headers as tools/serve.py.
The temporary copy is deleted when you stop it with Ctrl+C. Nothing here is ever committed or published.
"""
import argparse, json, shutil, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import build_trails, serve  # noqa: E402

FIXTURE = Path(__file__).parent / 'fixtures' / 'fake-test-track.gpx'
RECORD = {'id': 'fake-test-track', 'name': 'FAKE test track (not a real trail)', 'province': 'Kampong Speu',
          'activity': 'dirtbike', 'difficulty': 'moderate', 'surface': ['red-dirt', 'river-crossing'],
          'bestMonths': [11, 12, 1, 2, 3], 'vehicle': 'FAKE: any test vehicle', 'guideRecommended': True,
          'start': {'lat': 11.45, 'lon': 104.30, 'name': 'FAKE start'},
          'end': {'lat': 11.45009, 'lon': 104.37314, 'name': 'FAKE end'},
          'waypoints': [{'lat': 11.4501, 'lon': 104.33, 'name': 'FAKE water', 'type': 'water'},
                        {'lat': 11.4505, 'lon': 104.36, 'name': 'FAKE hazard', 'type': 'hazard'}],
          'description': 'A fake zigzag used only to test the trail page. It is not a trail.',
          'credit': 'FAKE rider, used with permission', 'verified': False, 'sources': []}
FAKE_POI = {'id': 'fake-test-rental', 'name': 'FAKE test rental', 'type': 'rental-offroad', 'lat': 11.5, 'lon': 104.32,
            'province': 'Kampong Speu', 'description': 'Fake, for the preview only.', 'verified': False,
            'partner': {'tier': 'featured', 'since': '2026-01-01'}}


def make(tmp):
    site, data = tmp / 'site', tmp / 'data'
    shutil.copytree(ROOT / 'site', site)
    (data / 'trails').mkdir(parents=True)
    shutil.copy(FIXTURE, data / 'trails' / 'fake-test-track.gpx')
    (data / 'trails.json').write_text(json.dumps([RECORD]))
    if build_trails.build(data, site, write_stats=True):
        sys.exit('The fake trail did not build.')
    record = json.loads((data / 'trails.json').read_text())
    (site / 'data' / 'trails.json').write_text(json.dumps(record))
    pois = json.loads((site / 'data' / 'pois.json').read_text()) + [FAKE_POI]
    (site / 'data' / 'pois.json').write_text(json.dumps(pois))
    return site


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=8002)
    args = ap.parse_args()
    tmp = Path(tempfile.mkdtemp(prefix='ud-trail-preview-'))
    try:
        serve.SITE = make(tmp).resolve()
        serve.Handler.rules = serve.load_header_rules()
        server = serve.ThreadingHTTPServer(('127.0.0.1', args.port), serve.Handler)
        print(f'Preview at http://localhost:{args.port}/offroad/fake-test-track and /offroad (Ctrl+C to stop)', flush=True)
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
