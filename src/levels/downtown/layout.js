// The streets and what lines them from Wright St to the end, stretch by stop number (piece 1 above Wright is street.js,
// square.js and blocks.js). From the drive's photos:
//   A  Wright to Garden: the boulevard. A wide median of live oaks and crape myrtles on the left (the market's booths in
//      market.js), the northbound roadway beyond it; angled parking, then a bike lane on the right. Both sides are built
//      front by front from the photos in palafox.js (the day school, the bank at Gregory, the church at Chase, the
//      federal courthouse; shops, the hotel and restaurants across).
//   C  Garden to Main: the old commercial street. One lane each way, parking on both sides (cleared for the parade), wide
//      brick walks, acorn lamps and crape myrtles; the fronts from the photos in palafox.js (the corner tower, the arched
//      block, the music hall, the cast-iron galleries, the old courthouse and the pink tower at Government); the park of
//      oaks on the left past Government.
//   D  Main St to the bay: the white bank on the corner, the oyster house, newer brick condos, lots, oaks; the bay ahead.
//   E  The loop round the plaza at the foot of Palafox: brick plaza, the explorer's statue in its ring of bollards, the
//      pier out into the bay.
//   F  S Jefferson St north beside the ship slip (a ship at the quay), then warehouses and brick hotels.
//   G  E Main St east: the corner, old frame houses, straight into the T (corner.js: the ride turns right onto the
//      parkway, E Main St goes on to the left).
//   H  Bayfront Pkwy: two-way past the old porch house, then divided, grasses, palmettos and oaks in the median, the
//      promenade, seawall and rip-rap on the bay side, the bluff of houses on the left; lawns and oaks at the park.
//   I  The bridge approach and the roundabout, then 17th Ave north: grass, the bayou on the right, Heinberg St, the
//      Graffiti Bridge (bridge.js), houses up East Hill to Cervantes.
import * as THREE from 'three';
import { W } from '../../state.js';
import { worldAt } from '../../world/track.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, TX, seg, withOffset, signMat } from '../12th-avenue/kit.js';
import { car } from '../12th-avenue/buildings.js';
import { liveOak, sabal, crape, magnolia, shrub, pine, backdrop } from '../12th-avenue/flora.js';
import { initFlora } from '../pensacola-beach/flora.js';
import { buildShip } from './ship.js';
import { sAt, stopAt, CORNER, BAYF, RING } from './route.js';
import { RH, flatMap, flatCol, vstrip, vwall, acorn, signals } from './street.js';
import { PARKED, SLOTS, PARKS, lay, sideStreet, yellow2, solid, dashed, bikeMarks, acorns, cobras, trees, benches, board, asph, railLine, along } from './streets.js';
import { front, frontS, shop, tower, civic, condo, warehouse, cottage, opening, awning, stack, walkProps } from './fronts.js';
import { free, liftAt, wet } from './base.js';
import { horseGeo } from './blocks.js';
import { palafoxA, palafoxC } from './palafox.js';
import { prepCorner, buildCorner, offMain, medW, westW, MAIN } from './corner.js';
import { prepRing, buildRing, clearRing, RB } from './ring.js';
import { BRIDGE, offBank } from './bridge.js';
import { prepHill, hillLots, buildEnd, wid, WIDE } from './hill.js';
const _v = new THREE.Vector3();

const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
const NAMES = ['PALAFOX BOOKS', 'THE CORNER CAFE', 'OYSTER BAR', 'GULF COAST GALLERY', 'VINTAGE & CO', 'BAYOU BARBER', 'SALT & PEPPER', 'THE TAVERN', 'BISTRO 41',
  'COASTAL COFFEE', 'THE CIGAR ROOM', 'FINE JEWELERS', 'SURF & SAND', 'THE SHOE BOX', 'PIZZA BY THE SLICE', 'TACO HOUSE', 'THE GREEN DOOR', 'PELICAN OUTFITTERS',
  'OLD TOWN DRUG', 'THE ART HOUSE', 'MOON PIE SWEETS', 'BRICK & MORTAR', 'THE HAT SHOP', 'HARBOR WINE', 'BLUE DOOR DELI', 'SEA SALT BOUTIQUE'];
let nameI = 0; const nextName = () => NAMES[nameI++ % NAMES.length];
const BRICKS = ['brk#9a4e3a', 'brk#8a4a3a', 'brk#a8583e', 'brk#7a4232', 'stucco#e8dcc0', 'stucco#f0e8d8', 'stucco#d8c8a8', 'stucco#e4d0b0', 'stucco#c8d0c8', 'brk#b06a4a'];
const AWNS = ['#1e4a3a', '#7a1e22', '#1e2a4a', '#2a2a2a', '#5a2a4a', '#3a5a2a', '#b85a1a', null, null];
let PAV = null;                                     // the brick pavers texture (paint.js), set by buildLayout
const BRICK = () => flatMap(PAV || TX.walk);

// A run of storefronts from k0 to k1 on side sd, front faces X m from the track, cut at side streets, each lot checked
// against the other legs of the route.
function storefronts(k0, k1, sd, X, XS, o = {}){
  let s = sAt(k0) + (o.start || .5); const s1 = sAt(k1);
  while (s < s1 - 4){
    const w = rr(o.wmin || 7, o.wmax || 13), sc = s + w / 2, xs = XS.find(x => Math.abs(sc - x.s) < x.hw + w / 2 + .5 && (!x.side || x.side === sd));
    if (xs){ s = xs.s + xs.hw + .6; continue; }
    if (sc + w / 2 > s1){ break; }
    const d = o.d || rr(14, 20), fl = o.fl ? o.fl() : pickA([2, 2, 3, 3, 3, 4]);
    if (!free(sc, sd * (X + d), o.pad ?? 4) || !free(sc, sd * (X + d * .4), o.pad ?? 4)){ s += w; continue; }
    frontS(sc, sd, X); const g = o.gallery ? o.gallery() : (rng() < .3 ? pickA([1, 1, 2]) : 0);
    shop(w - .15, d, fl, {mat:pickA(BRICKS), name:rng() < .8 ? nextName() : null, awn:g ? null : pickA(AWNS), gallery:g, arch:rng() < .4, gx:o.gx || 2.6, hang:rng() < .25 ? pickA(['OPEN', 'BAR', 'ANTIQUES', 'CAFE', 'BOOKS']) : null, shutter:rng() < .2 ? '#2a4a3a' : null, ...(o.shop || {})});
    s += w;
  }
}
// Rows of trees and roofs behind the frontage, sat on the ground field and kept clear of the other legs.
function backFill(k0, k1, sd, x0, x1, o = {}){
  for (let s = sAt(k0); s < sAt(k1); s += rr(o.step || 9, (o.step || 9) * 1.6)){
    const x = sd * rr(x0, x1); if (!free(s, x, o.pad ?? 10) || wet(stopAt(s), x) || (o.ok && !o.ok(s, x))) continue; const y = liftAt(s, x);
    if (rng() < (o.roofs ?? .45)){ fr(s, x, y, rr(-.3, .3)); const w = rr(8, 14), d = rr(9, 13), h = rr(3.4, o.hmax || 8); P('box', pickA(['#d9d3c2', '#c9c2ae', '#e8e4d8', 'brk#9a5040', 'stucco#e4d4b4', '#f2f0ea', '#c8d0d8']), 0, h / 2, 0, d, h, w); if (rng() < .6) P('cone4', pickA(['#4a4a4e', '#5a4a40', 'btile#a8503a', '#6a6e74']), 0, h + 1, 0, (d + .8) / 1.414, 2, (w + .8) / 1.414); else P('box', '#8f8c86', 0, h + .1, 0, d, .2, w); }
    else { fr(s, x, y); const r = rr(3, 6.5); P('spray', pickA(['#3d5530', '#36502c', '#455e34', '#4b6438']), 0, r * .9 + rr(1, 4), 0, r, r * .8, r, 0, rng() * 3, 0); P('trunk', '#4a4038', 0, 1.2, 0, .3, 2.4, .3); }
  }
}

