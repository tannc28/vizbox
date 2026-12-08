---
name: docs-kit
description: Build visual HTML pages, blogs, explainers, specs, slide decks, or standalone illustrations (editorial illustrations, storyboards, conceptual diagrams, multi-zone flows, API contracts, web mockups, live sandboxes, charts) with docs-kit v1.0 CDN — headless core.js or multi-shell page.js. Zero lock-in.
---

# Writing pages & visual widgets with docs-kit (v1.0.0)

Instructions for any assistant (or person) building an HTML page, blog post, explainer, architecture spec, UX mockup,
slide deck, or standalone visual widget with docs-kit. Zero build step, works offline over `file://` and via jsDelivr CDN.

> **MCP Server (recommended for AI coding agents)**:
> `claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp`
> Exposes 7 zero-dependency tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`) plus `dk://` progressive topic resources.

## 1. Choose how much of the kit you want (Zero Lock-In)

| Mode | Script tag | What the kit touches | Best for |
|---|---|---|---|
| **Headless (`core.js`)** | `<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js" defer></script>` | **Nothing on your page.** Zero global CSS resets, zero TOC/layout injection. Only renders `<dk-*>` widgets & `pre.mermaid`, inheriting your `--dk-*` colors/fonts. | Custom blogs, Tailwind/Bootstrap/Astro/Next/VitePress/Ghost sites, 100% custom designs. |
| **Instant Page (`page.js`)** | `<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/page.js" data-shell="blog"></script>` | Renders `<script type="text/markdown">` + loads ONE opt-in layered shell (`@layer dk.*`): `doc` \| `blog` \| `magazine` \| `slides` \| `bento` \| `none`. | Fast 1-file HTML pages by humans or AI in radically different visual styles. |
| **Classic Tech Doc (`doc.js`)** | `<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/doc.js"></script>` | Same as `page.js` with `data-shell="doc"` (sidebar TOC + `<doc-*>` backward compatibility). | Technical specs, RFCs, runbooks. |

### Minimal Instant Page template

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page title</title>
<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/page.js" data-shell="blog"></script>

<script type="text/markdown">
# Page title

One paragraph stating what this page explains.

