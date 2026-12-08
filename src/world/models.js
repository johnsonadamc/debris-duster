// Shaped models for the things parked and working along the streets: cars, the school bus, utility and debris truck
// cabs, wheels, hi-vis workers, cones and drums (Adam, Dec 2026: one more fidelity pass on "background objects like
// cars and the utility trucks and workers on the roads", all streets). Before this they were stacks of boxes and
// slab-sided extrusions. Here a body is a skin stretched over cross-sections (rounded sides, a roof narrower than the
// doors, a nose that tapers, wheel arches cut into it), with smooth shading, glass that is part of the body, round
// tires with spoked rims, and a little gloss on paint and glass.
// Each model is ONE geometry with its colors baked in per vertex, so a parked car is one instance where it used to be
// about thirty. The `paint` attribute says what a vertex is: 0 = matte (tires, trim, cloth), 1 = paintwork (takes the
// instance color and shines), 2 = glass, chrome and lamps (keeps its own color and shines).
// Everything faces local -z with its wheels or boots on y = 0, like the rest of the kit.
import * as THREE from 'three';

const CC = {}, lin = h => CC[h] || (CC[h] = (() => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; })());
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _n = new THREE.Matrix3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
const tab = (T, z) => { if (z <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (z <= T[i][0]){ const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0] || 1); } return T[T.length - 1][1]; };

// The one material for all of these: vertex colors, the instance color only where paint = 1, gloss where paint > 0.
let PAINT = null;
export function paintMat(){
  if (PAINT) return PAINT;
  PAINT = new THREE.MeshPhongMaterial({ vertexColors:true, specular:'#8a8f98', shininess:46 });
  PAINT.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float paint;\nvarying float vGloss;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vGloss = min(paint, 1.0);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, 1.0 - abs(paint - 1.0));\n#endif');
    sh.fragmentShader = 'varying float vGloss;\n' + sh.fragmentShader.replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\n material.specularColor *= vGloss;');
  };
  return PAINT;
}

