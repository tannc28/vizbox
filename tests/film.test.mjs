// Unit tests for <vz-film>: film DSL, the film clock (film time -> shot + local time, transitions),
// subtitle selection, sfx triggering, WebVTT, audio-follow mode and the store-only ZIP writer
// (run with: node --test tests/film.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const KIT = path.resolve(import.meta.dirname, '..');

function loadFilm() {
  const code = fs.readFileSync(path.join(KIT, 'tools/illustrate/film.js'), 'utf8');
  const VZ = { define: () => {}, toast: () => {}, config: {} };
  const ctx = { window: { VZ }, VZ, HTMLElement: class {}, TextEncoder, console };
  vm.runInNewContext(code, ctx);
  return VZ.film;
}
const F = loadFilm();
const plain = v => JSON.parse(JSON.stringify(v)); // values from the vm realm
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

const DSL = `
title: A day in Hanoi
aspect: 4:3
audio: music.mp3
audio-offset: 0.5
card "A day in Hanoi" "Morning to night" dur=3 tone=ink
shot dur=6 transition=wipe-left title="Ride" sky=day push=1.05
  dur: 6
  width: 560
  actor minh at -220 label="Minh"
  prop bike kind=everyday:motorbike at -160
  0.3..1.6 : minh mount bike

  1.8..5.0 : drive bike -> 180 ease=io
sub 1.2..3.4 Minh: "Traffic is light today."
sub 3.5..5 "Almost there."
sfx 2.1 src="horn.mp3" volume=0.6
shot transition=cut title="Lunch"
  dur: 4.5
  actor lan at 0
  0..1 : lan wave
card "The end" dur=2 transition=dip-black
`;

test('film DSL: headers, cards, shots with indented motion blocks, subs and sfx', () => {
  const f = F.parseFilmDSL(DSL);
  assert.deepEqual(plain(f.warnings), []);
  assert.equal(f.title, 'A day in Hanoi');
  assert.equal(f.aspect, '4:3');
  assert.equal(f.audio, 'music.mp3');
  assert.equal(f.audioOffset, 0.5);
  assert.equal(f.items.length, 4);
  const [card, ride, lunch, end] = f.items;
  assert.equal(card.kind, 'card');
  assert.equal(card.title, 'A day in Hanoi');
  assert.equal(card.text, 'Morning to night');
  assert.equal(card.dur, 3);
  assert.equal(ride.kind, 'shot');
  assert.equal(ride.transition, 'wipe-left');
  assert.equal(ride.sky, 'day');
  assert.equal(ride.push, 1.05);
  assert.match(ride.motion, /^dur: 6\nwidth: 560\nactor minh/);
  assert.match(ride.motion, /drive bike -> 180 ease=io$/);
  assert.deepEqual(plain(ride.subs), [
    { start: 1.2, end: 3.4, who: 'Minh', text: 'Traffic is light today.' },
    { start: 3.5, end: 5, who: '', text: 'Almost there.' },
  ]);
  assert.deepEqual(plain(ride.sfx), [{ at: 2.1, src: 'horn.mp3', volume: 0.6 }]);
  assert.equal(lunch.dur, 4.5, 'shot dur falls back to the motion "dur:" header');
  assert.equal(lunch.transition, 'cut');
  assert.equal(end.transition, 'dip-black');
});

test('film DSL: mistakes are reported with line numbers and suggestions', () => {
  const f = F.parseFilmDSL(`
shot dur=3 transition=fdae
  actor a at 0
sub 1..0.5 "backwards"
sfx src="x.mp3"
card dur=2 tone=blu
shto dur=2
`);
  const msgs = f.warnings.map(w => w.message);
  assert.ok(msgs.some(m => /line 2: .*unknown transition "fdae".*did you mean "fade"/.test(m)), msgs.join('\n'));
  assert.ok(msgs.some(m => /line 4: .*bad time range/.test(m)));
  assert.ok(msgs.some(m => /line 5: .*expected: sfx/.test(m)));
  assert.ok(msgs.some(m => /line 6: .*unknown tone.*did you mean "blue"|line 6: .*unknown tone/.test(m)));
  assert.ok(msgs.some(m => /line 6: .*card needs a "title"/.test(m)));
  assert.ok(msgs.some(m => /line 7: .*unknown line.*did you mean "shot"/.test(m)));
  assert.equal(f.items.length, 2, 'what parsed still renders');
});

