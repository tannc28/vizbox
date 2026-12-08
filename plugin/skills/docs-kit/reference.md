# docs-kit v1.0.0 tool reference

Generated from `tools/*/*.js` headers.

### dk-diagram

```text
dk-diagram — 7 editorial conceptual diagrams (cycle, iceberg, quadrant, pyramid, funnel, venn, scale).
<dk-diagram type="cycle|iceberg|quadrant|pyramid|funnel|venn|scale" [style="clean|sketch"] [title="…"] [exportable]>
  <script type="text/plain">…compact lines…</script>
</dk-diagram>
In Markdown: ```diagram cycle sketch title="Feedback loop"
Extensible via DK.registerDiagram(type, fn). Outputs crisp standalone SVG, adapts live to themes.
```

### dk-excalidraw

```text
dk-excalidraw — renders standard .excalidraw JSON (or exported SVG) with Rough.js, theme adaptation & Panzoom zoom.
<dk-excalidraw [caption="…"] [padding="24"]>
  <script type="application/json">{ "type": "excalidraw", "elements": [ … ] }</script>
</dk-excalidraw>
In Markdown: ```excalidraw. Supports rectangle, ellipse, diamond, line, arrow, freedraw, text and frame elements.
Dark-mode automatically adapts black strokes and light fills so drawings stay readable in Light, Sepia and Dark.
```

### dk-figure

```text
dk-figure — image or SVG with numbered pins, unified Panzoom Lightbox zoom, dark-mode handling and Alt+click coordinates.
<dk-figure src="screen.png" caption="Checkout screen" [dark="dim|paper|invert"] [alt="…"]>
  <dk-pin x="32%" y="40%" title="Pay button">A note, HTML allowed.</dk-pin>
</dk-figure>
```

### dk-illust

```text
dk-illust — Studio-grade vector illustration library (46 offline CC0/MIT SVGs + 300+ on-demand CDN scenes).
Attrs: name="doodle:coffee | human:standing-5 | spot:pipeline | flowbite:woman-working-servers | gitlab:empty-state/empty-ai-catalog-md"
       tone="accent|info|ok|warn|bad|idea|muted" height="210" align="center|left|right"
       caption="..." frame="card|none" (default frameless) flip exportable="true|false"
Packs:
  - doodle:*   12 offline Open Doodles editorial ink-and-accent scenes (CC0 Public Domain)
  - human:*    12 offline Humaaans flat editorial human figures (CC0 Public Domain)
  - spot:*     22 offline GitLab Pajamas technical spot illustrations (MIT License)
  - flowbite:* 54 on-demand Flowbite 3D product scenes via jsDelivr (MIT, auto Light/Dark)
  - gitlab:*   253 on-demand GitLab Pajamas SVGs via jsDelivr (MIT, CSS-variable native)
API: DK.listIllusts(), DK.registerIllust(name, { vb, svg, pack, label }).
```

### dk-scene

```text
dk-scene — declarative editorial character illustrations, comic storyboards & spatial scenes.
HTML form:
  <dk-scene style="clean|sketch|minimal" layout="strip|stage" [cols="3"] [backdrop="none|dots|grid|paper"] [exportable]>
    <dk-panel title="1 · Arriving home">
      <dk-actor id="u" body="editorial|flat|bean|stick" hair="short|bob|part|wave|bun|cap|none" glasses pose="tired" prop="phone" at="25,70" say="Just 5 minutes…">You</dk-actor>
      <dk-prop id="door" kind="door" at="76,66">Charger shelf</dk-prop>
      <dk-link from="u" to="door" curve="up">Plug in here</dk-link>
    </dk-panel>
  </dk-scene>
Markdown fence (```scene clean strip cols=3):
  [1 · Arriving home]
    actor u body=editorial hair=short glasses pose=tired prop=phone @25,70 say="Just 5 minutes…" label="You"
    prop door kind=door @76,66 label="Charger shelf"
    u -> door : "Plug in here" (up)
