# Data guide

All map content lives in `data/` as JSON. This is the source that people edit. After any change, run:

```bash
python3 tools/build_data.py
```

It checks the rules below, then writes the public copies the website loads into `site/data/`. If the data breaks a rule, it lists the problems and writes nothing. Never edit `site/data/` by hand, and do not commit data that fails the check.

Pages read the public copies (paths are relative to the site root) in one of two ways:

- `fetch('data/places.json')` from ES module scripts (preferred for new code). The same works for `pois.json`, `trails.json`, `categories.json` and `styles.json`.
- `<script src="data/places.js">`. It sets `window.CATS`, `window.STYLES`, `window.PLACES` (with the short keys `cat`, `prov`, `time`, `desc` and `gem` that the original map page uses) and `window.POPULAR`. Likewise `data/pois.js` sets `window.POIS` and `data/trails.js` sets `window.TRAILS`.

Any other `data/*.json` file, such as the planner's `trips.json`, is copied to `site/data/` as it is.

**Private fields:** a key that starts with `_` (for example `_contactPerson`), or the key `notes`, is left out of the public copies. It is still in the git repository, so **never put personal data in `data/` at all.**

## Rules for every record

- Keep one record per line in `data/*.json` (as now), so every change shows as one line in the history.

- `id`: kebab-case, unique across places, services and trails, and never renamed (links and saved trips point to it).
- `lat`, `lon`: decimal degrees inside Cambodia. Use 4–5 decimals for a real location.
- `verified`: `false` until a person has checked the location and facts on the ground or against an official source. The site shows unverified records with a small "Not yet verified" note.
- `sources`: URLs that back up the facts (official site, Wikipedia, government notice).
- Never invent a business, phone number, price, opening time, rating or review. If a fact is unknown, leave the field empty.
- Photos must have a licence that allows use on this site, and a credit line (see "Photos").

## data/categories.json

What kind of place it is. Each place has exactly one `category`. Colours are the pin colours.

```json
{ "id": "temple", "name": "Temples & heritage", "color": "#C97A0A" }
```

Ids: `temple`, `nature`, `beach`, `city`, `food`, `viewpoint`, `waterfall`, `village` (added 19 December 2026). Islands stay under `beach` ("Beaches & islands"). Add a new category here first, then use it.

## data/styles.json

Travel styles: who a place is for. A place can have several `styles`. The trip planner and the map filters both use them.

Ids: `culture`, `history`, `nature`, `explore`, `offroad`, `beach`, `food`, `cafe`, `photo`, `family`, `relax`.

## data/places.json: destinations

Things worth travelling to. One object per place:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | See rules |
| `name` | string | English name as travellers know it |
| `nameKm` | string, optional | Khmer name, only if checked |
| `category` | string | One id from `categories.json` |
| `province` | string | One of the 25 names below, spelled exactly like that |
| `lat`, `lon` | number | Location of the main entrance or centre |
| `popular` | boolean | `true` for places most visitors already know; everything else shows as a hidden gem |
| `styles` | string[] | Ids from `styles.json` |
| `visit` | string | Time to allow, as shown to people: `"2–3 hours"`, `"Full day"` |
| `visitHours` | number | The same as a number for the planner. 24 or more means a multi-day stay (24 per day) |
| `description` | string | 1–3 plain sentences |
| `bestMonths` | number[] | Months that suit a visit, 1–12. Empty means any time or unknown |
| `seasonNote` | string | What changes with the season, e.g. "Road impassable Aug–Oct" |
| `access.surface` | string | `paved`, `gravel`, `dirt`, `boat` or `trail` for the last stretch |
| `access.vehicles` | string[] | Which can reach it: `bus`, `car`, `motorbike`, `offroad`, `bicycle`, `boat`, `foot` |
| `photos` | Photo[] | See "Photos" |
| `photoSpots` | PhotoSpot[] | Recommended places to stand for a photo |
| `tags` | string[] | Free words for search: `sunrise`, `swimming`, `unesco`. Special tag: `base-town` marks a town with places to stay, where the planner can end a day |
| `fee` | string, optional | Only from an official source, with the date checked in `sources` |
| `advisory` | object, optional | `{ "text", "source", "checkedOn" }`: a current closure or safety warning from official travel advice (for example the UK FCDO). The map shows it as a warning; the planner never adds the place by itself and warns if it is a must-see. Re-check it at least monthly and remove it when lifted |
| `verified` | boolean | See rules |
| `addedOn`, `updatedOn` | `YYYY-MM-DD` | `addedOn` drives the "New" filter (last 60 days) |
| `sources` | string[] | See rules |

