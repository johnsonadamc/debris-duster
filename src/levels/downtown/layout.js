// The streets and what lines them from Wright St to the end, stretch by stop number (piece 1 above Wright is street.js,
// square.js and blocks.js). From the drive's photos:
//   A  Wright to Garden: the boulevard. A wide median of live oaks and crape myrtles on the left (the market's booths in
//      market.js), the northbound roadway beyond it; angled parking, then a bike lane on the right; the brick mission hall,
//      the white Gothic church with its spire, the stone federal courthouse, offices.
//   B  Garden St: the big corner, a ten-story brown brick office block on the right and a cream four-story on the left.
//   C  Garden to Main: the old commercial street. One lane each way, angled parking on the right and parallel on the
//      left, wide brick walks, acorn lamps and crape myrtles; two- to four-story storefronts with awnings and cast-iron
//      galleries; the old courthouse and the tall pink block at Government St, the park of oaks on the left after it,
//      the theatre with its marquee.
//   D  Main St to the bay: the white bank on the corner, the oyster house, newer brick condos, lots, oaks; the bay ahead.
//   E  The loop round the plaza at the foot of Palafox: brick plaza, the explorer's statue in its ring of bollards, the
//      pier out into the bay.
//   F  S Jefferson St north beside the ship slip (a ship at the quay), then warehouses and brick hotels.
//   G  E Main St east: the corner, old frame houses, the big porch house at Tarragona.
//   H  Bayfront Pkwy: divided, palmettos and oaks in the median, the promenade, seawall and rip-rap on the bay side, the
//      bluff of houses on the left; lawns and oaks at the park; the road works by 9th Ave; the marsh.
//   I  The bridge approach and the roundabout, then 17th Ave north: grass, the bayou on the right, Heinberg St, the
//      Graffiti Bridge (bridge.js), houses up East Hill to Cervantes.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, TX, seg, withOffset } from '../12th-avenue/kit.js';
import { car } from '../12th-avenue/buildings.js';
import { liveOak, sabal, crape, magnolia, shrub, pine, backdrop } from '../12th-avenue/flora.js';
import { initFlora } from '../pensacola-beach/flora.js';
import { buildShip } from './ship.js';
import { sAt, stopAt } from './route.js';
import { RH, flatMap, flatCol, vstrip, vwall, acorn, signals } from './street.js';
import { PARKED, SLOTS, lay, sideStreet, yellow2, solid, dashed, bikeMarks, acorns, cobras, trees, benches, board, asph } from './streets.js';
import { front, frontS, shop, tower, civic, condo, warehouse, cottage, opening, awning, stack, walkProps } from './fronts.js';
import { free, liftAt } from './base.js';
import { horseGeo } from './blocks.js';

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
    const x = sd * rr(x0, x1); if (!free(s, x, o.pad ?? 10)) continue; const y = liftAt(s, x);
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
  // right frontage after the existing corner shop and hall (blocks.js): offices, the church, the courthouse
  const XR = k => R2(k);
  front(43.6, 1, R1(43.6) + 1); shop(12, 16, 3, {mat:'stucco#e8e0cc', name:'TITLE & TRUST', awn:'#1e2a4a'});
  front(45.6, 1, XR(45.6) - 2.6); shop(10, 16, 2, {mat:'brk#8a4a3a', name:'LAW OFFICES', gallery:1});
  // the white Gothic church with its tall spire (stop 52, across Chase St)
  church(52.4, XR(52.4));
  // the federal courthouse: pale stone, a grid of tall windows, set back behind a lawn and crape myrtles (stop 58)
  front(57.2, 1, XR(57.2) + 3); stack('smooth#e4ddcc', 13, 0, 0, 26, 17, 40, 3.4); P('box', '#f2eee4', -.3, 17.2, 0, .6, .4, 40.4);
  for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) opening(1.2 + f * 4.1, -18 + i * 4.5, 1.4, 2.6, {trim:'#d8d2c4', lintel:false});
  P('box', 'smooth#d8d0be', -1.4, 2.5, 0, 2.8, 5, 12); P('box', 'glass', -2.82, 2.2, 0, .06, 3.8, 9);
  for (let s = sAt(55.5); s < sAt(59.5); s += 7) crape(s, XR(stopAt(s)) + 1.2);
  // the cream brick offices toward Garden
  front(61.5, 1, XR(61.5) - 3.6); shop(13, 18, 4, {mat:'brk#c8a880', name:'BAYVIEW REALTY', fh:4.6, arch:true});
  // left: the far side of the boulevard
  storefronts(k0 + .3, k1, -1, L(50) + .4, XS, {d:16, fl:() => pickA([2, 2, 3])});
  backFill(k0, k1, 1, XR(50) + 30, XR(50) + 70); backFill(k0, k1, -1, L(50) + 26, L(50) + 60);
  trees(46, k1, XR(50) - 5.6, XS, 'crape', 14, {grate:true});
  return {R:k => k < 45.2 ? R1(k) : R2(k), L};
}
// The white church: a nave with lancet windows, a steep roof, a square tower with a tall octagonal spire.
function church(k, X){
  front(k, 1, X + 6); const w = 15, d = 30, h = 11;
  stack('stucco#f4f2ec', d / 2, 0, 0, d, h, w, 3.6); P('gable', '#5a6a72', d / 2, h, 0, d + .6, 7, w + .8);
  for (let i = 0; i < 5; i++) for (const zz of [-1, 1]){ const x = 4 + i * 5.2; P('box', '#e8e4da', x, 6, zz * (w / 2 + .02), 1.3, 5, .06); P('box', 'glass', x, 6, zz * (w / 2 + .05), .9, 4.4, .06); }
  P('gable', '#f4f2ec', -.2, h, 0, w, 7, .5, 0, Math.PI / 2, 0); P('box', '#e8e4da', -.1, 4, 0, .3, 7.4, 3.6); P('box', '#4a3a2a', -.12, 2.2, 0, .3, 4.2, 2.2); P('cyl', '#e8e4da', -.15, 13.4, 0, 1.6, .2, 1.6, 0, 0, Math.PI / 2); P('cyl', 'rose', -.18, 13.4, 0, 1.3, .2, 1.3, 0, 0, Math.PI / 2);
  // the tower at the front corner and the spire
  const tz = -w / 2 - 2.2; stack('stucco#f4f2ec', 2.6, 0, tz, 5.2, 19, 5.2, 3.8);
  for (const yy of [8, 14]) opening(yy, tz, 1, 2.6, {arch:true, trim:'#e8e4da', fill:'#3a3a3a'});
  P('box', '#e8e4da', 2.6, 19.2, tz, 5.8, .5, 5.8); for (const [a, b] of [[0, 2.6], [5.2, 2.6], [2.6, 0], [2.6, 5.2]]) P('cone', '#e8e4da', a, 20.6, tz + b - 2.6, .3, 2.2, .3);
  P('oct', '#e8e8e4', 2.6, 21.4, tz, 3.4, 2.2, 3.4); P('cone', '#d8dcdc', 2.6, 28.5, tz, 2.6, 12, 2.6); P('cyl', '#b8a050', 2.6, 35, tz, .05, 1.6, .05); P('box', '#b8a050', 2.6, 35.2, tz, .05, .05, .7);
  P('box', '#c9c6bd', -3, .07, tz + 1, 6, .14, 3);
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
  // parade day: the parking is cleared for the crowd (parade.js puts the barricades and the people there)
  const R = lay(k0, k1, 1, [{t:'angle', w:5.6, fill:0}, {t:'curb', w:.3}, {t:'walk', w:4.8, mat:br}], XS);
  const L = lay(k0, k1, -1, [{t:'lane', w:4.0}, {t:'park', w:2.6, fill:0}, {t:'curb', w:.3}, {t:'walk', w:4.8, mat:br}], XS);
  yellow2(k0, k1, -RH - .05, XS); solid(k0, k1, RH - .1, XS); dashed(k0, k1, 1.6, XS, '#e8e6dc', 2, 6);
  acorns(k0, k1, RH + 5.6 + 1.0, XS, 20); acorns(k0, k1, -(RH + 6.6 + 1.0), XS, 20);
  trees(k0, 89, RH + 5.6 + 2.6, XS, 'crape', 16, {grate:true}); trees(k0, 89, -(RH + 6.6 + 2.6), XS, 'crape', 16, {grate:true});
  const XR = R(80), XL = L(80);
  // Garden St corners: the ten-story brown office block (right) and the cream four-story with arched windows (left)
  front(66.6, 1, XR); tower(20, 22, 10, {mat:'brk#6a4632', name:'BLOUNT & SONS', arch:true});
  front(66.2, -1, XL); shop(22, 20, 4, {mat:'stucco#e8dcc0', fh:4.6, arch:true, per:2, name:'GARDEN HOTEL', gallery:0, awn:'#7a1e22', bays:5});
  // the shop rows
  storefronts(68.4, 87.2, 1, XR, XS, {d:18, gx:3.2}); storefronts(68.2, 86.6, -1, XL, XS, {d:18, gx:3.2});
  // Government St: the old courthouse (right) with its columns, the tall pink block across (left), then the park
  front(88.2, 1, XR + 2); civic(24, 26, 12, {cols:6, name:'OLD COURTHOUSE', pediment:false});
  front(87.6, -1, XL); tower(16, 20, 9, {mat:'stucco#d8a894', base:'smooth#e8d8c8', trim:'#f2e6d8', cols:5});
  park(90.4, 97.2, -1, XL - 4.8, XS);
  // past Government: arcades and galleries on the right, the theatre, then the corner at Main
  storefronts(90.8, 94.4, 1, XR, XS, {d:18, gallery:() => 2, gx:3.2});
  theatre(95.6, XR);
  storefronts(97.4, 101.3, 1, XR, XS, {d:18, gallery:() => pickA([0, 2]), gx:3.2});
  backFill(k0, k1, 1, XR + 26, XR + 60, {hmax:12}); backFill(k0, 90, -1, XL + 26, XL + 48, {hmax:12, pad:12});
  return {R, L};
}
// A park of big live oaks with paths and a fountain (Government St to Intendencia, left side).
function park(ka, kb, sd, X0, XS){
  const a = sAt(ka), b = sAt(kb), M = {grass:flatMap(TX.grass)};
  vstrip(a, b, sd * X0, sd * (X0 + 46), .1, M.grass, 'm', 'm', 4, 3);
  const mid = (a + b) / 2; fr(mid, sd * (X0 + 20)); P('cyl', '#cfc8b8', 0, .12, 0, 6, .14, 6); P('cyl', '#b8b2a4', 0, .4, 0, 3.4, .6, 3.4); P('cyl', '#6a9ab0', 0, .62, 0, 3.1, .05, 3.1); P('cyl', '#c8c2b4', 0, 1.2, 0, .5, 1.6, .5); P('cyl', '#c8c2b4', 0, 2.05, 0, 1.3, .14, 1.3);
  for (const [za, zb, xa, xb] of [[a, b, X0 + 19, X0 + 21]]) vstrip(za, zb, sd * xa, sd * xb, .12, BRICK(), 'm', 'm', 4);
  vstrip(mid - 1.1, mid + 1.1, sd * X0, sd * (X0 + 40), .12, BRICK(), 'm', 'm', 4);
  for (let s = a + 6; s < b - 4; s += rr(12, 16)) for (const x of [X0 + rr(6, 11), X0 + rr(28, 36)]) if (free(s, sd * x, 6)) liveOak(s, sd * x, rr(1.2, 1.5), .55, 0);
  for (let s = a + 4; s < b; s += 16){ fr(s, sd * (X0 + 1.2)); acorn(); }
  for (let s = a + 3; s < b - 2; s += 10){ fr(s, sd * (X0 + .6), 0, sd > 0 ? Math.PI : 0); P('box', 'iron', 0, .55, 0, .04, 1.1, 9.6); }
  void XS;
}
// The theatre: a tall stucco front with a lit marquee over the walk and a vertical sign.
function theatre(k, X){
  front(k, 1, X); const w = 18; stack('stucco#e8d4b0', 13, 0, 0, 26, 16, w, 3.4);
  P('box', '#d8c09a', -.2, 16.2, 0, .5, .5, w + .4); for (let i = 0; i < 4; i++) opening(7.5, -6 + i * 4, 1.6, 4.4, {arch:true, trim:'#c8a878'});
  P('box', 'glass', -.06, 1.8, 0, .06, 3, 10); P('box', '#3a2a22', -.06, 1.6, 0, .07, 3.1, 2);
  P('box', '#2a2a30', -1.6, 4.4, 0, 3, .9, 12); P('box', 'globe', -3.12, 4.4, 0, .04, .7, 11.6);
  P('box', board('marquee', 'THEATRE  TONIGHT', '#f4ecd0', '#7a1e22', 'bold 26px Georgia, serif'), -3.15, 4.42, 0, .03, .55, 10.8);
  P('box', '#7a1e22', -.8, 10, -w / 2 + 1.2, 1.4, 8, .4); P('box', board('vsign', 'THEATRE', '#7a1e22', '#ffe8a8', 'bold 30px Georgia, serif', 256, 48), -.8, 10, -w / 2 + .98, 7.4, 1.1, .04, 0, 0, Math.PI / 2);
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
  for (let k = k0; k < k1; k += .7){ const s = sAt(k); fr(s, RH + 1.6); acorn(); fr(s + 3, RH + 29.8); P('box', 'iron', 0, .7, 0, .04, 1.1, 5.4); }
  for (const k of [138.2, 141.4, 143.6, 145.8]) sabal(sAt(k), RH + 20, 0);
  for (const k of [138.8, 142.4, 145]) sabal(sAt(k), -(RH + 5.4), 0);
  pier(sAt(PLAZA.pier), RH + 30.6);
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
  for (const sx of [-2.05, 2.05]) P('box', 'iron', sx, .75, -L / 2, .04, 1.0, L);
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
  for (let s = sAt(k0) + 2; s < sAt(165.3); s += 5.4){ fr(s, RH + 4.5); P('box', 'iron', 0, .7, 0, .04, 1.1, 5.3); }
  acorns(k0, 165.3, RH + 1.2, XS, 20); acorns(165.5, k1, RH + 2.4 + 1.2, XS, 22);
  buildShip(sAt(146), sAt(158.5), RH + 50);
  // young street trees in grates down the promenade (the photos' slim elms), clear of the lamps
  for (let s = sAt(k0) + 9; s < sAt(165.3); s += 15){ fr(s, RH + 2.4); P('box', '#5a4a3a', 0, .02, 0, 1.4, .03, 1.4); P('trunk', '#5a4c3e', 0, 1.3, 0, .09, 2.6, .09); P('trunk', '#5a4c3e', .25, 2.7, 0, .05, 1.2, .05, 0, 0, -.5);
    for (let i = 0; i < 3; i++) P('spray', pickA(['#4e7034', '#5a7a3a', '#46682e']), rr(-.4, .4), 3.3 + i * .55, rr(-.4, .4), rr(1, 1.4), rr(.9, 1.2), rr(1, 1.4), 0, rng() * 3, 0); }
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
// ================================================================ G: E Main St, east to Tarragona
function stretchG(XS){
  const k0 = 183.6, k1 = 196.6;
  const R = lay(k0, k1, 1, [{t:'bike', w:1.4}, {t:'curb', w:.3}, {t:'walk', w:2.4}, {t:'grass', w:5}], XS);
  const L = lay(k0, k1, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'walk', w:2.6}, {t:'grass', w:4}], XS);
  // the corner itself (181.6 to 183.6): just walks and curbs, narrow on the inside of the turn
  lay(181.6, k0, 1, [{t:'curb', w:.3}, {t:'walk', w:2.4}], XS, {nocut:true}); lay(181.6, k0, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'walk', w:2.6}, {t:'grass', w:3}], XS, {nocut:true});
  yellow2(181.6, k1, -RH - .05, XS); solid(k0, k1, RH - .1, XS);
  cobras(k0, k1, RH + 1.4 + .3 + 2.6, XS, 1, 34);
  // a white block on the corner, frame houses, the I-110 sign, the big two-story porch house at Tarragona
  front(184.6, -1, L(185) + .4); shop(14, 16, 2, {mat:'stucco#f2f0ea', name:'CENTER', fh:4.4, awn:null});
  front(185.6, 1, R(186) + .4); warehouse(18, 14, 7, {mat:'brk#9a4e3a', arch:true});
  for (const [k, sd] of [[188.4, -1], [190.2, -1], [189.4, 1], [192, -1], [193.6, 1]]){ const X = sd > 0 ? R(k) : L(k); if (free(sAt(k), sd * (X + 12), 2)){ front(k, sd, X + 3); cottage(rr(8, 10), rr(10, 12)); } }
  front(195, 1, R(195) + 4); porchHouse();
  fr(sAt(189.8), RH + 1.5 + .3); P('cyl', '#8a8e92', 0, 1.4, 0, .05, 2.8, .05); P('box', board('i110', 'TO I-110', '#1e4a8a', '#ffffff', 'bold 26px Arial, sans-serif'), 0, 2.8, 0, .04, .5, 1.1);
  for (let s = sAt(k0) + 6; s < sAt(k1); s += rr(16, 24)){ const x = -(L(190) + rr(2, 6)); if (free(s, x, 2)) liveOak(s, x, rr(.9, 1.2), .5, 0); }
  backFill(k0, k1, 1, R(190) + 18, R(190) + 50); backFill(k0, k1, -1, L(190) + 18, L(190) + 50);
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
export const BAY = {k0:196.6, k1:297};
function stretchH(XS){
  const k0 = 196.6, k1 = 297;
  // the bay side: bike lane, curb, grass, the promenade, grass, the seawall (the park's lawn is wider at Bartram Park)
  const park = k => 30 * sm(199, 201, k) * (1 - sm(214, 217, k)) + 9 * sm(252, 254, k) * (1 - sm(266, 268, k));
  const R = lay(k0, k1, 1, [{t:'bike', w:1.6}, {t:'curb', w:.3}, {t:'grass', w:k => 2.4 + park(k)}, {t:'walk', w:3.6, mat:flatCol('#d4cfc2')}, {t:'grass', w:1.8}, {t:'seawall', w:.7}], XS);
  // the median and the westbound roadway, then the bluff
  const L = lay(k0, k1, -1, [{t:'gutter', w:.3}, {t:'curb', w:.3}, {t:'sand', w:k => 6.5 + 3 * sm(250, 256, k)}, {t:'curb', w:.3}, {t:'lane', w:7.2}, {t:'curb', w:.3}, {t:'grass', w:2.2}, {t:'walk', w:1.8}, {t:'grass', w:5}], XS);
  solid(k0, k1, -RH + .2, XS, '#d8b23a'); dashed(k0, k1, 0, XS); solid(k0, k1, RH - .1, XS); bikeMarks(k0 + 2, k1, RH + .8, 90);
  const medX = k => RH + .6 + (6.5 + 3 * sm(250, 256, k)) / 2;
  // rip-rap below the seawall: big pale rocks tumbling to the water
  for (let s = sAt(k0) + 1; s < sAt(k1); s += rr(1.2, 2)){ const x = R(stopAt(s)) + rr(.2, 2.4); fr(s, x, -rr(.2, 1.1), rng() * 6); P('ico', pickA(['#b8b0a0', '#a8a294', '#c8c0b0', '#9a9488']), 0, 0, 0, rr(.6, 1.2), rr(.4, .8), rr(.6, 1.1), rng(), rng() * 3, 0); }
  // promenade lamps and benches; tall cobra heads on the median
  for (let s = sAt(k0) + 8; s < sAt(k1); s += 26){ const x = R(stopAt(s)) - 1.8 - 2.6; fr(s, x); acorn(0, 0, 4); }
  for (let s = sAt(k0) + 20; s < sAt(k1); s += 55){ const x = R(stopAt(s)) - 1.8 - 1.2; fr(s, x, 0, -Math.PI / 2); for (const z of [-.7, .7]) P('box', '#18191b', 0, .22, z, .5, .44, .06); for (let i = 0; i < 3; i++) P('box', '#3a2e24', -.1 + i * .14, .46, 0, .12, .04, 1.7); }
  for (let s = sAt(k0) + 18; s < sAt(k1); s += 40){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 4)) continue; const x = -medX(stopAt(s)); fr(s, x); P('cyl', '#9a9ea2', 0, 5, 0, .12, 10, .12); for (const d of [-1, 1]){ P('cyl', '#9a9ea2', d * 1.3, 9.75, 0, .06, 2.7, .06, 0, 0, d * (Math.PI / 2 - .2)); P('box', '#a8acb0', d * 2.6, 10.02, 0, .85, .2, .4); P('box', 'globe', d * 2.6, 9.9, 0, .55, .03, .26); } }
  // the median's planting: palmettos and sabal palms, oaks where it is wider
  initFlora();
  for (let s = sAt(k0) + 3; s < sAt(k1); s += rr(1.3, 2.4)){
    if (XS.some(x => Math.abs(s - x.s) < x.hw + 3)) continue; const k = stopAt(s), w = 6.5 + 3 * sm(250, 256, k); fr(s, -(RH + .6 + rr(.7, w - .7)), .08, rng() * 6);
    if (rng() < .78) P('tuft', pickA(['#8a9a5a', '#a0a468', '#7c8e50', '#b0a874', '#94a060', '#a89a66']), 0, 0, 0, rr(1.5, 2.3), rr(1, 1.5), rr(1.5, 2.3));
    else P('blob', pickA(['#3c5a2c', '#46622f', '#52683a']), 0, .3, 0, rr(.6, 1), rr(.35, .55), rr(.6, 1), 0, rng() * 3, 0);
  }
  for (let s = sAt(k0) + 12; s < sAt(k1); s += rr(22, 34)){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 6)) continue; const k = stopAt(s); if (rng() < .5) sabal(s, -medX(k), 0); else liveOak(s, -medX(k), rr(.7, .95), .4, 0); }
  // the park lawn: big oaks, a white event tent (stops 200 to 215)
  for (const [k, x] of [[202.5, 18], [205.2, 22], [209.5, 14], [212.6, 25]]) liveOak(sAt(k), RH + x, rr(1.3, 1.6), .6, 0);
  fr(sAt(206.4), RH + 30); P('box', '#f4f4f0', 0, 2.2, 0, 10, .1, 14); P('cone4', '#f4f4f0', 0, 3.4, 0, 7.4, 2.4, 10.2); for (const [a, b] of [[-5, -7], [5, -7], [-5, 7], [5, 7], [0, -7], [0, 7]]) P('cyl', '#d8d8d4', a, 1.1, b, .06, 2.2, .06);
  // the bluff side: a walk, then houses and oaks up the slope (the old porch house by the Barkley grounds), backfill
  const XL = k => L(k);
  for (let s = sAt(k0) + 5; s < sAt(k1); s += rr(16, 26)){
    const k = stopAt(s), x = -(XL(k) + rr(4, 10)); if (!free(s, x, 6)) continue; const y = liftAt(s, x);
    if (rng() < .55){ fr(s, x - 6, y, Math.PI + rr(-.15, .15)); cottage(rr(9, 13), rr(10, 13), {y0:.9, h:rng() < .3 ? 6.6 : 3.4}); }
    else { fr(s, x, y); liveOak(s, x, rr(1, 1.4), .5, 0); }
  }
  front(222.6, -1, XL(222.6) + 6); porchHouse();
  backFill(k0, k1, -1, 44, 110, {roofs:.5, pad:12, step:8});
  // road works by 9th Ave (stop 245): cones down the bike lane, a detour sign, a mixer truck parked on the median side
  for (let s = sAt(241); s < sAt(248); s += 6){ fr(s, RH + .8); P('cone', '#ff6a1a', 0, .35, 0, .22, .7, .22); P('cyl', '#f2f2ee', 0, .42, 0, .16, .08, .16); }
  for (let s = sAt(233); s < sAt(251); s += 8.5){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 2)) continue; fr(s, -(RH + .3)); P('cyl', '#1a1a1a', 0, .04, 0, .42, .08, .42); P('cyl', '#ff6a1a', 0, .5, 0, .3, .92, .3); for (const y of [.36, .66]) P('cyl', '#f2f2ee', 0, y, 0, .31, .1, .31); }
  fr(sAt(243.2), RH + 2.4, 0, Math.PI); P('box', '#8a8e96', 0, .9, 0, .05, 1.8, .05); P('box', board('detour', 'DETOUR AHEAD', '#ff8a1f', '#141416', 'bold 22px Arial, sans-serif', 128, 128), 0, 2.05, 0, 1.0, 1.0, .03, 0, 0, Math.PI / 4);
  return {R, L};
}