Auto-measures Latin/Unicode speech bubbles (zero text clipping), adapts to all 6 themes, exports standalone SVG.
```

### stamps

```text
dk-stamps — Editorial modern vector characters (editorial / flat / bean / stick) + architectural props + FX badges.
Used by <dk-scene> and extensible via DK.registerStamp(name, fn).
Features proportioned editorial anatomy (tailored sleeves, trousers, shoes, 6 hairstyles, optional glasses)
and crisp Swiss vector props that adapt automatically across all 6 docs-kit themes.
```

### dk-svg

```text
dk-svg (also dk-sketch / doc-sketch) — upgrades any raw <svg> with optional hand-drawn Rough.js style,
dark-mode adaptation, Panzoom lightbox zoom, and standalone SVG export.
<dk-svg [sketch] [roughness="1.2"] [fill-style="hachure|solid|zigzag|dots"] [dark="adaptive|dim|paper|invert|none"] [caption="…"]>
  <svg viewBox="0 0 400 200">…any SVG…</svg>
</dk-svg>
Fixes rounded corners (rx/ry) in Rough.js, preserves id/class/data-* attributes, uses vendored Patrick Hand font
in sketch mode, and re-renders cleanly on live theme switches without reloading.
```

### dk-arrow

```text
dk-arrow — curved, elbow or straight arrow between any two elements; supports container scoping and printing.
<dk-arrow from="#a" to="#b" [label="Kafka"] [tone="ok|warn|bad|info|accent"] [route="curve|elbow|straight"]
  [from-side="auto|top|right|bottom|left"] [to-side="auto|top|right|bottom|left"] [scope="#box"] [dashed] [flow]></dk-arrow>
Draws inside the closest [data-arrow-scope] (or `scope` container) so arrows stay aligned inside scrollable panels,
drawers and modals; falls back to document overlay when connecting across containers. Visible in print!
```

### dk-flow

```text
dk-flow — static-first & interactive system/process flow with zones (swimlanes), smart routing, real arrowheads & icons.
HTML form:
  <dk-flow [interactive] [cols="4"] [route="curve|ortho"] [style="clean|sketch"] [caption="…"]>
    <dk-zone title="Edge Site" tone="info">
      <dk-node key="web" title="Web App" icon="globe" tone="info">Browser client</dk-node>
    </dk-zone>
    <dk-node key="api" title="Order API" icon="server" tone="accent">Validates & saves</dk-node>
    <dk-hop from="web" to="api" label="POST /orders" tone="accent">Payload & auth header.</dk-hop>
    <dk-hop from="api" to="web" label="Cancel" tone="bad" dashed back>Compensation loop.</dk-hop>
  </dk-flow>
