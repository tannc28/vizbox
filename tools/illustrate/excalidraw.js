/* dk-excalidraw — renders standard .excalidraw JSON (or exported SVG) with Rough.js, theme adaptation & Panzoom zoom.
   <dk-excalidraw [caption="…"] [padding="24"]>
     <script type="application/json">{ "type": "excalidraw", "elements": [ … ] }</script>
   </dk-excalidraw>
   In Markdown: ```excalidraw. Supports rectangle, ellipse, diamond, line, arrow, freedraw, text and frame elements.
   Dark-mode automatically adapts black strokes and light fills so drawings stay readable in Light, Sepia and Dark. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const isDarkInk = c => !c || /^#(0|1|2)[0-9a-f]{5}$/i.test(c) || c === '#000' || c === 'black' || c === '#1e1e1e';
  const adaptColor = (c, isFill) => {
    if (!c || c === 'transparent' || c === 'none') return 'none';
    if (!DK.isDark()) return c;
    if (!isFill && isDarkInk(c)) return DK.token('--dk-ink') || '#e5e7eb';
    if (isFill && /^#(f|e|d)[0-9a-f]{5}$/i.test(c)) return `color-mix(in srgb, ${c} 24%, var(--dk-surface))`;
    return c;
  };
  const roundedRect = (x, y, w, h, r) => {
    const rr = Math.min(r, w / 2, h / 2);
    return `M${x + rr} ${y} H${x + w - rr} Q${x + w} ${y} ${x + w} ${y + rr} V${y + h - rr} Q${x + w} ${y + h} ${x + w - rr} ${y + h} H${x + rr} Q${x} ${y + h} ${x} ${y + h - rr} V${y + rr} Q${x} ${y} ${x + rr} ${y}Z`;
  };

  let seq = 0;

  class DkExcalidraw extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      // Direct exported Excalidraw <svg> pass-through
      const inlineSvg = this.querySelector(':scope > svg');
      if (inlineSvg) {
        this._svgHtml = inlineSvg.outerHTML;
      } else {
        try { this._data = JSON.parse(DK.payload(this).text); } catch (e) { return DK.fail(this, `dk-excalidraw: invalid JSON — ${e.message}`); }
        if (!Array.isArray(this._data?.elements)) return DK.fail(this, 'dk-excalidraw: JSON must contain an "elements" array');
        try { await DK.lib('rough'); } catch (e) { return DK.fail(this, `dk-excalidraw: ${e.message}`); }
      }
      await this._render();
      this._onTheme = () => this._render();
      document.addEventListener('dk:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const wrap = document.createElement('div');
      wrap.className = 'dkex-stage dk-viewable';
      wrap.tabIndex = 0;
      let svg;
      if (this._svgHtml) {
        wrap.innerHTML = this._svgHtml;
        svg = wrap.querySelector('svg');
      } else {
        if (document.fonts?.load) await Promise.race([document.fonts.load('400 16px "Patrick Hand"'), new Promise(r => setTimeout(r, 1000))]).catch(() => {});
        const items = this._data.elements.filter(e => !e.isDeleted);
        if (!items.length) return DK.fail(this, 'dk-excalidraw: no visible elements');

        // Compute bounding box across all elements (including multi-point lines/arrows)
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const grow = (x, y) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
        items.forEach(e => {
          if (Array.isArray(e.points) && e.points.length) {
            e.points.forEach(([px, py]) => grow(e.x + px, e.y + py));
          } else {
            grow(e.x, e.y); grow(e.x + (e.width || 0), e.y + (e.height || 0));
          }
        });
        const pad = parseInt(this.getAttribute('padding'), 10) || 24;
        const vx = minX - pad, vy = minY - pad, vw = Math.max(120, maxX - minX + pad * 2), vh = Math.max(80, maxY - minY + pad * 2);

        const id = `dkex${++seq}`;
        svg = el('svg', { viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`, class: 'dkex-svg', role: 'img', 'aria-label': this.getAttribute('caption') || 'Excalidraw diagram' });
        const defs = el('defs');
        svg.append(defs);
        const rc = rough.svg(svg);
        const markers = new Map();
        const markerFor = color => {
          if (markers.has(color)) return markers.get(color);
          const mid = `${id}-m${markers.size}`;
          const mk = el('marker', { id: mid, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
          mk.append(el('path', { d: 'M0,1 L10,5 L0,9 z', fill: color }));
          defs.append(mk);
          markers.set(color, mid);
          return mid;
        };

        items.forEach((e, idx) => {
          const stroke = adaptColor(e.strokeColor || '#1e1e1e', false);
          const fillRaw = adaptColor(e.backgroundColor || 'transparent', true);
          const fill = fillRaw === 'none' ? undefined : fillRaw;
          const opts = {
            seed: e.seed || idx + 1,
            roughness: e.roughness ?? 1,
            stroke,
            strokeWidth: e.strokeWidth || 2,
            fill,
            fillStyle: e.fillStyle || 'hachure',
            strokeLineDash: e.strokeStyle === 'dashed' ? [8, 6] : e.strokeStyle === 'dotted' ? [2, 5] : undefined,
          };
          let node = null;
          if (e.type === 'rectangle' || e.type === 'frame') {
            node = e.roundness ? rc.path(roundedRect(e.x, e.y, e.width, e.height, Math.min(18, Math.min(e.width, e.height) * 0.2)), opts)
              : rc.rectangle(e.x, e.y, e.width, e.height, opts);
          } else if (e.type === 'ellipse') {
            node = rc.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width, e.height, opts);
          } else if (e.type === 'diamond') {
            const cx = e.x + e.width / 2, cy = e.y + e.height / 2;
            node = rc.polygon([[cx, e.y], [e.x + e.width, cy], [cx, e.y + e.height], [e.x, cy]], opts);
          } else if (e.type === 'line' || e.type === 'arrow' || e.type === 'freedraw') {
            const pts = (e.points || []).map(([px, py]) => [e.x + px, e.y + py]);
            if (pts.length >= 2) {
              node = e.roundness ? rc.curve(pts, { ...opts, fill: undefined }) : rc.linearPath(pts, { ...opts, fill: undefined });
              if (e.type === 'arrow') {
                const p = node.querySelector('path');
                if (p) {
                  if (e.endArrowhead !== null) p.setAttribute('marker-end', `url(#${markerFor(stroke)})`);
                  if (e.startArrowhead) p.setAttribute('marker-start', `url(#${markerFor(stroke)})`);
                }
              }
            }
          } else if (e.type === 'text') {
            const lines = String(e.text || '').split('\n');
            const fs = e.fontSize || 18;
            const lh = fs * (e.lineHeight || 1.25);
            const fam = e.fontFamily === 3 ? 'var(--dk-mono)' : e.fontFamily === 2 ? 'var(--dk-sans)' : 'var(--dk-sketch)';
            const anchor = e.textAlign === 'center' ? 'middle' : e.textAlign === 'right' ? 'end' : 'start';
            const tx = anchor === 'middle' ? e.x + (e.width || 0) / 2 : anchor === 'end' ? e.x + (e.width || 0) : e.x;
            node = el('text', { x: tx, y: e.y + fs, 'font-family': fam, 'font-size': fs, fill: stroke, 'text-anchor': anchor });
            lines.forEach((ln, i) => node.append(el('tspan', { x: tx, dy: i ? lh : 0 }, ln)));
          }
          if (node) {
            if (e.angle) {
              const cx = e.x + (e.width || 0) / 2, cy = e.y + (e.height || 0) / 2;
              node.setAttribute('transform', `rotate(${((e.angle * 180) / Math.PI).toFixed(1)} ${cx} ${cy})`);
            }
            if (e.opacity !== undefined && e.opacity < 100) node.setAttribute('opacity', String(e.opacity / 100));
            svg.append(node);
          }
        });
        wrap.append(svg);
      }

      const parts = [wrap];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'dkex-caption', textContent: cap }));
      this.replaceChildren(...parts);

      const openView = () => DK.openLightbox(wrap, { node: svg, exportable: true, filename: 'excalidraw.svg' });
      wrap.addEventListener('click', e => {
        if (e.target.closest('.dk-tools-bar')) return;
        openView();
      });
      wrap.addEventListener('keydown', e => {
        if (e.target !== wrap) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
      });
      if (!this.hasAttribute('no-tools')) {
        DK.attachExportBar(wrap, () => svg, { filename: 'excalidraw.svg', lightbox: true });
      }
    }
  }

  DK.define('dk-excalidraw', DkExcalidraw, 'doc-excalidraw');
})();
