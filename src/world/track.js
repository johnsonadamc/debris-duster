// Track: a spline street. Everything is positioned by s (distance along the track)
// and x (signed offset across it; + is right of travel). at(s) fills tp/tf/tr with
// the point, forward and right vectors at s.
import * as THREE from 'three';
import { W } from '../state.js';
import { FR } from '../render/batch.js';

export const tp = new THREE.Vector3(), tf = new THREE.Vector3(), tr = new THREE.Vector3();
const _v = new THREE.Vector3();
export function buildTrack(d){
  const pts = d.pts.map(p => new THREE.Vector3(p[0], p[2] || 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(pts, !!d.closed, 'centripetal');
  const len = curve.getLength(), N = Math.ceil(len / 1.5), P = [], F = [];
  for (let i = 0; i <= N; i++){ const u = i / N; P.push(curve.getPointAt(u)); const t = curve.getTangentAt(u); F.push(new THREE.Vector3(t.x, 0, t.z).normalize()); }
  return {len, N, P, F, closed:!!d.closed};
}
export function at(s){
  const T = W.T;
  let u = s / T.len; u = T.closed ? ((u % 1) + 1) % 1 : Math.max(0, Math.min(1, u));
  const fi = u * T.N, i = Math.min(T.N - 1, Math.floor(fi)), k = fi - i;
  tp.lerpVectors(T.P[i], T.P[i + 1], k); tf.lerpVectors(T.F[i], T.F[i + 1], k).normalize(); tr.set(-tf.z, 0, tf.x);
}
export const yawOf = f => Math.atan2(-f.x, -f.z);
// Set the batch frame FR to track position (s, x), facing along the track.
export function frame(s, x, yo = 0, face = 0){ at(s); _v.copy(tp).addScaledVector(tr, x); _v.y += yo; FR.makeRotationY(yawOf(tf) + face); FR.setPosition(_v); }
export function place(obj, s, x, y = 0, face = 0){ at(s); obj.position.copy(tp).addScaledVector(tr, x); obj.position.y += y; obj.rotation.y = yawOf(tf) + face; }
export function worldAt(s, x, y, out){ at(s); return out.copy(tp).addScaledVector(tr, x).setY(tp.y + y); }
// A strip following the whole track from offset a to b (heights ya/yb may be functions of the track point).
export function ribbon(a, b, ya, yb, col, map = null, vrep = 8, jit = .1){
  const T = W.T, N = T.N, pos = [], cl = [], uv = [], idx = [], c = new THREE.Color(col);
  for (let i = 0; i <= N; i++){
    const P0 = T.P[i], F0 = T.F[i], rx = -F0.z, rz = F0.x;
    for (const [o, y, uu] of [[a, ya, 0], [b, yb, 1]]){
      const yy = typeof y === 'function' ? y(P0) : y; pos.push(P0.x + rx * o, P0.y + yy, P0.z + rz * o);
      const t = 1 + (Math.random() - .5) * jit * 2; cl.push(c.r * t, c.g * t, c.b * t); uv.push(uu, i * T.len / T.N / vrep);
    }
    if (i < N){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors:true, map, side:THREE.DoubleSide, flatShading:!map})); m.frustumCulled = false; W.LG.add(m); return m;
}