test('timeline: transitions overlap the previous shot, cuts do not', () => {
  const f = F.parseFilmDSL(DSL);
  const tl = F.buildTimeline(f.items, { transition: 'fade', tdur: 0.6 });
  const [c, r, l, e] = tl.items;
  near(c.start, 0); near(c.end, 3);
  near(c.tIn, 0.6, 1e-9); // first item fades in from black
  near(r.start, 2.4); near(r.end, 8.4); near(r.tIn, 0.6);
  near(l.start, 8.4); near(l.tIn, 0); // cut
  near(e.start, 12.9 - 0.6); near(e.end, 14.3);
  near(tl.duration, 14.3);
  // subtitles and sounds move to film time
  near(tl.cues[0].start, 2.4 + 1.2);
  near(tl.sounds[0].at, 2.4 + 2.1);
});

test('locate: film time maps to the right shot, local time and transition progress', () => {
  const tl = F.buildTimeline(F.parseFilmDSL(DSL).items, { tdur: 0.6 });
  let L = F.locate(tl, 1.0);
  assert.equal(L.index, 0); near(L.local, 1.0); assert.equal(L.out, null); assert.equal(L.p, 1);
  L = F.locate(tl, 0.3); // first-shot fade-in from black
  assert.equal(L.inIndex, 0); near(L.p, 0.5); assert.equal(L.out, null); assert.equal(L.type, 'fade');
  L = F.locate(tl, 2.55); // wipe into the ride: 25% through
  assert.equal(L.type, 'wipe-left'); assert.equal(L.inIndex, 1); near(L.p, 0.25, 1e-9);
  assert.equal(L.index, 0, 'before the midpoint the outgoing shot is current');
  assert.equal(L.out.index, 0); near(L.out.local, 2.55); near(L.local, 0.15, 1e-9);
  L = F.locate(tl, 2.85);
  assert.equal(L.index, 1, 'after the midpoint the incoming shot is current');
  L = F.locate(tl, 8.4); // hard cut
  assert.equal(L.index, 2); near(L.local, 0); assert.equal(L.out, null);
  L = F.locate(tl, 999);
  assert.equal(L.index, 3); near(L.local, 2);
  L = F.locate(tl, -5);
  assert.equal(L.inIndex, 0); near(L.local, 0);
});

test('transitionFx: each transition type gives sensible layers at start, middle and end', () => {
  for (const type of F.TRANSITIONS) {
    const end = F.transitionFx(type, 1);
    assert.ok(end.in.alpha > 0.99, `${type} ends on the incoming shot`);
    if (end.in.clip?.kind === 'rect') near(end.in.clip.x1 - end.in.clip.x0, 1);
    if (end.in.clip?.kind === 'circle') near(end.in.clip.r, 1);
    near(end.in.dx, 0); near(end.in.scale, 1);
  }
  const d = F.transitionFx('dip-black', 0.5);
  near(d.overlay.alpha, 1); assert.equal(d.overlay.color, 'black');
  assert.equal(F.transitionFx('dip-white', 0.25).in.alpha, 0);
  assert.equal(F.transitionFx('dip-white', 0.25).overlay.color, 'white');
  const w = F.transitionFx('wipe-right', 0.5);
  near(w.in.clip.x0, 0); near(w.in.clip.x1, 0.5);
  const s = F.transitionFx('slide-left', 0.5);
  near(s.out.dx, -0.5); near(s.in.dx, 0.5);
  near(F.transitionFx('fade', 0).in.alpha, 0);
});

test('subsAt and sfxBetween select by film time', () => {
  const tl = F.buildTimeline(F.parseFilmDSL(DSL).items, { tdur: 0.6 });
  assert.equal(F.subsAt(tl, 3.0).length, 0);
  assert.equal(F.subsAt(tl, 3.7)[0].who, 'Minh');
  assert.equal(F.subsAt(tl, 6.0)[0].text, 'Almost there.');
  assert.equal(F.subsAt(tl, 7.5).length, 0);
  assert.equal(F.sfxBetween(tl, 4.4, 4.52).length, 1);
  assert.equal(F.sfxBetween(tl, 4.5, 4.6).length, 0, 'already played');
  assert.equal(F.sfxBetween(tl, 0, 10).length, 0, 'a seek does not fire sounds');
});

