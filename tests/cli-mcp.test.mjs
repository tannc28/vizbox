// Integration tests for VizBox zero-dependency CLI & stdio MCP server
// Run with: node --test tests/cli-mcp.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { findChrome, VERSION } from '../bin/mcp-server.mjs';

const KIT = path.resolve(import.meta.dirname, '..');
const MCP_BIN = path.join(KIT, 'bin/mcp-server.mjs');
const CLI_BIN = path.join(KIT, 'bin/cli.mjs');
const HAS_CHROME = Boolean(findChrome());

function makeTempDir(prefix = 'vz-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runCli(args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI_BIN, ...args], {
      cwd: opts.cwd || KIT,
      env: { ...process.env, ...(opts.env || {}) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const out = [];
    const err = [];
    child.stdout.on('data', d => out.push(d));
    child.stderr.on('data', d => err.push(d));
    child.on('error', reject);
    child.on('close', code => {
      resolve({
        code,
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
      });
    });
  });
}

function spawnMcp(scriptArgs = [MCP_BIN]) {
  const child = spawn(process.execPath, scriptArgs, {
    cwd: KIT,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const pending = new Map();
  const rawLines = [];
  const stderrLines = [];
  let nextId = 0;

  const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
  rl.on('line', line => {
    rawLines.push(line);
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      throw new Error(`Non-JSON line leaked to MCP stdout: ${line}`);
    }
    assert.equal(parsed.jsonrpc, '2.0', 'Every MCP stdout frame must be JSON-RPC 2.0');
    if (parsed.id !== undefined && pending.has(parsed.id)) {
      const { resolve } = pending.get(parsed.id);
      pending.delete(parsed.id);
      resolve(parsed);
    }
  });

  child.stderr.on('data', d => stderrLines.push(d.toString('utf8')));

  return {
    request(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`MCP timeout waiting for ${method} (id=${id}). stderr=${stderrLines.join('')}`));
        }, 60000);
        pending.set(id, {
          resolve: msg => {
            clearTimeout(timer);
            resolve(msg);
          },
        });
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      });
    },
    notify(method, params = {}) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);
    },
    get rawLines() {
      return rawLines;
    },
    async close() {
      child.stdin.end();
      await new Promise(resolve => {
        const t = setTimeout(() => {
          try { child.kill('SIGKILL'); } catch {}
          resolve();
        }, 3000);
        child.once('close', () => { clearTimeout(t); resolve(); });
      });
      rl.close();
    },
  };
}

// ============================================================================
// MCP Server Tests
// ============================================================================

test('MCP server: initialize negotiation, notifications/initialized hygiene, ping & tools/list', async () => {
  const mcp = spawnMcp();
  try {
    const init = await mcp.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    });
    assert.equal(init.result.protocolVersion, '2025-06-18');
    assert.equal(init.result.serverInfo.name, 'vizbox');
    assert.equal(init.result.serverInfo.version, VERSION);
    assert.ok(init.result.capabilities.tools);
    assert.ok(init.result.capabilities.resources);
    assert.ok(init.result.capabilities.prompts);

    // Notification must not emit a response
    const countBefore = mcp.rawLines.length;
    mcp.notify('notifications/initialized');
    const ping = await mcp.request('ping');
    assert.deepEqual(ping.result, {});
    assert.equal(mcp.rawLines.length, countBefore + 1);

    const toolsRes = await mcp.request('tools/list');
    const names = toolsRes.result.tools.map(t => t.name);
    assert.deepEqual(names, [
      'list_tools',
      'get_tool_docs',
      'list_illustrations',
      'scaffold_page',
      'studio_url',
      'validate_html',
      'bake_page',
      'prerender_page',
    ]);
    const scaffoldSchema = toolsRes.result.tools.find(t => t.name === 'scaffold_page');
    assert.ok(scaffoldSchema.inputSchema.properties.shell.enum.includes('artifact'));
    assert.ok(scaffoldSchema.inputSchema.properties.shell.enum.includes('headless'));
  } finally {
    await mcp.close();
  }
});

