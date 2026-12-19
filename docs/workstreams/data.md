# Workstream: Places and services data

**Chat:** "Unmarked Destination: Places and services data" (Claude Code, Opus 5.5, high effort, tag `unmarked-destination`)

## Goal

Make the data good enough for the planner and the place pages:
- grow from 50 to **at least 100 places**, covering **all 25 provinces** (at least 3 each) with **at least 12 in Preah Sihanouk** (Sihanoukville and the islands come first)
- fill in the fields the planner needs for every place
- prepare photo candidates with proper licences

Everything must come from sources you can cite. Nothing is invented.

## Read first

`AGENTS.md`, `HANDOVER.md`, `SECURITY.md`, `docs/PLAN.md` (section 8), and **`docs/DATA.md` closely**. It defines every field, the 25 province names, the photo rules, the "empty means unknown" rule and the `advisory` field.

Then read `docs/research/content-research-2026-12-18.md`, research from 18 December 2026 that another chat did:
- **Done on 19 Dec:** from Part 1, Preah Vihear now has an `advisory`, and the Battambang and Kampong Cham descriptions were updated.
- **Still to do:** check how far Banteay Chhmar, Peam Krasop, Koh Kong Krao and Tatai are from the Thai border, and add an `advisory` where official advice covers them.
- The land borders with Thailand have been closed since June 2025. Any border checkpoint you add must show its current status as an `advisory`.

## What exists today

- `data/places.json` has 50 places in 19 provinces. No places yet in Oddar Meanchey, Pailin, Prey Veng, Pursat, Svay Rieng or Tbong Khmum.
- Most places have empty `access`, `bestMonths`, `styles`, `photoSpots` and `sources`. Coordinates are approximate.
- 10 places are tagged `base-town`.
- `data/pois.json` and `data/trails.json` are empty.
- `tools/build_data.py` checks everything and writes `site/data/`.

## You own

- `data/places.json`, `data/pois.json`, `data/categories.json`, `data/styles.json`
- `tools/build_data.py`
- `site/assets/img/places/`
- `docs/SOURCES.md`, `docs/PHOTOS.md`

Keep `docs/DATA.md` in step with any field or type you add. It is a shared file, so make small edits and explain them.

## Build, in this order

1. **Fix and enrich the 50 existing places.** Never change an existing `id`.
   - **Coordinates:** check each against a reliable source (official site, Wikidata or Wikipedia coordinates found through search). Record where each came from in `notes` (a private field, not published), and add the source URL to `sources`.
   - **`styles`, `access` (`surface`, `vehicles`), `bestMonths`, `seasonNote`, `tags`:**
     - Fill in what sources support.
     - Leave a field empty when unknown, because empty means unknown.
     - Tag every provincial town with places to stay as `base-town`. The planner needs at least one per province where possible.
   - **`photoSpots`:** only where a source or a well-documented viewpoint supports it.
   - **`description`:** your own words, 1–3 sentences. Never copy other guides.
   - Keep `verified: false`. Only the owner sets `true`, after checking.
2. **Add places to reach 100+.** Order of work:
   1. Preah Sihanouk: beaches, islands, viewpoints, waterfalls, markets.
   2. The 6 empty provinces.
   3. Every province up to at least 3.
   4. Hidden gems, seasonal places and viewpoints across the country.

   For each new place:
   - at least one source URL
   - checked coordinates
   - all fields filled where known
   - `addedOn` and `updatedOn` set to today's date
3. **Categories.** If the new places need them, add `viewpoint`, `waterfall`, `island` or `village` to `data/categories.json`.
   - Each needs a distinct pin colour (never saffron `#e6a019`) with good contrast on teal and white.
   - Update `docs/DATA.md`.
   - Tell the Explore chat in its Status section.
4. **Services (`pois.json`), public infrastructure only for now:**
   - international border checkpoints
   - main ferry and boat piers (for example Sihanoukville to the Koh Rong islands)
   - international airports (Phnom Penh, Siem Reap–Angkor, Sihanouk). If needed, add an `airport` type to `docs/DATA.md` and `build_data.py`.
   - major public hospitals with an official page

   Cafés, hotels, rentals and other businesses come **only** through the owner and the Partners chat (with permission). Do not add them.
5. **`docs/SOURCES.md`:** the main sources used and how reliable each is (official, Wikidata, NGO, news), plus what still needs checking on the ground.
6. **Photos, `docs/PHOTOS.md`.** For the 50 most important places, list 1–3 candidate photos from Wikimedia Commons (or official sources that allow reuse), each with:
   - file page URL
   - author
   - exact licence (it must be one allowed in `docs/DATA.md`)
   - suggested alt text

   Do not hotlink.

   **If the files can be downloaded:**
   1. Convert to WebP at 1600 px, under 300 KB.
   2. Place them in `site/assets/img/places/<id>/`.
   3. Add them to `photos`.

   **If downloading is blocked:** write simple steps for the owner instead (download, convert with squoosh.app, drop into the folder).
7. **Duplicate guard (optional).** Add a warning to `build_data.py` when two records are within 200 m and have similar names.

## Research notes

- Use web search for facts. Prefer official sources: the Ministry of Tourism, the APSARA National Authority, provincial tourism departments. Then Wikidata and Wikipedia, then reputable NGOs and news.
- **Never** take data, coordinates, photos or reviews from Google Maps.
- OpenStreetMap only if the owner approves, with attribution.
- Fees and opening hours: only from an official source, with the date checked. Otherwise leave them out.
- **If fetching pages is blocked:** Claude's cloud machine allows only some hosts. Ask the owner to allow specific hosts in the environment's network settings, for example `www.wikidata.org`, `commons.wikimedia.org`, `upload.wikimedia.org` and `en.wikipedia.org`. Explain it simply. Meanwhile work from search results.

## Acceptance checks

- `python3 tools/build_data.py` passes.
- At least 100 places, all 25 provinces with at least 3, Preah Sihanouk at least 12, and at least one `base-town` per province where one exists.
- Every place has at least one source, checked coordinates, and `verified: false` unless the owner said otherwise.
- Every `advisory` has a source and a `checkedOn` date less than a month old.
- No duplicates. No changed ids.
- The home map still shows every place. Check under `tools/serve.py` that the pin count equals the number of places, with no console errors.
- `docs/SOURCES.md` and `docs/PHOTOS.md` are written.

## Out of scope

- Map interface: the Explore chat.
- Place pages: the Pages chat.
- Partner businesses: the Partners chat.
- Trails: the Off-road chat.

## Interfaces

- Province names must match the 25 in `docs/DATA.md`. The Pages chat builds province pages from them.
- The planner relies on `base-town`, `access`, `visitHours`, `bestMonths` and `styles`. Fill these first.
- If you add a field, document it in `docs/DATA.md` and mention it in your Status section.

## Status

- 19 Dec 2026: Brief written by the main chat. Not started.
- 19 December 2026, step 3 (categories and build checks) done:
  - New categories `viewpoint`, `waterfall` and `village` in `data/categories.json` (Explore chat told in its Status).
  - `tools/build_data.py`: new service type `airport`; services can carry an `advisory`; non-blocking warnings for likely duplicates (within 200 m, similar names), advisories older than a month, places without sources, and provinces under 3 places or without a base town.
  - Network: this cloud machine cannot open Wikidata, Wikipedia or Wikimedia Commons, so research uses web search results. A personal cloud environment named "unmarked-destination" that allows those sites now exists; start future data sessions on it (see the owner notes below).
  - Next: step 1 (check and enrich the 50 places) and step 2 (new places), research running.

