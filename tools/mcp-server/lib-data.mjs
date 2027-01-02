// Shared feed loading + query logic (plain JS so it can be tested with node directly).
export const FEED_URL = process.env.FEED_URL || 'https://banditkmc23-ai.github.io/movecondo/api/listings.json';
export const LINE_URL = 'https://line.me/R/ti/p/%40576yhgtz';
const EXCLUDED_SLUGS = new Set(['mc-080', 'mc-372']);
const TTL_MS = 10 * 60 * 1000;
let cache = { at: 0, data: null };

function slugOf(l) {
  if (!l) return '';
  if (l.id) return String(l.id).toLowerCase();
  return String(l.url || '').replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
}

function isExcluded(l) {
  const s = slugOf(l);
  if (EXCLUDED_SLUGS.has(s)) return true;
  if (l && l.url) {
    const u = String(l.url).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
    if (EXCLUDED_SLUGS.has(u)) return true;
  }
  return false;
}

export async function loadFeed() {
  if (cache.data && Date.now() - cache.at < TTL_MS) {
    return { feed: cache.data, fetchedAt: new Date(cache.at).toISOString(), stale: false };
  }
  try {
    const res = await fetch(FEED_URL, { headers: { 'user-agent': 'movecondo-mcp' } });
    if (!res.ok) throw new Error('Could not load listings feed: HTTP ' + res.status);
    const data = await res.json();
    cache = { at: Date.now(), data };
    return { feed: cache.data, fetchedAt: new Date(cache.at).toISOString(), stale: false };
  } catch (err) {
    if (cache.data) {
      return { feed: cache.data, fetchedAt: new Date(cache.at).toISOString(), stale: true };
    }
    throw err;
  }
}

