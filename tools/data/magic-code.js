/* vz-magic-code — animated token-by-token code evolution (Shiki Magic Move style, powered by existing hljs).
   <vz-magic-code lang="js" title="OrderService.js">
     <script type="text/plain">
       --- 1. Sync call | Risk: slow webhook holds DB lock
       async function place(cart) {
         const order = await db.insert(cart);
         await fraudApi.check(order);
         return order;
       }
       --- 2. Transactional outbox | Safe: atomic commit + async relay
       async function place(cart, key) {
         return db.tx(async (tx) => {
           const order = await tx.insert(cart, { key });
           await tx.outbox.enqueue('order.created', order.id);
           return order;
         });
       }
     </script>
   </vz-magic-code>
   In Markdown: ```magic-code js title="OrderService.js". Zero extra vendor bytes; smooth FLIP token morphing. */
(() => {
  function parseMagicCodeDSL(raw) {
    const steps = [];
    let cur = null;
    for (const line of String(raw || '').split('\n')) {
      const m = line.match(/^\s*---+\s*(.+?)\s*$/);
      if (m) {
        const [title, ...rest] = m[1].split('|').map(s => s.trim());
        cur = { title: title || `Step ${steps.length + 1}`, note: rest.join(' | '), code: [] };
        steps.push(cur);
      } else {
        if (!cur) { cur = { title: 'Step 1', note: '', code: [] }; steps.push(cur); }
        cur.code.push(line);
      }
    }
    return steps.map(s => ({
      title: s.title,
      note: s.note,
      code: VZ.dedent(s.code.join('\n')).replace(/^\n+|\n+$/g, ''),
    })).filter(s => s.code.length > 0);
  }

  // Split highlighted HTML into flat per-line token descriptors { text, cls, key }
  function tokenizeStep(code, lang) {
    let html = VZ.esc(code);
    if (window.hljs && lang && window.hljs.getLanguage(lang)) {
      try { html = window.hljs.highlight(code, { language: lang }).value; } catch {}
    } else if (window.hljs) {
      try { html = window.hljs.highlightAuto(code).value; } catch {}
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = html;

    const flat = [];
    const walk = (node, cls = '') => {
      if (node.nodeType === 3) {
        const parts = node.nodeValue.split(/(\n|[ \t]+|[A-Za-z0-9_$]+|.)/g).filter(Boolean);
        for (const p of parts) flat.push({ text: p, cls });
      } else if (node.nodeType === 1) {
        const nextCls = [cls, node.className].filter(Boolean).join(' ');
        for (const c of node.childNodes) walk(c, nextCls);
      }
    };
    walk(tmp);

    const lines = [[]];
    const counts = new Map();
    for (const tok of flat) {
      if (tok.text === '\n') { lines.push([]); continue; }
      const isWs = /^[ \t]+$/.test(tok.text);
      let key = '';
      if (!isWs) {
        const n = (counts.get(tok.text) || 0) + 1;
        counts.set(tok.text, n);
        key = `${tok.text}#${n}`;
      }
      lines[lines.length - 1].push({ text: tok.text, cls: tok.cls, key, isWs });
    }
    return lines;
  }

  class VzMagicCode extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const lang = (this.getAttribute('lang') || '').trim();
      const title = this.getAttribute('title') || '';

      let steps = [];
      const secEls = [...this.querySelectorAll(':scope > section[data-step]')];
      if (secEls.length) {
        steps = secEls.map((s, i) => ({
          title: s.getAttribute('data-step') || `Step ${i + 1}`,
          note: s.getAttribute('data-note') || '',
          code: VZ.dedent(s.textContent).replace(/^\n+|\n+$/g, ''),
        }));
      } else {
        steps = parseMagicCodeDSL(VZ.payload(this).text);
      }
      if (!steps.length) return VZ.fail(this, 'vz-magic-code: add at least one --- Step section');

      try {
        await Promise.all([VZ.hljsLang(lang), VZ.hljsTheme()]);
      } catch {}

      const head = document.createElement('div');
      head.className = 'vzmc-head';
      if (title) head.append(Object.assign(document.createElement('span'), { className: 'vzmc-title', textContent: title }));

      const tabs = document.createElement('div');
      tabs.className = 'vzmc-steps';
      tabs.setAttribute('role', 'tablist');
      const tabBtns = steps.map((s, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `vzmc-step${i === 0 ? ' on' : ''}`;
        b.textContent = s.title;
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(i === 0));
        b.addEventListener('click', () => { stopAuto(); show(i); });
        tabs.append(b);
        return b;
      });
      head.append(tabs, Object.assign(document.createElement('span'), { className: 'vzmc-sp' }));

      const nav = document.createElement('div');
      nav.className = 'vzmc-nav';
      nav.innerHTML = `<button type="button" class="vz-btn sm" data-a="prev" aria-label="Previous step">←</button>`
        + `<button type="button" class="vz-btn sm" data-a="play">Play</button>`
        + `<button type="button" class="vz-btn sm" data-a="next" aria-label="Next step">→</button>`
        + `<button type="button" class="vz-btn sm" data-a="copy">Copy</button>`;
      head.append(nav);

      const body = document.createElement('div');
      body.className = 'vzmc-body';
      const linesHost = document.createElement('div');
      linesHost.className = 'vzmc-lines';
      body.append(linesHost);

      const noteEl = document.createElement('div');
      noteEl.className = 'vzmc-note';
      noteEl.hidden = true;

      this.replaceChildren(head, body, noteEl);

      const tokenized = steps.map(s => tokenizeStep(s.code, lang));
      let curIdx = 0;
      let timer = 0;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

      const stopAuto = () => {
        if (timer) { clearInterval(timer); timer = 0; }
        const pb = nav.querySelector('[data-a="play"]');
        if (pb) pb.textContent = 'Play';
      };

      const show = (nextIdx, animate = true) => {
        const prevMap = new Map();
        const prevLineTexts = new Set();
        if (animate && !reduced) {
          linesHost.querySelectorAll('.vzmc-tok[data-k]').forEach(el => {
            prevMap.set(el.dataset.k, el.getBoundingClientRect());
          });
          linesHost.querySelectorAll('.vzmc-line').forEach(l => prevLineTexts.add(l.dataset.raw || ''));
        }

        curIdx = (nextIdx + steps.length) % steps.length;
        tabBtns.forEach((b, i) => {
          b.classList.toggle('on', i === curIdx);
          b.setAttribute('aria-selected', String(i === curIdx));
        });

        const frag = document.createDocumentFragment();
        const newTokens = [];
        const rawLines = steps[curIdx].code.split('\n');
        tokenized[curIdx].forEach((toks, li) => {
          const row = document.createElement('div');
          const rawLine = rawLines[li] || '';
          row.className = 'vzmc-line';
          row.dataset.raw = rawLine.trim();
          if (animate && prevLineTexts.size && rawLine.trim() && !prevLineTexts.has(rawLine.trim())) {
            row.classList.add('is-added');
          }
          row.append(Object.assign(document.createElement('span'), { className: 'vzmc-ln', textContent: String(li + 1) }));
          const holder = document.createElement('span');
          holder.className = 'vzmc-toks';
          for (const tk of toks) {
            const sp = document.createElement('span');
            sp.className = `vzmc-tok${tk.cls ? ' ' + tk.cls : ''}`;
            sp.textContent = tk.text;
            if (tk.key) {
              sp.dataset.k = tk.key;
              newTokens.push(sp);
            }
            holder.append(sp);
          }
          row.append(holder);
          frag.append(row);
        });
        linesHost.replaceChildren(frag);

        const note = steps[curIdx].note;
        noteEl.textContent = note;
        noteEl.hidden = !note;

        // Smooth FLIP morph animation for matching tokens
        if (animate && !reduced && prevMap.size) {
          const ease = 'cubic-bezier(0.22, 0.8, 0.26, 1)';
          for (const el of newTokens) {
            const prev = prevMap.get(el.dataset.k);
            if (prev) {
              const now = el.getBoundingClientRect();
              const dx = prev.left - now.left;
              const dy = prev.top - now.top;
              if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
                el.animate([
                  { transform: `translate(${dx}px, ${dy}px)` },
                  { transform: 'translate(0, 0)' },
                ], { duration: 420, easing: ease });
              }
            } else {
              el.classList.add('is-new');
              el.animate([
                { opacity: 0, transform: 'translateY(4px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ], { duration: 320, delay: 90, easing: ease, fill: 'both' });
            }
          }
        }
      };

      nav.addEventListener('click', async e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        if (a === 'prev') { stopAuto(); show(curIdx - 1); }
        else if (a === 'next') { stopAuto(); show(curIdx + 1); }
        else if (a === 'play') {
          if (timer) { stopAuto(); return; }
          e.target.textContent = 'Pause';
          show(curIdx + 1);
          timer = setInterval(() => show(curIdx + 1), 2200);
        } else if (a === 'copy') {
          await VZ.copy(steps[curIdx].code);
          VZ.toast('Copied step code');
        }
      });

      this._onTheme = () => { VZ.hljsTheme().catch(() => {}); };
      document.addEventListener('vz:theme', this._onTheme);
      this._stopAuto = stopAuto;
      show(0, false);
    }

    disconnectedCallback() {
      this._stopAuto?.();
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
    }
  }

  VZ.parseMagicCodeDSL = parseMagicCodeDSL;
  VZ.define('vz-magic-code', VzMagicCode);
})();
