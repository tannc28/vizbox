#!/usr/bin/env python3
"""DOM + Visual Linter for docs-kit pages using headless Chrome.

  python3 bin/check.py page1.html page2.html ...
  python3 bin/check.py --headless starters/headless-blog.html

Checks:
  1. Zero .dk-error / .doc-error blocks rendered into the page
  2. Zero uncaught JavaScript errors
  3. Zero broken images (missing/empty <img src>, missing/corrupt local image files, invalid data: URIs, or load errors)
  4. All rendered visual & headless widgets (<dk-illust>, <dk-scene>, <dk-diagram>, <dk-flow>, <dk-chart>, <dk-excalidraw>, <dk-kpi>, <dk-api>, <dk-tree>, <dk-schema>, <dk-copy-md>, <dk-callout>, <dk-cards>, <dk-command>) have expected rendered output
  5. Optional --headless check: confirms core.js injected ZERO .toc, ZERO .toc-toggle, ZERO shell CSS
  6. Optional --expect-errors N (e.g. gallery.html has 1 intentional error block)
"""
import argparse, base64, os, pathlib, re, shutil, subprocess, sys, urllib.parse

def find_chrome():
    return os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")

def check_img_src(src, base_dir):
    s = (src or "").strip()
    if not s:
        return "empty or missing src"
    low = s.lower()
    if low.startswith(("http://", "https://", "//", "blob:")):
        return None
    if low.startswith("data:image/"):
        if "," not in s:
            return f"malformed data URI ({s[:48]})"
        meta, payload = s.split(",", 1)
        if not payload.strip():
            return f"empty data URI ({meta})"
        if ";base64" in meta.lower():
            try:
                raw = base64.b64decode(payload, validate=True)
                if not raw:
                    return f"empty base64 image ({meta})"
            except Exception:
                return f"invalid base64 image ({meta})"
        elif "svg+xml" in meta.lower():
            decoded = urllib.parse.unquote(payload)
            if "<svg" not in decoded.lower():
                return f"invalid inline SVG data URI ({meta})"
        return None

    rel = s
    if low.startswith("file://"):
        rel = urllib.parse.unquote(s[7:])
        target = pathlib.Path(rel)
    else:
        rel = urllib.parse.unquote(re.split(r"[?#]", s, maxsplit=1)[0])
        target = (base_dir / rel).resolve()
    if not target.is_file():
        return f"missing local image {src!r}"
    if target.stat().st_size == 0:
        return f"empty local image {src!r}"
    ext = target.suffix.lower()
    head = target.read_bytes()[:64]
    if ext == ".png" and not head.startswith(b"\x89PNG\r\n\x1a\n"):
        return f"corrupt PNG image {src!r}"
    if ext in (".jpg", ".jpeg") and not head.startswith(b"\xff\xd8\xff"):
        return f"corrupt JPEG image {src!r}"
    if ext == ".gif" and not head.startswith((b"GIF87a", b"GIF89a")):
        return f"corrupt GIF image {src!r}"
    if ext == ".webp" and not (head.startswith(b"RIFF") and head[8:12] == b"WEBP"):
        return f"corrupt WebP image {src!r}"
    if ext == ".svg" and b"<svg" not in target.read_bytes()[:4096].lower():
        return f"invalid SVG image {src!r}"
    return None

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

    # Check rendered <img> tags for missing/empty/corrupt sources + Chrome resource load errors
    broken_imgs = []
    for m in re.finditer(r"<img\b([^>]*)>", visible_dom, re.I):
        attrs = m.group(1)
        src_m = re.search(r'\bsrc\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', attrs, re.I)
        srcset_m = re.search(r'\bsrcset\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', attrs, re.I)
        src = (src_m.group(1) if src_m and src_m.group(1) is not None else (src_m.group(2) if src_m else ""))
        srcset = (srcset_m.group(1) if srcset_m and srcset_m.group(1) is not None else (srcset_m.group(2) if srcset_m else ""))
        if not src.strip() and srcset.strip():
            continue
        reason = check_img_src(src, abs_p.parent)
        if reason:
            broken_imgs.append(reason)
    for m in re.finditer(r"Failed to load resource:[^\n]*(?:\.(?:png|jpe?g|gif|webp|avif|svg)|ERR_FILE_NOT_FOUND)[^\n]*", log, re.I):
        line = m.group(0).strip()
        if "favicon.ico" not in line and line not in broken_imgs:
            broken_imgs.append(line)
    if broken_imgs:
        errs.append(f"broken image(s): {'; '.join(broken_imgs)}")

    # Verify visual, spec, and headless UI widgets actually rendered expected markup
    for tag, marker in [
        ("dk-illust", "<svg"), ("doc-illust", "<svg"),
        ("dk-scene", "<svg"), ("doc-scene", "<svg"),
        ("dk-diagram", "<svg"), ("doc-diagram", "<svg"),
        ("dk-excalidraw", "<svg"), ("doc-excalidraw", "<svg"),
        ("dk-flow", 'class="df-node'), ("doc-flow", 'class="df-node'),
        ("dk-chart", "<svg"), ("doc-chart", "<svg"),
        ("dk-kpi", "<svg"), ("doc-kpi", "<svg"),
        ("dk-api", 'class="dapi-card"'), ("doc-api", 'class="dapi-card"'),
        ("dk-tree", 'class="dtree-card"'), ("doc-tree", 'class="dtree-card"'),
        ("dk-schema", 'class="dsch-card"'), ("doc-schema", 'class="dsch-card"'),
        ("dk-copy-md", 'class="dk-btn'), ("doc-copy-md", 'class="dk-btn'),
        ("dk-callout", 'class="dkco-head"'), ("doc-callout", 'class="dkco-head"'),
        ("dk-cards", 'class="dkcd-card'), ("doc-cards", 'class="dkcd-card'),
        ("dk-command", 'class="dkcmd-card"'), ("doc-command", 'class="dkcmd-card"'),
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