## First section
…
</script>
```

Set `data-shell="doc|blog|magazine|slides|bento|none"` and optional `data-theme="light|paper|mono|sepia|dark|blueprint"` (6 WCAG-calibrated themes) on `<html>`.
All kit styles live inside `@layer dk.*`, so ANY `<style>` you write overrides the kit cleanly without `!important`.
Opt out of specific behaviors anytime via `data-chrome="none"`, `data-no-autolayout`, `data-no-autotable`, `data-no-persist`.

## 2. Visual Decision Tree — Pick the right tool fast (51 Tools)

| What you want to show | Markdown fence | HTML tag |
|---|---|---|
| **Studio vector illustrations** (Open Doodles, Humaaans, GitLab Tech Spots, Flowbite 3D) | ```` ```illust ```` (`name: doodle:coffee`) | `<dk-illust name="doodle:*\|human:*\|spot:*\|flowbite:*\|gitlab:*" tone="accent" height="200">` (46 offline CC0/MIT + 300+ CDN, auto Light/Dark, Export SVG/PNG) |
| **Editorial characters / storyboard / physical scene / camera ROI** | ```` ```scene clean\|sketch strip cols=3 ```` or ```` ```scene clean stage ```` | `<dk-scene>` (`body="editorial\|flat\|bean\|stick"`, `hair=short\|bob\|part\|wave\|bun\|cap`, `glasses`, 16 poses, 19+ props, speech bubbles, Export SVG/PNG) |
| **Conceptual diagram** (feedback loop, iceberg, 2×2 matrix, pyramid, funnel, Venn, trade-off scale) | ```` ```diagram cycle\|iceberg\|quadrant\|pyramid\|funnel\|venn\|scale [sketch] ```` | `<dk-diagram type="…">` |
| **System / business flow with zones, real arrowheads & return loops** | ```` ```flow static\|interactive ortho\|curve [sketch] ```` | `<dk-flow>` + `<dk-zone>` + `<dk-node icon="…">` + `<dk-hop back dashed>` |
| **Flowchart, sequence, ER, state, Gantt, mind map** | ```` ```mermaid [sketch] [elk] ```` | `<pre class="mermaid" data-look="handDrawn">` |
| **Excalidraw hand-drawn whiteboard** | ```` ```excalidraw ```` (JSON) | `<dk-excalidraw>` (JSON or exported `<svg>`) |
| **Upgrade ANY custom/Figma/AI `<svg>`** (sketchify, dark-mode, Panzoom zoom, Export SVG/PNG) | — | `<dk-svg [sketch] [dark="adaptive\|dim\|paper\|invert"]>` |
| **Headless callout / admonition** (`note`, `tip`, `info`, `warn`, `danger`, `ok`) | ```` ```callout tip title="…" [collapsible] ```` | `<dk-callout tone="note\|tip\|info\|warn\|danger\|ok" title="…" [collapsible] [open]>` |
| **Feature / bento / link card grid** | ```` ```cards cols=3 ```` (`icon \| Title \| Desc \| href \| badge`) | `<dk-cards cols="2\|3\|4"><dk-card icon="…" title="…" badge="…" href="…">` |
| **Synced package-manager / multi-CLI command bar** | ```` ```cmd ```` or ```` ```command ```` | `<dk-command pkg="@tannc26/docs-kit" mode="npx\|add\|dev\|run">init demo.html</dk-command>` |
| **Numbered step guide (static rail or interactive walkthrough)** | HTML `<dk-steps static>` | `<dk-steps static>` (vertical numbered rail) or `<dk-steps>` (interactive stepper) |
| **Live interactive HTML+CSS+JS web demo** (zero CSS conflict!) | ```` ```preview [editable] ```` | `<dk-preview>` (sandboxed `iframe` + Desktop/Tablet/Mobile toggles) |
| **Web / Mobile UI mockup with state switching** | — | `<dk-mock url="…" [wireframe]>` + `<section data-state="Filled\|Empty\|Error">` + `.mw-*` / `.mm-*` inside `<dk-device model="phone\|tablet\|laptop\|browser">` |
| **Explorable / interactive sliders & formulas (0 lines of JS!)** | — | `<dk-state x="6">` + `<dk-slider bind="x">` + `<dk-toggle>` + `<dk-out expr="…">` |
| **Charts from CSV or full ECharts JSON** | ```` ```chart bar\|line\|area\|hbar\|pie\|donut\|scatter ```` | `<dk-chart type="…">` |
| **Vega-Lite analytical chart** | ```` ```vega-lite ```` | `<dk-vega>` |
| **Sortable / filterable table** (works headless too!) | Markdown table or ```` ```table ```` + CSV | `<dk-table>` |
| **HTTP API contract, DB/type schema, repo file tree, sparkline KPI strip, Copy as Markdown** | ```` ```api ````, ```` ```schema ````, ```` ```tree ````, ```` ```kpi ```` | `<dk-api>`, `<dk-schema>`, `<dk-tree>`, `<dk-kpi>`, `<dk-copy-md>` |
| **Highlighted code / Before-After diff / JSON tree / Terminal / Cron / Math** | ```` ```lang ````, ```` ```terminal ````, ```` ```cron ````, ```` ```math ```` | `<dk-code>`, `<dk-diff>`, `<dk-json>`, `<dk-cast>`, `<dk-cron>`, `<dk-math>` |
| **Annotated image/SVG, Comparison, Tabs, Drawer, Deep-dive card, Sidenote, Glossary, Map, Scrolly** | HTML inside Markdown | `<dk-figure>`+`<dk-pin>`, `<dk-compare>`, `<dk-tabs>`, `<dk-drawer>`, `<dk-peek>`, `<dk-note>`, `<dk-sidenote>`, `<dk-term>`+`<dk-glossary>`, `<dk-timeline>`, `<dk-map>`, `<dk-scrolly>`, `<dk-video>`, `<dk-icon>` |

## 3. Compact DSL Examples (Write 8 lines instead of 150 lines of SVG)

### Editorial character storyboard (`scene`)
````markdown
```scene clean strip cols=3
[1 · Arriving home]
  actor u body=editorial hair=short pose=tired prop=phone @26,70 label="You"
  prop door kind=door @76,66 label="Charger shelf"
  u -> door : "Plug in at door" (up)
[2 · Dinner table]
  actor u body=editorial hair=short pose=happy mood=happy @50,70 say="Uninterrupted meal!"
[3 · 15-min focus]
  actor u body=editorial hair=bob glasses pose=sit-desk prop=laptop @50,70 think="Headphones ready"
```
````

