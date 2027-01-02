"""Persist the approved transit correction for MC-005 across data syncs."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RID = "MC-005"
STATION = "BTS ทองหล่อ"


def _write(path, old, new):
    if old != new:
        path.write_text(new, encoding="utf-8")
        return True
    return False


def apply_transit_overrides():
    lp = ROOT / "data/listings.json"
    if not lp.exists():
        return
    old = lp.read_text(encoding="utf-8")
    data = json.loads(old)
    room = next((r for r in data["rooms"] if r.get("id") == RID), None)
    if room and room.get("project") == "Chapter Thonglor 25":
        room["station"] = STATION
        room["walk"] = None
        if "stationRaw" in room:
            room["stationRaw"] = "BTS Thong Lo"
        if "stationId" in room:
            room["stationId"] = "bts-thong-lo"
        if room.get("walkSource"):
            room["walkSource"] = None
        if "transit" in room:
            room["transit"] = STATION
        if json.loads(old) != data:
            indent = 2 if old.startswith("{\n") else None
            new = json.dumps(data, ensure_ascii=False, indent=indent)
            if old.endswith("\n"):
                new += "\n"
            _write(lp, old, new)

    ap = ROOT / "assets/app.js"
    if ap.exists():
        lines = ap.read_text(encoding="utf-8").split("\n")
        changed = False
        for i, line in enumerate(lines):
            prefix = "const LISTINGS = "
            if not line.startswith(prefix):
                continue
            sep = ";" if line.endswith(";") else ""
            raw = line[len(prefix):len(line) - 1 if sep else len(line)]
            arr = json.loads(raw)
            for r in arr:
                if r.get("id") == RID and r.get("project") == "Chapter Thonglor 25":
                    if r.get("transit") != STATION or r.get("walk") is not None:
                        r["transit"] = STATION
                        r["walk"] = None
                        lines[i] = prefix + json.dumps(arr, ensure_ascii=False) + sep
                        changed = True
        if changed:
            ap.write_text("\n".join(lines), encoding="utf-8")

    # Only touch the active room's Thai page. English pages are rebuilt from Thai.
    if room and room.get("project") == "Chapter Thonglor 25":
        rp = ROOT / "rooms/mc-005/index.html"
        if rp.exists():
            old = rp.read_text(encoding="utf-8")
            if "data-mc-removed" not in old[:200]:
                s = re.sub(r"เดินประมาณ \d+ นาทีถึง BTS พร้อมพงษ์", "ใกล้ " + STATION, old)
                s = re.sub(
                    r"(<p class=\"room-kicker\">.*?)(?:ประมาณ \d+ นาทีถึง )?<a href=\"[^\"]*bts-phrom-phong/\">BTS พร้อมพงษ์</a>",
                    lambda m: m.group(1) + 'ใกล้ <a href="../../stations/bts-thong-lo/">' + STATION + "</a>",
                    s, count=1)
                s = re.sub(
                    r'(<div><span>สถานีใกล้ที่สุด</span><b>)(?:<a\b[^>]*>)?BTS พร้อมพงษ์(?:</a>)?(</b></div>)',
                    lambda m: m.group(1) + '<a href="../../stations/bts-thong-lo/">' + STATION + "</a>" + m.group(2),
                    s)
                # Remove a walk-time fact only when the page still shows the old station
                # or the walk time previously stored for this room.
                if "BTS พร้อมพงษ์" in old:
                    s = re.sub(r'[ \t]*<div><span>ระยะเดิน</span><b>[^<]*\d+[^<]*</b></div>\n?', "", s)
                s = re.sub(
                    r'("name":\s*"สถานีใกล้ที่สุด",\s*"value":\s*")BTS พร้อมพงษ์(")',
                    lambda m: m.group(1) + STATION + m.group(2), s)

                # Remove walk-time structured data belonging to the corrected room.
                ld_re = re.compile(r'(<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>)(.*?)(<\/script>)', re.S)
                def fix_ld(m):
                    try:
                        obj = json.loads(m.group(2))
                    except ValueError:
                        return m.group(0)
                    changed = [False]
                    def walk(x):
                        if isinstance(x, dict):
                            props = x.get("additionalProperty")
                            if isinstance(props, list):
                                corrected = any(isinstance(p, dict) and p.get("name") == "สถานีใกล้ที่สุด" and p.get("value") == STATION for p in props)
                                if corrected:
                                    kept = [p for p in props if not (isinstance(p, dict) and p.get("name") == "เดินถึงสถานีโดยประมาณ (นาที)")]
                                    if len(kept) != len(props):
                                        x["additionalProperty"] = kept
                                        changed[0] = True
                            for v in x.values():
                                walk(v)
                        elif isinstance(x, list):
                            for v in x:
                                walk(v)
                    walk(obj)
                    if not changed[0]:
                        return m.group(0)
                    # Preserve the original formatting and remove only the relevant property.
                    block = re.sub(
                        r'\n[ \t]*\{\s*"@type":\s*"PropertyValue",\s*"name":\s*"เดินถึงสถานีโดยประมาณ \(นาที\)",\s*"value":\s*[0-9.]+\s*\},',
                        "", m.group(2))
                    if json.loads(block) != obj:
                        block = "\n" + json.dumps(obj, ensure_ascii=False, indent=2) + "\n"
                    return m.group(1) + block + m.group(3)
                s = ld_re.sub(fix_ld, s)
                _write(rp, old, s)

        paths = [ROOT / "index.html"]
        for folder in ["areas", "condo", "rooms", "stations"]:
            paths.extend((ROOT / folder).glob("**/index.html"))
        article = re.compile(r"<article\b[^>]*>.*?</article>", re.S)
        def card(m):
            block = m.group(0)
            ids = set(re.findall(r'href="[^"]*rooms/(mc-\d+)/"', block))
            if ids != {"mc-005"}:
                return block
            return re.sub(r"\d+ นาทีถึง BTS พร้อมพงษ์", "ใกล้ " + STATION, block)
        for p in paths:
            if not p.exists():
                continue
            old = p.read_text(encoding="utf-8")
            if "BTS พร้อมพงษ์" not in old or "mc-005" not in old:
                continue
            _write(p, old, article.sub(card, old))


if __name__ == "__main__":
    apply_transit_overrides()
