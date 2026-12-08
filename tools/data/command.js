/* dk-command — synced multi-package-manager / multi-CLI command bar with 1-click Copy and localStorage sync.
   Package manager form (auto-generates npm | pnpm | yarn | bun, synced via localStorage['dk:pm'] + dk:pm event):
     <dk-command pkg="@tannc26/docs-kit" mode="npx|add|dev|run">init demo.html</dk-command>
   Custom rows form (or Markdown ```cmd fence):
     <dk-command>
       <script type="text/plain">
         npm  | npx @tannc26/docs-kit init
         brew | brew install docs-kit
       </script>
     </dk-command>
   Supports ArrowLeft/ArrowRight/Home/End keyboard navigation and zero external dependencies. */
(() => {
  const STORE_KEY = 'dk:pm';
  const PM_ORDER = ['npm', 'pnpm', 'yarn', 'bun'];
  const ICO_TERM = '<svg class="dkcmd-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>';

  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'cmd';

  function buildPmCommands(pkg, mode = 'npx', args = '', managers = PM_ORDER) {
    const m = String(mode || 'npx').toLowerCase();
    const tail = args ? ` ${args}` : '';
    const map = m === 'add' || m === 'install'
      ? {
          npm:  `npm install ${pkg}${tail}`,
          pnpm: `pnpm add ${pkg}${tail}`,
          yarn: `yarn add ${pkg}${tail}`,
          bun:  `bun add ${pkg}${tail}`,
        }
      : m === 'dev'
      ? {
          npm:  `npm install -D ${pkg}${tail}`,
          pnpm: `pnpm add -D ${pkg}${tail}`,
          yarn: `yarn add -D ${pkg}${tail}`,
          bun:  `bun add -d ${pkg}${tail}`,
        }
      : m === 'run'
      ? {
          npm:  `npm run ${pkg}${tail}`,
          pnpm: `pnpm ${pkg}${tail}`,
          yarn: `yarn ${pkg}${tail}`,
          bun:  `bun run ${pkg}${tail}`,
        }
      : {
          npm:  `npx ${pkg}${tail}`,
          pnpm: `pnpm dlx ${pkg}${tail}`,
          yarn: `yarn dlx ${pkg}${tail}`,
          bun:  `bunx ${pkg}${tail}`,
        };

    return managers
      .map(k => String(k).trim().toLowerCase())
      .filter(k => k in map)
      .map(k => ({ id: k, label: k, cmd: map[k] }));
  }

  // Pure DSL parser (exported as DK.parseCommandDSL)
  function parseCommandDSL(text, opts = {}) {
    const raw = String(text || '').replace(/\r\n?/g, '\n');
    const lines = raw.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('//'));
    let pkg = (opts.pkg || '').trim();
    let mode = (opts.mode || '').trim().toLowerCase();
    const managers = opts.managers
      ? String(opts.managers).split(/[,\s]+/).filter(Boolean)
      : PM_ORDER;

    // 1. Custom `label | command` rows (split on FIRST `|` so shell pipes inside command stay intact)
    const pipeLines = lines.filter(l => l.includes('|'));
    if (pipeLines.length && !pkg) {
      return pipeLines.map(l => {
        const idx = l.indexOf('|');
        const label = l.slice(0, idx).trim();
        const cmd = l.slice(idx + 1).trim();
        return { id: slug(label || cmd), label: label || 'sh', cmd };
      }).filter(it => it.cmd);
    }

    // 2. Optional `pkg:` / `mode:` header directives inside DSL when pkg attr omitted
    const argLines = [];
    for (const l of lines) {
      const pm = !pkg && l.match(/^pkg\s*:\s*(.+)$/i);
      if (pm) { pkg = pm[1].trim().replace(/^["']|["']$/g, ''); continue; }
      const mm = !mode && l.match(/^mode\s*:\s*(\S+)$/i);
      if (mm) { mode = mm[1].trim().toLowerCase(); continue; }
      argLines.push(l);
    }

    if (pkg) {
      return buildPmCommands(pkg, mode || 'npx', argLines.join(' ').trim(), managers);
    }

    // 3. Plain single shell command fallback
    const plain = argLines.join('\n').trim();
    return plain ? [{ id: 'sh', label: 'sh', cmd: plain }] : [];
  }

  let uid = 0;

  class DkCommand extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;

      const script = this.querySelector(':scope > script');
      const rawText = DK.dedent(script ? script.textContent : this.textContent);
      const pkg = (this.getAttribute('pkg') || '').trim();
      const mode = (this.getAttribute('mode') || '').trim();
      const managers = this.getAttribute('managers') || '';
      const items = parseCommandDSL(rawText, { pkg, mode, managers });
      if (!items.length) return DK.fail(this, 'dk-command: needs pkg="…" or "label | command" rows');

      if (!pkg && script && rawText.includes('|')) this._raw = rawText;
      this._items = items;
      this._uid = `dkcmd-${++uid}`;
      this._sync = this.getAttribute('sync') !== 'off';

      const tabsHtml = items.length > 1
        ? `<div class="dkcmd-tabs" role="tablist" aria-label="Command variant">`
          + items.map((it, i) =>
              `<button type="button" class="dkcmd-tab${i === 0 ? ' on' : ''}" role="tab" id="${this._uid}-t${i}" aria-controls="${this._uid}-p" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}">${DK.esc(it.label)}</button>`
            ).join('')
          + `</div>`
        : `<span class="dkcmd-single">${DK.esc(items[0].label)}</span>`;

      const copyBtnHtml = typeof DK.button === 'function'
        ? DK.button('copy', 'copy', DK.t('copy'), { sm: true, cls: 'dkcmd-copy' })
        : `<button type="button" class="dk-btn sm dkcmd-copy" data-a="copy">Copy</button>`;

      this.innerHTML = `<div class="dkcmd-card">`
        + `<div class="dkcmd-bar">${ICO_TERM}${tabsHtml}<span class="dkcmd-sp"></span>${copyBtnHtml}</div>`
        + `<div class="dkcmd-body" role="tabpanel" id="${this._uid}-p" aria-labelledby="${this._uid}-t0">`
        + `<span class="dkcmd-prompt" aria-hidden="true">$</span>`
        + `<code class="dkcmd-code"></code>`
        + `</div></div>`;

      this._tabs = [...this.querySelectorAll('.dkcmd-tab')];
      this._codeEl = this.querySelector('.dkcmd-code');
      this._panelEl = this.querySelector('.dkcmd-body');
      this._copyBtn = this.querySelector('.dkcmd-copy');

      // Initial selection from localStorage['dk:pm'] if matching
      let initial = 0;
      if (this._sync && items.length > 1) {
        try {
          const saved = localStorage.getItem(STORE_KEY);
          if (saved) {
            const idx = this._indexFor(saved);
            if (idx >= 0) initial = idx;
          }
        } catch {}
      }
      this.select(initial, { broadcast: false });

      this.querySelector('.dkcmd-tabs')?.addEventListener('click', e => {
        const b = e.target.closest('.dkcmd-tab');
        if (b) this.select(+b.dataset.i, { broadcast: true });
      });

      this.querySelector('.dkcmd-tabs')?.addEventListener('keydown', e => {
        if (!e.target.closest('.dkcmd-tab') || !this._tabs.length) return;
        let next = null;
        if (e.key === 'ArrowRight') next = (this.current + 1) % this._tabs.length;
        else if (e.key === 'ArrowLeft') next = (this.current - 1 + this._tabs.length) % this._tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = this._tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        this.select(next, { broadcast: true });
        this._tabs[next].focus();
      });

      let copyTimer = null;
      this._copyBtn?.addEventListener('click', async () => {
        const item = this._items[this.current];
        if (!item) return;
        const ok = await DK.copy(item.cmd);
        DK.toast(ok ? DK.t('copied', { what: item.label }) : DK.t('copyFailed'));
        if (!ok) return;
        this._copyBtn.classList.add('is-copied');
        const lbl = this._copyBtn.querySelector('span');
        if (lbl) lbl.textContent = 'Copied';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          this._copyBtn?.classList.remove('is-copied');
          if (lbl) lbl.textContent = DK.t('copy');
        }, 1600);
      });

      if (this._sync && items.length > 1) {
        this._onSync = e => {
          if (e.detail?.source === this || !e.detail?.pm) return;
          const idx = this._indexFor(e.detail.pm);
          if (idx >= 0 && idx !== this.current) this.select(idx, { broadcast: false });
        };
        this._onStorage = e => {
          if (e.key !== STORE_KEY || !e.newValue) return;
          const idx = this._indexFor(e.newValue);
          if (idx >= 0 && idx !== this.current) this.select(idx, { broadcast: false });
        };
        document.addEventListener('dk:pm', this._onSync);
        window.addEventListener('storage', this._onStorage);
      }
    }

    disconnectedCallback() {
      if (this._onSync) document.removeEventListener('dk:pm', this._onSync);
      if (this._onStorage) window.removeEventListener('storage', this._onStorage);
    }

    _indexFor(pm) {
      const low = String(pm || '').toLowerCase();
      return this._items.findIndex(it => it.id === low || it.label.toLowerCase() === low);
    }

    select(i, { broadcast = true } = {}) {
      const idx = Math.max(0, Math.min(this._items.length - 1, i));
      this.current = idx;
      const item = this._items[idx];
      this._activeCmd = item.cmd;
      this._codeEl.textContent = item.cmd;
      this._tabs.forEach((b, k) => {
        b.classList.toggle('on', k === idx);
        b.setAttribute('aria-selected', String(k === idx));
        b.tabIndex = k === idx ? 0 : -1;
      });
      if (this._tabs[idx] && this._panelEl) {
        this._panelEl.setAttribute('aria-labelledby', this._tabs[idx].id);
      }
      if (broadcast && this._sync) {
        if (!document.documentElement.hasAttribute('data-no-persist')) {
          try { localStorage.setItem(STORE_KEY, item.id); } catch {}
        }
        document.dispatchEvent(new CustomEvent('dk:pm', { detail: { pm: item.id, source: this } }));
      }
    }
  }

  DK.parseCommandDSL = parseCommandDSL;
  DK.define('dk-command', DkCommand, 'doc-command');
})();
