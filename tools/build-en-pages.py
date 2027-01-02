#!/usr/bin/env python3
"""Build static English pages under en/ for MoveCondo.

Covers:
  - Home: en/index.html
  - Areas: en/areas/<slug>/index.html
  - Stations: en/stations/<slug>/index.html
  - Projects: en/condo/<slug>/index.html
  - Live Rooms: en/rooms/mc-NNN/index.html (excludes rented/noindex/redirect stubs)
  - Guides: en/guides/index.html and en/guides/<slug>/index.html
  - Buy pages: en/buy/index.html and en/buy/<slug>/index.html

Features:
  - Reuses the site's existing English translations (assets/i18n.js via tools/i18n-node.js
    plus existing .t-en / data-en text in the HTML). Never invents facts.
  - Writes static English <title>, meta description, OG/Twitter tags, self-canonical,
    and reciprocal hreflang (th, en -> /en/..., x-default) on both Thai and English pages.
  - Updates sitemap.xml with reciprocal /en/ hreflangs and English <url> entries using
    content-hash lastmod from data/sitemap-lastmod.json.
  - Idempotent: safe to run repeatedly; removes stale en/ pages when rooms are removed.

Nightly hook (one line after tools/build-agent-files.py):
  python3 tools/build-en-pages.py
"""
import glob, hashlib, html, json, os, re, shutil, subprocess, sys
from datetime import date
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from bs4 import BeautifulSoup
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
BASE = "https://banditkmc23-ai.github.io/movecondo/"
TODAY = date.today().isoformat()
LASTMOD_PATH = ROOT / "data/sitemap-lastmod.json"

# Exact English metadata for pages whose Thai titles/descriptions aren't in i18n.js verbatim
# (strictly derived from existing on-page English headings/copy — zero invented facts)
GUIDE_EN_META = {
    "guides/index.html": (
        "Bangkok Condo Renting & Area Guides | MoveCondo",
        "Practical guides for renting and buying condos in Bangkok near BTS/MRT, plus neighbourhood guides for Thonglor, Ekkamai, On Nut, Phra Khanong, Phrom Phong, Asok and Rama 9.",
    ),
    "guides/asoke/index.html": (
        "Living in Asok: Restaurants, Malls, Fitness & Spas | MoveCondo",
        "Asok neighbourhood guide near BTS Asok and MRT Sukhumvit: verified restaurants, cafes, malls, fitness and spas, plus available condos for rent.",
    ),
    "guides/ekkamai/index.html": (
        "Living in Ekkamai: Restaurants, Cafes, Fitness & Wellness | MoveCondo",
        "Ekkamai neighbourhood guide near BTS Ekkamai: verified restaurants, cafes, community malls, fitness and spas, plus available condos for rent.",
    ),
    "guides/on-nut/index.html": (
        "Living in On Nut: Restaurants, Supermarkets, Fitness & Cafes | MoveCondo",
        "On Nut neighbourhood guide near BTS On Nut: verified supermarkets, restaurants, cafes, fitness and spas, plus available condos for rent.",
    ),
    "guides/phra-khanong/index.html": (
        "Living in Phra Khanong: Food, Cafes, Fitness & Nightlife | MoveCondo",
        "Phra Khanong neighbourhood guide near BTS Phra Khanong: verified restaurants, W District, cafes and fitness, plus available condos for rent.",
    ),
    "guides/phrom-phong/index.html": (
        "Living in Phrom Phong: EM District, Parks, Dining & Wellness | MoveCondo",
        "Phrom Phong neighbourhood guide near BTS Phrom Phong: EM District malls, Benchasiri Park, dining and wellness, plus available condos for rent.",
    ),
    "guides/rama-9/index.html": (
        "Living in Rama 9: Malls, Dining, Fitness & Work Hub | MoveCondo",
        "Rama 9 neighbourhood guide near MRT Phra Ram 9: Central Rama 9, Jodd Fairs, dining and fitness, plus available condos for rent.",
    ),
    "guides/thonglor/index.html": (
        "Living in Thonglor: Dining, Cafes, Fitness & Wellness | MoveCondo",
        "Thonglor neighbourhood guide near BTS Thong Lo: verified restaurants, cafes, community malls, fitness and spas, plus available condos for rent.",
    ),
    "guides/before-signing-condo-lease/index.html": (
        "What to Check Before Signing a Condo Lease in Bangkok | MoveCondo",
        "Checklist before signing a Bangkok condo lease: room inspection, security deposit, advance rent, utility rates, termination terms and documents to keep.",
    ),
    "guides/condo-lease-template/index.html": (
        "Sample Bilingual Condo Lease Agreement (Thai & English) | MoveCondo",
        "Blank bilingual Thai-English Bangkok condo lease agreement template with furniture inventory and key handover tables, printable and downloadable as Word and PDF.",
    ),
    "guides/condo-outright-down-payment-booking-sale/index.html": (
        "Outright Resale, Down-Payment & Reservation Condo Sales Explained | MoveCondo",
        "Guide to the three condo sale types in Thailand: outright resale, down-payment contract takeover, and booking reservation transfer.",
    ),
    "guides/deposit-advance-rent-one-year-contract/index.html": (
        "Security Deposit, Advance Rent & 1-Year Condo Lease Explained | MoveCondo",
        "How Bangkok condo rental terms work: standard 2-month security deposit, 1-month advance rent, 1-year minimum lease, and how deposits are returned.",
    ),
    "guides/moving-into-bangkok-condo-foreigners/index.html": (
        "Moving Into a Bangkok Condo: A Checklist for Foreigners | MoveCondo",
        "Step-by-step checklist for foreign tenants moving into a Bangkok condo: TM30 reporting, utilities, internet, juristic office rules and move-in inspection.",
    ),
}


