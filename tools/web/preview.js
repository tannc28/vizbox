/* dk-preview — isolated HTML/CSS/JS live web sandbox inside an iframe with responsive viewport toggles & code view.
   <dk-preview [title="Interactive card"] [height="320"] [editable]>
     <template>
       <style>.box{padding:1rem;border-radius:12px;background:var(--dk-accent-soft)}</style>
       <div class="box">Any HTML, CSS or JS runs here with ZERO style conflict!</div>
     </template>
   </dk-preview>
   In Markdown: ```preview editable title="Live demo". Auto-syncs host theme tokens into the sandbox. */
(() => {
  let seq = 0;

  class DkPreview extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const { text } = DK.payload(this);
      this._code = text;
      this._id = `dkpv-${++seq}`;
      const title = this.getAttribute('title') || '';
      const editable = this.hasAttribute('editable');
      const fixedH = parseInt(this.getAttribute('height'), 10) || 0;

      const bar = document.createElement('div');
      bar.className = 'dkpv-bar';
      bar.innerHTML = `<div class="dkpv-dots"><i></i><i></i><i></i></div>`
        + (title ? `<span class="dkpv-title">${DK.esc(title)}</span>` : '')
        + `<span class="sp"></span>`
        + `<div class="dkpv-seg" role="group" aria-label="Viewport">`
        + DK.button('vp-full', 'monitor', 'Desktop', { iconOnly: true, sm: true })
        + DK.button('vp-tablet', 'tablet', 'Tablet', { iconOnly: true, sm: true })
        + DK.button('vp-mobile', 'phone', 'Mobile', { iconOnly: true, sm: true })
        + `</div>`
        + DK.button('code', 'code', editable ? DK.t('edit') : DK.t('code'), { sm: true })
        + DK.button('copy', 'copy', DK.t('copy'), { iconOnly: true, sm: true });

      const body = document.createElement('div');
      body.className = 'dkpv-body';
      const frameWrap = document.createElement('div');
      frameWrap.className = 'dkpv-stage';
      const iframe = document.createElement('iframe');
      iframe.className = 'dkpv-frame';
      iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
      iframe.setAttribute('title', title || 'Live web preview');
      if (fixedH) iframe.style.height = `${fixedH}px`;
      frameWrap.append(iframe);

      const codePane = document.createElement('div');
      codePane.className = 'dkpv-code';
      codePane.hidden = true;
      if (editable) {
        const ta = document.createElement('textarea');
        ta.className = 'dkpv-editor';
        ta.spellcheck = false;
        ta.setAttribute('aria-label', title ? `${title} HTML source` : 'Editable HTML source');
        ta.value = this._code;
        let timer;
        ta.addEventListener('input', () => {
          this._code = ta.value;
          clearTimeout(timer);
          timer = setTimeout(() => this._renderFrame(), 220);
        });
        codePane.append(ta);
      } else {
        codePane.innerHTML = `<pre><code>${DK.esc(this._code)}</code></pre>`;
      }

      body.append(frameWrap, codePane);
      this.replaceChildren(bar, body);
      this._iframe = iframe;
      this._frameWrap = frameWrap;
      this._fixedH = fixedH;

      const setVp = vp => {
        frameWrap.dataset.vp = vp;
        bar.querySelectorAll('[data-a^="vp-"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.a === `vp-${vp}`)));
      };
      setVp(this.getAttribute('viewport') || 'full');

      bar.addEventListener('click', async e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        if (a.startsWith('vp-')) setVp(a.slice(3));
        if (a === 'code') {
          codePane.hidden = !codePane.hidden;
          bar.querySelector('[data-a="code"]').setAttribute('aria-pressed', String(!codePane.hidden));
        }
        if (a === 'copy') {
          await DK.copy(this._code);
          DK.toast(DK.t('copied', { what: 'HTML' }));
        }
      });

      this._onMsg = ev => {
        if (ev.data?.dkPreview === this._id && !this._fixedH && ev.data.height > 40) {
          this._iframe.style.height = `${Math.min(720, Math.max(120, Math.ceil(ev.data.height) + 4))}px`;
        }
      };
      addEventListener('message', this._onMsg);
      this._onTheme = () => this._renderFrame();
      document.addEventListener('dk:theme', this._onTheme);
      this._renderFrame();
    }

    disconnectedCallback() {
      if (this._onMsg) removeEventListener('message', this._onMsg);
      if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme);
    }

    _renderFrame() {
      const vars = ['--dk-bg', '--dk-surface', '--dk-ink', '--dk-ink2', '--dk-muted', '--dk-line', '--dk-accent', '--dk-on-accent', '--dk-accent2', '--dk-ok', '--dk-warn', '--dk-bad', '--dk-ok-bg', '--dk-warn-bg', '--dk-bad-bg', '--dk-info-bg', '--dk-code', '--dk-accent-soft', '--dk-radius', '--dk-sans', '--dk-mono'];
      const cssVars = vars.map(v => { const val = DK.token(v); return val ? `${v}:${val}` : ''; }).filter(Boolean).join(';');
      const isFullDoc = /<!doctype|<html/i.test(this._code);
      const resizeHook = `<script>new ResizeObserver(()=>{parent.postMessage({dkPreview:${JSON.stringify(this._id)},height:document.documentElement.scrollHeight},'*')}).observe(document.body);</script>`;
      const doc = isFullDoc
        ? this._code.replace(/<\/body>/i, `${resizeHook}</body>`)
        : `<!doctype html><html data-theme="${DK.theme()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{${cssVars}}*{box-sizing:border-box}body{margin:0;padding:16px;font-family:var(--dk-sans,system-ui,sans-serif);background:var(--dk-bg,#fff);color:var(--dk-ink,#111);line-height:1.55}</style></head><body>${this._code}${resizeHook}</body></html>`;
      this._iframe.srcdoc = doc;
    }
  }

  DK.define('dk-preview', DkPreview, 'doc-preview');
})();
