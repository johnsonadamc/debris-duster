// The player: a rider on a commuter e-bike. Built facing -z, sizes in meters (1.78 m rider,
// 27.5" fat-ish tires, down-tube battery, hub motor, panniers and the flags in rack tubes).
// Procedural rig: the legs and arms are solved with two-bone IK every frame, so the feet stay
// on the pedals and the hands on the grips; a flag throw takes one hand off the bar.
// makeBike() builds it; poseBike(dt) animates it after render/camera.js has placed the group.
// userData: body (leans/pitches), wheels (spin), head (SpotLight headlight; intensity set per level).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from '../render/materials.js';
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
  shoe: '#3a3632', sole: '#d8d4c8', glove: '#2b2b2f', helmet: '#f1f1ea', helmetDk: '#3a3d48', shades: '#101014'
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
class Kit {
  constructor(){ this.p = {}; }
  add(col, g){ (this.p[col] ||= []).push(g); return this; }
  build(parent){ for (const c in this.p){ const m = new THREE.Mesh(mergeGeometries(this.p[c]), M(c)); parent.add(m); } this.p = {}; return parent; }
}

// A limb segment: unit-length geometry along +y, scaled and aimed at runtime with aim().
function limbMesh(col, ra, rb, sides = 6){ const g = new THREE.CylinderGeometry(rb, ra, 1, sides, 1); g.translate(0, .5, 0); return new THREE.Mesh(g, M(col)); }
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
  k.add(C.tire, ringG(WR - .045, .045, 0, 0, Math.PI * 2, 0, 5, 18));
  k.add(C.rim, ringG(WR - .085, .018, 0, 0, Math.PI * 2, 0, 3, 18));
  for (let i = 0; i < 6; i++){ const g = new THREE.BoxGeometry(.008, (WR - .09) * 2, .008); g.rotateX(i * Math.PI / 6); k.add(C.alloy, g); }
  if (rear) k.add(C.motor, cylX(.085, .1, 0, 0, 0, 10)); else k.add(C.alloy, cylX(.03, .1, 0, 0, 0, 6));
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
  k.add(C.frame, tubeG(HB, BB, .042, .036, 6));                         // down tube (holds the battery)
  k.add(C.frame, tubeG(V(0, .86, -.41), V(0, .66, .16), .026, .024));   // low top tube (mid-step)
  k.add(C.frame, tubeG(BB, ST, .028, .026));                            // seat tube
  k.add(C.frame, tubeG(HB, HT, .034, .034, 7));                         // head tube
  for (const x of [-.055, .055]){
    k.add(C.frameDk, tubeG(V(x * .4, BB.y, BB.z), V(x, RA.y, RA.z), .014, .012, 5)); // chain stays
    k.add(C.frameDk, tubeG(V(x * .4, ST.y, ST.z), V(x, RA.y, RA.z), .013, .011, 5)); // seat stays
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
  k.add(C.saddle, boxG(.17, .06, .27, 0, SADDLE.y, SADDLE.z + .01, .08));
  k.add(C.saddle, boxG(.09, .05, .1, 0, SADDLE.y, SADDLE.z - .14, .08));
  // chain and chainring
  k.add('#55565c', barG(V(.07, BB.y + .095, BB.z), V(.07, RA.y + .045, RA.z), .012, .012));
  k.add('#55565c', barG(V(.07, BB.y - .095, BB.z), V(.07, RA.y - .045, RA.z), .012, .012));
  k.add(C.alloy, cylX(.1, .012, .075, BB.y, BB.z, 12));
  // rear fender, panniers, taillight
  k.add(C.black, ringG(WR + .03, .022, RA.y, RA.z, 2.4, .45, 3, 10));
  for (const x of [-.135, .135]){
    k.add(C.pannier, boxG(.07, .26, .3, x, .62, .6)); k.add(C.pannierDk, boxG(.08, .07, .31, x, .73, .6));
    k.add('#d8dcc0', boxG(.075, .02, .2, x * 1.05, .58, .72));                       // reflective strip
    k.add(C.black, tubeG(V(x * .95, .55, .8), V(x * 1.1, .85, .84), .02, .02, 5));    // flag holder tube
  }
  k.build(body);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(.09, .04, .02), new THREE.MeshBasicMaterial({color: '#ff2020'})); tail.position.set(0, .74, .86); body.add(tail);
  const rackFlags = buildRackFlags(body);

  // wheels
  const rearW = buildWheel(true); rearW.position.copy(RA); body.add(rearW);

  // steering assembly: pivots about the head tube; holds fork, front wheel, fender, bars, lamp
  const steer = new THREE.Group(); steer.position.copy(HB); body.add(steer);
  const rel = v => v.clone().sub(HB);
  const ks = new Kit();
  for (const x of [-.05, .05]) ks.add(C.alloy, tubeG(V(x * .7, 0, 0), rel(V(x, FA.y, FA.z)), .02, .014, 5)); // fork legs
  ks.add(C.alloy, boxG(.12, .04, .05, 0, 0, 0));
  ks.add(C.black, ringG(WR + .03, .022, FA.y - HB.y, FA.z - HB.z, 2.1, .55, 3, 10));
  const BC = V(0, 1.06, -.46);
  ks.add(C.black, tubeG(rel(HT), rel(BC), .018, .016, 5));             // stem riser
  for (const s of [-1, 1]){
    ks.add(C.black, tubeG(rel(BC), rel(V(s * .2, 1.09, -.44)), .013, .013, 5));
    ks.add(C.black, tubeG(rel(V(s * .2, 1.09, -.44)), rel(V(s * .34, 1.1, -.39)), .013, .013, 5));
    ks.add(C.glove, tubeG(rel(V(s * .25, 1.095, -.425)), rel(V(s * .34, 1.1, -.39)), .02, .02, 6)); // grips
  }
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
  const pedals = [1, -1].map(() => { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, .022, .07), M(C.black)); body.add(p); return p; });

  // ---- rider ----
  const rider = new THREE.Group(); body.add(rider);
  // pelvis + torso group (pivots at the hips)
  const torso = new THREE.Group(); rider.add(torso);
  const kt = new Kit(), TL = .52;
  const torsoG = (r0, r1, y0, y1, sides = 7) => { const tg = new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1); tg.translate(0, (y0 + y1) / 2, 0); tg.scale(1, 1, .62); return tg; };
  kt.add(C.shorts, torsoG(.155, .15, -.06, .1));
  kt.add(C.shirt, torsoG(.15, .17, .08, TL - .02));
  kt.add(C.vest, torsoG(.158, .182, .12, TL - .09));
  kt.add(C.stripe, torsoG(.161, .166, .2, .235)); kt.add(C.stripe, torsoG(.169, .176, .34, .375));
  kt.add(C.shirt, torsoG(.17, .09, TL - .03, TL + .02));              // shoulders slope to the neck
  kt.add(C.skin, tubeG(V(0, TL - .02, -.01), V(0, TL + .08, -.03), .045, .042, 6)); // neck
  kt.build(torso);
  const shoulderL = V(.19, TL - .04, 0), shoulderR = V(-.19, TL - .04, 0);
  // head (counter-rotated to stay upright, turns to look at the marked pile)
  const head = new THREE.Group(); head.position.set(0, TL + .08, -.03); torso.add(head);
  const kh = new Kit();
  const skull = new THREE.SphereGeometry(1, 8, 6); skull.scale(.095, .115, .105); skull.translate(0, .1, -.01); kh.add(C.skin, skull);
  const shell = new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI * .55); shell.scale(.118, .12, .145); shell.translate(0, .13, .01); kh.add(C.helmet, shell);
  kh.add(C.helmetDk, boxG(.03, .02, .24, 0, .238, .01));               // vent ridge
  kh.add(C.helmetDk, boxG(.2, .015, .05, 0, .16, -.14, .3));            // visor
  kh.add(C.shades, boxG(.18, .035, .03, 0, .115, -.105));
  kh.add(C.helmetDk, boxG(.012, .1, .012, .09, .06, -.01)); kh.add(C.helmetDk, boxG(.012, .1, .012, -.09, .06, -.01)); // straps
  kh.build(head);

  // limbs (posed by IK each frame)
  const legs = [1, -1].map(s => ({ s,
    thigh: limbMesh(C.skin, .062, .05), shortsLeg: limbMesh(C.shorts, .078, .072, 7), shin: limbMesh(C.skin, .05, .036),
    sock: limbMesh(C.sock, .04, .038), knee: new THREE.Mesh(new THREE.SphereGeometry(.054, 6, 4), M(C.skin)),
    shoe: new THREE.Group() }));
  for (const L of legs){
    rider.add(L.thigh, L.shortsLeg, L.shin, L.sock, L.knee, L.shoe);
    const ks2 = new Kit(); ks2.add(C.shoe, boxG(.085, .065, .24, 0, .0, -.05)); ks2.add(C.sole, boxG(.09, .02, .25, 0, -.04, -.05)); ks2.build(L.shoe);
  }
  const arms = [1, -1].map(s => ({ s,
    upper: limbMesh(C.skin, .045, .04), sleeve: limbMesh(C.shirt, .058, .054), fore: limbMesh(C.skin, .04, .032),
    elbow: new THREE.Mesh(new THREE.SphereGeometry(.041, 6, 4), M(C.skin)), hand: new THREE.Mesh(new THREE.BoxGeometry(.07, .05, .09), M(C.glove)) }));
  for (const A of arms) rider.add(A.upper, A.sleeve, A.fore, A.elbow, A.hand);

  // blob shadow (unlit, under the whole bike)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(.42, 1, 1.05),
    new THREE.MeshBasicMaterial({color: '#000000', transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  shadow.position.set(0, .025, -.02); shadow.renderOrder = 1; g.add(shadow);

  // headlight beam
  const lamp = new THREE.SpotLight('#fff1c8', 0, 34, .5, .55, 1.2); lamp.position.set(0, 1.0, -.6);
  const tgt = new THREE.Object3D(); tgt.position.set(0, -1.2, -12); g.add(tgt); lamp.target = tgt; g.add(lamp);

  g.userData = {body, wheels: [frontW, rearW], head: lamp,
    rig: {steer, crank, pedals, rider, torso, shoulders: [shoulderL, shoulderR], headG: head, legs, arms, rackFlags, lens, shadow}};
  return g;
}

// ---- animation ----------------------------------------------------------------------------
const P = {crank: 0, lean: 0, steer: 0, lastPh: 0, look: 0, twist: 0, throwT: -1, throwSide: 1, pitch: 0};
const seen = new WeakSet();
const _hip = V(0, 0, 0), _a = V(0, 0, 0), _t = V(0, 0, 0), _j = V(0, 0, 0), _e = V(0, 0, 0), _p = V(0, 0, 0), _pole = V(0, 0, 0), _w = V(0, 0, 0);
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
  const throwing = P.throwT >= 0, thr = throwing ? Math.sin(Math.min(1, P.throwT / .3) * Math.PI) : 0;

  // look at the marked pile
  let lookT = 0;
  if (W.marker && W.marker.visible){ body.worldToLocal(_w.copy(W.marker.position)); lookT = Math.max(-1.1, Math.min(1.1, Math.atan2(-_w.x, -_w.z))); }
  if (throwing) lookT = -P.throwSide * .9;
  P.look = smooth(P.look, lookT, 6, dt || 1);
  P.twist = smooth(P.twist, throwing ? -P.throwSide * .45 * thr : 0, 14, dt || 1);

  // hips on the saddle, pedaling bob and sway; torso leans forward and a little into turns
  const c = P.crank;
  _hip.set(Math.sin(c) * .012, SADDLE.y + .07 + Math.abs(Math.cos(c)) * .008 * Math.min(1, v / 6), SADDLE.z - .02);
  R.torso.position.copy(_hip);
  R.torso.rotation.set(-LEAN_FWD + thr * .15 + P.cheer * .3, P.twist, -P.lean * .3 + Math.sin(c) * .025 * Math.min(1, v / 6));
  R.headG.rotation.set(LEAN_FWD - .15 - thr * .15, P.look, P.lean * .3);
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
    else if (s > 0 && P.cheer > .01) _t.lerp(_e.set(.34, 1.96 + Math.sin(G.time * 7) * .05, -.02), ss(P.cheer));   // finale: right fist in the air, pumping
    _pole.set(s * .55, -.7, .45);
    ik(_a, _t, UPPER, FORE, _pole, _j, _t);
    aim(A.upper, _a, _j); aim(A.sleeve, _a, _j, -.08, .5); aim(A.fore, _j, _t); A.elbow.position.copy(_j);
    A.hand.position.copy(_t); A.hand.quaternion.copy(A.fore.quaternion);
  }
}
