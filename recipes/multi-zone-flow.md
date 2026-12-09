# Recipe: Multi-Zone Architecture Flow with Return Loop

````markdown
```flow static ortho caption="Distributed checkout pipeline with transactional outbox & webhook loop"
zone edge "Edge & Client" tone=info
  web [user] "Web App" : Sends Idempotency-Key
  gw [service] "API Gateway" : Auth & rate limits
zone core "Order Cluster" tone=accent
  api [service] "Order Service" : Validates & commits TX
  db [db] "Postgres" : orders + outbox_events
  relay [warn] "Outbox Relay" : Publishes async events

web -> gw : "1. POST /orders"
gw -> api : "2. Forward" (info)
api -> db : "3. Single TX" (ok)
db -> relay : "4. Stream outbox" (warn, dashed)
relay -> web : "5. Order confirmed" (ok, dashed, back)
```
````
