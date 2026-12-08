/* dk-arrow — curved, elbow or straight arrow between any two elements; supports container scoping and printing.
   <dk-arrow from="#a" to="#b" [label="Kafka"] [tone="ok|warn|bad|info|accent"] [route="curve|elbow|straight"]
     [from-side="auto|top|right|bottom|left"] [to-side="auto|top|right|bottom|left"] [scope="#box"] [dashed] [flow]></dk-arrow>
   Draws inside the closest [data-arrow-scope] (or `scope` container) so arrows stay aligned inside scrollable panels,
   drawers and modals; falls back to document overlay when connecting across containers. Visible in print! */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const TONES = ['none', 'accent', 'ok', 'warn', 'bad', 'info'];
  const layers = new WeakMap();
  const arrows = new Set();
  let queued = false, seq = 0;

  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      arrows.forEach(a => a.draw());
    });
  };

  function getLayer(container) {
    if (layers.has(container)) return layers.get(container);
    const id = `darr${++seq}`;
    if (container !== document.body && getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'darr-layer');
    svg.dataset.id = id;
    svg.innerHTML = `<defs>${TONES.map(t => `<marker id="${id}-${t}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="darr-head darr-tone-${t}"/></marker>`).join('')}</defs>`;
    container.append(svg);
    const entry = { svg, id, container };
    layers.set(container, entry);
    if (container !== document.body) {
      new ResizeObserver(schedule).observe(container);
      container.addEventListener('scroll', schedule, { passive: true });
    }
    return entry;
  }

  let globalBound = false;
  function bindGlobal() {
    if (globalBound) return; globalBound = true;
    addEventListener('resize', schedule);
    document.addEventListener('docs:rendered', schedule);
    document.addEventListener('dk:rendered', schedule);
    document.addEventListener('click', () => setTimeout(schedule, 60));
    new ResizeObserver(schedule).observe(document.body);
  }

  const shown = el => el && el.isConnected && !el.closest('.dt-off, [hidden], .ds-step:not(.on)') && el.getClientRects().length > 0;

  function relBox(el, container) {
    const r = el.getBoundingClientRect();
    if (container === document.body) {
      return { l: r.left + scrollX, r: r.right + scrollX, t: r.top + scrollY, b: r.bottom + scrollY, cx: r.left + scrollX + r.width / 2, cy: r.top + scrollY + r.height / 2 };
    }
    const c = container.getBoundingClientRect();
    const ox = c.left - container.scrollLeft, oy = c.top - container.scrollTop;
    return { l: r.left - ox, r: r.right - ox, t: r.top - oy, b: r.bottom - oy, cx: r.left - ox + r.width / 2, cy: r.top - oy + r.height / 2 };
  }

  const anchorPt = (b, side) => ({
    left: [b.l, b.cy, -1, 0], right: [b.r, b.cy, 1, 0], top: [b.cx, b.t, 0, -1], bottom: [b.cx, b.b, 0, 1],
  }[side]);

  class DkArrow extends HTMLElement {
    connectedCallback() {
      bindGlobal();
      this.g ||= document.createElementNS(NS, 'g');
      arrows.add(this);
      schedule();
    }
    disconnectedCallback() { arrows.delete(this); this.g?.remove(); }

    _resolveScope(from, to) {
      const sel = this.getAttribute('scope');
      if (sel) { try { const s = document.querySelector(sel); if (s) return s; } catch {} }
      const s1 = from?.closest('[data-arrow-scope], .dd-body, .dk-slide');
      if (s1 && s1.contains(to)) return s1;
      return document.body;
    }

    draw() {
      let from, to;
      try { from = document.querySelector(this.getAttribute('from')); to = document.querySelector(this.getAttribute('to')); } catch { from = to = null; }
      if (!shown(from) || !shown(to)) { this.g.innerHTML = ''; return; }
      const scope = this._resolveScope(from, to);
      const layer = getLayer(scope);
      if (this.g.parentNode !== layer.svg) layer.svg.append(this.g);
      const w = scope === document.body ? document.documentElement.scrollWidth : scope.scrollWidth;
      const h = scope === document.body ? document.documentElement.scrollHeight : scope.scrollHeight;
      layer.svg.setAttribute('width', w);
      layer.svg.setAttribute('height', h);

      const a = relBox(from, scope), b = relBox(to, scope);
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      const horiz = Math.abs(dx) >= Math.abs(dy);
      const fs = this.getAttribute('from-side') || (horiz ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top'));
      const ts = this.getAttribute('to-side') || (horiz ? (dx >= 0 ? 'left' : 'right') : (dy >= 0 ? 'top' : 'bottom'));
      const [x0, y0, ux0, uy0] = anchorPt(a, fs) || [a.r, a.cy, 1, 0];
      const [x3, y3, ux3, uy3] = anchorPt(b, ts) || [b.l, b.cy, -1, 0];

      const route = this.getAttribute('route') || 'curve';
      let d, mid;
      if (route === 'straight') {
        d = `M${x0} ${y0} L${x3} ${y3}`;
        mid = [(x0 + x3) / 2, (y0 + y3) / 2];
      } else if (route === 'elbow') {
        if (Math.abs(ux0) > 0) {
          const mx = (x0 + x3) / 2;
          d = `M${x0} ${y0} H${mx} V${y3} H${x3}`;
          mid = [mx, (y0 + y3) / 2];
        } else {
          const my = (y0 + y3) / 2;
          d = `M${x0} ${y0} V${my} H${x3} V${y3}`;
          mid = [(x0 + x3) / 2, my];
        }
      } else {
        const k = Math.max(36, Math.hypot(x3 - x0, y3 - y0) * 0.35);
        const c1 = [x0 + ux0 * k, y0 + uy0 * k], c2 = [x3 + ux3 * k, y3 + uy3 * k];
        d = `M${x0} ${y0} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${x3} ${y3}`;
        mid = [0.125 * x0 + 0.375 * c1[0] + 0.375 * c2[0] + 0.125 * x3, 0.125 * y0 + 0.375 * c1[1] + 0.375 * c2[1] + 0.125 * y3];
      }

      const tone = TONES.includes(this.getAttribute('tone')) ? this.getAttribute('tone') : 'none';
      const cls = ['darr-path', `darr-tone-${tone}`, this.hasAttribute('dashed') ? 'darr-dashed' : '', this.hasAttribute('flow') ? 'darr-flow' : ''].join(' ');
      const label = this.getAttribute('label');
      this.g.innerHTML = `<path d="${d}" class="${cls}" marker-end="url(#${layer.id}-${tone})"/>`
        + (label ? `<text x="${mid[0]}" y="${mid[1] - 6}" text-anchor="middle" class="darr-label">${DK.esc(label)}</text>` : '');
    }
  }

  DK.define('dk-arrow', DkArrow, 'doc-arrow');
})();
