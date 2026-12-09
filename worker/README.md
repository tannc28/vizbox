# VizBox Private Self-Hosted Remote MCP Server (Cloudflare Workers)

Zero-dependency, zero-cold-start **Private Remote MCP Server** (`POST /mcp`) + `/llms.txt` mirror that you can deploy on your own **Cloudflare Workers Free Tier** (100,000 requests/day hard cap — zero overage charges).

> **Don't want to host anything yourself?**
> You do **not** need a Cloudflare Worker to use VizBox with AI:
> - **Local IDE / CLI agents** (Claude Code, Cursor, Windsurf, VS Code, Antigravity): run `npx -y vizbox mcp` locally (0 external servers).
> - **Cloud AIs (Claude.ai, ChatGPT, APIs) for free with zero hosting**: connect to **GitMCP** (`https://gitmcp.io/tannc28/vizbox`) or **Upstash Context7** (`https://mcp.context7.com/mcp`, indexed via `context7.json`).

---

## Security Model (Private by Default · Fail-Closed)

This Worker is **locked down by default** so nobody else can use your Cloudflare quota:

1. **Private auth required**: unless `VIZBOX_PUBLIC="true"` is explicitly set, every protected route (`/mcp`, `/llms*.txt`, `/AGENTS.md`, `/.well-known/mcp.json`) requires `Authorization: Bearer <VIZBOX_API_KEY>` or `X-API-Key: <VIZBOX_API_KEY>` (constant-time comparison).
2. **Fail-closed safety**: if deployed before `VIZBOX_API_KEY` is set, protected routes return `503 Service Unavailable` instead of running open.
3. **Built-in abuse guards**:
   - Hard **64 KB** request body limit (`413 Payload Too Large`).
   - Max **10** JSON-RPC batch items per request (`400 Bad Request`).
   - Per-IP isolate burst rate limiter (`VIZBOX_RATE_LIMIT`, default `60` req/min, returns `429` + `Retry-After`) with zero KV writes.
   - `Cache-Control: no-store` on all private responses.

## Deploy Your Own Private Remote MCP

```bash
# 1. Regenerate worker/catalog.mjs from VizBox source headers & VERSION
python3 bin/build-llms.py

# 2. Deploy to your own Cloudflare account
cd worker && npx wrangler deploy

# 3. Set your private API key (paste any long random token)
npx wrangler secret put VIZBOX_API_KEY
```

Then configure your Cloud AI / MCP client with header `Authorization: Bearer <YOUR_KEY>` pointing at `https://<your-worker>.workers.dev/mcp`.

> **If you ever opt into a public mirror (`VIZBOX_PUBLIC = "true"`):** deploy it on a dedicated free Cloudflare account (no credit card attached) and put a **Cloudflare Free WAF Rate Limiting Rule** in front of the domain so abusive traffic is blocked at the WAF layer before consuming your 100k/day Worker quota.

## Endpoints

| Endpoint | Auth (Private Mode) | Purpose |
| --- | --- | --- |
| `POST /mcp` | Bearer / `X-API-Key` | Stateless Streamable HTTP JSON-RPC 2.0 MCP (`list_tools`, `get_tool_docs`, `get_pack`, `list_illustrations`, `scaffold_page`, `studio_url`, resources & prompts) |
| `GET /llms.txt` | Bearer / `X-API-Key` | Progressive 3 KB AI router |
| `GET /llms/:pack.txt` | Bearer / `X-API-Key` | Focused pack (`illustrate`, `flow`, `web`, `interactive`, `data`, `shells`) |
| `GET /llms-full.txt` | Bearer / `X-API-Key` | Complete single-URL reference |
| `GET /.well-known/mcp.json` | Bearer / `X-API-Key` | Machine-readable MCP discovery manifest |
| `GET /health` | None (minimal) | `{ ok, name, version, transport, mode, configured }` |
