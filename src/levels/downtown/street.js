// Palafox itself, piece 1 (Cervantes to Wright St): the pavement and its lanes as the drive saw them, curbs and walks,
// the square's island between the two forks, cross streets with their blades and stop signs, the signals at
// Cervantes and at Wright (working: downtown has its power back), street lights and the wood poles up the hill.
// x is meters across the track (+ right of travel). The rider's band is -RH..RH and is always real pavement; what
// lies beyond it (the northbound lanes, parking, the east fork round the square) is drawn but out of reach.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr } from '../../rng.js';
import { at, tp, tr } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { P, seg, fr, TX, ROADV, signMat, ground } from '../12th-avenue/kit.js';
import { spans, texMat } from '../12th-avenue/street.js';
import { sAt, stopAt } from './route.js';

export const RH = 4.4;
const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the cross-section, by stop number k
// The square (Lee Square): a lens between the forks from its north tip to its south tip, SQ.w meters across at most.
export const SQ = {n:7.4, s:14.9, w:34};
export const sqWest = k => -4.4 + .8 * (1 - sm(SQ.n, SQ.n + .6, k)) + .8 * sm(SQ.s - .6, SQ.s, k);
export const sqEast = k => sqWest(k) - SQ.w * sm(SQ.n, SQ.n + 2, k) * (1 - sm(SQ.s - 1.9, SQ.s, k));
// The double yellow (NaN: none; the west fork is one way).
export function center(k){ if (k < SQ.n - .15) return -3.4; if (k < SQ.s + .4) return NaN; if (k < 19.8) return -3.4; if (k < 21.6) return -3.4 + 2.4 * sm(19.8, 21.6, k); if (k < 36.1) return -1; return NaN; }
// The left curb across the street (the northbound side), outside the square.
export function leftCurb(k){ if (k < 19.8) return -10.8; if (k < 21.6) return -10.8 + 4 * sm(19.8, 21.6, k); return -6.8; }
// The right curb: at the edge of the rider's band all the way down the hill; past Wright St it steps out for a row of
// angled parking in the street (the drive, stops 38 on).
export const ANGLED = 38.1;
export function rightCurb(k){ return RH + 5.6 * sm(ANGLED - .25, ANGLED, k); }
export const WRIGHT = 36.6, MEDIAN = 37.25;      // past Wright the boulevard's median is on the left (market.js)
export const P1 = MEDIAN;                         // this file builds Palafox from Cervantes to here; market.js takes over

