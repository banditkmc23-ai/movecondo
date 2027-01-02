#!/usr/bin/env python3
"""Remove legacy 3D neighborhood maps from existing room and area pages.

Run from the repo root. Idempotent; leaves flat project maps, nearby places,
and the nearby-place data used by other pages unchanged.
"""
import glob, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
VERSION = "20270102m19"
SECTION = re.compile(r'[ \t]*<section class="section map3d-section" id="map">.*?</section>[ \t]*\n?', re.S)
ASSETS = [
    re.compile(r'[ \t]*<link\b[^>]*href="[^"]*assets/map3d\.css(?:\?[^"]*)?"[^>]*>[ \t]*\n?'),
    re.compile(r'[ \t]*<script\b[^>]*src="[^"]*assets/map3d\.js(?:\?[^"]*)?"[^>]*>\s*</script>[ \t]*\n?'),
]

def transform(s, room=True):
    if not SECTION.search(s):
        return s
    s, n = SECTION.subn("", s)
    if n != 1:
        raise ValueError(f"Expected one 3D map section, found {n}")
    for pat in ASSETS:
        s = pat.sub("", s)
    if room and not re.search(r'<section class="nearby-box"', s):
        # Preserve existing behavior: don't add a second map beside the project map.
        s, n = re.subn(r'(<body\b[^>]*)(>)', lambda m: m.group(1) + " data-no-side-map" + m.group(2), s, count=1)
        if n != 1:
            raise ValueError("Missing body")
    s = re.sub(r'(assets/(?:app\.js|styles\.css|i18n\.js)\?v=)[^"\']+', lambda m: m.group(1) + VERSION, s)
    return s

def main():
    os.chdir(ROOT)
    changed = {"rooms": 0, "areas": 0}
    for group in changed:
        for path in sorted(glob.glob(group + "/*/index.html")):
            with open(path, encoding="utf-8", newline="") as f:
                s = f.read()
            result = transform(s, room=group == "rooms")
            if result != s:
                with open(path, "w", encoding="utf-8", newline="") as f:
                    f.write(result)
                changed[group] += 1
    print(f"Removed 3D maps: rooms={changed['rooms']} areas={changed['areas']}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