AREA_EN_MAP = [
    ("สามย่าน-สีลม", "Sam Yan-Silom"), ("เจริญนคร", "Charoen Nakhon"), ("พระโขนง", "Phra Khanong"),
    ("พร้อมพงษ์", "Phrom Phong"), ("ห้วยขวาง", "Huai Khwang"), ("พระราม 9", "Rama 9"),
    ("พระราม 4", "Rama 4"), ("ทองหล่อ", "Thonglor"), ("อ่อนนุช", "On Nut"),
    ("เอกมัย", "Ekkamai"), ("ชิดลม", "Chit Lom"), ("บางนา", "Bang Na"),
    ("อารีย์", "Ari"), ("อโศก", "Asok"),
    ("ศูนย์การประชุมแห่งชาติสิริกิติ์", "Queen Sirikit National Convention Centre"),
    ("ปุณณวิถี", "Punnawithi"), ("เพลินจิต", "Phloen Chit"), ("ราชดำริ", "Ratchadamri"),
    ("ศาลาแดง", "Sala Daeng"), ("คลองเตย", "Khlong Toei"), ("เพชรบุรี", "Phetchaburi"),
    ("สุขุมวิท", "Sukhumvit"), ("อุดมสุข", "Udom Suk"), ("สุรศักดิ์", "Surasak"),
    ("บางจาก", "Bang Chak"), ("ลุมพินี", "Lumphini"), ("นานา", "Nana"),
    ("รถไฟฟ้าสายสีเหลือง", "Yellow Line"), ("ทาวน์โฮม", "Townhome"), ("บ้านเดี่ยว", "House"),
    ("บ้าน", "House"), ("ให้เช่า", "for Rent"), ("บาท", "THB"), ("เดือน", "month"),
    ("ใกล้", "Near"), ("ย่าน", ""), ("และ", "&"), ("หรือ", "or"),
    ("ขายคอนโดมือสอง", "Condos for Sale"), ("คอนโด", "Condo"), ("เข้าอยู่ได้", "Available from"),
    ("ม.ค.", "Jan"), ("ก.พ.", "Feb"), ("มี.ค.", "Mar"), ("เม.ย.", "Apr"),
    ("พ.ค.", "May"), ("มิ.ย.", "Jun"), ("ก.ค.", "Jul"), ("ส.ค.", "Aug"),
    ("ก.ย.", "Sep"), ("ต.ค.", "Oct"), ("พ.ย.", "Nov"), ("ธ.ค.", "Dec"),
    ("ห้องนอน", "Bed"), ("คอนโดให้เช่าใกล้ ", "Condos for Rent Near "), ("ห้องว่างจริง", "Available Units"), ("ว่างจริง", "Available"), ("ห้องว่าง", "Available"), ("ห้อง", "Units"), ("ที่", "at"), ("ร้านดังและการเดินทาง", "Local Spots & Transit"),
]

HOME_EN_META = (
    "Bangkok Condos for Rent & Resale Near BTS / MRT | MoveCondo",
    "Find verified condos for rent and resale near BTS / MRT in Bangkok. Real available units with photos, clear terms and direct LINE contact.",
)

