// Birds from Main St to the bay (Adam: "dodging osprey birds, herons, and other pelicans that are swooping over the
// parkway towards the water, diving in to catch fish", and "an osprey drops a fish to pick up"). After his first ride
// Bayfront was "too busy and redundant", so the divers stop at the bay and Bayfront keeps only the run club, the jets and
// a couple of pelicans plunging far out on the water.
// - Divers: a brown pelican, a great blue heron or a laughing gull comes off the bluff on the left, aims at where the
//   rider is about 50 m out and glides down across the road toward the water; its shadow on the road marks the spot.
//   Their place is a function of the rider's distance (like everything that moves on this street), so a bird is always
//   where it was seen heading and a rider who moves over a lane is clear. Passed clean: points (h.dodge = 'bird').
// - The osprey comes in over the bay with a fish, loses it over the road, and the fish flops where it lands: ride over
//   it for a bonus (no penalty for missing it).
// - Gulls loafing on the plaza take off as the rider comes; pelicans plunge into the bay off Bayfront (scenery).
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rr, pickA } from '../../rng.js';
import { worldAt } from '../../world/track.js';
import { Solid } from '../../world/models.js';
import { showBanner } from '../../ui/hud.js';
import { tone, noise } from '../../audio.js';
import { sAt, BAYF } from './route.js';
import { RH } from './street.js';
import { win } from './action.js';

const SP = {
  pelican:{body:'#8a8478', belly:'#a29c8e', wing:'#6e685e', tip:'#2e2a26', head:'#f2ecd8', neck:'#5a4030', bill:'#c8a050', span:2.3, neck:.36, billL:.46, len:.5, pouch:1, sc:1.25},
  heron:{body:'#7a8a9c', belly:'#a4acb8', wing:'#6a7a8e', tip:'#262c38', head:'#f2f2ee', neck:'#8a96a4', bill:'#d8b040', span:2.0, neck:.34, billL:.2, len:.42, legs:'#a89a6a', sc:1.2},
  gull:{body:'#f4f4f2', belly:'#ffffff', wing:'#a4aab2', tip:'#18181a', head:'#202022', neck:'#f4f4f2', bill:'#b82a22', span:1.1, neck:.08, billL:.07, len:.26, sc:1.15},
  osprey:{body:'#ece8e0', belly:'#f8f6f0', wing:'#4a3a2c', tip:'#2a221a', head:'#f4f2ec', neck:'#ece8e0', bill:'#2a2a2a', span:1.75, neck:.1, billL:.08, len:.34, sc:1.3},
};
const GEO = {}, MAT = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide});
// Head toward +z (so Object3D.lookAt points it along its path), wings separate so they can beat.
function geos(k){
  if (GEO[k]) return GEO[k]; const o = SP[k], B = new Solid(), L = o.len;
  B.ball(o.body, .15, .14, L, 0, 0, 0, 10, 6); B.ball(o.belly, .13, .1, L * .8, 0, -.05, .02, 8, 4);
  B.quad([-.13, .02, -L * .9], [.13, .02, -L * .9], [.09, .0, -L * 1.45], [-.09, .0, -L * 1.45], o.wing);                       // tail
  const n0 = [0, .06, L * .8], n1 = [0, .1 + o.neck * .3, L * .8 + o.neck]; B.cyl(o.neck, .07, .06, n0, n1, 8);
  B.ball(o.head, .08, .085, .1, n1[0], n1[1] + .02, n1[2] + .03, 8, 5); B.box('#141414', .17, .02, .02, n1[0], n1[1] + .045, n1[2] + .07);
  B.cyl(o.bill, .03, .012, [0, n1[1], n1[2] + .1], [0, n1[1] - .03, n1[2] + .1 + o.billL], 6);
  if (o.pouch) B.ball('#b89a5a', .035, .045, o.billL * .42, 0, n1[1] - .06, n1[2] + .1 + o.billL * .45, 6, 3);
  if (o.legs) for (const sx of [-.04, .04]) B.cyl(o.legs, .012, .01, [sx, -.1, -L * .5], [sx, -.08, -L * 1.6], 4);
  const Wg = new Solid(), s = o.span / 2;
  Wg.quad([0, 0, .14], [s * .45, .02, .12], [s * .45, .02, -.16], [0, 0, -.2], o.wing); Wg.quad([s * .45, .02, .12], [s * .92, -.02, .02], [s * .92, -.02, -.12], [s * .45, .02, -.16], o.wing);
  Wg.tri([s * .92, -.02, .02], [s, -.03, -.08], [s * .92, -.02, -.12], o.tip); Wg.quad([s * .7, -.005, .06], [s * .92, -.015, .02], [s * .92, -.015, -.12], [s * .7, -.005, -.14], o.tip);
  return GEO[k] = {body:B.geometry(), wing:Wg.geometry()};
}
function bird(k){
  const G0 = geos(k), g = new THREE.Group(), body = new THREE.Mesh(G0.body, MAT); body.castShadow = true; g.add(body);
  const wr = new THREE.Mesh(G0.wing, MAT), wl = new THREE.Mesh(G0.wing, MAT); wr.position.set(.1, .03, 0); wl.position.set(-.1, .03, 0); wl.scale.x = -1; wr.castShadow = wl.castShadow = true; g.add(wr, wl);
  g.scale.setScalar(SP[k].sc); g.userData = {wr, wl}; return g;
}
// wing pose: beat (-1..1 up/down), sweep (0 open .. 1 folded back along the body)
function wings(b, beat, sweep = 0){ const {wr, wl} = b.userData; wr.rotation.set(0, -sweep * 1.25, beat * .7 + sweep * .1); wl.rotation.set(0, sweep * 1.25, -(beat * .7 + sweep * .1)); }
function fishGeo(){
  const S = new Solid(); S.ball('#b8c2ca', .07, .08, .2, 0, 0, 0, 8, 5); S.ball('#5a6a78', .05, .04, .17, 0, .045, 0, 6, 3);
  S.tri([0, 0, -.18], [0, .08, -.3], [0, -.08, -.3], '#8a98a4'); S.box('#141414', .15, .02, .02, 0, .02, .13); return S.geometry();
}

