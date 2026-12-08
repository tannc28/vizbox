#!/usr/bin/env python3
"""Build progressive AI documentation from AGENTS.md and every tool header comment:
  - llms.txt              (compact 3-4 KB router linking to topic packs)
  - llms/<group>.txt      (focused 3-6 KB topic packs: illustrate, flow, web, interactive, data, shells)
  - llms-full.txt         (complete single-URL guide + reference)
  - plugin/skills/docs-kit/SKILL.md + reference.md
  - syncs VERSION into package.json, plugin.json, AGENTS.md, README.md

  build-llms.py           write all generated files
  build-llms.py --check   exit 1 if any generated file is out of date
"""
import json, pathlib, re, sys

KIT = pathlib.Path(__file__).resolve().parent.parent
VERSION = (KIT / "VERSION").read_text(encoding="utf-8").strip()
CDN = f"https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@{VERSION}"
KIT_URL = re.compile(r"https://cdn\.jsdelivr\.net/(?:gh/tannc28/docs-kit|npm/(?:@tannc26/)?docs-kit)@[^/\s\"'`)]+")

GROUPS = [
    ("illustrate", "Editorial Illustrations, Storyboards & Conceptual Diagrams"),
    ("flow", "System Flows, Swimlanes, Diagrams & Arrows"),
    ("web", "Web & Mobile UI Mockups, Device Frames & Live Sandboxes"),
    ("interactive", "Callouts, Cards, Steps, Reactive State, Tabs, Drawers, Sidenotes, Scrollytelling & Copy-MD"),
    ("data", "Commands, APIs, Schemas, File Trees, KPIs, Charts, Tables, Code, Diffs, JSON, Maps, Math & Icons"),
]

def pinned(text):
    return KIT_URL.sub(CDN, text)

def header(path):
    m = re.match(r"\s*/\*(.*?)\*/", path.read_text(encoding="utf-8"), re.S)
    return re.sub(r"^ {0,3}", "", m.group(1).strip("\n"), flags=re.M).rstrip() if m else ""

def summary(path, text):
    first = text.splitlines()[0] if text else ""
    if " — " not in first:
        return first.strip()
    return first.split(" — ", 1)[1].rstrip(".")

def tags_of(path):
    raw = path.read_text(encoding="utf-8")
    tags = re.findall(r"DK\.define\('([a-z0-9-]+)'", raw)
    if not tags:
        tags = re.findall(r"customElements\.define\('([a-z0-9-]+)'", raw)
    seen = []
    for t in tags:
        if t not in seen:
            seen.append(t)
    primary = f"dk-{path.stem}"
    if primary in seen:
        seen.remove(primary)
        seen.insert(0, primary)
    return seen

def plugin_manifest():
    path = KIT / "plugin/.claude-plugin/plugin.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data = {"name": data["name"], "version": VERSION, **{k: v for k, v in data.items() if k not in ("name", "version")}}
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"

def package_manifest():
    path = KIT / "package.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data["version"] = VERSION
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"

def build_shells_pack():
    lines = [
        f"# docs-kit v{VERSION} — Shells, Themes & Headless Mode",
        "",
        f"Headless (0% global CSS): `<script src=\"{CDN}/core.js\" defer></script>`",
        f"Instant Page (opt-in shell): `<script src=\"{CDN}/page.js\" data-shell=\"blog\"></script>`",
        "MCP Server (zero-dep stdio): `claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp`",
        "",
        "## Available Shells (`@layer dk.shell`)",
        "",
    ]
    for p in sorted((KIT / "shells").glob("*.css")):
        if p.name == "base.css":
            continue
        lines.append(f"- `{p.stem}` (`shells/{p.name}`): {summary(p, header(p))}")
    lines += [
        "- `none`: Markdown + `<dk-*>` tools with zero layout CSS.",
        "- Density modes: add `data-density=\"compact\"` (dense reference/runbook) or `data-density=\"airy\"` (roomy editorial) on `<script src=\"page.js\">` or `<html>`.",
        "",
        "## Built-in Themes (`data-theme=\"…\"` on `<html>` — 6 WCAG AA themes)",
        "- `light`, `paper` (editorial teal/cream), `mono` (monochrome Swiss graphite), `sepia` (warm paper), `dark` (auto-follows OS when `data-theme` is unset), `blueprint` (dark technical navy).",
        "- Override any `--dk-*` token (`--dk-accent`, `--dk-bg`, `--dk-surface`, `--dk-ink`, `--dk-sans`, `--dk-serif`, `--dk-sketch`, `--dk-radius`) in plain `<style>` — never needs `!important`.",
        "",
        "## Extension Hooks (`window.DK`)",
        "- `DK.configure({ theme, themes, labels, mermaid, echarts, rough })`",
        "- `DK.registerTool(tag, spec)` · `DK.registerFence(lang, fn)` · `DK.registerLib(name, spec)`",
        "- `DK.registerStamp(name, fn)` · `DK.registerDiagram(type, fn)` · `DK.registerTheme(name, vars)` · `DK.registerIcon(name, svg)`",
        "- `DK.serializeSVG(svgEl)` · `DK.exportPNG(svgEl, { scale: 2, mode: 'copy' | 'download' })` · `DK.toMarkdown(root)`",
        "",
    ]
    return "\n".join(lines)

