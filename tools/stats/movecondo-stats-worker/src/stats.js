import { bangkokDay, bangkokDaysAgo, eachDay } from "./validate.js";

function n(v) {
  return Number(v) || 0;
}

function parseProps(text) {
  try {
    const v = JSON.parse(text || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function median(values) {
  if (!values.length) return 0;
  const a = values.slice().sort((x, y) => x - y);
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

function roomFromPath(path) {
  const m = /\/rooms\/(mc-[0-9]{3})/i.exec(path || "");
  return m ? m[1].toUpperCase() : null;
}

function areaFromPath(path) {
  const m = /\/areas\/([a-z0-9-]+)/.exec(path || "");
  return m ? m[1] : null;
}

export async function statsSummary(db, days, now = Date.now()) {
  const d = Math.min(Math.max(Number(days) || 30, 1), 365);
  const today = bangkokDay(now);
  const since = bangkokDaysAgo(d, now);

  const visits = (await db.prepare(
    `SELECT day, path, lang, referrer_host, device, visitor_kind, agent_name, visitor_hash, source
     FROM visits WHERE day >= ?`,
  ).bind(since).all()).results || [];

  const humans = visits.filter((r) => r.visitor_kind === "human" && r.source === "js");
  const bots = visits.filter((r) => r.visitor_kind !== "human");
  const todayHumans = humans.filter((r) => r.day === today);

  const uniq = (rows, keyFn) => {
    const s = new Set();
    for (const r of rows) s.add(keyFn(r));
    return s.size;
  };

  const dailyMap = new Map();
  for (const day of eachDay(since, today)) dailyMap.set(day, { day, visitors: new Set(), pageviews: 0 });
  for (const r of humans) {
    const slot = dailyMap.get(r.day);
    if (!slot) continue;
    slot.pageviews += 1;
    if (r.visitor_hash) slot.visitors.add(r.visitor_hash);
  }

  const pageMap = new Map();
  for (const r of humans) {
    const slot = pageMap.get(r.path) || { path: r.path, pageviews: 0, visitors: new Set() };
    slot.pageviews += 1;
    slot.visitors.add(`${r.day}|${r.visitor_hash || ""}`);
    pageMap.set(r.path, slot);
  }
  const top_pages = [...pageMap.values()]
    .sort((a, b) => b.pageviews - a.pageviews)
    .slice(0, 25)
    .map((p) => ({ path: p.path, pageviews: p.pageviews, visitors: p.visitors.size }));

  const refMap = new Map();
  for (const r of humans) {
    const host = r.referrer_host || "";
    const set = refMap.get(host) || new Set();
    set.add(`${r.day}|${r.visitor_hash || ""}`);
    refMap.set(host, set);
  }
  const referrers = [...refMap.entries()]
    .map(([host, set]) => ({ host, visitors: set.size }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 15);

  const devices = {};
  const langs = {};
  const deviceSets = {};
  const langSets = {};
  for (const r of humans) {
    const dk = r.device || "unknown";
    const lk = r.lang || "unknown";
    (deviceSets[dk] || (deviceSets[dk] = new Set())).add(`${r.day}|${r.visitor_hash || ""}`);
    (langSets[lk] || (langSets[lk] = new Set())).add(`${r.day}|${r.visitor_hash || ""}`);
  }
  for (const k of Object.keys(deviceSets)) devices[k] = deviceSets[k].size;
  for (const k of Object.keys(langSets)) langs[k] = langSets[k].size;

  const bots_by_kind = {};
  const agentMap = new Map();
  const botDaily = new Map();
  for (const r of bots) {
    bots_by_kind[r.visitor_kind] = (bots_by_kind[r.visitor_kind] || 0) + 1;
    const key = `${r.agent_name || "unknown"}|${r.visitor_kind}`;
    const slot = agentMap.get(key) || { agent: r.agent_name || "unknown", kind: r.visitor_kind, hits: 0, today: 0 };
    slot.hits += 1;
    if (r.day === today) slot.today += 1;
    agentMap.set(key, slot);
    const dslot = botDaily.get(r.day) || { day: r.day, ai: 0, search: 0, other: 0 };
    if (r.visitor_kind === "ai_bot") dslot.ai += 1;
    else if (r.visitor_kind === "search_bot") dslot.search += 1;
    else dslot.other += 1;
    botDaily.set(r.day, dslot);
  }

  const edge = await db.prepare(`SELECT 1 AS ok FROM visits WHERE source = 'edge' LIMIT 1`).first();

  return {
    today,
    since,
    days: d,
    today_visitors: uniq(todayHumans, (r) => r.visitor_hash || ""),
    today_pageviews: todayHumans.length,
    total_visitors: uniq(humans, (r) => `${r.day}|${r.visitor_hash || ""}`),
    total_pageviews: humans.length,
    daily: [...dailyMap.values()].map((x) => ({ day: x.day, visitors: x.visitors.size, pageviews: x.pageviews })),
    top_pages,
    referrers,
    devices,
    langs,
    bots_by_kind,
    bots_by_agent: [...agentMap.values()].sort((a, b) => b.hits - a.hits).slice(0, 30),
    bots_daily: [...botDaily.values()].sort((a, b) => a.day.localeCompare(b.day)),
    edge_enabled: !!edge,
  };
}

export async function statsInsights(db, days, now = Date.now()) {
  const d = Math.min(Math.max(Number(days) || 30, 1), 365);
  const since = bangkokDaysAgo(d, now);

  const visits = (await db.prepare(
    `SELECT day, path, visitor_hash, session_id, pv_id
     FROM visits WHERE day >= ? AND visitor_kind = 'human' AND source = 'js'`,
  ).bind(since).all()).results || [];
  const events = (await db.prepare(
    `SELECT day, name, path, visitor_hash, session_id, pv_id, props
     FROM events WHERE day >= ? AND source = 'js'`,
  ).bind(since).all()).results || [];

  const engByPv = new Map();
  for (const e of events) {
    if (e.name !== "engage" || !e.pv_id) continue;
    const ms = n(parseProps(e.props).ms);
    const key = `${e.pv_id}|${e.session_id || ""}|${e.path}`;
    engByPv.set(key, (engByPv.get(key) || 0) + ms);
  }
  const eng = [...engByPv.entries()].map(([key, ms]) => {
    const [pv_id, session_id, path] = key.split("|");
    return { pv_id, session_id, path, ms };
  });

  const sessPages = new Map();
  for (const v of visits) {
    if (!v.session_id) continue;
    sessPages.set(v.session_id, (sessPages.get(v.session_id) || 0) + 1);
  }
  const sessMs = new Map();
  for (const e of eng) {
    if (!e.session_id) continue;
    sessMs.set(e.session_id, (sessMs.get(e.session_id) || 0) + e.ms);
  }
  const sessions = [...sessPages.entries()].map(([sid, pages]) => ({
    sid, pages, ms: sessMs.get(sid) || 0,
  }));
  const sessionMs = sessions.map((s) => s.ms);
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  const pageTimeMap = new Map();
  for (const e of eng) {
    const slot = pageTimeMap.get(e.path) || { path: e.path, total: 0, views: 0 };
    slot.total += e.ms;
    slot.views += 1;
    pageTimeMap.set(e.path, slot);
  }

  const roomMap = new Map();
  for (const v of visits) {
    const room = roomFromPath(v.path);
    if (!room) continue;
    const slot = roomMap.get(room) || { room, visitors: new Set(), views: 0 };
    slot.views += 1;
    slot.visitors.add(`${v.day}|${v.visitor_hash || ""}`);
    roomMap.set(room, slot);
  }
  const roomAvg = new Map();
  for (const e of eng) {
    const room = roomFromPath(e.path);
    if (!room) continue;
    const slot = roomAvg.get(room) || { total: 0, n: 0 };
    slot.total += e.ms;
    slot.n += 1;
    roomAvg.set(room, slot);
  }

  const areaMap = new Map();
  for (const v of visits) {
    const slug = areaFromPath(v.path);
    if (!slug) continue;
    const slot = areaMap.get(slug) || { slug, visitors: new Set(), views: 0 };
    slot.views += 1;
    slot.visitors.add(`${v.day}|${v.visitor_hash || ""}`);
    areaMap.set(slug, slot);
  }

  const searches = events.filter((e) => e.name === "search").map((e) => {
    const p = parseProps(e.props);
    return { q: p.q, n: n(p.n), visitor_hash: e.visitor_hash, day: e.day };
  });
  const termMap = new Map();
  for (const s of searches) {
    const slot = termMap.get(s.q) || { q: s.q, count: 0, people: new Set(), results: 0 };
    slot.count += 1;
    slot.people.add(`${s.day}|${s.visitor_hash || ""}`);
    slot.results = Math.max(slot.results, s.n);
    termMap.set(s.q, slot);
  }
  const noresMap = new Map();
  for (const s of searches) {
    if (s.n !== 0) continue;
    noresMap.set(s.q, (noresMap.get(s.q) || 0) + 1);
  }

  const matches = events.filter((e) => e.name === "match").map((e) => parseProps(e.props));
  const match_areas = {};
  const match_types = {};
  const match_must = {};
  const budgetMap = new Map();
  for (const p of matches) {
    for (const a of p.areas || []) match_areas[a] = (match_areas[a] || 0) + 1;
    const t = p.type || "any";
    match_types[t] = (match_types[t] || 0) + 1;
    for (const a of p.must || []) match_must[a] = (match_must[a] || 0) + 1;
    if (p.bmax != null) {
      const key = `${n(p.bmin)}|${n(p.bmax)}`;
      budgetMap.set(key, (budgetMap.get(key) || 0) + 1);
    }
  }

  const lines = events.filter((e) => e.name === "line_click");
  const linePeople = new Set(lines.map((e) => `${e.day}|${e.visitor_hash || ""}`));
  const lineByMap = new Map();
  for (const e of lines) {
    const p = parseProps(e.props);
    const key = `${p.room || ""}|${e.path}|${p.place || ""}`;
    const slot = lineByMap.get(key) || { room: p.room || null, path: e.path, place: p.place || null, count: 0 };
    slot.count += 1;
    lineByMap.set(key, slot);
  }

  const swipeMap = new Map();
  for (const e of events.filter((x) => x.name === "photo_swipe")) {
    const p = parseProps(e.props);
    const slot = swipeMap.get(p.room) || { room: p.room, swipes: 0, people: new Set() };
    slot.swipes += n(p.n);
    slot.people.add(`${e.day}|${e.visitor_hash || ""}`);
    swipeMap.set(p.room, slot);
  }

  function mapAgg(name, keyFn) {
    const rows = events.filter((e) => e.name === name);
    const people = new Set(rows.map((e) => `${e.day}|${e.visitor_hash || ""}`));
    const groups = new Map();
    const places = {};
    for (const e of rows) {
      const p = parseProps(e.props);
      if (p.place) places[p.place] = (places[p.place] || 0) + 1;
      const key = keyFn(p);
      if (!key) continue;
      const slot = groups.get(key) || { key, count: 0, people: new Set() };
      slot.count += 1;
      slot.people.add(`${e.day}|${e.visitor_hash || ""}`);
      groups.set(key, slot);
    }
    return { total: rows.length, people: people.size, places, groups };
  }

  const mapOpen = mapAgg("map_open", () => null);
  const mapPin = mapAgg("map_pin", (p) => p.slug || null);
  const mapCard = mapAgg("map_card", (p) => p.room || null);
  const mapTile = mapAgg("map_tile", (p) => p.room || null);

  const people = new Set(visits.map((v) => `${v.day}|${v.visitor_hash || ""}`)).size;
  const buckets = { lt10: 0, s10_30: 0, s30_120: 0, m2_5: 0, gt5m: 0 };
  for (const s of sessions) {
    if (s.ms < 10000) buckets.lt10 += 1;
    else if (s.ms < 30000) buckets.s10_30 += 1;
    else if (s.ms < 120000) buckets.s30_120 += 1;
    else if (s.ms < 300000) buckets.m2_5 += 1;
    else buckets.gt5m += 1;
  }

  return {
    sessions: sessions.length,
    avg_session_ms: Math.round(avg(sessionMs)),
    median_session_ms: Math.round(median(sessionMs)),
    avg_pages_per_session: sessions.length ? Math.round(avg(sessions.map((s) => s.pages)) * 100) / 100 : 0,
    avg_page_ms: eng.length ? Math.round(avg(eng.map((e) => e.ms))) : 0,
    session_buckets: buckets,
    page_time: [...pageTimeMap.values()]
      .sort((a, b) => b.views - a.views)
      .slice(0, 20)
      .map((p) => ({ path: p.path, avg_ms: Math.round(p.total / p.views), views: p.views })),
    room_views: [...roomMap.values()]
      .sort((a, b) => b.visitors.size - a.visitors.size || b.views - a.views)
      .map((r) => ({
        room: r.room,
        visitors: r.visitors.size,
        views: r.views,
        avg_ms: roomAvg.get(r.room) ? Math.round(roomAvg.get(r.room).total / roomAvg.get(r.room).n) : null,
      })),
    area_page_views: [...areaMap.values()]
      .sort((a, b) => b.visitors.size - a.visitors.size)
      .map((a) => ({ slug: a.slug, visitors: a.visitors.size, views: a.views })),
    searches_total: searches.length,
    search_terms: [...termMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 25)
      .map((s) => ({ q: s.q, count: s.count, people: s.people.size, results: s.results })),
    search_no_results: [...noresMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([q, count]) => ({ q, count })),
    match_total: matches.length,
    match_areas,
    match_types,
    match_must,
    match_budgets: [...budgetMap.entries()]
      .map(([k, count]) => {
        const [min, max] = k.split("|").map(Number);
        return { min, max, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
    line_total: lines.length,
    line_people: linePeople.size,
    line_by: [...lineByMap.values()].sort((a, b) => b.count - a.count).slice(0, 25),
    swipes: [...swipeMap.values()]
      .sort((a, b) => b.swipes - a.swipes)
      .slice(0, 25)
      .map((s) => ({ room: s.room, swipes: s.swipes, people: s.people.size })),
    people,
    map_open_total: mapOpen.total,
    map_open_people: mapOpen.people,
    map_open_by_place: mapOpen.places,
    map_pin_total: mapPin.total,
    map_pin_people: mapPin.people,
    map_pins: [...mapPin.groups.values()]
      .sort((a, b) => b.count - a.count)
      .map((g) => ({ slug: g.key, count: g.count, people: g.people.size })),
    map_card_total: mapCard.total,
    map_card_people: mapCard.people,
    map_cards: [...mapCard.groups.values()]
      .sort((a, b) => b.count - a.count)
      .map((g) => ({ room: g.key, count: g.count, people: g.people.size })),
    map_tile_total: mapTile.total,
    map_tile_people: mapTile.people,
    map_tiles: [...mapTile.groups.values()]
      .sort((a, b) => b.count - a.count)
      .map((g) => ({ room: g.key, count: g.count, people: g.people.size })),
  };
}
