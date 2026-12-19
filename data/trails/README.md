# Trail recordings (private)

Put a rider's original GPS recording here as `<trail-id>.gpx`, then run `python3 tools/build_trails.py`.

- These files are **never committed**: `.gitignore` in this folder keeps them out of git, because they hold ride times, device names and often the ride from someone's home.
- Keep a backup of the originals somewhere private (for example a folder in your own cloud drive), not in this repository.
- The public, cleaned copies are written to `site/data/trails/` and are committed.
- Never put a drawn, planned or guessed line here. The full process is in `docs/TRAILS-INTAKE.md`.
