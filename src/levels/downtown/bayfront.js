// Bayfront Pkwy (Adam: the run club "spilling into the street", the Blue Angels show "on the right for most of it",
// "several in a row", real maneuvers).
// The run club: groups of runners in club shirts heading east with the rider in the bike lane and spilling into the
// right lane. The ones in the lane are obstacles (they run slower than the rider rides, so they come back at you like
// anything else in the road). Some hold a hand up: the action button is WAVE here (Adam, after his first ride: the
// high five was unclear, "maybe it's just a wave... if somebody has a hand up, I wave to them and that counts", from as
// far off as a flag flies), and a press waves to the next one ahead within 24 m, who waves back (points x combo). A
// hand left up costs nothing.
// The Blue Angels: from the start of Bayfront to the bridge the six jets fly a program over the bay on the right, one
// real maneuver after another, the existing ones (entities/jets.js) plus four more flown here: the Sneak Pass, the
// Calypso Pass, the Double Farvel and the Echelon Parade. The stage rides with the rider, moved out over the water by
// W.jetOff. The maneuver's name shows on the small line under the top bar, and each pass is a soft roar (roar() in
// audio.js; Adam wanted "more of a roar... keep the volume low").
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tf, tr, yawOf, worldAt } from '../../world/track.js';
import { launchJets, JET_KIT } from '../../entities/jets.js';
import { tone, roar } from '../../audio.js';
import { gesture } from '../../entities/bike.js';
import { sAt, BAYF } from './route.js';
import { RH } from './street.js';
import { figGeo, Mob, STRIDE } from './people.js';
import { addZone, win } from './action.js';

