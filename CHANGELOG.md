# Changelog

All notable changes to `docs-kit` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-08

First public open-source release of `docs-kit` — a zero-build, headless-first visual documentation toolbox, CLI, and MCP server for humans and AI assistants.

### Added

- **Headless Core Runtime (`core.js`, `tokens/core.css`)**:
  - Zero global CSS resets, zero layout takeover, and zero bare element selectors via CSS Cascade Layers (`@layer dk.tokens, dk.base, dk.shell, dk.ui, dk.components`).
  - Viewport-first lazy loading via `IntersectionObserver` so unused tools cost 0 KB.
  - Open extension API on `window.DK` (`configure`, `registerTool`, `registerFence`, `registerLib`, `registerStamp`, `registerDiagram`, `registerTheme`, `registerIcon`, `exportSVG`, `exportPNG`, `toMarkdown`, `listIllusts`).
  - Universal **2x Retina PNG copy & download** (`DK.exportPNG`) plus standalone resolved SVG export (`DK.serializeSVG`) in the hover toolbar and fullscreen lightbox.
  - Full TypeScript definitions (`types/index.d.ts`) including `window.DK` and JSX intrinsic elements for all 51 `<dk-*>` components.
- **51 Visual, Technical & Interactive Tools**:
  - **Illustrations (`tools/illustrate/`)**: `<dk-illust>` (**46 offline** CC0/MIT SVGs from Open Doodles, Humaaans, and GitLab Pajamas + **300+ on-demand CDN** Flowbite 3D & GitLab SVGs with auto Light/Dark calibration and SVG sanitization), `<dk-scene>` (Swiss editorial characters with hair/glasses/outfits, 16 poses, 19+ props, speech bubbles, comic strips, and spatial ROI stages), `<dk-diagram>` (`cycle`, `iceberg`, `quadrant`, `pyramid`, `funnel`, `venn`, `scale`), `<dk-svg>`, `<dk-excalidraw>`, `<dk-figure>`, and extensible `DK_STAMPS`.
  - **Flows & Graphs (`tools/flow/`)**: `<dk-flow>` (static-first + interactive walkthrough, `<dk-zone>` swimlanes, obstacle-avoiding ortho/curve routing, mobile side-gutter return loops), `<dk-seq>`, `<dk-graph>` (Cytoscape + dagre compound clusters), `<dk-arrow>`, and Mermaid v11 (`sketch`, `elk`, live theme sync).
  - **Web & Device Mockups (`tools/web/`)**: `<dk-preview>` (sandboxed `iframe` HTML/CSS/JS playground with Desktop/Tablet/Mobile toggles and live code editor), `<dk-mock>` (zero-JS multi-state UI switcher + wireframe mode), `<dk-device>` (`phone`, `tablet`, `laptop`, `browser`), and `<dk-compare>`.
  - **Interactive & Narrative (`tools/interactive/`)**: `<dk-callout>` (headless collapsible/toned admonitions), `<dk-cards>` + `<dk-card>` (headless responsive feature/bento/link card grids), `<dk-steps>` (both interactive walkthrough and `static` vertical numbered rail), `<dk-state>` / `<dk-slider>` / `<dk-toggle>` / `<dk-select>` / `<dk-out>` (zero-`eval` reactive explainers), `<dk-tabs>`, `<dk-drawer>`, `<dk-peek>`, `<dk-note>`, `<dk-sidenote>`, `<dk-scrolly>`, `<dk-tour>`, `<dk-timeline>`, `<dk-zoom>`, `<dk-mark>`, `<dk-term>` / `<dk-glossary>`, `<dk-video>`, and `<dk-copy-md>` (Copy as Markdown for LLMs).
  - **Data, Specs & Code (`tools/data/`)**: `<dk-command>` (synced `npm` / `pnpm` / `yarn` / `bun` and multi-CLI command bar with `localStorage` persistence), `<dk-api>` (2-column HTTP contract cards with cURL/fetch copy and live Try), `<dk-schema>` (DB table & type cards with PK/FK/IDX/GEN pills), `<dk-tree>` (collapsible diffable file trees), `<dk-kpi>` (zero-dep inline SVG sparklines + delta pills), `<dk-code>` (diff/focus line markers), `<dk-diff>`, `<dk-table>` (standalone headless click + keyboard sorting, CSV/TSV/JSON), `<dk-chart>` (Apache ECharts), `<dk-vega>` (Vega-Lite), `<dk-json>`, `<dk-cast>` (asciinema terminal replay), `<dk-cron>`, `<dk-math>` (KaTeX), `<dk-map>` (MapLibre GL + Turf), and `<dk-icon>` (172 bundled Lucide paths + full fallback).
- **Instant Multi-Shell Page Runtime (`page.js`) & 6 WCAG-Calibrated Themes**:
  - 5 opt-in layered shells (`doc`, `blog`, `magazine`, `slides`, `bento`, plus `none`), `data-density="compact|airy"`, Markdown fenced blocks, Cmd+K quick-jump palette, and clean print-from-dark resets (`@media print`).
  - 6 live-switching themes: `light`, `paper`, `mono`, `sepia`, `dark`, and `blueprint` — all calibrated for WCAG AA `>= 4.5:1` contrast.
- **Zero-Dependency CLI & MCP Server (`bin/cli.mjs`, `bin/mcp-server.mjs`)**:
  - `npx @tannc26/docs-kit init | dev | check | bake | export-svg | mcp | list` (SSE live-reload dev server, offline `/__dk_kit/*` mount, `--theme both` Light/Dark SVG + 2x PNG export with GitHub `<picture>` snippet).
  - Pure-Node stdio JSON-RPC 2.0 MCP server (`claude mcp add docs-kit -- npx -y @tannc26/docs-kit mcp`) exposing 7 tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `dk://` resources, and 3 authoring prompts.
  - Claude Code plugin (`plugin/`) with bundled `.mcp.json` and progressive `llms.txt` / `llms/*.txt` / `llms-full.txt` documentation.
- **Public Toolbox Portal & Shareable Visual Studio (`index.html`, `portal/builder.html`)**:
  - Interactive 51-tool catalog, 46-illustration browser, 6-theme switcher, and dark-safe accent swatches.
  - Zero-backend `#s=` shareable URL hash links (`deflate-raw` + base64url), 1-click Copy 2x PNG, Download SVG, and GitHub `<picture>` export.
- **Reusable GitHub Action (`.github/actions/render-svg/action.yml`)**:
  - Automated Light/Dark SVG & PNG rendering for READMEs and wikis.
- **Open-Source Governance & Licensing**:
  - MIT `LICENSE`, verified 30-library + 5-pack `THIRD_PARTY_LICENSES.md`, `CONTRIBUTING.md`, `SECURITY.md`, GitHub issue forms, and PR template.

[1.0.0]: https://github.com/tannc28/docs-kit/releases/tag/v1.0.0
