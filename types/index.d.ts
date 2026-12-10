/**
 * TypeScript definitions for vizbox v0.2.0
 *
 * Headless Visual Toolbox for Fast AI Artifacts & Creative Web Pages.
 * Covers:
 *   - window.VZ runtime API & VZConfig
 *   - All tool extension hooks, exporters (serializeSVG / exportSVG / exportPNG), and DSL parsers
 *   - HTMLElementTagNameMap & JSX.IntrinsicElements for all 66 <vz-*> web components & child tags
 */

export type VZTheme = 'light' | 'paper' | 'mono' | 'sepia' | 'dark' | 'blueprint' | (string & {});
export type VZShell = 'artifact' | 'headless' | 'doc' | 'blog' | 'magazine' | 'slides' | 'bento' | 'none' | (string & {});
export type VZDensity = 'compact' | 'default' | 'airy';
export type VZTone = 'accent' | 'info' | 'ok' | 'warn' | 'bad' | 'danger' | 'idea' | 'muted' | 'note' | 'tip' | 'neutral';
export type VZVisualStyle = 'clean' | 'sketch';
export type VZBodyStyle = 'editorial' | 'flat' | 'bean' | 'stick';

export interface VZConfig {
  theme?: VZTheme | null;
  themes?: VZTheme[];
  shell?: VZShell;
  chrome?: 'full' | 'minimal' | 'none';
  density?: VZDensity;
  mermaid?: Record<string, unknown>;
  echarts?: Record<string, unknown>;
  rough?: Record<string, unknown>;
  labels?: Record<string, string>;
  eager?: boolean;
}

export interface VZToolSpec {
  path: string;
  needs?: string[];
  eager?: boolean;
  css?: boolean;
  aliases?: string[];
}

export interface VZLibSpec {
  js?: string[];
  css?: string[];
  needs?: string[];
}

export interface VZButtonOptions {
  iconOnly?: boolean;
  cls?: string;
  sm?: boolean;
}

export interface VZPlayerHandle {
  el: HTMLDivElement;
  at(index: number, total: number): void;
  whole(total: number): void;
  text(message?: string): void;
  playing(isPlaying: boolean): void;
}

export interface VZStepperHandle {
  el: HTMLDivElement;
  at(index: number): void;
}

export interface VZPayloadResult {
  text: string;
  type: string;
  holder: Element | null;
}

export interface VZExportSVGOptions {
  filename?: string;
  mode?: 'copy' | 'download';
}

export interface VZExportPNGOptions {
  filename?: string;
  scale?: number;
  mode?: 'copy' | 'download';
  bg?: string;
}

export interface VZAttachExportBarOptions {
  filename?: string;
  lightbox?: boolean;
}

export interface VZLightboxOptions {
  node?: Element | null;
  exportable?: boolean;
  filename?: string;
  keepFlow?: boolean;
}

export interface VZIllustDef {
  vb: string;
  svg: string;
  pack?: string;
  label?: string;
}

export interface VZIllustItem {
  name: string;
  pack: string;
  label: string;
  offline: boolean;
  license?: string;
}

export interface VZIllustPackSpec {
  label?: string;
  license?: string;
  themeAware?: boolean;
  recolorInk?: boolean;
  colorScene?: boolean;
  rootFill?: string;
  fallbackFill?: string;
  resolveUrl: (slug: string, opts: { isDark: boolean; name: string; prefix: string }) => string | null;
  transform?: (src: string, opts: { slug: string; isDark: boolean; uid: string; name: string }) => string | null;
  items?: Array<[string, string] | [string, string, string] | { name?: string; slug?: string; label?: string; offline?: boolean }>;
}

export interface VZIllustPackSummary {
  id: string;
  label: string;
  license: string;
  count: number;
  offlineCount: number;
  cdnCount: number;
}

export type VZFenceRenderer = (code: string, meta: string, lang: string) => string;
export type VZStampRenderer = (
  el: (tag: string, attrs?: Record<string, string | number>, text?: string) => SVGElement,
  opts?: Record<string, unknown>,
) => SVGElement | SVGElement[] | string;
export type VZDiagramRenderer = (
  svg: SVGSVGElement,
  data: unknown,
  opts: Record<string, unknown>,
) => void;

// ---------- Shared asset registry (tools/illustrate/assets.js) ----------
export type VZAssetLicense = 'CC0-1.0' | 'MIT' | 'Apache-2.0' | 'CC-BY-4.0' | 'OFL-1.1' | 'ISC' | 'BSD-2-Clause' | 'BSD-3-Clause';

/** The layers of a background set (assets/packs/SETS-STYLE.md): three 640x360 <svg> strings, back to front. */
export interface VZSetLayers { far: string; mid: string; near: string }

/** What a set asset adds: its layers, the dusk / night versions (each with all three layers) and the ground line y. */
export interface VZSetData { layers: VZSetLayers; states: Record<string, VZSetLayers> }

/** A resolved asset. svg is always a full sanitized <svg> string. */
export interface VZAsset {
  ref: string;
  kind: 'svg' | 'url' | 'emoji';
  svg?: string;
  url?: string;
  emoji?: string;
  label?: string;
  license?: string;
  anchor?: 'bottom' | 'center';
  states?: Record<string, string>;
  category?: string;
  /** English search words (pack items). */
  tags?: string[];
  /** Size next to a stick figure of height 1.0, 0.3..2.5 (pack items). */
  scale?: number;
  /** Where a person sits, holds, rests the feet or touches it (pack items people use). */
  rig?: VZMotionRig;
  /** pack:sets/<id> and set:<id>: the layers per state. svg is the three layers stacked, states the stacked dusk / night. */
  set?: VZSetData;
  /** Sets: the y (of 360) where characters stand, 300. */
  ground?: number;
}

export interface VZAssetItem {
  ref: string;
  label?: string;
  category?: string;
  license?: string;
  tags?: string[];
  scale?: number;
  anchor?: 'bottom' | 'center';
  /** State names the item defines (e.g. ["on", "open"]). */
  states?: string[];
  rig?: VZMotionRig;
  /** "set" for a background set (pack:sets/<id>). */
  kind?: 'set';
  ground?: number;
  /** Pack name for pack:<name>/<id> items. */
  source?: string;
}

