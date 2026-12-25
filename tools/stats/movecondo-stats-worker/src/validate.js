const EVENT_NAMES = new Set([
  "engage", "search", "match", "line_click", "photo_swipe",
  "map_open", "map_pin", "map_card", "map_tile",
]);
const HASH_RE = /^[A-Za-z0-9_-]{8,40}$/;
const ID_RE = /^[A-Za-z0-9]{6,24}$/;
const ROOM_RE = /^MC-[0-9]{3}$/;
const SLUG_RE = /^[a-z0-9-]{2,80}$/;
const INTERESTS = new Set(["ads", "coagent", "listing", "other"]);
const BUSINESS_TYPES = new Set(["shop", "restaurant", "moving", "cleaning", "furniture", "owner", "coagent", "other"]);
const AGENT_ROOMS = new Set(["0", "1-5", "6-20", "21-50", "50+"]);
const AGENT_KINDS = new Set(["independent", "company"]);
const AGENT_MODES = new Set(["tenants", "listings", "cobroke"]);
const MAP_PLACES = new Set(["home", "search", "station", "project", "room"]);

export function bangkokDay(now = Date.now()) {
  return new Date(now + 7 * 36e5).toISOString().slice(0, 10);
}

export function bangkokDaysAgo(days, now = Date.now()) {
  const today = bangkokDay(now);
  const [y, m, d] = today.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d) - (days - 1) * 864e5;
  return new Date(utc).toISOString().slice(0, 10);
}

export function eachDay(since, today) {
  const out = [];
  let t = Date.parse(since + "T00:00:00Z");
  const end = Date.parse(today + "T00:00:00Z");
  while (t <= end) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 864e5;
  }
  return out;
}

function str(v, max) {
  if (v == null) return null;
  const s = String(v);
  if (s.length > max) return null;
  return s;
}

function noPii(text) {
  return !/@/.test(text) && !/[0-9]{8,}/.test(text);
}

export function validateVisit(body) {
  if (!body || typeof body !== "object") return { error: "invalid visit" };
  const path = str(body.path, 200);
  if (!path || path[0] !== "/") return { error: "invalid path" };
  const lang = body.lang == null ? null : body.lang;
  if (lang != null && lang !== "th" && lang !== "en") return { error: "invalid lang" };
  const referrer_host = body.referrer_host == null || body.referrer_host === "" ? null : str(body.referrer_host, 120);
  if (body.referrer_host && referrer_host == null) return { error: "invalid referrer" };
  const device = body.device == null ? null : body.device;
  if (device != null && device !== "mobile" && device !== "desktop") return { error: "invalid device" };
  const visitor_hash = body.visitor_hash == null ? null : String(body.visitor_hash);
  if (visitor_hash != null && !HASH_RE.test(visitor_hash)) return { error: "invalid visitor" };
  const session_id = body.session_id == null ? null : String(body.session_id);
  if (session_id != null && !ID_RE.test(session_id)) return { error: "invalid session" };
  const pv_id = body.pv_id == null ? null : String(body.pv_id);
  if (pv_id != null && !ID_RE.test(pv_id)) return { error: "invalid pv" };
  return {
    row: {
      path, lang, referrer_host, device,
      visitor_kind: "human",
      agent_name: null,
      visitor_hash,
      source: "js",
      session_id,
      pv_id,
    },
  };
}

