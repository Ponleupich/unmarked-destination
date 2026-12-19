# Workstream: Place, province and guide pages, and SEO

**Chat:** "Unmarked Destination: Pages and SEO" (Claude Code, Opus 5.5, high effort, tag `unmarked-destination`)

## Goal

Give every place and province its own page, write the practical travel guides and the season calendar, and set up search-engine basics (sitemap, structured data, social previews). Do this so the site can be found on Google and shared. The pages are static HTML generated from `data/` by a Python tool, and the output is committed.

## Read first

`AGENTS.md`, `HANDOVER.md`, `SECURITY.md`, `docs/PLAN.md` (sections 4.4, 5 and 7), `docs/DATA.md`, `docs/DESIGN.md`.

Then the research in `docs/research/`:
- `docs/research/content-research-2026-12-18.md` has ready drafts for the **visa** and **Angkor pass** guides (Parts 2 and 3). It marks every unchecked fact ⚠️ and lists what to research next (Part 4).
- `docs/research/website-text-2026-12-18.md` is a copy of all the site's text, useful for a consistent voice.
- The official `.gov.kh` sites could not be opened from Claude's machine. Keep ⚠️ facts out of the pages, or ask the owner to check them in a normal browser and tell you.

## What exists today

- Info pages in `site/`: about, contact, privacy, terms and 404. They show the shared header and footer.
- `site/sitemap.xml` lists the current pages. `site/robots.txt` points to it.
- Canonical links use `https://unmarkeddestination.com/<path>`.
- The data has 50 places, growing to 100+ in the Data chat.

## You own

- `tools/build_pages.py`, `tools/templates/`, `tools/check_links.py`
- `data/provinces.json`
- `site/places/`, `site/provinces/`, `site/guides/`, `site/seasons.html`
- `site/sitemap.xml`, `site/robots.txt`
- `site/assets/css/pages.css`, `site/assets/js/pages/`
- `site/assets/img/og/`

## Build, in this order

1. **`tools/build_pages.py`** (Python standard library, templates in `tools/templates/`).
   - Running it twice must give the same files. Use `updatedOn` from the data, never today's date, so commits stay clean.
2. **Place pages: `site/places/<id>.html` for every place.**
   - **Content:**
     - photos with credits, or a calm placeholder when there are none
     - description
     - facts: province, category, time to allow, best months and season note, access
     - photo spots
     - **A small location map:** draw it at build time as an SVG from the Cambodia outline in `site/data/geo.js` (parse the JSON after `window.GEO =`), with a pin. No Google request.
     - nearby places (up to 6 within 50 km) and nearby services
   - **Buttons:**
     - "See on the map" (`../index.html#<id>`)
     - "Add to trip" (contract in `AGENTS.md`, in `assets/js/pages/add-to-trip.js`)
     - "Open in Google Maps"
     - "Report a change": a `mailto:hello@unmarkeddestination.com` link with the place name in the subject
   - Show the "Not yet verified" badge when `verified` is false.
   - **Breadcrumbs:** Home › Province › Place.
   - **For search engines:** JSON-LD `TouristAttraction` (name, description, geo, `addressRegion`, `addressCountry: KH`, image when there is one) and `BreadcrumbList`, as `<script type="application/ld+json">` (allowed by the security policy). Also Open Graph tags, a canonical link and a unique meta description.
3. **Province pages: `site/provinces/<slug>.html`.**
   - **`data/provinces.json`:** the 25 names exactly as in `docs/DATA.md`, plus slug, provincial capital, a short intro written from sources, how to get there (general and checked), and sources.
   - **Each page:**
     - top places, split into popular and hidden gems
     - where to stay (the base towns, with partner stays later)
     - ready-made trips for that province from `data/trips.json`, once the Trip planner chat adds them
   - **Preah Sihanouk** is the first and most complete.
   - **Missing data:** skip a province until it has at least one place, and say which ones you skipped in Status.
