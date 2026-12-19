"""Tests for tools/build_trails.py. Run from the repository root:

    python3 -m unittest discover tests/offroad

They use only the clearly fake fixture in tests/offroad/fixtures/ and small GPX files made here.
Nothing is written to data/ or site/: builds go into temporary folders.
"""
import json, math, shutil, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import build_trails as bt  # noqa: E402

FIXTURE = Path(__file__).parent / 'fixtures' / 'fake-test-track.gpx'
COUNTRY = bt.Country(ROOT / 'site' / 'data' / 'geo.js')


def make_gpx(points, times=True, extra=''):
    """points: (lat, lon) or (lat, lon, ele)."""
    rows = []
    for i, p in enumerate(points):
        ele = f'<ele>{p[2]}</ele>' if len(p) > 2 else ''
        t = f'<time>2026-01-01T00:{i // 60 % 60:02d}:{i % 60:02d}Z</time>' if times else ''
        rows.append(f'<trkpt lat="{p[0]}" lon="{p[1]}">{ele}{t}</trkpt>')
    return ('<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1">'
            f'{extra}<trk><trkseg>{"".join(rows)}</trkseg></trk></gpx>')


def line(lat, lon, n, step_m=20, bearing_deg=90):
    """n points in a straight line, step_m apart."""
    out = []
    for i in range(n):
        d = i * step_m
        out.append((lat + d * math.cos(math.radians(bearing_deg)) / 110574,
                    lon + d * math.sin(math.radians(bearing_deg)) / (111320 * math.cos(math.radians(lat)))))
    return out


class Parsing(unittest.TestCase):
    def test_reads_fixture(self):
        segs = bt.parse_gpx(FIXTURE.read_text())
        pts = [p for s in segs for p in s]
        self.assertEqual(len(pts), 400)
        self.assertAlmostEqual(pts[0][0], 11.45)
        self.assertIsNotNone(pts[0][2])
        self.assertTrue(all(p[3] for p in pts))          # every point has a time

    def test_gpx_10_and_multiple_segments(self):
        text = ('<gpx version="1.0" xmlns="http://www.topografix.com/GPX/1/0"><trk>'
                '<trkseg><trkpt lat="11.5" lon="104.9"><time>x</time></trkpt></trkseg>'
                '<trkseg><trkpt lat="11.5001" lon="104.9"><time>y</time></trkpt></trkseg></trk></gpx>')
        self.assertEqual([len(s) for s in bt.parse_gpx(text)], [1, 1])

    def test_route_only_is_not_a_recording(self):
        text = '<gpx xmlns="http://www.topografix.com/GPX/1/1"><rte><rtept lat="11.5" lon="104.9"/></rte></gpx>'
        with self.assertRaisesRegex(bt.TrailError, 'planned route'):
            bt.parse_gpx(text)

    def test_rejects_entities_and_garbage(self):
        with self.assertRaises(bt.TrailError):
            bt.parse_gpx('<!DOCTYPE gpx [<!ENTITY a "b">]><gpx/>')
        with self.assertRaises(bt.TrailError):
            bt.parse_gpx('not xml')
        with self.assertRaises(bt.TrailError):
            bt.parse_gpx('<kml/>')

    def test_drawn_line_without_times_is_refused(self):
        with self.assertRaisesRegex(bt.TrailError, 'have a time'):
            bt.process(make_gpx(line(11.45, 104.3, 50), times=False), COUNTRY)


