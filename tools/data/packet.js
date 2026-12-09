/* vz-packet — bit-accurate SVG binary protocol packet & memory layout diagram (RFC / Bytefield style).
   <vz-packet [title="TCP Header"] [bits="32"] [exportable]>
     <script type="text/plain">
       0-15:  Source Port (info)
       16-31: Destination Port (info)
       32-63: Sequence Number (accent)
       64-95: Acknowledgment Number (accent)
       96-99: Offset (muted)
       100-105: Reserved (muted)
       106-111: Flags SYN/ACK (warn)
       112-127: Window Size (ok)
     </script>
   </vz-packet>
   Also supports +N width shorthand (`+16: Source Port (info)`). In Markdown: ```packet bits=32 title="…". */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const TONES = {
    accent: ['var(--vz-accent)', 'var(--vz-accent-soft)'],
    info:   ['var(--vz-accent2)', 'var(--vz-info-bg)'],
    ok:     ['var(--vz-ok)', 'var(--vz-ok-bg)'],
    warn:   ['var(--vz-warn)', 'var(--vz-warn-bg)'],
    bad:    ['var(--vz-bad)', 'var(--vz-bad-bg)'],
    idea:   ['var(--vz-idea)', 'var(--vz-idea-bg)'],
    muted:  ['var(--vz-muted)', 'var(--vz-surface)'],
  };

  function parsePacketDSL(raw) {
    const fields = [];
    let cursor = 0;
    for (const lineRaw of String(raw || '').split('\n')) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      let start, end, rest;
      let m = line.match(/^(\d+)\s*-\s*(\d+)\s*:\s*(.+)$/);
      if (m) { start = +m[1]; end = +m[2]; rest = m[3]; cursor = end + 1; }
      else if ((m = line.match(/^\+(\d+)\s*:\s*(.+)$/))) { start = cursor; end = cursor + (+m[1]) - 1; rest = m[2]; cursor = end + 1; }
      else if ((m = line.match(/^(\d+)\s*:\s*(.+)$/))) { start = +m[1]; end = +m[1]; rest = m[2]; cursor = end + 1; }
      else continue;
      const toneM = rest.match(/\((accent|info|ok|warn|bad|idea|muted)\)\s*$/i);
      const tone = toneM ? toneM[1].toLowerCase() : 'accent';
      const label = rest.replace(/\((accent|info|ok|warn|bad|idea|muted)\)\s*$/i, '').trim();
      fields.push({ start, end: Math.max(start, end), bits: Math.max(1, end - start + 1), label, tone });
    }
    return fields;
  }

  class VzPacket extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._raw = VZ.payload(this).text;
      this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    toSVG() { return this.querySelector('svg'); }

    _render() {
      const fields = parsePacketDSL(this._raw);
      if (!fields.length) return VZ.fail(this, 'vz-packet: add bit ranges like "0-15: Source Port (info)" or "+8: Version"');

      const rowBits = Math.max(8, Math.min(64, parseInt(this.getAttribute('bits'), 10) || 32));
      const title = this.getAttribute('title') || '';
      const maxBit = Math.max(...fields.map(f => f.end));
      const numRows = Math.floor(maxBit / rowBits) + 1;

      const padL = 52, padR = 16, topY = title ? 56 : 32, rowH = 44;
      const bitW = Math.max(12, Math.floor(672 / rowBits));
      const gridW = bitW * rowBits;
      const W = padL + gridW + padR;
      const H = topY + numRows * rowH + 14;

      const svg = el('svg', { class: 'vzpk-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': title || 'Binary packet layout' });
      if (title) {
        svg.append(el('text', { x: padL, y: 20, 'font-family': 'var(--vz-sans)', 'font-size': 14, 'font-weight': 700, fill: 'var(--vz-ink)' }, title));
      }

      // Bit ruler header (0 .. rowBits-1)
      const step = rowBits <= 16 ? 1 : rowBits <= 32 ? 4 : 8;
      for (let b = 0; b < rowBits; b++) {
        const bx = padL + b * bitW;
        if (b % step === 0 || b === rowBits - 1) {
          svg.append(el('text', {
            x: (bx + bitW / 2).toFixed(1), y: topY - 12, 'text-anchor': 'middle',
            'font-family': 'var(--vz-mono)', 'font-size': 9.5, 'font-weight': 600, fill: 'var(--vz-muted)',
          }, String(b)));
        }
        svg.append(el('line', {
          x1: bx, y1: topY - 6, x2: bx, y2: topY,
          stroke: b % 8 === 0 ? 'var(--vz-line-strong)' : 'var(--vz-line)', 'stroke-width': b % 8 === 0 ? 1.4 : 0.9,
        }));
      }

      // Row byte offset labels (0B, 4B, 8B...)
      for (let r = 0; r < numRows; r++) {
        const ry = topY + r * rowH;
        const byteOff = Math.floor((r * rowBits) / 8);
        svg.append(el('text', {
          x: padL - 10, y: ry + rowH / 2 + 4, 'text-anchor': 'end',
          'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 600, fill: 'var(--vz-muted)',
        }, `+${byteOff}B`));
        // Subtle base grid frame
        svg.append(el('rect', { x: padL, y: ry, width: gridW, height: rowH, fill: 'var(--vz-surface)', stroke: 'var(--vz-line)', 'stroke-width': 1 }));
      }

      // Render each field, splitting cleanly across row boundaries when needed
      for (const f of fields) {
        const [fg, bg] = TONES[f.tone] || TONES.accent;
        let cur = f.start;
        while (cur <= f.end) {
          const row = Math.floor(cur / rowBits);
          const colStart = cur % rowBits;
          const rowEnd = (row + 1) * rowBits - 1;
          const segEnd = Math.min(f.end, rowEnd);
          const span = segEnd - cur + 1;
          const x = padL + colStart * bitW;
          const y = topY + row * rowH;
          const w = span * bitW;

          svg.append(el('rect', {
            x: x + 0.8, y: y + 0.8, width: Math.max(4, w - 1.6), height: rowH - 1.6,
            rx: 4, fill: bg, stroke: fg, 'stroke-width': 1.35,
          }));
          const isFirst = cur === f.start;
          const lbl = isFirst ? f.label : `${f.label} (cont.)`;
          const maxChars = Math.max(3, Math.floor((w - 10) / 6.6));
          const txt = lbl.length > maxChars ? lbl.slice(0, Math.max(1, maxChars - 1)) + '…' : lbl;
          svg.append(el('text', {
            x: (x + w / 2).toFixed(1), y: y + (w >= 46 ? 20 : 25), 'text-anchor': 'middle',
            'font-family': 'var(--vz-sans)', 'font-size': w < 54 ? 10 : 11.8, 'font-weight': 640, fill: 'var(--vz-ink)',
          }, txt));
          if (w >= 46 && isFirst) {
            svg.append(el('text', {
              x: (x + w / 2).toFixed(1), y: y + 35, 'text-anchor': 'middle',
              'font-family': 'var(--vz-mono)', 'font-size': 9.2, fill: fg,
            }, `${f.bits}b`));
          }
          cur = segEnd + 1;
        }
      }

      const frame = document.createElement('div');
      frame.className = 'vzpk-frame vz-viewable';
      frame.append(svg);
      if (!this.hasAttribute('no-tools')) VZ.attachExportBar(frame, () => svg, { filename: 'packet-layout.svg', lightbox: true });

      const parts = [frame];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzpk-cap', textContent: cap }));
      this.replaceChildren(...parts);
    }
  }

  VZ.parsePacketDSL = parsePacketDSL;
  VZ.define('vz-packet', VzPacket);
})();
