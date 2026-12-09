# VizBox v0.1.0 tool reference

Generated from `tools/*/*.js` headers.

### vz-diagram

```text
vz-diagram — 7 editorial conceptual diagrams (cycle, iceberg, quadrant, pyramid, funnel, venn, scale).
<vz-diagram type="cycle|iceberg|quadrant|pyramid|funnel|venn|scale" [style="clean|sketch"] [title="…"] [exportable]>
  <script type="text/plain">…compact lines…</script>
</vz-diagram>
In Markdown: ```diagram cycle sketch title="Feedback loop"
Extensible via VZ.registerDiagram(type, fn). Outputs crisp standalone SVG, adapts live to themes.
```

### vz-excalidraw

```text
vz-excalidraw — renders standard .excalidraw JSON (or exported SVG) with Rough.js, theme adaptation & Panzoom zoom.
<vz-excalidraw [caption="…"] [padding="24"]>
  <script type="application/json">{ "type": "excalidraw", "elements": [ … ] }</script>
</vz-excalidraw>
In Markdown: ```excalidraw. Supports rectangle, ellipse, diamond, line, arrow, freedraw, text and frame elements.
Dark-mode automatically adapts black strokes and light fills so drawings stay readable in Light, Sepia and Dark.
```

### vz-figure

```text
vz-figure — image or SVG with numbered pins, unified Panzoom Lightbox zoom, dark-mode handling and Alt+click coordinates.
<vz-figure src="screen.png" caption="Checkout screen" [dark="dim|paper|invert"] [alt="…"]>
  <vz-pin x="32%" y="40%" title="Pay button">A note, HTML allowed.</vz-pin>
</vz-figure>
```

### vz-illust

```text
vz-illust — Studio-grade vector illustration library (58 offline CC0/MIT SVGs + 2,200+ on-demand CDN scenes across 8 permissive open-source packs + custom SVG URLs).
Attrs: name="doodle:coffee | human:standing-5 | spot:pipeline | flowbite:woman-working-servers | gitlab:empty-state/empty-ai-catalog-md | peep:standing-1 | vjy:coding | carbon:kubernetes"
       src="https://example.com/custom.svg" (render ANY custom SVG URL with sanitization, dark-mode adaptation, lightbox & SVG/2x PNG export)
       tone="accent|info|ok|warn|bad|idea|muted" height="210" align="center|left|right"
       caption="..." frame="card|none" (default frameless) adapt="auto|ink|none" flip exportable="true|false"
Packs (326 curated cataloged + 2,200+ reachable on-demand, all CC0-1.0 / MIT / Apache-2.0):
  - doodle:*   32 Open Doodles editorial ink-and-accent scenes (16 offline + 16 CDN, CC0-1.0)
  - human:*    32 Humaaans flat editorial human figures (16 offline + 16 CDN, CC0-1.0)
  - spot:*     26 offline GitLab Pajamas technical spot illustrations (MIT)
  - flowbite:* 54 on-demand Flowbite 3D product scenes via jsDelivr (MIT, auto Light/Dark)
  - gitlab:*   50 curated (253 total) on-demand GitLab Pajamas SVGs via jsDelivr (MIT, CSS-var native)
  - peep:*     36 curated (153 total) on-demand Open Peeps characters via jsDelivr (CC0-1.0, dark-mode native)
  - vjy:*      48 curated (130 total) on-demand illlustrations.co colorful scenes via jsDelivr (MIT)
  - carbon:*   48 curated (1,584 total) on-demand IBM Carbon enterprise pictograms via jsDelivr (Apache-2.0, tone-aware)
API: VZ.listIllusts(), VZ.listIllustPacks(), VZ.registerIllust(name, { vb, svg, pack, label }),
     VZ.registerIllustPack(prefix, { label, license, resolveUrl, items, transform, themeAware }).
```

### vz-iso

```text
vz-iso — Pure-SVG tactile 2.5D isometric architecture & interactive multi-step explainer engine.
<vz-iso [title="Capacity Scaling"] [caption="…"] [exportable] [no-tools]>
  <script type="text/plain">
    kpi "DAILY USERS" "12M" accent
    note "THE BRIEF" : 12M daily users | Peak 5x traffic | Zero downtime
    group vpc "Cloud VPC" 1,0..4,2 tone=accent [color="#2563eb"]
    node users [crowd]   "Shoppers"   at 0,1 tone=muted
    node gw    [gateway] "API Gate"   at 2,1 tone=accent load=45%
    node gpu   [custom]  "H100 Pod"   at 3,0 shape=tall icon="cpu" color="#7c3aed" load=78% badge="hot!"
    node pay   [card]    "Payments"   at 3,2 tone=idea sub="Stripe"
    node db    [db]      "Postgres"   at 4,1 tone=ok
    users -> gw  : "HTTPS" (request)
    gw    -> gpu : "Infer" (request)
    gpu   -> db  : "Write TX" (write)
    db    -> gpu : "200 OK" (response)
  </script>
</vz-iso>
Built-in kinds: crowd|users, cluster|k8s (count=N), db, laptop|client, phone|mobile, gateway|lb, server, service|api,
cart|orders, card|payments, cache|redis, queue|kafka, cdn|dns, shield|auth, llm|ai, bucket|storage.
Custom node attrs:
  - icon="…"   : Lucide name ("cpu", "rocket", auto-loads iconsPack/lucide), inline SVG ("svg:<path .../>"),
                 DOM ref ("#my-icon-id"), emoji ("emoji:🚀" or "🚀"), image URL ("https://…", "data:image/…"),
                 or custom name registered via VZ.registerIsoIcon(name, svgInnerOrFn).
  - shape=…    : cube | slab | cylinder | stack | tall | wide | pill.
  - color="#…" : custom hex override (auto-generates harmonious 2-tone Light & Dark jewel gradients; works on group too).
  - tone=accent|info|ok|warn|bad|idea|muted, load=80%, badge="…", sub="…", count=6.
JS Extension APIs:
  - VZ.registerIsoIcon(name, svgInnerOrFn)
  - VZ.registerIsoKind(name, (g, ctx) => …)  // ctx: { proj, node, tone, palette, el, cx, cy, drawBlock, drawCylinder, drawIcon }
Edge flags: request|response|write|failed|handshake, tone, dashed (also --> dashed, <-> bidirectional).
Multi-step walkthrough: add 1+ blocks starting with `step "Title" [badge=PROBLEM|TECHNIQUE|SOLUTION]`,
plus `explain "…"`, `tip "…"`, `change +|-|~ …`, `kpi "LABEL" "VALUE" [tone]`, `note "TITLE" : Line 1 | Line 2`.
In Markdown: ```iso [title="…"]. Zero dependencies, animated packets, 6 themes, crisp SVG & 2x PNG export.
```

### vz-mindmap

```text
vz-mindmap — zero-dependency interactive vector mindmap from plain indented Markdown bullets.
<vz-mindmap [layout="both|right"] [title="…"] [exportable]>
  <script type="text/plain">
    VizBox Core
      - Headless Runtime (accent)
        - @layer vz.*
        - Zero CSS lock-in
      - On-Demand Tools (ok)
        - 3D & Illustrations
        - Flows & Schemas
  </script>
