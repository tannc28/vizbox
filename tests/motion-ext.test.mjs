// Unit tests for the open vz-motion engine: DSL parser, warnings, place targets, state/tween/camera/depth,
// prop and action registries, and headless rendering of every preset (run with: node --test tests/motion-ext.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function loadMotion(extraWindow = {}) {
  const code = fs.readFileSync(path.join(KIT, 'tools/illustrate/motion.js'), 'utf8');
  const VZ = {
    esc: s => String(s),
    define: () => {},
    toast: () => {},
    config: {},
  };
  const win = Object.assign({ VZ }, extraWindow);
  const warnings = [];
  const ctx = {
    window: win,
    VZ,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: { addEventListener: () => {}, querySelector: () => null },
    console: { log() {}, error() {}, warn: (...a) => warnings.push(a.join(' ')) },
  };
  vm.runInNewContext(code, ctx);
  return { VZ, warnings };
}

// A 2D context stand-in: every method is a no-op, measureText uses 6px per grapheme, calls are counted.
function fakeCtx() {
  const calls = {};
  const state = { font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, textAlign: '', textBaseline: '', lineCap: '', lineJoin: '' };
  return new Proxy(state, {
    get(target, key) {
      if (key === 'calls') return calls;
      if (key === 'measureText') return s => ({ width: Array.from(String(s)).length * 6 });
      if (key in target) return target[key];
      return (...args) => { calls[key] = (calls[key] || 0) + 1; calls[`${String(key)}:last`] = args; };
    },
    set(target, key, v) { target[key] = v; return true; },
  });
}

const S = (T, extra = {}) => Object.assign({ t: 1, on: true, u: 0.5, T, w: 1, since: 99, wave: 0, wt: -1, C: null }, extra);

test('parser accepts decimals for times, positions, walk targets and x,y coordinates', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`
    dur: 6.5
    width: 480.5
    actor dev at 12.5 label="Dev"
    actor up at -20.25,40.5
    prop box kind=box at -40.5,30
    0.25..1.75 : dev walk -> -40.5
    2..3.5 : up walk -> 60.5,12.5
  `);
  assert.equal(spec.dur, 6.5);
  assert.equal(spec.width, 480.5);
  assert.equal(spec.actors[0].x, 12.5);
  assert.equal(spec.actors[1].x, -20.25);
  assert.equal(spec.actors[1].y, 40.5);
  assert.equal(spec.props[0].x, -40.5);
  assert.equal(spec.props[0].y, 30);
  assert.equal(spec.beats.length, 2);
  assert.equal(spec.beats[0].t0, 0.25);
  assert.equal(spec.beats[0].t1, 1.75);
  assert.equal(spec.beats[0].target, '-40.5');
  assert.equal(spec.beats[1].target, '60.5,12.5');
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  const scene = VZ.compileMotionDSL(spec);
  assert.equal(scene.stateAt(1.75).actors.dev.x, -40.5);
  const up = scene.stateAt(3.5).actors.up;
  assert.equal(up.x, 60.5);
  assert.equal(up.y, 12.5);
});

test('documented DSL example parses exactly as before with no warnings', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`
    dur: 6
    width: 460
    actor dev at -150 label="Dev" tone=accent
    prop shelf kind=shelf at -40 label="Cache" tone=ok
    prop db kind=db at 150 label="Postgres" tone=info
    0.0..1.4 : dev walk -> db : "MISS 48ms" (bad)
    1.4..2.2 : dev grab "row #7" (warn)
    2.2..3.6 : dev walk -> shelf
    3.6..4.3 : dev place "cached" (ok)
    4.3..5.6 : dev celebrate "2ms HIT!" (ok)
  `);
  assert.equal(spec.warnings.length, 0);
  assert.deepEqual(Array.from(spec.beats, b => b.action), ['walk', 'grab', 'walk', 'place', 'celebrate']);
  assert.equal(spec.beats[0].text, 'MISS 48ms');
  assert.equal(spec.beats[0].tone, 'bad');
  assert.equal(spec.beats[1].text, 'row #7');
  assert.equal(spec.actors[0].label, 'Dev');
  assert.equal(spec.props[0].tone, 'ok');
  const scene = VZ.compileMotionDSL(spec);
  const mid = scene.stateAt(1.0);
  assert.equal(mid.actors.dev.bubble, 'MISS 48ms');
  assert.equal(scene.stateAt(1.4).actors.dev.x, 150 - 38, 'walk -> prop stops 38 units beside it');
  assert.equal(scene.stateAt(3.0).actors.dev.carry, 'row #7');
  const end = scene.stateAt(5);
  assert.equal(end.actors.dev.carry, '');
  assert.equal(end.props.shelf.state.filled, true);
  assert.equal(end.props.shelf.state.item, 'cached');
  assert.equal(end.props.db.state.filled, undefined);
});

test('bad lines produce line-numbered warnings with suggestions and never drop silently', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL([
    'dur: 6',                                  // 1
    'actor dev at -100',                       // 2
    'prop db kind=db at 120',                  // 3
    'actr ops at 0',                           // 4  unrecognised keyword
    '0.5..1.5 : dev wlak -> db',               // 5  unknown verb
    '1.5..2.0 : deb say "hi"',                 // 6  unknown actor
    '2.0..3.0 : dev walk -> dbb',              // 7  unknown target
    'prop p kind=shelff at 0',                 // 8  unknown kind
    '3..2 : dev say "backwards"',              // 9  end before start
    '1.0-2.0 : dev say "x"',                   // 10 malformed range
    '3.0..4.0 : db walk -> dev',               // 11 props cannot walk
    '4.0..5.0 : dev say "ok" (warm)',          // 12 unknown tone
    '5.0..5.5 : tween db sacle=2',             // 13 unknown tween key
    'dev say "no time"',                       // 14 missing time range
  ].join('\n'));
  const byLine = new Map();
  for (const w of spec.warnings) if (!byLine.has(w.line)) byLine.set(w.line, w);
  assert.equal(byLine.get(4).hint, 'actor');
  assert.match(byLine.get(5).message, /^line 5: 0\.5\.\.1\.5 : dev wlak -> db: unknown verb "wlak" \(did you mean "walk"\?\)$/);
  assert.equal(byLine.get(6).hint, 'dev');
  assert.match(byLine.get(6).reason, /unknown actor or prop "deb"/);
  assert.equal(byLine.get(7).hint, 'db');
  assert.equal(byLine.get(8).hint, 'shelf');
  assert.match(byLine.get(9).reason, /must be after start/);
  assert.match(byLine.get(10).reason, /start\.\.end/);
  assert.match(byLine.get(11).reason, /only accepts state or tween/);
  assert.equal(byLine.get(12).hint, 'warn');
  assert.equal(byLine.get(13).hint, 'scale');
  assert.match(byLine.get(14).reason, /missing its "start\.\.end :" time range/);
  for (const w of spec.warnings) assert.match(w.message, new RegExp(`^line ${w.line}: `));
  // What did parse still renders: actor, both props, and the beats whose only problem was soft
  assert.deepEqual(Array.from(spec.actors, a => a.id), ['dev']);
  assert.deepEqual(Array.from(spec.props, p => p.id), ['db', 'p']);
  assert.ok(spec.beats.some(b => b.line === 7 && b.action === 'walk' && b.target === ''), 'unknown target keeps the beat without a target');
  assert.ok(spec.beats.some(b => b.line === 12 && b.text === 'ok'));
  assert.ok(!spec.beats.some(b => b.line === 5 || b.line === 6 || b.line === 9));
});

test('place -> target fills that prop; place with no target fills the nearest prop', () => {
  const { VZ } = loadMotion();
  const scene = VZ.compileMotionDSL(`
    dur: 8
    actor dev at 0
    actor buyer at -200
    prop shelf kind=shelf at -150 label="First shelf"
    prop bin kind=box at 60
    prop far kind=box at 200
    0.0..0.5 : dev grab "a"
    0.5..1.0 : dev place -> far "boxed"
    1.0..1.5 : dev grab "b"
    1.5..2.0 : dev place
    2.0..2.5 : dev grab "c"
    2.5..3.0 : dev place -> buyer
  `);
  const s = scene.stateAt(3.5);
  assert.equal(s.props.far.state.item, 'boxed');
  assert.equal(s.props.bin.state.item, 'b', 'nearest prop to x=0 is the box at 60, not the first shelf');
  assert.equal(s.props.shelf.state.filled, undefined);
  assert.equal(s.actors.buyer.carry, 'c', 'place -> actor hands the carried item over');
  assert.equal(s.actors.dev.carry, '');
});

test('state, tween, camera, at x,y and z lanes parse and evaluate over time', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`
    dur: 8
    actor dev at -100,20 z=1 size=1.2 color="#d97757" hat face=left
    prop api kind=tall icon="emoji:📦" at 40,30 z=2 label="API" w=50
    prop plat kind=platform at 150 h=50
    1..3 : state api hot count=3 item="job" "busy..." (bad)
    1..3 : api state lit
    2..4 : tween api x=80.5 scale=1.5 opacity=0.5 rot=10 ease=back
    2..4 : dev tween scale=0.8 opacity=0.6
    4..5 : camera zoom=1.5 x=60 y=10 ease=io
    5..6 : dev walk -> plat
    6..7 : state api open keep
  `);
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  const dev = spec.actors[0];
  assert.deepEqual([dev.x, dev.y, dev.z, dev.size, dev.color, dev.hat, dev.face], [-100, 20, 1, 1.2, '#d97757', true, -1]);
  const api = spec.props[0];
  assert.deepEqual([api.kind, api.icon, api.x, api.y, api.z, api.w], ['tall', 'emoji:📦', 40, 30, 2, 50]);
  const st = spec.beats.find(b => b.action === 'state');
  assert.equal(st.actor, 'api');
  assert.deepEqual({ ...st.args }, { hot: true, count: 3, item: 'job' });
  assert.equal(st.text, 'busy...');
  const tw = spec.beats.find(b => b.action === 'tween' && b.actor === 'api');
  assert.deepEqual({ ...tw.args }, { x: 80.5, scale: 1.5, opacity: 0.5, rot: 10, ease: 'back' });
  const cam = spec.beats.find(b => b.action === 'camera');
  assert.deepEqual({ ...cam.args }, { zoom: 1.5, x: 60, y: 10, ease: 'io' });

  const scene = VZ.compileMotionDSL(spec);
  const at2 = scene.stateAt(2);
  assert.equal(at2.props.api.state.hot, true);
  assert.equal(at2.props.api.state.lit, true);
  assert.equal(at2.props.api.state.count, 3);
  const at45 = scene.stateAt(4.5);
  assert.equal(at45.props.api.state.hot, undefined, 'state ends with its range');
  assert.equal(at45.props.api.x, 80.5);
  assert.equal(at45.props.api.scale, 1.5);
  assert.equal(at45.actors.dev.scale, 0.8);
  assert.ok(at45.camera.zoom > 1 && at45.camera.zoom < 1.5);
  assert.equal(scene.stateAt(5).camera.zoom, 1.5);
  const onPlat = scene.stateAt(6).actors.dev;
  assert.equal(onPlat.x, 150);
  assert.equal(onPlat.y, 50, 'walk -> platform climbs to its top');
  assert.equal(scene.stateAt(7.9).props.api.state.open, true, 'keep holds the state after the range');
  assert.ok(scene.top > 190, 'elevated content enlarges the world height');
});

