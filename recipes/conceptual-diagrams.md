# Conceptual Diagrams (`<dk-diagram>`)

Seven ready-made editorial diagrams in clean or hand-drawn `sketch` style. Works in both Markdown fences (` ```diagram `) and raw HTML (`<dk-diagram>`).

## Cycle Loop

```diagram
type: cycle
style: sketch
items:
  - Observe | Collect real traces
  - Explain | Sketch the mechanism
  - Build | Ship minimal fix
  - Verify | Check in browser
```

## Iceberg

```diagram
type: iceberg
style: sketch
above:
  - API latency spike
  - Customer ticket
below:
  - Missing index on tenant_id
  - Unbounded retry loop
  - Connection pool saturation
```

## 2x2 Quadrant

```diagram
type: quadrant
x: Effort ->
y: Impact ->
quadrants: Quick wins | Big bets | Fill-ins | Avoid
items:
  - Cache hot keys | 20, 82 | accent
  - Rewrite parser | 78, 86 | ok
  - Polish tooltip | 22, 28 | muted
  - Custom ORM | 84, 18 | bad
```

## Pyramid, Funnel, Venn & Scale

```html
<dk-diagram type="pyramid" style="sketch">
  E2E visual check | Slowest, highest confidence
  Integration tests | Real boundaries
  Unit tests | Fast pure logic
</dk-diagram>

<dk-diagram type="funnel" style="clean">
  Visited portal | 10000
  Copied snippet | 3200
  Exported SVG | 980
  Embedded core.js | 420
</dk-diagram>

<dk-diagram type="venn" style="sketch">
  Authors | Zero lock-in
  AI Agents | Compact DSL
  Readers | Crisp visuals
  center: docs-kit v1
</dk-diagram>

<dk-diagram type="scale" style="sketch" tilt="left">
  left: Runtime flexibility | Theme sync, live sandboxes
  right: Static HTML bake | Zero JS, offline archive
</dk-diagram>
```
