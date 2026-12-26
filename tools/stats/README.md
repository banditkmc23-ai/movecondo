# MoveCondo visitor stats

Counts **people** today. The live backend is a Cloudflare Worker + D1 database, not Supabase.

| Piece | Where | Status |
|---|---|---|
| Tracker (people) | `assets/stats.js`, loaded on every public page | uses Worker |
| Backend URL | `assets/backend-config.js` (single config) | `https://movecondo-stats.max-agent-kmc.workers.dev` |
| Database | Cloudflare D1 `movecondo-stats-db` | create + deploy with the Worker |
| Worker | `tools/stats/movecondo-stats-worker/` | deploy-ready |
| Owner dashboard | `/movecondo/admin/` (noindex, not linked, not in sitemap/llms files) | password login against the Worker |
| Partner form | `/partner/` → `assets/partner.js` | posts to the Worker |
| Edge counter (AI/bots) | `tools/stats/cloudflare-worker.js` | **not deployed** – needs custom domain on Cloudflare |

The previous Supabase project `movecondo-stats` (`cypxbfueevkaytqqeynd`) is paused. Historical rows can be imported later with `tools/stats/movecondo-stats-worker/scripts/import-json.mjs` if that project is restored.

## What is tracked (v2–v3)
* `visits`: one row per page view (path, TH/EN, referrer host, mobile/desktop, daily visitor id,
  30-minute session id, page-view id).
* `events` (insert-only, strict per-event checks):
  * `engage` {ms}: visible + active time on a page (stops counting 2 min after the last scroll/tap/key),
    sent when the page is hidden/closed or the in-page route changes.
  * `search` {q, n, via}: hero search words, cleaned in the browser and checked again in the Worker
    (lowercase, <= 60 chars, no digit runs of 6+, nothing containing @), number of rooms found.
  * `match` {areas, type, size, walk, contract, bmin, bmax, must}: จับคู่ห้อง choices (site-defined values only).
  * `line_click` {room, place}: LINE button clicks.
  * `photo_swipe` {room, n}: user swipes/clicks in a room's photo carousel (auto-advance not counted).
  * `map_open` {place, n}: full-screen or page map opened (`home`, `search`, `station`, `project`, `room`); `n` is the pin count when known.
  * `map_pin` {slug, n, place}: a condo project pin was tapped (project URL slug only, never a unit).
  * `map_card` {room, place}: a room card in the map carousel was tapped.
  * `map_tile` {room}: the small map icon on a listing card was tapped.
  The site has no favorites / heart control, so there is no favorite event.
* Dashboard endpoints (admin bearer token only): `GET /admin/stats/summary?days=`, `GET /admin/stats/insights?days=`.
  Room names, areas and prices are joined in the dashboard from `rooms.json`.

## Privacy (PDPA)
The tracker sends only: page path, TH/EN, the referring site's hostname (first page only), mobile/desktop,
random ids (daily visitor id `mc-vid`, 30-minute session id `mc-sid`, per-page id) and the events listed above. No cookies, no IP, no names, no fingerprinting.
It skips `navigator.webdriver`, bot-like user agents, and any browser where the dashboard set `mc-nostats=1`.

## Security model
* Public visitors may only `POST` visits, events, and partner applications.
* Admin reads/writes require `Authorization: Bearer <token>` issued by `POST /admin/login`.
* The admin password is the Worker secret `ADMIN_PASSWORD` (`npx wrangler secret put ADMIN_PASSWORD`). It is never committed.
* CORS allows `https://banditkmc23-ai.github.io` and localhost.

## Deploy
See `tools/stats/movecondo-stats-worker/README.md`.

## Turning on AI / bot counting later
The old edge counter still expects Supabase and a custom domain. After the site has its own domain on Cloudflare, rewrite `tools/stats/cloudflare-worker.js` to insert `source='edge'` rows into D1 instead of Supabase. People stay counted only by `assets/stats.js`.

## Old Supabase schema files
`schema.sql`, `schema-v2-events.sql`, and `schema-v3-map-events.sql` are the historical Postgres schema. The live D1 schema is `movecondo-stats-worker/schema.sql`.
