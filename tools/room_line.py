#!/usr/bin/env python3
"""Apply room-specific LINE inquiries to existing rental and sale detail pages."""
import html
import json
import re
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://banditkmc23-ai.github.io/movecondo/"
LINE = "https://line.me/R/oaMessage/%40576yhgtz/?"
ANCHOR = re.compile(r'<a\b([^>]*)>(.*?)</a>', re.S | re.I)

def number(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return str(v or "")
    return f"{int(n):,}" if n.is_integer() else f"{n:,.2f}".rstrip("0").rstrip(".")

def bedroom(v, en=False):
    if v is None or v == "":
        return ""
    if isinstance(v, (int, float)):
        if v == 0:
            return "Studio" if en else "สตูดิโอ"
        if en:
            return f"{int(v)} bedroom" + ("s" if v != 1 else "")
        return f"{int(v)} ห้องนอน"
    t = str(v).strip()
    if not en:
        return re.sub(r"(\d)\s*ห้องนอน", r"\1 ห้องนอน", t)
    t = t.replace("สตูดิโอ", "Studio").replace("ดูเพล็กซ์", "Duplex")
    m = re.match(r"(\d+)\s*ห้องนอน", t)
    if m:
        n = int(m.group(1))
        t = t.replace(m.group(0), f"{n} bedroom" + ("s" if n != 1 else ""), 1)
    return t.replace("ห้องนอน", "bedrooms")

def message(x, sale=False, en=False):
    project = str(x.get("project") or "").strip()
    ptype = x.get("propertyType", "condo") if sale else "condo"
    names = {"condo": ("คอนโด", "condo"), "house": ("บ้าน", "house"), "land": ("ที่ดิน", "land"),
             "office": ("ออฟฟิศ", "office"), "warehouse": ("โกดัง", "warehouse"), "other": ("ทรัพย์", "property")}
    th, eng = names.get(ptype, names["condo"])
    floor = str(x.get("floor") or x.get("floorRange") or "").strip()
    floor = re.sub(r"^ชั้น\s*", "", floor)
    beds = x.get("bedrooms") if sale else (x.get("type") or x.get("beds"))
    size = x.get("size")
    price = x.get("salePrice") if sale else x.get("price")
    parts = [project]
    if floor:
        parts.append(("Floor " if en else "ชั้น ") + floor)
    if bedroom(beds, en):
        parts.append(bedroom(beds, en))
    if size:
        parts.append(number(size) + (" sq.m." if en else " ตร.ม."))
    elif x.get("sizeLabel"):
        label = str(x["sizeLabel"])
        parts.append(label.replace("ตร.ม.", "sq.m.") if en else label)
    if price:
        if en:
            parts.append(("Price " + number(price) + " THB") if sale else number(price) + " THB/month")
        else:
            parts.append(("ราคา " + number(price) + " บาท") if sale else number(price) + " บาท/เดือน")
    rel = ("buy/" + str(x["slug"]) + "/") if sale else ("rooms/" + str(x["id"]).lower() + "/")
    url = BASE + ("en/" if en else "") + rel
    details = " · ".join(parts)
    if en:
        action = "buying" if sale else "renting"
        tail = "I'd like more information and to schedule a viewing." if sale else "I'd like to ask about availability and schedule a viewing."
        return f"I'm interested in {action} this {eng}: {details}. {tail} {url}"
    action = "ซื้อ" if sale else "เช่า"
    tail = "ขอสอบถามรายละเอียดและนัดชมห้องครับ" if sale else "ขอสอบถามห้องว่างและนัดชมห้องครับ"
    return f"สนใจ{action}{th} {details} {tail} {url}"

def load():
    rooms = json.loads((ROOT / "data/listings.json").read_text(encoding="utf-8"))["rooms"]
    sales = json.loads((ROOT / "data/sale-listings.json").read_text(encoding="utf-8"))["listings"]
    entries = {}
    for x in rooms:
        entries["rooms/" + str(x["id"]).lower() + "/index.html"] = (x, False)
    for x in sales:
        if x.get("slug"):
            entries["buy/" + str(x["slug"]) + "/index.html"] = (x, True)
    return entries

def patch(content, x, sale=False, en=False):
    body = re.search(r"<body\b[^>]*>", content, re.I)
    if body and re.search(r"\broom-(?:rented|sold)\b", body.group(0)):
        return content
    th = "ทักไลน์สอบถามห้องนี้"
    english = "Ask about this room on LINE"
    th_href = LINE + quote(message(x, sale, False), safe="")
    en_href = LINE + quote(message(x, sale, True), safe="")

    def anchor(m):
        attrs, inner = m.group(1), m.group(2)
        if "line.me" not in attrs or not re.search(r'class="[^"]*\bbtn-line\b', attrs):
            return m.group(0)
        svg = re.search(r"<svg\b.*?</svg>", inner, re.S)
        href = en_href if en else th_href
        return ('<a class="' + re.search(r'class="([^"]*)"', attrs).group(1) + '" href="' + html.escape(href, quote=True) +
                '" target="_blank" rel="noopener noreferrer" data-mc-room-line data-i18n-skip data-line-th="' +
                html.escape(th_href, quote=True) + '" data-line-en="' + html.escape(en_href, quote=True) + '">' +
                (svg.group(0) + " " if svg else "") +
                '<span class="mc-room-line-label">' + (english if en else th) + '</span></a>')

    # Only the existing booking card and mobile bottom bar are primary inquiries.
    found = 0
    pattern = re.compile(r'<div class="(?:book-card|room-bar)"[^>]*>')
    out = []
    pos = 0
    for block in pattern.finditer(content):
        if block.start() < pos:
            continue
        # Find the first primary LINE anchor before the block's outer container ends.
        rest_end = len(content)
        for end in re.finditer(r'</aside>|<footer\b|</main>|<section\b', content[block.end():]):
            rest_end = block.end() + end.start()
            break
        m = ANCHOR.search(content, block.end(), rest_end)
        while m and not ("line.me" in m.group(1) and re.search(r'class="[^"]*\bbtn-line\b', m.group(1))):
            m = ANCHOR.search(content, m.end(), rest_end)
        if m:
            out.extend([content[pos:m.start()], anchor(m)])
            pos = m.end()
            found += 1
    out.append(content[pos:])
    result = "".join(out)
    if not found:
        # Fallback for a detail page that has no existing contact button.
        link = anchor(ANCHOR.search('<a class="btn btn-line" href="' + LINE + '"></a>'))
        bar = '<div class="room-bar">' + link + '</div>\n'
        if "<footer" in result:
            result = result.replace("<footer", bar + "<footer", 1)
        else:
            result = result.replace("</body>", bar + "</body>", 1)
    return result

def apply_thai():
    from site_header import apply_all as apply_headers
    apply_headers()
    changed = 0
    generated = json.loads((ROOT / "data/listings.json").read_text(encoding="utf-8")).get("generated", "")
    for rel in ("index.html", "en/index.html"):
        p = ROOT / rel
        if p.exists():
            old = p.read_text(encoding="utf-8")
            new = re.sub(r'(<meta name="mc-listings-updated" content=")[^"]*(")', lambda m: m.group(1) + html.escape(generated, quote=True) + m.group(2), old)
            if new != old:
                p.write_text(new, encoding="utf-8")
    for rel, (x, sale) in load().items():
        p = ROOT / rel
        if p.exists():
            old = p.read_text(encoding="utf-8")
            new = patch(old, x, sale, False)
            if new != old:
                p.write_text(new, encoding="utf-8")
                changed += 1
        # Keep existing English inquiries current even when only the nightly station hook runs.
        p = ROOT / "en" / rel
        if p.exists():
            old = p.read_text(encoding="utf-8")
            if "data-mc-room-line" in old:
                new = patch(old, x, sale, True)
                if new != old:
                    p.write_text(new, encoding="utf-8")
                    changed += 1
    return changed


if __name__ == "__main__":
    print("room LINE pages changed:", apply_thai())
