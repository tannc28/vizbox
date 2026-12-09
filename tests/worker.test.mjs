// Unit & security tests for the Private Self-Hosted Remote MCP Worker (worker/index.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

const PRIVATE_ENV = { VIZBOX_API_KEY: 'vz-super-secret-test-token' };
const PUBLIC_ENV = { VIZBOX_PUBLIC: 'true' };

async function postMcp(body, { env = PRIVATE_ENV, headers = {}, ip = '198.51.100.10' } = {}) {
  const h = {
    'Content-Type': 'application/json',
    'CF-Connecting-IP': ip,
    ...(env.VIZBOX_API_KEY && !('Authorization' in headers) && !('X-API-Key' in headers)
      ? { Authorization: `Bearer ${env.VIZBOX_API_KEY}` }
      : {}),
    ...headers,
  };
  const req = new Request('https://mcp.vizbox.example/mcp', {
    method: 'POST',
    headers: h,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return worker.fetch(req, env);
}

test('Cloudflare Worker is private-by-default (fail-closed 503 when unconfigured, 401 on missing/wrong key)', async () => {
  // Unconfigured env -> health reports private & unconfigured; protected routes fail closed with 503
  const healthUnconf = await (await worker.fetch(new Request('https://mcp.vizbox.example/health'), {})).json();
  assert.equal(healthUnconf.ok, true);
  assert.equal(healthUnconf.mode, 'private');
  assert.equal(healthUnconf.configured, false);

  const unconfMcp = await worker.fetch(new Request('https://mcp.vizbox.example/mcp', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '198.51.100.1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
  }), {});
  assert.equal(unconfMcp.status, 503);

  const unconfLlms = await worker.fetch(new Request('https://mcp.vizbox.example/llms.txt', {
    headers: { 'CF-Connecting-IP': '198.51.100.1' },
  }), {});
  assert.equal(unconfLlms.status, 503);

  // Configured private env -> missing or wrong token returns 401
  const noAuth = await worker.fetch(new Request('https://mcp.vizbox.example/mcp', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '198.51.100.2', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
  }), PRIVATE_ENV);
  assert.equal(noAuth.status, 401);
  assert.ok(noAuth.headers.get('WWW-Authenticate')?.includes('Bearer'));

  const badAuth = await worker.fetch(new Request('https://mcp.vizbox.example/llms.txt', {
    headers: { 'CF-Connecting-IP': '198.51.100.2', Authorization: 'Bearer wrong-key' },
  }), PRIVATE_ENV);
  assert.equal(badAuth.status, 401);

  // Valid Bearer and X-API-Key both succeed with Cache-Control: no-store
  const okBearer = await worker.fetch(new Request('https://mcp.vizbox.example/llms.txt', {
    headers: { 'CF-Connecting-IP': '198.51.100.2', Authorization: `Bearer ${PRIVATE_ENV.VIZBOX_API_KEY}` },
  }), PRIVATE_ENV);
  assert.equal(okBearer.status, 200);
  assert.equal(okBearer.headers.get('Cache-Control'), 'no-store');
  assert.ok((await okBearer.text()).includes('# VizBox'));

  const okHeaderKey = await worker.fetch(new Request('https://mcp.vizbox.example/.well-known/mcp.json', {
    headers: { 'CF-Connecting-IP': '198.51.100.2', 'X-API-Key': PRIVATE_ENV.VIZBOX_API_KEY },
  }), PRIVATE_ENV);
  assert.equal(okHeaderKey.status, 200);
  const meta = await okHeaderKey.json();
  assert.equal(meta.auth, 'bearer');
});

