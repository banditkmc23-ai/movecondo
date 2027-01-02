# MoveCondo (ย้ายคอนโด)

Thai-first Bangkok condo-rental matching site.

**Live:** https://banditkmc23-ai.github.io/movecondo/

Neighborhood guides, real nearby places, and 21 room listings are live.

Contact: [ทัก LINE](https://line.me/R/ti/p/%40576yhgtz)

This repository is published via GitHub Pages (branch `main`, root).

## Maintaining pages

Home, area, and room HTML in this repo is **hand-maintained**. Do not regenerate
those pages from older helper scripts (including `/tmp/publish_rooms.py`). Running
a stale builder would overwrite the current layout: the clean landing, photo
carousels, and nearby-place marquees.

When a listing or nearby place changes, edit the relevant HTML (and files under
`data/`) directly.

## Files for AI agents and search engines

`llms.txt`, `llms-full.txt`, `rooms.json`, `feed.xml`, `sitemap.xml`, `robots.txt`, the
room-page JSON-LD (`<script id="ld-room">`) and the home/area ItemList JSON-LD
(`<script id="ld-itemlist">`) are generated from the hand-maintained HTML by:

    python3 tools/build-agent-files.py

It only replaces those JSON-LD blocks and feed `<link rel="alternate">` hints; it never
touches page layout. Re-run it after editing any room's facts or price.

## Home page stylesheet

assets/styles.min.css combines assets/styles.css and assets/i18n.css and is used
by both index.html and en/index.html. Edit the source stylesheets, then run:

    python3 tools/build-css.py
    python3 tools/build-en-pages.py

When merging or rebasing branches that change either source stylesheet, rebuild the
minified file after combining the changes, before releasing. The command also updates
the stylesheet cache tokens and preserves the Google Search Console verification tag.
To check whether the generated file is current, run:

    python3 tools/build-css.py --check

## Static English pages

Regenerate the English pages under en/ after changing source pages or translations:

    python3 tools/build-en-pages.py

Run this after tools/build-agent-files.py in the nightly sync so the English pages and
their sitemap entries stay current.
