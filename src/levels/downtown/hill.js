// 17th Ave up the hill from the Graffiti Bridge to Cervantes (photos 319 to 336), and where the street ends. Adam, after
// his first ride: the hill was "too long" (route.js squeezes it to about a third), it should "start to pick up debris"
// (house piles at the curb on both sides here: pileOk and pileSwap in downtown.js), he wanted "more variety into the
// houses", and the ride should end at the Cervantes light: "the scene stops right as you hit the traffic light... Or it's
// a red light... stop behind a line of cars that are looking to turn".
// The houses are the 12th Ave kit's house() (buildings.js) in the styles the drive passes, lot by lot in photo order
// (LOTS): past Wright St a tall hedge with stucco townhouses behind it, woods, then the little park of pines and oaks on
// the left; on the right a lot of oaks and palms, a lawn, a wood privacy fence with a white two story behind it, brick
// apartments behind a brick wall, a flagpole, the white board and batten new build at La Rua St, a cottage with a pickup
// and an SUV in the drive, a white three story with galleries behind a hedge, white two stories with porches, cream and
// mint bungalows; on the left a brick ranch behind a hedge and crape myrtles, a two car garage under a magnolia, a grey
// board and batten house behind a wood fence, craftsman bungalows, one behind a white picket fence, a yellow one with two
// pickups in the drive, the navy blue two story with dormers and a carport on the corner of Cervantes. Some roofs are
// still under blue tarps.
// The end (photos 333 to 336): before Cervantes 17th Ave opens to two lanes north with a median, the light is red and a
// line of cars waits in each lane, blinkers going (left onto Cervantes in the left lane, right in the right). The rider
// coasts to a stop behind them and the street is cleared there (END.s, the level's endAt); cars go by on Cervantes on
// their green. Built from its own random stream, so changes here move nothing else on the street.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA, useRng, seeded } from '../../rng.js';
import { P, fr, seg, signMat } from '../12th-avenue/kit.js';
import { FR } from '../../render/batch.js';
import { house, STYLE, car, fenceRun, fenceX, roof, win } from '../12th-avenue/buildings.js';
import { liveOak, sabal, crape, magnolia, shrub, pine, hedge } from '../12th-avenue/flora.js';
import { FLORA } from '../pensacola-beach/flora.js';
import { at, tf, yawOf, worldAt } from '../../world/track.js';
import { carGeo, paintMat } from '../../world/models.js';
import { SPECIAL } from '../../render/materials.js';
import { finishLevel } from '../../game/flow.js';
import { sAt, stopAt } from './route.js';
import { RH } from './street.js';
import { frontS } from './fronts.js';

const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the lanes at the end
// Where 17th Ave widens for the light: wid(k) is 0 up the hill and 1 from about 54 m before Cervantes, back to 0 across
// it. The left side's bands (layout.js) add a painted median (1.6 m) and the southbound lane (3.8 m) outside the rider's
// strip, which becomes two lanes north.
const WD = {a:0, b:0, c:0, d:0};
export const END = {s:0, sC:0, stop:0, hold:0};
export function prepHill(){
  const sC = sAt(336), sG = sAt(332); END.sC = sC; END.stop = sC - 10 - 4.2; END.hold = 0;
  WD.a = stopAt(sG - 28); WD.b = stopAt(sG - 6); WD.c = stopAt(sC + 2); WD.d = stopAt(sC + 9);   // opened up by E Gadsden St (photos 331 to 333)
}
export const wid = k => sm(WD.a, WD.b, k) * (1 - sm(WD.c, WD.d, k));
export const WIDE = {med:1.6, lane:3.8};
// The outer edge of the sidewalk from the track, by side (the right: curb, grass, walk; the left the same plus the median
// and the southbound lane where the road widens).
const walkEdge = (k, sd) => sd > 0 ? RH + 2.6 : RH + 4.2 + (WIDE.med + WIDE.lane) * wid(k);

