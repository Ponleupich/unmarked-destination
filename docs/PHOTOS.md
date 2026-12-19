# Photos for places

Kept by the Data chat. Last updated 19 December 2026.

The goal is 1–3 good photos for each of the 50 most important places. Every photo must have a licence that allows use on this site, and a credit under it (rules in `docs/DATA.md`, section "Photos").

## Status

- **19 December 2026:** no photos yet. Claude's cloud machine cannot open Wikimedia Commons, and the web-search budget for this session ran out before the photo search started. The table below is ready to fill in, either by the owner (steps below) or by a later Data session started on the "unmarked-destination" cloud environment, which can open Commons.

## Which licences are allowed

| Allowed | Not allowed |
|---|---|
| CC0, public domain | Anything "NC" (non-commercial): the site will earn money |
| CC BY 2.0, 3.0, 4.0 | Anything "ND" (no derivatives): we resize and crop |
| CC BY-SA 2.0, 3.0, 4.0 | GFDL only, "all rights reserved", unknown |
| The owner's own photos (`own`) | Photos from Google Maps, Facebook, TripAdvisor or other guides |
| A business's written permission (`partner`) | |

## How to add a photo (owner, about 5 minutes each)

1. Click "search Commons" for a place in the table below. Pick a sharp, well-lit landscape photo (wider than tall).
2. Open the photo's page. Under **Licensing**, check that the licence is in the "Allowed" column above. Write down:
   - the page address (it starts with `https://commons.wikimedia.org/wiki/File:`)
   - the author's name, exactly as shown
   - the exact licence, for example "CC BY-SA 4.0"
3. Click **Download**, then choose a size of about 2,000 pixels wide.
4. Open https://squoosh.app in your browser and drag the photo in. On the right:
   - choose **WebP**
   - set **Resize** to width 1600
   - lower the quality until the size shown at the bottom is under 300 KB (quality 70–75 usually works)
   - click the download button.
5. Rename the file `1.webp` (then `2.webp`, `3.webp`) and put it in the folder `site/assets/img/places/<id>/`, using the place's id from the table, for example `site/assets/img/places/angkor-wat/1.webp`. Create the folder if it does not exist.
6. Paste the details from step 2 into the table, or send them to the Data chat. The Data chat adds them to `photos` in `data/places.json` and runs the checks.

Never link to the photo on Commons from the site ("hotlinking"): always use the downloaded copy.

## Candidate table (50 most important places)

Popular places first, then the best-known hidden gems. Fill in the last column: file page, author, licence, and a short description of what it shows.

