# docs-kit (v1.0.0)

A zero-build CDN toolbox for **illustrations (parametric stick figures, storyboards, conceptual diagrams), multi-zone flows, interactive web/mobile UI mockups, live HTML sandboxes, reactive explainers, charts, and multi-shell pages**.

Works in **4 freedom levels** — from 0% runtime dependency to 1-tag instant pages:

1. **Standalone SVG Export (0% runtime)** — generate stick-figure storyboards, conceptual diagrams, or flows and copy/download pure `<svg>` for Slides, Notion, Figma, or GitHub READMEs.
2. **Headless CDN (`core.js`)** — drop into **any** custom blog, Tailwind, Astro, Next.js, or WordPress site. **Zero global CSS resets, zero layout takeover, zero TOC injection.**
3. **Instant Multi-Shell Page (`page.js`)** — one `<script>` tag + Markdown or HTML with 5 opt-in layered shells (`@layer dk.*`): `doc`, `blog`, `magazine`, `slides`, `bento` (or `none`).
4. **Static Baker (`bin/bake.py`)** — compile any page into a single zero-CDN offline/SEO HTML file.

## Quick start

### A. Drop into ANY custom blog or web page (Headless — 0% layout lock-in)

```html
<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js" defer></script>

<article class="your-own-blog-css">
  <dk-scene style="sketch" layout="strip" cols="2">
    <dk-panel title="Before">
      <dk-actor body="bean" pose="tired" prop="phone" at="50,70" say="Endless scroll…"></dk-actor>
    </dk-panel>
    <dk-panel title="After">
      <dk-actor body="bean" pose="happy" mood="happy" at="50,70" say="Phone docked at the door!"></dk-actor>
    </dk-panel>
  </dk-scene>
</article>
```

### B. One-tag Instant Page (choose your shell: `blog` | `doc` | `magazine` | `slides` | `bento`)

````html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout architecture</title>
<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/page.js" data-shell="blog"></script>

<script type="text/markdown">
# Checkout architecture

```flow static ortho
zone client "Client" tone=info
  web [user] "Web Shop" : Cart + session
zone backend "Order Cluster" tone=accent
  api [service] "order-service" : Validates & persists
  db [db] "Postgres" : orders + outbox
web -> api : "1. POST /orders"
api -> db : "2. INSERT tx"
```
</script>
````

Classic `doc.js` remains available as a backward-compatible entry (`data-shell="doc"`, supporting both `<dk-*>` and `<doc-*>` tags).

## Toolbox at a glance

- **Illustrations (`tools/illustrate/`)**: `<dk-scene>` (12-joint `bean|stick|flat` actors, 16 poses, moods, props, auto-measured speech bubbles, storyboards & spatial scenes), `<dk-diagram>` (`cycle`, `iceberg`, `quadrant`, `pyramid`, `funnel`, `venn`, `scale`), `<dk-svg>` (upgrade any raw/Figma SVG with Rough.js rounded-rect sketch, dark-mode, Panzoom zoom), `<dk-excalidraw>`, `<dk-figure>` v2.
- **Flows (`tools/flow/`)**: `<dk-flow>` v2 (static-first + walkthrough toggle, `<dk-zone>` swimlanes, obstacle-avoiding ortho/curve routing, real arrowheads, return loops), Mermaid v11 (`sketch` / `elk` / Lucide icons / live theme swap), `<dk-arrow>` v2 (container-scoped + printable), `<dk-seq>`, `<dk-graph>` (compound clusters).
- **Web & Interactive (`tools/web/`, `tools/interactive/`)**: `<dk-preview>` (isolated `iframe` sandbox with Mobile/Tablet/Desktop toggles + live editor), `<dk-mock>` (Web & Mobile UI primitives + zero-JS State Switcher + wireframe mode), `<dk-device>` v2 (crisp pure-CSS frames), `<dk-state>`/`<dk-slider>`/`<dk-toggle>`/`<dk-out>` (safe zero-`eval` reactive explainers), `<dk-sidenote>`, `<dk-video>`, `<dk-tabs>`, `<dk-compare>`, `<dk-drawer>`, `<dk-peek>`, `<dk-note>`, `<dk-mark>`, `<dk-term>`, `<dk-timeline>`, `<dk-steps>`, `<dk-scrolly>`, `<dk-tour>`, `<dk-zoom>`.
- **Data & Code (`tools/data/`)**: `<dk-chart>` (CSV + ECharts), `<dk-vega>`, `<dk-table>`, `<dk-code>`, `<dk-diff>`, `<dk-json>`, `<dk-math>`, `<dk-cron>`, `<dk-cast>`, `<dk-map>`, `<dk-icon>` (lightweight 172-icon pack + Lucide fallback).

## For AI assistants

Point any assistant at the tiny router or full reference:

- [`llms.txt`](llms.txt) — 3 KB progressive decision router linking to focused topic packs (`llms/illustrate.txt`, `llms/flow.txt`, `llms/web.txt`, `llms/interactive.txt`, `llms/data.txt`, `llms/shells.txt`)
- [`llms-full.txt`](llms-full.txt) — complete single-file guide & component reference
- `recipes/` and `starters/` — copy-paste visual patterns and 8 full starter templates

## Open extension API (`window.DK`)

Extend the kit cleanly without forking:

```js
DK.configure({ theme: 'sepia', themes: ['light', 'sepia', 'dark', 'paper', 'blueprint'] });
DK.registerStamp('turnstile', (opts, el) => /* custom SVG <g> */);
DK.registerDiagram('roadmap', (svg, raw, ctx) => /* custom conceptual diagram */);
DK.registerFence('myblock', ({ text }) => `<div>…</div>`);
DK.registerTool('dk-custom', { path: '/my-tool', eager: true });
DK.registerTheme('brand', { accent: '#e11d48', bg: '#fffafb' });
```

## Public Toolbox Portal & Local Development

Open [`portal/index.html`](portal/index.html) (visual catalog + live theme/props playground + 3-way copy buttons) or [`portal/builder.html`](portal/builder.html) (visual stick-figure & conceptual diagram builder with instant SVG download).

## Checks, Baking & Releases

```bash
python3 bin/verify.py --kit        # English-only check
python3 bin/vendor-fetch.py        # SHA-256 verification of vendored assets
node --test tests/*.test.mjs       # DSL & expression parser unit tests
python3 bin/build-llms.py --check  # llms.txt, llms/*.txt, llms-full.txt, skill freshness
python3 bin/check.py starters/*.html examples/*.html gallery.html portal/index.html
python3 bin/bake.py starters/blog.html -o /tmp/blog-static.html   # zero-CDN static export
```
