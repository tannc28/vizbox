#!/usr/bin/env node
/**
 * docs-kit zero-dependency MCP Server (stdio JSON-RPC 2.0) & shared pure-Node helpers.
 *
 * Launch directly:
 *   node bin/mcp-server.mjs
 *   npx -y @tannc26/docs-kit mcp
 *
 * Protocol: newline-delimited JSON-RPC 2.0 over stdio (MCP 2025-06-18, negotiating
 * 2025-03-26 / 2024-11-05 for older clients). Strict stdout hygiene: ONLY JSON-RPC
 * lines are written to stdout; all diagnostics go to stderr.
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const KIT_ROOT = path.resolve(__dirname, '..');
export const VERSION = fs.readFileSync(path.join(KIT_ROOT, 'VERSION'), 'utf8').trim();
export const CDN_BASE = `https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@${VERSION}`;
export const STUDIO_BASE = 'https://tannc28.github.io/docs-kit/portal/builder.html';

export const SHELLS = [
  { id: 'doc', description: 'Technical documentation with sticky left TOC, copyable headings, and compact callouts' },
  { id: 'blog', description: 'Single-column editorial essay layout with wide-bleed diagrams and figures' },
  { id: 'magazine', description: 'Editorial article shell with serif headlines, pull quotes, and multi-column grids' },
  { id: 'slides', description: 'Keyboard-navigable presentation deck (split on ---) with grid overview (G)' },
  { id: 'bento', description: 'Modular bento card dashboard layout for showcases and launch pages' },
  { id: 'headless', description: 'core.js only — zero global layout CSS, zero TOC, drops cleanly into any site' },
  { id: 'none', description: 'page.js Markdown + <dk-*> widgets with zero shell layout CSS' },
];

export const THEMES = [
  { id: 'light', description: 'Crisp studio white canvas with cobalt blue accent' },
  { id: 'paper', description: 'Warm editorial cream paper with deep teal accent' },
  { id: 'mono', description: 'Minimalist monochrome ink on white with stark contrast' },
  { id: 'sepia', description: 'Warm reading paper with amber accent for long-form essays' },
  { id: 'dark', description: 'Low-glare charcoal dark mode with luminous sky accent' },
  { id: 'blueprint', description: 'Technical navy blueprint grid aesthetic with cyan accent' },
];

const TOOL_CATEGORIES = ['illustrate', 'flow', 'web', 'interactive', 'data'];

const SUPPORTED_PROTOCOLS = new Set(['2025-06-18', '2025-03-26', '2024-11-05']);
const DEFAULT_PROTOCOL = '2025-06-18';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
};

export function mimeFor(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function escHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function extractHeaderComment(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const raw = fs.readFileSync(filePath, 'utf8');
  const m = raw.match(/^\s*\/\*([\s\S]*?)\*\//);
  if (!m) return '';
  return m[1].replace(/^\n+|\s+$/g, '').replace(/^ {0,3}/gm, '');
}

function extractSummary(header) {
  if (!header) return '';
  const first = header.split('\n')[0].trim();
  const idx = first.indexOf(' — ');
  if (idx !== -1) return first.slice(idx + 3).replace(/\.$/, '').trim();
  const dash = first.indexOf(' - ');
  if (dash !== -1) return first.slice(dash + 3).replace(/\.$/, '').trim();
  return first;
}

function extractDefinedTags(raw) {
  const tags = new Set();
  for (const m of raw.matchAll(/DK\.define\(\s*['"]([a-z0-9-]+)['"]/g)) tags.add(m[1]);
  if (!tags.size) {
    for (const m of raw.matchAll(/customElements\.define\(\s*['"]([a-z0-9-]+)['"]/g)) tags.add(m[1]);
  }
  return [...tags];
}

function parseCoreBuiltinTools() {
  const corePath = path.join(KIT_ROOT, 'core.js');
  const raw = fs.readFileSync(corePath, 'utf8');
  const blockMatch = raw.match(/const\s+BUILTIN_TOOLS\s*=\s*\[([\s\S]*?)\];/);
  if (!blockMatch) return [];

  const entries = [];
  const lineRe = /\[\s*'([a-z0-9-]+)'\s*,\s*\{([\s\S]*?)\}\s*\]/g;
  for (const m of blockMatch[1].matchAll(lineRe)) {
    const tag = m[1];
    const body = m[2];
    const pathM = body.match(/path\s*:\s*'([^']+)'/);
    const eagerM = body.match(/eager\s*:\s*(true|false)/);
    const needsM = body.match(/needs\s*:\s*\[([^\]]*)\]/);
    const aliasesM = body.match(/aliases\s*:\s*\[([^\]]*)\]/);
    const parseStrList = str => (str ? [...str.matchAll(/'([^']+)'/g)].map(x => x[1]) : []);
    entries.push({
      tag,
      path: pathM ? pathM[1] : '',
      eager: eagerM ? eagerM[1] === 'true' : false,
      needs: parseStrList(needsM?.[1]),
      aliases: parseStrList(aliasesM?.[1]),
    });
  }
  return entries;
}

/**
 * Live tool catalog parsed from core.js + tools/*\/*.js headers so it never drifts.
 */