test('MCP server: negotiates legacy 2024-11-05 protocolVersion gracefully', async () => {
  const mcp = spawnMcp();
  try {
    const init = await mcp.request('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'legacy-client', version: '0.1.0' },
    });
    assert.equal(init.result.protocolVersion, '2024-11-05');
  } finally {
    await mcp.close();
  }
});

test('MCP server: list_tools, get_tool_docs, list_illustrations, scaffold_page & studio_url', async () => {
  const mcp = spawnMcp();
  const tmp = makeTempDir('vz-mcp-');
  try {
    await mcp.request('initialize', { protocolVersion: '2025-06-18' });

    // 1. list_tools
    const allToolsRes = await mcp.request('tools/call', { name: 'list_tools', arguments: {} });
    const allTools = JSON.parse(allToolsRes.result.content[0].text);
    assert.ok(allTools.count >= 52, `expected >= 52 tool modules, got ${allTools.count}`);
    assert.ok(allTools.tools.every(t => t.tag.startsWith('vz-')), 'every tool tag must use canonical vz-* prefix');
    for (const tag of ['vz-motion', 'vz-iso', 'vz-magic-code', 'vz-roadmap', 'vz-packet', 'vz-railroad', 'vz-algo', 'vz-git', 'vz-fsm', 'vz-sankey']) {
      assert.ok(allTools.tools.some(t => t.tag === tag), `list_tools missing ${tag}`);
    }

    const illToolsRes = await mcp.request('tools/call', {
      name: 'list_tools',
      arguments: { category: 'illustrate' },
    });
    const illTools = JSON.parse(illToolsRes.result.content[0].text);
    assert.ok(illTools.tools.some(t => t.tag === 'vz-illust'));
    assert.ok(illTools.tools.some(t => t.tag === 'vz-scene'));
    assert.ok(illTools.tools.every(t => t.category === 'illustrate'));

    // 2. get_tool_docs
    const flowDocRes = await mcp.request('tools/call', {
      name: 'get_tool_docs',
      arguments: { tool: 'vz-flow' },
    });
    const flowDocText = flowDocRes.result.content[0].text;
    assert.match(flowDocText, /# <vz-flow>/);
    assert.match(flowDocText, /tools\/flow\/flow\.js/);

    const shellsDocRes = await mcp.request('tools/call', {
      name: 'get_tool_docs',
      arguments: { tool: 'shells' },
    });
    assert.match(shellsDocRes.result.content[0].text, /Available Shells/);

    const badToolRes = await mcp.request('tools/call', {
      name: 'get_tool_docs',
      arguments: { tool: 'nonexistent-xyz' },
    });
    assert.equal(badToolRes.result.isError, true);

    // 3. list_illustrations
    const allIllRes = await mcp.request('tools/call', {
      name: 'list_illustrations',
      arguments: {},
    });
    const allIll = JSON.parse(allIllRes.result.content[0].text);
    assert.ok(allIll.total >= 326, `expected >= 326 curated illustrations (58 offline + 268 CDN), got ${allIll.total}`);
    assert.equal(allIll.packs.doodle, 32);
    assert.equal(allIll.packs.human, 32);
    assert.equal(allIll.packs.spot, 26);
    assert.equal(allIll.packs.flowbite, 54);
    assert.equal(allIll.packs.gitlab, 50);
    assert.equal(allIll.packs.peep, 36);
    assert.equal(allIll.packs.vjy, 48);
    assert.equal(allIll.packs.carbon, 48);

    const coffeeRes = await mcp.request('tools/call', {
      name: 'list_illustrations',
      arguments: { pack: 'doodle', query: 'coffee' },
    });
    const coffee = JSON.parse(coffeeRes.result.content[0].text);
    assert.equal(coffee.count, 1);
    assert.equal(coffee.items[0].name, 'doodle:coffee');
    assert.match(coffee.items[0].tag, /<vz-illust name="doodle:coffee"/);
    assert.match(coffee.items[0].fence, /```illust/);

    // 4a. scaffold_page with shell="artifact" (zero lock-in headless core.js)
    const artFile = path.join(tmp, 'artifact.html');
    const artRes = await mcp.request('tools/call', {
      name: 'scaffold_page',
      arguments: {
        title: 'AI Artifact Explorer',
        shell: 'artifact',
        theme: 'dark',
        cdn: 'jsdelivr',
        outPath: artFile,
      },
    });
    const art = JSON.parse(artRes.result.content[0].text);
    assert.equal(art.shell, 'artifact');
    assert.equal(art.path, artFile);
    const artWritten = fs.readFileSync(artFile, 'utf8');
    assert.match(artWritten, /<title>AI Artifact Explorer<\/title>/);
    assert.match(artWritten, /https:\/\/cdn\.jsdelivr\.net\/npm\/vizbox@/);
    assert.match(artWritten, /core\.js" defer><\/script>/);
    assert.ok(!artWritten.includes('page.js'), 'artifact shell must not load page.js');
    assert.match(artWritten, /<style>/);
    assert.match(artWritten, /var\(--vz-bg/);
    assert.match(artWritten, /<vz-flow/);
    assert.match(artWritten, /<vz-state/);
    assert.match(artWritten, /<vz-kpi/);

    // 4b. scaffold_page with shell="doc" and cdn="local"
    const outFile = path.join(tmp, 'scaffolded.html');
    const scafRes = await mcp.request('tools/call', {
      name: 'scaffold_page',
      arguments: {
        title: 'MCP Scaffold Test',
        shell: 'doc',
        theme: 'paper',
        density: 'compact',
        cdn: 'local',
        outPath: outFile,
      },
    });
    const scaf = JSON.parse(scafRes.result.content[0].text);
    assert.equal(scaf.path, outFile);
    assert.ok(fs.existsSync(outFile));
    const written = fs.readFileSync(outFile, 'utf8');
    assert.match(written, /<title>MCP Scaffold Test<\/title>/);
    assert.match(written, /\/__vz_kit\/page\.js/);
    assert.match(written, /data-shell="doc"/);
    assert.match(written, /data-theme="paper"/);
    assert.match(written, /data-density="compact"/);

    // 5. studio_url round-trip verification (exact portal/builder.html #s= deflate-raw base64url contract)
    const srcText = 'zone a "App"\n  api [service] "API"\n  db [db] "DB"\napi -> db : "SQL"';
    const studioRes = await mcp.request('tools/call', {
      name: 'studio_url',
      arguments: {
        mode: 'flow',
        source: srcText,
        style: 'clean',
        theme: 'dark',
        opts: { backdrop: 'dots' },
      },
    });
    const studio = JSON.parse(studioRes.result.content[0].text);
    assert.ok(studio.url.startsWith('https://tannc28.github.io/vizbox/portal/builder.html#s='));
    const b64 = studio.url.split('#s=')[1];
    const decoded = JSON.parse(zlib.inflateRawSync(Buffer.from(b64, 'base64url')).toString('utf8'));
    assert.equal(decoded.mode, 'flow');
    assert.equal(decoded.src, srcText);
    assert.equal(decoded.style, 'clean');
    assert.equal(decoded.theme, 'dark');
    assert.equal(decoded.backdrop, 'dots');
  } finally {
    await mcp.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('MCP server: resources/list, resources/read, prompts/list & prompts/get', async () => {
  const mcp = spawnMcp();
  try {
    await mcp.request('initialize', { protocolVersion: '2025-06-18' });

    const resList = await mcp.request('resources/list');
    const uris = resList.result.resources.map(r => r.uri);
    assert.ok(uris.every(u => u.startsWith('vz://')), 'all MCP resources must use vz:// URI scheme');
    assert.ok(uris.includes('vz://router'));
    assert.ok(uris.includes('vz://guide'));
    assert.ok(uris.includes('vz://full'));
    assert.ok(uris.includes('vz://pack/shells'));
    assert.ok(uris.includes('vz://pack/illustrate'));
    assert.ok(uris.includes('vz://starters/headless-blog'));
    assert.ok(uris.includes('vz://recipes/storyboard-3-panel.md'));

    const router = await mcp.request('resources/read', { uri: 'vz://router' });
    assert.match(router.result.contents[0].text, /vizbox/i);

    const starter = await mcp.request('resources/read', { uri: 'vz://starters/headless-blog' });
    assert.match(starter.result.contents[0].text, /core\.js/);

    const recipe = await mcp.request('resources/read', { uri: 'vz://recipes/storyboard-3-panel.md' });
    assert.match(recipe.result.contents[0].text, /actor|scene/i);

    // Reject path traversal
    const badUri = await mcp.request('resources/read', { uri: 'vz://starters/../../package' });
    assert.ok(badUri.error);

    const promptsList = await mcp.request('prompts/list');
    assert.deepEqual(
      promptsList.result.prompts.map(p => p.name),
      ['create-artifact', 'create-doc', 'create-explainer', 'create-slides'],
    );

    const artPrompt = await mcp.request('prompts/get', {
      name: 'create-artifact',
      arguments: { topic: 'Cache Eviction Lab', theme: 'dark', style: 'clean' },
    });
    const artPromptText = artPrompt.result.messages[0].content.text;
    assert.match(artPromptText, /Cache Eviction Lab/);
    assert.match(artPromptText, /core\.js/);
    assert.match(artPromptText, /<vz-/);
    assert.match(artPromptText, /headless: true/);

    const docPrompt = await mcp.request('prompts/get', {
      name: 'create-doc',
      arguments: { topic: 'Payment Outbox', theme: 'blueprint' },
    });
    assert.match(docPrompt.result.messages[0].content.text, /Payment Outbox/);
    assert.match(docPrompt.result.messages[0].content.text, /blueprint/);

    const slidesPrompt = await mcp.request('prompts/get', {
      name: 'create-slides',
      arguments: { topic: 'Q3 Architecture Review', slides: '6' },
    });
    assert.match(slidesPrompt.result.messages[0].content.text, /data-shell="slides"/);
  } finally {
    await mcp.close();
  }
});

test('MCP server: validate_html and bake_page via headless Chrome', { skip: !HAS_CHROME }, async () => {
  const mcp = spawnMcp();
  const tmp = makeTempDir('vz-mcp-chrome-');
  try {
    await mcp.request('initialize', { protocolVersion: '2025-06-18' });

    const valRes = await mcp.request('tools/call', {
      name: 'validate_html',
      arguments: {
        file: path.join(KIT, 'starters/headless-blog.html'),
        headless: true,
      },
    });
    const val = JSON.parse(valRes.result.content[0].text);
    assert.equal(val.ok, true, `validate_html errors: ${JSON.stringify(val.errors)}`);
    assert.ok(val.svgs >= 2, `expected >= 2 SVGs, got ${val.svgs}`);

    const bakedOut = path.join(tmp, 'headless.static.html');
    const bakeRes = await mcp.request('tools/call', {
      name: 'bake_page',
      arguments: {
        input: path.join(KIT, 'starters/headless-blog.html'),
        output: bakedOut,
      },
    });
    const baked = JSON.parse(bakeRes.result.content[0].text);
    assert.equal(baked.output, bakedOut);
    assert.ok(baked.inlinedStylesheets >= 1);
    const bakedHtml = fs.readFileSync(bakedOut, 'utf8');
    assert.match(bakedHtml, /<style data-baked=/);
    assert.match(bakedHtml, /<svg\b/);
    assert.ok(!/<script[^>]+core\.js/.test(bakedHtml), 'baked page should not keep core.js runtime script');
  } finally {
    await mcp.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ============================================================================
// CLI Tests
// ============================================================================

test('CLI: --version, --help, and list subcommands', async () => {
  const ver = await runCli(['--version']);
  assert.equal(ver.code, 0);
  assert.equal(ver.stdout.trim(), VERSION);

  const help = await runCli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /vizbox v/);
  for (const cmd of ['init', 'dev', 'check', 'bake', 'export-svg', 'mcp', 'list', 'artifact']) {
    assert.ok(help.stdout.includes(cmd), `help missing ${cmd}`);
  }

  const tools = await runCli(['list', 'tools', '--json']);
  assert.equal(tools.code, 0);
  const toolsJson = JSON.parse(tools.stdout);
  assert.ok(toolsJson.length >= 42);
  assert.ok(toolsJson.every(t => t.tag.startsWith('vz-')));

  const illusts = await runCli(['list', 'illusts', '--filter', 'coffee', '--json']);
  assert.equal(illusts.code, 0);
  const illJson = JSON.parse(illusts.stdout);
  assert.equal(illJson.count, 1);
  assert.equal(illJson.items[0].name, 'doodle:coffee');

  const shells = await runCli(['list', 'shells', '--json']);
  assert.equal(shells.code, 0);
  const shellsJson = JSON.parse(shells.stdout);
  assert.ok(shellsJson.some(s => s.id === 'artifact'));
  assert.ok(shellsJson.some(s => s.id === 'headless'));
  assert.equal(shellsJson.length, 8);

  const themes = await runCli(['list', 'themes', '--json']);
  assert.equal(themes.code, 0);
  assert.equal(JSON.parse(themes.stdout).length, 6);

  const starters = await runCli(['list', 'starters', '--json']);
  assert.equal(starters.code, 0);
  assert.ok(JSON.parse(starters.stdout).some(s => s.name === 'headless-blog'));
});

test('CLI: init scaffolds artifact, blog, and headless files cleanly and respects overwrite guard', async () => {
  const tmp = makeTempDir('vz-cli-init-');
  try {
    const target = path.join(tmp, 'my-post.html');
    const r1 = await runCli(['init', target, '--shell', 'blog', '--theme', 'paper']);
    assert.equal(r1.code, 0, r1.stderr);
    const html = fs.readFileSync(target, 'utf8');
    assert.match(html, /data-shell="blog"/);
    assert.match(html, /data-theme="paper"/);
    assert.match(html, /cdn\.jsdelivr\.net\/npm\/vizbox@/);

    // Should refuse overwrite without --force
    const r2 = await runCli(['init', target]);
    assert.equal(r2.code, 1);

    // Overwrite with --force --shell headless --local
    const r3 = await runCli(['init', target, '--shell', 'headless', '--local', '--force']);
    assert.equal(r3.code, 0, r3.stderr);
    const localHtml = fs.readFileSync(target, 'utf8');
    assert.match(localHtml, /\/__vz_kit\/core\.js/);
    assert.match(localHtml, /<vz-scene/);

    // Scaffold zero-lock-in AI artifact shell
    const artFile = path.join(tmp, 'my-artifact.html');
    const r4 = await runCli(['init', artFile, '--shell', 'artifact', '--theme', 'light']);
    assert.equal(r4.code, 0, r4.stderr);
    const artHtml = fs.readFileSync(artFile, 'utf8');
    assert.match(artHtml, /cdn\.jsdelivr\.net\/npm\/vizbox@[^"']+\/core\.js/);
    assert.match(artHtml, /<vz-flow/);
    assert.match(artHtml, /<vz-state/);
    assert.match(artHtml, /<vz-kpi/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI: mcp subcommand proxies directly to stdio MCP server', async () => {
  const mcp = spawnMcp([CLI_BIN, 'mcp']);
  try {
    const init = await mcp.request('initialize', { protocolVersion: '2025-06-18' });
    assert.equal(init.result.serverInfo.name, 'vizbox');
    const ping = await mcp.request('ping');
    assert.deepEqual(ping.result, {});
  } finally {
    await mcp.close();
  }
});

test('CLI: dev server serves HTML with live-reload injection, /__vz_kit/*, and /__vz_reload SSE', async () => {
  const tmp = makeTempDir('vz-cli-dev-');
  const page = path.join(tmp, 'hello.html');
  fs.writeFileSync(page, '<!doctype html><html><body><h1>Hi</h1></body></html>', 'utf8');

  const child = spawn(process.execPath, [CLI_BIN, 'dev', tmp, '--port', '0'], {
    cwd: KIT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    let stdout = '';
    let stderr = '';
    child.stderr.on('data', d => { stderr += d.toString('utf8'); });
    const baseUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`dev server failed to start: stdout=${stdout} stderr=${stderr}`)), 20000);
      child.stdout.on('data', d => {
        stdout += d.toString('utf8');
        const m = stdout.match(/Local:\s+(http:\/\/[^\s/]+)/);
        if (m) { clearTimeout(timer); resolve(m[1]); }
      });
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`dev exited ${code}: stdout=${stdout} stderr=${stderr}`)); });
    });

    // HTML has live-reload script injected
    const htmlRes = await fetch(`${baseUrl}/hello.html`);
    assert.equal(htmlRes.status, 200);
    const htmlBody = await htmlRes.text();
    assert.match(htmlBody, /EventSource\('\/__vz_reload'\)/);

    // Offline kit mount works
    const kitRes = await fetch(`${baseUrl}/__vz_kit/core.js`);
    assert.equal(kitRes.status, 200);
    const kitBody = await kitRes.text();
    assert.match(kitBody, /BUILTIN_TOOLS/);

    // SSE stream opens with text/event-stream
    const ac = new AbortController();
    const sseRes = await fetch(`${baseUrl}/__vz_reload`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    assert.match(sseRes.headers.get('content-type') || '', /text\/event-stream/);
    ac.abort();
  } finally {
    child.kill('SIGTERM');
    await new Promise(r => child.once('close', r));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI: check validates starters/headless-blog.html + artifact shell (--headless) and catches broken local images', { skip: !HAS_CHROME }, async () => {
  const okRes = await runCli(['check', 'starters/headless-blog.html', '--headless', '--json']);
  assert.equal(okRes.code, 0, okRes.stdout + okRes.stderr);
  const parsed = JSON.parse(okRes.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.passed, 1);

  const tmp = makeTempDir('vz-cli-check-');
  try {
    // Generated artifact shell must pass headless isolation check out of the box
    const artFile = path.join(tmp, 'artifact.html');
    const initArt = await runCli(['init', artFile, '--shell', 'artifact']);
    assert.equal(initArt.code, 0, initArt.stderr);
    const checkArt = await runCli(['check', artFile, '--headless', '--json']);
    assert.equal(checkArt.code, 0, checkArt.stdout + checkArt.stderr);
    const artJson = JSON.parse(checkArt.stdout);
    assert.equal(artJson.ok, true);

    const brokenFile = path.join(tmp, 'broken.html');
    fs.writeFileSync(brokenFile, '<!doctype html><html><body><img src="./does-not-exist.png" alt="broken"></body></html>', 'utf8');
    const failRes = await runCli(['check', brokenFile, '--json']);
    assert.equal(failRes.code, 1);
    const failJson = JSON.parse(failRes.stdout);
    assert.equal(failJson.ok, false);
    assert.ok(failJson.results[0].brokenImages.length >= 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI: bake and export-svg (--theme both --png) produce standalone assets & GitHub <picture>', { skip: !HAS_CHROME }, async () => {
  const tmp = makeTempDir('vz-cli-export-');
  try {
    // 1. Bake into tmpdir
    const bakedFile = path.join(tmp, 'blog.static.html');
    const bakeRes = await runCli(['bake', 'starters/headless-blog.html', '-o', bakedFile]);
    assert.equal(bakeRes.code, 0, bakeRes.stderr);
    assert.ok(fs.existsSync(bakedFile));
    const bakedHtml = fs.readFileSync(bakedFile, 'utf8');
    assert.match(bakedHtml, /<style data-baked=/);
    assert.ok(!/<script[^>]+core\.js/.test(bakedHtml));

    // 2. Export standalone Light/Dark SVGs + 2x PNGs
    const expDir = path.join(tmp, 'exports');
    const expRes = await runCli([
      'export-svg',
      'starters/headless-blog.html',
      '-o', expDir,
      '--theme', 'both',
      '--png',
    ]);
    assert.equal(expRes.code, 0, expRes.stdout + expRes.stderr);
    assert.match(expRes.stdout, /<picture>/);
    assert.match(expRes.stdout, /prefers-color-scheme: dark/);

    const files = fs.readdirSync(expDir).sort();
    const lightSvgs = files.filter(f => f.endsWith('-light.svg'));
    const darkSvgs = files.filter(f => f.endsWith('-dark.svg'));
    const lightPngs = files.filter(f => f.endsWith('-light.png'));
    const darkPngs = files.filter(f => f.endsWith('-dark.png'));
    assert.ok(lightSvgs.length >= 2, `expected >= 2 light SVGs, got ${files}`);
    assert.equal(lightSvgs.length, darkSvgs.length);
    assert.equal(lightSvgs.length, lightPngs.length);
    assert.equal(lightSvgs.length, darkPngs.length);

    // Verify SVG XML and PNG magic bytes
    const sampleSvg = fs.readFileSync(path.join(expDir, lightSvgs[0]), 'utf8');
    assert.match(sampleSvg, /^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    const samplePng = fs.readFileSync(path.join(expDir, lightPngs[0]));
    assert.deepEqual([...samplePng.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Packaging: plugin/.mcp.json, .github/actions/render-svg/action.yml, and types/index.d.ts are valid', () => {
  const mcpCfg = JSON.parse(fs.readFileSync(path.join(KIT, 'plugin/.mcp.json'), 'utf8'));
  assert.deepEqual(Object.keys(mcpCfg.mcpServers), ['vizbox']);
  assert.equal(mcpCfg.mcpServers.vizbox.command, 'npx');
  assert.deepEqual(mcpCfg.mcpServers.vizbox.args, ['-y', 'vizbox', 'mcp']);

  const actionYml = fs.readFileSync(path.join(KIT, '.github/actions/render-svg/action.yml'), 'utf8');
  assert.match(actionYml, /using:\s*'composite'/);
  assert.match(actionYml, /export-svg/);
  assert.match(actionYml, /npx -y vizbox/);

  const dts = fs.readFileSync(path.join(KIT, 'types/index.d.ts'), 'utf8');
  for (const sym of [
    'VZRuntime',
    'VZConfig',
    'exportPNG',
    'serializeSVG',
    'vz-callout',
    'vz-cards',
    'vz-card',
    'vz-command',
    'vz-illust',
    'vz-scene',
    'vz-flow',
    'vz-md',
    'vz-panel',
    'vz-actor',
    'vz-zone',
    'vz-node',
    'vz-hop',
    'vz-3d',
    'vz-mindmap',
    'vz-gantt',
    'vz-erd',
    'vz-board',
  ]) {
    assert.ok(dts.includes(sym), `types/index.d.ts missing ${sym}`);
  }
});

test('AI distribution: context7.json, server.json, skills/vizbox, and GitMCP llms.txt links are valid', () => {
  const version = fs.readFileSync(path.join(KIT, 'VERSION'), 'utf8').trim();

  // 1. Official Upstash Context7 schema check (no non-standard fields, zero duplicate chunks)
  const c7 = JSON.parse(fs.readFileSync(path.join(KIT, 'context7.json'), 'utf8'));
  assert.equal(c7.$schema, 'https://context7.com/schema/context7.json');
  assert.equal(c7.projectTitle, 'VizBox');
  assert.equal('include' in c7, false, 'context7.json must only use official Upstash schema keys');
  assert.deepEqual(c7.folders, []);
  assert.ok(c7.excludeFolders.includes('plugin') && c7.excludeFolders.includes('vendor') && c7.excludeFolders.includes('tests'));
  assert.ok(c7.excludeFiles.includes('llms-full.txt') && c7.excludeFiles.includes('index.html'));
  assert.ok(Array.isArray(c7.rules) && c7.rules.length >= 4);
  assert.ok(c7.rules[0].includes(`vizbox@${version}/core.js`));
  for (const r of c7.rules) {
    assert.ok(r.length <= 255, `context7 rule exceeds 255 chars: ${r.length}`);
    assert.ok(!/<script\b/i.test(r), `context7 rule must not contain <script> tag (flagged by Context7 sanitizer): ${r}`);
  }

  // 2. Official MCP Registry manifest (stdio npm package only, no self-hosted server URL)
  const srv = JSON.parse(fs.readFileSync(path.join(KIT, 'server.json'), 'utf8'));
  assert.equal(srv.version, version);
  assert.equal(srv.packages[0].identifier, 'vizbox');
  assert.equal(srv.packages[0].version, version);
  assert.equal(srv.packages[0].transport.type, 'stdio');
  assert.equal('remotes' in srv, false);

  // 3. GitMCP-friendly llms.txt: every relative link resolves to a real file in repo
  const llmsTxt = fs.readFileSync(path.join(KIT, 'llms.txt'), 'utf8');
  assert.ok(llmsTxt.includes('https://gitmcp.io/tannc28/vizbox'));
  assert.ok(llmsTxt.includes('https://mcp.context7.com/mcp'));
  const relLinks = [...llmsTxt.matchAll(/\]\(([^)#]+)\)/g)]
    .map(m => m[1])
    .filter(href => !/^https?:\/\//.test(href));
  assert.ok(relLinks.length >= 12, 'llms.txt should link to AGENTS.md, packs, recipes, and llms-full.txt');
  for (const href of relLinks) {
    assert.ok(fs.existsSync(path.join(KIT, href)), `Broken relative link in llms.txt: ${href}`);
  }

  // 4. Open Agent Skills root mirror matches Claude Code plugin skill byte-for-byte
  for (const name of ['SKILL.md', 'reference.md']) {
    const a = fs.readFileSync(path.join(KIT, 'skills/vizbox', name), 'utf8');
    const b = fs.readFileSync(path.join(KIT, 'plugin/skills/vizbox', name), 'utf8');
    assert.equal(a, b, `skills/vizbox/${name} must match plugin/skills/vizbox/${name}`);
  }
});

test('CLI prerender: fills marked containers from page scripts, idempotent', { skip: !HAS_CHROME }, () => {
  const tmp = makeTempDir('vz-prerender-');
  try {
    const file = path.join(tmp, 'page.html');
    fs.writeFileSync(
      file,
      '<!DOCTYPE html><html><body><div id="a" data-vz-prerender>stale</div>' +
        '<script>document.getElementById("a").innerHTML = "<b>built &amp; 1 &lt; 2</b>";</script></body></html>'
    );
    const cli = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'bin', 'cli.mjs');
    const run = () => spawnSync(process.execPath, [cli, 'prerender', file], { encoding: 'utf8' });
    assert.equal(run().status, 0);
    const first = fs.readFileSync(file, 'utf8');
    assert.match(first, /<div id="a" data-vz-prerender><b>built &amp; 1 &lt; 2<\/b><\/div>/);
    assert.equal(run().status, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), first);
    assert.equal(fs.readdirSync(tmp).length, 1, 'probe file removed');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
