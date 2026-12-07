// Debris removal trucks as obstacles (model: entities/trucks.js). Three behaviors:
//   load      level.trucks: [{t:'load', at:.4, side:1}]   parked in the lane at the curb, claw loading, coned off.
//             A normal static hazard (t:'grapple' in W.haz); piles on that curb and hazards beside it are dropped.
//   oncoming  level.trucks: [{t:'oncoming', at:.5}]       appears far ahead when you reach `at` and drives at you
//             down the left lane. Keep right.
//   chaser    the claw-truck rush event (game/events.js): follows behind you while the event runs, then
//             pulls out and passes on the left. It never rear-ends you (it honks and waits), but you can
//             steer into its side.
// `at` is a fraction of the street length. Trucks use no level rng, so adding one doesn't reshuffle a street.
import { W, G } from '../state.js';
import { place } from '../world/track.js';
import { put } from '../render/batch.js';
import { frame } from '../world/track.js';
import { cone, workSign } from '../world/roadkit.js';
import { makeGrappleTruck, makeDebrisTrailer, TRAILER_GAP, FRONT, BACK, WIDTH } from '../entities/trucks.js';
import { showBanner } from '../ui/hud.js';
import { tone } from '../audio.js';
import { crash } from './flow.js';

export function horn(vol = .05){ tone(233, .55, 'sawtooth', 0, vol); tone(277, .55, 'sawtooth', 0, vol); }

function makeRig(dir){
  const truck = makeGrappleTruck(), trailer = makeDebrisTrailer(); W.LG.add(truck, trailer);
  const sh = !!W.level.shadows; for (const g of [truck, trailer]) g.traverse(o => { if (o.isMesh && !o.userData.noShadow) o.castShadow = o.receiveShadow = sh; });
  return { truck, trailer, dir, s:0, x:0, v:0 };
}
// Truck and trailer are placed separately so the trailer tracks the street behind the truck.
function placeRig(r, bounce = 0){
  const face = r.dir > 0 ? 0 : Math.PI;
  place(r.truck, r.s, r.x, bounce, face); place(r.trailer, r.s - r.dir * TRAILER_GAP, r.x, bounce * .6, face);
}
// Moving trucks hold the left lane, hard against the left edge. On streets that have them, level.js keeps
// solid hazards out of that lane (truckLaneEdge), so the trucks never have to swerve: going around
// something in your lane means borrowing theirs.
const lane = () => -(W.rh - WIDTH / 2 - .45);
const hasMovers = L => (L.events || []).some(e => e.t === 'claw') || (L.trucks || []).some(d => d.t === 'oncoming');
// Left limit (x) for solid hazards on this street, or null if no trucks drive it.
export const truckLaneEdge = () => hasMovers(W.level) ? lane() + WIDTH / 2 + .35 : null;

// Called from buildLevel before piles and hazards are generated (static cones go through put()).
export function setupTrucks(){
  const L = W.level, len = W.T.len, rh = W.rh; W.trucks = []; W.truckZones = [];
  for (const d of L.trucks || []){
    if (d.t === 'load'){
      const side = d.side || 1, r = makeRig(1); r.mode = 'load'; r.side = side; r.s = d.at * len; r.x = side * (rh - WIDTH / 2 - .15); r.ph = d.at * 40;
      placeRig(r); W.trucks.push(r);
      const s0 = r.s - BACK, s1 = r.s + FRONT, inX = r.x - side * (WIDTH / 2 + .55);
      W.truckZones.push({ s0:s0 - 9, s1:s1 + 7, side });
      W.haz.push({ t:'grapple', s:(s0 + s1) / 2, x:r.x, w:WIDTH, d:s1 - s0, truck:r });
      // cone taper behind, a line of cones along the lane side, and a work sign for riders coming up on it
      for (let i = 0; i < 4; i++){ frame(s0 - 2 - i * 2.2, r.x - side * (WIDTH / 2 + .55) * (1 - i / 4) + side * (WIDTH / 2) * (i / 4)); cone(0, 0); }
      for (let s = s0 + 1; s < s1 + 2; s += 3.4){ frame(s, inX); cone(0, 0); }
      frame(s1 + 1.6, r.x); cone(0, 0); frame(s0 - 14, side * (rh + .9)); workSign(side);
      // what's left of the pile it is working: already flagged (the flag is still standing), so it never reads as a call to make
      frame(r.s - 4.15, side * (rh + 1.9));
      put('cyl', '#3a3a2e', 0, .01, 0, 1.2, .02, 1.5); for (let i = 0; i < 4; i++){ put('cyl', '#5e3c22', (i - 1.5) * .3, .12 + i * .05, 0, .06, 1.8, .06, Math.PI / 2, i * .7, 0); put('ico', ['#2e5e2a', '#3f7a33'][i % 2], (i - 1.5) * .4, .3, (i % 2 - .5) * 1.2, .5, .28, .5); }
      put('cyl', '#f2f2ec', -side * .9, .9, 1.5, .03, 1.8, .03); put('box', '#3ccf4e', -side * .9, 1.55, 1.85, .03, .5, .7);
    } else if (d.t === 'oncoming') W.trucks.push({ mode:'wait', at:d.at * len });
  }
}
// level.js asks before keeping a generated pile or hazard.
export function truckBlocks(s, side, pad = 0){ for (const z of W.truckZones || []) if (s > z.s0 - pad && s < z.s1 + pad && (!side || side === z.side)) return true; return false; }

