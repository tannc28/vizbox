/**
 * VizBox Private Self-Hosted Remote MCP Server (Streamable HTTP JSON-RPC 2.0) & llms.txt API.
 * Deploy FREE on your own Cloudflare Workers account (private-by-default, zero npm dependencies).
 *
 * Security model (Private by Default / Fail-Closed):
 *   - Requires `VIZBOX_API_KEY` secret (`npx wrangler secret put VIZBOX_API_KEY`).
 *   - Clients pass `Authorization: Bearer <VIZBOX_API_KEY>` (or `X-API-Key: <VIZBOX_API_KEY>`).
 *   - If `VIZBOX_API_KEY` is unset and `VIZBOX_PUBLIC` is not `"true"`, every protected route returns 503.
 *   - Hardened with 64 KB payload cap (413), max 10 batch items (400), and per-IP burst rate limiting (429).
 *
 * Need a zero-server public remote MCP without touching your Cloudflare account?
 *   - GitMCP:   https://gitmcp.io/tannc28/vizbox  (free hosted MCP reading VizBox's llms.txt from GitHub)
 *   - Context7: https://mcp.context7.com/mcp      (free hosted docs MCP via context7.json)
 *
 * Endpoints:
 *   POST /mcp                  — Stateless Streamable HTTP JSON-RPC 2.0 MCP server
 *   GET  /llms.txt             — Progressive 3 KB AI router
 *   GET  /llms/:pack.txt       — Topic pack (illustrate, flow, web, interactive, data, shells)
 *   GET  /llms-full.txt        — Complete single-URL reference
 *   GET  /AGENTS.md            — Authoring guide & decision tree
 *   GET  /.well-known/mcp.json — Machine-readable discovery document
 *   GET  /health               — Minimal health & mode status (no secrets exposed)
 */
import { CATALOG } from './catalog.mjs';

const PROTOCOL_VERSION = '2025-03-26';
const FALLBACK_PROTOCOL = '2024-11-05';
const MAX_BODY_BYTES = 65536;   // 64 KB hard payload guard
const MAX_BATCH_SIZE = 10;      // prevent JSON-RPC batch amplification
const DEFAULT_RATE_LIMIT = 60;  // requests per 60s window per IP per isolate
const RATE_WINDOW_MS = 60_000;
const VALID_STUDIO_MODES = new Set([
  'scene', 'illust', 'diagram', 'flow', 'mindmap', '3d', 'gantt', 'erd', 'board', 'api', 'schema', 'kpi', 'tree',
]);

const BASE_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, X-API-Key, Mcp-Session-Id, MCP-Protocol-Version',
  'Access-Control-Max-Age': '86400',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const rateBuckets = new Map();

function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a));
  const bb = enc.encode(String(b));
  const len = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < len; i++) diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

function checkRateLimit(request, env) {
  const rawLimit = env?.VIZBOX_RATE_LIMIT;
  const limit = rawLimit === undefined || rawLimit === '' ? DEFAULT_RATE_LIMIT : Number(rawLimit);
  if (!Number.isFinite(limit) || limit <= 0) return { ok: true };

  const ip = request.headers.get('CF-Connecting-IP')
    || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
    || 'local';
  const now = Date.now();

  // Opportunistic prune so long-lived isolates stay bounded in memory
  if (rateBuckets.size > 2048) {
    for (const [k, v] of rateBuckets) if (now - v.start >= RATE_WINDOW_MS) rateBuckets.delete(k);
  }

  let bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.start >= RATE_WINDOW_MS) {
    bucket = { start: now, count: 1 };
    rateBuckets.set(ip, bucket);
    return { ok: true };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.start + RATE_WINDOW_MS - now) / 1000));
    return { ok: false, retryAfter };
  }
  return { ok: true };
}

function extractToken(request) {
  const auth = request.headers.get('Authorization') || '';
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim();
  const headerKey = request.headers.get('X-API-Key');
  return headerKey ? headerKey.trim() : '';
}

function jsonResp(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...BASE_HEADERS,
      ...extra,
    },
  });
}

