// The island's birds and crabs (Adam, Dec 2026):
// - Brown pelicans: lines of them, the way they really fly here, a few flaps then a long glide, follow the leader,
//   either crossing over the road from the Gulf to the sound or gliding past low over the dunes the other way.
//   Scenery: nothing to do but look up.
// - Sandpipers, in the Gulf Islands National Seashore: "small groups of sandpiper birds... fluttering alongside the
//   seashore" that "come fly alongside your bike for a little while": a flock lifts off the beach on the left, keeps
//   pace beside the rider low over the sand, flashing white as it banks, then peels off to the surf. Scenery.
// - Ghost crabs, past the park gate: "small white ghost crabs scamper across the street. Those you can avoid them, but
//   they're a little challenging". A few at a time dart across in sideways bursts, stop dead, sometimes double back,
//   and vanish into a burrow on the far side. A crab is a hazard (a hit costs a tire, and the crab gets away), passed
//   clean it pays a little (h.dodge = 'crab', scored in downtown/action.js like the statues and birds downtown).
// Birds come from downtown/birds.js (the same pelican), drawn here as instances: three draw calls a species.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr } from '../../rng.js';
import { worldAt, place } from '../../world/track.js';
import { Solid } from '../../world/models.js';
import { birdGeo, BIRDS, BIRD_MAT } from '../downtown/birds.js';
import { showBanner } from '../../ui/hud.js';
import { tone } from '../../audio.js';
import { groundY } from './terrain.js';

BIRDS.sandpiper = {body:'#9a9080', belly:'#ffffff', wing:'#4e463c', tip:'#1c1a18', head:'#a89e8c', bill:'#141414', span:1.1, neck:.06, billL:.17, len:.26, sc:1.15};   // over twice life size, like the crabs; dark backs so they read against the sand

// ---------------------------------------------------------------- instanced birds
const _o = new THREE.Object3D(), _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _r = new THREE.Matrix4(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _t = new THREE.Vector3();
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);
class Flock {
  constructor(kind, max){
    const g = birdGeo(kind); this.sc = BIRDS[kind].sc; this.n = 0;
    this.body = new THREE.InstancedMesh(g.body, BIRD_MAT, max); this.wr = new THREE.InstancedMesh(g.wing, BIRD_MAT, max); this.wl = new THREE.InstancedMesh(g.wing, BIRD_MAT, max);
    for (const m of [this.body, this.wr, this.wl]){ m.count = 0; m.frustumCulled = false; m.castShadow = true; W.LG.add(m); }
  }
  begin(){ this.n = 0; }
  // a bird at p, heading to `to`, rolled by bank, wings at beat (-1..1) and sweep (0 open .. 1 folded)
  add(p, to, bank, beat, sweep = 0, k = 1){
    _o.position.copy(p); _o.rotation.set(0, 0, 0); _o.lookAt(to); _o.rotateZ(bank); _s.setScalar(this.sc * k);
    _m.compose(_o.position, _o.quaternion, _s); const i = this.n++; this.body.setMatrixAt(i, _m);
    const a = beat * .7 + sweep * .1;
    _r.makeRotationFromEuler(_e.set(0, -sweep * 1.25, a)); _w.makeTranslation(.1, .03, 0).multiply(_r); this.wr.setMatrixAt(i, _w.premultiply(_m));
    _r.makeRotationFromEuler(_e.set(0, sweep * 1.25, -a)); _w.makeTranslation(-.1, .03, 0).multiply(_r).multiply(FLIP); this.wl.setMatrixAt(i, _w.premultiply(_m));
  }
  end(){ for (const m of [this.body, this.wr, this.wl]){ m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; } }
}

// ---------------------------------------------------------------- pelicans
// [s, birds, mode]: 'across' = a line crossing over the road from the Gulf (left) to the sound, passing over just ahead
// of the rider; 'past' = a line gliding the other way low over the dunes on the Gulf side.
export const PELICANS = [[130, 5, 'across'], [610, 4, 'past'], [1060, 6, 'across'], [1560, 5, 'past'], [2110, 6, 'across'], [2470, 4, 'past'], [2720, 7, 'across']];
let pels = null, pelGroups = [];
const flapAt = (t, i) => { const u = (t - i * .28) % 3.6; return u < 1.1 ? [Math.sin(u * 2 * Math.PI * 2.4), 0] : [.12 + Math.sin(u * 1.3) * .04, 0]; };   // a few beats, then a long glide
function tickPelicans(dt){
  pels.begin();
  for (const g of pelGroups){
    const d = g.s - G.ps;
    if (!g.on && d < (g.mode === 'across' ? 62 : 150) && d > 0 && G.st !== 'title') { g.on = true; g.t = 0; }
    if (!g.on) continue; g.t += dt; if (g.t > 14){ g.on = false; g.s = -1e9; continue; }
    for (let i = 0; i < g.n; i++){
      const t = g.t - i * .45;   // follow the leader: each one a little behind on the same line
      if (g.mode === 'across'){
        const x = -44 + t * 10.5, s = g.s + 30 + i * .9, y = 10 + i * .35 + Math.sin(t * .6 + i) * .3;
        worldAt(s, x, y, _v); worldAt(s - .1, x + 1, y, _t);
      } else {
        const s = g.s + 40 - t * 10, x = -(W.rh + 14 + i * .6), y = groundY(s, x) + 4.2 + Math.sin(t * .5 + i) * .4;
        worldAt(s, x, y, _v); worldAt(s - 1, x, y, _t);
      }
      const [b, sw] = flapAt(Math.max(0, t), i); pels.add(_v, _t, 0, b, sw);
    }
  }
  pels.end();
}

