// Unit tests for the Cloudflare Workers Remote Streamable HTTP MCP Server (worker/index.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

async function postMcp(body) {
  const req = new Request('https://mcp.vizbox.example/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return worker.fetch(req);
}

test('Cloudflare Worker serves /health, /.well-known/mcp.json, /llms.txt & CORS preflight', async () => {
  const opt = await worker.fetch(new Request('https://mcp.vizbox.example/mcp', { method: 'OPTIONS' }));
  assert.equal(opt.status, 204);
  assert.equal(opt.headers.get('Access-Control-Allow-Origin'), '*');

  const health = await (await worker.fetch(new Request('https://mcp.vizbox.example/health'))).json();
  assert.equal(health.name, 'vizbox');
  assert.equal(health.transport, 'streamable-http');
  assert.ok(health.tools >= 50);

  const wellKnown = await (await worker.fetch(new Request('https://mcp.vizbox.example/.well-known/mcp.json'))).json();
  assert.equal(wellKnown.endpoint, 'https://mcp.vizbox.example/mcp');
  assert.equal(wellKnown.auth, 'none');

  const llms = await (await worker.fetch(new Request('https://mcp.vizbox.example/llms.txt'))).text();
  assert.ok(llms.includes('# VizBox'));
  const pack = await (await worker.fetch(new Request('https://mcp.vizbox.example/llms/illustrate.txt'))).text();
  assert.ok(pack.includes('vz-3d'));
});

test('Cloudflare Worker handles Streamable HTTP MCP initialize, notifications, tools, resources & prompts', async () => {
  const initRes = await (await postMcp({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-03-26', clientInfo: { name: 'cloud-ai', version: '1.0' } },
  })).json();
  assert.equal(initRes.result.serverInfo.name, 'vizbox');
  assert.equal(initRes.result.protocolVersion, '2025-03-26');

  const notif = await postMcp({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(notif.status, 202);

  const list = await (await postMcp({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
  const names = list.result.tools.map(t => t.name);
  assert.ok(names.includes('list_tools') && names.includes('get_tool_docs') && names.includes('studio_url') && names.includes('scaffold_page'));

  const docs = await (await postMcp({
    jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_tool_docs', arguments: { tool: 'vz-3d' } },
  })).json();
  assert.ok(docs.result.content[0].text.includes('Three.js'));

  const studio = await (await postMcp({
    jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'studio_url', arguments: { mode: 'mindmap', source: 'Root\n  - Child' } },
  })).json();
  const parsedStudio = JSON.parse(studio.result.content[0].text);
  assert.ok(parsedStudio.url.includes('/portal/builder.html#s='));

  const resRead = await (await postMcp({
    jsonrpc: '2.0', id: 5, method: 'resources/read', params: { uri: 'vz://pack/data' },
  })).json();
  assert.ok(resRead.result.contents[0].text.includes('vz-erd'));

  const prompt = await (await postMcp({
    jsonrpc: '2.0', id: 6, method: 'prompts/get', params: { name: 'create-artifact', arguments: { topic: 'Neural Networks' } },
  })).json();
  assert.ok(prompt.result.messages[0].content.text.includes('Neural Networks'));
});
