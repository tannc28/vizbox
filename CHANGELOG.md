# Changelog

All notable changes to **VizBox** (`vizbox`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **`VZ.assets` shared asset registry (`tools/illustrate/assets.js`)**: one reference string (`lucide:`, `stamp:`, `illust:<pack>:<id>`, `pack:<name>/<id>`, `emoji:`, `svg:`, URL, `#id`) resolves to a sanitized SVG or image for every engine; `VZ.loadPack()` / `VZ.registerAssetPack()` load license-checked JSON packs (CC0-1.0, MIT, Apache-2.0, CC-BY-4.0, OFL-1.1, ISC, BSD-2/3-Clause); lazy stubs in `core.js`; `VZ.resolveIllust()` exported by `vz-illust`.
- **`<vz-motion>`**: composable prop kinds (`box|tall|wide|cylinder|screen|panel|platform|image`) with `icon= color= tone= w= h= label= z= src=`; actors with `color= size= z= face= hat bot`; verbs `grab place toss point type say think shrug celebrate cheer wave sit stand`; `state`, `tween` and `camera` beats; timeline (`t=`, `play="none"`, scrubber, Pause/Replay, PNG and WebM export, `seek/play/pause/replay/duration/currentTime`); `VZ.registerMotionProp()`, `VZ.registerMotionAction()`, `VZ.parseMotionDSL()` / `VZ.compileMotionDSL()` with a `.vz-dsl-warn` warnings panel.
- **`<vz-iso>`**: `step "T" inherit` plus `remove`; `at x,y,z` elevation; edge `via=` waypoints and `curve`; `[image] src=`; prefixed `icon=` through `VZ.assets`; `el.goto()`, `el.step`, `el.stepCount`, `vz:iso-step` event, `step=`, `hash-steps` and `tokens` attributes; `registerIsoKind` context gains `drawImage`, `resolveAsset`, `z`; `VZ.parseIsoDSL(src).warnings` and `VZ.isoUtil`.
- `core.js` queues `VZ.registerMotion`, `registerMotionProp`, `registerMotionAction`, `registerIsoKind` and `registerIsoIcon` calls made before the engine loads and replays them (`VZ.__pending`).
- Markdown fences: ```` ```motion ```` accepts the `none` play flag and `t=`; Copy Markdown serializes `t=` (motion) and `step=` (iso).
- TypeScript definitions for all of the above; demos `assets-demo.html`, `motion-lab.html`, `iso-lab.html`; tests `assets`, `motion-ext`, `iso-ext`.

- **Built-in `everyday` object pack**: everyday objects of Vietnamese and world daily life in one picture-book style (`viewBox 0 0 64 64`, side view, states such as `on`, `open`, `ringing`, `moving`), merged from `assets/packs/everyday/*.json` into `assets/packs/everyday.json` (+ `everyday.js` for `file://`) by the new zero-dependency `bin/build-packs.py`, which validates every item against `assets/packs/STYLE.md` (ids, viewBox, allowed elements, pack palette, states, scale, size budget) and has a `--check` mode wired into CI.
- `VZ.assets`: `pack:everyday/<id>` and the alias `everyday:<id>` work with no `loadPack()` (lazy load from the kit base URL: `file://`, local server or jsDelivr); `list('pack:')` includes built-in packs; assets and list rows expose `tags`, `scale`, `anchor`, `category` and state names; `toImage` resolves `var(--name, fallback)` to the page token when defined, else the fallback, with nested and recursive `var()`; `VZ.assets.canonical()`, `builtinPacks()`, `loadBuiltin()`.
- `--vz-pack-*` palette tokens in `tokens/core.css` for all six themes (deeper tones in Dark and Blueprint, greys in Mono, warm tones in Sepia and Paper, light values in print).
- `<vz-motion>`: a prop `kind=` that is an asset ref (`pack:everyday/rice-cooker`, `everyday:rice-cooker`, `lucide:printer`) draws that asset standing on the floor, sized by the item's `scale` next to the figure (`size=`, `w=`, `h=` override); `state <prop> <name>` swaps in the item's state SVG; unknown refs and state names are reported in the warning panel with the available states (`VZ.checkMotionAssets()`).
- `<vz-scene>`: `<vz-prop kind="pack:everyday/television" state="on">` and the fence form `prop tv kind=everyday:television state=on` draw pack assets; `<vz-iso>` accepts `icon="everyday:<id>"`.
- **`portal/assets.html` asset gallery**: one searchable, lazily rendered grid of everything `VZ.assets` resolves (everyday pack, scene stamps, illustrations, all Lucide icons) with ranked search over id, label and tags, source and category filters, a theme switcher, state previews, click to copy the ref, and ready-to-paste `vz-motion`, `vz-iso`, `vz-scene` and JavaScript snippets. Linked from the portal and the Studio.
- Demo scene "Morning in Hanoi" in `demos/motion-lab.html`; tests `tests/packs.test.mjs`.
- **Riding and sitting in `<vz-motion>`**: pack items people use carry a `rig` (`seat`, `passenger`, `grip`, `feet`, `pedal`, `occlude`, `wheels`, `touch`, in the item's 64x64 box; documented in `assets/packs/STYLE.md` and validated by `bin/build-packs.py`). Rigs ship for the motorbike, delivery motorbike, electric scooter, bicycle, cyclo, car, taxi, bus, plastic stool, chair, office chair, school desk chair, sofa, bed, hammock, wheelchair and ATM, and pass through `VZ.assets.resolve()` / `list()`. New beats `<actor> mount <prop> [as passenger]` (aliases `ride <actor> -> <prop>`, `<actor> ride -> <prop>`), `<actor> dismount [-> x]`, `<actor> sit -> <prop>` and `drive <prop> -> x` (also `<prop> drive`, `<rider> drive`, or a `tween` of x on a ridden prop): the rider walks to the seat and swings on, then the hip, hands and feet stay pinned to the rig in world space while the vehicle moves; the vehicle turns to the travel direction, takes its `moving` state and spins its wheels, pedals turn with the distance, riders lean with the acceleration, and `occlude` vehicles hide the driver below the window. Props take `face=left`. `VZ.registerMotionProp(kind, draw, { rig })` makes custom kinds rideable. Riding mistakes (not riding, walking while riding, no destination, a prop or item without a rig) are reported in the warning panel.
- **Aimed gestures in `<vz-motion>`**: `point`, `grab`, `place`, `toss`, `type`, the new `reach` and `eat` send the hand through the arm IK to the target's real point and height (a rig `touch` point, a prop's centre or the near side of its top, an actor's chest or hand), turn the actor toward the target, tilt the head toward it, lean and squat for low targets, step closer when out of reach, and place gesture text next to the target; the receiver of a hand-off reaches out. `stateAt()` reports `mounted`, `passenger`, `hip`, `shoulder`, `hand`, `handB`, `head` and `aim` per actor and `face`, `odo` per prop; the world height follows asset sizes once their pack loads.
- `demos/motion-lab.html`: "Morning in Hanoi" reworked (ride, dismount, sit, eat, grab, point at the ringing phone) and a new "Rides" section (bicycle pedalling, cyclo with a passenger, car and bus drivers behind glass); the asset gallery shows an item's rig and a ready ride or sit snippet.

### Fixed

- Corrected the `VZ.registerIsoKind` example in the encyclopedia recipe (`ctx.drawBlock(opts)`).

## [0.2.0] - 2026-12-09

Visual Encyclopedia Pack release (**56 → 66 on-demand `<vz-*>` tools**), tactile 2.5D extensible `<vz-iso>`, authentic 60fps IK `<vz-motion>`, 8-pack permissive `<vz-illust>` expansion, and first-class Claude Code / Antigravity / Codex guides.

### Added

- **10 Zero-Dependency Visual Encyclopedia Tools (`56 → 66 tools`)**:
  - `<vz-motion>` (`tools/illustrate/motion.js`): 60fps 2-bone IK hand-drawn Canvas explainer stage porting the authentic MIT `stick-scene` rig (zero-slip Hermite `footCycle`, 24-substep velocity-integrated `walkSeg`, hint-based anatomical IK, `bot` robot, `bubble`, `plane`, `tickBadge`, 6 presets + choreography DSL + `VZ.registerMotion()`).
  - `<vz-iso>` (`tools/illustrate/iso.js`): Clean-room tactile 2.5D isometric cloud architecture & interactive multi-step walkthrough engine — diamond isometric grid, rounded 2.5D extruded blocks with 2-tone gradients, 16+ bespoke icons (`crowd`, `cluster`, `db`, `gateway`, `server`, `cart`, `card`, `cache`, `queue`, `cdn`, `shield`, `llm`, `bucket`), animated packets (`request`, `response`, `write`, `failed`, `handshake`), `load=` / `badge=` / `kpi` / `note`, optional `step`/`explain`/`tip`/`change` stepper, plus custom `shape=`, `icon=` (Lucide / `emoji:` / `svg:` / `#id` / URL), `color="#hex"`, `VZ.registerIsoIcon()`, and `VZ.registerIsoKind()`.
  - `<vz-magic-code>` (`tools/data/magic-code.js`): Animated FLIP token-by-token code evolution.
  - `<vz-roadmap>` (`tools/interactive/roadmap.js`): Interactive skill/learning roadmap with `localStorage` status cycling.
  - `<vz-packet>` (`tools/data/packet.js`): Bit-accurate RFC/Bytefield protocol packet diagrams.
  - `<vz-railroad>` (`tools/data/railroad.js`): EBNF / regex / SQL syntax railroad diagrams.
  - `<vz-algo>` (`tools/interactive/algo.js`): Step-by-step data structure & algorithm visualizer (`array`, `stack`, `queue`, `list`, `tree`).
  - `<vz-git>` (`tools/flow/git.js`): Git branch, commit, merge & release tag graph.
  - `<vz-fsm>` (`tools/flow/fsm.js`): Live clickable Finite State Machine simulator.
  - `<vz-sankey>` (`tools/data/sankey.js`): Proportional Sankey flow diagrams.
- **8-Pack Open-Source `<vz-illust>` Expansion (100% CC0 / MIT / Apache-2.0)**:
  - **58 offline SVGs** (while shrinking `art-pack.js` from 488 KB → 335 KB, -31%) + **268 curated on-demand CDN scenes** = **326 cataloged / 2,264+ reachable** across `doodle`, `human`, `spot`, `flowbite`, `gitlab`, `peep`, `vjy`, and `carbon`.
  - Custom `<vz-illust src="https://...svg" adapt="auto|ink|none">` and `VZ.registerIllustPack()`.
- **First-Class Claude Code, Antigravity & Codex Guides**:
  - Updated Hero Connect Box (`index.html`), `README.md`, `AGENTS.md`, `llms.txt`, and `skills/vizbox/` with dedicated copy-paste setups for **Claude Code**, **Antigravity** (`~/.gemini/config/mcp_config.json`), and **OpenAI Codex** (`codex mcp add vizbox -- npx -y vizbox mcp` / `~/.codex/config.toml`).

### Fixed

- Fixed Flowbite Dark-mode `-dark.svg` 404 fallback and scoped inline SVG `<style>` classes (`.st0-iN`) in `<vz-illust>` to prevent cross-SVG color collisions.
- Fixed Context7 `context7.json` rule length and markup sanitization so all 5 rules validate cleanly on `context7.com`.

## [0.1.0] - 2026-12-08

First public open-source release of **VizBox** — a headless visual toolbox for fast AI artifacts, interactive docs, and creative web pages, licensed under Apache-2.0.

### Added

- **Headless Core Runtime (`core.js`, `tokens/core.css`)**:
  - Zero global CSS resets, zero layout takeover, and zero bare element selectors via CSS Cascade Layers (`@layer vz.tokens, vz.base, vz.shell, vz.components, vz.ui`).
  - Viewport-first lazy loading via `IntersectionObserver` so unused tools cost 0 KB.
  - Open extension API on `window.VZ` (`configure`, `registerTool`, `registerFence`, `registerLib`, `registerStamp`, `registerDiagram`, `registerTheme`, `registerIcon`, `exportSVG`, `exportPNG`, `toMarkdown`, `listIllusts`).
  - Universal **2x Retina PNG copy & download** (`VZ.exportPNG`) plus standalone resolved SVG export (`VZ.serializeSVG`) in the hover toolbar and fullscreen lightbox.
  - Full TypeScript definitions (`types/index.d.ts`) including `window.VZ`, `VZConfig`, and JSX intrinsic elements for all 56 `<vz-*>` components.
- **56 On-Demand Visual, Technical & Interactive `<vz-*>` Tools**:
  - **Illustrations & 3D (`tools/illustrate/`)**: `<vz-illust>` (**46 offline** CC0/MIT SVGs from Open Doodles, Humaaans, and GitLab Pajamas + **300+ on-demand CDN** Flowbite 3D & GitLab SVGs), `<vz-scene>` (Swiss editorial characters with hair/glasses/outfits, 16 poses, 19+ props, speech bubbles, comic strips, and spatial ROI stages), `<vz-diagram>` (`cycle`, `iceberg`, `quadrant`, `pyramid`, `funnel`, `venn`, `scale`), `<vz-mindmap>` (zero-dep collapsible vector mindmap from indented bullets), `<vz-3d>` (on-demand Three.js ESM declarative 3D `layers`, zero-`eval` `surface`, `globe`, and `.glb` `model` with offline/print 3D vector fallback), `<vz-svg>`, `<vz-excalidraw>`, `<vz-figure>`, and extensible `VZ_STAMPS`.
  - **Flows & Graphs (`tools/flow/`)**: `<vz-flow>` (static-first + interactive walkthrough, `<vz-zone>` swimlanes, obstacle-avoiding ortho/curve routing, mobile side-gutter return loops), `<vz-seq>`, `<vz-graph>` (Cytoscape + dagre compound clusters), `<vz-arrow>`, and Mermaid v11 (`sketch`, `elk`, live theme sync).
  - **Web & Device Mockups (`tools/web/`)**: `<vz-preview>` (sandboxed `iframe` HTML/CSS/JS playground with Desktop/Tablet/Mobile toggles and live code editor), `<vz-mock>` (zero-JS multi-state UI switcher + wireframe mode), `<vz-device>` (`phone`, `tablet`, `laptop`, `browser`), and `<vz-compare>`.
  - **Interactive & Narrative (`tools/interactive/`)**: `<vz-callout>`, `<vz-cards>` + `<vz-card>`, `<vz-board>` (Kanban / sprint / brainstorm column board), `<vz-steps>` (interactive walkthrough + `static` vertical numbered rail), `<vz-state>` / `<vz-slider>` / `<vz-toggle>` / `<vz-select>` / `<vz-out>` (zero-`eval` reactive explainers), `<vz-tabs>`, `<vz-drawer>`, `<vz-peek>`, `<vz-note>`, `<vz-sidenote>`, `<vz-scrolly>`, `<vz-tour>`, `<vz-timeline>`, `<vz-zoom>`, `<vz-mark>`, `<vz-term>` / `<vz-glossary>`, `<vz-video>`, and `<vz-copy-md>` (Copy as Markdown for LLMs).
  - **Data, Specs & Code (`tools/data/`)**: `<vz-command>`, `<vz-api>`, `<vz-schema>`, `<vz-erd>` (relational database ER diagram with Crow's Foot `1:1`/`1:N`/`N:M` connectors), `<vz-gantt>` (SVG roadmap/sprint Gantt chart with ISO dates or abstract units, milestones, and today marker), `<vz-tree>`, `<vz-kpi>`, `<vz-code>`, `<vz-diff>`, `<vz-table>`, `<vz-chart>`, `<vz-vega>`, `<vz-json>`, `<vz-cast>`, `<vz-cron>`, `<vz-math>`, `<vz-map>`, and `<vz-icon>`.
- **Instant Multi-Shell Page Runtime (`page.js`) & 6 WCAG-Calibrated Themes**:
  - 5 opt-in layered shells (`doc`, `blog`, `magazine`, `slides`, `bento`, plus `none`), `data-density="compact|airy"`, Markdown fenced blocks, Cmd+K quick-jump palette, and clean print-from-dark resets (`@media print`).
  - 6 live-switching themes: `light`, `paper`, `mono`, `sepia`, `dark`, and `blueprint` — all calibrated for WCAG AA `>= 4.5:1` contrast.
- **Zero-Dependency CLI & MCP Server (`bin/cli.mjs`, `bin/mcp-server.mjs`)**:
  - `npx vizbox init | dev | check | bake | export-svg | mcp | list` (including `--shell artifact` for zero-lock-in custom AI artifacts, SSE live-reload dev server, offline `/__vz_kit/*` mount, `--theme both` Light/Dark SVG + 2x PNG export with GitHub `<picture>` snippet).
  - Pure-Node stdio JSON-RPC 2.0 MCP server (`claude mcp add vizbox -- npx -y vizbox mcp`) exposing 7 tools (`list_tools`, `get_tool_docs`, `list_illustrations`, `scaffold_page`, `studio_url`, `validate_html`, `bake_page`), `vz://` resources, and 4 authoring prompts (`create-artifact`, `create-doc`, `create-explainer`, `create-slides`).
  - Claude Code plugin (`plugin/`) with bundled `.mcp.json`, `vizbox-check`, and progressive `llms.txt` / `llms/*.txt` / `llms-full.txt` documentation.
- **Public Toolbox Portal & Shareable Visual Studio (`index.html`, `portal/builder.html`)**:
  - Interactive 56-tool catalog, 46-illustration browser, 6-theme switcher, and dark-safe accent swatches.
  - Zero-backend `#s=` shareable URL hash links (`deflate-raw` + base64url), 1-click Copy 2x PNG, Download SVG, and GitHub `<picture>` export.
- **Reusable GitHub Action (`.github/actions/render-svg/action.yml`)**:
  - Automated Light/Dark SVG & PNG rendering for READMEs and wikis.
- **Open-Source Governance & Licensing**:
  - Apache License 2.0 (`LICENSE` + `NOTICE`), verified 30-library + 5-pack `THIRD_PARTY_LICENSES.md`, `CONTRIBUTING.md`, `SECURITY.md`, GitHub issue forms, and PR template.

[0.2.0]: https://github.com/tannc28/vizbox/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/tannc28/vizbox/releases/tag/v0.1.0
