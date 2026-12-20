# Unmarked Destination: notes for Claude

The shared rules for every AI and developer are in AGENTS.md, included here:

@AGENTS.md

## Working with the owner

- The owner is not a developer and works on a Mac. Explain simply and step by step, and say exactly what to click when they have to do something themselves.
- The owner asked for every workstream chat to run on Opus 5.5 with high effort.

## Connections

- **Git and GitHub:** this folder is a clone of `Ponleupich/unmarked-destination` (public for now; see SECURITY.md). Commit to `main`, run `git pull --rebase`, then push after each finished change.
- **Google Maps:** a browser key in `site/assets/js/config.js`. It must have a website (HTTP referrer) restriction in Google Cloud. On 20 December 2026 it had none yet: it worked from an unrelated website (HANDOVER.md, section 7). Never put a server or secret key in this repo.
- **Claude artifact:** "Unmarked Destination" on claude.ai (slug `be27e2cf-f205-47c9-934b-6eb3b9036cc1`, private to the owner).
  - Only the main planning chat republishes it, never a workstream chat.
  - After pushing, publish every file in `site/` except `_headers`, with the same paths (publish_files, mode replace).
  - Google Maps cannot load inside the artifact: claude.ai previews block Google's map servers, so the drawn map always shows there. This is expected. Google Maps works on the live site and under `tools/serve.py`.
- **Workstream chats:** Claude Code sessions tagged `unmarked-destination`, one for each brief in `docs/workstreams/`. Each one keeps the Status section of its own brief up to date.
- **Local preview:** `.claude/launch.json` runs `tools/serve.py` on port 8001.

## Hosting

- Cloudflare Pages connected to this repo, with these settings:
  - framework preset: None
  - build command: `exit 0` (nothing to build; Cloudflare recommends it so `functions/` is deployed too)
  - build output directory: `site`

  Every push to `main` goes live.
- The domain `unmarkeddestination.com` and Email Routing are also planned on Cloudflare.
- These all assume the domain `unmarkeddestination.com`. Update them all if the domain changes:
  - `site/sitemap.xml`
  - `site/robots.txt`
  - the canonical links
  - `site/.well-known/security.txt`
  - the email `hello@unmarkeddestination.com`
