// Tests for the vz-iso extensions: DSL diagnostics, step inheritance, elevation, edge routing hints, image nodes, text metrics.
// Run with: node --test tests/iso-ext.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function loadIso() {
  const code = fs.readFileSync(path.join(KIT, 'tools/illustrate/iso.js'), 'utf8');
  const VZ = {
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    dedent: text => {
      const lines = String(text || '').replace(/^\s*\n|\n\s*$/g, '').split('\n');
      const widths = lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length);
      const pad = widths.length ? Math.min(...widths) : 0;
      return lines.map(l => l.slice(pad)).join('\n');
    },
    define: () => {},
  };
  const ctx = {
    window: { VZ },
    VZ,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: { addEventListener: () => {}, querySelector: () => null },
    console,
  };
  vm.runInNewContext(code, ctx);
  return VZ;
}

const VZ = loadIso();
// The module runs in a vm context, so its arrays have another realm's prototype: compare plain JSON copies.
const J = x => JSON.parse(JSON.stringify(x));
const deepEqual = (actual, expected, msg) => assert.deepStrictEqual(J(actual), J(expected), msg);
const fmt = w => VZ.isoUtil.fmtWarning(w);

test('iso DSL reports every unusable line with its line number and a suggestion', () => {
  const p = VZ.parseIsoDSL(`
    node a [service] "A" at 0,0
    node db [db] Postgres at 1,1
    node d2 [db] "Data" at 1,2
    node c [dbb] "C" at 2,2 tone=okk shape=cub lod=5
    a -> d3 : "x"
    frobnicate the thing
    a -> d2 (requset)
    a -> d2 via=1,x
    nodee e [db] "E" at 0,0
  `);
  const msgs = p.warnings.map(fmt);
  const find = re => msgs.find(m => re.test(m));
  assert.ok(find(/^line 2: node db \[db\] Postgres at 1,1: the label must be quoted/), msgs.join('\n'));
  assert.ok(find(/^line 4: .*unknown kind 'dbb'.*valid kinds: .*cluster.*\(did you mean 'db'\?\)/));
  assert.ok(find(/^line 4: .*unknown tone 'okk'.*\(did you mean 'ok'\?\)/));
  assert.ok(find(/^line 4: .*unknown shape 'cub'.*\(did you mean 'cube'\?\)/));
  assert.ok(find(/^line 4: .*unknown attribute 'lod='.*\(did you mean 'load='\?\)/));
  assert.ok(find(/^line 5: a -> d3 : "x": edge refers to unknown node 'd3' \(did you mean 'd2'\?\)/));
  assert.ok(find(/^line 6: frobnicate the thing: unrecognized statement$/));
  assert.ok(find(/^line 7: a -> d2 \(requset\): unknown edge flag 'requset' \(did you mean 'request'\?\)/));
  assert.ok(find(/^line 8: a -> d2 via=1,x: bad via point '1,x'/));
  assert.ok(find(/^line 9: .*unrecognized statement \(did you mean 'node'\?\)/));
  // Everything that parsed is kept: an unknown kind stays a node (drawn as a cube) and the valid edges survive.
  deepEqual(p.nodes.map(n => n.id), ['a', 'd2', 'c']);
  assert.equal(p.nodes[2].kind, 'dbb');
  assert.equal(p.edges.length, 3);
});

