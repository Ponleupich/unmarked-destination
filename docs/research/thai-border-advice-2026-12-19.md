# Thai border travel advice: check of 19 December 2026

Checked by the main chat on 19 December 2026, after the Off-road chat saw a search summary saying the UK might now advise against travel within 50 km of the Thai border, not 20 km.

## Result

- **The UK advice is 20 km**, and the site is right to say so: "FCDO advises against all but essential travel to within 20km from the land border with Thailand."
- It has been in force since **2 February 2026**, and nothing about the border has changed since then.
- The 50 km figure comes from **older UK advice** (July and December 2025). **Australia, the US, Canada and New Zealand** still use 50 km today (see "Other governments" below).
- No change was needed to the 20 km rule in `tools/build_trails.py` (`BORDER_BLOCK_KM`), and the site's warnings already gave the right zone.
- A full check of the site against the UK text then found smaller gaps, such as a missing landmine warning. They are fixed (see "What changed on the site" below).

## How it was checked

The UK page was read directly this time, not through search summaries. This chat ran on the "unmarked-destination" cloud environment, which can open gov.uk.

- Source: https://www.gov.uk/foreign-travel-advice/cambodia, read through GOV.UK's public content API (`https://www.gov.uk/api/content/foreign-travel-advice/cambodia`), which returns the same text and the page's change history.
- Page last updated 18 November 2026. That update was about cannabis and drug offences, not the border.
- Three separate search-based checks came to the same answer. A fourth check then tried to prove it wrong and could not.

## The UK advice, word for word