export class Solid {
  constructor(){ this.p = []; this.n = []; this.c = []; this.k = []; this.M = null; }
  // Run fn with everything it adds moved by: translate (x, y, z), then turn (rx, ry, rz).
  at(x, y, z, rx, ry, rz, fn){ const old = this.M, T = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); this.M = old ? old.clone().multiply(T) : T; fn(); this.M = old; return this; }
  vert(x, y, z, nx, ny, nz, col, k){
    if (this.M){ _p.set(x, y, z).applyMatrix4(this.M); x = _p.x; y = _p.y; z = _p.z; _p.set(nx, ny, nz).transformDirection(this.M); nx = _p.x; ny = _p.y; nz = _p.z; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); this.k.push(k);
  }
  // Flat triangle / quad (corners counter-clockwise seen from outside).
  tri(a, b, c, col, k = 0){ _a.set(...a); _b.set(...b); _c.set(...c); _u.subVectors(_b, _a); _w.subVectors(_c, _a); _u.cross(_w).normalize(); const cl = typeof col === 'string' ? lin(col) : col; for (const v of [a, b, c]) this.vert(v[0], v[1], v[2], _u.x, _u.y, _u.z, cl, k); return this; }
  quad(a, b, c, d, col, k = 0){ return this.tri(a, b, c, col, k).tri(a, c, d, col, k); }
  box(col, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 0){
    const cl = lin(col), T = _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s), hx = sx / 2, hy = sy / 2, hz = sz / 2; _n.setFromMatrix4(T);
    const F = [[1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
      [0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
    for (const [nx, ny, nz, q] of F){ _d.set(nx, ny, nz).applyMatrix3(_n); const N = [_d.x, _d.y, _d.z], P = q.map(([a, b, c]) => { _a.set(a * hx, b * hy, c * hz).applyMatrix4(T); return [_a.x, _a.y, _a.z]; });
      for (const i of [0, 1, 2, 0, 2, 3]) this.vert(P[i][0], P[i][1], P[i][2], N[0], N[1], N[2], cl, k); }
    return this;
  }
  // Round bar from a to b, radius r0 at a and r1 at b, smooth sides. caps: 1 = at a, 2 = at b, 3 = both. sq squashes it front to back.
  cyl(col, r0, r1, a, b, segs = 8, k = 0, caps = 3, sq = 1){
    const cl = lin(col); _a.set(...a); _b.set(...b); _d.subVectors(_b, _a).normalize(); _u.set(Math.abs(_d.y) > .9 ? 1 : 0, Math.abs(_d.y) > .9 ? 0 : 1, 0).cross(_d).normalize(); _w.crossVectors(_d, _u);
    const A = [...a], B = [...b], D = [_d.x, _d.y, _d.z], U = [_u.x, _u.y, _u.z], Wv = [_w.x * sq, _w.y * sq, _w.z * sq], ring = (O, r, t) => { const c = Math.cos(t), s = Math.sin(t); return [[O[0] + (U[0] * c + Wv[0] * s) * r, O[1] + (U[1] * c + Wv[1] * s) * r, O[2] + (U[2] * c + Wv[2] * s) * r], [U[0] * c + Wv[0] * s, U[1] * c + Wv[1] * s, U[2] * c + Wv[2] * s]]; };
    for (let i = 0; i < segs; i++){
      const t0 = i / segs * 6.2832, t1 = (i + 1) / segs * 6.2832, [p0, n0] = ring(A, r0, t0), [p1, n1] = ring(A, r0, t1), [q0] = ring(B, r1, t0), [q1] = ring(B, r1, t1);
      for (const [p, n] of [[p0, n0], [p1, n1], [q1, n1], [p0, n0], [q1, n1], [q0, n0]]) this.vert(p[0], p[1], p[2], n[0], n[1], n[2], cl, k);
      if (caps & 1 && r0 > 0) for (const p of [A, p1, p0]) this.vert(p[0], p[1], p[2], -D[0], -D[1], -D[2], cl, k);
      if (caps & 2 && r1 > 0) for (const p of [B, q0, q1]) this.vert(p[0], p[1], p[2], D[0], D[1], D[2], cl, k);
    }
    return this;
  }
  // Smooth ball (rx, ry, rz) at (x, y, z); lat0..lat1 (-1 bottom .. 1 top) keeps only part of it (a hard hat is the top half).
  ball(col, rx, ry, rz, x, y, z, segs = 8, rows = 5, k = 0, lat0 = -1, lat1 = 1){
    const cl = lin(col), P = (i, j) => { const v = (lat0 + (lat1 - lat0) * j / rows) * Math.PI / 2, u = i / segs * 6.2832, cx = Math.cos(v) * Math.cos(u), cy = Math.sin(v), cz = Math.cos(v) * Math.sin(u), l = Math.hypot(cx / rx, cy / ry, cz / rz) || 1; return [x + cx * rx, y + cy * ry, z + cz * rz, cx / rx / l, cy / ry / l, cz / rz / l]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < segs; i++){ const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); for (const v of [a, c, b, a, d, c]) this.vert(v[0], v[1], v[2], v[3], v[4], v[5], cl, k); }
    return this;
  }
  // Upright body of oval rings: rings = [[y, rx, rz, x?, z?], ...] bottom to top; cols[i] colors the band above ring i.
  stack(rings, cols, segs = 10, k = 0){
    for (let j = 0; j < rings.length - 1; j++){ const A = rings[j], B = rings[j + 1], cl = lin(cols[Math.min(j, cols.length - 1)]);
      const P = (R, i) => { const u = i / segs * 6.2832, c = Math.cos(u), s = Math.sin(u), l = Math.hypot(c / R[1], s / R[2]) || 1; return [(R[3] || 0) + c * R[1], R[0], (R[4] || 0) + s * R[2], c / R[1] / l, 0, s / R[2] / l]; };
      for (let i = 0; i < segs; i++){ const a = P(A, i), b = P(A, i + 1), c = P(B, i + 1), d = P(B, i); for (const v of [a, c, b, a, d, c]) this.vert(v[0], v[1], v[2], v[3], v[4], v[5], cl, k); } }
    return this;
  }
  // A wheel on an axle along x at (x, r, z): round tire, sidewall, rim with spokes on the side that faces out (sign of `out`).
  wheel(x, z, r, w, out = Math.sign(x) || 1, rim = '#b9bdc4', segs = 10, spokes = 5){
    const xo = x + out * w / 2, xi = x - out * w / 2, T = lin('#16171a'), T2 = lin('#222327'), R1 = lin(rim), R2 = lin('#5c6068'), ri = r * .62, pt = (xx, rr, i) => { const t = i / segs * 6.2832; return [xx, r + Math.cos(t) * rr, z + Math.sin(t) * rr]; };
    const fl = (a, b, c, col, k) => out > 0 ? this.triN(a, b, c, [1, 0, 0], col, k) : this.triN(a, c, b, [-1, 0, 0], col, k);
    for (let i = 0; i < segs; i++){
      const a = pt(xo, r, i), b = pt(xo, r, i + 1), c = pt(xi, r, i + 1), d = pt(xi, r, i), n = p => [0, (p[1] - r) / r, (p[2] - z) / r];
      const q = out > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]; for (const v of q){ const nn = n(v); this.vert(v[0], v[1], v[2], nn[0], nn[1], nn[2], T, 0); }
      const e = pt(xo, ri, i), f = pt(xo, ri, i + 1); fl(a, e, f, T2, 0); fl(a, f, b, T2, 0);                                        // sidewall
      const dark = spokes && (i * spokes * 2 / segs | 0) % 2 === 1; fl([xo - out * .02, r, z], f, e, dark ? R2 : R1, dark ? 0 : 2);   // rim face
    }
    return this;
  }
  triN(a, b, c, N, col, k){ for (const v of [a, b, c]) this.vert(v[0], v[1], v[2], N[0], N[1], N[2], col, k); return this; }
  // A curved fender over a wheel: an arc of radius r about (r0 up, z), from angle a0 to a1 (0 = straight ahead of the wheel, PI = behind), x0..x1 wide.
  fender(col, x0, x1, y, z, r, a0 = .15, a1 = Math.PI - .15, segs = 7, k = 0, th = .05){
    const cl = lin(col), P = (i, rr, x) => { const t = a0 + (a1 - a0) * i / segs; return [x, y + Math.sin(t) * rr, z - Math.cos(t) * rr, 0, Math.sin(t), -Math.cos(t)]; };
    for (let i = 0; i < segs; i++){
      const a = P(i, r, x0), b = P(i + 1, r, x0), c = P(i + 1, r, x1), d = P(i, r, x1); for (const v of [a, b, c, a, c, d]) this.vert(v[0], v[1], v[2], v[3], v[4], v[5], cl, k);
      for (const x of [x0, x1]){ const e = P(i, r, x), f = P(i + 1, r, x), g = P(i + 1, r - th, x), h = P(i, r - th, x), N = [x === x0 ? Math.sign(x0 - x1) : Math.sign(x1 - x0), 0, 0]; this.triN(e, f, g, N, cl, k).triN(e, g, h, N, cl, k); }
    }
    return this;
  }
  // A skin over cross-sections. sts = [{z, pts:[[x, y], ...]}]: each is the right half of the section from the lower
  // edge up to the centerline on top; the left half is mirrored. face(i, j) says what the panel between sections i, i + 1
  // and points j, j + 1 is: [color at its lower edge, paint, color at its upper edge]. The ends are closed with flat caps.
  loft(sts, face, capA = null, capB = null){
    const m = sts[0].pts.length, R = 2 * m - 1, V = sts.map(s => { const ring = []; for (let j = 0; j < m; j++) ring.push([s.pts[j][0], s.pts[j][1], s.z]); for (let j = m - 2; j >= 0; j--) ring.push([-s.pts[j][0], s.pts[j][1], s.z]); return ring; });
    const N = V.map(r => r.map(() => [0, 0, 0])), cy = sts.map(s => (s.pts[0][1] + s.pts[m - 1][1]) / 2), F = [];
    for (let i = 0; i < sts.length - 1; i++) for (let r = 0; r < R - 1; r++){
      const a = V[i][r], b = V[i + 1][r], c = V[i + 1][r + 1], d = V[i][r + 1];
      for (const [p, q, s, ids] of [[a, b, c, [[i, r], [i + 1, r], [i + 1, r + 1]]], [a, c, d, [[i, r], [i + 1, r + 1], [i, r + 1]]]]){
        _u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); _w.set(s[0] - p[0], s[1] - p[1], s[2] - p[2]); _u.cross(_w); if (_u.lengthSq() < 1e-10) continue;
        const mx = (p[0] + q[0] + s[0]) / 3, my = (p[1] + q[1] + s[1]) / 3 - (cy[i] + cy[i + 1]) / 2, flip = _u.x * mx + _u.y * my < 0; if (flip) _u.negate();
        for (const [ii, rr] of ids){ N[ii][rr][0] += _u.x; N[ii][rr][1] += _u.y; N[ii][rr][2] += _u.z; }
        F.push([flip ? [ids[0], ids[2], ids[1]] : ids, i, r < m - 1 ? r : R - 2 - r]);
      }
    }
    for (const row of N) for (const n of row){ const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; }
    for (const [ids, i, j] of F){
      const f = face(i, j); if (!f) continue; const c0 = lin(f[0]), c1 = f[2] ? lin(f[2]) : c0, y0 = Math.min(sts[i].pts[j][1], sts[i + 1].pts[j][1], sts[i].pts[j + 1][1], sts[i + 1].pts[j + 1][1]), y1 = Math.max(sts[i].pts[j][1], sts[i + 1].pts[j][1], sts[i].pts[j + 1][1], sts[i + 1].pts[j + 1][1]);
      for (const [ii, rr] of ids){ const p = V[ii][rr], n = N[ii][rr], t = y1 > y0 ? (p[1] - y0) / (y1 - y0) : 0; this.vert(p[0], p[1], p[2], n[0], n[1], n[2], f[2] ? mixc(c0, c1, t) : c0, f[1]); }
    }
    for (const [cap, i, nz] of [[capA, 0, -1], [capB, sts.length - 1, 1]]){ if (!cap) continue; const ring = V[i], cl = lin(cap[0]), ctr = [0, cy[i], sts[i].z];
      for (let r = 0; r < R - 1; r++) nz < 0 ? this.triN(ctr, ring[r + 1], ring[r], [0, 0, -1], cl, cap[1]) : this.triN(ctr, ring[r], ring[r + 1], [0, 0, 1], cl, cap[1]);
      nz < 0 ? this.triN(ctr, ring[0], ring[R - 1], [0, 0, -1], cl, cap[1]) : this.triN(ctr, ring[R - 1], ring[0], [0, 0, 1], cl, cap[1]); }
    return this;
  }
  get tris(){ return this.p.length / 9; }
  geometry(){
    // make every triangle wind the way its normals point, so none is culled
    const p = this.p, n = this.n;
    for (let i = 0; i < p.length; i += 9){
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], wx = p[i + 6] - p[i], wy = p[i + 7] - p[i + 1], wz = p[i + 8] - p[i + 2];
      const gx = uy * wz - uz * wy, gy = uz * wx - ux * wz, gz = ux * wy - uy * wx;
      if (gx * (n[i] + n[i + 3] + n[i + 6]) + gy * (n[i + 1] + n[i + 4] + n[i + 7]) + gz * (n[i + 2] + n[i + 5] + n[i + 8]) < 0){
        for (const A of [p, n, this.c]) for (let q = 0; q < 3; q++){ const t = A[i + 3 + q]; A[i + 3 + q] = A[i + 6 + q]; A[i + 6 + q] = t; }
        const v = i / 3, t = this.k[v + 1]; this.k[v + 1] = this.k[v + 2]; this.k[v + 2] = t;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('paint', new THREE.Float32BufferAttribute(this.k, 1)); g.computeBoundingSphere(); return g;
  }
}

