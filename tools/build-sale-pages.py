#!/usr/bin/env python3
"""Build /buy/ and /type/<kind>/ pages from data/sale-listings.json.

Also writes public sale fields into assets/app.js as `const SALE_LISTINGS = ...`
so the homepage Buy tab can suggest real sale listings (or show the empty state).

Never invent listings. An empty listings array yields empty-state pages only.
Never print owner names, phones, unit numbers, room codes, or the LINE ID text.
Run from the repo root:  python3 tools/build-sale-pages.py
"""
from __future__ import annotations
import html, json, os, re, shutil, sys
from datetime import date, datetime
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

BASE = "https://banditkmc23-ai.github.io/movecondo/"
import urllib.parse
LINE_URL = "https://line.me/R/ti/p/%40576yhgtz"
LINE_OA_MSG = "https://line.me/R/oaMessage/%40576yhgtz/?"
ASSET_V = "20270103h10"
I18N_CSS_V = "20261112i1"
CAROUSEL_V = "20270103h10"
ADS_V = "20261118r4"
STATS_V = "20261130s1"
PROPERTY_TYPES = ("condo", "house", "land", "office", "warehouse", "other")
SALE_TYPES = ("outright", "down", "reservation")
SALE_TYPE_TH = {"outright": "ขายขาด", "down": "ขายดาวน์", "reservation": "ขายใบจอง"}
SALE_TYPE_EN = {"outright": "Resale (outright)", "down": "Down-payment sale", "reservation": "Reservation sale"}
SALE_TYPE_BADGE_EN = {"down": "Down-payment sale", "reservation": "Reservation sale"}
SALE_TYPE_HELP_TH = {
    "down": "ผู้ซื้อเข้ารับช่วงสัญญาจองซื้อและผ่อนดาวน์ต่อจากเจ้าของเดิม สำหรับโครงการที่ยังสร้างไม่เสร็จ",
    "reservation": "ผู้ซื้อรับโอนสิทธิ์ใบจองซื้อ ก่อนทำสัญญาจะซื้อจะขายกับโครงการ",
}
SALE_TYPE_HELP_EN = {
    "down": "The buyer takes over the purchase contract and keeps paying the instalments of the original buyer, for a project not yet completed.",
    "reservation": "The buyer takes over the reservation (booking) right, before the sale-and-purchase contract is signed with the developer.",
}
DOWN_FIELDS = ("downPaid", "downRemaining", "contractPrice", "expectedCompletion")
TYPE_TH = {"condo": "คอนโด", "house": "บ้าน", "land": "ที่ดิน", "office": "ออฟฟิศ", "warehouse": "โกดัง", "other": "อื่น ๆ"}
TYPE_EN = {"condo": "Condo", "house": "House", "land": "Land", "office": "Office", "warehouse": "Warehouse", "other": "Other"}
TYPE_SCHEMA = {
    "condo": "Apartment",
    "house": "House",
    "land": "LandPlot",  # fallback handled below if needed
    "office": "Office",
    "warehouse": "Warehouse",  # may not exist; use Place
    "other": "Accommodation",
}
# schema.org-safe types
TYPE_SCHEMA = {
    "condo": "Apartment",
    "house": "House",
    "land": "Plot",
    "office": "Office",
    "warehouse": "Place",
    "other": "Accommodation",
}
THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
FORBIDDEN = [re.compile(p, re.I) for p in [
    re.escape(unquote(LINE_URL.rsplit("/", 1)[1])),
    r"สัตว์เลี้ยง", r"\bpets?\b",
    r"\b0\d{1,2}[- ]?\d{3}[- ]?\d{4}\b",
    r"ห้องเลขที่", r"unit no",
]]
LINE_SVG = '<svg class="ic-line" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20 5H4a2 2 0 00-2 2v9a2 2 0 002 2h3.2L11 21v-3h9a2 2 0 002-2V7a2 2 0 00-2-2z"/></svg>'

TYPE_ICONS = {
  "condo": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3.5" width="12" height="17" rx="1.2"/><path d="M10 20.5v-4h4v4"/><path d="M9 8h1.6M13.4 8H15M9 11.5h1.6M13.4 11.5H15M9 15h1.6M13.4 15H15"/></svg>',
  "house": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5L12 4l8 7.5"/><path d="M6.5 10.2V20h11V10.2"/><path d="M10 20v-5.5h4V20"/></svg>',
  "land": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M4.5 19l3.2-8.2 3.3 4.2 3.6-7.5L20 19"/><path d="M8 11.2c0-1.4.9-2.5 1.6-2.5S11.2 9.8 11.2 11.2c0 1.5-1.6 3.3-1.6 3.3S8 12.7 8 11.2z"/></svg>',
  "office": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="1.2"/><path d="M11 21v-3.2h2V21"/><path d="M8.3 7.2h1.5M14.2 7.2h1.5M8.3 10.8h1.5M14.2 10.8h1.5M8.3 14.4h1.5M14.2 14.4h1.5"/></svg>',
  "warehouse": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 4l9 6.5V20H3V10.5z"/><path d="M3 10.5h18"/><path d="M9.5 20v-6h5v6"/></svg>',
  "other": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/></svg>',
}

def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()

def write(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)

def esc(s):
    return html.escape(str(s), quote=True)

def money(n):
    return f"฿{int(n):,}"

def size_label(n, lang="th"):
    if n is None or n == "":
        return None
    num = float(n)
    if num == int(num):
        s = str(int(num))
    else:
        s = f"{num:.2f}".rstrip("0").rstrip(".")
    return f"{s} ตร.ม." if lang == "th" else f"{s} sq.m."

def beds_label(n, lang="th"):
    if n is None or n == "":
        return None
    try:
        n = int(n)
    except (TypeError, ValueError):
        return str(n)
    if n == 0:
        return "สตูดิโอ" if lang == "th" else "Studio"
    if lang == "th":
        return f"{n} ห้องนอน"
    return "1 bedroom" if n == 1 else f"{n} bedrooms"

def floor_label(v, lang="th"):
    if v is None or str(v).strip() == "":
        return None
    v = str(v).strip()
    if lang == "th":
        return v if v.startswith("ชั้น") else f"ชั้น {v}"
    return v if v.lower().startswith("floor") else f"Floor {v}"

def dist_label(m, station, lang="th"):
    if m is None or not station:
        return station or None
    m = int(m)
    if lang == "th":
        return f"{m:,} ม. ถึง {station}"
    return f"{m:,} m to {station}"

def thai_date(iso):
    try:
        d = datetime.strptime(str(iso)[:10], "%Y-%m-%d").date()
    except ValueError:
        return None
    return f"{d.day} {THAI_MONTHS[d.month-1]} {d.year + 543}"

def en_date(iso):
    try:
        d = datetime.strptime(str(iso)[:10], "%Y-%m-%d").date()
    except ValueError:
        return None
    return d.strftime("%-d %b %Y")

def photo_src(path, rel):
    path = str(path).lstrip("/")
    return rel + path

def thumb_src(path, rel):
    path = str(path).lstrip("/")
    root, ext = os.path.splitext(path)
    th = root + "-th" + ext
    if os.path.exists(th):
        return rel + th
    return rel + path

def scan_forbidden(text, where):
    bad = []
    for rx in FORBIDDEN:
        for m in rx.finditer(text):
            ctx = text[max(0, m.start()-30):m.end()+10]
            bad.append((where, rx.pattern, ctx))
    return bad

def load_rentals():
    """Published rental rooms with a real rent price, keyed by slug (mc-001)."""
    out = {}
    path = "data/listings.json"
    if not os.path.exists(path):
        return out
    for r in json.load(open(path, encoding="utf-8")).get("rooms") or []:
        slug = str(r.get("slug") or r.get("id") or "").strip().lower()
        try:
            price = int(r.get("price"))
        except (TypeError, ValueError):
            price = 0
        if slug and price > 0 and os.path.exists(f"rooms/{slug}/index.html"):
            out[slug] = r
    return out

def is_dual(l):
    return bool(l.get("rentRoomSlug") and l.get("rentPrice"))

def sale_badge_html(l):
    if l.get("saleWithTenant"):
        return '<span class="badge-vacant badge-sale-tenant"><span class="t-th">ขายพร้อมผู้เช่า</span><span class="t-en">Sold with tenant</span></span>'
    if l.get("saleType") in ("down", "reservation"):
        st = l["saleType"]
        return f'<span class="badge-vacant badge-sale badge-sale-{st}"><span class="t-th">{SALE_TYPE_TH[st]}</span><span class="t-en">{SALE_TYPE_BADGE_EN[st]}</span></span>'
    if is_dual(l):
        return dual_badge_html()
    return '<span class="badge-vacant badge-sale">ขาย</span>'

def dual_badge_html():
    return '<span class="badge-vacant badge-sale-rent"><span class="t-th">ขาย / เช่า</span><span class="t-en">Sale / Rent</span></span>'

def dual_price_html(sale_price, rent_price):
    return (
        f'<div class="price price-dual">'
        f'<div class="price-sale">{money(sale_price)} <small><span class="t-th">ขาย</span><span class="t-en">Sale</span></small></div>'
        f'<div class="price-rent">{int(rent_price):,} <span class="t-th">บาท/เดือน</span><span class="t-en">THB/month</span></div>'
        f'</div>'
    )

