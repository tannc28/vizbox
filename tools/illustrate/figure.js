/* vz-figure — image or SVG with numbered pins, unified Panzoom Lightbox zoom, dark-mode handling and Alt+click coordinates.
   <vz-figure src="screen.png" caption="Checkout screen" [dark="dim|paper|invert"] [alt="…"]>
     <vz-pin x="32%" y="40%" title="Pay button">A note, HTML allowed.</vz-pin>
   </vz-figure> */
(() => {
  const make = (tag, className, html = '') => Object.assign(document.createElement(tag), { className, innerHTML: html });

  class VzFigure extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const pins = [...this.children].filter(c => c.tagName === 'VZ-PIN');
      let media = [...this.children].find(c => c.tagName !== 'VZ-PIN');
      const src = this.getAttribute('src');
      if (!media && src) media = Object.assign(document.createElement('img'), { src, alt: this.getAttribute('alt') || this.getAttribute('caption') || '' });
      if (!media) return VZ.fail(this, 'vz-figure: needs src="…" or a media child (<img>, <svg>…)');

      this.notes = pins.map((p, i) => ({
        n: i + 1, x: p.getAttribute('x') || '50%', y: p.getAttribute('y') || '50%',
        title: p.getAttribute('title') || '', html: p.innerHTML.trim(),
      }));
      const box = this.buildBox(media);
      const parts = [box];
      if (this.notes.length) {
        parts.push(make('ol', 'df-legend', this.notes.map(t => `<li>${t.title ? `<b>${VZ.esc(t.title)}</b> ` : ''}${t.html}</li>`).join('')));
      }
      const cap = this.getAttribute('caption');
      if (cap) parts.push(make('figcaption', 'df-caption', VZ.esc(cap)));
      this.replaceChildren(...parts);
    }

    buildBox(media) {
      const box = make('div', 'df-box vz-viewable');
      box.tabIndex = 0;
      box.append(media);
      this.notes.forEach(t => {
        const b = make('button', 'df-pin', String(t.n));
        b.type = 'button'; b.style.left = t.x; b.style.top = t.y; b.dataset.n = t.n;
        b.setAttribute('aria-label', t.title || VZ.t('note', { n: t.n }));
        box.append(b);
      });
      const bubble = make('div', 'df-bubble'); bubble.hidden = true;
      box.append(bubble);

      const show = n => {
        const t = this.notes[n - 1]; if (!t) return;
        bubble.innerHTML = `${t.title ? `<b>${VZ.esc(t.title)}</b>` : ''}${t.html ? `<div>${t.html}</div>` : ''}`;
        const right = parseFloat(t.x) > 60, below = parseFloat(t.y) < 30;
        Object.assign(bubble.style, {
          left: right ? '' : `calc(${t.x} + 18px)`, right: right ? `calc(100% - ${t.x} + 18px)` : '',
          top: below ? `calc(${t.y} + 18px)` : '', bottom: below ? '' : `calc(100% - ${t.y} + 18px)`,
        });
        bubble.hidden = false;
      };
      const pinOf = e => e.target.closest('.df-pin');
      box.addEventListener('mouseover', e => { const p = pinOf(e); if (p) show(+p.dataset.n); });
      box.addEventListener('mouseout', e => { if (pinOf(e)) bubble.hidden = true; });
      box.addEventListener('focusin', e => { const p = pinOf(e); if (p) show(+p.dataset.n); });
      box.addEventListener('focusout', () => { bubble.hidden = true; });
      const openView = () => VZ.openLightbox(box, { node: media, exportable: media.tagName.toLowerCase() === 'svg', filename: 'figure.svg' });
      box.addEventListener('click', e => {
        if (e.target.closest('.df-pin, .df-bubble, .vz-tools-bar')) return;
        if (e.altKey) {
          const r = box.getBoundingClientRect();
          const s = `x="${((e.clientX - r.left) / r.width * 100).toFixed(1)}%" y="${((e.clientY - r.top) / r.height * 100).toFixed(1)}%"`;
          VZ.copy(s);
          VZ.toast(VZ.t('copied', { what: s }));
          return;
        }
        // Unified Panzoom Lightbox (real zoom/pan/wheel/pinch + SVG export!)
        openView();
      });
      box.addEventListener('keydown', e => {
        if (e.target !== box) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
      });
      return box;
    }
  }

  VZ.define('vz-figure', VzFigure);
})();
