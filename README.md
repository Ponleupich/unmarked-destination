# Unmarked Destination

An English travel guide to Cambodia for foreign visitors, built around an interactive map of famous sights and hidden gems.

## Files

- `index.html`: the website
- `places.js`: every place on the map (name, category, province, location, time needed, description) and which places count as popular
- `config.js`: Google Maps API key and Map ID
- `geo.js`: the drawn backup map, shown when Google Maps can't load (map data from Natural Earth)

## Hosting

Static files only, with no build step. Hosted on Cloudflare Pages from the `main` branch.
