// Debris removal ("grapple" / "claw") truck, modeled on the storm-debris haulers in Adam's photos:
// white conventional cab, tall black open-top box with a cab shield, a knuckle-boom loader with an
// operator's seat and red outriggers behind the box, and a pulled trailer of the same black box.
// Truck and trailer are separate groups so each follows the street on curves (game/trucks.js places them).
// Both face local -z. Everything static is merged into one vertex-colored mesh per group; the boom
// (slew > main boom > jib > grapple) stays articulated so it can load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GEO, SPECIAL, mk } from '../render/materials.js';

const VCOL = new THREE.MeshLambertMaterial({ vertexColors:true, flatShading:true });
const LIT = {};   // unlit colors for lamps
const lit = c => LIT[c] || (LIT[c] = new THREE.MeshBasicMaterial({ color:c }));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// Collects primitives and merges them into one mesh: B.add(geo, color, sx, sy, sz, x, y, z, rx, ry, rz).
function builder(){
  const gs = [];
  return {
    add(geo, col, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0){
      const g = GEO[geo].clone().toNonIndexed(); g.deleteAttribute('uv');
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m);
      _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++){ a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); gs.push(g);
    },
    mesh(parent){ const m = new THREE.Mesh(mergeGeometries(gs), VCOL); for (const g of gs) g.dispose(); if (parent) parent.add(m); return m; }
  };
}

const BLK = '#1d1e22', RIB = '#2c2d33', RAIL = '#0f0f12', WHT = '#eeeeea', CHR = '#c4c8d0', TIRE = '#141416', HUB = '#dcdfe4', RED = '#d8262a', BOOM = '#cfd2d8', DARK = '#33353b';

function wheel(B, x, z, dual){
  const w = dual ? .62 : .34, sx = Math.sign(x);
  B.add('cyl', TIRE, .53, w, .53, x, .53, z, 0, 0, Math.PI / 2);
  B.add('cyl', HUB, .3, w + .04, .3, x, .53, z, 0, 0, Math.PI / 2);
  B.add('cyl', '#8a8e96', .12, .1, .12, x + sx * (w / 2 + .03), .53, z, 0, 0, Math.PI / 2);
  if (dual) B.add('cyl', TIRE, .54, .05, .54, x, .53, z, 0, 0, Math.PI / 2);   // groove between the duals
}

// The tall black box. z0..z1 = front..back (front is smaller z), bottom at y0. Ribs, rails, stripe, reflective tape.
function debrisBox(B, z0, z1, y0 = 1.15, h = 3, w = 2.5){
  const zc = (z0 + z1) / 2, len = z1 - z0, yc = y0 + h / 2;
  B.add('box', BLK, w, h, len, 0, yc, zc);
  B.add('box', RAIL, w + .12, .14, len + .1, 0, y0 + h - .02, zc);             // top rail
  B.add('box', RAIL, w + .1, .16, len + .06, 0, y0 + .04, zc);                 // bottom rail
  for (const sx of [-1, 1]){
    const n = Math.max(2, Math.round(len / 1.25));
    for (let i = 0; i <= n; i++) B.add('box', RIB, .07, h - .2, .1, sx * (w / 2 + .03), yc, z0 + .08 + (len - .16) * i / n);
    B.add('box', '#55585f', .03, .16, len - .5, sx * (w / 2 + .02), y0 + h * .56, zc);   // grey band, as on the photo truck
    for (let i = 0; i < Math.floor(len / .55); i++) B.add('box', i % 2 ? '#f2f2ee' : '#e03030', .03, .09, .28, sx * (w / 2 + .07), y0 + .04, z0 + .3 + i * .55);
    B.add('box', '#ffb020', .05, .1, .14, sx * (w / 2 + .06), y0 + .22, z0 + .25); B.add('box', '#ffb020', .05, .1, .14, sx * (w / 2 + .06), y0 + .22, zc);
  }
  // the load showing over the top: limbs and leaves
  for (let i = 0; i < 5; i++){ const t = (i + .5) / 5, z = z0 + len * t, k = Math.sin(i * 12.9898 + len) * 43758.5453, r = k - Math.floor(k);
    B.add('ico', ['#2e5e2a', '#3f7a33', '#22471f'][i % 3], .8 + r * .4, .45 + r * .3, .7, (r - .5) * .8, y0 + h + .12, z);
    B.add('cyl', '#5e3c22', .06, 1.6 + r, .06, (r - .5) * 1.2, y0 + h + .3, z, 1.1 + r * .6, r * 6, .5 - r); }
}

