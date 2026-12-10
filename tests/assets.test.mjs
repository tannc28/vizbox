// Unit tests for the VZ.assets registry (run with: node --test tests/assets.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');
// Objects built inside vm contexts have a foreign prototype; compare plain copies.
const plain = x => JSON.parse(JSON.stringify(x));
const read = rel => fs.readFileSync(path.join(KIT, rel), 'utf8');

// Minimal fake SVG DOM: just enough for stamps.js (createElementNS, setAttribute, append, textContent, innerHTML).
function fakeDocument(extra = {}) {
  const escAttr = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const mk = tag => {
    const n = {
      tagName: tag, attrs: {}, kids: [], text: '', raw: '',
      setAttribute(k, v) { this.attrs[k] = String(v); },
      append(...c) { this.kids.push(...c); },
      set textContent(v) { this.text = String(v); },
      set innerHTML(v) { this.raw = String(v); },
      get outerHTML() {
        const at = Object.entries(this.attrs).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
        return `<${tag}${at}>${this.text}${this.raw}${this.kids.map(k => k.outerHTML).join('')}</${tag}>`;
      },
    };
    return n;
  };
  return { createElementNS: (ns, tag) => mk(tag), createElement: mk, documentElement: { dataset: {} }, ...extra };
}

class FakeImage {
  constructor() { FakeImage.created.push(this); }
  set src(v) {
    this._src = v;
    queueMicrotask(() => (FakeImage.failFor(v) ? this.onerror?.(new Error('boom')) : this.onload?.()));
  }
  get src() { return this._src; }
}
FakeImage.created = [];
FakeImage.failFor = () => false;

function boot(opts = {}) {
  FakeImage.created = [];
  FakeImage.failFor = opts.failFor || (() => false);
  const VZ = {
    icons: {},
    stamps: new Map(),
    token: name => ({ '--vz-ink': '#111111', '--vz-accent': '#2563eb' }[name] || ''),
    config: {},
    ...(opts.VZ || {}),
  };
  const win = { VZ, ...(opts.window || {}) };
  const ctx = {
    window: win, VZ, document: opts.document || fakeDocument(), console, Image: FakeImage,
    setTimeout, clearTimeout, queueMicrotask, encodeURIComponent, URL, fetch: opts.fetch,
  };
  vm.createContext(ctx);
  if (opts.stamps) vm.runInContext(read('tools/illustrate/stamps.js'), ctx);
  vm.runInContext(read('tools/illustrate/assets.js'), ctx);
  return { VZ, win, ctx, assets: VZ.assets };
}

// ---------- 1. ref parsing ----------
test('parse covers every reference form', () => {
  const { assets } = boot();
  const p = assets.parse;
  assert.deepEqual(plain(p('lucide:Printer')), { ref: 'lucide:Printer', form: 'lucide', prefix: 'lucide', id: 'printer' });
  const bare = p('printer');
  assert.equal(bare.form, 'lucide');
  assert.equal(bare.id, 'printer');
  assert.equal(bare.bare, true);
  assert.equal(p('stamp:qr').form, 'stamp');
  assert.equal(p('stamp:qr').id, 'qr');
  const ill = p('illust:doodle:coffee');
  assert.equal(ill.form, 'illust');
  assert.equal(ill.pack, 'doodle');
  assert.equal(ill.name, 'coffee');
  assert.equal(ill.id, 'doodle:coffee');
  const pk = p('pack:office-props/printer');
  assert.equal(pk.form, 'pack');
  assert.equal(pk.pack, 'office-props');
  assert.equal(pk.name, 'printer');
  assert.equal(p('emoji:🚀').form, 'emoji');
  assert.equal(p('emoji:🚀').id, '🚀');
  assert.equal(p('🚀').form, 'emoji');
  assert.equal(p('svg:<circle r="4"/>').form, 'svg');
  assert.equal(p('svg:<circle r="4"/>').id, '<circle r="4"/>');
  assert.equal(p('https://example.com/a.png').form, 'url');
  assert.equal(p('http://example.com/a.svg').form, 'url');
  assert.equal(p('data:image/png;base64,AAAA').form, 'url');
  assert.deepEqual(plain(p('#my-svg')), { ref: '#my-svg', form: 'dom', prefix: 'dom', id: 'my-svg' });
});

test('parse rejects malformed or unknown refs and honours registered prefixes', () => {
  const { assets } = boot();
  const p = assets.parse;
  for (const bad of ['', '   ', null, undefined, 'nope:thing', 'lucide:', 'pack:onlyname', '#', 'data:text/html,<b>', 'javascript:alert(1)', 'a b c']) {
    assert.equal(p(bad), null, `expected null for ${JSON.stringify(bad)}`);
  }
  assets.register('acme', async () => null, { label: 'Acme' });
  const c = p('acme:logo');
  assert.equal(c.form, 'custom');
  assert.equal(c.prefix, 'acme');
  assert.equal(c.id, 'logo');
  assert.throws(() => assets.register('http', async () => null), /reserved/);
  assert.throws(() => assets.register('x', 'not-a-function'), /resolver/);
});

