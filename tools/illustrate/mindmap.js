/* vz-mindmap — zero-dependency interactive vector mindmap from plain indented Markdown bullets.
   <vz-mindmap [layout="both|right"] [title="…"] [exportable]>
     <script type="text/plain">
       VizBox Core
         - Headless Runtime (accent)
           - @layer vz.*
           - Zero CSS lock-in
         - On-Demand Tools (ok)
           - 3D & Illustrations
           - Flows & Schemas
     </script>
   </vz-mindmap>
   In Markdown: ```mindmap [right|both] [exportable] fence.
   Supports semantic branch tones (accent|ok|warn|bad|info|idea), click-to-collapse subtrees,
   live 6-theme adaptation, lightbox zoom, and standalone SVG / 2x PNG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  const TONES = {
    accent: { stroke: 'var(--vz-accent)', fill: 'var(--vz-accent-soft)', text: 'var(--vz-accent)' },
    info:   { stroke: 'var(--vz-accent2)', fill: 'var(--vz-info-bg)', text: 'var(--vz-accent2)' },
    ok:     { stroke: 'var(--vz-ok)', fill: 'var(--vz-ok-bg)', text: 'var(--vz-ok)' },
    warn:   { stroke: 'var(--vz-warn)', fill: 'var(--vz-warn-bg)', text: 'var(--vz-warn)' },
    bad:    { stroke: 'var(--vz-bad)', fill: 'var(--vz-bad-bg)', text: 'var(--vz-bad)' },
    idea:   { stroke: 'var(--vz-idea)', fill: 'var(--vz-idea-bg)', text: 'var(--vz-idea)' },
  };
  const CYCLE = ['accent', 'info', 'ok', 'idea', 'warn', 'bad'];

  function parseMindmapDSL(raw, rootFallback = 'Mindmap') {
    const lines = String(raw || '').replace(/\r/g, '').split('\n').filter(l => l.trim() && !/^\s*#(?![#\s]*\S)/.test(l));
    const items = [];
    for (const line of lines) {
      if (/^\s*\/\//.test(line)) continue;
      const m = line.match(/^(\s*)(?:[-*+]\s+|#+\s+)?(.+?)\s*$/);
      if (!m) continue;
      const indent = m[1].replace(/\t/g, '  ').length;
      let label = m[2].trim();
      let tone = '';
      let collapsed = false;
      const tm = label.match(/\s*\((accent|info|ok|warn|bad|idea)\)\s*$/i);
      if (tm) { tone = tm[1].toLowerCase(); label = label.slice(0, tm.index).trim(); }
      if (label.startsWith('!')) { collapsed = true; label = label.slice(1).trim(); }
      items.push({ indent, label, tone, collapsed, children: [] });
    }
    if (!items.length) return { id: 'n0', label: rootFallback, tone: 'accent', collapsed: false, children: [], depth: 0 };

    let root;
    const minIndent = Math.min(...items.map(i => i.indent));
    const topItems = items.filter(i => i.indent === minIndent);
    let startIdx = 0;
    if (topItems.length === 1 && !/^\s*[-*+]\s+/.test(lines[0])) {
      root = { id: 'n0', label: items[0].label, tone: items[0].tone || 'accent', collapsed: false, children: [], depth: 0 };
      startIdx = 1;
    } else {
      root = { id: 'n0', label: rootFallback, tone: 'accent', collapsed: false, children: [], depth: 0 };
    }

    const stack = [{ indent: -1, node: root }];
    let seq = 1;
    for (let i = startIdx; i < items.length; i++) {
      const it = items[i];
      const node = { id: `n${seq++}`, label: it.label, tone: it.tone, collapsed: it.collapsed, children: [], depth: 1 };
      while (stack.length > 1 && stack[stack.length - 1].indent >= it.indent) stack.pop();
      const parent = stack[stack.length - 1].node;
      node.depth = parent.depth + 1;
      parent.children.push(node);
      stack.push({ indent: it.indent, node });
    }

    // Assign inherited branch tones from depth-1 nodes
    root.children.forEach((branch, idx) => {
      const bt = branch.tone || CYCLE[idx % CYCLE.length];
      const paint = (n) => {
        if (!n.tone) n.tone = bt;
        n.children.forEach(paint);
      };
      paint(branch);
    });
    return root;
  }

  function countDescendants(node) {
    let c = 0;
    for (const ch of node.children) c += 1 + countDescendants(ch);
    return c;
  }

  function measureTextW(text, fontSize, bold) {
    let w = 0;
    for (const ch of String(text || '')) {
      if (/[ilI1.,:;|!']/.test(ch)) w += 0.42;
      else if (/[mwMW@]/.test(ch)) w += 0.88;
      else if (ch === ' ') w += 0.34;
      else w += 0.61;
    }
    return Math.ceil(w * fontSize * (bold ? 1.05 : 1));
  }

  function nodeDims(node) {
    const isRoot = node.depth === 0;
    const isBranch = node.depth === 1;
    const fs = isRoot ? 14.5 : isBranch ? 12.8 : 12;
    const padX = isRoot ? 20 : isBranch ? 14 : 11;
    const extraBadge = node.children.length ? 16 : 0;
    const w = Math.max(isRoot ? 116 : 74, Math.min(248, measureTextW(node.label, fs, isRoot || isBranch) + padX * 2 + extraBadge));
    const h = isRoot ? 40 : isBranch ? 32 : 27;
    return { w, h, fs };
  }

  function layoutSubtree(node, dir, gapX, gapY) {
    const dims = nodeDims(node);
    node._w = dims.w;
    node._h = dims.h;
    node._fs = dims.fs;
    node._dir = dir;
    const kids = node.collapsed ? [] : node.children;
    if (!kids.length) {
      node._subH = dims.h;
      return dims.h;
    }
    let total = 0;
    kids.forEach((k, i) => {
      total += layoutSubtree(k, dir, gapX, gapY) + (i ? gapY : 0);
    });
    node._subH = Math.max(dims.h, total);
    return node._subH;
  }

  function placeSubtree(node, x, centerY, dir, gapX, gapY) {
    node._x = x;
    node._y = centerY - node._h / 2;
    const kids = node.collapsed ? [] : node.children;
    if (!kids.length) return;
    const total = kids.reduce((s, k, i) => s + k._subH + (i ? gapY : 0), 0);
    let cy = centerY - total / 2;
    for (const k of kids) {
      const kCenter = cy + k._subH / 2;
      const kx = dir > 0 ? x + node._w + gapX : x - gapX - k._w;
      placeSubtree(k, kx, kCenter, dir, gapX, gapY);
      cy += k._subH + gapY;
    }
  }

  function collect(node, out = []) {
    out.push(node);
    if (!node.collapsed) node.children.forEach(c => collect(c, out));
    return out;
  }

  if (typeof window !== 'undefined' && window.VZ) {
    window.VZ.parseMindmapDSL = parseMindmapDSL;
  }

  if (typeof customElements !== 'undefined' && typeof window !== 'undefined' && window.VZ) {
    class VzMindmap extends HTMLElement {
      connectedCallback() {
        if (this._init) return;
        this._init = true;
        try {
          const { text } = VZ.payload(this);
          this._raw = text;
          this._tree = parseMindmapDSL(text, this.getAttribute('title') || 'Mindmap');
          this._layout = (this.getAttribute('layout') || 'both').toLowerCase();
          this._render();
          this._onTheme = () => this._render();
          document.addEventListener('vz:theme', this._onTheme);
        } catch (err) {
          VZ.fail(this, 'vz-mindmap', err);
        }
      }
      disconnectedCallback() {
        if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
      }
      _render() {
        const root = this._tree;
        const gapX = 44, gapY = 12;
        const rDims = nodeDims(root);
        root._w = rDims.w; root._h = rDims.h; root._fs = rDims.fs;

        const rightKids = [], leftKids = [];
        if (this._layout === 'right' || root.children.length <= 2) {
          rightKids.push(...root.children);
        } else {
          const half = Math.ceil(root.children.length / 2);
          rightKids.push(...root.children.slice(0, half));
          leftKids.push(...root.children.slice(half));
        }

        const rightH = rightKids.reduce((s, k, i) => s + layoutSubtree(k, 1, gapX, gapY) + (i ? gapY + 6 : 0), 0);
        const leftH = leftKids.reduce((s, k, i) => s + layoutSubtree(k, -1, gapX, gapY) + (i ? gapY + 6 : 0), 0);

        root._x = 0;
        root._y = -root._h / 2;

        let ry = -rightH / 2;
        for (const k of rightKids) {
          placeSubtree(k, root._w + gapX + 8, ry + k._subH / 2, 1, gapX, gapY);
          ry += k._subH + gapY + 6;
        }
        let ly = -leftH / 2;
        for (const k of leftKids) {
          placeSubtree(k, -(gapX + 8) - k._w, ly + k._subH / 2, -1, gapX, gapY);
          ly += k._subH + gapY + 6;
        }

        const all = collect(root);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const n of all) {
          minX = Math.min(minX, n._x);
          maxX = Math.max(maxX, n._x + n._w);
          minY = Math.min(minY, n._y);
          maxY = Math.max(maxY, n._y + n._h);
        }
        const pad = 28;
        const W = Math.max(360, Math.ceil(maxX - minX + pad * 2));
        const H = Math.max(160, Math.ceil(maxY - minY + pad * 2));
        const ox = pad - minX, oy = pad - minY;
        const font = 'var(--vz-sans)';

        const svg = el('svg', {
          class: 'vzmm-svg',
          viewBox: `0 0 ${W} ${H}`,
          width: W,
          height: H,
          role: 'img',
          'aria-label': `Mindmap: ${root.label}`,
        });

        const edgeG = el('g', { class: 'vzmm-edges' });
        const nodeG = el('g', { class: 'vzmm-nodes' });
        svg.append(edgeG, nodeG);

        const drawEdges = (parent) => {
          if (parent.collapsed) return;
          for (const ch of parent.children) {
            const dir = ch._dir || 1;
            const px = (dir > 0 ? parent._x + parent._w : parent._x) + ox;
            const py = parent._y + parent._h / 2 + oy;
            const cx = (dir > 0 ? ch._x : ch._x + ch._w) + ox;
            const cy = ch._y + ch._h / 2 + oy;
            const mx = (px + cx) / 2;
            const t = TONES[ch.tone] || TONES.accent;
            edgeG.append(el('path', {
              d: `M ${px} ${py} C ${mx} ${py}, ${mx} ${cy}, ${cx} ${cy}`,
              fill: 'none',
              stroke: t.stroke,
              'stroke-width': ch.depth === 1 ? 2.2 : 1.5,
              'stroke-opacity': ch.depth === 1 ? 0.85 : 0.6,
              'stroke-linecap': 'round',
            }));
            drawEdges(ch);
          }
        };
        drawEdges(root);

        for (const n of all) {
          const x = n._x + ox, y = n._y + oy;
          const t = TONES[n.tone] || TONES.accent;
          const isRoot = n.depth === 0;
          const isBranch = n.depth === 1;
          const hasKids = n.children.length > 0;
          const g = el('g', {
            class: `vzmm-node${hasKids ? ' is-parent' : ''}${n.collapsed ? ' is-collapsed' : ''}`,
            'data-id': n.id,
            tabindex: hasKids ? '0' : null,
            role: hasKids ? 'button' : null,
            'aria-expanded': hasKids ? String(!n.collapsed) : null,
          });

          g.append(el('rect', {
            x, y, width: n._w, height: n._h,
            rx: isRoot ? 12 : isBranch ? 9 : 7,
            fill: isRoot ? 'var(--vz-accent)' : isBranch ? t.fill : 'var(--vz-surface-2, var(--vz-bg))',
            stroke: isRoot ? 'var(--vz-accent)' : t.stroke,
            'stroke-width': isRoot ? 1.5 : isBranch ? 1.4 : 1,
            'stroke-opacity': isBranch || isRoot ? 1 : 0.55,
          }));

          const labelX = hasKids && !isRoot ? (n._dir < 0 ? x + n._w - 11 : x + 11) : x + n._w / 2;
          const anchor = hasKids && !isRoot ? (n._dir < 0 ? 'end' : 'start') : 'middle';
          const shortLbl = n.label.length > 32 ? n.label.slice(0, 31) + '…' : n.label;
          g.append(el('text', {
            x: labelX,
            y: y + n._h / 2 + n._fs * 0.35,
            'text-anchor': anchor,
            'font-family': font,
            'font-size': n._fs,
            'font-weight': isRoot ? 700 : isBranch ? 620 : 500,
            fill: isRoot ? 'var(--vz-on-accent, #ffffff)' : isBranch ? t.text : 'var(--vz-ink)',
          }, shortLbl));

          if (hasKids && !isRoot) {
            const bx = n._dir < 0 ? x + 11 : x + n._w - 11;
            const by = y + n._h / 2;
            const cnt = n.collapsed ? `+${countDescendants(n)}` : '−';
            g.append(el('circle', {
              cx: bx, cy: by, r: n.collapsed ? 9.5 : 7,
              fill: n.collapsed ? t.stroke : 'var(--vz-bg)',
              stroke: t.stroke,
              'stroke-width': 1.2,
            }));
            g.append(el('text', {
              x: bx, y: by + 3.4,
              'text-anchor': 'middle',
              'font-family': 'var(--vz-mono)',
              'font-size': n.collapsed ? 8.8 : 10,
              'font-weight': 700,
              fill: n.collapsed ? 'var(--vz-bg)' : t.text,
            }, cnt));
          }

          if (hasKids && !isRoot) {
            const toggle = () => { n.collapsed = !n.collapsed; this._render(); };
            g.addEventListener('click', toggle);
            g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
          }
          nodeG.append(g);
        }

        const wrap = document.createElement('div');
        wrap.className = 'vzmm-frame';
        wrap.append(svg);
        const cap = this.getAttribute('caption');
        this.replaceChildren(wrap);
        if (cap) {
          const c = document.createElement('div');
          c.className = 'vzmm-cap';
          c.textContent = cap;
          this.append(c);
        }
        if (this.getAttribute('exportable') !== 'false') {
          VZ.attachExportBar(wrap, svg, { filename: `${VZ.slug(root.label) || 'mindmap'}.svg` });
        }
      }
    }
    VZ.define('vz-mindmap', VzMindmap);
  }
})();
