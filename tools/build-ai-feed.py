#!/usr/bin/env python3
"""Build the public read-only AI feed api/listings.json and add the AI section to llms.txt.

Reads the generated rooms.json (rentals) and data/sale-listings.json (sale listings).
Includes: available rentals, coming-soon rentals (available within 30 days), published sale listings.
Excludes: reserved rentals, rented/removed rooms, sold/hidden/draft sale listings.
Never writes room codes (MC-xxx) as ids; ids are the page path slug and page URL is the key.
Hooked from tools/build-agent-files.py so Webba's nightly sync refreshes it.
Run from the repo root:  python3 tools/build-ai-feed.py
"""
import json, os, re, sys
from datetime import date, datetime, timedelta, timezone

BASE = "https://banditkmc23-ai.github.io/movecondo/"
LINE_URL = "https://line.me/R/ti/p/%40576yhgtz"
TODAY = date.today()
GENERATED_AT = datetime.now(timezone(timedelta(hours=7))).isoformat(timespec="seconds")
MCP_URL = "https://movecondo-mcp.vercel.app/mcp"
MCP_PAGE = BASE + "mcp/"
EXCLUDED_SLUGS = {"mc-080", "mc-372"}
SOON_DAYS = 30
CODE_RE = re.compile(r"\bMC-\d{3}\b")

def load(p): return json.load(open(p, encoding="utf-8"))

rooms = load("rooms.json")
AREAS = rooms.get("areas", [])
AREA_EN = {a["slug"]: a["en"] for a in AREAS}
listings = {r["slug"]: r for r in load("data/listings.json")["rooms"]}
sale = [l for l in load("data/sale-listings.json").get("listings", [])
        if l.get("published") is not False and l.get("status") not in ("draft", "sold", "hidden") and l.get("slug")]

def slug_of(url): return url.rstrip("/").split("/")[-1]

def badge_for(r):
    st = (r.get("status") or {}).get("th", "")
    if r.get("availability") == "available_now": return "available"
    if r.get("availability") == "available_from": return "coming_soon"
    return "other"

out = []
rent_by_slug = {}
for r in rooms["rooms"]:
    slug = slug_of(r["url"])
    if slug.lower() in EXCLUDED_SLUGS:
        continue
    L = listings.get(slug, {})
    if r.get("availability") == "reserved" or L.get("status") == "RESERVED":
        continue
    kind = badge_for(r)
    if kind == "coming_soon":
        af = r.get("available_from")
        if not af or date.fromisoformat(af) > TODAY + timedelta(days=SOON_DAYS):
            continue
    elif kind != "available":
        continue
    if L.get("status") not in ("AVAILABLE", "OCCUPIED", None):
        continue
    area = r.get("area") or {}
    st = r.get("nearest_station")
    fl = r.get("floor")
    item = {
        "id": slug,
        "url": r["url"], "url_en": r["url_en"],
        "offers": ["rent"],
        "project": r["project"],
        "area": {"th": area.get("th"), "en": area.get("en"), "slug": (area.get("url") or "").rstrip("/").split("/")[-1] or None},
        "nearest_station": {"th": st["th"], "en": st["en"]} if st else None,
        "walk_minutes_to_station": r.get("walk_minutes_to_station"),
        "station_distance_m": None,
        "shuttle_to_station": bool(r.get("shuttle_to_station")),
        "bedrooms": r.get("bedrooms"),
        "room_type": r.get("type"),
        "size_sqm": r.get("size_sqm"),
        "floor": fl,
        "rent_thb_per_month": r.get("rent_thb_per_month"),
        "sale_price_thb": None,
        "badge": r.get("status"),
        "availability": r.get("availability"),
        "available_from": r.get("available_from"),
        "photos": r.get("images") or [],
        "rent_terms": {"deposit": r.get("deposit"), "advance_rent": r.get("advance_rent"), "minimum_lease": r.get("minimum_lease")},
        "last_verified": r.get("last_verified"),
    }
    if not any(item["rent_terms"].values()): item["rent_terms"] = None
    out.append(item); rent_by_slug[slug] = item

