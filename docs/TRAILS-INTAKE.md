# Adding a trail: the intake process

How a real GPS recording becomes a trail on the site. Written for the owner, step by step. A trail takes about 30 to 45 minutes once you have the file and the rider's permission.

**The hard rule:** only publish a trail that someone actually rode with a GPS recorder. Never draw, plan or guess a line, and never "fix" a track by hand. Cambodia still has landmines and unexploded ordnance in some rural areas, so a wrong line could hurt someone.

## 1. Getting the GPX file

Riders and partner guides send their track to `hello@unmarkeddestination.com` (the off-road page links to the contact page). Ask them for:

1. **The original recording as a GPX file**, exported straight from the app or device:
   - **Strava:** open the activity on the website, click the three dots, then "Export GPX".
   - **Garmin Connect:** open the activity, click the gear icon, then "Export to GPX".
   - **Wikiloc, Gaia GPS, OsmAnd, Komoot and most others:** look for "Export" or "Download GPX" on the recorded activity.
   - Not a route they drew on a map, and not a file they edited. The tool refuses files without times on each point, because a drawn line has none.
2. **The trail details:** name, start and end places, vehicle used, surface (red dirt, sand, rock, mud, river crossings, single track), when they rode it, how hard it was, and anything riders should know (fuel, water, hazards, closed sections).
3. **Permission and credit,** in writing (an email reply is enough). Send them this text and ask them to reply "I agree":

   > I recorded this GPS track myself and I give Unmarked Destination permission to publish it, edited and simplified, on unmarkeddestination.com, and to offer it as a free GPX download, with credit to: **[the name, nickname or business they choose, or "no credit"]**. I understand that times and device details are removed, and that the track is cut so it starts and ends at the trailhead. I can ask for it to be removed at any time.

Keep the email in your own inbox. Never put the rider's email, phone or real name (unless they chose it as their credit) in the repository.

## 2. Checking it

Before you publish, the trail must be confirmed by **you or a trusted local guide** who knows it:

- [ ] The rider recorded it themselves, recently (within about two years).
- [ ] You or a guide have ridden it, or know it well and confirm the line matches the real track.
- [ ] It is not inside a closed area, a protected area that forbids vehicles, or private land without permission.
- [ ] Safety review (see section 5) is done.

Only after a confirmed check, set `"verified": true` in the record. Until then the page shows "Not yet verified".

## 3. Filling in the record

1. Save the GPX file as `data/trails/<id>.gpx`, where `<id>` is a short kebab-case name, for example `kirirom-red-dirt-loop`. The id can never change later, because links point to it.
   - This folder is **private**: git ignores these files, because they contain ride times, device names and often the ride from someone's home. Keep a backup of the original somewhere private (for example a folder in your own cloud drive).
2. Check the file first:

   ```bash
   python3 tools/build_trails.py --check data/trails/<id>.gpx
   ```

   It prints the distance, climbing and the first and last points, or says why it cannot be published.
3. Add one line to `data/trails.json` (one record per line). The fields are explained in `docs/DATA.md`. Example with made-up values (do not copy them into the file):

   ```json
   {"id": "example-trail", "name": "Example trail", "province": "Kampong Speu", "activity": "dirtbike", "difficulty": "moderate", "surface": ["red-dirt", "river-crossing"], "bestMonths": [11, 12, 1, 2, 3], "start": {"lat": 11.45, "lon": 104.30, "name": "Example village"}, "end": {"lat": 11.46, "lon": 104.37, "name": "Example waterfall"}, "waypoints": [{"lat": 11.455, "lon": 104.33, "name": "Fuel at the market", "type": "fuel"}], "vehicle": "250cc+ dirt bike, knobby tyres", "guideRecommended": true, "description": "One to three plain sentences.", "credit": "Recorded by Example Rider, used with permission", "verified": false, "sources": [], "addedOn": "2026-12-19", "updatedOn": "2026-12-19"}
   ```

   - **`start` and `end` must be the trailheads,** not the rider's hotel or home. The tool cuts the recording so it starts the first time it comes within 300 m of `start` and ends the last time it leaves `end`. This is what keeps where someone stayed off the site.
   - `waypoints` types: `fuel`, `water`, `rest`, `viewpoint`, `village`, `hazard`. Only add what the rider or guide confirmed.
   - `credit` is the exact wording the rider agreed to. Leave it out for "no credit".
   - You can leave `distanceKm`, `elevationGainM` and `track` out: the next step fills them in.

## 4. Building and publishing

```bash
python3 tools/build_trails.py --write-stats
python3 tools/build_data.py
python3 tools/serve.py
```

1. `build_trails.py --write-stats` checks the recording again, writes the clean public files to `site/data/trails/` (GeoJSON, GPX download and a small picture) and the page `site/offroad/<id>.html`, and fills in `distanceKm`, `elevationGainM` and `track` in `data/trails.json`.
2. `build_data.py` checks all the data and updates the copies the website reads.
3. Open http://localhost:8000/offroad and the trail page. Check the map, the numbers, the waypoints and the safety block. Open the browser console (Chrome on Mac: Cmd+Option+J): there should be no red errors.
4. Commit `data/trails.json`, `site/data/` and `site/offroad/` (the GPX in `data/trails/` stays out of git on its own), then `git pull --rebase` and push. Or ask Claude to do steps 1 to 4.

To remove a trail, delete its line from `data/trails.json` and run both tools again: its page and files are removed.

## 5. Safety review checklist

Go through this for every trail, and again when you update one:

- [ ] **Thai border:** no part of the track is within 20 km of the Thai border. The tool refuses these while the UK government advises against travel there. Do not work around it.
- [ ] **Other borders** (Laos, Vietnam): the tool refuses points outside Cambodia. If the trail runs close to a border, set `guideRecommended: true` and check your government's travel advice.
- [ ] **Landmines and unexploded ordnance:** the track stays on roads and paths in everyday local use. If a guide says a section crosses an area with mine risk, do not publish it.
- [ ] **Remote trails:** set `"guideRecommended": true` for remote, border-area or hard trails, and any trail without phone signal or fuel for a long stretch.
- [ ] **Season:** `bestMonths` lists only the months the trail is passable (usually the dry season). Write closures in the description, for example "The river crossing at km 12 is impassable from August to October".
- [ ] **Hazards:** dangerous river crossings, steep drops and broken bridges are added as `hazard` waypoints.
- [ ] **Privacy:** start and end are trailheads, not where someone stays. Look at the first and last points on the map.
- [ ] **Facts:** nothing in the description is guessed. Prices, phone numbers and opening times are left out unless the business published them.

Re-check every trail at least once a year, and the border rule whenever UK travel advice for Cambodia changes (`BORDER_BLOCK_KM` in `tools/build_trails.py` and the safety block in `site/offroad.html`).