test('registerMotionProp is consulted first and receives the documented ctx', () => {
  const { VZ } = loadMotion();
  const seen = [];
  VZ.registerMotionProp('printer', (g, ctx) => { seen.push(ctx); g.fillRect(0, 0, 1, 1); return { top: 70 }; });
  VZ.registerMotionProp('db', () => { seen.push('db-override'); });
  assert.ok(VZ.motionRig.props.has('printer'));
  const spec = VZ.parseMotionDSL(`
    actor dev at -100
    prop prn kind=printer at 60 label="Printer" paper=a4
    prop d kind=db at 150
    1..2 : prn state busy jam=2
  `);
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  const scene = VZ.compileMotionDSL(spec);
  const g = fakeCtx();
  const pal = VZ.motionRig.readPalette(null);
  scene.draw(g, S(1.5, { C: pal }), VZ.motionRig);
  const ctx = seen.find(c => typeof c === 'object');
  assert.ok(ctx, 'custom prop drawn');
  for (const k of ['R', 'pal', 'bg', 'fg', 'state', 'T', 't', 'w', 'h']) assert.ok(k in ctx, `ctx.${k}`);
  assert.equal(ctx.R, VZ.motionRig);
  assert.equal(ctx.state.busy, true);
  assert.equal(ctx.state.jam, 2, 'custom state keys reach custom props');
  assert.equal(ctx.attrs.paper, 'a4');
  assert.equal(ctx.T, 1.5);
  assert.ok(seen.includes('db-override'), 'registry wins over the classic kind of the same name');
});

test('registerMotionAction adds verbs with a pose and a draw hook; built-in stateful verbs are protected', () => {
  const { VZ, warnings } = loadMotion();
  const draws = [];
  VZ.registerMotionAction('dance', {
    pose: { hF: [20, -130], hB: [-20, -130] },
    draw: (g, ctx, k) => draws.push({ k, text: ctx.text, id: ctx.actor.id, hasJ: !!ctx.J }),
  });
  VZ.registerMotionAction('lean', { pose: k => VZ.motionRig.mix(VZ.motionRig.REST, VZ.motionRig.REACH, k) });
  VZ.registerMotionAction('walk', { pose: {} });
  assert.ok(VZ.motionRig.actions.has('dance'));
  assert.ok(VZ.motionRig.actions.has('lean'));
  assert.equal(VZ.motionRig.actions.has('walk'), false);
  assert.ok(warnings.some(w => /built-in stateful verb/.test(w)));
  const spec = VZ.parseMotionDSL(`
    actor dev at 0
    1..2 : dev dance "party" style=disco
    2..3 : dev lean
  `);
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  assert.equal(spec.beats[0].args.style, 'disco');
  const scene = VZ.compileMotionDSL(spec);
  scene.draw(fakeCtx(), S(1.5, { C: VZ.motionRig.readPalette(null) }), VZ.motionRig);
  assert.equal(draws.length, 1);
  assert.equal(draws[0].k, 0.5);
  assert.equal(draws[0].text, 'party');
  assert.equal(draws[0].id, 'dev');
  assert.ok(draws[0].hasJ, 'draw receives figure joints');
  assert.equal(scene.stateAt(1.5).actors.dev.bubble, 'party');
  // Unknown before registration -> warning; known after
  const before = VZ.parseMotionDSL('actor a at 0\n0..1 : a juggle');
  assert.equal(before.warnings[0].reason, 'unknown verb "juggle"');
  VZ.registerMotionAction('juggle', { pose: { hip: [0, -70] } });
  assert.equal(VZ.parseMotionDSL('actor a at 0\n0..1 : a juggle').warnings.length, 0);
  // jump is a built-in stateful verb now (it moves the actor), so it cannot be replaced
  VZ.registerMotionAction('jump', { pose: {} });
  assert.equal(VZ.motionRig.actions.has('jump'), false);
  for (const name of ['REST', 'CHIN', 'POINT', 'REACH', 'CARRY', 'CELEBRATE', 'SHRUG', 'TYPE_A', 'TYPE_B', 'SIT', 'WAVE']) {
    assert.ok(VZ.motionRig.POSES[name] && VZ.motionRig.POSES[name].head, `pose ${name}`);
  }
});

test('every new verb parses and draws headlessly through a full timeline', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`
    dur: 10
    actor a at -150 bot
    actor b at 100 hat size=0.9
    prop s kind=screen at 0 icon="svg:<path d='M4 4h16v16H4z'/>"
    prop c kind=cylinder at 180
    prop pic kind=image src="https://example.invalid/x.png" at -60
    prop pn kind=panel at 40 z=1 icon="printer"
    0..1 : a type
    1..2 : a say "Xin chao, a very long sentence that has to wrap onto more than one line in the bubble"
    2..3 : a toss -> s "POST /order"
    3..4 : a point -> c "look"
    4..5 : a think
    5..6 : a shrug
    6..7 : a wave "hi"
    7..8 : a sit
    8..9 : a stand
    0..9 : b celebrate
    1..2 : camera zoom=2 x=-100
  `);
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  const scene = VZ.compileMotionDSL(spec);
  const pal = VZ.motionRig.readPalette(null);
  for (let T = 0; T <= 10; T += 0.25) {
    const g = fakeCtx();
    scene.draw(g, S(T, { C: pal }), VZ.motionRig);
    scene.camera(S(T));
  }
  assert.equal(scene.stateAt(7.5).actors.a.seated, true);
  assert.equal(scene.stateAt(9.5).actors.a.seated, false);
});

test('all six presets still render headlessly at many frames, on and idle', () => {
  const { VZ } = loadMotion();
  const pal = VZ.motionRig.readPalette(null);
  const names = ['cache', 'queue', 'binary-search', 'ci-pipeline', 'auth-cookie', 'retry-storm'];
  for (const name of names) {
    const def = VZ.motionRig.scenes.get(name);
    assert.ok(def && typeof def.draw === 'function', `preset ${name}`);
    assert.ok(def.dur > 5 && def.width === 460 && def.label);
    let frames = 0;
    for (let T = 0; T <= def.dur; T += 0.1) {
      const g = fakeCtx();
      def.draw(g, S(T, { C: pal }), VZ.motionRig);
      assert.ok(g.calls.stroke > 0, `${name} draws at T=${T}`);
      frames++;
    }
    def.draw(fakeCtx(), S(0, { C: pal, on: false }), VZ.motionRig);
    assert.ok(frames > 50);
  }
  VZ.registerMotion('Custom-One', { dur: 3, draw() {} });
  assert.ok(VZ.motionRig.scenes.has('custom-one'), 'VZ.registerMotion keeps working (lower-cased names)');
});

test('text helpers wrap, ellipsise and normalise to NFC', () => {
  const { VZ } = loadMotion();
  const g = fakeCtx();
  const R = VZ.motionRig;
  const nfd = 'Th\u1eddi gian'.normalize('NFD');
  assert.equal(R.fitText(g, nfd, 1000), 'Th\u1eddi gian'.normalize('NFC'));
  const cut = R.fitText(g, 'abcdefghijkl', 40);
  assert.ok(cut.endsWith('…'));
  assert.ok(g.measureText(cut).width <= 40);
  const lines = R.wrapText(g, 'one two three four five six seven eight nine ten', 60, 3);
  assert.equal(lines.length, 3);
  assert.ok(lines[2].endsWith('…'));
  for (const l of lines) assert.ok(g.measureText(l).width <= 60, l);
  const emoji = R.wrapText(g, '🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀', 30, 5);
  assert.ok(emoji.every(l => Array.from(l).every(ch => ch === '🚀')), 'emoji are never split into halves');
});

test('palette derives tinted fills from --vz-* tokens and falls back without them', () => {
  const { VZ } = loadMotion();
  const fallback = VZ.motionRig.readPalette(null);
  assert.equal(fallback.dark, false);
  assert.match(fallback.red, /^#[0-9a-f]{6}$/);
  const tokens = { '--vz-bg': '#111318', '--vz-ink': '#eceef2', '--vz-bad': '#f87171', '--vz-ok': '#4ade80', '--vz-accent': '#60a5fa' };
  VZ.token = name => tokens[name] || '';
  const dark = VZ.motionRig.readPalette(null);
  assert.equal(dark.dark, true, 'dark is read from the element paper, not a global flag');
  assert.equal(dark.redInk, '#f87171');
  assert.equal(dark.red, VZ.motionRig.mixColor('#f87171', '#111318', 0.27));
  assert.equal(dark.green, VZ.motionRig.mixColor('#4ade80', '#111318', 0.25));
  assert.equal(dark.butter, '#785616', 'hand-drawn butter keeps its signature value');
  assert.equal(VZ.motionRig.mixColor('rgba(255, 0, 0, 0.5)', '#000000', 1), '#800000');
  assert.equal(VZ.motionRig.mixColor('oklch(0.5 0.1 20)', '#000000', 1, 'fb'), 'fb');
});

// ---------- riding, sitting on props and aimed gestures ----------
const near = (a, b, tol, msg) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol, `${msg}: [${a.map(v => v.toFixed(2))}] vs [${b.map(v => v.toFixed(2))}]`);
const SCOOTER_RIG = { seat: [0, -40], grip: [24, -62], feet: [10, -14] };
const scooter = VZ => VZ.registerMotionProp('scooter', (g, { R, pal }) => { R.rr(g, -30, -30, 60, 20, 6); R.inkFill(g, pal.steel, 1.6); return { top: 40 }; }, { rig: SCOOTER_RIG });

