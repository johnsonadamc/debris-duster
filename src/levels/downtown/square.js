// The square at the top of the hill (Lee Square, between Palafox's two forks; the drive takes the west fork with the
// square on its left) and Adam's set piece in it: the monument from his photo (a tall granite shaft in five blocks on a
// rock-faced die and stepped base, a soldier on top; the inscriptions are NOT reproduced, the panels are blank stone)
// being taken down. A yellow all-terrain crane stands in the fork's left lane on its outriggers. As the rider comes
// down the fork the soldier is lifted off the shaft, swung out over the trees and lowered onto a flatbed parked ahead
// in the closed lane. The lift follows the rider's place on the street, not the clock, so whoever rides by sees all of
// it, slow or boosting. The closed lane (cones, the crane, the flatbed) is a hazard: keep right, in the bike lane.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { worldAt, place } from '../../world/track.js';
import { Solid, paintMat, workerGeo, coneGeo, drumGeo } from '../../world/models.js';
import { P, seg, fr, GEO, defMat, signMat } from '../12th-avenue/kit.js';
import { quad } from '../12th-avenue/street.js';
import { liveOak } from '../12th-avenue/flora.js';
import { sAt, stopAt } from './route.js';
import { SQ, sqWest, sqEast, RH, flatMap, acorn } from './street.js';
import { figure, phone, person, clothMat } from './people.js';

export const MON = {k:11.2, x:-16.5};            // the monument, in the square, a little west of its middle
const CRANE = {k:10.95, x:-2.6}, BED = {k:12.75, x:-2.4};   // the crane's turntable and the flatbed's deck
export const CLOSED = {k0:9.0, k1:10.25, k2:13.7, k3:14.35, x:1.0};   // lane closure: taper in, closed, taper out; cone line x
const Y = .14;                                    // the square's island stands a curb above the street

// ---------------------------------------------------------------- the monument
const STONE = '#c3bcab', STONE2 = '#b8b09e', ROUGH = 'rough#c9c1ae';
export function buildMonument(){
  GEO.frust ||= new THREE.CylinderGeometry(Math.SQRT1_2 * .92, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);   // a square block, 8% narrower at the top
  const blank = signMat('monPanel', 64, 128, (g, w, h) => { g.fillStyle = '#d2cbbb'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,110,96,.16)'; for (let y = 14; y < h - 10; y += 7) g.fillRect(8 + (y * 7) % 5, y, w - 16 - (y * 3) % 9, 2); g.strokeStyle = '#b3ab98'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); });
  const s = sAt(MON.k); fr(s, MON.x, Y);
  // the plaza: a concrete pad with a brick edge (Adam's photo), then a ring of brick
  P('box', '#cfcabd', 0, .04, 0, 12, .08, 12); for (const [x, z, w, d] of [[0, 6.35, 12.7, .7], [0, -6.35, 12.7, .7], [6.35, 0, .7, 12], [-6.35, 0, .7, 12]]) P('box', '#8a4a3a', x, .06, z, w, .12, d);
  let y = .08;
  const blk = (w, h, mat = ROUGH) => { P('box', mat, 0, y + h / 2, 0, w, h, w); y += h; };
  blk(4.2, .9); blk(3.35, .85, 'smooth#c6bfae');
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2; P('box', '#d0c9b8', Math.sin(a) * 1.69, y - .42, Math.cos(a) * 1.69, i % 2 ? .02 : 2.4, .42, i % 2 ? 2.4 : .02); }   // the lettered band, left blank
  blk(2.65, .55, 'smooth#c6bfae'); P('frust', 'smooth#c6bfae', 0, y + .15, 0, 2.65, .3, 2.65); y += .3;
  blk(2.05, 3.4);                                                                  // the rock-faced die
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2; P('box', blank, Math.sin(a) * 1.04, y - 1.75, Math.cos(a) * 1.04, i % 2 ? .03 : 1.05, 1.95, i % 2 ? 1.05 : .03, 0, i % 2 ? 0 : 0, 0); }   // inscription panels: blank stone
  blk(2.3, .22, 'smooth#c6bfae'); P('frust', 'smooth#c6bfae', 0, y + .25, 0, 2.2, .5, 2.2); y += .5; blk(1.42, .2, 'smooth#cdc6b5');
  // the shaft, five blocks with dark joints between them
  const top = y + 6.4; P('box', '#5a554c', 0, (y + top) / 2, 0, 1.0, top - y, 1.0);
  for (let i = 0; i < 5; i++){ const w0 = 1.24 - i * .055, h = 1.24; P('frust', i % 2 ? STONE : STONE2, 0, y + .02 + h / 2, 0, w0, h, w0); y += h + .04; }
  P('box', 'smooth#cdc6b5', 0, y + .12, 0, 1.18, .24, 1.18); P('frust', 'smooth#cdc6b5', 0, y + .33, 0, 1.0, .18, 1.0); y += .42;
  return {s, y:y + Y};
}
// The soldier and his little plinth, one mesh, so the crane can carry him (feet at y = 0).
function soldierMesh(){
  const S = new Solid(), st = '#c9c2b1';
  S.box('#bfb8a6', .78, .3, .78, 0, .15, 0);
  S.at(0, .3, 0, 0, 0, 0, () => S.at(0, 0, 0, 0, 0, 0, () => person(S, {skin:st, hair:st, pants:st, shoes:st, shirt:st, skirt:st, hairStyle:'cap', cap:st, pose:'hold', build:1.05, face:false, sleeves:'elbow',
    extra:(S2, h) => { const mx = (h[0][0] + h[1][0]) / 2, my = (h[0][1] + h[1][1]) / 2, mz = (h[0][2] + h[1][2]) / 2; S2.cyl(st, .03, .025, [mx, .05, mz - .05], [mx, my + .25, mz], 5); S2.box(st, .07, .55, .05, mx, .35, mz - .06); } })));
  const g = S.geometry(); g.scale(1.55, 1.55, 1.55);   // larger than life, as such figures are: it reads from the street
  const m = new THREE.Mesh(g, clothMat()); return m;
}

