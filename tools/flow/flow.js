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
      // Sample 5 interior points along the segment
      for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
        if (x > r.x - 4 && x < r.x + r.w + 4 && y > r.y - 4 && y < r.y + r.h + 4) return true;
      }
    }
    return false;
  }

  let seq = 0;

  class DkFlow extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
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
      this.hops = parsed.hops;
      this._build();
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
        mk.setAttribute('markerWidth', '6.5'); mk.setAttribute('markerHeight', '6.5'); mk.setAttribute('orient', 'auto-start-reverse');
        mk.innerHTML = `<path d="M0,1 L10,5 L0,9 z" fill="${color}"/>`;
        defs.append(mk);
      }
      this.edgeG = document.createElementNS(NS, 'g');
      this.labelG = document.createElementNS(NS, 'g');
      this.active = document.createElementNS(NS, 'path');
      this.active.setAttribute('class', 'df-active');
      this.dot = document.createElementNS(NS, 'circle');
      this.dot.setAttribute('class', 'df-dot');
      this.dot.setAttribute('r', '7');
      this.svg.append(defs, this.edgeG, this.active, this.labelG, this.dot);
      this.chip = document.createElement('div');
      this.chip.className = 'df-chip';
      this.chip.hidden = true;
      stage.append(this.svg, this.chip);

      // Top bar with mode switcher (Static <-> Walkthrough)
      const headBar = document.createElement('div');
      headBar.className = 'df-headbar';
      const cap = this.getAttribute('caption') || '';
      headBar.innerHTML = `<span class="df-cap">${DK.esc(cap)}</span>`
        + DK.button('mode', 'play', this._interactive ? DK.t('staticView') : DK.t('walkthrough'), { sm: true, cls: 'df-mode-btn' });

      this.nav = DK.stepper(hops.map(h => h.label || `${h.from} → ${h.to}`));
      this.panel = document.createElement('div');
      this.panel.className = 'df-panel';
      this.player = DK.player({ all: true });

      this.replaceChildren(headBar, this.nav.el, stage, this.panel, this.player.el);
      this.stage = stage;
      this.tabIndex = 0;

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

      headBar.addEventListener('click', e => {
        if (e.target.closest('[data-a="mode"]')) this.setInteractive(!this._interactive);
      });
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

      this.ro = new ResizeObserver(() => { this.layout(); if (this._interactive) this.place(this.i, true); });
      this.ro.observe(stage);
      this.i = 0;
      this.setInteractive(this._interactive, true);
      if (this.hasAttribute('autoplay')) this.play();
    }

    setInteractive(on, initial = false) {
      this._interactive = on;
      this.classList.toggle('is-static', !on);
      this.classList.toggle('is-interactive', on);
      this.nav.el.hidden = !on;
      this.panel.hidden = !on;
      this.player.el.hidden = !on;
      const btn = this.querySelector('.df-mode-btn span');
      if (btn) btn.textContent = on ? DK.t('staticView') : DK.t('walkthrough');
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

    disconnectedCallback() { clearInterval(this.timer); cancelAnimationFrame(this.raf); this.ro?.disconnect(); }

    allRects() {
      const s = this.stage.getBoundingClientRect(), m = new Map();
      this.nodeEls.forEach((el, k) => {
        const r = el.getBoundingClientRect();
        m.set(k, { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height });
      });
      return m;
    }

    routeEdge(h, rects, idx) {
      const a = rects.get(h.from), b = rects.get(h.to);
      if (!a || !b) return { d: '', mid: [0, 0] };
      if (h.from === h.to) {
        const x = a.x + a.w / 2, y = a.y;
        return { d: `M${x - 14} ${y} C${x - 24} ${y - 34} ${x + 24} ${y - 34} ${x + 14} ${y}`, mid: [x, y - 28] };
      }
      const p0 = border(a, b.x + b.w / 2, b.y + b.h / 2), p1 = border(b, a.x + a.w / 2, a.y + a.h / 2);
      const dx = p1.x - p0.x, dy = p1.y - p0.y, len = Math.hypot(dx, dy) || 1;
      const blocked = hitsAny(p0, p1, rects, new Set([h.from, h.to]));

      // Back / return edge or blocked hop: cleanly arch outside nodes instead of cutting through!
      if (h.back || blocked) {
        const below = h.back || (idx % 2 === 1);
        const yEdge = below ? Math.max(a.y + a.h, b.y + b.h) + 28 : Math.min(a.y, b.y) - 28;
        const sx = a.x + a.w / 2, sy = below ? a.y + a.h : a.y;
        const ex = b.x + b.w / 2, ey = below ? b.y + b.h : b.y;
        if (this._route === 'ortho') {
          return { d: `M${sx.toFixed(1)} ${sy.toFixed(1)} V${yEdge.toFixed(1)} H${ex.toFixed(1)} V${ey.toFixed(1)}`, mid: [(sx + ex) / 2, yEdge + (below ? 14 : -8)] };
        }
        return {
          d: `M${sx.toFixed(1)} ${sy.toFixed(1)} C${sx.toFixed(1)} ${yEdge.toFixed(1)} ${ex.toFixed(1)} ${yEdge.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          mid: [(sx + ex) / 2, yEdge + (below ? 6 : -6)],
        };
      }

      if (this._route === 'ortho') {
        if (Math.abs(dx) >= Math.abs(dy)) {
          const mx = (p0.x + p1.x) / 2;
          return { d: `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} H${mx.toFixed(1)} V${p1.y.toFixed(1)} H${p1.x.toFixed(1)}`, mid: [mx, Math.min(a.y, b.y) - 11] };
        }
        const my = (p0.y + p1.y) / 2;
        return { d: `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} V${my.toFixed(1)} H${p1.x.toFixed(1)} V${p1.y.toFixed(1)}`, mid: [(p0.x + p1.x) / 2, my - 12] };
      }

      const mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2;
      const bend = Math.min(44, len * 0.14) * (dy < -10 ? -1 : 1);
      const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
      const lx = 0.25 * p0.x + 0.5 * cx + 0.25 * p1.x, ly = 0.25 * p0.y + 0.5 * cy + 0.25 * p1.y;
      return { d: `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`, mid: [lx, ly - 14] };
    }

    layout() {
      const rects = this.allRects();
      const paths = [], labels = [];
      this.hops.forEach((h, idx) => {
        const { d, mid } = this.routeEdge(h, rects, idx);
        if (!d) return;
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
          const bg = document.createElementNS(NS, 'rect');
          bg.setAttribute('x', (mid[0] - pw / 2).toFixed(1)); bg.setAttribute('y', (mid[1] - 10).toFixed(1));
          bg.setAttribute('width', pw.toFixed(1)); bg.setAttribute('height', '17'); bg.setAttribute('rx', '6');
          const tEl = document.createElementNS(NS, 'text');
          tEl.setAttribute('x', mid[0].toFixed(1)); tEl.setAttribute('y', (mid[1] + 2).toFixed(1));
          tEl.setAttribute('text-anchor', 'middle');
          tEl.textContent = shown;
          g.append(bg, tEl);
          labels.push(g);
        }
      });
      this.edgeG.replaceChildren(...paths);
      this.labelG.replaceChildren(...labels);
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
      this.panel.innerHTML = `<div class="df-route">${DK.esc(h.from === h.to ? dest : `${title} → ${dest}`)}</div>`
        + (h.label ? `<h4>${DK.esc(h.label)}</h4>` : '') + (h.html ? `<div class="df-body">${h.html}</div>` : '');
      this.place(this.i, instant || reduced());
    }

    place(i, instant) {
      cancelAnimationFrame(this.raf);
      const h = this.hops[i];
      if (!h || this.classList.contains('all') || !this._interactive) return;
      this.chip.textContent = h.label;
      this.chip.hidden = !h.label;
      const rects = this.allRects();
      const target = this.nodeEls.get(h.to);
      const { d } = this.routeEdge(h, rects, i);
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
        `<li><div class="df-route">${h.from === h.to ? name(h.to) : `${name(h.from)} → ${name(h.to)}`}</div>`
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