</vz-mindmap>
In Markdown: ```mindmap [right|both] [exportable] fence.
Supports semantic branch tones (accent|ok|warn|bad|info|idea), click-to-collapse subtrees,
live 6-theme adaptation, lightbox zoom, and standalone SVG / 2x PNG export.
```

### vz-motion

```text
vz-motion — 60fps living hand-drawn IK animated explainer stage on Retina Canvas.
Core 2-bone IK rig, Hermite zero-slip foot cycle, walk integration, figure/robot/prop drawing helpers adapted from
nilbuild/stick-scene by Kamran Ahmed (MIT License, Copyright (c) 2026 Kamran Ahmed), extended with
VizBox 6-theme live token adaptation, 6 engineering presets, compact declarative choreography DSL & VZ.registerMotion().
Presets: <vz-motion preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" play="view|click|hover|loop|idle" height="230"></vz-motion>
Declarative DSL:
  <vz-motion play="view" height="240" caption="Cache hit">
    <script type="text/plain">
      dur: 6
      width: 460
      actor dev at -150 label="Dev" tone=accent
      prop shelf kind=shelf at -40 label="Cache" tone=ok
      prop db kind=db at 150 label="Postgres" tone=info
      0.0..1.4 : dev walk -> db : "MISS 48ms" (bad)
      1.4..2.2 : dev grab "row #7" (warn)
      2.2..3.6 : dev walk -> shelf
      3.6..4.3 : dev place "cached" (ok)
      4.3..5.6 : dev celebrate "2ms HIT!" (ok)
    </script>
  </vz-motion>
In Markdown: ```motion [preset] [play=view|loop|click|hover|idle] [height=230].
Extensible via VZ.registerMotion(name, { dur, width, label, draw(g, S, R) }).
```

### vz-scene

```text
vz-scene — declarative editorial character illustrations, comic storyboards & spatial scenes.
HTML form:
  <vz-scene style="clean|sketch|minimal" layout="strip|stage" [cols="3"] [backdrop="none|dots|grid|paper"] [exportable]>
    <vz-panel title="1 · Arriving home">
      <vz-actor id="u" body="editorial|flat|bean|stick" hair="short|bob|part|wave|bun|cap|none" glasses pose="tired" prop="phone" at="25,70" say="Just 5 minutes…">You</vz-actor>
      <vz-prop id="door" kind="door" at="76,66">Charger shelf</vz-prop>
      <vz-link from="u" to="door" curve="up">Plug in here</vz-link>
    </vz-panel>
  </vz-scene>