test('mount, ride, dismount and drive parse in every form', () => {
  const { VZ } = loadMotion();
  scooter(VZ);
  const spec = VZ.parseMotionDSL(`
    dur: 10
    actor lan at -200
    actor chi at 150
    prop bike kind=scooter at -100
    0.0..1.0 : ride lan -> bike
    0.5..1.5 : chi mount bike as passenger
    1.5..3.0 : drive bike -> 100 ease=io
    3.0..4.0 : bike drive -> 0
    4.0..5.0 : lan drive -> 50.5
    5.0..6.0 : chi dismount
    6.0..7.0 : lan dismount -> 200
    7.0..8.0 : lan ride bike
  `);
  assert.equal(spec.warnings.length, 0, spec.warnings.map(w => w.message).join('\n'));
  const acts = Array.from(spec.beats, b => [b.action, b.actor, b.target]);
  assert.deepEqual(acts, [
    ['mount', 'lan', 'bike'], ['mount', 'chi', 'bike'], ['drive', 'bike', '100'], ['drive', 'bike', '0'],
    ['drive', 'bike', '50.5'], ['dismount', 'chi', ''], ['dismount', 'lan', '200'], ['mount', 'lan', 'bike'],
  ]);
  assert.equal(spec.beats[1].args.passenger, true);
  assert.equal(spec.beats[2].args.ease, 'io');
  assert.equal(spec.beats[4].driver, 'lan', '"lan drive" drives the vehicle lan is riding');
  assert.ok(VZ.motionRig.verbs.includes('mount') && VZ.motionRig.verbs.includes('dismount') && VZ.motionRig.verbs.includes('drive'));
});

test('riding mistakes become warnings: no vehicle, not riding, walking while riding, no destination, no rig', () => {
  const { VZ } = loadMotion();
  scooter(VZ);
  const spec = VZ.parseMotionDSL([
    'actor lan at -100',                 // 1
    'actor chi at 100',                  // 2
    'prop bike kind=scooter at 0',       // 3
    'prop crate kind=box at 80',         // 4
    '0..1 : lan dismount',               // 5  not riding
    '1..2 : lan mount chi',              // 6  an actor is not a vehicle
    '2..3 : lan mount bike',             // 7  ok
    '3..4 : lan walk -> 50',             // 8  walking while riding
    '4..5 : drive bike',                 // 9  no destination
    '5..6 : chi drive -> 20',            // 10 chi is not riding
    '6..7 : chi sit -> crate',           // 11 crate has no rig
    '7..8 : lan mount crate',            // 12 already riding
  ].join('\n'));
  const by = new Map(spec.warnings.map(w => [w.line, w]));
  assert.match(by.get(5).reason, /"lan" is not riding anything; mount first/);
  assert.match(by.get(6).reason, /"chi" is an actor; mount needs a prop to ride/);
  assert.match(by.get(8).reason, /"lan" is on "bike": dismount first/);
  assert.match(by.get(9).reason, /drive needs a destination/);
  assert.match(by.get(10).reason, /"chi" is not riding anything/);
  assert.match(by.get(11).reason, /prop "crate" \(kind=box\) has no rig \(seat, grip, feet\): chi sits on its top centre/);
  assert.match(by.get(12).reason, /already on "bike"/);
  for (const w of spec.warnings) assert.match(w.message, new RegExp(`^line ${w.line}: `));
  // the fallback still works: chi sits on the crate's top centre
  const s = VZ.compileMotionDSL(spec).stateAt(7.5).actors.chi;
  assert.equal(s.mounted, 'crate');
  near(s.hip, [80, 44], 0.01, 'no rig: the hip sits on the top centre');
});

test('a rider is pinned to the vehicle: the hip stays on the seat and the hands on the grip while it drives', () => {
  const { VZ } = loadMotion();
  scooter(VZ);
  const scene = VZ.compileMotionDSL(`
    dur: 10
    actor lan at -170
    prop s kind=scooter at -100
    0.0..1.0 : lan mount s
    1.0..3.0 : drive s -> 150 ease=io
    3.0..5.0 : drive s -> -50
    5.5..6.5 : lan dismount -> 200
  `);
  for (const T of [1.0, 1.4, 2.0, 2.6, 3.0, 3.5, 4.2, 5.2]) {
    const st = scene.stateAt(T);
    const v = st.props.s, a = st.actors.lan;
    assert.equal(a.mounted, 's', `mounted at ${T}`);
    near(a.hip, [v.x + SCOOTER_RIG.seat[0] * v.face, -SCOOTER_RIG.seat[1]], 1e-6, `hip on the seat at T=${T}`);
    near(a.hand, [v.x + SCOOTER_RIG.grip[0] * v.face, -SCOOTER_RIG.grip[1]], 1, `hand on the grip at T=${T}`);
    assert.equal(a.sx, v.face, 'the rider faces where the vehicle goes');
  }
  assert.equal(scene.stateAt(2).props.s.state.moving, true, 'drive sets the moving state');
  assert.equal(scene.stateAt(5.2).props.s.state.moving, undefined);
  assert.equal(scene.stateAt(2).props.s.face, 1);
  assert.equal(scene.stateAt(4).props.s.face, -1, 'driving back turns the vehicle around');
  assert.ok(scene.stateAt(2).props.s.odo > 0, 'distance travelled spins wheels and pedals');
  const mid = scene.stateAt(0.5).actors.lan;
  assert.equal(mid.mounted, '', 'still getting on');
  const off = scene.stateAt(6.6).actors.lan;
  assert.equal(off.mounted, '');
  assert.equal(off.x, 200, 'dismount -> x walks there');
  assert.equal(off.y, 0);
  // drawing a ride never throws, near and far layers included
  const pal = VZ.motionRig.readPalette(null);
  for (let T = 0; T <= 10; T += 0.25) scene.draw(fakeCtx(), S(T, { C: pal }), VZ.motionRig);
});

test('sit -> prop uses its seat rig; stand gets off; a passenger takes the passenger seat', () => {
  const { VZ } = loadMotion();
  VZ.registerMotionProp('bench', () => ({ top: 30 }), { rig: { seat: [4, -28] } });
  VZ.registerMotionProp('cab', () => ({ top: 60 }), { rig: { seat: [10, -40], passenger: [-20, -38], grip: [30, -60], occlude: true } });
  const scene = VZ.compileMotionDSL(`
    dur: 8
    actor an at -150
    actor bo at 150
    prop bench kind=bench at -60
    prop cab kind=cab at 80
    0..1 : an sit -> bench
    0..1 : bo mount cab passenger
    3..4 : an stand
  `);
  const s = scene.stateAt(2);
  assert.equal(s.actors.an.mounted, 'bench');
  assert.equal(s.actors.an.seated, true);
  near(s.actors.an.hip, [-60 + 4 * s.actors.an.sx, 28], 1e-6, 'hip on the bench seat');
  assert.equal(s.actors.bo.passenger, true);
  near(s.actors.bo.hip, [80 - 20, 38], 1e-6, 'the passenger sits on the passenger seat');
  const up = scene.stateAt(4.5).actors.an;
  assert.equal(up.mounted, '');
  assert.equal(up.seated, false);
});

test('aimed gestures: grab and place put the hand on the target, point aims the arm at it, and the actor faces it', () => {
  const { VZ } = loadMotion();
  const scene = VZ.compileMotionDSL(`
    dur: 12
    actor a at -60
    actor b at 170 face=left
    prop crate kind=box at 60 w=40 h=50
    prop low kind=box at -30 w=20 h=12
    0.0..1.2 : a grab -> crate "x"
    1.5..2.7 : a point -> b "you"
    3.0..4.2 : a point -> low
    4.5..6.0 : a place -> low
    6.5..7.5 : b reach -> crate
  `);
  const closest = (t0, t1, id) => {
    let best = null;
    for (let T = t0; T <= t1; T += 0.01) {
      const a = scene.stateAt(T).actors[id];
      if (!a.aim) continue;
      const d = Math.hypot(a.hand[0] - a.aim[0], a.hand[1] - a.aim[1]);
      if (!best || d < best.d) best = { d, a, T };
    }
    return best;
  };
  const grab = closest(0, 1.2, 'a');
  near(grab.a.aim, [60 - 40 * 0.22, 52], 1e-6, 'grab aims at the near side of the crate top');
  assert.ok(grab.d < 1, `grab hand reaches the crate top (off by ${grab.d.toFixed(2)})`);
  assert.equal(grab.a.sx, 1, 'faces the crate');
  assert.ok(scene.stateAt(1.2).actors.a.x > -60, 'stepped closer to reach');
  const place = closest(4.5, 6.0, 'a');
  assert.ok(place.d < 2, `place hand reaches the low box (off by ${place.d.toFixed(2)})`);
  assert.equal(place.a.sx, -1, 'turns to face the low box');
  assert.equal(scene.stateAt(6).props.low.state.item, 'x');
  const reach = closest(6.5, 7.5, 'b');
  assert.ok(reach.d < 1.5, `reach hand on the crate (off by ${reach.d.toFixed(2)})`);
  for (const [T, label] of [[2.1, 'point -> actor'], [3.6, 'point -> low prop']]) {
    const a = scene.stateAt(T).actors.a;
    const u = [a.hand[0] - a.shoulder[0], a.hand[1] - a.shoulder[1]], v = [a.aim[0] - a.shoulder[0], a.aim[1] - a.shoulder[1]];
    const ang = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    assert.ok(ang < 0.03, `${label}: the arm points at the target (off by ${(ang * 180 / Math.PI).toFixed(2)} deg)`);
  }
  const b = scene.stateAt(2.1).actors;
  near(b.a.aim, [b.b.x, 84 * VZ.motionRig.FS], 1e-6, 'point -> actor aims at the chest');
  assert.equal(scene.stateAt(2.1).actors.a.bubble, 'you');
  const low = scene.stateAt(3.6).actors.a;
  assert.ok(low.head[1] < scene.stateAt(1.4).actors.a.head[1] + 0.01, 'the head tilts toward a low target');
  // eat and type with targets draw headlessly
  const more = VZ.compileMotionDSL(`
    dur: 4
    actor a at 0
    prop bowl kind=box at 40 w=20 h=30
    0..2 : a eat -> bowl
    2..4 : a type -> bowl
  `);
  assert.equal(VZ.parseMotionDSL('actor a at 0\nprop bowl kind=box at 40\n0..2 : a eat -> bowl').warnings.length, 0);
  for (let T = 0; T <= 4; T += 0.1) more.draw(fakeCtx(), S(T, { C: VZ.motionRig.readPalette(null) }), VZ.motionRig);
});

