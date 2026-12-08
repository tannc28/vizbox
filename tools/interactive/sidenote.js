/* dk-sidenote — Tufte-style margin note on wide screens, collapsible inline note on narrow screens.
   <p>Some prose<dk-sidenote>Side remark or citation that stays right next to the sentence.</dk-sidenote> continues.</p>
   Automatically numbers itself in document order; click the superscript number on narrow screens to toggle. */
(() => {
  let seq = 0;
  class DkSidenote extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const n = this.getAttribute('label') || String(++seq);
      const html = this.innerHTML.trim();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dksn-ref';
      btn.textContent = n;
      btn.setAttribute('aria-expanded', 'false');
      const body = document.createElement('span');
      body.className = 'dksn-body';
      body.innerHTML = `<b class="dksn-num">${DK.esc(n)}</b> ${html}`;
      btn.addEventListener('click', () => {
        const open = this.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      this.replaceChildren(btn, body);
    }
  }
  DK.define('dk-sidenote', DkSidenote, 'doc-sidenote');
})();
