/* dk-svg (also dk-sketch / doc-sketch) — upgrades any raw <svg> with optional hand-drawn Rough.js style,
   dark-mode adaptation, Panzoom lightbox zoom, and standalone SVG export.
   <dk-svg [sketch] [roughness="1.2"] [fill-style="hachure|solid|zigzag|dots"] [dark="adaptive|dim|paper|invert|none"] [caption="…"]>
     <svg viewBox="0 0 400 200">…any SVG…</svg>
   </dk-svg>
   Fixes rounded corners (rx/ry) in Rough.js, preserves id/class/data-* attributes, uses vendored Patrick Hand font
   in sketch mode, and re-renders cleanly on live theme switches without reloading. */
(() => {
  const num = (el, a) => parseFloat(el.getAttribute(a)) || 0;
  const points = el => {
    const n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
    const out = [];
    for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  };
  const roundedRectPath = (x, y, w, h, rx, ry) => {
    const r = Math.min(rx || ry, w / 2, h / 2);
    return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y}Z`;
  };

  class DkSvg extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const orig = this.querySelector('svg');
      if (!orig) return DK.fail(this, 'dk-svg: needs an inline <svg>');
      this._origHtml = orig.outerHTML;
      this._isSketch = this.tagName.toLowerCase().endsWith('sketch') || this.hasAttribute('sketch') || this.getAttribute('style') === 'sketch';
      if (this._isSketch) {
        try { await DK.lib('rough'); } catch (e) { return DK.fail(this, `dk-svg: ${e.message}`); }
      }
      await this._render();
      this._onTheme = () => this._render();
      document.addEventListener('dk:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const wrap = document.createElement('div');
      const zoomable = !this.hasAttribute('no-zoom');
      wrap.className = `dksvg-box${zoomable ? ' dk-viewable' : ''}${this._isSketch ? ' is-sketch' : ''}`;
      if (zoomable) wrap.tabIndex = 0;
      wrap.innerHTML = this._origHtml;
      const svg = wrap.querySelector('svg');
      const parts = [wrap];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'dksvg-caption', textContent: cap }));
      this.replaceChildren(...parts);

      if (this._isSketch && window.rough) {
        if (document.fonts?.load) await Promise.race([document.fonts.load('400 16px "Patrick Hand"'), new Promise(r => setTimeout(r, 1000))]).catch(() => {});
        const rc = rough.svg(svg);
        const base = {
          roughness: parseFloat(this.getAttribute('roughness')) || 1.25,
          bowing: 1.15,
          fillStyle: this.getAttribute('fill-style') || 'hachure',
          hachureGap: 6,
          ...(DK.config.rough || {}),
        };
        const ink = getComputedStyle(this).color;
        const dark = DK.isDark() && this.getAttribute('dark') !== 'none';
        const probe = document.createElement('i');
        if (dark) this.append(probe);
        const tone = c => {
          const v = c && c.match(/[\d.]+/g);
          if (!dark || !v || (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 < 0.6) return c;
          probe.style.color = `color-mix(in srgb, ${c} 28%, var(--dk-surface))`;
          return getComputedStyle(probe).color;
        };
        const shapes = [...svg.querySelectorAll('rect, line, circle, ellipse, polygon, polyline, path')]
          .filter(n => !n.closest('defs, marker, clipPath, mask, [data-keep]'));
        shapes.forEach((el, i) => {
          const cs = getComputedStyle(el);
          const tag = el.tagName.toLowerCase();
          const o = {
            ...base, seed: i + 1,
            stroke: cs.stroke && cs.stroke !== 'none' ? cs.stroke : ink,
            strokeWidth: parseFloat(cs.strokeWidth) || 1.6,
            fill: cs.fill && cs.fill !== 'none' && tag !== 'line' && tag !== 'polyline' ? tone(cs.fill) : undefined,
          };
          let node;
          if (tag === 'rect') {
            const rx = num(el, 'rx'), ry = num(el, 'ry');
            node = (rx > 0 || ry > 0)
              ? rc.path(roundedRectPath(num(el, 'x'), num(el, 'y'), num(el, 'width'), num(el, 'height'), rx, ry), o)
              : rc.rectangle(num(el, 'x'), num(el, 'y'), num(el, 'width'), num(el, 'height'), o);
          } else if (tag === 'line') node = rc.line(num(el, 'x1'), num(el, 'y1'), num(el, 'x2'), num(el, 'y2'), o);
          else if (tag === 'circle') node = rc.circle(num(el, 'cx'), num(el, 'cy'), num(el, 'r') * 2, o);
          else if (tag === 'ellipse') node = rc.ellipse(num(el, 'cx'), num(el, 'cy'), num(el, 'rx') * 2, num(el, 'ry') * 2, o);
          else if (tag === 'polygon') node = rc.polygon(points(el), o);
          else if (tag === 'polyline') node = rc.linearPath(points(el), o);
          else if (tag === 'path') node = rc.path(el.getAttribute('d') || '', o);
          if (!node) return;
          for (const attr of ['id', 'class', 'transform']) {
            if (el.getAttribute(attr)) node.setAttribute(attr, el.getAttribute(attr));
          }
          for (const a of [...el.attributes]) {
            if (a.name.startsWith('data-') || a.name.startsWith('aria-')) node.setAttribute(a.name, a.value);
          }
          el.replaceWith(node);
        });
        probe.remove();
      }

      if (zoomable) {
        const openView = () => DK.openLightbox(wrap, { node: svg, exportable: true, filename: 'illustration.svg' });
        wrap.addEventListener('click', e => {
          if (e.target.closest('a, .dk-tools-bar')) return;
          openView();
        });
        wrap.addEventListener('keydown', e => {
          if (e.target !== wrap) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
        });
      }
      if (!this.hasAttribute('no-tools')) {
        DK.attachExportBar(wrap, () => svg, { filename: 'illustration.svg', lightbox: !this.hasAttribute('no-zoom') });
      }
    }
  }

  DK.define('dk-svg', DkSvg, 'doc-svg', 'dk-sketch', 'doc-sketch');
})();
