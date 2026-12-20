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
- **Done on 19 Dec (main chat):** the distances to the Thai land border were measured (table in `docs/research/thai-border-advice-2026-12-19.md`).
  - Banteay Chhmar (about 20 km) and Peam Krasop (about 11 km) have an `advisory`.
  - Koh Kong Krao (36 km) and Tatai (24 km) are outside the UK's 20 km zone, so they need none.
  - All 8 place and 7 province warnings now include the UK's landmine warning.
  - Keep that sentence in any new Thai-border `advisory`.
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
- 19 December 2026, end of session 1. **88 places, 6 services.**
  - **Done:**
    - Step 1: all 50 original places have sources and checked coordinates (or a note saying why the old point was kept). `access`, `bestMonths` and `seasonNote` are filled where a source supports them. Advisories: Preah Vihear, Banteay Chhmar, Peam Krasop.
    - Step 2 (part): 38 new places. Preah Sihanouk now has 14. Oddar Meanchey, Banteay Meanchey, Kratie, Mondulkiri, Ratanakiri and Kampong Thom reached 3. Base towns now in 21 provinces. New advisories: Samraong, Anlong Veng, Pol Pot's cremation site, Pailin, Koh Kong town.
    - Step 3: categories and build checks (see above). `build_data.py` now also checks `photos` on services (request from the Partners chat).
    - Step 4 (part): airports KTI, SAI and KOS; border crossings Bavet, Kaam Samnor and Trapeang Kriel.
    - Step 5: `docs/SOURCES.md` written. Step 6: `docs/PHOTOS.md` started (rules, owner steps, the 50-place list with Commons search links; no candidates yet).
  - **Why it stopped:** web search allows about 200 searches per turn, and this turn used them all. A new message from the owner gives a fresh budget.
  - **Next (session 2):**
    1. Find coordinates for these researched places, then add them. Their facts, draft descriptions and sources are saved in `docs/research/places-pending-2026-12-19.json`:
        - `victory-beach`, Victory Beach (Preah Sihanouk): no coordinates found. Source so far: https://www.lonelyplanet.com/points-of-interest/victory-beach/441780
        - `phsar-leu`, Phsar Leu Market (Preah Sihanouk): no coordinates found. Source so far: https://helloangkor.com/attractions/phsar-leu-market/
        - `sok-san-beach`, Long Beach (Sok San Beach) (Preah Sihanouk): no coordinates found. Source so far: https://movetocambodia.com/island-guides/koh-rong/geography-and-beaches/
        - `phnom-yat`, Phnom Yat (Pailin): no coordinates found. Source so far: https://en.wikivoyage.org/wiki/Pailin
        - `phnom-khiev-waterfall`, Phnom Khiev Waterfall (Pailin): no coordinates found. Source so far: https://www.lonelyplanet.com/points-of-interest/phnom-khieu-waterfall/1458559
        - `koh-sampov-meas`, Koh Sampov Meas (Pursat): no coordinates found. Source so far: https://www.lonelyplanet.com/points-of-interest/koh-sampovmeas/499640
        - `osoam`, O'Som (Osoam) community, Cardamom Mountains (Pursat): no coordinates found. Source so far: https://phnompenhpost.com/travel/osoam-hidden-paradise-heart-cardamom-mountains
        - `banteay-top`, Banteay Top (Banteay Meanchey): no coordinates found. Source so far: https://www.lonelyplanet.com/points-of-interest/banteay-top/499460
        - `sambor`, Sambor and Wat Sorsor Moi Roy (100-column pagoda) (Kratie): no coordinates found. Source so far: https://www.tourismcambodia.com/travelguides/provinces/kratie/what-to-see/262_the-100-column-pagoda.htm
        - `sea-forest`, Sea Forest viewpoint (Samot Chhoeu) (Mondulkiri): no coordinates found. Source so far: https://www.lonelyplanet.com/points-of-interest/wat-phnom-doh-kromom/1469086
        - `ka-chanh`, Ka Chanh Waterfall (Ratanakiri): no coordinates found. Source so far: https://helloangkor.com/attractions/ka-chanh-waterfall
        - `cha-ong`, Cha Ong Waterfall (Ratanakiri): no coordinates found. Source so far: https://www.tourismcambodia.com/travelguides/provinces/rattanakiri/what-to-see/222_cha-ong-waterfall.htm
        - `sopheakmit`, Sopheakmit Waterfall (Preah Nimith) (Preah Vihear): no coordinates found. Source so far: https://m.phnompenhpost.com/travel/cambodias-largest-waterfall-flowing-between-two-nations
        - `chambok`, Chambok community-based ecotourism site (Kampong Speu): no coordinates found. Source so far: https://tourismcambodia.com/travelguides/provinces/kampong-speu/what-to-see/376_chambok-ecotourism-site.htm
        - `kampong-chhnang-floating-village`, Kampong Chhnang floating villages (Chong Kos and Phoum Kandal) (Kampong Chhnang): no coordinates found. Source so far: https://www.lonelyplanet.com/cambodia/northwestern-cambodia/kompong-chhnang/attractions/chong-kos-floating-village/a/poi-sig/1632854/355865
        - `tatai-waterfall`, Tatai waterfall (Koh Kong): no coordinates found. Source so far: https://www.lonelyplanet.com/pois/1517557
        - `phnom-chhngok`, Phnom Chhnork cave temple (Kampot): no coordinates found. Source so far: https://en.wikipedia.org/wiki/Phnom_Chhnork
        - `ba-phnom`, Ba Phnom (Prey Veng): no coordinates found. Source so far: https://en.wikipedia.org/wiki/Ba_Phnum_District
        - `prasat-basak`, Prasat Basak (Svay Rieng): no coordinates found. Source so far: https://www.tourismcambodia.com/travelguides/provinces/svay-rieng/what-to-see/65_prey-ba-sak.htm
    2. Still to research, to reach 3 places in every province:
       - Tbong Khmum (0): Suong town, Banteay Prei Nokor / Memot earthworks, Chup rubber plantation
       - Kandal (1): Koh Dach silk island, Kien Svay
       - Takeo (2): Tonle Bati, Phnom Tamao, Takeo town (base town)
       - Kampong Cham (2): Wat Nokor, Phnom Pros and Phnom Srei
       - Kampong Speu (2): Kampong Speu town (base town)
       - Also the planned Kampot and Kep gems: Kampong Trach caves, Secret Lake, Teuk Chhou, Kep National Park.
    3. Services: coordinates for the closed Thai crossings (Poipet, Cham Yeam, O'Smach, Choam, Psar Prum, Duong) and Prek Chak; boat piers (Sihanoukville, Kep, Phnom Penh, Chong Kneas); public hospitals (Calmette, Khmer-Soviet Friendship, Preah Kossamak, Kantha Bopha, Angkor Hospital for Children). The old Phnom Penh airport (PNH) closed on 8 September 2025 and is left out on purpose.
    4. Photo candidates for `docs/PHOTOS.md`.
  - **Owner, please check:** the list "What the owner should check on the ground" in `docs/SOURCES.md` (border advisories monthly, approximate pins, base towns).
  - **Owner, to speed this up:** start the next Data session on the cloud environment **"unmarked-destination"** (created today; it allows Wikidata, Wikipedia, Wikimedia Commons and gov.uk). On that environment Claude can read coordinates and photo licences directly instead of through search summaries.
  - **For the Planner chat:** `access`, `bestMonths`, `visitHours` and `base-town` are now filled for most places. Places with an `advisory` near the Thai border are tagged `border-area`.
  - **For the Pages chat:** `sunrise` is tagged where a source supports it (Angkor Wat); no `lotus` place is sourced yet. Sunset spots are tagged `sunset`. Tbong Khmum still has no places (next session).
- 19 December 2026, **request from the Planner chat** (no rush, in this order):
  1. **Boat piers** as services (`type: "boat-pier"`): Sihanoukville to the Koh Rong islands, Kep to Koh Tonsay, Koh Kong to Koh Kong Krao, Chong Kneas for the Tonle Sap. The planner sends island trips through the nearest pier; until then it uses the nearest town, which is less accurate.
  2. **Base towns on the main roads**, so long days by motorbike or bicycle can end in a real town instead of "a town on the way": Takeo town, Kampong Speu town, Kampong Thom is done, and anything on National Roads 4, 5 and 6 between the big towns.
  3. **`photoSpots`** with `bestTime` wherever a source supports it: the planner shows them as optional photo stops along the route.
  4. `access.vehicles` for the remaining places with an empty list (the planner shows "Access not yet checked" on them).
- 20 December 2026, round 2 done. **Session 1 has stopped.** It will not edit `data/*.json` or `site/data/` again; session 2 (on the "unmarked-destination" environment) takes over from here.
  - **Now:** 108 places, 13 services. 23 of 25 provinces have 3 or more places; Preah Sihanouk has 14; every province has a `base-town`. `build_data.py`, `build_pages.py` and `check_links.py` pass (0 broken links). Map checked in a browser at 1280 px and 360 px: no console errors; with Google Maps the pins cluster, and single pins plus cluster counts add up to 108.
  - **Added in round 2:** 20 places (Tbong Khmum's first 3, Kandal, Takeo, Kampong Cham, Kampong Chhnang, Pailin, Prey Veng, Pursat, Kampong Speu town and Sre Ambel on National Road 4, Stung Treng, Ratanakiri, Spean Praptos, Kep National Park); access for the 4 Angkor Park temples; 7 services (Calmette, Khmer-Soviet Friendship and Angkor Hospital for Children; Phnom Penh passenger terminal; Sihanoukville Autonomous Port; Poipet and O'Smach, closed).
  - **Left for session 2:**
    1. **Pailin and Svay Rieng** need a third place each (no sight with published coordinates was found by search).
    2. **21 places and 14 services** waiting for coordinates. Facts, draft descriptions and sources are in `docs/research/places-pending-2026-12-19.json` (updated today). Services left: the Thai crossings Cham Yeam, Choam, Psar Prum and Duong; Prek Chak (Vietnam); piers at Kep, Koh Kong town, Chong Kneas and the old Serendipity pier; hospitals Preah Kossamak, Kantha Bopha (Phnom Penh), Jayavarman VII (Siem Reap), and the Battambang and Preah Sihanouk referral hospitals. Lead: Open Development Cambodia has a dataset of government referral hospitals.
    3. **Weak pins** to re-check with Wikipedia or Wikidata: Banteay Prei Nokor (only an unsourced talk-page point), Ba Phnom, Longvek, Phnom Da, Phnom Santuk, Preah Khan of Kompong Svay (UNESCO UTM point in `notes`), Peam Krasop boardwalk, Kampong Chhnang pottery, Kep crab market, Kampot pepper farms; islands and parks pinned on their centre instead of the pier.
    4. **Planner requests still open:** `photoSpots` (no source gave exact coordinates, for example the Angkor Wat north pool); `access.vehicles` is still empty only for Preah Vihear (closed), Banteay Chhmar and Areng Valley; more piers (above).
    5. **Photos (step 6):** left to session 2 as the main chat asked. Session 1 found no candidates.
    6. Optional: cut place `description` drafts that read like guidebook text, and set `bestMonths` where a source gives a season.
  - **Owner, please check:** the list in `docs/SOURCES.md` (updated today), especially the monthly border-advisory check and the weak pins above.