| # | Id | Place | Find photos | Chosen file, author, licence |
|---|---|---|---|---|
| 1 | `angkor-wat` | Angkor Wat | [search Commons](https://commons.wikimedia.org/w/index.php?search=Angkor+Wat+Cambodia&title=Special:MediaSearch&type=image) | |
| 2 | `bayon` | Bayon, Angkor Thom | [search Commons](https://commons.wikimedia.org/w/index.php?search=Bayon+Cambodia&title=Special:MediaSearch&type=image) | |
| 3 | `ta-prohm` | Ta Prohm | [search Commons](https://commons.wikimedia.org/w/index.php?search=Ta+Prohm+Cambodia&title=Special:MediaSearch&type=image) | |
| 4 | `banteay-srei` | Banteay Srei | [search Commons](https://commons.wikimedia.org/w/index.php?search=Banteay+Srei+Cambodia&title=Special:MediaSearch&type=image) | |
| 5 | `choeung-ek` | Choeung Ek Genocidal Center | [search Commons](https://commons.wikimedia.org/w/index.php?search=Choeung+Ek+Genocidal+Center+Cambodia&title=Special:MediaSearch&type=image) | |
| 6 | `kampong-phluk` | Kampong Phluk | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kampong+Phluk+Cambodia&title=Special:MediaSearch&type=image) | |
| 7 | `phnom-kulen` | Phnom Kulen | [search Commons](https://commons.wikimedia.org/w/index.php?search=Phnom+Kulen+Cambodia&title=Special:MediaSearch&type=image) | |
| 8 | `kratie-dolphins` | Irrawaddy dolphins, Kampi | [search Commons](https://commons.wikimedia.org/w/index.php?search=Irrawaddy+dolphins+Cambodia&title=Special:MediaSearch&type=image) | |
| 9 | `bokor` | Bokor National Park | [search Commons](https://commons.wikimedia.org/w/index.php?search=Bokor+National+Park+Cambodia&title=Special:MediaSearch&type=image) | |
| 10 | `koh-rong` | Koh Rong | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Rong+Cambodia&title=Special:MediaSearch&type=image) | |
| 11 | `koh-rong-sanloem` | Koh Rong Sanloem | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Rong+Sanloem+Cambodia&title=Special:MediaSearch&type=image) | |
| 12 | `otres` | Otres Beach | [search Commons](https://commons.wikimedia.org/w/index.php?search=Otres+Beach+Cambodia&title=Special:MediaSearch&type=image) | |
| 13 | `kep-beach` | Kep | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kep+Cambodia&title=Special:MediaSearch&type=image) | |
| 14 | `koh-tonsay` | Koh Tonsay (Rabbit Island) | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Tonsay+Cambodia&title=Special:MediaSearch&type=image) | |
| 15 | `phnom-penh` | Phnom Penh | [search Commons](https://commons.wikimedia.org/w/index.php?search=Phnom+Penh+Cambodia&title=Special:MediaSearch&type=image) | |
| 16 | `siem-reap` | Siem Reap | [search Commons](https://commons.wikimedia.org/w/index.php?search=Siem+Reap+Cambodia&title=Special:MediaSearch&type=image) | |
| 17 | `battambang` | Battambang | [search Commons](https://commons.wikimedia.org/w/index.php?search=Battambang+Cambodia&title=Special:MediaSearch&type=image) | |
| 18 | `kampot` | Kampot | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kampot+Cambodia&title=Special:MediaSearch&type=image) | |
| 19 | `central-market` | Central Market (Phsar Thmei) | [search Commons](https://commons.wikimedia.org/w/index.php?search=Central+Market+Cambodia&title=Special:MediaSearch&type=image) | |
| 20 | `russian-market` | Russian Market (Phsar Toul Tom Poung) | [search Commons](https://commons.wikimedia.org/w/index.php?search=Russian+Market+Cambodia&title=Special:MediaSearch&type=image) | |
| 21 | `kep-crab` | Kep Crab Market | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kep+Crab+Market+Cambodia&title=Special:MediaSearch&type=image) | |
| 22 | `kampot-pepper` | Kampot pepper farms | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kampot+pepper+farms+Cambodia&title=Special:MediaSearch&type=image) | |
| 23 | `siem-reap-old-market` | Phsar Chas, Siem Reap | [search Commons](https://commons.wikimedia.org/w/index.php?search=Phsar+Chas+Cambodia&title=Special:MediaSearch&type=image) | |
| 24 | `sihanoukville` | Sihanoukville | [search Commons](https://commons.wikimedia.org/w/index.php?search=Sihanoukville+Cambodia&title=Special:MediaSearch&type=image) | |
| 25 | `ochheuteal-beach` | Ochheuteal Beach | [search Commons](https://commons.wikimedia.org/w/index.php?search=Ochheuteal+Beach+Cambodia&title=Special:MediaSearch&type=image) | |
| 26 | `saracen-bay` | Saracen Bay, Koh Rong Sanloem | [search Commons](https://commons.wikimedia.org/w/index.php?search=Saracen+Bay+Cambodia&title=Special:MediaSearch&type=image) | |
| 27 | `preah-khan-angkor` | Preah Khan, Angkor | [search Commons](https://commons.wikimedia.org/w/index.php?search=Preah+Khan+Cambodia&title=Special:MediaSearch&type=image) | |
| 28 | `beng-mealea` | Beng Mealea | [search Commons](https://commons.wikimedia.org/w/index.php?search=Beng+Mealea+Cambodia&title=Special:MediaSearch&type=image) | |
| 29 | `koh-ker` | Koh Ker | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Ker+Cambodia&title=Special:MediaSearch&type=image) | |
| 30 | `sambor-prei-kuk` | Sambor Prei Kuk | [search Commons](https://commons.wikimedia.org/w/index.php?search=Sambor+Prei+Kuk+Cambodia&title=Special:MediaSearch&type=image) | |
| 31 | `banteay-chhmar` | Banteay Chhmar | [search Commons](https://commons.wikimedia.org/w/index.php?search=Banteay+Chhmar+Cambodia&title=Special:MediaSearch&type=image) | |
| 32 | `preah-khan-kompong-svay` | Preah Khan of Kompong Svay | [search Commons](https://commons.wikimedia.org/w/index.php?search=Preah+Khan+of+Kompong+Svay+Cambodia&title=Special:MediaSearch&type=image) | |
| 33 | `wat-banan` | Wat Banan | [search Commons](https://commons.wikimedia.org/w/index.php?search=Wat+Banan+Cambodia&title=Special:MediaSearch&type=image) | |
| 34 | `phnom-chisor` | Phnom Chisor | [search Commons](https://commons.wikimedia.org/w/index.php?search=Phnom+Chisor+Cambodia&title=Special:MediaSearch&type=image) | |
| 35 | `phnom-da` | Phnom Da | [search Commons](https://commons.wikimedia.org/w/index.php?search=Phnom+Da+Cambodia&title=Special:MediaSearch&type=image) | |
| 36 | `oudong` | Oudong | [search Commons](https://commons.wikimedia.org/w/index.php?search=Oudong+Cambodia&title=Special:MediaSearch&type=image) | |
| 37 | `prek-toal` | Prek Toal Bird Sanctuary | [search Commons](https://commons.wikimedia.org/w/index.php?search=Prek+Toal+Bird+Sanctuary+Cambodia&title=Special:MediaSearch&type=image) | |
| 38 | `mekong-trail` | Mekong Discovery Trail | [search Commons](https://commons.wikimedia.org/w/index.php?search=Mekong+Discovery+Trail+Cambodia&title=Special:MediaSearch&type=image) | |
| 39 | `chi-phat` | Chi Phat, Cardamom Mountains | [search Commons](https://commons.wikimedia.org/w/index.php?search=Chi+Phat+Cambodia&title=Special:MediaSearch&type=image) | |
| 40 | `tatai` | Tatai River | [search Commons](https://commons.wikimedia.org/w/index.php?search=Tatai+River+Cambodia&title=Special:MediaSearch&type=image) | |
| 41 | `peam-krasop` | Peam Krasop mangroves | [search Commons](https://commons.wikimedia.org/w/index.php?search=Peam+Krasop+mangroves+Cambodia&title=Special:MediaSearch&type=image) | |
| 42 | `kirirom` | Kirirom National Park | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kirirom+National+Park+Cambodia&title=Special:MediaSearch&type=image) | |
| 43 | `ream` | Ream National Park | [search Commons](https://commons.wikimedia.org/w/index.php?search=Ream+National+Park+Cambodia&title=Special:MediaSearch&type=image) | |
| 44 | `bou-sra` | Bou Sra Waterfall | [search Commons](https://commons.wikimedia.org/w/index.php?search=Bou+Sra+Waterfall+Cambodia&title=Special:MediaSearch&type=image) | |
| 45 | `yeak-laom` | Yeak Laom crater lake | [search Commons](https://commons.wikimedia.org/w/index.php?search=Yeak+Laom+crater+lake+Cambodia&title=Special:MediaSearch&type=image) | |
| 46 | `koh-ta-kiev` | Koh Ta Kiev | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Ta+Kiev+Cambodia&title=Special:MediaSearch&type=image) | |
| 47 | `koh-kong-krao` | Koh Kong Krao | [search Commons](https://commons.wikimedia.org/w/index.php?search=Koh+Kong+Krao+Cambodia&title=Special:MediaSearch&type=image) | |
| 48 | `kampong-cham` | Kampong Cham | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kampong+Cham+Cambodia&title=Special:MediaSearch&type=image) | |
| 49 | `kampong-chhnang` | Kampong Chhnang pottery villages | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kampong+Chhnang+pottery+villages+Cambodia&title=Special:MediaSearch&type=image) | |
| 50 | `kratie` | Kratie | [search Commons](https://commons.wikimedia.org/w/index.php?search=Kratie+Cambodia&title=Special:MediaSearch&type=image) | |
