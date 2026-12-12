// A street kit for the stretches past piece 1 (Wright St to the end): each stretch describes its cross-section as bands
// laid outward from the rider's band on each side (parking, bike lane, curb, walk, tree lawn, a median and the far
// roadway...), cut where a side street meets that side. Side streets, lane paint, lamps and street trees go with it.
// Positions are by stop number k (sAt in route.js). Everything here is drawn the same way as piece 1 (street.js).
import * as THREE from 'three';
import { W } from '../../state.js';
import { at, tp, tf, tr, worldAt } from '../../world/track.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, TX, signMat } from '../12th-avenue/kit.js';
import { texMat } from '../12th-avenue/street.js';
import { car } from '../12th-avenue/buildings.js';
import { liveOak, sabal, crape } from '../12th-avenue/flora.js';
import { sAt, stopAt } from './route.js';
import { RH, vstrip, vwall, flatMap, flatCol, line, dashes, blade, acorn } from './street.js';
import { free } from './base.js';

export const asph = () => texMat('asph');
export const mats = () => ({ walk:flatMap(TX.walk), curbC:flatCol('#b9b6ac'), curbF:flatCol('#a29f96'), grass:flatMap(TX.grass), mulch:flatCol('#6a5038'), sand:flatCol('#cfc3a0') });
const K = f => s => f(stopAt(s));
export const PARKED = [], SLOTS = [], PARKS = [];   // PARKS: [s, side] of every parked car (curb piles keep clear of them)            // SLOTS: [s, side, x] of every angled stall, filled or not                         // s of every car laid in a parking band (a moving car must not land on one)
const num = v => typeof v === 'function' ? v : () => v;

// The cross streets that meet side sd in [k0, k1].
const meets = (XS, sd, k0, k1) => XS.filter(x => x.k > k0 - 1 && x.k < k1 + 1 && (!x.side || x.side === sd));
// Spans of s in [a, b] with the side streets meeting this side cut out.
export function cutSpans(a, b, list){
  const out = []; let s0 = a;
  for (const x of [...list].sort((p, q) => p.s - q.s)){ const c0 = x.s - x.hw - .2, c1 = x.s + x.hw + .2; if (c1 < a || c0 > b) continue; if (c0 > s0 + .5) out.push([s0, c0]); s0 = Math.max(s0, c1); }
  if (b > s0 + .5) out.push([s0, b]); return out;
}

