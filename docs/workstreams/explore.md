# Workstream: Explore map 2.0

**Chat:** "Unmarked Destination: Explore map 2.0" (Claude Code, Opus 5.5, high effort, tag `unmarked-destination`)

## Goal

Turn the home page into the Explore map described in `docs/PLAN.md` section 4.1. It should be a clean, fast, professional map where travellers filter places by what they like, see services along the way, and send places to the trip planner.

## Read first

`AGENTS.md`, `HANDOVER.md`, `SECURITY.md`, `docs/PLAN.md` (sections 4.1, 6 and 7), `docs/DATA.md`, `docs/DESIGN.md`.

## What exists today

- **`site/index.html`**
  - header and nav, inline `<style>`
  - the map, list and card markup
  - a "suggested route" section
  - seasons with rainfall bars
  - travel tips
- **`site/assets/js/map.js`** (about 300 lines, not a module yet)
  - Google Maps with `AdvancedMarkerElement` and `PinElement`, loaded with `callback=initGoogleMap`. `gm_authFailure` switches to the drawn map.
  - The drawn SVG map from `window.GEO` (`site/data/geo.js`, about 190 KB).
  - Category chips (saved in `localStorage['kh-cats']`), search, the All / Popular / Hidden gems switch, the list and the place card.
  - `#<id>` deep links, the `ROUTE` list of ids, and the `RAIN` monthly rainfall numbers.
- **Data:** `window.CATS`, `window.STYLES`, `window.PLACES` and `window.POPULAR` from `site/data/places.js`. Also `window.POIS` and `window.TRAILS` (empty for now), or the same data as `fetch('data/*.json')`.

## You own

- `site/index.html`
- `site/assets/js/map.js` (to be replaced)
- `site/assets/js/explore/`
- `site/assets/css/explore.css`
- `site/assets/vendor/` (third-party libraries)

You may make small edits to the shared files `site/assets/css/site.css` and `site/_headers` if a new component or host is needed. Explain each one in the commit message.

## Build, in this order

1. **Restructure without changing behaviour.**
   - Move the inline `<style>` into `assets/css/explore.css`.
   - Split `map.js` into ES modules in `assets/js/explore/`, for example `main.js`, `state.js` (filters and URL), `gmap.js`, `drawn.js`, `list.js`, `card.js`, `filters.js`.
   - The `gm_authFailure` fallback must keep working, and the old `index.html#angkor-wat` links must keep opening the card.
   - Load `data/geo.js` only when the drawn map is needed.
   - Move the old storage key `kh-cats` to `ud.cats`: read the old key once, then use the new one.
2. **Filters** (chips on desktop, a filter sheet on phones), each combinable, with a live result count (`aria-live`) and one "Clear filters" button:
   - category, from `CATS`. Never hard-code the list: the Data chat may add categories.
   - travel style, from `STYLES`
   - Popular / Hidden gems (keep)
   - **In season now:** `bestMonths` includes this month (empty means any time)
   - **New:** `addedOn` in the last 60 days
   - **Photo spots:** places with `photoSpots`
   - **Reachable by:** bus, car, motorbike, off-road (from `access.vehicles`; empty means unknown, so keep it in the results with an "Access not yet checked" note)
   - province: quick chips for the big ones, plus a select for all 25
3. **Search with suggestions** for places, provinces and services.
   - Use the accessible combobox pattern (ARIA 1.2): arrow keys, Enter, Escape.
   - Ignore accents and letter case.
4. **Place panel.**
   - Show:
     - photos with credits (when there are any)
     - what it is
     - time to allow
     - best months and the season note
     - how to get there (surface, vehicles)
     - photo spots with the best time of day
     - nearby services within 10 km, sorted by distance
     - a "Not yet verified" badge when `verified` is false
   - Buttons:
     - **Add to trip** (contract in `AGENTS.md`: add the id to `localStorage['ud.mustSee']`, then open `plan.html`; show "Added" when it is already there)
     - **Open in Google Maps:** `https://www.google.com/maps/search/?api=1&query=<lat>,<lon>`
     - **Directions:** `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lon>`
     - **More about this place:** `places/<id>.html`. The Pages chat generates these. Until `site/places/` exists, hide this link with one clearly named constant.
5. **Services layer.**
   - Off by default. Shows `POIS` as small grey icons at zoom 11 and closer.
   - Partners get a thin saffron ring and a "Partner" label.
   - Build it now so it works when the Data and Partners chats add services, and test it with a few fake services that you never commit.
6. **Clustering on Google Maps.**
   - Download `@googlemaps/markerclusterer` (exact version) from registry.npmjs.org.
   - Copy its browser build and LICENCE into `site/assets/vendor/markerclusterer-<version>/`, and note the version and source in a README there.
   - No CDN links.
