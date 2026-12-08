// The finale: what happens after the last street's cleared card (Adam, Dec 2026: "a bit more of a triumphant ending").
// The rider coasts to a stop at the end of the road with a fist in the air, the camera drops low behind them, the
// Blue Angels make two passes (Delta Flat Pass, then the Delta Breakout), fireworks go up over the water, a fanfare
// plays and the street's music comes up to full. Titles and the final score come up over the picture; a tap after
// the first moment, or the end of the second pass, brings the win card (ui/hud.js) with the winner picture (ui/share.js).
// It keeps running quietly behind the win card. Nothing here is specific to the beach: it plays on whatever street is last.
import { W, G } from '../state.js';
import { LEVELS } from '../levels/index.js';
import { launchJets } from '../entities/jets.js';
import { fireBurst, tickFireworks, clearFireworks } from '../entities/fireworks.js';
import { noise, fanfare } from '../audio.js';
import { setSt, saveHi } from './flow.js';

export const FINALE = 13.2, SKIP = 1.5;   // seconds until the win card comes by itself; seconds before a tap can bring it early
let step = 0, nextFw = 0;
const CUES = [
  [.35, () => { launchJets(0); noise(3.2, .11, 3000); }],
  [6.7, () => { launchJets(6); noise(3.2, .1, 3000); }],
];
export function startFinale(){
  W.fin = true; step = 0; nextFw = 1.1; G.jetT = -1; G.diamond = 0; G.inv = 0; G.boosting = false;
  for (const r of W.trucks) if (r.truck && r.mode !== 'load') r.truck.visible = r.trailer.visible = false;   // a moving truck stopped beside the rider would wall off the view
  saveHi(); setSt('finale'); fanfare();
}
export function endFinale(){ if (!W.fin) return; W.fin = false; clearFireworks(); G.jetT = -1; if (W.bike) W.bike.userData.cheer = 0; }
// Run from game/update.js while the finale or the win card that follows it is showing.
export function tickFinale(dt){
  if (!W.fin) return; const fin = G.st === 'finale', t = G.stTime, T = W.T;
  // coast to a stop a little short of the end of the road, straightening up
  const tv = fin && t < 2.2 ? 4 : 0; G.pv += (tv - G.pv) * Math.min(1, 1.6 * dt); if (!tv && G.pv < .05) G.pv = 0;
  G.ps = Math.min(T.len - 1.5, G.ps + G.pv * dt); G.ph -= G.ph * Math.min(1, 3 * dt);
  W.bike.userData.cheer = !fin || t > .3 ? 1 : 0;
  if (fin){
    while (step < CUES.length && t >= CUES[step][0]) CUES[step++][1]();
    if (t >= nextFw){ fireBurst(); nextFw = t + .35 + Math.random() * .55; if (Math.random() < .3) fireBurst(true); }
    const el = document.getElementById('fsc'); if (el) el.textContent = String(Math.round(G.score * Math.min(1, Math.max(0, (t - 3.2) / 1.6)))).padStart(6, '0');
    if (t >= FINALE) setSt('win');
  } else if ((nextFw -= dt) <= 0){ fireBurst(true); nextFw = 1.2 + Math.random() * 1.6; }   // behind the win card: slower, and silent
  tickFireworks(dt);
}
export const allStreets = () => G.run.from === 0 && G.run.streets.length === LEVELS.length;