// ================================================================ I: the approach, the roundabout, 17th Ave to Cervantes
export const HILL = {k0:297, bridge:317.9, k1:336};
function stretchI(XS){
  const k0 = 297, k1 = 336;
  // the approach and the roundabout: grass both sides, the bay then the bayou on the right
  const R1 = lay(k0, 312, 1, [{t:'curb', w:.3}, {t:'grass', w:6}, {t:'walk', w:1.8}, {t:'grass', w:k => 14 + 6 * sm(298, 302, k)}, {t:'seawall', w:.7}], XS);
  const L1 = lay(k0, 312, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'grass', w:4}, {t:'walk', w:1.8}, {t:'grass', w:6}], XS);
  // 17th Ave: one lane each way, grass strips and walks, then the yards
  const kE = 338.8;                                    // the end of the built track, 34 m past Cervantes
  const R2 = lay(312, kE, 1, [{t:'curb', w:.3}, {t:'grass', w:2.4}, {t:'walk', w:1.5}, {t:'grass', w:6}], XS);
  const L2 = lay(312, kE, -1, [{t:'lane', w:3.8}, {t:'curb', w:.3}, {t:'grass', w:2.4}, {t:'walk', w:1.5}, {t:'grass', w:6}], XS);
  yellow2(k0, kE, -RH - .05, XS); solid(k0, kE, RH - .1, XS);
  cobras(k0, 318, RH + 2.2, XS, 1, 38); cobras(k0, 318, -(RH + 3.8 + 2.3), XS, -1, 38);
  // wood poles and wires up the hill on the left
  for (let s = sAt(319.5); s < sAt(k1) - 4; s += 34){ if (XS.some(x => Math.abs(s - x.s) < x.hw + 3)) continue; const x = -(L2(330) - 1.5); fr(s, x); P('taper', '#6a5a46', 0, 5.5, 0, .17, 11, .17); P('box', '#5e4e3a', 0, 10.4, 0, 2.4, .12, .12); for (const z of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', z, 10.55, 0, .05, .18, .05); }
  // houses, oaks and palms up East Hill
  for (const sd of [-1, 1]) for (let s = sAt(319.8); s < sAt(k1) - 6; s += rr(15, 21)){
    if (XS.some(x => Math.abs(s - x.s) < x.hw + 6)) continue; const k = stopAt(s), X = sd > 0 ? R2(k) : L2(k);
    if (!free(s, sd * (X + 12), 4)) continue;
    frontS(s, sd, X + rr(1, 3)); cottage(rr(9, 12), rr(10, 13), {roof:rng() < .5 ? 'hip' : 'gable', h:rng() < .25 ? 6.4 : 3.3, shutter:rng() < .3 ? '#2a3a4a' : null});
    const ty = rng(); if (ty < .35) liveOak(s + rr(-5, 5), sd * (X - rr(1, 3)), rr(.9, 1.3), .5, 0); else if (ty < .55) sabal(s + rr(-4, 4), sd * (X - 1.2), 0); else if (ty < .7) crape(s + rr(-4, 4), sd * (X - 1));
    if (rng() < .3){ fr(s + rr(-3, 3), sd * (X - .6), 0, sd > 0 ? 0 : Math.PI); P('box', '#8a6a4a', 0, .9, 0, .08, 1.8, rr(6, 12)); }
  }
  // the wooded slope on the left from the roundabout to the bridge (photos 300 to 312), and the white condo up on the hill
  for (let s = sAt(299.6); s < sAt(315.4); s += rr(4, 7)){
    const k = stopAt(s), x = -(L1(k) + rr(1.5, 30)); if (!free(s, x, 4)) continue; const t = rng();
    if (t < .4) liveOak(s, x, rr(.8, 1.25), .5, 0); else if (t < .62) pine(s, x); else if (t < .74) magnolia(s, x); else if (t < .9) backdrop(s, x); else { fr(s, x); shrub(0, 0, 0, rr(.8, 1.4)); }
  }
  front(305.5, -1, L1(305.5) + 58); condo(30, 18, 5, {mat:'stucco#f2f0ea', allBalc:true, roofCol:'#3a6a8a'});
  // the big oak over the road at stop 322, as in the photo
  liveOak(sAt(321.8), -(L2(322) - 1), 1.7, .9, 0);
  // the roundabout's island (left of the curve), grass and palms
  for (const k of [298.2, 299.2]){ fr(sAt(k), -(RH + 12)); P('cyl', '#b9b6ac', 0, .075, 0, 9, .15, 9); P('cyl', TX.grass ? '#6a8a4a' : '#6a8a4a', 0, .16, 0, 8.6, .04, 8.6); }
  sabal(sAt(298.7), -(RH + 12), 0);
  backFill(k0, k1, 1, R2(330) + 14, R2(330) + 50, {pad:8}); backFill(k0, k1, -1, L2(330) + 14, L2(330) + 50, {pad:8});
  signals(XS.find(x => x.k === 336), 1, -(RH + 3.8 + .3));
  endView(XS.find(x => x.k === 336));
  return {R:k => k < 312 ? R1(k) : R2(k), L:k => k < 312 ? L1(k) : L2(k)};
}
// What the rider sees as they stop at Cervantes (photo 336): N 17th Ave going on north between bungalows, oaks and palms,
// the houses across Cervantes facing it, a brick church on the far corner, wood poles and wires along Cervantes, trees
// beyond. All of it is past the end of the track, laid out from the track's last point.
function endView(cx){
  const sE = W.T.len - .01, sC = cx.s, back = sC - sE;          // Cervantes' center line, as a z offset from the end (positive: behind)
  const LEN = 150, ROW = [-1, 1];
  // the street: pavement, the double yellow, curbs, grass strips, walks
  withOffset(0, -LEN / 2, () => { fr(sE, 0);
    P('box', '#58595b', 0, .005, 0, 2 * RH, .02, LEN); for (const d of [-.1, .1]) P('box', '#d8b23a', d, .02, 0, .1, .01, LEN);
    for (const sd of ROW){ P('box', '#b9b6ac', sd * (RH + .15), .075, 0, .3, .15, LEN); P('box', '#6f8a46', sd * (RH + 1.5), .06, 0, 2.4, .1, LEN); P('box', '#c9c6bd', sd * (RH + 3.45), .07, 0, 1.5, .12, LEN); }
  });
  // bungalows along 17th beyond Cervantes, facing it, with oaks, palms and crape myrtles in the yards
  for (const sd of ROW) for (let z = -16; z > -LEN + 8; z -= rr(15, 20)){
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
  nameI = 0; PAV = TXD.pavers; MEDTREES.length = 0; PARKED.length = 0; SLOTS.length = 0;
  const A = stretchA(XS), C = stretchC(XS), D = stretchD(XS), E = stretchE(XS), F = stretchF(XS), G = stretchG(XS), H = stretchH(XS), I = stretchI(XS);
  // side streets and their signals, with the curb lines of the stretch they meet
  const edgeOf = k => k < 64 ? A : k < 102.3 ? C : k < 137 ? D : k < 147.2 ? E : k < 182 ? F : k < 196.6 ? G : k < 297 ? H : I;
  for (const x of XS){
    const st = edgeOf(x.k), main = x.k < 137 ? 'PALAFOX ST' : x.k < 182 ? 'S JEFFERSON ST' : x.k < 196.6 ? 'E MAIN ST' : x.k < 297 ? 'BAYFRONT PKWY' : 'N 17TH AVE';
    const edge = sd => sd > 0 ? (x.k < 64 && x.k > 45 ? RH + 1.8 : x.k < 64 ? RH + 5.6 : st.R(x.k) - (st.R(x.k) - RH > 9 ? st.R(x.k) - RH - 5.9 : 2.4 + .3)) : (x.k < 64 ? RH + 28.75 - 3 - .3 : -(-st.L(x.k)) - 2.6);
    sideStreet(x, sd => Math.max(RH + .3, edge(sd)), {main, len:x.k === 336 ? 160 : x.k > 297 ? 60 : 70});
    if (x.signal && x.k < 336) signals(x, x.big ? 1 : 0, -Math.max(RH + .3, edge(-1)));
  }
}