export interface VZAssetPackItem {
  id: string;
  label?: string;
  category?: string;
  /** English search words and synonyms. */
  tags?: string[];
  /** Size an engine uses next to a stick figure of height 1.0 (0.3..2.5). */
  scale?: number;
  svg?: string;
  url?: string;
  /** "bottom": stands on the ground line (y = 60 of 64); "center": floats. */
  anchor?: 'bottom' | 'center';
  /** State name -> full alternative <svg> with the same viewBox. */
  states?: Record<string, string>;
  /** Seat, grip, feet, ... in the item's 64x64 box (see assets/packs/STYLE.md "Rigs"). */
  rig?: VZMotionRig;
}

export interface VZAssetPack {
  name: string;
  license: VZAssetLicense;
  source?: string;
  label?: string;
  items: VZAssetPackItem[];
}

export interface VZAssetPackSummary {
  name: string;
  label?: string;
  license: string;
  source?: string;
  count: number;
}

export interface VZAssetParse {
  ref: string;
  form: string;
  prefix?: string;
  id?: string;
  [key: string]: unknown;
}

export interface VZAssets {
  register(prefix: string, resolver: (id: string) => Promise<VZAsset | null> | VZAsset | null, opts?: { label?: string; license?: string; list?: () => VZAssetItem[] | Promise<VZAssetItem[]> }): VZAssets | Promise<VZAssets>;
  resolve(ref: string): Promise<VZAsset | null>;
  list(prefix?: string): Promise<VZAssetItem[]>;
  /** For a set, layer picks one of its layers and state "dusk" | "night"; size defaults to 640 wide. */
  toImage(ref: string, opts?: { color?: string; size?: number; state?: string; layer?: 'far' | 'mid' | 'near' }): Promise<HTMLImageElement | null>;
  /** The three layer images of a set (back to front) and its ground line; null when ref is not a set. */
  setLayers(ref: string, state?: string, opts?: { color?: string; size?: number }): Promise<{ far: HTMLImageElement | null; mid: HTMLImageElement | null; near: HTMLImageElement | null; ground: number } | null>;
  parse(ref: string): VZAssetParse | null;
  sanitize(svg: string): string;
  prefixes(): string[];
  packs(): VZAssetPackSummary[];
  /** Names of the packs that ship with the kit and load on first use (["everyday", "sets"]). */
  builtinPacks?(): string[];
  loadBuiltin?(name: string): Promise<{ name: string; license: string; count: number } | null>;
  /** everyday:tv -> pack:everyday/tv, set:park -> pack:sets/park; other refs are returned trimmed. */
  canonical?(ref: string): string;
  licenses: VZAssetLicense[];
  clearCache(): void;
}

// ---------- vz-motion / vz-iso extension types ----------
export interface VZMotionPropContext {
  R: Record<string, unknown>;
  pal: Record<string, string>;
  bg: string;
  fg: string;
  tone: string;
  state: Record<string, unknown>;
  T: number;
  t: number;
  w: number;
  h: number;
  kind: string;
  x: number;
  icon?: string;
  src?: string;
  attrs: Record<string, string>;
  drawIcon(ref: string, x: number, y: number, size: number): void;
}

/** Where a person uses a prop. Pack items: the item's 64x64 box. registerMotionProp: the prop's drawing coordinates. */
export interface VZMotionRig {
  /** Hip point of the rider or sitter. */
  seat?: [number, number];
  /** Second seat (cyclo front seat, motorbike pillion). */
  passenger?: [number, number];
  /** Where the hands hold on (handlebar, steering wheel). */
  grip?: [number, number];
  /** Footrest, or the crank centre when pedal is true. */
  feet?: [number, number];
  /** Where point / reach / grab / place / type aim (keypad, counter). */
  touch?: [number, number];
  /** The feet circle the feet point as the prop moves. */
  pedal?: true;
  /** The body hides the rider below the window: true = cut at the grip, or the cut height y. */
  occlude?: true | number;
  /** Wheels [x, y, r] whose spokes spin while the prop moves. */
  wheels?: Array<[number, number, number]>;
}

export interface VZMotionActorState {
  x: number;
  y: number;
  z: number;
  sx: number;
  carry: string;
  seated: boolean;
  scale: number;
  opacity: number;
  bubble: string;
  /** Prop id the actor rides or sits on ('' when on foot or still getting on). */
  mounted: string;
  passenger: boolean;
  /** Joint points as [x, elevation] in the lane frame. */
  hip: [number, number];
  shoulder: [number, number];
  hand: [number, number];
  handB: [number, number];
  head: [number, number];
  /** Where the current aimed gesture sends the hand, or null. */
  aim: [number, number] | null;
  footF?: [number, number];
  footB?: [number, number];
  /** a floor pose that holds: lie, lieF, kneel, sitfloor ('' standing) */
  pose?: string;
  walking?: boolean;
  squash?: number;
  face?: { expr: VZMotionExpression; viseme: VZMotionViseme; blink: number; look: [number, number]; eye: string; smile: number } | null;
}

export interface VZMotionActionDef {
  pose?: Record<string, unknown> | ((k: number, ctx: Record<string, unknown>) => Record<string, unknown>);
  draw?(g: CanvasRenderingContext2D, ctx: Record<string, unknown>, k: number): void;
  bubble?: boolean | string;
}

export interface VZMotionWarning {
  line: number;
  text: string;
  reason: string;
  hint?: string;
  message: string;
}

export interface VZMotionScene {
  dur: number;
  width: number;
  actors: unknown[];
  props: unknown[];
  beats: unknown[];
  warnings: VZMotionWarning[];
}

export interface VZMotionStateAt {
  props: Record<string, { x: number; y: number; z: number; scale: number; opacity: number; rot: number; face: number; odo: number; state: Record<string, unknown> }>;
  actors: Record<string, VZMotionActorState>;
  camera: { zoom: number; x: number; y: number };
  time?: Record<VZMotionTime, number>;
  set?: string;
  fx?: Array<{ kind: VZMotionFx; k: number; on?: string; at?: [number, number] }>;
  cues?: VZMotionCue[];
  subtitle?: string;
}

export interface VZMotionElement extends HTMLElement {
  readonly duration: number;
  readonly currentTime: number;
  /** live: the idle clock (breathing, blinks) keeps running with real time while a film drives the scene time */
  seek(sec: number, opts?: { live?: boolean }): this;
  play(): this;
  pause(): this;
  replay(): this;
  /** Draw the frame at sec into any 2D context, (0, 0, w, h) in its current transform; the element's canvas is untouched. */
  renderTo(ctx: CanvasRenderingContext2D, w: number, h: number, sec: number): void;
  stateAt(sec: number): VZMotionStateAt | null;
  readonly cues: VZMotionCue[];
  readonly idleClock: number;
}