// ---------- items: real pictures for what actors grab, carry, place, toss and eat ----------
const PACK = [
  { id: 'banh-mi', label: 'Banh mi', category: 'food', tags: ['banh-mi', 'sandwich', 'street-food'], scale: 0.3 },
  { id: 'coffee-cup', label: 'Coffee cup', category: 'food', tags: ['coffee', 'cafe', 'drink'], scale: 0.2, states: ['on'] },
  { id: 'iced-coffee-glass', label: 'Iced coffee glass', category: 'food', tags: ['coffee', 'cold'], scale: 0.2 },
  { id: 'noodle-soup-bowl', label: 'Noodle soup bowl', category: 'food', tags: ['pho', 'noodle', 'soup'], scale: 0.3 },
  { id: 'parcel-box', label: 'Parcel box', category: 'money', tags: ['parcel', 'box'], scale: 0.4 },
  { id: 'mooncake', label: 'Mooncake', category: 'festival', tags: ['mooncake'], scale: 0.3 },
  { id: 'tiny-seed', label: 'Seed', category: 'nature', tags: ['seed'], scale: 0.05 },
  { id: 'bus', label: 'Bus', category: 'transport', tags: ['bus'], scale: 2.4, anchor: 'bottom' },
  { id: 'street-food-cart', label: 'Cart', category: 'food', tags: ['street-food', 'cart'], scale: 1 },
];
function mockAssets() {
  const byRef = new Map(PACK.map(p => [`pack:everyday/${p.id}`, p]));
  const img = { complete: true, naturalWidth: 64, width: 64, addEventListener() {} };
  return {
    list: async () => PACK.map(p => ({ ref: `pack:everyday/${p.id}`, label: p.label, category: p.category, tags: p.tags, scale: p.scale })),
    resolve: async ref => {
      const p = byRef.get(String(ref));
      return p ? { kind: 'svg', label: p.label, category: p.category, tags: p.tags, scale: p.scale, anchor: p.anchor || 'bottom', states: p.states ? Object.fromEntries(p.states.map(s => [s, '<svg/>'])) : undefined } : null;
    },
    toImage: async () => img,
  };
}
async function loadItems() {
  const { VZ, warnings } = loadMotion();
  VZ.assets = mockAssets();
  await VZ.motionItems.ready();
  return { VZ, warnings };
}
const flush = () => new Promise(r => setTimeout(r, 0));
async function loadReady(dsl) {
  const { VZ } = await loadItems();
  const scene = VZ.compileMotionDSL(dsl);
  for (let T = 0; T <= scene.dur; T += 0.1) scene.stateAt(T); // asks for the asset metas...
  await flush();                                              // ...which resolve here
  return { VZ, scene };
}

test('item parsing: a bare asset ref, item=, and the card keyword become beat args', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`
    actor a at -100
    prop api kind=box at 100
    0..1 : a grab everyday:banh-mi
    1..2 : a grab "Banh mi" item=everyday:banh-mi
    2..3 : a place -> api item=pack:everyday/parcel-box
    3..4 : a toss -> api item=lucide:file
    4..5 : a grab "row #7" card
    5..6 : a grab coffee-cup
  `);
  assert.equal(spec.warnings.length, 1, 'only the bare word without a ":" is reported');
  assert.match(JSON.stringify(spec.warnings[0]), /coffee-cup/);
  const b = spec.beats;
  assert.equal(b[0].args.item, 'everyday:banh-mi');
  assert.equal(b[1].args.item, 'everyday:banh-mi');
  assert.equal(b[1].text, 'Banh mi');
  assert.equal(b[2].args.item, 'pack:everyday/parcel-box');
  assert.equal(b[3].args.item, 'lucide:file');
  assert.equal(b[4].args.card, true);
  assert.equal(b[4].text, 'row #7');
  assert.equal(b[5].args.item, undefined, 'a word without a ":" is not an asset ref');
});

test('auto-match: id or tag after normalising accents, case, spaces and underscores; no fuzzy guessing', async () => {
  const { VZ } = await loadItems();
  const m = VZ.motionItems.match;
  assert.equal(VZ.motionItems.norm('  B\u00e1nh m\u00ec '), 'banh-mi');
  assert.equal(VZ.motionItems.norm('Noodle_Soup  Bowl'), 'noodle-soup-bowl');
  assert.equal(VZ.motionItems.norm('\u0110\u00e1 chanh'), 'da-chanh');
  assert.equal(m('banh mi'), 'pack:everyday/banh-mi');
  assert.equal(m('B\u00e1nh m\u00ec'), 'pack:everyday/banh-mi');
  assert.equal(m('BANH_MI'), 'pack:everyday/banh-mi');
  assert.equal(m('pho'), 'pack:everyday/noodle-soup-bowl', 'a tag');
  assert.equal(m('Coffee'), 'pack:everyday/coffee-cup', 'a tag shared by several items picks the first in pack order');
  assert.equal(m('street food'), 'pack:everyday/banh-mi', 'first in pack order, and the id banh-mi is not needed');
  assert.equal(m('banh'), '', 'a part of an id does not match');
  assert.equal(m('banh mi sandwich'), '');
  assert.equal(m('row #7'), '');
  assert.equal(m('Receipt #42'), '');
  assert.equal(m(''), '');
});

test('automatic pictures: matched text uses the asset and keeps the text as a label; card forces the text card', async () => {
  const { scene } = await loadReady(`
    dur: 12
    actor a at -100
    prop shelf kind=shelf at 100
    0..1 : a grab "B\u00e1nh m\u00ec"
    2..3 : a place -> shelf
    4..5 : a grab "row #7"
    6..7 : a grab "banh mi" card
    8..9 : a grab everyday:coffee-cup state=on
  `);
  const A = T => scene.stateAt(T).actors.a;
  assert.equal(A(1.2).carry, 'B\u00e1nh m\u00ec');
  assert.equal(A(1.2).carryRef, 'pack:everyday/banh-mi');
  assert.equal(A(5.2).carry, 'row #7');
  assert.equal(A(5.2).carryRef, '', 'abstract text stays a card');
  assert.equal(A(7.2).carry, 'banh mi');
  assert.equal(A(7.2).carryRef, '', 'the card keyword wins over an exact match');
  assert.equal(A(9.2).carryRef, 'pack:everyday/coffee-cup');
  assert.equal(A(9.2).carryState, 'on');
  assert.equal(A(9.2).carry, 'coffee-cup', 'an item without text is named by its id');
});

test('before the pack index loads, matched text is a card (never blank); the asset appears once it is ready', async () => {
  const { VZ } = loadMotion();
  VZ.assets = mockAssets();
  const scene = VZ.compileMotionDSL('dur: 4\nactor a at 0\n0..1 : a grab "pho"');
  assert.equal(scene.stateAt(1.2).actors.a.carryRef, '');
  assert.equal(scene.stateAt(1.2).actors.a.carry, 'pho');
  const g = fakeCtx();
  scene.draw(g, S(1.2, { C: VZ.motionRig.readPalette(null) }), VZ.motionRig);
  assert.ok(g.calls.fillText > 0, 'the text card is drawn as the placeholder');
  await VZ.motionItems.ready();
  assert.equal(scene.stateAt(1.2).actors.a.carryRef, 'pack:everyday/noodle-soup-bowl');
});

test('held size follows the pack scale against the figure and is clamped to 14..34 px', async () => {
  const { VZ, scene } = await loadReady(`
    dur: 10
    actor a at 0
    actor big at 100 size=1.4
    0..1 : a grab everyday:banh-mi
    2..3 : a grab everyday:tiny-seed
    4..5 : a grab everyday:bus
    6..7 : a grab everyday:coffee-cup
    7..8 : big grab everyday:coffee-cup
  `);
  const side = VZ.motionItems.side;
  assert.equal(VZ.motionItems.MIN, 14);
  assert.equal(VZ.motionItems.MAX, 34);
  const A = (T, id = 'a') => scene.stateAt(T).actors[id];
  assert.equal(A(3.2).heldSize, 14, 'a tiny item is raised to the readable minimum');
  assert.equal(A(5.2).heldSize, 34, 'a huge item is capped');
  const m = A(1.2).heldSize, c = A(6.8).heldSize;
  assert.ok(m > 14 && m <= 34 && c > 14 && c < m, `banh mi ${m.toFixed(1)} is larger than the coffee cup ${c.toFixed(1)}`);
  assert.equal(m, side(0.3, 1));
  assert.ok(A(7.8, 'big').heldSize >= c, 'a bigger actor holds it at least as large');
  for (const s of [0, 0.01, 0.2, 0.3, 1, 5]) { const v = side(s, 1); assert.ok(v >= 14 && v <= 34); }
});

test('place -> prop leaves the asset on the prop until the scene ends; a later grab takes it back', async () => {
  const { scene } = await loadReady(`
    dur: 12
    actor a at -100
    actor b at 100
    prop table kind=box at 0 w=60 h=30
    prop shelf kind=shelf at 150
    0..1 : a grab everyday:banh-mi
    1.5..2.5 : a place -> table
    5..6 : b grab -> table
    7..8 : a grab "Parcel" item=everyday:parcel-box
    8.5..9.5 : a place -> shelf
  `);
  const at = T => scene.stateAt(T);
  assert.equal(at(1.0).actors.a.carryRef, 'pack:everyday/banh-mi');
  assert.equal(at(2.0).props.table.state.itemRef, undefined, 'still in the hand before it lands');
  for (const T of [2.3, 3, 4, 4.9]) {
    const s = at(T);
    assert.equal(s.props.table.state.filled, true, `placed at ${T}`);
    assert.equal(s.props.table.state.itemRef, 'pack:everyday/banh-mi');
    assert.equal(s.actors.a.carry, '', 'the hand is empty');
  }
  assert.equal(at(5.1).actors.b.carryRef, '', 'not yet in the hand');
  assert.equal(at(6.2).props.table.state.itemRef, undefined, 'taken from the table');
  assert.equal(at(6.2).actors.b.carryRef, 'pack:everyday/banh-mi', 'the grab without an item takes the placed one');
  assert.equal(at(9.8).props.shelf.state.itemRef, 'pack:everyday/parcel-box');
  assert.equal(at(11.9).props.shelf.state.itemRef, 'pack:everyday/parcel-box', 'stays to the end of the scene');
});

test('place -> actor moves the item into that actor\'s hand; place with an item on the beat shows it in the hand first', async () => {
  const { scene } = await loadReady(`
    dur: 8
    actor a at -100
    actor b at 60
    actor c at 200
    0..1 : a grab everyday:coffee-cup
    1.5..2.5 : a place -> b
    4..5 : c place -> a item=pack:everyday/parcel-box
  `);
  const at = T => scene.stateAt(T).actors;
  assert.equal(at(1.6).a.carryRef, 'pack:everyday/coffee-cup');
  assert.equal(at(1.6).b.carryRef, '');
  assert.equal(at(2.4).a.carryRef, '');
  assert.equal(at(2.4).b.carryRef, 'pack:everyday/coffee-cup');
  assert.equal(at(4.2).c.carryRef, 'pack:everyday/parcel-box', 'the named item is in the hand until it lands');
  assert.equal(at(4.9).c.carryRef, '');
  assert.equal(at(4.9).a.carryRef, 'pack:everyday/parcel-box');
});

