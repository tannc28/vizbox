#!/usr/bin/env python3
"""Compile any docs-kit page into a single, zero-CDN standalone static HTML file.

  python3 bin/bake.py page.html -o dist/page-static.html

Renders Markdown, <dk-scene>, <dk-diagram>, <dk-flow>, <dk-svg>, Mermaid, charts, tables, code and maths via
headless Chrome (?eager), inlines all active local kit stylesheets, removes external runtime script tags, and
writes a self-contained HTML page that opens cleanly offline, with JS disabled, and is fully SEO-indexable.
"""
import argparse, os, pathlib, re, shutil, subprocess, sys

KIT = pathlib.Path(__file__).resolve().parent.parent

def find_chrome():
    return os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")

def inline_local_css(html, base_dir):
    def repl(m):
        href = m.group(1)
        if href.startswith(("http://", "https://", "data:")):
            return m.group(0)
        p = pathlib.Path(href.replace("file://", "")) if href.startswith("file://") else (base_dir / href)
        if not p.exists():
            return m.group(0)
        css = p.read_text(encoding="utf-8")
        # Strip @font-face relative woff2 urls so static file uses crisp system fallbacks without broken relative URLs
        css = re.sub(r"@font-face\s*\{[^}]*\}", "", css)
        # Resolve one level of @import url("...")
        def imp(im):
            ip = p.parent / im.group(1)
            return ip.read_text(encoding="utf-8") if ip.exists() else ""
        css = re.sub(r'@import\s+url\(["\']([^"\']+)["\']\);?', imp, css)
        css = re.sub(r"@font-face\s*\{[^}]*\}", "", css)
        return f"<style data-baked=\"{p.name}\">\n{css}\n</style>"
    return re.sub(r'<link[^>]+rel=["\']stylesheet["\'][^>]+href=["\']([^"\']+)["\'][^>]*>', repl, html)

def bake(src_path, out_path):
    chrome = find_chrome()
    if not chrome:
        sys.exit("bake.py needs google-chrome or chromium (set CHROME=/path/to/chrome)")
    src = pathlib.Path(src_path).resolve()
    if not src.exists():
        sys.exit(f"file not found: {src}")
    cmd = [
        chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--enable-unsafe-swiftshader",
        "--virtual-time-budget=15000", "--dump-dom", f"file://{src}?eager",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    dom = proc.stdout
    if not dom.strip():
        sys.exit(f"Chrome returned empty DOM for {src}\n{proc.stderr}")

    # Remove dynamic kit script tags and prefetch links so the baked page has zero runtime / CDN dependency
    dom = re.sub(r'<script[^>]+src=["\'][^"\']*(?:core|page|doc|vendor/|tools/)[^"\']*\.js["\'][^>]*></script>\s*', "", dom)
    dom = re.sub(r'<link[^>]+rel=["\']prefetch["\'][^>]*>\s*', "", dom)
    dom = dom.replace("docs-css-wait", "")
    dom = inline_local_css(dom, src.parent)

    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(dom, encoding="utf-8")
    print(f"baked {src.name} -> {out} ({out.stat().st_size:,} bytes, zero-CDN standalone)")

def main():
    ap = argparse.ArgumentParser(description="Bake a docs-kit HTML page into a zero-CDN static HTML file.")
    ap.add_argument("input", help="Source HTML file")
    ap.add_argument("-o", "--output", help="Destination HTML file (default: <stem>.static.html)")
    args = ap.parse_args()
    out = args.output or str(pathlib.Path(args.input).with_suffix(".static.html"))
    bake(args.input, out)

if __name__ == "__main__":
    main()
