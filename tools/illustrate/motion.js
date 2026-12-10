/* vz-motion — 60fps living hand-drawn IK animated explainer stage on Retina Canvas.
   Core 2-bone IK rig, Hermite zero-slip foot cycle, walk integration, figure/robot/prop drawing helpers adapted from
   nilbuild/stick-scene by Kamran Ahmed (MIT License, Copyright (c) 2026 Kamran Ahmed), extended with
   VizBox 6-theme live token adaptation, 6 engineering presets, an open choreography DSL and JS extension API.
   Presets: <vz-motion preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" play="view|click|hover|loop|idle|none" height="230"></vz-motion>
   Attributes: preset | play=view|click|hover|loop|idle|none (none = static still) | t="2.5" (still frame at 2.5s)
     | height (stage px) | caption | label (accessible name) | title (corner pill) | no-floor | no-frame.
   Declarative DSL:
     <vz-motion play="view" height="240" caption="Cache hit">
       <script type="text/plain">
         dur: 6
         width: 460
         actor dev at -150 label="Dev" tone=accent
         prop shelf kind=shelf at -40 label="Cache" tone=ok
         prop db kind=db at 150 label="Postgres" tone=info
         0.0..1.4 : dev walk -> db : "MISS 48ms" (bad)
         1.4..2.2 : dev grab "row #7" (warn)
         2.2..3.6 : dev walk -> shelf
         3.6..4.3 : dev place "cached" (ok)
         4.3..5.6 : dev celebrate "2ms HIT!" (ok)
       </script>
     </vz-motion>
   Header lines: dur: <sec 1.5..30> | width: <world units 260..900> | label: <accessible description>.
   Actors: actor <id> at x[,y] [label="..."] [tone=accent|ok|warn|bad|info|muted|idea] [color="#hex"] [size=0.8..1.4]
     [z=0..2] [face=left] [hat] [bot]. y = elevation above the floor (an elevated actor stands on a plank).
   Props: prop <id> kind=<kind> at x[,y] [label="..."] [tone=...] [color="#hex"] [icon="..."] [src="..."] [w=..] [h=..]
     [z=0..2] [face=left] [hot|open|lit|busy|count=3|item="x" ... initial state]. y > 0 puts the prop on a pedestal.
     Composable kinds: box | tall | wide | cylinder | screen | panel | platform | image (src=).
     Classic kinds: db | shelf | server | queue | gate | door | lever | desk. Unknown kinds draw a box and warn.
     icon= / src= accept "emoji:🚀", "svg:<path d='...'/>" (24x24 stroke icon), an image URL or data: URI,
     any VZ.assets reference (e.g. "stamp:qr", "lucide:printer") and plain VZ.icon names. Images load with
     crossOrigin="anonymous"; a failed or CORS-blocked image shows a placeholder with a red "!" so PNG/WebM export never taints.
     Asset kinds: a kind with ":" is a VZ.assets reference drawn as the prop itself, standing on the floor (its anchor)
     and sized by the pack item's scale next to the stick figure; size= (box side), w= and h= override:
       prop pot kind=pack:everyday/rice-cooker at -60 label="Rice cooker"     (or kind=everyday:rice-cooker)
       prop prn kind=lucide:printer at 80 size=40
       1.0..3.0 : state pot on "cooking..."      any state the item defines swaps in its state SVG (on, open, ringing,
                                                 moving, ...); a bare word on the prop line sets the initial state
     Unknown asset refs and state names the item does not define are listed in the warning panel (with the item's
     available states) once its pack has loaded; generic overlays (hot, busy, lit, count, filled, off) still apply.
     Browse every object, its states and a ready-to-paste prop line in portal/assets.html.
   Beats: <start>..<end> : <who> <verb> [-> target] [key=value ...] ["text"] [(tone)]   (decimals everywhere)
     target = prop id | actor id | x | x,y. Beats whose time ranges overlap run in parallel, so grouping is just
     giving several beats the same range.
     walk -> target        walk there (x,y or a platform prop climbs to that elevation)
     grab [-> target] ["item"]  reach and pick up an item (a text card that grows with its text, or a real picture, see Items)
     place [-> target]     put the carried item onto that prop (filled state) or hand it to that actor (who reaches
                           out for it); with no target, the nearest prop
     toss -> target "msg"  throw a paper plane from the hand at the target, the text pops up there (an asset item
                           flies as itself instead of the plane)
     point -> target ["text"]   aim the arm and an arrow at the target; the text sits next to the target
     reach -> target       hold a hand on the target;  eat [-> target]  spoonfuls between the target and the mouth
     type [-> target] | say "..." | think | shrug | celebrate | cheer | wave | sit [-> prop] | stand
     phone                 hold the carried item (grab everyday:smartphone first) to the ear for the beat: a phone call;
                           pair it with talk for the speaking lines
     Aimed gestures (point, reach, grab, place, toss, type, eat) send the hand through the arm IK to the target's real
     point and height: a prop's rig "touch" point, else its centre (point, toss) or the near side of its top (the
     others; a prop taller than the actor is touched on its near face at chest height); an actor's chest (point) or
     hand (place, grab, reach); x,y as given. The actor turns to the target, the head tilts toward it, a low target
     makes the body lean and squat, and reach/grab/place/type/eat take a short step closer (at most 80 units) first.
   Items (grab, place, toss, eat): what a character carries is a picture when the item is an asset, a text card otherwise.
     1. Explicit: a bare asset ref or item=<ref>, any VZ.assets form:
          grab everyday:banh-mi            grab "Banh mi" item=everyday:banh-mi      (the text becomes a small label)
          place -> buyer item=pack:everyday/parcel-box        toss -> api item=lucide:file
     2. Automatic: a grab / place / toss text (or item=<text>) that, normalised (lowercase, accents folded, "d" for the
        stroked d, spaces and underscores to hyphens), exactly equals an everyday pack item id or one of its tags
        ("banh mi", "Banh mi", "pho", "coffee") uses that item's picture and keeps the text as a small label under it.
        A tag that several items share picks the first in pack order; there is no fuzzy matching, so "row #7" stays a card.
     3. card forces the text card:  grab "row #7" card.  Abstract text with no match is a card, as before.
     state=<name> on a grab / place / toss picks the item's state SVG (coffee-cup state=on steams). A held item is drawn at the
     hand (the pack rig "touch" point if the item defines one, else its bottom centre), mirrored to the actor's facing, sized
     from its pack scale against the figure and clamped to 14..34 px (VZ.motionItems.side(scale, actorSize)). While the asset
     is still loading the text card stands in, never a blank.
     place -> prop sets the item ON the prop (its rig "touch" point, else the top surface) and it stays drawn there until the
     scene ends, a later "grab -> prop" without an item of its own takes it back into the hand, or an eat -> prop finishes a food
     item. place -> actor moves it into that actor's hand. toss flies the real picture along an arc with a gentle spin and a
     fade on arrival (it throws the carried asset when the beat names none); text items keep the paper plane. eat with no
     target raises the carried item to the mouth, and a food-category item shrinks bite by bite and is gone at the end.
     state <prop> filled item=everyday:mooncake [itemstate=name] [card] draws the asset on a shelf or any prop.
     stateAt adds actors[id].carryRef / carryState / heldSize / flight and props[id].state.itemRef.
   Riding and sitting (props whose pack item or registerMotionProp carries a "rig": seat, grip, feet, passenger, pedal,
     occlude, wheels, touch; see assets/packs/STYLE.md):
     <actor> mount <prop> [as passenger]   (or: ride <actor> -> <prop>, <actor> ride -> <prop>) walk to the seat and
                           swing a leg over it; from then on the hip, hands and feet are pinned to the rig's seat, grip
                           and feet in world space, so the rider follows every drive / tween / camera move of the prop
     <actor> dismount [-> x | target]      swing off, then walk there (stand also gets off a seat)
     <actor> sit -> <prop> sit down on its seat rig (feet on its feet point when it has one), stand to get up
     drive <prop> -> x | target [ease=..]  (or: <prop> drive -> x, or <rider> drive -> x) move the prop with its riders:
                           it turns to the travel direction, takes its "moving" state if the item has one, spins the
                           rig's wheels, pedals turn with the distance, riders lean back speeding up and forward braking.
                           A tween of x on a prop someone rides does the same.
     occlude (car, taxi, bus): the body hides the rider below the window. A prop without a rig still works (the rider
     sits on its top centre) and the warning panel names the missing rig.
     state <prop> key=value ... ["caption"]   (or: <prop> state ...) set prop state inside the range:
                           hot, busy, open, lit, off, count=N, filled, item="x", active=N (db), pull=0..1 (lever),
                           plus any custom key for registered props; add keep to hold it after the range ends
     tween <id> x=.. y=.. scale=.. opacity=.. rot=.. z=.. [ease=soft|io|back|lin]   animate a prop or actor
                           (actors: x, y, scale, opacity, z; a riding actor follows its prop instead)
     camera zoom=1.5 x=.. y=.. [ease=...]   pan and zoom the whole world: (x, y) is the world point kept at the
                           floor centre, so y > 0 follows something elevated (holds after the range)
   Depth: z=0 is the front lane; z=1 and z=2 sit further back, drawn first, smaller and faded.
   Film style (the default for DSL scenes): characters are Microsoft Fluent Emoji Flat people (MIT) bent to the skeleton
     by linear blend skinning, flat fills with no outlines, soft contact shadows, a walk cycle with contact / down /
     passing / up and a heel-to-toe roll, critically damped follow-through (a pure function of time), depth of field on
     the far set layer and a colour grade by time of day. Name tags are off (labels: on, or <vz-motion labels>, shows them).
     Headers: look: flat|stick (stick = the classic stick figures) | labels: on|off. principles: off restores the classic
     engine (stick figures, name tags, the stick walk). Actor attributes for the cast: build=slim|average|broad
     hair=short|bob|long|bun|bald|grey top=<colour name or #hex> bottom=<colour name or #hex> skin="#hex" (snapped to the
     five Fluent tones) hat (a conical hat). Unstyled actors get a stable outfit from their id and tone.
   Acting (a 2D animated film). Every DSL scene gets faces and the animation principles; presets do not change.
     Film headers: face: simple|none (default simple) | exaggerate: 0..2 (default 1) | principles: on|off |
       time: day|dusk|night | vignette: 0..1 | typewriter: on|off. Element attributes: no-principles, exaggerate="1.5",
       vignette[="0.4"], no-typewriter.
     Timing: "a..b : ..." a range; "t : ..." one time (set crossfades 1 s, time 1.5 s, light 0.3 s, face 0.35 s; fx and
       camera follow / shake / closeup last to the end); a directive line with no time applies from the start (fx, camera
       follow / shake / closeup for the whole scene).
     Faces: actor ... face=simple|none (face=left|right is still the facing) skin="#f5c9a0". An open head with eyes,
       brows and a mouth; automatic blinks; the eyes look at the current aim or partner.
       face <actor> <expression> [intensity 0..1.5] [quiet]   expressions: neutral happy sad angry surprised scared thinking
                           tired love laugh cry (tears) sleepy confused. A face holds after its beat (the range is the
                           blend time); angry, scared, sleepy, surprised, confused and love bring their manga mark (quiet
                           drops it). Verbs add their own while they play: celebrate / cheer laugh, shrug confused, think
                           thinking, wave happy, jump, fall, hug, handshake, high-five, push, pull, dance, lie (sleepy).
     Lip-sync: say "..." moves the mouth with Rhubarb Lip Sync's nine shapes (A closed M B P, B teeth, C open, D wide,
       E rounded, F puckered, G F/V, H L, X rest): Vietnamese diacritics are folded, letters map to shapes, vowels last
       longer than consonants and punctuation pauses, spread over about 65 ms per character (at most 80% of the beat).
       lipsync="<url of a Rhubarb JSON>" uses its mouthCues instead (times from the beat start). The bubble types the
       text out in step (typewriter=off on the beat, typewriter: off, or no-typewriter to show it whole).
       say -> <actor> / talk -> <actor> ["..."]: the speaker faces the listener, who faces back and nods; talk without
       text babbles. VZ.motionLipSync = { VISEMES, fold, of, track, at }.
     Locomotion (feet never slide: the planted foot moves back at the body speed):
       walk -> x gait=walk|run|sneak|tiptoe|tired|limp|march|hop|skip, or the verbs run | sneak | tiptoe | limp | march |
       hop | skip | trudge (= tired) -> x.   jump [-> x | platform] [h=]  crouch, take off, arc, land (on a platform top).
       climb -> platform   fall [-> x] [forward]  (stays down)   getup   kneel | lie (lie-down) | sit-floor  (stay until
       stand or getup).
     Two people (both step to their places and face each other; alignPair below): <a> handshake | hug | high-five |
       bow [back] | push | pull | dance | wave (wave-at) [back] -> <b> (a bare id works: "lan hug minh"). push moves the
       partner back, pull brings them closer. give -> <b> (= place) and take -> <b> hand the carried item over either way.
       <a> carry <prop> -> x [with=<b>]  lift the prop together, walk it there (the one in front walks backward), set it down.
       nod | listen | cry | laugh   on their own.
     Animation principles (automatic; principles: off or no-principles to drop them): anticipation (a crouch before a
       jump, a counter-lean as a walk starts, a wind-up before push), follow-through (head and arms swing on and settle
       after a stop), squash and stretch (landings, falls, a prop hit by a toss), arcs (hands travel on arcs), slow in and
       slow out (a pose eases in from the pose before each beat starts or ends), secondary action (breathing, and after
       2 s idle: weight shifts, looking around, scratching the head, tapping a foot). exaggerate scales them.
     Effects: fx <kind> [at x[,y] | on <actor|prop>] [amount=0.2..4]   procedural and seeded (own simplex noise):
       weather fills the view: rain snow wind fog (and confetti with no anchor); at an anchor: smoke steam sparkle
       confetti dust fire bubbles; manga marks over a head (on <actor>): hearts zzz sweat anger-vein question exclamation.
       Jump landings and falls raise dust on their own.
     Light and time: time day|dusk|night (a range crossfades): dusk warms the world and lengthens shadows, night cools it
       and adds a light vignette. light <prop> on|off  (= state <prop> lit on keep): lamps, lanterns, screens and fire glow
       at dusk and night, lamps with a pool of light on the floor.
     Backgrounds: set <id> [time=day|dusk|night]  (or "3.0 : set park" to change with a crossfade) draws the sets pack's
       far / mid / near layers (VZ.assets.setLayers("set:<id>", state)) with parallax against the camera; its ground line
       (y = ground in the 640 x 360 box) sits on the floor. Without the sets pack, or when a set fails, the plain floor is
       drawn and the warning panel says why.
     Camera: camera zoom=.. x=.. y=.. (and camera dolly ...) | camera follow <actor> [zoom=] [y=] | camera closeup <actor>
       [zoom=2.4] | camera shake [amount=5] | camera letterbox [on|off|0..1]; all eased, each holds after its range.
     Sound and subtitles: sfx "<name or url>" at t [volume=0..1] (or "t : sfx ..."), data for a host page or video editor: def.cues and
       el.cues list { kind: 'say', start, end, who, actor, text } and { kind: 'sfx', at, start, end, src, volume }.
     JS: VZ.motionVocabulary() -> { verbs, directives, headers, expressions, gaits, gaitVerbs, interactions, fx, emotes,
       times, camera, visemes, aliases }. VZ.motionRig adds ACT_POSES, GAITS, walkSegG, gaitLegs, footG,
       alignPair(kind, xa, xb, sizeA, sizeB) -> { xa, xb, dir, gap, mid }, INTERACT, EXPRESSIONS, faceParams, blendFace,
       drawFace, blinkAt, noise(x, y) (seeded simplex, -1..1), makeNoise(seed), drawFxLocal, drawFxScreen, drawEmote,
       drawViseme. stateAt(sec) adds time, set, fx, cues, subtitle and per actor footF, footB, pose (lie, lieF, kneel,
       sitfloor), walking, squash, face { expr, viseme, blink, look, eye, smile }; def.envAt(sec) -> { time, sets, vignette }.
   Mistakes are never silent: bad lines, unknown verbs, ids, kinds, keys or tones are listed in a
   <details class="vz-dsl-warn"> under the stage ("line N: text: reason (did you mean ...?)") and in console.warn;
   everything that did parse still renders.
   Controls: Pause/Play (Space), Replay (Enter or click), timeline scrubber (Left/Right seek 0.5s, Home/End),
   PNG snapshot, WebM export of one full loop (shown only where MediaRecorder + canvas.captureStream exist).
   prefers-reduced-motion (live): no autoplay, no idle motion, a representative still frame; Play still works on request.
   Element methods: el.seek(sec[, { live: true }]), el.play(), el.pause(), el.replay(), el.duration, el.currentTime,
     el.renderTo(ctx, w, h, sec) (draw the frame at sec into any 2D context of w x h in its current transform, the
     element's own canvas untouched), el.stateAt(sec), el.cues, el.idleClock. seek(sec, { live: true }) lets the idle
     clock (breathing, blinks) keep running with real time while an external clock drives the scene time.
   Sitting (sit -> sofa, stool, chair, hammock) draws the whole figure in front of the seat; vehicles (a rig with grip,
     pedal or wheels) keep the far arm and leg behind.
   In Markdown: ```motion [preset] [play=view|loop|click|hover|idle|none] [height=230] [t=2.5].
   JS API:
     VZ.registerMotion(name, { dur, width, label, draw(g, S, R), camera?(S) })   whole custom scene
     VZ.registerMotionProp(kind, (g, ctx) => { ... return { top } }, { rig? })   new prop kind (checked first)
       ctx = { R: VZ.motionRig, pal, bg, fg, tone, state, T, t, w, h, kind, x, icon, src, attrs, drawIcon(ref, x, y, size) }
       draw with the floor at y=0 and the prop centred on x=0; return { top } (height) for bubbles and overlays.
       rig = { seat: [x, y], grip, feet, passenger, touch, pedal, occlude, wheels: [[x, y, r]] } in those same drawing
       coordinates (up is negative y) makes the kind rideable / sittable.
     VZ.registerMotionLook(name, (g, part, J, opt) => { ... })                  a body style for actors (opt-in: actor look=name)
       called once per part, back to front: 'armB', 'legB' (far side), 'torso', 'legF', 'head', 'armF'; J = joints in
       local figure coordinates (facing +x: hip, chest, sh, kF, kB, fF, fB, eF, eB, handF, handB, hc, hd), opt = fig
       options (face, hat, ink, look: { name, actor, cast }). The engine keeps poses, layers and held items. 'flat' is the
       built-in film look; actor look=stick (or the header look: stick) draws the classic stick figure.
     VZ.registerMotionAction(name, { pose?, draw?(g, ctx, k), bubble? })        new verb for actors
       pose = a partial pose object (mixed in and out over the beat) or (k, ctx) => pose; draw runs after the figure
       with ctx = { R, pal, T, t, k, arc, text, tone, args, target, actor: { id, x, y, sx, size }, J (joints) }.
     VZ.checkMotionAssets(textOrSpec) -> Promise<warnings>   the async asset checks (missing refs, unknown states,
       riding or sitting on an item without a rig)
     VZ.parseMotionDSL(text) -> { dur, width, actors, props, beats, warnings }; VZ.compileMotionDSL(text) -> scene def
       with def.stateAt(sec) -> { props: { id: { x, y, z, scale, opacity, rot, face, odo, state } }, actors: { id: { x, y,
       sx, carry, seated, mounted, passenger, hip, shoulder, hand, handB, head, aim, ... } }, camera }; points are [x, elevation].
     VZ.motionRig: drawing kit + poses (POSES.REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE),
       P(), mix(), fig() (opt.layer 'far' | 'near' splits a figure around a vehicle), ik(), reach(), bubble(), drawProp(),
       drawIcon(), toneColors(), EASES, SHAPES. */
(() => {
  // ---------- Constants & Theme-Adaptive Palette (stick-scene geometry) ----------
  const H = 230, GY = 190, FS = 0.88;
  const THIGH = 30, SHIN = 30, UARM = 21, FARM = 21;
  const LIMB = 5, ARM = 4.2, TORSO = 8.5, HEAD_R = 7.8;
  const HEAD_RF = 9.6; // an open head that carries a face (face=simple) is a little larger than the solid ink dot
  const STRIDE = 26;
  const TAU = Math.PI * 2;

  const lerp = (a, b, k) => a + (b - a) * k;
  const L2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (u, a, b) => clamp((u - a) / Math.max(1e-4, b - a), 0, 1);

  const E = {
    lin: k => k,
    soft: k => 0.5 - Math.cos(Math.PI * k) / 2,
    io: k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    in: k => k * k,
    out: k => 1 - (1 - k) * (1 - k),
    out3: k => 1 - Math.pow(1 - k, 3),
    back: k => {
      const m = k * k * (2 - k);
      return 1 + 2.4 * Math.pow(m - 1, 3) + 1.4 * Math.pow(m - 1, 2);
    },
    sm: k => k * k * (3 - 2 * k),
  };

  const WOB = Array.from({ length: 512 }, (_, i) => Math.sin(i * 0.37) * 0.35 + Math.sin(i * 1.71 + 1) * 0.22);
  const wob = x => {
    const i = Math.floor(x), f = x - i;
    const a = WOB[((i % 512) + 512) % 512], b = WOB[(((i + 1) % 512) + 512) % 512];
    return lerp(a, b, f);
  };
  const hash = n => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Active frame palette (mutated per-draw from host --vz-* theme tokens)
  const C = {
    dark: false,
    ink: '#141414', far: '#9a9a9a', muted: '#737373', soft: '#a3a3a3', faint: '#d4d4d4',
    line: '#ededed', paper: '#ffffff', floor: '#fafafa',
    butter: '#fde68a', butterHi: '#fcd34d', butterSoft: '#fef3c7', umber: '#78350f', amber: '#b45309',
    wood: '#ecdfc8', woodDk: '#dccab0', steel: '#e4e6e9', chip: '#f5f5f5',
    red: '#fbc4c4', redInk: '#c0392b', green: '#c6ebc9', greenInk: '#2f855a', sky: '#eef2f6',
    accent: '#1d4ed8', accentSoft: '#edf2ff', info: '#0f766e', infoBg: '#eff6ff',
    sans: 'system-ui, sans-serif', mono: 'ui-monospace, monospace',
  };

  // Hand-drawn signature fallbacks (used when a --vz-* token is missing or not a parseable colour)
  const BASE_PAL = {
    light: {
      ink: '#141414', far: '#9a9a9a', muted: '#737373', soft: '#a3a3a3', faint: '#d4d4d4', line: '#ededed',
      paper: '#ffffff', floor: '#fafafa', butter: '#fde68a', butterHi: '#fcd34d', butterSoft: '#fef3c7',
      umber: '#78350f', amber: '#b45309', wood: '#ecdfc8', woodDk: '#dccab0', steel: '#e4e6e9', chip: '#f5f5f5',
      red: '#fbc4c4', redInk: '#c0392b', green: '#c6ebc9', greenInk: '#2f855a', sky: '#eef2f6',
      accent: '#1d4ed8', accentSoft: '#edf2ff', info: '#0f766e', infoBg: '#eff6ff',
    },
    dark: {
      ink: '#eceef2', far: '#6e7687', muted: '#9098a8', soft: '#5a6272', faint: '#343b48', line: '#262b36',
      paper: '#111318', floor: '#171a22', butter: '#785616', butterHi: '#d99b26', butterSoft: '#3a2d12',
      umber: '#fde68a', amber: '#fbbf24', wood: '#3b3329', woodDk: '#2d261e', steel: '#232834', chip: '#1d222c',
      red: '#4c1d24', redInk: '#f87171', green: '#143824', greenInk: '#4ade80', sky: '#1b2434',
      accent: '#60a5fa', accentSoft: '#1c2a44', info: '#2dd4bf', infoBg: '#152b30',
    },
  };

  // Minimal colour parser for #rgb[a], #rrggbb[aa], rgb() and rgba(); anything else returns null (caller falls back)
  function parseColor(str) {
    const v = String(str || '').trim().toLowerCase();
    let m = /^#([0-9a-f]{3,8})$/.exec(v);
    if (m) {
      let h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    m = /^rgba?\(([^)]+)\)$/.exec(v);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean);
      const n = parts.map(parseFloat);
      if (n.length < 3 || n.slice(0, 3).some(Number.isNaN)) return null;
      let a = n.length > 3 ? n[3] : 1;
      if (n.length > 3 && /%$/.test(parts[3])) a /= 100;
      return [n[0], n[1], n[2], Number.isNaN(a) ? 1 : a];
    }
    return null;
  }
  const hex2 = n => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
  // Mix colour a over b (k = weight of a, a's own alpha is flattened over b). Returns fb when either side is unparseable.
  function mixColor(a, b, k, fb) {
    const ca = parseColor(a), cb = parseColor(b);
    if (!ca || !cb) return fb;
    const w = clamp(k, 0, 1) * ca[3];
    return `#${hex2(ca[0] * w + cb[0] * (1 - w))}${hex2(ca[1] * w + cb[1] * (1 - w))}${hex2(ca[2] * w + cb[2] * (1 - w))}`;
  }
  const luma = c => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;

  // Palette derived from the host's --vz-* tokens on this element (so a scoped data-theme or a brand theme wins).
  // Ink, paper, accent and the ok/warn/bad semantics come from tokens; tinted fills are mixed from them.
  // Butter, wood and umber stay as the hand-drawn signature, switched by the element's own light/dark paper.
  function readPalette(el) {
    const tk = (n, fb) => (typeof VZ.token === 'function' ? VZ.token(n, el) : '') || fb;
    const bgTok = tk('--vz-bg', '');
    const bgC = parseColor(bgTok);
    const dark = bgC && bgC[3] > 0.5 ? luma(bgC) < 128 : (typeof VZ.isDark === 'function' ? VZ.isDark() : false);
    const b = dark ? BASE_PAL.dark : BASE_PAL.light;
    const ink = tk('--vz-ink', b.ink), paper = bgTok || b.paper;
    const redInk = tk('--vz-bad', b.redInk), greenInk = tk('--vz-ok', b.greenInk), accent = tk('--vz-accent', b.accent);
    return Object.assign({}, b, {
      dark,
      ink, paper, redInk, greenInk, accent,
      far: mixColor(ink, paper, 0.45, b.far),
      muted: tk('--vz-muted', b.muted),
      soft: mixColor(ink, paper, 0.36, b.soft),
      faint: tk('--vz-line-strong', b.faint),
      line: tk('--vz-line', b.line),
      floor: tk('--vz-surface', b.floor),
      amber: tk('--vz-warn', b.amber),
      butterSoft: mixColor(tk('--vz-warn-bg', ''), b.butterSoft, 0.5, b.butterSoft),
      steel: mixColor(ink, paper, 0.1, b.steel),
      chip: mixColor(ink, paper, 0.045, b.chip),
      red: mixColor(redInk, paper, 0.27, b.red),
      green: mixColor(greenInk, paper, 0.25, b.green),
      sky: mixColor(accent, paper, 0.07, b.sky),
      accentSoft: tk('--vz-accent-soft', b.accentSoft),
      info: tk('--vz-accent2', b.info),
      infoBg: tk('--vz-info-bg', b.infoBg),
      sans: tk('--vz-sans', 'system-ui, sans-serif'),
      mono: tk('--vz-mono', 'ui-monospace, monospace'),
    });
  }

  function toneColors(pal, tone) {
    if (tone === 'ok' || tone === 'green') return [pal.green, pal.greenInk];
    if (tone === 'warn' || tone === 'butter') return [pal.butterSoft, pal.amber];
    if (tone === 'bad' || tone === 'danger' || tone === 'red') return [pal.red, pal.redInk];
    if (tone === 'info') return [pal.infoBg, pal.info];
    if (tone === 'muted') return [pal.chip, pal.muted];
    if (tone === 'idea') return [pal.butter, pal.umber];
    return [pal.accentSoft, pal.accent];
  }
  const TONES = ['accent', 'ok', 'warn', 'bad', 'info', 'muted', 'idea', 'danger', 'green', 'red', 'butter'];

  const FONT = s => `600 ${s}px ${C.sans}`;
  const MONO = s => `600 ${s}px ${C.mono}`;

  // ---------- Authentic stick-scene Pose, IK & Zero-Slip Hermite Gait Rig ----------
  const PK = ['head', 'chest', 'hip', 'fF', 'fB', 'kF', 'kB', 'hF', 'hB'];
  const BASE = {
    head: [0, -116], chest: [0, -90], hip: [0, -59],
    fF: [4, -2.5], fB: [-5, -2.5], kF: [24, -32], kB: [12, -32],
    hF: [5, -50], hB: [-3, -50], ef: 1, eb: 1,
  };
  function P(o, b) {
    return Object.assign({}, b || BASE, o || {});
  }

  function armArc(a, b, ca, cb, k) {
    const straight = L2(a, b, k);
    const va = [a[0] - ca[0], a[1] - ca[1]], vb = [b[0] - cb[0], b[1] - cb[1]];
    const ra = Math.hypot(va[0], va[1]), rb = Math.hypot(vb[0], vb[1]);
    if (ra < 4 || rb < 4) return straight;
    const aa = Math.atan2(va[1], va[0]);
    let d = Math.atan2(vb[1], vb[0]) - aa;
    const raw = Math.abs(d);
    const side = raw > 3.9 ? clamp((raw - 3.9) / 0.3, 0, 1) : clamp((3.9 - raw) / 0.3, 0, 1);
    if (raw > 3.9) d -= Math.sign(d) * TAU;
    const w = clamp((Math.abs(d) - 0.25) / 0.45, 0, 1) * side;
    if (w <= 0) return straight;
    const c = L2(ca, cb, k);
    const ang = aa + d * k, r = lerp(ra, rb, k);
    return L2(straight, [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r], w);
  }

  function mix(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const r = {};
    for (const key of PK) r[key] = L2(a[key], b[key], k);
    r.hF = armArc(a.hF, b.hF, a.chest, b.chest, k);
    r.hB = armArc(a.hB, b.hB, a.chest, b.chest, k);
    r.ef = lerp(a.ef ?? 1, b.ef ?? 1, k);
    r.eb = lerp(a.eb ?? 1, b.eb ?? 1, k);
    r.hang = lerp(a.hang ?? 1, b.hang ?? 1, k);
    return r;
  }

  function seq(t, keys, ease) {
    const ez = ease || E.soft;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b[0]) return mix(a[1], b[1], (b[2] || ez)((t - a[0]) / (b[0] - a[0])));
    }
    return keys[keys.length - 1][1];
  }

  function nseq(t, keys, ease) {
    const ez = ease || E.soft;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b[0]) {
        const k = (b[2] || ez)((t - a[0]) / (b[0] - a[0]));
        return Array.isArray(a[1]) ? L2(a[1], b[1], k) : lerp(a[1], b[1], k);
      }
    }
    return keys[keys.length - 1][1];
  }

  function shift(p, dx, dy, keys) {
    const r = Object.assign({}, p);
    for (const k of keys || PK) r[k] = [p[k][0] + dx, p[k][1] + dy];
    return r;
  }

  function breathe(p, t, amt) {
    const a = Math.sin(t * 2.1) * (amt ?? 0.9);
    const r = Object.assign({}, p);
    r.head = [p.head[0], p.head[1] - a];
    r.chest = [p.chest[0], p.chest[1] - a * 0.8];
    r.hF = [p.hF[0], p.hF[1] - a * 0.5];
    r.hB = [p.hB[0], p.hB[1] - a * 0.5];
    return r;
  }

  // Hermite zero-slip foot trajectory: stance foot slides backward at exact body speed; swing lifts smoothly
  function footCycle(ph, lift, stride) {
    const f = ((ph % 1) + 1) % 1;
    const S = STRIDE * (stride || 1);
    if (f < 0.5) return [lerp(S / 2, -S / 2, f / 0.5), 0];
    const k = (f - 0.5) / 0.5;
    const k2 = k * k, k3 = k2 * k;
    const x = (2 * k3 - 3 * k2 + 1) * (-S / 2) + (-2 * k3 + 3 * k2) * (S / 2) - S * (2 * k3 - 3 * k2 + k);
    const up = Math.sin(Math.PI * k);
    return [x, -up * up * lift * 1.25];
  }

  function legs(p, ph, amp, o) {
    const opt = o || {};
    const lift = opt.lift ?? 8;
    if (amp <= 0) return p;
    const r = Object.assign({}, p);
    const a = footCycle(ph, lift, opt.stride), b = footCycle(ph + 0.5, lift, opt.stride);
    const hx = p.hip[0];
    const fF = [hx + 3 + a[0], -2.5 + a[1]];
    const fB = [hx - 2 + b[0], -2.5 + b[1]];
    r.fF = L2(p.fF, fF, amp);
    r.fB = L2(p.fB, fB, amp);
    r.kF = [hx + 24, -32];
    r.kB = [hx + 22, -32];
    const bob = (1 - Math.abs(Math.cos(ph * TAU))) * 1.8 * amp;
    r.hip = [p.hip[0], p.hip[1] - bob + 1.2 * amp];
    r.chest = [p.chest[0], p.chest[1] - bob + 1 * amp];
    r.head = [p.head[0], p.head[1] - bob + 1 * amp];
    if (opt.arms) {
      const sw = Math.sin(ph * TAU) * 11 * amp;
      r.hF = [p.chest[0] - sw + 3, p.hF[1]];
      r.hB = [p.chest[0] + sw + 1, p.hB[1]];
    }
    return r;
  }

  // Velocity-integrated walk segment: longer strides when moving briskly, zero foot-sliding
  function walkSeg(u, a, b, x0, x1, s, ease) {
    const ez = ease || E.soft;
    const k = ez(seg(u, a, b));
    const x = lerp(x0, x1, k);
    const d = Math.abs(x - x0), D = Math.abs(x1 - x0);
    const Cstep = STRIDE * 2 * (s || FS), h = 0.004;
    const strideAt = t => clamp((D * (ez(seg(t + h, a, b)) - ez(seg(t - h, a, b))) / (2 * h)) / 110, 1, 2.2);
    const t1 = clamp(u, a, b);
    let ph = 0;
    if (D > 0 && t1 > a) {
      const n = 24;
      let kp = 0;
      for (let i = 1; i <= n; i++) {
        const kk = ez(seg(a + (t1 - a) * (i / n), a, b));
        ph += (D * (kk - kp)) / (Cstep * strideAt(a + (t1 - a) * ((i - 0.5) / n)));
        kp = kk;
      }
    }
    const stride = strideAt(t1);
    const amp = Math.min(E.sm(seg(d, 0, 9)), E.sm(seg(D - d, 0, 9)));
    return { x, ph, amp, k, stride, dir: Math.sign(x1 - x0) || 1 };
  }

  // Convenience wrapper matching walk direction + facing (prevents accidental moonwalk)
  function applyWalk(pose, ws, sx = 1, arms = true) {
    if (!ws || ws.amp <= 0.005) return pose;
    const ph = ws.dir * sx < 0 ? -ws.ph : ws.ph;
    return legs(pose, ph, ws.amp, { arms, stride: ws.stride });
  }

  // Hint-based 2-bone IK with soft exponential limit near full extension (zero knee snap, anatomical bend)
  function ik(a, b, l1, l2, hint) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    let d = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx);
    const L = l1 + l2, soft = L * 0.96;
    if (d > soft) d = soft + (L - soft) * (1 - Math.exp(-(d - soft) / (L - soft)));
    d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(L - 0.001, d));
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const ang = Math.acos(c);
    const j1 = [a[0] + l1 * Math.cos(base + ang), a[1] + l1 * Math.sin(base + ang)];
    const j2 = [a[0] + l1 * Math.cos(base - ang), a[1] + l1 * Math.sin(base - ang)];
    const side = dx * (hint[1] - a[1]) - dy * (hint[0] - a[0]);
    const s1 = dx * (j1[1] - a[1]) - dy * (j1[0] - a[0]);
    return side === 0 || Math.sign(s1) === Math.sign(side) ? j1 : j2;
  }

  function reach(a, b, max) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy);
    return d <= max ? b : [a[0] + (dx / d) * max, a[1] + (dy / d) * max];
  }

  function elbowHint(sh, hand, flip) {
    const f = flip ?? 1;
    const dx = hand[0] - sh[0], dy = hand[1] - sh[1];
    return [(sh[0] + hand[0]) / 2 - dy * 0.6 * f, (sh[1] + hand[1]) / 2 + dx * 0.6 * f];
  }

  function clearHead(sh, hand, hc) {
    const vx = hand[0] - sh[0], vy = hand[1] - sh[1];
    const L = Math.hypot(vx, vy);
    const wx = hc[0] - sh[0], wy = hc[1] - sh[1];
    const Lw = Math.hypot(wx, wy);
    const need = HEAD_R + 3;
    if (L < 1 || Lw <= need) return hand;
    const along = (vx * wx + vy * wy) / L;
    const past = clamp((L - along - 2) / 8, 0, 1);
    if (along <= 0 || past <= 0) return hand;
    const th = Math.atan2(wy, wx), half = Math.asin(need / Lw);
    let d = Math.atan2(vy, vx) - th;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    if (d >= half || d <= -half) return hand;
    const a = th + lerp(d, half, past * E.sm(clamp((d + half) / half, 0, 1)));
    return [sh[0] + Math.cos(a) * L, sh[1] + Math.sin(a) * L];
  }

  function relax(sh, t, amount) {
    const dx = t[0] - sh[0], dy = t[1] - sh[1];
    const d = Math.hypot(dx, dy);
    const want = (UARM + FARM) * 0.96;
    if (dy <= 0 || d < 1 || d >= want) return t;
    const w = E.sm(clamp((dy / d - 0.8) / 0.18, 0, 1)) * clamp(amount ?? 1, 0, 1);
    if (w <= 0) return t;
    const nd = lerp(d, want, w);
    return [sh[0] + (dx / d) * nd, sh[1] + (dy / d) * nd];
  }

  function elbow(sh, hand, l1, l2, flip) {
    const f = flip ?? 1;
    const j = ik(sh, hand, l1, l2, elbowHint(sh, hand, 1));
    const m = Math.min(1, Math.abs(f));
    if (m >= 1) return j;
    const dx = hand[0] - sh[0], dy = hand[1] - sh[1];
    const d = Math.hypot(dx, dy) || 1;
    return L2([sh[0] + (dx / d) * l1, sh[1] + (dy / d) * l1], j, E.sm(m));
  }

  // ---------- Pen & Primitive Helpers ----------
  function strokePath(g, pts, w, col) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
  }

  // FILM: true while a film-style DSL scene draws; engine shapes (bubbles, cards, pedestals) then lose their ink outline
  let FILM = false;
  function inkFill(g, fill, lw, col) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (FILM) return;
    g.lineWidth = lw ?? 1.5;
    g.strokeStyle = col || C.ink;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
  }

  function rr(g, x, y, w, h, r = 5) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function ln(g, x0, y0, x1, y1, lw, col) {
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }

  function circle(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, Math.max(0.01, r), 0, TAU);
  }

  function wline(g, pts, lw, col, amp, seed) {
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    let first = true;
    const a = amp ?? 0.5, sd = seed || 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const n = Math.max(1, Math.ceil(L / 5));
      const nx = -(p1[1] - p0[1]) / (L || 1), ny = (p1[0] - p0[0]) / (L || 1);
      for (let j = 0; j <= n; j++) {
        if (j === 0 && !first) continue;
        const k = j / n;
        const w = wob(sd + (i * 7 + j) * 0.9) * a * Math.sin(Math.PI * k);
        const px = lerp(p0[0], p1[0], k) + nx * w, py = lerp(p0[1], p1[1], k) + ny * w;
        if (first) { g.moveTo(px, py); first = false; } else g.lineTo(px, py);
      }
    }
    g.stroke();
  }

  function text(g, s, x, y, size, col, align, base) {
    g.font = FONT(size);
    g.fillStyle = col || C.ink;
    g.textAlign = align || 'center';
    g.textBaseline = base || 'alphabetic';
    g.fillText(s, x, y);
  }

  function tw(g, s, size) {
    g.font = FONT(size || 9.5);
    return g.measureText(s).width;
  }

  // ---------- Real-metric text fitting (NFC-normalised, grapheme-safe for Vietnamese and emoji) ----------
  let SEGMENTER;
  const graphemes = s => {
    if (SEGMENTER === undefined) SEGMENTER = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    return SEGMENTER ? Array.from(SEGMENTER.segment(s), x => x.segment) : Array.from(s);
  };
  const nfc = s => (typeof s === 'string' ? s : String(s ?? '')).normalize('NFC');

  // Uses the font already set on g. Returns s when it fits, otherwise trims graphemes and appends an ellipsis.
  function fitText(g, s, maxW, force) {
    const str = nfc(s);
    if (!force && g.measureText(str).width <= maxW) return str;
    const parts = graphemes(str.replace(/\s+$/, ''));
    while (parts.length && g.measureText(parts.join('') + '\u2026').width > maxW) parts.pop();
    return parts.join('').replace(/\s+$/, '') + '\u2026';
  }

  // Greedy word wrap with the font already set on g; long words break by grapheme; overflow ellipsises the last line.
  function wrapText(g, s, maxW, maxLines = 3) {
    const fits = x => g.measureText(x).width <= maxW;
    const out = [];
    for (const para of nfc(s).split('\n')) {
      let cur = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const cand = cur ? `${cur} ${word}` : word;
        if (fits(cand)) { cur = cand; continue; }
        if (cur) out.push(cur);
        cur = '';
        if (fits(word)) { cur = word; continue; }
        let piece = '';
        for (const ch of graphemes(word)) {
          if (piece && !fits(piece + ch)) { out.push(piece); piece = ch; } else piece += ch;
        }
        cur = piece;
      }
      out.push(cur);
    }
    const lines = out.length ? out : [''];
    if (lines.length <= maxLines) return lines;
    const keep = lines.slice(0, maxLines);
    keep[maxLines - 1] = fitText(g, keep[maxLines - 1], maxW, true);
    return keep;
  }

  function partial(pts, k) {
    if (k >= 1) return pts;
    let total = 0;
    const lens = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      lens.push(l);
      total += l;
    }
    let want = total * Math.max(0, k);
    const out = [pts[0]];
    for (let i = 0; i < lens.length; i++) {
      if (want >= lens[i]) { out.push(pts[i + 1]); want -= lens[i]; continue; }
      out.push(L2(pts[i], pts[i + 1], lens[i] ? want / lens[i] : 0));
      break;
    }
    return out;
  }

  function arcPt(a, b, h, k) {
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(Math.PI * k) * h];
  }

  function sparks(g, x, y, k, r = 14, n = 5, col) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha *= 1 - k;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55;
      const r0 = r * (0.6 + k * 0.6), r1 = r * (0.95 + k * 0.9);
      ln(g, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 1.5, col || C.ink);
    }
    g.restore();
  }

  function arrowHead(g, tip, angle, len, lw, col) {
    const L = len ?? 7, HA = 0.58, NOSE = 0.15, EASE = 0.16;
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    const end = side => [tip[0] - L * Math.cos(angle + HA * side), tip[1] - L * Math.sin(angle + HA * side)];
    const ease = e => [e[0] + (tip[0] - e[0]) * EASE, e[1] + (tip[1] - e[1]) * EASE];
    const nose = e => {
      const side = Math.sign((e[0] - tip[0]) * nx + (e[1] - tip[1]) * ny);
      return [tip[0] + nx * side * L * NOSE, tip[1] + ny * side * L * NOSE];
    };
    const a = end(-1), b = end(1), ca = ease(a), cb = ease(b), na = nose(a), nb = nose(b);
    g.save();
    g.strokeStyle = col || C.ink;
    g.lineWidth = lw ?? 1.8;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.bezierCurveTo(ca[0], ca[1], na[0], na[1], tip[0], tip[1]);
    g.bezierCurveTo(nb[0], nb[1], cb[0], cb[1], b[0], b[1]);
    g.stroke();
    g.restore();
  }

  function arrow(g, pts, o = {}) {
    const k = o.k ?? 1;
    if (k <= 0) return;
    const path = partial(pts, k);
    const lw = o.lw ?? 1.8;
    strokePath(g, path, lw, o.col || C.ink);
    const p1 = path[path.length - 1], p0 = path[path.length - 2] || pts[0];
    arrowHead(g, p1, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), o.head ?? 4 + lw * 1.6, lw, o.col);
  }

  function arcArrow(g, cx, cy, r, a0, a1, o = {}) {
    const lw = o.lw ?? 1.8, n = 18, pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    strokePath(g, pts, lw, o.col || C.ink);
    const dir = Math.sign(a1 - a0) || 1;
    arrowHead(g, pts[n], a1 + dir * Math.PI / 2 - dir * 0.18, o.head ?? 4 + lw * 1.6, lw, o.col);
  }

  function toLocal(pt, x, y, s, sx) {
    const ss = s ?? FS, xx = sx ?? 1;
    return [(pt[0] - x) / (ss * xx), (pt[1] - y) / ss];
  }
  const lp = (pt, x, y, sx) => toLocal(pt, x, y, FS, sx);
  const sxv = v => (v < 0 ? -1 : 1);

  // ---------- Authentic stick-scene Figure, Hat & Robot Head ----------
  function isDarkHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return false;
    const n = parseInt(m[1], 16);
    return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 110;
  }

  function hatShape(g) {
    g.beginPath();
    g.moveTo(-6.5, 0);
    g.quadraticCurveTo(-6.6, -6.5, -4.6, -7.4);
    g.quadraticCurveTo(0, -8.6, 4.6, -7.4);
    g.quadraticCurveTo(6.6, -6.5, 6.5, 0);
    g.closePath();
    inkFill(g, C.paper, 1.4);
    g.beginPath();
    g.moveTo(-11, 2.4);
    g.quadraticCurveTo(-6, -1.2, 0, -0.8);
    g.quadraticCurveTo(7, -1.2, 13, 2.2);
    g.quadraticCurveTo(7, 1.6, 0, 1.8);
    g.quadraticCurveTo(-6, 1.6, -11, 2.4);
    g.closePath();
    inkFill(g, C.paper, 1.4);
    g.strokeStyle = C.ink; g.lineWidth = 2.2; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(-6.3, -2.4); g.lineTo(6.3, -2.4); g.stroke();
    g.lineCap = 'round';
  }

  function botHead(g, hc, hd, o, ink) {
    const col = o.col || ink, dark = o.dark || C.ink;
    const inkHead = isDarkHex(col);
    const tilt = (Math.atan2(hd[1], hd[0]) + Math.PI / 2) * 0.6;
    const glow = o.glow || 0;
    g.save();
    g.translate(hc[0], hc[1]);
    g.rotate(tilt);
    ln(g, 0, -10, 0, -16, 1.6, dark);
    if (glow > 0) {
      g.save();
      g.globalAlpha *= glow * 0.45;
      circle(g, 0, -17.5, 6.5);
      g.fillStyle = C.butterHi;
      g.fill();
      g.restore();
    }
    circle(g, 0, -17.5, 2.7);
    inkFill(g, glow > 0.3 ? C.butterHi : col, 1.2, dark);
    rr(g, -12.6, -4, 3.4, 8, 1.4); inkFill(g, dark, 1, dark);
    rr(g, 9.2, -4, 3.4, 8, 1.4); inkFill(g, dark, 1, dark);
    rr(g, -10, -10.5, 20, 19, 5.5); inkFill(g, col, 1.5, dark);
    rr(g, -6, -5.5, 14.5, 9.5, 3.2); inkFill(g, o.screen || (inkHead ? C.paper : '#262626'), 1.1, dark);
    const eye = o.eye || (inkHead ? C.ink : '#c9f4ff');
    g.strokeStyle = eye; g.fillStyle = eye; g.lineCap = 'round';
    for (const ex of [-1.6, 4.4]) {
      if (o.blink) ln(g, ex - 1.4, -0.7, ex + 1.4, -0.7, 1.2, eye);
      else if (o.happy) { g.beginPath(); g.arc(ex, 0.3, 1.7, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 1.3; g.stroke(); }
      else { rr(g, ex - 1.2, -2.4, 2.4, 3.6, 1.2); g.fill(); }
    }
    g.restore();
  }

  function botChest(g, hip, chest, o, ink) {
    const dark = o.dark || C.ink;
    const m = [lerp(hip[0], chest[0], 0.6), lerp(hip[1], chest[1], 0.6)];
    g.save();
    g.translate(m[0], m[1]);
    g.rotate(Math.atan2(chest[1] - hip[1], chest[0] - hip[0]) + Math.PI / 2);
    rr(g, -3.4, -4.6, 6.8, 9.2, 1.8);
    inkFill(g, C.paper, 1, dark);
    circle(g, 0, -0.6, 1.5);
    g.fillStyle = (o.glow || 0) > 0.3 ? C.butterHi : o.col || ink;
    g.fill();
    g.restore();
  }

  function wave(p, k, t) {
    if (!k) return p;
    const r = Object.assign({}, p);
    const hx = p.chest[0] + 13 + Math.sin(t * 12) * 6;
    r.hF = armArc(p.hF, [hx, p.chest[1] - 40], p.chest, p.chest, k);
    r.ef = lerp(p.ef ?? 1, 1, k);
    r.head = L2(p.head, [p.chest[0] + 4, p.chest[1] - 26], k * 0.7);
    return r;
  }

  function fig(g, pose, x, y, o) {
    const opt = o || {};
    const s = opt.s ?? FS, sx = opt.sx ?? 1;
    const p = wave(pose, opt.wave || 0, opt.wt || 0);
    // opt.sq: squash (> 0) or stretch (< 0) about the feet, used for landings (animation principles)
    const sq = opt.sq ? clamp(opt.sq, -0.4, 0.45) : 0;
    const kx = sq ? 1 + sq * 0.55 : 1, ky = sq ? 1 - sq : 1;
    const W = sq ? q => [x + q[0] * s * sx * kx, y + q[1] * s * ky] : q => [x + q[0] * s * sx, y + q[1] * s];

    const look = opt.look && LOOKS.get(opt.look.name);
    if (opt.shadow !== false && !look) {
      const fy = opt.floor ?? y;
      const mx = (p.fF[0] + p.fB[0]) / 2, low = Math.min(-p.fF[1], -p.fB[1]);
      const k = clamp(1 - (low - 2.5) / 40, 0.2, 1);
      g.fillStyle = C.dark ? `rgba(0,0,0,${(0.32 * k * (opt.alpha ?? 1)).toFixed(3)})` : `rgba(0,0,0,${(0.11 * k * (opt.alpha ?? 1)).toFixed(3)})`;
      g.beginPath();
      if (opt.shadowLen) {
        // low sun (dusk): a longer shadow cast to one side
        const rx = (12 + Math.abs(p.fF[0] - p.fB[0]) * 0.45) * s * k * opt.shadowLen;
        g.ellipse(x + mx * s * sx + (opt.shadowDir || 1) * (rx - 12 * s * k), fy + 1.2, rx, 2.4 * s, 0, 0, TAU);
      } else g.ellipse(x + mx * s * sx, fy + 1.2, (12 + Math.abs(p.fF[0] - p.fB[0]) * 0.45) * s * k, 2.4 * s, 0, 0, TAU);
      g.fill();
    }

    g.save();
    g.translate(x, y);
    if (sq) g.scale(s * sx * kx, s * ky); else g.scale(s * sx, s);
    if (opt.alpha != null && opt.alpha < 1) g.globalAlpha *= opt.alpha;
    const ink = opt.ink || C.ink, far = opt.far || C.far;
    const vx = p.chest[0] - p.hip[0], vy = p.chest[1] - p.hip[1];
    const sl = Math.hypot(vx, vy) || 1;
    const u = [vx / sl, vy / sl];
    const sh = [p.chest[0] - u[0], p.chest[1] - u[1]];
    const kF = ik(p.hip, p.fF, THIGH, SHIN, p.kF);
    const kB = ik(p.hip, p.fB, THIGH, SHIN, p.kB);
    const hd = [p.head[0] - p.chest[0], p.head[1] - p.chest[1]];
    const hl = Math.hypot(hd[0], hd[1]) || 1;
    const hc = [p.chest[0] + (hd[0] / hl) * 20.5, p.chest[1] + (hd[1] / hl) * 20.5];
    // a film hand aimed at the back of the head (a phone at the ear) is not pushed around the face
    const atEar = FILM && p.hF[0] < hc[0] && Math.hypot(p.hF[0] - hc[0], p.hF[1] - hc[1]) < HEAD_R + 12;
    const handF = atEar ? reach(sh, p.hF, UARM + FARM) : clearHead(sh, reach(sh, p.hF, UARM + FARM), hc);
    const handB = reach(sh, relax(sh, p.hB, p.hang), UARM + FARM);
    const eF = elbow(sh, handF, UARM, FARM, p.ef);
    const eB = elbow(sh, handB, UARM, FARM, p.eb);
    const J = { sh, handF, handB, eF, eB, kF, kB, hc, hip: p.hip, chest: p.chest, fF: p.fF, fB: p.fB, hd: [hd[0] / hl, hd[1] / hl], s, sx, x, y, W, aF: p.aF || 0, aB: p.aB || 0, tw: p.tw || 0 };
    const worldJoints = () => {
      J.w = { handF: W(handF), handB: W(handB), head: W(hc), sh: W(sh), hip: W(p.hip), chest: W(p.chest), fF: W(p.fF), fB: W(p.fB), eF: W(eF), eB: W(eB) };
      J.ink = ink;
      J.mouth = W([hc[0] - (hd[1] / hl) * 6 - (hd[0] / hl) * 3, hc[1] + (hd[0] / hl) * 6 - (hd[1] / hl) * 3]);
      return J;
    };

    // opt.layer: 'far' draws only the far arm and leg (behind a vehicle), 'near' everything else; default both
    const layer = opt.layer || '';
    if (look) {
      // a registered look (VZ.registerMotionLook) draws the body parts in the same back-to-front order
      const part = name => { try { look(g, name, J, opt); } catch (err) { console.warn('[vz-motion] look draw threw', err); } };
      if (opt.shadow !== false && look === filmLook) {
        worldJoints();
        g.save(); g.scale(1 / (s * sx * kx), 1 / (s * ky)); g.translate(-x, -y);
        filmShadow(g, J, x, opt.floor ?? y, opt);
        g.restore();
      }
      if (opt.behind) opt.behind(g, J);
      if (layer !== 'near') part('armB');
      if (opt.mid) opt.mid(g, J);
      if (layer !== 'near') part('legB');
      if (layer === 'far') { g.restore(); return J; }
      part('torso'); part('legF'); part('head');
      if (opt.held) opt.held(g, J);
      part('armF');
      if (opt.front) opt.front(g, J);
      g.restore();
      return worldJoints();
    }
    if (opt.behind) opt.behind(g, J);
    if (layer !== 'near') strokePath(g, [sh, eB, handB], ARM, far);
    if (opt.mid) opt.mid(g, J);
    if (layer !== 'near') strokePath(g, [p.hip, kB, p.fB], LIMB, far);
    if (layer === 'far') { g.restore(); return J; }
    strokePath(g, [[p.hip[0] + u[0], p.hip[1] + u[1]], [p.chest[0] + u[0] * 0.5, p.chest[1] + u[1] * 0.5]], TORSO, ink);
    if (opt.bot) botChest(g, p.hip, p.chest, opt.bot, ink);
    strokePath(g, [p.hip, kF, p.fF], LIMB, ink);
    if (opt.bot) {
      botHead(g, hc, hd, opt.bot, ink);
    } else if (opt.face) {
      drawFace(g, hc, [hd[0] / hl, hd[1] / hl], opt.face, ink);
    } else {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(hc[0], hc[1], HEAD_R, 0, TAU);
      g.fill();
    }
    if (opt.hat && !opt.hatInHand) {
      const ang = Math.atan2(hd[1], hd[0]) + Math.PI / 2;
      const L = (opt.face && !opt.bot ? HEAD_RF : HEAD_R) - 2.6 + (opt.hatLift || 0);
      g.save();
      g.translate(hc[0] + (hd[0] / hl) * L, hc[1] + (hd[1] / hl) * L);
      g.rotate(ang * 0.85 + (opt.hatRot || 0));
      hatShape(g);
      g.restore();
    }
    if (opt.held) opt.held(g, J);
    strokePath(g, [sh, eF, handF], ARM, ink);
    if (opt.front) opt.front(g, J);
    g.restore();
    worldJoints();

    // Optional clean label on row 2 below floor (never overlaps stationary prop labels on row 1)
    if (opt.label) {
      g.save();
      g.font = `700 10px ${C.sans}`;
      const lt = fitText(g, opt.label, opt.labelMax || 120);
      const lw = g.measureText(lt).width;
      rr(g, x - lw / 2 - 5, 20, lw + 10, 14, 4);
      g.fillStyle = C.floor;
      g.fill();
      g.fillStyle = opt.labelColor || (opt.bot ? opt.bot.col : C.accent);
      g.textAlign = 'center';
      g.fillText(lt, x, 30.5);
      g.restore();
    }
    return J;
  }

  // The joints fig() would draw for a pose (no canvas): shoulder, head centre, clamped hands, and a local->world map
  function figJoints(p, x, y, s, sx) {
    const vx = p.chest[0] - p.hip[0], vy = p.chest[1] - p.hip[1];
    const sl = Math.hypot(vx, vy) || 1;
    const sh = [p.chest[0] - vx / sl, p.chest[1] - vy / sl];
    const hd = [p.head[0] - p.chest[0], p.head[1] - p.chest[1]];
    const hl = Math.hypot(hd[0], hd[1]) || 1;
    const hc = [p.chest[0] + (hd[0] / hl) * 20.5, p.chest[1] + (hd[1] / hl) * 20.5];
    const handF = clearHead(sh, reach(sh, p.hF, UARM + FARM), hc);
    const handB = reach(sh, relax(sh, p.hB, p.hang), UARM + FARM);
    return { sh, hc, handF, handB, W: q => [x + q[0] * s * sx, y + q[1] * s] };
  }

  function frontArm(g, J) {
    strokePath(g, [J.w.sh, J.w.eF, J.w.handF], ARM * J.s, J.ink || C.ink);
  }

  function inWorld(g, J, fn) {
    g.save();
    g.scale(1 / (J.s * J.sx), 1 / J.s);
    g.translate(-J.x, -J.y);
    fn();
    g.restore();
  }
  function held(g, J, fn) { inWorld(g, J, () => fn(J.W(J.handF), J.W(J.handB))); }

  // ---------- Film look: the flat house style for DSL scenes (no outlines, one-tone shading, Fluent Emoji colours) ----------
  // Every DSL scene draws its actors with this look unless it says "look: stick" or "principles: off" (the classic engine).
  // Flat fills only, no outlines; the far arm and leg take one darker shade. The people are Fluent Emoji Flat drawings
  // bent by the skeleton (below), so they belong to the same family as the Fluent-based objects.
  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mixHex = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * k)); };
  const SHADE_TO = '#1b1530';
  const shadeHex = (h, k = 0.22) => mixHex(h, SHADE_TO, k);
  const lumHex = h => { const [r, g, b] = hexRgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const isHex6 = v => /^#[0-9a-f]{6}$/i.test(String(v || ''));
  // Fluent Emoji's five skin tones (base, shade), read from the Flat "Waving hand" SVGs (MIT, Microsoft)
  const FILM_SKINS = [['#FFD7C2', '#F1B99B'], ['#EEBFAA', '#D6A089'], ['#C68D7B', '#A9715F'], ['#966661', '#764C49'], ['#573739', '#341A1C']];
  const skinOf = hex => {
    if (!isHex6(hex)) return null;
    let best = FILM_SKINS[1], d = 1e9;
    for (const s of FILM_SKINS) { const e = Math.abs(lumHex(s[0]) - lumHex(hex) - 8); if (e < d) { d = e; best = s; } }
    return best;
  };
  const FILM_INK = '#402A32'; // Fluent face ink
  // Named outfit colours (Fluent Flat hues): top= / bottom= accept these words or #hex
  const FILM_COLORS = {
    blue: '#5092FF', sky: '#00A6ED', green: '#00D26A', teal: '#00C2B2', yellow: '#FFB02E', orange: '#FF822D', red: '#F92F60',
    pink: '#FF6DC6', purple: '#8D65C5', navy: '#433B6B', grey: '#9B9B9B', gray: '#9B9B9B', charcoal: '#636363', white: '#F3EEF8',
    brown: '#8C5543', tan: '#D3883E', black: '#3B3340', olive: '#7D8F3C', denim: '#3F5FFF',
  };
  const TONE_TOP = { info: '#00A6ED', ok: '#00D26A', warn: '#FFB02E', bad: '#F92F60', idea: '#8D65C5', muted: '#9B9B9B' };
  const TOPS = ['#5092FF', '#FFB02E', '#00D26A', '#F92F60', '#00A6ED', '#8D65C5', '#FF822D', '#00C2B2'];
  const BOTTOMS = ['#9B9B9B', '#433B6B', '#9B9B9B', '#5092FF', '#8C5543', '#636363'];
  const HAIRS = ['short', 'bob', 'long', 'bun', 'short', 'long'];
  const HAIR_COLS = ['#2B2130', '#3A2630', '#4A2E2A', '#2B2130', '#5B3A29'];
  const FILM_BUILDS = { slim: { sh: 9, hip: 8.4, limb: 1 }, average: { sh: 10.6, hip: 9.4, limb: 1.1 }, broad: { sh: 12.2, hip: 11, limb: 1.22 } };
  const FILM_HAIR = ['short', 'bob', 'long', 'bun', 'bald', 'grey'];
  const strHash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pickColor = (v, fb) => (isHex6(v) ? v : FILM_COLORS[String(v || '').toLowerCase()] || fb);
  // The cast: what one actor wears, from its attributes (build, hair, top, bottom, skin, tone, color, size) or a stable
  // pick from its id, so a scene without any styling still shows different people
  const castCache = new Map();
  function castOf(a) {
    const key = [a.id, a.tone, a.color, a.skin, a.size, a.build, a.hair, a.top, a.bottom, a.bot, a.hat].join('|');
    if (castCache.has(key)) return castCache.get(key);
    const h = strHash(a.id || 'actor');
    const pick = (list, k) => list[(h >>> k) % list.length];
    const top = pickColor(a.top, null) || (isHex6(a.color) ? a.color : TONE_TOP[a.tone] || pick(TOPS, 0));
    let hair = FILM_HAIR.includes(a.hair) ? a.hair : pick(HAIRS, 5);
    const hairCol = hair === 'grey' ? '#9B9B9B' : pick(HAIR_COLS, 9);
    if (hair === 'grey') hair = 'short';
    const build = FILM_BUILDS[a.build] ? a.build : (a.size || 1) >= 1.15 ? 'broad' : pick(['slim', 'average', 'average'], 13);
    const skin = skinOf(a.skin) || FILM_SKINS[[0, 1, 1, 2][(h >>> 17) % 4]];
    let bottom = pickColor(a.bottom, null) || pick(BOTTOMS, 3);
    if (Math.abs(lumHex(bottom) - lumHex(top)) < 18) bottom = shadeHex(top, 0.55);
    const head = hair === 'long' || hair === 'bob' ? 'woman' : hair === 'bun' ? 'person' : hair === 'short' || hair === 'bald' ? 'man' : 'man';
    const c = { top, bottom, shoes: '#533566', hair, hairCol, head, build, skin, sleeves: (h >>> 21) % 3 ? 'short' : 'long', bot: !!a.bot };
    if (a.bot) Object.assign(c, { top: '#C9D2DE', bottom: '#9B9B9B', shoes: '#636363', sleeves: 'long', skin: ['#C9D2DE', '#A7B3C2'] });
    castCache.set(key, c);
    return c;
  }

  // Scene light for rim light and contact shadows, set per frame by the DSL draw: dir = where the light travels
  const FILM_LIGHT = { dir: [0.55, 0.83], dark: false };

  // Conical hat (non la) in the head frame
  function nonLa(g, R) {
    g.save(); g.translate(0, -R * 0.55);
    g.beginPath(); g.moveTo(-R * 1.75, 2); g.lineTo(0, -R * 1.05); g.lineTo(R * 1.75, 2); g.quadraticCurveTo(0, 5.5, -R * 1.75, 2); g.fillStyle = '#F3AD61'; g.fill();
    g.beginPath(); g.moveTo(-R * 1.75, 2); g.quadraticCurveTo(0, 5.5, R * 1.75, 2); g.quadraticCurveTo(0, 2.2, -R * 1.75, 2); g.fillStyle = '#D3883E'; g.fill();
    g.beginPath(); g.moveTo(-R * 0.55, -R * 0.72); g.lineTo(0, -R * 1.05); g.lineTo(R * 0.55, -R * 0.72); g.closePath(); g.fillStyle = '#F9C23C'; g.fill();
    g.restore();
  }

  // ---- The people: Microsoft Fluent Emoji Flat "walking, facing right" drawings (MIT), skinned to the skeleton ----
  // FLUENT_PEOPLE holds path data copied verbatim from vendor/fluent-emoji/1ffb34c752ec/people/*.svg (Copyright (c)
  // Microsoft Corporation, MIT; see THIRD_PARTY_LICENSES.md): three heads (face, hair) and one body (legs, arms,
  // sleeves, shirt, neck, shoe). The body is bent by linear blend skinning, as Spine or Live2D meshes are: every point
  // of a drawn path is bound to the bones near it (weights fall off with distance), and each frame the points follow
  // those bones, so a character moves as one smooth drawing instead of joined pieces.
  const FLUENT_PEOPLE = {"man":{"face":"M17.2298 3.16003L18.3398 3.14003C19.2898 3.12003 20.0698 3.88003 20.0898 4.82003V5.30003C20.0898 5.45003 20.1298 5.60003 20.2098 5.73003C20.4498 6.11003 20.5598 6.15003 20.5698 6.34003C20.5898 6.64003 20.3098 6.72003 20.1798 6.74003C20.1398 6.75003 20.1098 6.78003 20.1098 6.82003C20.0998 7.88003 19.9198 8.64003 18.6498 8.66003C17.8798 8.67003 16.6498 8.31003 16.2798 7.40003L15.9298 6.18003L15.5298 4.90003C15.5298 3.96003 16.2898 3.18003 17.2298 3.16003Z","hair":"M15.8299 2.43995C15.1299 2.60995 14.7699 3.24995 14.7699 3.91995C14.7699 3.91995 14.7699 4.45995 14.8599 4.91995C14.9099 5.17995 14.9699 5.44995 15.0299 5.66995C15.0899 5.91995 15.2299 6.25995 15.3799 6.46995C15.5199 6.65995 15.8199 6.83995 16.0999 6.86995C16.3459 6.8954 16.7503 6.72652 16.855 6.41828C16.6915 6.30214 16.5834 6.11659 16.5699 5.89495C16.5457 5.58795 16.7303 5.3136 17.0025 5.20369C17.0461 5.17851 17.096 5.16278 17.1499 5.15995L17.2599 5.14995C17.4799 5.12995 17.6399 4.94995 17.6199 4.72995C17.5999 4.45995 17.7999 4.22995 18.0699 4.22995L19.9099 4.10995C19.9199 4.09995 19.9399 4.09995 19.9499 4.09995C20.3399 4.02995 20.6399 3.67995 20.6299 3.27995C20.6199 2.80995 20.2299 2.44995 19.7699 2.47995C19.6299 2.48995 19.4999 2.41995 19.4199 2.31995C19.2499 2.10995 18.9899 1.97995 18.6999 1.99995C18.5799 2.00995 18.4699 2.03995 18.3699 2.08995C18.0999 2.21995 17.7899 2.23995 17.5099 2.13995C17.3999 2.10995 17.2899 2.08995 17.1699 2.09995C17.0199 2.10995 16.8799 2.14995 16.7599 2.22995C16.5899 2.32995 16.3899 2.38995 16.1899 2.38995C16.0699 2.38995 15.9599 2.40995 15.8299 2.43995Z"},"woman":{"face":"M17.1399 3.18002L18.2499 3.17002C19.1899 3.16002 19.9599 3.92002 19.9699 4.86002V5.33002C19.9699 5.48002 20.0099 5.63002 20.0899 5.76002C20.3199 6.14002 20.4299 6.18002 20.4399 6.37002C20.4599 6.67002 20.1799 6.75002 20.0499 6.76002C20.0099 6.77002 19.9799 6.80002 19.9799 6.84002C19.9599 7.89002 19.7699 8.65002 18.5099 8.66002C17.7399 8.67002 16.5199 8.29002 16.1699 7.39002L15.8399 6.17002L15.4599 4.89002C15.4499 3.95002 16.2099 3.18002 17.1399 3.18002Z","hair":"M18.87 2.04005C19.44 1.83005 20.04 2.38005 20.2 2.96005C20.32 3.37005 20.19 3.80005 19.89 4.07005C19.8 4.16005 19.68 4.23005 19.53 4.30005C19.41 4.35005 19.28 4.39005 19.14 4.40005C18.87 4.44005 18.6 4.39005 18.37 4.29005C18.22 4.22005 18.07 4.20005 17.92 4.23005H17.91C17.73 4.26005 17.56 4.36005 17.44 4.51005C17.3398 4.63887 17.2755 4.78818 17.247 4.95064C16.8709 4.96575 16.5764 5.2699 16.5764 5.65005C16.5764 6.0317 16.8732 6.33674 17.2514 6.34963L17.26 6.83005C17.28 7.70005 16.75 8.49005 15.91 8.76005C15.87 8.77005 15.84 8.78005 15.8 8.80005C15.78 8.80505 15.7575 8.81005 15.735 8.81505C15.7125 8.82005 15.69 8.82505 15.67 8.83005C14.9 9.00005 14.06 8.54005 13.88 7.63005C13.8 7.21005 13.91 6.78005 14.19 6.45005C14.24 6.39005 14.3 6.33005 14.35 6.28005C14.59 6.07005 14.69 5.75005 14.61 5.43005C14.52 5.06005 14.46 4.58005 14.47 3.93005C14.49 2.07005 16.19 1.88005 17.34 2.21005C17.9624 2.38788 18.1601 2.31089 18.5511 2.15865C18.6438 2.12255 18.7473 2.08222 18.87 2.04005Z"},"person":{"face":"M18.4399 8.52998C17.6599 8.52998 16.4299 8.13998 16.0799 7.21998L15.7499 5.98998L15.3799 4.69998C15.3799 3.74998 16.1499 2.97998 17.0999 2.97998H18.2199C19.1699 2.97998 19.9399 3.74998 19.9399 4.69998V5.39006C20.0859 5.67263 20.1965 5.82433 20.2725 5.92874C20.3579 6.046 20.3999 6.10361 20.3999 6.21998C20.3999 6.43998 20.1599 6.61998 19.9399 6.61998L19.9366 6.61997C19.9143 7.72914 19.7437 8.52998 18.4399 8.52998Z","hair":"M16.9117 4.91231C16.9265 4.76282 17.0652 4.06005 18.3699 4.06005C19.5999 4.06005 19.9399 3.64005 19.9399 2.92005C19.9399 2.19005 19.3499 2.01005 19.0299 2.01005C18.6109 2.01005 18.3841 2.07163 18.1947 2.12305C17.9457 2.19066 17.7614 2.2407 17.2899 2.11005C16.1499 1.80005 14.4699 2.00005 14.4699 3.84005C14.4699 6.37005 15.3799 6.38005 15.3799 6.38005C14.6599 6.38005 14.7399 7.31005 15.2799 7.31005C15.3271 7.31005 15.3818 7.31434 15.441 7.31898C15.7958 7.3468 16.3099 7.38711 16.3099 6.59005C16.3099 6.36035 16.3197 6.1624 16.3368 5.99184C16.267 5.88284 16.2268 5.75269 16.2268 5.61215C16.2268 5.22718 16.5288 4.92017 16.9117 4.91231Z"},"body":{"legFar":"M17.5801 12.88L16.6301 12.95C15.1101 13 14.1001 13.81 13.8801 15.27L12.6201 20.57C12.6001 20.67 12.5501 20.76 12.4901 20.84L8.46008 26.29L9.83008 27.16L13.9601 23.09C14.6801 22.4 15.2901 21.83 15.5401 21.28L16.7201 16.99L17.5801 12.88Z","legNear":"M18.4 16.2L19.67 20.1C19.9 20.75 20.03 21.46 20.14 22.45L20.7 27.6399L19.41 28.7999L17.38 21.9899L14.21 18.3899C13.69 17.7899 13.5 16.99 13.64 16.21L15.9725 15.7175L18.4 16.21V16.2Z","shoe":"M19.8101 29.9699L19.3801 28.7099L20.6901 27.5599L23.7401 28.2099C24.0801 28.2999 24.0901 28.7699 23.7601 28.8799L20.1201 30.1199C19.9901 30.1699 19.8501 30.0999 19.8101 29.9699Z","armNear":"M11.7575 16.6535C11.7883 16.561 11.8156 16.4663 11.8416 16.3766C11.8651 16.2952 11.8874 16.2179 11.91 16.15C13.1754 12.4777 15.7803 10.9143 16.0478 10.7537C16.0615 10.7455 16.07 10.74 16.07 10.74C16.53 10.49 16.71 9.93 16.47 9.47C16.23 9.01 15.66 8.83 15.21 9.07C15.07 9.14 11.72 10.93 10.14 15.53C10.1208 15.5853 10.101 15.6396 10.0816 15.6927C10.0379 15.8125 9.99647 15.9259 9.96997 16.0303L9.67008 16.78C9.66792 16.786 9.66569 16.7921 9.66341 16.7983C9.58156 17.0232 9.43117 17.4362 9.47009 17.66C9.52009 17.93 9.97009 18.23 10.3501 18.35C10.3501 18.35 10.8301 18.5 11.2401 18.4C11.5501 18.33 11.5001 17.97 11.5001 17.97C11.5001 17.97 11.6101 17.88 11.8901 17.68C12.2535 17.4157 11.8937 16.8443 11.7575 16.6535Z","armFar":"M16.958 10.9365C16.9058 10.4271 17.2762 9.96988 17.7856 9.91768C18.2931 9.86566 18.747 10.2335 18.8018 10.7401L18.8034 10.752C18.8053 10.7658 18.8089 10.7909 18.815 10.8265C18.8273 10.8976 18.8493 11.0102 18.8865 11.1572C18.961 11.4514 19.096 11.8814 19.3341 12.3918C19.7915 13.3724 20.6335 14.6581 22.1789 15.8537C22.3854 15.8006 23.0715 15.6608 23.1901 16.11C23.2801 16.44 23.3201 16.57 23.3201 16.57C23.3201 16.57 23.6701 16.65 23.6201 16.97C23.5601 17.38 23.2501 17.77 23.2501 17.77C23.0001 18.08 22.5601 18.38 22.3001 18.33C22.0979 18.286 21.8184 18.0489 21.6315 17.8903C21.6059 17.8685 21.5818 17.8481 21.5601 17.83L20.9898 17.278C19.2179 15.8923 18.2151 14.3793 17.6536 13.1757C17.3605 12.5473 17.1885 12.0055 17.089 11.6125C17.0392 11.4159 17.0074 11.2561 16.9875 11.1407C16.9776 11.083 16.9707 11.0363 16.966 11.0017C16.9636 10.9843 16.9618 10.97 16.9605 10.9588L16.9588 10.9443L16.9582 10.9388L16.958 10.9365Z","neck":"M16.1101 6.78003L15.7901 8.75003L17.8101 9.10003L18.1201 7.09003L16.1101 6.78003Z","sleeveFar":"M17.75 13.63C17.14 12.47 16.84 11.42 16.7 10.66C16.58 10.03 17.06 9.44003 17.7 9.41003H17.74C18.22 9.41003 18.48 9.65003 18.57 10.13C18.62 10.41 18.85 10.89 18.98 11.29C19.13 11.76 19.33 12.22 19.57 12.67C19.61 12.75 19.58 12.84 19.5 12.88L17.96 13.69C17.88 13.74 17.79 13.71 17.75 13.63Z","shirt":"M16.68 8.63002C17.86 8.92002 18.57 9.33002 18.88 11.02C19.25 13.04 18.41 16.21 18.41 16.21H13.64L14.24 10.57C14.37 9.37002 15.37 8.31002 16.68 8.63002Z","sleeveNear":"M12.65 11.09C13.55 10.1 14.44 9.46 15.12 9.06C15.68 8.72 16.41 8.97 16.66 9.57L16.68 9.61C16.83 10.08 16.64 10.59 16.21 10.84C15.95 10.99 15.64 11.19 15.31 11.46C14.91 11.77 14.54 12.12 14.2 12.5C14.14 12.57 14.04 12.57 13.97 12.51L12.66 11.32C12.59 11.26 12.59 11.16 12.65 11.09Z"}};
  const FK = 4.55; // skeleton units per Fluent unit (the Fluent figure is 28 units tall, the skeleton about 128)
  // Rest joints measured on "Man walking facing right" (Fluent units, 32 x 32 box)
  const FREST = {
    hip: [16.0, 15.9], chest: [16.7, 9.6], head: [18.05, 5.9],
    legFar: [[16.3, 14.6], [13.4, 20.9], [9.3, 26.6]], legNear: [[16.1, 16.2], [18.7, 21.6], [20.0, 28.0]],
    armNear: [[15.9, 9.9], [13.0, 12.6], [10.4, 17.8]], armFar: [[17.8, 10.3], [18.9, 13.2], [22.7, 17.1]],
  };
  // absolute M L H V C Z (all Fluent uses) -> [[op, x, y, ...]]
  function parsePath(d) {
    const out = [];
    let cx = 0, cy = 0, m;
    const re = /([MLHVCZ])([^MLHVCZ]*)/g;
    while ((m = re.exec(d))) {
      const op = m[1], n = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
      if (op === 'Z') { out.push(['Z']); continue; }
      const step = { M: 2, L: 2, H: 1, V: 1, C: 6 }[op];
      for (let i = 0; i < n.length; i += step) {
        const o = op === 'M' && i ? 'L' : op;
        if (o === 'H') { cx = n[i]; out.push(['L', cx, cy]); continue; }
        if (o === 'V') { cy = n[i]; out.push(['L', cx, cy]); continue; }
        const sg = [o, ...n.slice(i, i + step)];
        cx = sg[sg.length - 2]; cy = sg[sg.length - 1];
        out.push(sg);
      }
    }
    return out;
  }
  const segDist = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L, 0, 1);
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  };
  const SKINNED = new Map();
  function bindPath(key, d, bones) {
    if (SKINNED.has(key)) return SKINNED.get(key);
    const ops = parsePath(d).map(op => {
      if (op[0] === 'Z') return op;
      const pts = [];
      for (let i = 1; i < op.length; i += 2) {
        const p = [op[i], op[i + 1]];
        let w = bones.map(([a, b]) => 1 / Math.pow(segDist(p, a, b) + 0.35, 4));
        const sum = w.reduce((x, y) => x + y, 0);
        w = w.map(x => x / sum);
        pts.push({ p, w });
      }
      return [op[0], pts];
    });
    const rec = { ops, bones };
    SKINNED.set(key, rec);
    return rec;
  }
  // one bone's rest -> pose map: along the bone it stretches to the new length; across it keeps the drawn width
  // (times wk, for builds)
  function boneMap(r, q, wk = 1) {
    const [a0, b0] = r, [a1, b1] = q;
    const l0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1, l1 = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) || 1;
    const d0 = [(b0[0] - a0[0]) / l0, (b0[1] - a0[1]) / l0], d1 = [(b1[0] - a1[0]) / l1, (b1[1] - a1[1]) / l1];
    const k = l1 / l0;
    return p => {
      const x = p[0] - a0[0], y = p[1] - a0[1];
      const u = (x * d0[0] + y * d0[1]) * k, v = (-x * d0[1] + y * d0[0]) * wk;
      return [a1[0] + d1[0] * u - d1[1] * v, a1[1] + d1[1] * u + d1[0] * v];
    };
  }
  function tracePath(g, ops, tp) {
    g.beginPath();
    for (const op of ops) {
      if (op[0] === 'Z') { g.closePath(); continue; }
      const q = tp ? op[1].map(tp) : null;
      if (op[0] === 'M') g.moveTo(...(q ? q[0] : op[1][0].p));
      else if (op[0] === 'L') g.lineTo(...(q ? q[0] : op[1][0].p));
      else if (q) g.bezierCurveTo(q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1]);
      else g.bezierCurveTo(op[1][0].p[0], op[1][0].p[1], op[1][1].p[0], op[1][1].p[1], op[1][2].p[0], op[1][2].p[1]);
    }
  }
  function skinFill(g, rec, pose, col, wk) {
    const maps = rec.bones.map((r, i) => boneMap(r, pose[i], wk));
    tracePath(g, rec.ops, ({ p, w }) => {
      let x = 0, y = 0;
      for (let i = 0; i < maps.length; i++) { if (w[i] < 1e-4) continue; const q = maps[i](p); x += q[0] * w[i]; y += q[1] * w[i]; }
      return [x, y];
    });
    g.fillStyle = col;
    g.fill();
  }
  const fChain = c => [[c[0], c[1]], [c[1], c[2]]];
  // A joint bent only a little reads as a kink: ease it toward the straight line (a standing leg, a hanging arm)
  function soften(a, j, b, deg) {
    const v1 = [j[0] - a[0], j[1] - a[1]], v2 = [b[0] - j[0], b[1] - j[1]];
    const ang = Math.abs(Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]));
    const k = E.sm(clamp(1 - ang / ((deg * Math.PI) / 180), 0, 1));
    if (k <= 0) return j;
    const d = [b[0] - a[0], b[1] - a[1]], L = d[0] * d[0] + d[1] * d[1] || 1;
    const t = ((j[0] - a[0]) * d[0] + (j[1] - a[1]) * d[1]) / L;
    return L2(j, [a[0] + d[0] * t, a[1] + d[1] * t], k);
  }

  // The face in Fluent's manner, in Fluent units around the drawn head: an eye with white, iris, pupil and a glint,
  // a brow, a crimson mouth. It reads the engine's expression parameters and Rhubarb visemes.
  function filmFace(g, f, brow) {
    const q = (f && f.p) || FACE0;
    const open = Math.max(0, (q.eo ?? 1) * (1 - ((f && f.blink) || 0)));
    const lk = (f && f.look) || [0, 0];
    const ex = 19.26, ey = 5.5 + (lk[1] || 0) * 0.05;
    g.lineCap = 'round';
    if (q.eye === 'happy') { g.beginPath(); g.arc(ex, ey + 0.22, 0.42, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 0.2; g.strokeStyle = '#3B2524'; g.stroke(); }
    else if (q.eye === 'closed' || q.eye === 'squeeze' || open < 0.15) { g.beginPath(); g.arc(ex, ey - 0.15, 0.4, Math.PI * 0.15, Math.PI * 0.85); g.lineWidth = 0.18; g.strokeStyle = '#3B2524'; g.stroke(); }
    else if (q.eye === 'heart') { g.save(); g.translate(ex, ey); g.scale(0.5, 0.5); g.beginPath(); g.arc(-0.45, -0.25, 0.5, 0, TAU); g.arc(0.45, -0.25, 0.5, 0, TAU); g.moveTo(-0.95, 0); g.lineTo(0, 1.05); g.lineTo(0.95, 0); g.fillStyle = '#F8312F'; g.fill(); g.restore(); }
    else {
      const big = q.eye === 'ring' ? 1.25 : 1, sy = Math.min(1.25, open) * big;
      g.save(); g.translate(ex, ey); g.scale(big, sy);
      g.beginPath(); g.ellipse(0, 0, 0.53, 0.33, 0, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill();
      const ix = 0.2 + (lk[0] || 0) * 0.08;
      g.beginPath(); g.ellipse(ix, 0.04, 0.32 / big, 0.3, 0, 0, TAU); g.fillStyle = '#7D4533'; g.fill();
      g.beginPath(); g.arc(ix + 0.05, 0.1, 0.18 / big, 0, TAU); g.fillStyle = '#000000'; g.fill();
      g.beginPath(); g.arc(ix + 0.13, -0.04, 0.07, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill();
      g.restore();
    }
    if (!(f && f.noBrows)) {
      const by = 4.82 - (q.by || 0) * 0.18;
      g.beginPath(); g.moveTo(18.68, by + (q.bt || 0) * 0.06 + (q.ba || 0) * 0.08); g.quadraticCurveTo(19.15, by - 0.2, 19.7, by - (q.bt || 0) * 0.16);
      g.lineWidth = 0.26; g.strokeStyle = brow; g.stroke();
    }
    const vis = f && f.vis, cv = q.mc ?? 0.3, mo = q.mo || 0, mx = 19.38, my = 7.05;
    const blob = (rx, ry, teeth, tongue) => {
      g.beginPath(); g.ellipse(mx, my + 0.05, rx, ry, 0, 0, TAU); g.fillStyle = '#990838'; g.fill();
      if (teeth) { g.fillStyle = '#FFFFFF'; g.fillRect(mx - rx * 0.7, my - ry * 0.6, rx * 1.4, ry * 0.45); }
      if (tongue) { g.beginPath(); g.ellipse(mx, my + ry * 0.45, rx * 0.5, ry * 0.35, 0, 0, TAU); g.fillStyle = '#F8687F'; g.fill(); }
    };
    if (vis && vis !== 'X' && vis !== 'A') {
      const V = { B: [0.42, 0.2, 1], C: [0.36, 0.34, 0, 1], D: [0.45, 0.46, 1, 1], E: [0.28, 0.36], F: [0.18, 0.2], G: [0.36, 0.2, 1], H: [0.36, 0.3, 0, 1] }[vis] || [0.3, 0.25];
      blob(...V);
    } else if (mo > 0.12) {
      g.beginPath(); g.moveTo(mx - 0.45, my - cv * 0.15); g.quadraticCurveTo(mx, my + mo * 0.9 + cv * 0.3, mx + 0.42, my - cv * 0.2); g.closePath(); g.fillStyle = '#990838'; g.fill();
    } else {
      g.beginPath(); g.moveTo(mx - 0.43, my - 0.05 - cv * 0.12);
      if ((q.wav || 0) > 0.3) { g.quadraticCurveTo(mx - 0.2, my - 0.25, mx, my); g.quadraticCurveTo(mx + 0.2, my + 0.2, mx + 0.4, my - 0.05); }
      else g.quadraticCurveTo(mx - 0.05, my + cv * 0.42, mx + 0.4, my - cv * 0.22);
      g.lineWidth = 0.22; g.strokeStyle = '#990838'; g.stroke();
    }
    if ((q.tear || 0) > 0.05) {
      g.save(); g.globalAlpha *= clamp(q.tear, 0, 1);
      const ph = ((((f && f.T) || 0) * 1.3) % 1 + 1) % 1;
      g.beginPath(); g.ellipse(ex - 0.1, ey + 0.7 + ph * 1.6, 0.18, 0.26, 0, 0, TAU); g.fillStyle = '#7FC4F5'; g.fill();
      g.restore();
    }
  }

  // The look itself: called once per part, back to front ('armB', 'legB', 'torso', 'legF', 'head', 'armF'), in the
  // figure's local frame (facing +x, y down). Layering follows Fluent's drawing: far arm and leg, then near leg, neck
  // and shirt, the head, and the near arm with its sleeve on top.
  function filmLook(g, part, J, opt) {
    const a = (opt.look && opt.look.actor) || {};
    const c = (opt.look && opt.look.cast) || castOf(a);
    const B = FLUENT_PEOPLE.body;
    const bw = (FILM_BUILDS[c.build] || FILM_BUILDS.average).sh / FILM_BUILDS.average.sh;
    const sk = opt.face && opt.face.skin && !a.skin ? skinOf(opt.face.skin) || c.skin : c.skin;
    const f = p => [p[0] / FK, p[1] / FK];
    const vx = J.chest[0] - J.hip[0], vy = J.chest[1] - J.hip[1], Lv = Math.hypot(vx, vy) || 1;
    const u = [vx / Lv, vy / Lv];
    if (part !== 'head') {
      g.save(); g.scale(FK, FK);
      const legPose = near => { const ft = near ? J.fF : J.fB; return fChain([f(J.hip), f(soften(J.hip, near ? J.kF : J.kB, ft, 20)), f(ft)]); };
      const shoe = near => {
        const ft = f(near ? J.fF : J.fB);
        g.save(); g.translate(ft[0], ft[1] + 0.55); g.rotate((near ? J.aF : J.aB) || 0); g.translate(-20.25, -29.05);
        tracePath(g, bindPath('shoe', B.shoe, [[[0, 0], [1, 0]]]).ops, null);
        g.fillStyle = near ? c.shoes : shadeHex(c.shoes, 0.25); g.fill(); g.restore();
      };
      const armPose = near => {
        const tw = (J.tw || 0) * (near ? 1 : -1);
        const sh = [J.sh[0] + tw, J.sh[1] + 2.5], hand = near ? J.handF : J.handB;
        return fChain([f(sh), f(soften(sh, near ? J.eF : J.eB, hand, 35)), f(hand)]);
      };
      if (part === 'legB') {
        skinFill(g, bindPath('legFar', B.legFar, fChain(FREST.legFar)), legPose(false), shadeHex(c.bottom, 0.3), Math.sqrt(bw));
        shoe(false);
      } else if (part === 'armB') {
        const P = armPose(false);
        skinFill(g, bindPath('armFar', B.armFar, fChain(FREST.armFar)), P, sk[1], Math.sqrt(bw));
        skinFill(g, bindPath('sleeveFar', B.sleeveFar, [fChain(FREST.armFar)[0]]), [P[0]], c.sleeves === 'long' ? shadeHex(c.top, 0.12) : shadeHex(c.top, 0.12), bw);
        if (c.sleeves === 'long') skinFill(g, bindPath('foreFar', B.armFar, fChain(FREST.armFar)), P, shadeHex(c.top, 0.12), Math.sqrt(bw) * 1.08);
      } else if (part === 'torso') {
        skinFill(g, bindPath('legNear', B.legNear, fChain(FREST.legNear)), legPose(true), c.bottom, Math.sqrt(bw));
        shoe(true);
        const top = [J.chest[0] + u[0] * 2, J.chest[1] + u[1] * 2];
        skinFill(g, bindPath('neck', B.neck, [[FREST.chest, FREST.head]]), [[f(top), f(J.hc)]], sk[1]);
        skinFill(g, bindPath('shirt', B.shirt, [[FREST.hip, FREST.chest]]), [[f(J.hip), f(J.chest)]], c.top, bw);
        if (c.bot) { const ch = f(L2(J.hip, J.chest, 0.6)); g.beginPath(); g.arc(ch[0] + 0.6, ch[1], 0.6, 0, TAU); g.fillStyle = opt.bot && opt.bot.glow > 0.5 ? '#00D26A' : '#636363'; g.fill(); }
      } else if (part === 'armF') {
        const P = armPose(true);
        const near = mixHex(c.top, '#ffffff', 0.24);
        if (c.sleeves === 'long') skinFill(g, bindPath('armNear', B.armNear, fChain(FREST.armNear)), P, near, Math.sqrt(bw) * 1.08);
        else skinFill(g, bindPath('armNear', B.armNear, fChain(FREST.armNear)), P, sk[0], Math.sqrt(bw));
        if (c.sleeves === 'long') { const hd = f(J.handF); g.beginPath(); g.arc(hd[0], hd[1], 0.85, 0, TAU); g.fillStyle = sk[0]; g.fill(); }
        skinFill(g, bindPath('sleeveNear', B.sleeveNear, [fChain(FREST.armNear)[0]]), [P[0]], near, bw);
      }
      g.restore();
      return;
    }
    // the head: Fluent's drawn face and hair (or a robot head), rotated with the head direction
    g.save();
    g.translate(J.hc[0], J.hc[1]);
    g.rotate(Math.atan2(J.hd[1], J.hd[0]) + Math.PI / 2);
    if (c.bot) {
      const R = 11.8;
      rr(g, -R, -R * 0.95, R * 2, R * 1.9, 5); g.fillStyle = '#C9D2DE'; g.fill();
      rr(g, -R * 0.55, -R * 0.55, R * 1.45, R * 1.05, 3); g.fillStyle = '#433B6B'; g.fill();
      const on = opt.bot && opt.bot.blink ? 0.4 : 1;
      g.fillStyle = '#00D26A';
      g.beginPath(); g.ellipse(1.5, -1.5, 1.4, 1.8 * on, 0, 0, TAU); g.ellipse(6.6, -1.5, 1.4, 1.8 * on, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(0, -R * 0.95); g.lineTo(-1, -R - 4); g.lineWidth = 1.6; g.strokeStyle = '#9B9B9B'; g.stroke();
      g.beginPath(); g.arc(-1, -R - 5, 2, 0, TAU); g.fillStyle = '#F92F60'; g.fill();
      g.restore();
      return;
    }
    const H = FLUENT_PEOPLE[c.head] || FLUENT_PEOPLE.man;
    g.save();
    g.scale(FK, FK);
    g.translate(-FREST.head[0], -FREST.head[1]);
    if (c.hair === 'bun') { g.beginPath(); g.arc(15.6, 2.9, 1.15, 0, TAU); g.fillStyle = c.hairCol; g.fill(); }
    tracePath(g, bindPath('face-' + c.head, H.face, [[[0, 0], [1, 0]]]).ops, null);
    g.fillStyle = sk[0]; g.fill();
    if (c.hair !== 'bald') { tracePath(g, bindPath('hair-' + c.head, H.hair, [[[0, 0], [1, 0]]]).ops, null); g.fillStyle = c.hairCol; g.fill(); }
    if (opt.face) filmFace(g, opt.face, c.hair === 'bald' ? '#593B39' : mixHex(c.hairCol, '#000000', 0.25));
    g.restore();
    if (a.hat && !opt.hatInHand) nonLa(g, 11.8 + (opt.hatLift || 0));
    g.restore();
  }

  // Soft contact shadows for the film look: one under the body, a darker one under each foot that fades as it lifts
  function filmShadow(g, J, x, fy, opt) {
    const s = J.s, alpha = opt.alpha ?? 1;
    const dark = FILM_LIGHT.dark;
    const k0 = dark ? 0.26 : 0.1;
    const lean = -FILM_LIGHT.dir[0] * 4 * s * (opt.shadowLen || 1);
    const mx = (J.w.fF[0] + J.w.fB[0]) / 2;
    const lowH = Math.min(fy - J.w.fF[1], fy - J.w.fB[1]);
    const kb = clamp(1 - lowH / (60 * s), 0.15, 1);
    g.save();
    g.fillStyle = `rgba(20,16,40,${(k0 * kb * alpha).toFixed(3)})`;
    g.beginPath(); g.ellipse(mx + lean, fy + 1, (13 + Math.abs(J.w.fF[0] - J.w.fB[0]) * 0.35) * s * (opt.shadowLen || 1), 3 * s, 0, 0, TAU); g.fill();
    for (const f of [J.w.fF, J.w.fB]) {
      const hgt = Math.max(0, fy - f[1]);
      const k = clamp(1 - hgt / (16 * s), 0, 1);
      if (k <= 0.02) continue;
      g.fillStyle = `rgba(20,16,40,${((dark ? 0.3 : 0.16) * k * alpha).toFixed(3)})`;
      g.beginPath(); g.ellipse(f[0] + 2.5 * s * J.sx, fy + 0.6, 6.5 * s * (0.7 + 0.3 * k), 1.7 * s, 0, 0, TAU); g.fill();
    }
    g.restore();
  }

  // ---------- stick-scene Kit Helpers (bubble, pill, tickBadge, plane, win, term, pole, props) ----------
  let settle = 1;
  const pulse = (t, per, at, len, edge) => {
    const l = ((t % per) + per) % per;
    const e = edge ?? 0.25;
    return settle * E.soft(seg(l, at, at + len * e)) * (1 - E.soft(seg(l, at + len * (1 - e), at + len)));
  };

  function pill(g, cx, cy, label, fill, ink, size = 9.5) {
    const w = tw(g, label, size) + 14, h = size + 9;
    rr(g, cx - w / 2, cy - h / 2, w, h, h / 2);
    inkFill(g, fill || C.paper, 1.3, ink || C.ink);
    text(g, label, cx, cy + size * 0.34, size, ink || C.ink);
    return w;
  }

  // Speech bubble: wraps at o.maxW (default 170 world px, up to o.lines=3 lines) and grows upward from its tail
  function bubble(g, x, y, s, k, o = {}) {
    if (k <= 0.02 || s == null || s === '') return;
    const size = o.size || 9.5;
    g.font = FONT(size);
    const lines = wrapText(g, s, (o.maxW ?? 170) - 18, o.lines ?? 3);
    const lh = size + 3;
    const w = Math.max(...lines.map(l => g.measureText(l).width)) + 18;
    const h = size + 12 + (lines.length - 1) * lh, r = Math.min((size + 12) / 2, 8);
    const z = E.back(clamp(k, 0, 1));
    const want = o.tail ?? -w / 4;
    const lim = Math.max(0, w / 2 - r - 4);
    const base = clamp(want, -lim, lim);
    const tip = clamp(want, -w / 2 - 2, w / 2 + 2) + (want >= 0 ? 2 : -2) * (Math.abs(want) <= lim ? 1 : 0);
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.beginPath();
    g.moveTo(-w / 2 + r, -h);
    g.lineTo(w / 2 - r, -h);
    g.arcTo(w / 2, -h, w / 2, -h + r, r);
    g.lineTo(w / 2, -r);
    g.arcTo(w / 2, 0, w / 2 - r, 0, r);
    g.lineTo(base + 4, 0);
    g.lineTo(tip, 7);
    g.lineTo(base - 4, 0);
    g.lineTo(-w / 2 + r, 0);
    g.arcTo(-w / 2, 0, -w / 2, -r, r);
    g.lineTo(-w / 2, -h + r);
    g.arcTo(-w / 2, -h, -w / 2 + r, -h, r);
    g.closePath();
    g.save();
    g.translate(1.5, 1.8);
    g.fillStyle = C.dark ? 'rgba(0,0,0,0.35)' : 'rgba(20,20,20,0.12)';
    g.fill();
    g.restore();
    inkFill(g, o.fill || C.paper, 1.4, o.stroke || C.ink);
    const n = lines.length;
    if (o.shown != null) {
      // typewriter: the bubble keeps the size of the whole text and its first o.shown graphemes appear, left-aligned
      // on each line's final left edge, so nothing shifts while it types
      let left = Math.max(0, Math.floor(o.shown));
      lines.forEach((l, i) => {
        if (left <= 0) return;
        const gs = graphemes(l);
        const lw = g.measureText(l).width;
        text(g, gs.slice(0, left).join(''), -lw / 2, -h / 2 + size * 0.36 + (i - (n - 1) / 2) * lh, size, o.ink || C.ink, 'left');
        left -= gs.length + 1;
      });
    } else lines.forEach((l, i) => text(g, l, 0, -h / 2 + size * 0.36 + (i - (n - 1) / 2) * lh, size, o.ink || C.ink));
    g.restore();
  }

  function tickBadge(g, x, y, k, r = 8.5, fill, ink) {
    if (k <= 0.01) return;
    const s = E.back(clamp(k * 1.6, 0, 1));
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    circle(g, 0, 0, r);
    inkFill(g, fill || C.green, 1.4, ink || C.greenInk);
    strokePath(g, partial([[-r * 0.44, 0], [-r * 0.1, r * 0.36], [r * 0.48, -r * 0.36]], clamp(k * 2 - 0.3, 0.01, 1)), 1.9, ink || C.greenInk);
    g.restore();
  }

  function plane(g, a, b, k, h = 42, size = 1) {
    if (k <= 0 || k >= 1) return;
    const p = arcPt(a, b, h, k), q = arcPt(a, b, h, Math.min(1, k + 0.02));
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(ang);
    g.scale(size, size);
    g.beginPath();
    g.moveTo(9, 0); g.lineTo(-7, -6); g.lineTo(-3, 0); g.lineTo(-7, 6); g.closePath();
    inkFill(g, C.paper, 1.3);
    ln(g, 9, 0, -3, 0, 1);
    g.restore();
  }

  function win(g, x, y, w, h, title, fill) {
    rr(g, x, y, w, h, 4);
    inkFill(g, fill || C.paper, 1.6);
    ln(g, x, y + 13, x + w, y + 13, 1.2);
    for (let i = 0; i < 3; i++) {
      circle(g, x + 7 + i * 6, y + 6.5, 1.8);
      inkFill(g, i === 0 ? C.butter : C.paper, 0.9);
    }
    if (title) text(g, title, x + w / 2 + 8, y + 10, 8.5, C.muted);
  }

  function term(g, x, y, w, h, title) {
    rr(g, x, y, w, h, 4);
    inkFill(g, '#23262e', 1.6);
    ln(g, x, y + 13, x + w, y + 13, 1, '#444a58');
    for (let i = 0; i < 3; i++) {
      circle(g, x + 7 + i * 6, y + 6.5, 1.8);
      g.fillStyle = ['#e58f8f', C.butterHi, '#8fd19e'][i];
      g.fill();
    }
    if (title) text(g, title, x + w / 2 + 8, y + 10, 8.5, '#a3a8b4');
  }

  function floatText(g, s, x, y, k, col, size = 10) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalAlpha *= Math.sin(Math.PI * k);
    text(g, s, x, y - k * 18, size, col || C.ink);
    g.restore();
  }

  function pole(g, a, b, lw = 4.2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    ln(g, a[0], a[1], b[0], b[1], lw, C.ink);
    ln(g, a[0] + ux * 0.8, a[1] + uy * 0.8, b[0] - ux * 0.8, b[1] - uy * 0.8, lw - 2.2, C.wood);
  }

  // ---------- Prop system: registry -> composable shapes -> classic kinds -> plain box ----------
  // Composable kinds: [default w, default h]. Every one accepts icon=, color=, tone=, w=, h=, label= and generic states.
  const SHAPES = {
    box: [44, 44], tall: [42, 92], wide: [84, 38], cylinder: [52, 72],
    screen: [72, 48], panel: [76, 54], platform: [96, 44], image: [60, 60],
  };
  // Height of each classic kind (for bubbles, state overlays and pedestals)
  const LEGACY_TOP = { db: 96, shelf: 74, server: 88, queue: 59, gate: 98, door: 98, lever: 64, desk: 67 };
  const NATIVE_STATE = { shelf: ['filled', 'item'], queue: ['count'], server: ['hot'], gate: ['open'], door: ['open'], lever: ['pull'], db: ['active'] };
  const PROP_KINDS = new Map();
  const LOOKS = new Map([['flat', filmLook]]); // body styles: 'flat' (the film look) + VZ.registerMotionLook(name, fn)
  const PROP_RIGS = new Map(); // kind -> rig in the prop's own drawing coordinates (registerMotionProp(kind, fn, { rig }))
  const LIVE = new Set();
  const invalidateLive = () => { for (const el of LIVE) if (el._invalidate) el._invalidate(); };
  const refreshLive = () => { for (const el of LIVE) if (el._refresh) el._refresh(); };

  // ---------- Images & icons (VZ.assets first, then emoji:, svg:, URLs, VZ.icon names) ----------
  const IMG = new Map();
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const isUrl = s => /^(https?:|data:|blob:|\.{0,2}\/)/i.test(s) || /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(s);
  const isEmoji = s => s.startsWith('emoji:') || (!/[A-Za-z0-9]/.test(s) && Array.from(s).length <= 8);
  const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  function trackImage(rec, im) {
    rec.img = im;
    const done = () => { rec.ok = !!(im.naturalWidth || im.width); rec.failed = !rec.ok; rec.pending = false; invalidateLive(); };
    if (im.complete && (im.naturalWidth || im.width)) { rec.ok = true; rec.pending = false; return; }
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', () => { rec.failed = true; rec.ok = false; rec.pending = false; invalidateLive(); }, { once: true });
  }

  function loadUrl(rec, url) {
    if (typeof Image === 'undefined') { rec.pending = false; rec.failed = true; return; }
    const im = new Image();
    im.crossOrigin = 'anonymous'; // a CORS-less remote image errors out instead of tainting the canvas (PNG/WebM export keeps working)
    im.decoding = 'async';
    trackImage(rec, im);
    im.src = url;
  }

  // Returns a cache record { ok, failed, pending, img }; drawing code shows a placeholder until ok.
  function getImage(ref, col, opt) {
    const o = opt || {};
    const key = `${ref}|${col || ''}${o.state || o.size ? `|${o.state || ''}|${o.size || ''}|${themeName()}` : ''}`;
    if (IMG.has(key)) return IMG.get(key);
    const rec = { ok: false, failed: false, pending: true, img: null };
    IMG.set(key, rec);
    const s = String(ref).trim();
    const fallback = () => {
      if (/^svg:/i.test(s)) {
        const body = s.slice(4).trim();
        const svg = /^<svg[\s>]/i.test(body) ? body
          : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${col || '#141414'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
        return loadUrl(rec, svgUrl(svg));
      }
      if (isUrl(s)) return loadUrl(rec, s);
      const name = s.replace(/^(lucide|icon):/i, '');
      const svg = typeof VZ.icon === 'function' ? VZ.icon(name) : '';
      if (svg && /<(path|circle|rect|line|polyline|polygon|ellipse)\b/.test(svg)) {
        const full = svg.replace(/class="[^"]*"/, 'xmlns="http://www.w3.org/2000/svg" width="48" height="48"').replace(/currentColor/g, col || '#141414');
        return loadUrl(rec, svgUrl(full));
      }
      rec.pending = false; rec.failed = true;
    };
    const assets = typeof window !== 'undefined' && window.VZ && window.VZ.assets;
    if (assets && typeof assets.toImage === 'function' && !/^data:/i.test(s)) {
      let out = null;
      try { out = assets.toImage(s, o.state || o.size ? { color: col, state: o.state || '', size: o.size || 64 } : { color: col }); } catch { out = null; }
      if (out && typeof out.then === 'function') {
        out.then(im => { if (im) trackImage(rec, im); else fallback(); invalidateLive(); }, () => { fallback(); invalidateLive(); });
        return rec;
      }
      if (out) { trackImage(rec, out); return rec; }
    }
    fallback();
    return rec;
  }

  function placeholder(g, x, y, size, failed) {
    const s = size;
    g.save();
    g.translate(x, y);
    rr(g, -s / 2, -s / 2, s, s, 4);
    g.setLineDash([3, 3]);
    inkFill(g, C.chip, 1.2, failed ? C.redInk : C.muted);
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(-s * 0.32, s * 0.24); g.lineTo(-s * 0.08, -s * 0.04); g.lineTo(s * 0.06, s * 0.1); g.lineTo(s * 0.16, 0); g.lineTo(s * 0.32, s * 0.24);
    g.strokeStyle = C.muted; g.lineWidth = 1.3; g.stroke();
    circle(g, s * 0.18, -s * 0.2, s * 0.07); g.fillStyle = C.muted; g.fill();
    if (failed) {
      circle(g, s / 2, -s / 2, 7);
      inkFill(g, C.red, 1.3, C.redInk);
      text(g, '!', s / 2, -s / 2 + 3.6, 10.5, C.redInk);
    }
    g.restore();
  }

  // ---------- Asset props: kind=pack:everyday/<id> | everyday:<id> | lucide:<name> | any VZ.assets ref ----------
  // The asset stands on the floor (anchor), sized by the pack item's scale relative to the stick figure (FIG_H world
  // units tall at scale 1); size=, w=, h= override. A state name that the item defines swaps in that state's SVG.
  const FIG_H = (116 + HEAD_R) * FS;            // stick figure height in world units
  const ASSET_BOX = 64 / 56;                     // STYLE.md: a person of scale 1.0 is 56 units tall in a 64 box
  const ASSET_META = new Map();                  // canonical ref -> { pending, ok, scale, anchor, states: [] }
  const themeName = () => { try { return document.documentElement.dataset.theme || ''; } catch { return ''; } };
  const isAssetKind = k => typeof k === 'string' && k.includes(':');
  const assetRef = k => {
    const s = String(k || '').trim();
    const m = /^everyday:(.+)$/i.exec(s);
    return m ? `pack:everyday/${m[1].trim()}` : s;
  };
  function assetMeta(ref) {
    if (ASSET_META.has(ref)) return ASSET_META.get(ref);
    const meta = { pending: true, ok: false, scale: 0, anchor: 'bottom', states: [], category: '' };
    ASSET_META.set(ref, meta);
    const assets = typeof window !== 'undefined' && window.VZ && window.VZ.assets;
    if (!assets || typeof assets.resolve !== 'function') { meta.pending = false; return meta; }
    meta.promise = Promise.resolve().then(() => assets.resolve(ref)).then(a => {
      meta.pending = false;
      meta.ok = !!a;
      if (a) {
        meta.scale = Number(a.scale) > 0 ? Number(a.scale) : 0;
        meta.anchor = a.anchor === 'center' ? 'center' : 'bottom';
        meta.states = a.states ? Object.keys(a.states) : [];
        meta.label = a.label || '';
        meta.category = a.category || '';
        meta.rig = cleanRig(a.rig, false);
      }
      invalidateLive();
      return meta;
    }, () => { meta.pending = false; invalidateLive(); return meta; });
    return meta;
  }
  // A rig says where a person uses an object: seat (hip), passenger (second seat), grip (hands), feet (footrest or
  // pedal-crank centre), touch (where gestures aim), pedal (feet circle the feet point), occlude (the body hides the
  // rider below the window: true = cut at the grip, or a cut height y), wheels ([x, y, r] spun while moving).
  // Pack rigs are in the item's 64x64 box; registerMotionProp rigs are in the prop's drawing coordinates (local).
  const RIG_POINT_KEYS = ['seat', 'passenger', 'grip', 'feet', 'touch'];
  function cleanRig(raw, local) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const ok = v => Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && Number.isFinite(n));
    const r = {};
    for (const k of RIG_POINT_KEYS) if (ok(raw[k])) r[k] = [raw[k][0], raw[k][1]];
    if (raw.pedal === true) r.pedal = true;
    if (raw.occlude === true || (typeof raw.occlude === 'number' && Number.isFinite(raw.occlude))) r.occlude = raw.occlude;
    if (Array.isArray(raw.wheels)) {
      const w = raw.wheels.filter(x => Array.isArray(x) && x.length === 3 && x.every(n => typeof n === 'number' && Number.isFinite(n)));
      if (w.length) r.wheels = w.slice(0, 4).map(x => x.slice());
    }
    if (!Object.keys(r).length) return null;
    if (local) r.local = true;
    return r;
  }
  function assetBox(kind, o) {
    const meta = assetMeta(kind);
    const side = Number(o.size) > 0 ? Number(o.size) : (meta.scale || 1) * FIG_H * ASSET_BOX;
    return [o.w || side, o.h || side];
  }
  // The state an asset prop shows: state="name" (string) wins, else the last truthy flag that the item defines.
  function assetState(meta, st) {
    if (!st || !meta.states.length) return '';
    if (typeof st.state === 'string' && meta.states.includes(st.state)) return st.state;
    let pick = '';
    for (const [k, v] of Object.entries(st)) if (v && v !== 'false' && meta.states.includes(k)) pick = k;
    return pick;
  }
  function drawAssetProp(g, pal, kind, st, o) {
    const meta = assetMeta(kind);
    const [w, h] = assetBox(kind, o);
    const state = assetState(meta, st);
    const px = Math.min(512, Math.max(64, Math.round(Math.max(w, h) * 3)));
    const rec = meta.pending ? null : getImage(kind, pal.ink, { state, size: px });
    const y0 = meta.anchor === 'center' ? -h : -h * 60 / 64;
    if (rec && rec.ok && rec.img) {
      try { g.drawImage(rec.img, -w / 2, y0, w, h); } catch { placeholder(g, 0, y0 + h / 2, Math.min(w, h) * 0.6, true); }
    } else placeholder(g, 0, y0 + h / 2, Math.min(w, h) * 0.6, !meta.pending && (!meta.ok || (rec && rec.failed)));
    return Math.max(12, meta.anchor === 'center' ? h : h * 56 / 64);
  }

  // ---------- Items: what actors grab, carry, place, toss, hand over and eat ----------
  // An item is { label, ref, state }: ref is a canonical VZ.assets ref (a real picture) or '' (a text card).
  // The ref comes from item=<ref> / a bare ref on the beat, else from the beat text when it exactly equals an
  // everyday pack item id or tag (normalised); the `card` keyword forces the text card.
  const ITEM_REF = /^[a-z][\w-]*:[^\s]+$/i;
  const ITEM_VERBS = new Set(['grab', 'place', 'toss']);
  const itemNorm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\u0111/g, 'd').trim().replace(/[\s_]+/g, '-');
  const ITEMS = { promise: null, ready: false, ids: new Map(), tags: new Map() };
  function itemIndex() {
    if (ITEMS.promise) return ITEMS.promise;
    const assets = typeof window !== 'undefined' && window.VZ && window.VZ.assets;
    if (!assets || typeof assets.list !== 'function') return Promise.resolve(false);
    ITEMS.promise = Promise.resolve().then(() => assets.list('pack:everyday')).then(rows => {
      for (const r of rows || []) {
        if (!r || !r.ref) continue;
        const id = itemNorm(String(r.ref).split('/').pop());
        if (!ITEMS.ids.has(id)) ITEMS.ids.set(id, r.ref);
        for (const t of r.tags || []) { const k = itemNorm(t); if (k && !ITEMS.tags.has(k)) ITEMS.tags.set(k, r.ref); }
      }
      ITEMS.ready = true;
      invalidateLive();
      return true;
    }, () => { ITEMS.promise = null; return false; });
    return ITEMS.promise;
  }
  // Exact id, else exact tag (first item in pack order); '' when there is no match or the pack has not loaded yet.
  function matchItem(text) {
    const n = itemNorm(text);
    if (!n || !/^[a-z0-9-]+$/.test(n)) return '';
    itemIndex();
    return ITEMS.ready ? (ITEMS.ids.get(n) || ITEMS.tags.get(n) || '') : '';
  }
  const refTail = ref => String(ref).split(/[/:]/).pop();
  const stateName = v => (v === true ? 'on' : v === false ? 'off' : typeof v === 'string' ? v : '');
  // The item of a grab / place / toss beat (cached; recomputed once the pack index has loaded)
  function beatItem(b) {
    if (b._item && b._itemReady === ITEMS.ready) return b._item;
    const a = b.args || {};
    const raw = a.item != null && a.item !== true ? String(a.item) : '';
    let ref = '', label = b.text || '';
    if (!a.card) {
      if (raw && ITEM_REF.test(raw)) ref = assetRef(raw);
      else ref = matchItem(raw || b.text);
    }
    if (!label && raw && !ITEM_REF.test(raw)) label = raw;
    b._item = { label, ref, state: stateName(a.state) };
    b._itemReady = ITEMS.ready;
    return b._item;
  }
  const carryStr = (d, fb) => d.label || (d.ref ? refTail(d.ref) : fb);
  // Hand-held / placed size in px: the pack scale against the figure, clamped to stay readable
  const HELD_MIN = 14, HELD_MAX = 34, HELD_K = 0.75;
  const heldSide = (scale, size) => clamp(HELD_K * (scale > 0 ? scale : 0.2) * FIG_H * ASSET_BOX * (size > 0 ? size : 1), HELD_MIN, HELD_MAX);
  const isFood = ref => { const m = assetMeta(ref); return m.ok && m.category === 'food'; };

  // Draw an item picture with its anchor point `at` (64-box coordinates) on (ax, ay). Returns false while the asset is
  // not ready, so the caller draws the text card instead. o: flip (-1 mirrors), rot, alpha, scale, bite (0..1 notch)
  function drawAssetItem(g, pal, ref, state, ax, ay, side, o = {}) {
    const meta = assetMeta(ref);
    if (meta.pending || !meta.ok) return false;
    const st = state && meta.states.includes(state) ? state : '';
    const rec = getImage(ref, pal.ink, { state: st, size: clamp(Math.round(side * 3), 64, 256) });
    if (!rec.ok || !rec.img) return false;
    const [bx, by] = o.at || [32, meta.anchor === 'center' ? 32 : 60];
    const s = side * (o.scale == null ? 1 : o.scale);
    g.save();
    g.translate(ax, ay);
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    if (o.rot) g.rotate(o.rot);
    if (o.flip < 0) g.scale(-1, 1);
    const x0 = -bx / 64 * s, y0 = -by / 64 * s;
    if (o.bite > 0) {
      g.beginPath();
      g.rect(-s * 2, -s * 2, s * 4, s * 4);
      g.arc(x0 + s * 0.8, y0 + s * 0.4, s * (0.12 + 0.3 * o.bite), 0, TAU);
      g.clip('evenodd');
    }
    try { g.drawImage(rec.img, x0, y0, s, s); } catch { g.restore(); return false; }
    g.restore();
    return true;
  }
  function drawItemLabel(g, pal, label, x, y) {
    g.save();
    g.font = MONO(8);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const txt = fitText(g, label, 70);
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = pal.paper;
    g.strokeText(txt, x, y);
    g.fillStyle = pal.muted;
    g.fillText(txt, x, y);
    g.restore();
  }
  // In the hand: bottom centre (or the rig touch point) on the hand, facing the way the actor faces
  function drawHeldItem(g, pal, hF, it, carry, sx, size, eat, cap) {
    if (it && it.ref) {
      const meta = assetMeta(it.ref);
      const touch = meta.rig && meta.rig.touch ? meta.rig.touch : null;
      const food = eat > 0 && isFood(it.ref);
      const side = cap ? Math.min(cap, heldSide(meta.scale, size)) : heldSide(meta.scale, size);
      if (drawAssetItem(g, pal, it.ref, it.state, hF[0], hF[1] + (touch ? 0 : 3), side, { at: touch || undefined, flip: sx, scale: food ? 1 - 0.6 * eat : 1, bite: food ? eat : 0 })) {
        if (it.label) drawItemLabel(g, pal, it.label, hF[0], hF[1] + 11);
        return;
      }
    }
    drawItemCard(g, pal, hF[0], hF[1] - 4, carry, 'warn');
  }
  // Lying on a prop: bottom centre on (x, y). Returns the height used, or 0 when the asset is not drawable yet.
  function drawPlacedItem(g, pal, spec, x, y) {
    const meta = assetMeta(spec.ref);
    const side = heldSide(meta.scale, 1);
    const food = spec.eat > 0 && isFood(spec.ref);
    if (!drawAssetItem(g, pal, spec.ref, spec.state, x, y, side, { scale: food ? 1 - 0.6 * spec.eat : 1, bite: food ? spec.eat : 0 })) return 0;
    if (spec.label) drawItemLabel(g, pal, spec.label, x, y - side - 6);
    return side + (spec.label ? 8 : 0);
  }
  // What a prop's item state shows: { ref, label, state, eat }, or null for the text card
  function placedSpec(st) {
    if (!st || st.card) return null;
    const raw = st.item != null && st.item !== true ? String(st.item) : '';
    let ref = st.itemRef || '';
    if (!ref && raw) ref = ITEM_REF.test(raw) ? assetRef(raw) : matchItem(raw);
    if (!ref) return null;
    return { ref, label: ITEM_REF.test(raw) ? '' : raw, state: stateName(st.itemState != null ? st.itemState : st.itemstate), eat: st.itemEat || 0 };
  }
  // Where a tossed item is at progress k (0..1): an arc from the hand to the target
  function flightAt(fl) {
    const e = E.soft(fl.k), dx = fl.to[0] - fl.from[0], dy = fl.to[1] - fl.from[1];
    const lift = Math.min(60, 0.35 * Math.hypot(dx, dy));
    return { x: fl.from[0] + dx * e, y: fl.from[1] + dy * e - Math.sin(Math.PI * fl.k) * lift, rot: fl.k * TAU * 0.6 * (dx < 0 ? -1 : 1), alpha: Math.min(1, fl.k / 0.08) * (1 - E.soft(seg(fl.k, 0.88, 1))) };
  }
  function drawFlight(g, pal, fl) {
    if (fl.k <= 0) return;
    const p = flightAt(fl), meta = assetMeta(fl.ref);
    if (!drawAssetItem(g, pal, fl.ref, fl.state, p.x, p.y, heldSide(meta.scale, fl.size), { at: [32, 32], rot: p.rot, alpha: p.alpha })) {
      g.save(); g.globalAlpha *= p.alpha; drawItemCard(g, pal, p.x, p.y, fl.label || refTail(fl.ref), 'warn'); g.restore();
    }
  }

  // Draw an icon reference centred at (x, y), fitted into a size x size box.
  function drawIcon(g, ref, x, y, size, col) {
    if (!ref) return;
    const s = String(ref).trim();
    if (isEmoji(s)) {
      g.save();
      g.font = `${Math.round(size * 0.86)}px ${EMOJI_FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = col || C.ink;
      g.fillText(s.replace(/^emoji:/, ''), x, y + size * 0.04);
      g.restore();
      return;
    }
    const rec = getImage(s, col);
    if (rec.ok && rec.img) {
      const iw = rec.img.naturalWidth || rec.img.width || size, ih = rec.img.naturalHeight || rec.img.height || size;
      const k = Math.min(size / iw, size / ih);
      try { g.drawImage(rec.img, x - (iw * k) / 2, y - (ih * k) / 2, iw * k, ih * k); } catch { placeholder(g, x, y, size, true); }
    } else placeholder(g, x, y, size, rec.failed);
  }

  function pedestal(g, pal, w, y) {
    if (FILM) {
      g.fillStyle = '#A56953'; rr(g, -w / 2 + 5, -y + 4, 5, y - 4, 2); g.fill(); rr(g, w / 2 - 10, -y + 4, 5, y - 4, 2); g.fill();
      g.fillStyle = '#C68457'; rr(g, -w / 2, -y, w, 7, 3); g.fill();
      return;
    }
    rr(g, -w / 2, -y, w, 7, 2.5);
    inkFill(g, pal.wood, 1.5);
    ln(g, -w / 2 + 7, -y + 7, -w / 2 + 9, 0, 1.8);
    ln(g, w / 2 - 7, -y + 7, w / 2 - 9, 0, 1.8);
  }

  function propBox(kind, o) {
    if (isAssetKind(kind)) return assetBox(kind, o);
    if (SHAPES[kind]) return [o.w || SHAPES[kind][0], o.h || SHAPES[kind][1]];
    if (PROP_KINDS.has(kind)) return [o.w || 60, o.h || 60];
    if (kind === 'queue') return [84, LEGACY_TOP.queue];
    if (LEGACY_TOP[kind]) return [kind === 'desk' ? 64 : 54, LEGACY_TOP[kind]];
    return [44, 44];
  }

  function drawShape(g, pal, kind, bg, fg, st, o, T) {
    const [w, h] = propBox(kind, o);
    const fill = st.hot ? pal.red : st.lit ? pal.butter : bg;
    const ink = st.hot ? pal.redInk : fg;
    let top = h, iy = -h / 2, isz = Math.min(w, h) * 0.52;
    if (kind === 'cylinder') {
      const ry = Math.min(10, w * 0.17);
      g.beginPath();
      g.moveTo(-w / 2, -h + ry);
      g.lineTo(-w / 2, -ry);
      g.ellipse(0, -ry, w / 2, ry, 0, Math.PI, 0, true);
      g.lineTo(w / 2, -h + ry);
      g.ellipse(0, -h + ry, w / 2, ry, 0, 0, Math.PI, true);
      g.closePath();
      inkFill(g, fill, 1.7, ink);
      g.beginPath(); g.ellipse(0, -h + ry, w / 2, ry, 0, 0, TAU);
      inkFill(g, mixColor(pal.paper, fill, 0.45, fill), 1.5, ink);
      g.beginPath(); g.ellipse(0, -h * 0.45, w / 2, ry, 0, 0.15, Math.PI - 0.15);
      g.strokeStyle = ink; g.lineWidth = 1.2; g.stroke();
      iy = -h / 2 + ry * 0.4;
    } else if (kind === 'screen') {
      const sy = -h - 22;
      rr(g, -w / 2, sy, w, h, 5);
      inkFill(g, pal.steel, 1.7, ink === fg ? pal.ink : ink);
      rr(g, -w / 2 + 5, sy + 5, w - 10, h - 10, 3);
      inkFill(g, st.hot ? pal.red : st.lit ? pal.butterSoft : bg, 1.1, ink);
      ln(g, 0, -22, 0, -6, 3);
      rr(g, -15, -6, 30, 6, 2.5);
      inkFill(g, pal.steel, 1.4);
      top = h + 22; iy = sy + h / 2; isz = Math.min(w - 14, h - 14) * 0.7;
    } else if (kind === 'panel') {
      const sy = -h - 26;
      ln(g, -w / 2 + 10, sy + h, -w / 2 + 8, 0, 2);
      ln(g, w / 2 - 10, sy + h, w / 2 - 8, 0, 2);
      rr(g, -w / 2, sy, w, h, 4);
      inkFill(g, fill, 1.7, ink);
      top = h + 26; iy = sy + h / 2;
    } else if (kind === 'platform') {
      rr(g, -w / 2, -h, w, 9, 3);
      inkFill(g, st.hot ? pal.red : st.lit ? pal.butter : pal.wood, 1.6, ink === fg ? pal.ink : ink);
      ln(g, -w / 2 + 8, -h + 9, -w / 2 + 10, 0, 2);
      ln(g, w / 2 - 8, -h + 9, w / 2 - 10, 0, 2);
      if (h > 30) ln(g, -w / 2 + 10, -h * 0.35, w / 2 - 10, -h * 0.35, 1.3, pal.muted);
      iy = -h - 14; isz = 22;
    } else if (kind === 'image') {
      const src = o.src || o.icon;
      const rec = src && !isEmoji(String(src)) ? getImage(src, fg) : null;
      const failed = !src || (rec && rec.failed);
      rr(g, -w / 2, -h, w, h, 6);
      inkFill(g, pal.paper, 1.6, failed ? pal.redInk : st.hot ? pal.redInk : pal.ink);
      if (rec && rec.ok && rec.img) {
        g.save();
        rr(g, -w / 2 + 4, -h + 4, w - 8, h - 8, 4);
        g.clip();
        const iw = rec.img.naturalWidth || rec.img.width || w, ih = rec.img.naturalHeight || rec.img.height || h;
        const k = Math.max((w - 8) / iw, (h - 8) / ih);
        try { g.drawImage(rec.img, -iw * k / 2, -h / 2 - ih * k / 2, iw * k, ih * k); } catch { /* keep frame */ }
        g.restore();
      } else if (src && isEmoji(String(src))) {
        drawIcon(g, src, 0, -h / 2, Math.min(w, h) * 0.6, fg);
      } else placeholder(g, 0, -h / 2, Math.min(w, h) * 0.62, failed);
      return top;
    } else {
      rr(g, -w / 2, -h, w, h, 6);
      inkFill(g, fill, 1.7, ink);
      if (st.open) {
        g.save();
        g.translate(-w / 2, -h);
        g.rotate(-0.5);
        rr(g, 0, -6, w, 6, 2);
        inkFill(g, fill, 1.5, ink);
        g.restore();
      }
    }
    if (o.icon) drawIcon(g, o.icon, 0, iy, isz, ink);
    return top;
  }

  // Generic state overlays for any kind that does not render that state itself; stacked upward from the top
  function stateOverlay(g, pal, kind, top, st, T, touch) {
    const native = NATIVE_STATE[kind] || [];
    const has = key => st[key] != null && st[key] !== false && !native.includes(key);
    let y = -top;
    if (has('hot') && !SHAPES[kind]) {
      circle(g, 16, y - 4, 7);
      inkFill(g, pal.red, 1.3, pal.redInk);
      text(g, '!', 16, y - 0.4, 10.5, pal.redInk);
    }
    if (has('count') && Number(st.count) > 0) {
      const n = Math.round(Number(st.count)), shown = Math.min(n, 6);
      const x0 = -((shown - 1) * 14) / 2;
      for (let i = 0; i < shown; i++) {
        rr(g, x0 + i * 14 - 5.5, y - 15, 11, 12, 2);
        inkFill(g, pal.butter, 1.2);
      }
      if (n > shown) text(g, `+${n - shown}`, x0 + shown * 14 + 6, y - 5, 9, pal.umber, 'left');
      y -= 16;
    }
    if ((has('filled') || has('item')) && st.filled !== false) {
      const pi = placedSpec(st);
      const used = pi ? drawPlacedItem(g, pal, pi, touch ? touch[0] : 0, touch ? touch[1] : y) : 0;
      if (used) y -= used + 2;
      else {
        drawItemCard(g, pal, 0, y - 15, st.item != null && st.item !== true ? String(st.item) : 'ok', 'warn');
        y -= 28;
      }
    }
    if (has('busy')) {
      for (let i = 0; i < 3; i++) {
        circle(g, -8 + i * 8, y - 9 - Math.abs(Math.sin(T * 6 + i * 0.9)) * 4, 2.3);
        g.fillStyle = pal.amber;
        g.fill();
      }
      y -= 16;
    }
    if (has('lit')) sparks(g, 0, y - 8, ((T * 0.8) % 1 + 1) % 1, 16, 6, pal.amber);
  }

  // Hand-drawn engineering props matching stick-scene warm ink-and-butter craft.
  // drawProp(g, pal, kind, x, label, tone, state, o) -- o: { icon, src, color, w, h, T, t, attrs, labelMax }
  // Lookup order: VZ.registerMotionProp registry, composable SHAPES, classic kinds, plain box.
  function drawProp(g, pal, kind, x, label, tone = 'accent', state = {}, o = {}) {
    const k = String(kind || 'box').toLowerCase();
    const st = state || {};
    let [bg, fg] = toneColors(pal, tone);
    if (o.color) { fg = o.color; bg = mixColor(o.color, pal.paper, 0.2, bg); }
    const T = o.T || 0;
    g.save();
    g.translate(x, 0);
    const asset = isAssetKind(k) ? assetMeta(k) : null;
    if (st.off && !(asset && asset.states.includes('off'))) g.globalAlpha *= 0.45;
    let top = 44;
    const custom = asset ? null : PROP_KINDS.get(k);
    let overlaySt = st;
    if (asset) {
      top = drawAssetProp(g, pal, k, st, o);
      overlaySt = {};
      for (const [key, v] of Object.entries(st)) if (!asset.states.includes(key) && key !== 'state') overlaySt[key] = v;
    } else if (custom) {
      const [w, h] = propBox(k, o);
      let r = null;
      g.save();
      try {
        r = custom(g, { R: VZ.motionRig, pal, bg, fg, tone, state: st, T, t: o.t || 0, w, h, kind: k, x, icon: o.icon, src: o.src, attrs: o.attrs || {}, drawIcon: (ref, ix, iy, size) => drawIcon(g, ref, ix, iy, size, fg) });
      } catch (err) {
        console.warn('[vz-motion] prop kind "' + k + '" threw', err);
        placeholder(g, 0, -h / 2, Math.min(w, h), true);
      }
      g.restore();
      top = (r && r.top) || h;
    } else if (SHAPES[k]) {
      top = drawShape(g, pal, k, bg, fg, st, o, T);
    } else if (LEGACY_TOP[k]) {
      top = LEGACY_TOP[k];
      if (k === 'db') {
        rr(g, -27, -96, 54, 96, 6);
        inkFill(g, pal.steel, 1.8);
        for (let i = 0; i < 3; i++) {
          const dy = -86 + i * 28;
          rr(g, -20, dy, 40, 20, 3.5);
          inkFill(g, pal.paper, 1.3);
          ln(g, -13, dy + 10, 0, dy + 10, 2.2, pal.muted);
          circle(g, 12, dy + 10, 2.5);
          g.fillStyle = st.active === i ? pal.butterHi : fg;
          g.fill();
        }
      } else if (k === 'shelf') {
        rr(g, -28, -74, 56, 7, 2.5);
        inkFill(g, pal.wood, 1.6);
        ln(g, -20, -67, -20, -56, 1.8);
        ln(g, 20, -67, 20, -56, 1.8);
        if (st.filled) {
          const pi = placedSpec(st);
          if (!(pi && drawPlacedItem(g, pal, pi, 0, -74))) {
            rr(g, -13, -100, 26, 26, 4);
            inkFill(g, pal.butter, 1.6);
            g.font = MONO(9.5); g.fillStyle = pal.umber; g.textAlign = 'center';
            g.fillText(st.item || '#7', 0, -84);
          }
        }
      } else if (k === 'server') {
        rr(g, -25, -88, 50, 88, 5);
        inkFill(g, st.hot ? pal.red : pal.steel, 1.8, st.hot ? pal.redInk : pal.ink);
        for (let i = 0; i < 3; i++) {
          ln(g, -15, -72 + i * 22, 4, -72 + i * 22, 2.1, pal.muted);
          circle(g, 13, -72 + i * 22, 2.8);
          g.fillStyle = st.hot ? pal.redInk : (i === 0 ? pal.greenInk : fg);
          g.fill();
        }
      } else if (k === 'queue') {
        rr(g, -42, -38, 84, 9, 3.5);
        inkFill(g, pal.wood, 1.6);
        ln(g, -34, -29, -36, 0, 2);
        ln(g, 34, -29, 36, 0, 2);
        const cnt = st.count ?? 3;
        for (let i = 0; i < cnt; i++) {
          rr(g, -34 + i * 21, -59, 17, 20, 3);
          inkFill(g, pal.butter, 1.4);
          ln(g, -30 + i * 21, -51, -21 + i * 21, -51, 1.4, pal.umber);
        }
      } else if (k === 'gate' || k === 'door') {
        const lift = (st.open ? 1 : 0) * 56;
        rr(g, -20, -98 - lift, 40, 98, 5);
        inkFill(g, st.open ? pal.green : pal.steel, 1.8, st.open ? pal.greenInk : pal.ink);
        circle(g, 10, -50 - lift, 3);
        g.fillStyle = st.open ? pal.greenInk : pal.ink;
        g.fill();
      } else if (k === 'lever') {
        rr(g, -18, -22, 36, 22, 5);
        inkFill(g, pal.steel, 1.6);
        const ang = lerp(-0.55, 0.55, st.pull || 0);
        const lx = Math.sin(ang) * 36, ly = -22 - Math.cos(ang) * 36;
        pole(g, [0, -22], [lx, ly], 4.2);
        circle(g, lx, ly, 6);
        inkFill(g, (st.pull || 0) > 0.5 ? pal.green : pal.red, 1.6);
      } else if (k === 'desk') {
        rr(g, -32, -48, 64, 6.5, 2);
        inkFill(g, pal.wood, 1.6);
        ln(g, -25, -41.5, -27, 0, 2);
        ln(g, 25, -41.5, 27, 0, 2);
        // Side-on laptop on desk
        rr(g, -8, -51.5, 24, 3.5, 1.2);
        inkFill(g, pal.steel, 1.2);
        ln(g, 14, -51.5, 20, -67, 2.6, pal.ink);
      }
    } else {
      rr(g, -22, -44, 44, 44, 5);
      inkFill(g, bg, 1.7, fg);
      if (o.icon) drawIcon(g, o.icon, 0, -22, 24, fg);
    }
    if (!custom) {
      // an item set on the prop lands on its rig "touch" point when it has one (else on the top surface)
      let touch = null;
      const rg = asset ? asset.rig : PROP_RIGS.get(k);
      if (rg && rg.touch) {
        if (rg.local) touch = [rg.touch[0], rg.touch[1]];
        else {
          const [bw, bh] = propBox(k, o);
          touch = [(rg.touch[0] / 64 - 0.5) * bw, (asset && asset.anchor === 'center' ? -bh : -bh * 60 / 64) + (rg.touch[1] / 64) * bh];
        }
      }
      stateOverlay(g, pal, k, top, overlaySt, T, touch);
    }
    if (label) {
      g.font = `600 10px ${pal.sans}`;
      g.fillStyle = pal.muted;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillText(fitText(g, label, o.labelMax || 120), 0, 15);
    }
    g.restore();
    return top;
  }

  // Carried / placed item card: grows with its (ellipsised) text, never narrower than the classic 26px square
  function drawItemCard(g, pal, x, y, label, tone = 'warn') {
    const [bg, fg] = toneColors(pal, tone);
    g.save();
    g.translate(x, y);
    g.font = MONO(9.5);
    const txt = fitText(g, label || '#7', 96);
    const w = Math.max(26, g.measureText(txt).width + 8);
    rr(g, -w / 2, -13, w, 26, 4);
    inkFill(g, tone === 'warn' ? pal.butter : bg, 1.5, tone === 'warn' ? pal.ink : fg);
    g.font = MONO(9.5);
    g.fillStyle = tone === 'warn' ? pal.umber : fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, 0, 0.5);
    g.restore();
  }

  // ---------- Standard stick-scene Expressive Poses ----------
  const REST      = P({ hF: [12, -60], hB: [-4, -52] });
  const CHIN      = P({ hF: [10, -96], head: [7, -116], hB: [-4, -54] });
  const POINT     = P({ hF: [40, -100], hB: [-4, -54], head: [10, -116] });
  const REACH     = P({ hF: [36, -86], hB: [-2, -56], chest: [4, -89], head: [9, -113] });
  const CARRY     = P({ hF: [24, -76], hB: [16, -78], chest: [3, -89], head: [6, -114], hang: 0 });
  const CELEBRATE = P({ hF: [15, -134], hB: [-11, -132], head: [3, -118] });
  const SHRUG     = P({ hF: [24, -84], hB: [-18, -84], head: [-2, -115], hang: 0 });
  const TYPE_A    = P({ hF: [24, -64], hB: [16, -68], chest: [5, -88], head: [11, -112], hang: 0 });
  const TYPE_B    = P({ hF: [24, -68], hB: [16, -64], chest: [5, -88], head: [11, -112], hang: 0 });
  const SIT       = P({ hip: [-6, -38], chest: [-3, -69], head: [0, -95], kF: [22, -40], kB: [18, -40], fF: [22, -2.5], fB: [14, -2.5], hF: [16, -50], hB: [8, -48], hang: 0 });
  const WAVE      = P({ hF: [16, -128], hB: [-4, -54], head: [5, -116] });
  const POSES = { REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE };

  // ---------- Acting kit: noise, faces, lip-sync visemes, extra poses, gaits, two-person interactions, effects ----------
  // Seeded 2D simplex noise (own implementation of the simplex grid) for smoke, wind, flicker, fidgets and camera shake.
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeNoise(seed) {
    const rnd = mulberry(seed || 1);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmp = p[i]; p[i] = p[j]; p[j] = tmp; }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const GR = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    const corner = (x, y, gi) => {
      let t = 0.5 - x * x - y * y;
      if (t < 0) return 0;
      t *= t;
      const gr = GR[gi & 7];
      return t * t * (gr[0] * x + gr[1] * y);
    };
    return (x, y) => {
      const s = (x + y) * F2;
      const i = Math.floor(x + s), j = Math.floor(y + s);
      const t = (i + j) * G2;
      const x0 = x - (i - t), y0 = y - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const ii = i & 255, jj = j & 255;
      const n = corner(x0, y0, perm[ii + perm[jj]])
        + corner(x0 - i1 + G2, y0 - j1 + G2, perm[ii + i1 + perm[jj + j1]])
        + corner(x0 - 1 + 2 * G2, y0 - 1 + 2 * G2, perm[ii + 1 + perm[jj + 1]]);
      return clamp(70 * n, -1, 1);
    };
  }
  const NOISE = makeNoise(20261210);

  // Faces: one parameter set per expression, blended numerically (eye shape switches at the half-way point).
  // eo eye opening, mc mouth curve (-1 frown .. 1 smile), mo mouth open, mw mouth width, by brow raise, bt brow tilt
  // (inner ends up > 0 = worried, < 0 = angry), ba brow asymmetry, tear, blush, wav wavy mouth, lx/ly gaze bias, pu pupil.
  const FACE0 = { eo: 1, mc: 0.25, mo: 0, mw: 1, by: 0, bt: 0, ba: 0, tear: 0, blush: 0, wav: 0, lx: 0, ly: 0, pu: 1, eye: 'dot' };
  const FACE_KEYS = Object.keys(FACE0).filter(k => k !== 'eye');
  const EXPRESSIONS = {
    neutral: {},
    happy: { mc: 1, mo: 0.22, by: 0.4, blush: 0.35 },
    sad: { eo: 0.8, mc: -0.85, bt: 1.1, by: 0.2, ly: 0.5 },
    angry: { eo: 0.85, mc: -0.75, bt: -1.3, by: -0.5, mw: 0.85 },
    surprised: { eo: 1.5, mc: 0, mo: 0.9, mw: 0.5, by: 1.6, eye: 'ring' },
    scared: { eo: 1.4, mc: -0.5, mo: 0.3, wav: 1, bt: 1.1, by: 1.2, eye: 'ring', pu: 0.6 },
    thinking: { eo: 0.9, mc: -0.1, mw: 0.7, ba: 1, lx: -0.2, ly: -0.9 },
    tired: { eo: 0.5, mc: -0.25, by: -0.2, bt: 0.4, ly: 0.3, eye: 'lid' },
    love: { mc: 1, mo: 0.15, blush: 1, by: 0.3, eye: 'heart' },
    laugh: { mc: 1, mo: 1, by: 0.6, blush: 0.45, eye: 'happy' },
    cry: { mc: -1, mo: 0.5, wav: 0.6, bt: 1.3, by: 0.6, tear: 1, eye: 'squeeze' },
    sleepy: { eo: 0.1, mc: 0, mo: 0.2, mw: 0.45, by: -0.3, eye: 'closed' },
    confused: { mc: -0.15, wav: 0.8, ba: 1, lx: 0.2, ly: -0.3 },
  };
  const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);
  // Expression at an intensity (0..1.5): numeric fields move from neutral by that amount
  function faceParams(name, intensity) {
    const e = EXPRESSIONS[name] || {};
    const k = clamp(intensity ?? 1, 0, 1.5);
    const r = { eye: k >= 0.35 && e.eye ? e.eye : 'dot' };
    for (const key of FACE_KEYS) r[key] = FACE0[key] + ((e[key] ?? FACE0[key]) - FACE0[key]) * k;
    return r;
  }
  function blendFace(a, b, w) {
    if (w <= 0) return a;
    if (w >= 1) return b;
    const r = { eye: w < 0.5 ? a.eye : b.eye };
    for (const key of FACE_KEYS) r[key] = lerp(a[key], b[key], w);
    return r;
  }
  // A blink every 2.2..5.2 s lasting 0.16 s, deterministic per actor; 0 open .. 1 closed
  function blinkAt(T, seed) {
    let t = 0.6 + hash(seed) * 2.4;
    for (let i = 0; i < 400 && t + 0.16 < T; i++) t += 2.2 + hash(seed + i * 7.13) * 3;
    return T >= t && T < t + 0.16 ? Math.sin((Math.PI * (T - t)) / 0.16) : 0;
  }
  const TEAR = '#60a5fa', BLUSH = '#f9a8d4', HEART = '#ef4444';
  function heartPath(g, x, y, r) {
    g.beginPath();
    g.moveTo(x, y + r * 0.9);
    g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.45);
    g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    g.closePath();
  }
  // Rhubarb Lip Sync's nine mouth shapes: A closed (M B P), B teeth (most consonants, EE), C open (EH), D wide (AA),
  // E rounded (AO), F puckered (OO W), G F/V, H L, X rest
  function drawViseme(g, v, cx, cy, ink) {
    g.fillStyle = ink;
    const ell = (rx, ry, dy) => { g.beginPath(); g.ellipse(cx, cy + (dy || 0), rx, ry, 0, 0, TAU); g.fill(); };
    if (v === 'A') { ln(g, cx - 1.9, cy, cx + 1.9, cy, 1.35, ink); return; }
    if (v === 'B') { ell(2, 0.8); ln(g, cx - 1.3, cy - 0.2, cx + 1.3, cy - 0.2, 0.5, C.paper); return; }
    if (v === 'C') { ell(2.1, 1.35, 0.3); return; }
    if (v === 'D') { ell(2.4, 2.1, 0.7); g.fillStyle = '#f87171'; g.beginPath(); g.ellipse(cx, cy + 1.9, 1.2, 0.6, 0, 0, TAU); g.fill(); return; }
    if (v === 'E') { ell(1.6, 1.65, 0.4); return; }
    if (v === 'F') { ell(1.05, 1.25, 0.3); g.beginPath(); g.ellipse(cx, cy + 0.3, 1.6, 1.8, 0, 0, TAU); g.lineWidth = 0.6; g.strokeStyle = ink; g.stroke(); return; }
    if (v === 'G') { ln(g, cx - 1.9, cy + 0.5, cx + 1.9, cy + 0.5, 1, ink); rr(g, cx - 1.6, cy - 0.7, 3.2, 1, 0.4); g.fillStyle = C.paper; g.fill(); g.lineWidth = 0.5; g.strokeStyle = ink; g.stroke(); return; }
    if (v === 'H') { ell(2, 1.5, 0.4); g.fillStyle = '#f87171'; g.beginPath(); g.ellipse(cx, cy - 0.4, 0.8, 0.5, 0, 0, TAU); g.fill(); }
  }
  // The face on an open head (local figure coordinates, facing +x): f = { p: params, blink, look: [x, y], vis, T, skin }
  function drawFace(g, hc, hu, f, ink) {
    const R = HEAD_RF;
    g.save();
    g.translate(hc[0], hc[1]);
    g.rotate(Math.atan2(hu[1], hu[0]) + Math.PI / 2);
    circle(g, 0, 0, R);
    inkFill(g, f.skin || C.paper, 2.1, ink);
    const q = f.p || FACE0;
    const fc = ink;
    if (q.blush > 0.02) {
      g.save();
      g.globalAlpha *= 0.6 * clamp(q.blush, 0, 1);
      g.fillStyle = BLUSH;
      g.beginPath(); g.ellipse(-2.6, 2.7, 1.8, 1.05, 0, 0, TAU); g.ellipse(7, 2.6, 1.3, 1, 0, 0, TAU); g.fill();
      g.restore();
    }
    const look = f.look || [0, 0];
    const lx = clamp(q.lx + look[0], -1, 1), ly = clamp(q.ly + look[1], -1, 1);
    const EY = -1.5, EX = [-0.7, 4.5];
    const open = Math.max(0, q.eo * (1 - (f.blink || 0)));
    g.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const sz = i ? 1 : 0.86; // the far eye is a little smaller (three-quarter view)
      const cx = EX[i] + lx * 0.8, cy = EY + ly * 0.7;
      const shape = q.eye;
      g.fillStyle = fc; g.strokeStyle = fc;
      if (shape === 'happy') { g.beginPath(); g.arc(cx, cy + 0.9, 1.5 * sz, Math.PI * 1.12, Math.PI * 1.88); g.lineWidth = 1.1; g.stroke(); continue; }
      if (shape === 'closed') { g.beginPath(); g.arc(cx, cy - 0.9, 1.5 * sz, Math.PI * 0.15, Math.PI * 0.85); g.lineWidth = 1; g.stroke(); continue; }
      if (shape === 'squeeze') {
        const d = i ? -1 : 1;
        strokePath(g, [[cx - d * 1.2, cy - 1.1], [cx + d * 0.9, cy], [cx - d * 1.2, cy + 1.1]], 1, fc);
        continue;
      }
      if (shape === 'heart') { heartPath(g, cx, cy, 1.7 * sz); g.fillStyle = HEART; g.fill(); continue; }
      if (open < 0.14) { ln(g, cx - 1.2 * sz, cy, cx + 1.2 * sz, cy, 0.95, fc); continue; }
      if (shape === 'ring') {
        g.beginPath(); g.ellipse(cx, cy, 1.95 * sz, 1.95 * sz * Math.min(1, open / 1.4), 0, 0, TAU);
        g.fillStyle = C.paper; g.fill(); g.lineWidth = 0.75; g.stroke();
        g.beginPath(); g.ellipse(cx + lx * 0.6, cy + ly * 0.5, 0.95 * q.pu * sz, 0.95 * q.pu * sz * Math.min(1, open / 1.4), 0, 0, TAU);
        g.fillStyle = fc; g.fill();
        continue;
      }
      const rx = 1.12 * sz, ry = 1.55 * sz * Math.min(1.2, open);
      if (shape === 'lid') {
        g.beginPath(); g.ellipse(cx, cy, rx, 1.55 * sz, 0, 0, Math.PI); g.fill();
        ln(g, cx - rx - 0.4, cy, cx + rx + 0.4, cy, 0.9, fc);
        continue;
      }
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
    }
    // brows
    if (!f.noBrows) {
      const by = EY - 3.1 - q.by * 1.1;
      for (let i = 0; i < 2; i++) {
        const cx = EX[i], inner = i ? -1 : 1, sz = i ? 1 : 0.86;
        const lift = (i ? -0.45 : 1.2) * q.ba;
        const yi = by - q.bt * 0.95 - lift, yo = by + q.bt * 0.35 - lift;
        ln(g, cx - inner * 1.6 * sz, yo, cx + inner * 1.5 * sz, yi, 0.85, fc);
      }
    }
    // mouth: a lip-sync shape while speaking, else the expression's mouth
    const mx = 2.6 + lx * 0.4, my = 4.3;
    if (f.vis && f.vis !== 'X') drawViseme(g, f.vis, mx, my, fc);
    else {
      const w = 4.6 * q.mw, c = q.mc, mo = q.mo;
      const L = [mx - w / 2, my - c * 1.1], Rt = [mx + w / 2, my - c * 1.1];
      if (mo < 0.1) {
        if (q.wav > 0.3) {
          const pts = [];
          for (let i = 0; i <= 4; i++) pts.push([lerp(L[0], Rt[0], i / 4), lerp(L[1], Rt[1], i / 4) + (i % 2 ? -0.55 : 0.45) * q.wav + Math.sin((i / 4) * Math.PI) * c * 0.8]);
          strokePath(g, pts, 1, fc);
        } else {
          g.beginPath(); g.moveTo(L[0], L[1]); g.quadraticCurveTo(mx, my + c * 1.7, Rt[0], Rt[1]);
          g.lineWidth = 1.05; g.strokeStyle = fc; g.stroke();
        }
      } else {
        const up = L[1] - Math.max(0, 1 - c) * mo * 2;
        const lo = L[1] + mo * (2.4 + Math.max(0, c) * 2.2);
        g.beginPath(); g.moveTo(L[0], L[1]); g.quadraticCurveTo(mx, up, Rt[0], Rt[1]); g.quadraticCurveTo(mx, lo, L[0], L[1]); g.closePath();
        g.fillStyle = fc; g.fill();
        if (mo > 0.6 && c > 0.4) { g.fillStyle = '#f87171'; g.beginPath(); g.ellipse(mx, (L[1] + lo) / 2 + mo * 0.9, w * 0.2, mo * 0.6, 0, 0, TAU); g.fill(); }
      }
    }
    if (q.tear > 0.05) {
      g.save();
      g.globalAlpha *= clamp(q.tear, 0, 1);
      for (let i = 0; i < 2; i++) {
        const x0 = EX[i] + (i ? 0.6 : -0.4);
        ln(g, x0, EY + 1.6, x0 - 0.2, EY + 6.2, 0.9, TEAR);
        const ph = (((f.T || 0) * 1.3 + i * 0.47) % 1 + 1) % 1;
        const y = EY + 2.5 + ph * 8;
        g.globalAlpha *= 1 - ph * 0.6;
        g.beginPath(); g.moveTo(x0, y - 1.3); g.quadraticCurveTo(x0 + 0.9, y + 0.3, x0, y + 0.7); g.quadraticCurveTo(x0 - 0.9, y + 0.3, x0, y - 1.3);
        g.fillStyle = TEAR; g.fill();
      }
      g.restore();
    }
    g.restore();
  }

  // Lip-sync from text: fold Vietnamese diacritics (and the stroked d), map letters to visemes, weight vowels longer
  // than consonants and punctuation as pauses. visemeTrack(text) -> [{ v, w }], visemeAt(track, k) -> 'A'..'H' | 'X'.
  const VISEMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X'];
  const foldVi = s => nfc(s).toLowerCase().replace(/\u0111/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const VOWEL_V = { a: 'D', e: 'C', i: 'B', y: 'B', o: 'E', u: 'F' };
  function visemeOf(ch) {
    const c = foldVi(ch)[0] || '';
    if (VOWEL_V[c]) return VOWEL_V[c];
    if (c === 'w') return 'F';
    if (/[mbp]/.test(c)) return 'A';
    if (/[fv]/.test(c)) return 'G';
    if (c === 'l') return 'H';
    if (/[a-z0-9]/.test(c)) return 'B';
    return 'X';
  }
  function visemeTrack(text) {
    const s = foldVi(text);
    const out = [];
    const push = (v, w) => { const last = out[out.length - 1]; if (last && last.v === v) last.w += w; else out.push({ v, w }); };
    for (let i = 0; i < s.length; i++) {
      const c = s[i], n = s[i + 1] || '';
      if (c === 'p' && n === 'h') { push('G', 0.6); i++; continue; }
      if (c === 'o' && n === 'o') { push('F', 1.2); i++; continue; }
      if (c === 'q' && n === 'u') { push('F', 0.8); i++; continue; }
      if (VOWEL_V[c]) push(VOWEL_V[c], 1);
      else if (/[a-z0-9]/.test(c)) push(visemeOf(c), 0.55);
      else if (/[.,!?;:\u2026]/.test(c)) push('X', 1.4);
      else if (/\s/.test(c)) push('X', 0.35);
    }
    if (!out.length || out[out.length - 1].v !== 'X') push('X', 0.3);
    return out;
  }
  function visemeAt(track, k) {
    if (!track || !track.length || k <= 0 || k >= 1) return 'X';
    const total = track.reduce((a, b) => a + b.w, 0);
    let acc = 0;
    for (const t of track) { acc += t.w; if (k * total < acc) return t.v; }
    return 'X';
  }
  // Rhubarb JSON ({ mouthCues: [{ start, end, value }] }) fetched once per URL; cues are relative to the beat start
  const LIPSYNC = new Map();
  function lipsyncCues(url) {
    if (!url || typeof url !== 'string') return null;
    let rec = LIPSYNC.get(url);
    if (!rec) {
      rec = { cues: null, failed: false };
      LIPSYNC.set(url, rec);
      if (typeof fetch === 'function') {
        fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(j => {
          const cues = (j && Array.isArray(j.mouthCues) ? j.mouthCues : []).map(c => ({ start: +c.start || 0, end: +c.end || 0, value: String(c.value || 'X').toUpperCase() }));
          rec.cues = cues;
          invalidateLive();
        }, err => { rec.failed = true; console.warn('[vz-motion] lipsync JSON failed', url, err && err.message); });
      } else rec.failed = true;
    }
    return rec;
  }

  // Extra poses (local figure units, facing +x, floor at y = 0)
  const CROUCH   = P({ hip: [-4, -44], chest: [4, -73], head: [9, -98], kF: [20, -26], kB: [12, -26], hF: [-10, -56], hB: [-15, -54], hang: 0 });
  const LAUNCH   = P({ hip: [1, -66], chest: [3, -97], head: [5, -123], fF: [3, -6], fB: [-5, -4], kF: [8, -36], kB: [2, -36], hF: [15, -132], hB: [-5, -130], hang: 0 });
  const AIR      = P({ hip: [0, -62], chest: [3, -93], head: [6, -118], fF: [8, -30], fB: [-6, -28], kF: [22, -48], kB: [14, -44], hF: [24, -98], hB: [-12, -102], hang: 0 });
  const LAND     = P({ hip: [-3, -46], chest: [5, -75], head: [10, -100], kF: [20, -26], kB: [12, -26], hF: [26, -72], hB: [-20, -66], hang: 0 });
  const LIE      = P({ hip: [-2, -5], chest: [-33, -7], head: [-60, -9], fF: [54, -3], fB: [50, -3], kF: [28, -16], kB: [26, -12], hF: [-14, -4], hB: [-20, -3], hang: 0 });
  const LIE_F    = P({ hip: [2, -5], chest: [33, -7], head: [60, -10], fF: [-54, -3], fB: [-50, -3], kF: [-26, -6], kB: [-24, -5], hF: [44, -4], hB: [40, -3], hang: 0 });
  const SIT_FLOOR = P({ hip: [-4, -8], chest: [-2, -39], head: [2, -65], kF: [18, -28], kB: [14, -24], fF: [30, -2.5], fB: [26, -2.5], hF: [18, -30], hB: [-16, -6], hang: 0 });
  const KNEEL    = P({ hip: [-2, -36], chest: [3, -67], head: [6, -93], fF: [17, -2.5], kF: [20, -30], fB: [-24, -2.5], kB: [-6, -2], hF: [17, -32], hB: [-2, -40], hang: 0 });
  const BOW      = P({ hip: [-5, -58], chest: [17, -80], head: [33, -64], hF: [20, -48], hB: [14, -48], hang: 0 });
  const WINDUP   = P({ hF: [-22, -106], hB: [12, -72], chest: [-3, -89], head: [-2, -116], hang: 0 });
  const RECOIL   = P({ hip: [-3, -58], chest: [-10, -87], head: [-14, -112], hF: [22, -100], hB: [-6, -104], hang: 0 });
  const LEANBACK = P({ hip: [-5, -57], chest: [-13, -86], head: [-15, -112], kF: [20, -32], kB: [8, -32], hang: 0 });
  const STUMBLE  = P({ hip: [2, -57], chest: [-9, -86], head: [-14, -110], hF: [20, -118], hB: [-18, -112], kF: [26, -34], hang: 0 });
  const DANCE_A  = P({ hip: [-3, -57], chest: [2, -88], head: [5, -114], hF: [18, -128], hB: [-14, -72], hang: 0 });
  const DANCE_B  = P({ hip: [3, -57], chest: [-1, -88], head: [-2, -114], hF: [20, -66], hB: [-8, -128], hang: 0 });
  const SNEAK    = P({ hip: [-2, -50], chest: [8, -80], head: [14, -103], kF: [24, -26], kB: [12, -26], hF: [22, -86], hB: [14, -82], hang: 0 });
  const TIPTOE   = P({ hip: [0, -62], chest: [1, -93], head: [3, -119], hF: [14, -94], hB: [6, -92], hang: 0 });
  const TIRED    = P({ hip: [-1, -57], chest: [6, -86], head: [13, -106], hF: [8, -46], hB: [-1, -46], hang: 0 });
  const MARCH    = P({ chest: [0, -91], head: [0, -118] });
  const RUN      = P({ hip: [0, -57], chest: [9, -86], head: [15, -110], hF: [16, -70], hB: [-6, -70], hang: 0 });
  const REST_POSE = { lie: LIE, lieF: LIE_F, kneel: KNEEL, sitfloor: SIT_FLOOR };
  // Expressions that gesture verbs bring along while they play: [expression, intensity]
  const AUTO_FACE = { celebrate: ['laugh', 0.8], cheer: ['laugh', 0.8], shrug: ['confused', 1], think: ['thinking', 1], wave: ['happy', 0.8], eat: ['happy', 0.6], point: ['neutral', 1] };
  const ACT_POSES = { CROUCH, LAUNCH, AIR, LAND, LIE, LIE_F, SIT_FLOOR, KNEEL, BOW, WINDUP, RECOIL, LEANBACK, STUMBLE, DANCE_A, DANCE_B, SNEAK, TIPTOE, TIRED, MARCH, RUN };

  // Gaits. stride = step length factor (walk = 1), p = share of the cycle a foot is planted (< 0.5 gives a flight
  // phase), lift = swing height, bob = body bounce, hop = both feet leave the floor together by that height.
  // The planted foot moves backward at exactly the body speed (no sliding), the same rule as the walk cycle.
  const GAITS = {
    walk: null,
    run: { stride: 1.7, vref: 150, max: 2.3, lift: 13, p: 0.34, bob: 3.2, lean: 6, kick: 0.5, arms: 'pump', pose: RUN },
    sneak: { stride: 0.62, vref: 60, max: 1, lift: 9, p: 0.62, bob: 1.2, pose: SNEAK },
    tiptoe: { stride: 0.5, vref: 50, max: 0.9, lift: 6, p: 0.55, bob: 1.2, heel: 4, pose: TIPTOE },
    tired: { stride: 0.72, vref: 60, max: 1.1, lift: 3, p: 0.6, bob: 2.6, arms: 'hang', pose: TIRED },
    limp: { stride: 0.8, vref: 70, max: 1.2, lift: 6, p: 0.5, bob: 0, limp: 4.5, arms: 'hang', pose: TIRED },
    march: { stride: 1, vref: 110, max: 1.4, lift: 20, p: 0.5, bob: 1.4, knee: 18, arms: 'straight', pose: MARCH },
    hop: { stride: 0.9, vref: 100, max: 1.6, lift: 13, p: 0.4, bob: 0, together: true, pose: REST },
    skip: { stride: 1.2, vref: 120, max: 2, lift: 15, p: 0.42, bob: 7, kick: 0.4, arms: 'swing', pose: REST },
  };
  const GAIT_NAMES = Object.keys(GAITS);
  const GAIT_VERBS = ['run', 'sneak', 'tiptoe', 'limp', 'march', 'hop', 'skip', 'trudge'];
  const gaitOfVerb = v => (v === 'trudge' ? 'tired' : GAIT_VERBS.includes(v) ? v : '');
  // Walk segment with a gait: same velocity-integrated phase as walkSeg, stride from the gait, s = the figure scale
  function walkSegG(u, a, b, x0, x1, s, ease, gait) {
    const G = GAITS[gait];
    if (!G) return walkSeg(u, a, b, x0, x1, s, ease);
    const ez = ease || E.soft;
    const k = ez(seg(u, a, b));
    const x = lerp(x0, x1, k);
    const d = Math.abs(x - x0), D = Math.abs(x1 - x0);
    const Cstep = STRIDE * 2 * (s || FS), h = 0.004;
    const strideAt = t => G.stride * clamp((D * (ez(seg(t + h, a, b)) - ez(seg(t - h, a, b))) / (2 * h)) / G.vref, 1, G.max / G.stride);
    const t1 = clamp(u, a, b);
    let ph = 0;
    if (D > 0 && t1 > a) {
      const n = 24;
      let kp = 0;
      for (let i = 1; i <= n; i++) {
        const kk = ez(seg(a + (t1 - a) * (i / n), a, b));
        ph += (D * (kk - kp)) / (Cstep * strideAt(a + (t1 - a) * ((i - 0.5) / n)));
        kp = kk;
      }
    }
    const amp = Math.min(E.sm(seg(d, 0, 9)), E.sm(seg(D - d, 0, 9)));
    return { x, ph, amp, k, stride: strideAt(t1), dir: Math.sign(x1 - x0) || 1, gait };
  }
  // Foot position in a gait cycle: planted for share p (moving back at body speed), then a lifted swing
  function footG(ph, D, p, lift, heel, kick) {
    const f = ((ph % 1) + 1) % 1;
    if (f < p) return [lerp(D * p, -D * p, f / p), -(heel || 0)];
    const k = (f - p) / (1 - p);
    const up = Math.sin(Math.PI * k);
    // kick: the heel flicks up behind after toe-off and the foot reaches forward before it lands (running)
    const kx = kick ? D * kick * (-Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) * 1.4 + Math.sin(Math.PI * k) * k * 0.9) : 0;
    const ky = kick ? Math.sin(Math.PI * Math.min(1, k * 1.5)) * lift * 0.6 : 0;
    return [lerp(-D * p, D * p, E.sm(k)) + kx, -(heel || 0) - up * lift - ky];
  }
  function gaitLegs(p, ws, sx, arms = true) {
    const G = GAITS[ws.gait];
    const amp = ws.amp;
    if (!G || amp <= 0.005) return p;
    const ph = ws.dir * sx < 0 ? -ws.ph : ws.ph;
    const D = STRIDE * ws.stride;
    const r = Object.assign({}, p);
    const hx = p.hip[0];
    const a = footG(ph, D, G.p, G.lift, G.heel, G.kick);
    const b = G.together ? [a[0] - 5, a[1]] : footG(ph + 0.5, D, G.p, G.lift, G.heel, G.kick);
    r.fF = L2(p.fF, [hx + 3 + a[0], -2.5 + a[1]], amp);
    r.fB = L2(p.fB, [hx - 2 + b[0], -2.5 + b[1]], amp);
    const kh = G.knee ? -32 - G.knee * Math.max(0, -a[1]) / G.lift : -32;
    r.kF = [hx + 24, kh];
    r.kB = [hx + 22, G.knee ? -32 - G.knee * Math.max(0, -b[1]) / G.lift : -32];
    const f = ((ph % 1) + 1) % 1;
    let up = (1 - Math.abs(Math.cos(ph * TAU))) * G.bob;
    if (G.together) up = Math.max(0, -a[1]) - 0; // both feet leave together: the body rises with them
    let dip = 0;
    if (G.limp) dip = f >= 0.5 && f < 0.5 + G.p ? Math.sin((Math.PI * (f - 0.5)) / G.p) * G.limp : 0; // weight on the bad leg
    const dy = (-up + dip + 1.2) * amp;
    const lean = (G.lean || 0) * amp;
    r.hip = [p.hip[0], p.hip[1] + dy];
    r.chest = [p.chest[0] + lean, p.chest[1] + dy];
    r.head = [p.head[0] + lean * 1.2, p.head[1] + dy + dip * 0.4 * amp];
    const sw = Math.sin(ph * TAU) * amp;
    if (!arms) {
      r.hF = [p.hF[0] + lean, p.hF[1] + dy];
      r.hB = [p.hB[0] + lean, p.hB[1] + dy];
    } else if (G.arms === 'pump') {
      // bent arms pumping on an arc: forward and up, back and down, elbows behind
      r.hF = [r.chest[0] + 4 - sw * 16, r.chest[1] + 24 + sw * 9];
      r.hB = [r.chest[0] + 2 + sw * 16, r.chest[1] + 24 - sw * 9];
      r.ef = -1; r.eb = -1;
    } else if (G.arms === 'straight' || G.arms === 'swing') {
      const A = G.arms === 'straight' ? 19 : 14;
      r.hF = [r.chest[0] - sw * A + 3, r.chest[1] + 38 - Math.abs(sw) * 6];
      r.hB = [r.chest[0] + sw * A + 1, r.chest[1] + 38 - Math.abs(sw) * 6];
    } else if (G.arms === 'hang') {
      r.hF = [p.hF[0] - sw * 3, p.hF[1] + dy];
      r.hB = [p.hB[0] + sw * 3, p.hB[1] + dy];
    } else {
      r.hF = [p.hF[0], p.hF[1] + dy];
      r.hB = [p.hB[0], p.hB[1] + dy];
    }
    return r;
  }

  // Film walk (DSL scenes in the film style): the classic cycle of contact, down, passing and up for every step. The
  // planted foot still moves back at exactly the body speed (no sliding); the heel peels off before the swing and the
  // foot lands toe-up; the body sinks after each contact and rises on the push-off; the shoulders counter-rotate
  // against the hips (p.tw); arms swing from the shoulder on an arc, further forward than back.
  const FILM_STEP = 1.4;
  const STEP_Y = [[0, 0], [0.16, 1], [0.5, -0.3], [0.78, -1], [1, 0]]; // per step: + = lower (contact, down, passing, up)
  function cycKeys(keys, f) {
    for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (f <= b[0]) return lerp(a[1], b[1], E.sm((f - a[0]) / (b[0] - a[0]))); }
    return keys[keys.length - 1][1];
  }
  function filmFoot(ph, S, lift) {
    const f = ((ph % 1) + 1) % 1;
    if (f < 0.5) {
      const peel = E.sm(seg(f, 0.34, 0.5)), land = 1 - E.sm(seg(f, 0, 0.12));
      const ang = peel * 0.6 - land * 0.3; // > 0 heel up (toe down), < 0 toe up
      return [lerp(S / 2, -S / 2, f / 0.5) + peel * 2, -Math.max(0, Math.sin(ang)) * 6.5, ang];
    }
    const k = (f - 0.5) / 0.5, k2 = k * k, k3 = k2 * k;
    // Hermite with both end tangents at the stance speed: the foot leaves and lands moving like a planted foot
    const x = (2 * k3 - 3 * k2 + 1) * (-S / 2 + 2) + (-2 * k3 + 3 * k2) * (S / 2) - S * (2 * k3 - 3 * k2 + k);
    const up = Math.sin(Math.PI * Math.pow(k, 0.8));
    const y = -Math.max(up * up * lift, 3.6 * (1 - E.sm(seg(k, 0, 0.3))));
    const ang = k < 0.5 ? lerp(0.6, 0, E.sm(k / 0.5)) : lerp(0, -0.3, E.sm((k - 0.5) / 0.5));
    return [x, y, ang];
  }
  function filmWalk(p, ws, sx, arms = true) {
    const amp = ws.amp;
    if (!ws || amp <= 0.005) return p;
    // longer steps at a slower cadence than the stick walk (same distance per cycle, so the planted foot stays put)
    const ph = (ws.dir * sx < 0 ? -ws.ph : ws.ph) / FILM_STEP;
    const st = ws.stride || 1;
    const S = STRIDE * st * FILM_STEP;
    const r = Object.assign({}, p);
    const hx = p.hip[0];
    const a = filmFoot(ph, S, 8 + 2 * (st - 1)), b = filmFoot(ph + 0.5, S, 8 + 2 * (st - 1));
    r.fF = L2(p.fF, [hx + 3 + a[0], -2.5 + a[1]], amp);
    r.fB = L2(p.fB, [hx - 2 + b[0], -2.5 + b[1]], amp);
    r.aF = a[2] * amp; r.aB = b[2] * amp;
    r.kF = [hx + 24, -32];
    r.kB = [hx + 22, -32];
    const s2 = (((ph * 2) % 1) + 1) % 1;
    const y = cycKeys(STEP_Y, s2);
    const bob = y * (1.9 + 0.8 * (st - 1)) * amp;
    const lean = (2.2 + 1.2 * (st - 1)) * amp + Math.max(0, y) * 0.8 * amp;
    r.hip = [p.hip[0], p.hip[1] + bob + 1 * amp];
    r.chest = [p.chest[0] + lean, p.chest[1] + bob * 0.92 + 1 * amp];
    r.head = [p.head[0] + lean * 1.35, p.head[1] + bob * 0.85 + 1 * amp];
    const c = Math.cos(ph * TAU);
    r.tw = -c * 2.4 * amp;
    if (arms) {
      const sw = -c * 0.42 * Math.min(1.5, st);
      const th = (sw > 0 ? sw * 1.2 : sw * 0.8) * amp;
      const thB = (-sw > 0 ? -sw * 1.2 : -sw * 0.8) * amp;
      const sh = [r.chest[0], r.chest[1] + 1];
      r.hF = [sh[0] + 3 + Math.sin(th) * 39, sh[1] + Math.cos(th) * 39];
      r.hB = [sh[0] + 1 + Math.sin(thB) * 39, sh[1] + Math.cos(thB) * 39];
      r.hang = 0;
    } else {
      r.hF = [p.hF[0] + lean, p.hF[1] + bob];
      r.hB = [p.hB[0] + lean, p.hB[1] + bob];
    }
    return r;
  }

  // Two-person interactions: the partner reacts symmetrically. gap = distance between the two actors' x while they
  // act (scaled by their sizes); both step toward the midpoint first, then face each other.
  const INTERACT = {
    handshake: { gap: 46 }, hug: { gap: 24 }, 'high-five': { gap: 48 }, bow: { gap: 92 }, push: { gap: 34 }, pull: { gap: 44 },
    dance: { gap: 60 }, 'wave-at': { gap: 0 }, talk: { gap: 0 },
  };
  const INTERACT_VERBS = Object.keys(INTERACT);
  const PUSH_D = 34, PULL_D = 28;
  // alignPair(kind, xa, xb, sa, sb) -> { xa, xb, dir, gap, mid }: where two actors stand for an interaction
  function alignPair(kind, xa, xb, sa, sb) {
    const I = INTERACT[kind];
    const dir = xb >= xa ? 1 : -1;
    if (!I || !I.gap) return { xa, xb, dir, gap: Math.abs(xb - xa), mid: (xa + xb) / 2 };
    const gap = I.gap * ((sa || 1) + (sb || 1)) / 2;
    if (Math.abs(Math.abs(xb - xa) - gap) <= 2) return { xa, xb, dir, gap: Math.abs(xb - xa), mid: (xa + xb) / 2 };
    const mid = (xa + xb) / 2;
    return { xa: mid - (dir * gap) / 2, xb: mid + (dir * gap) / 2, dir, gap, mid };
  }

  // ---------- Effects: procedural particles, pure functions of time (seek and export stay exact) ----------
  // Weather (rain, snow, wind, fog, and confetti without an anchor) fills the screen; the others sit at an anchor
  // point in the world. Emote marks (sweat, anger-vein, question, exclamation, zzz, hearts) sit beside a head.
  const FX_SCREEN = ['rain', 'snow', 'wind', 'fog'];
  const FX_LOCAL = ['smoke', 'steam', 'sparkle', 'confetti', 'dust', 'fire', 'bubbles'];
  const FX_EMOTES = ['hearts', 'zzz', 'sweat', 'anger-vein', 'question', 'exclamation'];
  const FX_KINDS = FX_SCREEN.concat(FX_LOCAL, FX_EMOTES);
  const CONFETTI = ['#f87171', '#fbbf24', '#4ade80', '#60a5fa', '#a78bfa', '#f472b6'];
  // Local effects at (x, y) canvas units (up is negative), age = seconds since the effect started, k = fade 0..1
  function drawFxLocal(g, kind, x, y, T, age, k, amt, pal, sx) {
    if (k <= 0.01) return;
    const n = n0 => Math.max(1, Math.round(n0 * clamp(amt, 0.2, 4)));
    g.save();
    g.globalAlpha *= k;
    if (kind === 'smoke') {
      const N = n(7), per = 2.8;
      for (let i = 0; i < N; i++) {
        const a = age - (i * per) / N;
        if (a < 0) continue;
        const ph = (a / per) % 1;
        const px = x + NOISE(i * 3.1, T * 0.35) * 10 * ph + ph * 10, py = y - ph * 74;
        g.globalAlpha = k * 0.42 * (1 - ph) * Math.min(1, ph * 6);
        circle(g, px, py, 4 + ph * 13);
        g.fillStyle = mixColor(pal.muted, pal.paper, 0.7, '#a3a3a3');
        g.fill();
      }
    } else if (kind === 'steam') {
      const N = n(3);
      for (let i = 0; i < N; i++) {
        const ph = (age * 0.5 + i / N) % 1;
        const bx = x + (i - (N - 1) / 2) * 6, by = y - 3 - ph * 22;
        const pts = [];
        for (let j = 0; j <= 8; j++) pts.push([bx + Math.sin(j * 0.8 + T * 3 + i) * 2.4, by - j * 2]);
        g.globalAlpha = k * 0.75 * Math.sin(Math.PI * ph);
        strokePath(g, pts, 1.5, pal.muted);
      }
    } else if (kind === 'sparkle') {
      const N = n(7);
      for (let i = 0; i < N; i++) {
        const a = hash(i * 9.7) * TAU, r = 8 + hash(i * 4.3) * 20;
        const tw = Math.max(0, Math.sin((T * 2.6 + hash(i * 2.1)) * TAU));
        if (tw <= 0.05) continue;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.7, s = 4.5 * tw;
        g.beginPath();
        g.moveTo(px, py - s); g.quadraticCurveTo(px, py, px + s, py); g.quadraticCurveTo(px, py, px, py + s);
        g.quadraticCurveTo(px, py, px - s, py); g.quadraticCurveTo(px, py, px, py - s);
        g.fillStyle = pal.butterHi; g.fill(); g.lineWidth = 0.8; g.strokeStyle = pal.amber; g.stroke();
      }
    } else if (kind === 'confetti') {
      const N = n(26), per = 2.4;
      for (let i = 0; i < N; i++) {
        const a = (age + hash(i * 1.3) * 0.25) % per;
        const vx = (hash(i * 3.7) - 0.5) * 150, vy = -(120 + hash(i * 5.1) * 120);
        const px = x + vx * a + Math.sin(a * 6 + i) * 4, py = y + vy * a + 130 * a * a;
        const flip = Math.cos(a * 9 + i);
        g.save();
        g.translate(px, py); g.rotate(a * 5 + i);
        g.globalAlpha = k * clamp(1 - a / per, 0, 1) * 1.4;
        g.fillStyle = CONFETTI[i % CONFETTI.length];
        g.fillRect(-2.2, -1.2 * flip, 4.4, 2.4 * flip);
        g.restore();
      }
    } else if (kind === 'dust') {
      const N = n(6), per = 1.2;
      for (let i = 0; i < N; i++) {
        const a = (age + (i * 0.11)) % per, ph = a / per;
        const side = i % 2 ? 1 : -1;
        g.globalAlpha = k * 0.4 * (1 - ph);
        circle(g, x + side * (4 + ph * 26 * (0.6 + hash(i) * 0.6)), y - 3 - ph * 7 * hash(i * 2.2), 3 + ph * 8);
        g.fillStyle = mixColor(pal.woodDk, pal.paper, 0.8, '#dccab0');
        g.fill();
      }
    } else if (kind === 'fire') {
      const lay = [['#f97316', 1], ['#fbbf24', 0.66], ['#fef3c7', 0.36]];
      const N = n(3);
      for (let j = 0; j < N; j++) {
        const ox = (j - (N - 1) / 2) * 7;
        for (const [col, s] of lay) {
          const h = (20 + NOISE(j * 5.3, T * 4) * 6) * s, w = 6 * s + 1;
          const sway = NOISE(j * 2.9 + 9, T * 3) * 3 * s;
          g.beginPath();
          g.moveTo(x + ox - w, y);
          g.quadraticCurveTo(x + ox - w * 1.1, y - h * 0.55, x + ox + sway, y - h);
          g.quadraticCurveTo(x + ox + w * 1.1, y - h * 0.55, x + ox + w, y);
          g.closePath();
          g.fillStyle = col; g.fill();
        }
      }
      for (let i = 0; i < n(6); i++) {
        const ph = (age * 0.8 + hash(i * 3.3)) % 1;
        g.globalAlpha = k * (1 - ph);
        circle(g, x + NOISE(i, T) * 8, y - 14 - ph * 40, 1.1);
        g.fillStyle = '#fb923c'; g.fill();
      }
    } else if (kind === 'bubbles') {
      const N = n(8);
      for (let i = 0; i < N; i++) {
        const ph = (age * 0.45 + hash(i * 6.1)) % 1;
        g.globalAlpha = k * Math.sin(Math.PI * ph) * 0.9;
        circle(g, x + Math.sin(T * 3 + i * 2) * 5 + (hash(i) - 0.5) * 20, y - ph * 60, 2 + hash(i * 7) * 3);
        g.lineWidth = 1; g.strokeStyle = pal.info; g.stroke();
      }
    } else drawEmote(g, kind, x, y, T, age, k, pal, sx || 1);
    g.restore();
  }
  // Manga emote marks next to a head at (hx, hy); sx = the way the actor faces
  function drawEmote(g, kind, hx, hy, T, age, k, pal, sx) {
    const pop = E.back(clamp(age / 0.35, 0, 1));
    if (kind === 'sweat') {
      const x = hx - sx * 10, y = hy - 4 + (age % 1.4) * 3;
      g.save(); g.translate(x, y); g.scale(pop, pop);
      g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(3.6, 1, 0, 3); g.quadraticCurveTo(-3.6, 1, 0, -5);
      g.fillStyle = '#bfdbfe'; g.fill(); g.lineWidth = 1.1; g.strokeStyle = '#3b82f6'; g.stroke();
      g.restore();
    } else if (kind === 'anger-vein') {
      const s = pop * (1 + 0.14 * Math.sin(T * 11));
      g.save(); g.translate(hx + sx * 9, hy - 11); g.scale(s, s);
      for (let i = 0; i < 4; i++) {
        g.save(); g.rotate((i * Math.PI) / 2 + 0.785);
        g.beginPath(); g.moveTo(1.4, -3.6); g.quadraticCurveTo(1.4, -1.4, 3.6, -1.4);
        g.lineWidth = 1.6; g.strokeStyle = '#dc2626'; g.stroke();
        g.restore();
      }
      g.restore();
    } else if (kind === 'question' || kind === 'exclamation') {
      const q = kind === 'question';
      const bob = q ? Math.sin(T * 4) * 1.5 : 0;
      g.save(); g.translate(hx + sx * 11, hy - 20 + bob); g.scale(pop, pop); g.rotate(q ? 0.15 * sx : 0);
      g.font = `800 16px ${C.sans}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.lineWidth = 3; g.strokeStyle = pal.paper; g.strokeText(q ? '?' : '!', 0, 0);
      g.fillStyle = q ? pal.accent : pal.redInk; g.fillText(q ? '?' : '!', 0, 0);
      if (!q) for (const a of [-0.9, 0.9]) ln(g, Math.sin(a) * 8, -14 + Math.cos(a) * 2, Math.sin(a) * 11, -17 + Math.cos(a) * 2, 1.2, pal.redInk);
      g.restore();
    } else if (kind === 'zzz') {
      for (let i = 0; i < 3; i++) {
        const ph = (age * 0.45 + i / 3) % 1;
        g.save();
        g.globalAlpha *= Math.sin(Math.PI * ph);
        g.font = `700 ${6 + ph * 7}px ${C.sans}`; g.fillStyle = pal.accent; g.textAlign = 'center';
        g.fillText('z', hx + sx * (7 + ph * 16), hy - 10 - ph * 24);
        g.restore();
      }
    } else if (kind === 'hearts') {
      for (let i = 0; i < 3; i++) {
        const ph = (age * 0.5 + i / 3) % 1;
        g.save();
        g.globalAlpha *= Math.sin(Math.PI * ph);
        heartPath(g, hx + sx * 6 + Math.sin(T * 3 + i * 2) * 4 + (i - 1) * 6, hy - 12 - ph * 26, 2.6 + ph * 1.6);
        g.fillStyle = HEART; g.fill();
        g.restore();
      }
    }
  }
  // Weather across the whole view (screen pixels): V = { cw, ch, gy } with gy = the ground line
  function drawFxScreen(g, kind, V, T, k, amt, pal) {
    if (k <= 0.01) return;
    const n = n0 => Math.max(1, Math.round(n0 * clamp(amt, 0.2, 4)));
    const { cw, gy } = V;
    g.save();
    g.globalAlpha *= k;
    if (kind === 'rain') {
      g.strokeStyle = pal.dark ? 'rgba(190,205,230,0.55)' : 'rgba(110,140,180,0.55)';
      g.lineWidth = 1.2; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0, N = n(120); i < N; i++) {
        const ph = (T * (1.4 + hash(i * 2.3) * 0.6) + hash(i * 3.1)) % 1;
        const y = -20 + ph * (gy + 24), x = hash(i * 1.7) * (cw + 80) - 40 - ph * 30;
        const L = 9 + hash(i * 4.4) * 8;
        g.moveTo(x, y); g.lineTo(x - L * 0.18, y + L);
      }
      g.stroke();
      g.lineWidth = 1;
      for (let i = 0, N = n(28); i < N; i++) {
        const ph = (T * 2.1 + hash(i * 5.7)) % 1;
        g.globalAlpha = k * (1 - ph) * 0.6;
        g.beginPath(); g.ellipse(hash(i * 8.1) * cw, gy + 2 + hash(i * 2.9) * 10, 1 + ph * 6, 0.5 + ph * 1.6, 0, 0, TAU); g.stroke();
      }
    } else if (kind === 'snow') {
      for (let i = 0, N = n(80); i < N; i++) {
        const ph = (T * (0.09 + hash(i * 2.3) * 0.08) + hash(i * 3.1)) % 1;
        const y = -10 + ph * (gy + 16), x = ((hash(i * 1.7) * (cw + 60) + NOISE(i * 0.7, T * 0.3) * 26 + T * 6) % (cw + 60)) - 30;
        circle(g, x, y, 1.2 + hash(i * 6.6) * 1.9);
        g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill();
        g.lineWidth = 0.6; g.strokeStyle = 'rgba(110,130,165,0.45)'; g.stroke();
      }
    } else if (kind === 'wind') {
      g.strokeStyle = pal.dark ? 'rgba(220,225,235,0.55)' : 'rgba(90,100,120,0.45)';
      g.lineWidth = 1.3;
      for (let i = 0, N = n(8); i < N; i++) {
        const ph = (T * (0.5 + hash(i * 3.3) * 0.4) + hash(i * 1.9)) % 1;
        const x = -140 + ph * (cw + 280), y = 20 + hash(i * 7.1) * gy * 0.85;
        g.globalAlpha = k * Math.sin(Math.PI * ph);
        g.beginPath(); g.moveTo(x - 70, y);
        g.bezierCurveTo(x - 35, y - 5, x - 10, y + 5, x + 10, y - 2);
        g.arc(x + 10, y - 7, 5, Math.PI / 2, -Math.PI * 0.9, true);
        g.stroke();
        const lx = x - 30 + Math.sin(T * 6 + i) * 6, ly = y + 14 + Math.sin(T * 4 + i) * 6;
        g.save(); g.translate(lx, ly); g.rotate(T * 5 + i);
        g.beginPath(); g.ellipse(0, 0, 3.4, 1.6, 0, 0, TAU); g.fillStyle = '#86b58f'; g.fill();
        g.restore();
      }
    } else if (kind === 'fog') {
      for (let i = 0, N = n(6); i < N; i++) {
        const span = cw + 400;
        const x = ((hash(i * 2.7) * span + T * (6 + hash(i) * 10)) % span) - 200;
        const y = gy - 10 - hash(i * 4.1) * gy * 0.45;
        const rx = 150 + hash(i * 3.9) * 110, ry = 34 + hash(i * 5.3) * 26;
        const gr = g.createRadialGradient(x, y, 0, x, y, rx);
        const c0 = pal.dark ? '200,210,225' : '255,255,255';
        gr.addColorStop(0, `rgba(${c0},0.42)`); gr.addColorStop(1, `rgba(${c0},0)`);
        g.fillStyle = gr;
        g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
        g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill();
        g.restore();
      }
    } else if (kind === 'confetti') {
      for (let i = 0, N = n(70); i < N; i++) {
        const ph = (T * (0.16 + hash(i * 2.3) * 0.1) + hash(i * 3.1)) % 1;
        const x = hash(i * 1.7) * cw + Math.sin(T * 2 + i) * 12, y = -10 + ph * (gy + 10);
        g.save(); g.translate(x, y); g.rotate(T * 3 + i);
        g.fillStyle = CONFETTI[i % CONFETTI.length];
        g.fillRect(-3, -1.6 * Math.cos(T * 7 + i), 6, 3.2 * Math.cos(T * 7 + i));
        g.restore();
      }
    }
    g.restore();
  }

  // ---------- 6 Built-in Living Engineering Presets (Zero-Slip stick-scene Craft) ----------
  const PRESETS = {
    cache: {
      dur: 6.4, width: 460,
      label: 'Caching: first request misses cache, fetches from Postgres, warms cache shelf, second request hits in 2ms.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'desk', -172, 'Client', 'info');
        const hasCache = on && T > 3.55 && T < 6.15;
        drawProp(g, pal, 'shelf', -76, 'Cache', 'ok', { filled: hasCache, item: '#7' });
        drawProp(g, pal, 'db', 156, 'Postgres', 'accent', { active: on && T > 1.8 && T < 2.4 ? 1 : -1 });

        let x = -114, sx = 1, pose = REST, carrying = false;
        let ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.25, 1.85, -114, 114);
          const w2 = walkSeg(T, 2.35, 3.55, 114, -42);
          const w3 = walkSeg(T, 3.95, 4.55, -42, -114);
          if (T < 1.9) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.35) { x = 114; sx = 1; pose = mix(REST, REACH, Math.sin(seg(T, 1.9, 2.35) * Math.PI)); }
          else if (T < 3.55) { x = w2.x; sx = -1; ws = w2; pose = CARRY; carrying = true; }
          else if (T < 3.95) { x = -42; sx = -1; pose = mix(CARRY, REACH, seg(T, 3.55, 3.95)); }
          else if (T < 4.55) { x = w3.x; sx = -1; ws = w3; }
          else {
            x = -114; sx = 1;
            const cel = E.back(seg(T, 4.7, 5.2)) * (1 - E.soft(seg(T, 5.9, 6.4)));
            pose = mix(REST, CELEBRATE, clamp(cel, 0, 1));
          }
          if (ws) pose = applyWalk(pose, ws, sx, !carrying);
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.8, 2.0, 2.0));
        }
        pose = breathe(pose, t);
        const J = fig(g, pose, x, 0, {
          sx, wave: wk, wt, label: 'API',
          held: carrying ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, '#7', 'warn')) : null,
        });
        if (on && T > 0.35 && T < 1.75) {
          bubble(g, -76, -114, 'MISS · 48ms', Math.sin(seg(T, 0.35, 1.75) * Math.PI), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (on && T > 3.55 && T < 4.4) sparks(g, -76, -94, seg(T, 3.55, 4.4), 16, 6, pal.greenInk);
        if (on && T > 4.65 && T < 6.2) {
          const bk = Math.min(1, seg(T, 4.65, 4.95)) * (1 - seg(T, 5.95, 6.2));
          bubble(g, -76, -124, 'CACHE HIT · 2ms', bk, { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: -20 });
          tickBadge(g, -48, -104, seg(T, 4.7, 5.2) * (1 - seg(T, 5.95, 6.2)));
        }
      },
    },

    queue: {
      dur: 6.0, width: 460,
      label: 'Async outbox queue: API drops bursts into a buffer tray while a background worker robot drains them steadily.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const done = on ? Math.floor(seg(T, 1.2, 5.1) * 3) : 0;
        const queued = Math.max(1, 4 - done);
        drawProp(g, pal, 'queue', -22, `Outbox (${queued})`, 'warn', { count: queued });
        drawProp(g, pal, 'server', 158, 'Worker DB', 'ok');

        // Left producer tossing a paper plane into the outbox
        const toss = on ? E.soft(seg(T, 0.3, 0.85)) * (1 - E.soft(seg(T, 0.9, 1.4))) : pulse(t, 6.2, 1.4, 1.8) * 0.4;
        const pProd = breathe(mix(REST, POINT, toss), t);
        const jProd = fig(g, pProd, -148, 0, { sx: 1, wave: wk, wt, label: 'API' });
        if (on && T > 0.5 && T < 1.35) plane(g, jProd.w.handF, [-30, -68], seg(T, 0.5, 1.35), 42, 1.05);

        // Right robot worker walking smoothly between outbox & Worker DB
        let wx = 44, wsx = 1, wpose = REST, carry = false;
        let ws = null;
        if (on) {
          const w1 = walkSeg(T, 1.3, 2.7, 44, 118);
          const w2 = walkSeg(T, 3.1, 4.4, 118, 44);
          if (T < 1.3) { wx = 44; wsx = -1; wpose = mix(REST, REACH, E.soft(seg(T, 0.9, 1.3))); }
          else if (T < 2.7) { wx = w1.x; wsx = 1; ws = w1; wpose = CARRY; carry = true; }
          else if (T < 3.1) { wx = 118; wsx = 1; wpose = mix(CARRY, REACH, seg(T, 2.7, 3.1)); }
          else if (T < 4.4) { wx = w2.x; wsx = -1; ws = w2; }
          else {
            wx = 44; wsx = -1;
            wpose = mix(REST, CELEBRATE, E.back(seg(T, 4.5, 5.0)) * (1 - E.soft(seg(T, 5.5, 6.0))));
          }
          if (ws) wpose = applyWalk(wpose, ws, wsx, !carry);
        }
        wpose = breathe(wpose, t + 1.3);
        fig(g, wpose, wx, 0, {
          sx: wsx, ink: '#d97757', far: '#e2b29e', label: 'Worker', labelColor: '#d97757',
          bot: { col: '#d97757', dark: pal.ink, glow: on ? 0.9 : 0.35, blink: pulse(t, 4.3, 1.2, 0.14) > 0.5, happy: on && T > 4.5 },
          held: carry ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, 'job', 'warn')) : null,
        });

        if (on && T > 2.8 && T < 4.2) {
          tickBadge(g, 158, -104, seg(T, 2.8, 3.3) * (1 - seg(T, 3.9, 4.2)));
          sparks(g, 158, -104, seg(T, 2.8, 3.5), 14, 5, pal.greenInk);
        }
        if (on && T > 4.6 && T < 5.9) {
          bubble(g, 44, -124, 'zero drops!', Math.sin(seg(T, 4.6, 5.9) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 0 });
        }
      },
    },

    'binary-search': {
      dur: 6.2, width: 460,
      label: 'Binary search: inspect midpoint 12, discard left half in one step, find target 23 in O(log n).',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const vals = [2, 5, 8, 12, 16, 23, 38];
        const cellW = 46, startX = -((vals.length - 1) * cellW) / 2;
        const dimLeft = on && T > 2.25 && T < 5.95;
        const found = on && T > 4.05 && T < 5.95;

        vals.forEach((v, i) => {
          const cx = startX + i * cellW;
          const isMid = on && T > 0.7 && T < 2.25 && i === 3;
          const isHit = found && i === 5;
          const isDim = dimLeft && i <= 3;
          g.save();
          if (isDim) g.globalAlpha = 0.28;
          rr(g, cx - 19, -158, 38, 34, 6);
          inkFill(g, isHit ? pal.green : isMid ? pal.butter : pal.paper, isHit || isMid ? 2 : 1.4, isHit ? pal.greenInk : pal.ink);
          g.font = MONO(12.5);
          g.fillStyle = isHit ? pal.greenInk : isMid ? pal.umber : pal.ink;
          g.textAlign = 'center';
          g.fillText(String(v), cx, -137);
          g.font = MONO(8.5);
          g.fillStyle = pal.muted;
          g.fillText(String(i), cx, -112);
          g.restore();
        });
        pill(g, 0, -176, 'target = 23', pal.accentSoft, pal.accent, 9.5);

        let x = -40, sx = 1, pose = REST, ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.2, 1.1, -40, startX + 3 * cellW);
          const w2 = walkSeg(T, 2.35, 3.65, startX + 3 * cellW, startX + 5 * cellW);
          const w3 = walkSeg(T, 5.2, 6.1, startX + 5 * cellW, -40);
          if (T < 1.1) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.35) { x = startX + 3 * cellW; sx = 1; pose = mix(REST, CHIN, E.soft(seg(T, 1.1, 1.55))); }
          else if (T < 3.65) { x = w2.x; sx = 1; ws = w2; }
          else if (T < 5.2) {
            x = startX + 5 * cellW; sx = 1;
            const cel = E.back(seg(T, 4.0, 4.45)) * (1 - E.soft(seg(T, 4.95, 5.2)));
            pose = mix(POINT, CELEBRATE, clamp(cel, 0, 1));
          } else { x = w3.x; sx = -1; ws = w3; }
          if (ws) pose = applyWalk(pose, ws, sx, true);
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.4, 1.8, 1.8));
        }
        pose = breathe(pose, t);
        fig(g, pose, x, 0, { sx, wave: wk, wt, label: 'Search' });

        if (on && T > 1.2 && T < 2.35) {
          bubble(g, startX + 3 * cellW + 46, -104, '12 < 23 → right', Math.sin(seg(T, 1.2, 2.35) * Math.PI), { fill: pal.butterSoft, stroke: pal.amber, ink: pal.umber, tail: -28 });
        }
        if (found) {
          tickBadge(g, startX + 5 * cellW + 18, -158, seg(T, 4.05, 4.5));
          sparks(g, startX + 5 * cellW, -158, seg(T, 4.05, 4.85), 18, 6, pal.greenInk);
        }
      },
    },

    'ci-pipeline': {
      dur: 6.2, width: 460,
      label: 'CI/CD pipeline: developer pushes commit through Build, Test, and Deploy stages to production.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'desk', -164, 'Dev', 'info');
        const stages = [
          { x: -34, name: 'Build', done: on && T > 2.25 && T < 6.0 },
          { x: 64,  name: 'Test',  done: on && T > 3.55 && T < 6.0 },
          { x: 162, name: 'Prod',  done: on && T > 4.75 && T < 6.0 },
        ];
        stages.forEach((st, i) => {
          rr(g, st.x - 32, -88, 64, 54, 6);
          inkFill(g, st.done ? pal.green : pal.paper, 1.7, st.done ? pal.greenInk : pal.ink);
          ln(g, st.x - 24, -34, st.x - 24, 0, 2);
          ln(g, st.x + 24, -34, st.x + 24, 0, 2);
          text(g, st.name, st.x, -57, 11, st.done ? pal.greenInk : pal.ink);
          if (st.done) tickBadge(g, st.x + 24, -88, seg(T, 2.25 + i * 1.25, 2.75 + i * 1.25), 8);
          if (i < stages.length - 1) {
            arrow(g, [[st.x + 35, -61], [stages[i + 1].x - 35, -61]], { lw: 1.7, col: st.done ? pal.greenInk : pal.muted, head: 6 });
          }
        });

        const typing = on && T > 0.15 && T < 1.25;
        let pose = REST;
        if (typing) {
          pose = Math.sin(t * 24) > 0 ? TYPE_A : TYPE_B;
          floatText(g, '{ }', -154, -82, seg(T, 0.25, 1.15), pal.accent, 11);
        } else if (on && T >= 1.25 && T < 1.9) {
          pose = mix(REST, POINT, Math.sin(seg(T, 1.25, 1.9) * Math.PI));
        } else if (on && T > 4.8) {
          pose = mix(REST, CELEBRATE, E.back(seg(T, 4.8, 5.25)) * (1 - E.soft(seg(T, 5.8, 6.2))));
        } else {
          pose = mix(REST, CHIN, pulse(t, 5.5, 1.5, 1.6));
        }
        pose = breathe(pose, t);
        const jDev = fig(g, pose, -122, 0, { sx: -1, wave: wk, wt, label: 'Push' });

        if (on && T > 1.3 && T < 2.25) plane(g, [-130, -82], [-34, -88], seg(T, 1.3, 2.25), 40, 1.05);
        if (on && T > 2.3 && T < 3.55) plane(g, [-34, -88], [64, -88], seg(T, 2.3, 3.55), 32, 1.0);
        if (on && T > 3.6 && T < 4.75) plane(g, [64, -88], [162, -88], seg(T, 3.6, 4.75), 32, 1.0);
        if (on && T > 4.85 && T < 6.0) {
          sparks(g, 162, -104, seg(T, 4.85, 5.65), 18, 6, pal.greenInk);
          bubble(g, 142, -118, 'v0.2 LIVE!', Math.sin(seg(T, 4.85, 6.0) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 14 });
        }
      },
    },

    'auth-cookie': {
      dur: 6.4, width: 460,
      label: 'Session auth: client is refused 401 at the gate, logs in to receive a cookie, and the gate lifts open.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        drawProp(g, pal, 'server', -164, 'Auth', 'info');
        const gateOpen = on && T > 4.4 && T < 6.2;
        drawProp(g, pal, 'gate', 96, gateOpen ? '200 OK' : 'API Gate', gateOpen ? 'ok' : 'bad', { open: gateOpen });

        let x = -46, sx = 1, pose = REST, hasCookie = false, ws = null;
        if (on) {
          const w1 = walkSeg(T, 0.2, 1.2, -46, 54);
          const w2 = walkSeg(T, 2.0, 3.05, 54, -120);
          const w3 = walkSeg(T, 3.45, 4.45, -120, 54);
          const w4 = walkSeg(T, 4.65, 5.55, 54, 156);
          const w5 = walkSeg(T, 5.6, 6.35, 156, -46);
          if (T < 1.2) { x = w1.x; sx = 1; ws = w1; }
          else if (T < 2.0) { x = 54; sx = 1; pose = mix(REST, SHRUG, Math.sin(seg(T, 1.2, 2.0) * Math.PI)); }
          else if (T < 3.05) { x = w2.x; sx = -1; ws = w2; }
          else if (T < 3.45) { x = -120; sx = -1; pose = mix(REST, REACH, Math.sin(seg(T, 3.05, 3.45) * Math.PI)); hasCookie = T > 3.25; }
          else if (T < 4.45) { x = w3.x; sx = 1; ws = w3; pose = CARRY; hasCookie = true; }
          else if (T < 5.55) { x = w4.x; sx = 1; ws = w4; pose = CARRY; hasCookie = true; }
          else { x = w5.x; sx = -1; ws = w5; }
          if (ws) pose = applyWalk(pose, ws, sx, !hasCookie);
        }
        pose = breathe(pose, t);
        fig(g, pose, x, 0, {
          sx, wave: wk, wt, label: 'Client',
          held: hasCookie ? (gg, JJ) => held(gg, JJ, hF => drawItemCard(gg, pal, hF[0], hF[1] - 4, 'sid', 'warn')) : null,
        });

        if (on && T > 1.25 && T < 2.05) {
          bubble(g, 96, -114, '401 Denied', Math.sin(seg(T, 1.25, 2.05) * Math.PI), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (on && T > 4.45 && T < 5.8) {
          tickBadge(g, 96, -162, seg(T, 4.45, 4.9) * (1 - seg(T, 5.55, 5.8)));
        }
      },
    },

    'retry-storm': {
      dur: 6.2, width: 460,
      label: 'Circuit breaker: synchronized retries overload a server until the breaker lever trips and restores health.',
      draw(g, S) {
        const { C: pal, T, on, t, wave: wk, wt } = S;
        const tripped = on && T > 3.25 && T < 6.0;
        const hot = on && T > 0.45 && !tripped;
        drawProp(g, pal, 'server', 148, hot ? '503 Overload' : 'Order API', hot ? 'bad' : 'ok', { hot });
        const pull = tripped ? E.out3(seg(T, 3.05, 3.5)) : 0;
        drawProp(g, pal, 'lever', -8, 'Breaker', tripped ? 'ok' : 'warn', { pull });

        // Left retry clients firing planes while hot
        [-168, -116].forEach((cx, idx) => {
          const p = breathe(hot ? mix(REST, POINT, 0.5 + 0.5 * Math.sin(t * 14 + idx * 2)) : REST, t + idx);
          fig(g, p, cx, 0, { sx: 1, ink: idx === 1 ? pal.muted : pal.ink, label: idx === 0 ? 'Clients' : '' });
          if (hot) {
            const pk = ((T * 1.45 + idx * 0.45) % 1);
            plane(g, [cx + 22, -82], [122, -62], pk, 24, 0.9);
          }
        });

        // SRE engineer pulls the circuit breaker lever
        let ex = 58, esx = -1, epose = REST, ws = null;
        if (on) {
          const w1 = walkSeg(T, 2.0, 2.9, 58, 22);
          const w2 = walkSeg(T, 4.9, 5.9, 22, 58);
          if (T < 2.0) { ex = 58; esx = 1; epose = mix(REST, CHIN, E.soft(seg(T, 0.6, 1.4))); }
          else if (T < 2.9) { ex = w1.x; esx = -1; ws = w1; }
          else if (T < 3.65) { ex = 22; esx = -1; epose = mix(REST, REACH, Math.sin(seg(T, 2.9, 3.65) * Math.PI)); }
          else if (T < 4.9) { ex = 22; esx = 1; epose = mix(REST, CELEBRATE, E.back(seg(T, 3.7, 4.2)) * (1 - E.soft(seg(T, 4.65, 4.9)))); }
          else { ex = w2.x; esx = 1; ws = w2; }
          if (ws) epose = applyWalk(epose, ws, esx, true);
        }
        epose = breathe(epose, t + 0.6);
        fig(g, epose, ex, 0, { sx: esx, wave: wk, wt, hat: true, label: 'SRE' });

        if (hot) {
          bubble(g, 148, -108, '503! retry storm', Math.min(1, seg(T, 0.55, 0.85)), { fill: pal.red, stroke: pal.redInk, ink: pal.redInk, tail: 0 });
        }
        if (tripped) {
          tickBadge(g, 148, -104, seg(T, 3.4, 3.9) * (1 - seg(T, 5.7, 6.0)));
          sparks(g, -8, -62, seg(T, 3.25, 4.05), 16, 6, pal.greenInk);
          bubble(g, -8, -114, 'backoff active', Math.sin(seg(T, 3.45, 5.85) * Math.PI), { fill: pal.green, stroke: pal.greenInk, ink: pal.greenInk, tail: 0 });
        }
      },
    },
  };

  // ---------- Declarative Choreography DSL: tokenizer, parser and line-numbered warnings ----------
  const ACTIONS = new Map(); // custom verbs from VZ.registerMotionAction: name -> { pose?, draw?, bubble? }
  // phone: hold the carried item (a phone) to the ear for the beat, easing in and out at its ends
  const PHONE = { hF: [-9, -104], ef: 1, head: [2, -116] };
  ACTIONS.set('phone', { bubble: false, pose: k => mix(REST, P(PHONE), E.sm(clamp(Math.min(k, 1 - k) * 8, 0, 1))) });
  const MOVE_VERBS = ['run', 'sneak', 'tiptoe', 'limp', 'march', 'hop', 'skip', 'trudge', 'jump', 'climb', 'fall', 'getup', 'kneel', 'lie', 'sit-floor'];
  const ACT_VERBS = ['handshake', 'hug', 'high-five', 'bow', 'push', 'pull', 'give', 'take', 'carry', 'dance', 'talk', 'nod', 'listen', 'cry', 'laugh'];
  const BUILTIN_VERBS = ['walk', 'grab', 'place', 'toss', 'point', 'reach', 'eat', 'type', 'say', 'think', 'shrug', 'celebrate', 'cheer', 'wave', 'sit', 'stand', 'tween', 'mount', 'ride', 'dismount', 'drive'].concat(MOVE_VERBS, ACT_VERBS);
  const VERB_ALIAS = { 'get-up': 'getup', 'highfive': 'high-five', 'high5': 'high-five', 'lie-down': 'lie', 'sitfloor': 'sit-floor', 'wave-at': 'wave', 'tip-toe': 'tiptoe', 'shake-hands': 'handshake' };
  const STATEFUL = new Set(['walk', 'grab', 'place', 'toss', 'tween', 'state', 'camera', 'sit', 'stand', 'receive', 'reach', 'eat', 'mount', 'ride', 'dismount', 'drive',
    'run', 'sneak', 'tiptoe', 'limp', 'march', 'hop', 'skip', 'trudge', 'jump', 'climb', 'fall', 'getup', 'kneel', 'lie', 'sit-floor',
    'handshake', 'hug', 'high-five', 'bow', 'push', 'pull', 'give', 'take', 'carry', 'face', 'fx', 'time', 'set', 'light', 'sfx']);
  const PREFIX_VERBS = ['tween', 'state', 'drive', 'ride', 'mount', 'dismount', 'face']; // "<verb> <id> ..." form
  // Scene directives: "<directive> ..." with a range ("1..4 : fx rain"), one time ("3.0 : set park") or no time (whole scene)
  const DIRECTIVES = ['fx', 'time', 'set', 'light', 'sfx'];
  const TIMES = ['day', 'dusk', 'night'];
  const CAMERA_MODES = ['follow', 'closeup', 'shake', 'dolly', 'letterbox'];
  const AUTO_LEN = { set: 1, time: 1.5, light: 0.3, sfx: 0, face: 0.35, camera: 0.8 }; // one-time beats last this long
  const PROP_VERBS = ['state', 'tween', 'drive'];
  const AIMED = new Set(['point', 'reach', 'grab', 'place', 'toss', 'type', 'eat']); // the hand goes to the target
  const STEPPING = new Set(['reach', 'grab', 'place', 'type', 'eat']);          // ...and the actor steps closer
  const ID_TARGET_VERBS = new Set(['mount', 'drive', 'dismount', 'sit', 'handshake', 'hug', 'high-five', 'bow', 'push', 'pull', 'give', 'take', 'dance', 'talk', 'climb', 'wave']); // "lan mount bike": bare id = target
  const VERB_WORDS = { fall: ['forward', 'back'], wave: ['back'], bow: ['back'], jump: ['flip'] }; // bare flag words a verb accepts
  const NO_BUBBLE = new Set(['grab', 'place', 'toss', 'tween', 'receive']);
  const EASES = { soft: E.soft, io: E.io, back: E.back, lin: E.lin, linear: E.lin, in: E.in, out: E.out, out3: E.out3, sm: E.sm };
  const TWEEN_KEYS = ['x', 'y', 'scale', 'opacity', 'rot', 'z'];
  const CAMERA_KEYS = ['zoom', 'x', 'y'];
  const ACTOR_ATTRS = ['label', 'tone', 'color', 'size', 'z', 'face', 'y', 'skin', 'look', 'build', 'hair', 'top', 'bottom'];
  const ACTOR_FLAGS = ['bot', 'hat'];
  const PROP_ATTRS = ['kind', 'label', 'tone', 'icon', 'src', 'color', 'w', 'h', 'z', 'y', 'face'];
  const STATE_KEYS = ['hot', 'busy', 'open', 'lit', 'count', 'filled', 'item', 'itemstate', 'card', 'off', 'active', 'pull', 'keep'];
  const NAME_KEYS = ['state', 'itemstate', 'gait', 'with', 'lipsync'];
  const KEYWORDS = ['dur', 'width', 'label', 'actor', 'prop', 'face', 'exaggerate', 'principles', 'time', 'vignette', 'typewriter', 'look', 'labels', 'set', 'fx', 'light', 'sfx', 'camera'];
  const NUM_RE = '-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
  const COORD = new RegExp(`^(${NUM_RE})(?:,(${NUM_RE}))?$`);
  const TIME = /^(\d+(?:\.\d+)?|\.\d+)\s*\.\.\s*(\d+(?:\.\d+)?|\.\d+)\s*:\s*(.*)$/;
  const TIME1 = /^(\d+(?:\.\d+)?|\.\d+)\s*:\s*(.*)$/; // one time: "3.0 : set park"
  const TOKEN = /([A-Za-z_][\w-]*)=(?:"([^"]*)"|'([^']*)'|(\S+))|"([^"]*)"|\(([^)]*)\)|(->)|(\S+)/g;

  // Optimal-string-alignment distance (a swapped pair of letters costs 1) for "did you mean" hints
  function editDistance(a, b) {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0)));
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }
  function suggest(word, candidates) {
    const w = String(word || '').toLowerCase();
    if (!w) return '';
    let best = '', bd = Infinity;
    for (const c of candidates) {
      const d = editDistance(w, String(c).toLowerCase());
      if (d < bd) { bd = d; best = c; }
    }
    const limit = Math.max(1, Math.round(w.length / 3)) + (w.length >= 7 ? 1 : 0);
    return bd > 0 && bd <= limit ? best : '';
  }
  function makeWarning(line, text, reason, hint) {
    const where = line > 0 ? `line ${line}: ` : '';
    return { line, text, reason, hint: hint || '', message: `${where}${text}: ${reason}${hint ? ` (did you mean "${hint}"?)` : ''}` };
  }

  // Put spaces around "->" outside double quotes so "walk->db" tokenizes like "walk -> db"
  function spaceArrows(str) {
    let out = '', quoted = false;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === '"') quoted = !quoted;
      if (!quoted && c === '-' && str[i + 1] === '>') { out += ' -> '; i++; continue; }
      out += c;
    }
    return out;
  }
  function tokenize(str) {
    const out = [];
    const re = new RegExp(TOKEN.source, 'g');
    let m;
    while ((m = re.exec(spaceArrows(str)))) {
      if (m[1]) out.push({ t: 'kv', k: m[1].toLowerCase(), v: m[2] ?? m[3] ?? m[4], quoted: m[2] != null || m[3] != null, raw: m[0] });
      else if (m[5] != null) out.push({ t: 'str', v: m[5], raw: m[0] });
      else if (m[6] != null) out.push({ t: 'paren', v: m[6], raw: m[0] });
      else if (m[7]) out.push({ t: 'arrow', raw: '->' });
      else out.push({ t: 'word', v: m[8], raw: m[0] });
    }
    return out;
  }
  const value = (v, quoted) => {
    if (quoted) return v;
    if (new RegExp(`^${NUM_RE}$`).test(v)) return parseFloat(v);
    if (/^(true|yes|on)$/i.test(v)) return true;
    if (/^(false|no|off)$/i.test(v)) return false;
    return v;
  };

  function knownKinds() {
    return Object.keys(SHAPES).concat(Object.keys(LEGACY_TOP), [...PROP_KINDS.keys()]);
  }

  // parseMotionDSL(text) -> { dur, width, label, actors, props, beats, warnings }
  // Never drops a line silently: every line it cannot use becomes a warning { line, text, reason, hint, message }.
  function parseMotionDSL(raw) {
    const out = { dur: 6, width: 460, label: '', actors: [], props: [], beats: [], warnings: [],
      face: 'simple', exaggerate: 1, principles: true, time: 'day', vignette: 0, typewriter: true };
    // look: and labels: are only set when a scene says so (the defaults follow principles: see compileDSLScene)
    const warn = (line, text, reason, hint) => out.warnings.push(makeWarning(line, text, reason, hint));
    const pending = [], loose = [];
    const declared = new Map();
    const declare = (rec, kind, n, line) => {
      if (declared.has(rec.id)) {
        warn(n, line, `duplicate id "${rec.id}" (first declared on line ${declared.get(rec.id).line}); this line replaces it`);
        const prev = declared.get(rec.id);
        const list = prev.kind === 'actor' ? out.actors : out.props;
        list.splice(list.indexOf(prev.rec), 1);
      }
      declared.set(rec.id, { kind, line: n, rec });
      (kind === 'actor' ? out.actors : out.props).push(rec);
    };
    const coordAfter = (toks, j, rec, n, line) => {
      const c = toks[j + 1];
      const mm = c && c.t === 'word' ? COORD.exec(c.v) : null;
      if (!mm) { warn(n, line, '"at" needs a number x or x,y (e.g. at -40.5 or at 120,60)'); return j; }
      rec.x = parseFloat(mm[1]);
      if (mm[2] != null) rec.y = Math.max(0, parseFloat(mm[2]));
      rec._at = true;
      return j + 1;
    };
    const checkTone = (tone, n, line) => {
      if (tone && !TONES.includes(tone)) warn(n, line, `unknown tone "${tone}"`, suggest(tone, TONES));
    };

    String(raw || '').split('\n').forEach((lineRaw, i) => {
      const n = i + 1;
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) return;
      let m;
      if ((m = line.match(/^dur\s*:\s*(.*)$/i))) {
        const v = parseFloat(m[1]);
        if (!Number.isFinite(v)) return warn(n, line, 'dur needs a number of seconds');
        out.dur = clamp(v, 1.5, 30);
        if (out.dur !== v) warn(n, line, `dur clamped to ${out.dur}s (allowed 1.5..30)`);
        return;
      }
      if ((m = line.match(/^width\s*:\s*(.*)$/i))) {
        const v = parseFloat(m[1]);
        if (!Number.isFinite(v)) return warn(n, line, 'width needs a number of world units');
        out.width = clamp(v, 260, 900);
        if (out.width !== v) warn(n, line, `width clamped to ${out.width} (allowed 260..900)`);
        return;
      }
      if ((m = line.match(/^label\s*:\s*(.+)$/i))) { out.label = m[1].replace(/^["']|["']$/g, '').trim(); return; }
      // Film headers: face: simple|none, exaggerate: 0..2, principles: on|off, time: day|dusk|night, vignette: 0..1,
      // typewriter: on|off
      if ((m = line.match(/^(face|exaggerate|principles|time|vignette|typewriter|look|labels)\s*:\s*(.*)$/i))) {
        const key = m[1].toLowerCase(), v = m[2].trim().toLowerCase();
        if (key === 'look') { if (/^[a-z][\w-]*$/.test(v)) out.look = v; else warn(n, line, 'look needs flat, stick or a registered look name'); }
        else if (key === 'labels') { if (/^(on|yes|true)$/.test(v)) out.labels = true; else if (/^(off|no|false)$/.test(v)) out.labels = false; else warn(n, line, 'labels needs on or off'); }
        else if (key === 'face') { if (v === 'none' || v === 'simple') out.face = v; else warn(n, line, 'face needs simple or none', suggest(v, ['simple', 'none'])); }
        else if (key === 'time') { if (TIMES.includes(v)) out.time = v; else warn(n, line, `time needs ${TIMES.join('|')}`, suggest(v, TIMES)); }
        else if (key === 'principles' || key === 'typewriter') {
          if (/^(on|yes|true)$/.test(v)) out[key] = true; else if (/^(off|no|false)$/.test(v)) out[key] = false; else warn(n, line, `${key} needs on or off`);
        } else {
          const num = parseFloat(v);
          const [lo, hi] = key === 'exaggerate' ? [0, 2] : [0, 1];
          if (!Number.isFinite(num)) warn(n, line, `${key} needs a number ${lo}..${hi}`);
          else { out[key] = clamp(num, lo, hi); if (out[key] !== num) warn(n, line, `${key} clamped to ${out[key]} (allowed ${lo}..${hi})`); }
        }
        return;
      }

      if ((m = line.match(/^actor\b\s*(.*)$/i))) {
        const toks = tokenize(m[1]);
        const idTok = toks.shift();
        if (!idTok || idTok.t !== 'word' || !/^[\w-]+$/.test(idTok.v)) return warn(n, line, 'actor needs an id, e.g. "actor dev at -150"');
        const a = { id: idTok.v, x: 0, y: 0, z: 0, label: idTok.v, tone: 'accent', bot: false, hat: false, color: '', size: 1, face: 1, line: n };
        for (let j = 0; j < toks.length; j++) {
          const tk = toks[j];
          const low = (tk.v || '').toLowerCase();
          if (tk.t === 'word' && low === 'at') { j = coordAfter(toks, j, a, n, line); continue; }
          if (tk.t === 'word' && ACTOR_FLAGS.includes(low)) { a[low] = true; continue; }
          if (tk.t === 'kv') {
            const v = value(tk.v, tk.quoted);
            if (tk.k === 'label') a.label = String(tk.v);
            else if (tk.k === 'tone') { a.tone = String(tk.v).toLowerCase(); checkTone(a.tone, n, line); }
            else if (tk.k === 'color') a.color = String(tk.v);
            else if (tk.k === 'size') {
              if (typeof v !== 'number') warn(n, line, 'size needs a number between 0.8 and 1.4');
              else { a.size = clamp(v, 0.8, 1.4); if (a.size !== v) warn(n, line, `size clamped to ${a.size} (allowed 0.8..1.4)`); }
            } else if (tk.k === 'z') {
              if (typeof v !== 'number') warn(n, line, 'z needs a depth lane number 0..2');
              else a.z = clamp(v, 0, 2);
            } else if (tk.k === 'y') a.y = typeof v === 'number' ? Math.max(0, v) : a.y;
            else if (tk.k === 'face') {
              // face= is the facing (left|right) or the face style (simple|none)
              const fv = String(tk.v).toLowerCase();
              if (fv === 'none' || fv === 'simple') a.faceStyle = fv;
              else a.face = /^(left|-1|l)$/i.test(fv) ? -1 : 1;
            } else if (tk.k === 'skin') a.skin = String(tk.v);
            else if (tk.k === 'look') a.look = String(tk.v).toLowerCase();
            else if (tk.k === 'build' || tk.k === 'hair') {
              const vv = String(tk.v).toLowerCase(), list = tk.k === 'build' ? Object.keys(FILM_BUILDS) : FILM_HAIR;
              if (list.includes(vv)) a[tk.k] = vv; else warn(n, line, `${tk.k} needs ${list.join('|')}`, suggest(vv, list));
            } else if (tk.k === 'top' || tk.k === 'bottom') {
              const vv = String(tk.v).toLowerCase();
              if (isHex6(vv) || FILM_COLORS[vv]) a[tk.k] = vv; else warn(n, line, `${tk.k} needs a colour name (${Object.keys(FILM_COLORS).join(', ')}) or #rrggbb`, suggest(vv, Object.keys(FILM_COLORS)));
            }
            else warn(n, line, `unknown actor attribute "${tk.k}"`, suggest(tk.k, ACTOR_ATTRS));
            continue;
          }
          warn(n, line, `unexpected "${tk.raw}" in actor line`, suggest(low, ACTOR_FLAGS.concat(['at'])));
        }
        if (!a._at) warn(n, line, 'missing "at x"; actor placed at 0');
        delete a._at;
        declare(a, 'actor', n, line);
        return;
      }

      if ((m = line.match(/^prop\b\s*(.*)$/i))) {
        const toks = tokenize(m[1]);
        const idTok = toks.shift();
        if (!idTok || idTok.t !== 'word' || !/^[\w-]+$/.test(idTok.v)) return warn(n, line, 'prop needs an id, e.g. "prop db kind=db at 150"');
        const p = { id: idTok.v, kind: 'box', x: 0, y: 0, z: 0, label: '', tone: 'info', icon: '', src: '', color: '', w: 0, h: 0, attrs: {}, state0: {}, line: n };
        const extra = [];
        for (let j = 0; j < toks.length; j++) {
          const tk = toks[j];
          const low = (tk.v || '').toLowerCase();
          if (tk.t === 'word' && low === 'at') { j = coordAfter(toks, j, p, n, line); continue; }
          if (tk.t === 'kv') {
            const v = value(tk.v, tk.quoted);
            if (tk.k === 'kind') p.kind = String(tk.v).toLowerCase();
            else if (tk.k === 'label') p.label = String(tk.v);
            else if (tk.k === 'tone') { p.tone = String(tk.v).toLowerCase(); checkTone(p.tone, n, line); }
            else if (tk.k === 'icon' || tk.k === 'src' || tk.k === 'color') p[tk.k] = String(tk.v);
            else if (tk.k === 'w' || tk.k === 'h') {
              if (typeof v !== 'number' || v <= 0) warn(n, line, `${tk.k} needs a positive number`);
              else p[tk.k] = clamp(v, 8, 400);
            } else if (tk.k === 'z') {
              if (typeof v !== 'number') warn(n, line, 'z needs a depth lane number 0..2');
              else p.z = clamp(v, 0, 2);
            } else if (tk.k === 'y') p.y = typeof v === 'number' ? Math.max(0, v) : p.y;
            else if (tk.k === 'face') p.face = /^(left|-1|l)$/i.test(String(tk.v)) ? -1 : 1;
            else { const vv = NAME_KEYS.includes(tk.k) ? String(tk.v) : v; p.attrs[tk.k] = vv; p.state0[tk.k] = vv; extra.push(tk.k); }
            continue;
          }
          if (tk.t === 'word' && /^[a-z][\w-]*$/i.test(low)) { p.state0[low] = true; extra.push(low); continue; }
          warn(n, line, `unexpected "${tk.raw}" in prop line`);
        }
        if (!p._at) warn(n, line, 'missing "at x"; prop placed at 0');
        delete p._at;
        if (isAssetKind(p.kind)) {
          // kind=pack:everyday/rice-cooker | everyday:rice-cooker | lucide:printer: draw that asset. Extra words are
          // state names, checked against the item once it loads (VZ.checkMotionAssets).
          p.kind = assetRef(p.kind);
          p.asset = p.kind;
          p.lineText = line;
          if (Object.prototype.hasOwnProperty.call(p.attrs, 'size')) {
            const v = p.attrs.size;
            if (typeof v !== 'number' || v <= 0) warn(n, line, 'size needs a positive number of world units');
            else p.size = clamp(v, 8, 400);
            delete p.attrs.size; delete p.state0.size;
          }
          declare(p, 'prop', n, line);
          return;
        }
        const builtIn = !!(SHAPES[p.kind] || LEGACY_TOP[p.kind]);
        if (!builtIn && !PROP_KINDS.has(p.kind)) warn(n, line, `unknown kind "${p.kind}"; drawn as a box (register it with VZ.registerMotionProp)`, suggest(p.kind, knownKinds()));
        if (builtIn && !PROP_KINDS.has(p.kind)) {
          for (const k of extra) if (!STATE_KEYS.includes(k)) warn(n, line, `unknown prop attribute "${k}"`, suggest(k, PROP_ATTRS.concat(STATE_KEYS)));
        }
        if (p.kind === 'image' && !p.src && !p.icon) warn(n, line, 'kind=image needs src="..." (a placeholder is shown)');
        declare(p, 'prop', n, line);
        return;
      }

      if ((m = line.match(TIME))) { pending.push({ n, line, t0: parseFloat(m[1]), t1: parseFloat(m[2]), body: m[3] }); return; }
      if ((m = line.match(TIME1))) { pending.push({ n, line, t0: parseFloat(m[1]), t1: null, once: true, body: m[2] }); return; }
      // a directive with no time applies to the whole scene: "set park time=night", "fx rain", "camera follow lan"
      const w0 = line.split(/\s+/)[0].toLowerCase();
      if (DIRECTIVES.includes(w0) || w0 === 'camera' || (w0 === 'face' && /^face\s+[\w-]+\s+[a-z]/i.test(line))) { pending.push({ n, line, t0: 0, t1: null, whole: true, body: line }); return; }
      loose.push({ n, line });
    });

    const ids = new Map();
    for (const a of out.actors) ids.set(a.id, 'actor');
    for (const p of out.props) ids.set(p.id, 'prop');
    const allIds = [...ids.keys()];

    for (const { n, line } of loose) {
      const first = line.split(/[\s:=]+/)[0];
      if (/^[\d.]/.test(line)) warn(n, line, 'a beat needs "start..end : who verb", e.g. "0.5..1.5 : dev walk -> db"');
      else if (ids.has(first)) warn(n, line, 'beat is missing its "start..end :" time range');
      else warn(n, line, 'unrecognised line', suggest(first, KEYWORDS));
    }

    // Scene directives (fx, time, set, light, sfx): each becomes a beat on a pseudo actor of that name
    const directive = (pb, hl, rest) => {
      const { n, line } = pb;
      const b = { t0: pb.t0, t1: pb.t1, actor: hl, action: hl, target: '', text: '', tone: 'accent', args: {}, line: n, lineText: line };
      const words = rest.filter(t => t.t === 'word');
      const extra = t => warn(n, line, `unexpected "${t.raw}" ignored`);
      if (hl === 'time') {
        const v = (words[0] && words[0].v || '').toLowerCase();
        if (!TIMES.includes(v)) { warn(n, line, `time needs ${TIMES.join('|')}`, suggest(v, TIMES)); return null; }
        b.args.mode = v;
        rest.filter(t => t !== words[0]).forEach(extra);
      } else if (hl === 'set') {
        if (!words[0]) { warn(n, line, 'set needs a set id, e.g. "set hanoi-old-quarter-street time=night"'); return null; }
        b.args.id = words[0].v.replace(/^set:/i, '');
        for (const t of rest) {
          if (t === words[0]) continue;
          if (t.t === 'kv' && t.k === 'time') {
            const v = String(t.v).toLowerCase();
            if (TIMES.includes(v)) b.args.time = v; else warn(n, line, `time needs ${TIMES.join('|')}`, suggest(v, TIMES));
          } else extra(t);
        }
      } else if (hl === 'light') {
        const id = words[0] && words[0].v;
        if (!id || ids.get(id) !== 'prop') { warn(n, line, id ? `unknown prop "${id}"` : 'light needs a prop id, e.g. "light lamp on"', suggest(id || '', out.props.map(p => p.id))); return null; }
        const v = (words[1] && words[1].v || 'on').toLowerCase();
        if (v !== 'on' && v !== 'off') { warn(n, line, 'light needs on or off', suggest(v, ['on', 'off'])); return null; }
        // a shortcut for "state <prop> lit on keep": the item's lit / on state SVG, and a glow at dusk and night
        return { t0: b.t0, t1: b.t1, actor: id, action: 'state', target: '', text: '', tone: 'accent', args: { lit: v === 'on', on: v === 'on', keep: true }, line: n, lineText: line, light: true };
      } else if (hl === 'sfx') {
        const st = rest.find(t => t.t === 'str') || words.find(t => !/^at$/i.test(t.v) && !COORD.test(t.v));
        if (!st) { warn(n, line, 'sfx needs a sound name or URL, e.g. sfx "door-knock" at 2.5'); return null; }
        b.args.src = st.v;
        for (let j = 0; j < rest.length; j++) {
          const t = rest[j];
          if (t === st) continue;
          if (t.t === 'word' && /^at$/i.test(t.v) && rest[j + 1] && COORD.test(rest[j + 1].v)) { b.t0 = b.t1 = parseFloat(rest[j + 1].v); j++; continue; }
          if (t.t === 'kv' && t.k === 'volume' && typeof value(t.v) === 'number') { b.args.volume = clamp(value(t.v), 0, 1); continue; }
          extra(t);
        }
        b.t1 = b.t0;
      } else if (hl === 'fx') {
        const kind = (words[0] && words[0].v || '').toLowerCase();
        if (!FX_KINDS.includes(kind)) { warn(n, line, kind ? `unknown fx "${kind}" (${FX_KINDS.join('|')})` : `fx needs a kind (${FX_KINDS.join('|')})`, suggest(kind, FX_KINDS)); return null; }
        b.args.kind = kind;
        for (let j = 0; j < rest.length; j++) {
          const t = rest[j];
          if (t === words[0]) continue;
          const low = t.t === 'word' ? t.v.toLowerCase() : '';
          if (low === 'at' && rest[j + 1] && COORD.exec(rest[j + 1].v || '')) {
            const mm = COORD.exec(rest[j + 1].v);
            b.args.at = [parseFloat(mm[1]), mm[2] != null ? parseFloat(mm[2]) : 0]; j++; continue;
          }
          if (low === 'on' && rest[j + 1] && rest[j + 1].t === 'word') {
            const id = rest[j + 1].v;
            if (!ids.has(id)) warn(n, line, `unknown actor or prop "${id}"`, suggest(id, allIds)); else b.args.on = id;
            j++; continue;
          }
          if (t.t === 'kv' && t.k === 'amount') {
            const v = value(t.v);
            if (typeof v !== 'number') warn(n, line, 'amount needs a number 0.2..4'); else b.args.amount = clamp(v, 0.2, 4);
            continue;
          }
          extra(t);
        }
        if (FX_EMOTES.includes(kind) && !b.args.on && !b.args.at) warn(n, line, `fx ${kind} needs "on <actor>" (or "at x,y")`);
      }
      return b;
    };

    for (const pb of pending) {
      const { n, line } = pb;
      const toks = tokenize(pb.body);
      const head = toks[0];
      if (!head || head.t !== 'word') { warn(n, line, 'missing "who verb" after the time range'); continue; }
      let who = head.v, verb = '', rest;
      const hl = who.toLowerCase();
      if (pb.t1 == null) {
        // one time ("3.0 : set park") or no time (whole scene): fx, follow, shake and letterbox last to the end
        const sub = toks[1] && toks[1].t === 'word' ? toks[1].v.toLowerCase() : '';
        const toEnd = hl === 'fx' || (hl === 'camera' && (sub === 'follow' || sub === 'shake' || sub === 'closeup'));
        if (pb.whole && !toEnd) pb.t1 = pb.t0;
        else pb.t1 = toEnd ? Math.max(out.dur, pb.t0 + 0.5) : pb.t0 + (AUTO_LEN[hl] ?? 0.6);
        pb.toEnd = toEnd;
      }
      const instant = pb.t1 === pb.t0 && (DIRECTIVES.includes(hl) || hl === 'camera' || hl === 'face');
      if (!(pb.t1 > pb.t0) && !instant) { warn(n, line, `end time ${pb.t1} must be after start ${pb.t0}`); continue; }
      if (DIRECTIVES.includes(hl) && !ids.has(who)) {
        const b = directive(pb, hl, toks.slice(1));
        if (b) { if (pb.toEnd) b.toEnd = true; out.beats.push(b); }
        if (b && b.action === 'set' && b.args.time) out.beats.push(Object.assign({}, b, { actor: 'time', action: 'time', args: { mode: b.args.time } }));
        continue;
      }
      if (hl === 'camera' && !ids.has(who)) { verb = 'camera'; rest = toks.slice(1); }
      else if (PREFIX_VERBS.includes(hl) && !ids.has(who)) {
        const idt = toks[1];
        if (!idt || idt.t !== 'word') { warn(n, line, `${hl} needs a target id, e.g. "${hl} ${hl === 'tween' || hl === 'state' || hl === 'drive' ? 'bike' : 'lan'} ..."`); continue; }
        verb = hl; who = idt.v; rest = toks.slice(2);
      } else {
        const vt = toks[1];
        if (!vt || vt.t !== 'word') { warn(n, line, `missing verb after "${who}"`, suggest(who, ['camera', 'tween', 'state'])); continue; }
        verb = vt.v.toLowerCase(); rest = toks.slice(2);
      }
      if (VERB_ALIAS[verb]) verb = VERB_ALIAS[verb];
      if (verb !== 'camera' && !ids.has(who)) { warn(n, line, `unknown actor or prop "${who}"`, suggest(who, allIds)); continue; }
      const kindOf = ids.get(who);
      if (kindOf === 'prop' && !PROP_VERBS.includes(verb)) { warn(n, line, `prop "${who}" only accepts state or tween (or drive), not "${verb}"`, suggest(verb, PROP_VERBS)); continue; }
      if (verb === 'ride') verb = 'mount';
      if (kindOf === 'actor' && verb === 'state') { warn(n, line, `state applies to props; "${who}" is an actor`); continue; }
      if (kindOf === 'actor' && verb !== 'face' && !BUILTIN_VERBS.includes(verb) && !ACTIONS.has(verb)) {
        warn(n, line, `unknown verb "${verb}"`, suggest(verb, BUILTIN_VERBS.concat([...ACTIONS.keys()])));
        continue;
      }
      const beat = { t0: pb.t0, t1: pb.t1, actor: verb === 'camera' ? 'camera' : who, action: verb, target: '', text: '', tone: 'accent', args: {}, line: n, lineText: line };
      if (pb.toEnd) beat.toEnd = true;
      const freeArgs = verb === 'state' || ACTIONS.has(verb);
      let restStart = 0;
      if (verb === 'camera' && rest[0] && rest[0].t === 'word' && CAMERA_MODES.includes(rest[0].v.toLowerCase())) {
        // camera follow <actor> | closeup <actor> | shake [amount] | dolly x= zoom= | letterbox [on|off|0..1]
        const mode = rest[0].v.toLowerCase();
        beat.args.mode = mode;
        restStart = 1;
        const nx = rest[1];
        if (mode === 'follow' || mode === 'closeup') {
          if (!nx || nx.t !== 'word' || ids.get(nx.v) !== 'actor') { warn(n, line, `camera ${mode} needs an actor id`, suggest(nx && nx.v || '', out.actors.map(a => a.id))); continue; }
          beat.target = nx.v; restStart = 2;
        } else if (mode === 'shake' && nx && nx.t === 'word' && COORD.test(nx.v)) { beat.args.amount = clamp(parseFloat(nx.v), 0, 30); restStart = 2; }
        else if (mode === 'letterbox') {
          const v = nx && nx.t === 'word' ? nx.v.toLowerCase() : 'on';
          beat.args.amount = v === 'off' ? 0 : COORD.test(v) ? clamp(parseFloat(v), 0, 1) : 1;
          if (nx && nx.t === 'word') restStart = 2;
        }
      }
      if (verb === 'face') {
        // face <actor> <expression> [intensity]
        const ex = rest[0] && rest[0].t === 'word' ? rest[0].v.toLowerCase() : '';
        if (!EXPRESSIONS[ex]) { warn(n, line, ex ? `unknown expression "${ex}" (${EXPRESSION_NAMES.join('|')})` : `face needs an expression (${EXPRESSION_NAMES.join('|')})`, suggest(ex, EXPRESSION_NAMES)); continue; }
        beat.args.expr = ex;
        restStart = 1;
        if (rest[1] && rest[1].t === 'word' && COORD.test(rest[1].v)) { beat.args.k = clamp(parseFloat(rest[1].v), 0, 1.5); restStart = 2; }
      }
      if (verb === 'carry' && rest[0] && rest[0].t === 'word' && ids.get(rest[0].v) === 'prop') { beat.args.prop = rest[0].v; restStart = 1; }
      for (let j = restStart; j < rest.length; j++) {
        const tk = rest[j];
        if (tk.t === 'arrow') {
          const nt = rest[j + 1];
          if (!nt || nt.t !== 'word') warn(n, line, '"->" needs a target (prop id, actor id, x or x,y)');
          else { beat.target = nt.v; j++; }
        } else if (tk.t === 'str') {
          if (beat.text) warn(n, line, `extra text "${tk.v}" ignored (one quoted text per beat)`);
          else beat.text = tk.v;
        } else if (tk.t === 'paren') {
          beat.tone = (tk.v.trim().split(/[\s,]+/)[0] || 'accent').toLowerCase();
          checkTone(beat.tone, n, line);
        } else if (tk.t === 'kv') {
          // a state name stays a name: state=on is "on", not the boolean true
          beat.args[tk.k] = NAME_KEYS.includes(tk.k) ? String(tk.v) : value(tk.v, tk.quoted);
        } else if (tk.t === 'word' && tk.v === ':') {
          continue;
        } else if (tk.t === 'word' && ID_TARGET_VERBS.has(verb) && !beat.target && (ids.has(tk.v) || ((verb === 'drive' || verb === 'dismount') && COORD.test(tk.v)))) {
          beat.target = tk.v;
        } else if (tk.t === 'word' && ITEM_VERBS.has(verb) && /^card$/i.test(tk.v)) {
          beat.args.card = true;
        } else if (tk.t === 'word' && ITEM_VERBS.has(verb) && ITEM_REF.test(tk.v)) {
          if (beat.args.item != null) warn(n, line, `extra item "${tk.v}" ignored (one item per beat)`);
          else beat.args.item = tk.v;
        } else if (tk.t === 'word' && verb === 'mount' && /^as$/i.test(tk.v)) {
          continue;
        } else if (tk.t === 'word' && verb === 'mount' && /^passenger$/i.test(tk.v)) {
          beat.args.passenger = true;
        } else if (tk.t === 'word' && VERB_WORDS[verb] && VERB_WORDS[verb].includes(tk.v.toLowerCase())) {
          beat.args[tk.v.toLowerCase()] = true;
        } else if (tk.t === 'word' && freeArgs && /^[a-z][\w-]*$/i.test(tk.v)) {
          beat.args[tk.v.toLowerCase()] = true;
        } else {
          warn(n, line, `unexpected "${tk.raw}" ignored`, suggest(tk.v || '', verb === 'tween' ? TWEEN_KEYS.map(k => `${k}=`) : ['->']));
        }
      }
      if (beat.target && !COORD.test(beat.target) && !ids.has(beat.target)) {
        warn(n, line, `unknown target "${beat.target}"`, suggest(beat.target, allIds));
        beat.target = '';
      }
      const camMode = verb === 'camera' && beat.args.mode && beat.args.mode !== 'dolly';
      const keys = verb === 'tween' ? TWEEN_KEYS : verb === 'camera' ? (camMode ? null : CAMERA_KEYS) : null;
      if (camMode) {
        for (const k of Object.keys(beat.args)) {
          if (['mode', 'amount', 'ease'].includes(k)) continue;
          if (k === 'zoom' && typeof beat.args.k !== 'number' && typeof beat.args.zoom === 'number') continue;
          if (k === 'y' && typeof beat.args.y === 'number') continue;
          warn(n, line, `unknown camera ${beat.args.mode} key "${k}"`, suggest(k, ['zoom', 'y', 'ease'])); delete beat.args[k];
        }
      }
      if (beat.args.gait != null) {
        const gn = String(beat.args.gait).toLowerCase();
        if (!GAIT_NAMES.includes(gn)) { warn(n, line, `unknown gait "${gn}" (${GAIT_NAMES.join('|')})`, suggest(gn, GAIT_NAMES)); delete beat.args.gait; } else beat.args.gait = gn;
      }
      if (['handshake', 'hug', 'high-five', 'push', 'pull', 'give', 'take'].includes(verb) && ids.get(beat.target) !== 'actor') {
        warn(n, line, `${verb} needs another actor, e.g. "${who} ${verb} -> ${(out.actors.find(a => a.id !== who) || { id: 'bob' }).id}"`); continue;
      }
      if (verb === 'carry' && !beat.args.prop) { warn(n, line, `carry needs a prop, e.g. "${who} carry crate -> 200 with=bob"`); continue; }
      if (verb === 'carry' && beat.args.with != null && ids.get(String(beat.args.with)) !== 'actor') { warn(n, line, `unknown actor "${beat.args.with}" in with=`, suggest(String(beat.args.with), out.actors.map(a => a.id))); delete beat.args.with; }
      if (verb === 'give') beat.action = 'place';
      if (keys) {
        let any = false;
        for (const [k, v] of Object.entries(beat.args)) {
          if (k === 'ease') continue;
          if (!keys.includes(k)) { warn(n, line, `unknown ${verb} key "${k}"`, suggest(k, keys)); delete beat.args[k]; continue; }
          if (typeof v !== 'number') { warn(n, line, `${k} needs a number`); delete beat.args[k]; continue; }
          any = true;
        }
        if (!any) { warn(n, line, `${verb} needs at least one of ${keys.map(k => `${k}=`).join(' ')}`); continue; }
      }
      if (beat.args.ease != null && !EASES[beat.args.ease]) {
        warn(n, line, `unknown ease "${beat.args.ease}"`, suggest(String(beat.args.ease), Object.keys(EASES)));
        delete beat.args.ease;
      }
      if (beat.t1 > out.dur + 1e-6) warn(n, line, `ends at ${beat.t1}s, after dur ${out.dur}s (the tail is cut off)`);
      out.beats.push(beat);
    }

    // Riding is a state over time: replay the beats in time order to check mount / dismount / drive.
    const propOf = new Map(out.props.map(p => [p.id, p]));
    const riding = new Map(); // actor id -> { prop, sit }
    const drop = new Set();
    const bw = (b, reason, hint) => warn(b.line, b.lineText, reason, hint);
    const noRig = p => !isAssetKind(p.kind) && !PROP_RIGS.has(p.kind);
    for (const b of out.beats.slice().sort((u, v) => u.t0 - v.t0)) {
      const seatProp = b.action === 'sit' && b.target && ids.get(b.target) === 'prop';
      if (b.action === 'mount' || seatProp) {
        if (b.action === 'mount' && (!b.target || ids.get(b.target) !== 'prop')) {
          bw(b, b.target ? `"${b.target}" is an actor; mount needs a prop to ride, e.g. "${b.actor} mount bike"` : `mount needs a prop to ride, e.g. "${b.actor} mount bike" or "ride ${b.actor} -> bike"`, suggest(b.target, out.props.map(p => p.id)));
          drop.add(b); continue;
        }
        if (riding.has(b.actor)) { bw(b, `"${b.actor}" is already on "${riding.get(b.actor).prop}"; dismount (or stand) first`); drop.add(b); continue; }
        const p = propOf.get(b.target);
        if (p && noRig(p)) bw(b, `prop "${p.id}" (kind=${p.kind}) has no rig (seat, grip, feet): ${b.actor} sits on its top centre (pass { rig } to VZ.registerMotionProp)`);
        riding.set(b.actor, { prop: b.target, sit: seatProp });
      } else if (b.action === 'dismount') {
        if (!riding.has(b.actor)) { bw(b, `"${b.actor}" is not riding anything; mount first (e.g. "${b.actor} mount bike")`); drop.add(b); continue; }
        riding.delete(b.actor);
      } else if (b.action === 'stand' && riding.has(b.actor)) {
        riding.delete(b.actor);
      } else if (b.action === 'drive') {
        if (ids.get(b.actor) === 'actor') {
          const r = riding.get(b.actor);
          if (!r || r.sit) { bw(b, `"${b.actor}" is not riding anything; mount a vehicle before drive`); drop.add(b); continue; }
          b.driver = b.actor;
          b.actor = r.prop;
        }
        if (!b.target) { bw(b, `drive needs a destination, e.g. "drive ${b.actor} -> 200"`); drop.add(b); continue; }
      } else if (riding.has(b.actor) && (b.action === 'walk' || (b.action === 'tween' && ids.get(b.actor) === 'actor' && (typeof b.args.x === 'number' || typeof b.args.y === 'number')))) {
        bw(b, `"${b.actor}" is on "${riding.get(b.actor).prop}": dismount first (this ${b.action} is ignored while riding)`);
      }
    }
    if (drop.size) out.beats = out.beats.filter(b => !drop.has(b));
    out.warnings.sort((a, b) => a.line - b.line);
    return out;
  }

  // ---------- DSL scene compiler: a pure function of time (seek, still frames and video export stay exact) ----------
  const depthOf = z => {
    const zz = clamp(z || 0, 0, 2);
    return { s: 1 - 0.17 * zz, a: 1 - 0.24 * zz, dy: 14 * zz };
  };
  function withDepth(g, x, d, scale, opacity, fn) {
    g.save();
    g.globalAlpha *= clamp(d.a * (opacity ?? 1), 0, 1);
    g.translate(x, -d.dy);
    const k = d.s * (scale ?? 1);
    g.scale(k, k);
    g.translate(-x, 0);
    fn();
    g.restore();
  }
  const toneBubble = (pal, tone) => {
    const [fill, ink] = toneColors(pal, tone || 'accent');
    return { fill, stroke: ink, ink, tail: 0 };
  };

  function compileDSLScene(spec) {
    const props = spec.props || [], actors = spec.actors || [];
    // Film settings: faces, the animation principles, exaggeration and the typewriter (the element can override per frame)
    const cfg = { faceOn: spec.face !== 'none', prin: spec.principles !== false, ex: spec.exaggerate ?? 1, tw: spec.typewriter !== false };
    // The film style (flat look, no name tags, smoothed motion) is the default; principles: off is the classic engine
    // (stick figures with name tags), and look: / labels: override either way
    const film = { look: spec.look || (spec.principles === false ? 'stick' : 'flat'), labels: spec.labels ?? spec.principles === false };
    film.smooth = film.look !== 'stick' && spec.principles !== false;
    const cfg0 = Object.assign({}, cfg);
    const faceOn = a => !a.bot && (a.faceStyle ? a.faceStyle === 'simple' : cfg.faceOn);
    // Overlapping action and follow-through for the film style: critically damped springs, as a pure function of time.
    // A critically damped spring driven by x(t) outputs x convolved with h(tau) = w^2 tau e^(-w tau); sampling the actor's
    // own pose at past times gives exactly that for live play, seeking and video export alike. The hips and feet lead,
    // the chest, head and hands settle after (each its own stiffness), and a change of speed swings the upper body on.
    const LAG_N = 12, LAG_DT = 0.034;
    const lagW = om => { const w = []; let sum = 0; for (let i = 0; i <= LAG_N; i++) { const tt = i * LAG_DT, v = om * om * tt * Math.exp(-om * tt); w.push(v); sum += v; } return w.map(v => v / sum); };
    const LAG = { chest: lagW(30), head: lagW(17), hand: lagW(12) };
    const springPose = (a, T, st, env) => {
      const P0 = st.pose;
      if (!film.smooth || !cfg.prin || T <= 0 || !P0) return P0;
      const smp = [{ pose: P0, x: st.x, y: st.y, sx: st.sx }];
      for (let i = 1; i <= LAG_N; i++) {
        const Ti = T - i * LAG_DT;
        smp.push(Ti <= 0 ? smp[i - 1] : evalActor(a, Ti, false, 0, env));
      }
      const rel = (q, k, i) => { const sp = smp[i]; const pp = sp.sx === st.sx && sp.pose ? sp.pose : P0; return [pp[k][0] - pp.hip[0], pp[k][1] - pp.hip[1]]; };
      const lagged = (k, w) => { let x = 0, y = 0; for (let i = 0; i <= LAG_N; i++) { const r = rel(null, k, i); x += r[0] * w[i]; y += r[1] * w[i]; } return [P0.hip[0] + x, P0.hip[1] + y]; };
      const out = Object.assign({}, P0, { chest: lagged('chest', LAG.chest), head: lagged('head', LAG.head) });
      if (!st.ride) { out.hF = lagged('hF', LAG.hand); out.hB = lagged('hB', LAG.hand); }
      if (!st.ride) {
        // inertia: the upper body keeps going when the hips change speed (leans back setting off, sways on at a stop)
        let vl = 0, vyl = 0, ws = 0;
        const v = i => (smp[i - 1].x - smp[i].x) / LAG_DT, vy = i => (smp[i - 1].y - smp[i].y) / LAG_DT;
        for (let i = 1; i <= LAG_N; i++) { vl += v(i) * LAG.head[i]; vyl += vy(i) * LAG.head[i]; ws += LAG.head[i]; }
        const s0 = FS * sizeOf(a);
        const dx = clamp(((vl / ws - v(1)) * 0.05) / s0, -7, 7) * st.sx, dy = clamp(((vyl / ws - vy(1)) * 0.04) / s0, -6, 6);
        const add = (k, m) => { out[k] = [out[k][0] + dx * m, out[k][1] - dy * m]; };
        add('chest', 0.45); add('head', 1); add('hF', 0.7); add('hB', 0.7);
      }
      // film idle: hands near the classic rest spot hang straight down from the shoulder instead of resting on the hip
      if (!st.ride && !st.seated) {
        for (const [k, dx] of [['hF', 4], ['hB', -1]]) {
          const rest = [out.hip[0] + REST[k][0] - REST.hip[0], out.hip[1] + REST[k][1] - REST.hip[1]];
          const w = E.sm(clamp(1 - Math.hypot(out[k][0] - rest[0], out[k][1] - rest[1]) / 14, 0, 1));
          if (w > 0) out[k] = L2(out[k], [out.chest[0] + dx, out.chest[1] + 41.5], w);
        }
      }
      return out;
    };
    // The body style of an actor: its look= or the scene's (flat by default); 'stick' and unknown names draw sticks
    const lookOf = a => {
      const name = a.look || film.look;
      if (name === 'stick' || !LOOKS.has(name)) return null;
      const actor = { id: a.id, label: a.label, tone: a.tone, color: a.color, skin: a.skin, hat: !!a.hat, size: a.size || 1, bot: !!a.bot, build: a.build, hair: a.hair, top: a.top, bottom: a.bottom };
      return { name, actor, cast: name === 'flat' ? castOf(actor) : undefined };
    };
    const pairEvents = [], carryEvents = [], pairOf = new Map();
    const propById = new Map(props.map(p => [p.id, p]));
    const actorById = new Map(actors.map(a => [a.id, a]));
    const beats = (spec.beats || []).map((b, i) => Object.assign({ args: {}, text: '', target: '', tone: 'accent' }, b, { _i: i }))
      .sort((u, v) => u.t0 - v.t0 || u._i - v._i);
    const mine = id => beats.filter(b => b.actor === id && b.action !== 'camera');
    const propBeats = new Map(props.map(p => [p.id, mine(p.id)]));
    const actorBeats = new Map(actors.map(a => [a.id, mine(a.id)]));
    const camBeats = beats.filter(b => b.action === 'camera');
    const easeOf = b => EASES[b.args && b.args.ease] || E.soft;
    const topOf = p => {
      const [, h] = propBox(p.kind, p);
      if (p.kind === 'screen') return h + 22;
      if (p.kind === 'panel') return h + 26;
      if (isAssetKind(p.kind)) return assetMeta(p.kind).anchor === 'center' ? h : h * 56 / 64;
      if (PROP_KINDS.has(p.kind) || SHAPES[p.kind]) return h;
      return LEGACY_TOP[p.kind] || 44;
    };
    const sizeOf = a => a.size || 1;
    const seatBeat = b => b.action === 'mount' || (b.action === 'sit' && !!b.target && propById.has(b.target));
    // Props someone sits on or rides: a tween of their x drives them (they turn to the travel direction, riders follow)
    const rideProps = new Set(beats.filter(seatBeat).map(b => b.target));
    const rigOf = p => (isAssetKind(p.kind) ? assetMeta(p.kind).rig : PROP_RIGS.get(p.kind)) || null;
    const drives = (p, b) => b.action === 'drive' || (b.action === 'tween' && rideProps.has(p.id) && typeof b.args.x === 'number');

    // Where "drive <prop> -> target" ends: x, or beside a prop or actor (no overlap)
    function driveX(b, p, x0, dep) {
      const m = COORD.exec(b.target || '');
      if (m) return parseFloat(m[1]);
      if (dep > 2) return x0;
      const half = propBox(p.kind, p)[0] / 2;
      const q = propById.get(b.target);
      if (q && q !== p) {
        const gq = propGeom(q, b.t0, dep + 1);
        const dir = gq.x > x0 ? 1 : -1;
        return gq.x - dir * (propBox(q.kind, q)[0] / 2 + half + 6);
      }
      const o = actorById.get(b.target);
      if (o) {
        const pos = evalActor(o, b.t0, true, dep + 1);
        return pos.x - (pos.x > x0 ? 1 : -1) * (half + 24);
      }
      return x0;
    }

    function propGeom(p, T, dep = 0) {
      const v = { x: p.x, y: p.y || 0, z: p.z || 0, scale: 1, opacity: 1, rot: 0, face: p.face || 1, odo: 0 };
      for (const b of propBeats.get(p.id) || []) {
        if (T < b.t0) break;
        const drive = b.action === 'drive';
        if (b.action === 'carried') {
          // carried: lifted at 20-32% of the beat, moved 32-86% (eased like the carriers' walk), set down by 98%
          const ev = carryInfo(b.ev), kc = T >= b.t1 ? 1 : seg(T, b.t0, b.t1);
          const x0 = v.x;
          v.x = lerp(x0, ev.tx, E.soft(seg(kc, 0.32, 0.86)));
          v.y += CARRY_LIFT * E.soft(seg(kc, 0.2, 0.32)) * (1 - E.soft(seg(kc, 0.86, 0.98)));
          v.odo += Math.abs(v.x - x0);
          continue;
        }
        if (b.action !== 'tween' && !drive) continue;
        const k = T >= b.t1 ? 1 : easeOf(b)(seg(T, b.t0, b.t1));
        const x0 = v.x;
        if (drive) {
          const tx = driveX(b, p, x0, dep);
          v.x = lerp(x0, tx, k);
          if (tx !== x0) v.face = tx > x0 ? 1 : -1;
        } else {
          for (const key of TWEEN_KEYS) if (typeof b.args[key] === 'number') v[key] = lerp(v[key], b.args[key], k);
          if (drives(p, b) && b.args.x !== x0) v.face = b.args.x > x0 ? 1 : -1;
        }
        v.odo += Math.abs(v.x - x0);
      }
      return v;
    }

    // A rig point -> canvas coordinates in the prop's lane frame (face mirrors x; rot turns about the prop middle)
    function rigPt(p, geo, pt) {
      const rig = rigOf(p);
      const [w, h] = propBox(p.kind, p);
      let lx, ly;
      if (rig && rig.local) { lx = pt[0]; ly = pt[1]; } else {
        const y0 = assetMeta(p.kind).anchor === 'center' ? -h : -h * 60 / 64;
        lx = (pt[0] / 64 - 0.5) * w;
        ly = y0 + (pt[1] / 64) * h;
      }
      let cx = geo.x + lx * geo.face, cy = -geo.y + ly;
      if (geo.rot) {
        const px = geo.x, py = -geo.y - topOf(p) / 2, r = (geo.rot * Math.PI) / 180;
        const dx = cx - px, dy = cy - py;
        cx = px + dx * Math.cos(r) - dy * Math.sin(r);
        cy = py + dx * Math.sin(r) + dy * Math.cos(r);
      }
      return [cx, cy];
    }

    // Where a target is: { x, y } to walk to, plus px/py/top of the thing itself for pointing and tossing
    function resolveTarget(tgt, fromX, T, depth) {
      if (!tgt) return null;
      const m = COORD.exec(tgt);
      if (m) {
        const y = m[2] != null ? Math.max(0, parseFloat(m[2])) : null;
        return { x: parseFloat(m[1]), y, px: parseFloat(m[1]), py: y || 0, top: 60 };
      }
      const p = propById.get(tgt);
      if (p) {
        const g = propGeom(p, T, depth);
        const top = topOf(p);
        if (p.kind === 'platform') return { x: g.x, y: g.y + top, px: g.x, py: g.y, top, prop: p };
        const half = SHAPES[p.kind] || PROP_KINDS.has(p.kind) || isAssetKind(p.kind) ? Math.max(38, propBox(p.kind, p)[0] / 2 + 14) : 38;
        return { x: g.x + (g.x > fromX ? -half : half), y: g.y, px: g.x, py: g.y, top, prop: p };
      }
      const o = actorById.get(tgt);
      if (o) {
        const pos = depth > 2 ? { x: o.x, y: o.y || 0 } : evalActor(o, T, true, depth + 1);
        return { x: pos.x + (pos.x > fromX ? -34 : 34), y: pos.y, px: pos.x, py: pos.y, top: 96, actor: o };
      }
      return null;
    }

    // Where a gesture's hand goes (canvas point, up is negative y) and where its text sits.
    // Props: the rig's touch point, else the centre (point, toss) or the top surface on the near side (grab, place,
    // reach, type); a prop taller than the actor's reach is touched on its near face at chest height.
    // Actors: the chest (point, toss) or the hand (place, grab, reach). x or x,y: that point.
    // Depth lanes scale every object about its own x, so the point is mapped from the target's frame through the
    // screen into the actor's frame fr = { cx, z, scale } (no change when both stand in the front lane).
    const toDrawn = (pt, f) => { const d = depthOf(f.z); const k = d.s * (f.scale ?? 1); return [f.cx + (pt[0] - f.cx) * k, -d.dy + pt[1] * k]; };
    const fromDrawn = (pt, f) => { const d = depthOf(f.z); const k = d.s * (f.scale ?? 1); return [f.cx + (pt[0] - f.cx) / k, (pt[1] + d.dy) / k]; };
    function aimTarget(tid, act, fromX, fromY, size, T, depth, self, fr) {
      if (!tid) return null;
      const s = FS * size;
      const out = (hand, label, tf, extra) => {
        if (!fr || !tf) return Object.assign({ hand, label }, extra);
        const conv = q => fromDrawn(toDrawn(q, tf), fr);
        return Object.assign({ hand: conv(hand), label: conv(label) }, extra);
      };
      const m = COORD.exec(tid);
      if (m) {
        const tx = parseFloat(m[1]);
        const e = m[2] != null ? Math.max(0, parseFloat(m[2])) : fromY + (act === 'point' || act === 'toss' ? 70 : 52) * s;
        return out([tx, -e], [tx, -e - 14], null);
      }
      const p = propById.get(tid);
      if (p) {
        const geo = propGeom(p, T, depth), top = topOf(p), rig = rigOf(p);
        const tf = { cx: geo.x, z: geo.z, scale: geo.scale };
        const w = propBox(p.kind, p)[0];
        const side = fromX < geo.x ? -1 : 1;
        const label = [geo.x, -(geo.y + top) - 12];
        if (rig && rig.touch) return out(rigPt(p, geo, rig.touch), label, tf, { prop: p });
        if (act === 'point' || act === 'toss') return out([geo.x, -(geo.y + top * 0.55)], label, tf, { prop: p });
        const e = geo.y + top;
        if (e > fromY + 100 * s) return out([geo.x + side * Math.max(0, w / 2 - 6), -Math.min(e - 6, fromY + 66 * s)], label, tf, { prop: p });
        return out([geo.x + side * Math.min(w * 0.22, 12), -e - 2], label, tf, { prop: p });
      }
      const o = actorById.get(tid);
      if (o && o !== self) {
        const pos = depth > 2 ? { x: o.x, y: o.y || 0, z: o.z || 0 } : evalActor(o, T, true, depth + 1);
        const so = FS * sizeOf(o);
        const side = fromX < pos.x ? -1 : 1;
        const toHand = act === 'place' || act === 'grab' || act === 'reach';
        const tf = { cx: pos.cx ?? pos.x, z: pos.z || 0, scale: 1 };
        return out(toHand ? [pos.x + side * 16 * so, -(pos.y + 58 * so)] : [pos.x, -(pos.y + 84 * so)], [pos.x, -(pos.y + 132 * so)], tf, { actor: o });
      }
      return null;
    }

    // How far to step so the hand can reach (0 = within reach); bending reaches about 46 units lower
    const STEP_K = 0.32, STEP_MAX = 80;
    function stepFor(x, y, size, hand) {
      const s = FS * size;
      const shE = y + 88 * s, tE = -hand[1];
      const R = 40 * s;
      const dv = tE < shE ? Math.max(0, shE - tE - 46 * s) : tE - shE;
      const horiz = dv < R ? Math.sqrt(R * R - dv * dv) : 0;
      const need = Math.abs(hand[0] - x) - horiz;
      if (need <= 2) return 0;
      return Math.sign(hand[0] - x) * Math.min(need, STEP_MAX);
    }

    // Front hand to the local target tL with weight w: point and toss extend the arm toward it, the others put the
    // hand on it, leaning the torso and then squatting (bend: true) or only leaning (bend: 'lean', when seated).
    function aimArm(pose, tL, act, w, bend) {
      if (w <= 0) return pose;
      const r = Object.assign({}, pose);
      let hip = pose.hip, chest = pose.chest;
      const shOf = (hp, ch) => {
        const vx = ch[0] - hp[0], vy = ch[1] - hp[1], l = Math.hypot(vx, vy) || 1;
        return [ch[0] - vx / l, ch[1] - vy / l];
      };
      let sh = shOf(hip, chest);
      const L = (UARM + FARM) * 0.94;
      let hand;
      // out of reach sideways (a hand-off across a gap): stretch toward it with a small lean instead of crouching
      const far = act !== 'point' && act !== 'toss' && Math.abs(tL[0] - sh[0]) > L + (bend ? 30 : 6);
      if (act === 'point' || act === 'toss' || far) {
        if (far) {
          const tl = Math.hypot(chest[0] - hip[0], chest[1] - hip[1]) || 31;
          chest = [hip[0] + Math.sin(0.16) * tl, hip[1] - Math.cos(0.16) * tl];
          sh = shOf(hip, chest);
        }
        const dx = tL[0] - sh[0], dy = tL[1] - sh[1] - (act === 'toss' ? 18 : 0);
        const d = Math.hypot(dx, dy) || 1;
        const len = clamp(d - 6, 24, far ? 41 : 40);
        hand = [sh[0] + (dx / d) * len, sh[1] + (dy / d) * len];
      } else {
        if (bend && Math.hypot(tL[0] - sh[0], tL[1] - sh[1]) > L) {
          const h0 = pose.hip, tl = Math.hypot(chest[0] - h0[0], chest[1] - h0[1]) || 31;
          const low = tL[1] > h0[1] - 6;
          for (let i = 1; i <= 20; i++) {
            const th = i * 0.07;
            const sq = low && bend === true ? Math.max(0, th - 0.7) * 40 : 0;
            hip = bend === true ? [h0[0] - Math.sin(th) * 9, h0[1] + sq] : h0;
            chest = [hip[0] + Math.sin(th) * tl, hip[1] - Math.cos(th) * tl];
            sh = shOf(hip, chest);
            if (Math.hypot(tL[0] - sh[0], tL[1] - sh[1]) <= L) break;
          }
        }
        hand = tL;
      }
      r.hip = L2(pose.hip, hip, w);
      r.chest = L2(pose.chest, chest, w);
      const dc = [r.chest[0] - pose.chest[0], r.chest[1] - pose.chest[1]];
      r.head = [pose.head[0] + dc[0], pose.head[1] + dc[1]];
      r.hB = [pose.hB[0] + dc[0], pose.hB[1] + dc[1]]; // the free arm moves with the torso
      r.hF = L2(pose.hF, hand, w);
      r.ef = lerp(pose.ef ?? 1, 1, w);
      if (act === 'type') r.hB = L2(pose.hB, [hand[0] - 7, hand[1] + 1], w);
      return r;
    }

    // Tilt the head toward a local point (looking down at a phone, up at a sign), weight w
    function gaze(pose, tL, w) {
      if (w <= 0) return pose;
      const c = pose.chest, hp = pose.hip;
      const lean = Math.atan2(c[0] - hp[0], -(c[1] - hp[1]));
      const pitch = clamp(Math.atan2(tL[1] - (c[1] - 24), Math.abs(tL[0] - c[0]) + 6), -0.7, 0.9) * 0.55;
      const hl = Math.hypot(pose.head[0] - c[0], pose.head[1] - c[1]) || 26;
      const cur = Math.atan2(pose.head[0] - c[0], -(pose.head[1] - c[1]));
      const a = lerp(cur, lean + pitch, w);
      return Object.assign({}, pose, { head: [c[0] + Math.sin(a) * hl, c[1] - Math.cos(a) * hl] });
    }

    // ---------- Riding and sitting on a prop: the hip, hands and feet are pinned to its rig ----------
    const HIP = [0, -59];
    function rideFrame(m, T, size, depth) {
      const p = m.p, geo = propGeom(p, T, depth), rig = rigOf(p);
      const s = FS * size;
      const pass = !!(m.pass && rig && rig.passenger);
      const seatC = rig && rig.seat ? rigPt(p, geo, pass ? rig.passenger : rig.seat) : [geo.x, -geo.y - topOf(p)];
      const f = m.sit && !(rig && rig.feet) ? m.sx : geo.face;
      const ox = seatC[0] - HIP[0] * s * f, oy = seatC[1] - HIP[1] * s;
      let cut = null;
      if (rig && rig.occlude != null && rig.occlude !== false) {
        cut = typeof rig.occlude === 'number' ? rigPt(p, geo, [32, rig.occlude])[1] : (rig.grip ? rigPt(p, geo, rig.grip)[1] : seatC[1] - 22 * s) - 1;
      }
      return { p, geo, rig, s, f, ox, oy, seatC, driver: !m.pass, cut };
    }
    function ridePose(m, T, size, depth) {
      const F = rideFrame(m, T, size, depth);
      const { p, geo, rig, s, f, ox, oy } = F;
      const toL = c => [(c[0] - ox) / (s * f), (c[1] - oy) / s];
      const use = key => (F.driver && rig && rig[key]) || null;
      const hip = HIP.slice();
      const floorL = (-geo.y - oy) / s;
      const feet = use('feet') ? toL(rigPt(p, geo, rig.feet)) : [hip[0] + (F.driver ? 21 : 27), Math.min(hip[1] + (F.driver ? 44 : 40), floorL - 2.5)];
      let fF = feet, fB = [feet[0] - 4, feet[1]];
      if (use('pedal')) {
        const r = (rig.local ? 9 : (4.5 * propBox(p.kind, p)[0]) / 64) / s;
        const ph = geo.odo / 11;
        fF = [feet[0] + Math.cos(ph) * r, feet[1] + Math.sin(ph) * r];
        fB = [feet[0] - Math.cos(ph) * r, feet[1] - Math.sin(ph) * r];
      }
      fF = reach(hip, fF, THIGH + SHIN - 1.5);
      fB = reach(hip, fB, THIGH + SHIN - 1.5);
      const kHint = ft => [Math.max(hip[0], ft[0]) + 26, (hip[1] + ft[1]) / 2 - 12];
      // lean back when the vehicle speeds up, forward when it brakes
      const h = 0.05;
      const acc = (propGeom(p, T + h, depth).x - 2 * geo.x + propGeom(p, T - h, depth).x) / (h * h);
      const dyn = -clamp(acc * f * 0.0005, -0.22, 0.22);
      const grip = use('grip') ? toL(rigPt(p, geo, rig.grip)) : null;
      let th = m.sit ? 0.03 : F.driver ? 0.08 : -0.06;
      if (grip) {
        for (let i = 0; i < 18; i++) {
          const sh = [hip[0] + 30 * Math.sin(th), hip[1] - 30 * Math.cos(th)];
          if (Math.hypot(grip[0] - sh[0], grip[1] - sh[1]) <= 39.5) break;
          th += 0.05;
        }
      }
      th = clamp(th + dyn, -0.3, 1.2);
      const chest = [hip[0] + 31 * Math.sin(th), hip[1] - 31 * Math.cos(th)];
      const ht = th * 0.5;
      const head = [chest[0] + 26 * Math.sin(ht), chest[1] - 26 * Math.cos(ht)];
      let hF, hB;
      if (grip) { hF = grip; hB = [grip[0] - 2.5, grip[1] + 1.5]; } else {
        const kn = ik(hip, fF, THIGH, SHIN, kHint(fF));
        const q = L2(hip, kn, 0.8);
        hF = [q[0], q[1] - 4]; hB = [q[0] - 4, q[1] - 3];
      }
      return { F, toL, pose: P({ hip, chest, head, fF, fB, kF: kHint(fF), kB: kHint(fB), hF, hB, ef: 1, eb: 1, hang: 0 }) };
    }
    // Standing pose (at x, elevation y, facing sx) expressed in the rider's local frame
    function standLocal(x, y, sx, pose, s, toL) {
      const r = {};
      for (const key of PK) r[key] = toL([x + pose[key][0] * s * sx, -y + pose[key][1] * s]);
      r.ef = pose.ef; r.eb = pose.eb; r.hang = pose.hang;
      return r;
    }
    // Get on (k 0 -> 1) or off (1 -> 0): the near leg swings over the seat with a small hop; sitting just lowers
    function swing(stand, ride, k, sit) {
      const r = Object.assign({}, mix(stand, ride, k));
      r.hF = L2(stand.hF, ride.hF, k);
      r.hB = L2(stand.hB, ride.hB, k);
      if (sit) return r;
      const lift = Math.sin(Math.PI * clamp(k * 1.25, 0, 1));
      const hop = Math.sin(Math.PI * k) * 5;
      r.fF = [r.fF[0] + lift * 6, r.fF[1] - lift * 30];
      r.kF = [r.kF[0] + lift * 10, r.kF[1] - lift * 20];
      r.hip = [r.hip[0], r.hip[1] - hop];
      r.chest = [r.chest[0], r.chest[1] - hop];
      r.head = [r.head[0], r.head[1] - hop];
      return r;
    }

    // Film style get on / sit down (k 0 -> 1; getting off and standing up play it backwards). Sitting: the knees bend
    // with the feet still planted, the hips travel back and down on an arc while the chest leans forward to balance,
    // then the body settles upright and the feet move to the rig. Mounting: the hands go to the grip first, one foot stays
    // planted while the other leg swings high over the seat, the hips cross with a small lift, then settle.
    function filmSwing(stand, ride, k, sit) {
      const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
      const r = Object.assign({}, mix(stand, ride, k));
      const kh = E.io(seg(k, sit ? 0.08 : 0.15, sit ? 0.92 : 0.85));
      const lean = Math.sin(Math.PI * kh) * (sit ? 0.42 : 0.32);
      const hop = sit ? 0 : Math.sin(Math.PI * kh) * 6;
      r.hip = [lerp(stand.hip[0], ride.hip[0], sit ? E.out(kh) : kh), lerp(stand.hip[1], ride.hip[1], sit ? E.in(kh) : kh) - hop];
      const tv = rot(L2(sub(stand.chest, stand.hip), sub(ride.chest, ride.hip), kh), lean);
      const hv = rot(L2(sub(stand.head, stand.chest), sub(ride.head, ride.chest), kh), lean * 1.15);
      r.chest = [r.hip[0] + tv[0], r.hip[1] + tv[1]];
      r.head = [r.chest[0] + hv[0], r.chest[1] + hv[1]];
      const kHands = E.sm(seg(k, 0, sit ? 0.9 : 0.5));
      r.hF = L2(stand.hF, ride.hF, kHands);
      r.hB = L2(stand.hB, ride.hB, kHands);
      if (sit) {
        const kf = E.sm(seg(k, 0.5, 1));
        r.fF = L2(stand.fF, ride.fF, kf); r.fB = L2(stand.fB, ride.fB, kf);
        // the hands rest on the thighs while the body goes down
        const lap = [r.hip[0] + 14, r.hip[1] - 2], w = Math.sin(Math.PI * k) * 0.6;
        r.hF = L2(r.hF, lap, w); r.hB = L2(r.hB, [lap[0] - 3, lap[1] + 1], w);
      } else {
        const ks = E.io(seg(k, 0.1, 0.8)), lift = Math.sin(Math.PI * ks);
        r.fF = L2(stand.fF, ride.fF, ks); r.fF = [r.fF[0] - lift * 4, r.fF[1] - lift * 40];
        r.fB = L2(stand.fB, ride.fB, E.sm(seg(k, 0.62, 1)));
        r.kF = [r.hip[0] + 26, (r.hip[1] + r.fF[1]) / 2 - 10 - lift * 8];
      }
      r.kB = L2(stand.kB, ride.kB, kh);
      if (sit) r.kF = L2(stand.kF, ride.kF, kh);
      return r;
    }

    let actorList = null; // actor beats + "receive" hand-offs, built once place targets are known
    // place: fills the named prop (or hands the item to a named actor); with no target, the nearest prop
    const placeEvents = [];
    for (const a of actors) {
      for (const b of actorBeats.get(a.id)) {
        if (b.action !== 'place') continue;
        let prop = null, actor = null;
        if (b.target && propById.has(b.target)) prop = b.target;
        else if (b.target && actorById.has(b.target)) actor = b.target;
        else if (!b.target && props.length) {
          const ax = evalActor(a, b.t0, true, 0).x;
          let bd = Infinity;
          for (const p of props) {
            const d = Math.abs(propGeom(p, b.t0).x - ax);
            if (d < bd) { bd = d; prop = p.id; }
          }
        }
        b._prop = prop;
        b._actor = actor;
        // the item lands at 65% of the gesture, which starts later when the actor first steps closer
        const at0 = evalActor(a, b.t0, true, 0);
        const aim0 = aimTarget(b.target || prop || actor, 'place', at0.x, at0.y, sizeOf(a), b.t0, 0, a, { cx: at0.x, z: at0.z || 0, scale: at0.scale ?? 1 });
        const k0 = aim0 && !at0.mounted && stepFor(at0.x, at0.y, sizeOf(a), aim0.hand) ? STEP_K : 0;
        placeEvents.push({ t: lerp(b.t0, b.t1, k0 + (1 - k0) * 0.65), prop, actor, from: a, beat: b, item: null });
      }
    }
    // The item a hand-off / placement carries: the beat's own (text or asset), else what the giver holds
    const itemOf = ev => {
      if (ev.item == null || ev._r !== ITEMS.ready) {
        ev._r = ITEMS.ready;
        ev.item = { label: 'ok', ref: '', state: '' };
        const own = beatItem(ev.beat);
        if (own.ref || own.label) ev.item = own;
        else {
          const st = evalActor(ev.from, ev.beat.t0 - 1e-4, false, 0);
          ev.item = st.ci && st.ci.ref ? st.ci : { label: st.carry || 'ok', ref: '', state: '' };
        }
      }
      return ev.item;
    };
    // The placed item of a prop at time T: { ev, d, eat } or null. A placed asset leaves the prop when a later
    // "grab -> prop" without an item of its own takes it, or when an "eat -> prop" has finished a food item.
    const grabsOn = new Map(), eatsOn = new Map();
    for (const bl of actorBeats.values()) for (const b of bl) {
      if (!b.target || !propById.has(b.target)) continue;
      const m = b.action === 'grab' ? grabsOn : b.action === 'eat' ? eatsOn : null;
      if (m) { if (!m.has(b.target)) m.set(b.target, []); m.get(b.target).push(b); }
    }
    function propItem(pid, T) {
      let cur = null;
      for (const e of placeEvents) if (e.prop === pid && T >= e.t && (!cur || e.t >= cur.t)) cur = e;
      if (!cur) return null;
      const d = itemOf(cur);
      if (!d.ref) return { ev: cur, d, eat: 0 };
      for (const b of grabsOn.get(pid) || []) {
        const own = beatItem(b), tt = lerp(b.t0, b.t1, 0.55);
        if (tt > cur.t && T >= tt && ((!own.ref && !own.label) || own.ref === d.ref)) return null;
      }
      let eat = 0;
      if (isFood(d.ref)) {
        for (const b of eatsOn.get(pid) || []) {
          if (b.t0 < cur.t) continue;
          if (T >= b.t1) return null;
          if (T > b.t0) eat = seg(T, b.t0, b.t1);
        }
      }
      return { ev: cur, d, eat };
    }
    // take -> giver: the reverse hand-off (the giver holds the item out, the taker takes it at 60% of the beat)
    for (const a of actors) {
      for (const b of actorBeats.get(a.id)) {
        if (b.action !== 'take' || !actorById.has(b.target)) continue;
        placeEvents.push({ t: lerp(b.t0, b.t1, 0.6), prop: null, actor: a.id, from: actorById.get(b.target), beat: b, item: null, take: true });
      }
    }
    // Two-person interactions: the partner gets a mirrored "_pair" beat; carry with=<actor> gives the helper a "_carry" beat
    for (const a of actors) {
      for (const b of actorBeats.get(a.id)) {
        if (ACTIONS.has(b.action) && !STATEFUL.has(b.action)) continue; // a registered custom verb wins
        const other = b.target && actorById.get(b.target);
        const kind = !other || other === a ? '' : b.action === 'wave' ? 'wave-at' : b.action === 'say' || b.action === 'talk' ? 'talk' : INTERACT[b.action] ? b.action : '';
        if (kind) pairEvents.push({ kind, a, p: other, beat: b, t0: b.t0, t1: b.t1, al: null });
        if (b.action === 'carry' && propById.has(b.args.prop)) {
          const ev = { a, p: b.args.with != null ? actorById.get(String(b.args.with)) || null : null, prop: propById.get(b.args.prop), beat: b, t0: b.t0, t1: b.t1, tx: null, side: null };
          carryEvents.push(ev);
          propBeats.get(ev.prop.id).push({ t0: b.t0, t1: b.t1, action: 'carried', ev, args: {}, text: '' });
          propBeats.get(ev.prop.id).sort((u, v) => u.t0 - v.t0);
        }
      }
    }
    actorList = new Map(actors.map(a => {
      const rec = placeEvents.filter(e => e.actor === a.id).map(e => ({ t0: e.t, t1: e.t, action: 'receive', ev: e, args: {}, text: '' }));
      const gone = placeEvents.filter(e => e.take && e.from === a).map(e => ({ t0: e.t, t1: e.t, action: 'giveup', ev: e, args: {}, text: '' }));
      const pr = pairEvents.filter(e => e.p === a).map(e => ({ t0: e.t0, t1: e.t1, action: '_pair', ev: e, args: {}, text: '' }));
      const cr = carryEvents.filter(e => e.p === a).map(e => ({ t0: e.t0, t1: e.t1, action: '_carry', ev: e, args: {}, text: '' }));
      return [a.id, actorBeats.get(a.id).concat(rec, gone, pr, cr).sort((u, v) => u.t0 - v.t0)];
    }));
    // Where two actors stand for an interaction: computed once from their places just before it starts
    function pairAlign(ev) {
      if (ev.al) return ev.al;
      ev.al = { xa: ev.a.x, xb: ev.p.x, dir: ev.p.x >= ev.a.x ? 1 : -1, xa0: ev.a.x, xb0: ev.p.x, fa: 0, pending: true };
      const pa = evalActor(ev.a, ev.t0 - 1e-4, true, 0), pb = evalActor(ev.p, ev.t0 - 1e-4, true, 0);
      const al = alignPair(ev.kind, pa.x, pb.x, sizeOf(ev.a), sizeOf(ev.p));
      const d = Math.max(Math.abs(al.xa - pa.x), Math.abs(al.xb - pb.x));
      Object.assign(al, { xa0: pa.x, xb0: pb.x, fa: d > 2 ? clamp(d / (d + 90), 0.2, 0.55) : 0 });
      ev.al = al;
      return al;
    }
    // carry: where the prop goes and which side each carrier holds
    const CARRY_LIFT = 24;
    function carryInfo(ev) {
      if (ev.tx != null) return ev;
      ev.tx = ev.prop.x;
      const g0 = propGeom(ev.prop, ev.t0 - 1e-4, 3);
      ev.px0 = g0.x; ev.py0 = g0.y;
      const m = COORD.exec(ev.beat.target || '');
      if (m) ev.tx = parseFloat(m[1]);
      else if (ev.beat.target) { const r = resolveTarget(ev.beat.target, g0.x, ev.t0, 2); if (r) ev.tx = r.x; else ev.tx = g0.x; } else ev.tx = g0.x;
      const ax = evalActor(ev.a, ev.t0 - 1e-4, true, 3).x;
      ev.side = Math.sign(ax - g0.x) || -1;
      ev.w = propBox(ev.prop.kind, ev.prop)[0];
      ev.h = topOf(ev.prop);
      return ev;
    }

    for (const e of pairEvents) pairOf.set(e.beat, e);
    // How a say / talk beat speaks: its viseme track, grapheme count and speaking time R (the typewriter's time too)
    function speechOf(b) {
      const url = typeof b.args.lipsync === 'string' ? b.args.lipsync : '';
      const rec = url ? lipsyncCues(url) : null;
      if (b._sp && b._sp.cues === (rec && rec.cues)) return b._sp;
      const text = b.text || (b.action === 'talk' ? 'ba la ma na ta pa la' : '');
      const n = graphemes(nfc(b.text || '')).length;
      const dur = Math.max(0.1, b.t1 - b.t0);
      let R = b.action === 'talk' && !b.text ? dur * 0.95 : clamp(n * 0.065, 0.35, dur * 0.8);
      const cues = rec && rec.cues && rec.cues.length ? rec.cues : null;
      if (cues) R = Math.min(dur, Math.max(...cues.map(c => c.end)));
      b._sp = { track: visemeTrack(text), n, R, cues };
      return b._sp;
    }
    const cueAt = (cues, u) => { for (const c of cues) if (u >= c.start && u < c.end) return VISEMES.includes(c.value) ? c.value : 'X'; return 'X'; };
    function evalActor(a, T, posOnly, depth, env) {
      const pal = (env && env.pal) || C;
      let x = a.x, y = a.y || 0, z = a.z || 0, sx = a.face || 1, pose = REST, carry = '', scale = 1, opacity = 1;
      let ci = null, eatK = 0, flight = null; // the carried item { label, ref, state } (ref '' = text card), eating progress, a tossed item in the air
      let seated = false, ws = null, waveK = 0, poseSet = false, bub = null;
      let mnt = null, trans = null, aim = null, look = null;
      // acting state: a floor pose that holds (lie, lieF, kneel, sit-floor), squash, the face, the mouth, effects
      let rest = null, sq = 0, vis = '', verbFace = null, lastLoco = null, activeEnd = -1, busy = false, startSt = null;
      let danceSt = null, jumpSt = null, climbSt = null, fallSt = null, getSt = null, restSt = null, carrySt = null, pairSt = null, listenSt = null;
      let baseFace = faceOn(a) ? faceParams('neutral', 1) : null, faceBeat = null, baseName = 'neutral';
      const size = sizeOf(a);
      const fx = [], draws = [], emotes = [];
      const offBeats = new Set(); // "stand" beats that got this actor off a prop
      for (const b of (actorList && actorList.get(a.id)) || actorBeats.get(a.id) || []) {
        if (T < b.t0) break;
        const done = T >= b.t1;
        const k = seg(T, b.t0, b.t1), arc = Math.sin(k * Math.PI);
        const act = b.action;
        let kk = k; // gesture progress after an optional step closer
        if (act !== 'receive' && act !== 'giveup' && act !== 'face') { if (done) activeEnd = Math.max(activeEnd, b.t1); else busy = true; }
        const gaitN = act === 'walk' ? b.args.gait || '' : gaitOfVerb(act);
        if (act === 'walk' || gaitN) {
          if (!mnt) {
            const d = resolveTarget(b.target, x, b.t1, depth) || { x, y: null };
            const dy = d.y == null ? y : d.y;
            rest = null;
            if (done) {
              if (d.x !== x) sx = d.x > x ? 1 : -1;
              if (d.x !== x) lastLoco = { t: b.t1, v: Math.abs(d.x - x) / Math.max(0.2, b.t1 - b.t0), dir: d.x > x ? 1 : -1 };
              x = d.x; y = dy;
            } else {
              ws = gaitN && gaitN !== 'walk' ? walkSegG(T, b.t0, b.t1, x, d.x, FS * size, b.args.ease ? easeOf(b) : undefined, gaitN)
                : walkSeg(T, b.t0, b.t1, x, d.x, undefined, b.args.ease ? easeOf(b) : undefined);
              if (d.x !== x) sx = ws.dir;
              y = lerp(y, dy, ws.k);
              x = ws.x;
              pose = carry ? CARRY : gaitN && GAITS[gaitN] ? GAITS[gaitN].pose : REST;
              poseSet = true;
              if (T - b.t0 < 0.22) startSt = { age: T - b.t0 }; // anticipation: a small counter-lean as the walk starts
            }
          }
        } else if (act === 'jump' && !mnt) {
          // anticipation crouch, take-off, an arc to the target (a platform lands on its top), landing
          const d = b.target ? resolveTarget(b.target, x, b.t1, depth) || { x, y: null } : { x, y: null };
          const tx = d.x, ty = d.y == null ? y : d.y;
          rest = null;
          if (tx !== x) sx = tx > x ? 1 : -1;
          const ka = cfg.prin ? 0.22 : 0.1, kl = 0.8;
          if (done) { x = tx; y = ty; } else {
            const kair = seg(k, ka, kl);
            const h = typeof b.args.h === 'number' ? clamp(b.args.h, 0, 160) : clamp(Math.abs(tx - x) * 0.16 + 14, 16, 46);
            jumpSt = { k, ka, kl, kair, t0: b.t0, t1: b.t1 };
            x = lerp(x, tx, kair);
            y = lerp(y, ty, ty > y ? E.out(kair) : E.in(kair)) + h * Math.sin(Math.PI * kair);
          }
        } else if (act === 'climb' && !mnt && propById.has(b.target)) {
          // walk to the near edge, hands on it, pull up, step onto the top
          const p = propById.get(b.target), geo = propGeom(p, b.t0, depth);
          const w = propBox(p.kind, p)[0], top = geo.y + topOf(p);
          const dir = geo.x >= x ? 1 : -1;
          const edge = geo.x - dir * (w / 2 + 9 * size), onX = geo.x - dir * Math.max(0, w / 2 - 16);
          rest = null;
          if (done) { x = onX; y = top; sx = dir; } else if (k < 0.32) {
            ws = walkSeg(T, b.t0, b.t0 + (b.t1 - b.t0) * 0.32, x, edge);
            x = ws.x; sx = ws.dir; pose = REST; poseSet = true;
          } else {
            const kc = seg(k, 0.32, 1);
            climbSt = { kc, edge: [edge + dir * 9 * size, -top], dir };
            x = lerp(edge, onX, E.soft(seg(kc, 0.5, 0.85)));
            y = lerp(y, top, E.soft(seg(kc, 0.12, 0.7)));
            sx = dir;
          }
        } else if (act === 'fall' && !mnt) {
          // stumble, fall onto the back (or the front with "forward"), stay down until getup / stand
          const fwd = !!b.args.forward;
          if (b.target) {
            const d = resolveTarget(b.target, x, b.t1, depth);
            if (d) { if (d.x !== x) sx = d.x > x ? 1 : -1; x = lerp(x, d.x, E.out(done ? 1 : seg(k, 0, 0.55))); }
          }
          if (done || k >= 0.62) rest = fwd ? 'lieF' : 'lie';
          if (!done) fallSt = { k, fwd, tImpact: lerp(b.t0, b.t1, 0.62) };
          else fallSt = { k: 1, fwd, tImpact: lerp(b.t0, b.t1, 0.62) };
        } else if ((act === 'getup' || (act === 'stand' && rest)) && !mnt) {
          if (done) { getSt = null; rest = null; } else { getSt = { k, from: rest || 'kneel' }; }
          if (act === 'stand') offBeats.add(b);
        } else if ((act === 'kneel' || act === 'lie' || act === 'sit-floor') && !mnt) {
          const mode = act === 'sit-floor' ? 'sitfloor' : act;
          if (done) { rest = mode; restSt = null; } else { restSt = { mode, k, from: rest }; }
        } else if ((act === 'carry' || act === '_carry') && !mnt) {
          const ev = act === 'carry' ? carryEvents.find(e => e.beat === b) : b.ev;
          if (ev) {
            carryInfo(ev);
            const side = act === 'carry' ? ev.side : -ev.side;
            const off = ev.w / 2 + 11 * size, dur = b.t1 - b.t0;
            const gx0 = ev.px0 + side * off, gx1 = ev.tx + side * off;
            rest = null;
            if (done) { x = gx1; sx = -side; } else {
              if (k < 0.2) { ws = walkSeg(T, b.t0, b.t0 + dur * 0.2, x, gx0); x = ws.x; sx = Math.abs(gx0 - x) > 3 ? ws.dir : -side; } else if (k < 0.32) { x = gx0; sx = -side; } else if (k < 0.86) { ws = walkSeg(T, b.t0 + dur * 0.32, b.t0 + dur * 0.86, gx0, gx1); x = ws.x; sx = -side; } else { x = gx1; sx = -side; }
              pose = REST; poseSet = true;
              carrySt = { ev, side, k };
            }
          }
        } else if ((act === '_pair' || pairOf.has(b)) && !mnt) {
          // both actors step to their places (alignPair), face each other, then act; push / pull move the partner
          const ev = act === '_pair' ? b.ev : pairOf.get(b);
          const al = pairAlign(ev);
          const isA = act !== '_pair';
          const x1 = isA ? al.xa : al.xb, dur = b.t1 - b.t0;
          const faceTo = isA ? al.dir : -al.dir;
          let disp = 0, r0 = 0, r1 = 0;
          if (ev.kind === 'push' && !isA) { disp = al.dir * PUSH_D; r0 = 0.45; r1 = 0.75; }
          if (ev.kind === 'pull') { disp = -al.dir * (isA ? 10 : PULL_D); r0 = 0.35; r1 = 0.8; }
          if (al.gap || disp) rest = null;
          if (done) { x = x1 + disp; if (al.gap) sx = faceTo; } else if (k < al.fa) {
            ws = walkSeg(T, b.t0, b.t0 + dur * al.fa, x, x1);
            x = ws.x; sx = ws.dir; pose = REST; poseSet = true;
          } else {
            const ta = b.t0 + dur * (al.fa + (1 - al.fa) * r0), tb = b.t0 + dur * (al.fa + (1 - al.fa) * r1);
            if (disp && T > ta) { ws = walkSeg(T, ta, tb, x1, x1 + disp, undefined, E.out3); x = ws.x; } else x = x1;
            if (al.gap || ev.kind === 'wave-at' || ev.kind === 'talk') sx = faceTo;
            if (!isA) pairSt = { ev, isA, k: seg(k, al.fa, 1), b };
          }
          if (isA && !done && k >= al.fa) pairSt = { ev, isA, k: seg(k, al.fa, 1), b };
        } else if (act === 'tween') {
          const kk2 = done ? 1 : easeOf(b)(k);
          if (!mnt) {
            if (typeof b.args.x === 'number') x = lerp(x, b.args.x, kk2);
            if (typeof b.args.y === 'number') y = Math.max(0, lerp(y, b.args.y, kk2));
            if (typeof b.args.z === 'number') z = lerp(z, b.args.z, kk2);
          }
          if (typeof b.args.scale === 'number') scale = lerp(scale, b.args.scale, kk2);
          if (typeof b.args.opacity === 'number') opacity = lerp(opacity, b.args.opacity, kk2);
        } else if (seatBeat(b) && !mnt) {
          // walk to the seat, then swing a leg over it (ride) or sit down on it
          const m = { p: propById.get(b.target), pass: !!b.args.passenger, sit: act === 'sit', sx };
          let F = rideFrame(m, Math.min(T, b.t1), size, depth);
          const standX = F.seatC[0];
          const d = Math.abs(standX - x);
          if (d > 3) { m.sx = standX > x ? 1 : -1; F = rideFrame(m, Math.min(T, b.t1), size, depth); }
          const wf = d > 3 ? clamp(d / (d + 70), 0.25, 0.6) : 0;
          if (done) { mnt = m; trans = null; } else if (k < wf) {
            ws = walkSeg(T, b.t0, b.t0 + (b.t1 - b.t0) * wf, x, standX);
            sx = ws.dir; x = ws.x;
            pose = carry ? CARRY : REST; poseSet = true;
          } else { x = standX; sx = F.f; trans = { m, k: E.soft(seg(k, wf, 1)), y0: y }; }
        } else if (mnt && (act === 'dismount' || act === 'stand')) {
          // swing off (or stand up), then walk to the target if one is given
          if (act === 'stand') offBeats.add(b);
          const F = rideFrame(mnt, T, size, depth);
          const offX = mnt.sit ? F.seatC[0] + F.f * 10 * FS * size : F.seatC[0];
          const tg = b.target ? resolveTarget(b.target, offX, b.t1, depth) : null;
          const tx = tg ? tg.x : offX;
          const d = Math.abs(tx - offX);
          const wf = d > 3 ? clamp(d / (d + 70), 0.25, 0.6) : 0;
          const ground = F.geo.y;
          const was = mnt;
          mnt = null;
          if (done) { x = tx; y = ground; sx = tx !== offX ? (tx > offX ? 1 : -1) : F.f; } else if (k < 1 - wf) {
            trans = { m: was, k: 1 - E.soft(seg(k, 0, 1 - wf)), y0: ground };
            x = offX; y = ground; sx = F.f;
          } else {
            trans = null;
            ws = walkSeg(T, b.t0 + (b.t1 - b.t0) * (1 - wf), b.t1, offX, tx);
            x = ws.x; sx = ws.dir; y = ground;
            pose = carry ? CARRY : REST; poseSet = true;
          }
        }
        if (done && trans && (seatBeat(b) || act === 'dismount' || offBeats.has(b))) trans = null;
        // reach, grab, place and type step closer first when the target is out of reach
        if ((STEPPING.has(act) || act === 'take') && !mnt && !trans) {
          const tid = act === 'place' ? b.target || b._prop || b._actor : b.target;
          const at0 = tid ? aimTarget(tid, act === 'take' ? 'grab' : act, x, y, size, b.t0, depth, a, { cx: x, z, scale }) : null;
          const dx = at0 ? stepFor(x, y, size, at0.hand) : 0;
          if (dx) {
            const te = b.t0 + (b.t1 - b.t0) * STEP_K;
            if (T >= te) x += dx; else {
              ws = walkSeg(T, b.t0, te, x, x + dx);
              x = ws.x; sx = ws.dir;
              pose = carry ? CARRY : REST; poseSet = true;
            }
            kk = seg(k, STEP_K, 1);
          }
        }
        if (posOnly) continue;
        const custom = !STATEFUL.has(act) && ACTIONS.get(act);
        const tg = b.target ? resolveTarget(b.target, x, b.t0, depth) : null;
        const face = () => { if (tg && !mnt) { const tx = tg.px ?? tg.x; if (tx !== x) sx = tx > x ? 1 : -1; } };
        // the thing this beat is about, at the current time (a moving target is followed)
        const looks = !done && b.target && !['walk', 'tween', 'mount', 'dismount', 'sit', 'stand', 'receive'].includes(act) && !custom;
        const aimId = AIMED.has(act) ? (act === 'place' ? b.target || b._prop || b._actor : b.target) : looks ? b.target : '';
        const frame = mnt ? (F => ({ cx: F.geo.x, z: F.geo.z, scale: F.geo.scale }))(rideFrame(mnt, T, size, depth)) : { cx: x, z, scale };
        const at = aimId && !done ? aimTarget(aimId, AIMED.has(act) ? act : 'point', mnt ? frame.cx : x, y, size, T, depth, a, frame) : null;
        if (at && !mnt && !trans && Math.abs(at.hand[0] - x) > 2) sx = at.hand[0] > x ? 1 : -1;
        if (custom) {
          face();
          if (!done) {
            const ctx = { R: VZ.motionRig, pal, T, t: env ? env.t : 0, k, arc, text: b.text, tone: b.tone, args: b.args, target: tg, actor: { id: a.id, x, y, sx, size } };
            if (typeof custom.pose === 'function') {
              const ps = custom.pose(k, ctx);
              if (ps) { pose = P(ps); poseSet = true; }
            } else if (custom.pose) { pose = mix(REST, custom.pose, arc); poseSet = true; }
            if (typeof custom.draw === 'function') draws.push({ fn: custom.draw, k, ctx });
          }
        } else if (act === 'receive') {
          ci = itemOf(b.ev); carry = carryStr(ci, 'ok');
        } else if (act === 'giveup') {
          carry = ''; ci = null;
        } else if (act === 'take') {
          face();
          if (!done && kk > 0.4) verbFace = { name: 'happy', k: 0.6, w: Math.sin(kk * Math.PI) };
        } else if (act === 'face') {
          // a face holds after its beat (the range is the blend time); explicit faces bring their manga mark along
          const tgt = faceParams(b.args.expr, (b.args.k ?? 1) * (0.75 + 0.25 * cfg.ex));
          if (baseFace) baseFace = done ? tgt : blendFace(baseFace, tgt, E.soft(k));
          if (done || k >= 0.5) baseName = b.args.expr;
          faceBeat = b;
          const mark = { angry: 'anger-vein', scared: 'sweat', sleepy: 'zzz', surprised: 'exclamation', confused: 'question', love: 'hearts' }[b.args.expr];
          const hold = Math.max(b.t1 - b.t0, 1.8);
          if (mark && !b.args.quiet && T < b.t0 + hold) emotes.push({ kind: mark, age: T - b.t0, k: 1 - E.soft(seg(T, b.t0 + hold - 0.3, b.t0 + hold)) });
        } else if (act === 'jump') {
          if (!done && jumpSt) {
            const { ka, kl, kair } = jumpSt;
            if (k < ka) pose = mix(REST, CROUCH, E.soft(k / ka) * (0.6 + 0.4 * Math.min(1, cfg.ex)));
            else if (k < kl) pose = kair < 0.18 ? mix(CROUCH, LAUNCH, E.out(kair / 0.18)) : kair < 0.7 ? mix(LAUNCH, AIR, E.soft(seg(kair, 0.18, 0.5))) : mix(AIR, LAUNCH, E.soft(seg(kair, 0.7, 1)) * 0.7);
            else pose = mix(LAND, REST, E.soft(seg(k, kl + 0.05, 1)));
            poseSet = true;
            if (cfg.prin) {
              sq = -0.16 * cfg.ex * Math.sin(Math.PI * seg(kair, 0, 0.25)) + 0.3 * cfg.ex * Math.sin(Math.PI * seg(k, kl, kl + 0.14));
              if (k >= kl) { const tl = lerp(jumpSt.t0, jumpSt.t1, kl), xx = x, yy = -y; fx.push(g => drawFxLocal(g, 'dust', xx, yy, T, T - tl, 1 - seg(T - tl, 0.6, 1.2), 0.8, pal, sx)); }
            }
            verbFace = { name: k < kl && k >= ka ? 'surprised' : 'happy', k: 0.6, w: Math.min(1, k * 5, (1 - k) * 4) };
          }
        } else if (act === 'climb') {
          if (!done && climbSt) {
            const kc = climbSt.kc;
            pose = kc < 0.75 ? mix(REST, CROUCH, Math.sin(Math.PI * Math.min(1, kc / 0.75)) * 0.8) : mix(CROUCH, REST, E.soft(seg(kc, 0.75, 1)) * 0.2 + 0.8 * E.soft(seg(kc, 0.75, 1)));
            poseSet = true;
            const w = E.soft(seg(kc, 0, 0.15)) * (1 - E.soft(seg(kc, 0.6, 0.85)));
            aim = { act: 'reach', at: { hand: climbSt.edge }, w, b, both: true };
            verbFace = { name: 'thinking', k: 0.4, w };
          }
        } else if (act === 'fall') {
          if (fallSt && !done) {
            const fk = fallSt.k, lie = fallSt.fwd ? LIE_F : LIE;
            const stumble = fallSt.fwd ? mix(REST, REACH, 0.8) : STUMBLE;
            if (fk < 0.3) pose = mix(REST, stumble, E.soft(fk / 0.3));
            else if (fk < 0.62) pose = mix(stumble, lie, E.in(seg(fk, 0.3, 0.62)));
            else pose = lie;
            if (fk < 0.3) pose = Object.assign({}, pose, { hF: [pose.hF[0] + Math.sin(T * 22) * 5, pose.hF[1]], hB: [pose.hB[0] - Math.sin(T * 22) * 5, pose.hB[1]] });
            poseSet = true;
            if (cfg.prin && fk >= 0.62) sq = 0.22 * cfg.ex * Math.sin(Math.PI * seg(T - fallSt.tImpact, 0, 0.18));
          }
          if (fallSt && T >= fallSt.tImpact && T - fallSt.tImpact < 1.2) {
            const ti = fallSt.tImpact, xx = x + (fallSt.fwd ? 1 : -1) * sx * 24 * FS * size, yy = -y;
            fx.push(g => drawFxLocal(g, 'dust', xx, yy, T, T - ti, 1 - seg(T - ti, 0.7, 1.2), 1, pal, sx));
          }
          if (!done) verbFace = { name: fallSt && fallSt.k < 0.62 ? 'surprised' : 'sad', k: 0.9, w: 1 };
          else if (T - b.t1 < 1.5) verbFace = { name: 'sad', k: 0.6, w: 1 - seg(T - b.t1, 1, 1.5) };
        } else if (act === 'getup' || (act === 'stand' && getSt && offBeats.has(b))) {
          if (getSt && !done) {
            const from = getSt.from, g = getSt.k;
            const keys = from === 'lie' || from === 'lieF' ? [[0, from === 'lie' ? LIE : LIE_F], [0.35, SIT_FLOOR], [0.62, KNEEL], [0.82, CROUCH], [1, REST]]
              : from === 'sitfloor' ? [[0, SIT_FLOOR], [0.45, KNEEL], [0.75, CROUCH], [1, REST]] : [[0, KNEEL], [0.55, CROUCH], [1, REST]];
            pose = seq(g, keys); poseSet = true;
          }
        } else if (act === 'kneel' || act === 'lie' || act === 'sit-floor') {
          if (restSt && !done) {
            const target = restSt.mode === 'lie' ? LIE : restSt.mode === 'kneel' ? KNEEL : SIT_FLOOR;
            pose = restSt.mode === 'lie' ? seq(restSt.k, [[0, REST], [0.5, SIT_FLOOR], [1, LIE]]) : mix(REST, target, E.soft(restSt.k));
            poseSet = true;
          }
          if (act === 'lie' && T >= b.t1 - 0.2) verbFace = { name: 'sleepy', k: 1, w: 1 };
        } else if (act === 'nod' || act === 'listen') {
          face();
          if (!done) listenSt = { w: Math.min(1, k * 5, (1 - k) * 5), t0: b.t0 };
        } else if (act === 'cry' || act === 'laugh') {
          if (!done) {
            verbFace = { name: act, k: 1, w: Math.min(1, k * 4, (1 - k) * 4) };
            const shake = act === 'laugh' ? Math.abs(Math.sin(T * 14)) * 2.2 : Math.sin(T * 9) * 0.8;
            pose = Object.assign({}, act === 'cry' ? mix(REST, TIRED, 0.6) : REST, {});
            pose.head = [pose.head[0], pose.head[1] + shake]; pose.chest = [pose.chest[0], pose.chest[1] + shake * 0.6];
            if (act === 'cry') { pose.hF = mix(REST, CHIN, 0.9).hF; }
            poseSet = true;
          }
        } else if (act === 'grab') {
          face();
          // no item of its own: take what is lying on the target prop (a placed asset), else a plain "#1" card
          let gi = beatItem(b);
          if (!gi.ref && !gi.label && b.target && propById.has(b.target)) { const pi = propItem(b.target, lerp(b.t0, b.t1, 0.55) - 1e-4); if (pi && pi.d.ref) gi = pi.d; }
          if (done) { ci = gi; carry = carryStr(gi, '#1'); }
          else {
            const w = Math.sin(kk * Math.PI);
            pose = mix(REST, REACH, w); poseSet = true;
            if (kk > 0.5) { ci = gi; carry = carryStr(gi, '#1'); }
            if (at) aim = { act, at, w, b };
          }
        } else if (act === 'place') {
          const ptx = at ? at.hand[0] : b._prop ? propGeom(propById.get(b._prop), b.t0).x : b._actor ? evalActor(actorById.get(b._actor), b.t0, true, depth + 1).x : null;
          if (ptx != null && ptx !== x && !mnt) sx = ptx > x ? 1 : -1;
          const pown = beatItem(b);
          if (!done && !carry && pown.ref && T < lerp(b.t0, b.t1, 0.65)) { ci = pown; carry = carryStr(pown, ''); } // an asset named on the beat is in the hand until it lands
          if (done) { carry = ''; ci = null; }
          else if (at) {
            const w = kk < 0.65 ? E.soft(kk / 0.65) : 1 - E.soft(seg(kk, 0.65, 1));
            pose = mix(CARRY, REACH, w); poseSet = true;
            if (kk > 0.65) { carry = ''; ci = null; }
            aim = { act, at, w, b };
            const sp = at.hand, kp = seg(kk, 0.55, 1);
            fx.push(g => sparks(g, sp[0], sp[1] - 6, kp, 15, 5, pal.greenInk));
          } else {
            pose = mix(CARRY, REACH, k); poseSet = true;
            if (k > 0.65) { carry = ''; ci = null; }
            const xx = x + sx * 22, yy = -88 * size - y;
            fx.push(g => sparks(g, xx, yy, k, 15, 5, pal.greenInk));
          }
        } else if (act === 'toss') {
          face();
          // an asset item (named on the beat, else the carried one) flies as itself; text items keep the paper plane
          const own = beatItem(b);
          const ti = own.ref ? own : ci && ci.ref ? ci : null;
          if (ti && ti === ci && (done || k > 0.2)) { carry = ''; ci = null; }
          if (!done) {
            pose = mix(REST, POINT, arc); poseSet = true;
            if (at) aim = { act, at, w: arc, b, k, item: ti };
            else {
              const tx = tg ? tg.px ?? tg.x : x + sx * 140;
              const ty = tg ? -((tg.py || 0) + (tg.top || 60) * 0.7) : -70;
              const from = [x + sx * 22, -84 * size - y];
              const kp = seg(k, 0.2, 1);
              if (ti) {
                const fl = { ref: ti.ref, state: ti.state, label: ti.label, from, to: [tx, ty], k: kp, size };
                flight = fl;
                fx.push(g => drawFlight(g, pal, fl));
              } else fx.push(g => plane(g, from, [tx, ty], kp, 42, 1.05));
            }
            if (b.text && k > 0.55) {
              const kb = Math.sin(seg(k, 0.55, 1) * Math.PI);
              const tx = at ? at.label[0] : tg ? tg.px ?? tg.x : x + sx * 140;
              const by = at ? at.label[1] : tg ? -((tg.py || 0) + (tg.top || 60)) - 10 : -90;
              fx.push(g => bubble(g, tx, by, b.text, kb, toneBubble(pal, b.tone)));
            }
          }
        } else if (act === 'point') {
          face();
          if (!done) {
            const w = E.soft(Math.min(1, k * 4)) * (1 - E.soft(seg(k, 0.82, 1)));
            pose = mix(REST, POINT, at ? w : arc); poseSet = true;
            if (at) aim = { act, at, w, b, k };
          }
        } else if (act === 'reach') {
          face();
          if (!done) {
            const w = E.soft(Math.min(1, kk * 3)) * (1 - E.soft(seg(kk, 0.75, 1)));
            pose = mix(REST, REACH, w); poseSet = true;
            if (at) aim = { act, at, w, b };
          }
        } else if (act === 'eat') {
          face();
          // a carried food asset is eaten when the beat has no target: it is raised to the mouth bite by bite
          const meal = !b.target && ci && ci.ref && isFood(ci.ref);
          if (!done) {
            // spoonfuls: the hand goes between the bowl (target) and the mouth, about one bite per 1.2 s
            const n = Math.max(1, Math.round((b.t1 - b.t0) / 1.2));
            const bite = at ? 0.5 - 0.5 * Math.cos(kk * TAU * n) : 1;
            if (meal) { pose = CARRY; poseSet = true; eatK = kk; }
            aim = { act, at, w: clamp(Math.min(kk * 5, (1 - kk) * 5), 0, 1), b, bite: meal ? 0.5 - 0.5 * Math.cos(kk * TAU * n) : bite, meal };
          } else if (meal) { carry = ''; ci = null; }
        } else if (act === 'type') {
          if (!done) {
            pose = mix(REST, Math.sin(T * 24) > 0 ? TYPE_A : TYPE_B, Math.min(1, kk * 6, (1 - kk) * 6)); poseSet = true;
            if (at) {
              const j = Math.sin(T * 24) > 0 ? -1.6 : 1.6;
              aim = { act, at: { hand: [at.hand[0], at.hand[1] + j], label: at.label }, w: clamp(Math.min(kk * 6, (1 - kk) * 6), 0, 1), b };
            } else if (!b.text) {
              const xx = x + sx * (pose.hF[0] + 6) * FS * size, yy = pose.hF[1] * FS * size - y - 10;
              fx.push(g => floatText(g, '{ }', xx, yy, (k * 2) % 1, pal.accent, 11));
            }
          }
        } else if (act === 'think') {
          if (!done) {
            pose = mix(REST, CHIN, arc); poseSet = true;
            if (!b.text) {
              const hx = x + sx * 10, hy = -124 * size - y;
              fx.push(g => {
                for (let i = 0; i < 3; i++) {
                  const ki = clamp(arc * 3 - i, 0, 1);
                  if (ki <= 0) continue;
                  circle(g, hx + sx * i * 7, hy - i * 7, (1.8 + i * 1.3) * ki);
                  inkFill(g, pal.paper, 1.2, pal.muted);
                }
              });
            }
          }
        } else if (act === 'shrug') {
          if (!done) { pose = mix(REST, SHRUG, arc); poseSet = true; }
        } else if (act === 'celebrate' || act === 'cheer') {
          if (!done) { pose = mix(REST, CELEBRATE, E.back(Math.min(1, k * 2)) * (1 - E.soft(Math.max(0, (k - 0.78) / 0.22)))); poseSet = true; }
        } else if (act === 'wave') {
          if (!done) waveK = clamp(Math.min(k * 5, (1 - k) * 5), 0, 1);
        } else if (act === 'sit' && !seatBeat(b)) {
          seated = true;
          if (!done) { pose = mix(REST, SIT, E.soft(Math.min(1, k * 1.5))); poseSet = true; }
        } else if (act === 'stand' && !offBeats.has(b)) {
          if (done) seated = false;
          else { pose = mix(SIT, REST, E.soft(k)); poseSet = true; seated = true; }
        }
        if (at && !done) look = { pt: at.hand, w: Math.max(aim && aim.b === b ? aim.w : 0, Math.min(1, k * 5, (1 - k) * 5)) };
        if (!done && b.text && !NO_BUBBLE.has(act) && !(custom && custom.bubble === false)) {
          bub = { text: b.text, tone: b.tone, k: arc, at: at && (act === 'point' || act === 'reach') ? at.label : null };
        }
        if (!done && (act === 'say' || act === 'talk') && !custom) {
          // lip-sync: the mouth follows the text (or a Rhubarb JSON), and the bubble types along with it
          const sp = speechOf(b), u = T - b.t0;
          if (u < sp.R) vis = sp.cues ? cueAt(sp.cues, u) : visemeAt(sp.track, act === 'talk' && !b.text ? (u % 1.6) / 1.6 : u / sp.R);
          if (bub && cfg.tw && b.args.typewriter !== false && !(env && env.noType)) bub.shown = Math.ceil(sp.n * clamp(u / sp.R, 0, 1));
          if (act === 'talk' || b.target) face();
        }
        if (act === 'dance' && !done && !custom) danceSt = { t0: b.t0, w: Math.min(1, k * 6, (1 - k) * 6), ph: 0 };
        if (act === 'bow' && !done && !pairOf.has(b)) { const w = E.soft(seg(k, 0, 0.35)) * (1 - E.soft(seg(k, 0.65, 1))); pose = mix(pose, BOW, w); poseSet = true; verbFace = { name: 'happy', k: 0.4, w }; }
        const auto = !done && !custom && AUTO_FACE[act];
        if (auto && !verbFace) verbFace = { name: auto[0], k: auto[1], w: clamp(Math.min(k * 5, (1 - k) * 5), 0, 1) };
      }
      // the receiver of a hand-off reaches out to meet the giver
      if (!posOnly && !aim && depth < 2) {
        for (const ev of placeEvents) {
          if (ev.actor !== a.id || T < ev.beat.t0 || T >= ev.beat.t1) continue;
          const gp = evalActor(ev.from, T, true, depth + 1);
          const s0 = FS * size;
          const w = Math.sin(seg(T, ev.beat.t0, ev.beat.t1) * Math.PI);
          if (!mnt && !trans && gp.x !== x) sx = gp.x > x ? 1 : -1;
          aim = { act: 'reach', at: { hand: [(gp.x + x) / 2, -(y + 58 * s0)] }, w };
          look = { pt: aim.at.hand, w };
        }
      }
      // the giver of a "take" holds the item out until it is taken
      if (!posOnly && !aim && depth < 2) {
        for (const ev of placeEvents) {
          if (!ev.take || ev.from !== a || T < ev.beat.t0 || T >= ev.beat.t1) continue;
          const gp = evalActor(actorById.get(ev.actor), T, true, depth + 1);
          const w = T < ev.t ? E.soft(seg(T, ev.beat.t0, ev.t)) : 1 - E.soft(seg(T, ev.t, ev.beat.t1));
          if (!mnt && !trans && gp.x !== x) sx = gp.x > x ? 1 : -1;
          aim = { act: 'reach', at: { hand: [(gp.x + x) / 2, -(y + 58 * FS * size)] }, w };
          look = { pt: aim.at.hand, w };
        }
      }
      if (posOnly) {
        if (mnt) { const F = rideFrame(mnt, T, size, depth); return { x: F.ox, y: -F.oy, z: F.geo.z, cx: F.geo.x, mounted: mnt.p.id }; }
        return { x, y, z, scale };
      }
      if (!poseSet && seated) pose = SIT;
      if (!poseSet && rest) pose = REST_POSE[rest];
      if (ws) pose = ws.gait && GAITS[ws.gait] ? gaitLegs(pose, ws, sx, !carry && !aim) : film.smooth ? filmWalk(pose, ws, sx, !carry && !aim) : applyWalk(pose, ws, sx, !carry && !aim);
      let ride = null;
      if (mnt || trans) {
        const m = mnt || trans.m;
        const R = ridePose(m, T, size, depth);
        let rp = R.pose;
        if (trans) rp = (film.smooth ? filmSwing : swing)(standLocal(x, trans.y0, R.F.f, carry ? CARRY : REST, R.F.s, R.toL), rp, trans.k, m.sit);
        pose = rp;
        x = R.F.ox; y = -R.F.oy; sx = R.F.f; z = R.F.geo.z;
        ride = { p: m.p, m, F: R.F, k: trans ? trans.k : 1 };
        seated = false;
      }
      const s = FS * size;
      const toL = c => [(c[0] - x) / (s * sx), (c[1] + y) / s];
      const envAt = (kp, a0, a1, b0, b1) => E.soft(seg(kp, a0, a1)) * (1 - E.soft(seg(kp, b0, b1)));
      if (carrySt && !ride) {
        const ev = carrySt.ev, geo = propGeom(ev.prop, T, depth);
        const w = envAt(carrySt.k, 0.1, 0.2, 0.9, 1);
        const grip = [geo.x + carrySt.side * (ev.w / 2 - 2), -(geo.y + ev.h * 0.5)];
        if (!aim) aim = { act: 'reach', at: { hand: grip }, w, both: true };
        look = { pt: grip, w: w * 0.4 };
        verbFace = { name: 'tired', k: 0.35, w };
      }
      if (pairSt && !ride && depth < 3) {
        const { ev, isA } = pairSt, kp = pairSt.k, other = isA ? ev.p : ev.a;
        const op = evalActor(other, T, true, depth + 1);
        const mid = (x + op.x) / 2, dirTo = op.x >= x ? 1 : -1;
        look = { pt: [op.x, -(op.y + 100 * FS * sizeOf(other))], w: 0.5 };
        if (ev.kind === 'handshake') {
          const w = envAt(kp, 0, 0.2, 0.82, 1);
          const pump = kp > 0.25 && kp < 0.75 ? Math.sin((kp - 0.25) * TAU * 3) * 2.4 : 0;
          aim = { act: 'reach', at: { hand: [mid, -(y + 60 * s) + pump] }, w, upright: true };
          verbFace = { name: 'happy', k: 0.7, w };
        } else if (ev.kind === 'high-five') {
          const w = envAt(kp, 0, 0.4, 0.62, 1), hy = -(y + 114 * s);
          aim = { act: 'reach', at: { hand: [mid, hy] }, w, upright: true };
          if (isA && kp > 0.4 && kp < 0.75) { const kq = seg(kp, 0.4, 0.75); fx.push(g => sparks(g, mid, hy - 4, kq, 18, 7, pal.amber)); }
          verbFace = { name: kp > 0.42 ? 'laugh' : 'happy', k: 0.8, w };
        } else if (ev.kind === 'hug') {
          const w = envAt(kp, 0, 0.3, 0.8, 1);
          aim = { act: 'reach', at: { hand: [op.x + dirTo * 7, -(y + 72 * s)] }, w, both: true, upright: true };
          pose = Object.assign({}, pose, { head: [pose.head[0] + 3 * w, pose.head[1] + 2 * w] });
          verbFace = { name: 'laugh', k: 0.45, w };
        } else if (ev.kind === 'bow') {
          const d = isA ? 0 : 0.12, w = envAt(kp, d, d + 0.35, 0.65 + d * 0.5, 1);
          pose = mix(pose, BOW, w); look = null;
          verbFace = { name: 'happy', k: 0.5, w };
        } else if (ev.kind === 'push') {
          if (isA) {
            pose = mix(pose, LEANBACK, envAt(kp, 0, 0.26, 0.3, 0.42) * 0.7 * cfg.ex);
            aim = { act: 'reach', at: { hand: [op.x - dirTo * 9, -(y + 80 * s)] }, w: envAt(kp, 0.3, 0.45, 0.62, 0.9), both: true, upright: true };
            verbFace = { name: 'angry', k: 0.8, w: envAt(kp, 0, 0.2, 0.8, 1) };
          } else {
            const w = envAt(kp, 0.42, 0.55, 0.8, 1);
            pose = mix(pose, RECOIL, w);
            verbFace = { name: 'surprised', k: 1, w: envAt(kp, 0.38, 0.5, 0.85, 1) };
          }
        } else if (ev.kind === 'pull') {
          const w = envAt(kp, 0.05, 0.3, 0.82, 1);
          aim = { act: 'reach', at: { hand: [mid, -(y + 62 * s)] }, w, both: isA, upright: true };
          if (isA) { pose = mix(pose, LEANBACK, envAt(kp, 0.3, 0.45, 0.8, 1)); verbFace = { name: 'angry', k: 0.5, w }; } else { pose = mix(pose, REACH, envAt(kp, 0.3, 0.45, 0.8, 1) * 0.6); verbFace = { name: 'surprised', k: 0.9, w }; }
        } else if (ev.kind === 'dance') {
          danceSt = { t0: ev.t0, w: envAt(kp, 0, 0.1, 0.9, 1), ph: isA ? 0 : 0.5 };
        } else if (ev.kind === 'wave-at') {
          if (!isA) {
            const w = envAt(kp, 0, 0.15, 0.85, 1);
            verbFace = { name: 'happy', k: 0.7, w };
            if (ev.beat.args.back) waveK = Math.max(waveK, clamp(Math.min((kp - 0.25) * 5, (1 - kp) * 5), 0, 1));
          }
        } else if (ev.kind === 'talk' && !isA) listenSt = listenSt || { w: envAt(kp, 0, 0.1, 0.9, 1), t0: ev.t0 };
      }
      if (danceSt && !ride) {
        const ph = (T - danceSt.t0) * 2 + danceSt.ph, st = Math.sin(Math.PI * ph);
        let dp = mix(DANCE_A, DANCE_B, 0.5 - 0.5 * Math.cos(Math.PI * ph));
        const bob = -Math.abs(Math.sin(Math.PI * ph)) * 2.5;
        dp = shift(dp, Math.sin(Math.PI * ph) * 2, bob, ['hip', 'chest', 'head', 'hF', 'hB']);
        dp.fF = [dp.fF[0] + 2, -2.5 - Math.max(0, st) * 8]; dp.fB = [dp.fB[0] - 2, -2.5 - Math.max(0, -st) * 8];
        pose = mix(pose, dp, danceSt.w);
        verbFace = { name: 'laugh', k: 0.6, w: danceSt.w };
      }
      if (aim) {
        let tL = aim.at ? toL(aim.at.hand) : null;
        if (aim.act === 'eat') {
          const c = pose.chest, hd = [pose.head[0] - c[0], pose.head[1] - c[1]], hl = Math.hypot(hd[0], hd[1]) || 1;
          const mouth = [c[0] + (hd[0] / hl) * 17 + 7, c[1] + (hd[1] / hl) * 17 + 3];
          tL = tL ? L2(tL, mouth, aim.bite) : aim.meal ? L2(pose.hF, mouth, aim.bite) : mouth;
          pose = aimArm(pose, tL, 'reach', aim.w, ride ? (ride.m.sit ? 'lean' : false) : 'lean');
        } else pose = aimArm(pose, tL, aim.act, aim.w, ride ? (ride.m.sit ? 'lean' : false) : aim.upright ? false : true);
        if (aim.both && tL) pose = Object.assign({}, pose, { hB: L2(pose.hB, [pose.hF[0] - 3, pose.hF[1] + 4], aim.w), hang: lerp(pose.hang ?? 1, 0, aim.w) });
      }
      if (look) pose = gaze(pose, toL(look.pt), look.w);
      if (aim && (aim.act === 'point' || aim.act === 'toss')) {
        const J = figJoints(pose, x, -y, s, sx);
        const hw = J.W(J.handF), tp = aim.at.hand;
        if (aim.act === 'point') {
          const ka = E.soft(seg(aim.k, 0.12, 0.5)) * (1 - E.soft(seg(aim.k, 0.82, 1)));
          const [, ink] = toneColors(pal, aim.b.tone);
          const d = Math.hypot(tp[0] - hw[0], tp[1] - hw[1]);
          if (d > 26) {
            const u = [(tp[0] - hw[0]) / d, (tp[1] - hw[1]) / d];
            const p0 = [hw[0] + u[0] * 6, hw[1] + u[1] * 6], p1 = [tp[0] - u[0] * 10, tp[1] - u[1] * 10];
            fx.push(g => { g.save(); g.globalAlpha *= ka; arrow(g, [p0, p1], { k: ka, lw: 1.5, col: ink, head: 6 }); g.restore(); });
          }
        } else {
          const kp = seg(aim.k, 0.2, 1);
          if (aim.item) {
            const fl = { ref: aim.item.ref, state: aim.item.state, label: aim.item.label, from: hw, to: tp, k: kp, size };
            flight = fl;
            fx.push(g => drawFlight(g, pal, fl));
          } else fx.push(g => plane(g, hw, tp, kp, 42, 1.05));
        }
      }
      // ---- the animation principles (secondary motion), then the face ----
      const ex = cfg.ex;
      let fidLook = null;
      if (cfg.prin && !ride && !rest && !seated) {
        // anticipation: a short counter-lean as a walk starts
        if (startSt && ws) { const w = Math.sin(Math.PI * clamp(startSt.age / 0.22, 0, 1)) * ex; pose = shift(pose, -3 * w, 1.2 * w, ['head', 'chest', 'hF', 'hB']); }
        // follow-through: the head and arms swing on and settle after a stop
        if (lastLoco && lastLoco.t != null && !ws) {
          const tau = T - lastLoco.t;
          if (tau >= 0 && tau < 0.9) {
            const A = Math.min(1, lastLoco.v / 90) * 3.6 * ex, f = sx === lastLoco.dir ? 1 : -1, dmp = Math.exp(-5 * tau);
            const o = A * dmp * Math.sin(11 * tau), oh = A * 1.4 * dmp * Math.sin(11 * tau - 0.7);
            pose = Object.assign({}, pose, {
              head: [pose.head[0] + f * o, pose.head[1]], chest: [pose.chest[0] + f * o * 0.5, pose.chest[1]],
              hF: [pose.hF[0] + f * oh, pose.hF[1]], hB: [pose.hB[0] + f * oh, pose.hB[1]],
            });
          }
        }
        // secondary action: after 2 s of standing idle, shift weight, look around, scratch the head or tap a foot
        const idle = T - Math.max(0, activeEnd);
        if (!busy && !ws && !aim && !look && idle > 2) {
          const per = 3.4, u = (idle - 2) / per, c = Math.floor(u), f = u - c;
          const e = Math.pow(Math.sin(Math.PI * f), 2) * Math.min(1, ex), kind = Math.floor(hash(c * 3.7 + actors.indexOf(a) * 11.3) * 4);
          if (kind === 0) pose = shift(shift(pose, 2.5 * e, 0, ['hip']), -1.6 * e, 0, ['chest', 'head', 'hF', 'hB']);
          else if (kind === 1) { const d = Math.sin(TAU * f) > 0 ? 1 : -1; pose = shift(pose, 1.5 * d * e, 0, ['head']); fidLook = [d * 0.9 * e, -0.1]; }
          else if (kind === 2) { const hd = pose.head; pose = Object.assign({}, pose, { hF: L2(pose.hF, [hd[0] + 3, hd[1] - 4 + Math.sin(T * 18) * 1.5], e * 0.9), ef: 1 }); }
          else pose = Object.assign({}, pose, { fF: [pose.fF[0], pose.fF[1] - Math.max(0, Math.sin(T * 13)) * 3 * e] });
        }
      }
      if (listenSt && !ride) {
        const nod = Math.pow(Math.max(0, Math.sin((T - listenSt.t0) * 7)), 2) * 3.2 * listenSt.w;
        pose = Object.assign({}, pose, { head: [pose.head[0] + nod * 1.8, pose.head[1] + nod * 0.6] }); // the head tips forward
      }
      // slow in and slow out: right after a beat starts or ends, ease from the pose just before it
      if (cfg.prin && depth === 0 && !(env && env.raw) && !ride && !ws) {
        let tb = -1;
        for (const b of (actorList && actorList.get(a.id)) || []) for (const tt of [b.t0, b.t1]) if (tt > 0 && tt <= T && T - tt < 0.16 && tt > tb) tb = tt;
        if (tb > 0) {
          const prev = evalActor(a, tb - 1e-3, false, 0, Object.assign({}, env || {}, { raw: true }));
          if (prev.sx === sx && !prev.ride && !prev.walking && Math.abs(prev.x - x) < 1 && Math.abs(prev.y - y) < 1) pose = mix(prev.pose, pose, E.soft((T - tb) / 0.16));
        }
      }
      let face = null;
      if (baseFace) {
        let fp = baseFace;
        if (verbFace && verbFace.w > 0) fp = blendFace(fp, faceParams(verbFace.name, verbFace.k * (0.75 + 0.25 * ex)), clamp(verbFace.w, 0, 1));
        let lk = fidLook || [0.3, 0.05];
        const lpt = look ? look.pt : aim && aim.at ? aim.at.hand : null;
        if (lpt) {
          const J0 = figJoints(pose, x, -y, s, sx), hw = J0.W(J0.hc);
          const dx = (lpt[0] - hw[0]) * sx, dy = lpt[1] - hw[1], L = Math.hypot(dx, dy) || 1;
          lk = [(dx / L) * 0.9, (dy / L) * 0.9];
        }
        const blinks = fp.eye === 'dot' || fp.eye === 'ring' || fp.eye === 'lid';
        face = { p: fp, look: lk, vis, blink: blinks ? blinkAt(env ? env.t || 0 : 0, actors.indexOf(a) * 13.7 + 1) : 0, skin: a.skin || '' };
      }
      return { x, y, z, sx, pose, carry, ci, eatK, flight, scale, opacity, seated, waveK, fx, draws, bub, ride, aimPt: aim && aim.at ? aim.at.hand : null,
        air: !!(jumpSt || climbSt), sq, face, vis, emotes, rest, walking: !!ws, expr: verbFace && verbFace.w >= 0.5 ? verbFace.name : baseName };
    }

    function propState(p, T, on) {
      const st = Object.assign({}, p.state0 || {});
      if (!on) return st;
      for (const b of propBeats.get(p.id) || []) {
        if (T < b.t0) break;
        if (drives(p, b) && T < b.t1) st.moving = true;
        if (b.action !== 'state' || (T >= b.t1 && !b.args.keep)) continue;
        for (const [k, v] of Object.entries(b.args)) if (k !== 'keep' && k !== 'ease') st[k] = v;
      }
      const pi = propItem(p.id, T);
      if (pi) {
        st.filled = true;
        st.item = pi.d.label || pi.d.ref || 'ok';
        if (pi.d.ref) st.itemRef = pi.d.ref;
        if (pi.d.state) st.itemState = pi.d.state;
        if (pi.eat > 0) st.itemEat = pi.eat;
      }
      return st;
    }

    // Spokes on the rig's wheels while the prop moves: they roll with the distance travelled
    function spinWheels(g, p, geo, pal, T) {
      const rig = rigOf(p);
      if (!rig || !rig.wheels) return;
      const h = 0.05;
      const v = (propGeom(p, T + h).x - propGeom(p, T - h).x) / (2 * h);
      const vis = clamp((Math.abs(v) - 4) / 50, 0, 1);
      if (vis <= 0) return;
      const [w] = propBox(p.kind, p);
      for (const [wx, wy, wr] of rig.wheels) {
        const c = rigPt(p, geo, [wx, wy]);
        const R = rig.local ? wr : (wr * w) / 64;
        const ang = (geo.odo / Math.max(1, R)) * geo.face;
        g.save();
        g.globalAlpha *= vis * 0.85;
        for (let i = 0; i < 3; i++) {
          const t = ang + (i * TAU) / 3;
          ln(g, c[0] + Math.cos(t) * R * 0.42, c[1] + Math.sin(t) * R * 0.42, c[0] + Math.cos(t) * R * 0.86, c[1] + Math.sin(t) * R * 0.86, Math.max(1.2, R * 0.13), pal.muted);
        }
        g.restore();
      }
    }

    // World extent above the ground so elevated things fit (presets keep the classic 190). Asset sizes arrive with
    // their pack, so this is read per frame.
    // Film directives: time of day, sets, effects, sound and subtitle cues
    const timeBeats = beats.filter(b => b.action === 'time');
    const setBeats = beats.filter(b => b.action === 'set');
    const fxBeats = beats.filter(b => b.action === 'fx');
    const cues = beats.filter(b => (b.action === 'say' || b.action === 'talk') && b.text && actorById.has(b.actor))
      .map(b => ({ kind: 'say', start: b.t0, end: b.t1, who: actorById.get(b.actor).label || b.actor, actor: b.actor, text: b.text }))
      .concat(beats.filter(b => b.action === 'sfx').map(b => ({ kind: 'sfx', at: b.t0, start: b.t0, end: b.t0, src: b.args.src, volume: b.args.volume ?? 1 })))
      .sort((u, v) => u.start - v.start);
    const fxFade = (b, T) => {
      const L = Math.min(0.4, (b.t1 - b.t0) / 3);
      return (b.t0 <= 0 ? 1 : E.soft(seg(T, b.t0, b.t0 + L))) * (b.toEnd ? 1 : 1 - E.soft(seg(T, b.t1 - L, b.t1)));
    };
    // Where a local effect sits: on <actor> = its head (heads: id -> { x, y, z, sx } from the frame), on <prop> = its top
    function fxAnchor(b, T, heads) {
      if (b.args.on && actorById.has(b.args.on)) {
        if (heads && heads.has(b.args.on)) return heads.get(b.args.on);
        const o = actorById.get(b.args.on), st = evalActor(o, T, false, 1, { pal: C, t: 0, raw: true });
        const J = figJoints(st.pose, st.x, -st.y, FS * sizeOf(o), st.sx), h = J.W(J.hc);
        return { x: h[0], y: h[1], z: st.z, sx: st.sx, actor: true };
      }
      if (b.args.on && propById.has(b.args.on)) { const p = propById.get(b.args.on), geo = propGeom(p, T); return { x: geo.x, y: -(geo.y + topOf(p)), z: geo.z, sx: 1 }; }
      if (b.args.at) return { x: b.args.at[0], y: -b.args.at[1], z: 0, sx: 1 };
      return { x: 0, y: -60, z: 0, sx: 1 };
    }
    const LAMPISH = /lamp|lantern|light|candle|torch|bulb|cake|christmas|star/i;
    const SCREENISH = /screen|tv|television|monitor|laptop|computer|phone|tablet|projector|atm|pos-terminal/i;
    function lightsAt(T) {
      const out = [];
      for (const p of props) {
        const st = propState(p, T, T >= 0);
        if (!(st.lit === true || st.on === true || st.state === 'on' || st.state === 'lit')) continue;
        const k = String(p.kind), scr = SCREENISH.test(k) || k === 'screen';
        if (!scr && !LAMPISH.test(k) && st.lit !== true) continue;
        const geo = propGeom(p, T), top = topOf(p);
        out.push({ x: geo.x, y: geo.y + top * (scr ? 0.55 : 0.86), z: geo.z, scale: geo.scale, r: scr ? 40 + top * 0.3 : 55 + top * 0.45, rgb: scr ? '165,205,255' : '255,204,115', a: scr ? 0.7 : 1, pool: !scr && top > 70 ? 75 : 0 });
      }
      for (const b of fxBeats) {
        if (b.args.kind !== 'fire' || T < b.t0 || T > b.t1) continue;
        const at = fxAnchor(b, T);
        out.push({ x: at.x, y: -at.y + 12, z: at.z, scale: 1, r: 75, rgb: '255,150,70', a: fxFade(b, T), fire: true, pool: 60 });
      }
      return out;
    }
    // a tossed item that lands on a prop squashes it for a moment (animation principles)
    const hitsOn = new Map();
    for (const b of beats) if (b.action === 'toss' && propById.has(b.target)) { if (!hitsOn.has(b.target)) hitsOn.set(b.target, []); hitsOn.get(b.target).push(b.t1); }
    const propSquash = (p, T) => {
      let q = 0;
      for (const th of hitsOn.get(p.id) || []) { const u = T - th; if (u >= 0 && u < 0.32) q = Math.max(q, 0.2 * Math.sin((Math.PI * u) / 0.32) * (1 - u / 0.32)); }
      return q * cfg.ex;
    };

    function worldTop() {
      let maxY = 0;
      for (const p of props) maxY = Math.max(maxY, (p.y || 0) + topOf(p) + 40 - 150);
      for (const a of actors) maxY = Math.max(maxY, (a.y || 0) + 150 * (a.size || 1) - 150);
      for (const b of beats) {
        if (b.action === 'tween' && typeof b.args.y === 'number') maxY = Math.max(maxY, b.args.y);
        const m = b.target && COORD.exec(b.target);
        if (m && m[2] != null) maxY = Math.max(maxY, parseFloat(m[2]));
      }
      return Math.max(GY, 150 + maxY + 40);
    }

    return {
      dur: spec.dur || 6,
      width: spec.width || 460,
      get top() { return worldTop(); },
      label: spec.label || 'Animated declarative scene',
      // Pure world snapshot at time T (debugging, tests, custom overlays). Points are [x, elevation] in the lane frame.
      stateAt(T) {
        Object.assign(cfg, cfg0);
        const ev = this.envAt(T);
        const out = { props: {}, actors: {}, camera: this.camera({ on: true, T }) || { zoom: 1, x: 0, y: 0 },
          time: ev.time, set: ev.sets.length ? ev.sets.reduce((a, b) => (b.w > a.w ? b : a)).id : '',
          fx: fxBeats.filter(b => T >= b.t0 && T <= b.t1).map(b => Object.assign({ kind: b.args.kind, k: fxFade(b, T) }, b.args.on ? { on: b.args.on } : {}, b.args.at ? { at: b.args.at.slice() } : {})),
          cues, subtitle: (cues.find(c => c.kind === 'say' && T >= c.start && T < c.end) || { text: '' }).text };
        for (const p of props) out.props[p.id] = Object.assign(propGeom(p, T), { state: propState(p, T, true) });
        for (const a of actors) {
          const st = evalActor(a, T, false, 0, { pal: C, t: 0 });
          const J = figJoints(st.pose, st.x, -st.y, FS * sizeOf(a), st.sx);
          const pt = q => { const w = J.W(q); return [w[0], -w[1]]; };
          out.actors[a.id] = {
            x: st.x, y: st.y, z: st.z, sx: st.sx, carry: st.carry, seated: st.seated || !!(st.ride && st.ride.m.sit && st.ride.k >= 1), scale: st.scale, opacity: st.opacity, bubble: st.bub ? st.bub.text : '',
            carryRef: st.ci && st.ci.ref || '', carryState: st.ci && st.ci.state || '',
            heldSize: st.ci && st.ci.ref && assetMeta(st.ci.ref).ok ? heldSide(assetMeta(st.ci.ref).scale, sizeOf(a)) : 0,
            eat: st.eatK || 0,
            flight: st.flight && st.flight.k > 0 ? (fp => ({ ref: st.flight.ref, at: [fp.x, -fp.y], rot: fp.rot, k: st.flight.k }))(flightAt(st.flight)) : null,
            mounted: st.ride && st.ride.k >= 1 ? st.ride.p.id : '', passenger: !!(st.ride && st.ride.m.pass),
            hip: pt(st.pose.hip), shoulder: pt(J.sh), hand: pt(J.handF), handB: pt(J.handB), head: pt(J.hc), aim: st.aimPt ? [st.aimPt[0], -st.aimPt[1]] : null,
            footF: pt(st.pose.fF), footB: pt(st.pose.fB), pose: st.rest || '', walking: st.walking, squash: st.sq || 0,
            face: st.face ? { expr: st.expr, viseme: st.vis || 'X', blink: st.face.blink, look: st.face.look.slice(), eye: st.face.p.eye, smile: st.face.p.mc } : null,
          };
        }
        return out;
      },
      // Camera: zoom / dolly (x, y, zoom), follow and closeup (track an actor), shake, letterbox; all eased.
      // Returns { zoom, x, y, shake: [dx, dy] screen px | null, letterbox: 0..1 }.
      camera(S) {
        if (!S.on || !camBeats.length) return null;
        const T = S.T;
        const v = { zoom: 1, x: 0, y: 0 };
        let sh = null, lb = 0;
        for (const b of camBeats) {
          if (T < b.t0) break;
          const mode = b.args.mode || '';
          const k = T >= b.t1 ? 1 : easeOf(b)(seg(T, b.t0, b.t1));
          if (!mode || mode === 'dolly') {
            for (const key of CAMERA_KEYS) if (typeof b.args[key] === 'number') v[key] = lerp(v[key], b.args[key], k);
          } else if (mode === 'follow' || mode === 'closeup') {
            const o = actorById.get(b.target);
            if (!o) continue;
            const pos = evalActor(o, Math.min(T, b.t1), true, 1);
            const zoom = typeof b.args.zoom === 'number' ? b.args.zoom : mode === 'closeup' ? 2.4 : v.zoom;
            const head = (pos.y || 0) + 100 * sizeOf(o);
            const D = 0.55 * worldTop() - 18; // floor-to-head distance on screen that centres the head
            const ty = typeof b.args.y === 'number' ? b.args.y : mode === 'closeup' ? Math.max(0, head - D / zoom) : Math.max(0, (pos.y || 0) * 0.8);
            const kin = E.soft(seg(T, b.t0, b.t0 + Math.min(0.8, Math.max(0.05, (b.t1 - b.t0) * 0.5))));
            v.x = lerp(v.x, pos.cx ?? pos.x, kin); v.y = lerp(v.y, ty, kin); v.zoom = lerp(v.zoom, zoom, kin);
          } else if (mode === 'shake') {
            if (T < b.t1) {
              const e = Math.min(1, (T - b.t0) / 0.08, (b.t1 - T) / 0.25) * (b.args.amount ?? 5);
              sh = [(sh ? sh[0] : 0) + NOISE(T * 17, 3.3) * e, (sh ? sh[1] : 0) + NOISE(7.7, T * 19) * e];
            }
          } else if (mode === 'letterbox') lb = lerp(lb, b.args.amount ?? 1, k);
        }
        v.zoom = clamp(v.zoom, 0.25, 6);
        if (sh) v.shake = sh;
        if (lb > 0.001) v.letterbox = lb;
        return v;
      },
      // Lighting and backgrounds at time T: time-of-day weights, the sets to draw ({ id, state, w }), vignette
      envAt(T) {
        const time = { day: 0, dusk: 0, night: 0 };
        let cur = TIMES.includes(spec.time) ? spec.time : 'day', from = null, kt = 1;
        for (const b of timeBeats) {
          if (T < b.t0) break;
          const k = T >= b.t1 ? 1 : E.soft(seg(T, b.t0, b.t1));
          if (k >= 1) { cur = b.args.mode; from = null; } else { from = cur; cur = b.args.mode; kt = k; }
        }
        if (from && from !== cur) { time[from] += 1 - kt; time[cur] += kt; } else time[cur] = 1;
        let sets = [];
        for (const b of setBeats) {
          if (T < b.t0) break;
          const k = T >= b.t1 ? 1 : E.soft(seg(T, b.t0, b.t1));
          sets = sets.map(e => ({ id: e.id, w: e.w * (1 - k) })).filter(e => e.w > 0.002 && e.id !== b.args.id);
          sets.push({ id: b.args.id, w: k });
        }
        const layers = [];
        for (const e of sets) for (const st of TIMES) if (time[st] > 0.002) layers.push({ id: e.id, state: st, w: e.w * time[st] });
        return { time, sets: layers, vignette: spec.vignette || 0 };
      },
      setIds: [...new Set(setBeats.map(b => b.args.id))],
      film: film.look !== 'stick',
      cues,
      principles: cfg0.prin,
      // Glow around lit props (lamps, lanterns, screens, fire) for dusk and night; call in world coordinates after tinting
      drawLights(g, S, strength) {
        const T = S.on ? S.T : -1;
        if (strength <= 0.01) return;
        g.save();
        g.globalCompositeOperation = 'screen';
        for (const L of lightsAt(T)) {
          const d = depthOf(L.z);
          withDepth(g, L.x, d, L.scale, 1, () => {
            const fl = 1 + NOISE(L.x * 0.1, (S.t || 0) * (L.fire ? 6 : 1.5)) * (L.fire ? 0.12 : 0.03);
            const r = L.r * fl, a = L.a * strength;
            const gr = g.createRadialGradient(L.x, -L.y, 0, L.x, -L.y, r);
            gr.addColorStop(0, `rgba(${L.rgb},${(0.85 * a).toFixed(3)})`);
            gr.addColorStop(0.35, `rgba(${L.rgb},${(0.32 * a).toFixed(3)})`);
            gr.addColorStop(1, `rgba(${L.rgb},0)`);
            g.fillStyle = gr;
            g.beginPath(); g.arc(L.x, -L.y, r, 0, TAU); g.fill();
            if (L.pool) {
              const pr = g.createRadialGradient(L.x, 0, 0, L.x, 0, L.pool);
              pr.addColorStop(0, `rgba(${L.rgb},${(0.45 * a).toFixed(3)})`); pr.addColorStop(1, `rgba(${L.rgb},0)`);
              g.fillStyle = pr;
              g.save(); g.translate(L.x, 0); g.scale(1, 0.22); g.translate(-L.x, 0);
              g.beginPath(); g.arc(L.x, 0, L.pool, 0, TAU); g.fill();
              g.restore();
            }
          });
        }
        g.restore();
      },
      // Weather in screen pixels: V = { cw, ch, gy (ground line) }
      drawScreenFx(g, S, V) {
        if (!S.on) return;
        for (const b of fxBeats) {
          const kind = b.args.kind;
          const screen = FX_SCREEN.includes(kind) || (kind === 'confetti' && !b.args.at && !b.args.on);
          if (!screen || S.T < b.t0 || S.T > b.t1) continue;
          drawFxScreen(g, kind, V, S.T, fxFade(b, S.T), b.args.amount ?? 1, S.C || C);
        }
      },
      draw(g, S) {
        const { C: pal, on, t, wave: wk, wt } = S;
        const T = on ? S.T : -1;
        const env = { pal, t, noType: S.typewriter === false };
        Object.assign(cfg, cfg0);
        if (S.principles === false) cfg.prin = false;
        const showLabels = S.labels ?? film.labels;
        if (typeof S.exaggerate === 'number') cfg.ex = clamp(S.exaggerate, 0, 2);
        const tod = on && (timeBeats.length || spec.time !== 'day') ? this.envAt(T).time : null;
        FILM = film.look !== 'stick';
        if (FILM) {
          // light for contact shadows: the sun travels lower at dusk; the night is dark
          const td = tod || { day: 1, dusk: 0, night: 0 };
          FILM_LIGHT.dir = [0.55 + td.dusk * 0.35, 0.83 - td.dusk * 0.35];
          FILM_LIGHT.dark = !!pal.dark || td.night > 0.5;
        }
        const shadowLen = tod && tod.dusk > 0.02 ? 1 + tod.dusk * 1.7 : 0;
        const items = [];
        for (const p of props) { const geo = propGeom(p, T); items.push({ z: geo.z, order: 0, p, geo }); }
        const riders = new Map(); // prop id -> actors drawn with it (in its lane frame)
        for (const a of actors) {
          const st = on ? evalActor(a, T, false, 0, env)
            : { x: a.x, y: a.y || 0, z: a.z || 0, sx: a.face || 1, pose: mix(REST, CHIN, pulse(t, 5.6, 1.8, 1.8)), carry: '', scale: 1, opacity: 1, seated: false, waveK: 0, fx: [], draws: [], bub: null, ride: null,
              face: faceOn(a) ? { p: faceParams('thinking', pulse(t, 5.6, 1.8, 1.8) * 0.6), look: [0.3, 0.05], blink: blinkAt(t, actors.indexOf(a) * 13.7 + 1), vis: '' } : null, emotes: [] };
          if (on && film.smooth) st.pose = springPose(a, T, st, env);
          const it = { z: st.z, order: 1, a, st };
          if (st.ride) { if (!riders.has(st.ride.p.id)) riders.set(st.ride.p.id, []); riders.get(st.ride.p.id).push(it); }
          items.push(it);
        }
        items.sort((u, v) => v.z - u.z || u.order - v.order);

        const lanes = [...new Set(items.map(i => clamp(i.z, 0, 2)).filter(z => z > 0.05))];
        for (const z of lanes) {
          const d = depthOf(z);
          g.save();
          g.globalAlpha *= 0.5;
          wline(g, [[-(spec.width || 460) / 2 - 30, -d.dy], [(spec.width || 460) / 2 + 30, -d.dy]], 1.1, pal.faint, 0.6, z * 31);
          g.restore();
        }

        const figOpts = (a, st, extra) => {
          const [, fg] = toneColors(pal, a.tone);
          const carry = st.carry;
          return Object.assign({
            s: FS * (a.size || 1), sx: st.sx, wave: st.waveK || wk, wt: st.waveK ? S.T : wt, hat: a.hat, label: '',
            labelColor: a.color || fg, ink: a.color || undefined, far: a.color ? mixColor(a.color, pal.paper, 0.5, pal.far) : undefined,
            bot: a.bot ? { col: a.color || fg, dark: pal.ink, glow: on ? 0.85 : 0.3, blink: pulse(t, 4.3, 1.2, 0.14) > 0.5, happy: !!(st.face && st.face.p.mc > 0.6) } : null,
            look: lookOf(a),
            // in the film look, something held up by the head (a phone at the ear) is drawn at hand size
            held: carry ? (gg, JJ) => held(gg, JJ, hF => drawHeldItem(gg, pal, hF, st.ci, carry, st.sx, a.size || 1, st.eatK, FILM && JJ.W(JJ.handF)[1] < JJ.W(JJ.chest)[1] ? 15 * (a.size || 1) : 0)) : null,
          }, faceOn(a) && st.face ? { face: st.face } : null, st.sq ? { sq: st.sq } : null, shadowLen ? { shadowLen, shadowDir: 1 } : null, extra || {});
        };
        // A rider in the vehicle's lane frame: 'far' limbs go behind the vehicle, the rest in front (cut at the window)
        const drawRider = (it, layer) => {
          const { a, st } = it;
          const cut = st.ride.F.cut, rg = st.ride.F.rig;
          // someone sitting (a sofa, stool, chair, hammock) or on a seat-only rig sits in front of it: the whole
          // figure draws after the prop; only vehicles (grip, pedals, wheels) put the far leg and arm behind
          const whole = cut == null && (st.ride.m.sit || !(rg && (rg.grip || rg.pedal || rg.wheels)));
          if (whole && layer === 'far') return;
          if (whole) layer = '';
          if (layer === 'far' && cut != null) return;
          g.save();
          g.globalAlpha *= clamp(st.opacity ?? 1, 0, 1);
          if (layer === 'near' && cut != null) { g.beginPath(); g.rect(st.x - 600, cut - 1200, 1200, 1200); g.clip(); }
          const J = fig(g, breathe(st.pose, t, 0.5), st.x, -st.y, figOpts(a, st, layer === 'far' ? { shadow: false, layer, held: null } : { shadow: false, layer }));
          if (layer === 'near' || whole) {
            for (const dr of st.draws) {
              try { dr.fn(g, Object.assign(dr.ctx, { J }), dr.k); } catch (err) { console.warn('[vz-motion] action draw threw', err); }
            }
          }
          g.restore();
        };

        const post = [], ui = [];
        for (const it of items) {
          const d = depthOf(it.z);
          if (it.p) {
            const { p, geo } = it;
            const st = propState(p, T, on);
            const top = topOf(p);
            const rs = riders.get(p.id) || [];
            withDepth(g, geo.x, d, geo.scale, geo.opacity, () => {
              if (geo.y > 0) {
                g.save(); g.translate(geo.x, 0);
                pedestal(g, pal, Math.max(30, Math.min(propBox(p.kind, p)[0] * 0.8, 90)), geo.y);
                g.restore();
              }
              for (const r of rs) drawRider(r, 'far');
              g.save();
              g.translate(geo.x, -geo.y);
              const psq = on && cfg.prin ? propSquash(p, T) : 0;
              if (psq) g.scale(1 + psq * 0.5, 1 - psq);
              if (geo.rot) { g.translate(0, -top / 2); g.rotate((geo.rot * Math.PI) / 180); g.translate(0, top / 2); }
              if (geo.face < 0 && (isAssetKind(p.kind) || PROP_KINDS.has(p.kind))) g.scale(-1, 1);
              drawProp(g, pal, p.kind, 0, '', p.tone, st, { icon: p.icon, src: p.src, color: p.color, w: p.w, h: p.h, size: p.size, T: S.T, t, attrs: p.attrs });
              g.restore();
              if (on) spinWheels(g, p, geo, pal, T);
              for (const r of rs) drawRider(r, 'near');
              if (p.label && showLabels) {
                g.font = `600 10px ${pal.sans}`;
                g.fillStyle = pal.muted;
                g.textAlign = 'center';
                g.textBaseline = 'alphabetic';
                g.fillText(fitText(g, p.label, Math.max(110, propBox(p.kind, p)[0] + 30)), geo.x, 15);
              }
            });
            if (on) {
              for (const b of propBeats.get(p.id) || []) {
                if (b.action !== 'state' || !b.text || T < b.t0 || T >= b.t1) continue;
                const kb = Math.sin(seg(T, b.t0, b.t1) * Math.PI);
                (S.overlay ? ui : post).push((c = g) => withDepth(c, geo.x, d, geo.scale, geo.opacity, () => bubble(c, geo.x, -(geo.y + top) - 16, b.text, kb, toneBubble(pal, b.tone))));
              }
            }
            continue;
          }
          const { a, st } = it;
          const size = a.size || 1;
          // riders live in their vehicle's lane frame
          const fr = st.ride ? { x: st.ride.F.geo.x, d: depthOf(st.ride.F.geo.z), s: st.ride.F.geo.scale, o: st.ride.F.geo.opacity * st.opacity } : { x: st.x, d, s: st.scale, o: st.opacity };
          if (!st.ride) {
            const pose = breathe(st.pose, t);
            withDepth(g, st.x, d, st.scale, st.opacity, () => {
              if (st.y > 0.5 && !st.air) {
                const onPlatform = props.some(p => {
                  if (p.kind !== 'platform') return false;
                  const pg = propGeom(p, T);
                  return Math.abs(pg.x - st.x) <= propBox(p.kind, p)[0] / 2 + 2 && Math.abs(pg.y + topOf(p) - st.y) < 3;
                });
                if (!onPlatform) {
                  g.fillStyle = pal.dark ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.08)';
                  g.beginPath();
                  g.ellipse(st.x, 1.5, 14, 2.4, 0, 0, TAU);
                  g.fill();
                  rr(g, st.x - 17, -st.y + 0.5, 34, 5, 2);
                  inkFill(g, pal.wood, 1.3);
                }
              }
              if (st.seated && FILM) {
                // a red plastic stool (the film look draws it flat, like the everyday pack)
                const sxp = st.x - st.sx * 6 * size, sy = -st.y - 31 * size;
                g.fillStyle = '#CA0B4A'; g.beginPath(); g.moveTo(sxp - 11, sy + 4); g.lineTo(sxp + 11, sy + 4); g.lineTo(sxp + 14, -st.y); g.lineTo(sxp + 9, -st.y); g.lineTo(sxp, sy + 12); g.lineTo(sxp - 9, -st.y); g.lineTo(sxp - 14, -st.y); g.closePath(); g.fill();
                g.fillStyle = '#F92F60'; rr(g, sxp - 14, sy - 1, 28, 6, 3); g.fill();
              } else if (st.seated) {
                const sxp = st.x - st.sx * 6 * size, sy = -st.y - 31 * size;
                ln(g, sxp - 8, sy + 4, sxp - 10, -st.y, 1.8);
                ln(g, sxp + 8, sy + 4, sxp + 10, -st.y, 1.8);
                rr(g, sxp - 13, sy, 26, 5, 2);
                inkFill(g, pal.wood, 1.4);
              }
              const J = fig(g, pose, st.x, -st.y, figOpts(a, st));
              for (const dr of st.draws) {
                try { dr.fn(g, Object.assign(dr.ctx, { J }), dr.k); } catch (err) { console.warn('[vz-motion] action draw threw', err); }
              }
            });
          }
          for (const f of st.fx) post.push(() => withDepth(g, fr.x, fr.d, 1, fr.o, () => f(g)));
          if (st.bub) {
            const bb = st.bub;
            let bx = st.x, by = -124 * size - st.y;
            if (bb.at) { bx = bb.at[0]; by = bb.at[1]; } else if (st.ride) {
              by = -st.y + (st.pose.head[1] - 18) * FS * size;
              if (st.ride.F.cut != null) by = Math.min(by, -(st.ride.F.geo.y + topOf(st.ride.p)) - 6);
            }
            const bo = Object.assign(toneBubble(pal, bb.tone), bb.shown != null ? { shown: bb.shown } : null);
            (S.overlay ? ui : post).push((c = g) => withDepth(c, fr.x, fr.d, fr.s, fr.o, () => bubble(c, bx, by, bb.text, bb.k, bo)));
          }
        }
        // Actor name tags share the row under the floor; spread neighbours apart instead of stacking them
        const tags = [];
        g.font = `700 10px ${pal.sans}`;
        for (const it of items) {
          if (!it.a || !it.a.label || !showLabels) continue;
          const txt = fitText(g, it.a.label, 120);
          const w = g.measureText(txt).width + 10;
          tags.push({ x: it.st.x, w, txt, col: it.a.color || toneColors(pal, it.a.tone)[1], alpha: depthOf(it.z).a * (it.st.opacity ?? 1) });
        }
        tags.sort((u, v) => u.x - v.x);
        for (let pass = 0; pass < 6; pass++) {
          for (let i = 1; i < tags.length; i++) {
            const A = tags[i - 1], B = tags[i];
            const over = A.x + A.w / 2 + 4 - (B.x - B.w / 2);
            if (over > 0) { A.x -= over / 2; B.x += over / 2; }
          }
        }
        const half = (spec.width || 460) / 2 + 6;
        let edge = -half;
        for (const tg of tags) { tg.x = Math.max(tg.x, edge + tg.w / 2); edge = tg.x + tg.w / 2 + 4; }
        edge = half;
        for (let i = tags.length - 1; i >= 0; i--) { const tg = tags[i]; tg.x = Math.min(tg.x, edge - tg.w / 2); edge = tg.x - tg.w / 2 - 4; }
        const drawTags = c => {
          if (c !== g) c.font = `700 10px ${pal.sans}`;
          for (const tg of tags) {
            c.save();
            c.globalAlpha *= clamp(tg.alpha, 0.35, 1);
            rr(c, tg.x - tg.w / 2, 20, tg.w, 14, 4);
            c.fillStyle = pal.floor;
            c.fill();
            c.fillStyle = tg.col;
            c.textAlign = 'center';
            c.textBaseline = 'alphabetic';
            c.fillText(tg.txt, tg.x, 30.5);
            c.restore();
          }
        };
        // S.overlay (an array) collects what must stay untinted at dusk and night: name tags and speech bubbles
        if (S.overlay) S.overlay.push(drawTags); else drawTags(g);
        // effects at anchors and manga marks over heads (after the figures, before the speech bubbles)
        if (on && (fxBeats.length || items.some(i => i.st && i.st.emotes && i.st.emotes.length))) {
          const heads = new Map();
          for (const it of items) {
            if (!it.a) continue;
            const J = figJoints(it.st.pose, it.st.x, -it.st.y, FS * (it.a.size || 1), it.st.sx), h = J.W(J.hc);
            heads.set(it.a.id, { x: h[0], y: h[1], z: it.st.z, sx: it.st.sx, scale: it.st.scale, actor: true, cx: it.st.ride ? it.st.ride.F.geo.x : it.st.x });
          }
          const fxDraw = [];
          for (const b of fxBeats) {
            const kind = b.args.kind;
            if (FX_SCREEN.includes(kind) || (kind === 'confetti' && !b.args.at && !b.args.on) || T < b.t0 || T > b.t1) continue;
            const an = fxAnchor(b, T, heads);
            fxDraw.push(() => withDepth(g, an.cx ?? an.x, depthOf(an.z), an.scale ?? 1, 1, () => drawFxLocal(g, kind, an.x, an.y, T, T - b.t0, fxFade(b, T), b.args.amount ?? 1, pal, an.sx)));
          }
          for (const it of items) {
            if (!it.a || !it.st.emotes) continue;
            const h = heads.get(it.a.id);
            for (const em of it.st.emotes) fxDraw.push(() => withDepth(g, h.cx, depthOf(h.z), h.scale ?? 1, 1, () => drawFxLocal(g, em.kind, h.x, h.y, T, em.age, em.k, 1, pal, h.sx)));
          }
          post.unshift(...fxDraw);
        }
        for (const f of post) f();
        if (S.overlay) S.overlay.push(...ui); else for (const f of ui) f(g);
      },
    };
  }

  // ---------- Open Extension API (compatible with stick-scene RIG + VizBox) ----------
  const REGISTRY = new Map(Object.entries(PRESETS));
  VZ.registerMotion = (name, def) => { REGISTRY.set(String(name).toLowerCase(), def); refreshLive(); return VZ; };
  VZ.registerMotionProp = (kind, fn, opts) => {
    const key = String(kind || '').toLowerCase().trim();
    if (!/^[a-z][\w-]*$/.test(key) || typeof fn !== 'function') {
      console.warn('[vz-motion] registerMotionProp(kind, fn, { rig }) needs a word kind and a draw function');
      return VZ;
    }
    PROP_KINDS.set(key, fn);
    const rig = cleanRig(opts && opts.rig, true);
    if (rig) PROP_RIGS.set(key, rig); else PROP_RIGS.delete(key);
    refreshLive();
    return VZ;
  };
  VZ.registerMotionLook = (name, fn) => {
    const key = String(name || '').toLowerCase().trim();
    if (!/^[a-z][\w-]*$/.test(key) || typeof fn !== 'function') { console.warn('[vz-motion] registerMotionLook(name, fn) needs a word name and a draw function'); return VZ; }
    LOOKS.set(key, fn);
    refreshLive();
    return VZ;
  };
  VZ.registerMotionAction = (name, def) => {
    const key = String(name || '').toLowerCase().trim();
    if (!/^[a-z][\w-]*$/.test(key)) { console.warn('[vz-motion] registerMotionAction(name, def) needs a word name'); return VZ; }
    if (STATEFUL.has(key) || key === 'camera') { console.warn(`[vz-motion] "${key}" is a built-in stateful verb and cannot be replaced`); return VZ; }
    const d = typeof def === 'function' ? { draw: def } : Object.assign({}, def || {});
    if (d.pose && typeof d.pose === 'object') d.pose = P(d.pose);
    ACTIONS.set(key, d);
    refreshLive();
    return VZ;
  };
  ['registerMotion', 'registerMotionProp', 'registerMotionAction', 'registerMotionLook'].forEach(n => {
    const q = VZ.__pending && VZ.__pending[n];
    if (q) q.splice(0).forEach(a => VZ[n](...a));
  });
  VZ.motionRig = {
    C, H, GY, FS, TAU, BASE, PK, E, EASES, WOB, STRIDE,
    lerp, L2, clamp, seg, wob, hash,
    P, mix, seq, nseq, shift, breathe, legs, walkSeg, footCycle, applyWalk,
    ik, reach, fig, drawFig: fig, frontArm, arrow, arrowHead, arcArrow, toLocal, lp, sxv, wave, hatShape,
    inkFill, rr, ln, circle, wline, text, tw, partial, arcPt, sparks, strokePath,
    inWorld, held, pulse, pill, bubble, tickBadge, plane, win, term, pole, floatText,
    drawProp, drawItemCard, drawIcon, getImage, placeholder, pedestal, fitText, wrapText,
    toneColors, readPalette, mixColor, parseColor, SHAPES,
    POSES, REST, CHIN, POINT, REACH, CARRY, CELEBRATE, SHRUG, TYPE_A, TYPE_B, SIT, WAVE,
    props: PROP_KINDS, actions: ACTIONS, scenes: REGISTRY, verbs: BUILTIN_VERBS,
    ACT_POSES, GAITS, walkSegG, gaitLegs, footG, alignPair, INTERACT, EXPRESSIONS, faceParams, blendFace, drawFace, blinkAt,
    noise: NOISE, makeNoise, drawFxLocal, drawFxScreen, drawEmote, drawViseme,
  };
  // Lip-sync helpers: fold(text) folds Vietnamese diacritics, track(text) -> [{ v, w }], at(track, k) -> viseme letter
  VZ.motionLipSync = { VISEMES: VISEMES.slice(), fold: foldVi, of: visemeOf, track: visemeTrack, at: visemeAt };
  // The DSL vocabulary for editors (portal/motion-studio): verbs, scene directives, expressions, gaits, effects, ...
  VZ.motionVocabulary = () => ({
    verbs: BUILTIN_VERBS.concat([...ACTIONS.keys()].filter(k => !BUILTIN_VERBS.includes(k))),
    directives: ['camera', 'face', 'state', 'tween', 'drive', 'mount', 'dismount', 'ride'].concat(DIRECTIVES),
    headers: ['dur', 'width', 'label', 'face', 'exaggerate', 'principles', 'time', 'vignette', 'typewriter', 'look', 'labels'],
    expressions: EXPRESSION_NAMES.slice(),
    gaits: GAIT_NAMES.slice(),
    gaitVerbs: GAIT_VERBS.slice(),
    interactions: INTERACT_VERBS.concat(['give', 'take', 'carry']),
    fx: FX_KINDS.slice(), emotes: FX_EMOTES.slice(),
    times: TIMES.slice(),
    camera: ['zoom', 'dolly', 'follow', 'closeup', 'shake', 'letterbox'],
    visemes: VISEMES.slice(),
    aliases: Object.assign({}, VERB_ALIAS),
  });
  VZ.parseMotionDSL = parseMotionDSL;
  // Items drawn as real pictures: ready() loads the everyday pack index, match(text) -> canonical ref or '' (exact id or
  // tag after normalising), norm(text) -> the normalised form, side(scale, actorSize) -> hand-held px (clamped 14..34)
  VZ.motionItems = { ready: () => itemIndex(), match: matchItem, norm: itemNorm, side: heldSide, MIN: HELD_MIN, MAX: HELD_MAX };
  VZ.compileMotionDSL = src => compileDSLScene(typeof src === 'string' ? parseMotionDSL(src) : src);

  // Asset props are checked once their asset has loaded (built-in packs load lazily), so these warnings arrive async:
  // a ref that resolves to nothing, and state names the item does not define (listing the ones it does).
  const ASSET_OVERLAY_KEYS = ['hot', 'busy', 'count', 'filled', 'item', 'lit', 'off', 'keep', 'ease', 'state'];
  async function checkMotionAssets(spec) {
    const out = [];
    const props = (spec && spec.props || []).filter(p => p.asset);
    await Promise.all(props.map(async p => {
      const meta = assetMeta(p.asset);
      if (meta.promise) await meta.promise;
      if (!meta.ok) {
        let hint = '';
        const m = /^pack:([^/]+)\//.exec(p.asset);
        const assets = window.VZ && window.VZ.assets;
        if (m && assets && typeof assets.list === 'function') {
          try { hint = suggest(p.asset, (await assets.list(`pack:${m[1]}`)).map(r => r.ref)); } catch { hint = ''; }
        }
        out.push(makeWarning(p.line, p.lineText || `prop ${p.id}`, `asset "${p.asset}" not found; a placeholder is drawn`, hint));
        return;
      }
      const avail = meta.states.length ? `available states: ${meta.states.join(', ')}` : 'this item has no states';
      const check = (names, line, text) => {
        for (const name of names) {
          if (meta.states.includes(name) || ASSET_OVERLAY_KEYS.includes(name)) continue;
          out.push(makeWarning(line, text, `unknown state "${name}" for ${p.asset} (${avail})`, suggest(name, meta.states)));
        }
      };
      const own = st => Object.entries(st || {}).flatMap(([k, v]) => (k === 'state' && typeof v === 'string' ? [v] : [k]));
      check(own(p.state0), p.line, p.lineText || `prop ${p.id}`);
      for (const b of spec.beats || []) {
        // "light <prop> on" sets lit and on: whichever the item defines is used, the other is not an error
        if (b.actor === p.id && b.action === 'state') check(own(b.args).filter(nm => !(b.light && (nm === 'on' || nm === 'lit') && (meta.states.includes('on') || meta.states.includes('lit')))), b.line, b.lineText || `state ${p.id}`);
        // riding or sitting on an item needs its rig (seat, grip, feet); without one the actor sits on its top centre
        if ((b.action === 'mount' || b.action === 'sit') && b.target === p.id) {
          const text = b.lineText || `${b.actor} ${b.action} ${p.id}`;
          if (!meta.rig || !meta.rig.seat) out.push(makeWarning(b.line, text, `${p.asset} has no "rig" (seat, grip, feet): ${b.actor} sits on its top centre`));
          else if (b.args && b.args.passenger && !meta.rig.passenger) out.push(makeWarning(b.line, text, `${p.asset} has no passenger seat in its rig: ${b.actor} shares the main seat`));
        }
      }
    }));
    // item refs named on grab / place / toss beats and state beats: a missing asset falls back to a text card
    const seen = new Set();
    await Promise.all((spec && spec.beats || []).map(async b => {
      const raw = b.args && b.args.item != null && b.args.item !== true ? String(b.args.item) : '';
      if (!raw || !ITEM_REF.test(raw) || !(ITEM_VERBS.has(b.action) || b.action === 'state')) return;
      const ref = assetRef(raw);
      const meta = assetMeta(ref);
      if (meta.promise) await meta.promise;
      const text = b.lineText || `${b.actor} ${b.action}`;
      if (!meta.ok) {
        const key = `${b.line}|${ref}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push(makeWarning(b.line, text, `asset "${raw}" not found; a text card is drawn`));
        return;
      }
      const name = stateName(b.action === 'state' ? b.args.itemstate : b.args.state);
      if (name && !meta.states.includes(name)) {
        const avail = meta.states.length ? `available states: ${meta.states.join(', ')}` : 'this item has no states';
        out.push(makeWarning(b.line, text, `unknown state "${name}" for ${ref} (${avail})`, suggest(name, meta.states)));
      }
    }));
    return out.sort((a, b) => a.line - b.line);
  }
  VZ.checkMotionAssets = src => checkMotionAssets(typeof src === 'string' ? parseMotionDSL(src) : src);

  // ---------- <vz-motion> Custom Element ----------
  const REP_U = 0.52; // representative still frame (reduced motion, play="none")
  const PLAY_MODES = ['view', 'click', 'hover', 'loop', 'idle', 'none'];

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  class VzMotion extends HTMLElement {
    connectedCallback() {
      if (!this._built) { this._built = true; this._build(); }
      if (this._api) this._api.start();
    }

    disconnectedCallback() {
      if (this._api) this._api.stop();
    }

    seek(sec, opts) { if (this._api) this._api.seek(sec, opts); }
    renderTo(ctx, w, h, sec) { if (this._api) this._api.renderTo(ctx, w, h, sec); }
    stateAt(sec) { return this._api ? this._api.stateAt(sec) : null; }
    get cues() { return this._api ? this._api.cues() : []; }
    play() { if (this._api) this._api.play(); }
    pause() { if (this._api) this._api.pause(); }
    replay() { if (this._api) this._api.replay(); }
    get duration() { return this._api ? this._api.duration() : 0; }
    get currentTime() { return this._api ? this._api.time() : 0; }
    get idleClock() { return this._api ? this._api.idle() : 0; }

    _build() {
      const preset = (this.getAttribute('preset') || this.getAttribute('scene') || '').trim().toLowerCase();
      let raw = '';
      try { raw = VZ.payload(this).text; } catch (err) { return VZ.fail(this, `vz-motion: ${err.message}`); }

      const playAttr = (this.getAttribute('play') || 'view').trim().toLowerCase();
      const tAttr = this.getAttribute('t');
      const stillT = tAttr != null && tAttr.trim() !== '' && Number.isFinite(Number(tAttr)) ? Number(tAttr) : null;
      const isStatic = playAttr === 'none' || stillT != null;
      const playMode = isStatic ? 'none' : playAttr;

      let warnings = [];
      let lastSpec = null, checkGen = 0;
      const resolve = () => {
        warnings = [];
        lastSpec = null;
        let out = null;
        if (preset && REGISTRY.has(preset)) out = REGISTRY.get(preset);
        else if (raw.trim()) {
          const spec = parseMotionDSL(raw);
          lastSpec = spec;
          warnings = spec.warnings.slice();
          if (preset) warnings.unshift(makeWarning(0, `preset="${preset}"`, 'unknown preset; rendering the DSL instead', suggest(preset, [...REGISTRY.keys()])));
          out = spec.actors.length || spec.props.length ? compileDSLScene(spec) : null;
        } else {
          if (preset) warnings.push(makeWarning(0, `preset="${preset}"`, 'unknown preset; showing "cache"', suggest(preset, [...REGISTRY.keys()])));
          out = REGISTRY.get('cache');
        }
        if (!PLAY_MODES.includes(playAttr)) warnings.unshift(makeWarning(0, `play="${playAttr}"`, `unknown play mode (use ${PLAY_MODES.join('|')})`, suggest(playAttr, PLAY_MODES)));
        if (tAttr != null && stillT == null) warnings.unshift(makeWarning(0, `t="${tAttr}"`, 't needs a number of seconds'));
        return out;
      };

      const warnBox = document.createElement('details');
      warnBox.className = 'vz-dsl-warn';
      const logged = new Set();
      const renderWarnings = () => {
        warnBox.replaceChildren();
        warnBox.hidden = !warnings.length;
        for (const w of warnings) {
          if (!logged.has(w.message)) { logged.add(w.message); console.warn('[vz-motion]', w.message); }
        }
        if (!warnings.length) return;
        const sum = document.createElement('summary');
        sum.textContent = `${warnings.length} motion DSL warning${warnings.length > 1 ? 's' : ''}`;
        const ul = document.createElement('ul');
        for (const w of warnings) ul.append(Object.assign(document.createElement('li'), { textContent: w.message }));
        warnBox.append(sum, ul);
      };
      // Asset props report missing assets and unknown state names once their pack has loaded.
      const checkAssets = () => {
        const spec = lastSpec, gen = ++checkGen;
        if (!spec || !spec.props.some(p => p.asset)) return;
        checkMotionAssets(spec).then(extra => {
          if (gen !== checkGen || !extra.length) return;
          warnings = warnings.concat(extra).sort((a, b) => a.line - b.line);
          renderWarnings();
        }, () => {});
      };

      let def = resolve();
      if (!def) {
        VZ.fail(this, 'vz-motion: provide preset="cache|queue|binary-search|ci-pipeline|auth-cookie|retry-storm" or actor/prop DSL');
        renderWarnings();
        if (warnings.length) this.append(warnBox);
        return;
      }

      const height = Math.max(170, parseInt(this.getAttribute('height'), 10) || 235);
      const caption = this.getAttribute('caption') || '';
      const noFloor = this.hasAttribute('no-floor');
      const noFrame = this.hasAttribute('no-frame');
      const labelOf = () => this.getAttribute('label') || def.label || 'Animated scene';

      const stage = document.createElement('div');
      stage.className = `vzmo-stage${noFrame ? ' no-frame' : ''}`;
      stage.style.height = `${height}px`;
      stage.tabIndex = 0;
      stage.setAttribute('role', 'group');
      stage.setAttribute('aria-roledescription', 'animation');
      stage.setAttribute('aria-keyshortcuts', 'Space Enter ArrowLeft ArrowRight');

      const canvas = document.createElement('canvas');
      canvas.className = 'vzmo-canvas';
      canvas.setAttribute('role', 'img');
      stage.append(canvas);
      const setLabels = () => {
        canvas.setAttribute('aria-label', labelOf());
        stage.setAttribute('aria-label', `${labelOf()} (Space: play or pause, arrow keys: seek)`);
      };
      setLabels();

      if (this.getAttribute('title')) {
        const badge = document.createElement('span');
        badge.className = 'vzmo-pill';
        badge.textContent = this.getAttribute('title');
        stage.append(badge);
      }

      const bar = document.createElement('div');
      bar.className = 'vzmo-bar';
      bar.innerHTML = '<button type="button" class="vz-btn sm" data-a="toggle">Pause</button>'
        + '<button type="button" class="vz-btn sm" data-a="replay">Replay</button>'
        + '<input type="range" class="vzmo-scrub" min="0" max="1000" step="1" value="0" aria-label="Timeline position">'
        + '<button type="button" class="vz-btn sm" data-a="png">PNG</button>'
        + '<button type="button" class="vz-btn sm" data-a="webm" hidden>WebM</button>';
      stage.append(bar);
      const toggleBtn = bar.querySelector('[data-a="toggle"]');
      const replayBtn = bar.querySelector('[data-a="replay"]');
      const scrub = bar.querySelector('.vzmo-scrub');
      const webmBtn = bar.querySelector('[data-a="webm"]');
      if (isStatic) { toggleBtn.remove(); replayBtn.remove(); }

      const parts = [stage, warnBox];
      if (caption) parts.push(Object.assign(document.createElement('figcaption'), { className: 'vzmo-cap', textContent: caption }));
      this.replaceChildren(...parts);
      renderWarnings();
      checkAssets();

      const ctx = canvas.getContext('2d');
      const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      let reduced = !!(mq && mq.matches);
      let pal = readPalette(this);
      let raf = 0, visible = false, lastTs = 0;
      let t = 0, u = 0, playing = false, paused = isStatic, scrubbed = false, since = 99, playedOnce = false;
      let waveT = -1, recording = false;
      let io = null, ro = null;
      const WAVE_DUR = 1.25;
      const dur = () => def.dur || 6;

      const settleStill = () => {
        playing = false;
        scrubbed = true;
        u = stillT != null ? clamp(stillT / dur(), 0, 1) : REP_U;
      };
      if (isStatic || reduced) settleStill();
      else if (playMode === 'loop') playing = true;

      const animating = () => recording || (!paused && !isStatic && (playing || waveT >= 0 || !reduced));

      // Film features: <vz-motion no-principles exaggerate="1.5" vignette="0.4" no-typewriter>
      const noPrinciples = this.hasAttribute('no-principles');
      const labelsAttr = this.hasAttribute('labels'); // <vz-motion labels>: name tags under actors and props (off by default)
      const exAttr = parseFloat(this.getAttribute('exaggerate'));
      const vigAttr = this.hasAttribute('vignette') ? (this.getAttribute('vignette') === '' ? 0.45 : clamp(parseFloat(this.getAttribute('vignette')) || 0, 0, 1)) : null;
      const noTypewriter = this.hasAttribute('no-typewriter');

      // Sets (backgrounds) load through VZ.assets.setLayers; a set that cannot load falls back to the plain floor
      const setCache = new Map(); // "id|state" -> { status, far, mid, near, ground }
      const setWarned = new Set();
      const needSet = (id, state) => {
        const key = `${id}|${state}`;
        let rec = setCache.get(key);
        if (rec) return rec;
        rec = { status: 'loading' };
        setCache.set(key, rec);
        const fail = why => {
          rec.status = 'fail';
          if (!setWarned.has(id)) {
            setWarned.add(id);
            warnings.push(makeWarning(0, `set ${id}`, `${why}; the plain floor is drawn`));
            renderWarnings();
          }
          if (!raf) renderFrame();
        };
        // the assets lib may still be loading (a stage can start before it has loaded): load it, then ask for the set
        const ready = () => (window.VZ && window.VZ.assets && typeof window.VZ.assets.setLayers === 'function' ? window.VZ.assets : null);
        const getAssets = () => ready() ? Promise.resolve(ready())
          : window.VZ && typeof window.VZ.lib === 'function' ? Promise.resolve(window.VZ.lib('assets')).catch(() => null).then(ready) : Promise.resolve(null);
        getAssets().then(assets => {
          if (!assets) throw new Error('backgrounds need the sets pack (VZ.assets.setLayers is not available)');
          return assets.setLayers(`set:${id}`, state === 'day' ? '' : state, { color: pal.ink, size: 1280 });
        }).then(L => {
          if (!L || !(L.far || L.mid || L.near)) return fail(`set "${id}" not found in the sets pack`);
          Object.assign(rec, { status: 'ok', far: L.far, mid: L.mid, near: L.near, ground: Number(L.ground) || 300 });
          if (!raf) renderFrame();
        }, err => fail(err && /not available/.test(err.message) ? err.message : `set "${id}" failed to load (${err && err.message ? err.message : 'error'})`));
        return rec;
      };
      // One set layer, cover-fitted so its ground (y = ground in a 640 x 360 box) sits on the floor line, with parallax
      const drawSetLayer = (c, img, V, f, ground, alpha) => {
        if (!img || alpha <= 0.002) return;
        const iw = 640, ih = 360;
        const k0 = Math.max(V.cw / iw, V.gy0 / ground) * 1.12;
        const k = k0 * (1 + (V.zoom - 1) * f);
        const shiftX = V.panX * f;
        let x0 = V.cw / 2 - (iw * k) / 2 - shiftX;
        x0 = clamp(x0, V.cw - iw * k, 0);
        const y0 = V.gy - ground * k;
        c.save();
        c.globalAlpha *= alpha;
        try { c.drawImage(img, x0, y0, iw * k, ih * k); } catch { /* a broken image draws nothing */ }
        c.restore();
      };
      let layerCanvas = null;
      // Depth of field for film scenes: the far set layer is drawn from a softly blurred copy (made once per image)
      const softCache = new WeakMap();
      const soft = img => {
        if (!img || typeof document === 'undefined') return img;
        if (softCache.has(img)) return softCache.get(img);
        let out = img;
        try {
          const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const cx = cv.getContext('2d');
          if (w && h && cx && 'filter' in cx) { cx.filter = `blur(${Math.max(1, w / 640).toFixed(1)}px)`; cx.drawImage(img, 0, 0, w, h); out = cv; }
        } catch { out = img; }
        softCache.set(img, out);
        return out;
      };

      // Draw the scene at state S into ctx (cw x ch css px at dpr). Used by the element's canvas and by renderTo().
      const paint = (ctx, cw, ch, dpr, S, clear, base) => {
        Object.assign(C, pal);
        FILM = !!def.film;
        const setBase = c => { if (base) { c.setTransform(base); c.scale(dpr, dpr); } else c.setTransform(dpr, 0, 0, dpr, 0, 0); };
        setBase(ctx);
        if (clear) ctx.clearRect(0, 0, cw, ch);

        const worldW = def.width || 460;
        const worldH = Math.max(GY, def.top || GY) + (H - GY);
        const Sscale = Math.min((cw - 24) / worldW, ch / worldH);
        const gy = ch - (H - GY) * Sscale;
        const cam = typeof def.camera === 'function' ? def.camera(S) : null;
        const FOCUS = 0; // camera (x, y) = the world point kept at the floor centre; zoom alone never moves the floor
        const groundY = cam ? gy + (cam.zoom * (FOCUS + cam.y) - FOCUS) * Sscale : gy;
        const film = typeof def.envAt === 'function';
        const env = film ? def.envAt(S.on ? S.T : 0) : null;
        const tw = env ? env.time : null;
        const shake = cam && cam.shake ? cam.shake : null;

        // backgrounds: the set's far and mid layers, else a dusk / night sky over the plain floor
        let setOk = false, nearLayers = [];
        const V = { cw, ch, gy: groundY, gy0: gy, zoom: cam ? cam.zoom : 1, panX: cam ? cam.x * Sscale * cam.zoom : 0 };
        if (shake) { ctx.save(); ctx.translate(shake[0], shake[1]); }
        if (env && env.sets.length) {
          const recs = env.sets.map(e => ({ e, r: needSet(e.id, e.state) }));
          if (recs.some(q => q.r.status === 'ok')) {
            setOk = true;
            let acc = 0;
            const ok = recs.filter(q => q.r.status === 'ok');
            for (const q of ok) {
              acc += q.e.w;
              const a = acc > 0 ? q.e.w / acc : 1; // sequential "over": the sum of weighted layers
              drawSetLayer(ctx, def.film ? soft(q.r.far) : q.r.far, V, 0.2, q.r.ground, a);
              drawSetLayer(ctx, q.r.mid, V, 0.55, q.r.ground, a);
              nearLayers.push([q.r.near, q.r.ground, a]);
            }
          }
        }
        const dark = tw ? tw.dusk * 0.5 + tw.night : 0;
        if (!setOk && tw && dark > 0.01) {
          const sky = ctx.createLinearGradient(0, 0, 0, groundY);
          const night = pal.dark ? ['#0b1020', '#1b2440'] : ['#2b3560', '#56668f'], dusk = ['#f2b48c', '#f8dcc0'];
          sky.addColorStop(0, mixColor(night[0], dusk[0], tw.night / Math.max(0.01, tw.night + tw.dusk), night[0]));
          sky.addColorStop(1, mixColor(night[1], dusk[1], tw.night / Math.max(0.01, tw.night + tw.dusk), night[1]));
          ctx.save(); ctx.globalAlpha *= clamp(tw.night + tw.dusk, 0, 1); ctx.fillStyle = sky; ctx.fillRect(0, 0, cw, Math.max(0, groundY)); ctx.restore();
        }

        // the world (and the plain floor) goes to an offscreen layer when it must be tinted for dusk or night
        const tint = film && tw && (tw.dusk > 0.01 || tw.night > 0.01);
        let g = ctx;
        if (tint && typeof document !== 'undefined') {
          if (!layerCanvas) layerCanvas = document.createElement('canvas');
          const W = Math.max(1, Math.round(cw * dpr)), Hh = Math.max(1, Math.round(ch * dpr));
          if (layerCanvas.width !== W || layerCanvas.height !== Hh) { layerCanvas.width = W; layerCanvas.height = Hh; }
          g = layerCanvas.getContext('2d');
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.clearRect(0, 0, cw, ch);
        }
        if (!noFloor && !setOk && groundY < ch && def.film) {
          // film floor: a flat band, a slightly darker strip at the ground line, no ink line
          g.fillStyle = pal.floor;
          g.fillRect(0, groundY, cw, ch - groundY);
          g.fillStyle = pal.dark ? 'rgba(0,0,0,0.18)' : 'rgba(60,40,80,0.07)';
          g.fillRect(0, groundY, cw, Math.min(ch - groundY, 4 * Math.max(0.75, Sscale)));
        } else if (!noFloor && !setOk && groundY < ch) {
          g.fillStyle = pal.floor;
          g.fillRect(0, groundY, cw, ch - groundY);
          // Hand-wobbled ground line (stick-scene signature)
          g.save();
          g.strokeStyle = pal.ink;
          g.lineWidth = 2.0 * Math.min(1.15, Math.max(0.75, Sscale));
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          const step = 6;
          for (let x = -step; x <= cw + step; x += step) {
            const yy = groundY + wob(x / 6) * Math.max(0.75, Sscale);
            if (x === -step) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.stroke();
          g.restore();
        }
        const world = c => {
          c.translate(cw / 2, gy);
          c.scale(Sscale, Sscale);
          if (cam) {
            c.translate(0, -FOCUS);
            c.scale(cam.zoom, cam.zoom);
            c.translate(-cam.x, FOCUS + cam.y);
          }
          c.lineCap = 'round';
          c.lineJoin = 'round';
        };
        g.save();
        world(g);
        const overlay = g !== ctx ? [] : null;
        const Sx = film ? Object.assign({}, S, { principles: noPrinciples ? false : undefined, exaggerate: Number.isFinite(exAttr) ? exAttr : undefined, typewriter: noTypewriter ? false : undefined, labels: labelsAttr ? true : undefined, shade: tw, overlay }) : S;
        try {
          def.draw(g, Sx, VZ.motionRig);
        } catch (err) {
          console.error('[vz-motion] draw failed', err);
        }
        settle = 1;
        g.restore();
        if (g !== ctx) {
          // dusk warms and night cools the world: a tint on the drawn pixels only
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = `rgba(255,140,70,${(0.16 * tw.dusk).toFixed(3)})`;
          if (tw.dusk > 0.01) g.fillRect(0, 0, layerCanvas.width, layerCanvas.height);
          g.fillStyle = `rgba(22,32,82,${(0.36 * tw.night).toFixed(3)})`;
          if (tw.night > 0.01) g.fillRect(0, 0, layerCanvas.width, layerCanvas.height);
          g.restore();
          ctx.save();
          setBase(ctx);
          ctx.drawImage(layerCanvas, 0, 0, cw, ch);
          ctx.restore();
        }
        // the set's near layer in front, then the glow of lamps and screens
        for (const [img, ground, a] of nearLayers) drawSetLayer(ctx, img, V, 1.15, ground, a);
        if (film && typeof def.drawLights === 'function' && tw) {
          const strength = tw.day * 0.12 + tw.dusk * 0.6 + tw.night;
          ctx.save(); world(ctx);
          def.drawLights(ctx, S, strength);
          ctx.restore();
        }
        if (film && typeof def.drawScreenFx === 'function') def.drawScreenFx(ctx, S, { cw, ch, gy: groundY });
        if (overlay && overlay.length) { ctx.save(); world(ctx); for (const f of overlay) f(ctx); ctx.restore(); }
        if (shake) ctx.restore();
        // colour grading for film scenes: a soft light wash from the sky by time of day (warm morning, orange dusk, blue night)
        if (def.film && typeof ctx.createLinearGradient === 'function') {
          const td = tw || { day: 1, dusk: 0, night: 0 };
          const mixA = (d, k, n) => (d * td.day + k * td.dusk + n * td.night).toFixed(3);
          const gr = ctx.createLinearGradient(0, 0, 0, ch);
          if (gr) {
          gr.addColorStop(0, `rgba(${Math.round(255 * (td.day + td.dusk) + 60 * td.night)},${Math.round(232 * td.day + 150 * td.dusk + 80 * td.night)},${Math.round(196 * td.day + 100 * td.dusk + 170 * td.night)},${mixA(0.1, 0.2, 0.18)})`);
          gr.addColorStop(1, `rgba(${Math.round(120 * td.dusk + 10 * td.night)},${Math.round(60 * td.dusk + 15 * td.night)},${Math.round(140 * td.dusk + 45 * td.night)},${mixA(0, 0.1, 0.14)})`);
          ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch); ctx.restore();
          }
        }
        // vignette, then letterbox bars
        const vig = Math.max(vigAttr ?? 0, env ? env.vignette : 0, tw ? tw.night * 0.35 : 0);
        if (vig > 0.01) {
          const r0 = Math.hypot(cw, ch) / 2;
          const vg = ctx.createRadialGradient(cw / 2, ch / 2, r0 * 0.45, cw / 2, ch / 2, r0 * 1.05);
          vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${(0.55 * vig).toFixed(3)})`);
          ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
        }
        if (cam && cam.letterbox) {
          const bh = ch * 0.11 * cam.letterbox;
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, cw, bh); ctx.fillRect(0, ch - bh, cw, bh);
        }
        FILM = false;
      };

      const frameState = () => {
        const w = playing ? E.sm(seg(u, 0, 0.07)) * E.sm(1 - seg(u, 0.93, 1)) : 0;
        const wk = waveT >= 0 ? E.soft(seg(waveT, 0, 0.25)) * (1 - E.soft(seg(waveT, WAVE_DUR - 0.3, WAVE_DUR))) : 0;
        settle = playing ? 1 : E.sm(clamp(since / 0.8, 0, 1));
        return { t, on: playing || scrubbed || recording, u, T: u * dur(), w, since, wave: wk, wt: waveT, C: pal };
      };
      const renderFrame = () => {
        const rect = stage.getBoundingClientRect();
        const cw = Math.max(260, Math.round(rect.width || 600));
        const ch = Math.max(170, Math.round(rect.height || height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }
        paint(ctx, cw, ch, dpr, frameState(), true);
      };
      // renderTo(ctx, w, h, sec): draw the frame at sec into any 2D context of w x h px; the element's canvas is untouched
      const renderTo = (c, w, h, sec) => {
        if (!c || !(w > 0) || !(h > 0)) return;
        const S = { t, on: true, u: clamp((Number(sec) || 0) / dur(), 0, 1), T: clamp(Number(sec) || 0, 0, dur()), w: 0, since: 99, wave: 0, wt: -1, C: pal };
        const prevSettle = settle;
        settle = 1;
        c.save();
        c.beginPath(); c.rect(0, 0, w, h); c.clip();
        // the caller's current transform is kept: (0, 0, w, h) is in its coordinates
        const m = typeof c.getTransform === 'function' ? c.getTransform() : null;
        paint(c, w, h, 1, S, false, m);
        c.restore();
        settle = prevSettle;
      };

      const sync = () => {
        const anim = animating();
        toggleBtn.textContent = anim ? 'Pause' : 'Play';
        toggleBtn.setAttribute('aria-label', anim ? 'Pause animation' : 'Play animation');
        scrub.value = String(Math.round(u * 1000));
        scrub.setAttribute('aria-valuetext', `${(u * dur()).toFixed(1)} of ${dur().toFixed(1)} seconds`);
        stage.classList.toggle('is-paused', paused || (!playing && playedOnce));
      };

      const tick = ts => {
        raf = 0;
        if ((!visible && !recording) || !animating()) return;
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        if (!reduced) t += dt;
        if (waveT >= 0) {
          waveT += dt;
          if (waveT > WAVE_DUR) { waveT = -1; if (playMode === 'loop') { u = 0; playing = true; } }
        } else if (playing) {
          u += dt / dur();
          if (u >= 1) {
            if (playMode === 'loop' || recording) u -= 1;
            else {
              u = 0; playing = false; since = 0;
              if (reduced) settleStill();
              sync();
            }
          }
        } else {
          since += dt;
        }
        renderFrame();
        scrub.value = String(Math.round(u * 1000));
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (!raf && (visible || recording) && animating()) { lastTs = 0; raf = requestAnimationFrame(tick); }
      };
      const stopLoop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

      const play = () => {
        if (isStatic) return;
        paused = false;
        if (!playing) {
          if (!scrubbed || u >= 0.999) u = 0;
          playing = true;
        }
        scrubbed = false; since = 99; playedOnce = true;
        sync(); renderFrame(); startLoop();
      };
      const pause = () => { paused = true; stopLoop(); sync(); renderFrame(); };
      const replay = () => {
        if (isStatic) return;
        paused = false; u = 0; playing = true; scrubbed = false; waveT = -1; since = 99; playedOnce = true;
        sync(); renderFrame(); startLoop();
      };
      let liveAt = 0;
      const seek = (sec, opts) => {
        // live: an external clock drives scene time, and the idle clock (breathing, blinks) keeps running with real time
        if (opts && opts.live) {
          const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
          if (liveAt && !reduced) t += clamp(now - liveAt, 0, 0.1);
          liveAt = now;
        } else liveAt = 0;
        u = clamp((Number(sec) || 0) / dur(), 0, 1);
        scrubbed = true; playing = false; paused = true;
        stopLoop(); sync(); renderFrame();
      };

      const pickMime = () => {
        if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
        return ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
      };
      if (!pickMime()) webmBtn.remove();
      const fileBase = `vizbox-motion-${preset || 'scene'}`;
      const record = () => {
        const mime = pickMime();
        if (!mime || recording) return;
        let stream, rec;
        try {
          stream = canvas.captureStream(30);
          rec = new MediaRecorder(stream, { mimeType: mime });
        } catch {
          VZ.toast('WebM recording is not available in this browser');
          return;
        }
        const chunks = [];
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          recording = false;
          stream.getTracks().forEach(tr => tr.stop());
          webmBtn.disabled = false;
          webmBtn.textContent = 'WebM';
          if (isStatic || reduced) settleStill();
          else if (playMode !== 'loop') { playing = false; u = 0; since = 0; }
          sync(); renderFrame();
          if (!chunks.length) { VZ.toast('WebM recording produced no data'); return; }
          download(new Blob(chunks, { type: 'video/webm' }), `${fileBase}.webm`);
          VZ.toast('Motion WebM downloaded (one full loop)');
        };
        recording = true;
        webmBtn.disabled = true;
        webmBtn.textContent = 'Recording…';
        u = 0; playing = true; scrubbed = false; since = 99;
        stopLoop();
        renderFrame();
        rec.start(250);
        lastTs = 0;
        raf = requestAnimationFrame(tick);
        setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, dur() * 1000 + 250);
      };

      stage.addEventListener('click', e => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'png') {
          e.stopPropagation();
          renderFrame();
          canvas.toBlob(b => {
            if (!b) return;
            download(b, `${fileBase}.png`);
            VZ.toast('Motion snapshot PNG downloaded');
          });
          return;
        }
        if (act === 'webm') { record(); return; }
        if (act === 'toggle') { if (animating()) pause(); else play(); return; }
        if (act === 'replay') { replay(); return; }
        if (e.target.closest('.vzmo-bar') || isStatic || reduced) return;
        replay();
      });

      if (playMode === 'hover') stage.addEventListener('mouseenter', () => { if (!reduced) replay(); });

      stage.addEventListener('keydown', e => {
        if (e.target !== stage) return;
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          if (!isStatic) { if (animating()) pause(); else play(); }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          replay();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          seek(u * dur() + (e.key === 'ArrowRight' ? 0.5 : -0.5));
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          seek(e.key === 'Home' ? 0 : dur());
        }
      });
      scrub.addEventListener('input', () => seek((Number(scrub.value) / 1000) * dur()));

      const onTheme = () => { pal = readPalette(this); renderFrame(); };
      const onMq = e => {
        reduced = !!e.matches;
        if (reduced) {
          if (!recording) { stopLoop(); if (!isStatic && !paused) settleStill(); }
        } else if (!isStatic) {
          scrubbed = false; u = 0; paused = false;
          playing = playMode === 'loop';
        }
        sync(); renderFrame(); startLoop();
      };

      this._invalidate = () => { if (!raf) renderFrame(); };
      this._refresh = () => {
        const next = resolve();
        if (next) def = next;
        renderWarnings();
        checkAssets();
        setLabels();
        if (!raf) renderFrame();
      };
      this._api = {
        start: () => {
          if (this._live) return;
          this._live = true;
          LIVE.add(this);
          pal = readPalette(this);
          if (typeof IntersectionObserver === 'function') {
            io = new IntersectionObserver(entries => {
              visible = !!entries[entries.length - 1]?.isIntersecting;
              if (visible) {
                if (playMode === 'view' && !playedOnce && !reduced) replay();
                renderFrame();
                startLoop();
              } else stopLoop();
            }, { threshold: 0.1 });
            io.observe(stage);
          } else visible = true;
          if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { if (!raf) renderFrame(); }); ro.observe(stage); }
          document.addEventListener('vz:theme', onTheme);
          if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
          sync();
          renderFrame();
          startLoop();
        },
        stop: () => {
          this._live = false;
          LIVE.delete(this);
          stopLoop();
          visible = false;
          if (io) io.disconnect();
          if (ro) ro.disconnect();
          io = ro = null;
          document.removeEventListener('vz:theme', onTheme);
          if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }
        },
        play, pause, replay, seek, renderTo,
        cues: () => (def && def.cues) || [],
        idle: () => t,
        stateAt: sec => (def && typeof def.stateAt === 'function' ? def.stateAt(Number(sec) || 0) : null),
        duration: dur,
        time: () => u * dur(),
      };
    }
  }

  VZ.define('vz-motion', VzMotion);
})();