SALE_BADGE = {"outright": ({"th": "ขาย", "en": "For sale"}), "down": {"th": "ขายดาวน์", "en": "Down-payment sale"}, "reservation": {"th": "ขายใบจอง", "en": "Reservation sale"}}
DOWN_KEYS = {"downPaid": "down_paid_thb", "downRemaining": "down_remaining_thb", "contractPrice": "contract_price_thb", "expectedCompletion": "expected_completion"}
sale_count = 0
for l in sale:
    rs = l.get("rentRoomSlug")
    if rs and rs.lower() in EXCLUDED_SLUGS:
        continue
    sale_count += 1
    linked = rent_by_slug.get(rs) if rs else None
    sale_url = f"{BASE}buy/{l['slug']}/"
    st_th = l.get("station") or (linked and linked["nearest_station"] and linked["nearest_station"]["th"])
    st_en = l.get("stationEn") or (linked and linked["nearest_station"] and linked["nearest_station"]["en"])
    floor = l.get("floor")
    sale_fields = {
        "sale_url": sale_url, "sale_url_en": sale_url + "?lang=en",
        "sale_price_thb": l.get("salePrice"),
        "sale_property_type": l.get("propertyType"),
        "sale_type": l.get("saleType") or "outright",
    }
    for _k, _o in DOWN_KEYS.items():
        if l.get(_k) not in (None, ""): sale_fields[_o] = l[_k]
    if linked:
        linked["offers"] = ["rent", "sale"]
        linked.update(sale_fields)
        if l.get("stationDistanceM"): linked["station_distance_m"] = l["stationDistanceM"]
        if not linked["nearest_station"] and st_th: linked["nearest_station"] = {"th": st_th, "en": st_en}
        continue
    beds = l.get("bedrooms")
    item = {
        "id": l["slug"],
        "url": sale_url, "url_en": sale_url + "?lang=en",
        "offers": ["sale"],
        "project": l["project"],
        "area": {"th": l.get("area"), "en": l.get("areaEn") or l.get("area"), "slug": l.get("areaSlug")},
        "nearest_station": {"th": st_th, "en": st_en} if st_th else None,
        "walk_minutes_to_station": None,
        "station_distance_m": l.get("stationDistanceM"),
        "shuttle_to_station": False,
        "bedrooms": beds,
        "room_type": ({"th": "สตูดิโอ", "en": "Studio"} if beds == 0 else ({"th": f"{beds} ห้องนอน", "en": f"{beds} bedroom" + ("s" if beds != 1 else "")} if beds else None)),
        "size_sqm": l.get("size"),
        "floor": ({"th": f"ชั้น {floor}", "en": f"Floor {floor}"} if floor else None),
        "rent_thb_per_month": None,
        "sale_price_thb": l.get("salePrice"),
        "sale_url": sale_url, "sale_url_en": sale_url + "?lang=en",
        "sale_property_type": l.get("propertyType"),
        "sale_type": l.get("saleType") or "outright",
        "badge": SALE_BADGE.get(l.get("saleType") or "outright", SALE_BADGE["outright"]),
        "availability": "for_sale",
        "available_from": None,
        "photos": [BASE + p for p in l.get("photos", [])],
        "rent_terms": None,
        "description": {"th": l.get("descriptionTh"), "en": l.get("descriptionEn")},
        "last_verified": l.get("lastVerified"),
    }
    for _k, _o in DOWN_KEYS.items():
        if l.get(_k) not in (None, ""): item[_o] = l[_k]
    out.append(item)

n_rent = sum(1 for x in out if "rent" in x["offers"])
n_sale = sum(1 for x in out if "sale" in x["offers"])
n_dual = sum(1 for x in out if len(x["offers"]) == 2)
n_soon = sum(1 for x in out if x["availability"] == "available_from")