// ---------- 2. sanitizer + pack validation ----------
test('sanitize strips script, foreignObject, on* handlers and javascript: hrefs', () => {
  const { assets } = boot();
  const dirty = '<svg viewBox="0 0 8 8" onload="x()"><script>alert(1)</script><foreignObject><div>hi</div></foreignObject>'
    + '<a href="javascript:alert(1)"><circle onclick=\'x()\' r="3"/></a><use xlink:href="jav&#x61;script:alert(1)"/>'
    + '<scr<script>ipt>alert(2)</scr</script>ipt></svg>';
  const clean = assets.sanitize(dirty);
  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /foreignObject/i);
  assert.doesNotMatch(clean, /\son\w+\s*=/i);
  assert.doesNotMatch(clean, /javascript:/i);
  assert.match(clean, /<circle r="3"\/>/);
});

test('loadPack rejects a pack without a license', async () => {
  const { VZ } = boot();
  await assert.rejects(VZ.loadPack({ name: 'nolic', items: [{ id: 'a', svg: '<svg viewBox="0 0 1 1"/>' }] }), /no license/);
});

test('loadPack rejects a license outside the allowlist', async () => {
  const { VZ } = boot();
  await assert.rejects(
    VZ.loadPack({ name: 'gpl', license: 'GPL-3.0', items: [{ id: 'a', svg: '<svg viewBox="0 0 1 1"/>' }] }),
    /license "GPL-3.0" is not allowed/);
  await assert.rejects(VZ.loadPack({ name: 'x', license: 'MIT', items: [{ id: 'a' }] }), /svg|url/);
  await assert.rejects(VZ.loadPack({ license: 'MIT', items: [] }), /name/);
});

test('loadPack accepts allowed licenses, strips script and resolves pack items', async () => {
  const { VZ, assets } = boot();
  const pack = await VZ.loadPack({
    name: 'office-props', license: 'cc0-1.0', source: 'https://example.com',
    items: [
      { id: 'printer', label: 'Printer', category: 'office', anchor: 'bottom',
        svg: '<svg viewBox="0 0 10 10"><script>alert(1)</script><rect width="10" height="10" onclick="x()"/></svg>',
        states: { busy: '<svg viewBox="0 0 10 10"><circle r="3" onload="y()"/></svg>' } },
      { id: 'logo', url: 'https://example.com/logo.png' },
    ],
  });
  assert.equal(pack.license, 'CC0-1.0');
  assert.equal(pack.items.length, 2);

  const a = await assets.resolve('pack:office-props/printer');
  assert.equal(a.kind, 'svg');
  assert.equal(a.anchor, 'bottom');
  assert.equal(a.license, 'CC0-1.0');
  assert.match(a.svg, /^<svg\b/);
  assert.doesNotMatch(a.svg, /script|onclick/i);
  assert.doesNotMatch(a.states.busy, /onload/i);

  const u = await assets.resolve('pack:office-props/logo');
  assert.equal(u.kind, 'url');
  assert.equal(u.url, 'https://example.com/logo.png');

  assert.equal(await assets.resolve('pack:office-props/missing'), null);
  const rows = await assets.list('pack');
  assert.deepEqual(plain(rows.map(r => r.ref).sort()), ['pack:office-props/logo', 'pack:office-props/printer']);
  assert.equal(rows[0].license, 'CC0-1.0');
  assert.equal(typeof VZ.registerAssetPack, 'function');
});

test('loadPack fetches a URL and accepts a JSON string', async () => {
  const body = { name: 'remote', license: 'MIT', items: [{ id: 'dot', svg: '<svg viewBox="0 0 4 4"><circle r="2"/></svg>' }] };
  const { VZ, assets } = boot({ fetch: async url => ({ ok: url.endsWith('.json'), status: 404, json: async () => body }) });
  await VZ.loadPack('https://example.com/pack.json');
  assert.equal((await assets.resolve('pack:remote/dot')).kind, 'svg');
  await assert.rejects(VZ.loadPack('https://example.com/missing'), /HTTP 404/);
  await VZ.loadPack(JSON.stringify({ ...body, name: 'fromjson' }));
  assert.ok(await assets.resolve('pack:fromjson/dot'));
});

