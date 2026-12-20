# Unmarked Destination: product plan

Version 1, 19 December 2026. Owner: Ponleupich. This is the master plan that every workstream chat reads first.

## 1. The idea in one sentence

The map and trip planner for Cambodia: every place worth going, every stop worth making on the way, planned for how you travel, whether that is a tour bus, a rented car, a scooter or a dirt bike.

## 2. What makes it different

- **Planned for how you travel.** The same 4-day trip looks different by bus, by car, on a scooter or on a dirt bike. The planner changes roads, stops, rest breaks and daily distances to suit.
- **The stops in between.** Most guides list destinations. We also show what is along the road: cafés, viewpoints, photo spots, fuel, rest stops, rentals and places to sleep.
- **Famous and unmarked.** Angkor and the Sihanoukville beaches sit next to hidden gems, seasonal spots and newly explored places, each clearly labelled.
- **Off-road done properly.** Real GPS trails with difficulty, surface, season and safety notes, linked to local rental shops and guides.
- **Local partners.** Cambodian businesses (rental shops, cafés, guesthouses, guides) are part of the map, so travellers find them and they gain customers.

## 3. Who it is for

| Persona | How they travel | What they need from us |
|---|---|---|
| First-timer on a tour or public bus | Bus or minivan between cities, tuk-tuk locally | Which towns to base in, day trips from each, bus legs, hotels near the bus station |
| Road-tripper (couple, friends, family) | Private car with driver, or self-drive | A 4–5 day route, how far each day, where to rest every 2 hours, good cafés and clean stops, where to sleep |
| Scooter traveller | Rented motorbike, 1–3 days around a base town | Rental shops, fuel, safe roads, short loops, sunset spots |
| Off-road rider | Dirt bike or 4x4, often with a guide | Trails with GPS tracks, difficulty, season, water and fuel points, rentals, guides, safety |
| Explorer and photographer | Any | Hidden gems, photo spots with the best time of day, seasonal sights, what is new |
| Weekend escaper (expats, locals) | Car or bus from Phnom Penh or Siem Reap | 2-day getaways, new places, what is good this month |
| Local business owner | Partner | A free listing, then a featured one, bookings by WhatsApp or Telegram |

## 4. Features

### 4.1 Explore map (home page)

- Google Map of Cambodia with every place, clustered when zoomed out.
- **Filters:**
  - What: category (temples, nature, beaches, towns, food, viewpoints, waterfalls, islands).
  - Travel style: off-road, exploration, culture, nature, beach, food, cafés, photography, family, slow travel.
  - Popular or hidden gems.
  - **In season now:** places whose best months include this month.
  - **New:** added in the last 60 days.
  - **Photo spots.**
  - **Services layer:** cafés, places to stay, rentals, fuel and rest stops. Off by default; shown when zoomed in.
  - **Reachable by:** bus, car, motorbike, off-road.
  - Province, with quick chips for the big ones: Siem Reap, Phnom Penh, Preah Sihanouk, Kampot, Kep, Battambang, Mondulkiri, Ratanakiri.
- Search with suggestions (places, provinces, services).
- **Place panel:**
  - Photo gallery with credits, what it is, time to allow, best months and season note, and how to get there (surface, vehicles).
  - Photo spots with the best time of day.
  - Nearby cafés, stays and rentals.
  - Buttons: Add to trip, Open in Google Maps, Get directions.
- Desktop: list on the left, map on the right. Phone: full-screen map with a bottom sheet.
- The URL remembers the open place and filters, so any view can be shared.

### 4.2 Trip planner (the main feature)

**Inputs (a short 4-step form, with sensible defaults):**

1. **Start and finish:** Phnom Penh, Siem Reap, Sihanoukville, Battambang, Kampot, an airport, or any place on the map. Finish at the same place or somewhere else.
2. **Dates and length:** 1–14 days (default 4) and a start date, used for season checks.
3. **How you travel:**
   - Public bus + tuk-tuk
   - Car or van with driver
   - Self-drive car
   - Motorbike
   - Off-road (dirt bike or 4x4)
   - Bicycle
   - Pace: relaxed, normal or packed.
4. **What you like:** travel styles (multi-select), places you must see, places to avoid, and the longest drive you will accept in a day.