export interface VZIsoKindContext {
  proj: unknown;
  node: Record<string, unknown>;
  tone: string;
  palette: Record<string, unknown>;
  el: HTMLElement;
  cx: number;
  cy: number;
  fpScale: number;
  z: number;
  drawBlock(opts?: { shape?: 'cube' | 'slab' | 'cylinder' | 'stack' | 'tall' | 'wide' | 'pill' | (string & {}); tone?: string; [key: string]: unknown }): void;
  drawCylinder(opts?: Record<string, unknown>): void;
  drawIcon(spec: string, x?: number, y?: number, opts?: Record<string, unknown>): void;
  drawImage(src?: string, opts?: { x?: number; y?: number; z?: number; sx?: number; sy?: number; fit?: string }): void;
  resolveAsset(ref: string): Promise<{ ref: string; kind: 'svg' | 'image'; markup?: string; href?: string } | null>;
}

export interface VZIsoWarning {
  line: number;
  text: string;
  reason: string;
  hint?: string;
  message?: string;
}

export interface VZIsoStepEventDetail {
  step: number;
  total: number;
  title: string;
}

export interface VZIsoElement extends HTMLElement {
  step: number | string;
  readonly stepCount: number;
  goto(ref: number | string): this;
  addEventListener(type: 'vz:iso-step', listener: (ev: CustomEvent<VZIsoStepEventDetail>) => void, options?: boolean | AddEventListenerOptions): void;
}

export interface VZIsoUtil {
  measureText: (...args: unknown[]) => unknown;
  wrapLabel: (...args: unknown[]) => unknown;
  diffSteps: (...args: unknown[]) => unknown;
  validateIso: (...args: unknown[]) => unknown;
  fmtWarning: (w: VZIsoWarning) => string;
  suggest: (word: string, options: string[]) => string | null;
  editDistance: (a: string, b: string) => number;
  knownKinds: () => string[];
}

export interface VZRuntime {
  readonly _core: boolean;
  readonly version: string;
  readonly base: string;
  readonly shared: string;
  readonly config: VZConfig;
  ready: boolean;

  stamps: Map<string, VZStampRenderer | string>;
  diagrams: Map<string, VZDiagramRenderer>;
  fences: Map<string, VZFenceRenderer>;
  shells: Record<string, string>;
  icons: Record<string, string>;
  illusts?: Map<string, VZIllustDef>;

  configure(opts?: VZConfig): VZRuntime;
  define(tag: string, ctor: CustomElementConstructor, ...aliases: string[]): void;
  registerTool(tag: string, spec: VZToolSpec): void;
  registerLib(name: string, spec: VZLibSpec): void;
  registerFence(lang: string, fn: VZFenceRenderer): VZRuntime;
  registerIcon(name: string, svgInner: string): VZRuntime;
  registerStamp(name: string, fnOrSvg: VZStampRenderer | string): VZRuntime;
  registerDiagram(type: string, fn: VZDiagramRenderer): VZRuntime;
  registerShell(name: string, cssPath: string): VZRuntime;
  registerTheme(name: string, vars: Record<string, string>): void;
  registerIllust?(name: string, def: VZIllustDef): void;
  registerIllustPack?(prefix: string, spec: VZIllustPackSpec): void;
  listIllusts?(): VZIllustItem[];
  listIllustPacks?(): VZIllustPackSummary[];
  /** Shared asset registry. A lazy stub until tools/illustrate/assets.js loads (the first call loads it). */
  assets: VZAssets;
  loadPack(urlOrPack: string | VZAssetPack): Promise<VZAssetPack>;
  registerAssetPack(pack: VZAssetPack): Promise<VZAssetPack>;
  resolveIllust?(name: string): Promise<{ vb: string; svg: string } | null>;
  /** Calls made before an engine loads are queued here and replayed by the engine. */
  __pending?: Record<string, unknown[][]>;
  registerMotion(name: string, def: { dur?: number; width?: number; label?: string; draw: (ctx: CanvasRenderingContext2D, state: Record<string, unknown>, rig: Record<string, unknown>) => void; camera?: (state: Record<string, unknown>) => unknown }): VZRuntime;
  registerMotionProp(kind: string, draw: (g: CanvasRenderingContext2D, ctx: VZMotionPropContext) => { top?: number } | void, opts?: { rig?: VZMotionRig }): VZRuntime;
  /** A body style for <vz-motion> actors: draw(g, part, J, opt) once per part ('armB' | 'legB' | 'torso' | 'legF' | 'head' | 'armF'); actor look=<name> or the header look: <name>. 'flat' is built in. */
  registerMotionLook(name: string, draw: (g: CanvasRenderingContext2D, part: 'armB' | 'legB' | 'torso' | 'legF' | 'head' | 'armF', joints: Record<string, unknown>, opt: Record<string, unknown>) => void): VZRuntime;
  registerMotionAction(name: string, def: VZMotionActionDef | ((g: CanvasRenderingContext2D, ctx: Record<string, unknown>, k: number) => void)): VZRuntime;
  parseMotionDSL?(text: string): VZMotionScene;
  /** Async checks of asset props (kind=pack:everyday/<id>): missing refs and state names the item does not define. */
  checkMotionAssets?(textOrSpec: string | VZMotionScene): Promise<Array<{ line: number; text: string; reason: string; hint: string; message: string }>>;
  compileMotionDSL?(text: string): { dur: number; width: number; stateAt(sec: number): VZMotionStateAt; [key: string]: unknown };
  motionRig?: Record<string, unknown>;
  /** Items drawn as pictures: ready() loads the everyday pack index, match(text) -> asset ref or '', norm(text), side(scale, actorSize) -> px (clamped MIN..MAX). */
  motionItems?: { ready(): Promise<boolean>; match(text: string): string; norm(text: string): string; side(scale: number, actorSize?: number): number; MIN: number; MAX: number };
  registerIsoIcon(name: string, svgInnerOrFn: string | ((ctx: Record<string, unknown>) => SVGElement | string | void)): VZRuntime;
  registerIsoKind(name: string, renderFn: (g: SVGGElement, ctx: VZIsoKindContext) => void): VZRuntime;
  parseIsoDSL?(src: string): { steps: unknown[]; warnings: VZIsoWarning[]; [key: string]: unknown };
  isoUtil?: VZIsoUtil;

