/* VizBox v0.2 — Headless Core Runtime (core.js).
   Zero global CSS resets, zero forced layout, zero TOC injection, zero form hijacking.
   Drop into ANY custom HTML page, AI artifact, blog, Astro/Next/WordPress site, or Tailwind layout:
     <script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/core.js" defer></script>
   Every <vz-*> widget lazy-loads on demand, inherits --vz-* tokens, and exposes clean extension APIs on window.VZ. */
(() => {
  if (window.VZ && window.VZ._core) return;
  const SCRIPT = document.currentScript;
  const BASE = (SCRIPT?.src || '').replace(/\/(core|page)\.js(\?.*)?$/, '');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Load ONLY tokens/core.css (strictly @layer vz.tokens + .vz-* controls; zero bare element selectors)
  if (BASE && !document.querySelector('link[data-vz-core-css]')) {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${BASE}/tokens/core.css` });
    l.dataset.vzCoreCss = '1';
    (document.head || document.documentElement).append(l);
  }

  // ---------- Config & Labels ----------
  const CONFIG = Object.assign({
    theme: null,
    themes: ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'],
    mermaid: {},
    echarts: {},
    rough: {},
    labels: {},
    eager: false,
  }, window.VZ_CONFIG || {});

  const LABELS = {
    toc: 'Contents', themeButton: 'Theme', printButton: 'Print',
    tour: 'Take the tour', done: 'Done',
    'alert.note': 'Note', 'alert.tip': 'Tip', 'alert.important': 'Important', 'alert.warning': 'Warning', 'alert.caution': 'Caution',
    play: 'Play', pause: 'Pause', prev: 'Previous step', next: 'Next step', all: 'All steps',
    step: 'Step {n}', steps: '{n} steps', stepOf: '{i} / {n}', seqIdle: '{n} steps · press play to walk through',
    drawing: 'Drawing diagram…',
    filterRows: 'Filter rows…', rows: '{shown} / {total} rows', hideGroup: 'Hide {label}', expandHeight: 'Expand height',
    scrollLeft: 'Scroll left', scrollRight: 'Scroll right',
    fit: 'Fit', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset', zoomHint: 'Drag to pan · Ctrl + wheel to zoom', zoomLevel: 'Zoom level',
    openDiagram: 'Open full screen to zoom', viewHint: 'Wheel or pinch to zoom · drag to pan · double-click to zoom in',
    graphHint: 'Click a node to read its note.',
    expandAll: 'Expand all', collapseAll: 'Collapse all', copy: 'Copy', copied: '{what} copied',
    copySvg: 'Copy SVG', downloadSvg: 'Download SVG', svgCopied: 'Standalone SVG copied',
    copyPng: 'Copy 2x PNG', downloadPng: 'Download PNG', pngCopied: '2x PNG copied',
    openDetails: 'Open details: {title}', close: 'Close', maximize: 'Maximize', restoreSize: 'Restore size', resizePanel: 'Drag to resize',
    note: 'Note {n}', noTerms: 'No terms on this page yet.', before: 'Before', after: 'After',
    feedbackCopied: 'Feedback copied — paste it where it is needed', copyFailed: 'Copy failed', cleared: 'Cleared', theme: 'Theme: {t}',
    walkthrough: 'Walk through', staticView: 'Static view', code: 'Code', preview: 'Preview', edit: 'Edit',
    slidesGrid: 'All slides (G)', slideOf: '{i} / {n}',
  };

  let labelsRead = false;
  function readLabels() {
    if (labelsRead || document.readyState === 'loading') return;
    labelsRead = true;
    Object.assign(LABELS, CONFIG.labels || {});
    const el = document.getElementById('vz-labels');
    if (el) {
      try { Object.assign(LABELS, JSON.parse(el.textContent)); }
      catch (e) { console.error('[vz] #vz-labels is not valid JSON:', e.message); }
    }
  }
  const t = (key, vars = {}) => {
    readLabels();
    return String(LABELS[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  };

  // ---------- Inline Control Icons (Lucide ISC paths — zero extra network request) ----------
  const ICONS = {
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    prev: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    list: '<path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    expand: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    down: '<path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/>',
    up: '<path d="m17 11-5-5-5 5"/><path d="m17 18-5-5-5 5"/>',
    menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m10 15-3-3 3-3"/>',
    maximize: '<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',
    minimize: '<path d="m14 10 7-7"/><path d="M20 10h-6V4"/><path d="m3 21 7-7"/><path d="M4 14h6v6"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    tablet: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="12" x2="12.01" y1="18" y2="18"/>',
    phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  };

  // ---------- Helpers ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/\u0110/g, 'D').toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  const dedent = text => {
    const lines = String(text || '').replace(/^\s*\n|\n\s*$/g, '').split('\n');
    const widths = lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length);
    const pad = widths.length ? Math.min(...widths) : 0;
    return lines.map(l => l.slice(pad)).join('\n');
  };
  const token = (name, el = document.documentElement) => {
    const cs = getComputedStyle(el);
    const key = name.startsWith('--') ? name : `--${name}`;
    return cs.getPropertyValue(key).trim()
      || (key.startsWith('--vz-') ? '' : cs.getPropertyValue(`--vz-${key.slice(2)}`).trim());
  };

  const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  const button = (action, iconName, label, { iconOnly = false, cls = '', sm = false } = {}) =>
    `<button type="button" class="vz-btn${iconOnly ? ' icon' : ''}${sm ? ' sm' : ''}${cls ? ' ' + cls : ''}" data-a="${action}" aria-label="${esc(label)}"${iconOnly ? ` title="${esc(label)}"` : ''}>${iconName ? icon(iconName) : ''}${iconOnly ? '' : `<span>${esc(label)}</span>`}</button>`;

  async function copy(str) {
    try { await navigator.clipboard.writeText(str); return true; }
    catch {
      const ta = document.createElement('textarea');
      ta.value = str; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  }

  function toast(msg) {
    let el = $('.vz-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'vz-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.append(el);
    }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function fail(el, msg) {
    const box = Object.assign(document.createElement('div'), { className: 'vz-error', textContent: msg });
    el.replaceChildren(box);
    console.error('[vz]', msg);
  }

  // ---------- Player & Stepper ----------
  function player({ all = false } = {}) {
    const el = document.createElement('div');
    el.className = 'vz-player';
    el.innerHTML = '<div class="vz-transport">'
      + button('prev', 'prev', t('prev'), { iconOnly: true })
      + `<button type="button" class="vz-play" data-a="play" aria-label="${esc(t('play'))}" title="${esc(t('play'))}">${icon('play')}</button>`
      + button('next', 'next', t('next'), { iconOnly: true })
      + '</div><div class="vz-track" aria-hidden="true"><i></i></div><span class="vz-count"></span><span class="vz-text"></span>'
      + (all ? button('all', 'list', t('all'), { cls: 'vz-all' }) : '');
    const q = s => el.querySelector(s);
    return {
      el,
      at(i, n) { q('.vz-count').textContent = t('stepOf', { i: i + 1, n }); q('.vz-track i').style.width = `${((i + 1) / n) * 100}%`; q('.vz-all')?.setAttribute('aria-pressed', 'false'); },
      whole(n) { q('.vz-count').textContent = t('steps', { n }); q('.vz-track i').style.width = '100%'; q('.vz-all')?.setAttribute('aria-pressed', 'true'); },
      text(s) { q('.vz-text').textContent = s || ''; },
      playing(on) {
        const b = q('.vz-play');
        b.innerHTML = icon(on ? 'pause' : 'play');
        b.classList.toggle('on', on);
        b.setAttribute('aria-label', t(on ? 'pause' : 'play'));
        b.title = t(on ? 'pause' : 'play');
      },
    };
  }

  function stepper(labels) {
    const el = document.createElement('div');
    el.className = 'vz-stepper';
    el.innerHTML = labels.map((l, i) => (i ? '<i class="vz-sep" aria-hidden="true"></i>' : '')
      + `<button type="button" class="vz-step" data-i="${i}"><b><span>${i + 1}</span>${icon('check')}</b><em>${esc(l || t('step', { n: i + 1 }))}</em></button>`).join('');
    const steps = [...el.querySelectorAll('.vz-step')], seps = [...el.querySelectorAll('.vz-sep')];
    return {
      el,
      at(i) {
        steps.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('done', i >= 0 && k < i); s.setAttribute('aria-current', k === i ? 'step' : 'false'); });
        seps.forEach((s, k) => s.classList.toggle('done', i >= 0 && k < i));
        const cur = steps[i];
        if (cur && el.scrollWidth > el.clientWidth) el.scrollTo({ left: cur.offsetLeft - el.clientWidth / 2 + cur.offsetWidth / 2, behavior: 'smooth' });
      },
    };
  }

  function rangeFill(r) {
    const min = +r.min || 0, max = r.max === '' ? 100 : +r.max;
    r.style.setProperty('--pct', `${((+r.value - min) / ((max - min) || 1)) * 100}%`);
  }

  // ---------- Theme Engine (Live, zero location.reload!) ----------
  function currentTheme() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit) return explicit;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  const isDark = () => ['dark', 'blueprint'].includes(currentTheme());

  function setTheme(name, { persist = true, silent = false } = {}) {
    document.documentElement.dataset.theme = name;
    if (persist) { try { localStorage.setItem('vz:theme', name); } catch {} }
    if (!silent) toast(t('theme', { t: name }));
    // Re-initialize Mermaid theme and notify all listening widgets in place (no reload!)
    mermaidThemeKey = null;
    redrawMermaidOnTheme();
    document.dispatchEvent(new CustomEvent('vz:theme', { detail: { theme: name, dark: isDark() } }));
  }

  function cycleTheme(order) {
    const list = order || CONFIG.themes || ['light', 'paper', 'mono', 'sepia', 'dark', 'blueprint'];
    const cur = currentTheme();
    setTheme(list[(list.indexOf(cur) + 1) % list.length]);
  }

  function registerTheme(name, vars) {
    if (!CONFIG.themes.includes(name)) CONFIG.themes.push(name);
    const rules = Object.entries(vars).map(([k, v]) => `${k.startsWith('--') ? k : `--vz-${k}`}:${v}`).join(';');
    const st = document.createElement('style');
    st.textContent = `@layer vz.tokens { :root[data-theme="${name}"] { ${rules} } }`;
    document.head.append(st);
  }

  // ---------- Asset & Library Loader ----------
  const assets = new Map();
  const resolveUrl = path => (/^(https?:|file:|data:|\/)/.test(path) ? path : `${BASE}/${path}`);

  function loadScript(src) {
    if (!assets.has(src)) assets.set(src, new Promise((ok, err) => {
      const s = Object.assign(document.createElement('script'), { src });
      s.onload = ok; s.onerror = () => err(new Error('cannot load ' + src));
      document.head.append(s);
    }));
    return assets.get(src);
  }
  function loadCss(href) {
    if (!assets.has(href)) assets.set(href, new Promise(ok => {
      const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
      l.onload = l.onerror = ok;
      document.head.append(l);
    }));
    return assets.get(href);
  }

  const LIBS = {
    mermaid: { js: ['mermaid/11.17.2/mermaid.min.js'] },
    hljs: { js: ['highlightjs/11.12.0/highlight.min.js'] },
    echarts: { js: ['echarts/6.1.0/echarts.min.js'] },
    diff2html: { needs: ['hljs'], js: ['jsdiff/9.0.0/diff.min.js', 'diff2html/3.4.56/diff2html-ui-base.min.js'], css: ['diff2html/3.4.56/diff2html.min.css'] },
    cytoscape: { js: ['cytoscape/3.34.3/cytoscape.min.js', 'cytoscape-dagre/4.0.1/cytoscape-dagre.min.js'] },
    rough: { js: ['roughjs/4.6.6/rough.js'] },
    katex: { js: ['katex/0.18.7/katex.min.js'], css: ['katex/0.18.7/katex.min.css'] },
    lucide: { js: ['lucide/1.46.0/lucide.min.js'] },
    iconsPack: { js: ['../tools/data/icons-pack.js'] },
    stamps: { js: ['../tools/illustrate/stamps.js'] },
    artPack: { js: ['../tools/illustrate/art-pack.js'] },
    assets: { needs: ['iconsPack'], js: ['../tools/illustrate/assets.js'] },
    panzoom: { js: ['panzoom/4.6.2/panzoom.min.js'] },
    maplibre: { js: ['maplibre-gl/5.24.0/maplibre-gl.js'], css: ['maplibre-gl/5.24.0/maplibre-gl.css'] },
    turf: { js: ['turf/7.4.0/turf.min.js'] },
    scrollama: { js: ['scrollama/3.2.0/scrollama.min.js'] },
    notation: { js: ['rough-notation/0.5.1/rough-notation.iife.js'] },
    marked: { js: ['marked/18.0.14/marked.umd.js'] },
    papaparse: { js: ['papaparse/5.7.0/papaparse.min.js'] },
    footnote: { js: ['marked-footnote/1.4.0/marked-footnote.umd.js'] },
    mdmath: { needs: ['katex'], js: ['marked-katex-extension/5.1.13/marked-katex-extension.umd.js'] },
    cast: { js: ['asciinema-player/3.17.0/asciinema-player.min.js'], css: ['asciinema-player/3.17.0/asciinema-player.css'] },
    cron: { js: ['cronstrue/3.27.0/cronstrue.min.js'] },
    tour: { js: ['driver.js/1.8.0/driver.js.iife.js'], css: ['driver.js/1.8.0/driver.css'] },
    countup: { js: ['countup.js/2.10.1/countUp.umd.js'] },
    vega: { js: ['vega/6.4.0/vega.min.js', 'vega-lite/6.4.3/vega-lite.min.js', 'vega-embed/7.3.0/vega-embed.min.js'] },
  };
  const libReady = new Map();
  const vendorUrl = f => (/^(https?:|file:|\/)/.test(f) ? f : f.startsWith('../') ? `${BASE}/${f.slice(3)}` : `${BASE}/vendor/${f}`);

  function registerLib(name, spec) { LIBS[name] = spec; libReady.delete(name); }
  function lib(name) {
    const spec = LIBS[name];
    if (!spec) return Promise.reject(new Error(`unknown library "${name}"`));
    if (!libReady.has(name)) libReady.set(name, (async () => {
      for (const dep of spec.needs || []) await lib(dep);
      const css = Promise.all((spec.css || []).map(c => loadCss(vendorUrl(c))));
      for (const js of spec.js || []) await loadScript(vendorUrl(js));
      await css;
    })());
    return libReady.get(name);
  }

  async function hljsLang(lang) {
    await lib('hljs');
    if (!lang || hljs.getLanguage(lang)) return !!lang;
    try { await loadScript(`${BASE}/vendor/highlightjs/11.12.0/languages/${encodeURIComponent(lang)}.min.js`); } catch {}
    return !!hljs.getLanguage(lang);
  }
  const hljsTheme = () => {
    const dark = isDark();
    // Swap hljs stylesheet cleanly on theme change
    const prev = $('link[data-vz-hljs]');
    const href = `${BASE}/vendor/highlightjs/11.12.0/styles/${dark ? 'github-dark' : 'github'}.min.css`;
    if (prev) { if (prev.href !== href) prev.href = href; return Promise.resolve(); }
    return new Promise(ok => {
      const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
      l.dataset.vzHljs = '1'; l.onload = l.onerror = ok;
      document.head.append(l);
    });
  };
  document.addEventListener('vz:theme', () => { if ($('link[data-vz-hljs]')) hljsTheme(); });

  // ---------- Universal Payload & Data Reader ----------
  function payload(el) {
    const src = el.getAttribute('src');
    if (src) {
      const holder = document.getElementById(src.replace(/^#/, ''));
      if (!holder) throw new Error(`no element with id "${src}"`);
      return { text: dedent(holder.tagName === 'TEMPLATE' ? holder.innerHTML : holder.textContent), type: holder.getAttribute('type') || 'text/plain', holder };
    }
    const holder = el.querySelector(':scope > script, :scope > template');
    if (holder) {
      return { text: dedent(holder.tagName === 'TEMPLATE' ? holder.innerHTML : holder.textContent), type: holder.getAttribute('type') || (holder.tagName === 'TEMPLATE' ? 'text/html' : 'text/plain'), holder };
    }
    return { text: dedent(el.textContent), type: 'text/plain', holder: null };
  }

  async function rows(el) {
    const { text, type } = payload(el);
    if (/json/.test(type) || (!/csv|tab/.test(type) && /^\s*\[/.test(text))) {
      const data = JSON.parse(text);
      if (!Array.isArray(data) || !data.length) throw new Error('JSON data must be a non-empty array');
      if (Array.isArray(data[0])) return data;
      const keys = [...new Set(data.flatMap(o => Object.keys(o)))];
      return [keys, ...data.map(o => keys.map(k => o[k] ?? ''))];
    }
    await lib('papaparse');
    const parsed = Papa.parse(text.split('\n').map(l => l.trim()).filter(Boolean).join('\n'),
      { delimiter: /tab-separated/.test(type) ? '\t' : '', skipEmptyLines: true });
    if (parsed.errors.length) throw new Error(`${parsed.errors[0].message} (row ${parsed.errors[0].row + 1})`);
    return parsed.data;
  }

  // ---------- Standalone SVG & 2x PNG Exporters (Zero Lock-In!) ----------
  function serializeSVG(svgEl) {
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // Resolve CSS custom properties into explicit values so the exported SVG renders identically anywhere
    const cs = getComputedStyle(svgEl);
    const vars = [
      '--vz-bg', '--vz-surface', '--vz-surface-2', '--vz-ink', '--vz-ink2', '--vz-muted', '--vz-line', '--vz-line-strong',
      '--vz-accent', '--vz-on-accent', '--vz-accent2', '--vz-ok', '--vz-warn', '--vz-bad', '--vz-idea',
      '--vz-ok-bg', '--vz-ok-line', '--vz-warn-bg', '--vz-warn-line', '--vz-bad-bg', '--vz-bad-line',
      '--vz-info-bg', '--vz-info-line', '--vz-idea-bg', '--vz-idea-line', '--vz-code', '--vz-accent-soft',
      '--vz-skin', '--vz-scene-face-ink', '--vz-scene-hair', '--vz-scene-trouser', '--vz-scene-shoe', '--vz-scene-phone',
      '--vz-scene-bg', '--vz-scene-surface', '--vz-scene-line', '--vz-scene-accent',
      '--vz-ill-ink', '--vz-ill-accent', '--vz-ill-accent-soft', '--vz-ill-accent-dark',
      '--vz-ill-skin', '--vz-ill-skin-dark', '--vz-ill-hair', '--vz-ill-shirt', '--vz-ill-shirt-dark',
      '--vz-ill-pant', '--vz-ill-pant-dark', '--vz-ill-shoe', '--vz-ill-shoe-dark', '--vz-ill-obj', '--vz-ill-obj-dark', '--vz-ill-bg',
      '--gl-illustration-base-fill-color', '--gl-illustration-fill-color-default', '--gl-illustration-stroke-color-default',
      '--gl-illustration-stroke-width-default',
      '--gl-illustration-accent-fill-color-subtle', '--gl-illustration-accent-fill-color-strong',
      '--gl-illustration-accent-fill-color-orange', '--gl-illustration-accent-fill-color-green',
      '--gl-illustration-accent-fill-color-blue', '--gl-illustration-accent-fill-color-purple', '--gl-illustration-accent-fill-color-red',
      '--gl-illustration-status-fill-color-success', '--gl-illustration-status-fill-color-neutral',
      '--gl-illustration-status-fill-color-warning', '--gl-illustration-status-fill-color-danger',
      '--vz-sans', '--vz-mono', '--vz-sketch', '--vz-serif',
    ];
    const resolved = {};
    const readVar = name => {
      if (name in resolved) return resolved[name];
      const val = cs.getPropertyValue(name).trim();
      if (val) resolved[name] = val;
      return val;
    };
    vars.forEach(readVar);

    // Balanced inside-out var(--a, var(--b, fallback)) resolver
    const replaceVars = input => {
      let out = String(input);
      for (let pass = 0; pass < 8 && out.includes('var('); pass++) {
        let res = '', i = 0, changed = false;
        while (i < out.length) {
          const idx = out.indexOf('var(', i);
          if (idx === -1) { res += out.slice(i); break; }
          res += out.slice(i, idx);
          let depth = 1, j = idx + 4, comma = -1;
          while (j < out.length && depth > 0) {
            const ch = out[j];
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
            else if (ch === ',' && depth === 1 && comma === -1) comma = j;
            j++;
          }
          if (depth !== 0) { res += out.slice(idx); break; }
          const innerEnd = j - 1;
          const name = (comma === -1 ? out.slice(idx + 4, innerEnd) : out.slice(idx + 4, comma)).trim();
          const fb = comma === -1 ? '' : out.slice(comma + 1, innerEnd).trim();
          const val = name.startsWith('--') ? readVar(name) : '';
          if (val) { res += val; changed = true; }
          else if (fb) { res += fb; changed = true; }
          else { res += out.slice(idx, j); }
          i = j;
        }
        out = res;
        if (!changed) break;
      }
      return out;
    };

    const walk = node => {
      if (node.nodeType !== 1) return;
      for (const a of [...node.attributes]) {
        if (a.value.includes('var(')) node.setAttribute(a.name, replaceVars(a.value));
      }
      if (node.tagName === 'style') node.textContent = replaceVars(node.textContent);
      for (const c of node.children) walk(c);
    };
    walk(clone);
    const rootRules = Object.entries(resolved)
      .map(([k, v]) => `${k}:${v.includes('var(') ? replaceVars(v) : v}`)
      .join(';');
    const rootStyle = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    rootStyle.textContent = `:root{${rootRules}}`;
    clone.prepend(rootStyle);
    if (!clone.getAttribute('viewBox') && svgEl.getBoundingClientRect) {
      const r = svgEl.getBoundingClientRect();
      if (r.width && r.height) clone.setAttribute('viewBox', `0 0 ${Math.round(r.width)} ${Math.round(r.height)}`);
    }
    return new XMLSerializer().serializeToString(clone);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportSVG(svgEl, { filename = 'vizbox-graphic.svg', mode = 'copy' } = {}) {
    if (!svgEl) return;
    const xml = serializeSVG(svgEl);
    if (mode === 'download') {
      downloadBlob(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), filename);
      toast(t('copied', { what: filename }));
      return xml;
    }
    const ok = await copy(xml);
    toast(ok ? t('svgCopied') : t('copyFailed'));
    return xml;
  }

  async function exportPNG(svgEl, { filename = 'vizbox-graphic.png', scale = 2, mode = 'copy', bg } = {}) {
    if (!svgEl) return null;
    const pngName = /\.png$/i.test(filename) ? filename : `${filename.replace(/\.svg$/i, '')}.png`;
    const vb = svgEl.viewBox?.baseVal;
    const rect = svgEl.getBoundingClientRect ? svgEl.getBoundingClientRect() : null;
    const rawW = svgEl.getAttribute('width') || '', rawH = svgEl.getAttribute('height') || '';
    const attrW = /%/.test(rawW) ? NaN : parseFloat(rawW);
    const attrH = /%/.test(rawH) ? NaN : parseFloat(rawH);
    const natW = (vb && vb.width > 0 ? vb.width : 0) || (Number.isFinite(attrW) && attrW > 0 ? attrW : 0) || rect?.width || 800;
    const natH = (vb && vb.height > 0 ? vb.height : 0) || (Number.isFinite(attrH) && attrH > 0 ? attrH : 0) || rect?.height || 450;
    const sc = Math.max(1, Number(scale) || 2);
    const outW = Math.max(1, Math.round(natW * sc));
    const outH = Math.max(1, Math.round(natH * sc));

    let xml = serializeSVG(svgEl);
    xml = xml.replace(/<svg\b([^>]*)>/i, (_m, attrs) => {
      let cleaned = attrs
        .replace(/\s+(?:width|height)="[^"]*"/gi, '')
        .replace(/\s+(?:width|height)='[^']*'/gi, '');
      if (!/\bviewBox\s*=/i.test(cleaned)) cleaned += ` viewBox="0 0 ${Math.round(natW)} ${Math.round(natH)}"`;
      return `<svg${cleaned} width="${outW}" height="${outH}">`;
    });

    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('SVG rasterization failed'));
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
      });

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      const fillBg = bg !== undefined ? bg : (token('--vz-bg') || '#ffffff');
      if (fillBg && fillBg !== 'transparent') {
        ctx.fillStyle = fillBg;
        ctx.fillRect(0, 0, outW, outH);
      }
      ctx.drawImage(img, 0, 0, outW, outH);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png');
      });

      if (mode === 'download') {
        downloadBlob(blob, pngName);
        toast(t('copied', { what: pngName }));
        return blob;
      }

      if (navigator.clipboard?.write && typeof window.ClipboardItem === 'function') {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          toast(t('pngCopied'));
          return blob;
        } catch {}
      }
      downloadBlob(blob, pngName);
      toast(t('copied', { what: pngName }));
      return blob;
    } catch (e) {
      console.error('[vz] exportPNG', e);
      toast(t('copyFailed'));
      return null;
    }
  }

  function attachExportBar(container, getSvg, { filename = 'vizbox-diagram.svg', lightbox = true } = {}) {
    container.classList.add('vz-has-tools');
    const bar = document.createElement('div');
    bar.className = 'vz-tools-bar';
    bar.innerHTML = (lightbox ? button('zoom', 'fit', t('openDiagram'), { iconOnly: true, sm: true }) : '')
      + button('copy-svg', 'copy', t('copySvg'), { iconOnly: true, sm: true })
      + button('dl-svg', 'download', t('downloadSvg'), { iconOnly: true, sm: true });
    bar.addEventListener('click', e => {
      e.stopPropagation();
      const a = e.target.closest('[data-a]')?.dataset.a;
      const svg = getSvg();
      if (!svg) return;
      if (a === 'zoom') openLightbox(container, { node: svg, exportable: true, filename });
      if (a === 'copy-svg') exportSVG(svg, { filename, mode: 'copy' });
      if (a === 'dl-svg') exportSVG(svg, { filename, mode: 'download' });
    });
    container.append(bar);
    return bar;
  }

  // ---------- Unified Panzoom Lightbox ----------
  const ZOOM_MAX = 6, ZOOM_MIN = 0.5, ZOOM_BTN_STEP = 25;
  function openLightbox(triggerEl, { node = null, exportable = false, filename = 'vizbox-diagram.svg', keepFlow = false } = {}) {
    const media = node || triggerEl.querySelector(':scope > svg, :scope > img');
    if (!media) return;
    const isSvg = media.tagName.toLowerCase() === 'svg';
    const pngName = filename.replace(/\.svg$/i, '.png');
    const dlg = document.createElement('dialog');
    dlg.className = 'vz-viewer';
    dlg.setAttribute('aria-label', t('openDiagram'));
    dlg.innerHTML = '<div class="vz-viewbar">'
      + button('out', 'minus', t('zoomOut'), { iconOnly: true })
      + `<button type="button" class="vz-zoompct" data-a="fit" title="${esc(t('fit'))}">100%</button>`
      + button('in', 'plus', t('zoomIn'), { iconOnly: true })
      + `<span class="vz-viewhint">${esc(t('viewHint'))}</span>`
      + (exportable && isSvg
        ? `<button type="button" class="vz-btn vz-exp-btn" data-a="copy-png" aria-label="${esc(t('copyPng'))}" title="${esc(t('copyPng'))}">${icon('image')}<span>2x PNG</span></button>`
          + `<button type="button" class="vz-btn vz-exp-btn" data-a="dl-png" aria-label="${esc(t('downloadPng'))}" title="${esc(t('downloadPng'))}">${icon('download')}<span>PNG</span></button>`
          + button('copy-svg', 'copy', t('copySvg'), { iconOnly: true })
          + button('dl-svg', 'download', t('downloadSvg'), { iconOnly: true })
        : '')
      + button('close', 'close', t('close'), { iconOnly: true })
      + '</div><div class="vz-viewstage"></div>';
    const stage = dlg.querySelector('.vz-viewstage'), pct = dlg.querySelector('.vz-zoompct');
    if (keepFlow) stage.classList.add('flow');
    const copyNode = media.cloneNode(true);
    if (isSvg) ['style', 'width', 'height'].forEach(a => copyNode.removeAttribute(a));
    stage.append(copyNode);

    const from = triggerEl.getBoundingClientRect();
    const vb = isSvg ? media.viewBox?.baseVal : null;
    const natW = vb?.width || media.naturalWidth || from.width || 640;
    const natH = vb?.height || media.naturalHeight || from.height || 360;
    const ratio = natW / Math.max(1, natH);
    const BAR = 48, PAD = 32;
    let w = Math.min(innerWidth * 0.94, 1600, Math.max(from.width * 2.5, natW)) - PAD;
    let h = w / ratio;
    const maxH = innerHeight * 0.88 - BAR - PAD;
    if (h > maxH) { h = maxH; w = h * ratio; }
    const fill = innerWidth < 640 && natH > h * 1.3 ? Math.min(ZOOM_MAX, Math.min(maxH, natH) / h) : 1;
    if (fill > 1) h = Math.min(maxH, natH);
    const boxW = Math.round(Math.min(innerWidth * 0.94, Math.max(320, w + PAD)));
    dlg.style.width = `${boxW}px`;
    dlg.classList.toggle('narrow', boxW < 560);
    dlg.style.height = `${Math.round(h + PAD + BAR)}px`;
    dlg.querySelector('[data-a="close"]').autofocus = true;
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to = dlg.getBoundingClientRect();
    const timing = { duration: still ? 0 : 210, easing: 'cubic-bezier(.2,.8,.2,1)' };
    if (from.width && to.width) {
      dlg.animate([
        { transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width})`, opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ], timing);
    }
    let closing = false;
    const shut = () => {
      if (closing) return; closing = true;
      const r = triggerEl.getBoundingClientRect(), now = dlg.getBoundingClientRect();
      dlg.classList.add('closing');
      if (r.width && now.width && !still) {
        dlg.animate([
          { transform: 'none', opacity: 1 },
          { transform: `translate(${r.left + r.width / 2 - (now.left + now.width / 2)}px, ${r.top + r.height / 2 - (now.top + now.height / 2)}px) scale(${r.width / now.width})`, opacity: 0 },
        ], { ...timing, duration: 170 }).finished.then(() => dlg.close(), () => dlg.close());
      } else dlg.close();
    };
    dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
    dlg.querySelector('[data-a="close"]').addEventListener('click', shut);
    const viewbar = dlg.querySelector('.vz-viewbar');
    viewbar.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'copy-svg') exportSVG(media, { filename, mode: 'copy' });
      if (a === 'dl-svg') exportSVG(media, { filename, mode: 'download' });
      if (a === 'copy-png') exportPNG(media, { filename: pngName, mode: 'copy' });
      if (a === 'dl-png') exportPNG(media, { filename: pngName, mode: 'download' });
    });

    lib('panzoom').then(() => {
      const pz = window.Panzoom(copyNode, { canvas: true, minScale: ZOOM_MIN, maxScale: ZOOM_MAX, step: 0.2, cursor: 'grab' });
      const show = () => { pct.textContent = `${Math.round(pz.getScale() * 100)}%`; };
      const mid = () => { const r = stage.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
      const step = dir => {
        const now = Math.round(pz.getScale() * 100);
        const next = (dir > 0 ? Math.floor(now / ZOOM_BTN_STEP) + 1 : Math.ceil(now / ZOOM_BTN_STEP) - 1) * ZOOM_BTN_STEP / 100;
        pz.zoomToPoint(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next)), mid());
      };
      copyNode.addEventListener('panzoomchange', show);
      if (fill > 1) setTimeout(() => { pz.pan(copyNode.clientWidth / 2 * (1 - 1 / fill), 0, { animate: false, force: true }); pz.zoom(fill, { animate: false }); });
      stage.addEventListener('wheel', e => { e.preventDefault(); pz.zoomWithWheel(e); }, { passive: false });
      stage.addEventListener('dblclick', e => { if (pz.getScale() > 1.01) pz.reset(); else pz.zoomToPoint(2.5, e); });
      viewbar.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'in') step(1);
        if (a === 'out') step(-1);
        if (a === 'fit') pz.reset();
      });
      show();
    }).catch(() => {});
  }

  // ---------- Mermaid v11 Adapter (handDrawn + ELK + live theme swap + Lightbox) ----------
  let mermaidThemeKey = null, mermaidIconsReg = false;
  let mermaidQueue = Promise.resolve(), mermaidSeq = 0;

  async function mermaidLib(opts = {}) {
    await lib('mermaid');
    const look = opts.look || 'classic';
    const layout = opts.layout || 'dagre';
    const key = `${currentTheme()}:${look}:${layout}`;
    if (mermaidThemeKey !== key) {
      mermaidThemeKey = key;
      const dark = isDark();
      const v = n => token(n);
      const isSketch = look === 'handDrawn';
      window.mermaid.initialize(Object.assign({
        startOnLoad: false,
        securityLevel: 'loose',
        theme: 'base',
        darkMode: dark,
        look: isSketch ? 'handDrawn' : 'classic',
        layout,
        fontFamily: isSketch ? '"Patrick Hand", "Inter Variable", system-ui, sans-serif' : '"Inter Variable", system-ui, sans-serif',
        flowchart: { padding: 14, nodeSpacing: 46, rankSpacing: 52, htmlLabels: true, curve: 'basis' },
        themeVariables: {
          background: 'transparent',
          primaryColor: v('--vz-surface-2') || v('--vz-bg'),
          primaryBorderColor: v('--vz-line-strong') || v('--vz-line'),
          primaryTextColor: v('--vz-ink'),
          secondaryColor: v('--vz-info-bg'),
          secondaryBorderColor: v('--vz-accent'),
          tertiaryColor: v('--vz-surface'),
          lineColor: v('--vz-muted'),
          textColor: v('--vz-ink'),
          mainBkg: v('--vz-surface-2') || v('--vz-bg'),
          nodeBorder: v('--vz-line-strong') || v('--vz-line'),
          actorBkg: v('--vz-surface-2') || v('--vz-bg'),
          actorBorder: v('--vz-line-strong') || v('--vz-accent'),
          actorTextColor: v('--vz-ink'),
          actorLineColor: v('--vz-line-strong') || v('--vz-line'),
          signalColor: v('--vz-ink2'),
          signalTextColor: v('--vz-ink'),
          labelBoxBkgColor: v('--vz-surface-2') || v('--vz-bg'),
          labelBoxBorderColor: v('--vz-line'),
          noteBkgColor: v('--vz-warn-bg'),
          noteBorderColor: v('--vz-warn-line') || v('--vz-warn'),
          noteTextColor: v('--vz-ink'),
          activationBkgColor: v('--vz-accent-soft'),
          activationBorderColor: v('--vz-accent'),
          sequenceNumberColor: v('--vz-on-accent') || '#fff',
          clusterBkg: v('--vz-surface'),
          clusterBorder: v('--vz-line-strong') || v('--vz-line'),
          edgeLabelBackground: v('--vz-surface'),
          fontSize: '13.5px',
        },
        sequence: { actorFontWeight: 600, messageFontSize: 13, mirrorActors: false },
      }, CONFIG.mermaid || {}));
      if (!mermaidIconsReg && typeof window.mermaid.registerIconPacks === 'function') {
        mermaidIconsReg = true;
        try {
          await lib('iconsPack').catch(() => {});
          const pack = window.VZ_ICONS || {};
          const icons = {};
          for (const [k, body] of Object.entries({ ...ICONS, ...pack })) icons[k] = { body, width: 24, height: 24 };
          window.mermaid.registerIconPacks([{ name: 'lucide', icons }, { name: 'vz', icons }]);
        } catch {}
      }
    }
    return window.mermaid;
  }

  const decodeHtml = html => Object.assign(document.createElement('textarea'), { innerHTML: html }).value;
  function waitFonts(text, sketch = false) {
    if (!document.fonts?.load) return Promise.resolve();
    const fams = sketch ? ['400 16px "Patrick Hand"', '400 16px "Inter Variable"'] : ['400 16px "Inter Variable"', '600 16px "Inter Variable"'];
    return Promise.race([Promise.all(fams.map(f => document.fonts.load(f, text).catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
  }

  function addDiagramZoom(b) {
    if (b.closest('vz-zoom, [data-no-zoom]') || b.classList.contains('vz-viewable')) return;
    b.classList.add('vz-viewable');
    b.title = t('openDiagram');
    if (!b.hasAttribute('tabindex')) b.tabIndex = 0;
    if (!b.hasAttribute('role')) b.setAttribute('role', 'button');
    if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', t('openDiagram'));
    const open = () => openLightbox(b, { exportable: true, keepFlow: b.classList.contains('flow'), filename: 'vizbox-mermaid.svg' });
    b.addEventListener('pointerenter', () => lib('panzoom').catch(() => {}), { once: true });
    b.addEventListener('click', e => {
      if (e.target.closest('a, .vz-tools-bar') || String(getSelection())) return;
      open();
    });
    b.addEventListener('keydown', e => {
      if (e.target !== b) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  }

  function drawMermaid(nodes, { force = false } = {}) {
    mermaidQueue = mermaidQueue.then(async () => {
      for (const b of nodes) {
        if (!force && b.getAttribute('data-processed')) continue;
        const src = b._vzSrc || decodeHtml(b.innerHTML).replace(/<br\s*\/?>/gi, '<br/>').trim();
        b._vzSrc = src;
        const look = b.dataset.look || (b.classList.contains('sketch') || b.hasAttribute('sketch') ? 'handDrawn' : 'classic');
        const layout = b.dataset.layout || 'dagre';
        b.setAttribute('data-processed', 'true');
        try {
          const m = await mermaidLib({ look, layout });
          await waitFonts(src, look === 'handDrawn');
          const { svg, bindFunctions } = await m.render(`mermaid-vz-${++mermaidSeq}`, src);
          b.innerHTML = svg;
          bindFunctions?.(b);
          if (b.hasAttribute('data-flow')) b.classList.add('flow');
          addDiagramZoom(b);
        } catch (e) {
          b.setAttribute('data-processed', 'error');
          console.error('[vz] mermaid', e);
        }
      }
      document.dispatchEvent(new Event('vz:rendered'));
    });
    return mermaidQueue;
  }

  function redrawMermaidOnTheme() {
    const rendered = $$('pre.mermaid[data-processed="true"]');
    if (rendered.length) drawMermaid(rendered, { force: true });
  }

  // ---------- Open Registries: Tools, Fences, Stamps, Diagrams, Shells ----------
  const TOOLS = new Map();
  const TAG_ALIAS = new Map();
  const FENCES = new Map();
  const STAMPS = new Map();
  const DIAGRAMS = new Map();
  const SHELLS = {
    doc: 'shells/doc.css',
    blog: 'shells/blog.css',
    magazine: 'shells/magazine.css',
    slides: 'shells/slides.css',
    bento: 'shells/bento.css',
  };

  function registerTool(tag, spec) {
    const tName = tag.toLowerCase();
    const entry = { tag: tName, path: spec.path, needs: spec.needs || [], eager: !!spec.eager, css: spec.css !== false, aliases: spec.aliases || [] };
    TOOLS.set(tName, entry);
    for (const a of entry.aliases) TAG_ALIAS.set(a.toLowerCase(), tName);
  }
  const toolSpec = tag => {
    const low = tag.toLowerCase();
    return TOOLS.get(low) || TOOLS.get(TAG_ALIAS.get(low));
  };

  function define(tag, Cls, ...aliases) {
    if (!customElements.get(tag)) customElements.define(tag, Cls);
    for (const a of aliases) {
      if (a && !customElements.get(a)) customElements.define(a, class extends Cls {});
    }
  }

  // Register all built-in tools (strict canonical <vz-*> tags only)
  const BUILTIN_TOOLS = [
    // Illustration & Visual Storytelling
    ['vz-illust',     { path: 'tools/illustrate/illust',     needs: ['artPack'], eager: true,  aliases: [] }],
    ['vz-scene',      { path: 'tools/illustrate/scene',      needs: ['stamps', 'assets'], eager: true,  aliases: [] }],
    ['vz-motion',     { path: 'tools/illustrate/motion',     needs: ['assets'],  eager: false, aliases: [] }],
    ['vz-film',       { path: 'tools/illustrate/film',       needs: [],          eager: false, aliases: [] }],
    ['vz-iso',        { path: 'tools/illustrate/iso',        needs: ['assets'],  eager: false, aliases: [] }],
    ['vz-diagram',    { path: 'tools/illustrate/diagram',    needs: [],          eager: true,  aliases: [] }],
    ['vz-mindmap',    { path: 'tools/illustrate/mindmap',    needs: [],          eager: false, aliases: [] }],
    ['vz-3d',         { path: 'tools/illustrate/scene3d',    needs: [],          eager: false, aliases: [] }],
    ['vz-svg',        { path: 'tools/illustrate/svg',        needs: [],          eager: true,  aliases: [] }],
    ['vz-excalidraw', { path: 'tools/illustrate/excalidraw', needs: ['rough'],   eager: false, aliases: [] }],
    ['vz-figure',     { path: 'tools/illustrate/figure',     needs: [],          eager: true,  aliases: [] }],
    // Flow & Architecture
    ['vz-flow',       { path: 'tools/flow/flow',             needs: [],          eager: true,  aliases: [] }],
    ['vz-git',        { path: 'tools/flow/git',              needs: [],          eager: false, aliases: [] }],
    ['vz-fsm',        { path: 'tools/flow/fsm',              needs: [],          eager: false, aliases: [] }],
    ['vz-arrow',      { path: 'tools/flow/arrow',            needs: [],          eager: true,  aliases: [] }],
    ['vz-seq',        { path: 'tools/flow/seq',              needs: ['mermaid'], eager: false, aliases: [] }],
    ['vz-graph',      { path: 'tools/flow/graph',            needs: ['cytoscape'], eager: false, aliases: [] }],
    // Web, UI Mockups & Sandbox
    ['vz-preview',    { path: 'tools/web/preview',           needs: [],          eager: true,  aliases: [] }],
    ['vz-mock',       { path: 'tools/web/mock',              needs: [],          eager: true,  aliases: [] }],
    ['vz-device',     { path: 'tools/web/device',            needs: [],          eager: true,  aliases: [] }],
    // Interactive & Reading
    ['vz-state',      { path: 'tools/interactive/state',     needs: [],          eager: true,  aliases: ['vz-slider', 'vz-toggle', 'vz-out', 'vz-select'] }],
    ['vz-roadmap',    { path: 'tools/interactive/roadmap',   needs: [],          eager: false, aliases: [] }],
    ['vz-algo',       { path: 'tools/interactive/algo',      needs: [],          eager: false, aliases: [] }],
    ['vz-sidenote',   { path: 'tools/interactive/sidenote',  needs: [],          eager: true,  aliases: [] }],
    ['vz-video',      { path: 'tools/interactive/video',     needs: [],          eager: true,  aliases: [] }],
    ['vz-tabs',       { path: 'tools/interactive/tabs',      needs: [],          eager: true,  aliases: [] }],
    ['vz-compare',    { path: 'tools/interactive/compare',   needs: [],          eager: true,  aliases: [] }],
    ['vz-drawer',     { path: 'tools/interactive/drawer',    needs: [],          eager: true,  aliases: [] }],
    ['vz-peek',       { path: 'tools/interactive/peek',      needs: [],          eager: true,  aliases: [] }],
    ['vz-note',       { path: 'tools/interactive/note',      needs: [],          eager: true,  aliases: [] }],
    ['vz-mark',       { path: 'tools/interactive/mark',      needs: ['notation'], eager: true, aliases: [] }],
    ['vz-term',       { path: 'tools/interactive/term',      needs: [],          eager: true,  aliases: ['vz-glossary'] }],
    ['vz-timeline',   { path: 'tools/interactive/timeline',  needs: [],          eager: true,  aliases: [] }],
    ['vz-steps',      { path: 'tools/interactive/steps',     needs: [],          eager: true,  aliases: [] }],
    ['vz-scrolly',    { path: 'tools/interactive/scrolly',   needs: ['scrollama'], eager: true, aliases: [] }],
    ['vz-tour',       { path: 'tools/interactive/tour',      needs: [],          eager: true,  aliases: [] }],
    ['vz-zoom',       { path: 'tools/interactive/zoom',      needs: ['panzoom'], eager: false, aliases: [] }],
    ['vz-copy-md',    { path: 'tools/interactive/copy-md',   needs: [],          eager: true,  aliases: [] }],
    ['vz-callout',    { path: 'tools/interactive/callout',   needs: [],          eager: true,  aliases: [] }],
    ['vz-cards',      { path: 'tools/interactive/cards',     needs: [],          eager: true,  aliases: ['vz-card'] }],
    ['vz-board',      { path: 'tools/interactive/board',     needs: [],          eager: true,  aliases: [] }],
    // Data, Code & Geo
    ['vz-chart',      { path: 'tools/data/chart',            needs: ['echarts'], eager: false, aliases: [] }],
    ['vz-sankey',     { path: 'tools/data/sankey',           needs: [],          eager: false, aliases: [] }],
    ['vz-table',      { path: 'tools/data/table',            needs: ['papaparse'], eager: true, aliases: [] }],
    ['vz-code',       { path: 'tools/data/code',             needs: ['hljs'],    eager: false, aliases: [] }],
    ['vz-magic-code', { path: 'tools/data/magic-code',       needs: ['hljs'],    eager: false, aliases: [] }],
    ['vz-command',    { path: 'tools/data/command',          needs: [],          eager: true,  aliases: [] }],
    ['vz-api',        { path: 'tools/data/api',              needs: ['hljs'],    eager: false, aliases: [] }],
    ['vz-tree',       { path: 'tools/data/tree',             needs: [],          eager: true,  aliases: [] }],
    ['vz-gantt',      { path: 'tools/data/gantt',            needs: [],          eager: false, aliases: [] }],
    ['vz-erd',        { path: 'tools/data/erd',              needs: [],          eager: false, aliases: [] }],
    ['vz-packet',     { path: 'tools/data/packet',           needs: [],          eager: false, aliases: [] }],
    ['vz-railroad',   { path: 'tools/data/railroad',         needs: [],          eager: false, aliases: [] }],
    ['vz-schema',     { path: 'tools/data/schema',           needs: [],          eager: true,  aliases: [] }],
    ['vz-kpi',        { path: 'tools/data/kpi',              needs: [],          eager: true,  aliases: [] }],
    ['vz-diff',       { path: 'tools/data/diff',             needs: ['diff2html'], eager: false, aliases: [] }],
    ['vz-json',       { path: 'tools/data/json',             needs: [],          eager: true,  aliases: [] }],
    ['vz-math',       { path: 'tools/data/math',             needs: ['katex'],   eager: false, aliases: [] }],
    ['vz-cron',       { path: 'tools/data/cron',             needs: ['cron'],    eager: true,  aliases: [] }],
    ['vz-cast',       { path: 'tools/data/cast',             needs: ['cast'],    eager: false, aliases: [] }],
    ['vz-vega',       { path: 'tools/data/vega',             needs: ['vega'],    eager: false, aliases: [] }],
    ['vz-map',        { path: 'tools/data/map',              needs: ['maplibre', 'turf'], eager: false, aliases: [] }],
    ['vz-icon',       { path: 'tools/data/icon',             needs: ['iconsPack'], eager: true, aliases: [] }],
  ];
  BUILTIN_TOOLS.forEach(([tag, spec]) => registerTool(tag, spec));

  // ---------- Viewport-first Lazy Loader ----------
  const isEager = () => CONFIG.eager || /[?&#]eager\b/.test(location.search + location.hash) || document.documentElement.hasAttribute('data-eager');
  const afterPaint = () => new Promise(resolve => {
    setTimeout(resolve, 1200);
    const painted = () => requestAnimationFrame(() => setTimeout(resolve, 0));
    const wait = () => (document.documentElement.classList.contains('vz-css-wait') ? setTimeout(wait, 25) : painted());
    wait();
  });

  const inflight = new Set(), queued = [], jobs = new Map();
  const startedFiles = new Map(), startedLibs = new Map();
  let viewIO, nearIO, prefetched = false;

  const needsOf = el => {
    const spec = toolSpec(el.tagName);
    if (!spec) return [];
    const extra = [];
    const low = el.tagName.toLowerCase();
    if (low === 'vz-chart' && el.hasAttribute('type')) extra.push('papaparse');
    if (low === 'vz-vega' && el.querySelector('script[type="text/csv"], script[type="text/tab-separated-values"]')) extra.push('papaparse');
    if ((low === 'vz-scene' || low === 'vz-diagram' || low === 'vz-flow') && (el.getAttribute('style') === 'sketch' || el.hasAttribute('sketch'))) extra.push('rough');
    if (low === 'vz-svg' && (el.hasAttribute('sketch') || el.getAttribute('style') === 'sketch')) extra.push('rough');
    return [...new Set([...spec.needs, ...extra])];
  };

  function loadTool(el) {
    const spec = toolSpec(el.tagName);
    if (!spec) return Promise.resolve();
    const libs = needsOf(el).map(n => {
      if (!startedLibs.has(n)) startedLibs.set(n, lib(n).catch(e => console.error('[vz]', e.message)));
      return startedLibs.get(n);
    });
    if (!startedFiles.has(spec.path)) {
      if (spec.css) loadCss(resolveUrl(`${spec.path}.css`));
      startedFiles.set(spec.path, loadScript(resolveUrl(`${spec.path}.js`)).catch(e => console.error('[vz]', e.message)));
    }
    return Promise.all([startedFiles.get(spec.path), ...libs]);
  }

  function use(tag) {
    const spec = toolSpec(tag);
    if (!spec) return Promise.reject(new Error(`unknown tool "${tag}"`));
    const libs = (spec.needs || []).map(n => {
      if (!startedLibs.has(n)) startedLibs.set(n, lib(n).catch(e => console.error('[vz]', e.message)));
      return startedLibs.get(n);
    });
    if (!startedFiles.has(spec.path)) {
      if (spec.css) loadCss(resolveUrl(`${spec.path}.css`));
      startedFiles.set(spec.path, loadScript(resolveUrl(`${spec.path}.js`)).catch(e => console.error('[vz]', e.message)));
    }
    return Promise.all([startedFiles.get(spec.path), ...libs]);
  }

  function runJob(el) {
    const job = jobs.get(el);
    if (!job) return;
    jobs.delete(el);
    const p = Promise.resolve().then(job).catch(() => {});
    inflight.add(p);
    p.finally(() => { inflight.delete(p); if (!inflight.size) flush(); });
  }
  function flush() {
    queued.splice(0).forEach(runJob);
    if (!inflight.size) idlePrefetch();
  }
  function idlePrefetch() {
    const c = navigator.connection;
    if (prefetched || isEager() || !jobs.size || c?.saveData || /2g/.test(c?.effectiveType || '')) return;
    prefetched = true;
    const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
    idle(() => {
      const urls = new Set();
      const urlsOf = name => {
        const s = LIBS[name];
        return s ? [...(s.needs || []).flatMap(urlsOf), ...(s.js || []), ...(s.css || [])].map(vendorUrl) : [];
      };
      for (const el of jobs.keys()) {
        if (el.matches('pre.mermaid')) { urlsOf('mermaid').forEach(u => urls.add(u)); continue; }
        const spec = toolSpec(el.tagName);
        if (!spec || startedFiles.has(spec.path)) continue;
        urls.add(resolveUrl(`${spec.path}.js`));
        if (spec.css) urls.add(resolveUrl(`${spec.path}.css`));
        needsOf(el).filter(n => !startedLibs.has(n)).forEach(n => urlsOf(n).forEach(u => urls.add(u)));
      }
      urls.forEach(href => { if (!assets.has(href)) document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href })); });
    });
  }

  function schedule(el, job) {
    if (jobs.has(el)) return;
    jobs.set(el, job);
    const drawer = el.closest('vz-drawer');
    if (drawer && !drawer.isOpen) return drawer.addEventListener('vz-drawer:open', () => runJob(el), { once: true });
    if (isEager()) return runJob(el);
    viewIO ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { viewIO.unobserve(e.target); nearIO.unobserve(e.target); runJob(e.target); } }));
    nearIO ||= new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      nearIO.unobserve(e.target);
      if (inflight.size) queued.push(e.target); else runJob(e.target);
    }), { rootMargin: '100% 0px' });
    viewIO.observe(el);
    nearIO.observe(el);
  }

  const allTagSelector = () => [...TOOLS.keys(), ...TAG_ALIAS.keys()].join(',');

  async function scan(root = document) {
    const sel = allTagSelector();
    const els = sel ? $$(sel, root) : [];
    const eagerEls = els.filter(el => toolSpec(el.tagName)?.eager);
    const lazyEls = els.filter(el => !toolSpec(el.tagName)?.eager);
    eagerEls.forEach(loadTool);
    const mermaids = $$('pre.mermaid:not([data-processed])', root);
    if (!lazyEls.length && !mermaids.length) return;
    await afterPaint();
    lazyEls.forEach(el => schedule(el, () => loadTool(el)));
    mermaids.forEach(b => schedule(b, () => drawMermaid([b])));
  }

  function loadAll() {
    [...jobs.keys()].forEach(runJob);
    return Promise.all([...inflight, mermaidQueue]);
  }


  // ---------- Asset registry stub (VZ.assets) ----------
  // The real registry lives in tools/illustrate/assets.js (lib "assets"). Until it is loaded these thin stubs
  // exist so a page can call VZ.assets / VZ.loadPack before any engine element is on the page: each call loads
  // the lib once, then forwards to the real implementation, which replaces the stubs when it executes.
  const assetStub = {};
  const forwardAsset = (name, get, chain) => (...args) => lib('assets').then(() => {
    const real = get();
    if (real === assetStub[name] || typeof real !== 'function') throw new Error('VZ.assets failed to load');
    return real(...args);
  }).then(r => (chain ? VZ.assets : r));
  ['register', 'resolve', 'list', 'toImage', 'parse'].forEach(name => {
    assetStub[name] = forwardAsset(name, () => VZ.assets[name], name === 'register');
  });
  assetStub.stub = true;

  // ---------- Engine registration queue ----------
  // VZ.registerMotion / registerMotionProp / registerMotionAction / registerMotionLook / registerIsoKind / registerIsoIcon can be called at
  // page start, before vz-motion / vz-iso load. Calls wait in VZ.__pending[name]; each engine replays them right after
  // it assigns the real function (which overwrites the stub below).
  const pendingReg = {};
  const regStub = {};
  ['registerMotion', 'registerMotionProp', 'registerMotionAction', 'registerMotionLook', 'registerIsoKind', 'registerIsoIcon'].forEach(name => {
    regStub[name] = (...args) => { (pendingReg[name] || (pendingReg[name] = [])).push(args); return VZ; };
  });

  // ---------- Public API (window.VZ) ----------
  const VZ = {
    _core: true,
    version: '0.2.0',
    base: BASE,
    shared: BASE,
    config: CONFIG,
    ready: false,
    stamps: STAMPS,
    assets: assetStub,
    __pending: pendingReg,
    ...regStub,
    loadPack: (...a) => lib('assets').then(() => VZ.loadPack(...a)),
    registerAssetPack: (...a) => lib('assets').then(() => VZ.registerAssetPack(...a)),
    diagrams: DIAGRAMS,
    fences: FENCES,
    shells: SHELLS,
    icons: ICONS,
    configure(opts = {}) {
      Object.assign(CONFIG, opts);
      if (opts.labels) Object.assign(LABELS, opts.labels);
      if (opts.theme) setTheme(opts.theme, { persist: false, silent: true });
      return VZ;
    },
    define,
    registerTool,
    registerLib,
    registerFence(lang, fn) { FENCES.set(lang.toLowerCase(), fn); return VZ; },
    registerIcon(name, svgInner) { ICONS[name] = svgInner; return VZ; },
    registerStamp(name, fnOrSvg) { STAMPS.set(name, fnOrSvg); return VZ; },
    registerDiagram(type, fn) { DIAGRAMS.set(type.toLowerCase(), fn); return VZ; },
    registerShell(name, cssPath) { SHELLS[name.toLowerCase()] = cssPath; return VZ; },
    registerTheme,
    theme: currentTheme,
    isDark,
    setTheme,
    cycleTheme,
    token,
    esc, norm, slug, dedent, copy, toast, fail,
    t, icon, button, player, stepper, rangeFill,
    loadScript, loadCss, lib, use, hljsLang, hljsTheme,
    payload, rows,
    serializeSVG, exportSVG, exportPNG, attachExportBar, openLightbox,
    mermaid: mermaidLib, drawMermaid,
    scan, loadAll,
    // Populated by page.js when running in full-page mode; safe no-op in headless mode
    enhance: () => {},
    exportMarkdown: () => '',
  };

  window.VZ = VZ;

  // Boot headless mode automatically unless page.js is driving startup
  function bootCore() {
    readLabels();
    if (CONFIG.theme && !document.documentElement.dataset.theme) {
      document.documentElement.dataset.theme = CONFIG.theme;
    }
    if (!window.__VZ_PAGE_BOOT) {
      scan(document).then(() => {
        VZ.ready = true;
        document.dispatchEvent(new Event('vz:ready'));
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootCore);
  else bootCore();
})();
