/**
 * TypeScript definitions for @tannc26/docs-kit v1.0
 *
 * Covers:
 *   - window.DK / window.Docs runtime API & DKConfig
 *   - All tool extension hooks, exporters (exportSVG / exportPNG), and DSL parsers
 *   - HTMLElementTagNameMap & JSX.IntrinsicElements for all 51+ <dk-*> web components
 */

export type DKTheme = 'light' | 'paper' | 'mono' | 'sepia' | 'dark' | 'blueprint' | (string & {});
export type DKShell = 'doc' | 'blog' | 'magazine' | 'slides' | 'bento' | 'none' | (string & {});
export type DKDensity = 'compact' | 'default' | 'airy';
export type DKTone = 'accent' | 'info' | 'ok' | 'warn' | 'bad' | 'danger' | 'idea' | 'muted' | 'note' | 'tip' | 'neutral';
export type DKVisualStyle = 'clean' | 'sketch';
export type DKBodyStyle = 'editorial' | 'flat' | 'bean' | 'stick';

export interface DKConfig {
  theme?: DKTheme | null;
  themes?: DKTheme[];
  shell?: DKShell;
  chrome?: 'full' | 'minimal' | 'none';
  density?: DKDensity;
  mermaid?: Record<string, unknown>;
  echarts?: Record<string, unknown>;
  rough?: Record<string, unknown>;
  labels?: Record<string, string>;
  eager?: boolean;
}

export interface DKToolSpec {
  path: string;
  needs?: string[];
  eager?: boolean;
  css?: boolean;
  aliases?: string[];
}

export interface DKLibSpec {
  js?: string[];
  css?: string[];
  needs?: string[];
}

export interface DKButtonOptions {
  iconOnly?: boolean;
  cls?: string;
  sm?: boolean;
}

export interface DKPlayerHandle {
  el: HTMLDivElement;
  at(index: number, total: number): void;
  whole(total: number): void;
  text(message?: string): void;
  playing(isPlaying: boolean): void;
}

export interface DKStepperHandle {
  el: HTMLDivElement;
  at(index: number): void;
}

export interface DKPayloadResult {
  text: string;
  type: string;
  holder: Element | null;
}

export interface DKExportSVGOptions {
  filename?: string;
  mode?: 'copy' | 'download';
}

export interface DKExportPNGOptions {
  filename?: string;
  scale?: number;
  mode?: 'copy' | 'download';
  bg?: string;
}

export interface DKAttachExportBarOptions {
  filename?: string;
  lightbox?: boolean;
}

export interface DKLightboxOptions {
  node?: Element | null;
  exportable?: boolean;
  filename?: string;
  keepFlow?: boolean;
}

export interface DKIllustDef {
  vb: string;
  svg: string;
  pack?: string;
  label?: string;
}

export interface DKIllustItem {
  name: string;
  pack: string;
  label: string;
  offline: boolean;
}

export type DKFenceRenderer = (code: string, meta: string, lang: string) => string;
export type DKStampRenderer = (
  el: (tag: string, attrs?: Record<string, string | number>, text?: string) => SVGElement,
  opts?: Record<string, unknown>,
) => SVGElement | SVGElement[] | string;
export type DKDiagramRenderer = (
  svg: SVGSVGElement,
  data: unknown,
  opts: Record<string, unknown>,
) => void;

export interface DKRuntime {
  readonly _core: boolean;
  readonly version: string;
  readonly base: string;
  readonly shared: string;
  readonly config: DKConfig;
  ready: boolean;

  stamps: Map<string, DKStampRenderer | string>;
  diagrams: Map<string, DKDiagramRenderer>;
  fences: Map<string, DKFenceRenderer>;
  shells: Record<string, string>;
  icons: Record<string, string>;
  illusts?: Map<string, DKIllustDef>;

  configure(opts?: DKConfig): DKRuntime;
  define(tag: string, ctor: CustomElementConstructor, ...aliases: string[]): void;
  registerTool(tag: string, spec: DKToolSpec): void;
  registerLib(name: string, spec: DKLibSpec): void;
  registerFence(lang: string, fn: DKFenceRenderer): DKRuntime;
  registerIcon(name: string, svgInner: string): DKRuntime;
  registerStamp(name: string, fnOrSvg: DKStampRenderer | string): DKRuntime;
  registerDiagram(type: string, fn: DKDiagramRenderer): DKRuntime;
  registerShell(name: string, cssPath: string): DKRuntime;
  registerTheme(name: string, vars: Record<string, string>): void;
  registerIllust?(name: string, def: DKIllustDef): void;
  listIllusts?(): DKIllustItem[];