**How it plans (all in the browser, free to run):**

- **Score every place** on:
  - style match
  - must-see
  - season fit for the trip dates
  - access (the vehicle can actually get there)
  - a balance of popular places and hidden gems
- **Build a route** from start to finish through the best places, keeping detours short (greedy insertion, then a 2-opt clean-up).
- **Estimate travel** as straight-line distance × a road factor (1.35 on paved roads, 1.6 on dirt), at average speeds per vehicle:
  - bus 45 km/h
  - car 50 km/h
  - motorbike 40 km/h
  - off-road 20 km/h on dirt, 40 km/h on paved
  - bicycle 14 km/h

  The page always says these are estimates.
- **Split into days.** Each day fits its visit time plus driving inside daylight. Leave from 07:30 (relaxed 08:30) and arrive before 17:30, because driving after dark in rural Cambodia is unsafe. Daily driving limits:
  - relaxed 3 h
  - normal 5 h
  - packed 7 h
  - or the traveller's own limit
- **Plan rest stops.** Add a break after:
  - 2 h of driving by car, van or bus
  - 90 minutes on a motorbike or off-road
  - 60 minutes on a bicycle

  Each break goes at the best café, rest stop or fuel station within 5 km of the route. Partners come first, labelled "Partner". If there is none, the break goes in the nearest town.
- **Add a lunch** stop around midday.
- **Stop each night** in a town with places to stay, and suggest stays nearby.
- **Collect points along the way:** viewpoints and photo spots within 3 km of the route, with the best time to stop.
- **Exact roads on request:** an "Exact roads" button replaces the estimates for one day using Google Directions (up to 25 stops a request). Results are cached so each route is only asked for once.

**What the traveller sees:**

- **A day card for each day:**
  - a timeline: depart, drive, rest, visit, lunch, photo stop, check in
  - totals: km, hours driving, number of places, rest stops and photo points
- **The map** with each day's route in its own colour.
- **Warnings:** season ("this road is often flooded Aug–Oct"), long days, and off-road sections.
- **Auto-adjust:**
  - Change 4 days to 5, or car to motorbike, and the plan rebalances.
  - Drag to reorder, remove or add stops.
  - "More relaxed" and "Fit more in" buttons.
- **Export:**
  - Open each day in Google Maps (up to 9 stops in a link, fewer on some phones).
  - Share link.
  - Print or PDF layout.
  - GPX download for riders.
  - Later: add to calendar.
- **Ready-made trips** to start from, for example:
  - 4 days, Phnom Penh to Kampot, Kep and the Sihanoukville islands.
  - 5 days, Siem Reap temples, Kulen and Koh Ker.
  - 3 days of Sihanoukville and the Koh Rong islands.
  - 4 days, Battambang and the northwest by scooter.
  - 5 days, Mondulkiri and Ratanakiri off-road (when real trail data exists).
  - 4 days for a family.
  - 5 days on a green-season route.

### 4.3 Off-road and adventure

- **Trails directory**, filtered by activity (dirt bike, 4x4, mountain bike, hike), difficulty, distance, province and "Passable this month".
- **Trail page:**
  - map with the GPS track
  - distance, elevation, surface mix (red dirt, sand, mud, river crossings), best months and the vehicle needed
  - waypoints: fuel, water, rest, viewpoints, villages, hazards
  - GPX download
  - nearby rentals and guides (partners)
- **Safety on every page:**
  - Ride with a local guide in remote and border areas.
  - Stay on used tracks, because landmines and unexploded ordnance remain in some rural areas, mostly in the northwest.
  - Tell someone your route.
  - Check the wet season, when many tracks close.
  - Emergency numbers: police 117, fire 118, ambulance 119.
- **In the planner:** off-road mode can use trails as stops, timed by distance and surface.
- **Rule: real tracks only.** Trails come from GPS tracks recorded by the owner, partner guides or riders. A guessed line is never published as a trail.

### 4.4 Places, provinces and guides

- **A page for each place** (for Google search and sharing): photos, facts, photo spots, a small map, what is nearby, and buttons for "Add to trip" and directions.
- **Province pages** for all 25 provinces:
  - top places, split into popular and hidden gems
  - how to get there
  - where to stay
  - one ready-made trip

  Preah Sihanouk (Sihanoukville and the islands) is the first to be complete.