Markdown fence (```flow static ortho):
  zone edge "Edge Site" tone=info
    web [user] "Web App" : Browser client
  api [service] "Order API" : Validates & saves
  web -> api : "1. POST /orders"
  api -> web : "Cancel" (bad, dashed, back)
Static mode shows every directed arrow + numbered badge pill immediately and lets readers toggle step-by-step walkthrough.
Legacy <doc-flow> starts in interactive walkthrough mode automatically.
```

### dk-graph

```text
dk-graph — auto-laid-out architecture & dependency graph with compound clusters (Cytoscape + dagre).
<dk-graph height="340" [direction="LR|TB"]>
  <script type="application/json">{
    "groups": [{ "id": "edge", "label": "Edge Site" }],
    "nodes": [{ "id": "api", "label": "API", "group": "service", "parent": "edge", "note": "…" }],
    "edges": [{ "from": "api", "to": "db", "label": "SQL", "dashed": true }]
  }</script>
</dk-graph>
Supports compound clusters (`groups` + node `parent`), live theme updates, click-to-inspect notes.
```

### dk-seq

```text
dk-seq — Mermaid sequence diagram that plays message by message; updates live on theme change.
<dk-seq [autoplay] [interval="2.5"] [caption="…"] [sketch]>
  participant API as order-service
  Web->>API: POST /orders
</dk-seq>
```

### dk-device

```text
dk-device — Apple/Linear-grade precision CSS device frames (phone, tablet, laptop, browser).
<dk-device model="phone|tablet|laptop|browser" [url="app.example.com"] [width="270"] [caption="…"]>
  …screen content (any HTML, .mm-* mobile UI, or .mock-web)…
</dk-device>
Also accepts type="…" and legacy model names (iphone-14-pro, ipad-pro, macbook-pro). Zero external CSS weight.
```

### dk-mock

```text
dk-mock — expressive Web & Mobile UI mockup frame with zero-JS State Switcher (Filled / Empty / Error / AS-IS / TO-BE).
<dk-mock [url="app.example.com/orders"] [style="clean|wireframe"] [caption="…"]>
  <section data-state="Filled">…any .mw-* or HTML UI…</section>
  <section data-state="Empty"><div class="mw-empty">No orders yet.</div></section>
</dk-mock>
Without <section data-state>, wraps its inner HTML directly in the clean mockup chrome.
```

### dk-preview

```text
dk-preview — isolated HTML/CSS/JS live web sandbox inside an iframe with responsive viewport toggles & code view.
<dk-preview [title="Interactive card"] [height="320"] [editable]>
  <template>
    <style>.box{padding:1rem;border-radius:12px;background:var(--dk-accent-soft)}</style>
    <div class="box">Any HTML, CSS or JS runs here with ZERO style conflict!</div>
  </template>
</dk-preview>
In Markdown: ```preview editable title="Live demo". Auto-syncs host theme tokens into the sandbox.
```

### dk-callout

```text
dk-callout — headless admonition / callout box with semantic tone, crisp icon, and optional collapsible <details>.
<dk-callout tone="note|tip|info|warn|danger|ok" [title="…"] [collapsible] [open]>
  Body HTML or Markdown-rendered content.
</dk-callout>
In Markdown: ```callout warn title="Careful" (or GFM alerts > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]).
Optional DSL inside <script type="text/plain"> supports tone:, title:, collapsible:, open:, or [!TIP] Title header lines.
Works 100% standalone in headless core.js mode with zero external dependencies.
```

### dk-cards, dk-card

```text
dk-cards — responsive headless feature, quickstart, and navigation card grid (<dk-cards> + <dk-card>).
HTML form:
  <dk-cards cols="3">
    <dk-card icon="zap" title="Headless Core" badge="15 KB" href="#start">Drop one script tag into any HTML page.</dk-card>
  </dk-cards>
Compact DSL form (or Markdown ```cards cols=3 fence):
  icon | Title | Description | href | badge
  zap | Headless Core | Drop one script tag into any HTML page. | #start | 15 KB
Responsive grid with minmax(min(220px, 100%), 1fr) guarantees zero mobile horizontal overflow.
```

### dk-compare

```text
dk-compare — two things side by side, or one over the other with a drag slider.
<doc-compare labels="Before|After" [mode="slider"] [start="50"]> <div>…A…</div> <div>…B…</div> </doc-compare>
side (default): two labelled columns, stacked on narrow screens — code, config, text, tables.
slider: B lies over A; drag the handle (or ← → when focused) to reveal — two same-size screens or images.
```

### dk-copy-md

```text
dk-copy-md — one-click "Copy as Markdown" button and DK.toMarkdown(root) LLM serializer.
<dk-copy-md [label="Copy as Markdown"] [target="#selector"] [compact]></dk-copy-md>
Uses window.__DK_RAW_MD when present for whole-page copy, or cleanly serializes headings, paragraphs,
lists, tables, code blocks, callouts, cards, command bars, and raw DSLs from <dk-flow>, <dk-scene>, <dk-diagram>,
<dk-api>, <dk-tree>, <dk-schema>, <dk-kpi>, <dk-code>, <dk-diff>, and Mermaid while stripping SVGs and UI chrome.
```

### dk-drawer

```text
dk-drawer — details for any element in a side panel, opened by clicking the element.
<doc-drawer for="#target" title="…" [side="right|left"] [width="560px"] [id="…"]>
  Body HTML: anything — doc-flow, pre.mermaid, doc-figure, a mock, notes, a table.
