// The ground Scenic Highway sits on: road, shoulders, the flat land beside it, the bluff face down to
// the bay, the beach, and the water. Heights come from the track (route.js ELEV) and the land widths
// from LANDR / LANDL. Also the long things that follow the road: guardrails, poles and wires, fences.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tr, frame } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { SPECIAL } from '../../render/materials.js';
import { P, seg, fr, strip, ground, TX, ROADV, flat, clipped } from '../12th-avenue/kit.js';
import { sAt, landR, landL, BAYOU, I10 } from './route.js';

export const SH = 2.2;                         // shoulder / sidewalk width beside the road
export const edge = rh => ({curb:rh + .2, walk0:rh + .4, walk1:rh + SH});
export let R = null;                           // ranges in track meters, set by initTerrain
export function initTerrain(){
  const o = sAt(I10);
  R = {br0:sAt(BAYOU[0]), br1:sAt(BAYOU[1]), z0:sAt(BAYOU[0]) - TAPER - 6, z1:sAt(BAYOU[1]) + TAPER + 6, ov:o, ov0:o - 27, ov1:o + 27, ramp0:sAt(7.13), ramp1:sAt(7.35), sigS:sAt(7.127), sigN:sAt(7.362), cerv:sAt(.99), grade:0};
  at(R.ramp0); R.grade = tp.y;
}
export const onBayou = (s, pad = 0) => s > R.br0 - pad && s < R.br1 + pad;
export const onI10 = (s, pad = 0) => s > R.ov0 - pad && s < R.ov1 + pad;
// The Bayou Texar bridge is two spans side by side: the rider's (the road itself) and the westbound one, WB meters of deck
// to its left behind a median barrier. On the causeways at both ends the westbound lanes swing back in beside the rider's
// over TAPER meters: wide(s) is how much pavement lies left of the road's own edge at s.
export const WB = 11.2, TAPER = 28;
export function wide(s){ const d = s < R.br0 ? R.br0 - s : s > R.br1 ? s - R.br1 : 0, t = Math.min(1, Math.max(0, (d - 4) / TAPER)); return s < R.z0 || s > R.z1 ? 0 : WB * (1 - t * t * (3 - 2 * t)); }
// The banks of the bayou at the bridge, from Adam's bridge photos (e_cervantes_streetview.zip): the road runs out to each
// abutment on a low causeway with water on both sides. [meters from the abutment, land beside the road on the left, on the right]
const BANK_W = [[0, 4, 4.5], [4, 4.6, 6], [9, 5.5, 15], [16, 8, 33], [26, 24, 44], [36, 70, 68], [46, 110, 110]];
const BANK_E = [[0, 4, 4.5], [5, 4.4, 5], [9, 5, 7], [13, 7, 20], [18, 12, 34], [26, 44, 64], [36, 110, 110]];
export function shore(s, sd){
  const w = R.br0 - s, T = w >= 0 ? BANK_W : BANK_E, d = w >= 0 ? w : s - R.br1; if (d < 0 || d >= T[T.length - 1][0]) return null;
  let i = 1; while (T[i][0] < d) i++; const a = T[i - 1], b = T[i], t = (d - a[0]) / (b[0] - a[0]), k = sd < 0 ? 1 : 2;
  return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) + (sd < 0 ? wide(s) : 0);
}
// Whether (s, x) is out over the bayou there (past the top of the bank).
export const inBayou = (s, x) => onBayou(s) ? Math.abs(x) > W.rh + (x < 0 ? WB + 1.2 : .8) : (shore(s, Math.sign(x)) ?? 1e9) + W.rh < Math.abs(x);
// How far the road sits above the natural ground (only on the I-10 overpass and its approach fills).
function dropAt(s, h){ if (s <= R.ramp0 || s >= R.ramp1) return 0; return Math.max(0, h - R.grade) + (onI10(s) ? .5 : 0); }