// ================================================================ A: Wright to Garden, the boulevard
const MED = 37.2;                                  // the median's nose, just south of Wright's crosswalk
export const MEDTREES = [];                        // [s, x] of the median's trees (the market's tents keep clear of their trunks)
export const BLVD = {k0:MED, k1:64.6, medX0:RH + .25 + .3 + 1.7, medX1:RH + .25 + .3 + 1.7 + 15.5};   // the median's mulch, from the track
function stretchA(XS){
  const k0 = MED, k1 = 64.6, br = BRICK();
  // right: angled parking down to 45.2, then the bike lane; the curb steps in with a short return
  const R1 = lay(k0, 45.2, 1, [{t:'angle', w:5.6, fill:.75}, {t:'curb', w:.3}, {t:'walk', w:3.4, mat:br}], XS);
  const R2 = lay(45.2, k1, 1, [{t:'bike', w:1.8}, {t:'curb', w:.3}, {t:'walk', w:7.2, mat:br}], XS);
  fr(sAt(45.2), RH + 1.8); P('box', '#b9b6ac', 1.9, .075, 0, 3.8, .15, .3);
  vstrip(sAt(45.2) - .15, sAt(45.2) + .15, RH + 1.8, RH + 5.6, .14, br);
  // left: the median (gutter, curb, a walk along its edge, mulch under the trees), the far roadway, its curb and walk
  const L = lay(k0, k1, -1, [{t:'gutter', w:.25}, {t:'curb', w:.3}, {t:'walk', w:1.7}, {t:'mulch', w:15.5}, {t:'curb', w:.3}, {t:'lane', w:7.4}, {t:'curb', w:.3}, {t:'walk', w:3}], XS);
  // the median's nose: a rounded curb end
  fr(sAt(k0), -(RH + 9.5)); P('cyl', '#b9b6ac', 0, .075, 0, 8.6, .15, 1.6);
  // paint: the yellow edge by the median, lane dashes, the bike lane line, symbols
  solid(k0, k1, -RH + .2, XS, '#d8b23a'); dashed(k0, k1, 0, XS); solid(45.4, k1, RH - .1, XS); bikeMarks(45.6, k1, RH + .9, 55);
  solid(k0, k1, -(RH + 19.6), XS, '#d8b23a'); dashed(k0, k1, -(RH + 23.4), XS);
  // the median's trees, lamps and the statue plaza at its nose
  for (let s = sAt(k0) + 14; s < sAt(k1) - 6; s += rr(11, 15)){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 6)) continue; const x1 = -rr(9.5, 12.5); liveOak(s, x1, rr(1.1, 1.35), .5, 0); MEDTREES.push([s, x1]); if (rng() < .7){ const s2 = s + rr(4, 7), x2 = -rr(16, 19.5); liveOak(s2, x2, rr(1.0, 1.3), .5, 0); MEDTREES.push([s2, x2]); } }
  for (let s = sAt(k0) + 9; s < sAt(k1) - 4; s += rr(9, 13)){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 3)) continue; crape(s, -(RH + 2.9)); MEDTREES.push([s, -(RH + 2.9)]); }
  acorns(k0, k1, -(RH + 1.3), XS, 18); acorns(k0, k1, RH + 1.4 + (5.6 * 0), XS, 26);
  statuePlaza();
  // both sides front by front from the photos (palafox.js): the school, offices, the bank at Gregory, lots, shops, the
  // church at Chase, the rectory and the federal courthouse on the right; shops, lots, the hotel and restaurants across
  const XR = k => k < 45.2 ? R1(k) : R2(k);
  palafoxA(XR, k => L(k) + .4);
  backFill(k0, k1, 1, XR(50) + 46, XR(50) + 80); backFill(k0, k1, -1, L(50) + 26, L(50) + 60);   // behind the deepest fronts
  trees(46, k1, XR(50) - 5.6, XS, 'crape', 14, {grate:true});
  return {R:k => k < 45.2 ? R1(k) : R2(k), L};
}
// The bronze rider on the rearing horse, on a granite pedestal in a round brick plaza at the median's nose.
function statuePlaza(){
  horseGeo(); const sp = sAt(MED + .55); fr(sp, -(RH + 9.6), .12);
  P('cyl', '#cfc8b8', 0, .06, 0, 4.4, .12, 4.4); P('cyl', '#9a5a44', 0, .05, 0, 4.7, .1, 4.7);
  P('box', 'rough#8e8a84', 0, .9, 0, 3.4, 1.6, 2.2); P('box', 'smooth#a8a49c', 0, 2.2, 0, 3, 1, 1.8); P('box', 'smooth#b0aca4', 0, 2.8, 0, 3.3, .2, 2.1);
  P('dtHorse', '#4a3a2c', 0, 2.9, 0, 1, 1, 1, 0, Math.PI / 2 + .3, 0);
  for (const [x, z] of [[-3.4, 3], [3.4, -3], [-3.6, -2.6]]) P('box', '#3a2a22', x, .5, z, .5, .1, 1.8, 0, Math.atan2(x, z), 0);
}