// ---------------------------------------------------------------- the divers
// [stop, kind]: between Main St and the bay.
const DIVERS = [[105.6, 'pelican'], [111.6, 'gull'], [117.6, 'heron'], [123.2, 'pelican'], [130.4, 'gull']];
const SAY = {pelican:['PELICAN DIVE!', 'IT WAS AIMING FOR A FISH.'], heron:['GREAT BLUE HERON!', 'IT HAS THE RIGHT OF WAY.'], gull:['SEAGULL!', 'IT WANTED YOUR SNACK.']};
let divers = [], osprey = null, gulls = [], plungers = [], shadowGeo = null, shadowMat = null, splashGeo = null, splashMat = null, told = false;
const LEAD = 52;                                       // the bird sets off when the rider is this far from its spot
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const bez = (A, C, B, t, out) => out.set((1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1], (1 - t) ** 2 * A[2] + 2 * (1 - t) * t * C[2] + t * t * B[2]);
// a point on a diver's path at phase p (0 = setting off, 1 = over its spot, 1..2 = climbing out over the water), as [s, x, y]
function divePt(d, p, out){
  const sc = d.s, xc = d.xc;
  if (p <= 1) return bez([sc + 16, -30, 17], [sc + 5, xc - 7, 5.5], [sc, xc, 1.25], p, out);
  return bez([sc, xc, 1.25], [sc - 5, xc + 8, 1.6], [sc - 14, xc + 34, 9], p - 1, out);
}
function buildDivers(){
  for (const [k, kind] of DIVERS){
    const s = sAt(k), b = bird(kind); b.visible = false; W.LG.add(b);
    const sh = new THREE.Mesh(shadowGeo, shadowMat.clone()); sh.rotation.x = -Math.PI / 2; sh.visible = false; sh.renderOrder = 2; W.LG.add(sh);
    const h = {t:'bird', s, x:99, w:1.3, d:1.0, dodge:'bird', live:false, say:SAY[kind]}; W.haz.push(h);
    divers.push({s, kind, b, sh, h, xc:null, t2:0, k});
  }
}
function tickDivers(dt){
  for (const d of divers){
    const dist = d.s - G.ps;
    if (dist > LEAD || d.t2 > 2.2){ d.b.visible = d.sh.visible = false; d.h.x = 99; d.h.live = false; continue; }
    if (d.xc === null){ d.xc = Math.max(-3.3, Math.min(3.3, G.px)); if (!told && G.st === 'play'){ told = true; showBanner(['BIRDS DIVING FOR THE BAY.', 'WATCH FOR THEIR SHADOWS.'], '#ffd23a', 3); } }
    let p; if (dist > 0) p = 1 - dist / LEAD; else { d.t2 += dt; p = 1 + Math.min(1, d.t2 / 1.6); }
    const P0 = divePt(d, p, _a), P1 = divePt(d, Math.min(2, p + .02), _b);
    worldAt(P0.x, P0.y, P0.z, _c); d.b.position.copy(_c); worldAt(P1.x, P1.y, P1.z, _c); if (_c.distanceToSquared(d.b.position) > 1e-6) d.b.lookAt(_c);
    d.b.visible = true; const low = p > .8 && p < 1.15;
    wings(d.b, p < .55 ? Math.sin(G.time * 9) : p < 1.05 ? .15 : Math.sin(G.time * 11), p < .55 ? 0 : p < 1.02 ? .45 : 0);
    // the shadow on the road, darker and tighter as the bird comes down
    const k2 = Math.min(1, p); worldAt(d.s, d.xc, .03, d.sh.position); d.sh.visible = p < 1.05; d.sh.scale.setScalar(.6 + 1.6 * (1 - k2)); d.sh.material.opacity = .15 + .45 * k2;
    d.h.live = low && Math.abs(dist) < 1.6; d.h.x = d.h.live ? d.xc : 99;
    if (p > .97 && !d.whoosh && G.st === 'play'){ d.whoosh = true; noise(.35, .05, 900); }
  }
}