TRANSFER_ITEMS = (
    ("transferFee", "ค่าธรรมเนียมการโอน", "Transfer fee"),
    ("specificBusinessTax", "ภาษีธุรกิจเฉพาะ", "Specific business tax"),
    ("stampDuty", "ค่าอากรแสตมป์", "Stamp duty"),
    ("withholdingTax", "ภาษีหัก ณ ที่จ่าย", "Withholding tax"),
)


def parse_cost_split(obj, loc, errors):
    if not isinstance(obj, dict):
        errors.append(f"{loc} must be an object with a buyer/seller percent or a THB amount")
        return None
    out = {}
    for src, dest in (("buyerPercent", "buyerPercent"), ("sellerPercent", "sellerPercent")):
        if obj.get(src) in (None, ""):
            continue
        try:
            v = float(obj[src])
        except (TypeError, ValueError):
            errors.append(f"{loc}.{src} must be a number")
            continue
        if v < 0 or v > 100:
            errors.append(f"{loc}.{src} must be between 0 and 100")
            continue
        out[dest] = int(v) if v == int(v) else v
    for src, dest in (("buyerBaht", "buyerBaht"), ("sellerBaht", "sellerBaht"),
                      ("buyerAmount", "buyerBaht"), ("sellerAmount", "sellerBaht")):
        if obj.get(src) in (None, ""):
            continue
        try:
            v = int(obj[src])
        except (TypeError, ValueError):
            errors.append(f"{loc}.{src} must be a whole number in THB")
            continue
        if v < 0:
            errors.append(f"{loc}.{src} must be 0 or more")
            continue
        out[dest] = v
    unknown = set(obj) - {"buyerPercent", "sellerPercent", "buyerBaht", "sellerBaht", "buyerAmount", "sellerAmount"}
    if unknown:
        errors.append(f"{loc} has unknown keys {sorted(unknown)}; allowed: buyerPercent, sellerPercent, buyerBaht, sellerBaht")
    if not any(k in out for k in ("buyerPercent", "sellerPercent", "buyerBaht", "sellerBaht")):
        errors.append(f"{loc} needs a buyer/seller percent or THB amount. Do not invent figures.")
        return None
    return out


def parse_transfer_costs(raw, loc, errors):
    if raw in (None, "", {}):
        return None
    if not isinstance(raw, dict):
        errors.append(f"{loc} must be an object")
        return None
    out = {}
    allowed = {k for k, _, _ in TRANSFER_ITEMS} | {"note", "noteEn"}
    unknown = set(raw) - allowed
    if unknown:
        errors.append(f"{loc} has unknown keys {sorted(unknown)}")
    for key, _th, _en in TRANSFER_ITEMS:
        if raw.get(key) in (None, ""):
            continue
        item = parse_cost_split(raw[key], f"{loc}.{key}", errors)
        if item:
            out[key] = item
    for k in ("note", "noteEn"):
        if raw.get(k) not in (None, ""):
            out[k] = str(raw[k]).strip()
            errors.extend(f"{loc}.{k}: forbidden {pat} in {ctx!r}" for pat, ctx in ((e[1], e[2]) for e in scan_forbidden(out[k], k)))
    if not out:
        errors.append(f"{loc} is empty. Omit the field if there is no owner-provided split.")
        return None
    return out


def split_label_html(item):
    parts_th, parts_en = [], []
    if "buyerPercent" in item:
        parts_th.append(f"ผู้ซื้อ {item['buyerPercent']}%")
        parts_en.append(f"Buyer {item['buyerPercent']}%")
    if "buyerBaht" in item:
        baht = money(item["buyerBaht"])
        if "buyerPercent" in item:
            parts_th[-1] += f" ({baht})"
            parts_en[-1] += f" ({baht})"
        else:
            parts_th.append(f"ผู้ซื้อ {baht}")
            parts_en.append(f"Buyer {baht}")
    if "sellerPercent" in item:
        parts_th.append(f"ผู้ขาย {item['sellerPercent']}%")
        parts_en.append(f"Seller {item['sellerPercent']}%")
    if "sellerBaht" in item:
        baht = money(item["sellerBaht"])
        if "sellerPercent" in item:
            parts_th[-1] += f" ({baht})"
            parts_en[-1] += f" ({baht})"
        else:
            parts_th.append(f"ผู้ขาย {baht}")
            parts_en.append(f"Seller {baht}")
    return " · ".join(parts_th), " · ".join(parts_en)


def transfer_costs_html(l):
    costs = l.get("transferCosts")
    if not costs:
        return ""
    rows = []
    for key, th, en in TRANSFER_ITEMS:
        item = costs.get(key)
        if not item:
            continue
        th_l, en_l = split_label_html(item)
        rows.append(
            f'<div class="transfer-row"><dt><span class="t-th">{th}</span><span class="t-en">{en}</span></dt>'
            f'<dd><span class="t-th">{th_l}</span><span class="t-en">{en_l}</span></dd></div>'
        )
    note = ""
    if costs.get("note") or costs.get("noteEn"):
        nth = esc(costs.get("note") or costs.get("noteEn"))
        nen = esc(costs.get("noteEn") or costs.get("note"))
        note = f'<p class="transfer-note"><span class="t-th">{nth}</span><span class="t-en">{nen}</span></p>'
    if not rows and not note:
        return ""
    body = f"<dl>{''.join(rows)}</dl>" if rows else ""
    return (
        '<section class="transfer-costs" id="transfer-costs">'
        '<h2><span class="t-th">ค่าใช้จ่ายในการโอน</span><span class="t-en">Transfer costs</span></h2>'
        f"{body}{note}</section>"
    )


def parse_sale_with_tenant(l, loc, errors):
    flag = l.get("saleWithTenant")
    if flag in (None, "", False, 0, "false", "False"):
        return False, None, None
    if flag not in (True, 1, "true", "True", "yes"):
        errors.append(f"{loc}.saleWithTenant must be true or false")
        return False, None, None
    end = l.get("leaseEndDate")
    if end not in (None, ""):
        end = str(end).strip()
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", end):
            errors.append(f"{loc}.leaseEndDate must be YYYY-MM-DD")
            end = None
    else:
        end = None
    rent = l.get("currentRentPerMonth")
    if rent not in (None, ""):
        try:
            rent = int(rent)
        except (TypeError, ValueError):
            errors.append(f"{loc}.currentRentPerMonth must be a monthly rent in THB")
            rent = None
        else:
            if rent <= 0:
                errors.append(f"{loc}.currentRentPerMonth must be a real monthly rent, not zero")
                rent = None
    else:
        rent = None
    return True, end, rent


