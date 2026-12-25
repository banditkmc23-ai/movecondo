# MoveCondo stats Worker + D1

Backend for visitor stats, partner applications, and the owner dashboard at `/movecondo/admin/`.
Replaces the paused Supabase project `movecondo-stats`.

Live Worker URL (after deploy): `https://movecondo-stats.max-agent-kmc.workers.dev`

The site reads that URL from **one place**: `assets/backend-config.js`.

## What it stores

| Table | Written by | Read by |
|---|---|---|
| `visits` | `assets/stats.js` | admin summary |
| `events` | `assets/stats.js` (`engage`, `search`, `match`, `line_click`, `photo_swipe`, `map_*`) | admin insights |
| `partner_applications` | `assets/partner.js` | admin Partner tab |

Public visitors can only insert. Dashboard reads and partner status updates require a bearer token from `POST /admin/login`.

Admin password is a Worker secret (`ADMIN_PASSWORD`). It is never stored in this repo.

## Deploy (first time)

From this folder:

```bash
cd tools/stats/movecondo-stats-worker
npm install
npx wrangler login   # skip if already logged in
npx wrangler d1 create movecondo-stats-db
```

Copy the printed `database_id` into `wrangler.toml` (`[[d1_databases]] database_id`). Do **not** reuse `max-agent-db`.

```bash
npx wrangler d1 execute movecondo-stats-db --remote --file=./schema.sql
npx wrangler secret put ADMIN_PASSWORD
npx wrangler deploy
```

`wrangler secret put` asks for the password on stdin. Use a long unique password. After deploy, open `/movecondo/admin/` and sign in with that password.

Check:

```bash
curl -sS https://movecondo-stats.max-agent-kmc.workers.dev/health
```

## Local development

```bash
cp .dev.vars.example .dev.vars   # then edit ADMIN_PASSWORD
npx wrangler d1 execute movecondo-stats-db --local --file=./schema.sql
npx wrangler dev
```

Point `assets/backend-config.js` at `http://127.0.0.1:8787` while testing locally. CORS allows `https://banditkmc23-ai.github.io` and localhost.

```bash
npm test
```

## Historical import (optional)

If the old Supabase project is restored later, export `visits`, `events`, and `partner_applications` to JSON:

```json
{ "visits": [], "events": [], "partner_applications": [] }
```

Then:

```bash
ADMIN_PASSWORD=... WORKER_URL=https://movecondo-stats.max-agent-kmc.workers.dev \
  node scripts/import-json.mjs ./export.json
```

The import endpoint is `POST /admin/import` and requires the admin bearer token.

## Endpoints

Public (CORS):

- `POST /visits`
- `POST /events`
- `POST /partner_applications`

Admin:

- `POST /admin/login` `{ "password": "..." }` → `{ token, exp }`
- `GET /admin/stats/summary?days=7`
- `GET /admin/stats/insights?days=7`
- `GET /admin/partner_applications`
- `PATCH /admin/partner_applications/:id` `{ "status": "contacted" }`
- `POST /admin/import`

Send `Authorization: Bearer <token>` on admin routes. The dashboard stores the token in `sessionStorage`.
