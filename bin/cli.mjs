#!/usr/bin/env node
/**
 * VizBox zero-dependency CLI (Node >= 20 ESM).
 *
 * Usage:
 *   npx vizbox <command> [options]
 *
 * Commands:
 *   init [file.html]       Scaffold a starter HTML page (artifact/headless core.js or page.js shell)
 *   dev [dirOrFile]        Zero-dep live-reload HTTP server with offline /__vz_kit/* mount
 *   check <files...>       Headless Chrome DOM, JS, broken-image, widget & isolation linter
 *   bake <in.html>         Compile a page into a single zero-CDN offline HTML file
 *   prerender <file>       Snapshot script-built DOM of data-vz-prerender containers into the file
 *   export-svg <file>      Extract resolved standalone SVGs (and optional 2x PNGs) via Chrome CDP
 *   mcp                    Run the stdio JSON-RPC 2.0 MCP server
 *   list [kind]            List tools, illusts, shells, themes, or starters
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  KIT_ROOT,
  VERSION,
  SHELLS,
  THEMES,
  mimeFor,
  listTools,
  listIllustrations,
  scaffoldPage,
  validateHtml,
  bakePage,
  prerenderPage,
  findChrome,
  startEphemeralServer,
  runMcpServer,
} from './mcp-server.mjs';

const __filename = fileURLToPath(import.meta.url);

// ============================================================================
// Argument Parsing & Help
// ============================================================================

function parseArgs(argv, booleanFlags = new Set()) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        if (booleanFlags.has(key)) {
          flags[key] = true;
        } else if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
          flags[key] = argv[++i];
        } else {
          flags[key] = true;
        }
      }
    } else if (arg.startsWith('-') && arg.length === 2) {
      const key = arg.slice(1);
      if (booleanFlags.has(key)) {
        flags[key] = true;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        flags[key] = argv[++i];
      } else {
        flags[key] = true;
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function printHelp() {
  const help = `vizbox v${VERSION} — Headless Visual Toolbox CLI & MCP Server

Usage:
  vizbox <command> [options]

Commands:
  init [file.html]        Scaffold a single-file HTML5 page (default: demo.html)
    --shell <name>        artifact | headless | doc | blog | magazine | slides | bento | none (default: blog)
    --theme <name>        light | paper | mono | sepia | dark | blueprint (default: light)
    --density <name>      compact | default | airy
    --title <text>        HTML document title
    --local               Reference /__vz_kit/* for 100% offline local dev
    --force               Overwrite destination file if it exists

  dev [dirOrFile]         Start zero-dep static server with SSE live-reload & /__vz_kit/*
    --port <number>       HTTP port (default: 4173)
    --host <addr>         Bind host (default: 127.0.0.1)
    --open                Open page in default browser

  check <files...>        Validate HTML pages with headless Chrome
    --headless            Assert core.js headless isolation (zero TOC or shell CSS)
    --expect-errors <n>   Expected .vz-error block count (default: 0)
    --json                Output machine-readable JSON

  bake <in.html>          Compile page into a standalone zero-CDN offline HTML file
    -o, --output <file>   Output HTML path (default: <stem>.static.html)

  prerender <file>        Bake script-built DOM into the HTML so static (script-less) previews show it
    -o, --output <file>   Output HTML path (default: rewrite the input in place)
                          Marks: add data-vz-prerender to containers the page fills via innerHTML =

  export-svg <file>       Extract standalone resolved SVGs (or 2x PNGs) via Chrome CDP
    -o, --output <path>   Destination .svg file or output directory
    --theme <mode>        light | dark | both | paper | mono | sepia | blueprint (default: light)
    --selector <css>      Target specific CSS selector(s)
    --png                 Also render high-DPI PNG screenshots
    --scale <n>           PNG device scale factor (default: 2)

  mcp                     Launch the stdio JSON-RPC 2.0 MCP server

  list [kind]             Browse VizBox catalog (tools | illusts | shells | themes | starters)
    --filter <q>          Case-insensitive search filter
    --category <cat>      Filter tools by category (illustrate|flow|web|interactive|data)
    --pack <pack>         Filter illustrations by pack (doodle|human|spot|flowbite)
    --json                Output machine-readable JSON

Options:
  -h, --help              Show this help message
  -v, --version           Print vizbox version (${VERSION})
`;
  process.stdout.write(help);
}

// ============================================================================
// Command: init
// ============================================================================

function cmdInit(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['local', 'force', 'help', 'h']));
  if (flags.help || flags.h) {
    printHelp();
    return 0;
  }

  const target = positionals[0] || 'demo.html';
  const absOut = path.resolve(target);
  if (fs.existsSync(absOut) && !flags.force) {
    process.stderr.write(`Error: file already exists: ${target} (pass --force to overwrite)\n`);
    return 1;
  }

  const shell = flags.shell || 'blog';
  const theme = flags.theme || 'light';
  const density = flags.density || 'default';
  const stem = path.basename(target, path.extname(target));
  const defaultTitle = stem
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase()) || 'VizBox Page';
  const title = flags.title || defaultTitle;
  const cdn = flags.local ? 'local' : 'jsdelivr';

  const result = scaffoldPage({ title, shell, theme, density, cdn, outPath: absOut });
  process.stdout.write(
    `Created ${target} (${result.bytes.toLocaleString()} bytes · shell=${result.shell} · theme=${result.theme} · runtime=${cdn})\n`
    + `Preview locally:\n  npx vizbox dev ${target}\n`
  );
  return 0;
}

// ============================================================================
// Command: dev (Zero-dep HTTP server + SSE live reload + /__vz_kit/*)
// ============================================================================

const LIVE_RELOAD_SNIPPET = `\n<script data-vz-reload>(()=>{const es=new EventSource('/__vz_reload');es.onmessage=e=>{if(e.data==='reload')location.reload();};})();</script>\n`;

function injectLiveReload(html) {
  if (html.includes('data-vz-reload')) return html;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${LIVE_RELOAD_SNIPPET}</body>`);
  return html + LIVE_RELOAD_SNIPPET;
}

function openBrowser(url) {
  const platform = process.platform;
  const cmd = platform === 'darwin' ? 'open' : platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.unref();
  } catch {}
}

function renderDirListing(dirPath, urlPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
    .filter(e => !e.name.startsWith('.'))
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
  const prefix = urlPath.endsWith('/') ? urlPath : `${urlPath}/`;
  const links = entries.map(e => {
    const slash = e.isDirectory() ? '/' : '';
    const href = `${prefix}${encodeURIComponent(e.name)}${slash}`;
    return `<li><a href="${href}">${e.name}${slash}</a></li>`;
  }).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>vizbox dev — ${urlPath}</title>
<style>body{font:15px/1.6 system-ui,sans-serif;max-width:720px;margin:2.5rem auto;padding:0 1.25rem;color:#111}
h1{font-size:1.25rem;border-bottom:1px solid #e5e5e5;padding-bottom:.5rem}ul{padding-left:1.2rem}
a{color:#1d4ed8;text-decoration:none}a:hover{text-decoration:underline}</style></head>
<body><h1>Index of ${urlPath}</h1><ul>${links}</ul>${LIVE_RELOAD_SNIPPET}</body></html>`;
}

async function cmdDev(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['open', 'help', 'h']));
  if (flags.help || flags.h) {
    printHelp();
    return 0;
  }

  const targetArg = positionals[0] || '.';
  const absTarget = path.resolve(targetArg);
  if (!fs.existsSync(absTarget)) {
    process.stderr.write(`Error: path not found: ${targetArg}\n`);
    return 1;
  }

  const stat = fs.statSync(absTarget);
  const rootDir = stat.isFile() ? path.dirname(absTarget) : absTarget;
  const entryPath = stat.isFile() ? `/${encodeURIComponent(path.basename(absTarget))}` : '/';
  const host = String(flags.host || '127.0.0.1');
  const port = Number(flags.port || 4173);
  const kitResolved = path.resolve(KIT_ROOT);

  const sseClients = new Set();

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${host}:${port}`);
      let pathname = decodeURIComponent(reqUrl.pathname);

      // SSE live reload stream
      if (pathname === '/__vz_reload') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        res.write(': connected\n\n');
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
      }

      // Redirect root to specified file when started with `vizbox dev path/to/file.html`
      if (pathname === '/' && stat.isFile()) {
        res.writeHead(302, { Location: entryPath });
        res.end();
        return;
      }

      // Mount local kit assets at /__vz_kit/*
      let baseDir = rootDir;
      let isKitMount = false;
      if (pathname === '/__vz_kit' || pathname.startsWith('/__vz_kit/')) {
        baseDir = kitResolved;
        pathname = pathname.slice('/__vz_kit'.length) || '/';
        isKitMount = true;
      }

      const rel = pathname.replace(/^\/+/, '');
      let filePath = path.resolve(baseDir, rel);
      if (!filePath.startsWith(baseDir + path.sep) && filePath !== baseDir) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 Forbidden');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        const indexHtml = path.join(filePath, 'index.html');
        if (fs.existsSync(indexHtml)) {
          filePath = indexHtml;
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(renderDirListing(filePath, pathname));
          return;
        }
      }

      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`404 Not Found: ${reqUrl.pathname}`);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      if (!isKitMount && (ext === '.html' || ext === '.htm')) {
        const html = injectLiveReload(fs.readFileSync(filePath, 'utf8'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
        return;
      }

      res.writeHead(200, { 'Content-Type': mimeFor(filePath), 'Cache-Control': 'no-store' });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`500 Internal Server Error: ${err.message}`);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const baseUrl = `http://${host}:${actualPort}`;
  const openUrl = `${baseUrl}${entryPath}`;

  // File watcher for SSE live reload
  let watcher = null;
  let debounceTimer = null;
  const broadcastReload = filename => {
    if (filename && (filename.includes('.git') || filename.includes('node_modules'))) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      for (const client of sseClients) {
        try { client.write('data: reload\n\n'); } catch {}
      }
    }, 120);
  };
  try {
    watcher = fs.watch(rootDir, { recursive: true }, (_event, filename) => broadcastReload(filename));
  } catch {
    try {
      watcher = fs.watch(rootDir, (_event, filename) => broadcastReload(filename));
    } catch {}
  }

  const keepalive = setInterval(() => {
    for (const client of sseClients) {
      try { client.write(': ping\n\n'); } catch {}
    }
  }, 25000);
  keepalive.unref();

  process.stdout.write(
    `vizbox dev v${VERSION}\n`
    + `  Local:   ${openUrl}\n`
    + `  Kit:     ${baseUrl}/__vz_kit/\n`
    + `  Watch:   ${rootDir} (SSE live reload at /__vz_reload)\n`
    + `  Press Ctrl+C to stop.\n`
  );

  if (flags.open) openBrowser(openUrl);

  await new Promise(resolve => {
    const shutdown = () => {
      clearInterval(keepalive);
      if (watcher) watcher.close();
      for (const client of sseClients) {
        try { client.end(); } catch {}
      }
      server.close(() => resolve());
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  });

  return 0;
}

// ============================================================================
// Command: check
// ============================================================================

async function cmdCheck(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['headless', 'json', 'help', 'h']));
  if (flags.help || flags.h || !positionals.length) {
    if (!positionals.length) process.stderr.write('Error: specify at least one HTML file to check.\n');
    printHelp();
    return positionals.length ? 0 : 1;
  }

  const headless = Boolean(flags.headless);
  const expectErrors = flags['expect-errors'] !== undefined ? Number(flags['expect-errors']) : 0;
  const results = [];
  let failed = 0;

  for (const file of positionals) {
    const res = await validateHtml({ file, headless, expectErrors });
    results.push(res);
    if (!res.ok) failed += 1;
    if (!flags.json) {
      if (res.ok) {
        process.stdout.write(`OK   ${file}\n`);
      } else {
        process.stdout.write(`FAIL ${file}\n`);
        for (const e of res.errors) process.stdout.write(`  - ${e}\n`);
      }
    }
  }

  if (flags.json) {
    process.stdout.write(JSON.stringify({
      ok: failed === 0,
      passed: results.length - failed,
      failed,
      results,
    }, null, 2) + '\n');
  }

  return failed ? 1 : 0;
}

// ============================================================================
// Command: bake
// ============================================================================

async function cmdBake(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['help', 'h']));
  if (flags.help || flags.h || !positionals.length) {
    if (!positionals.length) process.stderr.write('Error: specify an input HTML file to bake.\n');
    printHelp();
    return positionals.length ? 0 : 1;
  }

  const input = positionals[0];
  const output = flags.o || flags.output;
  const res = await bakePage({ input, output });
  process.stdout.write(
    `baked ${path.basename(res.input)} -> ${res.output} (${res.bytes.toLocaleString()} bytes, ${res.inlinedStylesheets} stylesheet(s) inlined, zero-CDN standalone)\n`
  );
  return 0;
}

async function cmdPrerender(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['help', 'h']));
  if (flags.help || flags.h || !positionals.length) {
    if (!positionals.length) process.stderr.write('Error: specify an input HTML file to prerender.\n');
    printHelp();
    return positionals.length ? 0 : 1;
  }
  const res = await prerenderPage({ input: positionals[0], output: flags.o || flags.output });
  process.stdout.write(`prerendered ${res.containers} container(s) -> ${res.output} (${res.bytes.toLocaleString()} bytes)\n`);
  return 0;
}

// ============================================================================
// Command: export-svg (Headless Chrome CDP via built-in Node WebSocket)
// ============================================================================

function connectCdp(wsUrl) {
  if (typeof WebSocket !== 'function') {
    throw new Error('Node built-in WebSocket is required for export-svg (Node >= 22, or pass --experimental-websocket on Node 20)');
  }
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 0;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          const id = ++nextId;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej, method });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        once(eventName, timeoutMs = 15000) {
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              const set = listeners.get(eventName);
              if (set) set.delete(handler);
              rej(new Error(`CDP timeout waiting for ${eventName}`));
            }, timeoutMs);
            const handler = params => {
              clearTimeout(timer);
              res(params);
            };
            if (!listeners.has(eventName)) listeners.set(eventName, new Set());
            listeners.get(eventName).add(handler);
          });
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    });

    ws.addEventListener('message', evt => {
      let msg;
      try { msg = JSON.parse(String(evt.data)); } catch { return; }
      if (msg.id && pending.has(msg.id)) {
        const { res, rej, method } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(`CDP ${method} failed: ${msg.error.message}`));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        const set = listeners.get(msg.method);
        for (const fn of [...set]) {
          set.delete(fn);
          fn(msg.params);
        }
      }
    });

    ws.addEventListener('error', err => reject(new Error(`CDP WebSocket error: ${err?.message || 'connection failed'}`)));
  });
}

async function launchChromeCdp(chrome) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vz-cdp-'));
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--enable-unsafe-swiftshader',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1440,1000',
    '--hide-scrollbars',
    'about:blank',
  ];

  const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrBuf = '';

  const browserWs = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for Chrome DevTools endpoint.\n${stderrBuf}`)), 15000);
    child.stderr.on('data', chunk => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    child.once('error', err => { clearTimeout(timer); reject(err); });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}\n${stderrBuf}`));
    });
  });

  const debugOrigin = browserWs.replace(/^ws:/, 'http:').replace(/\/devtools\/.*$/, '');
  let pageWsUrl = null;
  for (let i = 0; i < 10; i++) {
    const listRes = await fetch(`${debugOrigin}/json/list`);
    const targets = await listRes.json();
    const pageTarget = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    if (pageTarget) {
      pageWsUrl = pageTarget.webSocketDebuggerUrl;
      break;
    }
    await new Promise(r => setTimeout(r, 100));
  }
  if (!pageWsUrl) {
    const newRes = await fetch(`${debugOrigin}/json/new?about:blank`, { method: 'PUT' }).catch(() => null);
    if (newRes?.ok) {
      const t = await newRes.json();
      pageWsUrl = t.webSocketDebuggerUrl;
    }
  }
  if (!pageWsUrl) throw new Error('Unable to locate Chrome page target WebSocket URL');

  const cdp = await connectCdp(pageWsUrl);
  return {
    cdp,
    async cleanup() {
      cdp.close();
      try { child.kill('SIGTERM'); } catch {}
      await new Promise(r => setTimeout(r, 150));
      try { child.kill('SIGKILL'); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

async function evalInPage(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Evaluation error';
    throw new Error(desc);
  }
  return res.result?.value;
}

function buildPictureSnippet(lightPath, darkPath, altText, relBase) {
  const relLight = path.relative(relBase, lightPath).replace(/\\/g, '/');
  const relDark = path.relative(relBase, darkPath).replace(/\\/g, '/');
  const lHref = relLight.startsWith('.') || relLight.startsWith('/') ? relLight : `./${relLight}`;
  const dHref = relDark.startsWith('.') || relDark.startsWith('/') ? relDark : `./${relDark}`;
  return [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${dHref}">`,
    `  <source media="(prefers-color-scheme: light)" srcset="${lHref}">`,
    `  <img alt="${altText}" src="${lHref}">`,
    '</picture>',
  ].join('\n');
}

async function cmdExportSvg(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['png', 'help', 'h']));
  if (flags.help || flags.h || !positionals.length) {
    if (!positionals.length) process.stderr.write('Error: specify an HTML or Markdown file to export.\n');
    printHelp();
    return positionals.length ? 0 : 1;
  }

  const inputArg = positionals[0];
  const absInput = path.resolve(inputArg);
  if (!fs.existsSync(absInput)) {
    process.stderr.write(`Error: file not found: ${inputArg}\n`);
    return 1;
  }

  const chrome = findChrome();
  if (!chrome) {
    process.stderr.write('Error: export-svg needs google-chrome or chromium (set CHROME=/path/to/chrome)\n');
    return 1;
  }

  const themeArg = String(flags.theme || 'light').toLowerCase();
  const themes = themeArg === 'both' ? ['light', 'dark'] : [themeArg];
  const validThemes = new Set(THEMES.map(t => t.id));
  for (const th of themes) {
    if (!validThemes.has(th)) {
      process.stderr.write(`Error: invalid theme "${th}". Choose light, dark, both, paper, mono, sepia, or blueprint.\n`);
      return 1;
    }
  }

  const wantPng = Boolean(flags.png);
  const scale = Number(flags.scale || 2) || 2;
  const selector = flags.selector ? String(flags.selector) : '';
  const outArg = flags.o || flags.output || '';
  const inputStem = path.basename(absInput, path.extname(absInput));

  // Wrap Markdown snippets in a temporary HTML page using local /__vz_kit/page.js
  let tempDir = null;
  let serveRoot;
  let relEntry;

  if (path.extname(absInput).toLowerCase() === '.md') {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vz-md-export-'));
    const mdContent = fs.readFileSync(absInput, 'utf8').replace(/<\/script/gi, '<\\/script');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${inputStem}</title>
<script src="/__vz_kit/page.js" data-shell="none"></script></head>
<body><script type="text/markdown">\n${mdContent}\n</script></body></html>`;
    const tmpHtml = path.join(tempDir, `${inputStem}.html`);
    fs.writeFileSync(tmpHtml, html, 'utf8');
    serveRoot = tempDir;
    relEntry = encodeURIComponent(`${inputStem}.html`);
  } else {
    const kitResolved = path.resolve(KIT_ROOT);
    if (absInput.startsWith(kitResolved + path.sep)) {
      serveRoot = kitResolved;
      relEntry = path.relative(kitResolved, absInput).split(path.sep).map(encodeURIComponent).join('/');
    } else {
      serveRoot = path.dirname(absInput);
      relEntry = encodeURIComponent(path.basename(absInput));
    }
  }

  const server = await startEphemeralServer(serveRoot, { rewriteCdn: true });
  let session = null;

  try {
    session = await launchChromeCdp(chrome);
    const { cdp } = session;

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 1000,
      deviceScaleFactor: scale,
      mobile: false,
    });

    const loadDone = cdp.once('Page.loadEventFired', 45000);
    await cdp.send('Page.navigate', { url: `${server.origin}/${relEntry}?eager` });
    await loadDone;

    // Wait for VizBox runtime (VZ.ready / vz:ready), all lazy tools, Mermaid renders, and fonts
    await evalInPage(cdp, `(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const deadline = Date.now() + 12000;
      if (window.VZ && !window.VZ.ready) {
        await Promise.race([
          new Promise(res => document.addEventListener('vz:ready', res, { once: true })),
          (async () => {
            while (Date.now() < deadline && !window.VZ.ready) await sleep(60);
          })(),
        ]);
      }
      if (window.VZ?.loadAll) {
        try { await window.VZ.loadAll(); } catch {}
      }
      let prevCount = -1, stable = 0;
      while (Date.now() < deadline && stable < 4) {
        const loading = document.querySelectorAll('.vzill-loading').length;
        const svgs = document.querySelectorAll('svg').length;
        if (loading === 0 && svgs === prevCount) stable++;
        else { prevCount = svgs; stable = 0; }
        await sleep(120);
      }
      if (document.fonts?.ready) {
        try { await Promise.race([document.fonts.ready, sleep(2000)]); } catch {}
      }
    })()`);

    const exportedByIndex = new Map();
    const writtenFiles = [];

    for (const theme of themes) {
      const darkPref = theme === 'dark' || theme === 'blueprint' ? 'dark' : 'light';
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: darkPref }],
      });

      await evalInPage(cdp, `(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        if (window.VZ?.setTheme) window.VZ.setTheme(${JSON.stringify(theme)}, { persist: false, silent: true });
        else document.documentElement.dataset.theme = ${JSON.stringify(theme)};
        await sleep(350);
        if (window.VZ?.loadAll) {
          try { await window.VZ.loadAll(); } catch {}
        }
        const vzBg = getComputedStyle(document.documentElement).getPropertyValue('--vz-bg').trim();
        if (vzBg && document.body) {
          const bodyBg = getComputedStyle(document.body).backgroundColor;
          if (document.body.dataset.vzExportBg === '1' || !bodyBg || bodyBg === 'rgba(0, 0, 0, 0)' || bodyBg === 'transparent') {
            document.body.dataset.vzExportBg = '1';
            document.body.style.background = vzBg;
          }
        }
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`);

      const items = await evalInPage(cdp, `(() => {
        const selector = ${JSON.stringify(selector)};
        const isSmallIcon = svg => {
          if (svg.classList.contains('ico')) return true;
          if (svg.closest('.vz-tools-bar, button, .vz-btn, .toc, .vz-slide-bar')) return true;
          const r = svg.getBoundingClientRect();
          return r.width < 24 && r.height < 24;
        };

        const resolveNestedVars = (str, cs) => {
          let out = str;
          for (let pass = 0; pass < 6 && out.includes('var('); pass++) {
            const next = out.replace(/var\\(\\s*(--[a-z0-9-]+)(?:\\s*,\\s*([^()]+))?\\)/gi, (m, k, fb) => {
              const val = cs.getPropertyValue(k).trim();
              if (val) return val;
              return fb ? fb.trim() : m;
            });
            if (next === out) break;
            out = next;
          }
          return out;
        };

        const serialize = svg => {
          const cs = getComputedStyle(svg);
          let xml = window.VZ?.serializeSVG ? window.VZ.serializeSVG(svg) : (() => {
            const clone = svg.cloneNode(true);
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            if (!clone.getAttribute('viewBox')) {
              const r = svg.getBoundingClientRect();
              if (r.width && r.height) clone.setAttribute('viewBox', '0 0 ' + Math.round(r.width) + ' ' + Math.round(r.height));
            }
            return new XMLSerializer().serializeToString(clone);
          })();
          if (xml.includes('var(')) xml = resolveNestedVars(xml, cs);
          return xml;
        };

        const targets = [];
        if (selector) {
          for (const el of document.querySelectorAll(selector)) {
            if (el.tagName.toLowerCase() === 'svg') {
              targets.push({ host: el, svg: el });
            } else {
              const svgs = [...el.querySelectorAll('svg')].filter(s => !isSmallIcon(s));
              targets.push({ host: el, svg: svgs[0] || null });
            }
          }
        } else {
          const widgetHosts = document.querySelectorAll(
            'vz-scene, vz-diagram, vz-illust, vz-svg, vz-excalidraw, vz-figure, vz-chart, vz-kpi, pre.mermaid'
          );
          const seen = new Set();
          for (const host of widgetHosts) {
            const svgs = [...host.querySelectorAll('svg')].filter(s => !isSmallIcon(s));
            for (const svg of svgs) {
              if (seen.has(svg)) continue;
              seen.add(svg);
              targets.push({ host, svg });
            }
          }
          if (!targets.length) {
            for (const svg of document.querySelectorAll('svg')) {
              if (isSmallIcon(svg)) continue;
              targets.push({ host: svg, svg });
            }
          }
        }

        const out = [];
        targets.forEach(({ host, svg }, idx) => {
          const boxEl = svg || host;
          const r = boxEl.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) return;
          const rawTag = host.classList?.contains('mermaid')
            ? 'mermaid'
            : (host.id || host.tagName.toLowerCase().replace(/^vz-/, '') || 'graphic');
          const tag = rawTag.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || ('graphic-' + (idx + 1));
          const titleAttr = host.getAttribute?.('title') || '';
          const cleanTitle = titleAttr && !/open full screen/i.test(titleAttr) ? titleAttr : '';
          const alt = host.getAttribute?.('caption') || cleanTitle || svg?.getAttribute('aria-label') || tag;
          out.push({
            index: out.length,
            slug: tag,
            alt,
            svgXml: svg ? serialize(svg) : null,
            rect: {
              x: Math.max(0, r.left + window.scrollX),
              y: Math.max(0, r.top + window.scrollY),
              width: Math.ceil(r.width),
              height: Math.ceil(r.height),
            },
          });
        });
        return out;
      })()`);

      if (!items.length) {
        throw new Error(selector ? `No matching graphics found for selector "${selector}"` : `No exportable SVGs found in ${inputArg}`);
      }

      const singleSvgOut = outArg && outArg.toLowerCase().endsWith('.svg');
      const outDir = singleSvgOut ? path.dirname(path.resolve(outArg)) : path.resolve(outArg || '.');
      const outStem = singleSvgOut ? path.basename(outArg, '.svg') : inputStem;
      fs.mkdirSync(outDir, { recursive: true });

      for (const item of items) {
        const multiple = items.length > 1;
        const themeSuffix = themeArg === 'both' ? `-${theme}` : '';
        let fileStem;
        if (singleSvgOut && !multiple) {
          fileStem = `${outStem}${themeSuffix}`;
        } else if (!multiple) {
          fileStem = `${outStem}${themeSuffix}`;
        } else {
          fileStem = `${outStem}-${item.index + 1}-${item.slug}${themeSuffix}`;
        }

        const svgPath = path.join(outDir, `${fileStem}.svg`);
        if (item.svgXml) {
          fs.writeFileSync(svgPath, item.svgXml, 'utf8');
          writtenFiles.push(svgPath);
          if (!exportedByIndex.has(item.index)) exportedByIndex.set(item.index, { alt: item.alt });
          exportedByIndex.get(item.index)[theme] = svgPath;
        }

        if (wantPng) {
          const pngPath = path.join(outDir, `${fileStem}.png`);
          const shot = await cdp.send('Page.captureScreenshot', {
            format: 'png',
            captureBeyondViewport: true,
            clip: {
              x: item.rect.x,
              y: item.rect.y,
              width: Math.max(1, item.rect.width),
              height: Math.max(1, item.rect.height),
              scale,
            },
          });
          fs.writeFileSync(pngPath, Buffer.from(shot.data, 'base64'));
          writtenFiles.push(pngPath);
          if (!item.svgXml) {
            if (!exportedByIndex.has(item.index)) exportedByIndex.set(item.index, { alt: item.alt });
            exportedByIndex.get(item.index)[`${theme}Png`] = pngPath;
          }
        }
      }
    }

    for (const f of writtenFiles) {
      const sz = fs.statSync(f).size;
      process.stdout.write(`exported ${f} (${sz.toLocaleString()} bytes)\n`);
    }

    if (themeArg === 'both') {
      process.stdout.write('\nVizBox GitHub Light/Dark <picture> snippet(s):\n\n');
      for (const entry of exportedByIndex.values()) {
        if (entry.light && entry.dark) {
          process.stdout.write(buildPictureSnippet(entry.light, entry.dark, entry.alt, process.cwd()) + '\n\n');
        }
      }
    }

    return 0;
  } finally {
    if (session) await session.cleanup();
    await server.close();
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// ============================================================================
// Command: list
// ============================================================================

function listStarters(filter = '') {
  const dir = path.join(KIT_ROOT, 'starters');
  if (!fs.existsSync(dir)) return [];
  const q = filter.toLowerCase();
  const out = [];
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.html')) continue;
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const titleM = raw.match(/<title>([^<]+)<\/title>/i);
    const shellM = raw.match(/data-shell=["']([^"']+)["']/i);
    const entry = {
      name: file.replace(/\.html$/, ''),
      file: `starters/${file}`,
      shell: shellM ? shellM[1] : (raw.includes('core.js') ? 'headless' : 'doc'),
      title: titleM ? titleM[1].replace(/&amp;/g, '&').trim() : file,
    };
    if (!q || `${entry.name} ${entry.shell} ${entry.title}`.toLowerCase().includes(q)) {
      out.push(entry);
    }
  }
  return out;
}

function pad(str, width) {
  const s = String(str || '');
  return s.length >= width ? s : s + ' '.repeat(width - s.length);
}

function cmdList(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['json', 'help', 'h']));
  if (flags.help || flags.h) {
    printHelp();
    return 0;
  }

  const kind = String(positionals[0] || 'tools').toLowerCase();
  const filter = String(flags.filter || flags.f || '');
  const asJson = Boolean(flags.json);

  if (kind === 'tools' || kind === 'tool') {
    const items = listTools({ category: flags.category || 'all', query: filter });
    if (asJson) {
      process.stdout.write(JSON.stringify(items, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(`vizbox tools (${items.length}):\n`);
    for (const t of items) {
      process.stdout.write(`  ${pad(`<${t.tag}>`, 18)} ${pad(t.category, 13)} ${t.summary}\n`);
    }
    return 0;
  }

  if (kind === 'illusts' || kind === 'illust' || kind === 'illustrations') {
    const res = listIllustrations({ pack: flags.pack || 'all', query: filter });
    if (asJson) {
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(`vizbox illustrations (${res.count} / ${res.total}):\n`);
    for (const i of res.items) {
      const origin = i.offline ? 'offline' : 'cdn';
      process.stdout.write(`  ${pad(i.name, 38)} ${pad(i.pack, 10)} ${pad(origin, 9)} ${i.label}\n`);
    }
    return 0;
  }

  if (kind === 'shells' || kind === 'shell') {
    const q = filter.toLowerCase();
    const items = SHELLS.filter(s => !q || `${s.id} ${s.description}`.toLowerCase().includes(q));
    if (asJson) {
      process.stdout.write(JSON.stringify(items, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(`vizbox shells (${items.length}):\n`);
    for (const s of items) process.stdout.write(`  ${pad(s.id, 12)} ${s.description}\n`);
    return 0;
  }

  if (kind === 'themes' || kind === 'theme') {
    const q = filter.toLowerCase();
    const items = THEMES.filter(t => !q || `${t.id} ${t.description}`.toLowerCase().includes(q));
    if (asJson) {
      process.stdout.write(JSON.stringify(items, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(`vizbox themes (${items.length}):\n`);
    for (const t of items) process.stdout.write(`  ${pad(t.id, 12)} ${t.description}\n`);
    return 0;
  }

  if (kind === 'starters' || kind === 'starter') {
    const items = listStarters(filter);
    if (asJson) {
      process.stdout.write(JSON.stringify(items, null, 2) + '\n');
      return 0;
    }
    process.stdout.write(`vizbox starters (${items.length}):\n`);
    for (const s of items) process.stdout.write(`  ${pad(s.name, 16)} ${pad(s.shell, 11)} ${s.title}\n`);
    return 0;
  }

  process.stderr.write(`Unknown list target "${kind}". Choose one of: tools, illusts, shells, themes, starters.\n`);
  return 1;
}

// ============================================================================
// Main Dispatcher
// ============================================================================

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];

  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    printHelp();
    process.exit(0);
  }
  if (cmd === '-v' || cmd === '--version' || cmd === 'version') {
    process.stdout.write(`${VERSION}\n`);
    process.exit(0);
  }

  const rest = argv.slice(1);
  try {
    switch (cmd) {
      case 'init':
        process.exit(cmdInit(rest));
        break;
      case 'dev':
        process.exit(await cmdDev(rest));
        break;
      case 'check':
        process.exit(await cmdCheck(rest));
        break;
      case 'bake':
        process.exit(await cmdBake(rest));
        break;
      case 'prerender':
        process.exit(await cmdPrerender(rest));
        break;
      case 'export-svg':
        process.exit(await cmdExportSvg(rest));
        break;
      case 'mcp':
        runMcpServer();
        break;
      case 'list':
        process.exit(cmdList(rest));
        break;
      default:
        process.stderr.write(`Unknown command: ${cmd}\nRun "vizbox --help" for usage.\n`);
        process.exit(1);
    }
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  }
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
  main();
}