// ---------------------------------------------------------------- the run club
const CLUB = ['#c8f02a', '#c8f02a', '#c8f02a', '#20b8a8', '#20b8a8', '#f4f4f2', '#ff6a3a', '#2a2a30', '#e83a8a'];
// [stop, runners]: one club out on its long run, in four bunches (Adam found Bayfront "too busy and redundant" and asked
// to keep the run club).
const GROUPS = [[205, 7], [226, 9], [248, 7], [270, 9]];
let mob = null, runners = [], handTex = null, hands = [];
function shapes(){
  const looks = [
    {skin:'#c89070', hair:'#2a1e16', shorts:1, pants:'#1e1e22', shoes:'#f4f4f4'},
    {skin:'#e8c0a0', hair:'#8a5a2a', hairStyle:'bun', shorts:1, pants:'#2a2a3a', shoes:'#e83a8a'},
    {skin:'#6a4430', hairStyle:'cap', cap:'#1e1e22', shorts:1, pants:'#3a3a40', shoes:'#2a8ae8'},
  ];
  const out = {};
  looks.forEach((o, i) => { for (const f of ['A', 'B']){ out['r' + f + i] = figGeo({...o, legs:STRIDE[f], pose:'run' + f}); out['f' + f + i] = figGeo({...o, legs:STRIDE[f], pose:'five' + f}); } });
  return out;
}
// The hand over a runner who wants a five: a yellow palm on a sprite.
function handMat(){
  if (handTex) return handTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffd23a'; g.strokeStyle = '#3a2a10'; g.lineWidth = 3;
  // rounded boxes drawn by hand (older iPhone Safari has no roundRect)
  const rr2 = (x, y, w, h, k) => { g.beginPath(); g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k); g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath(); g.fill(); g.stroke(); };
  const r = (x, y, w, h) => rr2(x, y, w, h, w / 2);
  r(14, 8, 8, 26); r(24, 4, 8, 30); r(34, 6, 8, 28); r(44, 12, 7, 22); rr2(14, 26, 37, 30, 10); g.save(); g.translate(14, 40); g.rotate(-.8); r(-4, -18, 8, 22); g.restore();
  g.fillStyle = '#ffd23a'; g.fillRect(16, 28, 33, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return handTex = new THREE.SpriteMaterial({map:t, depthTest:false, transparent:true});
}
function buildRunners(){
  runners = []; hands = []; mob = new Mob(shapes(), 80, W.LG);
  for (const [k, n] of GROUPS){
    const s0 = sAt(k);
    for (let i = 0; i < n; i++){
      // in the bike lane and the right lane, a couple out on the promenade's edge
      const lane = rng(), x = lane < .45 ? RH + rr(.3, 1.3) : lane < .85 ? rr(1.4, RH - .5) : RH + rr(2.4, 3.6);
      const r = mob.add({s:s0 + rr(-6, 6), x, face:0, shape:'rA0', col:pickA(CLUB), look:i % 3, v:rr(3.0, 3.9), ph:rng(), five:false, done:false, sway:rr(.1, .35)});
      r.x0 = x; runners.push(r);
      if (x < RH){ r.h = {t:'runner', s:r.s, x, w:.62, d:.6, say:pickA([['RUNNER!', 'THE RUN CLUB HAD THE LANE.'], ['RUNNER!', 'SHE WAS ON PACE, TOO.'], ['RUNNER!', 'HE LOST HIS SPLIT.']])}; W.haz.push(r.h); }
    }
    // the ones nearest the road side of each group hold a hand up for a five
    const grp = runners.slice(-n).sort((a, b) => a.x - b.x); grp.slice(0, Math.max(1, Math.round(n * .4))).forEach(r => { r.five = true; const sp = new THREE.Sprite(handMat()); sp.scale.setScalar(.55); sp.renderOrder = 6; W.LG.add(sp); r.sp = sp; hands.push(r); });
  }
}
// The runner a wave reaches: the next one with a hand up, from 1 m behind to 24 m ahead (a flag's reach).
function pickWave(){ let best = null; for (const r of hands){ if (r.done) continue; const d = r.s - G.ps; if (d < -1 || d > 24) continue; if (!best || r.s < best.s) best = r; } return best; }
const aimWave = () => { const r = pickWave(); return r ? {s:r.s, x:r.x, y:2.45} : null; };
function wave(){
  const best = pickWave();
  if (!best) return false;
  best.done = true; best.wt = 1.3; best.gp = worldAt(best.s, best.x, 1.7, new THREE.Vector3()); gesture('wave', best.gp, 1.5);   // the rider waves back
  win('wave', 100, pickA(['WAVE!', 'HEY!', 'NICE PACE!', 'KEEP IT UP!', 'LOOKING STRONG!']), '#8fd4ff', best.s, best.x, 2.5);
  tone(784, .06, 'triangle', 0, .035); tone(1175, .1, 'triangle', 0, .035, .07); return true;
}
function tickRunners(dt){
  if (!mob) return; const play = G.st === 'play';
  for (const r of runners){
    if (play && r.s - G.ps < 220 && r.s - G.ps > -60) r.s += r.v * dt;
    r.ph += dt * r.v * .55; const f = (r.ph % 1) < .5 ? 'A' : 'B';
    if (r.wt > 0) r.wt -= dt;
    const up = r.five && (!r.done || r.wt > 0);                    // a hand up, or waving back for a moment once waved to
    r.shape = (up ? 'f' : 'r') + f + r.look; r.x = r.x0 + Math.sin(r.ph * .5) * r.sway; r.y = Math.abs(Math.sin(r.ph * Math.PI * 2)) * .05;
    if (r.h){ r.h.s = r.s; r.h.x = r.x; }
    if (r.gp && r.wt > -1) worldAt(r.s, r.x, 1.7, r.gp);           // where the rider's wave is aimed, kept on the runner
    if (r.sp){ const wv = r.done ? Math.sin(G.time * 16) * .22 : 0; worldAt(r.s, r.x + wv, 2.25 + Math.sin(G.time * 6 + r.ph) * .06, r.sp.position); r.sp.visible = up && r.s - G.ps < 60 && r.s - G.ps > -3; }
  }
  mob.update(at, tp, tf, tr, yawOf, G.ps - 30, G.ps + 230);
}