def load_listings():
    rentals = load_rentals()
    raw = json.load(open("data/sale-listings.json", encoding="utf-8"))
    if not isinstance(raw, dict) or "listings" not in raw:
        sys.exit("data/sale-listings.json must be an object with a 'listings' array")
    out = []
    errors = []
    slugs = set()
    for i, l in enumerate(raw.get("listings") or []):
        loc = f"listings[{i}]"
        if not isinstance(l, dict):
            errors.append(f"{loc} must be an object"); continue
        if l.get("published") is False or l.get("status") in ("draft", "sold", "hidden"):
            continue
        slug = str(l.get("slug") or "").strip()
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            errors.append(f"{loc}.slug must be lowercase letters, numbers and hyphens (got {slug!r})"); continue
        if slug in slugs:
            errors.append(f"{loc}.slug {slug!r} is duplicated"); continue
        slugs.add(slug)
        ptype = l.get("propertyType")
        if ptype not in PROPERTY_TYPES:
            errors.append(f"{loc}.propertyType must be one of {PROPERTY_TYPES}"); continue
        required = ["project", "area", "salePrice", "photos", "descriptionTh", "descriptionEn", "lastVerified"]
        for k in required:
            if l.get(k) in (None, "", []):
                errors.append(f"{loc}.{k} is required")
        try:
            price = int(l.get("salePrice"))
            if price <= 0:
                raise ValueError
        except (TypeError, ValueError):
            errors.append(f"{loc}.salePrice must be a positive integer (THB)")
            price = 0
        photos = l.get("photos") or []
        if not isinstance(photos, list) or not photos:
            errors.append(f"{loc}.photos must be a non-empty array of paths under images/sale/")
        else:
            for p in photos:
                if not str(p).startswith("images/sale/"):
                    errors.append(f"{loc}.photos path must start with images/sale/ (got {p!r})")
                elif not os.path.exists(p):
                    errors.append(f"{loc}.photos file missing: {p}")
        try:
            datetime.strptime(str(l.get("lastVerified") or "")[:10], "%Y-%m-%d")
        except ValueError:
            errors.append(f"{loc}.lastVerified must be YYYY-MM-DD")
        size = l.get("size")
        if size not in (None, ""):
            try:
                size = float(size)
            except (TypeError, ValueError):
                errors.append(f"{loc}.size must be a number (sqm)"); size = None
        else:
            size = None
        dist = l.get("stationDistanceM")
        if dist not in (None, ""):
            try:
                dist = int(dist)
            except (TypeError, ValueError):
                errors.append(f"{loc}.stationDistanceM must be an integer (metres)"); dist = None
        else:
            dist = None
        beds = l.get("bedrooms")
        if beds not in (None, ""):
            try:
                beds = int(beds)
            except (TypeError, ValueError):
                errors.append(f"{loc}.bedrooms must be an integer (0 = studio)"); beds = None
        else:
            beds = None
        stype = l.get("saleType") or "outright"
        if stype not in SALE_TYPES:
            errors.append(f"{loc}.saleType must be one of {SALE_TYPES} (got {stype!r})"); stype = "outright"
        down_vals = {}
        for dk in DOWN_FIELDS:
            dv = l.get(dk)
            if dv in (None, ""):
                continue
            if stype == "outright":
                errors.append(f"{loc}.{dk} is only for saleType down/reservation"); continue
            if dk == "expectedCompletion":
                if not re.fullmatch(r"\d{4}-\d{2}(-\d{2})?", str(dv)):
                    errors.append(f"{loc}.expectedCompletion must be YYYY-MM or YYYY-MM-DD")
                else:
                    down_vals[dk] = str(dv)
            else:
                try:
                    iv = int(dv)
                    if iv < 0:
                        raise ValueError
                    down_vals[dk] = iv
                except (TypeError, ValueError):
                    errors.append(f"{loc}.{dk} must be a non-negative integer (THB)")
        row = {
            "slug": slug,
            "propertyType": ptype,
            "saleType": stype,
            "project": str(l["project"]).strip() if l.get("project") else "",
            "area": str(l.get("area") or "").strip(),
            "areaSlug": str(l.get("areaSlug") or "").strip() or None,
            "areaEn": str(l.get("areaEn") or "").strip() or None,
            "station": str(l.get("station") or "").strip() or None,
            "stationEn": str(l.get("stationEn") or "").strip() or None,
            "stationDistanceM": dist,
            "bedrooms": beds,
            "bathrooms": l.get("bathrooms"),
            "size": size,
            "salePrice": price,
            "floor": (str(l["floor"]).strip() if l.get("floor") not in (None, "") else None),
            "photos": [str(p) for p in photos],
            "descriptionTh": str(l.get("descriptionTh") or "").strip(),
            "descriptionEn": str(l.get("descriptionEn") or "").strip(),
            "lastVerified": str(l.get("lastVerified") or "")[:10],
            "lat": l.get("lat"),
            "lng": l.get("lng"),
        }
        if row["bathrooms"] not in (None, ""):
            try:
                row["bathrooms"] = int(row["bathrooms"])
            except (TypeError, ValueError):
                errors.append(f"{loc}.bathrooms must be an integer"); row["bathrooms"] = None
        else:
            row["bathrooms"] = None
        for field in ("project", "area", "descriptionTh", "descriptionEn", "floor", "station"):
            if row.get(field):
                errors.extend(f"{loc}.{field}: forbidden {pat} in {ctx!r}" for pat, ctx in ((e[1], e[2]) for e in scan_forbidden(row[field], field)))
        row.update(down_vals)
        row["rentRoomSlug"] = None
        row["rentPrice"] = None
        rs = l.get("rentRoomSlug")
        if rs not in (None, ""):
            slug = str(rs).strip().lower()
            if not re.fullmatch(r"mc-\d{3,}", slug):
                errors.append(f"{loc}.rentRoomSlug must be a rental slug like mc-001 (got {rs!r})")
            elif slug not in rentals:
                errors.append(f"{loc}.rentRoomSlug {slug!r} does not match a published rental room that has a rent price. Do not invent a price; only link a room that is already listed for rent.")
            else:
                row["rentRoomSlug"] = slug
                row["rentPrice"] = int(rentals[slug]["price"])
        tenant, lease_end, cur_rent = parse_sale_with_tenant(l, loc, errors)
        row["saleWithTenant"] = tenant
        row["leaseEndDate"] = lease_end
        row["currentRentPerMonth"] = cur_rent
        if "transferCosts" in l and l.get("transferCosts") not in (None, ""):
            row["transferCosts"] = parse_transfer_costs(l.get("transferCosts"), f"{loc}.transferCosts", errors)
        else:
            row["transferCosts"] = None
        out.append(row)
    seen_rent = {}
    for i, row in enumerate(out):
        rs = row.get("rentRoomSlug")
        if not rs:
            continue
        if rs in seen_rent:
            errors.append(
                f"listings[{i}].rentRoomSlug {rs!r} is already used by another sale listing. "
                "One rental room can be linked from only one sale listing."
            )
        seen_rent[rs] = i
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(1)
    return out

def public_fields(l):
    keys = ("slug", "propertyType", "saleType", "downPaid", "downRemaining", "contractPrice", "expectedCompletion", "project", "area", "areaSlug", "station", "stationDistanceM", "bedrooms", "size", "salePrice", "floor", "rentRoomSlug", "rentPrice", "photos", "saleWithTenant", "leaseEndDate", "currentRentPerMonth")
    out = {k: l[k] for k in keys if l.get(k) not in (None, "", False, [])}
    return out

def type_cats_nav(rel, intent="rent", current=None):
    items = []
    for tid in PROPERTY_TYPES:
        if intent == "buy":
            href = f"{rel}buy/" if tid == "condo" else f"{rel}type/{tid}/?intent=buy"
        else:
            href = f"{rel}#listings" if tid == "condo" else f"{rel}type/{tid}/"
        on = " on" if current == tid else ""
        if intent == "rent" and tid == "condo" and not current:
            on = " on"
        items.append(f'<a class="type-cat{on}" href="{href}" data-type="{tid}"><span class="type-cat-icon">{TYPE_ICONS[tid]}</span><span class="type-cat-label"><span class="t-th">{TYPE_TH[tid]}</span><span class="t-en">{TYPE_EN[tid]}</span></span></a>')
    return f'<nav class="type-cats" aria-label="ประเภทอสังหาริมทรัพย์">{"".join(items)}</nav>'

def page_shell(rel, title, desc, path, body_class, main, extra_head="", og_image=None, scripts=None, jsonld=None, robots="index,follow"):
    url = BASE + path
    og = og_image or (BASE + "images/og-view.jpg")
    default_og_meta = ""
    default_twitter_meta = ""
    if og == BASE + "images/og-view.jpg":
        default_alt = 'MoveCondo — คอนโดที่ใช่ ในราคาที่ชอบ พร้อมวิวเมืองกรุงเทพฯ ในเวลากลางวัน'
        default_og_meta = '\n  <meta property="og:image:type" content="image/jpeg" />\n  <meta property="og:image:alt" content="' + esc(default_alt) + '" />'
        default_twitter_meta = '\n  <meta name="twitter:image:alt" content="' + esc(default_alt) + '" />'
    ld = ""
    if jsonld:
        blocks = jsonld if isinstance(jsonld, list) else [jsonld]
        ld = "".join(f'  <script type="application/ld+json">\n{json.dumps(b, ensure_ascii=False, indent=2)}\n  </script>\n' for b in blocks)
    script_tags = scripts if scripts is not None else [
        f'<script src="{rel}assets/i18n.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/stats.js?v={STATS_V}" defer></script>',
        f'<script src="{rel}assets/app.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/desktop-g.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/ads.js?v={ADS_V}" defer></script>',
    ]
    return f'''<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <style id="mc-dg-wait-style">html.mc-dg-wait{{background:#fff!important}}html.mc-dg-wait body{{opacity:0!important}}</style><script id="mc-dg-wait-js">(function(){{var d=document.documentElement;d.classList.add('mc-dg-wait');var t=setTimeout(show,1500);function show(){{clearTimeout(t);d.classList.remove('mc-dg-wait');var s=document.getElementById('mc-dg-wait-style');if(s)s.remove();}}window.__mcDgShow=show;window.addEventListener('error',function(e){{var x=e.target;if(x&&x.tagName==='SCRIPT'&&/assets\/(app|desktop-g)\.js/.test(x.src||''))show();}},true);}})();</script>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}" />
  <meta name="robots" content="{robots}" />
  <meta name="theme-color" content="#B9532F" />
  <link rel="canonical" href="{url}" />
  <link rel="alternate" href="{url}" hreflang="th" />
  <link rel="alternate" href="{url}?lang=en" hreflang="en" />
  <link rel="alternate" href="{url}" hreflang="x-default" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="th_TH" />
  <meta property="og:site_name" content="MoveCondo" />
  <meta property="og:title" content="{esc(title)}" />
  <meta property="og:description" content="{esc(desc)}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{esc(og)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />{default_og_meta}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{esc(title)}" />
  <meta name="twitter:description" content="{esc(desc)}" />
  <meta name="twitter:image" content="{esc(og)}" />{default_twitter_meta}
  <link rel="icon" href="{rel}favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="{rel}favicon.ico" sizes="32x32" />
  <link rel="apple-touch-icon" href="{rel}apple-touch-icon.png" />
  <link rel="manifest" href="{rel}site.webmanifest" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{rel}assets/styles.css?v={ASSET_V}" />
  <link rel="stylesheet" href="{rel}assets/i18n.css?v={I18N_CSS_V}" />
  <script>(function(){{try{{var q=new URLSearchParams(location.search).get("lang"),l=(q==="en"||q==="th")?q:localStorage.getItem("mc-lang");if(l==="en"){{var d=document.documentElement;d.lang="en";d.className+=" mc-en mc-i18n-wait";setTimeout(function(){{d.classList.remove("mc-i18n-wait")}},2500)}}}}catch(e){{}}}})();</script>
  {extra_head}
{ld}</head>
<body class="{body_class}">
  <a class="skip" href="#main">ข้ามไปยังเนื้อหา</a>
  <header class="app">
    <div class="app-inner">
      <a class="brand" href="{rel}" aria-label="MoveCondo ย้ายคอนโด · หาคอนโดเช่าที่ใช่">
        <div class="logo" aria-hidden="true">M</div>
        <div class="brand-text">
          <b>MoveCondo</b>
          <span>ย้ายคอนโด · หาคอนโดเช่าที่ใช่</span>
        </div>
      </a>
      <nav class="main" aria-label="หลัก">
        <a href="{rel}" data-nav="home">หน้าแรก</a>
        <a href="{rel}#/match" data-nav="match">จับคู่ห้อง</a>
        <a href="{rel}#areas" data-nav="areas">สำรวจย่าน</a>
        <a href="{rel}partner/" data-nav="partner">Partner</a>
      </nav>
      <div class="header-cta">
        <div class="lang-toggle" role="group" aria-label="ภาษา / Language" data-i18n-skip><a href="?lang=th" data-lang="th" lang="th" class="on" aria-current="true">TH</a><a href="?lang=en" data-lang="en" lang="en">EN</a></div>
        <a class="btn btn-sm btn-line-text" href="{LINE_URL}" target="_blank" rel="noopener noreferrer">{LINE_SVG} LINE</a>
        <a class="btn btn-sm btn-primary" href="{rel}#/match">เริ่มจับคู่ห้อง</a>
      </div>
    </div>
  </header>
  <main id="main" data-i18n-skip>
{main}
  </main>
  <footer class="site">
    <div class="wrap">
      <div>
        <b>MoveCondo</b> · ย้ายคอนโด<br />
        หาคอนโดเช่าที่ใช่ในกรุงเทพฯ
      </div>
      <nav class="foot-links" aria-label="ลิงก์เพิ่มเติม"><a href="{rel}partner/">ร่วมเป็น Partner</a><a href="{LINE_URL}" target="_blank" rel="noopener noreferrer">LINE</a></nav>
    </div>
  </footer>
  {"".join(script_tags)}
</body>
</html>
'''

