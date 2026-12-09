/* vz-erd — zero-dependency relational database ER diagram with Crow's Foot connectors (1:1, 1:N, N:M).
   <vz-erd [title="…"] [exportable]>
     <script type="text/plain">
       table workspaces (info)
         id uuid PK
         slug varchar(32) UQ
         name text
       table deployments (accent)
         id uuid PK
         workspace_id uuid FK
         status text
       workspaces.id 1:N deployments.workspace_id : "owns"
     </script>
   </vz-erd>
   In Markdown: ```erd [exportable] fence.
   Auto-lays out tables in topological columns, draws Crow's Foot cardinality connectors,
   highlights connected foreign keys on hover, and exports standalone SVG / 2x PNG. */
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

  function parseErdDSL(raw) {
    const lines = String(raw || '').replace(/\r/g, '').split('\n');
    const tables = [];
    const byName = new Map();
    const rels = [];
    let cur = null;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

      const tm = trimmed.match(/^table\s+([A-Za-z0-9_.-]+)(?:\s*\((accent|info|ok|warn|bad|idea)\))?/i);
      if (tm) {
        const name = tm[1];
        const tone = (tm[2] || CYCLE[tables.length % CYCLE.length]).toLowerCase();
        cur = { name, tone, cols: [] };
        tables.push(cur);
        byName.set(name.toLowerCase(), cur);
        continue;
      }

      // Relation line: a.col 1:N b.col : "label"  or  a --< b : "label"
      const rm = trimmed.match(/^([A-Za-z0-9_-]+)(?:\.([A-Za-z0-9_]+))?\s+(1:N|N:1|1:1|N:M|M:N|1:\*|0:N|\|\|--o\{|\}o--\|\||\|\|--\|\||\}o--o\{|->|--)\s+([A-Za-z0-9_-]+)(?:\.([A-Za-z0-9_]+))?(?:\s*:\s*"?([^"]*)"?)?$/i);
      if (rm) {
        let card = rm[3].toUpperCase();
        if (card === '||--O{' || card === '1:*' || card === '0:N' || card === '->' || card === '--') card = '1:N';
        else if (card === '}O--||') card = 'N:1';
        else if (card === '||--||') card = '1:1';
        else if (card === '}O--O{' || card === 'M:N') card = 'N:M';
        rels.push({
          fromTable: rm[1],
          fromCol: rm[2] || '',
          card,
          toTable: rm[4],
          toCol: rm[5] || '',
          label: (rm[6] || '').trim(),
        });
        cur = null;
        continue;
      }

      if (cur && /^\s+/.test(rawLine)) {
        // Column line: name type [PK,FK,UQ,REQ] [comment]
        const parts = trimmed.split(/\s+/);
        const name = parts[0] || '';
        const type = parts[1] || '';
        const badges = [];
        let note = '';
        for (const p of parts.slice(2)) {
          const toks = p.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
          if (toks.every(k => ['PK', 'FK', 'UQ', 'IDX', 'REQ', 'OPT', 'GEN'].includes(k))) {
            badges.push(...toks);
          } else {
            note = note ? `${note} ${p}` : p;
          }
        }
        cur.cols.push({ name, type, badges, note });
      }
    }
    return { tables, rels };
  }

  function assignLayers(tables, rels) {
    const names = tables.map(t => t.name.toLowerCase());
    const idxMap = new Map(names.map((n, i) => [n, i]));
    const inDeg = new Array(tables.length).fill(0);
    const adj = Array.from({ length: tables.length }, () => []);
    for (const r of rels) {
      const a = idxMap.get(r.fromTable.toLowerCase());
      const b = idxMap.get(r.toTable.toLowerCase());
      if (a === undefined || b === undefined || a === b) continue;
      adj[a].push(b);
      inDeg[b]++;
    }
    const layer = new Array(tables.length).fill(0);
    const q = [];
    for (let i = 0; i < tables.length; i++) if (inDeg[i] === 0) q.push(i);
    const seen = new Set(q);
    while (q.length) {
      const u = q.shift();
      for (const v of adj[u]) {
        layer[v] = Math.max(layer[v], layer[u] + 1);
        if (!seen.has(v)) { seen.add(v); q.push(v); }
      }
    }
    // Cap at 3 columns per row if chain is long or disconnected
    const maxL = Math.max(0, ...layer);
    if (maxL === 0 && tables.length > 3) {
      tables.forEach((_, i) => { layer[i] = i % 3; });
    }
    const cols = new Map();
    tables.forEach((t, i) => {
      const l = layer[i];
      if (!cols.has(l)) cols.set(l, []);
      cols.get(l).push(t);
    });
    return [...cols.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
  }

  function drawCrowFoot(g, x, y, dir, many, stroke) {
    // dir = +1 points right into box, -1 points left into box
    const d = dir;
    if (many) {
      g.append(el('path', {
        d: `M ${x - d * 12} ${y} L ${x} ${y - 6} M ${x - d * 12} ${y} L ${x} ${y} M ${x - d * 12} ${y} L ${x} ${y + 6}`,
        fill: 'none', stroke, 'stroke-width': 1.5, 'stroke-linecap': 'round',
      }));
      g.append(el('circle', {
        cx: x - d * 15, cy: y, r: 3, fill: 'var(--vz-bg)', stroke, 'stroke-width': 1.4,
      }));
    } else {
      g.append(el('line', { x1: x - d * 6, y1: y - 5.5, x2: x - d * 6, y2: y + 5.5, stroke, 'stroke-width': 1.6 }));
      g.append(el('line', { x1: x - d * 11, y1: y - 5.5, x2: x - d * 11, y2: y + 5.5, stroke, 'stroke-width': 1.6 }));
    }
  }

  if (typeof window !== 'undefined' && window.VZ) {
    window.VZ.parseErdDSL = parseErdDSL;
  }

  if (typeof customElements !== 'undefined' && typeof window !== 'undefined' && window.VZ) {
    class VzErd extends HTMLElement {
      connectedCallback() {
        if (this._init) return;
        this._init = true;
        try {
          const { text } = VZ.payload(this);
          this._raw = text;
          this._data = parseErdDSL(text);
          this._render();
          this._onTheme = () => this._render();
          document.addEventListener('vz:theme', this._onTheme);
        } catch (err) {
          VZ.fail(this, 'vz-erd', err);
        }
      }
      disconnectedCallback() {
        if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
      }
      _render() {
        const { tables, rels } = this._data;
        if (!tables.length) { VZ.fail(this, 'vz-erd', new Error('no `table name` blocks found')); return; }

        const columns = assignLayers(tables, rels);
        const boxW = 216, headH = 32, rowH = 24, padX = 28, padY = 26, gapX = 92, gapY = 26;
        const pos = new Map();

        let curX = padX, maxH = 0;
        for (const col of columns) {
          let curY = padY;
          for (const t of col) {
            const h = headH + Math.max(1, t.cols.length) * rowH + 8;
            pos.set(t.name.toLowerCase(), { t, x: curX, y: curY, w: boxW, h });
            curY += h + gapY;
          }
          maxH = Math.max(maxH, curY - gapY);
          curX += boxW + gapX;
        }
        const W = Math.max(420, curX - gapX + padX);
        const H = Math.max(180, maxH + padY);

        const svg = el('svg', {
          class: 'vzerd-svg',
          viewBox: `0 0 ${W} ${H}`,
          width: W,
          height: H,
          role: 'img',
          'aria-label': this.getAttribute('title') || 'Entity Relationship Diagram',
        });

        const edgeLayer = el('g', { class: 'vzerd-edges' });
        const tableLayer = el('g', { class: 'vzerd-tables' });
        svg.append(edgeLayer, tableLayer);

        const colY = (box, colName) => {
          if (!colName) return box.y + headH + 14;
          const idx = box.t.cols.findIndex(c => c.name.toLowerCase() === colName.toLowerCase());
          return box.y + headH + (idx >= 0 ? idx : 0) * rowH + rowH / 2 + 2;
        };

        // Draw relations
        rels.forEach((r, ri) => {
          const a = pos.get(r.fromTable.toLowerCase());
          const b = pos.get(r.toTable.toLowerCase());
          if (!a || !b) return;
          const rg = el('g', {
            class: 'vzerd-rel',
            'data-from': r.fromTable.toLowerCase(),
            'data-to': r.toTable.toLowerCase(),
          });
          const sameCol = Math.abs(a.x - b.x) < 10;
          const aLeft = a.x < b.x;
          const y1 = colY(a, r.fromCol);
          const y2 = colY(b, r.toCol);
          const stroke = 'var(--vz-line-strong)';
          let d, lx, ly;

          if (sameCol) {
            const x1 = a.x + a.w, x2 = b.x + b.w;
            const bend = x1 + 36 + (ri % 3) * 14;
            d = `M ${x1} ${y1} L ${bend} ${y1} L ${bend} ${y2} L ${x2} ${y2}`;
            drawCrowFoot(rg, x1, y1, -1, r.card.startsWith('N'), stroke);
            drawCrowFoot(rg, x2, y2, -1, r.card.endsWith('N') || r.card.endsWith('M'), stroke);
            lx = bend + 6; ly = (y1 + y2) / 2;
          } else {
            const x1 = aLeft ? a.x + a.w : a.x;
            const x2 = aLeft ? b.x : b.x + b.w;
            const dir1 = aLeft ? -1 : 1;
            const dir2 = aLeft ? 1 : -1;
            const mx = (x1 + x2) / 2 + ((ri % 3) - 1) * 10;
            d = `M ${x1 - dir1 * 12} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - dir2 * 12} ${y2}`;
            drawCrowFoot(rg, x1, y1, dir1, r.card.startsWith('N'), stroke);
            drawCrowFoot(rg, x2, y2, dir2, r.card.endsWith('N') || r.card.endsWith('M'), stroke);
            lx = mx; ly = (y1 + y2) / 2 - 7;
          }

          rg.append(el('path', {
            class: 'vzerd-path',
            d, fill: 'none', stroke, 'stroke-width': 1.6, 'stroke-linecap': 'round',
          }));

          const tagText = r.label ? `${r.card} · ${r.label}` : r.card;
          const tw = Math.max(34, tagText.length * 6.3 + 12);
          rg.append(el('rect', {
            x: lx - tw / 2, y: ly - 9, width: tw, height: 17, rx: 8.5,
            fill: 'var(--vz-bg)', stroke: 'var(--vz-line)', 'stroke-width': 1,
          }));
          rg.append(el('text', {
            x: lx, y: ly + 3, 'text-anchor': 'middle',
            'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 600, fill: 'var(--vz-muted)',
          }, tagText));
          edgeLayer.append(rg);
        });

        // Draw table cards
        for (const [key, box] of pos.entries()) {
          const { t, x, y, w, h } = box;
          const tone = TONES[t.tone] || TONES.accent;
          const tg = el('g', { class: 'vzerd-table', 'data-table': key });

          // Outer card
          tg.append(el('rect', {
            x, y, width: w, height: h, rx: 9,
            fill: 'var(--vz-surface-2, var(--vz-bg))',
            stroke: 'var(--vz-line-strong)', 'stroke-width': 1.2,
          }));
          // Colored top header band
          tg.append(el('path', {
            d: `M ${x + 9} ${y} H ${x + w - 9} Q ${x + w} ${y} ${x + w} ${y + 9} V ${y + headH} H ${x} V ${y + 9} Q ${x} ${y} ${x + 9} ${y} Z`,
            fill: tone.fill,
          }));
          tg.append(el('line', {
            x1: x, y1: y + headH, x2: x + w, y2: y + headH,
            stroke: tone.stroke, 'stroke-width': 1.4, 'stroke-opacity': 0.7,
          }));
          tg.append(el('circle', { cx: x + 13, cy: y + headH / 2, r: 3.5, fill: tone.stroke }));
          tg.append(el('text', {
            x: x + 23, y: y + headH / 2 + 4.2,
            'font-family': 'var(--vz-mono)', 'font-size': 12.2, 'font-weight': 700, fill: tone.text,
          }, t.name));

          t.cols.forEach((c, ci) => {
            const ry = y + headH + ci * rowH + 4;
            if (ci > 0) {
              tg.append(el('line', {
                x1: x + 8, y1: ry, x2: x + w - 8, y2: ry,
                stroke: 'var(--vz-line)', 'stroke-width': 0.7, opacity: 0.7,
              }));
            }
            const cy = ry + rowH / 2 + 2;
            const isPK = c.badges.includes('PK');
            const isFK = c.badges.includes('FK');
            tg.append(el('text', {
              x: x + 11, y: cy,
              'font-family': 'var(--vz-mono)', 'font-size': 11.2,
              'font-weight': isPK ? 700 : 500,
              fill: isPK ? 'var(--vz-ink)' : 'var(--vz-ink2)',
            }, c.name.length > 16 ? c.name.slice(0, 15) + '…' : c.name));

            let rightX = x + w - 10;
            for (const b of [...c.badges].reverse().slice(0, 2)) {
              const bw = b.length * 6.2 + 8;
              const bFill = b === 'PK' ? 'var(--vz-warn-bg)' : b === 'FK' ? 'var(--vz-info-bg)' : 'var(--vz-surface)';
              const bInk = b === 'PK' ? 'var(--vz-warn)' : b === 'FK' ? 'var(--vz-accent)' : 'var(--vz-muted)';
              tg.append(el('rect', {
                x: rightX - bw, y: cy - 10, width: bw, height: 14, rx: 4,
                fill: bFill, stroke: bInk, 'stroke-width': 0.7, 'stroke-opacity': 0.45,
              }));
              tg.append(el('text', {
                x: rightX - bw / 2, y: cy - 0.3, 'text-anchor': 'middle',
                'font-family': 'var(--vz-mono)', 'font-size': 8.5, 'font-weight': 700, fill: bInk,
              }, b));
              rightX -= bw + 4;
            }
            if (c.type) {
              tg.append(el('text', {
                x: rightX, y: cy, 'text-anchor': 'end',
                'font-family': 'var(--vz-mono)', 'font-size': 10.2,
                fill: isFK ? 'var(--vz-accent)' : 'var(--vz-muted)',
              }, c.type.length > 11 ? c.type.slice(0, 10) + '…' : c.type));
            }
          });

          tg.addEventListener('mouseenter', () => {
            svg.querySelectorAll('.vzerd-rel').forEach(rEl => {
              const hit = rEl.dataset.from === key || rEl.dataset.to === key;
              rEl.classList.toggle('is-hl', hit);
              rEl.classList.toggle('is-dim', !hit);
            });
          });
          tg.addEventListener('mouseleave', () => {
            svg.querySelectorAll('.vzerd-rel').forEach(rEl => rEl.classList.remove('is-hl', 'is-dim'));
          });
          tableLayer.append(tg);
        }

        const frame = document.createElement('div');
        frame.className = 'vzerd-frame';
        frame.append(svg);
        this.replaceChildren(frame);
        const cap = this.getAttribute('caption');
        if (cap) {
          const c = document.createElement('div');
          c.className = 'vzerd-cap';
          c.textContent = cap;
          this.append(c);
        }
        if (this.getAttribute('exportable') !== 'false') {
          VZ.attachExportBar(frame, svg, { filename: `${VZ.slug(this.getAttribute('title') || 'erd')}.svg` });
        }
      }
    }
    VZ.define('vz-erd', VzErd);
  }
})();
