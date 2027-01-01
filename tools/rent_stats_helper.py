#!/usr/bin/env python3
"""Shared HTML helpers for MoveCondo m14 features:
- Rent ranges by bedroom count (available rooms only, real data only)
- Project facilities aggregation (real data only, hidden when empty)
- Bedroom filter bar for project pages
"""
import html, re, statistics

BED_ORDER = ("studio", "1", "2", "3")
BED_LABELS = {
    "studio": ("สตูดิโอ", "Studio"),
    "1": ("1 ห้องนอน", "1 Bed"),
    "2": ("2 ห้องนอน", "2 Beds"),
    "3": ("3+ ห้องนอน", "3+ Beds"),
}

FACILITY_RULES = [
    (r"สระว่ายน้ำ", "สระว่ายน้ำ", "Swimming pool"),
    (r"ฟิตเนส|ห้องออกกำลังกาย", "ฟิตเนส", "Fitness / Gym"),
    (r"ที่จอดรถ", "ที่จอดรถ", "Parking"),
    (r"ซาวน่า|อบไอน้ำ", "ซาวน่า / สตีม", "Sauna / Steam"),
    (r"co-?working", "Co-working space", "Co-working space"),
    (r"co-?kitchen", "Co-kitchen", "Co-kitchen"),
    (r"บ่อแช่น้ำ|ออนเซ็น|onsen", "บ่อแช่น้ำ / ออนเซ็น", "Onsen / Thermal bath"),
    (r"สวน|พื้นที่สีเขียว", "สวนส่วนกลาง", "Garden"),
    (r"รถรับ.?ส่ง|shuttle", "รถรับ–ส่ง (Shuttle)", "Shuttle service"),
    (r"รักษาความปลอดภัย|รปภ", "รปภ. 24 ชม.", "24-hr security"),
    (r"กล้องวงจรปิด|cctv", "กล้องวงจรปิด", "CCTV"),
    (r"คีย์การ์ด|key\s*card", "ระบบคีย์การ์ด", "Keycard access"),
    (r"เลานจ์|lounge", "เลานจ์ส่วนกลาง", "Lounge"),
    (r"ห้องสมุด|library", "ห้องสมุด", "Library"),
]

CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>'

def esc(s): return html.escape(str(s), quote=True)
def money(n): return f"{int(round(n)):,}"

def is_soon(l):
    return l.get("status") != "AVAILABLE" and bool(re.match(r"\d{4}-", str(l.get("available") or "")))

def is_available_now(l):
    return l.get("status") == "AVAILABLE" and not is_soon(l) and l.get("id") not in ("MC-080", "MC-372")

def bed_key(l):
    t = str(l.get("type") or l.get("beds") or "")
    if re.search(r"สตูดิโอ|studio", t, re.I):
        return "studio"
    m = re.match(r"^(\d)", t)
    if m:
        return "3" if int(m.group(1)) >= 3 else m.group(1)
    if re.search(r"townhome|ทาวน์โฮม|บ้านเดี่ยว", str(l.get("project") or ""), re.I):
        return "3"
    return ""

def extract_project_facilities(rooms, room_html_getter=None):
    """Aggregate ONLY real building-level facilities from listings.json amenities + room HTML 'ส่วนกลางโครงการ'."""
    raw_items = []
    for l in rooms:
        for a in (l.get("amenities") or []):
            if a:
                raw_items.append(str(a))
        if room_html_getter:
            s = room_html_getter(l["id"])
            if s:
                m = re.search(r"ส่วนกลางโครงการ</h3>\s*<ul[^>]*>(.*?)</ul>", s, re.S)
                if m:
                    for it in re.findall(r"<li[^>]*>(.*?)</li>", m.group(1), re.S):
                        txt = re.sub(r"<[^>]+>", "", it).strip()
                        if txt:
                            raw_items.append(txt)
    found = []
    seen = set()
    for pat, th, en in FACILITY_RULES:
        rx = re.compile(pat, re.I)
        if any(rx.search(x) for x in raw_items):
            if th not in seen:
                seen.add(th)
                found.append((th, en))
    return found

def project_facilities_html(facilities):
    if not facilities:
        return ""
    pills = "".join(
        f'<span class="mc-fac-pill">{CHECK_SVG}<span class="t-th">{esc(th)}</span><span class="t-en">{esc(en)}</span></span>'
        for th, en in facilities
    )
    return (
        '    <section class="mc-fac-sec" id="project-facilities" data-i18n-skip>\n'
        '      <div class="mc-fac-head">\n'
        '        <h2><span class="t-th">ส่วนกลางของโครงการ</span><span class="t-en">Project facilities</span></h2>\n'
        '        <span><span class="t-th">รวบรวมจากข้อมูลห้องว่างของโครงการนี้</span><span class="t-en">Compiled from listed rooms in this project</span></span>\n'
        '      </div>\n'
        f'      <div class="mc-fac-grid">{pills}</div>\n'
        '    </section>\n'
    )

