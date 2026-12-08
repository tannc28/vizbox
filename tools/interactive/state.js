/* dk-state, dk-slider, dk-toggle, dk-select, dk-out — zero-JS reactive explorable explanations.
   <dk-state sleep="6" coffee="16" autoplay="true">
     <dk-slider bind="sleep" min="4" max="9" step="0.5" unit="h" label="Sleep / night"></dk-slider>
     <dk-toggle bind="autoplay" label="Autoplay on"></dk-toggle>
     <p>Status: <dk-out expr="sleep <= 6 ? 'Sleep debt' : 'Rested'" tone-expr="sleep <= 6 ? 'bad' : 'ok'"></dk-out></p>
   </dk-state>
   Safe recursive-descent expression evaluator (ZERO eval / new Function). Fires `dk:state` events so charts/SVGs can listen. */
(() => {
  // ---------- Safe Expression Evaluator (no eval/Function) ----------
  const FUNCS = {
    round: (x, d = 0) => { const k = 10 ** d; return Math.round(x * k) / k; },
    floor: Math.floor, ceil: Math.ceil, abs: Math.abs, min: Math.min, max: Math.max, pow: Math.pow, sqrt: Math.sqrt,
    clamp: (x, lo, hi) => Math.max(lo, Math.min(hi, x)),
  };

  function tokenize(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === "'" || ch === '"') {
        let s = ''; i++;
        while (i < src.length && src[i] !== ch) { if (src[i] === '\\' && i + 1 < src.length) { i++; s += src[i++]; } else s += src[i++]; }
        i++; out.push({ t: 'str', v: s }); continue;
      }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1] || ''))) {
        let n = ''; while (i < src.length && /[\d.]/.test(src[i])) n += src[i++];
        out.push({ t: 'num', v: parseFloat(n) }); continue;
      }
      if (/[a-zA-Z_$]/.test(ch)) {
        let id = ''; while (i < src.length && /[\w$-]/.test(src[i])) id += src[i++];
        out.push({ t: 'id', v: id }); continue;
      }
      const two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
      out.push({ t: 'op', v: ch }); i++;
    }
    return out;
  }

  function evalExpr(expr, scope = {}) {
    const toks = tokenize(String(expr || ''));
    let pos = 0;
    const peek = () => toks[pos];
    const eat = v => { if (peek()?.v === v) { pos++; return true; } return false; };

    const parseTernary = () => {
      const c = parseOr();
      if (eat('?')) { const a = parseTernary(); eat(':'); const b = parseTernary(); return c ? a : b; }
      return c;
    };
    const parseOr = () => { let l = parseAnd(); while (eat('||')) { const r = parseAnd(); l = l || r; } return l; };
    const parseAnd = () => { let l = parseEq(); while (eat('&&')) { const r = parseEq(); l = l && r; } return l; };
    const parseEq = () => {
      let l = parseRel();
      while (peek()?.v === '==' || peek()?.v === '!=') { const op = toks[pos++].v; const r = parseRel(); l = op === '==' ? l == r : l != r; }
      return l;
    };
    const parseRel = () => {
      let l = parseAdd();
      while (['<', '<=', '>', '>='].includes(peek()?.v)) {
        const op = toks[pos++].v; const r = parseAdd();
        l = op === '<' ? l < r : op === '<=' ? l <= r : op === '>' ? l > r : l >= r;
      }
      return l;
    };
    const parseAdd = () => {
      let l = parseMul();
      while (peek()?.v === '+' || peek()?.v === '-') { const op = toks[pos++].v; const r = parseMul(); l = op === '+' ? l + r : l - r; }
      return l;
    };
    const parseMul = () => {
      let l = parseUnary();
      while (['*', '/', '%'].includes(peek()?.v)) {
        const op = toks[pos++].v; const r = parseUnary();
        l = op === '*' ? l * r : op === '/' ? (r === 0 ? 0 : l / r) : l % r;
      }
      return l;
    };
    const parseUnary = () => {
      if (eat('!')) return !parseUnary();
      if (eat('-')) return -parseUnary();
      if (eat('+')) return +parseUnary();
      return parsePrimary();
    };
    const parsePrimary = () => {
      const tk = toks[pos];
      if (!tk) return '';
      if (tk.t === 'num' || tk.t === 'str') { pos++; return tk.v; }
      if (tk.t === 'id') {
        pos++;
        if (tk.v === 'true') return true;
        if (tk.v === 'false') return false;
        if (eat('(')) {
          const args = [];
          if (!eat(')')) { do { args.push(parseTernary()); } while (eat(',')); eat(')'); }
          return FUNCS[tk.v] ? FUNCS[tk.v](...args) : 0;
        }
        return tk.v in scope ? scope[tk.v] : 0;
      }
      if (eat('(')) { const v = parseTernary(); eat(')'); return v; }
      pos++; return '';
    };
    return parseTernary();
  }

  const parseVal = s => {
    if (s === 'true') return true;
    if (s === 'false') return false;
    const n = Number(s);
    return s !== '' && Number.isFinite(n) ? n : s;
  };

  class DkState extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this.values = {};
      for (const a of [...this.attributes]) {
        if (!['id', 'class', 'style'].includes(a.name)) this.values[a.name] = parseVal(a.value);
      }
      this._subs = new Set();
      requestAnimationFrame(() => this.notify());
    }
    get(k) { return this.values[k]; }
    set(k, v) {
      this.values[k] = v;
      this.notify(k);
    }
    subscribe(fn) { this._subs.add(fn); fn(this.values); return () => this._subs.delete(fn); }
    notify(changed) {
      this._subs.forEach(fn => fn(this.values, changed));
      this.dispatchEvent(new CustomEvent('dk:state', { detail: { values: { ...this.values }, changed }, bubbles: true }));
    }
  }

  const findState = el => el.closest('dk-state, doc-state');

  class DkSlider extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const key = this.getAttribute('bind') || this.getAttribute('name') || 'value';
      const label = this.getAttribute('label') || key;
      const min = this.getAttribute('min') ?? '0';
      const max = this.getAttribute('max') ?? '100';
      const step = this.getAttribute('step') ?? '1';
      const unit = this.getAttribute('unit') || '';
      const st = findState(this);
      const init = st?.get(key) ?? parseVal(this.getAttribute('value') ?? min);
      if (st && !(key in st.values)) st.values[key] = init;

      this.innerHTML = `<label class="dkst-ctrl"><span class="dkst-lbl">${DK.esc(label)}</span>`
        + `<input type="range" min="${DK.esc(min)}" max="${DK.esc(max)}" step="${DK.esc(step)}" value="${DK.esc(init)}">`
        + `<output class="dkst-val">${DK.esc(init)}${DK.esc(unit)}</output></label>`;
      const inp = this.querySelector('input'), out = this.querySelector('output');
      DK.rangeFill(inp);
      inp.addEventListener('input', () => {
        const v = Number(inp.value);
        out.textContent = `${v}${unit}`;
        DK.rangeFill(inp);
        st?.set(key, v);
      });
      this._unsub = st?.subscribe(vals => {
        if (key in vals && Number(inp.value) !== Number(vals[key])) {
          inp.value = vals[key]; out.textContent = `${vals[key]}${unit}`; DK.rangeFill(inp);
        }
      });
    }
    disconnectedCallback() { this._unsub?.(); }
  }

  class DkToggle extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const key = this.getAttribute('bind') || 'on';
      const label = this.getAttribute('label') || key;
      const st = findState(this);
      const init = !!(st?.get(key) ?? this.hasAttribute('checked'));
      if (st && !(key in st.values)) st.values[key] = init;

      this.innerHTML = `<label class="dkst-toggle"><input type="checkbox"${init ? ' checked' : ''}><span class="dkst-sw"></span><span>${DK.esc(label)}</span></label>`;
      const inp = this.querySelector('input');
      inp.addEventListener('change', () => st?.set(key, inp.checked));
      this._unsub = st?.subscribe(vals => { if (key in vals) inp.checked = !!vals[key]; });
    }
    disconnectedCallback() { this._unsub?.(); }
  }

  class DkSelect extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const key = this.getAttribute('bind') || 'choice';
      const label = this.getAttribute('label') || key;
      const opts = (this.getAttribute('options') || '').split('|').map(s => s.trim()).filter(Boolean);
      const st = findState(this);
      const init = st?.get(key) ?? opts[0] ?? '';
      if (st && !(key in st.values)) st.values[key] = init;

      this.innerHTML = `<label class="dkst-ctrl"><span class="dkst-lbl">${DK.esc(label)}</span><select>${opts.map(o => `<option value="${DK.esc(o)}"${String(o) === String(init) ? ' selected' : ''}>${DK.esc(o)}</option>`).join('')}</select></label>`;
      const sel = this.querySelector('select');
      sel.addEventListener('change', () => st?.set(key, parseVal(sel.value)));
      this._unsub = st?.subscribe(vals => { if (key in vals) sel.value = String(vals[key]); });
    }
    disconnectedCallback() { this._unsub?.(); }
  }

  class DkOut extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const expr = this.getAttribute('expr') || this.getAttribute('bind') || '';
      const toneExpr = this.getAttribute('tone-expr') || '';
      const unit = this.getAttribute('unit') || '';
      const st = findState(this);
      if (!st) return;
      this._unsub = st.subscribe(vals => {
        try {
          const val = evalExpr(expr, vals);
          this.textContent = `${val}${unit}`;
          if (toneExpr) {
            const tone = String(evalExpr(toneExpr, vals) || '');
            this.dataset.tone = tone;
          }
        } catch (e) { this.textContent = '!'; console.error('[dk] dk-out:', e.message); }
      });
    }
    disconnectedCallback() { this._unsub?.(); }
  }

  DK.evalExpr = evalExpr;
  DK.define('dk-state', DkState, 'doc-state');
  DK.define('dk-slider', DkSlider);
  DK.define('dk-toggle', DkToggle);
  DK.define('dk-select', DkSelect);
  DK.define('dk-out', DkOut);
})();
