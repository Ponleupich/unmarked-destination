# Workstreams

The project is built by six Claude Code chats working side by side, all under the tag `unmarked-destination`. Each one runs on Opus 5.5 with high effort, as the owner asked. Each chat has one brief here, owns its own files, and pushes small commits to `main`.

| Chat | Brief | In one line |
|---|---|---|
| Unmarked Destination: Explore map 2.0 | [explore.md](explore.md) | The home page map: filters, search, place panel, services layer, phone layout |
| Unmarked Destination: Trip planner | [planner.md](planner.md) | Day-by-day trips for bus, car, motorbike, off-road or bicycle, with rest and photo stops |
| Unmarked Destination: Off-road and trails | [offroad.md](offroad.md) | Trail directory, GPX tools, trail pages and safety, using real tracks only |
| Unmarked Destination: Places and services data | [data.md](data.md) | From 50 to 100+ checked places, all 25 provinces, season and access details, photo sources |
| Unmarked Destination: Pages and SEO | [pages.md](pages.md) | A page for every place and province, travel guides, season calendar, sitemap |
| Unmarked Destination: Partners and money | [partners.md](partners.md) | For businesses page, application form, partner pages, affiliate links |

**How they stay out of each other's way:**
- **Owned files:** each brief lists the files that chat owns (also in `docs/PLAN.md`, section 11).
- **Shared rules:** the contracts in `AGENTS.md` (storage keys, link formats, data shapes) are the agreement between chats. If one needs to change, the chat that needs it writes a note in the other brief's Status section and in its own.
- **Push carefully:** `git pull --rebase` before every push.
- **Status:** every chat updates the Status section of its own brief when it finishes a step, so the owner, and any new AI, can see where things stand.

**For the owner:**
- Open a chat to see its progress, or read the Status sections here on GitHub.
- Only the main planning chat republishes the Claude artifact preview.
