// Soundtrack: chiptune chillwave written in code, no audio files. One loop per street plus a quiet one for the title.
// Pulse and triangle voices through a tape-style echo, over a bed of wind (and surf on the beach, far thunder on Scenic).
// Everything is scheduled by `step()` against any AudioContext, so scripts/musicshots.mjs can render the same
// notes offline to a file. Notes are MIDI numbers (60 = middle C); a bar is 16 steps.
import { ctx, isMuted, musicOn } from './audio.js';
import { W, G } from './state.js';

// chord: [bass note, ...pad notes]. lead: per bar, [step, note, length in steps].
// parts per 8-bar pass: p pad, b bass, h hats, k kick + snare, l lead, a arpeggio.
const TWELFTH = {
  bpm: 84, swing: .14, wind: .5, surf: 0, thunder: 0,
  chords: [[41, 57, 60, 64, 69], [43, 59, 62, 64, 67], [40, 55, 59, 62, 64], [45, 55, 60, 64, 67],
           [41, 57, 60, 64, 69], [43, 59, 62, 64, 67], [36, 55, 59, 60, 64], [36, 55, 59, 60, 64]],
  lead: [[[0, 76, 6], [8, 79, 4], [12, 81, 4]], [[0, 79, 8], [10, 76, 2], [12, 74, 4]], [[0, 76, 6], [6, 74, 2], [8, 71, 8]], [[4, 72, 4], [8, 76, 4], [12, 69, 4]],
         [[0, 81, 6], [6, 79, 2], [8, 76, 8]], [[0, 74, 4], [4, 76, 4], [8, 79, 6], [14, 81, 2]], [[0, 79, 12]], [[12, 76, 2], [14, 74, 2]]],
  form: ['pbh', 'pbhkl', 'pbhkla', 'pa'],
};
const SCENIC = {
  bpm: 92, swing: .1, wind: .85, surf: 0, thunder: 1,
  chords: [[45, 57, 60, 64, 71], [41, 53, 57, 60, 64], [38, 53, 57, 60, 65], [40, 55, 59, 62, 64],
           [45, 57, 60, 64, 71], [41, 53, 57, 60, 64], [38, 53, 57, 60, 65], [40, 57, 59, 62, 64]],
  lead: [[[0, 69, 4], [4, 72, 4], [8, 76, 8]], [[0, 76, 6], [6, 72, 2], [8, 69, 8]], [[0, 74, 4], [4, 77, 4], [8, 81, 6], [14, 79, 2]], [[0, 79, 8], [8, 76, 4], [12, 74, 4]],
         [[0, 76, 12]], [[2, 72, 2], [4, 76, 4], [8, 81, 8]], [[0, 79, 4], [4, 77, 4], [8, 74, 8]], [[0, 76, 8], [8, 71, 8]]],
  form: ['pbh', 'pbhka', 'pbhkl', 'pbhkla', 'pal'],
};
const BEACH = {
  bpm: 100, swing: .12, wind: .6, surf: 1, thunder: 0,
  chords: [[38, 54, 57, 61, 66], [47, 54, 57, 59, 62], [43, 55, 59, 62, 66], [45, 57, 61, 64, 66],
           [38, 54, 57, 61, 66], [47, 54, 57, 59, 62], [43, 55, 59, 62, 66], [45, 57, 59, 64, 66]],
  lead: [[[0, 78, 6], [6, 81, 2], [8, 83, 4], [12, 81, 4]], [[0, 78, 8], [8, 74, 4], [12, 76, 4]], [[0, 74, 4], [4, 71, 4], [8, 74, 4], [12, 78, 4]], [[0, 76, 12]],
         [[0, 81, 4], [4, 83, 4], [8, 81, 2], [10, 78, 6]], [[2, 74, 2], [4, 78, 4], [8, 81, 8]], [[0, 83, 6], [6, 81, 2], [8, 78, 4], [12, 74, 4]], [[0, 76, 8]]],
  form: ['pbha', 'pbhkl', 'pbhkla', 'pbhkla', 'pal'],
};
const TITLE = { ...BEACH, bpm: 78, wind: .7, surf: .6, form: ['pa', 'pal'] };
export const SONGS = { title: TITLE, streets: [TWELFTH, SCENIC, BEACH] };
export const songFor = (st, li) => st === 'title' || st === 'boot' ? TITLE : SONGS.streets[li % SONGS.streets.length];

