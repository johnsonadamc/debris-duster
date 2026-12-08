// Building kit for the 12th Avenue rebuild: a color-instanced batcher (one InstancedMesh per
// geometry + material + 60 m chunk, colors per instance), extra primitive shapes, segmented
// ground strips that follow the track, and canvas-made materials (signs, fences, grass).
// Chunks are shown only near the rider (see tick() in ../12th-avenue.js) to keep phones fast.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../../state.js';
import { FR } from '../../render/batch.js';
import { frame, at, tp, tf, tr } from '../../world/track.js';
import { roadCanvas, asphCanvas, sandCanvas, grassCanvas, walkCanvas, leafCanvas, barkCanvas, litterCanvas, driftCanvas, sprayCanvas, mossCanvas } from './surfaces.js';

export const CH = 80;                         // chunk length along the track (m)
// Side profile [length, height] pairs (nose at +length) extruded across the width: car bodies and their glass.
const prof = (pts, w) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); return new THREE.ExtrudeGeometry(sh, {depth:w, bevelEnabled:false}).translate(0, 0, -w / 2).rotateY(Math.PI / 2); };
// A canopy clump: a ball pushed out into a handful of rounded lumps, shaded per vertex (dark and cool
// underneath, sunlit and warm on top) so a tree reads as leaf masses and not as a cut gem. Kept at 80
// triangles: a finer ball looked the same at the game's resolution and cost a fifth more triangles per frame.
const BUMPS = (() => { let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, out = []; for (let i = 0; i < 9; i++){ const v = new THREE.Vector3(r() * 2 - 1, r() * 1.6 - .5, r() * 2 - 1).normalize(); out.push([v, .14 + r() * .2, .1 + r() * .16]); } return out; })();
function lumpy(detail){
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i).normalize(); let d = 0; for (const [c, a, w] of BUMPS) d += a * Math.exp(-(1 - v.dot(c)) / w);
    const t = Math.min(1, Math.max(0, v.y * .55 + .5)), sh = (.86 + .5 * t * t * (3 - 2 * t)) * (.86 + d * .7);
    col[i * 3] = sh * (.9 + .16 * t); col[i * 3 + 1] = sh; col[i * 3 + 2] = sh * (1.06 - .2 * t);
    v.multiplyScalar(Math.min(1.06, .76 + d)); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('normal'); const m = mergeVertices(g, .02); m.computeVertexNormals(); return m;   // welded, so it shades as soft masses
}
// Trunk or limb, 1 tall, with bark running up it (same triangle counts as the plain 'taper' and 'cyl5').
function trunkGeo(top, sides, rows){
  const g = new THREE.CylinderGeometry(top, 1, 1, sides, rows), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2);
  return g;
}
// Palm fronds, in the box a 'cone' frond used to fill (stem end at y = -.5 by the trunk, tip at y = +.5, x across,
// +z hangs down once placed), so they drop into the same P() calls. Shaded per vertex: dark at the stem, light at the tips.
function leafGeo(tris){   // tris: [[x, y, z, shade] * 3, ...]
  const pos = [], col = []; for (const t of tris) for (const [x, y, z, k] of t){ pos.push(x, y, z); col.push(k * .96, k, k * .88); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
// Fan palm (sabal): a stem, then a pleated fan of pointed leaflets with drooping tips.
function fanFrond(){
  const t = [], hub = [0, -.12, 0, .62], N = 11, ring = [];
  t.push([[-.035, -.5, 0, .55], [.035, -.5, 0, .55], [0, -.1, .1, .62]]);
  for (let k = 0; k <= 2 * N; k++){ const a = (k / (2 * N) - .5) * 2.7, tip = k % 2 === 1, r = (tip ? .62 : .36) * (1 - .22 * (a / 1.35) ** 2); ring.push([Math.sin(a) * r * 1.5, -.12 + Math.cos(a) * r, tip ? .55 + Math.abs(a) * .5 : -.5, tip ? 1.12 : .78]); }
  for (let k = 0; k < 2 * N; k++) t.push([hub, ring[k], ring[k + 1]]);
  return leafGeo(t);
}
// Feather palm (date palm): a long arching midrib with leaflets down both sides.
function plumeFrond(){
  const t = [], N = 10, rib = y => [0, y, (y + .5) ** 2 * 1.2, .7];
  for (let i = 0; i < N; i++){
    const y0 = -.5 + i / N, y1 = y0 + 1 / N, w = (.25 + .75 * Math.sin(Math.PI * Math.pow((i + .5) / N, .7))) * .95, a = rib(y0), b = rib(y1);
    for (const sd of [-1, 1]) t.push([a, b, [sd * w, y1 + .04, b[2] + .9 + (i % 2) * .5, 1.1]]);
  }
  return leafGeo(t);
}
// A canopy cluster for the live oaks: leaf-spray cards (alpha cutouts, see sprayCanvas) set around a ball, some lying
// on its surface and some standing out from it, so the outline is ragged and sky and limbs show through the gaps.
// Normals point out from the middle, so the cluster is lit as one rounded mass; each card is two-faced by doubling
// its triangles (a double-sided material would flip those normals on the back). 15 cards, 60 triangles.
function sprayGeo(){
  let q = 191; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const pos = [], uv = [], nor = [], col = [], d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 15; i++){
    const a = (i + r()) / 15 * 6.2832 * 2.4, y = i < 3 ? .75 + r() * .2 : -.5 + r() * 1.2; d.set(Math.cos(a) * Math.sqrt(Math.max(0, 1 - y * y)), y, Math.sin(a) * Math.sqrt(Math.max(0, 1 - y * y))).normalize();
    c.copy(d).multiplyScalar(.42 + r() * .22); const hs = .58 + r() * .18;
    u.crossVectors(d, UPV); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); v.crossVectors(u, d);
    if (i % 2){ v.copy(d); u.applyAxisAngle(d, r() * 3).normalize(); }                    // standing out from the ball
    else { const sp = r() * 6.2832, uu = u.clone().multiplyScalar(Math.cos(sp)).addScaledVector(v, Math.sin(sp)); v.crossVectors(d, uu).addScaledVector(d, (r() - .5) * .7).normalize(); u.copy(uu); }   // lying on it, tilted
    const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const order of [quad, [quad[0], quad[2], quad[1], quad[3], quad[5], quad[4]]]) for (const [su, sv] of order){
      p.copy(c).addScaledVector(u, su * hs).addScaledVector(v, sv * hs); pos.push(p.x, p.y, p.z); uv.push(su * .5 + .5, sv * .5 + .5);
      const n = p.clone().normalize(); nor.push(n.x, n.y * .8 + .25, n.z);
      const t = Math.min(1, Math.max(0, n.y * .5 + .55)), sh = (.62 + .7 * t) * (.8 + .3 * Math.min(1, p.length())); col.push(sh * (.92 + .14 * t), sh, sh * (1.04 - .2 * t));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.normalizeNormals(); return g;
}
// Spanish moss: two crossed cards, 1 tall, hanging from y = +.5.
function mossGeo(){
  const gs = [0, Math.PI / 2].flatMap(a => [0, Math.PI].map(b => new THREE.PlaneGeometry(1, 1).rotateY(a + b)));
  return mergeGeometries(gs);
}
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
  blob: lumpy(1),                                          // canopy clumps
  trunk: trunkGeo(.62, 7, 1), bough: trunkGeo(.95, 5, 1),       // tree trunks and limbs, with bark
  spray: sprayGeo(), moss: mossGeo(),                      // live oak canopy cluster, Spanish moss
  frond: fanFrond(), plume: plumeFrond(),                  // palm leaves
  litter: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),   // leaves or sand lying on pavement (soft-edged, see flushKit)
  drift: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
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
// Shapes that bring their own look when placed with a plain '#hex' color (the color still tints each one).
const GEOMAT = {};                  // near the rider these shapes are drawn with the finer geometry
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
    const mat = b.mk === '#' && GEOMAT[b.g] || MATS[b.mk], im = new THREE.InstancedMesh(SHAPES[b.g], mat, b.mats.length);
    b.mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, _c.set(b.cols[i])); });
    im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true;
    if (mat && mat.transparent){ im.userData.flat = true; im.castShadow = false; im.renderOrder = 2; }   // litter lying on the road casts nothing
    (chunks[b.ch] ||= []).push(im); group.add(im);
  }
  BAT = new Map();
}
// Show chunks overlapping [s0, s1]; only those overlapping [c0, c1] (the sun's shadow box) cast shadows.
export function showChunks(s0, s1, c0 = s0, c1 = s1){
  for (let i = 0; i < chunks.length; i++){
    const c = chunks[i]; if (!c) continue; const a = i * CH, b = a + CH, v = b > s0 && a < s1, cs = b > c0 && a < c1, st = (v ? 1 : 0) | (cs ? 2 : 0);
    if (c.st !== st){ c.st = st; for (const m of c){ m.visible = v; m.castShadow = cs && !m.userData.flat; } }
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
const ctex = (canvas, aniso = 8) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const ROADV = 24;                      // meters of road one repeat of TX.road covers (strip(..., TX.road, 1, ROADV))
// The beach's own road texture (sun-bleached, sand in from the edges), painted the first time that street is built.
let sandRoad = null; export const sandRoadTex = () => sandRoad ||= ctex(roadCanvas(512, 1024, {sand:true, seed:17, base:[132, 132, 131]}));
export const sandTex = (base, seed, amp) => ctex(sandCanvas(256, 256, base, seed, amp));
export let TX = null;
export function buildKitTextures(){
  if (TX) return TX;
  TX = {
    // painted in surfaces.js. road: the whole main road, curb to curb across the texture and ROADV meters along it
    grass: ctex(grassCanvas(256, 256)),
    sand: ctex(sandCanvas(128, 128, [203, 189, 154])),
    walk: ctex(walkCanvas(64, 256)),
    asph: ctex(asphCanvas(256, 256)),
    road: ctex(roadCanvas(512, 1024)),
    lot: tex(128, 128, (g, w, h) => { g.fillStyle = '#55575d'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#4c4e54', '#606268'], 2500); g.fillStyle = '#e8e6dc'; for (let x = 4; x < w; x += 32) g.fillRect(x, 0, 2, 70); }, true),
    brick: tex(64, 64, (g, w, h) => { g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w + 16; x += 16){ g.fillStyle = ['#ffffff', '#e8e2da', '#f2ece4'][Math.random() * 3 | 0]; g.fillRect(x - 8, y, 15, 7); } }, true),
  };
  // alpha-tested fences: black iron, chain link, white picket
  const alpha = (name, w, h, fn) => { const t = tex(w, h, fn, true); defMat(name, new THREE.MeshLambertMaterial({map:t, alphaTest:.5, side:THREE.DoubleSide, transparent:false})); };
  alpha('iron', 64, 64, (g, w, h) => { g.fillStyle = '#16181a'; for (let x = 2; x < w; x += 8) g.fillRect(x, 4, 2, h - 4); g.fillRect(0, 6, w, 3); g.fillRect(0, h - 10, w, 3); for (let x = 2; x < w; x += 8){ g.beginPath(); g.moveTo(x - 2, 6); g.lineTo(x + 1, 0); g.lineTo(x + 4, 6); g.fill(); } });
  alpha('chain', 64, 64, (g, w, h) => { g.strokeStyle = '#b9bec2'; g.lineWidth = 1; for (let x = -64; x < 128; x += 6){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.moveTo(x + 64, 0); g.lineTo(x, 64); g.stroke(); } g.fillStyle = '#9aa0a4'; g.fillRect(0, 0, w, 2); });
  alpha('picket', 64, 32, (g, w, h) => { g.fillStyle = '#f4f4ee'; for (let x = 1; x < w; x += 8){ g.fillRect(x, 5, 5, h - 5); g.beginPath(); g.moveTo(x, 5); g.lineTo(x + 2.5, 1); g.lineTo(x + 5, 5); g.fill(); } g.fillRect(0, 10, w, 2); g.fillRect(0, h - 8, w, 2); });
  alpha('rail', 64, 32, (g, w, h) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); for (let x = 2; x < w; x += 6) g.fillRect(x, 0, 2, h); });
  // plants: leaf flecks over the per-vertex shading of a canopy clump, bark on trunks and limbs
  const leaf = ctex(leafCanvas(64, 64), 2); leaf.repeat.set(3, 2);
  GEOMAT.blob = new THREE.MeshLambertMaterial({map:leaf, vertexColors:true});
  // cut-out foliage: alpha test, smoothed by the render target's multisampling; shadows are cut out the same way
  GEOMAT.spray = new THREE.MeshLambertMaterial({map:ctex(sprayCanvas(128, 128), 4), vertexColors:true, alphaTest:.4, alphaToCoverage:true});
  GEOMAT.moss = new THREE.MeshLambertMaterial({map:ctex(mossCanvas(32, 128), 4), alphaTest:.4, alphaToCoverage:true});
  GEOMAT.frond = GEOMAT.plume = new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true, side:THREE.DoubleSide});
  GEOMAT.trunk = GEOMAT.bough = new THREE.MeshLambertMaterial({map:ctex(barkCanvas(32, 64), 2)});
  // leaves and sand lying on pavement: blended, never written to depth, so overlapping patches cannot flicker
  const lying = map => new THREE.MeshLambertMaterial({map, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2});
  GEOMAT.litter = lying(ctex(litterCanvas(128, 128), 4)); GEOMAT.drift = lying(ctex(driftCanvas(128, 128), 4));
  defMat('brick', new THREE.MeshLambertMaterial({map:TX.brick, flatShading:true}));
  defMat('glass', new THREE.MeshLambertMaterial({color:'#2a3846', emissive:'#0b1622', flatShading:true}));
  return TX;
}
// A text sign material (cached by key).
export function signMat(key, w, h, draw){ if (MATS[key]) return key; defMat(key, new THREE.MeshLambertMaterial({map:tex(w, h, draw), flatShading:true})); return key; }
export const yawFrame = () => Math.atan2(-tf.x, -tf.z);
