/* vz-railroad — pure-SVG syntax, EBNF & regex railroad diagram (Tab Atkins style).
   <vz-railroad [title="SQL SELECT"] [exportable]>
     <script type="text/plain">
       "SELECT" ( "DISTINCT" )? column ( "," column )* "FROM" table ( "WHERE" expr )?
     </script>
   </vz-railroad>
   Supports sequences, choices ( A | B ), optional ?, zero-or-more *, one-or-more +, "terminal" pills & non-terminal boxes.
   In Markdown: ```railroad [title="…"]. Zero dependencies, crisp standalone SVG & 2x PNG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  // Tokenizer & recursive descent parser for compact EBNF / syntax railroad grammar
  function tokenize(src) {
    const out = [];
    const re = /\s*(?:"([^"]*)"|'([^']*)'|([()|?*+])|([^\s()|?*+"']+))/g;
    let m;
    while ((m = re.exec(src))) {
      if (m[1] !== undefined || m[2] !== undefined) out.push({ t: 'term', v: m[1] ?? m[2] });
      else if (m[3]) out.push({ t: m[3], v: m[3] });
      else if (m[4]) out.push({ t: 'nonterm', v: m[4] });
    }
    return out;
  }

  function parseRailroadDSL(raw) {
    const toks = tokenize(String(raw || '').replace(/\/\/.*$/gm, ''));
    let pos = 0;
    const peek = () => toks[pos];
    const next = () => toks[pos++];

    function parseChoice() {
      const alts = [parseSeq()];
      while (peek()?.t === '|') { next(); alts.push(parseSeq()); }
      return alts.length === 1 ? alts[0] : { kind: 'choice', items: alts };
    }
    function parseSeq() {
      const items = [];
      while (peek() && peek().t !== ')' && peek().t !== '|') items.push(parsePostfix());
      if (items.length === 0) return { kind: 'skip' };
      return items.length === 1 ? items[0] : { kind: 'seq', items };
    }
    function parsePostfix() {
      let node = parseAtom();
      while (peek() && ['?', '*', '+'].includes(peek().t)) {
        const op = next().t;
        if (op === '?') node = { kind: 'opt', item: node };
        else if (op === '*') node = { kind: 'opt', item: { kind: 'rep', item: node } };
        else if (op === '+') node = { kind: 'rep', item: node };
      }
      return node;
    }
    function parseAtom() {
      const tk = peek();
      if (!tk) return { kind: 'skip' };
      if (tk.t === '(') {
        next();
        const inner = parseChoice();
        if (peek()?.t === ')') next();
        return inner;
      }
      next();
      if (tk.t === 'term') return { kind: 'term', text: tk.v };
      return { kind: 'nonterm', text: tk.v };
    }

    return parseChoice();
  }

  // Bottom-up layout sizing: every node returns { w, up, down, draw(g, x, y) }
  const R = 10; // track turn radius
  const TRACK = { fill: 'none', stroke: 'var(--vz-ink2)', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

  function layout(node) {
    if (node.kind === 'skip') {
      return { w: 18, up: 6, down: 6, draw(g, x, y) { g.append(el('line', { ...TRACK, x1: x, y1: y, x2: x + 18, y2: y })); } };
    }
    if (node.kind === 'term' || node.kind === 'nonterm') {
      const isTerm = node.kind === 'term';
      const w = Math.max(36, node.text.length * 7.6 + 22);
      const h = 28;
      return {
        w, up: h / 2 + 2, down: h / 2 + 2,
        draw(g, x, y) {
          g.append(el('rect', {
            x, y: y - h / 2, width: w, height: h, rx: isTerm ? 14 : 6,
            fill: isTerm ? 'var(--vz-accent-soft)' : 'var(--vz-surface)',
            stroke: isTerm ? 'var(--vz-accent)' : 'var(--vz-line-strong)',
            'stroke-width': isTerm ? 1.65 : 1.4,
          }));
          g.append(el('text', {
            x: x + w / 2, y: y + 4.2, 'text-anchor': 'middle',
            'font-family': isTerm ? 'var(--vz-mono)' : 'var(--vz-sans)',
            'font-size': isTerm ? 11.8 : 12.2, 'font-weight': isTerm ? 700 : 600,
            fill: isTerm ? 'var(--vz-accent)' : 'var(--vz-ink)',
          }, node.text));
        },
      };
    }
    if (node.kind === 'seq') {
      const kids = node.items.map(layout);
      const gap = 14;
      const w = kids.reduce((a, k) => a + k.w, 0) + gap * Math.max(0, kids.length - 1);
      const up = Math.max(...kids.map(k => k.up), 14);
      const down = Math.max(...kids.map(k => k.down), 14);
      return {
        w, up, down,
        draw(g, x, y) {
          let cx = x;
          kids.forEach((k, i) => {
            k.draw(g, cx, y);
            cx += k.w;
            if (i < kids.length - 1) {
              g.append(el('line', { ...TRACK, x1: cx, y1: y, x2: cx + gap, y2: y }));
              cx += gap;
            }
          });
        },
      };
    }
    if (node.kind === 'opt') {
      const inner = layout(node.item);
      const pad = R * 2;
      const bypassY = inner.up + 12;
      return {
        w: inner.w + pad * 2,
        up: bypassY + 6,
        down: inner.down,
        draw(g, x, y) {
          // Straight through main line
          g.append(el('line', { ...TRACK, x1: x, y1: y, x2: x + pad, y2: y }));
          inner.draw(g, x + pad, y);
          g.append(el('line', { ...TRACK, x1: x + pad + inner.w, y1: y, x2: x + pad * 2 + inner.w, y2: y }));
          // Bypass arc over top
          const ty = y - bypassY;
          g.append(el('path', {
            ...TRACK,
            d: `M${x} ${y} Q${x + R} ${y} ${x + R} ${y - R} L${x + R} ${ty + R} Q${x + R} ${ty} ${x + pad} ${ty} L${x + pad + inner.w} ${ty} Q${x + pad + inner.w + R} ${ty} ${x + pad + inner.w + R} ${ty + R} L${x + pad + inner.w + R} ${y - R} Q${x + pad + inner.w + R} ${y} ${x + pad * 2 + inner.w} ${y}`,
          }));
        },
      };
    }
    if (node.kind === 'rep') {
      const inner = layout(node.item);
      const pad = R * 2;
      const loopY = inner.down + 12;
      return {
        w: inner.w + pad * 2,
        up: inner.up,
        down: loopY + 8,
        draw(g, x, y) {
          g.append(el('line', { ...TRACK, x1: x, y1: y, x2: x + pad, y2: y }));
          inner.draw(g, x + pad, y);
          g.append(el('line', { ...TRACK, x1: x + pad + inner.w, y1: y, x2: x + pad * 2 + inner.w, y2: y }));
          // Repeat loop under bottom with back-arrow tick
          const by = y + loopY;
          const xL = x + R, xR = x + pad + inner.w + R;
          g.append(el('path', {
            ...TRACK,
            d: `M${x + pad + inner.w} ${y} Q${xR} ${y} ${xR} ${y + R} L${xR} ${by - R} Q${xR} ${by} ${x + pad + inner.w} ${by} L${x + pad} ${by} Q${xL} ${by} ${xL} ${by - R} L${xL} ${y + R} Q${xL} ${y} ${x + pad} ${y}`,
          }));
          // Back direction chevron at midpoint of bottom loop
          const mx = x + pad + inner.w / 2;
          g.append(el('path', { d: `M${mx + 4} ${by - 4} L${mx - 3} ${by} L${mx + 4} ${by + 4}`, fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        },
      };
    }
    if (node.kind === 'choice') {
      const kids = node.items.map(layout);
      const maxW = Math.max(...kids.map(k => k.w));
      const pad = R * 2;
      const vGap = 10;
      const offsets = [];
      let curY = 0;
      kids.forEach((k, i) => {
        if (i === 0) offsets.push(0);
        else {
          curY += kids[i - 1].down + vGap + k.up;
          offsets.push(curY);
        }
      });
      const down = (offsets[offsets.length - 1] || 0) + kids[kids.length - 1].down;
      return {
        w: maxW + pad * 2,
        up: kids[0].up,
        down,
        draw(g, x, y) {
          const xEnd = x + maxW + pad * 2;
          kids.forEach((k, i) => {
            const ky = y + offsets[i];
            const leftPad = (maxW - k.w) / 2;
            const kx = x + pad + leftPad;
            if (i === 0) {
              g.append(el('line', { ...TRACK, x1: x, y1: y, x2: kx, y2: y }));
              k.draw(g, kx, y);
              g.append(el('line', { ...TRACK, x1: kx + k.w, y1: y, x2: xEnd, y2: y }));
            } else {
              g.append(el('path', { ...TRACK, d: `M${x} ${y} Q${x + R} ${y} ${x + R} ${y + R} L${x + R} ${ky - R} Q${x + R} ${ky} ${x + pad} ${ky} L${kx} ${ky}` }));
              k.draw(g, kx, ky);
              g.append(el('path', { ...TRACK, d: `M${kx + k.w} ${ky} L${x + pad + maxW} ${ky} Q${xEnd - R} ${ky} ${xEnd - R} ${ky - R} L${xEnd - R} ${y + R} Q${xEnd - R} ${y} ${xEnd} ${y}` }));
            }
          });
        },
      };
    }
    return { w: 20, up: 10, down: 10, draw() {} };
  }

  class VzRailroad extends HTMLElement {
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
      const ast = parseRailroadDSL(this._raw);
      const box = layout(ast);
      const title = this.getAttribute('title') || '';
      const padX = 28, titleH = title ? 28 : 8;
      const W = Math.max(240, Math.ceil(box.w + padX * 2 + 28));
      const H = Math.max(76, Math.ceil(titleH + box.up + box.down + 24));
      const startY = titleH + box.up + 10;

      const svg = el('svg', { class: 'vzrr-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': title || 'Syntax railroad diagram' });
      if (title) {
        svg.append(el('text', { x: 14, y: 20, 'font-family': 'var(--vz-sans)', 'font-size': 13.5, 'font-weight': 700, fill: 'var(--vz-ink)' }, title));
      }

      // Start & end railroad terminal markers
      const x0 = 16, x1 = x0 + 14;
      const xEnd = x1 + box.w;
      svg.append(el('circle', { cx: x0, cy: startY, r: 4.5, fill: 'var(--vz-bg)', stroke: 'var(--vz-accent)', 'stroke-width': 2 }));
      svg.append(el('line', { ...TRACK, x1: x0 + 4.5, y1: startY, x2: x1, y2: startY }));
      box.draw(svg, x1, startY);
      svg.append(el('line', { ...TRACK, x1: xEnd, y1: startY, x2: xEnd + 14, y2: startY }));
      svg.append(el('circle', { cx: xEnd + 18, cy: startY, r: 4.5, fill: 'var(--vz-accent)', stroke: 'var(--vz-accent)', 'stroke-width': 2 }));

      const frame = document.createElement('div');
      frame.className = 'vzrr-frame vz-viewable';
      frame.append(svg);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(frame, () => svg, { filename: 'railroad-grammar.svg', lightbox: true });

      const parts = [frame];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzrr-cap', textContent: cap }));
      this.replaceChildren(...parts);
    }
  }

  VZ.parseRailroadDSL = parseRailroadDSL;
  VZ.define('vz-railroad', VzRailroad);
})();
