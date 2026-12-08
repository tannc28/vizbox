# docs-kit

[![CI](https://github.com/tannc28/docs-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/tannc28/docs-kit/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/%40tannc26%2Fdocs-kit?color=1d4ed8)](https://www.npmjs.com/package/@tannc26/docs-kit)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/@tannc26/docs-kit/badge)](https://www.jsdelivr.com/package/npm/@tannc26/docs-kit)
[![License: MIT](https://img.shields.io/badge/license-MIT-15803d.svg)](LICENSE)
[![Live Playground](https://img.shields.io/badge/playground-live%20demo-6d28d9.svg)](https://tannc28.github.io/docs-kit/)

**51 zero-build CDN web components for interactive docs, editorial illustrations, multi-zone flows, API contracts, live sandboxes, sparklines, and single-file HTML pages — plus a zero-dependency CLI and MCP server.**

Explore all 51 live components in the **[Interactive Toolbox](https://tannc28.github.io/docs-kit/)** or build shareable `#s=` diagrams with 1-click 2x PNG export in **[Visual Studio](https://tannc28.github.io/docs-kit/portal/builder.html)**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg">
  <img alt="docs-kit: 8 lines of DSL rendered into interactive multi-zone flows, HTTP API cards, sparkline KPIs, and editorial vector graphics" src="assets/hero-light.svg" width="100%">
</picture>

---

## Try in 10 Seconds

### 1. Drop 1 `<script>` tag into any HTML page or existing site (Headless — 0% layout lock-in)

`core.js` (~15 KB gzipped) uses CSS Cascade Layers (`@layer dk.*`) with **zero global CSS resets** and lazy-loads tools only when they scroll into view:

```html
<script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js" defer></script>

<article class="your-own-css">
  <dk-callout tone="tip" title="Zero CSS collisions">
    Drops cleanly into Tailwind, Astro, Next.js, VitePress, Ghost, or plain HTML.
  </dk-callout>

  <dk-scene style="clean" layout="strip" cols="2">
    <dk-panel title="Before">
      <dk-actor body="editorial" hair="short" pose="tired" prop="phone" at="50,70" say="400 MB bundler..."></dk-actor>
    </dk-panel>
    <dk-panel title="After">
      <dk-actor body="editorial" hair="bob" glasses pose="celebrate" mood="happy" at="50,70" tone="ok" say="1 script tag!"></dk-actor>
    </dk-panel>
  </dk-scene>
</article>
```

Or publish a complete styled single-file Markdown page with **`page.js`** (`doc` | `blog` | `magazine` | `slides` | `bento` | `none`):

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
zone edge "Edge" tone=info
  web [user] "Client" : Checkout UI
zone core "Order Cluster" tone=accent
  api [service] "order-api" : Validates & persists
  db  [db]      "Postgres"  : orders + outbox
web -> api : "1. POST /orders"
api -> db  : "2. INSERT tx" (ok)
```
</script>
````

### 2. Zero-dependency CLI (`init` + SSE live-reload `dev` + Light/Dark SVG & 2x PNG export)

```bash
npx @tannc26/docs-kit init demo.html --shell blog
npx @tannc26/docs-kit dev demo.html --open
```

Also ships `check` (headless DOM/SVG linter), `bake` (single-file zero-CDN static HTML export), `export-svg --theme both --png` (standalone SVGs + 2x Retina PNGs + GitHub `<picture>` snippet), and `list`.

### 3. Zero-dependency MCP Server for AI Coding Agents

Give Claude Code, Cursor, Windsurf, Antigravity, or VS Code Copilot live component lookup, illustration search, page scaffolding, shareable Studio URLs, validation, and static baking:

**Claude Code (1 command):**

```bash
claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp
```

**Cursor (`.cursor/mcp.json`), Windsurf, Antigravity, or VS Code (`.vscode/mcp.json`):**

```json
{
  "mcpServers": {
    "docs-kit": {
      "command": "npx",
      "args": ["-y", "@tannc26/docs-kit", "mcp"]
    }
  }
}
```

Exposes 7 focused tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `dk://` progressive documentation resources, and 3 authoring prompts.

---

## 4 Freedom Levels (Zero Lock-In)

1. **Standalone SVG & 2x PNG Export (0% runtime)** — export resolved SVGs or 2x Retina PNGs from any visual widget, the Visual Studio (`#s=` shareable URLs), or `npx @tannc26/docs-kit export-svg --theme both` for GitHub READMEs, Slack, X, Notion, Jira, Linear, or Substack.
2. **Headless CDN (`core.js`)** — drop `<dk-*>` components into any existing site or framework with zero layout takeover and zero bare element selectors.
3. **Instant Multi-Shell Page (`page.js`)** — one `<script>` tag turns Markdown/HTML into a full `doc`, `blog`, `magazine`, `slides`, or `bento` page with 6 WCAG AA themes (`light`, `paper`, `mono`, `sepia`, `dark`, `blueprint`), Cmd+K search, and clean light-mode printing.
4. **Offline Static Baker (`docs-kit bake` / `bin/bake.py`)** — compile any page into a single self-contained HTML file with zero CDN requests.

Classic `doc.js` remains available as a backward-compatible entry (`data-shell="doc"`, supporting both `<dk-*>` and `<doc-*>` tags).

---

## Why docs-kit?

| Capability | docs-kit | Mintlify | Starlight / VitePress | Mermaid Live | Excalidraw |
| --- | --- | --- | --- | --- | --- |
| **Build step / `node_modules`** | **None (1 `<script>` tag)** | Managed SaaS | Full SSG build | None | None |
| **Drop into any existing site** | **Headless `@layer dk.*`** | No (hosted) | No (owns site) | Static embed | Static embed |
| **Visual scope** | **51 tools** (art, flows, API, charts, UI mocks, reactive) | Docs UI + OpenAPI | Docs UI + Markdown | Graph diagrams | Freehand canvas |
| **Offline single-file HTML** | **Yes (`file://` & `bake`)** | No | No | No | `.excalidraw` only |
| **Shareable links + 2x PNG** | **Yes (`#s=` + `exportPNG`)** | No | No | Yes | Yes |
| **AI-native (`llms.txt` + MCP)** | **Progressive packs + stdio MCP** | Hosted MCP (paid) | Community plugins | No | No |
| **License & cost** | **MIT · 100% free** | Paid Pro ($450/mo) | MIT | MIT | MIT |

---

## 51-Tool Toolbox at a Glance

| Group | Components | Highlights |
| --- | --- | --- |
| **Illustrations (7)** | `<dk-illust>`, `<dk-scene>`, `<dk-diagram>`, `<dk-svg>`, `<dk-excalidraw>`, `<dk-figure>`, `DK_STAMPS` | **46 offline** CC0/MIT SVGs (Open Doodles, Humaaans, GitLab Spots) + **300+ CDN** Flowbite 3D & GitLab SVGs; Swiss `editorial` characters (`hair`, `glasses`, 16 poses, 19+ props); 7 conceptual diagrams (`cycle`, `iceberg`, `quadrant`, `pyramid`, `funnel`, `venn`, `scale`). |
| **Flows & Graphs (4)** | `<dk-flow>`, `<dk-seq>`, `<dk-graph>`, `<dk-arrow>` | Multi-zone `<dk-zone>` swimlanes, obstacle-avoiding ortho/curve arrows, mobile gutter return loops, interactive walkthroughs, Cytoscape compound clusters, plus Mermaid v11 (`sketch` / `elk` / live theme swap). |
| **Web & Mockups (4)** | `<dk-preview>`, `<dk-mock>`, `<dk-device>`, `<dk-compare>` | Sandboxed `iframe` HTML/CSS/JS playground (Desktop/Tablet/Mobile + live editor), zero-JS multi-state UI mockups, pure-CSS device frames (`phone`/`tablet`/`laptop`/`browser`), before/after comparison slider. |
| **Interactive (18)** | `<dk-callout>`, `<dk-cards>` / `<dk-card>`, `<dk-steps>` (+ `static`), `<dk-state>` / `<dk-slider>` / `<dk-toggle>` / `<dk-select>` / `<dk-out>`, `<dk-tabs>`, `<dk-drawer>`, `<dk-peek>`, `<dk-note>`, `<dk-sidenote>`, `<dk-scrolly>`, `<dk-tour>`, `<dk-timeline>`, `<dk-zoom>`, `<dk-mark>`, `<dk-term>` / `<dk-glossary>`, `<dk-video>`, `<dk-copy-md>` | Headless admonitions, responsive feature/bento card grids, static & interactive step rails, zero-`eval` reactive sliders/formulas, Tufte sidenotes, scrollytelling, spotlight tours, and 1-click **Copy as Markdown** for LLMs. |
| **Data, Specs & Code (18)** | `<dk-command>`, `<dk-api>`, `<dk-schema>`, `<dk-tree>`, `<dk-kpi>`, `<dk-code>`, `<dk-diff>`, `<dk-table>`, `<dk-chart>`, `<dk-vega>`, `<dk-json>`, `<dk-cast>`, `<dk-cron>`, `<dk-math>`, `<dk-map>`, `<dk-icon>`, `pre.mermaid`, `bin/bake.py` | Synced `npm`/`pnpm`/`yarn`/`bun` command bars, 2-column HTTP API cards with cURL/fetch & live Try, DB schema cards with PK/FK/IDX/GEN pills, collapsible diffable file trees, zero-dep SVG sparklines, Apache ECharts, Vega-Lite, MapLibre GL, KaTeX, asciinema, and 172 bundled Lucide icons. |

---

## Framework 1-Liners

`core.js` isolates all styles inside `@layer dk.*` and ships full TypeScript + JSX declarations (`types/index.d.ts`).

- **Astro / Starlight** (`astro.config.mjs`):
  ```js
  head: [{ tag: 'script', attrs: { src: 'https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js', defer: true } }]
  ```
- **Next.js (App Router / React 19)**:
  ```tsx
  <Script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js" strategy="afterInteractive" />
  // Call window.DK?.scan() in a route-change useEffect; import '@tannc26/docs-kit' for JSX types
  ```
- **VitePress / Vue 3** (`.vitepress/config.ts`):
  ```ts
  head: [['script', { src: 'https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/core.js', defer: '' }]],
  vue: { template: { compilerOptions: { isCustomElement: (t) => t.startsWith('dk-') } } }
  ```
- **Tailwind CSS v3 / v4**: Zero conflicts — map 3 tokens (`--dk-accent`, `--dk-bg`, `--dk-ink`) in your CSS to match your palette.
- **Ghost CMS**: Paste the `<script src=".../core.js" defer></script>` tag in **Settings → Code Injection → Site Header**, then drop `<dk-*>` into any HTML card.
- **GitHub README Automation**: Use the bundled composite action [`.github/actions/render-svg/action.yml`](.github/actions/render-svg/action.yml) to regenerate Light & Dark SVGs on push.

---

## For AI Assistants & Claude Code

- **MCP Server**: `claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp`
- **Claude Code Plugin**: `/plugin install docs-kit --marketplace tannc28/docs-kit` (bundles `.mcp.json`, progressive skill docs, and `docs-kit-check` under [`plugin/`](plugin/))
- **Progressive `llms.txt`**:
  - [`llms.txt`](llms.txt) — compact 3 KB decision router linking to focused topic packs (`llms/illustrate.txt`, `llms/flow.txt`, `llms/web.txt`, `llms/interactive.txt`, `llms/data.txt`, `llms/shells.txt`)
  - [`llms-full.txt`](llms-full.txt) — complete single-file guide & component reference
  - [`AGENTS.md`](AGENTS.md), [`recipes/`](recipes/), and [`starters/`](starters/) — authoring guide, copy-paste patterns, and 8 starter templates

---

## Open Extension API (`window.DK`)

Extend `docs-kit` cleanly without forking:

```js
DK.configure({
  theme: 'paper',
  themes: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'],
});
DK.registerStamp('turnstile', (opts, el) => /* custom SVG <g> */);
DK.registerDiagram('roadmap', (svg, raw, ctx) => /* custom conceptual diagram */);
DK.registerFence('myblock', ({ text }) => `<div>…</div>`);
DK.registerTool('dk-custom', { path: '/my-tool', eager: true });
DK.registerTheme('brand', { accent: '#e11d48', bg: '#fffafb' });
DK.exportPNG(svgEl, { scale: 2, mode: 'copy' }); // 2x Retina PNG to clipboard
```

---

## Public Portal, Studio & Local Checks

- **Live Toolbox Portal**: [`index.html`](index.html) ([tannc28.github.io/docs-kit/](https://tannc28.github.io/docs-kit/))
- **Visual Studio Builder (`#s=` shareable links + 2x PNG)**: [`portal/builder.html`](portal/builder.html) ([tannc28.github.io/docs-kit/portal/builder.html](https://tannc28.github.io/docs-kit/portal/builder.html))
- **Live Component Gallery**: [`gallery.html`](gallery.html)

*(Note: published on npm under `@tannc26/docs-kit` and hosted on GitHub under `tannc28/docs-kit`.)*

```bash
# Local dev server with SSE live-reload
node bin/cli.mjs dev --port 4173

# Full verification suite
python3 bin/verify.py --kit          # strict English-only check
python3 bin/vendor-fetch.py          # SHA-256 verification of all 30 vendored libs
node --test tests/*.test.mjs         # DSL, expression, CLI & MCP integration tests
python3 bin/build-llms.py --check    # llms.txt, llms/*.txt, llms-full.txt & skill freshness
bash bin/gallery-check.sh            # headless Chrome render check across all pages
python3 bin/check.py --headless starters/headless-blog.html demos/custom-portfolio.html
python3 bin/check.py --expect-errors 1 gallery.html
python3 bin/check.py index.html portal/builder.html starters/*.html demos/*.html examples/*.html
node bin/cli.mjs bake starters/blog.html -o /tmp/blog-static.html
```

---

## Community, Security & Licensing

- **License**: [MIT](LICENSE) — Copyright (c) 2026 Tan Nguyen.
- **Third-Party Notices**: All 30 vendored libraries and 5 illustration/icon packs use permissive OSI, CC0, or OFL licenses — see [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md).
- **Changelog**: See [`CHANGELOG.md`](CHANGELOG.md).
- **Security**: See [`SECURITY.md`](SECURITY.md).
