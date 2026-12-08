// Unit tests for docs-kit new data & interactive tools (run with: node --test tests/*.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function loadModule(relPath, extraCtx = {}) {
  const code = fs.readFileSync(path.join(KIT, relPath), 'utf8');
  const DK = {
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    dedent: text => {
      const lines = String(text || '').replace(/^\s*\n|\n\s*$/g, '').split('\n');
      const widths = lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length);
      const pad = widths.length ? Math.min(...widths) : 0;
      return lines.map(l => l.slice(pad)).join('\n');
    },
    define: () => {},
    t: k => k,
    copy: async () => true,
    toast: () => {},
    config: {},
  };
  const win = Object.assign({ DK, Docs: DK }, extraCtx.window || {});
  const ctx = {
    window: win,
    DK,
    Docs: DK,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: extraCtx.document || { addEventListener: () => {}, querySelector: () => null },
    console,
  };
  vm.runInNewContext(code, ctx);
  return { DK, window: win };
}

// Lightweight mock DOM node builder for testing DK.toMarkdown without external DOM deps
function h(tag, attrs = {}, children = [], props = {}) {
  const kids = children.map(c => (typeof c === 'string' ? { nodeType: 3, nodeValue: c, textContent: c } : c));
  const clsList = (attrs.class || '').split(/\s+/).filter(Boolean);
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    attributes: attrs,
    childNodes: kids,
    children: kids.filter(c => c.nodeType === 1),
    classList: { contains: c => clsList.includes(c) },
    className: attrs.class || '',
    dataset: Object.fromEntries(
      Object.entries(attrs)
        .filter(([k]) => k.startsWith('data-'))
        .map(([k, v]) => [k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase()), v])
    ),
    getAttribute: k => (k in attrs ? attrs[k] : null),
    hasAttribute: k => k in attrs,
    get textContent() { return kids.map(c => c.textContent ?? c.nodeValue ?? '').join(''); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const parts = sel.split(',').map(s => s.trim());
      const out = [];
      const matches = (node, p) => {
        const clean = p.replace(/^:scope\s*>\s*/, '');
        if (clean === 'pre code') return node.tagName === 'CODE';
        if (clean.startsWith('[')) {
          const attr = clean.slice(1, -1).split('=')[0];
          return node.hasAttribute(attr);
        }
        if (clean.startsWith('.')) return node.classList.contains(clean.slice(1));
        return node.tagName === clean.toUpperCase();
      };
      const walk = (n, directOnly) => {
        for (const c of n.children || []) {
          for (const p of parts) {
            const wantDirect = p.startsWith(':scope >');
            if (wantDirect && !directOnly) continue;
            if (matches(c, p)) { out.push(c); break; }
          }
          walk(c, false);
        }
      };
      walk(this, true);
      return out;
    },
    ...props,
  };
  return el;
}