test('parseVTT reads cues, voice tags and strips markup', () => {
  const cues = F.parseVTT(`WEBVTT

1
00:00:01.200 --> 00:00:03.400
<v Lan>Nothing beats <i>pho</i> at six.

00:04.000 --> 00:05.500 align:center
Second line
two`);
  assert.deepEqual(plain(cues), [
    { start: 1.2, end: 3.4, who: 'Lan', text: 'Nothing beats pho at six.' },
    { start: 4, end: 5.5, who: '', text: 'Second line\ntwo' },
  ]);
});

function fakeAudio(duration = 20) {
  return {
    duration, currentTime: 0, paused: true, seeking: false, ended: false, error: null, playbackRate: 1, plays: 0,
    play() { this.paused = false; this.plays++; return Promise.resolve(); },
    pause() { this.paused = true; },
  };
}

test('clock: internal mode advances with rate and stops at the end', () => {
  let now = 100;
  const c = F.createClock({ duration: 10, now: () => now });
  c.play();
  now += 2; c.tick();
  near(c.time, 2);
  c.setRate(2);
  now += 1; c.tick();
  near(c.time, 4);
  c.seek(9.5);
  now += 1;
  const r = c.tick();
  assert.equal(r.ended, true); near(c.time, 10); assert.equal(c.playing, false);
});

test('clock: audio-follow mode takes film time from audio.currentTime + offset', () => {
  let now = 0;
  const audio = fakeAudio(30);
  const c = F.createClock({ duration: 20, audio, offset: 1, now: () => now });
  c.play();
  assert.equal(audio.paused, true, 'before the offset the track waits');
  now += 0.5; c.tick();
  near(c.time, 0.5); assert.equal(c.mode, 'internal');
  now += 0.6; c.tick(); // crosses the offset: the track starts at the right position
  assert.equal(audio.paused, false);
  near(audio.currentTime, 0.1, 1e-9);
  // The audio element is now the master clock, even if wall time drifts
  audio.currentTime = 3.25;
  now += 5; c.tick();
  assert.equal(c.mode, 'audio');
  near(c.time, 4.25);
  // Seeking moves the track; pausing pauses it
  c.seek(10);
  near(audio.currentTime, 9);
  c.pause();
  assert.equal(audio.paused, true);
  // A stalled (seeking) track hands control back to the internal clock
  c.play(); audio.seeking = true;
  now += 1; c.tick();
  near(c.time, 11); assert.equal(c.mode, 'internal');
});

test('clock: a track shorter than the film lets the internal clock finish the film', () => {
  let now = 0;
  const audio = fakeAudio(2);
  const c = F.createClock({ duration: 5, audio, now: () => now });
  c.play();
  audio.currentTime = 2; audio.ended = true; audio.paused = true;
  c.seek(2.5);
  now += 1; c.tick();
  near(c.time, 3.5);
  assert.equal(audio.paused, true);
});

test('zipStore writes a valid store-only ZIP', () => {
  near(F.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const files = [
    { name: 'frame-00000.png', data: new Uint8Array([137, 80, 78, 71, 1, 2, 3]) },
    { name: 'frame-00001.png', data: new TextEncoder().encode('hello film') },
  ];
  const parts = F.zipStore(files);
  const buf = Buffer.concat(parts.map(p => Buffer.from(p)));
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  assert.equal(buf.readUInt32LE(buf.length - 22), 0x06054b50);
  assert.equal(buf.readUInt16LE(buf.length - 22 + 10), 2);
  let unzipOk = true;
  try { execFileSync('python3', ['-c', '1']); } catch { unzipOk = false; }
  if (unzipOk) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vzfilm-'));
    const zp = path.join(dir, 'f.zip');
    fs.writeFileSync(zp, buf);
    const out = execFileSync('python3', ['-I', '-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(z.read("frame-00001.png").decode())', zp]).toString().trim();
    assert.equal(out, 'hello film');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
