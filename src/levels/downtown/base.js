// What the whole downtown route stands on. The drive is one long U (down Palafox to the bay, back up Jefferson, out along
// Bayfront and up 17th Ave), so its legs come close to each other: lower Palafox and Jefferson are one block apart. The
// strips that follow the track (walks, lawns, lots) cannot reach far without lying across another leg, so beyond them
// the ground is ONE height field over the whole map: each vertex takes the height of the nearest piece of road (a
// little under it), the bay side of the waterfront legs drops under the water, and the bluff rises north of Bayfront.
// The bay is one animated water plane at y = 0. free(s, x) tells a builder whether a spot is clear of the other legs.
import * as THREE from 'three';
import { W } from '../../state.js';
import { SPECIAL } from '../../render/materials.js';
import { TX, chunks } from '../12th-avenue/kit.js';
import { stopAt, BAYF } from './route.js';
import { RH, vstrip, flatMap } from './street.js';

const CELL = 25;                                   // spatial hash of track samples
let HASH = null, STEP = 1.5;
function hashTrack(){
  const T = W.T; HASH = new Map(); STEP = T.len / T.N;
  for (let i = 0; i <= T.N; i++){ const p = T.P[i], k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); (HASH.get(k) || HASH.set(k, []).get(k)).push(i); }
}
// The nearest track sample to a world point (searching rings of hash cells out to maxR m); -1 if none that close.
const NEAR = {i:-1, d:1e9, x:0};
function nearest(wx, wz, maxR = 120, skip = null){
  const T = W.T, cx = Math.floor(wx / CELL), cz = Math.floor(wz / CELL), R = Math.ceil(maxR / CELL); NEAR.i = -1; NEAR.d = maxR * maxR;
  for (let r = 0; r <= R; r++){
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++){
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const list = HASH.get((cx + a) + ',' + (cz + b)); if (!list) continue;
      for (const i of list){ if (skip && skip(i)) continue; const p = T.P[i], d = (p.x - wx) ** 2 + (p.z - wz) ** 2; if (d < NEAR.d){ NEAR.d = d; NEAR.i = i; } }
    }
    if (NEAR.i >= 0 && Math.sqrt(NEAR.d) < (r - .5) * CELL) break;   // nothing in a further ring can be nearer
  }
  if (NEAR.i >= 0){ const p = T.P[NEAR.i], f = T.F[NEAR.i]; NEAR.x = (wx - p.x) * -f.z + (wz - p.z) * f.x; NEAR.d = Math.sqrt(NEAR.d); }
  return NEAR;
}

// Is the spot at (s, x) clear of every other leg of the route by `pad` m beyond that leg's road edge (+ its frontage)?
const _w = new THREE.Vector3();
export function free(s, x, pad = 14){
  const T = W.T, i0 = s / STEP; at2(s, x);
  const n = nearest(_w.x, _w.z, RH + pad + 2, i => Math.abs(i - i0) * STEP < 90);
  return n.i < 0 || n.d > RH + pad;
}
function at2(s, x){ const T = W.T, u = Math.max(0, Math.min(1, s / T.len)), fi = u * T.N, i = Math.min(T.N - 1, Math.floor(fi)), k = fi - i, p = T.P[i], q = T.P[i + 1], f = T.F[i]; _w.set(p.x + (q.x - p.x) * k - f.z * x, 0, p.z + (q.z - p.z) * k + f.x * x); }

// Water by stop and side: the bay beyond the plaza loop, the ship slip beside Jefferson St, the bay right of Bayfront,
// the mouth of the bayou by the roundabout. Land strips laid by the zone builders cover the shore itself.
export function wet(k, x){
  if (k >= 138 && k <= 146.5 && x > 3) return true;
  if (k > 146.5 && k <= 166 && x > 4 && x < 80) return true;
  if (k >= BAYF.bay && k <= 301.5 && x > 3) return true;    // before it, the corner onto Bayfront and the porch house's lawn are dry land; on round the outside of the ring
  if (k > 301.5 && k <= 312 && x > 22) return true;          // the bayou past 17th Ave's lawn
  return false;
}
// The bluff north of Bayfront: East Hill climbs away from the water on the left.
// It fades out before the roundabout (stop 292): past there the nearest stretch of track flips from Bayfront to 17th Ave,
// and a bluff kept up to the turn stood as a wall beside the road.
const bluff = (k, x) => k < 212 || k > 292 || x > -36 ? 0 : Math.min(1, (-x - 36) / 110) * (k < 222 ? (k - 212) / 10 : k > 274 ? (292 - k) / 18 : 1) * 13;