test('toss flies the asset along an arc with a spin; a text toss keeps the paper plane', async () => {
  const { VZ, scene } = await loadReady(`
    dur: 8
    actor a at -150
    prop api kind=box at 120 w=40 h=40
    0..1 : a toss -> api item=pack:everyday/parcel-box
    2..3 : a toss -> api "POST /order"
    4..5 : a grab everyday:banh-mi
    5..6 : a toss -> api
  `);
  const A = T => scene.stateAt(T).actors.a;
  const f1 = A(0.6).flight, f2 = A(0.8).flight;
  assert.ok(f1 && f2, 'an asset toss has a flight');
  assert.equal(f1.ref, 'pack:everyday/parcel-box');
  assert.ok(f2.at[0] > f1.at[0], 'travels toward the target');
  assert.notEqual(f1.rot, f2.rot, 'spins');
  const apex = Math.max(...[0.5, 0.6, 0.7, 0.8].map(T => A(T).flight.at[1]));
  const ends = A(0.95).flight.at[1];
  assert.ok(apex > ends + 5 || apex > A(0.5).flight.at[1] + 5, 'rises on an arc');
  assert.equal(A(2.6).flight, null, 'a text toss has no flying item');
  const planes = fakeCtx();
  scene.draw(planes, S(2.6, { C: VZ.motionRig.readPalette(null) }), VZ.motionRig);
  assert.ok(planes.calls.closePath > 0 || planes.calls.fill > 0, 'the plane is still drawn');
  // a carried asset is thrown when the beat names none, and the hand is empty afterwards
  assert.equal(A(4.9).carryRef, 'pack:everyday/banh-mi');
  assert.equal(A(5.6).flight.ref, 'pack:everyday/banh-mi');
  assert.equal(A(5.6).carryRef, '');
  assert.equal(A(6.5).carryRef, '');
  for (let T = 0; T <= 8; T += 0.1) scene.draw(fakeCtx(), S(T, { C: VZ.motionRig.readPalette(null) }), VZ.motionRig);
});

test('eat: a carried food item shrinks bite by bite and is gone; a placed one is eaten from the prop; non-food only rises', async () => {
  const { scene } = await loadReady(`
    dur: 14
    actor a at 0
    prop table kind=box at 80 w=50 h=24
    0..1 : a grab everyday:noodle-soup-bowl
    2..5 : a eat
    6..7 : a grab everyday:parcel-box
    8..10 : a eat
    11..11.5 : a grab everyday:banh-mi
    11.6..12.2 : a place -> table
    12.5..14 : a eat -> table
  `);
  const A = T => scene.stateAt(T).actors.a;
  assert.equal(A(1.2).eat, 0);
  assert.ok(A(3.5).eat > 0.4 && A(3.5).eat < 0.7, 'progress through the beat');
  assert.equal(A(3.5).carryRef, 'pack:everyday/noodle-soup-bowl');
  assert.equal(A(5.5).carryRef, '', 'eaten');
  assert.equal(A(9).carryRef, 'pack:everyday/parcel-box', 'non-food stays in the hand');
  assert.equal(A(9).eat, 0);
  assert.equal(A(10.5).carryRef, 'pack:everyday/parcel-box');
  const t = T => scene.stateAt(T).props.table.state;
  assert.equal(t(12.4).itemRef, 'pack:everyday/banh-mi');
  assert.ok(t(13.2).itemEat > 0, 'the placed food shrinks while it is eaten');
  assert.equal(t(13.99).filled, true);
});

test('state shelf filled item=<asset> and the draw path: assets are drawn, text and card stay cards', async () => {
  const { VZ, scene } = await loadReady(`
    dur: 6
    actor a at -150
    prop shelf kind=shelf at 0
    prop t2 kind=shelf at 100
    0..6 : state shelf filled item=everyday:mooncake keep
    0..6 : state t2 filled item="mooncake" card keep
  `);
  const pal = VZ.motionRig.readPalette(null);
  const draws = id => {
    const g = fakeCtx();
    scene.draw(g, S(3, { C: pal }), VZ.motionRig);
    return g.calls.drawImage || 0;
  };
  draws(); await flush(); draws(); await flush(); // pass 1 loads the asset, pass 2 its image
  assert.ok(draws() >= 1, 'the mooncake is drawn as an image');
  const only = VZ.compileMotionDSL('dur: 6\nprop t2 kind=shelf at 100\n0..6 : state t2 filled item="mooncake" card keep');
  const g2 = fakeCtx();
  only.draw(g2, S(3, { C: pal }), VZ.motionRig);
  assert.equal(g2.calls.drawImage || 0, 0, 'card keeps the text card');
  const g3 = fakeCtx();
  VZ.compileMotionDSL('dur: 6\nprop s kind=shelf at 100\n0..6 : state s filled item="row #7" keep').draw(g3, S(3, { C: pal }), VZ.motionRig);
  assert.equal(g3.calls.drawImage || 0, 0, 'abstract text keeps the card');
  // a held image is drawn at the hand
  const held = VZ.compileMotionDSL('dur: 6\nactor a at 0\n0..1 : a grab everyday:banh-mi');
  held.stateAt(1.2); held.draw(fakeCtx(), S(1.2, { C: pal }), VZ.motionRig); await flush(); held.draw(fakeCtx(), S(1.2, { C: pal }), VZ.motionRig); await flush();
  const g4 = fakeCtx();
  held.draw(g4, S(3, { C: pal }), VZ.motionRig);
  assert.ok(g4.calls.drawImage >= 1, 'the carried banh mi is an image');
});

test('item beats warn about assets that do not exist and states the item does not define', async () => {
  const { VZ } = await loadItems();
  const spec = VZ.parseMotionDSL(`
    actor a at 0
    0..1 : a grab everyday:no-such-thing
    1..2 : a grab everyday:coffee-cup state=bogus
    2..3 : a grab everyday:coffee-cup state=on
  `);
  const w = await VZ.checkMotionAssets(spec);
  assert.equal(w.length, 2);
  assert.match(w[0].reason || w[0].message || JSON.stringify(w[0]), /not found/);
  assert.match(w[1].reason || w[1].message || JSON.stringify(w[1]), /unknown state "bogus"/);
});

test('the six presets and text-item DSL scenes draw exactly as before (text cards untouched)', async () => {
  const crypto = await import('node:crypto');
  const { VZ } = loadMotion();
  const rec = () => {
    const log = [];
    const st = { font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, textAlign: '', textBaseline: '', lineCap: '', lineJoin: '' };
    return { log, g: new Proxy(st, {
      get(t, k) { if (k === 'measureText') return s => ({ width: Array.from(String(s)).length * 6 }); if (k in t) return t[k]; return (...a) => { log.push(String(k) + JSON.stringify(a)); }; },
      set(t, k, v) { log.push('set ' + String(k) + '=' + v); t[k] = v; return true; },
    }) };
  };
  const hash = h => h.digest('hex');
  const pal = VZ.motionRig.readPalette(null);
  const h = crypto.createHash('sha1');
  for (const name of ['cache', 'queue', 'binary-search', 'ci-pipeline', 'auth-cookie', 'retry-storm']) {
    const def = VZ.motionRig.scenes.get(name);
    for (let T = 0; T < def.dur; T += 0.173) { const { g, log } = rec(); def.draw(g, { t: T + 1, on: true, u: 0.5, T, w: 1, since: 99, wave: 0, wt: -1, C: pal }, VZ.motionRig); h.update(log.join('|')); }
  }
  assert.equal(hash(h), 'fbf355d5a339234c13a08a730836b5a0cdbce117');
  // face: none and principles: off are the classic look: byte-identical to the engine before the acting upgrade
  const def = VZ.compileMotionDSL(`dur: 8
face: none
principles: off
actor a at -150 label="A"
actor b at 120 label="B"
prop shelf kind=shelf at -40 label="Cache"
prop db kind=db at 60
prop box kind=box at 200
0.0..1.0 : a grab "row #7" (warn)
1.0..2.0 : a walk -> shelf
2.0..2.8 : a place "cached" (ok)
3.0..3.8 : b grab -> shelf
3.8..4.4 : b toss -> db "msg"
4.4..5.2 : b eat
5.2..6.0 : b place -> a
6.0..6.8 : a place -> box`);
  const h2 = crypto.createHash('sha1');
  for (let T = 0; T < 8; T += 0.11) { const { g, log } = rec(); def.draw(g, { t: T + 1, on: true, u: 0.5, T, w: 1, since: 99, wave: 0, wt: -1, C: pal }, VZ.motionRig); h2.update(log.join('|')); }
  assert.equal(hash(h2), 'b2ab948d7307fff637f320f09857e032fa45fd5c');
});

// ---------- Acting upgrade: faces, lip-sync, gaits, interactions, principles, effects, lighting, sets, camera, cues ----------
// Values from the vm realm compare by structure (JSON) rather than by prototype
const same = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);