### Province names

Use exactly these 25 spellings (24 provinces plus Phnom Penh). `build_data.py` rejects any other:

Banteay Meanchey, Battambang, Kampong Cham, Kampong Chhnang, Kampong Speu, Kampong Thom, Kampot, Kandal, Kep, Koh Kong, Kratie, Mondulkiri, Oddar Meanchey, Pailin, Phnom Penh, Preah Sihanouk, Preah Vihear, Prey Veng, Pursat, Ratanakiri, Siem Reap, Stung Treng, Svay Rieng, Takeo, Tbong Khmum.

Province page slugs are the same names in kebab-case, for example `preah-sihanouk`.

### Empty fields

Many of the first 50 places still have empty `access`, `bestMonths`, `styles`, `photoSpots` and `sources`. Code must treat an empty value as **unknown**, not as "none":
- Empty `access.vehicles` means "not yet checked", so assume ordinary road vehicles can reach it and show "Access not yet checked".
- Empty `bestMonths` means "any time or unknown".

### Photos

```json
{ "src": "assets/img/places/angkor-wat/1.webp", "alt": "Angkor Wat towers at sunrise reflected in the north pool",
  "credit": "Name / Wikimedia Commons", "license": "CC BY-SA 4.0", "sourceUrl": "https://commons.wikimedia.org/...",
  "width": 1600, "height": 1067 }
```

Store images in `site/assets/img/places/<id>/` as WebP, longest side 1600 px, under 300 KB. `src` is the path inside `site/`. Keep original files off the website: the `originals/` folder is ignored by git.

`license` must be one of these:
- `own`: the owner's photo
- `CC0`
- `CC BY 2.0`, `CC BY 3.0` or `CC BY 4.0`
- `CC BY-SA 2.0`, `CC BY-SA 3.0` or `CC BY-SA 4.0`
- `partner`: a business's written permission, kept by the owner, not in the repo

The credit is always shown under the photo. `build_data.py` checks that the file exists and that `alt`, `credit` and `license` are filled in.

### PhotoSpots

```json
{ "title": "North reflecting pool", "lat": 13.4137, "lon": 103.8665, "bestTime": "Sunrise, Nov–Mar",
  "tip": "Stand at the left pond for the five-tower reflection." }
```

## data/pois.json: services along the way

Cafés, places to stay, rentals, fuel, rest stops and help. These are what the planner suggests between destinations.

| Field | Type | Meaning |
|---|---|---|
| `id`, `name`, `lat`, `lon`, `province`, `verified`, `sources`, `addedOn`, `updatedOn` | | As for places |
| `type` | string | `cafe`, `restaurant`, `hotel`, `guesthouse`, `rental-motorbike`, `rental-car`, `rental-offroad`, `rental-bicycle`, `fuel`, `rest-stop`, `atm`, `clinic`, `hospital`, `boat-pier`, `bus-station`, `border`, `airport` |
| `styles` | string[] | Optional, e.g. `cafe` + `photo` for a café with a view |
| `description` | string | 1–2 sentences |
| `contact` | object, optional | `{ "phone", "whatsapp", "telegram", "website", "facebook" }`, only as the business published or gave it |
| `partner` | object, optional | `{ "tier": "basic" | "featured", "since": "YYYY-MM-DD", "until": "YYYY-MM-DD" }`. Only for businesses with an agreement |
| `booking` | object, optional | `{ "provider": "booking" | "agoda" | "getyourguide" | "klook" | "12go", "url": "..." }`. Affiliate links are marked as such on the page |
| `priceLevel` | 1–4, optional | Only if known |
| `photos` | Photo[], optional | Same format and rules as for places (see "Photos"); `build_data.py` checks them |
| `hours` | string, optional | Only if published by the business |
| `advisory` | object, optional | As for places. Every `border` checkpoint carries its current status here (for example the Thai land borders, closed since June 2025) |

