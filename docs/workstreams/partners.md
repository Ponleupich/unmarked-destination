# Workstream: Partners and money

**Chat:** "Unmarked Destination: Partners and money" (Claude Code, Opus 5.5, high effort, tag `unmarked-destination`)

## Goal

Build the business side from `docs/PLAN.md` sections 4.5 and 9:
- the "For businesses" page
- a safe application form
- pages for partner businesses
- an affiliate-link system that stays switched off until the owner joins each programme
- the documents the owner needs to sign up partners

Everything paid is labelled. Rankings are never sold. Prices are set by the owner, never invented.

## Read first

`AGENTS.md`, `HANDOVER.md`, **`SECURITY.md` (sections 2, 4 and 5 closely)**, `docs/PLAN.md` (sections 4.5, 9 and 12), `docs/DATA.md` (pois), `docs/DESIGN.md`, `site/privacy.html` and `site/terms.html`.

## What exists today

- `site/partners.html`: a "coming soon" page.
- `data/pois.json`: empty. Businesses are added only with permission.
- There is no server code yet. Cloudflare Pages is not connected yet, so forms cannot be tested live.

## You own

- `site/partners.html`
- `site/local/`
- `site/assets/js/partners/`
- `site/assets/css/partners.css`
- `functions/` (Cloudflare Pages Functions, at the repo root)
- `tests/partners/`
- `data/affiliates.json`
- `tools/build_local.py`
- `docs/PARTNERS.md`
- the partner and affiliate paragraphs of `site/privacy.html` and `site/terms.html` (small edits only)

## Build, in this order

1. **`site/partners.html`:**
   - why to list: the audience, and stops inside the planner
   - the offers: free verified listing, featured listing, rest-stop partner badge, rental referrals, guided tours. Show "Ask us" instead of prices until the owner sets them.
   - how it works, step by step
   - the honesty rules: labelled, no paid rankings
   - FAQ
   - the application form
2. **The application form, with a server part.**
   - **Fields:**
     - business name and type (the `pois` types)
     - province (the 25 names)
     - location (a map link or coordinates)
     - contact name, phone or WhatsApp, Telegram, email
     - website or Facebook
     - what you offer, languages spoken
     - a consent checkbox linking to the privacy policy
   - **Spam protection:** Cloudflare Turnstile. Its *site key* is public and can go in `site/assets/js/config.js`. The *secret* key goes only in a Cloudflare secret (`TURNSTILE_SECRET_KEY`).
   - **Server:** `functions/api/apply.js` (Pages Function).
     - Checks the method, size and fields, then verifies Turnstile on the server.
     - Stores the application in Cloudflare D1. Write the table in `functions/schema.sql`.
     - Answers with JSON.
     - Sets its own security headers, because `_headers` does not apply to Functions: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
     - Never logs personal data.
   - **When the server is not there** (local testing, or before Cloudflare is set up): the page shows a friendly message and the email option.
   - Always offer email as well: "Prefer email? hello@unmarkeddestination.com" as a link, not a form action.
   - **Tests:** unit-test the function with `node --test tests/partners/`, with Turnstile and D1 mocked. It uses the standard `Request` and `Response`, which Node has built in.
   - **Not live yet:** mark the form as "not tested live" in Status until the owner has set up Pages, D1 and Turnstile.
3. **Partner pages: `tools/build_local.py`** writes `site/local/<id>.html` for each service in `data/pois.json` that has a `partner` entry. Each page has:
   - photos with credit, what they offer, opening hours and price level (only if given)
   - contact buttons: WhatsApp `https://wa.me/<digits>`, Telegram `https://t.me/<name>`, phone `tel:`, website
   - a map link
   - the partner badge
   - "Report a change"

   Links to other sites use `rel="noopener"`, and paid links use `rel="sponsored noopener"`.
4. **Affiliate links: `data/affiliates.json`.**
   - Providers: Booking.com, Agoda, GetYourGuide, Klook, 12Go. For each: `enabled: false`, an empty `affiliateId`, a link template and the disclosure text.
   - `site/assets/js/partners/affiliate.js` builds labelled links ("Affiliate link" badge, `rel="sponsored noopener"`) only for enabled providers. Nothing shows until the owner joins a programme and fills in the id.
   - **Privacy and terms:** draft the paragraphs that must go live **before** affiliates are switched on, kept in `docs/PARTNERS.md` until then.
5. **`docs/PARTNERS.md`,** the owner's handbook:
   - **Setting up the form,** step by step for a non-developer:
     - create the D1 database and bind it as `DB`
     - run `schema.sql`
     - create the Turnstile widget and add both keys
     - redeploy, then test
   - **Reading applications:** in the D1 console at first, later on an admin page behind Cloudflare Access.
   - **Adding a partner:** collect the details with consent, verify the business (visit, call or photo), add it to `data/pois.json` (or ask the Data chat), then run `build_data.py` and `build_local.py`.
   - **Data rules:** keep applications only as long as needed (rejected ones deleted within 6 months, as the privacy policy says).
   - **Outreach:**
     - a short invitation message in English for the owner to translate into Khmer
     - what to ask
     - the consent wording
     - a possible-partner list with only businesses that have their own public website or page. Keep it in the doc, never on the site.
   - **Joining each affiliate programme:** check each one's current terms through search (some need a live site with traffic first) and note what to do and when.

## Acceptance checks

- `partners.html` passes these checks under `tools/serve.py`:
  - no console errors and no CSP violations
  - Turnstile loads, or fails gracefully on Claude's machine
  - works at 360 px and by keyboard
  - the form checks fields in the browser
  - falls back to email when `/api/apply` is missing
