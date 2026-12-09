/* vz-iso — Pure-SVG 2.5D isometric cloud & infrastructure architecture diagram (Isoflow / FossFLOW style).
   <vz-iso [title="CloudEdge Architecture"] [exportable]>
     <script type="text/plain">
       group edge "Edge Network" 0,0..1,2 tone=info
       group vpc  "Cloud VPC"    2,0..4,2 tone=accent
       node web [client]  "Web App"    at 0,1 tone=info
       node gw  [gateway] "API Gate"   at 2,1 tone=accent
       node api [service] "Order API"  at 3,0 tone=accent
       node q   [queue]   "Kafka"      at 3,2 tone=warn
       node db  [db]      "Postgres"   at 4,1 tone=ok
       web -> gw  : "HTTPS" (info)
       gw  -> api : "gRPC" (accent)
       api -> db  : "TX" (ok)
       api -> q   : "Events" (warn, dashed)
     </script>
   </vz-iso>
   In Markdown: ```iso [title="…"]. Zero dependencies, crisp standalone SVG & 2x PNG export, adapts to all 6 themes. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  const TONES = {
    accent: { c: 'var(--vz-accent)', bg: 'var(--vz-accent-soft)' },
    info:   { c: 'var(--vz-accent2)', bg: 'var(--vz-info-bg)' },
    ok:     { c: 'var(--vz-ok)', bg: 'var(--vz-ok-bg)' },
    warn:   { c: 'var(--vz-warn)', bg: 'var(--vz-warn-bg)' },
    bad:    { c: 'var(--vz-bad)', bg: 'var(--vz-bad-bg)' },
    idea:   { c: 'var(--vz-idea)', bg: 'var(--vz-idea-bg)' },
    muted:  { c: 'var(--vz-muted)', bg: 'var(--vz-surface)' },
  };
  const toneOf = t => TONES[t] || TONES.accent;

  function parseIsoDSL(raw) {
    const groups = [], nodes = [], edges = [];
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let m;
      // group id "Label" x1,y1..x2,y2 tone=info
      if ((m = line.match(/^group\s+([\w-]+)\s+"([^"]+)"\s+(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\.\.(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(.*)$/i))) {
        const tone = (m[7] || '').match(/tone=([\w-]+)/)?.[1] || 'info';
        groups.push({ id: m[1], label: m[2], x1: +m[3], y1: +m[4], x2: +m[5], y2: +m[6], tone });
        continue;
      }
      // node id [kind] "Label" at x,y sub="…" tone=accent
      if ((m = line.match(/^node\s+([\w-]+)(?:\s+\[([\w-]+)\])?\s+"([^"]+)"\s+(?:at|@)\s*(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(.*)$/i))) {
        const rest = m[6] || '';
        const tone = rest.match(/tone=([\w-]+)/)?.[1] || 'accent';
        const sub = rest.match(/sub="([^"]*)"/)?.[1] || '';
        nodes.push({ id: m[1], kind: (m[2] || 'service').toLowerCase(), label: m[3], x: +m[4], y: +m[5], sub, tone });
        continue;
      }
      // a -> b : "Label" (tone, dashed)
      if ((m = line.match(/^([\w-]+)\s*(->|-->|<->)\s*([\w-]+)(?:\s*:\s*(?:"([^"]*)"|([^()]+?)))?(?:\s*\(([^)]*)\))?$/))) {
        const flags = (m[6] || '').split(/[\s,]+/).filter(Boolean);
        const tone = flags.find(f => TONES[f]) || 'accent';
        edges.push({
          from: m[1], to: m[3],
          label: (m[4] ?? m[5] ?? '').trim(),
          tone,
          dashed: flags.includes('dashed') || m[2] === '-->',
          both: m[2] === '<->',
        });
      }
    }
    return { groups, nodes, edges };
  }

  // Isometric prism helper (top, left, right faces centered at gx, gy with size sx, sy and height h)
  function drawPrism(parent, proj, gx, gy, gz, sx, sy, h, { top, left, right, stroke, sw = 1.25 }) {
    const p = (x, y, z) => proj(x, y, z).map(n => n.toFixed(1)).join(',');
    const x0 = gx - sx / 2, x1 = gx + sx / 2, y0 = gy - sy / 2, y1 = gy + sy / 2, z0 = gz, z1 = gz + h;
    // Left face (y = y1)
    parent.append(el('polygon', {
      points: `${p(x0, y1, z0)} ${p(x1, y1, z0)} ${p(x1, y1, z1)} ${p(x0, y1, z1)}`,
      fill: left, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round',
    }));
    // Right face (x = x1)
    parent.append(el('polygon', {
      points: `${p(x1, y0, z0)} ${p(x1, y1, z0)} ${p(x1, y1, z1)} ${p(x1, y0, z1)}`,
      fill: right, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round',
    }));
    // Top face (z = z1)
    parent.append(el('polygon', {
      points: `${p(x0, y0, z1)} ${p(x1, y0, z1)} ${p(x1, y1, z1)} ${p(x0, y1, z1)}`,
      fill: top, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round',
    }));
  }

  // Isometric cylinder helper (for db / cache)
  function drawCylinder(parent, proj, gx, gy, gz, r, h, { top, body, stroke }) {
    const [bx, by] = proj(gx, gy, gz);
    const [tx, ty] = proj(gx, gy, gz + h);
    const rx = r * 54, ry = r * 27;
    parent.append(el('path', {
      d: `M${(tx - rx).toFixed(1)} ${ty.toFixed(1)} L${(bx - rx).toFixed(1)} ${by.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(bx + rx).toFixed(1)} ${by.toFixed(1)} L${(tx + rx).toFixed(1)} ${ty.toFixed(1)} Z`,
      fill: body, stroke, 'stroke-width': 1.35, 'stroke-linejoin': 'round',
    }));
    // Subtle middle ring
    const my = (ty + by) / 2;
    parent.append(el('path', {
      d: `M${(tx - rx).toFixed(1)} ${my.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(tx + rx).toFixed(1)} ${my.toFixed(1)}`,
      fill: 'none', stroke, 'stroke-width': 0.9, opacity: 0.45,
    }));
    parent.append(el('ellipse', {
      cx: tx.toFixed(1), cy: ty.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1),
      fill: top, stroke, 'stroke-width': 1.35,
    }));
  }

  let seq = 0;

  class VzIso extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._raw = VZ.payload(this).text;
      this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    _render() {
      const { groups, nodes, edges } = parseIsoDSL(this._raw);
      if (!nodes.length) return VZ.fail(this, 'vz-iso: add at least one node (e.g. node api [service] "Order API" at 1,1)');

      const title = this.getAttribute('title') || '';
      const id = `vziso${++seq}`;
      const TW = 84, TH = 44, ZH = 34;
      const rawProj = (gx, gy, gz = 0) => [(gx - gy) * TW, (gx + gy) * TH - gz * ZH];

      // Compute tight bounding box across all groups & nodes
      const pts = [];
      for (const g of groups) {
        for (const [x, y] of [[g.x1 - 0.55, g.y1 - 0.55], [g.x2 + 0.55, g.y1 - 0.55], [g.x2 + 0.55, g.y2 + 0.55], [g.x1 - 0.55, g.y2 + 0.55]]) {
          pts.push(rawProj(x, y, 0));
        }
      }
      for (const n of nodes) {
        pts.push(rawProj(n.x - 0.5, n.y - 0.5, 1.4));
        pts.push(rawProj(n.x + 0.5, n.y + 0.5, -0.5));
      }
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const minX = Math.min(...xs) - 72, maxX = Math.max(...xs) + 72;
      const minY = Math.min(...ys) - (title ? 58 : 34), maxY = Math.max(...ys) + 56;
      const W = Math.max(460, Math.round(maxX - minX));
      const H = Math.max(250, Math.round(maxY - minY));
      const proj = (gx, gy, gz = 0) => {
        const [rx, ry] = rawProj(gx, gy, gz);
        return [rx - minX, ry - minY];
      };

      const svg = el('svg', { class: 'vziso-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title || 'Isometric architecture diagram' });
      const defs = el('defs');
      for (const [tKey, tVal] of Object.entries(TONES)) {
        const mk = el('marker', { id: `${id}-arr-${tKey}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse' });
        mk.append(el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 z', fill: tVal.c }));
        defs.append(mk);
      }
      svg.append(defs);

      if (title) {
        svg.append(el('text', { x: 18, y: 26, 'font-family': 'var(--vz-sans)', 'font-size': 14.5, 'font-weight': 700, fill: 'var(--vz-ink)' }, title));
      }

      // 1. Isometric Group Platforms
      const gLayer = el('g');
      for (const grp of groups) {
        const t = toneOf(grp.tone);
        const cx = (grp.x1 + grp.x2) / 2, cy = (grp.y1 + grp.y2) / 2;
        const sx = Math.abs(grp.x2 - grp.x1) + 1.05, sy = Math.abs(grp.y2 - grp.y1) + 1.05;
        drawPrism(gLayer, proj, cx, cy, -0.18, sx, sy, 0.16, {
          top: t.bg,
          left: `color-mix(in srgb, ${t.c} 18%, var(--vz-bg))`,
          right: `color-mix(in srgb, ${t.c} 28%, var(--vz-bg))`,
          stroke: t.c,
          sw: 1.1,
        });
        const [lx, ly] = proj(grp.x1 - 0.56, grp.y2 + 0.56, -0.02);
        const grpTxt = grp.label.toUpperCase();
        const gw = Math.max(58, grpTxt.length * 6.8 + 16);
        gLayer.append(el('rect', {
          x: (lx - 4).toFixed(1), y: (ly + 10).toFixed(1), width: gw, height: 18, rx: 5,
          fill: 'var(--vz-bg)', stroke: t.c, 'stroke-width': 0.9, opacity: 0.95,
        }));
        gLayer.append(el('text', {
          x: (lx + gw / 2 - 4).toFixed(1), y: (ly + 22.5).toFixed(1), 'text-anchor': 'middle',
          'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 700,
          fill: t.c, 'letter-spacing': '0.04em',
        }, grpTxt));
      }
      svg.append(gLayer);

      // 2. Isometric Edges (drawn over platforms, under floating labels)
      const nodeMap = new Map(nodes.map(n => [n.id, n]));
      const eLayer = el('g');
      const edgeEls = [];
      for (const ed of edges) {
        const a = nodeMap.get(ed.from), b = nodeMap.get(ed.to);
        if (!a || !b) continue;
        const t = toneOf(ed.tone);
        const [x1, y1] = proj(a.x, a.y, 0.22);
        const [x2, y2] = proj(b.x, b.y, 0.22);
        // Orthogonal isometric knee when diagonal
        let d;
        let mx, my;
        if (Math.abs(a.x - b.x) > 0.1 && Math.abs(a.y - b.y) > 0.1) {
          const [kx, ky] = proj(b.x, a.y, 0.22);
          d = `M${x1.toFixed(1)} ${y1.toFixed(1)} L${kx.toFixed(1)} ${ky.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
          mx = kx; my = ky;
        } else {
          d = `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
          mx = (x1 + x2) / 2; my = (y1 + y2) / 2;
        }
        const eg = el('g', { class: 'vziso-edge', 'data-from': ed.from, 'data-to': ed.to });
        eg.append(el('path', {
          d, fill: 'none', stroke: t.c, 'stroke-width': 2.1, 'stroke-linejoin': 'round',
          'stroke-dasharray': ed.dashed ? '5 4' : undefined,
          'marker-end': `url(#${id}-arr-${TONES[ed.tone] ? ed.tone : 'accent'})`,
          'marker-start': ed.both ? `url(#${id}-arr-${TONES[ed.tone] ? ed.tone : 'accent'})` : undefined,
        }));
        if (!ed.dashed) {
          eg.append(el('path', { d, fill: 'none', stroke: 'var(--vz-bg)', 'stroke-width': 2.2, 'stroke-linecap': 'round', class: 'vziso-pulse', opacity: 0.85 }));
        }
        if (ed.label) {
          const lw = Math.max(36, ed.label.length * 6.5 + 14);
          eg.append(el('rect', { x: (mx - lw / 2).toFixed(1), y: (my - 11).toFixed(1), width: lw, height: 18, rx: 9, fill: 'var(--vz-bg)', stroke: t.c, 'stroke-width': 1.1 }));
          eg.append(el('text', { x: mx.toFixed(1), y: (my + 1.5).toFixed(1), 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 650, fill: t.c }, ed.label));
        }
        eLayer.append(eg);
        edgeEls.push(eg);
      }
      svg.append(eLayer);

      // 3. Depth-Sorted 2.5D Isometric Nodes (painter's algorithm: smaller x+y in back)
      const nLayer = el('g');
      const sorted = [...nodes].sort((a, b) => (a.x + a.y) - (b.x + b.y));
      const nodeEls = [];
      const BADGE = { client: 'UI', cdn: 'CDN', gateway: 'GW', service: 'SVC', db: 'DB', cache: 'KV', queue: 'MQ', bucket: 'S3', k8s: 'K8S', llm: 'AI', shield: 'WAF' };

      for (const n of sorted) {
        const t = toneOf(n.tone);
        const ng = el('g', { class: 'vziso-node', 'data-id': n.id });
        // Base plinth tile
        drawPrism(ng, proj, n.x, n.y, 0, 0.72, 0.72, 0.12, {
          top: 'var(--vz-bg)',
          left: 'var(--vz-surface)',
          right: 'var(--vz-line)',
          stroke: 'var(--vz-line-strong)',
          sw: 1.05,
        });

        const topFill = `color-mix(in srgb, ${t.c} 16%, var(--vz-bg))`;
        const leftFill = `color-mix(in srgb, ${t.c} 30%, var(--vz-bg))`;
        const rightFill = `color-mix(in srgb, ${t.c} 48%, var(--vz-bg))`;

        if (n.kind === 'db' || n.kind === 'cache') {
          drawCylinder(ng, proj, n.x, n.y, 0.14, 0.28, 0.68, { top: topFill, body: leftFill, stroke: t.c });
        } else if (n.kind === 'queue') {
          // 3 stacked message blocks
          for (let i = 0; i < 3; i++) {
            drawPrism(ng, proj, n.x - 0.16 + i * 0.16, n.y, 0.14, 0.14, 0.44, 0.42, { top: topFill, left: leftFill, right: rightFill, stroke: t.c, sw: 1.15 });
          }
        } else if (n.kind === 'k8s' || n.kind === 'llm') {
          // Stacked twin cluster tiers
          drawPrism(ng, proj, n.x, n.y, 0.14, 0.48, 0.48, 0.28, { top: topFill, left: leftFill, right: rightFill, stroke: t.c });
          drawPrism(ng, proj, n.x, n.y, 0.5, 0.36, 0.36, 0.28, { top: t.bg, left: leftFill, right: rightFill, stroke: t.c });
        } else {
          // Classic crisp isometric service / gateway / client cube
          const h = n.kind === 'gateway' || n.kind === 'shield' ? 0.76 : n.kind === 'client' ? 0.44 : 0.62;
          drawPrism(ng, proj, n.x, n.y, 0.14, 0.46, 0.46, h, { top: topFill, left: leftFill, right: rightFill, stroke: t.c, sw: 1.35 });
        }

        // Top glyph badge
        const topZ = n.kind === 'client' ? 0.62 : n.kind === 'queue' ? 0.68 : 0.86;
        const [tx, ty] = proj(n.x, n.y, topZ);
        const tagTxt = BADGE[n.kind] || n.kind.slice(0, 3).toUpperCase();
        ng.append(el('text', {
          x: tx.toFixed(1), y: (ty + 3).toFixed(1), 'text-anchor': 'middle',
          'font-family': 'var(--vz-mono)', 'font-size': 9.5, 'font-weight': 750, fill: t.c,
        }, tagTxt));

        // Node label below tile
        const [lx, ly] = proj(n.x, n.y, -0.04);
        const lblW = Math.max(54, n.label.length * 6.8 + 14);
        ng.append(el('rect', { x: (lx - lblW / 2).toFixed(1), y: (ly + 14).toFixed(1), width: lblW, height: 19, rx: 6, fill: 'var(--vz-bg)', stroke: 'var(--vz-line)', 'stroke-width': 1 }));
        ng.append(el('text', { x: lx.toFixed(1), y: (ly + 27).toFixed(1), 'text-anchor': 'middle', 'font-family': 'var(--vz-sans)', 'font-size': 11.2, 'font-weight': 650, fill: 'var(--vz-ink)' }, n.label));
        if (n.sub) {
          ng.append(el('text', { x: lx.toFixed(1), y: (ly + 45).toFixed(1), 'text-anchor': 'middle', 'font-family': 'var(--vz-sans)', 'font-size': 10, fill: 'var(--vz-muted)' }, n.sub));
        }

        nLayer.append(ng);
        nodeEls.push(ng);
      }
      svg.append(nLayer);

      const stage = document.createElement('div');
      stage.className = 'vziso-stage vz-viewable';
      stage.tabIndex = 0;
      stage.append(svg);

      // Hover focus highlighting connected nodes & edges
      for (const ng of nodeEls) {
        ng.addEventListener('mouseenter', () => {
          const nid = ng.dataset.id;
          const adj = new Set([nid]);
          edgeEls.forEach(eg => {
            const hit = eg.dataset.from === nid || eg.dataset.to === nid;
            eg.classList.toggle('is-hi', hit);
            if (hit) { adj.add(eg.dataset.from); adj.add(eg.dataset.to); }
          });
          nodeEls.forEach(x => x.classList.toggle('is-hi', adj.has(x.dataset.id)));
          stage.classList.add('has-hover');
        });
        ng.addEventListener('mouseleave', () => {
          stage.classList.remove('has-hover');
          nodeEls.forEach(x => x.classList.remove('is-hi'));
          edgeEls.forEach(x => x.classList.remove('is-hi'));
        });
      }

      const openView = () => VZ.openLightbox(stage, { node: svg, exportable: true, filename: 'iso-architecture.svg' });
      stage.addEventListener('click', e => { if (!e.target.closest('.vz-tools-bar')) openView(); });
      stage.addEventListener('keydown', e => { if (e.target === stage && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openView(); } });
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(stage, () => svg, { filename: 'iso-architecture.svg', lightbox: true });

      const parts = [stage];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vziso-cap', textContent: cap }));
      this.replaceChildren(...parts);
    }
  }

  VZ.parseIsoDSL = parseIsoDSL;
  VZ.define('vz-iso', VzIso);
})();
