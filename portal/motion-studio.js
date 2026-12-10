/* Motion Studio model: the pure, DOM-free half of portal/motion-studio.html.
   A scene model { dur, width, label, actors[], props[], beats[] } <-> vz-motion DSL text, plus the timeline maths
   (snapping, move, resize), an undo stack, verb / target filtering and the starter templates.
   Loaded as a classic script (window.MotionStudio) by the page and through node:vm by tests/studio.test.mjs.
   Parsing is delegated to VZ.parseMotionDSL (tools/illustrate/motion.js): fromDSL(text, parse) never parses DSL itself.

   The verb table below is the only list of verbs in the studio. At runtime verbCatalog(VZ.motionRig) merges in every
   verb motion.js knows (motionRig.verbs) and every custom verb (motionRig.actions), so verbs added to the engine later
   show up in the "Add beat" menu with generic fields (target, text, tone) even before they get a row here. */
(function (root) {
  'use strict';

  // ---------- Verb table ----------
  // on: who can do it (actor | prop | camera | any = actor or prop)
  // target: '' (none) | 'opt' | 'req';  targets: which ids fit (any | props | actors | seat | vehicle | food | x = also a number)
  // fields: inspector controls beyond time, target, text and tone.  needs: hide the verb unless the scene has one.
  const VERBS = [
    { verb: 'walk', on: 'actor', group: 'Move', target: 'req', targets: 'any x', text: true, hint: 'walk to a prop, an actor or an x position' },
    { verb: 'grab', on: 'actor', group: 'Hands', target: 'opt', targets: 'any', text: true, fields: ['item'], hint: 'pick up an item (a picture or a text card)' },
    { verb: 'place', on: 'actor', group: 'Hands', target: 'opt', targets: 'any', text: true, fields: ['item'], hint: 'put the carried item on a prop or hand it to an actor' },
    { verb: 'toss', on: 'actor', group: 'Hands', target: 'req', targets: 'any x', text: true, fields: ['item'], hint: 'throw the item (or a paper plane) at the target' },
    { verb: 'point', on: 'actor', group: 'Hands', target: 'req', targets: 'any x', text: true, hint: 'aim an arm and an arrow at the target' },
    { verb: 'reach', on: 'actor', group: 'Hands', target: 'req', targets: 'any x', text: true, hint: 'hold a hand on the target' },
    { verb: 'eat', on: 'actor', group: 'Hands', target: 'opt', targets: 'food', text: true, needs: 'food', hint: 'spoonfuls from the target (or the carried food) to the mouth' },
    { verb: 'type', on: 'actor', group: 'Hands', target: 'opt', targets: 'props', text: true, hint: 'type on a keyboard or screen' },
    { verb: 'say', on: 'actor', group: 'Talk', text: true, hint: 'speech bubble' },
    { verb: 'think', on: 'actor', group: 'Talk', text: true, hint: 'thought bubble' },
    { verb: 'shrug', on: 'actor', group: 'Gesture', text: true },
    { verb: 'celebrate', on: 'actor', group: 'Gesture', text: true },
    { verb: 'cheer', on: 'actor', group: 'Gesture', text: true },
    { verb: 'wave', on: 'actor', group: 'Gesture', text: true },
    { verb: 'sit', on: 'actor', group: 'Body', target: 'opt', targets: 'seat', text: true, hint: 'sit down (on a seat prop)' },
    { verb: 'stand', on: 'actor', group: 'Body', text: true, hint: 'stand up (also gets off a seat)' },
    { verb: 'mount', on: 'actor', group: 'Ride', target: 'req', targets: 'vehicle', fields: ['passenger'], needs: 'vehicle', hint: 'walk to a vehicle and get on' },
    { verb: 'dismount', on: 'actor', group: 'Ride', target: 'opt', targets: 'any x', needs: 'vehicle', hint: 'get off, then walk to the target' },
    { verb: 'drive', on: 'prop', group: 'Ride', target: 'req', targets: 'any x', fields: ['ease'], needs: 'self-vehicle', hint: 'move the vehicle with its riders' },
    { verb: 'state', on: 'prop', group: 'Prop', text: true, fields: ['states', 'keep'], hint: 'switch the prop state (on, open, ringing...) for the range' },
    { verb: 'tween', on: 'any', group: 'Animate', fields: ['tween', 'ease'], hint: 'animate x, y, scale, opacity, rotation or depth' },
    { verb: 'camera', on: 'camera', group: 'Camera', fields: ['camera', 'ease'], hint: 'pan and zoom the whole world' },
  ];
  const TONES = ['accent', 'ok', 'warn', 'bad', 'info', 'muted', 'idea'];
  const EASES = ['soft', 'io', 'back', 'lin', 'in', 'out', 'out3', 'sm'];
  const TWEEN_KEYS = { x: [-450, 450, 1], y: [0, 200, 1], scale: [0.2, 3, 0.05], opacity: [0, 1, 0.05], rot: [-180, 180, 1], z: [0, 2, 0.1] };
  const CAMERA_KEYS = { zoom: [0.5, 3, 0.05], x: [-450, 450, 1], y: [0, 200, 1] };
  const GENERIC_STATES = ['hot', 'busy', 'open', 'lit', 'off', 'filled'];
  const SHAPE_KINDS = ['box', 'tall', 'wide', 'cylinder', 'screen', 'panel', 'platform', 'image'];
  const CLASSIC_KINDS = ['db', 'shelf', 'server', 'queue', 'gate', 'door', 'lever', 'desk'];
  const PREFIX_VERBS = new Set(['state', 'tween', 'drive']);   // written "<verb> <id> ..."
  const ITEM_VERBS = new Set(['grab', 'place', 'toss']);
  const NUM_RE = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
  const COORD_RE = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:,-?(?:\d+(?:\.\d+)?|\.\d+))?$/;
  const MIN_LEN = 0.1;

  const VERB_BY = new Map(VERBS.map(v => [v.verb, v]));

  // Merge the table with what the engine knows at runtime (rig = VZ.motionRig; missing in tests is fine).
  function verbCatalog(rig) {
    const out = VERBS.map(v => Object.assign({}, v));
    const seen = new Set(out.map(v => v.verb));
    const extra = [];
    if (rig && Array.isArray(rig.verbs)) extra.push(...rig.verbs);
    if (rig && rig.actions && typeof rig.actions.keys === 'function') extra.push(...rig.actions.keys());
    for (const name of extra) {
      const v = String(name).toLowerCase();
      if (seen.has(v) || v === 'ride' || v === 'receive') continue;
      seen.add(v);
      out.push({ verb: v, on: 'actor', group: 'More', target: 'opt', targets: 'any x', text: true, custom: true, hint: 'engine verb' });
    }
    return out;
  }

  // ---------- Small helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = (v, step) => Math.round(v / step) * step;
  function num(v, digits = 2) {
    if (!Number.isFinite(v)) return '0';
    const s = Number(v.toFixed(digits)).toString();
    return s === '-0' ? '0' : s;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  // Quote a value for the DSL when the bare token would read back as something else (number, boolean, spaces).
  function val(v) {
    if (typeof v === 'number') return num(v, 3);
    if (v === true) return 'true';
    if (v === false) return 'false';
    const s = String(v).replace(/"/g, "'");
    if (!s || /[\s"'()]/.test(s) || NUM_RE.test(s) || /^(true|yes|on|false|no|off)$/i.test(s) || s.includes('->')) return `"${s}"`;
    return s;
  }
  const quote = s => `"${String(s).replace(/"/g, "'").replace(/[\r\n]+/g, ' ')}"`;
  const shortKind = k => String(k || '').replace(/^pack:everyday\//, 'everyday:');
  const isAsset = k => String(k || '').includes(':');

  function slugId(name) {
    const s = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 20);
    return /^[a-z]/.test(s) ? s : `x${s || ''}`.replace(/-+$/, '') || 'x';
  }
  function uniqueId(scene, base) {
    const taken = new Set([...scene.actors.map(a => a.id), ...scene.props.map(p => p.id), 'camera', 'tween', 'state', 'drive', 'ride', 'mount', 'dismount']);
    const b = slugId(base);
    if (!taken.has(b)) return b;
    for (let i = 2; ; i++) if (!taken.has(`${b}${i}`)) return `${b}${i}`;
  }
  let beatSeq = 0;
  const newBeatId = () => `b${++beatSeq}`;

  // ---------- Model ----------
  function emptyScene() { return { dur: 8, width: 560, label: '', actors: [], props: [], beats: [] }; }

  // Parsed spec (VZ.parseMotionDSL output) -> studio model. Defaults the parser fills in are dropped, so the
  // generated DSL stays as short as the hand-written one.
  function fromSpec(spec) {
    const s = { dur: spec.dur, width: spec.width, label: spec.label || '', actors: [], props: [], beats: [] };
    for (const a of spec.actors || []) {
      s.actors.push({
        id: a.id, x: a.x || 0, y: a.y || 0, z: a.z || 0, label: a.label == null ? a.id : a.label,
        tone: a.tone && a.tone !== 'accent' ? a.tone : '', color: a.color || '', size: a.size || 1,
        face: a.face === -1 ? -1 : 1, hat: !!a.hat, bot: !!a.bot,
      });
    }
    for (const p of spec.props || []) {
      const states = Object.assign({}, p.state0 || {});
      s.props.push({
        id: p.id, kind: shortKind(p.kind), x: p.x || 0, y: p.y || 0, z: p.z || 0, label: p.label || '',
        tone: p.tone && p.tone !== 'info' ? p.tone : '', color: p.color || '', icon: p.icon || '', src: p.src || '',
        w: p.w || 0, h: p.h || 0, size: p.size || 0, face: p.face === -1 ? -1 : 1, states,
      });
    }
    for (const b of spec.beats || []) {
      const args = Object.assign({}, b.args || {});
      if (args.item != null && typeof args.item === 'string') args.item = shortKind(args.item);
      s.beats.push({
        id: newBeatId(), t0: b.t0, t1: b.t1, who: b.actor, verb: b.action, target: b.target || '',
        text: b.text || '', tone: b.tone && b.tone !== 'accent' ? b.tone : '', args,
      });
    }
    return s;
  }
  function fromDSL(text, parse) {
    const spec = parse(String(text || ''));
    return { scene: fromSpec(spec), warnings: spec.warnings || [] };
  }

  // ---------- Model -> DSL ----------
  function actorLine(a) {
    const out = [`actor ${a.id} at ${num(a.x, 1)}${a.y > 0 ? `,${num(a.y, 1)}` : ''}`];
    if (a.label !== a.id) out.push(`label=${quote(a.label)}`);
    if (a.tone) out.push(`tone=${a.tone}`);
    if (a.color) out.push(`color=${quote(a.color)}`);
    if (a.size && a.size !== 1) out.push(`size=${num(a.size)}`);
    if (a.z) out.push(`z=${num(a.z, 1)}`);
    if (a.face === -1) out.push('face=left');
    if (a.hat) out.push('hat');
    if (a.bot) out.push('bot');
    return out.join(' ');
  }
  function propLine(p) {
    const out = [`prop ${p.id} kind=${p.kind} at ${num(p.x, 1)}${p.y > 0 ? `,${num(p.y, 1)}` : ''}`];
    if (p.label) out.push(`label=${quote(p.label)}`);
    if (p.tone) out.push(`tone=${p.tone}`);
    if (p.color) out.push(`color=${quote(p.color)}`);
    if (p.icon) out.push(`icon=${quote(p.icon)}`);
    if (p.src) out.push(`src=${quote(p.src)}`);
    if (p.w) out.push(`w=${num(p.w, 1)}`);
    if (p.h) out.push(`h=${num(p.h, 1)}`);
    if (p.size) out.push(`size=${num(p.size, 1)}`);
    if (p.z) out.push(`z=${num(p.z, 1)}`);
    if (p.face === -1) out.push('face=left');
    for (const [k, v] of Object.entries(p.states || {})) {
      if (v === true) out.push(k);
      else if (v !== false && v != null) out.push(`${k}=${val(v)}`);
    }
    return out.join(' ');
  }
  function beatLine(b) {
    const out = [`${num(b.t0, 2)}..${num(b.t1, 2)} :`];
    const args = Object.assign({}, b.args || {});
    const free = b.verb === 'state' || !VERB_BY.has(b.verb);
    if (b.verb === 'camera') out.push('camera');
    else if (PREFIX_VERBS.has(b.verb)) out.push(b.verb, b.who);
    else out.push(b.who, b.verb);
    if (b.target) {
      if (b.verb === 'mount') out.push(b.target);
      else out.push('->', b.target);
    }
    if (b.verb === 'mount' && args.passenger) { out.push('as passenger'); delete args.passenger; }
    if (args.item != null && args.item !== '') { out.push(`item=${val(args.item)}`); }
    delete args.item;
    if (ITEM_VERBS.has(b.verb) && args.card) { out.push('card'); delete args.card; }
    for (const [k, v] of Object.entries(args)) {
      if (v == null || v === '') continue;
      if (v === true && free) out.push(k);
      else out.push(`${k}=${val(v)}`);
    }
    if (b.text) out.push(quote(b.text));
    if (b.tone) out.push(`(${b.tone})`);
    return out.join(' ');
  }
  function sortedBeats(scene) {
    return scene.beats.map((b, i) => [b, i]).sort((u, v) => u[0].t0 - v[0].t0 || u[0].t1 - v[0].t1 || u[1] - v[1]).map(x => x[0]);
  }
  function toDSL(scene) {
    const lines = [`dur: ${num(scene.dur, 2)}`, `width: ${num(scene.width, 0)}`];
    if (scene.label) lines.push(`label: ${String(scene.label).replace(/[\r\n]+/g, ' ')}`);
    for (const a of scene.actors) lines.push(actorLine(a));
    for (const p of scene.props) lines.push(propLine(p));
    for (const b of sortedBeats(scene)) lines.push(beatLine(b));
    return lines.join('\n');
  }
  // DSL line of each beat id (1-based), so a warning on line N selects its beat in the timeline
  function beatLines(scene) {
    const m = new Map();
    const head = 2 + (scene.label ? 1 : 0) + scene.actors.length + scene.props.length;
    sortedBeats(scene).forEach((b, i) => m.set(head + i + 1, b.id));
    return m;
  }

  // ---------- Asset meta helpers (meta = ref -> { category, states, rig, tags, scale }) ----------
  const metaOf = (metaFn, kind) => (typeof metaFn === 'function' ? metaFn(kind) : metaFn && metaFn[kind]) || null;
  const isVehicle = m => !!(m && m.rig && m.rig.seat && (m.rig.grip || m.rig.pedal));
  const hasSeat = m => !!(m && m.rig && m.rig.seat);
  const isFood = m => !!(m && (m.category === 'food'));

  // Verbs that make sense on a track: prop tracks get state / tween (+ drive for vehicles); actor tracks get the actor
  // verbs, with ride verbs only when the scene has a vehicle and eat only when there is food around.
  function verbsFor(scene, who, metaFn, catalog) {
    const cat = catalog || VERBS;
    if (who === 'camera') return cat.filter(v => v.on === 'camera');
    const prop = scene.props.find(p => p.id === who);
    if (prop) {
      const m = metaOf(metaFn, prop.kind);
      return cat.filter(v => (v.on === 'prop' || v.on === 'any') && (v.needs !== 'self-vehicle' || isVehicle(m)));
    }
    const vehicles = scene.props.some(p => isVehicle(metaOf(metaFn, p.kind)));
    const food = scene.props.some(p => isFood(metaOf(metaFn, p.kind)))
      || scene.beats.some(b => b.who === who && ITEM_VERBS.has(b.verb));
    return cat.filter(v => {
      if (v.on !== 'actor' && v.on !== 'any') return false;
      if (v.needs === 'vehicle') return vehicles;
      if (v.needs === 'food') return food;
      return true;
    });
  }

  // Target choices for a beat: [{ id, label, type: 'actor'|'prop' }] filtered by the verb's targets rule.
  function targetsFor(scene, beat, metaFn) {
    const def = VERB_BY.get(beat.verb) || { targets: 'any x' };
    const rule = def.targets || 'any';
    const actors = scene.actors.filter(a => a.id !== beat.who).map(a => ({ id: a.id, label: a.label || a.id, type: 'actor' }));
    const props = scene.props.filter(p => p.id !== beat.who).map(p => ({ id: p.id, label: p.label || p.id, type: 'prop', meta: metaOf(metaFn, p.kind) }));
    const strip = list => list.map(({ meta, ...r }) => r);
    if (/vehicle/.test(rule)) return strip(props.filter(p => isVehicle(p.meta)));
    if (/seat/.test(rule)) return strip(props.filter(p => hasSeat(p.meta) && !isVehicle(p.meta)));
    if (/food/.test(rule)) {
      const f = props.filter(p => isFood(p.meta));
      return strip(f.length ? f : props);
    }
    if (/props/.test(rule)) return strip(props);
    if (/actors/.test(rule)) return actors;
    return actors.concat(strip(props));
  }
  const allowsX = verb => /\bx\b/.test((VERB_BY.get(verb) || { targets: 'any x' }).targets || '');

  // ---------- Edits (all mutate the scene in place and return what changed) ----------
  function addActor(scene, o = {}) {
    const id = uniqueId(scene, o.id || o.name || o.label || 'actor');
    const a = {
      id, x: Number.isFinite(o.x) ? o.x : 0, y: o.y || 0, z: o.z || 0, label: o.label != null ? o.label : (o.name || id),
      tone: o.tone && o.tone !== 'accent' ? o.tone : '', color: o.color || '', size: o.size || 1, face: o.face === -1 ? -1 : 1,
      hat: !!o.hat, bot: !!o.bot,
    };
    scene.actors.push(a);
    return a;
  }
  function addProp(scene, o = {}) {
    const kind = shortKind(o.kind || 'box');
    const base = o.id || o.name || (isAsset(kind) ? kind.split(/[:/]/).pop() : kind);
    const p = {
      id: uniqueId(scene, base), kind, x: Number.isFinite(o.x) ? o.x : 0, y: o.y || 0, z: o.z || 0, label: o.label || '',
      tone: o.tone && o.tone !== 'info' ? o.tone : '', color: o.color || '', icon: o.icon || '', src: o.src || '',
      w: o.w || 0, h: o.h || 0, size: o.size || 0, face: o.face === -1 ? -1 : 1, states: Object.assign({}, o.states || {}),
    };
    scene.props.push(p);
    return p;
  }
  // Remove an actor or prop with its beats; beats that targeted it lose the target.
  function removeEntity(scene, id) {
    scene.actors = scene.actors.filter(a => a.id !== id);
    scene.props = scene.props.filter(p => p.id !== id);
    scene.beats = scene.beats.filter(b => b.who !== id);
    for (const b of scene.beats) if (b.target === id) b.target = '';
  }
  function defaultBeat(scene, who, verb, t0, metaFn) {
    const len = verb === 'walk' || verb === 'drive' ? 2 : verb === 'say' || verb === 'think' ? 1.4 : 1;
    const start = clamp(round(t0 || 0, 0.1), 0, Math.max(0, scene.dur - MIN_LEN));
    const b = { id: newBeatId(), t0: +start.toFixed(2), t1: +Math.min(scene.dur, start + len).toFixed(2), who, verb, target: '', text: '', tone: '', args: {} };
    if (b.t1 - b.t0 < MIN_LEN) b.t0 = +(b.t1 - MIN_LEN).toFixed(2);
    const def = VERB_BY.get(verb) || {};
    if (def.target === 'req') {
      const t = targetsFor(scene, b, metaFn)[0];
      if (t) b.target = t.id;
      else if (allowsX(verb)) {
        const self = scene.actors.find(a => a.id === who) || scene.props.find(p => p.id === who);
        b.target = num(clamp((self ? self.x : 0) + 120, -scene.width / 2, scene.width / 2), 0);
      }
    }
    if (verb === 'say') b.text = 'Hello!';
    if (verb === 'think') b.text = 'Hmm...';
    if (verb === 'tween') b.args = { x: 0 };
    if (verb === 'camera') b.args = { zoom: 1.4, x: 0 };
    if (verb === 'state') {
      const p = scene.props.find(q => q.id === who);
      const m = p && metaOf(metaFn, p.kind);
      const st = m && m.states && m.states[0];
      b.args = { [st || 'busy']: true };
    }
    return b;
  }
  function addBeat(scene, who, verb, t0, metaFn) {
    const b = defaultBeat(scene, who, verb, t0, metaFn);
    scene.beats.push(b);
    return b;
  }
  function deleteBeat(scene, id) {
    const n = scene.beats.length;
    scene.beats = scene.beats.filter(b => b.id !== id);
    return scene.beats.length !== n;
  }
  const findBeat = (scene, id) => scene.beats.find(b => b.id === id) || null;

  // ---------- Snapping ----------
  // Edges every other beat offers (any track), plus the scene start and end and optional extra times (the playhead).
  function snapEdges(scene, exceptId, extra = []) {
    const out = [0, scene.dur, ...extra];
    for (const b of scene.beats) if (b.id !== exceptId) out.push(b.t0, b.t1);
    return out;
  }
  // Snap one time: the nearest edge within threshold wins, else the grid.
  function snapTime(t, edges = [], opts = {}) {
    const grid = opts.grid ?? 0.1, threshold = opts.threshold ?? 0.08;
    let best = null, bd = Infinity;
    for (const e of edges) {
      const d = Math.abs(e - t);
      if (d < bd) { bd = d; best = e; }
    }
    if (best != null && bd <= threshold) return { t: +best.toFixed(3), edge: best };
    return { t: grid > 0 ? +round(t, grid).toFixed(3) : t, edge: null };
  }
  // Move a beat so it starts at t0 (length kept); whichever of its two edges lands nearer an edge snaps.
  function moveBeat(scene, id, t0, opts = {}) {
    const b = findBeat(scene, id);
    if (!b) return null;
    const len = b.t1 - b.t0;
    let start = clamp(t0, 0, Math.max(0, scene.dur - len));
    if (opts.snap !== false) {
      const edges = snapEdges(scene, id, opts.extra);
      const a = snapTime(start, edges, opts), z = snapTime(start + len, edges, opts);
      const da = a.edge != null ? Math.abs(a.t - start) : Infinity;
      const dz = z.edge != null ? Math.abs(z.t - (start + len)) : Infinity;
      if (da === Infinity && dz === Infinity) start = a.t;
      else start = da <= dz ? a.t : z.t - len;
      start = clamp(start, 0, Math.max(0, scene.dur - len));
    }
    b.t0 = +start.toFixed(2);
    b.t1 = +(start + len).toFixed(2);
    return b;
  }
  // Drag one edge to t; the beat never gets shorter than 0.1 s or leaves 0..dur.
  function resizeBeat(scene, id, edge, t, opts = {}) {
    const b = findBeat(scene, id);
    if (!b) return null;
    let v = t;
    if (opts.snap !== false) v = snapTime(t, snapEdges(scene, id, opts.extra), opts).t;
    if (edge === 'start') b.t0 = +clamp(v, 0, b.t1 - MIN_LEN).toFixed(2);
    else b.t1 = +clamp(v, b.t0 + MIN_LEN, scene.dur).toFixed(2);
    return b;
  }
  function nudgeBeat(scene, id, dt) {
    const b = findBeat(scene, id);
    if (!b) return null;
    return moveBeat(scene, id, b.t0 + dt, { snap: false });
  }

  // ---------- Undo stack (snapshots are strings: the DSL or JSON of the scene) ----------
  function createHistory(limit = 200) {
    const h = {
      stack: [], index: -1, limit,
      push(snap) {
        if (h.index >= 0 && h.stack[h.index] === snap) return false;
        h.stack.splice(h.index + 1);
        h.stack.push(snap);
        if (h.stack.length > h.limit) h.stack.shift();
        h.index = h.stack.length - 1;
        return true;
      },
      current: () => (h.index >= 0 ? h.stack[h.index] : null),
      canUndo: () => h.index > 0,
      canRedo: () => h.index < h.stack.length - 1,
      undo() { if (!h.canUndo()) return null; h.index--; return h.stack[h.index]; },
      redo() { if (!h.canRedo()) return null; h.index++; return h.stack[h.index]; },
    };
    return h;
  }

  // ---------- Share helpers (UTF-8 <-> base64url, no deps) ----------
  function bytesToB64url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlToBytes(s) {
    const b = String(s).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const encodeText = s => bytesToB64url(new TextEncoder().encode(s));
  const decodeText = s => new TextDecoder().decode(b64urlToBytes(s));

  // ---------- Standalone export ----------
  function standaloneHTML(dsl, o = {}) {
    const version = o.version || '0.2.0';
    const base = o.base || `https://cdn.jsdelivr.net/npm/vizbox@${version}/`;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const title = o.title || 'Animated scene';
    const body = String(dsl).replace(/<\/(script)/gi, '<\\/$1').split('\n').map(l => `    ${l}`).join('\n');
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<script src="${esc(base)}core.js" defer></script>
<style>
  body { margin: 0; padding: 24px clamp(12px, 3vw, 40px); font: 15px/1.5 var(--vz-sans, system-ui, sans-serif); background: var(--vz-bg, #fff); color: var(--vz-ink, #111); }
</style>
</head>
<body>
<vz-motion play="${esc(o.play || 'loop')}" height="${Number(o.height) || 320}"${o.caption ? ` caption="${esc(o.caption)}"` : ''}>
  <script type="text/plain">
${body}
  </script>
</vz-motion>
</body>
</html>
`;
  }

  // ---------- Templates ----------
  const TEMPLATES = [
    {
      id: 'hanoi', name: 'Morning in Hanoi', dsl: `dur: 12
width: 700
label: Minh rides his motorbike to the pho cart, gets off and buys a banh mi; Lan eats pho on a plastic stool, and when her phone rings Minh points at it.
actor minh at -320 label="Minh"
actor lan at -90 label="Lan" tone=info
prop bike kind=everyday:motorbike at -255
prop stool kind=everyday:plastic-stool at -70 z=1
prop pho kind=everyday:noodle-soup-bowl at -36,24 label="Pho" z=1
prop phone kind=everyday:smartphone at -4,24 label="Phone" z=1
prop cart kind=everyday:street-food-cart at 262 label="Pho cart"
0..0.8 : lan sit -> stool
0.3..1.7 : minh mount bike
1.2..4.6 : lan eat -> pho
2..5.4 : drive bike -> 70 ease=io
3..4.6 : state pho on keep "steaming hot" (warn)
5.6..6.8 : minh dismount -> 170
6.8..7.8 : minh grab -> cart "banh mi" (warn)
7.6..10.4 : state phone ringing
8..9.6 : minh point -> phone "Lan, your phone!"
9.4..10.4 : lan reach -> phone
10.4..11.8 : lan say "Hello?" (info)`,
    },
    {
      id: 'delivery', name: 'A delivery', dsl: `dur: 10
width: 640
label: Tuan rides a delivery motorbike to Mai's shop and hands her a parcel.
actor tuan at -290 label="Tuan" tone=warn hat
actor mai at 230 label="Mai" tone=info face=left
prop moto kind=everyday:delivery-motorbike at -230
prop shop kind=everyday:shop-front at 280 label="Mai's shop" z=1
0..1.2 : tuan mount moto
1..4.4 : drive moto -> 60 ease=io
4.6..5.6 : tuan dismount -> 120
5.6..6.4 : tuan grab item=everyday:parcel-box "Parcel"
5.8..7 : mai say "Is that mine?" (info)
6.6..7.8 : tuan place -> mai "Delivered!" (ok)
8..9.6 : mai celebrate "Thanks!" (ok)
8.2..9.6 : tuan wave`,
    },
    {
      id: 'classroom', name: 'A classroom question', dsl: `dur: 9
width: 560
label: An asks why leaves are green; the teacher thinks, walks over and answers.
actor teacher at -170 label="Teacher" size=1.1
actor an at 130 label="An" tone=info face=left
prop board kind=everyday:whiteboard at -235 label="Board"
prop desk kind=everyday:school-desk-chair at 150
0..1 : an sit -> desk
1..2.6 : teacher point -> board "Photosynthesis"
2.8..4.2 : an say "Why are leaves green?" (info)
4.4..5.8 : teacher think "Good question"
5.8..7.2 : teacher walk -> 40
7.2..8.8 : teacher say "Chlorophyll reflects green light" (ok)`,
    },
    {
      id: 'market', name: 'A market purchase', dsl: `dur: 10
width: 600
label: Lan buys a banh mi at the market stall, pays by QR and eats it.
actor lan at -250 label="Lan" tone=info
actor seller at 140 label="Seller" tone=warn face=left hat
prop stall kind=everyday:market-stall at 215 z=1
prop qr kind=everyday:qr-stand at 60 label="QR"
0..2.2 : lan walk -> -10
1.4..2.6 : seller wave
2.4..3.6 : lan say "One banh mi, please" (info)
3.6..4.6 : seller grab "banh mi"
4.6..5.8 : seller place -> lan
6..7.2 : lan reach -> qr "Paid 25k" (ok)
7.4..9.6 : lan eat
7.6..8.8 : seller say "Enjoy!" (ok)`,
    },
  ];

  const api = {
    VERBS, TONES, EASES, TWEEN_KEYS, CAMERA_KEYS, GENERIC_STATES, SHAPE_KINDS, CLASSIC_KINDS, TEMPLATES, MIN_LEN,
    verbCatalog, verbsFor, targetsFor, allowsX, isVehicle, hasSeat, isFood,
    emptyScene, fromSpec, fromDSL, toDSL, beatLine, actorLine, propLine, beatLines, sortedBeats, clone, num, slugId, uniqueId,
    addActor, addProp, removeEntity, addBeat, defaultBeat, deleteBeat, findBeat,
    snapEdges, snapTime, moveBeat, resizeBeat, nudgeBeat, createHistory,
    encodeText, decodeText, bytesToB64url, b64urlToBytes, standaloneHTML, shortKind, isAsset, COORD_RE,
  };
  root.MotionStudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
