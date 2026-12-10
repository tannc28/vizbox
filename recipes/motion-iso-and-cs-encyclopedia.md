# Encyclopedia Pack — Motion IK, 2.5D Isometric Cloud & CS Visualizers

Drop these compact DSL blocks into any **headless AI artifact (`core.js`)** or **Markdown page (`page.js`)** — zero extra vendor bytes, 100% on-demand lazy loading, and full 6-theme Light/Dark adaptation.

## 1. Living 60fps 2-Bone IK Stick-Figure Explainer (`vz-motion`)

Pick a built-in preset (`cache`, `queue`, `binary-search`, `ci-pipeline`, `auth-cookie`, `retry-storm`) or author a 10-line custom choreography script:

```html
<vz-motion preset="cache" play="view" height="230" caption="Cache miss -> warm -> 2ms hit"></vz-motion>
```

Custom choreography DSL:

````markdown
```motion play=view height=240 caption="Custom cache choreography"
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
```
````

### Composable props, state / tween / camera

````markdown
```motion play=view height=240
dur: 7
actor dev at -150 label="Dev" tone=accent
prop box1 kind=box at -20 label="Queue" icon="lucide:inbox" tone=warn w=60
prop scr kind=screen at 140 label="Dashboard" tone=info
0.0..1.5 : dev walk -> box1
1.0..2.5 : state box1 hot "filling up" (warn)
2.5..4.0 : dev point -> scr
3.0..5.0 : camera zoom=1.6 x=140 ease=io
3.0..5.0 : tween scr scale=1.2 ease=back
```
````

Prop kinds `box|tall|wide|cylinder|screen|panel|platform|image` take `icon= color= tone= w= h= label= z= src=`. Beats `state`, `tween` and `camera` change props, actors and the view over time. Extend with `VZ.registerMotionProp(kind, (g, ctx) => ({ top }))` and `VZ.registerMotionAction(name, { pose, draw, bubble })`. Bad lines show in a `.vz-dsl-warn` panel (`VZ.parseMotionDSL(text).warnings`).

### Timeline: still frames, scrubber, WebM

- `play="none"` (or `play=none` in a fence) renders a static still; `t="2.5"` picks the frame at 2.5 s.
- The toolbar has Pause/Replay, a scrubber, PNG and WebM (one full loop) export. From JS: `el.seek(sec)`, `el.play()`, `el.pause()`, `el.replay()`, `el.duration`, `el.currentTime`.

## 2. Tactile 2.5D Isometric Architecture & Interactive Walkthroughs (`vz-iso`)

Pure-SVG tactile 2.5D isometric blocks on an isometric diamond grid with soft drop shadows, bespoke icons (`crowd`, `cluster`, `laptop`, `phone`, `gateway`, `server`, `service`, `cart`, `card`, `db`, `cache`, `queue`, `cdn`, `shield`, `llm`, `bucket`), custom extensibility (`icon="cpu|svg:<path/>|#dom-id|emoji:🚀|https://…"`, `shape=cube|slab|cylinder|stack|tall|wide|pill`, `color="#hex"` on nodes & groups, plus JS hooks `VZ.registerIsoIcon()` & `VZ.registerIsoKind()`), animated packet traffic (`request`, `response`, `write`, `failed`, `handshake`), node `load=` bars, floating `badge=` pills, `kpi` metric cards, docked `note` cards, and optional multi-step walkthroughs (`step`, `explain`, `tip`, `change +|-|~`).

### Single-frame tactile microservices mesh

````markdown
```iso title="Commerce Microservices Mesh"
group mesh "Commerce Mesh" 3,0..5,4 tone=accent
node users [crowd]   "Shoppers" at 0,2 tone=info
node gw    [gateway] "API Gate" at 2,2 tone=accent badge="99.9% SLA"
node cat   [service] "Catalog"  at 4,0 tone=info
node ord   [cart]    "Orders"   at 4,2 tone=warn
node pay   [card]    "Payments" at 4,4 tone=idea
node db    [db]      "Postgres" at 6,2 tone=ok
users -> gw  : "HTTPS" (request)
gw    -> cat : "cached · 5m" (response)
gw    -> ord : "checkout" (request)
gw    -> pay : "charge" (request)
ord   -> db  : "write TX" (write)
pay   -> db  : "ledger" (write)
```
````

### Multi-step interactive capacity scaling walkthrough

