// Instancing batch for static scenery. Set the frame FR (usually via track.frame()),
// then put() primitives in that frame's local space (x = across, y = up, z = along, -z forward).
// flush(group) turns everything queued into one InstancedMesh per geometry+material.
// Flat '#hex' colors (and tinted skins registered in TINT) share one material per geometry and
// carry their color per instance, so a street with dozens of colors is still a few draw calls.
import * as THREE from 'three';
import { GEO, M, matOf, TINT } from './materials.js';

let BATCH = new Map();
export const FR = new THREE.Matrix4(), _q = new THREE.Quaternion();
const _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color();
export function batchOf(g, mat){ const k = g + '|' + mat; let b = BATCH.get(k); if (!b){ b = {g, mat, list:[], cols:[]}; BATCH.set(k, b); } return b; }
export function put(g, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0){
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
  let col = null; if (mat[0] === '#'){ col = mat; mat = '#'; } else { const t = TINT.get(mat); if (t){ col = t[1]; mat = t[0]; } }
  const b = batchOf(g, mat); b.list.push(FR.clone().multiply(_m)); b.cols[b.list.length - 1] = col;
}
export function flush(group){
  for (const b of BATCH.values()){
    const im = new THREE.InstancedMesh(GEO[b.g], b.mat === '#' ? M('#ffffff') : matOf(b.mat), b.list.length);
    b.list.forEach((m, i) => im.setMatrixAt(i, m));
    if (b.cols.some(c => c)) b.list.forEach((m, i) => im.setColorAt(i, _c.set(b.cols[i] || '#ffffff')));
    im.frustumCulled = false; group.add(im);
  }
  BATCH = new Map();
}
