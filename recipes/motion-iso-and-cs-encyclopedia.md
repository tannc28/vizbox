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
  ctx.drawBlock(g, ctx.cx, ctx.cy, { shape: 'tall', tone: ctx.tone });
  ctx.drawIcon(g, ctx.cx, ctx.cy, 'cpu', ctx.tone.glyph);
});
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