// Bands from the rider's band edge outward on side sd, for stops k0..k1. A band: {t, w} (w a number or a function of k),
// t: 'lane' (asphalt), 'park' (parallel parking, cars now and then), 'angle' (angled parking with stall lines and cars),
// 'bike' (asphalt, a bike lane line is added with lines()), 'curb' (curb face and top), 'walk' (concrete, or {mat}),
// 'grass', 'mulch', 'sand', 'gutter', 'seawall' (a wall face down to the water at its inner edge, then a cap), 'skip'.
// Returns a function of k: the distance from the track to the outer edge of the last band.
export function lay(k0, k1, sd, bands, XS, opt = {}){
  const M = mats(), a = sAt(k0), b = sAt(k1), spans = cutSpans(a, b, opt.nocut ? [] : meets(XS, sd, k0, k1));
  const edges = [() => RH]; for (const bd of bands){ const w = num(bd.w), prev = edges[edges.length - 1]; edges.push(k => prev(k) + w(k)); }
  const X = (i, s) => sd * edges[i](stopAt(s));
  bands.forEach((bd, i) => {
    const xa = s => X(i, s), xb = s => X(i + 1, s), lo = s => Math.min(xa(s), xb(s)), hi = s => Math.max(xa(s), xb(s));
    for (const [s0, s1] of spans){
      if (bd.t === 'lane' || bd.t === 'park' || bd.t === 'angle' || bd.t === 'bike' || bd.t === 'gutter') vstrip(s0, s1, lo, hi, 0, asph(), 'm', 'm', 4);
      else if (bd.t === 'curb'){ vwall(s0, s1, bd.face === 'out' ? xb : xa, 0, .15, M.curbF); vstrip(s0, s1, lo, hi, .15, M.curbC, 0, 1, 4, 2); }   // face:'out' for a median's far curb
      else if (bd.t === 'walk') vstrip(s0, s1, lo, hi, .14, bd.mat || M.walk, 'm', 'm', 4, 2);
      else if (bd.t === 'grass') vstrip(s0, s1, lo, hi, .1, M.grass, 'm', 'm', 4, 3);
      else if (bd.t === 'mulch') vstrip(s0, s1, lo, hi, .12, M.mulch, 0, 1, 8, 2);
      else if (bd.t === 'sand') vstrip(s0, s1, lo, hi, .1, M.sand, 0, 1, 8, 2);
      else if (bd.t === 'seawall'){ vwall(s0, s1, xa, -1.6, .2, bd.mat || flatCol('#b4ae9e')); vstrip(s0, s1, lo, hi, .2, bd.mat || flatCol('#c6c0b0'), 0, 1, 4, 2); vwall(s0, s1, xb, -1.6, .2, bd.mat || flatCol('#b4ae9e')); }
      if (bd.t === 'park') for (let s = s0 + rr(2, 5); s < s1 - 3; s += rr(6.2, 7.5)){ if (rng() < (bd.fill ?? .55)){ fr(s, (xa(s) + xb(s)) / 2, 0, sd > 0 ? 0 : Math.PI); car(0, 0, 0); PARKED.push(s); PARKS.push([s, sd]); } }
      if (bd.t === 'angle'){
        const ry = sd > 0 ? -.55 : Math.PI + .55, mid = s => (xa(s) + xb(s)) / 2;
        for (let s = s0 + 1.6; s < s1 - 1; s += 2.9){ fr(s, mid(s)); P('box', '#e8e6dc', 0, .013, 0, .1, .012, 5.6, 0, sd > 0 ? -.55 : .55, 0); }
        for (let s = s0 + 3.05; s < s1 - 2; s += 2.9){ SLOTS.push([s, sd, mid(s) + sd * .1]); if (rng() < (bd.fill ?? .7)){ fr(s, mid(s) + sd * .1); car(0, 0, ry); PARKED.push(s); PARKS.push([s, sd]); } }
      }
    }
  });
  return k => edges[edges.length - 1](k);
}

// A side street meeting the route: its pavement out to `len` m (or len(sd) for each side; shortened where it would run into another leg), corner
// curbs and walks along it, a crosswalk at the curb line, the blade, and a stop sign at the side-street driver's right
// unless the corner has signals. edge(sd) is the distance from the track to the curb line on that side.
export function sideStreet(x, edge, opt = {}){
  const M = mats();
  for (const sd of [-1, 1]){
    if (x.side && x.side !== sd) continue;
    const e = edge(sd); let L = (typeof opt.len === 'function' ? opt.len(sd) : opt.len) || 70;
    for (let d = e + 8; d < e + L; d += 6) if (!free(x.s, sd * d, 2)){ L = d - e - 4; break; }
    if (L < 6) continue;
    vstrip(x.s - x.hw, x.s + x.hw, Math.min(sd * RH, sd * (e + L)), Math.max(sd * RH, sd * (e + L)), 0, asph(), 'm', 'm', 4);   // lo to hi: the asphalt is one-sided, and a left-hand strip laid hi to lo faced down (Adam saw grass in the crossings)
    for (const zz of [-1, 1]){
      const s = x.s + zz * (x.hw + .15); fr(s, 0);
      P('box', '#b9b6ac', sd * (e + .3 + L / 2), .075, 0, L, .15, .3);
      P('box', '#c9c6bd', sd * (e + 2.2 + L / 2), .07, zz * 1.4, L - 2, .14, 2.4);
    }
    fr(x.s, sd * (e + 1.6), 0, Math.PI / 2);
    for (let z = -x.hw + .6; z < x.hw - .3; z += 1.2) P('box', '#e8e6dc', z, .013, 0, .6, .012, 2.4);
    const sb = x.s + sd * (x.hw + 1.2); fr(sb, sd * (e + 1.0));
    P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade(x.name), 0, 3.05, 0, 1.7, .26, .03); P('box', blade(opt.main || 'PALAFOX ST'), 0, 3.32, 0, .03, .26, 1.7);
    if (!x.signal) P('cyl', 'stop', sd * .05, 2.2, 0, .38, .03, .38, 0, 0, sd * Math.PI / 2);
  }
  // a ladder crosswalk across the route on both sides of a signal
  if (x.signal && opt.ladder !== false) for (const zz of [-1, 1]){ const s = x.s + zz * (x.hw + 1.6), xl = -edge(-1), xr = edge(1); fr(s, 0); for (let k = xl + .5; k < xr - .3; k += 1.1) P('box', '#e8e6dc', k, .013, 0, .55, .012, 2.6); }
  if (x.signal){ fr(x.s - x.hw - 4.2, 0); P('box', '#e8e6dc', RH / 2 + (opt.cx || 0) / 2, .013, 0, RH - (opt.cx || 0), .012, .45); }
}

