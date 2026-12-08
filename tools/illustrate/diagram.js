/* dk-diagram — 7 editorial conceptual diagrams (cycle, iceberg, quadrant, pyramid, funnel, venn, scale).
   <dk-diagram type="cycle|iceberg|quadrant|pyramid|funnel|venn|scale" [style="clean|sketch"] [title="…"] [exportable]>
     <script type="text/plain">…compact lines…</script>
   </dk-diagram>
   In Markdown: ```diagram cycle sketch title="Feedback loop"
   Extensible via DK.registerDiagram(type, fn). Outputs crisp standalone SVG, adapts live to themes. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const PALETTE = ['var(--dk-accent)', 'var(--dk-accent2)', 'var(--dk-ok)', 'var(--dk-warn)', 'var(--dk-idea)', 'var(--dk-bad)'];
  const SOFT = ['var(--dk-accent-soft)', 'var(--dk-info-bg)', 'var(--dk-ok-bg)', 'var(--dk-warn-bg)', 'var(--dk-idea-bg)', 'var(--dk-bad-bg)'];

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

  function addText(parent, x, y, text, { size = 13, weight = 400, fill = 'var(--dk-ink)', anchor = 'middle', font, maxChars = 24, lineH = 16 } = {}) {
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
    mk.append(el('path', { d: 'M0,1 L10,5 L0,9 z', fill: 'var(--dk-accent)' }));
    defs.append(mk); svg.append(defs);

    if (title) addText(svg, cx, cy, title, { size: 15.5, weight: 700, fill: 'var(--dk-ink)', font, maxChars: 22, lineH: 19 });
    // Center ring subtle guide
    svg.append(el('ellipse', { cx, cy, rx: rx * 0.68, ry: ry * 0.66, fill: 'none', stroke: 'var(--dk-line)', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));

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
      svg.append(el('path', { d: `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, fill: 'none', stroke: 'var(--dk-accent)', 'stroke-width': 2.2, 'marker-end': `url(#${id}-arr)` }));
    });

    // Node cards
    items.forEach((it, i) => {
      const p = pts[i], c = PALETTE[i % PALETTE.length], bg = SOFT[i % SOFT.length];
      svg.append(el('rect', { x: p.x - bw / 2, y: p.y - bh / 2, width: bw, height: bh, rx: 12, fill: 'var(--dk-surface)', stroke: c, 'stroke-width': 2 }));
      svg.append(el('circle', { cx: p.x - bw / 2 + 16, cy: p.y - bh / 2 + 16, r: 10, fill: bg, stroke: c, 'stroke-width': 1.5 }));
      addText(svg, p.x - bw / 2 + 16, p.y - bh / 2 + 20, String(i + 1), { size: 11, weight: 700, fill: c, font });
      addText(svg, p.x + 6, p.y - (it.sub ? 11 : -4), it.title.replace(/^\d+\.\s*/, ''), { size: 13.5, weight: 700, fill: 'var(--dk-ink)', font, maxChars: 17 });
      if (it.sub) addText(svg, p.x + 6, p.y + 13, it.sub, { size: 11.5, fill: 'var(--dk-ink2)', font, maxChars: 21, lineH: 14 });
    });
  }

  // ---------- 2. Iceberg (Visible tip vs Hidden causes) ----------
  function drawIceberg(svg, raw, { title, font }) {
    const k = parseKeyed(raw);
    const above = k.above || k.top || k.visible || [];
    const below = k.below || k.bottom || k.hidden || [];
    const W = 760, H = Math.max(360, 175 + Math.max(above.length, 2) * 34 + below.length * 40);
    const waterY = 152;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Sky & deep ocean backdrop
    svg.append(el('rect', { x: 0, y: 0, width: W, height: waterY, fill: 'var(--dk-info-bg)', opacity: '0.45', 'data-keep': '1' }));
    svg.append(el('rect', { x: 0, y: waterY, width: W, height: H - waterY, fill: 'var(--dk-accent-soft)', opacity: '0.55', 'data-keep': '1' }));
    // Iceberg silhouette (tip + massive submerged body)
    svg.append(el('polygon', { points: `215,34 285,${waterY} 145,${waterY}`, fill: 'var(--dk-surface)', stroke: 'var(--dk-accent2)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    svg.append(el('polygon', { points: `145,${waterY} 285,${waterY} 335,${H - 42} 215,${H - 18} 95,${H - 48}`, fill: 'var(--dk-surface)', stroke: 'var(--dk-accent)', 'stroke-width': 2.2, opacity: '0.88', 'stroke-linejoin': 'round' }));
    // Water wave line
    svg.append(el('path', { d: `M0 ${waterY} Q95 ${waterY - 7} 190 ${waterY} T380 ${waterY} T570 ${waterY} T760 ${waterY}`, fill: 'none', stroke: 'var(--dk-accent2)', 'stroke-width': 2.5 }));
    if (title) addText(svg, 22, 28, title, { size: 15, weight: 700, fill: 'var(--dk-ink)', anchor: 'start', font, maxChars: 24 });

    addText(svg, 365, 34, 'VISIBLE / SURFACE', { size: 11, weight: 700, fill: 'var(--dk-accent2)', anchor: 'start', font });
    above.forEach((txt, i) => {
      const y = 52 + i * 38;
      svg.append(el('rect', { x: 365, y, width: 370, height: 30, rx: 8, fill: 'var(--dk-surface)', stroke: 'var(--dk-accent2)', 'stroke-width': 1.5 }));
      addText(svg, 380, y + 19, txt, { size: 13, weight: 600, fill: 'var(--dk-ink)', anchor: 'start', font, maxChars: 44 });
    });

    addText(svg, 365, waterY + 26, 'HIDDEN / ROOT CAUSES', { size: 11, weight: 700, fill: 'var(--dk-accent)', anchor: 'start', font });
    below.forEach((txt, i) => {
      const y = waterY + 42 + i * 42;
      svg.append(el('rect', { x: 365, y, width: 370, height: 34, rx: 8, fill: 'var(--dk-surface)', stroke: 'var(--dk-accent)', 'stroke-width': 1.6 }));
      addText(svg, 380, y + 21, txt, { size: 13, weight: 550, fill: 'var(--dk-ink)', anchor: 'start', font, maxChars: 44 });
    });
  }

  // ---------- 3. 2x2 Quadrant Matrix ----------
  function drawQuadrant(svg, raw, { title, font, elHost }) {
    const k = parseKeyed(raw);
    const W = 760, H = 430, padL = 56, padT = title ? 48 : 26, padB = 46, padR = 20;
    const gw = (W - padL - padR) / 2, gh = (H - padT - padB) / 2;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--dk-ink)', font });

    const cells = [
      { key: 'tl', x: padL, y: padT, tone: 'var(--dk-ok)', bg: 'var(--dk-ok-bg)' },
      { key: 'tr', x: padL + gw, y: padT, tone: 'var(--dk-accent)', bg: 'var(--dk-accent-soft)' },
      { key: 'bl', x: padL, y: padT + gh, tone: 'var(--dk-muted)', bg: 'var(--dk-code)' },
      { key: 'br', x: padL + gw, y: padT + gh, tone: 'var(--dk-warn)', bg: 'var(--dk-warn-bg)' },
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
          addText(svg, c.x + 22, c.y + 58 + bi * 24, `• ${b}`, { size: 13, fill: 'var(--dk-ink)', anchor: 'start', font, maxChars: 34 });
        });
      }
    });
    // Axes labels
    const xLbl = elHost.getAttribute('x') || 'Low effort  →  High effort';
    const yLbl = elHost.getAttribute('y') || 'Low impact  →  High impact';
    addText(svg, padL + gw, H - 14, xLbl, { size: 12.5, weight: 650, fill: 'var(--dk-ink2)', font, maxChars: 48 });
    const yt = el('text', { x: 20, y: padT + gh, transform: `rotate(-90 20 ${padT + gh})`, 'font-family': font, 'font-size': 12.5, 'font-weight': 650, fill: 'var(--dk-ink2)', 'text-anchor': 'middle' }, yLbl);
    svg.append(yt);
  }

  // ---------- 4. Pyramid ----------
  function drawPyramid(svg, raw, { title, font }) {
    const items = parseLines(raw);
    const n = Math.max(2, items.length);
    const W = 760, topY = title ? 42 : 16, rowH = 44, H = topY + n * rowH + 16;
    const cx = 240, maxW = 400;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--dk-ink)', font });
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
      addText(svg, cx, (y1 + y2) / 2 + 4.5, it.title, { size: fitSize, weight: 700, fill: 'var(--dk-ink)', font, maxChars, lineH: Math.round(fitSize + 2.5) });
      if (it.sub) {
        svg.append(el('line', { x1: cx + (w1 + w2) / 4 + 8, y1: (y1 + y2) / 2, x2: 472, y2: (y1 + y2) / 2, stroke: 'var(--dk-line)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
        addText(svg, 482, (y1 + y2) / 2 + 4, it.sub, { size: 13, fill: 'var(--dk-ink2)', anchor: 'start', font, maxChars: 34 });
      }
    });
  }

  // ---------- 5. Funnel ----------
  function drawFunnel(svg, raw, { title, font }) {
    const items = parseLines(raw);
    const n = Math.max(2, items.length);
    const W = 760, topY = title ? 42 : 16, rowH = 44, H = topY + n * rowH + 16;
    const cx = 250, maxW = 420;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 24, title, { size: 16, weight: 700, fill: 'var(--dk-ink)', font });
    items.forEach((it, i) => {
      const y1 = topY + i * rowH, y2 = y1 + rowH - 6;
      const w1 = maxW * (1 - (i / n) * 0.65), w2 = maxW * (1 - ((i + 1) / n) * 0.65);
      const c = PALETTE[i % PALETTE.length], bg = SOFT[i % SOFT.length];
      svg.append(el('polygon', {
        points: `${(cx - w1 / 2).toFixed(1)},${y1} ${(cx + w1 / 2).toFixed(1)},${y1} ${(cx + w2 / 2).toFixed(1)},${y2} ${(cx - w2 / 2).toFixed(1)},${y2}`,
        fill: bg, stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round',
      }));
      addText(svg, cx, (y1 + y2) / 2 + 5, it.title + (it.sub ? ` · ${it.sub}` : ''), { size: 13.5, weight: 700, fill: 'var(--dk-ink)', font, maxChars: 28 });
      if (it.extra) {
        svg.append(el('line', { x1: cx + (w1 + w2) / 4 + 8, y1: (y1 + y2) / 2, x2: 492, y2: (y1 + y2) / 2, stroke: 'var(--dk-line)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
        addText(svg, 502, (y1 + y2) / 2 + 4, it.extra, { size: 13, fill: 'var(--dk-ink2)', anchor: 'start', font, maxChars: 30 });
      }
    });
  }

  // ---------- 6. Venn (2 or 3 circles) ----------
  function drawVenn(svg, raw, { title, font }) {
    const k = parseKeyed(raw);
    const has3 = !!(k.c);
    const W = 760, H = has3 ? 420 : 340, cy = has3 ? 215 : 185;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (title) addText(svg, W / 2, 26, title, { size: 16, weight: 700, fill: 'var(--dk-ink)', font });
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
      if (vals[1]) addText(svg, ci.tx, ci.ty + 14, vals[1], { size: 12, fill: 'var(--dk-ink2)', font, maxChars: 18 });
    });
    const mid = k.abc || k.ab || k.center;
    if (mid) addText(svg, 380, has3 ? 208 : cy + 4, mid.join(' · '), { size: 13.5, weight: 700, fill: 'var(--dk-ink)', font, maxChars: 16 });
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
    if (title) addText(svg, cx, 24, title, { size: 15.5, weight: 700, fill: 'var(--dk-ink)', font, maxChars: 54 });

    const tilt = Math.max(-14, Math.min(14, (R.weight - L.weight) * 3.2));
    const rad = (tilt * Math.PI) / 180;
    const arm = 215;
    const lx = cx - Math.cos(rad) * arm, ly = pivotY - Math.sin(rad) * arm;
    const rx = cx + Math.cos(rad) * arm, ry = pivotY + Math.sin(rad) * arm;

    // Fulcrum triangle
    svg.append(el('polygon', { points: `${cx},${pivotY} ${cx - 32},${pivotY + 62} ${cx + 32},${pivotY + 62}`, fill: 'var(--dk-code)', stroke: 'var(--dk-ink)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    svg.append(el('line', { x1: cx - 64, y1: pivotY + 62, x2: cx + 64, y2: pivotY + 62, stroke: 'var(--dk-ink)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    // Beam
    svg.append(el('line', { x1: lx, y1: ly, x2: rx, y2: ry, stroke: 'var(--dk-ink)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    svg.append(el('circle', { cx, cy: pivotY, r: 7, fill: 'var(--dk-accent)', stroke: 'var(--dk-surface)', 'stroke-width': 2 }));

    // Left & Right weighted blocks
    const drawPan = (px, py, side, tone, bg) => {
      const bw = 200, bh = 74;
      svg.append(el('rect', { x: px - bw / 2, y: py - bh - 8, width: bw, height: bh, rx: 12, fill: bg, stroke: tone, 'stroke-width': 2 }));
      addText(svg, px, py - bh / 2 - (side.sub ? 14 : 4), side.label, { size: 14.5, weight: 700, fill: tone, font, maxChars: 22 });
      if (side.sub) addText(svg, px, py - bh / 2 + 10, side.sub, { size: 12, fill: 'var(--dk-ink2)', font, maxChars: 26, lineH: 15 });
    };
    drawPan(lx, ly, L, L.weight >= R.weight ? 'var(--dk-bad)' : 'var(--dk-ok)', L.weight >= R.weight ? 'var(--dk-bad-bg)' : 'var(--dk-ok-bg)');
    drawPan(rx, ry, R, R.weight > L.weight ? 'var(--dk-bad)' : 'var(--dk-ok)', R.weight > L.weight ? 'var(--dk-bad-bg)' : 'var(--dk-ok-bg)');
  }

  const BUILTIN = { cycle: drawCycle, iceberg: drawIceberg, quadrant: drawQuadrant, pyramid: drawPyramid, funnel: drawFunnel, venn: drawVenn, scale: drawScale };

  function sketchify(svg) {
    if (!window.rough) return;
    const rc = rough.svg(svg);
    const base = { roughness: 0.65, bowing: 0.75, disableMultiStroke: true, fillStyle: 'solid', ...(DK.config.rough || {}) };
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

  class DkDiagram extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      try { this._raw = DK.payload(this).text; } catch (e) { return DK.fail(this, `dk-diagram: ${e.message}`); }
      const sketch = this._isSketch();
      if (sketch) { try { await DK.lib('rough'); } catch (e) { return DK.fail(this, `dk-diagram: ${e.message}`); } }
      await this._render();
      this._onTheme = () => this._render();
      document.addEventListener('dk:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme); }
    _isSketch() { return this.getAttribute('style') === 'sketch' || this.hasAttribute('sketch'); }
    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const type = (this.getAttribute('type') || 'cycle').toLowerCase();
      const fn = DK.diagrams.get(type) || BUILTIN[type];
      if (!fn) return DK.fail(this, `dk-diagram: unknown type "${type}" (built-in: ${Object.keys(BUILTIN).join(', ')})`);
      const sketch = this._isSketch();
      const font = sketch ? 'var(--dk-sketch)' : 'var(--dk-sans)';
      if (sketch && document.fonts?.load) {
        await Promise.race([document.fonts.load('400 16px "Patrick Hand"'), new Promise(r => setTimeout(r, 1200))]).catch(() => {});
      }
      const id = `dkdg${++seq}`;
      const svg = el('svg', { class: `dkdg-svg${sketch ? ' is-sketch' : ''}`, role: 'img', 'aria-label': this.getAttribute('title') || `${type} diagram` });
      fn(svg, this._raw, { title: this.getAttribute('title') || '', font, id, elHost: this, el, addText, PALETTE, SOFT });

      const wrap = document.createElement('div');
      wrap.className = 'dkdg-stage dk-viewable';
      wrap.tabIndex = 0;
      wrap.append(svg);
      const parts = [wrap];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'dkdg-caption', textContent: cap }));
      this.replaceChildren(...parts);

      if (sketch) sketchify(svg);
      const openView = () => DK.openLightbox(wrap, { node: svg, exportable: true, filename: `${type}-diagram.svg` });
      wrap.addEventListener('click', e => {
        if (e.target.closest('.dk-tools-bar')) return;
        openView();
      });
      wrap.addEventListener('keydown', e => {
        if (e.target !== wrap) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
      });
      if (!this.hasAttribute('no-tools')) {
        DK.attachExportBar(wrap, () => svg, { filename: `${type}-diagram.svg`, lightbox: true });
      }
    }
  }

  DK.parseDiagramLines = parseLines;
  DK.parseDiagramKeyed = parseKeyed;
  DK.define('dk-diagram', DkDiagram, 'doc-diagram');
})();
