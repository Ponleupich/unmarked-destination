# Workstream: Trip planner

**Chat:** "Unmarked Destination: Trip planner" (Claude Code, Opus 5.5, high effort, tag `unmarked-destination`)

## Goal

Build the main feature from `docs/PLAN.md` section 4.2: a trip planner that turns "4 days from Phnom Penh by car, we like beaches and cafés" into a day-by-day plan. It should include driving times, rest breaks, lunch, photo stops and a town to sleep in each night, and change automatically when the traveller changes days, vehicle or pace. Version 1 runs entirely in the browser with estimates, and costs nothing to run.

## Read first

`AGENTS.md`, `HANDOVER.md`, `SECURITY.md`, `docs/PLAN.md` (sections 3, 4.2 and 7), `docs/DATA.md` (especially "Empty fields" and "Itineraries"), `docs/DESIGN.md`.

## What exists today

- `site/plan.html`: a "coming soon" page using the shared header and footer.
- Data:
  - `site/data/places.json`, or `window.PLACES` from `places.js`: 50 places, 10 tagged `base-town`.
  - `pois.json` and `trails.json` are empty for now.
  - Many places still have empty `access`, `bestMonths` and `styles`. The Data chat is filling these in.

## You own

- `site/plan.html`
- `site/assets/js/planner/`
- `site/assets/css/planner.css`
- `site/trips/`
- `data/trips.json`
- `tests/planner/`
- `tools/build_trips.py` (if you make it)

## Build, in this order

