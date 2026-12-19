# Design rules

Clean, calm and practical: a tool travellers trust. One strong photo or map per screen, generous white space, one accent colour.

## Brand

| Token | Value | Use |
|---|---|---|
| River teal | `#0e4a55` | Header, footer bands, selected chips, links in dark areas |
| Saffron | `#e6a019` (text on it `#2a1a02`) | Main buttons, partner rings, one highlight per screen |
| Rice-paddy greens | `#e6ecc8`, `#dbe3b6` | Land on the drawn map, soft panels |
| Ink | `#16241f` | Text |
| Font | Kantumruy Pro 400, 500, 600 | Everything. It also has Khmer for later |

Category pin colours are in `data/categories.json`. Never reuse saffron as a category colour.

## Shared pieces (in `site/assets/css/site.css`)

| Class | What |
|---|---|
| `.btn` | Main action, saffron. One per view |
| `.btn-secondary` | Other actions |
| `.chips`, `.chip[aria-pressed]` | Filters and multi-select |
| `.card` with `img` and `.body` | Places, trails, businesses, trips |
| `.badge.gem`, `.new`, `.season`, `.partner`, `.unverified` | Labels. Partner and sponsored content always carries `.badge.partner` |
| `.badge.easy`, `.moderate`, `.hard`, `.expert` | Trail difficulty |
| `.field` with `label`, input, `.hint` | Forms. 16 px inputs so phones do not zoom |
| `.grid` | Responsive card grid |
| `.notice`, `.notice.warn` | Season, safety and estimate notes |
| `.estimate` | Small grey text after any estimated number ("about 3 h 20 min") |

Header and footer: copy them from `site/about.html`. The header nav is: Explore, Plan a trip, Off-road, Guides, For businesses, About. On a phone it wraps onto two rows.

## Layout patterns

- **Map pages:** list or panel on the left (380–420 px) and map on the right on desktop. On phones, full-screen map with a bottom sheet that snaps to peek, half and full.
- **Content pages:** a teal hero band with the title, then content up to 1240 px wide, with text columns under 72 characters.
- **Cards:** one photo at 3:2, a title, one line of facts and up to two badges.

## Writing

- Sentence case everywhere, plain words, active voice.
- Buttons say what happens: "Plan this trip", "Add to trip", "Open in Google Maps".
- Numbers that are estimates say so: "about 180 km, 3 h 40 min driving".
- Never invent facts, prices, reviews or ratings.

## Quality floor

- Works from 360 px wide up, with no sideways scrolling.
- Visible keyboard focus.
- Contrast at least 4.5:1 for text.
- 44 px touch targets.
- Reduced motion respected.
- Images lazy-loaded with width and height set.
- No errors in the console.