// ---------- 1. DK.parseApiDSL ----------
test('DK.parseApiDSL parses method, path, summary, auth, try, nested params & responses', () => {
  const { DK } = loadModule('tools/data/api.js');
  const spec = DK.parseApiDSL(`
    # Order creation endpoint
    POST /v1/orders  "Create order"  auth=Bearer  try="https://api.example.com"
    header Idempotency-Key  string!  Unique retry key
    query  dry_run          bool=false  Validate without writing
    path   tenant           string   Tenant slug
    body   items[]          object!  Cart items
      .sku                  string!  Product SKU
      .qty                  int=1    Quantity
    res 201 { "id": "ord_981", "status": "PAID" }
    res 409 "Conflict"
      {
        "error": "idempotency_conflict"
      }
  `);

  assert.equal(spec.method, 'POST');
  assert.equal(spec.path, '/v1/orders');
  assert.equal(spec.summary, 'Create order');
  assert.equal(spec.auth, 'Bearer');
  assert.equal(spec.tryUrl, 'https://api.example.com');

  assert.equal(spec.params.header.length, 1);
  assert.equal(spec.params.header[0].name, 'Idempotency-Key');
  assert.equal(spec.params.header[0].type, 'string');
  assert.equal(spec.params.header[0].required, true);
  assert.equal(spec.params.header[0].description, 'Unique retry key');

  assert.equal(spec.params.query[0].name, 'dry_run');
  assert.equal(spec.params.query[0].type, 'bool');
  assert.equal(spec.params.query[0].default, 'false');
  assert.equal(spec.params.query[0].required, false);

  // Path params are always required
  assert.equal(spec.params.path[0].required, true);

  assert.equal(spec.params.body.length, 1);
  const items = spec.params.body[0];
  assert.equal(items.name, 'items[]');
  assert.equal(items.type, 'object');
  assert.equal(items.required, true);
  assert.equal(items.children.length, 2);
  assert.equal(items.children[0].name, 'sku');
  assert.equal(items.children[0].fullName, 'items[].sku');
  assert.equal(items.children[0].required, true);
  assert.equal(items.children[1].name, 'qty');
  assert.equal(items.children[1].type, 'int');
  assert.equal(items.children[1].default, '1');

  assert.equal(spec.responses.length, 2);
  assert.equal(spec.responses[0].status, 201);
  assert.equal(JSON.parse(spec.responses[0].body).id, 'ord_981');
  assert.equal(spec.responses[1].status, 409);
  assert.equal(spec.responses[1].label, 'Conflict');
  assert.equal(JSON.parse(spec.responses[1].body).error, 'idempotency_conflict');
});

test('DK.parseApiDSL handles multi-line inline brace responses, deprecated flag & req example', () => {
  const { DK } = loadModule('tools/data/api.js');
  const spec = DK.parseApiDSL(`
    DELETE /v1/sessions/{id} "Revoke session" auth=ApiKey deprecated
    req { "reason": "logout" }
    res 200 {
      "revoked": true
    }
    res 204 "No Content"
  `);

  assert.equal(spec.method, 'DELETE');
  assert.equal(spec.deprecated, true);
  assert.equal(spec.auth, 'ApiKey');
  assert.equal(JSON.parse(spec.exampleBody).reason, 'logout');
  assert.equal(spec.responses.length, 2);
  assert.equal(JSON.parse(spec.responses[0].body).revoked, true);
  assert.equal(spec.responses[1].status, 204);
  assert.equal(spec.responses[1].body, '');
});

// ---------- 2. DK.parseTreeDSL ----------
test('DK.parseTreeDSL parses folders, collapsed !, diff/focus markers & inline notes', () => {
  const { DK } = loadModule('tools/data/tree.js');
  const nodes = DK.parseTreeDSL(`
    # Pure comment line should be ignored
    core.js            # Headless runtime *
    tools/data/
      + api.js         # Added endpoint card
      - legacy.js      # Removed
      * schema.js      # Highlighted card
    !vendor/           # Offline libs (collapsed)
  `);

  assert.equal(nodes.length, 3);

  assert.equal(nodes[0].name, 'core.js');
  assert.equal(nodes[0].type, 'file');
  assert.equal(nodes[0].mark, 'focus');
  assert.equal(nodes[0].comment, 'Headless runtime');

  assert.equal(nodes[1].name, 'tools/data');
  assert.equal(nodes[1].type, 'dir');
  assert.equal(nodes[1].open, true);
  assert.equal(nodes[1].children.length, 3);

  assert.equal(nodes[1].children[0].name, 'api.js');
  assert.equal(nodes[1].children[0].path, 'tools/data/api.js');
  assert.equal(nodes[1].children[0].mark, 'add');
  assert.equal(nodes[1].children[0].comment, 'Added endpoint card');

  assert.equal(nodes[1].children[1].name, 'legacy.js');
  assert.equal(nodes[1].children[1].mark, 'del');

  assert.equal(nodes[1].children[2].name, 'schema.js');
  assert.equal(nodes[1].children[2].mark, 'focus');

  assert.equal(nodes[2].name, 'vendor');
  assert.equal(nodes[2].type, 'dir');
  assert.equal(nodes[2].collapsed, true);
  assert.equal(nodes[2].open, false);
  assert.equal(nodes[2].comment, 'Offline libs (collapsed)');
});

