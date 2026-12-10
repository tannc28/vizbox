# VizBox v0.2.0 tool reference

Generated from `tools/*/*.js` headers.

### assets

```text
vz-assets — Shared asset registry: resolve ONE reference string to an SVG or image for every illustration engine
(<vz-motion>, <vz-iso>, <vz-scene>, canvas renderers, your own code). Not an element; it adds VZ.assets + VZ.loadPack.
Loaded on demand as lib "assets" (core.js LIBS; engines list it in `needs`). VZ.assets / VZ.loadPack also exist as
tiny stubs in core.js that load this file on first call, so a page may use them before any engine element exists.

Ref syntax (resolve(ref) -> Promise<Asset|null>, never rejects):
  lucide:printer | printer         Lucide icon (curated icons-pack first, full Lucide library on demand), ISC
  stamp:qr                         one of the <vz-scene> props (door, desk, gate, camera, phone, laptop, ... qr), serialized to SVG
  illust:doodle:coffee             any <vz-illust> art (offline art-pack + CDN packs), also illust:<pack>:<id>
  pack:everyday/rice-cooker        item of a built-in pack (no loadPack needed: loads on first use) or of a pack
                                   registered with VZ.loadPack (pack:office-props/printer)
  everyday:rice-cooker             short alias of pack:everyday/rice-cooker
  pack:sets/hanoi-old-quarter-street   a background set: three parallax layers (far, mid, near) in day, dusk and night
  set:hanoi-old-quarter-street         short alias of pack:sets/hanoi-old-quarter-street
  emoji:🚀                         a glyph (also a bare emoji)
  svg:<path d="M0 0h24v24H0z"/>    inline markup (wrapped in viewBox 0 0 24 24 unless it starts with <svg)
  https://… | data:image/…         remote or inline image, kind "url"
  #dom-id                          an inline <svg> or <template> already in the page (never cached, so edits show up)
  <prefix>:<id>                    any prefix added with VZ.assets.register()

Asset = { ref, kind:'svg'|'url'|'emoji', svg?, url?, emoji?, label?, license?, anchor?:'bottom'|'center', states?:{name:svg},
          category?, tags?:string[], scale?:number, rig?:Rig }
  Rig = { seat?, passenger?, grip?, feet?, touch?: [x, y], pedal?: true, occlude?: true|y, wheels?: [[x, y, r]] }
    in the item's 64x64 box: where a person sits, holds, rests the feet or touches it (vz-motion ride / sit / grab).
  svg is always a full <svg xmlns viewBox …> string, sanitized, using currentColor or var(--vz-*) where possible.
  scale (0.1..2.5) is the size an engine should use next to a stick figure of height 1.0 (pack items only).
  Set assets (pack:sets/<id>, set:<id>) also carry set = { layers: {far, mid, near}, states: {dusk: {far, mid, near}, night: ...},
    ground: 300 } (viewBox 0 0 640 360; the characters' ground line is y = ground). Their svg is the three layers stacked, so the
    asset also works as one picture; states are { dusk, night } of stacked pictures. See assets/packs/SETS-STYLE.md.

Built-in packs: "everyday" (about a hundred everyday objects of Vietnamese and world daily life: kitchen, home,
  office, transport, street food, health, nature; side view, viewBox 0 0 64 64, many with states such as on, open,
  ringing, moving). The pack ships as assets/packs/everyday.json, built from assets/packs/everyday/*.json by
  bin/build-packs.py and validated against assets/packs/STYLE.md. It loads lazily from the kit base URL (the folder
  of core.js: file://, a local server or the jsDelivr CDN; from file:// the generated everyday.js is used instead).
  Its colors are --vz-pack-* tokens (tokens/core.css) with fallbacks, so items follow all six themes.
Built-in pack "sets": about twenty wide background scenes of Vietnamese life and the wider world (streets, markets, homes,
  offices, schools, parks, fields, beach, airport, station, courtyard, city, snow, Tet), each drawn as three layers that an
  engine can move at different speeds (parallax) behind the characters, in day, dusk and night. Built from assets/packs/sets/*.json
  into assets/packs/sets.json like everyday; colours are --vz-pack-* and --vz-set-* tokens with fallbacks.
  Browse and search every resolvable asset (everyday, stamps, illustrations, all Lucide icons) in portal/assets.html.

API:
  VZ.assets.register(prefix, resolver(id) -> Promise<Asset|null>, { label, license, list?: () => Item[] })
  VZ.assets.resolve(ref)                 cached by ref (misses are not cached)
  VZ.assets.list(prefix?)                -> Promise<[{ ref, label, category, license, tags?, scale?, anchor?, states?, rig? }]>
                                         ("pack:" lists built-in and loaded packs, "pack:name" filters one pack)
  VZ.assets.toImage(ref, { color, size, state, layer }) -> Promise<HTMLImageElement|null>  (for canvas; currentColor and
                                         var(--x, fallback) are replaced by real colors: the page token when defined,
                                         else the fallback, nested var() included; null on any load error).
                                         For a set, layer: 'far'|'mid'|'near' renders that one layer (transparent where
                                         nothing is drawn; size defaults to 640 wide) and state: 'dusk'|'night' picks the time of day.
  VZ.assets.setLayers(ref, state?, { color, size }?) -> Promise<{ far, mid, near, ground }|null>
                                         the three layer images of a set (state defaults to day) and its ground line y (300),
                                         ready to draw back to front with parallax; null when ref is not a set
  VZ.assets.canonical(ref)               everyday:tv -> pack:everyday/tv, set:park -> pack:sets/park (no I/O)
  VZ.assets.builtinPacks() / loadBuiltin(name)   names of the built-in packs / load one now -> { name, license, count }
  VZ.assets.parse(ref)                   -> { ref, form, prefix, id, … } | null  (no I/O)
  VZ.assets.sanitize(svgString)          strips <script>, <foreignObject>, on* attributes, javascript: URLs
  VZ.loadPack(urlOrObject)  (= VZ.registerAssetPack(obj))  -> Promise<Pack>

Pack JSON (license is mandatory and must be CC0-1.0, MIT, Apache-2.0, CC-BY-4.0, OFL-1.1, ISC, BSD-2-Clause or BSD-3-Clause):
  { "name": "office-props", "license": "CC0-1.0", "source": "https://example.com/pack",
    "items": [ { "id": "printer", "label": "Printer", "category": "office", "svg": "<svg viewBox=\"0 0 24 24\">…</svg>",
                 "anchor": "bottom", "states": { "busy": "<svg …>…</svg>" } },
               { "id": "logo", "label": "Logo", "url": "https://example.com/logo.png" } ] }

Example:
  await VZ.loadPack({ name: 'demo', license: 'MIT', items: [{ id: 'dot', svg: '<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="currentColor"/></svg>' }] });
  const a = await VZ.assets.resolve('pack:demo/dot');           // { kind: 'svg', svg: '<svg …>', … }
  const img = await VZ.assets.toImage('lucide:printer', { color: '#2563eb', size: 48 });
  ctx.drawImage(img, x, y);
```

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

