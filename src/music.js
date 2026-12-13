// Soundtrack: one track per street. 12th Ave, Scenic Hwy and the beach play the lo-fi indie chillwave tracks Adam picked
// (Dec 2026; made with ElevenLabs); Jackson St and Downtown play songs of his own.
// The mp3s are inlined into the single-file build (separate files on the public site), decoded only when their street starts, and looped by
// cross-fading the end of a pass into the start of the next. A pass is a whole number of bars, so the beat holds.
import { ctx, isMuted, musicOn } from './audio.js';
import { W, G } from './state.js';
import { ALL, songOf } from './levels/index.js';
import twelfth from './assets/music/12th-avenue.mp3?url';
import scenic from './assets/music/scenic-highway.mp3?url';
import beach from './assets/music/pensacola-beach.mp3?url';
import jackson from './assets/music/jackson-street.mp3?url';
import downtown from './assets/music/downtown.mp3?url';

// bars * 240 / bpm = seconds per pass. Each file runs one bar longer than that: the extra bar is the cross-fade.
export const SONGS = [
  { name: 'Haze Loop', url: twelfth, bpm: 80, bars: 32 },         // 12th Ave (and the title screen, so it carries into street 1)
  { name: 'Smoky Circuit', url: scenic, bpm: 78, bars: 30 },      // Scenic Hwy
  { name: 'Salted Static', url: beach, bpm: 92, bars: 36 },       // Pensacola Beach
  { name: 'Behind the Beat', url: jackson, bpm: 68.48, bars: 39 }, // Jackson St, the bonus street: Adam's own track (made with Suno). He asked for the whole song, then the loop: 39 bars and the cross-fade bar are all 2:20 of it
  // Downtown: Adam's own track (Dec 2026, his upload "Borrowed Hours - Vocal-Free Synth Harmony Mix", 4:01), the whole song and
  // then the loop like Jackson St's. The tempo was measured from its beats (68.65); 68 bars run to 3.1 s before its end, so
  // the cross-fade bar is the last note and its ring (the file ends a third of a second before that bar does).
  { name: 'Borrowed Hours', url: downtown, bpm: 68.65, bars: 68 },
];
const VOL = .2;        // the tracks are mastered loud; this keeps them under the effects
// A street's track is named by the street (songOf in levels/index.js), not by its place in the list, so reordering the
// streets does not swap their music.
const songIx = li => ALL[li] ? songOf(ALL[li]) : 0;
export const songFor = (st, li) => st === 'title' || st === 'boot' ? SONGS[0] : SONGS[songIx(li) % SONGS.length];
const pass = s => s.bars * 240 / s.bpm, bar = s => 240 / s.bpm;

// The bytes of a track. In the single-file build (the artifact) the mp3 is inlined as a data: address and is unpacked
// by hand (a frame's rules can block fetch() of data: addresses). On the public site the tracks are separate files
// (see `split` in vite.config.js) and are fetched when wanted; the CDN keeps them for good, their names carry a hash.
const raw = new Map();
function bytes(song){
  if (!raw.has(song)){
    const u = song.url;
    if (u.startsWith('data:')){
      const bin = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      return Promise.resolve(b.buffer);                           // not kept: the inlined text is already in memory
    }
    const p = fetch(u).then(r => { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); });
    p.catch(() => raw.delete(song));                              // a failed download may be tried again later
    raw.set(song, p);
  }
  return raw.get(song).then(b => b.slice(0));                     // decoding empties the buffer it is given, so hand out a copy
}
// Start downloading a track before it is needed (the title's track at page load, the next street's during a ride).
export const warm = i => { const s = SONGS[i]; if (s && !s.url.startsWith('data:')) bytes(s).catch(() => {}); };
// Only the current street's track is kept decoded; a decoded track is about 18 MB.
let held = null;
function load(ac, song){
  if (held && held.song === song) return held.p;
  const p = bytes(song).then(buf => new Promise((ok, no) => { const r = ac.decodeAudioData(buf, ok, no); if (r && r.catch) r.catch(no); }));
  const h = held = { song, p }; p.catch(() => { if (held === h) held = null; });
  return p;
}

let cur = null, master = null, tone = null, lvl = 0, far = null;
// How the track sits by screen: [volume, low-pass Hz]. On the title and on a street's intro card the music is the
// "intro" treatment (Adam asked for intro music that is not just street 1 playing): quiet and muffled, like a radio in
// the next room. It opens up to the full track the moment the bike starts moving, on every street.
const OPEN = 18000, FAR = 520;
const mix = st => st === 'play' ? [1, OPEN] : st === 'title' || st === 'boot' || st === 'intro' ? [.55, FAR] : st === 'paused' ? [.35, 900] : st === 'over' ? [.3, 900] : st === 'finale' ? [1.45, OPEN] : st === 'win' ? [.9, OPEN] : [.6, OPEN];   // the finale is the swell: the loudest the music gets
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
  if (!master){ master = ac.createGain(); master.gain.value = VOL; tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = .4; tone.frequency.value = OPEN; master.connect(tone); tone.connect(ac.destination); }
  const out = ac.createGain(); out.connect(master);
  const c = cur = { ac, song, out, voices: [], next: 0, buf: null }; lvl = 0;
  load(ac, song).then(buf => { if (cur !== c) return; c.buf = buf; const t = ac.currentTime + .05; c.voices.push(voice(ac, buf, t, .8)); c.next = t + pass(song); }, () => {});
}
// Called every frame from main.js. Starts the track once sound is unlocked (the first tap or key anywhere), swaps it when
// the street changes, keeps the loop going, and sets the volume and muffle for the screen that is showing (see `mix`).
export function musicTick(){
  const ac = ctx(), want = ac && ac.state === 'running' && musicOn() && !isMuted() && !document.hidden;
  if (!want){ if (cur) stopSong(.25); return; }
  const song = songFor(G.st, W.li || 0);
  if (!cur || cur.song !== song){ stopSong(.6); startSong(ac, song); if (G.st !== 'title' && G.st !== 'boot') warm(songIx((W.li || 0) + 1)); }
  const c = cur, now = ac.currentTime;
  if (c.buf && now > c.next - .5){
    if (c.next < now) c.next = now + .05;                         // the frame loop stalled: restart the pass from here
    const x = bar(song), old = c.voices[c.voices.length - 1];
    old.g.gain.setValueAtTime(1, c.next); old.g.gain.linearRampToValueAtTime(0, c.next + x); old.src.stop(c.next + x + .05);
    c.voices = [old, voice(ac, c.buf, c.next, x)]; c.next += pass(song);
  }
  const [lv, cut] = mix(G.st), level = lv * (1 - (W.gone || 0));   // W.gone: a street fading out takes its music with it (Jackson St's ending)
  if (level !== lvl){ lvl = level; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(VOL * level, now, .25); }
  if (cut !== far){ const first = far === null; far = cut; tone.frequency.cancelScheduledValues(now); if (first) tone.frequency.setValueAtTime(cut, now); else tone.frequency.setTargetAtTime(cut, now, cut === OPEN ? .18 : .35); }
}
if (typeof document !== 'undefined'){ document.addEventListener('visibilitychange', musicTick); warm(0); }   // the frame loop stops in a hidden tab, so stop the music from here
export const debug = () => cur && Object.assign(cur, { level: lvl, cut: far });   // for tests
