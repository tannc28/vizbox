/* dk-chart — interactive chart from CSV + type or any Apache ECharts option; updates live on theme changes.
   <dk-chart type="bar|hbar|line|area|scatter|pie|donut" [stack] [title="…"] [height="320"] [exportable]>
     <script type="text/csv">Hour,Orders,Failed\n08,40,1\n09,96,2</script>
   </dk-chart>
   Also accepts full ECharts JSON options (or <script type="text/x-echarts">). Supports live re-render on dk:theme
   and reactive updates via el.setData(rows) / el.setOption(opt). */
(() => {
  const num = v => { const n = parseFloat(String(v).replace(/[\s,%]/g, '')); return Number.isFinite(n) ? n : null; };

  function shortOption(type, rows, el) {
    const [head, ...body] = rows;
    const title = el.getAttribute('title');
    const base = { tooltip: { trigger: type === 'pie' || type === 'donut' ? 'item' : 'axis' }, ...(title ? { title: { text: title, left: 'center', textStyle: { fontSize: 14 } } } : {}) };
    if (type === 'pie' || type === 'donut') {
      return {
        ...base, legend: { top: title ? 34 : 0, type: 'scroll' },
        series: [{ type: 'pie', radius: type === 'donut' ? ['45%', '70%'] : '70%', top: title ? 40 : 24, data: body.map(r => ({ name: r[0], value: num(r[1]) })) }],
      };
    }
    const kind = { hbar: 'bar', area: 'line' }[type] || type;
    const cats = body.map(r => r[0]);
    const series = head.slice(1).map((name, i) => ({
      name, type: kind, data: body.map(r => num(r[i + 1])),
      ...(type === 'area' ? { areaStyle: { opacity: 0.25 } } : {}),
      ...(kind === 'line' ? { smooth: true, showSymbol: body.length <= 24 } : {}),
      ...(el.hasAttribute('stack') ? { stack: 'total' } : {}),
    }));
    const catAxis = { type: 'category', data: cats }, valAxis = { type: 'value' };
    return {
      ...base, legend: series.length > 1 ? { top: title ? 34 : 0 } : undefined,
      grid: { left: 8, right: 16, top: (title ? 38 : 0) + (series.length > 1 ? 32 : 16), bottom: 8, containLabel: true },
      xAxis: type === 'hbar' ? valAxis : catAxis,
      yAxis: type === 'hbar' ? { ...catAxis, inverse: true } : valAxis,
      series,
    };
  }

  class DkChart extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const type = this.getAttribute('type');
      try {
        if (type) this._option = shortOption(type, await DK.rows(this), this);
        else {
          const { text, type: mime } = DK.payload(this);
          this._option = mime === 'text/x-echarts' ? new Function(`return (${text});`)() : JSON.parse(text);
        }
      } catch (e) {
        return DK.fail(this, `dk-chart: cannot read ${type ? 'data' : 'option'} — ${e.message}`);
      }
      this._box = Object.assign(document.createElement('div'), { className: 'dchart-box' });
      this._box.style.height = `${parseInt(this.getAttribute('height'), 10) || 320}px`;
      this.replaceChildren(this._box);
      try {
        await DK.lib('echarts');
        this._mount();
        this._ro = new ResizeObserver(() => this.chart?.resize());
        this._ro.observe(this._box);
        this._onTheme = () => this._mount();
        document.addEventListener('dk:theme', this._onTheme);
        if (this.hasAttribute('exportable')) {
          DK.attachExportBar(this, () => this._box.querySelector('svg'), { filename: 'chart.svg', lightbox: false });
        }
      } catch (e) { DK.fail(this, `dk-chart: ${e.message}`); }
    }

    disconnectedCallback() {
      this._ro?.disconnect();
      if (this._onTheme) document.removeEventListener('dk:theme', this._onTheme);
      this.chart?.dispose();
    }

    _mount() {
      this.chart?.dispose();
      const chart = echarts.init(this._box, DK.isDark() ? 'dark' : null, { renderer: 'svg' });
      const palette = ['--dk-accent', '--dk-accent2', '--dk-ok', '--dk-warn', '--dk-bad', '--dk-idea', '--dk-muted'].map(n => DK.token(n)).filter(Boolean);
      const opt = {
        backgroundColor: 'transparent',
        textStyle: { fontFamily: DK.token('--dk-sans') || 'sans-serif' },
        color: palette,
        ...(DK.config.echarts || {}),
        ...this._option,
      };
      if (opt.legend && !Array.isArray(opt.legend) && opt.legend.top === undefined && opt.legend.bottom === undefined) {
        opt.legend = { top: 0, ...opt.legend };
      }
      chart.setOption(opt);
      this.chart = chart;
    }

    setOption(opt) { this._option = opt; if (this.chart) this._mount(); }
    setData(rowsData) {
      const type = this.getAttribute('type') || 'bar';
      this._option = shortOption(type, rowsData, this);
      if (this.chart) this._mount();
    }
  }
  DK.define('dk-chart', DkChart, 'doc-chart');
})();