// ---------------------------------------------------------------- car and truck bodies
const TRIM = '#1b1c20', GL0 = '#101820', GL1 = '#3d586c', SG0 = '#0f161d', SG1 = '#2a3c4c';
// A body from a few tables along its length (z, nose at the most negative z):
//   top: roof / hood / deck height. belt: bottom of the side windows. wid: half width. gc: lower edge.
//   arches: [[z, wheel radius]]. tum: how far the roof edge leans in per meter of window height. rise: crown of the roof.
//   cuts: extra section positions. face(i, j, zm): see Solid.loft (j: 0 sill, 1 side, 2 window band, 3 roof edge, 4 top).
export function body(S, o){
  const zs = new Set(o.cuts), z0 = o.top[0][0], z1 = o.top[o.top.length - 1][0];
  for (const T of [o.top, o.belt, o.wid]) for (const [z] of T) zs.add(z);
  for (const [zc, r] of o.arches || []){ const R = r + .09; for (const k of [-R - .03, -R * .74, R * .74, R + .03]) zs.add(zc + k); }
  const list = [...zs].filter(z => z >= z0 && z <= z1).sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > .025);
  const sts = list.map(z => {
    const top = tab(o.top, z), belt = Math.min(tab(o.belt, z), top - .03), w = tab(o.wid, z); let yb = typeof o.gc === 'number' ? o.gc : tab(o.gc, z);
    for (const [zc, r] of o.arches || []){ const R = r + .09, dz = Math.abs(z - zc); if (dz < R) yb = Math.max(yb, r + Math.sqrt(R * R - dz * dz)); }
    const y1 = Math.min(yb + .1, belt - .1), gh = Math.max(0, top - belt - .04), xt = w * .99 - (o.tum ?? .3) * gh, rise = (o.rise ?? .035) * Math.min(1, gh * 4 + .25);
    return { z, pts:[[w * .9, yb], [w, y1], [w * .99, belt], [xt, top - .04], [xt * .78, top + rise * .55], [0, top + rise]] };
  });
  const zm = i => (sts[i].z + sts[i + 1].z) / 2;
  S.loft(sts, (i, j) => o.face(i, j, zm(i)), o.capA ?? ['#ffffff', 1], o.capB ?? ['#ffffff', 1]);
  return sts;
}
const inR = (z, a, b) => z > a && z < b;

