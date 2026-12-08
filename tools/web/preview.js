/* vz-preview — isolated HTML/CSS/JS live web sandbox inside an iframe with responsive viewport toggles & code view.
   <vz-preview [title="Interactive card"] [height="320"] [editable]>
     <template>
       <style>.box{padding:1rem;border-radius:12px;background:var(--vz-accent-soft)}</style>
       <div class="box">Any HTML, CSS or JS runs here with ZERO style conflict!</div>
     </template>
   </vz-preview>
   In Markdown: ```preview editable title="Live demo". Auto-syncs host theme tokens into the sandbox. */
(() => {
  let seq = 0;

  class VzPreview extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const { text } = VZ.payload(this);
      this._code = text;
      this._id = `vzpv-${++seq}`;
      const title = this.getAttribute('title') || '';
      const editable = this.hasAttribute('editable');
      const fixedH = parseInt(this.getAttribute('height'), 10) || 0;

      const bar = document.createElement('div');
      bar.className = 'vzpv-bar';
      bar.innerHTML = `<div class="vzpv-dots"><i></i><i></i><i></i></div>`
        + (title ? `<span class="vzpv-title">${VZ.esc(title)}</span>` : '')
        + `<span class="sp"></span>`
        + `<div class="vzpv-seg" role="group" aria-label="Viewport">`
        + VZ.button('vp-full', 'monitor', 'Desktop', { iconOnly: true, sm: true })
        + VZ.button('vp-tablet', 'tablet', 'Tablet', { iconOnly: true, sm: true })
        + VZ.button('vp-mobile', 'phone', 'Mobile', { iconOnly: true, sm: true })
        + `</div>`
        + VZ.button('code', 'code', editable ? VZ.t('edit') : VZ.t('code'), { sm: true })
        + VZ.button('copy', 'copy', VZ.t('copy'), { iconOnly: true, sm: true });

      const body = document.createElement('div');
      body.className = 'vzpv-body';
      const frameWrap = document.createElement('div');
      frameWrap.className = 'vzpv-stage';
      const iframe = document.createElement('iframe');
      iframe.className = 'vzpv-frame';
      iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
      iframe.setAttribute('title', title || 'Live web preview');
      if (fixedH) iframe.style.height = `${fixedH}px`;
      frameWrap.append(iframe);

      const codePane = document.createElement('div');
      codePane.className = 'vzpv-code';
      codePane.hidden = true;
      if (editable) {
        const ta = document.createElement('textarea');
        ta.className = 'vzpv-editor';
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
        codePane.innerHTML = `<pre><code>${VZ.esc(this._code)}</code></pre>`;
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
          await VZ.copy(this._code);
          VZ.toast(VZ.t('copied', { what: 'HTML' }));
        }
      });

      this._onMsg = ev => {
        if (ev.data?.vzPreview === this._id && !this._fixedH && ev.data.height > 40) {
          this._iframe.style.height = `${Math.min(720, Math.max(120, Math.ceil(ev.data.height) + 4))}px`;
        }
      };
      addEventListener('message', this._onMsg);
      this._onTheme = () => this._renderFrame();
      document.addEventListener('vz:theme', this._onTheme);
      this._renderFrame();
    }

    disconnectedCallback() {
      if (this._onMsg) removeEventListener('message', this._onMsg);
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
    }

    _renderFrame() {
      const vars = ['--vz-bg', '--vz-surface', '--vz-ink', '--vz-ink2', '--vz-muted', '--vz-line', '--vz-accent', '--vz-on-accent', '--vz-accent2', '--vz-ok', '--vz-warn', '--vz-bad', '--vz-ok-bg', '--vz-warn-bg', '--vz-bad-bg', '--vz-info-bg', '--vz-code', '--vz-accent-soft', '--vz-radius', '--vz-sans', '--vz-mono'];
      const cssVars = vars.map(v => { const val = VZ.token(v); return val ? `${v}:${val}` : ''; }).filter(Boolean).join(';');
      const isFullDoc = /<!doctype|<html/i.test(this._code);
      const resizeHook = `<script>new ResizeObserver(()=>{parent.postMessage({vzPreview:${JSON.stringify(this._id)},height:document.documentElement.scrollHeight},'*')}).observe(document.body);</script>`;
      const doc = isFullDoc
        ? this._code.replace(/<\/body>/i, `${resizeHook}</body>`)
        : `<!doctype html><html data-theme="${VZ.theme()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{${cssVars}}*{box-sizing:border-box}body{margin:0;padding:16px;font-family:var(--vz-sans,system-ui,sans-serif);background:var(--vz-bg,#fff);color:var(--vz-ink,#111);line-height:1.55}</style></head><body>${this._code}${resizeHook}</body></html>`;
      this._iframe.srcdoc = doc;
    }
  }

  VZ.define('vz-preview', VzPreview);
})();
