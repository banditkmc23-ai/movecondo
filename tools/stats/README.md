# MoveCondo visitor stats

Counts **people** today; ready to count **AI assistants and bots** once the site has its own domain.

| Piece | Where | Status |
|---|---|---|
| Tracker (people) | `assets/stats.js`, loaded on every public page | live |
| Database | Supabase project `movecondo-stats` (ref `cypxbfueevkaytqqeynd`, Singapore `ap-southeast-1`, Free plan) | live |
| Owner dashboard | `/movecondo/admin/` (noindex, not linked, not in sitemap/llms files) | live |
| Edge counter (AI/bots) | `tools/stats/cloudflare-worker.js` | **not deployed** – needs custom domain on Cloudflare |

## What is tracked (v2–v3)
* `visits`: one row per page view (path, TH/EN, referrer host, mobile/desktop, daily visitor id,
  30-minute session id, page-view id).
* `events` (insert-only, strict per-event checks):
  * `engage` {ms}: visible + active time on a page (stops counting 2 min after the last scroll/tap/key),
    sent when the page is hidden/closed or the in-page route changes.
  * `search` {q, n, via}: hero search words, cleaned in the browser and checked again in the database
    (lowercase, <= 60 chars, no digit runs of 6+, nothing containing @), number of rooms found.
  * `match` {areas, type, size, walk, contract, bmin, bmax, must}: จับคู่ห้อง choices (site-defined values only).
  * `line_click` {room, place}: LINE button clicks.
  * `photo_swipe` {room, n}: user swipes/clicks in a room's photo carousel (auto-advance not counted).
  * `map_open` {place, n}: full-screen or page map opened (`home`, `search`, `station`, `project`, `room`); `n` is the pin count when known.
  * `map_pin` {slug, n, place}: a condo project pin was tapped (project URL slug only, never a unit).
  * `map_card` {room, place}: a room card in the map carousel was tapped.
  * `map_tile` {room}: the small map icon on a listing card was tapped.
  The site has no favorites / heart control, so there is no favorite event.
* Dashboard RPCs (admin allowlist only): `stats_summary(days)`, `stats_insights(days)`.
  Room names, areas and prices are joined in the dashboard from `rooms.json`.

## Privacy (PDPA)
The tracker sends only: page path, TH/EN, the referring site's hostname (first page only), mobile/desktop,
random ids (daily visitor id `mc-vid`, 30-minute session id `mc-sid`, per-page id) and the events listed above. No cookies, no IP, no names, no fingerprinting.
It skips `navigator.webdriver`, bot-like user agents, and any browser where the dashboard set `mc-nostats=1`.

## Security model
* `public.visits` has RLS. `anon` may only INSERT selected columns, and only rows with
  `visitor_kind='human'`, `source='js'`, `agent_name is null`. `anon` cannot SELECT/UPDATE/DELETE.
* `private.stats_admins` has RLS enabled and no policies. `anon` / `authenticated` have no
  grants on the table. Access is only through `private.is_stats_admin()` (`SECURITY DEFINER`,
  owner `postgres`) used by the dashboard RPCs.
* Reading is limited to signed-in users whose email is in `private.stats_admins`
  (checked by `private.is_stats_admin()`); the dashboard calls RPC `public.stats_summary(days)`
  and `public.stats_insights(days)` which return aggregates only.
* Only the publishable key is in the repo. The service-role key is never committed.

## Add the owner (one line, Supabase SQL editor or MCP `execute_sql`)
```sql
insert into private.stats_admins(email) values ('owner@example.com');
```
Then give the owner a login: either create the user in Supabase dashboard → Authentication → Users →
"Add user" (email + password, auto-confirm), or let us create it. Remove access:
`delete from private.stats_admins where email = '...';`

## Turning on AI / bot counting later
1. Move the site to a custom domain whose DNS is on Cloudflare (proxied, orange cloud).
2. `cp wrangler.toml.example wrangler.toml`, set the route to the real domain.
3. `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY` (from Supabase → Project Settings → API keys).
4. `npx wrangler deploy`.
5. Update `SITE` in `admin/index.html` and the paths if the site no longer lives under `/movecondo/`.

The worker logs only non-human user agents (GPTBot, ChatGPT-User, OAI-SearchBot, PerplexityBot,
ClaudeBot, Google-Extended, Googlebot, Bingbot, …) as `source='edge'`, so people are never double-counted.
The dashboard's "AI ที่เข้าเว็บ" card switches on automatically when the first edge row appears.

## Free-plan limits (Supabase)
500 MB database (≈ several million visit rows), 5 GB uncached egress / month, 50,000 auth users.
Free projects pause after ~7 days with too little database activity; normal site traffic keeps it awake.
A paused project can be resumed from the Supabase dashboard within 90 days (data kept).

Schema: `tools/stats/schema.sql` (v1), `tools/stats/schema-v2-events.sql` (v2), and `tools/stats/schema-v3-map-events.sql` (v3: admin RLS + map events).
