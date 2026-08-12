"""Self-host the site's webfonts.

Fetches Google's own @font-face CSS (which is the authoritative source for the
unicode-range values and the weight declarations), keeps only the latin and
latin-ext subsets, downloads the woff2 files it references, and rewrites the
URLs to local paths.

Hand-writing these rules is the usual way self-hosted fonts end up silently
falling back, so nothing here is invented: every value comes from Google's CSS.
"""
import os
import re
import sys
import urllib.request

CSS_URL = (
    "https://fonts.googleapis.com/css2"
    "?family=Barlow+Condensed:wght@200;300"
    "&family=Niconne"
    "&family=Raleway:wght@300;400;600"
    "&display=swap"
)
# A modern UA is required or Google serves legacy ttf instead of woff2.
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")

KEEP_SUBSETS = {"latin", "latin-ext"}
OUT_DIR = sys.argv[1] if len(sys.argv) > 1 else "."
FONT_DIR = os.path.join(OUT_DIR, "assets", "fonts")


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode("utf-8")


def main():
    css = get(CSS_URL)
    os.makedirs(FONT_DIR, exist_ok=True)

    # Google emits: /* subset */\n@font-face {...}
    blocks = re.findall(r"/\*\s*([\w-]+)\s*\*/\s*(@font-face\s*\{[^}]*\})", css)
    if not blocks:
        sys.exit("could not parse Google Fonts CSS -- format changed?")

    # A variable font is served as one file for several weights. Count first so
    # such files can be named "-variable-" rather than after whichever weight
    # happened to be parsed first.
    url_counts = {}
    for subset, block in blocks:
        if subset not in KEEP_SUBSETS:
            continue
        m = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", block)
        if m:
            url_counts[m.group(1)] = url_counts.get(m.group(1), 0) + 1

    kept, downloaded = [], {}
    for subset, block in blocks:
        if subset not in KEEP_SUBSETS:
            continue
        m = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", block)
        if not m:
            continue
        url = m.group(1)

        family = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        weight = re.search(r"font-weight:\s*([^;]+);", block).group(1).strip()
        style = re.search(r"font-style:\s*([^;]+);", block)
        style = style.group(1).strip() if style else "normal"

        slug = family.lower().replace(" ", "-")
        tag = "variable" if url_counts[url] > 1 else weight.replace(" ", "-")
        name = f"{slug}-{tag}-{style}-{subset}.woff2"

        if url not in downloaded:
            open(os.path.join(FONT_DIR, name), "wb").write(get(url, binary=True))
            downloaded[url] = name
        local = downloaded[url]

        block = block.replace(url, "../fonts/" + local)
        kept.append((subset, family, weight, block))

    header = (
        "/* Self-hosted webfonts. Generated -- do not hand-edit.\n"
        " * Rebuild with: python3 tools/fetch_fonts.py .\n"
        " *\n"
        " * Only the latin and latin-ext subsets are shipped. latin-ext is NOT\n"
        " * optional: it carries U+0159 (the r-hacek in Dvorak), which appears in\n"
        " * _data/events.yml. Cyrillic and Vietnamese are dropped.\n"
        " *\n"
        " * Weight declarations come from Google's CSS verbatim. Raleway is a\n"
        " * variable font, so one file serves a weight range; Barlow Condensed\n"
        " * ships as separate static instances.\n"
        " */\n\n"
    )
    out = header + "\n\n".join(
        f"/* {family} {weight} -- {subset} */\n{block}" for subset, family, weight, block in kept
    ) + "\n"

    css_path = os.path.join(OUT_DIR, "assets", "css", "fonts.css")
    open(css_path, "w").write(out)

    total = sum(os.path.getsize(os.path.join(FONT_DIR, n)) for n in set(downloaded.values()))
    print(f"{len(set(downloaded.values()))} woff2 files, {total/1024:.0f} KB")
    for (subset, family, weight, _) in kept:
        print(f"  {family:18} {weight:10} {subset}")
    print(f"wrote {css_path}")


if __name__ == "__main__":
    main()
