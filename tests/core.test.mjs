// Unit tests for docs-kit v1.0 pure parsers & safe reactive evaluator (run with: node --test tests/*.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function loadModule(relPath) {
  const code = fs.readFileSync(path.join(KIT, relPath), 'utf8');
  const DK = {
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    define: () => {},
    stamps: new Map(),
    diagrams: new Map(),
    config: {},
  };
  const ctx = {
    window: { DK, Docs: DK },
    DK, Docs: DK,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: { addEventListener: () => {} },
    console,
  };
  vm.runInNewContext(code, ctx);
  return DK;
}

test('DK.parseSceneDSL parses storyboard panels, zones, actors, props & links', () => {
  const DK = loadModule('tools/illustrate/scene.js');
  const panels = DK.parseSceneDSL(`
    [1 · Arriving home]
      zone entry "Entryway" @0,10..100,30 tone=info
      actor u body=bean pose=tired prop=phone @25,70 say="Just 5 minutes" label="You"
      prop door kind=door @75,65 label="Charger shelf"
      u -> door : "Plug in" (up, warn, dashed)
    [2 · Focus]
      actor u pose=sit-desk prop=laptop @50,70 think="Ready!"
  `);
  assert.equal(panels.length, 2);
  assert.equal(panels[0].title, '1 · Arriving home');
  assert.equal(panels[0].zones.length, 1);
  assert.equal(panels[0].zones[0].x2, 100);
  assert.equal(panels[0].items.length, 2);
  assert.equal(panels[0].items[0].pose, 'tired');
  assert.equal(panels[0].items[0].say, 'Just 5 minutes');
  assert.equal(panels[0].links.length, 1);
  assert.equal(panels[0].links[0].curve, 'up');
  assert.equal(panels[0].links[0].dashed, true);
  assert.equal(panels[0].links[0].tone, 'warn');
  assert.equal(panels[1].items[0].think, 'Ready!');
});

test('DK.parseFlowDSL parses zones, nodes, icons, and return loops', () => {
  const DK = loadModule('tools/flow/flow.js');
  const parsed = DK.parseFlowDSL(`
    zone edge "Edge Site" tone=info
      gate [device] "QR Gate" : Scans tickets
    zone center "VSO Center" tone=accent
      api [service] "Ticket API" : Reconciles
      db [db] "Postgres" : Stores sessions
    gate -> api : "1. POST /scan"
    api -> db : "2. INSERT" (ok)
    api -> gate : "Cancel" (bad, dashed, back)
  `);
  assert.equal(parsed.zones.length, 2);
  assert.equal(parsed.nodes.length, 3);
  assert.equal(parsed.hops.length, 3);
  assert.equal(parsed.nodes[0].zone, 'edge');
  assert.equal(parsed.nodes[1].zone, 'center');
  assert.equal(parsed.hops[2].back, true);
  assert.equal(parsed.hops[2].dashed, true);
  assert.equal(parsed.hops[2].tone, 'bad');
});

test('DK.parseDiagramLines & parseDiagramKeyed handle conceptual diagrams', () => {
  const DK = loadModule('tools/illustrate/diagram.js');
  const lines = DK.parseDiagramLines('Step 1 | Detail A\nStep 2 | Detail B | Extra');
  assert.equal(lines.length, 2);
  assert.equal(lines[1].extra, 'Extra');
  const keyed = DK.parseDiagramKeyed('above: Tip A | Tip B\nbelow: Root 1 | Root 2');
  assert.deepEqual([...keyed.above], ['Tip A', 'Tip B']);
  assert.deepEqual([...keyed.below], ['Root 1', 'Root 2']);
});

test('DK.evalExpr safely evaluates math, logic, ternary and functions without eval', () => {
  const DK = loadModule('tools/interactive/state.js');
  assert.equal(DK.evalExpr('2 + 3 * 4', {}), 14);
  assert.equal(DK.evalExpr('(2 + 3) * 4', {}), 20);
  assert.equal(DK.evalExpr("sleep <= 6 ? 'Debt' : 'Rested'", { sleep: 5.5 }), 'Debt');
  assert.equal(DK.evalExpr("sleep <= 6 ? 'Debt' : 'Rested'", { sleep: 7.5 }), 'Rested');
  assert.equal(DK.evalExpr('round(rps * latency / 1000, 1)', { rps: 250, latency: 42 }), 10.5);
  assert.equal(DK.evalExpr('clamp(x, 0, 10)', { x: 25 }), 10);
  assert.equal(DK.evalExpr('10 / 0', {}), 0);
  assert.equal(DK.evalExpr('a && !b', { a: true, b: false }), true);
});