- `node --test tests/partners/` passes.
- No secrets anywhere in the repo.
- `build_local.py` works on a fake partner in a temporary copy (not committed) and gives a correct, labelled page.
- `docs/PARTNERS.md` is clear enough for the owner to follow alone.

## Out of scope

- Adding real businesses without the owner's go-ahead.
- Map interface: the Explore chat shows partner rings.
- Planner: the Trip planner chat ranks partner stops first and labels them.

## Interfaces

- The `partner` object in `pois` (`docs/DATA.md`). The map and planner read it.
- **Pages:** ask the Pages chat to include `site/local/*.html` in the sitemap.
- **Content security policy:** it already allows Turnstile (`challenges.cloudflare.com`) and `form-action 'self'`.

## Status

- 19 Dec 2026: Brief written by the main chat. Not started.
- 19 Dec 2026, step 1 done: `site/partners.html` rebuilt (why list, offers with "Ask us" instead of prices, how it works, honesty rules, FAQ, application form). The form checks fields in the browser. Until the server part is set up (no Turnstile site key in `config.js`), pressing Send shows a friendly note and an "Email my application" button with the answers written in. Checked with Playwright at 1280 px and 360 px: no console or CSP errors, no sideways scrolling, keyboard focus visible. Next: step 2, the server part (`functions/api/apply.js`, D1, Turnstile, tests).
- 19 Dec 2026, step 2 done (**not tested live**): `functions/api/apply.js` (checks method, origin, size and every field, verifies Turnstile on the server, stores in D1, answers JSON with its own `no-store` and `nosniff` headers, never logs personal data; answers 503 "not-configured" until D1 and the secret exist), `functions/schema.sql`, 19 unit tests (`node --test tests/partners/`, Turnstile and D1 faked) and a browser check (`node tests/partners/form-browser.mjs`: no key, Turnstile blocked, working, server missing; 1280 px and 360 px). Privacy policy now describes the application form and Turnstile. Shared edit: `config.js` gained an empty `turnstileSiteKey`. **Owner:** set up D1, Turnstile and the secret (steps will be in `docs/PARTNERS.md`), then paste the site key into `config.js`. Next: step 3, partner pages.
- 19 Dec 2026, step 3 done: `tools/build_local.py` writes `site/local/<id>.html` for each service in `data/pois.json` with an active `partner` entry (photos with credit, description, hours and price level only if given, WhatsApp/Telegram/phone/website/Facebook buttons, Google Maps link, Partner or Featured partner badge, "Not yet verified" when unverified, "Report a change"). Featured (paid) partners get `rel="sponsored noopener"` links; others `rel="noopener"`. Pages of ended partnerships are removed. 8 tests on a fake partner in a temporary folder (in `node --test tests/partners/`); checked in a browser at 1280 px and 360 px with no console or CSP errors. No real partner exists yet, so `site/local/` is empty. **For the Pages chat:** `build_pages.py --sitemap` already picks up `site/local/*.html`, and place pages already link to them, so nothing to do; run the sitemap after `build_local.py`. **For the Data chat:** partner services may carry `photos` in the same format as places (checked by `build_local.py`). Next: step 4, affiliate links.
- 19 Dec 2026, step 4 done: `data/affiliates.json` (Booking.com, Agoda, GetYourGuide, Klook, 12Go; all `enabled: false` with an empty `affiliateId`; link formats confirmed by research where possible, others left empty to copy from each dashboard) and `site/assets/js/partners/affiliate.js`. Links are built only for switched-on providers, only to the provider's own site, with an "Affiliate link" badge, `rel="sponsored noopener"` and the disclosure text. Nothing shows today. 8 more tests (35 in total). **For the Trip planner and Pages chats:** to show a booking link, add `<p data-affiliate="booking" data-query="Kampot" data-text="Find a place to stay in Kampot" hidden></p>` (or `data-from`/`data-to` for 12Go, `data-url` for one page) and call `mountAffiliateLinks(document, { dataUrl: 'data/affiliates.json' })` from `assets/js/partners/affiliate.js`; spots stay hidden while a provider is off. Style classes `.aff-link`, `.aff-badge` and `.aff-note` are in `assets/css/partners.css`. Next: step 5, `docs/PARTNERS.md`, including the privacy and terms paragraphs that must go live before any provider is switched on.

- 19 December 2026, note from the Pages chat: added "Guides" (`../guides/index.html`) to the header nav string in your page generator, between Off-road and For businesses, so every page has the same header. No other change.
- 19 Dec 2026, step 5 done: `docs/PARTNERS.md`, the owner's handbook (click-by-click form setup with D1, Turnstile and the secret; reading applications; adding a partner; data rules and the monthly clean-up; invitation, questions and consent wording; a list of 33 possible partners that have their own website or page, unverified; each affiliate programme's terms and when to join; how to switch a programme on; draft privacy and terms paragraphs). One line added to `HANDOVER.md` pointing to it. All brief steps are built.
  - **Owner, to start:** (1) do `docs/PARTNERS.md` section 2 once Cloudflare Pages is live, then tell a Claude chat it works so this says "tested live"; (2) invite businesses with section 6; (3) join GetYourGuide and Agoda once the real domain is live (section 7), then switch them on with section 8.
  - **Not tested live:** the form server, D1 and Turnstile. If `/api/apply` gives a plain 404 after deploying, set the Pages build command to `exit 0` (section 2, troubleshooting).
  - **Other chats:** partner photos go in `site/assets/img/local/<id>/` (this workstream). `site/local/` pages are built by `tools/build_local.py`; run it after `build_data.py` and before `build_pages.py --sitemap`.

