/* vz-iso — Pure-SVG tactile 2.5D isometric architecture & interactive multi-step explainer engine.
   <vz-iso [title="Capacity Scaling"] [caption="…"] [exportable] [no-tools] [step="2"] [hash-steps] [tokens]>
     <script type="text/plain">
       kpi "DAILY USERS" "12M" accent
       note "THE BRIEF" : 12M daily users | Peak 5x traffic | Zero downtime
       group vpc "Cloud VPC" 1,0..4,2 tone=accent [color="#2563eb"] [z=1]
       node users [crowd]   "Shoppers"   at 0,1 tone=muted
       node gw    [gateway] "API Gate"   at 2,1 tone=accent load=45%
       node gpu   [custom]  "H100 Pod"   at 3,0 shape=tall icon="cpu" color="#7c3aed" load=78% badge="hot!"
       node pay   [card]    "Payments"   at 3,2 tone=idea sub="Stripe"
       node db    [db]      "Postgres"   at 4,1,1 tone=ok
       users -> gw  : "HTTPS" (request)
       gw    -> gpu : "Infer" (request)
       gpu   -> db  : "Write TX" (write) via=4,0;4,1 curve
       db    -> gpu : "200 OK" (response)
     </script>
   </vz-iso>
   Built-in kinds: crowd|users, cluster|k8s (count=N), db, laptop|client, phone|mobile, gateway|lb, server, service|api,
   cart|orders, card|payments, cache|redis, queue|kafka, cdn|dns, shield|auth, llm|ai, bucket|storage, image (src=…), custom.
   Node attrs:
     - icon="…"   : Lucide name ("cpu", "rocket", auto-loads iconsPack/lucide), inline SVG ("svg:<path .../>"),
                    DOM ref ("#my-icon-id"), emoji ("emoji:🚀" or "🚀"), image URL ("https://…", "data:image/…"),
                    a custom name registered via VZ.registerIsoIcon(name, svgInnerOrFn), or a shared-registry reference
                    with a prefix ("lucide:cpu", "stamp:…", "illust:…", "pack:everyday/motorbike" or its alias "everyday:motorbike",
                    any "pack:<name>/<id>") resolved through VZ.assets.resolve(ref)
                    (async: a placeholder shows until it arrives, then that icon is re-rendered; without VZ.assets a
                    "lucide:" prefix still falls back to the local Lucide lookup).
     - shape=…    : cube | slab | cylinder | stack | tall | wide | pill.
     - color="#…" : custom hex override (auto-generates harmonious 2-tone Light & Dark jewel gradients; works on group too).
     - tone=accent|info|ok|warn|bad|idea|muted, load=80%, badge="…", sub="…", count=6.
     - at x,y,z   : z = floors above the ground (fractions allowed; 1 floor = 1.6 block heights). The block is drawn raised
                    on a soft pillar with a ground shadow; its label plate and edges follow it. `z=2` also works as an attribute.
     - src="…"    : for [image] nodes: the picture is laid on the top face as an isometric decal (https URL, relative path
                    or data:image URI). A dashed placeholder shows while loading and stays if the load fails.
   Group attrs: tone, color, z=N (a raised platform with corner posts to the ground).
   Edge syntax: a -> b : "Label" (flags) [via=x,y;x,y] [curve]
     - flags: request|response|write|failed|handshake, a tone name, dashed (also --> dashed, <-> bidirectional), curve.
     - via=x,y;x,y : waypoints in grid coordinates (an optional third number is a floor): the edge becomes a rounded
                    polyline through them; the label sits on the middle segment and the packets follow the same path.
     - curve      : smooth bezier through the waypoints (or a gentle arc / bend when there are none).
   Multi-step walkthrough: add 1+ blocks starting with `step "Title" [badge=PROBLEM|TECHNIQUE|SOLUTION] [inherit]`,
   plus `explain "…"`, `tip "…"`, `change +|-|~ …`, `kpi "LABEL" "VALUE" [tone]`, `note "TITLE" : Line 1 | Line 2`.
     - `step "Title" inherit` starts from the previous step's nodes, edges, groups, kpis and notes. Inside it:
       redeclaring a node/group/edge (same id, or same from->to) overrides it, a new kpi/note with the same label/title
       replaces it, `remove <id>` drops a node (and its edges) or a group, `remove a -> b` drops an edge,
       `remove node <id>` / `remove group <id>` / `remove kpi "LABEL"` / `remove note "TITLE"` are the explicit forms.
       The +/-/~ `change` lines for what was added, removed or changed are generated automatically unless the step has
       its own `change` lines. Switching steps animates the difference (fade in, fade out, slide) unless the reader
       prefers reduced motion (read live).
   Deep links: `step="2"` (1-based number or step title) opens that step; el.goto(2) / el.goto("Title") switches
   (also el.step, el.stepCount, and a bubbling `vz:iso-step` event with {step,total,title}); with the `hash-steps`
   attribute the step number is kept in the URL hash as #<element-id>.step=2 (several elements join with &).
   DSL diagnostics: every line that cannot be used (unknown statement, unquoted label, unknown node id in an edge, unknown
   kind/shape/tone/attribute/flag, bad color, bad via) is listed in a <details class="vz-dsl-warn"> under the diagram as
   "line N: <text>: <reason> (did you mean …?)" and in console.warn; everything that parsed still renders. An unknown
   kind is drawn as a plain cube. Line numbers count from the first line of the block (blank lines at the start are
   dropped). VZ.parseIsoDSL(src).warnings returns the same list.
   Text: labels are measured with a canvas 2D context (NFC-normalized, so Vietnamese capitals, combining marks and
   emoji get real widths) and wrap to 2 lines with an ellipsis; without a canvas a heuristic is used.
   Theme: the tone palettes keep their built-in look. To follow the page tokens set the `tokens` attribute (or
   `--vz-iso-tokens: 1`) to derive tones from --vz-accent/ok/warn/bad/idea/accent2/muted, or set any of
   --vz-iso-accent|info|ok|warn|bad|idea|muted to a hex color to override one tone.
   JS Extension APIs:
     - VZ.registerIsoIcon(name, svgInnerOrFn)
     - VZ.registerIsoKind(name, (g, ctx) => …)
         ctx: { proj, node, tone, palette, el, cx, cy, fpScale, z, drawBlock(opts), drawCylinder(opts), drawIcon(spec, x, y, opts),
                drawImage(src, opts), resolveAsset(ref) }
         proj is already shifted by the node's elevation. drawImage(src = node.src, { x, y, z, sx, sy, fit }) lays a picture
         on a face of the block (default: its top); resolveAsset(ref) returns a Promise of
         { ref, kind: 'svg'|'image', markup | href } (or null) and warms the cache, so a following ctx.drawIcon(ref) draws
         synchronously. Example:
           VZ.registerIsoKind('badge-card', (g, ctx) => {
             ctx.drawBlock({ shape: 'slab' });
             if (ctx.node.src) ctx.drawImage(ctx.node.src, { sx: 0.5, sy: 0.5 });
             else ctx.resolveAsset('stamp:rocket').then(a => { if (a) ctx.drawIcon('stamp:rocket'); });
           });
         A node `node c1 [badge-card] "Card" at 1,1 src="logo.png"` then draws through it.
   In Markdown: ```iso [title="…"]. Zero dependencies, animated packets, 6 themes, crisp SVG & 2x PNG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null && v !== '') n.setAttribute(k, String(v));
    }
    if (text !== null && text !== undefined) n.textContent = String(text);
    return n;
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const f1 = n => Number(n).toFixed(1);

  const TONE_KEYS = new Set(['accent', 'info', 'ok', 'warn', 'bad', 'idea', 'muted']);
  const SHAPE_KEYS = new Set(['cube', 'slab', 'cylinder', 'stack', 'tall', 'wide', 'pill']);
  const PACKET_TYPES = ['request', 'response', 'failed', 'write', 'handshake'];
  const PACKET_ALIASES = {
    request: 'request', req: 'request',
    response: 'response', res: 'response', back: 'response', reply: 'response',
    failed: 'failed', fail: 'failed', err: 'failed', error: 'failed',
    write: 'write', mutation: 'write',
    handshake: 'handshake', hs: 'handshake', sync: 'handshake',
  };

  // Open extensibility registries
  const ISO_ICONS = new Map();
  const ISO_KINDS = new Map();

  // ---------- Pure-JS Hex Color Mixer (Theme-Adaptive 2-Tone Gradients) ----------
  function normalizeHex(raw) {
    const s = String(raw || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase();
    }
    return '';
  }

  function hexToRgb(hex) {
    const h = normalizeHex(hex) || '#3b82f6';
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }

  function mixHex(hexA, hexB, weightB) {
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    const w = clamp(weightB, 0, 1);
    const ch = (a, b) => Math.round(a + (b - a) * w).toString(16).padStart(2, '0');
    return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`;
  }

  function makeCustomTone(hex, pal) {
    const h = normalizeHex(hex);
    if (!h) return pal.tones.accent;
    if (pal.dark) {
      const bg = pal.stageBg || '#111318';
      return {
        top0: mixHex(h, bg, 0.50),
        top1: mixHex(h, bg, 0.64),
        side0: mixHex(h, bg, 0.76),
        side1: mixHex(h, bg, 0.85),
        glyph: mixHex(h, '#ffffff', 0.80),
        edge: mixHex(h, '#ffffff', 0.28),
        stroke: mixHex(h, '#ffffff', 0.42),
        groupFill: mixHex(h, bg, 0.84),
        groupStroke: mixHex(h, '#ffffff', 0.30),
      };
    }
    return {
      top0: mixHex(h, '#ffffff', 0.78),
      top1: mixHex(h, '#ffffff', 0.60),
      side0: mixHex(h, '#ffffff', 0.34),
      side1: mixHex(h, '#141210', 0.14),
      glyph: mixHex(h, '#0f0e0d', 0.45),
      edge: mixHex(h, '#0f0e0d', 0.12),
      groupFill: mixHex(h, '#ffffff', 0.89),
      groupStroke: h,
    };
  }

  // ---------- Safe SVG Sanitization & Lucide / Custom Icon Resolvers ----------
  const ALLOWED_SVG_TAGS = new Set([
    'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
    'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'use',
  ]);

  function importSafeSvgNodes(target, source) {
    for (const child of source.childNodes || []) {
      if (child.nodeType === 3) {
        if (child.nodeValue && target.tagName && /^(text|tspan)$/i.test(target.tagName)) {
          target.append(document.createTextNode(child.nodeValue));
        }
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.localName || child.tagName;
      if (!ALLOWED_SVG_TAGS.has(tag)) continue;
      const copy = document.createElementNS(NS, tag);
      for (const attr of child.attributes || []) {
        const name = attr.name;
        const low = name.toLowerCase();
        if (low.startsWith('on') || low === 'style') continue;
        if ((low === 'href' || low === 'xlink:href') && /^\s*(javascript|vbscript):/i.test(attr.value)) continue;
        copy.setAttribute(name, attr.value);
      }
      importSafeSvgNodes(copy, child);
      target.append(copy);
    }
  }

  function parseSafeSvgMarkup(markup) {
    if (typeof DOMParser !== 'function') return null;
    try {
      const doc = new DOMParser().parseFromString(`<svg xmlns="${NS}">${markup}</svg>`, 'image/svg+xml');
      if (doc.querySelector('parsererror')) return null;
      return doc.documentElement;
    } catch {
      return null;
    }
  }

  const toPascal = s => String(s || '').replace(/(^|[-_\s]+)([a-z0-9])/gi, (_m, _sep, ch) => ch.toUpperCase());
  const isSafeImageUrl = s => /^(https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);|\.{0,2}\/)/i.test(s);
  const isEmojiSpec = s => /^emoji:/i.test(s) || /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s);
  const isLucideCandidate = s => /^[a-z][a-z0-9-]*$/i.test(s);

  function resolveLucideEntry(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return null;
    if (typeof VZ !== 'undefined' && VZ.icons && VZ.icons[key]) return { kind: 'markup', body: VZ.icons[key] };
    if (typeof window !== 'undefined' && window.VZ_ICONS && window.VZ_ICONS[key]) return { kind: 'markup', body: window.VZ_ICONS[key] };
    if (typeof window !== 'undefined' && window.lucide && window.lucide.icons) {
      const desc = window.lucide.icons[toPascal(key)];
      if (Array.isArray(desc)) return { kind: 'nodes', nodes: desc };
    }
    return null;
  }

  // ---------- Shared asset registry bridge (VZ.assets.resolve) ----------
  const ASSET_RE = /^(lucide|stamp|illust|pack|everyday):/i;
  const ASSET_CACHE = new Map(); // ref -> normalized asset, or false when it could not be resolved
  const ASSET_INFLIGHT = new Map();
  const hasAssetApi = () => typeof VZ !== 'undefined' && Boolean(VZ.assets) && typeof VZ.assets.resolve === 'function';

  // Accepts the shapes a registry can hand back (markup string, url, { svg | markup | inner+vb | href | url }).
  function normalizeAsset(res, ref) {
    if (!res) return null;
    const svgOut = (markup, colored) => (markup ? { ref, kind: 'svg', markup, colored: Boolean(colored) || /\b(?:fill|stroke)=["'](?!none|currentColor)/i.test(markup) } : null);
    if (typeof res === 'string') {
      const t = res.trim();
      if (t.startsWith('<')) return svgOut(t, false);
      return isSafeImageUrl(t) ? { ref, kind: 'image', href: t } : null;
    }
    if (typeof res !== 'object') return null;
    if (res.kind === 'emoji' && res.emoji) return { ref, kind: 'emoji', emoji: String(res.emoji) };
    const markup = [res.markup, res.svg, res.html, res.outerHTML].find(v => typeof v === 'string' && v.includes('<'));
    if (markup) return svgOut(markup, res.colorScene === true || res.colored === true);
    if (typeof res.inner === 'string') {
      const vb = res.vb || res.viewBox || '0 0 24 24';
      return svgOut(`<svg xmlns="${NS}" viewBox="${vb}">${res.inner}</svg>`, res.colorScene === true || res.colored === true);
    }
    const href = [res.href, res.url, res.dataUrl, res.src].find(v => typeof v === 'string' && isSafeImageUrl(v));
    return href ? { ref, kind: 'image', href } : null;
  }

  // Async lookup through VZ.assets; results are cached so later draws are synchronous.
  function resolveAssetRef(ref) {
    const key = String(ref || '').trim();
    if (!key) return Promise.resolve(null);
    if (ASSET_CACHE.has(key)) return Promise.resolve(ASSET_CACHE.get(key) || null);
    if (!hasAssetApi()) return Promise.resolve(null);
    if (!ASSET_INFLIGHT.has(key)) {
      ASSET_INFLIGHT.set(key, Promise.resolve()
        .then(() => VZ.assets.resolve(key))
        .then(res => normalizeAsset(res, key), () => null)
        .then(asset => { ASSET_CACHE.set(key, asset || false); ASSET_INFLIGHT.delete(key); return asset; }));
    }
    return ASSET_INFLIGHT.get(key);
  }

  // ---------- Theme-Adaptive Tactile 2.5D Palettes (All 6 Themes) ----------
  const LIGHT_TONES = {
    accent: { top0: '#e2eeff', top1: '#bdd8fe', side0: '#91befb', side1: '#5c9cf5', glyph: '#1d3f8a', edge: '#2563eb', groupFill: '#eff6ff', groupStroke: '#3b82f6' },
    info:   { top0: '#dff6fd', top1: '#b7e6fa', side0: '#7ed1f5', side1: '#3ab4ea', glyph: '#0c4a6e', edge: '#0284c7', groupFill: '#f0f9ff', groupStroke: '#0ea5e9' },
    ok:     { top0: '#dcfce7', top1: '#b6f4cc', side0: '#80e6a8', side1: '#42cc7d', glyph: '#14532d', edge: '#15803d', groupFill: '#f0fdf4', groupStroke: '#22c55e' },
    warn:   { top0: '#fef4cc', top1: '#fde28a', side0: '#fbc94b', side1: '#ea9b12', glyph: '#78350f', edge: '#b45309', groupFill: '#fffbeb', groupStroke: '#f59e0b' },
    bad:    { top0: '#fee4e2', top1: '#fec7c3', side0: '#fb9c96', side1: '#ee6a64', glyph: '#7f1d1d', edge: '#dc2626', groupFill: '#fef2f2', groupStroke: '#ef4444' },
    idea:   { top0: '#efe9fe', top1: '#dcd2fe', side0: '#c0affc', side1: '#9d82f7', glyph: '#4c1d95', edge: '#7c3aed', groupFill: '#f5f3ff', groupStroke: '#8b5cf6' },
    muted:  { top0: '#f5f2ea', top1: '#e6e0d4', side0: '#d2cab9', side1: '#b8ae9b', glyph: '#292524', edge: '#57534e', groupFill: '#f7f4ee', groupStroke: '#a8a29e' },
  };

  const MONO_TONES = {
    accent: { top0: '#ebebeb', top1: '#d8d8d8', side0: '#bababa', side1: '#969696', glyph: '#141414', edge: '#1f1f1f', groupFill: '#f5f5f5', groupStroke: '#737373' },
    info:   { top0: '#f2f2f2', top1: '#e0e0e0', side0: '#c4c4c4', side1: '#a3a3a3', glyph: '#1a1a1a', edge: '#404040', groupFill: '#f7f7f7', groupStroke: '#8a8a8a' },
    ok:     { top0: '#e8f0ea', top1: '#d2e2d6', side0: '#acc7b3', side1: '#86a990', glyph: '#163522', edge: '#265c3a', groupFill: '#f2f6f3', groupStroke: '#6b9477' },
    warn:   { top0: '#f4eee0', top1: '#e8dcc2', side0: '#d1be94', side1: '#b59c67', glyph: '#402c0a', edge: '#855a14', groupFill: '#f8f5ee', groupStroke: '#a68b53' },
    bad:    { top0: '#f5e7e7', top1: '#e8cfcf', side0: '#d2a8a8', side1: '#b87f7f', glyph: '#4a1414', edge: '#992828', groupFill: '#f9f2f2', groupStroke: '#b36b6b' },
    idea:   { top0: '#eeebf4', top1: '#dcd6e8', side0: '#bdb3d1', side1: '#9a8cb5', glyph: '#2a1c47', edge: '#594285', groupFill: '#f5f3f8', groupStroke: '#8b7ca8' },
    muted:  { top0: '#f6f6f6', top1: '#e8e8e8', side0: '#d1d1d1', side1: '#b5b5b5', glyph: '#262626', edge: '#525252', groupFill: '#f8f8f8', groupStroke: '#a3a3a3' },
  };

  const DARK_TONES = {
    accent: { top0: '#274f8a', top1: '#1d3c6d', side0: '#152d54', side1: '#0e203d', glyph: '#dbeafe', edge: '#60a5fa', stroke: '#7ab4f9', groupFill: '#12223d', groupStroke: '#60a5fa' },
    info:   { top0: '#17576e', top1: '#114357', side0: '#0d3242', side1: '#092430', glyph: '#cffafe', edge: '#38bdf8', stroke: '#5eead4', groupFill: '#0e2838', groupStroke: '#38bdf8' },
    ok:     { top0: '#195a3e', top1: '#134730', side0: '#0d3423', side1: '#092519', glyph: '#d1fae5', edge: '#4ade80', stroke: '#6ee7b7', groupFill: '#0e2a1e', groupStroke: '#4ade80' },
    warn:   { top0: '#734c16', top1: '#59390e', side0: '#422908', side1: '#301d05', glyph: '#fef3c7', edge: '#fbbf24', stroke: '#fcd34d', groupFill: '#2c1f0c', groupStroke: '#fbbf24' },
    bad:    { top0: '#75242f', top1: '#5c1b24', side0: '#441219', side1: '#310c11', glyph: '#ffe4e6', edge: '#fb7185', stroke: '#fda4af', groupFill: '#2d1218', groupStroke: '#fb7185' },
    idea:   { top0: '#4c3082', top1: '#3a2266', side0: '#2b184d', side1: '#1e1038', glyph: '#f3e8ff', edge: '#c084fc', stroke: '#d8b4fe', groupFill: '#20153b', groupStroke: '#c084fc' },
    muted:  { top0: '#2e3545', top1: '#232938', side0: '#1a1f2b', side1: '#121620', glyph: '#e2e8f0', edge: '#94a3b8', stroke: '#94a3b8', groupFill: '#181d29', groupStroke: '#64748b' },
  };

  // Resolve any CSS color (hex, rgb(), hsl(), color-mix() result, named) to #rrggbb through the canvas parser.
  function cssColorToHex(value) {
    const v = String(value || '').trim();
    if (!v) return '';
    const direct = normalizeHex(v);
    if (direct) return direct;
    const cx = getMeasureCtx();
    if (!cx) return '';
    try {
      const probe = c => { cx.fillStyle = c; cx.fillStyle = v; return String(cx.fillStyle); };
      const a = probe('#000000');
      const b = probe('#ffffff');
      if (a !== b) return '';
      const hex = normalizeHex(a);
      if (hex) return hex;
      const m = a.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
      return m ? `#${[m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('')}` : '';
    } catch { return ''; }
  }

  const TOKEN_TONES = { accent: '--vz-accent', info: '--vz-accent2', ok: '--vz-ok', warn: '--vz-warn', bad: '--vz-bad', idea: '--vz-idea', muted: '--vz-muted' };

  // The built-in palettes are the default look. A host can opt in to its own tokens:
  //   --vz-iso-<tone>: #hex      overrides one tone,
  //   --vz-iso-tokens: 1 / <vz-iso tokens>   derives every tone and the stage colors from --vz-* tokens.
  function applyTokenPalette(pal, host) {
    if (!host || typeof getComputedStyle !== 'function') return pal;
    let cs;
    try { cs = getComputedStyle(host); } catch { return pal; }
    const tok = name => cssColorToHex(cs.getPropertyValue(name));
    const fromTokens = (typeof host.hasAttribute === 'function' && host.hasAttribute('tokens'))
      || /^(1|true|on|yes)$/i.test(cs.getPropertyValue('--vz-iso-tokens').trim());
    const out = { ...pal, tones: { ...pal.tones } };
    let touched = false;
    for (const key of Object.keys(TOKEN_TONES)) {
      const hex = tok(`--vz-iso-${key}`) || (fromTokens ? tok(TOKEN_TONES[key]) : '');
      if (hex) { out.tones[key] = makeCustomTone(hex, out); touched = true; }
    }
    if (fromTokens) {
      const map = {
        stageBg: '--vz-surface', gridStroke: '--vz-line', ink: '--vz-ink', inkSoft: '--vz-ink2', edgeInk: '--vz-ink',
        pillBg: '--vz-surface-2', pillStroke: '--vz-ink', loadOk: '--vz-ok', loadWarn: '--vz-warn', loadBad: '--vz-bad',
      };
      for (const [k, t] of Object.entries(map)) {
        const hex = tok(t);
        if (hex) { out[k] = hex; touched = true; }
      }
    }
    return touched ? out : pal;
  }

  function getThemePalette(host) {
    return applyTokenPalette(basePalette(), host);
  }

  function basePalette() {
    const theme = (typeof VZ !== 'undefined' && typeof VZ.theme === 'function') ? VZ.theme() : 'light';
    if (theme === 'dark') {
      return {
        theme, dark: true,
        stageBg: '#111318', gridStroke: '#222634',
        ink: '#e5e9f2', inkSoft: '#9aa5bc', edgeInk: '#8b99b5',
        pillBg: '#181c25', pillStroke: '#4c5770',
        shadow: '#000000', shadowOp: 0.5,
        noteBg: '#171c27', noteBorder: '#475569', noteHeadBg: '#1f293d', noteAccent: '#fbbf24',
        legendBg: '#161a23', legendBorder: '#343c4f',
        loadTrack: '#2a3142', loadOk: '#4ade80', loadWarn: '#fbbf24', loadBad: '#fb7185',
        pkt: { request: '#fb923c', response: '#4ade80', failed: '#fb7185', write: '#c084fc', handshake: '#34d399', halo: '#111318' },
        tones: DARK_TONES,
      };
    }
    if (theme === 'blueprint') {
      return {
        theme, dark: true,
        stageBg: '#0b182e', gridStroke: '#1a345a',
        ink: '#e0eeff', inkSoft: '#8eb1dc', edgeInk: '#7bb5ea',
        pillBg: '#102342', pillStroke: '#3c71aa',
        shadow: '#020814', shadowOp: 0.55,
        noteBg: '#112647', noteBorder: '#38bdf8', noteHeadBg: '#17345e', noteAccent: '#38bdf8',
        legendBg: '#0f213d', legendBorder: '#284d7e',
        loadTrack: '#1c3761', loadOk: '#4ade80', loadWarn: '#fbbf24', loadBad: '#fb7185',
        pkt: { request: '#fb923c', response: '#4ade80', failed: '#fb7185', write: '#c084fc', handshake: '#5eead4', halo: '#0b182e' },
        tones: DARK_TONES,
      };
    }
    if (theme === 'paper') {
      return {
        theme, dark: false,
        stageBg: '#f9f6ef', gridStroke: '#e6dfd1',
        ink: '#211d19', inkSoft: '#615a51', edgeInk: '#2f2a24',
        pillBg: '#fdfcf8', pillStroke: '#211d19',
        shadow: '#211d19', shadowOp: 0.14,
        noteBg: '#fffdf5', noteBorder: '#211d19', noteHeadBg: '#f1eadc', noteAccent: '#0f766e',
        legendBg: '#fdfcf8', legendBorder: '#cfc6b6',
        loadTrack: '#e4ddd0', loadOk: '#15803d', loadWarn: '#d97706', loadBad: '#dc2626',
        pkt: { request: '#f97316', response: '#16a34a', failed: '#ef4444', write: '#7c3aed', handshake: '#15803d', halo: '#ffffff' },
        tones: LIGHT_TONES,
      };
    }
    if (theme === 'sepia') {
      return {
        theme, dark: false,
        stageBg: '#f8f2e6', gridStroke: '#e3d5be',
        ink: '#292017', inkSoft: '#6a5b4a', edgeInk: '#362a1e',
        pillBg: '#fffdf8', pillStroke: '#292017',
        shadow: '#292017', shadowOp: 0.15,
        noteBg: '#fef9ec', noteBorder: '#292017', noteHeadBg: '#f2e6cf', noteAccent: '#b45309',
        legendBg: '#fffdf8', legendBorder: '#d2c2a7',
        loadTrack: '#e3d5be', loadOk: '#047857', loadWarn: '#b45309', loadBad: '#b91c1c',
        pkt: { request: '#ea580c', response: '#059669', failed: '#dc2626', write: '#7c3aed', handshake: '#047857', halo: '#fffdf8' },
        tones: LIGHT_TONES,
      };
    }
    if (theme === 'mono') {
      return {
        theme, dark: false,
        stageBg: '#fafafa', gridStroke: '#e5e5e5',
        ink: '#141414', inkSoft: '#545454', edgeInk: '#262626',
        pillBg: '#ffffff', pillStroke: '#141414',
        shadow: '#000000', shadowOp: 0.13,
        noteBg: '#ffffff', noteBorder: '#141414', noteHeadBg: '#f2f2f2', noteAccent: '#262626',
        legendBg: '#ffffff', legendBorder: '#cccccc',
        loadTrack: '#e5e5e5', loadOk: '#15803d', loadWarn: '#b45309', loadBad: '#b91c1c',
        pkt: { request: '#f97316', response: '#16a34a', failed: '#dc2626', write: '#6d28d9', handshake: '#15803d', halo: '#ffffff' },
        tones: MONO_TONES,
      };
    }
    return {
      theme: 'light', dark: false,
      stageBg: '#fcfbf9', gridStroke: '#e8e4dc',
      ink: '#211e1b', inkSoft: '#5e5952', edgeInk: '#2c2824',
      pillBg: '#ffffff', pillStroke: '#211e1b',
      shadow: '#211e1b', shadowOp: 0.14,
      noteBg: '#fffdf7', noteBorder: '#211e1b', noteHeadBg: '#f5efe2', noteAccent: '#d97706',
      legendBg: '#ffffff', legendBorder: '#d6d1c7',
      loadTrack: '#e6e3dc', loadOk: '#16a34a', loadWarn: '#d97706', loadBad: '#dc2626',
      pkt: { request: '#f97316', response: '#16a34a', failed: '#ef4444', write: '#7c3aed', handshake: '#16a34a', halo: '#ffffff' },
      tones: LIGHT_TONES,
    };
  }

  // ---------- Text measuring: real canvas metrics first, heuristic fallback ----------
  const nfc = s => {
    const t = String(s ?? '');
    try { return t.normalize('NFC'); } catch { return t; }
  };
  let measureCtx; // undefined = not probed yet, null = no canvas available
  const measureCache = new Map();
  const fontCache = {};

  function getMeasureCtx() {
    if (measureCtx !== undefined) return measureCtx;
    measureCtx = null;
    try {
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const cv = document.createElement('canvas');
        const cx = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
        if (cx && typeof cx.measureText === 'function') measureCtx = cx;
      }
    } catch { measureCtx = null; }
    return measureCtx;
  }

  // The label fonts are CSS variables, which a canvas cannot resolve by itself.
  function fontFamily(mono) {
    const key = mono ? 'mono' : 'sans';
    if (fontCache[key]) return fontCache[key];
    let fam = '';
    try {
      fam = getComputedStyle(document.documentElement).getPropertyValue(mono ? '--vz-mono' : '--vz-sans').trim();
    } catch {}
    fontCache[key] = fam || (mono ? 'ui-monospace, Menlo, Consolas, monospace' : 'system-ui, -apple-system, "Segoe UI", sans-serif');
    return fontCache[key];
  }

  function heuristicWidth(s, fontSize, mono) {
    let units = 0;
    for (const ch of s) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x300 && cp <= 0x36f) continue; // combining marks add no advance
      if (mono) { units += 0.62; continue; }
      if (cp >= 0x2e80 && cp < 0xd800) units += 1.0; // CJK
      else if (cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf)) units += 1.15; // emoji
      else if ('ilI1|.,:;!\'` '.includes(ch)) units += 0.36;
      else if ('MWQO@#%&'.includes(ch)) units += 0.82;
      else if ((ch >= 'A' && ch <= 'Z') || (ch !== ch.toLowerCase() && ch === ch.toUpperCase())) units += 0.67;
      else units += 0.56;
    }
    return units * fontSize;
  }

  // spacing = extra letter-spacing in px per character
  function measureText(str, fontSize = 11.5, mono = false, weight = 600, spacing = 0) {
    const s = nfc(str);
    if (!s) return 0;
    const extra = spacing ? spacing * [...s].length : 0;
    const cx = getMeasureCtx();
    if (cx) {
      const key = `${mono ? 'm' : 's'}|${weight}|${fontSize}|${s}`;
      let w = measureCache.get(key);
      if (w === undefined) {
        try {
          cx.font = `${weight} ${fontSize}px ${fontFamily(mono)}`;
          w = cx.measureText(s).width;
        } catch { w = NaN; }
        if (!Number.isFinite(w)) w = heuristicWidth(s, fontSize, mono);
        measureCache.set(key, w);
      }
      return w + extra;
    }
    return heuristicWidth(s, fontSize, mono) + extra;
  }

  function ellipsize(str, maxW, fontSize, mono, weight) {
    let s = nfc(str).trimEnd();
    if (measureText(s, fontSize, mono, weight) <= maxW) return s;
    const chars = [...s];
    while (chars.length > 1) {
      chars.pop();
      const cand = `${chars.join('').trimEnd()}…`;
      if (measureText(cand, fontSize, mono, weight) <= maxW) return cand;
    }
    return '…';
  }

  // Wrap a label to at most maxLines lines of maxW pixels; the last line ends with an ellipsis when text is cut.
  function wrapLabel(text, maxW, fontSize = 12, mono = false, weight = 600, maxLines = 2) {
    const s = nfc(text).replace(/\s+/g, ' ').trim();
    const w = t => measureText(t, fontSize, mono, weight);
    if (!s || w(s) <= maxW) return { lines: [s], truncated: false };
    const items = [];
    s.split(' ').forEach((word, wi) => {
      if (w(word) <= maxW) { items.push({ t: word, sep: wi ? ' ' : '' }); return; }
      let chunk = '';
      let first = true;
      for (const ch of word) {
        if (chunk && w(chunk + ch) > maxW) {
          items.push({ t: chunk, sep: first ? (wi ? ' ' : '') : '' });
          first = false;
          chunk = '';
        }
        chunk += ch;
      }
      if (chunk) items.push({ t: chunk, sep: first ? (wi ? ' ' : '') : '' });
    });
    const lines = [];
    let cur = '';
    let i = 0;
    for (; i < items.length; i++) {
      const it = items[i];
      const cand = cur ? cur + it.sep + it.t : it.t;
      if (w(cand) <= maxW) { cur = cand; continue; }
      if (lines.length + 1 >= maxLines) break;
      lines.push(cur);
      cur = it.t;
    }
    let truncated = false;
    if (i < items.length) {
      let rest = cur;
      for (let j = i; j < items.length; j++) rest += items[j].sep + items[j].t;
      cur = ellipsize(rest, maxW, fontSize, mono, weight);
      truncated = true;
    }
    lines.push(cur);
    return { lines, truncated };
  }

  // ---------- Shared DSL Parser (Strict Contract) ----------
  const DSL_KEYWORDS = ['step', 'explain', 'tip', 'change', 'kpi', 'note', 'group', 'node', 'remove'];
  const NODE_ATTRS = ['tone', 'load', 'badge', 'sub', 'count', 'icon', 'shape', 'color', 'src', 'z'];
  const GROUP_ATTRS = ['tone', 'color', 'z'];
  const EDGE_FLAG_WORDS = [
    'request', 'response', 'write', 'failed', 'handshake', 'req', 'res', 'back', 'reply', 'fail', 'err', 'error',
    'mutation', 'hs', 'sync', 'dashed', 'dash', 'both', 'bi', 'solid', 'curve',
    'accent', 'info', 'ok', 'warn', 'bad', 'idea', 'muted',
  ];
  const KNOWN_KINDS = new Set([
    'crowd', 'users', 'user', 'cluster', 'k8s', 'nodes', 'fleet',
    'db', 'database', 'postgres', 'mysql', 'sql', 'vector',
    'laptop', 'client', 'web', 'browser', 'phone', 'mobile', 'app',
    'gateway', 'lb', 'loadbalancer', 'proxy', 'ingress', 'router',
    'server', 'vm', 'host', 'compute', 'service', 'api', 'microservice', 'worker', 'fn',
    'cart', 'orders', 'shop', 'commerce', 'card', 'payments', 'billing', 'stripe', 'wallet',
    'cache', 'redis', 'kv', 'memcached', 'queue', 'kafka', 'mq', 'broker', 'bus', 'stream',
    'cdn', 'dns', 'edge', 'globe', 'cloud', 'shield', 'auth', 'waf', 'firewall', 'security', 'iam',
    'llm', 'ai', 'model', 'gpu', 'agent', 'bucket', 'storage', 's3', 'blob', 'disk',
    'custom', 'image',
  ]);

  function editDistance(a, b) {
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const row = [i];
      for (let j = 1; j <= n; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = row;
    }
    return prev[n];
  }

  // Closest candidate within a small edit distance, or ''.
  function suggest(word, candidates) {
    const w = String(word || '').toLowerCase();
    if (!w) return '';
    let best = '';
    let bestD = Infinity;
    for (const c of candidates) {
      const d = editDistance(w, String(c).toLowerCase());
      if (d < bestD) { bestD = d; best = String(c); }
    }
    return bestD <= Math.max(1, Math.min(3, Math.floor(w.length / 3))) ? best : '';
  }

  function makeStep(title = '', badge = '') {
    return {
      title,
      badge,
      explain: '',
      tip: '',
      changes: [],
      kpis: [],
      notes: [],
      groups: [],
      nodes: [],
      edges: [],
      inherit: false,
      autoChanges: false,
    };
  }

  function unquote(s) {
    const t = String(s || '').trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1);
    }
    return t;
  }

  function extractAttr(rest, name) {
    const re = new RegExp(`(?:^|\\s)${name}=(?:"([^"]*)"|'([^']*)'|([^\\s]+))`, 'i');
    const m = String(rest || '').match(re);
    return m ? (m[1] ?? m[2] ?? m[3] ?? '') : '';
  }

  // Replace quoted strings by placeholders so structural regexes cannot see inside them.
  function maskQuotes(s) {
    const store = [];
    const masked = String(s).replace(/"[^"]*"|'[^']*'/g, q => {
      store.push(q);
      return `\u0000${store.length - 1}\u0000`;
    });
    return { masked, restore: t => t.replace(/\u0000(\d+)\u0000/g, (_m, i) => store[+i]) };
  }

  // via=x,y;x,y[,z]  ->  [[x, y, z|null], ...]
  function parseViaPoints(raw) {
    const pts = [];
    const bad = [];
    for (const part of String(raw || '').split(';')) {
      const p = part.trim();
      if (!p) continue;
      const m = p.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?$/);
      if (m) pts.push([+m[1], +m[2], m[3] !== undefined ? +m[3] : null]);
      else bad.push(p);
    }
    return { pts, bad };
  }

  const NODE_DIFF_FIELDS = ['kind', 'label', 'sub', 'tone', 'load', 'badge', 'count', 'icon', 'shape', 'color', 'src'];
  const EDGE_DIFF_FIELDS = ['label', 'type', 'tone', 'dashed', 'both', 'curve'];
  const GROUP_DIFF_FIELDS = ['label', 'x1', 'y1', 'x2', 'y2', 'z', 'tone', 'color'];
  const edgeKey = e => `${e.from}>${e.to}`;
  const viaKey = e => JSON.stringify(e.via || []);

  // Structural difference between two resolved steps (by node/group id and edge from>to).
  function diffSteps(a, b) {
    const out = {
      nodes: { added: [], removed: [], changed: [], moved: [], detail: {} },
      edges: { added: [], removed: [], changed: [], detail: {} },
      groups: { added: [], removed: [], changed: [], detail: {} },
      empty: true,
    };
    const A = a || makeStep();
    const B = b || makeStep();
    const an = new Map(A.nodes.map(n => [n.id, n]));
    const bn = new Map(B.nodes.map(n => [n.id, n]));
    for (const n of B.nodes) {
      const o = an.get(n.id);
      if (!o) { out.nodes.added.push(n.id); continue; }
      const det = [];
      for (const f of NODE_DIFF_FIELDS) {
        if ((o[f] ?? '') !== (n[f] ?? '')) {
          if (f === 'load') det.push(`load ${o.load ?? 'none'}${o.load !== null && o.load !== undefined ? '%' : ''} -> ${n.load ?? 'none'}${n.load !== null && n.load !== undefined ? '%' : ''}`);
          else if (f === 'label') det.push(`renamed from "${o.label}"`);
          else det.push(`${f} ${o[f] || 'none'} -> ${n[f] || 'none'}`);
        }
      }
      const moved = o.x !== n.x || o.y !== n.y || (o.z || 0) !== (n.z || 0);
      if (moved) {
        const fmt = q => `${q.x},${q.y}${q.z ? `,${q.z}` : ''}`;
        det.push(`moved ${fmt(o)} -> ${fmt(n)}`);
        out.nodes.moved.push(n.id);
      }
      if (det.length) { out.nodes.changed.push(n.id); out.nodes.detail[n.id] = det; }
    }
    for (const n of A.nodes) if (!bn.has(n.id)) out.nodes.removed.push(n.id);

    const mapEdges = list => {
      const seen = new Map();
      const m = new Map();
      for (const e of list) {
        const k = edgeKey(e);
        const c = seen.get(k) || 0;
        seen.set(k, c + 1);
        m.set(`${k}#${c}`, e);
      }
      return m;
    };
    const ae = mapEdges(A.edges);
    const be = mapEdges(B.edges);
    for (const [k, e] of be) {
      const o = ae.get(k);
      if (!o) { out.edges.added.push({ from: e.from, to: e.to }); continue; }
      const det = [];
      for (const f of EDGE_DIFF_FIELDS) {
        if ((o[f] ?? '') !== (e[f] ?? '')) det.push(f === 'label' ? `label "${o.label}" -> "${e.label}"` : `${f} ${o[f] || 'none'} -> ${e[f] || 'none'}`);
      }
      if (viaKey(o) !== viaKey(e)) det.push('rerouted');
      if (det.length) { out.edges.changed.push({ from: e.from, to: e.to }); out.edges.detail[k] = det; }
    }
    for (const [k, e] of ae) if (!be.has(k)) out.edges.removed.push({ from: e.from, to: e.to });

    const ag = new Map(A.groups.map(g => [g.id, g]));
    const bg = new Map(B.groups.map(g => [g.id, g]));
    for (const g of B.groups) {
      const o = ag.get(g.id);
      if (!o) { out.groups.added.push(g.id); continue; }
      const det = [];
      for (const f of GROUP_DIFF_FIELDS) {
        if ((o[f] ?? '') !== (g[f] ?? '')) det.push(f === 'label' ? `renamed from "${o.label}"` : `${f} ${o[f] || 'none'} -> ${g[f] || 'none'}`);
      }
      if (det.length) { out.groups.changed.push(g.id); out.groups.detail[g.id] = det; }
    }
    for (const g of A.groups) if (!bg.has(g.id)) out.groups.removed.push(g.id);

    out.empty = !(out.nodes.added.length || out.nodes.removed.length || out.nodes.changed.length
      || out.edges.added.length || out.edges.removed.length || out.edges.changed.length
      || out.groups.added.length || out.groups.removed.length || out.groups.changed.length);
    return out;
  }

  // Human readable +/-/~ lines for what an inheriting step added, removed or changed.
  function describeDiff(diff, prev, next) {
    const label = id => (next.nodes.find(n => n.id === id) || prev.nodes.find(n => n.id === id) || { label: id }).label;
    const lines = [];
    for (const id of diff.nodes.added) lines.push({ op: '+', text: `Added ${label(id)}` });
    for (const g of diff.groups.added) lines.push({ op: '+', text: `Added group ${(next.groups.find(x => x.id === g) || { label: g }).label}` });
    for (const e of diff.edges.added) lines.push({ op: '+', text: `New flow ${label(e.from)} -> ${label(e.to)}` });
    for (const id of diff.nodes.removed) lines.push({ op: '-', text: `Removed ${label(id)}` });
    for (const g of diff.groups.removed) lines.push({ op: '-', text: `Removed group ${(prev.groups.find(x => x.id === g) || { label: g }).label}` });
    for (const e of diff.edges.removed) lines.push({ op: '-', text: `Removed flow ${label(e.from)} -> ${label(e.to)}` });
    for (const id of diff.nodes.changed) lines.push({ op: '~', text: `${label(id)}: ${diff.nodes.detail[id].join('; ')}` });
    for (const g of diff.groups.changed) lines.push({ op: '~', text: `Group ${(next.groups.find(x => x.id === g) || { label: g }).label}: ${diff.groups.detail[g].join('; ')}` });
    const seenEdge = new Set();
    for (const e of diff.edges.changed) {
      const k = edgeKey(e);
      if (seenEdge.has(k)) continue;
      seenEdge.add(k);
      const det = Object.entries(diff.edges.detail).filter(([key]) => key.startsWith(`${k}#`)).map(([, d]) => d.join('; ')).join('; ');
      lines.push({ op: '~', text: `Flow ${label(e.from)} -> ${label(e.to)}: ${det}` });
    }
    const MAX = 12;
    if (lines.length > MAX) {
      const extra = lines.length - (MAX - 1);
      return lines.slice(0, MAX - 1).concat({ op: '~', text: `...and ${extra} more changes` });
    }
    return lines;
  }

  const fmtWarning = w => `line ${w.line}: ${w.text}: ${w.reason}${w.hint ? ` (did you mean ${w.hint}?)` : ''}`;

  function parseIsoDSL(raw) {
    const text = nfc((typeof VZ !== 'undefined' && typeof VZ.dedent === 'function')
      ? VZ.dedent(raw || '')
      : String(raw || ''));
    const steps = [];
    const warnings = [];
    let cur = null;
    let curExplicit = false;
    let lineNo = 0;
    let lineText = '';

    const warn = (reason, hint = '', line = lineNo, src = lineText) => {
      warnings.push({ line, text: src.length > 90 ? `${src.slice(0, 87)}...` : src, reason, hint: hint || '' });
    };
    const quoteList = list => list.map(x => `'${x}'`).join(', ');

    const ensureStep = () => {
      if (!cur) {
        cur = makeStep('', '');
        steps.push(cur);
      }
      return cur;
    };

    // Resolve per-step leftovers: dangling edges, auto change lines, internal bookkeeping.
    const finishStep = st => {
      if (!st || st._done) return;
      st._done = true;
      const ids = new Set(st.nodes.map(n => n.id));
      for (const e of st.edges) {
        if (e.inherited) continue;
        for (const end of [e.from, e.to]) {
          if (!ids.has(end)) warn(`edge refers to unknown node '${end}'`, suggest(end, [...ids]) ? `'${suggest(end, [...ids])}'` : '', e.line, e.src);
        }
      }
      if (st.inherit && st._prev) {
        st.diff = diffSteps(st._prev, st);
        if (!st._ownChanges) {
          st.changes = describeDiff(st.diff, st._prev, st);
          st.autoChanges = st.changes.length > 0;
        }
      }
      delete st._inh;
      delete st._prev;
      delete st._ownChanges;
      delete st._done;
    };

    const adopt = (st, prev) => {
      st.inherit = true;
      st._prev = prev;
      st._inh = new Set();
      const own = { kpis: st.kpis, notes: st.notes };
      const mark = list => list.map(o => {
        const c = { ...o, inherited: true };
        if (o.via) c.via = o.via.map(p => p.slice());
        if (o.lines) c.lines = o.lines.slice();
        st._inh.add(c);
        return c;
      });
      st.nodes = mark(prev.nodes);
      st.edges = mark(prev.edges);
      st.groups = mark(prev.groups);
      st.kpis = mark(prev.kpis);
      st.notes = mark(prev.notes);
      for (const k of own.kpis) upsertKpi(st, k);
      for (const nt of own.notes) upsertNote(st, nt);
    };

    function upsertKpi(st, k) {
      const i = st.inherit ? st.kpis.findIndex(x => x.label === k.label) : -1;
      if (i >= 0) st.kpis[i] = k; else st.kpis.push(k);
    }
    function upsertNote(st, nt) {
      const i = st.inherit ? st.notes.findIndex(x => x.title === nt.title) : -1;
      if (i >= 0) st.notes[i] = nt; else st.notes.push(nt);
    }

    const openStep = (title, badge, inherit) => {
      const reuse = cur && !curExplicit && !cur.nodes.length && !cur.edges.length;
      let st;
      let prev = null;
      if (reuse) {
        st = cur;
        prev = steps.length > 1 ? steps[steps.length - 2] : null;
        st.title = title;
        st.badge = badge;
      } else {
        if (cur) finishStep(cur);
        prev = cur;
        st = makeStep(title, badge);
        steps.push(st);
        cur = st;
      }
      curExplicit = true;
      if (inherit) {
        if (prev) adopt(st, prev);
        else warn('inherit has no previous step to start from; the keyword is ignored');
      }
      return st;
    };

    const stepFlags = rest => {
      let inherit = false;
      const out = rest.replace(/(?:^|\s)inherit(?:=(?:true|1|yes))?(?=\s|$)/i, () => { inherit = true; return ' '; });
      return { inherit, rest: out };
    };

    const checkAttrs = (rest, allowed) => {
      const { masked } = maskQuotes(rest);
      const re = /(?:^|\s)([A-Za-z][\w-]*)=/g;
      let am;
      while ((am = re.exec(masked))) {
        const key = am[1].toLowerCase();
        if (!allowed.includes(key)) {
          const hint = suggest(key, allowed);
          warn(`unknown attribute '${key}='`, hint ? `'${hint}='` : '');
        }
      }
    };

    const srcLines = text.split('\n');
    for (let li = 0; li < srcLines.length; li++) {
      lineNo = li + 1;
      const line = srcLines[li].trim();
      lineText = line;
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let m;

      // step "Title" [badge=PROBLEM|TECHNIQUE|SOLUTION] [inherit]
      if ((m = line.match(/^step\s+"([^"]*)"(.*)$/i))) {
        const sf = stepFlags(m[2] || '');
        const bm = sf.rest.match(/badge=(?:"([^"]*)"|([\w-]+))/i);
        const badge = (bm ? (bm[1] || bm[2] || '') : '').toUpperCase();
        openStep(m[1].trim(), badge, sf.inherit);
        continue;
      }
      if ((m = line.match(/^step\s+(.+)$/i))) {
        const sf = stepFlags(m[1].trim());
        let rest = sf.rest.trim();
        let badge = '';
        rest = rest.replace(/\s*badge=(?:"([^"]*)"|([\w-]+))/i, (_all, q, b) => {
          badge = (q || b || '').toUpperCase();
          return '';
        }).trim();
        openStep(unquote(rest), badge, sf.inherit);
        continue;
      }

      // explain "Narrative text" | explain: Narrative text
      if ((m = line.match(/^explain(?:\s*:\s*|\s+)(.+)$/i))) {
        const st = ensureStep();
        const txt = unquote(m[1]);
        st.explain = st.explain ? `${st.explain} ${txt}` : txt;
        continue;
      }

      // tip "Key insight" | tip: Key insight
      if ((m = line.match(/^tip(?:\s*:\s*|\s+)(.+)$/i))) {
        const st = ensureStep();
        const txt = unquote(m[1]);
        st.tip = st.tip ? `${st.tip} ${txt}` : txt;
        continue;
      }

      // change +|-|~ Text
      if ((m = line.match(/^change\s+([+\-~])\s*(.+)$/i))) {
        const st = ensureStep();
        st._ownChanges = true;
        st.changes.push({ op: m[1], text: unquote(m[2]) });
        continue;
      }

      // kpi "LABEL" "VALUE" [tone]
      if ((m = line.match(/^kpi\s+"([^"]+)"\s+(?:"([^"]+)"|(\S+))(?:\s+(?:tone=)?([\w-]+))?$/i))) {
        const st = ensureStep();
        const rawTone = (m[4] || '').toLowerCase();
        if (rawTone && !TONE_KEYS.has(rawTone)) {
          const h = suggest(rawTone, [...TONE_KEYS]);
          warn(`unknown tone '${rawTone}' (valid: ${[...TONE_KEYS].join(', ')})`, h ? `'${h}'` : '');
        }
        upsertKpi(st, {
          label: m[1].trim(),
          value: (m[2] !== undefined ? m[2] : m[3]).trim(),
          tone: TONE_KEYS.has(rawTone) ? rawTone : '',
        });
        continue;
      }

      // note "TITLE" : Line 1 | Line 2 | Line 3
      if ((m = line.match(/^note\s+"([^"]+)"\s*(?::\s*(.+)|"([^"]+)")$/i))) {
        const st = ensureStep();
        const body = (m[2] !== undefined ? m[2] : m[3] || '').trim();
        const lines = body.split('|').map(s => s.trim()).filter(Boolean);
        upsertNote(st, { title: m[1].trim(), lines });
        continue;
      }

      // remove <id> | remove node <id> | remove group <id> | remove a -> b | remove kpi "LABEL" | remove note "TITLE"
      if (/^remove(?:\s|$)/i.test(line)) {
        const st = ensureStep();
        let rm;
        if ((rm = line.match(/^remove\s+([\w-]+)\s*(->|-->|<->)\s*([\w-]+)\s*$/i))) {
          const [, a, op, b] = rm;
          const before = st.edges.length;
          st.edges = st.edges.filter(e => !((e.from === a && e.to === b) || (op === '<->' && e.from === b && e.to === a)));
          if (st.edges.length === before) warn(`there is no edge ${a} -> ${b} to remove`);
        } else if ((rm = line.match(/^remove\s+(kpi|note)\s+"([^"]+)"\s*$/i))) {
          const kind = rm[1].toLowerCase() === 'kpi' ? 'kpis' : 'notes';
          const key = kind === 'kpis' ? 'label' : 'title';
          const before = st[kind].length;
          st[kind] = st[kind].filter(x => x[key] !== rm[2]);
          if (st[kind].length === before) warn(`there is no ${rm[1].toLowerCase()} named "${rm[2]}" to remove`);
        } else if ((rm = line.match(/^remove\s+(?:(node|group)\s+)?([\w-]+)\s*$/i))) {
          const which = (rm[1] || '').toLowerCase();
          const id = rm[2];
          const hasNode = st.nodes.some(n => n.id === id);
          const hasGroup = st.groups.some(g => g.id === id);
          if ((which === 'node' || !which) && hasNode) {
            st.nodes = st.nodes.filter(n => n.id !== id);
            st.edges = st.edges.filter(e => e.from !== id && e.to !== id);
          } else if ((which === 'group' || !which) && hasGroup) {
            st.groups = st.groups.filter(g => g.id !== id);
          } else {
            const pool = which === 'group' ? st.groups.map(g => g.id)
              : which === 'node' ? st.nodes.map(n => n.id)
              : [...st.nodes.map(n => n.id), ...st.groups.map(g => g.id)];
            const h = suggest(id, pool);
            warn(`nothing named '${id}' to remove in this step`, h ? `'${h}'` : '');
          }
        } else {
          warn('malformed remove; expected: remove <id> | remove a -> b | remove group <id> | remove kpi "LABEL"');
        }
        continue;
      }

      // group id "Label" x1,y1..x2,y2 [tone=info] [color="#hex"] [z=1]
      if ((m = line.match(/^group\s+([\w-]+)\s+"([^"]+)"\s+(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\.\.(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(.*)$/i))) {
        const st = ensureStep();
        const rest = m[7] || '';
        checkAttrs(rest, GROUP_ATTRS);
        const toneRaw = extractAttr(rest, 'tone').toLowerCase();
        if (toneRaw && !TONE_KEYS.has(toneRaw)) {
          const h = suggest(toneRaw, [...TONE_KEYS]);
          warn(`unknown tone '${toneRaw}' (valid: ${[...TONE_KEYS].join(', ')})`, h ? `'${h}'` : '');
        }
        const rawTone = toneRaw || 'info';
        const colorRaw = extractAttr(rest, 'color');
        const color = normalizeHex(colorRaw);
        if (colorRaw && !color) warn(`color '${colorRaw}' must be #rgb or #rrggbb`);
        const zRaw = extractAttr(rest, 'z');
        const z = zRaw === '' ? 0 : parseFloat(zRaw);
        if (zRaw !== '' && !Number.isFinite(z)) warn(`z '${zRaw}' must be a number of floors`);
        const grp = {
          id: m[1],
          label: m[2],
          x1: +m[3],
          y1: +m[4],
          x2: +m[5],
          y2: +m[6],
          z: Number.isFinite(z) ? z : 0,
          tone: TONE_KEYS.has(rawTone) ? rawTone : 'info',
          color,
          line: lineNo,
          src: line,
        };
        const gi = st.groups.findIndex(g => g.id === grp.id);
        if (gi >= 0) {
          if (!st.inherit || !st._inh.has(st.groups[gi])) warn(`duplicate group id '${grp.id}'; the later declaration wins`);
          st.groups[gi] = grp;
        } else {
          st.groups.push(grp);
        }
        continue;
      }

      // node id [kind] "Label" at x,y[,z] [tone=...] [load=80%] [badge="..."] [sub="..."] [count=10] [icon="..."] [shape=...] [color="#hex"] [src="..."]
      if ((m = line.match(/^node\s+([\w-]+)(?:\s+\[([\w-]+)\])?\s+"([^"]+)"\s+(?:at|@)\s*(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,(-?\d+(?:\.\d+)?))?(.*)$/i))) {
        const st = ensureStep();
        const rest = m[7] || '';
        checkAttrs(rest, NODE_ATTRS);
        const toneRaw = extractAttr(rest, 'tone').toLowerCase();
        if (toneRaw && !TONE_KEYS.has(toneRaw)) {
          const h = suggest(toneRaw, [...TONE_KEYS]);
          warn(`unknown tone '${toneRaw}' (valid: ${[...TONE_KEYS].join(', ')})`, h ? `'${h}'` : '');
        }
        const rawTone = toneRaw || 'accent';
        const sub = extractAttr(rest, 'sub');
        const badge = extractAttr(rest, 'badge');
        const icon = extractAttr(rest, 'icon');
        const src = extractAttr(rest, 'src');
        const rawShape = extractAttr(rest, 'shape').toLowerCase();
        if (rawShape && !SHAPE_KEYS.has(rawShape)) {
          const h = suggest(rawShape, [...SHAPE_KEYS]);
          warn(`unknown shape '${rawShape}' (valid: ${[...SHAPE_KEYS].join(', ')})`, h ? `'${h}'` : '');
        }
        const shape = SHAPE_KEYS.has(rawShape) ? rawShape : '';
        const colorRaw = extractAttr(rest, 'color');
        const color = normalizeHex(colorRaw);
        if (colorRaw && !color) warn(`color '${colorRaw}' must be #rgb or #rrggbb`);
        const lm = rest.match(/\bload=(\d+(?:\.\d+)?)%?/i);
        const load = lm ? clamp(Math.round(+lm[1]), 0, 100) : null;
        const cm = rest.match(/\bcount=(\d+)/i);
        const count = cm ? Math.max(1, parseInt(cm[1], 10)) : null;
        const zAttr = extractAttr(rest, 'z');
        let z = m[6] !== undefined ? +m[6] : 0;
        if (zAttr !== '') {
          const zv = parseFloat(zAttr);
          if (Number.isFinite(zv)) z = zv; else warn(`z '${zAttr}' must be a number of floors`);
        }

        const node = {
          id: m[1],
          kind: (m[2] || 'service').toLowerCase(),
          label: m[3],
          x: +m[4],
          y: +m[5],
          z,
          sub,
          tone: TONE_KEYS.has(rawTone) ? rawTone : 'accent',
          load,
          badge,
          count,
          icon,
          shape,
          color,
          src,
          line: lineNo,
          src_line: line,
        };
        const ni = st.nodes.findIndex(n => n.id === node.id);
        if (ni >= 0) {
          if (!st.inherit || !st._inh.has(st.nodes[ni])) warn(`duplicate node id '${node.id}'; the later declaration wins`);
          st.nodes[ni] = node;
        } else {
          st.nodes.push(node);
        }
        continue;
      }

      // from -> to [: "Label"] [(request|response|write|failed|handshake, tone, dashed, curve)] [via=x,y;x,y] [curve]
      if (/^[\w-]+\s*(?:->|-->|<->)/.test(line)) {
        const st = ensureStep();
        const mq = maskQuotes(line);
        let work = mq.masked;
        let viaRaw = '';
        let curve = false;
        work = work.replace(/(?:^|\s)via=(\S+)/i, (_all, v) => { viaRaw = unquote(mq.restore(v)); return ' '; });
        for (;;) {
          const t = work.replace(/\s+curve(?:=(?:true|1|yes))?\s*$/i, () => { curve = true; return ''; });
          if (t === work) break;
          work = t;
        }
        const clean = mq.restore(work).replace(/\s{2,}/g, ' ').trim();

        if ((m = clean.match(/^([\w-]+)\s*(->|-->|<->)\s*([\w-]+)(?:\s*:\s*(?:"([^"]*)"|([^()]+?)))?(?:\s*\(([^)]*)\))?$/))) {
          const flags = (m[6] || '').split(/[\s,]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
          let explicitType = '';
          let explicitTone = '';
          let dashed = m[2] === '-->';
          let both = m[2] === '<->';

          for (const fl of flags) {
            const kv = fl.match(/^(type|tone)=([\w-]+)$/);
            if (kv) {
              if (kv[1] === 'type' && PACKET_ALIASES[kv[2]]) explicitType = PACKET_ALIASES[kv[2]];
              else if (kv[1] === 'tone' && TONE_KEYS.has(kv[2])) explicitTone = kv[2];
              else warn(`unknown ${kv[1]} '${kv[2]}'`, suggest(kv[2], kv[1] === 'type' ? Object.keys(PACKET_ALIASES) : [...TONE_KEYS]) ? `'${suggest(kv[2], kv[1] === 'type' ? Object.keys(PACKET_ALIASES) : [...TONE_KEYS])}'` : '');
              continue;
            }
            if (fl === 'dashed' || fl === 'dash') { dashed = true; continue; }
            if (fl === 'both' || fl === 'bi') { both = true; continue; }
            if (fl === 'curve') { curve = true; continue; }
            if (fl === 'solid') continue;
            if (PACKET_ALIASES[fl]) { if (!explicitType) explicitType = PACKET_ALIASES[fl]; continue; }
            if (TONE_KEYS.has(fl)) { if (!explicitTone) explicitTone = fl; continue; }
            const h = suggest(fl, EDGE_FLAG_WORDS);
            warn(`unknown edge flag '${fl}'`, h ? `'${h}'` : '');
          }

          let type = explicitType;
          if (!type) {
            if (explicitTone === 'bad') type = 'failed';
            else if (explicitTone === 'idea') type = 'write';
            else if (dashed) type = 'handshake';
            else if (explicitTone === 'ok') type = 'response';
            else type = 'request';
          }
          if (type === 'handshake' && !flags.includes('solid')) dashed = true;

          let tone = explicitTone;
          if (!tone) {
            if (type === 'response' || type === 'handshake') tone = 'ok';
            else if (type === 'failed') tone = 'bad';
            else if (type === 'write') tone = 'idea';
            else tone = 'accent';
          }

          let via = [];
          if (viaRaw) {
            const vp = parseViaPoints(viaRaw);
            via = vp.pts;
            if (vp.bad.length) warn(`bad via point ${quoteList(vp.bad)}; expected via=x,y;x,y`);
          }

          const edge = {
            from: m[1],
            to: m[3],
            label: (m[4] !== undefined ? m[4] : (m[5] || '')).trim(),
            type,
            tone,
            dashed,
            both,
            curve,
            via,
            line: lineNo,
            src: line,
          };
          const ei = st.inherit ? st.edges.findIndex(e => e.from === edge.from && e.to === edge.to && st._inh.has(e)) : -1;
          if (ei >= 0) st.edges[ei] = edge; else st.edges.push(edge);
        } else {
          warn('malformed edge; expected: from -> to [: "label"] [(flags)] [via=x,y;x,y] [curve]');
        }
        continue;
      }

      // Anything else: report instead of silently dropping it.
      const first = (line.match(/^[A-Za-z][\w-]*/) || [''])[0].toLowerCase();
      if (first === 'node') {
        if (!/"[^"]+"/.test(line)) warn('the label must be quoted; expected: node id [kind] "Label" at x,y');
        else if (!/\b(?:at|@)\s*-?\d/.test(line)) warn('missing position; expected: node id [kind] "Label" at x,y[,z]');
        else warn('malformed node; expected: node id [kind] "Label" at x,y[,z] [attr=value ...]');
      } else if (first === 'group') {
        warn('malformed group; expected: group id "Label" x1,y1..x2,y2 [tone=info] [z=1]');
      } else if (first === 'kpi') {
        warn('malformed kpi; expected: kpi "LABEL" "VALUE" [tone]');
      } else if (first === 'note') {
        warn('malformed note; expected: note "TITLE" : line 1 | line 2');
      } else if (first === 'change') {
        warn('malformed change; expected: change + text | change - text | change ~ text');
      } else if (first === 'explain' || first === 'tip') {
        warn(`malformed ${first}; expected: ${first} "text"`);
      } else if (DSL_KEYWORDS.includes(first)) {
        warn(`malformed ${first} statement`);
      } else {
        const h = suggest(first, DSL_KEYWORDS);
        warn('unrecognized statement', h ? `'${h}'` : '');
      }
    }

    if (cur) finishStep(cur);
    steps.forEach(st => { delete st._done; });

    const s0 = steps[0];
    const out = {
      steps,
      groups: s0 ? s0.groups : [],
      nodes: s0 ? s0.nodes : [],
      edges: s0 ? s0.edges : [],
      kpis: s0 ? s0.kpis : [],
      notes: s0 ? s0.notes : [],
    };
    Object.defineProperty(out, 'syntaxWarnings', { value: warnings, enumerable: false });
    out.warnings = validateIso(out);
    return out;
  }

  // Semantic checks that depend on registries (custom kinds and icons registered after parsing still count).
  function validateIso(parsed) {
    const out = [...(parsed.syntaxWarnings || parsed.warnings || [])];
    const seen = new Set();
    for (const st of parsed.steps || []) {
      for (const n of st.nodes) {
        if (n.inherited) continue;
        const key = `${n.line}:${n.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const src = n.src_line || `node ${n.id}`;
        const shown = src.length > 90 ? `${src.slice(0, 87)}...` : src;
        if (!KNOWN_KINDS.has(n.kind) && !ISO_KINDS.has(n.kind) && !ISO_ICONS.has(n.kind)) {
          const pool = [...KNOWN_KINDS, ...ISO_KINDS.keys(), ...ISO_ICONS.keys()];
          const h = suggest(n.kind, pool);
          out.push({
            line: n.line,
            text: shown,
            reason: `unknown kind '${n.kind}'; drawn as a plain cube (valid kinds: ${[...new Set(pool)].sort().join(', ')})`,
            hint: h ? `'${h}'` : '',
          });
        }
        if (n.kind === 'image' && !n.src) {
          out.push({ line: n.line, text: shown, reason: 'an [image] node needs src="https://..." ; a placeholder is drawn', hint: '' });
        } else if (n.kind === 'image' && !isSafeImageUrl(n.src)) {
          out.push({ line: n.line, text: shown, reason: 'src must be an http(s) URL, a relative path or a data:image URI; a placeholder is drawn', hint: '' });
        } else if (n.kind !== 'image' && n.src && !ISO_KINDS.has(n.kind)) {
          out.push({ line: n.line, text: shown, reason: "src= is only used by [image] nodes (or custom kinds that call ctx.drawImage)", hint: '' });
        }
      }
    }
    out.sort((a, b) => a.line - b.line);
    return out;
  }

  // ---------- Isometric Geometry & Tactile 2.5D Primitives ----------
  const BASE_TW = 110;
  const ZH = 36;
  // One floor of elevation (`at x,y,z`) in grid height units; enough to clear the tallest block of the floor below.
  const FLOOR_H = 1.6;
  const elev = n => (n && Number.isFinite(n.z) ? n.z : 0) * FLOOR_H;

  function computeGridScale(nodes) {
    if (nodes.length < 2) return { tw: 100, th: 50, fpScale: 1.08 };
    let minD = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d > 0.05 && d < minD) minD = d;
      }
    }
    if (!Number.isFinite(minD)) minD = 1.5;
    let tw = 108;
    if (minD >= 2.7) tw = 68;
    else if (minD >= 1.85) tw = 80;
    else if (minD >= 1.35) tw = 94;
    const th = tw / 2;
    // Keep tactile slab pixel size generous without crowding neighbors on 2-unit grids
    const fpScale = clamp(BASE_TW / tw, 1, 1.30);
    return { tw, th, fpScale };
  }

  function nodeFootprint(nodeOrKind, fpScale = 1) {
    const kind = typeof nodeOrKind === 'string' ? nodeOrKind : (nodeOrKind?.kind || 'service');
    const shape = typeof nodeOrKind === 'object' && nodeOrKind ? (nodeOrKind.shape || '') : '';
    let base;
    if (shape === 'cube') base = { sx: 0.64, sy: 0.64, h: 0.62, cr: 9, shape: 'cube' };
    else if (shape === 'slab') base = { sx: 0.66, sy: 0.66, h: 0.33, cr: 10, shape: 'slab' };
    else if (shape === 'cylinder') base = { sx: 0.62, sy: 0.62, h: 0.92, cr: 10, shape: 'cylinder', isCyl: true };
    else if (shape === 'stack') base = { sx: 0.68, sy: 0.68, h: 0.72, cr: 10, shape: 'stack', isStack: true };
    else if (shape === 'tall') base = { sx: 0.58, sy: 0.58, h: 0.96, cr: 8, shape: 'tall', isTall: true };
    else if (shape === 'wide') base = { sx: 0.92, sy: 0.66, h: 0.30, cr: 11, shape: 'wide' };
    else if (shape === 'pill') base = { sx: 0.78, sy: 0.56, h: 0.34, cr: 24, shape: 'pill', isPill: true };
    else if (kind === 'image') base = { sx: 0.80, sy: 0.80, h: 0.26, cr: 10 };
    else if (kind === 'crowd' || kind === 'users' || kind === 'user') base = { sx: 0.88, sy: 0.70, h: 0.28, cr: 11 };
    else if (kind === 'cluster' || kind === 'k8s' || kind === 'nodes' || kind === 'fleet') base = { sx: 1.02, sy: 0.78, h: 0.20, cr: 12 };
    else if (kind === 'db' || kind === 'database' || kind === 'postgres' || kind === 'mysql' || kind === 'sql' || kind === 'vector') base = { sx: 0.62, sy: 0.62, h: 0.92, cr: 10, isCyl: true };
    else if (kind === 'laptop' || kind === 'client' || kind === 'web' || kind === 'browser') base = { sx: 0.70, sy: 0.64, h: 0.28, cr: 10 };
    else if (kind === 'phone' || kind === 'mobile' || kind === 'app') base = { sx: 0.62, sy: 0.62, h: 0.28, cr: 10 };
    else base = { sx: 0.66, sy: 0.66, h: 0.34, cr: 10 };
    return { ...base, sx: base.sx * fpScale, sy: base.sy * fpScale };
  }

  function lerpPt(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function distPt(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function stepToward(from, to, d) {
    const len = distPt(from, to) || 1;
    const t = Math.min(0.35, d / len);
    return lerpPt(from, to, t);
  }
  function ptStr(p) { return `${f1(p[0])} ${f1(p[1])}`; }

  function buildDiamondCorners(proj, gx, gy, gz, sx, sy, cr) {
    const T = proj(gx - sx / 2, gy - sy / 2, gz);
    const R = proj(gx + sx / 2, gy - sy / 2, gz);
    const B = proj(gx + sx / 2, gy + sy / 2, gz);
    const L = proj(gx - sx / 2, gy + sy / 2, gz);
    const T_out = stepToward(T, R, cr), R_in = stepToward(R, T, cr);
    const R_out = stepToward(R, B, cr), B_in = stepToward(B, R, cr);
    const B_out = stepToward(B, L, cr), L_in = stepToward(L, B, cr);
    const L_out = stepToward(L, T, cr), T_in = stepToward(T, L, cr);

    const L_mid = [0.25 * L_in[0] + 0.5 * L[0] + 0.25 * L_out[0], 0.25 * L_in[1] + 0.5 * L[1] + 0.25 * L_out[1]];
    const R_mid = [0.25 * R_in[0] + 0.5 * R[0] + 0.25 * R_out[0], 0.25 * R_in[1] + 0.5 * R[1] + 0.25 * R_out[1]];
    const cL1 = lerpPt(L_in, L, 0.5);
    const cR2 = lerpPt(R, R_out, 0.5);

    const topPath = `M${ptStr(T_out)} L${ptStr(R_in)} Q${ptStr(R)} ${ptStr(R_out)} L${ptStr(B_in)} Q${ptStr(B)} ${ptStr(B_out)} L${ptStr(L_in)} Q${ptStr(L)} ${ptStr(L_out)} L${ptStr(T_in)} Q${ptStr(T)} ${ptStr(T_out)} Z`;
    return { T, R, B, L, T_out, R_in, R_out, B_in, B_out, L_in, L_out, T_in, L_mid, R_mid, cL1, cR2, topPath };
  }

  function drawRoundedSlab(parent, proj, gx, gy, gz, sx, sy, h, opts) {
    const { topFill, sideFill, stroke, sw = 1.6, cr = 10, shadowId = null, shadowColor = '#000', shadowOp = 0.14, dashed = false, creaseColor = null } = opts;
    const bot = buildDiamondCorners(proj, gx, gy, gz, sx, sy, cr);
    const top = buildDiamondCorners(proj, gx, gy, gz + h, sx, sy, cr);

    // Soft Gaussian blur ground drop shadow
    if (shadowId) {
      const sh = buildDiamondCorners(proj, gx + 0.03, gy + 0.05, gz - 0.12, sx * 1.03, sy * 1.03, cr);
      parent.append(el('path', {
        d: sh.topPath,
        fill: shadowColor,
        opacity: shadowOp,
        filter: `url(#${shadowId})`,
      }));
    }

    // Tangent-smooth rounded extruded side wall
    const sidePath = [
      `M${ptStr(top.L_mid)}`,
      `L${ptStr(bot.L_mid)}`,
      `Q${ptStr(bot.cL1)} ${ptStr(bot.L_in)}`,
      `L${ptStr(bot.B_out)}`,
      `Q${ptStr(bot.B)} ${ptStr(bot.B_in)}`,
      `L${ptStr(bot.R_out)}`,
      `Q${ptStr(bot.cR2)} ${ptStr(bot.R_mid)}`,
      `L${ptStr(top.R_mid)}`,
      `Q${ptStr(top.cR2)} ${ptStr(top.R_out)}`,
      `L${ptStr(top.B_in)}`,
      `Q${ptStr(top.B)} ${ptStr(top.B_out)}`,
      `L${ptStr(top.L_in)}`,
      `Q${ptStr(top.cL1)} ${ptStr(top.L_mid)}`,
      'Z',
    ].join(' ');

    parent.append(el('path', {
      d: sidePath,
      fill: sideFill,
      stroke,
      'stroke-width': sw,
      'stroke-linejoin': 'round',
      'stroke-dasharray': dashed ? '5 3.5' : undefined,
    }));

    // Subtle front-corner vertical bevel highlight
    if (!dashed && creaseColor) {
      parent.append(el('line', {
        x1: f1(top.B[0]), y1: f1(top.B[1] + 1),
        x2: f1(bot.B[0]), y2: f1(bot.B[1] - 1),
        stroke: creaseColor, 'stroke-width': 1, opacity: 0.28,
      }));
    }

    // Bright rounded top face
    parent.append(el('path', {
      d: top.topPath,
      fill: topFill,
      stroke,
      'stroke-width': sw,
      'stroke-linejoin': 'round',
      'stroke-dasharray': dashed ? '5 3.5' : undefined,
    }));

    return { top, bot };
  }

  function drawCylinderNode(parent, proj, gx, gy, gz, id, gradKey, pal, toneObj = null, hasIcon = false) {
    const [bx, by] = proj(gx, gy, gz + 0.04);
    const [tx, ty] = proj(gx, gy, gz + 0.96);
    const rx = 31, ry = 15;
    const tv = toneObj || pal.tones[gradKey] || pal.tones.accent;
    const stroke = pal.dark ? (tv.stroke || pal.ink) : pal.ink;

    // Ground blur drop shadow
    parent.append(el('ellipse', {
      cx: f1(bx + 2), cy: f1(by + 5), rx: f1(rx * 1.08), ry: f1(ry * 1.08),
      fill: pal.shadow, opacity: pal.shadowOp, filter: `url(#${id}-blur)`,
    }));

    // Cylinder body with horizontal cyl-sheen gradient
    const bodyD = `M${f1(tx - rx)} ${f1(ty)} L${f1(bx - rx)} ${f1(by)} A${rx} ${ry} 0 0 0 ${f1(bx + rx)} ${f1(by)} L${f1(tx + rx)} ${f1(ty)} Z`;
    parent.append(el('path', {
      d: bodyD,
      fill: `url(#${id}-cyl-${gradKey})`,
      stroke, 'stroke-width': 1.65, 'stroke-linejoin': 'round',
    }));

    // Subtle platter band rings
    for (const frac of [0.36, 0.68]) {
      const ryPos = ty + (by - ty) * frac;
      parent.append(el('path', {
        d: `M${f1(tx - rx + 0.8)} ${f1(ryPos)} A${rx} ${ry} 0 0 0 ${f1(tx + rx - 0.8)} ${f1(ryPos)}`,
        fill: 'none', stroke, 'stroke-width': 1.05, opacity: pal.dark ? 0.42 : 0.34,
      }));
    }

    // Specular sheen highlight bar on left cylinder flank
    parent.append(el('path', {
      d: `M${f1(tx - rx * 0.56)} ${f1(ty + ry * 0.85)} L${f1(bx - rx * 0.56)} ${f1(by + ry * 0.55)}`,
      fill: 'none', stroke: '#ffffff', 'stroke-width': 3.2, 'stroke-linecap': 'round',
      opacity: pal.dark ? 0.14 : 0.42,
    }));

    // Top ellipse cap
    parent.append(el('ellipse', {
      cx: f1(tx), cy: f1(ty), rx, ry,
      fill: `url(#${id}-top-${gradKey})`,
      stroke, 'stroke-width': 1.65,
    }));
    // Inner decorative cap ring (kept subtle when an icon sits on top)
    if (!hasIcon) {
      parent.append(el('ellipse', {
        cx: f1(tx), cy: f1(ty), rx: f1(rx * 0.68), ry: f1(ry * 0.62),
        fill: 'none', stroke, 'stroke-width': 0.9, opacity: 0.28,
      }));
    }
    return [tx, ty];
  }

  function drawTallAccents(parent, geom, pal) {
    const { top, bot } = geom;
    const col = pal.dark ? '#ffffff' : '#211e1b';
    for (const frac of [0.34, 0.66]) {
      const l1 = lerpPt(top.L_in, bot.L_in, frac);
      const b1 = lerpPt(top.B_out, bot.B_out, frac);
      const b2 = lerpPt(top.B_in, bot.B_in, frac);
      const r2 = lerpPt(top.R_out, bot.R_out, frac);
      parent.append(el('line', { x1: f1(l1[0]), y1: f1(l1[1]), x2: f1(b1[0]), y2: f1(b1[1]), stroke: col, 'stroke-width': 1, opacity: 0.22 }));
      parent.append(el('line', { x1: f1(b2[0]), y1: f1(b2[1]), x2: f1(r2[0]), y2: f1(r2[1]), stroke: col, 'stroke-width': 1, opacity: 0.22 }));
    }
  }

  function drawStackNode(parent, proj, gx, gy, fp, id, gradKey, pal, stroke) {
    drawRoundedSlab(parent, proj, gx, gy, 0, fp.sx, fp.sy, 0.28, {
      topFill: `url(#${id}-top-${gradKey})`,
      sideFill: `url(#${id}-side-${gradKey})`,
      stroke, sw: 1.55, cr: fp.cr,
      shadowId: `${id}-blur`, shadowColor: pal.shadow, shadowOp: pal.shadowOp,
      creaseColor: pal.dark ? '#ffffff' : '#211e1b',
    });
    drawRoundedSlab(parent, proj, gx, gy, 0.38, fp.sx * 0.84, fp.sy * 0.84, 0.32, {
      topFill: `url(#${id}-top-${gradKey})`,
      sideFill: `url(#${id}-side-${gradKey})`,
      stroke, sw: 1.55, cr: Math.max(7, fp.cr - 2),
      shadowId: `${id}-blur`, shadowColor: pal.shadow, shadowOp: pal.shadowOp * 0.72,
      creaseColor: pal.dark ? '#ffffff' : '#211e1b',
    });
    return proj(gx, gy, 0.70);
  }

  // ---------- Image decals & elevation pillars ----------
  // Lay a picture on a horizontal face: an affine map of a square <image> onto the isometric diamond.
  function drawImageDecal(parent, proj, gx, gy, gz, size, src, pal, opts = {}) {
    const hx = size.sx / 2;
    const hy = size.sy / 2;
    const T = proj(gx - hx, gy - hy, gz);
    const R = proj(gx + hx, gy - hy, gz);
    const B = proj(gx + hx, gy + hy, gz);
    const L = proj(gx - hx, gy + hy, gz);
    const g = el('g', { class: 'vziso-decal', 'data-state': 'loading' });
    const ink = pal.dark ? '#94a3b8' : pal.inkSoft;
    const ph = el('g', { class: 'vziso-decal-ph' });
    ph.append(el('path', {
      d: `M${ptStr(T)} L${ptStr(R)} L${ptStr(B)} L${ptStr(L)} Z`,
      fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.6)',
      stroke: ink, 'stroke-width': 1.1, 'stroke-dasharray': '3 3', 'stroke-linejoin': 'round',
    }));
    ph.append(el('path', {
      d: `M${ptStr(T)} L${ptStr(B)} M${ptStr(R)} L${ptStr(L)}`,
      fill: 'none', stroke: ink, 'stroke-width': 1, opacity: 0.4,
    }));
    g.append(ph);

    const fail = () => {
      g.setAttribute('data-state', 'error');
      const [mx, my] = proj(gx, gy, gz);
      g.append(el('text', {
        x: f1(mx), y: f1(my + 4.5), 'text-anchor': 'middle',
        'font-family': 'var(--vz-mono)', 'font-size': 13, 'font-weight': 800, fill: pal.loadBad,
      }, '!'));
    };
    parent.append(g);
    if (!src || !isSafeImageUrl(String(src))) { fail(); return g; }

    const W = 100;
    const img = el('image', {
      href: src, x: 0, y: 0, width: W, height: W,
      preserveAspectRatio: opts.fit || 'xMidYMid meet',
      transform: `matrix(${((R[0] - T[0]) / W).toFixed(5)} ${((R[1] - T[1]) / W).toFixed(5)} ${((L[0] - T[0]) / W).toFixed(5)} ${((L[1] - T[1]) / W).toFixed(5)} ${f1(T[0])} ${f1(T[1])})`,
    });
    img.addEventListener('load', () => { g.setAttribute('data-state', 'loaded'); ph.remove(); });
    img.addEventListener('error', () => { img.remove(); fail(); });
    g.append(img);
    return g;
  }

  // Soft pillar from the ground up to a raised block, with a ground shadow and a dashed footprint.
  function drawPillar(parent, gproj, n, fp, zu, id, gradKey, pal, tv, stroke) {
    const wrap = el('g', { class: 'vziso-pillar' });
    const sh = buildDiamondCorners(gproj, n.x + 0.03, n.y + 0.05, -0.12, fp.sx * 1.03, fp.sy * 1.03, fp.cr);
    wrap.append(el('path', { d: sh.topPath, fill: pal.shadow, opacity: pal.shadowOp, filter: `url(#${id}-blur)` }));
    const foot = buildDiamondCorners(gproj, n.x, n.y, 0, fp.sx, fp.sy, fp.cr);
    wrap.append(el('path', {
      d: foot.topPath, fill: 'none', stroke: tv.groupStroke || stroke,
      'stroke-width': 1, 'stroke-dasharray': '3.5 3', opacity: 0.55,
    }));
    const col = el('g', { opacity: 0.62 });
    drawRoundedSlab(col, gproj, n.x, n.y, 0, 0.16, 0.16, zu, {
      topFill: `url(#${id}-top-${gradKey})`,
      sideFill: `url(#${id}-side-${gradKey})`,
      stroke, sw: 1, cr: 3, shadowId: null,
    });
    wrap.append(col);
    parent.append(wrap);
  }

  // ---------- Bespoke 2.5D Sculpted Figurines & Monoline Vector Icons ----------
  function drawCrowdBusts(parent, cx, cy, pal) {
    const shirts = ['#fb923c', '#60a5fa', '#34d399', '#f472b6', '#a78bfa', '#facc15', '#38bdf8'];
    const skins = ['#fde6c4', '#f3c69f', '#d89b6b', '#fce0c4', '#e5b28a', '#f7cfa9', '#c68658'];
    const spots = [
      [-23, -11], [0, -15], [23, -11],
      [-30, 3], [-10, 7], [10, 7], [30, 3],
    ];
    const stroke = pal.dark ? '#0f172a' : pal.ink;
    const g = el('g', { transform: `translate(${f1(cx)}, ${f1(cy)})` });
    spots.forEach(([dx, dy], idx) => {
      const p = el('g', { transform: `translate(${dx}, ${dy})` });
      // Tiny contact shadow
      p.append(el('ellipse', { cx: 0, cy: 8.2, rx: 6.8, ry: 2.6, fill: pal.shadow, opacity: pal.dark ? 0.35 : 0.16 }));
      // Rounded shoulders
      p.append(el('path', {
        d: 'M-7.2 7.8 C-7.2 1.6 -4.2 -0.6 0 -0.6 C4.2 -0.6 7.2 1.6 7.2 7.8 Q0 10.2 -7.2 7.8 Z',
        fill: shirts[idx % shirts.length], stroke, 'stroke-width': 1.25, 'stroke-linejoin': 'round',
      }));
      // Head
      p.append(el('circle', {
        cx: 0, cy: -5.3, r: 4.3,
        fill: skins[idx % skins.length], stroke, 'stroke-width': 1.25,
      }));
      g.append(p);
    });
    parent.append(g);
  }

  function drawClusterMiniGrid(parent, proj, node, id, pal, fpScale = 1, gradKey = null, toneObj = null) {
    const cnt = clamp(node.count || 6, 2, 10);
    const cols = Math.ceil(cnt / 2);
    const rows = 2;
    const items = [];
    const spanX = 0.66 * fpScale, spanY = 0.40 * fpScale;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx >= cnt) break;
        const gx = node.x + (cols === 1 ? 0 : (-spanX / 2 + (c / (cols - 1)) * spanX));
        const gy = node.y + (-spanY / 2 + r * spanY);
        items.push({ gx, gy });
        idx++;
      }
    }
    items.sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    const msx = Math.min(0.19, 0.58 / Math.max(cols, 2)) * fpScale;
    const msy = 0.20 * fpScale;
    const gk = gradKey || node.tone;
    const tv = toneObj || pal.tones[node.tone] || pal.tones.accent;
    const stroke = pal.dark ? (tv.stroke || pal.ink) : pal.ink;

    for (const it of items) {
      drawRoundedSlab(parent, proj, it.gx, it.gy, 0.20, msx, msy, 0.26, {
        topFill: `url(#${id}-top-${gk})`,
        sideFill: `url(#${id}-side-${gk})`,
        stroke, sw: 1.2, cr: 3.5,
        shadowId: null,
      });
      const [lx, ly] = proj(it.gx, it.gy, 0.48);
      parent.append(el('circle', {
        cx: f1(lx), cy: f1(ly), r: 2.1,
        fill: pal.loadOk, stroke: pal.dark ? '#0a1912' : '#ffffff', 'stroke-width': 0.8,
      }));
    }
  }

  function drawLaptop25D(parent, cx, cy, pal, tone) {
    const stroke = pal.dark ? '#cbd5e1' : pal.ink;
    const g = el('g', { transform: `translate(${f1(cx)}, ${f1(cy - 1)})` });
    // Angled keyboard base (isometric parallelogram)
    g.append(el('path', {
      d: 'M-18 4 L2 -6 L22 4 L2 14 Z',
      fill: pal.dark ? '#334155' : '#e7e5e4', stroke, 'stroke-width': 1.45, 'stroke-linejoin': 'round',
    }));
    // Keyboard edge thickness
    g.append(el('path', {
      d: 'M-18 4 L2 14 L22 4 L22 6.8 L2 16.8 L-18 6.8 Z',
      fill: pal.dark ? '#1e293b' : '#a8a29e', stroke, 'stroke-width': 1.25, 'stroke-linejoin': 'round',
    }));
    // Trackpad detail
    g.append(el('path', {
      d: 'M-2 7 L4 4 L9 6.5 L3 9.5 Z',
      fill: pal.dark ? '#475569' : '#d6d3d1', opacity: 0.9,
    }));
    // Hinged dark upright display screen
    g.append(el('path', {
      d: 'M-18 3 L-21 -19 L-1 -29 L2 -7 Z',
      fill: '#1e293b', stroke, 'stroke-width': 1.5, 'stroke-linejoin': 'round',
    }));
    // Screen inner panel
    g.append(el('path', {
      d: 'M-16 0.2 L-18.3 -16.8 L-2.8 -24.8 L-0.4 -7.8 Z',
      fill: '#0f172a',
    }));
    // Subtle screen glare highlight
    g.append(el('path', {
      d: 'M-16.5 -14.5 L-11 -17.5 L-13 -3 L-15.5 -1.5 Z',
      fill: '#ffffff', opacity: 0.16,
    }));
    // Crisp pastel code/UI bars on screen
    g.append(el('line', { x1: -14.5, y1: -13, x2: -6, y2: -17.3, stroke: '#38bdf8', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    g.append(el('line', { x1: -13.6, y1: -8.5, x2: -8, y2: -11.3, stroke: '#4ade80', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
    g.append(el('line', { x1: -12.8, y1: -4.2, x2: -5.5, y2: -7.9, stroke: tone.edge, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
    parent.append(g);
  }

  function drawPhone25D(parent, cx, cy, pal, tone) {
    const stroke = pal.dark ? '#cbd5e1' : pal.ink;
    const g = el('g', { transform: `translate(${f1(cx)}, ${f1(cy - 3)})` });
    // Shadow
    g.append(el('ellipse', { cx: 1, cy: 11, rx: 12, ry: 5, fill: pal.shadow, opacity: pal.dark ? 0.35 : 0.16 }));
    // Phone thickness side
    g.append(el('path', {
      d: 'M-9 -16 L9 -20 Q12 -20 12 -16 L12 8 Q12 11 9 12 L-7 15 L-9 13 Z',
      fill: '#334155', stroke, 'stroke-width': 1.35, 'stroke-linejoin': 'round',
    }));
    // Phone bezel face
    g.append(el('rect', {
      x: -10, y: -18, width: 19, height: 30, rx: 4,
      transform: 'skewY(-11)',
      fill: '#1e293b', stroke, 'stroke-width': 1.5,
    }));
    // Active screen
    g.append(el('rect', {
      x: -7.6, y: -14.8, width: 14.2, height: 23.2, rx: 2,
      transform: 'skewY(-11)',
      fill: '#0f172a',
    }));
    // Notch + UI cards
    g.append(el('rect', { x: -3.2, y: -13.6, width: 5.4, height: 1.5, rx: 0.75, transform: 'skewY(-11)', fill: '#475569' }));
    g.append(el('rect', { x: -5.5, y: -9.8, width: 10, height: 5.5, rx: 1.4, transform: 'skewY(-11)', fill: tone.edge, opacity: 0.85 }));
    g.append(el('rect', { x: -5.5, y: -2.2, width: 10, height: 3.2, rx: 1, transform: 'skewY(-11)', fill: '#38bdf8', opacity: 0.7 }));
    g.append(el('rect', { x: -5.5, y: 2.5, width: 6.8, height: 2.6, rx: 1, transform: 'skewY(-11)', fill: '#4ade80', opacity: 0.7 }));
    parent.append(g);
  }

  function drawCustomIcon(parent, iconSpec, cx, cy, pal, tone, pendingIcons, node, compact = false) {
    let spec = String(iconSpec || '').trim();
    if (!spec) return false;

    const g = el('g', { transform: `translate(${f1(cx)}, ${f1(cy - (compact ? 0 : 1))})` });
    // Soft isometric disc backing so custom icons pop cleanly on every surface
    g.append(el('ellipse', {
      cx: 0, cy: compact ? 0 : 1.5, rx: compact ? 15 : 20, ry: compact ? 9 : 12.5,
      fill: pal.dark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.58)',
      stroke: pal.dark ? 'rgba(255,255,255,0.16)' : 'rgba(33,30,27,0.12)',
      'stroke-width': 1,
    }));

    const col = tone.glyph;
    const sz = compact ? 16 : 21;
    const half = sz / 2;
    let low = spec.toLowerCase();

    const mountSvgBox = (vb, strokeMode = true) => el('svg', {
      x: f1(-half), y: f1(-half), width: sz, height: sz,
      viewBox: vb || '0 0 24 24',
      fill: strokeMode ? 'none' : col,
      stroke: strokeMode ? col : 'none',
      'stroke-width': strokeMode ? 1.9 : undefined,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      color: col,
    });

    // 1. Registered custom iso icon (VZ.registerIsoIcon)
    if (ISO_ICONS.has(low)) {
      const reg = ISO_ICONS.get(low);
      if (typeof reg === 'function') {
        const inner = el('g');
        reg(inner, { color: col, pal, palette: pal, tone, el, node, size: sz });
        g.append(inner);
      } else if (typeof reg === 'string') {
        const parsed = parseSafeSvgMarkup(reg);
        if (parsed) {
          const innerSvg = parsed.childElementCount === 1 && parsed.firstElementChild.localName === 'svg'
            ? parsed.firstElementChild : null;
          const box = mountSvgBox(innerSvg?.getAttribute('viewBox') || '0 0 24 24', !innerSvg);
          importSafeSvgNodes(box, innerSvg || parsed);
          g.append(box);
        }
      }
      parent.append(g);
      return true;
    }

    // 1b. Shared registry reference (lucide: / stamp: / illust: / pack:) through VZ.assets.resolve
    const assetMatch = spec.match(ASSET_RE);
    if (assetMatch) {
      const cached = ASSET_CACHE.get(spec);
      if (cached) {
        if (cached.kind === 'emoji') {
          g.append(el('text', { x: 0, y: compact ? 5.2 : 6.4, 'text-anchor': 'middle', 'font-size': compact ? 14 : 17.5 }, cached.emoji));
          parent.append(g);
          return true;
        }
        if (cached.kind === 'image') {
          g.append(el('image', {
            href: cached.href, x: f1(-sz / 2), y: f1(-sz / 2), width: sz, height: sz, preserveAspectRatio: 'xMidYMid meet',
          }));
          parent.append(g);
          return true;
        }
        const parsed = parseSafeSvgMarkup(cached.markup);
        if (parsed) {
          const innerSvg = parsed.childElementCount === 1 && parsed.firstElementChild.localName === 'svg'
            ? parsed.firstElementChild : null;
          const vb = innerSvg?.getAttribute('viewBox') || '0 0 24 24';
          const box = cached.colored
            ? el('svg', { x: f1(-half), y: f1(-half), width: sz, height: sz, viewBox: vb, color: col })
            : mountSvgBox(vb, true);
          importSafeSvgNodes(box, innerSvg || parsed);
          g.append(box);
          parent.append(g);
          return true;
        }
      }
      const bare = spec.slice(assetMatch[0].length).trim();
      if (assetMatch[1].toLowerCase() === 'lucide' && (resolveLucideEntry(bare.toLowerCase()) || cached === false || !hasAssetApi())) {
        spec = bare;
        low = bare.toLowerCase();
      } else if (hasAssetApi() && cached === undefined) {
        if (pendingIcons) pendingIcons.add(spec);
      }
    }

    // 2. Inline SVG markup: icon="svg:<path .../>"
    if (/^svg:/i.test(spec)) {
      const rawSvg = spec.slice(4).trim();
      const parsed = parseSafeSvgMarkup(rawSvg);
      if (parsed) {
        const innerSvg = parsed.childElementCount === 1 && parsed.firstElementChild.localName === 'svg'
          ? parsed.firstElementChild : null;
        const box = mountSvgBox(innerSvg?.getAttribute('viewBox') || '0 0 24 24', !innerSvg);
        importSafeSvgNodes(box, innerSvg || parsed);
        g.append(box);
        parent.append(g);
        return true;
      }
    }

    // 3. DOM SVG / template reference: icon="#my-icon-id"
    if (spec.startsWith('#') && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const ref = document.getElementById(spec.slice(1));
      if (ref) {
        const root = ref.tagName && ref.tagName.toUpperCase() === 'TEMPLATE' && ref.content ? ref.content : ref;
        const svgChild = root.tagName && root.tagName.toLowerCase() === 'svg'
          ? root
          : (root.querySelector ? root.querySelector('svg') : null);
        const src = svgChild || root;
        const vb = svgChild?.getAttribute?.('viewBox') || '0 0 24 24';
        const box = mountSvgBox(vb, !svgChild);
        importSafeSvgNodes(box, src);
        g.append(box);
        parent.append(g);
        return true;
      }
    }

    // 4. Image URL / data URI: icon="https://..." or icon="data:image/..."
    if (isSafeImageUrl(spec)) {
      const imgSz = compact ? 17 : 23;
      g.append(el('image', {
        href: spec,
        x: f1(-imgSz / 2), y: f1(-imgSz / 2),
        width: imgSz, height: imgSz,
        preserveAspectRatio: 'xMidYMid meet',
      }));
      parent.append(g);
      return true;
    }

    // 5. Emoji / short pictograph: icon="emoji:🚀" or bare emoji
    if (isEmojiSpec(spec)) {
      const glyph = spec.replace(/^emoji:/i, '').trim();
      g.append(el('text', {
        x: 0, y: compact ? 5.2 : 6.4, 'text-anchor': 'middle',
        'font-size': compact ? 14 : 17.5,
      }, glyph));
      parent.append(g);
      return true;
    }

    // 6. Lucide / VizBox icon name (VZ.icons, window.VZ_ICONS, window.lucide)
    if (isLucideCandidate(spec)) {
      const entry = resolveLucideEntry(low);
      if (entry) {
        const box = mountSvgBox('0 0 24 24', true);
        if (entry.kind === 'markup') {
          const parsed = parseSafeSvgMarkup(entry.body);
          if (parsed) importSafeSvgNodes(box, parsed);
        } else if (entry.kind === 'nodes') {
          for (const [tag, attrs] of entry.nodes) {
            if (ALLOWED_SVG_TAGS.has(tag)) box.append(el(tag, attrs));
          }
        }
        g.append(box);
        parent.append(g);
        return true;
      }
      if (pendingIcons) pendingIcons.add(low);
    }

    // Graceful fallback while loading or for unknown literal
    const tag = spec.replace(/^#/, '').replace(ASSET_RE, '').slice(0, 3).toUpperCase();
    g.append(el('text', {
      x: 0, y: 4.2, 'text-anchor': 'middle',
      'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 750, fill: col,
    }, tag));
    parent.append(g);
    return true;
  }

  function drawTopMonolineIcon(parent, kind, cx, cy, pal, tone, pendingIcons = null, node = null) {
    if (ISO_ICONS.has(kind)) {
      return drawCustomIcon(parent, kind, cx, cy, pal, tone, pendingIcons, node, false);
    }
    const g = el('g', { transform: `translate(${f1(cx)}, ${f1(cy - 1)})` });
    // Soft isometric disc backing so the vector glyph pops crisply
    g.append(el('ellipse', {
      cx: 0, cy: 1.5, rx: 20, ry: 12.5,
      fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.52)',
      stroke: pal.dark ? 'rgba(255,255,255,0.14)' : 'rgba(33,30,27,0.12)',
      'stroke-width': 1,
    }));

    const col = tone.glyph;
    const base = { fill: 'none', stroke: col, 'stroke-width': 1.85, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

    if (kind === 'gateway' || kind === 'lb' || kind === 'loadbalancer' || kind === 'proxy' || kind === 'ingress' || kind === 'router') {
      // Load-balancer 1-to-3 branching arrows
      g.append(el('path', { ...base, d: 'M-11 0 H-2 M-2 0 C2 0 2 -6.5 8 -6.5 M-2 0 H9 M-2 0 C2 0 2 6.5 8 6.5' }));
      g.append(el('path', { ...base, d: 'M6 -9 L9.5 -6.5 L6 -4' }));
      g.append(el('path', { ...base, d: 'M6.8 -2.3 L10.2 0 L6.8 2.3' }));
      g.append(el('path', { ...base, d: 'M6 4 L9.5 6.5 L6 9' }));
      g.append(el('circle', { cx: -11, cy: 0, r: 2.3, fill: col }));
    } else if (kind === 'server' || kind === 'vm' || kind === 'host' || kind === 'compute') {
      // Twin stacked rack server units with LEDs
      g.append(el('rect', { ...base, x: -10.5, y: -8.5, width: 21, height: 7.2, rx: 2, fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)' }));
      g.append(el('rect', { ...base, x: -10.5, y: 1.5, width: 21, height: 7.2, rx: 2, fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)' }));
      g.append(el('circle', { cx: -6.5, cy: -4.9, r: 1.5, fill: pal.loadOk }));
      g.append(el('circle', { cx: -6.5, cy: 5.1, r: 1.5, fill: pal.loadOk }));
      g.append(el('line', { ...base, 'stroke-width': 1.5, x1: -1.5, y1: -4.9, x2: 6.5, y2: -4.9 }));
      g.append(el('line', { ...base, 'stroke-width': 1.5, x1: -1.5, y1: 5.1, x2: 6.5, y2: 5.1 }));
    } else if (kind === 'service' || kind === 'api' || kind === 'microservice' || kind === 'worker' || kind === 'fn') {
      // Precision cog / microservice gear
      g.append(el('circle', { ...base, cx: 0, cy: 0, r: 4.4 }));
      g.append(el('path', {
        ...base,
        d: 'M-1.8 -9.5 H1.8 L2.5 -7.1 A7.3 7.3 0 0 1 5.1 -5.8 L7.3 -7 L9.4 -4.8 L7.9 -2.6 A7.3 7.3 0 0 1 8.5 0 A7.3 7.3 0 0 1 7.9 2.6 L9.4 4.8 L7.3 7 L5.1 5.8 A7.3 7.3 0 0 1 2.5 7.1 L1.8 9.5 H-1.8 L-2.5 7.1 A7.3 7.3 0 0 1 -5.1 5.8 L-7.3 7 L-9.4 4.8 L-7.9 2.6 A7.3 7.3 0 0 1 -8.5 0 A7.3 7.3 0 0 1 -7.9 -2.6 L-9.4 -4.8 L-7.3 -7 L-5.1 -5.8 A7.3 7.3 0 0 1 -2.5 -7.1 Z',
        'stroke-width': 1.55,
      }));
    } else if (kind === 'cart' || kind === 'orders' || kind === 'shop' || kind === 'commerce') {
      // Tactile shopping cart
      g.append(el('path', { ...base, d: 'M-11 -7.5 H-7.5 L-4.8 3.2 H6.8 L9.4 -4.2 H-6.2' }));
      g.append(el('circle', { cx: -3.8, cy: 7.4, r: 1.8, fill: col }));
      g.append(el('circle', { cx: 5.6, cy: 7.4, r: 1.8, fill: col }));
    } else if (kind === 'card' || kind === 'payments' || kind === 'billing' || kind === 'stripe' || kind === 'wallet') {
      // Payment credit card
      g.append(el('rect', { ...base, x: -11, y: -7.5, width: 22, height: 15, rx: 2.5, fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)' }));
      g.append(el('line', { ...base, x1: -11, y1: -2.4, x2: 11, y2: -2.4, 'stroke-width': 2.2 }));
      g.append(el('rect', { x: -7.5, y: 1.2, width: 4.5, height: 3.2, rx: 0.7, fill: pal.loadWarn }));
      g.append(el('line', { ...base, 'stroke-width': 1.5, x1: 1, y1: 3, x2: 7.5, y2: 3 }));
    } else if (kind === 'cache' || kind === 'redis' || kind === 'kv' || kind === 'memcached') {
      // High-speed lightning bolt
      g.append(el('path', {
        d: 'M1.8 -10.2 L-7.4 0.8 H-0.4 L-2.2 10.2 L7.6 -1.2 H0.5 Z',
        fill: pal.dark ? '#fbbf24' : '#f59e0b', stroke: col, 'stroke-width': 1.5, 'stroke-linejoin': 'round',
      }));
    } else if (kind === 'queue' || kind === 'kafka' || kind === 'mq' || kind === 'broker' || kind === 'bus' || kind === 'stream') {
      // Channel rails with 3 queued packets
      g.append(el('line', { ...base, x1: -11.5, y1: -6.8, x2: 8.5, y2: -6.8 }));
      g.append(el('line', { ...base, x1: -11.5, y1: 6.8, x2: 8.5, y2: 6.8 }));
      for (const qx of [-9.5, -3.5, 2.5]) {
        g.append(el('rect', { x: qx, y: -3.8, width: 4.4, height: 7.6, rx: 1.2, fill: tone.edge, stroke: col, 'stroke-width': 1.15 }));
      }
      g.append(el('path', { ...base, d: 'M8.5 -3.2 L12.2 0 L8.5 3.2' }));
    } else if (kind === 'cdn' || kind === 'dns' || kind === 'edge' || kind === 'globe' || kind === 'cloud') {
      // Edge globe
      g.append(el('circle', { ...base, cx: 0, cy: 0, r: 9.2 }));
      g.append(el('ellipse', { ...base, cx: 0, cy: 0, rx: 4.2, ry: 9.2, 'stroke-width': 1.4 }));
      g.append(el('line', { ...base, x1: -8.8, y1: 0, x2: 8.8, y2: 0, 'stroke-width': 1.4 }));
      g.append(el('circle', { cx: 6.5, cy: -6.2, r: 2.1, fill: pal.loadOk, stroke: col, 'stroke-width': 1 }));
    } else if (kind === 'shield' || kind === 'auth' || kind === 'waf' || kind === 'firewall' || kind === 'security' || kind === 'iam') {
      // Security shield + checkmark
      g.append(el('path', {
        ...base,
        d: 'M0 -9.8 L8.8 -6.4 V0.4 C8.8 5.2 5 8.2 0 10.2 C-5 8.2 -8.8 5.2 -8.8 0.4 V-6.4 Z',
        fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
      }));
      g.append(el('path', { ...base, d: 'M-3.4 0.3 L-0.8 2.9 L4 -2.3', 'stroke-width': 2 }));
    } else if (kind === 'llm' || kind === 'ai' || kind === 'model' || kind === 'gpu' || kind === 'agent') {
      // AI 4-point sparkle + companion stars
      g.append(el('path', {
        d: 'M-1 -10.2 C-0.5 -3.6 1.6 -1.5 8.2 -1 C1.6 -0.5 -0.5 1.6 -1 8.2 C-1.5 1.6 -3.6 -0.5 -10.2 -1 C-3.6 -1.5 -1.5 -3.6 -1 -10.2 Z',
        fill: pal.dark ? '#e9d5ff' : tone.edge, stroke: col, 'stroke-width': 1.25, 'stroke-linejoin': 'round',
      }));
      g.append(el('circle', { cx: 7.5, cy: -7.5, r: 1.9, fill: pal.loadWarn }));
      g.append(el('circle', { cx: 7.2, cy: 6.2, r: 1.3, fill: col }));
    } else if (kind === 'bucket' || kind === 'storage' || kind === 's3' || kind === 'blob' || kind === 'disk') {
      // Object storage bucket
      g.append(el('path', {
        ...base,
        d: 'M-8.5 -4.2 L-6.8 6.8 C-6.4 8.8 -3.4 9.8 0 9.8 C3.4 9.8 6.4 8.8 6.8 6.8 L8.5 -4.2',
        fill: pal.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
      }));
      g.append(el('ellipse', { ...base, cx: 0, cy: -4.2, rx: 8.5, ry: 3.1, fill: pal.dark ? 'rgba(255,255,255,0.12)' : '#ffffff' }));
      g.append(el('path', { ...base, d: 'M-5.5 -5.8 C-5.5 -10.8 5.5 -10.8 5.5 -5.8', 'stroke-width': 1.45 }));
    } else {
      // Unknown custom kind fallback: crisp cube + compact tag
      const tag = kind.slice(0, 3).toUpperCase();
      g.append(el('text', {
        x: 0, y: 4.5, 'text-anchor': 'middle',
        'font-family': 'var(--vz-mono)', 'font-size': 10.5, 'font-weight': 750, fill: col,
      }, tag));
    }
    parent.append(g);
  }

  // ---------- Overlap-Free Bounding Box Helpers ----------
  function rectsOverlap(a, b, pad = 6) {
    return !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
  }

  // ---------- Isometric Edge Router (orthogonal elbows, via waypoints, smooth curves) ----------
  // Point on a node footprint boundary in the direction of (tx, ty), pushed out by margin.
  function boundaryPoint(n, fp, tx, ty, margin) {
    const dx = tx - n.x;
    const dy = ty - n.y;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (adx < 1e-6 && ady < 1e-6) return [n.x, n.y];
    const hx = fp.sx / 2 + margin;
    const hy = fp.sy / 2 + margin;
    const t = Math.min(1, adx > 1e-6 ? hx / adx : Infinity, ady > 1e-6 ? hy / ady : Infinity);
    return [n.x + dx * t, n.y + dy * t];
  }

  function roundedPolylinePath(S) {
    let d = `M${ptStr(S[0])}`;
    for (let i = 1; i < S.length - 1; i++) {
      const r = Math.min(18, distPt(S[i - 1], S[i]) * 0.4, distPt(S[i], S[i + 1]) * 0.4);
      d += ` L${ptStr(stepToward(S[i], S[i - 1], r))} Q${ptStr(S[i])} ${ptStr(stepToward(S[i], S[i + 1], r))}`;
    }
    return `${d} L${ptStr(S[S.length - 1])}`;
  }

  // Smooth cubic bezier through every point (Catmull-Rom converted to bezier segments); also returns a flattened copy.
  function smoothPath(S) {
    let d = `M${ptStr(S[0])}`;
    const flat = [S[0]];
    for (let i = 0; i < S.length - 1; i++) {
      const p0 = S[i - 1] || S[i];
      const p1 = S[i];
      const p2 = S[i + 1];
      const p3 = S[i + 2] || S[i + 1];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${ptStr(c1)} ${ptStr(c2)} ${ptStr(p2)}`;
      for (let k = 1; k <= 10; k++) {
        const t = k / 10;
        const u = 1 - t;
        flat.push([
          u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
          u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1],
        ]);
      }
    }
    return { d, flat };
  }

  // Point at a fraction of the total length of a polyline, with the index of the segment it falls on.
  function polylineAt(pts, frac) {
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) { const l = distPt(pts[i], pts[i + 1]); lens.push(l); total += l; }
    let want = total * frac;
    for (let i = 0; i < lens.length; i++) {
      if (want <= lens[i] || i === lens.length - 1) {
        return { pt: lerpPt(pts[i], pts[i + 1], lens[i] ? clamp(want / lens[i], 0, 1) : 0, ), seg: i };
      }
      want -= lens[i];
    }
    return { pt: pts[0], seg: 0 };
  }

  // Edge with user waypoints (via=x,y;x,y) and/or the curve flag. Grid coordinates, optional z in floors.
  function routeCustomEdge(ed, a, b, fpA, fpB, proj, fpScale, za, zb) {
    const ez = 0.16;
    const margin = 0.06 * fpScale;
    const via = ed.via || [];

    if (!via.length) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const aligned = Math.abs(dx) <= 0.08 || Math.abs(dy) <= 0.08;
      let ctrl;
      if (!aligned) {
        ctrl = dy < 0 ? [a.x, b.y] : [b.x, a.y];
      } else {
        const len = Math.hypot(dx, dy) || 1;
        const bulge = Math.min(0.9, len * 0.28);
        ctrl = [(a.x + b.x) / 2 - (dy / len) * bulge, (a.y + b.y) / 2 + (dx / len) * bulge];
      }
      const s = boundaryPoint(a, fpA, ctrl[0], ctrl[1], margin);
      const e = boundaryPoint(b, fpB, ctrl[0], ctrl[1], margin * 1.5);
      const p1 = proj(s[0], s[1], za + ez);
      const p2 = proj(e[0], e[1], zb + ez);
      const pc = proj(ctrl[0], ctrl[1], (za + zb) / 2 + ez);
      const q = t => [
        (1 - t) * (1 - t) * p1[0] + 2 * (1 - t) * t * pc[0] + t * t * p2[0],
        (1 - t) * (1 - t) * p1[1] + 2 * (1 - t) * t * pc[1] + t * t * p2[1],
      ];
      return {
        pathD: `M${ptStr(p1)} Q${ptStr(pc)} ${ptStr(p2)}`,
        midPt: q(0.5),
        samplePts: [q(0.5), q(0.36), q(0.64)],
        waypoints: [p1, q(0.5), p2],
      };
    }

    const n = via.length + 1;
    const vp = via.map((v, i) => [v[0], v[1], v[2] !== null && v[2] !== undefined ? v[2] * FLOOR_H : za + (zb - za) * ((i + 1) / n)]);
    const s = boundaryPoint(a, fpA, vp[0][0], vp[0][1], margin);
    const e = boundaryPoint(b, fpB, vp[vp.length - 1][0], vp[vp.length - 1][1], margin * 1.5);
    const S = [
      proj(s[0], s[1], za + ez),
      ...vp.map(p => proj(p[0], p[1], p[2] + ez)),
      proj(e[0], e[1], zb + ez),
    ];

    if (ed.curve) {
      const sm = smoothPath(S);
      const mid = polylineAt(sm.flat, 0.5).pt;
      return {
        pathD: sm.d,
        midPt: mid,
        samplePts: [mid, polylineAt(sm.flat, 0.36).pt, polylineAt(sm.flat, 0.64).pt],
        waypoints: [...S, mid],
      };
    }

    // Straight polyline with rounded corners: the label sits on the middle segment (the one holding half the length).
    const half = polylineAt(S, 0.5);
    const segMid = i => lerpPt(S[i], S[i + 1], 0.5);
    const order = S.slice(0, -1).map((_, i) => i).sort((p, q) => distPt(S[q], S[q + 1]) - distPt(S[p], S[p + 1]));
    const midPt = segMid(half.seg);
    return {
      pathD: roundedPolylinePath(S),
      midPt,
      samplePts: [midPt, ...order.filter(i => i !== half.seg).map(segMid)],
      waypoints: S,
    };
  }

  function routeEdges(edges, nodes, proj, fpScale = 1) {
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const pairCount = new Map();
    for (const ed of edges) {
      const k = [ed.from, ed.to].sort().join('|');
      pairCount.set(k, (pairCount.get(k) || 0) + 1);
    }
    const pairSeen = new Map();

    const results = [];
    for (const ed of edges) {
      const a = nodeMap.get(ed.from);
      const b = nodeMap.get(ed.to);
      if (!a || !b) continue;

      const pairKey = [ed.from, ed.to].sort().join('|');
      const totalPair = pairCount.get(pairKey) || 1;
      const idxPair = pairSeen.get(pairKey) || 0;
      pairSeen.set(pairKey, idxPair + 1);

      const fpA = nodeFootprint(a, fpScale);
      const fpB = nodeFootprint(b, fpScale);
      const ez = 0.16;
      const za = elev(a);
      const zb = elev(b);

      if ((ed.via && ed.via.length) || ed.curve) {
        results.push({ ed, ...routeCustomEdge(ed, a, b, fpA, fpB, proj, fpScale, za, zb) });
        continue;
      }

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const alignedX = Math.abs(dy) <= 0.08;
      const alignedY = Math.abs(dx) <= 0.08;

      let pathD = '';
      let midPt = [0, 0];
      let samplePts = [];
      let waypoints = [];

      if (alignedX && alignedY && Math.abs(za - zb) > 0.01) {
        // Stacked on different floors: a straight vertical link between the two blocks.
        const up = zb > za;
        const p1 = proj(a.x, a.y, za + (up ? Math.max(0.5, fpA.h) : 0.1));
        const p2 = proj(b.x, b.y, zb + (up ? 0.04 : Math.max(0.5, fpB.h)));
        pathD = `M${ptStr(p1)} L${ptStr(p2)}`;
        midPt = lerpPt(p1, p2, 0.5);
        samplePts = [lerpPt(p1, p2, 0.5), lerpPt(p1, p2, 0.36), lerpPt(p1, p2, 0.64)];
        waypoints = [p1, p2];
      } else if (alignedX || alignedY) {
        let sx = 0, sy = 0;
        if (alignedX) sx = dx >= 0 ? 1 : -1;
        else sy = dy >= 0 ? 1 : -1;

        const padA = (alignedX ? fpA.sx : fpA.sy) / 2 + 0.06 * fpScale;
        const padB = (alignedX ? fpB.sx : fpB.sy) / 2 + 0.09 * fpScale;
        let p1 = proj(a.x + sx * padA, a.y + sy * padA, za + ez);
        let p2 = proj(b.x - sx * padB, b.y - sy * padB, zb + ez);

        // Separate parallel/reverse lanes cleanly
        if (totalPair > 1) {
          const vx = p2[0] - p1[0], vy = p2[1] - p1[1];
          const len = Math.hypot(vx, vy) || 1;
          const nx = -vy / len, ny = vx / len;
          const laneSign = (ed.from < ed.to ? 1 : -1) * (idxPair % 2 === 0 ? 1 : -1);
          const off = (totalPair === 2 ? 8.5 : 7) * (idxPair === 0 && ed.from < ed.to ? 1 : laneSign);
          p1 = [p1[0] + nx * off, p1[1] + ny * off];
          p2 = [p2[0] + nx * off, p2[1] + ny * off];
        }

        pathD = `M${ptStr(p1)} L${ptStr(p2)}`;
        midPt = lerpPt(p1, p2, 0.5);
        samplePts = [lerpPt(p1, p2, 0.5), lerpPt(p1, p2, 0.36), lerpPt(p1, p2, 0.64)];
        waypoints = [p1, p2];
      } else {
        // Choose isometric elbow avoiding bottom label plates and intermediate obstacle nodes
        const candX = { kx: b.x, ky: a.y, firstX: true };
        const candY = { kx: a.x, ky: b.y, firstX: false };
        const minObstacleDist = c => {
          let minD = 999;
          for (const n of nodes) {
            if (n.id === a.id || n.id === b.id) continue;
            // Distance from node center to the elbow point and both straight segments
            const dElbow = Math.hypot(n.x - c.kx, n.y - c.ky);
            let dSeg = dElbow;
            if (c.firstX) {
              if (Math.abs(n.y - a.y) < 0.35 && n.x > Math.min(a.x, b.x) && n.x < Math.max(a.x, b.x)) dSeg = Math.min(dSeg, Math.abs(n.y - a.y));
              if (Math.abs(n.x - b.x) < 0.35 && n.y > Math.min(a.y, b.y) && n.y < Math.max(a.y, b.y)) dSeg = Math.min(dSeg, Math.abs(n.x - b.x));
            } else {
              if (Math.abs(n.x - a.x) < 0.35 && n.y > Math.min(a.y, b.y) && n.y < Math.max(a.y, b.y)) dSeg = Math.min(dSeg, Math.abs(n.x - a.x));
              if (Math.abs(n.y - b.y) < 0.35 && n.x > Math.min(a.x, b.x) && n.x < Math.max(a.x, b.x)) dSeg = Math.min(dSeg, Math.abs(n.y - b.y));
            }
            if (dSeg < minD) minD = dSeg;
          }
          return minD;
        };

        // Prefer exiting away from front-bottom label plates: going up-right (dy < 0) exits -y first; going down (dy > 0) exits +x first
        const pref = dy < 0 ? candY : candX;
        const alt = dy < 0 ? candX : candY;
        let chosen = pref;
        if (totalPair > 1) {
          chosen = idxPair % 2 === 0 ? pref : alt;
        } else if (minObstacleDist(pref) < 0.52 * fpScale && minObstacleDist(alt) > minObstacleDist(pref)) {
          chosen = alt;
        }

        const dirAx = chosen.firstX ? Math.sign(dx) : 0;
        const dirAy = chosen.firstX ? 0 : Math.sign(dy);
        const dirBx = chosen.firstX ? 0 : -Math.sign(dx);
        const dirBy = chosen.firstX ? -Math.sign(dy) : 0;

        const padA = (chosen.firstX ? fpA.sx : fpA.sy) / 2 + 0.06 * fpScale;
        const padB = (chosen.firstX ? fpB.sy : fpB.sx) / 2 + 0.09 * fpScale;

        const p1 = proj(a.x + dirAx * padA, a.y + dirAy * padA, za + ez);
        const pk = proj(chosen.kx, chosen.ky, (za + zb) / 2 + ez);
        const p2 = proj(b.x + dirBx * padB, b.y + dirBy * padB, zb + ez);

        const l1 = distPt(p1, pk);
        const l2 = distPt(pk, p2);
        const r = Math.min(20, l1 * 0.36, l2 * 0.36);
        const kIn = stepToward(pk, p1, r);
        const kOut = stepToward(pk, p2, r);

        pathD = `M${ptStr(p1)} L${ptStr(kIn)} Q${ptStr(pk)} ${ptStr(kOut)} L${ptStr(p2)}`;
        const elbowMid = [0.25 * kIn[0] + 0.5 * pk[0] + 0.25 * kOut[0], 0.25 * kIn[1] + 0.5 * pk[1] + 0.25 * kOut[1]];
        const seg1Mid = lerpPt(p1, kIn, 0.52);
        const seg2Mid = lerpPt(kOut, p2, 0.48);
        midPt = l1 >= l2 ? seg1Mid : seg2Mid;
        samplePts = [midPt, l1 >= l2 ? seg2Mid : seg1Mid, elbowMid];
        waypoints = [p1, kIn, elbowMid, kOut, p2];
      }

      results.push({ ed, pathD, midPt, samplePts, waypoints });
    }
    return results;
  }

  // ---------- Label layout (wrapped, measured plates) ----------
  const LABEL_MAX_W = 176;
  function nodeLabelLayout(n) {
    const title = wrapLabel(n.label, LABEL_MAX_W, 12, false, 700, 2);
    const sub = n.sub ? wrapLabel(n.sub, LABEL_MAX_W, 10, false, 520, 1) : null;
    const titleW = Math.max(...title.lines.map(l => measureText(l, 12, false, 700)));
    const subW = sub ? measureText(sub.lines[0], 10, false, 520) : 0;
    const pillW = Math.max(70, Math.max(titleW, subW) + 22, n.load !== null ? 102 : 0);
    const pillH = 23 + (title.lines.length - 1) * 13.5 + (n.sub ? 13 : 0) + (n.load !== null ? 16 : 0);
    const badge = n.badge ? wrapLabel(n.badge, 190, 10.4, true, 700, 1) : null;
    return { title, sub, pillW, pillH, badge };
  }

  // ---------- Full SVG Stage Builder for One Step ----------
  function buildStepSVG(step, pal, id, ariaTitle) {
    const { groups, nodes, edges, notes } = step;
    const { tw, th, fpScale } = computeGridScale(nodes);
    const rawProj = (gx, gy, gz = 0) => [(gx - gy) * tw, (gx + gy) * th - gz * ZH];
    const grpPad = 0.44 * fpScale;
    const pendingIcons = new Set();

    // Build custom hex tone entries for any node or group with color="#hex"
    const customTones = new Map(); // hex -> { key, tv }
    const toneFor = item => {
      if (item.color) {
        if (!customTones.has(item.color)) {
          customTones.set(item.color, {
            key: `c${customTones.size}`,
            tv: makeCustomTone(item.color, pal),
          });
        }
        return customTones.get(item.color);
      }
      const key = pal.tones[item.tone] ? item.tone : 'accent';
      return { key, tv: pal.tones[key] };
    };

    // Pre-register custom colors so defs include their gradients
    for (const g of groups) if (g.color) toneFor(g);
    for (const n of nodes) if (n.color) toneFor(n);

    // 1. Pre-compute tight diagram bounds (in raw projection space)
    const pts = [];
    for (const g of groups) {
      const xLo = Math.min(g.x1, g.x2) - grpPad;
      const xHi = Math.max(g.x1, g.x2) + grpPad;
      const yLo = Math.min(g.y1, g.y2) - grpPad;
      const yHi = Math.max(g.y1, g.y2) + grpPad;
      const gzu = elev(g);
      pts.push(rawProj(xLo, yLo, 0.1 + gzu));
      pts.push(rawProj(xHi, yLo, 0.1 + gzu));
      pts.push(rawProj(xHi, yHi, -0.35 + gzu));
      pts.push(rawProj(xLo, yHi, -0.35 + gzu));
      if (gzu > 0) pts.push(rawProj(xLo, yHi, -0.35), rawProj(xHi, yHi, -0.35));
      // Account for group label pill at front-left
      const [glx, gly] = rawProj(xLo, yHi, -0.05 + gzu);
      const gw = Math.max(60, measureText(g.label.toUpperCase(), 9.8, true, 700, 0.39) + 18);
      pts.push([glx - 6, gly + 30], [glx + gw, gly + 30]);
    }

    for (const n of nodes) {
      const fp = nodeFootprint(n, fpScale);
      const topZ = fp.isCyl ? 1.15
        : fp.isTall ? 1.28
        : fp.isStack ? 1.05
        : (n.kind === 'laptop' || n.kind === 'client' || n.kind === 'phone' || n.kind === 'mobile') && !n.shape ? 1.05
        : fp.h + 0.45;
      const zu = elev(n);
      const pT = rawProj(n.x - fp.sx / 2, n.y - fp.sy / 2, topZ + zu);
      const pR = rawProj(n.x + fp.sx / 2, n.y - fp.sy / 2, zu);
      const pB = rawProj(n.x + fp.sx / 2, n.y + fp.sy / 2, zu);
      const pL = rawProj(n.x - fp.sx / 2, n.y + fp.sy / 2, zu);
      const [cx] = rawProj(n.x, n.y, 0);

      const { pillW, pillH, badge: badgeLay } = nodeLabelLayout(n);

      pts.push([pL[0] - 8, pT[1] - (n.badge ? 36 : 10)]);
      pts.push([pR[0] + 8, pB[1] + pillH + 14]);
      pts.push([cx - pillW / 2 - 6, pB[1] + pillH + 14]);
      pts.push([cx + pillW / 2 + 6, pB[1] + pillH + 14]);
      if (zu > 0) {
        const ground = rawProj(n.x + fp.sx / 2, n.y + fp.sy / 2, 0);
        pts.push([pL[0] - 8, ground[1] + 8], [pR[0] + 8, ground[1] + 8]);
      }

      if (n.badge) {
        const bw = Math.max(48, measureText(badgeLay.lines[0], 10.4, true, 700) + 18);
        pts.push([cx - bw / 2 - 4, pT[1] - 38], [cx + bw / 2 + 4, pT[1] - 38]);
      }
    }

    // Include orthogonal edge elbows, packet dots, and edge label bounds so nothing can clip outside viewBox
    const rawRouted = routeEdges(edges, nodes, rawProj, fpScale);
    for (const r of rawRouted) {
      for (const wp of r.waypoints || []) {
        pts.push([wp[0] - 18, wp[1] - 16], [wp[0] + 18, wp[1] + 16]);
      }
      if (r.ed.label) {
        const el2 = wrapLabel(r.ed.label, 190, 10.6, false, 650, 2);
        const lw = Math.max(44, Math.max(...el2.lines.map(l => measureText(l, 10.6, false, 650))) + 18);
        const lhh = (el2.lines.length - 1) * 6;
        pts.push(
          [r.midPt[0] - lw / 2 - 8, r.midPt[1] - 14 - lhh],
          [r.midPt[0] + lw / 2 + 8, r.midPt[1] + 14 + lhh]
        );
      }
    }

    if (!pts.length) pts.push([-120, -60], [120, 60]);

    let minX = Math.min(...pts.map(p => p[0])) - 26;
    let maxX = Math.max(...pts.map(p => p[0])) + 26;
    let minY = Math.min(...pts.map(p => p[1])) - 22;
    let maxY = Math.max(...pts.map(p => p[1])) + 20;

    // Reserve clean minimum stage dimensions & center content
    const minStageW = notes.length ? 540 : 480;
    const minStageH = notes.length ? 275 : 240;
    let rawW = maxX - minX;
    let rawH = maxY - minY;
    if (rawW < minStageW) {
      const pad = (minStageW - rawW) / 2;
      minX -= pad; maxX += pad; rawW = minStageW;
    }
    if (rawH < minStageH) {
      const pad = (minStageH - rawH) / 2;
      minY -= pad; maxY += pad; rawH = minStageH;
    }

    let W = Math.ceil(rawW);
    let H = Math.ceil(rawH);
    const proj = (gx, gy, gz = 0) => {
      const [rx, ry] = rawProj(gx, gy, gz);
      return [rx - minX, ry - minY];
    };

    // Pre-compute occupied rectangles for overlap avoidance (node slabs + label plates + group labels)
    const occupied = [];
    const nodeMetrics = new Map();
    for (const n of nodes) {
      const fp = nodeFootprint(n, fpScale);
      const topElev = (fp.isStack ? 0.70 : fp.h) + elev(n);
      const zu = elev(n);
      const [cx, cyTop] = proj(n.x, n.y, topElev);
      const [bx, botY] = proj(n.x + fp.sx / 2, n.y + fp.sy / 2, zu);
      const [, topBackY] = proj(n.x - fp.sx / 2, n.y - fp.sy / 2, (fp.isCyl ? 1.0 : (fp.isStack ? 0.70 : fp.h)) + zu);
      const [leftX] = proj(n.x - fp.sx / 2, n.y + fp.sy / 2, zu);
      const [rightX] = proj(n.x + fp.sx / 2, n.y - fp.sy / 2, zu);

      const lay = nodeLabelLayout(n);
      const pillW = Math.round(lay.pillW);
      const pillH = lay.pillH;
      const pillX = cx - pillW / 2;
      const pillY = botY + 6;

      const slabBox = { x: leftX - 4, y: topBackY - 12, w: (rightX - leftX) + 8, h: (botY - topBackY) + 16 };
      const pillBox = { x: pillX, y: pillY, w: pillW, h: pillH };
      occupied.push(slabBox, pillBox);

      let badgeBox = null;
      if (n.badge) {
        const bw = Math.round(Math.max(48, measureText(lay.badge.lines[0], 10.4, true, 700) + 18));
        const bh = 22;
        const isDevice = !n.shape && (n.kind === 'laptop' || n.kind === 'client' || n.kind === 'phone' || n.kind === 'mobile');
        const bTop = (fp.isCyl ? proj(n.x, n.y, 1.05 + zu)[1] : (isDevice ? cyTop - 30 : topBackY - 6)) - bh - 8;
        badgeBox = { x: cx - bw / 2, y: bTop, w: bw, h: bh };
        occupied.push(badgeBox);
      }

      nodeMetrics.set(n.id, { fp, cx, cyTop, bx, botY, topBackY, pillBox, badgeBox, lay, zu });
    }

    // Check active packet types for bottom-left legend
    const activePacketTypes = PACKET_TYPES.filter(pt => edges.some(e => e.type === pt));
    const legendItems = activePacketTypes.map(pt => ({
      type: pt,
      w: 17 + measureText(pt, 10.8, false) + 12,
    }));
    const legendW = legendItems.length ? Math.round(legendItems.reduce((a, b) => a + b.w, 16)) : 0;
    const legendH = legendItems.length ? 27 : 0;

    // Pre-calculate floating Note card dimensions
    const noteCards = notes.map(nt => {
      const titleW = measureText(nt.title.toUpperCase(), 10.2, true, 750, 0.5) + 28;
      const maxLineW = nt.lines.reduce((mx, ln) => Math.max(mx, measureText(ln, 11.1, false, 540) + 28), 0);
      const nw = Math.round(clamp(Math.max(titleW, maxLineW, 156), 156, 258));
      const rows = nt.lines.map(ln => wrapLabel(ln, nw - 29, 11.1, false, 540, 2).lines);
      const extra = rows.reduce((a, r) => a + (r.length - 1), 0);
      const nh = 27 + nt.lines.length * 16.5 + extra * 13 + 10;
      return { ...nt, w: nw, h: nh, rows };
    });

    // Guarantee ZERO overlap for bottom-left legend & bottom-right note card(s) by expanding viewBox cleanly
    if (legendItems.length) {
      const lBox = { x: 12, y: H - legendH - 12, w: legendW, h: legendH };
      if (occupied.some(r => rectsOverlap(lBox, r, 8))) {
        H += legendH + 18;
      }
    }

    let noteDockY = H - 14;
    const totalNoteH = noteCards.reduce((s, c) => s + c.h + 8, 0) - (noteCards.length ? 8 : 0);
    const maxNoteW = noteCards.reduce((m, c) => Math.max(m, c.w), 0);
    if (noteCards.length) {
      const tryDock = { x: W - maxNoteW - 14, y: H - totalNoteH - 14, w: maxNoteW, h: totalNoteH };
      const hitsLegend = legendItems.length && rectsOverlap(tryDock, { x: 12, y: H - legendH - 12, w: legendW, h: legendH }, 12);
      const hitsContent = occupied.some(r => rectsOverlap(tryDock, r, 10));
      if (hitsLegend || hitsContent) {
        const rightMostHit = occupied.reduce((mx, r) => (r.y + r.h > tryDock.y - 10 ? Math.max(mx, r.x + r.w) : mx), 0);
        const neededW = Math.ceil(Math.max(rightMostHit + 16 + maxNoteW + 14, legendW + maxNoteW + 44));
        if (neededW - W <= 180) {
          W = Math.max(W, neededW);
        } else {
          const lowestHit = occupied.reduce((my, r) => (r.x + r.w > tryDock.x - 10 ? Math.max(my, r.y + r.h) : my), 0);
          H = Math.max(H, Math.ceil(lowestHit + 16 + totalNoteH + 14));
        }
      }
      noteDockY = H - 14;
    }

    // 2. Create SVG & <defs>
    const svg = el('svg', {
      class: 'vziso-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': ariaTitle || 'Isometric architecture diagram',
    });

    const defs = el('defs');

    // Isometric diamond grid pattern (exact 28×14 diamond)
    const pat = el('pattern', { id: `${id}-iso-grid`, width: 28, height: 14, patternUnits: 'userSpaceOnUse' });
    pat.append(el('path', {
      d: 'M0 7 L14 0 L28 7 L14 14 Z',
      fill: 'none', stroke: pal.gridStroke, 'stroke-width': 0.85,
    }));
    defs.append(pat);

    // Soft Gaussian blur filter for tactile ground drop shadows
    const flt = el('filter', { id: `${id}-blur`, x: '-35%', y: '-35%', width: '170%', height: '170%' });
    flt.append(el('feGaussianBlur', { stdDeviation: '3.2' }));
    defs.append(flt);

    // Per-tone + custom-hex 2-tone gradients (top face, extruded side wall, cylinder sheen) + arrowheads
    const allToneDefs = [
      ...Object.entries(pal.tones),
      ...[...customTones.values()].map(c => [c.key, c.tv]),
    ];
    for (const [tk, tv] of allToneDefs) {
      const gTop = el('linearGradient', { id: `${id}-top-${tk}`, x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
      gTop.append(el('stop', { offset: '0%', 'stop-color': tv.top0 }));
      gTop.append(el('stop', { offset: '100%', 'stop-color': tv.top1 }));
      defs.append(gTop);

      const gSide = el('linearGradient', { id: `${id}-side-${tk}`, x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
      gSide.append(el('stop', { offset: '0%', 'stop-color': tv.side0 }));
      gSide.append(el('stop', { offset: '48%', 'stop-color': tv.side0 }));
      gSide.append(el('stop', { offset: '53%', 'stop-color': tv.side1 }));
      gSide.append(el('stop', { offset: '100%', 'stop-color': tv.side1 }));
      defs.append(gSide);

      const gCyl = el('linearGradient', { id: `${id}-cyl-${tk}`, x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
      gCyl.append(el('stop', { offset: '0%', 'stop-color': tv.side0 }));
      gCyl.append(el('stop', { offset: '26%', 'stop-color': tv.top0 }));
      gCyl.append(el('stop', { offset: '60%', 'stop-color': tv.side0 }));
      gCyl.append(el('stop', { offset: '100%', 'stop-color': tv.side1 }));
      defs.append(gCyl);

      const mk = el('marker', {
        id: `${id}-arr-${tk}`, viewBox: '0 0 10 10', refX: 8, refY: 5,
        markerWidth: 6.8, markerHeight: 6.8, orient: 'auto-start-reverse',
      });
      mk.append(el('path', { d: 'M1,1.6 L8.8,5 L1,8.4 L2.8,5 Z', fill: tv.edge }));
      defs.append(mk);
    }

    // Default crisp ink arrowhead for clean technical request lines
    const mkInk = el('marker', {
      id: `${id}-arr-ink`, viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6.8, markerHeight: 6.8, orient: 'auto-start-reverse',
    });
    mkInk.append(el('path', { d: 'M1,1.6 L8.8,5 L1,8.4 L2.8,5 Z', fill: pal.edgeInk }));
    defs.append(mkInk);

    svg.append(defs);

    // Layer 0: Stage Canvas + Isometric Diamond Grid
    svg.append(el('rect', { x: 0, y: 0, width: W, height: H, fill: pal.stageBg }));
    svg.append(el('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${id}-iso-grid)` }));

    // Layer 1: Isometric Group Platforms
    const gLayer = el('g', { class: 'vziso-groups' });
    const groupsByFloor = [...groups].sort((a, b) => (a.z || 0) - (b.z || 0));
    for (const grp of groupsByFloor) {
      const { tv } = toneFor(grp);
      const gg = el('g', { class: 'vziso-group', 'data-id': grp.id });
      gLayer.append(gg);
      const gzu = elev(grp);
      const cx = (grp.x1 + grp.x2) / 2;
      const cy = (grp.y1 + grp.y2) / 2;
      const sx = Math.abs(grp.x2 - grp.x1) + grpPad * 2;
      const sy = Math.abs(grp.y2 - grp.y1) + grpPad * 2;

      if (gzu > 0) {
        // Raised platform: ground shadow plus four posts down to the floor
        const shg = buildDiamondCorners(proj, cx + 0.03, cy + 0.05, -0.3, sx, sy, 14);
        gg.append(el('path', { d: shg.topPath, fill: pal.shadow, opacity: pal.shadowOp * 0.55, filter: `url(#${id}-blur)` }));
        const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2;
        for (const [px, py] of [[x1 - 0.12, y0 + 0.12], [x0 + 0.12, y1 - 0.12], [x1 - 0.12, y1 - 0.12]]) {
          const top = proj(px, py, -0.18 + gzu);
          const bot = proj(px, py, -0.18);
          gg.append(el('line', {
            x1: f1(top[0]), y1: f1(top[1]), x2: f1(bot[0]), y2: f1(bot[1]),
            stroke: tv.groupStroke, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: 0.5,
          }));
        }
      }

      drawRoundedSlab(gg, proj, cx, cy, -0.18 + gzu, sx, sy, 0.14, {
        topFill: tv.groupFill,
        sideFill: pal.dark ? tv.side1 : tv.top1,
        stroke: tv.groupStroke,
        sw: 1.25, cr: 14, dashed: true,
      });

      const xLo = Math.min(grp.x1, grp.x2) - grpPad;
      const yHi = Math.max(grp.y1, grp.y2) + grpPad;
      const [lx, ly] = proj(xLo, yHi, -0.04 + gzu);
      const grpTxt = ellipsize(grp.label.toUpperCase(), 230, 9.8, true, 700);
      const gw = Math.round(Math.max(60, measureText(grpTxt, 9.8, true, 700, 0.39) + 16));
      let gxPos = clamp(lx - 4, 10, W - gw - 10);
      let gyPos = clamp(ly + 8, 10, H - 28);
      // Avoid corner nodes sitting on the group's left-front corner
      for (const [dx, dy] of [[0, 0], [0, 18], [-gw - 6, -4], [-gw - 6, 14], [0, 28], [-20, 14], [0, -22]]) {
        const bx = clamp(lx - 4 + dx, 10, W - gw - 10);
        const by = clamp(ly + 8 + dy, 10, H - 28);
        if (!occupied.some(r => rectsOverlap({ x: bx, y: by, w: gw, h: 19 }, r, 4))) {
          gxPos = bx; gyPos = by; break;
        }
      }

      gg.append(el('rect', {
        x: f1(gxPos), y: f1(gyPos), width: gw, height: 19, rx: 5,
        fill: pal.pillBg, stroke: tv.groupStroke, 'stroke-width': 1.15, opacity: 0.96,
      }));
      gg.append(el('text', {
        x: f1(gxPos + gw / 2), y: f1(gyPos + 12.8), 'text-anchor': 'middle',
        'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 700,
        fill: tv.edge, 'letter-spacing': '0.04em',
      }, grpTxt));
    }
    svg.append(gLayer);

    // Layer 2: Orthogonal Isometric Edges
    const routed = routeEdges(edges, nodes, proj, fpScale);
    const eLayer = el('g', { class: 'vziso-edges' });
    const pktLayer = el('g', { class: 'vziso-packets' });
    const eLabelLayer = el('g', { class: 'vziso-elabels' });
    const edgeEls = [];
    const packetTracks = [];
    const placedPills = [...occupied];

    for (const r of routed) {
      const { ed, pathD, samplePts } = r;
      const useSemanticStroke = ed.type !== 'request' || ed.tone !== 'accent';
      const strokeKey = useSemanticStroke && pal.tones[ed.tone] ? ed.tone : 'ink';
      const strokeCol = strokeKey === 'ink' ? pal.edgeInk : pal.tones[strokeKey].edge;

      const eg = el('g', { class: 'vziso-edge', 'data-from': ed.from, 'data-to': ed.to });
      const pathEl = el('path', {
        d: pathD,
        fill: 'none',
        stroke: strokeCol,
        'stroke-width': 1.9,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-dasharray': ed.dashed ? '5.5 4.2' : undefined,
        'marker-end': `url(#${id}-arr-${strokeKey})`,
        'marker-start': ed.both ? `url(#${id}-arr-${strokeKey})` : undefined,
      });
      eg.append(pathEl);
      eLayer.append(eg);
      edgeEls.push(eg);

      // Build animated packet glyph(s) on this edge
      const pktGroup = el('g', { class: 'vziso-pkt-group', 'data-from': ed.from, 'data-to': ed.to });
      const pktColor = pal.pkt[ed.type] || pal.pkt.request;
      const makePacketGlyph = () => {
        const g = el('g', { class: 'vziso-pkt' });
        if (ed.type === 'write') {
          g.append(el('rect', { x: -5.2, y: -5.2, width: 10.4, height: 10.4, rx: 3, fill: pktColor, opacity: 0.24 }));
          g.append(el('rect', { x: -3.8, y: -3.8, width: 7.6, height: 7.6, rx: 2, fill: pktColor, stroke: pal.pkt.halo, 'stroke-width': 1.3 }));
        } else if (ed.type === 'handshake') {
          g.append(el('circle', { cx: 0, cy: 0, r: 6.4, fill: pktColor, opacity: 0.2 }));
          g.append(el('circle', { cx: 0, cy: 0, r: 4.1, fill: pal.stageBg, stroke: pktColor, 'stroke-width': 2.1 }));
        } else {
          g.append(el('circle', { cx: 0, cy: 0, r: 6.8, fill: pktColor, opacity: 0.25 }));
          g.append(el('circle', { cx: 0, cy: 0, r: 4.1, fill: pktColor, stroke: pal.pkt.halo, 'stroke-width': 1.35 }));
        }
        return g;
      };

      const g1 = makePacketGlyph();
      pktGroup.append(g1);
      const glyphs = [{ el: g1, offset: 0.32, reverse: false }];
      if (ed.both) {
        const g2 = makePacketGlyph();
        pktGroup.append(g2);
        glyphs.push({ el: g2, offset: 0.72, reverse: true });
      }
      // Position at midpoint fallback initially (refined once mounted via getPointAtLength)
      g1.setAttribute('transform', `translate(${f1(samplePts[0][0])}, ${f1(samplePts[0][1])})`);
      if (glyphs[1]) glyphs[1].el.setAttribute('transform', `translate(${f1(samplePts[1][0])}, ${f1(samplePts[1][1])})`);
      pktLayer.append(pktGroup);
      packetTracks.push({ pathEl, pktGroup, glyphs, type: ed.type });

      // Floating Edge Label Pill (overlap-checked!)
      if (ed.label) {
        const wl = wrapLabel(ed.label, 190, 10.6, false, 650, 2);
        const lw = Math.round(Math.max(44, Math.max(...wl.lines.map(l => measureText(l, 10.6, false, 650))) + 18));
        const lh = 20 + (wl.lines.length - 1) * 12;
        let chosenPt = samplePts[0];
        let foundClear = false;
        const nudges = [[0, 0], [0, -15], [0, 15], [22, 0], [-22, 0], [18, -15], [-18, 15], [0, -26], [0, 26]];
        outer: for (const sp of samplePts) {
          for (const [nx, ny] of nudges) {
            const box = { x: sp[0] + nx - lw / 2, y: sp[1] + ny - lh / 2, w: lw, h: lh };
            if (box.x < 6 || box.y < 6 || box.x + box.w > W - 6 || box.y + box.h > H - 6) continue;
            if (!placedPills.some(o => rectsOverlap(box, o, 4))) {
              chosenPt = [sp[0] + nx, sp[1] + ny];
              placedPills.push(box);
              foundClear = true;
              break outer;
            }
          }
        }
        if (!foundClear) {
          chosenPt = [clamp(samplePts[0][0], lw / 2 + 8, W - lw / 2 - 8), clamp(samplePts[0][1], lh / 2 + 8, H - lh / 2 - 8)];
          placedPills.push({ x: chosenPt[0] - lw / 2, y: chosenPt[1] - lh / 2, w: lw, h: lh });
        }

        const lg = el('g', { class: 'vziso-edge', 'data-from': ed.from, 'data-to': ed.to });
        lg.append(el('rect', {
          x: f1(chosenPt[0] - lw / 2), y: f1(chosenPt[1] - lh / 2), width: lw, height: lh, rx: 10,
          fill: pal.pillBg, stroke: strokeCol, 'stroke-width': 1.2,
        }));
        const lblTxt = el('text', {
          x: f1(chosenPt[0]), y: f1(chosenPt[1] + 3.6 - (wl.lines.length - 1) * 6), 'text-anchor': 'middle',
          'font-family': 'var(--vz-sans)', 'font-size': 10.6, 'font-weight': 650,
          fill: pal.ink,
        });
        wl.lines.forEach((ln, k) => lblTxt.append(el('tspan', { x: f1(chosenPt[0]), dy: k ? 12 : 0 }, ln)));
        if (wl.truncated) lblTxt.append(el('title', {}, ed.label));
        lg.append(lblTxt);
        eLabelLayer.append(lg);
        edgeEls.push(lg);
      }
    }
    svg.append(eLayer);

    // Layer 3: Depth-Sorted 2.5D Isometric Nodes (painter's algorithm)
    const nLayer = el('g', { class: 'vziso-nodes' });
    const sorted = [...nodes].sort((a, b) => (a.x + a.y) - (b.x + b.y) || (a.z || 0) - (b.z || 0));
    const nodeEls = [];

    for (const n of sorted) {
      const { key: gradKey, tv } = toneFor(n);
      const m = nodeMetrics.get(n.id);
      const fp = m.fp;
      const ng = el('g', { class: 'vziso-node', 'data-id': n.id, tabindex: '0', role: 'button', 'aria-label': n.label });
      const stroke = pal.dark ? (tv.stroke || pal.ink) : pal.ink;
      // Everything a node draws goes through its own projection, raised by the node's floor.
      const zu = m.zu;
      const np = zu ? (gx, gy, gz = 0) => proj(gx, gy, gz + zu) : proj;
      if (zu > 0) drawPillar(ng, proj, n, fp, zu, id, gradKey, pal, tv, stroke);
      const decalZ = fp.isCyl ? 0.96 : fp.isStack ? 0.70 : fp.h;
      const isImage = n.kind === 'image';
      const decal = (opts = {}) => drawImageDecal(
        ng, np, opts.x ?? n.x, opts.y ?? n.y, opts.z ?? decalZ,
        { sx: opts.sx ?? fp.sx * 0.84, sy: opts.sy ?? fp.sy * 0.84 },
        opts.src ?? n.src, pal, opts
      );

      const customKindFn = ISO_KINDS.get(n.kind);
      if (customKindFn) {
        const ctx = {
          proj: np,
          z: zu,
          node: n,
          tone: tv,
          palette: pal,
          el,
          cx: m.cx,
          cy: m.cyTop,
          fpScale,
          drawBlock: (opts = {}) => drawRoundedSlab(
            ng, np,
            opts.x ?? n.x, opts.y ?? n.y, opts.z ?? 0,
            opts.sx ?? fp.sx, opts.sy ?? fp.sy, opts.h ?? fp.h,
            {
              topFill: opts.topFill || `url(#${id}-top-${gradKey})`,
              sideFill: opts.sideFill || `url(#${id}-side-${gradKey})`,
              stroke: opts.stroke || stroke,
              sw: opts.sw ?? 1.6,
              cr: opts.cr ?? fp.cr,
              shadowId: opts.shadow === false ? null : `${id}-blur`,
              shadowColor: pal.shadow,
              shadowOp: pal.shadowOp,
              dashed: Boolean(opts.dashed),
              creaseColor: pal.dark ? '#ffffff' : '#211e1b',
            }
          ),
          drawCylinder: (opts = {}) => drawCylinderNode(
            ng, np, opts.x ?? n.x, opts.y ?? n.y, opts.z ?? 0,
            id, gradKey, pal, tv, Boolean(opts.hasIcon || n.icon)
          ),
          drawIcon: (iconSpec = n.icon, ix = m.cx, iy = m.cyTop, opts = {}) => {
            if (iconSpec) return drawCustomIcon(ng, iconSpec, ix, iy, pal, tv, pendingIcons, n, Boolean(opts.compact));
            return drawTopMonolineIcon(ng, n.kind, ix, iy, pal, tv, pendingIcons, n);
          },
          // Lay a picture on a face of the block (default: the top face of the node's own block).
          drawImage: (src = n.src, opts = {}) => decal({ ...opts, src }),
          // Async lookup in the shared asset registry; warms the cache so ctx.drawIcon(ref) is then synchronous.
          resolveAsset: ref => resolveAssetRef(ref),
        };
        try { customKindFn(ng, ctx); } catch (e) { console.error('[vz-iso] custom kind', n.kind, e); }
      } else if (fp.isCyl) {
        const [tx, ty] = drawCylinderNode(ng, np, n.x, n.y, 0, id, gradKey, pal, tv, Boolean(n.icon) && !isImage);
        if (isImage) decal();
        else if (n.icon) drawCustomIcon(ng, n.icon, tx, ty, pal, tv, pendingIcons, n, true);
      } else if (fp.isStack) {
        const [sxTop, syTop] = drawStackNode(ng, np, n.x, n.y, fp, id, gradKey, pal, stroke);
        if (isImage) decal();
        else if (n.icon) drawCustomIcon(ng, n.icon, sxTop, syTop, pal, tv, pendingIcons, n, false);
        else drawTopMonolineIcon(ng, n.kind, sxTop, syTop, pal, tv, pendingIcons, n);
      } else if (!n.shape && (n.kind === 'cluster' || n.kind === 'k8s' || n.kind === 'nodes' || n.kind === 'fleet')) {
        drawRoundedSlab(ng, np, n.x, n.y, 0, fp.sx, fp.sy, fp.h, {
          topFill: tv.groupFill,
          sideFill: pal.dark ? tv.side1 : tv.top1,
          stroke: tv.groupStroke,
          sw: 1.45, cr: fp.cr,
          shadowId: `${id}-blur`, shadowColor: pal.shadow, shadowOp: pal.shadowOp * 0.85,
          dashed: true,
        });
        drawClusterMiniGrid(ng, np, { ...n, x: n.x, y: n.y }, id, pal, fpScale, gradKey, tv);
        if (n.icon) drawCustomIcon(ng, n.icon, m.cx, m.cyTop - 4, pal, tv, pendingIcons, n, true);
      } else {
        const geom = drawRoundedSlab(ng, np, n.x, n.y, 0, fp.sx, fp.sy, fp.h, {
          topFill: `url(#${id}-top-${gradKey})`,
          sideFill: `url(#${id}-side-${gradKey})`,
          stroke, sw: 1.6, cr: fp.cr,
          shadowId: `${id}-blur`, shadowColor: pal.shadow, shadowOp: pal.shadowOp,
          creaseColor: pal.dark ? '#ffffff' : '#211e1b',
        });
        if (fp.isTall) drawTallAccents(ng, geom, pal);

        if (isImage) {
          decal();
        } else if (n.icon) {
          drawCustomIcon(ng, n.icon, m.cx, m.cyTop, pal, tv, pendingIcons, n, false);
        } else if (!n.shape && (n.kind === 'crowd' || n.kind === 'users' || n.kind === 'user')) {
          drawCrowdBusts(ng, m.cx, m.cyTop - 2, pal);
        } else if (!n.shape && (n.kind === 'laptop' || n.kind === 'client' || n.kind === 'web' || n.kind === 'browser')) {
          drawLaptop25D(ng, m.cx, m.cyTop - 2, pal, tv);
        } else if (!n.shape && (n.kind === 'phone' || n.kind === 'mobile' || n.kind === 'app')) {
          drawPhone25D(ng, m.cx, m.cyTop - 2, pal, tv);
        } else {
          drawTopMonolineIcon(ng, n.kind, m.cx, m.cyTop, pal, tv, pendingIcons, n);
        }
      }

      nLayer.append(ng);
      nodeEls.push(ng);
    }
    svg.append(nLayer);

    // Layer 4: Animated Packets & Floating Edge Labels (above slabs so traffic stays clear!)
    svg.append(pktLayer);
    svg.append(eLabelLayer);

    // Layer 5: Node Telemetry Plates (title, sub, load bar) & Callout Badges (always unoccluded!)
    const lblLayer = el('g', { class: 'vziso-labels' });
    for (const n of sorted) {
      const m = nodeMetrics.get(n.id);
      const { tv } = toneFor(n);
      const lg = el('g', { class: 'vziso-nlabel', 'data-id': n.id });

      // Docked Node Telemetry Pill / Plate
      const pb = m.pillBox;
      lg.append(el('rect', {
        x: f1(pb.x), y: f1(pb.y), width: pb.w, height: pb.h, rx: 7,
        fill: pal.pillBg, stroke: pal.pillStroke, 'stroke-width': 1.25,
      }));

      const lay = m.lay;
      let ty = pb.y + 15.2;
      const titleEl = el('text', {
        x: f1(pb.x + pb.w / 2), y: f1(ty), 'text-anchor': 'middle',
        'font-family': 'var(--vz-sans)', 'font-size': 12, 'font-weight': 700,
        fill: pal.ink,
      });
      lay.title.lines.forEach((ln, k) => titleEl.append(el('tspan', { x: f1(pb.x + pb.w / 2), dy: k ? 13.5 : 0 }, ln)));
      if (lay.title.truncated) titleEl.append(el('title', {}, n.label));
      lg.append(titleEl);
      ty += (lay.title.lines.length - 1) * 13.5;

      if (n.sub) {
        ty += 12.8;
        const subEl = el('text', {
          x: f1(pb.x + pb.w / 2), y: f1(ty), 'text-anchor': 'middle',
          'font-family': 'var(--vz-sans)', 'font-size': 10, 'font-weight': 520,
          fill: pal.inkSoft,
        }, lay.sub.lines[0]);
        if (lay.sub.truncated) subEl.append(el('title', {}, n.sub));
        lg.append(subEl);
      }

      if (n.load !== null) {
        const barY = pb.y + pb.h - 10.5;
        const pctTxt = `${n.load}%`;
        const pctCol = n.load >= 85 ? pal.loadBad : n.load >= 60 ? pal.loadWarn : pal.loadOk;
        const barX = pb.x + 8;
        const barW = Math.max(38, pb.w - 46);
        lg.append(el('rect', {
          x: f1(barX), y: f1(barY), width: f1(barW), height: 5.8, rx: 2.9,
          fill: pal.loadTrack,
        }));
        lg.append(el('rect', {
          x: f1(barX), y: f1(barY), width: f1(Math.max(4, barW * (n.load / 100))), height: 5.8, rx: 2.9,
          fill: pctCol,
        }));
        lg.append(el('text', {
          x: f1(pb.x + pb.w - 7), y: f1(barY + 5.5), 'text-anchor': 'end',
          'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 700,
          fill: pctCol,
        }, pctTxt));
      }

      // Floating Callout Badge hovering cleanly above node
      if (n.badge && m.badgeBox) {
        const bb = m.badgeBox;
        const isAlert = /^[!⚠×]/.test(n.badge) || n.tone === 'bad' || n.tone === 'warn';
        const bFill = isAlert
          ? (pal.dark ? '#451a12' : '#fef3c7')
          : (pal.dark ? tv.side0 : tv.top0);
        const bStroke = isAlert
          ? (pal.dark ? '#fbbf24' : pal.ink)
          : (pal.dark ? (tv.stroke || pal.ink) : pal.ink);
        const bText = isAlert
          ? (pal.dark ? '#fde68a' : '#78350f')
          : tv.glyph;

        // Subtle pointer triangle
        lg.append(el('path', {
          d: `M${f1(m.cx - 4.5)} ${f1(bb.y + bb.h - 1)} L${f1(m.cx)} ${f1(bb.y + bb.h + 5)} L${f1(m.cx + 4.5)} ${f1(bb.y + bb.h - 1)} Z`,
          fill: bFill, stroke: bStroke, 'stroke-width': 1.25, 'stroke-linejoin': 'round',
        }));
        lg.append(el('rect', {
          x: f1(bb.x), y: f1(bb.y), width: bb.w, height: bb.h, rx: 10.5,
          fill: bFill, stroke: bStroke, 'stroke-width': 1.35,
        }));
        // Cover caret seam
        lg.append(el('line', {
          x1: f1(m.cx - 3.6), y1: f1(bb.y + bb.h), x2: f1(m.cx + 3.6), y2: f1(bb.y + bb.h),
          stroke: bFill, 'stroke-width': 2,
        }));
        lg.append(el('text', {
          x: f1(bb.x + bb.w / 2), y: f1(bb.y + 14.5), 'text-anchor': 'middle',
          'font-family': 'var(--vz-mono)', 'font-size': 10.4, 'font-weight': 700,
          fill: bText,
        }, lay.badge.lines[0]));
      }

      lblLayer.append(lg);
      nodeEls.push(lg);
    }
    svg.append(lblLayer);

    // Layer 6: Bottom-Left Active Packet Legend (only packet types present in this step)
    if (legendItems.length) {
      const lx = 12;
      const ly = H - legendH - 12;
      const leg = el('g', { class: 'vziso-legend' });
      leg.append(el('rect', {
        x: lx, y: ly, width: legendW, height: legendH, rx: 8,
        fill: pal.legendBg, stroke: pal.legendBorder, 'stroke-width': 1.15, opacity: 0.95,
      }));
      let curX = lx + 12;
      const cy = ly + legendH / 2;
      for (const item of legendItems) {
        const pc = pal.pkt[item.type] || pal.pkt.request;
        if (item.type === 'write') {
          leg.append(el('rect', { x: f1(curX - 3.8), y: f1(cy - 3.8), width: 7.6, height: 7.6, rx: 1.8, fill: pc }));
        } else if (item.type === 'handshake') {
          leg.append(el('circle', { cx: f1(curX), cy: f1(cy), r: 4, fill: pal.legendBg, stroke: pc, 'stroke-width': 2 }));
        } else {
          leg.append(el('circle', { cx: f1(curX), cy: f1(cy), r: 4.1, fill: pc }));
        }
        leg.append(el('text', {
          x: f1(curX + 9.5), y: f1(cy + 3.8),
          'font-family': 'var(--vz-sans)', 'font-size': 10.8, 'font-weight': 600,
          fill: pal.inkSoft,
        }, item.type));
        curX += item.w;
      }
      svg.append(leg);
    }

    // Layer 7: Bottom-Right Floating Note Card(s)
    if (noteCards.length) {
      const nWrap = el('g', { class: 'vziso-notes' });
      let bottomY = noteDockY;
      for (let i = noteCards.length - 1; i >= 0; i--) {
        const nc = noteCards[i];
        const nx = W - nc.w - 14;
        const ny = bottomY - nc.h;
        // Soft drop shadow
        nWrap.append(el('rect', {
          x: nx + 2, y: ny + 3, width: nc.w, height: nc.h, rx: 8,
          fill: pal.shadow, opacity: pal.shadowOp * 0.9, filter: `url(#${id}-blur)`,
        }));
        // Card surface
        nWrap.append(el('rect', {
          x: nx, y: ny, width: nc.w, height: nc.h, rx: 8,
          fill: pal.noteBg, stroke: pal.noteBorder, 'stroke-width': 1.35,
        }));
        // Header strip
        nWrap.append(el('path', {
          d: `M${nx + 8} ${ny} H${nx + nc.w - 8} Q${nx + nc.w} ${ny} ${nx + nc.w} ${ny + 8} V${ny + 23} H${nx} V${ny + 8} Q${nx} ${ny} ${nx + 8} ${ny} Z`,
          fill: pal.noteHeadBg,
        }));
        nWrap.append(el('line', {
          x1: nx, y1: ny + 23, x2: nx + nc.w, y2: ny + 23,
          stroke: pal.noteBorder, 'stroke-width': 1, opacity: 0.45,
        }));
        nWrap.append(el('circle', { cx: nx + 11, cy: ny + 11.5, r: 3.1, fill: pal.noteAccent }));
        nWrap.append(el('text', {
          x: nx + 19, y: ny + 15,
          'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 750,
          fill: pal.ink, 'letter-spacing': '0.05em',
        }, nc.title.toUpperCase()));

        let rowY = ny + 38;
        nc.rows.forEach(rowLines => {
          nWrap.append(el('circle', { cx: nx + 11, cy: rowY - 3.4, r: 1.9, fill: pal.noteAccent, opacity: 0.85 }));
          rowLines.forEach((ln, k) => {
            nWrap.append(el('text', {
              x: nx + 18, y: rowY + k * 13,
              'font-family': 'var(--vz-sans)', 'font-size': 11.1, 'font-weight': 540,
              fill: pal.ink,
            }, ln));
          });
          rowY += 16.5 + (rowLines.length - 1) * 13;
        });
        bottomY = ny - 8;
      }
      svg.append(nWrap);
    }

    // Raw (frame independent) node positions let the element slide moved nodes between two steps.
    const nodeRaw = new Map(nodes.map(n => [n.id, rawProj(n.x, n.y, elev(n))]));
    return { svg, nodeEls, edgeEls, packetTracks, pendingIcons: [...pendingIcons], meta: { nodeRaw, minX, minY, W, H } };
  }

  // ---------- Interactive Custom Element (<vz-iso>) ----------
  let seq = 0;
  const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';

  class VzIso extends HTMLElement {
    static get observedAttributes() { return ['step']; }

    attributeChangedCallback(name, oldV, newV) {
      if (name === 'step' && this._ready && oldV !== newV) this.goto(newV);
    }

    connectedCallback() {
      if (!this._ready) {
        this._ready = true;
        this._raw = VZ.payload(this).text;
        this._stepIdx = 0;
        this._paused = false;
        this._autoPaused = false;
        this._visible = true;
        this._selectedId = null;
        this._rafId = 0;
        this._lastTs = 0;
        this._elapsed = 0;
        this._tracks = [];
        this._svg = null;
        this._lastBuilt = null;
        this._iconLoadTried = new Set();
        this._warnLogged = new Set();

        this._parsed = parseIsoDSL(this._raw);
        this._isMulti = this._parsed.steps.length > 1 || Boolean(
          this._parsed.steps[0] && (
            this._parsed.steps[0].title ||
            this._parsed.steps[0].badge ||
            this._parsed.steps[0].explain ||
            this._parsed.steps[0].tip ||
            this._parsed.steps[0].changes.length
          )
        );

        const hashIdx = this._readHashStep();
        const attrIdx = this._resolveStep(this.getAttribute('step'));
        this._stepIdx = hashIdx !== null ? hashIdx : (attrIdx !== null ? attrIdx : 0);

        // Reduced motion is read live: toggling the OS setting pauses or resumes the packets without a reload.
        this._mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
        this._reducedMotion = Boolean(this._mq && this._mq.matches);
        if (this._reducedMotion) { this._paused = true; this._autoPaused = true; }

        this._renderAll();
      }
      this._attach();
    }

    disconnectedCallback() {
      this._stopAnim();
      this._detach();
    }

    _attach() {
      if (this._attached) return;
      this._attached = true;
      this._onTheme = () => this._renderAll();
      document.addEventListener('vz:theme', this._onTheme);
      document.addEventListener('vz:iso-registry', this._onTheme);

      if (this._mq) {
        this._onMotion = e => this._applyMotionPref(Boolean(e.matches));
        if (typeof this._mq.addEventListener === 'function') this._mq.addEventListener('change', this._onMotion);
        else if (typeof this._mq.addListener === 'function') this._mq.addListener(this._onMotion);
      }

      if (this.hasAttribute('hash-steps') && typeof addEventListener === 'function') {
        this._onHash = () => {
          const i = this._readHashStep();
          if (i !== null && i !== this._stepIdx) this._goTo(i, { fromHash: true });
        };
        addEventListener('hashchange', this._onHash);
      }

      if (typeof IntersectionObserver === 'function') {
        this._io = new IntersectionObserver(entries => {
          const vis = entries.some(e => e.isIntersecting);
          this._visible = vis;
          if (vis && !this._paused) this._startAnim();
          else if (!vis) this._stopAnim();
        }, { threshold: 0.05 });
        this._io.observe(this);
      }
      if (this._visible && !this._paused) this._startAnim();
    }

    _detach() {
      if (!this._attached) return;
      this._attached = false;
      if (this._onTheme) {
        document.removeEventListener('vz:theme', this._onTheme);
        document.removeEventListener('vz:iso-registry', this._onTheme);
      }
      if (this._mq && this._onMotion) {
        if (typeof this._mq.removeEventListener === 'function') this._mq.removeEventListener('change', this._onMotion);
        else if (typeof this._mq.removeListener === 'function') this._mq.removeListener(this._onMotion);
      }
      if (this._onHash && typeof removeEventListener === 'function') removeEventListener('hashchange', this._onHash);
      if (this._io) { this._io.disconnect(); this._io = null; }
    }

    // ----- Public API: step deep-linking -----
    get step() { return this._stepIdx + 1; }
    set step(v) { this.goto(v); }
    get stepCount() { return this._parsed ? this._parsed.steps.length : 0; }

    // goto(2) | goto("Scale to Cluster"): 1-based step number or step title. Returns the element.
    goto(ref) {
      if (!this._ready) { this.setAttribute('step', String(ref)); return this; }
      const idx = this._resolveStep(ref);
      if (idx !== null) this._goTo(idx);
      return this;
    }

    _resolveStep(ref) {
      if (ref === null || ref === undefined || ref === '' || !this._parsed) return null;
      const steps = this._parsed.steps;
      if (!steps.length) return null;
      const s = String(ref).trim();
      if (/^-?\d+$/.test(s)) return clamp(parseInt(s, 10) - 1, 0, steps.length - 1);
      const low = s.toLowerCase();
      const i = steps.findIndex(st => (st.title || '').toLowerCase() === low);
      return i >= 0 ? i : null;
    }

    _hashKey() {
      if (this.id) return this.id;
      const all = typeof document !== 'undefined' ? [...document.querySelectorAll('vz-iso')] : [];
      return `iso${all.indexOf(this) + 1}`;
    }

    // The step lives in the URL hash only for <vz-iso hash-steps>: #<id>.step=2 (several elements join with &).
    _readHashStep() {
      if (!this.hasAttribute('hash-steps') || typeof location === 'undefined') return null;
      const prefix = `${this._hashKey()}.step=`;
      for (const part of String(location.hash || '').replace(/^#/, '').split('&')) {
        if (part.startsWith(prefix)) return this._resolveStep(part.slice(prefix.length));
      }
      return null;
    }

    _syncHash() {
      if (!this.hasAttribute('hash-steps') || typeof history === 'undefined' || typeof location === 'undefined') return;
      const prefix = `${this._hashKey()}.step=`;
      const parts = String(location.hash || '').replace(/^#/, '').split('&').filter(p => p && !p.startsWith(prefix));
      if (this._stepIdx > 0) parts.push(`${prefix}${this._stepIdx + 1}`);
      try {
        history.replaceState(null, '', parts.length ? `#${parts.join('&')}` : `${location.pathname}${location.search}`);
      } catch {}
    }

    _applyMotionPref(reduced) {
      this._reducedMotion = reduced;
      if (reduced) {
        if (!this._paused) this._autoPaused = true;
        this._paused = true;
        this._stopAnim();
      } else if (this._autoPaused) {
        this._autoPaused = false;
        this._paused = false;
        this._startAnim();
      }
      this._syncPauseButton();
    }

    async _loadMissingIcons(names) {
      const fresh = names.filter(n => !this._iconLoadTried.has(n));
      if (!fresh.length) return;
      fresh.forEach(n => this._iconLoadTried.add(n));
      let changed = false;
      try {
        const refs = fresh.filter(n => n.includes(':'));
        const plain = fresh.filter(n => !n.includes(':'));
        if (refs.length) {
          const got = await Promise.all(refs.map(r => resolveAssetRef(r)));
          if (got.some(Boolean)) changed = true;
        }
        if (plain.length && typeof VZ !== 'undefined' && typeof VZ.lib === 'function') {
          if (!window.VZ_ICONS) await VZ.lib('iconsPack');
          const stillMissing = plain.filter(n => !resolveLucideEntry(n));
          if (stillMissing.length && !window.lucide) await VZ.lib('lucide');
          if (plain.some(n => resolveLucideEntry(n))) changed = true;
        }
      } catch {}
      if (changed && this.isConnected) this._renderAll();
    }

    toSVG() { return this._svg || this.querySelector('svg:not(.ico)'); }

    _stopAnim() {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
      this._lastTs = 0;
    }

    _startAnim() {
      if (this._rafId || this._paused || !this._visible || !this._tracks.length) return;
      const tick = ts => {
        if (this._paused || !this._visible || !this.isConnected) {
          this._rafId = 0;
          this._lastTs = 0;
          return;
        }
        if (this._lastTs) {
          this._elapsed += Math.min(0.08, (ts - this._lastTs) / 1000);
        }
        this._lastTs = ts;
        this._positionPackets(this._elapsed);
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    _initPacketTracks(tracks) {
      this._tracks = [];
      for (const tr of tracks) {
        let len = 0;
        try { len = tr.pathEl.getTotalLength(); } catch { len = 0; }
        if (!len || !Number.isFinite(len)) continue;
        // Add a second evenly spaced packet on longer unidirectional edges
        if (len > 155 && tr.glyphs.length === 1) {
          const clone = tr.glyphs[0].el.cloneNode(true);
          tr.pktGroup.append(clone);
          tr.glyphs.push({ el: clone, offset: (tr.glyphs[0].offset + 0.5) % 1, reverse: false });
        }
        const period = clamp(len / 56, 1.8, 4.0);
        this._tracks.push({ pathEl: tr.pathEl, len, period, glyphs: tr.glyphs });
      }
      this._positionPackets(this._elapsed);
    }

    _positionPackets(elapsed) {
      for (const tr of this._tracks) {
        for (const g of tr.glyphs) {
          const rawT = (elapsed / tr.period + g.offset) % 1;
          const t = g.reverse ? (1 - rawT) : rawT;
          try {
            const pt = tr.pathEl.getPointAtLength(clamp(t, 0.02, 0.98) * tr.len);
            g.el.setAttribute('transform', `translate(${f1(pt.x)}, ${f1(pt.y)})`);
          } catch {}
        }
      }
    }

    _goTo(idx, opts = {}) {
      const max = this._parsed.steps.length - 1;
      const next = clamp(idx, 0, max);
      if (next === this._stepIdx) return;
      const prev = this._lastBuilt;
      const prevStep = this._parsed.steps[this._stepIdx];
      this._stepIdx = next;
      this._selectedId = null;
      this._elapsed = 0;
      this._renderAll({ animate: true, prev, prevStep });
      if (!opts.fromHash) this._syncHash();
      if (typeof CustomEvent === 'function') {
        this.dispatchEvent(new CustomEvent('vz:iso-step', {
          bubbles: true,
          detail: { step: next + 1, total: max + 1, title: this._parsed.steps[next].title || '' },
        }));
      }
    }

    _togglePause() {
      this._paused = !this._paused;
      this._autoPaused = false;
      if (this._paused) this._stopAnim();
      else this._startAnim();
      this._syncPauseButton();
    }

    _replay() {
      this._elapsed = 0;
      this._paused = false;
      this._autoPaused = false;
      this._positionPackets(0);
      this._syncPauseButton();
      this._startAnim();
    }

    _syncPauseButton() {
      const btn = this.querySelector('[data-a="pause"]');
      if (!btn) return;
      btn.setAttribute('aria-pressed', this._paused ? 'true' : 'false');
      btn.setAttribute('aria-label', this._paused ? 'Play packets' : 'Pause packets');
      btn.innerHTML = `${VZ.icon(this._paused ? 'play' : 'pause')}<span>${this._paused ? 'Play' : 'Pause'}</span>`;
    }

    _applyHighlight(stageEl, nodeEls, edgeEls, pktGroups, focusId) {
      if (!focusId) {
        stageEl.classList.remove('has-hover');
        nodeEls.forEach(x => x.classList.remove('is-hi', 'is-sel'));
        edgeEls.forEach(x => x.classList.remove('is-hi'));
        pktGroups.forEach(x => x.classList.remove('is-hi'));
        return;
      }
      const adj = new Set([focusId]);
      edgeEls.forEach(eg => {
        const hit = eg.dataset.from === focusId || eg.dataset.to === focusId;
        eg.classList.toggle('is-hi', hit);
        if (hit) { adj.add(eg.dataset.from); adj.add(eg.dataset.to); }
      });
      pktGroups.forEach(pg => {
        pg.classList.toggle('is-hi', pg.dataset.from === focusId || pg.dataset.to === focusId);
      });
      nodeEls.forEach(x => {
        x.classList.toggle('is-hi', adj.has(x.dataset.id));
        x.classList.toggle('is-sel', x.dataset.id === this._selectedId);
      });
      stageEl.classList.add('has-hover');
    }

    // Fade in what a step added, fade out what it removed, slide what it moved. Skipped under reduced motion.
    _animateTransition(prev, built, a, b) {
      if (!prev || !prev.svg || !prev.meta || !a || !b || this._reducedMotion) return;
      const svg = built.svg;
      if (typeof svg.animate !== 'function') return;
      const d = diffSteps(a, b);
      if (d.empty) return;
      const idsOf = (root, sel, ids) => (ids.length ? [...root.querySelectorAll(sel)].filter(e => ids.includes(e.dataset.id)) : []);
      const parts = (root, ids) => [...idsOf(root, '.vziso-node', ids), ...idsOf(root, '.vziso-nlabel', ids)];
      const fade = (els, from, delay = 0, ms = 420) => {
        els.forEach(e => e.animate([{ opacity: from }, { opacity: 1 }], { duration: ms, delay, easing: 'ease-out', fill: 'backwards' }));
      };
      const edgePairs = list => list.map(e => `${e.from}>${e.to}`);
      const edgeEls = (root, pairs, extraNodes = []) => [...root.querySelectorAll('.vziso-edge, .vziso-pkt-group')].filter(e => {
        const k = `${e.dataset.from}>${e.dataset.to}`;
        return pairs.includes(k) || extraNodes.includes(e.dataset.from) || extraNodes.includes(e.dataset.to);
      });

      fade(parts(svg, d.nodes.added), 0, 140);
      fade(parts(svg, d.nodes.changed.filter(id => !d.nodes.moved.includes(id))), 0.35, 0, 520);
      for (const id of d.nodes.moved) {
        const p = prev.meta.nodeRaw.get(id);
        const q = built.meta.nodeRaw.get(id);
        if (!p || !q) continue;
        const from = `translate(${f1(p[0] - q[0])}px, ${f1(p[1] - q[1])}px)`;
        parts(svg, [id]).forEach(e => e.animate([{ transform: from }, { transform: 'translate(0px, 0px)' }], { duration: 560, easing: EASE_OUT }));
      }
      fade(edgeEls(svg, edgePairs(d.edges.added)), 0, 260);
      fade(edgeEls(svg, edgePairs(d.edges.changed), d.nodes.moved), 0.15, 0, 520);
      fade(idsOf(svg, '.vziso-group', [...d.groups.added]), 0, 80);
      fade(idsOf(svg, '.vziso-group', [...d.groups.changed]), 0.4, 0, 520);

      // Ghost copies of removed things fade out above the new stage.
      const gone = [
        ...parts(prev.svg, d.nodes.removed),
        ...idsOf(prev.svg, '.vziso-group', d.groups.removed),
        ...[...prev.svg.querySelectorAll('.vziso-edge')].filter(e => edgePairs(d.edges.removed).includes(`${e.dataset.from}>${e.dataset.to}`)
          || d.nodes.removed.includes(e.dataset.from) || d.nodes.removed.includes(e.dataset.to)),
      ];
      if (!gone.length) return;
      const layer = el('g', {
        class: 'vziso-ghosts',
        'pointer-events': 'none',
        transform: `translate(${f1(prev.meta.minX - built.meta.minX)} ${f1(prev.meta.minY - built.meta.minY)})`,
      });
      gone.forEach(g => layer.append(g.cloneNode(true)));
      const defs = svg.querySelector('defs');
      if (defs) prev.svg.querySelectorAll('defs > *').forEach(c => defs.append(c.cloneNode(true)));
      svg.append(layer);
      const done = () => layer.remove();
      const anim = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
      anim.onfinish = done;
      setTimeout(done, 900);
    }

    _warnPanel() {
      const list = this._warnings || [];
      if (!list.length) return null;
      const box = document.createElement('details');
      box.className = 'vz-dsl-warn';
      if (list.length <= 12) box.open = true;
      box.innerHTML = `<summary>${list.length} DSL warning${list.length === 1 ? '' : 's'}: the diagram shows what could be parsed</summary>`
        + `<ul>${list.map(w => `<li><span class="vz-dsl-line">line ${w.line}</span>: <code>${VZ.esc(w.text)}</code>: ${VZ.esc(w.reason)}${w.hint ? ` <em>(did you mean ${VZ.esc(w.hint)}?)</em>` : ''}</li>`).join('')}</ul>`;
      for (const w of list) {
        const msg = fmtWarning(w);
        if (!this._warnLogged.has(msg)) { this._warnLogged.add(msg); console.warn(`[vz-iso] ${msg}`); }
      }
      return box;
    }

    _renderAll(opts = {}) {
      this._stopAnim();
      const steps = this._parsed.steps;
      this._warnings = validateIso(this._parsed);
      if (!steps.length || !steps.some(s => s.nodes.length)) {
        VZ.fail(this, 'vz-iso: add at least one node (e.g. node api [service] "Order API" at 1,1)');
        const wp = this._warnPanel();
        if (wp) this.append(wp);
        return;
      }

      const step = steps[clamp(this._stepIdx, 0, steps.length - 1)];
      const pal = getThemePalette(this);
      const id = `vziso${++seq}`;
      const elTitle = this.getAttribute('title') || '';
      const heading = elTitle || (this._isMulti ? step.title : '');

      const card = document.createElement('div');
      card.className = `vziso-card${this._isMulti ? ' is-multi' : ''}`;
      card.tabIndex = 0;

      // 1. Header Bar (Title + Step Pill + Replay + Pause)
      const head = document.createElement('div');
      head.className = 'vziso-head';
      head.innerHTML =
        `<div class="vziso-head-l">${heading ? `<span class="vziso-title">${VZ.esc(heading)}</span>` : ''}`
        + (this._isMulti && steps.length > 1
          ? `<span class="vziso-step-pill">Step ${this._stepIdx + 1} / ${steps.length}</span>`
          : '')
        + '</div>'
        + '<div class="vziso-head-r">'
        + `<button type="button" class="vz-btn sm" data-a="replay" aria-label="Replay packets">${VZ.icon('reset')}<span>Replay</span></button>`
        + `<button type="button" class="vz-btn sm" data-a="pause" aria-pressed="${this._paused ? 'true' : 'false'}" aria-label="${this._paused ? 'Play packets' : 'Pause packets'}">${VZ.icon(this._paused ? 'play' : 'pause')}<span>${this._paused ? 'Play' : 'Pause'}</span></button>`
        + '</div>';
      head.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'replay') this._replay();
        if (a === 'pause') this._togglePause();
      });
      card.append(head);

      // 2. Live KPI Strip (when active step defines kpis)
      if (step.kpis.length) {
        const kpiBar = document.createElement('div');
        kpiBar.className = 'vziso-kpis';
        kpiBar.innerHTML = step.kpis.map(k =>
          `<div class="vziso-kpi${k.tone ? ` is-${VZ.esc(k.tone)}` : ''}">`
          + `<span class="vziso-kpi-l">${VZ.esc(k.label)}</span>`
          + `<strong class="vziso-kpi-v">${VZ.esc(k.value)}</strong>`
          + '</div>'
        ).join('');
        card.append(kpiBar);
      }

      // 3. Main Body (SVG Stage + Optional Responsive Narrative Panel)
      const body = document.createElement('div');
      body.className = 'vziso-body';

      const stage = document.createElement('div');
      stage.className = 'vziso-stage';

      const built = buildStepSVG(step, pal, id, heading || step.title || 'Isometric architecture diagram');
      this._svg = built.svg;
      this._lastBuilt = { svg: built.svg, meta: built.meta };
      stage.append(built.svg);

      const pktGroups = [...built.svg.querySelectorAll('.vziso-pkt-group')];

      // Node hover + click interactive connection highlight
      for (const ng of built.nodeEls) {
        const nid = ng.dataset.id;
        ng.addEventListener('mouseenter', () => {
          if (!this._selectedId) this._applyHighlight(stage, built.nodeEls, built.edgeEls, pktGroups, nid);
        });
        ng.addEventListener('mouseleave', () => {
          if (!this._selectedId) this._applyHighlight(stage, built.nodeEls, built.edgeEls, pktGroups, null);
        });
        ng.addEventListener('click', e => {
          e.stopPropagation();
          this._selectedId = this._selectedId === nid ? null : nid;
          this._applyHighlight(stage, built.nodeEls, built.edgeEls, pktGroups, this._selectedId);
        });
        ng.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            this._selectedId = this._selectedId === nid ? null : nid;
            this._applyHighlight(stage, built.nodeEls, built.edgeEls, pktGroups, this._selectedId);
          }
        });
      }

      stage.addEventListener('click', e => {
        if (e.target.closest('.vz-tools-bar')) return;
        if (this._selectedId) {
          this._selectedId = null;
          this._applyHighlight(stage, built.nodeEls, built.edgeEls, pktGroups, null);
        }
      });
      stage.addEventListener('dblclick', e => {
        if (e.target.closest('.vz-tools-bar')) return;
        VZ.openLightbox(stage, { node: built.svg, exportable: true, filename: 'iso-architecture.svg' });
      });

      if (!this.hasAttribute('no-tools')) {
        VZ.attachExportBar(stage, () => this._svg, { filename: 'iso-architecture.svg', lightbox: true });
      }

      body.append(stage);

      // Compact Step Narrative Panel (Multi-step mode)
      if (this._isMulti) {
        const panel = document.createElement('aside');
        panel.className = 'vziso-panel';

        const badgeCls = step.badge === 'PROBLEM' ? 'is-bad'
          : step.badge === 'TECHNIQUE' ? 'is-warn'
          : step.badge === 'SOLUTION' ? 'is-ok'
          : 'is-accent';

        const changesHtml = step.changes.length
          ? `<ul class="vziso-changes">${step.changes.map(c => {
            const cls = c.op === '+' ? 'is-add' : c.op === '-' ? 'is-del' : 'is-mod';
            return `<li class="${cls}"><b>${VZ.esc(c.op)}</b><span>${VZ.esc(c.text)}</span></li>`;
          }).join('')}</ul>`
          : '';

        panel.innerHTML =
          '<div class="vziso-panel-body">'
          + (step.badge ? `<span class="vziso-badge ${badgeCls}">${VZ.esc(step.badge)}</span>` : '')
          + (step.title ? `<h4 class="vziso-ptitle">${VZ.esc(step.title)}</h4>` : '')
          + (step.explain ? `<p class="vziso-explain">${VZ.esc(step.explain)}</p>` : '')
          + (step.tip ? `<div class="vziso-tip"><strong>Tip</strong><span>${VZ.esc(step.tip)}</span></div>` : '')
          + changesHtml
          + '</div>'
          + (steps.length > 1
            ? '<div class="vziso-nav">'
              + `<button type="button" class="vz-btn sm" data-a="prev"${this._stepIdx === 0 ? ' disabled' : ''}>${VZ.icon('prev')}<span>Back</span></button>`
              + `<button type="button" class="vz-btn sm primary" data-a="next"${this._stepIdx >= steps.length - 1 ? ' disabled' : ''}><span>Next</span>${VZ.icon('next')}</button>`
              + '</div>'
            : '');

        panel.addEventListener('click', e => {
          const a = e.target.closest('[data-a]')?.dataset.a;
          if (a === 'prev') this._goTo(this._stepIdx - 1);
          if (a === 'next') this._goTo(this._stepIdx + 1);
        });
        body.append(panel);
      }

      card.append(body);

      // 4. Bottom Numbered Timeline Stepper (when 2+ steps)
      if (this._isMulti && steps.length > 1) {
        const timeline = document.createElement('div');
        timeline.className = 'vziso-timeline';
        timeline.setAttribute('role', 'tablist');
        timeline.setAttribute('aria-label', 'Walkthrough steps');
        timeline.innerHTML = steps.map((st, idx) => {
          const on = idx === this._stepIdx;
          const done = idx < this._stepIdx;
          const lbl = st.title || `Step ${idx + 1}`;
          return (idx ? '<i class="vziso-tsep" aria-hidden="true"></i>' : '')
            + `<button type="button" role="tab" aria-selected="${on ? 'true' : 'false'}" class="vziso-tstep${on ? ' on' : ''}${done ? ' done' : ''}" data-step="${idx}">`
            + `<b>${idx + 1}</b><em>${VZ.esc(lbl)}</em></button>`;
        }).join('');
        timeline.addEventListener('click', e => {
          const btn = e.target.closest('[data-step]');
          if (btn) this._goTo(parseInt(btn.dataset.step, 10));
        });
        card.append(timeline);
      }

      // Keyboard navigation when focused inside card
      card.addEventListener('keydown', e => {
        if (e.target.closest('input, textarea, select')) return;
        if (this._isMulti && steps.length > 1) {
          if (e.key === 'ArrowRight') { e.preventDefault(); this._goTo(this._stepIdx + 1); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); this._goTo(this._stepIdx - 1); return; }
        }
        if (e.key === 'r' || e.key === 'R') {
          if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); this._replay(); return; }
        }
        if (e.key === ' ' && !e.target.closest('button, [role="button"]')) {
          e.preventDefault();
          this._togglePause();
        }
      });

      const parts = [card];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vziso-cap', textContent: cap }));
      const wp = this._warnPanel();
      if (wp) parts.push(wp);
      this.replaceChildren(...parts);

      // Initialize packet animation now that SVG is attached to DOM
      this._initPacketTracks(built.packetTracks);
      if (!this._paused && this._visible) this._startAnim();

      if (opts.animate) this._animateTransition(opts.prev, built, opts.prevStep, step);

      // Lazily load Lucide packs and shared-registry assets that a node asked for
      if (built.pendingIcons && built.pendingIcons.length) {
        this._loadMissingIcons(built.pendingIcons);
      }
    }
  }

  VZ.parseIsoDSL = parseIsoDSL;
  VZ.isoUtil = { measureText, wrapLabel, diffSteps, validateIso, fmtWarning, suggest, editDistance, knownKinds: () => [...KNOWN_KINDS] };
  VZ.registerIsoIcon = (name, svgInnerOrFn) => {
    if (name) ISO_ICONS.set(String(name).trim().toLowerCase(), svgInnerOrFn);
    if (typeof document !== 'undefined' && typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('vz:iso-registry'));
    }
    return VZ;
  };
  VZ.registerIsoKind = (name, renderFn) => {
    if (name && typeof renderFn === 'function') ISO_KINDS.set(String(name).trim().toLowerCase(), renderFn);
    if (typeof document !== 'undefined' && typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('vz:iso-registry'));
    }
    return VZ;
  };
  ['registerIsoIcon', 'registerIsoKind'].forEach(n => {
    const q = VZ.__pending && VZ.__pending[n];
    if (q) q.splice(0).forEach(a => VZ[n](...a));
  });
  VZ.define('vz-iso', VzIso);
})();
