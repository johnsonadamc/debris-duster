// The player: a rider on a commuter e-bike. Built facing -z, sizes in meters (1.78 m rider,
// 27.5" fat-ish tires, down-tube battery, hub motor, panniers and the flags in rack tubes).
// Procedural rig: the legs and arms are solved with two-bone IK every frame, so the feet stay
// on the pedals and the hands on the grips; a flag throw takes one hand off the bar.
// The body is smooth-shaded (lofted torso, limbs with muscle taper, round frame tubes); hard parts
// (rack, panniers, pedals) stay flat-shaded. About 9k triangles, merged to one mesh per color.
// makeBike() builds it; poseBike(dt) animates it after render/camera.js has placed the group.
// userData: body (leans/pitches), wheels (spin), head (SpotLight headlight; intensity set per level).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from '../render/materials.js';
// Smooth-shaded version of M() for skin, cloth and round tubes.
const SM = {}, MS = c => SM[c] || (SM[c] = new THREE.MeshLambertMaterial({color:c}));
import { W, G, keys, touch } from '../state.js';
import { FL } from '../config.js';
import { tf } from '../world/track.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _d = new THREE.Vector3();

// ---- colors -------------------------------------------------------------------------------
const C = {
  frame: '#2f7f86', frameDk: '#1f5c62', black: '#141417', tire: '#1b1b1e', rim: '#9aa0a8', alloy: '#c4c8cc',
  battery: '#25262c', motor: '#3a3c44', pannier: '#2b2f36', pannierDk: '#1c1f24', saddle: '#2a1f1a',
  skin: '#c98d62', shirt: '#55606e', vest: '#ff7a1a', stripe: '#e8f0a0', shorts: '#8a7a55', sock: '#ecebe4',
  shoe: '#3a3632', sole: '#d8d4c8', glove: '#2b2b2f', helmet: '#f1f1ea', helmetDk: '#3a3d48', shades: '#101014',
  hair: '#3b2a1e', tape: '#c9ccd0', bottle: '#dfe6ea', strap: '#8a8f98', refl: '#ffd23a'
};

// ---- geometry helpers (all return a new, already-transformed BufferGeometry) --------------
// A tube from a to b, radius ra at a and rb at b.
function tubeG(a, b, ra, rb = ra, sides = 6){
  const len = _d.subVectors(b, a).length(), g = new THREE.CylinderGeometry(rb, ra, len, sides, 1);
  g.translate(0, len / 2, 0); _q.setFromUnitVectors(UP, _d.normalize()); g.applyQuaternion(_q); g.translate(a.x, a.y, a.z); return g;
}
// A box whose long (y) axis runs from a to b; w across x, d the remaining axis.
function barG(a, b, w, d){
  const len = _d.subVectors(b, a).length(), g = new THREE.BoxGeometry(w, len, d);
  g.translate(0, len / 2, 0); _q.setFromUnitVectors(UP, _d.normalize()); g.applyQuaternion(_q); g.translate(a.x, a.y, a.z); return g;
}
function boxG(w, h, d, x, y, z, rx = 0){ const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }
function cylX(r, w, x, y, z, sides = 10){ const g = new THREE.CylinderGeometry(r, r, w, sides); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; }
// A ring in the y-z plane (a wheel or fender), centered at (0, y, z); arc in radians from forward (-z) over the top.
function ringG(R, r, y, z, arc = Math.PI * 2, start = 0, radial = 5, seg = 18){
  const g = new THREE.TorusGeometry(R, r, radial, seg, arc); g.rotateZ(start); g.rotateY(Math.PI / 2); g.translate(0, y, z); return g;
}

// Collects geometry per color, then merges it into one mesh per color (few draw calls on phones).
// add(col, g) is flat-shaded, round(col, g) smooth.
class Kit {
  constructor(){ this.p = {}; }
  add(col, g, smooth){ (this.p[(smooth ? '~' : '') + col] ||= []).push(g.index ? g.toNonIndexed() : g); return this; }
  round(col, g){ return this.add(col, g, true); }
  build(parent){ for (const c in this.p){ const sm = c[0] === '~', m = new THREE.Mesh(mergeGeometries(this.p[c].map(g => { if (!sm) g.deleteAttribute('normal'), g.computeVertexNormals(); return g; })), sm ? MS(c.slice(1)) : M(c)); parent.add(m); } this.p = {}; return parent; }
}
// A ball stretched to (sx, sy, sz) at (x, y, z).
function ballG(sx, sy, sz, x, y, z, w = 12, h = 9){ const g = new THREE.SphereGeometry(1, w, h); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }
// A body section lofted through rings [y, rx, rz, z offset]: smooth around and up, capped at both ends.
// a0..a1 (radians, +z is a = PI / 2) lofts only part of the way around, with no caps (a stripe or a panel).
function loftG(rings, sides = 14, a0 = 0, a1 = Math.PI * 2){
  const pos = [], idx = [], full = a1 - a0 > 6.2, n = rings.length;
  for (const [y, rx, rz, zo = 0] of rings) for (let k = 0; k <= sides; k++){ const a = a0 + (a1 - a0) * k / sides; pos.push(Math.cos(a) * rx, y, Math.sin(a) * rz + zo); }
  for (let r = 0; r < n - 1; r++) for (let k = 0; k < sides; k++){ const a = r * (sides + 1) + k, b = a + sides + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  if (full) for (const [r, flip] of [[0, false], [n - 1, true]]){ const c = pos.length / 3; pos.push(0, rings[r][0], rings[r][3] || 0); for (let k = 0; k < sides; k++){ const a = r * (sides + 1) + k; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // weld the seam so the smooth normals match across it, then drop the index so it merges with the other parts
  const p = g.attributes.position; if (full) for (let r = 0; r < n; r++){ const a = r * (sides + 1), b = a + sides; p.setXYZ(b, p.getX(a), p.getY(a), p.getZ(a)); }
  g.computeVertexNormals();
  if (full){ const nm = g.attributes.normal; for (let r = 0; r < n; r++){ const a = r * (sides + 1), b = a + sides, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1; nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l); } }
  const out = g.toNonIndexed(); out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)); return out;
}

