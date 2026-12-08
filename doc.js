/* docs-kit v1.0 — Classic 1-Tag Entry (doc.js).
   Backward-compatible wrapper that boots page.js with the "doc" shell (overridable via data-shell="blog|magazine|slides|bento|none").
   For 100% custom blogs/sites that want ZERO layout CSS, load core.js directly instead. */
(() => {
  const s = document.currentScript;
  const base = (s?.src || '').replace(/\/doc\.js(\?.*)?$/, '');
  window.__DK_DEFAULT_SHELL ||= 'doc';
  if (s?.dataset.shell && !document.documentElement.dataset.shell) document.documentElement.dataset.shell = s.dataset.shell;
  if (s?.dataset.chrome && !document.documentElement.dataset.chrome) document.documentElement.dataset.chrome = s.dataset.chrome;
  if (s?.dataset.density && !document.documentElement.dataset.density) document.documentElement.dataset.density = s.dataset.density;
  if (!base || window.__DK_PAGE_LOADED) return;
  const next = document.createElement('script');
  next.src = `${base}/page.js`;
  for (const attr of ['data-shell', 'data-chrome', 'data-density', 'data-no-autolayout', 'data-no-autotable', 'data-no-persist']) {
    if (s?.hasAttribute(attr)) next.setAttribute(attr, s.getAttribute(attr));
  }
  (document.head || document.documentElement).append(next);
})();
