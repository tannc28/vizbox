/* dk-diff — side-by-side or unified before/after diff; switches theme live without reloading.
   <dk-diff file="application.yaml" [mode="line"] [context="3"] [start="120"]>
     <script type="text/plain" data-before>…old…</script>   (or <template data-before> inside Markdown)
     <script type="text/plain" data-after>…new…</script>
   </dk-diff> */
(() => {
  const NARROW = 640;
  const clean = s => `${s.replace(/^\n+/, '').replace(/\s+$/, '')}\n`;
  const readSlot = el => el.tagName === 'TEMPLATE' ? el.content.textContent : el.textContent;

  class DkDiff extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const before = this.querySelector(':scope > [data-before]');
      const after = this.querySelector(':scope > [data-after]');
      if (!before || !after) return DK.fail(this, 'dk-diff: needs [data-before] and [data-after] (<script type="text/plain"> or <template>)');
      const file = this.getAttribute('file') || 'file.txt';
      const target = Object.assign(document.createElement('div'), { className: 'ddiff-box' });
      this.replaceChildren(target);
      try {
        await Promise.all([DK.lib('diff2html'), DK.hljsTheme()]);
        const context = parseInt(this.getAttribute('context'), 10);
        const shift = Math.max(0, (parseInt(this.getAttribute('start'), 10) || 1) - 1);
        const patch = Diff.createTwoFilesPatch(file, file, clean(readSlot(before)), clean(readSlot(after)), '', '', { context: isNaN(context) ? 3 : context })
          .replace(/^@@ -(\d+)(,\d+)? \+(\d+)(,\d+)? @@/gm, (m, a, b = '', c, d = '') => `@@ -${+a + shift}${b} +${+c + shift}${d} @@`);
        const forced = this.getAttribute('mode') === 'line';
        let drawn = null;
        const draw = (force = false) => {
          const unified = forced || this.clientWidth < NARROW;
          const scheme = DK.isDark() ? 'dark' : 'light';
          const key = `${unified}:${scheme}`;
          if (!force && drawn === key) return;
          drawn = key;
          const ui = new Diff2HtmlUI(target, patch, {
            outputFormat: unified ? 'line-by-line' : 'side-by-side',
            drawFileList: false, matching: 'lines', highlight: true, fileContentToggle: false, synchronisedScroll: true,
            colorScheme: scheme,
          }, hljs);
          ui.draw(); ui.highlightCode();
        };
        draw();
        if (!forced) { this._ro = new ResizeObserver(() => draw()); this._ro.observe(this); }
        this._onTheme = () => draw(true);
        document.addEventListener('dk:theme', this._onTheme);
      } catch (e) { DK.fail(this, `dk-diff: ${e.message}`); }
    }
    disconnectedCallback() {
      this._ro?.disconnect();
      if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme);
    }
  }
  DK.define('dk-diff', DkDiff, 'doc-diff');
})();
