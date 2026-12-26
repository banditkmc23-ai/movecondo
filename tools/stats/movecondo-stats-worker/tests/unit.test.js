import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { issueToken, timingSafeEqualText, verifyToken } from "../src/auth.js";
import { validateEvent, validatePartner, validateVisit, bangkokDay } from "../src/validate.js";

describe("auth", () => {
  it("accepts the matching password with a constant-time compare", async () => {
    assert.equal(await timingSafeEqualText("secret-one", "secret-one"), true);
    assert.equal(await timingSafeEqualText("secret-one", "secret-two"), false);
  });

  it("issues a token that verifies and rejects a tampered token", async () => {
    const { token, exp } = await issueToken("pw-test", 1_700_000_000_000);
    assert.equal(await verifyToken("pw-test", token, 1_700_000_000_000), true);
    assert.equal(await verifyToken("other", token, 1_700_000_000_000), false);
    assert.equal(await verifyToken("pw-test", token + "x", 1_700_000_000_000), false);
    assert.equal(await verifyToken("pw-test", token, exp + 1), false);
  });
});

describe("validation", () => {
  it("accepts a visit payload from stats.js", () => {
    const r = validateVisit({
      path: "/movecondo/",
      lang: "th",
      referrer_host: "google.com",
      device: "mobile",
      visitor_hash: "abcd1234efgh",
      session_id: "abcd1234",
      pv_id: "abcd1234",
    });
    assert.equal(r.error, undefined);
    assert.equal(r.row.source, "js");
  });

  it("rejects visits with a bad path", () => {
    assert.equal(validateVisit({ path: "nope" }).error, "invalid path");
  });

  it("accepts engage/search/map events and rejects PII in props", () => {
    assert.equal(validateEvent({ name: "engage", path: "/movecondo/", props: { ms: 1200 } }).error, undefined);
    assert.equal(validateEvent({
      name: "search", path: "/movecondo/", visitor_hash: "abcd1234", session_id: "abcd1234", pv_id: "abcd1234",
      props: { q: "thonglor", n: 4, via: "submit" },
    }).error, undefined);
    assert.equal(validateEvent({ name: "map_tile", path: "/movecondo/", props: { room: "MC-001" } }).error, undefined);
    assert.equal(validateEvent({ name: "search", path: "/movecondo/", props: { q: "mail@site", n: 1, via: "submit" } }).error, "invalid props");
  });

  it("accepts a partner application and requires consent", () => {
    const base = {
      business_name: "Test Shop",
      business_type: "shop",
      contact_name: "Somchai",
      phone: "0812345678",
      email: "shop@example.com",
      interests: ["ads"],
      areas: ["Thonglor"],
      consent: true,
      lang: "th",
    };
    assert.equal(validatePartner(base).error, undefined);
    assert.equal(validatePartner({ ...base, consent: false }).error, "consent required");
  });

  it("computes the Bangkok calendar day", () => {
    // 2026-12-25 18:00 UTC = 2026-12-26 01:00 Bangkok
    assert.equal(bangkokDay(Date.parse("2026-12-25T18:00:00Z")), "2026-12-26");
  });
});
