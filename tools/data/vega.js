/* dk-vega — a Vega-Lite chart that aggregates, bins or facets raw rows; updates live on theme change.
   <dk-vega [height="280"]>
     <script type="application/json">{ "mark": "bar", "encoding": { … } }</script>
     <script type="text/csv">…</script>
   </dk-vega> */
(() => {
  class DkVega extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const [specEl, dataEl] = [...this.querySelectorAll(':scope > script')];
      let spec;
      try { spec = JSON.parse(specEl?.textContent || this.textContent); } catch (e) { return DK.fail(this, `dk-vega: invalid JSON spec — ${e.message}`); }
      try {
        if (!spec.data && (dataEl || this.getAttribute('src'))) {
          const holder = dataEl ? Object.assign(document.createElement('div'), {}) : this;
          if (dataEl) holder.append(dataEl.cloneNode(true));
          const [head, ...rows] = await DK.rows(holder);
          const num = v => (v !== '' && !isNaN(Number(String(v).replace(/[\s,]/g, ''))) ? Number(String(v).replace(/[\s,]/g, '')) : v);
          spec.data = { values: rows.map(r => Object.fromEntries(head.map((h, i) => [h, num(r[i])]))) };
        }
      } catch (e) { return DK.fail(this, `dk-vega: ${e.message}`); }
      this._spec = spec;
      this._box = Object.assign(document.createElement('div'), { className: 'dvega-box' });
      this.replaceChildren(this._box);
      try {
        await DK.lib('vega');
        await this._mount();
        this._onTheme = () => this._mount();
        document.addEventListener('dk:theme', this._onTheme);
      } catch (e) { DK.fail(this, `dk-vega: ${e.message}`); }
    }
    disconnectedCallback() { if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme); }
    async _mount() {
      const palette = ['--dk-accent', '--dk-accent2', '--dk-ok', '--dk-warn', '--dk-bad', '--dk-idea', '--dk-muted'].map(n => DK.token(n)).filter(Boolean);
      const font = DK.token('--dk-sans') || 'sans-serif';
      await vegaEmbed(this._box, { width: 'container', height: parseInt(this.getAttribute('height'), 10) || 280, ...this._spec }, {
        actions: false, renderer: 'svg', theme: DK.isDark() ? 'dark' : undefined,
        config: {
          background: null, font, range: { category: palette }, view: { stroke: null },
          axis: { labelColor: DK.token('--dk-ink2'), titleColor: DK.token('--dk-ink2'), gridColor: DK.token('--dk-line'), domainColor: DK.token('--dk-line') },
          axisX: { labelAngle: 0, labelLimit: 160 },
          legend: { labelColor: DK.token('--dk-ink2'), titleColor: DK.token('--dk-ink2') },
        },
      });
    }
  }
  DK.define('dk-vega', DkVega, 'doc-vega');
})();
