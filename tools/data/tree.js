/* dk-tree — compact collapsible file and repository tree with diff markers and inline comments.
   <dk-tree [title="docs-kit/"] [target="#tabs"] [collapsed]>
     <script type="text/plain">
       core.js            # Headless runtime *
       tools/data/
         + api.js         # Added endpoint card
         - legacy.js      # Removed
       !vendor/           # Offline libs (collapsed)
     </script>
   </dk-tree>
   In Markdown: ```tree title="docs-kit/" fence. Uses native <details> for folders (! starts collapsed),
   +/-/* diff and focus badges, right-aligned # notes, and optional target="#tabs" click-to-switch sync. */
(() => {
  const ICO_FOLDER = '<svg class="dtree-ico is-dir" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
  const ICO_FOLDER_OPEN = '<svg class="dtree-ico is-dir-open" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>';
  const ICO_FILE = '<svg class="dtree-ico is-file" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>';
  const ICO_CODE = '<svg class="dtree-ico is-code" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m10 13-2 2 2 2"/><path d="m14 17 2-2-2-2"/></svg>';
  const ICO_JSON = '<svg class="dtree-ico is-data" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1"/><path d="M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1"/></svg>';
  const ICO_DOC = '<svg class="dtree-ico is-doc" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>';

  const CODE_EXT = /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|rb|php|cs|cpp|c|h|sh|bash|zsh|vue|svelte|html?|css|scss)$/i;
  const DATA_EXT = /\.(?:json|ya?ml|toml|sql|csv|tsv|xml|env|graphql|prisma)$/i;
  const DOC_EXT = /\.(?:md|mdx|txt|rst|adoc|pdf|licen[cs]e)$/i;

  function fileIcon(name) {
    if (CODE_EXT.test(name)) return ICO_CODE;
    if (DATA_EXT.test(name)) return ICO_JSON;
    if (DOC_EXT.test(name)) return ICO_DOC;
    return ICO_FILE;
  }

  // ---------- Pure DSL Parser (exported as DK.parseTreeDSL) ----------
  function parseTreeDSL(text) {
    const roots = [];
    const stack = []; // [{ indent, node }]
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');

    for (const raw of lines) {
      if (!raw.trim()) continue;
      const expanded = raw.replace(/\t/g, '  ');
      const indent = expanded.match(/^\s*/)[0].length;
      let line = expanded.trim();

      // Skip pure comment lines
      if (line.startsWith('//') || /^#\s/.test(line) || line === '#') continue;

      // Split inline comment (# preceded by whitespace)
      let comment = '';
      const cm = line.match(/\s+#(?:\s+(.*))?$/);
      if (cm) {
        comment = (cm[1] || '').trim();
        line = line.slice(0, cm.index).trim();
      }
      if (!line) continue;

      // Extract leading diff/focus marker (+, -, *, ~) and collapsed marker (!)
      let mark = null; // 'add' | 'del' | 'focus'
      let collapsed = false;

      // Allow prefixes in either order: "+ !dir/" or "!+ dir/" or "+ file.js" or "!vendor/"
      let changed = true;
      while (changed) {
        changed = false;
        if (!mark && /^[+\-*~]\s+/.test(line)) {
          const ch = line[0];
          mark = ch === '+' ? 'add' : ch === '-' ? 'del' : 'focus';
          line = line.slice(1).trim();
          changed = true;
        } else if (!collapsed && line.startsWith('!')) {
          collapsed = true;
          line = line.slice(1).trim();
          changed = true;
        }
      }

      // Check trailing focus marker "*" on name (e.g. "core.js*" or "core.js *")
      if (/\s+\*$/.test(line)) {
        if (!mark) mark = 'focus';
        line = line.replace(/\s+\*$/, '').trim();
      } else if (line.length > 1 && line.endsWith('*') && !line.includes('*'.repeat(2)) && !line.startsWith('*')) {
        if (!mark) mark = 'focus';
        line = line.slice(0, -1).trim();
      }

      // Check trailing focus marker "*" on comment (e.g. "# Headless runtime *")
      if (comment && /(?:^|\s)\*$/.test(comment)) {
        if (!mark) mark = 'focus';
        comment = comment.replace(/(?:^|\s)\*$/, '').trim();
      }

      const isExplicitDir = line.endsWith('/');
      const name = isExplicitDir ? line.slice(0, -1) : line;
      if (!name) continue;

      while (stack.length && stack[stack.length - 1].indent >= indent) {
        stack.pop();
      }
      const parent = stack.length ? stack[stack.length - 1].node : null;
      const path = parent ? `${parent.path}/${name}` : name;

      const node = {
        name,
        path,
        type: isExplicitDir ? 'dir' : 'file',
        open: isExplicitDir ? !collapsed : false,
        collapsed,
        mark,
        comment,
        children: [],
      };

      if (parent) {
        parent.type = 'dir';
        if (!parent.collapsed) parent.open = true;
        parent.children.push(node);
      } else {
        roots.push(node);
      }
      stack.push({ indent, node });
    }

    return roots;
  }

  function hasFolders(nodes) {
    return nodes.some(n => n.type === 'dir' || hasFolders(n.children));
  }

  function renderNodes(nodes, { interactive = false, startCollapsed = false } = {}) {
    return nodes.map(n => {
      const mCls = n.mark ? ` is-${n.mark}` : '';
      const badge = n.mark === 'add' ? '<span class="dtree-mark m-add" aria-label="Added">+</span>'
        : n.mark === 'del' ? '<span class="dtree-mark m-del" aria-label="Removed">−</span>'
        : n.mark === 'focus' ? '<span class="dtree-mark m-focus" aria-label="Highlighted">•</span>'
        : '';
      const note = n.comment ? `<span class="dtree-note">${DK.esc(n.comment)}</span>` : '';

      if (n.type === 'dir') {
        const isOpen = startCollapsed ? false : n.open;
        const caret = n.children.length
          ? '<span class="dtree-caret" aria-hidden="true">▸</span>'
          : '<span class="dtree-caret is-empty" aria-hidden="true"></span>';
        return `<details class="dtree-dir${mCls}"${isOpen ? ' open' : ''}>`
          + `<summary class="dtree-row dtree-dir-row">${caret}${badge}${ICO_FOLDER}${ICO_FOLDER_OPEN}`
          + `<span class="dtree-name">${DK.esc(n.name)}/</span>${note}</summary>`
          + (n.children.length ? `<div class="dtree-kids">${renderNodes(n.children, { interactive, startCollapsed })}</div>` : '')
          + `</details>`;
      }

      const tag = interactive ? 'button' : 'div';
      const attrs = interactive
        ? ` type="button" class="dtree-row dtree-file dtree-btn${mCls}" data-path="${DK.esc(n.path)}" data-name="${DK.esc(n.name)}"`
        : ` class="dtree-row dtree-file${mCls}" data-path="${DK.esc(n.path)}" data-name="${DK.esc(n.name)}"`;
      return `<${tag}${attrs}>${badge}${fileIcon(n.name)}<span class="dtree-name">${DK.esc(n.name)}</span>${note}</${tag}>`;
    }).join('');
  }

  function syncTarget(targetSel, node) {
    if (!targetSel) return;
    const host = targetSel.startsWith('#') || targetSel.startsWith('.') || targetSel.startsWith('[')
      ? document.querySelector(targetSel)
      : document.getElementById(targetSel);
    if (!host) return;

    // Support <dk-tabs> / <doc-tabs>
    if (typeof host.select === 'function' && Array.isArray(host.panels)) {
      const match = s => {
        if (!s) return false;
        const low = s.trim().toLowerCase();
        return low === node.path.toLowerCase()
          || low === node.name.toLowerCase()
          || low.endsWith(`/${node.name.toLowerCase()}`)
          || node.path.toLowerCase().endsWith(`/${low}`);
      };
      const idx = host.panels.findIndex(p => match(p.dataset.file) || match(p.dataset.tab));
      if (idx >= 0) host.select(idx);
      return;
    }

    // Fallback: toggle [data-file] panels inside target container
    const panels = [...host.querySelectorAll('[data-file]')];
    if (panels.length) {
      panels.forEach(p => {
        const f = (p.dataset.file || '').toLowerCase();
        const hit = f === node.path.toLowerCase() || f === node.name.toLowerCase();
        p.hidden = !hit;
      });
    }
  }

  class DkTree extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let raw = '';
      try { raw = DK.payload(this).text; } catch (e) { return DK.fail(this, `dk-tree: ${e.message}`); }
      this._raw = raw;

      const nodes = parseTreeDSL(raw);
      if (!nodes.length) return DK.fail(this, 'dk-tree: empty tree');
      this._nodes = nodes;

      const title = this.getAttribute('title') || '';
      const target = this.getAttribute('target') || '';
      const startCollapsed = this.hasAttribute('collapsed');
      const interactive = Boolean(target) || this.hasAttribute('selectable');
      const showDirs = hasFolders(nodes);

      const head = title || showDirs
        ? `<div class="dtree-head">`
          + (title ? `<span class="dtree-title">${ICO_FOLDER}<span>${DK.esc(title)}</span></span>` : '<span class="dtree-title"></span>')
          + (showDirs
            ? `<div class="dtree-ctrls">`
              + DK.button('expand', 'down', DK.t('expandAll'), { iconOnly: true, sm: true })
              + DK.button('collapse', 'up', DK.t('collapseAll'), { iconOnly: true, sm: true })
              + `</div>`
            : '')
          + `</div>`
        : '';

      this.innerHTML = `<div class="dtree-card">${head}`
        + `<div class="dtree-body" role="tree">${renderNodes(nodes, { interactive, startCollapsed })}</div></div>`;

      this.addEventListener('click', e => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'expand' || act === 'collapse') {
          this.querySelectorAll('details.dtree-dir').forEach(d => { d.open = act === 'expand'; });
          return;
        }
        const btn = e.target.closest('.dtree-btn');
        if (!btn) return;
        this.querySelectorAll('.dtree-btn.is-active').forEach(b => {
          b.classList.remove('is-active');
          b.removeAttribute('aria-current');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-current', 'true');
        const detail = { path: btn.dataset.path, name: btn.dataset.name };
        if (target) syncTarget(target, detail);
        this.dispatchEvent(new CustomEvent('dk-tree:select', { detail, bubbles: true }));
      });
    }
  }

  DK.parseTreeDSL = parseTreeDSL;
  DK.define('dk-tree', DkTree, 'doc-tree');
})();
