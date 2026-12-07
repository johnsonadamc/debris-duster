// Building kit for the 12th Avenue rebuild: a color-instanced batcher (one InstancedMesh per
// geometry + material + 60 m chunk, colors per instance), extra primitive shapes, segmented
// ground strips that follow the track, and canvas-made materials (signs, fences, grass).
// Chunks are shown only near the rider (see tick() in ../12th-avenue.js) to keep phones fast.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../../state.js';
import { FR } from '../../render/batch.js';
import { frame, at, tp, tf, tr } from '../../world/track.js';

export const CH = 80;                         // chunk length along the track (m)
// Side profile [length, height] pairs (nose at +length) extruded across the width: car bodies and their glass.
const prof = (pts, w) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); return new THREE.ExtrudeGeometry(sh, {depth:w, bevelEnabled:false}).translate(0, 0, -w / 2).rotateY(Math.PI / 2); };
const SHAPES = {
  // vehicles, nose toward -z, wheels on y = 0
  bus: prof([[5.25, .55], [5.25, 1.35], [4.05, 1.5], [3.8, 2.95], [3.6, 3.05], [-5.15, 3.05], [-5.25, 2.85], [-5.25, .55]], 2.45),
  busGlass: prof([[4.07, 1.55], [3.83, 2.75], [3.6, 2.75], [3.6, 1.55]], 2.2),
  utilCab: prof([[1.6, .5], [1.62, 1.15], [1.45, 1.35], [.55, 1.45], [.15, 2.25], [-1.2, 2.25], [-1.2, .5]], 2.3),
  utilGlass: prof([[.57, 1.46], [.19, 2.15], [-.5, 2.15], [-.5, 1.46]], 2.34),
  bin: new THREE.CylinderGeometry(.5, .4, 1, 4, 1).rotateY(Math.PI / 4),   // wheelie-bin body: square, wider at the top
  sedan: prof([[2.3, .3], [2.32, .62], [2.2, .8], [.95, .93], [-1.55, .95], [-2.25, .88], [-2.3, .55], [-2.28, .3]], 1.84),
  sedanGlass: prof([[.98, .92], [.3, 1.4], [-.95, 1.4], [-1.6, .94]], 1.64),
  sedanRoof: prof([[.42, 1.33], [.3, 1.44], [-.95, 1.44], [-1.1, 1.33]], 1.56),
  suv: prof([[2.38, .34], [2.4, .78], [2.25, 1], [1.05, 1.08], [-2.36, 1.08], [-2.4, .7], [-2.38, .34]], 1.9),
  suvGlass: prof([[1.08, 1.07], [.5, 1.6], [-2.1, 1.6], [-2.3, 1.07]], 1.7),
  suvRoof: prof([[.62, 1.5], [.5, 1.65], [-2.1, 1.65], [-2.16, 1.5]], 1.62),
  pickup: prof([[2.72, .38], [2.75, .85], [2.6, 1.04], [1.5, 1.1], [-2.72, 1.1], [-2.75, .8], [-2.72, .38]], 1.94),
  pickupGlass: prof([[1.52, 1.09], [1.02, 1.62], [-.3, 1.62], [-.42, 1.09]], 1.72),
  pickupRoof: prof([[1.14, 1.52], [1.02, 1.67], [-.3, 1.67], [-.34, 1.52]], 1.64),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5),
  taper: new THREE.CylinderGeometry(.62, 1, 1, 7),          // tree trunks / limbs (narrow end up)
  ico: new THREE.IcosahedronGeometry(1, 0),
  blob: new THREE.IcosahedronGeometry(1, 1),               // canopy clumps
  cone: new THREE.ConeGeometry(1, 1, 6),
  cone4: new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), // hip roof / spire
  oct: new THREE.ConeGeometry(1, 1, 8),
  sph: new THREE.SphereGeometry(1, 8, 6),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), // flat on the ground
  disc: new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
  gable: (() => {               // triangular prism: base 1 wide (x) at y=0, ridge at y=1, 1 long (z)
    const g = new THREE.BufferGeometry(), p = [], a = [-.5, 0], b = [.5, 0], c = [0, 1];
    const tri = (A, B, C, z) => { p.push(A[0], A[1], z, B[0], B[1], z, C[0], C[1], z); };
    tri(a, b, c, .5); tri(b, a, c, -.5);
    const quad = (A, B) => { p.push(A[0], A[1], .5, A[0], A[1], -.5, B[0], B[1], .5, B[0], B[1], .5, A[0], A[1], -.5, B[0], B[1], -.5); };
    quad(b, c); quad(c, a); quad(a, b);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  })()
};
export const GEO = SHAPES;

const base = new THREE.MeshLambertMaterial({color:'#ffffff', flatShading:true});
const MATS = {'#': base};
export const defMat = (name, m) => { MATS[name] = m; return m; };
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color();
let BAT = new Map(), curChunk = 0;
export let chunks = [];

