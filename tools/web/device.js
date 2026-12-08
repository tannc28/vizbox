/* dk-device — Apple/Linear-grade precision CSS device frames (phone, tablet, laptop, browser).
   <dk-device model="phone|tablet|laptop|browser" [url="app.example.com"] [width="270"] [caption="…"]>
     …screen content (any HTML, .mm-* mobile UI, or .mock-web)…
   </dk-device>
   Also accepts type="…" and legacy model names (iphone-14-pro, ipad-pro, macbook-pro). Zero external CSS weight. */
(() => {
  const normalizeModel = raw => {
    const m = (raw || 'phone').toLowerCase();
    if (m === 'browser') return 'browser';
    if (/ipad|tablet|surface/.test(m)) return 'tablet';
    if (/macbook|laptop|desktop/.test(m)) return 'laptop';
    return 'phone';
  };

  const STATUS_ICONS = `<span class="ddev-st-icons" aria-hidden="true">`
    + `<svg width="13" height="9" viewBox="0 0 13 9" fill="currentColor"><rect x="0" y="6" width="2.2" height="3" rx=".6"/><rect x="3.4" y="4" width="2.2" height="5" rx=".6"/><rect x="6.8" y="2" width="2.2" height="7" rx=".6"/><rect x="10.2" y="0" width="2.2" height="9" rx=".6"/></svg>`
    + `<svg width="18" height="9" viewBox="0 0 18 9" fill="none"><rect x=".6" y=".8" width="14.2" height="7.4" rx="2" stroke="currentColor" stroke-width="1.1" opacity=".55"/><rect x="2" y="2.2" width="11.4" height="4.6" rx="1" fill="currentColor"/><rect x="15.8" y="3" width="1.4" height="3" rx=".6" fill="currentColor" opacity=".5"/></svg>`
    + `</span>`;

  class DkDevice extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const kind = normalizeModel(this.getAttribute('model') || this.getAttribute('type'));
      const caption = this.getAttribute('caption');
      const width = this.getAttribute('width');
      const screen = document.createElement('div');
      screen.className = 'ddev-app';
      screen.append(...this.childNodes);

      const frame = document.createElement('div');
      frame.className = `ddev-frame ddev-${kind}`;
      if (width) frame.style.width = /^\d+$/.test(width) ? `${width}px` : width;

      if (kind === 'browser') {
        const url = this.getAttribute('url') || '';
        const tabs = (this.getAttribute('tabs') || '').split('|').map(s => s.trim()).filter(Boolean);
        frame.innerHTML = `<div class="ddev-bar"><i></i><i></i><i></i>`
          + (tabs.length ? `<div class="ddev-tabs">${tabs.map((t, i) => `<span${i === 0 ? ' class="on"' : ''}>${DK.esc(t)}</span>`).join('')}</div>` : '')
          + `<span class="ddev-url">${DK.esc(url)}</span></div>`;
        frame.append(screen);
      } else if (kind === 'phone') {
        frame.innerHTML = `<div class="ddev-bezel"><div class="ddev-screen-wrap">`
          + `<div class="ddev-status" aria-hidden="true"><span class="ddev-time">9:41</span><span class="ddev-island"></span>${STATUS_ICONS}</div>`
          + `<div class="ddev-slot"></div>`
          + `<div class="ddev-home-bar" aria-hidden="true"><i></i></div>`
          + `</div></div>`;
        frame.querySelector('.ddev-slot').replaceWith(screen);
      } else if (kind === 'tablet') {
        frame.innerHTML = '<div class="ddev-bezel"><div class="ddev-screen-wrap"><div class="ddev-slot"></div></div></div>';
        frame.querySelector('.ddev-slot').replaceWith(screen);
      } else {
        frame.innerHTML = '<div class="ddev-lid"><div class="ddev-cam" aria-hidden="true"></div><div class="ddev-screen-wrap"><div class="ddev-slot"></div></div></div><div class="ddev-base" aria-hidden="true"><i></i></div>';
        frame.querySelector('.ddev-slot').replaceWith(screen);
      }

      const parts = [frame];
      if (caption) parts.push(Object.assign(document.createElement('div'), { className: 'ddev-caption', textContent: caption }));
      this.replaceChildren(...parts);
    }
  }

  DK.define('dk-device', DkDevice, 'doc-device');
})();
