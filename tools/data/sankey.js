/* vz-sankey — zero-dependency pure-SVG proportional Sankey flow diagram (funnels, budgets, LLM tokens, traffic).
   <vz-sankey [title="Monthly Traffic & Conversion"] [unit="k"] [exportable]>
     <script type="text/plain">
       Organic  -> Signups : 42 (accent)
       Referral -> Signups : 18 (info)
       Signups  -> Active  : 38 (ok)
       Signups  -> Churned : 22 (muted)
       Active   -> Paid    : 14 (ok)
       Active   -> Free    : 24 (info)
     </script>
   </vz-sankey>
   In Markdown: ```sankey [title="…"] [unit="…"]. Auto-lays out columns, draws proportional Bezier ribbons, hover tooltips & SVG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const TONES = {
    accent: 'var(--vz-accent)',
    info:   'var(--vz-accent2)',
    ok:     'var(--vz-ok)',
    warn:   'var(--vz-warn)',
    bad:    'var(--vz-bad)',
    idea:   'var(--vz-idea)',
    muted:  'var(--vz-muted)',
  };
  const PAL = ['accent', 'info', 'ok', 'warn', 'idea', 'bad'];

  function parseSankeyDSL(raw) {
    const flows = [];
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      const m = line.match(/^(.+?)\s*->\s*(.+?)\s*:\s*(\d+(?:\.\d+)?)(?:\s*\(([^)]*)\))?$/);
      if (!m) continue;
      const val = parseFloat(m[3]);
      if (!val || val <= 0) continue;
      const tone = (m[4] || '').trim().toLowerCase();
      flows.push({ from: m[1].trim(), to: m[2].trim(), value: val, tone: TONES[tone] ? tone : '' });
    }
    return flows;
  }

  class VzSankey extends HTMLElement {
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
      const flows = parseSankeyDSL(this._raw);
      if (!flows.length) return VZ.fail(this, 'vz-sankey: add weighted flows like "Source -> Target : 42 (ok)"');

      const title = this.getAttribute('title') || '';
      const unit = this.getAttribute('unit') || '';
      const nodeMap = new Map();
      const ensure = name => {
        if (!nodeMap.has(name)) nodeMap.set(name, { name, inSum: 0, outSum: 0, col: 0, tone: PAL[nodeMap.size % PAL.length] });
        return nodeMap.get(name);
      };
      for (const f of flows) {
        const a = ensure(f.from), b = ensure(f.to);
        a.outSum += f.value;
        b.inSum += f.value;
        if (f.tone) b.tone = f.tone;
      }

      // Topological longest-path column assignment
      const nodes = [...nodeMap.values()];
      for (let pass = 0; pass < nodes.length; pass++) {
        for (const f of flows) {
          const a = nodeMap.get(f.from), b = nodeMap.get(f.to);
          if (b.col <= a.col) b.col = Math.min(nodes.length - 1, a.col + 1);
        }
      }
      const cols = new Map();
      for (const n of nodes) {
        n.val = Math.max(n.inSum, n.outSum);
        if (!cols.has(n.col)) cols.set(n.col, []);
        cols.get(n.col).push(n);
      }

      const numCols = Math.max(...cols.keys(), 1) + 1;
      const W = 740, H = title ? 320 : 292;
      const padL = 112, padR = 112, topY = title ? 44 : 18, botY = H - 18;
      const availH = botY - topY;
      const nodeW = 14, gapY = 16;

      // Global scale so proportional widths stay truthful across every column
      let maxColTotal = 0;
      for (const arr of cols.values()) {
        const sum = arr.reduce((a, n) => a + n.val, 0);
        if (sum > maxColTotal) maxColTotal = sum;
      }
      const maxGaps = Math.max(...[...cols.values()].map(a => Math.max(0, a.length - 1) * gapY));
      const scale = Math.max(0.1, (availH - maxGaps) / Math.max(1, maxColTotal));

      const colStep = numCols > 1 ? (W - padL - padR - nodeW) / (numCols - 1) : 0;
      for (const [c, arr] of cols.entries()) {
        const colH = arr.reduce((a, n) => a + Math.max(12, n.val * scale), 0) + Math.max(0, arr.length - 1) * gapY;
        let y = topY + (availH - colH) / 2;
        for (const n of arr) {
          n.x = padL + c * colStep;
          n.y = y;
          n.h = Math.max(12, n.val * scale);
          n.outOff = 0;
          n.inOff = 0;
          y += n.h + gapY;
        }
      }

      const svg = el('svg', { class: 'vzsk-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title || 'Sankey flow diagram' });
      if (title) {
        svg.append(el('text', { x: 14, y: 22, 'font-family': 'var(--vz-sans)', 'font-size': 14, 'font-weight': 700, fill: 'var(--vz-ink)' }, title));
      }

      const tip = document.createElement('div');
      tip.className = 'vzsk-tip';
      tip.textContent = 'Hover any flow ribbon to inspect value & share';
      const frame = document.createElement('div');
      frame.className = 'vzsk-frame vz-viewable';

      // Draw proportional ribbons
      const linkEls = [];
      for (const f of flows) {
        const a = nodeMap.get(f.from), b = nodeMap.get(f.to);
        const h = Math.max(2.5, f.value * scale);
        const y0 = a.y + a.outOff + h / 2;
        const y1 = b.y + b.inOff + h / 2;
        a.outOff += h;
        b.inOff += h;
        const x0 = a.x + nodeW, x1 = b.x, mx = (x0 + x1) / 2;
        const col = TONES[f.tone || b.tone] || TONES.accent;
        const path = el('path', {
          class: 'vzsk-link',
          d: `M${x0.toFixed(1)} ${y0.toFixed(1)} C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`,
          fill: 'none', stroke: col, 'stroke-width': h.toFixed(1), opacity: 0.36,
        });
        const share = Math.round((f.value / Math.max(0.0001, a.val)) * 100);
        path.addEventListener('mouseenter', () => {
          frame.classList.add('has-hover');
          linkEls.forEach(l => l.classList.toggle('is-hi', l === path));
          tip.textContent = `${f.from} → ${f.to}: ${f.value}${unit} (${share}% of ${f.from})`;
        });
        path.addEventListener('mouseleave', () => {
          frame.classList.remove('has-hover');
          linkEls.forEach(l => l.classList.remove('is-hi'));
          tip.textContent = 'Hover any flow ribbon to inspect value & share';
        });
        svg.append(path);
        linkEls.push(path);
      }

      // Draw vertical node bars & side labels
      for (const n of nodes) {
        const col = TONES[n.tone] || TONES.accent;
        svg.append(el('rect', { x: n.x.toFixed(1), y: n.y.toFixed(1), width: nodeW, height: n.h.toFixed(1), rx: 3.5, fill: col }));
        const isLast = n.col === numCols - 1;
        const isFirst = n.col === 0;
        const tx = isLast ? n.x + nodeW + 8 : (isFirst ? n.x - 8 : n.x + nodeW + 8);
        const anchor = isFirst ? 'end' : 'start';
        const cy = n.y + n.h / 2;
        svg.append(el('text', {
          x: tx.toFixed(1), y: (cy - 1).toFixed(1), 'text-anchor': anchor,
          'font-family': 'var(--vz-sans)', 'font-size': 12, 'font-weight': 650, fill: 'var(--vz-ink)',
        }, n.name));
        svg.append(el('text', {
          x: tx.toFixed(1), y: (cy + 12).toFixed(1), 'text-anchor': anchor,
          'font-family': 'var(--vz-mono)', 'font-size': 10.2, fill: 'var(--vz-muted)',
        }, `${n.val}${unit}`));
      }

      frame.append(svg, tip);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(frame, () => svg, { filename: 'sankey-flow.svg', lightbox: true });
      this.replaceChildren(frame);
    }
  }

  VZ.parseSankeyDSL = parseSankeyDSL;
  VZ.define('vz-sankey', VzSankey);
})();