const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const stepLen = song => 15 / song.bpm;
export const loopSteps = song => song.form.length * song.chords.length * 16;

// ---- per-context kit: pulse waves and noise buffers, made once ----
const kits = new WeakMap();
function kit(ac){
  let k = kits.get(ac); if (k) return k;
  const pulse = duty => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++){ re[i] = Math.sin(2 * Math.PI * i * duty) / (i * Math.PI); im[i] = (1 - Math.cos(2 * Math.PI * i * duty)) / (i * Math.PI); } return ac.createPeriodicWave(re, im); };
  const sr = ac.sampleRate;
  // console-style noise: each random value is held for a few samples
  const crunch = ac.createBuffer(1, sr, sr), c = crunch.getChannelData(0); for (let i = 0, v = 0; i < c.length; i++){ if (i % 3 === 0) v = Math.random() * 2 - 1; c[i] = v; }
  // soft noise for wind and surf: white noise leaned toward the low end, 6 s so the loop point is not heard
  const soft = ac.createBuffer(1, sr * 6, sr), s = soft.getChannelData(0); for (let i = 0, v = 0; i < s.length; i++){ v = v * .96 + (Math.random() * 2 - 1) * .2; s[i] = v; }
  const fade = sr * .2 | 0; for (let i = 0; i < fade; i++){ const a = i / fade; s[i] = s[i] * a + s[s.length - fade + i] * (1 - a); }
  k = { p25: pulse(.25), p12: pulse(.125), crunch, soft };
  kits.set(ac, k); return k;
}

// ---- the mix: voices > tone filter > out, with a dotted-eighth echo on the melodic voices ----
// Returns the buses `step()` plays into. `out.gain` is the song's own fader (used to cross-fade between streets).
export function makeBus(ac, dest, song){
  const out = ac.createGain(), tone = ac.createBiquadFilter(), dry = ac.createGain(), send = ac.createGain(), dl = ac.createDelay(1), fb = ac.createGain(), damp = ac.createBiquadFilter(), wow = ac.createOscillator(), wowAmt = ac.createGain();
  tone.type = 'lowpass'; tone.frequency.value = 3200; tone.Q.value = .3;
  dl.delayTime.value = stepLen(song) * 3; fb.gain.value = .38; damp.type = 'lowpass'; damp.frequency.value = 1700;
  send.connect(dl); dl.connect(damp); damp.connect(fb); fb.connect(dl); damp.connect(tone);
  dry.connect(tone); tone.connect(out); out.connect(dest);
  // tape wow: every melodic oscillator drifts a few cents together
  wow.frequency.value = .31; wowAmt.gain.value = 7; wow.connect(wowAmt); wow.start();
  return { ac, out, tone, dry, send, wowAmt, wow, nodes: [out, tone, dry, send, dl, fb, damp, wowAmt] };
}
function voice(bus, type, m, t, len, vol, { a = .01, r = .08, echo = 0, det = 0, vib = 0 } = {}){
  const { ac } = bus, o = ac.createOscillator(), g = ac.createGain(), k = kit(ac);
  if (type === 'p25') o.setPeriodicWave(k.p25); else if (type === 'p12') o.setPeriodicWave(k.p12); else o.type = type;
  o.frequency.value = hz(m); o.detune.value = det; bus.wowAmt.connect(o.detune);
  if (vib){ const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + Math.min(len, .35)); l.connect(lg).connect(o.detune); l.start(t); l.stop(t + len + r + .05); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, len)); g.gain.linearRampToValueAtTime(0, t + Math.max(a, len) + r);
  o.connect(g); g.connect(bus.dry); if (echo){ const e = ac.createGain(); e.gain.value = echo; g.connect(e); e.connect(bus.send); }
  o.start(t); o.stop(t + Math.max(a, len) + r + .05);
}
function pluck(bus, type, m, t, len, vol, echo){
  const { ac } = bus, o = ac.createOscillator(), g = ac.createGain(), k = kit(ac);
  if (type === 'p25') o.setPeriodicWave(k.p25); else if (type === 'p12') o.setPeriodicWave(k.p12); else o.type = type;
  o.frequency.value = hz(m); bus.wowAmt.connect(o.detune);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .02, t + len);
  o.connect(g); g.connect(bus.dry); if (echo){ const e = ac.createGain(); e.gain.value = echo; g.connect(e); e.connect(bus.send); }
  o.start(t); o.stop(t + len + .02);
}
function hit(bus, t, len, vol, type, f){
  const { ac } = bus, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), b = kit(ac).crunch;
  s.buffer = b; fl.type = type; fl.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .01, t + len);
  s.connect(fl); fl.connect(g); g.connect(bus.dry); s.start(t, Math.random() * (b.duration - len - .05), len + .03);
}
function kick(bus, t, vol){
  const { ac } = bus, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(48, t + .13);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .01, t + .22);
  o.connect(g); g.connect(bus.dry); o.start(t); o.stop(t + .25);
}
// far-off thunder: a low roll that swells and fades over a few seconds
function thunder(bus, t, vol){
  const { ac } = bus, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = kit(ac).soft; s.loop = true; fl.type = 'lowpass'; fl.frequency.setValueAtTime(260, t); fl.frequency.exponentialRampToValueAtTime(90, t + 4);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .5); g.gain.linearRampToValueAtTime(vol * .45, t + 1.1); g.gain.linearRampToValueAtTime(vol * .8, t + 1.7); g.gain.exponentialRampToValueAtTime(vol * .01, t + 5);
  s.connect(fl); fl.connect(g); g.connect(bus.out); s.start(t, Math.random() * 3); s.stop(t + 5.1);
}