// Paint along the route between stops, cut at side streets: a double yellow at x, a solid line, dashes.
const cutAt = (XS, s0, s1, f) => { for (const [a, b] of cutSpans(s0, s1, XS)) f(a, b); };
export function yellow2(k0, k1, x, XS){ const fx = num(x); cutAt(XS, sAt(k0), sAt(k1), (a, b) => { line(a, b, s => fx(stopAt(s)) - .1, '#d8b23a'); line(a, b, s => fx(stopAt(s)) + .1, '#d8b23a'); }); }
export function solid(k0, k1, x, XS, col = '#e8e6dc', w = .12){ const fx = num(x); cutAt(XS, sAt(k0), sAt(k1), (a, b) => line(a, b, s => fx(stopAt(s)), col, w)); }
export function dashed(k0, k1, x, XS, col = '#e8e6dc', on = 3, off = 9){ cutAt(XS, sAt(k0), sAt(k1), (a, b) => dashes(a, b, x, col, .12, on, off)); }
export function bikeMarks(k0, k1, x, every = 60){ for (let s = sAt(k0) + 8; s < sAt(k1) - 4; s += every){ fr(s, x); P('box', '#e8e6dc', 0, .013, 0, .5, .012, 1.4); P('cyl', '#e8e6dc', 0, .013, -.9, .35, .012, .35); P('cyl', '#e8e6dc', 0, .013, .9, .35, .012, .35); } }

// Street furniture along a side: acorn lamps, cobra-head poles, trees in grates or a lawn, benches and bins.
const near = (XS, s, p = 3) => XS.some(x => Math.abs(s - x.s) < x.hw + p);
// Where every lamp post and street tree went ([s, x]), so the parade crowd can keep off them (parade.js); emptied by build.js.
export const POSTS = [];
export function acorns(k0, k1, x, XS, every = 22){ const fx = num(x); for (let s = sAt(k0) + every / 2; s < sAt(k1); s += every){ if (near(XS, s)) continue; const xx = fx(stopAt(s)); fr(s, xx); acorn(); POSTS.push([s, xx]); } }
export function cobras(k0, k1, x, XS, sd, every = 36, h = 9.5){
  const fx = num(x);
  for (let s = sAt(k0) + every / 2; s < sAt(k1); s += every){ if (near(XS, s, 4)) continue; fr(s, fx(stopAt(s)), 0, sd > 0 ? 0 : Math.PI); P('cyl', '#9a9ea2', 0, h / 2, 0, .12, h, .12); P('cyl', '#9a9ea2', -1.3, h - .25, 0, .06, 2.7, .06, 0, 0, Math.PI / 2 - .2); P('box', '#a8acb0', -2.6, h - .02, 0, .85, .2, .4); P('box', 'globe', -2.6, h - .13, 0, .55, .03, .26); }
}
export function trees(k0, k1, x, XS, kind = 'crape', every = 13, opt = {}){
  const fx = num(x);
  for (let s = sAt(k0) + rr(2, every); s < sAt(k1) - 2; s += every * rr(.85, 1.15)){
    if (near(XS, s, 4)) continue; const xx = fx(stopAt(s)); if (opt.free && !free(s, xx, opt.free)) continue;
    POSTS.push([s, xx]); if (opt.grate){ fr(s, xx); P('box', '#3a3836', 0, .145, 0, 1.3, .01, 1.3); }
    if (kind === 'crape') crape(s, xx); else if (kind === 'oak') liveOak(s, xx, rr(.8, 1.1) * (opt.size || 1), .5, 0); else if (kind === 'palm') sabal(s, xx, 0);
  }
}
export function benches(k0, k1, x, sd, every = 40){ for (let s = sAt(k0) + every * rr(.3, .8); s < sAt(k1); s += every * rr(.8, 1.3)){ fr(s, x, 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2); for (const z of [-.7, .7]) P('box', '#18191b', 0, .22, z, .5, .44, .06); for (let i = 0; i < 3; i++) P('box', '#3a2e24', -.1 + i * .14, .46, 0, .12, .04, 1.7); P('box', '#3a2e24', .25, .7, 0, .04, .3, 1.7); fr(s + 2.2, x); P('cyl', '#2a2c2e', 0, .45, 0, .26, .9, .26); P('cyl', '#1a1a1a', 0, .91, 0, .27, .04, .27); } }

