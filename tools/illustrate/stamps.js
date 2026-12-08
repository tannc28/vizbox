/* dk-stamps — Parametric 12-joint editorial characters (bean / stick / flat) + scene props + FX badges.
   Used by <dk-scene> and extensible via DK.registerStamp(name, fn).
   Every actor stands grounded at local y = 110 inside a 100x120 coordinate box, with head near y = 24. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  // Tone resolver: maps semantic tone names to --dk-* tokens
  const TONE_COLOR = {
    ink: 'var(--dk-ink)', accent: 'var(--dk-accent)', info: 'var(--dk-accent2)',
    ok: 'var(--dk-ok)', warn: 'var(--dk-warn)', bad: 'var(--dk-bad)', idea: 'var(--dk-idea)', muted: 'var(--dk-muted)',
  };
  const TONE_SOFT = {
    ink: 'var(--dk-code)', accent: 'var(--dk-accent-soft)', info: 'var(--dk-info-bg)',
    ok: 'var(--dk-ok-bg)', warn: 'var(--dk-warn-bg)', bad: 'var(--dk-bad-bg)', idea: 'var(--dk-idea-bg)', muted: 'var(--dk-code)',
  };
  const colorOf = tone => TONE_COLOR[tone] || (tone && /^#|rgb|hsl|var\(/.test(tone) ? tone : 'var(--dk-accent)');
  const softOf = tone => TONE_SOFT[tone] || 'var(--dk-accent-soft)';

  // 16 Expressive Poses — natural curved spines & bent elbows/knees (local 100x120, ground at y=110)
  const POSES = {
    stand:         { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[48, 42], [35, 56], [33, 72]], rArm: [[52, 42], [65, 56], [67, 72]], lLeg: [[47, 74], [43, 92], [41, 108]], rLeg: [[53, 74], [57, 92], [59, 108]] },
    walk:          { head: [53, 23], spine: [[52, 35], [51, 56], [49, 74]], lArm: [[50, 42], [36, 54], [28, 66]], rArm: [[53, 42], [66, 53], [73, 64]], lLeg: [[48, 74], [38, 90], [31, 108]], rLeg: [[51, 74], [61, 90], [69, 108]] },
    run:           { head: [60, 25], spine: [[57, 37], [52, 55], [46, 72]], lArm: [[55, 42], [38, 48], [30, 38]], rArm: [[58, 43], [72, 52], [79, 43]], lLeg: [[45, 72], [30, 84], [21, 98]], rLeg: [[48, 72], [64, 86], [74, 106]] },
    'sit-desk':    { head: [44, 29], spine: [[45, 41], [43, 59], [42, 75]], lArm: [[45, 47], [58, 57], [70, 58]], rArm: [[47, 48], [60, 59], [72, 60]], lLeg: [[42, 75], [59, 77], [60, 108]], rLeg: [[45, 75], [63, 79], [65, 108]], chair: true, desk: true },
    'hold-phone':  { head: [53, 25], spine: [[51, 37], [49, 57], [49, 75]], lArm: [[49, 44], [57, 57], [68, 53]], rArm: [[52, 44], [62, 57], [70, 54]], lLeg: [[47, 75], [44, 92], [42, 108]], rLeg: [[52, 75], [56, 92], [58, 108]], handAt: [72, 50] },
    'point-right': { head: [52, 23], spine: [[51, 35], [50, 56], [49, 74]], lArm: [[49, 42], [36, 56], [35, 72]], rArm: [[52, 42], [68, 41], [85, 39]], lLeg: [[47, 74], [43, 92], [41, 108]], rLeg: [[52, 74], [57, 92], [60, 108]] },
    'point-left':  { head: [48, 23], spine: [[49, 35], [50, 56], [51, 74]], lArm: [[48, 42], [32, 41], [15, 39]], rArm: [[51, 42], [64, 56], [65, 72]], lLeg: [[48, 74], [43, 92], [40, 108]], rLeg: [[53, 74], [57, 92], [59, 108]] },
    'point-up':    { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[48, 42], [36, 56], [35, 72]], rArm: [[52, 42], [66, 33], [72, 14]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    think:         { head: [49, 24], spine: [[49, 36], [48, 56], [49, 74]], lArm: [[48, 43], [36, 58], [43, 66]], rArm: [[51, 43], [62, 50], [54, 34]], lLeg: [[47, 74], [44, 92], [43, 108]], rLeg: [[52, 74], [56, 92], [58, 108]] },
    tired:         { head: [57, 30], spine: [[54, 41], [47, 58], [46, 76]], lArm: [[52, 47], [46, 65], [47, 81]], rArm: [[55, 47], [60, 64], [62, 79]], lLeg: [[45, 76], [43, 93], [41, 108]], rLeg: [[49, 76], [54, 93], [56, 108]], handAt: [65, 77] },
    celebrate:     { head: [50, 22], spine: [[50, 34], [51, 55], [50, 73]], lArm: [[48, 41], [32, 29], [23, 14]], rArm: [[52, 41], [68, 29], [77, 14]], lLeg: [[47, 73], [40, 91], [36, 108]], rLeg: [[53, 73], [60, 91], [64, 108]] },
    shrug:         { head: [50, 24], spine: [[50, 36], [50, 56], [50, 74]], lArm: [[48, 43], [31, 52], [23, 41]], rArm: [[52, 43], [69, 52], [77, 41]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    carry:         { head: [50, 23], spine: [[50, 35], [48, 56], [49, 74]], lArm: [[49, 43], [59, 56], [71, 55]], rArm: [[51, 44], [61, 58], [73, 57]], lLeg: [[47, 74], [41, 91], [38, 108]], rLeg: [[52, 74], [58, 91], [62, 108]], handAt: [76, 50] },
    wave:          { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[48, 42], [36, 57], [36, 72]], rArm: [[52, 42], [68, 35], [75, 19]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    climb:         { head: [52, 24], spine: [[52, 36], [50, 55], [48, 72]], lArm: [[50, 42], [38, 30], [42, 16]], rArm: [[53, 42], [68, 36], [74, 24]], lLeg: [[47, 72], [35, 81], [39, 97]], rLeg: [[50, 72], [64, 88], [60, 107]] },
    happy:         { head: [50, 22], spine: [[50, 34], [51, 55], [50, 73]], lArm: [[48, 42], [34, 48], [28, 37]], rArm: [[52, 42], [66, 48], [72, 37]], lLeg: [[47, 73], [43, 91], [41, 108]], rLeg: [[53, 73], [57, 91], [59, 108]] },
  };

  function drawFace(g, [hx, hy], mood, ink) {
    const eyeY = hy - 1.5;
    if (mood === 'tired' || mood === 'stressed') {
      g.append(el('path', { d: `M${hx - 6} ${eyeY} L${hx - 2} ${eyeY + 1}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${hx + 2} ${eyeY + 1} L${hx + 6} ${eyeY}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (mood === 'happy' || mood === 'celebrate') {
      g.append(el('path', { d: `M${hx - 6} ${eyeY + 1} Q${hx - 4} ${eyeY - 2.5} ${hx - 2} ${eyeY + 1}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${hx + 2} ${eyeY + 1} Q${hx + 4} ${eyeY - 2.5} ${hx + 6} ${eyeY + 1}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
    } else {
      g.append(el('circle', { cx: hx - 3.6, cy: eyeY, r: 1.4, fill: ink }));
      g.append(el('circle', { cx: hx + 3.6, cy: eyeY, r: 1.4, fill: ink }));
    }
    const my = hy + 4.5;
    if (mood === 'happy' || mood === 'celebrate') g.append(el('path', { d: `M${hx - 4.5} ${my - 1} Q${hx} ${my + 4.5} ${hx + 4.5} ${my - 1}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
    else if (mood === 'stressed' || mood === 'worried') g.append(el('path', { d: `M${hx - 4.2} ${my + 2} Q${hx} ${my - 2.5} ${hx + 4.2} ${my + 2}`, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' }));
    else if (mood === 'tired') g.append(el('line', { x1: hx - 3.5, y1: my + 1, x2: hx + 3.5, y2: my + 1, stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    else if (mood === 'aha') g.append(el('circle', { cx: hx, cy: my + 1, r: 2.3, stroke: ink, 'stroke-width': 1.6, fill: 'none' }));
    else g.append(el('path', { d: `M${hx - 3.5} ${my} Q${hx} ${my + 2.2} ${hx + 3.5} ${my}`, stroke: ink, 'stroke-width': 1.5, 'stroke-linecap': 'round', fill: 'none' }));
  }

  function drawFx(g, [hx, hy], fx) {
    if (!fx) return;
    const x = hx + 16, y = hy - 14;
    if (fx === 'bulb') {
      g.append(el('circle', { cx: x, cy: y, r: 6.5, fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 1.6 }));
      g.append(el('line', { x1: x - 2.5, y1: y + 8, x2: x + 2.5, y2: y + 8, stroke: 'var(--dk-warn)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      for (const [dx, dy] of [[-10, 0], [10, 0], [0, -10], [-7, -7], [7, -7]]) {
        g.append(el('line', { x1: x + dx * 0.78, y1: y + dy * 0.78, x2: x + dx, y2: y + dy, stroke: 'var(--dk-warn)', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
      }
    } else if (fx === 'sweat') {
      g.append(el('path', { d: `M${x - 2} ${y} C${x - 6} ${y + 7} ${x + 2} ${y + 7} ${x - 2} ${y}Z`, fill: 'var(--dk-info-bg)', stroke: 'var(--dk-accent2)', 'stroke-width': 1.4 }));
    } else if (fx === 'question' || fx === 'bang' || fx === 'zzz') {
      const txt = fx === 'question' ? '?' : fx === 'bang' ? '!' : 'zZz';
      const tone = fx === 'bang' ? 'var(--dk-bad)' : fx === 'question' ? 'var(--dk-accent)' : 'var(--dk-muted)';
      g.append(el('text', { x, y: y + 5, fill: tone, 'font-size': fx === 'zzz' ? 11 : 16, 'font-weight': 700, 'text-anchor': 'middle' }, txt));
    } else if (fx === 'sparkle') {
      g.append(el('path', { d: `M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`, fill: 'var(--dk-warn)' }));
    } else if (fx === 'zap') {
      g.append(el('path', { d: `M${x + 2} ${y - 8} L${x - 4} ${y + 1} L${x} ${y + 1} L${x - 2} ${y + 9} L${x + 5} ${y - 1} L${x + 1} ${y - 1} Z`, fill: 'var(--dk-warn)' }));
    } else if (fx === 'heart') {
      g.append(el('path', { d: `M${x} ${y + 5} C${x - 8} ${y - 1} ${x - 7} ${y - 8} ${x} ${y - 3} C${x + 7} ${y - 8} ${x + 8} ${y - 1} ${x} ${y + 5} Z`, fill: 'var(--dk-bad)' }));
    }
  }

  function drawHeldProp(g, prop, pt, ink) {
    if (!prop) return;
    const [x, y] = pt;
    if (prop === 'phone') {
      g.append(el('rect', { x: x - 4, y: y - 9, width: 9, height: 15, rx: 2, fill: 'var(--dk-info-bg)', stroke: ink, 'stroke-width': 1.6 }));
      g.append(el('line', { x1: x - 1, y1: y + 3.5, x2: x + 2, y2: y + 3.5, stroke: ink, 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
    } else if (prop === 'laptop') {
      g.append(el('path', { d: `M${x - 6} ${y + 4} L${x + 12} ${y + 4} L${x + 16} ${y - 8} L${x + 1} ${y - 8} Z`, fill: 'var(--dk-info-bg)', stroke: ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: x - 10, y1: y + 5, x2: x + 15, y2: y + 5, stroke: ink, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    } else if (prop === 'box') {
      g.append(el('rect', { x: x - 4, y: y - 10, width: 18, height: 16, rx: 2, fill: 'var(--dk-warn-bg)', stroke: ink, 'stroke-width': 1.7 }));
      g.append(el('line', { x1: x + 5, y1: y - 10, x2: x + 5, y2: y - 3, stroke: ink, 'stroke-width': 1.4 }));
    } else if (prop === 'coffee') {
      g.append(el('rect', { x: x - 3, y: y - 7, width: 9, height: 10, rx: 1.5, fill: 'var(--dk-warn-bg)', stroke: ink, 'stroke-width': 1.5 }));
      g.append(el('path', { d: `M${x + 6} ${y - 5} C${x + 10} ${y - 5} ${x + 10} ${y + 1} ${x + 6} ${y + 1}`, fill: 'none', stroke: ink, 'stroke-width': 1.4 }));
    } else if (prop === 'clipboard') {
      g.append(el('rect', { x: x - 4, y: y - 10, width: 12, height: 16, rx: 1.5, fill: 'var(--dk-surface)', stroke: ink, 'stroke-width': 1.5 }));
      g.append(el('line', { x1: x - 1, y1: y - 5, x2: x + 5, y2: y - 5, stroke: 'var(--dk-muted)', 'stroke-width': 1.3 }));
      g.append(el('line', { x1: x - 1, y1: y - 1, x2: x + 5, y2: y - 1, stroke: 'var(--dk-muted)', 'stroke-width': 1.3 }));
    } else if (prop === 'qr') {
      g.append(el('rect', { x: x - 4, y: y - 8, width: 13, height: 13, rx: 2, fill: 'var(--dk-surface)', stroke: ink, 'stroke-width': 1.5 }));
      g.append(el('rect', { x: x - 1.5, y: y - 5.5, width: 3.5, height: 3.5, fill: ink }));
      g.append(el('rect', { x: x + 3.5, y: y - 5.5, width: 3.5, height: 3.5, fill: ink }));
      g.append(el('rect', { x: x - 1.5, y: y - 0.5, width: 3.5, height: 3.5, fill: ink }));
    }
  }

  function drawSingleActor(opts) {
    const body = opts.body || 'bean';
    const poseName = POSES[opts.pose] ? opts.pose : 'stand';
    const p = POSES[poseName];
    const mood = opts.mood || (poseName === 'tired' ? 'tired' : poseName === 'celebrate' || poseName === 'happy' ? 'happy' : 'neutral');
    const ink = 'var(--dk-ink)';
    const accent = colorOf(opts.tone || 'accent');
    const soft = softOf(opts.tone || 'accent');
    const g = el('g', { class: 'dk-actor', 'data-body': body, 'data-pose': poseName });

    // Ground shadow ellipse so actor feels anchored in space
    if (opts.ground !== 'none') {
      g.append(el('ellipse', { cx: 50, cy: 110, rx: 21, ry: 4.2, fill: 'var(--dk-ink)', opacity: '0.1', 'data-keep': '1' }));
    }

    // Optional desk + chair for sit-desk pose
    if (p.chair) {
      g.append(el('path', { d: 'M30 56 L32 82 L54 82 M36 82 L34 109 M50 82 L52 109', stroke: 'var(--dk-muted)', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }));
    }
    if (p.desk) {
      g.append(el('path', { d: 'M62 63 L96 63 M68 63 L68 109 M90 63 L90 109', stroke: 'var(--dk-muted)', 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none' }));
    }

    const limb = pts => `M${pts[0][0]} ${pts[0][1]} Q${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`;
    const [sp0, sp1, sp2] = p.spine;
    const [hx, hy] = p.head;

    // Legs first
    const legW = body === 'flat' ? 4.2 : 2.5;
    g.append(el('path', { d: limb(p.lLeg), stroke: ink, 'stroke-width': legW, 'stroke-linecap': 'round', fill: 'none' }));
    g.append(el('path', { d: limb(p.rLeg), stroke: ink, 'stroke-width': legW, 'stroke-linecap': 'round', fill: 'none' }));

    // Torso by body style
    if (body === 'stick') {
      g.append(el('path', { d: `M${sp0[0]} ${sp0[1]} Q${sp1[0]} ${sp1[1]} ${sp2[0]} ${sp2[1]}`, stroke: ink, 'stroke-width': 2.7, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (body === 'bean') {
      const cx = (sp0[0] + sp2[0]) / 2, cy = (sp0[1] + sp2[1]) / 2;
      const dx = sp0[0] - sp2[0], dy = sp0[1] - sp2[1];
      const ang = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;
      g.append(el('rect', { x: cx - 12, y: cy - 19, width: 24, height: 38, rx: 12, fill: soft, stroke: accent, 'stroke-width': 2.1, transform: `rotate(${ang.toFixed(1)} ${cx} ${cy})` }));
    } else { // flat geometric shirt torso
      g.append(el('path', {
        d: `M${sp0[0] - 11} ${sp0[1] + 2} Q${sp0[0]} ${sp0[1] - 2} ${sp0[0] + 11} ${sp0[1] + 2} L${sp2[0] + 13} ${sp2[1] + 1} L${sp2[0] - 13} ${sp2[1] + 1} Z`,
        fill: accent, stroke: ink, 'stroke-width': 1.8, 'stroke-linejoin': 'round',
      }));
    }

    // Arms
    const armW = body === 'flat' ? 3.4 : 2.4;
    g.append(el('path', { d: limb(p.lArm), stroke: ink, 'stroke-width': armW, 'stroke-linecap': 'round', fill: 'none' }));
    g.append(el('path', { d: limb(p.rArm), stroke: ink, 'stroke-width': armW, 'stroke-linecap': 'round', fill: 'none' }));

    // Head
    const r = body === 'bean' ? 11.5 : 10.5;
    g.append(el('circle', { cx: hx, cy: hy, r, fill: 'var(--dk-surface)', stroke: ink, 'stroke-width': 2.2 }));
    drawFace(g, [hx, hy], mood, ink);

    // Held prop
    const propPt = p.handAt || (poseName === 'sit-desk' ? [76, 56] : p.rArm[2]);
    if (opts.prop) drawHeldProp(g, opts.prop, propPt, ink);

    // Auto FX if tired/stressed/aha and not overridden
    const fx = opts.fx || (mood === 'aha' ? 'bulb' : mood === 'stressed' ? 'sweat' : null);
    drawFx(g, [hx, hy], fx);

    return g;
  }

  function drawActor(opts = {}) {
    if (opts.pose === 'crowd') {
      const g = el('g', { class: 'dk-actor dk-crowd' });
      const people = [
        { dx: -26, dy: 4, scale: 0.86, pose: 'walk', tone: 'muted' },
        { dx: 24, dy: 3, scale: 0.9, pose: 'stand', tone: 'info' },
        { dx: 0, dy: 0, scale: 1, pose: 'stand', tone: opts.tone || 'accent' },
      ];
      people.forEach(p => {
        const sub = drawSingleActor({ ...opts, pose: p.pose, tone: p.tone, prop: p.dx === 0 ? opts.prop : null, fx: p.dx === 0 ? opts.fx : null });
        sub.setAttribute('transform', `translate(${p.dx},${p.dy}) scale(${p.scale})`);
        g.append(sub);
      });
      return g;
    }
    const g = drawSingleActor(opts);
    if (opts.flip) g.setAttribute('transform', 'translate(100,0) scale(-1,1)');
    return g;
  }

  // ---------- Scene Props Registry (local 100x100, grounded near y=90) ----------
  const PROPS = {
    door(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('rect', { x: 24, y: 12, width: 52, height: 78, rx: 4, fill: bg, stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 32, y: 20, width: 36, height: 26, rx: 2, fill: 'var(--dk-surface)', stroke: c, 'stroke-width': 1.5 }));
      g.append(el('circle', { cx: 66, cy: 56, r: 3.2, fill: c }));
      return g;
    },
    desk(o) {
      const g = el('g'), bg = softOf(o.tone || 'info');
      g.append(el('rect', { x: 10, y: 44, width: 80, height: 9, rx: 3, fill: bg, stroke: 'var(--dk-ink)', 'stroke-width': 2 }));
      g.append(el('line', { x1: 18, y1: 53, x2: 18, y2: 88, stroke: 'var(--dk-ink)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 82, y1: 53, x2: 82, y2: 88, stroke: 'var(--dk-ink)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 32, y: 22, width: 36, height: 22, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 1.8 }));
      return g;
    },
    gate(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 14, y: 40, width: 20, height: 48, rx: 4, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 66, y: 40, width: 20, height: 48, rx: 4, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 34, y: 50, width: 32, height: 8, rx: 3, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.8 }));
      g.append(el('circle', { cx: 24, cy: 50, r: 4, fill: 'var(--dk-ok)' }));
      g.append(el('rect', { x: 71, y: 47, width: 10, height: 10, rx: 1.5, fill: 'var(--dk-info-bg)', stroke: c, 'stroke-width': 1.4 }));
      return g;
    },
    camera(o) {
      const g = el('g'), c = colorOf(o.tone || 'info');
      const dir = o.fov || 'right';
      if (dir !== 'none') {
        const poly = dir === 'left' ? '34,42 -55,10 -55,82' : dir === 'down' ? '50,54 12,135 88,135' : '66,42 155,10 155,82';
        g.append(el('polygon', { points: poly, fill: c, opacity: '0.13', 'data-keep': '1' }));
      }
      g.append(el('rect', { x: 24, y: 30, width: 42, height: 26, rx: 6, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('circle', { cx: 66, cy: 43, r: 7, fill: softOf(o.tone || 'info'), stroke: c, 'stroke-width': 2 }));
      g.append(el('circle', { cx: 34, cy: 38, r: 2.5, fill: 'var(--dk-bad)' }));
      return g;
    },
    fence() {
      const g = el('g');
      for (const x of [14, 38, 62, 86]) g.append(el('line', { x1: x, y1: 26, x2: x, y2: 88, stroke: 'var(--dk-ink)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
      for (const y of [38, 58, 76]) g.append(el('line', { x1: 6, y1: y, x2: 94, y2: y, stroke: 'var(--dk-muted)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
      return g;
    },
    phone(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 28, y: 12, width: 44, height: 76, rx: 9, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 33, y: 22, width: 34, height: 52, rx: 3, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.2 }));
      g.append(el('line', { x1: 44, y1: 17, x2: 56, y2: 17, stroke: 'var(--dk-muted)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      return g;
    },
    laptop(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 18, y: 20, width: 64, height: 44, rx: 5, fill: softOf(o.tone || 'accent'), stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('path', { d: 'M8 68 L92 68 L86 76 L14 76 Z', fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 28, y1: 34, x2: 58, y2: 34, stroke: c, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 28, y1: 44, x2: 68, y2: 44, stroke: 'var(--dk-muted)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      return g;
    },
    browser(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 10, y: 16, width: 80, height: 68, rx: 8, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('line', { x1: 10, y1: 32, x2: 90, y2: 32, stroke: 'var(--dk-line)', 'stroke-width': 1.8 }));
      g.append(el('circle', { cx: 20, cy: 24, r: 2.5, fill: '#f87171' }));
      g.append(el('circle', { cx: 29, cy: 24, r: 2.5, fill: '#fbbf24' }));
      g.append(el('circle', { cx: 38, cy: 24, r: 2.5, fill: '#34d399' }));
      g.append(el('rect', { x: 20, y: 42, width: 60, height: 12, rx: 3, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.2 }));
      g.append(el('rect', { x: 20, y: 60, width: 28, height: 14, rx: 3, fill: 'var(--dk-code)' }));
      g.append(el('rect', { x: 52, y: 60, width: 28, height: 14, rx: 3, fill: 'var(--dk-code)' }));
      return g;
    },
    server(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      for (const y of [16, 42, 68]) {
        g.append(el('rect', { x: 16, y, width: 68, height: 20, rx: 4, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2 }));
        g.append(el('circle', { cx: 26, cy: y + 10, r: 2.8, fill: c }));
        g.append(el('line', { x1: 36, y1: y + 10, x2: 74, y2: y + 10, stroke: 'var(--dk-muted)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      }
      return g;
    },
    db(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M20 26 L20 74 C20 82 80 82 80 74 L80 26', fill: bg, stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('ellipse', { cx: 50, cy: 26, rx: 30, ry: 10, fill: 'var(--dk-surface)', stroke: c, 'stroke-width': 2.2 }));
      g.append(el('path', { d: 'M20 50 C20 58 80 58 80 50', fill: 'none', stroke: c, 'stroke-width': 1.6 }));
      return g;
    },
    cloud(o) {
      const g = el('g'), c = colorOf(o.tone || 'info'), bg = softOf(o.tone || 'info');
      g.append(el('path', { d: 'M28 72 H72 C82 72 88 65 88 56 C88 48 82 42 74 41 C71 27 59 19 46 21 C34 23 26 32 25 43 C16 44 10 51 10 59 C10 67 17 72 28 72 Z', fill: bg, stroke: c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
      return g;
    },
    box(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('rect', { x: 16, y: 24, width: 68, height: 58, rx: 8, fill: bg, stroke: c, 'stroke-width': 2.2 }));
      return g;
    },
    clock(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn');
      g.append(el('circle', { cx: 50, cy: 50, r: 32, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('path', { d: 'M50 30 L50 50 L64 58', fill: 'none', stroke: c, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      return g;
    },
    lock(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M34 44 V32 C34 22 66 22 66 32 V44', fill: 'none', stroke: 'var(--dk-ink)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 24, y: 44, width: 52, height: 38, rx: 7, fill: bg, stroke: c, 'stroke-width': 2.2 }));
      g.append(el('circle', { cx: 50, cy: 61, r: 4, fill: c }));
      return g;
    },
    warning(o) {
      const g = el('g');
      g.append(el('path', { d: 'M50 14 L88 82 L12 82 Z', fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 50, y1: 38, x2: 50, y2: 60, stroke: 'var(--dk-warn)', 'stroke-width': 3.2, 'stroke-linecap': 'round' }));
      g.append(el('circle', { cx: 50, cy: 71, r: 2.5, fill: 'var(--dk-warn)' }));
      return g;
    },
    lightbulb(o) {
      const g = el('g');
      g.append(el('circle', { cx: 50, cy: 40, r: 22, fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 40, y: 62, width: 20, height: 14, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 2 }));
      g.append(el('line', { x1: 42, y1: 81, x2: 58, y2: 81, stroke: 'var(--dk-ink)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      return g;
    },
    house(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('path', { d: 'M14 48 L50 18 L86 48', fill: 'none', stroke: c, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: 22, y: 46, width: 56, height: 40, rx: 3, fill: bg, stroke: 'var(--dk-ink)', 'stroke-width': 2.2 }));
      g.append(el('rect', { x: 42, y: 60, width: 16, height: 26, rx: 2, fill: 'var(--dk-surface)', stroke: 'var(--dk-ink)', 'stroke-width': 1.8 }));
      return g;
    },
  };

  function drawProp(kind, opts = {}) {
    // 1. User-registered custom stamp wins
    if (DK.stamps.has(kind)) {
      const fn = DK.stamps.get(kind);
      if (typeof fn === 'function') return fn(opts, el);
      const g = el('g'); g.innerHTML = String(fn); return g;
    }
    // 2. Built-in prop
    if (PROPS[kind]) return PROPS[kind](opts);
    // 3. Fallback: render any icon from DK.icons / DK_ICONS inside a clean card badge
    const iconName = kind.replace(/^icon:/, '');
    const ico = DK.icons[iconName] || (window.DK_ICONS && window.DK_ICONS[iconName]);
    const g = el('g'), c = colorOf(opts.tone || 'accent'), bg = softOf(opts.tone || 'accent');
    g.append(el('rect', { x: 16, y: 16, width: 68, height: 68, rx: 14, fill: bg, stroke: c, 'stroke-width': 2.2 }));
    if (ico) {
      const ig = el('g', { transform: 'translate(32,32) scale(1.5)', fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      ig.innerHTML = ico;
      g.append(ig);
    }
    return g;
  }

  window.DK_STAMPS = { POSES, PROPS, drawActor, drawProp, colorOf, softOf, el };
})();