class Geometry(unittest.TestCase):
    def test_simplify_straight_line_keeps_ends(self):
        pts = [(p[0], p[1], None) for p in line(11.45, 104.3, 100)]
        out = bt.simplify(pts, 10)
        self.assertEqual(out, [pts[0], pts[-1]])

    def test_simplify_keeps_corners_and_drops_small_wiggles(self):
        a = line(11.45, 104.3, 51)                              # 1 km east
        b = line(a[-1][0], a[-1][1], 51, bearing_deg=0)[1:]     # then 1 km north
        pts = [(p[0] + (3 / 110574 if i % 2 else 0), p[1], None) for i, p in enumerate(a + b)]  # 3 m zigzag noise
        out = bt.simplify(pts, 10)
        self.assertLessEqual(len(out), 5)
        corner = min(out, key=lambda p: bt.haversine_m(p, a[-1]))
        self.assertLess(bt.haversine_m(corner, a[-1]), 10)

    def test_distance(self):
        pts = line(11.45, 104.3, 101, step_m=50)                # 100 steps of 50 m
        self.assertAlmostEqual(bt.distance_km(pts), 5.0, delta=0.01)
        self.assertAlmostEqual(bt.haversine_m((11.0, 104.0), (12.0, 104.0)), 111195, delta=100)

    def test_distance_ignores_standing_still_noise(self):
        still = [(11.45 + (i % 2) * 2 / 110574, 104.3) for i in range(200)]   # 2 m jitter on the spot
        self.assertLess(bt.distance_km(still), 0.01)

    def test_elevation_gain_smooths_noise(self):
        pts = [(p[0], p[1], 100 + i * 3 + (2 if i % 2 else -2)) for i, p in enumerate(line(11.45, 104.3, 101))]
        gain = bt.elevation_gain_m(pts)
        self.assertGreater(gain, 280)
        self.assertLess(gain, 310)                              # raw noise would add about 400 m

    def test_elevation_gain_flat_noise_is_zero(self):
        pts = [(p[0], p[1], 50 + (1.5 if i % 2 else -1.5)) for i, p in enumerate(line(11.45, 104.3, 200))]
        self.assertEqual(bt.elevation_gain_m(pts), 0)

    def test_elevation_missing(self):
        self.assertIsNone(bt.elevation_gain_m([(p[0], p[1], None) for p in line(11.45, 104.3, 10)]))

    def test_fixture_numbers(self):
        r = bt.process(FIXTURE.read_text(), COUNTRY)
        self.assertAlmostEqual(r['distanceKm'], 8.9, delta=0.1)          # 400 zigzag steps of about 22.4 m
        self.assertAlmostEqual(r['elevationGainM'], 300, delta=10)       # up 300 m and back down
        self.assertLess(len(r['points']), 100)


class Cambodia(unittest.TestCase):
    def test_inside_and_outside(self):
        self.assertTrue(COUNTRY.inside((11.56, 104.92)))      # Phnom Penh
        self.assertTrue(COUNTRY.inside((13.41, 103.87)))      # Angkor Wat
        self.assertFalse(COUNTRY.inside((13.75, 100.50)))     # Bangkok
        self.assertFalse(COUNTRY.inside((10.80, 106.70)))     # Ho Chi Minh City
        self.assertFalse(COUNTRY.inside((14.10, 106.00)))     # southern Laos, inside the box

    def test_points_outside_cambodia_are_refused(self):
        pts = line(11.45, 104.3, 30) + [(10.80, 106.70)] + line(11.45, 104.31, 30)
        with self.assertRaisesRegex(bt.TrailError, 'outside Cambodia'):
            bt.process(make_gpx(pts), COUNTRY)

    def test_track_across_the_laos_border_is_refused(self):
        pts = line(14.30, 106.0, 300, step_m=50, bearing_deg=0)   # 15 km north from inside Cambodia into Laos
        self.assertTrue(COUNTRY.inside(pts[0]))
        with self.assertRaisesRegex(bt.TrailError, 'outside Cambodia'):
            bt.process(make_gpx(pts), COUNTRY)

    def test_thai_border_zone_is_refused(self):
        pts = line(12.85, 102.61, 50)                         # Pailin, a few km from the Thai border
        with self.assertRaisesRegex(bt.TrailError, 'Thai border'):
            bt.process(make_gpx(pts), COUNTRY)

    def test_border_distances(self):
        self.assertLess(COUNTRY.thai_border_km((12.85, 102.61), 20), 20)            # Pailin
        self.assertGreater(COUNTRY.thai_border_km((11.45, 104.30), 20), 20)          # Kampong Speu
        self.assertGreater(COUNTRY.thai_border_km((12.25, 106.6), 20), 20)           # Mondulkiri, near Vietnam
        self.assertGreater(COUNTRY.thai_border_km((13.36, 103.86), 20), 20)          # Siem Reap
        self.assertGreater(COUNTRY.thai_border_km((11.55, 103.117), 20), 20)         # Tatai: the Koh Kong coast is not border
        self.assertGreater(COUNTRY.thai_border_km((11.615, 102.984), 20), 4)         # Koh Kong town
        self.assertLess(COUNTRY.thai_border_km((11.64, 102.93), 20), 3)              # next to Cham Yeam
        self.assertLess(COUNTRY.thai_border_km((14.15, 105.0), 20), 20)              # Dangrek, near the tri-point

    def test_big_gap_is_refused(self):
        pts = line(11.45, 104.3, 20) + line(11.45, 104.33, 20)   # a jump of about 3 km
        with self.assertRaisesRegex(bt.TrailError, 'guessed line'):
            bt.process(make_gpx(pts), COUNTRY)


