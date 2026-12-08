/* dk-mark — hand-drawn highlight, underline, circle or box on a phrase (Rough Notation); updates on theme change.
   <dk-mark [type="highlight|underline|circle|box|bracket|strike-through|crossed-off"] [tone="mark|accent|accent2|ok|warn|bad"]>
     words to annotate
   </dk-mark> */
(() => {
  const TYPES = ['highlight', 'underline', 'circle', 'box', 'bracket', 'strike-through', 'crossed-off'];
  let queue = Promise.resolve();

  class DkMark extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const type = this.getAttribute('type') || 'highlight';
      if (!TYPES.includes(type)) return console.warn('[dk] dk-mark: unknown type', type);
      try { await DK.lib('notation'); } catch (e) { return console.error('[dk] dk-mark:', e.message); }
      const tone = this.getAttribute('tone') || (type === 'highlight' ? 'mark' : 'accent');
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const build = animate => {
        this.note?.remove();
        const color = DK.token(`--dk-${tone}`) || 'currentColor';
        this.note = RoughNotation.annotate(this, {
          type, color, animate, animationDuration: 700, multiline: true, iterations: type === 'highlight' ? 1 : 2,
          padding: type === 'circle' ? 6 : type === 'box' ? 3 : 2, brackets: ['left', 'right'],
        });
      };
      build(!reduce);
      const io = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        io.disconnect();
        this._shown = true;
        queue = queue.then(() => { this.note.show(); return new Promise(r => setTimeout(r, reduce ? 0 : 420)); });
      }, { rootMargin: '0px 0px -15% 0px' });
      io.observe(this);
      this._onTheme = () => { if (this._shown) { build(false); this.note.show(); } };
      document.addEventListener('dk:theme', this._onTheme);
    }
    disconnectedCallback() {
      this.note?.remove();
      if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme);
    }
  }
  DK.define('dk-mark', DkMark, 'doc-mark');
})();