Markdown fence (```scene clean strip cols=3):
  [1 · Arriving home]
    actor u body=editorial hair=short glasses pose=tired prop=phone @25,70 say="Just 5 minutes…" label="You"
    prop door kind=door @76,66 label="Charger shelf"
    u -> door : "Plug in here" (up)
Auto-measures Latin/Unicode speech bubbles (zero text clipping), adapts to all 6 themes, exports standalone SVG.
```

### vz-3d

```text
vz-3d — on-demand declarative 3D scenes (layers, surface, globe, model) powered by Three.js ESM + instant vector fallback.
<vz-3d type="layers|surface|globe|model" [height="360"] [title="…"] [rotate] [src="model.glb"]>
  <script type="text/plain">
    layer Edge (info)    : Web Client, CDN
    layer API  (accent)  : Gateway, Auth, Order Service
    layer Data (ok)      : Postgres, Redis, Object Store
    link Web Client -> Gateway
    link Order Service -> Postgres
  </script>
</vz-3d>
In Markdown: ```3d layers|surface|globe|model fence.
Zero bytes bundled into vendor/ — dynamically imports Three.js ESM from jsDelivr only when scrolled into view,
renders an interactive rotatable 3D vector projection immediately (works offline over file:// & in PDF print),
auto-pauses off-screen to save GPU, adapts live across all 6 themes, and exports 2x PNG snapshots.
```

### stamps

```text
vz-stamps — Editorial modern vector characters (editorial / flat / bean / stick) + architectural props + FX badges.
Used by <vz-scene> and extensible via VZ.registerStamp(name, fn).
Features proportioned editorial anatomy (tailored sleeves, trousers, shoes, 6 hairstyles, optional glasses)
and crisp Swiss vector props that adapt automatically across all 6 VizBox themes.
```

### vz-svg

```text
vz-svg — upgrades any raw <svg> with optional hand-drawn Rough.js style,
dark-mode adaptation, Panzoom lightbox zoom, and standalone SVG export.
<vz-svg [sketch] [roughness="1.2"] [fill-style="hachure|solid|zigzag|dots"] [dark="adaptive|dim|paper|invert|none"] [caption="…"]>
  <svg viewBox="0 0 400 200">…any SVG…</svg>
</vz-svg>
Fixes rounded corners (rx/ry) in Rough.js, preserves id/class/data-* attributes, uses vendored Patrick Hand font
in sketch mode, and re-renders cleanly on live theme switches without reloading.
```

### vz-arrow

```text
vz-arrow — curved, elbow or straight arrow between any two elements; supports container scoping and printing.
<vz-arrow from="#a" to="#b" [label="Kafka"] [tone="ok|warn|bad|info|accent"] [route="curve|elbow|straight"]
  [from-side="auto|top|right|bottom|left"] [to-side="auto|top|right|bottom|left"] [scope="#box"] [dashed] [flow]></vz-arrow>
Draws inside the closest [data-arrow-scope] (or `scope` container) so arrows stay aligned inside scrollable panels,
drawers and modals; falls back to document overlay when connecting across containers. Visible in print!
```

### vz-flow

```text
vz-flow — static-first & interactive system/process flow with zones (swimlanes), smart routing, real arrowheads & icons.
HTML form:
  <vz-flow [interactive] [cols="4"] [route="curve|ortho"] [style="clean|sketch"] [caption="…"]>
    <vz-zone title="Edge Site" tone="info">
      <vz-node key="web" title="Web App" icon="globe" tone="info">Browser client</vz-node>
    </vz-zone>
    <vz-node key="api" title="Order API" icon="server" tone="accent">Validates & saves</vz-node>
    <vz-hop from="web" to="api" label="POST /orders" tone="accent">Payload & auth header.</vz-hop>
    <vz-hop from="api" to="web" label="Cancel" tone="bad" dashed back>Compensation loop.</vz-hop>
  </vz-flow>
Markdown fence (```flow static ortho):
  zone edge "Edge Site" tone=info
    web [user] "Web App" : Browser client
  api [service] "Order API" : Validates & saves
  web -> api : "1. POST /orders"
  api -> web : "Cancel" (bad, dashed, back)
Static mode shows every directed arrow + numbered badge pill immediately and lets readers toggle step-by-step walkthrough.
```

### vz-fsm

```text
vz-fsm — interactive clickable Finite State Machine visualizer (XState / Stately Viz style).
<vz-fsm title="Checkout Payment Lifecycle" [exportable]>
  <script type="text/plain">
    state Idle (initial)
    state Authorizing (info)
    state Paid (ok, final)
    state Failed (bad)
    Idle -> Authorizing : SUBMIT
    Authorizing -> Paid : CAPTURE (ok)
    Authorizing -> Failed : DECLINE (bad)
    Failed -> Authorizing : RETRY (warn)
  </script>
</vz-fsm>
Click event buttons in the top bar (or states directly) to fire live state transitions & inspect the trace history.
In Markdown: ```fsm [title="…"]. Zero dependencies, crisp SVG export, live 6-theme adaptation.
```

### vz-git

```text
vz-git — pure-SVG Git branch, commit, merge & release tag graph.
<vz-git [title="Release Flow"] [exportable]>
  <script type="text/plain">
    branch main
    commit "init repo" tag="v0.1.0"
    branch feat/outbox
    commit "add outbox table"
    commit "relay worker"
    checkout main
    commit "hotfix timeout"
    merge feat/outbox "merge outbox" tag="v0.2.0"
  </script>
</vz-git>
In Markdown: ```git [title="…"]. Zero dependencies, crisp standalone SVG & 2x PNG export.
```

### vz-graph

```text
vz-graph — auto-laid-out architecture & dependency graph with compound clusters (Cytoscape + dagre).
<vz-graph height="340" [direction="LR|TB"]>
  <script type="application/json">{
    "groups": [{ "id": "edge", "label": "Edge Site" }],
    "nodes": [{ "id": "api", "label": "API", "group": "service", "parent": "edge", "note": "…" }],
    "edges": [{ "from": "api", "to": "db", "label": "SQL", "dashed": true }]
  }</script>
</vz-graph>
Supports compound clusters (`groups` + node `parent`), live theme updates, click-to-inspect notes.
```

### vz-seq

```text
vz-seq — Mermaid sequence diagram that plays message by message; updates live on theme change.
<vz-seq [autoplay] [interval="2.5"] [caption="…"] [sketch]>
  participant API as order-service
  Web->>API: POST /orders
</vz-seq>
```

### vz-device

```text
vz-device — Apple/Linear-grade precision CSS device frames (phone, tablet, laptop, browser).
<vz-device model="phone|tablet|laptop|browser" [url="app.example.com"] [width="270"] [caption="…"]>
  …screen content (any HTML, .mm-* mobile UI, or .mock-web)…
</vz-device>
Also accepts type="…" and model aliases (iphone-14-pro, ipad-pro, macbook-pro). Zero external CSS weight.
```

### vz-mock

```text
vz-mock — expressive Web & Mobile UI mockup frame with zero-JS State Switcher (Filled / Empty / Error / AS-IS / TO-BE).
<vz-mock [url="app.example.com/orders"] [style="clean|wireframe"] [caption="…"]>
  <section data-state="Filled">…any .mw-* or HTML UI…</section>
  <section data-state="Empty"><div class="mw-empty">No orders yet.</div></section>
</vz-mock>
Without <section data-state>, wraps its inner HTML directly in the clean mockup chrome.
```

### vz-preview

```text
vz-preview — isolated HTML/CSS/JS live web sandbox inside an iframe with responsive viewport toggles & code view.
<vz-preview [title="Interactive card"] [height="320"] [editable]>
  <template>
    <style>.box{padding:1rem;border-radius:12px;background:var(--vz-accent-soft)}</style>
    <div class="box">Any HTML, CSS or JS runs here with ZERO style conflict!</div>
  </template>
</vz-preview>
In Markdown: ```preview editable title="Live demo". Auto-syncs host theme tokens into the sandbox.
```

### vz-algo

```text
vz-algo — step-by-step data structure & algorithm visualizer (array, stack, queue, list, tree).
<vz-algo title="Binary Search (target = 23)">
  <script type="text/plain">
    type: array
    step "Check midpoint"    : [2, 5, 8, 12, 16, 23, 38] | hi=3 | ptr=L:0,M:3,R:6 | note="12 < 23 -> discard left half"
    step "Narrow to right"   : [2, 5, 8, 12, 16, 23, 38] | dim=0,1,2,3 | hi=5 | ptr=L:4,M:5,R:6 | note="Compare index 5 (23)"
    step "Match found!"      : [2, 5, 8, 12, 16, 23, 38] | dim=0,1,2,3 | ok=5 | ptr=M:5 | note="Found 23 in 2 comparisons"
  </script>
</vz-algo>
In Markdown: ```algo [title="…"]. Zero dependencies, interactive Prev/Play/Next player, adapts to all 6 themes.
```

### vz-board

```text
vz-board — zero-dependency responsive Kanban, sprint, brainstorm & matrix column board.
<vz-board [cols="3"] [compact]>
  <script type="text/plain">
    col Backlog (muted)
      - Offline SQLite WASM | idea | Plugin pack
      - PDF slide export    | info | v0.2
    col In Progress (accent)
      - Declarative 3D      | accent | Three.js on-demand
    col Shipped (ok)
      - Headless core.js    | ok | 0% CSS lock-in
  </script>
</vz-board>
In Markdown: ```board [compact] fence.
Each column starts with `col Title (tone)` and each card is `- Title | tone | tag | optional note`.
```

### vz-callout

```text
vz-callout — headless admonition / callout box with semantic tone, crisp icon, and optional collapsible <details>.
<vz-callout tone="note|tip|info|warn|danger|ok" [title="…"] [collapsible] [open]>
  Body HTML or Markdown-rendered content.
</vz-callout>
In Markdown: ```callout warn title="Careful" (or GFM alerts > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]).
Optional DSL inside <script type="text/plain"> supports tone:, title:, collapsible:, open:, or [!TIP] Title header lines.
Works 100% standalone in headless core.js mode with zero external dependencies.
```

### vz-cards, vz-card

```text
vz-cards — responsive headless feature, quickstart, and navigation card grid (<vz-cards> + <vz-card>).
HTML form:
  <vz-cards cols="3">
    <vz-card icon="zap" title="Headless Core" badge="15 KB" href="#start">Drop one script tag into any HTML page.</vz-card>
  </vz-cards>
Compact DSL form (or Markdown ```cards cols=3 fence):
  icon | Title | Description | href | badge
  zap | Headless Core | Drop one script tag into any HTML page. | #start | 15 KB
Responsive grid with minmax(min(220px, 100%), 1fr) guarantees zero mobile horizontal overflow.
```

### vz-compare

```text
vz-compare — two things side by side, or one over the other with a drag slider.
<vz-compare labels="Before|After" [mode="slider"] [start="50"]> <div>…A…</div> <div>…B…</div> </vz-compare>
side (default): two labelled columns, stacked on narrow screens — code, config, text, tables.
slider: B lies over A; drag the handle (or ← → when focused) to reveal — two same-size screens or images.
```

### vz-copy-md

```text
vz-copy-md — one-click "Copy as Markdown" button and VZ.toMarkdown(root) LLM serializer.
<vz-copy-md [label="Copy as Markdown"] [target="#selector"] [compact]></vz-copy-md>
Uses window.__VZ_RAW_MD when present for whole-page copy, or cleanly serializes headings, paragraphs,
lists, tables, code blocks, callouts, cards, command bars, and raw DSLs from <vz-flow>, <vz-scene>, <vz-diagram>,
<vz-api>, <vz-tree>, <vz-schema>, <vz-kpi>, <vz-code>, <vz-diff>, and Mermaid while stripping SVGs and UI chrome.
```

### vz-drawer

```text
vz-drawer — details for any element in a side panel, opened by clicking the element.
<vz-drawer for="#target" title="…" [side="right|left"] [width="560px"] [id="…"]>
  Body HTML: anything — vz-flow, pre.mermaid, vz-figure, a mock, notes, a table.
</vz-drawer>
The target (without `for`: the previous element sibling) gets a small open button in its corner, an outline on
hover, and opens the drawer on click; links, buttons and inputs inside the target keep working (in a sortable
table header, where a click sorts, only the corner button opens it). The panel is a
modal <dialog>: Esc, the close button or a click outside closes it, and focus stays inside while it is open.
One drawer is open at a time. The content loads when the drawer first opens, so Mermaid, charts and maps inside
draw at their real size. `#<id>` in the URL opens the drawer with that id (default: drawer-<title slug>), so a
link can point straight at it. Narrow screens get a bottom sheet; print shows the content where the tag stands.
Drag the panel's inner edge (or press ← → on it) to resize — the width is remembered for the page — and the
header button or a double-click on the edge maximizes it. Headings inside a drawer stay out of the contents sidebar.
Events on the element: vz-drawer:open, vz-drawer:close. Methods: open(), close(), maximize(on); property isOpen.
```

### vz-mark

```text
vz-mark — hand-drawn highlight, underline, circle or box on a phrase (Rough Notation); updates on theme change.
<vz-mark [type="highlight|underline|circle|box|bracket|strike-through|crossed-off"] [tone="mark|accent|accent2|ok|warn|bad"]>
  words to annotate
</vz-mark>
```

### vz-note

```text
vz-note — a numbered annotation badge on any element, with its note on hover or tap.
<vz-note for="#target" [title="…"] [tone="info|new|warn|bad"] [shape="ring|box|line"] [at="tr|tl|br|bl"]>
  Body HTML: mapping, code refs, why.
</vz-note>
An annotation on any element: a small numbered badge on the target's corner; hovering the badge or the target
tints the target's outline and shows the body as a card (keyboard focus and tap work too; tap again or Esc closes).
Default look is clean. `shape` opts into a hand-drawn mark (sketchy ring, box or underline) for whiteboard-style pages.
Put the tag anywhere; it moves itself into the target.
Without `for`, it annotates its previous element sibling. Numbers follow document order.
The target gets position:relative when it is static. Several notes on one target stack their markers.
```

### vz-peek

```text
vz-peek — bite-sized inline deep-dive card (a story, experiment or mechanism) opened in place without leaving the page.
Dictionary form — define entries once in <script type="application/json" id="vz-peeks"> and reference by key:
  <vz-peek key="odysseus">Odysseus tied himself to the mast</vz-peek>
  <script type="application/json" id="vz-peeks">
    { "odysseus": { "kicker": "Classical story", "title": "Odysseus and the Sirens",
      "body": ["Paragraph one…", "Paragraph two…"], "point": "Key takeaway…", "source": "Homer, Odyssey XII" } }
  </script>
Inline form — put details directly on the tag (body inside <template> or data-body):
  <vz-peek title="…" kicker="…" point="…" source="…">trigger<template><p>…</p></template></vz-peek>
```

### vz-roadmap

```text
vz-roadmap — interactive learning / architecture roadmap & skill tree (roadmap.sh style).
<vz-roadmap title="Backend Engineer Path" [storage="backend-path"] [exportable]>
  <script type="text/plain">
    - Foundations (accent)
      - HTTP & DNS [done] | Request lifecycle, TLS
      - Linux & Networking [done] | Sockets, TCP/IP
    - Data & Storage (ok)
      - Postgres Indexing [learning] | B-Tree, partial indexes
      - Redis Caching | TTL, eviction, stampede
    - Distributed Systems (info)
      - Transactional Outbox | Reliable async events
      - Observability | Traces, p95 metrics, SLOs
  </script>
</vz-roadmap>
In Markdown: ```roadmap [title="…"]. Click any node to cycle todo -> learning -> done (persisted in localStorage).
```

### vz-scrolly

```text
vz-scrolly — scrollytelling: a pinned visual that follows the text as it scrolls.
<vz-scrolly [side="right|left"] [offset="0.55"]>
  <div>…the visual: vz-map, vz-flow, vz-steps, vz-seq, an image, any element…</div>
  <section data-go="#tour:2" [data-highlight="#part"]>Text for this step (HTML).</section>
  <section>…</section>
</vz-scrolly>
Scrollytelling (Scrollama, MIT): the visual stays pinned while the text steps scroll past it. The first child
that is not a <section> is the visual. When a step reaches `offset` (0 = top of the viewport, 1 = bottom):
  data-go="selector:index"  drives a component on the page — calls its go(index) (vz-map, vz-flow, vz-steps)
                            or show(index) (vz-seq), so the reader scrolls instead of pressing play
  data-highlight="selector" adds .vz-hl to matching elements inside the visual while the step is active
and the element fires `scrolly:step` with detail {index, step} for a doc's own script.
Narrow screens pin the visual over the top half and scroll the step cards up underneath it; when the visual
is taller than that, the pinned area scrolls to the element marked [data-current] (vz-flow sets it on the
active node) or to the first .vz-hl, so the part being discussed stays on screen.
```

### vz-sidenote

```text
vz-sidenote — Tufte-style margin note on wide screens, collapsible inline note on narrow screens.
<p>Some prose<vz-sidenote>Side remark or citation that stays right next to the sentence.</vz-sidenote> continues.</p>
Automatically numbers itself in document order; click the superscript number on narrow screens to toggle.
```

### vz-state, vz-slider, vz-toggle, vz-select, vz-out

```text
vz-state, vz-slider, vz-toggle, vz-select, vz-out — zero-JS reactive explorable explanations.
<vz-state sleep="6" coffee="16" autoplay="true">
  <vz-slider bind="sleep" min="4" max="9" step="0.5" unit="h" label="Sleep / night"></vz-slider>
  <vz-toggle bind="autoplay" label="Autoplay on"></vz-toggle>
  <p>Status: <vz-out expr="sleep <= 6 ? 'Sleep debt' : 'Rested'" tone-expr="sleep <= 6 ? 'bad' : 'ok'"></vz-out></p>
</vz-state>
Safe recursive-descent expression evaluator (ZERO eval / new Function). Fires `vz:state` events so charts/SVGs can listen.
```

### vz-steps

```text
vz-steps — a step-by-step explanation (interactive stepper + player, or crisp vertical numbered guide with `static`).
<vz-steps [static] [autoplay] [interval="4"] [for="#diagram"] [caption="…"]>
  <section data-title="Submit the form" data-highlight="#form, .submit">…</section>
  <section data-title="Save the order">…</section>
</vz-steps>
Interactive mode (default): one section at a time with stepper, compact player, keyboard ← →, and `data-highlight` CSS
selector highlighting elements inside `for`. Static mode (`static`): Mintlify/Starlight-style vertical numbered step guide
with a connected hairline rail — ideal for quickstarts and installation flows. Print shows every step.
```

### vz-tabs

```text
vz-tabs — several views in one place, one tab each, with optional cross-group localStorage sync.
<vz-tabs [selected="0"] [sync="pkg"]> <section data-tab="Overview">…</section> <section data-tab="SQL">…</section> </vz-tabs>
Inactive panels are moved off-screen instead of display:none, because Mermaid and the wide table
measure their content while drawing and would lay out wrongly inside a hidden element.
Pass sync="key" to synchronize matching tab labels across multiple <vz-tabs sync="key"> groups (and persist via localStorage).
```

### vz-term, vz-glossary

```text
vz-term, vz-glossary — terms with a definition on hover, and a glossary of every term on the page.
<vz-term def="Sending the same request twice has the same effect as sending it once">idempotent</vz-term>
  → dotted term; the definition appears on hover or keyboard focus.
<vz-glossary></vz-glossary>
  → lists every vz-term on the page, first definition wins, sorted with the page language's collation (<html lang>).
```

### vz-timeline

```text
vz-timeline — a timeline of events, compact by default.
<vz-timeline [expanded] [horizontal]>
  <vz-event time="08:24" tone="ok|warn|bad|info" title="First entry" [open]>Details, HTML allowed.</vz-event>
</vz-timeline>
Compact (default): one line per event — dot, time, title — so the whole sequence reads at a glance; an event with
details gets a chevron and opens them in place on click (Enter/Space). `open` starts one event opened.
`expanded` shows every event's details at once, fading in as they scroll into view. `horizontal` lays the events
out sideways as cards (details always shown) and scrolls.
```

### vz-tour

```text
vz-tour — a guided tour: a button that walks the reader through elements of the page, spotlighting each one.
<vz-tour [label="Take the tour"]>
  <vz-stop for="#checkout-form" title="The form">Validated on blur.</vz-stop>
  <vz-stop for=".kpis" title="Numbers">Updated every 5 minutes.</vz-stop>
</vz-tour>
Each <vz-stop> points at any element by CSS selector — a mock screen, a table, a diagram, a card — and its body
(HTML) is the note shown next to it. Next/Previous/Close, keyboard arrows and Esc work. Driven by driver.js.
```

### vz-video

```text
vz-video — lightweight responsive video/YouTube/MP4 frame with clickable chapter timestamps.
<vz-video src="https://www.youtube.com/watch?v=…" [poster="thumb.jpg"] [title="Walkthrough"]>
  <vz-chapter at="0:15">Setup</vz-chapter>
  <vz-chapter at="1:40">Demo</vz-chapter>
</vz-video>
Click-to-load poster for YouTube embeds (zero third-party tracker scripts until clicked); native <video> for mp4/webm.
```

### vz-zoom

```text
vz-zoom — pan and zoom around a large diagram or image.
<vz-zoom [height="340"]> …large content: pre.mermaid, <svg>, <img>, a wide mock… </vz-zoom>
Drag to pan, Ctrl + wheel or the buttons to zoom, "Reset" to reset. Plain wheel still scrolls the page.
```

### vz-api

```text
vz-api — compact interactive HTTP endpoint contract card with Copy cURL/fetch and optional Try panel.
<vz-api [method="POST"] [path="/v1/orders"] [summary="Create order"] [auth="Bearer"] [try="https://api.example.com"]>
  <script type="text/plain">
    POST /v1/orders  "Create order"  auth=Bearer  try="https://api.example.com"
    header Idempotency-Key  string!  Unique retry key
    body   items[]          object!  Cart items
      .sku                  string!  Product SKU
      .qty                  int=1    Quantity
    res 201 { "id": "ord_981", "status": "PAID" }
    res 409 { "error": "idempotency_conflict" }
  </script>
</vz-api>
In Markdown: ```api fence. Supports header/path/query/cookie/body params, string!/int=1 types, nested .field rows,
status response tabs, 1-click Copy cURL/fetch() switcher, and optional native fetch() Try panel. Reuses hljs.
```

### vz-cast

```text
vz-cast — a terminal session that replays: commands type themselves, output appears, the text stays copyable.
<vz-cast [cols="80"] [rows="12"] [speed="1"] [autoplay] [loop] [title="…"]>
  <script type="text/plain">
    $ kubectl get pods
    NAME                     READY   STATUS
    api-7d9f8b6c5d-x2k4p     1/1     Running
    $ kubectl logs api-7d9f8b6c5d-x2k4p | tail -1
    Started in 2.1 s
  </script>
</vz-cast>
Write a plain transcript: a line starting with "$ " is a command (typed out), every other line is its output.
A real asciinema recording (asciicast v2: a JSON header line, then [time, "o", "text"] lines) plays as recorded.
Played by asciinema-player; the recording is inline, so it works from file://. In Markdown: ```terminal or ```cast.
```

### vz-chart

```text
vz-chart — interactive chart from CSV + type or any Apache ECharts option; updates live on theme changes.
<vz-chart type="bar|hbar|line|area|scatter|pie|donut" [stack] [title="…"] [height="250"] [exportable]>
  <script type="text/csv">Hour,Orders,Failed\n08,40,1\n09,96,2</script>
</vz-chart>
Also accepts full ECharts JSON options (or <script type="text/x-echarts">). Supports live re-render on vz:theme
and reactive updates via el.setData(rows) / el.setOption(opt).
```

### vz-code

```text
vz-code — highlighted code with file name, line numbers, marked/diff/focus lines and a copy button.
<vz-code lang="java" [file="OrderService.java"] [start="42"] [mark="45,47-48"]>
  <script type="text/plain">…code…</script>
</vz-code>
Supports Shiki-style inline line markers: // [!code ++], // [!code --], // [!code focus], // [!code highlight]
(also # / -- / block or HTML comments). Uses VZ.t('copy') for i18n, swaps syntax theme automatically on vz:theme.
```

### vz-command

```text
vz-command — synced multi-package-manager / multi-CLI command bar with 1-click Copy and localStorage sync.
Package manager form (auto-generates npm | pnpm | yarn | bun, synced via localStorage['vz:pm'] + vz:pm event):
  <vz-command pkg="vizbox" mode="npx|add|dev|run">init demo.html</vz-command>
Custom rows form (or Markdown ```cmd fence):
  <vz-command>
    <script type="text/plain">
      npm  | npx vizbox init
      brew | brew install vizbox
    </script>
  </vz-command>
Supports ArrowLeft/ArrowRight/Home/End keyboard navigation and zero external dependencies.
```

### vz-cron

```text
vz-cron — a cron expression followed by what it means in plain English.
<vz-cron>30 9 * * 1-5</vz-cron>        → 30 9 * * 1-5  "At 09:30, Monday through Friday"
<vz-cron tz="UTC">50 * * * *</vz-cron>  → adds the time zone after the sentence
Five, six (with seconds) or seven fields, ranges, lists and step values; 24-hour clock. Translated by cronstrue.
In Markdown: a ```cron fence with one expression per line. A malformed expression shows its error in place.
```

### vz-diff

```text
vz-diff — side-by-side or unified before/after diff; switches theme live without reloading.
<vz-diff file="application.yaml" [mode="line"] [context="3"] [start="120"]>
  <script type="text/plain" data-before>…old…</script>   (or <template data-before> inside Markdown)
  <script type="text/plain" data-after>…new…</script>
</vz-diff>
```

### vz-erd

```text
vz-erd — zero-dependency relational database ER diagram with Crow's Foot connectors (1:1, 1:N, N:M).
<vz-erd [title="…"] [exportable]>
  <script type="text/plain">
    table workspaces (info)
      id uuid PK
      slug varchar(32) UQ
      name text
    table deployments (accent)
      id uuid PK
      workspace_id uuid FK
      status text
    workspaces.id 1:N deployments.workspace_id : "owns"
  </script>
</vz-erd>
In Markdown: ```erd [exportable] fence.
Auto-lays out tables in topological columns, draws Crow's Foot cardinality connectors,
highlights connected foreign keys on hover, and exports standalone SVG / 2x PNG.
```

### vz-gantt

```text
vz-gantt — zero-dependency SVG project roadmap, sprint & release Gantt chart.
<vz-gantt [title="…"] [today="2026-12-10"] [exportable]>
  <script type="text/plain">
    today: 2026-12-10
    group Phase 1 · Core
      Rebrand VizBox | 2026-12-01..2026-12-06 | 100% | ok
      CLI + MCP      | 2026-12-04..2026-12-08 | 100% | accent
    group Phase 2 · Launch
      Publish v0.1   | 2026-12-09..2026-12-12 | 40%  | info | npm
      Go-Live        | 2026-12-12 | milestone | warn
  </script>
</vz-gantt>
In Markdown: ```gantt [exportable] fence.
Supports ISO dates (YYYY-MM-DD..YYYY-MM-DD) or abstract units (W1..W3, D1..D5, 0..10),
group headers, progress fills, diamond milestones, vertical today marker, SVG & 2x PNG export.
```

### vz-icon

```text
vz-icon — lightweight SVG icon from the built-in pack, with automatic fallback to full Lucide.
<vz-icon name="database" [size="1.2em"] [tone="accent|ok|warn|bad|muted"]></vz-icon>
Common icons (~170) render from the tiny icons-pack (~29 KB) or custom VZ.registerIcon() entries; any other
Lucide icon name transparently falls back to vendor/lucide.
```

### vz-json

```text
vz-json — a collapsible JSON tree with expand, collapse and copy.
<vz-json [open="1"]>{ "orderId": "A-1024", "items": 2 }</vz-json>
<vz-json src="payload" open="2"></vz-json> + <script type="application/json" id="payload">…</script>
Collapsible tree; `open` = how many levels start expanded (default 1). Use src for large payloads
or anything containing "<". Toolbar: expand all, collapse all, copy.
```

### vz-kpi

```text
vz-kpi — headless-safe metric strip with inline SVG sparklines and semantic delta pills.
<vz-kpi [cols="3"] [compact]>
  <script type="text/plain">
    p95 checkout | 42 ms   | -98% ok   | 48,310,2840,1920,95,42
    Error rate   | 0.1%    | -6.1pp ok | 0.1,0.4,6.2,3.8,0.2,0.1
    Lost orders  | 0       | 0%        | 0,0,0,0,0,0
  </script>
</vz-kpi>
In Markdown: ```kpi fence. Zero external dependencies: renders smooth inline SVG sparklines
with subtle area fill, tabular-nums values, and ok/warn/bad/info delta pills.
```

### vz-magic-code

```text
vz-magic-code — animated token-by-token code evolution (Shiki Magic Move style, powered by existing hljs).
<vz-magic-code lang="js" title="OrderService.js">
  <script type="text/plain">
    --- 1. Sync call | Risk: slow webhook holds DB lock
    async function place(cart) {
      const order = await db.insert(cart);
      await fraudApi.check(order);
      return order;
    }
    --- 2. Transactional outbox | Safe: atomic commit + async relay
    async function place(cart, key) {
      return db.tx(async (tx) => {
        const order = await tx.insert(cart, { key });
        await tx.outbox.enqueue('order.created', order.id);
        return order;
      });
    }
  </script>
</vz-magic-code>
In Markdown: ```magic-code js title="OrderService.js". Zero extra vendor bytes; smooth FLIP token morphing.
```

### vz-map

```text
vz-map — a real interactive map from GeoJSON, with an optional camera tour.
<vz-map [height="320"] [basemap="openfreemap|none"] [autoplay] [interval="4"]>
  <script type="application/json">[
    { "type": "Feature", "properties": { "id": "park", "label": "Park" }, "geometry": { "type": "Polygon", "coordinates": [[…]] } },
    { "type": "Feature", "properties": { "id": "box", "derive": "bbox", "of": "park", "style": "outline", "tone": "warn" } },
    { "type": "Feature", "properties": { "id": "gate", "label": "North gate", "marker": "pulse", "tone": "bad" }, "geometry": { "type": "Point", "coordinates": [lon, lat] } }
  ]</script>
  <vz-view title="The polygon" fit="park" [padding="40"] [offset="-80,-140"] [show="park,gate"]>What this view shows (HTML).</vz-view>
  <vz-view title="Fly in" fly="-122.4194,37.7749,15.5[,pitch[,bearing]]">…</vz-view>
</vz-map>
A real interactive map (MapLibre GL) with an optional camera tour. Features are plain GeoJSON; properties:
  tone    accent | accent2 | ok | warn | bad | ink — colour from the page tokens (default accent2 for shapes, accent for points)
  marker  Point only: dot (default) | pulse (animated ring) | diamond | text (label chip, no dot)
  style   Polygon: fill (default) | outline (dashed, no fill); LineString: solid (default) | dashed
  label   text chip next to a point
  derive  bbox | centroid | bboxCenter — geometry computed with Turf from feature `of`, so the drawing matches the real math
Each <vz-view> is one step: fit (fitBounds a feature) or fly (flyTo), optional pixel offset, `show` limits which
feature ids are visible (default: all). Without <vz-view> the map fits every feature.
basemap="openfreemap" (default, free vector tiles, needs network; falls back to a plain background) or "none".
```

### vz-math

```text
vz-math — a LaTeX formula, inline or as a block.
<vz-math>\frac{a}{b}</vz-math> inline, or <vz-math display>…</vz-math> as a centred block. KaTeX syntax.
The page must start with <!doctype html> (KaTeX refuses quirks mode).
```

### vz-packet

```text
vz-packet — bit-accurate SVG binary protocol packet & memory layout diagram (RFC / Bytefield style).
<vz-packet [title="TCP Header"] [bits="32"] [exportable]>
  <script type="text/plain">
    0-15:  Source Port (info)
    16-31: Destination Port (info)
    32-63: Sequence Number (accent)
    64-95: Acknowledgment Number (accent)
    96-99: Offset (muted)
    100-105: Reserved (muted)
    106-111: Flags SYN/ACK (warn)
    112-127: Window Size (ok)
  </script>
</vz-packet>
Also supports +N width shorthand (`+16: Source Port (info)`). In Markdown: ```packet bits=32 title="…".
```

### vz-railroad

```text
vz-railroad — pure-SVG syntax, EBNF & regex railroad diagram (Tab Atkins style).
<vz-railroad [title="SQL SELECT"] [exportable]>
  <script type="text/plain">
    "SELECT" ( "DISTINCT" )? column ( "," column )* "FROM" table ( "WHERE" expr )?
  </script>
</vz-railroad>
Supports sequences, choices ( A | B ), optional ?, zero-or-more *, one-or-more +, "terminal" pills & non-terminal boxes.
In Markdown: ```railroad [title="…"]. Zero dependencies, crisp standalone SVG & 2x PNG export.
```

### vz-sankey

```text
vz-sankey — zero-dependency pure-SVG proportional Sankey flow diagram (funnels, budgets, LLM tokens, traffic).
<vz-sankey [title="Monthly Traffic & Conversion"] [unit="k"] [exportable]>
  <script type="text/plain">
    Organic  -> Signups : 42 (accent)
    Referral -> Signups : 18 (info)
    Signups  -> Active  : 38 (ok)
    Signups  -> Churned : 22 (muted)
    Active   -> Paid    : 14 (ok)
    Active   -> Free    : 24 (info)
  </script>
</vz-sankey>
In Markdown: ```sankey [title="…"] [unit="…"]. Auto-lays out columns, draws proportional Bezier ribbons, hover tooltips & SVG export.
```

### vz-schema

```text
vz-schema — compact data model, database table, and type schema card with cross-table FK links.
<vz-schema name="subscriptions" [badge="Postgres"] [caption="…"]>
  <script type="text/plain">
    id            uuid        PK       Subscription primary key
    workspace_id  varchar(32) IDX,REQ  FK -> workspaces.id
    seats         int         =10      Licensed seats
    used_seats    int         =0       Active members
    available     int         GEN      seats - used_seats
  </script>
</vz-schema>
In Markdown: ```schema name="subscriptions" badge="Postgres" fence.
Supports PK/FK/IDX/UQ/REQ/OPT/GEN/DEPRECATED pills, =default values, nested .field rows,
and hover/click highlighting for -> other_table.col links across sibling <vz-schema> cards.
```

### vz-table

```text
vz-table — a sortable table from CSV, TSV or JSON, wide ones with filter and pinned columns.
<vz-table [wide] [freeze="1"] [sort="off"] [html] [caption="…"]>
  <script type="text/csv">
    Order,Status,Total
    A-1024,PAID,480
    A-1023,PENDING,150
  </script>
</vz-table>
A table from data instead of <tr>/<td> markup. The data is CSV (default), <script type="text/tab-separated-values">,
or <script type="application/json"> (an array of objects, or an array of arrays with the header row first);
src="id" reads it from a <script> elsewhere on the page. Columns whose values are all numbers are right-aligned
and sort as numbers. Headers sort on click (sort="off" disables it). More than 5 columns, or `wide`, gives the
wide-table box: row filter, column scrolling, `freeze` pinned leading columns. Cells are text; `html` lets them
carry markup (only for your own data). In Markdown, a ```table or ```csv fence becomes this element.
```

### vz-tree

```text
vz-tree — compact collapsible file and repository tree with diff markers and inline comments.
<vz-tree [title="vizbox/"] [target="#tabs"] [collapsed]>
  <script type="text/plain">
    core.js            # Headless runtime *
    tools/data/
      + api.js         # Added endpoint card
      - legacy.js      # Removed
    !vendor/           # Offline libs (collapsed)
  </script>
</vz-tree>
In Markdown: ```tree title="vizbox/" fence. Uses native <details> for folders (! starts collapsed),
+/-/* diff and focus badges, right-aligned # notes, and optional target="#tabs" click-to-switch sync.
```

### vz-vega

```text
vz-vega — a Vega-Lite chart that aggregates, bins or facets raw rows; updates live on theme change.
<vz-vega [height="280"]>
  <script type="application/json">{ "mark": "bar", "encoding": { … } }</script>
  <script type="text/csv">…</script>
</vz-vega>
```