// ---------------------------------------------------------------- the crane
const YEL = '#f2c21a', DK = '#2a2c30', GR = '#7c8086';
function carrierGeo(){
  const S = new Solid();
  S.box(YEL, 2.5, .9, 11.6, 0, 1.25, 0, 0, 0, 0, 1); S.box(DK, 2.3, .5, 11.2, 0, .75, 0);
  for (const z of [-4.3, -2.9, 2.4, 3.8, 5.1]) for (const sx of [-1, 1]) S.wheel(sx * 1.05, z, .62, .48, sx, '#c9ccd2', 12, 6);
  for (const z of [-4.3, -2.9, 2.4, 3.8, 5.1]) for (const sx of [-1, 1]) S.fender(YEL, sx * .82, sx * 1.32, .66, z, .72, .2, Math.PI - .2, 7, 1);
  S.at(-.55, 0, -5.4, 0, 0, 0, () => { S.box(YEL, 1.25, 1.55, 1.7, 0, 2.1, 0, 0, 0, 0, 1); S.box('#3d586c', 1.27, .8, 1.2, 0, 2.45, -.12, 0, 0, 0, 2); S.box('#3d586c', 1.0, .7, .05, 0, 2.4, -.87, 0, 0, 0, 2); });   // the driver's cab, front left
  S.box('#1c1c1e', 2.5, .25, .3, 0, .9, -5.85); for (const sx of [-1, 1]) S.box('#ffe9a8', .3, .14, .05, sx * .9, 1.15, -5.87, 0, 0, 0, 2);
  for (const z of [-5.75, 5.75]) for (let i = 0; i < 5; i++) S.box(i % 2 ? '#141416' : '#f2f2ee', .5, .9, .04, -1 + i * .5, 1.25, z * 1.004, 0, 0, .7);
  // outriggers out on both sides, front and rear, down on timber mats
  // (spread 3 m each side: the right pads stop at the cone line; the left ones stand up on the square's curb)
  for (const z of [-4.9, 3.1]) for (const sx of [-1, 1]){ const fy = sx < 0 ? Y : 0; S.box(GR, 2.9, .34, .42, sx * 1.75, 1.25, z, 0, 0, 0, 1); S.box(YEL, .36, 1.3 - fy, .36, sx * 3.0, .7 + fy / 2, z, 0, 0, 0, 1); S.cyl(GR, .3, .3, [sx * 3.0, .12 + fy, z], [sx * 3.0, .22 + fy, z], 10); for (let i = 0; i < 3; i++) S.box('#7a5a3a', 1.2, .12, .26, sx * 3.0, .06 + fy, z - .3 + i * .3); }
  S.cyl(DK, 1.35, 1.35, [0, 1.7, 2.2], [0, 1.95, 2.2], 16);   // slewing ring
  return S.geometry();
}
function upperGeo(){                               // turntable house, operator's cab, counterweight; boom pivot at (0, 3.4, -.6)
  const S = new Solid();
  S.box(YEL, 2.3, 1.4, 4.6, 0, 2.65, .8, 0, 0, 0, 1);
  S.box(GR, 2.2, 1.3, 1.6, 0, 3.1, 3.4, 0, 0, 0, 1); S.box(DK, 2.25, .12, 1.65, 0, 3.8, 3.4);
  S.at(-1.55, 0, -.4, 0, 0, 0, () => { S.box(YEL, .95, 1.6, 2.0, 0, 3.0, 0, 0, 0, 0, 1); S.box('#3d586c', .97, 1.0, 1.4, 0, 3.25, -.2, 0, 0, 0, 2); S.box('#3d586c', .8, .9, .05, 0, 3.2, -1.01, 0, 0, 0, 2); });
  for (const sx of [-1, 1]) S.box(YEL, .25, 1.3, 1.2, sx * .75, 3.6, -.6, 0, 0, 0, 1);
  S.box('#141416', .8, .1, 1.4, .3, 3.42, 2.2);   // walkway
  return S.geometry();
}
const SECS = [[0, 11, 1.2, 1.45, YEL], [8.6, 19.2, 1.0, 1.22, YEL], [16.8, 27.2, .82, 1.0, YEL], [24.9, 34, .66, .8, '#f4f2ea']];
function boomGeo(){                               // telescoped sections along -z from the pivot, head sheaves at z = -34
  const S = new Solid();
  for (const [a, b, w, h, c] of SECS) S.box(c, w, h, b - a, 0, 0, -(a + b) / 2, 0, 0, 0, 1);
  S.box(DK, .9, 1.0, 1.4, 0, -.1, -34.4); for (const x of [-.25, .25]) S.cyl(GR, .45, .45, [x - .08, -.1, -34.8], [x + .08, -.1, -34.8], 12);
  S.box('#141416', .05, .05, 30, .5, .7, -17); for (let i = 0; i < 4; i++) S.box('#f2f2ee', 1.22, .12, .3, 0, .74, -2 - i * 2.4, 0, 0, 0, 1);
  return S.geometry();
}
function hookGeo(){ const S = new Solid(); S.box(YEL, .7, .9, .4, 0, -.45, 0, 0, 0, 0, 1); S.cyl(GR, .3, .3, [-.22, -.2, 0], [.22, -.2, 0], 10); S.box('#c8282a', .12, .5, .12, 0, -1.15, 0, 0, 0, 0, 1); S.cyl('#c8282a', .2, .2, [-.06, -1.45, 0], [.06, -1.45, 0], 8); return S.geometry(); }

