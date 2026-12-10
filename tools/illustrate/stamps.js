/* vz-stamps — Editorial modern vector characters (editorial / flat / bean / stick) + architectural props + FX badges.
   Used by <vz-scene> and extensible via VZ.registerStamp(name, fn).
   Features proportioned editorial anatomy (tailored sleeves, trousers, shoes, 6 hairstyles, optional glasses)
   and crisp Swiss vector props that adapt automatically across all 6 VizBox themes. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  const TONE_COLOR = {
    ink: 'var(--vz-ink)', accent: 'var(--vz-accent)', info: 'var(--vz-accent2)',
    ok: 'var(--vz-ok)', warn: 'var(--vz-warn)', bad: 'var(--vz-bad)', idea: 'var(--vz-idea)', muted: 'var(--vz-muted)',
  };
  const TONE_SOFT = {
    ink: 'var(--vz-code)', accent: 'var(--vz-accent-soft)', info: 'var(--vz-info-bg)',
    ok: 'var(--vz-ok-bg)', warn: 'var(--vz-warn-bg)', bad: 'var(--vz-bad-bg)', idea: 'var(--vz-idea-bg)', muted: 'var(--vz-surface)',
  };
  const colorOf = tone => TONE_COLOR[tone] || (tone && /^#|rgb|hsl|var\(/.test(tone) ? tone : 'var(--vz-accent)');
  const softOf = tone => TONE_SOFT[tone] || 'var(--vz-accent-soft)';

  // 16 Expressive Poses (local 100x120 box, grounded at y=108..110)
  const POSES = {
    stand:         { head: [50, 21], spine: [[50, 34], [50, 54], [50, 72]], lArm: [[41, 40], [33, 55], [34, 69]], rArm: [[59, 40], [67, 55], [66, 69]], lLeg: [[45, 72], [43, 90], [42, 106]], rLeg: [[55, 72], [57, 90], [58, 106]] },
    walk:          { head: [53, 21], spine: [[52, 34], [51, 54], [49, 72]], lArm: [[44, 40], [35, 52], [29, 64]], rArm: [[58, 40], [67, 52], [73, 62]], lLeg: [[46, 72], [38, 89], [33, 106]], rLeg: [[53, 72], [61, 89], [67, 106]] },
    run:           { head: [59, 23], spine: [[56, 36], [52, 54], [47, 71]], lArm: [[48, 41], [37, 48], [30, 39]], rArm: [[61, 42], [73, 50], [80, 42]], lLeg: [[45, 71], [32, 83], [24, 97]], rLeg: [[50, 71], [64, 85], [72, 104]] },
    'sit-desk':    { head: [43, 27], spine: [[44, 39], [43, 57], [42, 73]], lArm: [[42, 45], [56, 55], [68, 57]], rArm: [[48, 46], [61, 57], [73, 58]], lLeg: [[43, 73], [59, 75], [60, 106]], rLeg: [[47, 73], [64, 78], [66, 106]], chair: true, desk: true },
    'hold-phone':  { head: [52, 23], spine: [[50, 36], [49, 55], [49, 73]], lArm: [[42, 42], [51, 56], [64, 53]], rArm: [[56, 42], [63, 55], [69, 52]], lLeg: [[46, 73], [43, 90], [42, 106]], rLeg: [[53, 73], [56, 90], [58, 106]], handAt: [72, 49] },
    'point-right': { head: [52, 21], spine: [[51, 34], [50, 54], [49, 72]], lArm: [[43, 40], [35, 55], [35, 70]], rArm: [[58, 40], [72, 39], [86, 37]], lLeg: [[46, 72], [43, 90], [41, 106]], rLeg: [[53, 72], [57, 90], [60, 106]] },
    'point-left':  { head: [48, 21], spine: [[49, 34], [50, 54], [51, 72]], lArm: [[42, 40], [28, 39], [14, 37]], rArm: [[57, 40], [65, 55], [65, 70]], lLeg: [[47, 72], [43, 90], [40, 106]], rLeg: [[54, 72], [57, 90], [59, 106]] },
    'point-up':    { head: [50, 21], spine: [[50, 34], [50, 54], [50, 72]], lArm: [[42, 40], [34, 55], [34, 70]], rArm: [[58, 40], [68, 31], [72, 14]], lLeg: [[46, 72], [43, 90], [42, 106]], rLeg: [[54, 72], [57, 90], [58, 106]] },
    think:         { head: [49, 22], spine: [[49, 35], [48, 54], [49, 72]], lArm: [[42, 41], [33, 56], [42, 64]], rArm: [[57, 41], [65, 48], [55, 33]], lLeg: [[46, 72], [43, 90], [42, 106]], rLeg: [[54, 72], [57, 90], [58, 106]] },
    tired:         { head: [55, 27], spine: [[52, 39], [48, 56], [47, 74]], lArm: [[44, 44], [40, 61], [44, 75]], rArm: [[57, 45], [63, 60], [64, 74]], lLeg: [[45, 74], [43, 91], [41, 106]], rLeg: [[52, 74], [55, 91], [57, 106]], handAt: [67, 72] },
    celebrate:     { head: [50, 21], spine: [[50, 34], [50, 54], [50, 72]], lArm: [[42, 40], [30, 29], [23, 15]], rArm: [[58, 40], [70, 29], [77, 15]], lLeg: [[46, 72], [40, 90], [38, 106]], rLeg: [[54, 72], [60, 90], [62, 106]] },
    shrug:         { head: [50, 22], spine: [[50, 35], [50, 54], [50, 72]], lArm: [[42, 41], [29, 51], [22, 41]], rArm: [[58, 41], [71, 51], [78, 41]], lLeg: [[46, 72], [43, 90], [42, 106]], rLeg: [[54, 72], [57, 90], [58, 106]] },
    carry:         { head: [50, 21], spine: [[50, 34], [48, 54], [49, 72]], lArm: [[43, 41], [54, 54], [69, 53]], rArm: [[56, 42], [64, 56], [73, 55]], lLeg: [[46, 72], [40, 90], [38, 106]], rLeg: [[53, 72], [58, 90], [62, 106]], handAt: [76, 49] },
    wave:          { head: [50, 21], spine: [[50, 34], [50, 54], [50, 72]], lArm: [[42, 40], [34, 55], [35, 70]], rArm: [[58, 40], [70, 33], [76, 18]], lLeg: [[46, 72], [43, 90], [42, 106]], rLeg: [[54, 72], [57, 90], [58, 106]] },
    climb:         { head: [52, 22], spine: [[52, 35], [50, 54], [48, 71]], lArm: [[44, 41], [35, 29], [40, 15]], rArm: [[58, 41], [70, 34], [76, 22]], lLeg: [[46, 71], [35, 81], [39, 96]], rLeg: [[51, 71], [63, 87], [60, 105]] },
    happy:         { head: [50, 21], spine: [[50, 34], [50, 54], [50, 72]], lArm: [[42, 40], [31, 47], [26, 36]], rArm: [[58, 40], [69, 47], [74, 36]], lLeg: [[46, 72], [43, 90], [41, 106]], rLeg: [[54, 72], [57, 90], [59, 106]] },
  };

  const HAIR_STYLES = ['short', 'bob', 'part', 'wave', 'bun', 'cap'];
  function pickHair(opts) {
    if (opts.hair) return opts.hair;
    const seed = String(opts.id || opts.pose || 'a') + String(opts.tone || '');
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
    return HAIR_STYLES[Math.abs(h) % 5]; // default to natural hair styles; cap is opt-in
  }

  // Refined minimalist editorial face (Notion / Intercom style — understated & expressive)
  function drawEditorialFace(g, [hx, hy], mood, ink, glasses) {
    const eyeY = hy + 0.5;
    // Delicate eyebrows
    if (mood === 'tired' || mood === 'stressed' || mood === 'worried') {
      g.append(el('path', { d: `M${hx - 5.2} ${eyeY - 2.6} Q${hx - 3.3} ${eyeY - 3.4} ${hx - 1.7} ${eyeY - 2.2}`, stroke: ink, 'stroke-width': 1.05, 'stroke-linecap': 'round', fill: 'none', opacity: '0.75' }));
      g.append(el('path', { d: `M${hx + 1.7} ${eyeY - 2.2} Q${hx + 3.3} ${eyeY - 3.4} ${hx + 5.2} ${eyeY - 2.6}`, stroke: ink, 'stroke-width': 1.05, 'stroke-linecap': 'round', fill: 'none', opacity: '0.75' }));
    } else if (mood === 'aha' || mood === 'celebrate' || mood === 'happy') {
      g.append(el('path', { d: `M${hx - 5} ${eyeY - 3.4} Q${hx - 3.3} ${eyeY - 4.4} ${hx - 1.7} ${eyeY - 3.4}`, stroke: ink, 'stroke-width': 1, 'stroke-linecap': 'round', fill: 'none', opacity: '0.7' }));
      g.append(el('path', { d: `M${hx + 1.7} ${eyeY - 3.4} Q${hx + 3.3} ${eyeY - 4.4} ${hx + 5} ${eyeY - 3.4}`, stroke: ink, 'stroke-width': 1, 'stroke-linecap': 'round', fill: 'none', opacity: '0.7' }));
    }
    // Eyes
    if (mood === 'tired') {
      g.append(el('path', { d: `M${hx - 4.8} ${eyeY} Q${hx - 3.2} ${eyeY + 1.2} ${hx - 1.6} ${eyeY}`, stroke: ink, 'stroke-width': 1.25, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${hx + 1.6} ${eyeY} Q${hx + 3.2} ${eyeY + 1.2} ${hx + 4.8} ${eyeY}`, stroke: ink, 'stroke-width': 1.25, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (mood === 'happy' || mood === 'celebrate') {
      g.append(el('path', { d: `M${hx - 4.6} ${eyeY + 0.5} Q${hx - 3.1} ${eyeY - 1.4} ${hx - 1.6} ${eyeY + 0.5}`, stroke: ink, 'stroke-width': 1.25, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${hx + 1.6} ${eyeY + 0.5} Q${hx + 3.1} ${eyeY - 1.4} ${hx + 4.6} ${eyeY + 0.5}`, stroke: ink, 'stroke-width': 1.25, 'stroke-linecap': 'round', fill: 'none' }));
    } else {
      g.append(el('circle', { cx: hx - 3.1, cy: eyeY, r: 1.05, fill: ink }));
      g.append(el('circle', { cx: hx + 3.1, cy: eyeY, r: 1.05, fill: ink }));
    }
    // Optional clean wireframe glasses
    if (glasses) {
      g.append(el('rect', { x: hx - 6.2, y: eyeY - 2.3, width: 5.2, height: 4.3, rx: 1.6, fill: 'none', stroke: ink, 'stroke-width': 1.05 }));
      g.append(el('rect', { x: hx + 1.0, y: eyeY - 2.3, width: 5.2, height: 4.3, rx: 1.6, fill: 'none', stroke: ink, 'stroke-width': 1.05 }));
      g.append(el('line', { x1: hx - 1.0, y1: eyeY - 0.3, x2: hx + 1.0, y2: eyeY - 0.3, stroke: ink, 'stroke-width': 1.05 }));
    }
    // Subtle nose dot/tick
    g.append(el('path', { d: `M${hx + 0.1} ${eyeY + 1.1} L${hx + 0.6} ${eyeY + 2.6} L${hx - 0.2} ${eyeY + 2.8}`, stroke: ink, 'stroke-width': 0.85, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', opacity: '0.45' }));
    // Subtle mouth
    const my = hy + 4.9;
    if (mood === 'happy' || mood === 'celebrate') {
      g.append(el('path', { d: `M${hx - 2.8} ${my - 0.4} Q${hx} ${my + 2.2} ${hx + 2.8} ${my - 0.4}`, stroke: ink, 'stroke-width': 1.2, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (mood === 'stressed' || mood === 'worried') {
      g.append(el('path', { d: `M${hx - 2.5} ${my + 1.1} Q${hx} ${my - 0.9} ${hx + 2.5} ${my + 1.1}`, stroke: ink, 'stroke-width': 1.15, 'stroke-linecap': 'round', fill: 'none' }));
    } else if (mood === 'tired') {
      g.append(el('line', { x1: hx - 2.2, y1: my + 0.3, x2: hx + 2.2, y2: my + 0.3, stroke: ink, 'stroke-width': 1.15, 'stroke-linecap': 'round' }));
    } else if (mood === 'aha') {
      g.append(el('ellipse', { cx: hx, cy: my + 0.4, rx: 1.4, ry: 1.7, fill: ink, opacity: '0.8' }));
    } else {
      g.append(el('path', { d: `M${hx - 2.1} ${my} Q${hx} ${my + 1.1} ${hx + 2.1} ${my}`, stroke: ink, 'stroke-width': 1.1, 'stroke-linecap': 'round', fill: 'none' }));
    }
  }

  function drawHairBack(g, [hx, hy], style, hairColor) {
    if (style === 'bob') {
      g.append(el('path', {
        d: `M${hx - 9.8} ${hy - 1} C${hx - 11} ${hy + 7} ${hx - 10.2} ${hy + 12.5} ${hx - 6.5} ${hy + 13} L${hx + 6.5} ${hy + 13} C${hx + 10.2} ${hy + 12.5} ${hx + 11} ${hy + 7} ${hx + 9.8} ${hy - 1} Z`,
        fill: hairColor,
      }));
    } else if (style === 'wave') {
      g.append(el('path', {
        d: `M${hx - 10.2} ${hy - 2} C${hx - 12.4} ${hy + 6} ${hx - 11.4} ${hy + 14.5} ${hx - 6.5} ${hy + 15.5} Q${hx} ${hy + 13.5} ${hx + 6.5} ${hy + 15.5} C${hx + 11.4} ${hy + 14.5} ${hx + 12.4} ${hy + 6} ${hx + 10.2} ${hy - 2} Z`,
        fill: hairColor,
      }));
    } else if (style === 'bun') {
      g.append(el('circle', { cx: hx - 1, cy: hy - 11.8, r: 4.6, fill: hairColor }));
    }
  }

  function drawHairFront(g, [hx, hy], style, hairColor, accent) {
    if (style === 'none') return;
    if (style === 'cap') {
      g.append(el('path', { d: `M${hx - 9.2} ${hy - 2.8} C${hx - 9.2} ${hy - 11.2} ${hx + 9.2} ${hy - 11.2} ${hx + 9.2} ${hy - 2.8} Z`, fill: accent }));
      g.append(el('path', { d: `M${hx - 8.5} ${hy - 2.8} L${hx + 13.8} ${hy - 2.2} Q${hx + 12} ${hy - 0.2} ${hx + 6} ${hy - 1.2} L${hx - 8.5} ${hy - 1.5} Z`, fill: accent }));
      return;
    }
    if (style === 'bob' || style === 'wave') {
      g.append(el('path', {
        d: `M${hx - 9.4} ${hy - 1.2} C${hx - 9.8} ${hy - 11.2} ${hx + 9.8} ${hy - 11.2} ${hx + 9.4} ${hy - 1.2} C${hx + 6.5} ${hy - 5.2} ${hx + 2} ${hy - 5.6} ${hx - 2.5} ${hy - 4.4} C${hx - 6.2} ${hy - 3.5} ${hx - 8} ${hy - 2.4} ${hx - 9.4} ${hy - 1.2} Z`,
        fill: hairColor,
      }));
      return;
    }
    if (style === 'bun') {
      g.append(el('path', {
        d: `M${hx - 9.0} ${hy - 1.8} C${hx - 9.4} ${hy - 10.8} ${hx + 9.4} ${hy - 10.8} ${hx + 9.0} ${hy - 1.8} C${hx + 5.5} ${hy - 5.8} ${hx - 5.5} ${hy - 5.8} ${hx - 9.0} ${hy - 1.8} Z`,
        fill: hairColor,
      }));
      return;
    }
    if (style === 'part') {
      g.append(el('path', {
        d: `M${hx - 9.2} ${hy - 1.5} C${hx - 9.6} ${hy - 11.2} ${hx + 9.2} ${hy - 11.4} ${hx + 9.3} ${hy - 2.0} C${hx + 6.8} ${hy - 5.8} ${hx + 3.2} ${hy - 6.8} ${hx - 1.8} ${hy - 5.2} C${hx - 5.5} ${hy - 4.0} ${hx - 7.8} ${hy - 3.6} ${hx - 9.2} ${hy - 1.5} Z`,
        fill: hairColor,
      }));
      return;
    }
    // Default 'short': modern swept crop
    g.append(el('path', {
      d: `M${hx - 9.1} ${hy - 2.0} C${hx - 10} ${hy - 9.6} ${hx - 3.2} ${hy - 12.6} ${hx + 4.5} ${hy - 11.2} C${hx + 9.6} ${hy - 10.2} ${hx + 10.2} ${hy - 5.2} ${hx + 9.0} ${hy - 1.8} C${hx + 6.6} ${hy - 5.6} ${hx + 1.2} ${hy - 6.2} ${hx - 4.2} ${hy - 4.8} C${hx - 6.8} ${hy - 4.1} ${hx - 8.2} ${hy - 3.2} ${hx - 9.1} ${hy - 2.0} Z`,
      fill: hairColor,
    }));
  }

  function drawFx(g, [hx, hy], fx) {
    if (!fx) return;
    const x = hx + 16, y = hy - 12;
    if (fx === 'bulb') {
      g.append(el('circle', { cx: x, cy: y, r: 6, fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.4 }));
      g.append(el('line', { x1: x - 2.2, y1: y + 7.5, x2: x + 2.2, y2: y + 7.5, stroke: 'var(--vz-warn)', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
    } else if (fx === 'check') {
      g.append(el('circle', { cx: x, cy: y, r: 7.5, fill: 'var(--vz-ok-bg)', stroke: 'var(--vz-ok)', 'stroke-width': 1.4 }));
      g.append(el('path', { d: `M${x - 3.2} ${y + 0.2} L${x - 0.8} ${y + 2.8} L${x + 3.6} ${y - 2.4}`, fill: 'none', stroke: 'var(--vz-ok)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    } else if (fx === 'alert' || fx === 'bang') {
      g.append(el('circle', { cx: x, cy: y, r: 7.5, fill: 'var(--vz-bad-bg)', stroke: 'var(--vz-bad)', 'stroke-width': 1.4 }));
      g.append(el('text', { x, y: y + 4, fill: 'var(--vz-bad)', 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle' }, '!'));
    } else if (fx === 'sweat') {
      g.append(el('path', { d: `M${x - 2} ${y} C${x - 5.5} ${y + 6.5} ${x + 1.5} ${y + 6.5} ${x - 2} ${y}Z`, fill: 'var(--vz-info-bg)', stroke: 'var(--vz-accent)', 'stroke-width': 1.3 }));
    } else if (fx === 'question' || fx === 'zzz') {
      const txt = fx === 'question' ? '?' : 'zZz';
      const tone = fx === 'question' ? 'var(--vz-accent)' : 'var(--vz-muted)';
      g.append(el('text', { x, y: y + 4, fill: tone, 'font-size': fx === 'zzz' ? 10 : 14, 'font-weight': 700, 'text-anchor': 'middle' }, txt));
    } else if (fx === 'sparkle' || fx === 'spark') {
      g.append(el('path', { d: `M${x} ${y - 6.5} L${x + 1.8} ${y - 1.8} L${x + 6.5} ${y} L${x + 1.8} ${y + 1.8} L${x} ${y + 6.5} L${x - 1.8} ${y + 1.8} L${x - 6.5} ${y} L${x - 1.8} ${y - 1.8} Z`, fill: 'var(--vz-warn)' }));
    } else if (fx === 'heart') {
      g.append(el('path', { d: `M${x} ${y + 4.5} C${x - 7} ${y - 1} ${x - 6} ${y - 7} ${x} ${y - 2.5} C${x + 6} ${y - 7} ${x + 7} ${y - 1} ${x} ${y + 4.5} Z`, fill: 'var(--vz-bad)' }));
    }
  }

  function drawHeldProp(g, prop, pt, ink) {
    if (!prop) return;
    const [x, y] = pt;
    if (prop === 'phone') {
      g.append(el('rect', { x: x - 4, y: y - 9, width: 9, height: 15, rx: 2.2, fill: '#2c3445', stroke: 'var(--vz-scene-trouser, #334155)', 'stroke-width': 0.9 }));
      g.append(el('rect', { x: x - 2.8, y: y - 7, width: 6.6, height: 11, rx: 1.2, fill: 'var(--vz-accent-soft)' }));
      g.append(el('line', { x1: x - 1, y1: y - 5.2, x2: x + 2.2, y2: y - 5.2, stroke: 'var(--vz-accent)', 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
    } else if (prop === 'laptop') {
      g.append(el('path', { d: `M${x - 5} ${y + 4} L${x + 13} ${y + 4} L${x + 16.5} ${y - 8} L${x + 1} ${y - 8} Z`, fill: 'var(--vz-surface)', stroke: ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
      g.append(el('path', { d: `M${x - 1.5} ${y + 1.5} L${x + 11} ${y + 1.5} L${x + 13.5} ${y - 5.5} L${x + 2.5} ${y - 5.5} Z`, fill: 'var(--vz-accent-soft)' }));
      g.append(el('line', { x1: x - 8, y1: y + 4.6, x2: x + 16, y2: y + 4.6, stroke: ink, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    } else if (prop === 'box') {
      g.append(el('rect', { x: x - 5, y: y - 9, width: 17, height: 14, rx: 2.5, fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.4 }));
      g.append(el('line', { x1: x + 3.5, y1: y - 9, x2: x + 3.5, y2: y - 3, stroke: 'var(--vz-warn)', 'stroke-width': 1.4 }));
    } else if (prop === 'coffee') {
      g.append(el('path', { d: `M${x - 3.5} ${y - 7} H${x + 5.5} L${x + 4.5} ${y + 3} H${x - 2.5} Z`, fill: 'var(--vz-bg)', stroke: ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: x - 3.2, y: y - 4, width: 8.4, height: 4, rx: 0.8, fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 0.9 }));
    } else if (prop === 'qr') {
      g.append(el('rect', { x: x - 5, y: y - 8, width: 13, height: 13, rx: 2.2, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.2 }));
      g.append(el('rect', { x: x - 2.8, y: y - 5.8, width: 3.2, height: 3.2, rx: 0.4, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: x + 2.2, y: y - 5.8, width: 3.2, height: 3.2, rx: 0.4, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: x - 2.8, y: y - 0.8, width: 3.2, height: 3.2, rx: 0.4, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: x + 2.4, y: y - 0.6, width: 2.8, height: 2.8, rx: 0.4, fill: 'var(--vz-accent)' }));
    }
  }

  function drawTailoredLeg(g, pts, trouserColor, shoeColor, facing) {
    const [hip, knee, foot] = pts;
    // Tapered trouser silhouette (upper thigh + lower shin)
    g.append(el('path', {
      d: `M${hip[0]} ${hip[1]} Q${knee[0]} ${knee[1]} ${foot[0]} ${foot[1]}`,
      stroke: trouserColor, 'stroke-width': 7.6, 'stroke-linecap': 'round', fill: 'none',
    }));
    // Clean modern sneaker / loafer at foot
    const dir = facing || (foot[0] >= hip[0] ? 1 : -1);
    const sx = foot[0] + dir * 2.2;
    const sy = foot[1] + 2.2;
    g.append(el('path', {
      d: `M${sx - 4.8 * dir} ${sy + 1.8} L${sx + 6.4 * dir} ${sy + 1.8} C${sx + 7.2 * dir} ${sy - 1.2} ${sx + 3.5 * dir} ${sy - 2.6} ${sx - 1.8 * dir} ${sy - 2.4} L${sx - 4.8 * dir} ${sy - 0.6} Z`,
      fill: shoeColor,
    }));
    g.append(el('line', {
      x1: sx - 4.4 * dir, y1: sy + 1.8, x2: sx + 6.2 * dir, y2: sy + 1.8,
      stroke: 'var(--vz-bg)', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: '0.85',
    }));
  }

  function drawTailoredArm(g, pts, sleeveColor, sleeveStroke, skinColor, isFlat) {
    const [sh, elb, hand] = pts;
    // Mid-forearm cuff point (~55% from elbow to hand)
    const cx = elb[0] + (hand[0] - elb[0]) * 0.45;
    const cy = elb[1] + (hand[1] - elb[1]) * 0.45;
    // Lower forearm (skin)
    g.append(el('path', {
      d: `M${cx.toFixed(1)} ${cy.toFixed(1)} L${hand[0]} ${hand[1]}`,
      stroke: skinColor, 'stroke-width': 3.6, 'stroke-linecap': 'round', fill: 'none',
    }));
    // Tailored sleeve (shoulder -> elbow -> cuff)
    g.append(el('path', {
      d: `M${sh[0]} ${sh[1]} Q${elb[0]} ${elb[1]} ${cx.toFixed(1)} ${cy.toFixed(1)}`,
      stroke: sleeveColor, 'stroke-width': isFlat ? 6.6 : 6.2, 'stroke-linecap': 'round', fill: 'none',
    }));
    if (!isFlat && sleeveStroke) {
      g.append(el('path', {
        d: `M${sh[0]} ${sh[1]} Q${elb[0]} ${elb[1]} ${cx.toFixed(1)} ${cy.toFixed(1)}`,
        stroke: sleeveStroke, 'stroke-width': 1.1, 'stroke-linecap': 'round', fill: 'none', opacity: '0.45',
      }));
    }
    // Rounded editorial hand
    g.append(el('circle', { cx: hand[0], cy: hand[1], r: 2.5, fill: skinColor }));
  }

  function drawSingleActor(opts) {
    const body = opts.body || 'editorial';
    const poseName = POSES[opts.pose] ? opts.pose : 'stand';
    const p = POSES[poseName];
    const mood = opts.mood || (poseName === 'tired' ? 'tired' : poseName === 'celebrate' || poseName === 'happy' ? 'happy' : 'neutral');
    const ink = 'var(--vz-ink)';
    const ink2 = 'var(--vz-ink2)';
    const accent = colorOf(opts.tone || 'accent');
    const soft = softOf(opts.tone || 'accent');
    const g = el('g', { class: 'vz-actor', 'data-body': body, 'data-pose': poseName });

    if (opts.ground !== 'none') {
      g.append(el('ellipse', { cx: 50, cy: 110.5, rx: 19, ry: 3.2, fill: 'var(--vz-ink)', opacity: '0.08', 'data-keep': '1' }));
    }
    if (p.chair) {
      // Sleek minimalist office chair
      g.append(el('rect', { x: 26, y: 50, width: 7, height: 28, rx: 3.5, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 28, y: 74, width: 28, height: 6.5, rx: 3.2, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      g.append(el('path', { d: 'M42 80.5 V107 M33 107 H51', stroke: 'var(--vz-line-strong)', 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none' }));
    }
    if (p.desk) {
      // Clean studio desk
      g.append(el('rect', { x: 60, y: 61, width: 37, height: 4.5, rx: 2, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.3 }));
      g.append(el('path', { d: 'M65 65.5 V108 M92 65.5 V108', stroke: 'var(--vz-line-strong)', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }));
    }

    const [sp0, sp1, sp2] = p.spine;
    const [hx, hy] = p.head;
    const limb = pts => `M${pts[0][0]} ${pts[0][1]} Q${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`;

    // Explicit minimal stick mode (only when author specifically sets body="stick")
    if (body === 'stick') {
      g.append(el('path', { d: limb(p.lLeg), stroke: ink2, 'stroke-width': 2.1, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: limb(p.rLeg), stroke: ink2, 'stroke-width': 2.1, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: `M${sp0[0]} ${sp0[1]} Q${sp1[0]} ${sp1[1]} ${sp2[0]} ${sp2[1]}`, stroke: accent, 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: limb(p.lArm), stroke: ink2, 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('path', { d: limb(p.rArm), stroke: ink2, 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('circle', { cx: hx, cy: hy, r: 9.2, fill: 'var(--vz-bg)', stroke: ink2, 'stroke-width': 1.6 }));
      drawEditorialFace(g, [hx, hy], mood, ink2, opts.glasses);
      const propPt = p.handAt || (poseName === 'sit-desk' ? [76, 55] : p.rArm[2]);
      if (opts.prop) drawHeldProp(g, opts.prop, propPt, ink2);
      drawFx(g, [hx, hy], opts.fx || (mood === 'aha' ? 'bulb' : mood === 'stressed' ? 'sweat' : null));
      return g;
    }

    // Editorial / Flat / Bean modern human rendering
    const isFlat = body === 'flat';
    const isBean = body === 'bean';
    const skin = 'var(--vz-skin, #f0cdb4)';
    const faceInk = 'var(--vz-scene-face-ink, #1e2028)';
    const hairStyle = pickHair(opts);
    const hairColor = 'var(--vz-scene-hair, #222634)';
    const trouserFront = 'var(--vz-scene-trouser, #334155)';
    const trouserBack = 'color-mix(in srgb, var(--vz-scene-trouser, #334155) 80%, #000)';
    const shoeColor = 'var(--vz-scene-shoe, #1e293b)';
    const shirtFill = isFlat ? accent : isBean ? soft : `color-mix(in srgb, ${accent} 18%, var(--vz-bg))`;
    const sleeveFill = isFlat ? accent : isBean ? `color-mix(in srgb, ${accent} 24%, var(--vz-bg))` : `color-mix(in srgb, ${accent} 26%, var(--vz-bg))`;
    const backSleeve = isFlat ? `color-mix(in srgb, ${accent} 80%, #000)` : `color-mix(in srgb, ${accent} 18%, var(--vz-surface))`;
    const faceDir = poseName === 'point-left' ? -1 : 1;

    // 1. Back hair (long / bob / bun behind shoulders)
    drawHairBack(g, [hx, hy], hairStyle, hairColor);

    // 2. Back arm (lArm behind torso for clean depth)
    drawTailoredArm(g, p.lArm, backSleeve, isFlat ? null : accent, skin, isFlat);

    // 3. Tailored trousers + grounded sneakers
    drawTailoredLeg(g, p.lLeg, trouserBack, shoeColor, faceDir);
    drawTailoredLeg(g, p.rLeg, trouserFront, shoeColor, faceDir);

    // 4. Tailored torso (curved editorial sweater/jacket silhouette)
    const shW = isBean ? 12.2 : 11.4;
    const hipW = isBean ? 12.6 : 11.8;
    const torsoD = `M${sp0[0] - shW} ${sp0[1] + 5.5} `
      + `C${sp0[0] - shW} ${sp0[1] - 0.5} ${sp0[0] - 5} ${sp0[1] - 1.5} ${sp0[0]} ${sp0[1] - 1.5} `
      + `C${sp0[0] + 5} ${sp0[1] - 1.5} ${sp0[0] + shW} ${sp0[1] - 0.5} ${sp0[0] + shW} ${sp0[1] + 5.5} `
      + `L${sp2[0] + hipW} ${sp2[1] + 1.5} `
      + `Q${sp2[0]} ${sp2[1] + 4.5} ${sp2[0] - hipW} ${sp2[1] + 1.5} Z`;
    g.append(el('path', {
      d: torsoD,
      fill: shirtFill,
      stroke: isFlat ? 'none' : accent,
      'stroke-width': isFlat ? 0 : 1.5,
      'stroke-linejoin': 'round',
    }));

    // Subtle sweater neckline / collar hem & lapel accent
    g.append(el('path', {
      d: `M${sp0[0] - 4.4} ${sp0[1] + 0.2} Q${sp0[0]} ${sp0[1] + 4.2} ${sp0[0] + 4.4} ${sp0[1] + 0.2}`,
      fill: 'none',
      stroke: isFlat ? 'rgba(255,255,255,0.45)' : accent,
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
    }));
    // Subtle waist hem trim
    g.append(el('path', {
      d: `M${sp2[0] - hipW + 1} ${sp2[1] + 1.2} Q${sp2[0]} ${sp2[1] + 3.8} ${sp2[0] + hipW - 1} ${sp2[1] + 1.2}`,
      fill: 'none',
      stroke: isFlat ? 'rgba(0,0,0,0.16)' : accent,
      'stroke-width': 1.1,
      'stroke-linecap': 'round',
      opacity: '0.55',
    }));

    // 5. Neck + Head + Ears + Minimalist Editorial Face + Front Hair
    g.append(el('rect', { x: (hx + sp0[0]) / 2 - 2.8, y: hy + 7.2, width: 5.6, height: 6.5, rx: 2.5, fill: skin }));
    // Subtle ears
    g.append(el('circle', { cx: hx - 8.4, cy: hy + 1.2, r: 2.1, fill: skin }));
    g.append(el('circle', { cx: hx + 8.4, cy: hy + 1.2, r: 2.1, fill: skin }));
    // Editorial oval head
    g.append(el('ellipse', {
      cx: hx, cy: hy, rx: 8.6, ry: 9.5,
      fill: skin,
      stroke: isFlat ? 'none' : 'color-mix(in srgb, var(--vz-scene-face-ink, #1e2028) 32%, transparent)',
      'stroke-width': isFlat ? 0 : 1.1,
    }));
    // Subtle cheek blush tint on happy/celebrate
    if (mood === 'happy' || mood === 'celebrate') {
      g.append(el('ellipse', { cx: hx - 4.8, cy: hy + 3.2, rx: 1.9, ry: 1, fill: 'var(--vz-bad)', opacity: '0.16' }));
      g.append(el('ellipse', { cx: hx + 4.8, cy: hy + 3.2, rx: 1.9, ry: 1, fill: 'var(--vz-bad)', opacity: '0.16' }));
    }
    const useGlasses = opts.glasses || (poseName === 'think' && opts.glasses !== false);
    drawEditorialFace(g, [hx, hy], mood, faceInk, useGlasses);
    drawHairFront(g, [hx, hy], hairStyle, hairColor, accent);

    // 6. Front arm (rArm) layered cleanly over torso edge
    drawTailoredArm(g, p.rArm, sleeveFill, isFlat ? null : accent, skin, isFlat);

    // 7. Held prop + FX badge
    const propPt = p.handAt || (poseName === 'sit-desk' ? [76, 55] : p.rArm[2]);
    if (opts.prop) drawHeldProp(g, opts.prop, propPt, ink2);

    const fx = opts.fx || (mood === 'aha' ? 'bulb' : mood === 'stressed' ? 'sweat' : null);
    drawFx(g, [hx, hy], fx);

    return g;
  }

  function drawActor(opts = {}) {
    if (opts.pose === 'crowd') {
      const g = el('g', { class: 'vz-actor vz-crowd' });
      const people = [
        { dx: -25, dy: 4, scale: 0.85, pose: 'walk',  tone: 'muted',              mood: 'neutral', hair: 'bob',   glasses: false },
        { dx: 24,  dy: 3, scale: 0.87, pose: 'stand', tone: 'info',               mood: 'neutral', hair: 'bun',   glasses: true },
        { dx: 0,   dy: 0, scale: 0.98, pose: 'stand', tone: opts.tone || 'accent', mood: opts.mood || 'neutral', hair: 'short', glasses: false },
      ];
      people.forEach(p => {
        const sub = drawSingleActor({
          ...opts,
          pose: p.pose,
          tone: p.tone,
          mood: p.mood,
          hair: p.hair,
          glasses: p.glasses,
          prop: p.dx === 0 ? opts.prop : null,
          fx: p.dx === 0 ? opts.fx : null,
        });
        sub.setAttribute('transform', `translate(${p.dx},${p.dy}) scale(${p.scale})`);
        g.append(sub);
      });
      return g;
    }
    const g = drawSingleActor(opts);
    if (opts.flip) g.setAttribute('transform', 'translate(100,0) scale(-1,1)');
    return g;
  }

  // ---------- Crisp Architectural & Editorial Props Registry (local 100x100, Swiss vector) ----------
  const PROPS = {
    door(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('ellipse', { cx: 50, cy: 90, rx: 30, ry: 3.5, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('rect', { x: 24, y: 14, width: 52, height: 74, rx: 6, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 30, y: 20, width: 40, height: 28, rx: 4, fill: bg, stroke: c, 'stroke-width': 1.3 }));
      g.append(el('rect', { x: 30, y: 54, width: 40, height: 10, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line)', 'stroke-width': 1.2 }));
      g.append(el('circle', { cx: 65, cy: 59, r: 2.4, fill: c }));
      return g;
    },
    desk(o) {
      const g = el('g'), c = colorOf(o.tone || 'info'), bg = softOf(o.tone || 'info');
      g.append(el('ellipse', { cx: 50, cy: 90, rx: 38, ry: 3.5, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('rect', { x: 10, y: 50, width: 80, height: 6.5, rx: 2.5, fill: bg, stroke: c, 'stroke-width': 1.4 }));
      g.append(el('line', { x1: 18, y1: 56.5, x2: 18, y2: 88, stroke: 'var(--vz-ink2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 82, y1: 56.5, x2: 82, y2: 88, stroke: 'var(--vz-ink2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      // Sleek monitor + stand
      g.append(el('rect', { x: 28, y: 20, width: 44, height: 25, rx: 4, fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 32, y: 24, width: 36, height: 17, rx: 2, fill: bg }));
      g.append(el('line', { x1: 50, y1: 45, x2: 50, y2: 50, stroke: 'var(--vz-ink2)', 'stroke-width': 2.2 }));
      g.append(el('line', { x1: 42, y1: 50, x2: 58, y2: 50, stroke: 'var(--vz-ink2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      return g;
    },
    gate(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('ellipse', { cx: 50, cy: 84, rx: 36, ry: 4, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('rect', { x: 32, y: 48, width: 36, height: 12, rx: 3, fill: bg, stroke: c, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' }));
      g.append(el('rect', { x: 14, y: 34, width: 18, height: 48, rx: 5, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 68, y: 34, width: 18, height: 48, rx: 5, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 18, y: 39, width: 10, height: 4, rx: 2, fill: 'var(--vz-ok)' }));
      g.append(el('rect', { x: 72, y: 39, width: 10, height: 10, rx: 2, fill: bg, stroke: c, 'stroke-width': 1.2 }));
      g.append(el('rect', { x: 75, y: 42, width: 4, height: 4, rx: 0.6, fill: c }));
      return g;
    },
    camera(o) {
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
      g.append(el('path', { d: 'M18 32 V56 M18 44 H28', stroke: 'var(--vz-line-strong)', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }));
      g.append(el('rect', { x: 28, y: 32, width: 38, height: 24, rx: 6, fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 64, y: 37, width: 7, height: 14, rx: 2, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.4 }));
      g.append(el('circle', { cx: 47, cy: 44, r: 5.5, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.3 }));
      g.append(el('circle', { cx: 47, cy: 44, r: 2, fill: c }));
      g.append(el('circle', { cx: 35, cy: 38, r: 1.8, fill: 'var(--vz-ok)' }));
      return g;
    },
    fence() {
      const g = el('g');
      for (const x of [16, 38, 62, 84]) g.append(el('line', { x1: x, y1: 30, x2: x, y2: 86, stroke: 'var(--vz-line-strong)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      for (const y of [42, 62, 78]) g.append(el('line', { x1: 8, y1: y, x2: 92, y2: y, stroke: 'var(--vz-muted)', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
      return g;
    },
    phone(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 28, y: 12, width: 44, height: 76, rx: 9, fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 33, y: 21, width: 34, height: 54, rx: 4, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.1 }));
      g.append(el('line', { x1: 44, y1: 16.5, x2: 56, y2: 16.5, stroke: 'var(--vz-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      return g;
    },
    laptop(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 18, y: 22, width: 64, height: 42, rx: 5, fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 23, y: 27, width: 54, height: 32, rx: 2, fill: softOf(o.tone || 'accent') }));
      g.append(el('path', { d: 'M10 66 L90 66 L85 73 L15 73 Z', fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 29, y1: 37, x2: 56, y2: 37, stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 29, y1: 46, x2: 66, y2: 46, stroke: 'var(--vz-muted)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      return g;
    },
    browser(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 10, y: 16, width: 80, height: 68, rx: 7, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 10, y1: 30, x2: 90, y2: 30, stroke: 'var(--vz-line)', 'stroke-width': 1.2 }));
      // Swiss monochrome chrome dots
      g.append(el('circle', { cx: 20, cy: 23, r: 2, fill: 'var(--vz-line-strong)' }));
      g.append(el('circle', { cx: 27, cy: 23, r: 2, fill: 'var(--vz-line-strong)' }));
      g.append(el('circle', { cx: 34, cy: 23, r: 2, fill: 'var(--vz-line-strong)' }));
      g.append(el('rect', { x: 18, y: 39, width: 64, height: 13, rx: 3, fill: softOf(o.tone || 'accent'), stroke: c, 'stroke-width': 1.1 }));
      g.append(el('rect', { x: 18, y: 58, width: 30, height: 15, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line)', 'stroke-width': 1 }));
      g.append(el('rect', { x: 52, y: 58, width: 30, height: 15, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line)', 'stroke-width': 1 }));
      return g;
    },
    server(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      for (const y of [16, 42, 68]) {
        g.append(el('rect', { x: 16, y, width: 68, height: 19, rx: 5, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
        g.append(el('circle', { cx: 26, cy: y + 9.5, r: 2.6, fill: c }));
        g.append(el('rect', { x: 35, y: y + 7, width: 28, height: 5, rx: 2.5, fill: bg }));
        g.append(el('line', { x1: 69, y1: y + 9.5, x2: 76, y2: y + 9.5, stroke: 'var(--vz-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      }
      return g;
    },
    db(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M20 26 L20 72 C20 80 80 80 80 72 L80 26', fill: bg, stroke: c, 'stroke-width': 1.6 }));
      g.append(el('ellipse', { cx: 50, cy: 26, rx: 30, ry: 9.5, fill: 'var(--vz-bg)', stroke: c, 'stroke-width': 1.6 }));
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
      g.append(el('circle', { cx: 50, cy: 50, r: 30, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.6 }));
      g.append(el('path', { d: 'M50 31 L50 50 L63 57', fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      return g;
    },
    lock(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M34 44 V32 C34 22 66 22 66 32 V44', fill: 'none', stroke: 'var(--vz-ink2)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 24, y: 44, width: 52, height: 38, rx: 7, fill: bg, stroke: c, 'stroke-width': 1.6 }));
      g.append(el('circle', { cx: 50, cy: 61, r: 3.5, fill: c }));
      return g;
    },
    warning() {
      const g = el('g');
      g.append(el('path', { d: 'M50 16 L86 80 L14 80 Z', fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 50, y1: 39, x2: 50, y2: 58, stroke: 'var(--vz-warn)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      g.append(el('circle', { cx: 50, cy: 69, r: 2.2, fill: 'var(--vz-warn)' }));
      return g;
    },
    lightbulb() {
      const g = el('g');
      g.append(el('circle', { cx: 50, cy: 40, r: 21, fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 40, y: 61, width: 20, height: 13, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 43, y1: 79, x2: 57, y2: 79, stroke: 'var(--vz-line-strong)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      return g;
    },
    house(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('path', { d: 'M14 48 L50 18 L86 48', fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: 22, y: 46, width: 56, height: 40, rx: 4, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 42, y: 60, width: 16, height: 26, rx: 2, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.3 }));
      return g;
    },
    // New editorial props
    plant(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('ellipse', { cx: 50, cy: 88, rx: 20, ry: 3, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('path', { d: 'M50 60 C34 52 26 36 32 22 C44 26 52 40 50 60 Z', fill: bg, stroke: c, 'stroke-width': 1.4 }));
      g.append(el('path', { d: 'M50 60 C66 52 74 36 68 22 C56 26 48 40 50 60 Z', fill: bg, stroke: c, 'stroke-width': 1.4 }));
      g.append(el('path', { d: 'M50 60 C44 42 45 24 50 14 C55 24 56 42 50 60 Z', fill: c, opacity: '0.22', stroke: c, 'stroke-width': 1.4 }));
      g.append(el('path', { d: 'M34 58 H66 L61 86 H39 Z', fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: 31, y: 54, width: 38, height: 6, rx: 2, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      return g;
    },
    shield(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('path', { d: 'M50 14 L80 26 V50 C80 68 67 80 50 88 C33 80 20 68 20 50 V26 Z', fill: bg, stroke: c, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }));
      g.append(el('path', { d: 'M37 51 L46 60 L64 40', fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      return g;
    },
    rocket(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('path', { d: 'M50 12 C62 24 66 42 64 62 L50 70 L36 62 C34 42 38 24 50 12 Z', fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
      g.append(el('path', { d: 'M36 52 L24 64 L36 66 Z M64 52 L76 64 L64 66 Z', fill: bg, stroke: c, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      g.append(el('circle', { cx: 50, cy: 38, r: 7, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('path', { d: 'M44 72 Q50 88 56 72', fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      return g;
    },
    chart(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('rect', { x: 14, y: 18, width: 72, height: 64, rx: 7, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 24, y: 54, width: 10, height: 18, rx: 2, fill: bg, stroke: c, 'stroke-width': 1.2 }));
      g.append(el('rect', { x: 40, y: 42, width: 10, height: 30, rx: 2, fill: bg, stroke: c, 'stroke-width': 1.2 }));
      g.append(el('rect', { x: 56, y: 30, width: 10, height: 42, rx: 2, fill: c, opacity: '0.85' }));
      g.append(el('path', { d: 'M26 44 L44 34 L62 24 L74 28', fill: 'none', stroke: 'var(--vz-ok)', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      return g;
    },
    terminal(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent');
      g.append(el('rect', { x: 12, y: 20, width: 76, height: 60, rx: 7, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('path', { d: 'M24 40 L33 48 L24 56', fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(el('line', { x1: 39, y1: 56, x2: 64, y2: 56, stroke: 'var(--vz-ink2)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 24, y1: 68, x2: 52, y2: 68, stroke: 'var(--vz-muted)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      return g;
    },
    charger(o) {
      const g = el('g'), c = colorOf(o.tone || 'ok'), bg = softOf(o.tone || 'ok');
      g.append(el('ellipse', { cx: 50, cy: 88, rx: 32, ry: 3.5, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('rect', { x: 16, y: 66, width: 68, height: 10, rx: 4, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 35, y: 20, width: 30, height: 48, rx: 6, fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 39, y: 27, width: 22, height: 34, rx: 3, fill: bg }));
      g.append(el('path', { d: 'M51 35 L46 44 H51 L49 52 L55 42 H50 Z', fill: c }));
      return g;
    },
    sofa(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('ellipse', { cx: 50, cy: 86, rx: 40, ry: 3.5, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('line', { x1: 18, y1: 75, x2: 18, y2: 84, stroke: 'var(--vz-ink2)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: 82, y1: 75, x2: 82, y2: 84, stroke: 'var(--vz-ink2)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      g.append(el('rect', { x: 14, y: 34, width: 72, height: 28, rx: 8, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 50, y1: 36, x2: 50, y2: 54, stroke: c, 'stroke-width': 1.1, opacity: '0.45' }));
      g.append(el('rect', { x: 18, y: 54, width: 31, height: 14, rx: 4.5, fill: 'var(--vz-bg)', stroke: c, 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 51, y: 54, width: 31, height: 14, rx: 4.5, fill: 'var(--vz-bg)', stroke: c, 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 14, y: 66, width: 72, height: 9, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 8, y: 46, width: 11, height: 29, rx: 5, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 81, y: 46, width: 11, height: 29, rx: 5, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      return g;
    },
    bed(o) {
      const g = el('g'), c = colorOf(o.tone || 'info'), bg = softOf(o.tone || 'info');
      g.append(el('ellipse', { cx: 50, cy: 86, rx: 42, ry: 3.5, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('rect', { x: 10, y: 32, width: 8, height: 52, rx: 3.5, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 84, y: 54, width: 6, height: 30, rx: 3, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5 }));
      g.append(el('rect', { x: 18, y: 54, width: 66, height: 13, rx: 4, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 20, y: 44, width: 19, height: 10, rx: 4.5, fill: 'var(--vz-bg)', stroke: c, 'stroke-width': 1.4 }));
      g.append(el('rect', { x: 39, y: 52, width: 45, height: 16, rx: 5, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      g.append(el('line', { x1: 47, y1: 53, x2: 47, y2: 67, stroke: c, 'stroke-width': 1.2, opacity: '0.55' }));
      g.append(el('rect', { x: 16, y: 66, width: 70, height: 9, rx: 2.5, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4 }));
      return g;
    },
    coffee(o) {
      const g = el('g'), c = colorOf(o.tone || 'warn'), bg = softOf(o.tone || 'warn');
      g.append(el('ellipse', { cx: 50, cy: 86, rx: 24, ry: 3, fill: 'var(--vz-ink)', opacity: '0.07', 'data-keep': '1' }));
      g.append(el('path', { d: 'M41 26 Q38 20 42 15 M50 24 Q47 18 51 13 M59 26 Q56 20 60 15', fill: 'none', stroke: 'var(--vz-muted)', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
      g.append(el('path', { d: 'M68 42 H75 C81 42 81 62 75 62 H66', fill: 'none', stroke: 'var(--vz-ink2)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      g.append(el('path', { d: 'M28 36 H68 L64 80 C63.5 83 61 84 58 84 H38 C35 84 32.5 83 32 80 Z', fill: 'var(--vz-bg)', stroke: 'var(--vz-ink2)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
      g.append(el('rect', { x: 30, y: 49, width: 36, height: 18, rx: 3, fill: bg, stroke: c, 'stroke-width': 1.3 }));
      return g;
    },
    qr(o) {
      const g = el('g'), c = colorOf(o.tone || 'accent'), bg = softOf(o.tone || 'accent');
      g.append(el('rect', { x: 16, y: 16, width: 68, height: 68, rx: 10, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.6 }));
      g.append(el('rect', { x: 25, y: 25, width: 18, height: 18, rx: 3, fill: bg, stroke: 'var(--vz-ink)', 'stroke-width': 2 }));
      g.append(el('rect', { x: 30, y: 30, width: 8, height: 8, rx: 1, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: 57, y: 25, width: 18, height: 18, rx: 3, fill: bg, stroke: 'var(--vz-ink)', 'stroke-width': 2 }));
      g.append(el('rect', { x: 62, y: 30, width: 8, height: 8, rx: 1, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: 25, y: 57, width: 18, height: 18, rx: 3, fill: bg, stroke: 'var(--vz-ink)', 'stroke-width': 2 }));
      g.append(el('rect', { x: 30, y: 62, width: 8, height: 8, rx: 1, fill: 'var(--vz-ink)' }));
      g.append(el('rect', { x: 56, y: 56, width: 9, height: 9, rx: 1.5, fill: c }));
      g.append(el('rect', { x: 67, y: 66, width: 8, height: 8, rx: 1.5, fill: c }));
      g.append(el('rect', { x: 56, y: 68, width: 7, height: 6, rx: 1, fill: 'var(--vz-ink2)' }));
      g.append(el('rect', { x: 68, y: 56, width: 7, height: 6, rx: 1, fill: 'var(--vz-ink2)' }));
      return g;
    },
  };

  function drawProp(kind, opts = {}) {
    if (VZ.stamps.has(kind)) {
      const fn = VZ.stamps.get(kind);
      if (typeof fn === 'function') return fn(opts, el);
      const g = el('g'); g.innerHTML = String(fn); return g;
    }
    if (PROPS[kind]) return PROPS[kind](opts);
    const iconName = kind.replace(/^icon:/, '');
    const ico = VZ.icons[iconName] || (window.VZ_ICONS && window.VZ_ICONS[iconName]);
    const g = el('g'), c = colorOf(opts.tone || 'accent'), bg = softOf(opts.tone || 'accent');
    g.append(el('rect', { x: 16, y: 16, width: 68, height: 68, rx: 14, fill: bg, stroke: c, 'stroke-width': 1.6 }));
    if (ico) {
      const ig = el('g', { transform: 'translate(32,32) scale(1.5)', fill: 'none', stroke: c, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      ig.innerHTML = ico;
      g.append(ig);
    }
    return g;
  }

  // A resolved VZ.assets asset (e.g. pack:everyday/tv) drawn in the same 0..100 prop box as the stamps above: it stands
  // on the ground line (y = 94) and its side follows the pack item's scale next to a person; opts.state picks a state SVG.
  function drawAsset(asset, opts = {}) {
    const g = el('g', { class: 'vzsc-asset' });
    if (!asset) return g;
    const sc = Math.min(2.5, Math.max(0.3, Number(asset.scale) || 0.8));
    const side = Math.min(160, sc * 100 * 64 / 56);
    const x = 50 - side / 2;
    const y = asset.anchor === 'center' ? 50 - side / 2 : 94 - side * 60 / 64;
    if (asset.kind === 'svg') {
      const markup = (opts.state && asset.states && asset.states[opts.state]) || asset.svg;
      try {
        const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
        const root = doc.documentElement;
        if (root && root.localName === 'svg' && !doc.getElementsByTagName('parsererror').length) {
          const node = document.importNode(root, true);
          for (const [k, v] of Object.entries({ x, y, width: side, height: side })) node.setAttribute(k, v.toFixed ? v.toFixed(1) : v);
          g.append(node);
        }
      } catch {}
    } else if (asset.kind === 'url') {
      g.append(el('image', { href: asset.url, x, y, width: side, height: side, preserveAspectRatio: 'xMidYMax meet' }));
    } else if (asset.kind === 'emoji') {
      g.append(el('text', { x: 50, y: 84, 'text-anchor': 'middle', 'font-size': Math.round(side * 0.8) }, asset.emoji));
    }
    return g;
  }

  window.VZ_STAMPS = { POSES, PROPS, HAIR_STYLES, drawActor, drawProp, drawAsset, colorOf, softOf, el };
})();
