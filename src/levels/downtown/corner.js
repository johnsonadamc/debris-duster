// The corner onto Bayfront Pkwy (stop 196). Adam, after the first ride: turning onto Bayfront "should appear that we
// are turning onto an already existing street... There should be an intersection". In the photos E Main St bears off to
// the left at the fork just past S Tarragona St while State Road 196, the parkway, goes on to the right: two-way with a
// double yellow at first (the old two-story porch house stands on its right just past the fork, photos 197 to 200) and
// divided from photo 202 on. Here the ride turns right at the Tarragona signal and E Main St goes on, bearing left, for
// MAIN.L m with its lanes, curbs, walks, frame houses, oaks and poles, so the rider sees the street they are leaving;
// the parkway's westbound lane runs into the junction beside them. The junction and Main St are ONE sheet of asphalt
// laid just under the lanes (no strip lies on the same plane, so nothing can flicker). A green guide sign, turn arrows
// in the lane and the blades on the corner name the turn.
// Main St past the corner is laid in its own straight frame (mp, mfr), not along the track.
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, ground, TX } from '../12th-avenue/kit.js';
import { FR } from '../../render/batch.js';
import { at, tp, tf, tr, worldAt } from '../../world/track.js';
import { sAt, stopAt, crossings, CORNER, BAYF } from './route.js';
import { RH, blade, acorn, flatMap } from './street.js';
import { asph, board } from './streets.js';
import { cottage } from './fronts.js';

const A = .5;                                       // E Main St past the fork bears this far left of its line before it (rad)
const WL = RH + 3.8, WR = RH + 1.4;                 // its pavement either side of its line: the westbound lane left of the double yellow, the bike lane right
export const MAIN = {L:96, ok:false, sApex:0, kApex:CORNER + 1, dApex:0};
const O = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3();
let Y = 0;
const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
// The parkway's median and its westbound roadway by stop (layout.js lays them): no median until med0, then a nose that
// widens to the full median by med1 while the westbound side grows from one lane to two.
export const medW = k => (6.5 + 3 * sm(250, 256, k)) * sm(BAYF.med0, BAYF.med1, k);
export const westW = k => k < BAYF.med0 ? 3.8 + .9 * sm(BAYF.med0 - .8, BAYF.med0, k) : 3.8 + 3.4 * sm(BAYF.med0, BAYF.med1, k);
// How far the parkway's left side reaches from the track at stop k (its lanes, curb, grass, walk and lawn).
export const leftReach = k => k < MAIN.kApex ? WL + 3 : k < BAYF.med0 ? RH + westW(k) + 9.3 : RH + .9 + medW(k) + westW(k) + 9.3;

// A world point on Main St past the corner: d m along it, x m right of its line.
const mp = (d, x, out = new THREE.Vector3()) => out.copy(O).addScaledVector(F, d).addScaledVector(R, x).setY(Y);
// The kit's frame on Main St at (d, x), facing along it (face turns it, as in fr()).
function mfr(d, x, y = 0, face = 0){ fr(sAt(CORNER + 1), 0); const p = mp(d, x); FR.makeRotationY(Math.atan2(-F.x, -F.z) + face); FR.setPosition(p.x, Y + y, p.z); }
// The track spot nearest a world point near the corner: {s, k, x} (x signed, + right of the ride).
const _q = new THREE.Vector3();
function nearTrack(p){
  let best = 1e9, bs = 0; for (let s = sAt(CORNER - 2); s < sAt(BAYF.med1 + 6); s += .8){ worldAt(s, 0, 0, _q); const d = (_q.x - p.x) ** 2 + (_q.z - p.z) ** 2; if (d < best){ best = d; bs = s; } }
  at(bs); return {s:bs, k:stopAt(bs), x:(p.x - tp.x) * tr.x + (p.z - tp.z) * tr.z};
}
// Is world point p on Main St's side of the parkway, clear of its left side by pad m?
function clearOfParkway(p, pad){ const n = nearTrack(p); return n.x < -(leftReach(n.k) + pad); }
// Is track spot (s, x) clear of Main St past the corner (its pavement, walks and lots, plus pad m)? For the parkway's builders.
export function offMain(s, x, pad = 2){
  if (!MAIN.ok) return true; const p = worldAt(s, x, 0, _q), dx = p.x - O.x, dz = p.z - O.z, d = dx * F.x + dz * F.z, lat = dx * R.x + dz * R.z;
  return d < -6 || d > MAIN.L + 10 || lat < -(WL + 18 + pad) || lat > WR + 18 + pad;
}

