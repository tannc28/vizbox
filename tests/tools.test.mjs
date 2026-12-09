// Unit tests for VizBox data & interactive tools (run with: node --test tests/*.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');

function loadModule(relPath, extraCtx = {}) {
  const code = fs.readFileSync(path.join(KIT, relPath), 'utf8');
  const VZ = {
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    slug: s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item',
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
  const win = Object.assign({ VZ }, extraCtx.window || {});
  const ctx = {
    window: win,
    VZ,
    HTMLElement: class {},
    customElements: { get: () => null, define: () => {} },
    document: extraCtx.document || { addEventListener: () => {}, querySelector: () => null },
    console,
  };
  vm.runInNewContext(code, ctx);
  return { VZ, window: win };
}

// Lightweight mock DOM node builder for testing VZ.toMarkdown without external DOM deps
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

// ---------- 1. VZ.parseApiDSL ----------
test('VZ.parseApiDSL parses method, path, summary, auth, try, nested params & responses', () => {
  const { VZ } = loadModule('tools/data/api.js');
  const spec = VZ.parseApiDSL(`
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

test('VZ.parseApiDSL handles multi-line inline brace responses, deprecated flag & req example', () => {
  const { VZ } = loadModule('tools/data/api.js');
  const spec = VZ.parseApiDSL(`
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

// ---------- 2. VZ.parseTreeDSL ----------
test('VZ.parseTreeDSL parses folders, collapsed !, diff/focus markers & inline notes', () => {
  const { VZ } = loadModule('tools/data/tree.js');
  const nodes = VZ.parseTreeDSL(`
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

test('VZ.parseTreeDSL promotes implicit folders when children are indented underneath', () => {
  const { VZ } = loadModule('tools/data/tree.js');
  const nodes = VZ.parseTreeDSL(`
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

// ---------- 3. VZ.parseSchemaDSL ----------
test('VZ.parseSchemaDSL parses pills, defaults, FK -> refs, nested .fields & descriptions', () => {
  const { VZ } = loadModule('tools/data/schema.js');
  const parsed = VZ.parseSchemaDSL(`
    id            uuid        PK       Subscription primary key
    workspace_id  varchar(32) IDX,REQ  FK -> workspaces.id
    seats         int         =10      Licensed seats
    used_seats    int         =0       Active members
    available     int         GEN      seats - used_seats
    meta          jsonb       OPT      Extra metadata
      .source     string!     REQ      Origin service
      .retry      int         =3       Retry budget
    amount        decimal(10,2) REQ    Total billed amount
    legacy_id     varchar(16) DEPRECATED  Drop in v2
    created_at    timestamptz          Creation timestamp
  `);

  assert.equal(parsed.fields.length, 9);

  assert.equal(parsed.fields[0].name, 'id');
  assert.equal(parsed.fields[0].type, 'uuid');
  assert.deepEqual([...parsed.fields[0].flags], ['PK']);
  assert.equal(parsed.fields[0].description, 'Subscription primary key');

  assert.equal(parsed.fields[1].name, 'workspace_id');
  assert.equal(parsed.fields[1].type, 'varchar(32)');
  assert.deepEqual([...parsed.fields[1].flags], ['IDX', 'REQ', 'FK']);
  assert.deepEqual({ ...parsed.fields[1].ref }, { table: 'workspaces', column: 'id' });

  assert.equal(parsed.fields[2].name, 'seats');
  assert.equal(parsed.fields[2].default, '10');
  assert.equal(parsed.fields[2].description, 'Licensed seats');

  assert.equal(parsed.fields[4].name, 'available');
  assert.deepEqual([...parsed.fields[4].flags], ['GEN']);
  assert.equal(parsed.fields[4].description, 'seats - used_seats');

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

test('VZ.parseSchemaDSL parses optional table header directive and inline FK->table.col', () => {
  const { VZ } = loadModule('tools/data/schema.js');
  const parsed = VZ.parseSchemaDSL(`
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

// ---------- 4. VZ.parseKpiDSL ----------
test('VZ.parseKpiDSL parses labels, values, semantic deltas, sparkline series & optional notes', () => {
  const { VZ } = loadModule('tools/data/kpi.js');
  const items = VZ.parseKpiDSL(`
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

// ---------- 5. VZ.toMarkdown ----------
test('VZ.toMarkdown prefers window.__VZ_RAW_MD for whole-page export and serializes DOM + raw DSLs cleanly', () => {
  const { VZ } = loadModule('tools/interactive/copy-md.js', {
    window: { __VZ_RAW_MD: '# Raw Source\n\nOriginal markdown body.' },
  });

  // 1. Whole-page uses __VZ_RAW_MD snapshot
  assert.equal(VZ.toMarkdown(), '# Raw Source\n\nOriginal markdown body.\n');

  // 2. Explicit element root serializes headings, prose, lists, tables, and raw DSLs while stripping SVG/chrome
  const root = h('main', {}, [
    h('nav', { class: 'toc' }, ['Table of contents chrome']),
    h('h1', {}, ['Order API', h('a', { class: 'anchor', href: '#order-api' }, ['#'])]),
    h('p', {}, ['Creates ', h('strong', {}, ['idempotent']), ' orders via ', h('code', {}, ['POST /v1/orders']), '.']),
    h('svg', {}, ['<rect/>']),
    h('vz-copy-md', {}, ['Copy as Markdown']),
    h('vz-api', {}, [], { _raw: 'POST /v1/orders "Create order"\nres 201 { "id": "ord_1" }' }),
    h('vz-tree', { title: 'src/' }, [], { _raw: '+ api.js # Added' }),
    h('vz-schema', { name: 'orders', badge: 'Postgres' }, [], { _raw: 'id uuid PK Primary key' }),
    h('vz-kpi', {}, [], { _raw: 'p95 | 42 ms | -98% ok | 100,42' }),
    h('vz-code', { lang: 'js', file: 'app.js' }, [h('pre', {}, [h('code', {}, ['const x = 1;'])])]),
    h('vz-diagram', { type: 'cycle' }, [], { _raw: 'Build | Ship\nMeasure | Learn' }),
    h('vz-flow', {}, [], {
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

  const md = VZ.toMarkdown(root, { ignoreRaw: true });
  assert.ok(!md.includes('Table of contents chrome'), 'strips nav.toc chrome');
  assert.ok(!md.includes('<rect/>'), 'strips rendered SVGs');
  assert.ok(!md.includes('Copy as Markdown'), 'strips vz-copy-md button');
  assert.ok(md.includes('# Order API'), 'keeps heading without # anchor');
  assert.ok(md.includes('Creates **idempotent** orders via `POST /v1/orders`.'), 'formats inline markdown');
  assert.ok(md.includes('```api\nPOST /v1/orders "Create order"'), 'emits raw vz-api DSL');
  assert.ok(md.includes('```tree title="src/"\n+ api.js # Added\n```'), 'emits raw vz-tree DSL');
  assert.ok(md.includes('```schema name="orders" badge="Postgres"\nid uuid PK Primary key\n```'), 'emits raw vz-schema DSL');
  assert.ok(md.includes('```kpi\np95 | 42 ms | -98% ok | 100,42\n```'), 'emits raw vz-kpi DSL');
  assert.ok(md.includes('```js file="app.js"\nconst x = 1;\n```'), 'emits vz-code block');
  assert.ok(md.includes('```diagram cycle\nBuild | Ship'), 'emits raw vz-diagram DSL');
  assert.ok(md.includes('```flow\nweb [user] "Web" : Client'), 'emits reconstructed vz-flow DSL');
  assert.ok(md.includes('| Key | Value |\n| --- | --- |\n| Mode | Strict |'), 'emits GFM table');
});

// ---------- 6. VZ.parseIllustDSL, VZ_ART_PACK & 8-Pack Registry ----------
test('VZ.parseIllustDSL parses names/URLs, VZ_ART_PACK has 58 valid SVGs, and 8-pack registry + registerIllustPack work', () => {
  const artCtx = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(KIT, 'tools/illustrate/art-pack.js'), 'utf8'), artCtx);
  const pack = artCtx.window.VZ_ART_PACK;

  const { VZ } = loadModule('tools/illustrate/illust.js', { window: { VZ_ART_PACK: pack } });
  const single = VZ.parseIllustDSL('doodle:coffee');
  assert.equal(single.name, 'doodle:coffee');

  const urlSingle = VZ.parseIllustDSL('https://example.com/a.svg');
  assert.equal(urlSingle.src, 'https://example.com/a.svg');

  const multi = VZ.parseIllustDSL(`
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

  // Verify bundled art-pack.js integrity (zero unconverted JSX braces, valid viewBox, all 3 offline packs present)
  const keys = Object.keys(pack);
  assert.equal(keys.length, 58);
  const packs = new Set();
  for (const k of keys) {
    const it = pack[k];
    packs.add(it.pack);
    assert.ok(it.vb && /^\d/.test(it.vb), `${k} missing viewBox`);
    assert.ok(it.svg && it.svg.length > 50, `${k} empty svg`);
    assert.ok(!/\{[^}]+\}/.test(it.svg), `${k} contains unconverted JSX expression`);
  }
  assert.deepEqual([...packs].sort(), ['doodle', 'human', 'spot']);

  // Verify 8 curated packs (58 offline + 268 CDN = 326 total) & custom pack registration
  assert.equal(typeof VZ.listIllustPacks, 'function');
  assert.equal(typeof VZ.registerIllustPack, 'function');
  const packList = VZ.listIllustPacks();
  const byId = Object.fromEntries(packList.map(p => [p.id, p]));
  assert.equal(packList.length, 8);
  assert.equal(byId.doodle.count, 32);
  assert.equal(byId.human.count, 32);
  assert.equal(byId.spot.count, 26);
  assert.equal(byId.flowbite.count, 54);
  assert.equal(byId.gitlab.count, 50);
  assert.equal(byId.peep.count, 36);
  assert.equal(byId.vjy.count, 48);
  assert.equal(byId.carbon.count, 48);
  assert.equal(VZ.listIllusts().length, 326);

  VZ.registerIllustPack('acme', {
    label: 'Acme Pack',
    license: 'MIT',
    resolveUrl: slug => `https://cdn.example.com/${slug}.svg`,
    items: [['rocket', 'Launch rocket']],
  });
  assert.equal(VZ.listIllustPacks().length, 9);
  assert.ok(VZ.listIllusts().some(it => it.name === 'acme:rocket' && it.pack === 'acme'));
});

// ---------- 7. VZ.parseCalloutDSL ----------
test('VZ.parseCalloutDSL parses tones, aliases, metadata headers, GFM alerts & paragraphs', () => {
  const { VZ } = loadModule('tools/interactive/callout.js');

  const basic = VZ.parseCalloutDSL('Pin a version in production.\n\nNever use @latest in CI.', {
    tone: 'warning',
    title: 'Production tip',
  });
  assert.equal(basic.tone, 'warn');
  assert.equal(basic.title, 'Production tip');
  assert.equal(basic.collapsible, false);
  assert.deepEqual([...basic.paragraphs], ['Pin a version in production.', 'Never use @latest in CI.']);

  const meta = VZ.parseCalloutDSL(`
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

  const gfm = VZ.parseCalloutDSL('[!TIP] Fast boot\nUse core.js for zero global CSS.');
  assert.equal(gfm.tone, 'tip');
  assert.equal(gfm.title, 'Fast boot');
  assert.equal(gfm.body, 'Use core.js for zero global CSS.');

  const ok = VZ.parseCalloutDSL('All checks passed.', { tone: 'success' });
  assert.equal(ok.tone, 'ok');
  assert.equal(ok.title, 'Success');
});

// ---------- 8. VZ.parseCardsDSL ----------
test('VZ.parseCardsDSL parses full 5-column rows, 2-column rows, empty icon slots & escaped pipes', () => {
  const { VZ } = loadModule('tools/interactive/cards.js');
  const cards = VZ.parseCardsDSL(`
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

// ---------- 9. VZ.parseCommandDSL ----------
test('VZ.parseCommandDSL generates synced npm/pnpm/yarn/bun commands and preserves piped custom rows', () => {
  const { VZ } = loadModule('tools/data/command.js');

  const npx = VZ.parseCommandDSL('init demo.html', { pkg: 'vizbox', mode: 'npx' });
  assert.deepEqual([...npx].map(x => [x.id, x.cmd]), [
    ['npm', 'npx vizbox init demo.html'],
    ['pnpm', 'pnpm dlx vizbox init demo.html'],
    ['yarn', 'yarn dlx vizbox init demo.html'],
    ['bun', 'bunx vizbox init demo.html'],
  ]);

  const add = VZ.parseCommandDSL('', { pkg: 'vizbox', mode: 'add' });
  assert.equal(add[0].cmd, 'npm install vizbox');
  assert.equal(add[1].cmd, 'pnpm add vizbox');
  assert.equal(add[2].cmd, 'yarn add vizbox');
  assert.equal(add[3].cmd, 'bun add vizbox');

  const dev = VZ.parseCommandDSL('', { pkg: 'vitest', mode: 'dev' });
  assert.equal(dev[0].cmd, 'npm install -D vitest');
  assert.equal(dev[3].cmd, 'bun add -d vitest');

  const run = VZ.parseCommandDSL('--watch', { pkg: 'test', mode: 'run', managers: 'npm,pnpm' });
  assert.deepEqual([...run].map(x => [x.id, x.cmd]), [
    ['npm', 'npm run test --watch'],
    ['pnpm', 'pnpm test --watch'],
  ]);

  const custom = VZ.parseCommandDSL(`
    # Install methods
    npm  | npx vizbox init
    brew | brew install vizbox
    curl | curl -fsSL https://example.com/install.sh | sh
  `);
  assert.equal(custom.length, 3);
  assert.equal(custom[2].id, 'curl');
  assert.equal(custom[2].cmd, 'curl -fsSL https://example.com/install.sh | sh');
});

// ---------- 10. VZ.toMarkdown regressions & new tools ----------
test('VZ.toMarkdown spaces heading .num and inline badges, skips form controls, and serializes callout/cards/command', () => {
  const { VZ } = loadModule('tools/interactive/copy-md.js');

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
    h('vz-callout', { tone: 'warn', title: 'Watch out' }, [
      h('p', {}, ['Never run without a backup.']),
    ]),
    h('vz-callout', { tone: 'tip' }, [
      h('p', {}, ['Use ', h('code', {}, ['core.js']), ' in headless mode.']),
    ]),
    h('vz-cards', { cols: '2' }, [
      h('vz-card', { icon: 'zap', title: 'Quickstart', badge: 'New', href: '#start' }, ['Start in 10 seconds.']),
      h('vz-card', { title: 'Offline' }, ['Zero network required.']),
    ]),
    h('vz-cards', { cols: '3' }, [], { _raw: 'zap | Fast | Sub-50ms | #fast | 15 KB' }),
    h('vz-command', { pkg: 'vizbox', mode: 'npx' }, ['init demo.html']),
    h('vz-command', {}, [], { _raw: 'npm | npx vizbox init\nbrew | brew install vizbox' }),
  ]);

  const md = VZ.toMarkdown(root, { ignoreRaw: true });

  assert.ok(md.includes('## 00 Basics'), `expected spaced heading .num, got:\n${md}`);
  assert.ok(!md.includes('00Basics'), 'must not glue .num into heading text');
  assert.ok(md.includes('high med low'), `expected spaced sibling badges, got:\n${md}`);
  assert.ok(!md.includes('highmedlow'), 'must not glue sibling badges');
  assert.ok(!md.includes('Last 24 hours'), 'must skip <select>/<option> controls');
  assert.ok(!md.includes('scratch'), 'must skip <textarea> controls');
  assert.ok(md.includes('> [!WARNING]\n> **Watch out**\n>\n> Never run without a backup.'), `callout warn mismatch:\n${md}`);
  assert.ok(md.includes('> [!TIP]\n> Use `core.js` in headless mode.'), `callout tip mismatch:\n${md}`);
  assert.ok(md.includes('- **[Quickstart](#start)** (New) — Start in 10 seconds.'), `HTML vz-cards mismatch:\n${md}`);
  assert.ok(md.includes('- **Offline** — Zero network required.'), `HTML vz-card without href mismatch:\n${md}`);
  assert.ok(md.includes('```cards cols="3"\nzap | Fast | Sub-50ms | #fast | 15 KB\n```'), `DSL vz-cards mismatch:\n${md}`);
  assert.ok(md.includes('```bash\nnpx vizbox init demo.html\n```'), `pkg vz-command mismatch:\n${md}`);
  assert.ok(md.includes('```cmd\nnpm | npx vizbox init\nbrew | brew install vizbox\n```'), `custom vz-command mismatch:\n${md}`);
});

// ---------- 9. On-Demand AI Artifact Tools (mindmap, gantt, board, erd, 3d) ----------
test('VZ.parseMindmapDSL parses indented bullets, branch tones, and !collapsed markers', () => {
  const { VZ } = loadModule('tools/illustrate/mindmap.js');
  const root = VZ.parseMindmapDSL(`
    VizBox v0.1
      - Headless Core (accent)
        - @layer vz.*
        - !Zero CSS lock-in
      - On-Demand Visuals (ok)
        - Three.js 3D
  `);
  assert.equal(root.label, 'VizBox v0.1');
  assert.equal(root.children.length, 2);
  assert.equal(root.children[0].tone, 'accent');
  assert.equal(root.children[0].children[1].collapsed, true);
  assert.equal(root.children[0].children[1].tone, 'accent');
  assert.equal(root.children[1].tone, 'ok');
  assert.equal(root.children[1].children[0].label, 'Three.js 3D');
});

test('VZ.parseGanttDSL parses ISO date ranges, abstract unit ranges, milestones & today marker', () => {
  const { VZ } = loadModule('tools/data/gantt.js');
  const iso = VZ.parseGanttDSL(`
    today: 2026-12-09
    group Phase 1
      Core | 2026-12-01..2026-12-06 | 100% | ok
      Ship | 2026-12-12 | milestone | warn | v0.1.0
  `);
  assert.equal(iso.isDate, true);
  assert.equal(iso.tasks.length, 2);
  assert.equal(iso.tasks[0].progress, 100);
  assert.equal(iso.tasks[1].milestone, true);
  assert.equal(iso.tasks[1].note, 'v0.1.0');
  assert.ok(iso.today > iso.minVal && iso.today < iso.maxVal);

  const abs = VZ.parseGanttDSL(`
    today: W2
    group Sprint
      API | W1..W3 | 50% | accent
  `);
  assert.equal(abs.isDate, false);
  assert.equal(abs.unitPrefix, 'W');
  assert.equal(abs.tasks[0].start, 1);
  assert.equal(abs.tasks[0].end, 3);
});

test('VZ.parseBoardDSL parses columns, tones, badges, and notes', () => {
  const { VZ } = loadModule('tools/interactive/board.js');
  const cols = VZ.parseBoardDSL(`
    col Backlog (muted)
      - Offline SQLite | idea | Plugin | WASM pack
    col Shipped (ok)
      - Headless core | ok | 0% lock-in
  `);
  assert.equal(cols.length, 2);
  assert.equal(cols[0].title, 'Backlog');
  assert.equal(cols[0].items[0].tone, 'idea');
  assert.equal(cols[0].items[0].badge, 'Plugin');
  assert.equal(cols[0].items[0].note, 'WASM pack');
  assert.equal(cols[1].items[0].title, 'Headless core');
});

test('VZ.parseErdDSL parses tables, column badges, and cardinality relations', () => {
  const { VZ } = loadModule('tools/data/erd.js');
  const erd = VZ.parseErdDSL(`
    table workspaces (info)
      id uuid PK
      slug varchar(32) UQ
    table deployments (accent)
      id uuid PK
      workspace_id uuid FK
    workspaces.id 1:N deployments.workspace_id : "owns"
  `);
  assert.equal(erd.tables.length, 2);
  assert.deepEqual([...erd.tables[0].cols[0].badges], ['PK']);
  assert.deepEqual([...erd.tables[1].cols[1].badges], ['FK']);
  assert.equal(erd.rels.length, 1);
  assert.equal(erd.rels[0].fromTable, 'workspaces');
  assert.equal(erd.rels[0].fromCol, 'id');
  assert.equal(erd.rels[0].toTable, 'deployments');
  assert.equal(erd.rels[0].toCol, 'workspace_id');
  assert.equal(erd.rels[0].card, '1:N');
  assert.equal(erd.rels[0].label, 'owns');
});

test('VZ.parse3dDSL & compileMathExpr parse 3D layers/surface/globe safely without eval', () => {
  const { VZ } = loadModule('tools/illustrate/scene3d.js');
  const layers = VZ.parse3dDSL(`
    layer Edge (info) : Gate, Agent
    layer API (accent) : Gateway
    link Gate -> Gateway (ok)
  `, 'layers');
  assert.equal(layers.type, 'layers');
  assert.equal(layers.layers.length, 2);
  assert.equal(layers.links[0].from, 'Gate');
  assert.equal(layers.links[0].tone, 'ok');

  const surface = VZ.parse3dDSL(`
    type: surface
    fn: cos(r) * exp(-0.2 * r)
    range: -4..4
  `);
  assert.equal(surface.type, 'surface');
  assert.deepEqual([...surface.range], [-4, 4]);
  const fn = VZ.compileMathExpr(surface.expr);
  assert.ok(Math.abs(fn(0, 0) - 1) < 1e-6);

  const globe = VZ.parse3dDSL(`
    type: globe
    pin San Francisco | 37.77, -122.42 | accent
    pin Tokyo | 35.68, 139.69 | info
    arc San Francisco -> Tokyo | 112 ms
  `);
  assert.equal(globe.points.length, 2);
  assert.equal(globe.arcs[0].label, '112 ms');
});

test('VZ.toMarkdown serializes mindmap, gantt, erd, board, and 3d DSL fences', () => {
  const { VZ } = loadModule('tools/interactive/copy-md.js');
  const root = h('main', {}, [
    h('vz-mindmap', {}, [], { _raw: 'Root\n  - A\n  - B' }),
    h('vz-gantt', {}, [], { _raw: 'Task | W1..W2 | 50%' }),
    h('vz-erd', {}, [], { _raw: 'table a\n  id uuid PK' }),
    h('vz-board', {}, [], { _raw: 'col Done (ok)\n  - Ship' }),
    h('vz-3d', { type: 'surface' }, [], { _raw: 'fn: sin(x) + cos(y)' }),
  ]);
  const md = VZ.toMarkdown(root, { ignoreRaw: true });
  assert.ok(md.includes('```mindmap\nRoot\n  - A\n  - B\n```'));
  assert.ok(md.includes('```gantt\nTask | W1..W2 | 50%\n```'));
  assert.ok(md.includes('```erd\ntable a\n  id uuid PK\n```'));
  assert.ok(md.includes('```board\ncol Done (ok)\n  - Ship\n```'));
  assert.ok(md.includes('```3d surface\nfn: sin(x) + cos(y)\n```'));
});

// ---------- 11. Visual Encyclopedia Pack (10 new zero-dep on-demand tools) ----------
test('VZ.parseMotionDSL parses duration, actors, props, and timed choreography actions', () => {
  const { VZ } = loadModule('tools/illustrate/motion.js');
  const spec = VZ.parseMotionDSL(`
    dur: 6
    width: 460
    actor dev at -150 label="Dev" tone=accent
    prop shelf kind=shelf at -40 label="Cache" tone=ok
    prop db kind=db at 150 label="Postgres" tone=info
    0.0..1.4 : dev walk -> db : "MISS 48ms" (bad)
    1.4..2.2 : dev grab "row #7" (warn)
    4.3..5.6 : dev celebrate "2ms HIT!" (ok)
  `);
  assert.equal(spec.dur, 6);
  assert.equal(spec.width, 460);
  assert.equal(spec.actors.length, 1);
  assert.equal(spec.actors[0].id, 'dev');
  assert.equal(spec.props.length, 2);
  assert.equal(spec.props[1].kind, 'db');
  assert.equal(spec.beats.length, 3);
  assert.equal(spec.beats[0].action, 'walk');
  assert.equal(spec.beats[0].target, 'db');
  assert.equal(spec.beats[2].action, 'celebrate');
  assert.equal(typeof VZ.registerMotion, 'function');
  assert.ok(VZ.motionRig && typeof VZ.motionRig.drawFig === 'function');
});

test('VZ.parseIsoDSL parses single-frame groups, tactile nodes, edges, KPIs & notes and multi-step walkthroughs', () => {
  const { VZ } = loadModule('tools/illustrate/iso.js');
  const single = VZ.parseIsoDSL(`
    group edge "Edge Network" 0,0..1,2 tone=info
    kpi "DAILY USERS" "12M" info
    note "THE BRIEF" : 12M daily users | 2,800 req/s
    node users [crowd]   "Shoppers"   at 0,1 tone=info
    node srv   [server]  "Web Server" at 2,1 tone=warn load=85% badge="! enough?" sub="4 vCPU"
    node web   [cluster] "Web Tier"   at 3,1 tone=accent count=6 load=58%
    node db    [db]      "Postgres"   at 4,1 tone=ok
    users -> srv : "HTTPS" (request)
    srv   -> db  : "SQL" (write, ok, dashed)
    web  <-> db  : "sync" (handshake)
  `);
  assert.equal(single.steps.length, 1);
  assert.equal(single.groups.length, 1);
  assert.equal(single.groups[0].tone, 'info');
  assert.equal(single.kpis.length, 1);
  assert.equal(single.kpis[0].label, 'DAILY USERS');
  assert.equal(single.kpis[0].value, '12M');
  assert.equal(single.kpis[0].tone, 'info');
  assert.equal(single.notes.length, 1);
  assert.equal(single.notes[0].title, 'THE BRIEF');
  assert.deepEqual([...single.notes[0].lines], ['12M daily users', '2,800 req/s']);
  assert.equal(single.nodes.length, 4);
  assert.equal(single.nodes[1].kind, 'server');
  assert.equal(single.nodes[1].load, 85);
  assert.equal(single.nodes[1].badge, '! enough?');
  assert.equal(single.nodes[1].sub, '4 vCPU');
  assert.equal(single.nodes[2].kind, 'cluster');
  assert.equal(single.nodes[2].count, 6);
  assert.equal(single.nodes[2].load, 58);
  assert.equal(single.nodes[3].kind, 'db');
  assert.equal(single.nodes[3].x, 4);
  assert.equal(single.edges.length, 3);
  assert.equal(single.edges[0].type, 'request');
  assert.equal(single.edges[1].label, 'SQL');
  assert.equal(single.edges[1].type, 'write');
  assert.equal(single.edges[1].dashed, true);
  assert.equal(single.edges[2].both, true);
  assert.equal(single.edges[2].type, 'handshake');

  const multi = VZ.parseIsoDSL(`
    step "One server?" badge=PROBLEM
    explain "A single web server saturates under evening bursts."
    tip "Size for 3x peak concurrency."
    kpi "SERVER LOAD" "85%" bad
    note "THE BRIEF" : 12M users | 2,800 req/s
    node users [crowd]  "12M users"  at 0,1 tone=info
    node srv   [server] "Web Server" at 2,1 tone=warn load=85% badge="! enough?"
    users -> srv : "HTTPS" (request)

    step "Scale to Cluster" badge=SOLUTION
    explain "Spread traffic across a 6-node cluster."
    tip "Keep sessions in Redis."
    change + Added Load Balancer
    change - Removed single-server bottleneck
    change ~ Load dropped to 58%
    kpi "CLUSTER LOAD" "58%" ok
    note "RESULT" : Zero SPOF | 3x headroom
    node lb  [gateway] "Load Balancer" at 1,1 tone=accent
    node web [cluster] "Web Tier"      at 3,1 tone=accent count=6 load=58%
    lb -> web : "round-robin" (response)
  `);
  assert.equal(multi.steps.length, 2);
  assert.equal(multi.steps[0].title, 'One server?');
  assert.equal(multi.steps[0].badge, 'PROBLEM');
  assert.equal(multi.steps[0].explain, 'A single web server saturates under evening bursts.');
  assert.equal(multi.steps[0].tip, 'Size for 3x peak concurrency.');
  assert.equal(multi.steps[0].kpis.length, 1);
  assert.equal(multi.steps[0].notes.length, 1);
  assert.equal(multi.steps[0].nodes.length, 2);
  assert.equal(multi.steps[0].edges.length, 1);
  assert.equal(multi.steps[1].title, 'Scale to Cluster');
  assert.equal(multi.steps[1].badge, 'SOLUTION');
  assert.equal(multi.steps[1].changes.length, 3);
  assert.deepEqual([...multi.steps[1].changes].map(c => c.op), ['+', '-', '~']);
  assert.equal(multi.steps[1].changes[0].text, 'Added Load Balancer');
  assert.equal(multi.steps[1].kpis[0].value, '58%');
  assert.deepEqual([...multi.steps[1].notes[0].lines], ['Zero SPOF', '3x headroom']);
  assert.equal(multi.steps[1].nodes[1].count, 6);
  assert.equal(multi.steps[1].edges[0].type, 'response');
  // Top-level fields mirror step 0
  assert.equal(multi.nodes.length, 2);
  assert.equal(multi.kpis[0].value, '85%');

  // Custom shapes, icons, hex colors & open JS registries
  const custom = VZ.parseIsoDSL(`
    group gpu "GPU Mesh" 2,0..5,2 color="#7c3aed"
    node launch [custom] "Launchpad" at 0,1 shape=pill icon="emoji:🚀" color="#ec4899"
    node pod    [custom] "H100 Pod"  at 3,1 shape=tall icon="cpu"      color="#7c3aed" load=78%
    node vault  [custom] "Vault"     at 5,1 shape=stack icon="svg:<circle cx='12' cy='12' r='6'/>"
    launch -> pod : "infer" (request)
  `);
  assert.equal(custom.groups[0].color, '#7c3aed');
  assert.equal(custom.nodes[0].shape, 'pill');
  assert.equal(custom.nodes[0].icon, 'emoji:🚀');
  assert.equal(custom.nodes[0].color, '#ec4899');
  assert.equal(custom.nodes[1].shape, 'tall');
  assert.equal(custom.nodes[1].icon, 'cpu');
  assert.equal(custom.nodes[1].color, '#7c3aed');
  assert.equal(custom.nodes[1].load, 78);
  assert.equal(custom.nodes[2].shape, 'stack');
  assert.equal(custom.nodes[2].icon, "svg:<circle cx='12' cy='12' r='6'/>");
  assert.equal(custom.nodes[2].color, '');
  assert.equal(typeof VZ.registerIsoIcon, 'function');
  assert.equal(typeof VZ.registerIsoKind, 'function');
});

test('VZ.parseMagicCodeDSL parses multi-step code sections with titles and notes', () => {
  const { VZ } = loadModule('tools/data/magic-code.js');
  const steps = VZ.parseMagicCodeDSL(`
    --- 1. Sync call | Risk: holds DB lock
    const x = await fetch(url);
    --- 2. Retry wrapper | Safe: exponential backoff
    const x = await retry(() => fetch(url));
  `);
  assert.equal(steps.length, 2);
  assert.equal(steps[0].title, '1. Sync call');
  assert.equal(steps[0].note, 'Risk: holds DB lock');
  assert.match(steps[1].code, /retry/);
});

test('VZ.parseRoadmapDSL parses spine milestones, child statuses & descriptions', () => {
  const { VZ } = loadModule('tools/interactive/roadmap.js');
  const groups = VZ.parseRoadmapDSL(`
    - Foundations (accent)
      - HTTP & DNS [done] | TLS & lifecycle
      - Indexes [learning] | B-Tree
    - Distributed Systems (info)
      - Outbox | Reliable events
  `);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].tone, 'accent');
  assert.equal(groups[0].items.length, 2);
  assert.equal(groups[0].items[0].status, 'done');
  assert.equal(groups[0].items[1].status, 'learning');
  assert.equal(groups[1].items[0].status, 'todo');
});

test('VZ.parsePacketDSL parses explicit bit ranges and +N width shorthands', () => {
  const { VZ } = loadModule('tools/data/packet.js');
  const explicit = VZ.parsePacketDSL(`
    0-15: Source Port (info)
    16-31: Destination Port (info)
    32-63: Sequence Number (accent)
  `);
  assert.equal(explicit.length, 3);
  assert.equal(explicit[0].start, 0);
  assert.equal(explicit[0].end, 15);
  assert.equal(explicit[2].end, 63);
  assert.equal(explicit[2].tone, 'accent');

  const widths = VZ.parsePacketDSL(`
    +8: Magic (accent)
    +16: Length (ok)
  `);
  assert.equal(widths[0].start, 0);
  assert.equal(widths[0].end, 7);
  assert.equal(widths[1].start, 8);
  assert.equal(widths[1].end, 23);
});

test('VZ.parseRailroadDSL parses sequences, choices, optionals, and repetition loops', () => {
  const { VZ } = loadModule('tools/data/railroad.js');
  const ast = VZ.parseRailroadDSL('"SELECT" ( "DISTINCT" | "ALL" )? column ( "," column )* "FROM" table');
  assert.equal(ast.kind, 'seq');
  assert.equal(ast.items.length, 6);
  assert.equal(ast.items[0].kind, 'term');
  assert.equal(ast.items[0].text, 'SELECT');
  assert.equal(ast.items[1].kind, 'opt');
  assert.equal(ast.items[1].item.kind, 'choice');
  assert.equal(ast.items[3].kind, 'opt');
  assert.equal(ast.items[3].item.kind, 'rep');
});

test('VZ.parseAlgoDSL parses structure type, values, highlights, pointers & notes', () => {
  const { VZ } = loadModule('tools/interactive/algo.js');
  const algo = VZ.parseAlgoDSL(`
    type: array
    step "Check mid" : [2, 5, 8, 12, 23] | hi=2 | dim=0,1 | ptr=L:0,M:2,R:4 | note="8 < 23"
    step "Found!"    : [2, 5, 8, 12, 23] | ok=4 | ptr=M:4
  `);
  assert.equal(algo.type, 'array');
  assert.equal(algo.steps.length, 2);
  assert.deepEqual([...algo.steps[0].values], ['2', '5', '8', '12', '23']);
  assert.equal(algo.steps[0].hi.has(2), true);
  assert.equal(algo.steps[0].dim.has(1), true);
  assert.equal(algo.steps[0].ptrs.length, 3);
  assert.equal(algo.steps[0].note, '8 < 23');
  assert.equal(algo.steps[1].ok.has(4), true);
});

test('VZ.parseGitDSL parses branches, commits, checkouts, tags & merges', () => {
  const { VZ } = loadModule('tools/flow/git.js');
  const git = VZ.parseGitDSL(`
    branch main
    commit "init" tag="v0.1.0"
    branch feat/api
    commit "add route"
    checkout main
    merge feat/api "release" tag="v0.2.0"
  `);
  assert.equal(git.branches.length, 2);
  assert.equal(git.commits.length, 3);
  assert.equal(git.commits[0].tag, 'v0.1.0');
  assert.equal(git.commits[2].parents.length, 2);
  assert.equal(git.commits[2].tag, 'v0.2.0');
  assert.equal(git.head, 'main');
});

test('VZ.parseFsmDSL parses initial/final states and directed event transitions', () => {
  const { VZ } = loadModule('tools/flow/fsm.js');
  const fsm = VZ.parseFsmDSL(`
    state Idle (initial)
    state Paid (ok, final)
    Idle -> Paid : CAPTURE (ok)
  `);
  assert.equal(fsm.states.length, 2);
  assert.equal(fsm.states[0].id, 'Idle');
  assert.equal(fsm.states[0].initial, true);
  assert.equal(fsm.states[1].final, true);
  assert.equal(fsm.transitions.length, 1);
  assert.equal(fsm.transitions[0].event, 'CAPTURE');
  assert.equal(fsm.transitions[0].tone, 'ok');
});

test('VZ.parseSankeyDSL parses weighted links and tones', () => {
  const { VZ } = loadModule('tools/data/sankey.js');
  const flows = VZ.parseSankeyDSL(`
    Organic -> Signups : 42 (accent)
    Referral -> Signups : 18 (info)
    Signups -> Active : 38 (ok)
  `);
  assert.equal(flows.length, 3);
  assert.equal(flows[0].from, 'Organic');
  assert.equal(flows[0].to, 'Signups');
  assert.equal(flows[0].value, 42);
  assert.equal(flows[2].tone, 'ok');
});

test('VZ.toMarkdown serializes all 10 new Encyclopedia Pack components cleanly', () => {
  const { VZ } = loadModule('tools/interactive/copy-md.js');
  const root = h('main', {}, [
    h('vz-motion', { preset: 'cache', play: 'loop' }, []),
    h('vz-iso', { title: 'Cloud' }, [], { _raw: 'node a [service] "A" at 0,0' }),
    h('vz-magic-code', { lang: 'js', title: 'Step' }, [], { _raw: '--- 1\nconst a = 1;' }),
    h('vz-roadmap', { title: 'Path' }, [], { _raw: '- Core\n  - HTTP [done]' }),
    h('vz-packet', { bits: '32', title: 'TCP' }, [], { _raw: '0-15: Port (info)' }),
    h('vz-railroad', { title: 'SQL' }, [], { _raw: '"SELECT" col' }),
    h('vz-algo', { title: 'Search' }, [], { _raw: 'step "s1" : [1, 2]' }),
    h('vz-git', { title: 'History' }, [], { _raw: 'commit "init"' }),
    h('vz-fsm', { title: 'Order' }, [], { _raw: 'Idle -> Paid : PAY' }),
    h('vz-sankey', { title: 'Flow', unit: 'k' }, [], { _raw: 'A -> B : 10' }),
  ]);
  const md = VZ.toMarkdown(root, { ignoreRaw: true });
  assert.ok(md.includes('```motion cache play=loop\npreset: cache\n```'));
  assert.ok(md.includes('```iso title="Cloud"\nnode a [service] "A" at 0,0\n```'));
  assert.ok(md.includes('```magic-code js title="Step"\n--- 1\nconst a = 1;\n```'));
  assert.ok(md.includes('```roadmap title="Path"\n- Core\n  - HTTP [done]\n```'));
  assert.ok(md.includes('```packet bits=32 title="TCP"\n0-15: Port (info)\n```'));
  assert.ok(md.includes('```railroad title="SQL"\n"SELECT" col\n```'));
  assert.ok(md.includes('```algo title="Search"\nstep "s1" : [1, 2]\n```'));
  assert.ok(md.includes('```git title="History"\ncommit "init"\n```'));
  assert.ok(md.includes('```fsm title="Order"\nIdle -> Paid : PAY\n```'));
  assert.ok(md.includes('```sankey title="Flow" unit="k"\nA -> B : 10\n```'));
});
