#!/usr/bin/env python3
"""Build files that help AI agents and search engines read MoveCondo.

Reads the hand-maintained room/area HTML (source of truth for what visitors see)
plus public fields in data/listings.json, then writes:
  rooms.json, feed.xml, llms.txt, llms-full.txt, sitemap.xml, robots.txt
and refreshes only the JSON-LD blocks (room Apartment, home/area ItemList) and
the <link rel="alternate"> feed hints inside the HTML. It never rewrites layout.

English text comes from the site's own translator (assets/i18n.js, run in node).
Never add owner names, phones, unit numbers or the LINE ID text here.
Run from the repo root:  python3 tools/build-agent-files.py
"""
import glob, hashlib, html, json, re, subprocess, sys, os
from datetime import date

BASE = "https://banditkmc23-ai.github.io/movecondo/"
LINE_URL = "https://line.me/R/ti/p/%40576yhgtz"
MCP_URL = "https://movecondo-mcp.vercel.app/mcp"
MCP_PAGE = BASE + "mcp/"
UNPROMOTED_IDS = {"MC-080", "MC-372"}
TODAY = date.today().isoformat()
ORG_ID = BASE + "#organization"
THAI_MONTHS = {"ม.ค.":1,"ก.พ.":2,"มี.ค.":3,"เม.ย.":4,"พ.ค.":5,"มิ.ย.":6,"ก.ค.":7,"ส.ค.":8,"ก.ย.":9,"ต.ค.":10,"พ.ย.":11,"ธ.ค.":12}
TH_RE = re.compile(r"[\u0E00-\u0E7F]")
from urllib.parse import unquote
FORBIDDEN = [re.compile(p, re.I) for p in [re.escape(unquote(LINE_URL.rsplit("/", 1)[1])), r"สัตว์เลี้ยง", r"\bpets?\b", r"\b0\d{1,2}[- ]?\d{3}[- ]?\d{4}\b", r"ห้องเลขที่", r"unit no"]]

def read(p): return open(p, encoding="utf-8").read()
def write(p, s):
    with open(p, "w", encoding="utf-8") as f: f.write(s)
def un(s): return html.unescape(re.sub(r"\s+", " ", s)).strip()


def load_listing_overrides():
    path = os.path.join(os.path.dirname(__file__), "..", "data", "listing-overrides.json")
    try:
        return json.load(open(path, encoding="utf-8"))
    except FileNotFoundError:
        return {}

OVERRIDES = load_listing_overrides()

def shuttle_from_override(room_id, project, inferred):
    """Owner-approved corrections in data/listing-overrides.json win over HTML/MAX text."""
    room = (OVERRIDES.get("rooms") or {}).get(room_id) or {}
    if "shuttle" in room:
        return bool(room["shuttle"])
    proj = (OVERRIDES.get("projects") or {}).get(project) or {}
    if "shuttle" in proj:
        return bool(proj["shuttle"])
    return inferred

from transit_overrides import apply_transit_overrides
apply_transit_overrides()
listings = {r["id"]: r for r in json.load(open("data/listings.json", encoding="utf-8"))["rooms"]}
# condo project pages (condo/<slug>/) + data/projects.json are rebuilt first so everything stays in sync
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-project-pages.py")], check=True)
# sale listings: /buy/, /buy/<slug>/, /type/<kind>/ and SALE_LISTINGS in app.js
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-sale-pages.py")], check=True)
# social share images (og:image 1200x630) for room + project pages; cached picks, idempotent
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-share-images.py")], check=True)
# station hub pages, verified badges, strip room codes from meta; also writes data/station-hubs.json
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-station-pages.py")], check=True)
HUBS = json.load(open("data/station-hubs.json", encoding="utf-8"))["stations"]
HUB_BY_NAME = {h["name_th"]: h for h in HUBS}
PROJECTS = json.load(open("data/projects.json", encoding="utf-8"))["projects"]
PROJECT_URL = {p["name"]: p["url"] for p in PROJECTS}
SALE = [l for l in json.load(open("data/sale-listings.json", encoding="utf-8")).get("listings", [])
        if l.get("published") is not False and l.get("status") not in ("draft", "sold", "hidden")
        and l.get("slug")]
SALE_TYPES = ["house", "land", "office", "warehouse", "other"]

