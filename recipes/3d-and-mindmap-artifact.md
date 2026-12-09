# Recipe: On-Demand Three.js 3D & Interactive Mindmap Artifact

Drop `<script src="https://cdn.jsdelivr.net/npm/vizbox@0.1.0/core.js" defer></script>` into any custom HTML page or AI artifact to render interactive Three.js WebGL 3D scenes (`layers`, `surface`, `globe`, `model`) and collapsible vector mindmaps in ~10 lines of declarative DSL — zero bundler, zero `eval`, automatic interactive vector fallback offline.

## 3D Architecture Stack (`<vz-3d type="layers">`)

```html
<vz-3d type="layers" height="320" title="AI Agent Runtime (Drag to Orbit)">
  <script type="text/plain">
    layer Client (info)    : Web Artifact, CLI
    layer Agent  (accent)  : Router, LLM Engine, Tools
    layer Memory (ok)      : Vector DB, Postgres
    link Web Artifact -> Router (info)
    link LLM Engine -> Vector DB (ok)
  </script>
</vz-3d>
```

## 3D Math Surface (`<vz-3d type="surface">`)

```html
<vz-3d type="surface" height="300" title="Loss Landscape z = cos(r) * exp(-0.18*r)">
  <script type="text/plain">
    fn: cos(r) * exp(-0.18 * r)
    range: -3.2..3.2
  </script>
</vz-3d>
```

## Collapsible Vector Mindmap (`<vz-mindmap>`)

```html
<vz-mindmap layout="both" exportable>
  <script type="text/plain">
    System Architecture
      - Edge Layer (info)
        - CDN Cache
        - Rate Limiter
      - Core API (accent)
        - Auth & Policy
        - Outbox Relay
      - Data Plane (ok)
        - Postgres Primary
        - !Cold Archive
  </script>
</vz-mindmap>
```