let HF = null;                                     // {x0, z0, n, m, c, h: Float32Array}
export function groundY(wx, wz){
  if (!HF) return 0;
  const fx = (wx - HF.x0) / HF.c, fz = (wz - HF.z0) / HF.c, i = Math.max(0, Math.min(HF.n - 1, Math.floor(fx))), j = Math.max(0, Math.min(HF.m - 1, Math.floor(fz))), u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j)), n1 = HF.n + 1, H = HF.h;
  const a = H[j * n1 + i], b = H[j * n1 + i + 1], c = H[(j + 1) * n1 + i], d = H[(j + 1) * n1 + i + 1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Height of the ground field at track spot (s, x), relative to the road there: for things set back beyond the strips.
export function liftAt(s, x){ at2(s, x); const T = W.T, u = Math.max(0, Math.min(1, s / T.len)), i = Math.min(T.N, Math.round(u * T.N)); return groundY(_w.x, _w.z) - T.P[i].y; }

export function buildBase(road){
  const T = W.T, LG = W.LG; hashTrack();
  // the rider's band: one textured strip the whole way (each stretch lays its own other lanes, curbs and walks)
  vstrip(-40, T.len + 40, -RH, RH, 0, flatMap(road), 0, 1, 24);
  // the height field
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of T.P){ x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const c = 20, pad = 460; x0 = Math.floor((x0 - pad) / c) * c; z0 = Math.floor((z0 - pad) / c) * c; const n = Math.ceil((x1 + pad - x0) / c), m = Math.ceil((z1 + pad - z0) / c);
  const h = new Float32Array((n + 1) * (m + 1)), pos = [], uv = [], col = [], idx = [], dry = new THREE.Color('#7f8f5c'), lush = new THREE.Color('#ffffff'), _c = new THREE.Color();
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++){
    const wx = x0 + i * c, wz = z0 + j * c; let r = nearest(wx, wz, 160);
    if (r.i < 0){ let bd = 1e18, bi = 0; for (let q = 0; q <= T.N; q += 8){ const p = T.P[q], d = (p.x - wx) ** 2 + (p.z - wz) ** 2; if (d < bd){ bd = d; bi = q; } } const p = T.P[bi], f = T.F[bi]; r = {i:bi, d:Math.sqrt(bd), x:(wx - p.x) * -f.z + (wz - p.z) * f.x}; }
    const k = stopAt(r.i * STEP), y0 = T.P[r.i].y;
    let y = wet(k, r.x) ? -2.6 : y0 - .35 + bluff(k, r.x);
    h[j * (n + 1) + i] = y; pos.push(wx, y, wz); uv.push(wx / 9, wz / 9);
    _c.copy(lush).lerp(dry, Math.min(1, Math.max(0, (r.d - 60) / 300)) * .5); col.push(_c.r, _c.g, _c.b);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++){ const a = j * (n + 1) + i, b = a + 1, cc = a + n + 1, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
  HF = {x0, z0, n, m, c, h};
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const gm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({map:TX.grass, vertexColors:true})); gm.frustumCulled = false; gm.receiveShadow = true; gm.userData.noShadow = true; LG.add(gm);
  // the bay
  const w = new THREE.Mesh(new THREE.PlaneGeometry(n * c + 600, m * c + 600, 56, 56), SPECIAL.water); w.rotation.x = -Math.PI / 2; w.position.set(x0 + n * c / 2, 0, z0 + m * c / 2);
  w.frustumCulled = false; w.userData.noShadow = true; LG.add(w); W.waterMesh = w;
}

// Chunk visibility for a route that folds back on itself: the usual window round the rider (with shadows), plus any
// other stretches of track that can be seen from here (across the block from Jefferson St: lower Palafox).
export function showRanges(main, extra = []){
  const CH = 80;
  for (let i = 0; i < chunks.length; i++){
    const c = chunks[i]; if (!c) continue; const a = i * CH, b = a + CH;
    const v = (b > main[0] && a < main[1]) || extra.some(r => b > r[0] && a < r[1]), cs = b > main[2] && a < main[3], st = (v ? 1 : 0) | (cs ? 2 : 0);
    if (c.st !== st){ c.st = st; for (const mm of c){ mm.visible = v; mm.castShadow = cs && !mm.userData.flat; } }
  }
}