// ---------------------------------------------------------------- the lots
// One house on its lot: house() from the 12th Ave kit, framed so its front faces the street, a foundation skirt (the
// street climbs, the house does not), a walk to the porch, a drive with whatever is parked in it, the mailbox, a tree.
const PAINTS = {white:'#f4f2ec', cream:'#efe4c4', mint:'#b4dcc8', teal:'#9ccabe', grey:'#9aa2a8', blue:'#7d93a8', navy:'#2e4a6a', yellow:'#ecd88a', sage:'#b8c4a8', tan:'#d8c8a8'};
function lotHouse(s, sd, k, spec){
  const o = Object.assign(STYLE[spec.style](), spec.o || {}); if (spec.tarp) o.tarp = true;
  const X = walkEdge(k, sd), yard = spec.yard ?? rr(3.6, 5.4), pd = o.porch ? (o.pd || 2.4) : 0, Xc = X + yard + pd + o.d / 2;
  frontS(s, sd, Xc); house(o);
  P('box', '#8e887c', 0, -.6, 0, o.d + .16, 1.2, o.w + .16);                               // foundation skirt down the slope
  const fz = o.porch === 'part' ? (o.doorZ || 0) : (o.doorZ || 0), xw = -(Xc - X), xp = -o.d / 2 - pd - .3;
  P('box', '#cfcac0', (xw + xp) / 2, .13, fz, xp - xw, .05, 1.1);                            // the front walk
  const dz = (spec.drive ?? (rng() < .5 ? -1 : 1)) * (o.w / 2 + 1.9);
  if (spec.drive !== 0){
    P('box', '#bdb9ae', (xw + o.d / 2 - 2) / 2, .12, dz, o.d / 2 - 2 - xw, .05, 3.1);
    const n = spec.cars ?? (rng() < .6 ? 1 : 0);
    for (let i = 0; i < n; i++) car(xw + 5 + i * 5.6, dz + (n > 1 ? (i ? .1 : -.1) : 0), Math.PI / 2 + (rng() < .5 ? 0 : Math.PI), spec.carCol || pickA(['#e8e8e6', '#26282c', '#6a6e74', '#24365c', '#8a1e22', '#c8c2b4']), spec.trucks || rng() < .3);
    const mz = dz + Math.sign(dz) * 2; P('box', '#6a5a48', xw + .5, .55, mz, .1, 1.1, .1); P('box', pickA(['#222222', '#e8e8e8', '#2a3a5a']), xw + .5, 1.16, mz, .46, .16, .22);
  }
  if (spec.fence === 'picket') fenceRun('picket', xw + .4, -o.w / 2 - 3, o.w / 2 + 3, 1);
  if (spec.fence === 'wood'){ for (const [a, b] of [[-o.w / 2 - 3, fz - 1], [fz + 1, o.w / 2 + 3]]) fenceRun('wood', xw + .5, a, b, 1.8); }
  if (spec.fence === 'side') fenceX('wood', -o.d / 2 + 1, o.d / 2 + 6, -Math.sign(dz) * (o.w / 2 + 2.6), 1.8);
  if (spec.hedge) hedge(xw + .7, -o.w / 2 - 2.5, o.w / 2 + 2.5, spec.hedge, 1.1);
  const t = spec.tree ?? pickA(['oak', 'crape', 'sabal', 'none']);
  const ty = -sd * dz < 0 ? 1 : -1, ts = s - sd * ty * rr(2, o.w / 2), tx = sd * (X + rr(1.2, yard * .7 + 1));
  if (t === 'oak') liveOak(ts, tx, rr(.9, 1.3), .5, 0); else if (t === 'crape'){ crape(ts, tx); crape(ts + rr(3, 5), tx, 0); } else if (t === 'sabal') sabal(ts, tx, 0); else if (t === 'magnolia') magnolia(ts, tx);
  if (spec.sale){ frontS(s + sd * rr(-2, 2), sd, X + 1.2); P('box', '#f4f4f0', 0, 1, 0, .08, 2, .08); P('box', '#f4f4f0', 0, 1.85, -.4, .06, .06, .9); P('box', saleMat(), .02, 1.45, -.62, .04, .6, .46); }
  return o.w;
}
let SALE = null;
const saleMat = () => SALE || (SALE = signMat('dtSale', 64, 80, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b81e1e'; g.fillRect(0, 0, w, 16); g.fillStyle = '#ffffff'; g.font = 'bold 12px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('FOR', w / 2, 12); g.fillStyle = '#1a1a1a'; g.font = 'bold 20px Arial, sans-serif'; g.fillText('SALE', w / 2, 40); g.font = '9px Arial, sans-serif'; g.fillText('BY OWNER', w / 2, 58); }));

// Brick apartments, two floors, behind a brick wall with an iron gate (photo 324, right).
function apts(s, sd, k){
  const X = walkEdge(k, sd), w = 19, d = 11, h = 6.2, Xc = X + 6 + d / 2;
  frontS(s, sd, Xc);
  P('box', 'brk#9a4e3a', 0, h / 2, 0, d, h, w); P('box', '#8e887c', 0, -.6, 0, d + .16, 1.2, w + .16); P('box', '#e8e4d8', 0, 3.05, 0, d + .06, .16, w + .06);
  roof('hip', d, w, h, 2.2, 'shing#4a4644', '#9a4e3a');
  for (const y of [1.6, 4.6]) for (let i = 0; i < 6; i++){ const z = -w / 2 + 1.6 + i * (w - 3.2) / 5; if (y < 3 && (i === 1 || i === 4)) continue; win(-d / 2, y, z, -1, 0, '#f2f0e8', .9, 1.3); }
  for (const z of [-(w - 3.2) / 5 * 1.5, (w - 3.2) / 5 * 1.5]){ P('box', '#3a2a22', -d / 2 - .05, 1.05, z, .06, 2.1, 1); P('box', '#f2f0e8', -d / 2 - .55, 2.45, z, 1.1, .1, 1.8); for (const q of [-.8, .8]) P('box', '#f2f0e8', -d / 2 - 1, 1.2, z + q, .1, 2.4, .1); }
  const xw = -(Xc - X);
  for (const [a, b] of [[-w / 2 - 3, -1.9], [1.9, w / 2 + 3]]){ P('box', 'brk#8a4434', xw + .5, .65, (a + b) / 2, .32, 1.3, b - a); P('box', '#c8c2b6', xw + .5, 1.34, (a + b) / 2, .4, .08, b - a + .1); for (let z = a + 2.2; z < b - .5; z += 3.2) P('box', 'brk#8a4434', xw + .5, .8, z, .44, 1.6, .44); }
  for (let i = 0; i < 9; i++) P('box', '#1e2022', xw + .5, .8, -1.6 + i * .4, .04, 1.5, .04); P('box', '#1e2022', xw + .5, 1.5, 0, .05, .06, 3.4); P('box', '#1e2022', xw + .5, .2, 0, .05, .06, 3.4);
  P('box', '#cfcac0', (xw + .5 - d / 2 - 1.2) / 2, .13, 0, -d / 2 - 1.2 - xw, .05, 1.6);
  shrub(xw + 1.6, 0, -4, .7); shrub(xw + 1.6, 0, 5, .8);
  return w;
}
// The tall hedge past Wright St with stucco townhouses behind a dark red wall (photo 319, left).
function estate(s, sd, k, len){
  const X = walkEdge(k, sd); frontS(s, sd, X); hedge(1.2, -len / 2, len / 2, 2.4, 1.6);
  frontS(s + 4, sd, X + 24); P('box', 'stucco#e4d0aa', 0, 4.6, 0, 12, 9.2, 26); P('cone4', 'btile#b0603a', 0, 10.2, 0, 9.2, 2, 19.4); for (const y of [2, 5, 8]) for (let i = 0; i < 6; i++){ const z = -11 + i * 4.4; win(-6, y, z, -1, 0, '#f6f0e0', 1.3, 1.5); P('box', '#3a3430', -6.7, y - .9, z, 1.3, .08, 2); }
  frontS(s + 4, sd, X + 15); P('box', '#7a2e2a', 0, 1.1, 0, .3, 2.2, 30);
  sabal(s - 2, sd * (X + 17), 0); sabal(s + 9, sd * (X + 18), 0);
  return len;
}
function woods(s, sd, k, len){
  const X = walkEdge(k, sd);
  for (let i = 0; i < len / 2.2; i++){ const ss = s + rr(-len / 2, len / 2), x = sd * (X + rr(1, 24)), t = rng(); if (t < .35) FLORA.thicket(ss, x, rr(.8, 1.2)); else if (t < .55) liveOak(ss, x, rr(.7, 1.1), .4, 0); else if (t < .7) sabal(ss, x, 0); else if (t < .85) FLORA.fan(ss, x, 1.4); else { frontS(ss, sd, X + rr(2, 10)); for (let j = 0; j < 9; j++) seg('#8aa04a', rr(-1, 1), 0, rr(-1, 1), rr(-1.6, 1.6), rr(5, 8), rr(-1.6, 1.6), .05, .03); P('blob', '#6a8a3a', 0, 4.5, 0, 1.6, 2.4, 1.6); }   // bamboo
  }
  return len;
}
// The park on the left (photos 322 to 325): open lawn under tall pines and oaks, a sign, a walk across.
function park(s, sd, k, len){
  const X = walkEdge(k, sd);
  for (let i = 0; i < len / 3.2; i++){ const ss = s + rr(-len / 2, len / 2), x = sd * (X + rr(2, 40)), t = rng(); if (t < .55) pine(ss, x); else if (t < .8) liveOak(ss, x, rr(.8, 1.2), .5, 0); else crape(ss, x); }
  frontS(s - len * .3, sd, X + 2.5); P('box', '#5a4a3a', 0, .7, 0, .12, 1.4, .12); P('box', '#5a4a3a', 0, .7, 1.6, .12, 1.4, .12); P('box', parkMat(), -.08, 1.05, .8, .06, .7, 1.9);
  frontS(s + len * .1, sd, X); P('box', '#cfcac0', -10, .11, 0, 20, .04, 1.4);
  return len;
}
let PARK = null;
const parkMat = () => PARK || (PARK = signMat('dtPark', 128, 48, (g, w, h) => { g.fillStyle = '#5a3a24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8dcc0'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#e8dcc0'; g.font = 'bold 18px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CITY PARK', w / 2, h / 2 + 1); }));
// An open lot under a big oak and palms, scrub, a small house set back (photos 320 and 321, right).
function oaklot(s, sd, k, len){
  const X = walkEdge(k, sd); liveOak(s - len * .2, sd * (X + 4), 1.5, .7, 0); sabal(s + len * .2, sd * (X + 6), 0); sabal(s + len * .3, sd * (X + 8), 0);
  for (let i = 0; i < 5; i++) FLORA.scrub(s + rr(-len / 2, len / 2), sd * (X + rr(6, 14)), rr(.8, 1.2));
  frontS(s, sd, X + 22); house(Object.assign(STYLE.cott(), {wall:'#f2efe6', mat:'siding', porch:'', tarp:true})); P('box', '#8e887c', 0, -.6, 0, 10.2, 1.2, 8.7);
  return len;
}
function lawn(s, sd, k, len){ const X = walkEdge(k, sd); liveOak(s, sd * (X + 7), 1.3, .5, 0); return len; }
// Flag on a pole by a brick wall (photo 325, right).
function flag(s, sd, k, len){
  const X = walkEdge(k, sd); frontS(s, sd, X + 2); P('cyl', '#d8dadc', 0, 4, 0, .05, 8, .05); P('ico', '#d8c070', 0, 8.05, 0, .09, .09, .09);
  P('box', flagMat(), 0, 7.3, .62, .02, .7, 1.2); frontS(s, sd, X + 6); P('box', 'brk#8a4434', 0, .7, 0, .3, 1.4, len);
  return len;
}
let FLAG = null;
const flagMat = () => FLAG || (FLAG = signMat('dtFlag', 76, 40, (g, w, h) => { for (let i = 0; i < 13; i++){ g.fillStyle = i % 2 ? '#f4f4f4' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * .4, h * 7 / 13); g.fillStyle = '#f4f4f4'; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.fillRect(3 + c * 5.6, 2 + r * 5, 1.6, 1.6); }));
// A two car garage at the back of a drive under a magnolia (photo 327, left).
function garage(s, sd, k, len){
  const X = walkEdge(k, sd); frontS(s, sd, X + 16); P('box', 'siding#9aa2a8', 0, 1.5, 0, 7, 3, 7.4); roof('side', 7, 7.4, 3, 1.6, 'shing#4a4a4e', '#9aa2a8');
  for (const z of [-1.8, 1.8]) P('box', '#f4f4f0', -3.53, 1.15, z, .06, 2.2, 3); P('box', '#bdb9ae', -8, .12, 0, 9, .05, 7);
  magnolia(s - sd * 6, sd * (X + 3)); return len;
}

// The lots, side by side, in photo order: [first stop, last stop, side, builder or house spec].
const H = (style, o = {}) => Object.assign({style}, o);
const LOTS = [
  // the right (east) side
  [319.85, 321.1, 1, oaklot], [321.1, 321.9, 1, lawn],
  [321.9, 323.2, 1, H('craft2', {o:{wall:PAINTS.white, fl:2}, fence:'wood', tree:'oak', drive:-1})],
  [323.2, 324.8, 1, apts], [324.8, 324.95, 1, flag],
  [325.6, 326.9, 1, H('bb', {o:{wall:'#f4f4f0', trim:'#1e2022', porch:'full', cols:'post', rc:'metal#3a3d42', door:'#1e2022'}, tree:'crape', cars:1})],
  [326.9, 328.5, 1, H('cott', {o:{wall:PAINTS.white}, cars:2, trucks:true, tree:'sabal', tarp:true})],
  [329.5, 330.9, 1, H('gal', {o:{fl:3, porch:'double'}, hedge:1.8, tree:'sabal', drive:0})],
  [330.9, 331.55, 1, H('craft2', {o:{wall:PAINTS.white}, hedge:1.2, tree:'none'})],
  [332.45, 333.6, 1, H('vict', {o:{wall:PAINTS.white}, tree:'sabal', cars:1})],
  [333.6, 334.6, 1, H('bung', {o:{wall:PAINTS.cream, rc:'shing#6a4e3a'}, tree:'oak', tarp:true})],
  [334.6, 335.5, 1, H('bung', {o:{wall:PAINTS.mint}, tree:'oak', cars:1})],
  // the left (west) side
  [319.85, 320.8, -1, estate], [320.8, 321.8, -1, woods], [321.8, 324.75, -1, park],
  [325.6, 326.8, -1, H('ranch', {o:{wall:'brk#94483a', mat:''}, hedge:2.2, tree:'crape', drive:1})],
  [326.8, 327.5, -1, garage],
  [327.5, 328.55, -1, H('bb', {o:{wall:'#8e989e', porch:'part'}, fence:'wood', tree:'none', drive:0})],
  [329.45, 330.6, -1, H('bung', {o:{wall:PAINTS.grey}, tree:'oak', cars:1, tarp:true})],
  [330.6, 331.6, -1, H('bung', {o:{wall:PAINTS.blue, porch:'full'}, fence:'picket', tree:'crape', drive:0})],
  [332.45, 333.4, -1, H('bung', {o:{wall:PAINTS.tan, rc:'shing#6a4e3a', rail:true}, tree:'crape', cars:1})],
  [333.4, 334.5, -1, H('bung', {o:{wall:PAINTS.yellow}, cars:2, trucks:true, fence:'side', tree:'oak'})],
  [334.5, 335.5, -1, H('craft2', {o:{wall:PAINTS.navy, mat:'siding', trim:'#f4f4f0', rc:'shing#4a4a4e'}, sale:true, tree:'crape', cars:1})],
];
export function hillLots(XS){
  const main = useRng(seeded(1717));
  for (const [k0, k1, sd, b] of LOTS){
    const s0 = sAt(k0), s1 = sAt(k1), s = (s0 + s1) / 2, k = stopAt(s), len = s1 - s0;
    if (XS.some(x => x.k > 318 && Math.abs(x.s - s) < x.hw + 2 && (!x.side || x.side === sd))) continue;   // never on a side street
    if (typeof b === 'function') b(s, sd, k, len); else lotHouse(s, sd, k, b);
  }
  useRng(main);
}

// ---------------------------------------------------------------- the line at the light
// Two lines of three cars each, waiting at the stop bar: kind, color, blinker (-1 left, 1 right, 0 none). Brake lights on.
const QUEUE = [[2.15, ['suv', '#f2f2ee', 1], ['sedan', '#b8bcc0', 0], ['pickup', '#9a1e1e', 1]], [-2.15, ['van', '#f2f2ee', -1], ['sedan', '#3a3e44', -1], ['hatch', '#2a4a7a', 0]]];
const CARD = {sedan:[4.6, .9, .98], hatch:[4.1, .88, 1.02], suv:[4.8, .95, 1.14], van:[5.0, .97, 1.2], pickup:[5.5, .97, 1.16]};   // length, half width, deck height
let blinks = [], cross = [];
export function buildEnd(XS){
  const cx = XS.find(x => x.k === 336), gx = XS.find(x => x.k === 332), stop = cx.s - cx.hw - 4.2, lim = gx ? gx.s + gx.hw + 4 : -1e9; let tail = 1e9;
  blinks = []; cross = [];
  const amber = SPECIAL.amber || new THREE.MeshBasicMaterial({color:'#ffb21a'}), lg = new THREE.BoxGeometry(.24, .12, .05);
  for (const [x, ...cars] of QUEUE){
    let front = stop - .9;
    for (const [kind, col, sig] of cars){
      const [L, hw, dk] = CARD[kind], sc = front - L / 2; if (front - L < lim) break;   // the line never backs into E Gadsden St (room for the rider too)
      fr(sc, x);
      P(kind, col, 0, 0, 0, 1, 1, 1, 0, 0, 0);
      const ly = kind === 'pickup' ? dk - .24 : dk - .27, lx = kind === 'pickup' ? hw - .08 : hw * .84 - .16;
      for (const sx of [-1, 1]) P('box', 'sigR', sx * lx, ly, L / 2 + .015, kind === 'pickup' ? .12 : .3, kind === 'pickup' ? .3 : .15, .02);   // brake lights
      if (sig){ const m = new THREE.Mesh(lg, amber), v = new THREE.Vector3(sig * (lx + .08), ly + (kind === 'pickup' ? .2 : .1), L / 2 + .04).applyMatrix4(FR); at(sc); m.position.copy(v); m.rotation.y = yawOf(tf); W.LG.add(m); blinks.push({m, ph:rng()}); }
      tail = Math.min(tail, sc - L / 2); front = sc - L / 2 - rr(1.5, 2.1);
    }
  }
  END.s = tail - 2.5;
  // the other lane markings: the stop bar across the left lane too, arrows, the line between the two lanes north
  fr(stop, 0); P('box', '#e8e6dc', -RH / 2, .013, 0, RH, .012, .45);
  const g1 = gx ? gx.s + gx.hw : -1e9;              // the north edge of E Gadsden St
  for (const sa of [stop - 6, Math.max(stop - 30, g1 + 3.5)]){ arrow(sa, -2.2, -1); arrow(sa, 2.2, 1); }
  const b = sAt(WD.b), open = s => !XS.some(x => Math.abs(s - x.s) < x.hw + 1.5);
  for (let s = b + 2; s < stop - 10; s += 12) if (open(s) && open(s + 3)){ fr(s + 1.5, 0); P('box', '#e8e6dc', 0, .013, 0, .12, .012, 3); }
  fr(stop - 5, 0); P('box', '#e8e6dc', 0, .013, 0, .12, .012, 10);
  // the median: yellow chevrons where it is painted, then a raised one with crape myrtles up to the crosswalk
  const xm = -(RH + WIDE.med / 2);
  for (let s = b - 14; s < stop - 32; s += 3.2){ const w = wid(stopAt(s)) * WIDE.med; if (w < .6 || !open(s)) continue; fr(s, -(RH + w / 2)); P('box', '#d8b23a', 0, .014, 0, .12, .012, w * 1.5, 0, .75, 0); }
  const m0 = Math.max(stop - 30, g1 + 2.5), m1 = stop + .8; fr((m0 + m1) / 2, xm);
  P('box', '#b9b6ac', 0, .08, 0, WIDE.med - .25, .16, m1 - m0); P('box', '#6a5038', 0, .17, 0, WIDE.med - .65, .03, m1 - m0 - .6);
  fr(m0, xm); P('cyl', '#b9b6ac', 0, .08, 0, (WIDE.med - .25) / 2, .16, (WIDE.med - .25) / 2);
  for (let s = m0 + 4; s < m1 - 2; s += 6.5) crape(s, xm, 0);
  // cars along Cervantes on their green, both ways
  for (const [ds, v, kind, col, x0] of [[-7.6, 11, 'sedan', '#26282c', -60], [-4.2, 12.5, 'suv', '#c8c2b4', 40], [4.2, -12, 'hatch', '#8a1e22', 70], [7.6, -10.5, 'van', '#e8e8e6', -20]]){
    const m = new THREE.InstancedMesh(carGeo(kind), paintMat(), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(col)); m.castShadow = true; m.frustumCulled = false;
    at(cx.s + ds); m.rotation.y = yawOf(tf) + (v > 0 ? -Math.PI / 2 : Math.PI / 2); W.LG.add(m); cross.push({m, s:cx.s + ds, v, x:x0});
  }
}
// A white lane arrow at (s, x): straight ahead with a turn to the side sd.
function arrow(s, x, sd){
  fr(s, x); const c = '#e8e6dc';
  P('box', c, 0, .013, .6, .16, .012, 2.6); P('box', c, 0, .013, -1.1, .5, .012, .5, 0, Math.PI / 4, 0);
  P('box', c, sd * .45, .013, .15, .9, .012, .16, 0, sd * -.5, 0); P('box', c, sd * .95, .013, -.1, .45, .012, .45, 0, Math.PI / 4, 0);
}
export function tickEnd(dt){
  const t = G.time || 0; for (const b of blinks) b.m.visible = ((t * 1.5 + b.ph) % 1) < .5;
  if (cross.length && G.ps > END.s - 320) for (const c of cross){ c.x += c.v * dt; if (c.x > 170) c.x -= 340; if (c.x < -170) c.x += 340; worldAt(c.s, c.x, 0, c.m.position); }
  if (G.st !== 'play' || !END.s) return;
  const d = END.s - G.ps;
  if (d < 26){ const v = Math.max(1.3, Math.sqrt(2 * 2.4 * Math.max(0, d))); if (G.pv > v) G.pv = v; }   // coast to a stop behind the cars
  if (d <= 0){ G.ps = END.s; G.pv = 0; END.hold += dt; if (END.hold > .8) finishLevel(); }               // a moment stopped at the light, then the card
}