def bedroom_filter_html(rooms):
    counts = {}
    for l in rooms:
        k = bed_key(l)
        if k:
            counts[k] = counts.get(k, 0) + 1
    present = [k for k in BED_ORDER if counts.get(k, 0) > 0]
    if len(present) < 2:
        return ""
    total = len(rooms)
    btns = [
        f'<button type="button" class="mc-bed-pill on" data-bed-filter="all" aria-pressed="true">'
        f'<span class="t-th">ทั้งหมด</span><span class="t-en">All</span> <b>{total}</b></button>'
    ]
    for k in present:
        th, en = BED_LABELS[k]
        btns.append(
            f'<button type="button" class="mc-bed-pill" data-bed-filter="{k}" aria-pressed="false">'
            f'<span class="t-th">{esc(th)}</span><span class="t-en">{esc(en)}</span> <b>{counts[k]}</b></button>'
        )
    return (
        '      <div class="mc-bed-bar" role="group" aria-label="กรองตามจำนวนห้องนอน" data-i18n-skip>\n'
        f'        {"".join(btns)}\n'
        f'        <span class="mc-bed-showing"><span class="t-th">แสดง {total} ห้อง</span><span class="t-en">Showing {total} rooms</span></span>\n'
        '      </div>\n'
    )

def rent_stats_html(rooms, min_rooms=2, wrap_markers=False):
    avail = [l for l in rooms if is_available_now(l) and l.get("price")]
    if len(avail) < min_rooms:
        return ""
    groups = {}
    for l in avail:
        k = bed_key(l)
        if k:
            groups.setdefault(k, []).append(l)
    present = [k for k in BED_ORDER if groups.get(k)]
    if not present:
        return ""
    cards = []
    for k in present:
        rs = groups[k]
        prices = sorted(int(l["price"]) for l in rs)
        th, en = BED_LABELS[k]
        n = len(prices)
        pmin, pmax = prices[0], prices[-1]
        range_th = f"฿{money(pmin)}/เดือน" if pmin == pmax else f"฿{money(pmin)}–{money(pmax)}"
        range_en = f"฿{money(pmin)}/mo" if pmin == pmax else f"฿{money(pmin)}–{money(pmax)}"
        sub_parts_th = []
        sub_parts_en = []
        if n >= 3:
            med = int(round(statistics.median(prices)))
            sub_parts_th.append(f"กลาง ฿{money(med)}")
            sub_parts_en.append(f"Median ฿{money(med)}")
            psms = [l["price"] / l["size"] for l in rs if l.get("size") and l["size"] > 0]
            if len(psms) >= 3:
                mpsm = int(round(statistics.median(psms)))
                sub_parts_th.append(f"~฿{money(mpsm)}/ตร.ม.")
                sub_parts_en.append(f"~฿{money(mpsm)}/sq.m.")
        sub_html = ""
        if sub_parts_th:
            sub_html = (
                f'<div class="mc-rs-sub"><span class="t-th">{" · ".join(sub_parts_th)}</span>'
                f'<span class="t-en">{" · ".join(sub_parts_en)}</span></div>'
            )
        cards.append(
            '<div class="mc-rs-card">'
            f'<div class="mc-rs-top"><span class="mc-rs-type"><span class="t-th">{esc(th)}</span><span class="t-en">{esc(en)}</span></span>'
            f'<span class="mc-rs-cnt"><span class="t-th">{n} ห้อง</span><span class="t-en">{n} room{"s" if n!=1 else ""}</span></span></div>'
            f'<div class="mc-rs-range"><span class="t-th">{range_th}</span><span class="t-en">{range_en}</span></div>'
            f'{sub_html}'
            '</div>'
        )
    sec = (
        '    <section class="mc-rent-stats" id="rent-ranges" data-i18n-skip>\n'
        '      <div class="mc-rs-head">\n'
        '        <h2><span class="t-th">ช่วงค่าเช่าห้องว่างบน MoveCondo</span><span class="t-en">Available rent ranges on MoveCondo</span></h2>\n'
        f'        <span class="mc-rs-note"><span class="t-th">คำนวณจากห้องว่างจริง {len(avail)} ห้อง</span><span class="t-en">Based on {len(avail)} available rooms</span></span>\n'
        '      </div>\n'
        f'      <div class="mc-rs-grid">{"".join(cards)}</div>\n'
        '    </section>\n'
    )
    if wrap_markers:
        return f"<!-- rent-stats:start -->\n{sec}<!-- rent-stats:end -->\n"
    return sec
