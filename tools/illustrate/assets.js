/* vz-assets — Shared asset registry: resolve ONE reference string to an SVG or image for every illustration engine
   (<vz-motion>, <vz-iso>, <vz-scene>, canvas renderers, your own code). Not an element; it adds VZ.assets + VZ.loadPack.
   Loaded on demand as lib "assets" (core.js LIBS; engines list it in `needs`). VZ.assets / VZ.loadPack also exist as
   tiny stubs in core.js that load this file on first call, so a page may use them before any engine element exists.

   Ref syntax (resolve(ref) -> Promise<Asset|null>, never rejects):
     lucide:printer | printer         Lucide icon (curated icons-pack first, full Lucide library on demand), ISC
     stamp:qr                         one of the <vz-scene> props (door, desk, gate, camera, phone, laptop, ... qr), serialized to SVG
     illust:doodle:coffee             any <vz-illust> art (offline art-pack + CDN packs), also illust:<pack>:<id>
     pack:everyday/rice-cooker        item of a built-in pack (no loadPack needed: loads on first use) or of a pack
                                      registered with VZ.loadPack (pack:office-props/printer)
     everyday:rice-cooker             short alias of pack:everyday/rice-cooker
     pack:sets/hanoi-old-quarter-street   a background set: three parallax layers (far, mid, near) in day, dusk and night
     set:hanoi-old-quarter-street         short alias of pack:sets/hanoi-old-quarter-street
     emoji:🚀                         a glyph (also a bare emoji)
     svg:<path d="M0 0h24v24H0z"/>    inline markup (wrapped in viewBox 0 0 24 24 unless it starts with <svg)
     https://… | data:image/…         remote or inline image, kind "url"
     #dom-id                          an inline <svg> or <template> already in the page (never cached, so edits show up)
     <prefix>:<id>                    any prefix added with VZ.assets.register()

   Asset = { ref, kind:'svg'|'url'|'emoji', svg?, url?, emoji?, label?, license?, anchor?:'bottom'|'center', states?:{name:svg},
             category?, tags?:string[], scale?:number, rig?:Rig }
     Rig = { seat?, passenger?, grip?, feet?, touch?: [x, y], pedal?: true, occlude?: true|y, wheels?: [[x, y, r]] }
       in the item's 64x64 box: where a person sits, holds, rests the feet or touches it (vz-motion ride / sit / grab).
     svg is always a full <svg xmlns viewBox …> string, sanitized, using currentColor or var(--vz-*) where possible.
     scale (0.1..2.5) is the size an engine should use next to a stick figure of height 1.0 (pack items only).
     Set assets (pack:sets/<id>, set:<id>) also carry set = { layers: {far, mid, near}, states: {dusk: {far, mid, near}, night: ...},
       ground: 300 } (viewBox 0 0 640 360; the characters' ground line is y = ground). Their svg is the three layers stacked, so the
       asset also works as one picture; states are { dusk, night } of stacked pictures. See assets/packs/SETS-STYLE.md.

   Built-in packs: "everyday" (about a hundred everyday objects of Vietnamese and world daily life: kitchen, home,
     office, transport, street food, health, nature; side view, viewBox 0 0 64 64, many with states such as on, open,
     ringing, moving). The pack ships as assets/packs/everyday.json, built from assets/packs/everyday/*.json by
     bin/build-packs.py and validated against assets/packs/STYLE.md. It loads lazily from the kit base URL (the folder
     of core.js: file://, a local server or the jsDelivr CDN; from file:// the generated everyday.js is used instead).
     Its colors are --vz-pack-* tokens (tokens/core.css) with fallbacks, so items follow all six themes.
   Built-in pack "sets": about twenty wide background scenes of Vietnamese life and the wider world (streets, markets, homes,
     offices, schools, parks, fields, beach, airport, station, courtyard, city, snow, Tet), each drawn as three layers that an
     engine can move at different speeds (parallax) behind the characters, in day, dusk and night. Built from assets/packs/sets/*.json
     into assets/packs/sets.json like everyday; colours are --vz-pack-* and --vz-set-* tokens with fallbacks.
     Browse and search every resolvable asset (everyday, stamps, illustrations, all Lucide icons) in portal/assets.html.

   API:
     VZ.assets.register(prefix, resolver(id) -> Promise<Asset|null>, { label, license, list?: () => Item[] })
     VZ.assets.resolve(ref)                 cached by ref (misses are not cached)
     VZ.assets.list(prefix?)                -> Promise<[{ ref, label, category, license, tags?, scale?, anchor?, states?, rig? }]>
                                            ("pack:" lists built-in and loaded packs, "pack:name" filters one pack)
     VZ.assets.toImage(ref, { color, size, state, layer }) -> Promise<HTMLImageElement|null>  (for canvas; currentColor and
                                            var(--x, fallback) are replaced by real colors: the page token when defined,
                                            else the fallback, nested var() included; null on any load error).
                                            For a set, layer: 'far'|'mid'|'near' renders that one layer (transparent where
                                            nothing is drawn; size defaults to 640 wide) and state: 'dusk'|'night' picks the time of day.
     VZ.assets.setLayers(ref, state?, { color, size }?) -> Promise<{ far, mid, near, ground }|null>
                                            the three layer images of a set (state defaults to day) and its ground line y (300),
                                            ready to draw back to front with parallax; null when ref is not a set
     VZ.assets.canonical(ref)               everyday:tv -> pack:everyday/tv, set:park -> pack:sets/park (no I/O)
     VZ.assets.builtinPacks() / loadBuiltin(name)   names of the built-in packs / load one now -> { name, license, count }
     VZ.assets.parse(ref)                   -> { ref, form, prefix, id, … } | null  (no I/O)
     VZ.assets.sanitize(svgString)          strips <script>, <foreignObject>, on* attributes, javascript: URLs
     VZ.loadPack(urlOrObject)  (= VZ.registerAssetPack(obj))  -> Promise<Pack>

   Pack JSON (license is mandatory and must be CC0-1.0, MIT, Apache-2.0, CC-BY-4.0, OFL-1.1, ISC, BSD-2-Clause or BSD-3-Clause):
     { "name": "office-props", "license": "CC0-1.0", "source": "https://example.com/pack",
       "items": [ { "id": "printer", "label": "Printer", "category": "office", "svg": "<svg viewBox=\"0 0 24 24\">…</svg>",
                    "anchor": "bottom", "states": { "busy": "<svg …>…</svg>" } },
                  { "id": "logo", "label": "Logo", "url": "https://example.com/logo.png" } ] }

   Example:
     await VZ.loadPack({ name: 'demo', license: 'MIT', items: [{ id: 'dot', svg: '<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="currentColor"/></svg>' }] });
     const a = await VZ.assets.resolve('pack:demo/dot');           // { kind: 'svg', svg: '<svg …>', … }
     const img = await VZ.assets.toImage('lucide:printer', { color: '#2563eb', size: 48 });
     ctx.drawImage(img, x, y);  */
