// What the wind does on the island the week after the storm (Adam, Dec 2026):
// - Sand drifts: tongues of wind-rippled sand blown across the lanes from the Gulf side, some part way, some all the
//   way across. Riding into one slows the bike to half speed unless the rider is boosting (h.sand: game/update.js), so
//   the choice is go around where there is room, plow through on boost, or wade. Sand sprays off the tire inside one.
// - A loose beach umbrella: torn off its stand, it cartwheels across both lanes in the wind right in front of the
//   rider (a hazard; dodged, it pays like a statue downtown: h.dodge = 'umbrella').
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr } from '../../rng.js';
import { worldAt, place } from '../../world/track.js';
import { Solid } from '../../world/models.js';
import { BIRD_MAT } from '../downtown/birds.js';
import { showBanner, pop } from '../../ui/hud.js';
import { noise } from '../../audio.js';
import { groundY } from './terrain.js';

// ---------------------------------------------------------------- sand drifts
// [s, side it blew in from (-1 = Gulf), how far across (1 = the whole road), length along the road]
export const DRIFTS = [[560, -1, .62, 8], [872, -1, .78, 9], [1226, -1, 1, 10], [1392, -1, .7, 8.5], [1632, -1, .85, 9.5], [1908, -1, 1, 11], [1946, 1, .6, 8], [2165, -1, .8, 9]];
export const driftSpan = ([s, , , d]) => [s - d / 2 - 7, s + d / 2 + 5];
let drifts = [], spray = null, told = false, hiss = 0;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C0 = new THREE.Color('#efe4cc'), C1 = new THREE.Color('#c2b28e'), C2 = new THREE.Color('#fcf8ee'), _c = new THREE.Color(), _v = new THREE.Vector3();
function buildDrifts(){
  drifts = []; told = false;
  const pos = [], col = [], idx = [], rh = W.rh, NU = 30, NV = 20;
  for (const [s0, side, reach, len] of DRIFTS){
    const xe = side * (rh + 1.6), xt = side * (rh - reach * 2 * rh), hw0 = len / 2 + 1, base = pos.length / 3, ph = rr(0, 6), ph2 = rr(0, 6), H = rr(.22, .32);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++){
      const u = i / NU, v = j / NV * 2 - 1, x = xe + (xt - xe) * u;
      // the tongue narrows and thins toward its tip; ragged edges
      const hw = hw0 * (1 - .55 * u ** 1.6) * (1 + .12 * Math.sin(u * 9 + ph) + .08 * Math.sin(u * 23 + ph2)), sv = v * hw0, r = Math.abs(sv) / hw;
      const s = s0 + sv + Math.sin(u * 3 + ph) * .8, a = (1 - sm(.72, 1.02, r)) * (1 - sm(.88, 1.0, u + .05 * Math.sin(sv * 2 + ph)));
      const rip = Math.sin(x * 12.5 + Math.sin(s * 1.7 + ph) * 1.4 + Math.sin(s * .5) * 2), hgt = H * (1 - u * .55) * (1 - sm(.35, 1, r)) + rip * .012 * (1 - r);
      worldAt(s, x, groundY(s, x) + .016 + Math.max(0, hgt), _v); pos.push(_v.x, _v.y, _v.z);
      _c.copy(C0).lerp(rip < 0 ? C1 : C2, Math.abs(rip) * .8 * (1 - r * .5)).lerp(C1, sm(.55, .9, r) * .45);   // ripples, and the thin edge where the road shows through is darker
      col.push(_c.r, _c.g, _c.b, Math.min(1, a * 1.15));
      if (i < NU && j < NV){ const k = base + j * (NU + 1) + i; if (side < 0) idx.push(k, k + 1, k + NU + 2, k, k + NU + 2, k + NU + 1); else idx.push(k, k + NU + 2, k + 1, k, k + NU + 1, k + NU + 2); }   // face up whichever way the grid runs
    }
    // the hit box: from the shoulder to the tip, the drift's length
    const w = Math.abs(xt - side * rh) * .92, h = {t:'drift', s:s0, x:side * rh - side * w / 2, w, d:len * .9, slow:true, sand:true};
    W.haz.push(h); drifts.push({s:s0, h, plowed:false, said:false});
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors:true, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2}));
  m.renderOrder = 1; m.receiveShadow = true; m.userData.noShadow = true; m.frustumCulled = false; W.LG.add(m);
  // sand thrown off the tire: one pool of points
  const N = 70, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({color:'#efe6d0', size:.09, transparent:true, opacity:.9, depthWrite:false}));
  pts.frustumCulled = false; pts.userData.noShadow = true; W.LG.add(pts);
  spray = {pts, p:Array.from({length:N}, () => ({life:0, x:0, y:-99, z:0, vx:0, vy:0, vz:0})), i:0, acc:0};
}
const inBox = h => Math.abs(h.s - G.ps) < h.d / 2 + .7 && Math.abs(h.x - G.px) < h.w / 2 + .35;
function tickDrifts(dt){
  if (!spray) return;
  const play = G.st === 'play'; let inside = null;
  if (play) for (const d of drifts){ if (inBox(d.h)){ inside = d; break; } if (!told && d.s - G.ps < 36 && d.s > G.ps){ told = true; showBanner(['SAND DRIFT AHEAD!', 'IT SLOWS YOU. HOLD BOOST TO PLOW THROUGH.'], '#ffd23a', 2.8); } }
  if (inside){
    if (G.boosting && !inside.plowed){ inside.plowed = true; pop('PLOWED THROUGH!', '#ffe7a0', G.ps, G.px, 2); }
    if ((hiss -= dt) <= 0){ hiss = .22; noise(.22, G.boosting ? .045 : .03, G.boosting ? 2600 : 1800); }
    // throw sand up off the back tire, more and higher on boost
    spray.acc += dt * (G.boosting ? 90 : 45) * Math.min(1, G.pv / 6);
    while (spray.acc >= 1){ spray.acc--; const q = spray.p[spray.i++ % spray.p.length]; worldAt(G.ps - .6, G.px + rr(-.15, .15), .1, _v); q.x = _v.x; q.y = _v.y; q.z = _v.z; q.life = rr(.35, .7);
      at2(); q.vx = -FWD.x * G.pv * rr(.25, .5) + RGT.x * rr(-1.6, 1.6); q.vz = -FWD.z * G.pv * rr(.25, .5) + RGT.z * rr(-1.6, 1.6); q.vy = rr(1.2, G.boosting ? 3.4 : 2.2); }
  }
  const a = spray.pts.geometry.attributes.position;
  spray.p.forEach((q, i) => { if (q.life > 0){ q.life -= dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.life <= 0) q.y = -99; } a.setXYZ(i, q.x, q.y, q.z); });
  a.needsUpdate = true;
}
const FWD = new THREE.Vector3(), RGT = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function at2(){ worldAt(G.ps, 0, 0, _a); worldAt(G.ps + 1, 0, 0, _b); FWD.subVectors(_b, _a).normalize(); RGT.set(-FWD.z, 0, FWD.x); }

