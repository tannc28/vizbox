/* vz-roadmap — interactive learning / architecture roadmap & skill tree (roadmap.sh style).
   <vz-roadmap title="Backend Engineer Path" [storage="backend-path"] [exportable]>
     <script type="text/plain">
       - Foundations (accent)
         - HTTP & DNS [done] | Request lifecycle, TLS
         - Linux & Networking [done] | Sockets, TCP/IP
       - Data & Storage (ok)
         - Postgres Indexing [learning] | B-Tree, partial indexes
         - Redis Caching | TTL, eviction, stampede
       - Distributed Systems (info)
         - Transactional Outbox | Reliable async events
         - Observability | Traces, p95 metrics, SLOs
     </script>
   </vz-roadmap>
   In Markdown: ```roadmap [title="…"]. Click any node to cycle todo -> learning -> done (persisted in localStorage). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const TONES = {
    accent: ['var(--vz-accent)', 'var(--vz-accent-soft)'],
    info:   ['var(--vz-accent2)', 'var(--vz-info-bg)'],
    ok:     ['var(--vz-ok)', 'var(--vz-ok-bg)'],
    warn:   ['var(--vz-warn)', 'var(--vz-warn-bg)'],
    idea:   ['var(--vz-idea)', 'var(--vz-idea-bg)'],
    bad:    ['var(--vz-bad)', 'var(--vz-bad-bg)'],
  };

  function parseRoadmapDSL(raw) {
    const milestones = [];
    let cur = null;
    for (const lineRaw of VZ.dedent(String(raw || '')).split('\n')) {
      if (!lineRaw.trim() || lineRaw.trim().startsWith('#')) continue;
      const indent = lineRaw.match(/^\s*/)[0].length;
      const line = lineRaw.trim().replace(/^[-*]\s*/, '');
      const statusM = line.match(/\[(done|learning|todo|skip)\]/i);
      const status = statusM ? statusM[1].toLowerCase() : 'todo';
      const toneM = line.match(/\((accent|info|ok|warn|idea|bad)\)/i);
      const tone = toneM ? toneM[1].toLowerCase() : '';
      const clean = line.replace(/\[(done|learning|todo|skip)\]/gi, '').replace(/\((accent|info|ok|warn|idea|bad)\)/gi, '').trim();
      const [label, ...rest] = clean.split('|').map(s => s.trim());
      const desc = rest.join(' · ');

      if (indent === 0 || !cur) {
        cur = { id: VZ.slug(label) || `m${milestones.length}`, label, desc, tone: tone || 'accent', status, items: [] };
        milestones.push(cur);
      } else {
        cur.items.push({ id: `${cur.id}-${VZ.slug(label) || cur.items.length}`, label, desc, status, tone: tone || cur.tone });
      }
    }
    return milestones;
  }

  const CYCLE = ['todo', 'learning', 'done'];

  class VzRoadmap extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._raw = VZ.payload(this).text;
      this._milestones = parseRoadmapDSL(this._raw);
      if (!this._milestones.length) return VZ.fail(this, 'vz-roadmap: add indented milestone bullets');

      this._storeKey = this.getAttribute('storage') ? `vz:roadmap:${this.getAttribute('storage')}` : null;
      this._state = new Map();
      // Seed defaults from DSL
      for (const m of this._milestones) {
        this._state.set(m.id, m.status);
        for (const it of m.items) this._state.set(it.id, it.status);
      }
      if (this._storeKey) {
        try {
          const saved = JSON.parse(localStorage.getItem(this._storeKey) || '{}');
          for (const [k, v] of Object.entries(saved)) if (CYCLE.includes(v)) this._state.set(k, v);
        } catch {}
      }
      this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    _save() {
      if (!this._storeKey) return;
      try { localStorage.setItem(this._storeKey, JSON.stringify(Object.fromEntries(this._state))); } catch {}
    }

    _render() {
      const title = this.getAttribute('title') || 'Roadmap';
      const ms = this._milestones;
      const W = 760, spineX = W / 2;
      const spineW = 190, spineH = 42, leafW = 216, leafH = 42, leafGap = 10;

      // Compute Y layout per milestone
      let y = 30;
      const blocks = ms.map((m, idx) => {
        const left = [], right = [];
        m.items.forEach((it, i) => (i % 2 === 0 ? left : right).push(it));
        const rows = Math.max(1, left.length, right.length);
        const blockH = Math.max(spineH, rows * (leafH + leafGap) - leafGap);
        const midY = y + blockH / 2;
        const b = { m, idx, y, blockH, midY, left, right };
        y += blockH + 34;
        return b;
      });
      const H = Math.max(200, y + 6);

      const svg = el('svg', { class: 'vzrm-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title });
      const edgesG = el('g', { class: 'vzrm-edges' });
      const nodesG = el('g', { class: 'vzrm-nodes' });
      svg.append(edgesG, nodesG);

      // Central spine connector segments (strictly between milestone cards — never bleeds through translucent fills)
      for (let i = 0; i < blocks.length - 1; i++) {
        edgesG.append(el('line', {
          x1: spineX, y1: blocks[i].midY + spineH / 2,
          x2: spineX, y2: blocks[i + 1].midY - spineH / 2,
          stroke: 'var(--vz-accent)', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.85,
        }));
      }

      const drawPill = (id, x, py, w, h, label, desc, toneKey, isSpine) => {
        const st = this._state.get(id) || 'todo';
        const [fg, bg] = TONES[toneKey] || TONES.accent;
        const fill = st === 'done' ? 'var(--vz-ok-bg)' : st === 'learning' ? 'var(--vz-warn-bg)' : (isSpine ? bg : 'var(--vz-surface)');
        const stroke = st === 'done' ? 'var(--vz-ok)' : st === 'learning' ? 'var(--vz-warn)' : (isSpine ? fg : 'var(--vz-line-strong)');
        const g = el('g', { class: 'vzrm-node', 'data-id': id, tabindex: '0', role: 'button', 'aria-label': `${label}: ${st}` });
        g.append(el('rect', { x, y: py, width: w, height: h, rx: isSpine ? 10 : 8, fill, stroke, 'stroke-width': isSpine ? 2 : 1.4 }));

        // Status indicator circle
        const cx = x + 15, cy = py + h / 2;
        g.append(el('circle', {
          cx, cy, r: 6.5,
          fill: st === 'done' ? 'var(--vz-ok)' : st === 'learning' ? 'var(--vz-warn)' : 'var(--vz-bg)',
          stroke: st === 'done' ? 'var(--vz-ok)' : st === 'learning' ? 'var(--vz-warn)' : 'var(--vz-muted)',
          'stroke-width': 1.4,
        }));
        if (st === 'done') {
          g.append(el('path', { d: `M${cx - 3} ${cy} L${cx - 0.8} ${cy + 2.4} L${cx + 3.2} ${cy - 2.4}`, fill: 'none', stroke: 'var(--vz-bg)', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        } else if (st === 'learning') {
          g.append(el('circle', { cx, cy, r: 2.3, fill: 'var(--vz-bg)' }));
        }

        const trunc = (s, max) => (s.length > max ? s.slice(0, max - 1) + '…' : s);
        g.append(el('text', {
          x: x + 28, y: py + (desc ? 17 : h / 2 + 4.5),
          'font-family': 'var(--vz-sans)', 'font-size': isSpine ? 12.8 : 12, 'font-weight': isSpine ? 700 : 620,
          fill: 'var(--vz-ink)',
        }, trunc(label, isSpine ? 22 : 25)));
        if (desc) {
          g.append(el('text', {
            x: x + 28, y: py + 32,
            'font-family': 'var(--vz-sans)', 'font-size': 10.2, fill: 'var(--vz-muted)',
          }, trunc(desc, isSpine ? 26 : 31)));
        }
        g.addEventListener('click', e => {
          e.stopPropagation();
          const next = CYCLE[(CYCLE.indexOf(st) + 1) % CYCLE.length];
          this._state.set(id, next);
          this._save();
          this._render();
        });
        g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.dispatchEvent(new Event('click')); }
        });
        nodesG.append(g);
      };

      for (const b of blocks) {
        const [fg] = TONES[b.m.tone] || TONES.accent;
        // Left branches
        const leftTop = b.midY - (b.left.length * (leafH + leafGap) - leafGap) / 2;
        b.left.forEach((it, i) => {
          const ly = leftTop + i * (leafH + leafGap);
          const lx = 26;
          const x1 = spineX - spineW / 2, y1 = b.midY, x2 = lx + leafW, y2 = ly + leafH / 2;
          const mx = (x1 + x2) / 2;
          edgesG.append(el('path', { d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`, fill: 'none', stroke: fg, 'stroke-width': 1.6, 'stroke-dasharray': '4 3', opacity: 0.72 }));
          drawPill(it.id, lx, ly, leafW, leafH, it.label, it.desc, it.tone, false);
        });
        // Right branches
        const rightTop = b.midY - (b.right.length * (leafH + leafGap) - leafGap) / 2;
        b.right.forEach((it, i) => {
          const ry = rightTop + i * (leafH + leafGap);
          const rx = W - 26 - leafW;
          const x1 = spineX + spineW / 2, y1 = b.midY, x2 = rx, y2 = ry + leafH / 2;
          const mx = (x1 + x2) / 2;
          edgesG.append(el('path', { d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`, fill: 'none', stroke: fg, 'stroke-width': 1.6, 'stroke-dasharray': '4 3', opacity: 0.72 }));
          drawPill(it.id, rx, ry, leafW, leafH, it.label, it.desc, it.tone, false);
        });
        // Spine milestone node
        drawPill(b.m.id, spineX - spineW / 2, b.midY - spineH / 2, spineW, spineH, b.m.label, b.m.desc, b.m.tone, true);
      }

      // Compute progress
      const allIds = [...this._state.keys()];
      const doneCnt = allIds.filter(k => this._state.get(k) === 'done').length;
      const pct = allIds.length ? Math.round((doneCnt / allIds.length) * 100) : 0;

      const frame = document.createElement('div');
      frame.className = 'vzrm-frame';

      const bar = document.createElement('div');
      bar.className = 'vzrm-bar';
      bar.innerHTML = `<span class="vzrm-title">${VZ.esc(title)}</span><span class="vzrm-sp"></span>`
        + `<span class="vzrm-prog"><span class="vzrm-track"><i style="width:${pct}%"></i></span>${doneCnt}/${allIds.length} (${pct}%)</span>`;

      const stage = document.createElement('div');
      stage.className = 'vzrm-stage';
      stage.append(svg);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(stage, () => svg, { filename: 'roadmap.svg', lightbox: true });

      const hint = document.createElement('div');
      hint.className = 'vzrm-hint';
      hint.innerHTML = `<span>Click any node to cycle progress:</span>`
        + `<span><i class="vzrm-dot" style="background:var(--vz-line-strong)"></i>Todo</span>`
        + `<span><i class="vzrm-dot" style="background:var(--vz-warn)"></i>Learning</span>`
        + `<span><i class="vzrm-dot" style="background:var(--vz-ok)"></i>Done</span>`;

      frame.append(bar, stage, hint);
      this.replaceChildren(frame);
    }
  }

  VZ.parseRoadmapDSL = parseRoadmapDSL;
  VZ.define('vz-roadmap', VzRoadmap);
})();
