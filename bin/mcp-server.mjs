#!/usr/bin/env node
/**
 * VizBox zero-dependency MCP Server (stdio JSON-RPC 2.0) & shared pure-Node helpers.
 *
 * Launch directly:
 *   node bin/mcp-server.mjs
 *   npx -y vizbox mcp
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
export const CDN_BASE = `https://cdn.jsdelivr.net/npm/vizbox@${VERSION}`;
export const STUDIO_BASE = 'https://tannc28.github.io/vizbox/portal/builder.html';

export const SHELLS = [
  { id: 'artifact', description: 'Zero-lock-in AI artifact canvas using headless core.js with a clean custom <style> block around <vz-*> widgets' },
  { id: 'headless', description: 'core.js only — zero global layout CSS, zero TOC, drops cleanly into any site or custom framework' },
  { id: 'doc', description: 'Technical documentation with sticky left TOC, copyable headings, and compact callouts' },
  { id: 'blog', description: 'Single-column editorial essay layout with wide-bleed diagrams and figures' },
  { id: 'magazine', description: 'Editorial article shell with serif headlines, pull quotes, and multi-column grids' },
  { id: 'slides', description: 'Keyboard-navigable presentation deck (split on ---) with grid overview (G)' },
  { id: 'bento', description: 'Modular bento card dashboard layout for showcases and launch pages' },
  { id: 'none', description: 'page.js Markdown + <vz-*> widgets with zero shell layout CSS' },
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

const CDN_TAG_RE = /(<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*["'])https:\/\/cdn\.jsdelivr\.net\/(?:npm\/vizbox|gh\/tannc28\/vizbox)@[^/"']+\//gi;
const CDN_PRESENT_RE = /https:\/\/cdn\.jsdelivr\.net\/(?:npm\/vizbox|gh\/tannc28\/vizbox)@/i;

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
  for (const m of raw.matchAll(/VZ\.define\(\s*['"]([a-z0-9-]+)['"]/g)) tags.add(m[1]);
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
    const subTags = [...new Set([
      ...defined.filter(t => t !== entry.tag),
      ...entry.aliases.filter(a => a.startsWith('vz-') && a !== entry.tag),
    ])];

    byPath.set(relJs, {
      tag: entry.tag,
      category: cat,
      summary: extractSummary(header),
      path: relJs,
      needs: entry.needs,
      eager: entry.eager,
      subTags,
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
      const primary = defined[0] || `vz-${file.replace(/\.js$/, '')}`;
      const header = extractHeaderComment(absJs);
      byPath.set(relJs, {
        tag: primary,
        category: cat,
        summary: extractSummary(header),
        path: relJs,
        needs: [],
        eager: true,
        subTags: defined.slice(1),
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
      const hay = [t.tag, t.category, t.summary, t.path, ...t.subTags, t._header].join(' ').toLowerCase();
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
  if (norm === 'shells' || norm === 'themes' || norm === 'headless' || norm === 'artifact') {
    return { source: 'llms/shells.txt', content: fs.readFileSync(path.join(KIT_ROOT, 'llms', 'shells.txt'), 'utf8') };
  }
  if (TOOL_CATEGORIES.includes(norm)) {
    const p = path.join(KIT_ROOT, 'llms', `${norm}.txt`);
    if (fs.existsSync(p)) return { source: `llms/${norm}.txt`, content: fs.readFileSync(p, 'utf8') };
  }
  if (norm === 'stamps' || norm === 'vz-stamps' || norm === 'vz_stamps') {
    const abs = path.join(KIT_ROOT, 'tools/illustrate/stamps.js');
    const hdr = extractHeaderComment(abs);
    return { source: 'tools/illustrate/stamps.js', content: `# vz-stamps\n\n\`\`\`text\n${hdr}\n\`\`\`\n` };
  }

  // Helpful short aliases
  const shortMap = {
    cmd: 'vz-command',
    alert: 'vz-callout',
    admonition: 'vz-callout',
    card: 'vz-cards',
    sketch: 'vz-svg',
    copy: 'vz-copy-md',
    markdown: 'vz-copy-md',
    mermaid: 'vz-seq',
    stick: 'vz-motion',
    'stick-scene': 'vz-motion',
    isometric: 'vz-iso',
    isoflow: 'vz-iso',
    magiccode: 'vz-magic-code',
    'magic-move': 'vz-magic-code',
    bytefield: 'vz-packet',
    ebnf: 'vz-railroad',
    syntax: 'vz-railroad',
    algorithm: 'vz-algo',
    gitgraph: 'vz-git',
    'state-machine': 'vz-fsm',
    statemachine: 'vz-fsm',
    xstate: 'vz-fsm',
  };
  const lookup = shortMap[norm] || norm;

  const catalog = listTools({ category: 'all' });
  const match = catalog.find(t => {
    const stem = path.basename(t.path, '.js');
    return t.tag === lookup
      || t.tag === `vz-${lookup}`
      || stem === lookup
      || t.subTags.includes(lookup)
      || t.subTags.includes(`vz-${lookup}`);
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
  const seen = new Set();
  const offlineLicenses = { doodle: 'CC0-1.0', human: 'CC0-1.0', spot: 'MIT' };

  // 1. Offline art-pack (58 open-licensed SVGs: doodle:*, human:*, spot:*)
  const packPath = path.join(KIT_ROOT, 'tools/illustrate/art-pack.js');
  if (fs.existsSync(packPath)) {
    const raw = fs.readFileSync(packPath, 'utf8');
    const eqIdx = raw.indexOf('window.VZ_ART_PACK');
    if (eqIdx !== -1) {
      const braceStart = raw.indexOf('{', eqIdx);
      const jsonStr = raw.slice(braceStart).trim().replace(/;\s*$/, '');
      const data = JSON.parse(jsonStr);
      for (const [name, entry] of Object.entries(data)) {
        const p = entry.pack || name.split(':')[0] || 'custom';
        const label = entry.label || name;
        seen.add(name);
        items.push({
          name,
          pack: p,
          label,
          license: offlineLicenses[p] || 'CC0-1.0',
          offline: true,
          tag: `<vz-illust name="${name}" height="220"></vz-illust>`,
          fence: `\`\`\`illust height=220\nname: ${name}\n\`\`\``,
        });
      }
    }
  }

  // 2. Curated on-demand CDN catalogs from tools/illustrate/illust.js
  const illustPath = path.join(KIT_ROOT, 'tools/illustrate/illust.js');
  if (fs.existsSync(illustPath)) {
    const raw = fs.readFileSync(illustPath, 'utf8');
    const cdnCatalogs = [
      ['DOODLE_CDN_CATALOG', 'doodle',   'CC0-1.0',    3],
      ['HUMAN_CDN_CATALOG',  'human',    'CC0-1.0',    3],
      ['FLOWBITE_CATALOG',   'flowbite', 'MIT',        2],
      ['GITLAB_CATALOG',     'gitlab',   'MIT',        2],
      ['PEEP_CATALOG',       'peep',     'CC0-1.0',    2],
      ['VJY_CATALOG',        'vjy',      'MIT',        3],
      ['CARBON_CATALOG',     'carbon',   'Apache-2.0', 2],
    ];
    for (const [varName, packId, license, cols] of cdnCatalogs) {
      const catMatch = raw.match(new RegExp(`const\\s+${varName}\\s*=\\s*\\[([\\s\\S]*?)\\];`));
      if (!catMatch) continue;
      const rowRe = cols === 3
        ? /\[\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*\]/g
        : /\[\s*'([^']+)'\s*,\s*'([^']+)'\s*\]/g;
      for (const m of catMatch[1].matchAll(rowRe)) {
        const name = m[1];
        if (seen.has(name)) continue;
        seen.add(name);
        const label = cols === 3 ? m[3] : m[2];
        items.push({
          name,
          pack: packId,
          label,
          license,
          offline: false,
          tag: `<vz-illust name="${name}" height="220"></vz-illust>`,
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

Visual presentation powered by VizBox v${VERSION}

---

## Architecture Overview

\`\`\`flow static ortho
zone client "Client" tone=info
  app [device] "Browser" : Zero-build HTML
zone edge "Runtime" tone=accent
  core [service] "VizBox" : Lazy Web Components
  svg [service] "SVG / PNG" : Standalone export

app -> core : "Load once"
core -> svg : "Export" (ok)
\`\`\`

---

## Key Metrics

\`\`\`kpi cols=3
Bundle size | 15 KB | zero deps ok | 420,180,95,40,15
Tools       | 66    | on-demand info | 12,28,44,56,66
Lock-in     | 0%    | static SVG ok | 100,60,25,5,0
\`\`\`
`;
  }

  if (shell === 'doc') {
    return `# ${title}

> Technical specification scaffolded with VizBox v${VERSION} (\`data-shell="doc"\`).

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

A modular bento showcase page built with VizBox v${VERSION}.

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

An interactive editorial page crafted with **VizBox v${VERSION}**.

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

- Edit this Markdown block and save — changes refresh live with \`vizbox dev\`.
- Export any diagram to standalone SVG/PNG or bake the entire page offline with \`vizbox bake\`.
`;
}

/**
 * Generates a clean single-file HTML5 page using headless core.js (artifact / headless) or page.js shells.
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
  if (cdn === 'local' || cdn === 'dev') baseUrl = '/__vz_kit';
  else if (cdn && cdn !== 'jsdelivr') baseUrl = String(cdn).replace(/\/+$/, '');

  let html;
  if (sh === 'artifact') {
    const bodyContent = markdown
      ? markdown
      : `  <section class="card">
    <h2>System Flow</h2>
    <vz-flow route="ortho" caption="Headless widgets drop directly into any custom layout">
      <script type="text/plain">
        zone canvas "Custom Artifact Canvas" tone=info
          layout [user] "Your HTML & CSS" : 100% layout freedom
        zone vz "VizBox Core" tone=accent
          widgets [service] "<vz-*> Widgets" : Lazy Web Components
          export [service] "SVG / PNG" : Standalone zero-lock-in export
        layout -> widgets : "Compose freely"
        widgets -> export : "Export cleanly" (ok)
      </script>
    </vz-flow>
  </section>

  <section class="artifact-grid">
    <div class="card">
      <h2>Interactive Simulator</h2>
      <vz-state rps="240" cache="true">
        <vz-slider bind="rps" min="40" max="800" step="20" unit=" req/s" label="Incoming traffic"></vz-slider>
        <vz-toggle bind="cache" label="Edge cache enabled"></vz-toggle>
        <p class="metric-line">Origin load: <vz-out expr="round(cache ? rps * 0.2 : rps)" unit=" req/s" tone-expr="(cache ? rps * 0.2 : rps) > 300 ? 'bad' : 'ok'"></vz-out></p>
      </vz-state>
    </div>

    <div class="card">
      <h2>Key Metrics</h2>
      <vz-kpi cols="2">
        <script type="text/plain">
          Bundle  | 15 KB | zero deps ok | 320,180,90,40,15
          Lock-in | 0%    | headless ok  | 100,60,25,5,0
        </script>
      </vz-kpi>
    </div>
  </section>`;

    html = `<!doctype html>
<html lang="en" data-theme="${th}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<script src="${baseUrl}/core.js" defer></script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    font: 15px/1.6 var(--vz-sans, system-ui, -apple-system, sans-serif);
    background: var(--vz-bg, #ffffff);
    color: var(--vz-ink, #111827);
  }
  .artifact {
    max-width: 1040px;
    margin: 0 auto;
    padding: 2rem 1.5rem 4rem;
    display: grid;
    gap: 1.5rem;
  }
  .artifact-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid var(--vz-line, #e5e7eb);
  }
  .artifact-head h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.02em; }
  .artifact-head p { margin: 0.35rem 0 0; color: var(--vz-muted, #6b7280); font-size: 0.95rem; }
  .artifact-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
    gap: 1.25rem;
    align-items: start;
  }
  .card {
    background: var(--vz-surface, #f9fafb);
    border: 1px solid var(--vz-line, #e5e7eb);
    border-radius: 12px;
    padding: 1.25rem;
  }
  .card h2 { margin: 0 0 0.75rem; font-size: 1rem; }
  .metric-line { margin: 0.75rem 0 0; font-size: 0.95rem; }
</style>
</head>
<body>
<main class="artifact">
  <header class="artifact-head">
    <div>
      <h1>${escHtml(title)}</h1>
      <p>Custom AI artifact powered by VizBox headless <code>core.js</code> — zero CSS lock-in.</p>
    </div>
    <button type="button" class="vz-btn" onclick="window.VZ?.cycleTheme()">Switch theme</button>
  </header>

${bodyContent}
</main>
</body>
</html>
`;
  } else if (sh === 'headless') {
    const bodyContent = markdown
      ? markdown
      : `  <h1>${escHtml(title)}</h1>
  <p>Headless mode uses <code>core.js</code> only — your site owns 100% of layout, typography, and CSS.</p>

  <vz-scene style="clean" layout="strip" cols="2" caption="Standalone exportable storyboard">
    <vz-panel title="1 · Drop in core.js">
      <vz-actor hair="short" pose="sit-desk" prop="laptop" at="50,70" tone="accent" label="Developer"></vz-actor>
    </vz-panel>
    <vz-panel title="2 · Zero CSS conflicts">
      <vz-actor hair="bob" pose="celebrate" mood="happy" at="50,70" tone="ok" say="Fits right in!"></vz-actor>
    </vz-panel>
  </vz-scene>`;

    html = `<!doctype html>
<html lang="en" data-theme="${th}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<script src="${baseUrl}/core.js" defer></script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.7 system-ui, -apple-system, sans-serif; background: var(--vz-bg, #fff); color: var(--vz-ink, #111); }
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
  const validModes = new Set([
    'scene', 'motion', 'iso', 'illust', 'diagram', 'flow', 'git', 'fsm',
    'mindmap', '3d', 'roadmap', 'algo', 'gantt', 'erd', 'board',
    'magic-code', 'packet', 'railroad', 'sankey', 'api', 'schema', 'kpi', 'tree',
  ]);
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
 * Spawns an ephemeral local HTTP server that mounts docRoot at / and KIT_ROOT at /__vz_kit/.
 * When rewriteCdn is true, <script src> and <link href> pointing to the VizBox CDN are rewritten
 * in-memory to /__vz_kit/ so offline and pre-publish validation/baking/export work seamlessly.
 */
