/* dk-api — compact interactive HTTP endpoint contract card with Copy cURL/fetch and optional Try panel.
   <dk-api [method="POST"] [path="/v1/orders"] [summary="Create order"] [auth="Bearer"] [try="https://api.example.com"]>
     <script type="text/plain">
       POST /v1/orders  "Create order"  auth=Bearer  try="https://api.example.com"
       header Idempotency-Key  string!  Unique retry key
       body   items[]          object!  Cart items
         .sku                  string!  Product SKU
         .qty                  int=1    Quantity
       res 201 { "id": "ord_981", "status": "PAID" }
       res 409 { "error": "idempotency_conflict" }
     </script>
   </dk-api>
   In Markdown: ```api fence. Supports header/path/query/cookie/body params, string!/int=1 types, nested .field rows,
   status response tabs, 1-click Copy cURL/fetch() switcher, and optional native fetch() Try panel. Reuses hljs. */
(() => {
  const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
  const SECTION_MAP = {
    path: 'path', param: 'path',
    header: 'header', hdr: 'header',
    query: 'query', qs: 'query',
    cookie: 'cookie',
    body: 'body', form: 'body', field: 'body',
  };
  const SECTION_ORDER = ['path', 'header', 'query', 'cookie', 'body'];
  const SECTION_LABELS = { path: 'Path', header: 'Headers', query: 'Query', cookie: 'Cookies', body: 'Body' };

  const SVG_LOCK = '<svg class="dapi-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  const SVG_PLAY = '<svg class="dapi-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>';

  // ---------- Pure DSL Parser (exported as DK.parseApiDSL) ----------
  function parseHeaderAttrs(str) {
    const out = { summary: '', auth: '', tryUrl: '', base: '', deprecated: false };
    let rest = String(str || '').trim();
    // Extract leading quoted summary if present (not preceded by =)
    const qm = rest.match(/^(?:"([^"]*)"|'([^']*)')/);
    if (qm) {
      out.summary = qm[1] ?? qm[2] ?? '';
      rest = rest.slice(qm[0].length).trim();
    }
    const re = /([a-z][a-z0-9-]*)=(?:"([^"]*)"|'([^']*)'|(\S+))|(\bdeprecated\b|\btry\b)/gi;
    let m;
    while ((m = re.exec(rest))) {
      if (m[1]) {
        const k = m[1].toLowerCase();
        const v = m[2] ?? m[3] ?? m[4] ?? '';
        if (k === 'auth') out.auth = v;
        else if (k === 'try') out.tryUrl = v;
        else if (k === 'base') out.base = v;
        else if (k === 'summary' || k === 'title') out.summary = v;
      } else if (m[5]) {
        const flag = m[5].toLowerCase();
        if (flag === 'deprecated') out.deprecated = true;
        else if (flag === 'try' && !out.tryUrl) out.tryUrl = 'true';
      }
    }
    return out;
  }

  function parseTypeSpec(rawToken) {
    let s = String(rawToken || 'any').trim();
    let required = false;
    let defVal = null;

    // Extract default value (=...) while keeping trailing ! or ?
    const eqIdx = s.indexOf('=');
    if (eqIdx > 0) {
      let after = s.slice(eqIdx + 1);
      if (after.endsWith('!')) { required = true; after = after.slice(0, -1); }
      else if (after.endsWith('?')) { after = after.slice(0, -1); }
      defVal = after.replace(/^["']|["']$/g, '');
      s = s.slice(0, eqIdx);
    }
    if (s.endsWith('!')) { required = true; s = s.slice(0, -1); }
    else if (s.endsWith('?')) { required = false; s = s.slice(0, -1); }

    return { type: s || 'any', required, default: defVal };
  }

  function splitParamTokens(line) {
    // Splits tokens while keeping parentheses/quotes intact (e.g. enum(a|b)=a or string="foo bar")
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

  function braceDelta(str) {
    let delta = 0, inStr = false, esc = false;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (esc) { esc = false; continue; }
      if (c === '\\' && inStr) { esc = true; continue; }
      if (c === '"') { inStr = !inStr; continue; }
      if (!inStr) {
        if (c === '{' || c === '[') delta++;
        else if (c === '}' || c === ']') delta--;
      }
    }
    return delta;
  }

  function parseApiDSL(text) {
    const res = {
      method: 'GET',
      path: '/',
      summary: '',
      auth: '',
      tryUrl: '',
      deprecated: false,
      params: { path: [], header: [], query: [], cookie: [], body: [] },
      allParams: [],
      exampleBody: null,
      responses: [],
    };

    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    const stack = []; // [{ indent, param }]
    let curSection = 'body';
    let i = 0;

    while (i < lines.length) {
      const raw = lines[i];
      const indent = raw.replace(/\t/g, '  ').match(/^\s*/)[0].length;
      const line = raw.trim();
      i++;
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;

      // 1. Endpoint line: POST /v1/orders "Create order" auth=Bearer try="..."
      const em = line.match(/^([A-Za-z]+)\s+(\S+)(.*)$/);
      if (em && METHODS.has(em[1].toUpperCase()) && (em[2].startsWith('/') || /^https?:\/\//i.test(em[2]))) {
        res.method = em[1].toUpperCase();
        res.path = em[2];
        const attrs = parseHeaderAttrs(em[3]);
        if (attrs.summary) res.summary = attrs.summary;
        if (attrs.auth) res.auth = attrs.auth;
        if (attrs.tryUrl) res.tryUrl = attrs.tryUrl;
        else if (attrs.base) res.tryUrl = attrs.base;
        if (attrs.deprecated) res.deprecated = true;
        continue;
      }

      // 2. Response line: res 201 ["Created"] { ... } (supports single-line & multi-line JSON)
      const rm = line.match(/^res(?:ponse)?\s+(\d{3})(?:\s+(?:"([^"]*)"|'([^']*)'))?(?:\s+(.*))?$/i);
      if (rm) {
        const status = parseInt(rm[1], 10);
        const label = rm[2] ?? rm[3] ?? '';
        let bodyParts = [];
        let firstBody = (rm[4] || '').trim();
        if (firstBody) {
          bodyParts.push(firstBody);
          let depth = braceDelta(firstBody);
          while (depth > 0 && i < lines.length) {
            const nextRaw = lines[i++];
            bodyParts.push(nextRaw);
            depth += braceDelta(nextRaw);
          }
        } else {
          // Check if next non-empty indented line starts a JSON body
          let j = i;
          while (j < lines.length && !lines[j].trim()) j++;
          if (j < lines.length && /^[{[]/.test(lines[j].trim())) {
            let depth = 0;
            i = j;
            while (i < lines.length) {
              const nextRaw = lines[i++];
              bodyParts.push(nextRaw);
              depth += braceDelta(nextRaw);
              if (depth <= 0) break;
            }
          }
        }
        const rawBody = bodyParts.join('\n').trim();
        res.responses.push({ status, label, body: rawBody });
        stack.length = 0;
        continue;
      }

      // 3. Explicit request example block: req { ... } or example { ... }
      const reqm = line.match(/^(?:req|example)\s*([{\[].*)?$/i);
      if (reqm && (reqm[1] || (i < lines.length && /^\s*[{[]/.test(lines[i])))) {
        const parts = [];
        let depth = 0;
        if (reqm[1]) {
          parts.push(reqm[1].trim());
          depth = braceDelta(reqm[1]);
        } else {
          const first = lines[i++];
          parts.push(first);
          depth = braceDelta(first);
        }
        while (depth > 0 && i < lines.length) {
          const nextRaw = lines[i++];
          parts.push(nextRaw);
          depth += braceDelta(nextRaw);
        }
        res.exampleBody = parts.join('\n').trim();
        continue;
      }

      // 4. Nested field line: .sku string! Product SKU  (or ..nested)
      if (line.startsWith('.')) {
        const dotCount = line.match(/^\.+/)[0].length;
        const cleanLine = line.slice(dotCount);
        const toks = splitParamTokens(cleanLine);
        if (!toks.length) continue;
        const name = toks[0];
        const typeSpec = toks.length >= 2 ? parseTypeSpec(toks[1]) : { type: 'any', required: false, default: null };
        const desc = toks.slice(2).join(' ');
        // Pop stack to find appropriate parent
        while (stack.length > 1) {
          const top = stack[stack.length - 1];
          if (dotCount > 1 ? stack.length >= dotCount : top.indent >= indent) stack.pop();
          else break;
        }
        const parent = stack[stack.length - 1]?.param || null;
        const section = parent ? parent.in : curSection;
        const param = {
          in: section,
          name,
          fullName: parent ? `${parent.fullName}.${name}` : name,
          type: typeSpec.type,
          required: typeSpec.required,
          default: typeSpec.default,
          description: desc,
          depth: parent ? parent.depth + 1 : 1,
          children: [],
        };
        if (parent) {
          parent.children.push(param);
        } else {
          res.params[section].push(param);
          res.allParams.push(param);
        }
        stack.push({ indent, param });
        continue;
      }

      // 5. Top-level parameter line: header|path|query|cookie|body <name> <type> [description]
      const firstWord = line.split(/\s+/, 1)[0].toLowerCase();
      if (firstWord in SECTION_MAP) {
        const section = SECTION_MAP[firstWord];
        curSection = section;
        const afterSec = line.slice(firstWord.length).trim();
        const toks = splitParamTokens(afterSec);
        if (!toks.length) continue;
        const name = toks[0];
        const typeSpec = toks.length >= 2 ? parseTypeSpec(toks[1]) : { type: 'string', required: false, default: null };
        const desc = toks.slice(2).join(' ');
        const param = {
          in: section,
          name,
          fullName: name,
          type: typeSpec.type,
          required: typeSpec.required || section === 'path',
          default: typeSpec.default,
          description: desc,
          depth: 0,
          children: [],
        };
        res.params[section].push(param);
        res.allParams.push(param);
        stack.length = 0;
        stack.push({ indent, param });
      }
    }

    return res;
  }

  // ---------- Sample Payload, cURL & fetch() Generators ----------
  function sampleValue(param) {
    if (param.default !== null && param.default !== undefined && param.default !== '') {
      const d = param.default;
      if (d === 'true') return true;
      if (d === 'false') return false;
      if (d === 'null') return null;
      if (/^-?\d+(?:\.\d+)?$/.test(d)) return Number(d);
      return d;
    }
    const isArr = param.name.endsWith('[]') || param.type.endsWith('[]') || param.type.toLowerCase() === 'array';
    if (param.children && param.children.length) {
      const obj = {};
      for (const c of param.children) obj[c.name.replace(/\[\]$/, '')] = sampleValue(c);
      return isArr ? [obj] : obj;
    }
    const base = param.type.replace(/\[\]$/, '').toLowerCase();
    let v;
    if (/^(int|integer|long|short|number|float|double|decimal)/.test(base)) v = 1;
    else if (/^bool/.test(base)) v = true;
    else if (base === 'uuid') v = '0195a8f0-1234-7000-8000-000000000001';
    else if (base === 'email') v = 'user@example.com';
    else if (base === 'date') v = '2026-01-15';
    else if (base === 'datetime' || base === 'timestamp' || base === 'timestamptz') v = '2026-01-15T09:30:00Z';
    else if (base === 'object' || base === 'json' || base === 'jsonb') v = {};
    else if (base.startsWith('enum(')) {
      const first = base.slice(5, -1).split(/[|,]/)[0]?.trim().replace(/^["']|["']$/g, '');
      v = first || 'value';
    } else v = `<${param.name.replace(/\[\]$/, '')}>`;
    return isArr ? [v] : v;
  }

  function buildSampleBody(spec) {
    if (spec.exampleBody) return formatJson(spec.exampleBody);
    const body = spec.params.body || [];
    if (!body.length) return '';
    const obj = {};
    for (const p of body) obj[p.name.replace(/\[\]$/, '')] = sampleValue(p);
    return JSON.stringify(obj, null, 2);
  }

  function buildUrl(spec) {
    const base = spec.tryUrl && spec.tryUrl !== 'true'
      ? spec.tryUrl.replace(/\/+$/, '')
      : (/^https?:\/\//i.test(spec.path) ? '' : 'https://api.example.com');
    const p = /^https?:\/\//i.test(spec.path) ? spec.path : (spec.path.startsWith('/') ? spec.path : `/${spec.path}`);
    const q = (spec.params.query || []).map(x => `${encodeURIComponent(x.name)}=${encodeURIComponent(x.default ?? sampleValue(x))}`);
    return `${base}${p}${q.length ? `?${q.join('&')}` : ''}`;
  }

  function buildHeaders(spec, hasBody) {
    const hdrs = [];
    if (spec.auth) {
      const a = spec.auth.trim();
      if (/^bearer$/i.test(a)) hdrs.push(['Authorization', 'Bearer <token>']);
      else if (/^basic$/i.test(a)) hdrs.push(['Authorization', 'Basic <credentials>']);
      else if (/^apikey$/i.test(a)) hdrs.push(['X-API-Key', '<api-key>']);
      else if (a.includes(':')) {
        const idx = a.indexOf(':');
        hdrs.push([a.slice(0, idx).trim(), a.slice(idx + 1).trim()]);
      } else hdrs.push(['Authorization', `${a} <token>`]);
    }
    if (hasBody) hdrs.push(['Content-Type', 'application/json']);
    for (const h of spec.params.header || []) {
      hdrs.push([h.name, h.default ?? `<${h.type}>`]);
    }
    return hdrs;
  }

  function buildCurl(spec) {
    const body = buildSampleBody(spec);
    const hdrs = buildHeaders(spec, Boolean(body));
    const url = buildUrl(spec);
    const lines = [`curl -X ${spec.method} "${url}"`];
    for (const [k, v] of hdrs) lines.push(`  -H "${k}: ${v}"`);
    if (body) lines.push(`  -d '${body.replace(/'/g, "'\\''")}'`);
    return lines.join(' \\\n');
  }

  function buildFetch(spec) {
    const body = buildSampleBody(spec);
    const hdrs = buildHeaders(spec, Boolean(body));
    const url = buildUrl(spec);
    const opts = [`  method: '${spec.method}',`];
    if (hdrs.length) {
      opts.push('  headers: {');
      for (const [k, v] of hdrs) opts.push(`    '${k}': '${v}',`);
      opts.push('  },');
    }
    if (body) {
      const indented = body.split('\n').map((l, i) => (i ? `  ${l}` : l)).join('\n');
      opts.push(`  body: JSON.stringify(${indented}),`);
    }
    return `const res = await fetch('${url}', {\n${opts.join('\n')}\n});\nconst data = await res.json();`;
  }

  function formatJson(raw) {
    if (!raw) return '';
    try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; }
  }

  function statusTone(code) {
    if (code >= 200 && code < 300) return 'ok';
    if (code >= 300 && code < 400) return 'info';
    if (code >= 400 && code < 500) return 'warn';
    if (code >= 500) return 'bad';
    return 'muted';
  }

  function formatPathHtml(path) {
    return DK.esc(path).replace(/(\{[^}]+\}|:[A-Za-z_][\w-]*)/g, '<span class="dapi-pparam">$1</span>');
  }

  function renderParamRow(p) {
    const nameHtml = `<span class="dapi-name">${p.depth > 0 ? '<span class="dapi-dot">.</span>' : ''}${DK.esc(p.name)}</span>`;
    const typeHtml = `<span class="dapi-type">${DK.esc(p.type)}</span>`;
    const reqHtml = p.required ? '<span class="dapi-pill is-req">req</span>' : '';
    const defHtml = p.default !== null ? `<span class="dapi-pill is-def">=${DK.esc(p.default)}</span>` : '';
    const descHtml = p.description ? `<span class="dapi-desc">${DK.esc(p.description)}</span>` : '';
    const rowInner = `<div class="dapi-prow">${nameHtml}${typeHtml}${reqHtml}${defHtml}${descHtml}</div>`;
    if (p.children && p.children.length) {
      return `<details class="dapi-nested" open><summary class="dapi-nsum">${rowInner}</summary>`
        + `<div class="dapi-nlist">${p.children.map(renderParamRow).join('')}</div></details>`;
    }
    return rowInner;
  }

  class DkApi extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      let raw = '';
      try { raw = DK.payload(this).text; } catch (e) { return DK.fail(this, `dk-api: ${e.message}`); }
      this._raw = raw;

      const spec = parseApiDSL(raw);
      // Allow HTML attributes to override or supplement DSL
      if (this.getAttribute('method')) spec.method = this.getAttribute('method').toUpperCase();
      if (this.getAttribute('path')) spec.path = this.getAttribute('path');
      if (this.getAttribute('summary')) spec.summary = this.getAttribute('summary');
      if (this.getAttribute('auth')) spec.auth = this.getAttribute('auth');
      if (this.getAttribute('try')) spec.tryUrl = this.getAttribute('try');
      else if (this.hasAttribute('try') && !spec.tryUrl) spec.tryUrl = 'true';
      if (this.hasAttribute('deprecated')) spec.deprecated = true;

      this._spec = spec;
      this._copyMode = 'curl';
      this._render();
    }

    _render() {
      const spec = this._spec;
      const curlText = buildCurl(spec);
      const fetchText = buildFetch(spec);
      const sampleBody = buildSampleBody(spec);
      const hasParams = SECTION_ORDER.some(s => spec.params[s].length > 0);
      const hasResponses = spec.responses.length > 0;
      const canTry = Boolean(spec.tryUrl);

      // Header bar
      const head = `<div class="dapi-head">`
        + `<div class="dapi-ep">`
        + `<span class="dapi-method m-${DK.esc(spec.method.toLowerCase())}">${DK.esc(spec.method)}</span>`
        + `<code class="dapi-path">${formatPathHtml(spec.path)}</code>`
        + (spec.summary ? `<span class="dapi-summary">${DK.esc(spec.summary)}</span>` : '')
        + (spec.deprecated ? '<span class="dapi-pill is-bad">deprecated</span>' : '')
        + `</div>`
        + `<div class="dapi-actions">`
        + (spec.auth ? `<span class="dapi-auth" title="Authentication">${SVG_LOCK}<span>${DK.esc(spec.auth)}</span></span>` : '')
        + `<div class="dapi-seg" role="group" aria-label="Snippet format">`
        + `<button type="button" class="dapi-seg-btn on" data-fmt="curl" aria-pressed="true">cURL</button>`
        + `<button type="button" class="dapi-seg-btn" data-fmt="fetch" aria-pressed="false">fetch</button>`
        + `</div>`
        + DK.button('copy-req', 'copy', DK.t('copy'), { sm: true, cls: 'dapi-copy-btn' })
        + (canTry ? `<button type="button" class="dk-btn sm dapi-try-btn" data-a="toggle-try" aria-expanded="false">${SVG_PLAY}<span>Try</span></button>` : '')
        + `</div></div>`;

      // Left column: parameters
      const leftHtml = hasParams
        ? `<div class="dapi-col dapi-req">` + SECTION_ORDER.filter(s => spec.params[s].length).map(s =>
            `<div class="dapi-sec"><div class="dapi-sec-lbl">${SECTION_LABELS[s]}</div>`
            + `<div class="dapi-plist">${spec.params[s].map(renderParamRow).join('')}</div></div>`
          ).join('') + `</div>`
        : '';

      // Right column: response tabs + request snippet tab
      const tabs = [];
      spec.responses.forEach((r, idx) => {
        tabs.push({
          id: `res-${idx}`,
          label: r.label ? `${r.status} ${r.label}` : String(r.status),
          tone: statusTone(r.status),
          lang: r.body ? 'json' : 'text',
          code: r.body ? formatJson(r.body) : `HTTP ${r.status}${r.label ? ` ${r.label}` : ''} (empty body)`,
        });
      });
      tabs.push({ id: 'req-curl', label: 'cURL', tone: 'muted', lang: 'bash', code: curlText });
      tabs.push({ id: 'req-fetch', label: 'fetch', tone: 'muted', lang: 'javascript', code: fetchText });

      const rightHtml = `<div class="dapi-col dapi-res">`
        + `<div class="dapi-rtabs" role="tablist" aria-label="Response and request examples">`
        + tabs.map((tb, idx) =>
            `<button type="button" class="dapi-rtab${idx === 0 ? ' on' : ''}" role="tab" aria-selected="${idx === 0}" tabindex="${idx === 0 ? 0 : -1}" data-tab="${idx}">`
            + (tb.id.startsWith('res-') ? `<i class="dapi-dot-s t-${tb.tone}" aria-hidden="true"></i>` : '')
            + `<span>${DK.esc(tb.label)}</span></button>`
          ).join('')
        + `<span class="dapi-sp"></span>`
        + DK.button('copy-tab', 'copy', DK.t('copy'), { iconOnly: true, sm: true, cls: 'dapi-tab-copy' })
        + `</div>`
        + `<div class="dapi-codewrap" role="tabpanel"><pre class="dapi-pre"><code class="dapi-code"></code></pre></div>`
        + `</div>`;

      // Try panel (native fetch)
      const tryHeaders = buildHeaders(spec, Boolean(sampleBody));
      const tryHtml = canTry
        ? `<div class="dapi-try" hidden>`
          + `<div class="dapi-try-bar">`
          + `<span class="dapi-method m-${DK.esc(spec.method.toLowerCase())}">${DK.esc(spec.method)}</span>`
          + `<input type="url" class="dapi-try-url" value="${DK.esc(buildUrl(spec))}" aria-label="Request URL" spellcheck="false">`
          + `<button type="button" class="dk-btn sm primary" data-a="send-try">Send</button>`
          + `</div>`
          + (tryHeaders.length
            ? `<div class="dapi-try-hdrs">` + tryHeaders.map(([k, v], idx) =>
                `<label class="dapi-try-hrow"><span class="dapi-try-hk">${DK.esc(k)}</span>`
                + `<input type="text" class="dapi-try-hv" data-hidx="${idx}" data-hkey="${DK.esc(k)}" value="${DK.esc(v)}" spellcheck="false"></label>`
              ).join('') + `</div>`
            : '')
          + (['POST', 'PUT', 'PATCH'].includes(spec.method) || sampleBody
            ? `<div class="dapi-try-body"><div class="dapi-sec-lbl">Request Body</div>`
              + `<textarea class="dapi-try-ta" rows="4" spellcheck="false">${DK.esc(sampleBody || '{}')}</textarea></div>`
            : '')
          + `<div class="dapi-try-out" hidden></div>`
          + `</div>`
        : '';

      const singleCol = !hasParams;
      this.innerHTML = `<div class="dapi-card">${head}`
        + `<div class="dapi-grid${singleCol ? ' is-single' : ''}">${leftHtml}${rightHtml}</div>`
        + `${tryHtml}</div>`;

      const codeEl = this.querySelector('.dapi-pre code');
      let activeTab = 0;

      const rtabBtns = [...this.querySelectorAll('.dapi-rtab')];
      const showTab = async idx => {
        activeTab = idx;
        const tb = tabs[idx];
        if (!tb) return;
        rtabBtns.forEach((b, k) => {
          b.classList.toggle('on', k === idx);
          b.setAttribute('aria-selected', String(k === idx));
          b.tabIndex = k === idx ? 0 : -1;
        });
        codeEl.textContent = tb.code;
        if (tb.lang && tb.lang !== 'text') {
          try {
            const [known] = await Promise.all([DK.hljsLang(tb.lang), DK.hljsTheme()]);
            if (known && activeTab === idx) {
              codeEl.innerHTML = hljs.highlight(tb.code, { language: tb.lang, ignoreIllegals: true }).value;
            }
          } catch {}
        }
      };
      showTab(0);

      // Keyboard navigation for response/code tablist (ArrowLeft, ArrowRight, Home, End)
      this.querySelector('.dapi-rtabs')?.addEventListener('keydown', e => {
        if (!e.target.closest('.dapi-rtab') || !rtabBtns.length) return;
        let next = null;
        if (e.key === 'ArrowRight') next = (activeTab + 1) % rtabBtns.length;
        else if (e.key === 'ArrowLeft') next = (activeTab - 1 + rtabBtns.length) % rtabBtns.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = rtabBtns.length - 1;
        if (next === null) return;
        e.preventDefault();
        showTab(next);
        rtabBtns[next].focus();
      });

      // Events
      this.addEventListener('click', async e => {
        const seg = e.target.closest('.dapi-seg-btn');
        if (seg) {
          this._copyMode = seg.dataset.fmt;
          this.querySelectorAll('.dapi-seg-btn').forEach(b => {
            const on = b === seg;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
          });
          // Also jump right-side tab if user is currently viewing cURL/fetch
          const curId = tabs[activeTab]?.id || '';
          if (curId.startsWith('req-')) {
            const targetIdx = tabs.findIndex(t => t.id === `req-${this._copyMode}`);
            if (targetIdx >= 0) showTab(targetIdx);
          }
          return;
        }

        const rtab = e.target.closest('.dapi-rtab');
        if (rtab) { showTab(+rtab.dataset.tab); return; }

        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'copy-req') {
          const txt = this._copyMode === 'fetch' ? fetchText : curlText;
          const ok = await DK.copy(txt);
          DK.toast(ok ? DK.t('copied', { what: this._copyMode === 'fetch' ? 'fetch()' : 'cURL' }) : DK.t('copyFailed'));
        } else if (act === 'copy-tab') {
          const tb = tabs[activeTab];
          if (!tb) return;
          const ok = await DK.copy(tb.code);
          DK.toast(ok ? DK.t('copied', { what: tb.label }) : DK.t('copyFailed'));
        } else if (act === 'toggle-try') {
          const panel = this.querySelector('.dapi-try');
          const btn = this.querySelector('.dapi-try-btn');
          if (!panel) return;
          const open = panel.hidden;
          panel.hidden = !open;
          btn?.setAttribute('aria-expanded', String(open));
          btn?.setAttribute('aria-pressed', String(open));
        } else if (act === 'send-try') {
          await this._runTry();
        }
      });
    }

    async _runTry() {
      const spec = this._spec;
      const url = this.querySelector('.dapi-try-url')?.value.trim();
      const out = this.querySelector('.dapi-try-out');
      const sendBtn = this.querySelector('[data-a="send-try"]');
      if (!url || !out) return;

      const headers = {};
      this.querySelectorAll('.dapi-try-hv').forEach(inp => {
        const k = inp.dataset.hkey;
        const v = inp.value.trim();
        if (k && v) headers[k] = v;
      });
      const ta = this.querySelector('.dapi-try-ta');
      const init = { method: spec.method, headers };
      if (ta && !['GET', 'HEAD'].includes(spec.method)) init.body = ta.value;

      out.hidden = false;
      out.innerHTML = '<div class="dapi-try-meta">Sending request…</div>';
      if (sendBtn) sendBtn.disabled = true;

      const t0 = performance.now();
      try {
        const resp = await fetch(url, init);
        const ms = Math.round(performance.now() - t0);
        const text = await resp.text();
        let pretty = text;
        let isJson = false;
        try { pretty = JSON.stringify(JSON.parse(text), null, 2); isJson = true; } catch {}
        const tone = statusTone(resp.status);
        out.innerHTML = `<div class="dapi-try-meta"><span class="dapi-pill is-${tone}">${resp.status} ${DK.esc(resp.statusText || '')}</span>`
          + `<span class="dapi-try-ms">${ms} ms</span></div>`
          + `<pre class="dapi-pre dapi-try-pre"><code class="dapi-code">${DK.esc(pretty || '(empty body)')}</code></pre>`;
        if (isJson) {
          try {
            const [known] = await Promise.all([DK.hljsLang('json'), DK.hljsTheme()]);
            if (known) out.querySelector('code').innerHTML = hljs.highlight(pretty, { language: 'json', ignoreIllegals: true }).value;
          } catch {}
        }
      } catch (err) {
        const ms = Math.round(performance.now() - t0);
        out.innerHTML = `<div class="dapi-try-meta"><span class="dapi-pill is-bad">Error</span><span class="dapi-try-ms">${ms} ms</span></div>`
          + `<div class="dapi-try-err">${DK.esc(err.message || 'Network or CORS error')}</div>`;
      } finally {
        if (sendBtn) sendBtn.disabled = false;
      }
    }
  }

  DK.parseApiDSL = parseApiDSL;
  DK.define('dk-api', DkApi, 'doc-api');
})();