  theme(): DKTheme;
  isDark(): boolean;
  setTheme(name: DKTheme, opts?: { persist?: boolean; silent?: boolean }): void;
  cycleTheme(order?: DKTheme[]): void;
  token(name: string, el?: Element): string;

  esc(value: unknown): string;
  norm(value: unknown): string;
  slug(value: unknown): string;
  dedent(text?: string): string;
  copy(str: string): Promise<boolean>;
  toast(msg: string): void;
  fail(el: Element, msg: string): void;

  t(key: string, vars?: Record<string, string | number>): string;
  icon(name: string): string;
  button(action: string, iconName: string, label: string, opts?: DKButtonOptions): string;
  player(opts?: { all?: boolean }): DKPlayerHandle;
  stepper(labels: string[]): DKStepperHandle;
  rangeFill(range: HTMLInputElement): void;

  loadScript(src: string): Promise<void>;
  loadCss(href: string): Promise<void>;
  lib(name: string): Promise<void>;
  use(tag: string): Promise<unknown[]>;
  hljsLang(lang: string): Promise<boolean>;
  hljsTheme(): Promise<void>;

  payload(el: Element): DKPayloadResult;
  rows(el: Element): Promise<string[][]>;

  serializeSVG(svgEl: SVGElement): string;
  exportSVG(svgEl: SVGElement | null, opts?: DKExportSVGOptions): Promise<string | undefined>;
  exportPNG?(svgEl: SVGElement | null, opts?: DKExportPNGOptions): Promise<Blob | undefined>;
  attachExportBar(
    container: Element,
    getSvg: () => SVGElement | null,
    opts?: DKAttachExportBarOptions,
  ): HTMLDivElement;
  openLightbox(triggerEl: Element, opts?: DKLightboxOptions): void;

  mermaid(opts?: { look?: 'classic' | 'handDrawn'; layout?: string }): Promise<unknown>;
  drawMermaid(nodes: Iterable<Element>, opts?: { force?: boolean }): Promise<void>;

  scan(root?: ParentNode): Promise<void>;
  loadAll(): Promise<unknown[]>;
  enhance(root?: ParentNode): void;
  exportMarkdown(root?: ParentNode): string;
  toMarkdown?(root?: ParentNode): string;

  // Pure DSL parsers & safe expression evaluator exposed by tool modules
  evalExpr?(expr: string, scope: Record<string, unknown>): unknown;
  parseSceneDSL?(text: string): unknown[];
  parseFlowDSL?(text: string): { zones: unknown[]; nodes: unknown[]; hops: unknown[] };
  parseDiagramLines?(text: string): Array<{ title: string; detail: string; extra?: string }>;
  parseDiagramKeyed?(text: string): Record<string, string[]>;
  parseIllustDSL?(text: string): Record<string, string>;
  parseApiDSL?(text: string): Record<string, unknown>;
  parseSchemaDSL?(text: string): Record<string, unknown>;
  parseTreeDSL?(text: string): unknown[];
  parseKpiDSL?(text: string): unknown[];
  parseCalloutDSL?(text: string): Record<string, unknown>;
  parseCardsDSL?(text: string): unknown[];
  parseCommandDSL?(text: string): Array<{ label: string; command: string }>;
}

// ============================================================================
// Web Component Element & JSX Attribute Definitions (all 51+ <dk-*> tags)
// ============================================================================

export interface DKBaseAttributes {
  id?: string;
  class?: string;
  className?: string;
  style?: string | Record<string, string | number>;
  title?: string;
  slot?: string;
  hidden?: boolean;
  tabIndex?: number | string;
  role?: string;
  children?: unknown;
  [attr: `data-${string}`]: unknown;
  [attr: `aria-${string}`]: unknown;
}

export interface DKIllustAttributes extends DKBaseAttributes {
  name?: string;
  tone?: DKTone;
  height?: number | string;
  align?: 'left' | 'center' | 'right';
  caption?: string;
  frame?: 'card' | 'none';
  flip?: boolean | string;
  exportable?: boolean | 'true' | 'false';
}