test('DK.parseTreeDSL promotes implicit folders when children are indented underneath', () => {
  const { DK } = loadModule('tools/data/tree.js');
  const nodes = DK.parseTreeDSL(`
    src
      index.ts*
      utils
        fmt.ts
  `);

  assert.equal(nodes.length, 1);
  assert.equal(nodes[0].type, 'dir');
  assert.equal(nodes[0].open, true);
  assert.equal(nodes[0].children[0].name, 'index.ts');
  assert.equal(nodes[0].children[0].mark, 'focus');
  assert.equal(nodes[0].children[1].type, 'dir');
  assert.equal(nodes[0].children[1].children[0].path, 'src/utils/fmt.ts');
});

// ---------- 3. DK.parseSchemaDSL ----------
test('DK.parseSchemaDSL parses pills, defaults, FK -> refs, nested .fields & descriptions', () => {
  const { DK } = loadModule('tools/data/schema.js');
  const parsed = DK.parseSchemaDSL(`
    id          uuid        PK       Session primary key
    site_id     varchar(32) IDX,REQ  FK -> sites.id
    scans       int         =0       QR scan count
    passes      int         =0       Physical sensor count
    mismatch    int         GEN      passes - scans
    meta        jsonb       OPT      Extra metadata
      .source   string!     REQ      Origin service
      .retry    int         =3       Retry budget
    amount      decimal(10,2) REQ    Total billed amount
    legacy_id   varchar(16) DEPRECATED  Drop in v2
    created_at  timestamptz          Creation timestamp
  `);

  assert.equal(parsed.fields.length, 9);

  assert.equal(parsed.fields[0].name, 'id');
  assert.equal(parsed.fields[0].type, 'uuid');
  assert.deepEqual([...parsed.fields[0].flags], ['PK']);
  assert.equal(parsed.fields[0].description, 'Session primary key');

  assert.equal(parsed.fields[1].name, 'site_id');
  assert.equal(parsed.fields[1].type, 'varchar(32)');
  assert.deepEqual([...parsed.fields[1].flags], ['IDX', 'REQ', 'FK']);
  assert.deepEqual({ ...parsed.fields[1].ref }, { table: 'sites', column: 'id' });

  assert.equal(parsed.fields[2].name, 'scans');
  assert.equal(parsed.fields[2].default, '0');
  assert.equal(parsed.fields[2].description, 'QR scan count');

  assert.equal(parsed.fields[4].name, 'mismatch');
  assert.deepEqual([...parsed.fields[4].flags], ['GEN']);
  assert.equal(parsed.fields[4].description, 'passes - scans');

  // Nested dot-fields under meta
  const meta = parsed.fields[5];
  assert.equal(meta.children.length, 2);
  assert.equal(meta.children[0].name, 'source');
  assert.equal(meta.children[0].fullName, 'meta.source');
  assert.equal(meta.children[0].depth, 1);
  assert.deepEqual([...meta.children[0].flags], ['REQ']);
  assert.equal(meta.children[1].name, 'retry');
  assert.equal(meta.children[1].default, '3');

  // Comma inside parens stays intact
  assert.equal(parsed.fields[6].type, 'decimal(10,2)');
  assert.deepEqual([...parsed.fields[6].flags], ['REQ']);

  // DEPRECATED pill
  assert.equal(parsed.fields[7].deprecated, true);
  assert.deepEqual([...parsed.fields[7].flags], ['DEPRECATED']);

  // No flags column -> prose description starts directly at token 3
  assert.equal(parsed.fields[8].name, 'created_at');
  assert.deepEqual([...parsed.fields[8].flags], []);
  assert.equal(parsed.fields[8].description, 'Creation timestamp');
});

test('DK.parseSchemaDSL parses optional table header directive and inline FK->table.col', () => {
  const { DK } = loadModule('tools/data/schema.js');
  const parsed = DK.parseSchemaDSL(`
    table orders [Postgres]
    order_id  uuid  PK  Primary key
    user_id   uuid  FK->users.id  Owning user
  `);
  assert.equal(parsed.name, 'orders');
  assert.equal(parsed.badge, 'Postgres');
  assert.deepEqual({ ...parsed.fields[1].ref }, { table: 'users', column: 'id' });
  assert.deepEqual([...parsed.fields[1].flags], ['FK']);
  assert.equal(parsed.fields[1].description, 'Owning user');
});

