// Static roadside scenery: oaks, palms, utility poles and wires (houses: houses.js). All instanced via put().
import * as THREE from 'three';
import { W } from '../state.js';
import { rng, rr, pickA } from '../rng.js';
import { put, batchOf, _q } from '../render/batch.js';
import { frame, at, tp, tf, tr } from './track.js';
import { skin } from './skins.js';

export const BROWN = '#6e4526', BROWN2 = '#4e2f18', OAKS = ['#2e5e2a', '#22471f', '#3f7a33'], MOSS = '#a3ad9a';

export function oak(s, x, tunnel){
  const side = Math.sign(x) || 1; frame(s, x);
  const h = tunnel ? rr(6, 7.5) : rr(3.6, 5); put('cyl', skin('bark'), 0, h / 2, 0, tunnel ? .55 : .45, h, tunnel ? .55 : .45, 0, 0, side * .08);
  const reach = tunnel ? rr(4.5, 7.5) : rr(.5, 2), n = tunnel ? 6 : 4;
  for (let i = 0; i < n; i++){
    const t = i / (n - 1), cx = -side * t * reach + rr(-.8, .8), cz = rr(-2.5, 2.5), cy = h + rr(1.4, 3) + (tunnel ? t * 1.2 : 0), r = rr(2.2, 3.6);
    put('ico', OAKS[i % 3], cx, cy, cz, r, r * .7, r);
    for (let k = 0; k < 3; k++) put('cone', MOSS, cx + rr(-r, r) * .7, cy - r * .55 - .5, cz + rr(-r, r) * .7, .14, rr(1, 1.8), .14, Math.PI);
  }
  if (tunnel) put('cyl', BROWN, -side * reach * .45, h + 1.6, 0, .3, reach + 1.5, .3, 0, 0, side * 1.25);
}
export function palm(s, x){
  frame(s, x); const lean = rr(-.25, .25), h = rr(5, 7);
  put('cyl', '#9c8a6a', Math.sin(lean) * h / 2, h / 2, 0, .22, h, .22, 0, 0, -lean);
  const tx = Math.sin(lean) * h;
  for (let i = 0; i < 7; i++){ const a = i / 7 * 6.283, broken = rng() < .35; put('cone', broken ? '#a89a4a' : '#4f8a3c', tx + Math.cos(a) * 1.1, h - (broken ? 1 : .1), Math.sin(a) * 1.1, .3, 2.6, .1, Math.PI / 2 + (broken ? .9 : .25), -a, 0); }
}
// Houses live in world/houses.js (reusable kit); re-exported so level.js keeps importing from here.
export { house, houseAt, randomHouse } from './houses.js';
// Utility pole: crossarm with three insulators, a phone/cable line below, and on some poles a
// transformer can or a streetlight arm over the road. Returns the world position of the crossarm
// top, for wire(). Leaning poles tilt along the street (lean = radians).
export function pole(s, x, lean){
  frame(s, x); const sn = Math.sin(lean), cs = Math.cos(lean), Y = y => [y * cs, y * sn], k = ((Math.sin(s * 91.7 + x) * 43758.5) % 1 + 1) % 1; // hash, not rng(): keeps the level's rng stream unchanged
  const P = (g, m, px, y, sx, sy, sz, rz = 0) => { const [yy, zz] = Y(y); put(g, m, px, yy, zz, sx, sy, sz, lean, 0, rz); };
  P('cyl', skin('bark', '#8a7a62'), 0, 4.1, .15, 8.2, .15);
  P('box', '#6b5135', 0, 7.5, 2.4, .12, .12);
  for (const px of [-1, 1]) P('cyl', '#c8ccc4', px, 7.66, .06, .2, .06);
  P('cyl', '#c8ccc4', 0, 8.3, .06, .2, .06);
  for (const px of [-.7, .7]) P('box', '#6b5135', px * .5, 7.1, .05, .8, .05, px * 1.1); // braces
  P('box', '#2a2a2a', 0, 5.6, .3, .14, .14);
  if (k < .3){ P('cyl', skin('xfmr'), .38, 6.3, .3, .9, .3); P('cyl', '#55585c', .38, 6.8, .12, .1, .12); }
  else if (k < .55){ const sd = -Math.sign(x) || -1, [yy, zz] = Y(6.4);
    put('cyl', '#9a9aa2', sd * 1, yy + .15, zz, .05, 2.1, .05, lean, 0, -sd * 1.35);
    put('box', '#8a8e94', sd * 2, yy + .32, zz, .7, .14, .3, lean, 0, 0); put('box', '#efe6c0', sd * 2, yy + .24, zz, .5, .03, .22, lean, 0, 0); }
  at(s); return tp.clone().addScaledVector(tr, x).addScaledVector(tf, -sn * 7.6).add(new THREE.Vector3(0, cs * 7.6, 0));
}
// Wires between two crossarm tops: three conductors across the arm plus a sagging cable line below.
const _up = new THREE.Vector3(0, 1, 0);
function span(a, b, sag, r){
  let prev = a.clone();
  for (let i = 1; i <= 4; i++){
    const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const d = p.clone().sub(prev), L = d.length(); _q.setFromUnitVectors(_up, d.normalize());
    batchOf('cyl', '#111111').list.push(new THREE.Matrix4().compose(prev.clone().lerp(p, .5), _q.clone(), new THREE.Vector3(r, L, r)));
    prev = p;
  }
}
export function wire(a, b, sag){
  const across = b.clone().sub(a).cross(_up).setY(0).normalize();
  for (const o of [-1, 1]) span(a.clone().addScaledVector(across, o).setY(a.y + .1), b.clone().addScaledVector(across, o).setY(b.y + .1), sag, .03);
  span(a.clone().setY(a.y + .75), b.clone().setY(b.y + .75), sag * .9, .03);
  span(a.clone().setY(a.y - 1.9), b.clone().setY(b.y - 1.9), sag * 1.3 + .4, .05);
}
export function limbsAt(ox, oy, n = 5){
  for (let i = 0; i < n; i++) put('cyl', i % 2 ? BROWN : BROWN2, ox + rr(-.8, .8), oy + .25 + i * .12, rr(-1, 1), .1, rr(1.4, 2.2), .1, Math.PI / 2 + rr(-.4, .4), rr(0, 3), rr(-.3, .3));
  for (let i = 0; i < 4; i++){ const r = rr(.45, .7); put('ico', OAKS[i % 3], ox + rr(-.9, .9), oy + rr(.4, .9), rr(-1, 1), r, r * .8, r); }
}