export function listTools({ category = 'all', query = '' } = {}) {
  const coreEntries = parseCoreBuiltinTools();
  const byPath = new Map();

  for (const entry of coreEntries) {
    const relJs = entry.path.endsWith('.js') ? entry.path : `${entry.path}.js`;
    const absJs = path.join(KIT_ROOT, relJs);
    const cat = entry.path.split('/')[1] || 'other';
    const header = extractHeaderComment(absJs);
    const raw = fs.existsSync(absJs) ? fs.readFileSync(absJs, 'utf8') : '';
    const defined = extractDefinedTags(raw);
    const dkAliases = [...new Set([
      ...defined.filter(t => t !== entry.tag),
      ...entry.aliases.filter(a => a.startsWith('dk-') && a !== entry.tag),
    ])];
    const legacyAliases = entry.aliases.filter(a => !a.startsWith('dk-'));

    byPath.set(relJs, {
      tag: entry.tag,
      category: cat,
      summary: extractSummary(header),
      path: relJs,
      needs: entry.needs,
      eager: entry.eager,
      subTags: dkAliases,
      aliases: legacyAliases,
      _header: header,
    });
  }

  // Also include any tool modules present in tools/*/*.js that might not be in core.js yet
  for (const cat of TOOL_CATEGORIES) {
    const dir = path.join(KIT_ROOT, 'tools', cat);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      if (!file.endsWith('.js') || file === 'icons-pack.js' || file === 'art-pack.js' || file === 'stamps.js') continue;
      const relJs = `tools/${cat}/${file}`;
      if (byPath.has(relJs)) continue;
      const absJs = path.join(KIT_ROOT, relJs);
      const raw = fs.readFileSync(absJs, 'utf8');
      const defined = extractDefinedTags(raw);
      const primary = defined[0] || `dk-${file.replace(/\.js$/, '')}`;
      const header = extractHeaderComment(absJs);
      byPath.set(relJs, {
        tag: primary,
        category: cat,
        summary: extractSummary(header),
        path: relJs,
        needs: [],
        eager: true,
        subTags: defined.slice(1),
        aliases: [],
        _header: header,
      });
    }
  }

  let items = [...byPath.values()];

  const catNorm = String(category || 'all').toLowerCase().trim();
  if (catNorm && catNorm !== 'all') {
    items = items.filter(t => t.category === catNorm);
  }

  const q = String(query || '').toLowerCase().trim();
  if (q) {
    items = items.filter(t => {
      const hay = [t.tag, t.category, t.summary, t.path, ...t.subTags, ...t.aliases, t._header].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  return items.map(({ _header, ...pub }) => pub);
}

/**
 * Focused docs for a single tool, topic pack, or guide (saves ~90% tokens vs llms-full.txt).
 */
export function getToolDocs({ tool }) {
  const rawQuery = String(tool || '').trim();
  if (!rawQuery) throw new Error('Missing required parameter: tool');
  const norm = rawQuery.toLowerCase().replace(/^<|>$/g, '').trim();

  // Direct pack / doc shortcuts
  if (norm === 'router' || norm === 'llms' || norm === 'llms.txt') {
    return { source: 'llms.txt', content: fs.readFileSync(path.join(KIT_ROOT, 'llms.txt'), 'utf8') };
  }
  if (norm === 'agents' || norm === 'agents.md' || norm === 'guide') {
    return { source: 'AGENTS.md', content: fs.readFileSync(path.join(KIT_ROOT, 'AGENTS.md'), 'utf8') };
  }
  if (norm === 'full' || norm === 'llms-full' || norm === 'llms-full.txt') {
    return { source: 'llms-full.txt', content: fs.readFileSync(path.join(KIT_ROOT, 'llms-full.txt'), 'utf8') };
  }
  if (norm === 'shells' || norm === 'themes' || norm === 'headless') {
    return { source: 'llms/shells.txt', content: fs.readFileSync(path.join(KIT_ROOT, 'llms', 'shells.txt'), 'utf8') };
  }
  if (TOOL_CATEGORIES.includes(norm)) {
    const p = path.join(KIT_ROOT, 'llms', `${norm}.txt`);
    if (fs.existsSync(p)) return { source: `llms/${norm}.txt`, content: fs.readFileSync(p, 'utf8') };
  }
  if (norm === 'stamps' || norm === 'dk-stamps' || norm === 'dk_stamps') {
    const abs = path.join(KIT_ROOT, 'tools/illustrate/stamps.js');
    const hdr = extractHeaderComment(abs);
    return { source: 'tools/illustrate/stamps.js', content: `# dk-stamps\n\n\`\`\`text\n${hdr}\n\`\`\`\n` };
  }

  // Helpful short aliases
  const shortMap = {
    cmd: 'dk-command',
    alert: 'dk-callout',
    admonition: 'dk-callout',
    card: 'dk-cards',
    sketch: 'dk-svg',
    copy: 'dk-copy-md',
    markdown: 'dk-copy-md',
    mermaid: 'dk-seq',
  };
  const lookup = shortMap[norm] || norm;

  const catalog = listTools({ category: 'all' });
  const match = catalog.find(t => {
    const stem = path.basename(t.path, '.js');
    return t.tag === lookup
      || t.tag === `dk-${lookup}`
      || stem === lookup
      || t.subTags.includes(lookup)
      || t.subTags.includes(`dk-${lookup}`)
      || t.aliases.includes(lookup);
  });

  if (!match) {
    const suggestions = listTools({ query: norm }).map(t => t.tag);
    const hint = suggestions.length ? ` Did you mean: ${suggestions.join(', ')}?` : ' Call list_tools to see all available tools.';
    throw new Error(`Unknown tool "${rawQuery}".${hint}`);
  }

  const absJs = path.join(KIT_ROOT, match.path);
  const header = extractHeaderComment(absJs);
  const sections = [
    `# <${match.tag}> (${match.category})`,
    '',
    `- **Module**: \`${match.path}\``,
    `- **Lazy dependencies**: ${match.needs.length ? match.needs.map(n => `\`${n}\``).join(', ') : 'none (zero external deps)'}`,
    `- **Eager load**: ${match.eager ? 'yes' : 'no (viewport lazy-loaded)'}`,
  ];
  if (match.subTags.length) sections.push(`- **Related tags**: ${match.subTags.map(t => `\`<${t}>\``).join(', ')}`);
  if (match.aliases.length) sections.push(`- **Legacy aliases**: ${match.aliases.map(t => `\`<${t}>\``).join(', ')}`);
  sections.push('', '## Reference', '', '```text', header || '(no header documentation)', '```');

  // Attach any matching recipe files that demonstrate this tag
  const recipesDir = path.join(KIT_ROOT, 'recipes');
  if (fs.existsSync(recipesDir)) {
    const matchedRecipes = [];
    for (const file of fs.readdirSync(recipesDir).sort()) {
      if (file === 'README.md') continue;
      const body = fs.readFileSync(path.join(recipesDir, file), 'utf8');
      const stem = path.basename(match.path, '.js');
      if (body.includes(match.tag) || body.includes(`\`\`\`${stem}`)) {
        matchedRecipes.push({ file, body: body.trim() });
      }
    }
    if (matchedRecipes.length) {
      sections.push('', '## Matching Recipes');
      for (const r of matchedRecipes) {
        const lang = r.file.endsWith('.html') ? 'html' : 'markdown';
        sections.push('', `### recipes/${r.file}`, '', `\`\`\`${lang}`, r.body, '```');
      }
    }
  }

  return {
    tool: match.tag,
    category: match.category,
    source: match.path,
    content: sections.join('\n') + '\n',
  };
}

/**
 * Curated illustration catalog parsed live from tools/illustrate/art-pack.js + illust.js.
 */