// ---------------------------------------------------------------- sandpipers
// [s]: where a flock lifts off; it flies beside the rider for about six seconds.
export const PIPERS = [1530, 2060, 2300, 2600, 3000];
let pipers = null, flocks = [];
function buildPipers(){
  pipers = new Flock('sandpiper', 16); flocks = [];
  for (const s of PIPERS){ const birds = []; for (let i = 0; i < 12 + (rng() * 4 | 0); i++) birds.push({ds:rr(-2.4, 2.4), dx:rr(-1.7, 1.7), dy:rr(-.45, .5), ph:rr(0, 6), w:rr(.8, 1.3)}); flocks.push({s, birds, on:false, t:0, done:false}); }
}
const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
function tickPipers(dt){
  pipers.begin();
  for (const f of flocks){
    if (f.done) continue;
    if (!f.on){ if (G.st === 'play' && f.s - G.ps < 30 && f.s - G.ps > -5){ f.on = true; f.t = 0; f.s0 = f.s; } else continue; }
    f.t += dt; const t = f.t; if (t > 10){ f.done = true; continue; }
    // in from the beach (0-1.4 s), beside the rider (to 7 s), off to the surf (7-10 s)
    const come = smooth(t / 1.4), go = smooth((t - 7) / 3), bank = Math.sin(t * 2.1) * .95 + Math.sin(t * 5.3) * .2;
    const sB = G.ps + 10 + Math.sin(t * .8) * 2, xB = -3.4 + Math.sin(t * .55) * 1.2;   // just ahead and to the left, over the Gulf-side lane, where even a phone's narrow view has them
    const sA = f.s0 + 34, xA = -(W.rh + 20);
    const sc = sA + (sB - sA) * come + go * 26, xc = xA + (xB - xA) * come - go * 26;
    if (Math.random() < dt * 3 && t > 1 && t < 8) tone(rr(3800, 4600), .035, 'sine', rr(3200, 3600), .006);
    for (const b of f.birds){
      const s = sc + b.ds + Math.sin(t * 1.7 + b.ph) * .6, x = xc + b.dx + Math.sin(t * 2.3 + b.ph) * .4, y = Math.max(groundY(s, x) + .5, 1.1 + b.dy * .6 + Math.sin(t * 3 + b.ph) * .2 - go * .4 + (1 - come) * 1.5);   // low, below the eye, so the camera sees their backs and wings, not their edges
      worldAt(s, x, y, _v); worldAt(s - 1, x - (go - (1 - come)) * .8, y, _t);
      pipers.add(_v, _t, bank, Math.sin(G.time * 26 * b.w + b.ph), 0);
    }
  }
  pipers.end();
}