class Privacy(unittest.TestCase):
    def setUp(self):
        self.r = bt.process(FIXTURE.read_text(), COUNTRY)
        self.outputs = [bt.geojson('fake-test-track', 'Fake', self.r),
                        bt.clean_gpx('fake-test-track', 'Fake', self.r['points'],
                                     [{'lat': 11.45, 'lon': 104.31, 'name': 'Water', 'type': 'water'}])]

    def test_no_times_devices_people_or_extensions(self):
        for text in self.outputs:
            for bad in ('<time', '2026-01-02', 'T03:04', 'FakeDevice', 'Fake Person', 'example.invalid',
                        'extensions', 'gpxtpx', 'hr>', 'FAKE HOME', 'Fake description', '<src', '<author', '<email'):
                self.assertNotIn(bad, text)

    def test_clean_gpx_is_valid_and_has_the_track(self):
        segs = bt.parse_gpx(self.outputs[1])
        self.assertEqual(len(segs[0]), len(self.r['points']))
        self.assertFalse(any(p[3] for p in segs[0]))            # no point has a time

    def test_geojson_shape(self):
        g = json.loads(self.outputs[0])
        self.assertEqual(g['geometry']['type'], 'LineString')
        first = g['geometry']['coordinates'][0]
        self.assertEqual(len(first), 3)
        self.assertAlmostEqual(first[0], 104.3, places=4)       # [lon, lat, ele]
        self.assertAlmostEqual(first[1], 11.45, places=4)

    def test_cut_to_trailheads_drops_the_ride_from_home(self):
        home = line(11.45, 104.30, 51)                          # 1 km from "home" to the trailhead
        trail = line(home[-1][0], home[-1][1], 101, bearing_deg=0)[1:]   # 2 km north
        back = list(reversed(trail))[1:] + list(reversed(home))
        pts = home + trail + back
        rec = {'start': {'lat': home[-1][0], 'lon': home[-1][1]}, 'end': {'lat': home[-1][0], 'lon': home[-1][1]}}
        r = bt.process(make_gpx(pts), COUNTRY, rec)
        self.assertGreater(min(bt.haversine_m(p, home[0]) for p in r['points']), 600)
        self.assertAlmostEqual(r['distanceKm'], 4.0 + 0.6, delta=0.1)   # trail out and back plus 300 m each side
        self.assertGreater(r['cutBeforeKm'], 0.6)

    def test_trailhead_must_be_on_the_track(self):
        rec = {'start': {'lat': 12.0, 'lon': 105.0}}
        with self.assertRaisesRegex(bt.TrailError, 'start'):
            bt.process(FIXTURE.read_text(), COUNTRY, rec)