// kind: sedan, hatch, suv, van, pickup. The instance color paints it.
const CARS = {
  //        L     hw   r    belt  roof  cowl   wTop   rTop  deck (rear window foot)  deckY  pillars        seat of glass ends
  sedan:  { L:4.6, hw:.9,  r:.33, belt:.93, roof:1.42, cowl:-.98, wt:-.32, rt:.92, db:1.58, deck:.98, hood:[.7, .8], pil:[.3], gEnd:.92 },
  hatch:  { L:4.1, hw:.88, r:.32, belt:.95, roof:1.46, cowl:-.9, wt:-.28, rt:1.22, db:1.86, deck:1.02, hood:[.72, .82], pil:[.36], gEnd:1.22 },
  suv:    { L:4.8, hw:.95, r:.38, belt:1.08, roof:1.68, cowl:-1.08, wt:-.5, rt:1.95, db:2.3, deck:1.14, hood:[.9, 1.02], pil:[.18, 1.12], gEnd:1.92, rails:1 },
  van:    { L:5.0, hw:.97, r:.36, belt:1.12, roof:1.8, cowl:-1.75, wt:-1.02, rt:2.28, db:2.44, deck:1.2, hood:[.9, 1.02], pil:[-.3, 1.0], gEnd:2.2 },
  pickup: { L:5.5, hw:.97, r:.4, belt:1.1, roof:1.68, cowl:-1.52, wt:-1.02, rt:.28, db:.4, deck:1.16, hood:[.95, 1.08], pil:[-.42], gEnd:.26, bed:1 },
};
export function carGeo(kind){
  const c = CARS[kind], S = new Solid(), h = c.L / 2, zf = -c.L * .305, zr = c.L * .3, B = '#ffffff';
  const o = {
    top: [[-h, c.hood[0] - .1], [-h + .12, c.hood[0]], [c.cowl, c.belt + .03], [c.wt, c.roof], [c.rt, c.roof - .02], [c.db, c.deck], [h - .12, c.deck - .03], [h, c.deck - .16]],
    belt: [[-h, c.hood[0] - .16], [-h + .14, c.hood[0] - .05], [c.cowl, c.belt], [c.db, c.belt + .02], [h - .12, c.deck - .06], [h, c.deck - .2]],
    wid: [[-h, c.hw * .8], [-h + .14, c.hw * .93], [-h + .6, c.hw], [h - .55, c.hw], [h - .14, c.hw * .94], [h, c.hw * .84]],
    gc: [[-h, .3], [-h + .2, .24], [h - .2, .24], [h, .34]], arches: [[zf, c.r], [zr, c.r]], tum: kind === 'van' ? .2 : .3,
    cuts: [c.cowl + (c.wt - c.cowl) * .42, ...c.pil.flatMap(z => [z - .05, z + .05]), c.gEnd],
    face: (i, j, z) => {
      const cabin = inR(z, c.wt, c.rt), shield = inR(z, c.cowl, c.wt), back = inR(z, c.rt, c.db), bed = c.bed && z > c.db;
      if (j === 0) return [TRIM, 0];
      if (j === 2){ const glass = inR(z, c.cowl + (c.wt - c.cowl) * .42, c.gEnd) && !c.pil.some(p => Math.abs(z - p) < .05); return glass ? [SG0, 2, SG1] : [B, 1]; }
      if (j === 4){ if (shield || back) return [GL0, 2, GL1]; if (bed) return ['#121316', 0]; }
      if (j === 3 && bed && z > c.db + .1 && z < h - .14) return ['#17181b', 0];
      return j < 2 ? ['#dedede', 1, B] : [B, 1];                // a touch darker down by the sills
    },
  };
  body(S, o);
  // what shows through the wheel arches and under the sills
  S.box('#0c0c0e', c.hw * 1.7, .3, c.L - .5, 0, .36, 0);
  for (const [z, sx] of [[zf, -1], [zf, 1], [zr, -1], [zr, 1]]) S.wheel(sx * (c.hw - .13), z, c.r, .22, sx, '#c2c6cc', 10, 5);
  // front: grille, lower intake, headlamps; back: lamps, plate; bumpers; mirrors
  const hn = c.hood[0], dk = c.deck, f1 = hn - .1, fh = f1 - .3, zm = c.cowl + (c.wt - c.cowl) * .3;
  S.box('#0e0f11', c.hw * .9, fh * .4, .05, 0, f1 - fh * .32, -h + .005); S.box('#0e0f11', c.hw * 1.2, fh * .22, .05, 0, .3 + fh * .16, -h + .01);
  for (const sx of [-1, 1]){
    S.box('#f4f1dc', .4, Math.min(.18, fh * .4), .1, sx * (c.hw * .8 - .17), f1 - fh * .16, -h + .06, 0, -sx * .34, 0, 2);
    if (!c.bed) S.box('#c1201c', .3, .15, .09, sx * (c.hw * .84 - .16), dk - .27, h - .06, 0, sx * .3, 0, 2);
    S.box('#ffffff', .13, .1, .08, sx * (c.hw + .06), c.belt + .09, zm, 0, 0, 0, 1); S.box('#101114', .02, .08, .07, sx * (c.hw + .13), c.belt + .09, zm);
  }
  S.box('#e9e9e3', .46, .13, .03, 0, kind === 'pickup' ? .56 : dk - .42, h - .005);
  if (c.rails) for (const sx of [-1, 1]) S.box('#2c2e32', .045, .045, 2.1, sx * (c.hw * .62), c.roof + .07, .72);
  if (c.bed){ S.box('#d0d0d0', c.hw * 1.5, .02, .02, 0, dk - .22, h + .0, 0, 0, 0, 1); for (const sx of [-1, 1]) S.box('#c1201c', .1, .3, .06, sx * (c.hw - .08), dk - .24, h - .05, 0, 0, 0, 2); }
  return S.geometry();
}
export const CAR_KINDS = Object.keys(CARS);

