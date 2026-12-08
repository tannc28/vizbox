/* vz-graph — auto-laid-out architecture & dependency graph with compound clusters (Cytoscape + dagre).
   <vz-graph height="340" [direction="LR|TB"]>
     <script type="application/json">{
       "groups": [{ "id": "edge", "label": "Edge Site" }],
       "nodes": [{ "id": "api", "label": "API", "group": "service", "parent": "edge", "note": "…" }],
       "edges": [{ "from": "api", "to": "db", "label": "SQL", "dashed": true }]
     }</script>
   </vz-graph>
   Supports compound clusters (`groups` + node `parent`), live theme updates, click-to-inspect notes. */
(() => {
  const NARROW = 560;
  const SHAPES = { service: 'round-rectangle', db: 'barrel', queue: 'cut-rectangle', device: 'rectangle', external: 'hexagon', user: 'ellipse', other: 'round-rectangle' };
  const TONES = { service: '--vz-accent2', db: '--vz-ok', queue: '--vz-warn', device: '--vz-ink2', external: '--vz-idea', user: '--vz-accent', other: '--vz-muted' };
  let registered = false;

  class VzGraph extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let data;
      try { data = JSON.parse(VZ.payload(this).text); } catch (e) { return VZ.fail(this, `vz-graph: invalid JSON — ${e.message}`); }
      const clusters = data.groups || [], nodes = data.nodes || [], edges = data.edges || [];
      const ids = new Set([...clusters.map(c => c.id), ...nodes.map(n => n.id)]);
      const unknown = [...new Set(edges.flatMap(e => [e.from, e.to]).filter(id => !ids.has(id)))];
      if (unknown.length) return VZ.fail(this, `vz-graph: edges point to unknown node ids: ${unknown.join(', ')}`);

      this.innerHTML = '<div class="dgraph-bar">' + VZ.button('fit', 'fit', VZ.t('fit'), { sm: true })
        + VZ.button('in', 'plus', VZ.t('zoomIn'), { iconOnly: true, sm: true }) + VZ.button('out', 'minus', VZ.t('zoomOut'), { iconOnly: true, sm: true })
        + '<span class="sp"></span><span class="dgraph-legend"></span></div><div class="dgraph-box"></div>'
        + `<div class="dgraph-note muted">${VZ.esc(VZ.t('graphHint'))}</div>`;
      const box = this.querySelector('.dgraph-box');
      box.style.height = `${parseInt(this.getAttribute('height'), 10) || 340}px`;
      try { await VZ.lib('cytoscape'); } catch (e) { return VZ.fail(this, `vz-graph: ${e.message}`); }
      if (!registered && window.cytoscapeDagre) { try { cytoscape.use(window.cytoscapeDagre); } catch {} registered = true; }

      const v = n => VZ.token(n);
      const groups = [...new Set(nodes.map(n => n.group || 'other'))];
      const legendEl = this.querySelector('.dgraph-legend');
      const renderLegend = () => {
        legendEl.innerHTML = groups.map(g => {
          const tok = TONES[g] || TONES.other;
          return `<span><i style="border-color:var(${tok}, ${v(tok)})"></i>${VZ.esc(g)}</span>`;
        }).join('');
      };
      renderLegend();

      const buildStyle = () => {
        const labelWidth = n => Math.max(90, Math.min(200, (n.data('label') || '').length * 7.4 + 28));
        return [
          { selector: 'node[!isCluster]', style: { label: 'data(label)', shape: 'data(shape)', 'background-color': v('--vz-surface'), 'border-width': 2, 'border-color': 'data(color)', color: v('--vz-ink'), 'font-size': 12, 'font-family': v('--vz-sans'), 'text-valign': 'center', 'text-halign': 'center', 'text-wrap': 'wrap', 'text-max-width': 180, width: labelWidth, height: 40 } },
          { selector: 'node[?isCluster]', style: { label: 'data(label)', 'background-color': v('--vz-code'), 'background-opacity': 0.55, 'border-width': 1.5, 'border-style': 'dashed', 'border-color': v('--vz-line'), color: v('--vz-ink2'), 'font-size': 11, 'font-weight': 700, 'text-valign': 'top', 'text-halign': 'center', 'text-margin-y': -6, padding: 18 } },
          { selector: 'edge', style: { width: 1.6, 'line-color': v('--vz-muted'), 'target-arrow-color': v('--vz-muted'), 'target-arrow-shape': 'triangle', 'curve-style': 'bezier', label: 'data(label)', 'font-size': 10.5, 'font-family': v('--vz-sans'), color: v('--vz-ink2'), 'text-background-color': v('--vz-bg'), 'text-background-opacity': 1, 'text-background-padding': 2 } },
          { selector: 'edge[?dashed]', style: { 'line-style': 'dashed' } },
          { selector: ':selected', style: { 'border-width': 3.5, 'border-color': v('--vz-accent'), 'line-color': v('--vz-accent'), 'target-arrow-color': v('--vz-accent') } },
        ];
      };
      const layoutFor = width => ({
        name: registered ? 'dagre' : 'breadthfirst', directed: true, padding: 24, nodeSep: 40, rankSep: 86, edgeSep: 16,
        rankDir: (this.getAttribute('direction') || 'LR') === 'LR' && width < NARROW ? 'TB' : (this.getAttribute('direction') || 'LR'),
      });
      const cy = cytoscape({
        container: box,
        elements: [
          ...clusters.map(c => ({ data: { id: c.id, label: c.label || c.id, isCluster: true } })),
          ...nodes.map(n => ({ data: { id: n.id, label: n.label || n.id, note: n.note || '', parent: n.parent || undefined, shape: SHAPES[n.group] || SHAPES.other, color: v(TONES[n.group] || TONES.other) } })),
          ...edges.map((e, i) => ({ data: { id: `e${i}`, source: e.from, target: e.to, label: e.label || '', dashed: !!e.dashed } })),
        ],
        style: buildStyle(),
        layout: layoutFor(box.clientWidth),
        userZoomingEnabled: false, boxSelectionEnabled: false,
      });
      const note = this.querySelector('.dgraph-note');
      cy.on('tap', 'node[!isCluster]', e => {
        const d = e.target.data();
        note.classList.remove('muted');
        note.innerHTML = `<b>${VZ.esc(d.label)}</b>${d.note ? ` — ${d.note}` : ''}`;
      });
      const center = () => ({ x: box.clientWidth / 2, y: box.clientHeight / 2 });
      this.querySelector('.dgraph-bar').addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'fit') cy.fit(undefined, 24);
        if (a === 'in') cy.zoom({ level: cy.zoom() * 1.25, renderedPosition: center() });
        if (a === 'out') cy.zoom({ level: cy.zoom() / 1.25, renderedPosition: center() });
      });
      let narrow = box.clientWidth < NARROW;
      this._ro = new ResizeObserver(() => {
        cy.resize();
        const now = box.clientWidth < NARROW;
        if (now !== narrow && (this.getAttribute('direction') || 'LR') === 'LR') { narrow = now; cy.layout(layoutFor(box.clientWidth)).run(); }
        cy.fit(undefined, 24);
      });
      this._ro.observe(box);
      this._onTheme = () => {
        renderLegend();
        nodes.forEach(n => cy.getElementById(n.id)?.data('color', v(TONES[n.group] || TONES.other)));
        cy.style(buildStyle());
      };
      document.addEventListener('vz:theme', this._onTheme);
      this.cy = cy;
    }
    disconnectedCallback() {
      this._ro?.disconnect();
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
      this.cy?.destroy();
    }
  }
  VZ.define('vz-graph', VzGraph);
})();
