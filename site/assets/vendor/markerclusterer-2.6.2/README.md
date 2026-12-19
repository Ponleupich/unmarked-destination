# @googlemaps/markerclusterer 2.6.2

Groups nearby markers on the Google map of the Explore page into one numbered circle.

- Source: https://registry.npmjs.org/@googlemaps/markerclusterer/-/markerclusterer-2.6.2.tgz
  (npm integrity `sha512-U6uVhq8iWhiIckA89sgRu8OK35mjd6/3CuoZKWakKEf0QmRRWpatlsPb3kqXkoWSmbcZkopRiI4dnW6DQSd7bQ==`, checked 19 December 2026)
- File: `dist/index.min.js` from the package, saved as `markerclusterer.min.js`. It sets `window.markerClusterer`.
  The only change: the last line, `//# sourceMappingURL=index.min.js.map`, was removed because the map file is not copied.
- Licence: Apache 2.0 (`LICENSE`). The file also contains supercluster 8 and kdbush 4 (ISC), fast-equals 5 and
  core-js 3.44.0 (MIT); their licences are in `THIRD-PARTY-LICENSES.txt`.
- Loaded only when Google Maps is used (`assets/js/explore/gmap.js`), never from a CDN.

To update: download the new tarball from registry.npmjs.org, copy `dist/index.min.js` and the licences into a new
folder `markerclusterer-<version>/`, change the path in `gmap.js`, test with `tests/explore/check.cjs`, then delete the old folder.