// School bus, 10.5 m, nose toward -z: hood, raked windshield, a row of windows with posts, rounded roof. Yellow is baked in.
export function busGeo(){
  const S = new Solid(), Y = '#e8b020', Y2 = '#d49c14', K = '#151517', h = 5.25, cowl = -4.05, wt = -3.78, posts = []; for (let i = 0; i <= 11; i++) posts.push(-3.5 + i * .76);
  body(S, { top: [[-h, 1.36], [-h + .1, 1.46], [cowl, 1.58], [wt, 2.66], [h, 2.66]], belt: [[-h, 1.3], [cowl, 1.5], [wt, 1.86], [h, 1.86]],
    wid: [[-h, .92], [-h + .15, 1.02], [cowl - .06, 1.06], [cowl + .08, 1.225], [h, 1.225]], gc: .58, arches: [[-3.55, .5], [3.25, .5]], tum: .04, rise: .42,
    cuts: [...posts.flatMap(z => [z - .05, z + .05]), h - .12],
    face: (i, j, z) => { if (j === 0) return [K, 0]; if (j === 2 && z > wt + .2 && z < posts[11] && !posts.some(p => Math.abs(z - p) < .05)) return [SG0, 2, SG1]; if (j >= 3 && inR(z, cowl, wt)) return j === 4 ? [GL0, 2, GL1] : [Y, 0]; return [j < 2 ? Y2 : Y, 0, Y]; },
    capA: [K, 0], capB: [Y, 0] });
  S.box('#0c0c0e', 2.1, .4, 9.6, 0, .72, 0);
  for (const z of [-3.55, 3.25]) for (const sx of [-1, 1]) S.wheel(sx * 1.06, z, .5, .3, sx, Y, 10, 0);
  for (const sx of [-1, 1]){ for (const y of [1.2, 1.56, 1.78]) S.box(K, .03, .07, 8.9, sx * 1.235, y, .75);                                   // rub rails
    S.box('#f6f2dc', .3, .22, .06, sx * .7, 1.2, -h, 0, 0, 0, 2); S.box('#c4201c', .3, .3, .05, sx * .85, 1.35, h, 0, 0, 0, 2);
    S.box('#c4201c', .2, .2, .06, sx * .9, 2.86, wt + .06, 0, 0, 0, 2); S.box('#e8a020', .2, .2, .06, sx * .55, 2.92, wt + .06, 0, 0, 0, 2); S.box('#c4201c', .2, .2, .05, sx * .85, 2.82, h, 0, 0, 0, 2);
    S.box(K, .08, .5, .18, sx * 1.4, 2.15, cowl + .15); S.box(K, .2, .04, .04, sx * 1.3, 2.3, cowl + .15); }
  S.box(K, 2.2, .26, .14, 0, .66, -h - .02); S.box(K, 2.47, .26, .12, 0, .66, h + .02); S.box(K, 1.3, .44, .04, 0, 1.08, -h + .0);
  S.box(SG0, 1.5, .66, .03, 0, 2.3, h + .005, 0, 0, 0, 2); S.box('#c4201c', .04, .5, .5, -1.27, 2.0, -2.9, 0, 0, 0, 0); S.box('#f2f2ee', .045, .1, .34, -1.275, 2.0, -2.9);   // back window, stop arm
  for (const z of [-1.5, 2.5]) S.box('#f2f2ee', .8, .06, .8, 0, 3.1, z);
  S.box(K, 1.5, .2, .03, 0, 2.88, wt + .1, -.5, 0, 0);                                                                                            // header board (SCHOOL BUS)
  return S.geometry();
}