1. **The engine: pure ES modules in `assets/js/planner/` with no DOM code,** so they can be unit tested.
   - **`geo.js`:**
     - haversine distance
     - road factor: 1.35 paved, 1.6 dirt or gravel; use 1.4 when unknown
     - leg time from vehicle speeds: bus 45, car 50, motorbike 40, off-road 20 km/h on dirt and 40 km/h on paved, bicycle 14 km/h
   - **`score.js`:** score places by style match, must-see, season fit for the trip dates, access for the vehicle, and a balance of popular places and hidden gems. Places to avoid are dropped.
   - **`route.js`:** greedy insertion from start to finish, then 2-opt improvement. Keep detours short.
   - **`days.js`:** split the route into days.
     - Leave at 07:30 (08:30 when relaxed) and arrive by 17:30. Never plan driving after dark.
     - Daily driving limit: relaxed 3 h, normal 5 h, packed 7 h, or the traveller's own limit.
     - Visit time comes from `visitHours`. Multi-day places (24 h or more) take whole days.
     - Each night ends in a `base-town` place, or in a `city` place if no base town is in reach.
   - **`stops.js`:**
     - Rest breaks after 2 h of driving by car, van or bus, 90 min on a motorbike or off-road, 60 min on a bicycle.
     - Put each break at the best service within 5 km of the route: café, rest stop, fuel or restaurant, with partners first and labelled "Partner". If there is none, use the nearest place or town within 10 km. If there is none of those, add a plain "Rest break, about 15 min" at that point.
     - Add a lunch stop between 12:00 and 13:30.
   - **`points.js`:** photo spots and viewpoints within 3 km of the route, with the best time of day.
   - **`trip.js`:** trip format v1 (`docs/DATA.md`).
     - Encode and decode share links as `plan.html#trip=<base64url JSON>`.
     - Save and load `localStorage['ud.trip']`.
     - Read and then clear `ud.mustSee` (sent from the map's "Add to trip").
   - **Travel modes:**
     - **Public bus + tuk-tuk:** bus between base towns (45 km/h plus 30 min to board). Other places are day trips by tuk-tuk (about 25 km/h) within about 25 km of that night's base town.
     - **Car with driver** and **self-drive car:** a driving route.
     - **Motorbike:** shorter days and more breaks.
     - **Off-road:** may use trails from `TRAILS` as stops, timed by distance and surface, once trails exist.
     - **Bicycle:** short days.
   - **Unknown access:** if `access.vehicles` is empty, allow road vehicles and show "Access not yet checked".
   - **Travel warnings:**
     - Never add a place with an `advisory` (closures, border areas) by yourself. If the traveller picks it as a must-see, show the warning and its source.
     - Never route across the Thai land border while those crossings are closed (see `docs/research/content-research-2026-12-18.md`).
2. **The page (`plan.html`).** A short 4-step form with good defaults:
   1. start and finish
   2. days (1–14, default 4) and start date
   3. how you travel and pace
   4. styles, must-see places, places to avoid, and the longest drive in a day

   Then the results:
   - **Day cards** with a timeline: depart, drive, rest, visit, lunch, photo stop, check in.
   - **Day totals:** km, driving hours, places, rest stops and photo points, all marked as estimates (`.estimate`).
   - **Warnings:**
     - season, from `bestMonths` and `seasonNote`
     - long days
     - off-road sections
     - must-see places that do not fit
   - **A map** with each day's route in its own colour, drawn as straight segments because these are estimates. Use Google Maps when it loads, otherwise the drawn map. You may import the Explore chat's `drawn.js` once it exists, or copy what you need.
3. **Auto-adjust.**
   - Changing days, vehicle, pace or styles re-plans at once.
   - Reorder stops by drag or by up and down buttons (keyboard friendly), remove or add stops.
   - "More relaxed" and "Fit more in" buttons.
4. **Export.**
   - "Open in Google Maps" for each day: `https://www.google.com/maps/dir/?api=1&origin=..&destination=..&waypoints=a|b|c&travelmode=driving`. Google allows up to 9 waypoints on desktop and fewer on phones (as few as 3), so split long days into parts.
   - Share link.
   - Print layout (`@media print`).
   - GPX download made in the browser, with waypoints and route.
5. **Ready-made trips** in `data/trips.json`:
   - Each one is format v1 plus `id`, `title`, `summary` and `province`.
   - Start with the trips from `docs/PLAN.md` that today's data supports. Leave the Mondulkiri off-road trip until real trails exist.
   - Run `python3 tools/build_data.py`, which copies the file to `site/data/trips.json`.
   - Show them as cards on `plan.html`.
   - Optional later: static pages `site/trips/<id>.html` made by `tools/build_trips.py`. Then ask the Pages chat to include them in the sitemap.
6. **Exact roads (optional in v1).**
   - An "Exact roads" button on one day asks Google for real roads, only when clicked, and caches the result.
   - Check Google's current documentation for which JavaScript routing API new projects should use (the older Directions service is "legacy"). Write the exact steps the owner must take to enable that API on the key in Status.
   - If the API is not enabled, show a calm message and keep the estimates.
7. **Disclaimer** next to the results: estimates only, allow extra time, no night driving. Link to the terms page.

## Acceptance checks

- Unit tests pass: `node --test tests/planner/`. They cover:
  - distance maths
  - 2-opt never makes a route longer
  - no day goes over its driving limit or arrives after 17:30
  - rest breaks at the right intervals for each vehicle
  - encode and decode round trip
  - must-see places are kept, or flagged as impossible
  - bus mode keeps day trips within range of the base town
- **Example check:** "Phnom Penh, 4 days, car, normal pace, beach + food". It gives sensible days through Kampot, Kep and Sihanoukville:
  - every night in a base town
  - no day over 5 h driving
  - a break at least every 2 h of driving
- Switching car → motorbike changes speeds and break frequency. 4 → 5 days spreads the plan out.
- "Add to trip" on the map fills in must-see. A share link opened in a new browser gives the same plan.
- Under `tools/serve.py`:
  - no console errors and no CSP violations
  - works at 360 px
  - works by keyboard
  - print view is readable

## Out of scope

- Changing places data: ask the Data chat in its Status section.
- Trail tracks: the Off-road chat.
- The home map: the Explore chat.

## Interfaces

- `ud.mustSee`, `ud.trip`, trip format v1 and the `base-town` tag (all in `AGENTS.md`).
- Services from `POIS`: types `cafe`, `rest-stop`, `fuel`, `restaurant`, `hotel`, `guesthouse`, with `partner` set for partners.
- Trails from `TRAILS`, with tracks at `site/data/trails/<id>.geojson`.

## Status

- 19 Dec 2026: Brief written by the main chat. Not started.
- 19 December 2026, session 1: **steps 1, 2, 3, 4, 5 and 7 done. Step 6 (exact roads) not started.**
  - **Engine** (`site/assets/js/planner/`, no DOM): `geo.js` (distances, road factors, speeds, modes), `score.js`, `route.js` (cheapest insertion + 2-opt), `days.js` (day timelines and splitting), `stops.js` (rest breaks, lunch, stays), `points.js` (photo spots within 3 km), `trip.js` (format v1, share links, `ud.trip`, `ud.mustSee`), `export.js` (Google Maps links, GPX), `plan.js` (ties it together).
  - **Tests:** `node --test tests/planner/` runs 28 tests, all passing: distance maths, 2-opt never longer, no day over its limit or after 17:30 for every mode and pace, break intervals per vehicle, share round trip, must-see kept or flagged, advisories never added, bus day trips near the base town, and every ready-made trip fits its days.
  - **Page** (`plan.html`, `assets/css/planner.css`, `page.js`, `mapview.js`): 4-step form, day cards with a timeline (depart, drive, rest, visit, lunch, photo stop, night), day totals marked as estimates, warnings (season, long days, off-road, must-sees that do not fit, travel advisories with their source), a map with one colour per day (Google Maps, or the drawn map), move and remove buttons, More relaxed / Fit more in, share link, GPX, print, and "Open in Google Maps" per day (at most 3 waypoints per link, so phones work). Checked with Playwright at 1280 px and 360 px: no console errors, no CSP errors, no sideways scrolling; "Add to trip" from the map, a share link in a fresh browser and the keyboard all work.
  - **Ready-made trips** in `data/trips.json`: Kampot, Kep and the islands (4 days); Angkor, Kulen and Koh Ker (5); Sihanoukville and Koh Rong (3, bus); Battambang and the northwest by scooter (4). The family and green-season trips wait for data: no places carry the `family` style yet, and few have `bestMonths`. The Mondulkiri off-road trip waits for real trails.
  - **Choices worth knowing** (all in the code, easy to change):
    - Bus days may be up to 1.6 times the pace's driving limit, because the traveller is not driving. Motorbike, off-road and bicycle days are 0.8 times the limit ("shorter days").
    - Bus mode day trips by tuk-tuk reach about 30 km (straight line) from the base town, not 25, so classics like Banteay Srei from Siem Reap stay possible.
    - A rest break is skipped when the next stop is less than 15 minutes away.
    - Towns of 24 hours or more (`visitHours`) get a 3-hour first look; spare days become free days in the town with the most suggested days.
    - When no base town is in reach on a long ride, the night is "a town on the way (not in our guide yet)" with a warning.
    - `docs/DATA.md` now lists the optional trip fields (`end`, `date`, `must`, `avoid`, `maxDrive`, `nights`) and the `trips.json` format.
  - **Next:**
    1. Step 6, exact roads. This machine cannot open developers.google.com, so the current Google routing API could not be checked; it was left out rather than guessed. A session on a network that allows developers.google.com can add it. The owner will then need to enable that API (probably the Routes API) on the key and add it to the key's allowed APIs; exact steps will be written here then.
    2. Optional static pages `site/trips/<id>.html` (then ask the Pages chat for the sitemap).
    3. Family and green-season trips once the data has `family` styles and `bestMonths`.
  - **Owner:** nothing to do now. Try it: open the site, click "Plan a trip", change the days, the way you travel or the styles, and watch the plan change. Click "Use this trip" on a ready-made trip.
  - **Data chat:** requests are in its Status (boat piers, base towns on the main roads, photo spots, remaining `access`).
  - **Explore chat:** "Add to trip" already works with the planner (it reads and then clears `ud.mustSee`).