let K = null;                                      // the crane's moving parts and the path the soldier takes
export function buildCrane(monTop){
  const pm = paintMat(), root = new THREE.Group(), sC = sAt(CRANE.k);
  root.add(new THREE.Mesh(carrierGeo(), pm));
  const upper = new THREE.Group(); upper.position.set(0, 0, 2.2); root.add(upper);
  upper.add(new THREE.Mesh(upperGeo(), pm));
  const boom = new THREE.Group(); boom.position.set(0, 3.4, -.6); upper.add(boom); boom.add(new THREE.Mesh(boomGeo(), pm));
  const ram = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1, 8), new THREE.MeshPhongMaterial({color:'#c8ccd0', specular:'#ffffff', shininess:60})); upper.add(ram);
  place(root, sC, CRANE.x); W.LG.add(root);
  const hook = new THREE.Mesh(hookGeo(), pm), cable = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 4), new THREE.MeshLambertMaterial({color:'#1a1a1a'}));
  const statue = soldierMesh(), slings = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 3), new THREE.MeshLambertMaterial({color:'#2a6ac8'}));
  W.LG.add(hook, cable, statue, slings);
  root.updateMatrixWorld(true);
  // aim from the turntable's center: the boom pivot sits .6 m ahead of it on the boom's own line
  const c = upper.getWorldPosition(new THREE.Vector3()), mon = worldAt(sAt(MON.k), MON.x, 0, new THREE.Vector3()), bed = worldAt(sAt(BED.k), BED.x, 0, new THREE.Vector3());
  mon.y += monTop; bed.y += 1.12;
  const yaw = v => Math.atan2(-(v.x - c.x), -(v.z - c.z)), rad = v => Math.hypot(v.x - c.x, v.z - c.z) - .6, rootYaw = root.rotation.y;
  K = {root, upper, boom, ram, hook, cable, statue, slings, mon, bed, y0:yaw(mon) - rootYaw, y1:yaw(bed) - rootYaw, r0:rad(mon), r1:rad(bed), sway:0, face:rootYaw + 5 * Math.PI / 4};
  while (K.y1 - K.y0 > Math.PI) K.y1 -= 2 * Math.PI; while (K.y0 - K.y1 > Math.PI) K.y1 += 2 * Math.PI;   // the short way round
  tickCrane(0, true);
}
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0);
// The boom's luffing angle for a horizontal reach r from the pivot: the head sheave sits at (0, -.5, -34.8) on the boom.
const HA = 34.8, HB = .5, HL = Math.hypot(HA, HB), HD = Math.atan2(HB, HA);
const luff = r => HD + Math.acos(Math.min(.995, Math.max(.05, r / HL)));
// By the rider's stop number: rigged and waiting, lift (8.6 to 9.8), swing out and over the trees (9.8 to 11.8),
// lower onto the flatbed (11.8 to 13). The soldier keeps facing the way the tagline holds him and turns with the boom.
export function tickCrane(dt, force = false){
  if (ARROW) ARROW.emissive.setScalar(G.time % 1.2 < .7 ? 1 : 0);           // the arrow board flashes
  if (!K) return;
  const k = force ? 0 : stopAt(G.ps), lift = ease((k - 8.6) / 1.2), swing = ease((k - 9.8) / 2), lower = ease((k - 11.8) / 1.2);
  const yawB = K.y0 + (K.y1 - K.y0) * swing, r = K.r0 + (K.r1 - K.r0) * swing, phi = luff(r);
  K.upper.rotation.y = yawB; K.boom.rotation.x = phi;
  K.root.updateMatrixWorld(true);
  // the hydraulic ram from the turntable to the underside of the boom
  _a.set(0, 2.3, -2.6); _b.set(0, -.75, -7.5).applyAxisAngle(XA, phi).add(_v.set(0, 3.4, -.6));
  K.ram.position.copy(_a).add(_b).multiplyScalar(.5); K.ram.scale.set(1, _a.distanceTo(_b), 1); K.ram.quaternion.setFromUnitVectors(UP, _v.copy(_b).sub(_a).normalize());
  const tip = K.boom.localToWorld(_v.set(0, -.5, -34.8));
  // the soldier's feet: on the shaft, up 3 m, carried in an arc high over the magnolias, then down onto the deck
  const H = 3.3, hump = 5.5 * Math.sin(Math.PI * swing);
  const fy = (K.mon.y + 3.2 * lift + hump) * (1 - lower) + K.bed.y * lower;
  K.sway += (force ? 0 : dt) * 1.7; const amp = (.12 * Math.sin(Math.PI * swing) + .05 * lift) * (1 - lower), ang = Math.sin(K.sway) * amp;
  if (lift <= 0) K.statue.position.copy(K.mon); else K.statue.position.set(tip.x + Math.sin(ang) * .9, fy, tip.z);
  K.statue.rotation.set(0, K.face + (yawB - K.y0) * .9 + ang * .3, ang * .5);
  const hookY = K.statue.position.y + H + 1.6;
  K.hook.position.set(K.statue.position.x, hookY, K.statue.position.z); K.hook.rotation.y = K.root.rotation.y + yawB;
  const L = Math.max(.5, tip.y - hookY); K.cable.position.set(tip.x, hookY + L / 2, tip.z); K.cable.scale.set(1, L, 1);
  K.slings.position.set(K.statue.position.x, K.statue.position.y + H + .8, K.statue.position.z); K.slings.scale.set(1, 1.6, 1);
}