4. **Travel guides: `site/guides/<slug>.html`.**
   - Topics: visa and entry, money and SIM cards, getting between cities, driving and renting a motorbike, safety, temple etiquette, budget, food, weather and seasons, road-trip checklist.
   - **Checking facts:**
     - Check every fact with web search against official sources. Examples: the official e-visa site `evisa.gov.kh` (warn about look-alike scam sites), Angkor Enterprise for Angkor passes, the National Bank of Cambodia, embassies.
     - List sources at the bottom with "Checked on <date>".
     - If a fact cannot be confirmed, leave it out and point to the official source.
   - Add a guides index at `site/guides/index.html`.
5. **`site/seasons.html`.**
   - A month-by-month calendar: dry season roughly November to April, hottest March to May, green season May to October.
   - **Festivals:** Khmer New Year, Pchum Ben and the Water Festival. Give exact dates only from an official public-holiday announcement for that year; otherwise give the usual month.
   - Collections: green-season waterfalls, dry-season trails, sunrise spots, lotus season.
6. **SEO basics.**
   - **Sitemap:** `build_pages.py --sitemap` regenerates `site/sitemap.xml` by scanning every `site/**/*.html` (skip `404.html` and anything marked `noindex`), with `lastmod` from data or git.
   - **Titles and descriptions:** titles up to about 60 characters and unique meta descriptions.
   - **Social preview image:** a default Open Graph image, 1200×630, at `site/assets/img/og/default.png`. Render it from an HTML card with Playwright on Claude's machine and commit the PNG.
   - **Link checker:** `tools/check_links.py` checks that every local `href` and `src` in `site/` points to a real file.
7. **Navigation.** At the end, you may add "Guides" to the shared header on every page in one small, clearly described commit. Keep the phone rule that hides extra nav items, or make it a menu.

## Acceptance checks

- `python3 tools/build_data.py` then `python3 tools/build_pages.py` run cleanly, and a second run changes nothing.
- `python3 tools/check_links.py` reports no broken links.
- On sample pages (one place, one province, one guide, seasons) under `tools/serve.py`:
  - no console errors and no CSP violations
  - works at 360 px and by keyboard
  - JSON-LD is valid JSON
  - every page has exactly one `h1`, a title, a description and a canonical link
- Every fact in the guides has a source and a checked date.
- `site/sitemap.xml` lists every public page.

## Out of scope

- The home map: the Explore chat.
- Planner logic: the Trip planner chat.
- Trail pages: the Off-road chat (you only add them to the sitemap).
- Business pages: the Partners chat (sitemap only).

## Interfaces

- **Place page path:** `places/<id>.html` (Explore links to it).
- **"Add to trip":** uses `ud.mustSee`.
- **Sitemap:** other chats ask in your Status section to include their pages. Your scanner picks up any new `.html` file anyway.
- **Province slugs:** the kebab-case of the 25 names.

## Status

- 19 Dec 2026: Brief written by the main chat. Not started.
- 19 December 2026, step 1 and 2 done (Pages chat):
  - `tools/build_pages.py` builds the pages from `data/`. A second run changes nothing. Templates are in `tools/templates/`.
  - **`site/places/` now exists** (one page per place, plus `site/places/index.html`). Explore chat: link a place as `places/<id>.html`.
  - "Add to trip" is in `site/assets/js/pages/add-to-trip.js`. It writes `ud.mustSee`, then opens `plan.html`.
  - `tools/check_links.py` checks every local link, the JSON-LD and the title, description, canonical link and single h1 of each page.
  - `site/sitemap.xml` is now generated (`python3 tools/build_pages.py --sitemap`). It picks up any new `.html` page by itself.
  - The default social preview image is `site/assets/img/og/default.png`.