test('film headers, scene directives, one-time and untimed lines parse into beats', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`dur: 8
face: simple
exaggerate: 1.4
principles: off
time: dusk
vignette: 0.3
typewriter: off
actor lan at -100 skin="#f5c9a0"
actor minh at 100 face=left face=none
prop lamp kind=everyday:street-lamp at 0
set hanoi-old-quarter-street time=night
fx rain amount=1.5
light lamp on
sfx "door-knock" at 2.5 volume=0.5
camera follow lan zoom=1.4
1..2 : lan handshake minh
2..3 : face minh happy 0.8
3.0 : set park
3..4 : fx sweat on lan
4..5 : camera shake 6
5..6 : camera letterbox
6..7 : camera closeup minh
6..7 : lan walk -> 0 gait=limp
6..7 : lan run -> 50
`);
  same(spec.warnings.map(w => w.message), []);
  assert.equal(spec.face, 'simple'); assert.equal(spec.exaggerate, 1.4); assert.equal(spec.principles, false);
  assert.equal(spec.time, 'dusk'); assert.equal(spec.vignette, 0.3); assert.equal(spec.typewriter, false);
  assert.equal(spec.actors[0].skin, '#f5c9a0');
  assert.equal(spec.actors[1].face, -1, 'face=left still sets the facing');
  assert.equal(spec.actors[1].faceStyle, 'none', 'face=none sets the face style');
  const by = (actor, action) => spec.beats.filter(b => b.actor === actor && b.action === action);
  same(by('set', 'set').map(b => [b.t0, b.t1, b.args.id]), [[0, 0, 'hanoi-old-quarter-street'], [3, 4, 'park']], 'untimed = at 0, one time = 1 s crossfade');
  same(by('time', 'time').map(b => b.args.mode), ['night'], 'set time= also changes the time of day');
  same([by('fx', 'fx')[0].t0, by('fx', 'fx')[0].t1, by('fx', 'fx')[0].args.amount], [0, 8, 1.5], 'an untimed fx lasts the whole scene');
  same(by('fx', 'fx')[1].args, { kind: 'sweat', on: 'lan' });
  same(by('lamp', 'state')[0].args, { lit: true, on: true, keep: true }, 'light is a kept lit/on state');
  same([by('sfx', 'sfx')[0].t0, by('sfx', 'sfx')[0].args.src, by('sfx', 'sfx')[0].args.volume], [2.5, 'door-knock', 0.5]);
  const cams = by('camera', 'camera');
  same(cams.map(b => b.args.mode), ['follow', 'shake', 'letterbox', 'closeup']);
  assert.equal(cams[0].target, 'lan'); assert.equal(cams[0].args.zoom, 1.4); assert.equal(cams[0].t1, 8);
  assert.equal(cams[1].args.amount, 6); assert.equal(cams[2].args.amount, 1);
  same(by('minh', 'face')[0].args, { expr: 'happy', k: 0.8 });
  assert.equal(by('lan', 'handshake')[0].target, 'minh', 'a bare actor id is the interaction partner');
  assert.equal(by('lan', 'walk')[0].args.gait, 'limp');
  assert.equal(by('lan', 'run').length, 1);
});

test('acting DSL mistakes are reported with suggestions', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`actor a at 0
actor b at 50
prop crate kind=box at 100
0..1 : fx rian
0..1 : face a hapy
0..1 : a walk -> 10 gait=runn
0..1 : a handshake crate
0..1 : a carry -> 100
0..1 : time noon
2..3 : fx sweat
0..1 : light crate blink
1..2 : a hugg b`);
  const msg = spec.warnings.map(w => w.message).join('\n');
  assert.match(msg, /unknown fx "rian".*did you mean "rain"/);
  assert.match(msg, /unknown expression "hapy".*did you mean "happy"/);
  assert.match(msg, /unknown gait "runn".*did you mean "run"/);
  assert.match(msg, /handshake needs another actor/);
  assert.match(msg, /carry needs a prop/);
  assert.match(msg, /time needs day\|dusk\|night/);
  assert.match(msg, /fx sweat needs "on <actor>"/);
  assert.match(msg, /light needs on or off/);
  assert.match(msg, /unknown verb "hugg".*did you mean "hug"/);
});

test('unquoted state=<name> on item beats and prop lines keeps the name (not a boolean)', () => {
  const { VZ } = loadMotion();
  const spec = VZ.parseMotionDSL(`actor a at 0
prop cup kind=everyday:coffee-cup at 60 state=on
0..1 : a grab everyday:coffee-cup state=on
1..2 : a toss -> 50 item=everyday:coffee-cup state=off
2..3 : state cup itemstate=on`);
  assert.equal(spec.beats[0].args.state, 'on');
  assert.equal(spec.beats[1].args.state, 'off');
  assert.equal(spec.beats[2].args.itemstate, 'on');
  assert.equal(spec.props[0].state0.state, 'on');
});

test('lip-sync: Vietnamese folding, the Rhubarb viseme set and timing across the text', () => {
  const { VZ } = loadMotion();
  const L = VZ.motionLipSync;
  same(L.VISEMES, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X']);
  assert.equal(L.fold('Ph\u1edf \u0111\u1eb7c bi\u1ec7t, \u0110\u01af\u1edcNG \u01a0i!'), 'pho dac biet, duong oi!');
  const map = { m: 'A', b: 'A', p: 'A', f: 'G', v: 'G', l: 'H', a: 'D', '\u1ea1': 'D', e: 'C', '\u00ea': 'C', i: 'B', y: 'B', o: 'E', '\u01a1': 'E', u: 'F', '\u01b0': 'F', w: 'F', t: 'B', s: 'B', '\u0111': 'B', ' ': 'X', '.': 'X' };
  for (const [ch, v] of Object.entries(map)) assert.equal(L.of(ch), v, `${ch} -> ${v}`);
  same(L.track('ma').map(x => x.v), ['A', 'D', 'X']);
  same(L.track('ph\u1edf').map(x => x.v), ['G', 'E', 'X'], '"ph" is the F/V shape');
  same(L.track('aa').map(x => x.v), ['D', 'X'], 'repeats merge into one longer shape');
  const tr = L.track('Ba, m\u1eb9.');
  const comma = tr.find(x => x.v === 'X');
  assert.ok(comma.w > tr.find(x => x.v === 'D').w, 'punctuation is a longer pause than a vowel');
  assert.equal(L.at(tr, 0), 'X'); assert.equal(L.at(tr, 1), 'X');
  assert.equal(L.at(tr, 0.05), 'A'); assert.equal(L.at(tr, 0.999), 'X');
  // in a scene: the mouth moves while the text types, then rests; the bubble reveals the text progressively
  const sc = VZ.compileMotionDSL('dur: 4\nactor a at 0\n0..3 : a say "Ch\u00e0o b\u1ea1n"');
  const seen = new Set();
  for (let T = 0.01; T < 0.7; T += 0.02) seen.add(sc.stateAt(T).actors.a.face.viseme);
  assert.ok(seen.size >= 4, `several mouth shapes while speaking: ${[...seen]}`);
  assert.equal(sc.stateAt(2.5).actors.a.face.viseme, 'X', 'rests after the speaking time');
  const shown = [];
  const pal = VZ.motionRig.readPalette(null);
  for (const T of [0.1, 0.3, 2]) {
    const g = fakeCtx();
    const texts = [];
    const orig = g.fillText;
    sc.draw(new Proxy(g, { get: (t, k) => (k === 'fillText' ? (s, ...r) => { texts.push(String(s)); return orig(s, ...r); } : t[k]) }), S(T, { C: pal }), VZ.motionRig);
    shown.push(texts.find(s => 'Ch\u00e0o b\u1ea1n'.startsWith(s) && s.length) || '');
  }
  assert.ok(shown[0].length < shown[1].length && shown[1].length < shown[2].length, `typewriter grows: ${JSON.stringify(shown)}`);
  assert.equal(shown[2], 'Ch\u00e0o b\u1ea1n');
  same(sc.cues, [{ kind: 'say', start: 0, end: 3, who: 'a', actor: 'a', text: 'Ch\u00e0o b\u1ea1n' }]);
});

test('gaits keep the planted foot still (no sliding) and change the body', () => {
  const { VZ } = loadMotion();
  for (const gait of ['walk', 'run', 'sneak', 'tiptoe', 'tired', 'limp', 'march', 'hop', 'skip']) {
    const sc = VZ.compileMotionDSL(`dur: 6\nactor a at -200\n0..5 : a walk -> 200 gait=${gait} ease=lin`);
    const ys = [];
    for (let T = 0.6; T < 4.4; T += 0.01) { const a = sc.stateAt(T).actors.a; ys.push(a.footF[1], a.footB[1]); }
    const ground = Math.min(...ys);
    let checked = 0, worst = 0;
    for (let T = 0.6; T < 4.4; T += 0.01) {
      const p = sc.stateAt(T).actors.a, q = sc.stateAt(T + 0.01).actors.a;
      for (const f of ['footF', 'footB']) {
        if (p[f][1] > ground + 0.02 || q[f][1] > ground + 0.02) continue;
        worst = Math.max(worst, Math.abs(q[f][0] - p[f][0]));
        checked++;
      }
    }
    assert.ok(checked > 40, `${gait}: planted samples ${checked}`);
    assert.ok(worst < 0.35, `${gait}: a planted foot slid ${worst.toFixed(3)} units in 10 ms`);
    assert.ok(sc.stateAt(2.5).actors.a.walking, gait);
  }
  // run is faster in stride and leans forward; sneak crouches; the verb form equals gait=
  const run = VZ.compileMotionDSL('dur: 4\nactor a at -150\n0..3 : a run -> 150').stateAt(1.5).actors.a;
  const walk = VZ.compileMotionDSL('dur: 4\nactor a at -150\n0..3 : a walk -> 150').stateAt(1.5).actors.a;
  assert.ok(run.head[0] - run.hip[0] > walk.head[0] - walk.hip[0] + 4, 'run leans forward');
  const sneak = VZ.compileMotionDSL('dur: 4\nactor a at -150\n0..3 : a sneak -> 150').stateAt(1.5).actors.a;
  assert.ok(sneak.hip[1] < walk.hip[1] - 4, 'sneak crouches');
  const g = VZ.motionRig.footG;
  same(g(0, 40, 0.5, 8).map(v => +v.toFixed(6)), [20, -0], 'footG: planted at +D*p at the start of the cycle');
});

test('jump arcs to its target and lands on a platform; fall stays down until getup', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 9
actor a at -100
prop box kind=platform at 60 w=70 h=40
0..1.5 : a jump -> box
2..3 : a fall
3..4.5 : a getup
5..6 : a kneel
6..7 : a stand
7..8 : a lie`);
  const air = sc.stateAt(0.75).actors.a;
  assert.ok(air.y > 40, `airborne above the platform top (${air.y.toFixed(1)})`);
  const land = sc.stateAt(1.6).actors.a;
  assert.equal(land.y, 40, 'lands on the platform top');
  assert.ok(Math.abs(land.x - 60) < 40, 'on the platform');
  assert.ok(sc.stateAt(1.27).actors.a.squash > 0.05, 'landing squash (principles)');
  assert.equal(sc.stateAt(3).actors.a.pose, 'lie');
  assert.ok(sc.stateAt(3).actors.a.head[1] < 55, 'lying: head near the floor');
  assert.equal(sc.stateAt(3.6).actors.a.pose, 'lie', 'still down while getting up');
  assert.equal(sc.stateAt(4.6).actors.a.pose, '');
  assert.equal(sc.stateAt(6).actors.a.pose, 'kneel');
  assert.equal(sc.stateAt(7.01).actors.a.pose, '');
  assert.equal(sc.stateAt(8.5).actors.a.pose, 'lie');
  assert.equal(sc.stateAt(8.5).actors.a.face.expr, 'sleepy');
  const off = VZ.compileMotionDSL('dur: 3\nprinciples: off\nactor a at 0\n0..1.5 : a jump -> 80').stateAt(1.27).actors.a;
  assert.equal(off.squash, 0, 'principles off: no squash');
});

test('interactions: both actors align by alignPair, face each other and act symmetrically', () => {
  const { VZ } = loadMotion();
  const R = VZ.motionRig;
  const al = R.alignPair('handshake', -150, 150, 1, 1);
  assert.equal(al.xb - al.xa, R.INTERACT.handshake.gap);
  assert.equal(al.mid, 0); assert.equal(al.dir, 1);
  const al2 = R.alignPair('hug', 80, -40, 1.2, 0.8);
  assert.equal(al2.dir, -1);
  assert.ok(Math.abs(al2.xa - al2.xb - R.INTERACT.hug.gap) < 1e-9, 'gap scales with the mean size');
  same(R.alignPair('handshake', 0, 46), { xa: 0, xb: 46, dir: 1, gap: 46, mid: 23 }, 'already in place: nobody moves');
  const sc = VZ.compileMotionDSL(`dur: 12
actor lan at -150
actor minh at 150
0..3 : lan handshake minh
3..5 : minh high-five lan
5..7 : lan push minh
7..9 : minh pull lan
9..11 : lan hug minh`);
  const s1 = sc.stateAt(2.2);
  assert.ok(Math.abs(s1.actors.minh.x - s1.actors.lan.x - 46) < 0.5, 'handshake gap');
  assert.equal(s1.actors.lan.sx, 1); assert.equal(s1.actors.minh.sx, -1);
  assert.ok(Math.abs(s1.actors.lan.hand[0] - s1.actors.minh.hand[0]) < 3 && Math.abs(s1.actors.lan.hand[1] - s1.actors.minh.hand[1]) < 4, 'hands meet');
  assert.equal(s1.actors.lan.face.expr, 'happy');
  const s2 = sc.stateAt(4);
  assert.ok(s2.actors.lan.hand[1] > s2.actors.lan.head[1], 'high-five: hands above the head');
  const before = sc.stateAt(5).actors.minh.x, after = sc.stateAt(7).actors.minh.x;
  const lanAt = sc.stateAt(7).actors.lan.x;
  assert.ok(Math.abs(after - before - (sc.stateAt(5).actors.minh.x - sc.stateAt(5).actors.lan.x > 0 ? 1 : -1) * 34) < 6 || after - lanAt > 50, `push moves the partner back (${before.toFixed(1)} -> ${after.toFixed(1)})`);
  assert.equal(sc.stateAt(6.6).actors.minh.face.expr, 'surprised');
  const p0 = sc.stateAt(7).actors, p1 = sc.stateAt(9).actors;
  assert.ok(Math.abs(p1.lan.x - p1.minh.x) < Math.abs(p0.lan.x - p0.minh.x), 'pull brings the partner closer');
  const hug = sc.stateAt(10).actors;
  assert.ok(Math.abs(hug.lan.x - hug.minh.x) < 30, 'hug stands close');
  assert.ok(hug.lan.handB[0] > hug.lan.x && hug.minh.handB[0] < hug.minh.x, 'both arms reach around');
});

test('give and take hand an item over in both directions; talk makes the listener face and nod', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 8
actor a at -60
actor b at 60
0..1 : a grab "ticket"
1..2.5 : a give -> b
3..4.5 : a take -> b
5..7 : a talk -> b "Hello there"`);
  assert.equal(sc.stateAt(0.9).actors.a.carry, 'ticket');
  assert.equal(sc.stateAt(2.6).actors.b.carry, 'ticket');
  assert.equal(sc.stateAt(2.6).actors.a.carry, '');
  assert.equal(sc.stateAt(4.6).actors.a.carry, 'ticket', 'take moves the item back');
  assert.equal(sc.stateAt(4.6).actors.b.carry, '');
  const t = sc.stateAt(6);
  assert.equal(t.actors.b.sx, -1, 'the listener faces the speaker');
  assert.notEqual(t.actors.a.face.viseme, undefined);
  const heads = [5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9].map(T => sc.stateAt(T).actors.b.head[0]);
  assert.ok(Math.max(...heads) - Math.min(...heads) > 0.5, 'the listener nods');
  assert.equal(sc.stateAt(6).subtitle, 'Hello there');
});

