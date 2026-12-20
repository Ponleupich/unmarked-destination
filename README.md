# Unmarked Destination

An English travel guide and trip planner for Cambodia, built around a Google map of famous sights and hidden gems.

- **Start here:** [HANDOVER.md](HANDOVER.md): status, accounts, how to run and publish, next steps.
- **Rules for AI assistants and developers:** [AGENTS.md](AGENTS.md)
- **Security and privacy:** [SECURITY.md](SECURITY.md)
- **Product plan:** [docs/PLAN.md](docs/PLAN.md). Also: [data guide](docs/DATA.md), [design rules](docs/DESIGN.md), [decision log](docs/DECISIONS.md), [workstream briefs](docs/workstreams/)

## Run it locally

```bash
python3 tools/serve.py
```

Then open http://localhost:8000. After changing anything in `data/`, run:

```bash
python3 tools/build_data.py
```

## How it is published

Plain static files with no build step on the server. Cloudflare Pages publishes the `site/` folder from the `main` branch (framework None, build command `exit 0`, which means nothing to build, output directory `site`).

## Credits

The backup map is drawn from [Natural Earth](https://www.naturalearthdata.com/) data (public domain). Maps © Google.