export async function startEphemeralServer(docRoot, { rewriteCdn = false } = {}) {
  const rootResolved = path.resolve(docRoot);
  const kitResolved = path.resolve(KIT_ROOT);

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);

      let baseDir = rootResolved;
      let isKitMount = false;
      if (pathname === '/__vz_kit' || pathname.startsWith('/__vz_kit/')) {
        baseDir = kitResolved;
        pathname = pathname.slice('/__vz_kit'.length) || '/';
        isKitMount = true;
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

      const ext = path.extname(filePath).toLowerCase();
      if (rewriteCdn && !isKitMount && (ext === '.html' || ext === '.htm')) {
        const html = fs.readFileSync(filePath, 'utf8').replace(CDN_TAG_RE, '$1/__vz_kit/');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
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
  } else if (clean.startsWith('/__vz_kit/')) {
    resolved = path.join(KIT_ROOT, clean.slice('/__vz_kit/'.length));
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
  const needsHttp = sourceHtml.includes('/__vz_kit/') || CDN_PRESENT_RE.test(sourceHtml);
  let server = null;
  let targetUrl = `${pathToFileURL(absPath).href}?eager`;

  try {
    if (needsHttp) {
      const kitResolved = path.resolve(KIT_ROOT);
      let serveRoot = path.dirname(absPath);
      let relEntry = encodeURIComponent(path.basename(absPath));
      if (absPath.startsWith(kitResolved + path.sep)) {
        serveRoot = kitResolved;
        relEntry = path.relative(kitResolved, absPath).split(path.sep).map(encodeURIComponent).join('/');
      }
      server = await startEphemeralServer(serveRoot, { rewriteCdn: true });
      targetUrl = `${server.origin}/${relEntry}?eager`;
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

    // 1. .vz-error blocks
    const errorBlocks = [];
    for (const m of dom.matchAll(/class="[^"]*\bvz-error\b[^"]*"[^>]*>([^<]*)/g)) {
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
      ['vz-illust', ['<svg']],
      ['vz-scene', ['<svg']],
      ['vz-diagram', ['<svg']],
      ['vz-excalidraw', ['<svg']],
      ['vz-flow', ['class="df-node']],
      ['vz-chart', ['<svg', '<canvas']],
      ['vz-kpi', ['<svg']],
      ['vz-api', ['class="dapi-card"']],
      ['vz-tree', ['class="dtree-card"']],
      ['vz-schema', ['class="dsch-card"']],
      ['vz-copy-md', ['class="vz-btn']],
      ['vz-callout', ['class="', '<details']],
      ['vz-cards', ['class="', '<vz-card', '<a ', '<div']],
      ['vz-command', ['class="', '<button', '<code']],
      ['vz-motion', ['<canvas']],
      ['vz-iso', ['<svg']],
      ['vz-magic-code', ['class="vzmc-']],
      ['vz-roadmap', ['<svg']],
      ['vz-packet', ['<svg']],
      ['vz-railroad', ['<svg']],
      ['vz-algo', ['<svg']],
      ['vz-git', ['<svg']],
      ['vz-fsm', ['<svg']],
      ['vz-sankey', ['<svg']],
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
      if (dom.includes('data-vz-base-css') || dom.includes('data-vz-shell-css')) {
        errs.push('headless violation: shell CSS was loaded');
      }
    }

    const headings = (visibleDom.match(/<h[1-6]\b/gi) || []).length;
    const widgets = (visibleDom.match(/<vz-[a-z0-9-]+\b/gi) || []).length;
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

  if (serverOrigin && clean.startsWith(`${serverOrigin}/__vz_kit/`)) {
    return path.join(KIT_ROOT, decodeURIComponent(clean.slice(`${serverOrigin}/__vz_kit/`.length)));
  }
  if (serverOrigin && clean.startsWith(`${serverOrigin}/`)) {
    return path.join(baseDir, decodeURIComponent(clean.slice(serverOrigin.length + 1)));
  }
  if (clean.startsWith('/__vz_kit/')) {
    return path.join(KIT_ROOT, decodeURIComponent(clean.slice('/__vz_kit/'.length)));
  }
  // Inline local kit files even when referenced via jsDelivr CDN
  const cdnMatch = clean.match(/^https:\/\/cdn\.jsdelivr\.net\/(?:npm\/vizbox|gh\/tannc28\/vizbox)@[^/]+\/(.+)$/);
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
 * Pure-Node port of bin/bake.py: compiles any VizBox page into a single zero-CDN offline HTML file.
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
  const needsHttp = sourceHtml.includes('/__vz_kit/') || CDN_PRESENT_RE.test(sourceHtml);
  let server = null;
  let targetUrl = `${pathToFileURL(src).href}?eager`;
  let baseDir = path.dirname(src);

  try {
    if (needsHttp) {
      const kitResolved = path.resolve(KIT_ROOT);
      let serveRoot = path.dirname(src);
      let relEntry = encodeURIComponent(path.basename(src));
      if (src.startsWith(kitResolved + path.sep)) {
        serveRoot = kitResolved;
        relEntry = path.relative(kitResolved, src).split(path.sep).map(encodeURIComponent).join('/');
      }
      baseDir = serveRoot;
      server = await startEphemeralServer(serveRoot, { rewriteCdn: true });
      targetUrl = `${server.origin}/${relEntry}?eager`;
    }

    const { dom, log } = await runChromeDumpDom(chrome, targetUrl);
    if (!dom.trim()) {
      throw new Error(`Chrome returned empty DOM for ${src}\n${log}`);
    }

    let baked = dom;
    // Strip dynamic kit script tags and prefetch links so the baked page has zero runtime / CDN dependency
    baked = baked.replace(/<script[^>]+src=["'][^"']*(?:core|page|vendor\/|tools\/)[^"']*\.js["'][^>]*><\/script>\s*/gi, '');
    baked = baked.replace(/<link[^>]+rel=["']prefetch["'][^>]*>\s*/gi, '');
    baked = baked.replace(/\bvz-css-wait\b/g, '');

    const { html: inlinedHtml, inlinedStylesheets } = inlineStylesheets(baked, baseDir, server?.origin);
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

/**
 * Snapshot DOM built by a page's own scripts into the HTML file, so script-less static previews
 * (file:// previews, attachments, mail clients) still show it.
 *
 * Every element carrying the `data-vz-prerender` attribute is a container the page fills with
 * `el.innerHTML = ...`. The step (1) empties the marked containers in the source, (2) loads a probe
 * copy in headless Chrome, which serializes each container's innerHTML into a <textarea> after load,
 * and (3) writes each innerHTML back into the matching empty container of the source.
 * Re-running is idempotent because step (1) always starts from empty containers.
 */
const PRERENDER_ATTR = 'data-vz-prerender';
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** Finds marked containers in source order: [{ tag, innerStart, innerEnd }]. */
function findPrerenderContainers(html) {
  const openRe = new RegExp(`<([a-zA-Z][\\w:-]*)\\b(?:[^>"']|"[^"]*"|'[^']*')*?\\b${PRERENDER_ATTR}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'g');
  const found = [];
  let m;
  let from = 0;
  while ((m = openRe.exec(html)) !== null) {
    if (m.index < from) continue; // nested inside an earlier marked container: owned by the outer one
    const tag = m[1].toLowerCase();
    if (VOID_TAGS.has(tag) || m[0].endsWith('/>')) continue;
    const innerStart = m.index + m[0].length;
    const tagRe = new RegExp(`<(/?)${tag}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi');
    tagRe.lastIndex = innerStart;
    let depth = 1;
    let t;
    let innerEnd = -1;
    while ((t = tagRe.exec(html)) !== null) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) { innerEnd = t.index; break; }
    }
    if (innerEnd < 0) throw new Error(`prerender: unclosed <${tag}> marked with ${PRERENDER_ATTR}`);
    found.push({ tag, innerStart, innerEnd });
    from = innerEnd;
  }
  return found;
}

export async function prerenderPage({ input, output } = {}) {
  if (!input) throw new Error('Missing required parameter: input');
  const src = path.resolve(input);
  if (!fs.existsSync(src)) throw new Error(`file not found: ${src}`);
  const chrome = findChrome();
  if (!chrome) throw new Error('prerender needs google-chrome or chromium (set CHROME=/path/to/chrome)');
  const outPath = output ? path.resolve(output) : src;

  // 1. Empty every marked container.
  const original = fs.readFileSync(src, 'utf8');
  const emptied = [];
  let cursor = 0;
  const containers = findPrerenderContainers(original);
  if (!containers.length) throw new Error(`no element carries ${PRERENDER_ATTR} in ${src}`);
  for (const c of containers) {
    emptied.push(original.slice(cursor, c.innerStart));
    cursor = c.innerEnd;
  }
  emptied.push(original.slice(cursor));
  const emptyHtml = emptied.join('');

  // 2. Probe copy next to the source (relative assets keep working); removed afterwards.
  const probeScript =
    `<script>addEventListener('load',function(){setTimeout(function(){` +
    `var o=[].map.call(document.querySelectorAll('[${PRERENDER_ATTR}]'),function(e){return e.innerHTML});` +
    `var t=document.createElement('textarea');t.id='__vz_prerender';t.textContent=JSON.stringify(o);` +
    `document.body.appendChild(t)},800)});</script>`;
  const bodyEnd = emptyHtml.toLowerCase().lastIndexOf('</body>');
  const probeHtml = bodyEnd >= 0 ? emptyHtml.slice(0, bodyEnd) + probeScript + emptyHtml.slice(bodyEnd) : emptyHtml + probeScript;
  const probePath = path.join(path.dirname(src), `.${path.basename(src)}.prerender-probe.html`);
  const needsHttp = emptyHtml.includes('/__vz_kit/') || CDN_PRESENT_RE.test(emptyHtml);
  let server = null;
  let dom;
  try {
    fs.writeFileSync(probePath, probeHtml, 'utf8');
    let targetUrl = `${pathToFileURL(probePath).href}?eager`;
    if (needsHttp) {
      const kitResolved = path.resolve(KIT_ROOT);
      let serveRoot = path.dirname(src);
      let rel = encodeURIComponent(path.basename(probePath));
      if (src.startsWith(kitResolved + path.sep)) {
        serveRoot = kitResolved;
        rel = path.relative(kitResolved, probePath).split(path.sep).map(encodeURIComponent).join('/');
      }
      server = await startEphemeralServer(serveRoot, { rewriteCdn: true });
      targetUrl = `${server.origin}/${rel}?eager`;
    }
    ({ dom } = await runChromeDumpDom(chrome, targetUrl));
  } finally {
    if (server) await server.close();
    fs.rmSync(probePath, { force: true });
  }

  // 3. Read the snapshot back. A <textarea> serializes text with &amp; &lt; &gt; escaped.
  const m = /<textarea id="__vz_prerender">([\s\S]*?)<\/textarea>/.exec(dom);
  if (!m) throw new Error('prerender: probe produced no snapshot (page did not reach load, or Chrome failed)');
  const raw = m[1].replace(/&(amp|lt|gt|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', nbsp: ' ' })[e]);
  const parts = JSON.parse(raw);
  if (parts.length !== containers.length) {
    throw new Error(`prerender: source has ${containers.length} marked container(s) but the loaded page has ${parts.length}; do not create marked elements from script`);
  }
  const empty = parts.map((p, i) => (p.trim() ? -1 : i)).filter(i => i >= 0);
  if (empty.length) throw new Error(`prerender: ${empty.length} marked container(s) stayed empty after load (index ${empty.join(', ')})`);

  const out = [];
  cursor = 0;
  containers.forEach((c, i) => {
    out.push(original.slice(cursor, c.innerStart), parts[i]);
    cursor = c.innerEnd;
  });
  out.push(original.slice(cursor));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, out.join(''), 'utf8');
  return { input: src, output: outPath, containers: containers.length, bytes: fs.statSync(outPath).size };
}

// ============================================================================
// MCP Tool, Resource, and Prompt Definitions
// ============================================================================

const MCP_TOOLS = [
  {
    name: 'list_tools',
    description: 'List all VizBox <vz-*> web components parsed live from core.js and tool module headers. Filter by category or search query.',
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
          description: 'Optional case-insensitive search substring (matches tag, summary, subTags, or header).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_tool_docs',
    description: 'Get focused documentation and matching recipes for a single VizBox tool (e.g. "vz-flow", "vz-illust", "vz-callout", "shells", "AGENTS").',
    inputSchema: {
      type: 'object',
      properties: {
        tool: {
          type: 'string',
          description: 'Tool tag or short name (e.g. "vz-flow", "flow", "illust", "shells", "AGENTS").',
        },
      },
      required: ['tool'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_illustrations',
    description: 'List curated vector illustrations for <vz-illust> (58 offline SVGs + 268 curated on-demand CDN scenes across 8 permissive open-source packs: doodle, human, spot, flowbite, gitlab, peep, vjy, carbon; 2,200+ total reachable on-demand).',
    inputSchema: {
      type: 'object',
      properties: {
        pack: {
          type: 'string',
          enum: ['all', 'doodle', 'human', 'spot', 'flowbite', 'gitlab', 'peep', 'vjy', 'carbon'],
          description: 'Illustration pack filter (default: "all").',
        },
        query: {
          type: 'string',
          description: 'Optional search keyword (e.g. "coffee", "pipeline", "server", "kubernetes", "coding").',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'scaffold_page',
    description: 'Generate a clean single-file HTML5 VizBox page (custom AI artifact or headless core.js with zero lock-in, or an instant page.js shell) and optionally write it to outPath.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'HTML document title.' },
        shell: {
          type: 'string',
          enum: ['artifact', 'headless', 'doc', 'blog', 'magazine', 'slides', 'bento', 'none'],
          description: 'Layout mode (default: "blog"). Use "artifact" for a clean custom AI artifact canvas on headless core.js, or "headless" to drop <vz-*> widgets into any existing site with 0% layout CSS.',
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
          description: 'Optional Markdown body (or raw HTML body when shell="artifact" or shell="headless").',
        },
        cdn: {
          type: 'string',
          description: 'Asset base: "jsdelivr" (pinned CDN, default), "local" (/__vz_kit for offline dev), or custom base URL.',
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
          enum: [
            'scene', 'motion', 'iso', 'illust', 'diagram', 'flow', 'git', 'fsm',
            'mindmap', '3d', 'roadmap', 'algo', 'gantt', 'erd', 'board',
            'magic-code', 'packet', 'railroad', 'sankey', 'api', 'schema', 'kpi', 'tree',
          ],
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
    description: 'Validate a local VizBox HTML page using headless Chrome (--dump-dom), checking .vz-error blocks, uncaught JS errors, broken images, rendered <vz-*> widgets, and optional headless isolation.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Path to local HTML file.' },
        headless: { type: 'boolean', description: 'Assert core.js headless isolation (zero .toc or shell CSS).' },
        expectErrors: { type: 'integer', minimum: 0, description: 'Expected number of .vz-error blocks (default: 0).' },
      },
      required: ['file'],
      additionalProperties: false,
    },
  },
  {
    name: 'bake_page',
    description: 'Compile a local VizBox HTML page into a single, zero-CDN offline static HTML file with inlined CSS and pre-rendered widgets.',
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
  {
    name: 'prerender_page',
    description: 'Snapshot DOM that a page\'s own scripts build into the HTML file, so script-less static previews still show it. Fills every element marked data-vz-prerender with the innerHTML it has after load; idempotent. The page must render into marked containers with innerHTML = (not insertAdjacentHTML).',
    inputSchema: {
      type: 'object',
      properties: {
        input: { type: 'string', description: 'Path to source HTML file.' },
        output: { type: 'string', description: 'Optional destination HTML path (default: rewrite input in place).' },
      },
      required: ['input'],
      additionalProperties: false,
    },
  },
];

function listResources() {
  const resources = [
    { uri: 'vz://router', name: 'llms.txt', description: 'Compact VizBox progressive documentation router', mimeType: 'text/markdown' },
    { uri: 'vz://guide', name: 'AGENTS.md', description: 'Authoring guide, mode decision tree, and compact DSL rules', mimeType: 'text/markdown' },
    { uri: 'vz://full', name: 'llms-full.txt', description: 'Complete single-file VizBox guide and tool reference', mimeType: 'text/markdown' },
  ];

  for (const pack of [...TOOL_CATEGORIES, 'shells']) {
    const p = path.join(KIT_ROOT, 'llms', `${pack}.txt`);
    if (fs.existsSync(p)) {
      resources.push({
        uri: `vz://pack/${pack}`,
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
        uri: `vz://starters/${stem}`,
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
        uri: `vz://recipes/${file}`,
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

  if (u === 'vz://router') return readText(path.join(KIT_ROOT, 'llms.txt'), 'text/markdown');
  if (u === 'vz://guide') return readText(path.join(KIT_ROOT, 'AGENTS.md'), 'text/markdown');
  if (u === 'vz://full') return readText(path.join(KIT_ROOT, 'llms-full.txt'), 'text/markdown');

  if (u.startsWith('vz://pack/')) {
    const pack = u.slice('vz://pack/'.length).replace(/\.txt$/, '');
    const target = safeJoin(path.join(KIT_ROOT, 'llms'), `${pack}.txt`);
    return readText(target, 'text/markdown');
  }

  if (u.startsWith('vz://starters/')) {
    const name = u.slice('vz://starters/'.length).replace(/\.html$/, '');
    const target = safeJoin(path.join(KIT_ROOT, 'starters'), `${name}.html`);
    return readText(target, 'text/html');
  }

  if (u.startsWith('vz://recipes/')) {
    const rawName = u.slice('vz://recipes/'.length);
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
    name: 'create-artifact',
    description: 'Author a fast, interactive AI artifact or custom web page using headless VizBox core.js with 100% custom layout/CSS and <vz-*> widgets (zero lock-in).',
    arguments: [
      { name: 'topic', description: 'Artifact topic, interactive explorer, or visual concept', required: true },
      { name: 'theme', description: 'Theme name: light|paper|mono|sepia|dark|blueprint (default: "light")', required: false },
      { name: 'style', description: 'Visual style: clean (default) or sketch', required: false },
    ],
  },
  {
    name: 'create-doc',
    description: 'Author a crisp technical specification or engineering design doc as a single VizBox HTML file.',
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
    description: 'Author a keyboard-navigable visual slide deck using the VizBox slides shell.',
    arguments: [
      { name: 'topic', description: 'Presentation title or subject', required: true },
      { name: 'slides', description: 'Approximate number of slides (default: "8")', required: false },
      { name: 'theme', description: 'Theme name (default: "light")', required: false },
    ],
  },
];

function getPrompt(name, args = {}) {
  const topic = args.topic || 'Untitled Topic';

  if (name === 'create-artifact') {
    const theme = args.theme || 'light';
    const style = args.style || 'clean';
    return {
      description: `Create a zero-lock-in VizBox AI artifact about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create a fast, interactive single-file HTML AI artifact about "${topic}" using headless VizBox v${VERSION}.`,
              '',
              'Requirements:',
              `- Use headless core only: \`<script src="${CDN_BASE}/core.js" defer></script>\` with \`data-theme="${theme}"\` (NO \`page.js\` shell lock-in — you own 100% of layout, grids, typography, and custom \`<style>\`).`,
              '- Start from `scaffold_page` with `shell: "artifact"` or craft a bespoke layout inheriting `--vz-*` CSS tokens (`--vz-bg`, `--vz-surface`, `--vz-ink`, `--vz-muted`, `--vz-line`, `--vz-accent`) so live theme switching via `VZ.cycleTheme()` works seamlessly.',
              '- Call `list_tools`, `get_tool_docs`, or `list_illustrations` before using any unfamiliar `<vz-*>` component so compact DSL syntax is 100% accurate.',
              `- Compose focused visual & interactive \`<vz-*>\` widgets (\`<vz-flow>\`, \`<vz-scene style="${style}" body="editorial">\`, \`<vz-diagram style="${style}">\`, \`<vz-illust>\`, \`<vz-state>\` with \`<vz-slider>\`/\`<vz-toggle>\`/\`<vz-out>\`, \`<vz-kpi>\`, \`<vz-chart>\`, \`<vz-cards>\`).`,
              '- After writing the HTML file, call `validate_html` with `headless: true` to confirm zero `.vz-error` blocks, zero JS errors, and strict headless isolation.',
            ].join('\n'),
          },
        },
      ],
    };
  }

  if (name === 'create-doc') {
    const shell = args.shell || 'doc';
    const theme = args.theme || 'light';
    const audience = args.audience ? ` targeting ${args.audience}` : '';
    return {
      description: `Create a VizBox technical document about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create a single-file HTML technical document about "${topic}"${audience} using VizBox v${VERSION}.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="${shell}" data-density="compact"></script>\` with \`data-theme="${theme}"\`.`,
              '- Call `get_tool_docs` before using any unfamiliar `<vz-*>` tool so syntax is 100% accurate.',
              '- Include a multi-zone ` ```flow static ortho ` architecture diagram, a ` ```api ` or ` ```schema ` contract block, a ` ```callout ` highlight, and a ` ```kpi ` or comparison table where helpful.',
              '- Keep visual design clean Swiss editorial (`style="clean"`, `body="editorial"`).',
              '- After writing the HTML file, call `validate_html` to confirm zero `.vz-error` blocks and zero JS errors.',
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
      description: `Create a visual VizBox explainer about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create an engaging visual explainer article about "${topic}" as a single VizBox v${VERSION} HTML file.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="blog"></script>\` with \`data-theme="${theme}"\`.`,
              '- Call `list_illustrations` to pick 1-2 fitting `<vz-illust>` spot/doodle illustrations.',
              `- Use \`style="${style}"\` with \`body="editorial"\` for any \`<vz-scene>\` storyboard panels and \`<vz-diagram>\` conceptual diagrams (cycle, iceberg, scale, venn, pyramid, or quadrant).`,
              '- Include at least one interactive reactive explainer (`<vz-state>` with `<vz-slider>` and `<vz-out>`) or `<vz-compare>` where it clarifies trade-offs.',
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
      description: `Create a VizBox slide deck about "${topic}"`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Create a ${slides}-slide visual presentation deck about "${topic}" as a single VizBox v${VERSION} HTML file.`,
              '',
              'Requirements:',
              `- Use \`<script src="${CDN_BASE}/page.js" data-shell="slides"></script>\` with \`data-theme="${theme}"\`.`,
              '- Separate slides with `---` inside `<script type="text/markdown">`.',
              '- Keep each slide scannable (max 3-5 bullets or 1 primary visual: `<vz-flow>`, `<vz-diagram>`, `<vz-scene>`, `<vz-illust>`, `<vz-kpi>`, or `<vz-cards>`).',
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
    case 'prerender_page': {
      const res = await prerenderPage(args);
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
            name: 'vizbox',
            version: VERSION,
          },
          instructions: 'Zero-build VizBox MCP server for headless AI artifacts & visual web pages. Discover <vz-*> tools with list_tools, load focused docs with get_tool_docs, browse SVGs with list_illustrations, create artifact/headless/shell pages with scaffold_page, generate Studio links with studio_url, lint with validate_html, and compile offline HTML with bake_page.',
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
    process.stderr.write(`[vizbox-mcp] internal error handling ${method}: ${err?.stack || err}\n`);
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
      process.stderr.write(`[vizbox-mcp] dispatch error: ${err?.stack || err}\n`);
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
