# Handover: start here

Last updated 20 December 2026. Use this file when you move the project to another computer or another AI, or when a new person joins. Never write passwords or secret keys in this file. It is in the repository.

## 1. What this is

**Unmarked Destination** is an English travel guide to Cambodia for foreign travellers. Its home page is a Google map with every place worth visiting, both famous sights and hidden gems. It is growing into:

- a trip planner that adapts to how people travel (bus, car, motorbike, off-road, bicycle)
- off-road trails
- local partner businesses (rentals, cafés, guesthouses)
- booking links that earn money

## 2. Where everything is

| What | Where | Status |
|---|---|---|
| Code and history | GitHub: `Ponleupich/unmarked-destination`, branch `main` | Done. **Public**: consider making it private (see SECURITY.md) |
| Copy on the owner's Mac | Folder "Unmarked Destination" (a git clone; run `git pull` before working) | Done |
| Hosting | Cloudflare Pages, connected to the GitHub repo | **To do** (step 1 below) |
| Domain | `unmarkeddestination.com`, buy it at Cloudflare Registrar | **To do** |
| Email | `hello@unmarkeddestination.com` through Cloudflare Email Routing, forwarding to the owner's own inbox | **To do** |
| Google Maps | Google Cloud project with the Maps JavaScript API. Browser key and Map ID are in `site/assets/js/config.js` | Key works. **Not locked yet:** on 20 December 2026 it also worked from an unrelated website. Lock it first (section 7, step 3) |
| Visitor statistics | Cloudflare Web Analytics | **To do** |
| Search | Google Search Console (add the domain, submit `sitemap.xml`) | **To do** |
| Preview | Claude artifact "Unmarked Destination" (private to the owner) | Done. It always shows the drawn map, because claude.ai previews block Google Maps |
| AI work | One main planning chat plus one chat per workstream in Claude Code, tagged `unmarked-destination` (Data is on its second session) | Running |

Passwords and 2FA recovery codes belong in your password manager, not here.

## 3. Status on 20 December 2026

The site is built and tested but **not online yet**: it goes live when Cloudflare Pages is connected (section 7, step 1).

**Built so far:**

- **Explore map** (home page): 108 places in all 25 provinces, on Google Maps or the drawn backup map.
  - Filters: category, travel style, popular or hidden gems, in season, new, photo spots, reachable by, and province.
  - Search with suggestions.
  - A place panel with a travel warning where one applies.
  - A services layer (13 so far: 5 border crossings, 3 airports, 3 hospitals and 2 boat piers), off by default.
  - Pins group together when zoomed out. On phones the map is full screen with a sheet you can drag up.
  - The address remembers the open place and filters, so any view can be shared as a link.
- **Pages:** one page per place (108), one per province (25), 11 travel guides, a season calendar (`seasons.html`) and a generated `sitemap.xml`.
- **Trip planner** (`plan.html`):
  - A 4-step form, then day-by-day plans with a timeline (drive, rest breaks, visits, lunch, photo stops, where to sleep).
  - A map, editing, share links, a GPX file, printing, and "Open in Google Maps" for each day.
  - 4 ready-made trips.
  - Times are estimates from straight-line distances: exact road routing is not built yet.
- **Off-road:** the trails directory, the trail page generator with a safety block, and the GPS-track intake process (`docs/TRAILS-INTAKE.md`). There are no trails yet: each one needs a real GPS recording.
- **For businesses:** the partner page and application form. Until Cloudflare D1 and Turnstile are set up, the form offers "Email my application" instead. Partner pages are built once a partner exists. Booking links are built but all switched off.
- **Travel warnings:**
  - 9 places and 7 border provinces carry a warning about the Thai border area.
  - The UK advice (against all but essential travel within 20 km of the Thai land border) was checked on gov.uk itself on 19 December 2026. See `docs/research/thai-border-advice-2026-12-19.md`.
- **Safety and quality:** security headers, a local test server, data and link checkers, and unit and browser tests for every part.
- **Research notes** are in `docs/research/`, and the sources for the places are in `docs/SOURCES.md`.