export interface DKSceneAttributes extends DKBaseAttributes {
  style?: DKVisualStyle | (string & {});
  body?: DKBodyStyle;
  backdrop?: 'none' | 'dots' | 'grid';
  layout?: 'strip' | 'stage';
  cols?: number | string;
  height?: number | string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface DKPanelAttributes extends DKBaseAttributes {
  title?: string;
  cols?: number | string;
}

export interface DKActorAttributes extends DKBaseAttributes {
  body?: DKBodyStyle;
  hair?: 'short' | 'bob' | 'part' | 'wave' | 'bun' | 'cap' | 'none';
  glasses?: boolean | string;
  pose?: string;
  mood?: string;
  prop?: string;
  fx?: string;
  at?: string;
  tone?: DKTone;
  say?: string;
  think?: string;
  label?: string;
  flip?: boolean | string;
  scale?: number | string;
}

export interface DKPropAttributes extends DKBaseAttributes {
  kind?: string;
  fov?: 'right' | 'left' | 'down' | 'up';
  at?: string;
  tone?: DKTone;
  label?: string;
  scale?: number | string;
}

export interface DKLinkAttributes extends DKBaseAttributes {
  from?: string;
  to?: string;
  curve?: 'up' | 'down' | 'straight';
  tone?: DKTone;
  dashed?: boolean | string;
  label?: string;
}

export interface DKDiagramAttributes extends DKBaseAttributes {
  type?: 'cycle' | 'iceberg' | 'quadrant' | 'pyramid' | 'funnel' | 'venn' | 'scale' | (string & {});
  style?: DKVisualStyle | (string & {});
  title?: string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface DKSvgAttributes extends DKBaseAttributes {
  sketch?: boolean | string;
  style?: DKVisualStyle | (string & {});
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface DKExcalidrawAttributes extends DKBaseAttributes {
  src?: string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface DKFigureAttributes extends DKBaseAttributes {
  caption?: string;
  dark?: 'dim' | 'paper' | 'invert' | 'none';
  exportable?: boolean | 'true' | 'false';
}

export interface DKFlowAttributes extends DKBaseAttributes {
  route?: 'ortho' | 'curve' | 'straight';
  style?: DKVisualStyle | (string & {});
  static?: boolean | string;
  caption?: string;
  src?: string;
}

export interface DKArrowAttributes extends DKBaseAttributes {
  from?: string;
  to?: string;
  route?: 'curve' | 'elbow' | 'straight';
  label?: string;
  tone?: DKTone;
  dashed?: boolean | string;
  scope?: string;
}

export interface DKSeqAttributes extends DKBaseAttributes {
  caption?: string;
  src?: string;
}

export interface DKGraphAttributes extends DKBaseAttributes {
  height?: number | string;
  layout?: string;
  src?: string;
  caption?: string;
}

export interface DKPreviewAttributes extends DKBaseAttributes {
  title?: string;
  editable?: boolean | string;
  height?: number | string;
  viewport?: 'desktop' | 'tablet' | 'mobile';
  src?: string;
}

export interface DKMockAttributes extends DKBaseAttributes {
  url?: string;
  title?: string;
  wireframe?: boolean | string;
  chrome?: 'browser' | 'window' | 'minimal' | 'none';
  state?: string;
}

export interface DKDeviceAttributes extends DKBaseAttributes {
  kind?: 'phone' | 'tablet' | 'laptop' | 'browser';
  title?: string;
  url?: string;
  landscape?: boolean | string;
  dark?: boolean | string;
}

export interface DKStateAttributes extends DKBaseAttributes {
  init?: string;
  src?: string;
}

export interface DKSliderAttributes extends DKBaseAttributes {
  name?: string;
  label?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  value?: number | string;
  unit?: string;
}

export interface DKToggleAttributes extends DKBaseAttributes {
  name?: string;
  label?: string;
  checked?: boolean | string;
}

export interface DKSelectAttributes extends DKBaseAttributes {
  name?: string;
  label?: string;
  options?: string;
  value?: string;
}

export interface DKOutAttributes extends DKBaseAttributes {
  expr?: string;
  format?: string;
  unit?: string;
  prefix?: string;
  suffix?: string;
}

export interface DKSidenoteAttributes extends DKBaseAttributes {
  label?: string;
  open?: boolean | string;
}

export interface DKVideoAttributes extends DKBaseAttributes {
  src?: string;
  title?: string;
  poster?: string;
  ratio?: string;
}

export interface DKTabsAttributes extends DKBaseAttributes {
  sync?: string;
  active?: number | string;
}

export interface DKCompareAttributes extends DKBaseAttributes {
  mode?: 'side' | 'slider';
  before?: string;
  after?: string;
  split?: number | string;
}

export interface DKDrawerAttributes extends DKBaseAttributes {
  for?: string;
  title?: string;
  side?: 'right' | 'left';
  width?: number | string;
}

export interface DKPeekAttributes extends DKBaseAttributes {
  title?: string;
  label?: string;
  tone?: DKTone;
  open?: boolean | string;
}

export interface DKNoteAttributes extends DKBaseAttributes {
  for?: string;
  label?: string;
  tone?: DKTone;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export interface DKMarkAttributes extends DKBaseAttributes {
  type?: 'highlight' | 'underline' | 'box' | 'circle' | 'strike-through' | 'crossed-off' | 'bracket';
  color?: string;
  tone?: DKTone;
  animate?: boolean | string;
}

export interface DKTermAttributes extends DKBaseAttributes {
  def?: string;
  name?: string;
}

export interface DKGlossaryAttributes extends DKBaseAttributes {
  title?: string;
  empty?: string;
}

export interface DKTimelineAttributes extends DKBaseAttributes {
  compact?: boolean | string;
  layout?: 'vertical' | 'horizontal';
}

export interface DKStepsAttributes extends DKBaseAttributes {
  static?: boolean | string;
  autoplay?: boolean | string;
  interval?: number | string;
  active?: number | string;
}

export interface DKScrollyAttributes extends DKBaseAttributes {
  sticky?: 'left' | 'right';
  offset?: number | string;
}

export interface DKTourAttributes extends DKBaseAttributes {
  label?: string;
}

export interface DKZoomAttributes extends DKBaseAttributes {
  min?: number | string;
  max?: number | string;
  height?: number | string;
}

export interface DKCopyMdAttributes extends DKBaseAttributes {
  label?: string;
  target?: string;
}

export interface DKCalloutAttributes extends DKBaseAttributes {
  tone?: 'note' | 'tip' | 'info' | 'warn' | 'danger' | 'ok';
  title?: string;
  collapsible?: boolean | string;
  open?: boolean | string;
  icon?: string;
}

export interface DKCardsAttributes extends DKBaseAttributes {
  cols?: number | string;
  compact?: boolean | string;
}

export interface DKCardAttributes extends DKBaseAttributes {
  icon?: string;
  title?: string;
  badge?: string;
  href?: string;
  target?: string;
  tone?: DKTone;
}

export interface DKChartAttributes extends DKBaseAttributes {
  type?: 'line' | 'bar' | 'hbar' | 'area' | 'pie' | 'donut' | 'scatter' | (string & {});
  height?: number | string;
  title?: string;
  src?: string;
  stacked?: boolean | string;
  x?: string;
  y?: string;
}

export interface DKTableAttributes extends DKBaseAttributes {
  src?: string;
  sortable?: boolean | string;
  filter?: boolean | string;
  pin?: number | string;
  wide?: boolean | string;
  caption?: string;
}

export interface DKCodeAttributes extends DKBaseAttributes {
  lang?: string;
  file?: string;
  title?: string;
  lines?: boolean | string;
  mark?: string;
  focus?: string;
  diff?: boolean | string;
  src?: string;
  copy?: boolean | string;
}

export interface DKApiAttributes extends DKBaseAttributes {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | (string & {});
  path?: string;
  base?: string;
  try?: boolean | string;
  src?: string;
}

export interface DKTreeAttributes extends DKBaseAttributes {
  title?: string;
  open?: boolean | string;
  src?: string;
}

export interface DKSchemaAttributes extends DKBaseAttributes {
  title?: string;
  kind?: 'table' | 'type' | 'interface' | 'json' | (string & {});
  src?: string;
}

export interface DKKpiAttributes extends DKBaseAttributes {
  cols?: number | string;
  compact?: boolean | string;
  src?: string;
}

export interface DKDiffAttributes extends DKBaseAttributes {
  file?: string;
  mode?: 'side' | 'unified';
  lang?: string;
}

export interface DKJsonAttributes extends DKBaseAttributes {
  open?: number | string;
  depth?: number | string;
  title?: string;
  src?: string;
}

export interface DKMathAttributes extends DKBaseAttributes {
  display?: boolean | string;
  block?: boolean | string;
}

export interface DKCronAttributes extends DKBaseAttributes {
  expr?: string;
}

export interface DKCastAttributes extends DKBaseAttributes {
  src?: string;
  cols?: number | string;
  rows?: number | string;
  speed?: number | string;
  poster?: string;
  autoplay?: boolean | string;
  loop?: boolean | string;
}

export interface DKVegaAttributes extends DKBaseAttributes {
  height?: number | string;
  src?: string;
  renderer?: 'svg' | 'canvas';
}

export interface DKMapAttributes extends DKBaseAttributes {
  height?: number | string;
  basemap?: string;
  center?: string;
  zoom?: number | string;
  src?: string;
  tour?: boolean | string;
}

export interface DKIconAttributes extends DKBaseAttributes {
  name?: string;
  size?: number | string;
  color?: string;
  'stroke-width'?: number | string;
}

export interface DKCommandAttributes extends DKBaseAttributes {
  pkg?: string;
  mode?: 'npx' | 'add' | 'dev' | 'run' | 'global' | (string & {});
  sync?: string;
  copy?: boolean | string;
  title?: string;
}

export interface DKIntrinsicElements {
  // Illustrate
  'dk-illust': DKIllustAttributes;
  'dk-scene': DKSceneAttributes;
  'dk-panel': DKPanelAttributes;
  'dk-actor': DKActorAttributes;
  'dk-prop': DKPropAttributes;
  'dk-link': DKLinkAttributes;
  'dk-diagram': DKDiagramAttributes;
  'dk-svg': DKSvgAttributes;
  'dk-sketch': DKSvgAttributes;
  'dk-excalidraw': DKExcalidrawAttributes;
  'dk-figure': DKFigureAttributes;

  // Flow
  'dk-flow': DKFlowAttributes;
  'dk-arrow': DKArrowAttributes;
  'dk-seq': DKSeqAttributes;
  'dk-graph': DKGraphAttributes;

  // Web
  'dk-preview': DKPreviewAttributes;
  'dk-mock': DKMockAttributes;
  'dk-device': DKDeviceAttributes;

  // Interactive
  'dk-state': DKStateAttributes;
  'dk-slider': DKSliderAttributes;
  'dk-toggle': DKToggleAttributes;
  'dk-select': DKSelectAttributes;
  'dk-out': DKOutAttributes;
  'dk-sidenote': DKSidenoteAttributes;
  'dk-video': DKVideoAttributes;
  'dk-tabs': DKTabsAttributes;
  'dk-compare': DKCompareAttributes;
  'dk-drawer': DKDrawerAttributes;
  'dk-peek': DKPeekAttributes;
  'dk-note': DKNoteAttributes;
  'dk-mark': DKMarkAttributes;
  'dk-term': DKTermAttributes;
  'dk-glossary': DKGlossaryAttributes;
  'dk-timeline': DKTimelineAttributes;
  'dk-steps': DKStepsAttributes;
  'dk-scrolly': DKScrollyAttributes;
  'dk-tour': DKTourAttributes;
  'dk-zoom': DKZoomAttributes;
  'dk-copy-md': DKCopyMdAttributes;
  'dk-callout': DKCalloutAttributes;
  'dk-cards': DKCardsAttributes;
  'dk-card': DKCardAttributes;

  // Data
  'dk-chart': DKChartAttributes;
  'dk-table': DKTableAttributes;
  'dk-code': DKCodeAttributes;
  'dk-api': DKApiAttributes;
  'dk-tree': DKTreeAttributes;
  'dk-schema': DKSchemaAttributes;
  'dk-kpi': DKKpiAttributes;
  'dk-diff': DKDiffAttributes;
  'dk-json': DKJsonAttributes;
  'dk-math': DKMathAttributes;
  'dk-cron': DKCronAttributes;
  'dk-cast': DKCastAttributes;
  'dk-vega': DKVegaAttributes;
  'dk-map': DKMapAttributes;
  'dk-icon': DKIconAttributes;
  'dk-command': DKCommandAttributes;

  // Legacy <doc-*> aliases
  'doc-illust': DKIllustAttributes;
  'doc-scene': DKSceneAttributes;
  'doc-diagram': DKDiagramAttributes;
  'doc-svg': DKSvgAttributes;
  'doc-sketch': DKSvgAttributes;
  'doc-excalidraw': DKExcalidrawAttributes;
  'doc-figure': DKFigureAttributes;
  'doc-flow': DKFlowAttributes;
  'doc-arrow': DKArrowAttributes;
  'doc-seq': DKSeqAttributes;
  'doc-graph': DKGraphAttributes;
  'doc-preview': DKPreviewAttributes;
  'doc-mock': DKMockAttributes;
  'doc-device': DKDeviceAttributes;
  'doc-sidenote': DKSidenoteAttributes;
  'doc-video': DKVideoAttributes;
  'doc-tabs': DKTabsAttributes;
  'doc-compare': DKCompareAttributes;
  'doc-drawer': DKDrawerAttributes;
  'doc-peek': DKPeekAttributes;
  'doc-note': DKNoteAttributes;
  'doc-mark': DKMarkAttributes;
  'doc-term': DKTermAttributes;
  'doc-glossary': DKGlossaryAttributes;
  'doc-timeline': DKTimelineAttributes;
  'doc-steps': DKStepsAttributes;
  'doc-scrolly': DKScrollyAttributes;
  'doc-tour': DKTourAttributes;
  'doc-zoom': DKZoomAttributes;
  'doc-copy-md': DKCopyMdAttributes;
  'doc-callout': DKCalloutAttributes;
  'doc-cards': DKCardsAttributes;
  'doc-card': DKCardAttributes;
  'doc-chart': DKChartAttributes;
  'doc-table': DKTableAttributes;
  'doc-code': DKCodeAttributes;
  'doc-api': DKApiAttributes;
  'doc-tree': DKTreeAttributes;
  'doc-schema': DKSchemaAttributes;
  'doc-kpi': DKKpiAttributes;
  'doc-diff': DKDiffAttributes;
  'doc-json': DKJsonAttributes;
  'doc-math': DKMathAttributes;
  'doc-cron': DKCronAttributes;
  'doc-cast': DKCastAttributes;
  'doc-vega': DKVegaAttributes;
  'doc-map': DKMapAttributes;
  'doc-icon': DKIconAttributes;
  'doc-command': DKCommandAttributes;
}

export interface DkIllustElement extends HTMLElement {
  toSVG(): SVGSVGElement | null;
}

export interface DkDrawerElement extends HTMLElement {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
}

declare global {
  interface Window {
    DK: DKRuntime;
    Docs: DKRuntime;
    DK_CONFIG?: DKConfig;
    DOCS_CONFIG?: DKConfig;
    DK_ART_PACK?: Record<string, DKIllustDef>;
    DK_ICONS?: Record<string, string>;
  }

  interface HTMLElementTagNameMap {
    'dk-illust': DkIllustElement;
    'dk-scene': HTMLElement;
    'dk-panel': HTMLElement;
    'dk-actor': HTMLElement;
    'dk-prop': HTMLElement;
    'dk-link': HTMLElement;
    'dk-diagram': HTMLElement;
    'dk-svg': HTMLElement;
    'dk-sketch': HTMLElement;
    'dk-excalidraw': HTMLElement;
    'dk-figure': HTMLElement;
    'dk-flow': HTMLElement;
    'dk-arrow': HTMLElement;
    'dk-seq': HTMLElement;
    'dk-graph': HTMLElement;
    'dk-preview': HTMLElement;
    'dk-mock': HTMLElement;
    'dk-device': HTMLElement;
    'dk-state': HTMLElement;
    'dk-slider': HTMLElement;
    'dk-toggle': HTMLElement;
    'dk-select': HTMLElement;
    'dk-out': HTMLElement;
    'dk-sidenote': HTMLElement;
    'dk-video': HTMLElement;
    'dk-tabs': HTMLElement;
    'dk-compare': HTMLElement;
    'dk-drawer': DkDrawerElement;
    'dk-peek': HTMLElement;
    'dk-note': HTMLElement;
    'dk-mark': HTMLElement;
    'dk-term': HTMLElement;
    'dk-glossary': HTMLElement;
    'dk-timeline': HTMLElement;
    'dk-steps': HTMLElement;
    'dk-scrolly': HTMLElement;
    'dk-tour': HTMLElement;
    'dk-zoom': HTMLElement;
    'dk-copy-md': HTMLElement;
    'dk-callout': HTMLElement;
    'dk-cards': HTMLElement;
    'dk-card': HTMLElement;
    'dk-chart': HTMLElement;
    'dk-table': HTMLElement;
    'dk-code': HTMLElement;
    'dk-api': HTMLElement;
    'dk-tree': HTMLElement;
    'dk-schema': HTMLElement;
    'dk-kpi': HTMLElement;
    'dk-diff': HTMLElement;
    'dk-json': HTMLElement;
    'dk-math': HTMLElement;
    'dk-cron': HTMLElement;
    'dk-cast': HTMLElement;
    'dk-vega': HTMLElement;
    'dk-map': HTMLElement;
    'dk-icon': HTMLElement;
    'dk-command': HTMLElement;
  }

  namespace JSX {
    interface IntrinsicElements extends DKIntrinsicElements {}
  }
}