// A waterfront railing along a line of track spots [[s, x], ...] (any spacing, any curve): black bars laid in 1.6 m
// panels of the alpha 'iron' texture so they keep their spacing round the plaza's curve, a cap rail, a post every
// other panel. h tall, standing at y0 above the road. (Adam: the fence round the plaza and along the slip had gaps and
// changed style; one railing, the whole way round.)
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function railLine(pts, h = 1.1, y0 = .2, col = '#18191b'){
  const P3 = pts.map(([s, x]) => worldAt(s, x, 0, new THREE.Vector3())), cum = [0];
  for (let i = 1; i < P3.length; i++) cum.push(cum[i - 1] + P3[i].distanceTo(P3[i - 1]));
  const L = cum[cum.length - 1]; if (L < .5) return; const n = Math.max(1, Math.round(L / 1.6)), d = L / n;
  const pick = u => { let i = 1; while (i < cum.length - 1 && cum[i] < u) i++; const t = Math.min(1, (u - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]));
    return {p:P3[i - 1].clone().lerp(P3[i], t), s:pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, x:pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t}; };
  const loc = (v, o) => { _b.copy(v).sub(o); return [_b.dot(tr), -_b.dot(tf)]; };
  let a = pick(0);
  for (let k = 1; k <= n; k++){
    const b = pick(k * d), sm = (a.s + b.s) / 2, xm = (a.x + b.x) / 2;
    fr(sm, xm); at(sm); const o = tp.clone().addScaledVector(tr, xm);
    const [mx, mz] = loc(_a.copy(a.p).add(b.p).multiplyScalar(.5), o), [dx, dz] = loc(_a.copy(b.p).add(o).sub(a.p), o), ry = Math.atan2(dx, dz), len = Math.hypot(dx, dz);
    P('box', 'iron', mx, y0 + h / 2, mz, .04, h, len, 0, ry, 0); P('box', col, mx, y0 + h, mz, .06, .06, len + .02, 0, ry, 0);
    if (k % 2 === 1 || k === n){ const [px, pz] = loc(k === n ? b.p : a.p, o); P('box', col, px, y0 + h / 2 + .03, pz, .08, h + .08, .08, 0, ry, 0); P('sph', col, px, y0 + h + .1, pz, .07, .07, .07); }
    a = b;
  }
}
// Track spots [s, x(k)] every `step` m from stop k0 to k1 (for railLine).
export const along = (k0, k1, fx, step = 1) => { const out = [], f = num(fx), a = sAt(k0), b = sAt(k1); for (let s = a; s < b; s += step) out.push([s, f(stopAt(s))]); out.push([b, f(k1)]); return out; };

// Signs that are just text on a board (generic names only).
export const board = (key, text, bg, fg, font = 'bold 26px Arial, sans-serif', w = 256, h = 48) => signMat('dtb:' + key, w, h, (g, W2, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W2, H2); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W2 / 2, H2 / 2 + 1); });
export { K, pickA };
