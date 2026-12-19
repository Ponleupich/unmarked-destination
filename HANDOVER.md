# Handover: start here

Last updated 19 December 2026. Use this file when you move the project to another computer or another AI, or when a new person joins. Never write passwords or secret keys in this file. It is in the repository.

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
| Google Maps | Google Cloud project with the Maps JavaScript API. Browser key and Map ID are in `site/assets/js/config.js` | Key works. **Restrictions and budget alert to do** |
| Visitor statistics | Cloudflare Web Analytics | **To do** |
| Search | Google Search Console (add the domain, submit `sitemap.xml`) | **To do** |
| Preview | Claude artifact "Unmarked Destination" (private to the owner) | Done |
| AI work | One main planning chat plus 6 workstream chats in Claude Code, tagged `unmarked-destination` | Running |

Passwords and 2FA recovery codes belong in your password manager, not here.

## 3. Status on 19 December 2026

**Live in the code:**

- Map of Cambodia with 50 places: Google Maps, or a drawn backup map.
- Filters by category, a Popular / Hidden gems switch, search, a place card and a sample route.
- About, Contact, Privacy (updated 19 December 2026), Terms, 404.
- First versions of Plan a trip, Off-road and For businesses (they say "coming soon").
- Clean folder layout:
  - `site/` is the website.
  - `data/` holds the JSON data.
  - `tools/` holds the helper scripts.
  - `docs/` holds the plan.
- Security headers, a local test server, and a data checker.
- **Research from 18 December** (by two other chats) is now in `docs/research/`.
  - Urgent fixes applied on 19 December:
    - Preah Vihear Temple shows a travel warning (closed; UK advice against travel within 20 km of the Thai border).
    - The visa box notes that the Thai land borders are closed.
    - The Angkor pass and Tonle Sap wording.
    - Updated Battambang and Kampong Cham texts.
  - Items marked ⚠️ there still need checking on the official `.gov.kh` sites in a normal browser. Claude's machine cannot open them.

**Being built now (one chat each, see `docs/workstreams/`):**

1. Explore map 2.0
2. Trip planner
3. Off-road and trails
4. Places and services data (to 100+ places)
5. Place, province and guide pages and SEO
6. Partners and money

Each brief has a **Status** section at the bottom, and that chat keeps it up to date.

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
| Add or change a place | Edit `data/places.json` (rules in `docs/DATA.md`), run `python3 tools/build_data.py`, check the site locally, then commit and push. Or ask the Data chat to do it. |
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
│   ├── offroad.html          Off-road trails
│   ├── partners.html         For businesses
│   ├── about.html  contact.html  privacy.html  terms.html  404.html
│   ├── _headers              security rules for Cloudflare (not a page)
│   ├── robots.txt  sitemap.xml  favicon.svg
│   ├── .well-known/security.txt
│   ├── assets/
│   │   ├── css/site.css      shared styles
│   │   ├── js/config.js      Google Maps browser key + Map ID
│   │   ├── js/map.js         the map page's code
│   │   ├── js/contact.js     the contact page's copy button
│   │   └── img/              photos (to come)
│   └── data/                 generated by tools/build_data.py, never edit by hand
├── data/                     the data you edit: places, services (pois), trails, categories, styles
├── tools/
│   ├── build_data.py         checks data/ and writes site/data/
│   └── serve.py              runs the site on your computer like Cloudflare does
├── docs/
│   ├── PLAN.md               the full product plan
│   ├── DATA.md               how the data is written
│   ├── DESIGN.md             colours, fonts, components
│   ├── DECISIONS.md          why things are the way they are
│   ├── research/             research notes and a copy of all site text (18 Dec 2026)
│   └── workstreams/          one brief per workstream chat
├── AGENTS.md                 rules for any AI or developer
├── CLAUDE.md                 extra notes for Claude
├── SECURITY.md               security and privacy rules
├── HANDOVER.md               this file
└── README.md
```

## 7. Your next steps (owner)

1. **Put the site online with Cloudflare Pages** (about 10 minutes):
   1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
   2. Choose `Ponleupich/unmarked-destination`.
   3. Enter these settings:
      - Production branch: `main`
      - Framework preset: None
      - Build command: leave empty
      - Build output directory: `site`
   4. Save and Deploy. You get an address like `unmarked-destination.pages.dev`.
2. **Buy the domain** in Cloudflare (Domain Registration → Register), then Pages project → Custom domains → add `unmarkeddestination.com` and `www.unmarkeddestination.com`.
3. **Protect the Google Maps key** (Google Cloud → APIs & Services → Credentials → your key):
   1. Websites: your domain, the `pages.dev` address, `http://localhost:8000/*` and `http://localhost:8001/*`.
   2. API: Maps JavaScript API only.
   3. Add a budget alert in Billing.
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
