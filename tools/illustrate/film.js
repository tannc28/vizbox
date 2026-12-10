/* vz-film — a short animated film cut from several vz-motion scenes: shots, transitions, title cards, subtitles, sound, one timeline, video export.
   Markup:
     <vz-film title="A day in Hanoi" aspect="16:9" [autoplay] [loop] [audio="music.mp3"] [audio-offset="0"]
              [transition="fade"] [transition-dur="0.6"]>
       <vz-card title="A day in Hanoi" dur="3" tone="ink">Morning to night</vz-card>
       <vz-shot dur="7" transition="wipe-left" title="Ride to work" sky="day" push="1.06">
         <vz-motion play="none"><script type="text/plain"> ...motion DSL... </script></vz-motion>
         <vz-sub at="1.2..3.4" who="Minh">Traffic is light today.</vz-sub>
         <vz-sfx at="2.1" src="horn.mp3" volume="0.6"></vz-sfx>
       </vz-shot>
       <track src="subs.vtt">          film-level WebVTT (film time); a <track> inside a shot uses shot time
     </vz-film>
   vz-film attributes: title | aspect=16:9|4:3|1:1|9:16 | autoplay (starts when in view, never under reduced motion)
     | loop | audio=<url> (music or voice track) | audio-offset=<film second where the track starts>
     | transition / transition-dur (defaults for every shot, "fade" and 0.6) | label (accessible description).
   vz-shot attributes: dur (default: the motion's "dur:" header, else 5) | transition=cut|fade|dip-black|dip-white|
     wipe-left|wipe-right|iris|slide-left|zoom (how this shot enters) | transition-dur | title (chapter label on the
     scrubber and a lower-third caption at the start of the shot) | sky=day|dusk|plain (backdrop behind the stage)
     | push=1.06 (slow camera push-in over the shot) | still=<sec> (frame shown under reduced motion).
     Content: one <vz-motion> (use play="none": the film clock drives it), a still <vz-scene>/<vz-iso>/<svg>, or <img>.
   vz-card (title or intertitle): title | text content (smaller line) | dur (default 3) | tone=ink|paper|accent|ok|warn|bad|info
     | transition | transition-dur. Cards are drawn on the film canvas, so they export with the film.
   Subtitles: <vz-sub at="start..end" [who="Name"]>text</vz-sub> in shot time, or WebVTT cues (<v Name> sets who).
   Sound: <vz-sfx at="sec" src="url" [volume=0..1]> plays a short sound at that shot time; audio= follows the film:
     while the track plays the film clock follows audio.currentTime, so voice and music stay in sync.
   Transitions overlap the end of the previous shot by transition-dur (cut = 0); the first shot's transition
   fades in from black. One film clock seeks every visible shot, so the film is frame-exact and scrubbable.
   Controls: play/pause, scrubber with shot markers and chapter labels, previous/next shot, captions, volume (when
   there is sound), speed 0.5x/1x/2x, fullscreen, Export. Keys: Space play/pause, Left/Right 1 s, Shift+Left/Right
   previous/next shot, Home/End, F fullscreen, C captions. prefers-reduced-motion: no autoplay, transitions become
   cuts, the first clean frame of each shot is shown and the step buttons walk through the shots.
   Export (shown only where canvas.captureStream + MediaRecorder exist): "Export video" steps the clock frame by frame
   at 30 fps onto a 1280-wide canvas, burns in subtitles when ticked, mixes the audio track and sfx through WebAudio
   (MediaStreamAudioDestinationNode) and downloads one WebM; "Export frames" writes PNG frames into a store-only ZIP.
   Element API: el.play(), el.pause(), el.seek(sec), el.next(), el.prev(), el.duration, el.currentTime, el.shotIndex,
     el.timeline, el.exportVideo({ burnSubs, fps, onProgress }) -> Promise<Blob>, el.exportFrames({ fps }) -> Promise<Blob>.
     Events: "vz-film:shot" (detail { index, title }), "vz-film:end".
   Markdown fence (```film) or <script type="text/plain"> inside <vz-film>:
     ```film
     title: A day in Hanoi
     aspect: 16:9
     audio: music.mp3
     card "A day in Hanoi" "Morning to night" dur=3 tone=ink
     shot dur=7 transition=wipe-left title="Ride to work" sky=day push=1.06
       dur: 7
       width: 560
       actor minh at -220 label="Minh"
       prop bike kind=everyday:motorbike at -160
       0.3..1.6 : minh mount bike
       1.8..6.0 : drive bike -> 180 ease=io
     sub 2.0..4.5 Minh: "Traffic is light today."
     sfx 2.1 src="horn.mp3" volume=0.6
     card "The end" dur=2.5 transition=dip-black
     ```
     Header lines: title: | aspect: | audio: | audio-offset: | transition: | transition-dur:.
     A shot line is followed by its indented motion DSL; "sub" and "sfx" lines attach to the shot or card above.
     Mistakes are listed in a warning panel under the film ("line N: text: reason").
   JS API (pure, used by the tests): VZ.film = { parseFilmDSL, buildTimeline, locate, transitionFx, subsAt, sfxBetween,
     parseVTT, createClock, crc32, zipStore, TRANSITIONS, ASPECTS }. */
