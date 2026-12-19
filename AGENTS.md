# Rules for AI assistants and developers

This file works with any AI coding tool (Claude, ChatGPT/Codex, Gemini, Cursor, Copilot) and for human developers. Claude Code also reads `CLAUDE.md`, which includes this file.

## The project in brief

**Unmarked Destination** is an English travel guide to Cambodia for foreign travellers, built around a Google map. It covers the famous sights and the "hidden gems", and it is growing into a trip planner that adapts to how people travel: bus, car, motorbike, off-road or bicycle. Other parts are planned too: off-road trails, local partner businesses, and booking links that earn money.

The owner is not a developer and has about 10 hours a week. **Explain everything in plain language, step by step,** and say clearly what the owner must do themselves (accounts, payments, passwords).

## Read first, in this order

1. `HANDOVER.md`: current status, accounts, how to run and publish.
2. `docs/PLAN.md`: the product plan (features, roadmap, workstreams).
3. `docs/DATA.md`, `docs/DESIGN.md` and `SECURITY.md`: data format, look and feel, security and privacy rules.
4. Your brief in `docs/workstreams/`, if you are working on one part.

## Folder layout

```
site/            THE WEBSITE. Only this folder is published (Cloudflare Pages output directory = site)
  *.html         pages; short URLs: /plan serves plan.html
  assets/css/    site.css (shared) + one file per feature
  assets/js/     config.js (Google Maps browser key), contact.js, one folder per feature (explore/ is the map page)
  assets/img/    photos, assets/img/places/<id>/...
  data/          GENERATED public data (places.js, pois.js, trails.js, *.json) and geo.js (drawn map)
  _headers       security headers for Cloudflare (never served as a page)
data/            source data, edited by people: places, pois (services), trails, categories, styles
tools/           Python helpers, standard library only: build_data.py, serve.py
docs/            plan, data guide, design rules, decision log, research notes, workstream briefs
functions/       (later) Cloudflare Pages Functions for forms. Lives at the repo root, not in site/
```

## How to run and check

```bash
python3 tools/build_data.py     # after any change to data/*.json: checks it and writes site/data/
python3 tools/serve.py          # runs the site like Cloudflare does at http://localhost:8000
```

## Rules

1. **Keep it static.** No framework, no npm packages and no build step on the server. Python 3 standard-library scripts in `tools/` may generate files, and their output is committed. Tests may use `node --test` and Playwright, which are already installed where Claude runs, but the site must never depend on them.
2. **Only `site/` is public.** Never put notes, raw data, sources or tools inside `site/`.
3. **Data goes in `data/*.json`.** After a change, run `python3 tools/build_data.py` and commit both the JSON and the generated `site/data/` files. Never hand-edit `site/data/` (that includes `geo.js`, which is generated from Natural Earth).
4. **Ids** are kebab-case, unique across places, services and trails, and never renamed, because links and saved trips point to them.
5. **Facts.**
   - Never invent a business, price, phone number, opening time, rating, review or trail line. If you don't know, leave it empty.
   - Records stay `verified: false` until the owner checks them.
   - List sources.
   - Never copy content out of Google Maps (Place IDs are allowed).
6. **Security** (details in `SECURITY.md`):
   - No secrets in the repo.
   - No inline `<script>` code and no `onclick=` attributes.
   - Escape all text with `esc()` or use `textContent`.
   - No scripts from CDNs: copy libraries into `site/assets/vendor/`.
   - Keep `site/_headers` working: test pages with `tools/serve.py` and check the console for "Content-Security-Policy" errors.
7. **Privacy.**
   - No personal data in the repo.
   - Update `site/privacy.html` before adding forms, cookies, ads or affiliate links.
   - Label partner and affiliate content.
8. **New pages:**
   - Copy the header and footer from `site/about.html`.
   - Link `assets/css/site.css` (with `../` from subfolders).
   - Add a canonical link `https://unmarkeddestination.com/<path>` and add the page to `site/sitemap.xml`.
9. **Quality floor** (see `docs/DESIGN.md`):
   - Works from 360 px wide, with no sideways scrolling.
   - Keyboard access with visible focus.
   - Contrast 4.5:1, touch targets 44 px.
   - Reduced motion respected.
   - aria labels on map pins and controls.
10. **"Done" means:**
    - `build_data.py` passes.
    - The page loads under `tools/serve.py` with no console errors and no CSP errors.
    - Map, pins, cards and links work on desktop and a 360 px phone. Check with Playwright if you can.
    - Docs and your brief's Status section are updated.
11. **Git:**
    - Small commits with clear messages.
    - `git pull --rebase` before every `git push`.
    - Work on `main` unless told otherwise. Every push to `main` goes live once Cloudflare Pages is connected.
    - Never rewrite `main`'s history. Never commit secrets.
12. **Stay in your lane.** Change only the files your workstream owns (`docs/PLAN.md`, section 11). Keep edits to shared files small, and say why in the commit message.
13. **English only** for now (Khmer comes later). Write dates in full, for example "19 December 2026".

## Shared contracts between parts of the site

| Contract | Rule |
|---|---|
| Place page link | `places/<id>.html` from the site root (served as `/places/<id>`) |
| Map deep link | `index.html#<id>` opens that place on the map |
| "Add to trip" | Add the place id to `localStorage['ud.mustSee']` (a JSON array of ids, no duplicates), then open `plan.html` |
| Saved trip | Format v1 in `docs/DATA.md`, kept in `localStorage['ud.trip']` and in share links as `plan.html#trip=<base64url JSON>` |
| Storage keys | Every `localStorage` key starts with `ud.` |
| Overnight towns | Places tagged `base-town`; fall back to category `city` |
| Services and trails | `window.POIS` / `window.TRAILS` from `site/data/pois.js` / `trails.js`, or `fetch('data/pois.json')`. Trail tracks live at `site/data/trails/<id>.geojson` |
| Styles | Shared pieces in `assets/css/site.css`, feature styles in `assets/css/<feature>.css`, scripts as ES modules in `assets/js/<feature>/` |
| Small helpers | Copy small helpers such as `esc()` and distance maths into your own folder for now. A shared `assets/js/lib/` can be agreed later |
