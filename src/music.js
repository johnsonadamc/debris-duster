// Soundtrack: one lo-fi indie chillwave track per street (Adam picked them, Dec 2026; made with ElevenLabs).
// The mp3s are inlined into the single-file build, decoded only when their street starts, and looped by
// cross-fading the end of a pass into the start of the next. A pass is a whole number of bars, so the beat holds.
import { ctx, isMuted, musicOn } from './audio.js';
import { W, G } from './state.js';
import twelfth from './assets/music/12th-avenue.mp3?url';
import scenic from './assets/music/scenic-highway.mp3?url';
import beach from './assets/music/pensacola-beach.mp3?url';

// bars * 240 / bpm = seconds per pass. Each file runs one bar longer than that: the extra bar is the cross-fade.
export const SONGS = [
  { name: 'Haze Loop', url: twelfth, bpm: 80, bars: 32 },         // 12th Ave (and the title screen, so it carries into street 1)
  { name: 'Windswept Static', url: scenic, bpm: 88, bars: 33 },   // Scenic Hwy
  { name: 'Salted Static', url: beach, bpm: 92, bars: 36 },       // Pensacola Beach
];
const VOL = .2;        // the tracks are mastered loud; this keeps them under the effects
export const songFor = (st, li) => st === 'title' || st === 'boot' ? SONGS[0] : SONGS[li % SONGS.length];
const pass = s => s.bars * 240 / s.bpm, bar = s => 240 / s.bpm;

// Decode from the inlined data: address by hand (a frame's rules can block fetch() of data: addresses).
// Only the current street's track is kept decoded; a decoded track is about 18 MB.
let held = null;
function load(ac, song){
  if (held && held.song === song) return held.p;
  const b64 = song.url.slice(song.url.indexOf(',') + 1), bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const p = new Promise((ok, no) => { const r = ac.decodeAudioData(bytes.buffer, ok, no); if (r && r.catch) r.catch(no); });
  held = { song, p }; return p;
}

let cur = null, master = null, lvl = 0;
function voice(ac, buf, at, fadeIn){
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fadeIn);
  src.connect(g); g.connect(cur.out); src.start(at); return { src, g };
}
function stopSong(fade = .5){
  if (!cur) return; const c = cur, t = c.ac.currentTime; cur = null;
  c.out.gain.cancelScheduledValues(t); c.out.gain.setValueAtTime(c.out.gain.value, t); c.out.gain.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => { for (const v of c.voices){ try { v.src.stop(); } catch (e) {} } c.out.disconnect(); }, fade * 1000 + 100);
}
function startSong(ac, song){
  if (!master){ master = ac.createGain(); master.gain.value = VOL; master.connect(ac.destination); }
  const out = ac.createGain(); out.connect(master);
  const c = cur = { ac, song, out, voices: [], next: 0, buf: null }; lvl = 0;
  load(ac, song).then(buf => { if (cur !== c) return; c.buf = buf; const t = ac.currentTime + .05; c.voices.push(voice(ac, buf, t, .8)); c.next = t + pass(song); }, () => {});
}
// Called every frame from main.js. Starts the street's track once sound is unlocked, swaps it when the street changes,
// keeps the loop going, and turns it down behind the pause, cleared and shift-over cards.
export function musicTick(){
  const ac = ctx(), want = ac && ac.state === 'running' && musicOn() && !isMuted() && !document.hidden;
  if (!want){ if (cur) stopSong(.25); return; }
  const song = songFor(G.st, W.li || 0);
  if (!cur || cur.song !== song){ stopSong(.6); startSong(ac, song); }
  const c = cur, now = ac.currentTime;
  if (c.buf && now > c.next - .5){
    if (c.next < now) c.next = now + .05;                         // the frame loop stalled: restart the pass from here
    const x = bar(song), old = c.voices[c.voices.length - 1];
    old.g.gain.setValueAtTime(1, c.next); old.g.gain.linearRampToValueAtTime(0, c.next + x); old.src.stop(c.next + x + .05);
    c.voices = [old, voice(ac, c.buf, c.next, x)]; c.next += pass(song);
  }
  const level = G.st === 'paused' ? .35 : G.st === 'over' ? .3 : G.st === 'clear' || G.st === 'win' ? .6 : 1;
  if (level !== lvl){ lvl = level; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(VOL * level, now, .25); }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', musicTick);   // the frame loop stops in a hidden tab, so stop the music from here
export const debug = () => cur;   // for tests
