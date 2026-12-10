# VizBox

[![CI](https://github.com/tannc28/vizbox/actions/workflows/ci.yml/badge.svg)](https://github.com/tannc28/vizbox/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/vizbox?color=1d4ed8)](https://www.npmjs.com/package/vizbox)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/vizbox/badge)](https://www.jsdelivr.com/package/npm/vizbox)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-15803d.svg)](LICENSE)
[![Live Playground](https://img.shields.io/badge/playground-live%20demo-6d28d9.svg)](https://tannc28.github.io/vizbox/)

**Headless Visual Toolbox for Web Pages & Fast AI Artifacts — Zero Build · Zero Lock-In · Apache-2.0.**

67 zero-build on-demand CDN `<vz-*>` web components for living 60fps IK stick-figure motion explainers, 2.5D isometric cloud diagrams, declarative Three.js 3D scenes, animated code evolution, interactive state machines, Sankey flows, Git commit graphs, RFC bit packets, EBNF railroads, skill roadmaps, algorithm steppers, mindmaps, multi-zone system flows, Gantt roadmaps, ERDs, Kanban boards, HTTP API contracts, live sandboxes, sparklines, and charts — plus 5 opt-in page shells, a zero-dependency CLI, and an MCP server.

Explore all 67 live components in the **[Interactive Toolbox](https://tannc28.github.io/vizbox/)** or craft shareable `#s=` visuals with 1-click 2x PNG export in **[Visual Studio](https://tannc28.github.io/vizbox/portal/builder.html)**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg">
  <img alt="VizBox: 10 lines of HTML or Markdown DSL rendered into interactive multi-zone flows, HTTP API cards, sparkline KPIs, and editorial vector graphics" src="assets/hero-light.svg" width="100%">
</picture>

---

## Why AI Agents & Developers Love VizBox

- **10 lines instead of 400 lines of hand-coded SVG & CSS**: Instead of burning tokens generating brittle inline SVGs, custom chart plumbing, and bespoke diagram layouts from scratch, humans and AI agents drop concise `<vz-*>` web components and compact DSLs — getting crisp multi-zone flows, studio illustrations, editorial character scenes, API contracts, sparklines, live sandboxes, and reactive sliders immediately.
- **100% Creative Freedom (Headless Core, Zero Lock-In)**: `core.js` (~15 KB gzipped) touches **nothing** outside `<vz-*>` elements. Zero global CSS resets, zero forced navigation bars, zero layout takeover. All rules live inside CSS Cascade Layers (`@layer vz.*`), so your custom layout, Tailwind, Astro, Next.js, or bespoke AI artifact design always wins without `!important`.
- **Open Extension Surface (`window.VZ`) & Universal Export**: Register custom tools (`VZ.registerTool`), character stamps (`VZ.registerStamp`), diagrams (`VZ.registerDiagram`), 2.5D iso icons & kinds (`VZ.registerIsoIcon`, `VZ.registerIsoKind`), illustration packs (`VZ.registerIllustPack`), Markdown fences (`VZ.registerFence`), or themes (`VZ.registerTheme`) without forking — and export any visual as standalone resolved SVG or 2x Retina PNG for GitHub READMEs, Slack, Notion, Linear, or slide decks.

---

## Try in 10 Seconds

### 1. Headless Core for Custom Sites & Fast AI Artifacts (`core.js` — 0% CSS Lock-In)

Drop one `<script>` tag into **any** HTML page, AI artifact, or existing web app. Design freely around `<vz-*>` widgets — tools lazy-load only when scrolled into view:

```html
<script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js" defer></script>

<main class="your-custom-layout">
  <vz-callout tone="tip" title="Zero CSS collisions">
    Drops cleanly into bespoke AI artifacts, Tailwind, Astro, Next.js, VitePress, Ghost, or plain HTML.
  </vz-callout>

  <vz-scene style="clean" layout="strip" cols="2">
    <vz-panel title="Before">
      <vz-actor body="editorial" hair="short" pose="tired" prop="phone" at="50,70" say="400 lines of hand-coded SVG..."></vz-actor>
    </vz-panel>
    <vz-panel title="After">
      <vz-actor body="editorial" hair="bob" glasses pose="celebrate" mood="happy" at="50,70" tone="ok" say="1 script tag, full CSS freedom!"></vz-actor>
    </vz-panel>
  </vz-scene>
</main>
```

Or publish a complete single-file Markdown page with opt-in **`page.js`** (`doc` | `blog` | `magazine` | `slides` | `bento` | `none`):

````html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout architecture</title>
<script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/page.js" data-shell="blog"></script>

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

### 2. Zero-Dependency CLI (`init` · `dev` · `export-svg` · `check` · `bake`)

```bash
# Scaffold a freeform headless AI artifact or styled page
npx vizbox init artifact.html --shell artifact
npx vizbox dev artifact.html --open

# Export Light + Dark standalone SVGs, 2x Retina PNGs & GitHub <picture> snippet
npx vizbox export-svg artifact.html --theme both --png -o ./assets
```

Also includes `npx vizbox check` (headless Chrome DOM/SVG/broken-image linter), `npx vizbox bake` (single-file zero-CDN offline HTML compiler), and `npx vizbox list`.

### 3. Zero-Dependency MCP Servers (Claude Code, Antigravity & Codex) & Agent Skills

Give **Claude Code, Antigravity, Codex, and cloud AIs** live component lookup, illustration search, AI artifact scaffolding, shareable Studio URLs, validation, and static baking — with **zero server hosting required**:

**Claude Code (1 command, local stdio MCP + native plugin):**

```bash
claude mcp add vizbox -- npx -y vizbox mcp
```

- Or install the full Claude Code Plugin (`.mcp.json` + progressive skill + `vizbox-check`): `/plugin install vizbox --marketplace tannc28/vizbox`
- On **Claude.ai Web / Mobile**: add `https://gitmcp.io/tannc28/vizbox` as a Custom Connector (100% free, zero-server).

**Antigravity (`~/.gemini/config/mcp_config.json` or plugin `mcp_config.json`):**

```json
{
  "mcpServers": {
    "vizbox": {
      "command": "npx",
      "args": ["-y", "vizbox", "mcp"]
    }
  }
}
```

- Or connect via Streamable HTTP without local Node: `{ "mcpServers": { "vizbox-docs": { "url": "https://gitmcp.io/tannc28/vizbox" } } }`
- Antigravity also auto-discovers [`AGENTS.md`](AGENTS.md) and Agent Skills (`npx skills add tannc28/vizbox` or `~/.gemini/config/skills/`).

**OpenAI Codex (CLI & IDE — 1 command or `~/.codex/config.toml`):**

```bash
codex mcp add vizbox -- npx -y vizbox mcp
```

Equivalent config in `~/.codex/config.toml` (or project `.codex/config.toml`):

```toml
[mcp_servers.vizbox]
command = "npx"
args = ["-y", "vizbox", "mcp"]
```

- Or connect Remote GitMCP docs in Codex: `codex mcp add vizbox-docs --url https://gitmcp.io/tannc28/vizbox`

**Zero-Server Cloud Docs, Open Agent Skill & Other MCP Clients:**

- **Open Agent Skill (`skills.sh`)** ([`skills/vizbox/SKILL.md`](skills/vizbox/SKILL.md)) — works across Claude Code, Antigravity, Codex & Gemini CLI:
  ```bash
  npx skills add tannc28/vizbox
  ```
- **GitMCP (100% free, zero-server from GitHub + `llms.txt`)**: `https://gitmcp.io/tannc28/vizbox`
- **Upstash Context7** ([`context7.json`](context7.json)): connect `https://mcp.context7.com/mcp` (or `npx ctx7 setup`) and prompt *"use context7 for vizbox"*.
- **Other MCP-compatible editors** (Cursor `.cursor/mcp.json`, VS Code `.vscode/mcp.json`, Windsurf, ChatGPT): use the same stdio command `npx -y vizbox mcp` or GitMCP URL `https://gitmcp.io/tannc28/vizbox`.
- **Official MCP Registry manifest**: [`server.json`](server.json) (`npx -y vizbox mcp`).

Exposes 7 focused tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `vz://` progressive documentation resources, and 4 authoring prompts (`create-artifact`, `create-doc`, `create-explainer`, `create-slides`).

---

## 4 Freedom Levels (Zero Lock-In)

1. **Standalone SVG & 2x PNG Export (0% runtime)** — export resolved SVGs or 2x Retina PNGs from any visual widget, the Visual Studio (`#s=` shareable URLs), or `npx vizbox export-svg --theme both --png` for GitHub READMEs, Slack, X, Notion, Jira, Linear, or Substack.
2. **Headless Core (`core.js`)** — drop `<vz-*>` widgets into any custom AI artifact, web app, or existing site with 0% layout takeover and `@layer vz.*` CSS isolation.
3. **Instant Opt-In Page Shells (`page.js`)** — one `<script>` tag turns Markdown/HTML into a full `doc`, `blog`, `magazine`, `slides`, or `bento` page with 6 WCAG AA themes (`light`, `paper`, `mono`, `sepia`, `dark`, `blueprint`), Cmd+K search, and clean light-mode printing.
4. **Offline Static Baker (`npx vizbox bake` / `bin/bake.py`)** — compile any page into a single self-contained HTML file with zero CDN requests.

---

## Why VizBox?

| Capability | VizBox | Mintlify | Starlight / VitePress | Mermaid Live | Excalidraw |
| --- | --- | --- | --- | --- | --- |
| **Build step / `node_modules`** | **None (1 `<script>` tag)** | Managed SaaS | Full SSG build | None | None |
| **Creative & CSS freedom** | **Headless `@layer vz.*` (0% lock-in)** | No (hosted) | No (owns site) | Static embed | Static embed |
| **Visual scope** | **67 tools** (IK motion, animated films, 2.5D iso, 3D, Magic Code, FSM, Sankey, Git, RFC packet, railroad, roadmap, algo, flows, Gantt, ERD, API, charts, UI mocks) | Docs UI + OpenAPI | Docs UI + Markdown | Graph diagrams | Freehand canvas |
| **Fast AI Artifacts** | **Built-in (`--shell artifact` + MCP)** | No | No | Manual | Manual |
| **Offline single-file HTML** | **Yes (`file://` & `bake`)** | No | No | No | `.excalidraw` only |
| **Shareable links + 2x PNG** | **Yes (`#s=` + `VZ.exportPNG`)** | No | No | Yes | Yes |
| **AI-native (`llms.txt` + MCP)** | **Progressive packs + stdio MCP** | Hosted MCP (paid) | Community plugins | No | No |
| **License & cost** | **Apache-2.0 · 100% free** | Paid Pro ($450/mo) | MIT | MIT | MIT |

---

## 67-Tool On-Demand Toolbox at a Glance

| Group | Components | Highlights |
| --- | --- | --- |
| **Illustrations & 3D (11)** | `<vz-illust>`, `<vz-motion>`, `<vz-iso>`, `<vz-scene>`, `<vz-diagram>`, `<vz-mindmap>`, `<vz-3d>`, `<vz-svg>`, `<vz-excalidraw>`, `<vz-figure>`, `VZ_STAMPS` | **58 offline** CC0/MIT SVGs + **2,200+ on-demand CDN** scenes across **8 permissive packs** (Open Doodles, Humaaans, GitLab Pajamas, Flowbite 3D, Open Peeps, illlustrations.co, IBM Carbon) + custom `src=` & `VZ.registerIllustPack()`; **60fps 2-bone IK** living motion explainers (`<vz-motion>` — 6 presets + choreography DSL); tactile **2.5D isometric** architecture & multi-step walkthroughs (`<vz-iso>` with custom shapes, Lucide/SVG/emoji icons & hex colors); Swiss `editorial` characters; 7 conceptual diagrams; zero-dep collapsible **mindmap**; on-demand **Three.js 3D** (`layers`, `surface`, `globe`, `.glb` + instant offline vector fallback). |
| **Flows & Graphs (6)** | `<vz-flow>`, `<vz-git>`, `<vz-fsm>`, `<vz-seq>`, `<vz-graph>`, `<vz-arrow>` | Multi-zone `<vz-zone>` swimlanes, obstacle-avoiding ortho/curve arrows, **Git branch/commit/merge graphs** (`<vz-git>`), **live clickable Finite State Machines** (`<vz-fsm>`), Cytoscape compound clusters, plus Mermaid v11 (`sketch` / `elk` / live theme swap). |
| **Web & Mockups (4)** | `<vz-preview>`, `<vz-mock>`, `<vz-device>`, `<vz-compare>` | Sandboxed `iframe` HTML/CSS/JS playground (Desktop/Tablet/Mobile + live editor), zero-JS multi-state UI mockups, pure-CSS device frames (`phone`/`tablet`/`laptop`/`browser`), before/after comparison slider. |
| **Interactive (21)** | `<vz-roadmap>`, `<vz-algo>`, `<vz-callout>`, `<vz-cards>` / `<vz-card>`, `<vz-board>`, `<vz-steps>` (+ `static`), `<vz-state>` / `<vz-slider>` / `<vz-toggle>` / `<vz-select>` / `<vz-out>`, `<vz-tabs>`, `<vz-drawer>`, `<vz-peek>`, `<vz-note>`, `<vz-sidenote>`, `<vz-scrolly>`, `<vz-tour>`, `<vz-timeline>`, `<vz-zoom>`, `<vz-mark>`, `<vz-term>` / `<vz-glossary>`, `<vz-video>`, `<vz-copy-md>` | **Interactive skill roadmaps** (`<vz-roadmap>` with `localStorage` persistence), **step-by-step algorithm & data structure visualizers** (`<vz-algo>`), headless admonitions, card grids, Kanban boards, static & interactive step rails, zero-`eval` reactive sliders/formulas, Tufte sidenotes, scrollytelling, spotlight tours, and 1-click **Copy as Markdown** for LLMs. |
| **Data, Specs & Code (24)** | `<vz-magic-code>`, `<vz-packet>`, `<vz-railroad>`, `<vz-sankey>`, `<vz-command>`, `<vz-api>`, `<vz-schema>`, `<vz-erd>`, `<vz-gantt>`, `<vz-tree>`, `<vz-kpi>`, `<vz-code>`, `<vz-diff>`, `<vz-table>`, `<vz-chart>`, `<vz-vega>`, `<vz-json>`, `<vz-cast>`, `<vz-cron>`, `<vz-math>`, `<vz-map>`, `<vz-icon>`, `pre.mermaid`, `bin/bake.py` | **Animated FLIP code evolution** (`<vz-magic-code>`), **RFC/Bytefield bit packets** (`<vz-packet>`), **EBNF syntax railroads** (`<vz-railroad>`), **proportional Sankey flows** (`<vz-sankey>`), synced CLI bars, 2-column HTTP API cards, DB schemas, Crow's Foot **ERDs**, project **Gantt** roadmaps, diffable file trees, zero-dep sparklines, Apache ECharts, Vega-Lite, MapLibre GL, KaTeX, asciinema, and 172 bundled Lucide icons. |

---

## Framework 1-Liners

`core.js` isolates all styles inside `@layer vz.*` and ships full TypeScript + JSX declarations (`types/index.d.ts`).

- **Astro / Starlight** (`astro.config.mjs`):
  ```js
  head: [{ tag: 'script', attrs: { src: 'https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js', defer: true } }]
  ```
- **Next.js (App Router / React 19)**:
  ```tsx
  <Script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js" strategy="afterInteractive" />
  // Call window.VZ?.scan() in a route-change useEffect; import 'vizbox' for JSX types
  ```
- **VitePress / Vue 3** (`.vitepress/config.ts`):
  ```ts
  head: [['script', { src: 'https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js', defer: '' }]],
  vue: { template: { compilerOptions: { isCustomElement: (t) => t.startsWith('vz-') } } }
  ```
- **Tailwind CSS v3 / v4**: Zero conflicts — map 3 tokens (`--vz-accent`, `--vz-bg`, `--vz-ink`) in your CSS to match your palette.
- **Ghost CMS**: Paste `<script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js" defer></script>` in **Settings → Code Injection → Site Header**, then drop `<vz-*>` into any HTML card.
- **GitHub README Automation**: Use the bundled composite action [`.github/actions/render-svg/action.yml`](.github/actions/render-svg/action.yml) to regenerate Light & Dark SVGs on push.

---

## For AI Assistants (Claude Code, Antigravity & Codex)

- **Claude Code**: `claude mcp add vizbox -- npx -y vizbox mcp` · Plugin: `/plugin install vizbox --marketplace tannc28/vizbox` (bundles `.mcp.json`, progressive skill docs, and `vizbox-check` under [`plugin/`](plugin/))
- **Antigravity**: add `"vizbox": { "command": "npx", "args": ["-y", "vizbox", "mcp"] }` to `~/.gemini/config/mcp_config.json` (auto-discovers [`AGENTS.md`](AGENTS.md) & `~/.gemini/config/skills/`)
- **OpenAI Codex (CLI & IDE)**: `codex mcp add vizbox -- npx -y vizbox mcp` (writes `[mcp_servers.vizbox]` to `~/.codex/config.toml`)
- **Open Agent Skill**: `npx skills add tannc28/vizbox` (works across Claude Code, Antigravity, Codex & other MCP-compatible tools)
- **Progressive `llms.txt`**:
  - [`llms.txt`](llms.txt) — compact decision router linking to focused topic packs (`llms/illustrate.txt`, `llms/flow.txt`, `llms/web.txt`, `llms/interactive.txt`, `llms/data.txt`, `llms/shells.txt`)
  - [`llms-full.txt`](llms-full.txt) — complete single-file guide & component reference
  - [`AGENTS.md`](AGENTS.md), [`recipes/`](recipes/), and [`starters/`](starters/) — authoring guide, copy-paste patterns, and 8 starter templates

---

## Open Extension API (`window.VZ`)

Extend VizBox cleanly without forking:

```js
VZ.configure({
  theme: 'paper',
  themes: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'],
});
VZ.registerStamp('satellite', (opts, el) => /* custom SVG <g> */);
VZ.registerIsoIcon('my-bot', '<circle cx="12" cy="12" r="7"/>');
VZ.registerIllustPack('brand', { label: 'Brand', license: 'MIT', resolveUrl: slug => `/svg/${slug}.svg` });
VZ.registerDiagram('roadmap', (svg, raw, ctx) => /* custom conceptual diagram */);
VZ.registerFence('myblock', ({ text }) => `<div>…</div>`);
VZ.registerTool('vz-custom', { path: '/my-tool', eager: true });
VZ.registerTheme('brand', { accent: '#e11d48', bg: '#fffafb' });
VZ.exportPNG(svgEl, { scale: 2, mode: 'copy' }); // 2x Retina PNG to clipboard
```

---

## Public Portal, Studio & Local Checks

- **Live Toolbox Portal**: [`index.html`](index.html) ([tannc28.github.io/vizbox/](https://tannc28.github.io/vizbox/))
- **Visual Studio Builder (`#s=` shareable links + 2x PNG)**: [`portal/builder.html`](portal/builder.html) ([tannc28.github.io/vizbox/portal/builder.html](https://tannc28.github.io/vizbox/portal/builder.html))
- **Live Component Gallery**: [`gallery.html`](gallery.html)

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

- **License**: [Apache License, Version 2.0](LICENSE) — Copyright 2026 Tan Nguyen. See [`NOTICE`](NOTICE).
- **Third-Party Notices**: All 30 vendored libraries and 8 illustration/icon packs use permissive OSI, CC0, or OFL licenses — see [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md). `<vz-motion>`'s 2-bone IK living explainer stage was inspired by Kamran Ahmed's [`stick-scene`](https://github.com/nilbuild/stick-scene) (MIT).
- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md).
- **Changelog**: See [`CHANGELOG.md`](CHANGELOG.md).
- **Security**: See [`SECURITY.md`](SECURITY.md).
