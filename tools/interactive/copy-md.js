/* vz-copy-md — one-click "Copy as Markdown" button and VZ.toMarkdown(root) LLM serializer.
   <vz-copy-md [label="Copy as Markdown"] [target="#selector"] [compact]></vz-copy-md>
   Uses window.__VZ_RAW_MD when present for whole-page copy, or cleanly serializes headings, paragraphs,
   lists, tables, code blocks, callouts, cards, command bars, and raw DSLs from <vz-flow>, <vz-scene>, <vz-diagram>,
   <vz-api>, <vz-tree>, <vz-schema>, <vz-kpi>, <vz-code>, <vz-diff>, and Mermaid while stripping SVGs and UI chrome. */
(() => {
  const ICO_MD = '<svg class="dcmd-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="5" rx="2"/><path d="M7 15V9l2.5 3L12 9v6"/><path d="M16 9v6"/><path d="m14 13 2 2 2-2"/></svg>';
  const ICO_OK = '<svg class="dcmd-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'DIALOG', 'NAV', 'BUTTON', 'SELECT', 'OPTION', 'INPUT', 'TEXTAREA', 'VZ-COPY-MD']);
  const SKIP_CLASSES = ['toc', 'toc-toggle', 'vz-float-tools', 'vz-tools-bar', 'vz-player', 'vz-stepper', 'vz-toast', 'vz-cmd', 'anchor', 'wide-bar'];

  function hasClass(el, cls) {
    if (!el) return false;
    if (el.classList?.contains) return el.classList.contains(cls);
    const s = el.getAttribute?.('class') || el.className || '';
    return typeof s === 'string' && s.split(/\s+/).includes(cls);
  }

  function shouldSkip(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (SKIP_TAGS.has(tag)) return true;
    if (el.hasAttribute?.('hidden') || el.hasAttribute?.('data-no-md')) return true;
    if (el.getAttribute?.('aria-hidden') === 'true') return true;
    for (const c of SKIP_CLASSES) if (hasClass(el, c)) return true;
    return false;
  }

  function dedentText(text) {
    if (typeof VZ !== 'undefined' && typeof VZ.dedent === 'function') return VZ.dedent(text);
    const lines = String(text || '').replace(/^\s*\n|\n\s*$/g, '').split('\n');
    const widths = lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length);
    const pad = widths.length ? Math.min(...widths) : 0;
    return lines.map(l => l.slice(pad)).join('\n');
  }

  function fence(info, body) {
    const clean = dedentText(String(body || '')).replace(/\n+$/, '');
    let tick = '```';
    while (clean.includes(tick)) tick += '`';
    const header = info ? `${tick}${info}` : tick;
    return `${header}\n${clean}\n${tick}`;
  }

  function inlineCode(text) {
    const s = String(text || '');
    if (!s.includes('`')) return `\`${s}\``;
    const pad = s.startsWith('`') || s.endsWith('`') ? ' ' : '';
    return `\`\`${pad}${s}${pad}\`\``;
  }

  function stripHtml(s) {
    return String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  }

  function readRawScript(el) {
    if (typeof el._raw === 'string' && el._raw.trim()) return el._raw;
    const sc = el.querySelector?.(':scope > script, :scope > template') || el.querySelector?.('script, template');
    if (sc) return sc.tagName === 'TEMPLATE' ? (sc.innerHTML || sc.textContent || '') : (sc.textContent || '');
    return '';
  }

  function serializeFlow(el) {
    if (typeof el._raw === 'string' && el._raw.trim()) return fence('flow', el._raw);
    if (el._parsed && Array.isArray(el._parsed.nodes)) {
      const { zones = [], nodes = [], hops = [] } = el._parsed;
      const lines = [];
      const emitNode = (n, ind = '') => {
        const desc = stripHtml(n.html);
        const kind = n.kind && n.kind !== 'service' ? ` [${n.kind}]` : '';
        lines.push(`${ind}${n.key}${kind} "${n.title || n.key}"${desc ? ` : ${desc}` : ''}`);
      };
      const zonedKeys = new Set();
      for (const z of zones) {
        lines.push(`zone ${z.key} "${z.title || z.key}"${z.tone ? ` tone=${z.tone}` : ''}`);
        for (const n of z.nodes || []) { zonedKeys.add(n.key); emitNode(n, '  '); }
      }
      for (const n of nodes) if (!zonedKeys.has(n.key)) emitNode(n);
      for (const h of hops) {
        const flags = [];
        if (h.tone && h.tone !== 'accent') flags.push(h.tone);
        if (h.dashed) flags.push('dashed');
        if (h.back) flags.push('back');
        const fl = flags.length ? ` (${flags.join(', ')})` : '';
        const lbl = h.label ? ` : "${h.label}"` : '';
        lines.push(`${h.from} -> ${h.to}${lbl}${fl}`);
      }
      return fence('flow', lines.join('\n'));
    }
    const raw = readRawScript(el);
    if (raw.trim()) return fence('flow', raw);
    // Un-upgraded HTML children fallback
    const lines = [];
    for (const c of el.children || []) {
      const t = (c.tagName || '').toLowerCase();
      if (t === 'vz-node') {
        const k = c.getAttribute('key') || c.id || 'node';
        const title = c.getAttribute('title') || k;
        const txt = (c.textContent || '').trim();
        lines.push(`${k} "${title}"${txt ? ` : ${txt}` : ''}`);
      } else if (t === 'vz-hop') {
        const lbl = c.getAttribute('label');
        lines.push(`${c.getAttribute('from')} -> ${c.getAttribute('to')}${lbl ? ` : "${lbl}"` : ''}`);
      }
    }
    return lines.length ? fence('flow', lines.join('\n')) : '';
  }

  function serializeScene(el) {
    if (typeof el._raw === 'string' && el._raw.trim()) return fence('scene', el._raw);
    if (Array.isArray(el._panels) && el._panels.length) {
      const lines = [];
      for (const p of el._panels) {
        if (p.title) lines.push(`[${p.title}]`);
        const ind = p.title ? '  ' : '';
        for (const z of p.zones || []) {
          lines.push(`${ind}zone ${z.id} "${z.label || z.id}" @${z.x},${z.y}..${z.x2},${z.y2} tone=${z.tone || 'info'}`);
        }
        for (const it of p.items || []) {
          if (it.kind === 'actor') {
            const parts = [`actor ${it.id}`];
            if (it.body) parts.push(`body=${it.body}`);
            if (it.pose) parts.push(`pose=${it.pose}`);
            if (it.prop) parts.push(`prop=${it.prop}`);
            parts.push(`@${it.x},${it.y}`);
            if (it.say) parts.push(`say="${it.say}"`);
            if (it.think) parts.push(`think="${it.think}"`);
            if (it.label) parts.push(`label="${it.label}"`);
            lines.push(`${ind}${parts.join(' ')}`);
          } else if (it.kind === 'prop') {
            const parts = [`prop ${it.id}`, `kind=${it.propKind || it.id}`, `@${it.x},${it.y}`];
            if (it.label) parts.push(`label="${it.label}"`);
            lines.push(`${ind}${parts.join(' ')}`);
          } else if (it.kind === 'note') {
            lines.push(`${ind}note "${it.text || ''}" @${it.x},${it.y}`);
          }
        }
        for (const lk of p.links || []) {
          const flags = [];
          if (lk.curve && lk.curve !== 'auto') flags.push(lk.curve);
          if (lk.tone && lk.tone !== 'ink') flags.push(lk.tone);
          if (lk.dashed) flags.push('dashed');
          lines.push(`${ind}${lk.from} -> ${lk.to}${lk.label ? ` : "${lk.label}"` : ''}${flags.length ? ` (${flags.join(', ')})` : ''}`);
        }
      }
      return fence('scene', lines.join('\n'));
    }
    const raw = readRawScript(el);
    return raw.trim() ? fence('scene', raw) : '';
  }

  function serializeDiff(el) {
    const file = el.getAttribute?.('file') || '';
    const info = `diff${file ? ` file="${file}"` : ''}`;
    const before = el.querySelector?.('[data-before]');
    const after = el.querySelector?.('[data-after]');
    if (before && after) {
      const bTxt = dedentText(before.tagName === 'TEMPLATE' ? (before.content?.textContent ?? before.textContent) : before.textContent);
      const aTxt = dedentText(after.tagName === 'TEMPLATE' ? (after.content?.textContent ?? after.textContent) : after.textContent);
      const out = [
        ...bTxt.split('\n').map(l => `- ${l}`),
        ...aTxt.split('\n').map(l => `+ ${l}`),
      ].join('\n');
      return fence(info, out);
    }
    // Rendered diff2html (line-by-line or side-by-side)
    const lines = [];
    const sidePanels = el.querySelectorAll?.('.d2h-file-side-diff');
    if (sidePanels && sidePanels.length === 2) {
      const leftRows = [...sidePanels[0].querySelectorAll('tbody tr')];
      const rightRows = [...sidePanels[1].querySelectorAll('tbody tr')];
      const maxLen = Math.max(leftRows.length, rightRows.length);
      for (let i = 0; i < maxLen; i++) {
        const lr = leftRows[i], rr = rightRows[i];
        const lInfo = lr?.querySelector('.d2h-info .d2h-code-line-ctn')?.textContent;
        if (lInfo) { lines.push(lInfo.trim()); continue; }
        const lCell = lr?.querySelector('.d2h-code-side-line');
        const rCell = rr?.querySelector('.d2h-code-side-line');
        const lTxt = lCell?.querySelector('.d2h-code-line-ctn')?.textContent ?? '';
        const rTxt = rCell?.querySelector('.d2h-code-line-ctn')?.textContent ?? '';
        const lDel = lr && hasClass(lCell?.parentElement || lr, 'd2h-del');
        const rIns = rr && hasClass(rCell?.parentElement || rr, 'd2h-ins');
        if (lDel) lines.push(`-${lTxt}`);
        if (rIns) lines.push(`+${rTxt}`);
        if (!lDel && !rIns && (lCell || rCell)) lines.push(` ${lTxt || rTxt}`);
      }
    } else {
      const rows = [...(el.querySelectorAll?.('.d2h-diff-table tbody tr') || [])];
      for (const tr of rows) {
        const infoTxt = tr.querySelector('.d2h-info .d2h-code-line-ctn')?.textContent;
        if (infoTxt) { lines.push(infoTxt.trim()); continue; }
        const pre = tr.querySelector('.d2h-code-line-prefix')?.textContent ?? ' ';
        const ctn = tr.querySelector('.d2h-code-line-ctn')?.textContent;
        if (ctn !== undefined) lines.push(`${pre}${ctn}`);
      }
    }
    return lines.length ? fence(info, lines.join('\n')) : '';
  }

  function serializeTable(tableEl) {
    const rows = [...(tableEl.querySelectorAll?.('tr') || [])].filter(tr => !tr.hasAttribute?.('hidden'));
    if (!rows.length) return '';
    const matrix = rows.map(tr =>
      [...(tr.children || [])]
        .filter(c => c.tagName === 'TH' || c.tagName === 'TD')
        .map(c => serializeInline(c).replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim())
    ).filter(r => r.length > 0);
    if (!matrix.length) return '';
    const colCount = Math.max(...matrix.map(r => r.length));
    const pad = r => Array.from({ length: colCount }, (_, i) => r[i] ?? '');
    const head = pad(matrix[0]);
    const sep = head.map(() => '---');
    const body = matrix.slice(1).map(pad);
    return [
      `| ${head.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...body.map(r => `| ${r.join(' | ')} |`),
    ].join('\n');
  }

  function serializeInline(node) {
    if (!node) return '';
    if (node.nodeType === 3) return (node.nodeValue || '').replace(/\s+/g, ' ');
    if (node.nodeType !== 1 || shouldSkip(node)) return '';

    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'BR') return '  \n';
    if (tag === 'IMG') {
      const alt = node.getAttribute?.('alt') || '';
      const src = node.getAttribute?.('src') || '';
      return src ? `![${alt}](${src})` : alt;
    }
    if (tag === 'CODE' || tag === 'KBD') return inlineCode((node.textContent || '').trim());
    if (tag === 'VZ-MATH') {
      const tex = node._raw || node.querySelector?.('annotation[encoding="application/x-tex"]')?.textContent || node.textContent || '';
      return `$${tex.trim()}$`;
    }

    let inner = '';
    let prevEl = null;
    for (const child of node.childNodes || []) {
      const chunk = serializeInline(child);
      if (!chunk) continue;
      const isEl = child.nodeType === 1;
      const isSup = isEl && /^(SUP|SUB|VZ-SIDENOTE)$/i.test(child.tagName || '');
      const prevSup = prevEl && /^(SUP|SUB|VZ-SIDENOTE)$/i.test(prevEl.tagName || '');
      if (inner && !/\s$/.test(inner) && !/^[\s,.;:!?)}\]]/.test(chunk)) {
        if ((prevEl && hasClass(prevEl, 'num')) || (prevEl && isEl && !isSup && !prevSup)) {
          inner += ' ';
        }
      }
      inner += chunk;
      prevEl = isEl ? child : null;
    }
    if (tag === 'STRONG' || tag === 'B') return inner.trim() ? `**${inner.trim()}**` : '';
    if (tag === 'EM' || tag === 'I') return inner.trim() ? `*${inner.trim()}*` : '';
    if (tag === 'DEL' || tag === 'S') return inner.trim() ? `~~${inner.trim()}~~` : '';
    if (tag === 'A') {
      const href = node.getAttribute?.('href') || '';
      const label = inner.trim();
      if (!label) return '';
      return href ? `[${label}](${href})` : label;
    }
    return inner;
  }

  function serializeList(listEl, depth = 0) {
    const ordered = (listEl.tagName || '').toUpperCase() === 'OL';
    const items = [...(listEl.children || [])].filter(c => (c.tagName || '').toUpperCase() === 'LI');
    const indent = '  '.repeat(depth);
    const out = [];
    items.forEach((li, idx) => {
      const marker = ordered ? `${idx + 1}. ` : '- ';
      const chk = li.querySelector?.(':scope > input[type="checkbox"]');
      const checkPrefix = chk ? (chk.checked ? '[x] ' : '[ ] ') : '';
      const inlineParts = [];
      const subLists = [];
      for (const child of li.childNodes || []) {
        if (child.nodeType === 1) {
          const ct = (child.tagName || '').toUpperCase();
          if (ct === 'INPUT') continue;
          if (ct === 'UL' || ct === 'OL') { subLists.push(serializeList(child, depth + 1)); continue; }
        }
        inlineParts.push(serializeInline(child));
      }
      const line = inlineParts.join('').replace(/\s+/g, ' ').trim();
      out.push(`${indent}${marker}${checkPrefix}${line}`);
      for (const sub of subLists) if (sub) out.push(sub);
    });
    return out.join('\n');
  }

  function serializeBlock(node) {
    if (!node) return '';
    if (node.nodeType === 3) {
      const t = (node.nodeValue || '').replace(/\s+/g, ' ').trim();
      return t;
    }
    if (node.nodeType !== 1 || shouldSkip(node)) return '';

    const tag = (node.tagName || '').toUpperCase();

    // Custom VizBox components -> raw DSL fences (zero SVG / chrome bloat!)
    if (tag === 'VZ-ILLUST') {
      const name = node.getAttribute?.('name') || '';
      const cap = node.getAttribute?.('caption') || '';
      return name ? `![${cap || name}](vz-illust:${name})` : '';
    }
    if (tag === 'VZ-API') {
      const raw = readRawScript(node) || node.textContent || '';
      return raw.trim() ? fence('api', raw) : '';
    }
    if (tag === 'VZ-TREE') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node) || node.textContent || '';
      return raw.trim() ? fence(`tree${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-SCHEMA') {
      const name = node.getAttribute?.('name');
      const badge = node.getAttribute?.('badge');
      const raw = readRawScript(node) || node.textContent || '';
      const info = `schema${name ? ` name="${name}"` : ''}${badge ? ` badge="${badge}"` : ''}`;
      return raw.trim() ? fence(info, raw) : '';
    }
    if (tag === 'VZ-KPI') {
      const raw = readRawScript(node) || node.textContent || '';
      return raw.trim() ? fence('kpi', raw) : '';
    }
    if (tag === 'VZ-FLOW') return serializeFlow(node);
    if (tag === 'VZ-SCENE') return serializeScene(node);
    if (tag === 'VZ-DIAGRAM') {
      const type = node.getAttribute?.('type') || 'cycle';
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node) || node.textContent || '';
      return raw.trim() ? fence(`diagram ${type}${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-CODE') {
      const lang = node.getAttribute?.('lang') || '';
      const file = node.getAttribute?.('file') || '';
      const code = node._raw || node.querySelector?.('pre code')?.textContent || readRawScript(node) || '';
      const info = `${lang}${file ? ` file="${file}"` : ''}`.trim();
      return fence(info, code);
    }
    if (tag === 'VZ-DIFF') return serializeDiff(node);
    if (tag === 'VZ-TABLE') {
      const tbl = node.querySelector?.('table');
      if (tbl) return serializeTable(tbl);
      const raw = readRawScript(node);
      return raw.trim() ? fence('csv', raw) : '';
    }
    if (tag === 'VZ-JSON') {
      const raw = readRawScript(node);
      if (raw.trim()) return fence('json', raw);
      const srcId = node.getAttribute?.('src')?.replace(/^#/, '');
      const refEl = srcId && typeof document !== 'undefined' ? document.getElementById?.(srcId) : null;
      if (refEl?.textContent?.trim()) return fence('json', refEl.textContent);
      return '';
    }
    if (tag === 'VZ-MATH') {
      const tex = node._raw || node.querySelector?.('annotation[encoding="application/x-tex"]')?.textContent || node.textContent || '';
      return `$$\n${tex.trim()}\n$$`;
    }
    if (tag === 'VZ-TABS') {
      const panels = [...(node.querySelectorAll?.(':scope > section, .dt-panel') || [])];
      return panels.map(p => {
        const lbl = p.dataset?.tab || p.getAttribute?.('data-tab') || 'Tab';
        const body = serializeChildren(p);
        return body ? `#### ${lbl}\n\n${body}` : '';
      }).filter(Boolean).join('\n\n');
    }
    if (tag === 'VZ-CALLOUT') {
      const tone = (node.getAttribute?.('tone') || 'note').toLowerCase();
      const map = { tip: 'TIP', ok: 'TIP', warn: 'WARNING', warning: 'WARNING', danger: 'CAUTION', bad: 'CAUTION', caution: 'CAUTION', important: 'IMPORTANT', note: 'NOTE', info: 'NOTE' };
      const kind = map[tone] || 'NOTE';
      const title = (node.getAttribute?.('title') || '').trim();
      const bodyEl = node.querySelector?.('.vzco-body');
      let inner = '';
      if (bodyEl) {
        inner = serializeChildren(bodyEl);
      } else if (typeof node._raw === 'string' && node._raw.trim()) {
        inner = node._raw.trim();
      } else {
        const rawSc = readRawScript(node);
        if (rawSc.trim()) {
          inner = rawSc.trim();
        } else {
          inner = [...(node.childNodes || [])]
            .filter(c => !(c.nodeType === 1 && (hasClass(c, 'vzco-head') || (c.tagName || '').toUpperCase() === 'SUMMARY')))
            .map(serializeBlock).filter(Boolean).join('\n\n');
        }
      }
      const parts = [];
      if (title && title.toUpperCase() !== kind) parts.push(`**${title}**`);
      if (inner) parts.push(inner);
      const quoted = parts.join('\n\n').split('\n').map(l => (l ? `> ${l}` : '>')).join('\n');
      return quoted ? `> [!${kind}]\n${quoted}` : `> [!${kind}]`;
    }
    if (tag === 'VZ-CARDS') {
      const cols = node.getAttribute?.('cols');
      const raw = readRawScript(node);
      if (raw.trim()) return fence(`cards${cols ? ` cols="${cols}"` : ''}`, raw);
      const items = Array.isArray(node._items) && node._items.length
        ? node._items
        : [...(node.children || [])]
            .filter(c => /^VZ-CARD$/i.test(c.tagName || ''))
            .map(c => ({
              title: c.getAttribute?.('title') || '',
              href: c.getAttribute?.('href') || '',
              badge: c.getAttribute?.('badge') || '',
              desc: serializeInline(c).replace(/\s+/g, ' ').trim(),
            }));
      if (items.length) {
        return items.map(it => {
          const head = it.href ? `**[${it.title || it.href}](${it.href})**` : (it.title ? `**${it.title}**` : '');
          const badge = it.badge ? ` (${it.badge})` : '';
          const desc = it.desc ? (head ? ` — ${it.desc}` : it.desc) : '';
          return `- ${head}${badge}${desc}`.trim();
        }).join('\n');
      }
      return serializeChildren(node);
    }
    if (tag === 'VZ-COMMAND') {
      const pkg = (node.getAttribute?.('pkg') || '').trim();
      const raw = readRawScript(node);
      if ((typeof node._raw === 'string' && node._raw.trim()) || (!pkg && raw.trim())) {
        return fence('cmd', raw);
      }
      const active = node._activeCmd || node.querySelector?.('.vzcmd-code')?.textContent?.trim();
      if (active) return fence('bash', active);
      const mode = (node.getAttribute?.('mode') || 'npx').toLowerCase();
      const args = (raw || node.textContent || '').replace(/\s+/g, ' ').trim();
      if (pkg) {
        const cmd = mode === 'add' || mode === 'install' ? `npm install ${pkg}${args ? ` ${args}` : ''}`
          : mode === 'dev' ? `npm install -D ${pkg}${args ? ` ${args}` : ''}`
          : mode === 'run' ? `npm run ${pkg}${args ? ` ${args}` : ''}`
          : `npx ${pkg}${args ? ` ${args}` : ''}`;
        return fence('bash', cmd);
      }
      return args ? fence('bash', args) : '';
    }
    if (tag === 'VZ-MINDMAP') {
      const raw = readRawScript(node);
      return raw.trim() ? fence('mindmap', raw) : '';
    }
    if (tag === 'VZ-GANTT') {
      const raw = readRawScript(node);
      return raw.trim() ? fence('gantt', raw) : '';
    }
    if (tag === 'VZ-ERD') {
      const raw = readRawScript(node);
      return raw.trim() ? fence('erd', raw) : '';
    }
    if (tag === 'VZ-BOARD') {
      const raw = readRawScript(node);
      return raw.trim() ? fence('board', raw) : '';
    }
    if (tag === 'VZ-3D') {
      const type = node.getAttribute?.('type') || 'layers';
      const raw = readRawScript(node);
      return raw.trim() ? fence(`3d ${type}`, raw) : '';
    }
    if (tag === 'VZ-MOTION') {
      const preset = node.getAttribute?.('preset') || '';
      const play = node.getAttribute?.('play') || '';
      const raw = readRawScript(node);
      const t = node.getAttribute?.('t');
      const info = ['motion', preset, play ? `play=${play}` : '', t ? `t=${t}` : ''].filter(Boolean).join(' ');
      if (raw.trim()) return fence(info, raw);
      return preset ? fence(info, `preset: ${preset}`) : '';
    }
    if (tag === 'VZ-ISO') {
      const title = node.getAttribute?.('title');
      const step = node.getAttribute?.('step');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`iso${title ? ` title="${title}"` : ''}${step ? ` step=${step}` : ''}`, raw) : '';
    }
    if (tag === 'VZ-MAGIC-CODE') {
      const lang = node.getAttribute?.('lang') || '';
      const title = node.getAttribute?.('title') || '';
      const raw = readRawScript(node);
      const info = `magic-code${lang ? ` ${lang}` : ''}${title ? ` title="${title}"` : ''}`;
      return raw.trim() ? fence(info, raw) : '';
    }
    if (tag === 'VZ-ROADMAP') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`roadmap${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-PACKET') {
      const bits = node.getAttribute?.('bits');
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      const info = `packet${bits ? ` bits=${bits}` : ''}${title ? ` title="${title}"` : ''}`;
      return raw.trim() ? fence(info, raw) : '';
    }
    if (tag === 'VZ-RAILROAD') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`railroad${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-ALGO') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`algo${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-GIT') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`git${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-FSM') {
      const title = node.getAttribute?.('title');
      const raw = readRawScript(node);
      return raw.trim() ? fence(`fsm${title ? ` title="${title}"` : ''}`, raw) : '';
    }
    if (tag === 'VZ-SANKEY') {
      const title = node.getAttribute?.('title');
      const unit = node.getAttribute?.('unit');
      const raw = readRawScript(node);
      const info = `sankey${title ? ` title="${title}"` : ''}${unit ? ` unit="${unit}"` : ''}`;
      return raw.trim() ? fence(info, raw) : '';
    }

    // Mermaid pre blocks
    if (tag === 'PRE' && hasClass(node, 'mermaid')) {
      const src = node._vzSrc || node.textContent || '';
      return src.trim() ? fence('mermaid', src) : '';
    }

    // Callouts -> GFM alerts
    if (hasClass(node, 'callout') || hasClass(node, 'vz-callout')) {
      const kind = hasClass(node, 'why') ? 'IMPORTANT'
        : hasClass(node, 'warn') ? 'WARNING'
        : hasClass(node, 'risk') ? 'CAUTION'
        : hasClass(node, 'idea') ? 'TIP'
        : 'NOTE';
      const inner = [...(node.childNodes || [])]
        .filter(c => !(c.nodeType === 1 && hasClass(c, 'ct')))
        .map(serializeBlock).filter(Boolean).join('\n\n');
      const quoted = inner.split('\n').map(l => (l ? `> ${l}` : '>')).join('\n');
      return `> [!${kind}]\n${quoted}`;
    }

    // Headings
    if (/^H[1-6]$/.test(tag)) {
      const level = parseInt(tag[1], 10);
      const text = serializeInline(node).replace(/\s+/g, ' ').trim();
      return text ? `${'#'.repeat(level)} ${text}` : '';
    }

    if (tag === 'P') {
      const t = serializeInline(node).replace(/\s+/g, ' ').trim();
      return t;
    }
    if (tag === 'HR') return '---';
    if (tag === 'PRE') {
      const codeEl = node.querySelector?.('code');
      const cls = codeEl?.getAttribute?.('class') || '';
      const lang = (cls.match(/language-([\w-]+)/) || [])[1] || '';
      return fence(lang, (codeEl || node).textContent || '');
    }
    if (tag === 'BLOCKQUOTE') {
      const inner = serializeChildren(node);
      return inner ? inner.split('\n').map(l => (l ? `> ${l}` : '>')).join('\n') : '';
    }
    if (tag === 'UL' || tag === 'OL') return serializeList(node, 0);
    if (tag === 'TABLE') return serializeTable(node);
    if (tag === 'DETAILS') {
      const sum = node.querySelector?.(':scope > summary') || node.querySelector?.('summary');
      const title = sum ? serializeInline(sum).trim() : '';
      const body = [...(node.childNodes || [])].filter(c => c !== sum).map(serializeBlock).filter(Boolean).join('\n\n');
      return [title ? `**${title}**` : '', body].filter(Boolean).join('\n\n');
    }
    if (tag === 'DL') {
      const out = [];
      let curTerm = '';
      for (const c of node.children || []) {
        const ct = (c.tagName || '').toUpperCase();
        if (ct === 'DT') curTerm = serializeInline(c).trim();
        else if (ct === 'DD') out.push(`- **${curTerm}**: ${serializeInline(c).trim()}`);
      }
      return out.join('\n');
    }
    if (tag === 'FIGURE') {
      const cap = node.querySelector?.('figcaption');
      const parts = [...(node.childNodes || [])].filter(c => c !== cap).map(serializeBlock).filter(Boolean);
      const capTxt = cap ? serializeInline(cap).trim() : '';
      if (capTxt) parts.push(`*${capTxt}*`);
      return parts.join('\n\n');
    }

    // Raw Markdown snapshot attached to a .vz-md block by page.js
    if (hasClass(node, 'vz-md') && typeof node._vzRawMd === 'string' && node._vzRawMd.trim()) {
      return node._vzRawMd.trim();
    }

    // Generic containers (div, main, article, section, header, etc.)
    return serializeChildren(node);
  }

  function serializeChildren(el) {
    const blocks = [];
    for (const child of el.childNodes || []) {
      const chunk = serializeBlock(child);
      if (chunk && chunk.trim()) blocks.push(chunk.trim());
    }
    return blocks.join('\n\n');
  }

  // ---------- Public API: VZ.toMarkdown(root, opts) ----------
  function toMarkdown(root = null, opts = {}) {
    const isWholePage = !root
      || (typeof document !== 'undefined' && (root === document || root === document.body || root === document.querySelector?.('main')));

    if (!opts.ignoreRaw && isWholePage && typeof window !== 'undefined' && typeof window.__VZ_RAW_MD === 'string' && window.__VZ_RAW_MD.trim()) {
      return `${window.__VZ_RAW_MD.trim()}\n`;
    }

    let target = root;
    if (typeof root === 'string' && typeof document !== 'undefined') {
      target = document.querySelector(root);
    } else if ((!root || (typeof document !== 'undefined' && root === document)) && typeof document !== 'undefined') {
      target = document.querySelector('main') || document.querySelector('article') || document.body;
    }
    if (!target) return '';

    const raw = serializeBlock(target);
    return raw.replace(/\n{3,}/g, '\n\n').trim() + (raw.trim() ? '\n' : '');
  }

  async function copyPageMarkdown(targetSel = '') {
    const md = toMarkdown(targetSel || null);
    if (!md.trim()) {
      VZ.toast(VZ.t('copyFailed'));
      return false;
    }
    const ok = await VZ.copy(md);
    VZ.toast(ok ? VZ.t('copied', { what: 'Markdown' }) : VZ.t('copyFailed'));
    return ok;
  }

  // Delegated handler so [data-action="copy-md"] works in headless mode (skipped when page.js already handled it)
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', async e => {
      if (e.defaultPrevented) return;
      const btn = e.target?.closest?.('[data-action="copy-md"]');
      if (!btn) return;
      e.preventDefault();
      await copyPageMarkdown(btn.dataset?.target || '');
    });
  }

  class VzCopyMd extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const label = this.getAttribute('label') || 'Copy as Markdown';
      const target = this.getAttribute('target') || '';
      const sm = this.hasAttribute('compact') || this.getAttribute('size') === 'sm';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `vz-btn dcmd-btn${sm ? ' sm' : ''}`;
      btn.setAttribute('aria-label', label);
      btn.innerHTML = `${ICO_MD}<span class="dcmd-lbl">${VZ.esc(label)}</span>`;
      this.replaceChildren(btn);

      let resetTimer = null;
      btn.addEventListener('click', async () => {
        const ok = await copyPageMarkdown(target);
        if (!ok) return;
        btn.classList.add('is-copied');
        btn.innerHTML = `${ICO_OK}<span class="dcmd-lbl">Copied</span>`;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.innerHTML = `${ICO_MD}<span class="dcmd-lbl">${VZ.esc(label)}</span>`;
        }, 1800);
      });
    }
  }

  VZ.toMarkdown = toMarkdown;
  VZ.define('vz-copy-md', VzCopyMd);
})();