### vz-film

```text
vz-film — a short animated film cut from several vz-motion scenes: shots, transitions, title cards, subtitles, sound, one timeline, video export.
Markup:
  <vz-film title="A day in Hanoi" aspect="16:9" [autoplay] [loop] [audio="music.mp3"] [audio-offset="0"]
           [transition="fade"] [transition-dur="0.6"]>
    <vz-card title="A day in Hanoi" dur="3" tone="ink">Morning to night</vz-card>
    <vz-shot dur="7" transition="wipe-left" title="Ride to work" sky="day" push="1.06">
      <vz-motion play="none"><script type="text/plain"> ...motion DSL... </script></vz-motion>
      <vz-sub at="1.2..3.4" who="Minh">Traffic is light today.</vz-sub>
      <vz-sfx at="2.1" src="horn.mp3" volume="0.6"></vz-sfx>
    </vz-shot>
    <track src="subs.vtt">          film-level WebVTT (film time); a <track> inside a shot uses shot time
  </vz-film>
vz-film attributes: title | aspect=16:9|4:3|1:1|9:16 | autoplay (starts when in view, never under reduced motion)
  | loop | audio=<url> (music or voice track) | audio-offset=<film second where the track starts>
  | transition / transition-dur (defaults for every shot, "fade" and 0.6) | label (accessible description).
vz-shot attributes: dur (default: the motion's "dur:" header, else 5) | transition=cut|fade|dip-black|dip-white|
  wipe-left|wipe-right|iris|slide-left|zoom (how this shot enters) | transition-dur | title (chapter label on the
  scrubber and a lower-third caption at the start of the shot) | sky=day|dusk|plain (backdrop behind the stage)
  | push=1.06 (slow camera push-in over the shot) | still=<sec> (frame shown under reduced motion).
  Content: one <vz-motion> (use play="none": the film clock drives it), a still <vz-scene>/<vz-iso>/<svg>, or <img>.
vz-card (title or intertitle): title | text content (smaller line) | dur (default 3) | tone=ink|paper|accent|ok|warn|bad|info
  | transition | transition-dur. Cards are drawn on the film canvas, so they export with the film.
Subtitles: <vz-sub at="start..end" [who="Name"]>text</vz-sub> in shot time, or WebVTT cues (<v Name> sets who).
Sound: <vz-sfx at="sec" src="url" [volume=0..1]> plays a short sound at that shot time; audio= follows the film:
  while the track plays the film clock follows audio.currentTime, so voice and music stay in sync.
Transitions overlap the end of the previous shot by transition-dur (cut = 0); the first shot's transition
fades in from black. One film clock seeks every visible shot, so the film is frame-exact and scrubbable.
Controls: play/pause, scrubber with shot markers and chapter labels, previous/next shot, captions, volume (when
there is sound), speed 0.5x/1x/2x, fullscreen, Export. Keys: Space play/pause, Left/Right 1 s, Shift+Left/Right
previous/next shot, Home/End, F fullscreen, C captions. prefers-reduced-motion: no autoplay, transitions become
cuts, the first clean frame of each shot is shown and the step buttons walk through the shots.
Export (shown only where canvas.captureStream + MediaRecorder exist): "Export video" steps the clock frame by frame
at 30 fps onto a 1280-wide canvas, burns in subtitles when ticked, mixes the audio track and sfx through WebAudio
(MediaStreamAudioDestinationNode) and downloads one WebM; "Export frames" writes PNG frames into a store-only ZIP.
Element API: el.play(), el.pause(), el.seek(sec), el.next(), el.prev(), el.duration, el.currentTime, el.shotIndex,
  el.timeline, el.exportVideo({ burnSubs, fps, onProgress }) -> Promise<Blob>, el.exportFrames({ fps }) -> Promise<Blob>.
  Events: "vz-film:shot" (detail { index, title }), "vz-film:end".
Markdown fence (```film) or <script type="text/plain"> inside <vz-film>:
  ```film
  title: A day in Hanoi
  aspect: 16:9
  audio: music.mp3
  card "A day in Hanoi" "Morning to night" dur=3 tone=ink
  shot dur=7 transition=wipe-left title="Ride to work" sky=day push=1.06
    dur: 7
    width: 560
    actor minh at -220 label="Minh"
    prop bike kind=everyday:motorbike at -160
    0.3..1.6 : minh mount bike
    1.8..6.0 : drive bike -> 180 ease=io
  sub 2.0..4.5 Minh: "Traffic is light today."
  sfx 2.1 src="horn.mp3" volume=0.6
  card "The end" dur=2.5 transition=dip-black
  ```
  Header lines: title: | aspect: | audio: | audio-offset: | transition: | transition-dur:.
  A shot line is followed by its indented motion DSL; "sub" and "sfx" lines attach to the shot or card above.
  Mistakes are listed in a warning panel under the film ("line N: text: reason").
