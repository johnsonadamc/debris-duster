// How Jackson Street ends (Adam, Dec 2026: "I want the end of the Jackson Street level to kind of slowly fade away...
// a snow fade out to the music, and it's just over... just as you're getting to or going through the tree tunnel, but
// we don't reach the end of what we currently built". Then, on seeing pixels simply drop out: "an even fuzzier, almost
// corrupted VCR type fade out where it appears jagged, snowed out... like a corrupted VCR frame on a CRT TV", and
// "the soundtrack of static to fade in to kind of a loud crescendo at the very end once it fades to black entirely").
// From New Warrington Rd on the tape goes bad (W.gone, 0 to 1: the screen filter in render/crt.js tears, rolls and
// snows the picture out and finally lets it die to black), the music and the top bar go with it (music.js,
// styles.css) and TV static comes up under it. When the screen is black the static swells to its loudest, cuts dead,
// and after a beat of quiet the street is over, well short of the built end. The fade follows the rider's distance,
// not a clock, so it goes at the pace they ride.
// Nothing can go wrong in a stretch nobody can see: its piles are never asked for, its hazards are taken out, and a
// truck still on the road cannot be hit.
import { W, G } from '../../state.js';
import { sAt } from './route.js';
import { finishLevel } from '../../game/flow.js';
import { ctx, isMuted } from '../../audio.js';

const START = 108.6, RUN = 140;          // stop number where it begins, meters it takes
const SWELL = 1.7, QUIET = .5;           // on black: seconds the static takes to reach its loudest, then seconds of silence
const HISS = .05, PEAK = .22;            // static level when the picture is nearly gone, and at the top of the swell (music is .2)
let s0 = 0, s1 = 0, hold = 0, cut = false, hiss = null, vol = 0;
export function buildFade(){ s0 = sAt(START); s1 = Math.min(s0 + RUN, W.T.len - 70); hold = 0; cut = false; vol = 0; if (hiss){ try { hiss.src.stop(); } catch (e) {} hiss.out.disconnect(); hiss = null; } }
export const fading = s => s > sAt(START) - 8;
export const fadeState = () => ({ s0, s1, hold, vol });

// TV static: looped white noise with the rumble and the top hiss taken off. Each call holds the level for a quarter
// second and then lets it fall to nothing by itself, so a pause, a hidden tab or leaving the street can never leave
// it droning: it only sounds while the fade keeps asking for it.
function setStatic(v, snap){
  const ac = ctx(); vol = isMuted() ? 0 : v;
  if (!ac || ac.state !== 'running' || (!hiss && vol <= 0)) return;
  if (!hiss){
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), out = ac.createGain();
    src.buffer = b; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 350; lp.type = 'lowpass'; lp.frequency.value = 6500; out.gain.value = 0;
    src.connect(hp).connect(lp).connect(out).connect(ac.destination); src.start(); hiss = { src, out };
  }
  const t = ac.currentTime, gn = hiss.out.gain;
  gn.cancelScheduledValues(t); gn.setTargetAtTime(vol, t, snap ? .012 : .06); gn.setTargetAtTime(0, t + .25, .05);
}

export function tickFade(dt){
  if (!cut){ cut = true; for (let i = W.haz.length - 1; i >= 0; i--) if (fading(W.haz[i].s)) W.haz.splice(i, 1); }   // after the street is built: the hazards in that stretch stay as scenery only
  if (G.st !== 'play') return;
  const p = Math.max(0, Math.min(1, (G.ps - s0) / (s1 - s0)));
  W.gone = Math.pow(p, 1.35);                                          // slow to start, then it goes
  if (p > 0) for (const r of W.trucks || []) if (r.truck && r.mode !== 'load') r.Wd = -9;
  if (p >= 1) hold += dt;
  const up = Math.min(1, hold / SWELL);
  if (p > 0) setStatic(hold >= SWELL ? 0 : HISS * Math.pow(W.gone, 1.6) + (PEAK - HISS) * up * up, hold >= SWELL);
  if (hold > SWELL + QUIET) finishLevel();
}
