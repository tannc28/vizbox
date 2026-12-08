/* vz-chart — interactive chart from CSV + type or any Apache ECharts option; updates live on theme changes.
   <vz-chart type="bar|hbar|line|area|scatter|pie|donut" [stack] [title="…"] [height="250"] [exportable]>
     <script type="text/csv">Hour,Orders,Failed\n08,40,1\n09,96,2</script>
   </vz-chart>
   Also accepts full ECharts JSON options (or <script type="text/x-echarts">). Supports live re-render on vz:theme
   and reactive updates via el.setData(rows) / el.setOption(opt). */
(() => {
  const num = v => { const n = parseFloat(String(v).replace(/[\s,%]/g, '')); return Number.isFinite(n) ? n : null; };

  function shortOption(type, rows, el) {
    const [head, ...body] = rows;
    const title = el.getAttribute('title');
    const ink = VZ.token('--vz-ink') || '#111110';
    const muted = VZ.token('--vz-muted') || '#767670';
    const line = VZ.token('--vz-line') || '#e7e7e3';
    const bg = VZ.token('--vz-bg') || '#ffffff';
    const base = {
      tooltip: {
        trigger: type === 'pie' || type === 'donut' ? 'item' : 'axis',
        backgroundColor: VZ.token('--vz-surface-2') || bg,
        borderColor: line,
        borderWidth: 1,
        textStyle: { color: ink, fontSize: 12.5 },
        extraCssText: 'box-shadow:0 6px 20px rgba(0,0,0,.08);border-radius:8px;',
      },
      ...(title ? { title: { text: title, left: 0, top: 0, textStyle: { fontSize: 13.5, fontWeight: 620, color: ink } } } : {}),
    };
    if (type === 'pie' || type === 'donut') {
      return {
        ...base,
        legend: { right: 0, top: 0, type: 'scroll', icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { color: muted, fontSize: 12 } },
        series: [{
          type: 'pie', radius: type === 'donut' ? ['48%', '72%'] : '70%', center: ['50%', title ? '56%' : '52%'],
          itemStyle: { borderColor: bg, borderWidth: 2, borderRadius: 4 },
          label: { color: ink, fontSize: 12 },
          data: body.map(r => ({ name: r[0], value: num(r[1]) })),
        }],
      };
    }
    const kind = { hbar: 'bar', area: 'line' }[type] || type;
    const cats = body.map(r => r[0]);
    const series = head.slice(1).map((name, i) => ({
      name, type: kind, data: body.map(r => num(r[i + 1])),
      ...(kind === 'line' ? {
        smooth: 0.28,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: body.length <= 16,
        lineStyle: { width: 2.2 },
        itemStyle: { borderColor: bg, borderWidth: 1.5 },
        areaStyle: type === 'area' ? { opacity: 0.22 } : { opacity: i === 0 ? 0.08 : 0.04 },
      } : {}),
      ...(kind === 'bar' ? {
        barMaxWidth: 32,
        itemStyle: { borderRadius: type === 'hbar' ? [0, 4, 4, 0] : [4, 4, 0, 0] },
      } : {}),
      ...(el.hasAttribute('stack') ? { stack: 'total' } : {}),
    }));
    const catAxis = {
      type: 'category', data: cats,
      axisLine: { lineStyle: { color: line } },
      axisTick: { show: false },
      axisLabel: { color: muted, fontSize: 11.5, margin: 10 },
    };
    const valAxis = {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: muted, fontSize: 11.5 },
      splitLine: { lineStyle: { color: line, type: 'dashed' } },
    };
    const hasTopBar = Boolean(title) || series.length > 1;
    return {
      ...base,
      legend: series.length > 1 ? {
        right: 0, top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14,
        textStyle: { color: muted, fontSize: 12 },
      } : undefined,
      grid: { left: 4, right: 12, top: hasTopBar ? 42 : 14, bottom: 4, containLabel: true },
      xAxis: type === 'hbar' ? valAxis : catAxis,
      yAxis: type === 'hbar' ? { ...catAxis, inverse: true } : valAxis,
      series,
    };
  }

  class VzChart extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const type = this.getAttribute('type');
      this._type = type;
      try {
        if (type) this._rows = await VZ.rows(this);
        else {
          const { text, type: mime } = VZ.payload(this);
          this._rawOpt = mime === 'text/x-echarts' ? new Function(`return (${text});`)() : JSON.parse(text);
        }
      } catch (e) {
        return VZ.fail(this, `vz-chart: cannot read ${type ? 'data' : 'option'} — ${e.message}`);
      }
      this._box = Object.assign(document.createElement('div'), { className: 'dchart-box' });
      this._box.style.height = `${parseInt(this.getAttribute('height'), 10) || 215}px`;
      this.replaceChildren(this._box);
      try {
        await VZ.lib('echarts');
        this._mount();
        this._ro = new ResizeObserver(() => this.chart?.resize());
        this._ro.observe(this._box);
        this._onTheme = () => this._mount();
        document.addEventListener('vz:theme', this._onTheme);
        if (this.hasAttribute('exportable')) {
          VZ.attachExportBar(this, () => this._box.querySelector('svg'), { filename: 'chart.svg', lightbox: false });
        }
      } catch (e) { VZ.fail(this, `vz-chart: ${e.message}`); }
    }

    disconnectedCallback() {
      this._ro?.disconnect();
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
      this.chart?.dispose();
    }

    _mount() {
      this.chart?.dispose();
      const chart = echarts.init(this._box, VZ.isDark() ? 'dark' : null, { renderer: 'svg' });
      const palette = ['--vz-accent', '--vz-accent2', '--vz-warn', '--vz-bad', '--vz-idea', '--vz-ok', '--vz-muted'].map(n => VZ.token(n)).filter(Boolean);
      const option = this._type && this._rows ? shortOption(this._type, this._rows, this) : this._rawOpt;
      const opt = {
        backgroundColor: 'transparent',
        textStyle: { fontFamily: VZ.token('--vz-sans') || 'sans-serif' },
        color: palette,
        ...(VZ.config.echarts || {}),
        ...option,
      };
      if (opt.legend && !Array.isArray(opt.legend) && opt.legend.top === undefined && opt.legend.bottom === undefined) {
        opt.legend = { top: 0, ...opt.legend };
      }
      chart.setOption(opt);
      this.chart = chart;
    }

    setOption(opt) { this._type = null; this._rawOpt = opt; if (this.chart) this._mount(); }
    setData(rowsData) {
      this._type = this._type || this.getAttribute('type') || 'bar';
      this._rows = rowsData;
      if (this.chart) this._mount();
    }
  }
  VZ.define('vz-chart', VzChart);
})();