JS API (pure, used by the tests): VZ.film = { parseFilmDSL, buildTimeline, locate, transitionFx, subsAt, sfxBetween,
  parseVTT, createClock, crc32, zipStore, TRANSITIONS, ASPECTS }.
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
<vz-iso [title="Capacity Scaling"] [caption="…"] [exportable] [no-tools] [step="2"] [hash-steps] [tokens]>
  <script type="text/plain">
    kpi "DAILY USERS" "12M" accent
    note "THE BRIEF" : 12M daily users | Peak 5x traffic | Zero downtime
    group vpc "Cloud VPC" 1,0..4,2 tone=accent [color="#2563eb"] [z=1]
    node users [crowd]   "Shoppers"   at 0,1 tone=muted
    node gw    [gateway] "API Gate"   at 2,1 tone=accent load=45%
    node gpu   [custom]  "H100 Pod"   at 3,0 shape=tall icon="cpu" color="#7c3aed" load=78% badge="hot!"
    node pay   [card]    "Payments"   at 3,2 tone=idea sub="Stripe"
    node db    [db]      "Postgres"   at 4,1,1 tone=ok
    users -> gw  : "HTTPS" (request)
    gw    -> gpu : "Infer" (request)
    gpu   -> db  : "Write TX" (write) via=4,0;4,1 curve
    db    -> gpu : "200 OK" (response)
  </script>
</vz-iso>
Built-in kinds: crowd|users, cluster|k8s (count=N), db, laptop|client, phone|mobile, gateway|lb, server, service|api,
cart|orders, card|payments, cache|redis, queue|kafka, cdn|dns, shield|auth, llm|ai, bucket|storage, image (src=…), custom.
Node attrs:
  - icon="…"   : Lucide name ("cpu", "rocket", auto-loads iconsPack/lucide), inline SVG ("svg:<path .../>"),
                 DOM ref ("#my-icon-id"), emoji ("emoji:🚀" or "🚀"), image URL ("https://…", "data:image/…"),
                 a custom name registered via VZ.registerIsoIcon(name, svgInnerOrFn), or a shared-registry reference
                 with a prefix ("lucide:cpu", "stamp:…", "illust:…", "pack:everyday/motorbike" or its alias "everyday:motorbike",
                 any "pack:<name>/<id>") resolved through VZ.assets.resolve(ref)
                 (async: a placeholder shows until it arrives, then that icon is re-rendered; without VZ.assets a
                 "lucide:" prefix still falls back to the local Lucide lookup).
  - shape=…    : cube | slab | cylinder | stack | tall | wide | pill.
  - color="#…" : custom hex override (auto-generates harmonious 2-tone Light & Dark jewel gradients; works on group too).
  - tone=accent|info|ok|warn|bad|idea|muted, load=80%, badge="…", sub="…", count=6.
  - at x,y,z   : z = floors above the ground (fractions allowed; 1 floor = 1.6 block heights). The block is drawn raised
                 on a soft pillar with a ground shadow; its label plate and edges follow it. `z=2` also works as an attribute.
  - src="…"    : for [image] nodes: the picture is laid on the top face as an isometric decal (https URL, relative path
                 or data:image URI). A dashed placeholder shows while loading and stays if the load fails.