// Rear of a box: barn doors with lock rods and hinges, lamp clusters, steps, plate, mud flaps, underride bar.
function rearDoors(B, z, y0 = 1.15, h = 3, w = 2.5){
  B.add('box', '#232429', w - .08, h - .25, .06, 0, y0 + h / 2, z + .02);
  B.add('box', RAIL, w + .08, .22, .1, 0, y0 + h - .1, z + .03); B.add('box', RAIL, w + .08, .2, .1, 0, y0 + .08, z + .03);
  B.add('box', RAIL, .06, h - .3, .09, 0, y0 + h / 2, z + .05);                                   // door split
  for (const sx of [-1, 1]){
    B.add('box', RAIL, .14, h, .1, sx * (w / 2 - .03), y0 + h / 2, z + .03);                      // corner post
    for (const x of [.32, .86]) B.add('cyl', '#8f949c', .025, h - .5, .025, sx * x, y0 + h / 2, z + .08);   // lock rods
    for (const yy of [.45, 1.5, 2.55]) B.add('box', '#8f949c', .2, .07, .05, sx * (w / 2 - .16), y0 + yy, z + .07);   // hinges
    B.add('box', '#8f949c', .3, .06, .06, sx * .45, y0 + 1.05, z + .1);                           // latch handle
  }
  for (const yy of [.9, 1.3, 1.7, 2.1]) B.add('box', '#2f3036', .34, .07, .12, -.6, y0 + yy, z + .09);   // climbing rungs
  B.add('box', '#f2f2ee', .34, .26, .02, .62, y0 + 2.2, z + .07);                                 // contractor decal
  B.add('box', '#f2f2ee', .3, .16, .02, -.2, y0 - .32, z + .1);                                   // plate
  B.add('box', '#3a3c42', w, .1, .1, 0, y0 - .45, z + .02);                                       // underride bar
  for (const sx of [-1, 1]){ B.add('box', '#3a3c42', .08, .5, .08, sx * .8, y0 - .22, z); B.add('box', '#0c0c0e', .62, .72, .03, sx * .9, .55, z - .1); B.add('box', '#d8d8d0', .36, .12, .01, sx * .9, .6, z - .08); }
  for (let i = 0; i < 9; i++) B.add('box', i % 2 ? '#f2f2ee' : '#e03030', .26, .09, .02, -1.04 + i * .26, y0 + .08, z + .09);
}
// Lamps are separate unlit meshes so they read at night and in fog.
function rearLamps(g, z, y0 = 1.15, h = 3, w = 2.5){
  const red = lit('#ff2a22'), amb = lit('#ffae1c');
  const L = (mat, sx, sy, x, y) => { const m = new THREE.Mesh(GEO.box, mat); m.scale.set(sx, sy, .04); m.position.set(x, y, z + .1); m.userData.noShadow = true; g.add(m); };
  for (const sx of [-1, 1]){ L(red, .3, .12, sx * (w / 2 - .32), y0 + h - .1); L(amb, .12, .12, sx * (w / 2 - .08), y0 + h - .1); L(red, .34, .14, sx * (w / 2 - .34), y0 + .08); L(amb, .12, .14, sx * (w / 2 - .78), y0 + .08); }
  L(red, .36, .08, 0, y0 + h - .1);
}

// One hi-vis worker bust for the loader seat.
function operator(B, x, y, z){
  B.add('box', '#2a3550', .34, .2, .4, x, y + .1, z - .08);                                     // legs
  B.add('box', '#d4ff3a', .4, .5, .26, x, y + .45, z); B.add('box', '#f2f2ee', .41, .05, .27, x, y + .4, z);
  B.add('sph', '#a8714a', .12, .14, .12, x, y + .84, z); B.add('sph', '#ffd23a', .15, .09, .16, x, y + .95, z);
  for (const sx of [-1, 1]) B.add('box', '#d4ff3a', .1, .1, .36, x + sx * .22, y + .5, z - .2);
}

