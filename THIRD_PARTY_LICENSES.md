# Third-Party Licenses & Notices

`docs-kit` itself is released under the [MIT License](LICENSE).

Every vendored runtime library, font, icon pack, and vector illustration set included in or referenced by `docs-kit` uses a **permissive open-source, public-domain, or font license** (`MIT`, `BSD-3-Clause`, `Apache-2.0`, `ISC`, `CC0-1.0`, or `OFL-1.1`). There are **zero GPL/LGPL/AGPL dependencies**.

All 30 vendored runtime packages under `vendor/` are pinned by exact version and SHA-256 digest in [`vendor/manifest.json`](vendor/manifest.json) and can be verified locally via:

```bash
python3 bin/vendor-fetch.py
```

---

## 1. Vendored Runtime Libraries & Webfonts (30 Packages)

| # | Package | Version | License | Purpose | Upstream |
| --: | --- | --- | --- | --- | --- |
| 1 | **mermaid** | `11.17.2` | MIT | Flowchart, sequence, ER, state, and Gantt diagrams | https://github.com/mermaid-js/mermaid |
| 2 | **highlightjs** (`@highlightjs/cdn-assets`) | `11.12.0` | BSD-3-Clause | Code syntax highlighting (`<dk-code>`, `<dk-api>`) | https://github.com/highlightjs/highlight.js |
| 3 | **echarts** | `6.1.0` | Apache-2.0 | Charts (line, bar, area, pie, donut, scatter, heatmap) | https://github.com/apache/echarts |
| 4 | **diff2html** | `3.4.56` | MIT | Side-by-side and unified diff views (`<dk-diff>`) | https://github.com/rtfpessoa/diff2html |
| 5 | **jsdiff** (`diff`) | `9.0.0` | BSD-3-Clause | Compute patches from before/after text (`<dk-diff>`) | https://github.com/kpdecker/jsdiff |
| 6 | **cytoscape** | `3.34.3` | MIT | Node-link and compound cluster graphs (`<dk-graph>`) | https://github.com/cytoscape/cytoscape.js |
| 7 | **cytoscape-dagre** | `4.0.1` | MIT | Layered dagre auto-layout for Cytoscape | https://github.com/cytoscape/cytoscape.js-dagre |
| 8 | **roughjs** | `4.6.6` | MIT | Hand-drawn sketch renderer for SVGs, scenes, flows, and Excalidraw | https://github.com/rough-stuff/rough |
| 9 | **katex** | `0.18.7` | MIT | Mathematical typesetting and KaTeX webfonts (`<dk-math>`) | https://github.com/KaTeX/KaTeX |
| 10 | **lucide** | `1.46.0` | ISC | Inline SVG icon set and UMD fallback (`<dk-icon>`) | https://github.com/lucide-icons/lucide |
| 11 | **panzoom** (`@panzoom/panzoom`) | `4.6.2` | MIT | Interactive pan and zoom for large SVGs and lightbox (`<dk-zoom>`) | https://github.com/timmywil/panzoom |
| 12 | **maplibre-gl** | `5.24.0` | BSD-3-Clause | Interactive vector maps, GeoJSON layers, and camera tours (`<dk-map>`) | https://github.com/maplibre/maplibre-gl-js |
| 13 | **turf** (`@turf/turf`) | `7.4.0` | MIT | Geospatial math (bbox, centroid, area, distance) for `<dk-map>` | https://github.com/Turfjs/turf |
| 14 | **inter** (`@fontsource-variable/inter`) | `5.3.0` | OFL-1.1 | Variable UI and body sans-serif font | https://github.com/rsms/inter |
| 15 | **jetbrains-mono** (`@fontsource-variable/jetbrains-mono`) | `5.3.0` | OFL-1.1 | Variable monospace code font | https://github.com/JetBrains/JetBrainsMono |
| 16 | **scrollama** | `3.2.0` | MIT | Scroll-driven narrative beats (`<dk-scrolly>`) | https://github.com/russellsamora/scrollama |
| 17 | **rough-notation** | `0.5.1` | MIT | Animated hand-drawn underlines, highlights, and circles (`<dk-mark>`) | https://github.com/rough-stuff/rough-notation |
| 18 | **marked** | `18.0.14` | MIT | Markdown parser (`<script type="text/markdown">`, `<dk-md>`) | https://github.com/markedjs/marked |
| 19 | **papaparse** | `5.7.0` | MIT | CSV and TSV parser (`<dk-table>`, `<dk-chart>`, `<dk-vega>`) | https://github.com/mholt/PapaParse |
| 20 | **marked-footnote** | `1.4.0` | MIT | Markdown footnotes `[^1]` extension | https://github.com/bent10/marked-extensions |
| 21 | **marked-katex-extension** | `5.1.13` | MIT | Inline and block `$math$` Markdown extension | https://github.com/UziTech/marked-katex-extension |
| 22 | **asciinema-player** | `3.17.0` | Apache-2.0 | Replayable terminal sessions (`<dk-cast>`) | https://github.com/asciinema/asciinema-player |
| 23 | **cronstrue** | `3.27.0` | MIT | Human-readable cron expression explanations (`<dk-cron>`) | https://github.com/bradymholt/cRonstrue |
| 24 | **driver.js** | `1.8.0` | MIT | Guided spotlight page tours (`<dk-tour>`) | https://github.com/kamranahmedse/driver.js |
| 25 | **countup.js** | `2.10.1` | MIT | Animated numeric counters | https://github.com/inorganik/countUp.js |
| 26 | **vega** | `6.4.0` | BSD-3-Clause | Vega visualization runtime (`<dk-vega>`) | https://github.com/vega/vega |
| 27 | **vega-lite** | `6.4.3` | BSD-3-Clause | Declarative Vega-Lite compiler (`<dk-vega>`) | https://github.com/vega/vega-lite |
| 28 | **vega-embed** | `7.3.0` | BSD-3-Clause | Vega / Vega-Lite embedding helper (`<dk-vega>`) | https://github.com/vega/vega-embed |
| 29 | **patrick-hand** (`@fontsource/patrick-hand`) | `5.2.5` | OFL-1.1 | Hand-drawn sketch font for sketch diagrams and storyboards | https://fonts.google.com/specimen/Patrick+Hand |
| 30 | **lora** (`@fontsource-variable/lora`) | `5.2.5` | OFL-1.1 | Variable editorial serif font (`blog` and `magazine` shells) | https://github.com/cyrealtype/Lora-Cyrillic |

