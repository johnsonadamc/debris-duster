// WAVE on the island (Adam, Dec 2026: the third button pops in "for a lifeguard on a stand or tourists on a
// balcony", as it does for the run club downtown). Two rental stilt houses close to the road with people out on the
// top deck, and two lifeguards up on their stands: whoever has a hand up wants a wave. The D button turns into WAVE
// while one of them is in reach (downtown/action.js: the button, the arrow and its card, the scoring), a press waves to
// the next one, the rider waves (gesture() in entities/bike.js) and they wave back. A hand left up costs nothing.
// On this street D is also the red flag, so the WAVE stretches are short and no red pile lies in them (action.js).
// They sit 12 to 18 m off the road, out of a phone's narrow view by the time the rider is beside them, so a wave
// reaches further than downtown's 24 m: about three meters more for every meter off to the side.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, pickA } from '../../rng.js';
import { at, tp, tf, tr, yawOf, worldAt } from '../../world/track.js';
import { gesture } from '../../entities/bike.js';
import { tone } from '../../audio.js';
import { lotFrame } from '../12th-avenue/buildings.js';
import { figGeo, Mob } from '../downtown/people.js';
import { addZone, win } from '../downtown/action.js';
import { beachHouse } from './town.js';
import { lifeguard } from './extras.js';
import { groundY, landAt, SH, F } from './terrain.js';

// [s, side, kind, people]
export const SPOTS = [[300, 1, 'house', 3], [1166, 1, 'house', 2], [1888, -1, 'guard', 1], [2186, -1, 'guard', 1]];
const D = 10, X = () => W.rh + SH + 11.5;
// The stilt houses and the stands: built with the rest of the kit (before flushKit), from the street's own random stream.
export function waveScenery(){
  for (const [s, sd, kind] of SPOTS){
    if (kind === 'house') beachHouse(s, sd, X(), {w:12, d:D, fl:2, col:pickA(['#f4e2a8', '#bcd4e6', '#f0c8b8', '#c8e0d0']), roof:'hip', rc:pickA(['metal#6a9a8a', 'metal#5a7a9a', 'metal#c8ccd0'])});
    else lifeguard(s, sd * gx(s, sd), '#d8382a');
  }
}
const gx = (s, sd) => W.rh + Math.min(landAt(s, sd) + 2, 15);   // the stand: on the sand just past the dune line, never far out