def empty_block(h1_th, h1_en, lead_th, lead_en, rel, buy_h1_th=None, buy_h1_en=None, buy_lead_th=None, buy_lead_en=None, icon="other"):
    buy_attrs = ""
    if buy_h1_th:
        buy_attrs = (
            f' data-empty-buy-h1-th="{esc(buy_h1_th)}" data-empty-buy-h1-en="{esc(buy_h1_en)}"'
            f' data-empty-buy-lead-th="{esc(buy_lead_th)}" data-empty-buy-lead-en="{esc(buy_lead_en)}"'
        )
    return f'''    <div class="empty-listing" data-empty-state{buy_attrs}>
      <div class="empty-listing-icon">{TYPE_ICONS.get(icon, TYPE_ICONS["other"])}</div>
      <h1 data-empty-h1><span class="t-th">{esc(h1_th)}</span><span class="t-en">{esc(h1_en)}</span></h1>
      <p class="lead" data-empty-lead><span class="t-th">{esc(lead_th)}</span><span class="t-en">{esc(lead_en)}</span></p>
      <p class="lead" data-sale-filter-q hidden></p>
      <div class="empty-listing-actions">
        <a class="btn btn-lg btn-line" href="{LINE_URL}" target="_blank" rel="noopener noreferrer">{LINE_SVG} <span class="t-th">ทัก LINE เพื่อลงประกาศ</span><span class="t-en">Message us on LINE to list a property</span></a>
        <a class="btn btn-lg btn-ghost" href="{rel}partner/"><span class="t-th">ร่วมเป็น Partner</span><span class="t-en">Become a Partner</span></a>
        <a class="btn btn-lg btn-primary" href="{rel}"><span class="t-th">ดูคอนโดเช่าทั้งหมด</span><span class="t-en">See all rental condos</span></a>
      </div>
    </div>
    <script>
    (function(){{
      var p = new URLSearchParams(location.search);
      var root = document.querySelector("[data-empty-state]");
      if(!root) return;
      if(p.get("intent")==="buy" && root.getAttribute("data-empty-buy-h1-th")){{
        var h = root.querySelector("[data-empty-h1]");
        var l = root.querySelector("[data-empty-lead]");
        if(h) h.innerHTML = '<span class="t-th">'+root.getAttribute("data-empty-buy-h1-th")+'</span><span class="t-en">'+root.getAttribute("data-empty-buy-h1-en")+'</span>';
        if(l) l.innerHTML = '<span class="t-th">'+root.getAttribute("data-empty-buy-lead-th")+'</span><span class="t-en">'+root.getAttribute("data-empty-buy-lead-en")+'</span>';
      }}
      var q = (p.get("q")||"").trim();
      if(!q) return;
      var el = root.querySelector("[data-sale-filter-q]");
      if(!el) return;
      function esc(s){{return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}}
      el.hidden = false;
      el.innerHTML = '<span class="t-th">ไม่พบประกาศขายสำหรับ «'+esc(q)+'»</span><span class="t-en">No sale listings yet for “'+esc(q)+'”</span>';
    }})();
    </script>'''

def card_html(l, rel):
    href = f"{rel}buy/{esc(l['slug'])}/"
    photos = l["photos"]
    slides = "".join(
        f'<figure class="card-slide"><img src="{photo_src(p, rel)}" alt="{esc(l["project"])} ย่าน{esc(l["area"])} ภาพที่ {i+1}" width="800" height="450" loading="lazy" decoding="async" draggable="false"></figure>'
        for i, p in enumerate(photos)
    )
    dots = ""
    if len(photos) > 1:
        dots = '<div class="card-dots">' + "".join(
            f'<button type="button" class="card-dot{" on" if i==0 else ""}" aria-label="ภาพที่ {i+1}" aria-current="{"true" if i==0 else "false"}"></button>'
            for i in range(len(photos))
        ) + "</div>"
    meta_th = " · ".join(x for x in [
        l["area"],
        beds_label(l["bedrooms"], "th"),
        size_label(l["size"], "th"),
        dist_label(l["stationDistanceM"], l["station"], "th"),
    ] if x)
    meta_en = " · ".join(x for x in [
        l.get("areaEn") or l["area"],
        beds_label(l["bedrooms"], "en"),
        size_label(l["size"], "en"),
        dist_label(l["stationDistanceM"], l.get("stationEn") or l["station"], "en"),
    ] if x)
    hay = " ".join(str(x) for x in [l["project"], l["area"], l.get("areaEn"), l["station"], l.get("stationEn"), l["propertyType"], l["floor"], l["size"], l["bedrooms"], SALE_TYPE_TH[l["saleType"]], SALE_TYPE_EN[l["saleType"]], TYPE_TH[l["propertyType"]]] if x)
    if l["propertyType"] != "condo":
        meta_th = TYPE_TH[l["propertyType"]] + " · " + meta_th
        meta_en = TYPE_EN[l["propertyType"]] + " · " + meta_en
    return f'''  <article class="card" data-sale-card data-search="{esc(hay)}" data-type="{esc(l["propertyType"])}" data-sale-type="{esc(l["saleType"])}">
<div class="card-slider" data-card-slider>
  <a class="card-track" draggable="false" href="{href}" aria-label="ดูประกาศขาย {esc(l["project"])}">{slides}</a>
  {sale_badge_html(l)}
  {dots}
</div>
<a class="card-body" href="{href}">
  <h3>{esc(l["project"])}</h3>
  {dual_price_html(l["salePrice"], l["rentPrice"]) if is_dual(l) else f'<div class="price">{money(l["salePrice"])}</div>'}
  <div class="meta"><span class="t-th">{esc(meta_th)}</span><span class="t-en">{esc(meta_en)}</span></div>
</a>
  {f'<a class="dual-cross" href="{rel}rooms/{esc(l["rentRoomSlug"])}/"><span class="t-th">ดูประกาศเช่า</span><span class="t-en">See the rental listing</span></a>' if is_dual(l) else ""}
  </article>'''

