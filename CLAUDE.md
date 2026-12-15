# Unmarked Destination

An English travel guide to Cambodia for foreign travellers (all kinds, not only backpackers), built around an interactive map. The site covers the famous sights and marks lesser-known places as "hidden gems". The owner spends about 10 hours a week on it.

## How the site is built

- Plain static files, no build step: `index.html` (map page), `about.html`, `contact.html`, `privacy.html`, `terms.html`, `404.html`, shared styles in `site.css` for the info pages.
- `data/places.js`: every place on the map, one line each: id, name, category, province, lat, lon, time needed, description. `POPULAR` lists ids that are not hidden gems.
- `config.js`: Google Maps JavaScript API key and Map ID (`DEMO_MAP_ID`). If there is no key or Google rejects it, the page falls back to a drawn SVG map from `data/geo.js` (Natural Earth data).
- Pin positions are approximate. Descriptions, prices, visa and Angkor pass details were written from general knowledge and need checking against official sources before they are treated as facts.
- `sitemap.xml`, `robots.txt`, canonical links and the contact email `hello@unmarkeddestination.com` assume the domain `unmarkeddestination.com`. Update them all if the domain is different.

## Hosting

- GitHub repo `Ponleupich/unmarked-destination`, branch `main`.
- Planned: Cloudflare Pages connected to this repo (framework None, no build command, output = repo root), so every push to `main` goes live. The domain and Email Routing will also be on Cloudflare.

## Folder layout

```
*.html, site.css, favicon.svg   pages and shared styles (root, so URLs stay short)
config.js                       Google Maps key and Map ID
data/places.js                  places, categories, POPULAR set
data/geo.js                     drawn backup map (generated, never hand-edit)
sitemap.xml, robots.txt         SEO
.claude/launch.json             local preview server (port 8001)
```

## Connections

- **Git / GitHub:** this folder is a clone of `Ponleupich/unmarked-destination`, which is **public**. Commit to `main` and push after each finished change.
- **Google Maps:** a browser key in `config.js`. It is visible to everyone (public repo and site), so it must keep its HTTP-referrer restriction in Google Cloud. Never put a server or secret key in this repo.
- **Claude artifact:** "Unmarked Destination" on claude.ai (slug `be27e2cf-f205-47c9-934b-6eb3b9036cc1`, private to the owner). After pushing, republish all site files from this folder with the same paths (publish_files, mode replace). Google Maps may not load inside the artifact, and then the drawn map shows, which is expected.

## Rules

1. Keep it static: no framework, npm or build step. `python3 -m http.server 8000` must be enough.
2. Places are edited in `data/places.js` only. Ids are unique, kebab-case and never renamed, because links point to `#id`. The category must be one of the `CATS` ids. Coordinates must be inside Cambodia.
3. Every id in the route list in `index.html` and in `POPULAR` must exist in `PLACES`.
4. New pages copy the look of the existing ones, link `site.css`, and get added to `sitemap.xml`.
5. Facts (prices, visas, opening hours) must be checked or left out. All user text in HTML goes through `esc()`. Keep aria labels and keyboard access to pins.
6. Before calling a change done: load the site locally, check the console has no errors, the map and pins show, and the cards and route links work.

## Design

Colours: deep river teal `#0e4a55` bands, rice-paddy greens for land, saffron `#e6a019` accent. Font: Kantumruy Pro. Logo: a dashed map pin. Keep that look on new pages.

## Plan

1. Go live: Cloudflare Pages, buy domain, restrict the Google Maps key to the site addresses (plus `http://localhost:8000/*` for local testing), Google Cloud budget alert, Cloudflare Web Analytics, Google Search Console, Email Routing. (Owner does the account steps.)
2. Content: a page for each place (grow from 50 to 100+), province pages, trip plans (3, 7, 10 and 14 days, family, backpacker), travel guide articles (visa, weather, money, transport, budget, safety, food, etiquette), real photos with credits.
3. Earning: affiliate booking buttons (Booking.com or Agoda, GetYourGuide or Klook, 12Go) on place pages, then Google AdSense, then paid featured listings for local businesses. Update the privacy policy when affiliate links or ads are added.
4. Grow: social media, newsletter, Khmer language later (English only for now).

## Running locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000