````markdown
```iso title="Scaling to 12M Daily Users"
step "One server?" badge=PROBLEM
explain "A single web server handles average load, until evening bursts push CPU into the red."
tip "Always size for 3x peak concurrency rather than 24-hour averages."
kpi "DAILY USERS" "12M" info
kpi "AVG REQ/S" "2,800" accent
kpi "SERVER LOAD" "85%" bad
note "THE BRIEF" : 12M daily active users | ~2,800 avg req/sec | Peak bursts hit 8,400/s
node users [crowd]  "12M users"  at 0,1 tone=info
node srv   [server] "Web Server" at 3,1 tone=warn load=85% badge="! enough?"
node db    [db]     "Postgres"   at 6,1 tone=ok load=64%
users -> srv : "HTTPS" (request)
srv   -> db  : "SQL reads" (write)

step "Add Read Cache" badge=TECHNIQUE
explain "Putting Redis in front of Postgres serves hot catalog reads in under 2 ms."
tip "Cache-aside with a 5-minute TTL absorbs 80%+ of repeated reads."
change + Added Redis read cache tier
change ~ Web Server CPU dropped from 85% to 42%
kpi "DAILY USERS" "12M" info
kpi "CACHE HIT" "82%" ok
kpi "SERVER LOAD" "42%" ok
note "READ PATH" : 82% hits in <2 ms | DB read IOPS cut 4x | TTL = 5 min
node users [crowd]  "12M users"  at 0,1 tone=info
node srv   [server] "Web Server" at 3,1 tone=accent load=42% badge="healthy"
node cache [cache]  "Redis"      at 5,0 tone=ok load=28%
node db    [db]     "Postgres"   at 5,2 tone=info load=31%
users -> srv   : "HTTPS" (request)
srv   -> cache : "cached · 5m" (response)
srv   -> db    : "cache miss" (write)

step "Scale to Cluster" badge=SOLUTION
explain "An edge load balancer spreads traffic across a 6-node stateless web cluster."
tip "Keep sessions in Redis so any instance can join or drain with zero downtime."
change + Added Load Balancer at the edge
change + Scaled Web Tier to 6 stateless nodes
change - Removed single-server bottleneck
kpi "DAILY USERS" "12M" info
kpi "WEB NODES" "6x" accent
kpi "CLUSTER LOAD" "58%" ok
note "RESULT" : Zero single point of failure | 3x burst headroom | Sub-40ms p95
node users [crowd]   "12M users"     at 0,1 tone=info
node lb    [gateway] "Load Balancer" at 2,1 tone=accent
node web   [cluster] "Web Tier"      at 5,1 tone=accent count=6 load=58% badge="6x nodes"
node cache [cache]   "Redis"         at 8,0 tone=ok load=34%
node db    [db]      "Postgres"      at 8,2 tone=ok load=38%
users -> lb    : "HTTPS" (request)
lb    -> web   : "round-robin" (request)
web   -> cache : "hit · 2ms" (response)
web   -> db    : "write TX" (write)
```
````

### Custom shapes, Lucide/SVG/Emoji icons & JS extension hooks

````markdown
```iso title="Custom 2.5D Shapes & Icons"
group custom "Custom Nodes" 2,0..6,3 color="#7c3aed"
node launch [custom] "Launchpad"    at 0,1 shape=pill     icon="emoji:🚀" color="#ec4899" badge="custom"
node gpu    [custom] "H100 Pod"     at 3,1 shape=tall     icon="cpu"      color="#7c3aed" load=78%
node pool   [custom] "Worker Stack" at 5,0 shape=stack    icon="layers"   color="#0d9488" load=45%
node vault  [custom] "Vector Vault" at 5,3 shape=cylinder icon="svg:<circle cx='12' cy='12' r='7'/>" color="#d97706"
launch -> gpu   : "dispatch" (request)
gpu    -> pool  : "fan-out" (request)
gpu    -> vault : "embed" (write)
```
````

Register reusable icons or full custom 2.5D node renderers in JS:

```js
VZ.registerIsoIcon('my-bot', '<circle cx="12" cy="12" r="7"/><path d="M9 11h.01M15 11h.01"/>');
VZ.registerIsoKind('gpu-rack', (g, ctx) => {
  ctx.drawBlock({ shape: 'tall' });            // g is the node group; ctx.drawBlock(opts) draws on it
  ctx.drawIcon('cpu', ctx.cx, ctx.cy);         // drawIcon(spec, x, y, opts)
});
```

Both registration calls are safe at page start, before `vz-iso` loads: `core.js` queues them (`VZ.__pending`) and the engine replays them. The same holds for `VZ.registerMotion`, `VZ.registerMotionProp` and `VZ.registerMotionAction`.

### Step inherit / remove, z, via, curve, image