### Conceptual diagram (`diagram`)
````markdown
```diagram cycle title="Evening habit loop"
1. Mental fatigue | 6h of deep work drains focus
2. Phone cue      | Couch + phone in hand
3. Endless feed   | Autoplay removes stopping cues
4. Late sleep     | Hidden fatigue fuels tomorrow
```
````

### Multi-zone flow (`flow`)
````markdown
```flow static ortho
zone edge "Edge Site" tone=info
  gate [device] "QR Gate" : Scans ticket + counts entry
zone center "Center Cloud" tone=accent
  api [service] "Ticket API" : Reconciles session
  db [db] "Postgres" : group_session
  alert [warn] "Orchestrator" : Mismatch alert

gate -> api : "1. scan + pass"
api -> db : "2. persist"
api -> alert : "3. diff > 0" (warn, dashed)
alert -> gate : "Cancel if matched" (bad, dashed, back)
```
````

### Quickstart blocks (`callout`, `cards`, `cmd`)
````markdown
```cmd
npm  | npx @tannc26/docs-kit init demo.html
pnpm | pnpm dlx @tannc26/docs-kit init demo.html
bun  | bunx @tannc26/docs-kit init demo.html
```

```callout tip title="Headless-safe"
All docs-kit rules live inside @layer dk.* so host styles always win without !important.
```

```cards cols=3
bolt   | Zero build   | Drop one script tag into any HTML or Markdown page | #start | Fast
layers | Headless CSS | @layer dk.* isolation works with Tailwind & Astro  | #css   | Safe
cpu    | MCP Server   | 7 zero-dep tools for Claude Code, Cursor & VS Code | #mcp   | AI
```
````

## 4. Extensibility, CLI & Rules for Great Pages

- **Customize freely without fighting the kit**: override `--dk-accent`, `--dk-bg`, `--dk-surface`, `--dk-ink`, `--dk-sans`, `--dk-serif`, `--dk-radius` in a small `<style>`. Register your own tools, fences, stamps, diagrams, or themes via `DK.registerTool()`, `DK.registerFence()`, `DK.registerStamp()`, `DK.registerDiagram()`, `DK.registerTheme()`.
- **Live themes, no page reloads**: calling `DK.setTheme('dark')` or cycling across all 6 themes (`light`, `paper`, `mono`, `sepia`, `dark`, `blueprint`) updates Mermaid, ECharts, MapLibre, graphs, scenes, diagrams, diffs, and previews in place.
- **Keep surface prose short, layer details down**: pair short paragraphs with visuals (`<dk-illust>`, `<dk-scene>`, `<dk-diagram>`, `<dk-flow>`, `<dk-mock>`). Group siblings into `<dk-tabs>`, contrasts into `<dk-compare>`, feature links into `<dk-cards>`, notes into `<dk-callout>`, deep dives into `<dk-drawer>` or `<dk-peek>`, margin remarks into `<dk-sidenote>`.
- **Universal payload convention**: every tool accepts `src="#id"`, a child `<script type="...">` / `<template>`, or direct text consistently.
- **Export, CLI & zero lock-in**: every visual exposes `el.toSVG()`, `DK.exportPNG(svgEl, { scale: 2, mode: 'copy' })`, and a hover toolbar/lightbox to copy/download standalone SVG or 2x Retina PNG. Use `npx @tannc26/docs-kit dev`, `check`, `export-svg --theme both --png`, or `bake` (zero-CDN static HTML export).
- **Labels / i18n**: override UI labels in any language with `<script type="application/json" id="dk-labels">{"toc": "Sommaire"}</script>`.
- **Progressive topic docs**: read only the topic guide you need under `llms/` (`illustrate.txt`, `flow.txt`, `web.txt`, `interactive.txt`, `data.txt`, `shells.txt`) or copy from `recipes/` and `starters/`.

## 5. Component reference

Every `<dk-*>` tool's attributes and DSL syntax live in `reference.md` next to this file (or topic packs under `llms/`).
After writing a page, run `npx @tannc26/docs-kit check <page.html>` or `docs-kit-check <page.html>` (when Chrome is available) to catch DOM, JS, broken-image, overflow and SVG errors.