def filter_script():
    return '''    <script>
    (function(){
      var params = new URLSearchParams(location.search);
      var q = (params.get("q")||"").trim().toLowerCase();
      var cards = document.querySelectorAll("[data-sale-card]");
      if(!cards.length) return;
      var st = params.get("saleType") || "all";
      var pt = params.get("ptype") || "all";
      var empty = document.querySelector("[data-sale-none]");
      var grid = document.querySelector("[data-sale-grid] .grid");
      var count = document.querySelector("[data-sale-count]");
      var chips = document.querySelectorAll("[data-sale-filters] [data-sale-filter]");
      var msgs = {
        down: ["ยังไม่มีรายการขายดาวน์","No down-payment sales listed yet","หากคุณมีสิทธิ์ผ่อนดาวน์ที่อยากขายต่อ หรืออยากได้ห้องขายดาวน์ ทัก LINE เพื่อฝากขายหรือแจ้งความต้องการได้เลย","If you have a down-payment position to sell, or want to buy one, message us on LINE to list it or tell us what you need."],
        reservation: ["ยังไม่มีรายการขายใบจอง","No reservation sales listed yet","หากคุณมีใบจองที่อยากขายต่อ หรืออยากได้ใบจอง ทัก LINE เพื่อฝากขายหรือแจ้งความต้องการได้เลย","If you have a reservation to resell, or want to buy one, message us on LINE to list it or tell us what you need."],
        other: ["ไม่พบประกาศที่ตรงกับตัวกรอง","No listings match these filters","ลองเปลี่ยนตัวกรอง หรือทัก LINE เพื่อแจ้งความต้องการ เราจะช่วยหาให้","Try other filters, or message us on LINE with what you need and we will look for it."]
      };
      function apply(){
        var shown = 0;
        cards.forEach(function(c){
          var hay = (c.getAttribute("data-search")||"").toLowerCase();
          var on = (!q || hay.indexOf(q) !== -1)
            && (st === "all" || c.getAttribute("data-sale-type") === st)
            && (pt === "all" || c.getAttribute("data-type") === pt);
          c.hidden = !on;
          if(on) shown++;
        });
        if(grid) grid.hidden = shown === 0;
        if(empty){
          empty.hidden = shown !== 0;
          if(shown === 0){
            var m = (!q && (st === "down" || st === "reservation") && pt === "all") ? msgs[st] : msgs.other;
            var h = empty.querySelector("[data-none-h]"), l = empty.querySelector("[data-none-lead]");
            if(q){
              if(h) h.innerHTML = '<span class="t-th">ไม่พบประกาศขายที่ตรงกับคำค้นหา</span><span class="t-en">No sale listings match your search</span>';
              if(l) l.hidden = true;
            } else {
              if(h) h.innerHTML = '<span class="t-th">'+m[0]+'</span><span class="t-en">'+m[1]+'</span>';
              if(l){ l.hidden = false; l.innerHTML = '<span class="t-th">'+m[2]+'</span><span class="t-en">'+m[3]+'</span>'; }
            }
          }
        }
        if(count){
          var filtered = q || st !== "all" || pt !== "all";
          if(q){
            count.innerHTML = shown
              ? '<span class="t-th">พบ '+shown+' ประกาศขาย</span><span class="t-en">'+shown+' sale listing'+(shown===1?"":"s")+'</span>'
              : '<span class="t-th">ไม่พบประกาศขายสำหรับ «'+count.getAttribute("data-q")+'»</span><span class="t-en">No sale listings match “'+count.getAttribute("data-q")+'”</span>';
          } else if(filtered){
            count.innerHTML = '<span class="t-th">'+shown+' ประกาศขาย</span><span class="t-en">'+shown+' sale listing'+(shown===1?"":"s")+'</span>';
          }
        }
        chips.forEach(function(b){
          var f = b.getAttribute("data-sale-filter"), v = b.getAttribute("data-value");
          var on = (f === "saleType" ? st : pt) === v;
          b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
      chips.forEach(function(b){
        b.addEventListener("click", function(){
          var f = b.getAttribute("data-sale-filter"), v = b.getAttribute("data-value");
          if(f === "saleType") st = v; else pt = v;
          var u = new URLSearchParams(location.search);
          if(st === "all") u.delete("saleType"); else u.set("saleType", st);
          if(pt === "all") u.delete("ptype"); else u.set("ptype", pt);
          var qs = u.toString();
          try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch(e){}
          apply();
        });
      });
      apply();
    })();
    </script>'''

def listings_section(listings, rel, eyebrow_th, eyebrow_en, h2_th, h2_en, empty_html, filters_html="", heading_tag="h2"):
    if not listings:
        return empty_html
    cards = "\n".join(card_html(l, rel) for l in listings)
    n = len(listings)
    return f'''    <div class="section" data-sale-grid id="listings">
      <div class="section-head">
        <div>
          <div class="eyebrow"><span class="t-th">{esc(eyebrow_th)}</span><span class="t-en">{esc(eyebrow_en)}</span></div>
          <{heading_tag}><span class="t-th">{esc(h2_th)}</span><span class="t-en">{esc(h2_en)}</span></{heading_tag}>
          <p data-sale-count data-q="">{n} <span class="t-th">ประกาศขาย</span><span class="t-en">sale listing{"s" if n != 1 else ""}</span></p>
        </div>
      </div>
      {filters_html}
      <div class="grid">
{cards}
      </div>
    </div>
    <div class="empty-listing" data-sale-none hidden>
      <div class="empty-listing-icon">{TYPE_ICONS["other"]}</div>
      <h2 data-none-h><span class="t-th">ไม่พบประกาศขายที่ตรงกับคำค้นหา</span><span class="t-en">No sale listings match your search</span></h2>
      <p class="lead" data-none-lead hidden></p>
      <div class="empty-listing-actions">
        <a class="btn btn-lg btn-ghost" href="{rel}buy/"><span class="t-th">ดูประกาศขายทั้งหมด</span><span class="t-en">See all sale listings</span></a>
        <a class="btn btn-lg btn-line" href="{LINE_URL}" target="_blank" rel="noopener noreferrer">{LINE_SVG} <span class="t-th">ทัก LINE เพื่อลงประกาศ</span><span class="t-en">Message us on LINE to list a property</span></a>
      </div>
    </div>
{filter_script()}'''

def filter_bar_html(listings):
    def cnt(key, val):
        return sum(1 for x in listings if x[key] == val)
    def chip(f, v, th, en, n):
        return (f'<button type="button" class="chip{" on" if v == "all" else ""}" data-sale-filter="{f}" data-value="{v}" aria-pressed="{"true" if v == "all" else "false"}">'
                f'<span class="t-th">{th}</span><span class="t-en">{en}</span> <span class="chip-n">{n}</span></button>')
    n = len(listings)
    st = "".join([chip("saleType", "all", "ทั้งหมด", "All", n)] + [chip("saleType", k, SALE_TYPE_TH[k], {"outright": "Resale", "down": "Down-payment", "reservation": "Reservation"}[k], cnt("saleType", k)) for k in SALE_TYPES])
    pt = "".join([chip("ptype", "all", "ทั้งหมด", "All", n)] + [chip("ptype", k, TYPE_TH[k], TYPE_EN[k], cnt("propertyType", k)) for k in ("condo", "house")])
    return (
        '<div class="sale-filters" data-sale-filters>'
        '<div class="sale-filter-row" role="group" aria-label="ประเภทการขาย / Sale type">'
        '<span class="sale-filter-label"><span class="t-th">ประเภทการขาย</span><span class="t-en">Sale type</span></span>' + st + '</div>'
        '<div class="sale-filter-row" role="group" aria-label="ประเภททรัพย์ / Property type">'
        '<span class="sale-filter-label"><span class="t-th">ประเภททรัพย์</span><span class="t-en">Property</span></span>' + pt + '</div>'
        '</div>'
    )

def buy_index(listings):
    rel = "../"
    path = "buy/"
    title = "ขายคอนโด บ้าน ขายดาวน์ ขายใบจอง ใกล้ BTS / MRT กรุงเทพฯ | MoveCondo"
    desc = "ประกาศขายคอนโดและบ้านใกล้ BTS / MRT ในกรุงเทพฯ ทั้งขายขาด ขายดาวน์ และขายใบจอง ทักไลน์ได้เลย" if listings else "ตอนนี้ MoveCondo ยังไม่มีประกาศขายคอนโดมือสอง หากมีคอนโด บ้าน หรือที่ดินที่อยากลงขาย ทัก LINE ได้เลย"
    crumbs = f"""    <nav class="crumbs" aria-label="เส้นทาง"><a href="{rel}"><span class="t-th">หน้าแรก</span><span class="t-en">Home</span></a> <span aria-hidden="true">/</span> <span><span class="t-th">ขายคอนโด / บ้าน</span><span class="t-en">Condos &amp; houses for sale</span></span></nav>"""
    intro = (
        '    <header class="page-intro">'
        '<h1><span class="t-th">ขายคอนโดและบ้าน ใกล้ <span class="hero-transit">BTS / MRT</span></span><span class="t-en">Condos &amp; houses for sale near <span class="hero-transit">BTS / MRT</span></span><br>'
        '<em class="hero-phrase"><span class="t-th">ขายขาด ขายดาวน์ ขายใบจอง</span><span class="t-en">Resale, down-payment and reservation sales</span></em></h1>'
        '<p class="lead"><span class="t-th">ประกาศขายคอนโดและบ้านในกรุงเทพฯ ทั้งขายขาด ขายดาวน์ และขายใบจอง บอกค่าโอนชัดเจน ทักไลน์ได้เลย</span>'
        '<span class="t-en">Condo and house listings in Bangkok: outright resale, down-payment sales and reservation sales, with clear transfer costs.</span></p>'
        '</header>\n'
    )
    cats = type_cats_nav(rel, intent="buy", current="condo")
    empty = empty_block(
        "ยังไม่มีประกาศขาย", "No sale listings yet",
        "ตอนนี้ MoveCondo มีเฉพาะคอนโดให้เช่า หากคุณมีคอนโด บ้าน ที่ดิน หรืออสังหาฯ ที่อยากลงขาย ทัก LINE มาได้เลย เราจะช่วยลงประกาศให้",
        "MoveCondo currently lists condos for rent only. If you have a condo, house, land or other property to sell, message us on LINE and we will help you list it.",
        rel, icon="condo",
    )
    body = crumbs + "\n" + intro + "    " + cats + "\n" + listings_section(
        listings, rel, "ประกาศขาย", "For sale", "ประกาศขาย", "For sale", empty, filters_html=filter_bar_html(listings)
    )
    jsonld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "ขายคอนโด บ้าน ขายดาวน์ ขายใบจอง ใกล้ BTS / MRT กรุงเทพฯ | MoveCondo",
        "url": BASE + path,
        "description": desc,
        "numberOfItems": len(listings),
    }
    if listings:
        jsonld["mainEntity"] = {
            "@type": "ItemList",
            "numberOfItems": len(listings),
            "itemListElement": [
                {"@type": "ListItem", "position": i+1, "url": BASE + "buy/" + l["slug"] + "/", "name": l["project"]}
                for i, l in enumerate(listings)
            ],
        }
    html_out = page_shell(rel, title, desc, path, "sale-page empty-page", body, jsonld=jsonld)
    write("buy/index.html", html_out)

