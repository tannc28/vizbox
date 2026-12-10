/* vz-motion — 60fps living hand-drawn IK animated explainer stage on Retina Canvas.
   Core 2-bone IK rig, Hermite zero-slip foot cycle, walk integration, figure/robot/prop drawing helpers adapted from
   nilbuild/stick-scene by Kamran Ahmed (MIT License, Copyright (c) 2026 Kamran Ahmed), extended with
   VizBox 6-theme live token adaptation, 6 engineering presets, an open choreography DSL and JS extension API.
   Presets: <vz-motion preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" play="view|click|hover|loop|idle|none" height="230"></vz-motion>
   Attributes: preset | play=view|click|hover|loop|idle|none (none = static still) | t="2.5" (still frame at 2.5s)
     | height (stage px) | caption | label (accessible name) | title (corner pill) | no-floor | no-frame.
   Declarative DSL:
     <vz-motion play="view" height="240" caption="Cache hit">
       <script type="text/plain">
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
       </script>
     </vz-motion>
   Header lines: dur: <sec 1.5..30> | width: <world units 260..900> | label: <accessible description>.
   Actors: actor <id> at x[,y] [label="..."] [tone=accent|ok|warn|bad|info|muted|idea] [color="#hex"] [size=0.8..1.4]
     [z=0..2] [face=left] [hat] [bot]. y = elevation above the floor (an elevated actor stands on a plank).
   Props: prop <id> kind=<kind> at x[,y] [label="..."] [tone=...] [color="#hex"] [icon="..."] [src="..."] [w=..] [h=..]
     [z=0..2] [hot|open|lit|busy|count=3|item="x" ... initial state]. y > 0 puts the prop on a pedestal.
     Composable kinds: box | tall | wide | cylinder | screen | panel | platform | image (src=).
     Classic kinds: db | shelf | server | queue | gate | door | lever | desk. Unknown kinds draw a box and warn.
     icon= / src= accept "emoji:🚀", "svg:<path d='...'/>" (24x24 stroke icon), an image URL or data: URI,
     any VZ.assets reference (e.g. "stamp:qr", "lucide:printer") and plain VZ.icon names. Images load with
     crossOrigin="anonymous"; a failed or CORS-blocked image shows a placeholder with a red "!" so PNG/WebM export never taints.
     Asset kinds: a kind with ":" is a VZ.assets reference drawn as the prop itself, standing on the floor (its anchor)
     and sized by the pack item's scale next to the stick figure; size= (box side), w= and h= override:
       prop pot kind=pack:everyday/rice-cooker at -60 label="Rice cooker"     (or kind=everyday:rice-cooker)
       prop prn kind=lucide:printer at 80 size=40
       1.0..3.0 : state pot on "cooking..."      any state the item defines swaps in its state SVG (on, open, ringing,
                                                 moving, ...); a bare word on the prop line sets the initial state
     Unknown asset refs and state names the item does not define are listed in the warning panel (with the item's
     available states) once its pack has loaded; generic overlays (hot, busy, lit, count, filled, off) still apply.
     Browse every object, its states and a ready-to-paste prop line in portal/assets.html.
   Beats: <start>..<end> : <who> <verb> [-> target] [key=value ...] ["text"] [(tone)]   (decimals everywhere)
     target = prop id | actor id | x | x,y. Beats whose time ranges overlap run in parallel, so grouping is just
     giving several beats the same range.
     walk -> target        walk there (x,y or a platform prop climbs to that elevation)
     grab ["item"]         reach and pick up an item card (it grows with its text)
     place [-> target]     put the carried item into that prop (filled state) or hand it to that actor;
                           with no target, the nearest prop
     toss -> target "msg"  throw a paper plane at the target, the text pops up there
     point -> target       point with an arrow at the target
     type | say "..." | think | shrug | celebrate | cheer | wave | sit | stand
     state <prop> key=value ... ["caption"]   (or: <prop> state ...) set prop state inside the range:
                           hot, busy, open, lit, off, count=N, filled, item="x", active=N (db), pull=0..1 (lever),
                           plus any custom key for registered props; add keep to hold it after the range ends
     tween <id> x=.. y=.. scale=.. opacity=.. rot=.. z=.. [ease=soft|io|back|lin]   animate a prop or actor
                           (actors: x, y, scale, opacity, z)
     camera zoom=1.5 x=.. y=.. [ease=...]   pan and zoom the whole world: (x, y) is the world point kept at the
                           floor centre, so y > 0 follows something elevated (holds after the range)
   Depth: z=0 is the front lane; z=1 and z=2 sit further back, drawn first, smaller and faded.
   Mistakes are never silent: bad lines, unknown verbs, ids, kinds, keys or tones are listed in a
   <details class="vz-dsl-warn"> under the stage ("line N: text: reason (did you mean ...?)") and in console.warn;
   everything that did parse still renders.
   Controls: Pause/Play (Space), Replay (Enter or click), timeline scrubber (Left/Right seek 0.5s, Home/End),
   PNG snapshot, WebM export of one full loop (shown only where MediaRecorder + canvas.captureStream exist).
   prefers-reduced-motion (live): no autoplay, no idle motion, a representative still frame; Play still works on request.
   Element methods: el.seek(sec), el.play(), el.pause(), el.replay(), el.duration, el.currentTime.
   In Markdown: ```motion [preset] [play=view|loop|click|hover|idle|none] [height=230] [t=2.5].
   JS API:
     VZ.registerMotion(name, { dur, width, label, draw(g, S, R), camera?(S) })   whole custom scene
     VZ.registerMotionProp(kind, (g, ctx) => { ... return { top } })            new prop kind (checked first)
       ctx = { R: VZ.motionRig, pal, bg, fg, tone, state, T, t, w, h, kind, x, icon, src, attrs, drawIcon(ref, x, y, size) }
       draw with the floor at y=0 and the prop centred on x=0; return { top } (height) for bubbles and overlays.
     VZ.registerMotionAction(name, { pose?, draw?(g, ctx, k), bubble? })        new verb for actors
       pose = a partial pose object (mixed in and out over the beat) or (k, ctx) => pose; draw runs after the figure
       with ctx = { R, pal, T, t, k, arc, text, tone, args, target, actor: { id, x, y, sx, size }, J (joints) }.
     VZ.checkMotionAssets(textOrSpec) -> Promise<warnings>   the async asset checks (missing refs, unknown states)
     VZ.parseMotionDSL(text) -> { dur, width, actors, props, beats, warnings }; VZ.compileMotionDSL(text) -> scene def
       with def.stateAt(sec) -> { props: { id: { x, y, z, scale, opacity, rot, state } }, actors: { id: { x, y, carry, ... } }, camera }.
     VZ.motionRig: drawing kit + poses (POSES.REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE),
       P(), mix(), fig(), bubble(), drawProp(), drawIcon(), toneColors(), EASES, SHAPES. */
