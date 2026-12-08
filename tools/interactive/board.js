/* vz-board — zero-dependency responsive Kanban, sprint, brainstorm & matrix column board.
   <vz-board [cols="3"] [compact]>
     <script type="text/plain">
       col Backlog (muted)
         - Offline SQLite WASM | idea | Plugin pack
         - PDF slide export    | info | v0.2
       col In Progress (accent)
         - Declarative 3D      | accent | Three.js on-demand
       col Shipped (ok)
         - Headless core.js    | ok | 0% CSS lock-in
     </script>
   </vz-board>
   In Markdown: ```board [compact] fence.
   Each column starts with `col Title (tone)` and each card is `- Title | tone | tag | optional note`. */
(() => {
  const TONES = new Set(['accent', 'info', 'ok', 'warn', 'bad', 'idea', 'muted']);

  function parseBoardDSL(raw) {
    const lines = String(raw || '').replace(/\r/g, '').split('\n');
    const cols = [];
    let cur = null;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//')) continue;
      const cm = line.match(/^(?:col|column|##)\s+(.+)$/i);
      if (cm) {
        let title = cm[1].trim();
        let tone = 'muted';
        const tm = title.match(/\s*\((accent|info|ok|warn|bad|idea|muted)\)\s*$/i);
        if (tm) { tone = tm[1].toLowerCase(); title = title.slice(0, tm.index).trim(); }
        cur = { title, tone, items: [] };
        cols.push(cur);
        continue;
      }
      const im = line.match(/^[-*+]\s+(.+)$/);
      if (im) {
        if (!cur) { cur = { title: 'Items', tone: 'muted', items: [] }; cols.push(cur); }
        const parts = im[1].split('|').map(s => s.trim());
        const title = parts[0] || '';
        let tone = '';
        let badge = '';
        let note = '';
        for (const p of parts.slice(1)) {
          const low = p.toLowerCase();
          if (!tone && TONES.has(low)) tone = low;
          else if (!badge) badge = p;
          else note = note ? `${note} · ${p}` : p;
        }
        cur.items.push({ title, tone: tone || cur.tone, badge, note });
      }
    }
    return cols;
  }

  if (typeof window !== 'undefined' && window.VZ) {
    window.VZ.parseBoardDSL = parseBoardDSL;
  }

  if (typeof customElements !== 'undefined' && typeof window !== 'undefined' && window.VZ) {
    class VzBoard extends HTMLElement {
      connectedCallback() {
        if (this._init) return;
        this._init = true;
        try {
          const { text } = VZ.payload(this);
          this._raw = text;
          const cols = parseBoardDSL(text);
          if (!cols.length) throw new Error('expected at least one `col Title` section');
          const grid = document.createElement('div');
          grid.className = 'vzbd-grid';
          if (this.hasAttribute('compact')) grid.classList.add('is-compact');
          const forcedCols = parseInt(this.getAttribute('cols') || '', 10);
          if (forcedCols >= 1 && forcedCols <= 6) {
            grid.style.setProperty('--vzbd-cols', String(forcedCols));
          } else {
            grid.style.setProperty('--vzbd-cols', String(Math.min(4, Math.max(1, cols.length))));
          }

          for (const col of cols) {
            const sec = document.createElement('section');
            sec.className = `vzbd-col vzbd-tone-${col.tone}`;
            const head = document.createElement('header');
            head.className = 'vzbd-head';
            head.innerHTML = `<span class="vzbd-dot" aria-hidden="true"></span><span class="vzbd-title">${VZ.esc(col.title)}</span><span class="vzbd-cnt">${col.items.length}</span>`;
            const list = document.createElement('div');
            list.className = 'vzbd-list';
            for (const it of col.items) {
              const card = document.createElement('article');
              card.className = 'vzbd-card';
              let html = `<div class="vzbd-card-top"><span class="vzbd-card-title">${VZ.esc(it.title)}</span>`;
              if (it.badge) html += `<span class="vzbd-badge vzbd-b-${it.tone}">${VZ.esc(it.badge)}</span>`;
              html += '</div>';
              if (it.note) html += `<div class="vzbd-note">${VZ.esc(it.note)}</div>`;
              card.innerHTML = html;
              list.append(card);
            }
            sec.append(head, list);
            grid.append(sec);
          }
          this.replaceChildren(grid);
        } catch (err) {
          VZ.fail(this, 'vz-board', err);
        }
      }
    }
    VZ.define('vz-board', VzBoard);
  }
})();