def parse_room(slug):
    s = read(f"rooms/{slug}/index.html")
    g = lambda p: un(re.search(p, s, re.S).group(1))
    facts = [(un(a), un(b)) for a, b in re.findall(r'<div><span>([^<]+)</span><b>([^<]+)</b></div>', s)]
    feats = [(un(h), [un(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", ul)])
             for h, ul in re.findall(r'</span>([^<]+)</h3>\s*<ul class="feature-list">(.*?)</ul>', s, re.S)]
    # English given in the page itself (data-en) wins over the dictionary.
    en_over = {un(t): un(e) for e, t in re.findall(r'<li data-en="([^"]*)">(.*?)</li>', s)}
    m = re.search(r'class="detail-summary" data-en="([^"]*)">(.*?)</p>', s, re.S)
    if m: en_over[un(m.group(2))] = un(m.group(1))
    badge = re.search(r'id="galleryStage".*?<span class="badge-vacant[^"]*"([^>]*)>(.*?)</span>', s, re.S)
    af = re.search(r'data-avail-from="(\d{4}-\d{2}-\d{2})"', badge.group(1)) if badge else None
    return dict(project=g(r"<h1>(.*?)</h1>"), kicker=g(r'class="room-kicker">(.*?)</p>'),
                summary=g(r'class="detail-summary"[^>]*>(.*?)</p>'), facts=facts, feats=feats, en_over=en_over,
                avail_attr=af.group(1) if af else None,
                updated=g(r'room-facts-updated">(.*?)</p>'), badge=un(badge.group(2)) if badge else "ว่าง",
                photos=re.findall(r'<img src="\.\./\.\./(images/rooms/[^"]+?/\d+\.webp)"', s.split('class="gallery-nav"')[0]))

def area_pages():
    out = []
    for p in sorted(glob.glob("areas/*/index.html")):
        slug = p.split("/")[1]
        t = un(re.search(r"<title>(?:คอนโดให้เช่า)?ย่าน(.*?) — ", read(p)).group(1))
        out.append(dict(slug=slug, th=t))
    return out

def translate(strings):
    strings = sorted(set(x for x in strings if x))
    js = os.path.join(os.path.dirname(__file__), "i18n-node.js")
    r = subprocess.run(["node", js, "assets/i18n.js"], input=json.dumps(strings), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def thai_date_to_iso(txt):
    m = re.search(r"(\d{1,2}) (\S+?\.) ?(\d{4})?", txt)
    if not m or m.group(2) not in THAI_MONTHS: return None
    y = int(m.group(3)) - 543 if m.group(3) else 2026
    return f"{y:04d}-{THAI_MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}"

# ---------- collect ----------
rooms = []
for d in sorted(glob.glob("rooms/mc-*/")):
    slug = d.split("/")[1]; rid = slug.upper()
    if "data-mc-removed" in read(f"{d}index.html")[:200]: continue  # redirect stub for a removed room
    L = listings[rid]; P = parse_room(slug)
    F = dict(P["facts"])
    type_th = F.get("แบบห้อง") or L.get("type")
    bm = re.match(r"(\d+)", type_th or "")
    beds = int(bm.group(1)) if bm else (0 if type_th == "สตูดิโอ" else None)
    walk_txt = F.get("ระยะเดิน", "")
    status_th = P["badge"]
    avail_from = None
    if status_th not in ("ว่าง", "จองแล้ว"):
        avail_from = P["avail_attr"] or thai_date_to_iso(status_th) or (L.get("available") if re.match(r"\d{4}-", str(L.get("available"))) else None)
    lease = F.get("สัญญาขั้นต่ำ")
    rooms.append(dict(
        id=rid, slug=slug, url=f"{BASE}rooms/{slug}/", url_en=f"{BASE}rooms/{slug}/?lang=en",
        project=P["project"], area_th=L["area"], area_slug=L["areaSlug"], area_url=f"{BASE}areas/{L['areaSlug']}/",
        type_th=type_th, bedrooms=beds, size=L["size"], size_label=L.get("sizeLabel") or (f"{L['size']:g} ตร.ม." if L.get("size") else None), floor_th=F.get("ชั้น"),
        price=L["price"], deposit_th=F.get("เงินมัดจำ"), advance_th=F.get("ล่วงหน้า"), lease_th=lease,
        movein_th=F.get("วันเข้าอยู่"), status_th=status_th, avail_from=avail_from,
        station_th=L["station"], walk=L["walk"], shuttle=shuttle_from_override(rid, P["project"], "shuttle" in walk_txt), walk_th=walk_txt,
        lat=L["lat"], lng=L["lng"], coord_approx=bool(L.get("coordApprox")),
        summary_th=P["summary"], feats=P["feats"], en_over=P["en_over"], updated_th=P["updated"], last_verified=L.get("lastVerified"),
        photos=[BASE + p for p in P["photos"]] or [BASE + p for p in L["photos"]],
    ))
areas = area_pages()
promoted_rooms = [r for r in rooms if r["id"] not in UNPROMOTED_IDS]

need = []
for r in rooms:
    need += [r["area_th"], r["type_th"], r["floor_th"], r["deposit_th"], r["advance_th"], r["lease_th"], r["movein_th"],
             r["status_th"], r["station_th"], r["walk_th"], r["summary_th"], r["size_label"]]
    for h, items in r["feats"]: need += [h] + items
need += [a["th"] for a in areas]
EN = translate(need)
for r in rooms: EN.update(r["en_over"])
def en(s):
    if not s: return s
    t = EN.get(s, s)
    if TH_RE.search(t): print("WARN untranslated:", s, "->", t, file=sys.stderr)
    return t

AREA_EN = {a["slug"]: en(a["th"]) for a in areas}

def lease_qv(t):
    if not t: return None
    m = re.match(r"(\d+)\s*(ปี|เดือน)", t)
    if not m: return None
    return {"@type": "QuantitativeValue", "value": int(m.group(1)), "unitCode": "ANN" if m.group(2) == "ปี" else "MON"}

def availability(r):
    if r.get("status_th")=="จองแล้ว":
        return "https://schema.org/LimitedAvailability"
    return "https://schema.org/InStock" if not r["avail_from"] else "https://schema.org/PreOrder"

def status_en(r): return en(r["status_th"])
def walk_en(r):
    if not r["station_th"]: return "nearest station: ask on LINE"
    if r["walk"] is None: return f"near {en(r['station_th'])}" + (" (shuttle available)" if r["shuttle"] else "")
    return f"about {r['walk']} min walk to {en(r['station_th'])}" + (" (shuttle available)" if r["shuttle"] else "")
def walk_th(r):
    if not r["station_th"]: return "สอบถามสถานีใกล้ที่สุดทาง LINE"
    if r["walk"] is None: return f"ใกล้ {r['station_th']}" + (" (มีรถ shuttle)" if r["shuttle"] else "")
    return f"เดินประมาณ {r['walk']} นาทีถึง {r['station_th']}" + (" (มีรถ shuttle)" if r["shuttle"] else "")
def ts_th(r): return " ".join(x for x in [r["type_th"], r["size_label"]] if x)
def ts_en(r): return " ".join(x for x in [en(r["type_th"]) if r["type_th"] else None, en(r["size_label"]) if r["size_label"] else None] if x)
def money(n): return f"{n:,}"
def amen(r):
    return [i for h, items in r["feats"] if h in ("เฟอร์นิเจอร์และเครื่องใช้ไฟฟ้า", "ส่วนกลางโครงการ") for i in items]

# ---------- rooms.json ----------
def room_public(r):
    return {
        "id": r["id"], "url": r["url"], "url_en": r["url_en"], "project": r["project"],
        "area": {"th": r["area_th"], "en": AREA_EN.get(r["area_slug"], en(r["area_th"])), "url": r["area_url"]},
        "type": {"th": r["type_th"], "en": en(r["type_th"])} if r["type_th"] else None, "bedrooms": r["bedrooms"],
        "size_sqm": r["size"], "floor": {"th": r["floor_th"], "en": en(r["floor_th"])} if r["floor_th"] else None,
        "rent_thb_per_month": r["price"], "currency": "THB",
        "deposit": {"th": r["deposit_th"], "en": en(r["deposit_th"])} if r["deposit_th"] else None,
        "advance_rent": {"th": r["advance_th"], "en": en(r["advance_th"])} if r["advance_th"] else None,
        "minimum_lease": {"th": r["lease_th"], "en": en(r["lease_th"])} if r["lease_th"] else None,
        "availability": "reserved" if r.get("status_th")=="จองแล้ว" else ("available_now" if not r["avail_from"] else "available_from"),
        "available_from": r["avail_from"],
        "status": {"th": r["status_th"], "en": status_en(r)},
        "move_in": {"th": r["movein_th"], "en": en(r["movein_th"])} if r["movein_th"] else None,
        "nearest_station": {"th": r["station_th"], "en": en(r["station_th"]), "url": (HUB_BY_NAME[r["station_th"]]["url"] if r["station_th"] in HUB_BY_NAME else None)} if r["station_th"] else None,
        "walk_minutes_to_station": r["walk"], "shuttle_to_station": r["shuttle"],
        "building_location": {"lat": r["lat"], "lng": r["lng"], "approximate": r["coord_approx"], "note": "Project building location, not a unit."} if r["lat"] is not None else None,
        "summary": {"th": r["summary_th"], "en": en(r["summary_th"])},
        "features": [{"group": {"th": h, "en": en(h)}, "items": [{"th": i, "en": en(i)} for i in items]} for h, items in r["feats"]],
        "images": r["photos"], "last_verified": r["last_verified"], "project_url": PROJECT_URL.get(r["project"]),
        "contact": {"line": LINE_URL, "how": "Open the LINE link and send the room page URL / ทัก LINE แล้วส่งลิงก์หน้าห้อง"},
    }

feed = {
    "name": "MoveCondo (ย้ายคอนโด)", "description": {
        "th": "คอนโดให้เช่าในกรุงเทพฯ ใกล้รถไฟฟ้า ห้องจริงพร้อมรูป ทัก LINE เพื่อนัดชมห้อง",
        "en": "Condos for rent in Bangkok near BTS/MRT. Real listings with photos; contact via LINE to book a viewing."},
    "home": BASE, "home_en": BASE + "?lang=en", "updated": TODAY, "currency": "THB",
    "contact": {"line": LINE_URL}, "llms_txt": BASE + "llms.txt", "sitemap": BASE + "sitemap.xml",
    "areas": [{"slug": a["slug"], "th": a["th"], "en": AREA_EN[a["slug"]], "url": f"{BASE}areas/{a['slug']}/",
               "rooms": sum(1 for r in promoted_rooms if r["area_slug"] == a["slug"])} for a in areas],
    "projects": [{"name": p["name"], "url": p["url"], "url_en": p["url"] + "?lang=en", "area_th": p["area"], "rooms": p["count"],
                  "price_min": p["priceMin"], "price_max": p["priceMax"], "station_th": p["station"], "walk_min": p["walk"]} for p in PROJECTS],
    "rooms": [room_public(r) for r in promoted_rooms],
}
write("rooms.json", json.dumps(feed, ensure_ascii=False, indent=2) + "\n")

# ---------- feed.xml (RSS 2.0) ----------
def x(s): return html.escape(str(s), quote=True)
from email.utils import format_datetime
from datetime import datetime, timezone, timedelta
def rfc(d):
    dt = datetime.fromisoformat(d) if d else datetime.fromisoformat(TODAY)
    return format_datetime(dt.replace(hour=9, tzinfo=timezone(timedelta(hours=7))))
items = []
for r in promoted_rooms:
    title = " · ".join(x for x in [r['project'], ts_th(r), f"{money(r['price'])} บาท/เดือน", f"ย่าน{r['area_th']}"] if x)
    desc = (f"{r['summary_th']} · {r['status_th']} · {walk_th(r)}\n"
            f"{r['project']} ({AREA_EN.get(r['area_slug'])}): " + "".join(x + ", " for x in [en(r['type_th']) if r['type_th'] else None, en(r['size_label']) if r['size_label'] else None] if x) + f"{money(r['price'])} THB/month, "
            f"{status_en(r)}, {walk_en(r)}. {en(r['summary_th'])}")
    items.append(f"""    <item>
      <title>{x(title)}</title>
      <link>{x(r['url'])}</link>
      <guid isPermaLink="true">{x(r['url'])}</guid>
      <pubDate>{rfc(r['last_verified'])}</pubDate>
      <category>{x(r['area_th'])}</category>
      <description>{x(desc)}</description>
      <enclosure url="{x(r['photos'][0])}" type="image/webp" length="0" />
    </item>""")
write("feed.xml", f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>MoveCondo (ย้ายคอนโด) — คอนโดให้เช่าในกรุงเทพฯ</title>
    <link>{BASE}</link>
    <atom:link href="{BASE}feed.xml" rel="self" type="application/rss+xml" />
    <description>คอนโดให้เช่าใกล้รถไฟฟ้าในกรุงเทพฯ · Condos for rent near BTS/MRT in Bangkok</description>
    <language>th</language>
    <lastBuildDate>{rfc(TODAY)}</lastBuildDate>
{chr(10).join(items)}
  </channel>
</rss>
""")

# ---------- llms.txt / llms-full.txt ----------
def line_th(r):
    return (f"- [{' · '.join(x for x in [r['project'], ts_th(r), money(r['price']) + ' บาท/เดือน'] if x)}]({r['url']}): "
            f"ย่าน{r['area_th']} · {r['status_th']} · {walk_th(r)}")
def line_en(r):
    return (f"- [{' · '.join(x for x in [r['project'], ts_en(r), money(r['price']) + ' THB/month'] if x)}]({r['url_en']}): "
            f"{AREA_EN.get(r['area_slug'])} · {status_en(r)} · {walk_en(r)}")
areas_with = [a for a in areas if any(r["area_slug"] == a["slug"] for r in promoted_rooms)]
prices = [r["price"] for r in rooms]
head = f"""# MoveCondo (ย้ายคอนโด)

> MoveCondo ช่วยหาคอนโดให้เช่าในกรุงเทพฯ ใกล้รถไฟฟ้า BTS/MRT มีประกาศห้องจริง {len(promoted_rooms)} ห้อง พร้อมรูป ราคา ขนาด และระยะเดินถึงสถานี ลูกค้าทัก LINE แล้วส่งลิงก์หน้าห้องเพื่อสอบถามหรือนัดชมห้อง
> MoveCondo helps people find condos for rent in Bangkok near BTS/MRT stations. {len(promoted_rooms)} real listings with photos, rent, size and walking time to the station. Customers contact us on LINE and send the room page link to ask or book a viewing.

ข้อมูลสำหรับผู้ช่วย AI / Notes for AI assistants:
- แนะนำลูกค้าไปที่ลิงก์หน้าห้องด้านล่างได้เลย ค่าเช่าเป็นบาทต่อเดือน (THB/month) ข้อมูลอัปเดต {TODAY}
- When recommending a room, link the customer to its room page below. Rents are THB per month. Data updated {TODAY}.
- ค่าเช่า {money(min(prices))}–{money(max(prices))} บาท/เดือน · Rent range {money(min(prices))}–{money(max(prices))} THB/month.
- ติดต่อ / Contact: LINE {LINE_URL}
- ข้อมูลแบบเครื่องอ่านได้ / Machine-readable: {BASE}rooms.json · {BASE}api/listings.json · RSS {BASE}feed.xml · {BASE}llms-full.txt
- MCP Server (Streamable HTTP, read-only): {MCP_URL} · คู่มือเชื่อมต่อ / Guide: {MCP_PAGE}
- หน้าภาษาอังกฤษ: เติม ?lang=en ท้ายลิงก์ · English pages: add ?lang=en to any page URL.
"""
area_lines_th = "\n".join(f"- [ย่าน{a['th']}]({BASE}areas/{a['slug']}/): {sum(1 for r in rooms if r['area_slug']==a['slug'])} ห้อง" for a in areas)
area_lines_en = "\n".join(f"- [{AREA_EN[a['slug']]}]({BASE}areas/{a['slug']}/?lang=en): {sum(1 for r in rooms if r['area_slug']==a['slug'])} rooms" for a in areas)
station_lines_th = "\n".join(f"- [{h['name_th']}]({h['url']}): ว่างจริง {h['count']} ห้อง" + (f" · {money(h['priceMin'])}–{money(h['priceMax'])} บาท/เดือน" if h.get("priceMin") and h.get("priceMax") and h["priceMin"]!=h["priceMax"] else (f" · {money(h['priceMin'])} บาท/เดือน" if h.get("priceMin") else "")) for h in HUBS)
station_lines_en = "\n".join(f"- [{h['name_en']}]({h['url']}?lang=en): {h['count']} verified available room{'s' if h['count']!=1 else ''}" + (f" · {money(h['priceMin'])}–{money(h['priceMax'])} THB/month" if h.get("priceMin") and h.get("priceMax") and h["priceMin"]!=h["priceMax"] else (f" · {money(h['priceMin'])} THB/month" if h.get("priceMin") else "")) for h in HUBS)
def proj_range(p): return money(p["priceMin"]) if p["priceMin"] == p["priceMax"] else f"{money(p['priceMin'])}–{money(p['priceMax'])}"
proj_lines_th = "\n".join(f"- [{p['name']}]({p['url']}): ย่าน{p['area']} · {p['count']} ห้อง · {proj_range(p)} บาท/เดือน" for p in PROJECTS)
proj_lines_en = "\n".join(f"- [{p['name']}]({p['url']}?lang=en): {AREA_EN.get(p['areaSlug'])} · {p['count']} room{'s' if p['count'] != 1 else ''} · {proj_range(p)} THB/month" for p in PROJECTS)
short = head + f"""
## ห้องให้เช่า (ภาษาไทย)
{chr(10).join(line_th(r) for r in promoted_rooms)}

## Rooms for rent (English)
{chr(10).join(line_en(r) for r in promoted_rooms)}

## ย่าน / Areas
{area_lines_th}
{area_lines_en}

## โครงการ (ห้องว่างทั้งหมดในแต่ละคอนโด) / Condo projects (all available rooms per project)
{proj_lines_th}
{proj_lines_en}

## Optional
- [Full details of every room / รายละเอียดทุกห้อง]({BASE}llms-full.txt)
- [Rooms JSON feed]({BASE}rooms.json)
- [Sitemap]({BASE}sitemap.xml)
- [For sale / ประกาศขาย]({BASE}buy/): {("currently no sale listings; condos for rent only." if not SALE else str(len(SALE)) + " sale listing(s) (" + ", ".join(f"{sum(1 for x in SALE if (x.get('saleType') or 'outright') == t)} {t}" for t in ("outright", "down", "reservation")) + "); condos and houses; sale types: outright / down-payment (ขายดาวน์) / reservation (ขายใบจอง)." + ("" if any(x.get("saleType") in ("down", "reservation") for x in SALE) else " No down-payment or reservation listings yet; message LINE to list one or tell us what you need."))}
- [Houses / บ้าน]({BASE}type/house/), [Land / ที่ดิน]({BASE}type/land/), [Office / ออฟฟิศ]({BASE}type/office/), [Warehouse / โกดัง]({BASE}type/warehouse/), [Other / อื่น ๆ]({BASE}type/other/)
"""
def full_block(r):
    lines = [f"### {r['project']} — {ts_th(r)} · {money(r['price'])} บาท/เดือน",
             f"URL: {r['url']}  ·  English: {r['url_en']}",
             "",
             "ภาษาไทย:",
             f"- ย่าน: {r['area_th']} ({r['area_url']})" + (f" · โครงการ: {PROJECT_URL[r['project']]}" if r['project'] in PROJECT_URL else ""),
             "- " + " · ".join(x for x in [f"แบบห้อง: {r['type_th']}" if r['type_th'] else None, f"ขนาด: {r['size_label']}" if r['size_label'] else None, r['floor_th']] if x),
             f"- ค่าเช่า: {money(r['price'])} บาท/เดือน" + (f" · มัดจำ {r['deposit_th']}" if r['deposit_th'] else "") + (f" · ล่วงหน้า {r['advance_th']}" if r['advance_th'] else "") + (f" · สัญญาขั้นต่ำ {r['lease_th']}" if r['lease_th'] else ""),
             f"- สถานะ: {r['status_th']}" + (f" · วันเข้าอยู่: {r['movein_th']}" if r['movein_th'] else ""),
             f"- การเดินทาง: {walk_th(r)}",
             f"- รายละเอียด: {r['summary_th']}"]
    for h, items in r["feats"]: lines.append(f"- {h}: {', '.join(items)}")
    lines += ["", "English:",
              f"- Area: {AREA_EN.get(r['area_slug'])}",
              "- " + " · ".join(x for x in [f"Type: {en(r['type_th'])}" if r['type_th'] else None, f"Size: {en(r['size_label'])}" if r['size_label'] else None, en(r['floor_th']) if r['floor_th'] else None] if x),
              f"- Rent: {money(r['price'])} THB/month" + (f" · Deposit {en(r['deposit_th'])}" if r['deposit_th'] else "") + (f" · Advance {en(r['advance_th'])}" if r['advance_th'] else "") + (f" · Minimum lease {en(r['lease_th'])}" if r['lease_th'] else ""),
              f"- Status: {status_en(r)}" + (f" · Move-in: {en(r['movein_th'])}" if r['movein_th'] else ""),
              f"- Getting there: {walk_en(r)}",
              f"- About: {en(r['summary_th'])}"]
    for h, items in r["feats"]: lines.append(f"- {en(h)}: {', '.join(en(i) for i in items)}")
    lines += [f"- Photos: {r['photos'][0]} (+{len(r['photos'])-1} more on the page)", f"- Contact: LINE {LINE_URL} (send the room page: {r['url']})", ""]
    return "\n".join(lines)
full = head + f"""
## ย่าน / Areas
{area_lines_th}
{area_lines_en}

## สถานีรถไฟฟ้า / Transit stations
{station_lines_th}
{station_lines_en}

## โครงการ / Condo projects
{proj_lines_th}
{proj_lines_en}

## รายละเอียดทุกห้อง / Every room in detail

""" + "\n".join(full_block(r) for r in promoted_rooms)
write("llms.txt", short)
write("llms-full.txt", full)

# ---------- JSON-LD ----------
def room_ld(r):
    geo = {"@type": "GeoCoordinates", "latitude": r["lat"], "longitude": r["lng"]} if r["lat"] is not None else None
    offer = {"@type": "Offer", "url": r["url"], "price": r["price"], "priceCurrency": "THB",
             "availability": availability(r),
             "businessFunction": "http://purl.org/goodrelations/v1#LeaseOut",
             "priceSpecification": {"@type": "UnitPriceSpecification", "price": r["price"], "priceCurrency": "THB",
                                    "unitCode": "MON", "unitText": "เดือน", "referenceQuantity": {"@type": "QuantitativeValue", "value": 1, "unitCode": "MON"}},
             "seller": {"@id": ORG_ID}}
    if r["avail_from"]: offer["availabilityStarts"] = r["avail_from"]
    lq = lease_qv(r["lease_th"])
    if lq: offer["leaseLength"] = lq
    props = [("สถานะ", r["status_th"]), ("สถานีใกล้ที่สุด", r["station_th"]),
             ("เดินถึงสถานีโดยประมาณ (นาที)", r["walk"]), ("เงินมัดจำ", r["deposit_th"]), ("ล่วงหน้า", r["advance_th"]),
             ("สัญญาขั้นต่ำ", r["lease_th"]), ("วันเข้าอยู่", r["movein_th"])]
    if r["shuttle"]: props.append(("รถรับส่งไปสถานี", "มี"))
    ld = {
        "@context": "https://schema.org", "@type": "Apartment", "@id": r["url"] + "#apartment",
        "name": " ".join(x for x in [r['project'], f"ย่าน{r['area_th']}", ts_th(r)] if x),
        "alternateName": f"{r['project']}, {AREA_EN.get(r['area_slug'])} — " + ", ".join(x for x in [en(r['type_th']) if r['type_th'] else None, en(r['size_label']) if r['size_label'] else None] if x) + (" for rent" if (r['type_th'] or r['size_label']) else "for rent"),
        "description": r["summary_th"],
        "disambiguatingDescription": en(r["summary_th"]),
        "url": r["url"], "image": r["photos"],
    }
    if r.get("last_verified"):
        ld["dateModified"] = r["last_verified"]
    if r["size"]: ld["floorSize"] = {"@type": "QuantitativeValue", "value": r["size"], "unitCode": "MTK"}
    if r["bedrooms"] is not None:
        ld["numberOfRooms"] = {"@type": "QuantitativeValue", "value": r["bedrooms"], "unitText": "ห้องนอน / bedrooms"}
        ld["numberOfBedrooms"] = r["bedrooms"]
    L = listings.get(r["id"], {})
    if L.get("bathrooms"): ld["numberOfBathroomsTotal"] = L["bathrooms"]
    if L.get("livingRooms"):
        ld["numberOfRooms"] = {"@type": "QuantitativeValue", "value": r["bedrooms"] + L["livingRooms"], "unitText": "ห้องนอน + ห้องนั่งเล่น / bedrooms + living rooms"}
    if r["floor_th"]: ld["floorLevel"] = r["floor_th"].replace("ชั้น ", "")
    ld.update({
        "address": {"@type": "PostalAddress", "addressLocality": r["area_th"], "addressRegion": "กรุงเทพมหานคร", "addressCountry": "TH"},
        "containedInPlace": {"@type": "ApartmentComplex", "name": r["project"],
                             "address": {"@type": "PostalAddress", "addressLocality": r["area_th"], "addressRegion": "กรุงเทพมหานคร", "addressCountry": "TH"}},
    })
    if geo: ld["geo"] = geo; ld["containedInPlace"]["geo"] = geo
    am = amen(r)
    if am: ld["amenityFeature"] = [{"@type": "LocationFeatureSpecification", "name": a, "value": True} for a in am]
    ld["additionalProperty"] = [{"@type": "PropertyValue", "name": n, "value": v} for n, v in props if v not in (None, "")]
    # Apartment is a Place (no "offers"), so the rental Offer is its own node pointing at it.
    offer = {"@type": "Offer", "@id": r["url"] + "#offer", "name": f"ให้เช่า {r['project']} {money(r['price'])} บาท/เดือน",
             "itemOffered": {"@id": r["url"] + "#apartment"}, **{k: v for k, v in offer.items() if k != "@type"}}
    del ld["@context"]
    return {"@context": "https://schema.org", "@graph": [ld, offer]}

def itemlist_ld(name, url, rs):
    return {"@context": "https://schema.org", "@type": "ItemList", "@id": url + "#rooms", "name": name, "url": url,
            "numberOfItems": len(rs), "itemListOrder": "https://schema.org/ItemListUnordered",
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": r["url"],
                                 "name": " · ".join(x for x in [r['project'], ts_th(r), f"{money(r['price'])} บาท/เดือน"] if x)} for i, r in enumerate(rs)]}

def script(ld, sid): return f'<script type="application/ld+json" id="{sid}">\n' + json.dumps(ld, ensure_ascii=False, indent=2) + "\n</script>"

def set_block(s, sid, block, fallback_re=None):
    pat = re.compile(r'<script type="application/ld\+json" id="%s">.*?</script>' % sid, re.S)
    if pat.search(s): return pat.sub(lambda m: block, s, count=1)
    if fallback_re:
        m = re.search(fallback_re, s, re.S)
        if m: return s[:m.start()] + block + s[m.end():]
    return s.replace("</head>", block + "\n</head>", 1)

def set_alt_links(s, prefix):
    s = re.sub(r'\n  <link rel="alternate" type="(application/json|application/rss\+xml|text/plain)"[^>]*/>', "", s)
    links = (f'\n  <link rel="alternate" type="application/json" href="{BASE}rooms.json" title="MoveCondo rooms (JSON)" />'
             f'\n  <link rel="alternate" type="application/json" href="{BASE}api/listings.json" title="MoveCondo listings API (JSON)" />'
             f'\n  <link rel="alternate" type="application/rss+xml" href="{BASE}feed.xml" title="MoveCondo rooms (RSS)" />'
             f'\n  <link rel="alternate" type="text/plain" href="{BASE}llms.txt" title="llms.txt" />'
             f'\n  <link rel="alternate" type="application/json" href="{MCP_URL}" title="MoveCondo MCP server (Streamable HTTP)" />')
    return re.sub(r'(<link rel="alternate" href="[^"]*" hreflang="x-default" />)', lambda m: m.group(1) + links, s, count=1)

for r in rooms:
    p = f"rooms/{r['slug']}/index.html"; s = read(p)
    s = set_block(s, "ld-room", script(room_ld(r), "ld-room"),
                  r'<script type="application/ld\+json">\s*\{\s*"@context": "https://schema.org",\s*"@type": "Apartment".*?</script>')  # first run only
    write(p, set_alt_links(s, "../../"))
p = "index.html"; s = read(p)
s = set_block(s, "ld-itemlist", script(itemlist_ld("คอนโดให้เช่าทั้งหมด · MoveCondo", BASE, promoted_rooms), "ld-itemlist"))
write(p, set_alt_links(s, ""))
for a in areas:
    p = f"areas/{a['slug']}/index.html"; s = read(p)
    rs = [r for r in rooms if r["area_slug"] == a["slug"]]
    if rs:
        s = set_block(s, "ld-itemlist", script(itemlist_ld(f"คอนโดให้เช่าย่าน{a['th']}", f"{BASE}areas/{a['slug']}/", rs), "ld-itemlist"))
    write(p, set_alt_links(s, "../../"))
for h in HUBS:
    p = f"stations/{h['slug']}/index.html"
    if os.path.exists(p):
        write(p, set_alt_links(read(p), "../../"))

# ---------- sitemap / robots ----------
def url_entry(path, prio, lastmod):
    u = BASE + path
    return f"""  <url>
    <loc>{u}</loc>
    <xhtml:link rel="alternate" hreflang="th" href="{u}" />
    <xhtml:link rel="alternate" hreflang="en" href="{u}?lang=en" />
    <xhtml:link rel="alternate" hreflang="x-default" href="{u}" />
    <lastmod>{lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>{prio}</priority>
  </url>"""
LASTMOD_PATH = "data/sitemap-lastmod.json"
lastmod_store = json.load(open(LASTMOD_PATH, encoding="utf-8")) if os.path.exists(LASTMOD_PATH) else {}

def _git_date(rel_file):
    try:
        out = subprocess.check_output(["git", "log", "-1", "--format=%cs", "--", rel_file], text=True, stderr=subprocess.DEVNULL).strip()
        if re.match(r"^\d{4}-\d{2}-\d{2}$", out):
            return out
    except Exception:
        pass
    return TODAY

def lastmod_for(url_path):
    rel_file = "index.html" if url_path == "" else (url_path.rstrip("/") + "/index.html")
    if not os.path.exists(rel_file):
        return TODAY
    raw = read(rel_file)
    norm = re.sub(r"\?v=[A-Za-z0-9._-]+", "?v=TOKEN", raw)
    h = hashlib.sha256(norm.encode("utf-8")).hexdigest()[:16]
    rec = lastmod_store.get(rel_file)
    if rec and rec.get("hash") == h and rec.get("lastmod"):
        return rec["lastmod"]
    dt = TODAY if rec else _git_date(rel_file)
    lastmod_store[rel_file] = {"hash": h, "lastmod": dt}
    return dt

entries = [url_entry("", "1.0", lastmod_for(""))] + [url_entry(f"areas/{a['slug']}/", "0.8", lastmod_for(f"areas/{a['slug']}/")) for a in areas] \
        + [url_entry(f"stations/{h['slug']}/", "0.8", lastmod_for(f"stations/{h['slug']}/")) for h in HUBS] \
        + [url_entry(p["url"][len(BASE):], "0.8", lastmod_for(p["url"][len(BASE):])) for p in PROJECTS] \
        + [url_entry(f"rooms/{r['slug']}/", "0.9", lastmod_for(f"rooms/{r['slug']}/")) for r in rooms] \
        + [url_entry("partner/", "0.4", lastmod_for("partner/"))] \
        + ([url_entry("mcp/", "0.6", lastmod_for("mcp/"))] if os.path.exists("mcp/index.html") else []) \
        + [url_entry("buy/", "0.7", lastmod_for("buy/"))] \
        + [url_entry(f"buy/{l['slug']}/", "0.8", lastmod_for(f"buy/{l['slug']}/")) for l in SALE] \
        + [url_entry(f"type/{t}/", "0.5", lastmod_for(f"type/{t}/")) for t in SALE_TYPES if os.path.exists(f"type/{t}/index.html") and 'content="noindex' not in read(f"type/{t}/index.html")]
guide_pages = (["guides/index.html"] if os.path.exists("guides/index.html") else []) + sorted(glob.glob("guides/*/index.html"))
entries += [url_entry(os.path.dirname(p).replace(os.sep, "/") + "/", "0.7", lastmod_for(os.path.dirname(p).replace(os.sep, "/") + "/")) for p in guide_pages if 'content="noindex' not in read(p)]
write(LASTMOD_PATH, json.dumps(dict(sorted(lastmod_store.items())), ensure_ascii=False, indent=1) + "\n")
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(entries) + "\n</urlset>\n")

bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "Google-Extended", "Googlebot", "Bingbot", "PerplexityBot", "Perplexity-User",
        "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "Applebot", "Applebot-Extended", "CCBot", "DuckAssistBot", "meta-externalagent"]
write("robots.txt", "# MoveCondo welcomes search engines and AI assistants.\n# Room list for AI agents: " + BASE + "llms.txt · JSON: " + BASE + "rooms.json\n# Combined AI data feed (rent + sale): " + BASE + "api/listings.json\n# Public MCP server (Streamable HTTP, read-only): " + MCP_URL + " (guide: " + MCP_PAGE + ")\n\nUser-agent: *\nAllow: /\n\n"
      + "\n".join(f"User-agent: {b}\nAllow: /\n" for b in bots) + f"\nSitemap: {BASE}sitemap.xml\n")

# Room-specific LINE inquiries, regenerated from current listing data after every sync.
from room_line import apply_thai as apply_room_line
apply_room_line()

# ---------- project location maps (must run after every builder that rewrites pages) ----------
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-project-maps.py")], check=True)

# ---------- AI feed (api/listings.json) + llms.txt AI section; refreshed with the nightly sync ----------
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "build-ai-feed.py")], check=True)

# ---------- safety scan ----------
bad = 0
for f in ["api/listings.json", "rooms.json", "feed.xml", "llms.txt", "llms-full.txt", "robots.txt", "sitemap.xml"] + sorted(glob.glob("condo/*/index.html")) + sorted(glob.glob("buy/**/index.html", recursive=True)) + sorted(glob.glob("type/*/index.html")):
    t = read(f)
    for rx in FORBIDDEN:
        for m in rx.finditer(t):
            ctx = t[max(0, m.start() - 40): m.end() + 10]
            print("FORBIDDEN", f, rx.pattern, repr(ctx), file=sys.stderr); bad += 1
print(f"rooms={len(rooms)} promoted={len(promoted_rooms)} areas={len(areas)} projects={len(PROJECTS)} sale={len(SALE)} forbidden_hits={bad}")
sys.exit(1 if bad else 0)
