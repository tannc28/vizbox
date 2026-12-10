/* vz-scene — declarative editorial character illustrations, comic storyboards & spatial scenes.
   HTML form:
     <vz-scene style="clean|sketch|minimal" layout="strip|stage" [cols="3"] [backdrop="none|dots|grid|paper"] [exportable]>
       <vz-panel title="1 · Arriving home">
         <vz-actor id="u" body="editorial|flat|bean|stick" hair="short|bob|part|wave|bun|cap|none" glasses pose="tired" prop="phone" at="25,70" say="Just 5 minutes…">You</vz-actor>
         <vz-prop id="door" kind="door" at="76,66">Charger shelf</vz-prop>
         <vz-link from="u" to="door" curve="up">Plug in here</vz-link>
       </vz-panel>
     </vz-scene>
   Markdown fence (```scene clean strip cols=3):
     [1 · Arriving home]
       actor u body=editorial hair=short glasses pose=tired prop=phone @25,70 say="Just 5 minutes…" label="You"
       prop door kind=door @76,66 label="Charger shelf"
       u -> door : "Plug in here" (up)
   Asset props: kind= also takes any VZ.assets reference, drawn standing on the ground and sized by the item's scale:
     <vz-prop id="tv" kind="pack:everyday/tv" state="on" at="70,66">TV</vz-prop>   (fence: prop tv kind=everyday:tv state=on @70,66)
     state= picks one of the item's states (on, open, ringing, ...); see every object in portal/assets.html.
   Auto-measures Latin/Unicode speech bubbles (zero text clipping), adapts to all 6 themes, exports standalone SVG. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- Compact Scene DSL Parser (pure function, unit-tested via VZ.parseSceneDSL) ----------
  function parseAttrs(str) {
    const out = {};
    const re = /([a-z][a-z0-9-]*)=(?:"([^"]*)"|'([^']*)'|(\S+))|@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:\.\.(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?))?/gi;
    let m;
    while ((m = re.exec(str))) {
      if (m[1]) out[m[1]] = m[2] ?? m[3] ?? m[4];
      else if (m[5] !== undefined) {
        out.x = parseFloat(m[5]); out.y = parseFloat(m[6]);
        if (m[7] !== undefined) { out.x2 = parseFloat(m[7]); out.y2 = parseFloat(m[8]); }
      }
    }
    return out;
  }

  function parseSceneDSL(text) {
    const panels = [];
    const knownLabels = new Map();
    let cur = null;
    const ensurePanel = (title = '') => { if (!cur) { cur = { title, zones: [], items: [], links: [] }; panels.push(cur); } };
    for (const raw of String(text || '').split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      // Panel header: [1 · Title]
      const pm = line.match(/^\[(.+)\]$/);
      if (pm) { cur = { title: pm[1].trim(), zones: [], items: [], links: [] }; panels.push(cur); continue; }
      ensurePanel();
      // Link: a -> b : "Label" (up, dashed, warn)
      const lm = line.match(/^([\w-]+)\s*(<?->|-->)\s*([\w-]+)(?:\s*:\s*(?:"([^"]*)"|([^()]+?)))?(?:\s*\(([^)]*)\))?\s*$/);
      if (lm) {
        const flags = (lm[6] || '').split(/[\s,]+/).filter(Boolean);
        cur.links.push({
          from: lm[1], to: lm[3], label: (lm[4] ?? lm[5] ?? '').trim(),
          curve: flags.find(f => ['up', 'down', 'straight'].includes(f)) || 'auto',
          dashed: flags.includes('dashed') || lm[2] === '-->',
          both: lm[2] === '<->',
          tone: flags.find(f => ['accent', 'info', 'ok', 'warn', 'bad', 'muted', 'ink'].includes(f)) || 'ink',
        });
        continue;
      }
      // Zone: zone id "Label" @x1,y1..x2,y2 tone=bad
      const zm = line.match(/^zone\s+([\w-]+)(?:\s+"([^"]*)")?(.*)$/i);
      if (zm) {
        const a = parseAttrs(zm[3] || '');
        cur.zones.push({ id: zm[1], label: zm[2] || a.label || '', x: a.x ?? 0, y: a.y ?? 0, x2: a.x2 ?? 100, y2: a.y2 ?? 30, tone: a.tone || 'info' });
        continue;
      }
      // Actor: actor id body=editorial pose=tired hair=short glasses prop=phone @25,70 say="…" label="…"
      const am = line.match(/^actor\s+([\w-]+)(.*)$/i);
      if (am) {
        const a = parseAttrs(am[2] || '');
        if (a.label !== undefined) knownLabels.set(am[1], a.label);
        const autoLabel = a.label ?? knownLabels.get(am[1]) ?? ((am[1].startsWith('_') || am[1].length <= 2) ? '' : am[1]);
        cur.items.push({ kind: 'actor', id: am[1], x: a.x ?? 50, y: a.y ?? 68, scale: parseFloat(a.scale) || 1, label: autoLabel, body: a.body, pose: a.pose || 'stand', mood: a.mood, hair: a.hair, glasses: a.glasses === 'true' || /\bglasses\b/.test(am[2]), prop: a.prop, fx: a.fx, tone: a.tone || 'accent', say: a.say, think: a.think, flip: a.flip === 'true' || /\bflip\b/.test(am[2]) });
        continue;
      }
      // Prop: prop id kind=door @75,66 label="…"
      const prm = line.match(/^prop\s+([\w-]+)(.*)$/i);
      if (prm) {
        const a = parseAttrs(prm[2] || '');
        cur.items.push({ kind: 'prop', id: prm[1], propKind: a.kind || prm[1], x: a.x ?? 50, y: a.y ?? 65, x2: a.x2, y2: a.y2, scale: parseFloat(a.scale) || 1, label: a.label ?? '', tone: a.tone || 'accent', fov: a.fov, state: a.state });
        continue;
      }
      // Note / callout box: note "Text" @50,20 tone=warn
      const nm = line.match(/^note\s+"([^"]*)"(.*)$/i);
      if (nm) {
        const a = parseAttrs(nm[2] || '');
        cur.items.push({ kind: 'note', id: a.id || `n${cur.items.length}`, text: nm[1], x: a.x ?? 50, y: a.y ?? 20, tone: a.tone || 'warn' });
      }
    }
    return panels;
  }

  function parseHtmlPanels(host) {
    const panelEls = [...host.children].filter(c => c.tagName === 'VZ-PANEL');
    const groups = panelEls.length ? panelEls : [host];
    return groups.map(pEl => {
      const zones = [], items = [], links = [];
      for (const c of [...pEl.children]) {
        const tag = c.tagName;
        const at = (c.getAttribute('at') || '').split(/\.\./);
        const [x, y] = (at[0] || '').split(',').map(v => parseFloat(v));
        const [x2, y2] = (at[1] || '').split(',').map(v => parseFloat(v));
        if (tag === 'VZ-ZONE') {
          zones.push({ id: c.id || c.getAttribute('key') || '', label: c.getAttribute('label') || c.textContent.trim(), x: isNaN(x) ? 0 : x, y: isNaN(y) ? 0 : y, x2: isNaN(x2) ? 100 : x2, y2: isNaN(y2) ? 30 : y2, tone: c.getAttribute('tone') || 'info' });
        } else if (tag === 'VZ-ACTOR') {
          items.push({
            kind: 'actor', id: c.id || c.getAttribute('key') || `a${items.length}`,
            x: isNaN(x) ? 50 : x, y: isNaN(y) ? 68 : y, scale: parseFloat(c.getAttribute('scale')) || 1,
            label: c.getAttribute('label') ?? c.textContent.trim(),
            body: c.getAttribute('body') || undefined, pose: c.getAttribute('pose') || 'stand',
            mood: c.getAttribute('mood') || undefined, hair: c.getAttribute('hair') || undefined,
            glasses: c.hasAttribute('glasses'), prop: c.getAttribute('prop') || undefined,
            fx: c.getAttribute('fx') || undefined, tone: c.getAttribute('tone') || 'accent',
            say: c.getAttribute('say') || undefined, think: c.getAttribute('think') || undefined,
            flip: c.hasAttribute('flip'),
          });
        } else if (tag === 'VZ-PROP') {
          items.push({
            kind: 'prop', id: c.id || c.getAttribute('key') || `p${items.length}`,
            propKind: c.getAttribute('kind') || 'box',
            x: isNaN(x) ? 50 : x, y: isNaN(y) ? 65 : y, x2: isNaN(x2) ? undefined : x2, y2: isNaN(y2) ? undefined : y2,
            scale: parseFloat(c.getAttribute('scale')) || 1, label: c.getAttribute('label') ?? c.textContent.trim(),
            tone: c.getAttribute('tone') || 'accent', fov: c.getAttribute('fov') || undefined,
            state: c.getAttribute('state') || undefined,
          });
        } else if (tag === 'VZ-LINK' || tag === 'VZ-ARROW') {
          links.push({
            from: c.getAttribute('from'), to: c.getAttribute('to'),
            label: c.getAttribute('label') || c.textContent.trim(),
            curve: c.getAttribute('curve') || 'auto', dashed: c.hasAttribute('dashed'),
            both: c.hasAttribute('both'), tone: c.getAttribute('tone') || 'ink',
          });
        } else if (tag === 'VZ-NOTE-BOX' || tag === 'VZ-CALLOUT') {
          items.push({ kind: 'note', id: c.id || `n${items.length}`, text: c.textContent.trim(), x: isNaN(x) ? 50 : x, y: isNaN(y) ? 20 : y, tone: c.getAttribute('tone') || 'warn' });
        }
      }
      return { title: pEl === host ? (host.getAttribute('title') || '') : (pEl.getAttribute('title') || ''), zones, items, links };
    });
  }

  // Word-wrap helper for clean multi-line SVG <tspan> text
  function wrapLines(text, maxChars = 22) {
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      if (cur && (cur.length + 1 + w.length) > maxChars) { lines.push(cur); cur = w; }
      else cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function makeBubble(svg, text, targetX, targetY, kind, W, H, fontFamily, topPad = 10) {
    const { el } = window.VZ_STAMPS;
    const lines = wrapLines(text, W < 360 ? 20 : 26);
    const lineH = 17;
    const fontSize = 13.5;
    // Render text offscreen-measured or exact width estimate + getBBox refinement once mounted
    const g = el('g', { class: 'vzsc-bubble' });
    const textEl = el('text', { 'font-family': fontFamily, 'font-size': fontSize, fill: 'var(--vz-ink)', 'text-anchor': 'middle' });
    lines.forEach((ln, i) => textEl.append(el('tspan', { x: 0, dy: i ? lineH : 0 }, ln)));
    // Initial estimate (refined with real getBBox after mount)
    const maxLen = Math.max(...lines.map(l => l.length), 6);
    const estW = Math.min(W - 24, Math.max(76, maxLen * 7.6 + 24));
    const estH = lines.length * lineH + 16;
    const bx = Math.max(estW / 2 + 12, Math.min(W - estW / 2 - 12, targetX));
    const by = Math.max(topPad + estH / 2 + 6, targetY - estH / 2 - 22);

    const rect = el('rect', {
      x: bx - estW / 2, y: by - estH / 2, width: estW, height: estH,
      rx: kind === 'think' ? 14 : 9, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.35,
    });
    if (kind === 'think') rect.setAttribute('stroke-dasharray', '4 3');
    g.append(rect);

    // Tail pointing smoothly toward actor head
    let dot1, dot2, tailPath, seamLine;
    if (kind === 'think') {
      dot1 = el('circle', { r: 2.8, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.25 });
      dot2 = el('circle', { r: 1.8, fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.15 });
      g.append(dot1, dot2);
    } else {
      tailPath = el('path', { fill: 'var(--vz-surface)', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.35, 'stroke-linejoin': 'round' });
      // Mask seam line inside bubble
      seamLine = el('line', { stroke: 'var(--vz-surface)', 'stroke-width': 2.2, 'data-keep': '1' });
      g.append(tailPath, seamLine);
    }
    const positionTail = (cx, cy, bw, bh) => {
      const tx = Math.max(cx - bw / 2 + 14, Math.min(cx + bw / 2 - 14, targetX));
      const ty = cy + bh / 2;
      if (kind === 'think') {
        dot1.setAttribute('cx', tx.toFixed(1));
        dot1.setAttribute('cy', (ty + 6).toFixed(1));
        dot2.setAttribute('cx', ((tx + targetX) / 2).toFixed(1));
        dot2.setAttribute('cy', (ty + 12.5).toFixed(1));
      } else {
        const tipY = Math.max(ty + 6, Math.min(targetY - 2, ty + 12));
        tailPath.setAttribute('d', `M${(tx - 5.5).toFixed(1)} ${(ty - 1).toFixed(1)} L${targetX.toFixed(1)} ${tipY.toFixed(1)} L${(tx + 5.5).toFixed(1)} ${(ty - 1).toFixed(1)}`);
        seamLine.setAttribute('x1', (tx - 4.5).toFixed(1));
        seamLine.setAttribute('y1', ty.toFixed(1));
        seamLine.setAttribute('x2', (tx + 4.5).toFixed(1));
        seamLine.setAttribute('y2', ty.toFixed(1));
      }
    };
    positionTail(bx, by, estW, estH);
    textEl.setAttribute('transform', `translate(${bx}, ${by - ((lines.length - 1) * lineH) / 2 + 4.5})`);
    g.append(textEl);
    g._measure = () => {
      try {
        const bb = textEl.getBBox();
        if (!bb.width) return;
        const pw = Math.min(W - 20, bb.width + 26);
        const ph = bb.height + 16;
        const nbx = Math.max(pw / 2 + 10, Math.min(W - pw / 2 - 10, targetX));
        const nby = Math.max(topPad + ph / 2 + 6, targetY - ph / 2 - 22);
        rect.setAttribute('x', (nbx - pw / 2).toFixed(1));
        rect.setAttribute('y', (nby - ph / 2).toFixed(1));
        rect.setAttribute('width', pw.toFixed(1));
        rect.setAttribute('height', ph.toFixed(1));
        positionTail(nbx, nby, pw, ph);
        const tcx = nbx - (bb.x + bb.width / 2);
        const tcy = nby - (bb.y + bb.height / 2);
        textEl.setAttribute('transform', `translate(${tcx.toFixed(1)}, ${tcy.toFixed(1)})`);
      } catch {}
    };
    svg.append(g);
    return g;
  }

  function applyRough(svg) {
    if (!window.rough) return;
    const rc = rough.svg(svg);
    const base = { roughness: 0.65, bowing: 0.75, disableMultiStroke: true, fillStyle: 'solid', ...(VZ.config.rough || {}) };
    const targets = [...svg.querySelectorAll('rect, circle, ellipse, line, polygon, path')]
      .filter(n => !n.closest('defs, marker, [data-keep]'));
    targets.forEach((n, idx) => {
      const cs = getComputedStyle(n);
      const stroke = cs.stroke && cs.stroke !== 'none' ? cs.stroke : 'none';
      const fill = cs.fill && cs.fill !== 'none' && n.tagName !== 'line' ? cs.fill : undefined;
      if (stroke === 'none' && !fill) return;
      const o = { ...base, seed: idx + 7, stroke, strokeWidth: parseFloat(cs.strokeWidth) || 1.5, fill };
      let node = null;
      const num = a => parseFloat(n.getAttribute(a)) || 0;
      const tag = n.tagName.toLowerCase();
      if (tag === 'rect') {
        const rx = num('rx');
        if (rx > 0) {
          const x = num('x'), y = num('y'), w = num('width'), h = num('height'), r = Math.min(rx, w / 2, h / 2);
          const d = `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y}Z`;
          node = rc.path(d, o);
        } else node = rc.rectangle(num('x'), num('y'), num('width'), num('height'), o);
      } else if (tag === 'circle') node = rc.circle(num('cx'), num('cy'), num('r') * 2, o);
      else if (tag === 'ellipse') node = rc.ellipse(num('cx'), num('cy'), num('rx') * 2, num('ry') * 2, o);
      else if (tag === 'line') node = rc.line(num('x1'), num('y1'), num('x2'), num('y2'), o);
      else if (tag === 'path') node = rc.path(n.getAttribute('d') || '', o);
      if (node) {
        if (n.getAttribute('transform')) node.setAttribute('transform', n.getAttribute('transform'));
        if (n.getAttribute('marker-end')) {
          const p = node.querySelector('path');
          if (p) p.setAttribute('marker-end', n.getAttribute('marker-end'));
        }
        n.replaceWith(node);
      }
    });
  }

  let uid = 0;

  class VzScene extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._rawHtml = this.innerHTML;
      const hasHtmlChildren = [...this.children].some(c => /^VZ-(PANEL|ACTOR|PROP|ZONE|LINK|ARROW|NOTE-BOX|CALLOUT)$/.test(c.tagName));
      this._panels = hasHtmlChildren ? parseHtmlPanels(this) : parseSceneDSL(VZ.payload(this).text);
      if (!this._panels.length) return VZ.fail(this, 'vz-scene: needs panels, actors/props, or scene DSL text');

      try {
        await VZ.lib('stamps');
        if (this._isSketch()) await VZ.lib('rough');
      } catch (e) { return VZ.fail(this, `vz-scene: ${e.message}`); }

      await this._render();
      this._onTheme = () => this._render();
      document.addEventListener('vz:theme', this._onTheme);
    }

    disconnectedCallback() { if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme); }
    _isSketch() { return this.getAttribute('style') === 'sketch' || this.hasAttribute('sketch'); }
    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const { el, drawActor, drawProp, drawAsset, colorOf, softOf } = window.VZ_STAMPS;
      // Props whose kind is a VZ.assets reference (pack:everyday/tv, everyday:tv, lucide:printer) resolve up front.
      const assetRefs = new Map();
      for (const p of this._panels) for (const it of p.items) if (it.kind === 'prop' && String(it.propKind).includes(':')) assetRefs.set(it.propKind, null);
      if (assetRefs.size && VZ.assets && typeof VZ.assets.resolve === 'function') {
        await Promise.all([...assetRefs.keys()].map(async ref => {
          let a = null;
          try { a = await VZ.assets.resolve(ref); } catch {}
          if (!a) console.warn(`[vz-scene] asset "${ref}" not found; drawn as a plain box`);
          assetRefs.set(ref, a);
        }));
      }
      const sketch = this._isSketch();
      const layout = this.getAttribute('layout') || (this._panels.length > 1 ? 'strip' : 'stage');
      const cols = parseInt(this.getAttribute('cols'), 10) || Math.min(this._panels.length, 3);
      const backdrop = this.getAttribute('backdrop') || (sketch ? 'dots' : 'none');
      const bodyDefault = this.getAttribute('body') || 'editorial';
      const font = sketch ? 'var(--vz-sketch)' : 'var(--vz-sans)';
      if (sketch && document.fonts?.load) {
        await Promise.race([document.fonts.load('400 16px "Patrick Hand"'), new Promise(r => setTimeout(r, 1200))]).catch(() => {});
      }

      const idBase = `vzsc${++uid}`;
      const isStrip = layout === 'strip' && this._panels.length > 1;
      const panelW = isStrip ? 320 : 760;
      const panelH = isStrip ? 214 : 264;
      const gap = 10;
      const rows = Math.ceil(this._panels.length / cols);
      const totalW = isStrip ? cols * panelW + (cols - 1) * gap : panelW;
      const totalH = isStrip ? rows * panelH + (rows - 1) * gap : panelH;

      const svg = el('svg', { viewBox: `0 0 ${totalW} ${totalH}`, class: `vzsc-svg${sketch ? ' is-sketch' : ''}`, role: 'img', 'aria-label': this.getAttribute('caption') || this._panels.map(p => p.title).filter(Boolean).join(' · ') || 'Scene illustration' });

      // Defs: arrowheads & subtle backdrop pattern
      const defs = el('defs');
      const tones = ['ink', 'accent', 'info', 'ok', 'warn', 'bad', 'muted'];
      tones.forEach(t => {
        const mk = el('marker', { id: `${idBase}-arr-${t}`, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
        mk.append(el('path', { d: 'M0,1 L10,5 L0,9 z', fill: colorOf(t) }));
        defs.append(mk);
      });
      if (backdrop === 'dots') {
        const pat = el('pattern', { id: `${idBase}-bg`, width: 16, height: 16, patternUnits: 'userSpaceOnUse' });
        pat.append(el('circle', { cx: 2, cy: 2, r: 1, fill: 'var(--vz-line)' }));
        defs.append(pat);
      } else if (backdrop === 'grid') {
        const pat = el('pattern', { id: `${idBase}-bg`, width: 24, height: 24, patternUnits: 'userSpaceOnUse' });
        pat.append(el('path', { d: 'M24 0 H0 V24', fill: 'none', stroke: 'var(--vz-line)', 'stroke-width': 0.8 }));
        defs.append(pat);
      }
      svg.append(defs);

      const bubblesToMeasure = [];

      this._panels.forEach((panel, idx) => {
        const col = isStrip ? idx % cols : 0;
        const row = isStrip ? Math.floor(idx / cols) : 0;
        const ox = col * (panelW + gap), oy = row * (panelH + gap);
        const pg = el('g', { transform: `translate(${ox},${oy})` });

        // Panel frame (crisp Swiss card)
        pg.append(el('rect', { x: 1, y: 1, width: panelW - 2, height: panelH - 2, rx: 8, fill: 'var(--vz-bg)', stroke: 'var(--vz-line)', 'stroke-width': 1, 'data-keep': '1' }));
        if (backdrop === 'dots' || backdrop === 'grid') {
          pg.append(el('rect', { x: 2, y: 2, width: panelW - 4, height: panelH - 4, rx: 7, fill: `url(#${idBase}-bg)`, 'data-keep': '1' }));
        }

        // Optional panel title strip at top
        const topPad = panel.title ? 32 : 10;
        if (panel.title) {
          pg.append(el('path', { d: `M1 9 Q1 1 9 1 H${panelW - 9} Q${panelW - 1} 1 ${panelW - 1} 9 V30 H1 Z`, fill: 'var(--vz-surface)', 'data-keep': '1' }));
          pg.append(el('line', { x1: 1, y1: 30, x2: panelW - 1, y2: 30, stroke: 'var(--vz-line)', 'stroke-width': 1, 'data-keep': '1' }));
          pg.append(el('text', { x: 12, y: 20, 'font-family': font, 'font-size': 12.5, 'font-weight': 640, fill: 'var(--vz-ink)' }, panel.title));
        }

        const innerH = panelH - topPad - 12;
        const px = v => (v / 100) * panelW;
        const py = v => topPad + (v / 100) * innerH;

        // 1. Zones (ROI / regions / swimlanes — refined hairline boundary)
        panel.zones.forEach(z => {
          const x1 = px(z.x) + 8, y1 = py(z.y), w = Math.max(20, px(z.x2) - px(z.x) - 16), h = Math.max(20, py(z.y2) - y1);
          pg.append(el('rect', { x: x1, y: y1, width: w, height: h, rx: 7, fill: softOf(z.tone), stroke: colorOf(z.tone), 'stroke-width': 1.1, 'stroke-dasharray': '5 4', opacity: '0.92', 'data-keep': '1' }));
          if (z.label) {
            pg.append(el('text', { x: x1 + 10, y: y1 + 16, 'font-family': font, 'font-size': 11.5, 'font-weight': 620, fill: colorOf(z.tone) }, z.label));
          }
        });

        // 2. Items (actors, props, notes) — record accurate bounding boxes for arrow routing
        const anchors = new Map();
        panel.items.forEach(it => {
          const cx = px(it.x), cy = py(it.y);
          if (it.kind === 'actor') {
            const sc = (isStrip ? 0.76 : 0.88) * (it.scale || 1);
            const ag = drawActor({ id: it.id, body: it.body || bodyDefault, pose: it.pose, mood: it.mood, hair: it.hair, glasses: it.glasses, prop: it.prop, fx: it.fx, tone: it.tone, flip: it.flip });
            const tx = cx - 50 * sc, ty = cy - 72 * sc;
            const wrap = el('g', { transform: `translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${sc.toFixed(2)})` });
            wrap.append(ag);
            pg.append(wrap);
            if (it.label) {
              pg.append(el('text', { x: cx, y: Math.min(panelH - 8, ty + 110 * sc + 16), 'font-family': font, 'font-size': 12, 'font-weight': 580, fill: 'var(--vz-ink2)', 'text-anchor': 'middle' }, it.label));
            }
            anchors.set(it.id, { x: cx, y: cy, w: (it.pose === 'crowd' ? 88 : 48) * sc, h: 86 * sc, headY: ty + 14 * sc });
            if (it.say || it.think) {
              bubblesToMeasure.push(makeBubble(pg, it.say || it.think, cx, ty + 14 * sc, it.think ? 'think' : 'say', panelW, panelH, font, topPad));
            }
          } else if (it.kind === 'prop') {
            // Line-spanning prop (e.g., fence @0,52..100,52) — subtle architectural dashed rule
            if (it.propKind === 'fence' && it.x2 !== undefined) {
              pg.append(el('line', { x1: px(it.x) + 10, y1: py(it.y), x2: px(it.x2) - 10, y2: py(it.y2), stroke: 'var(--vz-line-strong)', 'stroke-width': 1.5, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round', 'data-keep': '1' }));
              anchors.set(it.id, { x: (px(it.x) + px(it.x2)) / 2, y: (py(it.y) + py(it.y2)) / 2, w: 40, h: 16 });
            } else {
              const sc = (isStrip ? 0.68 : 0.8) * (it.scale || 1);
              const asset = assetRefs.get(it.propKind);
              if (asset && it.state && !(asset.states && asset.states[it.state])) {
                console.warn(`[vz-scene] ${it.propKind} has no state "${it.state}" (available: ${Object.keys(asset.states || {}).join(', ') || 'none'})`);
              }
              const pr = asset ? drawAsset(asset, { state: it.state }) : drawProp(it.propKind, { tone: it.tone, fov: it.fov });
              const wrap = el('g', { transform: `translate(${(cx - 50 * sc).toFixed(1)},${(cy - 50 * sc).toFixed(1)}) scale(${sc.toFixed(2)})` });
              wrap.append(pr);
              pg.append(wrap);
              if (it.label) {
                const dyLbl = it.propKind === 'camera' ? 28 * sc : asset ? 60 * sc : 52 * sc;
                pg.append(el('text', { x: cx, y: Math.min(panelH - 6, cy + dyLbl), 'font-family': font, 'font-size': 11.5, 'font-weight': 580, fill: 'var(--vz-ink2)', 'text-anchor': 'middle' }, it.label));
              }
              anchors.set(it.id, { x: cx, y: cy, w: 72 * sc, h: 66 * sc });
            }
          } else if (it.kind === 'note') {
            const lines = wrapLines(it.text, 24);
            const nw = Math.max(90, Math.max(...lines.map(l => l.length)) * 7.6 + 22);
            const nh = lines.length * 16 + 14;
            pg.append(el('rect', { x: cx - nw / 2, y: cy - nh / 2, width: nw, height: nh, rx: 8, fill: softOf(it.tone), stroke: colorOf(it.tone), 'stroke-width': 1.5 }));
            const txt = el('text', { x: cx, y: cy - ((lines.length - 1) * 16) / 2 + 4, 'font-family': font, 'font-size': 12.5, 'font-weight': 600, fill: 'var(--vz-ink)', 'text-anchor': 'middle' });
            lines.forEach((ln, i) => txt.append(el('tspan', { x: cx, dy: i ? 16 : 0 }, ln)));
            pg.append(txt);
            anchors.set(it.id, { x: cx, y: cy, w: nw, h: nh });
          }
        });

        // 3. Links / Arrows between items
        panel.links.forEach(lk => {
          const a = anchors.get(lk.from), b = anchors.get(lk.to);
          if (!a || !b) return;
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist, uy = dy / dist;
          const x1 = a.x + ux * (a.w * 0.62), y1 = a.y + uy * (a.h * 0.35);
          const x2 = b.x - ux * (b.w * 0.62), y2 = b.y - uy * (b.h * 0.35);
          const bend = lk.curve === 'straight' ? 0 : lk.curve === 'up' ? -Math.min(44, dist * 0.28) : lk.curve === 'down' ? Math.min(44, dist * 0.28) : -Math.min(28, dist * 0.16);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend;
          const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
          const path = el('path', {
            d, fill: 'none', stroke: colorOf(lk.tone), 'stroke-width': 1.65, 'stroke-linecap': 'round',
            'stroke-dasharray': lk.dashed ? '5 4' : undefined,
            'marker-end': `url(#${idBase}-arr-${tones.includes(lk.tone) ? lk.tone : 'ink'})`,
            'marker-start': lk.both ? `url(#${idBase}-arr-${tones.includes(lk.tone) ? lk.tone : 'ink'})` : undefined,
          });
          pg.append(path);
          if (lk.label) {
            const lx = 0.25 * x1 + 0.5 * mx + 0.25 * x2;
            const ly = 0.25 * y1 + 0.5 * my + 0.25 * y2 - 7;
            const pillW = lk.label.length * 6.5 + 16;
            pg.append(el('rect', { x: lx - pillW / 2, y: ly - 12.5, width: pillW, height: 18, rx: 5, fill: 'var(--vz-bg)', stroke: 'var(--vz-line)', 'stroke-width': 0.8, opacity: '0.96', 'data-keep': '1' }));
            pg.append(el('text', { x: lx, y: ly, 'font-family': font, 'font-size': 11, 'font-weight': 600, fill: colorOf(lk.tone), 'text-anchor': 'middle' }, lk.label));
          }
        });

        svg.append(pg);
      });

      const wrap = document.createElement('div');
      wrap.className = 'vzsc-stage vz-viewable';
      wrap.tabIndex = 0;
      wrap.append(svg);
      const parts = [wrap];
      const cap = this.getAttribute('caption');
      if (cap) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzsc-caption', textContent: cap }));
      this.replaceChildren(...parts);

      // Measure bubbles against real rendered DOM fonts before applying Rough.js
      bubblesToMeasure.forEach(b => b._measure?.());
      if (sketch) applyRough(svg);

      const openView = () => VZ.openLightbox(wrap, { node: svg, exportable: true, filename: 'scene.svg' });
      wrap.addEventListener('click', e => {
        if (e.target.closest('.vz-tools-bar')) return;
        openView();
      });
      wrap.addEventListener('keydown', e => {
        if (e.target !== wrap) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(); }
      });
      if (this.hasAttribute('exportable') || !this.hasAttribute('no-tools')) {
        VZ.attachExportBar(wrap, () => svg, { filename: 'scene.svg', lightbox: true });
      }
    }
  }

  VZ.parseSceneDSL = parseSceneDSL;
  VZ.define('vz-scene', VzScene);
})();