Group attrs: tone, color, z=N (a raised platform with corner posts to the ground).
Edge syntax: a -> b : "Label" (flags) [via=x,y;x,y] [curve]
  - flags: request|response|write|failed|handshake, a tone name, dashed (also --> dashed, <-> bidirectional), curve.
  - via=x,y;x,y : waypoints in grid coordinates (an optional third number is a floor): the edge becomes a rounded
                 polyline through them; the label sits on the middle segment and the packets follow the same path.
  - curve      : smooth bezier through the waypoints (or a gentle arc / bend when there are none).
Multi-step walkthrough: add 1+ blocks starting with `step "Title" [badge=PROBLEM|TECHNIQUE|SOLUTION] [inherit]`,
plus `explain "…"`, `tip "…"`, `change +|-|~ …`, `kpi "LABEL" "VALUE" [tone]`, `note "TITLE" : Line 1 | Line 2`.
  - `step "Title" inherit` starts from the previous step's nodes, edges, groups, kpis and notes. Inside it:
    redeclaring a node/group/edge (same id, or same from->to) overrides it, a new kpi/note with the same label/title
    replaces it, `remove <id>` drops a node (and its edges) or a group, `remove a -> b` drops an edge,
    `remove node <id>` / `remove group <id>` / `remove kpi "LABEL"` / `remove note "TITLE"` are the explicit forms.
    The +/-/~ `change` lines for what was added, removed or changed are generated automatically unless the step has
    its own `change` lines. Switching steps animates the difference (fade in, fade out, slide) unless the reader
    prefers reduced motion (read live).
Deep links: `step="2"` (1-based number or step title) opens that step; el.goto(2) / el.goto("Title") switches
(also el.step, el.stepCount, and a bubbling `vz:iso-step` event with {step,total,title}); with the `hash-steps`
attribute the step number is kept in the URL hash as #<element-id>.step=2 (several elements join with &).
DSL diagnostics: every line that cannot be used (unknown statement, unquoted label, unknown node id in an edge, unknown
kind/shape/tone/attribute/flag, bad color, bad via) is listed in a <details class="vz-dsl-warn"> under the diagram as
"line N: <text>: <reason> (did you mean …?)" and in console.warn; everything that parsed still renders. An unknown
kind is drawn as a plain cube. Line numbers count from the first line of the block (blank lines at the start are
dropped). VZ.parseIsoDSL(src).warnings returns the same list.
Text: labels are measured with a canvas 2D context (NFC-normalized, so Vietnamese capitals, combining marks and
emoji get real widths) and wrap to 2 lines with an ellipsis; without a canvas a heuristic is used.
Theme: the tone palettes keep their built-in look. To follow the page tokens set the `tokens` attribute (or
`--vz-iso-tokens: 1`) to derive tones from --vz-accent/ok/warn/bad/idea/accent2/muted, or set any of
--vz-iso-accent|info|ok|warn|bad|idea|muted to a hex color to override one tone.
JS Extension APIs:
  - VZ.registerIsoIcon(name, svgInnerOrFn)
  - VZ.registerIsoKind(name, (g, ctx) => …)
      ctx: { proj, node, tone, palette, el, cx, cy, fpScale, z, drawBlock(opts), drawCylinder(opts), drawIcon(spec, x, y, opts),
             drawImage(src, opts), resolveAsset(ref) }
      proj is already shifted by the node's elevation. drawImage(src = node.src, { x, y, z, sx, sy, fit }) lays a picture
      on a face of the block (default: its top); resolveAsset(ref) returns a Promise of
      { ref, kind: 'svg'|'image', markup | href } (or null) and warms the cache, so a following ctx.drawIcon(ref) draws
      synchronously. Example:
        VZ.registerIsoKind('badge-card', (g, ctx) => {
          ctx.drawBlock({ shape: 'slab' });
          if (ctx.node.src) ctx.drawImage(ctx.node.src, { sx: 0.5, sy: 0.5 });
          else ctx.resolveAsset('stamp:rocket').then(a => { if (a) ctx.drawIcon('stamp:rocket'); });
        });
      A node `node c1 [badge-card] "Card" at 1,1 src="logo.png"` then draws through it.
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
VizBox 6-theme live token adaptation, 6 engineering presets, an open choreography DSL and JS extension API.
Presets: <vz-motion preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" play="view|click|hover|loop|idle|none" height="230"></vz-motion>
Attributes: preset | play=view|click|hover|loop|idle|none (none = static still) | t="2.5" (still frame at 2.5s)
  | height (stage px) | caption | label (accessible name) | title (corner pill) | no-floor | no-frame.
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
Header lines: dur: <sec 1.5..30> | width: <world units 260..900> | label: <accessible description>.
Actors: actor <id> at x[,y] [label="..."] [tone=accent|ok|warn|bad|info|muted|idea] [color="#hex"] [size=0.8..1.4]
  [z=0..2] [face=left] [hat] [bot]. y = elevation above the floor (an elevated actor stands on a plank).
