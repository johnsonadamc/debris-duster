// Static roadside scenery: oaks, palms, houses, utility poles and wires. All instanced via put().
import * as THREE from 'three';
import { W } from '../state.js';
import { rng, rr, pickA } from '../rng.js';
import { put, batchOf, _q } from '../render/batch.js';
import { MSGS } from '../render/materials.js';
import { frame, at, tp, tf, tr } from './track.js';

export const BROWN = '#6e4526', BROWN2 = '#4e2f18', OAKS = ['#2e5e2a', '#22471f', '#3f7a33'], MOSS = '#a3ad9a', WALLS = ['#e8d9b0','#bfe0d4','#eab9a6','#f1efe6','#cfc2e6','#f3d36b','#a9c7e8'], ROOFS = ['#6b4a3a','#4d4f5a','#7a3b2e'];

export function oak(s, x, tunnel){
  const side = Math.sign(x) || 1; frame(s, x);
  const h = tunnel ? rr(6, 7.5) : rr(3.6, 5); put('cyl', BROWN, 0, h / 2, 0, tunnel ? .55 : .45, h, tunnel ? .55 : .45, 0, 0, side * .08);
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
export function house(s, side){
  const rh = W.rh;
  const D = rr(6, 7.5), Wd = rr(6, 8), base = .8, H = rr(2.8, 3.4); frame(s, side * (rh + 8 + D / 2 + rr(0, 2)));
  const wall = pickA(WALLS), tarp = rng() < .45;
  put('box', '#5a5048', 0, base / 2, 0, D, base, Wd);
  put('box', wall, 0, base + H / 2, 0, D, H, Wd);
  put('pyr', tarp ? '#2f6fd6' : pickA(ROOFS), 0, base + H + 1.1, 0, D * .8, 2.2, Wd * .8);
  if (tarp) for (let i = 0; i < 4; i++) put('box', '#c9b27a', rr(-D / 3, D / 3), base + H + .5, rr(-Wd / 3, Wd / 3), .5, .25, .4);
  else if (rng() < .5) put('box', '#c8a165', -side * D * .2, base + H + .7, rr(-Wd / 4, Wd / 4), 1.4, .12, 1.2, 0, 0, side * .5);
  const fx = -side * (D / 2 + .04);
  for (const z of [-Wd * .3, Wd * .3]){ const b = rng(); put('box', b < .35 ? 'ply' + (rng() * MSGS.length | 0) : b < .7 ? '#c8a165' : '#26385e', fx, base + 1.6, z, .1, 1.2, 1.1); }
  put('box', '#5a3520', fx, base + 1.05, 0, .1, 1.9, .9);
  put('box', '#8a7a66', -side * (D / 2 + 1), base - .05, 0, 2, .15, Wd * .8);
  for (const z of [-Wd * .36, Wd * .36]) put('box', '#f2f2ec', -side * (D / 2 + 1.9), base + 1.2, z, .16, 2.4, .16);
  if (rng() < .45) put('box', 'awn', -side * (D / 2 + 2.3), .8, rr(-Wd / 4, Wd / 4), .08, 1.8, 2.4, 0, 0, side * .85);
  else put('box', wall, -side * (D / 2 + 1), base + 2.4, 0, 2.2, .12, Wd * .82);
  for (let i = 0; i < 4; i++) put('box', pickA(['#6b4a3a', '#c8a165', '#e0ddd0']), -side * rr(D / 2 + 3, D / 2 + 6), .06, rr(-Wd / 2, Wd / 2), rr(.3, .8), .06, rr(.3, .8), 0, rng() * 3, 0);
}
// Returns the world position of the crossarm top, for wire().
export function pole(s, x, lean){
  frame(s, x); put('cyl', '#6b5135', 0, 3.6, 0, .16, 7.2, .16, lean, 0, 0); put('box', '#6b5135', 0, 6.7, lean * 6.5, 2.2, .14, .14);
  at(s); return tp.clone().addScaledVector(tr, x).addScaledVector(tf, -lean * 6.7).add(new THREE.Vector3(0, 6.6, 0));
}
export function wire(a, b, sag){
  let prev = a.clone();
  for (let i = 1; i <= 4; i++){
    const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const d = p.clone().sub(prev), L = d.length(); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    batchOf('cyl', '#111111').list.push(new THREE.Matrix4().compose(prev.clone().lerp(p, .5), _q.clone(), new THREE.Vector3(.035, L, .035)));
    prev = p;
  }
}
export function limbsAt(ox, oy, n = 5){
  for (let i = 0; i < n; i++) put('cyl', i % 2 ? BROWN : BROWN2, ox + rr(-.8, .8), oy + .25 + i * .12, rr(-1, 1), .1, rr(1.4, 2.2), .1, Math.PI / 2 + rr(-.4, .4), rr(0, 3), rr(-.3, .3));
  for (let i = 0; i < 4; i++){ const r = rr(.45, .7); put('ico', OAKS[i % 3], ox + rr(-.9, .9), oy + rr(.4, .9), rr(-1, 1), r, r * .8, r); }
}
