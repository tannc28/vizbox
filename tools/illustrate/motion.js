/* vz-motion — 60fps living hand-drawn IK animated explainer stage on Retina Canvas.
   Inspired by nilbuild/stick-scene (MIT) and extended with compact declarative choreography DSL & 6-theme adaptation.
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
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k;
  const L2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (u, a, b) => clamp((u - a) / Math.max(0.0001, b - a), 0, 1);

  const E = {
    lin: k => k,
    soft: k => 0.5 - Math.cos(Math.PI * k) / 2,
    io: k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    in: k => k * k,
    out: k => 1 - (1 - k) * (1 - k),
    out3: k => 1 - Math.pow(1 - k, 3),
    back: k => {
      const m = k * k * (2 - k);
      return 1 + 2.2 * Math.pow(m - 1, 3) + 1.2 * Math.pow(m - 1, 2);
    },
    sm: k => k * k * (3 - 2 * k),
  };

  // Organic wobble lookup table for hand-drawn pen feel
  const WOB = Array.from({ length: 512 }, (_, i) => Math.sin(i * 0.37) * 0.34 + Math.sin(i * 1.71 + 1) * 0.2);
  const wob = x => {
    const i = Math.floor(x), f = x - i;
    const a = WOB[((i % 512) + 512) % 512], b = WOB[(((i + 1) % 512) + 512) % 512];
    return lerp(a, b, f);
  };

  // 2-bone IK solver (smooth knee / elbow placement)
  function ik2(ax, ay, bx, by, l1, l2, bend = 1) {
    const dx = bx - ax, dy = by - ay;
    const d = Math.max(0.001, Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)));
    const a = Math.atan2(dy, dx);
    const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const ang = a + bend * Math.acos(cosA);
    return [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1];
  }

  // Arc hand motion cleanly around shoulder on big gestures
  function armArc(a, b, ca, cb, k) {
    const straight = L2(a, b, k);
    const va = [a[0] - ca[0], a[1] - ca[1]], vb = [b[0] - cb[0], b[1] - cb[1]];
    const ra = Math.hypot(va[0], va[1]), rb = Math.hypot(vb[0], vb[1]);
    if (ra < 4 || rb < 4) return straight;
    const aa = Math.atan2(va[1], va[0]);
    let d = Math.atan2(vb[1], vb[0]) - aa;
    const raw = Math.abs(d);
    if (raw > Math.PI) d -= Math.sign(d) * TAU;
    const w = clamp((Math.abs(d) - 0.3) / 0.5, 0, 1);
    if (w <= 0) return straight;
    const c = L2(ca, cb, k);
    const ang = aa + d * k, r = lerp(ra, rb, k);
    return L2(straight, [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r], w);
  }

  const PK = ['head', 'chest', 'hip', 'fF', 'fB', 'hF', 'hB'];
  const BASE = {
    head: [0, -108], chest: [0, -84], hip: [0, -54],
    fF: [7, -2], fB: [-7, -2],
    hF: [12, -52], hB: [-8, -50],
  };
  const P = (o, b = BASE) => Object.assign({}, b, o);

  function mix(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const r = {};
    for (const key of PK) r[key] = L2(a[key], b[key], k);
    r.hF = armArc(a.hF, b.hF, a.chest, b.chest, k);
    r.hB = armArc(a.hB, b.hB, a.chest, b.chest, k);
    return r;
  }

  function breathe(pose, t) {
    const s = Math.sin(t * 2.1);
    return P({
      head: [pose.head[0], pose.head[1] + s * 1.1],
      chest: [pose.chest[0], pose.chest[1] + s * 0.9],
      hF: [pose.hF[0], pose.hF[1] + s * 0.8],
      hB: [pose.hB[0], pose.hB[1] + s * 0.6],
    }, pose);
  }

  function pulse(t, period, at, len) {
    const m = ((t % period) + period) % period;
    const k = seg(m, at, at + len);
    return Math.sin(k * Math.PI);
  }

  function walkSeg(T, a, b, x0, x1) {
    const u = seg(T, a, b);
    const k = E.soft(u);
    const x = lerp(x0, x1, k);
    const dist = Math.abs(x1 - x0);
    const steps = Math.max(1.5, dist / 46);
    const amp = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 5) * Math.PI * 0.5);
    return { x, ph: k * steps * TAU, amp, stride: clamp(dist / (steps * 2.4), 12, 26), dir: x1 >= x0 ? 1 : -1, active: u > 0 && u < 1 };
  }

  function applyWalk(pose, ws, sx = 1) {
    if (!ws || ws.amp <= 0.01) return pose;
    const s = ws.amp, str = ws.stride || 18;
    const ph = (ws.dir * sx < 0 ? -1 : 1) * ws.ph;
    const fFx = Math.sin(ph) * str * s;
    const fFy = -Math.max(0, Math.cos(ph)) * 10 * s - 2;
    const fBx = Math.sin(ph + Math.PI) * str * s;
    const fBy = -Math.max(0, Math.cos(ph + Math.PI)) * 10 * s - 2;
    const bob = Math.abs(Math.sin(ph)) * 3.5 * s;
    return P({
      head: [pose.head[0] + 2 * s, pose.head[1] - bob],
      chest: [pose.chest[0] + 1.5 * s, pose.chest[1] - bob],
      hip: [pose.hip[0], pose.hip[1] - bob * 0.8],
      fF: [fFx, fFy],
      fB: [fBx, fBy],
      hF: [pose.hF[0] - Math.sin(ph) * 12 * s, pose.hF[1] - bob],
      hB: [pose.hB[0] + Math.sin(ph) * 12 * s, pose.hB[1] - bob],
    }, pose);
  }

  // Theme-adaptive palette reader (reads --vz-* tokens live!)
  function readPalette(el) {
    const tk = (n, fb) => VZ.token(n, el) || fb;
    const dark = VZ.isDark();
    return {
      dark,
      bg: tk('--vz-bg', dark ? '#101216' : '#ffffff'),
      surface: tk('--vz-surface', dark ? '#181b22' : '#f8f8f7'),
      floor: dark ? 'rgba(255,255,255,0.03)' : 'rgba(17,17,16,0.025)',
      ink: tk('--vz-ink', dark ? '#eceef2' : '#161614'),
      ink2: tk('--vz-ink2', dark ? '#b8beca' : '#464642'),
      muted: tk('--vz-muted', dark ? '#868d9b' : '#6c6c66'),
      line: tk('--vz-line', dark ? '#2a2f3a' : '#e4e4de'),
      accent: tk('--vz-accent', dark ? '#60a5fa' : '#1d4ed8'),
      accentSoft: tk('--vz-accent-soft', dark ? 'rgba(96,165,250,0.18)' : '#edf2ff'),
      accent2: tk('--vz-accent2', dark ? '#2dd4bf' : '#0f766e'),
      ok: tk('--vz-ok', dark ? '#4ade80' : '#15803d'),
      okBg: tk('--vz-ok-bg', dark ? 'rgba(74,222,128,0.16)' : '#ecfdf3'),
      warn: tk('--vz-warn', dark ? '#fbbf24' : '#b45309'),
      warnBg: tk('--vz-warn-bg', dark ? 'rgba(251,191,36,0.16)' : '#fef3c7'),
      bad: tk('--vz-bad', dark ? '#f87171' : '#b91c1c'),
      badBg: tk('--vz-bad-bg', dark ? 'rgba(248,113,113,0.16)' : '#fef2f2'),
      infoBg: tk('--vz-info-bg', dark ? 'rgba(96,165,250,0.16)' : '#eff6ff'),
      butter: dark ? '#5c4616' : '#fde68a',
      wood: dark ? '#3a3228' : '#ecdfc8',
      steel: dark ? '#242934' : '#e8eaee',
      sans: tk('--vz-sans', 'system-ui, sans-serif'),
      mono: tk('--vz-mono', 'ui-monospace, monospace'),
    };
  }

  function toneColors(C, tone) {
    if (tone === 'ok') return [C.okBg, C.ok];
    if (tone === 'warn') return [C.warnBg, C.warn];
    if (tone === 'bad' || tone === 'danger') return [C.badBg, C.bad];
    if (tone === 'info') return [C.infoBg, C.accent2];
    if (tone === 'muted') return [C.surface, C.muted];
    return [C.accentSoft, C.accent];
  }

  // Hand-drawn wobble line & rounded rect helpers
  function wobLine(g, x1, y1, x2, y2, w = 2, col = null, seed = 0) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.min(18, Math.ceil(dist / 14)));
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const wAmp = i === 0 || i === steps ? 0 : 0.75;
      const px = lerp(x1, x2, k) + wob(seed + i * 7.3) * wAmp;
      const py = lerp(y1, y2, k) + wob(seed + 91 + i * 5.1) * wAmp;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (col) g.strokeStyle = col;
    g.stroke();
  }

  function rr(g, x, y, w, h, r = 6) {
    const rr2 = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr2, y);
    g.arcTo(x + w, y, x + w, y + h, rr2);
    g.arcTo(x + w, y + h, x, y + h, rr2);
    g.arcTo(x, y + h, x, y, rr2);
    g.arcTo(x, y, x + w, y, rr2);
    g.closePath();
  }

  function pill(g, C, text, cx, cy, tone = 'accent', alpha = 1) {
    if (!text || alpha <= 0.02) return;
    const [bg, fg] = toneColors(C, tone);
    g.save();
    g.globalAlpha *= alpha;
    g.font = `600 10.5px ${C.mono}`;
    const tw = g.measureText(text).width;
    const pw = tw + 14, ph = 20;
    rr(g, cx - pw / 2, cy - ph / 2, pw, ph, 10);
    g.fillStyle = bg;
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = 1.25;
    g.stroke();
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, cx, cy + 0.5);
    g.restore();
  }

  function sparks(g, cx, cy, k, col, count = 6) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    g.globalAlpha *= (1 - k);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU - Math.PI / 2;
      const r1 = 6 + k * 14, r2 = r1 + 6 * (1 - k * 0.5);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      g.stroke();
    }
    g.restore();
  }

  // Draw expressive IK character (clean ink-and-accent editorial stick figure)
  function drawFig(g, C, x, pose, { sx = 1, tone = 'accent', label = '', blink = false, mood = 'neutral' } = {}) {
    const [, fg] = toneColors(C, tone);
    g.save();
    g.translate(x, 0);
    g.scale(sx, 1);

    // Soft ground contact shadow
    g.fillStyle = C.dark ? 'rgba(0,0,0,0.35)' : 'rgba(17,17,16,0.08)';
    g.beginPath();
    g.ellipse(0, 1, 15, 3.2, 0, 0, TAU);
    g.fill();

    const { head, chest, hip, fF, fB, hF, hB } = pose;
    const kB = ik2(hip[0], hip[1], fB[0], fB[1], 28, 28, 1);
    const kF = ik2(hip[0], hip[1], fF[0], fF[1], 28, 28, 1);
    const eB = ik2(chest[0], chest[1], hB[0], hB[1], 20, 20, -1);
    const eF = ik2(chest[0], chest[1], hF[0], hF[1], 20, 20, -1);

    // Back arm & back leg (slightly softer tone for 3D depth)
    g.strokeStyle = C.ink2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(chest[0], chest[1]); g.lineTo(eB[0], eB[1]); g.lineTo(hB[0], hB[1]); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(kB[0], kB[1]); g.lineTo(fB[0], fB[1]); g.stroke();

    // Torso (warm pill tunic with semantic accent stripe)
    const tx = (chest[0] + hip[0]) / 2, ty = (chest[1] + hip[1]) / 2;
    const tang = Math.atan2(hip[1] - chest[1], hip[0] - chest[0]) - Math.PI / 2;
    g.save();
    g.translate(tx, ty);
    g.rotate(tang);
    rr(g, -7.5, -16, 15, 33, 7);
    g.fillStyle = fg;
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 1.9;
    g.stroke();
    g.restore();

    // Front leg
    g.strokeStyle = C.ink;
    g.lineWidth = 4.2;
    g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(kF[0], kF[1]); g.lineTo(fF[0], fF[1]); g.stroke();
    // Shoes
    g.fillStyle = C.ink;
    g.beginPath(); g.ellipse(fB[0] + 3, fB[1] + 1, 5.5, 2.5, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(fF[0] + 3.5, fF[1] + 1, 5.8, 2.6, 0, 0, TAU); g.fill();

    // Head with crisp outline & eyes
    g.beginPath();
    g.arc(head[0], head[1], 9.5, 0, TAU);
    g.fillStyle = C.bg;
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.2;
    g.stroke();

    // Expressive eyes & mouth
    if (blink) {
      wobLine(g, head[0] + 1, head[1] - 1, head[0] + 5.5, head[1] - 1, 1.5, C.ink, 3);
    } else {
      g.fillStyle = C.ink;
      g.beginPath(); g.arc(head[0] + 2.2, head[1] - 1.5, 1.4, 0, TAU); g.fill();
      g.beginPath(); g.arc(head[0] + 6, head[1] - 1.5, 1.4, 0, TAU); g.fill();
    }
    if (mood === 'happy') {
      g.beginPath(); g.arc(head[0] + 3.8, head[1] + 2, 3.2, 0.15, Math.PI - 0.15); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke();
    } else if (mood === 'worried') {
      g.beginPath(); g.arc(head[0] + 3.8, head[1] + 5.2, 2.8, Math.PI + 0.3, -0.3); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.stroke();
    }

    // Front arm (drawn over torso)
    g.strokeStyle = C.ink;
    g.lineWidth = 3.8;
    g.beginPath(); g.moveTo(chest[0], chest[1] + 1); g.lineTo(eF[0], eF[1]); g.lineTo(hF[0], hF[1]); g.stroke();
    g.fillStyle = C.bg;
    g.beginPath(); g.arc(hF[0], hF[1], 2.5, 0, TAU); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke();

    g.restore();

    if (label) {
      g.save();
      g.font = `700 10.5px ${C.sans}`;
      const tw = g.measureText(label).width;
      rr(g, x - tw / 2 - 5, 20.5, tw + 10, 14.5, 4);
      g.fillStyle = C.floor;
      g.fill();
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.fillText(label, x, 31);
      g.restore();
    }
  }

  // Reusable hand-drawn props kit
  function drawProp(g, C, kind, x, label, tone = 'accent', state = {}) {
    const [bg, fg] = toneColors(C, tone);
    g.save();
    g.translate(x, 0);
    if (kind === 'db') {
      // 3-tier database cabinet
      rr(g, -28, -96, 56, 96, 7);
      g.fillStyle = bg; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.9; g.stroke();
      for (let i = 0; i < 3; i++) {
        const dy = -86 + i * 28;
        rr(g, -21, dy, 42, 20, 4);
        g.fillStyle = C.bg; g.fill(); g.strokeStyle = fg; g.lineWidth = 1.3; g.stroke();
        g.fillStyle = fg; g.fillRect(-14, dy + 8, 12, 4);
        g.beginPath(); g.arc(13, dy + 10, 2.4, 0, TAU); g.fill();
      }
    } else if (kind === 'shelf') {
      // Cache wall shelf
      rr(g, -28, -74, 56, 7, 3);
      g.fillStyle = C.wood; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
      wobLine(g, -20, -67, -20, -56, 1.8, C.ink, 1);
      wobLine(g, 20, -67, 20, -56, 1.8, C.ink, 2);
      if (state.filled) {
        rr(g, -13, -100, 26, 26, 4);
        g.fillStyle = C.butter; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
        g.font = `700 9.5px ${C.mono}`; g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(state.item || '#7', 0, -84);
      }
    } else if (kind === 'server') {
      rr(g, -24, -84, 48, 84, 6);
      g.fillStyle = state.hot ? C.badBg : C.steel; g.fill(); g.strokeStyle = state.hot ? C.bad : C.ink; g.lineWidth = 1.9; g.stroke();
      for (let i = 0; i < 3; i++) {
        wobLine(g, -15, -70 + i * 22, 6, -70 + i * 22, 2, C.muted, i * 5);
        g.beginPath(); g.arc(13, -70 + i * 22, 2.8, 0, TAU);
        g.fillStyle = state.hot ? C.bad : (i === 0 ? C.ok : fg); g.fill();
      }
    } else if (kind === 'queue') {
      // Outbox conveyor tray
      rr(g, -42, -38, 84, 10, 4);
      g.fillStyle = C.steel; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
      wobLine(g, -34, -28, -36, 0, 2, C.ink, 7);
      wobLine(g, 34, -28, 36, 0, 2, C.ink, 9);
      const cnt = state.count ?? 3;
      for (let i = 0; i < cnt; i++) {
        rr(g, -34 + i * 21, -58, 17, 19, 3);
        g.fillStyle = bg; g.fill(); g.strokeStyle = fg; g.lineWidth = 1.4; g.stroke();
      }
    } else if (kind === 'gate' || kind === 'door') {
      rr(g, -22, -98, 44, 98, 6);
      g.fillStyle = state.open ? C.okBg : bg; g.fill(); g.strokeStyle = state.open ? C.ok : C.ink; g.lineWidth = 1.9; g.stroke();
      g.beginPath(); g.arc(12, -50, 3, 0, TAU); g.fillStyle = state.open ? C.ok : fg; g.fill();
    } else if (kind === 'lever') {
      rr(g, -18, -22, 36, 22, 5);
      g.fillStyle = C.steel; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.7; g.stroke();
      const ang = lerp(-0.55, 0.55, state.pull || 0);
      const lx = Math.sin(ang) * 34, ly = -22 - Math.cos(ang) * 34;
      wobLine(g, 0, -22, lx, ly, 3.2, C.ink, 11);
      g.beginPath(); g.arc(lx, ly, 6, 0, TAU); g.fillStyle = state.pull > 0.5 ? C.ok : C.bad; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
    } else if (kind === 'desk') {
      rr(g, -30, -48, 60, 6, 2);
      g.fillStyle = C.wood; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
      wobLine(g, -24, -42, -26, 0, 2, C.ink, 13);
      wobLine(g, 24, -42, 26, 0, 2, C.ink, 14);
    } else {
      // Generic crate / service box
      rr(g, -22, -44, 44, 44, 6);
      g.fillStyle = bg; g.fill(); g.strokeStyle = fg; g.lineWidth = 1.8; g.stroke();
    }
    if (label) {
      g.font = `600 10.5px ${C.sans}`;
      g.fillStyle = C.muted;
      g.textAlign = 'center';
      g.fillText(label, 0, 16);
    }
    g.restore();
  }

  function drawItemCard(g, C, x, y, text, tone = 'warn') {
    const [bg, fg] = toneColors(C, tone);
    g.save();
    g.translate(x, y);
    rr(g, -14, -14, 28, 22, 4);
    g.fillStyle = bg; g.fill(); g.strokeStyle = fg; g.lineWidth = 1.5; g.stroke();
    g.font = `700 9px ${C.mono}`; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text || 'doc', 0, -3);
    g.restore();
  }

  // ---------- 6 Built-In High-Craft Presets ----------
  const REST = P({ hF: [12, -56], hB: [-8, -52] });
  const CHIN = P({ hF: [10, -90], head: [3, -107], hB: [-7, -52] });
  const REACH = P({ hF: [32, -76], chest: [4, -83], head: [5, -106], hB: [-8, -54] });
  const CARRY = P({ hF: [22, -68], hB: [10, -66], chest: [2, -84] });
  const CELEBRATE = P({ hF: [24, -124], hB: [-22, -122], head: [0, -110] });
  const SHRUG = P({ hF: [24, -78], hB: [-22, -78], head: [-2, -105] });

  const PRESETS = {
    cache: {
      dur: 6.4, width: 460, label: 'Caching: first request walks to Postgres, stores copy on cache shelf; second hits instantly.',
      draw(g, S, R) {
        const { C, T, on, t } = S;
        drawProp(g, C, 'desk', -170, 'Client', 'info');
        const hasCache = on && T > 3.5;
        drawProp(g, C, 'shelf', -75, 'Cache', 'ok', { filled: hasCache, item: '#7' });
        drawProp(g, C, 'db', 155, 'Postgres', 'accent');

        let x = -115, sx = 1, pose = REST, mood = 'neutral', carrying = false;
        if (on) {
          const w1 = walkSeg(T, 0.2, 1.8, -115, 112);
          const w2 = walkSeg(T, 2.3, 3.6, 112, -75);
          const w3 = walkSeg(T, 3.8, 4.3, -75, -112);
          if (T < 1.9) { x = w1.x; sx = 1; pose = applyWalk(REST, w1, 1); }
          else if (T < 2.3) { x = 112; sx = 1; pose = mix(REST, REACH, Math.sin(seg(T, 1.9, 2.3) * Math.PI)); }
          else if (T < 3.6) { x = w2.x; sx = -1; pose = applyWalk(CARRY, w2, -1); carrying = true; }
          else if (T < 3.9) { x = -75; sx = 1; pose = mix(CARRY, REACH, seg(T, 3.6, 3.9)); }
          else if (T < 4.4) { x = w3.x; sx = -1; pose = applyWalk(REST, w3, -1); }
          else {
            x = -112; sx = 1;
            const cel = E.back(seg(T, 4.7, 5.2)) * (1 - E.soft(seg(T, 5.9, 6.4)));
            pose = mix(REST, CELEBRATE, clamp(cel, 0, 1));
            mood = T > 4.6 ? 'happy' : 'neutral';
          }
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.5, 2.2, 1.8));
        }
        pose = breathe(pose, t);
        drawFig(g, C, x, pose, { sx, tone: 'accent', label: 'API', blink: pulse(t, 4.2, 3.8, 0.14) > 0.5, mood });

        if (carrying) drawItemCard(g, C, x + sx * 22, pose.hF[1], '#7', 'warn');
        if (on && T > 0.3 && T < 2.3) pill(g, C, 'MISS · 48ms', -75, -124, 'bad', Math.sin(seg(T, 0.3, 2.3) * Math.PI));
        if (on && T > 3.5 && T < 4.5) sparks(g, -75, -90, seg(T, 3.5, 4.5), C.ok);
        if (on && T > 4.5) {
          pill(g, C, 'CACHE HIT · 2ms', -75, -132, 'ok', Math.min(1, seg(T, 4.5, 4.8)) * (1 - seg(T, 6.0, 6.4)));
          sparks(g, -75, -92, seg(T, 4.6, 5.4), C.ok);
        }
      },
    },
    queue: {
      dur: 6.0, width: 460, label: 'Queue backpressure: incoming spikes buffer in an outbox tray while workers process steadily.',
      draw(g, S) {
        const { C, T, on, t } = S;
        const processed = on ? Math.floor(seg(T, 0.8, 5.0) * 3) : 0;
        const queued = Math.max(1, 4 - processed);
        drawProp(g, C, 'queue', -40, `Outbox (${queued})`, 'warn', { count: queued });
        drawProp(g, C, 'server', 150, 'Worker DB', 'ok');

        let x = 42, sx = -1, pose = REST, mood = 'happy';
        if (on) {
          const cycle = (T - 0.5) % 1.6;
          if (T > 0.5 && T < 5.3) {
            const grab = Math.sin(seg(cycle, 0, 0.65) * Math.PI);
            const ship = seg(cycle, 0.65, 1.35);
            sx = cycle < 0.7 ? -1 : 1;
            pose = mix(REST, REACH, cycle < 0.7 ? grab : Math.sin(ship * Math.PI));
            if (cycle >= 0.7 && cycle < 1.35) {
              const bx = lerp(58, 128, E.out3(ship));
              drawItemCard(g, C, bx, -78 - Math.sin(ship * Math.PI) * 26, 'job', 'ok');
            }
            if (cycle >= 1.25) sparks(g, 150, -90, seg(cycle, 1.25, 1.6), C.ok);
          } else if (T >= 5.3) {
            sx = 1; pose = mix(REST, CELEBRATE, seg(T, 5.3, 5.7));
          }
        } else {
          pose = mix(REST, CHIN, pulse(t, 5, 1.8, 1.5));
        }
        drawFig(g, C, x, breathe(pose, t), { sx, tone: 'ok', label: 'Relay', blink: pulse(t, 3.9, 3.5, 0.14) > 0.5, mood });
        if (on && T > 0.2) pill(g, C, `Processed: ${processed}/3 · Pool healthy`, 50, -138, 'ok', 1 - seg(T, 5.6, 6.0));
      },
    },
    'binary-search': {
      dur: 6.2, width: 460, label: 'Binary search: checks the midpoint, discards half the sorted array each step, finds target 23.',
      draw(g, S) {
        const { C, T, on, t } = S;
        const vals = [2, 5, 8, 12, 16, 23, 38];
        const step = !on ? 0 : T < 1.8 ? 1 : T < 3.6 ? 2 : 3;
        vals.forEach((v, i) => {
          const cx = -150 + i * 50, cy = -124;
          const eliminated = (step >= 2 && i <= 3) || (step >= 3 && i === 6);
          const active = (step === 1 && i === 3) || (step === 2 && i === 5) || (step === 3 && i === 5);
          const found = step === 3 && i === 5;
          g.save();
          g.globalAlpha = eliminated ? 0.26 : 1;
          rr(g, cx - 18, cy - 18, 36, 36, 7);
          g.fillStyle = found ? C.okBg : active ? C.accentSoft : C.surface;
          g.fill();
          g.strokeStyle = found ? C.ok : active ? C.accent : C.line;
          g.lineWidth = active || found ? 2 : 1.3;
          g.stroke();
          g.font = `700 12px ${C.mono}`;
          g.fillStyle = found ? C.ok : active ? C.accent : C.ink;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(v), cx, cy);
          g.restore();
        });

        let x = 0, sx = 1, pose = REST, mood = 'neutral';
        if (on) {
          const w1 = walkSeg(T, 1.7, 3.0, 0, 100);
          if (T < 1.7) { x = 0; pose = mix(REST, REACH, Math.sin(seg(T, 0.3, 1.5) * Math.PI)); }
          else if (T < 3.0) { x = w1.x; pose = applyWalk(REST, w1, 1); }
          else {
            x = 100;
            const cel = E.back(seg(T, 3.6, 4.3)) * (1 - seg(T, 5.7, 6.2));
            pose = mix(REST, CELEBRATE, clamp(cel, 0, 1));
            mood = 'happy';
          }
        } else {
          pose = mix(REST, CHIN, pulse(t, 4.8, 1.6, 1.4));
        }
        drawFig(g, C, x, breathe(pose, t), { sx, tone: 'accent', label: 'mid ptr', blink: pulse(t, 4.4, 4.0, 0.14) > 0.5, mood });
        if (step === 1) pill(g, C, 'mid=12 < 23 → discard left half', 0, -162, 'warn');
        if (step >= 2) pill(g, C, 'Found 23 in 2 steps (O(log n))', 90, -162, 'ok');
        if (on && T > 3.6 && T < 4.7) sparks(g, 100, -124, seg(T, 3.6, 4.7), C.ok);
      },
    },
    'ci-pipeline': {
      dur: 5.8, width: 460, label: 'CI/CD Pipeline: pull lever to trigger Test, Build, and Production Deploy stages.',
      draw(g, S) {
        const { C, T, on, t } = S;
        const pull = on ? E.out(seg(T, 0.5, 1.0)) : 0;
        drawProp(g, C, 'lever', -120, 'git push', 'accent', { pull });
        const stages = ['Lint', 'Test', 'Deploy'];
        stages.forEach((st, i) => {
          const sx = -20 + i * 95;
          const done = on && T > 1.4 + i * 1.1;
          const active = on && T > 1.0 + i * 1.1 && !done;
          rr(g, sx - 36, -112, 72, 42, 8);
          g.fillStyle = done ? C.okBg : active ? C.accentSoft : C.surface;
          g.fill();
          g.strokeStyle = done ? C.ok : active ? C.accent : C.line;
          g.lineWidth = done || active ? 2 : 1.3;
          g.stroke();
          g.font = `650 11px ${C.sans}`; g.fillStyle = done ? C.ok : C.ink; g.textAlign = 'center';
          g.fillText(done ? `✓ ${st}` : st, sx, -87);
          if (i < 2) wobLine(g, sx + 38, -91, sx + 55, -91, 1.8, done ? C.ok : C.muted, i * 10);
          if (done && T < 1.4 + i * 1.1 + 0.7) sparks(g, sx, -112, seg(T, 1.4 + i * 1.1, 2.1 + i * 1.1), C.ok);
        });
        let pose = REST, mood = 'neutral';
        if (on) {
          if (T < 1.3) pose = mix(REST, REACH, Math.sin(seg(T, 0.3, 1.2) * Math.PI));
          else if (T > 3.8) { pose = mix(REST, CELEBRATE, clamp(E.back(seg(T, 3.8, 4.4)), 0, 1)); mood = 'happy'; }
        } else pose = mix(REST, CHIN, pulse(t, 5.2, 2, 1.6));
        drawFig(g, C, -162, breathe(pose, t), { sx: 1, tone: 'accent', label: 'Dev', blink: pulse(t, 4, 3.6, 0.14) > 0.5, mood });
        if (on && T > 3.7) pill(g, C, 'v0.2.0 Live!', 170, -138, 'ok');
      },
    },
    'auth-cookie': {
      dur: 5.8, width: 460, label: 'Session cookie auth: verify once, receive signed cookie, pass API gate cleanly.',
      draw(g, S) {
        const { C, T, on, t } = S;
        const open = on && T > 3.4;
        drawProp(g, C, 'desk', -140, 'Auth', 'info');
        drawProp(g, C, 'gate', 120, 'API Gate', 'ok', { open });
        let x = -96, pose = REST, mood = 'neutral', hasCookie = false;
        if (on) {
          const w = walkSeg(T, 1.5, 3.4, -96, 68);
          if (T < 1.4) pose = mix(REST, REACH, Math.sin(seg(T, 0.2, 1.2) * Math.PI));
          else if (T < 3.4) { x = w.x; pose = applyWalk(CARRY, w, 1); hasCookie = true; }
          else { x = 68; pose = mix(REST, CELEBRATE, clamp(E.back(seg(T, 3.6, 4.3)), 0, 1)); mood = 'happy'; hasCookie = true; }
        } else pose = mix(REST, CHIN, pulse(t, 5, 1.5, 1.5));
        drawFig(g, C, x, breathe(pose, t), { sx: 1, tone: 'info', label: 'Client', blink: pulse(t, 4.1, 3.7, 0.14) > 0.5, mood });
        if (hasCookie) drawItemCard(g, C, x + 22, pose.hF[1], 'JWT', 'ok');
        if (on && T > 0.9 && T < 2.3) pill(g, C, 'Set-Cookie: sid=…', -110, -130, 'info');
        if (open) {
          pill(g, C, '200 OK · Verified', 120, -124, 'ok');
          if (T < 4.4) sparks(g, 120, -98, seg(T, 3.4, 4.4), C.ok);
        }
      },
    },
    'retry-storm': {
      dur: 6.0, width: 460, label: 'Circuit breaker: trips open during retry storm to protect downstream database.',
      draw(g, S) {
        const { C, T, on, t } = S;
        const tripped = on && T > 2.8;
        drawProp(g, C, 'lever', 0, tripped ? 'OPEN' : 'CLOSED', tripped ? 'ok' : 'bad', { pull: tripped ? 1 : 0 });
        drawProp(g, C, 'server', 150, tripped ? 'Recovering' : 'Overloaded', tripped ? 'ok' : 'bad', { hot: !tripped && on });
        let pose = REST, mood = 'neutral';
        if (on) {
          if (!tripped) { pose = mix(REST, SHRUG, 0.8); mood = 'worried'; }
          else { pose = mix(REST, CELEBRATE, clamp(E.back(seg(T, 3.2, 4.0)), 0, 1)); mood = 'happy'; }
        }
        drawFig(g, C, -145, breathe(pose, t), { sx: 1, tone: tripped ? 'ok' : 'bad', label: 'Caller', blink: pulse(t, 3.8, 3.4, 0.14) > 0.5, mood });
        if (on && !tripped) {
          const bolt = lerp(-115, 120, (T * 1.4) % 1);
          pill(g, C, '504 retry ×3', bolt, -92, 'bad');
        }
        if (tripped) {
          pill(g, C, 'Fast-fail 1ms · DB Protected', 0, -126, 'ok');
          if (T < 3.8) sparks(g, 0, -56, seg(T, 2.8, 3.8), C.ok);
        }
      },
    },
  };

  // ---------- Compact Declarative Choreography DSL Parser ----------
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
        out.actors.push({ id: m[1], x: parseFloat(m[2]), label: lbl, tone });
        continue;
      }
      if ((m = line.match(/^prop\s+([\w-]+)\s+kind=([\w-]+)\s+at\s+(-?\d+)(.*)$/i))) {
        const rest = m[4] || '';
        const lbl = rest.match(/label="([^"]*)"/)?.[1] ?? '';
        const tone = rest.match(/tone=([\w-]+)/)?.[1] || 'info';
        out.props.push({ id: m[1], kind: m[2].toLowerCase(), x: parseFloat(m[3]), label: lbl, tone });
        continue;
      }
      // Beat: 0.0..1.4 : dev walk -> db : "MISS 48ms" (bad)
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
    const resolveX = (t, fallback) => {
      if (!t) return fallback;
      if (/^-?\d+$/.test(t)) return parseFloat(t);
      const p = propById.get(t);
      return p ? p.x + (p.x > 0 ? -36 : 36) : fallback;
    };
    return {
      dur: spec.dur,
      width: spec.width,
      label: spec.label || 'Animated choreography scene',
      draw(g, S) {
        const { C, T, on, t } = S;
        const propState = new Map();
        // Pre-scan placed props / pulled levers
        if (on) {
          for (const b of spec.beats) {
            if (b.action === 'place' && T >= b.t0) {
              const targetProp = propById.get(b.target) || spec.props.find(p => p.kind === 'shelf');
              if (targetProp) propState.set(targetProp.id, { filled: true, item: b.text || 'ok' });
            }
            if (b.action === 'pull' && T >= b.t0) {
              const targetProp = propById.get(b.target) || spec.props.find(p => p.kind === 'lever');
              if (targetProp) propState.set(targetProp.id, { pull: E.out(seg(T, b.t0, b.t1)) });
            }
          }
        }
        for (const p of spec.props) drawProp(g, C, p.kind, p.x, p.label, p.tone, propState.get(p.id) || {});

        for (const a of spec.actors) {
          let x = a.x, sx = 1, pose = REST, mood = 'neutral', held = '';
          const myBeats = spec.beats.filter(b => b.actor === a.id);
          if (on && myBeats.length) {
            let curX = a.x;
            for (const b of myBeats) {
              if (b.action === 'walk') {
                const dest = resolveX(b.target, curX);
                if (T >= b.t0 && T <= b.t1) {
                  const ws = walkSeg(T, b.t0, b.t1, curX, dest);
                  x = ws.x; sx = ws.dir; pose = applyWalk(held ? CARRY : REST, ws, sx);
                } else if (T > b.t1) { x = dest; sx = dest >= curX ? 1 : -1; }
                curX = dest;
              } else if (T >= b.t0 && T <= b.t1) {
                const k = seg(T, b.t0, b.t1);
                if (b.action === 'grab' || b.action === 'place' || b.action === 'pull' || b.action === 'push') {
                  pose = mix(REST, REACH, Math.sin(k * Math.PI));
                  if (b.action === 'grab') held = b.text || 'item';
                  if (b.action === 'place') { held = ''; sparks(g, x + sx * 24, -82, k, C.ok); }
                } else if (b.action === 'celebrate' || b.action === 'wave') {
                  pose = mix(REST, CELEBRATE, clamp(E.back(Math.min(1, k * 2)), 0, 1)); mood = 'happy';
                } else if (b.action === 'think') {
                  pose = mix(REST, CHIN, Math.sin(k * Math.PI));
                } else if (b.action === 'shrug') {
                  pose = mix(REST, SHRUG, Math.sin(k * Math.PI)); mood = 'worried';
                }
              } else if (T > b.t1 && b.action === 'grab') {
                held = b.text || 'item';
              } else if (T > b.t1 && b.action === 'place') {
                held = '';
              }
              if (T >= b.t0 && T <= b.t1 && b.text && b.action !== 'grab') {
                pill(g, C, b.text, x, -132, b.tone, Math.sin(clamp(seg(T, b.t0, b.t1), 0.08, 0.92) * Math.PI));
              }
            }
          } else {
            pose = mix(REST, CHIN, pulse(t, 5.2, 1.8, 1.5));
          }
          drawFig(g, C, x, breathe(pose, t), { sx, tone: a.tone, label: a.label, blink: pulse(t, 4.1, 3.7, 0.14) > 0.5, mood });
          if (held) drawItemCard(g, C, x + sx * 22, pose.hF[1], held, 'warn');
        }
      },
    };
  }

  // Open extension registry
  const REGISTRY = new Map(Object.entries(PRESETS));
  VZ.registerMotion = (name, def) => { REGISTRY.set(String(name).toLowerCase(), def); return VZ; };
  VZ.motionRig = { E, P, mix, breathe, pulse, walkSeg, applyWalk, drawFig, drawProp, drawItemCard, pill, sparks, wobLine, rr, lerp, clamp, seg };
  VZ.parseMotionDSL = parseMotionDSL;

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
      const height = Math.max(160, parseInt(this.getAttribute('height'), 10) || 235);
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
      let t = 0, playing = playMode === 'loop', u = reduced ? 0.52 : 0, playedOnce = false;

      const triggerPlay = () => {
        if (reduced) return;
        playing = true;
        u = 0;
        stage.classList.remove('is-paused');
      };

      const renderFrame = () => {
        const rect = stage.getBoundingClientRect();
        const cw = Math.max(260, Math.round(rect.width || 600));
        const ch = Math.max(160, Math.round(rect.height || height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cw, ch);

        const worldW = def.width || 460;
        const worldH = 232;
        const scale = Math.min((cw - 24) / worldW, (ch - 14) / worldH);
        const groundY = ch * 0.80;

        if (!noFloor) {
          ctx.fillStyle = pal.floor;
          ctx.fillRect(0, groundY, cw, ch - groundY);
          ctx.strokeStyle = pal.line;
          ctx.lineWidth = 1.25;
          ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(cw, groundY); ctx.stroke();
        }

        ctx.translate(cw / 2, groundY);
        ctx.scale(scale, scale);

        const S = { t, on: playing || reduced, u, T: u * (def.dur || 6), C: pal };
        def.draw(ctx, S, VZ.motionRig);
        ctx.restore();
      };

      const tick = ts => {
        if (!visible) { raf = 0; return; }
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        t += dt;
        if (playing && !reduced) {
          u += dt / (def.dur || 6);
          if (u >= 1) {
            if (playMode === 'loop') u = 0;
            else { u = 0; playing = false; stage.classList.add('is-paused'); }
          }
        }
        renderFrame();
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (reduced) { renderFrame(); return; }
        if (!raf) { lastTs = 0; raf = requestAnimationFrame(tick); }
      };

      this._io = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          if (playMode === 'view' && !playedOnce) { playedOnce = true; triggerPlay(); }
          else if (playMode === 'loop') playing = true;
          startLoop();
        } else if (raf) {
          cancelAnimationFrame(raf); raf = 0;
        }
      }, { threshold: 0.15 });
      this._io.observe(stage);

      stage.addEventListener('click', e => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'png') {
          const a = Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `${preset || 'vizbox-motion'}.png` });
          a.click();
          VZ.toast('Downloaded PNG');
          return;
        }
        triggerPlay();
        startLoop();
      });
      stage.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerPlay(); startLoop(); }
      });
      if (playMode === 'hover') stage.addEventListener('mouseenter', () => { triggerPlay(); startLoop(); });

      this._onTheme = () => { pal = readPalette(this); renderFrame(); };
      document.addEventListener('vz:theme', this._onTheme);
      this._ro = new ResizeObserver(() => renderFrame());
      this._ro.observe(stage);

      // Immediate paint so headless screenshots always capture a rich live frame
      if (playMode === 'view' || playMode === 'loop') { playing = true; u = 0.45; }
      renderFrame();
    }

    disconnectedCallback() {
      this._io?.disconnect();
      this._ro?.disconnect();
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
    }
  }

  VZ.define('vz-motion', VzMotion);
})();
