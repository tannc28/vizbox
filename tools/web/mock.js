/* dk-mock — expressive Web & Mobile UI mockup frame with zero-JS State Switcher (Filled / Empty / Error / AS-IS / TO-BE).
   <dk-mock [url="app.example.com/orders"] [style="clean|wireframe"] [caption="…"]>
     <section data-state="Filled">…any .mw-* or HTML UI…</section>
     <section data-state="Empty"><div class="mw-empty">No orders yet.</div></section>
   </dk-mock>
   Without <section data-state>, wraps its inner HTML directly in the clean mockup chrome. */
(() => {
  class DkMock extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const states = [...this.children].filter(c => c.tagName === 'SECTION' && c.dataset.state);
      const url = this.getAttribute('url') || this.getAttribute('title') || '';
      const style = this.getAttribute('style') === 'wireframe' || this.hasAttribute('wireframe') ? 'wireframe' : 'clean';
      const cap = this.getAttribute('caption');

      const shell = document.createElement('div');
      shell.className = `mock-web${style === 'wireframe' ? ' mw-wire' : ''}`;

      const chrome = document.createElement('div');
      chrome.className = 'dkmk-chrome';
      chrome.innerHTML = `<span class="dkmk-dots"><i></i><i></i><i></i></span>`
        + (url ? `<span class="dkmk-url">${DK.esc(url)}</span>` : '<span class="dkmk-sp"></span>');

      const body = document.createElement('div');
      body.className = 'dkmk-body';

      if (states.length) {
        const tabs = document.createElement('div');
        tabs.className = 'dkmk-states';
        tabs.setAttribute('role', 'tablist');
        const btns = states.map((s, i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dkmk-st'; b.textContent = s.dataset.state;
          b.setAttribute('role', 'tab'); b.dataset.i = i;
          tabs.append(b);
          s.classList.add('dkmk-pane');
          body.append(s);
          return b;
        });
        const select = idx => {
          btns.forEach((b, k) => { b.classList.toggle('on', k === idx); b.setAttribute('aria-selected', String(k === idx)); });
          states.forEach((s, k) => { s.hidden = k !== idx; });
          document.dispatchEvent(new Event('dk:rendered'));
        };
        tabs.addEventListener('click', e => { const b = e.target.closest('.dkmk-st'); if (b) select(+b.dataset.i); });
        chrome.append(tabs);
        select(0);
      } else {
        body.append(...this.childNodes);
      }

      shell.append(chrome, body);
      const parts = [shell];
      if (cap) parts.push(Object.assign(document.createElement('p'), { className: 'mock-note', textContent: cap }));
      this.replaceChildren(...parts);
    }
  }
  DK.define('dk-mock', DkMock, 'doc-mock');
})();