// Set the frame at track (s, x); face rotates the local frame about y.
export function fr(s, x, yo = 0, face = 0){
  if (LIFT) yo += LIFT(s, x);
  frame(s, x, yo, OFF ? 0 : face);
  if (OFF){ FR.multiply(_t4.makeTranslation(OFF[0], 0, OFF[1])); if (face) FR.multiply(_t4.makeRotationY(face)); }
  curChunk = Math.max(0, Math.floor(s / CH));
}
// Streets with terrain (Scenic Hwy) set a ground-height function so everything placed with fr() sits on the slope.
let LIFT = null; export function setLift(f){ LIFT = f; }
// Run fn with every frame shifted by (x, z) in the track frame (for things past the end of the track).
let OFF = null; const _t4 = new THREE.Matrix4();
export function withOffset(x, z, fn){ const o = OFF; OFF = [x, z]; fn(); OFF = o; }
// col: '#hex' (shared flat material, per-instance color), 'name' (named material) or 'name#hex' (tinted).
function bat(g, col){
  const hi = col.indexOf('#'), mk = hi === 0 ? '#' : hi > 0 ? col.slice(0, hi) : col, c = hi >= 0 ? col.slice(hi) : '#ffffff', k = g + '|' + mk + '|' + curChunk;
  let b = BAT.get(k); if (!b){ b = {g, mk, ch:curChunk, mats:[], cols:[]}; BAT.set(k, b); } b.c = c; return b;
}
// Queue one primitive in the current frame. col: '#hex' (flat, colored per instance) or a material name.
export function P(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0){
  const b = bat(g, col);
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
  b.mats.push(FR.clone().multiply(_m)); b.cols.push(b.c);
}
// A cylinder/limb from point a to point b (local frame coords), radius r0 at a, r1 at b (uses 'taper' when r1<r0).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function seg(col, ax, ay, az, bx, by, bz, r0, r1 = r0, g){
  _a.set(ax, ay, az); _b.set(bx, by, bz); const d = _b.clone().sub(_a), L = d.length(); if (L < 1e-4) return;
  _q.setFromUnitVectors(_up, d.normalize()); const r = Math.max(r0, r1);
  const geo = g || (r1 < r0 * .9 ? 'taper' : 'cyl5');
  const bb = bat(geo, col);
  _m.compose(_v.copy(_a).lerp(_b, .5), _q, _s.set(r, L, r)); bb.mats.push(FR.clone().multiply(_m)); bb.cols.push(bb.c);
}
// Flat ground pieces (strips, lots, cross streets) are merged per material at flush: few draw calls, no shadow casting.
let GROUND = new Map();
export function ground(g, mat){ (GROUND.get(mat) || GROUND.set(mat, []).get(mat)).push(g); }
export function flushKit(group){
  for (const [mat, list] of GROUND){ const g = mergeGeometries(list.map(x => x.index ? x.toNonIndexed() : x)); list.forEach(x => x.dispose()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.noShadow = true; m.frustumCulled = false; group.add(m); }
  GROUND = new Map();
  chunks = [];
  for (const b of BAT.values()){
    const im = new THREE.InstancedMesh(SHAPES[b.g], MATS[b.mk], b.mats.length);
    b.mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, _c.set(b.cols[i])); });
    im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true;
    (chunks[b.ch] ||= []).push(im); group.add(im);
  }
  BAT = new Map();
}
// Show chunks overlapping [s0, s1]; only those overlapping [c0, c1] (the sun's shadow box) cast shadows.
export function showChunks(s0, s1, c0 = s0, c1 = s1){
  for (let i = 0; i < chunks.length; i++){
    const c = chunks[i]; if (!c) continue; const a = i * CH, b = a + CH, v = b > s0 && a < s1, cs = b > c0 && a < c1;
    if (c[0].visible !== v || c[0].castShadow !== cs) for (const m of c){ m.visible = v; m.castShadow = cs; }
  }
}