// A truck cab on its frame (white unless col is given): hood, windshield, doors, back wall. Used by the bucket truck and
// the debris hauler. o: { z0 nose, zc cowl, zw windshield top, zb back of cab, hw half width of the cab, hood half width,
// y0 lower edge, hoodY, beltY, roofY }
export function cab(S, o, col = '#efefea', k = 0){
  const lo = '#d9d9d4';
  body(S, { top: [[o.z0, o.hoodY - .1], [o.z0 + .1, o.hoodY], [o.zc, o.hoodY + .08], [o.zw, o.roofY], [o.zb, o.roofY]], belt: [[o.z0, o.hoodY - .16], [o.zc, o.beltY - .1], [o.zc + .1, o.beltY], [o.zb, o.beltY]],
    wid: [[o.z0, o.hood * .92], [o.z0 + .12, o.hood], [o.zc - .12, o.hood + .03], [o.zc + .06, o.hw], [o.zb, o.hw]], gc: [[o.z0, o.y0 + .12], [o.zc, o.y0 + .12], [o.zc + .08, o.y0], [o.zb, o.y0]], arches: o.arches, tum: .1, rise: .1,
    cuts: [o.zw + .1, o.zb - .32, o.zb - .22, o.zc + (o.zw - o.zc) * .5],
    face: (i, j, z) => { if (j === 2 && inR(z, o.zc + (o.zw - o.zc) * .5, o.zb - .32)) return [SG0, 2, SG1]; if (j === 4 && inR(z, o.zc, o.zw)) return [GL0, 2, GL1]; return [j < 2 ? lo : col, k, col]; },
    capA: [col, k], capB: [lo, k] });
}

// ---------------------------------------------------------------- people
// A worker about 1.78 m tall, facing -z. o: vest, hat, pants, shirt, skin colors; pose: 'stand', 'saw', 'feed', 'flag',
// 'reach', 'seat'; legs: false leaves the legs off (in a bucket). Arms are [forward swing, out to the side, elbow bend] in radians.
const POSE = { stand:[[.1, .12, .25], [.05, .12, .2]], saw:[[.75, .1, .9], [.95, .05, .5]], feed:[[1.2, .15, .5], [1.0, .12, .7]], flag:[[.55, .45, 1.35], [.1, .14, .25]], reach:[[2.5, .2, .3], [2.2, .15, .5]], seat:[[.7, .12, 1.0], [.7, .12, 1.0]] };
export function person(S, o = {}){
  const vest = o.vest || '#d7f23a', hat = o.hat || '#ffd23a', pants = o.pants || '#2c3852', shirt = o.shirt || '#3d4a58', skin = o.skin || '#a8714a', pose = POSE[o.pose || 'stand'], seat = o.pose === 'seat', SIL = '#e9edf0';
  if (o.legs !== false) for (const sx of [-1, 1]){
    if (seat){ S.cyl(pants, .095, .08, [sx * .1, .95, 0], [sx * .11, .95, -.42], 7, 0, 0); S.cyl(pants, .075, .065, [sx * .11, .97, -.42], [sx * .11, .56, -.5], 7, 0, 0); S.box('#2a2622', .11, .1, .27, sx * .11, .52, -.56); }
    else { S.cyl(pants, .078, .095, [sx * .105, .1, .01], [sx * .1, .93, 0], 7, 0, 0); S.box('#2a2622', .115, .11, .28, sx * .105, .055, -.045); S.box('#17130f', .12, .03, .29, sx * .105, .015, -.045); }
  }
  // hips, vest with a silver band and orange shoulders, neck
  S.stack([[.86, .17, .115], [.98, .185, .125]], [pants], 10);
  S.stack([[.98, .19, .13], [1.07, .192, .132], [1.12, .192, .132], [1.3, .2, .135], [1.36, .2, .135], [1.44, .185, .125], [1.49, .1, .09]], [vest, SIL, vest, '#ff7a1c', vest, vest], 10);
  S.stack([[1.47, .055, .055], [1.55, .05, .052]], [skin], 6);
  for (const sx of [-1, 1]) S.box(SIL, .035, .36, .02, sx * .1, 1.26, -.134);                       // the two upright reflective stripes on the chest
  for (const sx of [-1, 1]) S.box(SIL, .035, .36, .02, sx * .1, 1.26, .136);
  // arms: shoulder, elbow, hand
  pose.forEach(([f, out, bend], i) => { const sx = i ? 1 : -1, sh = [sx * .215, 1.41, 0], up = [sx * Math.sin(out) * .29, -Math.cos(f) * Math.cos(out) * .29, -Math.sin(f) * .29], f2 = f + bend, el = [sh[0] + up[0], sh[1] + up[1], sh[2] + up[2]], ha = [el[0] + sx * Math.sin(out) * .08, el[1] - Math.cos(f2) * .27, el[2] - Math.sin(f2) * .27];
    S.cyl(shirt, .06, .05, sh, el, 6, 0, 0); S.ball(shirt, .065, .065, .065, sh[0], sh[1], sh[2], 6, 3); S.cyl(skin, .045, .038, el, ha, 6, 0, 0); S.ball(o.gloves || '#c9a23a', .05, .055, .05, ha[0], ha[1], ha[2], 6, 3);
    (S.hands ||= []).push(ha); });
  // head, sunglasses, hard hat with a brim
  S.ball(skin, .1, .122, .112, 0, 1.655, 0, 8, 5); S.box('#141416', .17, .035, .03, 0, 1.675, -.1);
  S.ball(hat, .128, .1, .14, 0, 1.71, .005, 8, 3, 0, 0, 1); S.cyl(hat, .15, .15, [0, 1.7, .005], [0, 1.715, .005], 8, 0, 3); S.box(hat, .2, .016, .1, 0, 1.706, -.15);
  return S;
}
const pcache = {};
// A standing worker as one geometry. key picks the pose and hat color (and the tool in hand).
export function workerGeo(pose = 'stand', hat = '#ffd23a', skin = '#a8714a'){
  const key = pose + hat + skin; if (pcache[key]) return pcache[key];
  const S = new Solid(); person(S, { pose, hat, skin });
  if (pose === 'saw'){ const [a, b] = S.hands, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2; S.box('#ff6a14', .16, .2, .34, mx, my, mz - .02); S.box('#1c1c1e', .1, .1, .12, mx, my + .13, mz + .04); S.box('#9a9ea6', .03, .09, .5, mx, my - .02, mz - .42); }
  if (pose === 'feed'){ const [a, b] = S.hands; S.cyl('#5e3c22', .035, .025, [a[0] + .1, a[1] - .1, a[2] + .5], [b[0] - .2, b[1] + .25, b[2] - 1.1], 5); S.ball('#3f7a33', .3, .22, .3, b[0] - .2, b[1] + .3, b[2] - 1.1, 5, 3); }
  return pcache[key] = S.geometry();
}