// Play step `n` (counted from the start of the song, it wraps by itself) at time `t`.
export function step(bus, song, n, t){
  const sl = stepLen(song), bars = song.chords.length, i = n % loopSteps(song), st = i % 16, barN = i / 16 | 0, bar = barN % bars, pass = barN / bars | 0;
  const parts = song.form[pass], ch = song.chords[bar], has = c => parts.includes(c);
  if (st % 2) t += sl * song.swing * 2;                       // swung off-beats
  if (st === 0 && has('p')) for (let j = 1; j < ch.length; j++){
    voice(bus, 'triangle', ch[j], t, sl * 15, .026, { a: .35, r: .5, echo: .15 });
    voice(bus, 'p25', ch[j], t, sl * 15, .007, { a: .5, r: .5, det: j % 2 ? 9 : -9 });
  }
  if (has('b')){
    const b = st === 0 ? [ch[0], 5] : st === 6 ? [ch[0] + 12, 1.5] : st === 10 ? [ch[0], 3] : st === 14 ? [ch[0] + 7, 1.5] : null;
    if (b){ const m = b[0] < 40 ? b[0] + 12 : b[0];               // keep the bass where small speakers can play it
      voice(bus, 'triangle', m, t, sl * b[1], .078, { a: .008, r: .06 }); voice(bus, 'p25', m + 12, t, sl * b[1], .008, { a: .008, r: .06 }); }
  }
  if (has('a') && st % 2 === 0){
    const order = [1, 2, 3, 4, 3, 2, 4, 3], m = ch[order[st / 2]] + 12;
    pluck(bus, 'p12', m, t, sl * 1.8, .09, .5);
  }
  if (has('l')) for (const [s0, m, len] of song.lead[bar]) if (s0 === st) voice(bus, 'p25', m, t, sl * (len - .5), .06, { a: .02, r: .12, echo: .5, vib: 9 });
  if (has('h')){ if (st % 4 === 2) hit(bus, t, .09, .1, 'highpass', 4500); else if (st % 2 === 0) hit(bus, t, .05, .06, 'highpass', 5500); else if (st % 8 === 7) hit(bus, t, .04, .035, 'highpass', 5500); }
  if (has('k')){
    if (st === 0 || st === 10 || (st === 7 && bar % 4 === 3)) kick(bus, t, .26);
    if (st === 4 || st === 12){ hit(bus, t, .12, .07, 'bandpass', 1900); pluck(bus, 'triangle', 62, t, .05, .05, 0); }
  }
  if (song.thunder && st === 0 && bar === 5 && pass % 2 === 1) thunder(bus, t + sl * 3, .1 * song.thunder);
}

