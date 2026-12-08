/* dk-schema — compact data model, database table, and type schema card with cross-table FK links.
   <dk-schema name="group_ticket_session" [badge="Postgres"] [caption="…"]>
     <script type="text/plain">
       id          uuid        PK       Session primary key
       site_id     varchar(32) IDX,REQ  FK -> sites.id
       scans       int         =0       QR scan count
       passes      int         =0       Physical sensor count
       mismatch    int         GEN      passes - scans
     </script>
   </dk-schema>
   In Markdown: ```schema name="group_ticket_session" badge="Postgres" fence.
   Supports PK/FK/IDX/UQ/REQ/OPT/GEN/DEPRECATED pills, =default values, nested .field rows,
   and hover/click highlighting for -> other_table.col links across sibling <dk-schema> cards. */
(() => {
  const FLAG_ALIASES = {
    PK: 'PK', PRIMARY: 'PK',
    FK: 'FK',
    IDX: 'IDX', INDEX: 'IDX',
    UQ: 'UQ', UNIQUE: 'UQ', UNIQ: 'UQ',
    REQ: 'REQ', REQUIRED: 'REQ', NOTNULL: 'REQ', NN: 'REQ',
    OPT: 'OPT', OPTIONAL: 'OPT', NULL: 'OPT', NULLABLE: 'OPT',
    GEN: 'GEN', GENERATED: 'GEN', COMPUTED: 'GEN',
    DEPRECATED: 'DEPRECATED', DEP: 'DEPRECATED',
    RO: 'RO', READONLY: 'RO',
    AUTO: 'AUTO',
  };

  const ICO_TABLE = '<svg class="dsch-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/></svg>';
  const ICO_ARROW = '<svg class="dsch-ref-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';

  // ---------- Pure DSL Parser (exported as DK.parseSchemaDSL) ----------
  function splitTokens(line) {
    const toks = [];
    let cur = '', quote = '', paren = 0;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        cur += ch;
        if (ch === quote && line[i - 1] !== '\\') quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch; cur += ch;
      } else if (ch === '(') {
        paren++; cur += ch;
      } else if (ch === ')' && paren > 0) {
        paren--; cur += ch;
      } else if (/\s/.test(ch) && paren === 0) {
        if (cur) { toks.push(cur); cur = ''; }
      } else {
        cur += ch;
      }
    }
    if (cur) toks.push(cur);
    return toks;
  }

  function parseFlagsToken(tok) {
    if (!tok || tok === '-') return { matched: tok === '-', flags: [], defVal: null, ref: null };
    // Split on commas outside parens/quotes
    const parts = [];
    let cur = '', quote = '', paren = 0;
    for (let i = 0; i < tok.length; i++) {
      const ch = tok[i];
      if (quote) { cur += ch; if (ch === quote && tok[i - 1] !== '\\') quote = ''; }
      else if (ch === '"' || ch === "'") { quote = ch; cur += ch; }
      else if (ch === '(') { paren++; cur += ch; }
      else if (ch === ')' && paren > 0) { paren--; cur += ch; }
      else if (ch === ',' && paren === 0) { if (cur) parts.push(cur); cur = ''; }
      else cur += ch;
    }
    if (cur) parts.push(cur);
    if (!parts.length) return { matched: false, flags: [], defVal: null, ref: null };

    const flags = [];
    let defVal = null;
    let ref = null;

    for (const part of parts) {
      const p = part.trim();
      if (!p) continue;
      if (p.startsWith('=')) {
        defVal = p.slice(1).replace(/^["']|["']$/g, '');
        continue;
      }
      const fkDirect = p.match(/^(?:FK\s*)?->\s*([A-Za-z_][\w-]*)(?:\.([A-Za-z_][\w-]*))?$/i);
      if (fkDirect) {
        if (!flags.includes('FK')) flags.push('FK');
        ref = { table: fkDirect[1], column: fkDirect[2] || '' };
        continue;
      }
      const norm = FLAG_ALIASES[p.toUpperCase()];
      if (norm) {
        if (!flags.includes(norm)) flags.push(norm);
        continue;
      }
      // Unrecognized piece -> this token is prose, not a flags column
      return { matched: false, flags: [], defVal: null, ref: null };
    }
    return { matched: true, flags, defVal, ref };
  }

  function extractRefFromText(str) {
    // Matches "FK -> sites.id" or "-> sites.id" or "-> sites"
    const m = String(str || '').match(/\b(FK\s*)?->\s*([A-Za-z_][\w-]*)(?:\.([A-Za-z_][\w-]*))?/i)
      || String(str || '').match(/(?:^|\s)(->)\s*([A-Za-z_][\w-]*)(?:\.([A-Za-z_][\w-]*))?/);
    if (!m) return { ref: null, hasFkWord: false, rest: String(str || '').trim() };
    const fullMatch = m[0];
    const hasFkWord = /^FK/i.test(m[1] || '');
    const table = m[2];
    const column = m[3] || '';
    const before = str.slice(0, m.index).trim();
    const after = str.slice(m.index + fullMatch.length).trim();
    const rest = [before, after].filter(Boolean).join(' ').replace(/^[-–—·:;,\s]+/, '').trim();
    return { ref: { table, column }, hasFkWord, rest };
  }

  function parseSchemaDSL(text) {
    const meta = { name: '', badge: '' };
    const fields = [];
    const stack = []; // [{ indent, field }]

    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    for (const raw of lines) {
      if (!raw.trim()) continue;
      const expanded = raw.replace(/\t/g, '  ');
      const indent = expanded.match(/^\s*/)[0].length;
      const line = expanded.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;

      // Optional header directive inside DSL: "table users [Postgres]" or "@schema users badge=Postgres"
      const hm = line.match(/^(?:table|schema|model|type)\s+([A-Za-z_][\w.-]*)(?:\s+\[([^\]]+)\])?(?:\s+badge=(?:"([^"]*)"|(\S+)))?\s*$/i);
      if (hm && !fields.length) {
        meta.name = hm[1];
        meta.badge = hm[2] || hm[3] || hm[4] || '';
        continue;
      }

      // Check nested leading dots (e.g. ".source" or "..code")
      let dotCount = 0;
      let bodyLine = line;
      if (bodyLine.startsWith('.')) {
        dotCount = bodyLine.match(/^\.+/)[0].length;
        bodyLine = bodyLine.slice(dotCount);
      }

      const toks = splitTokens(bodyLine);
      if (toks.length < 2) continue;

      let rawName = toks[0];
      let rawType = toks[1];
      const flags = [];
      let defVal = null;
      let ref = null;

      // Required / optional shorthand on field name (e.g. email! or bio?)
      if (rawName.endsWith('!')) { rawName = rawName.slice(0, -1); flags.push('REQ'); }
      else if (rawName.endsWith('?')) { rawName = rawName.slice(0, -1); flags.push('OPT'); }

      // Required / optional / default shorthand on type (e.g. string!, int=0, enum(a|b)=a)
      const eqIdx = rawType.indexOf('=');
      if (eqIdx > 0) {
        let after = rawType.slice(eqIdx + 1);
        if (after.endsWith('!')) { if (!flags.includes('REQ')) flags.push('REQ'); after = after.slice(0, -1); }
        else if (after.endsWith('?')) { if (!flags.includes('OPT')) flags.push('OPT'); after = after.slice(0, -1); }
        defVal = after.replace(/^["']|["']$/g, '');
        rawType = rawType.slice(0, eqIdx);
      }
      if (rawType.endsWith('!')) { rawType = rawType.slice(0, -1); if (!flags.includes('REQ')) flags.push('REQ'); }
      else if (rawType.endsWith('?')) { rawType = rawType.slice(0, -1); if (!flags.includes('OPT')) flags.push('OPT'); }

      // Inspect token 2 (flags / default / FK) vs description
      let descStart = 2;
      if (toks.length >= 3) {
        const parsedFlags = parseFlagsToken(toks[2]);
        if (parsedFlags.matched) {
          for (const f of parsedFlags.flags) if (!flags.includes(f)) flags.push(f);
          if (parsedFlags.defVal !== null) defVal = parsedFlags.defVal;
          if (parsedFlags.ref) ref = parsedFlags.ref;
          descStart = 3;
        }
      }

      let desc = toks.slice(descStart).join(' ').trim();
      if (!ref && desc.includes('->')) {
        const ext = extractRefFromText(desc);
        if (ext.ref) {
          ref = ext.ref;
          if ((ext.hasFkWord || !flags.includes('FK')) && !flags.includes('FK')) flags.push('FK');
          desc = ext.rest;
        }
      }

      const field = {
        name: rawName,
        fullName: rawName,
        type: rawType,
        flags,
        default: defVal,
        ref,
        description: desc,
        deprecated: flags.includes('DEPRECATED'),
        depth: 0,
        children: [],
      };

      if (dotCount > 0) {
        while (stack.length > 1) {
          const top = stack[stack.length - 1];
          if (dotCount > 1 ? stack.length >= dotCount : top.indent >= indent) stack.pop();
          else break;
        }
        const parent = stack[stack.length - 1]?.field || null;
        if (parent) {
          field.depth = parent.depth + 1;
          field.fullName = `${parent.fullName}.${field.name}`;
          parent.children.push(field);
          stack.push({ indent, field });
          continue;
        }
      }

      fields.push(field);
      stack.length = 0;
      stack.push({ indent, field });
    }

    return { name: meta.name, badge: meta.badge, fields };
  }

  function pillClass(flag) {
    switch (flag) {
      case 'PK': return 'p-pk';
      case 'FK': return 'p-fk';
      case 'IDX':
      case 'UQ': return 'p-idx';
      case 'REQ': return 'p-req';
      case 'GEN':
      case 'AUTO': return 'p-gen';
      case 'DEPRECATED': return 'p-dep';
      default: return 'p-opt';
    }
  }

  function flattenFields(fields) {
    const out = [];
    const walk = list => {
      for (const f of list) {
        out.push(f);
        if (f.children && f.children.length) walk(f.children);
      }
    };
    walk(fields);
    return out;
  }

  function renderFieldRow(f) {
    const indentStyle = f.depth > 0 ? ` style="--dsch-d:${f.depth}"` : '';
    const nameHtml = `<span class="dsch-name${f.deprecated ? ' is-dep' : ''}">`
      + (f.depth > 0 ? '<span class="dsch-dot">.</span>' : '')
      + `${DK.esc(f.name)}</span>`;
    const typeHtml = `<span class="dsch-type">${DK.esc(f.type)}</span>`;
    const pillsHtml = f.flags.map(fl => `<span class="dsch-pill ${pillClass(fl)}">${DK.esc(fl)}</span>`).join('')
      + (f.default !== null ? `<span class="dsch-pill p-def">=${DK.esc(f.default)}</span>` : '');
    const refTarget = f.ref ? (f.ref.column ? `${f.ref.table}.${f.ref.column}` : f.ref.table) : '';
    const refHtml = f.ref
      ? `<button type="button" class="dsch-ref" data-ref-table="${DK.esc(f.ref.table)}" data-ref-col="${DK.esc(f.ref.column)}" title="Jump to ${DK.esc(refTarget)}">${ICO_ARROW}<span>${DK.esc(refTarget)}</span></button>`
      : '';
    const descHtml = f.description ? `<span class="dsch-desc">${DK.esc(f.description)}</span>` : '';
    const isPk = f.flags.includes('PK');

    return `<div class="dsch-row${f.depth > 0 ? ' is-nested' : ''}${isPk ? ' is-pk' : ''}" data-col="${DK.esc(f.fullName)}" data-leaf="${DK.esc(f.name)}"${indentStyle}>`
      + `<div class="dsch-c-name">${nameHtml}</div>`
      + `<div class="dsch-c-type">${typeHtml}</div>`
      + `<div class="dsch-c-meta">${pillsHtml}${refHtml}</div>`
      + `<div class="dsch-c-desc">${descHtml}</div>`
      + `</div>`;
  }

  // ---------- Cross-Schema Reference Highlighting ----------
  function clearHighlights() {
    document.querySelectorAll('.dsch-ref-card, .dsch-ref-row, .dsch-ref-src').forEach(el => {
      el.classList.remove('dsch-ref-card', 'dsch-ref-row', 'dsch-ref-src');
    });
  }

  function findTargetSchema(tableName) {
    const low = String(tableName || '').toLowerCase();
    return [...document.querySelectorAll('dk-schema, doc-schema')].find(
      el => (el.dataset.schema || '').toLowerCase() === low
    ) || null;
  }

  function highlightForward(refBtn) {
    clearHighlights();
    const table = refBtn.dataset.refTable;
    const col = refBtn.dataset.refCol;
    const targetCard = findTargetSchema(table);
    if (!targetCard) return null;
    refBtn.closest('.dsch-row')?.classList.add('dsch-ref-src');
    targetCard.classList.add('dsch-ref-card');
    let targetRow = null;
    if (col) {
      const lowCol = col.toLowerCase();
      targetRow = [...targetCard.querySelectorAll('.dsch-row')].find(
        r => (r.dataset.col || '').toLowerCase() === lowCol || (r.dataset.leaf || '').toLowerCase() === lowCol
      );
      if (targetRow) targetRow.classList.add('dsch-ref-row');
    }
    return targetRow || targetCard;
  }

  function highlightReverse(schemaName, colName) {
    if (!schemaName || !colName) return;
    clearHighlights();
    const lowTable = schemaName.toLowerCase();
    const lowCol = colName.toLowerCase();
    document.querySelectorAll('.dsch-ref').forEach(btn => {
      if ((btn.dataset.refTable || '').toLowerCase() === lowTable && (!btn.dataset.refCol || btn.dataset.refCol.toLowerCase() === lowCol)) {
        btn.closest('dk-schema, doc-schema')?.classList.add('dsch-ref-card');
        btn.closest('.dsch-row')?.classList.add('dsch-ref-row');
      }
    });
  }

  class DkSchema extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let raw = '';
      try { raw = DK.payload(this).text; } catch (e) { return DK.fail(this, `dk-schema: ${e.message}`); }
      this._raw = raw;

      const parsed = parseSchemaDSL(raw);
      const name = this.getAttribute('name') || parsed.name || 'schema';
      const badge = this.getAttribute('badge') || parsed.badge || '';
      const caption = this.getAttribute('caption') || '';
      if (!parsed.fields.length) return DK.fail(this, 'dk-schema: needs at least one field line');

      this._parsed = { ...parsed, name, badge };
      this.dataset.schema = name;

      const all = flattenFields(parsed.fields);
      const head = `<div class="dsch-head">`
        + `<div class="dsch-title">${ICO_TABLE}<code class="dsch-tname">${DK.esc(name)}</code>`
        + (badge ? `<span class="dsch-badge">${DK.esc(badge)}</span>` : '')
        + `</div>`
        + `<div class="dsch-hmeta"><span class="dsch-count">${all.length} ${all.length === 1 ? 'field' : 'fields'}</span>`
        + DK.button('copy', 'copy', DK.t('copy'), { iconOnly: true, sm: true })
        + `</div></div>`;

      const rowsHtml = all.map(renderFieldRow).join('');
      const capHtml = caption ? `<div class="dsch-cap">${DK.esc(caption)}</div>` : '';

      this.innerHTML = `<div class="dsch-card">${head}<div class="dsch-list">${rowsHtml}</div>${capHtml}</div>`;

      // Interactions: copy, hover/focus FK highlight, click-to-jump
      this.addEventListener('click', async e => {
        if (e.target.closest('[data-a="copy"]')) {
          const ok = await DK.copy(raw);
          DK.toast(ok ? DK.t('copied', { what: name }) : DK.t('copyFailed'));
          return;
        }
        const refBtn = e.target.closest('.dsch-ref');
        if (refBtn) {
          const target = highlightForward(refBtn);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.classList.add('dsch-flash');
            setTimeout(() => target.classList.remove('dsch-flash'), 900);
          }
        }
      });

      this.addEventListener('pointerover', e => {
        const refBtn = e.target.closest('.dsch-ref');
        if (refBtn) { highlightForward(refBtn); return; }
        const pkRow = e.target.closest('.dsch-row.is-pk');
        if (pkRow) highlightReverse(name, pkRow.dataset.leaf);
      });
      this.addEventListener('pointerout', e => {
        if (e.target.closest('.dsch-ref, .dsch-row.is-pk')) clearHighlights();
      });
      this.addEventListener('focusin', e => {
        const refBtn = e.target.closest('.dsch-ref');
        if (refBtn) highlightForward(refBtn);
      });
      this.addEventListener('focusout', e => {
        if (e.target.closest('.dsch-ref')) clearHighlights();
      });
    }
  }

  DK.parseSchemaDSL = parseSchemaDSL;
  DK.define('dk-schema', DkSchema, 'doc-schema');
})();