</doc-drawer>
The target (without `for`: the previous element sibling) gets a small open button in its corner, an outline on
hover, and opens the drawer on click; links, buttons and inputs inside the target keep working (in a sortable
table header, where a click sorts, only the corner button opens it). The panel is a
modal <dialog>: Esc, the close button or a click outside closes it, and focus stays inside while it is open.
One drawer is open at a time. The content loads when the drawer first opens, so Mermaid, charts and maps inside
draw at their real size. `#<id>` in the URL opens the drawer with that id (default: drawer-<title slug>), so a
link can point straight at it. Narrow screens get a bottom sheet; print shows the content where the tag stands.
Drag the panel's inner edge (or press ← → on it) to resize — the width is remembered for the page — and the
header button or a double-click on the edge maximizes it. Headings inside a drawer stay out of the contents sidebar.
Events on the element: doc-drawer:open, doc-drawer:close. Methods: open(), close(), maximize(on); property isOpen.
```

### dk-mark

```text
dk-mark — hand-drawn highlight, underline, circle or box on a phrase (Rough Notation); updates on theme change.
<dk-mark [type="highlight|underline|circle|box|bracket|strike-through|crossed-off"] [tone="mark|accent|accent2|ok|warn|bad"]>
  words to annotate
</dk-mark>
```

### dk-note

```text
dk-note — a numbered annotation badge on any element, with its note on hover or tap.
<doc-note for="#target" [title="…"] [tone="info|new|warn|bad"] [shape="ring|box|line"] [at="tr|tl|br|bl"]>
  Body HTML: mapping, code refs, why.
</doc-note>
An annotation on any element: a small numbered badge on the target's corner; hovering the badge or the target
tints the target's outline and shows the body as a card (keyboard focus and tap work too; tap again or Esc closes).
Default look is clean. `shape` opts into a hand-drawn mark (sketchy ring, box or underline) for whiteboard-style pages.
Put the tag anywhere; it moves itself into the target.
Without `for`, it annotates its previous element sibling. Numbers follow document order.
The target gets position:relative when it is static. Several notes on one target stack their markers.
```

### dk-peek

```text
dk-peek — bite-sized inline deep-dive card (a story, experiment or mechanism) opened in place without leaving the page.
Dictionary form — define entries once in <script type="application/json" id="doc-peeks"> and reference by key:
  <doc-peek key="odysseus">Odysseus tied himself to the mast</doc-peek>
  <script type="application/json" id="doc-peeks">
    { "odysseus": { "kicker": "Classical story", "title": "Odysseus and the Sirens",
      "body": ["Paragraph one…", "Paragraph two…"], "point": "Key takeaway…", "source": "Homer, Odyssey XII" } }
  </script>
Inline form — put details directly on the tag (body inside <template> or data-body):
  <doc-peek title="…" kicker="…" point="…" source="…">trigger<template><p>…</p></template></doc-peek>
```

### dk-scrolly

```text
dk-scrolly — scrollytelling: a pinned visual that follows the text as it scrolls.
<doc-scrolly [side="right|left"] [offset="0.55"]>
  <div>…the visual: doc-map, doc-flow, doc-steps, doc-seq, an image, any element…</div>
  <section data-go="#tour:2" [data-highlight="#part"]>Text for this step (HTML).</section>
  <section>…</section>
</doc-scrolly>
Scrollytelling (Scrollama, MIT): the visual stays pinned while the text steps scroll past it. The first child
that is not a <section> is the visual. When a step reaches `offset` (0 = top of the viewport, 1 = bottom):
  data-go="selector:index"  drives a component on the page — calls its go(index) (doc-map, doc-flow, doc-steps)
                            or show(index) (doc-seq), so the reader scrolls instead of pressing play
  data-highlight="selector" adds .doc-hl to matching elements inside the visual while the step is active
