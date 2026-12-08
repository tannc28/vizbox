/* vz-icon — lightweight SVG icon from the built-in pack, with automatic fallback to full Lucide.
   <vz-icon name="database" [size="1.2em"] [tone="accent|ok|warn|bad|muted"]></vz-icon>
   Common icons (~170) render from the tiny icons-pack (~29 KB) or custom VZ.registerIcon() entries; any other
   Lucide icon name transparently falls back to vendor/lucide. */
(() => {
  class VzIcon extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const name = (this.getAttribute('name') || '').trim();
      if (!name) return console.warn('[vz] vz-icon without name');
      this.setAttribute('aria-hidden', 'true');
      const size = this.getAttribute('size');
      if (size) this.style.fontSize = size;
      const tone = this.getAttribute('tone');
      if (tone) this.style.color = `var(--vz-${tone === 'info' ? 'accent2' : tone})`;

      const body = VZ.icons[name] || (window.VZ_ICONS && window.VZ_ICONS[name]);
      if (body) {
        this.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
        return;
      }
      // Fallback to full Lucide library only for icons outside the curated pack
      this.innerHTML = `<i data-lucide="${VZ.esc(name)}"></i>`;
      try {
        await VZ.lib('lucide');
        lucide.createIcons({ icons: lucide.icons, nameAttr: 'data-lucide', root: this });
      } catch (e) { console.error('[vz] vz-icon', e); }
    }
  }
  VZ.define('vz-icon', VzIcon);
})();