// ---------------------------------------------------------------- the lane closure and the crew
function closure(){
  const { k0, k1, k2, k3, x } = CLOSED, s0 = sAt(k0), s1 = sAt(k1), s2 = sAt(k2), s3 = sAt(k3);
  GEO.dtCone ||= coneGeo(); GEO.dtDrum ||= drumGeo(); defMat('paint', paintMat());
  const lineX = s => s < s1 ? -RH + (x + RH) * (s - s0) / (s1 - s0) : s > s2 ? x - (x + RH) * (s - s2) / (s3 - s2) : x;
  for (let s = s0; s <= s3; s += s < s1 || s > s2 ? 2.2 : 4.4){ fr(s, lineX(s)); P(s < s1 || s > s2 ? 'dtDrum' : 'dtCone', 'paint', 0, 0, 0, 1, 1, 1); }
  // arrow board on its trailer at the start of the taper, flashing right: its lamp panel is a picture (arrowMat), so the
  // arrow stays a clean arrow at any distance (Adam, after his second ride: "make this a higher quality so the arrow
  // renders a little bit cleaner")
  defMat('dtArrowBoard', arrowMat());
  fr(s0 - 3, -RH + 1.6, 0, Math.PI); P('box', '#f2f2ee', 0, .55, 0, 1.6, .5, 2.4); P('box', '#2a2c30', 0, .25, 1.4, .1, .1, 1.4); for (const sx of [-.85, .85]) P('cyl', '#141416', sx, .32, 0, .32, .22, .32, 0, 0, Math.PI / 2);
  P('box', '#8f9396', 0, 1.7, 0, .12, 2.3, .12); P('box', '#141416', 0, 3.1, 0, 2.6, 1.3, .12); P('box', 'dtArrowBoard', 0, 3.1, -.065, 2.5, 1.25, .01);
  // the signs on the right before it
  const diamond = (key, a, b) => signMat(key, 64, 64, (g, w, h) => { g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141416'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = '#141416'; g.font = 'bold 11px Arial, sans-serif'; g.textAlign = 'center'; g.fillText(a, 0, -2); g.fillText(b, 0, 11); g.restore(); });
  for (const [k, key, a, b] of [[4.6, 'dtSignWork', 'ROAD WORK', 'AHEAD'], [7.6, 'dtSignLane', 'LEFT LANE', 'CLOSED']]){ fr(sAt(k), RH + 1.2, 0, Math.PI); P('box', '#8a8e96', 0, .9, 0, .05, 1.8, .05); for (const kk of [-1, 1]) P('box', '#8a8e96', kk * .3, .05, 0, .7, .05, .05, 0, kk * .8, 0); P('box', diamond(key, a, b), 0, 2.05, 0, 1.15, 1.15, .03, 0, 0, Math.PI / 4); }
  // hazards: the taper in four steps, the closed lane, the taper back
  const H = (sa, sb, xa) => { const w = xa + RH; W.haz.push({t:'crane', s:(sa + sb) / 2, x:-RH + w / 2, w, d:sb - sa, say:['CRANE AT WORK.', 'THE LEFT LANE IS CLOSED.']}); };
  W.haz.push({t:'crane', s:s0 - 3, x:-RH + 1.6, w:2.6, d:2.6, say:['THAT ARROW MEANT', 'KEEP RIGHT.']});   // the arrow board's trailer
  for (let i = 0; i < 4; i++){ const a = s0 + (s1 - s0) * i / 4, b = s0 + (s1 - s0) * (i + 1) / 4; H(a, b, lineX(a + (b - a) * .7)); }
  H(s1, s2, x); for (let i = 0; i < 2; i++){ const a = s2 + (s3 - s2) * i / 2, b = s2 + (s3 - s2) * (i + 1) / 2; H(a, b, lineX(a + (b - a) * .3)); }
}
// The arrow board's lamp panel: 19 lamps in a shaft and a chevron head on a black face with a dark bezel, drawn twice:
// the map is the panel switched off (dark sockets), the emissive map the lamps lit with their glow. tickCrane flashes it.
let ARROW = null;
function arrowMat(){
  if (ARROW) return ARROW;
  const lamps = [[212, 64]];                                              // the tip, the shaft back from it, the head's two arms
  for (let x = 36; x <= 196; x += 16) lamps.push([x, 64]);
  for (let i = 1; i <= 4; i++) lamps.push([212 - i * 15, 64 - i * 13], [212 - i * 15, 64 + i * 13]);
  const paint = lit => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = lit ? '#000000' : '#141518'; g.fillRect(0, 0, 256, 128);
    if (!lit){ g.strokeStyle = '#2c2e33'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 122); }
    for (const [x, y] of lamps){
      if (lit){ const gr = g.createRadialGradient(x, y, 0, x, y, 11); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(.32, 'rgba(255,180,40,1)'); gr.addColorStop(.6, 'rgba(255,140,0,.45)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
      else { g.fillStyle = '#3a3226'; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.fillStyle = '#5e4e32'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  return ARROW = new THREE.MeshLambertMaterial({map:paint(false), emissive:'#ffffff', emissiveMap:paint(true)});
}

// The flatbed waiting for the soldier: a white tractor and a low deck with timber cribbing and blue straps.
function flatbed(){
  const s = sAt(BED.k); fr(s, BED.x);
  P('box', '#2e3034', 0, .78, 0, 2.5, .22, 12.4); P('box', '#4a3a2a', 0, .95, 0, 2.4, .12, 12);
  for (let i = 0; i < 6; i++) P('box', '#c8a878', 0, 1.06, -5 + i * 2, 2.2, .1, .3);
  for (const z of [-1.2, 1.2]) P('box', '#8a6a46', 0, 1.18, z, 1.6, .16, .3);
  for (const z of [3.6, 4.6, 5.6]) for (const sx of [-1, 1]){ P('cyl', '#141416', sx * 1.0, .48, z, .48, .44, .48, 0, 0, Math.PI / 2); P('cyl', '#c9ccd2', sx * 1.22, .48, z, .24, .03, .24, 0, 0, Math.PI / 2); }
  P('box', '#2e3034', 0, 1.25, -6.6, 2.4, .9, 1.6);                                   // gooseneck
  // the tractor
  fr(s - 9.8, BED.x); P('box', '#f2f2ee', 0, 1.35, 1.2, 2.45, 1.5, 3.4); P('box', '#f2f2ee', 0, 2.3, -.4, 2.45, 2.3, 2.4); P('box', '#3d586c', 0, 2.75, -1.55, 2.2, .9, .1); P('box', '#c9ccd2', 0, .9, -1.95, 2.3, .7, .35);
  for (const z of [-1.1, 2.2, 3.4]) for (const sx of [-1, 1]) P('cyl', '#141416', sx * 1.05, .5, z, .5, .4, .5, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) P('cyl', '#c9ccd2', sx * 1.3, 2.9, .9, .09, 2.4, .09);
}
function crew(){
  defMat('paint', paintMat());
  const wk = (name, pose, hat) => { GEO[name] ||= workerGeo(pose, hat); return name; };
  const people = [
    [wk('dtWkReach', 'reach', '#ffffff'), 11.0, MON.x + 3.2, Math.PI / 2 + .4],       // rigger at the fence, guiding the tagline
    [wk('dtWkStand', 'stand', '#ffd23a'), 10.45, -5.3, Math.PI / 2 - .3],              // signal person on the square's walk, radio up
    [wk('dtWkStand2', 'stand', '#ff7a1c'), 12.55, -.1, -Math.PI / 2 + .6],             // waiting at the flatbed
    [wk('dtWkFlag', 'flag', '#ffd23a'), 12.9, -4.2, Math.PI / 2 + 1.6],
  ];
  for (const [g, k, x, ry] of people){ fr(sAt(k), x, x < sqWest(k) ? Y : 0, ry); P(g, 'paint', 0, 0, 0, 1, 1, 1); }
  // onlookers behind the fence on the square and on the far walk, phones up (Adam: people watching it come down)
  const look = [
    ['dtOnA', {pose:'phone', extra:phone, skin:'#8a5a3c', hair:'#1a1410', pants:'#3a4a6a'}, '#c83a3a', 9.35, -5.9],
    ['dtOnB', {pose:'fold', skin:'#e0b090', hair:'#b88a4a', hairStyle:'long', pants:'#2a2a2e'}, '#2a6a9a', 9.55, -6.6],
    ['dtOnC', {pose:'point', skin:'#c89068', hair:'#3a2a1e', hairStyle:'cap', cap:'#c83a3a', pants:'#5a6a4a'}, '#f2f2ee', 9.75, -6.0],
    ['dtOnD', {pose:'phone', extra:phone, skin:'#5a3a2a', hair:'#141010', hairStyle:'bun', pants:'#1c2c4a', skirt:'#1c2c4a'}, '#f2c21a', 10.9, RH + 1.5],
    ['dtOnE', {pose:'hips', skin:'#e8c0a0', hair:'#d8d0c0', pants:'#8a7a5a'}, '#6a8a4a', 11.3, RH + 1.9],
    ['dtOnF', {pose:'stand', skin:'#a06a48', hair:'#1a1410', pants:'#2c3a52'}, '#8a4a9a', 11.55, RH + 1.4],
  ];
  for (const [name, o, shirt, k, x] of look){ figure(name, o); const s = sAt(k), mon = worldAt(sAt(MON.k), MON.x, 0, new THREE.Vector3()), me = worldAt(s, x, 0, new THREE.Vector3()); fr(s, x, x < 0 ? Y : 0, 0); const face = Math.atan2(-(mon.x - me.x), -(mon.z - me.z)); P(name, 'cloth' + shirt, 0, 0, 0, 1, 1, 1, 0, face - FRyaw(s), 0); }
  // chain-link panels round the plaza, on concrete feet
  const s = sAt(MON.k); fr(s, MON.x, Y);
  for (const [x0, z0, x1, z1] of [[-9, -9, 9, -9], [9, -9, 9, 9], [9, 9, -9, 9], [-9, 9, -9, -9]]){
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.4), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++){ if (x0 === -9 && z0 === 9 && (i === 3 || i === 4)) continue; const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; P('box', 'chain', x, 1, z, L / n - .05, 1.8, .03, 0, ry, 0); P('box', '#9a9ea2', x, .04, z, .7, .08, .25, 0, ry, 0); P('cyl', '#9a9ea2', x + Math.cos(ry) * L / n / 2, 1, z - Math.sin(ry) * L / n / 2, .025, 2, .025); }
  }
  // a gang box, a light tower and the slings' spare shackles by the plaza
  P('box', '#3a3c40', 7.5, .5, -7, 1.2, 1, .8); P('box', '#f2c21a', 7.5, .98, -7, 1.22, .06, .82);
}
const FRyaw = s => { const a = worldAt(s, 0, 0, new THREE.Vector3()), b = worldAt(s + 1, 0, 0, new THREE.Vector3()); return Math.atan2(-(b.x - a.x), -(b.z - a.z)); };

// ---------------------------------------------------------------- the square's trees, paths and benches
// Big old magnolias by the west fork and live oaks out in the lawn, as in the drive (stops 8 to 14); the middle is left
// open so the monument and the crane can be seen from the street.
function bigMagnolia(s, x, sz = 1){
  fr(s, x, Y, rr(0, 6)); const h = 2.2 * sz;
  P('trunk', '#4e4a44', 0, h / 2, 0, .5 * sz, h, .5 * sz); P('cyl5', '#4e4a44', 0, .2, 0, .8 * sz, .4, .8 * sz);
  for (let i = 0; i < 5; i++){ const a = i / 5 * 6.28 + rr(-.3, .3), L = rr(2.5, 4) * sz; seg('#4e4a44', 0, h * .9, 0, Math.cos(a) * L, h + rr(1.5, 3) * sz, Math.sin(a) * L, .3 * sz, .14 * sz, 'bough'); }
  const crown = [[0, 7.2, 0, 4.8], [2.6, 5.4, 1.4, 3.4], [-2.4, 5.8, -1.6, 3.4], [1.6, 4.4, -2.6, 3], [-1.9, 4.2, 2.4, 3], [0, 9.6, .2, 3.2]];
  for (const [cx, cy, cz, r] of crown){ P('spray', pickA(['#24401f', '#2a4a24', '#203a1c']), cx * sz, cy * sz, cz * sz, r * sz * 1.15, r * sz * .95, r * sz * 1.15, 0, rng() * 3, 0); P('ico', '#16261a', cx * sz * .9, cy * sz - r * .2, cz * sz * .9, r * sz * .62, r * sz * .5, r * sz * .62); }
  for (let i = 0; i < 5; i++){ const a = rng() * 6.28, d = rr(1.5, 4) * sz; P('sph', '#e8e4d0', Math.cos(a) * d, rr(5, 9) * sz, Math.sin(a) * d, .2, .14, .2); }   // a few blooms
  P('litter', '#5e5440', 0, .02, 0, 5.5 * sz, 1, 5.5 * sz, 0, rng() * 3, 0);                                                    // leaf litter under it
}
function bench(s, x, ry){ fr(s, x, Y, ry); for (const z of [-.7, .7]){ P('box', '#18191b', 0, .22, z, .5, .44, .06); P('box', '#18191b', .2, .62, z, .06, .4, .06); } for (let i = 0; i < 3; i++) P('box', '#7a5a3a', -.1 + i * .14, .46, 0, .12, .04, 1.7); for (let i = 0; i < 2; i++) P('box', '#7a5a3a', .25, .62 + i * .15, 0, .04, .1, 1.7); }
export function buildSquare(TXD){
  const pv = flatMap(TXD.pavers), s = sAt(MON.k);
  // brick paths: west to the fork (with its crosswalk sign), east to the far fork, north and south along the lawn
  quad(s, MON.x + 6.5, sqWest(MON.k) - .2, -1.2, 1.2, Y + .02, pv, 2.4);
  quad(s, sqEast(MON.k) + .4, MON.x - 6.5, -1.2, 1.2, Y + .02, pv, 2.4);
  quad(sAt(MON.k - 1.6), MON.x - 1.2, MON.x + 1.2, -18, 18, Y + .02, pv, 2.4);
  quad(sAt(MON.k + 1.6), MON.x - 1.2, MON.x + 1.2, -18, 18, Y + .02, pv, 2.4);
  for (const [k, x, ry] of [[9.8, MON.x + 1.6, Math.PI], [12.6, MON.x - 1.6, 0], [11.2, MON.x - 9, Math.PI / 2], [11.2, -9.5, -Math.PI / 2], [9.2, MON.x + 1.6, Math.PI]]) bench(sAt(k), x, ry);
  fr(sAt(MON.k) - 2.2, sqWest(MON.k) - .5, Y); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', 'ped', 0, 2.25, 0, .65, .65, .03, 0, 0, Math.PI / 4);
  // trees: magnolias at the corners by the fork, live oaks out across the lawn, a crape myrtle at the south tip
  bigMagnolia(sAt(7.95), -7.2, 1.0); bigMagnolia(sAt(14.1), -8.6, 1.1); bigMagnolia(sAt(9.4), -27, .95);
  for (const [k, x, sz] of [[8.6, -19, 1.25], [12.9, -25, 1.35], [10.2, -31, 1.2], [12.2, -34, 1.1], [14.3, -14, 1.0]]) liveOak(sAt(k), x, sz, .6, 0);
  for (const k of [9.0, 13.0]){ fr(sAt(k), sqWest(k) - 1.1, Y); acorn(); }
  // the far side of the east fork: low brick and stucco buildings, a lot, seen through the trees
  for (const [k, w, c] of [[8.4, 14, 'brk#9a5a44'], [10.3, 18, 'stucco#e8dcc4'], [12.6, 16, 'brk#8a4a3a'], [14.2, 10, 'stucco#d8d0c0']]){ fr(sAt(k), sqEast(k) - 7.4 - 12, 0); P('box', c, 0, 2.6, 0, 14, 5.2, w); P('box', '#8f8c86', 0, 5.3, 0, 14.2, .25, w + .2); for (let i = 0; i < Math.round(w / 3); i++) P('box', 'glass', 7.05, 2.2, -w / 2 + (i + .5) * w / Math.round(w / 3), .06, 1.8, 1.6); }
  buildMonumentAll();
}
function buildMonumentAll(){
  const m = buildMonument(); closure(); flatbed(); crew(); buildCrane(m.y);
}
export const craneState = () => K && { k:stopAt(G.ps), yaw:K.upper.rotation.y, phi:K.boom.rotation.x, statue:K.statue.position.toArray().map(v => +v.toFixed(2)) };
export function resetCrane(){ K = null; }