Props: prop <id> kind=<kind> at x[,y] [label="..."] [tone=...] [color="#hex"] [icon="..."] [src="..."] [w=..] [h=..]
  [z=0..2] [face=left] [hot|open|lit|busy|count=3|item="x" ... initial state]. y > 0 puts the prop on a pedestal.
  Composable kinds: box | tall | wide | cylinder | screen | panel | platform | image (src=).
  Classic kinds: db | shelf | server | queue | gate | door | lever | desk. Unknown kinds draw a box and warn.
  icon= / src= accept "emoji:🚀", "svg:<path d='...'/>" (24x24 stroke icon), an image URL or data: URI,
  any VZ.assets reference (e.g. "stamp:qr", "lucide:printer") and plain VZ.icon names. Images load with
  crossOrigin="anonymous"; a failed or CORS-blocked image shows a placeholder with a red "!" so PNG/WebM export never taints.
  Asset kinds: a kind with ":" is a VZ.assets reference drawn as the prop itself, standing on the floor (its anchor)
  and sized by the pack item's scale next to the stick figure; size= (box side), w= and h= override:
    prop pot kind=pack:everyday/rice-cooker at -60 label="Rice cooker"     (or kind=everyday:rice-cooker)
    prop prn kind=lucide:printer at 80 size=40
    1.0..3.0 : state pot on "cooking..."      any state the item defines swaps in its state SVG (on, open, ringing,
                                              moving, ...); a bare word on the prop line sets the initial state
  Unknown asset refs and state names the item does not define are listed in the warning panel (with the item's
  available states) once its pack has loaded; generic overlays (hot, busy, lit, count, filled, off) still apply.
  Browse every object, its states and a ready-to-paste prop line in portal/assets.html.
Beats: <start>..<end> : <who> <verb> [-> target] [key=value ...] ["text"] [(tone)]   (decimals everywhere)
  target = prop id | actor id | x | x,y. Beats whose time ranges overlap run in parallel, so grouping is just
  giving several beats the same range.
  walk -> target        walk there (x,y or a platform prop climbs to that elevation)
  grab [-> target] ["item"]  reach and pick up an item (a text card that grows with its text, or a real picture, see Items)
  place [-> target]     put the carried item onto that prop (filled state) or hand it to that actor (who reaches
                        out for it); with no target, the nearest prop
  toss -> target "msg"  throw a paper plane from the hand at the target, the text pops up there (an asset item
                        flies as itself instead of the plane)
  point -> target ["text"]   aim the arm and an arrow at the target; the text sits next to the target
  reach -> target       hold a hand on the target;  eat [-> target]  spoonfuls between the target and the mouth
  type [-> target] | say "..." | think | shrug | celebrate | cheer | wave | sit [-> prop] | stand
  phone                 hold the carried item (grab everyday:smartphone first) to the ear for the beat: a phone call;
                        pair it with talk for the speaking lines
  Aimed gestures (point, reach, grab, place, toss, type, eat) send the hand through the arm IK to the target's real
  point and height: a prop's rig "touch" point, else its centre (point, toss) or the near side of its top (the
  others; a prop taller than the actor is touched on its near face at chest height); an actor's chest (point) or
  hand (place, grab, reach); x,y as given. The actor turns to the target, the head tilts toward it, a low target
  makes the body lean and squat, and reach/grab/place/type/eat take a short step closer (at most 80 units) first.