// A limb segment: unit-length geometry along +y, scaled and aimed at runtime with aim().
// prof: [[t, radius], ...] from the root (t = 0) to the tip (t = 1), so a thigh or calf can swell and taper.
function limbMesh(col, prof, rb, sides = 10){
  if (typeof prof === 'number') prof = [[0, prof], [1, rb]];
  const g = new THREE.LatheGeometry(prof.map(([t, r]) => new THREE.Vector2(r, t)), sides); return new THREE.Mesh(g, MS(col));
}
function aim(mesh, a, b, from = 0, to = 1){
  _d.subVectors(b, a); const len = _d.length();
  mesh.position.copy(a).addScaledVector(_d, from); mesh.scale.set(1, len * (to - from), 1);
  mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(len || 1));
}

// Two-bone IK: joint position for a chain root a -> target t with bone lengths l1, l2, bending toward pole.
function ik(a, t, l1, l2, pole, outJ, outT){
  _d.subVectors(t, a); let d = _d.length(); const u = _d.divideScalar(d || 1);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * .999);
  outT.copy(a).addScaledVector(u, d);
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  _s.copy(pole).addScaledVector(u, -pole.dot(u)).normalize();
  return outJ.copy(a).addScaledVector(u, l1 * ca).addScaledVector(_s, l1 * sa);
}

// ---- bike layout (body-local, meters) ------------------------------------------------------
const WR = .34;                                  // wheel radius incl. tire
const FA = V(0, WR, -.6), RA = V(0, WR, .55);    // axles (1.15 m wheelbase)
const BB = V(0, .3, .02);                         // bottom bracket
const HB = V(0, .74, -.45), HT = V(0, .93, -.4); // head tube bottom/top (steering axis)
const ST = V(0, .8, .2), SADDLE = V(0, 1.0, .25);
const GRIP = V(.3, 1.1, -.4), CRANK = .17;
const STEER_AXIS = new THREE.Vector3().subVectors(HT, HB).normalize();

function buildWheel(rear){
  const w = new THREE.Group(), k = new Kit();
  k.round(C.tire, ringG(WR - .045, .045, 0, 0, Math.PI * 2, 0, 8, 28));
  for (let i = 0; i < 28; i++){ const a = i / 28 * Math.PI * 2, g = new THREE.BoxGeometry(.07, .012, .022); g.translate(0, WR - .004, 0); g.rotateX(a); k.add('#26262a', g); }   // tread blocks
  k.add(C.rim, ringG(WR - .088, .017, 0, 0, Math.PI * 2, 0, 4, 28));
  // spokes laced from each hub flange to the rim, alternating sides
  for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2, sd = i % 2 ? 1 : -1, hub = V(sd * .04, Math.sin(a + sd * .5) * .03, Math.cos(a + sd * .5) * .03); k.add(C.alloy, tubeG(hub, V(0, Math.sin(a) * (WR - .095), Math.cos(a) * (WR - .095)), .0035, .0035, 3)); }
  k.add(C.alloy, cylX(.085, .004, -.055, 0, 0, 14)); k.add('#55565c', cylX(.03, .006, -.057, 0, 0, 8));   // brake rotor
  if (rear){ k.round(C.motor, cylX(.085, .1, 0, 0, 0, 14)); k.add(C.alloy, cylX(.05, .03, .068, 0, 0, 10)); } else k.round(C.alloy, cylX(.03, .1, 0, 0, 0, 8));
  k.add(C.refl, boxG(.012, .05, .02, 0, WR - .16, 0));   // spoke reflector
  k.build(w); return w;
}

// Flags in two holder tubes at the back of the rack, angled outward; shown when the level uses them.
function buildRackFlags(parent){
  return FL.map((f, i) => {
    const side = i % 2 ? 1 : -1, g = new THREE.Group();
    g.position.set(side * .15, .8, .82 + (i < 2 ? 0 : .03));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .55, 4).translate(0, .27, 0), M('#f2f2ec')); g.add(pole);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(.01, .13, .19).translate(0, 0, .095), M(f.c)); cloth.position.y = .48; g.add(cloth);
    g.rotation.z = -side * (i < 2 ? .3 : .5); g.rotation.x = .2;
    g.userData.cloth = cloth; parent.add(g); return g;
  });
}