export function listIllustrations({ pack = 'all', query = '' } = {}) {
  const items = [];

  // 1. Offline art-pack (46 CC0/MIT SVGs: doodle:*, human:*, spot:*)
  const packPath = path.join(KIT_ROOT, 'tools/illustrate/art-pack.js');
  if (fs.existsSync(packPath)) {
    const raw = fs.readFileSync(packPath, 'utf8');
    const eqIdx = raw.indexOf('window.DK_ART_PACK');
    if (eqIdx !== -1) {
      const braceStart = raw.indexOf('{', eqIdx);
      const jsonStr = raw.slice(braceStart).trim().replace(/;\s*$/, '');
      const data = JSON.parse(jsonStr);
      for (const [name, entry] of Object.entries(data)) {
        const p = entry.pack || name.split(':')[0] || 'custom';
        const label = entry.label || name;
        items.push({
          name,
          pack: p,
          label,
          offline: true,
          tag: `<dk-illust name="${name}" height="220"></dk-illust>`,
          fence: `\`\`\`illust height=220\nname: ${name}\n\`\`\``,
        });
      }
    }
  }

  // 2. Curated on-demand Flowbite 3D catalog from tools/illustrate/illust.js
  const illustPath = path.join(KIT_ROOT, 'tools/illustrate/illust.js');
  if (fs.existsSync(illustPath)) {
    const raw = fs.readFileSync(illustPath, 'utf8');
    const catMatch = raw.match(/const\s+FLOWBITE_CATALOG\s*=\s*\[([\s\S]*?)\];/);
    if (catMatch) {
      for (const m of catMatch[1].matchAll(/\[\s*'([^']+)'\s*,\s*'([^']+)'\s*\]/g)) {
        const name = m[1];
        const label = m[2];
        items.push({
          name,
          pack: 'flowbite',
          label,
          offline: false,
          tag: `<dk-illust name="${name}" height="220"></dk-illust>`,
          fence: `\`\`\`illust height=220\nname: ${name}\n\`\`\``,
        });
      }
    }
  }

  const packCounts = {};
  for (const item of items) packCounts[item.pack] = (packCounts[item.pack] || 0) + 1;

  let filtered = items;
  const pNorm = String(pack || 'all').toLowerCase().trim();
  if (pNorm && pNorm !== 'all') {
    filtered = filtered.filter(i => i.pack === pNorm);
  }
  const q = String(query || '').toLowerCase().trim();
  if (q) {
    filtered = filtered.filter(i =>
      i.name.toLowerCase().includes(q)
      || i.label.toLowerCase().includes(q)
      || i.pack.toLowerCase().includes(q));
  }

  return {
    total: items.length,
    count: filtered.length,
    packs: packCounts,
    items: filtered,
  };
}

function defaultStarterMarkdown(title, shell) {
  if (shell === 'slides') {
    return `# ${title}

Visual presentation powered by docs-kit v${VERSION}

---

## Architecture Overview

\`\`\`flow static ortho
zone client "Client" tone=info
  app [device] "Browser" : Zero-build HTML
zone edge "Runtime" tone=accent
  core [service] "docs-kit" : Lazy Web Components
  svg [service] "SVG / PNG" : Standalone export

app -> core : "Load once"
core -> svg : "Export" (ok)
\`\`\`

---

## Key Metrics

\`\`\`kpi cols=3
Bundle size | 15 KB | zero deps ok | 420,180,95,40,15
Tools       | 51    | headless info | 12,24,36,48,51
Lock-in     | 0%    | static SVG ok | 100,60,25,5,0
\`\`\`
`;
  }

  if (shell === 'doc') {
    return `# ${title}

> Technical specification scaffolded with docs-kit v${VERSION} (\`data-shell="doc"\`).

## 1. Overview

Describe the problem, goals, and non-goals here.

\`\`\`callout tip title="Quick Tip"
Press \`Cmd/Ctrl + K\` to jump to any heading or switch themes live.
\`\`\`

## 2. System Flow

\`\`\`flow static ortho
zone client "Client" tone=info
  ui [device] "Web App" : Sends requests
zone backend "Services" tone=accent
  api [service] "API Gateway" : Validates & routes
  db [db] "Postgres" : Primary store

ui -> api : "1. HTTPS"
api -> db : "2. Query" (ok)
\`\`\`

## 3. API Endpoint

\`\`\`api
POST /v1/items
summary: Create a new item
body:
  name: string (required) — Display name
response 201:
  { "id": "itm_01", "status": "created" }
\`\`\`
`;
  }

  if (shell === 'bento') {
    return `# ${title}

A modular bento showcase page built with docs-kit v${VERSION}.

\`\`\`cards cols=3
bolt | Zero Build | Single HTML file with lazy-loaded Web Components. | #overview | Fast
layers | Headless Isolation | CSS @layer tokens never clash with your site styles. | #flow | Clean
download | Standalone Export | Export crisp SVG or 2x Retina PNG with zero lock-in. | #metrics | Open
\`\`\`

## Architecture {#flow}

\`\`\`diagram cycle clean title="Feedback Loop"
1. Author | Write compact Markdown & DSL
2. Preview | Instant live reload in browser
3. Export | Standalone SVG, PNG, or baked HTML
\`\`\`

## Highlights {#metrics}

\`\`\`kpi cols=3
Setup time | <10s  | 1 script tag ok | 120,60,30,15,8
Themes     | 6     | live switch info | 2,3,4,5,6
External deps | 0  | pure ESM ok | 80,40,12,2,0
\`\`\`
`;
  }

  // blog, magazine, none
  return `# ${title}

An interactive editorial page crafted with **docs-kit v${VERSION}**.

\`\`\`illust height=220
name: doodle:sitting-reading
caption: Zero-build visual storytelling
\`\`\`

## Why Visual Explainers Work

Pair crisp prose with diagrams, storyboards, and interactive specs without spinning up a build pipeline.

\`\`\`scene clean strip
[1 · Start simple]
  actor a hair=short pose=sit-desk prop=laptop @50,70 tone=accent label="Author" think="One HTML file"
[2 · Add visuals]
  actor a hair=short pose=happy mood=happy @50,70 tone=ok say="Zero lock-in!"
\`\`\`

## Next Steps

- Edit this Markdown block and save — changes refresh live with \`docs-kit dev\`.
- Export any diagram to standalone SVG/PNG or bake the entire page offline with \`docs-kit bake\`.
`;
}

/**
 * Generates a clean single-file HTML5 page using canonical page.js or headless core.js.
 */
