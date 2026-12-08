# Security Policy

## Supported Versions

Security updates are provided for the latest release line:

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |
| `< 1.0.0` | No |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report vulnerabilities privately via **GitHub Security Advisories**:

- https://github.com/tannc28/vizbox/security/advisories/new

Please include:

1. A description of the vulnerability and its potential impact.
2. Minimal HTML, DSL, CLI, or MCP reproduction steps.
3. Affected browser, Node.js version, or environment details.

We aim to acknowledge reports within **48 hours** and provide a remediation plan or patch timeline within **7 days**.

## Security Architecture & Threat Model

**VizBox** (`vizbox`) is designed primarily for author-controlled web pages, AI artifacts, documentation, explainers, specs, and local developer workflows. The runtime enforces the following boundaries by default:

### 1. `<vz-preview>` Sandboxed Execution
- Live HTML/CSS/JS demos render inside an `<iframe srcdoc="…">` configured with:
  ```html
  sandbox="allow-scripts allow-forms allow-modals"
  ```
- `allow-same-origin` is intentionally **omitted**, placing previewed code in an opaque origin isolated from the host page's DOM, cookies, `localStorage`, and authenticated APIs.
- Automatic height adjustment communicates solely via structured `postMessage` height updates matched against a per-instance ID.

### 2. Zero-`eval` Reactive Expressions (`<vz-state>` / `<vz-out>`)
- `<vz-state>` evaluates expressions using a custom recursive-descent tokenizer and parser (`tools/interactive/state.js`) with an explicit numeric/math whitelist (`round`, `floor`, `ceil`, `abs`, `min`, `max`, `pow`, `sqrt`, `clamp`).
- It **never** calls `eval()`, `new Function()`, or dynamic property-chain traversal, preventing arbitrary JavaScript execution inside reactive expressions.

### 3. Remote SVG Sanitization (`<vz-illust>`)
- Offline packs (`doodle:*`, `human:*`, `spot:*`) ship statically inside `tools/illustrate/art-pack.js`.
- On-demand CDN packs (`flowbite:*`, `gitlab:*`) fetched from jsDelivr are parsed with `DOMParser('image/svg+xml')` and sanitized before mounting:
  - Removes `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, and `<embed>` elements.
  - Strips all `on*` event handler attributes and `javascript:` `href`/`xlink:href` URIs.
  - Scopes internal SVG `id` attributes and `url(#…)` references per widget instance.

### 4. Mermaid `securityLevel`
- To support rich HTML labels and interactive diagrams in trusted author-controlled pages, `core.js` initializes Mermaid with `securityLevel: 'loose'` by default.
- If your application renders **untrusted user-supplied Mermaid input**, override this before boot or via `VZ.configure()`:
  ```js
  window.VZ_CONFIG = {
    mermaid: { securityLevel: 'strict' } // or 'sandbox'
  };
  ```

### 5. Author-Controlled Markdown & HTML
- `<script type="text/markdown">`, `<vz-md>`, and custom HTML inside `<vz-*>` components assume trusted page authors (standard for static sites and AI artifacts).
- If you embed untrusted third-party Markdown into a shared web application, sanitize the rendered HTML (for example with DOMPurify) prior to mounting.

### 6. Supply-Chain Integrity
- All 30 vendored runtime libraries in `vendor/` are pinned by exact version and SHA-256 digest in `vendor/manifest.json` and verified on every CI run (`python3 bin/vendor-fetch.py`).
- Official npm releases (`vizbox`) are published directly from GitHub Actions with `--provenance`.
