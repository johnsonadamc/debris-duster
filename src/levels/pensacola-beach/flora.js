// What grows on Santa Rosa Island: sea oats and beach grass on white sand hummocks, low dune scrub
// (rosemary, yaupon, sand live oak), saw palmetto, cabbage palms in town, slash pines near the fort.
// Clumps are single instances of merged blade geometry, so the dune field can be dense and still cheap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, rr, pickA } from '../../rng.js';
import { GEO, P, seg, fr } from '../12th-avenue/kit.js';
import { sabal, liveOak } from '../12th-avenue/flora.js';
import { slash } from '../scenic-highway/zones.js';
import { W } from '../../state.js';
import { landAt, SH } from './terrain.js';

export function initFlora(){
  if (GEO.tuft) return;
  const fan = (n, r, spread, seed, heads) => {
    const gs = []; let q = seed; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++){
      const a = rnd() * 6.283, t = .08 + rnd() * spread, h = .6 + rnd() * .4, g = new THREE.ConeGeometry(r, h, 3).toNonIndexed(); g.translate(0, h / 2, 0); g.rotateZ(t); g.rotateY(a); gs.push(g);
      if (heads && i % 2 === 0){ const k = new THREE.IcosahedronGeometry(.055, 0); k.scale(1, 2.6, 1); k.translate(0, h, 0); k.rotateZ(t + .12); k.rotateY(a); gs.push(k); }
    }
    return mergeGeometries(gs.map(g => { g.deleteAttribute('uv'); return g; }));
  };
  GEO.tuft = fan(10, .075, .7, 7, false);          // beach grass
  GEO.oats = fan(8, .035, .4, 11, true);           // sea oats with seed heads
  { const gs = []; for (let i = 0; i < 9; i++){ const a = i / 9 * 6.283, g = new THREE.ConeGeometry(.42, 1, 4).toNonIndexed(); g.scale(1, 1, .12); g.rotateX(Math.PI); g.translate(0, .5, 0); g.rotateZ(.5 + (i % 3) * .28); g.rotateY(a); g.deleteAttribute('uv'); gs.push(g); } GEO.fan = mergeGeometries(gs); }   // saw palmetto
  GEO.ball = new THREE.SphereGeometry(1, 24, 16);
}
const SAND = ['#f6f3e9', '#f1eee2', '#fbfaf4'], OATS = ['#b9ab6a', '#a8a060', '#c4b678', '#98a058', '#b0a468'], GREEN = ['#7c9a4c', '#6c8c44', '#8aa654', '#93a85c'], TAN = ['#a89c62', '#b4a66c', '#9c9258', '#8f8a52'];
const SCRUB = ['#5a6a3a', '#4a5c34', '#6a7440', '#56683a', '#707a48', '#4f6238'];
export const FLORA = {
  oats(s, x, k = 1){ fr(s, x, 0, rng() * 6); P('oats', pickA(OATS), 0, -.05, 0, k * rr(.9, 1.4), k * rr(1.2, 1.9), k * rr(.9, 1.4)); },
  tuft(s, x, k = 1){ fr(s, x, 0, rng() * 6); P('tuft', pickA(GREEN), 0, -.05, 0, k * rr(.8, 1.5), k * rr(.5, 1), k * rr(.8, 1.5)); },
  dry(s, x, k = 1){ fr(s, x, 0, rng() * 6); P('tuft', pickA(TAN), 0, -.05, 0, k * rr(.8, 1.6), k * rr(.5, .9), k * rr(.8, 1.6)); },
  // a low sand hummock held by a few clumps
  hum(s, x, k = 1){ fr(s, x, 0, rng() * 6); const r = rr(1.4, 3) * k, h = r * rr(.22, .34); P('sph', pickA(SAND), 0, -h * .25, 0, r, h, r * rr(.8, 1.4)); const n = 2 + (rng() * 3 | 0); for (let i = 0; i < n; i++){ const a = rng() * 6.28, d = r * rr(0, .55); P(rng() < .6 ? 'oats' : 'tuft', pickA(rng() < .6 ? OATS : GREEN), Math.cos(a) * d, h * .55, Math.sin(a) * d, rr(.9, 1.4), rr(1, 1.7), rr(.9, 1.4), 0, rng() * 6, 0); } },
  // a real dune: a big rounded hill of white sand with grass on its back
  dune(s, x, k = 1){ fr(s, x, 0, rng() * 6); const r = rr(4, 7.5) * k, h = r * rr(.3, .42); P('sph', pickA(SAND), 0, -h * .2, 0, r, h, r * rr(.9, 1.5)); P('sph', '#eeeadc', r * .35, -h * .3, r * .3, r * .7, h * .7, r * .8);
    const n = 5 + (rng() * 5 | 0); for (let i = 0; i < n; i++){ const a = rng() * 6.28, d = r * rr(0, .6), y = h * .8 * Math.sqrt(Math.max(0, 1 - (d / r) ** 2)) - h * .2; P(rng() < .5 ? 'oats' : 'tuft', pickA(rng() < .5 ? OATS : GREEN), Math.cos(a) * d, y, Math.sin(a) * d, rr(1, 1.6), rr(1.1, 1.9), rr(1, 1.6), 0, rng() * 6, 0); } if (rng() < .4){ const q = rr(1, 1.8); P('blob', pickA(SCRUB), rr(-1, 1), h * .7, rr(-1, 1), q, q * .6, q, 0, rng() * 3, 0); } },
  scrub(s, x, k = 1){ fr(s, x, 0, rng() * 6); const n = 1 + (rng() * 3 | 0); for (let i = 0; i < n; i++){ const r = rr(.7, 1.6) * k; P('blob', pickA(SCRUB), rr(-1.2, 1.2) * k, r * .45, rr(-1.2, 1.2) * k, r, r * rr(.5, .8), r, 0, rng() * 3, 0); } },
  // wind-pruned thicket (yaupon, sand live oak): wide, low, dark
  thicket(s, x, k = 1){ fr(s, x, 0, rng() * 6); const n = 3 + (rng() * 3 | 0); for (let i = 0; i < n; i++){ const r = rr(1.6, 3) * k; P('blob', pickA(['#3f5a30', '#4a6434', '#39522c', '#52683a']), rr(-2.5, 2.5) * k, r * .5, rr(-2.5, 2.5) * k, r, r * rr(.55, .75), r, 0, rng() * 3, 0); } },
  fan(s, x, k = 1){ fr(s, x, 0, rng() * 6); const r = rr(.9, 1.5) * k; P('fan', pickA(['#5a7a3e', '#4d6e3a', '#6a8a48', '#62803e']), 0, .1, 0, r, r * .9, r); if (rng() < .5) P('fan', '#58763c', rr(-.8, .8), .05, rr(-.8, .8), r * .8, r * .7, r * .8, 0, 1, 0); },
  sabal(s, x){ sabal(s, x, .5); },
  pine(s, x){ slash(s, x, .5); },
  oak(s, x){ liveOak(s, x, rr(.4, .6), .2, .4); },
  // dead: salt-killed cedar / pine snag, silver gray
  snag(s, x){ fr(s, x, 0, rng() * 6); const h = rr(3, 6); seg('#9a9488', 0, 0, 0, rr(-.5, .5), h, rr(-.5, .5), .13, .04); for (let i = 0; i < 3; i++){ const y = h * rr(.4, .85), a = rng() * 6.28; seg('#9a9488', 0, y, 0, Math.cos(a) * rr(.6, 1.4), y + rr(.2, .9), Math.sin(a) * rr(.6, 1.4), .05, .02); } },
};
// Scatter plants over one side of the road from s=a to s=b. mix: {kind: clumps per 10 m of road}.
// x0 / x1: band, in meters from the road center (x1 defaults to most of the dry land at that spot).
export function scatter(a, b, sd, mix, o = {}){
  const x0 = o.x0 ?? W.rh + SH + .6, bias = o.bias ?? 1.6;
  for (let s = a; s < b; s += 2.5){
    const x1 = o.x1 ?? Math.max(x0 + 2, W.rh + landAt(s, sd) * (o.far ?? .82));
    for (const k in mix){ let n = mix[k] * .25; while (n > 0){ if (n >= 1 || rng() < n) FLORA[k](s + rr(0, 2.5), sd * (x0 + (x1 - x0) * Math.pow(rng(), bias)), o.k ?? 1); n -= 1; } }
  }
}
