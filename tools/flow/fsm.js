/* vz-fsm — interactive clickable Finite State Machine visualizer (XState / Stately Viz style).
   <vz-fsm title="Checkout Payment Lifecycle" [exportable]>
     <script type="text/plain">
       state Idle (initial)
       state Authorizing (info)
       state Paid (ok, final)
       state Failed (bad)
       Idle -> Authorizing : SUBMIT
       Authorizing -> Paid : CAPTURE (ok)
       Authorizing -> Failed : DECLINE (bad)
       Failed -> Authorizing : RETRY (warn)
     </script>
   </vz-fsm>
   Click event buttons in the top bar (or states directly) to fire live state transitions & inspect the trace history.
   In Markdown: ```fsm [title="…"]. Zero dependencies, crisp SVG export, live 6-theme adaptation. */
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
    bad:    ['var(--vz-bad)', 'var(--vz-bad-bg)'],
    idea:   ['var(--vz-idea)', 'var(--vz-idea-bg)'],
  };

  function parseFsmDSL(raw) {
    const states = new Map();
    const transitions = [];
    const ensure = name => {
      if (!states.has(name)) states.set(name, { id: name, tone: 'accent', initial: false, final: false });
      return states.get(name);
    };
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let m;
      if ((m = line.match(/^state\s+([\w-]+)(?:\s*\(([^)]*)\))?$/i))) {
        const st = ensure(m[1]);
        const flags = (m[2] || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
        for (const f of flags) {
          if (f === 'initial' || f === 'start') st.initial = true;
          else if (f === 'final' || f === 'end') st.final = true;
          else if (TONES[f]) st.tone = f;
        }
        continue;
      }
      if ((m = line.match(/^([\w-]+)\s*->\s*([\w-]+)\s*:\s*([^()]+?)(?:\s*\(([^)]*)\))?$/))) {
        ensure(m[1]); ensure(m[2]);
        const tone = (m[4] || '').trim().toLowerCase();
        transitions.push({ from: m[1], to: m[2], event: m[3].trim(), tone: TONES[tone] ? tone : 'accent' });
      }
    }
    const list = [...states.values()];
    if (list.length && !list.some(s => s.initial)) list[0].initial = true;
    return { states: list, transitions };
  }

  let seq = 0;

  class VzFsm extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._data = parseFsmDSL(VZ.payload(this).text);
      if (!this._data.states.length) return VZ.fail(this, 'vz-fsm: add state and transition lines (A -> B : EVENT)');
      this._initial = this._data.states.find(s => s.initial)?.id || this._data.states[0].id;
      this._cur = this._initial;
      this._history = [this._cur];
      this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    _fire(tr) {
      this._cur = tr.to;
      this._history.push(`${tr.event} → ${tr.to}`);
      if (this._history.length > 8) this._history = [this._history[0], '…', ...this._history.slice(-6)];
      this._render();
    }

    _render() {
      const { states, transitions } = this._data;
      const title = this.getAttribute('title') || 'State Machine';
      const id = `vzfsm${++seq}`;

      // BFS layering from initial state for clean left-to-right flow
      const depth = new Map([[this._initial, 0]]);
      const q = [this._initial];
      while (q.length) {
        const u = q.shift();
        for (const t of transitions) {
          if (t.from === u && !depth.has(t.to)) { depth.set(t.to, depth.get(u) + 1); q.push(t.to); }
        }
      }
      states.forEach(s => { if (!depth.has(s.id)) depth.set(s.id, 0); });

      const cols = new Map();
      for (const s of states) {
        const d = depth.get(s.id);
        if (!cols.has(d)) cols.set(d, []);
        cols.get(d).push(s);
      }
      const maxCol = Math.max(...cols.keys(), 0);
      const maxRows = Math.max(...[...cols.values()].map(a => a.length), 1);

      const nodeW = 128, nodeH = 44, colGap = 196, rowGap = 92;
      const W = Math.max(540, (maxCol + 1) * colGap + 70);
      const H = Math.max(195, maxRows * rowGap + 78);
      const pos = new Map();
      for (const [c, arr] of cols.entries()) {
        const colH = (arr.length - 1) * rowGap;
        const startY = (H - colH) / 2;
        arr.forEach((s, r) => pos.set(s.id, { x: 86 + c * colGap, y: startY + r * rowGap }));
      }

      const svg = el('svg', { class: 'vzfsm-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title });
      const defs = el('defs');
      for (const [k, [fg]] of Object.entries(TONES)) {
        const mk = el('marker', { id: `${id}-a-${k}`, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto' });
        mk.append(el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 z', fill: fg }));
        defs.append(mk);
      }
      svg.append(defs);

      // Initial entry arrow
      const initPos = pos.get(this._initial);
      if (initPos) {
        svg.append(el('circle', { cx: initPos.x - nodeW / 2 - 22, cy: initPos.y, r: 4.5, fill: 'var(--vz-accent)' }));
        svg.append(el('line', { x1: initPos.x - nodeW / 2 - 17, y1: initPos.y, x2: initPos.x - nodeW / 2 - 3, y2: initPos.y, stroke: 'var(--vz-accent)', 'stroke-width': 1.8, 'marker-end': `url(#${id}-a-accent)` }));
      }

      // Edges
      const pairSeen = new Map();
      for (const tr of transitions) {
        const p1 = pos.get(tr.from), p2 = pos.get(tr.to);
        if (!p1 || !p2) continue;
        const [fg] = TONES[tr.tone] || TONES.accent;
        const isAvail = tr.from === this._cur;
        const key = [tr.from, tr.to].sort().join(':');
        const idx = pairSeen.get(key) || 0;
        pairSeen.set(key, idx + 1);

        let d, lx, ly;
        if (tr.from === tr.to) {
          d = `M${p1.x - 16} ${p1.y - nodeH / 2} C${p1.x - 28} ${p1.y - nodeH - 22} ${p1.x + 28} ${p1.y - nodeH - 22} ${p1.x + 16} ${p1.y - nodeH / 2 - 2}`;
          lx = p1.x; ly = p1.y - nodeH - 14;
        } else {
          const forward = p2.x >= p1.x;
          const sx = forward ? p1.x + nodeW / 2 : p1.x - nodeW / 2;
          const ex = forward ? p2.x - nodeW / 2 - 3 : p2.x + nodeW / 2 + 3;
          const curve = idx > 0 ? (forward ? -38 : 42) : (p1.y === p2.y ? (forward ? 0 : 44) : 0);
          const mx = (sx + ex) / 2, my = (p1.y + p2.y) / 2 + curve;
          d = `M${sx} ${p1.y} Q${mx} ${my} ${ex} ${p2.y}`;
          lx = mx; ly = (p1.y + p2.y) / 2 + curve * 0.55;
        }

        svg.append(el('path', {
          d, fill: 'none', stroke: fg, 'stroke-width': isAvail ? 2.4 : 1.5,
          opacity: isAvail ? 1 : 0.45, 'marker-end': `url(#${id}-a-${tr.tone})`,
        }));
        const pw = Math.max(44, tr.event.length * 6.5 + 14);
        const eg = el('g', { style: isAvail ? 'cursor:pointer' : '' });
        eg.append(el('rect', { x: lx - pw / 2, y: ly - 10, width: pw, height: 18, rx: 9, fill: 'var(--vz-bg)', stroke: fg, 'stroke-width': isAvail ? 1.5 : 1, opacity: isAvail ? 1 : 0.72 }));
        eg.append(el('text', { x: lx, y: ly + 2.5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 9.8, 'font-weight': 700, fill: fg }, tr.event));
        if (isAvail) eg.addEventListener('click', () => this._fire(tr));
        svg.append(eg);
      }

      // State nodes
      for (const s of states) {
        const p = pos.get(s.id);
        const [fg, bg] = TONES[s.tone] || TONES.accent;
        const active = s.id === this._cur;
        const g = el('g');
        if (active) {
          g.append(el('rect', { x: p.x - nodeW / 2 - 4, y: p.y - nodeH / 2 - 4, width: nodeW + 8, height: nodeH + 8, rx: 14, fill: 'none', stroke: fg, 'stroke-width': 2, opacity: 0.35 }));
        }
        g.append(el('rect', {
          x: p.x - nodeW / 2, y: p.y - nodeH / 2, width: nodeW, height: nodeH, rx: 10,
          fill: active ? bg : 'var(--vz-surface)', stroke: active ? fg : 'var(--vz-line-strong)',
          'stroke-width': active ? 2.3 : 1.4,
        }));
        if (s.final) {
          g.append(el('rect', { x: p.x - nodeW / 2 + 3.5, y: p.y - nodeH / 2 + 3.5, width: nodeW - 7, height: nodeH - 7, rx: 7, fill: 'none', stroke: fg, 'stroke-width': 1, opacity: 0.7 }));
        }
        g.append(el('text', {
          x: p.x, y: p.y + 4.5, 'text-anchor': 'middle',
          'font-family': 'var(--vz-sans)', 'font-size': 13, 'font-weight': active ? 750 : 600,
          fill: active ? fg : 'var(--vz-ink)',
        }, s.id));
        svg.append(g);
      }

      const bar = document.createElement('div');
      bar.className = 'vzfsm-bar';
      bar.innerHTML = `<span class="vzfsm-title">${VZ.esc(title)}</span><span class="vzfsm-active">State: ${VZ.esc(this._cur)}</span><span class="vzfsm-sp"></span>`;
      const evWrap = document.createElement('div');
      evWrap.className = 'vzfsm-events';
      const outgoing = transitions.filter(t => t.from === this._cur);
      outgoing.forEach(tr => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vzfsm-ev';
        btn.textContent = `▶ ${tr.event}`;
        btn.addEventListener('click', () => this._fire(tr));
        evWrap.append(btn);
      });
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'vz-btn sm';
      resetBtn.textContent = 'Reset';
      resetBtn.addEventListener('click', () => { this._cur = this._initial; this._history = [this._cur]; this._render(); });
      evWrap.append(resetBtn);
      bar.append(evWrap);

      const stage = document.createElement('div');
      stage.className = 'vzfsm-stage';
      stage.append(svg);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(stage, () => svg, { filename: 'state-machine.svg', lightbox: true });

      const foot = document.createElement('div');
      foot.className = 'vzfsm-foot';
      foot.textContent = `Trace: ${this._history.join(' · ')}`;

      this.replaceChildren(bar, stage, foot);
    }
  }

  VZ.parseFsmDSL = parseFsmDSL;
  VZ.define('vz-fsm', VzFsm);
})();
