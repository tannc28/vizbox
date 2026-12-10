// Tests for the built-in object packs: bin/build-packs.py validation, lazy built-in pack loading in VZ.assets,
// var() fallback resolution in toImage, the everyday: alias, and vz-motion asset kinds with state checks.
// Run with: node --test tests/packs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import vm from 'node:vm';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const KIT = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(KIT, rel), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));

// ---------- bin/build-packs.py ----------
const box = (inner, vb = '0 0 64 64') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;
const BODY = '<rect x="8" y="20" width="48" height="40" rx="4" fill="var(--vz-pack-metal, #cbd5e1)"/>';
const good = (over = {}) => ({
  id: 'rice-cooker', label: 'Rice cooker', category: 'kitchen', tags: ['rice', 'cooker'], scale: 0.45, anchor: 'bottom',
  svg: box(BODY), states: { on: box(BODY.replace('metal, #cbd5e1', 'red, #f87171')) }, ...over,
});

function buildPacks(items, args = [], extraFiles = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vz-packs-'));
  fs.mkdirSync(path.join(dir, 'everyday'));
  fs.writeFileSync(path.join(dir, 'everyday', 'a.json'), JSON.stringify({ group: 'test', items }));
  for (const [name, text] of Object.entries(extraFiles)) fs.writeFileSync(path.join(dir, 'everyday', name), text);
  const run = a => spawnSync('python3', [path.join(KIT, 'bin/build-packs.py'), ...a], { env: { ...process.env, VZ_PACKS_DIR: dir }, encoding: 'utf8' });
  return { dir, run, res: run(args) };
}

test('build-packs: a valid item builds, sorted by category then id, and --check passes', () => {
  const { dir, run, res } = buildPacks([good(), good({ id: 'kettle', label: 'Kettle', states: undefined }), good({ id: 'bus', label: 'Bus', category: 'transport' })]);
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /everyday: 3 items, 2 states, 2 categories, [\d.]+ KB/);
  const pack = JSON.parse(fs.readFileSync(path.join(dir, 'everyday.json'), 'utf8'));
  assert.equal(pack.name, 'everyday');
  assert.equal(pack.license, 'Apache-2.0');
  assert.equal(pack.source, 'https://github.com/tannc28/vizbox');
  assert.deepEqual(pack.items.map(i => i.id), ['kettle', 'rice-cooker', 'bus']);
  assert.match(fs.readFileSync(path.join(dir, 'everyday.js'), 'utf8'), /window\.VZ_PACKS = window\.VZ_PACKS \|\| \{\}\)\["everyday"\] = \{/);
  assert.equal(run(['--check']).status, 0);
  fs.appendFileSync(path.join(dir, 'everyday.json'), ' ');
  const stale = run(['--check']);
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /everyday\.json is out of date/);
});

