# Unmarked Destination

An English travel guide to Cambodia for foreign visitors, built around an interactive map of famous sights and hidden gems.

## Files

- `index.html`: the website
- `data/places.js`: every place on the map (name, category, province, location, time needed, description) and which places count as popular
- `config.js`: Google Maps API key and Map ID
- `data/geo.js`: the drawn backup map, shown when Google Maps can't load (map data from Natural Earth)

## Hosting

Static files only, with no build step. Hosted on Cloudflare Pages from the `main` branch.

## Pages

- `index.html`: map and guide
- `about.html`, `contact.html`, `privacy.html`, `terms.html`: information pages, styled by `site.css`
- `404.html`: shown by Cloudflare Pages for missing pages
- `sitemap.xml`, `robots.txt`: for search engines. They use https://unmarkeddestination.com; change it if the domain is different.