function textResp(body, status = 200, contentType = 'text/plain; charset=utf-8', cacheControl = 'no-store') {
  return new Response(body, {
    status,
    headers: { 'Content-Type': contentType, 'Cache-Control': cacheControl, ...BASE_HEADERS },
  });
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function encodeStudioHash(payloadObj) {
  const bytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  if (typeof CompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const buf = await new Response(stream).arrayBuffer();
    return `#s=${bytesToBase64Url(new Uint8Array(buf))}`;
  }
  return `#s=u.${bytesToBase64Url(bytes)}`;
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function scaffoldPage({ shell = 'artifact', title = 'Untitled Visual Artifact', theme = 'light' } = {}) {
  const cdn = CATALOG.cdn;
  const s = String(shell || 'artifact').toLowerCase();
  const safeTitle = escHtml(title);
  const safeTheme = ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'].includes(theme) ? theme : 'light';

  if (s === 'artifact' || s === 'headless') {
    return `<!doctype html>
<html lang="en" data-theme="${safeTheme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<script src="${cdn}/core.js" defer></script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.6 var(--vz-sans, system-ui, sans-serif); background: var(--vz-bg, #fff); color: var(--vz-ink, #111); }
  .artifact { max-width: 1120px; margin: 0 auto; padding: 2rem 1.25rem 4rem; display: grid; gap: 1.25rem; }
  .panel { background: var(--vz-surface, #f8f8f7); border: 1px solid var(--vz-line, #e7e7e3); border-radius: 12px; padding: 1.25rem; }
</style>
</head>
<body>
<main class="artifact">
  <header style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
    <h1 style="margin:0;font-size:1.75rem">${safeTitle}</h1>
    <button type="button" class="vz-btn" onclick="window.VZ?.cycleTheme()">Switch theme</button>
  </header>
  <section class="panel">
    <vz-flow route="ortho">
      <script type="text/plain">
        zone client "Client" tone=info
          app [user] "Web App" : Interactive UI
        zone cloud "Cloud" tone=accent
          api [service] "API Gateway" : Auth & routing
          db [db] "Postgres" : Persistent state
        app -> api : "HTTPS"
        api -> db : "Query" (ok)
      </script>
    </vz-flow>
  </section>
</main>
</body>
</html>
`;
  }

  const validShells = new Set(['doc', 'blog', 'magazine', 'slides', 'bento', 'none']);
  const picked = validShells.has(s) ? s : 'doc';
  return `<!doctype html>
<html lang="en" data-theme="${safeTheme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<script src="${cdn}/page.js" data-shell="${picked}"></script>
</head>
<body>
<script type="text/markdown">
# ${title}

> [!TIP]
> Powered by VizBox v${CATALOG.version} (\`data-shell="${picked}"\`). Replace this block with your content and any of the 56 \`<vz-*>\` tools.

\`\`\`flow static ortho
zone edge "Client" tone=info
  web [user] "Browser" : Requests data
zone core "Backend" tone=accent
  api [service] "API Service" : Processes logic
  db [db] "Postgres" : Stores records
web -> api : "1. Request"
api -> db : "2. Persist" (ok)
\`\`\`
</script>
</body>
</html>
`;
}

const TOOL_DEFS = [
  {
    name: 'list_tools',
    description: 'List VizBox <vz-*> on-demand visual web components (56 tools across illustrate/3D, flow, web, interactive, data). Filter by category or keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['all', 'illustrate', 'flow', 'web', 'interactive', 'data'] },
        query: { type: 'string', description: 'Optional keyword filter (e.g. "3d", "mindmap", "gantt", "erd", "api", "chart").' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_tool_docs',
    description: 'Return exact attributes, Markdown fence syntax, and compact DSL docs for one or more VizBox tools (e.g. "vz-3d", "vz-flow", "vz-mindmap", "vz-erd", "vz-gantt").',
    inputSchema: {
      type: 'object',
      properties: {
        tool: { type: 'string', description: 'Tool tag or stem (e.g. "vz-3d", "flow", "mindmap", "api").' },
      },
      required: ['tool'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_pack',
    description: 'Fetch a progressive VizBox AI context pack (llms router, agents guide, shells, illustrate, flow, web, interactive, data) to minimize token usage.',
    inputSchema: {
      type: 'object',
      properties: {
        pack: { type: 'string', enum: ['llms', 'agents', 'shells', 'illustrate', 'flow', 'web', 'interactive', 'data'] },
      },
      required: ['pack'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_illustrations',
    description: 'Search VizBox studio vector illustrations (46 offline CC0/MIT SVGs: doodle:*, human:*, spot:*, plus 300+ CDN flowbite:* & gitlab:* scenes).',
    inputSchema: {
      type: 'object',
      properties: {
        pack: { type: 'string', enum: ['all', 'doodle', 'human', 'spot', 'flowbite', 'gitlab'] },
        query: { type: 'string', description: 'Optional keyword filter.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'scaffold_page',
    description: 'Generate a ready-to-use single-file HTML starter wired to VizBox CDN (headless artifact mode with 0% CSS lock-in, or instant page shells: doc, blog, magazine, slides, bento, none).',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        shell: { type: 'string', enum: ['artifact', 'headless', 'doc', 'blog', 'magazine', 'slides', 'bento', 'none'] },
        theme: { type: 'string', enum: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'] },
      },
      required: ['title'],
      additionalProperties: false,
    },
  },
  {
    name: 'studio_url',
    description: 'Compress a VizBox DSL payload into a zero-backend shareable Visual Studio URL (portal/builder.html#s=...) for live interactive preview and SVG/2x PNG export.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: [...VALID_STUDIO_MODES] },
        source: { type: 'string', description: 'Compact DSL source text.' },
        style: { type: 'string', enum: ['clean', 'sketch'] },
        theme: { type: 'string', enum: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'] },
      },
      required: ['mode', 'source'],
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  { uri: 'vz://llms', name: 'VizBox llms.txt Router', mimeType: 'text/markdown', description: 'Compact 3 KB decision router linking to focused topic packs.' },
  { uri: 'vz://agents', name: 'VizBox Authoring Guide (AGENTS.md)', mimeType: 'text/markdown', description: 'Decision tree, headless vs shell modes, compact DSL rules.' },
  ...['illustrate', 'flow', 'web', 'interactive', 'data', 'shells'].map(p => ({
    uri: `vz://pack/${p}`,
    name: `VizBox Pack: ${p}`,
    mimeType: 'text/markdown',
    description: `Focused documentation pack for ${p} components.`,
  })),
];

const PROMPTS = [
  {
    name: 'create-artifact',
    description: 'Build a fast, zero-lock-in custom interactive HTML AI artifact using headless VizBox core.js.',
    arguments: [{ name: 'topic', description: 'Topic or concept to visualize', required: true }],
  },
  {
    name: 'create-doc',
    description: 'Build a single-file technical design doc or RFC using VizBox page.js (data-shell="doc").',
    arguments: [{ name: 'topic', description: 'Technical subject', required: true }],
  },
  {
    name: 'create-explainer',
    description: 'Build an interactive visual explainer with 3D scenes, flows, editorial characters, or zero-JS simulators.',
    arguments: [{ name: 'topic', description: 'Concept to explain', required: true }],
  },
];

async function callTool(name, args = {}) {
  if (name === 'list_tools') {
    const cat = String(args.category || 'all').toLowerCase();
    const q = String(args.query || '').toLowerCase().trim();
    const items = CATALOG.tools.filter(t => {
      if (cat !== 'all' && t.category !== cat) return false;
      if (q && !`${t.tag} ${t.category} ${t.summary}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ version: CATALOG.version, cdn: CATALOG.cdn, count: items.length, tools: items }, null, 2),
      }],
    };
  }
  if (name === 'get_tool_docs') {
    const raw = String(args.tool || '').toLowerCase().replace(/^<|>$/g, '').trim();
    const norm = raw.startsWith('vz-') ? raw : `vz-${raw}`;
    const hit = CATALOG.tools.find(t => t.tag === norm || t.stem === raw || t.tag === raw);
    if (!hit) {
      throw new Error(`Unknown VizBox tool "${args.tool}". Call list_tools to see all available <vz-*> tags.`);
    }
    return { content: [{ type: 'text', text: `# <${hit.tag}> (${hit.category})\n\n${hit.docs}` }] };
  }
  if (name === 'get_pack') {
    const p = String(args.pack || 'llms').toLowerCase();
    const text = CATALOG.packs[p];
    if (!text) throw new Error(`Unknown pack "${p}".`);
    return { content: [{ type: 'text', text }] };
  }
  if (name === 'list_illustrations') {
    const pack = String(args.pack || 'all').toLowerCase();
    const q = String(args.query || '').toLowerCase().trim();
    const items = CATALOG.illustrations.filter(it => {
      if (pack !== 'all' && it.pack !== pack) return false;
      if (q && !`${it.id} ${it.label} ${it.pack}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return { content: [{ type: 'text', text: JSON.stringify({ count: items.length, illustrations: items }, null, 2) }] };
  }
  if (name === 'scaffold_page') {
    const html = scaffoldPage(args);
    return { content: [{ type: 'text', text: html }] };
  }
  if (name === 'studio_url') {
    const mode = String(args.mode || 'scene').toLowerCase();
    if (!VALID_STUDIO_MODES.has(mode)) throw new Error(`Invalid studio mode "${args.mode}".`);
    const payload = { mode, src: String(args.source || '') };
    if (args.style) payload.style = args.style;
    if (args.theme) payload.theme = args.theme;
    const hash = await encodeStudioHash(payload);
    const url = `${CATALOG.pages}/portal/builder.html${hash}`;
    return { content: [{ type: 'text', text: JSON.stringify({ url, hash, mode, bytes: hash.length }, null, 2) }] };
  }
  throw new Error(`Unknown tool "${name}".`);
}

async function handleRpc(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' } };
  }
  const { id, method, params } = msg;
  // Notifications have no id and expect no JSON-RPC response body (HTTP 202)
  if (id === undefined || id === null) {
    if (method === 'notifications/initialized' || method === 'notifications/cancelled') return null;
  }
  try {
    if (method === 'initialize') {
      const reqVer = params?.protocolVersion;
      const protocolVersion = reqVer === FALLBACK_PROTOCOL ? FALLBACK_PROTOCOL : PROTOCOL_VERSION;
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: { tools: {}, resources: {}, prompts: {} },
          serverInfo: { name: 'vizbox', version: CATALOG.version },
          instructions: `Remote VizBox v${CATALOG.version} MCP Server. Drop <script src="${CATALOG.cdn}/core.js" defer></script> for headless zero-lock-in AI artifacts or page.js for instant shells. Call list_tools / get_tool_docs / scaffold_page / studio_url to author rich visuals in ~10 lines of DSL.`,
        },
      };
    }
    if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
    if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOL_DEFS } };
    if (method === 'tools/call') {
      const res = await callTool(params?.name, params?.arguments || {});
      return { jsonrpc: '2.0', id, result: res };
    }
    if (method === 'resources/list') return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
    if (method === 'resources/read') {
      const uri = String(params?.uri || '');
      let text = null;
      if (uri === 'vz://llms') text = CATALOG.packs.llms;
      else if (uri === 'vz://agents') text = CATALOG.packs.agents;
      else if (uri.startsWith('vz://pack/')) text = CATALOG.packs[uri.slice('vz://pack/'.length)];
      if (!text) return { jsonrpc: '2.0', id, error: { code: -32002, message: `Unknown resource: ${uri}` } };
      return { jsonrpc: '2.0', id, result: { contents: [{ uri, mimeType: 'text/markdown', text }] } };
    }
    if (method === 'prompts/list') return { jsonrpc: '2.0', id, result: { prompts: PROMPTS } };
    if (method === 'prompts/get') {
      const pName = params?.name;
      const topic = params?.arguments?.topic || 'Distributed Systems';
      const prompt = PROMPTS.find(p => p.name === pName);
      if (!prompt) return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown prompt: ${pName}` } };
      const text = pName === 'create-artifact'
        ? `Create a fast, custom interactive single-file HTML AI artifact about "${topic}" using headless VizBox v${CATALOG.version} (<script src="${CATALOG.cdn}/core.js" defer></script>). Design freely around <vz-*> tools (0% CSS lock-in via @layer vz.*). Call list_tools and get_tool_docs for exact DSL syntax.`
        : pName === 'create-doc'
          ? `Create a concise single-file technical design doc about "${topic}" using VizBox v${CATALOG.version} (<script src="${CATALOG.cdn}/page.js" data-shell="doc"></script>) with <vz-flow>, <vz-api>, <vz-erd>, and <vz-tabs>.`
          : `Create an engaging interactive explainer about "${topic}" using VizBox v${CATALOG.version} combining <vz-3d>, <vz-scene>, <vz-mindmap>, or <vz-state> sliders.`;
      return { jsonrpc: '2.0', id, result: { description: prompt.description, messages: [{ role: 'user', content: { type: 'text', text } }] } };
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  } catch (err) {
    return { jsonrpc: '2.0', id, error: { code: -32602, message: err?.message || String(err) } };
  }
}

export default {
  async fetch(request, env = {}) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: BASE_HEADERS });

    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    const isPublic = String(env?.VIZBOX_PUBLIC || '').toLowerCase() === 'true';
    const expectedKey = String(env?.VIZBOX_API_KEY || '').trim();
    const mode = isPublic ? 'public' : 'private';

    // Minimal health check (never leaks secrets or catalog contents)
    if (p === '/health' || p === '/') {
      return jsonResp({
        ok: true,
        name: 'vizbox',
        version: CATALOG.version,
        transport: 'streamable-http',
        mode,
        configured: isPublic || Boolean(expectedKey),
      });
    }

    // Per-IP isolate burst guard before doing any work
    const rl = checkRateLimit(request, env);
    if (!rl.ok) {
      return jsonResp(
        { error: 'Too many requests. Slow down and retry shortly.' },
        429,
        { 'Retry-After': String(rl.retryAfter) },
      );
    }

    // Fail-closed private auth guard (default mode)
    if (!isPublic) {
      if (!expectedKey) {
        return jsonResp(
          { error: 'Private Worker not configured. Run "npx wrangler secret put VIZBOX_API_KEY" before use.' },
          503,
        );
      }
      const token = extractToken(request);
      if (!token || !constantTimeEqual(token, expectedKey)) {
        return jsonResp(
          { error: 'Unauthorized. Pass Authorization: Bearer <VIZBOX_API_KEY> or X-API-Key.' },
          401,
          { 'WWW-Authenticate': 'Bearer realm="vizbox-mcp"' },
        );
      }
    }

    const docCache = isPublic ? 'public, max-age=3600' : 'no-store';

    if (p === '/.well-known/mcp.json') {
      return jsonResp({
        name: 'vizbox',
        version: CATALOG.version,
        description: 'Headless visual toolbox for web pages & fast AI artifacts (56 on-demand <vz-*> tools).',
        endpoint: `${url.origin}/mcp`,
        transport: 'streamable-http',
        auth: isPublic ? 'none' : 'bearer',
        llms: `${url.origin}/llms.txt`,
      }, 200, { 'Cache-Control': docCache });
    }
    if (p === '/llms.txt') return textResp(CATALOG.packs.llms, 200, 'text/markdown; charset=utf-8', docCache);
    if (p === '/llms-full.txt') return textResp(CATALOG.packs.full, 200, 'text/markdown; charset=utf-8', docCache);
    if (p === '/AGENTS.md') return textResp(CATALOG.packs.agents, 200, 'text/markdown; charset=utf-8', docCache);
    if (p.startsWith('/llms/') && p.endsWith('.txt')) {
      const key = p.slice('/llms/'.length, -4);
      if (CATALOG.packs[key]) return textResp(CATALOG.packs[key], 200, 'text/markdown; charset=utf-8', docCache);
      return textResp('Pack not found', 404);
    }

    if (p === '/mcp') {
      if (request.method !== 'POST') {
        return jsonResp({ error: 'Use HTTP POST with JSON-RPC 2.0 body for Streamable HTTP MCP.' }, 405);
      }
      const declaredLen = Number(request.headers.get('Content-Length') || 0);
      if (declaredLen > MAX_BODY_BYTES) {
        return jsonResp({ jsonrpc: '2.0', id: null, error: { code: -32600, message: `Payload too large (max ${MAX_BODY_BYTES} bytes)` } }, 413);
      }
      let raw;
      try {
        raw = await request.text();
      } catch {
        return jsonResp({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Failed to read request body' } }, 400);
      }
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
        return jsonResp({ jsonrpc: '2.0', id: null, error: { code: -32600, message: `Payload too large (max ${MAX_BODY_BYTES} bytes)` } }, 413);
      }
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return jsonResp({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON' } }, 400);
      }
      if (Array.isArray(body)) {
        if (body.length === 0 || body.length > MAX_BATCH_SIZE) {
          return jsonResp({ jsonrpc: '2.0', id: null, error: { code: -32600, message: `Invalid batch size (1..${MAX_BATCH_SIZE})` } }, 400);
        }
        const results = (await Promise.all(body.map(handleRpc))).filter(Boolean);
        return results.length ? jsonResp(results) : new Response(null, { status: 202, headers: BASE_HEADERS });
      }
      const res = await handleRpc(body);
      if (res === null) return new Response(null, { status: 202, headers: BASE_HEADERS });
      return jsonResp(res);
    }

    return jsonResp({ error: 'Not found', endpoints: ['/mcp', '/llms.txt', '/llms/<pack>.txt', '/health', '/.well-known/mcp.json'] }, 404);
  },
};