and the element fires `scrolly:step` with detail {index, step} for a doc's own script.
Narrow screens pin the visual over the top half and scroll the step cards up underneath it; when the visual
is taller than that, the pinned area scrolls to the element marked [data-current] (doc-flow sets it on the
active node) or to the first .doc-hl, so the part being discussed stays on screen.
```

### dk-sidenote

```text
dk-sidenote — Tufte-style margin note on wide screens, collapsible inline note on narrow screens.
<p>Some prose<dk-sidenote>Side remark or citation that stays right next to the sentence.</dk-sidenote> continues.</p>
Automatically numbers itself in document order; click the superscript number on narrow screens to toggle.
```

### dk-state, dk-slider, dk-toggle, dk-select, dk-out

```text
dk-state, dk-slider, dk-toggle, dk-select, dk-out — zero-JS reactive explorable explanations.
<dk-state sleep="6" coffee="16" autoplay="true">
  <dk-slider bind="sleep" min="4" max="9" step="0.5" unit="h" label="Sleep / night"></dk-slider>
  <dk-toggle bind="autoplay" label="Autoplay on"></dk-toggle>
  <p>Status: <dk-out expr="sleep <= 6 ? 'Sleep debt' : 'Rested'" tone-expr="sleep <= 6 ? 'bad' : 'ok'"></dk-out></p>
</dk-state>
Safe recursive-descent expression evaluator (ZERO eval / new Function). Fires `dk:state` events so charts/SVGs can listen.
```

### dk-steps

```text
dk-steps — a step-by-step explanation (interactive stepper + player, or crisp vertical numbered guide with `static`).
<dk-steps [static] [autoplay] [interval="4"] [for="#diagram"] [caption="…"]>
  <section data-title="Submit the form" data-highlight="#form, .submit">…</section>
  <section data-title="Save the order">…</section>
</dk-steps>
Interactive mode (default): one section at a time with stepper, compact player, keyboard ← →, and `data-highlight` CSS
selector highlighting elements inside `for`. Static mode (`static`): Mintlify/Starlight-style vertical numbered step guide
with a connected hairline rail — ideal for quickstarts and installation flows. Print shows every step.
```

### dk-tabs

```text
dk-tabs — several views in one place, one tab each, with optional cross-group localStorage sync.
<dk-tabs [selected="0"] [sync="pkg"]> <section data-tab="Overview">…</section> <section data-tab="SQL">…</section> </dk-tabs>
Inactive panels are moved off-screen instead of display:none, because Mermaid and the wide table
measure their content while drawing and would lay out wrongly inside a hidden element.
Pass sync="key" to synchronize matching tab labels across multiple <dk-tabs sync="key"> groups (and persist via localStorage).
```

### dk-term, dk-glossary

```text
dk-term, doc-glossary — terms with a definition on hover, and a glossary of every term on the page.
<doc-term def="Sending the same request twice has the same effect as sending it once">idempotent</doc-term>
  → dotted term; the definition appears on hover or keyboard focus.
<doc-glossary></doc-glossary>
  → lists every doc-term on the page, first definition wins, sorted with the page language's collation (<html lang>).
```

### dk-timeline

```text
dk-timeline — a timeline of events, compact by default.
<doc-timeline [expanded] [horizontal]>
  <doc-event time="08:24" tone="ok|warn|bad|info" title="First entry" [open]>Details, HTML allowed.</doc-event>
</doc-timeline>
Compact (default): one line per event — dot, time, title — so the whole sequence reads at a glance; an event with
details gets a chevron and opens them in place on click (Enter/Space). `open` starts one event opened.
`expanded` shows every event's details at once, fading in as they scroll into view. `horizontal` lays the events
out sideways as cards (details always shown) and scrolls.
```

### dk-tour

```text
dk-tour — a guided tour: a button that walks the reader through elements of the page, spotlighting each one.
<doc-tour [label="Take the tour"]>
  <doc-stop for="#checkout-form" title="The form">Validated on blur.</doc-stop>
  <doc-stop for=".kpis" title="Numbers">Updated every 5 minutes.</doc-stop>