def build():
    out = {}
    router = [
        "# docs-kit",
        "",
        "> 51 zero-build CDN web components for editorial illustrations, storyboards, conceptual diagrams, multi-zone flows,",
        "> API contracts, interactive web mockups, live HTML sandboxes, reactive explainers, charts, and multi-shell pages. Headless-first, zero lock-in.",
        "",
        f"- Headless (0% layout CSS, any blog/site): `<script src=\"{CDN}/core.js\" defer></script>`",
        f"- Instant Page (`doc|blog|magazine|slides|bento|none`): `<script src=\"{CDN}/page.js\" data-shell=\"blog\"></script>`",
        "- Zero-dep CLI & MCP Server: `npx @tannc26/docs-kit init demo.html` · `claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp`",
        "",
        "## Progressive Topic Packs (read only what you need)",
        "",
        f"- [Guide & Decision Tree]({CDN}/AGENTS.md): start here — mode selection, compact DSLs, rules",
        f"- [Shells, Themes & Extension API]({CDN}/llms/shells.txt): 5 shells, 6 themes (`light|paper|mono|sepia|dark|blueprint`), headless opt-outs, `window.DK` hooks",
    ]
    all_ref = []
    for gdir, gtitle in GROUPS:
        files = sorted(p for p in (KIT / "tools" / gdir).glob("*.js") if p.name not in ("icons-pack.js", "art-pack.js"))
        pack_lines = [f"# docs-kit v{VERSION} — {gtitle}", ""]
        tag_summaries = []
        for p in files:
            hdr = header(p)
            ts = tags_of(p)
            heading = ", ".join(ts) if ts else p.stem
            pack_lines += [f"## {heading}", "", "```text", hdr, "```", ""]
            all_ref += [f"### {heading}", "", "```text", hdr, "```", ""]
            if ts:
                tag_summaries.extend(f"`<{t}>`" for t in ts)
            elif p.stem == "stamps":
                tag_summaries.append("`DK_STAMPS`")
        if gdir == "flow":
            tag_summaries.append("`pre.mermaid`")
        out[f"llms/{gdir}.txt"] = "\n".join(pack_lines).rstrip() + "\n"
        router.append(f"- [{gtitle}]({CDN}/llms/{gdir}.txt): {', '.join(tag_summaries)}")

    out["llms/shells.txt"] = build_shells_pack()

    router += [
        "",
        "## Complete Single-File Reference & Examples",
        "",
        f"- [Full reference]({CDN}/llms-full.txt): guide + runtime + every tool reference in one file",
        f"- [Public Portal]({CDN}/index.html): interactive 51-tool catalog & live theme playground",
        f"- [Visual Studio Builder]({CDN}/portal/builder.html): shareable `#s=` diagrams, illustrations & 2x PNG export",
        f"- [Gallery]({CDN}/gallery.html): every component running live",
        "",
    ]
    out["llms.txt"] = "\n".join(router)

    guide = pinned((KIT / "AGENTS.md").read_text(encoding="utf-8")).rstrip()
    full = [
        guide, "",
        "## 5. Headless Core Runtime (`core.js`)", "", "```text", header(KIT / "core.js"), "```", "",
        "## 6. Instant Page Runtime (`page.js`)", "", "```text", header(KIT / "page.js"), "```", "",
        "## 7. Complete Tool Reference", "",
        *all_ref,
    ]
    out["llms-full.txt"] = "\n".join(full).rstrip() + "\n"

    skill = "\n".join([
        "---",
        "name: docs-kit",
        "description: Build visual HTML pages, blogs, explainers, specs, slide decks, or standalone illustrations"
        " (editorial illustrations, storyboards, conceptual diagrams, multi-zone flows, API contracts, web mockups, live sandboxes, charts) with"
        " docs-kit v1.0 CDN — headless core.js or multi-shell page.js. Zero lock-in.",
        "---",
        "",
        guide,
        "",
        "## 5. Component reference",
        "",
        "Every `<dk-*>` tool's attributes and DSL syntax live in `reference.md` next to this file (or topic packs under `llms/`).",
        "After writing a page, run `npx @tannc26/docs-kit check <page.html>` or `docs-kit-check <page.html>` (when Chrome is available) to catch DOM, JS, broken-image, overflow and SVG errors.",
        "",
    ])
    ref_doc = "\n".join([f"# docs-kit v{VERSION} tool reference", "", "Generated from `tools/*/*.js` headers.", "", *all_ref]).rstrip() + "\n"

    out["plugin/skills/docs-kit/SKILL.md"] = skill
    out["plugin/skills/docs-kit/reference.md"] = ref_doc
    out["plugin/.claude-plugin/plugin.json"] = plugin_manifest()
    out["package.json"] = package_manifest()
    out["AGENTS.md"] = pinned((KIT / "AGENTS.md").read_text(encoding="utf-8"))
    out["README.md"] = pinned((KIT / "README.md").read_text(encoding="utf-8"))
    return out

def main():
    files = build()
    if sys.argv[1:] == ["--check"]:
        stale = [n for n, text in files.items() if not (KIT / n).exists() or (KIT / n).read_text(encoding="utf-8") != text]
        if stale:
            print("out of date, run bin/build-llms.py:", ", ".join(stale))
            sys.exit(1)
        print("llms files up to date")
        return
    for name, text in files.items():
        dest = KIT / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf-8")
        print(f"wrote {name} ({len(text)} bytes)")

if __name__ == "__main__":
    main()