def read(p): return Path(p).read_text(encoding="utf-8")
def write(p, s):
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    Path(p).write_text(s, encoding="utf-8")

def translate_batch(strings):
    uniq = sorted({s for s in strings if s and isinstance(s, str)})
    if not uniq:
        return {}
    js = ROOT / "tools/i18n-node.js"
    r = subprocess.run(["node", str(js), str(ROOT / "assets/i18n.js")], input=json.dumps(uniq, ensure_ascii=False), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def collect_source_pages():
    pages = ["index.html"]
    pages += sorted(glob.glob("areas/*/index.html"))
    pages += sorted(glob.glob("stations/*/index.html"))
    pages += sorted(glob.glob("condo/*/index.html"))
    for p in sorted(glob.glob("rooms/mc-*/index.html")):
        head = read(p)[:1200]
        if 'content="noindex' in head or "data-mc-removed" in head:
            continue
        pages.append(p)
    if os.path.exists("guides/index.html"):
        pages.append("guides/index.html")
    for p in sorted(glob.glob("guides/*/index.html")):
        if 'content="noindex' not in read(p)[:1200]:
            pages.append(p)
    if os.path.exists("buy/index.html"):
        pages.append("buy/index.html")
    for p in sorted(glob.glob("buy/*/index.html")):
        if 'content="noindex' not in read(p)[:1200]:
            pages.append(p)
    return pages

def url_path_of(rel):
    if rel == "index.html":
        return ""
    if rel.endswith("/index.html"):
        return rel[:-10]
    return rel

def build_en_meta(rel, th_title, th_desc, tr):
    if rel == "index.html":
        return HOME_EN_META
    if rel in GUIDE_EN_META:
        return GUIDE_EN_META[rel]
    en_t = tr.get(th_title, th_title)
    en_d = tr.get(th_desc, th_desc)
    # Polish common short Thai fragments in room/area/buy titles that i18n.js leaves
    repls = [
        ("คอนโดให้เช่าย่าน", "Condos for Rent in "),
        ("คอนโดให้เช่า", "Condos for Rent"),
        ("ร้านดังและการเดินทาง", "Local Spots & Transit"),
        ("1 นอน", "1 Bed"),
        ("2 นอน", "2 Bed"),
        ("3 นอน", "3 Bed"),
        ("4 นอน", "4 Bed"),
        ("สตูดิโอ", "Studio"),
        ("ดูเพล็กซ์", "Duplex"),
        ("ตร.ม.", "sq.m."),
        ("บ./ด.", "THB/mo"),
        ("บาท/เดือน", "THB/month"),
        ("เช่า ", "Rent "),
        ("จองแล้ว", "Reserved"),
        ("ขาย / เช่า", "Sale / Rent"),
        ("ขายดาวน์", "Down-Payment Sale"),
        ("ขายใบจอง", "Reservation Sale"),
        ("ขาย ", "For Sale "),
        ("ชั้น ", "Floor "),
        ("ห้องว่าง", "Available"),
        ("ห้อง", "Units"),
        ("ย่าน", ""),
        ("ใกล้ ", "Near "),
        ("เดินประมาณ ", "About "),
        ("ประมาณ ", "About "),
        ("นาทีถึง ", "min to "),
        ("ว่าง", "Available"),
        ("พร้อมเข้าอยู่", "Ready to move in"),
        ("สระว่ายน้ำ", "Pool"),
        ("ฟิตเนส", "Gym"),
        ("สถานี ", "Station "),
    ]
    all_repls = sorted(AREA_EN_MAP + repls, key=lambda kv: -len(kv[0]))
    for a, b in all_repls:
        en_t = en_t.replace(a, b)
        en_d = en_d.replace(a, b)
    en_t = re.sub(r"\s+", " ", en_t).strip()
    en_d = re.sub(r"\s+", " ", en_d).strip()
    return en_t, en_d

def update_thai_hreflang(rel, th_url, en_url):
    s = read(rel)
    new_s = re.sub(
        r'(<link rel="alternate" href=")[^"]*(" hreflang="en" ?/?>)',
        lambda m: m.group(1) + en_url + m.group(2),
        s,
        count=1,
    )
    if new_s != s:
        write(rel, new_s)

def rewrite_rel_url(val, th_page_url, en_rel_dir, en_set):
    if not val or val.startswith(("http://", "https://", "mailto:", "tel:", "javascript:", "data:", "#")):
        return val
    m = re.match(r"^([^?#]*)(.*)$", val)
    path_part, tail = m.group(1), m.group(2)
    if not path_part:
        return val
    resolved = urljoin(th_page_url, path_part)
    sp = urlsplit(resolved)
    if sp.netloc != "banditkmc23-ai.github.io" or not sp.path.startswith("/movecondo/"):
        return val
    target_rel = unquote(sp.path[len("/movecondo/"):])
    target_file = (target_rel + "index.html") if (target_rel == "" or target_rel.endswith("/")) else target_rel
    if target_file in en_set:
        return val
    rel_out = os.path.relpath(target_rel or ".", en_rel_dir).replace(os.sep, "/")
    if target_rel.endswith("/") and not rel_out.endswith("/"):
        rel_out += "/"
    return rel_out + tail

def convert_to_en(rel, tr, en_set):
    th_path = url_path_of(rel)
    th_url = BASE + th_path
    en_url = BASE + "en/" + th_path
    s = read(rel)

    # Extract Thai title & desc
    mt = re.search(r"<title>(.*?)</title>", s, re.S)
    th_title = html.unescape(mt.group(1).strip()) if mt else "MoveCondo"
    md = re.search(r'<meta name="description" content="([^"]*)"', s)
    th_desc = html.unescape(md.group(1).strip()) if md else ""
    en_title, en_desc = build_en_meta(rel, th_title, th_desc, tr)
    esc_t = html.escape(en_title, quote=True)
    esc_d = html.escape(en_desc, quote=True)

    # 1. <html lang="en" class="mc-en">
    s = re.sub(r'<html\b[^>]*>', '<html lang="en" class="mc-en">', s, count=1)

    # 2. Title, description, OG, Twitter, canonical, hreflang
    s = re.sub(r"<title>.*?</title>", f"<title>{esc_t}</title>", s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*"', lambda m: m.group(1) + esc_d + '"', s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*"', lambda m: m.group(1) + esc_t + '"', s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*"', lambda m: m.group(1) + esc_d + '"', s, count=1)
    s = re.sub(r'(<meta name="twitter:title" content=")[^"]*"', lambda m: m.group(1) + esc_t + '"', s, count=1)
    s = re.sub(r'(<meta name="twitter:description" content=")[^"]*"', lambda m: m.group(1) + esc_d + '"', s, count=1)
    s = re.sub(r'(<meta property="og:locale" content=")[^"]*"', lambda m: m.group(1) + 'en_US"', s, count=1)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*"', lambda m: m.group(1) + en_url + '"', s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*"', lambda m: m.group(1) + en_url + '"', s, count=1)
    s = re.sub(r'(<link rel="alternate" href=")[^"]*(" hreflang="th" ?/?>)', lambda m: m.group(1) + th_url + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="alternate" href=")[^"]*(" hreflang="en" ?/?>)', lambda m: m.group(1) + en_url + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="alternate" href=")[^"]*(" hreflang="x-default" ?/?>)', lambda m: m.group(1) + th_url + m.group(2), s, count=1)

    # 3. Update JSON-LD inLanguage and page-level self URL
    s = s.replace('"inLanguage": "th"', '"inLanguage": "en"')
    s = s.replace(f'"url": "{th_url}"', f'"url": "{en_url}"')

    # 4. Rewrite relative href/src attributes (and srcset) for the extra en/ directory depth
    en_rel_dir = os.path.dirname("en/" + rel) or "en"
    def attr_sub(m):
        attr, q, val = m.group(1), m.group(2), m.group(3)
        return f"{attr}={q}{rewrite_rel_url(val, th_url, en_rel_dir, en_set)}{q}"

    s = re.sub(r'\b(href|src)=(")([^"]*)"', attr_sub, s)
    s = re.sub(r"\b(href|src)=(')([^']*)'", attr_sub, s)

    # 5. Pre-translate key visible text elements (room-kicker, detail-summary, crumbs, h1) if they have data-en or match i18n.js
    def tr_tag(m):
        open_t, inner, close_t = m.group(1), m.group(2), m.group(3)
        # If tag has data-en="...", use it directly
        de = re.search(r'data-en="([^"]+)"', open_t)
        if de:
            return open_t + de.group(1) + close_t
        if '<' in inner:
            return m.group(0)  # Translate nested elements individually.
        txt = html.unescape(inner).strip()
        if txt in tr and tr[txt] != txt:
            return open_t + html.escape(tr[txt]) + close_t
        return m.group(0)

    s = re.sub(r'(<p class="detail-summary"[^>]*>)(.*?)(</p>)', tr_tag, s, flags=re.S)
    s = re.sub(r'(<li data-en="[^"]*">)(.*?)(</li>)', tr_tag, s, flags=re.S)

    return s

# Tokenize without reserializing the document, preserving scripts, comments and markup.
HTML_TOKEN = re.compile(
    r"<!--.*?-->|<script\b[^>]*>.*?<\/script\s*>|<style\b[^>]*>.*?</style\s*>"
    r"|<![^>]*>|</?[A-Za-z][\w:-]*(?:\"[^\"]*\"|'[^']*'|[^>\"'])*>",
    re.S | re.I,
)
THAI_TEXT = re.compile(r"[\u0E01-\u0E3A\u0E40-\u0E5B]")
VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

def body_text_segments(s):
    """Return translatable text and attribute spans in a generated English page."""
    stack = []
    pos = 0
    in_body = False
    segments = []

    def add_text(start, end):
        raw = s[start:end]
        if not in_body or not THAI_TEXT.search(raw):
            return
        if any(tag in ("script", "style", "template", "textarea") or protected for tag, protected in stack):
            return
        core = html.unescape(raw).strip()
        segments.append((start, end, core, False))

    for m in HTML_TOKEN.finditer(s):
        add_text(pos, m.start())
        pos = m.end()
        token = m.group(0)
        if token.startswith("<!"):
            continue
        mt = re.match(r"<(/?)([A-Za-z][\w:-]*)", token)
        if not mt:
            continue
        closing, tag = bool(mt.group(1)), mt.group(2).lower()
        if tag in ("script", "style"):
            continue
        if tag == "body":
            in_body = not closing
        if closing:
            for i in range(len(stack) - 1, -1, -1):
                if stack[i][0] == tag:
                    del stack[i:]
                    break
            continue
        cm = re.search(r"""\bclass\s*=\s*["']([^"']*)["']""", token)
        classes = cm.group(1).split() if cm else []
        protected = bool({"t-th", "lang-toggle"} & set(classes)) or bool(re.search(r"""\bid\s*=\s*["']lease-contract["']""", token))
        if in_body and not protected and not any(f for _, f in stack):
            for attr in re.finditer(r"""\s(placeholder|alt|aria-label|title)\s*=\s*(?P<q>["'])(?P<v>.*?)(?P=q)""", token, re.S):
                core = html.unescape(attr.group("v")).strip()
                if THAI_TEXT.search(core):
                    segments.append((m.start() + attr.start("v"), m.start() + attr.end("v"), core, True))
        if tag not in VOID_TAGS and not token.endswith("/>"):
            stack.append((tag, protected))
    add_text(pos, len(s))
    return segments

def apply_body_translations(s, tr):
    out = []
    pos = 0
    for start, end, core, is_attr in body_text_segments(s):
        translated = tr.get(core, core)
        if translated == core:
            continue
        raw = s[start:end]
        if is_attr:
            value = html.escape(translated, quote=True)
        else:
            lead = raw[:len(raw) - len(raw.lstrip())]
            trail = raw[len(raw.rstrip()):]
            value = lead + html.escape(translated, quote=False) + trail
        out.extend((s[pos:start], value))
        pos = end
    out.append(s[pos:])
    return "".join(out)

def update_sitemap(en_pages):
    sm_path = ROOT / "sitemap.xml"
    lastmod_store = json.loads(LASTMOD_PATH.read_text(encoding="utf-8")) if LASTMOD_PATH.exists() else {}

    def lastmod_of(rel_file):
        p = ROOT / rel_file
        if not p.exists():
            return TODAY
        norm = re.sub(r"\?v=[A-Za-z0-9._-]+", "?v=TOKEN", p.read_text(encoding="utf-8"))
        h = hashlib.sha256(norm.encode("utf-8")).hexdigest()[:16]
        rec = lastmod_store.get(rel_file)
        if rec and rec.get("hash") == h and rec.get("lastmod"):
            return rec["lastmod"]
        lastmod_store[rel_file] = {"hash": h, "lastmod": TODAY}
        return TODAY

    tree = ET.parse(sm_path)
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9", "x": "http://www.w3.org/1999/xhtml"}
    en_url_paths = {url_path_of(rel) for rel in en_pages}

    existing_th = []
    for u in tree.findall("s:url", ns):
        loc = u.findtext("s:loc", namespaces=ns)
        if not loc or "/movecondo/en/" in loc:
            continue
        rel_path = loc[len(BASE):] if loc.startswith(BASE) else ""
        lm = u.findtext("s:lastmod", namespaces=ns) or TODAY
        cf = u.findtext("s:changefreq", namespaces=ns) or "weekly"
        pr = u.findtext("s:priority", namespaces=ns) or "0.7"
        existing_th.append((rel_path, lm, cf, pr))

    def fmt_entry(loc, th_u, en_u, lm, cf, pr):
        return (
            f"  <url>\n"
            f"    <loc>{loc}</loc>\n"
            f'    <xhtml:link rel="alternate" hreflang="th" href="{th_u}" />\n'
            f'    <xhtml:link rel="alternate" hreflang="en" href="{en_u}" />\n'
            f'    <xhtml:link rel="alternate" hreflang="x-default" href="{th_u}" />\n'
            f"    <lastmod>{lm}</lastmod>\n"
            f"    <changefreq>{cf}</changefreq>\n"
            f"    <priority>{pr}</priority>\n"
            f"  </url>"
        )

    out_entries = []
    for rel_path, lm, cf, pr in existing_th:
        th_u = BASE + rel_path
        if rel_path in en_url_paths:
            en_u = BASE + "en/" + rel_path
            out_entries.append(fmt_entry(th_u, th_u, en_u, lm, cf, pr))
            en_rel_file = "en/index.html" if rel_path == "" else ("en/" + rel_path.rstrip("/") + "/index.html")
            en_lm = lastmod_of(en_rel_file)
            out_entries.append(fmt_entry(en_u, th_u, en_u, en_lm, cf, pr))
        else:
            out_entries.append(fmt_entry(th_u, th_u, th_u + "?lang=en", lm, cf, pr))

    sm_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(out_entries)
        + "\n</urlset>\n"
    )
    write(sm_path, sm_xml)
    write(LASTMOD_PATH, json.dumps(dict(sorted(lastmod_store.items())), ensure_ascii=False, indent=1) + "\n")
    return len(out_entries)