export function scaffoldPage({
  title = 'Untitled Document',
  shell = 'blog',
  theme = 'light',
  density = 'default',
  markdown = '',
  cdn = 'jsdelivr',
  outPath = '',
} = {}) {
  const validShells = new Set(SHELLS.map(s => s.id));
  const validThemes = new Set(THEMES.map(t => t.id));
  const validDensities = new Set(['compact', 'default', 'airy']);

  const sh = String(shell || 'blog').toLowerCase();
  if (!validShells.has(sh)) {
    throw new Error(`Invalid shell "${shell}". Choose one of: ${[...validShells].join(', ')}`);
  }
  const th = String(theme || 'light').toLowerCase();
  if (!validThemes.has(th)) {
    throw new Error(`Invalid theme "${theme}". Choose one of: ${[...validThemes].join(', ')}`);
  }
  const den = String(density || 'default').toLowerCase();
  if (!validDensities.has(den)) {
    throw new Error(`Invalid density "${density}". Choose one of: compact, default, airy`);
  }

  let baseUrl = CDN_BASE;
  if (cdn === 'local' || cdn === 'dev') baseUrl = '/__dk_kit';
  else if (cdn && cdn !== 'jsdelivr') baseUrl = String(cdn).replace(/\/+$/, '');

  let html;
  if (sh === 'headless') {
    const bodyContent = markdown
      ? markdown
      : `  <h1>${escHtml(title)}</h1>
  <p>Headless mode uses <code>core.js</code> only — your site owns 100% of layout, typography, and CSS.</p>

  <dk-scene style="clean" layout="strip" cols="2" caption="Standalone exportable storyboard">
    <dk-panel title="1 · Drop in core.js">
      <dk-actor hair="short" pose="sit-desk" prop="laptop" at="50,70" tone="accent" label="Developer"></dk-actor>
    </dk-panel>
    <dk-panel title="2 · Zero CSS conflicts">
      <dk-actor hair="bob" pose="celebrate" mood="happy" at="50,70" tone="ok" say="Fits right in!"></dk-actor>
    </dk-panel>
  </dk-scene>`;

    html = `<!doctype html>
<html lang="en" data-theme="${th}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<script src="${baseUrl}/core.js" defer></script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.7 system-ui, -apple-system, sans-serif; background: var(--dk-bg, #fff); color: var(--dk-ink, #111); }
  main { max-width: 780px; margin: 3rem auto; padding: 0 1.5rem; }
</style>
</head>
<body>
<main>
${bodyContent}
</main>
</body>
</html>
`;
  } else {
    const md = (markdown || defaultStarterMarkdown(title, sh)).replace(/<\/script/gi, '<\\/script');
    const densityAttr = den !== 'default' ? ` data-density="${den}"` : '';
    html = `<!doctype html>
<html lang="en" data-theme="${th}"${densityAttr}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<script src="${baseUrl}/page.js" data-shell="${sh}"${densityAttr}></script>
</head>
<body>
<script type="text/markdown">
${md.trimEnd()}
</script>
</body>
</html>
`;
  }

  let resolvedPath = null;
  if (outPath) {
    resolvedPath = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    fs.writeFileSync(resolvedPath, html, 'utf8');
  }

  return {
    title,
    shell: sh,
    theme: th,
    density: den,
    cdn: baseUrl,
    path: resolvedPath,
    bytes: Buffer.byteLength(html, 'utf8'),
    html,
  };
}

/**
 * Encodes a Visual Studio state object into the #s=<base64url deflate-raw JSON> URL format
 * shared with portal/builder.html (CompressionStream('deflate-raw')).
 */
export function studioUrl({ mode = 'scene', source = '', style, theme, opts } = {}) {
  const validModes = new Set(['scene', 'illust', 'diagram', 'flow', 'api', 'schema', 'kpi', 'tree']);
  const m = String(mode || 'scene').toLowerCase();
  if (!validModes.has(m)) {
    throw new Error(`Invalid studio mode "${mode}". Choose one of: ${[...validModes].join(', ')}`);
  }

  const payload = { mode: m, src: String(source || '') };
  if (style) payload.style = String(style);
  if (theme) payload.theme = String(theme);
  if (opts && typeof opts === 'object') {
    for (const [k, v] of Object.entries(opts)) {
      if (v !== undefined && v !== null) payload[k] = v;
    }
  }

  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const deflated = zlib.deflateRawSync(raw, { level: 9 });
  const encoded = deflated.toString('base64url');
  const hash = `#s=${encoded}`;
  const url = `${STUDIO_BASE}${hash}`;

  return { url, hash, bytes: encoded.length, payload };
}

/**
 * Locates a local Chrome or Chromium binary.
 */
export function findChrome() {
  if (process.env.CHROME && fs.existsSync(process.env.CHROME)) return process.env.CHROME;
  const candidates = [
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const bin of candidates) {
    if (path.isAbsolute(bin)) {
      if (fs.existsSync(bin)) return bin;
      continue;
    }
    try {
      const found = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (found) return found;
    } catch {}
  }
  return null;
}

/**
 * Spawns an ephemeral local HTTP server that mounts docRoot at / and KIT_ROOT at /__dk_kit/.
 */
export async function startEphemeralServer(docRoot) {
  const rootResolved = path.resolve(docRoot);
  const kitResolved = path.resolve(KIT_ROOT);

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);

      let baseDir = rootResolved;
      if (pathname === '/__dk_kit' || pathname.startsWith('/__dk_kit/')) {
        baseDir = kitResolved;
        pathname = pathname.slice('/__dk_kit'.length) || '/';
      }

      const rel = pathname.replace(/^\/+/, '');
      let filePath = path.resolve(baseDir, rel);
      if (!filePath.startsWith(baseDir + path.sep) && filePath !== baseDir) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      res.writeHead(200, { 'Content-Type': mimeFor(filePath), 'Cache-Control': 'no-store' });
      fs.createReadStream(filePath).pipe(res);
    } catch {
      res.writeHead(500);
      res.end('Internal server error');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const { port } = server.address();
  return {
    port,
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise(resolve => server.close(() => resolve())),
  };
}

function runChromeDumpDom(chrome, targetUrl, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--enable-unsafe-swiftshader',
      '--enable-logging=stderr',
      '--v=0',
      '--window-size=1280,900',
      '--virtual-time-budget=15000',
      '--dump-dom',
      targetUrl,
    ];
    const child = spawn(chrome, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const outChunks = [];
    const errChunks = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`Chrome timed out after ${timeoutMs}ms rendering ${targetUrl}`));
    }, timeoutMs);

    child.stdout.on('data', d => outChunks.push(d));
    child.stderr.on('data', d => errChunks.push(d));
    child.on('error', err => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        code,
        dom: Buffer.concat(outChunks).toString('utf8'),
        log: Buffer.concat(errChunks).toString('utf8'),
      });
    });
  });
}

