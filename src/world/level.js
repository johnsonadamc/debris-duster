// Builds a whole street from its LEVELS entry: ground, road, scenery, piles, hazards,
// NPCs and pickups. Seeded per level index, so the same street comes out every run.
import * as THREE from 'three';
import { W } from '../state.js';
import { ALL as LEVELS } from '../levels/index.js';
import { setSeed, rng, rr, pickW, pickA } from '../rng.js';
import { scene } from '../render/renderer.js';
import { M, GEOSET, SPECIAL, texMat, ctex, mk } from '../render/materials.js';
import { put, flush, FR } from '../render/batch.js';
import { buildTrack, at, tp, tr, frame, ribbon, place } from './track.js';
import { BROWN, OAKS, MOSS, oak, palm, house, pole, wire } from './scenery.js';
import { buildPile } from './piles.js';
import { buildHaz } from './hazards.js';
import { makeSinger, makeJogger } from '../entities/npcs.js';
import { makeCan, makePup, makeDog, makeDragger, makeFlagger } from '../entities/props.js';
import { textSprite } from '../render/materials.js';
import { setupTrucks, truckBlocks, truckLaneEdge } from '../game/trucks.js';

let hemi, sun;
export function initWorld(){
  W.LG = new THREE.Group(); scene.add(W.LG);
  hemi = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff', 1); sun.position.set(30, 60, 20); scene.add(sun); scene.add(sun.target);
  W.hemi = hemi; W.sun = sun;   // for level tick() hooks
}

function clearLevel(){
  scene.remove(W.LG);
  W.LG.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && !GEOSET.has(o.geometry)){ o.geometry.dispose(); } });
  W.LG = new THREE.Group(); scene.add(W.LG);
}

