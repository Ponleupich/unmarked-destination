# Decision log

Big choices, why they were made, and what was considered instead. Add a new row at the bottom when a decision changes, and do not delete old rows: mark them "Replaced by #n".

| # | Date | Decision | Why | Considered instead |
|---|---|---|---|---|
| 1 | 15 Dec 2026 | Plain static website: HTML, CSS and JavaScript files, no framework or npm | The owner is not a developer. It is free to host, fast on mobile data, and easy for any AI to edit safely. | React or Next.js, WordPress |
| 2 | 15 Dec 2026 | Google Maps JavaScript API for the map, with a drawn SVG map of Cambodia as a backup | The owner wants Google Maps. The backup keeps the site working without a key, when Google refuses the key, and inside the Claude artifact preview. | Leaflet with OpenStreetMap tiles |
| 3 | 15 Dec 2026 | Code on GitHub, hosting on Cloudflare Pages, auto-publishing from `main` | Free. Every push goes live. Claude can work through GitHub. Domain, email, analytics and security are all in one Cloudflare account. | Netlify and Vercel (not reachable from Claude's cloud environment), GitHub Pages (no security-headers file) |
| 4 | 15 Dec 2026 | Name "Unmarked Destination", domain `unmarkeddestination.com` (to buy) | Owner's choice. It fits the "hidden gems" idea. | |
| 5 | 15 Dec 2026 | English first; Khmer later, then perhaps Chinese and Korean | Foreign travellers first. The font already covers Khmer. | Several languages from the start |
| 6 | 15 Dec 2026 | For all foreign travellers, as a complete guide; about 10 hours a week of owner time | Owner's choice. The site must run with little upkeep. | Backpackers only |
| 7 | 15 Dec 2026 | Money: affiliate booking links first, then ads, then paid partner listings, always labelled | Earns from the start without hurting trust. | Ads only |
| 8 | 19 Dec 2026 | Data lives as JSON in `data/`. `tools/build_data.py` checks it and writes the public copies the site loads | One source for the map, planner and pages. Mistakes are caught before they go live, and the server still needs no build step. | A database (later, for forms only), a spreadsheet |
| 9 | 19 Dec 2026 | The website lives in `site/`, which is Cloudflare's output directory | The plan, tools and raw data are not published by accident. The folder tree stays clean. | Everything in the root folder |
| 10 | 19 Dec 2026 | Security headers in `site/_headers`, including a strict Content Security Policy. No inline scripts, no CDN scripts | Blocks injected code and clickjacking. Costs nothing. | No headers |
| 11 | 19 Dec 2026 | The trip planner runs in the visitor's browser, with estimated distances (straight line × road factor). Exact Google roads only when the visitor asks | Free to run, private and instant. Google charges only for routes people really want. | Google Directions for every plan (costly), a routing server |
| 12 | 19 Dec 2026 | Off-road trails only from real recorded GPS tracks, with landmine and UXO warnings | Rider safety. A guessed line on a map could lead someone into danger. | Drawing likely routes |
| 13 | 19 Dec 2026 | Never copy content from Google Maps. Data comes from the owner's visits, partners, official sources, Wikidata and Wikimedia Commons (with credits), and OpenStreetMap only with the owner's approval and attribution | Google's terms forbid copying. Credits keep the site legal. | Scraping |
| 14 | 19 Dec 2026 | Saved trips stay in the visitor's browser and in share links. Accounts come later | No personal data to protect, no server needed. | Accounts from day one |
| 15 | 19 Dec 2026 | The work is split into 6 workstreams (Explore map, Trip planner, Off-road, Data, Pages and SEO, Partners and money), each with its own Claude chat (Opus 5.5, high effort) and its own files | Several parts move forward at once without clashing. The owner reviews results instead of writing code. | One chat doing everything in order |
| 16 | 19 Dec 2026 | Recommended: make the GitHub repository private | The plan and partner ideas are business information. Cloudflare Pages works with private repositories. | Keep it public. **Owner to decide** |
