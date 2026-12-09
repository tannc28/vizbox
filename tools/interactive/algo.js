/* vz-algo — step-by-step data structure & algorithm visualizer (array, stack, queue, list, tree).
   <vz-algo title="Binary Search (target = 23)">
     <script type="text/plain">
       type: array
       step "Check midpoint"    : [2, 5, 8, 12, 16, 23, 38] | hi=3 | ptr=L:0,M:3,R:6 | note="12 < 23 -> discard left half"
       step "Narrow to right"   : [2, 5, 8, 12, 16, 23, 38] | dim=0,1,2,3 | hi=5 | ptr=L:4,M:5,R:6 | note="Compare index 5 (23)"
       step "Match found!"      : [2, 5, 8, 12, 16, 23, 38] | dim=0,1,2,3 | ok=5 | ptr=M:5 | note="Found 23 in 2 comparisons"
     </script>
   </vz-algo>
   In Markdown: ```algo [title="…"]. Zero dependencies, interactive Prev/Play/Next player, adapts to all 6 themes. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  function parseIdxSet(str) {
    return new Set(String(str || '').split(',').map(s => s.trim()).filter(s => s !== '').map(Number).filter(n => !isNaN(n)));
  }

  function parseAlgoDSL(raw) {
    let type = 'array';
    const steps = [];
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      const tm = line.match(/^type\s*:\s*([a-z-]+)$/i);
      if (tm) { type = tm[1].toLowerCase(); continue; }
      const sm = line.match(/^step\s+"([^"]*)"\s*:\s*\[([^\]]*)\](.*)$/i);
      if (!sm) continue;
      const values = sm[2].split(',').map(s => s.trim()).filter(Boolean);
      const rest = sm[3] || '';
      const opts = {};
      for (const part of rest.split('|').map(s => s.trim()).filter(Boolean)) {
        const kv = part.match(/^([a-z]+)\s*=\s*(.+)$/i);
        if (kv) opts[kv[1].toLowerCase()] = kv[2].trim().replace(/^"|"$/g, '');
      }
      const ptrs = [];
      if (opts.ptr) {
        for (const p of opts.ptr.split(',').map(s => s.trim()).filter(Boolean)) {
          const [name, idx] = p.split(':').map(s => s.trim());
          if (name && idx !== undefined && !isNaN(+idx)) ptrs.push({ name, idx: +idx });
        }
      }
      steps.push({
        label: sm[1],
        values,
        hi: parseIdxSet(opts.hi),
        ok: parseIdxSet(opts.ok),
        bad: parseIdxSet(opts.bad),
        dim: parseIdxSet(opts.dim),
        ptrs,
        note: opts.note || '',
      });
    }
    return { type, steps };
  }

  function cellColors(i, step) {
    if (step.ok.has(i)) return { fill: 'var(--vz-ok-bg)', stroke: 'var(--vz-ok)', text: 'var(--vz-ok)', sw: 2 };
    if (step.bad.has(i)) return { fill: 'var(--vz-bad-bg)', stroke: 'var(--vz-bad)', text: 'var(--vz-bad)', sw: 2 };
    if (step.hi.has(i)) return { fill: 'var(--vz-accent-soft)', stroke: 'var(--vz-accent)', text: 'var(--vz-accent)', sw: 2 };
    return { fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', text: 'var(--vz-ink)', sw: 1.35 };
  }

  function renderStepSVG(type, step) {
    const n = Math.max(1, step.values.length);
    if (type === 'tree') {
      // Binary heap / level-order tree layout
      const levels = Math.floor(Math.log2(n)) + 1;
      const W = Math.max(420, Math.pow(2, levels - 1) * 78);
      const H = Math.max(150, levels * 68 + 30);
      const svg = el('svg', { class: 'vzal-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': step.label });
      const pos = step.values.map((_, i) => {
        const lvl = Math.floor(Math.log2(i + 1));
        const idxInLvl = i - (Math.pow(2, lvl) - 1);
        const slots = Math.pow(2, lvl);
        return { x: ((idxInLvl + 0.5) / slots) * W, y: 36 + lvl * 64 };
      });
      // Edges
      step.values.forEach((_, i) => {
        const left = 2 * i + 1, right = 2 * i + 2;
        if (left < n) svg.append(el('line', { x1: pos[i].x, y1: pos[i].y, x2: pos[left].x, y2: pos[left].y, stroke: 'var(--vz-line-strong)', 'stroke-width': 1.6 }));
        if (right < n) svg.append(el('line', { x1: pos[i].x, y1: pos[i].y, x2: pos[right].x, y2: pos[right].y, stroke: 'var(--vz-line-strong)', 'stroke-width': 1.6 }));
      });
      // Nodes
      step.values.forEach((v, i) => {
        const c = cellColors(i, step);
        const g = el('g', { opacity: step.dim.has(i) ? 0.3 : 1 });
        g.append(el('circle', { cx: pos[i].x, cy: pos[i].y, r: 20, fill: c.fill, stroke: c.stroke, 'stroke-width': c.sw }));
        g.append(el('text', { x: pos[i].x, y: pos[i].y + 4.5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 12.5, 'font-weight': 700, fill: c.text }, v));
        svg.append(g);
      });
      return svg;
    }

    if (type === 'stack') {
      const bw = 120, bh = 34, gap = 6;
      const W = 280, H = Math.max(140, n * (bh + gap) + 42);
      const svg = el('svg', { class: 'vzal-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': step.label });
      // Open-top U container
      const cx = W / 2;
      svg.append(el('path', { d: `M${cx - bw / 2 - 8} 16 V${H - 14} H${cx + bw / 2 + 8} V16`, fill: 'none', stroke: 'var(--vz-line-strong)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      step.values.forEach((v, i) => {
        const y = H - 22 - (i + 1) * bh - i * gap;
        const c = cellColors(i, step);
        const g = el('g', { opacity: step.dim.has(i) ? 0.3 : 1 });
        g.append(el('rect', { x: cx - bw / 2, y, width: bw, height: bh, rx: 7, fill: c.fill, stroke: c.stroke, 'stroke-width': c.sw }));
        g.append(el('text', { x: cx, y: y + bh / 2 + 4.5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 13, 'font-weight': 700, fill: c.text }, v));
        if (i === n - 1) svg.append(el('text', { x: cx + bw / 2 + 18, y: y + bh / 2 + 4, 'font-family': 'var(--vz-mono)', 'font-size': 10.5, 'font-weight': 700, fill: 'var(--vz-accent)' }, '← TOP'));
        svg.append(g);
      });
      return svg;
    }

    // Horizontal: array | queue | list
    const isLinked = type === 'list';
    const isQueue = type === 'queue';
    const cw = 64, ch = 48, gap = isLinked ? 28 : 8;
    const totalW = n * cw + (n - 1) * gap;
    const padX = 28;
    const W = Math.max(360, totalW + padX * 2);
    const H = 128;
    const startX = (W - totalW) / 2;
    const cellY = 44;

    const svg = el('svg', { class: 'vzal-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': step.label });
    if (isQueue) {
      svg.append(el('line', { x1: startX - 10, y1: cellY - 6, x2: startX + totalW + 10, y2: cellY - 6, stroke: 'var(--vz-line-strong)', 'stroke-width': 2 }));
      svg.append(el('line', { x1: startX - 10, y1: cellY + ch + 6, x2: startX + totalW + 10, y2: cellY + ch + 6, stroke: 'var(--vz-line-strong)', 'stroke-width': 2 }));
    }

    // Group pointers per index so stacked pointers never collide
    const ptrByIdx = new Map();
    for (const p of step.ptrs) {
      if (!ptrByIdx.has(p.idx)) ptrByIdx.set(p.idx, []);
      ptrByIdx.get(p.idx).push(p.name);
    }

    step.values.forEach((v, i) => {
      const x = startX + i * (cw + gap);
      const c = cellColors(i, step);
      const g = el('g', { opacity: step.dim.has(i) ? 0.28 : 1 });
      g.append(el('rect', { x, y: cellY, width: cw, height: ch, rx: 9, fill: c.fill, stroke: c.stroke, 'stroke-width': c.sw }));
      g.append(el('text', { x: x + cw / 2, y: cellY + ch / 2 + 5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 14, 'font-weight': 700, fill: c.text }, v));
      // Index label below cell
      g.append(el('text', { x: x + cw / 2, y: cellY + ch + 18, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 10, fill: 'var(--vz-muted)' }, String(i)));
      svg.append(g);

      if (isLinked && i < n - 1) {
        const ax1 = x + cw + 2, ax2 = x + cw + gap - 4, ay = cellY + ch / 2;
        svg.append(el('line', { x1: ax1, y1: ay, x2: ax2, y2: ay, stroke: 'var(--vz-accent)', 'stroke-width': 1.8 }));
        svg.append(el('path', { d: `M${ax2 - 5} ${ay - 4} L${ax2 + 1} ${ay} L${ax2 - 5} ${ay + 4} Z`, fill: 'var(--vz-accent)' }));
      }

      // Pointer pills above cell
      const names = ptrByIdx.get(i);
      if (names?.length) {
        const lbl = names.join(',');
        const pw = Math.max(24, lbl.length * 7 + 12);
        const px = x + cw / 2;
        svg.append(el('rect', { x: px - pw / 2, y: 8, width: pw, height: 19, rx: 9.5, fill: 'var(--vz-accent)', stroke: 'none' }));
        svg.append(el('text', { x: px, y: 20.5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 700, fill: 'var(--vz-on-accent)' }, lbl));
        svg.append(el('path', { d: `M${px} 27 L${px} ${cellY - 4} M${px - 3.5} ${cellY - 8} L${px} ${cellY - 3} L${px + 3.5} ${cellY - 8}`, fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      }
    });
    return svg;
  }

  class VzAlgo extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const parsed = parseAlgoDSL(VZ.payload(this).text);
      if (!parsed.steps.length) return VZ.fail(this, 'vz-algo: add step "Label" : [1, 2, 3] lines');
      const type = (this.getAttribute('type') || parsed.type || 'array').toLowerCase();
      const title = this.getAttribute('title') || 'Algorithm Walkthrough';

      const head = document.createElement('div');
      head.className = 'vzal-head';
      head.innerHTML = `<span class="vzal-title">${VZ.esc(title)}</span><span class="vzal-badge">${VZ.esc(type)}</span><span class="vzal-sp"></span>`
        + `<div class="vzal-controls">`
        + `<button type="button" class="vz-btn sm" data-a="prev" aria-label="Previous step">←</button>`
        + `<span class="vzal-count">1 / ${parsed.steps.length}</span>`
        + `<button type="button" class="vz-btn sm" data-a="play">Play</button>`
        + `<button type="button" class="vz-btn sm" data-a="next" aria-label="Next step">→</button>`
        + `</div>`;

      const stage = document.createElement('div');
      stage.className = 'vzal-stage';

      const foot = document.createElement('div');
      foot.className = 'vzal-foot';

      this.replaceChildren(head, stage, foot);

      let idx = 0, timer = 0;
      const cntEl = head.querySelector('.vzal-count');
      const playBtn = head.querySelector('[data-a="play"]');

      const stop = () => { if (timer) { clearInterval(timer); timer = 0; } playBtn.textContent = 'Play'; };
      const show = next => {
        idx = (next + parsed.steps.length) % parsed.steps.length;
        const st = parsed.steps[idx];
        cntEl.textContent = `${idx + 1} / ${parsed.steps.length}`;
        stage.replaceChildren(renderStepSVG(type, st));
        foot.innerHTML = `<span class="vzal-step-label">${VZ.esc(st.label)}</span>${st.note ? `<span>— ${VZ.esc(st.note)}</span>` : ''}`;
      };

      head.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        if (a === 'prev') { stop(); show(idx - 1); }
        else if (a === 'next') { stop(); show(idx + 1); }
        else if (a === 'play') {
          if (timer) { stop(); return; }
          playBtn.textContent = 'Pause';
          show(idx + 1);
          timer = setInterval(() => show(idx + 1), 1600);
        }
      });

      this._stop = stop;
      show(0);
    }

    disconnectedCallback() { this._stop?.(); }
  }

  VZ.parseAlgoDSL = parseAlgoDSL;
  VZ.define('vz-algo', VzAlgo);
})();
