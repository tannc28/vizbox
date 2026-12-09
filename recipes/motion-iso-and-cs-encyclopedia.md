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

## 2. 2.5D Isometric Cloud Architecture (`vz-iso`)

````markdown
```iso title="CloudEdge VPC Architecture"
group edge "Edge Network" 0,0..1,2 tone=info
group vpc  "Cloud VPC"    2,0..4,2 tone=accent
node web [client]  "Web App"    at 0,1 tone=info
node gw  [gateway] "API Gate"   at 2,1 tone=accent
node api [service] "Order API"  at 3,0 tone=accent
node q   [queue]   "Kafka"      at 3,2 tone=warn
node db  [db]      "Postgres"   at 4,1 tone=ok
web -> gw  : "HTTPS" (info)
gw  -> api : "gRPC" (accent)
api -> db  : "TX" (ok)
api -> q   : "Events" (warn, dashed)
```
````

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
