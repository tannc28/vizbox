/* dk-flow — static-first & interactive system/process flow with zones (swimlanes), smart routing, real arrowheads & icons.
   HTML form:
     <dk-flow [interactive] [cols="4"] [route="curve|ortho"] [style="clean|sketch"] [caption="…"]>
       <dk-zone title="Edge Site" tone="info">
         <dk-node key="web" title="Web App" icon="globe" tone="info">Browser client</dk-node>
       </dk-zone>
       <dk-node key="api" title="Order API" icon="server" tone="accent">Validates & saves</dk-node>
       <dk-hop from="web" to="api" label="POST /orders" tone="accent">Payload & auth header.</dk-hop>
       <dk-hop from="api" to="web" label="Cancel" tone="bad" dashed back>Compensation loop.</dk-hop>
     </dk-flow>
   Markdown fence (```flow static ortho):
     zone edge "Edge Site" tone=info
       web [user] "Web App" : Browser client
     api [service] "Order API" : Validates & saves
     web -> api : "1. POST /orders"
     api -> web : "Cancel" (bad, dashed, back)
   Static mode shows every directed arrow + numbered badge pill immediately and lets readers toggle step-by-step walkthrough.
   Legacy <doc-flow> starts in interactive walkthrough mode automatically. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const TONE_VAR = {
    accent: 'var(--dk-accent)', info: 'var(--dk-accent2)', user: 'var(--dk-accent2)',
    service: 'var(--dk-accent)', db: 'var(--dk-ok)', ok: 'var(--dk-ok)',
    queue: 'var(--dk-warn)', warn: 'var(--dk-warn)', device: 'var(--dk-bad)', bad: 'var(--dk-bad)',
    external: 'var(--dk-muted)', muted: 'var(--dk-muted)', idea: 'var(--dk-idea)',
  };
  const KIND_ICON = { user: 'user', service: 'server', db: 'database', queue: 'layers', device: 'cpu', external: 'globe' };
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function parseFlowDSL(text) {
    const zones = [];
    const nodes = [];
    const hops = [];
    let curZone = null;
    for (const raw of String(text || '').split('\n')) {
      const indent = raw.match(/^\s*/)[0].length;
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      if (indent === 0 && !line.startsWith('zone ')) curZone = null;

      // Zone: zone id "Title" tone=info
      const zm = line.match(/^zone\s+([\w-]+)(?:\s+"([^"]*)")?(.*)$/i);
      if (zm) {
        const tone = (zm[3].match(/tone=([\w-]+)/) || [])[1] || 'info';
        curZone = { key: zm[1], title: zm[2] || zm[1], tone, nodes: [] };
        zones.push(curZone);
        continue;
      }
      // Edge: from -> to : "Label" (warn, dashed, back)
      const em = line.match(/^([\w-]+)\s*(->|-->)\s*([\w-]+)(?:\s*:\s*(?:"([^"]*)"|([^()]+?)))?(?:\s*\(([^)]*)\))?\s*$/);
      if (em) {
        const flags = (em[6] || '').split(/[\s,]+/).filter(Boolean);
        hops.push({
          from: em[1], to: em[3],
          label: (em[4] ?? em[5] ?? '').trim(),
          html: '',
          dashed: flags.includes('dashed') || em[2] === '-->',
          back: flags.includes('back'),
          tone: flags.find(f => f in TONE_VAR) || 'accent',
        });
        continue;
      }
      // Node: key [kind/icon] "Title" : Description
      const nm = line.match(/^([\w-]+)(?:\s*\[([^\]]+)\])?(?:\s+"([^"]*)")?(?:\s*:\s*(.+))?$/);
      if (nm) {
        const meta = (nm[2] || 'service').split(/[\s,]+/);
        const kind = meta[0] || 'service';
        const icon = (meta.find(m => m.startsWith('icon=')) || '').slice(5) || KIND_ICON[kind] || '';
        const tone = (meta.find(m => m.startsWith('tone=')) || '').slice(5) || (kind in TONE_VAR ? kind : 'accent');
        const node = { key: nm[1], kind, icon, tone, title: nm[3] || nm[1], html: nm[4] ? DK.esc(nm[4].trim()) : '', at: null, zone: curZone?.key || null };
        nodes.push(node);
        if (curZone) curZone.nodes.push(node);
      }
    }
    return { zones, nodes, hops };
  }

  function parseHtmlFlow(host) {
    const zones = [], nodes = [], hops = [];
    const readNode = (n, zoneKey = null) => {
      const kind = n.getAttribute('kind') || 'service';
      const atRaw = (n.getAttribute('at') || '').split(',').map(v => parseInt(v, 10));
      const node = {
        key: n.getAttribute('key') || n.id || '',
        kind,
        icon: n.getAttribute('icon') || KIND_ICON[kind] || '',
        tone: n.getAttribute('tone') || (kind in TONE_VAR ? kind : 'accent'),
        title: n.getAttribute('title') || n.getAttribute('key') || '',
        html: n.innerHTML.trim(),
        at: atRaw.length === 2 && atRaw.every(Number.isFinite) ? atRaw : null,
        zone: zoneKey,
      };
      nodes.push(node);
      return node;
    };
    for (const c of [...host.children]) {
      const tag = c.tagName.toLowerCase();
      if (tag === 'dk-zone' || tag === 'doc-zone') {
        const z = { key: c.getAttribute('key') || `z${zones.length}`, title: c.getAttribute('title') || '', tone: c.getAttribute('tone') || 'info', nodes: [] };
        for (const sub of [...c.children]) {
          if (/^(dk|doc)-node$/i.test(sub.tagName)) z.nodes.push(readNode(sub, z.key));
        }
        zones.push(z);
      } else if (tag === 'dk-node' || tag === 'doc-node') {
        readNode(c);
      } else if (tag === 'dk-hop' || tag === 'doc-hop') {
        hops.push({
          from: c.getAttribute('from'), to: c.getAttribute('to'),
          label: c.getAttribute('label') || '', html: c.innerHTML.trim(),
          dashed: c.hasAttribute('dashed'), back: c.hasAttribute('back'),
          tone: c.getAttribute('tone') || 'accent',
        });
      }
    }
    return { zones, nodes, hops };
  }

  function border(r, tx, ty) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = tx - cx, dy = ty - cy;
    if (!dx && !dy) return { x: cx, y: cy };
    const s = Math.min(dx ? (r.w / 2) / Math.abs(dx) : Infinity, dy ? (r.h / 2) / Math.abs(dy) : Infinity);
    return { x: cx + dx * s, y: cy + dy * s };
  }

  // Detect if segment (p0 -> p1) passes through any intermediate node box
  function hitsAny(p0, p1, rects, skipKeys) {
    for (const [k, r] of rects) {
      if (skipKeys.has(k)) continue;
      for (const t of [0.15, 0.3, 0.5, 0.7, 0.85]) {
        const x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
        if (x > r.x - 4 && x < r.x + r.w + 4 && y > r.y - 4 && y < r.y + r.h + 4) return true;
      }
    }
    return false;
  }

  let seq = 0;

  class DkFlow extends HTMLElement {
    async connectedCallback() {
      // Re-attach observers and recompute geometry if moved in the DOM (e.g. wrapped by <doc-scrolly>)
      if (this._ready) {
        if (this._built && this.stage) {
          this._observe();
          this._scheduleLayout();
        }
        return;
      }
      this._ready = true;
      const isLegacy = this.tagName.toLowerCase() === 'doc-flow';
      const hasHtml = [...this.children].some(c => /^(DK|DOC)-(NODE|ZONE|HOP)$/.test(c.tagName));
      const parsed = hasHtml ? parseHtmlFlow(this) : parseFlowDSL(DK.payload(this).text);
      if (!parsed.nodes.length || !parsed.hops.length) return DK.fail(this, 'dk-flow: needs nodes and hops (HTML tags or flow DSL)');

      const keys = new Set();
      for (const n of parsed.nodes) {
        if (!n.key) return DK.fail(this, 'dk-flow: every node needs key="…"');
        keys.add(n.key);
      }
      for (const h of parsed.hops) for (const a of ['from', 'to']) {
        if (!keys.has(h[a])) return DK.fail(this, `dk-flow: hop ${a}="${h[a]}" matches no node key`);
      }

      await DK.lib('iconsPack').catch(() => {});
      this._parsed = parsed;
      this._id = `dkfl${++seq}`;
      this._route = this.getAttribute('route') || 'curve';
      this._sketch = this.getAttribute('style') === 'sketch' || this.hasAttribute('sketch');
      this._interactive = isLegacy || this.hasAttribute('interactive') || this.hasAttribute('autoplay');
      this._caption = (this.getAttribute('caption') || '').trim();
      this.hops = parsed.hops;
      this._build();
      document.fonts?.ready?.then(() => { if (this.isConnected && this._built) this._scheduleLayout(); });
    }

    _makeNodeEl(n) {
      const el = document.createElement('div');
      el.className = 'df-node';
      el.dataset.key = n.key;
      el.dataset.kind = n.kind;
      el.style.setProperty('--df-k', TONE_VAR[n.tone] || TONE_VAR.accent);
      const icoBody = n.icon ? (DK.icons[n.icon] || window.DK_ICONS?.[n.icon]) : '';
      const icoHtml = icoBody ? `<span class="df-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icoBody}</svg></span>` : '';
      el.innerHTML = `<div class="df-nhead">${icoHtml}<b>${DK.esc(n.title)}</b></div>`
        + (n.html ? `<span class="df-ndesc">${n.html}</span>` : '');
      if (n.at) { el.classList.add('placed'); el.style.setProperty('--r', n.at[0]); el.style.setProperty('--c', n.at[1]); }
      return el;
    }

    _build() {
      const { zones, nodes, hops } = this._parsed;
      const cols = parseInt(this.getAttribute('cols'), 10) || Math.min(nodes.length, 4);
      const stage = document.createElement('div');
      stage.className = `df-stage${zones.length ? ' has-zones' : ''}${this._sketch ? ' is-sketch' : ''}`;
      stage.style.setProperty('--df-cols', cols);
      this.nodeEls = new Map();

      if (zones.length) {
        const unzoned = nodes.filter(n => !n.zone);
        zones.forEach(z => {
          const zg = document.createElement('div');
          zg.className = 'df-zone';
          zg.style.setProperty('--df-z', TONE_VAR[z.tone] || TONE_VAR.info);
          zg.innerHTML = `<div class="df-ztitle">${DK.esc(z.title)}</div><div class="df-znodes"></div>`;
          const box = zg.querySelector('.df-znodes');
          z.nodes.forEach(n => { const nel = this._makeNodeEl(n); box.append(nel); this.nodeEls.set(n.key, nel); });
          stage.append(zg);
        });
        if (unzoned.length) {
          const zg = document.createElement('div');
          zg.className = 'df-zone df-zone-plain';
          const box = document.createElement('div'); box.className = 'df-znodes';
          unzoned.forEach(n => { const nel = this._makeNodeEl(n); box.append(nel); this.nodeEls.set(n.key, nel); });
          zg.append(box); stage.append(zg);
        }
      } else {
        nodes.forEach(n => { const nel = this._makeNodeEl(n); stage.append(nel); this.nodeEls.set(n.key, nel); });
      }

      // SVG overlay for edges + arrowheads + edge labels + animated packet dot
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'df-svg');
      this.svg.setAttribute('aria-hidden', 'true');
      const defs = document.createElementNS(NS, 'defs');
      for (const [k, color] of Object.entries({ default: 'var(--dk-muted)', accent: 'var(--dk-accent)', info: 'var(--dk-accent2)', ok: 'var(--dk-ok)', warn: 'var(--dk-warn)', bad: 'var(--dk-bad)', muted: 'var(--dk-muted)' })) {
        const mk = document.createElementNS(NS, 'marker');
        mk.setAttribute('id', `${this._id}-arr-${k}`);
        mk.setAttribute('viewBox', '0 0 10 10'); mk.setAttribute('refX', '8.5'); mk.setAttribute('refY', '5');
        mk.setAttribute('markerWidth', '6'); mk.setAttribute('markerHeight', '6'); mk.setAttribute('orient', 'auto-start-reverse');
        mk.innerHTML = `<path d="M0,1 L10,5 L0,9 z" fill="${color}"/>`;
        defs.append(mk);
      }
      this.edgeG = document.createElementNS(NS, 'g');
      this.labelG = document.createElementNS(NS, 'g');
      this.active = document.createElementNS(NS, 'path');
      this.active.setAttribute('class', 'df-active');
      this.dot = document.createElementNS(NS, 'circle');
      this.dot.setAttribute('class', 'df-dot');
      this.dot.setAttribute('r', '5.5');
      this.svg.append(defs, this.edgeG, this.active, this.labelG, this.dot);
      this.chip = document.createElement('div');
      this.chip.className = 'df-chip';
      this.chip.hidden = true;
      stage.append(this.svg, this.chip);

      // Top bar (shown in static mode; in interactive mode modeBtn merges into .dk-player to avoid a 4-bar stack)
      const headBar = document.createElement('div');
      headBar.className = 'df-headbar';
      headBar.innerHTML = `<span class="df-cap">${DK.esc(this._caption)}</span>`
        + DK.button('mode', this._interactive ? 'grid' : 'play', this._interactive ? DK.t('staticView') : DK.t('walkthrough'), { sm: true, cls: 'df-mode-btn' });
      this.headBar = headBar;
      this.modeBtn = headBar.querySelector('.df-mode-btn');

      this.nav = DK.stepper(hops.map(h => h.label || `${h.from} → ${h.to}`));
      this.panel = document.createElement('div');
      this.panel.className = 'df-panel';
      this.player = DK.player({ all: true });

      this.replaceChildren(headBar, this.nav.el, stage, this.panel, this.player.el);
      this.stage = stage;
      this.tabIndex = 0;
      this._built = true;

      // Hover node highlights connected hops in static mode
      stage.addEventListener('pointerover', e => {
        if (this._interactive) return;
        const card = e.target.closest('.df-node');
        if (!card) return;
        const k = card.dataset.key;
        this.edgeG.querySelectorAll('.df-edge').forEach(p => {
          const hit = p.dataset.from === k || p.dataset.to === k;
          p.classList.toggle('lit', hit); p.classList.toggle('fade', !hit);
        });
      });
      stage.addEventListener('pointerleave', () => {
        if (this._interactive) return;
        this.edgeG.querySelectorAll('.df-edge').forEach(p => p.classList.remove('lit', 'fade'));
      });

      this.modeBtn.addEventListener('click', () => this.setInteractive(!this._interactive));
      this.nav.el.addEventListener('click', e => {
        const p = e.target.closest('.dk-step');
        if (p) { this.stop(); this.go(+p.dataset.i); }
      });
      this.player.el.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'prev') { this.stop(); this.go(this.i - 1); }
        if (a === 'next') { this.stop(); this.go(this.i + 1); }
        if (a === 'play') this.timer ? this.stop() : this.play();
        if (a === 'all') { this.stop(); this.showAll(); }
      });
      this.addEventListener('keydown', e => {
        if (e.target !== this || !this._interactive) return;
        if (e.key === 'ArrowRight') { this.stop(); this.go(this.i + 1); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { this.stop(); this.go(this.i - 1); e.preventDefault(); }
      });

      this._observe();
      this.i = 0;
      this.setInteractive(this._interactive, true);
      this._scheduleLayout();
      if (this.hasAttribute('autoplay')) this.play();
    }

    _observe() {
      this.ro?.disconnect();
      if (!this.stage) return;
      this.ro = new ResizeObserver(() => this._scheduleLayout());
      this.ro.observe(this.stage);
      this.nodeEls.forEach(el => this.ro.observe(el));
    }

    _scheduleLayout() {
      cancelAnimationFrame(this._layoutRaf);
      this._layoutRaf = requestAnimationFrame(() => {
        if (!this.isConnected || !this.stage) return;
        this.layout();
        if (this._interactive && !this.classList.contains('all')) this.place(this.i, true);
      });
    }

    setInteractive(on, initial = false) {
      this._interactive = on;
      this.classList.toggle('is-static', !on);
      this.classList.toggle('is-interactive', on);
      this.nav.el.hidden = !on;
      this.panel.hidden = !on;
      this.player.el.hidden = !on;
      const lbl = on ? DK.t('staticView') : DK.t('walkthrough');
      const ico = on ? 'grid' : 'play';
      this.modeBtn.innerHTML = `${DK.icon(ico)}<span>${DK.esc(lbl)}</span>`;
      this.modeBtn.setAttribute('aria-label', lbl);
      if (on) {
        this.player.el.append(this.modeBtn);
        this.player.text(this._caption);
        const txt = this.player.el.querySelector('.dk-text');
        if (txt) txt.title = this._caption;
        this.headBar.hidden = true;
      } else {
        this.headBar.append(this.modeBtn);
        this.headBar.hidden = false;
      }
      this.stop();
      this.layout();
      if (on) this.go(this.i || 0, initial);
      else {
        cancelAnimationFrame(this.raf);
        this.active.setAttribute('d', '');
        this.chip.hidden = true;
        this.nodeEls.forEach(el => el.classList.remove('from', 'to', 'dim'));
      }
    }

    disconnectedCallback() {
      clearInterval(this.timer);
      this.timer = null;
      cancelAnimationFrame(this.raf);
      cancelAnimationFrame(this._layoutRaf);
      this.ro?.disconnect();
    }

    allRects() {
      const st = this.stage, sv = this.svg;
      if (!st || !sv) return new Map();
      const s = sv.getBoundingClientRect();
      if (!s.width || !s.height) return new Map();
      const sx = (st.clientWidth || s.width) / s.width;
      const sy = (st.clientHeight || s.height) / s.height;
      const m = new Map();
      this.nodeEls.forEach((el, k) => {
        const r = el.getBoundingClientRect();
        m.set(k, {
          x: (r.left - s.left) * sx,
          y: (r.top - s.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
        });
      });
      return m;
    }

    _sig(rects) {
      let out = `${this.stage.clientWidth}x${this.stage.clientHeight}`;
      rects.forEach((r, k) => { out += `|${k}:${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}`; });
      return out;
    }

    _routePlan(rects) {
      const lanes = [];
      const sideLanes = [];
      const ports = new Map();
      const sidePorts = new Map();
      const bypass = new Map();
      const addPort = (map, key, entry) => {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(entry);
      };

      this.hops.forEach((h, idx) => {
        if (h.from === h.to) return;
        const a = rects.get(h.from), b = rects.get(h.to);
        if (!a || !b) return;
        const acx = a.x + a.w / 2, acy = a.y + a.h / 2;
        const bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
        const p0 = border(a, bcx, bcy), p1 = border(b, acx, acy);
        const blocked = hitsAny(p0, p1, rects, new Set([h.from, h.to]));
        if (!h.back && !blocked) return;

        // Vertical single-column stack: route back/blocked edges along a clean right-side gutter, never through cards
        if (Math.abs(acx - bcx) < 20) {
          const minY = Math.min(a.y, b.y) - 4, maxY = Math.max(a.y + a.h, b.y + b.h) + 4;
          let maxRight = Math.max(a.x + a.w, b.x + b.w);
          rects.forEach(r => {
            if (r.y + r.h > minY && r.y < maxY && r.x + r.w > maxRight) maxRight = r.x + r.w;
          });

          const y0 = Math.min(acy, bcy), y1 = Math.max(acy, bcy);
          let laneIdx = sideLanes.findIndex(iv => iv.every(([a1, a2]) => y1 + 10 < a1 || y0 - 10 > a2));
          if (laneIdx < 0) { laneIdx = sideLanes.length; sideLanes.push([]); }
          sideLanes[laneIdx].push([y0, y1]);

          const info = { side: 'right', laneIdx, maxRight, sy: acy, ey: bcy };
          bypass.set(idx, info);
          addPort(sidePorts, h.from, { idx, end: 'from', otherY: bcy, laneIdx });
          addPort(sidePorts, h.to, { idx, end: 'to', otherY: acy, laneIdx });
          return;
        }

        const minX = Math.min(a.x, b.x) - 4, maxX = Math.max(a.x + a.w, b.x + b.w) + 4;
        let maxBot = Math.max(a.y + a.h, b.y + b.h);
        rects.forEach(r => {
          if (r.x + r.w > minX && r.x < maxX && r.y + r.h > maxBot) maxBot = r.y + r.h;
        });

        const s0 = Math.min(acx, bcx), s1 = Math.max(acx, bcx);
        let laneIdx = lanes.findIndex(iv => iv.every(([x1, x2]) => s1 + 10 < x1 || s0 - 10 > x2));
        if (laneIdx < 0) { laneIdx = lanes.length; lanes.push([]); }
        lanes[laneIdx].push([s0, s1]);

        const info = { side: 'below', laneIdx, maxBot, sx: acx, ex: bcx };
        bypass.set(idx, info);
        addPort(ports, h.from, { idx, side: 'from', otherX: bcx, nodeX: acx, laneIdx });
        addPort(ports, h.to, { idx, side: 'to', otherX: acx, nodeX: bcx, laneIdx });
      });

      // Spread multiple bottom-edge connectors on the same node so outer lanes drop outside inner turns
      ports.forEach((list, key) => {
        if (list.length <= 1) return;
        const r = rects.get(key);
        const cx = r.x + r.w / 2;
        list.sort((u, v) => {
          const uDir = Math.sign(u.otherX - cx), vDir = Math.sign(v.otherX - cx);
          if (uDir !== vDir) return uDir - vDir;
          // Both go to the same side: inner (lower laneIdx) sits closer to target, outer sits away from target
          return uDir < 0 ? u.laneIdx - v.laneIdx : v.laneIdx - u.laneIdx;
        });
        list.forEach((p, k) => {
          const frac = 0.3 + (k / (list.length - 1)) * 0.4;
          const px = r.x + r.w * frac;
          const info = bypass.get(p.idx);
          if (p.side === 'from') info.sx = px;
          else info.ex = px;
        });
      });

      // Spread multiple right-edge connectors on the same node in vertical gutter mode
      sidePorts.forEach((list, key) => {
        if (list.length <= 1) return;
        const r = rects.get(key);
        const cy = r.y + r.h / 2;
        list.sort((u, v) => {
          const uDir = Math.sign(u.otherY - cy), vDir = Math.sign(v.otherY - cy);
          if (uDir !== vDir) return uDir - vDir;
          return uDir < 0 ? u.laneIdx - v.laneIdx : v.laneIdx - u.laneIdx;
        });
        list.forEach((p, k) => {
          const frac = 0.3 + (k / (list.length - 1)) * 0.4;
          const py = r.y + r.h * frac;
          const info = bypass.get(p.idx);
          if (p.end === 'from') info.sy = py;
          else info.ey = py;
        });
      });

      return { bypass, laneCount: lanes.length, sideLaneCount: sideLanes.length };
    }

    routeEdge(h, rects, idx, offset = 0, plan = null) {
      const a = rects.get(h.from), b = rects.get(h.to);
      if (!a || !b) return { d: '', mid: [0, 0], pad: null };

      // Self-loop above the node
      if (h.from === h.to) {
        const x = a.x + a.w / 2, y = a.y;
        return {
          d: `M${(x - 13).toFixed(1)} ${(y - 1).toFixed(1)} C${(x - 20).toFixed(1)} ${(y - 26).toFixed(1)} ${(x + 20).toFixed(1)} ${(y - 26).toFixed(1)} ${(x + 13).toFixed(1)} ${(y - 2).toFixed(1)}`,
          mid: [x, y - 22],
          pad: 'self',
        };
      }

      const acx = a.x + a.w / 2, acy = a.y + a.h / 2;
      const bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
      const p0 = border(a, bcx, bcy), p1 = border(b, acx, acy);
      const bp = plan?.bypass.get(idx);

      // Back / return edge or blocked hop: right-side gutter for vertical stacks, staggered below lanes otherwise
      if (bp || h.back || hitsAny(p0, p1, rects, new Set([h.from, h.to]))) {
        const isRight = bp ? bp.side === 'right' : Math.abs(acx - bcx) < 20;
        if (isRight) {
          const laneIdx = bp ? bp.laneIdx : 0;
          const baseRight = bp ? bp.maxRight : Math.max(a.x + a.w, b.x + b.w);
          const xEdge = baseRight + 14 + laneIdx * 18;
          const sx = a.x + a.w + 1, sy = bp ? bp.sy : acy;
          const ex = b.x + b.w + 2, ey = bp ? bp.ey : bcy;
          let d;
          if (this._route === 'ortho') {
            d = `M${sx.toFixed(1)} ${sy.toFixed(1)} H${xEdge.toFixed(1)} V${ey.toFixed(1)} H${ex.toFixed(1)}`;
          } else {
            const dy = ey - sy;
            const dir = Math.sign(dy) || 1;
            const r = Math.min(10, Math.abs(dy) / 2, Math.max(0, xEdge - Math.max(sx, ex)));
            d = `M${sx.toFixed(1)} ${sy.toFixed(1)} H${(xEdge - r).toFixed(1)} Q${xEdge.toFixed(1)} ${sy.toFixed(1)} ${xEdge.toFixed(1)} ${(sy + dir * r).toFixed(1)} V${(ey - dir * r).toFixed(1)} Q${xEdge.toFixed(1)} ${ey.toFixed(1)} ${(xEdge - r).toFixed(1)} ${ey.toFixed(1)} H${ex.toFixed(1)}`;
          }
          return {
            d,
            mid: [xEdge, (sy + ey) / 2],
            pad: 'right',
            laneX: xEdge,
          };
        }
        const laneIdx = bp ? bp.laneIdx : 0;
        const baseBot = bp ? bp.maxBot : Math.max(a.y + a.h, b.y + b.h);
        const yEdge = baseBot + 20 + laneIdx * 28;
        const sx = bp ? bp.sx : acx, sy = a.y + a.h + 1;
        const ex = bp ? bp.ex : bcx, ey = b.y + b.h + 2;
        if (this._route === 'ortho') {
          return {
            d: `M${sx.toFixed(1)} ${sy.toFixed(1)} V${yEdge.toFixed(1)} H${ex.toFixed(1)} V${ey.toFixed(1)}`,
            mid: [(sx + ex) / 2, yEdge],
            pad: 'below',
            laneY: yEdge,
          };
        }
        return {
          d: `M${sx.toFixed(1)} ${sy.toFixed(1)} C${sx.toFixed(1)} ${yEdge.toFixed(1)} ${ex.toFixed(1)} ${yEdge.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          mid: [(sx + ex) / 2, yEdge - 3],
          pad: 'below',
          laneY: yEdge,
        };
      }

      const sameRow = Math.abs(acy - bcy) < Math.min(a.h, b.h) * 0.45;
      const sameCol = Math.abs(acx - bcx) < Math.min(a.w, b.w) * 0.45;

      // Clean straight horizontal arrow between adjacent nodes on the same row
      if (sameRow && (b.x >= a.x + a.w - 2 || a.x >= b.x + b.w - 2)) {
        const right = b.x >= a.x;
        const sx = right ? a.x + a.w + 1 : a.x - 1;
        const ex = right ? b.x - 2 : b.x + b.w + 2;
        const y = (acy + bcy) / 2 + offset;
        const topY = Math.min(a.y, b.y) - 11;
        const botY = Math.max(a.y + a.h, b.y + b.h) + 12;
        return { d: `M${sx.toFixed(1)} ${y.toFixed(1)} L${ex.toFixed(1)} ${y.toFixed(1)}`, mid: [(sx + ex) / 2, topY], altMid: [(sx + ex) / 2, botY], pad: null };
      }

      // Clean straight vertical arrow between adjacent nodes in the same column
      if (sameCol && (b.y >= a.y + a.h - 2 || a.y >= b.y + b.h - 2)) {
        const down = b.y >= a.y;
        const sy = down ? a.y + a.h + 1 : a.y - 1;
        const ey = down ? b.y - 2 : b.y + b.h + 2;
        const x = (acx + bcx) / 2 + offset;
        return { d: `M${x.toFixed(1)} ${sy.toFixed(1)} L${x.toFixed(1)} ${ey.toFixed(1)}`, mid: [x, (sy + ey) / 2 + 1], pad: null };
      }

      // Clean corridor routing across rows (e.g., 2x2 grid top-right -> bottom-left: stays strictly in gap)
      if (b.y >= a.y + a.h + 4 || a.y >= b.y + b.h + 4) {
        const down = b.y >= a.y + a.h + 4;
        const sy = down ? a.y + a.h + 1 : a.y - 1;
        const ey = down ? b.y - 2 : b.y + b.h + 2;
        const my = down ? (a.y + a.h + b.y) / 2 : (b.y + b.h + a.y) / 2;
        const goLeft = bcx < acx;
        const sx = a.x + a.w * (goLeft ? 0.35 : 0.65) + offset;
        const ex = b.x + b.w * (goLeft ? 0.65 : 0.35) + offset;
        if (this._route === 'ortho') {
          return {
            d: `M${sx.toFixed(1)} ${sy.toFixed(1)} V${my.toFixed(1)} H${ex.toFixed(1)} V${ey.toFixed(1)}`,
            mid: [(sx + ex) / 2, my - 9],
            pad: null,
          };
        }
        return {
          d: `M${sx.toFixed(1)} ${sy.toFixed(1)} C${sx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          mid: [(sx + ex) / 2, my - 6],
          pad: null,
        };
      }

      // Clean corridor routing across columns (e.g., staggered zones side-by-side)
      if (b.x >= a.x + a.w + 4 || a.x >= b.x + b.w + 4) {
        const right = b.x >= a.x + a.w + 4;
        const sx = right ? a.x + a.w + 1 : a.x - 1;
        const ex = right ? b.x - 2 : b.x + b.w + 2;
        const mx = right ? (a.x + a.w + b.x) / 2 : (b.x + b.w + a.x) / 2;
        const sy = acy + offset, ey = bcy + offset;
        if (this._route === 'ortho') {
          return {
            d: `M${sx.toFixed(1)} ${sy.toFixed(1)} H${mx.toFixed(1)} V${ey.toFixed(1)} H${ex.toFixed(1)}`,
            mid: [mx, (sy + ey) / 2 - 9],
            pad: null,
          };
        }
        return {
          d: `M${sx.toFixed(1)} ${sy.toFixed(1)} C${mx.toFixed(1)} ${sy.toFixed(1)} ${mx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          mid: [mx, (sy + ey) / 2 - 9],
          pad: null,
        };
      }

      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      return {
        d: `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} L${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
        mid: [(p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - (Math.abs(dx) > Math.abs(dy) ? 11 : 4)],
        pad: null,
      };
    }

    _edgeOffsets() {
      const counts = new Map(), seen = new Map();
      this.hops.forEach(h => {
        if (h.from === h.to || h.back) return;
        const k = [h.from, h.to].sort().join('\0');
        counts.set(k, (counts.get(k) || 0) + 1);
      });
      return this.hops.map(h => {
        if (h.from === h.to || h.back) return 0;
        const k = [h.from, h.to].sort().join('\0');
        const total = counts.get(k) || 1;
        if (total <= 1) return 0;
        const n = seen.get(k) || 0;
        seen.set(k, n + 1);
        return (n - (total - 1) / 2) * 10;
      });
    }

    layout(existingRects = null) {
      const rects = existingRects || this.allRects();
      if (!rects.size) return;
      this._lastSig = this._sig(rects);
      const offsets = this._edgeOffsets();
      const plan = this._routePlan(rects);
      const paths = [], labels = [], placed = [];
      let needSelf = false, needAbove = false, needBelow = false, needRight = false, needLblTop = false, needLblBot = false;
      let maxLaneY = 0, maxNodeBot = 0, maxLaneX = 0, maxNodeRight = 0;
      rects.forEach(r => {
        if (r.y + r.h > maxNodeBot) maxNodeBot = r.y + r.h;
        if (r.x + r.w > maxNodeRight) maxNodeRight = r.x + r.w;
      });
      const stageW = this.stage.clientWidth;

      this.hops.forEach((h, idx) => {
        const { d, mid, altMid, pad, laneY, laneX } = this.routeEdge(h, rects, idx, offsets[idx], plan);
        if (!d) return;
        if (pad === 'self') needSelf = true;
        if (pad === 'above') needAbove = true;
        if (pad === 'below') needBelow = true;
        if (pad === 'right') needRight = true;
        if (laneY && laneY > maxLaneY) maxLaneY = laneY;
        if (laneX && laneX > maxLaneX) maxLaneX = laneX;

        const tone = h.tone in TONE_VAR ? (['accent', 'info', 'ok', 'warn', 'bad', 'muted'].includes(h.tone) ? h.tone : 'accent') : 'default';
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', `df-edge tone-${tone}${h.dashed ? ' dashed' : ''}${h.back ? ' back' : ''}`);
        p.setAttribute('d', d);
        p.setAttribute('marker-end', `url(#${this._id}-arr-${this._interactive ? 'default' : tone})`);
        p.dataset.from = h.from; p.dataset.to = h.to;
        paths.push(p);

        if (!this._interactive && h.label) {
          const g = document.createElementNS(NS, 'g');
          g.setAttribute('class', 'df-elabel');
          const cleanLbl = h.label.trim();
          const txt = /^\d+\./.test(cleanLbl) ? cleanLbl : `${idx + 1}. ${cleanLbl}`;
          const shown = txt.length > 26 ? `${txt.slice(0, 24)}…` : txt;
          const pw = Math.min(176, shown.length * 6.1 + 14);
          let [lx, ly] = mid;
          if (stageW > pw + 8) lx = Math.max(pw / 2 + 4, Math.min(stageW - pw / 2 - 4, lx));
          const overlaps = (cx, cy) => placed.some(([x1, y1, x2, y2]) => cx - pw / 2 < x2 + 4 && cx + pw / 2 > x1 - 4 && cy - 10 < y2 + 2 && cy + 8 > y1 - 2);
          if (altMid) {
            if (overlaps(lx, ly)) {
              [lx, ly] = altMid;
              if (stageW > pw + 8) lx = Math.max(pw / 2 + 4, Math.min(stageW - pw / 2 - 4, lx));
              needLblBot = true;
            } else if (!this.stage.classList.contains('has-zones')) needLblTop = true;
          } else if (pad === 'right' && overlaps(lx, ly)) {
            ly += 20;
          }
          placed.push([lx - pw / 2, ly - 10, lx + pw / 2, ly + 8]);
          const bg = document.createElementNS(NS, 'rect');
          bg.setAttribute('x', (lx - pw / 2).toFixed(1)); bg.setAttribute('y', (ly - 10).toFixed(1));
          bg.setAttribute('width', pw.toFixed(1)); bg.setAttribute('height', '17'); bg.setAttribute('rx', '6');
          const tEl = document.createElementNS(NS, 'text');
          tEl.setAttribute('x', lx.toFixed(1)); tEl.setAttribute('y', (ly + 2).toFixed(1));
          tEl.setAttribute('text-anchor', 'middle');
          tEl.textContent = shown;
          g.append(bg, tEl);
          labels.push(g);
        }
      });

      this.edgeG.replaceChildren(...paths);
      this.labelG.replaceChildren(...labels);

      // Expand stage padding only when edges or static labels actually need extra clearance
      const wantPadB = needBelow && maxLaneY ? `${Math.max(40, Math.ceil(maxLaneY - maxNodeBot) + 22)}px` : '';
      const wantPadR = needRight && maxLaneX ? `${Math.max(34, Math.ceil(maxLaneX - maxNodeRight) + 20)}px` : '';
      const curPadB = this.stage.style.getPropertyValue('--df-pad-b');
      const curPadR = this.stage.style.getPropertyValue('--df-pad-r');
      const padChanged = this.stage.classList.contains('has-self') !== needSelf
        || this.stage.classList.contains('has-above') !== needAbove
        || this.stage.classList.contains('has-below') !== needBelow
        || this.stage.classList.contains('has-right') !== needRight
        || this.stage.classList.contains('has-lbl-top') !== needLblTop
        || this.stage.classList.contains('has-lbl-bot') !== needLblBot
        || curPadB !== wantPadB
        || curPadR !== wantPadR;
      if (padChanged) {
        this.stage.classList.toggle('has-self', needSelf);
        this.stage.classList.toggle('has-above', needAbove);
        this.stage.classList.toggle('has-below', needBelow);
        this.stage.classList.toggle('has-right', needRight);
        this.stage.classList.toggle('has-lbl-top', needLblTop);
        this.stage.classList.toggle('has-lbl-bot', needLblBot);
        if (wantPadB) this.stage.style.setProperty('--df-pad-b', wantPadB);
        else this.stage.style.removeProperty('--df-pad-b');
        if (wantPadR) this.stage.style.setProperty('--df-pad-r', wantPadR);
        else this.stage.style.removeProperty('--df-pad-r');
        this._scheduleLayout();
      }
    }

    go(i, instant = false) {
      const n = this.hops.length;
      this.i = ((i % n) + n) % n;
      this.classList.remove('all');
      const h = this.hops[this.i];
      const visited = new Set(this.hops.slice(0, this.i + 1).flatMap(x => [x.from, x.to]));
      this.nodeEls.forEach((el, k) => {
        el.classList.toggle('from', k === h.from && h.from !== h.to);
        el.classList.toggle('to', k === h.to);
        el.classList.toggle('dim', !visited.has(k));
        el.toggleAttribute('data-current', k === h.to);
      });
      this.nav.at(this.i);
      this.player.at(this.i, n);
      const title = this.nodeEls.get(h.from).querySelector('b').textContent;
      const dest = this.nodeEls.get(h.to).querySelector('b').textContent;
      this.panel.innerHTML = `<span class="df-route">${DK.esc(h.from === h.to ? dest : `${title} → ${dest}`)}</span>`
        + (h.label ? `<h4>${DK.esc(h.label)}</h4>` : '') + (h.html ? `<div class="df-body">${h.html}</div>` : '');
      this.place(this.i, instant || reduced());
    }

    place(i, instant) {
      cancelAnimationFrame(this.raf);
      const h = this.hops[i];
      if (!h || this.classList.contains('all') || !this._interactive) return;
      const rects = this.allRects();
      if (!rects.size) return;
      if (this._sig(rects) !== this._lastSig) this.layout(rects);

      this.chip.textContent = h.label;
      this.chip.hidden = !h.label;
      const target = this.nodeEls.get(h.to);
      const offsets = this._edgeOffsets();
      const plan = this._routePlan(rects);
      const { d } = this.routeEdge(h, rects, i, offsets[i], plan);
      if (h.from === h.to) {
        const r = rects.get(h.to);
        this.active.setAttribute('d', d);
        this.moveTo(r.x + r.w / 2, r.y);
        if (!instant) this.pulse(target);
        return;
      }
      this.active.setAttribute('d', d);
      const total = this.active.getTotalLength();
      if (instant || !total) {
        const p = this.active.getPointAtLength(total);
        this.moveTo(p.x, p.y); this.chip.hidden = true; return;
      }
      const dur = Math.min(1200, 420 + total * 1.3), t0 = performance.now();
      const step = now => {
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const p = this.active.getPointAtLength(total * e);
        this.moveTo(p.x, p.y);
        if (t < 1) this.raf = requestAnimationFrame(step);
        else { this.pulse(target); this.chip.hidden = true; }
      };
      this.raf = requestAnimationFrame(step);
    }

    moveTo(x, y) {
      this.dot.setAttribute('cx', x.toFixed(1));
      this.dot.setAttribute('cy', y.toFixed(1));
      const half = this.chip.offsetWidth / 2, room = this.chip.offsetParent?.clientWidth || Infinity;
      this.chip.style.left = `${Math.max(half + 4, Math.min(room - half - 4, x))}px`;
      this.chip.style.top = `${y}px`;
    }
    pulse(el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }

    showAll() {
      cancelAnimationFrame(this.raf);
      this.classList.add('all');
      this.active.setAttribute('d', '');
      this.chip.hidden = true;
      this.nodeEls.forEach(el => el.classList.remove('from', 'to', 'dim'));
      this.nav.at(-1);
      this.player.whole(this.hops.length);
      const name = k => DK.esc(this.nodeEls.get(k).querySelector('b').textContent);
      this.panel.innerHTML = '<ol class="df-all">' + this.hops.map(h =>
        `<li><span class="df-route">${h.from === h.to ? name(h.to) : `${name(h.from)} → ${name(h.to)}`}</span> `
        + (h.label ? `<b>${DK.esc(h.label)}</b>` : '') + (h.html ? `<div class="df-body">${h.html}</div>` : '') + '</li>').join('') + '</ol>';
    }

    play() {
      clearInterval(this.timer);
      const ms = (parseFloat(this.getAttribute('interval')) || 3.2) * 1000;
      if (this.classList.contains('all')) this.go(0);
      this.timer = setInterval(() => this.go(this.i + 1), ms);
      this.player.playing(true);
    }
    stop() { clearInterval(this.timer); this.timer = null; this.player?.playing(false); }
  }

  DK.parseFlowDSL = parseFlowDSL;
  DK.define('dk-flow', DkFlow, 'doc-flow');
})();
