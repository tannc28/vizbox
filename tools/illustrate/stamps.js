/* dk-stamps — Clean modern vector characters (bean / flat / stick) + architectural props + FX badges.
   Used by <dk-scene> and extensible via DK.registerStamp(name, fn).
   Designed for crisp Swiss vector clarity (subtle layered fills, refined 1.5px strokes, zero clip-art bulk). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  const TONE_COLOR = {
    ink: 'var(--dk-ink)', accent: 'var(--dk-accent)', info: 'var(--dk-accent2)',
    ok: 'var(--dk-ok)', warn: 'var(--dk-warn)', bad: 'var(--dk-bad)', idea: 'var(--dk-idea)', muted: 'var(--dk-muted)',
  };
  const TONE_SOFT = {
    ink: 'var(--dk-code)', accent: 'var(--dk-accent-soft)', info: 'var(--dk-info-bg)',
    ok: 'var(--dk-ok-bg)', warn: 'var(--dk-warn-bg)', bad: 'var(--dk-bad-bg)', idea: 'var(--dk-idea-bg)', muted: 'var(--dk-surface)',
  };
  const colorOf = tone => TONE_COLOR[tone] || (tone && /^#|rgb|hsl|var\(/.test(tone) ? tone : 'var(--dk-accent)');
  const softOf = tone => TONE_SOFT[tone] || 'var(--dk-accent-soft)';

  // 16 Expressive Poses (local 100x120 box, grounded at y=110)
  const POSES = {
    stand:         { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[47, 42], [35, 56], [34, 71]], rArm: [[53, 42], [65, 56], [66, 71]], lLeg: [[46, 74], [43, 92], [42, 108]], rLeg: [[54, 74], [57, 92], [58, 108]] },
    walk:          { head: [53, 23], spine: [[52, 35], [51, 56], [49, 74]], lArm: [[50, 42], [37, 54], [30, 66]], rArm: [[53, 42], [65, 53], [72, 64]], lLeg: [[47, 74], [39, 90], [33, 108]], rLeg: [[52, 74], [61, 90], [68, 108]] },
    run:           { head: [59, 25], spine: [[56, 37], [52, 55], [47, 72]], lArm: [[54, 42], [39, 48], [31, 39]], rArm: [[57, 43], [71, 52], [78, 44]], lLeg: [[46, 72], [32, 84], [23, 98]], rLeg: [[49, 72], [64, 86], [73, 106]] },
    'sit-desk':    { head: [44, 29], spine: [[45, 41], [43, 59], [42, 75]], lArm: [[45, 47], [58, 57], [70, 58]], rArm: [[47, 48], [60, 59], [72, 60]], lLeg: [[42, 75], [58, 77], [59, 108]], rLeg: [[45, 75], [62, 79], [64, 108]], chair: true, desk: true },
    'hold-phone':  { head: [53, 25], spine: [[51, 37], [49, 57], [49, 75]], lArm: [[49, 44], [57, 57], [68, 53]], rArm: [[52, 44], [62, 57], [70, 54]], lLeg: [[47, 75], [44, 92], [43, 108]], rLeg: [[52, 75], [56, 92], [58, 108]], handAt: [72, 50] },
    'point-right': { head: [52, 23], spine: [[51, 35], [50, 56], [49, 74]], lArm: [[49, 42], [36, 56], [35, 72]], rArm: [[52, 42], [68, 41], [84, 39]], lLeg: [[47, 74], [43, 92], [41, 108]], rLeg: [[52, 74], [57, 92], [60, 108]] },
    'point-left':  { head: [48, 23], spine: [[49, 35], [50, 56], [51, 74]], lArm: [[48, 42], [32, 41], [16, 39]], rArm: [[51, 42], [64, 56], [65, 72]], lLeg: [[48, 74], [43, 92], [40, 108]], rLeg: [[53, 74], [57, 92], [59, 108]] },
    'point-up':    { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[48, 42], [36, 56], [35, 72]], rArm: [[52, 42], [65, 33], [71, 15]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    think:         { head: [49, 24], spine: [[49, 36], [48, 56], [49, 74]], lArm: [[48, 43], [36, 58], [43, 66]], rArm: [[51, 43], [61, 50], [54, 34]], lLeg: [[47, 74], [44, 92], [43, 108]], rLeg: [[52, 74], [56, 92], [58, 108]] },
    tired:         { head: [56, 30], spine: [[53, 41], [47, 58], [46, 76]], lArm: [[51, 47], [46, 64], [47, 79]], rArm: [[54, 47], [59, 63], [61, 78]], lLeg: [[45, 76], [43, 93], [41, 108]], rLeg: [[50, 76], [54, 93], [56, 108]], handAt: [65, 76] },
    celebrate:     { head: [50, 22], spine: [[50, 34], [50, 55], [50, 73]], lArm: [[47, 41], [33, 30], [25, 16]], rArm: [[53, 41], [67, 30], [75, 16]], lLeg: [[47, 73], [41, 91], [38, 108]], rLeg: [[53, 73], [59, 91], [62, 108]] },
    shrug:         { head: [50, 24], spine: [[50, 36], [50, 56], [50, 74]], lArm: [[47, 43], [32, 52], [25, 42]], rArm: [[53, 43], [68, 52], [75, 42]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    carry:         { head: [50, 23], spine: [[50, 35], [48, 56], [49, 74]], lArm: [[49, 43], [59, 56], [71, 55]], rArm: [[51, 44], [61, 58], [73, 57]], lLeg: [[47, 74], [41, 91], [38, 108]], rLeg: [[52, 74], [58, 91], [62, 108]], handAt: [76, 50] },
    wave:          { head: [50, 23], spine: [[50, 35], [50, 56], [50, 74]], lArm: [[48, 42], [36, 57], [36, 72]], rArm: [[52, 42], [67, 35], [74, 20]], lLeg: [[47, 74], [44, 92], [42, 108]], rLeg: [[53, 74], [56, 92], [58, 108]] },
    climb:         { head: [52, 24], spine: [[52, 36], [50, 55], [48, 72]], lArm: [[50, 42], [38, 30], [42, 16]], rArm: [[53, 42], [68, 36], [74, 24]], lLeg: [[47, 72], [35, 81], [39, 97]], rLeg: [[50, 72], [64, 88], [60, 107]] },
    happy:         { head: [50, 22], spine: [[50, 34], [50, 55], [50, 73]], lArm: [[47, 42], [34, 48], [29, 37]], rArm: [[53, 42], [66, 48], [71, 37]], lLeg: [[47, 73], [43, 91], [41, 108]], rLeg: [[53, 73], [57, 91], [59, 108]] },
  };

  // Minimalist editorial facial expressions (clean subtle dots & delicate arcs — never cartoonish)
  function drawFace(g, [hx, hy], mood, ink) {
    const eyeY = hy - 1;
    if (mood === 'tired' || mood === 'stressed') {
      g.append(el('line', { x1: hx - 5.2, y1: eyeY, x2: hx - 2, y2: eyeY + 0.8, stroke: ink, 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: hx + 2, y1: eyeY + 0.8, x2: hx + 5.2, y2: eyeY, stroke: ink, 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
    } else if (mood === 'happy' || mood === 'celebrate') {
      g.append(el('path', { d: `M${hx - 5.2} ${eyeY + 0.6} Q${hx - 3.5} ${eyeY - 2} ${hx - 1.8} ${eyeY + 0.6}`, stroke: ink, 'stroke-width': 1.35, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${hx + 1.8} ${eyeY + 0.6} Q${hx + 3.5} ${eyeY - 2} ${hx + 5.2} ${eyeY + 0.6}`, stroke: ink, 'stroke-width': 1.35, 'stroke-linecap': 'round', fill: 'none' }));
    } else {
      g.append(el('circle', { cx: hx - 3.2, cy: eyeY, r: 1.15, fill: ink }));
      g.append(el('circle', { cx: hx + 3.2, cy: eyeY, r: 1.15, fill: ink }));
    }
    const my = hy + 3.8;
    if (mood === 'happy' || mood === 'celebrate') g.append(el('path', { d: `M${hx - 3.4} ${my - 0.5} Q${hx} ${my + 2.8} ${hx + 3.4} ${my - 0.5}`, stroke: ink, 'stroke-width': 1.3, 'stroke-linecap': 'round', fill: 'none' }));
    else if (mood === 'stressed' || mood === 'worried') g.append(el('path', { d: `M${hx - 3.2} ${my + 1.4} Q${hx} ${my - 1.4} ${hx + 3.2} ${my + 1.4}`, stroke: ink, 'stroke-width': 1.3, 'stroke-linecap': 'round', fill: 'none' }));
    else if (mood === 'tired') g.append(el('line', { x1: hx - 2.6, y1: my + 0.5, x2: hx + 2.6, y2: my + 0.5, stroke: ink, 'stroke-width': 1.3, 'stroke-linecap': 'round' }));
    else if (mood === 'aha') g.append(el('circle', { cx: hx, cy: my + 0.8, r: 1.8, stroke: ink, 'stroke-width': 1.3, fill: 'none' }));
    else g.append(el('path', { d: `M${hx - 2.4} ${my} Q${hx} ${my + 1.4} ${hx + 2.4} ${my}`, stroke: ink, 'stroke-width': 1.2, 'stroke-linecap': 'round', fill: 'none' }));
  }

  function drawFx(g, [hx, hy], fx) {
    if (!fx) return;
    const x = hx + 16, y = hy - 13;
    if (fx === 'bulb') {
      g.append(el('circle', { cx: x, cy: y, r: 6, fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 1.4 }));
      g.append(el('line', { x1: x - 2.2, y1: y + 7.5, x2: x + 2.2, y2: y + 7.5, stroke: 'var(--dk-warn)', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
    } else if (fx === 'check') {
      g.append(el('circle', { cx: x, cy: y, r: 7.5, fill: 'var(--dk-ok-bg)', stroke: 'var(--dk-ok)', 'stroke-width': 1.4 }));
      g.append(el('path', { d: `M${x - 3.2} ${y + 0.2} L${x - 0.8} ${y + 2.8} L${x + 3.6} ${y - 2.4}`, fill: 'none', stroke: 'var(--dk-ok)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    } else if (fx === 'alert' || fx === 'bang') {
      g.append(el('circle', { cx: x, cy: y, r: 7.5, fill: 'var(--dk-bad-bg)', stroke: 'var(--dk-bad)', 'stroke-width': 1.4 }));
      g.append(el('text', { x, y: y + 4, fill: 'var(--dk-bad)', 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle' }, '!'));
    } else if (fx === 'sweat') {
      g.append(el('path', { d: `M${x - 2} ${y} C${x - 5.5} ${y + 6.5} ${x + 1.5} ${y + 6.5} ${x - 2} ${y}Z`, fill: 'var(--dk-info-bg)', stroke: 'var(--dk-accent)', 'stroke-width': 1.3 }));
    } else if (fx === 'question' || fx === 'zzz') {
      const txt = fx === 'question' ? '?' : 'zZz';
      const tone = fx === 'question' ? 'var(--dk-accent)' : 'var(--dk-muted)';
      g.append(el('text', { x, y: y + 4, fill: tone, 'font-size': fx === 'zzz' ? 10 : 14, 'font-weight': 700, 'text-anchor': 'middle' }, txt));
    } else if (fx === 'sparkle' || fx === 'spark') {
      g.append(el('path', { d: `M${x} ${y - 6.5} L${x + 1.8} ${y - 1.8} L${x + 6.5} ${y} L${x + 1.8} ${y + 1.8} L${x} ${y + 6.5} L${x - 1.8} ${y + 1.8} L${x - 6.5} ${y} L${x - 1.8} ${y - 1.8} Z`, fill: 'var(--dk-warn)' }));
    } else if (fx === 'heart') {
      g.append(el('path', { d: `M${x} ${y + 4.5} C${x - 7} ${y - 1} ${x - 6} ${y - 7} ${x} ${y - 2.5} C${x + 6} ${y - 7} ${x + 7} ${y - 1} ${x} ${y + 4.5} Z`, fill: 'var(--dk-bad)' }));
    }
  }

  function drawHeldProp(g, prop, pt, ink) {
    if (!prop) return;
    const [x, y] = pt;
    if (prop === 'phone') {
      g.append(el('rect', { x: x - 4, y: y - 8.5, width: 8.5, height: 14, rx: 2, fill: 'var(--dk-bg)', stroke: ink, 'stroke-width': 1.35 }));
      g.append(el('rect', { x: x - 2.6, y: y - 6.2, width: 5.7, height: 9.2, rx: 1, fill: 'var(--dk-info-bg)' }));
    } else if (prop === 'laptop') {
      g.append(el('path', { d: `M${x - 5} ${y + 4} L${x + 12} ${y + 4} L${x + 15.5} ${y - 7.5} L${x + 1} ${y - 7.5} Z`, fill: 'var(--dk-info-bg)', stroke: ink, 'stroke-width': 1.35, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: x - 8, y1: y + 4.8, x2: x + 15, y2: y + 4.8, stroke: ink, 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
    } else if (prop === 'box') {
      g.append(el('rect', { x: x - 4, y: y - 9, width: 16, height: 14, rx: 2, fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 1.4 }));
    } else if (prop === 'coffee') {
      g.append(el('rect', { x: x - 3, y: y - 7, width: 8.5, height: 9.5, rx: 1.5, fill: 'var(--dk-warn-bg)', stroke: ink, 'stroke-width': 1.3 }));
    } else if (prop === 'qr') {
      g.append(el('rect', { x: x - 4.5, y: y - 7.5, width: 12, height: 12, rx: 2, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.2 }));
      g.append(el('rect', { x: x - 2.2, y: y - 5.2, width: 3, height: 3, rx: 0.4, fill: 'var(--dk-ink)' }));
      g.append(el('rect', { x: x + 2.2, y: y - 5.2, width: 3, height: 3, rx: 0.4, fill: 'var(--dk-ink)' }));
      g.append(el('rect', { x: x - 2.2, y: y - 0.8, width: 3, height: 3, rx: 0.4, fill: 'var(--dk-ink)' }));
      g.append(el('rect', { x: x + 2.5, y: y - 0.5, width: 2.2, height: 2.2, rx: 0.4, fill: 'var(--dk-accent)' }));
    }
  }

  function drawSingleActor(opts) {
    const body = opts.body || 'bean';
    const poseName = POSES[opts.pose] ? opts.pose : 'stand';
    const p = POSES[poseName];
    const mood = opts.mood || (poseName === 'tired' ? 'tired' : poseName === 'celebrate' || poseName === 'happy' ? 'happy' : 'neutral');
    const ink = 'var(--dk-ink2)';
    const accent = colorOf(opts.tone || 'accent');
    const soft = softOf(opts.tone || 'accent');
    const g = el('g', { class: 'dk-actor', 'data-body': body, 'data-pose': poseName });

    if (opts.ground !== 'none') {
      g.append(el('ellipse', { cx: 50, cy: 110, rx: 18, ry: 3.4, fill: 'var(--dk-ink)', opacity: '0.07', 'data-keep': '1' }));
    }
    if (p.chair) {
      g.append(el('path', { d: 'M31 58 L33 82 L54 82 M37 82 L35 109 M50 82 L52 109', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }));
    }
    if (p.desk) {
      g.append(el('path', { d: 'M62 63 L95 63 M68 63 L68 109 M89 63 L89 109', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.9, 'stroke-linecap': 'round', fill: 'none' }));
    }

    const limb = pts => `M${pts[0][0]} ${pts[0][1]} Q${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`;
    const [sp0, sp1, sp2] = p.spine;
    const [hx, hy] = p.head;

    // Legs (sleek refined weight)
    const legW = body === 'flat' ? 3.2 : 2.1;
    g.append(el('path', { d: limb(p.lLeg), stroke: ink, 'stroke-width': legW, 'stroke-linecap': 'round', fill: 'none' }));
    g.append(el('path', { d: limb(p.rLeg), stroke: ink, 'stroke-width': legW, 'stroke-linecap': 'round', fill: 'none' }));

    // Torso
    if (body === 'stick') {
      g.append(el('path', { d: `M${sp0[0]} ${sp0[1]} Q${sp1[0]} ${sp1[1]} ${sp2[0]} ${sp2[1]}`, stroke: accent, 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (body === 'bean') {
      const cx = (sp0[0] + sp2[0]) / 2, cy = (sp0[1] + sp2[1]) / 2;
      const dx = sp0[0] - sp2[0], dy = sp0[1] - sp2[1];
      const ang = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;
      g.append(el('rect', { x: cx - 11.5, y: cy - 18.5, width: 23, height: 37, rx: 11.5, fill: soft, stroke: accent, 'stroke-width': 1.7, transform: `rotate(${ang.toFixed(1)} ${cx} ${cy})` }));
    } else {
      // Clean Notion/Figma flat geometric jacket torso (NO heavy black outline!)
      g.append(el('path', {
        d: `M${sp0[0] - 10.5} ${sp0[1] + 2} Q${sp0[0]} ${sp0[1] - 2.5} ${sp0[0] + 10.5} ${sp0[1] + 2} L${sp2[0] + 12.5} ${sp2[1] + 1} Q${sp2[0]} ${sp2[1] + 3} ${sp2[0] - 12.5} ${sp2[1] + 1} Z`,
        fill: soft, stroke: accent, 'stroke-width': 1.6, 'stroke-linejoin': 'round',
      }));
    }

    // Arms
    const armW = body === 'flat' ? 2.6 : 2;
    g.append(el('path', { d: limb(p.lArm), stroke: ink, 'stroke-width': armW, 'stroke-linecap': 'round', fill: 'none' }));
    g.append(el('path', { d: limb(p.rArm), stroke: ink, 'stroke-width': armW, 'stroke-linecap': 'round', fill: 'none' }));

    // Head (crisp soft surface fill + fine 1.6px stroke)
    const r = body === 'bean' ? 10.5 : 9.8;
    g.append(el('circle', { cx: hx, cy: hy, r, fill: 'var(--dk-bg)', stroke: ink, 'stroke-width': 1.6 }));
    drawFace(g, [hx, hy], mood, ink);

    const propPt = p.handAt || (poseName === 'sit-desk' ? [76, 56] : p.rArm[2]);
    if (opts.prop) drawHeldProp(g, opts.prop, propPt, ink);

    const fx = opts.fx || (mood === 'aha' ? 'bulb' : mood === 'stressed' ? 'sweat' : null);
    drawFx(g, [hx, hy], fx);

    return g;
  }

  function drawActor(opts = {}) {
    if (opts.pose === 'crowd') {
      const g = el('g', { class: 'dk-actor dk-crowd' });
      const people = [
        { dx: -25, dy: 4, scale: 0.86, pose: 'walk', tone: 'muted', mood: 'neutral' },
        { dx: 23, dy: 3, scale: 0.88, pose: 'stand', tone: 'info', mood: 'neutral' },
        { dx: 0, dy: 0, scale: 0.98, pose: 'stand', tone: opts.tone || 'accent', mood: opts.mood || 'neutral' },
      ];
      people.forEach(p => {
        const sub = drawSingleActor({ ...opts, pose: p.pose, tone: p.tone, mood: p.mood, prop: p.dx === 0 ? opts.prop : null, fx: p.dx === 0 ? opts.fx : null });
        sub.setAttribute('transform', `translate(${p.dx},${p.dy}) scale(${p.scale})`);
        g.append(sub);
      });
      return g;
    }
    const g = drawSingleActor(opts);
    if (opts.flip) g.setAttribute('transform', 'translate(100,0) scale(-1,1)');
    return g;
  }

  // ---------- Crisp Architectural Props Registry (local 100x100, 1.5px Swiss vector strokes) ----------
  const PROPS = {
    door(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('rect', { x: 24, y: 14, width: 52, height: 74, rx: 6, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 30, y: 20, width: 40, height: 28, rx: 4, fill: bg, stroke: c, 'stroke-width': 1.3 }));
      g.append(el('rect', { x: 30, y: 54, width: 40, height: 10, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-line)', 'stroke-width': 1.2 }));
      g.append(el('circle', { cx: 65, cy: 59, r: 2.4, fill: c }));
      return g;
    },
    desk(o) {
      const g = el('g'), c = colorOf(o.tone || 'info'), bg = softOf(o.tone || 'info');
      g.append(el('rect', { x: 10, y: 48, width: 80, height: 7, rx: 3, fill: bg, stroke: c, 'stroke-width': 1.4 }));
      g.append(el('line', { x1: 18, y1: 55, x2: 18, y2: 88, stroke: 'var(--dk-ink2)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 82, y1: 55, x2: 82, y2: 88, stroke: 'var(--dk-ink2)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 30, y: 24, width: 40, height: 22, rx: 4, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
      return g;
    },
    gate(o) {
      // Modern optical QR turnstile (sleek pillars + status LED + translucent glass barrier wing)
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      // Subtle floor shadow
      g.append(el('ellipse', { cx: 50, cy: 84, rx: 36, ry: 4, fill: 'var(--dk-ink)', opacity: '0.07', 'data-keep': '1' }));
      // Optical barrier wings
      g.append(el('rect', { x: 32, y: 48, width: 36, height: 12, rx: 3, fill: bg, stroke: c, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' }));
      // Left & right brushed steel pedestals
      g.append(el('rect', { x: 14, y: 34, width: 18, height: 48, rx: 5, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 68, y: 34, width: 18, height: 48, rx: 5, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
      // Top status bars (green ready + cobalt QR reader pad)
      g.append(el('rect', { x: 18, y: 39, width: 10, height: 4, rx: 2, fill: 'var(--dk-ok)' }));
      g.append(el('rect', { x: 72, y: 39, width: 10, height: 10, rx: 2, fill: bg, stroke: c, 'stroke-width': 1.2 }));
      g.append(el('rect', { x: 75, y: 42, width: 4, height: 4, rx: 0.6, fill: c }));
      return g;
    },
    camera(o) {
      // Sleek modern overhead IP security camera + feathered FOV sector
      const g = el('g'), c = colorOf(o.tone || 'accent');
      const dir = o.fov || 'right';
      if (dir !== 'none') {
        const d = dir === 'left'
          ? 'M30 44 L-52 14 A88 88 0 0 0 -52 76 Z'
          : dir === 'down'
          ? 'M50 58 L12 132 A78 78 0 0 0 88 132 Z'
          : 'M70 44 L152 14 A88 88 0 0 1 152 76 Z';
        g.append(el('path', { d, fill: c, opacity: '0.10', 'data-keep': '1' }));
        g.append(el('path', { d, fill: 'none', stroke: c, 'stroke-width': 0.9, 'stroke-dasharray': '4 4', opacity: '0.35', 'data-keep': '1' }));
      }
      // Mount arm
      g.append(el('path', { d: 'M18 32 V56 M18 44 H28', stroke: 'var(--dk-line-strong)', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }));
      // Camera body (clean tapered housing)
      g.append(el('rect', { x: 28, y: 32, width: 38, height: 24, rx: 6, fill: 'var(--dk-bg)', stroke: 'var(--dk-ink2)', 'stroke-width': 1.5 }));
      // Precision lens assembly
      g.append(el('rect', { x: 64, y: 37, width: 7, height: 14, rx: 2, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.4 }));
      g.append(el('circle', { cx: 47, cy: 44, r: 5.5, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.3 }));
      g.append(el('circle', { cx: 47, cy: 44, r: 2, fill: c }));
      g.append(el('circle', { cx: 35, cy: 38, r: 1.8, fill: 'var(--dk-ok)' }));
      return g;
    },
    fence() {
      const g = el('g');
      for (const x of [16, 38, 62, 84]) g.append(el('line', { x1: x, y1: 30, x2: x, y2: 86, stroke: 'var(--dk-line-strong)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      for (const y of [42, 62, 78]) g.append(el('line', { x1: 8, y1: y, x2: 92, y2: y, stroke: 'var(--dk-muted)', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
      return g;
    },
    phone(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 28, y: 12, width: 44, height: 76, rx: 9, fill: 'var(--dk-bg)', stroke: 'var(--dk-ink2)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 33, y: 21, width: 34, height: 54, rx: 4, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.1 }));
      g.append(el('line', { x1: 44, y1: 16.5, x2: 56, y2: 16.5, stroke: 'var(--dk-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      return g;
    },
    laptop(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 18, y: 22, width: 64, height: 42, rx: 5, fill: 'var(--dk-bg)', stroke: 'var(--dk-ink2)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 23, y: 27, width: 54, height: 32, rx: 2, fill: softOf(o.tone || 'accent') }));
      g.append(el('path', { d: 'M10 66 L90 66 L85 73 L15 73 Z', fill: 'var(--dk-surface)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 29, y1: 37, x2: 56, y2: 37, stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 29, y1: 46, x2: 66, y2: 46, stroke: 'var(--dk-muted)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      return g;
    },
    browser(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 10, y: 16, width: 80, height: 68, rx: 8, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 10, y1: 31, x2: 90, y2: 31, stroke: 'var(--dk-line)', 'stroke-width': 1.2 }));
      g.append(el('circle', { cx: 20, cy: 23.5, r: 2.2, fill: '#f87171' }));
      g.append(el('circle', { cx: 28, cy: 23.5, r: 2.2, fill: '#fbbf24' }));
      g.append(el('circle', { cx: 36, cy: 23.5, r: 2.2, fill: '#4ade80' }));
      g.append(el('rect', { x: 18, y: 40, width: 64, height: 13, rx: 3, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.1 }));
      g.append(el('rect', { x: 18, y: 59, width: 30, height: 15, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-line)', 'stroke-width': 1 }));
      g.append(el('rect', { x: 52, y: 59, width: 30, height: 15, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-line)', 'stroke-width': 1 }));
      return g;
    },
    server(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      for (const y of [16, 42, 68]) {
        g.append(el('rect', { x: 16, y, width: 68, height: 19, rx: 5, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
        g.append(el('circle', { cx: 26, cy: y + 9.5, r: 2.6, fill: c }));
        g.append(el('rect', { x: 35, y: y + 7, width: 28, height: 5, rx: 2.5, fill: bg }));
        g.append(el('line', { x1: 69, y1: y + 9.5, x2: 76, y2: y + 9.5, stroke: 'var(--dk-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      }
      return g;
    },
    db(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M20 26 L20 72 C20 80 80 80 80 72 L80 26', fill: bg, stroke: c, 'stroke-width': 1.6 }));
      g.append(el('ellipse', { cx: 50, cy: 26, rx: 30, ry: 9.5, fill: 'var(--dk-bg)', stroke: c, 'stroke-width': 1.6 }));
      g.append(el('path', { d: 'M20 49 C20 57 80 57 80 49', fill: 'none', stroke: c, 'stroke-width': 1.3, opacity: '0.7' }));
      return g;
    },
    cloud(o) {
      const g = el('g'), c = colorOf(o.tone || 'info'), bg = softOf(o.tone || 'info');
      g.append(el('path', { d: 'M28 72 H72 C82 72 88 65 88 56 C88 48 82 42 74 41 C71 27 59 19 46 21 C34 23 26 32 25 43 C16 44 10 51 10 59 C10 67 17 72 28 72 Z', fill: bg, stroke: c, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }));
      return g;
    },
    box(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('rect', { x: 16, y: 24, width: 68, height: 56, rx: 8, fill: bg, stroke: c, 'stroke-width': 1.6 }));
      return g;
    },
    clock(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn');
      g.append(el('circle', { cx: 50, cy: 50, r: 30, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.6 }));
      g.append(el('path', { d: 'M50 31 L50 50 L63 57', fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      return g;
    },
    lock(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M34 44 V32 C34 22 66 22 66 32 V44', fill: 'none', stroke: 'var(--dk-ink2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 24, y: 44, width: 52, height: 38, rx: 7, fill: bg, stroke: c, 'stroke-width': 1.6 }));
      g.append(el('circle', { cx: 50, cy: 61, r: 3.5, fill: c }));
      return g;
    },
    warning() {
      const g = el('g');
      g.append(el('path', { d: 'M50 16 L86 80 L14 80 Z', fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 50, y1: 39, x2: 50, y2: 58, stroke: 'var(--dk-warn)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      g.append(el('circle', { cx: 50, cy: 69, r: 2.2, fill: 'var(--dk-warn)' }));
      return g;
    },
    lightbulb() {
      const g = el('g');
      g.append(el('circle', { cx: 50, cy: 40, r: 21, fill: 'var(--dk-warn-bg)', stroke: 'var(--dk-warn)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 40, y: 61, width: 20, height: 13, rx: 3, fill: 'var(--dk-surface)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 43, y1: 79, x2: 57, y2: 79, stroke: 'var(--dk-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      return g;
    },
    house(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('path', { d: 'M14 48 L50 18 L86 48', fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: 22, y: 46, width: 56, height: 40, rx: 4, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 42, y: 60, width: 16, height: 26, rx: 2, fill: 'var(--dk-bg)', stroke: 'var(--dk-line-strong)', 'stroke-width': 1.3 }));
      return g;
    },
  };

  function drawProp(kind, opts = {}) {
    if (DK.stamps.has(kind)) {
      const fn = DK.stamps.get(kind);
      if (typeof fn === 'function') return fn(opts, el);
      const g = el('g'); g.innerHTML = String(fn); return g;
    }
    if (PROPS[kind]) return PROPS[kind](opts);
    const iconName = kind.replace(/^icon:/, '');
    const ico = DK.icons[iconName] || (window.DK_ICONS && window.DK_ICONS[iconName]);
    const g = el('g'), c = colorOf(opts.tone || 'accent'), bg = softOf(opts.tone || 'accent');
    g.append(el('rect', { x: 16, y: 16, width: 68, height: 68, rx: 14, fill: bg, stroke: c, 'stroke-width': 1.6 }));
    if (ico) {
      const ig = el('g', { transform: 'translate(32,32) scale(1.5)', fill: 'none', stroke: c, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      ig.innerHTML = ico;
      g.append(ig);
    }
    return g;
  }

  window.DK_STAMPS = { POSES, PROPS, drawActor, drawProp, colorOf, softOf, el };
})();