7. **Layout.**
   - **Desktop:** list on the left (380–420 px), map on the right.
   - **Phone:** full-screen map with a bottom sheet that snaps to peek, half and full. Drag it, or use its buttons with the keyboard.
   - The current long home page (route, seasons, tips) can move below the map on desktop, or into short sections. Keep the content, but see the next step.
8. **Facts on the home page.** On 19 December the main chat already applied `docs/research/content-research-2026-12-18.md`, Part 1: the Tonle Sap wording, the visa box (Thai land borders closed) and the Angkor pass wording. The place card also shows a place's `advisory` as a "Travel warning" (`#cWarn`). Keep that warning, make it prominent, and add a small warning mark on pins and list items for places with an advisory.
   - The `RAIN` numbers and the tips need a source (for example official climate normals for Phnom Penh).
   - Use the Pages chat's season page as the source once it exists. Otherwise remove the numbers, or label them "approximate" with a source link.
   - Every id in `ROUTE` must exist in `PLACES`.
9. **URL state.** The address remembers the open place and the filters, for example `#angkor-wat` or `#place=angkor-wat&cat=temple,beach&style=photo&season=1`, so any view can be shared. The old `#<id>` form must still work.

## Acceptance checks

- Run `python3 tools/build_data.py` and `python3 tools/serve.py`, then check the home page with Playwright in two modes:
  - Google mode (the key in config.js)
  - Drawn mode (serve an empty key by intercepting `assets/js/config.js`)
- Both modes:
  - no console errors
  - no `securitypolicyviolation` events
  - every place shows
  - filters and counts are correct
  - the card opens from a pin, from the list and from `index.html#angkor-wat`
  - Add to trip writes `ud.mustSee` and opens `plan.html`
- 360 px wide phone: no sideways scrolling, the bottom sheet works, and touch targets are at least 44 px.
- Keyboard only: you can reach search, chips, the list, pins and every card button. Escape closes the card, and focus is always visible.
- Without the drawn map, the page loads under 250 KB of our own files, not counting Google.

**Note about Claude's cloud machine:** its network blocks `maps.gstatic.com`, so the Google map cannot fully draw there. Test the Google code paths (markers are created, no errors) and the drawn map, then ask the owner to look at the Google map on their Mac.

## Out of scope

- Planner logic: the Trip planner chat.
- Place and province pages: the Pages chat.
- Adding or changing data: the Data chat.
- Partner forms: the Partners chat.

## Interfaces

- `ud.mustSee` and the link formats in `AGENTS.md`.
- Category colours come from `CATS`. Badges and buttons come from `site.css`.
- Planner and Pages may reuse your drawn-map code. Write `assets/js/explore/drawn.js` so it can be imported on its own, and say so in Status.

## Status

- 19 Dec 2026: Brief written by the main chat.
- 19 December 2026, step 1 done: the home page now uses `assets/css/explore.css` and ES modules in `assets/js/explore/` (`main.js`, `state.js`, `drawn.js`, `gmap.js`, `filters.js`, `list.js`, `card.js`, `home.js`, `util.js`). The old `assets/js/map.js` is removed. `data/geo.js` loads only when the drawn map is needed. The saved categories moved from `kh-cats` to `ud.cats`. Next: step 2, filters.
  - **For the Planner and Pages chats:** `assets/js/explore/drawn.js` works on its own: `import { loadGeo, createDrawnMap } from '../explore/drawn.js'`. It brings its own styles. See the comment at the top of the file.
