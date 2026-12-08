/* vz-gantt — zero-dependency SVG project roadmap, sprint & release Gantt chart.
   <vz-gantt [title="…"] [today="2026-12-10"] [exportable]>
     <script type="text/plain">
       today: 2026-12-10
       group Phase 1 · Core
         Rebrand VizBox | 2026-12-01..2026-12-06 | 100% | ok
         CLI + MCP      | 2026-12-04..2026-12-08 | 100% | accent
       group Phase 2 · Launch
         Publish v0.1   | 2026-12-09..2026-12-12 | 40%  | info | npm
         Go-Live        | 2026-12-12 | milestone | warn
     </script>
   </vz-gantt>
   In Markdown: ```gantt [exportable] fence.
   Supports ISO dates (YYYY-MM-DD..YYYY-MM-DD) or abstract units (W1..W3, D1..D5, 0..10),
   group headers, progress fills, diamond milestones, vertical today marker, SVG & 2x PNG export. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  const TONE_MAP = {
    accent: { bar: 'var(--vz-accent)', bg: 'var(--vz-accent-soft)' },
    info:   { bar: 'var(--vz-accent2)', bg: 'var(--vz-info-bg)' },
    ok:     { bar: 'var(--vz-ok)', bg: 'var(--vz-ok-bg)' },
    warn:   { bar: 'var(--vz-warn)', bg: 'var(--vz-warn-bg)' },
    bad:    { bar: 'var(--vz-bad)', bg: 'var(--vz-bad-bg)' },
    idea:   { bar: 'var(--vz-idea)', bg: 'var(--vz-idea-bg)' },
  };

  function parsePoint(tok) {
    const s = String(tok || '').trim();
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) {
      const ms = Date.UTC(+iso[1], +iso[2] - 1, +iso[3]);
      return { kind: 'date', val: ms / 86400000, label: `${iso[2]}/${iso[3]}` };
    }
    const unit = s.match(/^([A-Za-z]+)\s*(\d+(?:\.\d+)?)$/);
    if (unit) return { kind: 'unit', prefix: unit[1], val: parseFloat(unit[2]), label: s };
    const num = parseFloat(s);
    if (!Number.isNaN(num)) return { kind: 'num', val: num, label: s };
    return null;
  }

  function parseGanttDSL(raw, attrToday = '') {
    const lines = String(raw || '').replace(/\r/g, '').split('\n');
    const rows = [];
    let today = attrToday || '';
    let unitPrefix = '';
    let isDate = false;
    let curGroup = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      if (/^(today|unit)\s*:/i.test(line)) {
        for (const seg of line.split('|')) {
          const m = seg.trim().match(/^(today|unit)\s*:\s*(.+)$/i);
          if (!m) continue;
          if (m[1].toLowerCase() === 'today') today = m[2].trim();
          if (m[1].toLowerCase() === 'unit') unitPrefix = m[2].trim();
        }
        continue;
      }
      const gm = line.match(/^group\s+(.+)$/i);
      if (gm) {
        curGroup = gm[1].trim();
        rows.push({ kind: 'group', label: curGroup });
        continue;
      }
      const parts = line.split('|').map(s => s.trim());
      if (parts.length < 2) continue;
      const label = parts[0];
      const rangeStr = parts[1];
      let startPt, endPt;
      if (rangeStr.includes('..') || rangeStr.includes('->')) {
        const [a, b] = rangeStr.split(/\.\.|->/).map(s => s.trim());
        startPt = parsePoint(a);
        endPt = parsePoint(b);
      } else {
        startPt = parsePoint(rangeStr);
        endPt = startPt;
      }
      if (!startPt || !endPt) continue;
      if (startPt.kind === 'date') isDate = true;
      if (startPt.prefix && !unitPrefix) unitPrefix = startPt.prefix;

      let progress = 100;
      let tone = 'accent';
      let milestone = false;
      let note = '';

      for (const extra of parts.slice(2)) {
        const low = extra.toLowerCase();
        if (low === 'milestone' || low === 'diamond') milestone = true;
        else if (/^\d{1,3}%$/.test(extra)) progress = Math.max(0, Math.min(100, parseInt(extra, 10)));
        else if (TONE_MAP[low]) tone = low;
        else if (extra) note = note ? `${note} · ${extra}` : extra;
      }
      if (startPt.val === endPt.val && !parts.some(p => /^\d{1,3}%$/.test(p))) milestone = true;

      rows.push({
        kind: 'task',
        group: curGroup,
        label,
        start: Math.min(startPt.val, endPt.val),
        end: Math.max(startPt.val, endPt.val),
        progress,
        tone,
        milestone,
        note,
      });
    }

    const tasks = rows.filter(r => r.kind === 'task');
    const minVal = tasks.length ? Math.min(...tasks.map(t => t.start)) : 0;
    const maxVal = tasks.length ? Math.max(...tasks.map(t => t.end + (t.milestone ? 0 : 1))) : 10;
    const todayPt = today ? parsePoint(today) : null;
    return {
      rows,
      tasks,
      isDate,
      unitPrefix,
      minVal,
      maxVal: Math.max(maxVal, minVal + 1),
      today: todayPt ? todayPt.val : null,
      todayLabel: today,
    };
  }

  function formatTick(val, isDate, prefix) {
    if (isDate) {
      const d = new Date(val * 86400000);
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${m}/${day}`;
    }
    const n = Number.isInteger(val) ? val : val.toFixed(1);
    return prefix ? `${prefix}${n}` : String(n);
  }

  if (typeof window !== 'undefined' && window.VZ) {
    window.VZ.parseGanttDSL = parseGanttDSL;
  }

  if (typeof customElements !== 'undefined' && typeof window !== 'undefined' && window.VZ) {
    class VzGantt extends HTMLElement {
      connectedCallback() {
        if (this._init) return;
        this._init = true;
        try {
          const { text } = VZ.payload(this);
          this._raw = text;
          this._data = parseGanttDSL(text, this.getAttribute('today') || '');
          this._render();
          this._onTheme = () => this._render();
          document.addEventListener('vz:theme', this._onTheme);
        } catch (err) {
          VZ.fail(this, 'vz-gantt', err);
        }
      }
      disconnectedCallback() {
        if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
      }
      _render() {
        const d = this._data;
        if (!d.tasks.length) { VZ.fail(this, 'vz-gantt', new Error('no tasks found (expected "Label | start..end")')); return; }

        const title = this.getAttribute('title') || '';
        const labelW = 196;
        const chartW = 660;
        const padR = 24;
        const W = labelW + chartW + padR;
        const headH = title ? 56 : 34;
        const rowH = 34;
        const grpH = 26;

        let totalH = headH + 14;
        d.rows.forEach(r => { totalH += r.kind === 'group' ? grpH : rowH; });
        const H = totalH + 6;
        const span = Math.max(1, d.maxVal - d.minVal);
        const xOf = v => labelW + ((v - d.minVal) / span) * chartW;

        const svg = el('svg', {
          class: 'vzgt-svg',
          viewBox: `0 0 ${W} ${H}`,
          width: W,
          height: H,
          role: 'img',
          'aria-label': title || 'Project Gantt chart',
        });

        // Header background
        svg.append(el('rect', { x: 0, y: 0, width: W, height: headH, fill: 'var(--vz-surface)' }));
        svg.append(el('line', { x1: 0, y1: headH, x2: W, y2: headH, stroke: 'var(--vz-line-strong)', 'stroke-width': 1 }));
        svg.append(el('line', { x1: labelW, y1: 0, x2: labelW, y2: H, stroke: 'var(--vz-line)', 'stroke-width': 1 }));

        if (title) {
          svg.append(el('text', {
            x: 14, y: 22, 'font-family': 'var(--vz-sans)', 'font-size': 13.5, 'font-weight': 700, fill: 'var(--vz-ink)',
          }, title));
        }

        // Axis ticks
        const tickCount = Math.min(8, Math.max(4, Math.round(span)));
        const step = span / tickCount;
        const tickY = title ? 46 : 22;
        for (let i = 0; i <= tickCount; i++) {
          const val = d.minVal + i * step;
          const x = xOf(val);
          svg.append(el('line', {
            x1: x, y1: headH, x2: x, y2: H - 6,
            stroke: 'var(--vz-line)', 'stroke-width': 1, 'stroke-dasharray': i ? '3 3' : null,
          }));
          svg.append(el('text', {
            x: Math.min(W - 12, x + 3), y: tickY,
            'font-family': 'var(--vz-mono)', 'font-size': 10.5, fill: 'var(--vz-muted)',
            'text-anchor': i === tickCount ? 'end' : 'start',
          }, formatTick(Math.round(val * 10) / 10, d.isDate, d.unitPrefix)));
        }

        // Rows
        let y = headH + 4;
        for (const r of d.rows) {
          if (r.kind === 'group') {
            svg.append(el('rect', { x: 0, y, width: W, height: grpH, fill: 'var(--vz-surface)', opacity: 0.72 }));
            svg.append(el('text', {
              x: 14, y: y + 17,
              'font-family': 'var(--vz-sans)', 'font-size': 11, 'font-weight': 700,
              'letter-spacing': '0.03em', fill: 'var(--vz-muted)',
            }, r.label.toUpperCase()));
            y += grpH;
            continue;
          }
          const cy = y + rowH / 2;
          svg.append(el('line', { x1: 0, y1: y + rowH, x2: W, y2: y + rowH, stroke: 'var(--vz-line)', 'stroke-width': 0.7, opacity: 0.6 }));
          const shortLbl = r.label.length > 26 ? r.label.slice(0, 25) + '…' : r.label;
          svg.append(el('text', {
            x: 14, y: cy + 4,
            'font-family': 'var(--vz-sans)', 'font-size': 12.2, 'font-weight': 520, fill: 'var(--vz-ink)',
          }, shortLbl));

          const tone = TONE_MAP[r.tone] || TONE_MAP.accent;
          if (r.milestone) {
            const mx = xOf(r.start);
            const sz = 7.5;
            svg.append(el('polygon', {
              points: `${mx},${cy - sz} ${mx + sz},${cy} ${mx},${cy + sz} ${mx - sz},${cy}`,
              fill: tone.bar, stroke: 'var(--vz-bg)', 'stroke-width': 1.5,
            }));
            const mlbl = r.note || formatTick(r.start, d.isDate, d.unitPrefix);
            const flipLeft = mx > W - 96;
            svg.append(el('text', {
              x: flipLeft ? mx - 13 : mx + 13, y: cy + 3.5,
              'font-family': 'var(--vz-mono)', 'font-size': 10.5, 'font-weight': 600, fill: tone.bar,
              'text-anchor': flipLeft ? 'end' : 'start',
            }, mlbl));
          } else {
            const x1 = xOf(r.start);
            const x2 = xOf(r.end + 1);
            const bw = Math.max(18, x2 - x1);
            const bh = 20;
            const by = cy - bh / 2;
            svg.append(el('rect', {
              x: x1, y: by, width: bw, height: bh, rx: 6,
              fill: tone.bg, stroke: tone.bar, 'stroke-width': 1.2,
            }));
            if (r.progress > 0) {
              const pw = Math.max(6, bw * (r.progress / 100));
              svg.append(el('rect', {
                x: x1, y: by, width: pw, height: bh, rx: 6,
                fill: tone.bar, opacity: 0.85,
              }));
            }
            const tag = r.note ? `${r.progress}% · ${r.note}` : `${r.progress}%`;
            const inside = bw > 54 && r.progress >= 60;
            svg.append(el('text', {
              x: inside ? x1 + 8 : Math.min(W - 8, x1 + bw + 6),
              y: cy + 3.5,
              'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 620,
              fill: inside ? 'var(--vz-on-accent, #ffffff)' : 'var(--vz-ink2)',
              'text-anchor': (!inside && x1 + bw > W - 75) ? 'end' : 'start',
            }, tag));
          }
          y += rowH;
        }

        // Today vertical marker
        if (d.today !== null && d.today >= d.minVal && d.today <= d.maxVal) {
          const tx = xOf(d.today);
          svg.append(el('line', {
            x1: tx, y1: headH - 2, x2: tx, y2: H - 4,
            stroke: 'var(--vz-bad)', 'stroke-width': 1.6, 'stroke-dasharray': '4 3',
          }));
          svg.append(el('rect', {
            x: tx - 22, y: headH - 14, width: 44, height: 14, rx: 4, fill: 'var(--vz-bad)',
          }));
          svg.append(el('text', {
            x: tx, y: headH - 4, 'text-anchor': 'middle',
            'font-family': 'var(--vz-mono)', 'font-size': 9, 'font-weight': 700, fill: '#ffffff',
          }, 'TODAY'));
        }

        const frame = document.createElement('div');
        frame.className = 'vzgt-frame';
        frame.append(svg);
        this.replaceChildren(frame);
        const cap = this.getAttribute('caption');
        if (cap) {
          const c = document.createElement('div');
          c.className = 'vzgt-cap';
          c.textContent = cap;
          this.append(c);
        }
        if (this.getAttribute('exportable') !== 'false') {
          VZ.attachExportBar(frame, svg, { filename: `${VZ.slug(title) || 'gantt'}.svg` });
        }
      }
    }
    VZ.define('vz-gantt', VzGantt);
  }
})();