// Cross-section on one side at s: offsets from the road center and heights relative to the road surface.
const _o = new Float32Array(8), _y = new Float32Array(8); let rocky = false;   // rocky: this cross-section is a rip-rap causeway bank
export function prof(s, sd){
  at(s); const h = tp.y, rh = W.rh;
  rocky = false;
  if (onBayou(s)){ for (let i = 0; i < 8; i++){ _o[i] = rh + 1 + i * 12; _y[i] = -h - 3 - i * .3; } return h; }
  const bank = shore(s, sd), drop = dropAt(s, h), under = onI10(s), land = bank ?? (sd > 0 ? landR(s) : landL(s)), hg = h - drop;
  rocky = bank != null && bank - (sd < 0 ? wide(s) : 0) < 30;
  _o[0] = rh; _y[0] = under ? -drop : 0;
  _o[1] = rh + SH; _y[1] = _y[0];
  _o[2] = _o[1] + (under ? .05 : 1.9 * drop + .05); _y[2] = -drop;
  _o[3] = Math.max(_o[2] + 1, rh + land); _y[3] = -drop;
  const run = Math.max(3, 1.15 * hg);
  _o[4] = _o[3] + run * .3; _y[4] = -drop - (hg - .6) * .34;
  _o[5] = _o[3] + run; _y[5] = -h + .6;
  _o[6] = _o[5] + (rocky ? 2.5 : 14); _y[6] = -h + .1;
  _o[7] = _o[6] + 90; _y[7] = -h - 6;
  return h;
}
// Ground height relative to the road at track (s, x): everything placed with fr() is lifted by this.
export function groundY(s, x){
  const ax = Math.abs(x); if (ax <= W.rh + SH && !onI10(s)) return 0;
  prof(s, x < 0 ? -1 : 1); if (ax <= _o[0]) return _y[0];
  for (let i = 1; i < 8; i++) if (ax <= _o[i]){ const t = (ax - _o[i - 1]) / Math.max(.001, _o[i] - _o[i - 1]); return _y[i - 1] + (_y[i] - _y[i - 1]) * t; }
  return _y[7];
}

const COL = ['#ffffff', '#ffffff', '#f0f0e0', '#f4f4ea', '#b8683a', '#9a8a52', '#e6dcc0', '#3a6a78'].map(c => new THREE.Color(c));
const ROCK = ['#ffffff', '#ffffff', '#f0f0e0', '#d8d6c8', '#b4b0a2', '#a09c8e', '#8c8a7c', '#3a6a78'].map(c => new THREE.Color(c));
export function buildTerrain(){
  const T = W.T, rh = W.rh, step = 2, LG = W.LG;
  for (const sd of [-1, 1]){
    const pos = [], col = [], uv = [], idxA = [], idxB = [], rows = [];
    for (let i = 0; i <= T.N; i += step){
      const s = i * T.len / T.N; prof(s, sd); const base = pos.length / 3; rows.push(base);
      for (let k = 0; k < 8; k++){
        pos.push(tp.x + tr.x * sd * _o[k], tp.y + _y[k], tp.z + tr.z * sd * _o[k]);
        const c = (rocky ? ROCK : COL)[k]; let m = 1; if (k < 4 && tp.y < 6) m = .92;            // low marshy ground reads a little duller
        col.push(c.r * m, c.g * m, c.b * (k < 4 && tp.y < 6 ? .8 : 1)); uv.push(_o[k] / 9, s / 9);
      }
    }
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < 7; k++){
      const a = rows[r] + k, b = rows[r + 1] + k, t = k < 3 ? idxA : idxB;
      if (sd > 0) t.push(a, a + 1, b, a + 1, b + 1, b); else t.push(a, b, a + 1, a + 1, b, b + 1);
    }
    for (const [idx, mat] of [[idxA, new THREE.MeshLambertMaterial({map:TX.grass, vertexColors:true})], [idxB, new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true})]]){
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.noShadow = true; LG.add(m);
    }
  }
  // the bay and the bayou
  let cx = 0, cz = 0; for (const p of T.P){ cx += p.x; cz += p.z; } cx /= T.P.length; cz /= T.P.length;
  const w = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200, 64, 64), SPECIAL.water); w.rotation.x = -Math.PI / 2; w.position.set(cx, 0, cz); w.frustumCulled = false; w.userData.noShadow = true; LG.add(w); W.waterMesh = w;
}