// ================================================================ B + C: Garden St to Main St
export const CORE = {k0:64.6, k1:102.3};
function stretchC(XS){
  const k0 = 63.4, k1 = 102.3, br = BRICK();
  // One lane each way (Adam, after playing it: "much narrower... one lane in either direction", as in the photos): the
  // oncoming lane is the left half of the ride's roadway, where the floats come up the street at the rider (parade.js).
  // Parade day: the parking on both sides is cleared for the crowd behind the barricades.
  const R = lay(k0, k1, 1, [{t:'park', w:2.6, fill:0}, {t:'curb', w:.3}, {t:'walk', w:4.8, mat:br}], XS);
  const L = lay(k0, k1, -1, [{t:'park', w:2.6, fill:0}, {t:'curb', w:.3}, {t:'walk', w:4.8, mat:br}], XS);
  yellow2(64.6, k1, 0, XS); solid(k0, k1, RH - .1, XS); solid(64.6, k1, -RH + .1, XS);
  acorns(k0, k1, RH + 2.9 + .9, XS, 20); acorns(k0, k1, -(RH + 2.9 + .9), XS, 20);
  trees(k0, 89, RH + 2.9 + 2.4, XS, 'crape', 16, {grate:true}); trees(k0, 89, -(RH + 2.9 + 2.4), XS, 'crape', 16, {grate:true});
  const XR = R(80), XL = L(80);
  // both sides front by front from the photos (palafox.js), and the park (Plaza Ferdinand) on the left past Government
  palafoxC(k => R(k), k => L(k));
  park(90.3, 98.1, -1, XL - 4.8, XS);
  backFill(k0, k1, 1, XR + 37, XR + 64, {hmax:12}); backFill(k0, 90, -1, XL + 28, XL + 50, {hmax:12, pad:12});
  return {R, L};
}
// A park of big live oaks with paths and a fountain (Government St to Intendencia, left side).
function park(ka, kb, sd, X0, XS){
  let a = sAt(ka), b = sAt(kb); const M = {grass:flatMap(TX.grass)};
  for (const x of XS) if (!x.side || x.side === sd){ const c0 = x.s - x.hw - 2.8, c1 = x.s + x.hw + 2.8; if (c1 > a && c0 < a) a = c1; if (c0 < b && c1 > b) b = c0; }   // no grass in a side street
  vstrip(a, b, sd * X0, sd * (X0 + 46), .1, M.grass, 'm', 'm', 4, 3);
  const mid = (a + b) / 2; fr(mid, sd * (X0 + 20)); P('cyl', '#cfc8b8', 0, .12, 0, 6, .14, 6); P('cyl', '#b8b2a4', 0, .4, 0, 3.4, .6, 3.4); P('cyl', '#6a9ab0', 0, .62, 0, 3.1, .05, 3.1); P('cyl', '#c8c2b4', 0, 1.2, 0, .5, 1.6, .5); P('cyl', '#c8c2b4', 0, 2.05, 0, 1.3, .14, 1.3);
  for (const [za, zb, xa, xb] of [[a, b, X0 + 19, X0 + 21]]) vstrip(za, zb, sd * xa, sd * xb, .12, BRICK(), 'm', 'm', 4);
  vstrip(mid - 1.1, mid + 1.1, sd * X0, sd * (X0 + 40), .12, BRICK(), 'm', 'm', 4);
  for (let s = a + 6; s < b - 4; s += rr(12, 16)) for (const x of [X0 + rr(6, 11), X0 + rr(28, 36)]) if (free(s, sd * x, 6)) liveOak(s, sd * x, rr(1.2, 1.5), .55, 0);
  for (let s = a + 4; s < b; s += 16){ fr(s, sd * (X0 + 1.2)); acorn(); }
  for (let s = a + 3; s < b - 2; s += 10){ fr(s, sd * (X0 + .6), 0, sd > 0 ? Math.PI : 0); P('box', 'iron', 0, .55, 0, .04, 1.1, 9.6); }
}
// ================================================================ D: Main St to the bay
function stretchD(XS){
  const k0 = 102.3, k1 = 137, br = BRICK();
  const R = lay(k0, k1, 1, [{t:'park', w:2.6, fill:.55}, {t:'curb', w:.3}, {t:'walk', w:4.4, mat:br}], XS);
  const L = lay(k0, k1, -1, [{t:'lane', w:4.0}, {t:'park', w:2.6, fill:.6}, {t:'curb', w:.3}, {t:'walk', w:4.0, mat:br}], XS);
  yellow2(k0, k1, -RH - .05, XS); solid(k0, k1, RH - .1, XS);
  acorns(k0, k1, RH + 2.6 + 1.0, XS, 22); acorns(k0, k1, -(RH + 6.6 + 1.0), XS, 22);
  trees(k0, k1, RH + 2.6 + 2.6, XS, 'crape', 15, {grate:true}); trees(104, k1, -(RH + 6.9 + 2.4), XS, 'oak', 19, {free:3});
  const XR = R(120), XL = L(120);
  // Main St corners: the white bank (left) and the oyster house under its palms (right)
  front(104.2, -1, XL + 2); civic(22, 20, 8, {mat:'smooth#f2f0ea', cols:4, name:'BANK OF THE BAY', pediment:true});
  front(104.4, 1, XR + 3); shop(18, 14, 1, {mat:'#8a6a4a', fh:4.4, name:'OYSTER HOUSE', signBg:'#f2ece0', signFg:'#1e3a4a', awn:'#1e3a4a'}); P('gable', '#6a5a4a', 7, 4.6, 0, 15, 2.4, 19);
  for (const dz of [-6, 6]){ frontS(sAt(104.4) + dz, 1, XR + 1); P('trunk', '#7d7262', 0, 3, 0, .3, 6, .3); P('frond', '#4a6a2a', 0, 6.2, 0, 2.6, 1, 2.6); }
  // condos and lots down to the bay
  for (const [k, sd, w, fl, m] of [[109.8, 1, 30, 4, 'brk#a85a42'], [115.6, -1, 34, 5, 'brk#9a4a34'], [113.4, 1, 26, 3, 'stucco#e4d8c4'], [123.4, -1, 30, 5, 'brk#b06a4a'], [126.2, 1, 28, 4, 'brk#a8583e'], [131.4, -1, 34, 5, 'brk#9a4e3a']]){
    const X = sd > 0 ? XR : XL; if (!free(sAt(k), sd * (X + 12), 3)) continue; front(k, sd, X + .4); condo(w, 16, fl, {mat:m, name:rng() < .6 ? pickA(['THE ANCHORAGE', 'HARBOR WALK', 'PALAFOX LANDING', 'BAYSIDE LOFTS', 'THE WHARF']) : null, awn:pickA(['#1e3a4a', '#2a4a3a', null])});
  }
  // a surface lot with crape myrtles (right, 118 to 121)
  vstrip(sAt(117.4), sAt(120.4), XR, XR + 30, .12, asph(), 'm', 'm', 4);
  for (let s = sAt(117.6); s < sAt(120.2); s += 2.7){ fr(s, XR + 8); P('box', '#e8e6dc', 0, .135, 0, 5.2, .012, .1); if (rng() < .6) car(0, 0, -Math.PI / 2); }
  backFill(k0, k1, 1, XR + 24, XR + 60, {hmax:14}); backFill(k0, 128, -1, XL + 22, XL + 32, {hmax:10, pad:16});
  return {R, L};
}