- **Seasonal content:**
  - a month-by-month calendar (dry season Nov–Apr, hot Mar–May, green season May–Oct)
  - festivals with lunar dates checked each year (Khmer New Year mid-April, Pchum Ben, the Water Festival)
  - collections such as "Green-season waterfalls", "Dry-season trails", "Sunrise spots" and "Lotus season"
- **Exploration:** "Recently added", "Explorer's picks", and "Help us check" for unverified places.
- **Travel guides:**
  - visa and entry, money and SIM cards, transport between cities
  - driving and renting a motorbike (licence rules checked against official sources)
  - safety, etiquette at temples
  - budget, food, and the road-trip checklist

### 4.5 Local services and partners

- **Service types:** cafés, restaurants, hotels and guesthouses, motorbike, car, off-road and bicycle rental, fuel, rest stops, ATMs, clinics and hospitals, piers, bus stations and border crossings.
- **Business page:** photos, what they offer, contact (WhatsApp, Telegram, phone, Facebook), opening hours, price level, map and a partner badge.
- **"For businesses" page:** why to list, the tiers, and a form to apply.
- **Partner rules:**
  - Paid placement is always labelled.
  - Rankings by quality are never sold.
  - Unverified businesses are never shown as recommended.

### 4.6 Later: accounts and community

- **Save trips:** in the browser first, then with an account (email sign-in link or Google sign-in).
- **Traveller tips and photos**, with moderation.
- **"Report a change" and "Suggest a place"** on every page.
- **A partner dashboard** for businesses to update their own details.
- **Khmer, Chinese and Korean** versions after English is solid.

## 5. Site map

| URL | Page | Workstream |
|---|---|---|
| `/` | Explore map | Explore |
| `/plan` | Trip planner | Planner |
| `/trips/<id>` | Ready-made trips | Planner |
| `/places/<id>` | Place page | Pages |
| `/provinces/<id>` | Province page | Pages |
| `/offroad`, `/offroad/<id>` | Trails directory and trail pages | Off-road |
| `/local/<id>` | Business page | Partners |
| `/partners` | For businesses | Partners |
| `/guides/<slug>`, `/seasons` | Travel guides and season calendar | Pages |
| `/about`, `/contact`, `/privacy`, `/terms`, `/404` | Info pages | Shared |

Cloudflare Pages serves `places/angkor-wat.html` at `/places/angkor-wat`, so static files give clean addresses with no build step.

## 6. Design direction

The look is clean and professional, built on the existing brand: river teal `#0e4a55`, saffron `#e6a019`, rice-paddy greens, and the Kantumruy Pro font (which also covers Khmer for later). See `docs/DESIGN.md` for the components every page shares.

**Patterns we learn from (patterns, not visuals or content):**

| Product | What we borrow |
|---|---|
| Airbnb and Google Travel | A list beside the map; filters as chips; cards with one strong photo |
| Wanderlog and Polarsteps | Day-by-day itinerary cards linked to the map |
| Roadtrippers | Things along the route; detour time for each stop |
| Komoot and AllTrails | Trail cards with difficulty badges, surface breakdown, elevation profile, GPX download |
| Booking and Klook | Clear partner and booking buttons with prices only where known |

**Pins:**
- Colour by category.
- A small star badge on hidden gems.
- Services as small grey icons that appear when zoomed in.
- Partners get a thin saffron ring and a "Partner" label.

**Speed:** many travellers are on mobile data in Cambodia.
- Plain JavaScript, no framework.
- WebP images, lazy loading.
- Google Maps loads only on pages with a map.

**Accessibility:**
- Everything works with a keyboard.
- Text has good contrast.
- Buttons are at least 44 px.
- Motion is turned off when the device asks for reduced motion.

## 7. How it is built

- **Static files, no npm or framework** (project rule).
  - The website is the `site/` folder. Cloudflare Pages publishes only that folder.
  - Pages are HTML.
  - Scripts are plain ES modules in `site/assets/js/<feature>/`. No inline scripts (see `SECURITY.md`).
  - Styles are `site/assets/css/site.css` plus one file per feature in `site/assets/css/`.
