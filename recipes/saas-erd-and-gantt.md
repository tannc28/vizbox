# Recipe: SaaS Database ERD, Roadmap Gantt & Kanban Board

Zero-dependency SVG and CSS primitives for product specs, architecture RFCs, and planning artifacts — works offline over `file://` and exports cleanly to standalone SVG or 2x Retina PNG.

## Relational Database ERD (`<vz-erd>`)

```html
<vz-erd title="SaaS Billing Schema" exportable>
  <script type="text/plain">
    table workspaces (info)
      id uuid PK
      slug varchar(32) UQ
      plan text
    table subscriptions (accent)
      id uuid PK
      workspace_id uuid FK
      seats int
      status varchar(16)
    table invoices (ok)
      id uuid PK
      sub_id uuid FK
      amount_cents bigint
    workspaces.id 1:N subscriptions.workspace_id : "owns"
    subscriptions.id 1:N invoices.sub_id : "bills"
  </script>
</vz-erd>
```

## Project Roadmap Gantt (`<vz-gantt>`)

```html
<vz-gantt today="W2" exportable>
  <script type="text/plain">
    group Platform
      Core Runtime    | W1..W2 | 100% | ok
      CLI & MCP Tools | W1..W3 | 100% | accent
    group Launch
      Docs & Recipes  | W2..W4 | 85%  | info
      v0.1.0 Release  | W4 | milestone | warn | npm
  </script>
</vz-gantt>
```

## Responsive Kanban Board (`<vz-board>`)

```html
<vz-board cols="3" compact>
  <script type="text/plain">
    col Exploring (muted)
      - WASM SQL plugin | idea | Research
    col In Progress (accent)
      - GitMCP & Context7 | accent | AI Docs
    col Ready (ok)
      - 56 On-Demand Tools | ok | v0.1.0
  </script>
</vz-board>
```