// ================================================================ E: round the plaza at the foot of Palafox
export const PLAZA = {k0:137, k1:147, statue:139.6, pier:140.6};
function stretchE(XS){
  const k0 = 137, k1 = 147.2, br = BRICK();
  const R = lay(k0, k1, 1, [{t:'curb', w:.3}, {t:'walk', w:26, mat:br}, {t:'seawall', w:.8}], XS, {nocut:true});
  const L = lay(k0, k1, -1, [{t:'curb', w:.3}, {t:'walk', w:2.4, mat:br}, {t:'grass', w:5}], XS, {nocut:true});
  yellow2(k0, k1, -RH - .05, []);
  // the explorer's statue in its ring of bollards and the historical marker
  fr(sAt(PLAZA.statue), RH + 11, .14); P('cyl', '#d8d2c4', 0, .12, 0, 5.2, .24, 5.2); P('cyl', '#9a5a44', 0, .14, 0, 4.4, .06, 4.4);
  for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; P('cyl', '#1a1a1a', Math.cos(a) * 5.6, .45, Math.sin(a) * 5.6, .12, .9, .12); P('sph', '#1a1a1a', Math.cos(a) * 5.6, .92, Math.sin(a) * 5.6, .14, .14, .14); }
  P('box', 'rough#8e8a84', 0, 1.1, 0, 1.6, 2, 1.6); P('box', 'smooth#a8a49c', 0, 2.2, 0, 1.9, .2, 1.9);
  explorer();
  fr(sAt(PLAZA.statue) - 6, RH + 4.2, .14); P('cyl', '#2a2a2a', 0, .7, 0, .06, 1.4, .06); P('box', '#2a2a2a', 0, 1.6, 0, .05, .7, 1.0); P('box', board('marker', 'HISTORIC SITE', '#2a2a2a', '#e8d8a8', 'bold 22px Georgia, serif'), -.03, 1.6, 0, .02, .6, .92);
  // lamps, palms and benches round the plaza, the bay rail along its seawall
  for (let k = k0; k < k1; k += .7){ fr(sAt(k), RH + 1.6); acorn(); }
  // one black rail along the whole seawall, open only where the pier meets it, round the corner and on up the slip
  const wpl = RH + .3 + 26 + .4, sc = sAt(k1) - .35, gate = worldAt(sAt(PLAZA.pier), wpl, 0, new THREE.Vector3());
  const run = along(137.6, k1, wpl, .25).filter(([s]) => s < sc); run.push([sc, wpl]);
  const near = ([s, x]) => worldAt(s, x, 0, _v).distanceTo(gate) < 2.4;
  railLine(run.slice(0, run.findIndex(near))); railLine(run.slice(run.length - [...run].reverse().findIndex(near)));
  for (const k of [138.2, 141.4]) sabal(sAt(k), RH + 20, 0);           // none past the pier: from the loop they stood against the ship's hull
  for (const k of [138.8, 142.4, 145]) sabal(sAt(k), -(RH + 5.4), 0);
  pier(sAt(PLAZA.pier), RH + .3 + 26 + .8);
  return {R, L};
}
// The explorer on top of the pedestal: a bronze figure in a helmet with a sword and a banner staff (generic).
function explorer(){
  P('cyl', '#5a4a38', 0, 3.25, 0, .5, 2, .38); P('sph', '#5a4a38', 0, 4.55, 0, .26, .3, .26); P('cone', '#5a4a38', 0, 4.95, 0, .3, .35, .3);
  for (const sx of [-1, 1]) P('cyl', '#5a4a38', sx * .2, 2.65, 0, .14, 1.3, .14); P('cyl', '#5a4a38', .55, 3.9, 0, .1, 1.1, .1, 0, 0, -.4);
  P('cyl', '#4a3a2a', -.6, 4.2, 0, .04, 4.2, .04); P('box', '#5a4a38', -.6, 5.6, -.5, .04, .8, 1.0);
}
// The pier: concrete deck on piles out into the bay, rails, lamps and a pavilion at the end.
function pier(s, x0){
  const L = 120; fr(s, x0, 0, -Math.PI / 2); // local -z now points out across the plaza, away from the road
  P('box', '#cfcabe', 0, .1, -L / 2, 4.2, .3, L); for (let z = 0; z < L; z += 6) for (const sx of [-1.8, 1.8]) P('cyl', '#9a968c', sx, -1.2, -z, .22, 2.6, .22);
  // rails the whole way round: both sides of the deck, then round the end platform, open only to the deck
  const run = (xa, za, xb, zb) => { const len = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(len / 1.6)), ry = Math.atan2(xb - xa, zb - za);
    for (let i = 0; i < n; i++){ const u = (i + .5) / n, x = xa + (xb - xa) * u, z = za + (zb - za) * u;
      P('box', 'iron', x, .25 + .5, z, .04, 1.0, len / n, 0, ry, 0); P('box', '#18191b', x, 1.25, z, .06, .06, len / n + .02, 0, ry, 0);
      if (i % 2 === 0) for (const e of [0, 1]){ if (e && i < n - 1) continue; const v = (i + e) / n; P('box', '#18191b', xa + (xb - xa) * v, .78, za + (zb - za) * v, .08, 1.08, .08); P('sph', '#18191b', xa + (xb - xa) * v, 1.35, za + (zb - za) * v, .07, .07, .07); } } };
  for (const sx of [-2.05, 2.05]) run(sx, -.4, sx, -L);
  run(-2.05, -L, -5.9, -L); run(-5.9, -L, -5.9, -L - 9.9); run(-5.9, -L - 9.9, 5.9, -L - 9.9); run(5.9, -L - 9.9, 5.9, -L); run(5.9, -L, 2.05, -L);
  for (let z = 6; z < L; z += 18){ P('cyl', '#1a1a1a', 1.9, 2, -z, .06, 4, .06); P('sph', 'globe', 1.9, 4.2, -z, .16, .24, .16); }
  P('box', '#cfcabe', 0, .1, -L - 5, 12, .3, 10); P('cone4', '#4a6a7a', 0, 5.2, -L - 5, 6.4, 1.6, 5); for (const [a, b] of [[-5, -1], [5, -1], [-5, -9], [5, -9]]) P('cyl', '#f2f0ea', a, 2.3, -L + b, .14, 4.4, .14);
}

