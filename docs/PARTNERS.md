# Partners and money: the owner's handbook

Last updated 19 December 2026. This is your guide to the business side of Unmarked Destination: the application form, partner businesses, and affiliate (booking) links. It is written for you, the owner, to follow alone. Where a step needs Claude, it says so.

**This file is in the repository, which is public for now.** Never write passwords, secret keys or private phone numbers in it.

## Contents

1. [What is built, and what is switched off](#1-what-is-built-and-what-is-switched-off)
2. [Setting up the application form (once, about 30 minutes)](#2-setting-up-the-application-form)
3. [Reading applications](#3-reading-applications)
4. [Adding a partner business](#4-adding-a-partner-business)
5. [Data rules](#5-data-rules)
6. [Finding and inviting partners](#6-finding-and-inviting-partners)
7. [Affiliate programmes: joining each one](#7-affiliate-programmes)
8. [Switching on an affiliate programme](#8-switching-on-an-affiliate-programme)
9. [Privacy and terms paragraphs for affiliate links (drafts)](#9-privacy-and-terms-paragraphs-for-affiliate-links)
10. [Prices and agreements](#10-prices-and-agreements)

---

## 1. What is built, and what is switched off

| Part | File | State on 19 December 2026 |
|---|---|---|
| "For businesses" page | `site/partners.html` (address `/partners`) | Live. Offers show "Ask us" instead of prices. |
| Application form | the same page | Works in the browser, but **does not send yet**. Pressing Send offers an "Email my application" button that opens the visitor's email app with their answers filled in. |
| Form server | `functions/api/apply.js`, `functions/schema.sql` | Written and tested on Claude's machine. **Not tested live.** It needs the setup in section 2. |
| Partner pages | `tools/build_local.py` writes `site/local/<id>.html` | Ready. No partners yet, so there are no pages. |
| Affiliate links | `data/affiliates.json`, `site/assets/js/partners/affiliate.js` | Ready but **switched off** for all five providers. Nothing shows on the site. |

**How spam is stopped:** Cloudflare Turnstile. It is a free check that runs in the visitor's browser (usually nobody has to click anything), plus a hidden trap field that only robots fill in. The check is confirmed again on the server with a secret key.

**Where applications go:** a small database in your Cloudflare account, called D1. It is not in GitHub, so personal details never end up in the public repository.

---

## 2. Setting up the application form

**Before you start:** the site must already be on Cloudflare Pages (`HANDOVER.md`, section 7, step 1). You need the name of your Pages project, for example `unmarked-destination`, and its address, for example `unmarked-destination.pages.dev`.

### Step 1: Create the database

1. Sign in at dash.cloudflare.com.
2. In the left menu, click **Workers & Pages**, then **D1 SQL database**.
3. Click **Create Database**.
4. Name: `unmarked-destination-forms`. Leave the location as it is, or choose Asia-Pacific.
5. Click **Create**.

### Step 2: Create the table

1. On GitHub, open `functions/schema.sql` in the repository. Click **Raw** to see plain text.
2. Select everything from `CREATE TABLE` down to the line that ends `ON applications (status, created_at);` and copy it.
3. Back in Cloudflare, open your new database and click **Console**.
4. Paste the text and click **Execute**.
5. Click **Tables**. You should see a table called `applications`.

If the console complains about more than one statement, run it twice: first only the `CREATE TABLE ... );` part, then only the `CREATE INDEX ...;` line.

### Step 3: Connect the database to the website

1. Go to **Workers & Pages** and click your Pages project.
2. Click **Settings**, then **Bindings**, then **Add**, then **D1 database**.
3. Variable name: type exactly `DB` (two capital letters).
4. D1 database: choose `unmarked-destination-forms`.
5. Click **Save**.
6. If Cloudflare shows separate **Production** and **Preview** settings, do steps 2 to 5 for both.

### Step 4: Create the Turnstile spam check

1. In the left menu, click **Turnstile** (it may sit under **Application security**), then **Add widget**.
2. Widget name: `Business application form`.
3. Region: **Rest of World**. This cannot be changed later.
4. Hostnames: add `unmarkeddestination.com` and your Pages address, for example `unmarked-destination.pages.dev`. Type them without `https://`. Each hostname also covers its sub-addresses, such as `www.` and preview copies.
5. Widget mode: **Managed**. Do not choose "Invisible": it needs an extra paragraph in the privacy policy.
6. Pre-clearance: leave it off. Click **Create**.
7. You now see two keys:
   - **Site key:** public. It goes on the website (step 6).
   - **Secret key:** private. It goes only into Cloudflare (step 5). Never paste it into GitHub, an email or a chat, including a chat with Claude.

### Step 5: Store the secret key in Cloudflare

1. Go to **Workers & Pages**, then your Pages project, then **Settings**, then **Variables and Secrets**.
2. Click **Add**.
3. Type: **Secret** (or tick **Encrypt**).
4. Name: `TURNSTILE_SECRET_KEY`.
5. Value: paste the secret key. Click **Save**.
6. If there are separate Production and Preview settings, add it to both.

### Step 6: Put the site key on the website

Do one of these:

- **Ask Claude:** "Put this Turnstile site key in `site/assets/js/config.js`: 0x4AAA..." (the site key is public, so it is safe to share).
- **Do it on GitHub yourself:**
  1. Open `site/assets/js/config.js` and click the pencil icon.
  2. Change `turnstileSiteKey: ''` to `turnstileSiteKey: '0x4AAA...'`, with your site key between the quotes.
  3. Click **Commit changes**.

The commit starts a new deployment, and that also switches on the database connection and the secret from steps 3 and 5. They only take effect after a new deployment.

### Step 7: Test it

1. Wait about two minutes, then open `https://<your-project>.pages.dev/partners`.
2. Fill in the form with your own details and put **TEST** in the business name.
3. Send it. You should see "Thank you, we have your application".
4. In Cloudflare, open the database, click **Console**, run `SELECT * FROM applications;` and check that your test is there.
5. Delete the test: `DELETE FROM applications WHERE business_name LIKE '%TEST%';`
6. Tell Claude it works, so the Status in `docs/workstreams/partners.md` can say "tested live".

### If something does not work

| What you see | What it means | Fix |
|---|---|---|
| "Our online form is not open yet" | The site key is still empty in `config.js`, or the database or secret is missing | Check step 6, then steps 3 and 5, then make a new deployment (below) |
| "The spam check could not load" | An ad blocker or a strict browser blocked Turnstile | Try another browser. Visitors still get the email option |
| "The spam check did not pass" | The page address is not in the widget's hostnames | Turnstile, your widget, **Settings**: add the address you are testing on |
| Opening `/api/apply` in the browser shows a normal 404 page | The server part is not deployed | Pages project, **Settings**, **Build**: set the build command to `exit 0`, then make a new deployment. Cloudflare recommends this for sites without a build step that use Functions |
| Opening `/api/apply` shows `{"ok":false,"error":"method"}` | Good: the server part is running | Nothing to fix |

**To make a new deployment without changing code:** Pages project, **Deployments**, the newest one, the **...** menu, **Retry deployment**.

### Free limits

These are far more than this form needs:
- Pages Functions: 100,000 requests a day.
- D1: 100,000 rows written a day, 5 million rows read a day, 5 GB of storage.

---

## 3. Reading applications

### For now: in the D1 console

Cloudflare, **Workers & Pages**, **D1 SQL database**, `unmarked-destination-forms`, **Console**. Copy one of these lines in and click **Execute**. More are at the bottom of `functions/schema.sql`.

New applications, newest first:
```sql
SELECT id, created_at, business_name, business_type, province, contact_name, phone, telegram, email FROM applications WHERE status = 'new' ORDER BY created_at DESC;
```
Everything about one application (change 1 to its id):
```sql
SELECT * FROM applications WHERE id = 1;
```
After you call or message them:
```sql
UPDATE applications SET status = 'contacted', owner_notes = 'Called 20 Dec, visit planned' WHERE id = 1;
```
After you decide (`accepted` or `rejected`):
```sql
UPDATE applications SET status = 'accepted', decided_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = 1;
```

**Suggested habit:** look once a week, and answer every application within two weeks, even if the answer is "not yet".

There is no email alert for new applications yet. If you want one, ask Claude to add it. It needs Cloudflare Email Routing to be set up first (`HANDOVER.md`).

### Later: an admin page behind Cloudflare Access

When applications become regular, ask Claude to build a simple list page at `/admin/applications`. It must be protected by Cloudflare Access before it goes live, so that only your email address can open it:

1. Cloudflare, **Zero Trust**, **Access controls**, **Applications**, **Create new application**, **Self-hosted**.
2. Add a public hostname: your domain, path `admin`.
3. Add a policy: Action **Allow**, Include **Emails** = your email address. Login method: **One-time PIN** (Cloudflare emails you a code).
4. Save.

Notes:
- This needs the real domain on Cloudflare first.
- Your `*.pages.dev` address needs its own protection. Claude will follow Cloudflare's guide "Enable Access on your pages.dev domain" when building the page.
- The free plan covers up to 50 users.

---

## 4. Adding a partner business

Every business on the site needs **its permission first**. Follow these steps in order.

1. **Get their consent in writing.** A WhatsApp, Telegram or email message is enough. Use the wording in section 6 and keep it in your own records: your phone or your email, **not** in the repository.
2. **Verify the business.** It must be open, at the place shown, and offering what it says. Do at least one of these:
   - visit it
   - call it
   - get a recent photo of the shop front with today's date
3. **Collect the details it wants shown:**
   - name, type and province
   - exact location: drop a pin in Google Maps and copy the two numbers, for example `10.6104, 104.1815`
   - one or two sentences on what it offers
   - opening hours and price level (1 to 4), only if the business gives them
   - public contacts: WhatsApp, Telegram, phone, website, Facebook. Only numbers and names the business wants published, never a private number.
   - photos it owns, with its permission. Ask who took them, for the credit line.
4. **Add it to `data/pois.json`:** ask the "Places and services data" chat, or any Claude chat. Copy this prompt and fill in the details:

   > Add this partner business to data/pois.json, following docs/DATA.md and docs/PARTNERS.md section 4. Then run python3 tools/build_data.py, python3 tools/build_local.py and python3 tools/build_pages.py --sitemap, check the new page under tools/serve.py, commit and push. Details: name ..., type ..., province ..., location ..., description ..., contacts ..., hours ..., price level ..., partner tier basic, since (today's date). Photos are attached; credit "...", licence "partner". Verified by me on (date).

   A record looks like this (one line in the real file):
   ```json
   {"id": "example-scooter-rental", "name": "Example Scooter Rental", "type": "rental-motorbike", "province": "Kampot",
    "lat": 10.6104, "lon": 104.1815, "verified": true, "sources": ["Visited by the owner on 20 December 2026"],
    "addedOn": "2026-12-20", "updatedOn": "2026-12-20", "description": "Scooters and helmets for rent by the day or week.",
    "contact": {"whatsapp": "+855 ...", "telegram": "@..."}, "hours": "7:00–19:00 daily", "priceLevel": 1,
    "photos": [{"src": "assets/img/local/example-scooter-rental/1.webp", "alt": "...", "credit": "Example Scooter Rental", "license": "partner"}],
    "partner": {"tier": "basic", "since": "2026-12-20", "until": ""}}
   ```
5. **Send them the page to approve before you share it.** Their page appears at `/local/<id>`.

**Partner tiers:**
- `basic`: the free verified listing, with a Partner badge.
- `featured`: paid. It shows "Featured partner", says on the page that it is paid, and its links are marked as sponsored for Google.

**When a partnership ends:** set `"until"` to the last day, or ask Claude to. After that date, running `build_local.py` removes the page. If the business wants to leave the map completely, remove its record and its photos.

**Labels never change our judgement.** Partners are never described better, never marked "hidden gem" for money, and never placed in our recommendations because they pay.

---

## 5. Data rules

- **Applications live only in D1.** Never copy them into GitHub, `data/*.json`, `docs/`, screenshots or a chat.
- **Delete what is no longer needed.** The privacy policy promises:
  - Applications that are rejected, withdrawn, or never followed up are deleted **within 6 months**.
  - For accepted businesses, the application is deleted within 6 months after the listing ends.
  - Once a month, run the clean-up in the D1 console:
    ```sql
    DELETE FROM applications WHERE (status IN ('rejected', 'withdrawn') AND decided_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 months')) OR (status IN ('new', 'contacted') AND created_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 months'));
    ```
- **If someone asks to see or delete their data,** answer within 30 days. Find their application with `SELECT * FROM applications WHERE email = '...';` (or search by phone), send it to them, or delete it with `DELETE FROM applications WHERE id = ...;`
- **Only public business details go on the site,** and only with permission.
- **Never put these in the repository:** personal phone numbers, personal emails, ID documents, signed agreements or invoices. Keep agreements in your own files, for example a folder in Google Drive.
- **D1 keeps a 7-day history** ("Time Travel"). If you delete something by mistake, Cloudflare can restore it within 7 days.

---

## 6. Finding and inviting partners

### Invitation message (English, for you to translate into Khmer)

> Hello! I run Unmarked Destination (unmarkeddestination.com), a new English travel guide and trip planner for foreign visitors to Cambodia. It shows travellers where to go and where to stop on the way: cafés, rentals, guesthouses and guides.
>
> I would like to add [business name] to the map and the trip planner, with a free page of its own: photos, what you offer, opening hours and buttons for WhatsApp, Telegram and your website. It is free, and you approve the page before it goes online. You can leave at any time.
>
> If you are interested, you can apply at unmarkeddestination.com/partners, or simply reply here and I will ask you a few questions.
>
> Thank you, [your name]

### What to ask

1. Business name, as you want it shown.
2. What kind of business (café, guesthouse, scooter rental and so on).
3. Exact location: a Google Maps pin or the address.
4. One or two sentences on what you offer travellers. What makes you good for foreign visitors?
5. Opening hours (optional).
6. Price level, if you are happy to share it: budget, moderate or expensive.
7. Contacts to publish: WhatsApp, Telegram, phone, website, Facebook. Only the ones you want customers to use.
8. Languages you speak with customers.
9. Two to four photos you own, and who took them.
10. Are you interested in a featured listing, the rest-stop badge, rental referrals or listing tours later? (No obligation.)

### Consent wording (ask them to reply "Yes")

> Do you agree that Unmarked Destination may publish the business details and photos above on unmarkeddestination.com, and keep your contact details to manage the listing? You can ask us to change or remove the listing at any time by messaging us or emailing hello@unmarkeddestination.com. Reply "Yes" to agree.

Save their reply in your own records.

### Possible partners

This list is in this document only. **Never put it on the website.**

**How it was made:** web searches by Claude on 19 December 2026. Each business has its own website or official Facebook page, linked below. Claude could not open most of these pages directly, so:
- **Nothing here is verified.** Open each link yourself before you contact anyone.
- Phone numbers, owner names, prices and reviews were deliberately not collected.
- A business is added to the site only after it says yes (section 4).

| Name | Town, province | Type | Own website or page | What they offer (from their site) | Note |
|---|---|---|---|---|---|
| Khmer Kruisers | Siem Reap | Scooter rental and motorbike tours | khmerkruisers.com | Scooter rental, guided motorbike tours, drivers | Looks active |
| Dirtbike Expeditions | Siem Reap | Dirt-bike tours | dirtbikeexpeditions.com | Half-day to multi-day off-road rides (Kulen, Koh Ker, Cardamoms) | Looks active |
| Hidden Cambodia Dirt Bike Tours | Siem Reap | Dirt-bike tours and training | hiddencambodia.com | Multi-day dirt-bike tours, rider training | **May be closed** (site footer 2018) |
| Dancing Roads | Phnom Penh | Dirt-bike, cycling and 4x4 tours | dancingroads.com | Tours since 2000 | **May be closed** (site now shows unrelated posts) |
| Lucky Lucky moto shop and visa | Phnom Penh | Motorbike rental | facebook.com/p/Lucky-lucky-moto-shop-and-visa-100078168573937 | Rental, repairs, visa service | Check it is current |
| Cambodia Motorbike Rental | Phnom Penh | Motorbike, bicycle and car rental | facebook.com/motorbikerentalcambodia | Rentals in Phnom Penh and provinces | Check status |
| EMC Scooter Rental | Phnom Penh | Scooter rental | facebook.com/EMCphnompenh | Scooter rental, mainly for expats | Check status |
| Kampot Dirtbike Shop | Kampot | Dirt-bike rental and tours | facebook.com/kampotdirtbikeshop | Dirt bikes, guided tours, training | Check status |
| Hong Kimeng Motorbike Rental | Kampot | Motorbike rental | facebook.com/hkmotorbikerental | Motorbikes of all kinds | Check status |
| Kampot Motor and Quad Bike Rental | Kampot | Motorbike and quad rental | facebook.com/kampotmotorrental | Delivers to guesthouses and hotels | Check status |
| Battambang Scooter and Motorcycle Rentals | Battambang | Scooter rental | facebook.com/p/Battambang-Scooter-and-Motorcycle-Rentals-100050826250193 | Own fleet of 110 and 125 cc bikes | Check status |
| Soksabike | Battambang | Bicycle tours (social enterprise) | soksabike.com | Countryside bike tours to cottage industries | Facebook page live |
| Sorya Kayaking Adventures | Kratie | Kayak and cycling tours, café | soryakayaking.com | Dolphin kayak trips, cycling, camping | Site active |
| Rajabori Villas | Koh Trong, Kratie | Small eco-resort | rajabori-kratie.com | Wooden Khmer houses on Koh Trong island | Check status |
| Le Tonlé Training Guesthouse | Kratie | Training guesthouse (social enterprise) | letonle.org | Hospitality training guesthouse and restaurant | **May be closed** or moved |
| CRDTours | Kratie and Stung Treng | Responsible tours (NGO) | crdtours.com | Mekong Discovery Trail cycling, homestays | Check status |
| BIKE TOURS Mondulkiri | Sen Monorom, Mondulkiri | Bike rental and guided tours | facebook.com/biketoursmondulkiri | Rental shop and guided tours | Check whether bicycles or motorbikes |
| Mondulkiri Eco Tour | Sen Monorom, Mondulkiri | Community tours | mondulkiriecotour.com | Treks, Bunong village homestays, motorbike rental | Some pages dated |
| Nature Lodge | Sen Monorom, Mondulkiri | Eco-lodge | naturelodgecambodia.com | Bungalows and cottages near town, tours | Site live |
| Mondulkiri Project | near Sen Monorom, Mondulkiri | Elephant sanctuary (NGO) | mondulkiriproject.org | No-riding sanctuary visits, jungle treks | Site live |
| Elephant Valley Project | near Sen Monorom, Mondulkiri | Elephant sanctuary | elephantvalleyproject.org | Sanctuary visits, book ahead | 2025 programmes shown |
| Jahoo Gibbon Camp | Keo Seima, Mondulkiri | Community ecotourism | facebook.com/Jahoogibbon | Gibbon treks, forest camp | Active in 2024 |
| Ratanakiri Smiling Tours | Banlung, Ratanakiri | Trekking tours | ratanakiri-smilingtours.com | Virachey jungle treks, rafting, homestays | Check status |
| Banlung Nature Tours | Banlung, Ratanakiri | Trekking tours | cambodiajungletrekking.com | Virachey treks of 1 to 5 days | Check status |
| Terres Rouges Lodge | Banlung, Ratanakiri | Lodge | facebook.com/terresrougeslodge | Villa and bungalows by Banlung lake | Check status |
| Chi Phat Community-Based Ecotourism | Chi Phat, Koh Kong | Community tourism | chi-phat.org | Treks, bikes, kayaks, homestays in the Cardamoms | Long-running |
| Rainbow Lodge | Tatai, Koh Kong | Eco-lodge | rainbowlodgecambodia.com | Off-grid riverside bungalows | Active in 2025 |
| Cardamom Tented Camp | Botum Sakor, Koh Kong | Tented eco-camp | cardamomtentedcamp.com | Ranger-led treks, kayaking, funds rangers | Backed by larger companies |
| Banteay Chhmar Community-Based Tourism | Banteay Chhmar, Banteay Meanchey | Community tourism | visitbanteaychhmar.org | Homestays, local guides, temple trips | Check status |
| Sam Veasna Conservation Tours | Siem Reap (trips to Preah Vihear and Prek Toal) | Birding and wildlife tours | facebook.com/SVCTours | Birding trips since 2006 | Use the Facebook page |
| Osmose | Prek Toal (from Siem Reap) | Eco-tours (non-profit) | osmosetonlesap.net | Prek Toal floating village and bird sanctuary | Check status |
| Sambor Village | Kampong Thom | Boutique hotel | facebook.com/SamborVillage | Hotel near town, base for Sambor Prei Kuk | Check status |
| Khmervillage Homestay | Baray, Kampong Thom | Community homestay | facebook.com/khmerhomestaybaray | Community-run homestay | Check status |

**Gaps to fill yourself:**
- highway cafés and rest stops on National Roads 4, 5 and 6 (none had their own page)
- a motorbike rental in Kratie
- a guesthouse in Preah Vihear province

You will find these best by travelling the roads.

---

## 7. Affiliate programmes

An affiliate link is a normal link to a booking site with your id in it. If a visitor books, the site pays you a commission, and the visitor pays the same price.

**Research done on 19 December 2026 through web search.** Terms change often. Read each programme's current terms when you apply.

**Cambodia:**
- Agoda says it accepts applicants from any country.
- For the others, Claude could not confirm that payouts to Cambodia work. Check the payout methods (bank, PayPal, Payoneer, Wise) for Cambodia **before** you spend time on content for that programme.

**General rules in most programmes:**
- no bidding on their brand name in Google Ads
- no unsolicited emails
- disclose the affiliate relationship (we always do)
- never claim to be an "official" seller

### When to join what

| When | Programme | Why |
|---|---|---|
| As soon as the site is live on the real domain, with place pages | **GetYourGuide** | Easy start. 8% commission, PayPal with no minimum payout. Fits Angkor and day-trip pages |
| Same time | **Agoda** | Strong in Asia and accepts any country. Needs a live travel website, and it checks your domain. Payout minimum is US$200 by bank transfer, so it takes a while to reach |
| When the trip planner shows bus legs | **12Go** | Buses, vans and ferries between towns. Small amounts per booking, PayPal or Wise from about US$10 |
| Later | **Klook** | Similar to GetYourGuide. Its terms could not be confirmed, so check them when you apply |
| Once you have real traffic and content | **Booking.com** | Since June 2025 small sites cannot join Booking.com directly. You apply through a network, **CJ** or **Awin**, chosen by your region on Booking.com's affiliate page. Social-media-only accounts are not accepted |

**One account for several programmes: Travelpayouts.** One sign-up covers Agoda, Klook, 12Go and GetYourGuide, with one payout (PayPal from US$50). Some programmes there need 1,000 visitors a month.

It also asks websites to install its "Drive" script. **Do not install it without asking Claude first:**
- It is a third-party script.
- It would need a change to the security policy (`site/_headers`) and the privacy policy.
- Ordinary links work without it.

### Each programme

**GetYourGuide** (tours and activities)
- Sign up: partner.getyourguide.com. You need two-step sign-in. You choose your partner type and currency once: they cannot be changed later.
- Commission 8%. Cookie about 31 days. Paid monthly for completed activities: PayPal with no minimum, or bank from €50.
- Your id goes into the `partner_id` setting.

**Agoda** (hotels)
- Sign up: partners.agoda.com, the Partner Center. You need a live travel website with original content. You verify your domain, and the review takes up to 5 working days.
- Commission is described as up to about 7%. Paid by bank transfer the month after the guest's stay. Minimum US$200, with a US$10 fee for international transfers.
- Your id goes into the `cid` setting.

**12Go** (buses, vans, ferries, trains)
- Sign up: agent.12go.asia.
- About half of 12Go's own commission, roughly US$3 a booking. Cookie 30 days. PayPal or Wise from 300 baht.
- The link parameter is probably `z`, but check the link builder in your dashboard.

**Klook** (tours and activities)
- Sign up: affiliate.klook.com (also on Travelpayouts and Involve Asia).
- Claude could not confirm the commission or the link format. Copy the format from Klook's link generator when you join.

**Booking.com** (hotels)
- Start at booking.com's affiliate programme page. It sends you to CJ or Awin, depending on your region.
- About 4% on stays. Tracking lasts only for the same visit (no cookie window).
- Links are made in the network's dashboard. Claude will set the `deepLink` template from the format the network gives you.

---

## 8. Switching on an affiliate programme

Do these in this order, and do all of them in **one** change:

1. **Privacy policy and terms first.** Ask Claude to put the paragraphs from section 9 into `site/privacy.html` and `site/terms.html`, naming the programme you joined, with today's date at the top.
2. **Turn the programme on** in `data/affiliates.json`. For the programme you joined, set:
   - `"enabled": true`
   - `"affiliateId"`: your id from the programme's dashboard. Ids are not secret: they appear in every link.
   - the link format, if the dashboard gives one that differs from what is there (`param`, `deepLink`, `search` or `route`). Claude can do this if you paste the dashboard's example link.
3. Run `python3 tools/build_data.py` and `python3 tools/build_local.py`.
4. Check a page with a booking link. It must show the **"Affiliate link"** label and the disclosure sentence. The link must work and go to the booking site.
5. Commit and push. Prompt for Claude:

   > I joined the [programme] affiliate programme. My id is [id] and an example link from the dashboard is [link]. Following docs/PARTNERS.md section 8, update privacy.html and terms.html with the section 9 paragraphs, switch [programme] on in data/affiliates.json, run the checks, and push.

To switch a programme off again, set `"enabled": false`. Links disappear everywhere at the next push.

**Where links appear:** only where a page asks for them (`data-affiliate` spots in the planner and place pages, and booking links on partner pages). Every link carries the "Affiliate link" label and `rel="sponsored noopener"`, which tells Google it is a paid link.

---

## 9. Privacy and terms paragraphs for affiliate links

**These are drafts. They must go live before or together with the first affiliate link (section 8).** Replace [Programme names] with the programmes you actually joined.

### For `site/privacy.html`

This replaces the section "Affiliate links and advertising".

> **Affiliate links**
>
> Some links to booking sites ([Programme names]) are affiliate links. They are always labelled "Affiliate link". If you click one and book, that company pays us a small commission. You pay the same price.
>
> An affiliate link is an ordinary link. We do not load the booking sites' scripts or tracking pixels on our pages. When you click it, you leave our site, and the booking site (or the affiliate network that runs the programme, such as [network]) may set cookies and record that you came from us, so it can credit us if you book. Their own privacy policies apply from that moment.
>
> We do not receive your name, contact details or payment details from these companies. We see reports of clicks, bookings and commissions, without personal details.
>
> **Advertising**
>
> The site has no advertising today. If we add it, we will update this policy first and ask for consent where the law requires it.

### For `site/terms.html`

This replaces the second paragraph of "Other websites, businesses and partners".

> Some links are affiliate links: if you book through them, the booking site pays us a commission at no extra cost to you. Some business listings are partner listings, and "Featured partner" listings are paid. All of these are labelled. Payment never buys a better description, a "hidden gem" mark or a place in our recommendations. Bookings are made with the booking site or the business, under its terms. We are not a party to them and cannot handle refunds or changes.

---

## 10. Prices and agreements

- **You set the prices.** The site says "Ask us" until you decide. Claude never invents a price.
- **Start free:** verified listings stay free so the map fills up. Charge for featured listings, the rest-stop badge, referrals or tours only once there is real traffic to show partners. Cloudflare Web Analytics will give you the numbers.
- **Before charging anyone, agree in writing** (email or message):
  - what they get
  - the price and how they pay
  - the start and end dates
  - that the listing is labelled "Featured partner"
  - that payment does not change our descriptions or recommendations
  - that either side can stop with notice
- Keep the agreement in your own files, not in the repository. Then set `"tier": "featured"` and the dates in the business's `partner` entry.
- When the site starts earning money, check with a local accountant what you need to register and declare in Cambodia.