  theme(): VZTheme;
  isDark(): boolean;
  setTheme(name: VZTheme, opts?: { persist?: boolean; silent?: boolean }): void;
  cycleTheme(order?: VZTheme[]): void;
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
  button(action: string, iconName: string, label: string, opts?: VZButtonOptions): string;
  player(opts?: { all?: boolean }): VZPlayerHandle;
  stepper(labels: string[]): VZStepperHandle;
  rangeFill(range: HTMLInputElement): void;

  loadScript(src: string): Promise<void>;
  loadCss(href: string): Promise<void>;
  lib(name: string): Promise<void>;
  use(tag: string): Promise<unknown[]>;
  hljsLang(lang: string): Promise<boolean>;
  hljsTheme(): Promise<void>;

  payload(el: Element): VZPayloadResult;
  rows(el: Element): Promise<string[][]>;

  serializeSVG(svgEl: SVGElement): string;
  exportSVG(svgEl: SVGElement | null, opts?: VZExportSVGOptions): Promise<string | undefined>;
  exportPNG(svgEl: SVGElement | null, opts?: VZExportPNGOptions): Promise<Blob | undefined>;
  attachExportBar(
    container: Element,
    getSvg: () => SVGElement | null,
    opts?: VZAttachExportBarOptions,
  ): HTMLDivElement;
  openLightbox(triggerEl: Element, opts?: VZLightboxOptions): void;

  mermaid(opts?: { look?: 'classic' | 'handDrawn'; layout?: string }): Promise<unknown>;
  drawMermaid(nodes: Iterable<Element>, opts?: { force?: boolean }): Promise<void>;

  scan(root?: ParentNode): Promise<void>;
  loadAll(): Promise<unknown[]>;
  enhance(root?: ParentNode): void;
  exportMarkdown(root?: ParentNode): string;
  toMarkdown?(root?: ParentNode, opts?: { ignoreRaw?: boolean }): string;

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
  parseCommandDSL?(text: string, opts?: Record<string, unknown>): Array<{ id?: string; label: string; cmd?: string; command?: string }>;
  parseMotionDSL?(text: string): Record<string, unknown>;
  parseIsoDSL?(text: string): { steps: unknown[]; groups: unknown[]; nodes: unknown[]; edges: unknown[]; kpis: unknown[]; notes: unknown[] };
  parseMagicCodeDSL?(text: string): Array<{ title: string; note: string; code: string }>;
  parseRoadmapDSL?(text: string): unknown[];
  parsePacketDSL?(text: string): unknown[];
  parseRailroadDSL?(text: string): Record<string, unknown>;
  parseAlgoDSL?(text: string): { type: string; steps: unknown[] };
  parseGitDSL?(text: string): { branches: unknown[]; commits: unknown[]; tips: Map<string, number>; head: string };
  parseFsmDSL?(text: string): { states: unknown[]; transitions: unknown[] };
  parseSankeyDSL?(text: string): Array<{ from: string; to: string; value: number; tone: string }>;
}

// ============================================================================
// Web Component Element & JSX Attribute Definitions (all 66 <vz-*> tags)
// ============================================================================