</doc-tour>
Each <doc-stop> points at any element by CSS selector — a mock screen, a table, a diagram, a card — and its body
(HTML) is the note shown next to it. Next/Previous/Close, keyboard arrows and Esc work. Driven by driver.js.
```

### dk-video

```text
dk-video — lightweight responsive video/YouTube/MP4 frame with clickable chapter timestamps.
<dk-video src="https://www.youtube.com/watch?v=…" [poster="thumb.jpg"] [title="Walkthrough"]>
  <dk-chapter at="0:15">Setup</dk-chapter>
  <dk-chapter at="1:40">Demo</dk-chapter>
</dk-video>
Click-to-load poster for YouTube embeds (zero third-party tracker scripts until clicked); native <video> for mp4/webm.
```

### dk-zoom

```text
dk-zoom — pan and zoom around a large diagram or image.
<dk-zoom [height="340"]> …large content: pre.mermaid, <svg>, <img>, a wide mock… </dk-zoom>
Drag to pan, Ctrl + wheel or the buttons to zoom, "Reset" to reset. Plain wheel still scrolls the page.
```

### dk-api

```text
dk-api — compact interactive HTTP endpoint contract card with Copy cURL/fetch and optional Try panel.
<dk-api [method="POST"] [path="/v1/orders"] [summary="Create order"] [auth="Bearer"] [try="https://api.example.com"]>
  <script type="text/plain">
    POST /v1/orders  "Create order"  auth=Bearer  try="https://api.example.com"
    header Idempotency-Key  string!  Unique retry key
    body   items[]          object!  Cart items
      .sku                  string!  Product SKU
      .qty                  int=1    Quantity
    res 201 { "id": "ord_981", "status": "PAID" }
    res 409 { "error": "idempotency_conflict" }
  </script>
</dk-api>
In Markdown: ```api fence. Supports header/path/query/cookie/body params, string!/int=1 types, nested .field rows,
status response tabs, 1-click Copy cURL/fetch() switcher, and optional native fetch() Try panel. Reuses hljs.
```

### dk-cast

```text
dk-cast — a terminal session that replays: commands type themselves, output appears, the text stays copyable.
<doc-cast [cols="80"] [rows="12"] [speed="1"] [autoplay] [loop] [title="…"]>
  <script type="text/plain">
    $ kubectl get pods
    NAME                     READY   STATUS
    api-7d9f8b6c5d-x2k4p     1/1     Running
    $ kubectl logs api-7d9f8b6c5d-x2k4p | tail -1
    Started in 2.1 s
  </script>
</doc-cast>
Write a plain transcript: a line starting with "$ " is a command (typed out), every other line is its output.
A real asciinema recording (asciicast v2: a JSON header line, then [time, "o", "text"] lines) plays as recorded.
Played by asciinema-player; the recording is inline, so it works from file://. In Markdown: ```terminal or ```cast.
```

### dk-chart

```text
dk-chart — interactive chart from CSV + type or any Apache ECharts option; updates live on theme changes.
<dk-chart type="bar|hbar|line|area|scatter|pie|donut" [stack] [title="…"] [height="250"] [exportable]>
  <script type="text/csv">Hour,Orders,Failed\n08,40,1\n09,96,2</script>
</dk-chart>
Also accepts full ECharts JSON options (or <script type="text/x-echarts">). Supports live re-render on dk:theme
and reactive updates via el.setData(rows) / el.setOption(opt).
```

### dk-code

```text
dk-code — highlighted code with file name, line numbers, marked/diff/focus lines and a copy button.
<dk-code lang="java" [file="OrderService.java"] [start="42"] [mark="45,47-48"]>
  <script type="text/plain">…code…</script>
</dk-code>
Supports Shiki-style inline line markers: // [!code ++], // [!code --], // [!code focus], // [!code highlight]
(also # / -- / block or HTML comments). Uses DK.t('copy') for i18n, swaps syntax theme automatically on dk:theme.
```