// ---------------------------------------------------------------- the Blue Angels over the bay
const { slot, DELTA, sm, shows } = JET_KIT;
const away = (i, t, P) => { P.set(-300 - i * 30, -400, -t * 20); return 0; };
const EXTRA = {
  // the opposing solo comes in from behind the crowd, low and very fast, while everyone is looking the other way
  'SNEAK PASS':{ name:'SNEAK PASS', dur:5, fly(i, t, P){ if (i !== 5) return away(i, t, P); P.set(-8, 9 + .4 * Math.sin(t * 3), 250 - 115 * t); return 0; } },
  // the lead solo inverted right over the opposing solo, canopy to canopy, coming down the show line
  'CALYPSO PASS':{ name:'CALYPSO PASS', dur:6.2, fly(i, t, P){ if (i < 4) return away(i, t, P); P.set(0, 13 + (i === 4 ? 3.4 : 0), -300 + 62 * t); return i === 4 ? Math.PI : 0; } },
  // the Diamond with the Boss and the slot flying upside down
  'DOUBLE FARVEL':{ name:'DOUBLE FARVEL', dur:6.2, fly(i, t, P, H){ if (i > 3) return away(i, t, P); slot((t, P) => { P.set(0, 20, -250 + 52 * t); }, DELTA[i], t, P, H); return i === 0 || i === 3 ? Math.PI : 0; } },
  // all six in right echelon, slow and close along the water
  'ECHELON PARADE':{ name:'ECHELON PARADE', dur:6.4, fly(i, t, P, H){ return slot((t, P) => { P.set(-30, 17, 120 - 46 * t); }, [i * 5.8, -i * .25, i * 5.8], t, P, H); } },
};
const named = n => EXTRA[n] || shows.find(s => s.name === n);
const PROGRAM = ['DELTA FLAT PASS', 'DIAMOND 360', 'SNEAK PASS', 'OPPOSING KNIFE EDGE PASS', 'DOUBLE FARVEL', 'LEFT ECHELON ROLL', 'CALYPSO PASS', 'LINE ABREAST LOOP', 'ECHELON PARADE', 'FLEUR DE LIS', 'DELTA BREAKOUT'];
let prog = 0, gap = 0, showOn = false, J0 = 0, J1 = 0, line = '';
function tickShow(dt){
  const inBay = G.ps > J0 && G.ps < J1 && G.st === 'play';
  if (showOn && G.jetT < 0){ showOn = false; line = ''; gap = prog === 3 ? .6 : 1.6; }
  if (!showOn && G.jetT < 0 && !inBay && W.jetOff){ W.jetOff = 0; }
  if (!inBay || showOn || prog >= PROGRAM.length) return;
  if ((gap -= dt) > 0) return;
  W.jetOff = 50; const sh = named(PROGRAM[prog++]); launchJets(sh); showOn = true; line = 'BLUE ANGELS: ' + sh.name;
  roar(sh.name === 'SNEAK PASS' ? 1.4 : 2);
}

export function buildBayfront(){
  J0 = sAt(BAYF.med0); J1 = sAt(294); prog = 0; gap = 0; showOn = false; line = '';
  buildRunners();
  addZone({s0:sAt(GROUPS[0][0] - 2), s1:sAt(286), label:'WAVE', sub:'hand up? wave back', color:'#1e6aa8', glow:'#6ac4ff', banner:['THE RUN CLUB TAKES BAYFRONT.', 'WAVE TO EVERY RUNNER WITH A HAND UP.'], use:wave, aim:aimWave});
}
export function tickBayfront(dt){ tickRunners(dt); tickShow(dt); }
export const waveStat = () => [hands.filter(r => r.done).length, hands.length];
export const wavePeek = () => hands.map(r => ({s:r.s, x:r.x, done:r.done}));   // for tests
export const showPeek = () => ({prog, showOn, J0, J1, n:PROGRAM.length});
export const showLine = () => line;
void yawOf; void sm;