// Wind (always) and surf (beach): looping soft noise shaped by slow LFOs, so gusts and waves never line up with the beat.
export function makeWeather(ac, dest, song){
  const k = kit(ac), out = ac.createGain(), stops = []; out.connect(dest);
  const lfo = (f, amt, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = amt; o.connect(g); g.connect(to); o.start(0); stops.push(o); };
  const src = at => { const s = ac.createBufferSource(); s.buffer = k.soft; s.loop = true; s.start(0, at); stops.push(s); return s; };
  if (song.wind){
    const bp = ac.createBiquadFilter(), g = ac.createGain(), hi = ac.createBiquadFilter(), hg = ac.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.1; g.gain.value = .15 * song.wind;
    lfo(.071, 230, bp.frequency); lfo(.19, 110, bp.frequency); lfo(.053, .08 * song.wind, g.gain); lfo(.137, .05 * song.wind, g.gain);
    src(0).connect(bp); bp.connect(g); g.connect(out);
    // the whistle on top of a gust
    hi.type = 'bandpass'; hi.frequency.value = 1500; hi.Q.value = 5; hg.gain.value = .016 * song.wind;
    lfo(.11, 420, hi.frequency); lfo(.083, .016 * song.wind, hg.gain);
    src(2.3).connect(hi); hi.connect(hg); hg.connect(out);
  }
  if (song.surf){
    const lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.value = .06 * song.surf;
    lfo(.115, .055 * song.surf, g.gain); lfo(.115, 500, lp.frequency);
    src(4.1).connect(lp); lp.connect(g); g.connect(out);
  }
  return { out, stop(){ for (const s of stops){ try { s.stop(); } catch (e) {} } out.disconnect(); } };
}

// ---- live playback: follows the game's state, a little ahead of the clock ----
const VOL = .6;                 // the soundtrack's overall level, under the effects
const AHEAD = .3, EVERY = 60;   // schedule this far ahead (s), checked this often (ms)
let cur = null, master = null, timer = null, lvl = 0;
function stopSong(fade = .5){
  if (!cur) return; const { bus, weather, ac } = cur, t = ac.currentTime; cur = null;
  for (const g of [bus.out.gain, weather.out.gain]){ g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade); }
  setTimeout(() => { weather.stop(); try { bus.wow.stop(); } catch (e) {} bus.out.disconnect(); }, fade * 1000 + 700);
}
function startSong(ac, song){
  if (!master){ master = ac.createGain(); master.gain.value = VOL; master.connect(ac.destination); }
  const bus = makeBus(ac, master, song), weather = makeWeather(ac, master, song), t = ac.currentTime;
  for (const g of [bus.out.gain, weather.out.gain]){ g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + 1.2); }
  cur = { ac, song, bus, weather, n: 0, next: t + .15 }; lvl = 0;
}
function pump(){
  if (!cur) return; const { ac, song, bus } = cur, now = ac.currentTime;
  if (cur.next < now - .05){ cur.next = now + .05; }           // the tab slept: pick up from here, don't replay what was missed
  while (cur.next < now + AHEAD){ step(bus, song, cur.n++, cur.next); cur.next += stepLen(song); }
}
// Called every frame from main.js. Starts the right loop once sound is unlocked, swaps it when the street changes,
// and turns it down behind the pause, cleared and shift-over cards.
export function musicTick(){
  const ac = ctx(), want = ac && ac.state === 'running' && musicOn() && !isMuted() && !document.hidden;
  if (!want){ if (cur) stopSong(.25); if (timer){ clearInterval(timer); timer = null; } return; }
  const song = songFor(G.st, W.li || 0);
  if (!cur || cur.song !== song){ stopSong(.6); startSong(ac, song); }
  if (!timer) timer = setInterval(pump, EVERY);
  const level = G.st === 'paused' ? .35 : G.st === 'over' ? .3 : G.st === 'clear' || G.st === 'win' ? .6 : 1;
  if (level !== lvl){ lvl = level; const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(VOL * level, t, .25); cur.bus.tone.frequency.setTargetAtTime(level < .5 ? 900 : 3200, t, .25); }
  pump();
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', musicTick);   // the frame loop stops in a hidden tab, so stop the music from here