Items (grab, place, toss, eat): what a character carries is a picture when the item is an asset, a text card otherwise.
  1. Explicit: a bare asset ref or item=<ref>, any VZ.assets form:
       grab everyday:banh-mi            grab "Banh mi" item=everyday:banh-mi      (the text becomes a small label)
       place -> buyer item=pack:everyday/parcel-box        toss -> api item=lucide:file
  2. Automatic: a grab / place / toss text (or item=<text>) that, normalised (lowercase, accents folded, "d" for the
     stroked d, spaces and underscores to hyphens), exactly equals an everyday pack item id or one of its tags
     ("banh mi", "Banh mi", "pho", "coffee") uses that item's picture and keeps the text as a small label under it.
     A tag that several items share picks the first in pack order; there is no fuzzy matching, so "row #7" stays a card.
  3. card forces the text card:  grab "row #7" card.  Abstract text with no match is a card, as before.
  state=<name> on a grab / place / toss picks the item's state SVG (coffee-cup state=on steams). A held item is drawn at the
  hand (the pack rig "touch" point if the item defines one, else its bottom centre), mirrored to the actor's facing, sized
  from its pack scale against the figure and clamped to 14..34 px (VZ.motionItems.side(scale, actorSize)). While the asset
  is still loading the text card stands in, never a blank.
  place -> prop sets the item ON the prop (its rig "touch" point, else the top surface) and it stays drawn there until the
  scene ends, a later "grab -> prop" without an item of its own takes it back into the hand, or an eat -> prop finishes a food
  item. place -> actor moves it into that actor's hand. toss flies the real picture along an arc with a gentle spin and a
  fade on arrival (it throws the carried asset when the beat names none); text items keep the paper plane. eat with no
  target raises the carried item to the mouth, and a food-category item shrinks bite by bite and is gone at the end.
  state <prop> filled item=everyday:mooncake [itemstate=name] [card] draws the asset on a shelf or any prop.
  stateAt adds actors[id].carryRef / carryState / heldSize / flight and props[id].state.itemRef.
Riding and sitting (props whose pack item or registerMotionProp carries a "rig": seat, grip, feet, passenger, pedal,
  occlude, wheels, touch; see assets/packs/STYLE.md):
  <actor> mount <prop> [as passenger]   (or: ride <actor> -> <prop>, <actor> ride -> <prop>) walk to the seat and
                        swing a leg over it; from then on the hip, hands and feet are pinned to the rig's seat, grip
                        and feet in world space, so the rider follows every drive / tween / camera move of the prop
  <actor> dismount [-> x | target]      swing off, then walk there (stand also gets off a seat)
  <actor> sit -> <prop> sit down on its seat rig (feet on its feet point when it has one), stand to get up
  drive <prop> -> x | target [ease=..]  (or: <prop> drive -> x, or <rider> drive -> x) move the prop with its riders:
                        it turns to the travel direction, takes its "moving" state if the item has one, spins the
                        rig's wheels, pedals turn with the distance, riders lean back speeding up and forward braking.
                        A tween of x on a prop someone rides does the same.
  occlude (car, taxi, bus): the body hides the rider below the window. A prop without a rig still works (the rider
  sits on its top centre) and the warning panel names the missing rig.
  state <prop> key=value ... ["caption"]   (or: <prop> state ...) set prop state inside the range:
                        hot, busy, open, lit, off, count=N, filled, item="x", active=N (db), pull=0..1 (lever),
                        plus any custom key for registered props; add keep to hold it after the range ends
  tween <id> x=.. y=.. scale=.. opacity=.. rot=.. z=.. [ease=soft|io|back|lin]   animate a prop or actor
                        (actors: x, y, scale, opacity, z; a riding actor follows its prop instead)
  camera zoom=1.5 x=.. y=.. [ease=...]   pan and zoom the whole world: (x, y) is the world point kept at the
                        floor centre, so y > 0 follows something elevated (holds after the range)
Depth: z=0 is the front lane; z=1 and z=2 sit further back, drawn first, smaller and faded.
Film style (the default for DSL scenes): characters are Microsoft Fluent Emoji Flat people (MIT) bent to the skeleton
  by linear blend skinning, flat fills with no outlines, soft contact shadows, a walk cycle with contact / down /
  passing / up and a heel-to-toe roll, critically damped follow-through (a pure function of time), depth of field on
  the far set layer and a colour grade by time of day. Name tags are off (labels: on, or <vz-motion labels>, shows them).
  Headers: look: flat|stick (stick = the classic stick figures) | labels: on|off. principles: off restores the classic
  engine (stick figures, name tags, the stick walk). Actor attributes for the cast: build=slim|average|broad
  hair=short|bob|long|bun|bald|grey top=<colour name or #hex> bottom=<colour name or #hex> skin="#hex" (snapped to the
  five Fluent tones) hat (a conical hat). Unstyled actors get a stable outfit from their id and tone.
