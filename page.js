/* docs-kit v1.0 — Full Instant Page Runtime (page.js).
   Turns Markdown or plain HTML into a finished page with an opt-in Shell:
     <script src="https://cdn.jsdelivr.net/npm/@tannc26/docs-kit@1.0.0/page.js" data-shell="blog"></script>
   Shells: doc (default) | blog | magazine | slides | bento | none.
   Opt-outs on <html> or <script>: data-chrome="full|minimal|none", data-no-autolayout, data-no-autotable, data-no-persist. */
(() => {
  if (window.__DK_PAGE_LOADED) return;
  window.__DK_PAGE_LOADED = true;
  window.__DK_PAGE_BOOT = true;

  const SCRIPT = document.currentScript;
  const BASE = (SCRIPT?.src || '').replace(/\/(page|doc)\.js(\?.*)?$/, '');
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const shellName = (
    SCRIPT?.dataset.shell
    || root.dataset.shell
    || (window.DK_CONFIG || window.DOCS_CONFIG || {}).shell
    || window.__DK_DEFAULT_SHELL
    || 'doc'
  ).toLowerCase();

  const chromeMode = (
    SCRIPT?.dataset.chrome
    || root.dataset.chrome
    || (window.DK_CONFIG || window.DOCS_CONFIG || {}).chrome
    || 'full'
  ).toLowerCase();

  const hasFlag = name => SCRIPT?.hasAttribute(name) || root.hasAttribute(name);
  const density = SCRIPT?.dataset.density || root.dataset.density || (window.DK_CONFIG || window.DOCS_CONFIG || {}).density;
  if (density && !root.dataset.density) root.dataset.density = density;

  // Restore saved theme before paint (unless page explicitly set data-theme)
  if (!root.dataset.theme) {
    try {
      const saved = localStorage.getItem('dk:theme') || localStorage.getItem('docs:theme');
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
    const hide = Object.assign(document.createElement('style'), { textContent: 'html.docs-css-wait{visibility:hidden}' });
    root.classList.add('docs-css-wait');
    (document.head || root).append(hide);
    attachCss(`${BASE}/tokens/core.css`, 'data-dk-core-css');
    attachCss(`${BASE}/shells/base.css`, 'data-dk-base-css');
    const shellCss = {
      doc: 'shells/doc.css',
      blog: 'shells/blog.css',
      magazine: 'shells/magazine.css',
      slides: 'shells/slides.css',
      bento: 'shells/bento.css',
    }[shellName];
    if (shellCss) attachCss(`${BASE}/${shellCss}`, 'data-dk-shell-css');
    // Editorial classes work inside doc & blog shells too if used
    if (shellName === 'doc') attachCss(`${BASE}/shells/magazine.css`, 'data-dk-ed-css');
    // Legacy .mock-web support
    attachCss(`${BASE}/tools/web/mock.css`, 'data-dk-mock-css');
    const show = () => root.classList.remove('docs-css-wait');
    Promise.all(cssWait).then(show);
    setTimeout(show, 3500);
  }

  // Ensure core.js is loaded first
  function ensureCore() {
    if (window.DK?._core) return Promise.resolve(window.DK);
    return new Promise((ok, err) => {
      const s = Object.assign(document.createElement('script'), { src: `${BASE}/core.js` });
      s.onload = () => ok(window.DK);
      s.onerror = () => err(new Error('cannot load core.js'));
      (document.head || root).append(s);
    });
  }

  const STORE_KEY = 'docs:' + location.pathname;
  const store = {
    load() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; } },
    save(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch {} },
  };
  const textOf = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';

  // ---------- Markdown Renderer with Extensible Fences ----------
  const FENCE_ATTR = /^([a-z][a-z0-9-]*)=("[^"]*"|\S+)$/;
  const scriptText = txt => txt.replace(/<\/script/gi, '<\\/script');

  function renderFence(DK, { text, lang }) {
    const tokens = (lang || '').trim().match(/[^\s"=]+="[^"]*"|\S+/g) || [];
    const [kindRaw = '', ...args] = tokens;
    const kind = kindRaw.toLowerCase();
    const attrs = args.filter(a => FENCE_ATTR.test(a)).map(a => {
      const [, k, v] = a.match(FENCE_ATTR);
      return ` ${k}="${DK.esc(v.replace(/^"|"$/g, ''))}"`;
    }).join('');
    const flags = args.filter(a => !a.includes('='));
    const bare = flags[0] || '';

    // 1. User-registered custom fence wins
    if (DK.fences.has(kind)) {
      const out = DK.fences.get(kind)({ text, lang, kind, flags, attrs, args });
      if (out !== false && out != null) return out;
    }

    // 2. Built-in v1.0 fences
    if (kind === 'mermaid') {
      const extra = [];
      if (flags.includes('sketch') || flags.includes('handdrawn')) extra.push('data-look="handDrawn"');
      if (flags.includes('elk')) extra.push('data-layout="elk"');
      if (flags.includes('flow')) extra.push('data-flow');
      return `<pre class="mermaid"${extra.length ? ' ' + extra.join(' ') : ''}${attrs}>${DK.esc(text)}</pre>`;
    }
    if (kind === 'scene') {
      const style = flags.find(f => ['sketch', 'clean', 'minimal'].includes(f));
      const layout = flags.find(f => ['strip', 'stage'].includes(f));
      const exp = flags.includes('exportable') ? ' exportable' : '';
      return `<dk-scene${style ? ` style="${style}"` : ''}${layout ? ` layout="${layout}"` : ''}${exp}${attrs}><script type="text/plain">${scriptText(text)}</script></dk-scene>`;
    }
    if (kind === 'diagram') {
      const type = flags.find(f => !['sketch', 'clean', 'exportable'].includes(f)) || 'cycle';
      const style = flags.find(f => ['sketch', 'clean'].includes(f));
      const exp = flags.includes('exportable') ? ' exportable' : '';
      return `<dk-diagram type="${DK.esc(type)}"${style ? ` style="${style}"` : ''}${exp}${attrs}><script type="text/plain">${scriptText(text)}</script></dk-diagram>`;
    }
    if (kind === 'flow') {
      const mode = flags.find(f => ['static', 'interactive'].includes(f));
      const route = flags.find(f => ['ortho', 'curve'].includes(f));
      const style = flags.find(f => ['sketch', 'clean'].includes(f));
      return `<dk-flow${mode === 'interactive' ? ' interactive' : ''}${route ? ` route="${route}"` : ''}${style ? ` style="${style}"` : ''}${attrs}><script type="text/plain">${scriptText(text)}</script></dk-flow>`;
    }
    if (kind === 'excalidraw') {
      return `<dk-excalidraw${attrs}><script type="application/json">${scriptText(text)}</script></dk-excalidraw>`;
    }
    if (kind === 'preview' || kind === 'demo' || kind === 'sandbox') {
      const ed = flags.includes('editable') ? ' editable' : '';
      return `<dk-preview${ed}${attrs}><template>${text}</template></dk-preview>`;
    }
    if (kind === 'math') return `<dk-math display>${DK.esc(text)}</dk-math>`;
    if (kind === 'chart') {
      return bare ? `<dk-chart type="${DK.esc(bare)}"${flags.includes('stack') ? ' stack' : ''}${attrs}><script type="text/csv">${scriptText(text)}</script></dk-chart>`
        : `<dk-chart${attrs}><script type="application/json">${scriptText(text)}</script></dk-chart>`;
    }
    if (kind === 'vega-lite' || kind === 'vega') return `<dk-vega${attrs}><script type="application/json">${scriptText(text)}</script></dk-vega>`;
    if (kind === 'cast' || kind === 'terminal') return `<dk-cast${attrs}><script type="text/plain">${scriptText(text)}</script></dk-cast>`;
    if (kind === 'cron') return text.split('\n').filter(l => l.trim()).map(l => `<p><dk-cron>${DK.esc(l.trim())}</dk-cron></p>`).join('');
    if (kind === 'table' || kind === 'csv' || kind === 'tsv') {
      return `<dk-table${attrs}><script type="${kind === 'tsv' ? 'text/tab-separated-values' : 'text/csv'}">${scriptText(text)}</script></dk-table>`;
    }
    if (kind) return `<dk-code lang="${DK.esc(kind)}"${attrs}><script type="text/plain">${scriptText(text)}</script></dk-code>`;
    return false;
  }

  const ALERTS = { NOTE: 'data', TIP: 'idea', IMPORTANT: 'why', WARNING: 'warn', CAUTION: 'risk' };
  function convertAlerts(DK, box) {
    $$('blockquote', box).forEach(q => {
      const p = q.firstElementChild;
      const m = p?.tagName === 'P' && p.innerHTML.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(<br>)?/i);
      if (!m) return;
      const kind = m[1].toUpperCase();
      p.innerHTML = p.innerHTML.slice(m[0].length);
      const c = document.createElement('div');
      c.className = `callout ${ALERTS[kind]}`;
      c.innerHTML = `<div class="ct">${DK.esc(DK.t('alert.' + kind.toLowerCase()))}</div>`;
      c.append(...q.childNodes);
      q.replaceWith(c);
    });
  }

  const sourceOf = el => [...el.childNodes].map(n => n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? n.outerHTML : '').join('');

  async function renderMarkdown(DK) {
    const blocks = $$('dk-md, doc-md, script[type="text/markdown"]').filter(el =>
      el.tagName === 'DK-MD' || el.tagName === 'DOC-MD' || !el.parentElement?.matches('dk-md, doc-md'));
    if (!blocks.length) return;
    const all = blocks.map(el => el.textContent).join('\n');
    const useFootnotes = /\[\^[^\]]+\]/.test(all), useMath = /\$[^\s$]/.test(all);
    try {
      await Promise.all([DK.lib('marked'), useFootnotes && DK.lib('footnote'), useMath && DK.lib('mdmath')]);
    } catch (e) {
      blocks.forEach(b => b.replaceWith(Object.assign(document.createElement('div'), { className: 'dk-error doc-error', textContent: `markdown: ${e.message}` })));
      return;
    }
    const md = new marked.Marked({ gfm: true, renderer: { code: tok => renderFence(DK, tok) } });
    if (useFootnotes) md.use(markedFootnote());
    if (useMath) md.use(markedKatex({ throwOnError: false, nonStandard: false }));
    const bodyStart = document.body.firstChild;
    for (const el of blocks) {
      const inner = (el.tagName === 'DK-MD' || el.tagName === 'DOC-MD') ? el.querySelector(':scope > script[type="text/markdown"]') : el;
      const box = document.createElement('div');
      box.className = 'doc-md';
      box.innerHTML = md.parse(DK.dedent(inner ? inner.textContent : sourceOf(el)));
      convertAlerts(DK, box);
      if (el.closest('head')) { document.body.insertBefore(box, bodyStart); el.remove(); }
      else el.replaceWith(box);
    }
  }

  // ---------- Shell Layouts ----------
  function ensureId(DK, h) {
    if (h.id) return h.id;
    const base = DK.slug(h.textContent);
    let id = base;
    for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
    h.id = id;
    return id;
  }

  function wrapHeader(main) {
    const first = main.firstElementChild;
    const h1 = first?.classList.contains('doc-md') ? first.firstElementChild : first;
    if (h1?.tagName === 'H1' && !$('.doc-head', main)) {
      const head = document.createElement('header');
      head.className = 'doc-head';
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

  function addFloatTools(DK, { progress = true } = {}) {
    if (chromeMode === 'none') return;
    if (progress) {
      const bar = Object.assign(document.createElement('div'), { className: 'dk-progress', innerHTML: '<i></i>' });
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
    pill.className = 'dk-float-tools';
    pill.innerHTML = `<button class="dk-btn icon sm" type="button" data-action="theme" aria-label="${DK.esc(DK.t('themeButton'))}" title="${DK.esc(DK.t('themeButton'))}">${DK.icon('sun')}</button>`
      + `<button class="dk-btn icon sm" type="button" data-action="print" aria-label="${DK.esc(DK.t('printButton'))}" title="${DK.esc(DK.t('printButton'))}">${DK.icon('printer')}</button>`;
    document.body.append(pill);
  }

  function buildDocShell(DK) {
    if (hasFlag('data-no-autolayout') || chromeMode === 'none') return;
    if (!$('.page')) {
      let main = $('main');
      const page = document.createElement('div');
      page.className = 'page';
      if (main) main.replaceWith(page);
      else { main = document.createElement('main'); moveBodyInto(main); document.body.prepend(page); }
      const aside = document.createElement('aside');
      aside.className = 'toc';
      aside.innerHTML = `<p class="toc-title">${DK.esc(DK.t('toc'))}</p><nav></nav><div class="tools">`
        + `<button class="btn" type="button" data-action="theme">${DK.esc(DK.t('themeButton'))}</button>`
        + `<button class="btn" type="button" data-action="print">${DK.esc(DK.t('printButton'))}</button></div>`;
      page.append(aside, main);
      wrapHeader(main);
    }
    buildToc(DK);
  }

  function buildToc(DK) {
    const main = $('main'), toc = $('.toc nav');
    if (!main || !toc || chromeMode === 'none') return;
    const hs = $$('h2, h3', main).filter(h => !h.closest('.uc, .card, details, dk-tabs, doc-tabs, dk-steps, doc-steps, dk-drawer, doc-drawer'));
    hs.forEach(h => {
      const id = ensureId(DK, h);
      const a = document.createElement('a');
      const num = h.querySelector('.num');
      const label = [...h.childNodes].filter(n => n !== num).map(n => n.textContent).join('').trim();
      a.href = '#' + id; a.textContent = num ? `${num.textContent.trim()}  ${label}` : label;
      a.className = h.tagName === 'H3' ? 'l3' : 'l2';
      toc.append(a);
      const link = document.createElement('a');
      link.href = '#' + id; link.className = 'anchor'; link.textContent = '#'; link.setAttribute('aria-hidden', 'true');
      h.append(link);
    });
    const links = $$('a', toc);
    const byId = new Map(links.map(a => [a.hash.slice(1), a]));
    const panel = toc.closest('.toc');
    const page = panel.closest('.page') || document.body;
    const btn = document.createElement('button');
    btn.className = 'toc-toggle'; btn.type = 'button'; btn.innerHTML = `${DK.icon('menu')}<span>${DK.esc(DK.t('toc'))}</span>`;
    btn.setAttribute('aria-expanded', 'false');
    document.body.append(btn);
    const centerIn = a => { if (panel.scrollHeight > panel.clientHeight) panel.scrollTop = a.offsetTop - panel.clientHeight / 2; };
    btn.addEventListener('click', () => {
      const open = page.classList.toggle('toc-open');
      btn.setAttribute('aria-expanded', String(open));
      const active = panel.querySelector('nav a.active');
      if (open && active) centerIn(active);
    });
    let lastY = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY, d = y - lastY;
      if (Math.abs(d) < 8) return;
      const edge = y < 80 || innerHeight + y > document.documentElement.scrollHeight - 80;
      btn.classList.toggle('tuck', d > 0 && !edge && btn.getAttribute('aria-expanded') !== 'true');
      lastY = y;
    }, { passive: true });
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('active'));
      const a = byId.get(e.target.id);
      if (!a) return;
      a.classList.add('active'); centerIn(a);
    }), { rootMargin: '0px 0px -75% 0px' });
    hs.forEach(h => io.observe(h));
  }

  function buildArticleShell(DK, cls) {
    if (!hasFlag('data-no-autolayout')) {
      let main = $('main');
      if (!main) { main = document.createElement('main'); moveBodyInto(main); document.body.prepend(main); }
      main.classList.add(cls);
      wrapHeader(main);
    }
    addFloatTools(DK, { progress: cls !== 'dk-bento-page' });
  }

  function buildSlidesShell(DK) {
    const md = $('.doc-md');
    const source = md || $('main') || document.body;
    const kids = [...source.childNodes].filter(n => !(n.nodeType === 1 && n.matches('script, style, template, link')));
    const slides = [];
    let cur = null;
    const pushSlide = () => { cur = document.createElement('section'); cur.className = 'dk-slide'; slides.push(cur); };
    for (const node of kids) {
      if (node.nodeType === 3 && !node.textContent.trim()) continue;
      if (node.nodeType === 1 && node.tagName === 'HR') { cur = null; continue; }
      if (node.nodeType === 1 && (node.tagName === 'H2' || (node.tagName === 'H1' && cur))) pushSlide();
      if (!cur) pushSlide();
      cur.append(node);
    }
    if (!slides.length) return;
    const deck = document.createElement('div');
    deck.className = 'dk-deck';
    slides.forEach((s, idx) => { s.dataset.slide = idx + 1; deck.append(s); });
    if (md) md.replaceWith(deck); else document.body.prepend(deck);
    document.body.classList.add('dk-slides-mode');

    let i = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.replace('#s', ''), 10) || 1) - 1));
    const bar = document.createElement('div');
    bar.className = 'dk-slide-bar';
    bar.innerHTML = DK.button('prev', 'prev', DK.t('prev'), { iconOnly: true, sm: true })
      + DK.button('next', 'next', DK.t('next'), { iconOnly: true, sm: true })
      + `<span class="dk-slide-num"></span><div class="dk-track"><i></i></div><span class="sp"></span>`
      + DK.button('grid', 'grid', DK.t('slidesGrid'), { iconOnly: true, sm: true })
      + `<button class="dk-btn icon sm" type="button" data-action="theme" title="${DK.esc(DK.t('themeButton'))}">${DK.icon('sun')}</button>`
      + `<button class="dk-btn icon sm" type="button" data-action="print" title="${DK.esc(DK.t('printButton'))}">${DK.icon('printer')}</button>`;
    document.body.append(bar);

    const go = idx => {
      i = Math.max(0, Math.min(slides.length - 1, idx));
      slides.forEach((s, k) => s.classList.toggle('active', k === i));
      bar.querySelector('.dk-slide-num').textContent = DK.t('slideOf', { i: i + 1, n: slides.length });
      bar.querySelector('.dk-track i').style.width = `${((i + 1) / slides.length) * 100}%`;
      try { history.replaceState(null, '', `#s${i + 1}`); } catch {}
      document.dispatchEvent(new Event('dk:rendered'));
    };
    const toggleGrid = () => document.body.classList.toggle('dk-slides-grid');
    slides.forEach((s, idx) => s.addEventListener('click', () => {
      if (document.body.classList.contains('dk-slides-grid')) { document.body.classList.remove('dk-slides-grid'); go(idx); }
    }));
    bar.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'prev') go(i - 1);
      if (a === 'next') go(i + 1);
      if (a === 'grid') toggleGrid();
    });
    addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(i - 1); }
      if (e.key === 'Home') go(0);
      if (e.key === 'End') go(slides.length - 1);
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
    $$('main table, .dk-deck table', rootEl).forEach(table => {
      if (table.classList.length || table.closest('.tbl, .wide, .mock-web, dk-mock, doc-mock, pre, [data-no-wrap], dk-diff, doc-diff, dk-code, doc-code, dk-json, doc-json, dk-table, doc-table')) return;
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
      $$('th', table).forEach((th, col) => th.addEventListener('click', () => {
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
      }));
    });
  }

  function wideTables(DK, rootEl = document) {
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
      const search = Object.assign(document.createElement('input'), { type: 'search', placeholder: DK.t('filterRows') });
      const count = document.createElement('span');
      const dataRows = allRows.filter(full);
      const updateCount = () => { count.textContent = DK.t('rows', { shown: dataRows.filter(r => !r.hidden).length, total: dataRows.length }); };
      search.addEventListener('input', () => {
        const q = DK.norm(search.value.trim());
        dataRows.forEach(r => { r.hidden = !!q && !DK.norm(r.textContent + ' ' + $$('textarea', r).map(t => t.value).join(' ')).includes(q); });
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
        const b = Object.assign(document.createElement('button'), { className: 'dk-btn btn sm', type: 'button', innerHTML: `${DK.icon('eyeOff')}<span>${DK.esc(DK.t('hideGroup', { label }))}</span>` });
        b.addEventListener('click', () => { hiddenGroups.has(g) ? hiddenGroups.delete(g) : hiddenGroups.add(g); b.setAttribute('aria-pressed', String(hiddenGroups.has(g))); layout(); });
        bar.append(b);
      });
      const sp = document.createElement('span'); sp.className = 'sp';
      const mk = (ico, label, fn, iconOnly) => { const w = document.createElement('div'); w.innerHTML = DK.button('', ico, label, { iconOnly, sm: true }); const b = w.firstChild; b.removeAttribute('data-a'); b.addEventListener('click', fn); return b; };
      const expand = mk('expand', DK.t('expandHeight'), () => { const on = box.classList.toggle('expanded'); expand.setAttribute('aria-pressed', String(on)); });
      bar.append(sp, mk('left', DK.t('scrollLeft'), () => scroll.scrollBy({ left: -scroll.clientWidth * 0.6, behavior: 'smooth' }), true), mk('right', DK.t('scrollRight'), () => scroll.scrollBy({ left: scroll.clientWidth * 0.6, behavior: 'smooth' }), true), expand);
      box.prepend(bar);
      scroll.addEventListener('scroll', () => box.classList.toggle('scrolled-x', scroll.scrollLeft > 0), { passive: true });
      new ResizeObserver(() => requestAnimationFrame(freeze)).observe(scroll);
      layout(); updateCount();
    });
  }

  function setupFilters() {
    $$('.filters[data-target]').forEach(bar => {
      const items = $$(bar.dataset.target), btns = $$('.btn[data-filter], .dk-btn[data-filter]', bar);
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
    root.classList.add('docs-js');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('revealed'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => { if (/^\d+$/.test(el.dataset.reveal)) el.style.transitionDelay = el.dataset.reveal + 'ms'; io.observe(el); });
  }

  async function setupCountUp(DK) {
    const tiles = $$('.kpis[data-count] .kpi .v, .dk-kpis[data-count] .dk-kpi .v');
    if (!tiles.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try { await DK.lib('countup'); } catch { return; }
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

  function setupActions(DK) {
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-action]'); if (!b) return;
      const a = b.dataset.action;
      if (a === 'theme') DK.cycleTheme();
      if (a === 'print') { await DK.loadAll(); await new Promise(r => setTimeout(r, 800)); window.print(); }
      if (a === 'export') DK.toast(DK.t(await DK.copy(exportMarkdown()) ? 'feedbackCopied' : 'copyFailed'));
      if (a === 'reset') {
        store.save({});
        $$('.decision input, .checklist input, [data-persist] input').forEach(x => { x.checked = false; });
        $$('.decision textarea, textarea.note, [data-persist] textarea').forEach(x => { x.value = ''; });
        DK.toast(DK.t('cleared'));
      }
    });
  }

  async function initPage() {
    const DK = await ensureCore();
    DK.exportMarkdown = exportMarkdown;
    DK.enhance = rootEl => { wrapTables(rootEl); sortableTables(rootEl); wideTables(DK, rootEl); };

    await renderMarkdown(DK);
    if (shellName === 'doc') buildDocShell(DK);
    else if (shellName === 'blog') buildArticleShell(DK, 'dk-blog');
    else if (shellName === 'magazine') buildArticleShell(DK, 'dk-magazine');
    else if (shellName === 'bento') buildArticleShell(DK, 'dk-bento-page');
    else if (shellName === 'slides') buildSlidesShell(DK);

    DK.enhance(document);
    setupFilters();
    setupPersistence();
    setupActions(DK);
    setupReveal();
    $$('input[type=range]').forEach(DK.rangeFill);
    document.addEventListener('input', e => { if (e.target.matches?.('input[type=range]')) DK.rangeFill(e.target); });

    await DK.scan(document);
    setupCountUp(DK);
    DK.ready = true;
    document.dispatchEvent(new Event('dk:ready'));
    document.dispatchEvent(new Event('docs:ready'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPage);
  else initPage();
})();