Upstream license texts are preserved alongside vendored files under `vendor/<name>/<version>/` where provided by each package.

---

## 2. Vector Illustration & Icon Packs

| Pack | Prefix / Tool | Delivery | License | Attribution & Source |
| --- | --- | --- | --- | --- |
| **Open Doodles** | `doodle:*` (`<dk-illust>`) | 12 offline SVGs in `tools/illustrate/art-pack.js` | CC0-1.0 (Public Domain) | Artwork by [Pablo Stanley](https://www.opendoodles.com/); extracted via [`lunahq/react-open-doodles`](https://github.com/lunahq/react-open-doodles) (MIT) |
| **Humaaans** | `human:*` (`<dk-illust>`) | 12 offline SVGs in `tools/illustrate/art-pack.js` | CC0-1.0 (Public Domain) | Artwork by [Pablo Stanley](https://www.humaaans.com/); extracted via [`jzarca01/react-humaaans`](https://github.com/jzarca01/react-humaaans) (MIT) |
| **GitLab Pajamas Illustrations** | `spot:*` / `gitlab:*` (`<dk-illust>`) | 22 offline SVGs + 253 on-demand CDN SVGs | MIT | Copyright GitLab Inc., sourced from [`@gitlab/svgs@3.175.0`](https://gitlab.com/gitlab-org/gitlab-svgs) |
| **Flowbite 3D Illustrations** | `flowbite:*` (`<dk-illust>`) | 54 on-demand Light/Dark CDN SVGs | MIT | Copyright Themesberg / Flowbite, sourced from [`themesberg/flowbite-illustrations`](https://github.com/themesberg/flowbite-illustrations) |
| **Lucide Icons** | `<dk-icon>` / `DK.icon()` | 172 bundled paths in `tools/data/icons-pack.js` + full fallback in `vendor/lucide/1.46.0` | ISC | Copyright Lucide Contributors, [`lucide-icons/lucide`](https://github.com/lucide-icons/lucide) |