export function makeBike(){
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);

  // frame, battery, rack, drivetrain (static parts)
  const k = new Kit();
  k.round(C.frame, tubeG(HB, BB, .042, .036, 10));                      // down tube (holds the battery)
  k.round(C.frame, tubeG(V(0, .86, -.41), V(0, .66, .16), .026, .024, 8)); // low top tube (mid-step)
  k.round(C.frame, tubeG(BB, ST, .028, .026, 8));                       // seat tube
  k.round(C.frame, tubeG(HB, HT, .036, .036, 10));                      // head tube
  k.round(C.frame, ballG(.05, .05, .05, 0, BB.y, BB.z, 8, 6)); k.round(C.frame, ballG(.034, .034, .034, 0, ST.y, ST.z, 8, 6));   // welded joints
  k.add('#e8eef0', boxG(.03, .05, .004, 0, .85, -.462, -.25));          // head badge
  for (const x of [-.055, .055]){
    k.round(C.frameDk, tubeG(V(x * .4, BB.y, BB.z), V(x, RA.y, RA.z), .014, .012, 6)); // chain stays
    k.round(C.frameDk, tubeG(V(x * .4, ST.y, ST.z), V(x, RA.y, RA.z), .013, .011, 6)); // seat stays
    k.add(C.black, tubeG(V(x * 1.5, .76, .3), V(x * 1.5, .76, .84), .008, .008, 4));  // rack rails
    k.add(C.black, tubeG(V(x * 1.5, RA.y, RA.z), V(x * 1.5, .76, .5), .008, .008, 4)); // rack struts
    k.add(C.black, tubeG(V(x * 1.5, RA.y, RA.z), V(x * 1.5, .76, .8), .008, .008, 4));
  }
  // battery pack on the down tube, with a charge LED
  const bat0 = V(0, .66, -.36), bat1 = V(0, .4, -.06), nrm = V(0, .75, .66).normalize().multiplyScalar(.055);
  k.add(C.battery, barG(bat0.clone().add(nrm), bat1.clone().add(nrm), .09, .075));
  k.add('#5bff7a', barG(V(.047, .6, -.3).add(nrm), V(.047, .56, -.25).add(nrm), .01, .02));
  k.add(C.motor, cylX(.045, .1, 0, BB.y, BB.z, 8));                    // mid housing
  k.add(C.alloy, tubeG(ST, SADDLE.clone().setY(SADDLE.y - .04), .015, .015, 5)); // seat post
  k.round(C.saddle, ballG(.088, .034, .13, 0, SADDLE.y, SADDLE.z + .02, 10, 6));   // saddle: wide at the back,
  k.round(C.saddle, ballG(.04, .028, .1, 0, SADDLE.y - .004, SADDLE.z - .12, 8, 6)); // narrow nose
  k.add(C.black, boxG(.1, .012, .16, 0, SADDLE.y - .035, SADDLE.z, .04));           // rails
  // bottle in a cage on the seat tube, kickstand, rear derailleur, wiring along the down tube
  k.round(C.bottle, tubeG(V(0, .47, .0), V(0, .66, .075), .034, .034, 8)); k.round('#2a6fb0', tubeG(V(0, .66, .075), V(0, .7, .09), .022, .016, 8));
  k.add(C.black, tubeG(V(0, .44, -.035), V(0, .64, .04), .006, .006, 3));
  k.add(C.alloy, tubeG(V(-.06, .3, .34), V(-.17, .03, .5), .009, .009, 4)); k.add(C.black, boxG(.03, .012, .05, -.172, .02, .505));
  k.add(C.black, boxG(.02, .11, .03, .078, RA.y - .09, RA.z + .01, .3)); k.add(C.alloy, cylX(.022, .012, .08, RA.y - .15, RA.z - .01, 8));
  k.add(C.black, tubeG(V(.03, .78, -.44), V(.035, .4, -.02), .005, .005, 3));
  // chain and chainring
  k.add('#55565c', barG(V(.07, BB.y + .095, BB.z), V(.07, RA.y + .045, RA.z), .012, .012));
  k.add('#55565c', barG(V(.07, BB.y - .095, BB.z), V(.07, RA.y - .045, RA.z), .012, .012));
  k.add(C.alloy, cylX(.1, .012, .075, BB.y, BB.z, 12));
  // rear fender, panniers, taillight
  k.add(C.black, ringG(WR + .03, .022, RA.y, RA.z, 2.4, .45, 3, 10));
  for (const x of [-.135, .135]){
    const o = Math.sign(x);
    k.add(C.pannier, boxG(.075, .25, .3, x, .615, .6)); k.add(C.pannier, boxG(.06, .03, .26, x, .48, .6));   // bag, tucked in at the bottom
    k.add(C.pannierDk, boxG(.085, .08, .31, x, .73, .6)); k.add(C.pannierDk, boxG(.02, .13, .31, x + o * .04, .71, .6));   // roll-top flap folded over the outside
    for (const z of [.52, .68]){ k.add(C.strap, boxG(.008, .17, .022, x + o * .052, .64, z)); k.add('#e8742a', boxG(.012, .03, .03, x + o * .054, .6, z)); }   // straps and buckles
    k.add('#d8dcc0', boxG(.006, .022, .26, x + o * .04, .52, .6));                    // reflective strip along the side
    k.add('#d8dcc0', boxG(.07, .03, .006, x, .56, .752)); k.add('#ff3a2a', boxG(.04, .04, .006, x, .64, .752));   // and on the back, with a red reflector
    k.add(C.pannierDk, boxG(.03, .1, .12, x + o * .05, .6, .49));                     // side pocket
    k.add(C.black, tubeG(V(x * .95, .55, .8), V(x * 1.1, .85, .84), .02, .02, 5));    // flag holder tube
  }
  k.add(C.black, boxG(.3, .012, .5, 0, .768, .57));                    // rack deck
  k.round('#3c5a7a', cylX(.06, .26, 0, .835, .52, 10)); for (const x of [-.08, .08]) k.add(C.strap, cylX(.063, .018, x, .835, .52, 10));   // rolled tarp strapped on top
  k.add(C.black, boxG(.09, .1, .012, 0, .52, RA.z + WR + .045, .5));   // mud flap
  k.build(body);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(.09, .04, .02), new THREE.MeshBasicMaterial({color: '#ff2020'})); tail.position.set(0, .74, .86); body.add(tail);
  const rackFlags = buildRackFlags(body);

  // wheels
  const rearW = buildWheel(true); rearW.position.copy(RA); body.add(rearW);

  // steering assembly: pivots about the head tube; holds fork, front wheel, fender, bars, lamp
  const steer = new THREE.Group(); steer.position.copy(HB); body.add(steer);
  const rel = v => v.clone().sub(HB);
  const ks = new Kit();
  for (const x of [-.05, .05]){                                           // suspension fork: slim stanchions into fat lowers
    const top = V(x * .9, 0, 0), ax = rel(V(x, FA.y, FA.z)), midp = top.clone().lerp(ax, .42);
    ks.round(C.alloy, tubeG(top, midp, .015, .015, 8)); ks.round(C.black, tubeG(midp, ax, .023, .019, 8));
  }
  ks.add(C.black, boxG(.13, .035, .055, 0, 0, 0)); ks.add(C.black, boxG(.12, .02, .03, 0, -.19, -.068, -.3));   // crown and brace
  ks.add('#ffffff', boxG(.012, .03, .02, .058, -.2, -.07));              // side reflector
  ks.add(C.black, ringG(WR + .03, .022, FA.y - HB.y, FA.z - HB.z, 2.1, .55, 3, 10));
  const BC = V(0, 1.06, -.46);
  ks.add(C.black, tubeG(rel(HT), rel(BC), .018, .016, 5));             // stem riser
  for (const s of [-1, 1]){
    ks.round(C.black, tubeG(rel(BC), rel(V(s * .2, 1.09, -.44)), .013, .013, 6));
    ks.round(C.black, tubeG(rel(V(s * .2, 1.09, -.44)), rel(V(s * .34, 1.1, -.39)), .013, .013, 6));
    ks.round(C.glove, tubeG(rel(V(s * .25, 1.095, -.425)), rel(V(s * .34, 1.1, -.39)), .02, .02, 8)); // grips
    ks.add(C.alloy, tubeG(rel(V(s * .22, 1.085, -.45)), rel(V(s * .33, 1.08, -.47)), .006, .006, 3));   // brake lever
    ks.add(C.black, tubeG(rel(V(s * .21, 1.09, -.45)), rel(V(s * .04, .95, -.5)), .004, .004, 3));     // cable down to the frame
  }
  // mirror on the left bar end, bell on the right
  ks.add(C.black, tubeG(rel(V(.34, 1.1, -.39)), rel(V(.4, 1.2, -.4)), .005, .005, 3)); ks.add(C.black, cylX(.045, .012, 0, 0, 0, 10).rotateY(Math.PI / 2).translate(.4, 1.23 - HB.y, -.4 - HB.z)); ks.add('#b8d0dc', cylX(.038, .004, 0, 0, 0, 10).rotateY(Math.PI / 2).translate(.4, 1.23 - HB.y, -.392 - HB.z));
  ks.round(C.alloy, ballG(.02, .016, .02, -.17, 1.105 - HB.y, -.44 - HB.z, 8, 5));
  ks.add(C.black, boxG(.07, .04, .05, 0, 1.08 - HB.y, -.47 - HB.z, -.5));  // display
  ks.add('#4fd8ff', boxG(.05, .025, .01, 0, 1.095 - HB.y, -.49 - HB.z, -.5));
  ks.add(C.black, new THREE.CylinderGeometry(.045, .04, .08, 8).rotateX(Math.PI / 2).translate(0, .98 - HB.y, -.53 - HB.z)); // lamp housing
  ks.build(steer);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.04, 8), new THREE.MeshBasicMaterial({color: '#fff6c8'}));
  lens.position.set(0, .98 - HB.y, -.57 - HB.z); lens.rotation.y = Math.PI; steer.add(lens);
  const frontW = buildWheel(false); frontW.position.copy(rel(FA)); steer.add(frontW);

  // cranks: arms spin with the crank group; pedals stay level (posed in body space)
  const crank = new THREE.Group(); crank.position.copy(BB); body.add(crank);
  const kc = new Kit();
  kc.add(C.black, boxG(.022, CRANK, .035, .1, -CRANK / 2, 0)); kc.add(C.black, boxG(.022, CRANK, .035, -.1, CRANK / 2, 0));
  kc.add(C.alloy, cylX(.018, .22, 0, 0, 0, 6)); kc.build(crank);
  const pedals = [1, -1].map(() => { const p = new THREE.Group(), kp = new Kit(); kp.add(C.black, boxG(.1, .022, .07, 0, 0, 0)); for (const z of [-.036, .036]) kp.add(C.refl, boxG(.06, .014, .004, 0, 0, z)); kp.build(p); body.add(p); return p; });

  // ---- rider ----
  const rider = new THREE.Group(); body.add(rider);
  // pelvis + torso group (pivots at the hips)
  const torso = new THREE.Group(); rider.add(torso);
  const kt = new Kit(), TL = .52, BACK = Math.PI / 2;
  // hips and shorts, shirt up to the collar, the hi-vis vest over it (open at the sides), reflective tape
  kt.round(C.shorts, loftG([[-.08, .1, .08], [-.05, .155, .108], [.02, .168, .115], [.11, .158, .104]]));
  kt.round(C.shirt, loftG([[.09, .152, .098], [.2, .146, .094], [.33, .168, .108], [.43, .186, .112], [.485, .16, .095], [.515, .085, .07, -.005], [.535, .055, .055, -.01]]));
  const vest = [[.13, .16, .106], [.2, .154, .102], [.33, .177, .117], [.43, .194, .121], [.475, .17, .104]];
  for (const mid of [BACK, -BACK]) kt.round(C.vest, loftG(vest, 9, mid - 1.22, mid + 1.22));
  const tape = vest.map(([y, rx, rz]) => [y, rx + .004, rz + .004]);
  for (const mid of [BACK, -BACK]){
    for (const o of [-.52, .52]) kt.round(C.stripe, loftG(tape, 2, mid + o - .1, mid + o + .1));                      // two braces up each side
    kt.round(C.stripe, loftG([[.2, .158, .106], [.24, .162, .109]], 9, mid - 1.22, mid + 1.22));                       // belt
  }
  kt.round(C.tape, loftG([[.205, .159, .107], [.235, .163, .11]], 9, BACK - 1.22, BACK + 1.22).translate(0, 0, .001)); // the silver center of the belt, on the back
  for (const x of [-.19, .19]) kt.round(C.shirt, ballG(.062, .06, .062, x, TL - .045, 0, 10, 7));                      // shoulders
  kt.round(C.skin, tubeG(V(0, TL - .02, -.01), V(0, TL + .09, -.03), .046, .042, 10));                                 // neck
  kt.build(torso);
  const shoulderL = V(.19, TL - .04, 0), shoulderR = V(-.19, TL - .04, 0);
  // head (counter-rotated to stay upright, turns to look at the marked pile)
  const head = new THREE.Group(); head.position.set(0, TL + .08, -.03); torso.add(head);
  const kh = new Kit();
  kh.round(C.skin, ballG(.092, .112, .102, 0, .1, -.01, 14, 10));                                                      // skull
  kh.round(C.skin, ballG(.07, .06, .06, 0, .045, -.045, 10, 6));                                                       // jaw and chin
  kh.round(C.skin, ballG(.016, .026, .022, 0, .09, -.112, 6, 5));                                                      // nose
  for (const x of [-.092, .092]) kh.round(C.skin, ballG(.012, .026, .018, x, .095, .0, 6, 5));                         // ears
  kh.round(C.hair, ballG(.094, .075, .09, 0, .085, .025, 12, 7));                                                      // hair showing under the helmet at the back
  // helmet: a long shell with dark vents, a visor, a red rear light and chin straps
  const shell = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * .56); shell.scale(.118, .118, .15); shell.translate(0, .135, .012); kh.round(C.helmet, shell);
  for (const x of [-.06, 0, .06]) for (const z of [-.06, .04]) kh.add(C.helmetDk, boxG(.026, .012, .07, x, .236 - Math.abs(x) * .32 - Math.abs(z - .0) * .12, z + .01, z < 0 ? -.3 : .32));
  kh.add(C.helmetDk, boxG(.2, .012, .055, 0, .165, -.145, .3));                                                        // visor
  kh.add('#ff3a2a', boxG(.045, .022, .01, 0, .13, .158, -.25));                                                        // rear light
  kh.add(C.helmetDk, boxG(.12, .03, .012, 0, .095, .152, -.1));                                                        // fit dial band
  kh.round(C.shades, loftG([[.1, .096, .108, -.012], [.132, .098, .11, -.012]], 8, -BACK - 1.25, -BACK + 1.25));        // wraparound sunglasses
  for (const x of [-.088, .088]){ kh.add(C.helmetDk, boxG(.008, .1, .012, x, .05, -.03, .35)); kh.add(C.helmetDk, boxG(.008, .1, .012, x, .05, .012, -.3)); }   // straps, a V under each ear
  kh.build(head);

  // limbs (posed by IK each frame)
  const legs = [1, -1].map(s => ({ s,
    thigh: limbMesh(C.skin, [[0, .066], [.3, .07], [.7, .058], [1, .048]]), shortsLeg: limbMesh(C.shorts, [[0, .08], [.5, .082], [.97, .074], [1, .066]]),
    shin: limbMesh(C.skin, [[0, .046], [.14, .05], [.3, .056], [.5, .05], [.8, .036], [1, .033]]),   // calf swells below the knee
    sock: limbMesh(C.sock, .04, .039), knee: new THREE.Mesh(new THREE.SphereGeometry(.052, 10, 7), MS(C.skin)),
    shoe: new THREE.Group() }));
  for (const L of legs){
    rider.add(L.thigh, L.shortsLeg, L.shin, L.sock, L.knee, L.shoe);
    const ks2 = new Kit();
    ks2.round(C.shoe, ballG(.044, .04, .075, 0, -.006, -.105, 10, 6)); ks2.round(C.shoe, ballG(.043, .05, .09, 0, .004, .0, 10, 6));   // toe box and heel cup
    ks2.add(C.sole, boxG(.088, .02, .255, 0, -.04, -.05)); ks2.add(C.sole, boxG(.05, .012, .1, 0, .03, -.09, .32));                  // sole, laces
    ks2.round(C.sock, tubeG(V(0, .02, .03), V(0, .075, .04), .04, .038, 8)); ks2.add(C.refl, boxG(.04, .03, .006, 0, .01, .088));     // ankle cuff, heel reflector
    ks2.build(L.shoe);
  }
  const arms = [1, -1].map(s => ({ s,
    upper: limbMesh(C.skin, [[0, .046], [.35, .049], [1, .04]]), sleeve: limbMesh(C.shirt, [[0, .06], [.9, .056], [1, .05]]), fore: limbMesh(C.skin, [[0, .039], [.25, .043], [.7, .033], [1, .03]]),
    elbow: new THREE.Mesh(new THREE.SphereGeometry(.041, 10, 7), MS(C.skin)), hand: new THREE.Group() }));
  for (const A of arms){
    // glove: palm, fingers curled over the grip, thumb, a cuff at the wrist (built along the forearm's axis, +y toward the fingers)
    const kg = new Kit(); kg.round(C.glove, ballG(.04, .05, .03, 0, .01, 0, 8, 6)); kg.round(C.glove, ballG(.036, .03, .028, 0, .05, -.018, 8, 5)); kg.round(C.glove, ballG(.014, .028, .014, -A.s * .04, .015, -.012, 6, 4));
    kg.round('#55565c', tubeG(V(0, -.05, 0), V(0, -.02, 0), .034, .036, 8)); kg.build(A.fist = new THREE.Group());
    // the same glove open, fingers spread, for a wave (gesture())
    const ko = new Kit(); ko.round(C.glove, ballG(.042, .05, .02, 0, .02, 0, 8, 6));
    for (let i = 0; i < 4; i++){ const x = (i - 1.5) * .02; ko.round(C.glove, tubeG(V(x, .055, 0), V(x * 1.6, .135 - Math.abs(i - 1.5) * .014, -.004), .011, .009, 6)); }
    ko.round(C.glove, tubeG(V(-A.s * .032, .005, -.006), V(-A.s * .078, .055, -.014), .012, .01, 6));
    ko.round('#55565c', tubeG(V(0, -.05, 0), V(0, -.02, 0), .034, .036, 8)); ko.build(A.open = new THREE.Group()); A.open.visible = false;
    A.hand.add(A.fist, A.open);
    rider.add(A.upper, A.sleeve, A.fore, A.elbow, A.hand);
  }
  // a spray can for TAG (gesture('spray')): silver, a band in the paint's color, the nozzle facing -z; hidden till then
  const can = new THREE.Group(), ksc = new Kit(); can.visible = false;
  ksc.round('#c9ccd2', tubeG(V(0, -.075, 0), V(0, .045, 0), .032, .032, 12)); ksc.round('#c9ccd2', ballG(.032, .026, .032, 0, .045, 0, 12, 6));
  ksc.round('#e8e8ea', tubeG(V(0, .062, 0), V(0, .084, 0), .009, .009, 8)); ksc.add('#e8e8ea', boxG(.018, .014, .024, 0, .084, -.006));
  ksc.build(can);
  const band = new THREE.Mesh(tubeG(V(0, -.06, 0), V(0, .02, 0), .0335, .0335, 12), new THREE.MeshLambertMaterial({color: '#ff3a6a'})); can.add(band);
  rider.add(can);

  // blob shadow (unlit, under the whole bike)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(.42, 1, 1.05),
    new THREE.MeshBasicMaterial({color: '#000000', transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  shadow.position.set(0, .025, -.02); shadow.renderOrder = 1; g.add(shadow);

  // headlight beam
  const lamp = new THREE.SpotLight('#fff1c8', 0, 34, .5, .55, 1.2); lamp.position.set(0, 1.0, -.6);
  const tgt = new THREE.Object3D(); tgt.position.set(0, -1.2, -12); g.add(tgt); lamp.target = tgt; g.add(lamp);

  g.userData = {body, wheels: [frontW, rearW], head: lamp,
    rig: {steer, crank, pedals, rider, torso, shoulders: [shoulderL, shoulderR], headG: head, legs, arms, rackFlags, lens, shadow,
      can, canBand: band, spray: {on: false, pos: V(0, 0, 0), dir: V(0, 0, -1)}}};
  return g;
}

// ---- gestures (asked for by a level: downtown's WAVE and TAG) --------------------------------
// gesture('wave', to): the hand on the side of `to` (a world point) goes up open over the shoulder and waves from the
// elbow (Adam: "I need to see the rider raise a hand and actually indicate with a wave motion"). gesture('spray', to,
// dur, color): that hand holds a spray can out at `to`, scribbling a little; while it is up, rig.spray holds the
// nozzle's world place and the direction to `to` for the mist (downtown/mist.js). The rider looks at `to` and turns a
// little toward it. `to` is kept, not copied, so the caller can move it with what it points at (a runner). A flag
// throw on the same side takes the hand first.
export function gesture(kind, to, dur = 1.5, color){
  const up = P.gk === kind && P.gt > .2 && P.gt < P.gd - .3;   // already up doing it: stay up, no drop to the bar and back
  Object.assign(P, {gk: kind, gt: up ? .2 : 0, gd: dur, gto: to});
  if (color && W.bike) W.bike.userData.rig.canBand.material.color.set(color);
}

// ---- animation ----------------------------------------------------------------------------
const P = {crank: 0, lean: 0, steer: 0, lastPh: 0, look: 0, twist: 0, throwT: -1, throwSide: 1, pitch: 0, gk: null, gt: 0, gd: 0, gs: 1, gto: V(0, 0, 0)};
const seen = new WeakSet();
const _hip = V(0, 0, 0), _a = V(0, 0, 0), _t = V(0, 0, 0), _j = V(0, 0, 0), _e = V(0, 0, 0), _p = V(0, 0, 0), _pole = V(0, 0, 0), _w = V(0, 0, 0);
const _g = V(0, 0, 0), _h = V(0, 0, 0), _n = V(0, 0, 0), _o = V(0, 0, 0);
const THIGH = .45, SHIN = .45, UPPER = .29, FORE = .27, LEAN_FWD = .58;
const smooth = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
const ss = t => t * t * (3 - 2 * t);

// Hand target while throwing: wind up behind the shoulder, fling out to the pile's side, return.
function throwHand(t, side, grip, out){
  const wind = _e.set(side * .3, 1.78, .12), rel = _p.set(side * .78, 1.5, -.25);
  if (t < .09) return out.lerpVectors(grip, wind, ss(t / .09));
  if (t < .2) return out.lerpVectors(wind, rel, ss((t - .09) / .11));
  if (t < .27) return out.copy(rel);
  return out.lerpVectors(rel, grip, ss(Math.min(1, (t - .27) / .2)));
}

export function poseBike(dt){
  const bike = W.bike, u = bike.userData, R = u.rig, body = u.body;
  const v = G.pv, playing = G.st === 'play' || G.st === 'title';

  // lean from turn rate (v * yaw rate), with a wobble right after a crash
  const yawRate = dt > 0 ? (G.ph - P.lastPh) / dt : 0; P.lastPh = G.ph;
  const leanT = Math.max(-.5, Math.min(.5, yawRate * v * .03 + G.ph * .25));
  if (dt > 0){ P.lean = smooth(P.lean, leanT, 7, dt); P.steer = smooth(P.steer, Math.max(-.5, Math.min(.5, yawRate * .12)), 10, dt); }
  const wob = G.inv > .9 ? Math.sin(G.time * 28) * .16 * (G.inv - .9) : 0;
  P.pitch = smooth(P.pitch, Math.asin(Math.max(-.3, Math.min(.3, tf.y))), 8, dt || 1);
  body.rotation.set(P.pitch, 0, -P.lean + wob);
  R.steer.quaternion.setFromAxisAngle(STEER_AXIS, -P.steer);
  R.shadow.position.x = P.lean * .5;

  // wheels and cranks (cadence follows speed, capped; coast while braking)
  for (const w of u.wheels) w.rotation.x -= v * dt / WR;
  const braking = G.st === 'play' && keys.ArrowDown;
  if (!braking && playing) P.crank -= Math.min(13, v / WR / 2.6) * dt;
  else if (dt > 0){ const lvl = Math.round(P.crank / Math.PI) * Math.PI + Math.PI / 2; P.crank = smooth(P.crank, lvl, 4, dt); }
  R.crank.rotation.x = P.crank;

  // flags waving on the rack; show only this level's flags
  const fl = W.level ? W.level.flags : [];
  R.rackFlags.forEach((f, i) => { f.visible = fl.includes(i); f.userData.cloth.rotation.y = Math.sin(G.time * 9 + i * 1.7) * .35 - .2; });
  R.lens.material.color.set(u.head.intensity > 0 ? '#ffffff' : '#d8d0a8');

  // new thrown flag? start a throw toward its side
  bike.updateMatrixWorld();
  const fo = W.flagsOut;
  for (let i = fo.length - 1; i >= 0 && !seen.has(fo[i]); i--){
    seen.add(fo[i]); if (i === fo.length - 1){ P.throwT = 0; P.throwSide = body.worldToLocal(_w.copy(fo[i].to)).x >= 0 ? 1 : -1; }
  }
  if (P.throwT >= 0){ P.throwT += dt; if (P.throwT > .5) P.throwT = -1; }
  P.cheer = smooth(P.cheer || 0, u.cheer || 0, 5, dt);   // set by game/finale.js
  P.duck = smooth(P.duck || 0, u.duck || 0, 9, dt);     // set by a level: tucked down low under something (Scenic's leaning poles)
  const throwing = P.throwT >= 0, thr = throwing ? Math.sin(Math.min(1, P.throwT / .3) * Math.PI) : 0;
  // a gesture (gesture()): eases in, holds, eases out, on the side of its target (_g, body-local)
  let gw = 0;
  if (P.gk){ P.gt += dt; if (P.gt >= P.gd) P.gk = null; else { gw = ss(Math.max(0, Math.min(1, P.gt / .2, (P.gd - P.gt) / .3))); body.worldToLocal(_g.copy(P.gto)); P.gs = _g.x >= 0 ? 1 : -1; } }
  const gOn = gw > 0 && !(throwing && P.throwSide === P.gs), wave = gOn && P.gk === 'wave', spray = gOn && P.gk === 'spray';

  // look at the marked pile
  let lookT = 0;
  if (W.marker && W.marker.visible){ body.worldToLocal(_w.copy(W.marker.position)); lookT = Math.max(-1.1, Math.min(1.1, Math.atan2(-_w.x, -_w.z))); }
  if (throwing) lookT = -P.throwSide * .9;
  else if (gw > 0) lookT += (Math.max(-1.2, Math.min(1.2, Math.atan2(-_g.x, -_g.z))) - lookT) * gw;
  P.look = smooth(P.look, lookT, 6, dt || 1);
  P.twist = smooth(P.twist, throwing ? -P.throwSide * .45 * thr : gOn ? -P.gs * (spray ? .3 : .12) * gw : 0, 14, dt || 1);

  // hips on the saddle, pedaling bob and sway; torso leans forward and a little into turns
  const c = P.crank;
  _hip.set(Math.sin(c) * .012, SADDLE.y + .07 + Math.abs(Math.cos(c)) * .008 * Math.min(1, v / 6) - P.duck * .05, SADDLE.z - .02 + P.duck * .06);
  R.torso.position.copy(_hip);
  R.torso.rotation.set(-LEAN_FWD + thr * .15 + P.cheer * .3 + (wave ? .2 : spray ? .1 : 0) * gw - P.duck * .62, P.twist, -P.lean * .3 + Math.sin(c) * .025 * Math.min(1, v / 6));
  R.headG.rotation.set(LEAN_FWD - .15 - thr * .15 + P.duck * .5, P.look, P.lean * .3);
  R.torso.updateMatrix();

  // legs: hip -> ankle above the pedal
  for (const L of R.legs){
    const s = L.s, ang = c + (s > 0 ? 0 : Math.PI);
    _p.set(s * .15, BB.y - CRANK * Math.cos(ang), BB.z - CRANK * Math.sin(ang));
    R.pedals[s > 0 ? 0 : 1].position.copy(_p);
    _a.set(s * .1, 0, 0).applyMatrix4(R.torso.matrix);
    _t.copy(_p); _t.y += .075; _t.z += .045; _t.x = s * .13;
    _pole.set(s * .15, .1, -1);
    ik(_a, _t, THIGH, SHIN, _pole, _j, _t);
    aim(L.thigh, _a, _j); aim(L.shortsLeg, _a, _j, -.05, .55); aim(L.shin, _j, _t); aim(L.sock, _j, _t, .78, 1.02); L.knee.position.copy(_j);
    L.shoe.position.set(_p.x, _p.y + .045, _p.z - .0); L.shoe.rotation.set(Math.sin(ang) * .18 - .05, 0, 0);
  }

  // arms: shoulder -> grip (or the throw path)
  for (const A of R.arms){
    const s = A.s;
    _a.copy(R.shoulders[s > 0 ? 0 : 1]).applyMatrix4(R.torso.matrix);
    // grips turn with the bars
    _t.set(s * GRIP.x, GRIP.y, GRIP.z).sub(HB).applyQuaternion(R.steer.quaternion).add(HB);
    if (throwing && s === P.throwSide) throwHand(P.throwT, s, _t.clone(), _t);
    else if (gOn && s === P.gs){
      if (wave){ const ph = P.gt * 12.5; _t.lerp(_h.set(s * (.45 + .11 * Math.sin(ph)), 1.93 + .025 * Math.cos(ph * 2), -.1), gw); }   // up over the head, rocking from the elbow
      else {   // spray: the arm out at the target (never across the body or behind it), the can scribbling a little
        _n.subVectors(_g, _a).normalize(); if (s * _n.x < .4) _n.x = s * .4; _n.z = Math.min(_n.z, -.2); _n.y = Math.max(-.3, Math.min(.5, _n.y)); _n.normalize();
        _h.copy(_a).addScaledVector(_n, .5); _h.x += .03 * Math.sin(P.gt * 17); _h.y += .025 * Math.sin(P.gt * 11 + 1); _t.lerp(_h, gw);
      }
    }
    else if (s > 0 && P.cheer > .01) _t.lerp(_e.set(.34, 1.96 + Math.sin(G.time * 7) * .05, -.02), ss(P.cheer));   // finale: right fist in the air, pumping
    _pole.set(s * .55, -.7, .45);
    ik(_a, _t, UPPER, FORE, _pole, _j, _t);
    aim(A.upper, _a, _j); aim(A.sleeve, _a, _j, -.08, .5); aim(A.fore, _j, _t); A.elbow.position.copy(_j);
    A.hand.position.copy(_t); A.hand.quaternion.copy(A.fore.quaternion);
    const open = wave && s === P.gs && gw > .35; A.open.visible = open; A.fist.visible = !open;
    if (s === P.gs){   // the spray can in that hand, its nozzle (local -z) at the target
      R.can.visible = spray && gw > .3; R.spray.on = spray && gw > .9;
      if (R.can.visible){
        _o.subVectors(_g, _t).normalize(); _m.lookAt(_w.set(0, 0, 0), _o, UP); R.can.quaternion.setFromRotationMatrix(_m);
        R.can.position.copy(_t).addScaledVector(_o, .025); R.can.position.y -= .01;
        R.spray.pos.set(0, .084, -.02).applyQuaternion(R.can.quaternion).add(R.can.position); R.rider.localToWorld(R.spray.pos);
        R.spray.dir.subVectors(P.gto, R.spray.pos).normalize();
      }
    }
  }
}
