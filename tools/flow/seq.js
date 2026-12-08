/* vz-seq — Mermaid sequence diagram that plays message by message; updates live on theme change.
   <vz-seq [autoplay] [interval="2.5"] [caption="…"] [sketch]>
     participant API as order-service
     Web->>API: POST /orders
   </vz-seq> */
(() => {
  let uid = 0;

  class VzSeq extends HTMLElement {
    async connectedCallback() {
      if (this._ready) {
        if (this._onTheme) document.addEventListener('vz:theme', this._onTheme);
        return;
      }
      this._ready = true;
      const body = VZ.payload(this).text.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
      this._code = /^sequenceDiagram\b/.test(body) ? body : `sequenceDiagram\n${body}`;
      this._caption = (this.getAttribute('caption') || '').trim();
      this.innerHTML = `<div class="dseq-stage"><span class="muted small">${VZ.esc(VZ.t('drawing'))}</span></div>`;
      this._stage = this.querySelector('.dseq-stage');
      await this._render(true);
      this._onTheme = () => this._render(false);
      document.addEventListener('vz:theme', this._onTheme);
    }

    async _render(first) {
      const id = `dseq${++uid}`;
      const look = this.hasAttribute('sketch') || this.getAttribute('style') === 'sketch' ? 'handDrawn' : 'classic';
      let svg;
      try {
        const mermaid = await VZ.mermaid({ look });
        ({ svg } = await mermaid.render(id, this._code));
      } catch (e) {
        document.getElementById('d' + id)?.remove();
        return VZ.fail(this, `vz-seq: ${e.message || e}`);
      }
      this._stage.innerHTML = svg;
      const texts = [...this._stage.querySelectorAll('text.messageText')];
      const lines = [...this._stage.querySelectorAll('.messageLine0, .messageLine1')];
      this.msgs = texts.map((t, i) => ({ els: [t, lines[i]].filter(Boolean), label: t.textContent.trim() }));
      if (!first) { this.show(this.k ?? this.msgs.length); return; }
      if (!this.msgs.length) {
        if (this._caption) this.append(Object.assign(document.createElement('div'), { className: 'dseq-caption', textContent: this._caption }));
        return;
      }

      this.player = VZ.player({ all: true });
      const bar = this.player.el;
      this._stage.after(bar);
      this.tabIndex = 0;
      bar.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'prev') { this.stop(); this.show(Math.max(0, this.cur() - 1)); }
        if (a === 'next') { this.stop(); this.show(Math.min(this.msgs.length - 1, this.cur() + 1)); }
        if (a === 'all') { this.stop(); this.show(this.msgs.length); }
        if (a === 'play') this.timer ? this.stop() : this.play();
      });
      this.addEventListener('keydown', e => {
        if (e.target !== this) return;
        if (e.key === 'ArrowRight') { this.stop(); this.show(Math.min(this.msgs.length - 1, this.cur() + 1)); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { this.stop(); this.show(Math.max(0, this.cur() - 1)); e.preventDefault(); }
      });
      this.show(this.msgs.length);
      this.stop();
      if (this.hasAttribute('autoplay')) this.play();
    }

    disconnectedCallback() {
      clearInterval(this.timer);
      this.timer = null;
      if (this._onTheme) document.removeEventListener('vz:theme', this._onTheme);
    }
    cur() { return this.k >= this.msgs.length ? -1 : this.k; }
    show(k) {
      const n = this.msgs.length; this.k = k;
      this.msgs.forEach((m, j) => m.els.forEach(el => {
        el.classList.toggle('dseq-future', k < n && j > k);
        el.classList.toggle('dseq-now', j === k);
      }));
      const txt = this.player.el.querySelector('.vz-text');
      if (k >= 0 && k < n) {
        this.player.at(k, n);
        this.player.text(this.msgs[k].label);
        if (txt) txt.title = this.msgs[k].label;
      } else {
        const idle = this._caption || VZ.t('seqIdle', { n });
        this.player.whole(n);
        this.player.text(idle);
        if (txt) txt.title = idle;
      }
    }
    play() {
      if (this.k >= this.msgs.length - 1) this.show(-1);
      const ms = (parseFloat(this.getAttribute('interval')) || 2.5) * 1000;
      const tick = () => { if (this.k >= this.msgs.length - 1) { this.stop(); this.show(this.msgs.length); return; } this.show(this.k + 1); };
      tick();
      this.timer = setInterval(tick, ms);
      this.player.playing(true);
    }
    stop() { clearInterval(this.timer); this.timer = null; this.player?.playing(false); }
  }
  VZ.define('vz-seq', VzSeq);
})();