def type_page(kind, listings):
    rel = "../../"
    path = f"type/{kind}/"
    th, en = TYPE_TH[kind], TYPE_EN[kind]
    rows = [l for l in listings if l["propertyType"] == kind]
    if rows:
        title = f"{th}ขายและให้เช่าในกรุงเทพฯ ใกล้ BTS / MRT | MoveCondo"
        desc = f"รวมประกาศ{th}ขายและให้เช่าในกรุงเทพฯ ใกล้ BTS / MRT พร้อมรูปจริง รายละเอียดและราคาชัดเจน ทัก LINE เพื่อนัดชมได้ทันที"
    else:
        title = f"ประกาศ{th}ในกรุงเทพฯ | MoveCondo"
        desc = f"หมวดประกาศ{th}บน MoveCondo — ขณะนี้มีคอนโดและบ้านให้เช่าและขายใกล้ BTS / MRT ในกรุงเทพฯ สอบถามหรือลงประกาศผ่าน LINE ได้เลย"
    crumbs = f'''    <nav class="crumbs" aria-label="เส้นทาง"><a href="{rel}"><span class="t-th">หน้าแรก</span><span class="t-en">Home</span></a> <span aria-hidden="true">/</span> <span><span class="t-th">{th}</span><span class="t-en">{en}</span></span></nav>'''
    cats = type_cats_nav(rel, intent="rent", current=kind)
    empty = empty_block(
        f"ยังไม่มีประกาศ{th}", f"No {en.lower()} listings yet",
        f"ตอนนี้ MoveCondo มีเฉพาะคอนโดให้เช่า หากคุณมี{th}ที่อยากลงประกาศเช่าหรือขาย ทัก LINE มาได้เลย เราจะช่วยลงให้",
        f"MoveCondo currently lists condos for rent only. If you have a {en.lower()} to rent or sell, message us on LINE and we will help you list it.",
        rel, icon=kind,
        buy_h1_th=f"ยังไม่มีประกาศขาย{th}", buy_h1_en=f"No {en.lower()}s for sale yet" if kind != "other" else "No sale listings in this category yet",
        buy_lead_th=f"ตอนนี้ยังไม่มีประกาศขายในหมวด{th} หากคุณมี{th}ที่อยากลงขาย ทัก LINE มาได้เลย",
        buy_lead_en=f"There are no {en.lower()} sale listings yet. If you have a {en.lower()} to sell, message us on LINE.",
    )
    # When intent=buy, highlight buy-side category links via a tiny script that rewrites type-cat hrefs
    intent_js = '''    <script>
    (function(){
      if(new URLSearchParams(location.search).get("intent")!=="buy") return;
      document.querySelectorAll(".type-cat").forEach(function(a){
        var id=a.getAttribute("data-type");
        if(id==="condo") a.setAttribute("href", a.getAttribute("href").replace(/#listings|.\\/\\.\\.\\/#listings/, "../../buy/"));
      });
    })();
    </script>'''
    # simpler: always include both rent and buy type cats? Keep as-is; setHomeIntent isn't on this page.
    # Fix condo buy href: I'll output buy-aware hrefs when we add a data-intent-buy-href.
    body = crumbs + "\n    " + cats + "\n" + listings_section(
        rows, rel, th, en, f"{th}ขาย", f"{en}s for sale" if kind != "other" else "Other properties for sale", empty, heading_tag="h1"
    )
    # The intent_js for category row: add data-buy-href
    # I'll bake buy hrefs as data-buy-href in type_cats_nav instead — skip extra JS for now.
    jsonld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": title,
        "url": BASE + path,
        "description": desc,
        "numberOfItems": len(rows),
    }
    write(f"type/{kind}/index.html", page_shell(rel, title, desc, path, "sale-page empty-page", body, jsonld=jsonld, robots=("index,follow" if rows else "noindex,follow")))

def offer_ld(l):
    url = BASE + "buy/" + l["slug"] + "/"
    typ = TYPE_SCHEMA.get(l["propertyType"], "Accommodation")
    # Plot is not standard; use Place for land
    if typ == "Plot":
        typ = "Place"
    obj = {
        "@context": "https://schema.org",
        "@type": typ,
        "name": l["project"],
        "url": url,
        "description": l["descriptionTh"],
        "image": [BASE + p for p in l["photos"]],
        "offers": {
            "@type": "Offer",
            "url": url,
            "price": l["salePrice"],
            "priceCurrency": "THB",
            "availability": "https://schema.org/InStock",
            "businessFunction": "http://purl.org/goodrelations/v1#Sell",
        },
    }
    if l["area"]:
        obj["address"] = {"@type": "PostalAddress", "addressLocality": l["area"], "addressRegion": "กรุงเทพมหานคร", "addressCountry": "TH"}
    if l["size"] is not None:
        obj["floorSize"] = {"@type": "QuantitativeValue", "value": l["size"], "unitCode": "MTK"}
    if l["bedrooms"] is not None:
        obj["numberOfRooms"] = l["bedrooms"]
    if l["floor"]:
        obj["floorLevel"] = str(l["floor"])
    if l.get("lat") and l.get("lng"):
        obj["geo"] = {"@type": "GeoCoordinates", "latitude": l["lat"], "longitude": l["lng"]}
    if l.get("saleType") in ("down", "reservation"):
        obj["additionalProperty"] = [{"@type": "PropertyValue", "name": "ประเภทการขาย", "value": SALE_TYPE_TH[l["saleType"]]}]
    if is_dual(l):
        rent_url = BASE + f"rooms/{l['rentRoomSlug']}/"
        obj["offers"] = [obj["offers"], {
            "@type": "Offer",
            "url": rent_url,
            "price": l["rentPrice"],
            "priceCurrency": "THB",
            "availability": "https://schema.org/InStock",
            "businessFunction": "http://purl.org/goodrelations/v1#LeaseOut",
            "priceSpecification": {
                "@type": "UnitPriceSpecification",
                "price": l["rentPrice"],
                "priceCurrency": "THB",
                "unitCode": "MON",
                "unitText": "เดือน",
            },
        }]
    crumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "หน้าแรก", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": "ประกาศขาย", "item": BASE + "buy/"},
            {"@type": "ListItem", "position": 3, "name": l["project"], "item": url},
        ],
    }
    return [crumbs, obj]