test('carry with=: two actors lift one prop, walk it to the target and set it down', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 6
actor a at -160
actor b at 160
prop crate kind=box at 0 w=40 h=30
0..5 : a carry crate -> 150 with=b`);
  const mid = sc.stateAt(3);
  assert.ok(mid.props.crate.y > 20, 'lifted');
  assert.ok(mid.props.crate.x > 0 && mid.props.crate.x < 150);
  assert.ok(mid.actors.a.x < mid.props.crate.x && mid.actors.b.x > mid.props.crate.x, 'one carrier on each side');
  assert.equal(mid.actors.a.sx, 1); assert.equal(mid.actors.b.sx, -1);
  const end = sc.stateAt(5.5);
  assert.equal(end.props.crate.x, 150); assert.equal(end.props.crate.y, 0);
});

test('faces: face beats hold, verbs bring expressions, eyes follow the aim, blinks, and face=none / bots opt out', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 8
actor a at 0
actor b at 100 face=none
actor r at -100 bot
0..1 : face a sad
2..3 : a celebrate
4..5 : a shrug
5..6 : a think
6..7 : a point -> 200,40`);
  assert.equal(sc.stateAt(1.5).actors.a.face.expr, 'sad', 'a face holds after its beat');
  assert.equal(sc.stateAt(2.5).actors.a.face.expr, 'laugh', 'celebrate laughs');
  assert.equal(sc.stateAt(3.5).actors.a.face.expr, 'sad', 'back to the held face');
  assert.equal(sc.stateAt(4.5).actors.a.face.expr, 'confused', 'shrug -> confused');
  assert.equal(sc.stateAt(5.5).actors.a.face.expr, 'thinking');
  assert.ok(sc.stateAt(6.5).actors.a.face.look[0] > 0.5, 'eyes look at the aim target');
  assert.equal(sc.stateAt(1).actors.b.face, null);
  assert.equal(sc.stateAt(1).actors.r.face, null);
  const R = VZ.motionRig;
  assert.equal(Object.keys(R.EXPRESSIONS).length, 13);
  for (const name of ['neutral', 'happy', 'sad', 'angry', 'surprised', 'scared', 'thinking', 'tired', 'love', 'laugh', 'cry', 'sleepy']) assert.ok(R.EXPRESSIONS[name], name);
  assert.equal(R.faceParams('cry', 1).tear, 1);
  assert.equal(R.faceParams('love', 1).eye, 'heart');
  let blinked = 0;
  for (let t = 0; t < 12; t += 0.02) if (R.blinkAt(t, 3) > 0.5) blinked++;
  assert.ok(blinked >= 2 && blinked < 60, `blinks now and then (${blinked})`);
  // drawing a face uses ellipses for the eyes; face: none draws the classic solid head
  const pal = R.readPalette(null);
  const g1 = fakeCtx(); sc.draw(g1, S(1, { C: pal }), R);
  assert.ok(g1.calls.ellipse > 4);
  const plain = VZ.compileMotionDSL('face: none\nlook: stick\nactor a at 0');
  const g2 = fakeCtx(); plain.draw(g2, S(1, { C: pal }), R);
  assert.ok(!g2.calls.ellipse || g2.calls.ellipse <= 1, 'no face, only the shadow');
});

