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
  const before = VZ.parseMotionDSL('actor a at 0\n0..1 : a jump');
  assert.equal(before.warnings[0].reason, 'unknown verb "jump"');
  VZ.registerMotionAction('jump', { pose: { hip: [0, -70] } });
  assert.equal(VZ.parseMotionDSL('actor a at 0\n0..1 : a jump').warnings.length, 0);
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