export interface VZBaseAttributes {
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

export interface VZIllustAttributes extends VZBaseAttributes {
  name?: string;
  src?: string;
  adapt?: 'auto' | 'ink' | 'none';
  tone?: VZTone;
  height?: number | string;
  align?: 'left' | 'center' | 'right';
  caption?: string;
  frame?: 'card' | 'none';
  flip?: boolean | string;
  exportable?: boolean | 'true' | 'false';
}

export interface VZSceneAttributes extends VZBaseAttributes {
  style?: VZVisualStyle | (string & {});
  body?: VZBodyStyle;
  backdrop?: 'none' | 'dots' | 'grid' | 'paper';
  layout?: 'strip' | 'stage';
  cols?: number | string;
  height?: number | string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface VZPanelAttributes extends VZBaseAttributes {
  title?: string;
  cols?: number | string;
}

export interface VZActorAttributes extends VZBaseAttributes {
  body?: VZBodyStyle;
  hair?: 'short' | 'bob' | 'part' | 'wave' | 'bun' | 'cap' | 'none';
  glasses?: boolean | string;
  pose?: string;
  mood?: string;
  prop?: string;
  fx?: string;
  at?: string;
  tone?: VZTone;
  say?: string;
  think?: string;
  label?: string;
  flip?: boolean | string;
  scale?: number | string;
}

export interface VZPropAttributes extends VZBaseAttributes {
  kind?: string;
  fov?: 'right' | 'left' | 'down' | 'up';
  at?: string;
  tone?: VZTone;
  label?: string;
  scale?: number | string;
}

export interface VZZoneAttributes extends VZBaseAttributes {
  key?: string;
  title?: string;
  label?: string;
  at?: string;
  tone?: VZTone;
}

export interface VZLinkAttributes extends VZBaseAttributes {
  from?: string;
  to?: string;
  curve?: 'up' | 'down' | 'straight';
  tone?: VZTone;
  dashed?: boolean | string;
  both?: boolean | string;
  label?: string;
}

export interface VZDiagramAttributes extends VZBaseAttributes {
  type?: 'cycle' | 'iceberg' | 'quadrant' | 'pyramid' | 'funnel' | 'venn' | 'scale' | (string & {});
  style?: VZVisualStyle | (string & {});
  title?: string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface VZSvgAttributes extends VZBaseAttributes {
  sketch?: boolean | string;
  style?: VZVisualStyle | (string & {});
  roughness?: number | string;
  'fill-style'?: 'hachure' | 'solid' | 'zigzag' | 'dots' | (string & {});
  dark?: 'adaptive' | 'dim' | 'paper' | 'invert' | 'none';
  'no-zoom'?: boolean | string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface VZExcalidrawAttributes extends VZBaseAttributes {
  src?: string;
  caption?: string;
  exportable?: boolean | 'true' | 'false';
}

export interface VZFigureAttributes extends VZBaseAttributes {
  caption?: string;
  dark?: 'dim' | 'paper' | 'invert' | 'none';
  exportable?: boolean | 'true' | 'false';
}

export interface VZFlowAttributes extends VZBaseAttributes {
  route?: 'ortho' | 'curve' | 'straight';
  style?: VZVisualStyle | (string & {});
  static?: boolean | string;
  interactive?: boolean | string;
  cols?: number | string;
  caption?: string;
  src?: string;
}

export interface VZNodeAttributes extends VZBaseAttributes {
  key?: string;
  title?: string;
  kind?: 'user' | 'service' | 'db' | 'queue' | 'device' | 'external' | (string & {});
  icon?: string;
  tone?: VZTone;
  at?: string;
}

export interface VZHopAttributes extends VZBaseAttributes {
  from?: string;
  to?: string;
  label?: string;
  tone?: VZTone;
  dashed?: boolean | string;
  back?: boolean | string;
}

export interface VZArrowAttributes extends VZBaseAttributes {
  from?: string;
  to?: string;
  route?: 'curve' | 'elbow' | 'straight';
  label?: string;
  tone?: VZTone;
  dashed?: boolean | string;
  scope?: string;
}

export interface VZSeqAttributes extends VZBaseAttributes {
  caption?: string;
  src?: string;
}

export interface VZGraphAttributes extends VZBaseAttributes {
  height?: number | string;
  layout?: string;
  src?: string;
  caption?: string;
}

export interface VZPreviewAttributes extends VZBaseAttributes {
  title?: string;
  editable?: boolean | string;
  height?: number | string;
  viewport?: 'desktop' | 'tablet' | 'mobile';
  src?: string;
}

export interface VZMockAttributes extends VZBaseAttributes {
  url?: string;
  title?: string;
  wireframe?: boolean | string;
  chrome?: 'browser' | 'window' | 'minimal' | 'none';
  state?: string;
}

export interface VZDeviceAttributes extends VZBaseAttributes {
  kind?: 'phone' | 'tablet' | 'laptop' | 'browser';
  title?: string;
  url?: string;
  landscape?: boolean | string;
  dark?: boolean | string;
}

export interface VZStateAttributes extends VZBaseAttributes {
  init?: string;
  src?: string;
  [stateVar: string]: unknown;
}

export interface VZSliderAttributes extends VZBaseAttributes {
  bind?: string;
  name?: string;
  label?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  value?: number | string;
  unit?: string;
}

export interface VZToggleAttributes extends VZBaseAttributes {
  bind?: string;
  name?: string;
  label?: string;
  checked?: boolean | string;
}

export interface VZSelectAttributes extends VZBaseAttributes {
  bind?: string;
  name?: string;
  label?: string;
  options?: string;
  value?: string;
}

export interface VZOutAttributes extends VZBaseAttributes {
  expr?: string;
  bind?: string;
  'tone-expr'?: string;
  format?: string;
  unit?: string;
}

export interface VZSidenoteAttributes extends VZBaseAttributes {
  label?: string;
  open?: boolean | string;
}

export interface VZVideoAttributes extends VZBaseAttributes {
  src?: string;
  title?: string;
  poster?: string;
  ratio?: string;
}

export interface VZTabsAttributes extends VZBaseAttributes {
  sync?: string;
  active?: number | string;
}

export interface VZCompareAttributes extends VZBaseAttributes {
  mode?: 'side' | 'slider';
  before?: string;
  after?: string;
  split?: number | string;
}

export interface VZDrawerAttributes extends VZBaseAttributes {
  for?: string;
  title?: string;
  side?: 'right' | 'left';
  width?: number | string;
}

export interface VZPeekAttributes extends VZBaseAttributes {
  title?: string;
  label?: string;
  tone?: VZTone;
  open?: boolean | string;
}

export interface VZNoteAttributes extends VZBaseAttributes {
  for?: string;
  label?: string;
  tone?: VZTone;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export interface VZPinAttributes extends VZBaseAttributes {
  x?: number | string;
  y?: number | string;
  at?: string;
  label?: string;
  tone?: VZTone;
}

export interface VZMarkAttributes extends VZBaseAttributes {
  type?: 'highlight' | 'underline' | 'box' | 'circle' | 'strike-through' | 'crossed-off' | 'bracket';
  color?: string;
  tone?: VZTone;
  animate?: boolean | string;
}

export interface VZTermAttributes extends VZBaseAttributes {
  def?: string;
  name?: string;
}

export interface VZGlossaryAttributes extends VZBaseAttributes {
  title?: string;
  empty?: string;
}

export interface VZTimelineAttributes extends VZBaseAttributes {
  compact?: boolean | string;
  layout?: 'vertical' | 'horizontal';
}

export interface VZEventAttributes extends VZBaseAttributes {
  time?: string;
  date?: string;
  title?: string;
  tone?: VZTone;
  badge?: string;
}

export interface VZStepsAttributes extends VZBaseAttributes {
  static?: boolean | string;
  autoplay?: boolean | string;
  interval?: number | string;
  active?: number | string;
}

export interface VZStepAttributes extends VZBaseAttributes {
  title?: string;
  label?: string;
  tone?: VZTone;
}

export interface VZScrollyAttributes extends VZBaseAttributes {
  sticky?: 'left' | 'right';
  offset?: number | string;
}

export interface VZChapterAttributes extends VZBaseAttributes {
  title?: string;
  visual?: string;
  target?: string;
}

export interface VZTourAttributes extends VZBaseAttributes {
  label?: string;
}

export interface VZStopAttributes extends VZBaseAttributes {
  for?: string;
  target?: string;
  title?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export interface VZZoomAttributes extends VZBaseAttributes {
  min?: number | string;
  max?: number | string;
  height?: number | string;
}

export interface VZCopyMdAttributes extends VZBaseAttributes {
  label?: string;
  target?: string;
  compact?: boolean | string;
  size?: 'sm' | 'md';
}

export interface VZCalloutAttributes extends VZBaseAttributes {
  tone?: 'note' | 'tip' | 'info' | 'warn' | 'danger' | 'ok';
  title?: string;
  collapsible?: boolean | string;
  open?: boolean | string;
  icon?: string;
}

export interface VZCardsAttributes extends VZBaseAttributes {
  cols?: number | string;
  compact?: boolean | string;
}

export interface VZCardAttributes extends VZBaseAttributes {
  icon?: string;
  title?: string;
  badge?: string;
  href?: string;
  target?: string;
  tone?: VZTone;
}

export interface VZChartAttributes extends VZBaseAttributes {
  type?: 'line' | 'bar' | 'hbar' | 'area' | 'pie' | 'donut' | 'scatter' | (string & {});
  height?: number | string;
  title?: string;
  src?: string;
  stacked?: boolean | string;
  x?: string;
  y?: string;
}

export interface VZTableAttributes extends VZBaseAttributes {
  src?: string;
  sortable?: boolean | string;
  filter?: boolean | string;
  pin?: number | string;
  wide?: boolean | string;
  caption?: string;
}

export interface VZCodeAttributes extends VZBaseAttributes {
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

export interface VZApiAttributes extends VZBaseAttributes {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | (string & {});
  path?: string;
  base?: string;
  try?: boolean | string;
  src?: string;
}

export interface VZTreeAttributes extends VZBaseAttributes {
  title?: string;
  open?: boolean | string;
  src?: string;
}

export interface VZSchemaAttributes extends VZBaseAttributes {
  title?: string;
  kind?: 'table' | 'type' | 'interface' | 'json' | (string & {});
  src?: string;
}

export interface VZKpiAttributes extends VZBaseAttributes {
  cols?: number | string;
  compact?: boolean | string;
  src?: string;
}

export interface VZDiffAttributes extends VZBaseAttributes {
  file?: string;
  mode?: 'side' | 'unified';
  lang?: string;
}

export interface VZJsonAttributes extends VZBaseAttributes {
  open?: number | string;
  depth?: number | string;
  title?: string;
  src?: string;
}

export interface VZMathAttributes extends VZBaseAttributes {
  display?: boolean | string;
  block?: boolean | string;
}

export interface VZCronAttributes extends VZBaseAttributes {
  expr?: string;
}

export interface VZCastAttributes extends VZBaseAttributes {
  src?: string;
  cols?: number | string;
  rows?: number | string;
  speed?: number | string;
  poster?: string;
  autoplay?: boolean | string;
  loop?: boolean | string;
}

export interface VZVegaAttributes extends VZBaseAttributes {
  height?: number | string;
  src?: string;
  renderer?: 'svg' | 'canvas';
}

export interface VZMapAttributes extends VZBaseAttributes {
  height?: number | string;
  basemap?: string;
  center?: string;
  zoom?: number | string;
  src?: string;
  tour?: boolean | string;
}

export interface VZViewAttributes extends VZBaseAttributes {
  center?: string;
  zoom?: number | string;
  pitch?: number | string;
  bearing?: number | string;
  title?: string;
}

export interface VZIconAttributes extends VZBaseAttributes {
  name?: string;
  size?: number | string;
  color?: string;
  'stroke-width'?: number | string;
}

export interface VZCommandAttributes extends VZBaseAttributes {
  pkg?: string;
  mode?: 'npx' | 'add' | 'dev' | 'run' | 'global' | (string & {});
  sync?: string;
  copy?: boolean | string;
  title?: string;
}

export interface VZMdAttributes extends VZBaseAttributes {
  src?: string;
}

export interface VZIntrinsicElements {
  // Illustrate
  'vz-illust': VZIllustAttributes;
  'vz-scene': VZSceneAttributes;
  'vz-panel': VZPanelAttributes;
  'vz-actor': VZActorAttributes;
  'vz-prop': VZPropAttributes;
  'vz-zone': VZZoneAttributes;
  'vz-link': VZLinkAttributes;
  'vz-diagram': VZDiagramAttributes;
  'vz-svg': VZSvgAttributes;
  'vz-excalidraw': VZExcalidrawAttributes;
  'vz-figure': VZFigureAttributes;

  // Flow
  'vz-flow': VZFlowAttributes;
  'vz-node': VZNodeAttributes;
  'vz-hop': VZHopAttributes;
  'vz-arrow': VZArrowAttributes;
  'vz-seq': VZSeqAttributes;
  'vz-graph': VZGraphAttributes;

  // Web
  'vz-preview': VZPreviewAttributes;
  'vz-mock': VZMockAttributes;
  'vz-device': VZDeviceAttributes;

  // Interactive
  'vz-state': VZStateAttributes;
  'vz-slider': VZSliderAttributes;
  'vz-toggle': VZToggleAttributes;
  'vz-select': VZSelectAttributes;
  'vz-out': VZOutAttributes;
  'vz-sidenote': VZSidenoteAttributes;
  'vz-video': VZVideoAttributes;
  'vz-tabs': VZTabsAttributes;
  'vz-compare': VZCompareAttributes;
  'vz-drawer': VZDrawerAttributes;
  'vz-peek': VZPeekAttributes;
  'vz-note': VZNoteAttributes;
  'vz-pin': VZPinAttributes;
  'vz-mark': VZMarkAttributes;
  'vz-term': VZTermAttributes;
  'vz-glossary': VZGlossaryAttributes;
  'vz-timeline': VZTimelineAttributes;
  'vz-event': VZEventAttributes;
  'vz-steps': VZStepsAttributes;
  'vz-step': VZStepAttributes;
  'vz-scrolly': VZScrollyAttributes;
  'vz-chapter': VZChapterAttributes;
  'vz-tour': VZTourAttributes;
  'vz-stop': VZStopAttributes;
  'vz-zoom': VZZoomAttributes;
  'vz-copy-md': VZCopyMdAttributes;
  'vz-callout': VZCalloutAttributes;
  'vz-cards': VZCardsAttributes;
  'vz-card': VZCardAttributes;

  // Data
  'vz-chart': VZChartAttributes;
  'vz-table': VZTableAttributes;
  'vz-code': VZCodeAttributes;
  'vz-api': VZApiAttributes;
  'vz-tree': VZTreeAttributes;
  'vz-schema': VZSchemaAttributes;
  'vz-kpi': VZKpiAttributes;
  'vz-diff': VZDiffAttributes;
  'vz-json': VZJsonAttributes;
  'vz-math': VZMathAttributes;
  'vz-cron': VZCronAttributes;
  'vz-cast': VZCastAttributes;
  'vz-vega': VZVegaAttributes;
  'vz-map': VZMapAttributes;
  'vz-view': VZViewAttributes;
  'vz-icon': VZIconAttributes;
  'vz-command': VZCommandAttributes;

  // Illustrate & 3D
  'vz-motion': VZBaseAttributes & { preset?: 'cache' | 'queue' | 'binary-search' | 'ci-pipeline' | 'auth-cookie' | 'retry-storm' | (string & {}); play?: 'view' | 'click' | 'hover' | 'loop' | 'idle' | 'none'; t?: number | string; height?: number | string; width?: number | string; caption?: string; label?: string; title?: string; 'no-floor'?: boolean | string; 'no-frame'?: boolean | string; 'no-principles'?: boolean | string; exaggerate?: number | string; vignette?: boolean | number | string; 'no-typewriter'?: boolean | string };
  'vz-iso': VZBaseAttributes & { title?: string; caption?: string; exportable?: boolean | string; 'no-tools'?: boolean | string; step?: number | string; 'hash-steps'?: boolean | string; tokens?: boolean | string };
  'vz-mindmap': VZBaseAttributes & { layout?: 'both' | 'right'; title?: string; caption?: string; exportable?: boolean | string };
  'vz-3d': VZBaseAttributes & { type?: 'layers' | 'surface' | 'globe' | 'model'; height?: number | string; title?: string; caption?: string; src?: string; rotate?: boolean | string; vector?: boolean | string; renderer?: 'webgl' | 'svg' };
  'vz-gantt': VZBaseAttributes & { title?: string; today?: string; caption?: string; exportable?: boolean | string };
  'vz-erd': VZBaseAttributes & { title?: string; caption?: string; exportable?: boolean | string };
  'vz-board': VZBaseAttributes & { cols?: number | string; compact?: boolean | string };
  'vz-magic-code': VZBaseAttributes & { lang?: string; title?: string; speed?: number | string };
  'vz-roadmap': VZBaseAttributes & { title?: string; storage?: string; caption?: string; exportable?: boolean | string };
  'vz-packet': VZBaseAttributes & { title?: string; bits?: number | string; caption?: string; exportable?: boolean | string };
  'vz-railroad': VZBaseAttributes & { title?: string; caption?: string; exportable?: boolean | string };
  'vz-algo': VZBaseAttributes & { title?: string; caption?: string };
  'vz-git': VZBaseAttributes & { title?: string; caption?: string; exportable?: boolean | string };
  'vz-fsm': VZBaseAttributes & { title?: string; caption?: string; exportable?: boolean | string };
  'vz-sankey': VZBaseAttributes & { title?: string; unit?: string; caption?: string; exportable?: boolean | string };

  // Markdown container
  'vz-md': VZMdAttributes;
}

export interface VzIllustElement extends HTMLElement {
  toSVG(): SVGSVGElement | null;
}

export interface VzSvgElement extends HTMLElement {
  toSVG(): SVGSVGElement | null;
}

export interface VzStateElement extends HTMLElement {
  values: Record<string, unknown>;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  subscribe(fn: (values: Record<string, unknown>, changed?: string) => void): () => void;
}

export interface VzDrawerElement extends HTMLElement {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
}

declare global {
  interface Window {
    VZ: VZRuntime;
    VZ_CONFIG?: VZConfig;
    VZ_STAMPS?: Record<string, VZStampRenderer | string>;
    VZ_ICONS?: Record<string, string>;
    VZ_ART_PACK?: Record<string, VZIllustDef>;
    __VZ_RAW_MD?: string;
    __VZ_PAGE_BOOT?: boolean;
  }

  interface HTMLElementTagNameMap {
    'vz-illust': VzIllustElement;
    'vz-scene': HTMLElement;
    'vz-panel': HTMLElement;
    'vz-actor': HTMLElement;
    'vz-prop': HTMLElement;
    'vz-zone': HTMLElement;
    'vz-link': HTMLElement;
    'vz-diagram': HTMLElement;
    'vz-svg': VzSvgElement;
    'vz-excalidraw': HTMLElement;
    'vz-figure': HTMLElement;
    'vz-flow': HTMLElement;
    'vz-node': HTMLElement;
    'vz-hop': HTMLElement;
    'vz-arrow': HTMLElement;
    'vz-seq': HTMLElement;
    'vz-graph': HTMLElement;
    'vz-preview': HTMLElement;
    'vz-mock': HTMLElement;
    'vz-device': HTMLElement;
    'vz-state': VzStateElement;
    'vz-slider': HTMLElement;
    'vz-toggle': HTMLElement;
    'vz-select': HTMLElement;
    'vz-out': HTMLElement;
    'vz-sidenote': HTMLElement;
    'vz-video': HTMLElement;
    'vz-tabs': HTMLElement;
    'vz-compare': HTMLElement;
    'vz-drawer': VzDrawerElement;
    'vz-peek': HTMLElement;
    'vz-note': HTMLElement;
    'vz-pin': HTMLElement;
    'vz-mark': HTMLElement;
    'vz-term': HTMLElement;
    'vz-glossary': HTMLElement;
    'vz-timeline': HTMLElement;
    'vz-event': HTMLElement;
    'vz-steps': HTMLElement;
    'vz-step': HTMLElement;
    'vz-scrolly': HTMLElement;
    'vz-chapter': HTMLElement;
    'vz-tour': HTMLElement;
    'vz-stop': HTMLElement;
    'vz-zoom': HTMLElement;
    'vz-copy-md': HTMLElement;
    'vz-callout': HTMLElement;
    'vz-cards': HTMLElement;
    'vz-card': HTMLElement;
    'vz-chart': HTMLElement;
    'vz-table': HTMLElement;
    'vz-code': HTMLElement;
    'vz-api': HTMLElement;
    'vz-tree': HTMLElement;
    'vz-schema': HTMLElement;
    'vz-kpi': HTMLElement;
    'vz-diff': HTMLElement;
    'vz-json': HTMLElement;
    'vz-math': HTMLElement;
    'vz-cron': HTMLElement;
    'vz-cast': HTMLElement;
    'vz-vega': HTMLElement;
    'vz-map': HTMLElement;
    'vz-view': HTMLElement;
    'vz-icon': HTMLElement;
    'vz-command': HTMLElement;
    'vz-mindmap': HTMLElement;
    'vz-3d': HTMLElement;
    'vz-motion': VZMotionElement;
    'vz-iso': VZIsoElement;
    'vz-gantt': HTMLElement;
    'vz-erd': HTMLElement;
    'vz-board': HTMLElement;
    'vz-magic-code': HTMLElement;
    'vz-roadmap': HTMLElement;
    'vz-packet': HTMLElement;
    'vz-railroad': HTMLElement;
    'vz-algo': HTMLElement;
    'vz-git': HTMLElement;
    'vz-fsm': HTMLElement;
    'vz-sankey': HTMLElement;
    'vz-md': HTMLElement;
  }

  namespace JSX {
    interface IntrinsicElements extends VZIntrinsicElements {}
  }
}

// ---------- vz-film ----------
export type VZFilmTransition = 'cut' | 'fade' | 'dip-black' | 'dip-white' | 'wipe-left' | 'wipe-right' | 'iris' | 'slide-left' | 'zoom';

export interface VZFilmCue { start: number; end: number; who: string; text: string; shot?: number }
export interface VZFilmSound { at: number; src: string; volume: number; shot?: number }

export interface VZFilmItem {
  kind: 'shot' | 'card';
  index: number;
  title: string;
  dur: number;
  transition: VZFilmTransition;
  /** Effective transition-in duration (0 for a cut). */
  tIn: number;
  /** Film time where the item starts (overlapping the previous item by tIn) and ends. */
  start: number;
  end: number;
  cues: VZFilmCue[];
  sounds: VZFilmSound[];
  [key: string]: unknown;
}

export interface VZFilmTimeline { items: VZFilmItem[]; duration: number; cues: VZFilmCue[]; sounds: VZFilmSound[] }

export interface VZFilmLocation {
  t: number;
  /** Current shot for the UI (the outgoing one until the transition midpoint). */
  index: number;
  inIndex: number;
  local: number;
  /** Transition progress 0..1 (1 when no transition is running). */
  p: number;
  type: VZFilmTransition;
  out: { index: number; local: number } | null;
}

export interface VZFilmExportOptions { burnSubs?: boolean; fps?: number; onProgress?: (fraction: number) => void }

export interface VZFilmElement extends HTMLElement {
  play(): void;
  pause(): void;
  seek(sec: number): void;
  next(): void;
  prev(): void;
  readonly duration: number;
  readonly currentTime: number;
  readonly shotIndex: number;
  readonly timeline: VZFilmTimeline | null;
  /** Deterministic frame-by-frame WebM export (null when cancelled). */
  exportVideo(opts?: VZFilmExportOptions): Promise<Blob | null>;
  /** PNG frames in a store-only ZIP (null when cancelled). */
  exportFrames(opts?: VZFilmExportOptions): Promise<Blob | null>;
}

export interface VZFilmClock {
  readonly time: number;
  readonly playing: boolean;
  readonly rate: number;
  readonly duration: number;
  readonly mode: 'internal' | 'audio';
  setDuration(sec: number): void;
  play(): void;
  pause(): void;
  seek(sec: number): void;
  setRate(rate: number): void;
  tick(): { t: number; ended: boolean };
}

export interface VZFilmAPI {
  parseFilmDSL(text: string): { title: string; aspect: string; audio: string; audioOffset: number; transition: VZFilmTransition; tdur: number; items: Record<string, unknown>[]; warnings: { line: number; message: string }[] };
  buildTimeline(items: Record<string, unknown>[], opts?: { transition?: VZFilmTransition; tdur?: number }): VZFilmTimeline;
  locate(timeline: VZFilmTimeline, t: number): VZFilmLocation | null;
  transitionFx(type: VZFilmTransition, p: number): { out: Record<string, unknown>; in: Record<string, unknown>; overlay: { color: 'black' | 'white'; alpha: number } | null };
  subsAt(timeline: VZFilmTimeline, t: number): VZFilmCue[];
  sfxBetween(timeline: VZFilmTimeline, from: number, to: number): VZFilmSound[];
  parseVTT(text: string): VZFilmCue[];
  createClock(opts?: { duration?: number; audio?: HTMLMediaElement | null; offset?: number; now?: () => number }): VZFilmClock;
  crc32(bytes: Uint8Array): number;
  zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array[];
  TRANSITIONS: VZFilmTransition[];
  ASPECTS: Record<'16:9' | '4:3' | '1:1' | '9:16', number>;
}

export interface VZIntrinsicElements {
  'vz-film': VZBaseAttributes & { title?: string; aspect?: '16:9' | '4:3' | '1:1' | '9:16'; autoplay?: boolean | string; loop?: boolean | string; audio?: string; 'audio-offset'?: number | string; transition?: VZFilmTransition; 'transition-dur'?: number | string; label?: string };
  'vz-shot': VZBaseAttributes & { dur?: number | string; transition?: VZFilmTransition; 'transition-dur'?: number | string; title?: string; sky?: 'day' | 'dusk' | 'plain'; push?: number | string; still?: number | string };
  'vz-sub': VZBaseAttributes & { at: string; who?: string };
  'vz-sfx': VZBaseAttributes & { at: number | string; src: string; volume?: number | string };
}

declare global {
  interface HTMLElementTagNameMap {
    'vz-film': VZFilmElement;
  }
}

export interface VZRuntime {
  /** Pure film helpers (present once tools/illustrate/film.js has loaded). */
  film?: VZFilmAPI;
  parseFilmDSL?: VZFilmAPI['parseFilmDSL'];
}

// ---------- vz-motion acting upgrade ----------
export type VZMotionExpression = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'scared' | 'thinking' | 'tired' | 'love' | 'laugh' | 'cry' | 'sleepy' | 'confused';
export type VZMotionViseme = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
export type VZMotionGait = 'walk' | 'run' | 'sneak' | 'tiptoe' | 'tired' | 'limp' | 'march' | 'hop' | 'skip';
export type VZMotionFx = 'rain' | 'snow' | 'wind' | 'fog' | 'smoke' | 'steam' | 'sparkle' | 'confetti' | 'dust' | 'fire' | 'bubbles' | 'hearts' | 'zzz' | 'sweat' | 'anger-vein' | 'question' | 'exclamation';
export type VZMotionTime = 'day' | 'dusk' | 'night';

/** A subtitle (from say / talk) or a sound cue (from sfx), in scene seconds. */
export type VZMotionCue =
  | { kind: 'say'; start: number; end: number; who: string; actor: string; text: string }
  | { kind: 'sfx'; at: number; start: number; end: number; src: string; volume: number };

export interface VZMotionVocabulary {
  verbs: string[]; directives: string[]; headers: string[]; expressions: VZMotionExpression[]; gaits: VZMotionGait[];
  gaitVerbs: string[]; interactions: string[]; fx: VZMotionFx[]; emotes: VZMotionFx[]; times: VZMotionTime[];
  camera: string[]; visemes: VZMotionViseme[]; aliases: Record<string, string>;
}

export interface VZRuntime {
  /** The DSL vocabulary for editors (present once tools/illustrate/motion.js has loaded). */
  motionVocabulary?(): VZMotionVocabulary;
  /** Lip-sync helpers: fold Vietnamese diacritics, text -> viseme track, viseme at progress k (0..1). */
  motionLipSync?: { VISEMES: VZMotionViseme[]; fold(text: string): string; of(ch: string): VZMotionViseme; track(text: string): Array<{ v: VZMotionViseme; w: number }>; at(track: Array<{ v: VZMotionViseme; w: number }>, k: number): VZMotionViseme };
}