Acting (a 2D animated film). Every DSL scene gets faces and the animation principles; presets do not change.
  Film headers: face: simple|none (default simple) | exaggerate: 0..2 (default 1) | principles: on|off |
    time: day|dusk|night | vignette: 0..1 | typewriter: on|off. Element attributes: no-principles, exaggerate="1.5",
    vignette[="0.4"], no-typewriter.
  Timing: "a..b : ..." a range; "t : ..." one time (set crossfades 1 s, time 1.5 s, light 0.3 s, face 0.35 s; fx and
    camera follow / shake / closeup last to the end); a directive line with no time applies from the start (fx, camera
    follow / shake / closeup for the whole scene).
  Faces: actor ... face=simple|none (face=left|right is still the facing) skin="#f5c9a0". An open head with eyes,
    brows and a mouth; automatic blinks; the eyes look at the current aim or partner.
    face <actor> <expression> [intensity 0..1.5] [quiet]   expressions: neutral happy sad angry surprised scared thinking
                        tired love laugh cry (tears) sleepy confused. A face holds after its beat (the range is the
                        blend time); angry, scared, sleepy, surprised, confused and love bring their manga mark (quiet
                        drops it). Verbs add their own while they play: celebrate / cheer laugh, shrug confused, think
                        thinking, wave happy, jump, fall, hug, handshake, high-five, push, pull, dance, lie (sleepy).
  Lip-sync: say "..." moves the mouth with Rhubarb Lip Sync's nine shapes (A closed M B P, B teeth, C open, D wide,
    E rounded, F puckered, G F/V, H L, X rest): Vietnamese diacritics are folded, letters map to shapes, vowels last
    longer than consonants and punctuation pauses, spread over about 65 ms per character (at most 80% of the beat).
    lipsync="<url of a Rhubarb JSON>" uses its mouthCues instead (times from the beat start). The bubble types the
    text out in step (typewriter=off on the beat, typewriter: off, or no-typewriter to show it whole).
    say -> <actor> / talk -> <actor> ["..."]: the speaker faces the listener, who faces back and nods; talk without
    text babbles. VZ.motionLipSync = { VISEMES, fold, of, track, at }.
  Locomotion (feet never slide: the planted foot moves back at the body speed):
    walk -> x gait=walk|run|sneak|tiptoe|tired|limp|march|hop|skip, or the verbs run | sneak | tiptoe | limp | march |
    hop | skip | trudge (= tired) -> x.   jump [-> x | platform] [h=]  crouch, take off, arc, land (on a platform top).
    climb -> platform   fall [-> x] [forward]  (stays down)   getup   kneel | lie (lie-down) | sit-floor  (stay until
    stand or getup).
  Two people (both step to their places and face each other; alignPair below): <a> handshake | hug | high-five |
    bow [back] | push | pull | dance | wave (wave-at) [back] -> <b> (a bare id works: "lan hug minh"). push moves the
    partner back, pull brings them closer. give -> <b> (= place) and take -> <b> hand the carried item over either way.
    <a> carry <prop> -> x [with=<b>]  lift the prop together, walk it there (the one in front walks backward), set it down.
    nod | listen | cry | laugh   on their own.
  Animation principles (automatic; principles: off or no-principles to drop them): anticipation (a crouch before a
    jump, a counter-lean as a walk starts, a wind-up before push), follow-through (head and arms swing on and settle
    after a stop), squash and stretch (landings, falls, a prop hit by a toss), arcs (hands travel on arcs), slow in and
    slow out (a pose eases in from the pose before each beat starts or ends), secondary action (breathing, and after
    2 s idle: weight shifts, looking around, scratching the head, tapping a foot). exaggerate scales them.
  Effects: fx <kind> [at x[,y] | on <actor|prop>] [amount=0.2..4]   procedural and seeded (own simplex noise):
    weather fills the view: rain snow wind fog (and confetti with no anchor); at an anchor: smoke steam sparkle
    confetti dust fire bubbles; manga marks over a head (on <actor>): hearts zzz sweat anger-vein question exclamation.
    Jump landings and falls raise dust on their own.
  Light and time: time day|dusk|night (a range crossfades): dusk warms the world and lengthens shadows, night cools it
    and adds a light vignette. light <prop> on|off  (= state <prop> lit on keep): lamps, lanterns, screens and fire glow
    at dusk and night, lamps with a pool of light on the floor.
  Backgrounds: set <id> [time=day|dusk|night]  (or "3.0 : set park" to change with a crossfade) draws the sets pack's
    far / mid / near layers (VZ.assets.setLayers("set:<id>", state)) with parallax against the camera; its ground line
    (y = ground in the 640 x 360 box) sits on the floor. Without the sets pack, or when a set fails, the plain floor is
    drawn and the warning panel says why.
  Camera: camera zoom=.. x=.. y=.. (and camera dolly ...) | camera follow <actor> [zoom=] [y=] | camera closeup <actor>
    [zoom=2.4] | camera shake [amount=5] | camera letterbox [on|off|0..1]; all eased, each holds after its range.
  Sound and subtitles: sfx "<name or url>" at t [volume=0..1] (or "t : sfx ..."), data for <vz-film>: def.cues and
    el.cues list { kind: 'say', start, end, who, actor, text } and { kind: 'sfx', at, start, end, src, volume }.
  JS: VZ.motionVocabulary() -> { verbs, directives, headers, expressions, gaits, gaitVerbs, interactions, fx, emotes,
    times, camera, visemes, aliases }. VZ.motionRig adds ACT_POSES, GAITS, walkSegG, gaitLegs, footG,
    alignPair(kind, xa, xb, sizeA, sizeB) -> { xa, xb, dir, gap, mid }, INTERACT, EXPRESSIONS, faceParams, blendFace,
    drawFace, blinkAt, noise(x, y) (seeded simplex, -1..1), makeNoise(seed), drawFxLocal, drawFxScreen, drawEmote,
    drawViseme. stateAt(sec) adds time, set, fx, cues, subtitle and per actor footF, footB, pose (lie, lieF, kneel,
    sitfloor), walking, squash, face { expr, viseme, blink, look, eye, smile }; def.envAt(sec) -> { time, sets, vignette }.
