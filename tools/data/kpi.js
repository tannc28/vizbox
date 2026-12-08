/* vz-kpi — headless-safe metric strip with inline SVG sparklines and semantic delta pills.
   <vz-kpi [cols="3"] [compact]>
     <script type="text/plain">
       p95 checkout | 42 ms   | -98% ok   | 48,310,2840,1920,95,42
       Error rate   | 0.1%    | -6.1pp ok | 0.1,0.4,6.2,3.8,0.2,0.1
       Lost orders  | 0       | 0%        | 0,0,0,0,0,0
     </script>
   </vz-kpi>
   In Markdown: ```kpi fence. Zero external dependencies: renders smooth inline SVG sparklines
   with subtle area fill, tabular-nums values, and ok/warn/bad/info delta pills. */
(() => {
  const TONES = new Set(['ok', 'warn', 'bad', 'info', 'neutral']);
  let uid = 0;

  // ---------- Pure DSL Parser (exported as VZ.parseKpiDSL) ----------
  function parseDeltaCell(rawCell) {
    const s = String(rawCell || '').trim();
    if (!s) return { delta: '', tone: 'neutral' };

    // Bracketed tone: "-98% [ok]" or "[warn]"
    const bm = s.match(/^(.*?)\s*\[(ok|warn|bad|info|neutral)\]\s*$/i);
    if (bm) return { delta: bm[1].trim(), tone: bm[2].toLowerCase() };

    // Bare tone word: "ok" | "warn" | "bad" | "info"
    if (TONES.has(s.toLowerCase())) return { delta: '', tone: s.toLowerCase() };

    // Trailing tone word: "-98% ok", "-6.1pp ok", "+420ms bad"
    const tm = s.match(/^(.+?)\s+(ok|warn|bad|info|neutral)$/i);
    if (tm) return { delta: tm[1].trim(), tone: tm[2].toLowerCase() };

    return { delta: s, tone: 'neutral' };
  }

  function parseSeriesCell(rawCell) {
    const s = String(rawCell || '').trim();
    if (!s) return [];
    const nums = s.split(/[\s,;]+/).map(v => Number(v.trim())).filter(Number.isFinite);
    return nums;
  }

  function parseKpiDSL(text) {
    const items = [];
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      const parts = line.split('|').map(p => p.trim());
      if (parts.length < 2) continue;

      const label = parts[0];
      const value = parts[1];
      const { delta, tone } = parseDeltaCell(parts[2] || '');
      const series = parseSeriesCell(parts[3] || '');
      const sub = parts[4] || '';

      items.push({ label, value, delta, tone, series, sub });
    }
    return items;
  }

  // ---------- Pure Smooth Inline SVG Sparkline Generator ----------
  function buildSparklineSVG(series, tone) {
    if (!Array.isArray(series) || series.length < 2) return '';
    const W = 88, H = 26, padX = 2.5, padY = 3.5;
    const min = Math.min(...series);
    const max = Math.max(...series);
    const span = max - min;
    const n = series.length;

    const pts = series.map((v, i) => ({
      x: padX + (i / (n - 1)) * (W - 2 * padX),
      y: span === 0 ? H * 0.62 : (H - padY) - ((v - min) / span) * (H - 2 * padY),
    }));

    // Smooth cubic Bezier path with clamped control-point slopes (prevents overshoot on flat runs)
    const clampY = y => Math.max(padY, Math.min(H - padY, y));
    let lineD = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);
      lineD += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }

    const last = pts[pts.length - 1];
    const first = pts[0];
    const areaD = `${lineD} L${last.x.toFixed(1)},${H} L${first.x.toFixed(1)},${H} Z`;
    const gid = `vzkpig${++uid}`;
    const sparkTone = tone === 'neutral' ? (span === 0 ? 'muted' : 'info') : tone;
    const tip = `Min ${min} · Max ${max} · Latest ${series[series.length - 1]}`;

    return `<svg class="vzkpi-spark t-${sparkTone}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${VZ.esc(tip)}">`
      + `<title>${VZ.esc(tip)}</title>`
      + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`
      + `<stop offset="0%" stop-color="currentColor" stop-opacity="0.22"/>`
      + `<stop offset="100%" stop-color="currentColor" stop-opacity="0"/>`
      + `</linearGradient></defs>`
      + `<path class="vzkpi-area" d="${areaD}" fill="url(#${gid})"/>`
      + `<path class="vzkpi-line" d="${lineD}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<circle class="vzkpi-dot" cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="2.2" fill="currentColor"/>`
      + `</svg>`;
  }

  class VzKpi extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let raw = '';
      try { raw = VZ.payload(this).text; } catch (e) { return VZ.fail(this, `vz-kpi: ${e.message}`); }
      this._raw = raw;

      const items = parseKpiDSL(raw);
      if (!items.length) return VZ.fail(this, 'vz-kpi: needs lines formatted as "Label | Value | Delta [ok|warn|bad] | n1,n2,..."');
      this._items = items;

      const cols = parseInt(this.getAttribute('cols'), 10);
      const gridStyle = Number.isFinite(cols) && cols > 0 ? ` style="--vzkpi-cols:${cols}"` : '';

      const html = items.map(it => {
        const deltaHtml = it.delta
          ? `<span class="vzkpi-delta t-${it.tone}">${VZ.esc(it.delta)}</span>`
          : '';
        const sparkHtml = buildSparklineSVG(it.series, it.tone);
        const subHtml = it.sub ? `<div class="vzkpi-sub">${VZ.esc(it.sub)}</div>` : '';
        return `<div class="vzkpi-cell t-${it.tone}">`
          + `<div class="vzkpi-top"><span class="vzkpi-lbl">${VZ.esc(it.label)}</span>${deltaHtml}</div>`
          + `<div class="vzkpi-mid"><span class="vzkpi-val">${VZ.esc(it.value)}</span>${sparkHtml}</div>`
          + `${subHtml}</div>`;
      }).join('');

      this.innerHTML = `<div class="vzkpi-strip${cols > 0 ? ' has-cols' : ''}"${gridStyle}>${html}</div>`;
    }
  }

  VZ.parseKpiDSL = parseKpiDSL;
  VZ.define('vz-kpi', VzKpi);
})();