// userData: { boom:{slew, main, jib, claw, tines, load}, loaderSide, pose(t), stow() }
export function makeGrappleTruck(){
  const g = new THREE.Group(), B = builder();
  // frame, axles, wheels
  B.add('box', DARK, .95, .26, 9.3, 0, .98, .1);
  for (const sx of [-1, 1]){ wheel(B, sx * 1.05, -3.75, false); wheel(B, sx * .95, 1.55, true); wheel(B, sx * .95, 2.85, true); }
  for (const z of [-3.75, 1.55, 2.85]) B.add('cyl', '#22242a', .11, 2, .11, 0, .53, z, 0, 0, Math.PI / 2);
  // hood, fenders, grille, bumper, lamps
  B.add('box', WHT, 1.75, .78, 1.55, 0, 1.6, -4); B.add('box', WHT, 1.6, .16, 1.45, 0, 2.03, -3.98, .06, 0, 0);
  for (const sx of [-1, 1]){ B.add('box', WHT, .5, .3, 1.35, sx * 1.02, 1.2, -3.75); B.add('box', WHT, .5, .2, .5, sx * 1.02, 1.02, -4.5, .5, 0, 0);
    B.add('box', '#fff6c0', .3, .2, .06, sx * .98, 1.32, -4.8); B.add('box', '#ffb020', .12, .12, .06, sx * 1.2, 1.32, -4.78); }
  B.add('box', CHR, 1.3, .86, .08, 0, 1.58, -4.8); for (let i = 0; i < 6; i++) B.add('box', '#5a5e66', .05, .76, .03, -.5 + i * .2, 1.58, -4.85);
  B.add('box', CHR, 2.45, .3, .3, 0, .78, -4.9); B.add('box', '#1c1c1e', .5, .12, .05, 0, .78, -5.06);
  // cab
  B.add('box', WHT, 2.2, 1.55, 1.6, 0, 2.05, -2.55); B.add('box', WHT, 2.1, .14, 1.5, 0, 2.88, -2.5);
  B.add('box', '#1e2a36', 1.9, .68, .06, 0, 2.38, -3.36, -.14, 0, 0); B.add('box', '#3d5268', 1.9, .16, .05, 0, 2.62, -3.37, -.14, 0, 0);
  B.add('box', WHT, .07, .7, .08, 0, 2.38, -3.38, -.14, 0, 0);
  for (const sx of [-1, 1]){
    B.add('box', '#1e2a36', .04, .62, .9, sx * 1.11, 2.42, -2.72); B.add('box', '#c9ccd0', .03, 1.4, .04, sx * 1.11, 2.02, -2.12);   // window, door seam
    B.add('box', '#2a6fb8', .03, .26, .5, sx * 1.115, 1.86, -2.7); B.add('box', '#8a8e96', .04, .05, .16, sx * 1.12, 2.05, -2.3);    // hauler logo, handle
    B.add('box', '#18181a', .1, .5, .22, sx * 1.42, 2.42, -3.3); B.add('box', '#18181a', .34, .04, .04, sx * 1.26, 2.62, -3.3); B.add('box', '#18181a', .34, .04, .04, sx * 1.26, 2.22, -3.3);
    B.add('cyl', CHR, .3, 1.15, .3, sx * .98, .86, -2.35, Math.PI / 2, 0, 0); B.add('box', '#3a3c42', .36, .06, .8, sx * 1.02, 1.22, -2.4);   // tank + step
    B.add('cyl', CHR, .075, 2.1, .075, sx * .98, 2.75, -1.62); B.add('cyl', '#3a3c42', .1, .7, .1, sx * .98, 2.3, -1.62);             // stacks
  }
  for (let i = 0; i < 5; i++) B.add('box', '#ffb020', .1, .07, .1, -.8 + i * .4, 2.98, -3.1);
  // box with the cab shield reaching forward over the cab
  debrisBox(B, -1.55, 3.45);
  B.add('box', BLK, 2.5, .95, 1.75, 0, 3.675, -2.4); B.add('box', RAIL, 2.62, .14, 1.8, 0, 4.13, -2.4);
  B.add('box', BLK, 2.5, .08, 1.3, 0, 3.02, -2.2, -.5, 0, 0);                                    // sloped underside
  for (const sx of [-1, 1]) B.add('box', RIB, .07, .9, .1, sx * 1.28, 3.675, -3.2);
  // loader deck behind the box: pedestal, seat with operator, ladder, red outriggers
  B.add('box', DARK, 2.3, .12, 1.3, 0, 1.17, 4.15); B.add('cyl', '#4a4d55', .32, 3.1, .32, 0, 2.75, 4.15); B.add('cyl', '#2c2e34', .5, .3, .5, 0, 1.36, 4.15);
  B.add('box', '#2c2e34', .9, .1, .8, -.55, 4.0, 4.3); B.add('box', '#1c1c1e', .5, .5, .1, -.55, 4.3, 4.62); operator(B, -.55, 4.05, 4.3);
  B.add('box', '#2c2e34', .5, .06, .06, -.55, 4.55, 3.9); for (const x of [-.75, -.35]) B.add('box', '#18181a', .05, .3, .05, x, 4.4, 3.9);   // control levers
  for (const x of [-1.02, -.68]) B.add('box', '#8f949c', .05, 2.9, .05, x, 2.6, 4.72); for (let i = 0; i < 7; i++) B.add('box', '#8f949c', .34, .04, .05, -.85, 1.4 + i * .4, 4.72);
  for (const sx of [-1, 1]){ B.add('box', RED, .16, 1.5, .2, sx * .95, .95, 4.15, 0, 0, -sx * .62); B.add('box', RED, 1.1, .16, .22, sx * .7, 1.5, 4.15); B.add('box', '#2c2e34', .5, .06, .5, sx * 1.4, .04, 4.15); B.add('cyl', CHR, .05, .5, .05, sx * 1.4, .3, 4.15); }
  B.add('box', '#3a3c42', .4, .14, .5, 0, .95, 4.9);                                             // hitch
  B.mesh(g);
  for (const sx of [-1, 1]){ const b = mk('box', 'amber', .16, .12, .16, sx * .7, 3.0, -2.2, g); b.userData.noShadow = true; }
  const hl = lit('#fff8d0'); for (const sx of [-1, 1]){ const m = new THREE.Mesh(GEO.box, hl); m.scale.set(.26, .16, .03); m.position.set(sx * .98, 1.32, -4.84); g.add(m); }

  // knuckle boom
  const L1 = 3.7, L2 = 3.1;
  const slew = new THREE.Group(); slew.position.set(0, 4.35, 4.15); g.add(slew);
  let b = builder(); b.add('cyl', '#4a4d55', .36, .3, .36, 0, 0, 0); b.add('box', '#4a4d55', .5, .5, .5, 0, .2, 0); b.mesh(slew);
  const main = new THREE.Group(); main.position.y = .3; slew.add(main);
  b = builder(); b.add('box', BOOM, .32, .38, L1, 0, 0, -L1 / 2); b.add('box', '#9a9ea6', .3, .34, .3, 0, 0, -L1); b.add('cyl', CHR, .06, 1.7, .06, 0, -.28, -1.1, Math.PI / 2 - .22, 0, 0); b.add('cyl', '#2c2e34', .1, .9, .1, 0, -.42, -.45, Math.PI / 2 - .22, 0, 0); b.mesh(main);
  const jib = new THREE.Group(); jib.position.z = -L1; main.add(jib);
  b = builder(); b.add('box', BOOM, .26, .3, L2, 0, 0, -L2 / 2); b.add('box', '#b4b8c0', .14, .16, 1.2, 0, 0, -L2 + .2); b.add('cyl', CHR, .05, 1.3, .05, 0, .24, -.9, Math.PI / 2 + .12, 0, 0); b.add('box', '#18181a', .05, .05, L2 * .8, .12, .16, -L2 / 2); b.mesh(jib);
  const claw = new THREE.Group(); claw.position.z = -L2; jib.add(claw);
  b = builder(); b.add('box', '#3a3c42', .1, .5, .1, 0, -.25, 0); b.add('cyl', '#2c2e34', .2, .3, .2, 0, -.6, 0); b.add('box', '#3a3c42', .5, .14, .5, 0, -.8, 0); b.mesh(claw);
  const tines = [];
  for (let i = 0; i < 4; i++){
    const a = i * Math.PI / 2 + Math.PI / 4, hold = new THREE.Group(); hold.position.set(Math.cos(a) * .22, -.85, Math.sin(a) * .22); hold.rotation.y = -a; claw.add(hold);
    const t = new THREE.Group(); hold.add(t); const tb = builder();
    tb.add('box', '#2c2e34', .5, .1, .14, .25, -.02, 0, 0, 0, -.5); tb.add('box', '#2c2e34', .1, .6, .14, .46, -.42, 0, 0, 0, .12); tb.add('box', '#8f949c', .1, .3, .12, .36, -.8, 0, 0, 0, -.75); tb.mesh(t);
    tines.push(t);
  }
  // the grab: a bundle of limbs, shown while the claw is carrying
  const load = new THREE.Group(); load.position.y = -1.35; claw.add(load);
  b = builder(); for (let i = 0; i < 4; i++){ b.add('cyl', '#5e3c22', .06, 1.9, .06, (i - 1.5) * .12, i * .05, 0, Math.PI / 2, i * .5, 0); b.add('ico', ['#2e5e2a', '#3f7a33', '#22471f'][i % 3], .42, .32, .42, Math.cos(i * 2) * .5, .1, Math.sin(i * 2) * .6); } b.mesh(load);

  const sm = t => t * t * (3 - 2 * t);
  const set = (th, e1, e2, open) => { slew.rotation.y = th; main.rotation.x = e1; jib.rotation.x = e2; claw.rotation.x = -(e1 + e2); for (const t of tines) t.rotation.z = -.15 + open * .55; };
  // Loading cycle (10 s): grab at the curb on `side`, lift, swing over the truck box or the trailer, drop, swing back.
  //            time  slew(x side)  main   jib   open  carrying
  const KEYS = [[0,    1,           .22, -1.62, 1,    0], [1.2, 1, .22, -1.62, 0, 1], [2.6, 1, .95, -1.5, 0, 1], [4.6, 0, .8, -1.32, 0, 1],
                [5.4,  0,           .8,  -1.32, 1,    0], [6.2, 0, .95, -1.4, 1, 0], [8.6, 1, .95, -1.5, 1, 0], [10, 1, .22, -1.62, 1, 0]];
  g.userData = {
    boom:{ slew, main, jib, claw, tines, load },
    // side: +1 = curb on the truck's right. Every other cycle dumps into the trailer behind.
    pose(time, side = 1){
      const cyc = Math.floor(time / 10), t = time - cyc * 10, toTrailer = cyc % 2 === 1;
      let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
      const a = KEYS[i], c = KEYS[i + 1], k = sm(Math.min(1, Math.max(0, (t - a[0]) / (c[0] - a[0])))), mix = j => a[j] + (c[j] - a[j]) * k;
      const curb = -side * Math.PI / 2, dump = toTrailer ? -side * Math.PI : 0, s = mix(1);
      set(dump + (curb - dump) * s, mix(2), mix(3) + (toTrailer ? .12 * (1 - s) : 0), mix(4)); load.visible = a[5] > 0;
    },
    stow(){ set(0, .16, -.3, .2); load.visible = false; }
  };
  g.userData.stow();
  return g;
}

