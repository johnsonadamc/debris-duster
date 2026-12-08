// How Jackson Street ends (Adam, Dec 2026: "I want the end of the Jackson Street level to kind of slowly fade away.
// Maybe the pixels just start disappearing randomly in kind of like a snow fade out to the music, and it's just over...
// just as you're getting to or going through the tree tunnel, but we don't reach the end of what we currently built").
// From New Warrington Rd on, the picture loses its pixels a few at a time (W.gone, 0 to 1: the screen filter in
// render/crt.js drops them, each one flickering like snow for a moment first), the music and the top bar go with it
// (music.js, styles.css), and when nothing is left there is a beat of black and quiet and the street is over, well
// short of the built end. It follows the rider's distance, not a clock, so it goes at the pace they ride.
// Nothing can go wrong in a stretch nobody can see: its piles are never asked for, its hazards are taken out, and a
// truck still on the road cannot be hit.
import { W, G } from '../../state.js';
import { sAt } from './route.js';
import { finishLevel } from '../../game/flow.js';

const START = 109.3, RUN = 140, HOLD = 1.3;   // stop number where it begins, meters it takes, seconds of black at the end
let s0 = 0, s1 = 0, hold = 0, cut = false;
export function buildFade(){ s0 = sAt(START); s1 = Math.min(s0 + RUN, W.T.len - 45); hold = 0; cut = false; }
export const fading = s => s > sAt(START) - 8;
export const fadeState = () => ({ s0, s1, hold });

export function tickFade(dt){
  if (!cut){ cut = true; for (let i = W.haz.length - 1; i >= 0; i--) if (fading(W.haz[i].s)) W.haz.splice(i, 1); }   // after the street is built: the hazards in that stretch stay as scenery only
  if (G.st !== 'play') return;
  const p = Math.max(0, Math.min(1, (G.ps - s0) / (s1 - s0)));
  W.gone = Math.pow(p, 1.35);                                          // slow to start, then it goes
  if (p > 0) for (const r of W.trucks || []) if (r.truck && r.mode !== 'load') r.Wd = -9;
  if (p >= 1 && (hold += dt) > HOLD) finishLevel();
}