// ================================================================ F: S Jefferson St beside the ship slip
function stretchF(XS){
  const k0 = 147.2, k1 = 181.6;
  const R1 = lay(k0, 165.5, 1, [{t:'curb', w:.3}, {t:'walk', w:4.4}, {t:'seawall', w:.7}], XS);
  const R2 = lay(165.5, k1, 1, [{t:'park', w:2.4, fill:.55}, {t:'curb', w:.3}, {t:'walk', w:3}], XS);
  const L = lay(k0, k1, -1, [{t:'lane', w:3.6}, {t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:3.5}], XS);
  yellow2(k0, k1, -RH - .05, XS); solid(k0, k1, RH - .1, XS);
  // the slip's rail and lamps, the ship at the quay across the water
  // the plaza's seawall turns the corner here (a wall face down to the water and its rail), then the slip's rail runs on
  const wsl = RH + .3 + 4.4 + .35, wpl = RH + .3 + 26 + .4, sc = sAt(k0);
  fr(sc + .35, (wsl + wpl) / 2); P('box', '#b4ae9e', 0, -.7, 0, wpl - wsl + .7, 1.8, .7); P('box', '#c6c0b0', 0, .2, 0, wpl - wsl + .7, .04, .9);
  railLine([[sc - .35, wpl], [sc - .35, wsl]]); railLine([[sc - .35, wsl], ...along(k0, 165.4, wsl, 1.2)]);
  acorns(k0, 165.3, RH + 1.2, XS, 20); acorns(165.5, k1, RH + 2.4 + 1.2, XS, 22);
  buildShip(sAt(146), sAt(158.5), RH + 50);
  // the far side of the slip: the port's long tan sheds on the pier
  for (const [k, w] of [[149.6, 64], [157.4, 70], [163.6, 52]]){ frontS(sAt(k), 1, RH + 104); warehouse(w, 30, 10, {mat:'#d6c6a4', gable:true, roofCol:'#9a8c76', name:k < 152 ? 'PORT WAREHOUSE' : null}); }
  // right, past the slip: the brick hotel and a parking deck
  front(171, 1, R2(171) + .4); condo(30, 18, 5, {mat:'brk#a85a42', name:'HARBOR INN', allBalc:false});
  front(178.2, 1, R2(178) + .4); condo(26, 18, 6, {mat:'brk#8a4232', name:'THE HOTEL', allBalc:false});
  // left: palms, low warehouses and lots, the brick office at Cedar
  const XL = L(160);
  for (const [k, w, h, n] of [[151.5, 26, 7, 'MARINE SUPPLY'], [163.5, 30, 8, null], [174.2, 22, 10, 'CEDAR STREET LOFTS']]){ if (!free(sAt(k), -(XL + 10), 2)) continue; front(k, -1, XL + .4); warehouse(w, 14, h, {name:n, arch:k > 170}); }
  trees(k0, k1, -(RH + 3.9 + 2.6 + 1.6), XS, 'palm', 17, {free:2});
  backFill(k0, k1, 1, R2(170) + 24, R2(170) + 60, {pad:10});
  return {R:k => k < 165.5 ? R1(k) : R2(k), L};
}
// ================================================================ G: E Main St, east to the fork
function stretchG(XS){
  const k0 = 183.6, k1 = stopAt(MAIN.sA0), kx = stopAt(MAIN.sA0 - 3.4);   // to where the turn starts: the right side runs on round it (stretch H), the left side's corner is corner.js's; kx: the crosswalk
  const R = lay(k0, k1, 1, [{t:'bike', w:1.4}, {t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:k => 5 - 2.5 * sm(194.4, 195.8, k)}], XS);
  const L = lay(k0, k1, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'walk', w:2.6}, {t:'grass', w:4}], XS);
  // the corner itself (181.6 to 183.6): just walks and curbs, narrow on the inside of the turn
  lay(181.6, k0, 1, [{t:'curb', w:.3}, {t:'walk', w:2.4}], XS, {nocut:true}); lay(181.6, k0, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'walk', w:2.6}, {t:'grass', w:3}], XS, {nocut:true});
  yellow2(181.6, kx, -RH - .05, XS); solid(k0, stopAt(MAIN.sA0 - 5.2), RH - .1, XS);
  cobras(k0, stopAt(MAIN.sA0 - 46), RH + 1.4 + .3 + 2.6, XS, 1, 34);
  // a white block on the corner, frame houses, the I-110 sign
  front(184.6, -1, L(185) + .4); shop(14, 16, 2, {mat:'stucco#f2f0ea', name:'CENTER', fh:4.4, awn:null});
  front(185.6, 1, R(186) + .4); warehouse(18, 14, 7, {mat:'brk#9a4e3a', arch:true});
  for (const [k, sd] of [[188.4, -1], [190.2, -1], [189.4, 1], [192, -1], [193.6, 1]]){ const X = sd > 0 ? R(k) : L(k); if (free(sAt(k), sd * (X + 12), 2)){ front(k, sd, X + 3); cottage(rr(8, 10), rr(10, 12)); } }
  fr(sAt(189.8), RH + 1.5 + .3); P('cyl', '#8a8e92', 0, 1.4, 0, .05, 2.8, .05); P('box', board('i110', 'TO I-110', '#1e4a8a', '#ffffff', 'bold 26px Arial, sans-serif'), 0, 2.8, .05, 1.1, .5, .04);
  for (let s = sAt(k0) + 6; s < MAIN.sA0 - 22; s += rr(16, 24)){ const x = -(L(190) + rr(2, 6)); if (free(s, x, 2) && offMain(s, x, 3)) liveOak(s, x, rr(.9, 1.2), .5, 0); }
  backFill(k0, 195, 1, R(190) + 18, R(190) + 50); backFill(k0, k1, -1, L(190) + 18, L(190) + 50, {ok:(s, x) => offMain(s, x, 6)});
  return {R, L};
}
// The two-story wood house with porches all round both floors and a hip roof with a chimney (Tarragona St corner).
function porchHouse(){
  const w = 20, d = 14, h = 7.4; stack('siding#e8dcc0', d / 2, .6, 0, d, h, w, 3.7); P('box', '#7a7066', d / 2, .3, 0, d + .2, .6, w + .2);
  P('cone4', '#6a5a4a', d / 2, h + 2.1, 0, (d + 4) / 1.414, 3, (w + 4) / 1.414); P('box', '#8a4a3a', d / 2 + 2, h + 3.6, 3, .8, 2.4, .8);
  for (const f of [0, 1]){ const y = .6 + f * 3.7; P('box', '#d8d0c0', -1.4, y + .05, 0, 2.8, .14, w + 2); P('box', 'picket', -2.7, y + .55, 0, .04, .8, w + 1.8); for (let i = 0; i < 8; i++) P('box', '#f2f0ea', -2.7, y + 1.8, -w / 2 - .8 + i * (w + 1.6) / 7, .16, 3.6, .16); }
  for (const f of [0, 1]) for (let i = 0; i < 5; i++) opening(1.4 + f * 3.7, -w / 2 + 2 + i * 4, 1.0, 1.9, {trim:'#f4f2ee', shutter:'#3a4a3a'});
  P('box', '#e0d8c8', -1.4, 8.1, 0, 3.2, .12, w + 2.4, 0, 0, .1);
}

