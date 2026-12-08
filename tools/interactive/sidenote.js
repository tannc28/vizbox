/* vz-sidenote — Tufte-style margin note on wide screens, collapsible inline note on narrow screens.
   <p>Some prose<vz-sidenote>Side remark or citation that stays right next to the sentence.</vz-sidenote> continues.</p>
   Automatically numbers itself in document order; click the superscript number on narrow screens to toggle. */
(() => {
  let seq = 0;
  class VzSidenote extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const n = this.getAttribute('label') || String(++seq);
      const html = this.innerHTML.trim();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vzsn-ref';
      btn.textContent = n;
      btn.setAttribute('aria-expanded', 'false');
      const body = document.createElement('span');
      body.className = 'vzsn-body';
      body.innerHTML = `<b class="vzsn-num">${VZ.esc(n)}</b> ${html}`;
      btn.addEventListener('click', () => {
        const open = this.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      this.replaceChildren(btn, body);
    }
  }
  VZ.define('vz-sidenote', VzSidenote);
})();
