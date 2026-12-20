# Security and privacy rules

Plain rules for the owner and for any AI or developer working on this project. Read this before adding keys, forms, analytics, ads, affiliate links or anything that collects data.

## 1. What is public

- **The website** (`site/`) is public by design.
- **The GitHub repository** `Ponleupich/unmarked-destination` is **public** at the moment. Anyone can read everything in it, including `data/`, `docs/` and the business plan.
  - Recommended: make it private (GitHub → the repo → Settings → General → Danger Zone → Change visibility). Cloudflare Pages works with private repositories.
  - Until then, write nothing in the repo that you would not put on the website.

## 2. Keys and secrets

**Only one key may live in this repository:** the Google Maps *browser* key in `site/assets/js/config.js`. Browser keys are visible to every visitor anyway. Its safety comes from three settings in Google Cloud (Console → APIs & Services → Credentials → the key):

1. **Website restriction** (Application restrictions → Websites). Allow only:
   - `https://unmarkeddestination.com/*`
   - `https://www.unmarkeddestination.com/*`
   - `https://unmarked-destination.pages.dev/*` and `https://*.unmarked-destination.pages.dev/*` (use your real Pages project name)
   - `http://localhost:8000/*` and `http://localhost:8001/*` (testing on your computer)

   Add each address only once it is yours: the domain after you buy it, the `pages.dev` name once Cloudflare shows it. Whoever owns an address on the list can use the key. Never add `*`, `*.pages.dev/*`, `*.dev/*`, `*.workers.dev/*` or a claude.ai address. `*.example.com/*` does not cover `example.com` itself, so the bare domain needs its own line. Step-by-step clicks are in HANDOVER.md, section 7, step 3.
2. **API restriction:** only the Maps JavaScript API, plus any other Maps API the site actually uses later (for example the Routes API for road directions).
3. **Spending guard:**
   - A budget alert (Billing → Budgets & alerts, "Alerts only", for example US$10 a month). It only sends emails, sometimes a day late. It never stops charges.
   - A daily quota cap on the Maps JavaScript API ("Map loads per day"), which is the only hard stop. 300 a day (about 9,300 a month) stays inside Google's 10,000 free map loads a month (in place since 1 March 2025). After that a load costs US$7 per 1,000, so 1,000 a day could cost about US$140 a month. Raise the cap, and the budget with it, only when visits grow.

Website restrictions only stop other websites in normal browsers, because a script can fake the address it reports. That is why the API restriction and the daily cap also matter. Requests that fail the key check do not count against the quota.

**Everything else is a secret and never goes in the repo:** Cloudflare API tokens, Turnstile secret keys, database passwords, affiliate API keys, email passwords, service-account files.

- Live secrets go in Cloudflare → Workers & Pages → the project → Settings → Variables and Secrets (stored encrypted).
- On your computer, secrets go in `.dev.vars` or `.env`. `.gitignore` already keeps those files out of git.

**If a secret is ever committed or pasted somewhere public:** treat it as stolen.
1. First revoke or rotate it with the provider (make a new one, delete the old one).
2. Then remove it from the code.
Deleting the commit is not enough, because copies stay in forks and caches.

## 3. Accounts

- Turn on two-factor sign-in (2FA) for GitHub, Cloudflare, the Google account that owns Google Cloud, the domain registrar and your email.
- Use a password manager, and keep the recovery codes offline.
- Give apps and AI tools only the access they need, and remove access you no longer use (GitHub → Settings → Applications; Cloudflare → My Profile → API Tokens).

## 4. Protections already in the website

| Protection | Where | What it does |
|---|---|---|
| Content Security Policy | `site/_headers` | The browser runs scripts only from this site and from Google Maps, Cloudflare Analytics and Turnstile. Injected scripts are blocked. |
| No inline scripts | every page | All JavaScript lives in `site/assets/js/`. That is what lets the policy block injected code. |
| `nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'` | `site/_headers` | Files cannot be disguised as scripts, and other sites cannot show ours in a hidden frame (clickjacking). |
| `Referrer-Policy: strict-origin-when-cross-origin` | `site/_headers` | Other sites see only our domain, not full addresses. Google still sees which site is calling, which the key restriction needs. |
| `Permissions-Policy` | `site/_headers` | Camera, microphone, payment and USB are switched off. Location is allowed only for our own pages ("near me" features). |
| HSTS | `site/_headers` | Browsers always use HTTPS. |
| `noindex` on `*.pages.dev` | `site/_headers` | Only the real domain appears in Google. |
| Escaping | `esc()` in the scripts | Text from data is escaped before it goes into HTML. |
| `security.txt` | `site/.well-known/security.txt` | Tells security researchers how to report a problem. Renew its `Expires` date every year. |

**Rules that keep these protections working:**

- No `<script>` blocks with code and no `onclick="..."` attributes in HTML. JSON-LD data blocks (`<script type="application/ld+json">`) are fine.
- Put text into the page with `textContent` or through `esc()`, never as raw `innerHTML`.
- No scripts from public CDNs. Copy a library into `site/assets/vendor/<name>-<version>/` together with its licence file, and note where it came from.
- Never add `'unsafe-eval'` or a whole CDN to the policy. If something new is blocked, add only its exact host, and write the reason in the commit message.
- Links to other sites use `rel="noopener"`. Affiliate and paid links use `rel="sponsored noopener"`.

## 5. Personal data

**Today the site collects no personal data of its own:** no accounts, no cookies and no stored forms. Trips a visitor plans stay in their own browser (`localStorage`). The planned Cloudflare Web Analytics is cookieless. Google Maps, when it loads, gets the visitor's IP address and map use, as the privacy policy says.

When forms arrive (business sign-up, "Report a change", newsletter):

- Store submissions in Cloudflare D1 or send them by email. **Never** put them in the git repo, `data/*.json`, `docs/` or screenshots.
- Ask only for what is needed. Say why on the form, and link the privacy policy.
- Protect forms with Turnstile, and protect any admin page with Cloudflare Access.
- Delete what is no longer needed, for example rejected applications after 6 months.
- Update `site/privacy.html` **before** the form, cookie, ad or affiliate link goes live.

Never put these in the repository: private phone numbers, personal emails, ID or passport scans, guest names, or GPS tracks that reveal where someone lives. A business's public contact details are fine with the business's permission.

## 6. Keeping travellers safe

- Off-road trails come only from real recorded GPS tracks, never from guessed lines. Every trail page carries the landmine and UXO warning and the season warning.
- Trip planner times, distances and prices are estimates, and the site says so.
- Facts (prices, visas, opening hours) are checked against official sources or left out.

## 7. Before every release

1. `python3 tools/build_data.py` passes.
2. `python3 tools/serve.py`, then open each changed page. The browser console shows no errors and no "Content-Security-Policy" messages.
3. Nothing secret is staged: `git diff --cached` shows no tokens or passwords.

## 8. If something goes wrong

| Problem | First steps |
|---|---|
| A bad change went live | Cloudflare → Workers & Pages → the project → Deployments → pick the last good one → Rollback. Then fix it in git. |
| The Google Maps key is abused or the bill jumps | Google Cloud → Credentials: tighten the restrictions or regenerate the key, update `site/assets/js/config.js`, push. Check Billing. |
| An account may be hacked | Change the password, sign out all sessions, check 2FA, then check recent deployments, DNS records and API tokens. |
| Someone reports a security problem | Thank them, reply within a week, fix it, and credit them if they want. |

Report problems to hello@unmarkeddestination.com. Until Email Routing is set up, the owner can be reached through GitHub.