// ---------------------------------------------------------------- the osprey and its fish
const FISH = {k:133.4, x:-1.1};
function buildOsprey(){
  const b = bird('osprey'); b.visible = false; W.LG.add(b);
  const f = new THREE.Mesh(fishGeo(), MAT); f.scale.setScalar(1.6); f.castShadow = true; f.visible = false; W.LG.add(f);
  osprey = {b, f, s:sAt(FISH.k), x:FISH.x, st:0, fy:0, vy:0, got:false, t:0};
}
function tickOsprey(dt){
  const o = osprey; if (!o) return; const dist = o.s - G.ps;
  // in over the bay with the fish in its talons, loses it over the road 36 m ahead of the rider, circles off to the left
  if (dist < 95 && o.st === 0) o.st = 1;
  if (o.st >= 1){
    o.t += dt; const p = Math.min(1, (95 - dist) / 59);                                   // 0 at 95 m out, 1 at the drop
    const P = p < 1 ? bez([o.s + 70, 34, 26], [o.s + 30, 8, 15], [o.s + 6, o.x, 12], p, _a) : bez([o.s + 6, o.x, 12], [o.s - 6, o.x - 6, 14], [o.s - 26, -40, 26], Math.min(1, o.t2 = (o.t2 || 0) + dt / 3.2), _a);
    worldAt(P.x, P.y, P.z, _c); o.b.position.copy(_c); const Q = p < 1 ? bez([o.s + 70, 34, 26], [o.s + 30, 8, 15], [o.s + 6, o.x, 12], Math.min(1, p + .02), _b) : bez([o.s + 6, o.x, 12], [o.s - 6, o.x - 6, 14], [o.s - 26, -40, 26], Math.min(1, (o.t2 || 0) + .02), _b);
    worldAt(Q.x, Q.y, Q.z, _c); o.b.lookAt(_c); o.b.visible = (o.t2 || 0) < 1; wings(o.b, Math.sin(G.time * 7), 0);
    if (p < 1 && !o.dropped){ o.f.visible = true; o.f.position.copy(o.b.position); o.f.position.y -= .45; o.f.rotation.copy(o.b.rotation); }
    else if (!o.dropped){ o.dropped = true; o.fy = 11.5; o.vy = 0; if (G.st === 'play') showBanner(['THE OSPREY DROPPED ITS FISH!', 'RIDE OVER IT TO CATCH IT.'], '#9fe8ff', 2.6); tone(1400, .15, 'sine', 900, .03); }
    if (o.dropped && !o.got){
      if (o.fy > 0){ o.vy -= 9.8 * dt; o.fy = Math.max(0, o.fy + o.vy * dt); if (!o.fy) noise(.12, .05, 2200); }
      worldAt(o.s, o.x, o.fy + (o.fy ? 0 : .08 + Math.abs(Math.sin(G.time * 9)) * .18), o.f.position); o.f.rotation.set(o.fy ? G.time * 6 : 0, o.fy ? 0 : Math.sin(G.time * 13) * .6, o.fy ? 0 : Math.PI / 2);
      if (G.st === 'play' && !o.fy && Math.abs(G.ps - o.s) < 1.3 && Math.abs(G.px - o.x) < 1.1){ o.got = true; o.f.visible = false; win('fish', 250, 'FRESH MULLET!', '#9fe8ff', o.s, o.x, 2); tone(988, .08, 'square', 0, .04); tone(1319, .12, 'square', 0, .04, .08); }
    }
  }
}

