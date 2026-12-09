---
name: vizbox
description: Build fast interactive AI artifacts, visual HTML pages, blogs, explainers, specs, slide decks, or standalone illustrations (Three.js 3D, editorial illustrations, storyboards, conceptual diagrams, mindmaps, multi-zone flows, ERDs, Gantt, Kanban, API contracts, web mockups, live sandboxes, charts) with VizBox v0.1.0 CDN — headless core.js (0% CSS lock-in) or multi-shell page.js. Apache-2.0.
---

# Building Web Pages & Fast AI Artifacts with VizBox (v0.1.0)

Instructions for any AI assistant (or human author) building an interactive AI artifact, custom web page, blog post,
explainer, architecture spec, UX mockup, slide deck, or standalone visual widget with **VizBox** (`vizbox`, Apache-2.0).
Zero build step, zero CSS lock-in, works offline over `file://` and via jsDelivr CDN.

> **MCP Server (recommended for AI coding agents)**:
> `claude mcp add vizbox -- npx -y vizbox mcp`
> Exposes 7 zero-dependency tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `vz://` progressive topic resources, and 4 prompts (`create-artifact`, `create-doc`, `create-explainer`, `create-slides`).

## 1. Choose Your Creative Freedom Level (Zero Lock-In)

Why use VizBox when generating artifacts or pages? Write **10 lines of `<vz-*>` DSL instead of 400 lines of hand-coded SVG/CSS**, while keeping **100% creative control** over the page layout, typography, colors, and custom HTML/JS around the widgets.

| Mode | Script tag | What VizBox touches | Best for |
|---|---|---|---|
| **Headless / Custom AI Artifact (`core.js`)** | `<script src="https://cdn.jsdelivr.net/npm/vizbox@0.1.0/core.js" defer></script>` | **Nothing outside `<vz-*>` tags.** Zero global CSS resets, zero TOC/layout injection. Widgets live inside `@layer vz.*` and inherit your `--vz-*` tokens. | Fast bespoke AI artifacts (`--shell artifact`), custom dashboards, portfolios, Tailwind/Astro/Next/VitePress/Ghost sites, 100% creative freedom. |
| **Instant Page Shells (`page.js`)** | `<script src="https://cdn.jsdelivr.net/npm/vizbox@0.1.0/page.js" data-shell="blog"></script>` | Renders `<script type="text/markdown">` + loads ONE opt-in layered shell (`@layer vz.*`): `doc` \| `blog` \| `magazine` \| `slides` \| `bento` \| `none`. | Fast 1-file HTML docs, essays, specs, or slide decks by humans or AI in radically different visual styles. |

