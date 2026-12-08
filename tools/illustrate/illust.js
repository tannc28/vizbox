/* dk-illust — Studio-grade vector illustration library (46 offline CC0/MIT SVGs + 300+ on-demand CDN scenes).
   Attrs: name="doodle:coffee | human:standing-5 | spot:pipeline | flowbite:woman-working-servers | gitlab:empty-state/empty-ai-catalog-md"
          tone="accent|info|ok|warn|bad|idea|muted" height="210" align="center|left|right"
          caption="..." frame="card|none" (default frameless) flip exportable="true|false"
   Packs:
     - doodle:*   12 offline Open Doodles editorial ink-and-accent scenes (CC0 Public Domain)
     - human:*    12 offline Humaaans flat editorial human figures (CC0 Public Domain)
     - spot:*     22 offline GitLab Pajamas technical spot illustrations (MIT License)
     - flowbite:* 54 on-demand Flowbite 3D product scenes via jsDelivr (MIT, auto Light/Dark)
     - gitlab:*   253 on-demand GitLab Pajamas SVGs via jsDelivr (MIT, CSS-variable native)
   API: DK.listIllusts(), DK.registerIllust(name, { vb, svg, pack, label }). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const GITLAB_VER = '3.175.0';
  const FLOWBITE_CDN = 'https://cdn.jsdelivr.net/gh/themesberg/flowbite-illustrations@main/src/3d';
  const GITLAB_CDN = `https://cdn.jsdelivr.net/npm/@gitlab/svgs@${GITLAB_VER}/dist/illustrations`;

  // Curated catalog of popular on-demand Flowbite 3D product scenes (MIT, Light + Dark)
  const FLOWBITE_CATALOG = [
    ['flowbite:woman-working-servers',       'Server operations'],
    ['flowbite:group-brainstorming',         'Team brainstorming'],
    ['flowbite:woman-cyber-security',        'Cyber security'],
    ['flowbite:man-working-programs',        'Coding workstation'],
    ['flowbite:employees-working-charts',    'Team analytics'],
    ['flowbite:woman-rocket-flying',         'Product launch'],
    ['flowbite:authentication-form-fields',  'Auth & login'],
    ['flowbite:smartphone-charts',           'Mobile analytics'],
    ['flowbite:laptop-server-error',         'Incident outage'],
    ['flowbite:people-connecting',           'Network & API'],
    ['flowbite:password-lock-key',           'Zero-trust lock'],
    ['flowbite:woman-laptop-chart',          'Metrics review'],
    ['flowbite:man-adjusting-settings',      'System config'],
    ['flowbite:document-folders',            'Docs archive'],
    ['flowbite:credit-card-payment-receipt', 'Checkout & billing'],
    ['flowbite:woman-map',                   'Location & geo'],
  ];

  const REMOTE_CACHE = new Map();
  let UID = 0;

  function isDarkTheme() {
    return typeof DK.isDark === 'function' ? DK.isDark() : false;
  }

  function parseIllustText(raw) {
    const out = {};
    const lines = String(raw || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    if (!lines.length) return out;
    if (lines.length === 1 && !lines[0].includes(': ')) {
      out.name = lines[0];
      return out;
    }
    for (const line of lines) {
      const m = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (m) out[m[1].toLowerCase()] = m[2].trim();
      else if (!out.name) out.name = line;
    }
    return out;
  }

  function sanitizeSvgString(svgText, uid) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg || doc.querySelector('parsererror')) return null;

    svg.querySelectorAll('script, foreignObject, iframe, object, embed').forEach(n => n.remove());
    svg.querySelectorAll('*').forEach(node => {
      for (const attr of Array.from(node.attributes)) {
        if (/^on/i.test(attr.name) || (/^(href|xlink:href)$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value))) {
          node.removeAttribute(attr.name);
        }
      }
    });

    // Scope internal IDs to avoid collisions across multiple illustrations
    const idMap = new Map();
    svg.querySelectorAll('[id]').forEach(n => {
      const oldId = n.getAttribute('id');
      if (!oldId) return;
      const newId = `${oldId}-${uid}`;
      idMap.set(oldId, newId);
      n.setAttribute('id', newId);
    });
    if (idMap.size) {
      svg.querySelectorAll('*').forEach(n => {
        for (const attr of Array.from(n.attributes)) {
          let val = attr.value;
          let changed = false;
          if (val.includes('url(#')) {
            val = val.replace(/url\(#([^)]+)\)/g, (m, id) => idMap.has(id) ? (changed = true, `url(#${idMap.get(id)})`) : m);
          }
          if ((attr.name === 'href' || attr.name === 'xlink:href') && val.startsWith('#')) {
            const id = val.slice(1);
            if (idMap.has(id)) { val = '#' + idMap.get(id); changed = true; }
          }
          if (changed) n.setAttribute(attr.name, val);
        }
      });
    }

    const vb = svg.getAttribute('viewBox') || `0 0 ${svg.getAttribute('width') || 400} ${svg.getAttribute('height') || 300}`;
    return { vb, inner: svg.innerHTML };
  }

  async function fetchRemoteSvg(url) {
    if (REMOTE_CACHE.has(url)) return REMOTE_CACHE.get(url);
    const p = fetch(url).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    });
    REMOTE_CACHE.set(url, p);
    try {
      return await p;
    } catch (err) {
      REMOTE_CACHE.delete(url);
      throw err;
    }
  }

  // Global custom registry + discovery helper
  DK.illusts = DK.illusts || new Map();
  DK.registerIllust = (name, def) => {
    if (!name || !def) return;
    DK.illusts.set(name, def);
  };
  DK.listIllusts = () => {
    const pack = window.DK_ART_PACK || {};
    const out = [];
    for (const [name, item] of DK.illusts.entries()) {
      out.push({ name, pack: item.pack || 'custom', label: item.label || name, offline: true });
    }
    for (const [name, item] of Object.entries(pack)) {
      if (!DK.illusts.has(name)) {
        out.push({ name, pack: item.pack, label: item.label || name, offline: true });
      }
    }
    for (const [name, label] of FLOWBITE_CATALOG) {
      out.push({ name, pack: 'flowbite', label, offline: false });
    }
    return out;
  };
  DK.parseIllustDSL = parseIllustText;

  class DkIllust extends HTMLElement {
    static get observedAttributes() { return ['name', 'tone', 'height', 'caption', 'align', 'frame', 'flip']; }

    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._uid = `i${++UID}`;
      this._raw = this.textContent.trim();
      const dsl = parseIllustText(this._raw);
      if (dsl.name && !this.getAttribute('name')) this.setAttribute('name', dsl.name);
      if (dsl.tone && !this.getAttribute('tone')) this.setAttribute('tone', dsl.tone);
      if (dsl.height && !this.getAttribute('height')) this.setAttribute('height', dsl.height);
      if (dsl.caption && !this.getAttribute('caption')) this.setAttribute('caption', dsl.caption);
      if (dsl.align && !this.getAttribute('align')) this.setAttribute('align', dsl.align);
      if (dsl.frame && !this.hasAttribute('frame')) this.setAttribute('frame', dsl.frame);
      if (dsl.flip === 'true' && !this.hasAttribute('flip')) this.setAttribute('flip', '');

      this._onTheme = () => {
        const name = (this.getAttribute('name') || '').trim();
        if (name.startsWith('flowbite:')) this._render();
      };
      document.addEventListener('dk:theme', this._onTheme);
      this._render();
    }

    disconnectedCallback() {
      if (this._onTheme) { document.removeEventListener('dk:theme', this._onTheme); this._onTheme = null; }
    }

    attributeChangedCallback() {
      if (this._ready) this._render();
    }

    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const seq = (this._seq = (this._seq || 0) + 1);
      const rawName = (this.getAttribute('name') || '').trim();
      if (!rawName) {
        DK.fail(this, 'dk-illust: missing name attribute (e.g. name="doodle:coffee", "human:standing-5", "spot:pipeline", or "flowbite:woman-working-servers").');
        return;
      }

      const h = this.getAttribute('height');
      if (h) this.style.setProperty('--dk-ill-h', /^\d+$/.test(h) ? `${h}px` : h);
      else this.style.removeProperty('--dk-ill-h');

      // Ensure bundled art-pack is loaded
      if (!window.DK_ART_PACK) {
        try { await DK.lib('artPack'); } catch {}
      }
      if (seq !== this._seq) return;

      // Normalize shorthand names: "coffee" -> "doodle:coffee" if found, or direct match
      const pack = window.DK_ART_PACK || {};
      let key = rawName;
      if (!DK.illusts.has(key) && !pack[key]) {
        for (const pfx of ['doodle:', 'human:', 'spot:']) {
          if (pack[pfx + rawName]) { key = pfx + rawName; break; }
        }
      }

      const localDef = DK.illusts.get(key) || pack[key];
      if (localDef) {
        const inner = String(localDef.svg || '').replace(/__ID__/g, this._uid);
        this._mountSvg(localDef.vb || '0 0 400 300', inner, localDef.label || key, key);
        return;
      }

      // On-demand CDN packs: flowbite:<slug> or gitlab:<relpath>
      let remoteUrl = null;
      if (key.startsWith('flowbite:')) {
        const slug = key.slice('flowbite:'.length).replace(/\.svg$/i, '').replace(/[^a-z0-9-]/gi, '');
        if (!slug) { DK.fail(this, `dk-illust: invalid flowbite name "${rawName}"`); return; }
        const mode = isDarkTheme() ? 'dark' : 'light';
        remoteUrl = `${FLOWBITE_CDN}/${mode}/${slug}.svg`;
      } else if (key.startsWith('gitlab:')) {
        const rel = key.slice('gitlab:'.length).replace(/^\/+/, '').replace(/\.svg$/i, '');
        if (!/^[a-z0-9/_-]+$/i.test(rel)) { DK.fail(this, `dk-illust: invalid gitlab path "${rawName}"`); return; }
        remoteUrl = `${GITLAB_CDN}/${rel}.svg`;
      }

      if (!remoteUrl) {
        DK.fail(this, `dk-illust: unknown illustration "${rawName}". Try doodle:coffee, human:standing-5, spot:pipeline, or flowbite:woman-working-servers.`);
        return;
      }

      this.innerHTML = `<div class="dkill-wrap"><div class="dkill-loading">Loading ${DK.esc(key)}...</div></div>`;
      try {
        const text = await fetchRemoteSvg(remoteUrl);
        if (seq !== this._seq) return;
        const parsed = sanitizeSvgString(text, this._uid);
        if (!parsed) throw new Error('invalid SVG payload');
        this._mountSvg(parsed.vb, parsed.inner, key, key);
      } catch (err) {
        if (seq !== this._seq) return;
        DK.fail(this, `dk-illust: failed to load "${key}" (${err.message})`);
      }
    }

    _mountSvg(vb, inner, label, key) {
      this.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'dkill-wrap';

      const stage = document.createElement('div');
      stage.className = 'dkill-stage';

      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'dkill-svg');
      svg.setAttribute('viewBox', vb);
      svg.setAttribute('fill', 'none');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', this.getAttribute('caption') || label);
      svg.innerHTML = inner;
      stage.append(svg);

      wrap.append(stage);

      if (this.getAttribute('exportable') !== 'false') {
        const slug = key.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'illustration';
        DK.attachExportBar(wrap, () => svg, { filename: `${slug}.svg`, lightbox: true });
      }

      const cap = this.getAttribute('caption');
      if (cap) {
        const c = document.createElement('div');
        c.className = 'dkill-cap';
        c.textContent = cap;
        wrap.append(c);
      }

      this.append(wrap);
    }
  }

  DK.define('dk-illust', DkIllust, 'doc-illust');
})();
