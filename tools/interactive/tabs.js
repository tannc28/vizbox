/* dk-tabs — several views in one place, one tab each, with optional cross-group localStorage sync.
   <dk-tabs [selected="0"] [sync="pkg"]> <section data-tab="Overview">…</section> <section data-tab="SQL">…</section> </dk-tabs>
   Inactive panels are moved off-screen instead of display:none, because Mermaid and the wide table
   measure their content while drawing and would lay out wrongly inside a hidden element.
   Pass sync="key" to synchronize matching tab labels across multiple <dk-tabs sync="key"> groups (and persist via localStorage). */
(() => {
  let uid = 0;

  class DocTabs extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const panels = [...this.children].filter(c => c.tagName === 'SECTION');
      if (!panels.length) return DK.fail(this, 'dk-tabs: needs <section data-tab="…"> children');
      const id = `dtab${++uid}`;
      const list = Object.assign(document.createElement('div'), { className: 'dt-list' });
      list.setAttribute('role', 'tablist');
      this.panels = panels;
      this.tabs = panels.map((p, i) => {
        p.id ||= `${id}-p${i}`;
        p.classList.add('dt-panel');
        p.setAttribute('role', 'tabpanel');
        const t = Object.assign(document.createElement('button'), { type: 'button', className: 'dt-tab', id: `${id}-t${i}`, textContent: p.dataset.tab || `Tab ${i + 1}` });
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-controls', p.id);
        p.setAttribute('aria-labelledby', t.id);
        t.addEventListener('click', () => this.select(i));
        list.append(t);
        return t;
      });
      list.addEventListener('keydown', e => {
        let i = null;
        if (e.key === 'ArrowRight') i = (this.current + 1) % panels.length;
        else if (e.key === 'ArrowLeft') i = (this.current - 1 + panels.length) % panels.length;
        else if (e.key === 'Home') i = 0;
        else if (e.key === 'End') i = panels.length - 1;
        if (i === null) return;
        this.select(i);
        this.tabs[i].focus();
        e.preventDefault();
      });
      this.prepend(list);

      this._syncKey = (this.getAttribute('sync') || '').trim();
      let initial = Math.min(Math.max(0, parseInt(this.getAttribute('selected'), 10) || 0), panels.length - 1);
      if (this._syncKey) {
        try {
          const saved = localStorage.getItem(`dk:tabs:${this._syncKey}`);
          if (saved != null) {
            const idx = this._indexForValue(saved);
            if (idx >= 0) initial = idx;
          }
        } catch {}
        this._onSync = e => {
          if (e.detail.source === this || e.detail.key !== this._syncKey) return;
          const idx = this._indexForValue(e.detail.value);
          if (idx >= 0 && idx !== this.current) this.select(idx, { broadcast: false });
        };
        this._onStorage = e => {
          if (e.key !== `dk:tabs:${this._syncKey}` || e.newValue == null) return;
          const idx = this._indexForValue(e.newValue);
          if (idx >= 0 && idx !== this.current) this.select(idx, { broadcast: false });
        };
        document.addEventListener('dk:tabs-sync', this._onSync);
        window.addEventListener('storage', this._onStorage);
      }
      this.select(initial, { broadcast: false });
    }

    disconnectedCallback() {
      if (this._onSync) document.removeEventListener('dk:tabs-sync', this._onSync);
      if (this._onStorage) window.removeEventListener('storage', this._onStorage);
    }

    _valueAt(i) {
      const p = this.panels[i];
      return p?.dataset.value || p?.dataset.tab || String(i);
    }

    _indexForValue(val) {
      const s = String(val);
      let idx = this.panels.findIndex((_, i) => this._valueAt(i) === s);
      if (idx < 0) {
        const low = s.toLowerCase();
        idx = this.panels.findIndex((_, i) => this._valueAt(i).toLowerCase() === low);
      }
      return idx;
    }

    select(i, { broadcast = true } = {}) {
      this.current = i;
      this.tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      this.panels.forEach((p, k) => p.classList.toggle('dt-off', k !== i));
      if (broadcast && this._syncKey) {
        const value = this._valueAt(i);
        if (!document.documentElement.hasAttribute('data-no-persist')) {
          try { localStorage.setItem(`dk:tabs:${this._syncKey}`, value); } catch {}
        }
        document.dispatchEvent(new CustomEvent('dk:tabs-sync', { detail: { key: this._syncKey, value, source: this } }));
      }
    }
  }

  DK.define('dk-tabs', DocTabs, 'doc-tabs');
})();