// ---------- 4. DK.parseKpiDSL ----------
test('DK.parseKpiDSL parses labels, values, semantic deltas, sparkline series & optional notes', () => {
  const { DK } = loadModule('tools/data/kpi.js');
  const items = DK.parseKpiDSL(`
    # Incident recovery KPIs
    p95 checkout | 42 ms   | -98% ok     | 48,310,2840,1920,95,42
    Error rate   | 0.1%    | -6.1pp ok   | 0.1,0.4,6.2,3.8,0.2,0.1
    Lost orders  | 0       | 0%          | 0,0,0,0,0,0
    Queue lag    | 1.4 s   | +340ms [warn] | 0.2, 0.5, 1.4 | Worker pool B
    Active pods  | 24
  `);

  assert.equal(items.length, 5);

  assert.equal(items[0].label, 'p95 checkout');
  assert.equal(items[0].value, '42 ms');
  assert.equal(items[0].delta, '-98%');
  assert.equal(items[0].tone, 'ok');
  assert.deepEqual([...items[0].series], [48, 310, 2840, 1920, 95, 42]);

  assert.equal(items[1].delta, '-6.1pp');
  assert.equal(items[1].tone, 'ok');
  assert.equal(items[1].series.length, 6);

  assert.equal(items[2].delta, '0%');
  assert.equal(items[2].tone, 'neutral');
  assert.deepEqual([...items[2].series], [0, 0, 0, 0, 0, 0]);

  assert.equal(items[3].delta, '+340ms');
  assert.equal(items[3].tone, 'warn');
  assert.deepEqual([...items[3].series], [0.2, 0.5, 1.4]);
  assert.equal(items[3].sub, 'Worker pool B');

  assert.equal(items[4].label, 'Active pods');
  assert.equal(items[4].value, '24');
  assert.equal(items[4].delta, '');
  assert.deepEqual([...items[4].series], []);
});

// ---------- 5. DK.toMarkdown ----------
test('DK.toMarkdown prefers window.__DK_RAW_MD for whole-page export and serializes DOM + raw DSLs cleanly', () => {
  const { DK } = loadModule('tools/interactive/copy-md.js', {
    window: { __DK_RAW_MD: '# Raw Source\n\nOriginal markdown body.' },
  });

  // 1. Whole-page uses __DK_RAW_MD snapshot
  assert.equal(DK.toMarkdown(), '# Raw Source\n\nOriginal markdown body.\n');

  // 2. Explicit element root serializes headings, prose, lists, tables, and raw DSLs while stripping SVG/chrome
  const root = h('main', {}, [
    h('nav', { class: 'toc' }, ['Table of contents chrome']),
    h('h1', {}, ['Order API', h('a', { class: 'anchor', href: '#order-api' }, ['#'])]),
    h('p', {}, ['Creates ', h('strong', {}, ['idempotent']), ' orders via ', h('code', {}, ['POST /v1/orders']), '.']),
    h('svg', {}, ['<rect/>']),
    h('dk-copy-md', {}, ['Copy as Markdown']),
    h('dk-api', {}, [], { _raw: 'POST /v1/orders "Create order"\nres 201 { "id": "ord_1" }' }),
    h('dk-tree', { title: 'src/' }, [], { _raw: '+ api.js # Added' }),
    h('dk-schema', { name: 'orders', badge: 'Postgres' }, [], { _raw: 'id uuid PK Primary key' }),
    h('dk-kpi', {}, [], { _raw: 'p95 | 42 ms | -98% ok | 100,42' }),
    h('dk-code', { lang: 'js', file: 'app.js' }, [h('pre', {}, [h('code', {}, ['const x = 1;'])])]),
    h('dk-diagram', { type: 'cycle' }, [], { _raw: 'Build | Ship\nMeasure | Learn' }),
    h('dk-flow', {}, [], {
      _parsed: {
        zones: [],
        nodes: [
          { key: 'web', kind: 'user', title: 'Web', html: 'Client' },
          { key: 'api', kind: 'service', title: 'API', html: 'Server' },
        ],
        hops: [{ from: 'web', to: 'api', label: 'POST', tone: 'accent', dashed: false, back: false }],
      },
    }),
    h('table', {}, [
      h('thead', {}, [h('tr', {}, [h('th', {}, ['Key']), h('th', {}, ['Value'])])]),
      h('tbody', {}, [h('tr', {}, [h('td', {}, ['Mode']), h('td', {}, ['Strict'])])]),
    ]),
  ]);

  const md = DK.toMarkdown(root, { ignoreRaw: true });
  assert.ok(!md.includes('Table of contents chrome'), 'strips nav.toc chrome');
  assert.ok(!md.includes('<rect/>'), 'strips rendered SVGs');
  assert.ok(!md.includes('Copy as Markdown'), 'strips dk-copy-md button');
  assert.ok(md.includes('# Order API'), 'keeps heading without # anchor');
  assert.ok(md.includes('Creates **idempotent** orders via `POST /v1/orders`.'), 'formats inline markdown');
  assert.ok(md.includes('```api\nPOST /v1/orders "Create order"'), 'emits raw dk-api DSL');
  assert.ok(md.includes('```tree title="src/"\n+ api.js # Added\n```'), 'emits raw dk-tree DSL');
  assert.ok(md.includes('```schema name="orders" badge="Postgres"\nid uuid PK Primary key\n```'), 'emits raw dk-schema DSL');
  assert.ok(md.includes('```kpi\np95 | 42 ms | -98% ok | 100,42\n```'), 'emits raw dk-kpi DSL');
  assert.ok(md.includes('```js file="app.js"\nconst x = 1;\n```'), 'emits dk-code block');
  assert.ok(md.includes('```diagram cycle\nBuild | Ship'), 'emits raw dk-diagram DSL');
  assert.ok(md.includes('```flow\nweb [user] "Web" : Client'), 'emits reconstructed dk-flow DSL');
  assert.ok(md.includes('| Key | Value |\n| --- | --- |\n| Mode | Strict |'), 'emits GFM table');
});