(() => {
  const VZ = window.VZ;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LICENSES = ['CC0-1.0', 'MIT', 'Apache-2.0', 'CC-BY-4.0', 'OFL-1.1', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause'];
  const LICENSE_MAP = new Map(LICENSES.map(l => [l.toLowerCase(), l]));
  const RESERVED = new Set(['http', 'https', 'data', 'javascript', 'vbscript', 'file']);
  const IMG_DATA = /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;
  const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  // ---------- Sanitizer (string level, no DOM needed) ----------
  // iso.js / illust.js sanitize by importing DOM nodes; assets need markup in and markup out, so this works on text.
  const DANGEROUS_TAGS = 'script|foreignObject|iframe|object|embed';
  const decodeEntities = v => String(v)
    .replace(/&#x([0-9a-f]+);?/gi, (m, h) => String.fromCodePoint(Math.min(parseInt(h, 16), 0x10FFFF)))
    .replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(Math.min(parseInt(d, 10), 0x10FFFF)))
    .replace(/&colon;/gi, ':').replace(/&tab;/gi, '\t').replace(/&newline;/gi, '\n');
  const isScriptUrl = v => /^(?:javascript|vbscript|data:text\/html)/i.test(decodeEntities(v).replace(/[\u0000- \u007f-\u009f]/g, ''));

  function cleanAttrs(raw) {
    const selfClose = /\/\s*$/.test(raw);
    const body = selfClose ? raw.replace(/\/\s*$/, '') : raw;
    let out = '';
    body.replace(/([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g, (m, name, dq, sq, bare) => {
      const val = dq ?? sq ?? bare ?? '';
      const low = name.toLowerCase();
      if (low.startsWith('on')) return m;
      if (low === 'attributename' && /^\s*on/i.test(val)) return m;
      if (isScriptUrl(val)) return m;
      if (low === 'style' && /expression\s*\(|javascript:|@import|behavior\s*:/i.test(decodeEntities(val))) return m;
      out += ` ${name}="${val.replace(/"/g, '&quot;')}"`;
      return m;
    });
    return out + (selfClose ? '/' : '');
  }

  function sanitizeSvg(input) {
    let s = String(input ?? '');
    s = s.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
    let prev;
    do {
      prev = s;
      s = s.replace(new RegExp(`<\\s*(${DANGEROUS_TAGS})\\b[\\s\\S]*?<\\s*/\\s*\\1\\s*>`, 'gi'), '');
      s = s.replace(new RegExp(`<\\s*/?\\s*(?:${DANGEROUS_TAGS})\\b[^>]*>`, 'gi'), '');
    } while (s !== prev);
    s = s.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/gi, (m, a, css, b) =>
      a + css.replace(/@import[^;{]*;?/gi, '').replace(/expression\s*\(|javascript:|behavior\s*:/gi, '') + b);
    return s.replace(/<([a-zA-Z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g, (m, name, attrs) => `<${name}${cleanAttrs(attrs)}>`);
  }

  const isSvgMarkup = s => /^\s*<svg\b/i.test(s);
  const wrapSvg = (inner, vb = '0 0 24 24') => `<svg xmlns="${SVG_NS}" viewBox="${vb}">${inner}</svg>`;

  // Sanitize, then guarantee a single root <svg> with xmlns and viewBox.
  function normalizeSvg(markup, fallbackVb) {
    let s = sanitizeSvg(markup).trim();
    const open = /<svg\b((?:"[^"]*"|'[^']*'|[^'">])*)>/i.exec(s);
    if (!open) return wrapSvg(s, fallbackVb);
    const end = s.toLowerCase().lastIndexOf('</svg>');
    s = s.slice(open.index, end > open.index ? end + 6 : undefined);
    const attrs = open[1];
    let add = '';
    if (!/\sxmlns\s*=/i.test(' ' + attrs)) add += ` xmlns="${SVG_NS}"`;
    if (!/\sviewBox\s*=/i.test(' ' + attrs)) {
      const w = parseFloat((/\swidth\s*=\s*["']?([\d.]+)/i.exec(' ' + attrs) || [])[1]);
      const h = parseFloat((/\sheight\s*=\s*["']?([\d.]+)/i.exec(' ' + attrs) || [])[1]);
      add += ` viewBox="${w > 0 && h > 0 ? `0 0 ${w} ${h}` : (fallbackVb || '0 0 24 24')}"`;
    }
    return add ? s.replace(/<svg\b/i, `<svg${add}`) : s;
  }

  // ---------- Ref parsing ----------
  const registry = new Map();       // prefix -> { resolver, meta }
  const packs = new Map();          // pack name -> Pack
  const cache = new Map();          // ref -> Promise<Asset|null>
  const imgCache = new Map();       // ref|color|size|state -> Promise<HTMLImageElement|null>

  const prefixKey = p => String(p || '').trim().toLowerCase().replace(/:+$/, '');

  function parse(ref) {
    const s = String(ref ?? '').trim();
    if (!s) return null;
    if (/^https?:\/\//i.test(s)) return /^https?:\/\/\S+$/i.test(s) ? { ref: s, form: 'url', prefix: 'url', id: s } : null;
    if (/^data:image\//i.test(s)) return IMG_DATA.test(s) ? { ref: s, form: 'url', prefix: 'url', id: s } : null;
    if (s[0] === '#') return s.length > 1 && /^#[^\s#]+$/.test(s) ? { ref: s, form: 'dom', prefix: 'dom', id: s.slice(1) } : null;
    const m = /^([a-z][a-z0-9_-]*):([\s\S]*)$/i.exec(s);
    if (m) {
      const prefix = m[1].toLowerCase();
      const id = m[2].trim();
      if (!id || RESERVED.has(prefix) || !registry.has(prefix)) return null;
      const out = { ref: s, form: BUILTIN_FORMS.has(prefix) ? prefix : 'custom', prefix, id };
      if (prefix === 'illust') {
        const i = id.indexOf(':');
        out.pack = i > 0 ? id.slice(0, i).toLowerCase() : null;
        out.name = i > 0 ? id.slice(i + 1) : id;
      } else if (prefix === 'pack') {
        const i = id.indexOf('/');
        if (i <= 0 || i === id.length - 1) return null;
        out.pack = id.slice(0, i);
        out.name = id.slice(i + 1);
      } else if (prefix === 'lucide' || prefix === 'stamp') {
        out.id = id.toLowerCase();
      }
      return out;
    }
    if (/^[a-z][a-z0-9-]*$/i.test(s)) return { ref: s, form: 'lucide', prefix: 'lucide', id: s.toLowerCase(), bare: true };
    if (s.length <= 16 && EMOJI_RE.test(s) && !/[<>]/.test(s)) return { ref: s, form: 'emoji', prefix: 'emoji', id: s, bare: true };
    return null;
  }
  const BUILTIN_FORMS = new Set(['lucide', 'stamp', 'illust', 'pack', 'emoji', 'svg']);

  // ---------- Asset normalization ----------
  const isSafeUrl = (u, relative) => {
    const s = String(u || '').trim();
    if (/^https?:\/\/\S+$/i.test(s) || IMG_DATA.test(s)) return true;
    return !!relative && /^(?:\.{0,2}\/)[^\s]*$/.test(s) && !/^\/\//.test(s);
  };

  // Rig points of an item people use (STYLE.md "Rigs"); anything malformed is dropped, never thrown.
  const RIG_POINTS = ['seat', 'passenger', 'grip', 'feet', 'touch'];
  const rigPoint = v => (Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && n >= 0 && n <= 64) ? [v[0], v[1]] : null);
  function cleanRig(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const r = {};
    for (const k of RIG_POINTS) { const p = rigPoint(raw[k]); if (p) r[k] = p; }
    if (raw.pedal === true) r.pedal = true;
    if (raw.occlude === true || (typeof raw.occlude === 'number' && raw.occlude >= 0 && raw.occlude <= 64)) r.occlude = raw.occlude;
    if (Array.isArray(raw.wheels)) {
      const w = raw.wheels.filter(x => Array.isArray(x) && x.length === 3 && x.every(n => typeof n === 'number' && n >= 0 && n <= 64)).slice(0, 4).map(x => x.slice());
      if (w.length) r.wheels = w;
    }
    return Object.keys(r).length ? r : null;
  }

  function finish(ref, raw, license) {
    if (!raw || typeof raw !== 'object') return null;
    const kind = raw.kind || (raw.svg ? 'svg' : raw.url ? 'url' : raw.emoji ? 'emoji' : '');
    const a = { ref, kind };
    if (kind === 'svg') {
      if (!raw.svg) return null;
      a.svg = normalizeSvg(raw.svg);
    } else if (kind === 'url') {
      if (!isSafeUrl(raw.url, raw.relative)) return null;
      a.url = String(raw.url).trim();
    } else if (kind === 'emoji') {
      if (!raw.emoji) return null;
      a.emoji = String(raw.emoji);
    } else return null;
    if (raw.label) a.label = String(raw.label);
    const lic = raw.license || license;
    if (lic) a.license = String(lic);
    if (raw.anchor === 'bottom' || raw.anchor === 'center') a.anchor = raw.anchor;
    if (raw.category) a.category = String(raw.category);
    if (Array.isArray(raw.tags) && raw.tags.length) a.tags = raw.tags.map(String);
    if (Number(raw.scale) > 0) a.scale = Number(raw.scale);
    const rig = cleanRig(raw.rig);
    if (rig) a.rig = rig;
    if (raw.set && raw.set.layers) { a.set = raw.set; a.ground = raw.ground; }
    if (raw.states && typeof raw.states === 'object') {
      const st = {};
      for (const [k, v] of Object.entries(raw.states)) if (typeof v === 'string' && v.trim()) st[k] = normalizeSvg(v, (/viewBox="([^"]*)"/.exec(a.svg || '') || [])[1]);
      if (Object.keys(st).length) a.states = st;
    }
    return a;
  }

  // ---------- Public: register / resolve / list ----------
  function register(prefix, resolver, meta = {}) {
    const key = prefixKey(prefix);
    if (!/^[a-z][a-z0-9_-]*$/.test(key)) throw new TypeError(`VZ.assets.register: invalid prefix "${prefix}"`);
    if (RESERVED.has(key)) throw new TypeError(`VZ.assets.register: prefix "${key}" is reserved`);
    if (typeof resolver !== 'function') throw new TypeError('VZ.assets.register: resolver must be a function (id) => Promise<Asset|null>');
    registry.set(key, { resolver, meta: { label: meta.label || key, license: meta.license || '', list: typeof meta.list === 'function' ? meta.list : null } });
    for (const k of [...cache.keys()]) if (k.toLowerCase().startsWith(key + ':')) cache.delete(k);
    return VZ.assets;
  }

  function resolve(ref) {
    const key = String(ref ?? '').trim();
    if (!key) return Promise.resolve(null);
    if (cache.has(key)) return cache.get(key);
    const p = (async () => {
      const parsed = parse(key);
      if (!parsed) return null;
      try {
        if (parsed.form === 'url') return finish(key, { kind: 'url', url: parsed.id, label: key.startsWith('data:') ? 'image' : key.split('/').pop() });
        if (parsed.form === 'dom') return finish(key, resolveDom(parsed.id));
        const entry = registry.get(parsed.prefix);
        const raw = await entry.resolver(parsed.id, parsed);
        return finish(key, raw, entry.meta.license);
      } catch {
        return null;
      }
    })();
    const cacheable = parse(key)?.form !== 'dom';
    if (cacheable) {
      cache.set(key, p);
      p.then(v => { if (!v && cache.get(key) === p) cache.delete(key); });
    }
    return p;
  }

  async function list(prefix) {
    const arg = prefixKey(prefix);
    const [pre, sub] = arg.includes(':') ? [arg.slice(0, arg.indexOf(':')), arg.slice(arg.indexOf(':') + 1)] : [arg, ''];
    const targets = pre ? [[pre, registry.get(pre)]] : [...registry.entries()];
    const out = [], seen = new Set();
    for (const [name, entry] of targets) {
      if (!entry || !entry.meta.list) continue;
      let rows = [];
      try { rows = (await entry.meta.list(sub)) || []; } catch { rows = []; }
      for (const r of rows) {
        if (!r) continue;
        const id = r.id ?? '';
        const ref = r.ref || `${name}:${id}`;
        if (seen.has(ref)) continue;
        seen.add(ref);
        const row = { ref, label: r.label || r.name || String(id || ref), category: r.category || name, license: r.license || entry.meta.license || '' };
        if (Array.isArray(r.tags) && r.tags.length) row.tags = r.tags.slice();
        if (Number(r.scale) > 0) row.scale = Number(r.scale);
        if (r.anchor) row.anchor = r.anchor;
        if (Array.isArray(r.states) && r.states.length) row.states = r.states.slice();
        const rig = cleanRig(r.rig);
        if (rig) row.rig = rig;
        if (r.kind === 'set') { row.kind = 'set'; row.ground = Number(r.ground) || 300; }
        if (r.source) row.source = r.source;
        out.push(row);
      }
    }
    return out;
  }

  // ---------- Loading helpers ----------
  async function need(libName, ready) {
    if (ready()) return;
    if (typeof VZ.lib === 'function') { try { await VZ.lib(libName); } catch {} }
  }
  async function needTool(tag, ready) {
    if (ready()) return;
    if (typeof VZ.use === 'function') { try { await VZ.use(tag); } catch {} }
  }

  // ---------- Built-in: lucide ----------
  const toPascal = s => String(s).replace(/(^|-)([a-z0-9])/g, (m, d, c) => c.toUpperCase());
  const LUCIDE_ATTRS = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const iconBody = name => (VZ.icons && VZ.icons[name]) || (window.VZ_ICONS && window.VZ_ICONS[name]) || '';
  function nodesToMarkup(desc) {
    const nodes = Array.isArray(desc) && desc[0] === 'svg' ? (desc[2] || []) : desc;
    if (!Array.isArray(nodes)) return '';
    return nodes.map(n => {
      if (!Array.isArray(n)) return '';
      const [tag, attrs = {}] = n;
      const at = Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
      return `<${tag}${at}/>`;
    }).join('');
  }
  async function resolveLucide(name) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) return null;
    let body = iconBody(name);
    if (!body && !window.VZ_ICONS) { await need('iconsPack', () => window.VZ_ICONS); body = iconBody(name); }
    if (!body) {
      await need('lucide', () => window.lucide && window.lucide.icons);
      const desc = window.lucide && window.lucide.icons && window.lucide.icons[toPascal(name)];
      if (desc) body = nodesToMarkup(desc);
    }
    if (!body) return null;
    return { kind: 'svg', svg: `<svg xmlns="${SVG_NS}" viewBox="0 0 24 24" ${LUCIDE_ATTRS}>${body}</svg>`, anchor: 'center', label: name };
  }
  async function listLucide() {
    await need('iconsPack', () => window.VZ_ICONS);
    const names = new Set([...Object.keys(VZ.icons || {}), ...Object.keys(window.VZ_ICONS || {})]);
    if (window.lucide && window.lucide.icons) {
      for (const k of Object.keys(window.lucide.icons)) names.add(k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Za-z])(\d)/g, '$1-$2').toLowerCase());
    }
    return [...names].sort().map(n => ({ id: n, label: n, category: 'icon' }));
  }

  // ---------- Built-in: stamp ----------
  function serializeNode(node) {
    if (typeof node === 'string') return node;
    if (node && typeof node.outerHTML === 'string') return node.outerHTML;
    if (node && typeof XMLSerializer === 'function') return new XMLSerializer().serializeToString(node);
    return '';
  }
  async function resolveStamp(id) {
    await need('stamps', () => window.VZ_STAMPS);
    const S = window.VZ_STAMPS;
    if (!S || !S.PROPS) return null;
    const custom = !!(VZ.stamps && typeof VZ.stamps.has === 'function' && VZ.stamps.has(id));
    if (!hasOwn(S.PROPS, id) && !custom) return null;
    const markup = serializeNode(S.drawProp(id, {}));
    if (!markup) return null;
    return { kind: 'svg', svg: wrapSvg(markup, '0 0 100 100'), anchor: 'bottom', label: id };
  }
  async function listStamps() {
    await need('stamps', () => window.VZ_STAMPS);
    const names = new Set(Object.keys((window.VZ_STAMPS && window.VZ_STAMPS.PROPS) || {}));
    if (VZ.stamps && typeof VZ.stamps.keys === 'function') for (const k of VZ.stamps.keys()) names.add(k);
    return [...names].map(n => ({ id: n, label: n, category: 'prop' }));
  }

  // ---------- Built-in: illust ----------
  // vz-illust art reads --vz-ill-* / --gl-illustration-* variables that illust.css only defines on <vz-illust>.
  // Carrying the same defaults on the root <svg> lets the art render anywhere (and lets toImage bake them in).
  const ILLUST_VARS = {
    '--vz-ill-ink': 'var(--vz-ink, #111110)', '--vz-ill-accent': 'var(--vz-accent, #1d4ed8)',
    '--vz-ill-accent-soft': 'var(--vz-accent-soft, rgba(29, 78, 216, 0.08))',
    '--vz-ill-accent-dark': 'color-mix(in srgb, var(--vz-ill-accent) 74%, #000)',
    '--vz-ill-skin': '#eabfa0', '--vz-ill-skin-light': '#f4cfb4', '--vz-ill-skin-dark': '#d19e7c', '--vz-ill-hair': '#222634',
    '--vz-ill-shirt': 'var(--vz-surface, #f4f4f2)', '--vz-ill-shirt-dark': 'var(--vz-line, #e2e2df)',
    '--vz-ill-pant': '#2c3445', '--vz-ill-pant-dark': '#1d222e', '--vz-ill-shoe': '#181b24', '--vz-ill-shoe-dark': '#0e1017',
    '--vz-ill-obj': 'color-mix(in srgb, var(--vz-ill-accent) 32%, var(--vz-surface, #f4f4f2))',
    '--vz-ill-obj-dark': 'color-mix(in srgb, var(--vz-ill-accent) 48%, var(--vz-line-strong, #cbd5e1))',
    '--vz-ill-bg': 'var(--vz-bg, #ffffff)', '--vz-ill-carbon': 'var(--vz-ill-ink)',
    '--gl-illustration-base-fill-color': 'var(--vz-ill-accent-soft)',
    '--gl-illustration-fill-color-default': 'var(--vz-bg, #ffffff)',
    '--gl-illustration-stroke-color-default': 'var(--vz-ill-ink)',
    '--gl-illustration-stroke-width-default': '1.75',
    '--gl-illustration-accent-fill-color-subtle': 'color-mix(in srgb, var(--vz-ill-accent) 18%, var(--vz-bg, #ffffff))',
    '--gl-illustration-accent-fill-color-strong': 'var(--vz-ill-accent)',
    '--gl-illustration-accent-fill-color-orange': 'var(--vz-warn, #b45309)',
    '--gl-illustration-accent-fill-color-green': 'var(--vz-ok, #15803d)',
    '--gl-illustration-accent-fill-color-blue': 'var(--vz-accent, #1d4ed8)',
    '--gl-illustration-accent-fill-color-purple': 'var(--vz-idea, #6d28d9)',
    '--gl-illustration-accent-fill-color-red': 'var(--vz-bad, #b91c1c)',
    '--gl-illustration-status-fill-color-success': 'color-mix(in srgb, var(--vz-ok, #15803d) 32%, var(--vz-bg, #ffffff))',
    '--gl-illustration-status-fill-color-neutral': 'color-mix(in srgb, var(--vz-ill-accent) 26%, var(--vz-bg, #ffffff))',
    '--gl-illustration-status-fill-color-warning': 'color-mix(in srgb, var(--vz-warn, #b45309) 28%, var(--vz-bg, #ffffff))',
    '--gl-illustration-status-fill-color-danger': 'color-mix(in srgb, var(--vz-bad, #b91c1c) 28%, var(--vz-bg, #ffffff))',
  };
  const ILLUST_DARK = {
    '--vz-ill-skin': '#dfae8d', '--vz-ill-skin-light': '#eabca0', '--vz-ill-skin-dark': '#c08a69', '--vz-ill-hair': '#4b5568',
    '--vz-ill-shirt': '#272d3b', '--vz-ill-shirt-dark': '#1d222e', '--vz-ill-pant': '#64748b', '--vz-ill-pant-dark': '#475569',
    '--vz-ill-shoe': '#94a3b8', '--vz-ill-shoe-dark': '#64748b',
  };
  function illustStyle() {
    let dark = false;
    try { dark = typeof VZ.isDark === 'function' && !!VZ.isDark(); } catch {}
    const vars = dark ? { ...ILLUST_VARS, ...ILLUST_DARK } : ILLUST_VARS;
    return Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
  }
  async function resolveIllust(id) {
    await needTool('vz-illust', () => typeof VZ.resolveIllust === 'function');
    if (typeof VZ.resolveIllust !== 'function') return null;
    const r = await VZ.resolveIllust(id);
    if (!r) return null;
    const fill = r.rootFill && r.rootFill !== 'none' ? ` fill="${esc(r.rootFill)}"` : ' fill="none"';
    return {
      kind: 'svg', svg: `<svg xmlns="${SVG_NS}" viewBox="${esc(r.vb)}"${fill} style="${illustStyle()}">${r.inner}</svg>`,
      label: r.label, license: r.license, anchor: 'center',
    };
  }
  async function listIllusts() {
    await needTool('vz-illust', () => typeof VZ.listIllusts === 'function');
    if (typeof VZ.listIllusts !== 'function') return [];
    await need('artPack', () => window.VZ_ART_PACK);
    return VZ.listIllusts().map(it => ({ ref: `illust:${it.name}`, label: it.label, category: it.pack, license: it.license }));
  }

  // ---------- Built-in: emoji / svg / dom ----------
  async function resolveEmoji(glyph) {
    if (!glyph || glyph.length > 32 || /[<>&"]/.test(glyph)) return null;
    return { kind: 'emoji', emoji: glyph, anchor: 'center', label: glyph };
  }
  async function resolveInlineSvg(markup) {
    return { kind: 'svg', svg: markup, anchor: 'center', label: 'inline svg' };
  }
  function resolveDom(id) {
    if (typeof document === 'undefined' || !document.getElementById) return null;
    const el = document.getElementById(id);
    if (!el) return null;
    const tag = String(el.tagName || '').toLowerCase();
    let markup = '';
    if (tag === 'svg') markup = serializeNode(el);
    else if (tag === 'template') markup = el.innerHTML || '';
    else if (tag === 'script') markup = el.textContent || '';
    else if (el.querySelector) { const inner = el.querySelector('svg'); markup = inner ? serializeNode(inner) : ''; }
    if (!markup.trim()) return null;
    return { kind: 'svg', svg: markup, anchor: 'center', label: id };
  }

  // ---------- Packs ----------
  // Built-in packs ship with the kit (assets/packs/<name>.json, built by bin/build-packs.py). They load on first use,
  // resolved against the kit base URL like every tool path: fetch() of <base>/assets/packs/<name>.json over http(s) and
  // the CDN, or the generated <name>.js script (window.VZ_PACKS[name]) when the page runs from file://, where fetch fails.
  const BUILTIN_PACKS = ['everyday', 'sets'];
  const builtinLoads = new Map();   // name -> Promise<Pack|null>
  const kitBase = () => String((VZ && (VZ.base || VZ.shared)) || '').replace(/\/+$/, '');
  const packUrl = (name, ext) => { const b = kitBase(); return `${b ? b + '/' : ''}assets/packs/${name}.${ext}`; };
  function loadPackScript(name) {
    const have = () => (window.VZ_PACKS && window.VZ_PACKS[name]) || null;
    if (have()) return Promise.resolve(have());
    if (typeof document === 'undefined' || !document.createElement || !document.head) return Promise.resolve(null);
    return new Promise(done => {
      const s = document.createElement('script');
      s.src = packUrl(name, 'js');
      s.onload = () => done(have());
      s.onerror = () => done(null);
      document.head.append(s);
    });
  }
  async function fetchPackJson(name) {
    if (typeof fetch !== 'function') return null;
    try {
      const res = await fetch(packUrl(name, 'json'));
      return res && res.ok ? await res.json() : null;
    } catch { return null; }
  }
  function ensureBuiltin(name) {
    const key = String(name || '').toLowerCase();
    if (packs.has(key) || !BUILTIN_PACKS.includes(key)) return Promise.resolve(packs.get(key) || null);
    if (!builtinLoads.has(key)) builtinLoads.set(key, (async () => {
      const fromFile = /^file:/i.test(kitBase()) || (typeof location !== 'undefined' && !kitBase() && location.protocol === 'file:');
      let raw = (window.VZ_PACKS && window.VZ_PACKS[key]) || null;
      if (!raw && !fromFile) raw = await fetchPackJson(key);
      if (!raw) raw = await loadPackScript(key);
      if (!raw) { builtinLoads.delete(key); return null; }
      try {
        const pack = validatePack(raw, { allowEmpty: true });
        if (!packs.has(pack.name)) packs.set(pack.name, pack);
        return packs.get(pack.name);
      } catch (e) {
        try { console.warn(`[vz-assets] built-in pack "${key}": ${e.message}`); } catch {}
        return null;
      }
    })());
    return builtinLoads.get(key);
  }
  async function resolvePackItem(id, parsed) {
    if (!packs.has(parsed.pack)) await ensureBuiltin(parsed.pack);
    const pack = packs.get(parsed.pack);
    const item = pack && pack.byId.get(parsed.name);
    if (!item) return null;
    const base = { label: item.label, license: pack.license, anchor: item.anchor, category: item.category, tags: item.tags, scale: item.scale, ...(item.rig ? { rig: item.rig } : {}) };
    return item.svg
      ? { ...base, kind: 'svg', svg: item.svg, states: item.states, ...(item.set ? { set: item.set, ground: item.ground } : {}) }
      : { ...base, kind: 'url', url: item.url, relative: true };
  }
  const packRow = (pack, it) => ({
    ref: `pack:${pack.name}/${it.id}`, label: it.label, category: it.category, license: pack.license,
    ...(it.tags ? { tags: it.tags } : {}), ...(it.scale ? { scale: it.scale } : {}), ...(it.anchor ? { anchor: it.anchor } : {}),
    ...(it.states ? { states: Object.keys(it.states) } : {}), ...(it.rig ? { rig: it.rig } : {}),
    ...(it.kind === 'set' ? { kind: 'set', ground: it.ground } : {}), source: pack.name,
  });
  async function listPacks(sub) {
    const want = sub ? [sub] : BUILTIN_PACKS;
    await Promise.all(want.map(n => ensureBuiltin(n)));
    const rows = [];
    for (const pack of packs.values()) {
      if (sub && pack.name.toLowerCase() !== sub) continue;
      for (const it of pack.items) rows.push(packRow(pack, it));
    }
    return rows;
  }
  // everyday:<id> is a short alias of pack:everyday/<id> (same item, same states).
  const resolveEveryday = id => resolvePackItem(`everyday/${id}`, { pack: 'everyday', name: String(id).trim() });
  // set:<id> is a short alias of pack:sets/<id> (a background set with far, mid and near layers).
  const resolveSet = id => resolvePackItem(`sets/${id}`, { pack: 'sets', name: String(id).trim() });

  // ---------- Sets (assets/packs/SETS-STYLE.md): three layers x day / dusk / night ----------
  const SET_LAYERS = ['far', 'mid', 'near'];
  const rootAttrs = svg => {
    const open = /<svg\b((?:"[^"]*"|'[^']*'|[^'">])*)>/i.exec(svg);
    return open ? open[1].replace(/\s(?:xmlns|viewBox)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '').trim() : '';
  };
  const layerInner = svg => {
    const open = /<svg\b(?:"[^"]*"|'[^']*'|[^'">])*>/i.exec(svg);
    if (!open) return '';
    const end = svg.toLowerCase().lastIndexOf('</svg>');
    const attrs = rootAttrs(svg);
    return `<g${attrs ? ' ' + attrs : ''}>${svg.slice(open.index + open[0].length, end > 0 ? end : undefined)}</g>`;
  };
  const SET_VB = '0 0 640 360';
  const composeSet = layers => `<svg xmlns="${SVG_NS}" viewBox="${SET_VB}">${SET_LAYERS.map(k => layerInner(layers[k])).join('')}</svg>`;
  function cleanLayers(raw, what, err) {
    if (!raw || typeof raw !== 'object') err(`${what} needs { far, mid, near }`);
    const out = {};
    for (const k of SET_LAYERS) {
      if (typeof raw[k] !== 'string' || !raw[k].trim()) err(`${what} is missing the "${k}" layer`);
      out[k] = normalizeSvg(raw[k], SET_VB);
    }
    return out;
  }
  function cleanSet(it, err) {
    const id = it.id;
    const layers = cleanLayers(it.layers, `set "${id}" layers`, err);
    const states = {};
    if (it.states && typeof it.states === 'object') {
      for (const [k, v] of Object.entries(it.states)) states[k] = cleanLayers(v, `set "${id}" state "${k}"`, err);
    }
    const g = Number(it.ground);
    return { layers, states, ground: g >= 0 && g <= 360 && it.ground != null ? g : 300 };
  }

  function validatePack(raw, opts = {}) {
    const err = msg => { throw new Error(`VZ.loadPack: ${msg}`); };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) err('pack must be a JSON object { name, license, items }');
    const name = String(raw.name ?? '').trim();
    if (!/^[A-Za-z0-9][\w.-]*$/.test(name)) err(`invalid pack name "${raw.name ?? ''}" (use letters, digits, "-", "_" or ".")`);
    const allowed = LICENSES.join(', ');
    if (typeof raw.license !== 'string' || !raw.license.trim()) err(`pack "${name}" has no license. Packs must declare one of: ${allowed}`);
    const license = LICENSE_MAP.get(raw.license.trim().toLowerCase());
    if (!license) err(`pack "${name}" license "${raw.license}" is not allowed. Allowed licenses: ${allowed}`);
    if (!Array.isArray(raw.items) || (!raw.items.length && !opts.allowEmpty)) err(`pack "${name}" needs a non-empty "items" array`);
    const byId = new Map(), items = [];
    raw.items.forEach((it, i) => {
      if (!it || typeof it !== 'object') err(`pack "${name}" item #${i + 1} is not an object`);
      const id = String(it.id ?? '').trim();
      if (!id) err(`pack "${name}" item #${i + 1} has no id`);
      if (byId.has(id)) err(`pack "${name}" has duplicate item id "${id}"`);
      const row = { id, label: String(it.label || id), category: String(it.category || 'pack') };
      if (it.kind === 'set' || (it.layers && typeof it.layers === 'object' && !it.svg)) {
        const set = cleanSet({ ...it, id }, err);
        row.kind = 'set';
        row.set = { layers: set.layers, states: set.states };
        row.ground = set.ground;
        row.svg = composeSet(set.layers);
        const names = Object.keys(set.states);
        if (names.length) { row.states = {}; for (const k of names) row.states[k] = composeSet(set.states[k]); }
      } else if (typeof it.svg === 'string' && it.svg.trim()) {
        row.svg = normalizeSvg(it.svg);
        if (it.states && typeof it.states === 'object') {
          row.states = {};
          for (const [k, v] of Object.entries(it.states)) if (typeof v === 'string' && v.trim()) row.states[k] = normalizeSvg(v, (/viewBox="([^"]*)"/.exec(row.svg) || [])[1]);
        }
      } else if (typeof it.url === 'string' && it.url.trim()) {
        if (!isSafeUrl(it.url, true)) err(`pack "${name}" item "${id}" has an unsafe url (use http(s), data:image or a relative path)`);
        row.url = it.url.trim();
      } else err(`pack "${name}" item "${id}" needs an "svg" string or a "url"`);
      if (it.anchor === 'bottom' || it.anchor === 'center') row.anchor = it.anchor;
      if (Array.isArray(it.tags)) row.tags = it.tags.filter(t => typeof t === 'string' && t).map(String);
      if (Number(it.scale) > 0) row.scale = Math.min(2.5, Math.max(0.3, Number(it.scale)));
      const rig = cleanRig(it.rig);
      if (rig) row.rig = rig;
      byId.set(id, row);
      items.push(row);
    });
    return { name, license, source: raw.source ? String(raw.source) : '', label: raw.label ? String(raw.label) : name, items, byId };
  }

  async function loadPack(urlOrObject) {
    let raw = urlOrObject;
    if (typeof raw === 'string') {
      const text = raw.trim();
      if (text.startsWith('{')) {
        try { raw = JSON.parse(text); } catch (e) { throw new Error(`VZ.loadPack: invalid JSON (${e.message})`); }
      } else {
        if (typeof fetch !== 'function') throw new Error('VZ.loadPack: fetch is not available');
        let res;
        try { res = await fetch(text); } catch (e) { throw new Error(`VZ.loadPack: cannot fetch ${text} (${e.message})`); }
        if (!res.ok) throw new Error(`VZ.loadPack: cannot fetch ${text} (HTTP ${res.status})`);
        try { raw = await res.json(); } catch (e) { throw new Error(`VZ.loadPack: ${text} is not valid JSON (${e.message})`); }
      }
    }
    const pack = validatePack(raw);
    packs.set(pack.name, pack);
    for (const k of [...cache.keys()]) if (k.startsWith(`pack:${pack.name}/`)) cache.delete(k);
    return { name: pack.name, label: pack.label, license: pack.license, source: pack.source, items: pack.items.map(({ id, label, category, anchor, tags, scale, states, rig }) => ({ id, label, category, ...(anchor ? { anchor } : {}), ...(tags ? { tags } : {}), ...(scale ? { scale } : {}), ...(states ? { states: Object.keys(states) } : {}), ...(rig ? { rig } : {}) })) };
  }

  // ---------- toImage (canvas engines) ----------
  const tokenValue = name => {
    try { return (typeof VZ.token === 'function' ? VZ.token(name) : '') || ''; } catch { return ''; }
  };
  // Replace var(--x, fallback) and currentColor with concrete colors. Variables defined in the root svg's own
  // style attribute (e.g. the --vz-ill-* defaults of illust assets) are resolved first, then page tokens.
  // A small scanner instead of one regex, so fallbacks nest to any depth: var(--a, var(--b, var(--c, #fff))).
  function replaceVars(str, fn) {
    let out = '', i = 0;
    for (;;) {
      const at = str.indexOf('var(', i);
      if (at < 0) return out + str.slice(i);
      let depth = 0, j = at + 3, end = -1;
      for (; j < str.length; j++) {
        if (str[j] === '(') depth++;
        else if (str[j] === ')' && --depth === 0) { end = j; break; }
      }
      if (end < 0) return out + str.slice(i);
      const inner = str.slice(at + 4, end);
      const comma = inner.indexOf(',');
      const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
      const fb = comma < 0 ? null : inner.slice(comma + 1).trim();
      out += str.slice(i, at) + (/^--[\w-]+$/.test(name) ? fn(name, fb) : str.slice(at, end + 1));
      i = end + 1;
    }
  }
  function concretize(svg, color) {
    const defs = {};
    const root = /<svg\b[^>]*?\sstyle="([^"]*)"/i.exec(svg);
    if (root) root[1].replace(/(--[\w-]+)\s*:\s*([^;]+)/g, (m, k, v) => { defs[k] = v.trim(); return m; });
    // The token wins when the page defines it, else the fallback; either may itself hold var() (depth-capped).
    const sub = (str, depth) => replaceVars(str, (name, fb) => {
      if (depth > 8) return fb ? fb.replace(/var\([^)]*\)/g, '') || color : color;
      if (hasOwn(defs, name)) return sub(defs[name], depth + 1);
      const tv = tokenValue(name);
      if (tv) return /var\(/.test(tv) ? sub(tv, depth + 1) : tv;
      return fb ? sub(fb, depth + 1) : color;
    });
    return sub(svg, 0).replace(/currentColor/gi, color);
  }
  function sizeSvg(svg, size) {
    const open = /<svg\b((?:"[^"]*"|'[^']*'|[^'">])*)>/i.exec(svg);
    if (!open) return svg;
    const vb = /viewBox\s*=\s*["']([^"']+)["']/i.exec(open[1]);
    const nums = vb ? vb[1].trim().split(/[\s,]+/).map(Number) : [];
    const ratio = nums.length === 4 && nums[2] > 0 && nums[3] > 0 ? nums[3] / nums[2] : 1;
    const attrs = open[1].replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    let extra = '';
    if (/xlink:/.test(svg) && !/xmlns:xlink/.test(attrs)) extra = ' xmlns:xlink="http://www.w3.org/1999/xlink"';
    return svg.slice(0, open.index) + `<svg width="${size}" height="${Math.round(size * ratio * 100) / 100}"${extra}${attrs}>` + svg.slice(open.index + open[0].length);
  }
  function loadImage(src, cors) {
    return new Promise(done => {
      let img, timer;
      try { img = typeof Image === 'function' ? new Image() : document.createElement('img'); } catch { return done(null); }
      const fin = v => { clearTimeout(timer); img.onload = img.onerror = null; done(v); };
      img.onload = () => fin(img);
      img.onerror = () => fin(null);
      if (cors) img.crossOrigin = 'anonymous';
      timer = setTimeout(() => fin(null), 20000);
      try { img.src = src; } catch { fin(null); }
    });
  }
  const themeKey = () => { try { return document.documentElement.dataset.theme || ''; } catch { return ''; } };

  // One layer of a set in a state: the dusk / night group when it exists, else the day layers.
  const setLayerSvg = (asset, state, layer) => ((state && asset.set.states[state]) || asset.set.layers)[layer];

  function toImage(ref, opts = {}) {
    const color = opts.color || tokenValue('--vz-ink') || '#111827';
    const sizeOpt = Number(opts.size) > 0 ? Number(opts.size) : 0;
    const state = opts.state || '';
    const layer = SET_LAYERS.includes(opts.layer) ? opts.layer : '';
    const key = `${String(ref ?? '').trim()}|${color}|${sizeOpt}|${state}|${layer}|${themeKey()}`;
    if (imgCache.has(key)) return imgCache.get(key);
    const p = (async () => {
      const asset = await resolve(ref);
      if (!asset) return null;
      const size = sizeOpt || (asset.set ? 640 : 64);
      let img = null;
      if (asset.kind === 'url') {
        img = await loadImage(asset.url, true);
      } else {
        const svg = asset.kind === 'emoji'
          ? wrapSvg(`<text x="12" y="12" text-anchor="middle" dominant-baseline="central" font-size="20">${esc(asset.emoji)}</text>`)
          : asset.set && layer
            ? setLayerSvg(asset, state, layer)
            : ((state && asset.states && asset.states[state]) || asset.svg);
        img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sizeSvg(concretize(svg, color), size)), false);
      }
      if (img) { try { img.width = size; } catch {} }
      return img;
    })().catch(() => null);
    imgCache.set(key, p);
    p.then(v => { if (!v && imgCache.get(key) === p) imgCache.delete(key); });
    return p;
  }

  // The three layer images of a set, back to front, plus the ground line: what an engine needs for parallax.
  async function setLayers(ref, state, opts = {}) {
    const asset = await resolve(ref);
    if (!asset || !asset.set) return null;
    const st = state && asset.set.states[state] ? state : '';
    const imgs = await Promise.all(SET_LAYERS.map(layer => toImage(ref, { ...opts, state: st, layer })));
    return { far: imgs[0], mid: imgs[1], near: imgs[2], ground: asset.ground };
  }

  // ---------- Wire up ----------
  VZ.assets = {
    register, resolve, list, toImage, setLayers, parse,
    sanitize: sanitizeSvg,
    prefixes: () => [...registry.keys()],
    packs: () => [...packs.values()].map(p => ({ name: p.name, label: p.label, license: p.license, source: p.source, count: p.items.length })),
    builtinPacks: () => BUILTIN_PACKS.slice(),
    loadBuiltin: name => ensureBuiltin(name).then(p => (p ? { name: p.name, license: p.license, count: p.items.length } : null)),
    // Normalize a short alias to its canonical ref: everyday:tv -> pack:everyday/tv (other refs are returned trimmed).
    canonical: ref => {
      const s = String(ref ?? '').trim();
      const m = /^(everyday|set):(.+)$/i.exec(s);
      return m ? `pack:${m[1].toLowerCase() === 'set' ? 'sets' : 'everyday'}/${m[2].trim()}` : s;
    },
    licenses: LICENSES.slice(),
    clearCache() { cache.clear(); imgCache.clear(); },
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    // Illustration art bakes theme-dependent colors in at resolve time.
    document.addEventListener('vz:theme', () => { for (const k of [...cache.keys()]) if (k.startsWith('illust:')) cache.delete(k); });
  }
  VZ.loadPack = loadPack;
  VZ.registerAssetPack = loadPack;

  register('lucide', resolveLucide, { label: 'Lucide icons', license: 'ISC', list: listLucide });
  register('stamp', resolveStamp, { label: 'VizBox scene props', license: 'Apache-2.0', list: listStamps });
  register('illust', resolveIllust, { label: 'VizBox illustrations', license: 'CC0-1.0 / MIT / Apache-2.0', list: listIllusts });
  register('pack', resolvePackItem, { label: 'Asset packs (built-in everyday, sets + loaded)', license: '', list: listPacks });
  register('everyday', resolveEveryday, { label: 'Everyday objects (alias of pack:everyday/)', license: 'Apache-2.0' });
  register('set', resolveSet, { label: 'Background sets (alias of pack:sets/)', license: 'Apache-2.0' });
  register('emoji', resolveEmoji, { label: 'Emoji', license: '' });
  register('svg', resolveInlineSvg, { label: 'Inline SVG', license: '' });
})();