- **Data** is JSON in `data/` (see `docs/DATA.md`).
  - Python scripts in `tools/` (standard library only) check it, write the public copies to `site/data/`, and generate the static place, province and trail pages.
  - Their output is committed, so Cloudflare Pages has nothing to build. Its build command is `exit 0`, which Cloudflare recommends so the Pages Functions in `functions/` are deployed.
- **Maps** use the Google Maps JavaScript API (Maps, Advanced Markers, and Directions only on request).
  - Marker clustering uses `@googlemaps/markerclusterer`, copied into `site/assets/vendor/` at an exact version with its licence. No script CDNs.
  - Cost control: clustering, lazy loading, cached directions, and a daily quota cap plus budget alert in Google Cloud.
  - Never copy place data, coordinates, photos or reviews out of Google Maps into our data. Google's terms forbid it. Storing Google Place IDs is allowed.
- **Server parts come later** (phase 2–3), as Cloudflare Pages Functions in `functions/`:
  - the business form and "Report a change"
  - Cloudflare D1 for submissions and partners
  - Turnstile against spam
  - Cloudflare Access to protect `/admin`
- **Security:** headers and Content Security Policy in `site/_headers`, local test server `tools/serve.py`, rules in `SECURITY.md`.
- **Analytics:** Cloudflare Web Analytics for visits. Partner dashboards count booking clicks.
- **SEO:**
  - one static page per place, province, trail and guide
  - JSON-LD (`TouristAttraction`, `LodgingBusiness`, `ItemList`)
  - sitemap, and Open Graph images

## 8. Data and content

**Where data may come from:**
- The owner's own visits and photos.
- Partners (with written permission).
- Official sources: Ministry of Tourism, APSARA National Authority for Angkor, provincial tourism departments.
- Wikidata (free to reuse) for landmark coordinates.
- Wikimedia Commons photos, with credits.
- OpenStreetMap only with the owner's approval and "© OpenStreetMap contributors" attribution (ODbL licence).
- Never Google Maps content, and never invented businesses, prices, phone numbers or reviews.

**Checking:**
- Every record has `verified` and `updatedOn`.
- Unverified records show a small "Not yet verified" note.
- Every page has "Report a change".

**First targets:**
- 100 places covering all 25 provinces: at least 3 each, and at least 12 in Preah Sihanouk.
- 10 ready-made trips.
- 10 real trails from partner GPS tracks.
- 50 verified partner services.
- Photos for the top 50 places.

**Owner's 10 hours a week:**
- 4 h checking data and photos
- 2 h talking to partners
- 2 h social media
- 1 h statistics and money
- 1 h planning with Claude

## 9. Money and collaboration ideas

| Idea | How it works | Earns |
|---|---|---|
| Hotel booking links | Booking.com or Agoda links on stays and in the planner's overnight stops | Commission per stay |
| Tours and activities | GetYourGuide or Klook links on places (Angkor tours, island trips) | Commission |
| Buses, vans and ferries | 12Go links on planner bus legs and island ferries | Commission |
| Car rental and insurance, eSIM | Affiliate programmes (check current terms first) | Commission |
| Featured listings | Rental shops, cafés and guesthouses pay monthly to show as a featured stop on the map and in the planner, labelled "Partner" | Monthly fee |
| Rental referrals | Planner sends motorbike or dirt-bike rental requests to partner shops by WhatsApp or Telegram, with a referral code | Fee per booking or monthly |
| Guided off-road tours | Partner guides list multi-day trails; travellers book through the site | Commission |
| "Rest stop partner" cafés | Cafés on main routes offer site users a small discount. The badge shows in the planner | Monthly fee, plus proof of visits |
| Sponsored trips | A brand or province sponsors a clearly labelled ready-made trip | One-off fee |
| Provincial tourism and community tourism | Work with provincial departments and community-based tourism sites (such as Chi Phat) on data and promotion | Content, credibility, grants |
| Photographers and creators | Guest trips and photo credits | Content and reach |
| Display ads | Google AdSense once traffic exists | Small, grows with visits |

**Rules:**
- Label every affiliate link and paid placement.
- Update the privacy policy before adding any of them.
- Start partners free, so the map fills up. Charge once there is real traffic. The owner sets prices.

