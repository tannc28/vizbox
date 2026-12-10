/* VizBox v0.2 — Full Instant Page Runtime (page.js).
   Turns Markdown or plain HTML into a finished page with an opt-in Shell:
     <script src="https://cdn.jsdelivr.net/npm/vizbox@0.2.0/page.js" data-shell="blog"></script>
   Shells: doc (default) | blog | magazine | slides | bento | none.
   Opt-outs on <html> or <script>: data-chrome="full|minimal|none", data-no-autolayout, data-no-autotable, data-no-persist. */
(() => {
  if (window.__VZ_PAGE_LOADED) return;
  window.__VZ_PAGE_LOADED = true;
  window.__VZ_PAGE_BOOT = true;

  const SCRIPT = document.currentScript;
  const BASE = (SCRIPT?.src || '').replace(/\/page\.js(\?.*)?$/, '');
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const shellName = (
    SCRIPT?.dataset.shell
    || root.dataset.shell
    || (window.VZ_CONFIG || {}).shell
    || 'doc'
  ).toLowerCase();

  const chromeMode = (
    SCRIPT?.dataset.chrome
    || root.dataset.chrome
    || (window.VZ_CONFIG || {}).chrome
    || 'full'
  ).toLowerCase();

  const hasFlag = name => SCRIPT?.hasAttribute(name) || root.hasAttribute(name);
  const density = SCRIPT?.dataset.density || root.dataset.density || (window.VZ_CONFIG || {}).density;
  if (density && !root.dataset.density) root.dataset.density = density;
  else if (!root.dataset.density) {
    try {
      const savedDensity = localStorage.getItem('vz:density');
      if (savedDensity && savedDensity !== 'default') root.dataset.density = savedDensity;
    } catch {}
  }

  const THEMES = [
    { id: 'light', label: 'Light', bg: '#ffffff', accent: '#1d4ed8' },
    { id: 'paper', label: 'Paper', bg: '#faf8f4', accent: '#0f766e' },
    { id: 'mono', label: 'Mono', bg: '#ffffff', accent: '#111111' },
    { id: 'sepia', label: 'Sepia', bg: '#faf6ef', accent: '#b45309' },
    { id: 'dark', label: 'Dark', bg: '#0c0d0f', accent: '#60a5fa' },
    { id: 'blueprint', label: 'Blueprint', bg: '#0a1628', accent: '#38bdf8' },
  ];
  const DENSITIES = [
    { id: 'compact', label: 'Compact' },
    { id: 'default', label: 'Default' },
    { id: 'airy', label: 'Airy' },
  ];
  const TOC_EXCLUDE = '.uc, .card, details, .footnotes, .sr-only, vz-tabs, vz-steps, vz-drawer, vz-device, vz-mock, .mock-web, vz-preview, vz-scrolly';

  // Restore saved theme before paint (unless page explicitly set data-theme)
  if (!root.dataset.theme) {
    try {
      const saved = localStorage.getItem('vz:theme');
      if (saved) root.dataset.theme = saved;
    } catch {}
  }

  // Load layered stylesheets before revealing page to avoid FOUC (skip if shell="none")
  const cssWait = [];
  function attachCss(href, attr) {
    if ($(`link[${attr}]`) || $(`link[href$="${href.split('/').slice(-2).join('/')}"]`)) return;
    cssWait.push(new Promise(ok => {
      const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
      l.setAttribute(attr, '1');
      l.onload = l.onerror = ok;
      (document.head || root).append(l);
    }));
  }

  if (shellName !== 'none' && BASE) {
    const hide = Object.assign(document.createElement('style'), { textContent: 'html.vz-css-wait{visibility:hidden}' });
    root.classList.add('vz-css-wait');
    (document.head || root).append(hide);
    attachCss(`${BASE}/tokens/core.css`, 'data-vz-core-css');
    attachCss(`${BASE}/shells/base.css`, 'data-vz-base-css');
    const shellCss = {
      doc: 'shells/doc.css',
      blog: 'shells/blog.css',
      magazine: 'shells/magazine.css',
      slides: 'shells/slides.css',
      bento: 'shells/bento.css',
    }[shellName];
    if (shellCss) attachCss(`${BASE}/${shellCss}`, 'data-vz-shell-css');
    // Editorial classes work inside doc shell too if used
    if (shellName === 'doc') attachCss(`${BASE}/shells/magazine.css`, 'data-vz-ed-css');
    // Mockup web frame support
    attachCss(`${BASE}/tools/web/mock.css`, 'data-vz-mock-css');
    const show = () => root.classList.remove('vz-css-wait');
    Promise.all(cssWait).then(show);
    setTimeout(show, 3500);
  }

  // Ensure core.js is loaded first
  function ensureCore() {
    if (window.VZ?._core) return Promise.resolve(window.VZ);
    return new Promise((ok, err) => {
      const s = Object.assign(document.createElement('script'), { src: `${BASE}/core.js` });
      s.onload = () => ok(window.VZ);
      s.onerror = () => err(new Error('cannot load core.js'));
      (document.head || root).append(s);
    });
  }

  const STORE_KEY = 'vz:' + location.pathname;
  const store = {
    load() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; } },
    save(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch {} },
  };
  const textOf = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';

  // ---------- Markdown Renderer with Extensible Fences ----------
  const FENCE_ATTR = /^([a-z][a-z0-9-]*)=("[^"]*"|\S+)$/;
  const scriptText = txt => txt.replace(/<\/script/gi, '<\\/script');

  function renderFence(VZ, { text, lang }) {
    const tokens = (lang || '').trim().match(/[^\s"=]+="[^"]*"|\S+/g) || [];
    const [kindRaw = '', ...args] = tokens;
    const kind = kindRaw.toLowerCase();
    const attrs = args.filter(a => FENCE_ATTR.test(a)).map(a => {
      const [, k, v] = a.match(FENCE_ATTR);
      return ` ${k}="${VZ.esc(v.replace(/^"|"$/g, ''))}"`;
    }).join('');
    const flags = args.filter(a => !a.includes('='));
    const bare = flags[0] || '';

    // 1. User-registered custom fence wins
    if (VZ.fences.has(kind)) {
      const out = VZ.fences.get(kind)({ text, lang, kind, flags, attrs, args });
      if (out !== false && out != null) return out;
    }

    // 2. Built-in v0.1 fences (canonical <vz-*> widgets only)
    if (kind === 'mermaid') {
      const extra = [];
      if (flags.includes('sketch') || flags.includes('handdrawn')) extra.push('data-look="handDrawn"');
      if (flags.includes('elk')) extra.push('data-layout="elk"');
      if (flags.includes('flow')) extra.push('data-flow');
      return `<pre class="mermaid"${extra.length ? ' ' + extra.join(' ') : ''}${attrs}>${VZ.esc(text)}</pre>`;
    }
    if (kind === 'scene') {
      const style = flags.find(f => ['sketch', 'clean', 'minimal'].includes(f));
      const layout = flags.find(f => ['strip', 'stage'].includes(f));
      const exp = flags.includes('exportable') ? ' exportable' : '';
      return `<vz-scene${style ? ` style="${style}"` : ''}${layout ? ` layout="${layout}"` : ''}${exp}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-scene>`;
    }
    if (kind === 'diagram') {
      const type = flags.find(f => !['sketch', 'clean', 'exportable'].includes(f)) || 'cycle';
      const style = flags.find(f => ['sketch', 'clean'].includes(f));
      const exp = flags.includes('exportable') ? ' exportable' : '';
      return `<vz-diagram type="${VZ.esc(type)}"${style ? ` style="${style}"` : ''}${exp}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-diagram>`;
    }
    if (kind === 'flow') {
      const mode = flags.find(f => ['static', 'interactive'].includes(f));
      const route = flags.find(f => ['ortho', 'curve'].includes(f));
      const style = flags.find(f => ['sketch', 'clean'].includes(f));
      return `<vz-flow${mode === 'interactive' ? ' interactive' : ''}${route ? ` route="${route}"` : ''}${style ? ` style="${style}"` : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-flow>`;
    }
    if (kind === 'excalidraw') {
      return `<vz-excalidraw${attrs}><script type="application/json">${scriptText(text)}</script></vz-excalidraw>`;
    }
    if (kind === 'preview' || kind === 'demo' || kind === 'sandbox') {
      const ed = flags.includes('editable') ? ' editable' : '';
      return `<vz-preview${ed}${attrs}><template>${text}</template></vz-preview>`;
    }
    if (kind === 'math') return `<vz-math display>${VZ.esc(text)}</vz-math>`;
    if (kind === 'chart') {
      return bare ? `<vz-chart type="${VZ.esc(bare)}"${flags.includes('stack') ? ' stack' : ''}${attrs}><script type="text/csv">${scriptText(text)}</script></vz-chart>`
        : `<vz-chart${attrs}><script type="application/json">${scriptText(text)}</script></vz-chart>`;
    }
    if (kind === 'vega-lite' || kind === 'vega') return `<vz-vega${attrs}><script type="application/json">${scriptText(text)}</script></vz-vega>`;
    if (kind === 'cast' || kind === 'terminal') return `<vz-cast${attrs}><script type="text/plain">${scriptText(text)}</script></vz-cast>`;
    if (kind === 'cron') return text.split('\n').filter(l => l.trim()).map(l => `<p><vz-cron>${VZ.esc(l.trim())}</vz-cron></p>`).join('');
    if (kind === 'table' || kind === 'csv' || kind === 'tsv') {
      return `<vz-table${attrs}><script type="${kind === 'tsv' ? 'text/tab-separated-values' : 'text/csv'}">${scriptText(text)}</script></vz-table>`;
    }
    if (kind === 'api') {
      return `<vz-api${attrs}><script type="text/plain">${scriptText(text)}</script></vz-api>`;
    }
    if (kind === 'tree') {
      return `<vz-tree${flags.includes('collapsed') ? ' collapsed' : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-tree>`;
    }
    if (kind === 'schema') {
      return `<vz-schema${attrs}><script type="text/plain">${scriptText(text)}</script></vz-schema>`;
    }
    if (kind === 'kpi') {
      return `<vz-kpi${flags.includes('compact') ? ' compact' : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-kpi>`;
    }
    if (kind === 'illust') {
      return `<vz-illust${attrs}>${VZ.esc(text)}</vz-illust>`;
    }
    if (kind === 'callout') {
      const tone = !/\btone=/.test(attrs) ? flags.find(f => ['note', 'tip', 'info', 'warn', 'warning', 'danger', 'caution', 'risk', 'ok', 'success', 'important'].includes(f.toLowerCase())) : '';
      const coll = flags.includes('collapsible') ? ' collapsible' : '';
      const open = flags.includes('open') ? ' open' : '';
      return `<vz-callout${tone ? ` tone="${VZ.esc(tone.toLowerCase())}"` : ''}${coll}${open}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-callout>`;
    }
    if (kind === 'cards') {
      const cols = !/\bcols=/.test(attrs) ? flags.find(f => /^[1-6]$/.test(f)) : '';
      return `<vz-cards${cols ? ` cols="${cols}"` : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-cards>`;
    }
    if (kind === 'cmd' || kind === 'command') {
      const mode = !/\bmode=/.test(attrs) ? flags.find(f => ['npx', 'add', 'dev', 'run', 'exec', 'install'].includes(f.toLowerCase())) : '';
      return `<vz-command${mode ? ` mode="${VZ.esc(mode.toLowerCase())}"` : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-command>`;
    }
    if (kind === 'mindmap') {
      const layout = !/\blayout=/.test(attrs) ? flags.find(f => ['both', 'right'].includes(f.toLowerCase())) : '';
      return `<vz-mindmap${layout ? ` layout="${VZ.esc(layout.toLowerCase())}"` : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-mindmap>`;
    }
    if (kind === 'gantt') {
      return `<vz-gantt${attrs}><script type="text/plain">${scriptText(text)}</script></vz-gantt>`;
    }
    if (kind === 'erd') {
      return `<vz-erd${attrs}><script type="text/plain">${scriptText(text)}</script></vz-erd>`;
    }
    if (kind === 'board' || kind === 'kanban') {
      const compact = flags.includes('compact') ? ' compact' : '';
      return `<vz-board${compact}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-board>`;
    }
    if (kind === '3d' || kind === 'scene3d') {
      const type = !/\btype=/.test(attrs) ? flags.find(f => ['layers', 'surface', 'globe', 'model'].includes(f.toLowerCase())) : '';
      const rot = flags.includes('rotate') ? ' rotate' : '';
      return `<vz-3d${type ? ` type="${VZ.esc(type.toLowerCase())}"` : ''}${rot}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-3d>`;
    }
    if (kind === 'motion') {
      const play = !/\bplay=/.test(attrs) ? flags.find(f => ['view', 'click', 'hover', 'loop', 'idle', 'none'].includes(f.toLowerCase())) : '';
      const preset = !/\bpreset=/.test(attrs) ? flags.find(f => !['view', 'click', 'hover', 'loop', 'idle', 'none'].includes(f.toLowerCase())) : '';
      const body = text.trim() ? `<script type="text/plain">${scriptText(text)}</script>` : '';
      return `<vz-motion${preset ? ` preset="${VZ.esc(preset.toLowerCase())}"` : ''}${play ? ` play="${VZ.esc(play.toLowerCase())}"` : ''}${attrs}>${body}</vz-motion>`;
    }
    if (kind === 'film') {
      return `<vz-film${attrs}><script type="text/plain">${scriptText(text)}</script></vz-film>`;
    }
    if (kind === 'iso' || kind === 'isometric') {
      return `<vz-iso${attrs}><script type="text/plain">${scriptText(text)}</script></vz-iso>`;
    }
    if (kind === 'magic-code' || kind === 'magiccode') {
      const langAttr = !/\blang=/.test(attrs) && bare ? ` lang="${VZ.esc(bare)}"` : '';
      return `<vz-magic-code${langAttr}${attrs}><script type="text/plain">${scriptText(text)}</script></vz-magic-code>`;
    }
    if (kind === 'roadmap') {
      return `<vz-roadmap${attrs}><script type="text/plain">${scriptText(text)}</script></vz-roadmap>`;
    }
    if (kind === 'packet') {
      return `<vz-packet${attrs}><script type="text/plain">${scriptText(text)}</script></vz-packet>`;
    }
    if (kind === 'railroad') {
      return `<vz-railroad${attrs}><script type="text/plain">${scriptText(text)}</script></vz-railroad>`;
    }
    if (kind === 'algo') {
      return `<vz-algo${attrs}><script type="text/plain">${scriptText(text)}</script></vz-algo>`;
    }
    if (kind === 'git') {
      return `<vz-git${attrs}><script type="text/plain">${scriptText(text)}</script></vz-git>`;
    }
    if (kind === 'fsm' || kind === 'state-machine') {
      return `<vz-fsm${attrs}><script type="text/plain">${scriptText(text)}</script></vz-fsm>`;
    }
    if (kind === 'sankey') {
      return `<vz-sankey${attrs}><script type="text/plain">${scriptText(text)}</script></vz-sankey>`;
    }
    if (kind) return `<vz-code lang="${VZ.esc(kind)}"${attrs}><script type="text/plain">${scriptText(text)}</script></vz-code>`;
    return false;
  }

  const ALERTS = { NOTE: 'note', TIP: 'tip', IMPORTANT: 'info', WARNING: 'warn', CAUTION: 'danger' };
  function convertAlerts(VZ, box) {
    $$('blockquote', box).forEach(q => {
      const p = q.firstElementChild;
      const m = p?.tagName === 'P' && p.innerHTML.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(<br\s*\/?>)?/i);
      if (!m) return;
      const kind = m[1].toUpperCase();
      p.innerHTML = p.innerHTML.slice(m[0].length);
      if (!p.innerHTML.trim()) p.remove();
      const c = document.createElement('vz-callout');
      c.setAttribute('tone', ALERTS[kind]);
      c.setAttribute('title', VZ.t('alert.' + kind.toLowerCase()));
      c.append(...q.childNodes);
      q.replaceWith(c);
    });
  }

  const sourceOf = el => [...el.childNodes].map(n => n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? n.outerHTML : '').join('');

  async function renderMarkdown(VZ) {
    const blocks = $$('vz-md, script[type="text/markdown"]').filter(el =>
      el.tagName === 'VZ-MD' || !el.parentElement?.matches('vz-md'));
    if (!blocks.length) return;
    const rawList = blocks.map(el => {
      const inner = el.tagName === 'VZ-MD' ? el.querySelector(':scope > script[type="text/markdown"]') : el;
      return VZ.dedent(inner ? inner.textContent : sourceOf(el));
    });
    // Snapshot raw Markdown before replacement for <vz-copy-md> / VZ.toMarkdown()
    if (!window.__VZ_RAW_MD && !$('h1') && rawList.some(s => s.trim())) {
      window.__VZ_RAW_MD = rawList.join('\n\n');
    }
    const all = rawList.join('\n');
    const useFootnotes = /\[\^[^\]]+\]/.test(all), useMath = /\$[^\s$]/.test(all);
    try {
      await Promise.all([VZ.lib('marked'), useFootnotes && VZ.lib('footnote'), useMath && VZ.lib('mdmath')]);
    } catch (e) {
      blocks.forEach(b => b.replaceWith(Object.assign(document.createElement('div'), { className: 'vz-error', textContent: `markdown: ${e.message}` })));
      return;
    }
    const md = new marked.Marked({ gfm: true, renderer: { code: tok => renderFence(VZ, tok) } });
    if (useFootnotes) md.use(markedFootnote());
    if (useMath) md.use(markedKatex({ throwOnError: false, nonStandard: false }));
    const bodyStart = document.body.firstChild;
    blocks.forEach((el, idx) => {
      const box = document.createElement('div');
      box.className = 'vz-md';
      box._vzRawMd = rawList[idx];
      box.innerHTML = md.parse(rawList[idx]);
      convertAlerts(VZ, box);
      if (el.closest('head')) { document.body.insertBefore(box, bodyStart); el.remove(); }
      else el.replaceWith(box);
    });
  }

  // ---------- Shell Layouts ----------
  function ensureId(VZ, h) {
    if (h.id) return h.id;
    const base = VZ.slug(h.textContent);
    let id = base;
    for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
    h.id = id;
    return id;
  }

  function wrapHeader(main) {
    const first = main.firstElementChild;
    const h1 = first?.classList.contains('vz-md') ? first.firstElementChild : first;
    if (h1?.tagName === 'H1' && !$('.vz-head', main)) {
      const head = document.createElement('header');
      head.className = 'vz-head';
      h1.before(head);
      head.append(h1);
      const p = head.nextElementSibling;
      if (p?.tagName === 'P' && !p.className) { p.className = 'lede'; head.append(p); }
    }
  }

  function moveBodyInto(target) {
    [...document.body.childNodes].forEach(n => {
      if (!(n.nodeType === 1 && n.matches('script, style, template, link'))) target.append(n);
    });
  }

  function addFloatTools(VZ, { progress = true } = {}) {
    if (chromeMode === 'none') return;
    if (progress) {
      const bar = Object.assign(document.createElement('div'), { className: 'vz-progress', innerHTML: '<i></i>' });
      document.body.append(bar);
      const fill = bar.firstChild;
      const upd = () => {
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        fill.style.width = `${Math.min(100, Math.max(0, (scrollY / max) * 100))}%`;
      };
      addEventListener('scroll', upd, { passive: true });
      addEventListener('resize', upd);
      upd();
    }
    const pill = document.createElement('div');
    pill.className = 'vz-float-tools';
    pill.innerHTML = `<button class="vz-btn icon sm" type="button" data-action="palette" aria-label="Quick jump" title="Quick jump (⌘K)">${VZ.icon('search')}</button>`
      + `<button class="vz-btn icon sm" type="button" data-action="copy-md" aria-label="Copy as Markdown" title="Copy page as Markdown">${VZ.icon('copy')}</button>`
      + `<button class="vz-btn icon sm" type="button" data-action="theme" aria-label="${VZ.esc(VZ.t('themeButton'))}" title="${VZ.esc(VZ.t('themeButton'))}">${VZ.icon('sun')}</button>`
      + `<button class="vz-btn icon sm" type="button" data-action="print" aria-label="${VZ.esc(VZ.t('printButton'))}" title="${VZ.esc(VZ.t('printButton'))}">${VZ.icon('printer')}</button>`;
    document.body.append(pill);
  }

  function headingParts(h) {
    const num = h.querySelector('.num');
    const numText = num ? num.textContent.trim() : '';
    const label = [...h.childNodes]
      .filter(n => n !== num && !(n.nodeType === 1 && n.classList?.contains('anchor')))
      .map(n => n.textContent).join('').trim();
    return { numText, label };
  }

  function buildDocShell(VZ) {
    if (hasFlag('data-no-autolayout') || chromeMode === 'none') return;
    if (!$('.page')) {
      let main = $('main');
      const page = document.createElement('div');
      page.className = 'page';
      if (main) main.replaceWith(page);
      else { main = document.createElement('main'); moveBodyInto(main); document.body.prepend(page); }
      const aside = document.createElement('aside');
      aside.className = 'toc';
      aside.innerHTML = `<p class="toc-title">${VZ.esc(VZ.t('toc'))}</p><nav></nav><div class="tools"></div>`;
      page.append(aside, main);
      wrapHeader(main);
    }
    buildToc(VZ);
  }

  function buildToc(VZ) {
    const main = $('main'), toc = $('.toc nav');
    if (!main || !toc || chromeMode === 'none') return;
    const panel = toc.closest('.toc');
    const page = panel.closest('.page') || document.body;
    panel.setAttribute('aria-label', VZ.t('toc'));

    try {
      if (localStorage.getItem('vz:toc') === 'collapsed') page.classList.add('toc-collapsed');
    } catch {}

    const hs = $$('h2, h3', main).filter(h => !h.closest(TOC_EXCLUDE));

    // Static pinned header (.toc-head): title, section count, collapse toggle, and auto filter (>= 6 headings)
    let head = panel.querySelector(':scope > .toc-head');
    if (!head) {
      head = document.createElement('div');
      head.className = 'toc-head';
      const row = document.createElement('div');
      row.className = 'toc-head-row';
      const title = panel.querySelector(':scope > .toc-title') || Object.assign(document.createElement('p'), { className: 'toc-title', textContent: VZ.t('toc') });
      row.append(title);
      if (hs.length >= 6) {
        const countBadge = Object.assign(document.createElement('span'), { className: 'toc-count', textContent: String(hs.length) });
        countBadge.setAttribute('aria-hidden', 'true');
        row.append(countBadge);
      }
      const collapseBtn = document.createElement('button');
      collapseBtn.className = 'toc-collapse';
      collapseBtn.type = 'button';
      collapseBtn.dataset.action = 'toc-collapse';
      collapseBtn.setAttribute('aria-label', 'Collapse sidebar');
      collapseBtn.title = 'Collapse sidebar';
      collapseBtn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/></svg>';
      row.append(collapseBtn);
      head.append(row);
      if (hs.length >= 6) {
        const searchWrap = document.createElement('div');
        searchWrap.className = 'toc-search';
        searchWrap.innerHTML = '<input type="search" class="toc-filter" placeholder="Filter sections..." aria-label="Filter contents">';
        head.append(searchWrap);
      }
      panel.insertBefore(head, toc);
    }

    if (!page.querySelector(':scope > .toc-reopen')) {
      const reopen = document.createElement('button');
      reopen.className = 'toc-reopen';
      reopen.type = 'button';
      reopen.dataset.action = 'toc-expand';
      reopen.setAttribute('aria-label', 'Show contents');
      reopen.title = 'Show contents';
      reopen.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>';
      page.append(reopen);
    }

    hs.forEach(h => {
      const id = ensureId(VZ, h);
      const { numText, label } = headingParts(h);
      const a = document.createElement('a');
      a.href = '#' + id;
      a.className = h.tagName === 'H3' ? 'l3' : 'l2';
      a.title = numText ? `${numText} ${label}` : label;
      a.innerHTML = (numText ? `<span class="toc-num">${VZ.esc(numText)}</span> ` : '') + `<span class="toc-lbl">${VZ.esc(label)}</span>`;
      toc.append(a);
      if (!h.querySelector(':scope > .anchor')) {
        const link = document.createElement('a');
        link.href = '#' + id; link.className = 'anchor'; link.textContent = '#';
        link.setAttribute('aria-hidden', 'true');
        link.tabIndex = -1;
        h.append(link);
      }
    });

    const emptyMsg = Object.assign(document.createElement('p'), { className: 'toc-empty', textContent: 'No matching sections', hidden: true });
    toc.append(emptyMsg);

    const links = $$('a', toc);
    if (links[0]) links[0].classList.add('active');
    const byId = new Map(links.map(a => [a.hash.slice(1), a]));

    // Wire TOC filter input (when >= 6 headings)
    const filterInput = head.querySelector('.toc-filter');
    const countBadge = head.querySelector('.toc-count');
    if (filterInput) {
      const applyFilter = () => {
        const q = VZ.norm(filterInput.value.trim());
        const show = links.map(a => !q || VZ.norm(a.textContent).includes(q));
        if (q) {
          let lastL2 = -1;
          links.forEach((a, idx) => {
            if (a.classList.contains('l2')) lastL2 = idx;
            else if (show[idx] && lastL2 >= 0) show[lastL2] = true;
          });
        }
        let shown = 0;
        links.forEach((a, idx) => { a.hidden = !show[idx]; if (show[idx]) shown++; });
        emptyMsg.hidden = shown > 0;
        if (countBadge) countBadge.textContent = q ? `${shown}/${links.length}` : String(links.length);
      };
      filterInput.addEventListener('input', applyFilter);
      filterInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          if (filterInput.value) { e.stopPropagation(); filterInput.value = ''; applyFilter(); }
          else if (innerWidth >= 1024) filterInput.blur();
        }
        if (e.key === 'Enter') { const first = links.find(a => !a.hidden); if (first) { e.preventDefault(); first.click(); } }
      });
    }

    // Static pinned bottom toolbar (.toc-foot): Theme selector + Print + Cmd+K + any preserved custom actions
    const oldTools = panel.querySelector(':scope > .tools, :scope > .toc-foot');
    const extras = oldTools ? [...oldTools.children].filter(el => {
      const act = el.dataset?.action;
      return act !== 'theme' && act !== 'print' && act !== 'palette' && act !== 'copy-md' && !el.classList.contains('toc-foot-row');
    }) : [];
    const foot = document.createElement('div');
    foot.className = 'toc-foot tools';
    const footRow = document.createElement('div');
    footRow.className = 'toc-foot-row';
    const themeOpts = THEMES.map(th => `<option value="${th.id}">${th.label}</option>`).join('');
    footRow.innerHTML = `<label class="toc-theme-wrap" title="${VZ.esc(VZ.t('themeButton'))}">${VZ.icon('sun')}`
      + `<select class="toc-theme" aria-label="${VZ.esc(VZ.t('themeButton'))}">${themeOpts}</select></label>`
      + `<button class="toc-tool toc-kbd" type="button" data-action="copy-md" aria-label="Copy as Markdown" title="Copy page as Markdown">MD</button>`
      + `<button class="toc-tool icon" type="button" data-action="print" aria-label="${VZ.esc(VZ.t('printButton'))}" title="${VZ.esc(VZ.t('printButton'))}">${VZ.icon('printer')}</button>`
      + `<button class="toc-tool toc-kbd" type="button" data-action="palette" aria-label="Quick jump" title="Quick jump (⌘K)">⌘K</button>`;
    foot.append(footRow);
    if (extras.length) {
      const extraRow = document.createElement('div');
      extraRow.className = 'toc-foot-extra';
      extraRow.append(...extras);
      foot.append(extraRow);
    }
    if (oldTools) oldTools.replaceWith(foot);
    else panel.append(foot);

    const themeSel = foot.querySelector('.toc-theme');
    const syncThemeSel = () => {
      const cur = VZ.theme();
      if (![...themeSel.options].some(o => o.value === cur)) {
        themeSel.add(new Option(cur.charAt(0).toUpperCase() + cur.slice(1), cur));
      }
      themeSel.value = cur;
    };
    syncThemeSel();
    themeSel.addEventListener('change', () => VZ.setTheme(themeSel.value));
    document.addEventListener('vz:theme', syncThemeSel);

    const btn = document.createElement('button');
    btn.className = 'toc-toggle'; btn.type = 'button'; btn.innerHTML = `${VZ.icon('menu')}<span>${VZ.esc(VZ.t('toc'))}</span>`;
    btn.setAttribute('aria-expanded', 'false');
    document.body.append(btn);

    const closeDrawer = () => {
      page.classList.remove('toc-open');
      btn.setAttribute('aria-expanded', 'false');
    };
    const centerIn = a => {
      if (toc.scrollHeight > toc.clientHeight) {
        const top = a.offsetTop - toc.offsetTop - toc.clientHeight / 2 + a.offsetHeight / 2;
        toc.scrollTop = Math.max(0, top);
      }
    };
    btn.addEventListener('click', () => {
      const open = page.classList.toggle('toc-open');
      btn.setAttribute('aria-expanded', String(open));
      const active = toc.querySelector('a.active');
      if (open && active) centerIn(active);
    });
    let activeId = links[0]?.hash.slice(1) || '';
    const setActive = id => {
      if (!id || id === activeId) return;
      const a = byId.get(id);
      if (!a) return;
      activeId = id;
      links.forEach(x => x.classList.toggle('active', x === a));
      centerIn(a);
    };
    const updateActive = () => {
      if (!hs.length) return;
      const atBottom = scrollY > 40 && innerHeight + scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) { setActive(hs[hs.length - 1].id); return; }
      let cur = hs[0].id;
      for (const h of hs) {
        if (h.getBoundingClientRect().top <= 120) cur = h.id;
        else break;
      }
      setActive(cur);
    };
    let spyRaf = 0;
    const scheduleSpy = () => {
      if (spyRaf) return;
      spyRaf = requestAnimationFrame(() => { spyRaf = 0; updateActive(); });
    };

    toc.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a) return;
      setActive(a.hash.slice(1));
      if (innerWidth < 1024) closeDrawer();
    });
    document.addEventListener('click', e => {
      if (innerWidth < 1024 && page.classList.contains('toc-open') && !e.target.closest('.toc, .toc-toggle')) closeDrawer();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && innerWidth < 1024 && page.classList.contains('toc-open')) {
        e.preventDefault();
        closeDrawer();
        btn.focus();
      }
    });

    let lastY = scrollY;
    addEventListener('scroll', () => {
      scheduleSpy();
      const y = scrollY, d = y - lastY;
      if (Math.abs(d) < 8) return;
      const edge = y < 80 || innerHeight + y > document.documentElement.scrollHeight - 80;
      btn.classList.toggle('tuck', d > 0 && !edge && btn.getAttribute('aria-expanded') !== 'true');
      lastY = y;
    }, { passive: true });
    addEventListener('resize', scheduleSpy, { passive: true });
    addEventListener('hashchange', scheduleSpy);
    document.addEventListener('vz:rendered', scheduleSpy);
    updateActive();
  }

  function buildArticleShell(VZ, cls) {
    if (!hasFlag('data-no-autolayout')) {
      let main = $('main');
      if (!main) { main = document.createElement('main'); moveBodyInto(main); document.body.prepend(main); }
      main.classList.add(cls);
      wrapHeader(main);
    }
    addFloatTools(VZ, { progress: cls !== 'vz-bento-page' });
  }

  function buildSlidesShell(VZ) {
    const md = $('.vz-md');
    const source = md || $('main') || document.body;
    const kids = [...source.childNodes].filter(n => !(n.nodeType === 1 && n.matches('script, style, template, link')));
    const slides = [];
    let cur = null;
    const pushSlide = () => { cur = document.createElement('section'); cur.className = 'vz-slide'; slides.push(cur); };
    for (const node of kids) {
      if (node.nodeType === 3 && !node.textContent.trim()) continue;
      if (node.nodeType === 1 && node.tagName === 'HR') { cur = null; continue; }
      if (node.nodeType === 1 && (node.tagName === 'H2' || (node.tagName === 'H1' && cur))) pushSlide();
      if (!cur) pushSlide();
      cur.append(node);
    }
    if (!slides.length) return;
    const deck = document.createElement('div');
    deck.className = 'vz-deck';
    slides.forEach((s, idx) => { s.dataset.slide = idx + 1; deck.append(s); });
    if (md) md.replaceWith(deck); else document.body.prepend(deck);
    document.body.classList.add('vz-slides-mode');

    let i = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.replace('#s', ''), 10) || 1) - 1));
    const bar = document.createElement('div');
    bar.className = 'vz-slide-bar';
    bar.innerHTML = VZ.button('prev', 'prev', VZ.t('prev'), { iconOnly: true, sm: true })
      + VZ.button('next', 'next', VZ.t('next'), { iconOnly: true, sm: true })
      + `<span class="vz-slide-num"></span><div class="vz-track"><i></i></div><span class="sp"></span>`
      + `<button class="vz-btn sm" type="button" data-action="palette" aria-label="Quick jump" title="Quick jump (⌘K)">⌘K</button>`
      + VZ.button('grid', 'grid', VZ.t('slidesGrid'), { iconOnly: true, sm: true })
      + `<button class="vz-btn icon sm" type="button" data-action="theme" aria-label="${VZ.esc(VZ.t('themeButton'))}" title="${VZ.esc(VZ.t('themeButton'))}">${VZ.icon('sun')}</button>`
      + `<button class="vz-btn icon sm" type="button" data-action="print" aria-label="${VZ.esc(VZ.t('printButton'))}" title="${VZ.esc(VZ.t('printButton'))}">${VZ.icon('printer')}</button>`;
    document.body.append(bar);

    const go = idx => {
      i = Math.max(0, Math.min(slides.length - 1, idx));
      slides.forEach((s, k) => s.classList.toggle('active', k === i));
      bar.querySelector('.vz-slide-num').textContent = VZ.t('slideOf', { i: i + 1, n: slides.length });
      bar.querySelector('.vz-track i').style.width = `${((i + 1) / slides.length) * 100}%`;
      try { history.replaceState(null, '', `#s${i + 1}`); } catch {}
      document.dispatchEvent(new Event('vz:rendered'));
    };
    deck._vzGo = go;
    const toggleGrid = () => document.body.classList.toggle('vz-slide-grid');
    slides.forEach((s, idx) => s.addEventListener('click', () => {
      if (document.body.classList.contains('vz-slide-grid')) { document.body.classList.remove('vz-slide-grid'); go(idx); }
    }));
    bar.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'prev') go(i - 1);
      if (a === 'next') go(i + 1);
      if (a === 'grid') toggleGrid();
    });
    addEventListener('keydown', e => {
      if (document.querySelector('dialog[open]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target?.closest?.('input, textarea, select, button, a, summary, [contenteditable]')) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(i - 1); }
      if (e.key === 'Home') { e.preventDefault(); go(0); }
      if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
      if (e.key === 'g' || e.key === 'G') toggleGrid();
    });
    go(i);
  }

  // ---------- Tables, Wide Tables, Filters, Persistence, Reveal, CountUp ----------
  const NUMBER = /^[-+]?[\d\s.,]*\d[\d\s.,]*%?$/;
  function alignNumbers(table) {
    const head = table.tHead?.rows[0];
    const body = [...table.tBodies].flatMap(b => [...b.rows]).filter(r => head && r.cells.length === head.cells.length);
    if (!head || !body.length) return;
    [...head.cells].forEach((th, i) => {
      const vals = body.map(r => r.cells[i].textContent.trim()).filter(Boolean);
      if (!vals.length || !vals.every(v => NUMBER.test(v))) return;
      th.classList.add('num');
      body.forEach(r => r.cells[i].classList.add('num'));
    });
  }

  function wrapTables(rootEl = document) {
    if (hasFlag('data-no-autotable') || shellName === 'none') return;
    $$('main table, .vz-deck table', rootEl).forEach(table => {
      if (table.classList.length || table.closest('.tbl, .wide, .mock-web, vz-mock, pre, [data-no-wrap], vz-diff, vz-code, vz-json, vz-table')) return;
      const box = document.createElement('div');
      box.className = (table.rows[0]?.cells.length || 0) > 5 ? 'wide' : 'tbl';
      table.before(box); box.append(table);
      if (table.tHead) table.setAttribute('data-sortable', '');
      alignNumbers(table);
    });
  }

  function sortableTables(rootEl = document) {
    $$('table[data-sortable]', rootEl).forEach(table => {
      if (table.dataset.sortReady) return;
      table.dataset.sortReady = '1';
      $$('th', table).forEach((th, col) => {
        th.tabIndex = 0;
        const sort = () => {
          const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
          $$('th', table).forEach(x => x.removeAttribute('aria-sort'));
          th.setAttribute('aria-sort', dir);
          const body = table.tBodies[0];
          const list = [...body.rows];
          const val = r => {
            const c = r.cells[col]; const raw = c?.dataset.sort ?? c?.textContent.trim() ?? '';
            const n = parseFloat(raw.replace(/[%,\s]/g, ''));
            return isNaN(n) ? raw.toLowerCase() : n;
          };
          list.sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'ascending' ? 1 : -1); });
          list.forEach(r => body.append(r));
        };
        th.addEventListener('click', sort);
        th.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sort(); }
        });
      });
    });
  }

  function wideTables(VZ, rootEl = document) {
    $$('.wide', rootEl).forEach(box => {
      if (box.dataset.wideReady) return;
      box.dataset.wideReady = '1';
      const table = $('table', box);
      const head = table?.tHead?.rows[table.tHead.rows.length - 1];
      if (!head) return;
      const ths = [...head.cells];
      const allRows = [...table.tBodies].flatMap(b => [...b.rows]);
      const full = r => r.cells.length === ths.length;
      const cols = ths.map((th, i) => ({ w: th.dataset.w || '14rem', group: th.dataset.group, label: th.dataset.groupLabel, cells: [th, ...allRows.filter(full).map(r => r.cells[i])] }));
      const scroll = document.createElement('div'); scroll.className = 'wide-scroll';
      table.before(scroll); scroll.append(table);
      const cg = document.createElement('colgroup'); table.prepend(cg);
      const hiddenGroups = new Set();
      const freeze = () => {
        const n = +box.dataset.freeze || 0;
        cols.forEach(c => c.cells.forEach(cell => { cell.classList.remove('frozen', 'frozen-edge'); cell.style.position = cell.style.left = ''; }));
        let left = 0;
        cols.slice(0, n).forEach((c, i) => {
          c.cells.forEach(cell => { cell.classList.add('frozen'); if (i === n - 1) cell.classList.add('frozen-edge'); cell.style.position = 'sticky'; cell.style.left = left + 'px'; });
          left += c.cells[0].getBoundingClientRect().width;
        });
      };
      const layout = () => {
        const vis = cols.filter(c => !hiddenGroups.has(c.group));
        cg.replaceChildren(...vis.map(c => Object.assign(document.createElement('col'), { style: `width:${c.w}` })));
        cols.forEach(c => c.cells.forEach(cell => { cell.hidden = hiddenGroups.has(c.group); }));
        table.style.width = `calc(${vis.map(c => c.w).join(' + ')})`;
        allRows.filter(r => !full(r)).forEach(r => { if (r.cells[0]) r.cells[0].colSpan = vis.length; });
        requestAnimationFrame(freeze);
      };
      const bar = document.createElement('div'); bar.className = 'wide-bar';
      const search = Object.assign(document.createElement('input'), { type: 'search', placeholder: VZ.t('filterRows') });
      const count = document.createElement('span');
      const dataRows = allRows.filter(full);
      const updateCount = () => { count.textContent = VZ.t('rows', { shown: dataRows.filter(r => !r.hidden).length, total: dataRows.length }); };
      search.addEventListener('input', () => {
        const q = VZ.norm(search.value.trim());
        dataRows.forEach(r => { r.hidden = !!q && !VZ.norm(r.textContent + ' ' + $$('textarea', r).map(t => t.value).join(' ')).includes(q); });
        allRows.forEach((r, i) => {
          if (full(r)) return;
          let j = i + 1, any = false;
          while (j < allRows.length && full(allRows[j])) { if (!allRows[j].hidden) any = true; j++; }
          r.hidden = !!q && !any;
        });
        updateCount();
      });
      bar.append(search, count);
      [...new Set(cols.map(c => c.group).filter(Boolean))].forEach(g => {
        const label = cols.find(c => c.group === g && c.label)?.label || g;
        const b = Object.assign(document.createElement('button'), { className: 'vz-btn sm', type: 'button', innerHTML: `${VZ.icon('eyeOff')}<span>${VZ.esc(VZ.t('hideGroup', { label }))}</span>` });
        b.addEventListener('click', () => { hiddenGroups.has(g) ? hiddenGroups.delete(g) : hiddenGroups.add(g); b.setAttribute('aria-pressed', String(hiddenGroups.has(g))); layout(); });
        bar.append(b);
      });
      const sp = document.createElement('span'); sp.className = 'sp';
      const mk = (ico, label, fn, iconOnly) => { const w = document.createElement('div'); w.innerHTML = VZ.button('', ico, label, { iconOnly, sm: true }); const b = w.firstChild; b.removeAttribute('data-a'); b.addEventListener('click', fn); return b; };
      const expand = mk('expand', VZ.t('expandHeight'), () => { const on = box.classList.toggle('expanded'); expand.setAttribute('aria-pressed', String(on)); });
      bar.append(sp, mk('left', VZ.t('scrollLeft'), () => scroll.scrollBy({ left: -scroll.clientWidth * 0.6, behavior: 'smooth' }), true), mk('right', VZ.t('scrollRight'), () => scroll.scrollBy({ left: scroll.clientWidth * 0.6, behavior: 'smooth' }), true), expand);
      box.prepend(bar);
      scroll.addEventListener('scroll', () => box.classList.toggle('scrolled-x', scroll.scrollLeft > 0), { passive: true });
      new ResizeObserver(() => requestAnimationFrame(freeze)).observe(scroll);
      layout(); updateCount();
    });
  }

  function setupFilters() {
    $$('.filters[data-target]').forEach(bar => {
      const items = $$(bar.dataset.target), btns = $$('.btn[data-filter], .vz-btn[data-filter]', bar);
      const apply = f => {
        btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
        items.forEach(el => { el.classList.toggle('is-hidden', f !== 'all' && !(el.dataset.tags || '').split(/\s+/).includes(f)); });
      };
      btns.forEach(b => b.addEventListener('click', () => apply(b.dataset.filter)));
      apply('all');
    });
  }

  // Only persist explicit decision/checklist/note/data-persist inputs — NEVER hijack arbitrary blog forms!
  function setupPersistence() {
    if (hasFlag('data-no-persist')) return;
    const fields = $$('.decision input[name], .decision textarea[name], .checklist input[name], textarea.note[name], [data-persist] input[name], [data-persist] textarea[name]');
    if (!fields.length) return;
    const state = store.load();
    fields.forEach(el => {
      const v = state[el.name]; if (v === undefined) return;
      if (el.type === 'radio') el.checked = el.value === v;
      else if (el.type === 'checkbox') el.checked = Array.isArray(v) ? v.includes(el.value) : !!v;
      else el.value = v;
    });
    const collect = () => {
      const s = {};
      fields.forEach(el => {
        if (el.type === 'radio') { if (el.checked) s[el.name] = el.value; }
        else if (el.type === 'checkbox') { if (el.checked) (s[el.name] ||= []).push(el.value); }
        else if (el.value.trim()) s[el.name] = el.value;
      });
      store.save(s);
    };
    fields.forEach(el => el.addEventListener(el.tagName === 'TEXTAREA' ? 'input' : 'change', collect));
  }

  function exportMarkdown() {
    const out = [`# Feedback: ${document.title}`, `File: ${decodeURIComponent(location.pathname)}`, ''];
    const used = new Set();
    const decisions = $$('.decision');
    if (decisions.length) out.push('## Decisions');
    decisions.forEach(d => {
      const q = textOf($('.dq', d)), picked = $('input[type=radio]:checked', d), note = $('textarea', d);
      $$('input, textarea', d).forEach(x => used.add(x));
      out.push(`- **${q}**`, `  - Choice: ${picked ? textOf(picked.closest('label')) : '(not chosen)'}`);
      if (note?.value.trim()) out.push(`  - Note: ${note.value.trim().replace(/\n/g, '\n    ')}`);
    });
    const checks = $$('.checklist input[type=checkbox]').filter(x => !used.has(x));
    if (checks.length) { out.push('', '## Checklist'); checks.forEach(c => { used.add(c); out.push(`- [${c.checked ? 'x' : ' '}] ${textOf(c.closest('li'))}`); }); }
    const notes = $$('textarea.note[name], [data-persist] textarea[name]').filter(t => !used.has(t) && t.value.trim());
    if (notes.length) { out.push('', '## Notes'); notes.forEach(t => out.push(`- **${t.dataset.label || t.name}**: ${t.value.trim().replace(/\n/g, '\n  ')}`)); }
    return out.join('\n');
  }

  function setupReveal() {
    const els = $$('[data-reveal]');
    if (!els.length) return;
    root.classList.add('vz-js');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('revealed'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => { if (/^\d+$/.test(el.dataset.reveal)) el.style.transitionDelay = el.dataset.reveal + 'ms'; io.observe(el); });
  }

  async function setupCountUp(VZ) {
    const tiles = $$('.kpis[data-count] .kpi .v, .vz-kpis[data-count] .vz-kpi .v');
    if (!tiles.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try { await VZ.lib('countup'); } catch { return; }
    const map = new Map();
    tiles.forEach(el => {
      const m = el.textContent.trim().match(/^(\D*?)(\d(?:[\d\s,.]*\d)?)(.*)$/);
      if (!m) return;
      const [, prefix, digits, suffix] = m;
      const sep = /\d[ ,]\d{3}/.test(digits) ? (digits.match(/\d([ ,])\d{3}/) || [])[1] || '' : '';
      const clean = sep ? digits.split(sep).join('') : digits;
      const value = parseFloat(clean.replace(',', '.'));
      if (!Number.isFinite(value)) return;
      map.set(el, () => new window.countUp.CountUp(el, value, { prefix, suffix, separator: sep, decimalPlaces: (clean.split(/[.,]/)[1] || '').length }).start());
    });
    const waits = new Map();
    const io = new IntersectionObserver(es => es.forEach(e => {
      clearTimeout(waits.get(e.target));
      if (!e.isIntersecting) return;
      waits.set(e.target, setTimeout(() => { io.unobserve(e.target); map.get(e.target)?.(); }, 220));
    }), { threshold: 0.6 });
    map.forEach((_, el) => io.observe(el));
  }

  function setDensity(VZ, mode) {
    if (mode === 'default') delete root.dataset.density;
    else root.dataset.density = mode;
    try { localStorage.setItem('vz:density', mode); } catch {}
    VZ.toast(`Density: ${mode}`);
  }

  async function runPrint(VZ) {
    await VZ.loadAll();
    await new Promise(r => setTimeout(r, 800));
    window.print();
  }

  async function runCopyMd(VZ, btn = null) {
    try {
      await VZ.use('vz-copy-md');
      const target = btn?.dataset?.target
        ? $(btn.dataset.target)
        : ($('main') || $('.page') || document.body);
      const md = VZ.toMarkdown(target);
      if (!md.trim()) { VZ.toast(VZ.t('copyFailed')); return false; }
      const ok = await VZ.copy(md);
      VZ.toast(ok ? VZ.t('copied', { what: 'Markdown' }) : VZ.t('copyFailed'));
      if (ok && btn) {
        if (!btn._vzOrigHtml) btn._vzOrigHtml = btn.innerHTML;
        btn.innerHTML = btn.classList.contains('icon') ? VZ.icon('check') : 'Copied';
        clearTimeout(btn._vzCopyTimer);
        btn._vzCopyTimer = setTimeout(() => { btn.innerHTML = btn._vzOrigHtml; }, 1600);
      }
      return ok;
    } catch (e) {
      console.error('[vz] copy-md', e);
      VZ.toast(VZ.t('copyFailed'));
      return false;
    }
  }

  // ---------- Lightweight Quick-Jump Command Palette (Cmd/Ctrl+K) ----------
  function setupPalette(VZ) {
    if (chromeMode === 'none' || shellName === 'none') return () => {};
    let dlg = null;

    const collectItems = () => {
      const items = [];
      const deck = $('.vz-deck');
      const scope = deck || $('main') || document.body;
      const sel = deck ? '.vz-slide h1, .vz-slide h2' : 'h2, h3';
      $$(sel, scope).filter(h => !h.closest(TOC_EXCLUDE)).forEach(h => {
        const id = ensureId(VZ, h);
        const { numText, label } = headingParts(h);
        const text = numText ? `${numText} ${label}` : label;
        const slide = h.closest('.vz-slide');
        items.push({
          group: deck ? 'Slides' : 'Sections',
          tag: slide ? `S${slide.dataset.slide}` : h.tagName,
          label: text,
          search: `${text} section heading jump`,
          run: () => {
            if (slide && deck?._vzGo) {
              document.body.classList.remove('vz-slide-grid');
              deck._vzGo((parseInt(slide.dataset.slide, 10) || 1) - 1);
            } else {
              const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
              h.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
              try { history.replaceState(null, '', '#' + id); } catch {}
            }
          },
        });
      });

      const curTheme = VZ.theme();
      THEMES.forEach(th => {
        items.push({
          group: 'Themes',
          swatch: th,
          label: `Theme: ${th.label}`,
          meta: curTheme === th.id ? 'active' : '',
          search: `theme ${th.id} ${th.label} color mode`,
          run: () => VZ.setTheme(th.id),
        });
      });

      const curDensity = root.dataset.density || 'default';
      DENSITIES.forEach(d => {
        items.push({
          group: 'Density',
          tag: d.id === 'compact' ? 'S' : d.id === 'airy' ? 'L' : 'M',
          label: `Density: ${d.label}`,
          meta: curDensity === d.id ? 'active' : '',
          search: `density spacing layout ${d.id} ${d.label}`,
          run: () => setDensity(VZ, d.id),
        });
      });

      const page = $('.page');
      if (page) {
        items.push({
          group: 'Actions',
          tag: 'TOC',
          label: page.classList.contains('toc-collapsed') ? 'Show contents sidebar' : 'Collapse contents sidebar',
          search: 'toggle sidebar contents toc collapse expand',
          run: () => {
            const collapsed = page.classList.toggle('toc-collapsed');
            try { localStorage.setItem('vz:toc', collapsed ? 'collapsed' : 'open'); } catch {}
          },
        });
      }
      items.push({
        group: 'Actions',
        tag: 'MD',
        label: 'Copy page as Markdown',
        search: 'copy markdown md llm export raw',
        run: () => runCopyMd(VZ),
      });
      items.push({
        group: 'Actions',
        tag: 'PDF',
        label: 'Print / Save PDF',
        search: 'print pdf export page',
        run: () => runPrint(VZ),
      });
      return items;
    };

    const open = () => {
      if (dlg?.open) { dlg.close(); return; }
      const all = collectItems();
      dlg = document.createElement('dialog');
      dlg.className = 'vz-cmd';
      dlg.setAttribute('aria-label', 'Quick jump');
      dlg.innerHTML = `<div class="vz-cmd-head">${VZ.icon('search')}`
        + '<input type="text" class="vz-cmd-input" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="vz-cmd-list" aria-label="Jump to section, theme, density, or command" placeholder="Jump to section, theme, density, or print..." autocomplete="off" spellcheck="false">'
        + '<button type="button" class="vz-cmd-esc" aria-label="Close">ESC</button></div>'
        + '<div class="vz-cmd-list" id="vz-cmd-list" role="listbox" aria-label="Quick jump results"></div>'
        + '<div class="vz-cmd-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> select</span><span><kbd>esc</kbd> close</span></div>';
      const input = dlg.querySelector('.vz-cmd-input');
      const list = dlg.querySelector('.vz-cmd-list');
      let shown = [], active = 0;

      const setActive = idx => {
        if (!shown.length) { input.removeAttribute('aria-activedescendant'); return; }
        active = ((idx % shown.length) + shown.length) % shown.length;
        const btns = $$('.vz-cmd-item', list);
        btns.forEach((b, k) => {
          const on = k === active;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', String(on));
          if (on) {
            input.setAttribute('aria-activedescendant', b.id);
            b.scrollIntoView({ block: 'nearest' });
          }
        });
      };

      const render = () => {
        const q = VZ.norm(input.value.trim());
        shown = q ? all.filter(it => VZ.norm(`${it.label} ${it.group} ${it.search}`).includes(q)) : all;
        active = 0;
        if (!shown.length) {
          input.removeAttribute('aria-activedescendant');
          list.innerHTML = '<div class="vz-cmd-empty">No matching sections or commands</div>';
          return;
        }
        let html = '', curGroup = '';
        shown.forEach((it, idx) => {
          if (it.group !== curGroup) {
            curGroup = it.group;
            html += `<div class="vz-cmd-group" role="presentation">${VZ.esc(curGroup)}</div>`;
          }
          const badge = it.swatch
            ? `<span class="vz-cmd-swatch" style="background:${it.swatch.bg};--sw-a:${it.swatch.accent}" aria-hidden="true"></span>`
            : `<span class="vz-cmd-tag" aria-hidden="true">${VZ.esc(it.tag || '#')}</span>`;
          html += `<button type="button" id="vz-cmd-opt-${idx}" class="vz-cmd-item${idx === 0 ? ' on' : ''}" role="option" aria-selected="${idx === 0}" data-idx="${idx}">`
            + `${badge}<span class="vz-cmd-lbl">${VZ.esc(it.label)}</span>`
            + (it.meta ? `<span class="vz-cmd-meta">${VZ.esc(it.meta)}</span>` : '')
            + '</button>';
        });
        list.innerHTML = html;
        input.setAttribute('aria-activedescendant', 'vz-cmd-opt-0');
      };

      const runActive = () => {
        const item = shown[active];
        if (!item) return;
        dlg.close();
        item.run();
      };

      input.addEventListener('input', render);
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); runActive(); }
      });
      list.addEventListener('mouseover', e => {
        const b = e.target.closest('.vz-cmd-item');
        if (b) setActive(+b.dataset.idx);
      });
      list.addEventListener('click', e => {
        const b = e.target.closest('.vz-cmd-item');
        if (!b) return;
        active = +b.dataset.idx;
        runActive();
      });
      dlg.querySelector('.vz-cmd-esc').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { dlg?.remove(); dlg = null; });

      document.body.append(dlg);
      render();
      dlg.showModal();
      input.focus();
    };

    addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    });
    VZ.openPalette = open;
    return open;
  }

  function setupActions(VZ, openPalette) {
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action;
      if (a === 'theme') VZ.cycleTheme();
      if (a === 'print') await runPrint(VZ);
      if (a === 'copy-md') { e.preventDefault(); await runCopyMd(VZ, b); }
      if (a === 'palette') openPalette?.();
      if (a === 'toc-collapse') {
        const page = b.closest('.page') || $('.page');
        if (!page) return;
        if (innerWidth < 1024) {
          page.classList.remove('toc-open');
          $('.toc-toggle')?.setAttribute('aria-expanded', 'false');
        } else {
          page.classList.add('toc-collapsed');
          try { localStorage.setItem('vz:toc', 'collapsed'); } catch {}
        }
      }
      if (a === 'toc-expand') {
        const page = b.closest('.page') || $('.page');
        page?.classList.remove('toc-collapsed');
        try { localStorage.setItem('vz:toc', 'open'); } catch {}
      }
      if (a === 'export') VZ.toast(VZ.t(await VZ.copy(exportMarkdown()) ? 'feedbackCopied' : 'copyFailed'));
      if (a === 'reset') {
        store.save({});
        $$('.decision input, .checklist input, [data-persist] input').forEach(x => { x.checked = false; });
        $$('.decision textarea, textarea.note, [data-persist] textarea').forEach(x => { x.value = ''; });
        VZ.toast(VZ.t('cleared'));
      }
    });
  }

  async function initPage() {
    const VZ = await ensureCore();
    VZ.exportMarkdown = exportMarkdown;
    VZ.enhance = rootEl => { wrapTables(rootEl); sortableTables(rootEl); wideTables(VZ, rootEl); };

    await renderMarkdown(VZ);
    if (shellName === 'doc') buildDocShell(VZ);
    else if (shellName === 'blog') buildArticleShell(VZ, 'vz-blog');
    else if (shellName === 'magazine') buildArticleShell(VZ, 'vz-magazine');
    else if (shellName === 'bento') buildArticleShell(VZ, 'vz-bento-page');
    else if (shellName === 'slides') buildSlidesShell(VZ);

    VZ.enhance(document);
    setupFilters();
    setupPersistence();
    const openPalette = setupPalette(VZ);
    setupActions(VZ, openPalette);
    setupReveal();
    $$('input[type=range]').forEach(VZ.rangeFill);
    document.addEventListener('input', e => { if (e.target.matches?.('input[type=range]')) VZ.rangeFill(e.target); });

    await VZ.scan(document);
    setupCountUp(VZ);
    VZ.ready = true;
    document.dispatchEvent(new Event('vz:ready'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPage);
  else initPage();
})();
