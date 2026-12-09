/* vz-3d — on-demand declarative 3D scenes (layers, surface, globe, model) powered by Three.js ESM + instant vector fallback.
   <vz-3d type="layers|surface|globe|model" [height="360"] [title="…"] [rotate] [src="model.glb"]>
     <script type="text/plain">
       layer Edge (info)    : Web Client, CDN
       layer API  (accent)  : Gateway, Auth, Order Service
       layer Data (ok)      : Postgres, Redis, Object Store
       link Web Client -> Gateway
       link Order Service -> Postgres
     </script>
   </vz-3d>
   In Markdown: ```3d layers|surface|globe|model fence.
   Zero bytes bundled into vendor/ — dynamically imports Three.js ESM from jsDelivr only when scrolled into view,
   renders an interactive rotatable 3D vector projection immediately (works offline over file:// & in PDF print),
   auto-pauses off-screen to save GPU, adapts live across all 6 themes, and exports 2x PNG snapshots. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/+esm';
  const ORBIT_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js/+esm';
  const GLTF_CDN  = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js/+esm';
  let threePromise = null;

  const svgEl = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };

  // Safe zero-eval recursive-descent math evaluator for 3D surfaces z = f(x, y)
  const MATH_FNS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp,
    sqrt: v => Math.sqrt(Math.max(0, v)), abs: Math.abs,
    log: v => Math.log(Math.max(1e-6, v)), pow: Math.pow,
    min: Math.min, max: Math.max, atan: Math.atan, tanh: Math.tanh,
  };

  function compileMathExpr(expr) {
    const tokens = [];
    const s = String(expr || 'sin(r) / (r + 0.5)').trim();
    let i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) { i++; continue; }
      if (/[0-9.]/.test(s[i])) {
        let j = i;
        while (j < s.length && /[0-9.eE]/.test(s[j])) j++;
        tokens.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
        i = j; continue;
      }
      if (/[A-Za-z_]/.test(s[i])) {
        let j = i;
        while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
        tokens.push({ t: 'id', v: s.slice(i, j).toLowerCase() });
        i = j; continue;
      }
      if ('+-*/^(),'.includes(s[i])) { tokens.push({ t: 'op', v: s[i++] }); continue; }
      i++;
    }
    return (x, y) => {
      let p = 0;
      const r = Math.hypot(x, y);
      const peek = () => tokens[p];
      const eat = v => { const c = tokens[p]; if (c && c.v === v) { p++; return true; } return false; };
      const parseExpr = () => {
        let left = parseTerm();
        while (peek()?.t === 'op' && (peek().v === '+' || peek().v === '-')) {
          const op = tokens[p++].v;
          const right = parseTerm();
          left = op === '+' ? left + right : left - right;
        }
        return left;
      };
      const parseTerm = () => {
        let left = parsePow();
        while (peek()?.t === 'op' && (peek().v === '*' || peek().v === '/')) {
          const op = tokens[p++].v;
          const right = parsePow();
          left = op === '*' ? left * right : (Math.abs(right) < 1e-9 ? 0 : left / right);
        }
        return left;
      };
      const parsePow = () => {
        let base = parseUnary();
        if (peek()?.t === 'op' && peek().v === '^') {
          p++;
          base = Math.pow(base, parsePow());
        }
        return base;
      };
      const parseUnary = () => {
        if (eat('-')) return -parseUnary();
        if (eat('+')) return parseUnary();
        return parsePrimary();
      };
      const parsePrimary = () => {
        const cur = peek();
        if (!cur) return 0;
        if (cur.t === 'num') { p++; return cur.v; }
        if (cur.t === 'op' && cur.v === '(') {
          p++;
          const val = parseExpr();
          eat(')');
          return val;
        }
        if (cur.t === 'id') {
          p++;
          if (cur.v === 'x') return x;
          if (cur.v === 'y') return y;
          if (cur.v === 'r') return r;
          if (cur.v === 'pi') return Math.PI;
          if (cur.v === 'e') return Math.E;
          if (MATH_FNS[cur.v] && eat('(')) {
            const args = [parseExpr()];
            while (eat(',')) args.push(parseExpr());
            eat(')');
            return MATH_FNS[cur.v](...args);
          }
        }
        return 0;
      };
      const res = parseExpr();
      return Number.isFinite(res) ? res : 0;
    };
  }

  function parse3dDSL(raw, defaultType = 'layers') {
    const lines = String(raw || '').replace(/\r/g, '').split('\n');
    const out = {
      type: String(defaultType || 'layers').toLowerCase(),
      layers: [],
      links: [],
      expr: 'cos(r) * exp(-0.18 * r)',
      range: [-3.2, 3.2],
      zScale: 1.35,
      points: [],
      arcs: [],
      modelSrc: '',
      caption: '',
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;

      const typeM = line.match(/^type\s*:\s*(layers|surface|globe|model)$/i);
      if (typeM) { out.type = typeM[1].toLowerCase(); continue; }

      const lm = line.match(/^layer\s+([^(:]+?)(?:\s*\((accent|info|ok|warn|bad|idea)\))?\s*:\s*(.+)$/i);
      if (lm) {
        const nodes = lm[3].split(',').map(s => s.trim()).filter(Boolean);
        out.layers.push({ name: lm[1].trim(), tone: (lm[2] || 'accent').toLowerCase(), nodes });
        continue;
      }

      const lkm = line.match(/^link\s+(.+?)\s*->\s*(.+?)(?:\s*\((accent|info|ok|warn|bad|idea)\))?$/i);
      if (lkm) {
        out.links.push({ from: lkm[1].trim(), to: lkm[2].trim(), tone: (lkm[3] || 'accent').toLowerCase() });
        continue;
      }

      const fm = line.match(/^(?:fn|z|expr)\s*[:=]\s*(.+)$/i);
      if (fm) { out.expr = fm[1].trim(); continue; }

      const rng = line.match(/^range\s*:\s*(-?\d+(?:\.\d+)?)\s*\.\.\s*(-?\d+(?:\.\d+)?)$/i);
      if (rng) { out.range = [parseFloat(rng[1]), parseFloat(rng[2])]; continue; }

      const pm = line.match(/^pin\s+([^|]+?)\s*\|\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*\|\s*(accent|info|ok|warn|bad|idea))?/i);
      if (pm) {
        out.points.push({ name: pm[1].trim(), lat: parseFloat(pm[2]), lon: parseFloat(pm[3]), tone: (pm[4] || 'accent').toLowerCase() });
        continue;
      }

      const am = line.match(/^arc\s+(.+?)\s*->\s*(.+?)(?:\s*\|\s*(.+))?$/i);
      if (am) {
        out.arcs.push({ from: am[1].trim(), to: am[2].trim(), label: (am[3] || '').trim() });
        continue;
      }

      const mm = line.match(/^(?:src|model)\s*:\s*(.+)$/i);
      if (mm) { out.modelSrc = mm[1].trim(); continue; }
    }

    if (out.type === 'layers' && !out.layers.length) {
      out.layers = [
        { name: 'Edge', tone: 'info', nodes: ['Browser', 'CDN'] },
        { name: 'Compute', tone: 'accent', nodes: ['API', 'Worker'] },
        { name: 'Storage', tone: 'ok', nodes: ['Postgres', 'Cache'] },
      ];
      out.links = [{ from: 'Browser', to: 'API', tone: 'accent' }, { from: 'API', to: 'Postgres', tone: 'ok' }];
    }
    if (out.type === 'globe' && !out.points.length) {
      out.points = [
        { name: 'San Francisco', lat: 37.77, lon: -122.42, tone: 'accent' },
        { name: 'London', lat: 51.51, lon: -0.13, tone: 'info' },
        { name: 'Singapore', lat: 1.35, lon: 103.82, tone: 'ok' },
        { name: 'Tokyo', lat: 35.68, lon: 139.69, tone: 'idea' },
      ];
      out.arcs = [
        { from: 'San Francisco', to: 'London', label: '132 ms' },
        { from: 'London', to: 'Singapore', label: '154 ms' },
        { from: 'Singapore', to: 'Tokyo', label: '68 ms' },
      ];
    }
    return out;
  }

  // Pure 3D -> 2D perspective projection for instant offline / print / zero-WebGL interactive SVG rendering
  function project(x, y, z, yaw, pitch, cx, cy, scale) {
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = x * cyaw - z * syaw;
    const z1 = x * syaw + z * cyaw;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const persp = 9.5 / Math.max(2.4, 9.5 - z2);
    return { x: cx + x1 * scale * persp, y: cy - y2 * scale * persp, z: z2 };
  }

  function toneColor(tone) {
    const map = {
      accent: 'var(--vz-accent)', info: 'var(--vz-accent2)',
      ok: 'var(--vz-ok)', warn: 'var(--vz-warn)', bad: 'var(--vz-bad)', idea: 'var(--vz-idea)',
    };
    return map[tone] || map.accent;
  }

  function toneFill(tone) {
    const map = {
      accent: 'var(--vz-accent-soft)', info: 'var(--vz-info-bg)',
      ok: 'var(--vz-ok-bg)', warn: 'var(--vz-warn-bg)', bad: 'var(--vz-bad-bg)', idea: 'var(--vz-idea-bg)',
    };
    return map[tone] || map.accent;
  }

  function renderVector3D(svg, data, yaw, pitch) {
    const W = 760, H = 360, cx = W / 2, cy = H / 2 + 8;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.replaceChildren();

    if (data.type === 'layers') {
      const n = data.layers.length;
      const spreadY = n > 1 ? 2.5 / (n - 1) : 0;
      const nodeCoords = new Map();
      const planes = data.layers.map((layer, idx) => ({
        layer,
        y: (n - 1) / 2 * spreadY - idx * spreadY,
      }));
      // Painter's order: bottom plane first
      planes.slice().reverse().forEach(({ layer, y }) => {
        const pw = 2.75, pd = 1.45;
        const corners = [
          project(-pw, y, -pd, yaw, pitch, cx, cy, 86),
          project(pw, y, -pd, yaw, pitch, cx, cy, 86),
          project(pw, y, pd, yaw, pitch, cx, cy, 86),
          project(-pw, y, pd, yaw, pitch, cx, cy, 86),
        ];
        const col = toneColor(layer.tone);
        svg.append(svgEl('polygon', {
          points: corners.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
          fill: toneFill(layer.tone), stroke: col, 'stroke-width': 1.5, 'fill-opacity': 0.88,
        }));
        const lblPt = project(-pw - 0.15, y, pd + 0.15, yaw, pitch, cx, cy, 86);
        svg.append(svgEl('text', {
          x: lblPt.x, y: lblPt.y + 4, 'text-anchor': 'end',
          'font-family': 'var(--vz-mono)', 'font-size': 11, 'font-weight': 700, fill: col,
        }, layer.name.toUpperCase()));

        const k = layer.nodes.length;
        layer.nodes.forEach((name, ni) => {
          const nx = k === 1 ? 0 : -1.7 + (ni / (k - 1)) * 3.4;
          const base = project(nx, y + 0.08, 0, yaw, pitch, cx, cy, 86);
          const top = project(nx, y + 0.42, 0, yaw, pitch, cx, cy, 86);
          nodeCoords.set(name.toLowerCase(), { x: top.x, y: top.y, world: [nx, y + 0.25, 0] });
          const bw = Math.max(76, Math.min(130, name.length * 7.2 + 22));
          svg.append(svgEl('rect', {
            x: base.x - bw / 2, y: top.y - 12, width: bw, height: 26, rx: 7,
            fill: 'var(--vz-surface-2, var(--vz-bg))', stroke: col, 'stroke-width': 1.4,
          }));
          svg.append(svgEl('text', {
            x: base.x, y: top.y + 5, 'text-anchor': 'middle',
            'font-family': 'var(--vz-sans)', 'font-size': 11.5, 'font-weight': 620, fill: 'var(--vz-ink)',
          }, name));
        });
      });

      for (const lk of data.links) {
        const a = nodeCoords.get(lk.from.toLowerCase());
        const b = nodeCoords.get(lk.to.toLowerCase());
        if (!a || !b) continue;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 14;
        svg.append(svgEl('path', {
          d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
          fill: 'none', stroke: toneColor(lk.tone), 'stroke-width': 2, 'stroke-dasharray': '5 3',
        }));
        svg.append(svgEl('circle', { cx: b.x, cy: b.y, r: 3.8, fill: toneColor(lk.tone) }));
      }
      return;
    }

    if (data.type === 'surface') {
      const fn = compileMathExpr(data.expr);
      const [lo, hi] = data.range;
      const steps = 16;
      const grid = [];
      let minZ = Infinity, maxZ = -Infinity;
      for (let iy = 0; iy <= steps; iy++) {
        const row = [];
        const vy = lo + (iy / steps) * (hi - lo);
        for (let ix = 0; ix <= steps; ix++) {
          const vx = lo + (ix / steps) * (hi - lo);
          const vz = Math.max(-2.5, Math.min(2.5, fn(vx, vy)));
          minZ = Math.min(minZ, vz);
          maxZ = Math.max(maxZ, vz);
          const nx = (ix / steps - 0.5) * 4.4;
          const nz = (iy / steps - 0.5) * 4.4;
          row.push({ pt: project(nx, vz * data.zScale, nz, yaw, pitch, cx, cy + 12, 74), vz });
        }
        grid.push(row);
      }
      const quads = [];
      for (let iy = 0; iy < steps; iy++) {
        for (let ix = 0; ix < steps; ix++) {
          const a = grid[iy][ix], b = grid[iy][ix + 1], c = grid[iy + 1][ix + 1], d = grid[iy + 1][ix];
          const avgZ = (a.pt.z + b.pt.z + c.pt.z + d.pt.z) / 4;
          const avgV = (a.vz + b.vz + c.vz + d.vz) / 4;
          const t = (avgV - minZ) / Math.max(1e-5, maxZ - minZ);
          quads.push({ pts: [a.pt, b.pt, c.pt, d.pt], avgZ, t });
        }
      }
      quads.sort((p, q) => p.avgZ - q.avgZ);
      for (const q of quads) {
        const hue = Math.round(215 - q.t * 140);
        const lit = Math.round(44 + q.t * 18);
        svg.append(svgEl('polygon', {
          points: q.pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
          fill: `hsl(${hue}, 74%, ${lit}%)`,
          'fill-opacity': 0.84,
          stroke: 'var(--vz-bg)',
          'stroke-width': 0.65,
        }));
      }
      svg.append(svgEl('text', {
        x: 16, y: H - 14, 'font-family': 'var(--vz-mono)', 'font-size': 11, fill: 'var(--vz-muted)',
      }, `z = ${data.expr}`));
      return;
    }

    if (data.type === 'globe') {
      const R = 1.95;
      svg.append(svgEl('circle', {
        cx, cy, r: R * 76, fill: 'var(--vz-info-bg)', stroke: 'var(--vz-accent)', 'stroke-width': 1.4, 'fill-opacity': 0.5,
      }));
      // Latitude & longitude wireframe lines
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = lat * Math.PI / 180;
        const pts = [];
        for (let lon = 0; lon <= 360; lon += 12) {
          const lam = lon * Math.PI / 180;
          const p = project(R * Math.cos(phi) * Math.cos(lam), R * Math.sin(phi), R * Math.cos(phi) * Math.sin(lam), yaw, pitch, cx, cy, 76);
          if (p.z > -0.25) pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        }
        if (pts.length > 2) svg.append(svgEl('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--vz-line-strong)', 'stroke-width': 0.8, opacity: 0.6 }));
      }
      for (let lon = 0; lon < 180; lon += 30) {
        const lam = lon * Math.PI / 180;
        const pts = [];
        for (let lat = -90; lat <= 90; lat += 10) {
          const phi = lat * Math.PI / 180;
          const p = project(R * Math.cos(phi) * Math.cos(lam), R * Math.sin(phi), R * Math.cos(phi) * Math.sin(lam), yaw, pitch, cx, cy, 76);
          if (p.z > -0.25) pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        }
        if (pts.length > 2) svg.append(svgEl('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--vz-line-strong)', 'stroke-width': 0.8, opacity: 0.6 }));
      }
      const pMap = new Map();
      const latLonTo3D = (lat, lon, rad = R) => {
        const phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
        return [rad * Math.cos(phi) * Math.cos(lam), rad * Math.sin(phi), rad * Math.cos(phi) * Math.sin(lam)];
      };
      for (const pt of data.points) {
        const [wx, wy, wz] = latLonTo3D(pt.lat, pt.lon);
        const p = project(wx, wy, wz, yaw, pitch, cx, cy, 76);
        pMap.set(pt.name.toLowerCase(), { ...pt, p, w: [wx, wy, wz] });
      }
      for (const arc of data.arcs) {
        const a = pMap.get(arc.from.toLowerCase()), b = pMap.get(arc.to.toLowerCase());
        if (!a || !b) continue;
        const midW = [(a.w[0] + b.w[0]) * 0.66, (a.w[1] + b.w[1]) * 0.66, (a.w[2] + b.w[2]) * 0.66];
        const mp = project(midW[0], midW[1], midW[2], yaw, pitch, cx, cy, 76);
        svg.append(svgEl('path', {
          d: `M ${a.p.x.toFixed(1)} ${a.p.y.toFixed(1)} Q ${mp.x.toFixed(1)} ${mp.y.toFixed(1)}, ${b.p.x.toFixed(1)} ${b.p.y.toFixed(1)}`,
          fill: 'none', stroke: 'var(--vz-accent)', 'stroke-width': 2, 'stroke-linecap': 'round',
        }));
        if (arc.label) {
          svg.append(svgEl('text', {
            x: mp.x, y: mp.y - 5, 'text-anchor': 'middle',
            'font-family': 'var(--vz-mono)', 'font-size': 10, 'font-weight': 600, fill: 'var(--vz-accent)',
          }, arc.label));
        }
      }
      for (const item of pMap.values()) {
        const col = toneColor(item.tone);
        svg.append(svgEl('circle', { cx: item.p.x, cy: item.p.y, r: 5, fill: col, stroke: 'var(--vz-bg)', 'stroke-width': 1.6 }));
        svg.append(svgEl('text', {
          x: item.p.x + 8, y: item.p.y + 4,
          'font-family': 'var(--vz-sans)', 'font-size': 11.2, 'font-weight': 620, fill: 'var(--vz-ink)',
        }, item.name));
      }
      return;
    }

    // Fallback card for model mode when offline
    svg.append(svgEl('rect', {
      x: cx - 170, y: cy - 48, width: 340, height: 96, rx: 12,
      fill: 'var(--vz-surface-2, var(--vz-bg))', stroke: 'var(--vz-line-strong)', 'stroke-width': 1.4,
    }));
    svg.append(svgEl('text', {
      x: cx, y: cy - 6, 'text-anchor': 'middle',
      'font-family': 'var(--vz-sans)', 'font-size': 13.5, 'font-weight': 650, fill: 'var(--vz-ink)',
    }, '3D GLB/GLTF Model Viewer'));
    svg.append(svgEl('text', {
      x: cx, y: cy + 18, 'text-anchor': 'middle',
      'font-family': 'var(--vz-mono)', 'font-size': 11, fill: 'var(--vz-muted)',
    }, data.modelSrc || 'Provide src="model.glb"'));
  }

  function loadThreeESM() {
    if (typeof location !== 'undefined' && location.protocol === 'file:') {
      return Promise.reject(new Error('offline file:// mode uses instant vector 3D'));
    }
    if (!threePromise) {
      threePromise = Promise.all([import(THREE_CDN), import(ORBIT_CDN)]).then(([THREE, { OrbitControls }]) => ({ THREE, OrbitControls }));
    }
    return threePromise;
  }

  function resolveHex(elRef, varName, fallback) {
    const val = getComputedStyle(elRef).getPropertyValue(varName).trim();
    return val || fallback;
  }

  function makeLabelSprite(THREE, text, colorHex, bgHex) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    const w = Math.ceil(ctx.measureText(text).width) + 36;
    c.width = Math.max(120, w); c.height = 54;
    ctx.fillStyle = bgHex;
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 4, c.width - 8, c.height - 8, 12);
    ctx.fill(); ctx.stroke();
    ctx.font = '600 26px Inter, system-ui, sans-serif';
    ctx.fillStyle = colorHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 1);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(c.width / 120, c.height / 120, 1);
    return sp;
  }

  if (typeof window !== 'undefined' && window.VZ) {
    window.VZ.parse3dDSL = parse3dDSL;
    window.VZ.compileMathExpr = compileMathExpr;
  }

  if (typeof customElements !== 'undefined' && typeof window !== 'undefined' && window.VZ) {
    class Vz3D extends HTMLElement {
      connectedCallback() {
        if (this._init) return;
        this._init = true;
        try {
          const { text } = VZ.payload(this);
          this._raw = text;
          this._data = parse3dDSL(text, this.getAttribute('type') || 'layers');
          if (this.getAttribute('src')) this._data.modelSrc = this.getAttribute('src');
          this._yaw = this._data.type === 'globe' ? -1.45 : -0.62;
          this._pitch = this._data.type === 'globe' ? 0.28 : 0.44;
          this._autoRotate = this.hasAttribute('rotate');
          this._visible = true;
          this._buildUI();
          this._renderVector();
          this._tryUpgradeWebGL();
          this._onTheme = () => {
            this._renderVector();
            if (this._rebuildWebGL) this._rebuildWebGL();
          };
          document.addEventListener('vz:theme', this._onTheme);
        } catch (err) {
          VZ.fail(this, 'vz-3d', err);
        }
      }

      disconnectedCallback() {
        if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
        if (this._raf) cancelAnimationFrame(this._raf);
        if (this._io) this._io.disconnect();
        if (this._renderer) { try { this._renderer.dispose(); } catch {} }
      }

      _buildUI() {
        const h = parseInt(this.getAttribute('height') || '340', 10) || 340;
        const wrap = document.createElement('div');
        wrap.className = 'vz3d-frame';

        const bar = document.createElement('div');
        bar.className = 'vz3d-bar';
        const title = this.getAttribute('title') || `3D ${this._data.type}`;
        bar.innerHTML = `<span class="vz3d-title">${VZ.esc(title)}</span>`
          + `<span class="vz3d-pill" data-badge>Vector 3D</span>`
          + `<span class="vz3d-sp"></span>`
          + `<button type="button" class="vz-btn sm" data-act="rotate" aria-pressed="${this._autoRotate}">Auto-rotate</button>`
          + `<button type="button" class="vz-btn sm" data-act="reset">Reset</button>`
          + `<button type="button" class="vz-btn sm" data-act="snap">PNG</button>`;

        const stage = document.createElement('div');
        stage.className = 'vz3d-stage';
        stage.style.height = `${h}px`;

        const svg = svgEl('svg', { class: 'vz3d-svg', role: 'img', 'aria-label': title });
        stage.append(svg);

        // Drag-to-orbit works even in Vector 3D fallback mode!
        let dragging = false, lx = 0, ly = 0;
        svg.addEventListener('pointerdown', e => {
          dragging = true; lx = e.clientX; ly = e.clientY;
          svg.setPointerCapture?.(e.pointerId);
        });
        svg.addEventListener('pointermove', e => {
          if (!dragging) return;
          this._yaw += (e.clientX - lx) * 0.01;
          this._pitch = Math.max(-1.1, Math.min(1.25, this._pitch + (e.clientY - ly) * 0.008));
          lx = e.clientX; ly = e.clientY;
          this._renderVector();
        });
        svg.addEventListener('pointerup', () => { dragging = false; });

        bar.querySelector('[data-act="rotate"]').onclick = (e) => {
          this._autoRotate = !this._autoRotate;
          e.currentTarget.setAttribute('aria-pressed', String(this._autoRotate));
          if (this._controls) this._controls.autoRotate = this._autoRotate;
        };
        bar.querySelector('[data-act="reset"]').onclick = () => {
          this._yaw = this._data.type === 'globe' ? -1.45 : -0.62;
          this._pitch = this._data.type === 'globe' ? 0.28 : 0.44;
          this._renderVector();
          if (this._resetCam) this._resetCam();
        };
        bar.querySelector('[data-act="snap"]').onclick = () => {
          if (this._renderer?.domElement) {
            const url = this._renderer.domElement.toDataURL('image/png');
            const a = Object.assign(document.createElement('a'), { href: url, download: `${VZ.slug(title) || 'scene-3d'}.png` });
            a.click();
            VZ.toast('Downloaded 3D PNG');
          } else {
            VZ.exportPNG(svg, { scale: 2, mode: 'download', filename: `${VZ.slug(title) || 'scene-3d'}.png` });
          }
        };

        wrap.append(bar, stage);
        this.replaceChildren(wrap);
        this._svg = svg;
        this._stage = stage;
        this._badge = bar.querySelector('[data-badge]');

        const cap = this.getAttribute('caption');
        if (cap) {
          const c = document.createElement('div');
          c.className = 'vz3d-cap';
          c.textContent = cap;
          this.append(c);
        }
      }

      _renderVector() {
        if (this._svg) renderVector3D(this._svg, this._data, this._yaw, this._pitch);
      }

      async _tryUpgradeWebGL() {
        if (this.hasAttribute('vector') || this.getAttribute('renderer') === 'svg') return;
        // Quick WebGL probe before downloading Three.js
        let probe;
        try {
          probe = document.createElement('canvas');
          if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return;
        } catch { return; }

        let THREE, OrbitControls;
        try {
          ({ THREE, OrbitControls } = await loadThreeESM());
        } catch { return; } // Cleanly stay in interactive Vector 3D mode offline
        if (!this.isConnected) return;

        const w = this._stage.clientWidth || 720;
        const h = this._stage.clientHeight || 340;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.domElement.className = 'vz3d-canvas';

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
        const setDefaultCam = () => {
          if (this._data.type === 'globe') camera.position.set(0, 1.4, 5.8);
          else if (this._data.type === 'surface') camera.position.set(5.4, 4.4, 5.4);
          else camera.position.set(5.6, 3.8, 6.4);
          camera.lookAt(0, 0, 0);
        };
        setDefaultCam();

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.autoRotate = this._autoRotate;
        controls.autoRotateSpeed = 1.1;

        this._renderer = renderer;
        this._controls = controls;
        this._resetCam = () => { setDefaultCam(); controls.target.set(0, 0, 0); controls.update(); };

        const buildSceneContent = async () => {
          scene.clear();
          const ink = resolveHex(this, '--vz-ink', '#111110');
          const surface = resolveHex(this, '--vz-surface-2', '#ffffff');
          const accent = resolveHex(this, '--vz-accent', '#1d4ed8');
          const accent2 = resolveHex(this, '--vz-accent2', '#0f766e');
          const ok = resolveHex(this, '--vz-ok', '#15803d');
          const warn = resolveHex(this, '--vz-warn', '#b45309');
          const bad = resolveHex(this, '--vz-bad', '#b91c1c');
          const idea = resolveHex(this, '--vz-idea', '#6d28d9');
          const tHex = { accent, info: accent2, ok, warn, bad, idea };

          scene.add(new THREE.AmbientLight(0xffffff, 0.85));
          const key = new THREE.DirectionalLight(0xffffff, 1.15);
          key.position.set(6, 9, 7);
          scene.add(key);
          const rim = new THREE.DirectionalLight(accent, 0.45);
          rim.position.set(-6, 3, -5);
          scene.add(rim);

          if (this._data.type === 'layers') {
            const n = this._data.layers.length;
            const spreadY = n > 1 ? 2.5 / (n - 1) : 0;
            const coords = new Map();
            this._data.layers.forEach((layer, idx) => {
              const y = (n - 1) / 2 * spreadY - idx * spreadY;
              const col = new THREE.Color(tHex[layer.tone] || accent);
              const plane = new THREE.Mesh(
                new THREE.BoxGeometry(5.2, 0.08, 2.5),
                new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.22, roughness: 0.35 })
              );
              plane.position.set(0, y, 0);
              scene.add(plane);
              const edge = new THREE.LineSegments(
                new THREE.EdgesGeometry(new THREE.BoxGeometry(5.2, 0.08, 2.5)),
                new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.7 })
              );
              edge.position.copy(plane.position);
              scene.add(edge);

              const lbl = makeLabelSprite(THREE, layer.name.toUpperCase(), tHex[layer.tone] || accent, surface);
              lbl.position.set(-3.2, y + 0.15, 1.25);
              scene.add(lbl);

              const k = layer.nodes.length;
              layer.nodes.forEach((name, ni) => {
                const nx = k === 1 ? 0 : -1.7 + (ni / (k - 1)) * 3.4;
                const box = new THREE.Mesh(
                  new THREE.BoxGeometry(0.88, 0.34, 0.72),
                  new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.12 })
                );
                box.position.set(nx, y + 0.22, 0);
                scene.add(box);
                const nl = makeLabelSprite(THREE, name, ink, surface);
                nl.position.set(nx, y + 0.66, 0);
                nl.scale.multiplyScalar(0.82);
                scene.add(nl);
                coords.set(name.toLowerCase(), new THREE.Vector3(nx, y + 0.22, 0));
              });
            });

            for (const lk of this._data.links) {
              const a = coords.get(lk.from.toLowerCase()), b = coords.get(lk.to.toLowerCase());
              if (!a || !b) continue;
              const mid = a.clone().add(b).multiplyScalar(0.5);
              mid.z += 0.55;
              const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
              const tube = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 24, 0.035, 8, false),
                new THREE.MeshStandardMaterial({ color: new THREE.Color(tHex[lk.tone] || accent), emissive: new THREE.Color(tHex[lk.tone] || accent), emissiveIntensity: 0.35 })
              );
              scene.add(tube);
            }
          } else if (this._data.type === 'surface') {
            const fn = compileMathExpr(this._data.expr);
            const [lo, hi] = this._data.range;
            const seg = 38;
            const geo = new THREE.PlaneGeometry(4.6, 4.6, seg, seg);
            geo.rotateX(-Math.PI / 2);
            const posAttr = geo.attributes.position;
            const zs = [];
            let minZ = Infinity, maxZ = -Infinity;
            for (let i = 0; i < posAttr.count; i++) {
              const vx = lo + ((posAttr.getX(i) + 2.3) / 4.6) * (hi - lo);
              const vy = lo + ((posAttr.getZ(i) + 2.3) / 4.6) * (hi - lo);
              const vz = Math.max(-2.5, Math.min(2.5, fn(vx, vy)));
              zs.push(vz);
              minZ = Math.min(minZ, vz); maxZ = Math.max(maxZ, vz);
              posAttr.setY(i, vz * this._data.zScale);
            }
            const colors = [];
            const c = new THREE.Color();
            for (let i = 0; i < posAttr.count; i++) {
              const t = (zs[i] - minZ) / Math.max(1e-5, maxZ - minZ);
              c.setHSL(0.60 - t * 0.40, 0.78, 0.48 + t * 0.14);
              colors.push(c.r, c.g, c.b);
            }
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            geo.computeVertexNormals();
            scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.35 })));
            scene.add(new THREE.GridHelper(5.2, 10, accent, ink));
          } else if (this._data.type === 'globe') {
            const R = 1.9;
            const sphere = new THREE.Mesh(
              new THREE.SphereGeometry(R, 32, 24),
              new THREE.MeshStandardMaterial({ color: new THREE.Color(accent2), wireframe: true, transparent: true, opacity: 0.24 })
            );
            const core = new THREE.Mesh(
              new THREE.SphereGeometry(R * 0.985, 32, 24),
              new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), transparent: true, opacity: 0.14, roughness: 0.6 })
            );
            scene.add(core, sphere);
            const toVec = (lat, lon, r = R) => {
              const phi = (90 - lat) * Math.PI / 180;
              const theta = (lon + 180) * Math.PI / 180;
              return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
            };
            const pMap = new Map();
            for (const pt of this._data.points) {
              const v = toVec(pt.lat, pt.lon, R + 0.03);
              const col = tHex[pt.tone] || accent;
              const pin = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshStandardMaterial({ color: new THREE.Color(col), emissive: new THREE.Color(col), emissiveIntensity: 0.4 }));
              pin.position.copy(v);
              scene.add(pin);
              const lbl = makeLabelSprite(THREE, pt.name, ink, surface);
              lbl.position.copy(v.clone().multiplyScalar(1.18));
              lbl.scale.multiplyScalar(0.75);
              scene.add(lbl);
              pMap.set(pt.name.toLowerCase(), v);
            }
            for (const arc of this._data.arcs) {
              const a = pMap.get(arc.from.toLowerCase()), b = pMap.get(arc.to.toLowerCase());
              if (!a || !b) continue;
              const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(R + 0.65);
              const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
              scene.add(new THREE.Mesh(
                new THREE.TubeGeometry(curve, 28, 0.025, 8, false),
                new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), emissive: new THREE.Color(accent), emissiveIntensity: 0.45 })
              ));
            }
          } else if (this._data.type === 'model' && this._data.modelSrc) {
            try {
              const { GLTFLoader } = await import(GLTF_CDN);
              const gltf = await new GLTFLoader().loadAsync(this._data.modelSrc);
              const root = gltf.scene;
              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const scale = 3.2 / Math.max(size.x, size.y, size.z, 0.001);
              root.scale.setScalar(scale);
              root.position.sub(center.multiplyScalar(scale));
              scene.add(root);
            } catch { /* fallback stays visible */ }
          }
        };

        await buildSceneContent();
        this._rebuildWebGL = buildSceneContent;
        this._stage.append(renderer.domElement);
        this._svg.classList.add('vz3d-print-only');
        if (this._badge) this._badge.textContent = 'Three.js WebGL';

        // Pause RAF automatically when scrolled out of viewport
        if (typeof IntersectionObserver !== 'undefined') {
          this._io = new IntersectionObserver(es => { this._visible = es[0]?.isIntersecting ?? true; });
          this._io.observe(this);
        }
        const loop = () => {
          this._raf = requestAnimationFrame(loop);
          if (!this._visible) return;
          controls.update();
          renderer.render(scene, camera);
        };
        loop();
      }
    }
    VZ.define('vz-3d', Vz3D);
  }
})();