## data/trails.json: off-road and walking routes

| Field | Type | Meaning |
|---|---|---|
| `id`, `name`, `province`, `description`, `verified`, `sources`, `addedOn`, `updatedOn` | | As for places |
| `activity` | string | `dirtbike`, `4x4`, `mountain-bike`, `hike` |
| `difficulty` | string | `easy`, `moderate`, `hard`, `expert` |
| `distanceKm` | number | Measured from the track |
| `elevationGainM` | number, optional | |
| `surface` | string[] | `red-dirt`, `sand`, `rock`, `mud`, `river-crossing`, `single-track`, `paved` |
| `bestMonths` | number[] | Usually the dry season. Trails outside these months show "Likely impassable" |
| `start`, `end` | `{ "lat", "lon", "name" }` | Trailheads |
| `track` | string | `data/trails/<id>.geojson`, a path inside `site/`. `tools/build_trails.py` writes it (a GeoJSON Feature whose `geometry` is a LineString of `[lon, lat, ele]`) from a real GPS recording kept privately as `data/trails/<id>.gpx` (git ignores those files). It also writes `<id>.gpx` (clean download) and `<id>.svg` (card picture) next to it, and fills in `distanceKm`, `elevationGainM` and `track` with `--write-stats` |
| `credit` | string, optional | How the rider asked to be credited, e.g. "Recorded by Example Rider, used with permission". Process: `docs/TRAILS-INTAKE.md` |
| `waypoints` | object[] | `{ "lat", "lon", "name", "type": "fuel" \| "water" \| "rest" \| "viewpoint" \| "hazard" \| "village" }` |
| `vehicle` | string | What it needs, e.g. "250cc+ dirt bike, knobby tyres" |
| `guideRecommended` | boolean | `true` for remote or border-area trails |

Never publish a trail track that was not recorded on the ground. A planned or guessed line is not a trail.

## Itineraries (saved trips)

The planner stores a trip in the page URL hash and in `localStorage` as:

```json
{ "v": 1, "start": "phnom-penh", "days": 4, "mode": "car", "pace": "normal", "styles": ["beach","cafe"],
  "stops": [["phnom-penh"], ["kampot", "kampot-pepper"], ["kep-beach", "kep-crab"], ["otres"]] }
```

`stops` is one list of ids per day. The format version `v` must be bumped, with a converter, if the shape changes.

Optional fields (same version 1; a reader ignores fields it does not know):

| Field | Meaning |
|---|---|
| `end` | Finish id, when it is not the start |
| `date` | First day, `YYYY-MM-DD` (for season checks) |
| `must`, `avoid` | Places the traveller must see, or wants left out (id lists) |
| `maxDrive` | The traveller's longest time on the road in a day, in hours |
| `nights` | One id per day for where that night is spent (`null` on the last day, or when the planner should choose) |

`mode` is one of `bus` (public bus + tuk-tuk), `driver` (car or van with driver), `car` (self-drive), `motorbike`, `offroad`, `bicycle`. `pace` is `relaxed`, `normal` or `packed`.

### data/trips.json: ready-made trips

One trip per line: format v1 above plus `id`, `title`, `summary` and `province`. The planner chat owns this file; a test in `tests/planner/` checks that every trip fits its days.