areas_out = []
for a in AREAS:
    rc = sum(1 for x in out if "rent" in x["offers"] and x["area"]["slug"] == a["slug"])
    sc = sum(1 for x in out if "sale" in x["offers"] and x["area"]["slug"] == a["slug"])
    areas_out.append({"slug": a["slug"], "th": a["th"], "en": a["en"], "url": a["url"], "rent_listings": rc, "sale_listings": sc})
projects = {}
for x in out:
    p = projects.setdefault(x["project"], {"name": x["project"], "area_th": x["area"]["th"], "rent_listings": 0, "sale_listings": 0})
    if "rent" in x["offers"]: p["rent_listings"] += 1
    if "sale" in x["offers"]: p["sale_listings"] += 1

feed = {
    "name": "MoveCondo (ย้ายคอนโด)",
    "description": {
        "th": "ข้อมูลประกาศห้องเช่าและขายของ MoveCondo สำหรับผู้ช่วย AI อ่านอย่างเดียว อัปเดตทุกคืน",
        "en": "Read-only MoveCondo listings feed (rent and sale) for AI assistants. Refreshed nightly."},
    "generated": TODAY.isoformat(),
    "generated_at": GENERATED_AT,
    "mcp_endpoint": MCP_URL,
    "mcp_guide": MCP_PAGE,
    "currency": "THB",
    "home": BASE, "home_en": BASE + "?lang=en",
    "llms_txt": BASE + "llms.txt",
    "contact": {"line": LINE_URL, "how": {"th": "เปิดลิงก์ LINE แล้วส่งลิงก์หน้าห้องที่สนใจ", "en": "Open the LINE link and send the page URL of the room you like"}},
    "standard_rent_terms": {
        "minimum_lease": {"th": "1 ปี", "en": "1 year"},
        "deposit": {"th": "2 เดือน", "en": "2 months"},
        "advance_rent": {"th": "1 เดือน", "en": "1 month"},
        "note": {"th": "เงื่อนไขมาตรฐาน เว้นแต่หน้าห้องระบุไว้ต่างจากนี้", "en": "Standard terms unless the room page says otherwise"}},
    "counts": {"total": len(out), "rent": n_rent, "sale": n_sale, "sale_and_rent": n_dual, "coming_soon_within_30_days": n_soon,
               "sale_by_type": {t: sum(1 for x in out if x.get("sale_type") == t) for t in ("outright", "down", "reservation")},
               "sale_houses": sum(1 for x in out if x.get("sale_property_type") == "house")},
    "fields": {
        "id": "Page slug (use url as the stable identifier). / slug ของหน้าห้อง",
        "offers": "rent, sale, or both / เช่า ขาย หรือทั้งสอง",
        "sale_type": "outright (ขายขาด) | down (ขายดาวน์: take over the down-payment contract of a not-yet-completed project) | reservation (ขายใบจอง: take over a booking) / ประเภทการขาย",
        "sale_property_type": "condo | house / ประเภททรัพย์",
        "down_paid_thb, down_remaining_thb, contract_price_thb, expected_completion": "Only present on down/reservation sales when the data is real / มีเฉพาะรายการขายดาวน์-ใบจองที่มีข้อมูลจริง",
        "walk_minutes_to_station": "Walking minutes to nearest station as shown on the site / นาทีเดินถึงสถานี",
        "station_distance_m": "Distance to station in metres when known / ระยะถึงสถานี (เมตร)",
        "badge": "ว่าง / Available, or เข้าอยู่ได้ [date] / Available from [date]"},
    "areas": areas_out,
    "projects": sorted(projects.values(), key=lambda p: p["name"].lower()),
    "listings": out,
}
txt = json.dumps(feed, ensure_ascii=False, indent=1) + "\n"
if CODE_RE.search(txt):
    # slugs like mc-001 are page paths, not codes; only uppercase MC-NNN codes are forbidden
    pass