// ================================================================ H: Bayfront Pkwy
// From the T (corner.js) the parkway is two-way with a double yellow past the old porch house on the right, its median
// opens from BAYF.med0 to med1 (the westbound side grows to two lanes), and the bay comes up on the right at BAYF.bay.
export const BAY = {k0:BAYF.bay, k1:RING.k0};
function stretchH(XS){
  const k0 = stopAt(MAIN.sA0), kT = stopAt(MAIN.sA1), k1 = RING.k1, kb = BAYF.bay, m0 = BAYF.med0, m1 = BAYF.med1, kc = stopAt(RB.sCut), sc = RB.sCut;   // the right side runs on round the ring; the left stops at the cut (ring.js)
  // the right side: round the inside of the turn just the bike lane, curb and walk (the corner's lawn is corner.js's), then
  // dry land (the porch house's lawn), then the bay side: bike lane, curb, walk, the park's lawn, the promenade, grass, the
  // seawall (the lawn is wider at the park past the T and at Bartram Park)
  const park = k => 30 * (1 - sm(214, 217, k)) + 9 * sm(252, 254, k) * (1 - sm(266, 268, k)) + .4;
  const R1 = lay(k0, kb, 1, [{t:'bike', w:k => 1.4 + .2 * sm(kT + .2, kb, k)}, {t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:k => 34.5 * sm(kT + .05, kT + 1.6, k)}], XS, {nocut:true});
  const R2 = lay(kb, k1, 1, [{t:'bike', w:k => 1.6 * (1 - sm(295.3, 296.8, k))}, {t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:park}, {t:'walk', w:3.6, mat:flatCol('#d4cfc2')}, {t:'grass', w:1.8}, {t:'seawall', w:.7}], XS);   // the bike lane ends into the ring
  const R = k => k < kb ? R1(k) : R2(k);
  // the left side: the westbound lane from the T's far side, then the median, the westbound roadway, the bluff
  const kA = MAIN.kA;
  const L1 = lay(kA, m0, -1, [{t:'lane', w:westW}, {t:'curb', w:.3}, {t:'grass', w:2.2}, {t:'walk', w:1.8}, {t:'grass', w:5}], XS, {nocut:true});
  const L2 = lay(m0, kc, -1, [{t:'gutter', w:.3}, {t:'curb', w:.3}, {t:'sand', w:medW}, {t:'curb', w:.3, face:'out'}, {t:'lane', w:westW}, {t:'curb', w:.3}, {t:'grass', w:2.2}, {t:'walk', w:1.8}, {t:'grass', w:5}], XS);
  const L = k => k < m0 ? L1(k) : L2(k);
  fr(sAt(m0), -(RH + .45)); P('cyl', '#b9b6ac', 0, .075, 0, .45, .15, .45);                // the median's nose
  const kX = stopAt(MAIN.sA1 + 4.4);                  // past the crosswalk across the parkway
  yellow2(kX, m0 - .05, -RH - .05, XS); solid(m0, stopAt(RB.sSp), -RH + .2, XS, '#d8b23a'); dashed(m0 + .4, RING.k0 - .6, 0, XS); solid(kX, 295.3, RH - .1, XS); bikeMarks(kb, 295, RH + .8, 90);
  const medX = k => RH + .6 + medW(k) / 2;
  // the old two-story porch house on the right just past the T (photos 197 to 200), on its lawn by the walk
  front(198.4, 1, RH + 1.4 + .3 + 2.4 + 3.2); porchHouse();
  // a path from the walk out to the promenade where the bay begins
  fr(sAt(kb) - 1.2, (RH + 6.6 + 38) / 2); P('box', '#d4cfc2', 0, .12, 0, 38 - RH - 6.6, .06, 2.2);
  // rip-rap below the seawall: big pale rocks tumbling to the water
  for (let s = sAt(kb) + 1; s < sAt(k1); s += rr(1.2, 2)){ const x = R(stopAt(s)) + rr(.2, 2.4); fr(s, x, -rr(.2, 1.1), rng() * 6); P('ico', pickA(['#b8b0a0', '#a8a294', '#c8c0b0', '#9a9488']), 0, 0, 0, rr(.6, 1.2), rr(.4, .8), rr(.6, 1.1), rng(), rng() * 3, 0); }
  // promenade lamps and benches; tall cobra heads on the median
  for (let s = sAt(kb) + 8; s < sAt(k1); s += 26){ const x = R(stopAt(s)) - 1.8 - 2.6; fr(s, x); acorn(0, 0, 4); }
  for (let s = sAt(kb) + 20; s < sAt(k1); s += 55){ const x = R(stopAt(s)) - 1.8 - 1.2; fr(s, x, 0, -Math.PI / 2); for (const z of [-.7, .7]) P('box', '#18191b', 0, .22, z, .5, .44, .06); for (let i = 0; i < 3; i++) P('box', '#3a2e24', -.1 + i * .14, .46, 0, .12, .04, 1.7); }
  for (let s = sAt(m1) + 12; s < sc - 6; s += 40){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 4)) continue; const x = -medX(stopAt(s)); fr(s, x); P('cyl', '#9a9ea2', 0, 5, 0, .12, 10, .12); for (const d of [-1, 1]){ P('cyl', '#9a9ea2', d * 1.3, 9.75, 0, .06, 2.7, .06, 0, 0, d * (Math.PI / 2 - .2)); P('box', '#a8acb0', d * 2.6, 10.02, 0, .85, .2, .4); P('box', 'globe', d * 2.6, 9.9, 0, .55, .03, .26); } }
  // the median's planting: ornamental grasses and palmettos (photo 202), sabal palms and oaks where it is wider
  initFlora();
  for (let s = sAt(m0) + 4; s < sc - .5; s += rr(1.3, 2.4)){
    if (XS.some(x => Math.abs(s - x.s) < x.hw + 3)) continue; const k = stopAt(s), w = medW(k); if (w < 1.6) continue; fr(s, -(RH + .6 + rr(.6, w - .6)), .08, rng() * 6);
    if (rng() < .78) P('tuft', pickA(['#8a9a5a', '#a0a468', '#7c8e50', '#b0a874', '#94a060', '#a89a66']), 0, 0, 0, rr(1.5, 2.3), rr(1, 1.5), rr(1.5, 2.3));
    else P('blob', pickA(['#3c5a2c', '#46622f', '#52683a']), 0, .3, 0, rr(.6, 1), rr(.35, .55), rr(.6, 1), 0, rng() * 3, 0);
  }
  for (let s = sAt(m1) + 8; s < sc - 6; s += rr(22, 34)){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 6)) continue; const k = stopAt(s); if (!clearRing(s, -medX(k), 2)) continue; if (rng() < .5) sabal(s, -medX(k), 0); else liveOak(s, -medX(k), rr(.7, .95), .4, 0); }
  // the park lawn: big oaks, a white event tent (stops 200 to 215)
  for (const [k, x] of [[201.6, 20], [205.2, 22], [209.5, 14], [212.6, 25]]) liveOak(sAt(k), RH + x, rr(1.3, 1.6), .6, 0);
  fr(sAt(206.4), RH + 30); P('box', '#f4f4f0', 0, 2.2, 0, 10, .1, 14); P('cone4', '#f4f4f0', 0, 3.4, 0, 7.4, 2.4, 10.2); for (const [a, b] of [[-5, -7], [5, -7], [-5, 7], [5, 7], [0, -7], [0, 7]]) P('cyl', '#d8d8d4', a, 1.1, b, .06, 2.2, .06);
  // the left side past the T: a house and the old brick-and-shingle building (photos 199, 202), then houses and oaks up the
  // bluff, backfill (all clear of E Main St going on to the left and the lots across the top of the T)
  for (const [k, w, dep, o] of [[199.6, 10, 11, {roof:'gable', wall:'#5a6068'}], [201.9, 16, 10, {roof:'hip', wall:'#8a5a40', h:3}]]){ const x = L(k) + 1.5; if (!offMain(sAt(k), -(x + dep), 1) || !offMain(sAt(k), -x, 1)) continue; front(k, -1, x); cottage(w, dep, {...o, y0:.6}); }
  for (let s = sAt(m1) + 2; s < sc; s += rr(16, 26)){
    const k = stopAt(s), x = -(L(k) + rr(4, 10)); if (!free(s, x, 6) || !offMain(s, x, 8) || !clearRing(s, x, 14) || !clearRing(s, x - 12, 14)) continue; const y = liftAt(s, x);
    if (rng() < .55){ fr(s, x - 6, y, Math.PI + rr(-.15, .15)); cottage(rr(9, 13), rr(10, 13), {y0:.9, h:rng() < .3 ? 6.6 : 3.4}); }
    else { fr(s, x, y); liveOak(s, x, rr(1, 1.4), .5, 0); }
  }
  backFill(kA + 1, RING.k0 + 2, -1, 44, 110, {roofs:.5, pad:12, step:8, ok:(s, x) => offMain(s, x, 8) && clearRing(s, x, 12)});
  return {R, L};
}