// ---------------------------------------------------------------- gulls on the plaza, pelicans plunging off Bayfront
const LOAF = [[138.4, 9], [138.6, 12], [138.9, 7.5], [139.2, 14], [139.4, 10.5], [139.6, 2.8], [139.8, 16], [140.1, 8.4], [140.3, 12.6], [140.6, 5.4], [140.9, 18], [141.2, 9.6]];
function buildGulls(){ for (const [k, x] of LOAF){ const b = bird('gull'); W.LG.add(b); gulls.push({b, s:sAt(k), x:RH + x, up:0, a:rr(0, 6), vx:rr(-1, 1)}); } }
function tickGulls(dt){
  for (const g of gulls){
    const near = g.s - G.ps < 16 && G.st === 'play'; if (near && !g.go){ g.go = true; if (!gulls.some(q => q.go && q !== g)) noise(.4, .04, 2600); }
    if (g.go) g.up = Math.min(30, g.up + dt * (2.5 + g.up * .9));
    worldAt(g.s - g.up * .6, g.x + g.up * (1 + g.vx), .26 + g.up * .55, g.b.position);
    if (!g.go){ g.b.rotation.set(0, g.a + Math.sin(G.time * .7 + g.a) * .4, 0); wings(g.b, -.2, 1); }
    else { worldAt(g.s - g.up * .6 - 1, g.x + (g.up + 1) * (1 + g.vx), .26 + (g.up + 1) * .55, _c); g.b.lookAt(_c); wings(g.b, Math.sin(G.time * 13 + g.a), 0); }
    g.b.visible = g.up < 29;
  }
}
function buildPlungers(){
  splashGeo = splashGeo || new THREE.RingGeometry(.4, 1.2, 16); splashMat = splashMat || new THREE.MeshBasicMaterial({color:'#ffffff', transparent:true, opacity:.8, depthWrite:false});
  for (let i = 0; i < 2; i++){ const b = bird('pelican'), sp = new THREE.Mesh(splashGeo, splashMat.clone()); sp.rotation.x = -Math.PI / 2; sp.visible = false; W.LG.add(b, sp); plungers.push({b, sp, t:-i * 2.3, s:0, x:0}); }
}
let BAY0 = 0, BAY1 = 0;
function tickPlungers(dt){
  const on = G.ps > BAY0 - 60 && G.ps < BAY1;
  for (const q of plungers){
    q.b.visible = on && q.t > 0; q.sp.visible = false; if (!on){ q.t = -1; continue; }
    q.t += dt; if (q.t < 0) continue;
    if (!q.s || q.t > 6.5){ q.t = 0; q.s = G.ps + rr(50, 120); q.x = rr(52, 85); }   // out past the park's seawall
    const t = q.t;
    if (t < 3){ worldAt(q.s + 12 - t * 4, q.x - 4 + t * 1.4, 13 - t * .6, q.b.position); worldAt(q.s + 11 - t * 4, q.x - 4 + t * 1.4 + .4, 13 - t * .6, _c); q.b.lookAt(_c); wings(q.b, Math.sin(t * 7), 0); }
    else if (t < 3.8){ const u = (t - 3) / .8; worldAt(q.s, q.x, Math.max(0, 11.2 * (1 - u * u)), q.b.position); worldAt(q.s - .2, q.x, -5, _c); q.b.lookAt(_c); wings(q.b, 0, 1); }
    else { const u = (t - 3.8) / 2.7; worldAt(q.s, q.x, .05, q.b.position); q.b.rotation.set(0, q.b.rotation.y, 0); wings(q.b, -.2, 1); worldAt(q.s, q.x, .1, q.sp.position); q.sp.visible = u < .5; q.sp.scale.setScalar(1 + u * 5); q.sp.material.opacity = .8 * (1 - u * 2); }
  }
}

export function buildBirds(){
  divers = []; gulls = []; plungers = []; osprey = null; told = false; BAY0 = sAt(BAYF.bay + 1); BAY1 = sAt(292);
  shadowGeo = shadowGeo || new THREE.CircleGeometry(.6, 14); shadowMat = shadowMat || new THREE.MeshBasicMaterial({color:'#000000', transparent:true, opacity:.4, depthWrite:false});
  buildDivers(); buildOsprey(); buildGulls(); buildPlungers();
}
export function tickBirds(dt){ tickDivers(dt); tickOsprey(dt); tickGulls(dt); tickPlungers(dt); }
export { geos as birdGeo, SP as BIRDS, MAT as BIRD_MAT, wings };   // the beach's pelicans and sandpipers (pensacola-beach/wildlife.js)
export const fishGot = () => !!(osprey && osprey.got);
export const fishPeek = () => osprey && {s:osprey.s, x:osprey.x, st:osprey.st, got:osprey.got, dropped:!!osprey.dropped, fy:osprey.f.position.y};   // for tests
void pickA;
