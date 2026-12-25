import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}`;
const PASSWORD = "local-test-password-not-for-prod";
const ORIGIN = "https://banditkmc23-ai.github.io";

let child;

async function waitForHealth(ms = 30000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetch(BASE + "/health");
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("wrangler dev did not become ready");
}

async function req(path, opt = {}) {
  const headers = Object.assign({ Origin: ORIGIN }, opt.headers || {});
  const r = await fetch(BASE + path, { ...opt, headers });
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { r, json, text };
}

describe("worker integration", { timeout: 60000 }, () => {
  before(async () => {
    mkdirSync(join(root, ".wrangler"), { recursive: true });
    writeFileSync(join(root, ".dev.vars"), `ADMIN_PASSWORD=${PASSWORD}\n`);
    execFileSync("npx", ["wrangler", "d1", "execute", "movecondo-stats-db", "--local", "--file=./schema.sql", "--yes"], {
      cwd: root,
      stdio: "pipe",
    });
    child = spawn("npx", ["wrangler", "dev", "--local", "--ip", "127.0.0.1", "--port", String(PORT)], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ADMIN_PASSWORD: PASSWORD },
      detached: true,
    });
    child.stdout.on("data", () => {});
    child.stderr.on("data", () => {});
    await waitForHealth();
  });

  after(() => {
    if (!child || !child.pid) return;
    try { process.kill(-child.pid, "SIGTERM"); } catch { try { child.kill("SIGTERM"); } catch {} }
  });

  it("records a visit and event, then returns dashboard shapes after login", async () => {
    const visit = await req("/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: "/movecondo/rooms/mc-001/",
        lang: "th",
        referrer_host: "google.com",
        device: "mobile",
        visitor_hash: "abcd1234efgh",
        session_id: "sess0001",
        pv_id: "page0001",
      }),
    });
    assert.equal(visit.r.status, 201);
    assert.equal(visit.r.headers.get("Access-Control-Allow-Origin"), ORIGIN);

    const engage = await req("/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "engage",
        path: "/movecondo/rooms/mc-001/",
        visitor_hash: "abcd1234efgh",
        session_id: "sess0001",
        pv_id: "page0001",
        props: { ms: 12000 },
      }),
    });
    assert.equal(engage.r.status, 201);

    const search = await req("/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "search",
        path: "/movecondo/",
        visitor_hash: "abcd1234efgh",
        session_id: "sess0001",
        pv_id: "page0001",
        props: { q: "asok", n: 3, via: "submit" },
      }),
    });
    assert.equal(search.r.status, 201);

    const denied = await req("/admin/stats/summary?days=7");
    assert.equal(denied.r.status, 401);

    const badLogin = await req("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "wrong-password" }),
    });
    assert.equal(badLogin.r.status, 401);

    const login = await req("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: PASSWORD }),
    });
    assert.equal(login.r.status, 200);
    assert.ok(login.json.token);

    const auth = { Authorization: "Bearer " + login.json.token };
    const summary = await req("/admin/stats/summary?days=7", { headers: auth });
    assert.equal(summary.r.status, 200);
    assert.equal(typeof summary.json.today_visitors, "number");
    assert.ok(Array.isArray(summary.json.daily));
    assert.ok(Array.isArray(summary.json.top_pages));
    assert.ok(summary.json.devices);
    assert.ok(summary.json.langs);

    const insights = await req("/admin/stats/insights?days=7", { headers: auth });
    assert.equal(insights.r.status, 200);
    assert.equal(typeof insights.json.sessions, "number");
    assert.ok(insights.json.session_buckets);
    assert.ok(Array.isArray(insights.json.room_views));
    assert.ok(Array.isArray(insights.json.search_terms));
    assert.equal(typeof insights.json.map_open_total, "number");
  });

  it("accepts a partner application, lists it for admin, and updates status", async () => {
    const created = await req("/partner_applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        business_name: "Cafe Test",
        business_type: "restaurant",
        contact_name: "Nok",
        phone: "0891112233",
        email: "cafe@example.com",
        interests: ["ads"],
        areas: ["Asok"],
        consent: true,
        lang: "th",
      }),
    });
    assert.equal(created.r.status, 201);

    const login = await req("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: PASSWORD }),
    });
    const auth = { Authorization: "Bearer " + login.json.token, "Content-Type": "application/json" };
    const list = await req("/admin/partner_applications", { headers: auth });
    assert.equal(list.r.status, 200);
    assert.ok(list.json.length >= 1);
    const row = list.json.find((x) => x.email === "cafe@example.com");
    assert.ok(row);
    assert.deepEqual(row.interests, ["ads"]);
    assert.equal(row.status, "new");

    const patched = await req("/admin/partner_applications/" + row.id, {
      method: "PATCH",
      headers: auth,
      body: JSON.stringify({ status: "contacted" }),
    });
    assert.equal(patched.r.status, 200);

    const news = await req("/admin/partner_applications?status=new&fields=id,status", { headers: auth });
    assert.equal(news.r.status, 200);
    assert.ok(news.json.every((x) => x.status === "new"));
  });

  it("rejects CORS from an unknown origin on preflight by omitting ACAO", async () => {
    const r = await fetch(BASE + "/visits", {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" },
    });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  });

  it("allows localhost CORS for testing", async () => {
    const r = await fetch(BASE + "/health", { headers: { Origin: "http://localhost:8080" } });
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), "http://localhost:8080");
  });

  it("imports historical rows through the authenticated import endpoint", async () => {
    const login = await req("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: PASSWORD }),
    });
    const imported = await req("/admin/import", {
      method: "POST",
      headers: { Authorization: "Bearer " + login.json.token, "Content-Type": "application/json" },
      body: JSON.stringify({
        visits: [{ day: "2026-12-20", path: "/movecondo/", lang: "en", device: "desktop", visitor_hash: "hist1234abcd", source: "js" }],
        events: [{ day: "2026-12-20", name: "line_click", path: "/movecondo/", visitor_hash: "hist1234abcd", props: { place: "home" } }],
      }),
    });
    assert.equal(imported.r.status, 200);
    assert.equal(imported.json.inserted.visits, 1);
    assert.equal(imported.json.inserted.events, 1);
  });
});