**The six workstream chats** (one each, see `docs/workstreams/`; each brief's **Status** section says exactly where it is):

| Workstream | Where it stands |
|---|---|
| 1. Explore map | All 9 steps done |
| 2. Trip planner | Done except exact road routing, which needs a Google routing API switched on later |
| 3. Off-road and trails | All steps done. Waiting for the first real GPS track |
| 4. Places and services data | Session 1 finished on 20 December 2026 (108 places, 13 services) and has stopped. Session 2 started on 20 December 2026 on the "unmarked-destination" cloud environment, which can open Wikipedia, Wikidata, Commons and gov.uk: photos first, then the remaining places and services |
| 5. Place, province and guide pages | All steps done |
| 6. Partners and money | All steps done. Waiting for the owner's setup in `docs/PARTNERS.md` |

**Things only the owner can check** (Claude's machine cannot open the Cambodian government sites, or the Australian, US and Canadian travel advice):

- the list at the end of the Status section in `docs/workstreams/pages.md` (e-Visa price, e-Arrival card, Angkor pass, 2027 holidays, motorbike licence)
- "What the owner should check on the ground" in `docs/SOURCES.md`
- items marked ⚠️ in `docs/research/content-research-2026-12-18.md`
- the Australian, US and Canadian advice for the Thai border area (links under "How to check it again" in `docs/research/thai-border-advice-2026-12-19.md`). Check again after 27 December 2026, when the ceasefire is one year old. Canada's Cambodia page may move from 50 km to 20 km, as its Thailand page did.

## 4. Run it on any computer

You need Git and Python 3. On a Mac, Git comes with the Command Line Tools: run `xcode-select --install` once. Python 3 is on most Macs; otherwise get it from python.org.

```bash
git clone https://github.com/Ponleupich/unmarked-destination.git
```

```bash
cd unmarked-destination
```

```bash
python3 tools/serve.py
```

Then open http://localhost:8000. Press Ctrl+C in the terminal to stop.

- The Google map shows only if `http://localhost:8000/*` is in the Google key's allowed websites. If it isn't, the drawn backup map shows, which is fine for testing.
- If the repository is private, GitHub asks you to sign in when you clone. The GitHub Desktop app is the easiest way.

## 5. Everyday tasks

| Task | How |
|---|---|
| Add or change a place | Edit `data/places.json` (rules in `docs/DATA.md`). Run `python3 tools/build_data.py`, then `python3 tools/build_pages.py`, check the site locally, then commit and push. Or ask the Data chat to do it. |
| Publish a change | Push to `main`. Cloudflare publishes it in about a minute. |
| Undo a bad release | Cloudflare → Workers & Pages → the project → Deployments → pick the last good one → Rollback. |
| Check the site is healthy | Open the live site, then the browser console (Chrome on Mac: Cmd+Option+J). There should be no red errors. |
| Back up | GitHub keeps every version. Your Mac folder is a second copy. Once a month you can also download a ZIP (GitHub → Code → Download ZIP). |

## 6. Folder map

```
unmarked-destination/
├── site/                     the website; Cloudflare publishes only this folder
│   ├── index.html            Explore map (home page)
│   ├── plan.html             Trip planner
│   ├── offroad.html          Off-road trails directory
│   ├── partners.html         For businesses (with the application form)
│   ├── seasons.html          season calendar
│   ├── about.html  contact.html  privacy.html  terms.html  404.html
│   ├── places/               one page per place (generated by tools/build_pages.py)
│   ├── provinces/            one page per province (generated)
│   ├── guides/               the travel guides (generated from tools/templates/guides/)
│   ├── offroad/  local/      trail pages and partner pages, once there are any (generated)
│   ├── _headers              security rules for Cloudflare (not a page)
│   ├── robots.txt  sitemap.xml  favicon.svg
│   ├── .well-known/security.txt
│   ├── assets/
│   │   ├── css/              site.css (shared) + one file per part
│   │   ├── js/config.js      Google Maps browser key + Map ID (+ Turnstile site key, empty for now)
│   │   ├── js/<part>/        explore, planner, offroad, pages, partners
│   │   ├── js/contact.js     the contact page's copy button
│   │   └── img/              images (photos to come)
│   └── data/                 generated by tools/build_data.py, never edit by hand
├── data/                     the data you edit: places, services (pois), provinces, trails,
│                             categories, styles, affiliate programmes
├── functions/                the business form's server part (Cloudflare Pages Functions) and its database table
├── tools/
│   ├── build_data.py         checks data/ and writes site/data/
│   ├── build_pages.py        writes the place, province and guide pages and the sitemap
│   ├── build_trails.py       turns a GPS recording into a trail (and refuses unsafe ones)
│   ├── build_local.py        writes partner pages
│   ├── check_links.py        checks every link on the site
│   ├── templates/            the page templates and the guides' text
│   └── serve.py              runs the site on your computer like Cloudflare does
├── tests/                    automatic tests for each part (explore, planner, offroad, partners)
├── docs/
│   ├── PLAN.md               the full product plan
│   ├── DATA.md               how the data is written
│   ├── DESIGN.md             colours, fonts, components
│   ├── DECISIONS.md          why things are the way they are
│   ├── SOURCES.md            where the place facts come from, and what to check on the ground
│   ├── PHOTOS.md             photo rules and the photo to-do list
│   ├── TRAILS-INTAKE.md      how to accept a rider's GPS track
│   ├── PARTNERS.md           the owner's handbook for partners and booking links
│   ├── research/             research notes behind the site text
│   └── workstreams/          one brief per workstream chat
├── AGENTS.md                 rules for any AI or developer
├── CLAUDE.md                 extra notes for Claude
├── SECURITY.md               security and privacy rules
├── HANDOVER.md               this file
└── README.md
```

## 7. Your next steps (owner)

**Do step 3 first.** On 20 December 2026 the Google Maps key also worked from an unrelated website. Anyone can read the key in the public repository and on the site. Until it is locked, someone else could use it and Google would bill you.

1. **Put the site online with Cloudflare Pages** (about 10 minutes, free). Checked against Cloudflare's documentation on 20 December 2026. Button names can differ a little on your screen.
   1. Sign in at `dash.cloudflare.com`, or create an account at `dash.cloudflare.com/sign-up`.
   2. Click "Workers & Pages" in the left menu, then "Create application".
   3. Skip the big options at the top, because they make a Worker, not a Pages site. Scroll to the very bottom and click the Pages link ("Get started" or "Continue to Pages"). Older screens have a "Pages" tab instead.
   4. Click "Import an existing Git repository", then "GitHub". On GitHub:
      - Approve "Cloudflare Workers and Pages".
      - If GitHub asks where to install it, choose "Only select repositories", then `unmarked-destination`.
   5. Back in Cloudflare, pick `Ponleupich` and `unmarked-destination`, then click "Begin setup".
   6. Enter these settings:
      - Project name: `unmarked-destination`. It becomes the address `unmarked-destination.pages.dev`, which can never be renamed. If someone already has that name, Cloudflare adds a few characters.
      - Production branch: `main`
      - Framework preset: None
      - Build command: `exit 0`. It means "nothing to build", and Cloudflare recommends it so the business form's code in `functions/` is included.
      - Build output directory: `site`
      - Root directory: leave empty
   7. Click "Save and Deploy", wait until it says the deployment succeeded, then click "Continue to project". **Write down the live address exactly** as it shows there.
   8. Add that address to the Google Maps key (step 3, sub-step 10), wait about 5 minutes, then open the site. The home page map should be a Google map, with the Google logo in a corner. If you see the drawn map with a note saying Google did not accept the key, the address is not in the key's list yet.
   9. Open the live address with `/api/apply` added at the end. Seeing `{"ok":false,"error":"method"}` means the form code is running.
2. **Buy the domain** in Cloudflare (Domain Registration → Register), then Pages project → Custom domains → add `unmarkeddestination.com` and `www.unmarkeddestination.com`. Then add the domain to the Google Maps key (step 3, sub-step 10).
3. **Lock the Google Maps key** (about 15 minutes, free). Checked against Google's documentation on 20 December 2026. Some button names come from guides rather than Google's own pages, so they can differ a little on your screen.
   1. Go to `console.cloud.google.com` and check that your Maps project's name shows at the top.
   2. Open the menu (three lines, top left), then "Google Maps Platform", then "Keys & Credentials". If you can't find it, type "Keys & Credentials" in the search bar at the top. The same keys are also under "APIs & Services", then "Credentials".
   3. Click the name of the key the site uses. It starts with `AIzaSyCi9v` and ends with `6vI`. If you have more than one key, click "Show key" on each one to compare. This opens the "Edit API key" page.
   4. Under "Application restrictions" (newer screens: "Key restrictions", then "Set an application restriction"), choose "Websites".
   5. Under "Website restrictions", click "Add", type one line exactly as written, then click "Done". For now, add only these two:
      - `http://localhost:8000/*`
      - `http://localhost:8001/*`

      Add the other addresses later, once they are yours (sub-step 10). Never type `*`, `*.pages.dev/*`, `*.dev/*` or `*.workers.dev/*`, and never add a claude.ai address. Those would let other people's websites use your key.
   6. Under "API restrictions", choose "Restrict key". In the "Select APIs" list, tick only "Maps JavaScript API", untick anything else, and click "OK". If "Maps JavaScript API" is not in the list, you are probably in the wrong project.
   7. Click "Save" at the bottom of the page. Wait about 5 minutes, then ask Claude: "Check my locked key". Claude tests the key from an unrelated website, where it should now fail, and from the local preview addresses, where it should still work.
   8. **Budget email.** Open the menu, then "Billing", then "Budgets & alerts" (under "Cost management"), then "Create budget":
      - Define: keep "Alerts only". Do not choose "Spend cap enforcement", because it does not cover Google Maps. Name it "Maps monthly", then click "Next".
      - Scope: keep "Monthly", choose your Maps project, then click "Next".
      - Amount: choose "Specified amount", type 10, then click "Next". The amount is in your billing account's currency.
      - Actions: keep the alerts at 50%, 90% and 100% with "Trigger on" set to "Actual". Tick "Email alerts to billing admins and users", then click "Finish".

      A budget only sends emails, sometimes a day late. It does not stop charges.
   9. **Daily cap, the only real stop** (recommended). Open the menu, then "APIs & Services", then "Enabled APIs & services", click "Maps JavaScript API", and open the "Quotas & System Limits" tab. If a Google Maps Platform page opens instead, use "Google Maps Platform", then "Quotas", and choose "Maps JavaScript API".
      - Find "Map loads per day", tick its box and click "Edit".
      - Type 300, click "Done", then "Submit request".
      - 300 a day (9,300 a month) stays inside Google's 10,000 free map loads a month. When the cap is reached, Google Maps stops until the daily reset at 3 pm Cambodia time (2 pm from mid-March to early November). Raise it only when visits grow.
      - If there is no per-day line, tell Claude. Then the budget email is your only alarm.
   10. **Later, add the real addresses**, exactly as written. Click "Save" each time, and ask Claude to check again.
       - After step 1, your `pages.dev` address, twice. Copy the name exactly as Cloudflare shows it: `https://unmarked-destination.pages.dev/*` and `https://*.unmarked-destination.pages.dev/*` (the second covers Cloudflare's preview copies).
       - After step 2, your domain: `https://unmarkeddestination.com/*` and `https://www.unmarkeddestination.com/*`. Only add it once you own it, because whoever owns an address on the list can use the key.
   11. **Optional: check for past misuse.** The key was open and public until now. "Google Maps Platform", then "Metrics", can group the last 30 days of use by "Domain". A website you don't recognise means someone else used the key. If so, ask Claude about making a new key.
4. **Turn on two-factor sign-in** for GitHub, Cloudflare and Google.
5. **Decide whether to make the GitHub repository private.** Recommended.
6. **After the domain works:**
   - Cloudflare Web Analytics (Pages project → Metrics → enable)
   - Email Routing for `hello@unmarkeddestination.com`
   - Google Search Console with `https://unmarkeddestination.com/sitemap.xml`
7. **When you are ready for partners and booking links:** follow `docs/PARTNERS.md`. It covers switching on the business application form (Cloudflare D1 and Turnstile, about 30 minutes), adding partner businesses, and joining affiliate programmes.

## 8. Moving to another AI or computer

Copy this prompt into the new AI, together with the repository (a GitHub link or the folder):

> You are helping me build my website "Unmarked Destination", a travel guide and trip planner for Cambodia. The code is in the GitHub repository Ponleupich/unmarked-destination. Before you change anything, read HANDOVER.md, AGENTS.md, SECURITY.md, docs/PLAN.md, docs/DATA.md and docs/DESIGN.md. If we work on one part, also read its brief in docs/workstreams/. Follow the rules in AGENTS.md exactly: keep the site static, edit data in data/*.json and run tools/build_data.py, never invent facts, never put secrets in the repository, and test with tools/serve.py before saying something is done. I am not a developer: explain simply, step by step, and tell me clearly what I need to do myself.

**On a new computer:** follow section 4. Nothing else needs installing. Keys and logins live in your accounts (Google Cloud, Cloudflare, GitHub), not on the computer.

## 9. Important rules in one breath

- Only `site/` is published.
- Data is edited in `data/`.
- There are no secrets in the repository.
- Facts are never invented.
- Trails come only from real GPS tracks.
- Paid content is labelled.
- Privacy policy first, then any new data collection.
- Test before pushing.
