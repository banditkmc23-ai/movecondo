#!/usr/bin/env python3
"""Shared public-site header for Thai and English MoveCondo pages."""
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKEN = "20270103h11"
HEADER = re.compile(r'<header\b[^>]*\bclass="app"[^>]*>.*?</header>', re.S | re.I)
ANCHOR = re.compile(r'([ \t]*)<a\b([^>]*)>(.*?)</a>([ \t]*\r?\n)?', re.S | re.I)
TAGLINE = '<small class="mc-brand-tagline" data-i18n-skip>Premium Condo Finder</small>'
ASSET = re.compile(r'(assets/(?:app\.js|desktop-g\.js|styles\.css))(?:\?v=[^"\'\s<>]*)?(?=["\'])')

def normalize(content):
    def header(m):
        h = m.group(0)
        def remove(a):
            attrs = re.search(r'\bclass\s*=\s*["\']([^"\']*)["\']', a.group(2), re.I)
            classes = set(attrs.group(1).split()) if attrs else set()
            line = "line.me/" in a.group(2) or bool(classes & {"btn-line", "btn-line-text", "mc-header-line"})
            if line or classes & {"dg-saved-btn", "btn-primary"}:
                return ""
            return a.group(0)
        cta = h.find('<div class="header-cta">')
        if cta >= 0:
            h = h[:cta] + ANCHOR.sub(remove, h[cta:])
        if 'class="mc-brand-tagline"' not in h:
            h = re.sub(r'(<div class="brand-text">.*?</span>)', lambda b: b.group(1) + "\n          " + TAGLINE, h, count=1, flags=re.S)
        return h
    out = HEADER.sub(header, content)
    if HEADER.search(out):
        out = ASSET.sub(lambda m: m.group(1) + "?v=" + TOKEN, out)
    return out

def apply_all(root=ROOT):
    root = Path(root)
    changed = 0
    skip = {".git", "node_modules", "admin", "tools", "__pycache__"}
    for base, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in skip]
        for name in files:
            if not name.endswith(".html"):
                continue
            p = Path(base) / name
            old = p.read_text(encoding="utf-8")
            if '<header' not in old:
                continue
            new = normalize(old)
            if new != old:
                p.write_text(new, encoding="utf-8")
                changed += 1
    return changed

if __name__ == "__main__":
    print("site headers changed:", apply_all())