test('Cloudflare Worker enforces 64 KB body cap (413), batch limit (400), and per-IP burst rate limit (429)', async () => {
  // > 64 KB payload -> 413
  const bigBody = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', params: { pad: 'x'.repeat(70_000) } });
  const bigRes = await postMcp(bigBody, { ip: '198.51.100.20' });
  assert.equal(bigRes.status, 413);

  // > 10 JSON-RPC batch items -> 400
  const bigBatch = Array.from({ length: 11 }, (_, i) => ({ jsonrpc: '2.0', id: i + 1, method: 'ping' }));
  const batchRes = await postMcp(bigBatch, { ip: '198.51.100.21' });
  assert.equal(batchRes.status, 400);

  // Per-IP burst limit -> 3rd call hits 429 with Retry-After
  const tightEnv = { ...PRIVATE_ENV, VIZBOX_RATE_LIMIT: '2' };
  const r1 = await postMcp({ jsonrpc: '2.0', id: 1, method: 'ping' }, { env: tightEnv, ip: '198.51.100.22' });
  const r2 = await postMcp({ jsonrpc: '2.0', id: 2, method: 'ping' }, { env: tightEnv, ip: '198.51.100.22' });
  const r3 = await postMcp({ jsonrpc: '2.0', id: 3, method: 'ping' }, { env: tightEnv, ip: '198.51.100.22' });
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(r3.status, 429);
  assert.ok(Number(r3.headers.get('Retry-After')) >= 1);
});

test('Cloudflare Worker supports explicit public opt-in and handles full Streamable HTTP MCP protocol', async () => {
  const opt = await worker.fetch(new Request('https://mcp.vizbox.example/mcp', { method: 'OPTIONS' }), PUBLIC_ENV);
  assert.equal(opt.status, 204);
  assert.ok(opt.headers.get('Access-Control-Allow-Headers')?.includes('Authorization'));

  const pubLlms = await worker.fetch(new Request('https://mcp.vizbox.example/llms/illustrate.txt', {
    headers: { 'CF-Connecting-IP': '198.51.100.30' },
  }), PUBLIC_ENV);
  assert.equal(pubLlms.status, 200);
  assert.equal(pubLlms.headers.get('Cache-Control'), 'public, max-age=3600');
  assert.ok((await pubLlms.text()).includes('vz-3d'));

  const initRes = await (await postMcp({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-03-26', clientInfo: { name: 'cloud-ai', version: '1.0' } },
  }, { ip: '198.51.100.31' })).json();
  assert.equal(initRes.result.serverInfo.name, 'vizbox');
  assert.equal(initRes.result.protocolVersion, '2025-03-26');

  const notif = await postMcp({ jsonrpc: '2.0', method: 'notifications/initialized' }, { ip: '198.51.100.31' });
  assert.equal(notif.status, 202);

  const list = await (await postMcp({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { ip: '198.51.100.31' })).json();
  const names = list.result.tools.map(t => t.name);
  assert.ok(names.includes('list_tools') && names.includes('get_tool_docs') && names.includes('studio_url') && names.includes('scaffold_page'));

  const docs = await (await postMcp({
    jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_tool_docs', arguments: { tool: 'vz-3d' } },
  }, { ip: '198.51.100.31' })).json();
  assert.ok(docs.result.content[0].text.includes('Three.js'));

  const studio = await (await postMcp({
    jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'studio_url', arguments: { mode: 'mindmap', source: 'Root\n  - Child' } },
  }, { ip: '198.51.100.31' })).json();
  const parsedStudio = JSON.parse(studio.result.content[0].text);
  assert.ok(parsedStudio.url.includes('/portal/builder.html#s='));

  const resRead = await (await postMcp({
    jsonrpc: '2.0', id: 5, method: 'resources/read', params: { uri: 'vz://pack/data' },
  }, { ip: '198.51.100.31' })).json();
  assert.ok(resRead.result.contents[0].text.includes('vz-erd'));

  const prompt = await (await postMcp({
    jsonrpc: '2.0', id: 6, method: 'prompts/get', params: { name: 'create-artifact', arguments: { topic: 'Neural Networks' } },
  }, { ip: '198.51.100.31' })).json();
  assert.ok(prompt.result.messages[0].content.text.includes('Neural Networks'));
});