Mistakes are never silent: bad lines, unknown verbs, ids, kinds, keys or tones are listed in a
<details class="vz-dsl-warn"> under the stage ("line N: text: reason (did you mean ...?)") and in console.warn;
everything that did parse still renders.
Controls: Pause/Play (Space), Replay (Enter or click), timeline scrubber (Left/Right seek 0.5s, Home/End),
PNG snapshot, WebM export of one full loop (shown only where MediaRecorder + canvas.captureStream exist).
prefers-reduced-motion (live): no autoplay, no idle motion, a representative still frame; Play still works on request.
Element methods: el.seek(sec[, { live: true }]), el.play(), el.pause(), el.replay(), el.duration, el.currentTime,
  el.renderTo(ctx, w, h, sec) (draw the frame at sec into any 2D context of w x h in its current transform, the
  element's own canvas untouched), el.stateAt(sec), el.cues, el.idleClock. seek(sec, { live: true }) lets the idle
  clock (breathing, blinks) keep running with real time while a film drives the scene time.
Sitting (sit -> sofa, stool, chair, hammock) draws the whole figure in front of the seat; vehicles (a rig with grip,
  pedal or wheels) keep the far arm and leg behind.
In Markdown: ```motion [preset] [play=view|loop|click|hover|idle|none] [height=230] [t=2.5].
JS API:
  VZ.registerMotion(name, { dur, width, label, draw(g, S, R), camera?(S) })   whole custom scene
  VZ.registerMotionProp(kind, (g, ctx) => { ... return { top } }, { rig? })   new prop kind (checked first)
    ctx = { R: VZ.motionRig, pal, bg, fg, tone, state, T, t, w, h, kind, x, icon, src, attrs, drawIcon(ref, x, y, size) }
    draw with the floor at y=0 and the prop centred on x=0; return { top } (height) for bubbles and overlays.
    rig = { seat: [x, y], grip, feet, passenger, touch, pedal, occlude, wheels: [[x, y, r]] } in those same drawing
    coordinates (up is negative y) makes the kind rideable / sittable.
  VZ.registerMotionLook(name, (g, part, J, opt) => { ... })                  a body style for actors (opt-in: actor look=name)
    called once per part, back to front: 'armB', 'legB' (far side), 'torso', 'legF', 'head', 'armF'; J = joints in
    local figure coordinates (facing +x: hip, chest, sh, kF, kB, fF, fB, eF, eB, handF, handB, hc, hd), opt = fig
    options (face, hat, ink, look: { name, actor, cast }). The engine keeps poses, layers and held items. 'flat' is the
    built-in film look; actor look=stick (or the header look: stick) draws the classic stick figure.
  VZ.registerMotionAction(name, { pose?, draw?(g, ctx, k), bubble? })        new verb for actors
    pose = a partial pose object (mixed in and out over the beat) or (k, ctx) => pose; draw runs after the figure
    with ctx = { R, pal, T, t, k, arc, text, tone, args, target, actor: { id, x, y, sx, size }, J (joints) }.
  VZ.checkMotionAssets(textOrSpec) -> Promise<warnings>   the async asset checks (missing refs, unknown states,
    riding or sitting on an item without a rig)
  VZ.parseMotionDSL(text) -> { dur, width, actors, props, beats, warnings }; VZ.compileMotionDSL(text) -> scene def
    with def.stateAt(sec) -> { props: { id: { x, y, z, scale, opacity, rot, face, odo, state } }, actors: { id: { x, y,
    sx, carry, seated, mounted, passenger, hip, shoulder, hand, handB, head, aim, ... } }, camera }; points are [x, elevation].
  VZ.motionRig: drawing kit + poses (POSES.REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE),
    P(), mix(), fig() (opt.layer 'far' | 'near' splits a figure around a vehicle), ik(), reach(), bubble(), drawProp(),
    drawIcon(), toneColors(), EASES, SHAPES.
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
Asset props: kind= also takes any VZ.assets reference, drawn standing on the ground and sized by the item's scale:
  <vz-prop id="tv" kind="pack:everyday/tv" state="on" at="70,66">TV</vz-prop>   (fence: prop tv kind=everyday:tv state=on @70,66)
  state= picks one of the item's states (on, open, ringing, ...); see every object in portal/assets.html.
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