// The road itself with its markings; sidewalks on Cervantes, sandy shoulders on Scenic.
export function buildRoad(){
  const rh = W.rh, len = W.T.len, a = -30, b = len + 30;
  // the Bayou Texar bridge and the tapers at its ends (R.z0 to R.z1) are paved and painted in cervantes.js
  for (const [s0, s1] of [[a, R.z0], [R.z1, b]]){
    strip(s0, s1, -rh, rh, 0, '#ffffff', TX.road, 1, ROADV);
    strip(s0, s1, -.2, -.08, .013, '#d8b23a'); strip(s0, s1, .08, .2, .013, '#d8b23a');
    strip(s0, s1, -rh + .3, -rh + .42, .013, '#e2e2da'); strip(s0, s1, rh - .42, rh - .3, .013, '#e2e2da');
  }
  // Cervantes is four lanes: dashed lane lines, curbs and sidewalks
  for (let s = 0; s < R.cerv; s += 9) if (s + 3 < R.z0 || s > R.z1) for (const sd of [-1, 1]){ fr(s, sd * rh * .5); P('box', '#e2e2da', 0, .013, 0, .1, .01, 3); }
  for (const sd of [-1, 1]){
    for (const [s0, s1] of sd < 0 ? [[a, R.z0], [R.z1, R.cerv]] : [[a, R.br0], [R.br1, R.cerv]]){ strip(s0, s1, sd * rh, sd * (rh + .2), .14, '#b3b1a8'); strip(s0, s1, sd * (rh + .2), sd * (rh + SH), .12, '#ffffff', TX.walk, 1, 4); }
    for (const [s0, s1] of [[R.cerv, R.ov0], [R.ov1, b]]){ strip(s0, s1, sd * rh, sd * (rh + 1.1), .02, '#ffffff', TX.asph, 1, 5); strip(s0, s1, sd * (rh + 1.1), sd * (rh + SH), .03, '#ffffff', TX.sand, 1, 4); }
  }
}