````markdown
```iso title="Scale out" step=2
step "Baseline"
node web [gateway] "Web" at 0,1
node api [service] "API" at 2,1 z=1
web -> api : "call" (request) via=1,0;2,0 curve
step "Add cache" inherit
node cache [cache] "Redis" at 2,3
node logo [image] "Logo" at 4,1 src="https://example.com/logo.png"
api -> cache : "read" (request)
remove web -> api
```
````

- `step "T" inherit` starts from the previous step; redeclare an id to override it, `remove <id>` or `remove a -> b` to drop it. `+/-/~` change lines are generated.
- `at x,y,z` raises a node on a pillar (also `z=` on groups); `via=x,y;x,y` routes an edge through waypoints, `curve` smooths it; `[image] src=` lays a picture on the top face.
- Jump around with `el.goto(2)` / `el.goto("Add cache")`, read `el.step` / `el.stepCount`, listen for `vz:iso-step` (`detail: {step, total, title}`), or set `step="2"`, `hash-steps` (URL hash), `tokens` (follow page theme tokens).
- Mistakes show in a `.vz-dsl-warn` panel; `VZ.parseIsoDSL(src).warnings` returns the same list.

### Shared assets: `VZ.assets` refs and `VZ.loadPack`

One reference string works in `icon=`/`src=` of `vz-motion`, `vz-iso` and your own canvas code: `lucide:cpu`, `stamp:qr`, `illust:doodle:coffee`, `pack:<name>/<id>` (the built-in `pack:everyday/<id>` needs no loading), `emoji:🚀`, `svg:<path/>`, an image URL, or `#dom-id`.

```js
await VZ.loadPack({
  name: 'office-props', license: 'CC0-1.0', source: 'https://example.com/pack',
  items: [{ id: 'printer', label: 'Printer', category: 'office',
            svg: '<svg viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="8" fill="currentColor"/></svg>' }],
});
const asset = await VZ.assets.resolve('pack:office-props/printer');   // { kind: 'svg', svg: '<svg …>' }
const img = await VZ.assets.toImage('lucide:printer', { color: '#2563eb', size: 48 });
```

Pack `license` is mandatory: CC0-1.0, MIT, Apache-2.0, CC-BY-4.0, OFL-1.1, ISC, BSD-2-Clause or BSD-3-Clause. Pass a URL instead of an object to fetch the JSON. Use `VZ.assets.list()`, `.prefixes()`, `.packs()` to browse.

### Everyday objects: the built-in `everyday` pack

The kit ships a pack of everyday objects from Vietnamese and world daily life (kitchen, home, office, transport, street food, festivals, health, nature), all drawn in one style on a `0 0 64 64` side view. No `VZ.loadPack()` is needed: `pack:everyday/<id>` (or the alias `everyday:<id>`) loads the pack on first use from the kit's own folder. In `vz-motion` an asset ref as `kind=` draws the object itself, standing on the floor at its real size next to the figure; `state <prop> <name>` swaps in one of the item's states. Search every object, its states and ready-to-paste lines in [`portal/assets.html`](../portal/assets.html).

```html
<vz-motion play="view" height="260" caption="Saturday morning at home">
  <script type="text/plain">
    dur: 7
    actor mom at -200 label="Mom" tone=info
    prop cooker kind=pack:everyday/rice-cooker at -60,30 label="Rice cooker"
    prop tv kind=everyday:television at 90 label="TV"
    prop phone kind=pack:everyday/smartphone at 190,30 label="Phone"
    0.3..1.6 : mom walk -> cooker
    1.6..3.6 : state cooker on "cooking..." (warn) keep
    2.4..4.2 : state tv on "morning news"
    4.2..5.6 : state phone ringing "ring ring" (bad)
    4.4..5.6 : mom walk -> phone
    5.6..6.8 : mom wave "Hello?"
  </script>
</vz-motion>
```

- `size=` (box side in world units), `w=` and `h=` override the item's own `scale`.
- A state name the item does not define, or a ref that does not resolve, is listed in the warning panel with the item's available states once the pack has loaded.
- The same refs work as `icon="pack:everyday/motorbike"` in `vz-iso` and as `<vz-prop kind="pack:everyday/television" state="on">` in `vz-scene`.

### Riding, sitting and aimed gestures

Pack items people use carry a `rig` (seat, grip, feet, and for some `passenger`, `pedal`, `occlude`, `wheels`,
`touch`; see `assets/packs/STYLE.md`). `mount` walks the actor to the seat and swings a leg over it; from then on the
hip, hands and feet stay pinned to the rig while `drive` (or a `tween` of x) moves the vehicle: it turns to the travel
direction, takes its `moving` state, spins its wheels and turns the pedals, and the rider leans with the acceleration.
Gestures with a target (`point`, `reach`, `grab`, `place`, `toss`, `type`, `eat`) send the hand to the target's real
point and height and turn the head toward it; the actor steps closer when it is out of reach.