(() => {
  // ---------- Constants & Theme-Adaptive Palette (stick-scene geometry) ----------
  const H = 230, GY = 190, FS = 0.88;
  const THIGH = 30, SHIN = 30, UARM = 21, FARM = 21;
  const LIMB = 5, ARM = 4.2, TORSO = 8.5, HEAD_R = 7.8;
  const STRIDE = 26;
  const TAU = Math.PI * 2;

  const lerp = (a, b, k) => a + (b - a) * k;
  const L2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (u, a, b) => clamp((u - a) / Math.max(1e-4, b - a), 0, 1);

  const E = {
    lin: k => k,
    soft: k => 0.5 - Math.cos(Math.PI * k) / 2,
    io: k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    in: k => k * k,
    out: k => 1 - (1 - k) * (1 - k),
    out3: k => 1 - Math.pow(1 - k, 3),
    back: k => {
      const m = k * k * (2 - k);
      return 1 + 2.4 * Math.pow(m - 1, 3) + 1.4 * Math.pow(m - 1, 2);
    },
    sm: k => k * k * (3 - 2 * k),
  };

  const WOB = Array.from({ length: 512 }, (_, i) => Math.sin(i * 0.37) * 0.35 + Math.sin(i * 1.71 + 1) * 0.22);
  const wob = x => {
    const i = Math.floor(x), f = x - i;
    const a = WOB[((i % 512) + 512) % 512], b = WOB[(((i + 1) % 512) + 512) % 512];
    return lerp(a, b, f);
  };
  const hash = n => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Active frame palette (mutated per-draw from host --vz-* theme tokens)
  const C = {
    dark: false,
    ink: '#141414', far: '#9a9a9a', muted: '#737373', soft: '#a3a3a3', faint: '#d4d4d4',
    line: '#ededed', paper: '#ffffff', floor: '#fafafa',
    butter: '#fde68a', butterHi: '#fcd34d', butterSoft: '#fef3c7', umber: '#78350f', amber: '#b45309',
    wood: '#ecdfc8', woodDk: '#dccab0', steel: '#e4e6e9', chip: '#f5f5f5',
    red: '#fbc4c4', redInk: '#c0392b', green: '#c6ebc9', greenInk: '#2f855a', sky: '#eef2f6',
    accent: '#1d4ed8', accentSoft: '#edf2ff', info: '#0f766e', infoBg: '#eff6ff',
    sans: 'system-ui, sans-serif', mono: 'ui-monospace, monospace',
  };

  // Hand-drawn signature fallbacks (used when a --vz-* token is missing or not a parseable colour)
  const BASE_PAL = {
    light: {
      ink: '#141414', far: '#9a9a9a', muted: '#737373', soft: '#a3a3a3', faint: '#d4d4d4', line: '#ededed',
      paper: '#ffffff', floor: '#fafafa', butter: '#fde68a', butterHi: '#fcd34d', butterSoft: '#fef3c7',
      umber: '#78350f', amber: '#b45309', wood: '#ecdfc8', woodDk: '#dccab0', steel: '#e4e6e9', chip: '#f5f5f5',
      red: '#fbc4c4', redInk: '#c0392b', green: '#c6ebc9', greenInk: '#2f855a', sky: '#eef2f6',
      accent: '#1d4ed8', accentSoft: '#edf2ff', info: '#0f766e', infoBg: '#eff6ff',
    },
    dark: {
      ink: '#eceef2', far: '#6e7687', muted: '#9098a8', soft: '#5a6272', faint: '#343b48', line: '#262b36',
      paper: '#111318', floor: '#171a22', butter: '#785616', butterHi: '#d99b26', butterSoft: '#3a2d12',
      umber: '#fde68a', amber: '#fbbf24', wood: '#3b3329', woodDk: '#2d261e', steel: '#232834', chip: '#1d222c',
      red: '#4c1d24', redInk: '#f87171', green: '#143824', greenInk: '#4ade80', sky: '#1b2434',
      accent: '#60a5fa', accentSoft: '#1c2a44', info: '#2dd4bf', infoBg: '#152b30',
    },
  };

  // Minimal colour parser for #rgb[a], #rrggbb[aa], rgb() and rgba(); anything else returns null (caller falls back)
  function parseColor(str) {
    const v = String(str || '').trim().toLowerCase();
    let m = /^#([0-9a-f]{3,8})$/.exec(v);
    if (m) {
      let h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    m = /^rgba?\(([^)]+)\)$/.exec(v);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean);
      const n = parts.map(parseFloat);
      if (n.length < 3 || n.slice(0, 3).some(Number.isNaN)) return null;
      let a = n.length > 3 ? n[3] : 1;
      if (n.length > 3 && /%$/.test(parts[3])) a /= 100;
      return [n[0], n[1], n[2], Number.isNaN(a) ? 1 : a];
    }
    return null;
  }
  const hex2 = n => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
  // Mix colour a over b (k = weight of a, a's own alpha is flattened over b). Returns fb when either side is unparseable.
  function mixColor(a, b, k, fb) {
    const ca = parseColor(a), cb = parseColor(b);
    if (!ca || !cb) return fb;
    const w = clamp(k, 0, 1) * ca[3];
    return `#${hex2(ca[0] * w + cb[0] * (1 - w))}${hex2(ca[1] * w + cb[1] * (1 - w))}${hex2(ca[2] * w + cb[2] * (1 - w))}`;
  }
  const luma = c => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;

  // Palette derived from the host's --vz-* tokens on this element (so a scoped data-theme or a brand theme wins).
  // Ink, paper, accent and the ok/warn/bad semantics come from tokens; tinted fills are mixed from them.
  // Butter, wood and umber stay as the hand-drawn signature, switched by the element's own light/dark paper.
  function readPalette(el) {
    const tk = (n, fb) => (typeof VZ.token === 'function' ? VZ.token(n, el) : '') || fb;
    const bgTok = tk('--vz-bg', '');
    const bgC = parseColor(bgTok);
    const dark = bgC && bgC[3] > 0.5 ? luma(bgC) < 128 : (typeof VZ.isDark === 'function' ? VZ.isDark() : false);
    const b = dark ? BASE_PAL.dark : BASE_PAL.light;
    const ink = tk('--vz-ink', b.ink), paper = bgTok || b.paper;
    const redInk = tk('--vz-bad', b.redInk), greenInk = tk('--vz-ok', b.greenInk), accent = tk('--vz-accent', b.accent);
    return Object.assign({}, b, {
      dark,
      ink, paper, redInk, greenInk, accent,
      far: mixColor(ink, paper, 0.45, b.far),
      muted: tk('--vz-muted', b.muted),
      soft: mixColor(ink, paper, 0.36, b.soft),
      faint: tk('--vz-line-strong', b.faint),
      line: tk('--vz-line', b.line),
      floor: tk('--vz-surface', b.floor),
      amber: tk('--vz-warn', b.amber),
      butterSoft: mixColor(tk('--vz-warn-bg', ''), b.butterSoft, 0.5, b.butterSoft),
      steel: mixColor(ink, paper, 0.1, b.steel),
      chip: mixColor(ink, paper, 0.045, b.chip),
      red: mixColor(redInk, paper, 0.27, b.red),
      green: mixColor(greenInk, paper, 0.25, b.green),
      sky: mixColor(accent, paper, 0.07, b.sky),
      accentSoft: tk('--vz-accent-soft', b.accentSoft),
      info: tk('--vz-accent2', b.info),
      infoBg: tk('--vz-info-bg', b.infoBg),
      sans: tk('--vz-sans', 'system-ui, sans-serif'),
      mono: tk('--vz-mono', 'ui-monospace, monospace'),
    });
  }

  function toneColors(pal, tone) {
    if (tone === 'ok' || tone === 'green') return [pal.green, pal.greenInk];
    if (tone === 'warn' || tone === 'butter') return [pal.butterSoft, pal.amber];
    if (tone === 'bad' || tone === 'danger' || tone === 'red') return [pal.red, pal.redInk];
    if (tone === 'info') return [pal.infoBg, pal.info];
    if (tone === 'muted') return [pal.chip, pal.muted];
    if (tone === 'idea') return [pal.butter, pal.umber];
    return [pal.accentSoft, pal.accent];
  }
  const TONES = ['accent', 'ok', 'warn', 'bad', 'info', 'muted', 'idea', 'danger', 'green', 'red', 'butter'];

  const FONT = s => `600 ${s}px ${C.sans}`;
  const MONO = s => `600 ${s}px ${C.mono}`;

  // ---------- Authentic stick-scene Pose, IK & Zero-Slip Hermite Gait Rig ----------
  const PK = ['head', 'chest', 'hip', 'fF', 'fB', 'kF', 'kB', 'hF', 'hB'];
  const BASE = {
    head: [0, -116], chest: [0, -90], hip: [0, -59],
    fF: [4, -2.5], fB: [-5, -2.5], kF: [24, -32], kB: [12, -32],
    hF: [5, -50], hB: [-3, -50], ef: 1, eb: 1,
  };
  function P(o, b) {
    return Object.assign({}, b || BASE, o || {});
  }

  function armArc(a, b, ca, cb, k) {
    const straight = L2(a, b, k);
    const va = [a[0] - ca[0], a[1] - ca[1]], vb = [b[0] - cb[0], b[1] - cb[1]];
    const ra = Math.hypot(va[0], va[1]), rb = Math.hypot(vb[0], vb[1]);
    if (ra < 4 || rb < 4) return straight;
    const aa = Math.atan2(va[1], va[0]);
    let d = Math.atan2(vb[1], vb[0]) - aa;
    const raw = Math.abs(d);
    const side = raw > 3.9 ? clamp((raw - 3.9) / 0.3, 0, 1) : clamp((3.9 - raw) / 0.3, 0, 1);
    if (raw > 3.9) d -= Math.sign(d) * TAU;
    const w = clamp((Math.abs(d) - 0.25) / 0.45, 0, 1) * side;
    if (w <= 0) return straight;
    const c = L2(ca, cb, k);
    const ang = aa + d * k, r = lerp(ra, rb, k);
    return L2(straight, [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r], w);
  }

  function mix(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const r = {};
    for (const key of PK) r[key] = L2(a[key], b[key], k);
    r.hF = armArc(a.hF, b.hF, a.chest, b.chest, k);
    r.hB = armArc(a.hB, b.hB, a.chest, b.chest, k);
    r.ef = lerp(a.ef ?? 1, b.ef ?? 1, k);
    r.eb = lerp(a.eb ?? 1, b.eb ?? 1, k);
    r.hang = lerp(a.hang ?? 1, b.hang ?? 1, k);
    return r;
  }

  function seq(t, keys, ease) {
    const ez = ease || E.soft;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b[0]) return mix(a[1], b[1], (b[2] || ez)((t - a[0]) / (b[0] - a[0])));
    }
    return keys[keys.length - 1][1];
  }

  function nseq(t, keys, ease) {
    const ez = ease || E.soft;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b[0]) {
        const k = (b[2] || ez)((t - a[0]) / (b[0] - a[0]));
        return Array.isArray(a[1]) ? L2(a[1], b[1], k) : lerp(a[1], b[1], k);
      }
    }
    return keys[keys.length - 1][1];
  }

  function shift(p, dx, dy, keys) {
    const r = Object.assign({}, p);
    for (const k of keys || PK) r[k] = [p[k][0] + dx, p[k][1] + dy];
    return r;
  }

  function breathe(p, t, amt) {
    const a = Math.sin(t * 2.1) * (amt ?? 0.9);
    const r = Object.assign({}, p);
    r.head = [p.head[0], p.head[1] - a];
    r.chest = [p.chest[0], p.chest[1] - a * 0.8];
    r.hF = [p.hF[0], p.hF[1] - a * 0.5];
    r.hB = [p.hB[0], p.hB[1] - a * 0.5];
    return r;
  }

  // Hermite zero-slip foot trajectory: stance foot slides backward at exact body speed; swing lifts smoothly
  function footCycle(ph, lift, stride) {
    const f = ((ph % 1) + 1) % 1;
    const S = STRIDE * (stride || 1);
    if (f < 0.5) return [lerp(S / 2, -S / 2, f / 0.5), 0];
    const k = (f - 0.5) / 0.5;
    const k2 = k * k, k3 = k2 * k;
    const x = (2 * k3 - 3 * k2 + 1) * (-S / 2) + (-2 * k3 + 3 * k2) * (S / 2) - S * (2 * k3 - 3 * k2 + k);
    const up = Math.sin(Math.PI * k);
    return [x, -up * up * lift * 1.25];
  }

  function legs(p, ph, amp, o) {
    const opt = o || {};
    const lift = opt.lift ?? 8;
    if (amp <= 0) return p;
    const r = Object.assign({}, p);
    const a = footCycle(ph, lift, opt.stride), b = footCycle(ph + 0.5, lift, opt.stride);
    const hx = p.hip[0];
    const fF = [hx + 3 + a[0], -2.5 + a[1]];
    const fB = [hx - 2 + b[0], -2.5 + b[1]];
    r.fF = L2(p.fF, fF, amp);
    r.fB = L2(p.fB, fB, amp);
    r.kF = [hx + 24, -32];
    r.kB = [hx + 22, -32];
    const bob = (1 - Math.abs(Math.cos(ph * TAU))) * 1.8 * amp;
    r.hip = [p.hip[0], p.hip[1] - bob + 1.2 * amp];
    r.chest = [p.chest[0], p.chest[1] - bob + 1 * amp];
    r.head = [p.head[0], p.head[1] - bob + 1 * amp];
    if (opt.arms) {
      const sw = Math.sin(ph * TAU) * 11 * amp;
      r.hF = [p.chest[0] - sw + 3, p.hF[1]];
      r.hB = [p.chest[0] + sw + 1, p.hB[1]];
    }
    return r;
  }

  // Velocity-integrated walk segment: longer strides when moving briskly, zero foot-sliding
  function walkSeg(u, a, b, x0, x1, s, ease) {
    const ez = ease || E.soft;
    const k = ez(seg(u, a, b));
    const x = lerp(x0, x1, k);
    const d = Math.abs(x - x0), D = Math.abs(x1 - x0);
    const Cstep = STRIDE * 2 * (s || FS), h = 0.004;
    const strideAt = t => clamp((D * (ez(seg(t + h, a, b)) - ez(seg(t - h, a, b))) / (2 * h)) / 110, 1, 2.2);
    const t1 = clamp(u, a, b);
    let ph = 0;
    if (D > 0 && t1 > a) {
      const n = 24;
      let kp = 0;
      for (let i = 1; i <= n; i++) {
        const kk = ez(seg(a + (t1 - a) * (i / n), a, b));
        ph += (D * (kk - kp)) / (Cstep * strideAt(a + (t1 - a) * ((i - 0.5) / n)));
        kp = kk;
      }
    }
    const stride = strideAt(t1);
    const amp = Math.min(E.sm(seg(d, 0, 9)), E.sm(seg(D - d, 0, 9)));
    return { x, ph, amp, k, stride, dir: Math.sign(x1 - x0) || 1 };
  }

  // Convenience wrapper matching walk direction + facing (prevents accidental moonwalk)
  function applyWalk(pose, ws, sx = 1, arms = true) {
    if (!ws || ws.amp <= 0.005) return pose;
    const ph = ws.dir * sx < 0 ? -ws.ph : ws.ph;
    return legs(pose, ph, ws.amp, { arms, stride: ws.stride });
  }

  // Hint-based 2-bone IK with soft exponential limit near full extension (zero knee snap, anatomical bend)
  function ik(a, b, l1, l2, hint) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    let d = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx);
    const L = l1 + l2, soft = L * 0.96;
    if (d > soft) d = soft + (L - soft) * (1 - Math.exp(-(d - soft) / (L - soft)));
    d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(L - 0.001, d));
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const ang = Math.acos(c);
    const j1 = [a[0] + l1 * Math.cos(base + ang), a[1] + l1 * Math.sin(base + ang)];
    const j2 = [a[0] + l1 * Math.cos(base - ang), a[1] + l1 * Math.sin(base - ang)];
    const side = dx * (hint[1] - a[1]) - dy * (hint[0] - a[0]);
    const s1 = dx * (j1[1] - a[1]) - dy * (j1[0] - a[0]);
    return side === 0 || Math.sign(s1) === Math.sign(side) ? j1 : j2;
  }

  function reach(a, b, max) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy);
    return d <= max ? b : [a[0] + (dx / d) * max, a[1] + (dy / d) * max];
  }

  function elbowHint(sh, hand, flip) {
    const f = flip ?? 1;
    const dx = hand[0] - sh[0], dy = hand[1] - sh[1];
    return [(sh[0] + hand[0]) / 2 - dy * 0.6 * f, (sh[1] + hand[1]) / 2 + dx * 0.6 * f];
  }

  function clearHead(sh, hand, hc) {
    const vx = hand[0] - sh[0], vy = hand[1] - sh[1];
    const L = Math.hypot(vx, vy);
    const wx = hc[0] - sh[0], wy = hc[1] - sh[1];
    const Lw = Math.hypot(wx, wy);
    const need = HEAD_R + 3;
    if (L < 1 || Lw <= need) return hand;
    const along = (vx * wx + vy * wy) / L;
    const past = clamp((L - along - 2) / 8, 0, 1);
    if (along <= 0 || past <= 0) return hand;
    const th = Math.atan2(wy, wx), half = Math.asin(need / Lw);
    let d = Math.atan2(vy, vx) - th;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    if (d >= half || d <= -half) return hand;
    const a = th + lerp(d, half, past * E.sm(clamp((d + half) / half, 0, 1)));
    return [sh[0] + Math.cos(a) * L, sh[1] + Math.sin(a) * L];
  }

  function relax(sh, t, amount) {
    const dx = t[0] - sh[0], dy = t[1] - sh[1];
    const d = Math.hypot(dx, dy);
    const want = (UARM + FARM) * 0.96;
    if (dy <= 0 || d < 1 || d >= want) return t;
    const w = E.sm(clamp((dy / d - 0.8) / 0.18, 0, 1)) * clamp(amount ?? 1, 0, 1);
    if (w <= 0) return t;
    const nd = lerp(d, want, w);
    return [sh[0] + (dx / d) * nd, sh[1] + (dy / d) * nd];
  }

  function elbow(sh, hand, l1, l2, flip) {
    const f = flip ?? 1;
    const j = ik(sh, hand, l1, l2, elbowHint(sh, hand, 1));
    const m = Math.min(1, Math.abs(f));
    if (m >= 1) return j;
    const dx = hand[0] - sh[0], dy = hand[1] - sh[1];
    const d = Math.hypot(dx, dy) || 1;
    return L2([sh[0] + (dx / d) * l1, sh[1] + (dy / d) * l1], j, E.sm(m));
  }

  // ---------- Pen & Primitive Helpers ----------
  function strokePath(g, pts, w, col) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
  }

  function inkFill(g, fill, lw, col) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.lineWidth = lw ?? 1.5;
    g.strokeStyle = col || C.ink;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
  }

  function rr(g, x, y, w, h, r = 5) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function ln(g, x0, y0, x1, y1, lw, col) {
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }

  function circle(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, Math.max(0.01, r), 0, TAU);
  }

  function wline(g, pts, lw, col, amp, seed) {
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    let first = true;
    const a = amp ?? 0.5, sd = seed || 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const n = Math.max(1, Math.ceil(L / 5));
      const nx = -(p1[1] - p0[1]) / (L || 1), ny = (p1[0] - p0[0]) / (L || 1);
      for (let j = 0; j <= n; j++) {
        if (j === 0 && !first) continue;
        const k = j / n;
        const w = wob(sd + (i * 7 + j) * 0.9) * a * Math.sin(Math.PI * k);
        const px = lerp(p0[0], p1[0], k) + nx * w, py = lerp(p0[1], p1[1], k) + ny * w;
        if (first) { g.moveTo(px, py); first = false; } else g.lineTo(px, py);
      }
    }
    g.stroke();
  }

  function text(g, s, x, y, size, col, align, base) {
    g.font = FONT(size);
    g.fillStyle = col || C.ink;
    g.textAlign = align || 'center';
    g.textBaseline = base || 'alphabetic';
    g.fillText(s, x, y);
  }

  function tw(g, s, size) {
    g.font = FONT(size || 9.5);
    return g.measureText(s).width;
  }

  // ---------- Real-metric text fitting (NFC-normalised, grapheme-safe for Vietnamese and emoji) ----------
  let SEGMENTER;
  const graphemes = s => {
    if (SEGMENTER === undefined) SEGMENTER = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    return SEGMENTER ? Array.from(SEGMENTER.segment(s), x => x.segment) : Array.from(s);
  };
  const nfc = s => (typeof s === 'string' ? s : String(s ?? '')).normalize('NFC');

  // Uses the font already set on g. Returns s when it fits, otherwise trims graphemes and appends an ellipsis.
  function fitText(g, s, maxW, force) {
    const str = nfc(s);
    if (!force && g.measureText(str).width <= maxW) return str;
    const parts = graphemes(str.replace(/\s+$/, ''));
    while (parts.length && g.measureText(parts.join('') + '\u2026').width > maxW) parts.pop();
    return parts.join('').replace(/\s+$/, '') + '\u2026';
  }

  // Greedy word wrap with the font already set on g; long words break by grapheme; overflow ellipsises the last line.
  function wrapText(g, s, maxW, maxLines = 3) {
    const fits = x => g.measureText(x).width <= maxW;
    const out = [];
    for (const para of nfc(s).split('\n')) {
      let cur = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const cand = cur ? `${cur} ${word}` : word;
        if (fits(cand)) { cur = cand; continue; }
        if (cur) out.push(cur);
        cur = '';
        if (fits(word)) { cur = word; continue; }
        let piece = '';
        for (const ch of graphemes(word)) {
          if (piece && !fits(piece + ch)) { out.push(piece); piece = ch; } else piece += ch;
        }
        cur = piece;
      }
      out.push(cur);
    }
    const lines = out.length ? out : [''];
    if (lines.length <= maxLines) return lines;
    const keep = lines.slice(0, maxLines);
    keep[maxLines - 1] = fitText(g, keep[maxLines - 1], maxW, true);
    return keep;
  }

  function partial(pts, k) {
    if (k >= 1) return pts;
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      lens.push(l);
      total += l;
    }
    let want = total * Math.max(0, k);
    const out = [pts[0]];
    for (let i = 0; i < lens.length; i++) {
      if (want >= lens[i]) { out.push(pts[i + 1]); want -= lens[i]; continue; }
      out.push(L2(pts[i], pts[i + 1], lens[i] ? want / lens[i] : 0));
      break;
    }
    return out;
  }

  function arcPt(a, b, h, k) {
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(Math.PI * k) * h];
  }

  function sparks(g, x, y, k, r = 14, n = 5, col) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha *= 1 - k;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55;
      const r0 = r * (0.6 + k * 0.6), r1 = r * (0.95 + k * 0.9);
      ln(g, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 1.5, col || C.ink);
    }
    g.restore();
  }

  function arrowHead(g, tip, angle, len, lw, col) {
    const L = len ?? 7, HA = 0.58, NOSE = 0.15, EASE = 0.16;
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    const end = side => [tip[0] - L * Math.cos(angle + HA * side), tip[1] - L * Math.sin(angle + HA * side)];
    const ease = e => [e[0] + (tip[0] - e[0]) * EASE, e[1] + (tip[1] - e[1]) * EASE];
    const nose = e => {
      const side = Math.sign((e[0] - tip[0]) * nx + (e[1] - tip[1]) * ny);
      return [tip[0] + nx * side * L * NOSE, tip[1] + ny * side * L * NOSE];
    };
    const a = end(-1), b = end(1), ca = ease(a), cb = ease(b), na = nose(a), nb = nose(b);
    g.save();
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.8;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.bezierCurveTo(ca[0], ca[1], na[0], na[1], tip[0], tip[1]);
    g.bezierCurveTo(nb[0], nb[1], cb[0], cb[1], b[0], b[1]);
    g.stroke();
    g.restore();
  }

  function arrow(g, pts, o = {}) {
    const k = o.k ?? 1;
    if (k <= 0) return;
    const path = partial(pts, k);
    const lw = o.lw ?? 1.8;
    strokePath(g, path, lw, o.col || C.ink);
    const p1 = path[path.length - 1], p0 = path[path.length - 2] || pts[0];
    arrowHead(g, p1, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), o.head ?? 4 + lw * 1.6, lw, o.col);
  }

  function arcArrow(g, cx, cy, r, a0, a1, o = {}) {
    const lw = o.lw ?? 1.8, n = 18, pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    strokePath(g, pts, lw, o.col || C.ink);
    const dir = Math.sign(a1 - a0) || 1;
    arrowHead(g, pts[n], a1 + dir * Math.PI / 2 - dir * 0.18, o.head ?? 4 + lw * 1.6, lw, o.col);
  }

  function toLocal(pt, x, y, s, sx) {
    const ss = s ?? FS, xx = sx ?? 1;
    return [(pt[0] - x) / (ss * xx), (pt[1] - y) / ss];
  }
  const lp = (pt, x, y, sx) => toLocal(pt, x, y, FS, sx);
  const sxv = v => (v < 0 ? -1 : 1);

  // ---------- Authentic stick-scene Figure, Hat & Robot Head ----------
  function isDarkHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return false;
    const n = parseInt(m[1], 16);
    return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 110;
  }

  function hatShape(g) {
    g.beginPath();
    g.moveTo(-6.5, 0);
    g.quadraticCurveTo(-6.6, -6.5, -4.6, -7.4);
    g.quadraticCurveTo(0, -8.6, 4.6, -7.4);
    g.quadraticCurveTo(6.6, -6.5, 6.5, 0);
    g.closePath();
    inkFill(g, C.paper, 1.4);
    g.beginPath();
    g.moveTo(-11, 2.4);
    g.quadraticCurveTo(-6, -1.2, 0, -0.8);
    g.quadraticCurveTo(7, -1.2, 13, 2.2);
    g.quadraticCurveTo(7, 1.6, 0, 1.8);
    g.quadraticCurveTo(-6, 1.6, -11, 2.4);
    g.closePath();
    inkFill(g, C.paper, 1.4);
    g.strokeStyle = C.ink; g.lineWidth = 2.2; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(-6.3, -2.4); g.lineTo(6.3, -2.4); g.stroke();
    g.lineCap = 'round';
  }

  function botHead(g, hc, hd, o, ink) {
    const col = o.col || ink, dark = o.dark || C.ink;
    const inkHead = isDarkHex(col);
    const tilt = (Math.atan2(hd[1], hd[0]) + Math.PI / 2) * 0.6;
    const glow = o.glow || 0;
    g.save();
    g.translate(hc[0], hc[1]);
    g.rotate(tilt);
    ln(g, 0, -10, 0, -16, 1.6, dark);
    if (glow > 0) {
      g.save();
      g.globalAlpha *= glow * 0.45;
      circle(g, 0, -17.5, 6.5);
      g.fillStyle = C.butterHi;
      g.fill();
      g.restore();
    }
    circle(g, 0, -17.5, 2.7);
    inkFill(g, glow > 0.3 ? C.butterHi : col, 1.2, dark);
    rr(g, -12.6, -4, 3.4, 8, 1.4); inkFill(g, dark, 1, dark);
    rr(g, 9.2, -4, 3.4, 8, 1.4); inkFill(g, dark, 1, dark);
    rr(g, -10, -10.5, 20, 19, 5.5); inkFill(g, col, 1.5, dark);
    rr(g, -6, -5.5, 14.5, 9.5, 3.2); inkFill(g, o.screen || (inkHead ? C.paper : '#262626'), 1.1, dark);
    const eye = o.eye || (inkHead ? C.ink : '#c9f4ff');
    g.strokeStyle = eye; g.fillStyle = eye; g.lineCap = 'round';
    for (const ex of [-1.6, 4.4]) {
      if (o.blink) ln(g, ex - 1.4, -0.7, ex + 1.4, -0.7, 1.2, eye);
      else if (o.happy) { g.beginPath(); g.arc(ex, 0.3, 1.7, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 1.3; g.stroke(); }
      else { rr(g, ex - 1.2, -2.4, 2.4, 3.6, 1.2); g.fill(); }
    }
    g.restore();
  }

  function botChest(g, hip, chest, o, ink) {
    const dark = o.dark || C.ink;
    const m = [lerp(hip[0], chest[0], 0.6), lerp(hip[1], chest[1], 0.6)];
    g.save();
    g.translate(m[0], m[1]);
    g.rotate(Math.atan2(chest[1] - hip[1], chest[0] - hip[0]) + Math.PI / 2);
    rr(g, -3.4, -4.6, 6.8, 9.2, 1.8);
    inkFill(g, C.paper, 1, dark);
    circle(g, 0, -0.6, 1.5);
    g.fillStyle = (o.glow || 0) > 0.3 ? C.butterHi : o.col || ink;
    g.fill();
    g.restore();
  }

  function wave(p, k, t) {
    if (!k) return p;
    const r = Object.assign({}, p);
    const hx = p.chest[0] + 13 + Math.sin(t * 12) * 6;
    r.hF = armArc(p.hF, [hx, p.chest[1] - 40], p.chest, p.chest, k);
    r.ef = lerp(p.ef ?? 1, 1, k);
    r.head = L2(p.head, [p.chest[0] + 4, p.chest[1] - 26], k * 0.7);
    return r;
  }

  function fig(g, pose, x, y, o) {
    const opt = o || {};
    const s = opt.s ?? FS, sx = opt.sx ?? 1;
    const p = wave(pose, opt.wave || 0, opt.wt || 0);
    const W = q => [x + q[0] * s * sx, y + q[1] * s];

    if (opt.shadow !== false) {
      const fy = opt.floor ?? y;
      const mx = (p.fF[0] + p.fB[0]) / 2, low = Math.min(-p.fF[1], -p.fB[1]);
      const k = clamp(1 - (low - 2.5) / 40, 0.2, 1);
      g.fillStyle = C.dark ? `rgba(0,0,0,${(0.32 * k * (opt.alpha ?? 1)).toFixed(3)})` : `rgba(0,0,0,${(0.11 * k * (opt.alpha ?? 1)).toFixed(3)})`;
      g.beginPath();
      g.ellipse(x + mx * s * sx, fy + 1.2, (12 + Math.abs(p.fF[0] - p.fB[0]) * 0.45) * s * k, 2.4 * s, 0, 0, TAU);
      g.fill();
    }

    g.save();
    g.translate(x, y);
    g.scale(s * sx, s);
    if (opt.alpha != null && opt.alpha < 1) g.globalAlpha *= opt.alpha;
    const ink = opt.ink || C.ink, far = opt.far || C.far;
    const vx = p.chest[0] - p.hip[0], vy = p.chest[1] - p.hip[1];
    const sl = Math.hypot(vx, vy) || 1;
    const u = [vx / sl, vy / sl];
    const sh = [p.chest[0] - u[0], p.chest[1] - u[1]];
    const kF = ik(p.hip, p.fF, THIGH, SHIN, p.kF);
    const kB = ik(p.hip, p.fB, THIGH, SHIN, p.kB);
    const hd = [p.head[0] - p.chest[0], p.head[1] - p.chest[1]];
    const hl = Math.hypot(hd[0], hd[1]) || 1;
    const hc = [p.chest[0] + (hd[0] / hl) * 20.5, p.chest[1] + (hd[1] / hl) * 20.5];
    const handF = clearHead(sh, reach(sh, p.hF, UARM + FARM), hc);
    const handB = reach(sh, relax(sh, p.hB, p.hang), UARM + FARM);
    const eF = elbow(sh, handF, UARM, FARM, p.ef);
    const eB = elbow(sh, handB, UARM, FARM, p.eb);
    const J = { sh, handF, handB, eF, eB, kF, kB, hc, hip: p.hip, chest: p.chest, fF: p.fF, fB: p.fB, hd: [hd[0] / hl, hd[1] / hl], s, sx, x, y, W };

    if (opt.behind) opt.behind(g, J);
    strokePath(g, [sh, eB, handB], ARM, far);
    if (opt.mid) opt.mid(g, J);
    strokePath(g, [p.hip, kB, p.fB], LIMB, far);
    strokePath(g, [[p.hip[0] + u[0], p.hip[1] + u[1]], [p.chest[0] + u[0] * 0.5, p.chest[1] + u[1] * 0.5]], TORSO, ink);
    if (opt.bot) botChest(g, p.hip, p.chest, opt.bot, ink);
    strokePath(g, [p.hip, kF, p.fF], LIMB, ink);
    if (opt.bot) {
      botHead(g, hc, hd, opt.bot, ink);
    } else {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(hc[0], hc[1], HEAD_R, 0, TAU);
      g.fill();
    }
    if (opt.hat && !opt.hatInHand) {
      const ang = Math.atan2(hd[1], hd[0]) + Math.PI / 2;
      const L = HEAD_R - 2.6 + (opt.hatLift || 0);
      g.save();
      g.translate(hc[0] + (hd[0] / hl) * L, hc[1] + (hd[1] / hl) * L);
      g.rotate(ang * 0.85 + (opt.hatRot || 0));
      hatShape(g);
      g.restore();
    }
    if (opt.held) opt.held(g, J);
    strokePath(g, [sh, eF, handF], ARM, ink);
    if (opt.front) opt.front(g, J);
    g.restore();

    J.w = { handF: W(handF), handB: W(handB), head: W(hc), sh: W(sh), hip: W(p.hip), chest: W(p.chest), fF: W(p.fF), fB: W(p.fB), eF: W(eF), eB: W(eB) };
    J.ink = ink;
    J.mouth = W([hc[0] - (hd[1] / hl) * 6 - (hd[0] / hl) * 3, hc[1] + (hd[0] / hl) * 6 - (hd[1] / hl) * 3]);

    // Optional clean label on row 2 below floor (never overlaps stationary prop labels on row 1)
    if (opt.label) {
      g.save();
      g.font = `700 10px ${C.sans}`;
      const lt = fitText(g, opt.label, opt.labelMax || 120);
      const lw = g.measureText(lt).width;
      rr(g, x - lw / 2 - 5, 20, lw + 10, 14, 4);
      g.fillStyle = C.floor;
      g.fill();
      g.fillStyle = opt.labelColor || (opt.bot ? opt.bot.col : C.accent);
      g.textAlign = 'center';
      g.fillText(lt, x, 30.5);
      g.restore();
    }
    return J;
  }

  function frontArm(g, J) {
    strokePath(g, [J.w.sh, J.w.eF, J.w.handF], ARM * J.s, J.ink || C.ink);
  }

  function inWorld(g, J, fn) {
    g.save();
    g.scale(1 / (J.s * J.sx), 1 / J.s);
    g.translate(-J.x, -J.y);
    fn();
    g.restore();
  }
  function held(g, J, fn) { inWorld(g, J, () => fn(J.W(J.handF), J.W(J.handB))); }

  // ---------- stick-scene Kit Helpers (bubble, pill, tickBadge, plane, win, term, pole, props) ----------
  let settle = 1;
  const pulse = (t, per, at, len, edge) => {
    const l = ((t % per) + per) % per;
    const e = edge ?? 0.25;
    return settle * E.soft(seg(l, at, at + len * e)) * (1 - E.soft(seg(l, at + len * (1 - e), at + len)));
  };

  function pill(g, cx, cy, label, fill, ink, size = 9.5) {
    const w = tw(g, label, size) + 14, h = size + 9;
    rr(g, cx - w / 2, cy - h / 2, w, h, h / 2);
    inkFill(g, fill || C.paper, 1.3, ink || C.ink);
    text(g, label, cx, cy + size * 0.34, size, ink || C.ink);
    return w;
  }

  // Speech bubble: wraps at o.maxW (default 170 world px, up to o.lines=3 lines) and grows upward from its tail
  function bubble(g, x, y, s, k, o = {}) {
    if (k <= 0.02 || s == null || s === '') return;
    const size = o.size || 9.5;
    g.font = FONT(size);
    const lines = wrapText(g, s, (o.maxW ?? 170) - 18, o.lines ?? 3);
    const lh = size + 3;
    const w = Math.max(...lines.map(l => g.measureText(l).width)) + 18;
    const h = size + 12 + (lines.length - 1) * lh, r = Math.min((size + 12) / 2, 8);
    const z = E.back(clamp(k, 0, 1));
    const want = o.tail ?? -w / 4;
    const lim = Math.max(0, w / 2 - r - 4);
    const base = clamp(want, -lim, lim);
    const tip = clamp(want, -w / 2 - 2, w / 2 + 2) + (want >= 0 ? 2 : -2) * (Math.abs(want) <= lim ? 1 : 0);
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.beginPath();
    g.moveTo(-w / 2 + r, -h);
    g.lineTo(w / 2 - r, -h);
    g.arcTo(w / 2, -h, w / 2, -h + r, r);
    g.lineTo(w / 2, -r);
    g.arcTo(w / 2, 0, w / 2 - r, 0, r);
    g.lineTo(base + 4, 0);
    g.lineTo(tip, 7);
    g.lineTo(base - 4, 0);
    g.lineTo(-w / 2 + r, 0);
    g.arcTo(-w / 2, 0, -w / 2, -r, r);
    g.lineTo(-w / 2, -h + r);
    g.arcTo(-w / 2, -h, -w / 2 + r, -h, r);
    g.closePath();
    g.save();
    g.translate(1.5, 1.8);
    g.fillStyle = C.dark ? 'rgba(0,0,0,0.35)' : 'rgba(20,20,20,0.12)';
    g.fill();
    g.restore();
    inkFill(g, o.fill || C.paper, 1.4, o.stroke || C.ink);
    const n = lines.length;
    lines.forEach((l, i) => text(g, l, 0, -h / 2 + size * 0.36 + (i - (n - 1) / 2) * lh, size, o.ink || C.ink));
    g.restore();
  }

  function tickBadge(g, x, y, k, r = 8.5, fill, ink) {
    if (k <= 0.01) return;
    const s = E.back(clamp(k * 1.6, 0, 1));
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    circle(g, 0, 0, r);
    inkFill(g, fill || C.green, 1.4, ink || C.greenInk);
    strokePath(g, partial([[-r * 0.44, 0], [-r * 0.1, r * 0.36], [r * 0.48, -r * 0.36]], clamp(k * 2 - 0.3, 0.01, 1)), 1.9, ink || C.greenInk);
    g.restore();
  }

  function plane(g, a, b, k, h = 42, size = 1) {
    if (k <= 0 || k >= 1) return;
    const p = arcPt(a, b, h, k), q = arcPt(a, b, h, Math.min(1, k + 0.02));
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(ang);
    g.scale(size, size);
    g.beginPath();
    g.moveTo(9, 0); g.lineTo(-7, -6); g.lineTo(-3, 0); g.lineTo(-7, 6); g.closePath();
    inkFill(g, C.paper, 1.3);
    ln(g, 9, 0, -3, 0, 1);
    g.restore();
  }

  function win(g, x, y, w, h, title, fill) {
    rr(g, x, y, w, h, 4);
    inkFill(g, fill || C.paper, 1.6);
    ln(g, x, y + 13, x + w, y + 13, 1.2);
    for (let i = 0; i < 3; i++) {
      circle(g, x + 7 + i * 6, y + 6.5, 1.8);
      inkFill(g, i === 0 ? C.butter : C.paper, 0.9);
    }
    if (title) text(g, title, x + w / 2 + 8, y + 10, 8.5, C.muted);
  }

  function term(g, x, y, w, h, title) {
    rr(g, x, y, w, h, 4);
    inkFill(g, '#23262e', 1.6);
    ln(g, x, y + 13, x + w, y + 13, 1, '#444a58');
    for (let i = 0; i < 3; i++) {
      circle(g, x + 7 + i * 6, y + 6.5, 1.8);
      g.fillStyle = ['#e58f8f', C.butterHi, '#8fd19e'][i];
      g.fill();
    }
    if (title) text(g, title, x + w / 2 + 8, y + 10, 8.5, '#a3a8b4');
  }

  function floatText(g, s, x, y, k, col, size = 10) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha *= Math.sin(Math.PI * k);
    text(g, s, x, y - k * 18, size, col || C.ink);
    g.restore();
  }

  function pole(g, a, b, lw = 4.2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    ln(g, a[0], a[1], b[0], b[1], lw, C.ink);
    ln(g, a[0] + ux * 0.8, a[1] + uy * 0.8, b[0] - ux * 0.8, b[1] - uy * 0.8, lw - 2.2, C.wood);
  }

  // ---------- Prop system: registry -> composable shapes -> classic kinds -> plain box ----------
  // Composable kinds: [default w, default h]. Every one accepts icon=, color=, tone=, w=, h=, label= and generic states.
  const SHAPES = {
    box: [44, 44], tall: [42, 92], wide: [84, 38], cylinder: [52, 72],
    screen: [72, 48], panel: [76, 54], platform: [96, 44], image: [60, 60],
  };
  // Height of each classic kind (for bubbles, state overlays and pedestals)
  const LEGACY_TOP = { db: 96, shelf: 74, server: 88, queue: 59, gate: 98, door: 98, lever: 64, desk: 67 };
  const NATIVE_STATE = { shelf: ['filled', 'item'], queue: ['count'], server: ['hot'], gate: ['open'], door: ['open'], lever: ['pull'], db: ['active'] };
  const PROP_KINDS = new Map();
  const LIVE = new Set();
  const invalidateLive = () => { for (const el of LIVE) if (el._invalidate) el._invalidate(); };
  const refreshLive = () => { for (const el of LIVE) if (el._refresh) el._refresh(); };

  // ---------- Images & icons (VZ.assets first, then emoji:, svg:, URLs, VZ.icon names) ----------
  const IMG = new Map();
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const isUrl = s => /^(https?:|data:|blob:|\.{0,2}\/)/i.test(s) || /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(s);
  const isEmoji = s => s.startsWith('emoji:') || (!/[A-Za-z0-9]/.test(s) && Array.from(s).length <= 8);
  const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  function trackImage(rec, im) {
    rec.img = im;
    const done = () => { rec.ok = !!(im.naturalWidth || im.width); rec.failed = !rec.ok; rec.pending = false; invalidateLive(); };
    if (im.complete && (im.naturalWidth || im.width)) { rec.ok = true; rec.pending = false; return; }
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', () => { rec.failed = true; rec.ok = false; rec.pending = false; invalidateLive(); }, { once: true });
  }

  function loadUrl(rec, url) {
    if (typeof Image === 'undefined') { rec.pending = false; rec.failed = true; return; }
    const im = new Image();
    im.crossOrigin = 'anonymous'; // a CORS-less remote image errors out instead of tainting the canvas (PNG/WebM export keeps working)
    im.decoding = 'async';
    trackImage(rec, im);
    im.src = url;
  }

  // Returns a cache record { ok, failed, pending, img }; drawing code shows a placeholder until ok.
  function getImage(ref, col, opt) {
    const o = opt || {};
    const key = `${ref}|${col || ''}${o.state || o.size ? `|${o.state || ''}|${o.size || ''}|${themeName()}` : ''}`;
    if (IMG.has(key)) return IMG.get(key);
    const rec = { ok: false, failed: false, pending: true, img: null };
    IMG.set(key, rec);
    const s = String(ref).trim();
    const fallback = () => {
      if (/^svg:/i.test(s)) {
        const body = s.slice(4).trim();
        const svg = /^<svg[\s>]/i.test(body) ? body
          : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${col || '#141414'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
        return loadUrl(rec, svgUrl(svg));
      }
      if (isUrl(s)) return loadUrl(rec, s);
      const name = s.replace(/^(lucide|icon):/i, '');
      const svg = typeof VZ.icon === 'function' ? VZ.icon(name) : '';
      if (svg && /<(path|circle|rect|line|polyline|polygon|ellipse)\b/.test(svg)) {
        const full = svg.replace(/class="[^"]*"/, 'xmlns="http://www.w3.org/2000/svg" width="48" height="48"').replace(/currentColor/g, col || '#141414');
        return loadUrl(rec, svgUrl(full));
      }
      rec.pending = false; rec.failed = true;
    };
    const assets = typeof window !== 'undefined' && window.VZ && window.VZ.assets;
    if (assets && typeof assets.toImage === 'function' && !/^data:/i.test(s)) {
      let out = null;
      try { out = assets.toImage(s, o.state || o.size ? { color: col, state: o.state || '', size: o.size || 64 } : { color: col }); } catch { out = null; }
      if (out && typeof out.then === 'function') {
        out.then(im => { if (im) trackImage(rec, im); else fallback(); invalidateLive(); }, () => { fallback(); invalidateLive(); });
        return rec;
      }
      if (out) { trackImage(rec, out); return rec; }
    }
    fallback();
    return rec;
  }

  function placeholder(g, x, y, size, failed) {
    const s = size;
    g.save();
    g.translate(x, y);
    rr(g, -s / 2, -s / 2, s, s, 4);
    g.setLineDash([3, 3]);
    inkFill(g, C.chip, 1.2, failed ? C.redInk : C.muted);
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(-s * 0.32, s * 0.24); g.lineTo(-s * 0.08, -s * 0.04); g.lineTo(s * 0.06, s * 0.1); g.lineTo(s * 0.16, 0); g.lineTo(s * 0.32, s * 0.24);
    g.strokeStyle = C.muted; g.lineWidth = 1.3; g.stroke();
    circle(g, s * 0.18, -s * 0.2, s * 0.07); g.fillStyle = C.muted; g.fill();
    if (failed) {
      circle(g, s / 2, -s / 2, 7);
      inkFill(g, C.red, 1.3, C.redInk);
      text(g, '!', s / 2, -s / 2 + 3.6, 10.5, C.redInk);
    }
    g.restore();
  }

  // ---------- Asset props: kind=pack:everyday/<id> | everyday:<id> | lucide:<name> | any VZ.assets ref ----------
  // The asset stands on the floor (anchor), sized by the pack item's scale relative to the stick figure (FIG_H world
  // units tall at scale 1); size=, w=, h= override. A state name that the item defines swaps in that state's SVG.
  const FIG_H = (116 + HEAD_R) * FS;            // stick figure height in world units
  const ASSET_BOX = 64 / 56;                     // STYLE.md: a person of scale 1.0 is 56 units tall in a 64 box
  const ASSET_META = new Map();                  // canonical ref -> { pending, ok, scale, anchor, states: [] }
  const themeName = () => { try { return document.documentElement.dataset.theme || ''; } catch { return ''; } };
  const isAssetKind = k => typeof k === 'string' && k.includes(':');
  const assetRef = k => {
    const s = String(k || '').trim();
    const m = /^everyday:(.+)$/i.exec(s);
    return m ? `pack:everyday/${m[1].trim()}` : s;
  };
  function assetMeta(ref) {
    if (ASSET_META.has(ref)) return ASSET_META.get(ref);
    const meta = { pending: true, ok: false, scale: 0, anchor: 'bottom', states: [] };
    ASSET_META.set(ref, meta);
    const assets = typeof window !== 'undefined' && window.VZ && window.VZ.assets;
    if (!assets || typeof assets.resolve !== 'function') { meta.pending = false; return meta; }
    meta.promise = Promise.resolve().then(() => assets.resolve(ref)).then(a => {
      meta.pending = false;
      meta.ok = !!a;
      if (a) {
        meta.scale = Number(a.scale) > 0 ? Number(a.scale) : 0;
        meta.anchor = a.anchor === 'center' ? 'center' : 'bottom';
        meta.states = a.states ? Object.keys(a.states) : [];
        meta.label = a.label || '';
      }
      invalidateLive();
      return meta;
    }, () => { meta.pending = false; invalidateLive(); return meta; });
    return meta;
  }
  function assetBox(kind, o) {
    const meta = assetMeta(kind);
    const side = Number(o.size) > 0 ? Number(o.size) : (meta.scale || 1) * FIG_H * ASSET_BOX;
    return [o.w || side, o.h || side];
  }
  // The state an asset prop shows: state="name" (string) wins, else the last truthy flag that the item defines.
  function assetState(meta, st) {
    if (!st || !meta.states.length) return '';
    if (typeof st.state === 'string' && meta.states.includes(st.state)) return st.state;
    let pick = '';
    for (const [k, v] of Object.entries(st)) if (v && v !== 'false' && meta.states.includes(k)) pick = k;
    return pick;
  }
  function drawAssetProp(g, pal, kind, st, o) {
    const meta = assetMeta(kind);
    const [w, h] = assetBox(kind, o);
    const state = assetState(meta, st);
    const px = Math.min(512, Math.max(64, Math.round(Math.max(w, h) * 3)));
    const rec = meta.pending ? null : getImage(kind, pal.ink, { state, size: px });
    const y0 = meta.anchor === 'center' ? -h : -h * 60 / 64;
    if (rec && rec.ok && rec.img) {
      try { g.drawImage(rec.img, -w / 2, y0, w, h); } catch { placeholder(g, 0, y0 + h / 2, Math.min(w, h) * 0.6, true); }
    } else placeholder(g, 0, y0 + h / 2, Math.min(w, h) * 0.6, !meta.pending && (!meta.ok || (rec && rec.failed)));
    return Math.max(12, meta.anchor === 'center' ? h : h * 56 / 64);
  }

  // Draw an icon reference centred at (x, y), fitted into a size x size box.
  function drawIcon(g, ref, x, y, size, col) {
    if (!ref) return;
    const s = String(ref).trim();
    if (isEmoji(s)) {
      g.save();
      g.font = `${Math.round(size * 0.86)}px ${EMOJI_FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = col || C.ink;
      g.fillText(s.replace(/^emoji:/, ''), x, y + size * 0.04);
      g.restore();
      return;
    }
    const rec = getImage(s, col);
    if (rec.ok && rec.img) {
      const iw = rec.img.naturalWidth || rec.img.width || size, ih = rec.img.naturalHeight || rec.img.height || size;
      const k = Math.min(size / iw, size / ih);
      try { g.drawImage(rec.img, x - (iw * k) / 2, y - (ih * k) / 2, iw * k, ih * k); } catch { placeholder(g, x, y, size, true); }
    } else placeholder(g, x, y, size, rec.failed);
  }

  function pedestal(g, pal, w, y) {
    rr(g, -w / 2, -y, w, 7, 2.5);
    inkFill(g, pal.wood, 1.5);
    ln(g, -w / 2 + 7, -y + 7, -w / 2 + 9, 0, 1.8);
    ln(g, w / 2 - 7, -y + 7, w / 2 - 9, 0, 1.8);
  }

  function propBox(kind, o) {
    if (isAssetKind(kind)) return assetBox(kind, o);
    if (SHAPES[kind]) return [o.w || SHAPES[kind][0], o.h || SHAPES[kind][1]];
    if (PROP_KINDS.has(kind)) return [o.w || 60, o.h || 60];
    if (kind === 'queue') return [84, LEGACY_TOP.queue];
    if (LEGACY_TOP[kind]) return [kind === 'desk' ? 64 : 54, LEGACY_TOP[kind]];
    return [44, 44];
  }

  function drawShape(g, pal, kind, bg, fg, st, o, T) {
    const [w, h] = propBox(kind, o);
    const fill = st.hot ? pal.red : st.lit ? pal.butter : bg;
    const ink = st.hot ? pal.redInk : fg;
    let top = h, iy = -h / 2, isz = Math.min(w, h) * 0.52;
    if (kind === 'cylinder') {
      const ry = Math.min(10, w * 0.17);
      g.beginPath();
      g.moveTo(-w / 2, -h + ry);
      g.lineTo(-w / 2, -ry);
      g.ellipse(0, -ry, w / 2, ry, 0, Math.PI, 0, true);
      g.lineTo(w / 2, -h + ry);
      g.ellipse(0, -h + ry, w / 2, ry, 0, 0, Math.PI, true);
      g.closePath();
      inkFill(g, fill, 1.7, ink);
      g.beginPath(); g.ellipse(0, -h + ry, w / 2, ry, 0, 0, TAU);
      inkFill(g, mixColor(pal.paper, fill, 0.45, fill), 1.5, ink);
      g.beginPath(); g.ellipse(0, -h * 0.45, w / 2, ry, 0, 0.15, Math.PI - 0.15);
      g.strokeStyle = ink; g.lineWidth = 1.2; g.stroke();
      iy = -h / 2 + ry * 0.4;
    } else if (kind === 'screen') {
      const sy = -h - 22;
      rr(g, -w / 2, sy, w, h, 5);
      inkFill(g, pal.steel, 1.7, ink === fg ? pal.ink : ink);
      rr(g, -w / 2 + 5, sy + 5, w - 10, h - 10, 3);
      inkFill(g, st.hot ? pal.red : st.lit ? pal.butterSoft : bg, 1.1, ink);
      ln(g, 0, -22, 0, -6, 3);
      rr(g, -15, -6, 30, 6, 2.5);
      inkFill(g, pal.steel, 1.4);
      top = h + 22; iy = sy + h / 2; isz = Math.min(w - 14, h - 14) * 0.7;
    } else if (kind === 'panel') {
      const sy = -h - 26;
      ln(g, -w / 2 + 10, sy + h, -w / 2 + 8, 0, 2);
      ln(g, w / 2 - 10, sy + h, w / 2 - 8, 0, 2);
      rr(g, -w / 2, sy, w, h, 4);
      inkFill(g, fill, 1.7, ink);
      top = h + 26; iy = sy + h / 2;
    } else if (kind === 'platform') {
      rr(g, -w / 2, -h, w, 9, 3);
      inkFill(g, st.hot ? pal.red : st.lit ? pal.butter : pal.wood, 1.6, ink === fg ? pal.ink : ink);
      ln(g, -w / 2 + 8, -h + 9, -w / 2 + 10, 0, 2);
      ln(g, w / 2 - 8, -h + 9, w / 2 - 10, 0, 2);
      if (h > 30) ln(g, -w / 2 + 10, -h * 0.35, w / 2 - 10, -h * 0.35, 1.3, pal.muted);
      iy = -h - 14; isz = 22;
    } else if (kind === 'image') {
      const src = o.src || o.icon;
      const rec = src && !isEmoji(String(src)) ? getImage(src, fg) : null;
      const failed = !src || (rec && rec.failed);
      rr(g, -w / 2, -h, w, h, 6);
      inkFill(g, pal.paper, 1.6, failed ? pal.redInk : st.hot ? pal.redInk : pal.ink);
      if (rec && rec.ok && rec.img) {
        g.save();
        rr(g, -w / 2 + 4, -h + 4, w - 8, h - 8, 4);
        g.clip();
        const iw = rec.img.naturalWidth || rec.img.width || w, ih = rec.img.naturalHeight || rec.img.height || h;
        const k = Math.max((w - 8) / iw, (h - 8) / ih);
        try { g.drawImage(rec.img, -iw * k / 2, -h / 2 - ih * k / 2, iw * k, ih * k); } catch { /* keep frame */ }
        g.restore();
      } else if (src && isEmoji(String(src))) {
        drawIcon(g, src, 0, -h / 2, Math.min(w, h) * 0.6, fg);
      } else placeholder(g, 0, -h / 2, Math.min(w, h) * 0.62, failed);
      return top;
    } else {
      rr(g, -w / 2, -h, w, h, 6);
      inkFill(g, fill, 1.7, ink);
      if (st.open) {
        g.save();
        g.translate(-w / 2, -h);
        g.rotate(-0.5);
        rr(g, 0, -6, w, 6, 2);
        inkFill(g, fill, 1.5, ink);
        g.restore();
      }
    }
    if (o.icon) drawIcon(g, o.icon, 0, iy, isz, ink);
    return top;
  }

  // Generic state overlays for any kind that does not render that state itself; stacked upward from the top
  function stateOverlay(g, pal, kind, top, st, T) {
    const native = NATIVE_STATE[kind] || [];
    const has = key => st[key] != null && st[key] !== false && !native.includes(key);
    let y = -top;
    if (has('hot') && !SHAPES[kind]) {
      circle(g, 16, y - 4, 7);
      inkFill(g, pal.red, 1.3, pal.redInk);
      text(g, '!', 16, y - 0.4, 10.5, pal.redInk);
    }
    if (has('count') && Number(st.count) > 0) {
      const n = Math.round(Number(st.count)), shown = Math.min(n, 6);
      const x0 = -((shown - 1) * 14) / 2;
      for (let i = 0; i < shown; i++) {
        rr(g, x0 + i * 14 - 5.5, y - 15, 11, 12, 2);
        inkFill(g, pal.butter, 1.2);
      }
      if (n > shown) text(g, `+${n - shown}`, x0 + shown * 14 + 6, y - 5, 9, pal.umber, 'left');
      y -= 16;
    }
    if ((has('filled') || has('item')) && st.filled !== false) {
      drawItemCard(g, pal, 0, y - 15, st.item != null && st.item !== true ? String(st.item) : 'ok', 'warn');
      y -= 28;
    }
    if (has('busy')) {
      for (let i = 0; i < 3; i++) {
        circle(g, -8 + i * 8, y - 9 - Math.abs(Math.sin(T * 6 + i * 0.9)) * 4, 2.3);
        g.fillStyle = pal.amber;
        g.fill();
      }
      y -= 16;
    }
    if (has('lit')) sparks(g, 0, y - 8, ((T * 0.8) % 1 + 1) % 1, 16, 6, pal.amber);
  }

  // Hand-drawn engineering props matching stick-scene warm ink-and-butter craft.
  // drawProp(g, pal, kind, x, label, tone, state, o) -- o: { icon, src, color, w, h, T, t, attrs, labelMax }
  // Lookup order: VZ.registerMotionProp registry, composable SHAPES, classic kinds, plain box.
  function drawProp(g, pal, kind, x, label, tone = 'accent', state = {}, o = {}) {
    const k = String(kind || 'box').toLowerCase();
    const st = state || {};
    let [bg, fg] = toneColors(pal, tone);
    if (o.color) { fg = o.color; bg = mixColor(o.color, pal.paper, 0.2, bg); }
    const T = o.T || 0;
    g.save();
    g.translate(x, 0);
    const asset = isAssetKind(k) ? assetMeta(k) : null;
    if (st.off && !(asset && asset.states.includes('off'))) g.globalAlpha *= 0.45;
    let top = 44;
    const custom = asset ? null : PROP_KINDS.get(k);
    let overlaySt = st;
    if (asset) {
      top = drawAssetProp(g, pal, k, st, o);
      overlaySt = {};
      for (const [key, v] of Object.entries(st)) if (!asset.states.includes(key) && key !== 'state') overlaySt[key] = v;
    } else if (custom) {
      const [w, h] = propBox(k, o);
      let r = null;
      g.save();
      try {
        r = custom(g, { R: VZ.motionRig, pal, bg, fg, tone, state: st, T, t: o.t || 0, w, h, kind: k, x, icon: o.icon, src: o.src, attrs: o.attrs || {}, drawIcon: (ref, ix, iy, size) => drawIcon(g, ref, ix, iy, size, fg) });
      } catch (err) {
        console.warn('[vz-motion] prop kind "' + k + '" threw', err);
        placeholder(g, 0, -h / 2, Math.min(w, h), true);
      }
      g.restore();
      top = (r && r.top) || h;
    } else if (SHAPES[k]) {
      top = drawShape(g, pal, k, bg, fg, st, o, T);
    } else if (LEGACY_TOP[k]) {
      top = LEGACY_TOP[k];
      if (k === 'db') {
        rr(g, -27, -96, 54, 96, 6);
        inkFill(g, pal.steel, 1.8);
        for (let i = 0; i < 3; i++) {
          const dy = -86 + i * 28;
          rr(g, -20, dy, 40, 20, 3.5);
          inkFill(g, pal.paper, 1.3);
          ln(g, -13, dy + 10, 0, dy + 10, 2.2, pal.muted);
          circle(g, 12, dy + 10, 2.5);
          g.fillStyle = st.active === i ? pal.butterHi : fg;
          g.fill();
        }
      } else if (k === 'shelf') {
        rr(g, -28, -74, 56, 7, 2.5);
        inkFill(g, pal.wood, 1.6);
        ln(g, -20, -67, -20, -56, 1.8);
        ln(g, 20, -67, 20, -56, 1.8);
        if (st.filled) {
          rr(g, -13, -100, 26, 26, 4);
          inkFill(g, pal.butter, 1.6);
          g.font = MONO(9.5); g.fillStyle = pal.umber; g.textAlign = 'center';
          g.fillText(st.item || '#7', 0, -84);
        }
      } else if (k === 'server') {
        rr(g, -25, -88, 50, 88, 5);
        inkFill(g, st.hot ? pal.red : pal.steel, 1.8, st.hot ? pal.redInk : pal.ink);
        for (let i = 0; i < 3; i++) {
          ln(g, -15, -72 + i * 22, 4, -72 + i * 22, 2.1, pal.muted);
          circle(g, 13, -72 + i * 22, 2.8);
          g.fillStyle = st.hot ? pal.redInk : (i === 0 ? pal.greenInk : fg);
          g.fill();
        }
      } else if (k === 'queue') {
        rr(g, -42, -38, 84, 9, 3.5);
        inkFill(g, pal.wood, 1.6);
        ln(g, -34, -29, -36, 0, 2);
        ln(g, 34, -29, 36, 0, 2);
        const cnt = st.count ?? 3;
        for (let i = 0; i < cnt; i++) {
          rr(g, -34 + i * 21, -59, 17, 20, 3);
          inkFill(g, pal.butter, 1.4);
          ln(g, -30 + i * 21, -51, -21 + i * 21, -51, 1.4, pal.umber);
        }
      } else if (k === 'gate' || k === 'door') {
        const lift = (st.open ? 1 : 0) * 56;
        rr(g, -20, -98 - lift, 40, 98, 5);
        inkFill(g, st.open ? pal.green : pal.steel, 1.8, st.open ? pal.greenInk : pal.ink);
        circle(g, 10, -50 - lift, 3);
        g.fillStyle = st.open ? pal.greenInk : pal.ink;
        g.fill();
      } else if (k === 'lever') {
        rr(g, -18, -22, 36, 22, 5);
        inkFill(g, pal.steel, 1.6);
        const ang = lerp(-0.55, 0.55, st.pull || 0);
        const lx = Math.sin(ang) * 36, ly = -22 - Math.cos(ang) * 36;
        pole(g, [0, -22], [lx, ly], 4.2);
        circle(g, lx, ly, 6);
        inkFill(g, (st.pull || 0) > 0.5 ? pal.green : pal.red, 1.6);
      } else if (k === 'desk') {
        rr(g, -32, -48, 64, 6.5, 2);
        inkFill(g, pal.wood, 1.6);
        ln(g, -25, -41.5, -27, 0, 2);
        ln(g, 25, -41.5, 27, 0, 2);
        // Side-on laptop on desk
        rr(g, -8, -51.5, 24, 3.5, 1.2);
        inkFill(g, pal.steel, 1.2);
        ln(g, 14, -51.5, 20, -67, 2.6, pal.ink);
      }
    } else {
      rr(g, -22, -44, 44, 44, 5);
      inkFill(g, bg, 1.7, fg);
      if (o.icon) drawIcon(g, o.icon, 0, -22, 24, fg);
    }
    if (!custom) stateOverlay(g, pal, k, top, overlaySt, T);
    if (label) {
      g.font = `600 10px ${pal.sans}`;
      g.fillStyle = pal.muted;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillText(fitText(g, label, o.labelMax || 120), 0, 15);
    }
    g.restore();
    return top;
  }

  // Carried / placed item card: grows with its (ellipsised) text, never narrower than the classic 26px square
  function drawItemCard(g, pal, x, y, label, tone = 'warn') {
    const [bg, fg] = toneColors(pal, tone);
    g.save();
    g.translate(x, y);
    g.font = MONO(9.5);
    const txt = fitText(g, label || '#7', 96);
    const w = Math.max(26, g.measureText(txt).width + 8);
    rr(g, -w / 2, -13, w, 26, 4);
    inkFill(g, tone === 'warn' ? pal.butter : bg, 1.5, tone === 'warn' ? pal.ink : fg);
    g.font = MONO(9.5);
    g.fillStyle = tone === 'warn' ? pal.umber : fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, 0, 0.5);
    g.restore();
  }

  // ---------- Standard stick-scene Expressive Poses ----------
  const REST      = P({ hF: [12, -60], hB: [-4, -52] });
  const CHIN      = P({ hF: [10, -96], head: [7, -116], hB: [-4, -54] });
  const POINT     = P({ hF: [40, -100], hB: [-4, -54], head: [10, -116] });
  const REACH     = P({ hF: [36, -86], hB: [-2, -56], chest: [4, -89], head: [9, -113] });
  const CARRY     = P({ hF: [24, -76], hB: [16, -78], chest: [3, -89], head: [6, -114], hang: 0 });
  const CELEBRATE = P({ hF: [15, -134], hB: [-11, -132], head: [3, -118] });
  const SHRUG     = P({ hF: [24, -84], hB: [-18, -84], head: [-2, -115], hang: 0 });
  const TYPE_A    = P({ hF: [24, -64], hB: [16, -68], chest: [5, -88], head: [11, -112], hang: 0 });
  const TYPE_B    = P({ hF: [24, -68], hB: [16, -64], chest: [5, -88], head: [11, -112], hang: 0 });
  const SIT       = P({ hip: [-6, -38], chest: [-3, -69], head: [0, -95], kF: [22, -40], kB: [18, -40], fF: [22, -2.5], fB: [14, -2.5], hF: [16, -50], hB: [8, -48], hang: 0 });
  const WAVE      = P({ hF: [16, -128], hB: [-4, -54], head: [5, -116] });
  const POSES = { REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE };

  // ---------- 6 Built-in Living Engineering Presets (Zero-Slip stick-scene Craft) ----------
  const PRESETS = {
    cache: {
      dur: 6.4, width: 460,
      label: 'Caching: first request misses cache, fetches from Postgres, warms cache shelf, second request hits in 2ms.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'desk', -172, 'Client', 'info');
        const hasCache = on && T > 3.55 && T < 6.15;
        drawProp(g, pal, 'shelf', -76, 'Cache', 'ok', { filled: hasCache, item: '#7' });
        drawProp(g, pal, 'db', 156, 'Postgres', 'accent', { active: on && T > 1.8 && T < 2.4 ? 1 : -1 });

        let x = -114, sx = 1, pose = REST, carrying = false;
        let ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.25, 1.85, -114, 114);
          const w2 = walkSeg(T, 2.35, 3.55, 114, -42);
          const w3 = walkSeg(T, 3.95, 4.55, -42, -114);
          if (T < 1.9) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.35) { x = 114; sx = 1; pose = mix(REST, REACH, Math.sin(seg(T, 1.9, 2.35) * Math.PI)); }
          else if (T < 3.55) { x = w2.x; sx = -1; ws = w2; pose = CARRY; carrying = true; }
          else if (T < 3.95) { x = -42; sx = -1; pose = mix(CARRY, REACH, seg(T, 3.55, 3.95)); }
          else if (T < 4.55) { x = w3.x; sx = -1; ws = w3; }
          else {
            x = -114; sx = 1;
            const cel = E.back(seg(T, 4.7, 5.2)) * (1 - E.soft(seg(T, 5.9, 6.4)));
            pose = mix(REST, CELEBRATE, clamp(cel, 0, 1));
          }
          if (ws) pose = applyWalk(pose, ws, sx, !carrying);
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.8, 2.0, 2.0));
        }
        pose = breathe(pose, t);
        const J = fig(g, pose, x, 0, {
          sx, wave: wk, wt, label: 'API',
          held: carrying ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, '#7', 'warn')) : null,
        });
        if (on && T > 0.35 && T < 1.75) {
          bubble(g, -76, -114, 'MISS · 48ms', Math.sin(seg(T, 0.35, 1.75) * Math.PI), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (on && T > 3.55 && T < 4.4) sparks(g, -76, -94, seg(T, 3.55, 4.4), 16, 6, pal.greenInk);
        if (on && T > 4.65 && T < 6.2) {
          const bk = Math.min(1, seg(T, 4.65, 4.95)) * (1 - seg(T, 5.95, 6.2));
          bubble(g, -76, -124, 'CACHE HIT · 2ms', bk, { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: -20 });
          tickBadge(g, -48, -104, seg(T, 4.7, 5.2) * (1 - seg(T, 5.95, 6.2)));
        }
      },
    },

    queue: {
      dur: 6.0, width: 460,
      label: 'Async outbox queue: API drops bursts into a buffer tray while a background worker robot drains them steadily.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const done = on ? Math.floor(seg(T, 1.2, 5.1) * 3) : 0;
        const queued = Math.max(1, 4 - done);
        drawProp(g, pal, 'queue', -22, `Outbox (${queued})`, 'warn', { count: queued });
        drawProp(g, pal, 'server', 158, 'Worker DB', 'ok');

        // Left producer tossing a paper plane into the outbox
        const toss = on ? E.soft(seg(T, 0.3, 0.85)) * (1 - E.soft(seg(T, 0.9, 1.4))) : pulse(t, 6.2, 1.4, 1.8) * 0.4;
        const pProd = breathe(mix(REST, POINT, toss), t);
        const jProd = fig(g, pProd, -148, 0, { sx: 1, wave: wk, wt, label: 'API' });
        if (on && T > 0.5 && T < 1.35) plane(g, jProd.w.handF, [-30, -68], seg(T, 0.5, 1.35), 42, 1.05);

        // Right robot worker walking smoothly between outbox & Worker DB
        let wx = 44, wsx = 1, wpose = REST, carry = false;
        let ws = null;
        if (on) {
          const w1 = walkSeg(T, 1.3, 2.7, 44, 118);
          const w2 = walkSeg(T, 3.1, 4.4, 118, 44);
          if (T < 1.3) { wx = 44; wsx = -1; wpose = mix(REST, REACH, E.soft(seg(T, 0.9, 1.3))); }
          else if (T < 2.7) { wx = w1.x; wsx = 1; ws = w1; wpose = CARRY; carry = true; }
          else if (T < 3.1) { wx = 118; wsx = 1; wpose = mix(CARRY, REACH, seg(T, 2.7, 3.1)); }
          else if (T < 4.4) { wx = w2.x; wsx = -1; ws = w2; }
          else {
            wx = 44; wsx = -1;
            wpose = mix(REST, CELEBRATE, E.back(seg(T, 4.5, 5.0)) * (1 - E.soft(seg(T, 5.5, 6.0))));
          }
          if (ws) wpose = applyWalk(wpose, ws, wsx, !carry);
        }
        wpose = breathe(wpose, t + 1.3);
        fig(g, wpose, wx, 0, {
          sx: wsx, ink: '#d97757', far: '#e2b29e', label: 'Worker', labelColor: '#d97757',
          bot: { col: '#d97757', dark: pal.ink, glow: on ? 0.9 : 0.35, blink: pulse(t, 4.3, 1.2, 0.14) > 0.5, happy: on && T > 4.5 },
          held: carry ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, 'job', 'warn')) : null,
        });

        if (on && T > 2.8 && T < 4.2) {
          tickBadge(g, 158, -104, seg(T, 2.8, 3.3) * (1 - seg(T, 3.9, 4.2)));
          sparks(g, 158, -104, seg(T, 2.8, 3.5), 14, 5, pal.greenInk);
        }
        if (on && T > 4.6 && T < 5.9) {
          bubble(g, 44, -124, 'zero drops!', Math.sin(seg(T, 4.6, 5.9) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 0 });
        }
      },
    },

    'binary-search': {
      dur: 6.2, width: 460,
      label: 'Binary search: inspect midpoint 12, discard left half in one step, find target 23 in O(log n).',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const vals = [2, 5, 8, 12, 16, 23, 38];
        const cellW = 46, startX = -((vals.length - 1) * cellW) / 2;
        const dimLeft = on && T > 2.25 && T < 5.95;
        const found = on && T > 4.05 && T < 5.95;

        vals.forEach((v, i) => {
          const cx = startX + i * cellW;
          const isMid = on && T > 0.7 && T < 2.25 && i === 3;
          const isHit = found && i === 5;
          const isDim = dimLeft && i <= 3;
          g.save();
          if (isDim) g.globalAlpha = 0.28;
          rr(g, cx - 19, -158, 38, 34, 6);
          inkFill(g, isHit ? pal.green : isMid ? pal.butter : pal.paper, isHit || isMid ? 2 : 1.4, isHit ? pal.greenInk : pal.ink);
          g.font = MONO(12.5);
          g.fillStyle = isHit ? pal.greenInk : isMid ? pal.umber : pal.ink;
          g.textAlign = 'center';
          g.fillText(String(v), cx, -137);
          g.font = MONO(8.5);
          g.fillStyle = pal.muted;
          g.fillText(String(i), cx, -112);
          g.restore();
        });
        pill(g, 0, -176, 'target = 23', pal.accentSoft, pal.accent, 9.5);

        let x = -40, sx = 1, pose = REST, ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.2, 1.1, -40, startX + 3 * cellW);
          const w2 = walkSeg(T, 2.35, 3.65, startX + 3 * cellW, startX + 5 * cellW);
          const w3 = walkSeg(T, 5.2, 6.1, startX + 5 * cellW, -40);
          if (T < 1.1) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.35) { x = startX + 3 * cellW; sx = 1; pose = mix(REST, CHIN, E.soft(seg(T, 1.1, 1.55))); }
          else if (T < 3.65) { x = w2.x; sx = 1; ws = w2; }
          else if (T < 5.2) {
            x = startX + 5 * cellW; sx = 1;
            const cel = E.back(seg(T, 4.0, 4.45)) * (1 - E.soft(seg(T, 4.95, 5.2)));
            pose = mix(POINT, CELEBRATE, clamp(cel, 0, 1));
          } else { x = w3.x; sx = -1; ws = w3; }
          if (ws) pose = applyWalk(pose, ws, sx, true);
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.4, 1.8, 1.8));
        }
        pose = breathe(pose, t);
        fig(g, pose, x, 0, { sx, wave: wk, wt, label: 'Search' });

        if (on && T > 1.2 && T < 2.35) {
          bubble(g, startX + 3 * cellW + 46, -104, '12 < 23 → right', Math.sin(seg(T, 1.2, 2.35) * Math.PI), { fill: pal.butterSoft, stroke: pal.amber, ink: pal.umber, tail: -28 });
        }
        if (found) {
          tickBadge(g, startX + 5 * cellW + 18, -158, seg(T, 4.05, 4.5));
          sparks(g, startX + 5 * cellW, -158, seg(T, 4.05, 4.85), 18, 6, pal.greenInk);
        }
      },
    },

    'ci-pipeline': {
      dur: 6.2, width: 460,
      label: 'CI/CD pipeline: developer pushes commit through Build, Test, and Deploy stages to production.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'desk', -164, 'Dev', 'info');
        const stages = [
          { x: -34, name: 'Build', done: on && T > 2.25 && T < 6.0 },
          { x: 64,  name: 'Test',  done: on && T > 3.55 && T < 6.0 },
          { x: 162, name: 'Prod',  done: on && T > 4.75 && T < 6.0 },
        ];
        stages.forEach((st, i) => {
          rr(g, st.x - 32, -88, 64, 54, 6);
          inkFill(g, st.done ? pal.green : pal.paper, 1.7, st.done ? pal.greenInk : pal.ink);
          ln(g, st.x - 24, -34, st.x - 24, 0, 2);
          ln(g, st.x + 24, -34, st.x + 24, 0, 2);
          text(g, st.name, st.x, -57, 11, st.done ? pal.greenInk : pal.ink);
          if (st.done) tickBadge(g, st.x + 24, -88, seg(T, 2.25 + i * 1.25, 2.75 + i * 1.25), 8);
          if (i < stages.length - 1) {
            arrow(g, [[st.x + 35, -61], [stages[i + 1].x - 35, -61]], { lw: 1.7, col: st.done ? pal.greenInk : pal.muted, head: 6 });
          }
        });

        const typing = on && T > 0.15 && T < 1.25;
        let pose = REST;
        if (typing) {
          pose = Math.sin(t * 24) > 0 ? TYPE_A : TYPE_B;
          floatText(g, '{ }', -154, -82, seg(T, 0.25, 1.15), pal.accent, 11);
        } else if (on && T >= 1.25 && T < 1.9) {
          pose = mix(REST, POINT, Math.sin(seg(T, 1.25, 1.9) * Math.PI));
        } else if (on && T > 4.8) {
          pose = mix(REST, CELEBRATE, E.back(seg(T, 4.8, 5.25)) * (1 - E.soft(seg(T, 5.8, 6.2))));
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.5, 1.5, 1.6));
        }
        pose = breathe(pose, t);
        const jDev = fig(g, pose, -122, 0, { sx: -1, wave: wk, wt, label: 'Push' });

        if (on && T > 1.3 && T < 2.25) plane(g, [-130, -82], [-34, -88], seg(T, 1.3, 2.25), 40, 1.05);
        if (on && T > 2.3 && T < 3.55) plane(g, [-34, -88], [64, -88], seg(T, 2.3, 3.55), 32, 1.0);
        if (on && T > 3.6 && T < 4.75) plane(g, [64, -88], [162, -88], seg(T, 3.6, 4.75), 32, 1.0);
        if (on && T > 4.85 && T < 6.0) {
          sparks(g, 162, -104, seg(T, 4.85, 5.65), 18, 6, pal.greenInk);
          bubble(g, 142, -118, 'v0.2 LIVE!', Math.sin(seg(T, 4.85, 6.0) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 14 });
        }
      },
    },

    'auth-cookie': {
      dur: 6.4, width: 460,
      label: 'Session auth: client is refused 401 at the gate, logs in to receive a cookie, and the gate lifts open.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'server', -164, 'Auth', 'info');
        const gateOpen = on && T > 4.4 && T < 6.2;
        drawProp(g, pal, 'gate', 96, gateOpen ? '200 OK' : 'API Gate', gateOpen ? 'ok' : 'bad', { open: gateOpen });

        let x = -46, sx = 1, pose = REST, hasCookie = false, ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.2, 1.2, -46, 54);
          const w2 = walkSeg(T, 2.0, 3.05, 54, -120);
          const w3 = walkSeg(T, 3.45, 4.45, -120, 54);
          const w4 = walkSeg(T, 4.65, 5.55, 54, 156);
          const w5 = walkSeg(T, 5.6, 6.35, 156, -46);
          if (T < 1.2) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.0) { x = 54; sx = 1; pose = mix(REST, SHRUG, Math.sin(seg(T, 1.2, 2.0) * Math.PI)); }
          else if (T < 3.05) { x = w2.x; sx = -1; ws = w2; }
          else if (T < 3.45) { x = -120; sx = -1; pose = mix(REST, REACH, Math.sin(seg(T, 3.05, 3.45) * Math.PI)); hasCookie = T > 3.25; }
          else if (T < 4.45) { x = w3.x; sx = 1; ws = w3; pose = CARRY; hasCookie = true; }
          else if (T < 5.55) { x = w4.x; sx = 1; ws = w4; pose = CARRY; hasCookie = true; }
          else { x = w5.x; sx = -1; ws = w5; }
          if (ws) pose = applyWalk(pose, ws, sx, !hasCookie);
        }
        pose = breathe(pose, t);
        fig(g, pose, x, 0, {
          sx, wave: wk, wt, label: 'Client',
          held: hasCookie ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, 'sid', 'warn')) : null,
        });

        if (on && T > 1.25 && T < 2.05) {
          bubble(g, 96, -114, '401 Denied', Math.sin(seg(T, 1.25, 2.05) * Math.PI), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (on && T > 4.45 && T < 5.8) {
          tickBadge(g, 96, -162, seg(T, 4.45, 4.9) * (1 - seg(T, 5.55, 5.8)));
        }
      },
    },

    'retry-storm': {
      dur: 6.2, width: 460,
      label: 'Circuit breaker: synchronized retries overload a server until the breaker lever trips and restores health.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const tripped = on && T > 3.25 && T < 6.0;
        const hot = on && T > 0.45 && !tripped;
        drawProp(g, pal, 'server', 148, hot ? '503 Overload' : 'Order API', hot ? 'bad' : 'ok', { hot });
        const pull = tripped ? E.out3(seg(T, 3.05, 3.5)) : 0;
        drawProp(g, pal, 'lever', -8, 'Breaker', tripped ? 'ok' : 'warn', { pull });

        // Left retry clients firing planes while hot
        [-168, -116].forEach((cx, idx) => {
          const p = breathe(hot ? mix(REST, POINT, 0.5 + 0.5 * Math.sin(t * 14 + idx * 2)) : REST, t + idx);
          fig(g, p, cx, 0, { sx: 1, ink: idx === 1 ? pal.muted : pal.ink, label: idx === 0 ? 'Clients' : '' });
          if (hot) {
            const pk = ((T * 1.45 + idx * 0.45) % 1);
            plane(g, [cx + 22, -82], [122, -62], pk, 24, 0.9);
          }
        });

        // SRE engineer pulls the circuit breaker lever
        let ex = 58, esx = -1, epose = REST, ws = null;
        if (on) {
          const w1 = walkSeg(T, 2.0, 2.9, 58, 22);
          const w2 = walkSeg(T, 4.9, 5.9, 22, 58);
          if (T < 2.0) { ex = 58; esx = 1; epose = mix(REST, CHIN, E.soft(seg(T, 0.6, 1.4))); }
          else if (T < 2.9) { ex = w1.x; esx = -1; ws = w1; }
          else if (T < 3.65) { ex = 22; esx = -1; epose = mix(REST, REACH, Math.sin(seg(T, 2.9, 3.65) * Math.PI)); }
          else if (T < 4.9) { ex = 22; esx = 1; epose = mix(REST, CELEBRATE, E.back(seg(T, 3.7, 4.2)) * (1 - E.soft(seg(T, 4.65, 4.9)))); }
          else { ex = w2.x; esx = 1; ws = w2; }
          if (ws) epose = applyWalk(epose, ws, esx, true);
        }
        epose = breathe(epose, t + 0.6);
        fig(g, epose, ex, 0, { sx: esx, wave: wk, wt, hat: true, label: 'SRE' });

        if (hot) {
          bubble(g, 148, -108, '503! retry storm', Math.min(1, seg(T, 0.55, 0.85)), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (tripped) {
          tickBadge(g, 148, -104, seg(T, 3.4, 3.9) * (1 - seg(T, 5.7, 6.0)));
          sparks(g, -8, -62, seg(T, 3.25, 4.05), 16, 6, pal.greenInk);
          bubble(g, -8, -114, 'backoff active', Math.sin(seg(T, 3.45, 5.85) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 0 });
        }
      },
    },
  };

  // ---------- Declarative Choreography DSL: tokenizer, parser and line-numbered warnings ----------
  const ACTIONS = new Map(); // custom verbs from VZ.registerMotionAction: name -> { pose?, draw?, bubble? }
  const BUILTIN_VERBS = ['walk', 'grab', 'place', 'toss', 'point', 'type', 'say', 'think', 'shrug', 'celebrate', 'cheer', 'wave', 'sit', 'stand', 'tween'];
  const STATEFUL = new Set(['walk', 'grab', 'place', 'toss', 'tween', 'state', 'camera', 'sit', 'stand', 'receive']);
  const NO_BUBBLE = new Set(['grab', 'place', 'toss', 'tween', 'receive']);
  const EASES = { soft: E.soft, io: E.io, back: E.back, lin: E.lin, linear: E.lin, in: E.in, out: E.out, out3: E.out3, sm: E.sm };
  const TWEEN_KEYS = ['x', 'y', 'scale', 'opacity', 'rot', 'z'];
  const CAMERA_KEYS = ['zoom', 'x', 'y'];
  const ACTOR_ATTRS = ['label', 'tone', 'color', 'size', 'z', 'face', 'y'];
  const ACTOR_FLAGS = ['bot', 'hat'];
  const PROP_ATTRS = ['kind', 'label', 'tone', 'icon', 'src', 'color', 'w', 'h', 'z', 'y'];
  const STATE_KEYS = ['hot', 'busy', 'open', 'lit', 'count', 'filled', 'item', 'off', 'active', 'pull', 'keep'];
  const KEYWORDS = ['dur', 'width', 'label', 'actor', 'prop'];
  const NUM_RE = '-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
  const COORD = new RegExp(`^(${NUM_RE})(?:,(${NUM_RE}))?$`);
  const TIME = /^(\d+(?:\.\d+)?|\.\d+)\s*\.\.\s*(\d+(?:\.\d+)?|\.\d+)\s*:\s*(.*)$/;
  const TOKEN = /([A-Za-z_][\w-]*)=(?:"([^"]*)"|'([^']*)'|(\S+))|"([^"]*)"|\(([^)]*)\)|(->)|(\S+)/g;

  // Optimal-string-alignment distance (a swapped pair of letters costs 1) for "did you mean" hints
  function editDistance(a, b) {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0)));
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }
  function suggest(word, candidates) {
    const w = String(word || '').toLowerCase();
    if (!w) return '';
    let best = '', bd = Infinity;
    for (const c of candidates) {
      const d = editDistance(w, String(c).toLowerCase());
      if (d < bd) { bd = d; best = c; }
    }
    const limit = Math.max(1, Math.round(w.length / 3)) + (w.length >= 7 ? 1 : 0);
    return bd > 0 && bd <= limit ? best : '';
  }
  function makeWarning(line, text, reason, hint) {
    const where = line > 0 ? `line ${line}: ` : '';
    return { line, text, reason, hint: hint || '', message: `${where}${text}: ${reason}${hint ? ` (did you mean "${hint}"?)` : ''}` };
  }

  // Put spaces around "->" outside double quotes so "walk->db" tokenizes like "walk -> db"
  function spaceArrows(str) {
    let out = '', quoted = false;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === '"') quoted = !quoted;
      if (!quoted && c === '-' && str[i + 1] === '>') { out += ' -> '; i++; continue; }
      out += c;
    }
    return out;
  }
  function tokenize(str) {
    const out = [];
    const re = new RegExp(TOKEN.source, 'g');
    let m;
    while ((m = re.exec(spaceArrows(str)))) {
      if (m[1]) out.push({ t: 'kv', k: m[1].toLowerCase(), v: m[2] ?? m[3] ?? m[4], quoted: m[2] != null || m[3] != null, raw: m[0] });
      else if (m[5] != null) out.push({ t: 'str', v: m[5], raw: m[0] });
      else if (m[6] != null) out.push({ t: 'paren', v: m[6], raw: m[0] });
      else if (m[7]) out.push({ t: 'arrow', raw: '->' });
      else out.push({ t: 'word', v: m[8], raw: m[0] });
    }
    return out;
  }
  const value = (v, quoted) => {
    if (quoted) return v;
    if (new RegExp(`^${NUM_RE}$`).test(v)) return parseFloat(v);
    if (/^(true|yes|on)$/i.test(v)) return true;
    if (/^(false|no|off)$/i.test(v)) return false;
    return v;
  };

  function knownKinds() {
    return Object.keys(SHAPES).concat(Object.keys(LEGACY_TOP), [...PROP_KINDS.keys()]);
  }

  // parseMotionDSL(text) -> { dur, width, label, actors, props, beats, warnings }
  // Never drops a line silently: every line it cannot use becomes a warning { line, text, reason, hint, message }.
  function parseMotionDSL(raw) {
    const out = { dur: 6, width: 460, label: '', actors: [], props: [], beats: [], warnings: [] };
    const warn = (line, text, reason, hint) => out.warnings.push(makeWarning(line, text, reason, hint));
    const pending = [], loose = [];
    const declared = new Map();
    const declare = (rec, kind, n, line) => {
      if (declared.has(rec.id)) {
        warn(n, line, `duplicate id "${rec.id}" (first declared on line ${declared.get(rec.id).line}); this line replaces it`);
        const prev = declared.get(rec.id);
        const list = prev.kind === 'actor' ? out.actors : out.props;
        list.splice(list.indexOf(prev.rec), 1);
      }
      declared.set(rec.id, { kind, line: n, rec });
      (kind === 'actor' ? out.actors : out.props).push(rec);
    };
    const coordAfter = (toks, j, rec, n, line) => {
      const c = toks[j + 1];
      const mm = c && c.t === 'word' ? COORD.exec(c.v) : null;
      if (!mm) { warn(n, line, '"at" needs a number x or x,y (e.g. at -40.5 or at 120,60)'); return j; }
      rec.x = parseFloat(mm[1]);
      if (mm[2] != null) rec.y = Math.max(0, parseFloat(mm[2]));
      rec._at = true;
      return j + 1;
    };
    const checkTone = (tone, n, line) => {
      if (tone && !TONES.includes(tone)) warn(n, line, `unknown tone "${tone}"`, suggest(tone, TONES));
    };

    String(raw || '').split('\n').forEach((lineRaw, i) => {
      const n = i + 1;
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) return;
      let m;
      if ((m = line.match(/^dur\s*:\s*(.*)$/i))) {
        const v = parseFloat(m[1]);
        if (!Number.isFinite(v)) return warn(n, line, 'dur needs a number of seconds');
        out.dur = clamp(v, 1.5, 30);
        if (out.dur !== v) warn(n, line, `dur clamped to ${out.dur}s (allowed 1.5..30)`);
        return;
      }
      if ((m = line.match(/^width\s*:\s*(.*)$/i))) {
        const v = parseFloat(m[1]);
        if (!Number.isFinite(v)) return warn(n, line, 'width needs a number of world units');
        out.width = clamp(v, 260, 900);
        if (out.width !== v) warn(n, line, `width clamped to ${out.width} (allowed 260..900)`);
        return;
      }
      if ((m = line.match(/^label\s*:\s*(.+)$/i))) { out.label = m[1].replace(/^["']|["']$/g, '').trim(); return; }

      if ((m = line.match(/^actor\b\s*(.*)$/i))) {
        const toks = tokenize(m[1]);
        const idTok = toks.shift();
        if (!idTok || idTok.t !== 'word' || !/^[\w-]+$/.test(idTok.v)) return warn(n, line, 'actor needs an id, e.g. "actor dev at -150"');
        const a = { id: idTok.v, x: 0, y: 0, z: 0, label: idTok.v, tone: 'accent', bot: false, hat: false, color: '', size: 1, face: 1, line: n };
        for (let j = 0; j < toks.length; j++) {
          const tk = toks[j];
          const low = (tk.v || '').toLowerCase();
          if (tk.t === 'word' && low === 'at') { j = coordAfter(toks, j, a, n, line); continue; }
          if (tk.t === 'word' && ACTOR_FLAGS.includes(low)) { a[low] = true; continue; }
          if (tk.t === 'kv') {
            const v = value(tk.v, tk.quoted);
            if (tk.k === 'label') a.label = String(tk.v);
            else if (tk.k === 'tone') { a.tone = String(tk.v).toLowerCase(); checkTone(a.tone, n, line); }
            else if (tk.k === 'color') a.color = String(tk.v);
            else if (tk.k === 'size') {
              if (typeof v !== 'number') warn(n, line, 'size needs a number between 0.8 and 1.4');
              else { a.size = clamp(v, 0.8, 1.4); if (a.size !== v) warn(n, line, `size clamped to ${a.size} (allowed 0.8..1.4)`); }
            } else if (tk.k === 'z') {
              if (typeof v !== 'number') warn(n, line, 'z needs a depth lane number 0..2');
              else a.z = clamp(v, 0, 2);
            } else if (tk.k === 'y') a.y = typeof v === 'number' ? Math.max(0, v) : a.y;
            else if (tk.k === 'face') a.face = /^(left|-1|l)$/i.test(String(tk.v)) ? -1 : 1;
            else warn(n, line, `unknown actor attribute "${tk.k}"`, suggest(tk.k, ACTOR_ATTRS));
            continue;
          }
          warn(n, line, `unexpected "${tk.raw}" in actor line`, suggest(low, ACTOR_FLAGS.concat(['at'])));
        }
        if (!a._at) warn(n, line, 'missing "at x"; actor placed at 0');
        delete a._at;
        declare(a, 'actor', n, line);
        return;
      }

      if ((m = line.match(/^prop\b\s*(.*)$/i))) {
        const toks = tokenize(m[1]);
        const idTok = toks.shift();
        if (!idTok || idTok.t !== 'word' || !/^[\w-]+$/.test(idTok.v)) return warn(n, line, 'prop needs an id, e.g. "prop db kind=db at 150"');
        const p = { id: idTok.v, kind: 'box', x: 0, y: 0, z: 0, label: '', tone: 'info', icon: '', src: '', color: '', w: 0, h: 0, attrs: {}, state0: {}, line: n };
        const extra = [];
        for (let j = 0; j < toks.length; j++) {
          const tk = toks[j];
          const low = (tk.v || '').toLowerCase();
          if (tk.t === 'word' && low === 'at') { j = coordAfter(toks, j, p, n, line); continue; }
          if (tk.t === 'kv') {
            const v = value(tk.v, tk.quoted);
            if (tk.k === 'kind') p.kind = String(tk.v).toLowerCase();
            else if (tk.k === 'label') p.label = String(tk.v);
            else if (tk.k === 'tone') { p.tone = String(tk.v).toLowerCase(); checkTone(p.tone, n, line); }
            else if (tk.k === 'icon' || tk.k === 'src' || tk.k === 'color') p[tk.k] = String(tk.v);
            else if (tk.k === 'w' || tk.k === 'h') {
              if (typeof v !== 'number' || v <= 0) warn(n, line, `${tk.k} needs a positive number`);
              else p[tk.k] = clamp(v, 8, 400);
            } else if (tk.k === 'z') {
              if (typeof v !== 'number') warn(n, line, 'z needs a depth lane number 0..2');
              else p.z = clamp(v, 0, 2);
            } else if (tk.k === 'y') p.y = typeof v === 'number' ? Math.max(0, v) : p.y;
            else { p.attrs[tk.k] = v; p.state0[tk.k] = v; extra.push(tk.k); }
            continue;
          }
          if (tk.t === 'word' && /^[a-z][\w-]*$/i.test(low)) { p.state0[low] = true; extra.push(low); continue; }
          warn(n, line, `unexpected "${tk.raw}" in prop line`);
        }
        if (!p._at) warn(n, line, 'missing "at x"; prop placed at 0');
        delete p._at;
        if (isAssetKind(p.kind)) {
          // kind=pack:everyday/rice-cooker | everyday:rice-cooker | lucide:printer: draw that asset. Extra words are
          // state names, checked against the item once it loads (VZ.checkMotionAssets).
          p.kind = assetRef(p.kind);
          p.asset = p.kind;
          p.lineText = line;
          if (Object.prototype.hasOwnProperty.call(p.attrs, 'size')) {
            const v = p.attrs.size;
            if (typeof v !== 'number' || v <= 0) warn(n, line, 'size needs a positive number of world units');
            else p.size = clamp(v, 8, 400);
            delete p.attrs.size; delete p.state0.size;
          }
          declare(p, 'prop', n, line);
          return;
        }
        const builtIn = !!(SHAPES[p.kind] || LEGACY_TOP[p.kind]);
        if (!builtIn && !PROP_KINDS.has(p.kind)) warn(n, line, `unknown kind "${p.kind}"; drawn as a box (register it with VZ.registerMotionProp)`, suggest(p.kind, knownKinds()));
        if (builtIn && !PROP_KINDS.has(p.kind)) {
          for (const k of extra) if (!STATE_KEYS.includes(k)) warn(n, line, `unknown prop attribute "${k}"`, suggest(k, PROP_ATTRS.concat(STATE_KEYS)));
        }
        if (p.kind === 'image' && !p.src && !p.icon) warn(n, line, 'kind=image needs src="..." (a placeholder is shown)');
        declare(p, 'prop', n, line);
        return;
      }

      if ((m = line.match(TIME))) { pending.push({ n, line, t0: parseFloat(m[1]), t1: parseFloat(m[2]), body: m[3] }); return; }
      loose.push({ n, line });
    });

    const ids = new Map();
    for (const a of out.actors) ids.set(a.id, 'actor');
    for (const p of out.props) ids.set(p.id, 'prop');
    const allIds = [...ids.keys()];

    for (const { n, line } of loose) {
      const first = line.split(/[\s:=]+/)[0];
      if (/^[\d.]/.test(line)) warn(n, line, 'a beat needs "start..end : who verb", e.g. "0.5..1.5 : dev walk -> db"');
      else if (ids.has(first)) warn(n, line, 'beat is missing its "start..end :" time range');
      else warn(n, line, 'unrecognised line', suggest(first, KEYWORDS));
    }

    for (const pb of pending) {
      const { n, line } = pb;
      if (!(pb.t1 > pb.t0)) { warn(n, line, `end time ${pb.t1} must be after start ${pb.t0}`); continue; }
      const toks = tokenize(pb.body);
      const head = toks[0];
      if (!head || head.t !== 'word') { warn(n, line, 'missing "who verb" after the time range'); continue; }
      let who = head.v, verb = '', rest;
      const hl = who.toLowerCase();
      if (hl === 'camera' && !ids.has(who)) { verb = 'camera'; rest = toks.slice(1); }
      else if ((hl === 'tween' || hl === 'state') && !ids.has(who)) {
        const idt = toks[1];
        if (!idt || idt.t !== 'word') { warn(n, line, `${hl} needs a target id, e.g. "${hl} api ..."`); continue; }
        verb = hl; who = idt.v; rest = toks.slice(2);
      } else {
        const vt = toks[1];
        if (!vt || vt.t !== 'word') { warn(n, line, `missing verb after "${who}"`, suggest(who, ['camera', 'tween', 'state'])); continue; }
        verb = vt.v.toLowerCase(); rest = toks.slice(2);
      }
      if (verb !== 'camera' && !ids.has(who)) { warn(n, line, `unknown actor or prop "${who}"`, suggest(who, allIds)); continue; }
      const kindOf = ids.get(who);
      if (kindOf === 'prop' && verb !== 'state' && verb !== 'tween') { warn(n, line, `prop "${who}" only accepts state or tween, not "${verb}"`, suggest(verb, ['state', 'tween'])); continue; }
      if (kindOf === 'actor' && verb === 'state') { warn(n, line, `state applies to props; "${who}" is an actor`); continue; }
      if (kindOf === 'actor' && !BUILTIN_VERBS.includes(verb) && !ACTIONS.has(verb)) {
        warn(n, line, `unknown verb "${verb}"`, suggest(verb, BUILTIN_VERBS.concat([...ACTIONS.keys()])));
        continue;
      }
      const beat = { t0: pb.t0, t1: pb.t1, actor: verb === 'camera' ? 'camera' : who, action: verb, target: '', text: '', tone: 'accent', args: {}, line: n, lineText: line };
      const freeArgs = verb === 'state' || ACTIONS.has(verb);
      for (let j = 0; j < rest.length; j++) {
        const tk = rest[j];
        if (tk.t === 'arrow') {
          const nt = rest[j + 1];
          if (!nt || nt.t !== 'word') warn(n, line, '"->" needs a target (prop id, actor id, x or x,y)');
          else { beat.target = nt.v; j++; }
        } else if (tk.t === 'str') {
          if (beat.text) warn(n, line, `extra text "${tk.v}" ignored (one quoted text per beat)`);
          else beat.text = tk.v;
        } else if (tk.t === 'paren') {
          beat.tone = (tk.v.trim().split(/[\s,]+/)[0] || 'accent').toLowerCase();
          checkTone(beat.tone, n, line);
        } else if (tk.t === 'kv') {
          beat.args[tk.k] = value(tk.v, tk.quoted);
        } else if (tk.t === 'word' && tk.v === ':') {
          continue;
        } else if (tk.t === 'word' && freeArgs && /^[a-z][\w-]*$/i.test(tk.v)) {
          beat.args[tk.v.toLowerCase()] = true;
        } else {
          warn(n, line, `unexpected "${tk.raw}" ignored`, suggest(tk.v || '', verb === 'tween' ? TWEEN_KEYS.map(k => `${k}=`) : ['->']));
        }
      }
      if (beat.target && !COORD.test(beat.target) && !ids.has(beat.target)) {
        warn(n, line, `unknown target "${beat.target}"`, suggest(beat.target, allIds));
        beat.target = '';
      }
      const keys = verb === 'tween' ? TWEEN_KEYS : verb === 'camera' ? CAMERA_KEYS : null;
      if (keys) {
        let any = false;
        for (const [k, v] of Object.entries(beat.args)) {
          if (k === 'ease') continue;
          if (!keys.includes(k)) { warn(n, line, `unknown ${verb} key "${k}"`, suggest(k, keys)); delete beat.args[k]; continue; }
          if (typeof v !== 'number') { warn(n, line, `${k} needs a number`); delete beat.args[k]; continue; }
          any = true;
        }
        if (!any) { warn(n, line, `${verb} needs at least one of ${keys.map(k => `${k}=`).join(' ')}`); continue; }
      }
      if (beat.args.ease != null && !EASES[beat.args.ease]) {
        warn(n, line, `unknown ease "${beat.args.ease}"`, suggest(String(beat.args.ease), Object.keys(EASES)));
        delete beat.args.ease;
      }
      if (beat.t1 > out.dur + 1e-6) warn(n, line, `ends at ${beat.t1}s, after dur ${out.dur}s (the tail is cut off)`);
      out.beats.push(beat);
    }
    out.warnings.sort((a, b) => a.line - b.line);
    return out;
  }

  // ---------- DSL scene compiler: a pure function of time (seek, still frames and video export stay exact) ----------
  const depthOf = z => {
    const zz = clamp(z || 0, 0, 2);
    return { s: 1 - 0.17 * zz, a: 1 - 0.24 * zz, dy: 14 * zz };
  };
  function withDepth(g, x, d, scale, opacity, fn) {
    g.save();
    g.globalAlpha *= clamp(d.a * (opacity ?? 1), 0, 1);
    g.translate(x, -d.dy);
    const k = d.s * (scale ?? 1);
    g.scale(k, k);
    g.translate(-x, 0);
    fn();
    g.restore();
  }
  const toneBubble = (pal, tone) => {
    const [fill, ink] = toneColors(pal, tone || 'accent');
    return { fill, stroke: ink, ink, tail: 0 };
  };

  function compileDSLScene(spec) {
    const props = spec.props || [], actors = spec.actors || [];
    const propById = new Map(props.map(p => [p.id, p]));
    const actorById = new Map(actors.map(a => [a.id, a]));
    const beats = (spec.beats || []).map((b, i) => Object.assign({ args: {}, text: '', target: '', tone: 'accent' }, b, { _i: i }))
      .sort((u, v) => u.t0 - v.t0 || u._i - v._i);
    const mine = id => beats.filter(b => b.actor === id && b.action !== 'camera');
    const propBeats = new Map(props.map(p => [p.id, mine(p.id)]));
    const actorBeats = new Map(actors.map(a => [a.id, mine(a.id)]));
    const camBeats = beats.filter(b => b.action === 'camera');
    const easeOf = b => EASES[b.args && b.args.ease] || E.soft;
    const topOf = p => {
      const [, h] = propBox(p.kind, p);
      if (p.kind === 'screen') return h + 22;
      if (p.kind === 'panel') return h + 26;
      if (isAssetKind(p.kind)) return assetMeta(p.kind).anchor === 'center' ? h : h * 56 / 64;
      if (PROP_KINDS.has(p.kind) || SHAPES[p.kind]) return h;
      return LEGACY_TOP[p.kind] || 44;
    };

    function propGeom(p, T) {
      const v = { x: p.x, y: p.y || 0, z: p.z || 0, scale: 1, opacity: 1, rot: 0 };
      for (const b of propBeats.get(p.id) || []) {
        if (T < b.t0) break;
        if (b.action !== 'tween') continue;
        const k = T >= b.t1 ? 1 : easeOf(b)(seg(T, b.t0, b.t1));
        for (const key of TWEEN_KEYS) if (typeof b.args[key] === 'number') v[key] = lerp(v[key], b.args[key], k);
      }
      return v;
    }

    // Where a target is: { x, y } to walk to, plus px/py/top of the thing itself for pointing and tossing
    function resolveTarget(tgt, fromX, T, depth) {
      if (!tgt) return null;
      const m = COORD.exec(tgt);
      if (m) {
        const y = m[2] != null ? Math.max(0, parseFloat(m[2])) : null;
        return { x: parseFloat(m[1]), y, px: parseFloat(m[1]), py: y || 0, top: 60 };
      }
      const p = propById.get(tgt);
      if (p) {
        const g = propGeom(p, T);
        const top = topOf(p);
        if (p.kind === 'platform') return { x: g.x, y: g.y + top, px: g.x, py: g.y, top, prop: p };
        const half = SHAPES[p.kind] || PROP_KINDS.has(p.kind) || isAssetKind(p.kind) ? Math.max(38, propBox(p.kind, p)[0] / 2 + 14) : 38;
        return { x: g.x + (g.x > fromX ? -half : half), y: g.y, px: g.x, py: g.y, top, prop: p };
      }
      const o = actorById.get(tgt);
      if (o) {
        const pos = depth > 2 ? { x: o.x, y: o.y || 0 } : evalActor(o, T, true, depth + 1);
        return { x: pos.x + (pos.x > fromX ? -34 : 34), y: pos.y, px: pos.x, py: pos.y, top: 96, actor: o };
      }
      return null;
    }

    let actorList = null; // actor beats + "receive" hand-offs, built once place targets are known
    // place: fills the named prop (or hands the item to a named actor); with no target, the nearest prop
    const placeEvents = [];
    for (const a of actors) {
      for (const b of actorBeats.get(a.id)) {
        if (b.action !== 'place') continue;
        let prop = null, actor = null;
        if (b.target && propById.has(b.target)) prop = b.target;
        else if (b.target && actorById.has(b.target)) actor = b.target;
        else if (!b.target && props.length) {
          const ax = evalActor(a, b.t0, true, 0).x;
          let bd = Infinity;
          for (const p of props) {
            const d = Math.abs(propGeom(p, b.t0).x - ax);
            if (d < bd) { bd = d; prop = p.id; }
          }
        }
        b._prop = prop;
        b._actor = actor;
        placeEvents.push({ t: lerp(b.t0, b.t1, 0.65), prop, actor, from: a, beat: b, item: null });
      }
    }
    const itemOf = ev => {
      if (ev.item == null) {
        ev.item = '';
        ev.item = ev.beat.text || evalActor(ev.from, ev.beat.t0 - 1e-4, false, 0).carry || 'ok';
      }
      return ev.item;
    };
    actorList = new Map(actors.map(a => {
      const rec = placeEvents.filter(e => e.actor === a.id).map(e => ({ t0: e.t, t1: e.t, action: 'receive', ev: e, args: {}, text: '' }));
      return [a.id, actorBeats.get(a.id).concat(rec).sort((u, v) => u.t0 - v.t0)];
    }));

    function evalActor(a, T, posOnly, depth, env) {
      const pal = (env && env.pal) || C;
      let x = a.x, y = a.y || 0, z = a.z || 0, sx = a.face || 1, pose = REST, carry = '', scale = 1, opacity = 1;
      let seated = false, ws = null, waveK = 0, poseSet = false, bub = null;
      const size = a.size || 1;
      const fx = [], draws = [];
      for (const b of (actorList && actorList.get(a.id)) || actorBeats.get(a.id) || []) {
        if (T < b.t0) break;
        const done = T >= b.t1;
        const k = seg(T, b.t0, b.t1), arc = Math.sin(k * Math.PI);
        const act = b.action;
        if (act === 'walk') {
          const d = resolveTarget(b.target, x, b.t1, depth) || { x, y: null };
          const dy = d.y == null ? y : d.y;
          if (done) {
            if (d.x !== x) sx = d.x > x ? 1 : -1;
            x = d.x; y = dy;
          } else {
            ws = walkSeg(T, b.t0, b.t1, x, d.x, undefined, b.args.ease ? easeOf(b) : undefined);
            if (d.x !== x) sx = ws.dir;
            y = lerp(y, dy, ws.k);
            x = ws.x;
            pose = carry ? CARRY : REST;
            poseSet = true;
          }
        } else if (act === 'tween') {
          const kk = done ? 1 : easeOf(b)(k);
          if (typeof b.args.x === 'number') x = lerp(x, b.args.x, kk);
          if (typeof b.args.y === 'number') y = Math.max(0, lerp(y, b.args.y, kk));
          if (typeof b.args.z === 'number') z = lerp(z, b.args.z, kk);
          if (typeof b.args.scale === 'number') scale = lerp(scale, b.args.scale, kk);
          if (typeof b.args.opacity === 'number') opacity = lerp(opacity, b.args.opacity, kk);
        }
        if (posOnly) continue;
        const custom = !STATEFUL.has(act) && ACTIONS.get(act);
        const tg = b.target ? resolveTarget(b.target, x, b.t0, depth) : null;
        const face = () => { if (tg) { const tx = tg.px ?? tg.x; if (tx !== x) sx = tx > x ? 1 : -1; } };
        if (custom) {
          face();
          if (!done) {
            const ctx = { R: VZ.motionRig, pal, T, t: env ? env.t : 0, k, arc, text: b.text, tone: b.tone, args: b.args, target: tg, actor: { id: a.id, x, y, sx, size } };
            if (typeof custom.pose === 'function') {
              const ps = custom.pose(k, ctx);
              if (ps) { pose = P(ps); poseSet = true; }
            } else if (custom.pose) { pose = mix(REST, custom.pose, arc); poseSet = true; }
            if (typeof custom.draw === 'function') draws.push({ fn: custom.draw, k, ctx });
          }
        } else if (act === 'receive') {
          carry = itemOf(b.ev);
        } else if (act === 'grab') {
          face();
          if (done) carry = b.text || '#1';
          else {
            pose = mix(REST, REACH, arc); poseSet = true;
            if (k > 0.5) carry = b.text || '#1';
          }
        } else if (act === 'place') {
          const ptx = b._prop ? propGeom(propById.get(b._prop), b.t0).x : b._actor ? evalActor(actorById.get(b._actor), b.t0, true, depth + 1).x : null;
          if (ptx != null && ptx !== x) sx = ptx > x ? 1 : -1;
          if (done) carry = '';
          else {
            pose = mix(CARRY, REACH, k); poseSet = true;
            if (k > 0.65) carry = '';
            const xx = x + sx * 22, yy = -88 * size - y;
            fx.push(g => sparks(g, xx, yy, k, 15, 5, pal.greenInk));
          }
        } else if (act === 'toss') {
          face();
          if (!done) {
            pose = mix(REST, POINT, arc); poseSet = true;
            const tx = tg ? tg.px ?? tg.x : x + sx * 140;
            const ty = tg ? -((tg.py || 0) + (tg.top || 60) * 0.7) : -70;
            const from = [x + sx * 22, -84 * size - y];
            const kp = seg(k, 0.2, 1);
            fx.push(g => plane(g, from, [tx, ty], kp, 42, 1.05));
            if (b.text && k > 0.55) {
              const kb = Math.sin(seg(k, 0.55, 1) * Math.PI);
              const by = tg ? -((tg.py || 0) + (tg.top || 60)) - 10 : ty - 20;
              fx.push(g => bubble(g, tx, by, b.text, kb, toneBubble(pal, b.tone)));
            }
          }
        } else if (act === 'point') {
          face();
          if (!done) {
            pose = mix(REST, POINT, arc); poseSet = true;
            if (tg) {
              const tx = tg.px ?? tg.x, ty = -((tg.py || 0) + (tg.top || 60) * 0.6);
              const ka = E.soft(seg(k, 0.12, 0.5)) * (1 - E.soft(seg(k, 0.82, 1)));
              const [, ink] = toneColors(pal, b.tone);
              const x0 = x + sx * 38 * size, y0 = -98 * size - y, x1 = tx - sx * 26;
              if (Math.abs(x1 - x0) > 20) fx.push(g => { g.save(); g.globalAlpha *= ka; arrow(g, [[x0, y0], [x1, ty]], { k: ka, lw: 1.5, col: ink, head: 6 }); g.restore(); });
            }
          }
        } else if (act === 'type') {
          if (!done) {
            pose = mix(REST, Math.sin(T * 24) > 0 ? TYPE_A : TYPE_B, Math.min(1, k * 6, (1 - k) * 6)); poseSet = true;
            if (!b.text) {
              const xx = x + sx * (pose.hF[0] + 6) * FS * size, yy = pose.hF[1] * FS * size - y - 10;
              fx.push(g => floatText(g, '{ }', xx, yy, (k * 2) % 1, pal.accent, 11));
            }
          }
        } else if (act === 'think') {
          if (!done) {
            pose = mix(REST, CHIN, arc); poseSet = true;
            if (!b.text) {
              const hx = x + sx * 10, hy = -124 * size - y;
              fx.push(g => {
                for (let i = 0; i < 3; i++) {
                  const ki = clamp(arc * 3 - i, 0, 1);
                  if (ki <= 0) continue;
                  circle(g, hx + sx * i * 7, hy - i * 7, (1.8 + i * 1.3) * ki);
                  inkFill(g, pal.paper, 1.2, pal.muted);
                }
              });
            }
          }
        } else if (act === 'shrug') {
          if (!done) { pose = mix(REST, SHRUG, arc); poseSet = true; }
        } else if (act === 'celebrate' || act === 'cheer') {
          if (!done) { pose = mix(REST, CELEBRATE, E.back(Math.min(1, k * 2)) * (1 - E.soft(Math.max(0, (k - 0.78) / 0.22)))); poseSet = true; }
        } else if (act === 'wave') {
          if (!done) waveK = clamp(Math.min(k * 5, (1 - k) * 5), 0, 1);
        } else if (act === 'sit') {
          seated = true;
          if (!done) { pose = mix(REST, SIT, E.soft(Math.min(1, k * 1.5))); poseSet = true; }
        } else if (act === 'stand') {
          if (done) seated = false;
          else { pose = mix(SIT, REST, E.soft(k)); poseSet = true; seated = true; }
        }
        if (!done && b.text && !NO_BUBBLE.has(act) && !(custom && custom.bubble === false)) bub = { text: b.text, tone: b.tone, k: arc };
      }
      if (posOnly) return { x, y, z };
      if (!poseSet && seated) pose = SIT;
      if (ws) pose = applyWalk(pose, ws, sx, !carry);
      return { x, y, z, sx, pose, carry, scale, opacity, seated, waveK, fx, draws, bub };
    }

    function propState(p, T, on) {
      const st = Object.assign({}, p.state0 || {});
      if (!on) return st;
      for (const b of propBeats.get(p.id) || []) {
        if (T < b.t0) break;
        if (b.action !== 'state' || (T >= b.t1 && !b.args.keep)) continue;
        for (const [k, v] of Object.entries(b.args)) if (k !== 'keep' && k !== 'ease') st[k] = v;
      }
      for (const ev of placeEvents) if (ev.prop === p.id && T >= ev.t) { st.filled = true; st.item = itemOf(ev); }
      return st;
    }

    // World extent above the ground so elevated things fit (presets keep the classic 190)
    let maxY = 0;
    for (const p of props) maxY = Math.max(maxY, (p.y || 0) + topOf(p) + 40 - 150);
    for (const a of actors) maxY = Math.max(maxY, (a.y || 0) + 150 * (a.size || 1) - 150);
    for (const b of beats) {
      if (b.action === 'tween' && typeof b.args.y === 'number') maxY = Math.max(maxY, b.args.y);
      const m = b.target && COORD.exec(b.target);
      if (m && m[2] != null) maxY = Math.max(maxY, parseFloat(m[2]));
    }
    const top = Math.max(GY, 150 + maxY + 40);

    return {
      dur: spec.dur || 6,
      width: spec.width || 460,
      top,
      label: spec.label || 'Animated declarative scene',
      // Pure world snapshot at time T (debugging, tests, custom overlays)
      stateAt(T) {
        const out = { props: {}, actors: {}, camera: this.camera({ on: true, T }) || { zoom: 1, x: 0, y: 0 } };
        for (const p of props) out.props[p.id] = Object.assign(propGeom(p, T), { state: propState(p, T, true) });
        for (const a of actors) {
          const st = evalActor(a, T, false, 0, { pal: C, t: 0 });
          out.actors[a.id] = { x: st.x, y: st.y, z: st.z, sx: st.sx, carry: st.carry, seated: st.seated, scale: st.scale, opacity: st.opacity, bubble: st.bub ? st.bub.text : '' };
        }
        return out;
      },
      camera(S) {
        if (!S.on || !camBeats.length) return null;
        const v = { zoom: 1, x: 0, y: 0 };
        for (const b of camBeats) {
          if (S.T < b.t0) break;
          const k = S.T >= b.t1 ? 1 : easeOf(b)(seg(S.T, b.t0, b.t1));
          for (const key of CAMERA_KEYS) if (typeof b.args[key] === 'number') v[key] = lerp(v[key], b.args[key], k);
        }
        v.zoom = clamp(v.zoom, 0.25, 6);
        return v;
      },
      draw(g, S) {
        const { C: pal, on, t, wave: wk, wt } = S;
        const T = on ? S.T : -1;
        const env = { pal, t };
        const items = [];
        for (const p of props) { const geo = propGeom(p, T); items.push({ z: geo.z, order: 0, p, geo }); }
        for (const a of actors) {
          const st = on ? evalActor(a, T, false, 0, env)
            : { x: a.x, y: a.y || 0, z: a.z || 0, sx: a.face || 1, pose: mix(REST, CHIN, pulse(t, 5.6, 1.8, 1.8)), carry: '', scale: 1, opacity: 1, seated: false, waveK: 0, fx: [], draws: [], bub: null };
          items.push({ z: st.z, order: 1, a, st });
        }
        items.sort((u, v) => v.z - u.z || u.order - v.order);

        const lanes = [...new Set(items.map(i => clamp(i.z, 0, 2)).filter(z => z > 0.05))];
        for (const z of lanes) {
          const d = depthOf(z);
          g.save();
          g.globalAlpha *= 0.5;
          wline(g, [[-(spec.width || 460) / 2 - 30, -d.dy], [(spec.width || 460) / 2 + 30, -d.dy]], 1.1, pal.faint, 0.6, z * 31);
          g.restore();
        }

        const post = [];
        for (const it of items) {
          const d = depthOf(it.z);
          if (it.p) {
            const { p, geo } = it;
            const st = propState(p, T, on);
            const top = topOf(p);
            withDepth(g, geo.x, d, geo.scale, geo.opacity, () => {
              if (geo.y > 0) {
                g.save(); g.translate(geo.x, 0);
                pedestal(g, pal, Math.max(30, Math.min(propBox(p.kind, p)[0] * 0.8, 90)), geo.y);
                g.restore();
              }
              g.save();
              g.translate(geo.x, -geo.y);
              if (geo.rot) { g.translate(0, -top / 2); g.rotate((geo.rot * Math.PI) / 180); g.translate(0, top / 2); }
              drawProp(g, pal, p.kind, 0, '', p.tone, st, { icon: p.icon, src: p.src, color: p.color, w: p.w, h: p.h, size: p.size, T: S.T, t, attrs: p.attrs });
              g.restore();
              if (p.label) {
                g.font = `600 10px ${pal.sans}`;
                g.fillStyle = pal.muted;
                g.textAlign = 'center';
                g.textBaseline = 'alphabetic';
                g.fillText(fitText(g, p.label, Math.max(110, propBox(p.kind, p)[0] + 30)), geo.x, 15);
              }
            });
            if (on) {
              for (const b of propBeats.get(p.id) || []) {
                if (b.action !== 'state' || !b.text || T < b.t0 || T >= b.t1) continue;
                const kb = Math.sin(seg(T, b.t0, b.t1) * Math.PI);
                post.push(() => withDepth(g, geo.x, d, geo.scale, geo.opacity, () => bubble(g, geo.x, -(geo.y + top) - 16, b.text, kb, toneBubble(pal, b.tone))));
              }
            }
            continue;
          }
          const { a, st } = it;
          const size = a.size || 1;
          const [, fg] = toneColors(pal, a.tone);
          const pose = breathe(st.pose, t);
          withDepth(g, st.x, d, st.scale, st.opacity, () => {
            if (st.y > 0.5) {
              const onPlatform = props.some(p => {
                if (p.kind !== 'platform') return false;
                const pg = propGeom(p, T);
                return Math.abs(pg.x - st.x) <= propBox(p.kind, p)[0] / 2 + 2 && Math.abs(pg.y + topOf(p) - st.y) < 3;
              });
              if (!onPlatform) {
                g.fillStyle = pal.dark ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.08)';
                g.beginPath();
                g.ellipse(st.x, 1.5, 14, 2.4, 0, 0, TAU);
                g.fill();
                rr(g, st.x - 17, -st.y + 0.5, 34, 5, 2);
                inkFill(g, pal.wood, 1.3);
              }
            }
            if (st.seated) {
              const sxp = st.x - st.sx * 6 * size, sy = -st.y - 31 * size;
              ln(g, sxp - 8, sy + 4, sxp - 10, -st.y, 1.8);
              ln(g, sxp + 8, sy + 4, sxp + 10, -st.y, 1.8);
              rr(g, sxp - 13, sy, 26, 5, 2);
              inkFill(g, pal.wood, 1.4);
            }
            const carry = st.carry;
            const J = fig(g, pose, st.x, -st.y, {
              s: FS * size, sx: st.sx, wave: st.waveK || wk, wt: st.waveK ? S.T : wt, hat: a.hat, label: '',
              labelColor: a.color || fg, ink: a.color || undefined, far: a.color ? mixColor(a.color, pal.paper, 0.5, pal.far) : undefined,
              bot: a.bot ? { col: a.color || fg, dark: pal.ink, glow: on ? 0.85 : 0.3, blink: pulse(t, 4.3, 1.2, 0.14) > 0.5 } : null,
              held: carry ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, carry, 'warn')) : null,
            });
            for (const dr of st.draws) {
              try { dr.fn(g, Object.assign(dr.ctx, { J }), dr.k); } catch (err) { console.warn('[vz-motion] action draw threw', err); }
            }
          });
          for (const f of st.fx) post.push(() => withDepth(g, st.x, d, 1, st.opacity, () => f(g)));
          if (st.bub) {
            const bb = st.bub;
            post.push(() => withDepth(g, st.x, d, st.scale, st.opacity, () => bubble(g, st.x, -124 * size - st.y, bb.text, bb.k, toneBubble(pal, bb.tone))));
          }
        }
        // Actor name tags share the row under the floor; spread neighbours apart instead of stacking them
        const tags = [];
        g.font = `700 10px ${pal.sans}`;
        for (const it of items) {
          if (!it.a || !it.a.label) continue;
          const txt = fitText(g, it.a.label, 120);
          const w = g.measureText(txt).width + 10;
          tags.push({ x: it.st.x, w, txt, col: it.a.color || toneColors(pal, it.a.tone)[1], alpha: depthOf(it.z).a * (it.st.opacity ?? 1) });
        }
        tags.sort((u, v) => u.x - v.x);
        for (let pass = 0; pass < 6; pass++) {
          for (let i = 1; i < tags.length; i++) {
            const A = tags[i - 1], B = tags[i];
            const over = A.x + A.w / 2 + 4 - (B.x - B.w / 2);
            if (over > 0) { A.x -= over / 2; B.x += over / 2; }
          }
        }
        const half = (spec.width || 460) / 2 + 6;
        let edge = -half;
        for (const tg of tags) { tg.x = Math.max(tg.x, edge + tg.w / 2); edge = tg.x + tg.w / 2 + 4; }
        edge = half;
        for (let i = tags.length - 1; i >= 0; i--) { const tg = tags[i]; tg.x = Math.min(tg.x, edge - tg.w / 2); edge = tg.x - tg.w / 2 - 4; }
        for (const tg of tags) {
          g.save();
          g.globalAlpha *= clamp(tg.alpha, 0.35, 1);
          rr(g, tg.x - tg.w / 2, 20, tg.w, 14, 4);
          g.fillStyle = pal.floor;
          g.fill();
          g.fillStyle = tg.col;
          g.textAlign = 'center';
          g.textBaseline = 'alphabetic';
          g.fillText(tg.txt, tg.x, 30.5);
          g.restore();
        }
        for (const f of post) f();
      },
    };
  }

  // ---------- Open Extension API (compatible with stick-scene RIG + VizBox) ----------
  const REGISTRY = new Map(Object.entries(PRESETS));
  VZ.registerMotion = (name, def) => { REGISTRY.set(String(name).toLowerCase(), def); refreshLive(); return VZ; };
  VZ.registerMotionProp = (kind, fn) => {
    const key = String(kind || '').toLowerCase().trim();
    if (!/^[a-z][\w-]*$/.test(key) || typeof fn !== 'function') {
      console.warn('[vz-motion] registerMotionProp(kind, fn) needs a word kind and a draw function');
      return VZ;
    }
    PROP_KINDS.set(key, fn);
    refreshLive();
    return VZ;
  };
  VZ.registerMotionAction = (name, def) => {
    const key = String(name || '').toLowerCase().trim();
    if (!/^[a-z][\w-]*$/.test(key)) { console.warn('[vz-motion] registerMotionAction(name, def) needs a word name'); return VZ; }
    if (STATEFUL.has(key) || key === 'camera') { console.warn(`[vz-motion] "${key}" is a built-in stateful verb and cannot be replaced`); return VZ; }
    const d = typeof def === 'function' ? { draw: def } : Object.assign({}, def || {});
    if (d.pose && typeof d.pose === 'object') d.pose = P(d.pose);
    ACTIONS.set(key, d);
    refreshLive();
    return VZ;
  };
  ['registerMotion', 'registerMotionProp', 'registerMotionAction'].forEach(n => {
    const q = VZ.__pending && VZ.__pending[n];
    if (q) q.splice(0).forEach(a => VZ[n](...a));
  });
  VZ.motionRig = {
    C, H, GY, FS, TAU, BASE, PK, E, EASES, WOB, STRIDE,
    lerp, L2, clamp, seg, wob, hash,
    P, mix, seq, nseq, shift, breathe, legs, walkSeg, footCycle, applyWalk,
    ik, reach, fig, drawFig: fig, frontArm, arrow, arrowHead, arcArrow, toLocal, lp, sxv, wave, hatShape,
    inkFill, rr, ln, circle, wline, text, tw, partial, arcPt, sparks, strokePath,
    inWorld, held, pulse, pill, bubble, tickBadge, plane, win, term, pole, floatText,
    drawProp, drawItemCard, drawIcon, getImage, placeholder, pedestal, fitText, wrapText,
    toneColors, readPalette, mixColor, parseColor, SHAPES,
    POSES, REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE,
    props: PROP_KINDS, actions: ACTIONS, scenes: REGISTRY, verbs: BUILTIN_VERBS,
  };
  VZ.parseMotionDSL = parseMotionDSL;
  VZ.compileMotionDSL = src => compileDSLScene(typeof src === 'string' ? parseMotionDSL(src) : src);

  // Asset props are checked once their asset has loaded (built-in packs load lazily), so these warnings arrive async:
  // a ref that resolves to nothing, and state names the item does not define (listing the ones it does).
  const ASSET_OVERLAY_KEYS = ['hot', 'busy', 'count', 'filled', 'item', 'lit', 'off', 'keep', 'ease', 'state'];
  async function checkMotionAssets(spec) {
    const out = [];
    const props = (spec && spec.props || []).filter(p => p.asset);
    await Promise.all(props.map(async p => {
      const meta = assetMeta(p.asset);
      if (meta.promise) await meta.promise;
      if (!meta.ok) {
        let hint = '';
        const m = /^pack:([^/]+)\//.exec(p.asset);
        const assets = window.VZ && window.VZ.assets;
        if (m && assets && typeof assets.list === 'function') {
          try { hint = suggest(p.asset, (await assets.list(`pack:${m[1]}`)).map(r => r.ref)); } catch { hint = ''; }
        }
        out.push(makeWarning(p.line, p.lineText || `prop ${p.id}`, `asset "${p.asset}" not found; a placeholder is drawn`, hint));
        return;
      }
      const avail = meta.states.length ? `available states: ${meta.states.join(', ')}` : 'this item has no states';
      const check = (names, line, text) => {
        for (const name of names) {
          if (meta.states.includes(name) || ASSET_OVERLAY_KEYS.includes(name)) continue;
          out.push(makeWarning(line, text, `unknown state "${name}" for ${p.asset} (${avail})`, suggest(name, meta.states)));
        }
      };
      const own = st => Object.entries(st || {}).flatMap(([k, v]) => (k === 'state' && typeof v === 'string' ? [v] : [k]));
      check(own(p.state0), p.line, p.lineText || `prop ${p.id}`);
      for (const b of spec.beats || []) {
        if (b.actor === p.id && b.action === 'state') check(own(b.args), b.line, b.lineText || `state ${p.id}`);
      }
    }));
    return out.sort((a, b) => a.line - b.line);
  }
  VZ.checkMotionAssets = src => checkMotionAssets(typeof src === 'string' ? parseMotionDSL(src) : src);

  // ---------- <vz-motion> Custom Element ----------
  const REP_U = 0.52; // representative still frame (reduced motion, play="none")
  const PLAY_MODES = ['view', 'click', 'hover', 'loop', 'idle', 'none'];

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  class VzMotion extends HTMLElement {
    connectedCallback() {
      if (!this._built) { this._built = true; this._build(); }
      if (this._api) this._api.start();
    }

    disconnectedCallback() {
      if (this._api) this._api.stop();
    }

    seek(sec) { if (this._api) this._api.seek(sec); }
    play() { if (this._api) this._api.play(); }
    pause() { if (this._api) this._api.pause(); }
    replay() { if (this._api) this._api.replay(); }
    get duration() { return this._api ? this._api.duration() : 0; }
    get currentTime() { return this._api ? this._api.time() : 0; }

    _build() {
      const preset = (this.getAttribute('preset') || this.getAttribute('scene') || '').trim().toLowerCase();
      let raw = '';
      try { raw = VZ.payload(this).text; } catch (err) { return VZ.fail(this, `vz-motion: ${err.message}`); }

      const playAttr = (this.getAttribute('play') || 'view').trim().toLowerCase();
      const tAttr = this.getAttribute('t');
      const stillT = tAttr != null && tAttr.trim() !== '' && Number.isFinite(Number(tAttr)) ? Number(tAttr) : null;
      const isStatic = playAttr === 'none' || stillT != null;
      const playMode = isStatic ? 'none' : playAttr;

      let warnings = [];
      let lastSpec = null, checkGen = 0;
      const resolve = () => {
        warnings = [];
        lastSpec = null;
        let out = null;
        if (preset && REGISTRY.has(preset)) out = REGISTRY.get(preset);
        else if (raw.trim()) {
          const spec = parseMotionDSL(raw);
          lastSpec = spec;
          warnings = spec.warnings.slice();
          if (preset) warnings.unshift(makeWarning(0, `preset="${preset}"`, 'unknown preset; rendering the DSL instead', suggest(preset, [...REGISTRY.keys()])));
          out = spec.actors.length || spec.props.length ? compileDSLScene(spec) : null;
        } else {
          if (preset) warnings.push(makeWarning(0, `preset="${preset}"`, 'unknown preset; showing "cache"', suggest(preset, [...REGISTRY.keys()])));
          out = REGISTRY.get('cache');
        }
        if (!PLAY_MODES.includes(playAttr)) warnings.unshift(makeWarning(0, `play="${playAttr}"`, `unknown play mode (use ${PLAY_MODES.join('|')})`, suggest(playAttr, PLAY_MODES)));
        if (tAttr != null && stillT == null) warnings.unshift(makeWarning(0, `t="${tAttr}"`, 't needs a number of seconds'));
        return out;
      };

      const warnBox = document.createElement('details');
      warnBox.className = 'vz-dsl-warn';
      const logged = new Set();
      const renderWarnings = () => {
        warnBox.replaceChildren();
        warnBox.hidden = !warnings.length;
        for (const w of warnings) {
          if (!logged.has(w.message)) { logged.add(w.message); console.warn('[vz-motion]', w.message); }
        }
        if (!warnings.length) return;
        const sum = document.createElement('summary');
        sum.textContent = `${warnings.length} motion DSL warning${warnings.length > 1 ? 's' : ''}`;
        const ul = document.createElement('ul');
        for (const w of warnings) ul.append(Object.assign(document.createElement('li'), { textContent: w.message }));
        warnBox.append(sum, ul);
      };
      // Asset props report missing assets and unknown state names once their pack has loaded.
      const checkAssets = () => {
        const spec = lastSpec, gen = ++checkGen;
        if (!spec || !spec.props.some(p => p.asset)) return;
        checkMotionAssets(spec).then(extra => {
          if (gen !== checkGen || !extra.length) return;
          warnings = warnings.concat(extra).sort((a, b) => a.line - b.line);
          renderWarnings();
        }, () => {});
      };

      let def = resolve();
      if (!def) {
        VZ.fail(this, 'vz-motion: provide preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" or actor/prop DSL');
        renderWarnings();
        if (warnings.length) this.append(warnBox);
        return;
      }

      const height = Math.max(170, parseInt(this.getAttribute('height'), 10) || 235);
      const caption = this.getAttribute('caption') || '';
      const noFloor = this.hasAttribute('no-floor');
      const noFrame = this.hasAttribute('no-frame');
      const labelOf = () => this.getAttribute('label') || def.label || 'Animated scene';

      const stage = document.createElement('div');
      stage.className = `vzmo-stage${noFrame ? ' no-frame' : ''}`;
      stage.style.height = `${height}px`;
      stage.tabIndex = 0;
      stage.setAttribute('role', 'group');
      stage.setAttribute('aria-roledescription', 'animation');
      stage.setAttribute('aria-keyshortcuts', 'Space Enter ArrowLeft ArrowRight');

      const canvas = document.createElement('canvas');
      canvas.className = 'vzmo-canvas';
      canvas.setAttribute('role', 'img');
      stage.append(canvas);
      const setLabels = () => {
        canvas.setAttribute('aria-label', labelOf());
        stage.setAttribute('aria-label', `${labelOf()} (Space: play or pause, arrow keys: seek)`);
      };
      setLabels();

      if (this.getAttribute('title')) {
        const badge = document.createElement('span');
        badge.className = 'vzmo-pill';
        badge.textContent = this.getAttribute('title');
        stage.append(badge);
      }

      const bar = document.createElement('div');
      bar.className = 'vzmo-bar';
      bar.innerHTML = '<button type="button" class="vz-btn sm" data-a="toggle">Pause</button>'
        + '<button type="button" class="vz-btn sm" data-a="replay">Replay</button>'
        + '<input type="range" class="vzmo-scrub" min="0" max="1000" step="1" value="0" aria-label="Timeline position">'
        + '<button type="button" class="vz-btn sm" data-a="png">PNG</button>'
        + '<button type="button" class="vz-btn sm" data-a="webm" hidden>WebM</button>';
      stage.append(bar);
      const toggleBtn = bar.querySelector('[data-a="toggle"]');
      const replayBtn = bar.querySelector('[data-a="replay"]');
      const scrub = bar.querySelector('.vzmo-scrub');
      const webmBtn = bar.querySelector('[data-a="webm"]');
      if (isStatic) { toggleBtn.remove(); replayBtn.remove(); }

      const parts = [stage, warnBox];
      if (caption) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzmo-cap', textContent: caption }));
      this.replaceChildren(...parts);
      renderWarnings();
      checkAssets();

      const ctx = canvas.getContext('2d');
      const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      let reduced = !!(mq && mq.matches);
      let pal = readPalette(this);
      let raf = 0, visible = false, lastTs = 0;
      let t = 0, u = 0, playing = false, paused = isStatic, scrubbed = false, since = 99, playedOnce = false;
      let waveT = -1, recording = false;
      let io = null, ro = null;
      const WAVE_DUR = 1.25;
      const dur = () => def.dur || 6;

      const settleStill = () => {
        playing = false;
        scrubbed = true;
        u = stillT != null ? clamp(stillT / dur(), 0, 1) : REP_U;
      };
      if (isStatic || reduced) settleStill();
      else if (playMode === 'loop') playing = true;

      const animating = () => recording || (!paused && !isStatic && (playing || waveT >= 0 || !reduced));

      const renderFrame = () => {
        const rect = stage.getBoundingClientRect();
        const cw = Math.max(260, Math.round(rect.width || 600));
        const ch = Math.max(170, Math.round(rect.height || height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }
        Object.assign(C, pal);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);

        const worldW = def.width || 460;
        const worldH = Math.max(GY, def.top || GY) + (H - GY);
        const Sscale = Math.min((cw - 24) / worldW, ch / worldH);
        const gy = ch - (H - GY) * Sscale;

        const w = playing ? E.sm(seg(u, 0, 0.07)) * E.sm(1 - seg(u, 0.93, 1)) : 0;
        const wk = waveT >= 0 ? E.soft(seg(waveT, 0, 0.25)) * (1 - E.soft(seg(waveT, WAVE_DUR - 0.3, WAVE_DUR))) : 0;
        settle = playing ? 1 : E.sm(clamp(since / 0.8, 0, 1));
        const S = { t, on: playing || scrubbed || recording, u, T: u * dur(), w, since, wave: wk, wt: waveT, C: pal };
        const cam = typeof def.camera === 'function' ? def.camera(S) : null;
        const FOCUS = 0; // camera (x, y) = the world point kept at the floor centre; zoom alone never moves the floor
        const groundY = cam ? gy + (cam.zoom * (FOCUS + cam.y) - FOCUS) * Sscale : gy;

        if (!noFloor && groundY < ch) {
          ctx.fillStyle = pal.floor;
          ctx.fillRect(0, groundY, cw, ch - groundY);
          // Hand-wobbled ground line (stick-scene signature)
          ctx.save();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 2.0 * Math.min(1.15, Math.max(0.75, Sscale));
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          const step = 6;
          for (let x = -step; x <= cw + step; x += step) {
            const yy = groundY + wob(x / 6) * Math.max(0.75, Sscale);
            if (x === -step) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
          }
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(cw / 2, gy);
        ctx.scale(Sscale, Sscale);
        if (cam) {
          ctx.translate(0, -FOCUS);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-cam.x, FOCUS + cam.y);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        try {
          def.draw(ctx, S, VZ.motionRig);
        } catch (err) {
          console.error('[vz-motion] draw failed', err);
        }
        settle = 1;
        ctx.restore();
      };

      const sync = () => {
        const anim = animating();
        toggleBtn.textContent = anim ? 'Pause' : 'Play';
        toggleBtn.setAttribute('aria-label', anim ? 'Pause animation' : 'Play animation');
        scrub.value = String(Math.round(u * 1000));
        scrub.setAttribute('aria-valuetext', `${(u * dur()).toFixed(1)} of ${dur().toFixed(1)} seconds`);
        stage.classList.toggle('is-paused', paused || (!playing && playedOnce));
      };

      const tick = ts => {
        raf = 0;
        if ((!visible && !recording) || !animating()) return;
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        if (!reduced) t += dt;
        if (waveT >= 0) {
          waveT += dt;
          if (waveT > WAVE_DUR) { waveT = -1; if (playMode === 'loop') { u = 0; playing = true; } }
        } else if (playing) {
          u += dt / dur();
          if (u >= 1) {
            if (playMode === 'loop' || recording) u -= 1;
            else {
              u = 0; playing = false; since = 0;
              if (reduced) settleStill();
              sync();
            }
          }
        } else {
          since += dt;
        }
        renderFrame();
        scrub.value = String(Math.round(u * 1000));
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (!raf && (visible || recording) && animating()) { lastTs = 0; raf = requestAnimationFrame(tick); }
      };
      const stopLoop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

      const play = () => {
        if (isStatic) return;
        paused = false;
        if (!playing) {
          if (!scrubbed || u >= 0.999) u = 0;
          playing = true;
        }
        scrubbed = false; since = 99; playedOnce = true;
        sync(); renderFrame(); startLoop();
      };
      const pause = () => { paused = true; stopLoop(); sync(); renderFrame(); };
      const replay = () => {
        if (isStatic) return;
        paused = false; u = 0; playing = true; scrubbed = false; waveT = -1; since = 99; playedOnce = true;
        sync(); renderFrame(); startLoop();
      };
      const seek = sec => {
        u = clamp((Number(sec) || 0) / dur(), 0, 1);
        scrubbed = true; playing = false; paused = true;
        stopLoop(); sync(); renderFrame();
      };

      const pickMime = () => {
        if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
        return ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
      };
      if (!pickMime()) webmBtn.remove();
      const fileBase = `vizbox-motion-${preset || 'scene'}`;
      const record = () => {
        const mime = pickMime();
        if (!mime || recording) return;
        let stream, rec;
        try {
          stream = canvas.captureStream(30);
          rec = new MediaRecorder(stream, { mimeType: mime });
        } catch {
          VZ.toast('WebM recording is not available in this browser');
          return;
        }
        const chunks = [];
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          recording = false;
          stream.getTracks().forEach(tr => tr.stop());
          webmBtn.disabled = false;
          webmBtn.textContent = 'WebM';
          if (isStatic || reduced) settleStill();
          else if (playMode !== 'loop') { playing = false; u = 0; since = 0; }
          sync(); renderFrame();
          if (!chunks.length) { VZ.toast('WebM recording produced no data'); return; }
          download(new Blob(chunks, { type: 'video/webm' }), `${fileBase}.webm`);
          VZ.toast('Motion WebM downloaded (one full loop)');
        };
        recording = true;
        webmBtn.disabled = true;
        webmBtn.textContent = 'Recording…';
        u = 0; playing = true; scrubbed = false; since = 99;
        stopLoop();
        renderFrame();
        rec.start(250);
        lastTs = 0;
        raf = requestAnimationFrame(tick);
        setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, dur() * 1000 + 250);
      };

      stage.addEventListener('click', e => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'png') {
          e.stopPropagation();
          renderFrame();
          canvas.toBlob(b => {
            if (!b) return;
            download(b, `${fileBase}.png`);
            VZ.toast('Motion snapshot PNG downloaded');
          });
          return;
        }
        if (act === 'webm') { record(); return; }
        if (act === 'toggle') { if (animating()) pause(); else play(); return; }
        if (act === 'replay') { replay(); return; }
        if (e.target.closest('.vzmo-bar') || isStatic || reduced) return;
        replay();
      });

      if (playMode === 'hover') stage.addEventListener('mouseenter', () => { if (!reduced) replay(); });

      stage.addEventListener('keydown', e => {
        if (e.target !== stage) return;
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          if (!isStatic) { if (animating()) pause(); else play(); }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          replay();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          seek(u * dur() + (e.key === 'ArrowRight' ? 0.5 : -0.5));
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          seek(e.key === 'Home' ? 0 : dur());
        }
      });
      scrub.addEventListener('input', () => seek((Number(scrub.value) / 1000) * dur()));

      const onTheme = () => { pal = readPalette(this); renderFrame(); };
      const onMq = e => {
        reduced = !!e.matches;
        if (reduced) {
          if (!recording) { stopLoop(); if (!isStatic && !paused) settleStill(); }
        } else if (!isStatic) {
          scrubbed = false; u = 0; paused = false;
          playing = playMode === 'loop';
        }
        sync(); renderFrame(); startLoop();
      };

      this._invalidate = () => { if (!raf) renderFrame(); };
      this._refresh = () => {
        const next = resolve();
        if (next) def = next;
        renderWarnings();
        checkAssets();
        setLabels();
        if (!raf) renderFrame();
      };
      this._api = {
        start: () => {
          if (this._live) return;
          this._live = true;
          LIVE.add(this);
          pal = readPalette(this);
          if (typeof IntersectionObserver === 'function') {
            io = new IntersectionObserver(entries => {
              visible = !!entries[entries.length - 1]?.isIntersecting;
              if (visible) {
                if (playMode === 'view' && !playedOnce && !reduced) replay();
                renderFrame();
                startLoop();
              } else stopLoop();
            }, { threshold: 0.1 });
            io.observe(stage);
          } else visible = true;
          if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { if (!raf) renderFrame(); }); ro.observe(stage); }
          document.addEventListener('vz:theme', onTheme);
          if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
          sync();
          renderFrame();
          startLoop();
        },
        stop: () => {
          this._live = false;
          LIVE.delete(this);
          stopLoop();
          visible = false;
          if (io) io.disconnect();
          if (ro) ro.disconnect();
          io = ro = null;
          document.removeEventListener('vz:theme', onTheme);
          if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }
        },
        play, pause, replay, seek,
        duration: dur,
        time: () => u * dur(),
      };
    }
  }

  VZ.define('vz-motion', VzMotion);
})();