// ---------------------------------------------------------------- ghost crabs
function crabGeo(step){
  const S = new Solid(), shell = '#eee6d2', leg = '#e4d8bc', dk = '#141414';
  S.ball(shell, .16, .065, .13, 0, .1, 0, 10, 5); S.ball('#d8ccb0', .15, .03, .12, 0, .06, 0, 10, 3);   // carapace, its pale underside
  S.box('#e0d4b8', .2, .01, .02, 0, .145, -.07);
  for (const sx of [-1, 1]){
    // eyestalks with the big dark club eyes ghost crabs are known for
    S.cyl(leg, .014, .012, [sx * .05, .12, -.1], [sx * .065, .2, -.115], 5); S.ball(dk, .026, .045, .026, sx * .066, .22, -.117, 6, 3);
    // claws: the right one bigger
    const big = sx > 0 ? 1.35 : 1; S.cyl(leg, .022, .02, [sx * .07, .08, -.1], [sx * .13, .1, -.2], 5); S.ball(shell, .045 * big, .032 * big, .06 * big, sx * .14, .1, -.24, 6, 3); S.ball('#c8bca0', .02, .015, .035, sx * .155, .085, -.28, 5, 2);
    // four walking legs, two segments each; the two frames swap which pairs are up
    for (let i = 0; i < 4; i++){
      const z = -.06 + i * .05, up = (i + (sx > 0 ? 1 : 0) + step) % 2, kz = z * 1.4 + (up ? .03 : -.02), tz = z * 1.8 + (up ? .05 : -.04);
      S.cyl(leg, .016, .014, [sx * .13, .09, z], [sx * .27, .17 + up * .04, kz], 4); S.cyl(leg, .014, .006, [sx * .27, .17 + up * .04, kz], [sx * .37, up * .05, tz], 4);
    }
  }
  return S.geometry();
}
// [s, crabs]: groups along the seashore (none where the debris trucks drive at the rider)
export const CRABS = [[1512, 2], [1600, 1], [1662, 3], [1975, 2], [2045, 2], [2232, 3], [2385, 2], [2522, 3], [2650, 2], [3015, 3], [3140, 2], [3262, 3]];
export const crabSpan = ([s]) => [s - 30, s + 8];
let crabs = [], CG = null, shGeo = null, shMat = null, crabTold = false;
function buildCrabs(){
  crabs = []; crabTold = false; CG = CG || [crabGeo(0), crabGeo(1)];
  shGeo = shGeo || new THREE.CircleGeometry(.48, 14); shMat = shMat || new THREE.MeshBasicMaterial({color:'#000000', transparent:true, opacity:.38, depthWrite:false});
  for (const [s0, n] of CRABS){
    const wake = rr(24, 31), side0 = rng() < .5 ? -1 : 1;
    for (let i = 0; i < n; i++){
      const side = i === 2 ? -side0 : side0, x0 = side * (W.rh + rr(.6, 1.8)), plan = []; let x = x0, k = 0, back = false;
      // bursts of sideways running and dead stops until it is across; now and then a burst back the way it came
      while (Math.abs(x) < W.rh + 1.8 || Math.sign(x) === side){ const run = rr(.28, .6), v = rr(3.6, 5.6); let dir = -side; if (!back && k > 1 && rng() < .3){ back = true; dir = side; } plan.push([run, dir * v], [rr(.12, .5), 0]); x += dir * v * run; if (++k > 30) break; }
      const m = new THREE.Mesh(CG[0], BIRD_MAT); m.castShadow = true; m.visible = false; m.scale.setScalar(1.9); W.LG.add(m);   // about twice life size, or at the game's resolution they are a few pixels
      const sh = new THREE.Mesh(shGeo, shMat); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 2; sh.visible = false; W.LG.add(sh);
      const h = {t:'crab', s:s0, x:99, w:.8, d:.6, dodge:'crab', live:false, say:[['GHOST CRAB!', 'IT GOT AWAY. YOUR TIRE DID NOT.'], ['GHOST CRAB!', 'FAST LITTLE THING.']][i % 2]};
      W.haz.push(h);
      crabs.push({s:s0 + (i - (n - 1) / 2) * rr(1.4, 2.4), x:x0, x0, side, plan, wake:wake - i * rr(.5, 2.5), delay:i * rr(.1, .35), m, sh, h, st:'wait', t:0, gone:false});
    }
  }
}
function tickCrabs(dt){
  const play = G.st === 'play';
  for (const c of crabs){
    const d = c.s - G.ps;
    if (c.st === 'wait' && play && d < c.wake && d > 0){ c.st = 'run'; c.t = -c.delay; if (!crabTold){ crabTold = true; showBanner(['GHOST CRABS!', 'THEY DART ACROSS. DODGE THEM.'], '#ffd23a', 2.6); } }
    let moving = false;
    if (c.st === 'run' && play){
      c.t += dt;
      if (c.h.hit && !c.flee){ c.flee = Math.sign(c.x - G.px) || 1; }
      if (c.flee){ c.x += c.flee * 7 * dt; moving = true; }
      else if (c.t > 0){ let u = c.t; for (const [dur, v] of c.plan){ if (u < dur){ c.x += v * dt; moving = !!v; break; } u -= dur; } }
      if (Math.abs(c.x) > W.rh + 2 && (c.flee || Math.sign(c.x) === -c.side)) c.gone = true;   // down its burrow
    }
    const show = !c.gone && d < 70 && d > -8;
    c.m.visible = c.sh.visible = show; c.h.x = show && Math.abs(c.x) < W.rh + .3 && c.st === 'run' ? c.x : 99; c.h.s = c.s; c.h.live = c.h.x !== 99;
    if (!show) continue;
    const gy = groundY(c.s, c.x);
    place(c.m, c.s, c.x, gy + (moving ? Math.abs(Math.sin(G.time * 40)) * .02 : 0), Math.PI + Math.sin(c.s * 7.1) * .25);
    c.m.geometry = CG[moving ? (G.time * 22 | 0) % 2 : 0];
    worldAt(c.s, c.x, gy + .03, c.sh.position);
  }
}

export function buildWildlife(){
  pels = new Flock('pelican', 12); pelGroups = PELICANS.map(([s, n, mode]) => ({s, n, mode, on:false, t:0}));
  buildPipers(); buildCrabs();
}
export function tickWildlife(dt){ tickPelicans(dt); tickPipers(dt); tickCrabs(dt); }
export const crabPeek = () => crabs.map(c => ({s:+c.s.toFixed(1), x:+c.x.toFixed(2), st:c.st, gone:c.gone}));   // for tests
export const crabStat = () => { const all = W.haz.filter(h => h.dodge === 'crab' && !h.skip); return [all.filter(h => h.passed && !h.hit).length, all.length]; };
export const birdPeek = () => ({pipers:pipers ? {n:pipers.n, flocks:flocks.map(f => ({s:f.s, on:f.on, t:+f.t.toFixed(1), done:f.done}))} : null, pelicans:pels ? pels.n : 0});   // for tests