From the "Warnings and insurance" page (https://www.gov.uk/foreign-travel-advice/cambodia/warnings-and-insurance), section "Areas where FCDO advises against travel":

> FCDO advises against all but essential travel to within 20km from the land border with Thailand.
>
> Heavy fighting along parts of the Thailand and Cambodia border, including the use of airstrikes, rocket and artillery fire, took place in 2025. A ceasefire was signed on 27 December, but the situation remains tense.
>
> Land borders and crossings between Cambodia and Thailand continue to be suspended. Some tourist destinations in border areas such as the Preah Vihear/Khao Phra Wihan temple, the Ta Krabey/Ta Kwai temple and the Tamone Thom/Ta Muen Thom temple are closed.
>
> There are also unexploded ordnance, including landmines, in the border area.

The "Safety and security" page adds a general landmine warning for the whole country: "Cambodia remains heavily affected by landmines and unexploded weapons. Mined areas are often unmarked."

## How the UK advice changed (the page's own change history)

| Date | Change |
|---|---|
| 24 July 2025 | All but essential travel within **50 km** of the border, in Oddar Meanchey and Preah Vihear provinces only |
| 12 December 2025 | **All travel** within **50 km** of the whole border |
| 24 December 2025 | All but essential travel within **80 km** in Preah Vihear, Oddar Meanchey, Banteay Meanchey, Battambang and Siem Reap provinces, still with all travel advised against within 50 km |
| 2 February 2026 | All but essential travel within **20 km** of the land border. **This is still the advice.** |

## Other governments

These pages could not be opened from Claude's machine, so this comes from search results, which quote the official pages. The site's guides and province warnings say "Australia, the US and Canada: 50 km", which matches the latest versions found.

| Government | What it says about the Thai border area | Page date seen |
|---|---|---|
| UK | All but essential travel advised against within **20 km** of the land border | 18 November 2026 (read directly) |
| Australia (Smartraveller) | "Do not travel to areas within **50 kilometres** of the Cambodia-Thailand border in the provinces of Banteay Meanchey, Oddar Meanchey, Preah Vihear, Battambang, Pailin, Pursat and Koh Kong." Rest of Cambodia: "exercise a high degree of caution". | 3 December 2026 |
| United States | Level 2 "Exercise increased caution" for Cambodia, with a Level 4 zone: "Do not travel to areas within **50km** of the Cambodia – Thailand border". | 15 September 2026 (one result showed 4 June 2026) |
| Canada | "Avoid all travel to the area within **50 kilometres** of the Cambodia-Thailand border". Its Thailand page moved to 20 km on 9 December 2026, so the Cambodia page may follow. | 14 October 2026 |
| New Zealand | "do not travel within **50 kilometres** of the Thailand-Cambodia border" | date not confirmed |
| Ireland | Advises against **all** travel within **20 km** of the border region | date not confirmed (about September 2026) |
| Germany | Warns against travel in the border area **within 20 km** | date not seen |
| France | Red zone up to **30 km** (all visits to be avoided), orange zone from 30 to 50 km (essential travel only) | dates conflict (latest 31 March 2026) |

## Preah Vihear Temple and the crossings

- **Preah Vihear Temple is still closed**, with no reopening date.
  - The UK lists it as closed (above).
  - AP, 23 March 2026: "closed to tourism due to unstable walls and concern about the presence of unexploded ordnance".
  - AKP, Cambodia's state news agency, 16 September 2026: "the temple remains closed to tourists".
  - Khmer Times, about 17 December 2026: the Culture Minister urged emergency repairs to parts at risk of collapse, with work planned for 2027. That is a repair plan, not a reopening date.
- **All land crossings with Thailand are still closed** to travellers.
  - On 12 December 2026 the Thai prime minister said they "will not reopen, not yet" (The Nation, Bangkok Post, Khaosod English).
  - Thailand began closing crossings on about 23 June 2025 and ordered a full shutdown on 25 July 2025. Cambodia suspended all movement at its crossings on 13 December 2025. The site's "closed since June 2025" matches The Nation: "closed to travelers and commercial freight since June 2025".
- **Ta Krabey (Ta Kwai):** the UK lists it as closed. The Thai army has run organised visits from the Thai side several times in 2026, which cannot be reached from Cambodia.
- **Things that could change soon:**
  - The ceasefire is one year old on 27 December 2026.
  - On 14 December 2026 the Thai army claimed a Cambodian troop build-up at Preah Vihear, which Cambodia denied.
  - Re-check the advice after 27 December 2026.

## What changed on the site

Every statement on the site that relies on the UK advice (162 in all) was checked against the saved UK text: 50 in the safety guide and the road-trip checklist, 31 in the visa and getting-around guides and the home page's practical boxes, 40 in the driving and temple guides and the off-road safety box, and 41 in the warnings and border notes in the place, service and province data. 13 needed a fix. A second, separate check then confirmed each fix.

- Commit `010bba3` (guides and the off-road safety box):
  - Mined areas are often unmarked, so don't rely on warning signs. Stay on main routes, including around temple complexes.
  - Off-road riders keep out of the Thai border area.
  - New: drink spiking, methanol poisoning, and a "Women travellers" section.
  - Drugs: sentences up to 30 years or life, and it is illegal to take cannabis out of Cambodia.
  - Motorbike taxis (moto dops): avoid them, day or night.
  - Entry: the yellow fever certificate, and the UK's overstay rule.
  - Removed a UK source link that no longer exists.
- Commit `770f181` (place and province warnings):
  - All 8 place warnings and 7 province warnings now add: "The UK government also warns of landmines and other unexploded ordnance in the border area, so stay on main roads and paths."
  - The place warnings now use the measured distances in the table below.

## How far the places with a warning are from the border

Straight-line distance to the Thai **land** border, measured on the Natural Earth outline in `site/data/geo.js`. The outline is accurate to about 1 km, so a place at "20 km" is on the edge of the zone.

| Place | Province | Distance | Has a warning |
|---|---|---|---|
| Pol Pot's cremation site (`pol-pot-cremation-site`) | Oddar Meanchey | 2 km | yes |
| Preah Vihear Temple (`preah-vihear`) | Preah Vihear | 2 km | yes |
| Koh Kong town (`koh-kong-town`) | Koh Kong | 8 km | yes |
| Peam Krasop (`peam-krasop`) | Koh Kong | 11 km | yes |
| Pailin (`pailin`) | Pailin | 13 km | yes |
| Anlong Veng (`anlong-veng`) | Oddar Meanchey | 13 km | yes |
| Samraong (`samraong`) | Oddar Meanchey | 17 km | yes |
| Banteay Chhmar (`banteay-chhmar`) | Banteay Meanchey | 20 km | yes (on the edge) |
| Tatai (`tatai`) | Koh Kong | 24 km | no, outside the zone |
| Koh Kong Krao island (`koh-kong-krao`) | Koh Kong | 36 km | no |
| Serei Saophoan (`serei-saophoan`) | Banteay Meanchey | 36 km | no |
| Tbeng Meanchey (`tbeng-meanchey`) | Preah Vihear | 46 km | no |
| Ang Trapeang Thmor (`ang-trapeang-thmor`) | Banteay Meanchey | 50 km | no |

Before 19 December 2026, `thai_border_km()` in `tools/build_trails.py` also counted the Koh Kong estuary coastline north of 11.6° N as "Thai border". Near Koh Kong it therefore reported shorter distances than these, for example 1.5 km for Koh Kong town and 11.5 km for Tatai. That erred on the safe side: it could refuse a trail that was really outside the zone, never the other way round. The Off-road chat fixed it the same day: the zone now ends where the land border meets the sea at Cham Yeam.

## How to check it again

1. Open https://www.gov.uk/foreign-travel-advice/cambodia/warnings-and-insurance in a normal browser and read "Areas where FCDO advises against travel".
2. Or sign up for email alerts on that page ("Get travel advice updates").
3. In a normal browser, also check the pages the site quotes for "50 km", because Claude's machine cannot open them:
   - Australia: https://www.smartraveller.gov.au/destinations/asia/cambodia
   - US: https://travel.state.gov/en/international-travel/travel-advisories/cambodia.html
   - Canada: https://travel.gc.ca/destinations/cambodia (it may change to 20 km, as Canada's Thailand page did)
4. If a distance changes, update all of these together:
   - `BORDER_BLOCK_KM` in `tools/build_trails.py` and the safety block in `site/offroad.html` (Off-road chat)
   - the `advisory` texts in `data/places.json` and `data/provinces.json`, then run `python3 tools/build_data.py` and `python3 tools/build_pages.py` (Data and Pages chats)
   - `tools/templates/guides/safety.html` and `tools/templates/guides/road-trip-checklist.html` (Pages chat)
   - this note and `HANDOVER.md` (main chat)