// A ground strip following the track from s0 to s1, across offsets a..b (+ right), at height y.
export function strip(s0, s1, a, b, y, col, map = null, urep = 1, vrep = 8){
  const T = W.T, step = T.len / T.N, i0 = Math.max(0, Math.floor(s0 / step)), i1 = Math.min(T.N, Math.ceil(s1 / step));
  if (i1 <= i0) return;
  const pos = [], uv = [], idx = [];
  for (let i = i0; i <= i1; i++){
    const s = Math.min(Math.max(i * step, s0), s1); at(s);
    for (const [o, u] of [[a, 0], [b, urep]]){ pos.push(tp.x + tr.x * o, tp.y + y, tp.z + tr.z * o); uv.push(u, s / vrep); }
    if (i < i1){ const k = (i - i0) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  ground(g, map ? matFor(col, map) : flat(col));
}
const FLAT = {}, TXM = {};
export const flat = c => FLAT[c] || (FLAT[c] = new THREE.MeshLambertMaterial({color:c, side:THREE.DoubleSide}));
const matFor = (c, map) => { const k = c + map.uuid; return TXM[k] || (TXM[k] = new THREE.MeshLambertMaterial({color:c, map, side:THREE.DoubleSide})); };

// Canvas textures (linear filtering here: these are seen at an angle and read better smoothed).
export function tex(w, h, fn, rep = false, nearest = false){
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (nearest){ t.magFilter = t.minFilter = THREE.NearestFilter; } if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const noise = (g, w, h, cols, n, sz = 2) => { for (let i = 0; i < n; i++){ g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, sz, sz); } };
export let TX = null;
export function buildKitTextures(){
  if (TX) return TX;
  TX = {
    grass: tex(128, 128, (g, w, h) => { g.fillStyle = '#7f9a4f'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#6f8c44', '#8faa5c', '#768f48', '#9a9c5a', '#5f7d3c'], 2600, 2); noise(g, w, h, ['#a59a6a', '#5a7034'], 300, 3); }, true),
    sand: tex(64, 64, (g, w, h) => { g.fillStyle = '#cbbd9a'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#bdb08c', '#d8ccab', '#b3a47e'], 900); }, true),
    walk: tex(64, 128, (g, w, h) => { g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#bfbcb2', '#d2cfc6'], 500); g.fillStyle = '#9d9a92'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); }, true),
    asph: tex(128, 128, (g, w, h) => { g.fillStyle = '#74767b'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#696b70', '#7e8085', '#707277', '#888a8e'], 4000, 2); g.strokeStyle = '#55565b'; g.lineWidth = 1; for (let i = 0; i < 5; i++){ g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 10; k++){ x += Math.random() * 8 - 4; y += 5; g.lineTo(x, y); } g.stroke(); } }, true),
    lot: tex(128, 128, (g, w, h) => { g.fillStyle = '#55575d'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#4c4e54', '#606268'], 2500); g.fillStyle = '#e8e6dc'; for (let x = 4; x < w; x += 32) g.fillRect(x, 0, 2, 70); }, true),
    brick: tex(64, 64, (g, w, h) => { g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w + 16; x += 16){ g.fillStyle = ['#ffffff', '#e8e2da', '#f2ece4'][Math.random() * 3 | 0]; g.fillRect(x - 8, y, 15, 7); } }, true),
  };
  // alpha-tested fences: black iron, chain link, white picket
  const alpha = (name, w, h, fn) => { const t = tex(w, h, fn, true); defMat(name, new THREE.MeshLambertMaterial({map:t, alphaTest:.5, side:THREE.DoubleSide, transparent:false})); };
  alpha('iron', 64, 64, (g, w, h) => { g.fillStyle = '#16181a'; for (let x = 2; x < w; x += 8) g.fillRect(x, 4, 2, h - 4); g.fillRect(0, 6, w, 3); g.fillRect(0, h - 10, w, 3); for (let x = 2; x < w; x += 8){ g.beginPath(); g.moveTo(x - 2, 6); g.lineTo(x + 1, 0); g.lineTo(x + 4, 6); g.fill(); } });
  alpha('chain', 64, 64, (g, w, h) => { g.strokeStyle = '#b9bec2'; g.lineWidth = 1; for (let x = -64; x < 128; x += 6){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.moveTo(x + 64, 0); g.lineTo(x, 64); g.stroke(); } g.fillStyle = '#9aa0a4'; g.fillRect(0, 0, w, 2); });
  alpha('picket', 64, 32, (g, w, h) => { g.fillStyle = '#f4f4ee'; for (let x = 1; x < w; x += 8){ g.fillRect(x, 5, 5, h - 5); g.beginPath(); g.moveTo(x, 5); g.lineTo(x + 2.5, 1); g.lineTo(x + 5, 5); g.fill(); } g.fillRect(0, 10, w, 2); g.fillRect(0, h - 8, w, 2); });
  alpha('rail', 64, 32, (g, w, h) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); for (let x = 2; x < w; x += 6) g.fillRect(x, 0, 2, h); });
  defMat('brick', new THREE.MeshLambertMaterial({map:TX.brick, flatShading:true}));
  defMat('glass', new THREE.MeshLambertMaterial({color:'#2a3846', emissive:'#0b1622', flatShading:true}));
  return TX;
}
// A text sign material (cached by key).
export function signMat(key, w, h, draw){ if (MATS[key]) return key; defMat(key, new THREE.MeshLambertMaterial({map:tex(w, h, draw), flatShading:true})); return key; }
export const yawFrame = () => Math.atan2(-tf.x, -tf.z);
