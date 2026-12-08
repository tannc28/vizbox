/* dk-callout — headless admonition / callout box with semantic tone, crisp icon, and optional collapsible <details>.
   <dk-callout tone="note|tip|info|warn|danger|ok" [title="…"] [collapsible] [open]>
     Body HTML or Markdown-rendered content.
   </dk-callout>
   In Markdown: ```callout warn title="Careful" (or GFM alerts > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]).
   Optional DSL inside <script type="text/plain"> supports tone:, title:, collapsible:, open:, or [!TIP] Title header lines.
   Works 100% standalone in headless core.js mode with zero external dependencies. */
(() => {
  const TONE_MAP = {
    note:      { tone: 'note',   label: 'Note',      icon: 'callout-note' },
    info:      { tone: 'info',   label: 'Info',      icon: 'callout-info' },
    important: { tone: 'info',   label: 'Important', icon: 'callout-info' },
    why:       { tone: 'info',   label: 'Important', icon: 'callout-info' },
    tip:       { tone: 'tip',    label: 'Tip',       icon: 'callout-tip' },
    idea:      { tone: 'tip',    label: 'Tip',       icon: 'callout-tip' },
    ok:        { tone: 'ok',     label: 'Success',   icon: 'callout-ok' },
    success:   { tone: 'ok',     label: 'Success',   icon: 'callout-ok' },
    warn:      { tone: 'warn',   label: 'Warning',   icon: 'callout-warn' },
    warning:   { tone: 'warn',   label: 'Warning',   icon: 'callout-warn' },
    danger:    { tone: 'danger', label: 'Danger',    icon: 'callout-danger' },
    bad:       { tone: 'danger', label: 'Danger',    icon: 'callout-danger' },
    caution:   { tone: 'danger', label: 'Caution',   icon: 'callout-danger' },
    risk:      { tone: 'danger', label: 'Caution',   icon: 'callout-danger' },
  };

  // Lucide ISC icon paths registered into DK.icons so DK.icon() renders them with zero extra fetches
  const CALLOUT_ICONS = {
    'callout-note':   '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'callout-info':   '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'callout-tip':    '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'callout-ok':     '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'callout-warn':   '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'callout-danger': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  };

  if (typeof DK !== 'undefined' && typeof DK.registerIcon === 'function') {
    for (const [k, v] of Object.entries(CALLOUT_ICONS)) {
      if (!DK.icons?.[k]) DK.registerIcon(k, v);
    }
  }

  function renderIcon(name) {
    if (typeof DK !== 'undefined' && typeof DK.icon === 'function' && (DK.icons?.[name] || CALLOUT_ICONS[name])) {
      return DK.icon(name);
    }
    const body = CALLOUT_ICONS[name] || CALLOUT_ICONS['callout-note'];
    return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function resolveTone(raw) {
    const key = String(raw || 'note').trim().toLowerCase();
    return TONE_MAP[key] || TONE_MAP.note;
  }

  function formatInline(str) {
    let s = DK.esc(str);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|#[^\s)]+)\)/g, '<a href="$2">$1</a>');
    return s;
  }

  // Pure DSL parser (exported as DK.parseCalloutDSL)
  function parseCalloutDSL(text, opts = {}) {
    const raw = typeof DK !== 'undefined' && typeof DK.dedent === 'function'
      ? DK.dedent(String(text || ''))
      : String(text || '').trim();
    const lines = raw.replace(/\r\n?/g, '\n').split('\n');
    let toneRaw = opts.tone || '';
    let title = opts.title || '';
    let icon = opts.icon || '';
    let collapsible = Boolean(opts.collapsible);
    let open = Boolean(opts.open);
    let i = 0;

    // Leading GFM alert shorthand: [!TIP] Optional custom title
    while (i < lines.length && !lines[i].trim()) i++;
    const gfm = (lines[i] || '').trim().match(/^\[!(NOTE|TIP|INFO|IMPORTANT|WARN|WARNING|DANGER|CAUTION|OK|SUCCESS)\](?:\s+(.+))?$/i);
    if (gfm) {
      if (!toneRaw) toneRaw = gfm[1].toLowerCase();
      if (!title && gfm[2]) title = gfm[2].trim();
      i++;
    } else {
      // Optional key: value metadata block at top (only known keys)
      let j = i;
      let sawMeta = false;
      while (j < lines.length) {
        const line = lines[j].trim();
        if (!line) { if (sawMeta) j++; break; }
        const km = line.match(/^(tone|title|icon|collapsible|open)\s*:\s*(.*)$/i);
        if (!km) break;
        sawMeta = true;
        const k = km[1].toLowerCase();
        const v = km[2].trim().replace(/^["']|["']$/g, '');
        if (k === 'tone' && !toneRaw) toneRaw = v;
        else if (k === 'title' && !title) title = v;
        else if (k === 'icon' && !icon) icon = v;
        else if (k === 'collapsible') collapsible = !/^(false|0|no|off)$/i.test(v || 'true');
        else if (k === 'open') open = !/^(false|0|no|off)$/i.test(v || 'true');
        j++;
      }
      if (sawMeta) i = j;
    }

    const body = lines.slice(i).join('\n').trim();
    const paragraphs = body ? body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean) : [];
    const meta = resolveTone(toneRaw);

    return {
      tone: meta.tone,
      title: title || meta.label,
      icon: icon || meta.icon,
      collapsible,
      open,
      body,
      paragraphs,
    };
  }

  class DkCallout extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;

      const script = this.querySelector(':scope > script[type="text/plain"], :scope > script:not([type])');
      const attrOpts = {
        tone: this.getAttribute('tone') || '',
        title: this.getAttribute('title') || '',
        icon: this.getAttribute('icon') || '',
        collapsible: this.hasAttribute('collapsible'),
        open: this.hasAttribute('open'),
      };

      let spec;
      let bodyNodes = null;
      if (script) {
        const raw = DK.dedent(script.textContent || '');
        this._raw = raw;
        spec = parseCalloutDSL(raw, attrOpts);
      } else {
        const meta = resolveTone(attrOpts.tone);
        spec = {
          tone: meta.tone,
          title: attrOpts.title || meta.label,
          icon: attrOpts.icon || meta.icon,
          collapsible: attrOpts.collapsible,
          open: attrOpts.open,
          body: '',
          paragraphs: [],
        };
        bodyNodes = [...this.childNodes];
      }

      this.dataset.tone = spec.tone;
      const headInner = `<span class="dkco-ico" aria-hidden="true">${renderIcon(spec.icon)}</span>`
        + `<span class="dkco-title">${DK.esc(spec.title)}</span>`
        + (spec.collapsible ? '<span class="dkco-chev" aria-hidden="true">▸</span>' : '');

      const body = document.createElement('div');
      body.className = 'dkco-body';
      if (bodyNodes) {
        body.append(...bodyNodes);
      } else if (spec.paragraphs.length) {
        body.innerHTML = spec.paragraphs.map(p => `<p>${formatInline(p).replace(/\n/g, '<br>')}</p>`).join('');
      }

      if (spec.collapsible) {
        const det = document.createElement('details');
        det.className = 'dkco-details';
        if (spec.open) det.open = true;
        const sum = document.createElement('summary');
        sum.className = 'dkco-head';
        sum.innerHTML = headInner;
        det.append(sum, body);
        this.replaceChildren(det);
      } else {
        this.setAttribute('role', 'note');
        const head = document.createElement('div');
        head.className = 'dkco-head';
        head.innerHTML = headInner;
        this.replaceChildren(head, body);
      }
    }
  }

  DK.parseCalloutDSL = parseCalloutDSL;
  DK.define('dk-callout', DkCallout, 'doc-callout');
})();