### dk-command

```text
dk-command — synced multi-package-manager / multi-CLI command bar with 1-click Copy and localStorage sync.
Package manager form (auto-generates npm | pnpm | yarn | bun, synced via localStorage['dk:pm'] + dk:pm event):
  <dk-command pkg="@tannc26/docs-kit" mode="npx|add|dev|run">init demo.html</dk-command>
Custom rows form (or Markdown ```cmd fence):
  <dk-command>
    <script type="text/plain">
      npm  | npx @tannc26/docs-kit init
      brew | brew install docs-kit
    </script>
  </dk-command>
Supports ArrowLeft/ArrowRight/Home/End keyboard navigation and zero external dependencies.
```

### dk-cron

```text
dk-cron — a cron expression followed by what it means in plain English.
<doc-cron>30 9 * * 1-5</doc-cron>        → 30 9 * * 1-5  "At 09:30, Monday through Friday"
<doc-cron tz="UTC">50 * * * *</doc-cron>  → adds the time zone after the sentence
Five, six (with seconds) or seven fields, ranges, lists and step values; 24-hour clock. Translated by cronstrue.
In Markdown: a ```cron fence with one expression per line. A malformed expression shows its error in place.
```

### dk-diff

```text
dk-diff — side-by-side or unified before/after diff; switches theme live without reloading.
<dk-diff file="application.yaml" [mode="line"] [context="3"] [start="120"]>
  <script type="text/plain" data-before>…old…</script>   (or <template data-before> inside Markdown)
  <script type="text/plain" data-after>…new…</script>
</dk-diff>
```

### dk-icon

```text
dk-icon — lightweight SVG icon from the built-in pack, with automatic fallback to full Lucide.
<dk-icon name="database" [size="1.2em"] [tone="accent|ok|warn|bad|muted"]></dk-icon>
Common icons (~170) render from the tiny icons-pack (~29 KB) or custom DK.registerIcon() entries; any other
Lucide icon name transparently falls back to vendor/lucide.
```

### dk-json

```text
dk-json — a collapsible JSON tree with expand, collapse and copy.
<doc-json [open="1"]>{ "orderId": "A-1024", "items": 2 }</doc-json>
<doc-json src="payload" open="2"></doc-json> + <script type="application/json" id="payload">…</script>
Collapsible tree; `open` = how many levels start expanded (default 1). Use src for large payloads
or anything containing "<". Toolbar: expand all, collapse all, copy.
```

### dk-kpi

```text
dk-kpi — headless-safe metric strip with inline SVG sparklines and semantic delta pills.
<dk-kpi [cols="3"] [compact]>
  <script type="text/plain">
    p95 checkout | 42 ms   | -98% ok   | 48,310,2840,1920,95,42
    Error rate   | 0.1%    | -6.1pp ok | 0.1,0.4,6.2,3.8,0.2,0.1
    Lost orders  | 0       | 0%        | 0,0,0,0,0,0
  </script>
</dk-kpi>
In Markdown: ```kpi fence. Zero external dependencies: renders smooth inline SVG sparklines
with subtle area fill, tabular-nums values, and ok/warn/bad/info delta pills.
```

### dk-map

```text
dk-map — a real interactive map from GeoJSON, with an optional camera tour.
<doc-map [height="320"] [basemap="openfreemap|none"] [autoplay] [interval="4"]>
  <script type="application/json">[
    { "type": "Feature", "properties": { "id": "park", "label": "Park" }, "geometry": { "type": "Polygon", "coordinates": [[…]] } },
    { "type": "Feature", "properties": { "id": "box", "derive": "bbox", "of": "park", "style": "outline", "tone": "warn" } },
    { "type": "Feature", "properties": { "id": "gate", "label": "North gate", "marker": "pulse", "tone": "bad" }, "geometry": { "type": "Point", "coordinates": [lon, lat] } }
  ]</script>
  <doc-view title="The polygon" fit="park" [padding="40"] [offset="-80,-140"] [show="park,gate"]>What this view shows (HTML).</doc-view>
  <doc-view title="Fly in" fly="105.75,21.007,17.5[,pitch[,bearing]]">…</doc-view>
