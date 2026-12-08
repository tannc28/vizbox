/* dk-cards — responsive headless feature, quickstart, and navigation card grid (<dk-cards> + <dk-card>).
   HTML form:
     <dk-cards cols="3">
       <dk-card icon="zap" title="Headless Core" badge="15 KB" href="#start">Drop one script tag into any HTML page.</dk-card>
     </dk-cards>
   Compact DSL form (or Markdown ```cards cols=3 fence):
     icon | Title | Description | href | badge
     zap | Headless Core | Drop one script tag into any HTML page. | #start | 15 KB
   Responsive grid with minmax(min(220px, 100%), 1fr) guarantees zero mobile horizontal overflow. */
(() => {
  // Compact built-in Lucide ISC icon paths for instant zero-network rendering
  const CARD_ICONS = {
    zap:        '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    bolt:       '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    rocket:     '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    book:       '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    layers:     '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    shield:     '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    sparkles:   '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    terminal:   '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    globe:      '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    cpu:        '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    database:   '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    server:     '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    package:    '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/>',
    compass:    '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    wrench:     '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    file:       '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    folder:     '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    key:        '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    lock:       '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    star:       '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    info:       '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    plug:       '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  };

  function iconBody(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return '';
    return CARD_ICONS[key] || (typeof DK !== 'undefined' && DK.icons?.[key]) || (typeof window !== 'undefined' && window.DK_ICONS?.[key]) || '';
  }

  function svgFor(body) {
    return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  // Pure DSL parser: `icon | Title | Description | href | badge` (exported as DK.parseCardsDSL)
  function parseCardsDSL(text) {
    const items = [];
    for (const rawLine of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      // Split on unescaped |
      const parts = [];
      let cur = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && line[i + 1] === '|') { cur += '|'; i++; }
        else if (line[i] === '|') { parts.push(cur.trim()); cur = ''; }
        else cur += line[i];
      }
      parts.push(cur.trim());

      if (parts.length === 1) {
        items.push({ icon: '', title: parts[0], description: '', href: '', badge: '' });
      } else if (parts.length === 2) {
        items.push({ icon: '', title: parts[0], description: parts[1], href: '', badge: '' });
      } else {
        items.push({
          icon: parts[0] || '',
          title: parts[1] || '',
          description: parts[2] || '',
          href: parts[3] || '',
          badge: parts[4] || '',
        });
      }
    }
    return items;
  }

  class DkCard extends HTMLElement {}

  class DkCards extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;

      const cardEls = [...this.children].filter(c => /^(DK|DOC)-CARD$/i.test(c.tagName));
      let items = [];
      if (cardEls.length) {
        items = cardEls.map(el => ({
          icon: (el.getAttribute('icon') || '').trim(),
          title: (el.getAttribute('title') || '').trim(),
          badge: (el.getAttribute('badge') || '').trim(),
          href: (el.getAttribute('href') || '').trim(),
          external: el.hasAttribute('external'),
          htmlNodes: [...el.childNodes],
          description: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
      } else {
        const raw = DK.payload(this).text;
        this._raw = raw;
        items = parseCardsDSL(raw);
      }

      if (!items.length) return DK.fail(this, 'dk-cards: needs <dk-card> children or pipe-delimited card rows');
      this._items = items.map(it => ({
        icon: it.icon, title: it.title, badge: it.badge, href: it.href, desc: it.description,
      }));

      const grid = document.createElement('div');
      grid.className = 'dkcd-grid';
      const missingIcons = [];

      items.forEach(it => {
        const isLink = Boolean(it.href);
        const isExt = it.external || /^https?:\/\//i.test(it.href);
        const card = document.createElement(isLink ? 'a' : 'div');
        card.className = `dkcd-card${isLink ? ' is-link' : ''}`;
        if (isLink) {
          card.href = it.href;
          if (isExt) { card.target = '_blank'; card.rel = 'noopener noreferrer'; }
        }

        const head = document.createElement('div');
        head.className = 'dkcd-head';

        if (it.icon) {
          const ico = document.createElement('span');
          ico.className = 'dkcd-ico';
          ico.setAttribute('aria-hidden', 'true');
          const body = iconBody(it.icon);
          if (body) {
            ico.innerHTML = svgFor(body);
          } else if (/^[a-z0-9-]+$/i.test(it.icon)) {
            ico.dataset.icon = it.icon.toLowerCase();
            missingIcons.push(ico);
          } else {
            ico.textContent = it.icon;
          }
          head.append(ico);
        }

        if (it.title) {
          const title = document.createElement('span');
          title.className = 'dkcd-title';
          title.textContent = it.title;
          head.append(title);
        }

        if (it.badge) {
          const badge = document.createElement('span');
          badge.className = 'dkcd-badge';
          badge.textContent = it.badge;
          head.append(badge);
        }

        if (isLink) {
          const arr = document.createElement('span');
          arr.className = 'dkcd-arrow';
          arr.setAttribute('aria-hidden', 'true');
          arr.innerHTML = isExt && typeof DK.icon === 'function' ? DK.icon('external') : '→';
          head.append(arr);
        }

        if (head.childNodes.length) card.append(head);

        if (it.htmlNodes && it.htmlNodes.some(n => n.nodeType === 1 || (n.nodeValue || '').trim())) {
          const desc = document.createElement('div');
          desc.className = 'dkcd-desc';
          desc.append(...it.htmlNodes);
          card.append(desc);
        } else if (it.description) {
          const desc = document.createElement('p');
          desc.className = 'dkcd-desc';
          desc.textContent = it.description;
          card.append(desc);
        }

        grid.append(card);
      });

      this.replaceChildren(grid);

      // Hydrate any non-builtin Lucide icon names lazily without delaying first paint
      if (missingIcons.length && typeof DK.lib === 'function') {
        DK.lib('iconsPack').then(() => {
          missingIcons.forEach(el => {
            const body = iconBody(el.dataset.icon);
            if (body) el.innerHTML = svgFor(body);
            else el.remove();
          });
        }).catch(() => {});
      }
    }
  }

  DK.parseCardsDSL = parseCardsDSL;
  DK.define('dk-cards', DkCards, 'doc-cards');
  DK.define('dk-card', DkCard, 'doc-card');
})();
