# VizBox Remote Streamable HTTP MCP Server (Cloudflare Workers)

Zero-dependency, zero-cold-start **Remote MCP Server** (`POST /mcp`) + edge **`/llms.txt`** mirror for **Cloud AI clients** (Claude.ai web/mobile Custom Connectors, ChatGPT Remote MCP, Anthropic API `mcp_servers`, OpenAI Responses API, Cursor, Windsurf, VS Code).

Runs completely free on the **Cloudflare Workers Free Tier** (100,000 requests/day).

## Deploy in 2 Commands

```bash
# 1. Regenerate worker/catalog.mjs from VizBox source headers & VERSION
python3 bin/build-llms.py

# 2. Deploy to Cloudflare Workers (free)
cd worker && npx wrangler deploy
```

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| `POST /mcp` | Stateless Streamable HTTP JSON-RPC 2.0 MCP endpoint (`list_tools`, `get_tool_docs`, `get_pack`, `list_illustrations`, `scaffold_page`, `studio_url`, resources & prompts) |
| `GET /llms.txt` | Progressive 3 KB AI router (CORS-enabled) |
| `GET /llms/:pack.txt` | Focused pack (`illustrate`, `flow`, `web`, `interactive`, `data`, `shells`) |
| `GET /llms-full.txt` | Complete single-URL reference |
| `GET /.well-known/mcp.json` | Machine-readable MCP discovery manifest |
| `GET /health` | Version & tool count metadata |
