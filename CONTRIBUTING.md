# Contributing to VizBox

Thank you for your interest in contributing to **VizBox** (`vizbox`)!

VizBox is intentionally built as a **zero-build, zero-`node_modules` headless visual toolbox** with a **zero-dependency Node.js CLI & MCP server**. Keeping the core small, lazy-loaded, headless-safe, and free of CSS lock-in — so both humans and AI agents can build fast interactive artifacts and custom web pages without fighting a framework — is our north star.

## Design Principles

1. **Zero build step for the runtime**: `core.js`, `page.js`, `tokens/`, `shells/`, and `tools/` are plain browser ES/CSS loaded directly via `<script>` and `<link>`.
2. **Strict headless isolation (`@layer vz.*`)**:
   - `tokens/core.css` and every `tools/*/*.css` file MUST wrap all rules inside `@layer vz.tokens` or `@layer vz.components` and MUST NOT style bare host elements (`body`, `h1`-`h6`, `p`, `table`, `input`, etc.).
   - Host-site CSS (Tailwind, Astro, Next.js, bespoke AI artifact layouts, or plain CSS) must always win without `!important`.
3. **Zero external npm dependencies**: `bin/cli.mjs` and `bin/mcp-server.mjs` use only built-in Node.js `>= 20` modules (`node:fs`, `node:http`, `node:zlib`, etc.).
4. **English-only kit source**: All UI chrome, comments, docs, demos, starters, and recipes in the repository must be written strictly in English (enforced in CI by `python3 bin/verify.py --kit`).
5. **Accessible & print-safe by default**: Maintain WCAG AA contrast (`>= 4.5:1`), keyboard navigation, `:focus-visible` rings, `prefers-reduced-motion` guards, and clean `@media print` output across all 6 built-in themes (`light`, `paper`, `mono`, `sepia`, `dark`, `blueprint`).
6. **Permissive licensing only (Apache-2.0)**: VizBox is licensed under the [Apache License 2.0](LICENSE). All contributions are submitted under Section 5 of Apache-2.0. Any vendored library or illustration asset must use an OSI-permissive, CC0, or OFL license, be pinned with SHA-256 hashes in `vendor/manifest.json`, and be documented in `THIRD_PARTY_LICENSES.md`.

## Prerequisites

- **Node.js `>= 20`** (for CLI, MCP server, syntax checks, and `node --test`)
- **Python `3.9+`** (for `bin/verify.py`, `bin/build-llms.py`, `bin/check.py`, `bin/bake.py`)
- **Google Chrome or Chromium** (for headless visual/DOM verification via `bin/check.py` and `bin/gallery-check.sh`)

## Local Development

Clone the repository and start a local preview server — no `npm install` needed:

```bash
git clone https://github.com/tannc28/vizbox.git
cd vizbox

# Option A: zero-dep live-reload dev server (recommended)
node bin/cli.mjs dev --port 4173

# Option B: standard Python static server
python3 -m http.server 8765
```

Key pages to inspect while developing:

- `index.html` — Public Toolbox Portal (all 51 `<vz-*>` tools, live theme & accent switcher, illustration browser)
- `portal/builder.html` — Shareable Visual Studio Playground (`#s=` links, SVG/2x PNG export)
- `gallery.html` — Live integration showcase of every component
- `starters/headless-blog.html` & `demos/custom-portfolio.html` — Headless CSS isolation tests
- `starters/*.html` & `demos/*.html` — All 5 opt-in shells (`doc`, `blog`, `magazine`, `slides`, `bento`)

## Validation & Test Suite

Run the full check suite before opening a pull request:

```bash
# 1. Verify strict English-only kit source
python3 bin/verify.py --kit

# 2. Verify SHA-256 digests of all 30 vendored libraries
python3 bin/vendor-fetch.py

# 3. Parse-check all runtime, tool, CLI, and MCP JavaScript files
for f in core.js page.js bin/cli.mjs bin/mcp-server.mjs tools/*/*.js; do node --check "$f"; done

# 4. Run unit & CLI/MCP integration tests
node --test tests/*.test.mjs

# 5. Build & validate the built-in object packs (assets/packs/<pack>/*.json -> assets/packs/<pack>.json, .js)
python3 bin/build-packs.py
python3 bin/build-packs.py --check

# 6. Regenerate & verify llms.txt, llms/*.txt, llms-full.txt, and Claude skill files
python3 bin/build-llms.py
python3 bin/build-llms.py --check

# 7. Render gallery, examples, starters, demos, and portal in headless Chrome
bash bin/gallery-check.sh

# 8. Verify headless isolation and zero broken images / JS errors
python3 bin/check.py --headless starters/headless-blog.html demos/custom-portfolio.html
python3 bin/check.py --expect-errors 1 gallery.html
python3 bin/check.py index.html portal/builder.html portal/assets.html starters/*.html demos/*.html examples/*.html
```

If you modify files under `plugin/` or `.claude-plugin/`, also validate the Claude Code plugin manifest:

```bash
claude plugin validate . --strict
claude plugin validate plugin --strict
```

## How to Contribute

### Adding a New `<vz-*>` Tool

1. Create `tools/<group>/<name>.js` and `tools/<group>/<name>.css` (`group` is one of `illustrate`, `flow`, `web`, `interactive`, `data`).
2. Start `<name>.js` with a structured block comment (`/* vz-<name> — ... */`) documenting attributes, DSL syntax, and examples — `bin/build-llms.py` reads this header automatically to generate `llms/<group>.txt` and `llms-full.txt`.
3. Wrap **all** rules in `<name>.css` inside `@layer vz.components { ... }`. Include `@media print` and `@media (prefers-reduced-motion: reduce)` handling where relevant.
4. Register the element via `VZ.define('vz-<name>', ClassName)` and add it to `BUILTIN_TOOLS` in `core.js`.
5. If the tool supports a Markdown fence, wire it in `page.js` (`renderFence`) and add Markdown serialization in `tools/interactive/copy-md.js`.
6. Add TypeScript definitions in `types/index.d.ts`, live examples in `gallery.html` and `index.html`, assertions in `bin/check.py` / `bin/gallery-check.sh`, and unit tests in `tests/tools.test.mjs`.
7. Run `python3 bin/build-llms.py` so `llms.txt`, `llms/*.txt`, `llms-full.txt`, and `plugin/skills/vizbox/*` stay in sync.

### Adding Character Stamps or Props

- Add clean vector builders to `PROPS` or character layers in `tools/illustrate/stamps.js`, using `--vz-scene-*` tokens so characters remain crisp across Light, Dark, and Blueprint themes.
- For project-specific stamps without modifying core, users can register custom stamps at runtime with `VZ.registerStamp(name, fn)`.

### Adding Everyday Objects to a Built-In Pack

- Draw each object by the rules in [`assets/packs/STYLE.md`](assets/packs/STYLE.md) (viewBox `0 0 64 64`, side view, pack palette only, optional `states`) and add it to a fragment in `assets/packs/<pack>/*.json`.
- Run `python3 bin/build-packs.py`: it validates every item, prints a per-item error list, and rewrites `assets/packs/<pack>.json` and `.js`. Commit the fragment and both built files; CI runs `--check`.
- Check the result in `portal/assets.html` in all six themes.

### Adding a Built-In Theme

- Define `:root[data-theme="<name>"]` inside `@layer vz.tokens` in `tokens/core.css`, including the 15 `--vz-pack-*` object palette tokens.
- Verify every foreground/background pair meets WCAG AA (`>= 4.5:1`), especially `--vz-muted` on `--vz-bg`, `--vz-surface`, and `--vz-code`, and `--vz-on-accent` on `--vz-accent`.
- Add the theme name to `CONFIG.themes` in `core.js`, `AGENTS.md`, and `bin/build-llms.py`.

## Pull Request Process

- Keep pull requests focused and small.
- Describe the motivation and attach Light/Dark (and `390px` mobile) screenshots for any visual change.
- Ensure every check in the [PR template](.github/PULL_REQUEST_TEMPLATE.md) passes cleanly.