// ---------- 6. DK.parseIllustDSL & DK_ART_PACK ----------
test('DK.parseIllustDSL parses single-line and key-value blocks & DK_ART_PACK has 46 valid SVGs', () => {
  const { DK } = loadModule('tools/illustrate/illust.js');
  const single = DK.parseIllustDSL('doodle:coffee');
  assert.equal(single.name, 'doodle:coffee');

  const multi = DK.parseIllustDSL(`
    name: human:standing-5
    tone: info
    height: 220
    caption: Architecture lead
    flip: true
  `);
  assert.equal(multi.name, 'human:standing-5');
  assert.equal(multi.tone, 'info');
  assert.equal(multi.height, '220');
  assert.equal(multi.caption, 'Architecture lead');
  assert.equal(multi.flip, 'true');

  // Verify bundled art-pack.js integrity (zero unconverted JSX braces, valid viewBox, all 3 packs present)
  const artCtx = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(KIT, 'tools/illustrate/art-pack.js'), 'utf8'), artCtx);
  const pack = artCtx.window.DK_ART_PACK;
  const keys = Object.keys(pack);
  assert.equal(keys.length, 46);
  const packs = new Set();
  for (const k of keys) {
    const it = pack[k];
    packs.add(it.pack);
    assert.ok(it.vb && /^\d/.test(it.vb), `${k} missing viewBox`);
    assert.ok(it.svg && it.svg.length > 50, `${k} empty svg`);
    assert.ok(!/\{[^}]+\}/.test(it.svg), `${k} contains unconverted JSX expression`);
  }
  assert.deepEqual([...packs].sort(), ['doodle', 'human', 'spot']);
});