function propsOk(name, props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) return false;
  const raw = JSON.stringify(props);
  if (raw.length > 500 || !noPii(raw)) return false;
  if (name === "engage") {
    return typeof props.ms === "number" && props.ms >= 0 && props.ms <= 1800000 && Object.keys(props).length === 1;
  }
  if (name === "search") {
    if (typeof props.q !== "string") return false;
    const q = props.q;
    if (q.length < 1 || q.length > 60 || /[0-9]{6,}/.test(q) || q !== q.trim().toLowerCase()) return false;
    if (props.n != null && !(typeof props.n === "number" && props.n >= 0 && props.n <= 999)) return false;
    if (props.via != null && !["submit", "area", "all", "suggest"].includes(props.via)) return false;
    return true;
  }
  if (name === "match") {
    if (props.areas != null && !Array.isArray(props.areas)) return false;
    if (props.must != null && !Array.isArray(props.must)) return false;
    if (props.bmin != null && !(typeof props.bmin === "number" && props.bmin >= 0 && props.bmin <= 1000000)) return false;
    if (props.bmax != null && !(typeof props.bmax === "number" && props.bmax >= 0 && props.bmax <= 1000000)) return false;
    return true;
  }
  if (name === "line_click") {
    if (props.room != null && !ROOM_RE.test(props.room)) return false;
    if (props.place != null && String(props.place).length > 30) return false;
    return true;
  }
  if (name === "photo_swipe") {
    return ROOM_RE.test(props.room || "") && typeof props.n === "number" && props.n >= 1 && props.n <= 200;
  }
  if (name === "map_open") {
    if (props.place != null && !MAP_PLACES.has(props.place)) return false;
    if (props.n != null && !(typeof props.n === "number" && props.n >= 0 && props.n <= 999)) return false;
    return true;
  }
  if (name === "map_pin") {
    if (!SLUG_RE.test(props.slug || "")) return false;
    if (props.n != null && !(typeof props.n === "number" && props.n >= 0 && props.n <= 999)) return false;
    if (props.place != null && !["home", "search", "station"].includes(props.place)) return false;
    return true;
  }
  if (name === "map_card") {
    if (!ROOM_RE.test(props.room || "")) return false;
    if (props.place != null && String(props.place).length > 30) return false;
    return true;
  }
  if (name === "map_tile") {
    return ROOM_RE.test(props.room || "");
  }
  return false;
}

export function validateEvent(body) {
  if (!body || typeof body !== "object") return { error: "invalid event" };
  const name = body.name;
  if (!EVENT_NAMES.has(name)) return { error: "invalid event name" };
  const path = str(body.path, 200);
  if (!path || path[0] !== "/") return { error: "invalid path" };
  const visitor_hash = body.visitor_hash == null ? null : String(body.visitor_hash);
  if (visitor_hash != null && !HASH_RE.test(visitor_hash)) return { error: "invalid visitor" };
  const session_id = body.session_id == null ? null : String(body.session_id);
  if (session_id != null && !ID_RE.test(session_id)) return { error: "invalid session" };
  const pv_id = body.pv_id == null ? null : String(body.pv_id);
  if (pv_id != null && !ID_RE.test(pv_id)) return { error: "invalid pv" };
  const props = body.props && typeof body.props === "object" ? body.props : {};
  if (!propsOk(name, props)) return { error: "invalid props" };
  return {
    row: {
      name, path, visitor_hash, session_id, pv_id,
      props: JSON.stringify(props),
      source: "js",
    },
  };
}

function asStringArray(v, maxItems, maxLen) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > maxItems) return null;
  const out = [];
  for (const item of v) {
    const s = String(item || "").trim();
    if (!s || s.length > maxLen) return null;
    out.push(s);
  }
  return out;
}