// ---------------------------------------------------------------- the people
const UP = [[.08, .14, .15], [2.75, .3, .3]], WA = [[.08, .14, .15], [2.65, .18, .55]], WB = [[.08, .14, .15], [2.55, .72, .05]], IDLE = [[.08, .14, .15], [.08, .14, .15]], HIPS = [[.25, .7, -1.5], [.25, .7, -1.5]];
const LOOKS = [
  {shirt:'#2ac8c8', pants:'#2ac8c8', shorts:1, skin:'#e8b890', hair:'#8a5a2a', hairStyle:'sunhat', cap:'#f2e6c4', shoes:'#e8b890', glasses:true},
  {shirt:'#ff8a2a', pants:'#24407a', shorts:1, skin:'#b07a52', hair:'#1a1410', hairStyle:'cap', cap:'#f4f4f2', shoes:'#f4f4f2'},
  {shirt:'#f4f4f2', pants:'#e83a5a', shorts:1, skin:'#f0c8a8', hair:'#c8a060', hairStyle:'pony', shoes:'#f0c8a8', glasses:true},
  {shirt:'#9ae85a', pants:'#2a3a5a', shorts:1, skin:'#6a4430', hair:'#1a1410', hairStyle:'short', shoes:'#2a2a2a', build:.8},
];
const GUARD = {shirt:'#d8382a', pants:'#d8382a', shorts:1, skin:'#c89070', hair:'#2a1e16', hairStyle:'cap', cap:'#f4f4f2', shoes:'#c89070', glasses:true};
let mob = null, folks = [];
function shapes(){
  const out = {}, add = (k, o) => { out[k + 'u'] = figGeo({...o, arms:UP}); out[k + 'a'] = figGeo({...o, arms:WA}); out[k + 'b'] = figGeo({...o, arms:WB}); out[k + 'i'] = figGeo({...o, arms:o === GUARD ? HIPS : IDLE}); };
  LOOKS.forEach((o, i) => add('t' + i, o)); add('g', GUARD); return out;
}
export function buildWaves(){
  folks = []; mob = new Mob(shapes(), 16, W.LG);
  const zones = [];
  for (const [s, sd, kind, n] of SPOTS){
    const face = sd > 0 ? 2.5 : -2.5, list = [];
    if (kind === 'house'){
      const y = groundY(s, sd * X()) + 2.8 + 2.9 + .07, lat = X() - D / 2 - 1.5;
      for (let i = 0; i < n; i++){ const z = (i - (n - 1) / 2) * 3.4 + (rng() - .5) * .6; list.push(mob.add({s:s + z * F(sd), x:sd * lat, y, face, look:'t' + ((i + (s | 0)) % LOOKS.length), sh:'u', col:'#ffffff', done:false, wt:0, ph:rng() * 6})); }
    } else { const x = sd * (gx(s, sd) - .9); list.push(mob.add({s, x, y:groundY(s, sd * gx(s, sd)) + 2.52, face, look:'g', sh:'u', col:'#ffffff', done:false, wt:0, ph:0})); }
    for (const f of list){ f.shape = f.look + 'u'; f.reach = 24 + 3 * Math.max(0, Math.abs(f.x) - 2.5); f.gp = new THREE.Vector3(); worldAt(f.s, f.x, f.y + 1.75, f.gp); folks.push(f); }
    const far = Math.max(...list.map(f => f.reach)), s0 = Math.min(...list.map(f => f.s)) - far, s1 = Math.max(...list.map(f => f.s)) + 2;
    zones.push([s0, s1]);
    addZone({s0, s1, label:'WAVE', sub:'hand up? wave back', color:'#1e6aa8', glow:'#6ac4ff',
      banner:kind === 'house' ? ['TOURISTS UP ON THE DECK.', 'THEY ARE WAVING. PRESS WAVE.'] : ['LIFEGUARD ON THE STAND.', 'GIVE THEM A WAVE. PRESS WAVE.'], use:wave, aim:aimWave});
  }
  return zones;
}
// The one a press reaches: the nearest with a hand still up, from just behind the rider to its reach ahead.
function pick(){ let best = null; for (const f of folks){ if (f.done) continue; const d = f.s - G.ps; if (d < -2 || d > f.reach) continue; if (!best || f.s < best.s) best = f; } return best; }
const aimWave = () => { const f = pick(); return f ? {s:f.s, x:f.x, y:f.y + 1.95} : null; };
function wave(){
  const f = pick(); if (!f) return false;
  f.done = true; f.wt = 2.2; gesture('wave', f.gp, 1.5);
  win('wave', 100, f.look === 'g' ? pickA(['LIFEGUARD WAVED!', 'STAY SAFE OUT THERE!']) : pickA(['WAVE!', 'HEY Y\'ALL!', 'ENJOY THE BEACH!', 'WELCOME BACK!']), '#8fd4ff', f.s, f.x, f.y + 2.4);
  tone(784, .06, 'triangle', 0, .035); tone(1175, .1, 'triangle', 0, .035, .07); return true;
}
export function tickWaves(dt){
  if (!mob) return;
  for (const f of folks){
    if (f.wt > 0) f.wt -= dt;
    f.shape = f.look + (!f.done ? 'u' : f.wt > 0 ? ((G.time * 5 + f.ph) | 0) % 2 ? 'a' : 'b' : 'i');
  }
  mob.update(at, tp, tf, tr, yawOf, G.ps - 40, G.ps + 260);
}
export const waveStat = () => [folks.filter(f => f.done).length, folks.length];
export const wavePeek = () => folks.map(f => ({s:+f.s.toFixed(1), x:+f.x.toFixed(1), reach:Math.round(f.reach), done:f.done}));   // for tests
void lotFrame;
