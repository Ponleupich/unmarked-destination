# Sources for places and services

Kept by the Data chat. Last updated 20 December 2026.

This page lists where the facts in `data/places.json` and `data/pois.json` come from, how far each kind of source can be trusted, and what still needs checking on the ground. Every record lists its own links in `sources`. The private `notes` field (never published) says where each map point came from.

## How the research was done (December 2026)

- Claude's cloud machine **cannot open** Wikipedia, Wikidata, Wikimedia Commons or the `.gov.kh` sites. All research on 19 and 20 December 2026 used **web search results** instead: the search shows a summary of each page, and the facts and coordinates were taken from those summaries.
- Coordinates were only used when a search result stated them for that exact place. Nothing was measured or guessed from a map, and nothing was taken from Google Maps.
- When two sources disagreed, both are in `notes` and the choice is explained.
- A place with no sourced coordinates was **not added** yet. It waits in the list at the end of `docs/workstreams/data.md`.
- One exception was worked out by hand: UNESCO gives Preah Khan of Kompong Svay as a UTM grid value (zone 48N, which covers all of Cambodia). It was converted to latitude and longitude and written in `notes`, but the pin was not moved.

## The sources, from most to least trusted

| Kind | Examples | Trust | Used for |
|---|---|---|---|
| Official travel advice | UK FCDO `gov.uk/foreign-travel-advice/cambodia` | High. Re-check monthly | Every `advisory` (Thai border zone, closures) |
| Official heritage and conservation bodies | UNESCO World Heritage Centre, Ramsar, APSARA, Ministry of Tourism (`tourismcambodia.com`), provincial sites (`kohkong.gov.kh`) | High | What a site is, protection status |
| Government and airline notices | Cathay Pacific and Thai Airways notices on the Phnom Penh airport move; Vietnamese government news on the Kaam Samnor crossing | High for the fact they announce | Airports and borders |
| Wikipedia | Article infobox coordinates and basic facts | Good for coordinates of towns, temples and islands; some points are rounded to the nearest minute (about 1–2 km) | Most coordinates (76 records) |
| Reputable news | Phnom Penh Post, Cambodianess, Khmer Times, RFA, Khaosod English, Nation Thailand, Japan Times | Good, but dated: note the date | Changes (bamboo train, bridges, closures, border status) |
| NGOs and research | WCS, BirdLife, DC-Cam (Khmer Rouge history sites), Dialogue Earth, Logistics Cluster (border profiles) | Good in their field | Wildlife sites, history sites, border points |
| Major guidebooks | Lonely Planet, Rough Guides, Frommer's, Wikivoyage | Medium: details go out of date | Access, distances, "how to get there" |
| Place databases | GeoNames, geodatos, latitude.to, Waymarking, Sygic, Plizio, Atlas Obscura, Swimpass, aroundus | Medium: often copied from each other; used only when Wikipedia had nothing | Some coordinates (marked "single source" in `notes`) |
| Travel blogs and booking sites | movetocambodia, helloangkor, travel agents, booking.com | Low: used only for small details, never alone for a fact that matters | Season tips, which pier boats use |

Never used: Google Maps (data, coordinates, photos or reviews), and AI-written content farms.

## Season and access

- `bestMonths` is filled only where a source gives a season: the November–April dry season for beaches, islands and towns (Rough Guides, Inside Asia), wet-season waterfalls (Kbal Chhay), water-level places (Kampong Phluk, Prek Toal, Kratie dolphins). Empty means "any time or unknown".
- `access` is filled from guidebook descriptions of the last stretch. Empty means "not yet checked".

## What the owner should check on the ground

Most important first.

1. **Border-area advisories** (Preah Vihear, Banteay Chhmar, Peam Krasop, Samraong, Anlong Veng, Pol Pot's cremation site, Pailin, Koh Kong town): re-read the UK advice each month and update `checkedOn`. The distances to the border are estimates.
2. **Pins that are still approximate:**
   - Kampong Chhnang pottery village (Andong Russei)
   - Kep crab market
   - Kampot pepper farms (pick one farm that welcomes visitors)
   - Peam Krasop boardwalk
   - Preah Khan of Kompong Svay (two points about 6 km apart)
   - Phnom Da (the pin is near Angkor Borei town, the hill is a few km south)
   - Phnom Santuk (two sources about 6 km apart)
   - Banteay Prei Nokor (the only point found is an unsourced comment on a Wikipedia talk page)
   - Ba Phnom (the pin is the ancient city of Vyadhapura, not the hill or pagoda)
   - Longvek (gazetteer point for the village named Longveaek)
   - Memot earthworks (pinned on Memot town; the earthworks are around it)
3. **Islands and parks** are pinned on their centre, not the pier: Koh Rong, Koh Rong Sanloem, Koh Russei, Koh Thmei, Koh Tonsay, Koh Kong Krao, Ream, Virachey. A pier or visitor-centre point would help the planner.
4. **Base towns** whose hotels were not confirmed by a source: Samraong, Pailin, Pursat, Sisophon, Prey Veng, Svay Rieng, Kampong Chhnang, Stung Treng, Preah Vihear town, Suong, Ta Khmao, Takeo, Sre Ambel (one listed guesthouse).
5. **Things that change:** Otres Beach and Sihanoukville (heavy building since 2018), the Mekong Discovery Trail (details from about 2010), Virachey treks (about 2009), Sokha Beach (mostly a private resort), Kbal Chhay road.
6. **Services:** the Sihanoukville ferries now leave from the Autonomous Port's tourist gate (Move to Cambodia, 2023), but some booking sites still name the old Serendipity pier. The O'Smach crossing is pinned on the town. Check both.
7. **Pailin and Svay Rieng** still have only 2 places each: no third sight with published coordinates was found. A place you know there, with a location you have checked, would fill the gap.
8. **Prices and opening hours** are not stored. The Angkor pass, Koh Ker and Kulen fees appear in research notes only and must be checked on the official sites before they go on a page.