// Pulled trailer: same black box on a drawbar, dolly axle in front, tandem at the back.
export function makeDebrisTrailer(){
  const g = new THREE.Group(), B = builder();
  B.add('box', DARK, .95, .24, 6.6, 0, .98, .5);
  for (const sx of [-1, 1]){ wheel(B, sx * .95, -1.9, true); wheel(B, sx * .95, 1.95, true); wheel(B, sx * .95, 3.2, true); B.add('box', DARK, .1, .12, 2.3, sx * .32, .95, -3.75, 0, sx * .22, 0); }
  for (const z of [-1.9, 1.95, 3.2]) B.add('cyl', '#22242a', .11, 2, .11, 0, .53, z, 0, 0, Math.PI / 2);
  B.add('cyl', '#3a3c42', .1, .2, .1, 0, .95, -4.85); B.add('cyl', '#8f949c', .04, .7, .04, .5, .6, -2.9);   // pintle eye, landing leg
  debrisBox(B, -2.75, 3.75); rearDoors(B, 3.75);
  B.mesh(g); rearLamps(g, 3.75);
  return g;
}

// Offsets used by game/trucks.js: trailer center sits this far behind the truck's center; the pair's
// bounding box runs from FRONT ahead of the truck center to BACK behind it.
export const TRAILER_GAP = 10.1, FRONT = 5.1, BACK = 13.9, WIDTH = 2.7;