def detail_page(l):
    rel = "../../"
    path = f"buy/{l['slug']}/"
    meta_th = " · ".join(x for x in [f"ย่าน{l['area']}" if l["area"] else None, beds_label(l["bedrooms"], "th"), size_label(l["size"], "th"), dist_label(l["stationDistanceM"], l["station"], "th")] if x)
    meta_en = " · ".join(x for x in [l.get("areaEn") or l["area"], beds_label(l["bedrooms"], "en"), size_label(l["size"], "en"), dist_label(l["stationDistanceM"], l.get("stationEn") or l["station"], "en")] if x)
    stype = l["saleType"]
    if stype in ("down", "reservation"):
        word = SALE_TYPE_TH[stype]
        title = f"{l['project']} {word} {money(l['salePrice'])} | MoveCondo"
        desc = " · ".join(x for x in [l["project"], word, money(l["salePrice"]), meta_th] if x)
    elif is_dual(l):
        title = f"{l['project']} ขาย / เช่า {money(l['salePrice'])} · {int(l['rentPrice']):,} บาท/เดือน | MoveCondo"
        desc = " · ".join(x for x in [l["project"], "ขาย / เช่า", money(l["salePrice"]), f"{int(l['rentPrice']):,} บาท/เดือน", meta_th] if x)
    else:
        title = f"{l['project']} ขาย {money(l['salePrice'])} | MoveCondo"
        desc = " · ".join(x for x in [l["project"], "ขาย", money(l["salePrice"]), meta_th] if x)
    og = BASE + l["photos"][0]
    photos = l["photos"]
    slides = "".join(
        f'<figure class="gallery-slide" data-idx="{i}"><img src="{photo_src(p, rel)}" alt="ภาพ{esc(l["project"])} ย่าน{esc(l["area"])} ภาพที่ {i+1}" width="1400" height="788" {"fetchpriority=\"high\"" if i==0 else "loading=\"lazy\" decoding=\"async\""} draggable="false"></figure>'
        for i, p in enumerate(photos)
    )
    thumbs = "".join(
        f'<button type="button" class="thumb{" on" if i==0 else ""}" data-gal="{i}" aria-label="ดูภาพที่ {i+1}" aria-pressed="{"true" if i==0 else "false"}"><img src="{thumb_src(p, rel)}" alt="" width="320" height="180" loading="lazy"></button>'
        for i, p in enumerate(photos)
    )
    facts = []
    facts.append(('<span class="t-th">ประเภท</span><span class="t-en">Type</span>', f'<span class="t-th">{TYPE_TH[l["propertyType"]]}</span><span class="t-en">{TYPE_EN[l["propertyType"]]}</span>'))
    facts.append(('<span class="t-th">ประเภทการขาย</span><span class="t-en">Sale type</span>', f'<span class="t-th">{SALE_TYPE_TH[stype]}</span><span class="t-en">{SALE_TYPE_EN[stype]}</span>'))
    for key, lth, len_ in (("contractPrice", "ราคาตามสัญญา", "Contract price"), ("downPaid", "ชำระดาวน์แล้ว", "Down payment paid"), ("downRemaining", "ดาวน์คงเหลือ", "Remaining down payment")):
        if l.get(key) is not None:
            facts.append((f'<span class="t-th">{lth}</span><span class="t-en">{len_}</span>', f'<span class="t-th">{money(l[key])}</span><span class="t-en">{money(l[key])}</span>'))
    if l.get("expectedCompletion"):
        ec = str(l["expectedCompletion"])
        try:
            d_ = datetime.strptime(ec[:7], "%Y-%m")
            ec_th = f"{THAI_MONTHS[d_.month-1]} {d_.year + 543}"
            ec_en = d_.strftime("%b %Y")
        except ValueError:
            ec_th = ec_en = ec
        facts.append(('<span class="t-th">คาดว่าสร้างเสร็จ / โอน</span><span class="t-en">Expected completion</span>', f'<span class="t-th">{ec_th}</span><span class="t-en">{ec_en}</span>'))
    if beds_label(l["bedrooms"], "th"):
        facts.append(('<span class="t-th">แบบห้อง</span><span class="t-en">Layout</span>', f'<span class="t-th">{beds_label(l["bedrooms"], "th")}</span><span class="t-en">{beds_label(l["bedrooms"], "en")}</span>'))
    if size_label(l["size"], "th"):
        facts.append(('<span class="t-th">ขนาด</span><span class="t-en">Size</span>', f'<span class="t-th">{size_label(l["size"], "th")}</span><span class="t-en">{size_label(l["size"], "en")}</span>'))
    if floor_label(l["floor"], "th"):
        facts.append(('<span class="t-th">ชั้น</span><span class="t-en">Floor</span>', f'<span class="t-th">{floor_label(l["floor"], "th")}</span><span class="t-en">{floor_label(l["floor"], "en")}</span>'))
    if l["bathrooms"] is not None:
        bt = f'{l["bathrooms"]} ห้องน้ำ' if l["bathrooms"] != 1 else "1 ห้องน้ำ"
        be = "1 bathroom" if l["bathrooms"] == 1 else f'{l["bathrooms"]} bathrooms'
        facts.append(('<span class="t-th">ห้องน้ำ</span><span class="t-en">Bathrooms</span>', f'<span class="t-th">{bt}</span><span class="t-en">{be}</span>'))
    if l["station"]:
        facts.append(('<span class="t-th">สถานีใกล้ที่สุด</span><span class="t-en">Nearest station</span>', esc(l["station"])))
    if l["stationDistanceM"] is not None:
        facts.append(('<span class="t-th">ระยะทาง</span><span class="t-en">Distance</span>', f'<span class="t-th">{l["stationDistanceM"]:,} ม.</span><span class="t-en">{l["stationDistanceM"]:,} m</span>'))
    if l["area"]:
        area_h = f'<a href="{rel}areas/{esc(l["areaSlug"])}/"><span class="t-th">ย่าน{esc(l["area"])}</span><span class="t-en">{esc(l.get("areaEn") or l["area"])}</span></a>' if l["areaSlug"] and os.path.isdir(f"areas/{l['areaSlug']}") else f'<span class="t-th">{esc(l["area"])}</span><span class="t-en">{esc(l.get("areaEn") or l["area"])}</span>'
        facts.append(('<span class="t-th">ย่าน</span><span class="t-en">Area</span>', area_h))
    if l.get("saleWithTenant") and l.get("currentRentPerMonth"):
        facts.append(('<span class="t-th">ค่าเช่าปัจจุบัน</span><span class="t-en">Current rent</span>', f'<span class="t-th">{int(l["currentRentPerMonth"]):,} บาท/เดือน</span><span class="t-en">{int(l["currentRentPerMonth"]):,} THB/month</span>'))
    if l.get("saleWithTenant") and l.get("leaseEndDate"):
        facts.append(('<span class="t-th">สัญญาเช่าถึง</span><span class="t-en">Lease ends</span>', esc(l["leaseEndDate"])))
    facts_html = "".join(f"<div><span>{a}</span><b>{b}</b></div>" for a, b in facts)
    sale_help = (f'<p class="sale-type-help"><span class="t-th">{SALE_TYPE_HELP_TH[stype]}</span><span class="t-en">{SALE_TYPE_HELP_EN[stype]}</span></p>' if stype in SALE_TYPE_HELP_TH else "")
    updated_th = thai_date(l["lastVerified"])
    updated_en = en_date(l["lastVerified"])
    updated = f'<p class="room-facts-updated"><span class="t-th">ข้อมูลล่าสุด {updated_th}</span><span class="t-en">Last verified {updated_en}</span></p>' if updated_th else ""
    area_crumb = f'<a href="{rel}areas/{esc(l["areaSlug"])}/"><span class="t-th">ย่าน{esc(l["area"])}</span><span class="t-en">{esc(l.get("areaEn") or l["area"])}</span></a> <span aria-hidden="true">/</span> ' if l["areaSlug"] and os.path.isdir(f"areas/{l['areaSlug']}") else (f'<span>ย่าน{esc(l["area"])}</span> <span aria-hidden="true">/</span> ' if l["area"] else "")
    psm_html = ""
    if l.get("size") and l["size"] > 0 and l.get("salePrice"):
        psm_v = round(l["salePrice"] / l["size"])
        psm_html = f' <span class="mc-psm"><span class="t-th">฿{psm_v:,}/ตร.ม.</span><span class="t-en">฿{psm_v:,}/sq.m.</span></span>'
    def _sale_oa(kind, lang="th"):
        spec_parts = [beds_label(l["bedrooms"], lang), size_label(l["size"], lang), floor_label(l["floor"], lang), money(l["salePrice"])]
        spec = l["project"] + " (" + " · ".join(x for x in spec_parts if x) + ")"
        u = BASE + path
        if lang == "en":
            if kind == "view": h = f"Hi, I'd like to schedule a viewing for {spec} (for sale)."
            elif kind == "avail": h = f"Hi, is {spec} (for sale) still available?"
            else: h = f"Hi, could you share the transfer fees and purchase terms for {spec}?"
        else:
            if kind == "view": h = f"สวัสดีครับ สนใจนัดดูห้องประกาศขาย {spec} สะดวกช่วงไหนครับ"
            elif kind == "avail": h = f"สวัสดีครับ ห้องประกาศขาย {spec} ยังว่าง/ยังขายอยู่ไหมครับ"
            else: h = f"สวัสดีครับ สอบถามค่าใช้จ่ายวันโอนและเงื่อนไขของ {spec} ครับ"
        return LINE_OA_MSG + urllib.parse.quote(h + "\n" + u, safe="")
    sale_qq_html = (
        '<div class="mc-qq">'
        f'<a class="mc-qq-book t-th" href="{esc(_sale_oa("view", "th"))}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>นัดดูห้องผ่าน LINE</span></a>'
        f'<a class="mc-qq-book t-en" href="{esc(_sale_oa("view", "en"))}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>Book a viewing on LINE</span></a>'
        '<div class="mc-qq-label"><span class="t-th">ถามด่วนผ่าน LINE</span><span class="t-en">Quick questions via LINE</span></div>'
        '<div class="mc-qq-chips">'
        f'<a class="mc-qq-chip t-th" href="{esc(_sale_oa("avail", "th"))}" target="_blank" rel="noopener noreferrer">ยังขายอยู่ไหม?</a>'
        f'<a class="mc-qq-chip t-en" href="{esc(_sale_oa("avail", "en"))}" target="_blank" rel="noopener noreferrer">Still available?</a>'
        f'<a class="mc-qq-chip t-th" href="{esc(_sale_oa("terms", "th"))}" target="_blank" rel="noopener noreferrer">สอบถามค่าโอน/เงื่อนไข</a>'
        f'<a class="mc-qq-chip t-en" href="{esc(_sale_oa("terms", "en"))}" target="_blank" rel="noopener noreferrer">Transfer fees &amp; terms</a>'
        '</div></div>'
    )
    main = f'''    <nav class="crumbs" aria-label="เส้นทาง"><a href="{rel}"><span class="t-th">หน้าแรก</span><span class="t-en">Home</span></a> <span aria-hidden="true">/</span> <a href="{rel}buy/"><span class="t-th">ประกาศขาย</span><span class="t-en">For sale</span></a> <span aria-hidden="true">/</span> {area_crumb}<span>{esc(l["project"])}</span></nav>
    <header class="room-intro">
      <h1>{esc(l["project"])}</h1>
      <p class="room-kicker"><span class="t-th">{esc(meta_th)}</span><span class="t-en">{esc(meta_en)}</span></p>
      {(dual_price_html(l["salePrice"], l["rentPrice"]) + psm_html) if is_dual(l) else f'<p class="room-price">{money(l["salePrice"])}{psm_html}</p>'}
      {f'<a class="dual-cross" href="{rel}rooms/{esc(l["rentRoomSlug"])}/"><span class="t-th">ดูประกาศเช่า</span><span class="t-en">See the rental listing</span></a>' if is_dual(l) else ""}
    </header>
    <div class="gallery-hero" id="gallery">
      <div class="gallery-stage" id="galleryStage" aria-roledescription="carousel" aria-label="ภาพ{esc(l["project"])}">
        <div class="gallery-track" tabindex="0">{slides}</div>
        <div class="gallery-ui">
          <button type="button" class="gal-btn" data-gal="prev" aria-label="ภาพก่อนหน้า"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-8 7 8 7"/></svg></button>
          <button type="button" class="gal-btn" data-gal="next" aria-label="ภาพถัดไป"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l8 7-8 7"/></svg></button>
          <span class="gal-count">01 / {len(photos):02d}</span>
        </div>
        {sale_badge_html(l)}
      </div>
      <div class="gallery-nav"><div class="thumbs">{thumbs}</div></div>
    </div>
    <div class="detail" style="margin-top:20px">
      <div class="detail-main">
        <section class="detail-more" id="details">
          <h2 class="detail-heading"><span class="t-th">รายละเอียด</span><span class="t-en">Detail</span></h2>
          <p class="detail-summary"><span class="t-th">{esc(l["descriptionTh"])}</span><span class="t-en">{esc(l["descriptionEn"])}</span></p>
          {sale_help}
          <div class="room-facts">{facts_html}</div>
          {updated}
          {transfer_costs_html(l)}
        </section>
      </div>
      <aside class="detail-side">
        <div class="book-card">
          {(dual_price_html(l["salePrice"], l["rentPrice"]) + psm_html) if is_dual(l) else f'<div class="price">{money(l["salePrice"])}{psm_html}</div>'}
          {f'<a class="dual-cross" href="{rel}rooms/{esc(l["rentRoomSlug"])}/"><span class="t-th">ดูประกาศเช่า</span><span class="t-en">See the rental listing</span></a>' if is_dual(l) else ""}
          <a class="btn btn-lg btn-line" href="{esc(_sale_oa("avail", "th"))}" target="_blank" rel="noopener noreferrer">{LINE_SVG} <span class="t-th">ทัก LINE</span><span class="t-en">Chat on LINE</span></a>
          {sale_qq_html}
        </div>
      </aside>
    </div>'''
    # sticky bar
    # include after main via extra? I'll append before footer by putting it in main end.
    main += f'''
  <div class="room-bar" aria-label="ติดต่อเรื่องประกาศนี้">
    {f'<div class="room-bar-price">{dual_price_html(l["salePrice"], l["rentPrice"])}</div>' if is_dual(l) else f'<div class="room-bar-price">{money(l["salePrice"])}</div>'}
    <a class="btn btn-line" href="{LINE_URL}" target="_blank" rel="noopener noreferrer">{LINE_SVG} ทัก LINE</a>
  </div>'''
    scripts = [
        f'<script src="{rel}assets/carousel.js?v={CAROUSEL_V}" defer></script>',
        f'<script src="{rel}assets/i18n.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/stats.js?v={STATS_V}" defer></script>',
        f'<script src="{rel}assets/app.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/desktop-g.js?v={ASSET_V}" defer></script>',
        f'<script src="{rel}assets/ads.js?v={ADS_V}" defer></script>',
    ]
    # Scan page text for forbidden before write — done on assembled html
    page = page_shell(rel, title, desc, path, "sale-page room-page", main, og_image=og, scripts=scripts, jsonld=offer_ld(l))
    bad = scan_forbidden(page, path)
    if bad:
        print("FORBIDDEN on", path, bad, file=sys.stderr)
        sys.exit(1)
    write(f"buy/{l['slug']}/index.html", page)