// W-beam guardrail along offset x from s0 to s1 (the storm bent a few panels and knocked some flat).
export function guardrail(s0, s1, x, dmg = 1){
  const sd = Math.sign(x);
  for (let s = s0; s < s1; s += 3.8){
    fr(s, x); const hit = dmg && rng() < .07;
    P('box', '#6e7276', 0, .35, 0, .12, .7, .12, hit ? rr(-.4, .4) : 0, 0, hit ? sd * rr(.2, .7) : 0);
    P('box', '#c2c6ca', -sd * .1, hit ? .35 : .58, -1.9, .06, .3, 3.9, 0, hit ? rr(-.15, .15) : 0, hit ? sd * 1 : 0);
  }
}
// Wooden poles with three primaries and a comms line along offset x.
const IDM = new THREE.Matrix4();
function wire(a, b, sag, r){ FR.copy(IDM); let p0 = a; for (let i = 1; i <= 4; i++){ const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; seg('#1b1b1b', p0.x, p0.y, p0.z, p.x, p.y, p.z, r, r, 'cyl5'); p0 = p; } }
export function poles(s0, s1, x, step = 26){
  let prev = null; const sd = Math.sign(x);
  for (let s = s0; s < s1; s += step){
    const down = rng() < .06, lean = down ? rr(.45, .7) * (rng() < .5 ? -1 : 1) : rng() < .2 ? rr(-.2, .2) : rr(-.03, .03);
    fr(s, x); P('taper', '#6a5a46', 0, 5 * Math.cos(lean), -5 * Math.sin(lean), .17, 10, .17, lean, 0, 0);
    const ty = 9.4 * Math.cos(lean), tz = -9.4 * Math.sin(lean);
    P('box', '#5e4e3a', 0, ty, tz, 2.4, .12, .12, lean);
    for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, ty + .15, tz, .05, .18, .05);
    if (rng() < .3) P('cyl', '#8e9497', -sd * .35, ty - 1.4, tz, .28, .9, .28);
    const tops = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, ty + .22, tz).applyMatrix4(FR)), low = new THREE.Vector3(0, ty - 2.8, tz).applyMatrix4(FR);
    if (prev && !clipped()) for (let k = 0; k < 4; k++) wire(prev[k], k < 3 ? tops[k] : low, k < 3 ? .5 : .8, k === 3 ? .03 : .018);
    prev = clipped() ? null : [...tops, low];
  }
}
// A fence or wall that follows the road at offset x. kind: 'wood' | 'red' | 'picket' | 'iron' | 'chain' | 'wall' | 'hedge'
export function roadFence(s0, s1, x, kind, h = 1.8, dmg = 1, cols = ['#8a7256', '#96805f', '#7e6a50']){
  for (let s = s0; s < s1 - 1; s += 2.4){
    fr(s, x); const gone = dmg && kind !== 'wall' && rng() < .09;
    if (gone){ if (kind === 'wood' || kind === 'red') P('box', kind === 'red' ? '#a84a40' : '#8a7256', rr(-.8, .8), .1, -1.2, h, .06, 2.4, 0, rr(-.4, .4), 0); continue; }
    if (kind === 'wood' || kind === 'red'){ const c = kind === 'red' ? '#a84a40' : pickA(cols); P('box', c, 0, h / 2, -1.2, .06, h, 2.42, 0, 0, rng() < .1 ? rr(-.25, .25) : 0); P('box', '#6e5a44', 0, h / 2, 0, .12, h + .1, .12); }
    else if (kind === 'picket'){ P('box', 'picket', 0, h / 2, -1.2, .04, h, 2.42); P('box', '#f4f4ee', 0, h / 2, 0, .12, h + .15, .12); }
    else if (kind === 'iron'){ P('box', 'iron', 0, h / 2, -1.2, .04, h, 2.42); }
    else if (kind === 'chain'){ P('box', 'chain', 0, h / 2, -1.2, .04, h, 2.42); P('cyl', '#9aa0a4', 0, h / 2, 0, .03, h, .03); }
    else if (kind === 'wall'){ P('box', '#ecebe4', 0, h / 2, -1.2, .25, h, 2.42); P('box', '#d8d6cc', 0, h + .04, -1.2, .34, .08, 2.42); }
    else if (kind === 'hedge'){ P('box', '#34502a', 0, h / 2, -1.2, 1, h, 2.42); P('blob', '#3c5a2c', rr(-.1, .1), h, -1.2, .7, .35, 1.1); }
  }
}
// A side street or driveway leaving the road on side sd at s (asphalt, sand or concrete), w wide, out to offset L.
export function sideRoad(s, sd, w = 7, L = 80, tx = 'asph', name = ''){
  frame(s, 0); const g = new THREE.PlaneGeometry(L, w).rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 5, u.getY(i) * w / 5);
  g.translate(sd * (W.rh + L / 2), .06, 0); g.applyMatrix4(FR); ground(g, tx === 'asph' ? MAT.asph ||= new THREE.MeshLambertMaterial({map:TX.asph}) : tx === 'sand' ? MAT.sand ||= new THREE.MeshLambertMaterial({map:TX.sand}) : flat('#c9c6bd'));
  if (name){ fr(s + (sd > 0 ? -1 : 1) * (w / 2 + 1), sd * (W.rh + 1.4)); P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', name, 0, 3.05, 0, 1.7, .26, .03); P('cyl', 'stop', sd * .05, 2.2, 0, .38, .03, .38, 0, 0, sd * Math.PI / 2 + (rng() < .3 ? rr(-.3, .3) : 0)); }
}
const MAT = {};
// A flat patch of ground in the lot frame on side sd: from offset xa to xb, v0..v1 along the road (forward +).
export function patch(s, sd, xa, xb, v0, v1, tx = 'lot', y = .07, tint = '#ffffff'){
  frame(s, 0); const w = Math.abs(xb - xa), l = Math.abs(v1 - v0), g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 9.6, u.getY(i) * l / 9.6);
  g.translate(sd * (xa + xb) / 2, y + groundY(s, sd * (xa + xb) / 2), -(v0 + v1) / 2); g.applyMatrix4(FR);
  const k = tx + tint; ground(g, MAT[k] ||= (TX[tx] ? new THREE.MeshLambertMaterial({map:TX[tx], color:tint}) : flat(tx)));
}
// A band of pavement along a path of [s, x] track points (a ramp or a curving drive), from offset a to b across the
// path's center line, laid on the terrain. One continuous mesh, so it has no overlapping pieces to flicker.
export function band(pts, a, b, y = .05, tx = 'asph', tint = '#ffffff'){
  const P3 = pts.map(([s, x]) => { at(s); return new THREE.Vector3().copy(tp).addScaledVector(tr, x).setY(tp.y + groundY(s, x) + y); });
  const pos = [], uv = [], idx = []; let d = 0;
  for (let i = 0; i < P3.length; i++){
    const q = P3[Math.min(P3.length - 1, i + 1)], o = P3[Math.max(0, i - 1)], nx = -(q.z - o.z), nz = q.x - o.x, n = Math.hypot(nx, nz) || 1;
    if (i) d += P3[i].distanceTo(P3[i - 1]);
    for (const k of [a, b]){ pos.push(P3[i].x + nx / n * k, P3[i].y, P3[i].z + nz / n * k); uv.push(k / 5, d / 5); }
    if (i){ const j = i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const k = tx + tint; ground(g, MAT[k] ||= (TX[tx] ? new THREE.MeshLambertMaterial({map:TX[tx], color:tint}) : flat(tx)));
}