// ================================================================ I: the approach, the roundabout, 17th Ave to Cervantes
export const HILL = {k0:RING.k1, bridge:317.9, k1:336};
function stretchI(XS){
  const k0 = RING.k1, kN = stopAt(RB.sN), k1 = 336; prepHill();
  // out of the roundabout (ring.js) north up 17th Ave beside the bayou: on the right the walk at the curb, the lawn with
  // its trees, the promenade and the seawall (Bayfront's, carried on round the ring); on the left, from where 17th Ave's
  // own left side starts clear of the ring, the southbound lane, curb, grass, walk
  const R1 = lay(k0, 312, 1, [{t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:k => .4 + 16 * sm(301, 304, k)}, {t:'walk', w:3.6, mat:flatCol('#d4cfc2')}, {t:'grass', w:1.8}, {t:'seawall', w:.7}], XS);
  // the southbound lane on the left narrows away past the crosswalk at 311 (photos 309 to 312): from there 17th Ave is one
  // lane each way, the double yellow on the track's center line
  const TAPER = k => 1 - sm(309.4, 311.6, k);
  const L1 = lay(kN, 312, -1, [{t:'lane', w:k => 3.8 * TAPER(k)}, {t:'curb', w:.3}, {t:'grass', w:2.4}, {t:'walk', w:1.5}, {t:'grass', w:k => 7.8 - 1.8 * sm(309, 312, k)}], XS);
  // 17th Ave: grass strips and walks, then the yards. Through the Graffiti Bridge's embankment (bridge.js) the banks come
  // down to the left curb and to the back of the right walk, which runs on under the bridge (photos 316 to 318), so the
  // bands stop where the banks' ground takes over (it reaches farther south on the left: the rail line is skewed)
  const kE = 338.8, sb = sAt(BRIDGE.k);                // kE: the end of the built track, 34 m past Cervantes
  const tk = Math.tan(BRIDGE.skew), kl0 = stopAt(sb - 11.5 - 14.6 * tk), kl1 = stopAt(sb + 11.5 - 4.7 * tk), kr0 = stopAt(sb - 11.5 + 7 * tk), kr1 = stopAt(sb + 11.5 + 13 * tk);
  const LB = [{t:'curb', w:.3}, {t:'grass', w:2.4}, {t:'walk', w:1.5}, {t:'grass', w:6}], RB2 = [{t:'curb', w:.3}, {t:'grass', w:.8}, {t:'walk', w:1.5}, {t:'grass', w:6}];
  // and before Cervantes (hill.js) a painted median and the southbound lane open up on the left: two lanes north to the light
  const L2 = lay(312, kl0, -1, LB, XS); lay(kl0, kl1, -1, LB.slice(0, 1), XS); const L3 = lay(kl1, kE, -1, [{t:'lane', w:k => WIDE.med * wid(k)}, {t:'lane', w:k => WIDE.lane * wid(k)}, ...LB], XS);
  const R2 = lay(312, kr0, 1, RB2, XS); lay(kr0, kr1, 1, RB2.slice(0, 3), XS); lay(kr1, kE, 1, RB2, XS);
  solid(k0 - .4, kN, -RH + .2, XS, '#d8b23a'); yellow2(kN, kE, k => -(RH + .05) * (TAPER(k) + wid(k)), XS); dashed(k0 + .5, 309, 0, XS); solid(k0, kE, RH - .1, XS);   // two lanes north out of the ring, along the splitter
  yellow2(stopAt(sAt(336) - 72), kE, k => -(RH + WIDE.med + .05) * wid(k), XS);                                                                    // the median's far side
  cobras(k0 + .2, stopAt(sb - 18), k => k < 312 ? RH + 3.7 : RH + 2.2, XS, 1, 38); cobras(kN, stopAt(sb - 22), k => -(RH + 3.8 * TAPER(k) + 2.3), XS, -1, 38);
  // the lawn by the bayou (photos 301 to 305): young oaks and palms, the pedestrian crossing sign
  for (const [k, x, t] of [[301.6, 11, 'oak'], [302.8, 15, 'palm'], [303.9, 9, 'oak'], [305.2, 13, 'oak'], [306.6, 17, 'palm'], [308.4, 10, 'oak']]){ if (t === 'oak') liveOak(sAt(k), RH + x, rr(.55, .8), .45, 0); else sabal(sAt(k), RH + x, 0); }
  const ped = signMat('dtPed', 64, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 4); g.fillStyle = '#111'; g.beginPath(); g.arc(1, -14, 4.5, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -8); g.lineTo(-1, 5); g.lineTo(-8, 17); g.moveTo(-1, 5); g.lineTo(7, 16); g.moveTo(0, -5); g.lineTo(-8, 2); g.moveTo(0, -5); g.lineTo(8, 1); g.stroke(); });
  fr(sAt(301.3), RH + 3.2); P('cyl', '#8a8e92', 0, 1.3, 0, .04, 2.6, .04); P('box', ped, 0, 2.45, .03, .62, .62, .03, 0, 0, Math.PI / 4);
  // wood poles and wires up the hill on the left
  for (let s = sAt(319.5); s < sAt(k1) - 4; s += 34){ const x = -(L3(stopAt(s)) - 4.5); if (XS.some(x => Math.abs(s - x.s) < x.hw + 3) || !offBank(s, x, 3)) continue; fr(s, x); P('taper', '#6a5a46', 0, 5.5, 0, .17, 11, .17); P('box', '#5e4e3a', 0, 10.4, 0, 2.4, .12, .12); for (const z of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', z, 10.55, 0, .05, .18, .05); }
  // the houses up East Hill, lot by lot from the photos (hill.js), and the line of cars at the red light
  hillLots(XS); buildEnd(XS);
  // the wooded slope on the left from the roundabout to the bridge (photos 300 to 312), and the white condo up on the hill
  for (let s = RB.sN + 2; s < sAt(315.4); s += rr(4, 7)){
    const k = stopAt(s), x = -(L1(k) + rr(1.5, 30)); if (!free(s, x, 4) || !clearRing(s, x, 6) || !offBank(s, x, 3)) continue; const t = rng();
    if (t < .4) liveOak(s, x, rr(.8, 1.25), .5, 0); else if (t < .62) pine(s, x); else if (t < .74) magnolia(s, x); else if (t < .9) backdrop(s, x); else { fr(s, x); shrub(0, 0, 0, rr(.8, 1.4)); }
  }
  if (clearRing(sAt(305.5), -(L1(305.5) + 70), 14)){ front(305.5, -1, L1(305.5) + 58); condo(30, 18, 5, {mat:'stucco#f2f0ea', allBalc:true, roofCol:'#3a6a8a'}); }
  // the big oak over the road at stop 322, as in the photo
  liveOak(sAt(321.8), -(L2(322) - 1), 1.7, .9, 0);
  backFill(312, k1, 1, R2(330) + 22, R2(330) + 56, {pad:8, ok:(s, x) => offBank(s, x, 10)}); backFill(kN, 312, -1, L2(330) + 14, L2(330) + 50, {pad:8, roofs:0, ok:(s, x) => clearRing(s, x, 10) && offBank(s, x, 10)}); backFill(312, k1, -1, L2(330) + 26, L2(330) + 60, {pad:8, ok:(s, x) => offBank(s, x, 10)});
  signals(XS.find(x => x.k === 336), 1, -(RH + WIDE.med + WIDE.lane + .3), 'sigR');   // red for 17th Ave
  endView(XS.find(x => x.k === 336));
  return {R:k => k < 312 ? R1(k) : R2(k), L:k => k < 312 ? L1(k) : L3(k)};
}
// What the rider sees as they stop at Cervantes (photo 336): N 17th Ave going on north between bungalows, oaks and palms,
// the houses across Cervantes facing it, a brick church on the far corner, wood poles and wires along Cervantes, trees
// beyond. All of it is past the end of the track, laid out from the track's last point.
function endView(cx){
  const sE = W.T.len - .01, sC = cx.s, back = sE - sC;          // Cervantes' center line, as a z offset from the end (positive: behind)
  const LEN = 150, ROW = [-1, 1];
  // the street: pavement, the double yellow, curbs, grass strips, walks
  withOffset(0, -LEN / 2, () => { fr(sE, 0);
    P('box', '#58595b', 0, .005, 0, 2 * RH, .02, LEN); for (const d of [-.1, .1]) P('box', '#d8b23a', d, .02, 0, .1, .01, LEN);
    for (const sd of ROW){ P('box', '#b9b6ac', sd * (RH + .15), .075, 0, .3, .15, LEN); P('box', '#6f8a46', sd * (RH + 1.5), .06, 0, 2.4, .1, LEN); P('box', '#c9c6bd', sd * (RH + 3.45), .07, 0, 1.5, .12, LEN); }
  });
  // bungalows along 17th beyond Cervantes, facing it, with oaks, palms and crape myrtles in the yards
  for (const sd of ROW) for (let z = back - cx.hw - 24; z > -LEN + 8; z -= rr(15, 20)){   // from behind the corner lots on Cervantes
    withOffset(0, z, () => {
      frontS(sE, sd, RH + 4.2 + rr(6, 9)); cottage(rr(9, 12), rr(10, 13), {roof:rng() < .5 ? 'hip' : 'gable', h:rng() < .2 ? 6.4 : 3.3});
      const t = rng(); if (t < .4) liveOak(sE, sd * (RH + 4.6 + rr(0, 2)), rr(.9, 1.3), .5, 0); else if (t < .6) sabal(sE, sd * (RH + 5), 0); else if (t < .75) crape(sE, sd * (RH + 4.8));
    });
  }
  // across Cervantes: houses facing it on both sides of 17th, a brick church on the left corner
  for (const sd of ROW) for (let d = 18; d < 140; d += rr(16, 22)){
    withOffset(sd * d, back - cx.hw - 13, () => {
      if (sd < 0 && d < 30){ fr(sE, 0, 0, Math.PI / 2); const w = 14, dd = 24, h = 7; P('box', 'brk#9a4e3a', dd / 2, h / 2, 0, dd, h, w); P('gable', '#4e4440', dd / 2, h, 0, dd + .8, 4.2, w + .8); P('box', 'brk#8a4434', 1.6, h + 2.6, 0, 3.2, 5.2, 3.2); P('cone4', '#3e3a3a', 1.6, h + 7.2, 0, 2.4, 4, 2.4); P('box', '#f2eee4', -.06, 2.2, 0, .1, 3.6, 2.2); P('box', 'glass', -.06, h + 1.4, 0, .1, 1.6, .9); return; }
      fr(sE, 0, 0, Math.PI / 2); cottage(rr(9, 12), rr(10, 12), {roof:rng() < .5 ? 'hip' : 'gable', h:rng() < .2 ? 6.4 : 3.3});
    });
    const t = rng(); withOffset(sd * (d + rr(4, 8)), back - cx.hw - 4, () => { if (t < .45) sabal(sE, 0, 0); else if (t < .75) liveOak(sE, 0, rr(.9, 1.3), .5, 0); });
  }
  // and along Cervantes this side of it, the corners: houses facing Cervantes past the first ones on 17th
  for (const sd of ROW) for (let d = 34; d < 140; d += rr(17, 23)) withOffset(sd * d, back + cx.hw + 13, () => { fr(sE, 0, 0, -Math.PI / 2); cottage(rr(9, 12), rr(10, 12), {roof:rng() < .5 ? 'hip' : 'gable', h:3.3}); });
  // wood poles and wires down the far side of Cervantes
  for (let d = -150; d <= 150; d += 38) withOffset(d, back - cx.hw - 2, () => { fr(sE, 0); P('taper', '#6a5a46', 0, 5.5, 0, .17, 11, .17); P('box', '#5e4e3a', 0, 10.4, 0, .12, .12, 2.4); });
  withOffset(0, back - cx.hw - 2, () => { fr(sE, 0); for (const z of [-1.05, 0, 1.05]) P('box', '#26282a', 0, 10.5, z, 300, .03, .03); });
  // trees on the rise beyond, the far edge of what is drawn
  for (let i = 0; i < 46; i++){ const x = rr(-260, 260), z = rr(-LEN - 10, -LEN - 120); if (Math.abs(x) < 12) continue; withOffset(x, z, () => backdrop(sE, 0)); }
  for (let i = 0; i < 30; i++){ const x = (rng() < .5 ? -1 : 1) * rr(150, 280), z = rr(-LEN, back + 40); withOffset(x, z, () => backdrop(sE, 0)); }
}

// ================================================================ all of it
export function buildLayout(XSall, TXD){
  const XS = XSall.filter(x => x.k > 37);
  nameI = 0; PAV = TXD.pavers; MEDTREES.length = 0; PARKED.length = 0; SLOTS.length = 0; PARKS.length = 0;
  prepCorner();                                    // where the T onto Bayfront is (Main St's sides stop where the turn starts)
  const A = stretchA(XS), C = stretchC(XS), D = stretchD(XS), E = stretchE(XS), F = stretchF(XS), G = stretchG(XS);
  buildCorner();                                   // the T onto Bayfront and E Main St going on to the left (the parkway keeps clear of it)
  prepRing();                                      // where the roundabout and the decks are: Bayfront and 17th Ave stop short of them
  const H = stretchH(XS), I = stretchI(XS);
  buildRing();                                     // the ring, its islands, the legs' mouths and the bay bridge's approach overhead
  // side streets and their signals, with the curb lines of the stretch they meet
  const edgeOf = k => k < 64 ? A : k < 102.3 ? C : k < 137 ? D : k < 147.2 ? E : k < 182 ? F : k < CORNER ? G : k < RING.k1 ? H : I;
  for (const x of XS){
    const st = edgeOf(x.k), main = x.k < 137 ? 'PALAFOX ST' : x.k < 182 ? 'S JEFFERSON ST' : x.k < CORNER ? 'E MAIN ST' : x.k < 297 ? 'BAYFRONT PKWY' : 'N 17TH AVE';
    const edge = sd => x.k > 64 && x.k < 102.3 ? RH + 2.9 : x.k > 183 && x.k < CORNER ? (sd > 0 ? RH + 1.4 : RH + 3.8) : sd > 0 ? (x.k < 64 && x.k > 45 ? RH + 1.8 : x.k < 64 ? RH + 5.6 : st.R(x.k) - (st.R(x.k) - RH > 9 ? st.R(x.k) - RH - 5.9 : 2.4 + .3)) : (x.k < 64 ? RH + 28.75 - 3 - .3 : -(-st.L(x.k)) - 2.6);
    sideStreet(x, sd => Math.max(RH + .3, edge(sd)), {main, len:x.k === 336 ? 160 : x.k > 297 ? 60 : 70});
    if (x.signal && x.k < 336) signals(x, x.big ? 1 : 0, -Math.max(RH + .3, edge(-1)));
  }
}