// ---------------------------------------------------------------- work-zone props
// 28" cone: black foot, orange body, two white collars. One geometry (it used to be four pieces).
export function coneGeo(){ const S = new Solid(); S.box('#141416', .4, .035, .4, 0, .018, 0); S.stack([[.035, .15, .15], [.24, .108, .108], [.32, .092, .092], [.42, .072, .072], [.49, .058, .058], [.7, .022, .022]], ['#ff6a14', '#f6f6f0', '#ff6a14', '#f6f6f0', '#ff6a14'], 8); return S.geometry(); }
// Orange drum: ribbed, two white bands, rubber foot.
export function drumGeo(){ const S = new Solid(); S.stack([[0, .36, .36], [.06, .36, .36], [.06, .25, .25], [.34, .28, .28], [.46, .28, .28], [.64, .28, .28], [.76, .28, .28], [.98, .26, .26], [1.0, .2, .2]], ['#141416', '#141416', '#ff6a14', '#f6f6f0', '#ff6a14', '#f6f6f0', '#ff6a14', '#ff6a14'], 10); S.cyl('#e85c0c', .2, .2, [0, 1, 0], [0, 1.001, 0], 10, 0, 2); return S.geometry(); }

// A box-section bar from a to b (booms, outrigger legs).
export function bar(S, col, a, b, w, h = w, k = 0){ const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); S.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, -Math.asin(dy / L), Math.atan2(dx, dz), 0, () => S.box(col, w, h, L, 0, 0, 0, 0, 0, 0, k)); return S; }

// Utility bucket (line) truck, about 7.2 m, nose toward -z: white cab with the power company's green and gold stripe,
// service body with compartment doors, dual rear wheels, outriggers, turret and a two-piece boom with an insulated
// (orange) upper section and a bucket. up = 0: parked, boom folded forward over the cab, outriggers raised.
// up = +1 / -1: working a line, outriggers down, boom raised with the bucket and a lineman swung out to that side.
export function utilTruckGeo(up = 0){
  const S = new Solid(), WHT = '#efefea', BODY = '#e4e4de', DK = '#2c2e34', CHR = '#c4c8d0';
  S.box(DK, .9, .2, 6.8, 0, .72, .1);
  cab(S, { z0:-3.62, zc:-2.5, zw:-2.22, zb:-1.0, hw:1.06, hood:.94, y0:.84, hoodY:1.6, beltY:1.74, roofY:2.5, arches:[[-2.55, .46]] }, WHT, 1);
  for (const sx of [-1, 1]){
    S.wheel(sx * .98, -2.55, .46, .3, sx, '#d4d7dc'); S.wheel(sx * .88, 1.9, .46, .56, sx, '#d4d7dc'); S.fender(WHT, sx * .8, sx * 1.14, .46, -2.55, .6, .5, Math.PI - .5, 6, 1);
    S.box('#f8f4d8', .3, .2, .08, sx * .68, 1.34, -3.6, 0, -sx * .2, 0, 2); S.box('#ffb020', .1, .14, .08, sx * .9, 1.34, -3.56, 0, -sx * .4, 0, 2);
    S.box('#1d6a3e', .02, .16, 1.3, sx * 1.07, 1.5, -1.7); S.box('#f0b020', .02, .06, 1.3, sx * 1.07, 1.36, -1.7);                              // utility stripe on the door
    S.box('#18181a', .08, .4, .18, sx * 1.32, 2.1, -2.3); S.box('#18181a', .22, .03, .03, sx * 1.2, 2.2, -2.3); S.box(DK, .3, .06, .8, sx * 1.05, .92, -1.7);   // mirror, step
    // service body: bins with door seams and handles
    S.box(BODY, .62, 1.25, 4.3, sx * .82, 1.45, 1.15); S.box('#f6f6f2', .64, .03, 4.32, sx * .82, 2.085, 1.15);
    for (const z of [-.3, .75, 1.85, 2.7]) S.box('#9a9e9a', .02, 1.1, .035, sx * 1.135, 1.45, z);
    for (const z of [-.7, .2, 1.3, 2.3]) S.box(DK, .03, .05, .2, sx * 1.14, 1.56, z, 0, 0, 0, 2);
    S.box('#9a9e9a', .02, .03, 4.2, sx * 1.135, 1.1, 1.15); S.box('#e03030', .02, .08, 4.2, sx * 1.13, .9, 1.15);
    S.fender(DK, sx * .58, sx * 1.14, .46, 1.9, .58, .4, Math.PI - .4, 6);
    S.box('#ff2a22', .3, .14, .05, sx * .9, .95, 3.31, 0, 0, 0, 2); S.box('#ffb000', .22, .12, .1, sx * .9, 2.14, 3.25, 0, 0, 0, 2);
    // outriggers
    for (const z of [-.55, 2.95]) if (up){ bar(S, '#ffd23a', [sx * .9, 1.1, z], [sx * 1.55, .12, z], .16, .16); S.box(DK, .5, .08, .5, sx * 1.6, .05, z); }
      else { S.box('#ffd23a', .16, .7, .16, sx * 1.02, 1.0, z); S.box(DK, .4, .06, .4, sx * 1.02, .62, z); }
  }
  S.box('#34363c', 1.0, .46, .06, 0, 1.3, -3.62); for (let i = 0; i < 5; i++) S.box('#5a5e66', .9, .025, .02, 0, 1.14 + i * .08, -3.66); S.box(CHR, 2.2, .24, .2, 0, .76, -3.66, 0, 0, 0, 2);
  for (const sx of [-.6, .6]) S.box('#ffb000', .4, .14, .24, sx, 2.66, -1.7, 0, 0, 0, 2);                                                          // beacons
  S.box(DK, 1.04, .1, 4.3, 0, 1.02, 1.15); S.box(BODY, 2.26, 1.25, .16, 0, 1.45, -.92); S.box(DK, 2.2, .12, .3, 0, .7, 3.4);
  S.stack([[1.5, .42, .42, 0, 2.3], [2.0, .42, .42, 0, 2.3]], ['#d0d2d6'], 10); S.box('#d0d2d6', .5, .5, .6, 0, 2.2, 2.3);
  const bucket = (x, y, z, man) => { S.box('#f4f4ee', .8, 1.05, .8, x, y - .25, z); S.box('#c9ccd0', .86, .05, .86, x, y + .28, z); S.box('#1d6a3e', .5, .2, .02, x, y - .2, z + .41); S.box('#1d6a3e', .5, .2, .02, x, y - .2, z - .41);
    if (man) S.at(x, y - .72, z, 0, man > 0 ? -1.2 : 1.2, 0, () => person(S, { pose:'reach', legs:false, hat:'#f4f4ee' })); };
  if (up){
    const a = 1.0, b = .45, e = [0, 2.3 + 4.6 * Math.sin(a), 2.3 - 4.6 * Math.cos(a)], bx = up * 1.1, t = [bx, e[1] + 3.3 * Math.sin(b), e[2] + 3.3 * Math.cos(b)], m = [bx * .5, (e[1] + t[1]) / 2, (e[2] + t[2]) / 2];
    bar(S, WHT, [0, 2.3, 2.3], e, .32, .36, 1); S.cyl(CHR, .07, .07, [0, 2.1, 1.7], [0, 2.3 + 2.2 * Math.sin(a) - .2, 2.3 - 2.2 * Math.cos(a)], 6, 2);
    S.cyl(DK, .22, .22, [-.25, e[1], e[2]], [.25, e[1], e[2]], 8); bar(S, WHT, e, m, .26, .28, 1); bar(S, '#ff8a1f', m, t, .26, .28);
    bucket(t[0], t[1], t[2] + .45, up);
  } else {
    bar(S, WHT, [0, 2.45, 2.3], [0, 3.0, -1.5], .32, .36, 1); S.cyl(DK, .22, .22, [-.25, 3.0, -1.5], [.25, 3.0, -1.5], 8); bar(S, '#ff8a1f', [0, 3.02, -1.5], [0, 2.95, -3.0], .26, .28);
    S.box(DK, .5, .5, .3, 0, 2.72, -1.2); bucket(0, 2.95, -3.5, 0);                                                                                  // boom rest behind the cab
  }
  S.cyl('#ff6a14', .16, .03, [-.4, .78, 3.4], [-.4, 1.5, 3.4], 8, 0, 0);                                                                             // cones stacked on the bumper
  return S.geometry();
}