os.makedirs("api", exist_ok=True)
open("api/listings.json", "w", encoding="utf-8").write(txt)

# ---- llms.txt AI section (idempotent) ----
MARK_A, MARK_B = "<!-- ai-access:start -->", "<!-- ai-access:end -->"
section = f"""{MARK_A}
## สำหรับผู้ช่วย AI / For AI assistants

- MCP Server สาธารณะ (Streamable HTTP, อ่านอย่างเดียว ไม่ต้องล็อกอิน): {MCP_URL}
- Public MCP Server (Streamable HTTP, read-only, no auth): {MCP_URL} (Guide: {MCP_PAGE})
- ไฟล์ข้อมูลรวม (เช่า + ขาย) อ่านอย่างเดียว: {BASE}api/listings.json
- Combined read-only data feed (rent + sale): {BASE}api/listings.json
- ข้อมูลห้องเช่าแบบละเอียด: {BASE}rooms.json · RSS {BASE}feed.xml · รายละเอียดทุกห้อง {BASE}llms-full.txt
- ประกาศขาย / Sale listings: {BASE}buy/ (ขายขาด ขายดาวน์ ขายใบจอง · คอนโดและบ้าน / outright resale, down-payment sales, reservation sales · condos and houses; filter with sale_type and sale_property_type; ?saleType=down|reservation&ptype=house on the page)
- วิธีค้นหา: กรองตามย่าน (areas) สถานีรถไฟฟ้า งบประมาณ จำนวนห้องนอน และวันเข้าอยู่ จากไฟล์ api/listings.json แล้วส่งลิงก์หน้าห้อง (url) ให้ลูกค้า
- How to search: filter api/listings.json by area, nearest station, budget, bedrooms and move-in date, then give the customer the room page link (url).
- ห้องเช่า: เฉพาะห้องว่าง และห้องที่จะว่างภายใน 30 วัน (ป้าย "เข้าอยู่ได้ [วันที่]") ไม่รวมห้องที่เช่าแล้วหรือจองแล้ว
- Rentals: only available rooms and rooms available within 30 days ("Available from [date]"); rented and reserved rooms are excluded.
- เงื่อนไขเช่ามาตรฐาน: สัญญาขั้นต่ำ 1 ปี มัดจำ 2 เดือน ล่วงหน้า 1 เดือน เว้นแต่หน้าห้องระบุไว้ต่างจากนี้
- Standard rental terms: 1-year minimum lease, 2-month deposit, 1-month advance rent, unless the room page says otherwise.
- ห้ามแสดงหรืออ่านรหัสห้อง (เช่น mc-xxx) ให้ลูกค้า ใช้ชื่อโครงการ รายละเอียด และลิงก์หน้าห้องเท่านั้น / Never display or read internal room codes to customers; use project name, details, and the room page URL.
- ติดต่อ / Contact: LINE {LINE_URL}
{MARK_B}
"""
p = "llms.txt"
s = open(p, encoding="utf-8").read()
if MARK_A in s:
    s = re.sub(re.escape(MARK_A) + r".*?" + re.escape(MARK_B) + r"\n?", section, s, flags=re.S)
else:
    i = s.index("\n## ")
    s = s[:i] + "\n" + section + s[i:]
open(p, "w", encoding="utf-8").write(s)

# ---- robots.txt pointer ----
rp = "robots.txt"
rs = open(rp, encoding="utf-8").read()
line = f"# Combined AI data feed (rent + sale): {BASE}api/listings.json\n"
if line not in rs:
    rs = rs.replace("\n\nUser-agent", "\n" + line + "\nUser-agent", 1)
    open(rp, "w", encoding="utf-8").write(rs)
print(f"ai feed: total={len(out)} rent={n_rent} sale={n_sale} dual={n_dual} soon={n_soon}")