(() => {
  const VZ = window.VZ;
  const TRANSITIONS = ['cut', 'fade', 'dip-black', 'dip-white', 'wipe-left', 'wipe-right', 'iris', 'slide-left', 'zoom'];
  const ASPECTS = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '9:16': 9 / 16 };
  const TONES = ['ink', 'paper', 'accent', 'ok', 'warn', 'bad', 'info'];
  const SKIES = ['day', 'dusk', 'plain'];
  const DEFAULT_TDUR = 0.6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sm = k => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };
  const num = (v, d = null) => { const n = Number(v); return v != null && String(v).trim() !== '' && Number.isFinite(n) ? n : d; };

  // ---------- Small parsers ----------
  // "1.2", "0:03.5", "00:00:03.500" -> seconds
  function parseTime(str) {
    const s = String(str == null ? '' : str).trim();
    if (!s) return null;
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:[.,]\d+)?)$/.exec(s);
    if (!m) return null;
    return (Number(m[1] || 0) * 3600) + Number(m[2]) * 60 + Number(m[3].replace(',', '.'));
  }
  function parseRange(str) {
    const m = /^\s*([\d:.,]+)\s*(?:\.\.|-->)\s*([\d:.,]+)\s*$/.exec(String(str || ''));
    if (!m) return null;
    const a = parseTime(m[1]), b = parseTime(m[2]);
    return a == null || b == null || b <= a ? null : [a, b];
  }
  // key=value / key="value" / "quoted" / bare -> { attrs, quoted: [], bare: [] }
  function parseArgs(str) {
    const out = { attrs: {}, quoted: [], bare: [] };
    const re = /([a-z][a-z0-9-]*)=("([^"]*)"|\S+)|"([^"]*)"|(\S+)/gi;
    let m;
    while ((m = re.exec(str))) {
      if (m[1]) out.attrs[m[1].toLowerCase()] = m[3] != null ? m[3] : m[2];
      else if (m[4] != null) out.quoted.push(m[4]);
      else out.bare.push(m[5]);
    }
    return out;
  }
  function suggest(word, list) {
    const w = String(word || '').toLowerCase();
    let best = '', score = 99;
    for (const c of list) {
      const d = lev(w, c);
      if (d < score) { score = d; best = c; }
    }
    return score <= Math.max(2, Math.floor(w.length / 3)) ? best : '';
  }
  function lev(a, b) {
    const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return dp[b.length];
  }
  const warn = (line, text, reason, hint) => ({ line, message: `line ${line}: ${String(text).trim().slice(0, 80)}: ${reason}${hint ? ` (did you mean "${hint}"?)` : ''}` });
  const motionDurOf = text => { const m = /^\s*dur:\s*([\d.]+)/m.exec(String(text || '')); return m ? Number(m[1]) : null; };
  const dedentLines = lines => {
    const pads = lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length);
    const pad = pads.length ? Math.min(...pads) : 0;
    return lines.map(l => l.slice(pad)).join('\n').replace(/^\n+|\s+$/g, '');
  };

  function checkTransition(item, attrs, line, raw, warnings) {
    if (attrs.transition != null) {
      const tr = String(attrs.transition).toLowerCase();
      if (TRANSITIONS.includes(tr)) item.transition = tr;
      else warnings.push(warn(line, raw, `unknown transition "${attrs.transition}" (use ${TRANSITIONS.join('|')})`, suggest(tr, TRANSITIONS)));
    }
    if (attrs['transition-dur'] != null) {
      const d = num(attrs['transition-dur']);
      if (d == null || d < 0) warnings.push(warn(line, raw, 'transition-dur needs seconds >= 0'));
      else item.tdur = d;
    }
  }

  // ---------- Film DSL ----------
  function parseFilmDSL(text) {
    const film = { title: '', aspect: '16:9', audio: '', audioOffset: 0, transition: 'fade', tdur: DEFAULT_TDUR, items: [], warnings: [] };
    const W = film.warnings;
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const indentOf = l => l.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    const base = Math.min(...lines.filter(l => l.trim()).map(indentOf), 99);
    let last = null;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const ln = i + 1;
      const s = raw.trim();
      if (!s || s.startsWith('#') || s.startsWith('//')) continue;
      if (indentOf(raw) > base) { W.push(warn(ln, s, 'indented line without a shot above it')); continue; }
      const head = /^([a-z][a-z-]*):\s*(.*)$/i.exec(s);
      if (head && !/^(card|shot|sub|sfx)\b/i.test(s)) {
        const key = head[1].toLowerCase(), val = head[2].trim().replace(/^"|"$/g, '');
        if (key === 'title') film.title = val;
        else if (key === 'aspect') {
          if (ASPECTS[val]) film.aspect = val;
          else W.push(warn(ln, s, `unknown aspect (use ${Object.keys(ASPECTS).join('|')})`));
        } else if (key === 'audio') film.audio = val;
        else if (key === 'audio-offset') film.audioOffset = num(val, 0);
        else if (key === 'transition') {
          if (TRANSITIONS.includes(val.toLowerCase())) film.transition = val.toLowerCase();
          else W.push(warn(ln, s, 'unknown transition', suggest(val, TRANSITIONS)));
        } else if (key === 'transition-dur') film.tdur = Math.max(0, num(val, DEFAULT_TDUR));
        else W.push(warn(ln, s, 'unknown header (use title|aspect|audio|audio-offset|transition|transition-dur)'));
        continue;
      }
      const word = s.split(/\s+/)[0].toLowerCase();
      const rest = s.slice(word.length).trim();
      if (word === 'shot') {
        const a = parseArgs(rest);
        const block = [];
        while (i + 1 < lines.length && (!lines[i + 1].trim() || indentOf(lines[i + 1]) > base)) block.push(lines[++i]);
        const item = { kind: 'shot', line: ln, dur: null, title: a.attrs.title || '', sky: 'plain', push: 1, still: null, subs: [], sfx: [], motion: dedentLines(block), image: a.attrs.image || a.attrs.src || '' };
        if (a.attrs.dur != null) {
          const d = num(a.attrs.dur);
          if (d == null || d <= 0) W.push(warn(ln, s, 'dur needs seconds > 0')); else item.dur = d;
        }
        if (a.attrs.sky != null) {
          if (SKIES.includes(a.attrs.sky)) item.sky = a.attrs.sky;
          else W.push(warn(ln, s, `unknown sky (use ${SKIES.join('|')})`, suggest(a.attrs.sky, SKIES)));
        }
        if (a.attrs.push != null) item.push = clamp(num(a.attrs.push, 1), 0.8, 1.5);
        if (a.attrs.still != null) item.still = num(a.attrs.still);
        checkTransition(item, a.attrs, ln, s, W);
        if (item.dur == null) item.dur = motionDurOf(item.motion);
        if (!item.motion && !item.image) W.push(warn(ln, s, 'shot has no indented motion DSL or image='));
        for (const k of Object.keys(a.attrs)) {
          if (!['dur', 'transition', 'transition-dur', 'title', 'sky', 'push', 'still', 'image', 'src'].includes(k)) W.push(warn(ln, s, `unknown shot key "${k}"`));
        }
        film.items.push(item);
        last = item;
      } else if (word === 'card') {
        const a = parseArgs(rest);
        const item = { kind: 'card', line: ln, dur: 3, title: a.attrs.title || a.quoted[0] || '', text: a.attrs.text || a.quoted[1] || '', tone: 'ink', subs: [], sfx: [] };
        if (a.attrs.dur != null) {
          const d = num(a.attrs.dur);
          if (d == null || d <= 0) W.push(warn(ln, s, 'dur needs seconds > 0')); else item.dur = d;
        }
        if (a.attrs.tone != null) {
          if (TONES.includes(a.attrs.tone)) item.tone = a.attrs.tone;
          else W.push(warn(ln, s, `unknown tone (use ${TONES.join('|')})`, suggest(a.attrs.tone, TONES)));
        }
        checkTransition(item, a.attrs, ln, s, W);
        if (!item.title && !item.text) W.push(warn(ln, s, 'card needs a "title"'));
        film.items.push(item);
        last = item;
      } else if (word === 'sub') {
        const m = /^(\S+)\s+(?:([^":]+?):\s*)?"([^"]*)"\s*$/.exec(rest);
        const r = m && parseRange(m[1]);
        if (!last) W.push(warn(ln, s, 'sub needs a shot or card above it'));
        else if (!m) W.push(warn(ln, s, 'expected: sub <start>..<end> [Who:] "text"'));
        else if (!r) W.push(warn(ln, s, 'bad time range (use start..end with end > start)'));
        else last.subs.push({ start: r[0], end: r[1], who: (m[2] || '').trim(), text: m[3] });
      } else if (word === 'sfx') {
        const a = parseArgs(rest);
        const at = parseTime(a.bare[0]);
        const src = a.attrs.src || a.quoted[0] || '';
        if (!last) W.push(warn(ln, s, 'sfx needs a shot or card above it'));
        else if (at == null || !src) W.push(warn(ln, s, 'expected: sfx <sec> src="url" [volume=0..1]'));
        else last.sfx.push({ at, src, volume: clamp(num(a.attrs.volume, 1), 0, 1) });
      } else {
        W.push(warn(ln, s, 'unknown line (use shot|card|sub|sfx or a header)', suggest(word, ['shot', 'card', 'sub', 'sfx'])));
      }
    }
    if (!film.items.length) W.push(warn(0, 'film', 'no shot or card'));
    return film;
  }

  // ---------- Timeline: items -> film clock ----------
  // Shot i enters with its transition, overlapping the end of shot i-1 by its transition duration (cut = 0).
  function buildTimeline(items, opts = {}) {
    const defT = opts.transition || 'fade';
    const defD = opts.tdur != null ? opts.tdur : DEFAULT_TDUR;
    const out = [];
    let end = 0;
    items.forEach((it, i) => {
      const dur = Math.max(0.1, num(it.dur, 5));
      const transition = TRANSITIONS.includes(it.transition) ? it.transition : defT;
      let tIn = transition === 'cut' ? 0 : Math.max(0, num(it.tdur, defD));
      tIn = i === 0 ? Math.min(tIn, dur * 0.5) : Math.min(tIn, dur * 0.5, out[i - 1].dur * 0.5);
      const start = i === 0 ? 0 : end - tIn;
      const entry = Object.assign({}, it, { index: i, dur, transition, tIn, start, end: start + dur });
      entry.cues = (it.subs || []).map(c => ({ start: start + c.start, end: start + c.end, who: c.who || '', text: c.text, shot: i }));
      entry.sounds = (it.sfx || []).map(c => ({ at: start + c.at, src: c.src, volume: c.volume == null ? 1 : c.volume, shot: i }));
      out.push(entry);
      end = entry.end;
    });
    return { items: out, duration: end, cues: out.flatMap(e => e.cues).sort((a, b) => a.start - b.start), sounds: out.flatMap(e => e.sounds).sort((a, b) => a.at - b.at) };
  }

  // Film time -> which shot(s) are on screen and their local times.
  function locate(tl, t) {
    const items = tl.items;
    if (!items.length) return null;
    const T = clamp(Number(t) || 0, 0, tl.duration);
    let i = items.findIndex((e, k) => T >= e.start && (T < e.end || k === items.length - 1));
    if (i < 0) i = items.length - 1;
    // A later shot that already started takes over (overlap = transition into it)
    while (i + 1 < items.length && T >= items[i + 1].start) i++;
    const cur = items[i];
    const local = T - cur.start;
    if (cur.tIn > 0 && local < cur.tIn) {
      const p = local / cur.tIn;
      const prev = i > 0 ? items[i - 1] : null;
      return {
        t: T, index: p < 0.5 && prev ? prev.index : cur.index, inIndex: cur.index, local, p, type: cur.transition,
        out: prev ? { index: prev.index, local: T - prev.start } : null,
      };
    }
    return { t: T, index: cur.index, inIndex: cur.index, local, p: 1, type: 'cut', out: null };
  }

  const FX = (o = {}) => Object.assign({ alpha: 1, clip: null, dx: 0, scale: 1 }, o);
  // How the outgoing and incoming shots are drawn at transition progress p (0..1); overlay = dip colour.
  function transitionFx(type, p) {
    const e = sm(p);
    switch (type) {
      case 'fade': return { out: FX(), in: FX({ alpha: e }), overlay: null };
      case 'dip-black':
      case 'dip-white': {
        const color = type === 'dip-black' ? 'black' : 'white';
        return p < 0.5
          ? { out: FX(), in: FX({ alpha: 0 }), overlay: { color, alpha: sm(p * 2) } }
          : { out: FX({ alpha: 0 }), in: FX(), overlay: { color, alpha: 1 - sm((p - 0.5) * 2) } };
      }
      case 'wipe-left': return { out: FX(), in: FX({ clip: { kind: 'rect', x0: 1 - e, x1: 1 } }), overlay: null };
      case 'wipe-right': return { out: FX(), in: FX({ clip: { kind: 'rect', x0: 0, x1: e } }), overlay: null };
      case 'iris': return { out: FX(), in: FX({ clip: { kind: 'circle', r: e } }), overlay: null };
      case 'slide-left': return { out: FX({ dx: -e }), in: FX({ dx: 1 - e }), overlay: null };
      case 'zoom': return { out: FX({ scale: 1 + 0.12 * e }), in: FX({ alpha: e, scale: 1.12 - 0.12 * e }), overlay: null };
      default: return { out: FX({ alpha: p >= 1 ? 0 : 1 }), in: FX({ alpha: p >= 1 ? 1 : 0 }), overlay: null };
    }
  }

  const subsAt = (tl, t) => tl.cues.filter(c => t >= c.start && t < c.end);
  // Sounds whose start lies in (from, to]; a jump backwards or a seek returns nothing.
  const sfxBetween = (tl, from, to) => (to > from && to - from < 1 ? tl.sounds.filter(s => s.at > from && s.at <= to) : []);

  // ---------- WebVTT ----------
  function parseVTT(text) {
    const cues = [];
    const blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/);
    for (const b of blocks) {
      const lines = b.split('\n').filter(Boolean);
      const k = lines.findIndex(l => l.includes('-->'));
      if (k < 0) continue;
      const m = /^\s*(\S+)\s+-->\s+(\S+)/.exec(lines[k]);
      const a = m && parseTime(m[1]), z = m && parseTime(m[2]);
      if (a == null || z == null || z <= a) continue;
      let body = lines.slice(k + 1).join('\n');
      let who = '';
      const v = /<v(?:\.[^\s>]*)?\s+([^>]+)>/.exec(body);
      if (v) who = v[1].trim();
      body = body.replace(/<[^>]+>/g, '').trim();
      if (body) cues.push({ start: a, end: z, who, text: body });
    }
    return cues;
  }

  // ---------- Film clock ----------
  // Internal clock by default; while an audio track plays (film time >= offset) the film follows audio.currentTime.
  function createClock({ duration = 0, audio = null, offset = 0, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 } = {}) {
    let t = 0, playing = false, rate = 1, last = 0, dur = duration, mode = 'internal';
    const audioLen = () => (audio && Number.isFinite(audio.duration) ? audio.duration : Infinity);
    const audioUsable = () => audio && !audio.error;
    const syncAudio = () => {
      if (!audioUsable()) return;
      const want = t - offset;
      if (!playing || want < 0 || want >= audioLen()) { if (!audio.paused) audio.pause(); return; }
      if (Math.abs((audio.currentTime || 0) - want) > 0.08) audio.currentTime = want;
      audio.playbackRate = rate;
      if (audio.paused) {
        const r = audio.play();
        if (r && typeof r.catch === 'function') r.catch(() => {});
      }
    };
    const clock = {
      get time() { return t; },
      get playing() { return playing; },
      get rate() { return rate; },
      get duration() { return dur; },
      get mode() { return mode; },
      setDuration(d) { dur = Math.max(0, d); t = clamp(t, 0, dur); },
      play() { if (t >= dur) t = 0; playing = true; last = now(); syncAudio(); },
      pause() { playing = false; mode = 'internal'; if (audioUsable() && !audio.paused) audio.pause(); },
      seek(x) { t = clamp(Number(x) || 0, 0, dur); last = now(); if (audioUsable()) { if (t - offset >= 0 && t - offset < audioLen()) audio.currentTime = t - offset; syncAudio(); } },
      setRate(r) { rate = r; if (audio) audio.playbackRate = r; },
      tick() {
        if (!playing) return { t, ended: false };
        const n = now();
        const dt = Math.max(0, n - last);
        last = n;
        const follow = audioUsable() && !audio.paused && !audio.seeking && !audio.ended && t >= offset;
        if (follow) { mode = 'audio'; t = (audio.currentTime || 0) + offset; } else { mode = 'internal'; t += dt * rate; }
        if (audioUsable() && audio.paused && t >= offset && t - offset < audioLen()) syncAudio();
        if (t >= dur) { t = dur; playing = false; if (audioUsable() && !audio.paused) audio.pause(); return { t, ended: true }; }
        return { t, ended: false };
      },
    };
    return clock;
  }

  // ---------- Store-only ZIP writer (no compression, no dependencies) ----------
  let CRC_TABLE = null;
  function crc32(bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABLE[n] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  // files: [{ name, data: Uint8Array }] -> array of Uint8Array parts (concatenate or wrap in a Blob)
  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const DOS_TIME = 0, DOS_DATE = (2026 - 1980) << 9 | 1 << 5 | 1;
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = f.data;
      const crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, DOS_TIME, true); h.setUint16(12, DOS_DATE, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, DOS_TIME, true); c.setUint16(14, DOS_DATE, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((s, p) => s + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    return [...parts, ...central, new Uint8Array(e.buffer)];
  }

  const api = { parseFilmDSL, buildTimeline, locate, transitionFx, subsAt, sfxBetween, parseVTT, createClock, crc32, zipStore, parseTime, parseRange, TRANSITIONS, ASPECTS };
  VZ.film = api;
  VZ.parseFilmDSL = parseFilmDSL;

  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    VZ.define('vz-film', class extends HTMLElement {});
    return;
  }

  // ---------- Rendering helpers ----------
  const fmt = s => { const v = Math.max(0, Math.round(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
  const ICON = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>',
    prev: '<path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/>',
    next: '<path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/>',
    cc: '<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 10.5a2 2 0 1 0 0 3M16 10.5a2 2 0 1 0 0 3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    vol: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2"/>',
  };
  const svgIcon = k => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
  const btn = (a, icon, label) => `<button type="button" class="vzfm-btn" data-a="${a}" aria-label="${label}" title="${label}">${svgIcon(icon)}</button>`;

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const sleep = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
  const pickMime = withAudio => {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    const list = withAudio
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return list.find(m => MediaRecorder.isTypeSupported(m)) || '';
  };
  const canRecord = () => typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function' && !!pickMime(false);

  function wrapText(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(next).width > maxW && cur) { lines.push(cur); cur = w; } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  class VzFilm extends HTMLElement {
    static get observedAttributes() { return ['audio', 'audio-offset']; }
    connectedCallback() {
      if (!this._built) { this._built = true; this._build(); }
      else if (this._resume) this._resume();
    }
    disconnectedCallback() { if (this._halt) this._halt(); }
    attributeChangedCallback(name, oldV, newV) { if (this._built && oldV !== newV && this._setAudio) this._setAudio(); }

    play() { this._ctl && this._ctl.play(); }
    pause() { this._ctl && this._ctl.pause(); }
    seek(sec) { this._ctl && this._ctl.seek(sec); }
    next() { this._ctl && this._ctl.step(1); }
    prev() { this._ctl && this._ctl.step(-1); }
    get duration() { return this._ctl ? this._ctl.tl().duration : 0; }
    get currentTime() { return this._ctl ? this._ctl.clock.time : 0; }
    get shotIndex() { return this._ctl ? this._ctl.shotIndex() : 0; }
    get timeline() { return this._ctl ? this._ctl.tl() : null; }
    exportVideo(opts) { return this._ctl ? this._ctl.exportVideo(opts) : Promise.reject(new Error('vz-film not ready')); }
    exportFrames(opts) { return this._ctl ? this._ctl.exportFrames(opts) : Promise.reject(new Error('vz-film not ready')); }

    _build() {
      const host = this;
      const warnings = [];
      let film = { title: this.getAttribute('title') || '', aspect: '16:9', audio: '', audioOffset: 0, transition: 'fade', tdur: DEFAULT_TDUR };
      let items = [];
      const filmTracks = [];

      // 1. Source: DSL script or child elements
      const script = this.querySelector(':scope > script');
      if (script) {
        let text = '';
        try { text = VZ.payload(this).text; } catch (err) { return VZ.fail(this, `vz-film: ${err.message}`); }
        const spec = parseFilmDSL(text);
        warnings.push(...spec.warnings);
        film = Object.assign(film, { title: film.title || spec.title, aspect: spec.aspect, audio: spec.audio, audioOffset: spec.audioOffset, transition: spec.transition, tdur: spec.tdur });
        items = spec.items.map(it => {
          const el = document.createElement('div');
          el.className = 'vzfm-shot';
          if (it.kind === 'shot') {
            if (it.motion) {
              const m = document.createElement('vz-motion');
              m.setAttribute('play', 'none');
              m.setAttribute('no-frame', '');
              const sc = document.createElement('script');
              sc.type = 'text/plain';
              sc.textContent = it.motion;
              m.append(sc);
              el.append(m);
            } else if (it.image) {
              el.append(Object.assign(document.createElement('img'), { src: it.image, alt: it.title || '' }));
            }
          }
          return Object.assign(it, { el });
        });
        script.remove();
      } else {
        const kids = [...this.children];
        for (const k of kids) {
          const tag = k.tagName.toLowerCase();
          if (tag === 'track' && k.getAttribute('src')) { filmTracks.push(k.getAttribute('src')); k.remove(); continue; }
          if (tag !== 'vz-shot' && tag !== 'vz-card') continue;
          const g = n => k.getAttribute(n);
          const it = { kind: tag === 'vz-card' ? 'card' : 'shot', line: 0, subs: [], sfx: [], tracks: [], title: g('title') || '' };
          const label = `<${tag}${it.title ? ` title="${it.title}"` : ''}>`;
          const dur = num(g('dur'));
          if (g('dur') != null && (dur == null || dur <= 0)) warnings.push(warn(0, label, 'dur needs seconds > 0'));
          checkTransition(it, { transition: g('transition'), 'transition-dur': g('transition-dur') }, 0, label, warnings);
          if (it.transition == null) delete it.transition;
          for (const s of k.querySelectorAll(':scope > vz-sub')) {
            const r = parseRange(s.getAttribute('at'));
            if (!r) warnings.push(warn(0, `<vz-sub at="${s.getAttribute('at') || ''}">`, 'at needs start..end'));
            else it.subs.push({ start: r[0], end: r[1], who: s.getAttribute('who') || '', text: s.textContent.trim() });
            s.remove();
          }
          for (const s of k.querySelectorAll(':scope > vz-sfx')) {
            const at = parseTime(s.getAttribute('at'));
            if (at == null || !s.getAttribute('src')) warnings.push(warn(0, '<vz-sfx>', 'needs at="sec" and src'));
            else it.sfx.push({ at, src: s.getAttribute('src'), volume: clamp(num(s.getAttribute('volume'), 1), 0, 1) });
            s.remove();
          }
          for (const s of k.querySelectorAll(':scope > track[src]')) { it.tracks.push(s.getAttribute('src')); s.remove(); }
          if (it.kind === 'card') {
            it.text = k.textContent.trim();
            if (!it.title) { it.title = it.text; it.text = ''; }
            it.dur = dur || 3;
            it.tone = TONES.includes(g('tone')) ? g('tone') : 'ink';
            if (g('tone') && !TONES.includes(g('tone'))) warnings.push(warn(0, label, `unknown tone (use ${TONES.join('|')})`, suggest(g('tone'), TONES)));
            it.el = document.createElement('div');
            k.remove();
          } else {
            const m = k.querySelector('vz-motion');
            if (m && !m._built && !m.hasAttribute('play')) m.setAttribute('play', 'none');
            if (m && !m.hasAttribute('no-frame')) m.setAttribute('no-frame', '');
            it.dur = dur || (m ? motionDurOf(m.textContent) : null);
            it.sky = SKIES.includes(g('sky')) ? g('sky') : 'plain';
            if (g('sky') && !SKIES.includes(g('sky'))) warnings.push(warn(0, label, `unknown sky (use ${SKIES.join('|')})`, suggest(g('sky'), SKIES)));
            it.push = clamp(num(g('push'), 1), 0.8, 1.5);
            it.still = num(g('still'));
            it.el = k;
            k.classList.add('vzfm-shot');
          }
          items.push(it);
        }
        film.aspect = ASPECTS[this.getAttribute('aspect')] ? this.getAttribute('aspect') : '16:9';
        if (this.getAttribute('aspect') && !ASPECTS[this.getAttribute('aspect')]) warnings.push(warn(0, `aspect="${this.getAttribute('aspect')}"`, `unknown aspect (use ${Object.keys(ASPECTS).join('|')})`));
      }
      // Film attributes win over DSL headers
      if (this.hasAttribute('aspect') && ASPECTS[this.getAttribute('aspect')]) film.aspect = this.getAttribute('aspect');
      const ft = (this.getAttribute('transition') || '').toLowerCase();
      if (ft) { if (TRANSITIONS.includes(ft)) film.transition = ft; else warnings.push(warn(0, `transition="${ft}"`, 'unknown transition', suggest(ft, TRANSITIONS))); }
      if (this.hasAttribute('transition-dur')) film.tdur = Math.max(0, num(this.getAttribute('transition-dur'), DEFAULT_TDUR));
      if (!items.length) {
        VZ.fail(this, 'vz-film: add <vz-shot>/<vz-card> children or a film DSL script');
        return;
      }
      items.forEach(it => {
        if (it.kind === 'shot') {
          it.motionEl = it.el.querySelector('vz-motion');
          it.imgEl = it.motionEl ? null : it.el.querySelector('img');
          it.domEl = it.motionEl || it.imgEl ? null : it.el.firstElementChild;
          if (it.domEl && it.domEl.querySelector('canvas')) { it.canvasHost = it.domEl; it.domEl = null; }
        }
      });

      const AR = ASPECTS[film.aspect];
      let tl = buildTimeline(items, film);
      const rebuild = () => {
        const keep = clock ? clock.time : 0;
        tl = buildTimeline(items, film);
        if (clock) { clock.setDuration(tl.duration); clock.seek(keep); }
        renderMarkers();
      };

      // 2. DOM
      const root = document.createElement('div');
      root.className = 'vzfm';
      root.tabIndex = 0;
      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'film');
      root.setAttribute('aria-keyshortcuts', 'Space ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight F C Home End');
      root.style.setProperty('--vzfm-ar', String(AR));
      root.innerHTML = `
        <div class="vzfm-screen">
          <div class="vzfm-frame">
            <div class="vzfm-rack" aria-hidden="true"></div>
            <canvas class="vzfm-canvas" role="img"></canvas>
            <div class="vzfm-dip" aria-hidden="true"></div>
            <div class="vzfm-subs" aria-live="polite"></div>
            <button type="button" class="vzfm-big" data-a="toggle" aria-label="Play film">${svgIcon('play')}</button>
            <div class="vzfm-busy" hidden><span></span><button type="button" class="vzfm-btn txt" data-a="cancel">Cancel</button></div>
          </div>
        </div>
        <div class="vzfm-track">
          <div class="vzfm-chapters"></div>
          <div class="vzfm-rail"><div class="vzfm-fill"></div><div class="vzfm-marks"></div>
            <input type="range" class="vzfm-scrub" min="0" max="1000" step="1" value="0" aria-label="Film position"></div>
        </div>
        <div class="vzfm-bar">
          ${btn('prev', 'prev', 'Previous shot')}${btn('toggle', 'play', 'Play')}${btn('next', 'next', 'Next shot')}
          <span class="vzfm-time" aria-live="off">0:00 / 0:00</span>
          <span class="vzfm-shotname"></span>
          <span class="vzfm-sp"></span>
          <button type="button" class="vzfm-btn" data-a="cc" aria-pressed="true" aria-label="Captions" title="Captions (C)">${svgIcon('cc')}</button>
          <label class="vzfm-vol" hidden>${svgIcon('vol')}<input type="range" min="0" max="1" step="0.05" value="0.8" aria-label="Volume"></label>
          <span class="vzfm-speed" role="group" aria-label="Playback speed">
            <button type="button" class="vzfm-btn txt" data-speed="0.5" aria-pressed="false">0.5x</button><button type="button" class="vzfm-btn txt" data-speed="1" aria-pressed="true">1x</button><button type="button" class="vzfm-btn txt" data-speed="2" aria-pressed="false">2x</button>
          </span>
          ${btn('full', 'full', 'Fullscreen (F)')}
          <details class="vzfm-export"><summary class="vzfm-btn" aria-label="Export" title="Export">${svgIcon('dl')}</summary>
            <div class="vzfm-menu">
              <label><input type="checkbox" class="vzfm-burn" checked> Burn in subtitles</label>
              <button type="button" class="vzfm-btn txt" data-a="webm">Export video (WebM, 30 fps)</button>
              <label>Frames per second <select class="vzfm-fps"><option>6</option><option selected>12</option><option>24</option><option>30</option></select></label>
              <button type="button" class="vzfm-btn txt" data-a="zip">Export frames (PNG zip)</button>
            </div>
          </details>
        </div>`;
      const $ = s => root.querySelector(s);
      const frame = $('.vzfm-frame'), rack = $('.vzfm-rack'), canvas = $('.vzfm-canvas'), dip = $('.vzfm-dip');
      const subsBox = $('.vzfm-subs'), big = $('.vzfm-big'), scrub = $('.vzfm-scrub'), fill = $('.vzfm-fill');
      const marks = $('.vzfm-marks'), chapters = $('.vzfm-chapters'), timeEl = $('.vzfm-time'), shotName = $('.vzfm-shotname');
      const toggleBtn = $('.vzfm-bar [data-a="toggle"]'), ccBtn = $('[data-a="cc"]'), volWrap = $('.vzfm-vol'), vol = $('.vzfm-vol input');
      const busy = $('.vzfm-busy'), exportBox = $('.vzfm-export'), fullBtn = $('[data-a="full"]');
      if (!canRecord()) $('[data-a="webm"]').remove();
      if (typeof TextEncoder === 'undefined' || typeof canvas.toBlob !== 'function') { $('[data-a="zip"]').remove(); $('.vzfm-fps').parentElement.remove(); }
      if (!document.fullscreenEnabled) fullBtn.remove();
      items.forEach(it => { it.el.classList.add('vzfm-shot'); rack.append(it.el); });
      const warnBox = document.createElement('details');
      warnBox.className = 'vz-dsl-warn';
      const renderWarnings = extra => {
        const all = warnings.concat(extra || []);
        warnBox.hidden = !all.length;
        warnBox.replaceChildren();
        if (!all.length) return;
        all.forEach(w => console.warn('[vz-film]', w.message));
        warnBox.append(Object.assign(document.createElement('summary'), { textContent: `${all.length} film warning${all.length > 1 ? 's' : ''}` }));
        const ul = document.createElement('ul');
        all.forEach(w => ul.append(Object.assign(document.createElement('li'), { textContent: w.message })));
        warnBox.append(ul);
      };
      this.replaceChildren(root, warnBox);
      renderWarnings();

      const ctx = canvas.getContext('2d');
      const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      let reduced = !!(mq && mq.matches);
      let played = false, captions = true, volume = 0.8, lastShot = -1, raf = 0, exporting = null, idleTimer = 0;
      let audio = null, clock = null;
      const sfxCache = new Map();

      // 3. Theme tokens
      let tok = {};
      const readTokens = () => {
        const cs = getComputedStyle(this);
        const v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
        tok = {
          bg: v('--vz-bg', '#fff'), surface: v('--vz-surface', '#f8f8f7'), ink: v('--vz-ink', '#111'), muted: v('--vz-muted', '#666'),
          accent: v('--vz-accent', '#1d4ed8'), onAccent: v('--vz-on-accent', '#fff'), line: v('--vz-line', '#e5e5e5'),
          ok: v('--vz-ok', '#15803d'), okBg: v('--vz-ok-bg', '#f2fbf5'), warn: v('--vz-warn', '#b45309'), warnBg: v('--vz-warn-bg', '#fefaf0'),
          bad: v('--vz-bad', '#b91c1c'), badBg: v('--vz-bad-bg', '#fef4f4'), infoBg: v('--vz-info-bg', '#f3f7ff'),
          sans: v('--vz-sans', 'system-ui, sans-serif'), serif: v('--vz-serif', 'Georgia, serif'),
        };
      };
      readTokens();
      const toneColors = tone => ({
        ink: [tok.ink, tok.bg, tok.line], paper: [tok.surface, tok.ink, tok.muted], accent: [tok.accent, tok.onAccent, tok.onAccent],
        ok: [tok.okBg, tok.ok, tok.muted], warn: [tok.warnBg, tok.warn, tok.muted], bad: [tok.badBg, tok.bad, tok.muted], info: [tok.infoBg, tok.accent, tok.muted],
      }[tone] || [tok.ink, tok.bg, tok.line]);

      // 4. Drawing
      const prepare = (it, local) => {
        const m = it.motionEl;
        if (m && typeof m.seek === 'function' && m._api) {
          if (!it.dur && m.duration) { it.dur = m.duration; rebuild(); }
          m.seek(local);
        }
      };
      const rasterCache = new Map();
      const rasterOf = it => {
        if (rasterCache.has(it)) return rasterCache.get(it);
        rasterCache.set(it, null);
        const svg = it.domEl && (it.domEl.tagName.toLowerCase() === 'svg' ? it.domEl : it.domEl.querySelector('svg'));
        if (!svg || typeof VZ.serializeSVG !== 'function') return null;
        try {
          const img = new Image();
          img.onload = () => rasterCache.set(it, img);
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VZ.serializeSVG(svg))}`;
        } catch { /* placeholder below */ }
        return null;
      };
      const drawSky = (c, it, W, H) => {
        if (it.sky === 'day' || it.sky === 'dusk') {
          const g = c.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, it.sky === 'day' ? tok.infoBg : tok.warnBg);
          g.addColorStop(0.75, tok.bg);
          c.fillStyle = g;
        } else c.fillStyle = tok.bg;
        c.fillRect(0, 0, W, H);
      };
      const drawCard = (c, it, local, W, H) => {
        const [bg, fg, sub] = toneColors(it.tone);
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.hypot(W, H) * 0.6);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.22)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        const k1 = reducedNow() ? 1 : sm(local / 0.8), k2 = reducedNow() ? 1 : sm((local - 0.35) / 0.8);
        const tail = reducedNow() ? 1 : sm((it.dur - local) / 0.5);
        const base = Math.min(W, H * 1.6);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const size = Math.round(base * 0.072);
        c.font = `600 ${size}px ${tok.serif}`;
        const lines = wrapText(c, it.title, W * 0.8);
        const total = lines.length * size * 1.15 + (it.text ? size * 0.9 : 0);
        let y = H / 2 - total / 2 + size * 0.55 + (1 - k1) * size * 0.4;
        c.globalAlpha *= 1;
        const a0 = c.globalAlpha;
        c.globalAlpha = a0 * k1 * tail;
        c.fillStyle = fg;
        lines.forEach(l => { c.fillText(l, W / 2, y); y += size * 1.15; });
        // Accent rule grows under the title
        c.globalAlpha = a0 * k2 * tail;
        c.fillStyle = fg;
        const rw = base * 0.12 * k2;
        c.fillRect(W / 2 - rw / 2, y - size * 0.12, rw, Math.max(1, size * 0.045));
        if (it.text) {
          c.font = `400 ${Math.round(size * 0.42)}px ${tok.sans}`;
          c.fillStyle = sub;
          c.globalAlpha = a0 * k2 * tail * (sub === tok.muted ? 1 : 0.85);
          c.fillText(it.text, W / 2, y + size * 0.55 + (1 - k2) * size * 0.2);
        }
        c.globalAlpha = a0;
      };
      const drawLowerThird = (c, it, local, W, H) => {
        if (!it.title || it.kind === 'card' || reducedNow()) return;
        const a = sm((local - 0.25) / 0.45) * sm((3.2 - local) / 0.5);
        if (a <= 0) return;
        const size = Math.round(Math.min(W, H * 1.6) * 0.028);
        c.save();
        c.globalAlpha *= a;
        c.font = `600 ${size}px ${tok.sans}`;
        const tw = c.measureText(it.title).width;
        const x = W * 0.04 + (1 - a) * -size, y = H * 0.07;
        c.fillStyle = 'rgba(0,0,0,0.55)';
        roundRect(c, x, y, tw + size * 1.6, size * 1.9, size * 0.4);
        c.fill();
        c.fillStyle = tok.accent;
        c.fillRect(x + size * 0.45, y + size * 0.45, size * 0.2, size);
        c.fillStyle = '#fff';
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillText(it.title, x + size * 1.0, y + size * 0.97);
        c.restore();
      };
      const drawItem = (c, it, local, fx, W, H, { live }) => {
        if (fx.alpha <= 0.001) return;
        c.save();
        c.globalAlpha = fx.alpha;
        if (fx.clip && fx.clip.kind === 'rect') { c.beginPath(); c.rect(fx.clip.x0 * W, 0, (fx.clip.x1 - fx.clip.x0) * W, H); c.clip(); }
        if (fx.clip && fx.clip.kind === 'circle') { c.beginPath(); c.arc(W / 2, H / 2, Math.max(0.5, fx.clip.r * Math.hypot(W, H) / 2), 0, Math.PI * 2); c.clip(); }
        c.translate(fx.dx * W, 0);
        const push = it.push && it.push !== 1 && !reducedNow() ? 1 + (it.push - 1) * sm(local / Math.max(0.1, it.dur)) : 1;
        const s = fx.scale * push;
        if (s !== 1) { const ax = W / 2, ay = H * (fx.scale !== 1 ? 0.5 : 0.7); c.translate(ax, ay); c.scale(s, s); c.translate(-ax, -ay); }
        if (it.kind === 'card') drawCard(c, it, local, W, H);
        else {
          drawSky(c, it, W, H);
          const src = it.motionEl ? it.motionEl.querySelector('canvas') : it.canvasHost ? it.canvasHost.querySelector('canvas') : it.imgEl && it.imgEl.complete && it.imgEl.naturalWidth ? it.imgEl : null;
          if (src && src.width) {
            if (src.tagName === 'IMG') {
              const k = Math.min(W / src.naturalWidth, H / src.naturalHeight);
              c.drawImage(src, (W - src.naturalWidth * k) / 2, (H - src.naturalHeight * k) / 2, src.naturalWidth * k, src.naturalHeight * k);
            } else c.drawImage(src, 0, 0, W, H);
          } else if (it.domEl && !live) {
            const img = rasterOf(it);
            if (img) { const k = Math.min(W / img.width, H / img.height); c.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); }
          }
        }
        drawLowerThird(c, it, local, W, H);
        c.restore();
      };
      const drawSubs = (c, t, W, H) => {
        const cues = subsAt(tl, t);
        if (!cues.length) return;
        const size = Math.round(Math.min(W, H * 1.6) * 0.027);
        c.save();
        c.font = `500 ${size}px ${tok.sans}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        let y = H * 0.925;
        cues.slice().reverse().forEach(q => {
          const a = Math.min(1, (t - q.start) / 0.15, (q.end - t) / 0.15);
          const text = q.who ? `${q.who}: ${q.text}` : q.text;
          const lines = wrapText(c, text, W * 0.8);
          lines.slice().reverse().forEach(l => {
            const w = c.measureText(l).width;
            c.globalAlpha = a;
            c.fillStyle = 'rgba(0,0,0,0.68)';
            roundRect(c, W / 2 - w / 2 - size * 0.45, y - size * 0.72, w + size * 0.9, size * 1.44, size * 0.25);
            c.fill();
            c.fillStyle = '#fff';
            c.fillText(l, W / 2, y);
            y -= size * 1.5;
          });
        });
        c.restore();
      };
      const reducedNow = () => reduced && !exporting;
      // Draw one composite film frame at film time t onto c (W x H in drawing units).
      const composite = (c, t, W, H, { live = false, burnSubs = false } = {}) => {
        const loc = locate(tl, t);
        c.save();
        c.globalAlpha = 1;
        c.fillStyle = '#000';
        c.fillRect(0, 0, W, H);
        let overlay = null;
        const layers = [];
        if (loc.out && !reducedNow()) {
          const fx = transitionFx(loc.type, loc.p);
          layers.push([tl.items[loc.out.index], loc.out.local, fx.out], [tl.items[loc.inIndex], loc.local, fx.in]);
          overlay = fx.overlay;
        } else if (loc.p < 1 && !reducedNow()) {
          // First shot: fade (or dip) in from black
          const fx = transitionFx(loc.type === 'cut' ? 'cut' : 'fade', loc.p);
          layers.push([tl.items[loc.inIndex], loc.local, fx.in]);
        } else {
          layers.push([tl.items[loc.inIndex], loc.local, FX()]);
        }
        for (const [it, local] of layers) prepare(it, local);
        for (const [it, local, fx] of layers) drawItem(c, it, local, fx, W, H, { live });
        if (live) {
          // Non-canvas shots are DOM layers styled with the same transition values
          items.forEach(it => { if (it.domEl) it.el.classList.remove('is-on'); });
          layers.forEach(([it, , fx], k) => {
            if (!it.domEl) return;
            it.el.classList.add('is-on');
            const st = it.el.style;
            st.opacity = String(fx.alpha);
            st.zIndex = k === 0 && layers.length > 1 ? '0' : '2';
            st.transform = `translateX(${fx.dx * 100}%) scale(${fx.scale})`;
            st.clipPath = fx.clip ? (fx.clip.kind === 'rect' ? `inset(0 ${(1 - fx.clip.x1) * 100}% 0 ${fx.clip.x0 * 100}%)` : `circle(${fx.clip.r * 71}% at 50% 50%)`) : 'none';
          });
          dip.style.background = overlay ? overlay.color : 'transparent';
          dip.style.opacity = overlay ? String(overlay.alpha) : '0';
        } else if (overlay) {
          c.globalAlpha = overlay.alpha;
          c.fillStyle = overlay.color === 'white' ? '#fff' : '#000';
          c.fillRect(0, 0, W, H);
          c.globalAlpha = 1;
        }
        if (burnSubs) drawSubs(c, t, W, H);
        c.restore();
        return loc;
      };

      // 5. Live view
      let cw = 0, ch = 0;
      const resize = () => {
        const r = frame.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cw = Math.max(1, Math.round(r.width)); ch = Math.max(1, Math.round(r.height));
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
        }
        subsBox.style.fontSize = `${Math.max(11, Math.min(cw, ch * 1.6) * 0.025)}px`;
      };
      const renderSubs = t => {
        const cues = captions ? subsAt(tl, t) : [];
        const key = cues.map(q => q.start).join('|');
        if (subsBox.dataset.key === key) return;
        subsBox.dataset.key = key;
        subsBox.replaceChildren(...cues.map(q => {
          const d = document.createElement('div');
          d.className = 'vzfm-sub';
          if (q.who) d.append(Object.assign(document.createElement('b'), { textContent: `${q.who}: ` }));
          d.append(document.createTextNode(q.text));
          return d;
        }));
      };
      const shotIndex = () => locate(tl, clock.time).index;
      const syncUI = () => {
        const t = clock.time, D = tl.duration || 1;
        const playing = clock.playing;
        toggleBtn.innerHTML = svgIcon(playing ? 'pause' : 'play');
        toggleBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        toggleBtn.title = playing ? 'Pause (Space)' : 'Play (Space)';
        big.hidden = playing || !!exporting || played || t > 0.05;
        scrub.value = String(Math.round((t / D) * 1000));
        fill.style.width = `${(t / D) * 100}%`;
        const idx = shotIndex(), it = tl.items[idx];
        const name = it.title || (it.kind === 'card' ? 'Card' : `Shot ${idx + 1}`);
        scrub.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(D)}, ${name}`);
        timeEl.textContent = `${fmt(t)} / ${fmt(D)}`;
        shotName.textContent = `${idx + 1}/${tl.items.length} · ${name}`;
        if (idx !== lastShot) {
          lastShot = idx;
          canvas.setAttribute('aria-label', `${film.title || 'Film'}, shot ${idx + 1} of ${tl.items.length}: ${name}`);
          chapters.querySelectorAll('button').forEach(b => b.classList.toggle('is-on', Number(b.dataset.i) === idx));
          host.dispatchEvent(new CustomEvent('vz-film:shot', { detail: { index: idx, title: it.title || '' } }));
        }
      };
      const draw = () => {
        if (exporting) return;
        if (!cw) resize();
        const dpr = canvas.width / cw;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        composite(ctx, clock.time, cw, ch, { live: true });
        renderSubs(clock.time);
        syncUI();
      };
      // While paused, redraw a few times so motion assets that finish loading show up.
      const settle = () => {
        clearTimeout(idleTimer);
        let n = 0;
        const step = () => { if (clock.playing || exporting) return; draw(); if (++n < 8) idleTimer = setTimeout(step, 400); };
        idleTimer = setTimeout(step, 120);
      };
      const loop = () => {
        raf = 0;
        const before = clock.time;
        const r = clock.tick();
        if (clock.rate > 0) sfxBetween(tl, before, r.t).forEach(playSfx);
        draw();
        if (r.ended) {
          if (host.hasAttribute('loop')) { clock.seek(0); clock.play(); raf = requestAnimationFrame(loop); return; }
          host.dispatchEvent(new CustomEvent('vz-film:end'));
          syncUI();
          return;
        }
        if (clock.playing) raf = requestAnimationFrame(loop);
      };
      const startLoop = () => { if (!raf) raf = requestAnimationFrame(loop); };
      const stillTime = i => {
        const it = tl.items[i];
        return it.start + (it.still != null ? clamp(it.still, 0, it.dur) : Math.min(it.tIn + 0.05, it.dur * 0.5));
      };

      // 6. Sound
      const playSfx = s => {
        if (exporting) return;
        let a = sfxCache.get(`${s.src}@${s.at}`);
        if (!a) { a = new Audio(s.src); sfxCache.set(`${s.src}@${s.at}`, a); }
        try { a.currentTime = 0; } catch { /* not loaded yet */ }
        a.volume = clamp(s.volume * volume, 0, 1);
        a.playbackRate = clock.rate;
        const r = a.play();
        if (r && r.catch) r.catch(() => {});
      };
      const setAudio = () => {
        const src = this.getAttribute('audio') || film.audio;
        const off = num(this.getAttribute('audio-offset'), film.audioOffset || 0);
        if (audio) { audio.pause(); audio.removeAttribute('src'); }
        audio = null;
        if (src) {
          audio = new Audio();
          audio.preload = 'auto';
          audio.crossOrigin = 'anonymous';
          audio.src = src;
          audio.volume = volume;
          audio.addEventListener('error', () => { renderWarnings([warn(0, `audio="${src}"`, 'audio track failed to load; the film plays silently')]); });
        }
        film.audioSrc = src; film.audioOff = off;
        const keep = clock ? clock.time : 0, was = clock && clock.playing;
        if (clock) clock.pause();
        clock = createClock({ duration: tl.duration, audio, offset: off });
        clock.seek(keep);
        if (was) { clock.play(); startLoop(); }
        volWrap.hidden = !(audio || tl.sounds.length);
      };
      this._setAudio = setAudio;
      setAudio();
      tl.sounds.forEach(s => sfxCache.set(`${s.src}@${s.at}`, Object.assign(new Audio(), { preload: 'auto', src: s.src })));

      // 7. WebVTT tracks
      // Film-level cues are in film time; the first item starts at 0, so they attach to it unchanged.
      const loadTrack = (src, it) => fetch(src).then(r => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)))).then(txt => {
        (it || items[0]).subs.push(...parseVTT(txt));
        rebuild();
        draw();
      }).catch(err => renderWarnings([warn(0, `<track src="${src}">`, `could not load WebVTT (${err.message})`)]));
      filmTracks.forEach(src => loadTrack(src, null));
      items.forEach(it => (it.tracks || []).forEach(src => loadTrack(src, it)));

      // 8. Scrubber markers and chapters
      function renderMarkers() {
        const D = tl.duration || 1;
        marks.replaceChildren();
        chapters.replaceChildren();
        tl.items.forEach((it, i) => {
          const at = i === 0 ? 0 : it.start + it.tIn / 2;
          if (i > 0) {
            const m = document.createElement('span');
            m.className = 'vzfm-mark';
            m.style.left = `${(at / D) * 100}%`;
            marks.append(m);
          }
          const next = i + 1 < tl.items.length ? tl.items[i + 1].start + tl.items[i + 1].tIn / 2 : D;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'vzfm-chap';
          b.dataset.i = String(i);
          b.style.left = `${(at / D) * 100}%`;
          b.style.width = `${((next - at) / D) * 100}%`;
          b.textContent = it.title || (it.kind === 'card' ? 'Card' : `Shot ${i + 1}`);
          b.setAttribute('aria-label', `Go to shot ${i + 1}: ${b.textContent}`);
          chapters.append(b);
        });
        lastShot = -1;
      }
      renderMarkers();

      // 9. Control actions
      const ctl = {
        clock: null,
        tl: () => tl,
        shotIndex: () => shotIndex(),
        play: () => {
          if (exporting) return;
          if (clock.time >= tl.duration - 0.01) clock.seek(0);
          played = true;
          clock.play(); syncUI(); startLoop();
        },
        pause: () => { clock.pause(); if (raf) cancelAnimationFrame(raf); raf = 0; draw(); settle(); },
        seek: sec => { clock.seek(sec); draw(); settle(); },
        step: d => {
          const i = clamp(shotIndex() + d, 0, tl.items.length - 1);
          clock.seek(reducedNow() ? stillTime(i) : tl.items[i].start + tl.items[i].tIn);
          draw(); settle();
        },
      };
      Object.defineProperty(ctl, 'clock', { get: () => clock });
      this._ctl = ctl;
      const toggle = () => (clock.playing ? ctl.pause() : ctl.play());
      const setCaptions = on => { captions = on; ccBtn.setAttribute('aria-pressed', String(on)); subsBox.dataset.key = '-'; renderSubs(clock.time); };
      const fullscreen = () => {
        if (document.fullscreenElement === root) document.exitFullscreen();
        else if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
      };

      root.addEventListener('click', e => {
        const b = e.target.closest('[data-a], [data-speed], .vzfm-chap');
        if (!b) {
          if (e.target.closest('.vzfm-frame') && !exporting) toggle();
          return;
        }
        if (b.classList.contains('vzfm-chap')) { const i = Number(b.dataset.i); clock.seek(reducedNow() ? stillTime(i) : tl.items[i].start + tl.items[i].tIn); draw(); settle(); return; }
        if (b.dataset.speed) {
          clock.setRate(Number(b.dataset.speed));
          root.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          return;
        }
        const a = b.dataset.a;
        if (a === 'toggle') toggle();
        else if (a === 'prev') ctl.step(-1);
        else if (a === 'next') ctl.step(1);
        else if (a === 'cc') setCaptions(!captions);
        else if (a === 'full') fullscreen();
        else if (a === 'cancel') { if (exporting) exporting.cancel = true; }
        else if (a === 'webm' || a === 'zip') {
          exportBox.open = false;
          const burnSubs = $('.vzfm-burn').checked;
          const job = a === 'webm' ? ctl.exportVideo({ burnSubs }) : ctl.exportFrames({ burnSubs, fps: Number($('.vzfm-fps').value) || 12 });
          job.then(blob => {
            if (!blob) return;
            const base = VZ.slug ? VZ.slug(film.title || 'film') : 'film';
            download(blob, `${base}.${a === 'webm' ? 'webm' : 'frames.zip'}`);
            VZ.toast && VZ.toast(a === 'webm' ? 'Film video downloaded' : 'Film frames downloaded');
          }, err => { console.error('[vz-film] export failed', err); VZ.toast && VZ.toast(`Export failed: ${err.message}`); });
        }
      });
      scrub.addEventListener('input', () => { clock.seek((Number(scrub.value) / 1000) * tl.duration); draw(); settle(); });
      vol.addEventListener('input', () => { volume = Number(vol.value); if (audio) audio.volume = volume; });
      root.addEventListener('keydown', e => {
        if (exporting) return;
        const tag = e.target.tagName;
        const onControl = tag === 'BUTTON' || tag === 'SELECT' || tag === 'SUMMARY' || (tag === 'INPUT' && e.target !== scrub);
        if ((e.key === ' ' || e.key === 'Spacebar') && !onControl) { e.preventDefault(); toggle(); }
        else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(tag === 'INPUT' && e.target !== scrub)) {
          e.preventDefault();
          const d = e.key === 'ArrowRight' ? 1 : -1;
          if (e.shiftKey) ctl.step(d); else ctl.seek(clock.time + d);
        } else if (e.key === 'Home' || e.key === 'End') { if (tag !== 'INPUT' || e.target === scrub) { e.preventDefault(); ctl.seek(e.key === 'Home' ? 0 : tl.duration); } }
        else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !onControl) { e.preventDefault(); fullscreen(); }
        else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !onControl) { e.preventDefault(); setCaptions(!captions); }
      });

      // 10. Export
      const exportSize = () => (AR >= 1 ? [1280, Math.round(1280 / AR / 2) * 2] : [Math.round(1280 * AR / 2) * 2, 1280]);
      const beginExport = (label) => {
        const was = clock.playing;
        clock.pause();
        if (raf) cancelAnimationFrame(raf); raf = 0;
        const [W, H] = exportSize();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        // Render each motion at the export resolution: size the hidden rack to W x H device pixels
        rack.style.width = `${W / dpr}px`;
        rack.style.height = `${H / dpr}px`;
        const job = { cancel: false, was, keep: clock.time, W, H };
        exporting = job;
        busy.hidden = false;
        busy.querySelector('span').textContent = label;
        big.hidden = true;
        return job;
      };
      const endExport = job => {
        exporting = null;
        rack.style.width = ''; rack.style.height = '';
        busy.hidden = true;
        clock.seek(job.keep);
        draw();
        settle();
      };
      const preview = (src, label) => {
        if (!cw) resize();
        const dpr = canvas.width / cw;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.drawImage(src, 0, 0, cw, ch);
        busy.querySelector('span').textContent = label;
      };
      const waitMotions = async () => {
        const ms = items.filter(it => it.motionEl).map(it => it.motionEl);
        if (ms.length && window.customElements) await Promise.race([customElements.whenDefined('vz-motion'), sleep(4000)]);
        await sleep(60);
        // Touch every shot once so assets start loading, then give them a moment
        tl.items.forEach(it => prepare(it, Math.min(it.dur, 0.5)));
        await sleep(400);
      };
      const decode = async (ac, src) => {
        const r = await fetch(src);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return ac.decodeAudioData(await r.arrayBuffer());
      };
      ctl.exportVideo = async ({ burnSubs = true, fps = 30, onProgress } = {}) => {
        if (!canRecord()) throw new Error('video export needs canvas.captureStream and MediaRecorder');
        if (exporting) throw new Error('an export is already running');
        const job = beginExport('Preparing export…');
        try {
          await waitMotions();
          const { W, H } = job;
          const out = document.createElement('canvas');
          out.width = W; out.height = H;
          const c = out.getContext('2d');
          composite(c, 0, W, H, { burnSubs });
          let stream = out.captureStream(0);
          let track = stream.getVideoTracks()[0];
          const manual = track && typeof track.requestFrame === 'function';
          if (!manual) { stream.getTracks().forEach(x => x.stop()); stream = out.captureStream(fps); track = stream.getVideoTracks()[0]; }
          // Sound: decode the track and every sfx, schedule them on one AudioContext clock
          let ac = null, dest = null;
          const srcs = [];
          const AC = window.AudioContext || window.webkitAudioContext;
          const soundList = [];
          if (film.audioSrc) soundList.push({ at: film.audioOff || 0, src: film.audioSrc, volume: 1 });
          soundList.push(...tl.sounds);
          if (AC && soundList.length) {
            try {
              ac = new AC();
              if (ac.state === 'suspended') await ac.resume().catch(() => {});
              dest = ac.createMediaStreamDestination();
              const buffers = new Map();
              for (const s of soundList) {
                if (!buffers.has(s.src)) buffers.set(s.src, await decode(ac, s.src).catch(() => null));
                const buf = buffers.get(s.src);
                if (!buf) continue;
                const node = ac.createBufferSource();
                node.buffer = buf;
                const g = ac.createGain();
                g.gain.value = s.volume;
                node.connect(g).connect(dest);
                srcs.push({ node, at: s.at });
              }
              if (!srcs.length) { ac.close(); ac = null; dest = null; }
            } catch (err) { console.warn('[vz-film] audio mix skipped', err); ac = null; dest = null; }
          }
          const tracks = [...stream.getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])];
          const mixed = new MediaStream(tracks);
          const mime = pickMime(!!dest);
          const rec = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
          const chunks = [];
          rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
          const stopped = new Promise(r => { rec.onstop = r; });
          const N = Math.ceil(tl.duration * fps);
          rec.start(500);
          const lead = 0.15;
          const wall0 = performance.now() + lead * 1000;
          if (ac) { const a0 = ac.currentTime + lead; srcs.forEach(s => s.node.start(a0 + Math.max(0, s.at), Math.max(0, -s.at))); }
          for (let i = 0; i <= N; i++) {
            if (job.cancel) break;
            await sleep(wall0 + (i * 1000) / fps - performance.now());
            const t = Math.min(tl.duration, i / fps);
            composite(c, t, W, H, { burnSubs });
            if (manual) track.requestFrame();
            if (i % 3 === 0) {
              const pct = Math.round((i / N) * 100);
              preview(out, `Exporting video ${pct}%`);
              if (onProgress) onProgress(i / N);
            }
          }
          await sleep(1000 / fps + 150);
          rec.stop();
          await stopped;
          tracks.forEach(x => x.stop());
          if (ac) ac.close();
          if (job.cancel) return null;
          if (!chunks.length) throw new Error('the recorder produced no data');
          return new Blob(chunks, { type: 'video/webm' });
        } finally { endExport(job); }
      };
      ctl.exportFrames = async ({ fps = 12, burnSubs = true, onProgress } = {}) => {
        if (exporting) throw new Error('an export is already running');
        const job = beginExport('Preparing frames…');
        try {
          await waitMotions();
          const { W, H } = job;
          const out = document.createElement('canvas');
          out.width = W; out.height = H;
          const c = out.getContext('2d');
          const files = [];
          const N = Math.ceil(tl.duration * fps);
          for (let i = 0; i <= N; i++) {
            if (job.cancel) return null;
            composite(c, Math.min(tl.duration, i / fps), W, H, { burnSubs });
            const blob = await new Promise(r => out.toBlob(r, 'image/png'));
            files.push({ name: `frame-${String(i).padStart(5, '0')}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
            if (i % 4 === 0) { preview(out, `Exporting frames ${Math.round((i / N) * 100)}%`); if (onProgress) onProgress(i / N); await sleep(0); }
          }
          return new Blob(zipStore(files), { type: 'application/zip' });
        } finally { endExport(job); }
      };

      // 11. Lifecycle
      let io = null, ro = null, seen = false;
      const onTheme = () => { readTokens(); requestAnimationFrame(() => { draw(); settle(); }); };
      const onMq = e => { reduced = !!e.matches; if (reduced && clock.playing) ctl.pause(); if (reduced) { clock.seek(stillTime(shotIndex())); draw(); } };
      const onFs = () => requestAnimationFrame(() => { resize(); draw(); });
      this._resume = () => {
        ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { resize(); if (!clock.playing) draw(); }) : null;
        if (ro) ro.observe(frame);
        if (typeof IntersectionObserver === 'function') {
          io = new IntersectionObserver(es => {
            const vis = es[es.length - 1].isIntersecting;
            if (vis && !seen) {
              seen = true;
              if (host.hasAttribute('autoplay') && !reduced) ctl.play();
            }
          }, { threshold: 0.4 });
          io.observe(root);
        }
        document.addEventListener('vz:theme', onTheme);
        document.addEventListener('fullscreenchange', onFs);
        if (mq && mq.addEventListener) mq.addEventListener('change', onMq);
      };
      this._halt = () => {
        if (clock) clock.pause();
        if (raf) cancelAnimationFrame(raf); raf = 0;
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        io = ro = null;
        document.removeEventListener('vz:theme', onTheme);
        document.removeEventListener('fullscreenchange', onFs);
        if (mq && mq.removeEventListener) mq.removeEventListener('change', onMq);
      };
      this._resume();
      root.setAttribute('aria-label', `${film.title || 'Film'} (${fmt(tl.duration)}). Space: play or pause, arrows: seek, Shift+arrows: shots, C: captions, F: fullscreen`);

      // Motion children: make sure the engine loads even when they were created from the DSL
      if (items.some(it => it.motionEl) && typeof VZ.use === 'function' && !(window.customElements && customElements.get('vz-motion'))) VZ.use('vz-motion').catch(() => {});
      const ready = () => {
        if (reduced) clock.seek(stillTime(0));
        resize();
        draw();
        settle();
        // Surface motion DSL warnings in the film's panel
        setTimeout(() => {
          const extra = [];
          items.forEach((it, i) => it.el.querySelectorAll('.vz-dsl-warn li').forEach(li => extra.push({ line: 0, message: `shot ${i + 1}: ${li.textContent}` })));
          if (extra.length) renderWarnings(extra);
        }, 2500);
      };
      if (window.customElements && items.some(it => it.motionEl)) customElements.whenDefined('vz-motion').then(() => requestAnimationFrame(ready));
      else requestAnimationFrame(ready);
    }
  }

  VZ.define('vz-film', VzFilm);
})();