test('iso DSL: a clean diagram, including every recipe example, produces no warnings', () => {
  const clean = VZ.parseIsoDSL(`
    group g "Group" 0,0..2,2 tone=info
    node a [crowd] "Users" at 0,1
    node b [gateway] "Gate" at 2,1 load=40% badge="hot" sub="x"
    a -> b : "HTTPS" (request)
    b <-> a : sync (handshake)
  `);
  deepEqual([...clean.warnings], []);

  const md = fs.readFileSync(path.join(KIT, 'recipes/motion-iso-and-cs-encyclopedia.md'), 'utf8');
  const blocks = [...md.matchAll(/```iso[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]);
  assert.ok(blocks.length >= 3, 'recipe should hold at least 3 iso blocks');
  for (const src of blocks) {
    const parsed = VZ.parseIsoDSL(src);
    deepEqual(parsed.warnings.map(fmt), [], src.split('\n')[0]);
    assert.ok(parsed.steps.some(s => s.nodes.length));
  }
});

test('iso step inherit: carries state, overrides by id, remove drops nodes and edges, change lines are generated', () => {
  const p = VZ.parseIsoDSL(`
    step "One" badge=PROBLEM
    node a [service] "A" at 0,0 load=80%
    node b [db] "B" at 2,0
    node c [cache] "C" at 4,0
    a -> b : "q" (request)
    b -> c : "r"
    kpi "LOAD" "80%" bad
    note "N" : one | two

    step "Two" inherit
    node a [service] "A" at 0,0 load=40%
    node d [queue] "D" at 2,2
    remove c
    a -> d : "enq"
    kpi "LOAD" "40%" ok

    step "Three" inherit
    remove a -> b
    a -> d : "enqueue"
    change + hand written line

    step "Four"
    node z [db] "Z" at 0,0
  `);
  deepEqual([...p.warnings], []);
  const [s1, s2, s3, s4] = p.steps;

  assert.equal(s1.inherit, false);
  assert.equal(s2.inherit, true);
  deepEqual(s2.nodes.map(n => n.id), ['a', 'b', 'd']);
  assert.equal(s2.nodes[0].load, 40, 'redeclared node overrides the inherited one in place');
  assert.equal(s1.nodes[0].load, 80, 'the previous step is untouched');
  deepEqual(s2.edges.map(e => `${e.from}>${e.to}`), ['a>b', 'a>d'], 'edges of a removed node are dropped');
  assert.equal(s2.kpis.length, 1);
  assert.equal(s2.kpis[0].value, '40%', 'a kpi with the same label replaces the inherited one');
  assert.equal(s2.notes.length, 1, 'notes are inherited');

  assert.equal(s2.autoChanges, true);
  const ch2 = s2.changes.map(c => `${c.op} ${c.text}`);
  assert.ok(ch2.includes('+ Added D'), ch2.join('|'));
  assert.ok(ch2.includes('+ New flow A -> D'));
  assert.ok(ch2.includes('- Removed C'));
  assert.ok(ch2.includes('- Removed flow B -> C'));
  assert.ok(ch2.includes('~ A: load 80% -> 40%'));
  deepEqual([...s2.diff.nodes.removed], ['c']);

  deepEqual(s3.edges.map(e => `${e.from}>${e.to}:${e.label}`), ['a>d:enqueue'], 'redeclared edge replaces, remove a -> b drops');
  assert.equal(s3.autoChanges, false);
  deepEqual(s3.changes.map(c => c.text), ['hand written line'], 'author change lines win over generated ones');

  assert.equal(s4.inherit, false);
  deepEqual(s4.nodes.map(n => n.id), ['z'], 'steps without inherit stay independent');
});

test('iso step inherit: group removal, misuse and unknown removals are reported', () => {
  const p = VZ.parseIsoDSL(`
    step "One" inherit
    node a [db] "A" at 0,0

    step "Two"
    group g "G" 0,0..1,1
    node a [db] "A" at 0,0

    step "Three" inherit
    remove group g
    remove nothing
    remove a -> a
  `);
  const msgs = p.warnings.map(fmt);
  assert.ok(msgs.some(m => /^line 1: step "One" inherit: inherit has no previous step/.test(m)), msgs.join('\n'));
  assert.ok(msgs.some(m => /^line 10: remove nothing: nothing named 'nothing' to remove/.test(m)));
  assert.ok(msgs.some(m => /^line 11: remove a -> a: there is no edge a -> a to remove/.test(m)));
  assert.equal(p.steps[2].groups.length, 0);
  assert.equal(p.steps[2].nodes.length, 1);
  assert.ok(p.steps[2].changes.some(c => c.op === '-' && /Removed group G/.test(c.text)));
});

test('iso elevation: at x,y,z and z= attributes', () => {
  const p = VZ.parseIsoDSL(`
    group top "Roof" 0,0..2,2 tone=ok z=2
    node a [db] "A" at 1,2,3
    node b [db] "B" at 1,2
    node c [db] "C" at 1,2 z=1.5
  `);
  deepEqual([...p.warnings], []);
  deepEqual(p.nodes.map(n => [n.x, n.y, n.z]), [[1, 2, 3], [1, 2, 0], [1, 2, 1.5]]);
  assert.equal(p.groups[0].z, 2);
  assert.equal(VZ.parseIsoDSL('node a [db] "A" at 0,0 z=high').warnings.some(w => /z 'high'/.test(w.reason)), true);
});

test('iso edges: via waypoints, curve flag, labels and flags together', () => {
  const p = VZ.parseIsoDSL(`
    node a [db] "A" at 0,0
    node b [db] "B" at 3,2
    a -> b : "bent" (write) via=1,0;1,2 curve
    a -> b via=2,0,1.5 : "lifted" (request)
    a -> b : "sharp curve" (request, curve)
    b -> a : "plain"
  `);
  deepEqual([...p.warnings], []);
  const [e1, e2, e3, e4] = p.edges;
  deepEqual(e1.via, [[1, 0, null], [1, 2, null]]);
  assert.equal(e1.curve, true);
  assert.equal(e1.label, 'bent');
  assert.equal(e1.type, 'write');
  deepEqual(e2.via, [[2, 0, 1.5]]);
  assert.equal(e2.curve, false);
  assert.equal(e2.label, 'lifted');
  assert.equal(e3.curve, true);
  assert.equal(e3.label, 'sharp curve', 'a quoted label that contains the word curve is left alone');
  deepEqual(e4.via, []);
  assert.equal(e4.curve, false);
});

test('iso image nodes: src parsing and diagnostics', () => {
  const ok = VZ.parseIsoDSL('node logo [image] "Logo" at 1,1 src="https://example.com/a.png?x=1&y=2" shape=slab');
  deepEqual([...ok.warnings], []);
  assert.equal(ok.nodes[0].kind, 'image');
  assert.equal(ok.nodes[0].src, 'https://example.com/a.png?x=1&y=2');
  assert.equal(ok.nodes[0].shape, 'slab');

  const data = VZ.parseIsoDSL('node p [image] "P" at 0,0 src="data:image/svg+xml;utf8,<svg/>"');
  deepEqual([...data.warnings], []);

  const missing = VZ.parseIsoDSL('node logo [image] "Logo" at 1,1');
  assert.ok(missing.warnings.some(w => /needs src=/.test(w.reason)));
  const bad = VZ.parseIsoDSL('node logo [image] "Logo" at 1,1 src="javascript:alert(1)"');
  assert.ok(bad.warnings.some(w => /src must be an http/.test(w.reason)));
  const stray = VZ.parseIsoDSL('node n [db] "N" at 1,1 src="https://example.com/a.png"');
  assert.ok(stray.warnings.some(w => /only used by \[image\]/.test(w.reason)));

  // A custom kind may use src itself.
  VZ.registerIsoKind('badge-card', () => {});
  deepEqual([...VZ.parseIsoDSL('node c [badge-card] "C" at 0,0 src="a.png"').warnings], []);
});

test('iso text metrics: NFC normalisation, wrapping to two lines with an ellipsis', () => {
  const { measureText, wrapLabel } = VZ.isoUtil;
  const composed = 'TH\u1EDCI GIAN CH\u1EDC'; // uppercase Vietnamese with a hook and a horn mark
  const decomposed = composed.normalize('NFD');
  assert.equal(measureText(decomposed, 12, false, 700), measureText(composed, 12, false, 700), 'combining marks add no width');
  assert.ok(measureText('\u1ED8', 12) > measureText('\u1ED9', 12), 'accented capitals are measured as capitals');
  assert.equal(measureText('😀', 12), 1.15 * 12, 'an emoji is one glyph, not two UTF-16 units');

  deepEqual({ ...wrapLabel('Short', 120) }, { lines: ['Short'], truncated: false });
  const w = wrapLabel('A very long node label that keeps going and going and going forever', 110, 12, false, 700, 2);
  assert.equal(w.lines.length, 2);
  assert.equal(w.truncated, true);
  assert.ok(w.lines[1].endsWith('…'));
  for (const ln of w.lines) assert.ok(measureText(ln, 12, false, 700) <= 110 + 0.01, ln);
  const one = wrapLabel('Unbroken_identifier_without_any_spaces_at_all', 90, 12, false, 700, 1);
  assert.equal(one.lines.length, 1);
  assert.ok(one.lines[0].endsWith('…'));
  const fits = wrapLabel('Two words here', 90, 12, false, 600, 2);
  assert.equal(fits.truncated, false);
  assert.equal(fits.lines.join(' '), 'Two words here');
});

test('iso diff helper: added, removed, changed and moved nodes and edges', () => {
  const a = VZ.parseIsoDSL('node a [db] "A" at 0,0\nnode b [db] "B" at 1,0\na -> b : "x"').steps[0];
  const b = VZ.parseIsoDSL('node a [db] "A" at 0,1\nnode c [db] "C" at 1,1\na -> c : "y"').steps[0];
  const d = VZ.isoUtil.diffSteps(a, b);
  deepEqual([...d.nodes.added], ['c']);
  deepEqual([...d.nodes.removed], ['b']);
  deepEqual([...d.nodes.moved], ['a']);
  deepEqual(d.edges.added.map(e => `${e.from}>${e.to}`), ['a>c']);
  deepEqual(d.edges.removed.map(e => `${e.from}>${e.to}`), ['a>b']);
  assert.equal(d.empty, false);
  assert.equal(VZ.isoUtil.diffSteps(a, a).empty, true);
});
