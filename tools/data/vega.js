/* vz-vega — a Vega-Lite chart that aggregates, bins or facets raw rows; updates live on theme change.
   <vz-vega [height="280"]>
     <script type="application/json">{ "mark": "bar", "encoding": { … } }</script>
     <script type="text/csv">…</script>
   </vz-vega> */
(() => {
  class VzVega extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const [specEl, dataEl] = [...this.querySelectorAll(':scope > script')];
      let spec;
      try { spec = JSON.parse(specEl?.textContent || this.textContent); } catch (e) { return VZ.fail(this, `vz-vega: invalid JSON spec — ${e.message}`); }
      try {
        if (!spec.data && (dataEl || this.getAttribute('src'))) {
          const holder = dataEl ? Object.assign(document.createElement('div'), {}) : this;
          if (dataEl) holder.append(dataEl.cloneNode(true));
          const [head, ...rows] = await VZ.rows(holder);
          const num = v => (v !== '' && !isNaN(Number(String(v).replace(/[\s,]/g, ''))) ? Number(String(v).replace(/[\s,]/g, '')) : v);
          spec.data = { values: rows.map(r => Object.fromEntries(head.map((h, i) => [h, num(r[i])]))) };
        }
      } catch (e) { return VZ.fail(this, `vz-vega: ${e.message}`); }
      this._spec = spec;
      this._box = Object.assign(document.createElement('div'), { className: 'dvega-box' });
      this.replaceChildren(this._box);
      try {
        await VZ.lib('vega');
        await this._mount();
        this._onTheme = () => this._mount();
        document.addEventListener('vz:theme', this._onTheme);
      } catch (e) { VZ.fail(this, `vz-vega: ${e.message}`); }
    }
    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    async _mount() {
      const palette = ['--vz-accent', '--vz-accent2', '--vz-ok', '--vz-warn', '--vz-bad', '--vz-idea', '--vz-muted'].map(n => VZ.token(n)).filter(Boolean);
      const font = VZ.token('--vz-sans') || 'sans-serif';
      await vegaEmbed(this._box, { width: 'container', height: parseInt(this.getAttribute('height'), 10) || 280, ...this._spec }, {
        actions: false, renderer: 'svg', theme: VZ.isDark() ? 'dark' : undefined,
        config: {
          background: null, font, range: { category: palette }, view: { stroke: null },
          axis: { labelColor: VZ.token('--vz-ink2'), titleColor: VZ.token('--vz-ink2'), gridColor: VZ.token('--vz-line'), domainColor: VZ.token('--vz-line') },
          axisX: { labelAngle: 0, labelLimit: 160 },
          legend: { labelColor: VZ.token('--vz-ink2'), titleColor: VZ.token('--vz-ink2') },
        },
      });
    }
  }
  VZ.define('vz-vega', VzVega);
})();