export function buildCorner(){
  // Main St's line before the fork, and Tarragona's far edge on its left curb: Main St past the fork starts there
  const s1 = sAt(CORNER - 1.6), tg = crossings().find(x => x.name === 'S TARRAGONA ST'), sT = tg.s + tg.hw + .2;
  at(s1); const F0 = tf.clone().setY(0).normalize(), R0 = new THREE.Vector3(-F0.z, 0, F0.x);
  const A1 = worldAt(sT, -WL, 0, new THREE.Vector3()); Y = worldAt(sAt(CORNER), 0, 0, new THREE.Vector3()).y - .05;
  F.copy(F0).multiplyScalar(Math.cos(A)).addScaledVector(R0, -Math.sin(A)).normalize(); R.set(-F.z, 0, F.x);
  O.copy(A1).addScaledVector(R, WL).setY(Y); MAIN.ok = true;
  // the gore's nose: where the parkway's left curb line leaves Main St's right curb line
  const lat = p => (p.x - O.x) * R.x + (p.z - O.z) * R.z, along = p => (p.x - O.x) * F.x + (p.z - O.z) * F.z;
  let sA = sT; for (let s = sT; s < sAt(BAYF.med0); s += .25){ const p = worldAt(s, -WL, 0, _q); if (lat(p) >= WR){ sA = s; break; } }
  const apex = worldAt(sA, -WL, 0, new THREE.Vector3()); MAIN.sApex = sA; MAIN.kApex = stopAt(sA); MAIN.dApex = along(apex);
  const dA = MAIN.dApex, L = MAIN.L;

  // ---- the pavement: Main St's left curb line out to its end, across, back down its right curb line to the gore's nose,
  // across to the ride's lane there, and back along the lane's left edge to Tarragona.
  const pts = [A1.clone()];
  for (let d = 4; d < L; d += 4) pts.push(mp(d, -WL)); pts.push(mp(L, -WL), mp(L, WR));
  for (let d = L - 4; d > dA + .5; d -= 4) pts.push(mp(d, WR));
  pts.push(apex.clone(), worldAt(sA, -RH + .05, 0, new THREE.Vector3()));
  for (let s = sA - 1.5; s > sT + .5; s -= 1.5) pts.push(worldAt(s, -RH + .05, 0, new THREE.Vector3()));
  pts.push(worldAt(sT, -RH + .05, 0, new THREE.Vector3()));
  sheet(pts, Y, asph());

  // ---- Main St's curbs, walks and paint (the right side starts at the gore's nose)
  const curbs = (d0, d1, x, sd) => { for (let d = d0; d < d1 - .1; d += 6){ const l = Math.min(6, d1 - d); mfr(d + l / 2, x); P('box', '#b9b6ac', 0, .2, 0, .3, .15, l); P('box', '#c9c6bd', sd * 1.45, .115, 0, 2.6, .14, l); } };
  curbs(0, L, -(WL + .15), -1); curbs(dA, L, WR + .15, 1);
  const d0 = dA + 4;
  for (let d = d0 + 3; d < L - 1; d += 1){ mfr(d, -RH - .05); for (const dx of [-.1, .1]) P('box', '#d8b23a', dx, .063, 0, .1, .012, 1.02); }
  for (let d = d0 + 3; d < L - 1; d += 1){ mfr(d, RH - .1); P('box', '#e8e6dc', 0, .063, 0, .12, .012, 1.02); }
  // a ladder crosswalk across Main St just past the junction
  mfr(d0, (WR - WL) / 2, 0, Math.PI / 2); for (let z = -(WL + WR) / 2 + .5; z < (WL + WR) / 2 - .3; z += 1.1) P('box', '#e8e6dc', z, .063, 0, .55, .012, 2.6);
  // the gore's nose: a paved island between the two curb lines, then each street's own walk
  const nose = [apex.clone()]; for (let d = dA + 1.5; d < dA + 7; d += 1.5) nose.push(mp(d, WR + .3));
  const tail = []; for (let s = sA + 1; s < sA + 7; s += 1.5) tail.push(worldAt(s, -(WL + .3), 0, new THREE.Vector3())); nose.push(...tail.reverse());
  sheet(nose, Y + .2, flatMap(TX.walk));

  // ---- along Main St: frame houses facing it, oaks, wood poles with the wires, a lamp at the corner
  for (const [d, sd, w] of [[12, -1, 9], [29, -1, 10], [46, -1, 8.5], [63, -1, 10], [81, -1, 9], [40, 1, 9.5], [58, 1, 10], [77, 1, 9]]){
    const x = sd * (sd < 0 ? WL + 3 + 4.4 : WR + 3 + 4.4), dep = rr(9, 12);
    if (sd > 0 && !(clearOfParkway(mp(d - w / 2, x + dep + 2), 2) && clearOfParkway(mp(d + w / 2, x + dep + 2), 2))) continue;
    mfr(d, x, 0, sd < 0 ? Math.PI : 0); cottage(w, dep, {y0:.75, h:rng() < .3 ? 6.4 : 3.4, roof:rng() < .5 ? 'hip' : 'gable'});
  }
  for (const [d, x] of [[6, -(WL + 6.5)], [21, -(WL + 15)], [38, -(WL + 7)], [55, -(WL + 16)], [72, -(WL + 6.5)], [90, -(WL + 14)], [49, WR + 7], [67, WR + 15], [88, WR + 6]]){
    const p = mp(d, x); if (x > 0 && !clearOfParkway(p, 5)) continue; oakAt(p, rr(1, 1.3));
  }
  let prev = null;
  for (let d = 4; d < L; d += 28){ mfr(d, -(WL + .7)); P('cyl', '#6a5848', 0, 4.6, 0, .13, 9.2, .13); P('box', '#5a4a3a', 0, 8.6, 0, 2.2, .12, .12); for (const x of [-.9, .9]) P('cyl', '#3a3a3a', x, 8.75, 0, .05, .16, .05); const top = mp(d, -(WL + .7)); top.y = Y + 8.8; if (prev) wire(prev, top); prev = top; }
  mfr(.5, -(WL + 1.1)); acorn(0, 0, 4.2);
  // the far end of what is drawn: trees across it
  for (let i = 0; i < 7; i++) oakAt(mp(L + rr(4, 16), rr(-WL - 8, WR + 8)), rr(1.1, 1.5));

  // ---- naming the turn: a green guide sign before Tarragona, right-turn arrows in the lane, the blades on the corner
  fr(sAt(CORNER - 2.2), RH + 1.4 + .3 + 1.5); for (const x of [-1.05, 1.05]) P('cyl', '#8a8e92', x, 2.05, 0, .07, 4.1, .07);   // facing the rider
  P('box', board('gsBay', 'BAYFRONT PKWY  >', '#1e6a3a', '#ffffff', 'bold 26px Arial, sans-serif', 256, 48), 0, 3.75, .1, 2.6, .62, .05);
  P('box', board('gsMain', '^  E MAIN ST', '#1e6a3a', '#ffffff', 'bold 26px Arial, sans-serif', 256, 48), 0, 3.08, .1, 2.6, .62, .05);
  for (const k of [CORNER - 1.45, CORNER - .9]){ fr(sAt(k), RH / 2 + .4); turnArrow(); }
  fr(sAt(CORNER + .1), RH + 1.4 + .3 + 1.6, 0, -.5); P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade('BAYFRONT PKWY'), 0, 3.05, 0, 1.9, .26, .03); P('box', blade('E MAIN ST'), 0, 3.32, 0, .03, .26, 1.7);
  // the inside corner (photo 195): a lawn with a round marker on two posts and dark junipers
  fr(sAt(CORNER - .4), RH + 1.4 + .3 + 2.4 + 2.6, 0, -.6); for (const z of [-.5, .5]) P('cyl', '#3a3632', 0, 1, z, .06, 2, .06);
  P('cyl', '#3a3226', 0, 2.3, 0, .9, .08, .9, 0, 0, Math.PI / 2); P('cyl', '#c8b070', -.05, 2.3, 0, .62, .09, .62, 0, 0, Math.PI / 2);
  for (const [k, x] of [[CORNER - .9, 9.6], [CORNER - .7, 11.4], [CORNER - .2, 10.4]]){ fr(sAt(k), x); P('cone', pickA(['#24381e', '#2a3e22', '#1e3018']), 0, 2.4, 0, 1.1, 4.8, 1.1); P('blob', '#2a3e22', 0, .8, 0, 1.2, .9, 1.2); }
}

