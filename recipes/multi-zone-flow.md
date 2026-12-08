# Recipe: Multi-Zone Architecture Flow with Return Loop

````markdown
```flow static ortho caption="Edge-to-Center event pipeline with compensation loop"
zone edge "Edge Site" tone=info
  gate [device] "QR Gate" : Scans ticket + sensor count
  agent [service] "Edge Agent" : Buffers offline bursts
zone center "Center Cloud" tone=accent
  api [service] "Ticket API" : Reconciles session
  db [db] "Postgres" : Stores group_session
  alert [warn] "Orchestrator" : Mismatch alerts

gate -> agent : "1. scan + pass"
agent -> api : "2. HTTPS / Kafka" (info)
api -> db : "3. Save" (ok)
api -> alert : "4. diff > 0" (warn, dashed)
alert -> gate : "Cancel on recount" (bad, dashed, back)
```
````
