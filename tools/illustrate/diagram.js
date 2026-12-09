/* vz-diagram — 7 editorial conceptual diagrams (cycle, iceberg, quadrant, pyramid, funnel, venn, scale).
   <vz-diagram type="cycle|iceberg|quadrant|pyramid|funnel|venn|scale" [style="clean|sketch"] [title="…"] [exportable]>
     <script type="text/plain">…compact lines…</script>
   </vz-diagram>
   In Markdown: ```diagram cycle sketch title="Feedback loop"
   Extensible via VZ.registerDiagram(type, fn). Outputs crisp standalone SVG, adapts live to themes. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const PALETTE = ['var(--vz-accent)', 'var(--vz-accent2)', 'var(--vz-ok)', 'var(--vz-warn)', 'var(--vz-idea)', 'var(--vz-bad)'];
  const SOFT = ['var(--vz-accent-soft)', 'var(--vz-info-bg)', 'var(--vz-ok-bg)', 'var(--vz-warn-bg)', 'var(--vz-idea-bg)', 'var(--vz-bad-bg)'];

  function wrap(text, maxChars = 22) {
    const words = String(text || '').trim().split(/\s+/);
    const out = []; let cur = '';
    for (const w of words) {
      if (cur && cur.length + 1 + w.length > maxChars) { out.push(cur); cur = w; }
      else cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) out.push(cur);
    return out;
  }

  function addText(parent, x, y, text, { size = 13, weight = 400, fill = 'var(--vz-ink)', anchor = 'middle', font, maxChars = 24, lineH = 16 } = {}) {
    const lines = wrap(text, maxChars);
    const t = el('text', { x, y: y - ((lines.length - 1) * lineH) / 2, 'font-family': font, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor });
    lines.forEach((ln, i) => t.append(el('tspan', { x, dy: i ? lineH : 0 }, ln)));
    parent.append(t);
    return t;
  }

  function parseLines(raw) {
    return String(raw || '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => {
      const parts = l.split('|').map(s => s.trim());
      return { raw: l, title: parts[0] || '', sub: parts[1] || '', extra: parts[2] || '' };
    });
  }

  function parseKeyed(raw) {
    const map = {};
    for (const l of String(raw || '').split('\n').map(s => s.trim()).filter(Boolean)) {
      const m = l.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (m) map[m[1].toLowerCase()] = m[2].split('|').map(s => s.trim());
    }
    return map;
  }

  // ---------- 1. Cycle / Feedback Loop ----------
  function drawCycle(svg, raw, { title, font, id }) {
    const items = parseLines(raw);
    const n = Math.max(2, items.length);
    const W = 740, H = 316, cx = W / 2, cy = H / 2 + (title ? 4 : 0);
    const rx = 240, ry = 104, bw = 166, bh = 66;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const defs = el('defs');
    const mk = el('marker', { id: `${id}-arr`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
    mk.append(el('path', { d: 'M0,1 L10,5 L0,9 z', fill: 'var(--vz-accent)' }));
    defs.append(mk); svg.append(defs);

    if (title) addText(svg, cx, cy, title, { size: 15.5, weight: 700, fill: 'var(--vz-ink)', font, maxChars: 22, lineH: 19 });
    // Center ring subtle guide
    svg.append(el('ellipse', { cx, cy, rx: rx * 0.68, ry: ry * 0.66, fill: 'none', stroke: 'var(--vz-line)', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));

    const pts = items.map((_, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, a };
    });

    // Curved connecting arrows along ellipse
    pts.forEach((p, i) => {
      const midA = p.a + (Math.PI * 2 / n) / 2;
      const a1 = p.a + 0.42, a2 = (p.a + Math.PI * 2 / n) - 0.42;
      const sx = cx + Math.cos(a1) * rx, sy = cy + Math.sin(a1) * ry;
      const ex = cx + Math.cos(a2) * rx, ey = cy + Math.sin(a2) * ry;
      const mx = cx + Math.cos(midA) * (rx + 18), my = cy + Math.sin(midA) * (ry + 18);
      svg.append(el('path', { d: `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 2.2, 'marker-end': `url(#${id}-arr)` }));
    });

    // Node cards
    items.forEach((it, i) => {
      const p = pts[i], c = PALETTE[i % PALETTE.length], bg = SOFT[i % SOFT.length];
      svg.append(el('rect', { x: p.x - bw / 2, y: p.y - bh / 2, width: bw, height: bh, rx: 12, fill: 'var(--vz-surface)', stroke: c, 'stroke-width': 2 }));
      svg.append(el('circle', { cx: p.x - bw / 2 + 16, cy: p.y - bh / 2 + 16, r: 10, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      addText(svg, p.x - bw / 2 + 16, p.y - bh / 2 + 20, String(i + 1), { size: 11, weight: 700, fill: c, font });
      addText(svg, p.x + 6, p.y - (it.sub ? 11 : -4), it.title.replace(/^\d+\.\s*/, ''), { size: 13.5, weight: 700, fill: 'var(--vz-ink)', font, maxChars: 17 });
      if (it.sub) addText(svg, p.x + 6, p.y + 13, it.sub, { size: 11.5, fill: 'var(--vz-ink2)', font, maxChars: 21, lineH: 14 });
    });
  }

  // ---------- 2. Iceberg (Editorial Faceted 3D Iceberg — Visible tip vs Hidden causes) ----------
  function drawIceberg(svg, raw, { title, font, id }) {
    const k = parseKeyed(raw);
    const above = k.above || k.top || k.visible || [];
    const below = k.below || k.bottom || k.hidden || [];
    const aboveN = Math.max(above.length, 1);
    const belowN = Math.max(below.length, 1);
    const W = 760;
    const waterY = Math.max(158, 66 + aboveN * 40 + 18);
    const H = Math.max(384, waterY + 56 + belowN * 44 + 22);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Theme-adaptive editorial gradients & clip
    const defs = el('defs');
    const mkGrad = (gid, stops, x1 = '0%', y1 = '0%', x2 = '0%', y2 = '100%') => {
      const g = el('linearGradient', { id: gid, x1, y1, x2, y2 });
      stops.forEach(([off, col, op = 1]) => g.append(el('stop', { offset: off, 'stop-color': col, 'stop-opacity': op })));
      defs.append(g);
    };
    const clip = el('clipPath', { id: `${id}-clip` });
    clip.append(el('rect', { x: 0, y: 0, width: W, height: H, rx: 12 }));
    defs.append(clip);

    mkGrad(`${id}-sky`, [['0%', 'var(--vz-surface)', 0.9], ['100%', 'var(--vz-info-bg)', 0.72]]);
    mkGrad(`${id}-sea`, [['0%', 'var(--vz-accent2)', 0.14], ['42%', 'var(--vz-accent)', 0.16], ['100%', 'var(--vz-accent)', 0.28]]);
    mkGrad(`${id}-ice-hi`, [['0%', 'var(--vz-bg)', 1], ['100%', 'var(--vz-surface)', 0.96]], '0%', '0%', '100%', '100%');
    mkGrad(`${id}-ice-mid`, [['0%', 'var(--vz-info-bg)', 0.95], ['100%', 'var(--vz-accent-soft)', 0.92]], '0%', '0%', '100%', '100%');
    mkGrad(`${id}-ice-sh`, [['0%', 'var(--vz-accent2)', 0.24], ['100%', 'var(--vz-accent)', 0.34]], '0%', '0%', '100%', '100%');
    mkGrad(`${id}-sub-l`, [['0%', 'var(--vz-bg)', 0.72], ['100%', 'var(--vz-accent2)', 0.22]], '0%', '0%', '100%', '100%');
    mkGrad(`${id}-sub-m`, [['0%', 'var(--vz-accent2)', 0.28], ['100%', 'var(--vz-accent)', 0.36]], '0%', '0%', '100%', '100%');
    mkGrad(`${id}-sub-r`, [['0%', 'var(--vz-accent)', 0.34], ['100%', 'var(--vz-accent)', 0.56]], '0%', '0%', '100%', '100%');
    svg.append(defs);

    const root = el('g', { 'clip-path': `url(#${id}-clip)` });
    svg.append(root);

    // Atmospheric sky & deep ocean backdrop
    root.append(el('rect', { x: 0, y: 0, width: W, height: waterY, fill: `url(#${id}-sky)`, 'data-keep': '1' }));
    root.append(el('rect', { x: 0, y: waterY, width: W, height: H - waterY, fill: `url(#${id}-sea)`, 'data-keep': '1' }));

    // Subtle ocean depth contour strata lines
    [0.28, 0.58, 0.84].forEach((f, idx) => {
      const sy = waterY + (H - waterY) * f;
      root.append(el('path', {
        d: `M0 ${sy.toFixed(1)} Q190 ${(sy + (idx % 2 ? 6 : -6)).toFixed(1)} 380 ${sy.toFixed(1)} T760 ${sy.toFixed(1)}`,
        fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 1, opacity: 0.14 - idx * 0.02, 'data-keep': '1',
      }));
    });

    // Sculpted 3D multi-faceted glacier geometry (centered around x = 196)
    const peakTop = Math.max(54, waterY - 104);
    const pPeak = [204, peakTop];
    const pLeftPeak = [150, peakTop + 44];
    const pLeftSaddle = [174, peakTop + 60];
    const pKnee = [196, peakTop + 54];
    const pRightRidge = [244, peakTop + 52];
    const wL = 114, wML = 156, wC = 196, wMR = 230, wR = 276;

    const subH = H - waterY - 20;
    const y1 = waterY + subH * 0.34;
    const y2 = waterY + subH * 0.72;
    const keelY = H - 18;
    const pts = list => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

    // --- Submerged glacier facets (drawn behind waterline sheen) ---
    const subFacets = [
      [[[wL, waterY], [wML, waterY], [142, y1], [86, y1 + 8]], `url(#${id}-sub-l)`],
      [[[86, y1 + 8], [142, y1], [174, y2], [122, y2 + 14]], `url(#${id}-sub-m)`],
      [[[wML, waterY], [wMR, waterY], [244, y1 + 6], [174, y2], [142, y1]], `url(#${id}-sub-l)`],
      [[[wMR, waterY], [wR, waterY], [306, y1 - 4], [244, y1 + 6]], `url(#${id}-sub-r)`],
      [[[244, y1 + 6], [306, y1 - 4], [272, y2 + 10], [202, keelY], [174, y2]], `url(#${id}-sub-r)`],
      [[[122, y2 + 14], [174, y2], [202, keelY]], `url(#${id}-sub-m)`],
    ];
    subFacets.forEach(([poly, fill]) => {
      root.append(el('polygon', {
        points: pts(poly), fill, stroke: 'var(--vz-accent)', 'stroke-opacity': 0.24,
        'stroke-width': 0.9, 'stroke-linejoin': 'round', 'data-keep': '1',
      }));
    });
    // Submerged crisp outer silhouette
    root.append(el('polygon', {
      points: pts([[wL, waterY], [wR, waterY], [306, y1 - 4], [272, y2 + 10], [202, keelY], [122, y2 + 14], [86, y1 + 8]]),
      fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 1.8, 'stroke-opacity': 0.7, 'stroke-linejoin': 'round',
    }));

    // --- Above-water sculpted snow/ice peak facets ---
    const topFacets = [
      [[pLeftPeak, [142, waterY], [wL, waterY]], `url(#${id}-ice-hi)`],
      [[pLeftPeak, pLeftSaddle, [wML, waterY], [142, waterY]], `url(#${id}-ice-mid)`],
      [[pPeak, pKnee, [wML, waterY], pLeftSaddle], `url(#${id}-ice-hi)`],
      [[pKnee, [wC, waterY], [wML, waterY]], `url(#${id}-ice-hi)`],
      [[pPeak, pRightRidge, [wMR, waterY], [wC, waterY], pKnee], `url(#${id}-ice-mid)`],
      [[pRightRidge, [wR, waterY], [wMR, waterY]], `url(#${id}-ice-sh)`],
    ];
    topFacets.forEach(([poly, fill]) => {
      root.append(el('polygon', {
        points: pts(poly), fill, stroke: 'var(--vz-accent2)', 'stroke-opacity': 0.26,
        'stroke-width': 0.85, 'stroke-linejoin': 'round', 'data-keep': '1',
      }));
    });
    // Crisp sunlit ridge line & outer alpine contour
    root.append(el('polyline', {
      points: pts([pPeak, pKnee, [wC, waterY]]), fill: 'none',
      stroke: 'var(--vz-bg)', 'stroke-width': 1.6, opacity: 0.85, 'stroke-linecap': 'round', 'data-keep': '1',
    }));
    root.append(el('polygon', {
      points: pts([[wL, waterY], pLeftPeak, pLeftSaddle, pPeak, pRightRidge, [wR, waterY]]),
      fill: 'none', stroke: 'var(--vz-accent2)', 'stroke-width': 1.9, 'stroke-linejoin': 'round',
    }));

    // Translucent wave ribbon & shimmering surface ripples
    const waveD = `M0 ${waterY} Q95 ${waterY - 6} 190 ${waterY} T380 ${waterY} T570 ${waterY} T760 ${waterY}`;
    root.append(el('path', {
      d: `${waveD} L760 ${waterY + 12} Q665 ${waterY + 16} 570 ${waterY + 12} T380 ${waterY + 12} T190 ${waterY + 12} T0 ${waterY + 12} Z`,
      fill: 'var(--vz-accent2)', opacity: 0.14, 'data-keep': '1',
    }));
    root.append(el('path', { d: waveD, fill: 'none', stroke: 'var(--vz-accent2)', 'stroke-width': 2.2, opacity: 0.9 }));
    // Subtle surface reflection highlights around the iceberg waist
    [
      [96, waterY + 6, 134], [254, waterY + 7, 294], [156, waterY + 14, 232],
    ].forEach(([x1, y, x2]) => {
      root.append(el('line', { x1, y1: y, x2, y2: y, stroke: 'var(--vz-bg)', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.55, 'data-keep': '1' }));
    });

    // Subtle mass-ratio margin labels on far left
    addText(root, 18, waterY - 12, '~15% VISIBLE', { size: 9.5, weight: 700, fill: 'var(--vz-accent2)', anchor: 'start', font: 'var(--vz-mono)' });
    addText(root, 18, waterY + 24, '~85% HIDDEN', { size: 9.5, weight: 700, fill: 'var(--vz-accent)', anchor: 'start', font: 'var(--vz-mono)' });

    if (title) addText(root, 20, 26, title, { size: 15, weight: 700, fill: 'var(--vz-ink)', anchor: 'start', font, maxChars: 22, lineH: 18 });

    // Helper for crisp right-side connected callout cards
    const cardX = 366, cardW = 372;
    const drawSectionHead = (y, text, tone) => {
      root.append(el('circle', { cx: cardX + 5, cy: y - 4, r: 3.5, fill: tone, 'data-keep': '1' }));
      addText(root, cardX + 15, y, text, { size: 10.5, weight: 700, fill: tone, anchor: 'start', font: 'var(--vz-mono)' });
    };
    const drawCard = (y, h, txt, tone, anchorX) => {
      const midY = y + h / 2;
      // Leader line + glowing anchor dot on iceberg flank
      root.append(el('line', {
        x1: anchorX, y1: midY, x2: cardX - 4, y2: midY,
        stroke: tone, 'stroke-width': 1.25, 'stroke-dasharray': '3 3', opacity: 0.65, 'data-keep': '1',
      }));
      root.append(el('circle', { cx: anchorX, cy: midY, r: 3.4, fill: 'var(--vz-bg)', stroke: tone, 'stroke-width': 1.8, 'data-keep': '1' }));
      // Card body + crisp left accent bar
      root.append(el('rect', { x: cardX, y, width: cardW, height: h, rx: 9, fill: 'var(--vz-bg)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.15 }));
      root.append(el('rect', { x: cardX + 1, y: y + 5, width: 3.5, height: h - 10, rx: 1.8, fill: tone, 'data-keep': '1' }));
      addText(root, cardX + 16, y + h / 2 + 4.5, txt, { size: 12.8, weight: 580, fill: 'var(--vz-ink)', anchor: 'start', font, maxChars: 44 });
    };

    // Above-water surface items
    drawSectionHead(34, 'VISIBLE · SURFACE', 'var(--vz-accent2)');
    above.forEach((txt, i) => {
      const y = 50 + i * 40;
      const frac = Math.max(0.15, Math.min(0.92, (y + 16 - peakTop) / Math.max(1, waterY - peakTop)));
      const edgeX = 204 + frac * (wR - 204) + 2;
      drawCard(y, 32, txt, 'var(--vz-accent2)', edgeX);
    });

    // Below-water root cause items
    drawSectionHead(waterY + 28, 'HIDDEN · ROOT CAUSES', 'var(--vz-accent)');
    below.forEach((txt, i) => {
      const y = waterY + 44 + i * 44;
      const cy = y + 17;
      // Follow right submerged flank contour
      let edgeX = 286;
      if (cy < y1) edgeX = wR + ((cy - waterY) / Math.max(1, y1 - waterY)) * (306 - wR);
      else if (cy < y2) edgeX = 306 - ((cy - y1) / Math.max(1, y2 - y1)) * (306 - 272);
      else edgeX = 272 - Math.min(1, (cy - y2) / Math.max(1, keelY - y2)) * (272 - 204);
      drawCard(y, 35, txt, 'var(--vz-accent)', Math.max(216, Math.min(308, edgeX)) + 2);
    });
  }

  // ---------- 3. 2x2 Quadrant Matrix ----------
  function drawQuadrant(svg, raw, { title, font, elHost }) {
    const k = parseKeyed(raw);
    const W = 760, H = 430, padL = 56, padT = title ? 48 : 26, padB = 46, padR = 20;
    const gw = (W - padL - padR) / 2, gh = (H - padT - padB) / 2;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--vz-ink)', font });

    const cells = [
      { key: 'tl', x: padL, y: padT, tone: 'var(--vz-ok)', bg: 'var(--vz-ok-bg)' },
      { key: 'tr', x: padL + gw, y: padT, tone: 'var(--vz-accent)', bg: 'var(--vz-accent-soft)' },
      { key: 'bl', x: padL, y: padT + gh, tone: 'var(--vz-muted)', bg: 'var(--vz-code)' },
      { key: 'br', x: padL + gw, y: padT + gh, tone: 'var(--vz-warn)', bg: 'var(--vz-warn-bg)' },
    ];
    cells.forEach(c => {
      const vals = k[c.key] || [];
      const head = vals[0] || c.key.toUpperCase();
      const body = vals.slice(1).join(' · ');
      svg.append(el('rect', { x: c.x + 5, y: c.y + 5, width: gw - 10, height: gh - 10, rx: 12, fill: c.bg, stroke: c.tone, 'stroke-width': 1.6 }));
      addText(svg, c.x + 20, c.y + 30, head, { size: 14.5, weight: 700, fill: c.tone, anchor: 'start', font, maxChars: 28 });
      if (body) {
        const bullets = body.split(',').map(s => s.trim()).filter(Boolean);
        bullets.forEach((b, bi) => {
          addText(svg, c.x + 22, c.y + 58 + bi * 24, `• ${b}`, { size: 13, fill: 'var(--vz-ink)', anchor: 'start', font, maxChars: 34 });
        });
      }
    });
    // Axes labels
    const xLbl = elHost.getAttribute('x') || 'Low effort  →  High effort';
    const yLbl = elHost.getAttribute('y') || 'Low impact  →  High impact';
    addText(svg, padL + gw, H - 14, xLbl, { size: 12.5, weight: 650, fill: 'var(--vz-ink2)', font, maxChars: 48 });
    const yt = el('text', { x: 20, y: padT + gh, transform: `rotate(-90 20 ${padT + gh})`, 'font-family': font, 'font-size': 12.5, 'font-weight': 650, fill: 'var(--vz-ink2)', 'text-anchor': 'middle' }, yLbl);
    svg.append(yt);
  }

  // ---------- 4. Pyramid ----------
  function drawPyramid(svg, raw, { title, font }) {
    const items = parseLines(raw);
    const n = Math.max(2, items.length);
    const hasNotes = items.some(it => it.sub);
    const W = hasNotes ? 760 : 520, topY = title ? 42 : 16, rowH = 44, H = topY + n * rowH + 16;
    const cx = hasNotes ? 240 : W / 2, maxW = hasNotes ? 400 : 420;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--vz-ink)', font });
    const topW = 84;
    items.forEach((it, i) => {
      const y1 = topY + i * rowH, y2 = y1 + rowH - 5;
      const w1 = topW + (i / n) * (maxW - topW), w2 = topW + ((i + 1) / n) * (maxW - topW);
      const c = PALETTE[i % PALETTE.length], bg = SOFT[i % SOFT.length];
      svg.append(el('polygon', {
        points: `${(cx - w1 / 2).toFixed(1)},${y1} ${(cx + w1 / 2).toFixed(1)},${y1} ${(cx + w2 / 2).toFixed(1)},${y2} ${(cx - w2 / 2).toFixed(1)},${y2}`,
        fill: bg, stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round',
      }));
      const availW = w1 + (w2 - w1) * 0.38 - 18;
      const baseSize = i === 0 ? 12.5 : 13.5;
      const len = Math.max(1, it.title.length);
      const fitSize = len * baseSize * 0.6 > availW
        ? Math.max(10.5, Math.min(baseSize, Math.floor((availW / (len * 0.6)) * 10) / 10))
        : baseSize;
      const maxChars = Math.max(8, Math.floor(availW / (fitSize * 0.58)));
      addText(svg, cx, (y1 + y2) / 2 + 4.5, it.title, { size: fitSize, weight: 700, fill: 'var(--vz-ink)', font, maxChars, lineH: Math.round(fitSize + 2.5) });
      if (it.sub) {
        svg.append(el('line', { x1: cx + (w1 + w2) / 4 + 8, y1: (y1 + y2) / 2, x2: 472, y2: (y1 + y2) / 2, stroke: 'var(--vz-line)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
        addText(svg, 482, (y1 + y2) / 2 + 4, it.sub, { size: 13, fill: 'var(--vz-ink2)', anchor: 'start', font, maxChars: 34 });
      }
    });
  }

  // ---------- 5. Funnel ----------
  function drawFunnel(svg, raw, { title, font }) {
    const items = parseLines(raw);
    const n = Math.max(2, items.length);
    const hasNotes = items.some(it => it.extra);
    const W = hasNotes ? 760 : 520, topY = title ? 42 : 16, rowH = 44, H = topY + n * rowH + 16;
    const cx = hasNotes ? 250 : W / 2, maxW = hasNotes ? 420 : 430;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--vz-ink)', font });
    items.forEach((it, i) => {
      const y1 = topY + i * rowH, y2 = y1 + rowH - 6;
      const w1 = maxW * (1 - (i / n) * 0.65), w2 = maxW * (1 - ((i + 1) / n) * 0.65);
      const c = PALETTE[i % PALETTE.length], bg = SOFT[i % SOFT.length];
      svg.append(el('polygon', {
        points: `${(cx - w1 / 2).toFixed(1)},${y1} ${(cx + w1 / 2).toFixed(1)},${y1} ${(cx + w2 / 2).toFixed(1)},${y2} ${(cx - w2 / 2).toFixed(1)},${y2}`,
        fill: bg, stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round',
      }));
      addText(svg, cx, (y1 + y2) / 2 + 5, it.title + (it.sub ? ` · ${it.sub}` : ''), { size: 13.5, weight: 700, fill: 'var(--vz-ink)', font, maxChars: 28 });
      if (it.extra) {
        svg.append(el('line', { x1: cx + (w1 + w2) / 4 + 8, y1: (y1 + y2) / 2, x2: 492, y2: (y1 + y2) / 2, stroke: 'var(--vz-line)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
        addText(svg, 502, (y1 + y2) / 2 + 4, it.extra, { size: 13, fill: 'var(--vz-ink2)', anchor: 'start', font, maxChars: 30 });
      }
    });
  }

  // ---------- 6. Venn (2 or 3 circles) ----------
  function drawVenn(svg, raw, { title, font }) {
    const k = parseKeyed(raw);
    const has3 = !!(k.c);
    const W = 760, H = has3 ? 420 : 340, cy = has3 ? 215 : 185;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 26, title, { size: 16, weight: 700, fill: 'var(--vz-ink)', font });
    const circles = has3
      ? [{ k: 'a', x: 315, y: 168, r: 112, c: PALETTE[0], bg: SOFT[0], tx: 255, ty: 148 },
         { k: 'b', x: 445, y: 168, r: 112, c: PALETTE[1], bg: SOFT[1], tx: 505, ty: 148 },
         { k: 'c', x: 380, y: 268, r: 112, c: PALETTE[2], bg: SOFT[2], tx: 380, ty: 318 }]
      : [{ k: 'a', x: 295, y: cy, r: 122, c: PALETTE[0], bg: SOFT[0], tx: 235, ty: cy },
         { k: 'b', x: 465, y: cy, r: 122, c: PALETTE[1], bg: SOFT[1], tx: 525, ty: cy }];
    circles.forEach(ci => {
      svg.append(el('circle', { cx: ci.x, cy: ci.y, r: ci.r, fill: ci.bg, stroke: ci.c, 'stroke-width': 2.2, opacity: '0.78' }));
    });
    circles.forEach(ci => {
      const vals = k[ci.k] || [ci.k.toUpperCase()];
      addText(svg, ci.tx, ci.ty - (vals[1] ? 8 : 0), vals[0], { size: 14.5, weight: 700, fill: ci.c, font, maxChars: 16 });
      if (vals[1]) addText(svg, ci.tx, ci.ty + 14, vals[1], { size: 12, fill: 'var(--vz-ink2)', font, maxChars: 18 });
    });
    const mid = k.abc || k.ab || k.center;
    if (mid) addText(svg, 380, has3 ? 208 : cy + 4, mid.join(' · '), { size: 13.5, weight: 700, fill: 'var(--vz-ink)', font, maxChars: 16 });
  }

  // ---------- 7. Balance Scale / Trade-off Seesaw ----------
  function drawScale(svg, raw, { title, font }) {
    const k = parseKeyed(raw);
    const parseSide = arr => {
      let label = arr?.[0] || '', sub = '', weight = 5;
      for (const s of (arr || []).slice(1)) {
        const wm = s.match(/weight\s*=\s*(\d+(?:\.\d+)?)/i);
        if (wm) weight = parseFloat(wm[1]);
        else sub = sub ? `${sub} · ${s}` : s;
      }
      return { label, sub, weight };
    };
    const L = parseSide(k.left || ['Option A', 'weight=6']);
    const R = parseSide(k.right || ['Option B', 'weight=4']);
    const W = 760, H = title ? 258 : 232, cx = W / 2, pivotY = title ? 186 : 162;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, cx, 24, title, { size: 15.5, weight: 700, fill: 'var(--vz-ink)', font, maxChars: 54 });

    const tilt = Math.max(-14, Math.min(14, (R.weight - L.weight) * 3.2));
    const rad = (tilt * Math.PI) / 180;
    const arm = 215;
    const lx = cx - Math.cos(rad) * arm, ly = pivotY - Math.sin(rad) * arm;
    const rx = cx + Math.cos(rad) * arm, ry = pivotY + Math.sin(rad) * arm;

    // Fulcrum triangle
    svg.append(el('polygon', { points: `${cx},${pivotY} ${cx - 32},${pivotY + 62} ${cx + 32},${pivotY + 62}`, fill: 'var(--vz-code)', stroke: 'var(--vz-ink)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    svg.append(el('line', { x1: cx - 64, y1: pivotY + 62, x2: cx + 64, y2: pivotY + 62, stroke: 'var(--vz-ink)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    // Beam
    svg.append(el('line', { x1: lx, y1: ly, x2: rx, y2: ry, stroke: 'var(--vz-ink)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    svg.append(el('circle', { cx, cy: pivotY, r: 7, fill: 'var(--vz-accent)', stroke: 'var(--vz-surface)', 'stroke-width': 2 }));

    // Left & Right weighted blocks
    const drawPan = (px, py, side, tone, bg) => {
      const bw = 200, bh = 74;
      svg.append(el('rect', { x: px - bw / 2, y: py - bh - 8, width: bw, height: bh, rx: 12, fill: bg, stroke: tone, 'stroke-width': 2 }));
      addText(svg, px, py - bh / 2 - (side.sub ? 14 : 4), side.label, { size: 14.5, weight: 700, fill: tone, font, maxChars: 22 });
      if (side.sub) addText(svg, px, py - bh / 2 + 10, side.sub, { size: 12, fill: 'var(--vz-ink2)', font, maxChars: 26, lineH: 15 });
    };
    drawPan(lx, ly, L, L.weight >= R.weight ? 'var(--vz-bad)' : 'var(--vz-ok)', L.weight >= R.weight ? 'var(--vz-bad-bg)' : 'var(--vz-ok-bg)');
    drawPan(rx, ry, R, R.weight > L.weight ? 'var(--vz-bad)' : 'var(--vz-ok)', R.weight > L.weight ? 'var(--vz-bad-bg)' : 'var(--vz-ok-bg)');
  }

  const BUILTIN = { cycle: drawCycle, iceberg: drawIceberg, quadrant: drawQuadrant, pyramid: drawPyramid, funnel: drawFunnel, venn: drawVenn, scale: drawScale };

  function sketchify(svg) {
    if (!window.rough) return;
    const rc = rough.svg(svg);
    const base = { roughness: 0.65, bowing: 0.75, disableMultiStroke: true, fillStyle: 'solid', ...(VZ.config.rough || {}) };
    [...svg.querySelectorAll('rect, circle, ellipse, line, polygon, path')]
      .filter(n => !n.closest('defs, marker, [data-keep]'))
      .forEach((n, idx) => {
        const cs = getComputedStyle(n);
        const stroke = cs.stroke && cs.stroke !== 'none' ? cs.stroke : 'none';
        const fill = cs.fill && cs.fill !== 'none' && n.tagName !== 'line' ? cs.fill : undefined;
        if (stroke === 'none' && !fill) return;
        const o = { ...base, seed: idx + 11, stroke, strokeWidth: parseFloat(cs.strokeWidth) || 2, fill, fillStyle: 'solid' };
        const num = a => parseFloat(n.getAttribute(a)) || 0;
        const pts = () => (n.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number).reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
        let node = null;
        const tag = n.tagName.toLowerCase();
        if (tag === 'rect') {
          const rx = num('rx'), x = num('x'), y = num('y'), w = num('width'), h = num('height');
          if (rx > 0) {
            const r = Math.min(rx, w / 2, h / 2);
            node = rc.path(`M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y}Z`, o);
          } else node = rc.rectangle(x, y, w, h, o);
        } else if (tag === 'circle') node = rc.circle(num('cx'), num('cy'), num('r') * 2, o);
        else if (tag === 'ellipse') node = rc.ellipse(num('cx'), num('cy'), num('rx') * 2, num('ry') * 2, o);
        else if (tag === 'line') node = rc.line(num('x1'), num('y1'), num('x2'), num('y2'), o);
        else if (tag === 'polygon') node = rc.polygon(pts(), o);
        else if (tag === 'path') node = rc.path(n.getAttribute('d') || '', o);
        if (node) {
          if (n.getAttribute('marker-end')) { const p = node.querySelector('path'); if (p) p.setAttribute('marker-end', n.getAttribute('marker-end')); }
          n.replaceWith(node);
        }
      });
  }

  let seq = 0;

  class VzDiagram extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      try { this._raw = VZ.payload(this).text; } catch (e) { return VZ.fail(this, `vz-diagram: ${e.message}`); }
      const sketch = this._isSketch();
      if (sketch) { try { await VZ.lib('rough'); } catch (e) { return VZ.fail(this, `vz-diagram: ${e.message}`); } }
      await this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    _isSketch() { return this.getAttribute('style') === 'sketch' || this.hasAttribute('sketch'); }
    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const type = (this.getAttribute('type') || 'cycle').toLowerCase();
      const fn = VZ.diagrams.get(type) || BUILTIN[type];
      if (!fn) return VZ.fail(this, `vz-diagram: unknown type "${type}" (built-in: ${Object.keys(BUILTIN).join(', ')})`);
      const sketch = this._isSketch();
      const font = sketch ? 'var(--vz-sketch)' : 'var(--vz-sans)';
      if (sketch && document.fonts?.load) {
        await Promise.race([document.fonts.load('400 16px "Patrick Hand"'), new Promise(r => setTimeout(r, 1200))]).catch(() => {});
      }
      const id = `vzdg${++seq}`;
      const svg = el('svg', { class: `vzdg-svg${sketch ? ' is-sketch' : ''}`, role: 'img', 'aria-label': this.getAttribute('title') || `${type} diagram` });
      fn(svg, this._raw, { title: this.getAttribute('title') || '', font, id, elHost: this, el, addText, PALETTE, SOFT });

      const wrap = document.createElement('div');
      wrap.className = 'vzdg-stage vz-viewable';
      wrap.tabIndex = 0;
      wrap.append(svg);
      const parts = [wrap];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzdg-caption', textContent: cap }));
      this.replaceChildren(...parts);

      if (sketch) sketchify(svg);
      const openView = () => VZ.openLightbox(wrap, { node: svg, exportable: true, filename: `${type}-diagram.svg` });
      wrap.addEventListener('click', e => {
        if (e.target.closest('.vz-tools-bar')) return;
        openView();
      });
      wrap.addEventListener('keydown', e => {
        if (e.target !== wrap) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
      });
      if (!this.hasAttribute('no-tools')) {
        VZ.attachExportBar(wrap, () => svg, { filename: `${type}-diagram.svg`, lightbox: true });
      }
    }
  }

  VZ.parseDiagramLines = parseLines;
  VZ.parseDiagramKeyed = parseKeyed;
  VZ.define('vz-diagram', VzDiagram);
})();
