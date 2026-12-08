# Changelog

All notable changes to **VizBox** (`vizbox`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-08

First public open-source release of **VizBox** — a headless visual toolbox for fast AI artifacts, interactive docs, and creative web pages, licensed under Apache-2.0.

### Added

- **Headless Core Runtime (`core.js`, `tokens/core.css`)**:
  - Zero global CSS resets, zero layout takeover, and zero bare element selectors via CSS Cascade Layers (`@layer vz.tokens, vz.base, vz.shell, vz.components, vz.ui`).
  - Viewport-first lazy loading via `IntersectionObserver` so unused tools cost 0 KB.
  - Open extension API on `window.VZ` (`configure`, `registerTool`, `registerFence`, `registerLib`, `registerStamp`, `registerDiagram`, `registerTheme`, `registerIcon`, `exportSVG`, `exportPNG`, `toMarkdown`, `listIllusts`).
  - Universal **2x Retina PNG copy & download** (`VZ.exportPNG`) plus standalone resolved SVG export (`VZ.serializeSVG`) in the hover toolbar and fullscreen lightbox.
  - Full TypeScript definitions (`types/index.d.ts`) including `window.VZ`, `VZConfig`, and JSX intrinsic elements for all 51 `<vz-*>` components.
- **51 Visual, Technical & Interactive `<vz-*>` Tools**:
  - **Illustrations (`tools/illustrate/`)**: `<vz-illust>` (**46 offline** CC0/MIT SVGs from Open Doodles, Humaaans, and GitLab Pajamas + **300+ on-demand CDN** Flowbite 3D & GitLab SVGs with auto Light/Dark calibration and SVG sanitization), `<vz-scene>` (Swiss editorial characters with hair/glasses/outfits, 16 poses, 19+ props, speech bubbles, comic strips, and spatial ROI stages), `<vz-diagram>` (`cycle`, `iceberg`, `quadrant`, `pyramid`, `funnel`, `venn`, `scale`), `<vz-svg>`, `<vz-excalidraw>`, `<vz-figure>`, and extensible `VZ_STAMPS`.
  - **Flows & Graphs (`tools/flow/`)**: `<vz-flow>` (static-first + interactive walkthrough, `<vz-zone>` swimlanes, obstacle-avoiding ortho/curve routing, mobile side-gutter return loops), `<vz-seq>`, `<vz-graph>` (Cytoscape + dagre compound clusters), `<vz-arrow>`, and Mermaid v11 (`sketch`, `elk`, live theme sync).
  - **Web & Device Mockups (`tools/web/`)**: `<vz-preview>` (sandboxed `iframe` HTML/CSS/JS playground with Desktop/Tablet/Mobile toggles and live code editor), `<vz-mock>` (zero-JS multi-state UI switcher + wireframe mode), `<vz-device>` (`phone`, `tablet`, `laptop`, `browser`), and `<vz-compare>`.
  - **Interactive & Narrative (`tools/interactive/`)**: `<vz-callout>` (headless collapsible/toned admonitions), `<vz-cards>` + `<vz-card>` (headless responsive feature/bento/link card grids), `<vz-steps>` (both interactive walkthrough and `static` vertical numbered rail), `<vz-state>` / `<vz-slider>` / `<vz-toggle>` / `<vz-select>` / `<vz-out>` (zero-`eval` reactive explainers), `<vz-tabs>`, `<vz-drawer>`, `<vz-peek>`, `<vz-note>`, `<vz-sidenote>`, `<vz-scrolly>`, `<vz-tour>`, `<vz-timeline>`, `<vz-zoom>`, `<vz-mark>`, `<vz-term>` / `<vz-glossary>`, `<vz-video>`, and `<vz-copy-md>` (Copy as Markdown for LLMs).
  - **Data, Specs & Code (`tools/data/`)**: `<vz-command>` (synced `npm` / `pnpm` / `yarn` / `bun` and multi-CLI command bar with `localStorage['vz:pm']` persistence), `<vz-api>` (2-column HTTP contract cards with cURL/fetch copy and live Try), `<vz-schema>` (DB table & type cards with PK/FK/IDX/GEN pills), `<vz-tree>` (collapsible diffable file trees), `<vz-kpi>` (zero-dep inline SVG sparklines + delta pills), `<vz-code>` (diff/focus line markers), `<vz-diff>`, `<vz-table>` (standalone headless click + keyboard sorting, CSV/TSV/JSON), `<vz-chart>` (Apache ECharts), `<vz-vega>` (Vega-Lite), `<vz-json>`, `<vz-cast>` (asciinema terminal replay), `<vz-cron>`, `<vz-math>` (KaTeX), `<vz-map>` (MapLibre GL + Turf), and `<vz-icon>` (172 bundled Lucide paths + full fallback).
- **Instant Multi-Shell Page Runtime (`page.js`) & 6 WCAG-Calibrated Themes**:
  - 5 opt-in layered shells (`doc`, `blog`, `magazine`, `slides`, `bento`, plus `none`), `data-density="compact|airy"`, Markdown fenced blocks, Cmd+K quick-jump palette, and clean print-from-dark resets (`@media print`).
  - 6 live-switching themes: `light`, `paper`, `mono`, `sepia`, `dark`, and `blueprint` — all calibrated for WCAG AA `>= 4.5:1` contrast.
- **Zero-Dependency CLI & MCP Server (`bin/cli.mjs`, `bin/mcp-server.mjs`)**:
  - `npx vizbox init | dev | check | bake | export-svg | mcp | list` (including `--shell artifact` for zero-lock-in custom AI artifacts, SSE live-reload dev server, offline `/__vz_kit/*` mount, `--theme both` Light/Dark SVG + 2x PNG export with GitHub `<picture>` snippet).
  - Pure-Node stdio JSON-RPC 2.0 MCP server (`claude mcp add vizbox -- npx -y vizbox mcp`) exposing 7 tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `vz://` resources, and 4 authoring prompts (`create-artifact`, `create-doc`, `create-explainer`, `create-slides`).
  - Claude Code plugin (`plugin/`) with bundled `.mcp.json`, `vizbox-check`, and progressive `llms.txt` / `llms/*.txt` / `llms-full.txt` documentation.
- **Public Toolbox Portal & Shareable Visual Studio (`index.html`, `portal/builder.html`)**:
  - Interactive 51-tool catalog, 46-illustration browser, 6-theme switcher, and dark-safe accent swatches.
  - Zero-backend `#s=` shareable URL hash links (`deflate-raw` + base64url), 1-click Copy 2x PNG, Download SVG, and GitHub `<picture>` export.
- **Reusable GitHub Action (`.github/actions/render-svg/action.yml`)**:
  - Automated Light/Dark SVG & PNG rendering for READMEs and wikis.
- **Open-Source Governance & Licensing**:
  - Apache License 2.0 (`LICENSE` + `NOTICE`), verified 30-library + 5-pack `THIRD_PARTY_LICENSES.md`, `CONTRIBUTING.md`, `SECURITY.md`, GitHub issue forms, and PR template.

[1.0.0]: https://github.com/tannc28/vizbox/releases/tag/v1.0.0
