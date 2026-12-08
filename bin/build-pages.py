#!/usr/bin/env python3
"""Build the GitHub Pages site (_site/) wired directly to the latest jsDelivr CDN version.

  python3 bin/build-pages.py               # builds ./_site using VERSION -> jsDelivr CDN
  python3 bin/build-pages.py --local       # builds ./_site keeping local relative paths (for local preview)

In local development & CI tests, HTML pages reference local core.js / page.js / doc.js so every change is tested
offline before publishing. When deployed to GitHub Pages, this script rewrites all Portal, Demo, Starter, Example,
and Gallery pages to load directly from https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@<VERSION>/... so every
visitor can View Source and copy a self-contained single-file HTML snippet powered by the live CDN.
"""
import argparse, pathlib, re, shutil

KIT = pathlib.Path(__file__).resolve().parent.parent
COPY_ITEMS = [
    ".nojekyll", "index.html", "gallery.html", "AGENTS.md", "README.md", "VERSION",
    "llms.txt", "llms-full.txt", "llms",
    "core.js", "page.js", "doc.js", "doc.css",
    "tokens", "shells", "tools", "vendor",
    "portal", "demos", "starters", "examples", "recipes",
]

def rewrite_to_cdn(html: str, cdn: str, version: str) -> str:
    # Rewrite local relative entry scripts & stylesheets to live jsDelivr CDN URLs
    html = re.sub(
        r'(<script\b[^>]*\bsrc=")(?:\.\./|\./)?(core|page|doc)\.js(")',
        rf'\g<1>{cdn}/\2.js\3',
        html,
    )
    html = re.sub(
        r'(<link\b[^>]*\bhref=")(?:\.\./|\./)?(doc\.css|tokens/core\.css|tools/web/mock\.css)(")',
        rf'\g<1>{cdn}/\2\3',
        html,
    )
    banner = f"<!-- Live docs-kit@{version} via jsDelivr CDN ({cdn}/) — View Source & copy anywhere! -->\n"
    if "Live docs-kit@" not in html:
        html = re.sub(r'(<!doctype html>\s*)', rf'\1{banner}', html, count=1, flags=re.I)
    return html

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default=str(KIT / "_site"))
    ap.add_argument("--local", action="store_true", help="Keep local relative URLs instead of rewriting to jsDelivr CDN")
    args = ap.parse_args()

    version = (KIT / "VERSION").read_text(encoding="utf-8").strip()
    cdn = f"https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@{version}"
    out = pathlib.Path(args.out).resolve()
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True, exist_ok=True)

    for name in COPY_ITEMS:
        src = KIT / name
        dst = out / name
        if not src.exists():
            continue
        if src.is_dir():
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)

    rewritten = 0
    if not args.local:
        for html_file in [
            out / "index.html",
            out / "gallery.html",
            out / "portal" / "builder.html",
            *sorted((out / "demos").glob("*.html")),
            *sorted((out / "starters").glob("*.html")),
            *sorted((out / "examples").glob("*.html")),
        ]:
            if html_file.exists():
                text = html_file.read_text(encoding="utf-8")
                html_file.write_text(rewrite_to_cdn(text, cdn, version), encoding="utf-8")
                rewritten += 1

    print(f"built {out} ({rewritten} HTML pages wired to {cdn if not args.local else 'local paths'})")

if __name__ == "__main__":
    main()
