import { issueToken, requireAdmin, timingSafeEqualText } from "./auth.js";
import { statsInsights, statsSummary } from "./stats.js";
import {
  bangkokDay,
  partnerPublicRow,
  validateEvent,
  validatePartner,
  validateVisit,
} from "./validate.js";

const JSON_LIMIT = 32_768;
const IMPORT_LIMIT = 1_500_000;

function allowedOrigins(env) {
  const extra = String(env.ALLOWED_ORIGINS || "https://banditkmc23-ai.github.io")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return extra;
}

function originAllowed(origin, env) {
  if (!origin) return false;
  if (allowedOrigins(env).includes(origin)) return true;
  try {
    const u = new URL(origin);
    if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && (u.protocol === "http:" || u.protocol === "https:")) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (originAllowed(origin, env)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request, env) },
  });
}

function empty(status, request, env) {
  return new Response(null, { status, headers: corsHeaders(request, env) });
}

async function readJson(request, limit) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > limit) throw Object.assign(new Error("payload too large"), { status: 413 });
  const text = await request.text();
  if (text.length > limit) throw Object.assign(new Error("payload too large"), { status: 413 });
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error("invalid json"), { status: 400 });
  }
}

async function insertVisit(db, row) {
  await db.prepare(
    `INSERT INTO visits (day, path, lang, referrer_host, device, visitor_kind, agent_name, visitor_hash, source, pv_id, session_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    bangkokDay(), row.path, row.lang, row.referrer_host, row.device, row.visitor_kind,
    row.agent_name, row.visitor_hash, row.source, row.pv_id, row.session_id,
  ).run();
}

async function insertEvent(db, row) {
  await db.prepare(
    `INSERT INTO events (day, name, path, visitor_hash, session_id, pv_id, props, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    bangkokDay(), row.name, row.path, row.visitor_hash, row.session_id, row.pv_id, row.props, row.source,
  ).run();
}

async function partnerRateLimited(db, email, phone) {
  const hourAgo = new Date(Date.now() - 36e5).toISOString();
  const tenMinAgo = new Date(Date.now() - 6e5).toISOString();
  const perContact = await db.prepare(
    `SELECT COUNT(*) AS n FROM partner_applications
     WHERE created_at >= ? AND (email = ? OR phone = ?)`,
  ).bind(hourAgo, email, phone).first();
  if ((perContact && perContact.n) >= 3) return true;
  const burst = await db.prepare(
    `SELECT COUNT(*) AS n FROM partner_applications WHERE created_at >= ?`,
  ).bind(tenMinAgo).first();
  return !!(burst && burst.n >= 30);
}

async function insertPartner(db, row) {
  await db.prepare(
    `INSERT INTO partner_applications (
      status, business_name, business_type, contact_name, phone, email, line_id,
      areas, interests, website, message, consent, lang, admin_note,
      agent_rooms, agent_kind, agent_years, owner_permission, agent_modes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    row.status, row.business_name, row.business_type, row.contact_name, row.phone, row.email, row.line_id,
    row.areas, row.interests, row.website, row.message, row.consent, row.lang, row.admin_note,
    row.agent_rooms, row.agent_kind, row.agent_years, row.owner_permission, row.agent_modes,
  ).run();
}

async function handleImport(db, body) {
  const visits = Array.isArray(body.visits) ? body.visits : [];
  const events = Array.isArray(body.events) ? body.events : [];
  const partners = Array.isArray(body.partner_applications) ? body.partner_applications : [];
  if (visits.length + events.length + partners.length > 2000) {
    return { error: "import batch too large (max 2000 rows)", status: 400 };
  }
  let inserted = { visits: 0, events: 0, partner_applications: 0 };
  const stmts = [];
  for (const v of visits) {
    const day = v.day || bangkokDay(Date.parse(v.created_at) || Date.now());
    stmts.push(db.prepare(
      `INSERT INTO visits (created_at, day, path, lang, referrer_host, device, visitor_kind, agent_name, visitor_hash, source, pv_id, session_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      v.created_at || new Date().toISOString(), day, String(v.path || "/").slice(0, 200),
      v.lang || null, v.referrer_host || null, v.device || null,
      v.visitor_kind || "human", v.agent_name || null, v.visitor_hash || null,
      v.source || "js", v.pv_id || null, v.session_id || null,
    ));
    inserted.visits += 1;
  }
  for (const e of events) {
    const day = e.day || bangkokDay(Date.parse(e.created_at) || Date.now());
    const props = typeof e.props === "string" ? e.props : JSON.stringify(e.props || {});
    stmts.push(db.prepare(
      `INSERT INTO events (created_at, day, name, path, visitor_hash, session_id, pv_id, props, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      e.created_at || new Date().toISOString(), day, e.name, String(e.path || "/").slice(0, 200),
      e.visitor_hash || null, e.session_id || null, e.pv_id || null, props.slice(0, 500), e.source || "js",
    ));
    inserted.events += 1;
  }
  for (const p of partners) {
    const checked = validatePartner({ ...p, consent: true });
    if (checked.error) continue;
    const row = checked.row;
    stmts.push(db.prepare(
      `INSERT INTO partner_applications (
        created_at, status, business_name, business_type, contact_name, phone, email, line_id,
        areas, interests, website, message, consent, lang, admin_note,
        agent_rooms, agent_kind, agent_years, owner_permission, agent_modes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      p.created_at || new Date().toISOString(),
      ["new", "contacted", "done"].includes(p.status) ? p.status : "new",
      row.business_name, row.business_type, row.contact_name, row.phone, row.email, row.line_id,
      row.areas, row.interests, row.website, row.message, 1, row.lang, p.admin_note || null,
      row.agent_rooms, row.agent_kind, row.agent_years, row.owner_permission, row.agent_modes,
    ));
    inserted.partner_applications += 1;
  }
  for (let i = 0; i < stmts.length; i += 50) {
    await db.batch(stmts.slice(i, i + 50));
  }
  return { ok: true, inserted };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return empty(204, request, env);
    }

    try {
      if (request.method === "GET" && (path === "/" || path === "/health")) {
        return json({ ok: true, service: "movecondo-stats" }, 200, request, env);
      }

      if (request.method === "POST" && (path === "/visits" || path === "/rest/v1/visits")) {
        const body = await readJson(request, JSON_LIMIT);
        const checked = validateVisit(body);
        if (checked.error) return json({ message: checked.error }, 400, request, env);
        await insertVisit(env.DB, checked.row);
        return empty(201, request, env);
      }

      if (request.method === "POST" && (path === "/events" || path === "/rest/v1/events")) {
        const body = await readJson(request, JSON_LIMIT);
        const checked = validateEvent(body);
        if (checked.error) return json({ message: checked.error }, 400, request, env);
        await insertEvent(env.DB, checked.row);
        return empty(201, request, env);
      }

      if (request.method === "POST" && (path === "/partner_applications" || path === "/partner-applications" || path === "/rest/v1/partner_applications")) {
        const body = await readJson(request, JSON_LIMIT);
        const checked = validatePartner(body);
        if (checked.error) return json({ message: checked.error }, 400, request, env);
        if (await partnerRateLimited(env.DB, checked.row.email, checked.row.phone)) {
          return json({ message: "rate limited" }, 429, request, env);
        }
        await insertPartner(env.DB, checked.row);
        return empty(201, request, env);
      }

      if (request.method === "POST" && path === "/admin/login") {
        if (!env.ADMIN_PASSWORD) return json({ message: "admin auth is not configured" }, 503, request, env);
        const body = await readJson(request, 4096);
        const password = String(body.password || "");
        const ok = await timingSafeEqualText(password, env.ADMIN_PASSWORD);
        if (!ok) return json({ message: "invalid password" }, 401, request, env);
        const issued = await issueToken(env.ADMIN_PASSWORD);
        return json({ token: issued.token, exp: issued.exp }, 200, request, env);
      }

      if (path.startsWith("/admin/")) {
        const authed = await requireAdmin(request, env);
        if (!authed) return json({ message: "unauthorized", code: "nosession" }, 401, request, env);

        if (request.method === "GET" && (path === "/admin/stats/summary" || path === "/admin/stats_summary")) {
          const days = url.searchParams.get("days") || "7";
          return json(await statsSummary(env.DB, days), 200, request, env);
        }
        if (request.method === "GET" && (path === "/admin/stats/insights" || path === "/admin/stats_insights")) {
          const days = url.searchParams.get("days") || "7";
          return json(await statsInsights(env.DB, days), 200, request, env);
        }
        if (request.method === "GET" && path === "/admin/partner_applications") {
          const status = url.searchParams.get("status");
          const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 1000), 1), 1000);
          let q = `SELECT * FROM partner_applications`;
          const binds = [];
          if (status && ["new", "contacted", "done"].includes(status)) {
            q += ` WHERE status = ?`;
            binds.push(status);
          }
          q += ` ORDER BY created_at DESC LIMIT ?`;
          binds.push(limit);
          const rows = (await env.DB.prepare(q).bind(...binds).all()).results || [];
          const fields = (url.searchParams.get("fields") || "").split(",").map((s) => s.trim()).filter(Boolean);
          const mapped = rows.map(partnerPublicRow);
          if (fields.length) {
            return json(mapped.map((r) => {
              const o = {};
              for (const f of fields) if (f in r) o[f] = r[f];
              return o;
            }), 200, request, env);
          }
          return json(mapped, 200, request, env);
        }
        const patch = /^\/admin\/partner_applications\/(\d+)$/.exec(path);
        if (request.method === "PATCH" && patch) {
          const id = Number(patch[1]);
          const body = await readJson(request, 4096);
          const status = body.status;
          if (!["new", "contacted", "done"].includes(status)) {
            return json({ message: "invalid status" }, 400, request, env);
          }
          const result = await env.DB.prepare(
            `UPDATE partner_applications SET status = ? WHERE id = ?`,
          ).bind(status, id).run();
          if (!result.meta || result.meta.changes === 0) return json({ message: "not found" }, 404, request, env);
          return json({ ok: true, id, status }, 200, request, env);
        }
        if (request.method === "POST" && path === "/admin/import") {
          const body = await readJson(request, IMPORT_LIMIT);
          const result = await handleImport(env.DB, body);
          if (result.error) return json({ message: result.error }, result.status || 400, request, env);
          return json(result, 200, request, env);
        }
      }

      return json({ message: "not found" }, 404, request, env);
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      const message = status === 500 ? "internal error" : (err && err.message) || "error";
      console.error(JSON.stringify({ message: "request failed", error: err && err.message, path }));
      return json({ message }, status, request, env);
    }
  },
};
