/* dk-device — crisp modern CSS device frames (phone, tablet, laptop, browser) with zero external library weight.
   <dk-device model="phone|tablet|laptop|browser" [url="app.example.com"] [width="300"] [caption="…"]>
     …screen content (any HTML, .mm-* mobile UI, or .mock-web)…
   </dk-device>
   Also accepts legacy model names (iphone-14-pro, iphone-x, pixel, ipad-pro, macbook-pro). Put several in .device-row. */
(() => {
  const normalizeModel = raw => {
    const m = (raw || 'phone').toLowerCase();
    if (m === 'browser') return 'browser';
    if (/ipad|tablet|surface/.test(m)) return 'tablet';
    if (/macbook|laptop|desktop/.test(m)) return 'laptop';
    return 'phone';
  };

  class DkDevice extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const kind = normalizeModel(this.getAttribute('model'));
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
        frame.innerHTML = '<div class="ddev-bezel"><div class="ddev-island" aria-hidden="true"></div><div class="ddev-screen-wrap"></div><div class="ddev-home" aria-hidden="true"></div></div>';
        frame.querySelector('.ddev-screen-wrap').append(screen);
      } else if (kind === 'tablet') {
        frame.innerHTML = '<div class="ddev-bezel"><div class="ddev-cam" aria-hidden="true"></div><div class="ddev-screen-wrap"></div></div>';
        frame.querySelector('.ddev-screen-wrap').append(screen);
      } else {
        frame.innerHTML = '<div class="ddev-lid"><div class="ddev-cam" aria-hidden="true"></div><div class="ddev-screen-wrap"></div></div><div class="ddev-base" aria-hidden="true"></div>';
        frame.querySelector('.ddev-screen-wrap').append(screen);
      }

      const parts = [frame];
      if (caption) parts.push(Object.assign(document.createElement('div'), { className: 'ddev-caption', textContent: caption }));
      this.replaceChildren(...parts);
    }
  }

  DK.define('dk-device', DkDevice, 'doc-device');
})();