## 10. Roadmap

| Phase | When | Goal |
|---|---|---|
| 0. Foundation | Done 19 Dec 2026 | This plan, data format, design rules, workstreams, folder layout, security headers, handover |
| 1. Launch version | Next 2–3 weeks | Explore map 2.0, trip planner v1 (estimates), 100 places, place pages, Off-road section (with first real trails if available), For businesses page with form, live on Cloudflare with the domain |
| 2. Services and money | Months 2–3 | Cafés, stays and rentals layer with first partners, affiliate links, ready-made trips, exact roads, GPX export, province pages, season calendar |
| 3. Accounts and growth | Months 4–6 | Saved trips with accounts, traveller tips, partner dashboard and billing, Khmer and Chinese |

**What success looks like after 3 months** (targets to check, not promises):
- 2,000 visits a month
- 300 trips planned a month
- 20 active partners
- first affiliate income

## 11. Workstreams

Each workstream has its own chat (Claude Code, Opus 5.5, high effort, tagged `unmarked-destination`), its own brief in `docs/workstreams/`, and its own files. Shared files are changed in small, careful edits.

| Workstream | Brief | Owns |
|---|---|---|
| Explore map 2.0 | `docs/workstreams/explore.md` | `site/index.html`, `site/assets/js/explore/`, `site/assets/css/explore.css`, `site/assets/vendor/` |
| Trip planner | `docs/workstreams/planner.md` | `site/plan.html`, `site/trips/`, `site/assets/js/planner/`, `site/assets/css/planner.css`, `data/trips.json`, `tests/planner/` |
| Off-road and trails | `docs/workstreams/offroad.md` | `site/offroad.html`, `site/offroad/`, `site/assets/js/offroad/`, `site/assets/css/offroad.css`, `data/trails.json`, `data/trails/`, `site/data/trails/`, `tools/build_trails.py` |
| Places and services data | `docs/workstreams/data.md` | `data/places.json`, `data/pois.json`, `data/categories.json`, `data/styles.json`, `site/assets/img/places/`, `docs/SOURCES.md`, `docs/PHOTOS.md`, `tools/build_data.py` |
| Place, province and guide pages, SEO | `docs/workstreams/pages.md` | `tools/build_pages.py`, `tools/templates/`, `site/places/`, `site/provinces/`, `site/guides/`, `site/seasons.html`, `site/sitemap.xml`, `site/robots.txt`, `site/assets/css/pages.css` |
| Partners and money | `docs/workstreams/partners.md` | `site/partners.html`, `site/local/`, `functions/`, `site/assets/js/partners/`, `site/assets/css/partners.css`, `data/affiliates.json`, `docs/PARTNERS.md`, `tools/build_local.py`, the partner and affiliate sections of `site/privacy.html` and `site/terms.html` |

**Shared files:**
- `site/assets/css/site.css`, the header and footer of every page, `site/_headers`, `site/assets/js/config.js`
- `AGENTS.md`, `CLAUDE.md`, `HANDOVER.md`, `SECURITY.md`, `docs/PLAN.md`, `docs/DATA.md`, `docs/DESIGN.md`, `docs/DECISIONS.md`
- `tools/serve.py`

Keep changes to shared files small, explain them in the commit message, and run `git pull --rebase` before pushing. `tools/build_data.py` belongs to the Data workstream; others ask for changes in their brief's Status section, or make a small, clearly separated edit.

## 12. Risks and how we handle them

| Risk | Handling |
|---|---|
| Wrong facts or locations | `verified` flag, sources, "Report a change", owner checks before marking verified |
| Rider safety off-road | Real tracks only, safety notes on every trail, guide recommended in remote areas, season warnings |
| Google Maps cost | Free monthly quota, clustering, cached directions, quota cap and budget alert |
| Copyright | Own or licensed photos only, credits shown, no copying from Google or other guides |
| Trust with partners | Labels on paid placements, no paid rankings, honest descriptions |
| Owner time (10 h a week) | Claude builds and drafts; owner checks, adds photos and talks to partners |
| Parallel chats clashing | Separate files per workstream, small edits to shared files, pull before push |