for (const [name, item, pattern] of [
  ['a <text> element', good({ svg: box(`${BODY}<text x="4" y="10">Hi</text>`) }), /element <text> is not allowed/],
  ['an ink outline', good({ svg: box(BODY.replace('/>', ' stroke="var(--vz-ink)"/>')) }), /stroke="var\(--vz-ink\)" is not a pack color/],
  ['a named colour', good({ svg: box(BODY.replace('var(--vz-pack-metal, #cbd5e1)', 'red')) }), /fill="red" is not a pack color/],
  ['a palette var with the wrong fallback', good({ svg: box(BODY.replace('#cbd5e1', '#cccccc')) }), /is not a pack color/],
  ['a bad viewBox', good({ svg: box(BODY, '0 0 24 24') }), /viewBox must be "0 0 64 64"/],
  ['a scale out of range', good({ scale: 0.05 }), /scale 0\.05 must be a number in 0\.1\.\.2\.5/],
  ['an external reference', good({ svg: box('<path d="M0 0" fill="url(https://x.test/a.svg#g)"/>') }), /external reference|not a pack color/],
  ['a bad state svg', good({ states: { on: box('<image/>') } }), /state on: element <image> is not allowed/],
]) {
  test(`build-packs: ${name} fails with a per-item error and nothing is written`, () => {
    const { dir, res } = buildPacks([item]);
    assert.equal(res.status, 1);
    assert.match(res.stdout, /FAIL .*a\.json item #1 "rice-cooker"/);
    assert.match(res.stdout, pattern);
    assert.equal(fs.existsSync(path.join(dir, 'everyday.json')), false);
  });
}

const RIG = { seat: [23, 31], passenger: [14, 31], grip: [44, 23], feet: [36, 48], pedal: true, occlude: 36, wheels: [[14, 54, 8], [50, 54, 8]] };
test('build-packs: a valid rig builds and is kept in the built item', () => {
  const { dir, res, run } = buildPacks([good({ id: 'bike', rig: RIG }), good({ id: 'stool', rig: { seat: [32, 30] } })]);
  assert.equal(res.status, 0, res.stdout + res.stderr);
  const pack = JSON.parse(fs.readFileSync(path.join(dir, 'everyday.json'), 'utf8'));
  assert.deepEqual(pack.items.find(i => i.id === 'bike').rig, RIG);
  assert.deepEqual(pack.items.find(i => i.id === 'stool').rig, { seat: [32, 30] });
  assert.equal(run(['--check']).status, 0);
});

for (const [name, rig, pattern] of [
  ['an unknown rig key', { seat: [1, 2], saddle: [3, 4] }, /unknown rig key\(s\) saddle/],
  ['a rig point out of 0..64', { seat: [70, 31] }, /rig seat must be \[x, y\] with numbers in 0\.\.64/],
  ['a rig point that is not a pair', { seat: [10] }, /rig seat must be \[x, y\]/],
  ['a grip without a seat', { grip: [44, 23] }, /needs a seat \[x, y\]/],
  ['pedal without feet', { seat: [24, 30], pedal: true }, /rig pedal needs feet/],
  ['a bad occlude', { seat: [24, 30], occlude: 'yes' }, /rig occlude must be true or a cut height/],
  ['bad wheels', { seat: [24, 30], wheels: [[10, 50]] }, /rig wheels must be a list of 1\.\.4 \[x, y, r\]/],
  ['an empty rig', {}, /rig must be a non-empty object/],
]) {
  test(`build-packs: ${name} is a per-item error`, () => {
    const { dir, res } = buildPacks([good({ rig })]);
    assert.equal(res.status, 1, res.stdout);
    assert.match(res.stdout, /FAIL .*a\.json item #1 "rice-cooker"/);
    assert.match(res.stdout, pattern);
    assert.equal(fs.existsSync(path.join(dir, 'everyday.json')), false);
  });
}

test('the built-in everyday pack rigs every vehicle and seat it should', () => {
  const pack = JSON.parse(read('assets/packs/everyday.json'));
  const rig = id => (pack.items.find(i => i.id === id) || {}).rig;
  for (const id of ['motorbike', 'delivery-motorbike', 'electric-scooter', 'bicycle', 'cyclo', 'car', 'taxi', 'bus']) {
    assert.ok(rig(id) && rig(id).seat && rig(id).grip && rig(id).feet, `${id} has seat, grip and feet`);
  }
  assert.ok(rig('bicycle').pedal && rig('cyclo').pedal, 'pedal vehicles');
  assert.ok(rig('cyclo').passenger && rig('motorbike').passenger, 'second seats');
  for (const id of ['car', 'taxi', 'bus']) assert.ok(rig(id).occlude, `${id} hides its driver below the window`);
  for (const id of ['plastic-stool', 'chair', 'office-chair', 'sofa', 'bed', 'hammock']) assert.ok(rig(id) && rig(id).seat, `${id} has a seat`);
});

test('build-packs: duplicate ids across fragments and half-written fragments are errors; --keep-going writes the rest', () => {
  const { dir, res, run } = buildPacks([good()], [], {
    'b.json': JSON.stringify({ group: 'b', items: [good({ label: 'Again' })] }),
    'c.json': '{"group": "c", "items": [',
  });
  assert.equal(res.status, 1);
  assert.match(res.stdout, /duplicate id "rice-cooker"/);
  assert.match(res.stdout, /c\.json: not valid JSON/);
  const kept = run(['--keep-going']);
  assert.equal(kept.status, 1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'everyday.json'), 'utf8')).items.length, 1);
});

// ---------- VZ.assets: built-in packs, alias, var() resolution ----------
class FakeImage {
  constructor() { FakeImage.last = this; }
  set src(v) { this._src = v; queueMicrotask(() => this.onload?.()); }
  get src() { return this._src; }
}

