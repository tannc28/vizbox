// Unit tests for the Motion Studio model (portal/motion-studio.js): timeline model <-> DSL round trip for every verb,
// templates, snapping, move / resize, undo stack, verb and target filtering, share encoding and the standalone export.
// Run with: node --test tests/studio.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function load() {
  const VZ = { esc: s => String(s), define: () => {}, toast: () => {}, config: {} };
  const ctx = {
    window: { VZ }, VZ,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: { addEventListener: () => {}, querySelector: () => null },
    console: { log() {}, error() {}, warn() {} },
    btoa, atob, TextEncoder, TextDecoder,
  };
  vm.runInNewContext(fs.readFileSync(path.join(KIT, 'tools/illustrate/motion.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(KIT, 'portal/motion-studio.js'), 'utf8'), ctx);
  return { VZ, MS: ctx.window.MotionStudio };
}
const { VZ, MS } = load();
const parse = VZ.parseMotionDSL;
const plain = o => JSON.parse(JSON.stringify(o));

// Pack metadata stand-in: what VZ.assets.list('pack:everyday') reports for the items used here
const META = {
  'everyday:motorbike': { category: 'transport', states: ['moving'], rig: { seat: [30, 30], grip: [44, 20], feet: [30, 50], passenger: [20, 30] } },
  'everyday:plastic-stool': { category: 'home', states: [], rig: { seat: [32, 40] } },
  'everyday:noodle-soup-bowl': { category: 'food', states: ['on'] },
  'everyday:smartphone': { category: 'tech', states: ['ringing'] },
};
const meta = kind => META[kind] || null;

function roundTrip(dsl) {
  const first = parse(dsl);
  const scene = MS.fromSpec(first);
  const out = MS.toDSL(scene);
  const again = MS.toDSL(MS.fromSpec(parse(out)));
  return { first, scene, out, again, warnings: parse(out).warnings };
}

// One scene that uses every verb in the studio's table, in an order the ride checks accept.
const EVERY_VERB = `dur: 30
width: 800
label: Every verb once
actor dev at -300 label="Dev" hat
actor ana at 200 label="Ana" tone=ok color="#ff8800" size=1.2 z=1 face=left bot
prop bike kind=everyday:motorbike at -200
prop stool kind=everyday:plastic-stool at 100 z=1
prop pho kind=everyday:noodle-soup-bowl at 130,24 label="Pho" z=1 on
prop phone kind=everyday:smartphone at 160,24 label="Phone"
prop db kind=db at 320 label="Postgres" tone=bad
prop shelf kind=shelf at 260 count=3 item="row 7"
0..1 : dev walk -> db "go" (warn)
1..2 : dev grab -> db card "row #7"
2..3 : dev place -> shelf item=everyday:banh-mi state="on"
3..4 : dev toss -> ana item=lucide:file "sent" (ok)
4..5 : dev point -> 120,40 "look"
5..6 : dev reach -> phone
6..7 : ana eat -> pho
7..8 : dev type -> db
8..9 : dev say "Hello there" (info)
9..10 : dev think "hmm..." (idea)
10..11 : dev shrug
11..12 : dev celebrate "done!" (ok)
12..13 : dev cheer
13..14 : dev wave
14..15 : ana sit -> stool
15..16 : ana stand
16..17 : dev mount bike as passenger
17..19 : drive bike -> 120 ease=io
19..20 : dev dismount -> 200
20..21 : state phone ringing keep "ring ring" (warn)
21..22 : tween db x=300 scale=1.2 ease=back
22..23 : camera zoom=1.5 x=40 y=10 ease=soft`;

test('every verb in the table round-trips model -> DSL -> model with no warnings', () => {
  const { first, scene, out, again, warnings } = roundTrip(EVERY_VERB);
  assert.deepEqual(plain(first.warnings), [], first.warnings.map(w => w.message).join('\n'));
  assert.deepEqual(plain(warnings), []);
  assert.equal(out, again, 'second pass is stable');
  const verbs = new Set(scene.beats.map(b => b.verb));
  for (const v of MS.VERBS) assert.ok(verbs.has(v.verb), `verb ${v.verb} covered`);
  assert.equal(out, EVERY_VERB, 'the canonical DSL is what was written');
});

test('beat fields survive the round trip', () => {
  const { scene } = roundTrip(EVERY_VERB);
  const by = v => scene.beats.find(b => b.verb === v);
  assert.equal(by('walk').target, 'db');
  assert.equal(by('walk').tone, 'warn');
  assert.equal(by('grab').args.card, true);
  assert.equal(by('place').args.item, 'everyday:banh-mi');
  assert.equal(by('place').args.state, 'on');
  assert.equal(by('toss').args.item, 'lucide:file');
  assert.equal(by('point').target, '120,40');
  assert.equal(by('mount').args.passenger, true);
  assert.equal(by('drive').who, 'bike');
  assert.equal(by('drive').args.ease, 'io');
  assert.deepEqual(plain(by('state').args), { ringing: true, keep: true });
  assert.deepEqual(plain(by('tween').args), { x: 300, scale: 1.2, ease: 'back' });
  assert.equal(by('camera').who, 'camera');
  const ana = scene.actors.find(a => a.id === 'ana');
  assert.deepEqual(plain(ana), { id: 'ana', x: 200, y: 0, z: 1, label: 'Ana', tone: 'ok', color: '#ff8800', size: 1.2, face: -1, hat: false, bot: true });
  const shelf = scene.props.find(p => p.id === 'shelf');
  assert.deepEqual(plain(shelf.states), { count: 3, item: 'row 7' });
  assert.equal(scene.props.find(p => p.id === 'bike').kind, 'everyday:motorbike');
});

test('values that would read back differently are quoted', () => {
  const s = MS.emptyScene();
  MS.addActor(s, { name: 'Bo', x: -100 });
  const b = MS.addBeat(s, 'bo', 'grab', 0);
  b.args.item = '42';
  b.text = 'say "hi" -> there';
  const out = MS.toDSL(s);
  assert.match(out, /item="42"/);
  const back = MS.fromSpec(parse(out));
  assert.equal(back.beats[0].args.item, '42');
  assert.equal(back.beats[0].text, "say 'hi' -> there");
});

test('templates parse with no warnings and round-trip', () => {
  assert.ok(MS.TEMPLATES.length >= 4);
  assert.equal(MS.TEMPLATES[0].name, 'Morning in Hanoi');
  for (const t of MS.TEMPLATES) {
    const { first, out, again } = roundTrip(t.dsl);
    assert.deepEqual(plain(first.warnings.map(w => w.message)), [], t.id);
    assert.equal(out, again, t.id);
    assert.equal(out, t.dsl, `${t.id} is written in canonical form`);
    assert.ok(first.beats.length >= 6, t.id);
  }
});

test('snapTime: edge within threshold wins, else the 0.1 s grid', () => {
  assert.equal(MS.snapTime(1.234, []).t, 1.2);
  assert.equal(MS.snapTime(1.26, []).t, 1.3);
  assert.equal(MS.snapTime(1.234, [1.27]).t, 1.27);
  assert.equal(MS.snapTime(1.234, [1.4]).t, 1.2, 'edge too far: grid');
  assert.equal(MS.snapTime(1.234, [], { grid: 0 }).t, 1.234);
});

test('moveBeat keeps the length, snaps either edge to another beat and clamps to the scene', () => {
  const s = MS.emptyScene();
  s.dur = 10;
  MS.addActor(s, { name: 'a' });
  const a = MS.addBeat(s, 'a', 'wave', 0);
  a.t0 = 2; a.t1 = 3;
  const b = MS.addBeat(s, 'a', 'shrug', 0);
  b.t0 = 5; b.t1 = 6.5;
  MS.moveBeat(s, b.id, 3.04);
  assert.deepEqual([b.t0, b.t1], [3, 4.5], 'start snaps to the end of the other beat');
  MS.moveBeat(s, b.id, 0.55);
  assert.deepEqual([b.t0, b.t1], [0.5, 2], 'end snaps to the start of the other beat');
  MS.moveBeat(s, b.id, 9.7);
  assert.deepEqual([b.t0, b.t1], [8.5, 10], 'clamped to dur');
  MS.moveBeat(s, b.id, -3);
  assert.deepEqual([b.t0, b.t1], [0, 1.5]);
  MS.moveBeat(s, b.id, 4.03, { snap: false });
  assert.deepEqual([b.t0, b.t1], [4.03, 5.53]);
  MS.nudgeBeat(s, b.id, 0.1);
  assert.deepEqual([b.t0, b.t1], [4.13, 5.63]);
});

test('resizeBeat snaps the dragged edge and never goes under 0.1 s', () => {
  const s = MS.emptyScene();
  s.dur = 10;
  MS.addActor(s, { name: 'a' });
  const a = MS.addBeat(s, 'a', 'wave', 0); a.t0 = 2; a.t1 = 3;
  const b = MS.addBeat(s, 'a', 'shrug', 0); b.t0 = 4; b.t1 = 5;
  MS.resizeBeat(s, b.id, 'start', 3.05);
  assert.equal(b.t0, 3);
  MS.resizeBeat(s, b.id, 'start', 6);
  assert.equal(b.t0, 4.9);
  MS.resizeBeat(s, b.id, 'end', 12);
  assert.equal(b.t1, 10);
  MS.resizeBeat(s, b.id, 'end', 7.44);
  assert.equal(b.t1, 7.4);
});

test('undo stack: push, undo, redo, branch and limit', () => {
  const h = MS.createHistory(3);
  assert.equal(h.canUndo(), false);
  h.push('a'); h.push('b'); h.push('b');
  assert.equal(h.stack.length, 2, 'duplicate of the current snapshot ignored');
  assert.equal(h.undo(), 'a');
  assert.equal(h.undo(), null);
  assert.equal(h.redo(), 'b');
  assert.equal(h.redo(), null);
  h.undo();
  h.push('c');
  assert.deepEqual(plain(h.stack), ['a', 'c'], 'a new edit drops the redo branch');
  h.push('d'); h.push('e');
  assert.deepEqual(plain(h.stack), ['c', 'd', 'e'], 'oldest dropped past the limit');
  assert.equal(h.current(), 'e');
});

test('verbsFor offers ride verbs only with a vehicle, eat only with food, drive only on vehicles', () => {
  const s = MS.emptyScene();
  MS.addActor(s, { name: 'Minh' });
  const names = who => plain(MS.verbsFor(s, who, meta).map(v => v.verb));
  assert.ok(!names('minh').includes('mount'));
  assert.ok(!names('minh').includes('eat'));
  MS.addProp(s, { kind: 'everyday:motorbike' });
  MS.addProp(s, { kind: 'everyday:noodle-soup-bowl' });
  MS.addProp(s, { kind: 'everyday:smartphone' });
  assert.ok(names('minh').includes('mount'));
  assert.ok(names('minh').includes('dismount'));
  assert.ok(names('minh').includes('eat'));
  assert.ok(!names('minh').includes('state'));
  assert.deepEqual(names('motorbike'), ['drive', 'state', 'tween']);
  assert.deepEqual(names('smartphone'), ['state', 'tween']);
  assert.deepEqual(names('camera'), ['camera']);
});

test('targetsFor filters by verb; defaultBeat fills a sensible target and the real state name', () => {
  const s = MS.emptyScene();
  MS.addActor(s, { name: 'Minh' });
  MS.addActor(s, { name: 'Lan' });
  MS.addProp(s, { kind: 'everyday:motorbike', id: 'bike' });
  MS.addProp(s, { kind: 'everyday:plastic-stool', id: 'stool' });
  MS.addProp(s, { kind: 'everyday:noodle-soup-bowl', id: 'pho' });
  MS.addProp(s, { kind: 'everyday:smartphone', id: 'phone' });
  const ids = (verb, who = 'minh') => plain(MS.targetsFor(s, { who, verb }, meta).map(t => t.id));
  assert.deepEqual(ids('mount'), ['bike']);
  assert.deepEqual(ids('sit'), ['stool']);
  assert.deepEqual(ids('eat'), ['pho']);
  assert.deepEqual(ids('walk'), ['lan', 'bike', 'stool', 'pho', 'phone']);
  assert.equal(MS.addBeat(s, 'minh', 'mount', 1, meta).target, 'bike');
  const st = MS.addBeat(s, 'phone', 'state', 2, meta);
  assert.deepEqual(plain(st.args), { ringing: true });
  const { warnings } = roundTrip(MS.toDSL(s));
  assert.deepEqual(plain(warnings), []);
});

test('addActor / addProp make unique ASCII ids; removeEntity drops beats and clears targets', () => {
  const s = MS.emptyScene();
  const a = MS.addActor(s, { name: 'B\u00e0 Ngo\u1ea1i' });
  assert.equal(a.id, 'ba-ngoai');
  assert.equal(MS.addActor(s, { name: 'Ba Ngoai' }).id, 'ba-ngoai2');
  const p = MS.addProp(s, { kind: 'pack:everyday/rice-cooker' });
  assert.equal(p.kind, 'everyday:rice-cooker');
  assert.equal(p.id, 'rice-cooker');
  assert.equal(MS.addProp(s, { kind: 'lucide:printer' }).id, 'printer');
  MS.addBeat(s, 'ba-ngoai', 'walk', 0);
  const w = MS.addBeat(s, 'ba-ngoai2', 'walk', 0);
  w.target = 'ba-ngoai';
  MS.removeEntity(s, 'ba-ngoai');
  assert.equal(s.beats.length, 1);
  assert.equal(s.beats[0].target, '');
});

test('verbCatalog merges verbs the engine registers at runtime', () => {
  const cat = MS.verbCatalog({ verbs: ['walk', 'dance'], actions: new Map([['juggle', {}]]) });
  const names = cat.map(v => v.verb);
  assert.ok(names.includes('dance') && names.includes('juggle'));
  assert.equal(names.filter(n => n === 'walk').length, 1);
  const real = MS.verbCatalog(VZ.motionRig).map(v => v.verb);
  for (const v of VZ.motionRig.verbs) if (v !== 'ride') assert.ok(real.includes(v), v);
  // A custom verb round-trips with bare flags
  VZ.registerMotionAction('juggle', { pose: {} });
  const out = MS.toDSL(MS.fromSpec(parse('actor a at 0\n0..1 : a juggle fast -> 20 "hop"')));
  assert.equal(out.split('\n').pop(), '0..1 : a juggle -> 20 fast "hop"');
});

test('share encoding round-trips unicode text', () => {
  const s = 'actor lan at 0 label="Lan \u{1F35C} ph\u1edf"';
  const enc = MS.encodeText(s);
  assert.match(enc, /^[A-Za-z0-9_-]+$/);
  assert.equal(MS.decodeText(enc), s);
});

test('standaloneHTML loads core.js from the CDN and embeds the scene safely', () => {
  const html = MS.standaloneHTML('actor a at 0\n0..1 : a say "</script>"', { version: '9.9.9', title: 'T <1>' });
  assert.match(html, /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/vizbox@9\.9\.9\/core\.js" defer><\/script>/);
  assert.match(html, /<title>T &lt;1&gt;<\/title>/);
  assert.equal((html.match(/<\/script>/g) || []).length, 2, 'only the two real closing tags');
});