- 19 December 2026, **note from the Data chat:** `data/categories.json` now has three more categories: `viewpoint` (Viewpoints, `#7B4FB0`), `waterfall` (Waterfalls, `#2D5FB8`) and `village` (Villages & river life, `#5C6470`). New places will start using them soon. `data/pois.json` will get the service types `airport`, `boat-pier`, `border` and `hospital`; border records carry an `advisory` (Thai crossings closed).
- 19 December 2026, step 2 done: filters for category, travel style, popular or hidden gems, in season now, new, photo spots, reachable by and province (8 quick chips plus a list of all 25). They combine, the count updates live, and one "Clear filters" button resets them. On phones they open as a full-screen sheet. The page now uses the shared header and `site.css`. Browser checks: `node tests/explore/check.cjs` (with `python3 tools/serve.py` running). Next: step 3, search with suggestions.
- 19 December 2026, step 3 done: the search box suggests places, provinces and services as you type (accessible combobox: arrow keys, Enter, Escape; accents and letter case are ignored). Picking a province filters to it and zooms the map there. Next: step 4, the place panel.
- 19 December 2026, step 4 done: the place panel replaces the list in the side panel. It shows photos with credits (when there are any), badges (hidden gem, new, in season, not yet verified), a prominent travel warning, time to allow, best months, the season note, how to get there, photo spots and services within 10 km. Buttons: Add to trip (writes `ud.mustSee`, shows "Added" when the place is already there), Directions, Open in Google Maps, and "More about this place" (`places/<id>.html`, switched by `PLACE_PAGES_LIVE` in `panel.js`). Escape or "Back to the list" closes it and returns focus to the list. Next: step 5, the services layer.
- 19 December 2026, step 5 done: a "Services" button on the map turns the services layer on (off by default). Services from `data/pois.json` show as small grey icons from zoom 11; partners get a saffron ring and a "Partner" label. A hint button zooms in when the map is too far out. The button only appears once `pois.json` has records. Tested with fake services that are not committed: `FAKE_POIS=<file> node tests/explore/check.cjs`. Unknown service types (for example `airport`) still show, with a plain label. Next: step 6, clustering.
- 19 December 2026, step 6 done: on Google Maps, groups of 3 or more nearby places merge into a numbered teal circle until zoom 10; selecting one zooms in. The open place always stays visible. Library: `@googlemaps/markerclusterer` 2.6.2 from registry.npmjs.org, copied with its licences into `site/assets/vendor/markerclusterer-2.6.2/` (see the README there). It loads only when Google Maps is used. Next: step 7, the phone layout with a bottom sheet.
- 19 December 2026, step 7 done: desktop keeps the list on the left (400 px, 360 px on small laptops) and the map on the right. Phones and tablets up to 900 px get a full-screen map with a bottom sheet that snaps to peek, half and full: drag the handle, tap it, or use Enter and the arrow keys. Opening a place raises the sheet halfway and centres the pin above it. The route, seasons and tips stay below the map, with links to them at the end of the list. Google's map buttons move to the top right, clear of the sheet. The phone checks are in `tests/explore/check.cjs`. Next: step 8, facts on the home page.
  - **For the main chat:** the shared header wraps to three rows on a 360 px phone (about 145 px high), which takes space from every page and most from the map. A compact phone menu in `site.css` would help all pages.
  - **For the Planner chat:** `plan.html` asks for `data/trips.json`, which does not exist yet, so the console shows a 404 there.
- 19 December 2026, step 8 done: places with an `advisory` get a red "!" on their pin and list item, and the travel warning box in the panel is now large and bordered, with the date checked and a link to the official advice. Hidden gems get a star on their pin (Plan section 6). The rainfall chart now uses the World Meteorological Organization averages for Phnom Penh (1982 to 2024), the same figures as the Pages chat's weather guide, with the source linked. The green season reads May–Oct to match that guide. Each tip links to its guide, where the sources are listed. Every route stop is checked against `places.json`. Next: step 9, the address remembers the view.
- 19 December 2026, step 9 done: the address remembers the open place, the filters, the search words and the services layer, for example `index.html#place=koh-ker&cat=temple&pop=gem&prov=preah-vihear&services=1`. It updates as you click, so any view can be copied and shared. Old links such as `index.html#angkor-wat` still open that place. **All nine steps of this brief are built.**
- 19 December 2026, final check: the checks in `tests/explore/check.cjs` pass (103 of them) in Google mode and drawn mode, on desktop and on a 360 px phone: no console errors, no security-policy (CSP) errors, counts and filters correct, the card opens from pins, the list and links, keyboard use works, touch targets are at least 44 px, and nothing scrolls sideways. The first load is 200 KB of our own files in drawn mode (plus the 188 KB drawn map) and 238 KB in Google mode, about 55 to 69 KB once compressed. The drawn-map code and the Google code each load only when needed. Fixed: the travel warning text was unreadable in dark mode, and the tip headings on the teal band now use a lighter saffron (#f2b63c, 5.4:1) so they pass 4.5:1.
  - **For the owner:** open the home page on your Mac (`python3 tools/serve.py`, then http://localhost:8000) and check the Google map: pins, numbered groups when zoomed out, and the place card. Claude's cloud machine cannot load all of Google's map files, so that part is checked only partly here. On your phone, try dragging the panel at the bottom up and down.
  - **For the Data and Partners chats:** the services layer is ready. As soon as `data/pois.json` has records, a "Services" button appears on the map. Partners need `partner.since` and, if set, `partner.until` dates; outside those dates they show without the ring. Booking links show a "Book" button with `rel="sponsored"` and an affiliate note, so update `privacy.html` before adding any.
  - **For the Pages chat:** the home page links to `seasons.html`, `guides/weather.html` and five guides from the tips. The rainfall chart uses the same WMO figures as `guides/weather.html`; if you change them there, tell this chat.
- Next (not in the brief, ideas only): a "near me" button (the security headers already allow location on our own pages), and showing trails from the Off-road chat as a map layer.