// One flat polygon of world points at height y (x, z only), triangulated, laid as ground.
function sheet(pts, y, mat){
  const v2 = pts.map(p => new THREE.Vector2(p.x, p.z)), tris = THREE.ShapeUtils.triangulateShape(v2, []), pos = [], uv = [], idx = [];
  for (const p of pts){ pos.push(p.x, y, p.z); uv.push(p.x / 4, p.z / 4); }
  for (const t of tris) idx.push(...t);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }   // face up (an asphalt sheet is one-sided)
  ground(g, mat);
}
// A live oak at a world point: a short trunk, boughs and leaf sprays round a dark core (the kit's oak takes a track spot).
function oakAt(p, sc){
  fr(sAt(CORNER + 1), 0); FR.makeRotationY(rng() * 6); FR.setPosition(p.x, Y, p.z);
  const h = 3.4 * sc; P('trunk', '#4a4038', 0, h / 2, 0, .38 * sc, h, .38 * sc);
  for (let i = 0; i < 5; i++){ const a = i * 1.26 + rng(), r = rr(2.4, 3.6) * sc; P('bough', '#4a4038', Math.cos(a) * r * .45, h + .9 * sc, Math.sin(a) * r * .45, .16 * sc, 2.2 * sc, .16 * sc, Math.sin(a) * .9, 0, -Math.cos(a) * .9); P('spray', pickA(['#3d5530', '#36502c', '#455e34']), Math.cos(a) * r, h + rr(1.6, 2.6) * sc, Math.sin(a) * r, r * .8, r * .55, r * .8, 0, rng() * 3, 0); }
  P('ico', '#2a3a20', 0, h + 1.8 * sc, 0, 2.2 * sc, 1.4 * sc, 2.2 * sc);
}
// A sagging wire between two world points.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _qq = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
function wire(a, b){ const n = 8, sag = u => -Math.sin(u * Math.PI) * .9; for (let i = 0; i < n; i++){ const u0 = i / n, u1 = (i + 1) / n; _a.lerpVectors(a, b, u0).y += sag(u0); _b.lerpVectors(a, b, u1).y += sag(u1); const d = _b.clone().sub(_a), l = d.length(); _qq.setFromUnitVectors(_up, d.normalize()); FR.compose(_a.clone().lerp(_b, .5), _qq, _one); P('cyl', '#1a1a1a', 0, 0, 0, .015, l, .015); } }
// A right-turn arrow painted in the lane, in the current frame: the stem, the bend and the head pointing right.
function turnArrow(){ const c = '#e8e6dc'; P('box', c, 0, .014, .6, .22, .012, 2.6); P('box', c, .32, .014, -.82, .22, .012, .9, 0, -.9, 0); P('gable', c, .95, .014, -1.15, .9, .9, .012, -Math.PI / 2, -Math.PI / 2 - .2, 0); }