export function buildLevel(i){
  clearLevel(); W.li = i; const L = W.level = LEVELS[i]; W.seed = L.seed ?? i; setSeed(W.seed * 977 + 31); const rh = W.rh = L.rh; const T = W.T = buildTrack(L); const LG = W.LG;
  W.piles = []; W.haz = []; W.pups = []; W.npcs = []; W.flagsOut = []; W.sparks = []; W.waterMesh = null; W.gone = 0; W.jetOff = 0;
  const { piles, haz, pups, npcs, sparks } = W;
  scene.background = new THREE.Color(L.sky); scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]);
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  W.bike.userData.head.intensity = L.head ? 60 : 0; W.bike.userData.duck = 0;
  // Optional level hooks (see levels/index.js): scenery() builds custom streetside geometry in place of
  // the default road/ground/curbs/houses/oaks/poles; shadows turns on sun shadows (the hook positions the sun).
  const custom = typeof L.scenery === 'function';
  sun.position.set(30, 60, 20); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); sun.castShadow = !!L.shadows;
  let cx = 0, cz = 0; for (const p of T.P){ cx += p.x; cz += p.z; } cx /= T.P.length; cz /= T.P.length;
  const roadMap = L.kind === 'park' ? SPECIAL.path.map : SPECIAL.asph.map;
  const waterPlane = y => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 36, 36), SPECIAL.water); w.rotation.x = -Math.PI / 2; w.position.set(cx, y, cz); w.frustumCulled = false; LG.add(w); W.waterMesh = w; };

  // ground
  if (L.kind === 'street'){
    const base = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), M('#355f2f')); base.rotation.x = -Math.PI / 2; base.position.set(cx, -.08, cz); LG.add(base);
    if (!custom){ ribbon(-60, -rh - .4, -.02, -.02, '#3f7a3a'); ribbon(rh + .4, 60, -.02, -.02, '#3f7a3a');
      ribbon(-rh - 3.8, -rh - 2.4, .03, .03, '#b9b6a8'); ribbon(rh + 2.4, rh + 3.8, .03, .03, '#b9b6a8'); }
  } else if (L.kind === 'scenic'){ if (!custom){
    waterPlane(-3);
    ribbon(rh + .4, 70, -.02, -.02, '#3f7a3a'); ribbon(rh + 2.4, rh + 3.8, .03, .03, '#b9b6a8');
    ribbon(-rh - 7, -rh - .4, -.02, -.02, '#4a7d3a'); ribbon(-rh - 14, -rh - 7, p => -3.4 - p.y, -.02, '#b49a66'); }
  } else {
    waterPlane(-1.8);
    at(0); const inner = (tr.x * (cx - tp.x) + tr.z * (cz - tp.z)) > 0 ? 1 : -1;
    ribbon(inner * (rh + .4), inner * (rh + 12), -.02, -.02, '#4a8a3a');
    ribbon(-inner * (rh + .4), -inner * (rh + 16), -.02, -.02, '#4a8a3a');
    ribbon(-inner * (rh + 16), -inner * (rh + 24), -.02, p => -2.1 - p.y, '#b49a66');
    const pos = [], idx = [], hy = 10.5; pos.push(cx, hy, cz);
    for (let k = 0; k <= T.N; k++){ const P0 = T.P[k], F0 = T.F[k]; pos.push(P0.x - F0.z * inner * (rh + 12), P0.y - .03, P0.z + F0.x * inner * (rh + 12)); if (k < T.N) idx.push(0, k + 1, k + 2); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    const hill = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({color:'#4f8f3e', side:THREE.DoubleSide, flatShading:true})); hill.frustumCulled = false; LG.add(hill);
    FR.makeTranslation(cx, hy - .2, cz);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put('box', '#f2f2ec', x, 1.2, z, .25, 2.4, .25);
    put('pyr', '#7a3b2e', 0, 3.3, 0, 6, 1.8, 6); put('box', '#8a6a4a', 0, .6, 0, 2.4, .12, 1, 0, .4, 0);
    for (let k = 0; k < 16; k++){ const a = rng() * 6.28, d = rr(8, 30); FR.makeTranslation(cx + Math.cos(a) * d, hy - d * .13 - .3, cz + Math.sin(a) * d); const h = rr(3, 4); put('cyl', BROWN, 0, h / 2, 0, .4, h, .4); for (let q = 0; q < 3; q++){ const r = rr(2, 3.2); put('ico', OAKS[q], rr(-1, 1), h + rr(1, 2.4), rr(-1, 1), r, r * .7, r); put('cone', MOSS, rr(-1.5, 1.5), h + .3, rr(-1.5, 1.5), .13, 1.6, .13, Math.PI); } }
  }

  // road, curbs, center line
  if (!custom) ribbon(-rh, rh, 0, 0, '#ffffff', roadMap, L.kind === 'park' ? 4 : 8, .02);
  const curbC = L.kind === 'park' ? '#7c8a5a' : '#a3a3ad';
  if (!custom){ ribbon(-rh - .4, -rh, .12, .12, curbC); ribbon(rh, rh + .4, .12, .12, curbC); }
  if (L.kind === 'scenic' && !custom){ ribbon(-.18, -.06, .01, .01, '#ffd23a', null, 8, 0); ribbon(.06, .18, .01, .01, '#ffd23a', null, 8, 0); }

  // scenery
  const len = T.len;
  if (custom) L.scenery();
  else {
  if (L.kind !== 'park') for (const sd of (L.kind === 'scenic' ? [1] : [-1, 1])){ let s = -10; while (s < len + 30){ house(s, sd); s += rr(11, 16); } }
  for (const sd of [-1, 1]){
    let s = -10; const tun = !!L.tunnel;
    while (s < len + 30){
      if (L.kind === 'scenic' && sd < 0){ if (rng() < .4) palm(s, -rh - rr(3, 6)); }
      else if (L.kind === 'park'){ if (rng() < .25) palm(s, sd * (rh + rr(4, 10))); else oak(s, sd * (rh + rr(3.5, 9)), rng() < .3); }
      else oak(s, sd * (rh + rr(3, 4)), tun);
      s += tun ? rr(6, 9) : rr(9, 16);
    }
  }
  if (L.kind === 'scenic') for (let s = 0; s < len; s += 4){ frame(s, -rh - 1.4); put('box', '#8b8f99', 0, .45, 0, .14, .9, .14); put('box', '#c8ccd4', 0, .8, 0, .08, .22, 4.1); }
  if (L.kind === 'park') for (let s = 8; s < len; s += rr(18, 30)){ const sd = rng() < .5 ? -1 : 1; frame(s, sd * (rh + 1.4)); put('box', '#7a5a3a', 0, .45, 0, .5, .08, 1.8); put('box', '#7a5a3a', sd * .22, .75, 0, .06, .5, 1.8); put('box', '#333333', 0, .22, .7, .5, .44, .08); put('box', '#333333', 0, .22, -.7, .5, .44, .08); }
  }
  if (L.tunnel) for (let s = 0; s < len; s += rr(4, 9)){ frame(s, rr(-rh + 1, rh - 1)); put('box', 'fleck', 0, .02, 0, rr(.4, 1), .01, rr(.4, 1)); }
  for (let s = 0; s < len; s += rr(1.5, 4)){ frame(s, rr(-rh + .3, rh - .3)); put('box', pickA(['#3f7a33', '#6b4a3a', '#8a6a3a', '#c8a165']), 0, .02, 0, rr(.15, .4), .03, rr(.1, .3), 0, rng() * 3, 0); }
  if (L.kind !== 'park' && !custom){ let prev = null; for (let s = 2; s < len; s += 26){ const lean = rng() < .25 ? rr(-.45, .45) : rr(-.05, .05); const top = pole(s, rh + 1.9, lean); if (prev) wire(prev, top, Math.abs(lean) > .3 ? 3.5 : .6); prev = top; } }
  if (SPECIAL.sign) SPECIAL.sign.map.dispose();
  texMat('sign', ctex(128, 32, g => { g.fillStyle = '#1d7a3a'; g.fillRect(0, 0, 128, 32); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(2, 2, 124, 28); g.fillStyle = '#fff'; g.font = '9px "Press Start 2P", monospace'; g.textAlign = 'center'; g.fillText(L.name, 64, 20); }));
  if (!custom){ frame(6, -(rh + 1.4)); put('cyl', '#9a9aa2', 0, 1.6, 0, .06, 3.2, .06); put('box', 'sign', 0, 3.1, 0, .06, .5, 2); }
  if (L.pups.includes('waffle')){ frame(rr(60, 120), -(rh + 5)); put('cyl', '#777777', 0, 2.5, 0, .1, 5, .1); put('box', 'waffle', 0, 5.3, 0, .2, 1.2, 2.4); }

  // gameplay objects
  setupTrucks();   // debris trucks from level.trucks: parked ones reserve their stretch of curb and lane
  let s = 22; const sidesP = L.kind === 'scenic' && !custom ? [1] : [-1, 1];
  while (s < len - 18){ const p = {t:pickW(L.piles), s, side:pickA(sidesP), tg:false, done:false}; if ((!L.pileOk || L.pileOk(p)) && !truckBlocks(p.s, p.side)){ if (L.pileSwap) L.pileSwap(p); piles.push(p); buildPile(p); if (L.pileBuilt) L.pileBuilt(p); } s += rr(L.pg[0], L.pg[1]); }
  s = 45; const laneEdge = truckLaneEdge();
  while (s < len - 20){
    const t = pickW(L.haz), h = {t, s, w:1, d:1};
    if (t === 'limb'){ h.w = rr(3, 4.6); h.d = .9; h.x = rr(-rh + h.w / 2, rh - h.w / 2); }
    else if (t === 'line'){ h.w = rr(3.5, 5.5); h.d = .5; h.side = rng() < .5 ? -1 : 1; h.x = h.side * (rh - h.w / 2); }
    else if (t === 'puddle'){ h.w = rr(2.5, 4); h.d = rr(2.5, 3.5); h.x = rr(-rh + h.w / 2, rh - h.w / 2); h.slow = true; }
    else if (t === 'truck'){ h.w = 2.4; h.d = 7.2; h.x = (rng() < .5 ? -1 : 1) * (rh - 1.3); }
    else if (t === 'washout'){ h.w = rr(2.2, 3.4); h.d = 2.4; h.x = rr(-rh + h.w / 2, rh - h.w / 2); }
    else if (t === 'can'){ h.w = .8; h.d = .8; h.x = rr(-rh + 1, rh - 1); h.vx = (rng() < .5 ? -1 : 1) * rr(1.5, 2.5); h.mesh = makeCan(); LG.add(h.mesh); }
    else if (t === 'nails'){ h.w = rr(1.6, 2.6); h.d = 1.6; h.x = rr(-rh + h.w / 2, rh - h.w / 2); }
    else if (t === 'pothole'){ h.w = rr(1.3, 1.9); h.d = rr(1.1, 1.5); h.x = rr(-rh + h.w / 2 + .3, rh - h.w / 2 - .3); }
    else if (t === 'flood'){ h.w = Math.min(2 * rh - 1.2, rr(rh * 1.3, rh * 1.7)); h.d = rr(5, 8); h.x = (rng() < .5 ? -1 : 1) * (rh - h.w / 2); h.slow = true; h.drain = true; }
    else if (t === 'crew'){ h.w = rr(2.6, 3.2); h.d = 5.6; h.x = (rng() < .5 ? -1 : 1) * (rh - h.w / 2); }
    else if (t === 'dog'){ h.w = .8; h.d = .9; h.x = rr(-rh + 1, rh - 1); h.vx = (rng() < .5 ? -1 : 1) * rr(3.5, 4.5); h.mesh = makeDog(); LG.add(h.mesh); }
    else if (t === 'dragger'){ h.w = 3; h.d = 1; h.x = rr(-rh + 1, rh - 1); h.vx = (rng() < .5 ? -1 : 1) * rr(.7, 1); h.mesh = makeDragger(makeJogger()); LG.add(h.mesh); }
    else if (t === 'flagger'){ h.w = 2 * rh; h.d = .8; h.x = 0; h.ph = rr(0, 8); h.mesh = makeFlagger(makeJogger(), textSprite('STOP', '#ff4040'), textSprite('SLOW', '#ffb020')); LG.add(h.mesh); place(h.mesh, s, rh - .7); }
    // streets with moving debris trucks keep solid hazards out of the trucks' (left) lane
    if (laneEdge != null && !h.mesh){ if (t === 'line'){ h.side = 1; h.x = rh - h.w / 2; } else if (t === 'truck' || t === 'crew') h.x = Math.abs(h.x); else if (t === 'limb' || t === 'washout') h.x = Math.max(h.x, Math.min(rh - h.w / 2, laneEdge + h.w / 2)); }
    if (truckBlocks(s, 0, h.d / 2) || (L.hazOk && !L.hazOk(h))){ if (h.mesh) LG.remove(h.mesh); s += rr(L.hg[0], L.hg[1]); continue; }
    if (!h.mesh || t === 'flagger') buildHaz(h);
    haz.push(h); s += rr(L.hg[0], L.hg[1]);
  }
  for (let k = 0; k < L.singers; k++){ const m = makeSinger(); LG.add(m); npcs.push({t:'singer', s:len * (k + 1) / (L.singers + 1) + rr(-20, 20), x:0, ph:rng() * 6, m}); }
  for (let k = 0; k < L.joggers; k++){ const m = makeJogger(); LG.add(m); npcs.push({t:'jogger', s:60 + k * len / L.joggers, x:(rng() < .5 ? -1 : 1) * rh * .55, ph:rng() * 6, m}); }
  // Food and drink by its landmark (level.treats), then the random pool (a null entry = an empty slot). A pool pickup that would land on a placed one is dropped.
  const hits = (s, x) => haz.some(h => Math.abs(h.s - s) < h.d / 2 + 2.5 && (h.x == null || Math.abs(h.x - x) < h.w / 2 + 1)) || truckBlocks(s, 0, 5);
  const fixed = L.treats ? L.treats() : [];
  for (const [t, fs, fx, name] of fixed){ let ps = fs, x = Math.max(-rh + 1, Math.min(rh - 1, fx)); for (const d of [0, 6, -6, 12, -12, 18, -18, 24, -24, 30]) if (!hits(fs + d, x) && !pups.some(u => Math.abs(u.s - fs - d) < 4 && Math.abs(u.x - x) < 1.2)){ ps = fs + d; break; } const m = makePup(t); LG.add(m); pups.push({t, s:ps, x, m, got:false, fixed:true, name}); }
  s = 70;
  while (s < len - 25){ for (const h of haz) if (Math.abs(h.s - s) < 6 + (h.t === 'grapple' ? h.d / 2 : 0)){ s += 8 + (h.t === 'grapple' ? h.d : 0); break; } const x = rr(-rh + 1, rh - 1), t = pickA(L.pups); if (t && !pups.some(u => u.fixed && Math.abs(u.s - s) < 12)){ const m = makePup(t); LG.add(m); pups.push({t, s, x, m, got:false}); } s += rr(40, 70); }
  for (const sp of sparks){ const m = mk('ico', 'spark', .18, .18, .18); m.position.copy(sp.pos); LG.add(m); sp.m = m; }
  flush(LG);
  const sh = !!L.shadows; if (sh) LG.traverse(o => { if (o.isMesh && !o.userData.noShadow){ o.castShadow = o.receiveShadow = true; } });
  W.bike.traverse(o => { if (o.isMesh) o.castShadow = sh; });
  if (W.label){ scene.remove(W.label); W.label = null; }
}
