# MoveCondo MCP Server

Read-only MCP server (Streamable HTTP, stateless, no auth) for MoveCondo Bangkok condo rental and sale listings.

Reads the public feed `https://banditkmc23-ai.github.io/movecondo/api/listings.json` (cached 10 minutes in memory, with stale-fallback flag and freshness timestamps).

## Endpoints

- Production URL: `https://movecondo-mcp.vercel.app/mcp` (also served at `/`)
- Implementation: `api/mcp.mjs` and `lib-data.mjs`

## Tools

- `search_rooms` — Filter available rent and/or sale listings by area, station, project, budget, bedrooms, move-in date, sale type, or property type. Returns room page URLs (no internal room IDs) and freshness timestamps.
- `get_room` — Get full details for a single listing by page URL.
- `list_areas_and_projects` — List areas and condo projects with rent/sale counts.
- `how_to_contact` — Return the official LINE link (`https://line.me/R/ti/p/%40576yhgtz`) and standard rental terms.

## Privacy & Standing Rules

- Read-only; uses only the public `api/listings.json` feed.
- Excludes `mc-080` and `mc-372` in both search and direct lookup.
- Never returns owner names, phone numbers, personal LINE IDs, or unit numbers.
- Uses page URLs as identifiers and instructs AI assistants never to read internal path codes to customers.
- Never returns pets wording.

## Local Development & Test

```bash
cd tools/mcp-server
npm install
# Optional: point FEED_URL to a local HTTP server serving api/listings.json
FEED_URL=http://127.0.0.1:8788/api/listings.json node dev-server.mjs
# In another shell:
node client-test.mjs http://127.0.0.1:8787/mcp
```

## Deploying to Vercel

Vercel project: `movecondo-mcp` (team `banditkmc23-ai`). Deployment requires the owner's Vercel account approval.

```bash
cd tools/mcp-server
npx vercel link --project movecondo-mcp
# Preview deployment (not aliased to production):
npx vercel
# Production deployment (only after owner approval):
npx vercel --prod
```