// ---------- 7. DK.parseCalloutDSL ----------
test('DK.parseCalloutDSL parses tones, aliases, metadata headers, GFM alerts & paragraphs', () => {
  const { DK } = loadModule('tools/interactive/callout.js');

  const basic = DK.parseCalloutDSL('Pin a version in production.\n\nNever use @latest in CI.', {
    tone: 'warning',
    title: 'Production tip',
  });
  assert.equal(basic.tone, 'warn');
  assert.equal(basic.title, 'Production tip');
  assert.equal(basic.collapsible, false);
  assert.deepEqual([...basic.paragraphs], ['Pin a version in production.', 'Never use @latest in CI.']);

  const meta = DK.parseCalloutDSL(`
    tone: danger
    title: Breaking change
    collapsible: true
    open: true

    Rotate API keys before upgrading.
  `);
  assert.equal(meta.tone, 'danger');
  assert.equal(meta.title, 'Breaking change');
  assert.equal(meta.collapsible, true);
  assert.equal(meta.open, true);
  assert.equal(meta.body, 'Rotate API keys before upgrading.');

  const gfm = DK.parseCalloutDSL('[!TIP] Fast boot\nUse core.js for zero global CSS.');
  assert.equal(gfm.tone, 'tip');
  assert.equal(gfm.title, 'Fast boot');
  assert.equal(gfm.body, 'Use core.js for zero global CSS.');

  const ok = DK.parseCalloutDSL('All checks passed.', { tone: 'success' });
  assert.equal(ok.tone, 'ok');
  assert.equal(ok.title, 'Success');
});

// ---------- 8. DK.parseCardsDSL ----------
test('DK.parseCardsDSL parses full 5-column rows, 2-column rows, empty icon slots & escaped pipes', () => {
  const { DK } = loadModule('tools/interactive/cards.js');
  const cards = DK.parseCardsDSL(`
    # Feature grid
    zap     | Headless Core | Zero global CSS resets.       | #headless | 15 KB
    rocket  | Instant Pages | Drop 1 script tag \\| 5 shells | /shells   | New
    | Plain Card | No icon needed | | Beta
    Compact | Two-column shorthand
  `);

  assert.equal(cards.length, 4);
  assert.deepEqual({ ...cards[0] }, {
    icon: 'zap', title: 'Headless Core', description: 'Zero global CSS resets.', href: '#headless', badge: '15 KB',
  });
  assert.equal(cards[1].description, 'Drop 1 script tag | 5 shells');
  assert.equal(cards[1].href, '/shells');
  assert.equal(cards[1].badge, 'New');
  assert.equal(cards[2].icon, '');
  assert.equal(cards[2].title, 'Plain Card');
  assert.equal(cards[2].badge, 'Beta');
  assert.deepEqual({ ...cards[3] }, {
    icon: '', title: 'Compact', description: 'Two-column shorthand', href: '', badge: '',
  });
});

// ---------- 9. DK.parseCommandDSL ----------
test('DK.parseCommandDSL generates synced npm/pnpm/yarn/bun commands and preserves piped custom rows', () => {
  const { DK } = loadModule('tools/data/command.js');

  const npx = DK.parseCommandDSL('init demo.html', { pkg: '@tannc26/docs-kit', mode: 'npx' });
  assert.deepEqual([...npx].map(x => [x.id, x.cmd]), [
    ['npm', 'npx @tannc26/docs-kit init demo.html'],
    ['pnpm', 'pnpm dlx @tannc26/docs-kit init demo.html'],
    ['yarn', 'yarn dlx @tannc26/docs-kit init demo.html'],
    ['bun', 'bunx @tannc26/docs-kit init demo.html'],
  ]);

  const add = DK.parseCommandDSL('', { pkg: '@tannc26/docs-kit', mode: 'add' });
  assert.equal(add[0].cmd, 'npm install @tannc26/docs-kit');
  assert.equal(add[1].cmd, 'pnpm add @tannc26/docs-kit');
  assert.equal(add[2].cmd, 'yarn add @tannc26/docs-kit');
  assert.equal(add[3].cmd, 'bun add @tannc26/docs-kit');

  const dev = DK.parseCommandDSL('', { pkg: 'vitest', mode: 'dev' });
  assert.equal(dev[0].cmd, 'npm install -D vitest');
  assert.equal(dev[3].cmd, 'bun add -d vitest');

  const run = DK.parseCommandDSL('--watch', { pkg: 'test', mode: 'run', managers: 'npm,pnpm' });
  assert.deepEqual([...run].map(x => [x.id, x.cmd]), [
    ['npm', 'npm run test --watch'],
    ['pnpm', 'pnpm test --watch'],
  ]);

  const custom = DK.parseCommandDSL(`
    # Install methods
    npm  | npx @tannc26/docs-kit init
    brew | brew install docs-kit
    curl | curl -fsSL https://example.com/install.sh | sh
  `);
  assert.equal(custom.length, 3);
  assert.equal(custom[2].id, 'curl');
  assert.equal(custom[2].cmd, 'curl -fsSL https://example.com/install.sh | sh');
});