def update_app_js(listings):
    public = [public_fields(l) for l in listings]
    line = "const SALE_LISTINGS = " + json.dumps(public, ensure_ascii=False) + ";"
    app = read("assets/app.js")
    if re.search(r"^const SALE_LISTINGS = ", app, re.M):
        app = re.sub(r"^const SALE_LISTINGS = .*;$", line, app, count=1, flags=re.M)
    else:
        app = re.sub(r"^(const PROJECT_SLUGS = .*;)$", r"\1\n" + line, app, count=1, flags=re.M)
    write("assets/app.js", app)

def cleanup_slugs(keep):
    if not os.path.isdir("buy"):
        return
    for name in os.listdir("buy"):
        path = os.path.join("buy", name)
        if name == "index.html" or not os.path.isdir(path):
            continue
        if name not in keep:
            shutil.rmtree(path)

DUAL_MARK = re.compile(r"<!--mc-sale-rent-->.*?<!--/mc-sale-rent-->", re.S)


def strip_room_dual(html):
    return DUAL_MARK.sub("", html)


def _wrap(inner):
    return f"<!--mc-sale-rent-->{inner}<!--/mc-sale-rent-->"


def inject_room_dual(html, sale):
    html = strip_room_dual(html)
    sale_href = f"../../buy/{sale['slug']}/"
    badge = _wrap(dual_badge_html())
    prices = _wrap(
        '<div class="dual-block">'
        + dual_price_html(sale["salePrice"], sale["rentPrice"])
        + f'<a class="dual-cross" href="{sale_href}"><span class="t-th">ดูประกาศขาย</span><span class="t-en">See the sale listing</span></a>'
        + "</div>"
    )
    bar_prices = _wrap(
        '<div class="room-bar-price dual-block">'
        + dual_price_html(sale["salePrice"], sale["rentPrice"])
        + "</div>"
    )
    ld = {
        "@context": "https://schema.org",
        "@type": "Offer",
        "url": BASE + "buy/" + sale["slug"] + "/",
        "price": sale["salePrice"],
        "priceCurrency": "THB",
        "availability": "https://schema.org/InStock",
        "businessFunction": "http://purl.org/goodrelations/v1#Sell",
        "itemOffered": {"@id": BASE + f"rooms/{sale['rentRoomSlug']}/#apartment"},
        "seller": {"@id": BASE + "#organization"},
    }
    ld_html = _wrap(
        '<script type="application/ld+json">\n'
        + json.dumps(ld, ensure_ascii=False, indent=2)
        + "\n</script>"
    )

    m = re.search(
        r'<div class="gallery-stage"[^>]*>.*?</div>\s*<div class="gallery-nav">',
        html,
        re.S,
    )
    if m:
        block = m.group(0)
        if re.search(r'<span class="badge-vacant\b', block):
            block2 = re.sub(
                r'(<span class="badge-vacant\b[^"]*">)',
                badge + r"\1",
                block,
                count=1,
            )
        else:
            idx = block.rfind("</div>")
            block2 = block[:idx] + badge + block[idx:]
        html = html[: m.start()] + block2 + html[m.end() :]

    html, n_price = re.subn(
        r'(<p class="room-price">.*?</p>)',
        r"\1" + prices,
        html,
        count=1,
        flags=re.S,
    )
    html, n_book = re.subn(
        r'(<div class="book-card">\s*<div class="price">.*?</div>)',
        r"\1" + prices,
        html,
        count=1,
        flags=re.S,
    )
    html, n_bar = re.subn(
        r'(<div class="room-bar-price">.*?</div>)',
        r"\1" + bar_prices,
        html,
        count=1,
        flags=re.S,
    )
    if "</head>" in html and "mc-sale-rent" not in html[: html.find("</head>")]:
        html = html.replace("</head>", ld_html + "\n</head>", 1)
    missing = [name for name, n in (("room-price", n_price), ("book-card", n_book), ("room-bar", n_bar)) if n == 0]
    if missing:
        print(
            f"warning: rooms/{sale['rentRoomSlug']}/ missing inject points: {', '.join(missing)}",
            file=sys.stderr,
        )
    return html


def sync_room_duals(listings):
    wanted = {l["rentRoomSlug"]: l for l in listings if is_dual(l)}
    changed = 0
    for dirpath in sorted(os.listdir("rooms")):
        path = os.path.join("rooms", dirpath, "index.html")
        if not os.path.isfile(path):
            continue
        raw = read(path)
        nxt = strip_room_dual(raw)
        if dirpath in wanted:
            nxt = inject_room_dual(nxt, wanted[dirpath])
        if nxt != raw:
            write(path, nxt)
            changed += 1
    return changed, len(wanted)


def main():
    listings = load_listings()
    buy_index(listings)
    for kind in ("house", "land", "office", "warehouse", "other"):
        type_page(kind, listings)
    keep = set()
    for l in listings:
        detail_page(l)
        keep.add(l["slug"])
    cleanup_slugs(keep)
    update_app_js(listings)
    rooms_changed, dual_n = sync_room_duals(listings)
    from room_line import apply_thai as apply_room_line
    apply_room_line()
    print(f"sale_listings={len(listings)} buy_pages={len(listings)} type_pages=5 dual={dual_n} rooms_patched={rooms_changed}")

if __name__ == "__main__":
    main()