const PACK = {
  name: 'everyday', license: 'Apache-2.0', source: 'https://github.com/tannc28/vizbox',
  items: [
    { id: 'tv', label: 'Television', category: 'home', tags: ['tv', 'screen'], scale: 0.7, anchor: 'bottom', svg: box(BODY), states: { on: box(BODY.replace('metal, #cbd5e1', 'blue, #60a5fa')) } },
    { id: 'kettle', label: 'Kettle', category: 'kitchen', tags: ['kettle'], scale: 0.4, anchor: 'bottom', svg: box(BODY) },
  ],
};

function bootAssets({ tokens = {}, base = 'https://cdn.example.com/npm/vizbox@9.9.9', pack = PACK, sets = null } = {}) {
  const fetched = [];
  const fetch = async url => {
    fetched.push(url);
    if (sets && url.endsWith('/assets/packs/sets.json')) return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(sets)) };
    if (pack && url.endsWith('/assets/packs/everyday.json')) return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(pack)) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const VZ = { icons: {}, stamps: new Map(), base, config: {}, token: name => tokens[name] || '' };
  const win = { VZ };
  const ctx = {
    window: win, VZ, document: { documentElement: { dataset: {} } }, console, Image: FakeImage,
    setTimeout, clearTimeout, queueMicrotask, encodeURIComponent, URL, fetch,
  };
  vm.createContext(ctx);
  vm.runInContext(read('tools/illustrate/assets.js'), ctx);
  return { VZ, assets: VZ.assets, fetched };
}

test('pack:everyday/<id> loads the built-in pack lazily from the kit base URL, once', async () => {
  const { assets, fetched } = bootAssets();
  assert.equal(fetched.length, 0, 'nothing is fetched before first use');
  const a = await assets.resolve('pack:everyday/tv');
  assert.equal(a.kind, 'svg');
  assert.equal(a.label, 'Television');
  assert.equal(a.license, 'Apache-2.0');
  assert.equal(a.anchor, 'bottom');
  assert.equal(a.scale, 0.7);
  assert.deepEqual(plain(a.tags), ['tv', 'screen']);
  assert.deepEqual(Object.keys(a.states), ['on']);
  await assets.resolve('pack:everyday/kettle');
  assert.deepEqual(fetched, ['https://cdn.example.com/npm/vizbox@9.9.9/assets/packs/everyday.json']);
  assert.equal(await assets.resolve('pack:everyday/no-such-thing'), null);
});

test('list("pack:") includes built-in packs with tags, scale, anchor and state names', async () => {
  const { assets } = bootAssets();
  const rows = plain(await assets.list('pack:'));
  const tv = rows.find(r => r.ref === 'pack:everyday/tv');
  assert.ok(tv, 'built-in item listed without loadPack');
  assert.deepEqual(tv.tags, ['tv', 'screen']);
  assert.equal(tv.scale, 0.7);
  assert.equal(tv.anchor, 'bottom');
  assert.deepEqual(tv.states, ['on']);
  assert.equal(tv.license, 'Apache-2.0');
  assert.equal(plain(await assets.list('pack:everyday')).length, 2);
});

test('rigs pass through VZ.assets resolve and list, cleaned of unknown keys and bad points', async () => {
  const stool = { id: 'stool', label: 'Stool', category: 'home', tags: ['stool'], scale: 0.4, anchor: 'bottom', svg: box(BODY), rig: { seat: [32, 30], bogus: [1, 1], grip: [99, 1] } };
  const { assets } = bootAssets({ pack: { ...PACK, items: [...PACK.items, stool] } });
  const a = await assets.resolve('pack:everyday/stool');
  assert.deepEqual(plain(a.rig), { seat: [32, 30] });
  const row = plain(await assets.list('pack:everyday')).find(r => r.ref === 'pack:everyday/stool');
  assert.deepEqual(row.rig, { seat: [32, 30] });
  assert.equal((await assets.resolve('pack:everyday/tv')).rig, undefined);
});

test('everyday:<id> is an alias of pack:everyday/<id>', async () => {
  const { assets } = bootAssets();
  assert.equal(assets.parse('everyday:tv').prefix, 'everyday');
  assert.equal(assets.canonical('everyday:tv'), 'pack:everyday/tv');
  assert.equal(assets.canonical('lucide:printer'), 'lucide:printer');
  const a = await assets.resolve('everyday:tv');
  const b = await assets.resolve('pack:everyday/tv');
  assert.equal(a.svg, b.svg);
  assert.deepEqual(Object.keys(a.states), ['on']);
  assert.equal(a.scale, 0.7);
});