// The claw-truck rush: a truck pulls in behind you (once any oncoming truck has gone by).
export function spawnChaser(){ W.trucks.push({ mode:'pending' }); }

function remove(r){ W.LG.remove(r.truck, r.trailer); r.dead = true; }

export function tickTrucks(dt){
  const time = G.time, play = G.st === 'play', len = W.T.len;
  for (const r of W.trucks || []){
    if (r.dead) continue;
    if (r.mode === 'load'){
      r.truck.userData.pose(time + r.ph, r.side);
      if (play && !r.warned && r.s - BACK - G.ps < 48 && r.s > G.ps){ r.warned = true; showBanner(['DEBRIS CREW LOADING AHEAD.', 'GO AROUND THE CONES.'], '#ffb020', 2.6); }
      continue;
    }
    if (!play) continue;
    if (r.mode === 'pending'){
      if (W.trucks.some(o => !o.dead && o.mode === 'oncoming')) continue;
      Object.assign(r, makeRig(1), { mode:'follow', s:Math.max(FRONT, G.ps - 46), x:lane(), v:G.pv, honk:1.2 });
    }
    if (r.mode === 'wait'){
      if (G.ps < r.at || W.trucks.some(o => !o.dead && (o.mode === 'pending' || o.mode === 'follow' || o.mode === 'pass'))) continue;   // one moving truck at a time
      const m = makeRig(-1); Object.assign(r, m, { mode:'oncoming', s:Math.min(len - 4, G.ps + 165), x:lane(), v:8.5 });
      showBanner(['DEBRIS TRUCK COMING!', 'KEEP RIGHT.'], '#ffb020', 2.8); horn();
    }
    let front, back;   // extent along the street, in s
    if (r.mode === 'oncoming'){
      r.s -= r.v * dt; front = r.s - FRONT; back = r.s + BACK;
      if (!r.honked && front - G.ps < 45){ r.honked = true; horn(.06); }
      if (back < G.ps - 30){ remove(r); continue; }
      if (G.inv <= 0 && G.ps > front - .7 && G.ps < back + .7 && Math.abs(G.px - r.x) < WIDTH / 2 + .35){ crash({ t:'grapple' }); if (G.st !== 'play') return; }
    } else {
      // follow: hold ~12 m off your back wheel. pass: once the rush is over, go by on the left.
      if (r.mode === 'follow' && !(G.ev && G.ev.t === 'claw')){ r.mode = 'pass'; showBanner(['CLAW TRUCK PASSING', 'ON YOUR LEFT. KEEP RIGHT.'], '#ffb020', 2.6); horn(); }
      const inLane = Math.abs(G.px - r.x) < WIDTH / 2 + .9, gap = G.ps - (r.s + FRONT);
      let tv;
      if (r.mode === 'follow') tv = G.pv + (gap - 12) * 1.2;
      else { tv = gap < -BACK - FRONT - 20 ? 24 : Math.max(G.pv + 5.5, W.level.speed * 1.35); if (inLane && gap > 0) tv = Math.min(tv, G.pv + (gap - 3.5) * 1.5); }
      tv = Math.max(0, Math.min(24, tv)); r.v += (tv - r.v) * Math.min(1, 3 * dt); r.s += r.v * dt;
      r.honk -= dt; if (r.honk <= 0 && (r.mode === 'follow' ? gap < 20 : inLane && gap > 0 && gap < 9)){ r.honk = r.mode === 'follow' ? 6 : 1.6; horn(.04); if (r.mode === 'pass') showBanner(['HONK! MOVE RIGHT.', 'LET THE CLAW TRUCK BY.'], '#ffb020', 1.6); }
      front = r.s + FRONT; back = r.s - BACK;
      if (back > G.ps + 110 || front > len - 6){ remove(r); continue; }
      // never a rear-end: only counts once its nose is past your back wheel
      if (G.inv <= 0 && G.ps < front - 1 && G.ps > back - .7 && Math.abs(G.px - r.x) < WIDTH / 2 + .35){ crash({ t:'grapple' }); if (G.st !== 'play') return; }
    }
    placeRig(r, Math.sin(time * 9 + r.s) * .012);
  }
}
