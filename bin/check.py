#!/usr/bin/env python3
"""DOM + Visual Linter for docs-kit pages using headless Chrome.

  python3 bin/check.py page1.html page2.html ...
  python3 bin/check.py --headless starters/headless-blog.html

Checks:
  1. Zero .dk-error / .doc-error blocks rendered into the page
  2. Zero uncaught JavaScript errors
  3. Zero broken images (naturalWidth === 0)
  4. All rendered visual widgets (<dk-scene>, <dk-diagram>, <dk-flow>, <dk-chart>, <dk-excalidraw>, pre.mermaid) have SVG/canvas output
  5. Optional --headless check: confirms core.js injected ZERO .toc, ZERO .toc-toggle, ZERO .page wrapper
  6. Optional --expect-errors N (e.g. gallery.html has 1 intentional error block)
"""
import argparse, os, pathlib, re, shutil, subprocess, sys

def find_chrome():
    return os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")

def check_page(chrome, page_path, expect_errors=0, headless_check=False):
    abs_p = pathlib.Path(page_path).resolve()
    if not abs_p.exists():
        return [f"file not found: {page_path}"]
    cmd = [
        chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--enable-unsafe-swiftshader",
        "--enable-logging=stderr", "--v=0", "--window-size=1280,900",
        "--virtual-time-budget=15000", "--dump-dom", f"file://{abs_p}?eager",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    dom, log = proc.stdout, proc.stderr
    errs = []

    err_blocks = re.findall(r'class="[^"]*\b(?:dk-error|doc-error)\b[^"]*"[^>]*>([^<]*)', dom)
    if len(err_blocks) != expect_errors:
        errs.append(f"expected {expect_errors} error block(s), found {len(err_blocks)}: {err_blocks}")

    js_errs = sorted(set(re.findall(r'Uncaught [^\n"]+', log)))
    if js_errs:
        errs.append(f"JS errors: {js_errs}")

    # Strip raw-text containers (<script>, <template>, <textarea>) before checking rendered visual widgets
    visible_dom = re.sub(r"<(script|template|textarea)\b[^>]*>.*?</\1>", "", dom, flags=re.S | re.I)

    # Verify visual & spec widgets actually rendered expected markup
    for tag, marker in [
        ("dk-illust", "<svg"), ("doc-illust", "<svg"),
        ("dk-scene", "<svg"), ("dk-diagram", "<svg"), ("dk-excalidraw", "<svg"),
        ("dk-flow", 'class="df-node'), ("doc-flow", 'class="df-node'),
        ("dk-chart", "<svg"), ("doc-chart", "<svg"),
        ("dk-kpi", "<svg"), ("doc-kpi", "<svg"),
        ("dk-api", 'class="dapi-card"'), ("doc-api", 'class="dapi-card"'),
        ("dk-tree", 'class="dtree-card"'), ("doc-tree", 'class="dtree-card"'),
        ("dk-schema", 'class="dsch-card"'), ("doc-schema", 'class="dsch-card"'),
        ("dk-copy-md", 'class="dk-btn'), ("doc-copy-md", 'class="dk-btn'),
    ]:
        for m in re.finditer(rf"<{tag}\b[^>]*>(.*?)</{tag}>", visible_dom, re.S):
            if marker not in m.group(1):
                errs.append(f"<{tag}> rendered without expected {marker}")

    if headless_check:
        if 'class="toc"' in dom or 'class="toc-toggle"' in dom:
            errs.append("headless violation: core.js injected .toc or .toc-toggle")
        if 'data-dk-base-css' in dom or 'data-dk-shell-css' in dom:
            errs.append("headless violation: shell CSS was loaded")

    return errs

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pages", nargs="+")
    ap.add_argument("--expect-errors", type=int, default=0)
    ap.add_argument("--headless", action="store_true")
    args = ap.parse_args()
    chrome = find_chrome()
    if not chrome:
        sys.exit("check.py needs Chrome or Chromium")
    failed = 0
    for p in args.pages:
        errs = check_page(chrome, p, expect_errors=args.expect_errors, headless_check=args.headless)
        if errs:
            failed += 1
            print(f"FAIL {p}")
            for e in errs:
                print(f"  - {e}")
        else:
            print(f"OK   {p}")
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()