class Build(unittest.TestCase):
    """The whole tool, on temporary copies of data/ and the parts of site/ it needs."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.data, self.site = self.tmp / 'data', self.tmp / 'site'
        (self.data / 'trails').mkdir(parents=True)
        (self.site / 'data').mkdir(parents=True)
        shutil.copy(ROOT / 'site' / 'data' / 'geo.js', self.site / 'data' / 'geo.js')
        shutil.copy(ROOT / 'site' / 'offroad.html', self.site / 'offroad.html')
        self.log = []

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def run_build(self, records, write_stats=False):
        (self.data / 'trails.json').write_text(json.dumps(records))
        return bt.build(self.data, self.site, write_stats, out=self.log.append)

    def test_runs_cleanly_with_no_recordings(self):
        self.assertEqual(self.run_build([]), 0)
        self.assertFalse((self.site / 'offroad').exists())

    def test_record_without_recording_waits(self):
        self.assertEqual(self.run_build([{'id': 'some-trail', 'name': 'Some trail'}]), 0)
        self.assertIn('waiting for a GPS recording', '\n'.join(self.log))
        self.assertFalse((self.site / 'offroad' / 'some-trail.html').exists())

    def test_full_build_from_fixture(self):
        shutil.copy(FIXTURE, self.data / 'trails' / 'fake-test-track.gpx')
        rec = {'id': 'fake-test-track', 'name': 'Fake <test> track', 'province': 'Kampong Speu',
               'activity': 'dirtbike', 'difficulty': 'moderate', 'surface': ['red-dirt'], 'bestMonths': [11, 12, 1],
               'start': {'lat': 11.45, 'lon': 104.30, 'name': 'Fake start'},
               'end': {'lat': 11.45009, 'lon': 104.37314, 'name': 'Fake end'},
               'waypoints': [{'lat': 11.4501, 'lon': 104.33, 'name': 'Fake water', 'type': 'water'}],
               'guideRecommended': True, 'verified': False, 'description': 'Fake.'}
        self.assertEqual(self.run_build([rec], write_stats=True), 0, self.log)
        saved = json.loads((self.data / 'trails.json').read_text())[0]
        self.assertAlmostEqual(saved['distanceKm'], 8.9, delta=0.1)
        self.assertEqual(saved['track'], 'data/trails/fake-test-track.geojson')
        for ext in ('geojson', 'gpx', 'svg'):
            self.assertTrue((self.site / 'data' / 'trails' / f'fake-test-track.{ext}').is_file())
        page = (self.site / 'offroad' / 'fake-test-track.html').read_text()
        self.assertIn('Fake &lt;test&gt; track', page)          # escaped
        self.assertIn('Guide recommended', page)
        self.assertIn('November to January', page)
        self.assertIn('Fake water', page)
        self.assertIn('id="safety-title"', page)
        self.assertNotIn('onclick', page)
        self.assertNotIn('<script>', page)                      # no inline code, only src= and a JSON block
        # The original is never changed.
        self.assertEqual((self.data / 'trails' / 'fake-test-track.gpx').read_text(), FIXTURE.read_text())
        # Removing the record removes its public files and page.
        (self.data / 'trails' / 'fake-test-track.gpx').unlink()
        self.run_build([])
        self.assertFalse((self.site / 'offroad' / 'fake-test-track.html').exists())
        self.assertFalse((self.site / 'data' / 'trails' / 'fake-test-track.geojson').exists())

    def test_unpublishable_recording_removes_old_files(self):
        pub = self.site / 'data' / 'trails'
        pub.mkdir(parents=True)
        (pub / 'near-border.geojson').write_text('{}')
        (self.data / 'trails' / 'near-border.gpx').write_text(make_gpx(line(12.85, 102.61, 50)))
        self.assertEqual(self.run_build([{'id': 'near-border', 'name': 'Near border'}]), 1)
        self.assertFalse((pub / 'near-border.geojson').exists())

    def test_months_text(self):
        self.assertEqual(bt.months_text([11, 12, 1, 2, 3]), 'November to March')
        self.assertEqual(bt.months_text([1, 2, 6]), 'January to February and June')
        self.assertEqual(bt.months_text([]), '')
        self.assertEqual(bt.months_text(list(range(1, 13))), 'All year')


if __name__ == '__main__':
    unittest.main()
