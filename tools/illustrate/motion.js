/* vz-motion — 60fps living hand-drawn IK animated explainer stage on Retina Canvas.
   Core 2-bone IK rig, Hermite zero-slip foot cycle, walk integration, figure/robot/prop drawing helpers adapted from
   nilbuild/stick-scene by Kamran Ahmed (MIT License, Copyright (c) 2026 Kamran Ahmed), extended with
   VizBox 6-theme live token adaptation, 6 engineering presets, compact declarative choreography DSL & VZ.registerMotion().
   Presets: <vz-motion preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" play="view|click|hover|loop|idle" height="230"></vz-motion>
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
   In Markdown: ```motion [preset] [play=view|loop|click|hover|idle] [height=230].
   Extensible via VZ.registerMotion(name, { dur, width, label, draw(g, S, R) }). */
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

  function readPalette(el) {
    const tk = (n, fb) => (typeof VZ.token === 'function' ? VZ.token(n, el) : '') || fb;
    const dark = typeof VZ.isDark === 'function' ? VZ.isDark() : false;
    return {
      dark,
      ink: tk('--vz-ink', dark ? '#eceef2' : '#141414'),
      far: dark ? '#6e7687' : '#9a9a9a',
      muted: tk('--vz-muted', dark ? '#9098a8' : '#737373'),
      soft: dark ? '#5a6272' : '#a3a3a3',
      faint: tk('--vz-line-strong', dark ? '#343b48' : '#d4d4d4'),
      line: tk('--vz-line', dark ? '#262b36' : '#ededed'),
      paper: tk('--vz-bg', dark ? '#111318' : '#ffffff'),
      floor: tk('--vz-surface', dark ? '#171a22' : '#fafafa'),
      butter: dark ? '#785616' : '#fde68a',
      butterHi: dark ? '#d99b26' : '#fcd34d',
      butterSoft: dark ? '#3a2d12' : '#fef3c7',
      umber: dark ? '#fde68a' : '#78350f',
      amber: tk('--vz-warn', dark ? '#fbbf24' : '#b45309'),
      wood: dark ? '#3b3329' : '#ecdfc8',
      woodDk: dark ? '#2d261e' : '#dccab0',
      steel: dark ? '#232834' : '#e4e6e9',
      chip: dark ? '#1d222c' : '#f5f5f5',
      red: dark ? '#4c1d24' : '#fbc4c4',
      redInk: tk('--vz-bad', dark ? '#f87171' : '#c0392b'),
      green: dark ? '#143824' : '#c6ebc9',
      greenInk: tk('--vz-ok', dark ? '#4ade80' : '#2f855a'),
      sky: dark ? '#1b2434' : '#eef2f6',
      accent: tk('--vz-accent', dark ? '#60a5fa' : '#1d4ed8'),
      accentSoft: tk('--vz-accent-soft', dark ? '#1c2a44' : '#edf2ff'),
      info: tk('--vz-accent2', dark ? '#2dd4bf' : '#0f766e'),
      infoBg: tk('--vz-info-bg', dark ? '#152b30' : '#eff6ff'),
      sans: tk('--vz-sans', 'system-ui, sans-serif'),
      mono: tk('--vz-mono', 'ui-monospace, monospace'),
    };
  }

  function toneColors(pal, tone) {
    if (tone === 'ok' || tone === 'green') return [pal.green, pal.greenInk];
    if (tone === 'warn' || tone === 'butter') return [pal.butterSoft, pal.amber];
    if (tone === 'bad' || tone === 'danger' || tone === 'red') return [pal.red, pal.redInk];
    if (tone === 'info') return [pal.infoBg, pal.info];
    if (tone === 'muted') return [pal.chip, pal.muted];
    return [pal.accentSoft, pal.accent];
  }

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
      const lw = g.measureText(opt.label).width;
      rr(g, x - lw / 2 - 5, 20, lw + 10, 14, 4);
      g.fillStyle = C.floor;
      g.fill();
      g.fillStyle = opt.labelColor || (opt.bot ? opt.bot.col : C.accent);
      g.textAlign = 'center';
      g.fillText(opt.label, x, 30.5);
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

  function bubble(g, x, y, s, k, o = {}) {
    if (k <= 0.02) return;
    const size = o.size || 9.5;
    const w = tw(g, s, size) + 18, h = size + 12, r = Math.min(h / 2, 8);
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
    text(g, s, 0, -h / 2 + size * 0.36, size, o.ink || C.ink);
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

  // Hand-drawn engineering props matching stick-scene warm ink-and-butter craft
  function drawProp(g, pal, kind, x, label, tone = 'accent', state = {}) {
    const [bg, fg] = toneColors(pal, tone);
    g.save();
    g.translate(x, 0);
    if (kind === 'db') {
      rr(g, -27, -96, 54, 96, 6);
      inkFill(g, pal.steel, 1.8);
      for (let i = 0; i < 3; i++) {
        const dy = -86 + i * 28;
        rr(g, -20, dy, 40, 20, 3.5);
        inkFill(g, pal.paper, 1.3);
        ln(g, -13, dy + 10, 0, dy + 10, 2.2, pal.muted);
        circle(g, 12, dy + 10, 2.5);
        g.fillStyle = state.active === i ? pal.butterHi : fg;
        g.fill();
      }
    } else if (kind === 'shelf') {
      rr(g, -28, -74, 56, 7, 2.5);
      inkFill(g, pal.wood, 1.6);
      ln(g, -20, -67, -20, -56, 1.8);
      ln(g, 20, -67, 20, -56, 1.8);
      if (state.filled) {
        rr(g, -13, -100, 26, 26, 4);
        inkFill(g, pal.butter, 1.6);
        g.font = MONO(9.5); g.fillStyle = pal.umber; g.textAlign = 'center';
        g.fillText(state.item || '#7', 0, -84);
      }
    } else if (kind === 'server') {
      rr(g, -25, -88, 50, 88, 5);
      inkFill(g, state.hot ? pal.red : pal.steel, 1.8, state.hot ? pal.redInk : pal.ink);
      for (let i = 0; i < 3; i++) {
        ln(g, -15, -72 + i * 22, 4, -72 + i * 22, 2.1, pal.muted);
        circle(g, 13, -72 + i * 22, 2.8);
        g.fillStyle = state.hot ? pal.redInk : (i === 0 ? pal.greenInk : fg);
        g.fill();
      }
    } else if (kind === 'queue') {
      rr(g, -42, -38, 84, 9, 3.5);
      inkFill(g, pal.wood, 1.6);
      ln(g, -34, -29, -36, 0, 2);
      ln(g, 34, -29, 36, 0, 2);
      const cnt = state.count ?? 3;
      for (let i = 0; i < cnt; i++) {
        rr(g, -34 + i * 21, -59, 17, 20, 3);
        inkFill(g, pal.butter, 1.4);
        ln(g, -30 + i * 21, -51, -21 + i * 21, -51, 1.4, pal.umber);
      }
    } else if (kind === 'gate' || kind === 'door') {
      const lift = (state.open ? 1 : 0) * 56;
      rr(g, -20, -98 - lift, 40, 98, 5);
      inkFill(g, state.open ? pal.green : pal.steel, 1.8, state.open ? pal.greenInk : pal.ink);
      circle(g, 10, -50 - lift, 3);
      g.fillStyle = state.open ? pal.greenInk : pal.ink;
      g.fill();
    } else if (kind === 'lever') {
      rr(g, -18, -22, 36, 22, 5);
      inkFill(g, pal.steel, 1.6);
      const ang = lerp(-0.55, 0.55, state.pull || 0);
      const lx = Math.sin(ang) * 36, ly = -22 - Math.cos(ang) * 36;
      pole(g, [0, -22], [lx, ly], 4.2);
      circle(g, lx, ly, 6);
      inkFill(g, (state.pull || 0) > 0.5 ? pal.green : pal.red, 1.6);
    } else if (kind === 'desk') {
      rr(g, -32, -48, 64, 6.5, 2);
      inkFill(g, pal.wood, 1.6);
      ln(g, -25, -41.5, -27, 0, 2);
      ln(g, 25, -41.5, 27, 0, 2);
      // Side-on laptop on desk
      rr(g, -8, -51.5, 24, 3.5, 1.2);
      inkFill(g, pal.steel, 1.2);
      ln(g, 14, -51.5, 20, -67, 2.6, pal.ink);
    } else {
      rr(g, -22, -44, 44, 44, 5);
      inkFill(g, bg, 1.7, fg);
    }
    if (label) {
      g.font = `600 10px ${pal.sans}`;
      g.fillStyle = pal.muted;
      g.textAlign = 'center';
      g.fillText(label, 0, 15);
    }
    g.restore();
  }

  function drawItemCard(g, pal, x, y, label, tone = 'warn') {
    const [bg, fg] = toneColors(pal, tone);
    g.save();
    g.translate(x, y);
    rr(g, -13, -13, 26, 26, 4);
    inkFill(g, tone === 'warn' ? pal.butter : bg, 1.5, tone === 'warn' ? pal.ink : fg);
    g.font = MONO(9.5);
    g.fillStyle = tone === 'warn' ? pal.umber : fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label || '#7', 0, 0.5);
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

  // ---------- 10-Line Declarative Choreography DSL Compiler ----------
  function parseMotionDSL(raw) {
    const out = { dur: 6, width: 460, label: '', actors: [], props: [], beats: [] };
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let m;
      if ((m = line.match(/^dur\s*:\s*(\d+(?:\.\d+)?)/i))) { out.dur = clamp(parseFloat(m[1]), 1.5, 30); continue; }
      if ((m = line.match(/^width\s*:\s*(\d+)/i))) { out.width = clamp(parseInt(m[1], 10), 260, 900); continue; }
      if ((m = line.match(/^label\s*:\s*(.+)$/i))) { out.label = m[1].replace(/^["']|["']$/g, '').trim(); continue; }
      if ((m = line.match(/^actor\s+([\w-]+)\s+at\s+(-?\d+)(.*)$/i))) {
        const rest = m[3] || '';
        const lbl = rest.match(/label="([^"]*)"/)?.[1] ?? m[1];
        const tone = rest.match(/tone=([\w-]+)/)?.[1] || 'accent';
        const bot = /\bbot\b/i.test(rest);
        const hat = /\bhat\b/i.test(rest);
        out.actors.push({ id: m[1], x: parseFloat(m[2]), label: lbl, tone, bot, hat });
        continue;
      }
      if ((m = line.match(/^prop\s+([\w-]+)\s+kind=([\w-]+)\s+at\s+(-?\d+)(.*)$/i))) {
        const rest = m[4] || '';
        const lbl = rest.match(/label="([^"]*)"/)?.[1] ?? '';
        const tone = rest.match(/tone=([\w-]+)/)?.[1] || 'info';
        out.props.push({ id: m[1], kind: m[2].toLowerCase(), x: parseFloat(m[3]), label: lbl, tone });
        continue;
      }
      if ((m = line.match(/^(\d+(?:\.\d+)?)\s*\.\.\s*(\d+(?:\.\d+)?)\s*:\s*([\w-]+)\s+([a-z-]+)(?:\s*->\s*([\w-]+|-?\d+))?(?:\s*(?::\s*)?"([^"]*)")?(?:\s*\(([^)]*)\))?$/i))) {
        out.beats.push({
          t0: parseFloat(m[1]), t1: parseFloat(m[2]),
          actor: m[3], action: m[4].toLowerCase(),
          target: m[5] || '', text: m[6] || '',
          tone: (m[7] || 'accent').trim().split(/[\s,]+/)[0] || 'accent',
        });
      }
    }
    return out;
  }

  function compileDSLScene(spec) {
    const propById = new Map(spec.props.map(p => [p.id, p]));
    const resolveX = (tgt, fallback) => {
      if (!tgt) return fallback;
      if (/^-?\d+$/.test(tgt)) return parseFloat(tgt);
      const p = propById.get(tgt);
      return p ? p.x + (p.x > fallback ? -38 : 38) : fallback;
    };
    return {
      dur: spec.dur,
      width: spec.width,
      label: spec.label || 'Animated declarative scene',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const propState = new Map();
        for (const b of spec.beats) {
          if (on && T >= b.t0 && b.action === 'place') {
            const p = spec.props.find(pr => pr.kind === 'shelf') || spec.props[0];
            if (p) propState.set(p.id, { filled: true, item: b.text || 'ok' });
          }
        }
        for (const pr of spec.props) drawProp(g, pal, pr.kind, pr.x, pr.label, pr.tone, propState.get(pr.id) || {});

        for (const a of spec.actors) {
          let x = a.x, sx = 1, pose = REST, carrying = '', activeBubble = null;
          let ws = null;
          if (on) {
            const mine = spec.beats.filter(b => b.actor === a.id).sort((u, v) => u.t0 - v.t0);
            for (const b of mine) {
              if (T < b.t0) break;
              const destX = b.action === 'walk' ? resolveX(b.target, x) : x;
              if (T >= b.t1) {
                if (b.action === 'walk') { sx = destX >= x ? 1 : -1; x = destX; }
                if (b.action === 'grab') carrying = b.text || '#1';
                if (b.action === 'place') carrying = '';
              } else {
                const k = seg(T, b.t0, b.t1);
                if (b.action === 'walk') {
                  ws = walkSeg(T, b.t0, b.t1, x, destX);
                  sx = ws.dir;
                  x = ws.x;
                  pose = carrying ? CARRY : REST;
                } else if (b.action === 'grab') {
                  pose = mix(REST, REACH, Math.sin(k * Math.PI));
                  if (k > 0.5) carrying = b.text || '#1';
                } else if (b.action === 'place') {
                  pose = mix(CARRY, REACH, k);
                  if (k > 0.65) carrying = '';
                  sparks(g, x + sx * 22, -88, k, 15, 5, pal.greenInk);
                } else if (b.action === 'celebrate' || b.action === 'cheer') {
                  pose = mix(REST, CELEBRATE, E.back(Math.min(1, k * 2)) * (1 - E.soft(Math.max(0, (k - 0.78) / 0.22))));
                } else if (b.action === 'think') {
                  pose = mix(REST, CHIN, Math.sin(k * Math.PI));
                } else if (b.action === 'point') {
                  pose = mix(REST, POINT, Math.sin(k * Math.PI));
                } else if (b.action === 'shrug') {
                  pose = mix(REST, SHRUG, Math.sin(k * Math.PI));
                }
                if (b.text && b.action !== 'grab' && b.action !== 'place') {
                  activeBubble = { text: b.text, tone: b.tone, k: Math.sin(k * Math.PI) };
                }
              }
            }
            if (ws) pose = applyWalk(pose, ws, sx, !carrying);
          } else {
            pose = mix(REST, CHIN, pulse(t, 5.6, 1.8, 1.8));
          }
          pose = breathe(pose, t);
          const [, fg] = toneColors(pal, a.tone);
          fig(g, pose, x, 0, {
            sx, wave: wk, wt, hat: a.hat, label: a.label, labelColor: fg,
            bot: a.bot ? { col: fg, dark: pal.ink, glow: on ? 0.85 : 0.3, blink: pulse(t, 4.3, 1.2, 0.14) > 0.5 } : null,
            held: carrying ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, carrying, 'warn')) : null,
          });
          if (activeBubble) {
            const [bg, bf] = toneColors(pal, activeBubble.tone);
            bubble(g, x, -124, activeBubble.text, activeBubble.k, { fill: bg, stroke: bf, ink: bf, tail: 0 });
          }
        }
      },
    };
  }

  // ---------- Open Extension API (compatible with stick-scene RIG + VizBox) ----------
  const REGISTRY = new Map(Object.entries(PRESETS));
  VZ.registerMotion = (name, def) => { REGISTRY.set(String(name).toLowerCase(), def); return VZ; };
  VZ.motionRig = {
    C, H, GY, FS, TAU, BASE, PK, E, WOB, STRIDE,
    lerp, L2, clamp, seg, wob, hash,
    P, mix, seq, nseq, shift, breathe, legs, walkSeg, footCycle, applyWalk,
    ik, reach, fig, drawFig: fig, frontArm, arrow, arrowHead, arcArrow, toLocal, lp, sxv, wave, hatShape,
    inkFill, rr, ln, circle, wline, text, tw, partial, arcPt, sparks, strokePath,
    inWorld, held, pulse, pill, bubble, tickBadge, plane, win, term, pole, floatText,
    drawProp, drawItemCard, REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG,
  };
  VZ.parseMotionDSL = parseMotionDSL;

  // ---------- <vz-motion> Custom Element ----------
  class VzMotion extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const preset = (this.getAttribute('preset') || this.getAttribute('scene') || '').trim().toLowerCase();
      const raw = VZ.payload(this).text;
      let def = null;
      if (preset && REGISTRY.has(preset)) def = REGISTRY.get(preset);
      else if (raw.trim()) {
        const spec = parseMotionDSL(raw);
        if (!spec.actors.length && !spec.props.length) return VZ.fail(this, 'vz-motion: provide preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" or actor/prop DSL');
        def = compileDSLScene(spec);
      } else {
        def = REGISTRY.get('cache');
      }

      const playMode = (this.getAttribute('play') || 'view').toLowerCase();
      const height = Math.max(170, parseInt(this.getAttribute('height'), 10) || 235);
      const caption = this.getAttribute('caption') || '';
      const noFloor = this.hasAttribute('no-floor');
      const noFrame = this.hasAttribute('no-frame');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

      const stage = document.createElement('div');
      stage.className = `vzmo-stage${noFrame ? ' no-frame' : ''}`;
      stage.style.height = `${height}px`;
      stage.tabIndex = 0;
      stage.setAttribute('role', 'img');
      stage.setAttribute('aria-label', this.getAttribute('label') || def.label || 'Animated scene');

      const canvas = document.createElement('canvas');
      canvas.className = 'vzmo-canvas';
      stage.append(canvas);

      if (this.getAttribute('title')) {
        const badge = document.createElement('span');
        badge.className = 'vzmo-pill';
        badge.textContent = this.getAttribute('title');
        stage.append(badge);
      }

      const bar = document.createElement('div');
      bar.className = 'vzmo-bar';
      bar.innerHTML = `<button type="button" class="vz-btn sm" data-a="replay">Replay</button><button type="button" class="vz-btn sm" data-a="png">PNG</button>`;
      stage.append(bar);

      const parts = [stage];
      if (caption) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzmo-cap', textContent: caption }));
      this.replaceChildren(...parts);

      const ctx = canvas.getContext('2d');
      let pal = readPalette(this);
      let raf = 0, visible = false, lastTs = 0;
      let t = 0, playing = playMode === 'loop', u = reduced ? 0.52 : 0, since = 99, playedOnce = false;
      let waveT = -1;
      const WAVE_DUR = 1.25;

      const triggerPlay = () => {
        if (reduced) return;
        playing = true;
        u = 0;
        waveT = -1;
        stage.classList.remove('is-paused');
      };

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
        const Sscale = Math.min((cw - 24) / worldW, ch / H);
        const gy = ch - (H - GY) * Sscale;

        if (!noFloor) {
          ctx.fillStyle = pal.floor;
          ctx.fillRect(0, gy, cw, ch - gy);
          // Hand-wobbled ground line (stick-scene signature)
          ctx.save();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 2.0 * Math.min(1.15, Math.max(0.75, Sscale));
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          const step = 6;
          for (let x = -step; x <= cw + step; x += step) {
            const yy = gy + wob(x / 6) * Math.max(0.75, Sscale);
            if (x === -step) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
          }
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(cw / 2, gy);
        ctx.scale(Sscale, Sscale);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const dur = def.dur || 6;
        const w = playing ? E.sm(seg(u, 0, 0.07)) * E.sm(1 - seg(u, 0.93, 1)) : 0;
        const wk = waveT >= 0 ? E.soft(seg(waveT, 0, 0.25)) * (1 - E.soft(seg(waveT, WAVE_DUR - 0.3, WAVE_DUR))) : 0;
        settle = playing ? 1 : E.sm(clamp(since / 0.8, 0, 1));
        def.draw(ctx, { t, on: playing || reduced, u, T: u * dur, w, since, wave: wk, wt: waveT, C: pal }, VZ.motionRig);
        settle = 1;
        ctx.restore();
      };

      const tick = ts => {
        if (!visible) { raf = 0; return; }
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        t += dt;
        if (waveT >= 0) {
          waveT += dt;
          if (waveT > WAVE_DUR) { waveT = -1; if (playMode === 'loop') triggerPlay(); }
        } else if (playing && !reduced) {
          u += dt / (def.dur || 6);
          if (u >= 1) {
            if (playMode === 'loop') u -= 1;
            else { u = 0; playing = false; since = 0; stage.classList.add('is-paused'); }
          }
        } else {
          since += dt;
        }
        renderFrame();
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => { if (!raf && visible) { lastTs = 0; raf = requestAnimationFrame(tick); } };

      stage.addEventListener('click', e => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'png') {
          e.stopPropagation();
          renderFrame();
          canvas.toBlob(b => {
            if (!b) return;
            const url = URL.createObjectURL(b);
            const a = Object.assign(document.createElement('a'), { href: url, download: `vizbox-motion-${preset || 'scene'}.png` });
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            VZ.toast('Motion snapshot PNG downloaded');
          });
          return;
        }
        triggerPlay();
        startLoop();
      });

      if (playMode === 'hover') {
        stage.addEventListener('mouseenter', () => { triggerPlay(); startLoop(); });
      }

      stage.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerPlay(); startLoop(); }
      });

      this._io = new IntersectionObserver(entries => {
        const hit = entries[0]?.isIntersecting;
        visible = !!hit;
        if (visible) {
          if (playMode === 'view' && !playedOnce && !reduced) { playedOnce = true; triggerPlay(); }
          renderFrame();
          startLoop();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      }, { threshold: 0.1 });
      this._io.observe(stage);

      this._onTheme = () => { pal = readPalette(this); renderFrame(); };
      document.addEventListener('vz:theme', this._onTheme);
      this._ro = new ResizeObserver(() => renderFrame());
      this._ro.observe(stage);
      renderFrame();
    }

    disconnectedCallback() {
      if (this._io) this._io.disconnect();
      if (this._ro) this._ro.disconnect();
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
    }
  }

  VZ.define('vz-motion', VzMotion);
})();