// Brush chipper on its trailer, feed hopper toward -z, discharge chute up and over to the right.
export function chipperGeo(){
  const S = new Solid(), Y = '#e8b020', Y2 = '#c89010', DK = '#2c2e34';
  for (const sx of [-1, 1]){ S.wheel(sx * .78, .9, .36, .24, sx, '#3a3c42', 10, 0); S.fender(Y2, sx * .62, sx * .94, .36, .9, .46, .3, Math.PI - .3, 6); }
  S.box(DK, .9, .12, 3, 0, .5, .2); S.box(Y, 1.3, .95, 1.7, 0, 1.05, .7); S.box(Y2, 1.1, .8, .5, 0, 1.25, -.35); S.box(DK, .9, .2, .9, 0, 1.62, .9);
  S.cyl(Y2, .5, .5, [-.67, 1.2, .55], [.67, 1.2, .55], 12, 0);                                                                                       // drum housing
  S.box(Y, 1.5, .08, 1.1, 0, 1, -1.05, -.15, 0, 0); for (const sx of [-1, 1]) S.box(Y, .08, .7, 1.1, sx * .78, 1.3, -1.05, 0, sx * -.18, 0);
  S.box('#18181a', 1.2, .6, .04, 0, 1.3, -.62); S.box('#d8262a', 1.5, .06, .06, 0, 1.72, -1.2);                                                       // feed opening, safety bar
  S.cyl(Y, .17, .16, [0, 1.5, 1.3], [0, 2.7, 1.5], 8, 0, 0); S.cyl(Y, .16, .15, [0, 2.66, 1.48], [.9, 2.95, 2.3], 8, 0, 2); S.box(DK, .34, .3, .1, .98, 2.9, 2.38, 0, -.8, 0);
  S.cyl('#3a3c42', .05, .05, [.5, 1.6, .5], [.5, 2.4, .5], 6); S.box(DK, .1, .1, 1.2, 0, .5, 2.2); S.cyl('#8f949c', .04, .04, [.25, 0, 2.5], [.25, .6, 2.5], 6);
  S.box('#f2f2ee', .5, .3, .02, .66, 1.1, .7, 0, Math.PI / 2, 0); S.box('#f2f2ee', .5, .3, .02, -.66, 1.1, .7, 0, Math.PI / 2, 0);                     // warning decals
  return S.geometry();
}