### Minimal Headless AI Artifact template (`core.js` — 100% custom layout)

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Interactive artifact</title>
<script src="https://cdn.jsdelivr.net/npm/vizbox@0.1.0/core.js" defer></script>
<style>
  :root { --vz-accent: #1d4ed8; }
  body { margin: 0; font-family: system-ui, sans-serif; padding: 2rem; max-width: 960px; margin-inline: auto; }
</style>

<h1>Design freely around &lt;vz-*&gt; widgets</h1>
<vz-kpi cols="3">
  <script type="text/plain">
    p95 latency | 42 ms | -98% ok | 48,310,2840,1920,95,42
    Error rate  | 0.1%  | -6pp ok | 0.1,0.4,6.2,3.8,0.2,0.1
    Throughput  | 14k/s | +22% ok | 9,10,11,12,13,14
  </script>
</vz-kpi>
```

### Minimal Instant Page template (`page.js`)

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page title</title>
<script src="https://cdn.jsdelivr.net/npm/vizbox@0.1.0/page.js" data-shell="blog"></script>

<script type="text/markdown">
# Page title

One paragraph stating what this page explains.

## First section
…
</script>
```

Set `data-shell="doc|blog|magazine|slides|bento|none"` and optional `data-theme="light|paper|mono|sepia|dark|blueprint"` (6 WCAG-calibrated themes) on `<html>`.
All VizBox styles live inside `@layer vz.*`, so ANY `<style>` you write overrides the kit cleanly without `!important`.
Opt out of specific behaviors anytime via `data-chrome="none"`, `data-no-autolayout`, `data-no-autotable`, `data-no-persist`.

## 2. Visual Decision Tree — Pick the Right Tool Fast (66 Tools)

| What you want to show | Markdown fence | HTML tag |
|---|---|---|
| **Studio vector illustrations** (Open Doodles, Humaaans, GitLab Tech Spots, Flowbite 3D) | ```` ```illust ```` (`name: doodle:coffee`) | `<vz-illust name="doodle:*\|human:*\|spot:*\|flowbite:*\|gitlab:*" tone="accent" height="200">` (46 offline CC0/MIT + 300+ CDN, auto Light/Dark, Export SVG/PNG) |
| **Living 60fps 2-bone IK hand-drawn motion explainers** (scroll/click/loop Canvas scenes + choreography DSL) | ```` ```motion [cache\|queue\|binary-search\|ci-pipeline\|auth-cookie\|retry-storm] ```` | `<vz-motion preset="cache" play="view\|loop\|click" height="230">` or custom choreography DSL / `VZ.registerMotion()` |
| **2.5D Isometric cloud & VPC architecture** (Isoflow style prisms, groups, animated traffic) | ```` ```iso [title="…"] ```` | `<vz-iso title="…" exportable>` (`group`, `node [client\|cdn\|gateway\|service\|db\|cache\|queue\|bucket\|k8s\|llm\|shield]`, `a -> b`) |
| **Animated token-by-token code evolution** (Shiki Magic Move FLIP style, zero extra vendor bytes) | ```` ```magic-code js title="…" ```` | `<vz-magic-code lang="js" title="…">` (`--- Step Title \| note` blocks or `<section data-step>`) |
| **Interactive learning / skill roadmap** (roadmap.sh style spine + branches with progress persistence) | ```` ```roadmap [title="…"] ```` | `<vz-roadmap title="…" storage="key" exportable>` (click nodes to cycle `todo -> learning -> done`) |
| **Bit-accurate protocol packet / memory layout** (RFC / Bytefield style) | ```` ```packet bits=32 title="…" ```` | `<vz-packet bits="32" title="…" exportable>` (`0-15: Source Port (info)` or `+16: Length`) |
| **Syntax / EBNF / regex railroad diagram** | ```` ```railroad [title="…"] ```` | `<vz-railroad title="…" exportable>` (`"SELECT" ( "DISTINCT" )? column ( "," column )* "FROM" table`) |
| **Step-by-step data structure & algorithm visualizer** (`array`, `stack`, `queue`, `list`, `tree`) | ```` ```algo [title="…"] ```` | `<vz-algo title="…">` (`step "Label" : [values] \| hi=3 \| ok=5 \| dim=0,1 \| ptr=L:0,M:3 \| note="…"`) |
| **Git branch, commit, merge & release tag graph** | ```` ```git [title="…"] ```` | `<vz-git title="…" exportable>` (`branch`, `commit "msg" tag="…"`, `checkout`, `merge src "msg"`) |
| **Interactive clickable Finite State Machine** (XState / Stately Viz style live simulator) | ```` ```fsm [title="…"] ```` | `<vz-fsm title="…" exportable>` (`state Name (initial\|final\|tone)` + `A -> B : EVENT (tone)`) |
| **Proportional Sankey flow diagram** (funnels, budgets, traffic, LLM token splits) | ```` ```sankey unit="k" title="…" ```` | `<vz-sankey title="…" unit="k" exportable>` (`Source -> Target : value (tone)`) |
| **On-demand 3D scenes** (stacked architecture layers, 3D math/ML surface, network globe, `.glb` model) | ```` ```3d layers\|surface\|globe\|model ```` | `<vz-3d type="layers\|surface\|globe\|model" height="340">` (lazy-loads Three.js ESM from CDN + instant offline/print vector fallback) |
| **Interactive collapsible mindmap** from indented bullets | ```` ```mindmap [both\|right] ```` | `<vz-mindmap layout="both\|right">` |
| **Project roadmap / sprint / release Gantt chart** | ```` ```gantt ```` (`Label \| 2026-12-01..2026-12-06 \| 80% \| ok` or `W1..W4`) | `<vz-gantt today="2026-12-09">` |
| **Relational database ER diagram** (Crow's Foot `1:1`, `1:N`, `N:M`) | ```` ```erd ```` (`table name` + `a.id 1:N b.a_id : "label"`) | `<vz-erd>` |
| **Kanban / sprint / brainstorm column board** | ```` ```board [compact] ```` (`col Title (tone)` + `- Item \| tone \| badge`) | `<vz-board cols="3">` |
| **Editorial characters / storyboard / physical scene / camera ROI** | ```` ```scene clean\|sketch strip cols=3 ```` or ```` ```scene clean stage ```` | `<vz-scene>` (`body="editorial\|flat\|bean\|stick"`, `hair=short\|bob\|part\|wave\|bun\|cap`, `glasses`, 16 poses, 19+ props, speech bubbles, Export SVG/PNG) |
| **Conceptual diagram** (feedback loop, iceberg, 2×2 matrix, pyramid, funnel, Venn, trade-off scale) | ```` ```diagram cycle\|iceberg\|quadrant\|pyramid\|funnel\|venn\|scale [sketch] ```` | `<vz-diagram type="…">` |
| **System / business flow with zones, real arrowheads & return loops** | ```` ```flow static\|interactive ortho\|curve [sketch] ```` | `<vz-flow>` + `<vz-zone>` + `<vz-node icon="…">` + `<vz-hop back dashed>` |
| **Flowchart, sequence, ER, state, Gantt, mind map** | ```` ```mermaid [sketch] [elk] ```` | `<pre class="mermaid" data-look="handDrawn">` |
| **Excalidraw hand-drawn whiteboard** | ```` ```excalidraw ```` (JSON) | `<vz-excalidraw>` (JSON or exported `<svg>`) |
| **Upgrade ANY custom/Figma/AI `<svg>`** (sketchify, dark-mode, Panzoom zoom, Export SVG/PNG) | — | `<vz-svg [sketch] [dark="adaptive\|dim\|paper\|invert"]>` |
| **Headless callout / admonition** (`note`, `tip`, `info`, `warn`, `danger`, `ok`) | ```` ```callout tip title="…" [collapsible] ```` | `<vz-callout tone="note\|tip\|info\|warn\|danger\|ok" title="…" [collapsible] [open]>` |
| **Feature / bento / link card grid** | ```` ```cards cols=3 ```` (`icon \| Title \| Desc \| href \| badge`) | `<vz-cards cols="2\|3\|4"><vz-card icon="…" title="…" badge="…" href="…">` |
| **Synced package-manager / multi-CLI command bar** | ```` ```cmd ```` or ```` ```command ```` | `<vz-command pkg="vizbox" mode="npx\|add\|dev\|run">init demo.html</vz-command>` |
| **Numbered step guide (static rail or interactive walkthrough)** | HTML `<vz-steps static>` | `<vz-steps static>` (vertical numbered rail) or `<vz-steps>` (interactive stepper) |
| **Live interactive HTML+CSS+JS web demo** (zero CSS conflict!) | ```` ```preview [editable] ```` | `<vz-preview>` (sandboxed `iframe` + Desktop/Tablet/Mobile toggles) |
| **Web / Mobile UI mockup with state switching** | — | `<vz-mock url="…" [wireframe]>` + `<section data-state="Filled\|Empty\|Error">` + `.mw-*` / `.mm-*` inside `<vz-device model="phone\|tablet\|laptop\|browser">` |
| **Explorable / interactive sliders & formulas (0 lines of JS!)** | — | `<vz-state x="6">` + `<vz-slider bind="x">` + `<vz-toggle>` + `<vz-out expr="…">` |
| **Charts from CSV or full ECharts JSON** | ```` ```chart bar\|line\|area\|hbar\|pie\|donut\|scatter ```` | `<vz-chart type="…">` |
| **Vega-Lite analytical chart** | ```` ```vega-lite ```` | `<vz-vega>` |
| **Sortable / filterable table** (works headless too!) | Markdown table or ```` ```table ```` + CSV | `<vz-table>` |
| **HTTP API contract, DB/type schema, repo file tree, sparkline KPI strip, Copy as Markdown** | ```` ```api ````, ```` ```schema ````, ```` ```tree ````, ```` ```kpi ```` | `<vz-api>`, `<vz-schema>`, `<vz-tree>`, `<vz-kpi>`, `<vz-copy-md>` |
| **Highlighted code / Before-After diff / JSON tree / Terminal / Cron / Math** | ```` ```lang ````, ```` ```terminal ````, ```` ```cron ````, ```` ```math ```` | `<vz-code>`, `<vz-diff>`, `<vz-json>`, `<vz-cast>`, `<vz-cron>`, `<vz-math>` |
| **Annotated image/SVG, Comparison, Tabs, Drawer, Deep-dive card, Sidenote, Glossary, Map, Scrolly** | HTML inside Markdown | `<vz-figure>`+`<vz-pin>`, `<vz-compare>`, `<vz-tabs>`, `<vz-drawer>`, `<vz-peek>`, `<vz-note>`, `<vz-sidenote>`, `<vz-term>`+`<vz-glossary>`, `<vz-timeline>`, `<vz-map>`, `<vz-scrolly>`, `<vz-video>`, `<vz-icon>` |

## 3. Compact DSL Examples (Write 8 lines instead of 400 lines of SVG)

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
zone edge "Edge Network" tone=info
  web [user] "Web App" : Checkout UI + idempotency key
zone core "Order Cluster" tone=accent
  api [service] "Order API" : Validates & opens TX
  db [db] "Postgres" : orders + outbox tables
  relay [warn] "Outbox Relay" : Async webhook worker

web -> api : "1. POST /orders"
api -> db : "2. Single TX" (ok)
db -> relay : "3. Poll outbox" (warn, dashed)
relay -> web : "Payment webhook" (ok, dashed, back)
```
````

### Quickstart blocks (`callout`, `cards`, `cmd`)
````markdown
```cmd
npm  | npx vizbox init demo.html --shell artifact
pnpm | pnpm dlx vizbox init demo.html --shell artifact
bun  | bunx vizbox init demo.html --shell artifact
```

```callout tip title="Headless-safe"
All VizBox rules live inside @layer vz.* so custom host styles always win without !important.
```

```cards cols=3
bolt   | Zero build   | Drop one script tag into any HTML page or AI artifact | #start | Fast
layers | Headless CSS | @layer vz.* isolation works with Tailwind & Astro     | #css   | Safe
cpu    | MCP Server   | 7 zero-dep tools for Claude Code, Cursor & VS Code    | #mcp   | AI
```
````

## 4. Extensibility, CLI & Rules for Great Pages

- **Customize freely without fighting the toolbox**: override `--vz-accent`, `--vz-bg`, `--vz-surface`, `--vz-ink`, `--vz-sans`, `--vz-serif`, `--vz-radius` in a small `<style>`. Register your own tools, fences, stamps, diagrams, or themes via `VZ.registerTool()`, `VZ.registerFence()`, `VZ.registerStamp()`, `VZ.registerDiagram()`, `VZ.registerTheme()`.
- **Live themes, no page reloads**: calling `VZ.setTheme('dark')` or cycling across all 6 themes (`light`, `paper`, `mono`, `sepia`, `dark`, `blueprint`) updates Mermaid, ECharts, MapLibre, graphs, scenes, diagrams, diffs, and previews in place.
- **Keep surface prose short, layer details down**: pair short paragraphs with visuals (`<vz-illust>`, `<vz-scene>`, `<vz-diagram>`, `<vz-flow>`, `<vz-mock>`). Group siblings into `<vz-tabs>`, contrasts into `<vz-compare>`, feature links into `<vz-cards>`, notes into `<vz-callout>`, deep dives into `<vz-drawer>` or `<vz-peek>`, margin remarks into `<vz-sidenote>`.
- **Universal payload convention**: every tool accepts `src="#id"`, a child `<script type="...">` / `<template>`, or direct text consistently.
- **Export, CLI & zero lock-in**: every visual exposes `el.toSVG()`, `VZ.exportPNG(svgEl, { scale: 2, mode: 'copy' })`, and a hover toolbar/lightbox to copy/download standalone SVG or 2x Retina PNG. Use `npx vizbox init --shell artifact`, `dev`, `check`, `export-svg --theme both --png`, or `bake` (zero-CDN static HTML export).
- **Labels / i18n**: override UI labels in any language with `<script type="application/json" id="vz-labels">{"toc": "Sommaire"}</script>`.
- **Progressive topic docs**: read only the topic guide you need under `llms/` (`illustrate.txt`, `flow.txt`, `web.txt`, `interactive.txt`, `data.txt`, `shells.txt`) or copy from `recipes/` and `starters/`.

## 5. Component reference

Every `<vz-*>` tool's attributes and DSL syntax live in `reference.md` next to this file (or topic packs under `llms/`).
After writing a page or artifact, run `npx vizbox check <page.html>` (when Chrome is available) to catch DOM, JS, broken-image, overflow and SVG errors.