// ---------------------------------------------------------------- the loose umbrella
// [s, canopy colors (alternating panels)]; it blows from the Gulf side (left) across to the sound side.
export const UMBRELLAS = [[402, ['#e83a3a', '#f8f6f0']], [1097, ['#2a6ad8', '#ffd23a']]];
export const umbSpan = ([s]) => [s - 34, s + 8];
function umbGeo(cols){
  const S = new Solid(), R = 1.05, N = 8, pole = '#e8e4d8';
  // canopy: N panels, each a fan of triangles curving down to a scalloped rim; drawn both sides (BIRD_MAT is double sided)
  const pt = (a, r) => { const y = .5 * (1 - (r / R) ** 1.6) - .04 * (r / R) ** 6; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < N; i++){
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, c = cols[i % 2], am = (a0 + a1) / 2;
    for (let k = 0; k < 4; k++){ const r0 = R * k / 4, r1 = R * (k + 1) / 4, sag = k === 3 ? .9 : 1;   // the rim sags between the ribs
      S.quad(pt(a0, r0), pt(am, r0 * (k ? 1 : 0)), pt(am, r1 * sag), pt(a0, r1), c); S.quad(pt(am, r0 * (k ? 1 : 0)), pt(a1, r0), pt(a1, r1), pt(am, r1 * sag), c); }
    S.cyl('#9a9a96', .008, .006, pt(a0, .05), pt(a0, R), 3);   // rib
  }
  S.cyl(pole, .02, .02, [0, .56, 0], [0, -1.55, 0], 6); S.ball('#d8d4c8', .03, .05, .03, 0, .58, 0, 6, 3); S.cyl('#6a5a48', .022, .01, [0, -1.55, 0], [0, -1.8, 0], 5);   // pole, top knob, the spike that was in the sand
  S.box('#b8b4a8', .06, .1, .06, 0, -.2, 0);
  return S.geometry();
}
let umbs = [];
function buildUmbrellas(){
  umbs = [];
  for (const [s, cols] of UMBRELLAS){
    const g = new THREE.Group(), roll = new THREE.Group(), m = new THREE.Mesh(umbGeo(cols), BIRD_MAT); m.castShadow = true; roll.add(m); g.add(roll); g.scale.setScalar(1.3); g.visible = false; W.LG.add(g);
    const h = {t:'umbrella', s, x:99, w:2, d:1.3, dodge:'umbrella', live:false, say:['LOOSE UMBRELLA!', 'THE WIND HAD IT, THEN YOU DID.']};
    W.haz.push(h); umbs.push({s, g, roll, m, h, st:'wait', t:0, x:-(W.rh + 9), gust:rr(0, 6)});
  }
}
function tickUmbrellas(dt){
  for (const u of umbs){
    const d = u.s - G.ps;
    if (u.st === 'wait' && G.st === 'play' && d < 33 && d > 0){ u.st = 'go'; u.t = 0; noise(.5, .04, 700); }
    if (u.st === 'go' && G.st === 'play'){ u.t += dt; const v = 5.2 + Math.sin(u.t * 2.3 + u.gust) * 1.6; u.x += v * dt; if (u.x > W.rh + 14) u.st = 'done'; }
    u.g.visible = u.st === 'go' || (u.st === 'wait' && d < 120 && d > -10);
    // cartwheeling across the road on its rim and pole, hopping on the gusts
    const t = u.t, hop = Math.abs(Math.sin(t * 2.6)) * .7;
    place(u.g, u.s + Math.sin(t * 1.3) * .8, u.x, groundY(u.s, u.x) + 1.35 + hop, 0);
    if (u.st === 'wait'){ u.roll.rotation.set(0, 0, 1.25); u.m.rotation.set(0, 0, 0); }   // lying on its side in the dunes, waiting for the gust
    else { u.roll.rotation.set(Math.sin(t * 3.1) * .35, 0, -t * 4.2); u.m.rotation.y = t * 2.7; }
    u.h.s = u.s; u.h.x = u.st === 'go' && Math.abs(u.x) < W.rh + .8 ? u.x : 99; u.h.live = u.h.x !== 99;
  }
}

export function buildWind(){ buildDrifts(); buildUmbrellas(); }
export function tickWind(dt){ tickDrifts(dt); tickUmbrellas(dt); }
export const windPeek = () => ({drifts:drifts.map(d => ({s:d.s, x:+d.h.x.toFixed(2), w:+d.h.w.toFixed(2), plowed:d.plowed})), umbrellas:umbs.map(u => ({s:u.s, x:+u.x.toFixed(2), st:u.st}))});   // for tests
void rng;
