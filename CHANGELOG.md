# Changelog

All notable changes to **VizBox** (`vizbox`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `<vz-motion>` verb `phone`: hold the carried item to the ear for a phone call (film look: hand-sized, behind the face).
- **`<vz-motion>` film style (the default for DSL scenes)**: characters are Microsoft Fluent Emoji Flat "walking, facing right" people (MIT, pinned in `vendor/fluent-emoji`) bent to the IK skeleton by linear blend skinning, so each person moves as one smooth drawing; the eye, brow and mouth are redrawn in Fluent's manner and still follow expressions and Rhubarb visemes. Motion: a classic walk cycle (contact, down, passing, up, heel-to-toe roll, shoulder counter-rotation), critically damped follow-through evaluated as a pure function of time (seek and export stay exact), upper-body inertia, staged sit-down and mount, hanging idle arms. Look: soft contact shadows, no ink outlines on bubbles, cards, pedestals and the floor, depth of field on the far set layer, a colour grade by time of day. New headers `look: flat|stick` and `labels: on|off`, element attribute `labels`, actor attributes `build=slim|average|broad`, `hair=short|bob|long|bun|bald|grey`, `top=` and `bottom=` (a colour name or `#hex`), and `VZ.registerMotionLook(name, fn)` for custom body styles. `principles: off` keeps the classic stick figures with name tags; the six presets draw exactly as before.
- **`portal/motion-studio.html` Motion Studio**: a zero-dependency visual editor for `<vz-motion>` scenes. Cast actors (name, tone, colour, size, hat, robot, start x) and props from a searchable picker (everyday pack pictures with state and ride / sit / touch rig badges, Lucide icons, composable and classic kinds); drag stage markers to set x (Shift: height, Alt: depth lane); a timeline with one track per actor, prop and the camera, beats you drag to move and drag at the edges to resize (snapping to 0.1 s, other beats and the playhead), a ruler and scrubbable playhead synced to the live preview, and zoom; "Add beat" offers only verbs that fit the track and targets from a dropdown; an inspector with sliders and chips for time, target, text, tone, ease, item, state, tween and camera keys; generated DSL that is also editable and parses back with line-numbered warnings; copy, `<vz-motion>` snippet, standalone `.html` download (core.js from jsDelivr), autosave, compressed share links, undo / redo and keyboard shortcuts; templates "Morning in Hanoi", a delivery, a classroom question and a market purchase. Pure model in `portal/motion-studio.js`, tests `tests/studio.test.mjs`; linked from the portal and the asset gallery.
- **Built-in `sets` pack: layered background scenes**: nineteen wide `640x360` sets of Vietnamese life and the wider world (Hanoi old quarter, Saigon street, wet market, street food corner, Tet street, living room, kitchen, bedroom, office, classroom, hospital ward, park with a lake, rice fields, beach, airport, train station, generic courtyard, world city skyline, snowy street), each drawn as three layers (`far`, `mid`, `near`) with a ground line at y = 300 and `day`, `dusk` and `night` states. Contract in `assets/packs/SETS-STYLE.md`; fragments in `assets/packs/sets/*.json`, built into `assets/packs/sets.json` + `sets.js` by `bin/build-packs.py`, which validates the viewBox, layers, ground range, palette and a per-set size budget. `--vz-set-*` tokens in `tokens/core.css`.
- **Built-in `everyday` object pack**: everyday objects of Vietnamese and world daily life in one picture-book style (`viewBox 0 0 64 64`, side view, states such as `on`, `open`, `ringing`, `moving`), merged from `assets/packs/everyday/*.json` into `assets/packs/everyday.json` (+ `everyday.js` for `file://`) by the zero-dependency `bin/build-packs.py`, which validates every item against `assets/packs/STYLE.md` and has a `--check` mode wired into CI. `--vz-pack-*` palette tokens for all six themes. Pack items people use carry a `rig` (`seat`, `passenger`, `grip`, `feet`, `pedal`, `occlude`, `wheels`, `touch`) for riding, sitting and reaching.
- **`VZ.assets` shared asset registry (`tools/illustrate/assets.js`)**: one reference string (`lucide:`, `stamp:`, `illust:<pack>:<id>`, `pack:<name>/<id>`, `everyday:<id>`, `set:<id>`, `emoji:`, `svg:`, URL, `#id`) resolves to a sanitized SVG or image for every engine; `VZ.loadPack()` / `VZ.registerAssetPack()` load license-checked JSON packs (CC0-1.0, MIT, Apache-2.0, CC-BY-4.0, OFL-1.1, ISC, BSD-2/3-Clause); built-in packs lazy-load with no `loadPack()`; `list('pack:')`, `canonical()`, `builtinPacks()`, `loadBuiltin()`; `toImage` resolves `var(--name, fallback)` and renders one layer of a set (`{ state, layer }`); `VZ.assets.setLayers(ref, state)` returns `{ far, mid, near, ground }` for parallax; lazy stubs in `core.js`; `VZ.resolveIllust()` exported by `vz-illust`. `portal/assets.html` is the searchable gallery of everything it resolves (everyday pack, sets with day / dusk / night previews, stamps, illustrations, Lucide icons) with copy-ready snippets.
- **`<vz-motion>` composition**: prop kinds (`box|tall|wide|cylinder|screen|panel|platform|image`) with `icon= color= tone= w= h= label= z= src=`; a `kind=` that is an asset ref draws that asset on the floor (`state <prop> <name>` swaps the state SVG); actors with `color= size= z= face= hat bot`; verbs `grab place toss point type say think shrug celebrate cheer wave sit stand`; `state`, `tween` and `camera` beats; timeline (`t=`, `play="none"`, scrubber, Pause/Replay, PNG and WebM export, `seek/play/pause/replay/duration/currentTime`); `VZ.registerMotionProp()`, `VZ.registerMotionAction()`, `VZ.parseMotionDSL()` / `VZ.compileMotionDSL()`, `VZ.checkMotionAssets()` with a `.vz-dsl-warn` warnings panel.
- **`<vz-motion>` riding and aimed gestures**: beats `<actor> mount <prop> [as passenger]` (alias `ride`), `dismount [-> x]`, `sit -> <prop>` and `drive <prop> -> x`; hip, hands and feet stay pinned to the rig while the vehicle moves, wheels spin, pedals turn, riders lean and `occlude` vehicles hide the driver below the window; props take `face=left`; riding mistakes are reported in the warning panel. `point`, `grab`, `place`, `toss`, `type`, `reach` and `eat` send the hand through the arm IK to the target's real point and height, turn and lean the actor, and step closer when out of reach. `stateAt()` reports `mounted`, `passenger`, `hip`, `shoulder`, `hand`, `handB`, `head`, `aim` per actor and `face`, `odo` per prop.
- **`<vz-motion>` items as real pictures**: what characters grab, carry, place, toss, hand over and eat is the pack picture (`grab everyday:banh-mi`, `place -> buyer item=pack:everyday/parcel-box`, `toss -> api item=lucide:file`, `grab "row #7" card` keeps the text card); held size follows the pack `scale`; `eat` shrinks food bite by bite; `state shelf filled item=everyday:mooncake`. New `VZ.motionItems`; `stateAt` adds `carryRef`, `carryState`, `heldSize`, `eat`, `flight`.
- **`<vz-motion>` acting upgrade: characters act like a 2D animated film** (every DSL scene; the six presets are unchanged). Faces (`face <actor> neutral|happy|sad|angry|surprised|scared|thinking|tired|love|laugh|cry|sleepy|confused [intensity]`, automatic blinks, expressions from verbs); lip-sync with Rhubarb's nine mouth shapes from the `say` text (Vietnamese diacritics folded) or `lipsync=<Rhubarb JSON url>`, and a typewriter bubble (`no-typewriter`); gaits `walk -> x gait=run|sneak|tiptoe|tired|limp|march|hop|skip`, `jump`, `climb`, `fall`, `getup`, `kneel`, `lie`, `sit-floor`; two-person moves (`handshake`, `hug`, `high-five`, `bow`, `push`, `pull`, `dance`, `wave -> b`, `talk -> b`, `give`, `take`, `carry <prop> -> x with=<b>`); animation principles applied automatically (`principles: off`, `no-principles`, `exaggerate: 0..2`); seeded `fx rain|snow|wind|fog|smoke|steam|sparkle|confetti|dust|fire|bubbles|hearts|zzz|sweat|anger-vein|question|exclamation`; `time day|dusk|night` with glowing `light <prop> on` and `vignette`; `set <id> [time=]` backgrounds with parallax and crossfades; `camera follow|closeup|shake|dolly|letterbox`; `sfx "<name or url>" at t`. `el.cues`, `el.stateAt(sec)`, `el.renderTo(ctx, w, h, sec)`, `el.seek(sec, { live: true })`, `el.idleClock`, `VZ.motionVocabulary()`, `VZ.motionLipSync`. Demo section "Acting" in `demos/motion-lab.html`.
- **`<vz-iso>`**: `step "T" inherit` plus `remove`; `at x,y,z` elevation; edge `via=` waypoints and `curve`; `[image] src=`; prefixed `icon=` through `VZ.assets` (including `everyday:<id>`); `el.goto()`, `el.step`, `el.stepCount`, `vz:iso-step` event, `step=`, `hash-steps` and `tokens` attributes; `registerIsoKind` context gains `drawImage`, `resolveAsset`, `z`; `VZ.parseIsoDSL(src).warnings` and `VZ.isoUtil`.
- `<vz-scene>`: `<vz-prop kind="pack:everyday/television" state="on">` and the fence form `prop tv kind=everyday:television state=on` draw pack assets.
- `core.js` queues `VZ.registerMotion`, `registerMotionProp`, `registerMotionAction`, `registerIsoKind` and `registerIsoIcon` calls made before the engine loads and replays them (`VZ.__pending`).
- Markdown fences: ```` ```motion ```` accepts the `none` play flag and `t=`; Copy Markdown serializes `t=` (motion) and `step=` (iso).
- Demos `assets-demo.html`, `motion-lab.html` ("Morning in Hanoi", "Rides", "Acting"), `iso-lab.html`; tests `assets`, `motion-ext`, `iso-ext`, `packs`, `studio`; TypeScript definitions for all of the above.

### Changed

- The portal (`index.html` hero and `<vz-motion>` card), `demos/motion-lab.html` (new section 1 "Film style": walk, cast, sit, ride, phone call, day / dusk / night) and the asset pages show the film style; the presets stay one click away.
- Name tags under actors and props are off by default in film scenes (`labels: on` or `<vz-motion labels>` brings them back); speech bubbles and captions carry who is who.
- `bin/build-packs.py`: built-in packs use the film house style: fixed `#rrggbb` fills, `<defs>` gradients referenced as `url(#id)`, no `var(--vz-ink)` outlines; set budget 64 KB (soft 48 KB), 220 elements per layer, 1400 KB per pack.
- `portal/assets.html` gains a Sets source filter and a Motion Studio link.

### Fixed

- `<vz-motion>`: a stage that starts before `VZ.assets` has loaded now loads it and draws its set, instead of showing the plain floor with a "sets pack not available" warning.
- `<vz-motion>`: someone sitting on a sofa, stool, chair or hammock (`sit -> <prop>`, or `mount` on a seat-only rig) is drawn whole in front of the seat instead of with the far leg and arm behind the cushion; vehicles keep the far leg behind.
- `<vz-motion>`: an unquoted `state=on` (and `itemstate=`) on grab / place / toss beats and prop lines keeps the state name instead of becoming the boolean `true`.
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
