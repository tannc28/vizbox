/* dk-icon — lightweight SVG icon from the built-in pack, with automatic fallback to full Lucide.
   <dk-icon name="database" [size="1.2em"] [tone="accent|ok|warn|bad|muted"]></dk-icon>
   Common icons (~170) render from the tiny icons-pack (~29 KB) or custom DK.registerIcon() entries; any other
   Lucide icon name transparently falls back to vendor/lucide. */
(() => {
  class DkIcon extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const name = (this.getAttribute('name') || '').trim();
      if (!name) return console.warn('[dk] dk-icon without name');
      this.setAttribute('aria-hidden', 'true');
      const size = this.getAttribute('size');
      if (size) this.style.fontSize = size;
      const tone = this.getAttribute('tone');
      if (tone) this.style.color = `var(--dk-${tone === 'info' ? 'accent2' : tone})`;

      const body = DK.icons[name] || (window.DK_ICONS && window.DK_ICONS[name]);
      if (body) {
        this.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
        return;
      }
      // Fallback to full Lucide library only for icons outside the curated pack
      this.innerHTML = `<i data-lucide="${DK.esc(name)}"></i>`;
      try {
        await DK.lib('lucide');
        lucide.createIcons({ icons: lucide.icons, nameAttr: 'data-lucide', root: this });
      } catch (e) { console.error('[dk] dk-icon', e); }
    }
  }
  DK.define('dk-icon', DkIcon, 'doc-icon');
})();