test('a missing built-in pack resolves null and is retried later', async () => {
  const { assets, fetched } = bootAssets({ pack: null });
  assert.equal(await assets.resolve('pack:everyday/tv'), null);
  assert.equal(await assets.resolve('pack:everyday/tv'), null);
  assert.ok(fetched.length >= 2, 'a failed load is not cached forever');
});

const decode = img => decodeURIComponent(img.src.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));

test('toImage resolves var(--name, fallback): the token when defined, else the fallback, nested and recursive', async () => {
  const svg = box('<rect fill="var(--vz-pack-red, #f87171)"/><rect fill="var(--vz-pack-blue, #60a5fa)"/>'
    + '<rect fill="var(--nope, var(--also-nope, var(--vz-pack-green, #4ade80)))"/><rect fill="var(--alias, #000000)"/>'
    + '<rect stroke="var(--vz-ink)"/><rect fill="var(--missing)"/>');
  const { assets } = bootAssets({ tokens: { '--vz-pack-red': '#aa0000', '--vz-ink': '#101010', '--alias': 'var(--vz-pack-red, #ffffff)' } });
  const img = await assets.toImage(`svg:${svg}`, { color: '#123456' });
  const out = decode(img);
  assert.match(out, /fill="#aa0000"/, 'defined token wins over the fallback');
  assert.match(out, /fill="#60a5fa"/, 'undefined token uses the fallback');
  assert.match(out, /fill="#4ade80"/, 'nested fallbacks resolve');
  assert.equal((out.match(/#aa0000/g) || []).length, 2, 'a token whose value is itself var() is resolved recursively');
  assert.match(out, /stroke="#101010"/);
  assert.match(out, /fill="#123456"/, 'no token and no fallback uses the color option');
  assert.doesNotMatch(out, /var\(/);
});

test('toImage with a state draws that state svg of a pack item', async () => {
  const { assets } = bootAssets();
  const on = decode(await assets.toImage('pack:everyday/tv', { state: 'on' }));
  const off = decode(await assets.toImage('pack:everyday/tv'));
  assert.match(on, /#60a5fa/);
  assert.match(off, /#cbd5e1/);
});

// ---------- sets: wide layered background scenes ----------
const sbox = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">${inner}</svg>`;
const SKY = '<rect width="640" height="300" fill="var(--vz-set-sky-day, #cfe6f3)"/>';
const layerSet = (tag, fill = 'var(--vz-pack-cream, #fef3c7)') => ({
  far: sbox(`${SKY}<path id="far-${tag}" fill="var(--vz-set-haze-day, #b5d0e2)" d="M0 200h640v100h-640z"/>`),
  mid: sbox(`<path id="mid-${tag}" fill="${fill}" d="M40 160h60v140h-60z"/>`),
  near: sbox(`<g fill="var(--vz-set-leaf, #8fc9a0)"><circle id="near-${tag}" cx="20" cy="280" r="20"/></g>`),
});
const goodSet = (over = {}) => ({
  id: 'toy-street', label: 'Toy street', category: 'street', tags: ['toy', 'street'], kind: 'set', ground: 300,
  layers: layerSet('day'), states: { dusk: layerSet('dusk'), night: layerSet('night', 'var(--vz-set-night-1, #7e8db3)') }, ...over,
});

function buildSets(items, args = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vz-sets-'));
  fs.mkdirSync(path.join(dir, 'everyday'));
  fs.mkdirSync(path.join(dir, 'sets'));
  fs.writeFileSync(path.join(dir, 'sets', 'a.json'), JSON.stringify({ group: 'test', items }));
  const run = a => spawnSync('python3', [path.join(KIT, 'bin/build-packs.py'), ...a], { env: { ...process.env, VZ_PACKS_DIR: dir }, encoding: 'utf8' });
  return { dir, run, res: run(['sets', ...args]) };
}

test('build-packs: a valid set builds, reports its size, and --check passes', () => {
  const { dir, run, res } = buildSets([goodSet()]);
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /toy-street\s+[\d.]+ KB/);
  assert.match(res.stdout, /sets: 1 items, 2 states/);
  const pack = JSON.parse(fs.readFileSync(path.join(dir, 'sets.json'), 'utf8'));
  assert.equal(pack.name, 'sets');
  assert.deepEqual(Object.keys(pack.items[0].layers), ['far', 'mid', 'near']);
  assert.deepEqual(Object.keys(pack.items[0].states), ['dusk', 'night']);
  assert.equal(run(['sets', '--check']).status, 0);
});

for (const [name, item, pattern] of [
  ['a wrong viewBox', goodSet({ layers: { ...layerSet('x'), mid: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="none" d="M0 0"/></svg>` } }), /layers mid: root viewBox must be "0 0 640 360"/],
  ['a state that misses a layer', goodSet({ states: { dusk: layerSet('d'), night: { far: layerSet('n').far, mid: layerSet('n').mid } } }), /state night is missing layer\(s\) near/],
  ['a missing night state', goodSet({ states: { dusk: layerSet('d') } }), /states must include "night"/],
  ['a missing layer', goodSet({ layers: { far: layerSet('x').far, mid: layerSet('x').mid } }), /layers is missing layer\(s\) near/],
  ['a ground line outside the range', goodSet({ ground: 120 }), /ground 120 must be a number in 260\.\.330/],
  ['an ink outline colour', goodSet({ layers: layerSet('x', 'var(--vz-ink)') }), /is not a pack color/],
  ['a set colour with the wrong fallback', goodSet({ layers: layerSet('x', 'var(--vz-set-sky-day, #000000)') }), /is not a pack color/],
  ['an opacity out of range', goodSet({ layers: { ...layerSet('x'), near: sbox('<path fill="none" opacity="2" d="M0 0"/>') } }), /opacity="2" must be a number in 0\.\.1/],
  ['a text element', goodSet({ layers: { ...layerSet('x'), near: sbox('<text>Hi</text>') } }), /element <text> is not allowed/],
]) {
  test(`build-packs: a set with ${name} fails and nothing is written`, () => {
    const { dir, res } = buildSets([item]);
    assert.equal(res.status, 1, res.stdout);
    assert.match(res.stdout, pattern);
    assert.equal(fs.existsSync(path.join(dir, 'sets.json')), false);
  });
}

test('build-packs: the set size budget is a hard limit', () => {
  const fat = sbox(`<path fill="var(--vz-pack-cream, #fef3c7)" d="${'M0 0h1v1h-1z'.repeat(7000)}"/>`);
  const { res } = buildSets([goodSet({ layers: { ...layerSet('x'), mid: fat } })]);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /KB is over the 64 KB set budget/);
});

const SETS_PACK = { name: 'sets', license: 'Apache-2.0', source: 'https://github.com/tannc28/vizbox', items: [goodSet()] };

test('set:<id> is an alias of pack:sets/<id>, with layers, states and the ground line', async () => {
  const { assets, fetched } = bootAssets({ sets: SETS_PACK });
  assert.equal(assets.parse('set:toy-street').prefix, 'set');
  assert.equal(assets.canonical('set:toy-street'), 'pack:sets/toy-street');
  assert.deepEqual(plain(assets.builtinPacks()), ['everyday', 'sets']);
  const a = await assets.resolve('set:toy-street');
  const b = await assets.resolve('pack:sets/toy-street');
  assert.equal(a.svg, b.svg);
  assert.equal(a.kind, 'svg');
  assert.equal(a.ground, 300);
  assert.deepEqual(plain(Object.keys(a.set.layers)), ['far', 'mid', 'near']);
  assert.deepEqual(plain(Object.keys(a.set.states)), ['dusk', 'night']);
  assert.deepEqual(plain(Object.keys(a.states)), ['dusk', 'night']);
  assert.match(a.svg, /far-day/);
  assert.match(a.svg, /mid-day/);
  assert.match(a.svg, /near-day/, 'the plain svg is the three layers stacked');
  assert.match(a.states.night, /near-night/);
  assert.deepEqual(plain(fetched), ['https://cdn.example.com/npm/vizbox@9.9.9/assets/packs/sets.json']);
  const rows = await assets.list('pack:sets');
  assert.equal(rows[0].kind, 'set');
  assert.equal(rows[0].ground, 300);
  assert.deepEqual(plain(rows[0].states), ['dusk', 'night']);
  assert.equal(await assets.resolve('set:no-such-set'), null);
});

test('toImage renders one layer of a set in a state, and setLayers returns all three with the ground line', async () => {
  const { assets } = bootAssets({ sets: SETS_PACK });
  const mid = decode(await assets.toImage('set:toy-street', { layer: 'mid', size: 320 }));
  assert.match(mid, /mid-day/);
  assert.doesNotMatch(mid, /far-day|near-day/);
  assert.match(mid, /width="320" height="180"/, 'a set is 16:9');
  const nightFar = decode(await assets.toImage('set:toy-street', { layer: 'far', state: 'night' }));
  assert.match(nightFar, /far-night/);
  assert.match(nightFar, /width="640"/, 'a set defaults to 640 wide');
  assert.doesNotMatch(nightFar, /var\(/);
  const all = decode(await assets.toImage('set:toy-street', { state: 'dusk' }));
  assert.match(all, /far-dusk/);
  assert.match(all, /near-dusk/);
  const L = await assets.setLayers('set:toy-street', 'night');
  assert.equal(L.ground, 300);
  assert.match(decode(L.far), /far-night/);
  assert.match(decode(L.mid), /mid-night/);
  assert.match(decode(L.near), /near-night/);
  const day = await assets.setLayers('pack:sets/toy-street');
  assert.match(decode(day.mid), /mid-day/);
  assert.equal(await assets.setLayers('pack:everyday/tv'), null, 'not a set');
});

test('the built-in sets pack: every set has three layers in day, dusk and night, sized for 640x360', () => {
  const pack = JSON.parse(read('assets/packs/sets.json'));
  assert.ok(pack.items.length >= 16, `${pack.items.length} sets`);
  for (const it of pack.items) {
    assert.equal(it.kind, 'set');
    assert.equal(it.ground, 300);
    for (const grp of [it.layers, it.states.dusk, it.states.night]) {
      for (const k of ['far', 'mid', 'near']) assert.match(grp[k], /viewBox="0 0 640 360"/, `${it.id} ${k}`);
    }
  }
  assert.ok(pack.items.some(i => i.id === 'hanoi-old-quarter-street'));
});

// ---------- vz-motion asset kinds ----------
function loadMotion(assetsApi) {
  const VZ = { esc: s => String(s), define: () => {}, toast: () => {}, config: {}, assets: assetsApi };
  const ctx = {
    window: { VZ }, VZ, HTMLElement: class {}, customElements: { get: () => null, define: () => {} },
    document: { addEventListener: () => {}, querySelector: () => null }, console: { log() {}, error() {}, warn() {} },
  };
  vm.runInNewContext(read('tools/illustrate/motion.js'), ctx);
  return VZ;
}
const MOTO_RIG = { seat: [26, 31], grip: [44, 23], feet: [36, 48], passenger: [16, 31] };
const fakeAssets = {
  resolve: async ref => ({
    'pack:everyday/motorbike': { kind: 'svg', svg: box(BODY), scale: 1.1, anchor: 'bottom', rig: MOTO_RIG, states: { moving: box(BODY) } },
    'pack:everyday/stool': { kind: 'svg', svg: box(BODY), scale: 0.4, anchor: 'bottom', rig: { seat: [32, 30] } },
    'pack:everyday/smartphone': { kind: 'svg', svg: box(BODY), scale: 0.3, anchor: 'bottom', states: { ringing: box(BODY), off: box(BODY) } },
    'pack:everyday/tv': { kind: 'svg', svg: box(BODY), scale: 0.7, anchor: 'bottom', states: { on: box(BODY) } },
    'lucide:printer': { kind: 'svg', svg: box(BODY, '0 0 24 24'), anchor: 'center' },
  }[ref] || null),
  list: async () => [{ ref: 'pack:everyday/smartphone' }, { ref: 'pack:everyday/tv' }],
};

test('motion: kind=<asset ref> parses to an asset prop (everyday: alias, size=), with no unknown-kind warning', () => {
  const VZ = loadMotion(fakeAssets);
  const spec = VZ.parseMotionDSL(`
    actor me at -100
    prop tv kind=everyday:tv at 0 on
    prop phone kind=pack:everyday/smartphone at 60 size=30
    prop prn kind=lucide:printer at 120 w=40 h=36
    0..2 : state tv on "news"
  `);
  assert.deepEqual(plain(spec.warnings), []);
  const [tv, phone, prn] = spec.props;
  assert.equal(tv.kind, 'pack:everyday/tv');
  assert.equal(tv.asset, 'pack:everyday/tv');
  assert.equal(tv.state0.on, true);
  assert.equal(phone.size, 30);
  assert.equal(phone.attrs.size, undefined);
  assert.equal(prn.asset, 'lucide:printer');
  assert.equal(prn.w, 40);
  const def = VZ.compileMotionDSL(spec);
  assert.equal(def.stateAt(1).props.tv.state.on, true);
});

test('motion: unknown state names and missing assets become warnings that list the available states', async () => {
  const VZ = loadMotion(fakeAssets);
  const src = `
    prop phone kind=pack:everyday/smartphone at 0 ringin
    prop tv kind=everyday:tv at 80
    prop cup kind=pack:everyday/smartphon at 160
    1..2 : state tv open
    1..2 : state phone ringing busy
  `;
  const warnings = plain(await VZ.checkMotionAssets(src));
  const msgs = warnings.map(w => w.message);
  assert.equal(warnings.length, 3, msgs.join('\n'));
  assert.match(msgs[0], /line 2: .*unknown state "ringin" for pack:everyday\/smartphone \(available states: ringing, off\) \(did you mean "ringing"\?\)/);
  assert.match(msgs[1], /line 4: .*asset "pack:everyday\/smartphon" not found.*did you mean "pack:everyday\/smartphone"/);
  assert.match(msgs[2], /line 5: .*unknown state "open" for pack:everyday\/tv \(available states: on\)/);
});

test('motion: asset props draw headlessly through a timeline (placeholder first, image once loaded)', async () => {
  const drawn = [];
  const api = {
    ...fakeAssets,
    toImage: async (ref, o) => { drawn.push(`${ref}|${o.state || ''}`); return { width: 64, height: 64, naturalWidth: 64, complete: true }; },
  };
  const VZ = loadMotion(api);
  const def = VZ.compileMotionDSL(`
    dur: 3
    actor me at -100
    prop phone kind=pack:everyday/smartphone at 0
    0.5..2 : state phone ringing
  `);
  await VZ.checkMotionAssets(def.spec || `prop phone kind=pack:everyday/smartphone at 0`);
  const calls = {};
  const g = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 6 }) : (...a) => { calls[k] = (calls[k] || 0) + 1; }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const S = T => ({ t: 1, on: true, u: T / 3, T, w: 1, since: 99, wave: 0, wt: -1, C: VZ.motionRig.C || null });
  for (const T of [0, 1, 2.5]) assert.doesNotThrow(() => def.draw(g, S(T)));
  await new Promise(r => setTimeout(r, 5));
  for (const T of [0, 1, 2.5]) def.draw(g, S(T));
  assert.ok(drawn.includes('pack:everyday/smartphone|ringing'), drawn.join(','));
  assert.ok(drawn.includes('pack:everyday/smartphone|'), drawn.join(','));
  assert.ok(calls.drawImage > 0);
});

test('motion: riding an asset maps its 64x64 rig onto the drawn item; a missing rig is a warning', async () => {
  const VZ = loadMotion(fakeAssets);
  const src = `
    dur: 6
    actor lan at -160
    actor chi at 200
    prop bike kind=everyday:motorbike at -60
    prop phone kind=pack:everyday/smartphone at 120
    prop stool kind=everyday:stool at 160
    0..1 : lan mount bike
    1..3 : drive bike -> 80
    0..1 : chi mount phone
    4..5 : chi dismount
    4..5 : lan sit -> stool
  `;
  const warnings = plain(await VZ.checkMotionAssets(src)).map(w => w.message);
  assert.ok(warnings.some(m => /line 10: .*pack:everyday\/smartphone has no "rig" \(seat, grip, feet\): chi sits on its top centre/.test(m)), warnings.join('\n'));
  assert.ok(!warnings.some(m => /motorbike/.test(m)), 'a rigged item gives no warning');
  const def = VZ.compileMotionDSL(src);
  const side = 1.1 * (116 + 7.8) * 0.88 * 64 / 56; // the drawn box of a scale 1.1 item
  for (const T of [1, 1.5, 2, 2.5, 3]) {
    const st = def.stateAt(T), v = st.props.bike, hip = st.actors.lan.hip;
    const want = [v.x + (MOTO_RIG.seat[0] / 64 - 0.5) * side, side * (60 - MOTO_RIG.seat[1]) / 64];
    assert.ok(Math.hypot(hip[0] - want[0], hip[1] - want[1]) < 1e-6, `hip on the motorbike seat at ${T}: ${hip} vs ${want}`);
    assert.equal(st.actors.lan.mounted, 'bike');
  }
  assert.equal(def.stateAt(2).props.bike.state.moving, true);
  assert.equal(def.stateAt(1).actors.chi.mounted, 'phone', 'no rig: still sits, on the top centre');
});