// ---------- 3. built-in resolvers ----------
test('lucide resolves from the curated pack, with and without the prefix', async () => {
  const { assets } = boot({ window: { VZ_ICONS: { printer: '<path d="M6 9V2h12v7"/>' } } });
  const a = await assets.resolve('lucide:printer');
  assert.equal(a.kind, 'svg');
  assert.match(a.svg, /viewBox="0 0 24 24"/);
  assert.match(a.svg, /stroke="currentColor"/);
  assert.match(a.svg, /<path d="M6 9V2h12v7"\/>/);
  assert.equal((await assets.resolve('printer')).svg, a.svg);
  assert.equal(await assets.resolve('lucide:does-not-exist'), null);
});

test('lucide falls back to the full library node format', async () => {
  const { assets } = boot({ window: { VZ_ICONS: {}, lucide: { icons: { ArrowDown01: [['path', { d: 'M1 1' }], ['circle', { cx: 1, cy: 1, r: 1, key: 'k' }]] } } } });
  const a = await assets.resolve('arrow-down-0-1');
  assert.match(a.svg, /<path d="M1 1"\/><circle cx="1" cy="1" r="1"\/>/);
});

test('every stamp prop serializes to an <svg> with a bottom anchor', async () => {
  const { assets, win } = boot({ stamps: true });
  const names = Object.keys(win.VZ_STAMPS.PROPS);
  assert.ok(names.length >= 24, `expected the prop catalog, got ${names.length}`);
  for (const n of names) {
    const a = await assets.resolve(`stamp:${n}`);
    assert.ok(a, `stamp:${n} should resolve`);
    assert.equal(a.kind, 'svg');
    assert.match(a.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100">/);
    assert.match(a.svg, /<\/svg>$/);
    assert.equal(a.anchor, 'bottom');
  }
  const qr = await assets.resolve('stamp:qr');
  assert.match(qr.svg, /<rect /);
  assert.match(qr.svg, /var\(--vz-/);
  assert.equal(await assets.resolve('stamp:constructor'), null);
  assert.equal(await assets.resolve('stamp:nope'), null);
  const listed = await assets.list('stamp');
  assert.equal(listed.length, names.length);
  assert.equal(listed[0].category, 'prop');
});

test('emoji, inline svg, url and dom refs', async () => {
  const holder = { tagName: 'template', innerHTML: '<svg viewBox="0 0 5 5"><path d="M0 0h5"/><script>1</script></svg>' };
  const live = { tagName: 'svg', outerHTML: '<svg width="20" height="10"><rect width="20" height="10"/></svg>' };
  const doc = fakeDocument({ getElementById: id => ({ tpl: holder, live }[id] || null) });
  const { assets } = boot({ document: doc });

  const e = await assets.resolve('emoji:🚀');
  assert.deepEqual(plain([e.kind, e.emoji]), ['emoji', '🚀']);

  const s = await assets.resolve('svg:<circle cx="12" cy="12" r="4" fill="currentColor"/>');
  assert.equal(s.kind, 'svg');
  assert.match(s.svg, /^<svg xmlns="[^"]+" viewBox="0 0 24 24"><circle /);
  const full = await assets.resolve('svg:<svg viewBox="0 0 9 9"><path d="M0 0"/></svg>');
  assert.match(full.svg, /viewBox="0 0 9 9"/);
  assert.equal((full.svg.match(/<svg/g) || []).length, 1);

  const u = await assets.resolve('https://example.com/pic.png');
  assert.deepEqual(plain([u.kind, u.url]), ['url', 'https://example.com/pic.png']);

  const t = await assets.resolve('#tpl');
  assert.equal(t.kind, 'svg');
  assert.doesNotMatch(t.svg, /script/);
  const l = await assets.resolve('#live');
  assert.match(l.svg, /viewBox="0 0 20 10"/);
  assert.equal(await assets.resolve('#absent'), null);
});

test('illust refs go through VZ.resolveIllust', async () => {
  const seen = [];
  const { assets } = boot({ VZ: {
    resolveIllust: async name => { seen.push(name); return name === 'doodle:coffee' ? { name, pack: 'doodle', label: 'Coffee', license: 'CC0-1.0', vb: '0 0 10 10', inner: '<path d="M0 0"/>', rootFill: 'none' } : null; },
    listIllusts: () => [{ name: 'doodle:coffee', pack: 'doodle', label: 'Coffee', license: 'CC0-1.0' }],
  } });
  const a = await assets.resolve('illust:doodle:coffee');
  assert.deepEqual(seen, ['doodle:coffee']);
  assert.match(a.svg, /viewBox="0 0 10 10"/);
  assert.equal(a.license, 'CC0-1.0');
  assert.equal(a.label, 'Coffee');
  assert.equal(await assets.resolve('illust:doodle:ghost'), null);
  assert.deepEqual(plain((await assets.list('illust')).map(r => r.ref)), ['illust:doodle:coffee']);
});

// ---------- 4. caching + register ----------
test('resolve caches by ref, retries misses, and register() invalidates', async () => {
  const { assets } = boot();
  let calls = 0;
  assets.register('acme', async id => { calls++; return id === 'logo' ? { kind: 'svg', svg: '<svg viewBox="0 0 2 2"/>', label: 'Logo' } : null; },
    { label: 'Acme', license: 'MIT', list: () => [{ id: 'logo', label: 'Logo', category: 'brand' }] });
  const a = await assets.resolve('acme:logo');
  const b = await assets.resolve('acme:logo');
  assert.equal(calls, 1);
  assert.equal(a, b);
  assert.equal(a.ref, 'acme:logo');
  assert.equal(a.license, 'MIT');

  await assets.resolve('acme:ghost');
  await assets.resolve('acme:ghost');
  assert.equal(calls, 3, 'misses are not cached');

  assets.register('acme', async () => ({ kind: 'emoji', emoji: '🔥' }));
  assert.equal((await assets.resolve('acme:logo')).kind, 'emoji');

  assets.register('boom', async () => { throw new Error('x'); });
  assert.equal(await assets.resolve('boom:1'), null, 'a throwing resolver resolves null');
});

test('list returns normalized items for a prefix and across prefixes', async () => {
  const { assets } = boot({ window: { VZ_ICONS: { printer: '<path/>' } } });
  assets.register('acme', async () => null, { license: 'MIT', list: () => [{ id: 'logo', label: 'Logo', category: 'brand' }] });
  const rows = await assets.list('acme');
  assert.deepEqual(plain(rows), [{ ref: 'acme:logo', label: 'Logo', category: 'brand', license: 'MIT' }]);
  const all = await assets.list();
  assert.ok(all.some(r => r.ref === 'acme:logo'));
  assert.ok(all.some(r => r.ref === 'lucide:printer' && r.license === 'ISC'));
});

// ---------- 5. toImage ----------
test('toImage substitutes currentColor and --vz tokens, then sizes the svg', async () => {
  const { assets } = boot({ window: { VZ_ICONS: { dot: '<circle cx="12" cy="12" r="4" fill="var(--vz-accent)"/>' } } });
  const img = await assets.toImage('lucide:dot', { color: '#ff0000', size: 48 });
  assert.ok(img);
  const svg = decodeURIComponent(img.src.split(',').slice(1).join(','));
  assert.match(img.src, /^data:image\/svg\+xml/);
  assert.doesNotMatch(svg, /currentColor|var\(/);
  assert.match(svg, /stroke="#ff0000"/);
  assert.match(svg, /fill="#2563eb"/);
  assert.match(svg, /width="48" height="48"/);
  assert.equal(img.width, 48);
  assert.equal(await assets.toImage('lucide:dot', { color: '#ff0000', size: 48 }), img, 'cached by ref+color+size');
  const other = await assets.toImage('lucide:dot', { color: '#00ff00', size: 48 });
  assert.notEqual(other, img);
});

test('toImage sets crossOrigin on url assets and resolves null on a broken URL', async () => {
  const { assets } = boot({ failFor: src => src.includes('broken') });
  const ok = await assets.toImage('https://example.com/good.png');
  assert.ok(ok);
  assert.equal(ok.crossOrigin, 'anonymous');
  const bad = await assets.toImage('https://example.com/broken.png');
  assert.equal(bad, null);
  assert.equal(await assets.toImage('nope:unknown'), null);
  assert.equal(await assets.toImage(''), null);
});

test('toImage resolves null when an svg data URL fails to decode, never rejects', async () => {
  const { assets } = boot({ failFor: () => true, window: { VZ_ICONS: { dot: '<path/>' } } });
  assert.equal(await assets.toImage('lucide:dot'), null);
});

test('illust assets carry their --vz-ill defaults so toImage can bake every variable', async () => {
  const { assets } = boot({ VZ: {
    resolveIllust: async name => ({ name, pack: 'doodle', label: 'x', license: 'CC0-1.0', vb: '0 0 10 10', inner: '<path fill="var(--vz-ill-skin)" stroke="var(--vz-ill-accent)" d="M0 0"/>', rootFill: 'none' }),
  } });
  const a = await assets.resolve('illust:doodle:skin');
  assert.match(a.svg, /style="[^"]*--vz-ill-skin:#eabfa0/);
  const img = await assets.toImage('illust:doodle:skin', { size: 32 });
  const svg = decodeURIComponent(img.src.split(',').slice(1).join(','));
  assert.doesNotMatch(svg, /var\(/);
  assert.match(svg, /fill="#eabfa0"/);
  assert.match(svg, /stroke="#2563eb"/);
});