function checkLocalAssetPath(srcAttr, htmlDir) {
  if (!srcAttr || !srcAttr.trim()) return { ok: false, reason: 'empty src attribute' };
  const clean = srcAttr.trim().split(/[?#]/)[0];
  if (/^(https?:|data:|blob:)/i.test(clean)) return { ok: true };
  let resolved;
  if (clean.startsWith('file://')) {
    try { resolved = fileURLToPath(clean); } catch { return { ok: false, reason: `invalid file URL: ${srcAttr}` }; }
  } else if (clean.startsWith('/__dk_kit/')) {
    resolved = path.join(KIT_ROOT, clean.slice('/__dk_kit/'.length));
  } else if (clean.startsWith('/')) {
    resolved = path.join(htmlDir, clean.slice(1));
  } else {
    resolved = path.resolve(htmlDir, clean);
  }
  return fs.existsSync(resolved)
    ? { ok: true }
    : { ok: false, reason: `broken image src="${srcAttr}" (missing ${resolved})` };
}

/**
 * Pure-Node headless Chrome HTML validator (zero Python needed).
 */
export async function validateHtml({ file, headless = false, expectErrors = 0 } = {}) {
  if (!file) throw new Error('Missing required parameter: file');
  const absPath = path.resolve(file);
  if (!fs.existsSync(absPath)) {
    return {
      ok: false,
      file: absPath,
      errors: [`file not found: ${file}`],
      errorBlocks: [],
      jsErrors: [],
      brokenImages: [],
      headings: 0,
      widgets: 0,
      svgs: 0,
    };
  }

  const chrome = findChrome();
  if (!chrome) {
    throw new Error('validate_html needs google-chrome or chromium (set CHROME=/path/to/chrome)');
  }

  const sourceHtml = fs.readFileSync(absPath, 'utf8');
  const needsHttp = sourceHtml.includes('/__dk_kit/');
  let server = null;
  let targetUrl = `${pathToFileURL(absPath).href}?eager`;

  try {
    if (needsHttp) {
      server = await startEphemeralServer(path.dirname(absPath));
      targetUrl = `${server.origin}/${encodeURIComponent(path.basename(absPath))}?eager`;
    }

    const { dom, log } = await runChromeDumpDom(chrome, targetUrl);
    if (!dom.trim()) {
      return {
        ok: false,
        file: absPath,
        errors: [`Chrome returned empty DOM for ${file}`],
        errorBlocks: [],
        jsErrors: [],
        brokenImages: [],
        headings: 0,
        widgets: 0,
        svgs: 0,
      };
    }

    const errs = [];

    // 1. .dk-error / .doc-error blocks
    const errorBlocks = [];
    for (const m of dom.matchAll(/class="[^"]*\b(?:dk-error|doc-error)\b[^"]*"[^>]*>([^<]*)/g)) {
      errorBlocks.push(m[1].trim());
    }
    if (errorBlocks.length !== Number(expectErrors || 0)) {
      errs.push(`expected ${expectErrors} error block(s), found ${errorBlocks.length}: ${JSON.stringify(errorBlocks)}`);
    }

    // 2. Uncaught JS errors from Chrome stderr
    const jsErrors = [...new Set([...log.matchAll(/Uncaught [^\n"]+/g)].map(m => m[0].trim()))].sort();
    if (jsErrors.length) {
      errs.push(`JS errors: ${jsErrors.join('; ')}`);
    }

    // Strip raw-text containers before checking rendered markup
    const visibleDom = dom.replace(/<(script|template|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, '');

    // 3. Broken images (local path check + Chrome stderr image load errors)
    const brokenImages = [];
    const htmlDir = path.dirname(absPath);
    for (const m of visibleDom.matchAll(/<img\b([^>]*)>/gi)) {
      const attrs = m[1];
      const srcM = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const src = srcM ? (srcM[1] ?? srcM[2] ?? '') : '';
      const check = checkLocalAssetPath(src, htmlDir);
      if (!check.ok) brokenImages.push(check.reason);
    }
    for (const m of log.matchAll(/Failed to load resource:[^\n]*(?:\.(?:png|jpe?g|gif|webp|avif|svg)|ERR_FILE_NOT_FOUND)[^\n]*/gi)) {
      const line = m[0].trim();
      if (!line.includes('favicon.ico') && !brokenImages.includes(line)) {
        brokenImages.push(line);
      }
    }
    if (brokenImages.length) {
      errs.push(`broken image(s): ${brokenImages.join('; ')}`);
    }

    // 4. Rendered visual & spec widgets check
    const widgetChecks = [
      ['dk-illust', ['<svg']], ['doc-illust', ['<svg']],
      ['dk-scene', ['<svg']], ['doc-scene', ['<svg']],
      ['dk-diagram', ['<svg']], ['doc-diagram', ['<svg']],
      ['dk-excalidraw', ['<svg']], ['doc-excalidraw', ['<svg']],
      ['dk-flow', ['class="df-node']], ['doc-flow', ['class="df-node']],
      ['dk-chart', ['<svg', '<canvas']], ['doc-chart', ['<svg', '<canvas']],
      ['dk-kpi', ['<svg']], ['doc-kpi', ['<svg']],
      ['dk-api', ['class="dapi-card"']], ['doc-api', ['class="dapi-card"']],
      ['dk-tree', ['class="dtree-card"']], ['doc-tree', ['class="dtree-card"']],
      ['dk-schema', ['class="dsch-card"']], ['doc-schema', ['class="dsch-card"']],
      ['dk-copy-md', ['class="dk-btn']], ['doc-copy-md', ['class="dk-btn']],
      ['dk-callout', ['class="', '<details']], ['doc-callout', ['class="', '<details']],
      ['dk-cards', ['class="', '<dk-card', '<doc-card', '<a ', '<div']], ['doc-cards', ['class="', '<dk-card', '<doc-card', '<a ', '<div']],
      ['dk-command', ['class="', '<button', '<code']], ['doc-command', ['class="', '<button', '<code']],
    ];

    for (const [tag, markers] of widgetChecks) {
      const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
      for (const m of visibleDom.matchAll(re)) {
        const inner = m[1];
        if (!markers.some(marker => inner.includes(marker))) {
          errs.push(`<${tag}> rendered without expected ${markers.join(' or ')}`);
        }
      }
    }

    // 5. Headless isolation check
    if (headless) {
      if (dom.includes('class="toc"') || dom.includes('class="toc-toggle"')) {
        errs.push('headless violation: core.js injected .toc or .toc-toggle');
      }
      if (dom.includes('data-dk-base-css') || dom.includes('data-dk-shell-css')) {
        errs.push('headless violation: shell CSS was loaded');
      }
    }

    const headings = (visibleDom.match(/<h[1-6]\b/gi) || []).length;
    const widgets = (visibleDom.match(/<(?:dk|doc)-[a-z0-9-]+\b/gi) || []).length;
    const svgs = (visibleDom.match(/<svg\b/gi) || []).length;

    return {
      ok: errs.length === 0,
      file: absPath,
      errors: errs,
      errorBlocks,
      jsErrors,
      brokenImages,
      headings,
      widgets,
      svgs,
    };
  } finally {
    if (server) await server.close();
  }
}

function resolveCssPath(href, baseDir, serverOrigin) {
  if (!href) return null;
  const clean = href.split(/[?#]/)[0];

  if (serverOrigin && clean.startsWith(`${serverOrigin}/__dk_kit/`)) {
    return path.join(KIT_ROOT, decodeURIComponent(clean.slice(`${serverOrigin}/__dk_kit/`.length)));
  }
  if (serverOrigin && clean.startsWith(`${serverOrigin}/`)) {
    return path.join(baseDir, decodeURIComponent(clean.slice(serverOrigin.length + 1)));
  }
  if (clean.startsWith('/__dk_kit/')) {
    return path.join(KIT_ROOT, decodeURIComponent(clean.slice('/__dk_kit/'.length)));
  }
  // Inline local kit files even when referenced via jsDelivr CDN
  const cdnMatch = clean.match(/^https:\/\/cdn\.jsdelivr\.net\/(?:npm\/(?:@tannc26\/)?docs-kit|gh\/tannc28\/docs-kit)@[^/]+\/(.+)$/);
  if (cdnMatch) {
    const candidate = path.join(KIT_ROOT, decodeURIComponent(cdnMatch[1]));
    if (fs.existsSync(candidate)) return candidate;
  }
  if (/^(https?:|data:)/i.test(clean)) return null;
  if (clean.startsWith('file://')) {
    try { return fileURLToPath(clean); } catch { return null; }
  }
  return path.resolve(baseDir, clean);
}

function inlineStylesheets(html, baseDir, serverOrigin) {
  let count = 0;
  const out = html.replace(/<link\b[^>]*>/gi, tag => {
    const relM = tag.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const rel = (relM?.[1] || relM?.[2] || '').toLowerCase();
    if (rel !== 'stylesheet') return tag;

    const hrefM = tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const href = hrefM?.[1] || hrefM?.[2] || '';
    const cssPath = resolveCssPath(href, baseDir, serverOrigin);
    if (!cssPath || !fs.existsSync(cssPath)) return tag;

    let css = fs.readFileSync(cssPath, 'utf8');
    css = css.replace(/@font-face\s*\{[^}]*\}/g, '');
    css = css.replace(/@import\s+url\(["']([^"']+)["']\);?/g, (_m, relImport) => {
      const impPath = path.resolve(path.dirname(cssPath), relImport);
      return fs.existsSync(impPath) ? fs.readFileSync(impPath, 'utf8') : '';
    });
    css = css.replace(/@font-face\s*\{[^}]*\}/g, '');
    count += 1;
    return `<style data-baked="${escHtml(path.basename(cssPath))}">\n${css}\n</style>`;
  });
  return { html: out, inlinedStylesheets: count };
}

/**
 * Pure-Node port of bin/bake.py: compiles any docs-kit page into a single zero-CDN offline HTML file.
 */
export async function bakePage({ input, output } = {}) {
  if (!input) throw new Error('Missing required parameter: input');
  const src = path.resolve(input);
  if (!fs.existsSync(src)) throw new Error(`file not found: ${src}`);

  const chrome = findChrome();
  if (!chrome) {
    throw new Error('bake_page needs google-chrome or chromium (set CHROME=/path/to/chrome)');
  }

  const outPath = output
    ? path.resolve(output)
    : path.join(path.dirname(src), `${path.basename(src, path.extname(src))}.static.html`);

  const sourceHtml = fs.readFileSync(src, 'utf8');
  const needsHttp = sourceHtml.includes('/__dk_kit/');
  let server = null;
  let targetUrl = `${pathToFileURL(src).href}?eager`;

  try {
    if (needsHttp) {
      server = await startEphemeralServer(path.dirname(src));
      targetUrl = `${server.origin}/${encodeURIComponent(path.basename(src))}?eager`;
    }

    const { dom, log } = await runChromeDumpDom(chrome, targetUrl);
    if (!dom.trim()) {
      throw new Error(`Chrome returned empty DOM for ${src}\n${log}`);
    }

    let baked = dom;
    // Strip dynamic kit script tags and prefetch links so the baked page has zero runtime / CDN dependency
    baked = baked.replace(/<script[^>]+src=["'][^"']*(?:core|page|doc|vendor\/|tools\/)[^"']*\.js["'][^>]*><\/script>\s*/gi, '');
    baked = baked.replace(/<link[^>]+rel=["']prefetch["'][^>]*>\s*/gi, '');
    baked = baked.replace(/docs-css-wait/g, '');

    const { html: inlinedHtml, inlinedStylesheets } = inlineStylesheets(baked, path.dirname(src), server?.origin);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, inlinedHtml, 'utf8');

    return {
      input: src,
      output: outPath,
      bytes: fs.statSync(outPath).size,
      inlinedStylesheets,
    };
  } finally {
    if (server) await server.close();
  }
}

// ============================================================================
// MCP Tool, Resource, and Prompt Definitions
// ============================================================================

const MCP_TOOLS = [
  {
    name: 'list_tools',
    description: 'List all docs-kit <dk-*> web components parsed live from core.js and tool module headers. Filter by category or search query.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['all', 'illustrate', 'flow', 'web', 'interactive', 'data'],
          description: 'Tool category filter (default: "all").',
        },
        query: {
          type: 'string',
          description: 'Optional case-insensitive search substring (matches tag, summary, aliases, or header).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_tool_docs',
    description: 'Get focused documentation and matching recipes for a single docs-kit tool (e.g. "dk-flow", "dk-illust", "dk-callout", "shells", "AGENTS").',
    inputSchema: {
      type: 'object',
      properties: {
        tool: {
          type: 'string',
          description: 'Tool tag or short name (e.g. "dk-flow", "flow", "illust", "shells", "AGENTS").',
        },
      },
      required: ['tool'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_illustrations',
    description: 'List curated vector illustrations for <dk-illust> (46 offline CC0/MIT SVGs in doodle/human/spot packs + 16 curated Flowbite 3D CDN scenes).',
    inputSchema: {
      type: 'object',
      properties: {
        pack: {
          type: 'string',
          enum: ['all', 'doodle', 'human', 'spot', 'flowbite'],
          description: 'Illustration pack filter (default: "all").',
        },
        query: {
          type: 'string',
          description: 'Optional search keyword (e.g. "coffee", "pipeline", "server", "reading").',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'scaffold_page',
    description: 'Generate a clean single-file HTML5 docs-kit page (using page.js shell or headless core.js) and optionally write it to outPath.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'HTML document title.' },
        shell: {
          type: 'string',
          enum: ['doc', 'blog', 'magazine', 'slides', 'bento', 'headless', 'none'],
          description: 'Page shell layout (default: "blog"). Use "headless" for core.js with 0% layout CSS.',
        },
        theme: {
          type: 'string',
          enum: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'],
          description: 'Initial color theme (default: "light").',
        },
        density: {
          type: 'string',
          enum: ['compact', 'default', 'airy'],
          description: 'Spacing density (default: "default").',
        },
        markdown: {
          type: 'string',
          description: 'Optional Markdown body (or raw HTML when shell="headless").',
        },
        cdn: {
          type: 'string',
          description: 'Asset base: "jsdelivr" (pinned CDN, default), "local" (/__dk_kit for offline dev), or custom base URL.',
        },
        outPath: {
          type: 'string',
          description: 'Optional file path to write the generated HTML.',
        },
      },
      required: ['title'],
      additionalProperties: false,
    },
  },
  {
    name: 'studio_url',
    description: 'Compress a Visual Studio DSL payload (deflate-raw + base64url) into a zero-backend shareable portal/builder.html#s=... link.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          enum: ['scene', 'illust', 'diagram', 'flow', 'api', 'schema', 'kpi', 'tree'],
          description: 'Visual Studio mode (default: "scene").',
        },
        source: {
          type: 'string',
          description: 'Compact DSL source text.',
        },
        style: {
          type: 'string',
          enum: ['clean', 'sketch'],
          description: 'Visual style (default: "clean").',
        },
        theme: {
          type: 'string',
          enum: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'],
          description: 'Optional initial Studio theme.',
        },
        opts: {
          type: 'object',
          description: 'Optional mode-specific Studio options (body, backdrop, dtype, dtitle, itone, iheight).',
        },
      },
      required: ['mode', 'source'],
      additionalProperties: false,
    },
  },
  {
    name: 'validate_html',
    description: 'Validate a local docs-kit HTML page using headless Chrome (--dump-dom), checking .dk-error blocks, uncaught JS errors, broken images, rendered widgets, and optional headless isolation.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Path to local HTML file.' },
        headless: { type: 'boolean', description: 'Assert core.js headless isolation (zero .toc or shell CSS).' },
        expectErrors: { type: 'integer', minimum: 0, description: 'Expected number of .dk-error/.doc-error blocks (default: 0).' },
      },
      required: ['file'],
      additionalProperties: false,
    },
  },
  {
    name: 'bake_page',
    description: 'Compile a local docs-kit HTML page into a single, zero-CDN offline static HTML file with inlined CSS and pre-rendered widgets.',
    inputSchema: {
      type: 'object',
      properties: {
        input: { type: 'string', description: 'Path to source HTML file.' },
        output: { type: 'string', description: 'Optional destination HTML path (default: <stem>.static.html).' },
      },
      required: ['input'],
      additionalProperties: false,
    },
  },
];

function listResources() {
  const resources = [
    { uri: 'dk://router', name: 'llms.txt', description: 'Compact docs-kit progressive documentation router', mimeType: 'text/markdown' },
    { uri: 'dk://guide', name: 'AGENTS.md', description: 'Authoring guide, mode decision tree, and compact DSL rules', mimeType: 'text/markdown' },
    { uri: 'dk://full', name: 'llms-full.txt', description: 'Complete single-file docs-kit guide and tool reference', mimeType: 'text/markdown' },
  ];

  for (const pack of [...TOOL_CATEGORIES, 'shells']) {
    const p = path.join(KIT_ROOT, 'llms', `${pack}.txt`);
    if (fs.existsSync(p)) {
      resources.push({
        uri: `dk://pack/${pack}`,
        name: `llms/${pack}.txt`,
        description: `Focused topic pack for ${pack}`,
        mimeType: 'text/markdown',
      });
    }
  }

  const startersDir = path.join(KIT_ROOT, 'starters');
  if (fs.existsSync(startersDir)) {
    for (const file of fs.readdirSync(startersDir).sort()) {
      if (!file.endsWith('.html')) continue;
      const stem = file.replace(/\.html$/, '');
      resources.push({
        uri: `dk://starters/${stem}`,
        name: `starters/${file}`,
        description: `Complete starter HTML template (${stem})`,
        mimeType: 'text/html',
      });
    }
  }

  const recipesDir = path.join(KIT_ROOT, 'recipes');
  if (fs.existsSync(recipesDir)) {
    for (const file of fs.readdirSync(recipesDir).sort()) {
      const full = path.join(recipesDir, file);
      if (!fs.statSync(full).isFile()) continue;
      resources.push({
        uri: `dk://recipes/${file}`,
        name: `recipes/${file}`,
        description: `Reusable pattern recipe (${file})`,
        mimeType: file.endsWith('.html') ? 'text/html' : 'text/markdown',
      });
    }
  }

  return resources;
}

function safeJoin(baseDir, relName) {
  if (!relName || relName.includes('..') || relName.includes('/') || relName.includes('\\')) {
    return null;
  }
  const target = path.resolve(baseDir, relName);
  if (!target.startsWith(path.resolve(baseDir) + path.sep)) return null;
  return target;
}

function readResource(uri) {
  const u = String(uri || '').trim();
  const readText = (filePath, mimeType) => {
    if (!filePath || !fs.existsSync(filePath)) throw new Error(`Resource not found: ${u}`);
    return [{ uri: u, mimeType, text: fs.readFileSync(filePath, 'utf8') }];
  };

  if (u === 'dk://router') return readText(path.join(KIT_ROOT, 'llms.txt'), 'text/markdown');
  if (u === 'dk://guide') return readText(path.join(KIT_ROOT, 'AGENTS.md'), 'text/markdown');
  if (u === 'dk://full') return readText(path.join(KIT_ROOT, 'llms-full.txt'), 'text/markdown');

  if (u.startsWith('dk://pack/')) {
    const pack = u.slice('dk://pack/'.length).replace(/\.txt$/, '');
    const target = safeJoin(path.join(KIT_ROOT, 'llms'), `${pack}.txt`);
    return readText(target, 'text/markdown');
  }

  if (u.startsWith('dk://starters/')) {
    const name = u.slice('dk://starters/'.length).replace(/\.html$/, '');
    const target = safeJoin(path.join(KIT_ROOT, 'starters'), `${name}.html`);
    return readText(target, 'text/html');
  }

  if (u.startsWith('dk://recipes/')) {
    const rawName = u.slice('dk://recipes/'.length);
    const recipesDir = path.join(KIT_ROOT, 'recipes');
    let target = safeJoin(recipesDir, rawName);
    if (target && !fs.existsSync(target)) {
      for (const ext of ['.md', '.html']) {
        const cand = safeJoin(recipesDir, rawName + ext);
        if (cand && fs.existsSync(cand)) { target = cand; break; }
      }
    }
    const mime = target?.endsWith('.html') ? 'text/html' : 'text/markdown';
    return readText(target, mime);
  }

  throw new Error(`Unsupported resource URI: ${u}`);
}

const MCP_PROMPTS = [
  {
    name: 'create-doc',
    description: 'Author a crisp technical specification or engineering design doc as a single docs-kit HTML file.',
    arguments: [
      { name: 'topic', description: 'Document topic or system name', required: true },
      { name: 'shell', description: 'Shell layout (default: "doc")', required: false },
      { name: 'theme', description: 'Theme name: light|paper|mono|sepia|dark|blueprint (default: "light")', required: false },
      { name: 'audience', description: 'Target reader audience (e.g. backend engineers, SREs)', required: false },
    ],
  },
  {
    name: 'create-explainer',
    description: 'Author a visual explainer or technical blog post with editorial illustrations, conceptual diagrams, and interactive controls.',
    arguments: [
      { name: 'topic', description: 'Concept or story to explain', required: true },
      { name: 'style', description: 'Visual style: clean (default) or sketch', required: false },
      { name: 'theme', description: 'Theme name (default: "paper")', required: false },
    ],
  },
  {
    name: 'create-slides',
    description: 'Author a keyboard-navigable visual slide deck using docs-kit slides shell.',
    arguments: [
      { name: 'topic', description: 'Presentation title or subject', required: true },
      { name: 'slides', description: 'Approximate number of slides (default: "8")', required: false },
      { name: 'theme', description: 'Theme name (default: "light")', required: false },
    ],
  },
];

function getPrompt(name, args = {}) {
  const topic = args.topic || 'Untitled Topic';

  if (name === 'create-doc') {
    const shell = args.shell || 'doc';
    const theme = args.theme || 'light';
    const audience = args.audience ? ` targeting ${args.audience}` : '';
    return {
      description: `Create a docs-kit technical document about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create a single-file HTML technical document about "${topic}"${audience} using docs-kit v${VERSION}.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="${shell}" data-density="compact"></script>\` with \`data-theme="${theme}"\`.`,
              '- Call `get_tool_docs` before using any unfamiliar `<dk-*>` tool so syntax is 100% accurate.',
              '- Include a multi-zone ` ```flow static ortho ` architecture diagram, a ` ```api ` or ` ```schema ` contract block, a ` ```callout ` highlight, and a ` ```kpi ` or comparison table where helpful.',
              '- Keep visual design clean Swiss editorial (`style="clean"`, `body="editorial"`).',
              '- After writing the HTML file, call `validate_html` to confirm zero `.dk-error` blocks and zero JS errors.',
            ].join('\n'),
          },
        },
      ],
    };
  }

  if (name === 'create-explainer') {
    const style = args.style || 'clean';
    const theme = args.theme || 'paper';
    return {
      description: `Create a visual docs-kit explainer about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create an engaging visual explainer article about "${topic}" as a single docs-kit v${VERSION} HTML file.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="blog"></script>\` with \`data-theme="${theme}"\`.`,
              '- Call `list_illustrations` to pick 1-2 fitting `<dk-illust>` spot/doodle illustrations.',
              `- Use \`style="${style}"\` with \`body="editorial"\` for any \`<dk-scene>\` storyboard panels and \`<dk-diagram>\` conceptual diagrams (cycle, iceberg, scale, venn, pyramid, or quadrant).`,
              '- Include at least one interactive reactive explainer (`<dk-state>` with `<dk-slider>` and `<dk-out>`) or `<dk-compare>` where it clarifies trade-offs.',
              '- Optionally generate a `studio_url` link so the reader can remix the main diagram live.',
              '- Validate the finished HTML with `validate_html`.',
            ].join('\n'),
          },
        },
      ],
    };
  }

  if (name === 'create-slides') {
    const slides = args.slides || '8';
    const theme = args.theme || 'light';
    return {
      description: `Create a docs-kit slide deck about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create a ${slides}-slide visual presentation deck about "${topic}" as a single docs-kit v${VERSION} HTML file.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="slides"></script>\` with \`data-theme="${theme}"\`.`,
              '- Separate slides with `---` inside `<script type="text/markdown">`.',
              '- Keep each slide scannable (max 3-5 bullets or 1 primary visual: `<dk-flow>`, `<dk-diagram>`, `<dk-scene>`, `<dk-illust>`, `<dk-kpi>`, or `<dk-cards>`).',
              '- Avoid dense walls of text; let visuals carry the narrative.',
              '- Validate the generated file with `validate_html`.',
            ].join('\n'),
          },
        },
      ],
    };
  }

  throw new Error(`Unknown prompt: ${name}`);
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'list_tools': {
      const tools = listTools(args);
      return {
        content: [{ type: 'text', text: JSON.stringify({ count: tools.length, tools }, null, 2) }],
      };
    }
    case 'get_tool_docs': {
      const res = getToolDocs(args);
      return {
        content: [{ type: 'text', text: res.content }],
      };
    }
    case 'list_illustrations': {
      const res = listIllustrations(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'scaffold_page': {
      const res = scaffoldPage(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'studio_url': {
      const res = studioUrl(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'validate_html': {
      const res = await validateHtml(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'bake_page': {
      const res = await bakePage(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

// ============================================================================
// Stdio JSON-RPC 2.0 Transport
// ============================================================================

function sendJson(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function sendResult(id, result) {
  sendJson({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  sendJson({ jsonrpc: '2.0', id, error: err });
}

async function dispatchMessage(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    if (msg && Object.prototype.hasOwnProperty.call(msg, 'id')) {
      sendError(msg.id, -32600, 'Invalid Request');
    }
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const { id, method, params = {} } = msg;

  // Notifications have no id and MUST NOT receive a response
  if (!hasId) {
    if (method === 'notifications/initialized' || method === 'notifications/cancelled') return;
    return;
  }

  try {
    switch (method) {
      case 'initialize': {
        const clientVer = typeof params?.protocolVersion === 'string' ? params.protocolVersion : '';
        const negotiated = SUPPORTED_PROTOCOLS.has(clientVer) ? clientVer : DEFAULT_PROTOCOL;
        sendResult(id, {
          protocolVersion: negotiated,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            prompts: { listChanged: false },
          },
          serverInfo: {
            name: 'docs-kit',
            version: VERSION,
          },
          instructions: 'Zero-build docs-kit MCP server. Discover tools with list_tools, load focused docs with get_tool_docs, browse SVGs with list_illustrations, create pages with scaffold_page, generate Studio links with studio_url, lint with validate_html, and compile offline HTML with bake_page.',
        });
        break;
      }

      case 'ping':
        sendResult(id, {});
        break;

      case 'tools/list':
        sendResult(id, { tools: MCP_TOOLS });
        break;

      case 'tools/call': {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        if (!toolName) {
          sendError(id, -32602, 'Invalid params: missing tool name');
          break;
        }
        try {
          const result = await handleToolCall(toolName, toolArgs);
          sendResult(id, result);
        } catch (err) {
          sendResult(id, {
            isError: true,
            content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
          });
        }
        break;
      }

      case 'resources/list':
        sendResult(id, { resources: listResources() });
        break;

      case 'resources/read': {
        const uri = params?.uri;
        if (!uri) {
          sendError(id, -32602, 'Invalid params: missing uri');
          break;
        }
        try {
          sendResult(id, { contents: readResource(uri) });
        } catch (err) {
          sendError(id, -32002, err instanceof Error ? err.message : String(err));
        }
        break;
      }

      case 'prompts/list':
        sendResult(id, { prompts: MCP_PROMPTS });
        break;

      case 'prompts/get': {
        const pName = params?.name;
        if (!pName) {
          sendError(id, -32602, 'Invalid params: missing prompt name');
          break;
        }
        try {
          sendResult(id, getPrompt(pName, params?.arguments || {}));
        } catch (err) {
          sendError(id, -32602, err instanceof Error ? err.message : String(err));
        }
        break;
      }

      default:
        sendError(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    process.stderr.write(`[docs-kit-mcp] internal error handling ${method}: ${err?.stack || err}\n`);
    sendError(id, -32603, err instanceof Error ? err.message : 'Internal error');
  }
}

export function runMcpServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  // Serialize async handlers so responses remain cleanly ordered and stdin EOF waits for in-flight work
  let queue = Promise.resolve();

  rl.on('line', line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      sendError(null, -32700, `Parse error: ${err.message}`);
      return;
    }
    queue = queue.then(() => dispatchMessage(parsed)).catch(err => {
      process.stderr.write(`[docs-kit-mcp] dispatch error: ${err?.stack || err}\n`);
    });
  });

  rl.on('close', () => {
    queue.finally(() => process.exit(0));
  });
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === __filename;
  }
}

if (isMainModule()) {
  runMcpServer();
}
