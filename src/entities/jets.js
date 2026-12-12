// Blue Angels flyover (the 'jet' pickup): six blue-and-gold jets with smoke, flying a different
// real demonstration maneuver each pickup. launchJets() starts a show; tickJets() runs it from render/camera.js.
//
// The show is flown in a "stage" frame that rides along with the player: x = meters right, y = up,
// -z = down the street ahead. Each maneuver is a pure function of time, fly(i, t, P, H): it writes jet i's
// position to P and its "up" hint to H, and returns its roll (radians, + = right wing down). Attitude comes
// from the direction of travel, and smoke is the same function sampled back in time, so nothing is stored.
// Jets: 0 = lead (Boss), 1 = right wing, 2 = left wing, 3 = slot, 4 and 5 = the two solos.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { M } from '../render/materials.js';
import { cam } from '../render/renderer.js';
import { at, tp, tf, yawOf } from '../world/track.js';

const BLUE = '#1c3f94', GOLD = '#ffcc2e', DARK = '#16203a';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// ---------- model: a generic twin-tail strike fighter, nose toward -z, about 6 m long ----------
function flat(pts, col, y, parent, th = .07){
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z));
  const g = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); g.rotateX(Math.PI / 2); g.translate(0, y + th / 2, 0);
  const m = new THREE.Mesh(g, M(col)); parent.add(m); return m;
}
const mirror = pts => pts.concat(pts.slice().reverse().map(([x, z]) => [-x, z]));
function box(col, sx, sy, sz, x, y, z, parent){ const m = new THREE.Mesh(BOX, M(col)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; }
const BOX = new THREE.BoxGeometry(1, 1, 1), NOSE = new THREE.ConeGeometry(.5, 1, 6).rotateX(-Math.PI / 2), NOZ = new THREE.CylinderGeometry(.5, .42, 1, 6).rotateX(Math.PI / 2);
function makeJet(){
  const j = new THREE.Group();
  box(BLUE, .62, .56, 3.9, 0, 0, .35, j);                                                    // fuselage
  const n = new THREE.Mesh(NOSE, M(BLUE)); n.scale.set(.6, .52, 1.5); n.position.set(0, -.02, -2.35); j.add(n);
  box(GOLD, .3, .3, 1.0, 0, .3, -1.25, j); box(DARK, .32, .2, .5, 0, .34, -.75, j);           // canopy (gold tint) and its frame behind
  box(BLUE, .34, .2, 1.9, 0, .3, .2, j);                                                     // spine
  // leading-edge extensions, swept wings and stabilators as one flat planform (seen from above/below)
  flat(mirror([[.3, -1.9], [.75, -.5], [2.45, .35], [2.45, .95], [.7, 1.0]]), BLUE, -.06, j);
  flat(mirror([[.5, 1.55], [1.5, 2.2], [1.5, 2.65], [.5, 2.5]]), BLUE, -.02, j);
  flat([[.75, -.5], [2.45, .35], [2.45, .5], [.75, -.3]], GOLD, -.05, j, .09); flat([[-.75, -.5], [-.75, -.3], [-2.45, .5], [-2.45, .35]], GOLD, -.05, j, .09);   // gold leading edges
  box(GOLD, .1, .1, .7, 2.45, -.02, .65, j); box(GOLD, .1, .1, .7, -2.45, -.02, .65, j);     // wingtip rails
  box(GOLD, .5, .04, 2.6, 0, -.3, .2, j);                                                    // gold belly stripe
  for (const s of [-1, 1]){
    const f = new THREE.Group(); f.position.set(s * .42, .25, 1.75); f.rotation.z = -s * .35; j.add(f);                 // canted twin tails
    const fin = new THREE.Mesh(FIN, M(BLUE)); f.add(fin); const tip = new THREE.Mesh(FINTIP, M(GOLD)); f.add(tip);
    const nz = new THREE.Mesh(NOZ, M(DARK)); nz.scale.set(.42, .42, .6); nz.position.set(s * .24, -.02, 2.5); j.add(nz);
  }
  j.scale.setScalar(SCALE); return j;
}
// Tail fin in the y/z plane (swept), with a gold cap.
function finGeo(pts){ const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new THREE.ExtrudeGeometry(s, {depth:.07, bevelEnabled:false}); g.rotateY(-Math.PI / 2); g.translate(.035, 0, 0); return g; }
const FIN = finGeo([[-.75, 0], [.55, 0], [.75, 1.0], [.2, 1.0]]), FINTIP = finGeo([[.2, 1.0], [.75, 1.0], [.79, 1.2], [.31, 1.2]]);

// ---------- path helpers ----------
const _a = V(), _b = V(), _c = V(), _f = V(), _n = V();
// Straight in along f0 until tau = 0 at p0, then a constant-rate pull through `ang` radians toward n
// (unit, perpendicular to f0) over T seconds, then straight out. `bank` (0..1) leans the up hint into the turn.
function arc(P, H, p0, f0, n, ang, T, v, tau, bank = 1, hold = true){
  if (tau <= 0){ P.copy(p0).addScaledVector(f0, v * tau); return; }
  const R = v * T / ang, a = ang * Math.min(1, tau / T), sa = Math.sin(a), ca = Math.cos(a);
  P.copy(p0).addScaledVector(f0, R * sa).addScaledVector(n, R * (1 - ca));
  if (tau > T) P.addScaledVector(_c.copy(f0).multiplyScalar(ca).addScaledVector(n, sa), v * (tau - T));
  if (H){ const w = bank * sm(tau / .35) * (hold ? 1 : 1 - sm((tau - T) / .8)); _c.copy(n).multiplyScalar(ca).addScaledVector(f0, -sa); H.copy(UP).multiplyScalar(1 - w).addScaledVector(_c, w); }
}
// Formation keeping: jet at offset (right, up, back) in the leader's own frame, so the formation
// loops and rolls as one piece. lead(t, P, H) is the leader's path.
const B = {p:V(), f:V(), r:V(), u:V()}, _h = V();
function frameOf(lead, t){
  _h.copy(UP); const roll = lead(t, B.p, _h) || 0; lead(t + .03, _a, null); B.f.subVectors(_a, B.p).normalize();
  B.r.crossVectors(B.f, _h).normalize(); B.u.crossVectors(B.r, B.f);
  if (roll){ const c = Math.cos(roll), s = Math.sin(roll); _a.copy(B.r); B.r.multiplyScalar(c).addScaledVector(B.u, -s); B.u.multiplyScalar(c).addScaledVector(_a, s); }
}
function slot(lead, off, t, P, H){ frameOf(lead, t); P.copy(B.p).addScaledVector(B.r, off[0]).addScaledVector(B.u, off[1]).addScaledVector(B.f, -off[2]); if (H) H.copy(B.u); return 0; }

const SCALE = 1.5, D = 6.8;   // wingtip-to-wingtip spacing is tight, like the real thing
const DELTA = [[0, 0, 0], [D, -.3, D], [-D, -.3, D], [0, -.9, 2 * D], [2 * D, -.6, 2 * D], [-2 * D, -.6, 2 * D]];
const SECTION = [[-4, 0, 0], [4, 0, 1.5]];        // the two solos flying as a pair
const lerpOff = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------- the maneuvers (names and shapes follow the team's published maneuvers manual) ----------
const SHOWS = [
  { // All six in the Delta, straight and level, low over the street.
    name:'DELTA FLAT PASS', dur:6,
    fly(i, t, P, H){ return slot((t, P) => { P.set(0, 21 + t * 2.4, 30 - 38 * t); }, DELTA[i], t, P, H); }
  },
  { // The four-ship Diamond in a steep banked circle in front of the crowd, right to left; the solos follow as a pair.
    name:'DIAMOND 360', dur:6.4,
    fly(i, t, P, H){
      const lead = dt => (t, P, H) => { const a = 1.75 - (t - dt) * .52; P.set(78 * Math.sin(a), 26 + 4 * Math.cos(a), -22 - 78 * Math.cos(a)); return -.95; };
      return i < 4 ? slot(lead(0), DELTA[i], t, P, H) : slot(lead(.9), SECTION[i - 4], t, P, H);
    }
  },
  { // The two solos meet head-on at show center, each rolled 90 degrees onto a wingtip. The Diamond follows down the street.
    name:'OPPOSING KNIFE EDGE PASS', dur:6.4,
    fly(i, t, P, H){
      if (i < 4) return slot((t, P) => { P.set(0, 27 + t, 150 - 50 * t); }, DELTA[i], t, P, H);
      const s = i === 4 ? 1 : -1, x = s * 44 * (t - 2.8); P.set(x, 23 + (i - 4) * 1.5, -84 - (i - 4) * 6);
      return s * (Math.PI / 2) * sm((t - 1.6) / .5) * (1 - sm((t - 3.7) / .5));
    }
  },
  { // The Diamond slides into left echelon, pulls up and rolls 360 degrees to the left as one piece.
    name:'LEFT ECHELON ROLL', dur:6.6,
    fly(i, t, P, H){
      const k = sm((t - 1.5) / 3.2), lead = (t, P) => { const k = sm((t - 1.5) / 3.2); P.set(-100 + 33 * t, 20 + 8 * Math.sin(Math.PI * k), -95); return -2 * Math.PI * k; };
      if (i < 4) return slot(lead, lerpOff(DELTA[i], [-i * 5.6, 0, i * 5.6], sm(t / 1.4)), t, P, H);
      return slot((t, P) => { P.set(-100 + 33 * (t - 1.5), 15, -86); }, SECTION[i - 4], t, P, H);
    }
  },
  { // Jets 1 to 5 side by side, wingtip to wingtip, through a full loop. The opposing solo holds the show line underneath.
    name:'LINE ABREAST LOOP', dur:6.6,
    fly(i, t, P, H){
      const f0 = _f.set(-.6, 0, -.8), v = 44, R = 17, T = 2 * Math.PI * R / v;
      if (i === 5){ P.set(14, 11, -150).addScaledVector(f0, v * (t - 3.2)); return 0; }
      const lead = (t, P, H) => { arc(P, H, _b.set(14, 14, -150), f0, UP, 2 * Math.PI, T, v, t - 1.5); if (H && t - 1.5 > T) H.copy(UP); };
      const o = [0, 1, -1, 2, -2][i]; return slot(lead, [o * 8.2, 0, 0], t, P, H);
    }
  },
  { // All six climb together, then split: the Diamond fans open like a lily and loops, while the solos peel away rolling.
    name:'FLEUR DE LIS', dur:6.8,
    fly(i, t, P, H){
      const v = 44, R = 17, T = 2 * Math.PI * R / v, t0 = 2.2, p0 = _b.set(0, 15, -150), f0 = _f.set(0, 0, -1);
      if (i < 4){
        // the loop opens into a fan on the way up and closes back to the Diamond by the bottom
        const open = Math.sin(Math.PI * sm((t - t0) / T)), fan = [[0, 0, 0], [13, 0, 3], [-13, 0, 3], [0, -9, 4]][i];
        const lead = (t, P, H) => { arc(P, H, p0, f0, UP, 2 * Math.PI, T, v, t - t0); if (H && t - t0 > T) H.copy(UP); };
        return slot(lead, [DELTA[i][0] + fan[0] * open, DELTA[i][1] + fan[1] * open, DELTA[i][2] + fan[2] * open], t, P, H);
      }
      const s = i === 4 ? 1 : -1; p0.x += DELTA[i][0]; p0.z += DELTA[i][2]; p0.y += DELTA[i][1];
      arc(P, null, p0, f0, _n.set(s * .82, .57, 0), 1.25, 1.6, v, t - t0);
      return s * 3 * Math.PI * sm((t - t0) / 1.9);   // one and a half rolls
    }
  },
  { // The Delta comes straight at you, then bursts: the Boss pulls up, the wingmen fan out 45 degrees, the solos 90.
    name:'DELTA BREAKOUT', dur:6.4,
    fly(i, t, P, H){
      const v = 48, tb = 2.4, f0 = _f.set(0, .02, 1).normalize(), p0 = _b.set(0, 25, -100);
      if (t <= tb) return slot((t, P) => { P.copy(p0).addScaledVector(f0, v * (t - tb)); }, DELTA[i], t, P, H);
      const o = DELTA[i]; p0.x -= o[0]; p0.y += o[1]; p0.z -= o[2];   // head-on: the leader's right is stage left
      const side = o[0] > 0 ? -1 : 1, tau = t - tb;
      if (i === 0) arc(P, H, p0, f0, _n.set(0, 1, -.1).normalize(), 1.15, 1.5, v, tau);
      else if (i === 3) arc(P, H, p0, f0, _n.set(0, 1, -.1).normalize(), .12, 1, v, tau, 0);
      else if (i < 3) arc(P, H, p0, f0, _n.set(side, .25, 0).normalize(), Math.PI / 4, 1.1, v, tau, .7, false);
      else arc(P, H, p0, f0, _n.set(side, .18, 0).normalize(), Math.PI / 2, 1.6, v, tau, .87, false);
      return 0;
    }
  }
];
export const JET_SHOWS = SHOWS.map(s => s.name);

// ---------- smoke: one ribbon per jet, the path sampled back in time ----------
const TN = 44, TSTEP = .075, NJ = 6;
function makeSmoke(){
  const g = new THREE.BufferGeometry(), pos = new Float32Array(NJ * TN * 2 * 3), col = new Float32Array(NJ * TN * 2 * 4), idx = [];
  for (let j = 0; j < NJ; j++) for (let k = 0; k < TN; k++){
    const a = Math.pow(1 - k / (TN - 1), 1.3) * sm(k / 2) * .85, o = (j * TN + k) * 2;
    for (const e of [0, 1]) col.set([1, 1, 1, a], (o + e) * 4);
    if (k < TN - 1) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide}));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

// ---------- running a show ----------
let next = 0, show = null, smoke = null, yaw = 0;
const planes = [], _p = V(), _q = V(), _hh = V(), _fw = V(), _r = V(), _u = V(), _cam = V(), _prev = V(), _side = V(), _m = new THREE.Matrix4();
export function makeJets(){ const jets = new THREE.Group(); jets.visible = false; return jets; }
export function buildJets(jets){
  for (let i = 0; i < NJ; i++){ const j = makeJet(); planes.push(j); jets.add(j); }
  smoke = makeSmoke(); jets.add(smoke);
  W.launchJets = launchJets;   // test hook: W.launchJets(n) flies maneuver n
}
// Start the next maneuver in the cycle (or maneuver n). Returns its name for the pickup message.
export function launchJets(n){
  if (n && typeof n === 'object') show = n;   // a street's own program can fly a maneuver of its own (downtown/bayfront.js)
  else { if (n == null) n = next; show = SHOWS[((n % SHOWS.length) + SHOWS.length) % SHOWS.length]; next = n + 1; }
  G.jetT = 0; at(G.ps); yaw = yawOf(tf); return show.name;
}
// For those: the formation helpers and the maneuver table, and W.jetOff (meters to the right of the road, so a show can
// be flown out over the water instead of over the street).
export const JET_KIT = { slot, arc, DELTA, SECTION, sm, V, UP, shows:SHOWS };
// Thin the smoke for one frame (the winner picture looks up the trails from behind, where full smoke hides the jets).
export function thinSmoke(k){ if (smoke) smoke.material.opacity *= k; }
export function tickJets(dt){
  const jets = W.jets; if (G.jetT < 0 || !show){ if (jets.visible) jets.visible = false; return; }
  const t = G.jetT += dt; if (t > show.dur){ G.jetT = -1; jets.visible = false; return; }
  // the stage rides with the player and turns gently with the street
  at(G.ps); let dy = yawOf(tf) - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * (1 - Math.exp(-1.2 * dt));
  jets.visible = true; jets.position.copy(tp); jets.rotation.y = yaw; if (W.jetOff) jets.translateX(W.jetOff); jets.updateMatrixWorld(true);
  _cam.copy(cam.position); jets.worldToLocal(_cam);
  const pos = smoke.geometry.attributes.position, A = pos.array;
  smoke.material.opacity = sm(t / .4) * (1 - sm((t - show.dur + .7) / .7));
  for (let i = 0; i < NJ; i++){
    const j = planes[i];
    _hh.copy(UP); const roll = show.fly(i, t, _p, _hh) || 0; show.fly(i, t + .03, _q, null);
    _fw.subVectors(_q, _p).normalize(); _r.crossVectors(_fw, _hh).normalize(); _u.crossVectors(_r, _fw);
    if (roll){ const c = Math.cos(roll), s = Math.sin(roll); _q.copy(_r); _r.multiplyScalar(c).addScaledVector(_u, -s); _u.multiplyScalar(c).addScaledVector(_q, s); }
    _m.makeBasis(_r, _u, _q.copy(_fw).negate()); j.quaternion.setFromRotationMatrix(_m); j.position.copy(_p);
    // smoke from the tail back along the flown path, as a ribbon turned toward the camera
    _prev.copy(_p).addScaledVector(_fw, -2.6 * SCALE);
    for (let k = 0; k < TN; k++){
      const tk = Math.max(0, t - .05 - k * TSTEP); if (k) show.fly(i, tk, _q, null); else _q.copy(_prev);
      if (k) _side.subVectors(_prev, _q); else _side.copy(_fw);
      _hh.subVectors(_cam, _q); _side.cross(_hh); const l = _side.length(); if (l > 1e-5) _side.multiplyScalar((.5 + k * .04) / l); else _side.set(0, .3, 0);
      const o = (i * TN + k) * 6;
      A[o] = _q.x + _side.x; A[o + 1] = _q.y + _side.y; A[o + 2] = _q.z + _side.z; A[o + 3] = _q.x - _side.x; A[o + 4] = _q.y - _side.y; A[o + 5] = _q.z - _side.z;
      _prev.copy(_q);
    }
  }
  pos.needsUpdate = true;
}