export function freshnessMeta(feed, fetchedAt, stale) {
  return {
    feed_generated: feed.generated || null,
    feed_generated_at: feed.generated_at || feed.generated || null,
    feed_fetched_at: fetchedAt,
    stale: Boolean(stale),
  };
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKC').replace(/[\s\-_./]+/g, '');
function areaMatch(l, q) {
  const n = norm(q);
  const a = l.area || {};
  return [a.th, a.en, a.slug].some((v) => v && (norm(v) === n || norm(v).includes(n) || n.includes(norm(v))));
}
function stationMatch(l, q) {
  const n = norm(q).replace(/^(bts|mrt)/, '');
  const s = l.nearest_station || {};
  return [s.th, s.en].some((v) => v && norm(v).replace(/^(bts|mrt)/, '').includes(n));
}
function textMatch(l, q) {
  const n = norm(q);
  return norm(l.project).includes(n);
}

export function priceFor(l, type) {
  if (type === 'sale') return l.sale_price_thb ?? null;
  if (type === 'rent') return l.rent_thb_per_month ?? null;
  return null;
}

export function searchRooms(feed, a = {}) {
  const type = a.listing_type || 'any';
  let list = (feed.listings || []).filter((l) => !isExcluded(l) && (type === 'any' || (l.offers || []).includes(type)));
  if (a.sale_type) list = list.filter((l) => (l.offers || []).includes('sale') && (l.sale_type || 'outright') === a.sale_type);
  if (a.property_type) list = list.filter((l) => (l.sale_property_type || 'condo') === a.property_type);
  if (a.area) list = list.filter((l) => areaMatch(l, a.area));
  if (a.station) list = list.filter((l) => stationMatch(l, a.station));
  if (a.project) list = list.filter((l) => textMatch(l, a.project));
  if (a.query) {
    const q = a.query;
    list = list.filter((l) => textMatch(l, q) || areaMatch(l, q) || stationMatch(l, q));
  }
  const inBudget = (p) => p != null && (a.min_budget == null || p >= a.min_budget) && (a.max_budget == null || p <= a.max_budget);
  if (a.min_budget != null || a.max_budget != null) {
    list = list.filter((l) => {
      if (type === 'rent') return inBudget(l.rent_thb_per_month);
      if (type === 'sale') return inBudget(l.sale_price_thb);
      return inBudget(l.rent_thb_per_month) || inBudget(l.sale_price_thb);
    });
  }
  if (a.bedrooms != null) {
    list = list.filter((l) => (a.bedrooms_min ? l.bedrooms != null && l.bedrooms >= a.bedrooms : l.bedrooms === a.bedrooms));
  }
  if (a.move_in_by) {
    const d = a.move_in_by;
    list = list.filter((l) => {
      if (!(l.offers || []).includes('rent')) return type !== 'rent';
      if (l.availability === 'available_now') return true;
      return !!l.available_from && l.available_from <= d;
    });
  }
  const sortKey = (l) => {
    if (type === 'sale') return l.sale_price_thb ?? Infinity;
    if (type === 'rent') return l.rent_thb_per_month ?? Infinity;
    return l.rent_thb_per_month ?? l.sale_price_thb ?? Infinity;
  };
  if (a.sort === 'price_desc') list = [...list].sort((x, y) => sortKey(y) - sortKey(x));
  else if (a.sort === 'price_asc') list = [...list].sort((x, y) => sortKey(x) - sortKey(y));
  const limit = Math.min(Math.max(a.limit ?? 10, 1), 50);
  const offset = Math.max(a.offset ?? 0, 0);
  return { total_matches: list.length, returned: Math.min(limit, Math.max(list.length - offset, 0)), offset, results: list.slice(offset, offset + limit).map(slim) };
}

export function slim(l) {
  const o = {
    url: l.url,
    url_en: l.url_en,
    offers: l.offers,
    project: l.project,
    area: l.area,
    nearest_station: l.nearest_station,
    walk_minutes_to_station: l.walk_minutes_to_station,
    station_distance_m: l.station_distance_m,
    bedrooms: l.bedrooms,
    size_sqm: l.size_sqm,
    floor: l.floor,
    badge: l.badge,
    available_from: l.available_from,
    photo: (l.photos || [])[0] || null,
  };
  if ((l.offers || []).includes('rent')) o.rent_thb_per_month = l.rent_thb_per_month;
  if ((l.offers || []).includes('sale')) {
    o.sale_price_thb = l.sale_price_thb;
    o.sale_url = l.sale_url;
    o.sale_url_en = l.sale_url_en;
    o.sale_property_type = l.sale_property_type || 'condo';
    o.sale_type = l.sale_type || 'outright';
    for (const k of ['down_paid_thb', 'down_remaining_thb', 'contract_price_thb', 'expected_completion']) if (l[k] != null) o[k] = l[k];
  }
  return o;
}

export function publicRoom(l) {
  if (!l) return null;
  const { id: _omitId, ...rest } = l;
  return rest;
}

export function getRoom(feed, key) {
  const k = String(key || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  const slug = k.split('/').pop().toLowerCase();
  if (!slug || EXCLUDED_SLUGS.has(slug)) return null;
  const hit = (feed.listings || []).find((l) => !isExcluded(l) && (slugOf(l) === slug || (l.sale_url && l.sale_url.replace(/\/+$/, '').split('/').pop().toLowerCase() === slug)));
  return hit ? publicRoom(hit) : null;
}

export function listAreasProjects(feed) {
  return {
    areas: (feed.areas || []).filter((a) => a.rent_listings || a.sale_listings),
    projects: feed.projects || [],
    counts: feed.counts,
  };
}

export function howToContact(feed, room) {
  const std = feed.standard_rent_terms;
  const out = {
    contact: {
      line: LINE_URL,
      how_th: 'เปิดลิงก์ LINE แล้วส่งลิงก์หน้าห้องที่สนใจ เพื่อสอบถามหรือนัดชมห้อง',
      how_en: 'Open the LINE link and send the page URL of the room you like, to ask questions or book a viewing.',
    },
    standard_rent_terms: std,
  };
  if (room) {
    out.room = { url: room.url, project: room.project, offers: room.offers, rent_thb_per_month: room.rent_thb_per_month ?? null, sale_price_thb: room.sale_price_thb ?? null, badge: room.badge };
    if (room.rent_terms) out.room_specific_rent_terms = room.rent_terms;
  }
  return out;
}