test('effects: local fx anchors, emote marks, screen weather, and stateAt lists them', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 6
actor a at 0
prop bowl kind=box at 80
fx rain
1..3 : fx steam on bowl
1..3 : fx sweat on a
2..4 : fx confetti at 0,60 amount=2
4..5 : face a angry`);
  const f = sc.stateAt(2).fx;
  same(f.map(x => x.kind), ['rain', 'steam', 'sweat', 'confetti']);
  assert.equal(f[1].on, 'bowl'); same(f[3].at, [0, 60]);
  assert.equal(f[0].k, 1, 'whole-scene weather does not fade');
  const pal = VZ.motionRig.readPalette(null);
  const g = fakeCtx();
  sc.draw(g, S(2, { C: pal }), VZ.motionRig);
  assert.ok(g.calls.quadraticCurveTo > 0, 'sweat drop drawn');
  const g2 = fakeCtx();
  const grad = { addColorStop() {} };
  g2.createRadialGradient = () => grad;
  sc.drawScreenFx(new Proxy(g2, {}), S(2, { C: pal }), { cw: 600, ch: 240, gy: 200 });
  assert.ok(g2.calls.moveTo > 50, 'rain streaks');
  // noise is seeded and continuous
  const n = VZ.motionRig.noise;
  assert.equal(n(1.23, 4.56), n(1.23, 4.56));
  assert.ok(Math.abs(n(1.23, 4.56) - n(1.2301, 4.56)) < 0.01);
  for (let i = 0; i < 200; i++) { const v = n(i * 0.37, i * 0.11); assert.ok(v >= -1 && v <= 1); }
  // angry face brings the anger-vein mark along
  const g3 = fakeCtx();
  sc.draw(g3, S(4.5, { C: pal }), VZ.motionRig);
  assert.ok(g3.calls.quadraticCurveTo >= 4);
});

test('time of day, set crossfades, camera follow / closeup / shake / letterbox and sound cues', () => {
  const { VZ } = loadMotion();
  const sc = VZ.compileMotionDSL(`dur: 10
time: day
set park
actor a at -100
prop lamp kind=everyday:street-lamp at 0
light lamp on
sfx "bell.mp3" at 1.5
2..4 : time night
5..6 : set beach
0..3 : a walk -> 100
camera follow a zoom=1.5
6..8 : camera closeup a
7..8 : camera shake 8
8..9 : camera letterbox`);
  same(sc.envAt(1).time, { day: 1, dusk: 0, night: 0 });
  const mid = sc.envAt(3).time;
  assert.ok(mid.day > 0.2 && mid.night > 0.2 && Math.abs(mid.day + mid.night - 1) < 1e-9, 'time crossfades');
  same(sc.envAt(4.5).time, { day: 0, dusk: 0, night: 1 });
  same(sc.envAt(4.5).sets, [{ id: 'park', state: 'night', w: 1 }]);
  const x = sc.envAt(5.5).sets;
  same(x.map(e => e.id), ['park', 'beach']);
  assert.ok(Math.abs(x[0].w + x[1].w - 1) < 1e-9, 'sets crossfade');
  same(sc.setIds, ['park', 'beach']);
  assert.equal(sc.stateAt(7).set, 'beach');
  const c1 = sc.camera({ on: true, T: 2 });
  assert.ok(Math.abs(c1.x - sc.stateAt(2).actors.a.x) < 1e-6, 'follow tracks the actor');
  assert.equal(c1.zoom, 1.5);
  const c2 = sc.camera({ on: true, T: 6.9 });
  assert.equal(c2.zoom, 2.4); assert.ok(c2.y > 20, 'closeup raises the view to the head');
  assert.ok(sc.camera({ on: true, T: 7.5 }).shake, 'shake offset');
  assert.equal(sc.camera({ on: true, T: 9.5 }).letterbox, 1);
  assert.equal(sc.camera({ on: true, T: 6 }).letterbox, undefined);
  same(sc.cues.filter(c => c.kind === 'sfx'), [{ kind: 'sfx', at: 1.5, start: 1.5, end: 1.5, src: 'bell.mp3', volume: 1 }]);
  // a lit lamp glows (drawn with radial gradients) at night
  const pal = VZ.motionRig.readPalette(null);
  const g = fakeCtx();
  let grads = 0;
  g.createRadialGradient = () => { grads++; return { addColorStop() {} }; };
  sc.drawLights(new Proxy(g, {}), S(4.5, { C: pal }), 1);
  assert.ok(grads >= 2, 'glow and light pool');
});

test('the vocabulary is exported for editors', () => {
  const { VZ } = loadMotion();
  const v = VZ.motionVocabulary();
  for (const k of ['verbs', 'directives', 'expressions', 'gaits', 'fx', 'interactions', 'camera', 'visemes', 'times']) assert.ok(Array.isArray(v[k]) && v[k].length, k);
  for (const verb of ['run', 'jump', 'fall', 'getup', 'climb', 'handshake', 'hug', 'high-five', 'bow', 'push', 'pull', 'give', 'take', 'carry', 'dance', 'talk']) assert.ok(v.verbs.includes(verb), verb);
  for (const d of ['fx', 'time', 'set', 'light', 'sfx', 'camera', 'face']) assert.ok(v.directives.includes(d), d);
  same(v.gaits, ['walk', 'run', 'sneak', 'tiptoe', 'tired', 'limp', 'march', 'hop', 'skip']);
  assert.ok(v.fx.includes('anger-vein') && v.fx.includes('rain'));
  VZ.registerMotionAction('juggle', { pose: {} });
  assert.ok(VZ.motionVocabulary().verbs.includes('juggle'));
});

test('sitters draw in front of the seat; vehicle riders keep the far leg behind', () => {
  const { VZ } = loadMotion();
  const pal = VZ.motionRig.readPalette(null);
  VZ.registerMotionProp('bench', g => { g.rect(1234, 0, 1, 1); return { top: 30 }; }, { rig: { seat: [0, -30] } });
  VZ.registerMotionProp('cart', g => { g.rect(1234, 0, 1, 1); return { top: 30 }; }, { rig: { seat: [0, -30], grip: [16, -46], feet: [8, -10], wheels: [[0, -6, 6]] } });
  const strokesBefore = (src, op = 'stroke') => {
    const sc = VZ.compileMotionDSL(src);
    const log = [];
    const g = new Proxy({ font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1 }, {
      get(t, k) { if (k === 'measureText') return s => ({ width: String(s).length * 6 }); if (k in t) return t[k]; return (...a) => log.push(k === 'rect' && a[0] === 1234 ? 'PROP' : String(k)); },
      set(t, k, v) { t[k] = v; return true; },
    });
    sc.draw(g, S(3, { C: pal }), VZ.motionRig);
    return log.slice(0, log.indexOf('PROP')).filter(k => k === op).length;
  };
  assert.equal(strokesBefore('dur: 4\nface: none\nlook: stick\nactor a at -80\nprop s kind=bench at 0\n0..2 : a sit -> s'), 0, 'a sitter is drawn whole, after the seat');
  assert.ok(strokesBefore('dur: 4\nface: none\nlook: stick\nactor a at -80\nprop c kind=cart at 0\n0..2 : a mount c') >= 2, 'a rider keeps the far arm and leg behind the vehicle');
  // the flat film look fills instead of stroking: the same split, counted in fills
  assert.equal(strokesBefore('dur: 4\nactor a at -80\nprop s kind=bench at 0\n0..2 : a sit -> s', 'fill'), 0, 'flat: a sitter is drawn whole, after the seat');
  assert.ok(strokesBefore('dur: 4\nactor a at -80\nprop c kind=cart at 0\n0..2 : a mount c', 'fill') >= 2, 'flat: a rider keeps the far arm and leg behind the vehicle');
});

// A tiny DOM stand-in, enough to build <vz-motion> in node and call its element API
function loadMotionDom(dsl, attrs, clock) {
  const mk = tag => {
    const el = {
      tagName: tag.toUpperCase(), children: [], attrs: {}, style: {}, dataset: {}, hidden: false, className: '', disabled: false,
      classList: { toggle() {}, add() {}, remove() {} },
      append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, remove() {},
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, hasAttribute(k) { return k in this.attrs; },
      addEventListener() {}, removeEventListener() {},
      getBoundingClientRect: () => ({ width: 600, height: 240 }),
      querySelector(sel) { const m = /data-a="(\w+)"/.exec(sel); return m ? (this._btn || {})[m[1]] || mk('button') : this._scrub || mk('input'); },
      set innerHTML(h) { this._btn = {}; for (const m of h.matchAll(/data-a="(\w+)"/g)) this._btn[m[1]] = mk('button'); this._scrub = mk('input'); },
      set textContent(v) { this._text = v; },
    };
    if (tag === 'canvas') { el.width = 0; el.height = 0; el.ctx = fakeCtx(); el.getContext = () => el.ctx; }
    return el;
  };
  let Cls = null;
  const code = fs.readFileSync(path.join(KIT, 'tools/illustrate/motion.js'), 'utf8');
  const VZ = { esc: s => String(s), define: (n, c) => { Cls = c; }, toast: () => {}, config: {}, payload: el => ({ text: el._dsl }), fail: () => {}, token: () => '', isDark: () => false };
  const document = { createElement: mk, addEventListener() {}, removeEventListener() {}, documentElement: { dataset: {} }, querySelector: () => null };
  const ctx = { window: { VZ, devicePixelRatio: 1 }, VZ, HTMLElement: class {}, customElements: { get: () => null, define: () => {} }, document, console: { log() {}, error() {}, warn() {} }, performance: { now: () => clock.now } };
  vm.runInNewContext(code, ctx);
  const el = Object.create(Cls.prototype);
  for (const [k, v] of Object.entries(mk('vz-motion'))) if (typeof v !== 'undefined') el[k] = v;
  Object.assign(el.attrs, attrs);
  el._dsl = dsl;
  el.connectedCallback();
  return el;
}

test('element API: renderTo draws any size without touching its canvas; seek live keeps the idle clock running; cues', () => {
  const clock = { now: 1000 };
  const el = loadMotionDom('dur: 4\nactor a at 0\n0..2 : a say "Xin ch\u00e0o"\nsfx "pop" at 1', { t: '1' }, clock);
  const canvas = el.children[0].children.find(c => c.tagName === 'CANVAS');
  const w0 = canvas.width, calls0 = JSON.stringify(canvas.ctx.calls);
  const off = fakeCtx();
  el.renderTo(off, 320, 180, 1.5);
  assert.ok(off.calls.fill > 5, 'the frame is drawn into the given context');
  assert.ok(off.calls.clip >= 1, 'clipped to w x h');
  assert.equal(canvas.width, w0, 'own canvas not resized');
  assert.equal(JSON.stringify(canvas.ctx.calls), calls0, 'own canvas not drawn');
  assert.equal(el.duration, 4);
  el.seek(2, { live: true });
  const i0 = el.idleClock;
  clock.now += 50; // ms -> 0.05 s
  el.seek(2.1, { live: true });
  assert.ok(Math.abs(el.idleClock - i0 - 0.05) < 1e-9, 'live seek advances the idle clock with real time');
  assert.ok(Math.abs(el.currentTime - 2.1) < 1e-9);
  clock.now += 50;
  el.seek(2.2);
  assert.ok(Math.abs(el.idleClock - i0 - 0.05) < 1e-9, 'a plain seek does not');
  same(el.cues.map(c => [c.kind, c.start, c.text || c.src]), [['sfx', 1, 'pop'], ['say', 0, 'Xin ch\u00e0o']].sort((a, b) => a[1] - b[1]));
  assert.equal(el.stateAt(1).actors.a.bubble, 'Xin ch\u00e0o');
});

test('the film look people are verbatim Fluent Emoji paths from the pinned vendor files', () => {
  const code = fs.readFileSync(path.join(KIT, 'tools/illustrate/motion.js'), 'utf8');
  const m = /const FLUENT_PEOPLE = (\{.*\});/.exec(code);
  assert.ok(m, 'FLUENT_PEOPLE data block');
  const data = JSON.parse(m[1]);
  const dir = path.join(KIT, 'vendor/fluent-emoji/1ffb34c752ec/people');
  const svg = n => fs.readFileSync(path.join(dir, `${n}_walking_facing_right_flat_medium.svg`), 'utf8');
  for (const n of ['man', 'woman', 'person']) for (const k of ['face', 'hair']) assert.ok(svg(n).includes(`d="${data[n][k]}"`), `${n} ${k}`);
  for (const [k, d] of Object.entries(data.body)) assert.ok(svg('man').includes(`d="${d}"`), `body ${k}`);
  const manifest = JSON.parse(fs.readFileSync(path.join(KIT, 'vendor/manifest.json'), 'utf8'));
  const lib = manifest.libs.find(l => l.name === 'fluent-emoji');
  assert.equal(lib.license, 'MIT');
  assert.ok(lib.files.every(f => /^[0-9a-f]{64}$/.test(f.sha256)), 'every vendored file is pinned');
});

test('phone holds the carried item at the back of the head and draws it hand-sized in the film look', () => {
  const { VZ } = loadMotion();
  const src = 'dur: 4\nactor a at 0\n0..0.01 : a grab item=everyday:smartphone\n0.01..4 : a phone\n0.5..3.5 : a talk';
  assert.equal(VZ.parseMotionDSL(src).warnings.length, 0, JSON.stringify(VZ.parseMotionDSL(src).warnings));
  const sc = VZ.compileMotionDSL(src);
  const st = sc.stateAt(2).actors.a;
  assert.ok(st.hand[1] > 85, `the hand is up at the head (${st.hand[1]})`);
  assert.ok(st.hand[0] < st.head[0], 'the hand is behind the face (facing right)');
});