</doc-map>
A real interactive map (MapLibre GL) with an optional camera tour. Features are plain GeoJSON; properties:
  tone    accent | accent2 | ok | warn | bad | ink — colour from the page tokens (default accent2 for shapes, accent for points)
  marker  Point only: dot (default) | pulse (animated ring) | diamond | text (label chip, no dot)
  style   Polygon: fill (default) | outline (dashed, no fill); LineString: solid (default) | dashed
  label   text chip next to a point
  derive  bbox | centroid | bboxCenter — geometry computed with Turf from feature `of`, so the drawing matches the real math
Each <doc-view> is one step: fit (fitBounds a feature) or fly (flyTo), optional pixel offset, `show` limits which
feature ids are visible (default: all). Without <doc-view> the map fits every feature.
basemap="openfreemap" (default, free vector tiles, needs network; falls back to a plain background) or "none".
```

### dk-math

```text
dk-math — a LaTeX formula, inline or as a block.
<doc-math>\frac{a}{b}</doc-math> inline, or <doc-math display>…</doc-math> as a centred block. KaTeX syntax.
The page must start with <!doctype html> (KaTeX refuses quirks mode).
```

### dk-schema

```text
dk-schema — compact data model, database table, and type schema card with cross-table FK links.
<dk-schema name="group_ticket_session" [badge="Postgres"] [caption="…"]>
  <script type="text/plain">
    id          uuid        PK       Session primary key
    site_id     varchar(32) IDX,REQ  FK -> sites.id
    scans       int         =0       QR scan count
    passes      int         =0       Physical sensor count
    mismatch    int         GEN      passes - scans
  </script>
</dk-schema>
In Markdown: ```schema name="group_ticket_session" badge="Postgres" fence.
Supports PK/FK/IDX/UQ/REQ/OPT/GEN/DEPRECATED pills, =default values, nested .field rows,
and hover/click highlighting for -> other_table.col links across sibling <dk-schema> cards.
```

### dk-table

```text
dk-table — a sortable table from CSV, TSV or JSON, wide ones with filter and pinned columns.
<doc-table [wide] [freeze="1"] [sort="off"] [html] [caption="…"]>
  <script type="text/csv">
    Order,Status,Total
    A-1024,PAID,480000
    A-1023,PENDING,150000
  </script>
</doc-table>
A table from data instead of <tr>/<td> markup. The data is CSV (default), <script type="text/tab-separated-values">,
or <script type="application/json"> (an array of objects, or an array of arrays with the header row first);
src="id" reads it from a <script> elsewhere on the page. Columns whose values are all numbers are right-aligned
and sort as numbers. Headers sort on click (sort="off" disables it). More than 5 columns, or `wide`, gives the
wide-table box: row filter, column scrolling, `freeze` pinned leading columns. Cells are text; `html` lets them
carry markup (only for your own data). In Markdown, a ```table or ```csv fence becomes this element.
```

### dk-tree

```text
dk-tree — compact collapsible file and repository tree with diff markers and inline comments.
<dk-tree [title="docs-kit/"] [target="#tabs"] [collapsed]>
  <script type="text/plain">
    core.js            # Headless runtime *
    tools/data/
      + api.js         # Added endpoint card
      - legacy.js      # Removed
    !vendor/           # Offline libs (collapsed)
  </script>
</dk-tree>
In Markdown: ```tree title="docs-kit/" fence. Uses native <details> for folders (! starts collapsed),
+/-/* diff and focus badges, right-aligned # notes, and optional target="#tabs" click-to-switch sync.
```

### dk-vega

```text
dk-vega — a Vega-Lite chart that aggregates, bins or facets raw rows; updates live on theme change.
<dk-vega [height="280"]>
  <script type="application/json">{ "mark": "bar", "encoding": { … } }</script>
  <script type="text/csv">…</script>
</dk-vega>
```