// ---------------------------------------------------------------- ground pieces
const MAT = {}; const mat = (key, fn) => MAT[key] || (MAT[key] = fn());
export const flatMap = (map, col = '#ffffff') => mat('m' + map.uuid + col, () => new THREE.MeshLambertMaterial({color:col, map, side:THREE.DoubleSide}));
export const flatCol = col => mat('c' + col, () => new THREE.MeshLambertMaterial({color:col, side:THREE.DoubleSide}));
// A strip along the track from s0 to s1 between edges fa(s) and fb(s) (numbers or functions), u running ua..ub across it.
export function vstrip(s0, s1, fa, fb, y, material, ua = 0, ub = 1, vrep = 8, step = 1.5){
  if (s1 <= s0) return;
  const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil((s1 - s0) / step)), f = v => typeof v === 'function' ? v : () => v, A = f(fa), B = f(fb);
  for (let i = 0; i <= n; i++){
    const s = s0 + (s1 - s0) * i / n; at(s); const a = A(s), b = B(s);
    pos.push(tp.x + tr.x * a, tp.y + y, tp.z + tr.z * a, tp.x + tr.x * b, tp.y + y, tp.z + tr.z * b);
    const ua2 = ua === 'm' ? a / 4 : ua, ub2 = ub === 'm' ? b / 4 : ub; uv.push(ua2, s / vrep, ub2, s / vrep);
    if (i < n){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); ground(g, material);
}
// A vertical face along x = fx(s) from height y0 to y1 (curb faces, retaining walls).
export function vwall(s0, s1, fx, y0, y1, material, vrep = 4, step = 1.5){
  if (s1 <= s0) return;
  const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil((s1 - s0) / step)), F = typeof fx === 'function' ? fx : () => fx;
  for (let i = 0; i <= n; i++){
    const s = s0 + (s1 - s0) * i / n; at(s); const x = F(s);
    pos.push(tp.x + tr.x * x, tp.y + y0, tp.z + tr.z * x, tp.x + tr.x * x, tp.y + y1, tp.z + tr.z * x); uv.push(s / vrep, 0, s / vrep, (y1 - y0) / vrep * 2);
    if (i < n){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); ground(g, material);
}
const K = f => s => f(stopAt(s));               // a cross-section function of k as a function of s
export const line = (s0, s1, fx, col, w = .12) => vstrip(s0, s1, s => fx(s) - w / 2, s => fx(s) + w / 2, .012, flatCol(col), 0, 1, 8, 1);
// Dashes along x (white lane lines): 3 m paint, 9 m gap, as on the street.
export function dashes(s0, s1, x, col = '#e8e6dc', w = .12, on = 3, off = 9){ for (let s = s0; s < s1; s += on + off){ const b = Math.min(s1, s + on); fr((s + b) / 2, x); P('box', col, 0, .013, 0, w, .012, b - s); } }
export const blade = name => signMat('dtblade:' + name, 256, 40, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = `bold ${name.length > 14 ? 18 : 24}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 1); });

// Frontage spans per side between the cross streets that meet that side (the square has none on the left).
export function sideSpans(XS, len, sd){ return spans(XS.filter(x => !x.side || x.side === sd), len); }

export function buildStreet({XS: XSall, pavers}){
  const asph = texMat('asph'), walk = flatMap(TX.walk), curbC = flatCol('#b9b6ac'), curbF = flatCol('#a29f96'), grass = flatMap(TX.grass);
  const kN = sAt(SQ.n), kS = sAt(SQ.s), e0 = -40, e1 = sAt(P1), len = e1, XS = XSall.filter(x => x.k < P1);
  // (the rider's band is one strip for the whole route: base.js)
  // the far lanes: north of the square, round it (the east fork), south of it to the parking lane, past Wright to the median
  vstrip(e0, kN, -10.8, -RH, 0, asph, 'm', 'm', 4);
  vstrip(kN, kS, K(k => sqEast(k) - 7.4), -RH, 0, asph, 'm', 'm', 4);
  vstrip(kS, sAt(MEDIAN), K(leftCurb), -RH, 0, asph, 'm', 'm', 4);
  // lawns under everything beyond the walks (cut where a side street runs off, and on the left round the square, where
  // the east fork's lanes are), and a wide skirt out to the fog
  for (const sd of [-1, 1]){
    for (const sp of sideSpans(XS, len, sd)){
      const a = Math.max(e0, sp.a), b = Math.min(e1, sp.b), lawn = (a2, b2, x0) => { if (b2 > a2) vstrip(a2, b2, sd * x0, sd * 110, .02, grass, 0, 18, 18, 3); };
      const kM = sAt(MEDIAN);                       // past Wright the far lanes and walk run out to 32 m
      if (sd < 0){ lawn(a, Math.min(b, kN), 20); lawn(Math.max(a, kN), Math.min(b, kS), 60); lawn(Math.max(a, kS), Math.min(b, kM), 20); } else lawn(a, b, 20);
    }
  }

  // right side: curb, walk, then the lots (blocks.js); cut at the cross streets that meet it. Past Wright the curb steps out
  // and the angled parking lies between it and the rider's band.
  const RC = K(rightCurb), ang = sAt(ANGLED - .3);
  for (const sp of sideSpans(XS, len, 1)){
    const a = Math.max(e0, sp.a), b = Math.min(e1, sp.b);
    vwall(a, b, RC, 0, .15, curbF); vstrip(a, b, RC, s => RC(s) + .3, .15, curbC); vstrip(a, b, s => RC(s) + .3, s => RC(s) + 2.4, .14, walk, 0, 1, 4); vstrip(a, b, s => RC(s) + 2.4, 20, .1, grass, 0, 4, 4, 3);
  }
  void ang;
  // left side north of the square: the far curb and walk past the motel
  for (const sp of sideSpans(XS, len, -1)){
    const run = (a, b, fx) => { a = Math.max(a, sp.a); b = Math.min(b, sp.b); if (b <= a) return; vwall(a, b, fx, 0, .15, curbF); vstrip(a, b, s => fx(s) - .3, fx, .15, curbC); vstrip(a, b, s => fx(s) - 2.6, s => fx(s) - .3, .14, walk, 0, 1, 4); vstrip(a, b, -20, s => fx(s) - 2.6, .1, grass, 0, 4, 4, 3); };
    run(e0, kN + 2, () => -10.8);
    run(kS - 2, sAt(MEDIAN) - 1, K(leftCurb));
  }
  square(kN, kS, curbF, curbC, grass, pavers);
  markings(XS, len);
  for (const x of XS) crossStreet(x, asph);
  signals(XS.find(x => x.name === 'E CERVANTES ST'), 0);
  signals(XS.find(x => x.name === 'WRIGHT ST'), 1);
  lights(XS, len);
}

// The square's island: raised behind a curb, lawn, with its own walk round the west side. Trees, paths, the plaza and the
// monument are in square.js.
function square(kN, kS, curbF, curbC, grass, pavers){
  const west = K(sqWest), east = K(sqEast);
  vwall(kN, kS, west, 0, .15, curbF); vwall(kN, kS, east, 0, .15, curbF);
  vstrip(kN, kS, s => west(s) - .3, west, .15, curbC); vstrip(kN, kS, east, s => east(s) + .3, .15, curbC);
  vstrip(kN, kS, s => Math.max(east(s) + .3, west(s) - 2.3), s => west(s) - .3, .145, flatMap(TX.walk), 0, 1, 4);
  vstrip(kN, kS, s => east(s) + .3, s => Math.max(east(s) + .3, west(s) - 2.3), .13, grass, 'm', 'm', 4, 1);
  // the east fork's far curb and walk, seen across the square
  const far = K(k => sqEast(k) - 7.4);
  vwall(kN, kS, far, 0, .15, curbF); vstrip(kN, kS, s => far(s) - 2.6, far, .14, flatMap(TX.walk), 0, 1, 4); vstrip(kN, kS, -60, s => far(s) - 2.6, .1, grass, 0, 4, 4, 3);
  for (const k of [SQ.n + .5, SQ.s - .6]){ fr(sAt(k), sqWest(k) - .1); P('box', '#e8c22a', 0, .2, 0, .2, .12, 2.2); }   // yellow on the noses
  void pavers;
}

function markings(XS, len){
  const inXs = s => XS.some(x => Math.abs(s - x.s) < x.hw + .6);
  const cut = (a, b, f) => { let s0 = a; for (let s = a; s <= b; s += .5){ const inside = inXs(s); if (inside && s0 !== null){ if (s - s0 > .5) f(s0, s); s0 = null; } else if (!inside && s0 === null) s0 = s; } if (s0 !== null && b - s0 > .5) f(s0, b); };
  const C = K(center);
  // double yellow where there is a center line
  for (const [k0, k1] of [[-1, SQ.n - .2], [SQ.s + .5, 36.1]]) cut(sAt(k0) - (k0 < 0 ? 30 : 0), sAt(k1), (a, b) => { line(a, b, s => C(s) - .1, '#d8b23a'); line(a, b, s => C(s) + .1, '#d8b23a'); });
  // north of the split: two southbound lanes, the right one becoming the bike lane at the MERGE
  cut(-30, sAt(3.4), (a, b) => dashes(a, b, .5));
  cut(sAt(3.4), sAt(SQ.n), (a, b) => line(a, b, () => 2.7, '#e8e6dc'));
  // the west fork: edge line by the square, a buffered bike lane on the right
  const f0 = sAt(SQ.n + .7), f1 = sAt(SQ.s - .5);
  cut(f0, f1, (a, b) => { line(a, b, () => -RH + .35, '#e8e6dc'); line(a, b, () => 1.4, '#e8e6dc'); line(a, b, () => 2.7, '#e8e6dc'); for (let s = a + 1; s < b - 1; s += 3){ fr(s, 2.05); P('box', '#e8e6dc', 0, .013, 0, .12, .012, 1.8, 0, .62, 0); } });
  // south of the rejoin: two lanes to La Rua, then one lane and the bike lane, parking on the far side
  cut(sAt(SQ.s + .5), sAt(19.8), (a, b) => dashes(a, b, .5));
  cut(sAt(15.5), sAt(36), (a, b) => line(a, b, () => 2.7, '#e8e6dc'));
  cut(sAt(21.6), sAt(36), (a, b) => line(a, b, () => -RH, '#e8e6dc', .1));
  // bike symbols and the green paint across driveways and side streets (piece 1: where the drive shows it)
  for (const k of [4.2, 9.5, 12.8, 17, 24, 27.5, 33.5]){ fr(sAt(k), 3.55); P('box', '#e8e6dc', 0, .013, 0, .5, .012, 1.4); P('cyl', '#e8e6dc', 0, .013, -.9, .35, .012, .35); P('cyl', '#e8e6dc', 0, .013, .9, .35, .012, .35); }
  for (const x of XS) if (x.s > sAt(15)) for (const d of [-1, 1]){ fr(x.s + d * (x.hw + 4), 3.55); P('box', '#3f9a5a', 0, .011, 0, 1.6, .01, 6); }
  void len;
}

// A side street: its pavement out to the lots, corner curbs, walks along it, crosswalk, blade and stop sign.
function crossStreet(x, asph){
  for (const sd of [-1, 1]){
    if (x.side && x.side !== sd) continue;
    const x0 = sd > 0 ? RH : (x.s < sAt(SQ.n) ? -10.8 : leftCurb(x.k));
    vstrip(x.s - x.hw, x.s + x.hw, Math.min(x0, sd * 95), Math.max(x0, sd * 95), 0, asph, 'm', 'm', 4);   // lo to hi, or a left-hand strip faces down
    for (const zz of [-1, 1]){
      const s = x.s + zz * (x.hw + .15); fr(s, 0);
      const xa = x0 + sd * .3, L = 95 - Math.abs(xa);
      P('box', '#b9b6ac', sd * (Math.abs(xa) + L / 2), .075, 0, L, .15, .3);
      P('box', '#c9c6bd', sd * (Math.abs(xa) + 2 + L / 2), .07, zz * 1.3, L, .14, 2.3);
    }
    // crosswalk across the side street, at the curb line
    fr(x.s, x0 + sd * 1.6, 0, Math.PI / 2);
    for (let z = -x.hw + .6; z < x.hw - .3; z += 1.2) P('box', '#e8e6dc', z, .013, 0, .6, .012, 2.4);
    // blade on the far corner and a stop sign where the side street meets Palafox (not at the signals)
    const s = x.s + (x.hw + 1.6); fr(s, x0 + sd * 1.1);
    P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade(x.name), 0, 3.05, 0, 1.7, .26, .03); P('box', blade('N PALAFOX ST'), 0, 3.32, 0, .03, .26, 1.7);
    // the stop sign stands on the corner at the side-street driver's right: past the street on the right side (on the
    // blade's pole), before it on the left
    if (!x.signal){ if (sd < 0){ fr(x.s - (x.hw + 1.1), x0 - 1.2); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); } P('cyl', 'stop', sd * .05, 2.2, 0, .38, .03, .38, 0, 0, sd * Math.PI / 2); }
  }
  // a ladder crosswalk across Palafox at the bigger corners
  if (x.signal || x.name === 'LA RUA ST' || x.name === 'BELMONT ST') for (const zz of [-1, 1]){ const s = x.s + zz * (x.hw + 1.6), xl = x.s < sAt(SQ.n) ? -10.8 : leftCurb(x.k); fr(s, 0); for (let k = xl + .5; k < RH - .3; k += 1.1) P('box', '#e8e6dc', k, .013, 0, .55, .012, 2.6); P('box', '#e8e6dc', (xl + RH) / 2, .013, zz * 1.55, RH - xl, .012, .12); P('box', '#e8e6dc', (xl + RH) / 2, .013, -zz * 1.55, RH - xl, .012, .12); }
  // the stop bar on the rider's side before a signal
  if (x.signal){ fr(x.s - x.hw - 4.2, 0); P('box', '#e8e6dc', (center(x.k - .5) + RH) / 2 || 0, .013, 0, RH - (center(x.k - .5) || -RH), .012, .45); }
}

// Mast-arm signals on two corners: heads lit, green toward the rider (downtown got its power back first).
export function signals(x, kind, xlOverride, lit = 'sigG'){   // lit: what the heads facing the rider show (sigG, sigR)
  if (!x) return;
  const xl = xlOverride ?? (x.s < sAt(SQ.n) ? -10.8 : leftCurb(x.k)), xr = x.xr ?? RH;
  for (const [sd, zz] of [[1, -1], [-1, 1]]){
    const xp = sd > 0 ? xr + 1.2 : xl - 1.2, s = x.s + zz * (x.hw + 2.4); fr(s, xp);
    const reach = sd > 0 ? Math.min(9, xr - xl > 14 ? 9 : 7 + kind) : Math.min(9, Math.abs(xl) + 1);
    P('cyl', '#3a3c40', 0, 3.6, 0, .18, 7.2, .18); P('cyl', '#3a3c40', -sd * reach / 2, 6.9, 0, .1, reach, .1, 0, 0, Math.PI / 2);
    seg('#3a3c40', 0, 5.6, 0, -sd * 2.4, 6.85, 0, .05, .05);
    const facing = zz < 0 ? 0 : Math.PI;           // the heads on the near pole face the rider; the far ones face away
    for (const k of [2.4, 5.2, reach - .4]){
      P('box', '#20232a', -sd * k, 6.2, 0, .4, 1.2, .34, 0, facing, 0); P('box', '#20232a', -sd * k, 6.2, (facing ? 1 : -1) * .22, .62, 1.4, .05, 0, facing, 0);
      for (const [j, m] of [[.38, lit === 'sigR' ? 'sigR' : 'sigOff'], [0, 'sigOff'], [-.38, lit === 'sigG' ? 'sigG' : 'sigOff']]) P('cyl', zz < 0 ? m : 'sigOff', -sd * k, 6.2 + j, (facing ? -1 : 1) * .19, .12, .05, .12, Math.PI / 2, 0, 0);
    }
    P('box', blade(x.name), -sd * (reach - 1.6), 7.35, 0, 2.6, .4, .04);
    P('cyl', '#3a3c40', 0, 8.4, 0, .1, 2.4, .1); seg('#3a3c40', 0, 9.4, 0, -sd * 2.2, 9.9, 0, .06, .05); P('box', '#c8ccd0', -sd * 2.5, 9.8, 0, .9, .16, .42);
    P('box', '#d8d6cc', sd * .25, 1.3, 0, .3, .5, .3); P('box', 'walkW', sd * .42, 1.35, 0, .02, .26, .2);   // push button and the walk light
  }
}

// Street lights: steel poles with cobra heads on the right up the hill, black acorn lamps by the square, and the wood
// utility poles with their wires down the left (east) side, as in the drive.
const IDM = new THREE.Matrix4();
function wire(a, b, sag, r){ FR.copy(IDM); let p0 = a; for (let i = 1; i <= 4; i++){ const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; seg('#1b1b1b', p0.x, p0.y, p0.z, p.x, p.y, p.z, r, r, 'cyl5'); p0 = p; } }
export function acorn(x = 0, z = 0, h = 3.8){ P('cyl', '#18191b', x, .25, z, .16, .5, .16); P('cyl', '#18191b', x, h / 2, z, .07, h, .07); P('cyl', '#18191b', x, h + .05, z, .12, .1, .12); P('sph', 'globe', x, h + .36, z, .17, .27, .17); P('cone', '#18191b', x, h + .7, z, .15, .16, .15); }
function lights(XS, len){
  const near = (s, p = 3) => XS.some(x => Math.abs(s - x.s) < x.hw + p);
  for (let s = sAt(15.6); s < sAt(36); s += 34){ if (near(s)) continue; fr(s, RH + .7); P('cyl', '#8f9396', 0, 4.5, 0, .11, 9, .11); seg('#8f9396', 0, 8.7, 0, -2.2, 9.25, 0, .07, .06); P('box', '#9ea2a6', -2.55, 9.2, 0, .8, .18, .38); P('box', 'globe', -2.55, 9.1, 0, .5, .03, .25); }
  for (let s = sAt(SQ.n + 1); s < sAt(SQ.s - .5); s += 22){ fr(s, RH + 2.7); acorn(); fr(s + 11, sqWest(stopAt(s + 11)) - 1.2); acorn(); }
  let prev = null;
  for (let s = sAt(16); s < sAt(36.2); s += 31){
    if (near(s, 2)){ prev = null; continue; }
    const xl = leftCurb(stopAt(s)) - 2.9; fr(s, xl); const lean = rr(-.03, .03);
    P('taper', '#6a5a46', 0, 5.5, 0, .17, 11, .17, lean); P('box', '#5e4e3a', 0, 10.4, 0, 2.4, .12, .12); for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, 10.55, 0, .05, .18, .05);
    if (rng() < .4) P('cyl', '#8e9497', .35, 9, 0, .28, .9, .28);
    const cur = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, 10.6, 0).applyMatrix4(FR)).concat([new THREE.Vector3(0, 7.6, 0).applyMatrix4(FR)]);
    if (prev) for (let k = 0; k < 4; k++) wire(prev[k], cur[k], k < 3 ? .5 : .8, k === 3 ? .03 : .018);
    prev = cur;
  }
  void len;
}