// ---------- 10. DK.toMarkdown regressions & new tools ----------
test('DK.toMarkdown spaces heading .num and inline badges, skips form controls, and serializes callout/cards/command', () => {
  const { DK } = loadModule('tools/interactive/copy-md.js');

  const root = h('main', {}, [
    h('h2', {}, [h('span', { class: 'num' }, ['00']), 'Basics', h('a', { class: 'anchor', href: '#basics' }, ['#'])]),
    h('p', {}, [
      h('select', {}, [h('option', {}, ['Last 24 hours']), h('option', {}, ['Last 7 days'])]),
      h('input', { type: 'range', value: '64' }, []),
      h('textarea', {}, ['scratch']),
      h('span', { class: 'badge high' }, ['high']),
      h('span', { class: 'badge med' }, ['med']),
      h('span', { class: 'badge low' }, ['low']),
    ]),
    h('dk-callout', { tone: 'warn', title: 'Watch out' }, [
      h('p', {}, ['Never run without a backup.']),
    ]),
    h('dk-callout', { tone: 'tip' }, [
      h('p', {}, ['Use ', h('code', {}, ['core.js']), ' in headless mode.']),
    ]),
    h('dk-cards', { cols: '2' }, [
      h('dk-card', { icon: 'zap', title: 'Quickstart', badge: 'New', href: '#start' }, ['Start in 10 seconds.']),
      h('dk-card', { title: 'Offline' }, ['Zero network required.']),
    ]),
    h('dk-cards', { cols: '3' }, [], { _raw: 'zap | Fast | Sub-50ms | #fast | 15 KB' }),
    h('dk-command', { pkg: '@tannc26/docs-kit', mode: 'npx' }, ['init demo.html']),
    h('dk-command', {}, [], { _raw: 'npm | npx docs-kit init\nbrew | brew install docs-kit' }),
  ]);

  const md = DK.toMarkdown(root, { ignoreRaw: true });

  assert.ok(md.includes('## 00 Basics'), `expected spaced heading .num, got:\n${md}`);
  assert.ok(!md.includes('00Basics'), 'must not glue .num into heading text');
  assert.ok(md.includes('high med low'), `expected spaced sibling badges, got:\n${md}`);
  assert.ok(!md.includes('highmedlow'), 'must not glue sibling badges');
  assert.ok(!md.includes('Last 24 hours'), 'must skip <select>/<option> controls');
  assert.ok(!md.includes('scratch'), 'must skip <textarea> controls');
  assert.ok(md.includes('> [!WARNING]\n> **Watch out**\n>\n> Never run without a backup.'), `callout warn mismatch:\n${md}`);
  assert.ok(md.includes('> [!TIP]\n> Use `core.js` in headless mode.'), `callout tip mismatch:\n${md}`);
  assert.ok(md.includes('- **[Quickstart](#start)** (New) — Start in 10 seconds.'), `HTML dk-cards mismatch:\n${md}`);
  assert.ok(md.includes('- **Offline** — Zero network required.'), `HTML dk-card without href mismatch:\n${md}`);
  assert.ok(md.includes('```cards cols="3"\nzap | Fast | Sub-50ms | #fast | 15 KB\n```'), `DSL dk-cards mismatch:\n${md}`);
  assert.ok(md.includes('```bash\nnpx @tannc26/docs-kit init demo.html\n```'), `pkg dk-command mismatch:\n${md}`);
  assert.ok(md.includes('```cmd\nnpm | npx docs-kit init\nbrew | brew install docs-kit\n```'), `custom dk-command mismatch:\n${md}`);
});
