#!/usr/bin/env python3
"""Generate assets/styles.min.css from assets/styles.css and assets/i18n.css.

Rebuild after changing either source stylesheet:
    python3 tools/build-css.py

Verify that the generated stylesheet and home-page cache tokens are current:
    python3 tools/build-css.py --check

Updates cache tokens in index.html and en/index.html without changing any other tags.
Uses only the Python standard library.
"""
import argparse
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

TOKEN = re.compile(
    r"""("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\(\s*[^\s"')][^\s)]*\s*\))"""
    r"""|(/\*.*?\*/)|(\s+)|(.)""",
    re.S | re.I,
)

def minify_css(css):
    tokens = []
    for m in TOKEN.finditer(css):
        literal, comment, space, char = m.groups()
        if comment is not None:
            if comment.startswith("/*!"):
                tokens.append(("literal", comment))
        elif space is not None:
            if not tokens or tokens[-1][0] != "space":
                tokens.append(("space", " "))
        elif literal is not None:
            tokens.append(("literal", literal))
        else:
            tokens.append(("char", char))

    def is_char(token, chars):
        return token[0] == "char" and token[1] in chars

    out = []
    for i, token in enumerate(tokens):
        if token[0] == "space":
            if not i or i == len(tokens) - 1:
                continue
            prev, nxt = tokens[i - 1], tokens[i + 1]
            # Preserve spaces around + and - (required by calc) and descendant spaces.
            if is_char(prev, "{};,:>") or is_char(nxt, "{};,:>"):
                continue
        if is_char(token, ";"):
            j = i + 1
            while j < len(tokens) and tokens[j][0] == "space":
                j += 1
            if j < len(tokens) and is_char(tokens[j], "}"):
                continue
        out.append(token[1])
    return "".join(out).strip()

def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="report stale output without writing files")
    args = parser.parse_args()

    css = "".join(minify_css((ROOT / p).read_text(encoding="utf-8")) + "\n"
                  for p in ("assets/styles.css", "assets/i18n.css"))
    version = hashlib.sha256(css.encode("utf-8")).hexdigest()[:12]
    outputs = {"assets/styles.min.css": css}
    pattern = re.compile(r"""(assets/styles\.min\.css)(?:\?v=[^"'>\s]*)?""")
    for rel in ("index.html", "en/index.html"):
        path = ROOT / rel
        if path.exists():
            old = path.read_text(encoding="utf-8")
            new, count = pattern.subn(lambda m: m.group(1) + "?v=" + version, old)
            if not count:
                parser.error(f"{rel} does not link to assets/styles.min.css")
            outputs[rel] = new

    changed = []
    for rel, content in outputs.items():
        path = ROOT / rel
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            changed.append(rel)
            if not args.check:
                path.write_text(content, encoding="utf-8")

    if args.check and changed:
        print("build-css: out of date: " + ", ".join(changed))
        return 1
    print(f"build-css: assets/styles.min.css ({len(css.encode('utf-8'))} bytes), changed={len(changed)}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