def main():
    pages = collect_source_pages()
    en_set = set(pages)

    # Collect all strings to batch-translate once with node + assets/i18n.js
    need = []
    for rel in pages:
        s = read(rel)
        mt = re.search(r"<title>(.*?)</title>", s, re.S)
        if mt: need.append(html.unescape(mt.group(1).strip()))
        md = re.search(r'<meta name="description" content="([^"]*)"', s)
        if md: need.append(html.unescape(md.group(1).strip()))
        ms = re.search(r'<p class="detail-summary"[^>]*>(.*?)</p>', s, re.S)
        if ms: need.append(html.unescape(ms.group(1).strip()))
    tr = translate_batch(need)

    # Build en/ pages & update reciprocal hreflang on Thai pages
    expected_en_files = set()
    converted = {}
    for rel in pages:
        th_path = url_path_of(rel)
        th_url = BASE + th_path
        en_url = BASE + "en/" + th_path
        update_thai_hreflang(rel, th_url, en_url)
        converted[rel] = convert_to_en(rel, tr, en_set)

    body_tr = translate_batch(core for content in converted.values()
                              for _, _, core, _ in body_text_segments(content))
    i18n_version = hashlib.sha256((ROOT / "assets/i18n.js").read_bytes()).hexdigest()[:12]
    for rel, content in converted.items():
        en_rel = "en/" + rel
        content = apply_body_translations(content, body_tr)
        content = re.sub(r"(assets/i18n\.js)\?v=[^\"']+", lambda m: m.group(1) + "?v=" + i18n_version, content)
        write(en_rel, content)
        expected_en_files.add(en_rel)

    # Remove stale files under en/ if any rooms were removed
    removed = 0
    en_root = ROOT / "en"
    if en_root.exists():
        for p in sorted(en_root.rglob("*.html")):
            rel_p = str(p.relative_to(ROOT))
            if rel_p not in expected_en_files:
                p.unlink()
                removed += 1
        # prune empty dirs
        for d in sorted(en_root.rglob("*"), reverse=True):
            if d.is_dir() and not any(d.iterdir()):
                d.rmdir()

    total_sm = update_sitemap(pages)
    print(f"build-en-pages: generated={len(expected_en_files)} removed_stale={removed} sitemap_urls={total_sm}")

if __name__ == "__main__":
    main()
