import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dbPath = join(mkdtempSync(join(tmpdir(), "mc-stats-")), "test.sqlite");

function sql(q) {
  return execFileSync("sqlite3", ["-json", dbPath, q], { encoding: "utf8" });
}

describe("D1 schema", () => {
  before(() => {
    execFileSync("sqlite3", [dbPath], { input: readFileSync(join(root, "schema.sql")) });
  });

  it("creates visits, events, and partner_applications with indexes", () => {
    const tables = JSON.parse(sql("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"));
    const names = tables.map((t) => t.name);
    assert.ok(names.includes("visits"));
    assert.ok(names.includes("events"));
    assert.ok(names.includes("partner_applications"));
    const indexes = JSON.parse(sql("SELECT name FROM sqlite_master WHERE type='index'")).map((t) => t.name);
    assert.ok(indexes.includes("visits_day_idx"));
    assert.ok(indexes.includes("events_day_name_idx"));
    assert.ok(indexes.includes("partner_status_idx"));
  });

  it("stores a visit, event, and partner row", () => {
    sql(`INSERT INTO visits (day, path, lang, device, visitor_hash, source, session_id, pv_id)
         VALUES ('2026-12-25', '/movecondo/', 'th', 'mobile', 'abcd1234efgh', 'js', 'abcd1234', 'abcd1234')`);
    sql(`INSERT INTO events (day, name, path, visitor_hash, session_id, pv_id, props, source)
         VALUES ('2026-12-25', 'engage', '/movecondo/', 'abcd1234efgh', 'abcd1234', 'abcd1234', '{"ms":1500}', 'js')`);
    sql(`INSERT INTO partner_applications
         (business_name, business_type, contact_name, phone, email, interests, consent, lang)
         VALUES ('Test Shop', 'shop', 'Somchai', '0812345678', 'shop@example.com', '["ads"]', 1, 'th')`);
    const visits = JSON.parse(sql("SELECT count(*) AS n FROM visits"));
    const events = JSON.parse(sql("SELECT count(*) AS n FROM events"));
    const partners = JSON.parse(sql("SELECT status, business_name FROM partner_applications"));
    assert.equal(visits[0].n, 1);
    assert.equal(events[0].n, 1);
    assert.equal(partners[0].status, "new");
    assert.equal(partners[0].business_name, "Test Shop");
  });

  it("rejects an unknown event name", () => {
    assert.throws(() => {
      sql(`INSERT INTO events (day, name, path, props, source)
           VALUES ('2026-12-25', 'not_a_real_event', '/movecondo/', '{}', 'js')`);
    });
  });
});
