/* dk-steps — a step-by-step explanation (interactive stepper + player, or crisp vertical numbered guide with `static`).
   <dk-steps [static] [autoplay] [interval="4"] [for="#diagram"] [caption="…"]>
     <section data-title="Submit the form" data-highlight="#form, .submit">…</section>
     <section data-title="Save the order">…</section>
   </dk-steps>
   Interactive mode (default): one section at a time with stepper, compact player, keyboard ← →, and `data-highlight` CSS
   selector highlighting elements inside `for`. Static mode (`static`): Mintlify/Starlight-style vertical numbered step guide
   with a connected hairline rail — ideal for quickstarts and installation flows. Print shows every step. */
(() => {
  class DocSteps extends HTMLElement {
    connectedCallback() {
      if (this._ready) {
        if (this.onRendered) document.addEventListener('docs:rendered', this.onRendered);
        return;
      }
      this._ready = true;
      const steps = [...this.children].filter(c => c.tagName === 'SECTION' || /^(?:DK|DOC)-STEP$/.test(c.tagName));
      if (!steps.length) return Docs.fail(this, 'doc-steps: needs at least one <section>');
      this.steps = steps;
      this.lit = [];

      // Static vertical numbered guide mode (<dk-steps static>)
      if (this.hasAttribute('static')) {
        this.classList.add('is-static');
        const frag = document.createDocumentFragment();
        const cap = (this.getAttribute('caption') || '').trim();
        if (cap) {
          const capEl = document.createElement('div');
          capEl.className = 'ds-cap';
          capEl.textContent = cap;
          frag.append(capEl);
        }
        const list = document.createElement('ol');
        list.className = 'ds-list';
        steps.forEach((s, idx) => {
          const li = document.createElement('li');
          li.className = 'ds-item';
          const num = document.createElement('span');
          num.className = 'ds-num';
          num.setAttribute('aria-hidden', 'true');
          num.textContent = String(idx + 1);

          const content = document.createElement('div');
          content.className = 'ds-content';
          const title = (s.dataset.title || s.getAttribute('title') || '').trim();
          if (title) {
            const h = document.createElement('div');
            h.className = 'ds-title';
            h.textContent = title;
            content.append(h);
          }
          const body = document.createElement('div');
          body.className = 'ds-body';
          body.append(...s.childNodes);
          content.append(body);

          li.append(num, content);
          list.append(li);
        });
        frag.append(list);
        this.replaceChildren(frag);
        return;
      }

      this.nav = Docs.stepper(steps.map(s => s.dataset.title || s.getAttribute('title') || ''));
      const stage = document.createElement('div');
      stage.className = 'ds-stage';
      steps.forEach(s => { s.classList.add('ds-step'); stage.append(s); });
      this.player = Docs.player();
      const cap = (this.getAttribute('caption') || '').trim();
      if (cap) this.player.text(cap);
      this.replaceChildren(this.nav.el, stage, this.player.el);
      this.tabIndex = 0;

      this.nav.el.addEventListener('click', e => {
        const s = e.target.closest('.dk-step');
        if (s) { this.stop(); this.go(+s.dataset.i); }
      });
      this.player.el.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'prev') { this.stop(); this.go(this.i - 1); }
        if (a === 'next') { this.stop(); this.go(this.i + 1); }
        if (a === 'play') this.timer ? this.stop() : this.play();
      });
      this.addEventListener('keydown', e => {
        if (e.target !== this) return;
        if (e.key === 'ArrowRight') { this.stop(); this.go(this.i + 1); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { this.stop(); this.go(this.i - 1); e.preventDefault(); }
      });
      // diagrams render asynchronously: re-apply the highlight once they exist
      this.onRendered = () => this.go(this.i);
      document.addEventListener('docs:rendered', this.onRendered);

      this.go(0);
      this.stop();
      if (this.hasAttribute('autoplay')) this.play();
    }

    disconnectedCallback() {
      clearInterval(this.timer);
      this.timer = null;
      if (this.onRendered) document.removeEventListener('docs:rendered', this.onRendered);
    }

    go(i) {
      const n = this.steps.length;
      this.i = ((i % n) + n) % n;
      this.steps.forEach((s, k) => s.classList.toggle('on', k === this.i));
      this.nav.at(this.i);
      this.player.at(this.i, n);

      this.lit.forEach(el => el.classList.remove('dk-hl', 'doc-hl'));
      this.lit = [];
      const sel = this.steps[this.i].dataset.highlight || this.steps[this.i].getAttribute('highlight');
      const forSel = this.getAttribute('for');
      const scope = forSel ? document.querySelector(forSel) : document;
      if (sel && scope) {
        try { this.lit = [...scope.querySelectorAll(sel)]; } catch { console.warn('[docs] doc-steps: bad data-highlight selector', sel); }
      }
      this.lit.forEach(el => el.classList.add('dk-hl', 'doc-hl'));
    }

    play() {
      clearInterval(this.timer);
      const ms = (parseFloat(this.getAttribute('interval')) || 4) * 1000;
      this.timer = setInterval(() => this.go(this.i + 1), ms);
      this.player.playing(true);
    }

    stop() {
      clearInterval(this.timer);
      this.timer = null;
      this.player?.playing(false);
    }
  }

  DK.define('dk-steps', DocSteps, 'doc-steps');
})();