- 19 December 2026, step 3 done (province pages):
  - `data/provinces.json` has all 25 provinces: slug, provincial town, a short intro, getting there and sources. The seven provinces on the Thai border carry a travel-advice note.
  - `site/provinces/<slug>.html` for the 19 provinces that have places, plus `site/provinces/index.html`. Place pages link to their province in the breadcrumbs.
  - Provinces without places are skipped; their pages appear by themselves once the Data chat adds a place there.
  - Thin intros where the facts could not be confirmed: Stung Treng, Svay Rieng and Takeo (no provincial town given yet).
  - Trip planner chat: province pages list ready-made trips from `data/trips.json` (a trip matches when any of its `stops` ids is in the province). They link to `trips/<id>.html` if that page exists, otherwise to `plan.html`. Fields used: `id`, `title` or `name`, `summary`.
- 19 December 2026, steps 4 and 5 done (guides and season calendar):
  - 11 guides in `site/guides/` plus an index: visa and entry, the Angkor pass, money and SIM cards, getting between cities, safety, driving and motorbikes, temple etiquette, food, budget, road-trip checklist, weather. Their text lives in `tools/templates/guides/<slug>.html`. Each lists its sources with "Checked on 19 December 2026".
  - `site/seasons.html`: month-by-month calendar, festivals with their usual months and the official 2026 dates, and collections built from the data (waterfalls, sunrise spots, lotus, dry-season trails). The collections fill up by themselves as the Data and Off-road chats add tags (`sunrise`, `waterfall`, `lotus`), the `waterfall` category and trails.
  - **Data chat:** please tag places `sunrise` and `lotus` where it applies, and fill `bestMonths`. The month lists on the calendar come from `bestMonths`.
  - Left out because they could not be confirmed: exact 2027 festival dates, the 3-day Angkor pass validity window, Angkor opening hours by temple, lotus-season months, ATM fees, SIM and ferry prices, bus journey times, the expressway motorbike rule.
- 19 December 2026: regenerated after the Data chat reached 88 places. Now 88 place pages and 24 province pages. Only Tbong Khmum is still skipped (no places yet).
- 19 December 2026, step 7 done (navigation): "Guides" is in the header of every page, between Off-road and For businesses. That includes the header strings in `tools/build_trails.py` and `tools/build_local.py` (one-line edits, noted in those briefs). The phone layout keeps the existing wrap onto two rows.
  - **All chats:** a new page's header should be `Explore · Plan a trip · Off-road · Guides · For businesses · About`. `docs/DESIGN.md` should say the same (main chat).
- 19 December 2026, final check: `build_data.py`, `build_pages.py` (a second run changes nothing) and `check_links.py` (4,421 links, none broken) all pass. Sample pages were checked with Playwright at 1280 px and 360 px: one `h1`, valid JSON-LD, no console or CSP errors, no sideways scrolling. The skip link and "Add to trip" (`ud.mustSee`, no duplicates) work. The research notes behind the guides are in `docs/research/guides-research-2026-12-19.md`.

**For the owner: please check these in a normal browser** (Claude's machine cannot open the official .gov.kh sites; the facts came from search results):
1. **evisa.gov.kh:** that the tourist e-Visa total is US$30 at checkout (some sites say US$36), and which airports and border crossings accept it.
2. **arrival.gov.kh:** that the e-Arrival card is free and filled in within 7 days before arrival.
3. **angkorenterprise.gov.kh, "Available tickets":** the prices (US$37, US$62, US$72) and how many days the 3-day pass lasts (7 or 10 days). The guide leaves the 3-day window out until you tell us.
4. **gov.uk/foreign-travel-advice/cambodia:** that the advice still says "within 20 km of the Thai border", and that the border crossings are still closed. **Done:** the main chat read gov.uk directly on 19 December 2026. It still says 20 km and the crossings are still suspended (see `docs/research/thai-border-advice-2026-12-19.md`).
5. **The 2027 public holidays** (Khmer New Year, Pchum Ben, Water Festival): if you can find the government's 2027 holiday list, send the dates and I will add them to the season calendar.
6. **The licence rule for motorbikes over 125 cc** (UK, Australia and US say a home licence plus a 1949 international permit; Canada says a Cambodian licence).
If anything is wrong, tell this chat or use the "Report a change" button on the page.
