// Bayfront Pkwy (Adam: the run club "spilling into the street", the Blue Angels show "on the right for most of it",
// "several in a row", real maneuvers).
// The run club: groups of runners in club shirts heading east with the rider in the bike lane and spilling into the
// right lane. The ones in the lane are obstacles (they run slower than the rider rides, so they come back at you like
// anything else in the road). Some hold a hand up: the action button is HIGH FIVE here, and a press while one is
// alongside lands it (points x combo). A hand left hanging costs nothing.
// The Blue Angels: from the start of Bayfront to the bridge the six jets fly a program over the bay on the right, one
// real maneuver after another, the existing ones (entities/jets.js) plus four more flown here: the Sneak Pass, the
// Calypso Pass, the Double Farvel and the Echelon Parade. The stage rides with the rider, moved out over the water by
// W.jetOff. The maneuver's name shows on the small line under the top bar.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tf, tr, yawOf, worldAt } from '../../world/track.js';
import { launchJets, JET_KIT } from '../../entities/jets.js';
import { tone, noise } from '../../audio.js';
import { sAt } from './route.js';
import { RH } from './street.js';
import { figGeo, Mob, STRIDE } from './people.js';
import { addZone, win } from './action.js';

// ---------------------------------------------------------------- the run club
const CLUB = ['#c8f02a', '#c8f02a', '#c8f02a', '#20b8a8', '#20b8a8', '#f4f4f2', '#ff6a3a', '#2a2a30', '#e83a8a'];
const GROUPS = [[200.5, 5], [207, 7], [214.5, 4], [221, 6], [229, 8], [237.5, 5], [251, 6], [258.5, 7], [266, 4], [272.5, 6], [279, 5]];   // [stop, runners]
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
function highFive(){
  let best = null;
  for (const r of hands){ if (r.done) continue; const d = r.s - G.ps, dx = Math.abs(r.x - G.px); if (d < -1.6 || d > 3.6 || dx > 2.5) continue; if (!best || Math.abs(d) < Math.abs(best.s - G.ps)) best = r; }
  if (!best) return false;
  best.done = true; best.sp.visible = false; win('five', 100, pickA(['HIGH FIVE!', 'UP TOP!', 'NICE PACE!', 'KEEP IT UP!']), '#ffd23a', best.s, best.x, 2.3);
  noise(.07, .12, 4200); tone(1568, .05, 'square', 0, .03); return true;
}
function tickRunners(dt){
  if (!mob) return; const play = G.st === 'play';
  for (const r of runners){
    if (play && r.s - G.ps < 220 && r.s - G.ps > -60) r.s += r.v * dt;
    r.ph += dt * r.v * .55; const f = (r.ph % 1) < .5 ? 'A' : 'B';
    r.shape = (r.five && !r.done ? 'f' : 'r') + f + r.look; r.x = r.x0 + Math.sin(r.ph * .5) * r.sway; r.y = Math.abs(Math.sin(r.ph * Math.PI * 2)) * .05;
    if (r.h){ r.h.s = r.s; r.h.x = r.x; }
    if (r.sp){ worldAt(r.s, r.x, 2.25 + Math.sin(G.time * 6 + r.ph) * .06, r.sp.position); r.sp.visible = !r.done && r.s - G.ps < 60 && r.s - G.ps > -3; }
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
  noise(sh.name === 'SNEAK PASS' ? 1.6 : 2.6, sh.name === 'SNEAK PASS' ? .14 : .08, 2800);
}

export function buildBayfront(){
  J0 = sAt(197.5); J1 = sAt(294); prog = 0; gap = 0; showOn = false; line = '';
  buildRunners();
  addZone({s0:sAt(199), s1:sAt(286), label:'HIGH FIVE', sub:'a hand up? slap it', color:'#1e6aa8', banner:['THE RUN CLUB TAKES BAYFRONT.', 'HIGH-FIVE THE ONES WITH A HAND UP.'], use:highFive});
}
export function tickBayfront(dt){ tickRunners(dt); tickShow(dt); }
export const fiveStat = () => [hands.filter(r => r.done).length, hands.length];
export const fivePeek = () => hands.map(r => ({s:r.s, x:r.x, done:r.done}));   // for tests
export const showPeek = () => ({prog, showOn, J0, J1, n:PROGRAM.length});
export const showLine = () => line;
void yawOf; void sm;