Items are pictures when they can be: `grab everyday:banh-mi`, `grab "Banh mi" item=everyday:banh-mi`, `place -> buyer item=pack:everyday/parcel-box`, `toss -> api item=lucide:file` take any asset ref. A grab / place / toss text that exactly equals an everyday item id or tag (lowercase, accents folded, spaces to hyphens: "Banh mi", "pho", "coffee") uses that picture and keeps the text as a small label; `card` forces the text card (`grab "row #7" card`), and abstract text stays a card. The item sits at the hand (the item's rig `touch`, else its bottom centre), sized from its pack `scale` and clamped to 14..34 px; `state=on` picks a state (a coffee cup steams). `place -> prop` leaves it on the prop (rig `touch` or top surface) until a later `grab -> prop` takes it or an `eat -> prop` finishes it; `place -> actor` moves it into that hand; `toss` flies the real picture with a spin (text tosses keep the paper plane); `eat` with no target shrinks a carried food item bite by bite. `state shelf filled item=everyday:mooncake` draws an asset on a shelf. The text card stands in while the asset loads.

```motion play=view height=270 caption="Riding to the pho cart"
dur: 9
width: 620
actor minh at -290 label="Minh"
actor lan at -60 label="Lan" tone=info
prop bike kind=everyday:motorbike at -225
prop stool kind=everyday:plastic-stool at -40 z=1
prop pho kind=everyday:noodle-soup-bowl at -6,24 z=1
prop cart kind=everyday:street-food-cart at 230 label="Pho cart"
0.0..0.8 : lan sit -> stool
0.2..1.6 : minh mount bike
1.0..4.0 : lan eat -> pho
1.8..4.8 : drive bike -> 80 ease=io
5.0..6.2 : minh dismount -> 160
6.2..7.2 : minh grab -> cart "banh mi" (warn)
7.4..8.6 : minh point -> lan "for you!"
```

- `lan mount cyclo as passenger` takes the second seat; `ride lan -> bike` and `lan ride bike` are the same as `mount`.
- `lan dismount -> 140` gets off and walks on; `stand` gets off a seat. `lan drive -> 300` drives the vehicle Lan rides.
- `face=left` on a prop line starts it facing left; a car or bus (`occlude`) shows only the driver's head and shoulders.
- A prop without a rig still works (the rider sits on its top centre) and the warning panel names the missing rig;
  your own kinds take one with `VZ.registerMotionProp(kind, draw, { rig: { seat: [0, -40], grip: [24, -62] } })`.
- Colors come from the `--vz-pack-*` tokens, so objects follow all six themes. New items follow [`assets/packs/STYLE.md`](../assets/packs/STYLE.md) and are checked by `python3 bin/build-packs.py`.

### Acting: faces, lip-sync, gaits, two-person moves, effects, light, sets and a film camera

Every DSL scene acts like a 2D animated film; the six presets stay exactly as they were.

- **Faces**: an open head with eyes, brows and a mouth, automatic blinks, eyes that follow the aim or partner.
  `face lan happy 0.8` (neutral, happy, sad, angry, surprised, scared, thinking, tired, love, laugh, cry, sleepy,
  confused) holds after its beat; verbs bring their own (celebrate laughs, shrug is confused, think is thinking).
  `actor lan ... face=none` (or the header `face: none`) keeps the solid ink head; `skin="#f5c9a0"` colours the face.
- **Lip-sync**: `say "..."` moves the mouth through Rhubarb Lip Sync's nine shapes (A-H, X) from the text, with
  Vietnamese diacritics folded first; `lipsync=<url>` takes a Rhubarb JSON for exact timing. The bubble types the
  text out (`typewriter=off` on a beat, or `no-typewriter` on the element). `say -> minh` / `talk -> minh`: the
  listener turns, looks and nods.
- **Locomotion**: `run -> 60`, `sneak`, `tiptoe`, `limp`, `march`, `hop`, `skip`, `trudge`, or `walk -> 60 gait=run`;
  `jump -> bench` (crouch, arc, landing squash), `climb -> platform`, `fall [forward]`, `getup`, `kneel`, `lie`,
  `sit-floor`. The planted foot never slides.
- **Two people**: `lan handshake minh`, `hug`, `high-five`, `bow`, `push`, `pull`, `dance`, `wave -> minh back`,
  `give -> minh`, `take -> minh`, `lan carry crate -> 200 with=minh`. Both step to their places and face each other.
- **Principles**: anticipation, follow-through, squash and stretch, arcs, slow in and out and idle fidgets apply on
  their own; `exaggerate: 1.5` scales them, `principles: off` or `no-principles` turns them off.
- **Effects**: `fx rain|snow|wind|fog` fill the view; `fx steam on bowl`, `fx fire at 40`, `fx confetti at 0,110`,
  `fx sweat on lan` (and hearts, zzz, anger-vein, question, exclamation) sit at an anchor.
- **Light and sets**: `time dusk`, `3.0..4.5 : time night`; `light lamp on` makes lamps, lanterns and screens glow;
  `set hanoi-old-quarter-street time=night` draws a sets-pack background with parallax, `5.0 : set park` crossfades.
- **Camera and sound**: `camera follow lan zoom=1.3`, `camera closeup lan`, `camera shake 6`, `camera letterbox`;
  `sfx "door-knock" at 2.5` and the `say` lines are listed in `el.cues` for subtitles and audio in a host page.

```motion play=view height=280 caption="Rain at night: a lamp glows, pho steams, the camera cuts to a close-up"
dur: 9
width: 460
set hanoi-old-quarter-street time=night
fx rain
actor lan at -200 label="Lan" skin="#f5c9a0"
actor tu at 150 face=left label="Uncle Tu" hat
prop lamp kind=everyday:street-lamp at -70 size=118
prop cart kind=everyday:street-food-cart at 170 size=96
prop bowl kind=everyday:noodle-soup-bowl at 105,40 size=20 on
light lamp on
fx steam on bowl
0.0..2.4 : lan run -> 20
2.6..4.6 : lan say -> tu "One bowl of pho, please!"
4.8..6.4 : tu say -> lan "Coming right up!" (ok)
6.6..8.8 : camera closeup lan
6.8..7.6 : face lan love
```

## 3. Animated Code Evolution (`vz-magic-code`)

````markdown
```magic-code js title="OrderService.js"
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
```
````

## 4. Interactive State Machine (`vz-fsm`), Git History (`vz-git`) & Sankey Flow (`vz-sankey`)

````markdown
```fsm title="Checkout Payment Lifecycle"
state Idle (initial)
state Authorizing (info)
state Paid (ok, final)
state Failed (bad)
Idle -> Authorizing : SUBMIT
Authorizing -> Paid : CAPTURE (ok)
Authorizing -> Failed : DECLINE (bad)
Failed -> Authorizing : RETRY (warn)
```

```git title="Release Branch History"
branch main
commit "init repo" tag="v0.1.0"
branch feat/outbox
commit "add outbox table"
checkout main
commit "hotfix timeout"
merge feat/outbox "merge outbox" tag="v0.2.0"
```

```sankey title="Monthly Traffic & Conversion" unit="k"
Organic  -> Signups : 42 (accent)
Referral -> Signups : 18 (info)
Signups  -> Active  : 38 (ok)
Signups  -> Churned : 22 (muted)
Active   -> Paid    : 14 (ok)
Active   -> Free    : 24 (info)
```
````

## 5. Interactive Roadmap (`vz-roadmap`), Binary Packet (`vz-packet`), Syntax Railroad (`vz-railroad`) & Algo Stepper (`vz-algo`)

````markdown
```roadmap title="Backend Engineer Path" storage="backend-path"
- Foundations (accent)
  - HTTP & DNS [done] | Request lifecycle, TLS
  - Linux & Networking [done] | Sockets, TCP/IP
- Data & Scale (ok)
  - Postgres Indexing [learning] | B-Tree, partial indexes
  - Transactional Outbox | Reliable async events
```

```packet bits=32 title="TCP Header"
0-15:    Source Port (info)
16-31:   Destination Port (info)
32-63:   Sequence Number (accent)
64-95:   Acknowledgment Number (accent)
96-99:   Offset (muted)
100-105: Reserved (muted)
106-111: Flags SYN/ACK (warn)
112-127: Window Size (ok)
```

```railroad title="SQL SELECT"
"SELECT" ( "DISTINCT" )? column ( "," column )* "FROM" table ( "WHERE" expr )?
```

```algo title="Binary Search (target = 23)"
type: array
step "Check midpoint"  : [2, 5, 8, 12, 16, 23, 38] | hi=3 | ptr=L:0,M:3,R:6 | note="12 < 23 -> right"
step "Match found!"    : [2, 5, 8, 12, 16, 23, 38] | dim=0,1,2,3 | ok=5 | ptr=M:5 | note="Found in 2 steps"
```
````
