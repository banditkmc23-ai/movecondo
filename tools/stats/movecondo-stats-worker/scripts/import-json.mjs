#!/usr/bin/env node
/**
 * Bulk-import historical rows after the Worker is deployed.
 *
 *   ADMIN_PASSWORD=... WORKER_URL=https://movecondo-stats.max-agent-kmc.workers.dev \
 *     node scripts/import-json.mjs ./export.json
 *
 * export.json shape:
 *   { "visits": [...], "events": [...], "partner_applications": [...] }
 *
 * If the paused Supabase project is restored later, export those tables to this
 * JSON shape (events.props / partner arrays can stay as objects) and run this script.
 * The password is read from the environment, never from argv.
 */
const fs = await import("node:fs");

const file = process.argv[2];
const worker = (process.env.WORKER_URL || "https://movecondo-stats.max-agent-kmc.workers.dev").replace(/\/$/, "");
const password = process.env.ADMIN_PASSWORD || "";
if (!file) {
  console.error("usage: ADMIN_PASSWORD=... node scripts/import-json.mjs export.json");
  process.exit(1);
}
if (!password) {
  console.error("set ADMIN_PASSWORD in the environment");
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(file, "utf8"));
const login = await fetch(worker + "/admin/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
if (!login.ok) {
  console.error("login failed", login.status);
  process.exit(1);
}
const { token } = await login.json();

function chunks(arr, size) {
  const out = [];
  for (let i = 0; i < (arr || []).length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const visits = payload.visits || [];
const events = payload.events || [];
const partners = payload.partner_applications || [];
const batches = Math.max(chunks(visits, 400).length, chunks(events, 400).length, chunks(partners, 400).length, 1);
let inserted = { visits: 0, events: 0, partner_applications: 0 };
for (let i = 0; i < batches; i++) {
  const body = {
    visits: chunks(visits, 400)[i] || [],
    events: chunks(events, 400)[i] || [],
    partner_applications: chunks(partners, 400)[i] || [],
  };
  if (!body.visits.length && !body.events.length && !body.partner_applications.length) continue;
  const res = await fetch(worker + "/admin/import", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("import failed", res.status, json);
    process.exit(1);
  }
  inserted.visits += json.inserted?.visits || 0;
  inserted.events += json.inserted?.events || 0;
  inserted.partner_applications += json.inserted?.partner_applications || 0;
}
console.log(JSON.stringify({ ok: true, inserted }, null, 2));
