/* vz-math — a LaTeX formula, inline or as a block.
   <vz-math>\frac{a}{b}</vz-math> inline, or <vz-math display>…</vz-math> as a centred block. KaTeX syntax.
   The page must start with <!doctype html> (KaTeX refuses quirks mode). */
(() => {
  class VzMath extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const tex = this.textContent.trim();
      try { await VZ.lib('katex'); } catch (e) { return VZ.fail(this, `vz-math: ${e.message}`); }
      // throwOnError:false renders the faulty part in red inside the formula instead of throwing
      katex.render(tex, this, { displayMode: this.hasAttribute('display'), throwOnError: false });
    }
  }

  VZ.define('vz-math', VzMath);
})();
