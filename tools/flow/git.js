/* vz-git — pure-SVG Git branch, commit, merge & release tag graph.
   <vz-git [title="Release Flow"] [exportable]>
     <script type="text/plain">
       branch main
       commit "init repo" tag="v0.1.0"
       branch feat/outbox
       commit "add outbox table"
       commit "relay worker"
       checkout main
       commit "hotfix timeout"
       merge feat/outbox "merge outbox" tag="v0.2.0"
     </script>
   </vz-git>
   In Markdown: ```git [title="…"]. Zero dependencies, crisp standalone SVG & 2x PNG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const LANE_COLORS = ['var(--vz-accent)', 'var(--vz-ok)', 'var(--vz-accent2)', 'var(--vz-warn)', 'var(--vz-idea)', 'var(--vz-bad)'];

  function parseGitDSL(raw) {
    const branches = [];
    const branchLane = new Map();
    const tips = new Map();
    const commits = [];
    let cur = 'main';

    const ensureBranch = name => {
      if (!branchLane.has(name)) {
        branchLane.set(name, branches.length);
        branches.push(name);
      }
      return branchLane.get(name);
    };
    ensureBranch('main');

    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let m;
      if ((m = line.match(/^branch\s+([\w/.-]+)$/i))) {
        const b = m[1];
        ensureBranch(b);
        if (!tips.has(b) && tips.has(cur)) tips.set(b, tips.get(cur));
        cur = b;
        continue;
      }
      if ((m = line.match(/^checkout\s+([\w/.-]+)$/i))) {
        cur = m[1];
        ensureBranch(cur);
        continue;
      }
      if ((m = line.match(/^commit(?:\s+"([^"]*)")?(.*)$/i))) {
        const rest = m[2] || '';
        const tag = rest.match(/tag="([^"]*)"/)?.[1] || '';
        const id = commits.length;
        const parents = tips.has(cur) ? [tips.get(cur)] : [];
        const c = { id, branch: cur, lane: ensureBranch(cur), msg: m[1] || `c${id + 1}`, tag, parents, merge: false };
        commits.push(c);
        tips.set(cur, id);
        continue;
      }
      if ((m = line.match(/^merge\s+([\w/.-]+)(?:\s+"([^"]*)")?(.*)$/i))) {
        const src = m[1];
        const rest = m[3] || '';
        const tag = rest.match(/tag="([^"]*)"/)?.[1] || '';
        const id = commits.length;
        const parents = [];
        if (tips.has(cur)) parents.push(tips.get(cur));
        if (tips.has(src)) parents.push(tips.get(src));
        const c = { id, branch: cur, lane: ensureBranch(cur), msg: m[2] || `Merge ${src}`, tag, parents, merge: true };
        commits.push(c);
        tips.set(cur, id);
      }
    }
    return { branches, commits, tips, head: cur };
  }

  class VzGit extends HTMLElement {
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
      const { branches, commits, tips, head } = parseGitDSL(this._raw);
      if (!commits.length) return VZ.fail(this, 'vz-git: add commit "..." or branch/merge lines');

      const title = this.getAttribute('title') || '';
      const laneGap = 54, colGap = 104;
      const padL = 114, padR = 58, topY = title ? 48 : 26;
      const W = Math.max(520, padL + commits.length * colGap + padR);
      const H = Math.max(134, topY + branches.length * laneGap + 38);

      const svg = el('svg', { class: 'vzgit-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title || 'Git branch graph' });
      if (title) {
        svg.append(el('text', { x: 16, y: 22, 'font-family': 'var(--vz-sans)', 'font-size': 14, 'font-weight': 700, fill: 'var(--vz-ink)' }, title));
      }

      const laneY = l => topY + l * laneGap + 18;
      const colX = i => padL + i * colGap;

      // Branch lane rails & labels
      branches.forEach((b, l) => {
        const y = laneY(l);
        const col = LANE_COLORS[l % LANE_COLORS.length];
        svg.append(el('line', { x1: padL - 12, y1: y, x2: W - 18, y2: y, stroke: 'var(--vz-line)', 'stroke-width': 1, 'stroke-dasharray': '3 3' }));
        const pillW = Math.min(92, Math.max(44, b.length * 6.5 + 14));
        svg.append(el('rect', { x: padL - 18 - pillW, y: y - 10, width: pillW, height: 20, rx: 10, fill: 'var(--vz-surface)', stroke: col, 'stroke-width': 1.25 }));
        svg.append(el('text', {
          x: padL - 18 - pillW / 2, y: y + 3.5, 'text-anchor': 'middle',
          'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 700, fill: col,
        }, b.length > 12 ? b.slice(0, 11) + '…' : b));
      });

      // Edges between parent -> child commits
      for (const c of commits) {
        const cx = colX(c.id), cy = laneY(c.lane);
        c.parents.forEach((pid, idx) => {
          const p = commits[pid];
          if (!p) return;
          const px = colX(p.id), py = laneY(p.lane);
          const col = LANE_COLORS[(idx === 1 ? p.lane : c.lane) % LANE_COLORS.length];
          if (p.lane === c.lane) {
            svg.append(el('line', { x1: px, y1: py, x2: cx, y2: cy, stroke: col, 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
          } else if (p.lane > c.lane) {
            // Merge from lower lane up: stay on lower lane past intermediate commits, then curve cleanly up
            const turnX = Math.max(px, cx - colGap * 0.62);
            const midX = (turnX + cx) / 2;
            const d = turnX > px + 2
              ? `M${px} ${py} L${turnX.toFixed(1)} ${py} C${midX.toFixed(1)} ${py} ${midX.toFixed(1)} ${cy} ${cx} ${cy}`
              : `M${px} ${py} C${midX.toFixed(1)} ${py} ${midX.toFixed(1)} ${cy} ${cx} ${cy}`;
            svg.append(el('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
          } else {
            // Branch down: curve promptly near parent onto target lane
            const turnX = Math.min(cx, px + colGap * 0.68);
            const midX = (px + turnX) / 2;
            const d = turnX < cx - 2
              ? `M${px} ${py} C${midX.toFixed(1)} ${py} ${midX.toFixed(1)} ${cy} ${turnX.toFixed(1)} ${cy} L${cx} ${cy}`
              : `M${px} ${py} C${midX.toFixed(1)} ${py} ${midX.toFixed(1)} ${cy} ${cx} ${cy}`;
            svg.append(el('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
          }
        });
      }

      // Commit nodes, messages, tags & HEAD marker
      const tipSet = new Map();
      for (const [b, cid] of tips.entries()) tipSet.set(cid, b);

      for (const c of commits) {
        const cx = colX(c.id), cy = laneY(c.lane);
        const col = LANE_COLORS[c.lane % LANE_COLORS.length];
        svg.append(el('circle', {
          cx, cy, r: c.merge ? 8.5 : 7,
          fill: c.merge ? 'var(--vz-bg)' : col,
          stroke: col, 'stroke-width': c.merge ? 2.8 : 2,
        }));
        if (c.merge) svg.append(el('circle', { cx, cy, r: 2.8, fill: col }));

        // Commit message below dot
        const msg = c.msg.length > 18 ? c.msg.slice(0, 17) + '…' : c.msg;
        svg.append(el('text', {
          x: cx, y: cy + 21, 'text-anchor': 'middle',
          'font-family': 'var(--vz-sans)', 'font-size': 10.5, 'font-weight': 560, fill: 'var(--vz-ink2)',
        }, msg));

        // Optional release tag pill above dot
        if (c.tag) {
          const tw = Math.max(38, c.tag.length * 6.4 + 12);
          svg.append(el('rect', { x: cx - tw / 2, y: cy - 29, width: tw, height: 17, rx: 4, fill: 'var(--vz-warn-bg)', stroke: 'var(--vz-warn)', 'stroke-width': 1.1 }));
          svg.append(el('text', { x: cx, y: cy - 17.5, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 9.5, 'font-weight': 700, fill: 'var(--vz-warn)' }, c.tag));
        } else if (tipSet.get(c.id) === head && c.id === commits.length - 1) {
          svg.append(el('rect', { x: cx - 20, y: cy - 29, width: 40, height: 16, rx: 8, fill: col }));
          svg.append(el('text', { x: cx, y: cy - 18, 'text-anchor': 'middle', 'font-family': 'var(--vz-mono)', 'font-size': 9, 'font-weight': 700, fill: 'var(--vz-on-accent)' }, 'HEAD'));
        }
      }

      const frame = document.createElement('div');
      frame.className = 'vzgit-frame vz-viewable';
      frame.append(svg);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(frame, () => svg, { filename: 'git-graph.svg', lightbox: true });

      const parts = [frame];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzgit-cap', textContent: cap }));
      this.replaceChildren(...parts);
    }
  }

  VZ.parseGitDSL = parseGitDSL;
  VZ.define('vz-git', VzGit);
})();
