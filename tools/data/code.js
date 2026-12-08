/* dk-code — highlighted code with file name, line numbers, marked/diff/focus lines and a copy button.
   <dk-code lang="java" [file="OrderService.java"] [start="42"] [mark="45,47-48"]>
     <script type="text/plain">…code…</script>
   </dk-code>
   Supports Shiki-style inline line markers: // [!code ++], // [!code --], // [!code focus], // [!code highlight]
   (also # / -- / block or HTML comments). Uses DK.t('copy') for i18n, swaps syntax theme automatically on dk:theme. */
(() => {
  const parseMarks = s => {
    const set = new Set();
    (s || '').split(',').forEach(part => {
      const [a, b] = part.split('-').map(n => parseInt(n, 10));
      if (!isNaN(a)) for (let i = a; i <= (isNaN(b) ? a : b); i++) set.add(i);
    });
    return set;
  };

  const DIRECTIVE_RE = /\s*(?:\/\/|#|--|\/\*|<!--)\s*\[!code\s+(\+\+|--|focus|highlight)\]\s*(?:\*\/|-->)?\s*$/;

  class DkCode extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let raw;
      try { raw = DK.payload(this).text.replace(/\t/g, '    '); } catch (e) { return DK.fail(this, `dk-code: ${e.message}`); }
      const lang = (this.getAttribute('lang') || '').toLowerCase();
      const file = this.getAttribute('file');
      const start = parseInt(this.getAttribute('start'), 10) || 1;
      const marks = parseMarks(this.getAttribute('mark'));

      const kinds = [];
      let hasFocus = false;
      const lines = raw.split('\n').map((ln, i) => {
        let kind = marks.has(start + i) ? 'mark' : '';
        const m = ln.match(DIRECTIVE_RE);
        if (m) {
          const d = m[1];
          kind = d === '++' ? 'add' : d === '--' ? 'del' : d === 'focus' ? 'focus' : 'mark';
          if (kind === 'focus') hasFocus = true;
          ln = ln.slice(0, m.index);
        }
        kinds.push(kind);
        return ln;
      });
      const code = lines.join('\n');

      const head = '<div class="dcode-head">'
        + (file ? `<span class="dcode-file">${DK.esc(file)}${this.hasAttribute('start') ? `:${start}` : ''}</span>` : '')
        + (lang ? `<span class="dk-badge badge">${DK.esc(lang)}</span>` : '')
        + `<span class="sp"></span>${DK.button('copy', 'copy', DK.t('copy'), { sm: true })}</div>`;
      const gutter = lines.map((_, i) => {
        const k = kinds[i];
        const cls = k === 'add' ? 'add' : k === 'del' ? 'del' : k === 'focus' ? 'focus' : k === 'mark' ? 'on' : (hasFocus ? 'dim' : '');
        return `<span${cls ? ` class="${cls}"` : ''}>${start + i}</span>`;
      }).join('');
      const bands = lines.map((_, i) => {
        const k = kinds[i];
        if (!k) return '';
        const cls = k === 'mark' ? '' : ` class="${k}"`;
        return `<i${cls} style="top:${i * 1.6}em"></i>`;
      }).join('');
      const veil = hasFocus
        ? `<div class="dcode-veil" aria-hidden="true">${lines.map((_, i) => (kinds[i] === 'focus' ? '' : `<i style="top:${i * 1.6}em"></i>`)).join('')}</div>`
        : '';

      this.innerHTML = `${head}<div class="dcode-body${hasFocus ? ' has-focus' : ''}"><div class="dcode-gutter">${gutter}</div>`
        + `<div class="dcode-scroll"><div class="dcode-bands">${bands}</div><pre><code class="hljs">${DK.esc(code)}</code></pre>${veil}</div></div>`;
      this.querySelector('[data-a="copy"]').addEventListener('click', async () => {
        await DK.copy(code);
        DK.toast(DK.t('copied', { what: 'Code' }));
      });
      if (!lang || lang === 'text' || lang === 'plain') return;
      try {
        const [known] = await Promise.all([DK.hljsLang(lang), DK.hljsTheme()]);
        if (!known) return console.warn('[dk] dk-code: unknown language', lang);
        this.querySelector('code').innerHTML = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      } catch (e) { console.error('[dk] dk-code', e); }
    }
  }
  DK.define('dk-code', DkCode, 'doc-code');
})();