export function validatePartner(body) {
  if (!body || typeof body !== "object") return { error: "invalid application" };
  const business_name = String(body.business_name || "").trim();
  const business_type = String(body.business_type || "").trim();
  const contact_name = String(body.contact_name || "").trim();
  const phone = String(body.phone || "").trim().replace(/\s+/g, " ");
  const email = String(body.email || "").trim().toLowerCase();
  const line_id = body.line_id ? String(body.line_id).trim() : null;
  const website = body.website ? String(body.website).trim() : null;
  const message = body.message ? String(body.message).trim() : null;
  const lang = body.lang === "en" ? "en" : "th";
  const consent = body.consent === true || body.consent === 1;
  const areas = asStringArray(body.areas, 20, 80);
  const interests = asStringArray(body.interests, 4, 20);
  if (business_name.length < 2 || business_name.length > 120) return { error: "invalid business_name" };
  if (!BUSINESS_TYPES.has(business_type)) return { error: "invalid business_type" };
  if (contact_name.length < 2 || contact_name.length > 80) return { error: "invalid contact_name" };
  const digits = phone.replace(/\D/g, "");
  if (!/^[0-9+() -]{9,20}$/.test(phone) || digits.length < 9 || digits.length > 15) return { error: "invalid phone" };
  if (email.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "invalid email" };
  if (line_id && line_id.length > 40) return { error: "invalid line_id" };
  if (!interests || interests.length < 1 || interests.some((x) => !INTERESTS.has(x))) return { error: "invalid interests" };
  if (areas == null) return { error: "invalid areas" };
  if (website && (website.length < 3 || website.length > 200)) return { error: "invalid website" };
  if (message && message.length > 2000) return { error: "invalid message" };
  if (!consent) return { error: "consent required" };

  const isCo = interests.includes("coagent") || business_type === "coagent";
  let agent_rooms = null, agent_kind = null, agent_years = null, owner_permission = null, agent_modes = null;
  if (isCo) {
    if (body.agent_rooms != null && body.agent_rooms !== "") {
      agent_rooms = String(body.agent_rooms);
      if (!AGENT_ROOMS.has(agent_rooms)) return { error: "invalid agent_rooms" };
    }
    if (body.agent_kind != null && body.agent_kind !== "") {
      agent_kind = String(body.agent_kind);
      if (!AGENT_KINDS.has(agent_kind)) return { error: "invalid agent_kind" };
    }
    if (body.agent_years != null && body.agent_years !== "") {
      agent_years = Number(body.agent_years);
      if (!Number.isInteger(agent_years) || agent_years < 0 || agent_years > 60) return { error: "invalid agent_years" };
    }
    if (body.agent_modes != null) {
      agent_modes = asStringArray(body.agent_modes, 3, 20);
      if (!agent_modes || agent_modes.some((x) => !AGENT_MODES.has(x))) return { error: "invalid agent_modes" };
      if (!agent_modes.length) agent_modes = null;
    }
    const brings = Array.isArray(agent_modes) && (agent_modes.includes("listings") || agent_modes.includes("cobroke"));
    if (brings) {
      if (body.owner_permission !== true && body.owner_permission !== 1) return { error: "owner_permission required" };
      owner_permission = 1;
    }
  }

  return {
    row: {
      status: "new",
      business_name, business_type, contact_name, phone, email, line_id,
      areas: JSON.stringify(areas),
      interests: JSON.stringify(interests),
      website, message, consent: 1, lang, admin_note: null,
      agent_rooms, agent_kind, agent_years, owner_permission,
      agent_modes: agent_modes ? JSON.stringify(agent_modes) : null,
    },
  };
}

export function parseJsonArray(text) {
  if (text == null || text === "") return [];
  if (Array.isArray(text)) return text;
  try {
    const v = JSON.parse(text);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function partnerPublicRow(row) {
  return {
    id: row.id,
    created_at: row.created_at,
    status: row.status,
    business_name: row.business_name,
    business_type: row.business_type,
    contact_name: row.contact_name,
    phone: row.phone,
    email: row.email,
    line_id: row.line_id,
    areas: parseJsonArray(row.areas),
    interests: parseJsonArray(row.interests),
    website: row.website,
    message: row.message,
    consent: !!row.consent,
    lang: row.lang,
    admin_note: row.admin_note,
    agent_rooms: row.agent_rooms,
    agent_kind: row.agent_kind,
    agent_years: row.agent_years,
    owner_permission: row.owner_permission == null ? null : !!row.owner_permission,
    agent_modes: row.agent_modes ? parseJsonArray(row.agent_modes) : null,
  };
}
