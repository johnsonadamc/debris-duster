// E Cervantes St from N 19th Ave down to Bayou Texar, over the bridge and up to Perry Ave: the start of Scenic Highway,
// rebuilt stop by stop from Adam's third photo set for this street (e_cervantes_streetview.zip: 56 stops about 10 to 20 m
// apart, a left, center and right shot each; stopS(k) is stop k's place on the track). West to east: the white bungalow
// behind its low wall at 19th, the brick ranch and the long hedge, the wood fence under the oaks, the villa's lawn and
// palms with the green pipe railing along the walk, the causeway, then the bridge itself (two concrete spans with a median
// barrier between them, stained parapets topped by a dark green railing, three-globe lamps on pedestals), the east
// causeway with its crosswalk and brick refuge, the iron-fenced lawn, Bayou Blvd and the white Spanish house, the brick
// restaurant under its oak, Stanley Ave and the service station, the teal cottages, the yellow drive-in and Perry Ave.
// Real business names are replaced with generic signs. Everything here draws from its own random stream (build.js swaps
// it in), so nothing in this file can move a pile or a hazard.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tr } from '../../world/track.js';
import { P, seg, fr, ground, TX, tex, defMat, signMat, flat } from '../12th-avenue/kit.js';
import { C, lotFrame, resLot, house, car, sign, shopBlock, lot, roof, win, fenceRun } from '../12th-avenue/buildings.js';
import { liveOak, crape, sabal, cedar, shrub, hedge, magnolia } from '../12th-avenue/flora.js';
import { palmetto } from '../12th-avenue/blocks-south.js';
import { sAt } from './route.js';
import { R, SH, WB, wide, shore, patch, sideRoad, roadFence } from './terrain.js';
import { F, sea, scrub, reeds, datePalm } from './zones.js';
import { pitch, boat, blade } from './landmarks.js';

const GREEN = '#1c6650', CONC = '#c6c3b8', GALV = '#aeb3b6';
const W1 = () => C.E.walk1;
// Meters east of the start (17th Ave) for each of the 56 stops, from their longitudes in stops.csv.
const EAST = [293, 303, 329, 348, 368, 387, 402, 423, 445, 468, 479, 503, 527, 538, 550, 561, 572, 584, 591, 602, 623, 633, 643, 653, 663, 678, 688, 698, 708, 723, 733, 753, 763, 773, 783, 793, 808, 818, 836, 847, 847, 870, 892, 915, 926, 949, 971, 982, 992, 1013, 1033, 1054, 1075, 1096, 1106, 1117];
export const RUN_E = 96;                       // game meters from the east abutment to Perry Ave (stop 56)
// Stop k (fractions allowed) on the track: 19th Ave (stop 1) to the west abutment (18), across the bridge to the east
// abutment (32), then on to Perry Ave (56). The street is squeezed to about a quarter of its length either side of the bridge.
export function stopS(k){
  const i = Math.max(0, Math.min(54, Math.floor(k) - 1)), e = EAST[i] + (EAST[i + 1] - EAST[i]) * (k - 1 - i), s0 = sAt(.19);
  return e <= 584 ? s0 + (e - 293) / 291 * (R.br0 - s0) : e <= 753 ? R.br0 + (e - 584) / 169 * (R.br1 - R.br0) : R.br1 + (e - 753) / 364 * RUN_E;
}

// ---- textures ----
const TXC = {}, MT = {};
const lcg = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tm = (name, tint = '#ffffff') => MT[name + tint] ||= new THREE.MeshLambertMaterial({map:TXC[name] || TX[name], color:tint, side:THREE.DoubleSide});
export function cervTextures(){
  if (TXC.deck) return;
  // the bridge deck: pale tined concrete, tire-darkened, an expansion joint once per repeat (8 m)
  TXC.deck = tex(256, 256, (g, w, h) => { const r = lcg(31); g.fillStyle = '#c6c3b8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++){ g.fillStyle = ['#c4c1b6', '#aeaba0', '#bfbcb2', '#a8a59a'][i % 4]; g.globalAlpha = .35; g.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 3); }
    g.globalAlpha = .1; g.fillStyle = '#6a685f'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    g.globalAlpha = .16; for (let i = 0; i < 26; i++){ g.fillStyle = '#55534c'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 9, 6 + r() * 22, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#5c5a52'; g.fillRect(0, 0, w, 3); g.fillStyle = '#d2cfc4'; g.fillRect(0, 3, w, 2); }, true);
  // parapet and barrier concrete: pale cap, dark weather streaks running down from it, chalky patches
  const stained = (seed, base, streak) => tex(128, 64, (g, w, h) => { const r = lcg(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++){ const x = r() * w, len = 14 + r() * 44, gr = g.createLinearGradient(0, 6, 0, 6 + len); gr.addColorStop(0, streak); gr.addColorStop(1, streak + '00'); g.fillStyle = gr; g.globalAlpha = .25 + r() * .5; g.fillRect(x, 6, 1 + r() * 5, len); }
    g.globalAlpha = .5; for (let i = 0; i < 12; i++){ g.fillStyle = '#e4e2d8'; g.fillRect(r() * w, 12 + r() * 40, 6 + r() * 16, 3 + r() * 8); }
    g.globalAlpha = 1; g.fillStyle = '#d0cdc2'; g.fillRect(0, 0, w, 7); g.fillStyle = '#8e8b82'; g.fillRect(0, 7, w, 1); g.fillRect(0, h - 5, w, 5); g.fillStyle = '#7c7a72'; g.fillRect(0, 0, 1, h); }, true);
  defMat('parapet', new THREE.MeshLambertMaterial({map:stained(7, '#aaa79b', '#55534c')}));
  defMat('jersey', new THREE.MeshLambertMaterial({map:stained(19, '#c9c6bb', '#77756c')}));
  // the railing on the parapet: square top and bottom rails, slim balusters that bow out and back in pairs
  defMat('brail', new THREE.MeshLambertMaterial({alphaTest:.5, side:THREE.DoubleSide, map:tex(128, 64, (g, w, h) => { g.strokeStyle = g.fillStyle = GREEN; g.fillRect(0, 0, w, 6); g.fillRect(0, 12, w, 3); g.fillRect(0, h - 6, w, 6); g.lineWidth = 2.6;
    for (let i = 0; i < 16; i++){ const x = 2 + i * 8, d = 1; g.beginPath(); g.moveTo(x, 6); g.bezierCurveTo(x, 30, x + d * 2.6, 34, x + d * 2.2, 46); g.bezierCurveTo(x + d * 1.6, 54, x, 54, x, h - 6); g.stroke(); } }, true)}));
  TXC.gore = tex(64, 64, (g, w, h) => { g.fillStyle = '#5a5b5e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8b23a'; g.lineWidth = 7; for (let k = -64; k < 128; k += 32){ g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); } }, true);
  TXC.paver = tex(64, 64, (g, w, h) => { const r = lcg(5); g.fillStyle = '#7a4034'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8 - 8; x < w; x += 16){ g.fillStyle = ['#9a4e3e', '#a85a44', '#8c4638', '#b0624a'][r() * 4 | 0]; g.fillRect(x + 1, y + 1, 14, 6); } }, true);
  const diamond = (name, draw) => signMat(name, 64, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4); g.translate(-32, -32); draw(g); g.restore(); });
  diamond('pedx', g => { g.fillStyle = '#111'; g.beginPath(); g.arc(33, 15, 5, 0, 7); g.fill(); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, 23); g.lineTo(30, 38); g.lineTo(22, 52); g.moveTo(30, 38); g.lineTo(40, 52); g.moveTo(22, 30); g.lineTo(42, 30); g.stroke(); });
  signMat('next1', 64, 32, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#111'; g.font = 'bold 12px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('NEXT', 32, 14); g.fillText('1 MILE', 32, 27); });
  signMat('objmark', 32, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let y = -32; y < h + 32; y += 20){ g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 22); g.lineTo(w, y + 32); g.lineTo(0, y + 10); g.fill(); } });
  signMat('nopark', 48, 64, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8202a'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#c8202a'; g.font = 'bold 13px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('NO', 24, 22); g.fillText('PARK', 24, 38); g.fillText('ING', 24, 54); });
  signMat('spd35', 48, 64, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#111'; g.font = 'bold 9px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('SPEED', 24, 14); g.fillText('LIMIT', 24, 24); g.font = 'bold 30px Arial, sans-serif'; g.fillText('35', 24, 54); });
  signMat('histmark', 128, 96, (g, w, h) => { g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8d8a0'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#f0e2b0'; g.textAlign = 'center'; g.font = 'bold 22px Georgia, serif'; g.fillText('BAYOU', 64, 34); g.fillText('TEXAR', 64, 58); g.font = '10px Georgia, serif'; g.fillText('CITY OF PENSACOLA', 64, 80); });
  // lane paint that needs a cut-out: the bike lane figure and arrow
  defMat('bikesym', new THREE.MeshLambertMaterial({alphaTest:.5, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, map:tex(32, 96, (g, w, h) => { g.strokeStyle = g.fillStyle = '#e6e6de'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, 4); g.lineTo(16, 26); g.moveTo(8, 12); g.lineTo(16, 3); g.lineTo(24, 12); g.stroke();
    for (const x of [9, 23]){ g.beginPath(); g.arc(x, 66, 6, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(9, 66); g.lineTo(14, 54); g.lineTo(22, 54); g.lineTo(23, 66); g.moveTo(14, 54); g.lineTo(17, 66); g.lineTo(22, 54); g.stroke(); g.beginPath(); g.arc(17, 46, 3, 0, 7); g.fill(); })}));
}

// ---- pieces ----
// A strip of ground along the track from s0 to s1 between offsets fa and fb (numbers or functions of s), at height y above
// the road. Unlike the kit's strip() its edges can swing, which the tapers at the bridge need. One mesh per call.
function vstrip(s0, s1, fa, fb, y, mat, uw = 0, vrep = 8, step = 1.5){
  const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil((s1 - s0) / step)), f = v => typeof v === 'function' ? v : () => v, A = f(fa), B = f(fb);
  for (let i = 0; i <= n; i++){
    const s = s0 + (s1 - s0) * i / n; at(s); const a = A(s), b = B(s);
    pos.push(tp.x + tr.x * a, tp.y + y, tp.z + tr.z * a, tp.x + tr.x * b, tp.y + y, tp.z + tr.z * b); uv.push(uw ? a / uw : 0, s / vrep, uw ? b / uw : 1, s / vrep);
    if (i < n){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); ground(g, mat);
}
const Y0 = .04;                                 // the tapers' pavement lies on the verge, so it sits a touch above the ground
const line = (s0, s1, fx, col, w = .12, y = Y0 + .013) => vstrip(s0, s1, s => fx(s) - w / 2, s => fx(s) + w / 2, y, flat(col));
const mix = (a, b, t) => a + (b - a) * t;
// Green two-rail pipe fence along x = fx(s) (the causeway walks, the villa's lawn).
function pipeRail(s0, s1, fx, bent = 0){
  const n = Math.max(1, Math.round((s1 - s0) / 2.4)), d = (s1 - s0) / n;
  for (let i = 0; i <= n; i++){
    const s = s0 + i * d, x = fx(s), hit = bent && i % 7 === 3; fr(s, x);
    P('cyl', GREEN, 0, .55, 0, .045, 1.1, .045, hit ? .3 : 0, 0, hit ? .35 : 0);
    if (i < n){ const dx = fx(s + d) - x; for (const y of [1.06, .56]) seg(GREEN, 0, y, 0, dx, y - (hit ? .25 : 0), -d, .035, .035, 'cyl5'); }
  }
}
// Limestone rip-rap tumbled down a bank: from the top of the bank at fx(s) to about reach meters out.
const ROCKS = ['#b8b4a6', '#a8a496', '#c6c2b4', '#9c988c', '#d0ccbe'];
function riprap(s0, s1, sd, fx, reach = 6, dens = 2.6){
  for (let s = s0; s < s1; s += 1 / dens){ const r = rr(.3, .75); fr(s + rr(-.3, .3), sd * (fx(s) + rr(.2, reach)), -.05); P('ico', pickA(ROCKS), 0, r * .3, 0, r, r * rr(.55, .8), r * rr(.8, 1.2), rr(-.4, .4), rng() * 6, rr(-.4, .4)); }
}
function post(x, z, text, y = 2.3, w = .7, h = .7, face = 0){ P('cyl', '#8a8e92', x, y / 2 + .2, z, .035, y + .4, .035); P('box', text, x, y, z + .03, w, h, .03, 0, face, 0); }

// ---- the road through the bridge and its tapers ----
function paving(){
  const rh = W.rh, f = s => wide(s) / WB, L = s => -(rh + wide(s));
  const XM = -(rh + .42);                                       // the median barrier's center line on the bridge
  // asphalt on the causeways and concrete on the two spans: one mesh each
  for (const [a, b] of [[R.z0, R.br0], [R.br1, R.z1]]) vstrip(a, b, L, rh, Y0, tm('asph'), 5, 5);
  vstrip(R.br0, R.br1, -(rh + WB), rh + .06, Y0, tm('deck'), 8, 8);
  // paint. The double yellow splits: the rider's side follows the barrier, the westbound side swings out past it, with a hatched gore between
  const yE = s => mix(.14, XM + .62, f(s)), yW = s => mix(-.14, XM - .62, f(s));
  line(R.z0, R.z1, yE, '#d8b23a'); line(R.z0, R.z1, yW, '#d8b23a');
  vstrip(R.z0 + 5, R.br0 - 2.5, s => yW(s) + .06, s => yE(s) - .06, Y0 + .012, tm('gore'), 1.2, 1.2); vstrip(R.br1 + 2.5, R.z1 - 5, s => yW(s) + .06, s => yE(s) - .06, Y0 + .012, tm('paver'), .8, .8);   // brick-red east of the bridge
  line(R.z0, R.z1, s => L(s) + .36, '#e2e2da'); line(R.z0, R.z1, s => mix(rh - .36, rh - .95, f(s)), '#e2e2da');
  for (let s = Math.ceil((R.z0 - 2) / 9) * 9; s < R.z1; s += 9) for (const fx of [t => mix(2.5, 0, f(t)), t => mix(-2.5, XM - .62 - (WB - 1.2) / 2, f(t))]) line(Math.max(s, R.z0), Math.min(s + 3, R.z1), fx, '#e2e2da', .11);
  // the left curb and walk follow the pavement out and back
  for (const [a, b] of [[R.z0, R.br0 - 3], [R.br1 + 3, R.z1]]){ vstrip(a, b, s => L(s) - .2, L, .14, flat('#b3b1a8')); vstrip(a, b, s => L(s) - SH, s => L(s) - .2, .12, tm('walk'), 0, 4); }
  return XM;
}

// ---- the bridge ----
function lamp(x, lost = 0, lean = 0){
  P('box', 'parapet', x, .72, 0, .8, 1.44, .8); P('box', CONC, x, 1.48, 0, .92, .09, .92);
  if (lean){ seg(GREEN, x, 1.5, 0, x + lean * 1.6, 3.6, .9, .1, .07, 'cyl5'); P('box', GREEN, x + lean * 1.7, 3.7, 1, .09, .09, 1.7, .5, 0, lean * .6); return; }
  P('box', GREEN, x, 1.74, 0, .3, .46, .3); P('cyl', GREEN, x, 3.1, 0, .075, 2.3, .075); P('box', GREEN, x, 3.72, 0, .09, .09, 1.74);
  for (const k of [-1, 1]) seg(GREEN, x, 3.3, 0, x, 3.7, k * .72, .035, .035, 'cyl5');
  for (const [z, y, n] of [[-.87, 3.8, 1], [.87, 3.8, 2], [0, 4.28, 0]]){
    P('cone', GREEN, x, y + .08, z, .2, .2, .2, Math.PI); if (lost === n) continue;
    P('sph', '#f6f4ea', x, y + .34, z, .3, .27, .3); P('cone', GREEN, x, y + .62, z, .17, .1, .17);
  }
}
function bridge(XM){
  const rh = W.rh, a = R.br0 - 3, b = R.br1 + 3, XR = rh + .31, XL = -(rh + WB + .31), dmg = C.dmg, n = Math.round((b - a) / 3), d = (b - a) / n;
  for (let i = 0; i < n; i++){
    const s = a + i * d, p = pitch(s), dy = Math.tan(p) * d / 2, z = -d / 2; fr(s, 0);
    for (const x of [XL, XR]){
      P('box', 'parapet', x, .43 + dy, z, .5, .86, d + .02, p);
      const bent = dmg && x === XR && i === 14;                // one panel of railing pushed over by the surge
      if (!(dmg && x === XL && i === 22)) P('box', 'brail', x + (bent ? .25 : 0), 1.2 + dy - (bent ? .12 : 0), z, .05, .68, d + .02, p, 0, bent ? -.7 : 0);
      P('box', GREEN, x, 1.22, 0, .1, .76, .1);
    }
    for (const k of [-1, 1]) P('box', 'jersey', XM + k * .1, .43 + dy, z, .22, .88, d + .02, p, 0, k * .19);
  }
  // sloped end blocks where the parapets and the barrier run out on the causeways
  for (const [s, dir] of [[a, 1], [b, -1]]){ fr(s, 0); for (const x of [XL, XR]) P('box', 'parapet', x, .2, dir * .9, .5, .7, 2, dir * .32); P('box', GREEN, XR, 1.22, 0, .1, .76, .1); P('box', GREEN, XL, 1.22, 0, .1, .76, .1);
    // guardrail-faced crash cushion on the barrier's nose, a striped marker facing traffic
    for (const k of [-1, 1]){ P('box', GALV, XM + k * .36, .52, dir * 2.6, .07, .34, 5); P('box', '#8e9296', XM + k * .4, .52, dir * 2.6, .03, .1, 5); }
    for (let k = 0; k < 4; k++) P('cyl', '#2a2c2e', XM, .42, dir * (.9 + k * 1.2), .3, .8, .3);
    P('box', GALV, XM, .5, dir * 5.2, .8, .7, .1); P('box', 'objmark', XM, 1.25, dir * 5.26, .32, .64, .03); P('cyl', '#8a8e92', XM, .6, dir * 5.24, .03, 1.2, .03);
  }
  // under the deck: fascia girders, and a pile bent under each pair of lamps
  for (let s = R.br0; s < R.br1 - .5; s += 6){ const p = pitch(s), L = Math.min(6, R.br1 - s); fr(s, 0); P('box', '#a29f95', (XL + XR) / 2, -.76 + Math.tan(p) * L / 2, -L / 2, XR - XL + .6, 1.3, L + .04, p); }
  const nl = Math.round((R.br1 - R.br0 - 8) / 20.5), dl = (R.br1 - R.br0 - 8) / nl;
  for (let i = 0; i <= nl; i++){
    const s = R.br0 + 4 + i * dl; fr(s, 0); const h = tp.y;
    for (let k = 0; k < 6; k++) P('cyl', '#9a978e', XL + .8 + k * (XR - XL - 1.6) / 5, -h / 2 - .7, 0, .42, h + 1, .42);
    P('box', '#98958c', (XL + XR) / 2, -1.75, 0, XR - XL + .4, .7, 1.2);
    lamp(XR, dmg && i % 3 === 1 ? 1 + i % 2 : 0); lamp(XL, dmg && i % 4 === 2 ? 2 : 0, dmg && i === 3 ? -1 : 0);
  }
}

// ---- the causeways: walks, pipe railings, rip-rap ----
function causeways(){
  const rh = W.rh, dmg = C.dmg, LW = s => rh + wide(s) + SH + .35, RW = () => W1() + .35;
  const bank = (s, sd) => shore(s, sd) + rh;
  pipeRail(stopS(10), R.br0 - 3.2, RW, dmg); pipeRail(stopS(13), R.br0 - 3.2, s => -LW(s));
  pipeRail(R.br1 + 3.2, stopS(35.6), RW); pipeRail(stopS(36.2), stopS(37), RW); pipeRail(R.br1 + 3.2, stopS(36.4), s => -LW(s), dmg);
  riprap(R.br0 - 15, R.br0, 1, s => bank(s, 1)); riprap(R.br0 - 27, R.br0, -1, s => bank(s, -1));
  riprap(R.br1, R.br1 + 17, 1, s => bank(s, 1)); riprap(R.br1, R.br1 + 20, -1, s => bank(s, -1));
}

// ---- plants and street furniture the kits don't have ----
// Eastern red cedar (the dark, ragged trees on the causeway banks).
function redCedar(s, x, h = 5){ fr(s, x, 0, rng() * 6); P('trunk', '#4a4038', 0, h * .2, 0, .14, h * .4, .14); for (let i = 0; i < 4; i++){ const t = i / 3, r = (1.5 - t * 1.05) * h / 5; P('spray', pickA(['#2c4630', '#31502f', '#28402c']), rr(-.2, .2), h * (.3 + t * .62), rr(-.2, .2), r * 1.2, h * .26, r * 1.2, 0, rng() * 3, 0); } P('ico', '#22341f', 0, h * .5, 0, h * .14, h * .34, h * .14); }
// Italian cypress: a thin dark column.
function cypress(x, z, h = 5){ P('cone', '#2a4a2c', x, h / 2, z, .5, h, .5); P('cone', '#34562f', x + .05, h * .42, z, .56, h * .7, .56); }
// Wax myrtle: the pale, rounded shrub on the banks.
function myrtle(s, x, r = 1.5){ fr(s, x, 0, rng() * 6); for (let i = 0; i < 3; i++) P('blob', pickA(['#6f8c44', '#7a9648', '#62803e']), rr(-.6, .6) * r, r * rr(.55, .8), rr(-.6, .6) * r, r * rr(.7, 1), r * rr(.7, .95), r * rr(.7, 1), 0, rng() * 3, 0); }
// Wild thicket (the overgrown lots and causeway banks): ragged leaf sprays at all heights, no clipped shapes.
function thicket(s, x, h = 3){ fr(s, x, 0, rng() * 6); const n = 4 + (rng() * 3 | 0); P('ico', '#263a22', 0, h * .3, 0, h * .5, h * .34, h * .5);
  for (let i = 0; i < n; i++){ const r = rr(.9, 1.6) * h / 3; P('spray', pickA(['#3f5c2c', '#4a6a30', '#587a36', '#6e8a40', '#34502a', '#7a8a44']), rr(-1.3, 1.3) * h / 3, rr(.25, 1) * h * rr(.5, 1), rr(-1.3, 1.3) * h / 3, r, r * rr(.7, 1.2), r, rr(-.3, .3), rng() * 3, 0); }
  if (rng() < .35) seg('#5a5046', 0, 0, 0, rr(-.5, .5), h * 1.25, rr(-.5, .5), .07, .03); }
// Pampas grass: a mound of blades with pale plumes standing over it.
function pampas(s, x){ fr(s, x, 0, rng() * 6); P('blob', '#7c8a4c', 0, .5, 0, 1, .7, 1); for (let i = 0; i < 6; i++){ const a = i / 6 * 6.283 + rr(-.3, .3), r = rr(.2, .7); seg('#d6ceae', Math.cos(a) * r * .4, .6, Math.sin(a) * r * .4, Math.cos(a) * r, rr(1.3, 1.8), Math.sin(a) * r, .015, .05, 'cyl5'); } }
// Sago palm: a squat trunk under a flat rosette.
function sago(x, z){ P('cyl', '#5a4a38', x, .3, z, .22, .6, .22); for (let i = 0; i < 9; i++){ const a = i / 9 * 6.283; P('plume', '#3f6234', x + Math.cos(a) * .55, .75, z + Math.sin(a) * .55, .35, 1.2, .12, Math.PI / 2 + .25, Math.PI / 2 - a, 0); } }
// Cobra-head streetlight on its own pole, arm reaching toward the road (local -x).
function cobra(x, z, h = 8){ P('cyl', GALV, x, h / 2, z, .09, h, .09); seg(GALV, x, h - .2, z, x - 2.2, h + .25, z, .05, .05, 'cyl5'); P('box', '#8e9296', x - 2.5, h + .22, z, .7, .14, .3); }
// Galvanized steel riser pole (stops 13 and 44): fat tube, conduits up one face, a short arm with insulators.
function steelPole(x, z, h = 13){ P('cyl', GALV, x, h / 2, z, .26, h, .26); for (const k of [-.14, 0, .14]) P('cyl', '#9aa0a4', x - .27, 2.6, z + k, .05, 5.2, .05); P('box', GALV, x, h - .6, z, .14, .14, 2.6); for (const k of [-1.2, 0, 1.2]) P('cyl', '#cfd6d8', x, h - .35, z + k, .06, .4, .06); }
// Three transformers on a platform between two wood poles (stop 46).
function transformerBank(x, z){ for (const k of [-1.3, 1.3]){ P('taper', '#6a5a46', x, 5, z + k, .17, 10, .17); P('box', '#5e4e3a', x, 9.2, z + k, 2.2, .12, .12); } P('box', '#5e4e3a', x, 5.4, z, .3, .16, 3); P('box', '#5e4e3a', x, 9.4, z, .14, .14, 3); for (const k of [-.85, 0, .85]){ P('cyl', '#b9bec2', x, 6.1, z + k, .3, 1.1, .3); P('cyl', '#cfd6d8', x, 6.8, z + k, .06, .3, .06); } }
// A business sign on a tall post by the walk: a white box with one or two lines.
function pylon(x, z, lines, h = 6, bg = '#f4f2ec', fg = '#1f5a4c', w = 2.4){ P('box', '#e8e6de', x, h / 2, z, .22, h, .22); lines.forEach((t, i) => P('box', sign(t, bg, fg), x, h - .5 - i * 1.02, z, .26, .92, w)); }
// A window with a round head (the Spanish house, the restaurant). Wall faces local -x.
function arch(x, y, z, w = 1, h = 1.6, trim = '#e8e4da'){ P('box', trim, x - .02, y, z, .06, h + .12, w + .16); P('cyl', trim, x - .02, y + h / 2, z, w / 2 + .08, .06, w / 2 + .08, 0, 0, Math.PI / 2); P('box', 'glass', x - .05, y, z, .05, h, w); P('cyl', 'glass', x - .05, y + h / 2, z, w / 2, .05, w / 2, 0, 0, Math.PI / 2); }
// Plants over a band of one side, kept off the water: mix is a list of [weight, fn(s, x)].
function band(s0, s1, sd, near, deep, step, mixes){
  const tot = mixes.reduce((p, m) => p + m[0], 0);
  for (let s = s0 + rr(0, step); s < s1; s += rr(step * .6, step * 1.4)){
    const n = typeof near === 'function' ? near(s) : near, far = Math.min(n + deep, shore(s, sd) != null ? shore(s, sd) + W.rh - 1.2 : 1e9); if (far < n + .4) continue;
    let r = rng() * tot, f = mixes[0][1]; for (const m of mixes){ r -= m[0]; if (r <= 0){ f = m[1]; break; } } f(s, sd * rr(n, far));
  }
}
const OAK = (s, x) => liveOak(s, x, rr(.8, 1.2), rr(.1, .6), C.dmg), SAB = (s, x) => sabal(s, x, C.dmg), SCR = (s, x) => scrub(s, x, rr(.8, 1.2)), PMT = (s, x) => palmetto(s, x), THK = (s, x) => thicket(s, x, rr(2.2, 3.6)), THT = (s, x) => thicket(s, x, rr(3.4, 5)), MYR = (s, x) => myrtle(s, x, rr(1, 1.7));
// Painted cross street on side sd (or both) with its name blade and stop sign.
function cross(s, name, sides = [-1, 1], w = 7, L = 70){ for (const sd of sides) sideRoad(s, sd, w, L, 'asph', blade(name)); }

// ---- west of the bayou: N 19th Ave down to the water (stops 1 to 17) ----
function west(){
  const rh = W.rh, dmg = C.dmg, X1 = W1(), LW = s => rh + wide(s) + SH + .35;
  cross(stopS(1), 'N 19TH AVE');
  // right (south). Two cottages short of 19th, then the white hip-roofed bungalow on the corner behind its low white wall (stops 1, 2)
  resLot(74, 1, 'cott', {yard:6, fence:''}); resLot(89, 1, 'bung', {yard:6, noDrive:true, fence:''});
  resLot(117.5, 1, 'bung', {yard:5, noDrive:true, fence:'', o:{w:11, d:11, wall:'#f4f4f0', mat:'siding', roof:'hip', rise:2.5, raise:.7, porch:'part', cols:'post', rail:true, rc:'shing#a2a49c', tarp:!!dmg, board:false, chimney:false, door:'#2a2c30'}});
  roadFence(112, 124, X1 + .7, 'wall', .8, 0); roadFence(125.6, 134, X1 + .7, 'wall', .7, 0);
  // the new white farmhouse with the black garage door, and its white garage (stops 3, 4)
  lotFrame(129.5, 1, X1 + 7 + 5); house({w:8, d:10, wall:'#f6f6f2', mat:'siding', trim:'#26282a', roof:'front', rise:3.6, raise:.3, rc:'shing#2e3034', door:'#26282a', porch:''});
  P('box', '#1e2022', -5.04, 1.25, F(1) * -2.3, .06, 2.2, 2.8); P('box', '#f6f6f2', 3, 1.4, F(1) * 6.6, 5, 2.8, 4.4); P('gable', '#f6f6f2', 3, 2.8, F(1) * 6.6, 4.4, 1.5, 5, 0, Math.PI / 2, 0); for (const k of [-1, 1]) P('box', 'shing#2e3034', 3, 3.5, F(1) * 6.6 + k * 1.18, 5.4, .12, 2.8, k * .6, 0, 0);
  // the tall clipped hedge with the bluff's trees over it (stops 5 to 8), a streetlight, the drive and its cabbage palms
  roadFence(134.6, 146.2, X1 + 1.3, 'hedge', 2.5, 0); liveOak(138, X1 + 7, 1.1, .5, dmg); liveOak(144.5, X1 + 8, 1.2, .6, dmg);
  lotFrame(141, 1, X1 + .5); cobra(0, 0);
  for (const [s, x] of [[147.2, 2], [148.6, 4.5], [150.5, 2.6]]) sabal(s, X1 + x, dmg);
  // the yellow Cape Cod with its dormers, set back (stop 9)
  lotFrame(150.5, 1, X1 + 13 + 4.5); house({w:8, d:9, wall:'#ead27c', mat:'siding', roof:'side', rise:3.2, raise:.4, rc:'shing#5a5c60', porch:'', door:'#f2f0e8'}); for (const z of [-2, 2]){ P('box', '#ead27c', -2.6, 4.7, z, 1.6, 1.3, 1.3); P('gable', 'shing#5a5c60', -2.6, 5.35, z, 1.6, .7, 1.9, 0, Math.PI / 2, 0); P('box', 'glass', -3.42, 4.7, z, .05, .8, .7); }
  // the villa's lawn running down to the bayou behind the green pipe railing: Canary palms, cabbage palms, pampas grass (stops 10 to 16)
  for (const [k, x] of [[10.6, 6], [12.2, 10]]) datePalm(stopS(k), X1 + x);
  for (const [k, x] of [[11, 14], [12.2, 12], [14, 5], [14.8, 11]]) sabal(stopS(k), X1 + x, dmg);
  for (const k of [13.1, 14.3, 15.3]) pampas(stopS(k), X1 + rr(2.2, 4));
  lotFrame(stopS(10.9), 1, X1 + 1.6); P('box', '#f2f2ee', 0, 1.1, 0, .06, .9, 1.1); P('box', sign('FOR SALE', '#f2f2ee', '#1f4a7a', 'bold 30px Arial, sans-serif'), -.04, 1.2, 0, .02, .4, 1); for (const z of [-.5, .5]) P('box', '#f2f2ee', 0, .5, z, .07, 1, .07);
  villa(stopS(13.8), X1 + 34);
  // the brown marker sign and the dark cedar at the abutment (stops 15 to 17)
  lotFrame(stopS(15.6), 1, X1 + 1.5); for (const z of [-.5, .5]) P('box', '#4a3020', 0, .8, z * .7, .08, 1.6, .08); P('box', 'histmark', -.06, 1.25, 0, .05, .62, .86);
  redCedar(stopS(16.7), X1 + 1.8, 3.6); myrtle(stopS(16), X1 + 2, 1);
  // left (north). The brick ranch behind its circular drive, sago palm and cypress columns (stops 3 to 5)
  resLot(121.5, -1, 'ranch', {yard:12, noDrive:true, fence:'', o:{w:15, d:9, wall:'brk#a8684e', mat:'', roof:'hip', rise:1.7, rc:'shing#7a6a58', carport:false, picture:true, shutters:'#f2f0e8', tarp:false, board:false}});
  lotFrame(121.5, -1, X1 + 6); P('disc', '#c9c6bd', 0, .07, 0, 5.2, 1, 6.4); P('disc', '#7f9a55', 0, .1, 0, 2.9, 1, 3.9); sago(0, 0); for (const z of [-5.4, -4.2, 4.6]) cypress(5.2, z, rr(4.2, 5.4));
  for (let z = -8; z <= 8; z += 1.5) if (Math.abs(z) > 6.6) shrub(-4.6, 0, z, rr(.6, .9));
  sabal(113.5, -(X1 + 3), dmg); sabal(115, -(X1 + 9), dmg);
  // the big oak, the gravel drive, the low brick planter and the brick mailbox pillar (stops 5 to 7)
  liveOak(129.5, -(X1 + 6), 1.3, .7, dmg); sideRoad(134.2, -1, 3.2, 18, 'sand');
  lotFrame(137, -1, X1 + .9); P('box', 'brk#8a4a3a', 0, .3, -1.2, .5, .6, 3.4); for (let z = -2.6; z < .4; z += .9) shrub(0, .5, z, .45); P('box', 'brk#8a4a3a', -.2, .65, -4.6, .55, 1.3, .55); P('box', '#2a2c30', -.2, 1.05, -4.6, .57, .22, .3);
  for (const z of [1.6, 3.2]){ P('box', '#f2f0e8', .3, .35, z, .5, .7, .5); P('cone4', '#f2f0e8', .3, 1.35, z, .22, 1.3, .22); }
  // the long weathered board fence under the huge oaks (stops 7 to 9)
  roadFence(139.6, 150.4, -(X1 + .9), 'wood', 1.9, dmg, ['#b3a68e', '#a89a80', '#bcb09a', '#9c8e76']); liveOak(142, -(X1 + 6.5), 1.35, .75, dmg); liveOak(148, -(X1 + 7.5), 1.2, .6, dmg);
  // the overgrown lot: vines, scrub, palmetto, a big oak (stops 9 to 12), thinning to the scrub bank of the causeway
  band(150.6, stopS(12.4), -1, s => LW(s) + 1.2, 13, 1.1, [[5, THK], [3, THT], [2, PMT], [1, SAB]]);
  liveOak(stopS(11.4), -(LW(stopS(11.4)) + 5.5), 1.15, .5, dmg);
  band(stopS(12.4), R.br0 - 2, -1, s => LW(s) + .8, 6, 1.6, [[3, PMT], [2, MYR], [2, (s, x) => thicket(s, x, rr(1.4, 2.2))]]);
  // the galvanized riser pole, a No Parking sign and the clump of cabbage palms where the water opens up (stops 13, 14)
  { const s = stopS(13.4); fr(s, -(LW(s) + .7)); steelPole(0, 0); fr(s + 2, -(LW(s + 2) - 1.2)); post(0, 0, 'nopark', 2, .45, .6); for (const [ds, dx] of [[3, 1.4], [3.9, 2.6], [5, 1.2], [5.6, 2.9]]) sabal(s + ds, -(LW(s + ds) + dx), dmg); }
  myrtle(stopS(15.7), -(LW(stopS(15.7)) + 1.3), 1.5); myrtle(stopS(17), -(LW(stopS(17)) + 1), 1.2);
  // bike lane figures in the right lane
  for (const s of [114, 160.5]){ fr(s, rh - 1.2); P('plane', 'bikesym', 0, .03, 0, .8, 1, 2.6); }
}
// The white Mediterranean villa on the point (stops 10 to 20): two floors under red tile, arched openings, a tower.
function villa(s, X){
  const WALL = '#f3eee0', TILE = 'tile#b8482e'; sea(s, X + 6, 0, 1.2);        // it stands on its own point across the cove
  P('box', '#cdc3a0', 0, -1.05, 2, 30, .5, 36); P('box', '#6f9a4e', 0, -.6, 2, 26, 1.2, 32); for (const [x, z] of [[-10, -10], [-11, 12], [8, -13]]){ P('cyl', '#6e6252', x, 2.2, z, .22, 4.4, .22); P('spray', '#4d6e3a', x, 4.8, z, 1.7, 1.2, 1.7); }
  P('box', WALL, 0, 3.1, 0, 11, 6.2, 16); roof('hip', 11, 16, 6.2, 2, TILE, WALL, .6, C.dmg ? 1 : 0);
  P('box', WALL, -1.5, 2, 11, 8, 4, 6); roof('hip', 8, 6, 4, 1.5, TILE, WALL, .5); P('box', WALL, -6.4, 4, -4.5, 2.6, 8, 2.6); P('cone4', TILE, -6.4, 8.6, -4.5, 2.4, 1.3, 2.4);
  for (const z of [-1.8, .6, 3, 5.4]) arch(-5.5, 1.5, z, 1.3, 2); for (const z of [-1.2, 1.8, 4.8]) win(-5.5, 4.6, z, -1, 0, '#e8e2d2', 1.1, 1.5);
  P('box', '#d8cfb8', -6.2, 3.2, 1.8, 1.4, .14, 9); P('box', 'iron', -6.9, 3.75, 1.8, .04, 1, 9);
  for (const z of [-7, -3, 1, 5]) win(0, 4.6, z, 0, 0, '#e8e2d2', 1, 1.4);
}

// ---- east of the bayou: the causeway, Bayou Blvd, Stanley Ave, Perry Ave (stops 32 to 56) ----
function east(){
  const rh = W.rh, dmg = C.dmg, X1 = W1(), LW = s => rh + wide(s) + SH + .35, f = s => wide(s) / WB, XM = -(rh + .42);
  const SB = stopS(40), SS = stopS(47.3), SP = R.br1 + RUN_E;
  // the crosswalk on the causeway with its brick refuge between the two directions (stops 33 to 35)
  { const s = R.br1 + 11; fr(s, 0); for (let x = XM + 1.1; x < rh - .2; x += 1.2) P('box', '#e6e6de', x, Y0 + .02, 0, .6, .012, 2.8); for (let x = -(rh + wide(s)) + .7; x < XM - .9; x += 1.2) P('box', '#e6e6de', x, Y0 + .02, 0, .6, .012, 2.8);
    for (const z of [-3.4, 3.4]){ P('box', 'paver', XM, .09, z, 1.05, .18, 3.6); P('box', '#b3b1a8', XM, .08, z, 1.25, .16, 3.8); }
    fr(s - 3.4, rh + SH - .5); post(0, 0, 'pedx', 2.3, .58, .58); P('box', 'next1', 0, 1.82, .03, .5, .26, .03); fr(s + 1.6, rh + SH - .5); post(0, 0, 'pedx', 2.3, .58, .58);
    fr(s + 3, -(LW(s + 3) - .9), 0, Math.PI); post(0, 0, 'pedx', 2.3, .58, .58); }
  // right (south): red cedars over the rip-rap, then palms and wax myrtle where the fill widens (stops 32 to 36)
  redCedar(stopS(32.7), X1 + 1.7, 3.8); redCedar(stopS(33.3), X1 + 2.4, 3); myrtle(stopS(34.6), X1 + 1.8, 1.2);
  band(stopS(34.9), stopS(35.9), 1, X1 + 1.6, 10, 1.1, [[3, SAB], [3, PMT], [2, (s, x) => thicket(s, x, rr(1.4, 2.2))]]); band(stopS(35.9), stopS(37.2), 1, X1 + 1.4, 12, .8, [[4, THT], [4, THK], [1, SAB]]);
  for (const [k, x, h] of [[36.2, 3.4, 5.5], [36.8, 2.6, 5.8], [36.5, 7, 7]]) thicket(stopS(k), X1 + x, h);
  // the lawn inside the black iron fence under the huge oak, the bayou behind it (stops 37, 38)
  { const a = stopS(37) + .4, b = SB - 4.4; roadFence(a, b, X1 + .9, 'iron', 1.3, 0); liveOak((a + b) / 2 + .5, X1 + 8.5, 1.5, .8, dmg); for (const [t, x] of [[.2, 15], [.6, 19], [.95, 13]]) sabal(a + (b - a) * t, X1 + x, dmg); scrub(a + 1, X1 + 13); }
  cross(SB, 'BAYOU BLVD', [1], 7, 46);
  // the white Spanish house on the corner: red tile, arched openings, a balcony, iron fence and crape myrtles (stops 39 to 42)
  { const s = SB + 9.4; lotFrame(s, 1, X1 + 6.5 + 4.5); const WALL = '#f4f1e6', TILE = 'tile#b8482e';
    P('box', WALL, 0, 3.1, 0, 9, 6.2, 10); roof('hip', 9, 10, 6.2, 1.9, TILE, WALL, .7, dmg ? 1 : 0); P('box', WALL, 2.4, 7.4, 3.4, .8, 2.6, .8);
    P('box', WALL, -5.2, 1.6, 0, 1.5, 3.2, 7); P('box', TILE, -5.3, 3.3, 0, 1.9, .14, 7.4, 0, 0, .16); for (const z of [-2.2, 0, 2.2]) arch(-5.95, 1.3, z, 1.3, 1.8, WALL);
    for (const z of [-3.2, -1.1, 1.1, 3.2]) win(-4.5, 4.7, z, -1, 0, '#e8e2d2', 1, 1.5); P('box', 'iron', -6, 3.8, 0, .04, .9, 7);
    for (const x of [-2.4, 1.6]) for (const sg of [-1, 1]){ win(x, 4.7, sg * 5, 0, sg, '#e8e2d2', 1, 1.5); arch(x, 1.4, sg * 5.02, 1.1, 1.7, WALL); }
    roadFence(SB + 3.9, s + 6.2, X1 + .9, 'iron', 1.3, 0); for (const k of [-3.6, -.4, 3]) crape(s + k, X1 + 2.3, dmg); lotFrame(s, 1, X1 + 5.5); for (const z of [-4.4, 4.4]) cypress(0, z, 4.6);
    roadFence(s + 6.4, s + 10.2, X1 + .9, 'wall', 1, 0); }
  // the low brick restaurant with round-headed windows and bunting, its lot under a massive oak, brick apartments behind (stops 43 to 45)
  { const s = stopS(44.3); lot(s, 1, X1 + .6, X1 + 13, 12, .5); liveOak(s - 3, X1 + 6.5, 1.5, .7, dmg);
    lotFrame(s + .5, 1, X1 + 13.5 + 4); P('box', 'brk#8f4f3e', 0, 1.9, 0, 8, 3.8, 13); roof('flat', 8, 13, 3.8, 0, '', 'brk#8f4f3e'); for (const z of [-4.4, -2.2, 2.2, 4.4]) arch(-4, 1.5, z, 1.2, 1.7); P('box', '#3a2a22', -4.05, 1.1, 0, .06, 2.2, 1.3);
    P('box', sign('BAR & GRILL', '#2a2420', '#f0d890'), -4.06, 3.3, 0, .05, .6, 4.4); for (let k = 0; k < 9; k++) P('box', ['#b8262c', '#f4f2ec', '#26428a'][k % 3], -4.1, 2.72, -4.8 + k * 1.2, .04, .34, .7, 0, 0, 0);
    P('van', '#2f5fae', -8.5, 0, F(1) * 5, 1, 1, 1, 0, .3, 0);
    lotFrame(s + 1, 1, X1 + 33); P('box', 'brk#7d4a3c', 0, 3, 0, 8, 6, 22); roof('side', 8, 22, 6, 1.6, 'shing#4a4c50', 'brk#7d4a3c'); for (let k = 0; k < 6; k++) for (const y of [1.6, 4.5]) win(-4, y, -9 + k * 3.6, -1, 0, '#e8e4da', 1, 1.3); for (const z of [-6, 3]) P('box', '#2a64c8', -2.2, 6.95, z, 3.6, .06, 5, 0, 0, .38);
    fr(s + 5, X1 - .5); post(0, 0, 'spd35', 2.3, .6, .78); }
  lotFrame(SS - 4.4, 1, X1 + 1.6); transformerBank(0, 0);
  cross(SS, 'STANLEY AVE');
  // the brick office with the sign in its gable (stops 48, 49)
  { const s = SS + 8.4; lotFrame(s, 1, X1 + 5 + 4.5); house({w:7.5, d:9, wall:'brk#9a5a44', roof:'front', rise:2.1, raise:.2, rc:'shing#6a5a50', porch:'', trim:'#e8e4da', door:'#f2f0e8'}); P('box', sign('REAL ESTATE', '#e8e4da', '#26428a'), -4.56, 3.5, 0, .04, .7, 3.6);
    lotFrame(s - 2.6, 1, X1 + 1.3); for (const z of [-.5, .5]) P('box', '#e8e6de', 0, .5, z, .07, 1, .07); P('box', sign('FOR LEASE', '#26428a', '#f2f2ee'), -.03, .85, 0, .03, .5, 1); }
  // the two teal board-and-batten cottages, a gravel lot and a parked box truck between them (stops 50 to 53)
  { const s = stopS(51.2); for (const [k, rt] of [[-.2, 'side'], [7.2, 'front']]){ lotFrame(s + k, 1, X1 + 5.5 + 4); house({w:6, d:8, wall:'#2e6e6a', mat:'siding', trim:'#ece8dc', roof:rt, rise:1.9, raise:.3, rc:'shing#5a5e62', porch:'part', cols:'post', pd:1.6, door:'#ece8dc', tarp:dmg && k > 0}); }
    patch(s + 3.6, 1, X1 + .4, X1 + 16, -1.5, 1.5, 'sand', .07); lotFrame(s + 3.6, 1, X1 + 9); P('van', '#f1f1ee', 0, 0, 0, 1.25, 1.35, 1.3, 0, Math.PI / 2, 0); P('box', '#e8742a', 1.2, 1.5, 0, 2.2, .3, 2.32); }
  // the yellow drive-in under its red roof, with its sign on a post (stops 53 to 55)
  { const s = SP - 8.6; lot(s, 1, X1 + .5, X1 + 4.5, 8, .25); lotFrame(s, 1, X1 + 5 + 4); const Y = '#ecd46a';
    P('box', Y, 0, 1.6, 0, 8, 3.2, 8); P('cone4', 'shing#a8322a', 0, 4.1, 0, 9.4 / 1.414, 1.8, 9.4 / 1.414); P('box', 'shing#a8322a', 0, 3.25, 0, 9.6, .5, 9.6); P('box', Y, 0, 3.6, 0, 5.4, 1.4, 5.4);
    for (const z of [-2.6, 2.6]) win(-4, 1.6, z, -1, 0, '#f2f0e8', 1.6, 1.2, dmg && z > 0 ? 1 : -1); P('box', '#8a2028', -4.05, 1.1, 0, .06, 2.2, 1); for (const x of [-2, 2]) win(x, 1.6, F(1) * 4, 0, F(1), '#f2f0e8', 1.4, 1.2);
    lotFrame(SP - 4.6, 1, X1 + 1); pylon(0, 0, ['DRIVE-IN', 'BURGERS'], 6.4, '#f6f2e4', '#b0242a', 2.2); }
  cross(SP, 'PERRY AVE', [-1, 1], 8, 80); spanSignals(SP);
  // past Perry: the white block shop on the right, the school behind its lawn and crape myrtles on the left (stops 55, 56)
  lotFrame(SP + 10.5, 1, X1 + 7); shopBlock(-4, 0, 9, 8, 3.6, '#efede5', {signs:['COIN LAUNDRY'], board:1, awn:'#3a4a5a'}); lot(SP + 10.5, 1, X1 + .5, X1 + 2.8, 9, 0);
  { const s = SP + 11.2; lotFrame(s, -1, X1 + 12 + 5); P('box', '#d9c9a4', 0, 3.2, 0, 10, 6.4, 13); roof('side', 10, 13, 6.4, 1.5, 'metal#8c9196', '#d9c9a4', .5, dmg ? 1 : 0); P('box', 'brk#9a5a44', -5.05, 1, 0, .1, 2, 13); for (let k = 0; k < 5; k++) for (const y of [1.7, 4.8]) win(-5.1, y, -5.2 + k * 2.6, -1, 0, '#f2f0e8', 1.3, 1.5, dmg && k === 3 && y > 4 ? 0 : -1);
    for (const k of [-4, -.5, 3]) crape(s + k, -(X1 + 3.4), dmg); lotFrame(s - 2, -1, X1 + 1.6); P('box', 'brk#8a4e3e', 0, .55, 0, .6, 1.1, 3.4); P('box', sign('BAYOU SCHOOL', '#ece6d6', '#2a3a5a'), -.32, .65, 0, .03, .6, 2.9); P('cyl', '#c4201c', -.4, .4, 2.6, .14, .8, .14); }
  // left (north): cedars and a utility cabinet on the causeway, then palms, scrub and a streetlight (stops 33 to 37)
  redCedar(stopS(33.2), -(LW(stopS(33.2)) + 1.2), 3.6); redCedar(stopS(34.8), -(LW(stopS(34.8)) + 1.4), 3); fr(stopS(33.9), -(LW(stopS(33.9)) - .9)); P('box', '#5a7a5e', 0, .6, 0, .7, 1.2, 1);
  band(stopS(35.4), stopS(38), -1, s => LW(s) + 1, 12, 1, [[2, SAB], [4, THK], [2, THT], [1, PMT]]);
  { const s = stopS(37.4); fr(s, -(LW(s) + .5), 0, Math.PI); cobra(0, 0); }
  // the wooded lot with the fenced pump station, its old sign board and a No Parking sign (stops 38 to 41)
  band(stopS(38), R.z1 + 1, -1, s => LW(s) + 1.5, 20, 1.5, [[2, OAK], [3, THT], [2, THK], [1, SAB], [1, PMT]]);
  { const s = stopS(40.3); lotFrame(s, -1, LW(s) + 4.2); fenceRun('chain', -2.5, -2.5, 2.5, 1.8); fenceRun('chain', 2.5, -2.5, 2.5, 1.8); for (const z of [-2.5, 2.5]) for (let x = -2; x < 2.5; x += 1) P('box', 'chain', x + .0, .9, z, 1, 1.8, .04);
    P('box', '#6f8f72', .3, .8, 0, 1.6, 1.6, 2.2); P('box', '#8e9296', -1, .5, 1.4, .8, 1, .8); P('cyl', '#3a6a9a', .3, 1.9, 0, .12, .6, .12);
    lotFrame(s + 3.4, -1, LW(s) + 1.2); for (const z of [-.8, .8]) P('box', '#8a8478', 0, .7, z, .1, 1.4, .1); P('box', '#e8e4d8', -.06, 1.1, 0, .05, .8, 1.9); fr(s - 4.5, -(LW(s - 4.5) - 1.1), 0, Math.PI); post(0, 0, 'nopark', 2, .45, .6); }
  // dense woods to the steel riser pole, then the open oak grove with its curving drive (stops 42 to 46)
  band(R.z1 + 1, stopS(44) - 1, -1, X1 + 1.6, 22, 1.7, [[3, OAK], [3, THT], [1, SAB], [1, PMT], [1, (s, x) => magnolia(s, x)]]);
  lotFrame(stopS(44), -1, X1 + 1.3); steelPole(0, 0, 14);
  for (const [k, x, z] of [[44.7, 6, 1.25], [45.6, 15, 1.4], [46.4, 7, 1.2]]) liveOak(stopS(k), -(X1 + x), z, .6, dmg); sideRoad(stopS(45.5), -1, 3.4, 22, 'asph');
  serviceStation(SS + 10.8, X1);
  // the white bungalow turned clinic above its low wall, a red vine tree, then the huge oak and the painted brick office (stops 51 to 54)
  { const s = stopS(51.6); resLot(s, -1, 'bung', {yard:7, noDrive:true, fence:'', o:{w:7.5, d:10, wall:'#f4f4f0', mat:'siding', roof:'side', rise:2.2, raise:.9, porch:'full', cols:'post', rail:true, rc:'shing#6a6e66', tarp:false, board:false, chimney:false}});
    roadFence(s - 4.6, s + 4.4, -(X1 + .7), 'wall', .55, 0); lotFrame(s + 2.6, -1, X1 + 2); P('box', '#f2f2ee', 0, .35, 0, .3, .7, 2.2); P('box', sign('CLINIC', '#26428a', '#f2f2ee', 'bold 30px Arial, sans-serif'), -.17, .9, 0, .04, .7, 2); P('box', '#f2f2ee', 0, .9, 0, .2, .8, 2.1);
    fr(s - 3.2, -(X1 + 4), 0, rng() * 6); seg('#5a4a3e', 0, 0, 0, .2, 3, .1, .16, .1); for (let i = 0; i < 4; i++) P('spray', pickA(['#a8382e', '#b84a34', '#8a3a2a']), rr(-1, 1), 3 + rr(0, 1.6), rr(-1, 1), rr(1, 1.5), rr(.9, 1.2), rr(1, 1.5), 0, rng() * 3, 0); sabal(s - 5.4, -(X1 + 3), dmg); }
  liveOak(stopS(53), -(X1 + 7), 1.6, .9, dmg);
  { const s = SP - 7.6; lotFrame(s, -1, X1 + 6 + 5); house({w:7.5, d:10, wall:'brk#ebe8df', roof:'front', rise:2.2, raise:.2, rc:'shing#8a8478', porch:'', trim:'#f4f2ec', door:'#2a3a4a'}); lotFrame(s, -1, X1 + 3.4); for (let z = -3.6; z <= 3.6; z += 1.2) shrub(0, 0, z, .62); for (const k of [-3.4, 3.2]) crape(s + k, -(X1 + 2), dmg);
    lotFrame(SP - 4.6, -1, X1 + 1); pylon(0, 0, ['LAW OFFICE'], 4.6, '#f4f2ec', '#2a3a4a', 2.2); }
}
// Adkison's corner, as a generic service station (stops 47 to 50): a teal metal canopy over the pumps, a white garage with
// teal trim and three bays behind, cars waiting, rental box trucks, the tall white sign on the corner.
function serviceStation(s, X1){
  const TEAL = '#3f9a8a', dmg = C.dmg; patch(s, -1, X1 - .2, X1 + 30, -8, 8, 'walk', .085, '#d8d4ca');
  lotFrame(s, -1, X1 + 8);
  for (const z of [-4, 4]) for (const x of [-2.6, 2.6]) P('box', '#f0efe8', x, 2.3, z, .3, 4.6, .3);
  P('box', '#f2f1ea', 0, 4.8, 0, 8, .5, 11.4); P('box', 'metal' + TEAL, 0, 5.1, 0, 8.3, .12, 11.7); for (const x of [-4.05, 4.05]) P('box', TEAL, x, 4.8, 0, .08, .62, 11.5); for (const z of [-5.75, 5.75]) if (!(dmg && z > 0)) P('box', TEAL, 0, 4.8, z, 8.1, .62, .08);
  if (dmg){ P('box', TEAL, -1.5, 3.7, 5.9, 4.6, .62, .08, 0, 0, -.55); P('box', 'metal' + TEAL, 3, .15, 7.6, 3, .08, 2.2, 0, .5, .1); }
  for (const z of [-4, 4]){ P('box', '#bdb9ae', 0, .12, z, 1.3, .24, 3.2); for (const k of [-.8, .8]){ P('box', '#e4e2da', 0, .95, z + k, .7, 1.5, .5); P('box', TEAL, 0, 1.55, z + k, .72, .3, .52); } }
  lotFrame(s, -1, X1 + 19 + 4); P('box', '#f1f0ea', 0, 2.1, 0, 8, 4.2, 15); P('box', TEAL, -4.04, 3.9, 0, .08, .5, 15.1); roof('flat', 8, 15, 4.2, 0, '', '#f1f0ea');
  for (const z of [-5, -1.6, 1.8]) P('box', dmg && z > 0 ? 'ply2' : '#3c4248', -4.05, 1.5, z, .06, 3, 2.8); P('box', 'glass', -4.05, 1.5, 5.4, .06, 2, 2.6); P('box', sign('SERVICE CENTER', '#f1f0ea', '#1f5a4c'), -4.07, 3.3, 5, .04, .5, 4);
  lotFrame(s, -1, X1 + 14.5); for (const [z, ry] of [[-6.6, .2], [-2.4, 0], [6.4, -.15]]) car(rr(-.5, .8), z, Math.PI / 2 + ry); car(-11, 6.8, .1); car(-11.4, -6.6, Math.PI + .1, '#8a1e22');
  for (const z of [7.4, 9.6]){ P('van', '#f3f3f0', 9.5, 0, z, 1.25, 1.4, 1.35, 0, Math.PI / 2, 0); P('box', '#e8742a', 10.6, 1.45, z, 2.3, .3, 2.34); }
  lotFrame(s - 8.6, -1, X1 + 1.1); pylon(0, 0, ['SERVICE CENTER', 'CAR CARE'], 7.6, '#f4f2ec', '#1f5a4c', 2.6); if (dmg) P('box', sign('CASH ONLY', '#c9a46a', '#1a1a1a'), -.2, 1.2, 0, .05, .7, 1.8);
  for (const z of [-2, -1, 0]) { lotFrame(s - 8.6, -1, X1 + 2.6); P('cyl', '#e8c22a', 0, .5, z * 1.1 + 3, .09, 1, .09); }
}
// Perry Ave's signals hang from wires strung between four poles (stops 55, 56). The power is out: the heads are dark,
// and the wind has left a couple hanging crooked.
function spanSignals(s){
  const rh = W.rh, X = W1() + 1.2, hw = 5.2, dmg = C.dmg; fr(s, 0);
  for (const [x, z] of [[-X, hw], [X, hw], [-X, -hw], [X, -hw]]){ P('taper', '#8a8474', x, 4.4, z, .2, 8.8, .2); }
  for (const z of [hw, -hw]){ seg('#1b1b1b', -X, 8.4, z, 0, 7.5, z, .03, .03, 'cyl5'); seg('#1b1b1b', 0, 7.5, z, X, 8.4, z, .03, .03, 'cyl5');
    for (const [x, tw] of [[-3.4, 0], [-.6, dmg ? .6 : 0], [2.6, 0]]){ const y = 7.55 + Math.abs(x) * .06 - .75, face = z > 0 ? 0 : Math.PI; P('box', '#2a2c2e', x, y, z, .62, 1.5, .1, 0, face, tw); P('box', '#d4a62a', x, y, z + (z > 0 ? .12 : -.12), .4, 1.2, .3, 0, face, tw); for (const k of [-.38, 0, .38]) P('cyl', '#1e2022', x + Math.sin(tw) * k, y + Math.cos(tw) * k, z + (z > 0 ? .3 : -.3), .12, .06, .12, Math.PI / 2, 0, 0); } }
  for (const z of [hw + 1.6, -hw - 1.6]) for (let x = -rh + .5; x < rh; x += 1.2) P('box', '#e2e2da', x, .016, z, .6, .01, 2.2);
}

// ---- the bayou itself: what the rider sees over the railings (the left and right shots at stops 13 to 33) ----
function bayou(){
  const rh = W.rh, dmg = C.dmg, m = (R.br0 + R.br1) / 2;
  const trees = (n, w, d, big = 1) => { for (let i = 0; i < n; i++){ const r = rr(3.6, 6) * big; P('spray', pickA(['#3d5530', '#36502c', '#455e34', '#4b6438', '#52683a']), rr(-w, w), r * .75 + rr(.6, 2), rr(-d, d), r, r * .8, r, 0, rng() * 3, 0); } };
  // north: the far bank with its tree line, houses among the trees and the covered boat slips of the marina
  for (let s = R.br0 - 70; s < R.br1 + 90; s += 22){ sea(s, -215); P('box', '#5f7142', 0, .55, 0, 70, 1.1, 23); P('box', '#cdc3a0', -34, .25, 0, 6, .5, 23); trees(4, 5, 11, 1.2); trees(4, 16, 11, .9); for (const z of [-7, 0, 7]) P('spray', '#3f5932', -28 + rr(-2, 2), 3, z, 4.4, 3, 4.4, 0, rng() * 3, 0);
    if (rng() < .4){ const w = pickA(['#e8e4d8', '#d8ceb8', '#c8d4dc']); P('box', w, -22, 2.6, 0, 7, 3.4, 10); P('gable', pickA(['shing#6a6e72', 'tile#b8482e', 'metal#8c9196']), -22, 4.3, 0, 8, 1.6, 11); } }
  for (const [s, L] of [[m - 34, 38], [m + 20, 48], [R.br1 - 2, 34]]){ sea(s, -158); P('box', 'metal#b9c1c4', 0, 5.2, 0, 11, .3, L); P('box', '#8e989c', 0, 4.7, 0, 11.2, .7, L + .2); for (let z = -L / 2 + 1; z < L / 2; z += 4.2){ for (const x of [-5.2, 5.2]) P('cyl', '#6a5a46', x, 2.3, z, .16, 5, .16); if (rng() < .7) boat(rr(-.6, .6), z + 2, Math.PI / 2, pickA(['#f2f2ee', '#e8e4d8', '#9ab4c8']), 0, 6); } P('box', '#9a8a6e', 6, .8, 0, 1.6, .12, L); }
  // docks and boathouses along the near banks north of the road (the storm took some apart)
  const dock = (s, x, dir, L, house) => { sea(s, x, dir > 0 ? 0 : Math.PI); const wrecked = dmg && rng() < .45;
    for (let z = -1; z > -L; z -= 3) for (const k of [-.9, .9]) P('cyl', '#6a5a46', k, .2, z, .1, 2.4, .1, rr(-.1, .1), 0, rr(-.1, .1));
    if (!wrecked) P('box', '#9a8a6e', 0, .9, -L / 2, 1.8, .12, L); else { P('box', '#9a8a6e', 0, .9, -L * .15, 1.8, .12, L * .3); P('box', '#9a8a6e', rr(1, 3), .1, -L * .6, 1.8, .12, 4, .1, rr(0, 1), .2); }
    if (house){ for (const k of [-2.2, 2.2]) for (const z of [-L - 1, -L - 6]) P('cyl', '#6a5a46', k, 1.2, z, .14, 4.4, .14); if (!wrecked || rng() < .5){ P('gable', pickA(['metal#8c9196', 'metal#6a8a7a', 'metal#b83a2e']), 0, 3.3, -L - 3.5, 5.6, 1.4, 7); P('box', '#8a7a62', 0, 3.25, -L - 3.5, 5.2, .12, 6.6); } else P('box', 'metal#8c9196', 2, .2, -L - 3, 5, .1, 6, .3, .5, .2); boat(0, -L - 3.5, 0, '#f2f2ee', wrecked ? .7 : 0, 5); } };
  for (let k = 0; k < 3; k++){ dock(R.br0 - 30 - k * 5, -(34 + k * 22), 1, rr(12, 18), k !== 1); dock(R.br1 + 27 + k * 4, -(42 + k * 21), -1, rr(11, 16), k !== 0); }
  // north-east shore beyond the causeway: trees down to the water
  for (let x = 30; x < 120; x += 9){ const s = R.br1 + 30 + rr(-2, 3); fr(s, -x - rr(0, 4)); trees(1, 1, 1, .9); }
  // south: the gazebo boathouse and boat lift off the villa's lawn, its dock, and the terra-cotta condominiums on the point beyond
  { sea(R.br0 - 9, 31); for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) P('cyl', '#6a5a46', x, 1.4, z, .15, 4.6, .15); P('box', '#9a8a6e', 0, 1, 0, 5.4, .14, 5.4); P('cone4', 'shing#8a4a3a', 0, 4.35, 0, 4.6, 1.7, 4.6); P('box', '#e8e4d8', 0, 3.45, 0, 5.6, .14, 5.6); for (const k of [-1, 1]) P('box', 'rail#f4f4ee', k * 2.6, 1.55, 0, .04, .9, 5.2);
    P('box', '#9a8a6e', -1, 1, 9, 1.6, .12, 13); for (let z = 3.5; z < 16; z += 3) for (const k of [-1.8, -.2]) P('cyl', '#6a5a46', k, .3, z, .1, 2, .1);
    sea(R.br0 - 3, 25, .2); for (const [x, z] of [[-1.6, -3], [1.6, -3], [-1.6, 3], [1.6, 3]]) P('cyl', '#8e9296', x, 1.5, z, .08, 3.6, .08); P('box', '#8e9296', 0, 3.2, -3, 3.4, .1, .1); P('box', '#8e9296', 0, 3.2, 3, 3.4, .1, .1); boat(0, 0, 0, '#f2f2ee', dmg ? .5 : 0, 5.6); }
  { lotFrame(R.br0 - 46, 1, 92); const T = '#c98a62'; P('box', T, 0, 6, 0, 13, 12, 30); P('box', 'tile#a8462e', 0, 12.2, 0, 14, .5, 31); for (let f = 0; f < 4; f++){ P('box', '#e4d2b4', -6.8, 2.2 + f * 2.9, 0, 1.2, .14, 29); for (let k = 0; k < 7; k++) P('box', 'glass', -6.55, 1.5 + f * 2.9, -12 + k * 4, .05, 1.5, 2.2); } if (dmg) P('box', '#2a64c8', -2, 12.6, 6, 7, .08, 9); }
  for (let x = 62; x < 108; x += 7){ fr(R.br0 - 37 - (x - 62) * .12 + rr(-1.5, 1.5), x); trees(1, 1, 1, .85); }
  // the marsh island off the south rail, reeds flattened, and the channel markers
  sea(m + 12, 66); P('disc', '#8a9450', 0, .8, 0, 15, 1, 30); P('disc', '#d8cca4', 0, .62, 0, 18, 1, 34);
  for (let k = 0; k < 24; k++){ sea(m + 12 + rr(-25, 25), 66 + rr(-10, 10), 0, .8); for (let i = 0; i < 6; i++) P('cone', pickA(['#a8a05a', '#8f9450', '#7c8a48']), rr(-1, 1), .8, rr(-1, 1), .4, 1.6, .4, rr(-.3, .3), 0, rr(-.3, .3)); }
  for (let k = 0; k < 4; k++){ sea(m + 8 + rr(-14, 18), 66 + rr(-6, 6), 0, .8); for (let i = 0; i < 3; i++) P('blob', pickA(['#4a6a30', '#587a36']), rr(-2, 2), 1, rr(-2, 2), 2, 1.5, 2); }
  for (const [s, x, col, sq] of [[m - 22, 38, '#2a8a4a', 1], [m + 2, 44, '#c8282a', 0], [m + 40, 52, '#2a8a4a', 1]]){ sea(s, x); P('cyl', '#6a5a46', 0, 1.6, 0, .16, 5, .16, 0, 0, rr(-.08, .08)); P(sq ? 'box' : 'cone4', col, 0, 4, 0, sq ? .9 : .7, .9, sq ? .06 : .7, 0, Math.PI / 2, 0); }
  // south-east shore: houses and docks on the far side of the inlet
  for (const [ds, x, w, rc] of [[32, 74, '#ece4d0', 'tile#b8482e'], [44, 92, '#dfe6ea', 'shing#5a5e62'], [58, 80, '#e8dcc0', 'tile#a8462e']]){ lotFrame(R.br1 + ds, 1, x); P('box', w, 0, 3, 0, 10, 6, 12); roof('hip', 10, 12, 6, 1.8, rc, w, .5, dmg && ds === 44 ? 1 : 0); for (const z of [-3.5, 0, 3.5]) for (const y of [1.6, 4.4]) win(-5, y, z, -1, 0, '#f4f0e4', 1.2, 1.4); }
  for (let k = 0; k < 2; k++) dock(R.br1 + 22 + k * 3, 44 + k * 22, -1, rr(10, 15), k === 1);
  for (let x = 38; x < 110; x += 8){ fr(R.br1 + 27 + (x - 38) * .1 + rr(-2, 2), x + rr(0, 3)); trees(1, 1, 1, .8); }
  // what the storm left: a sailboat on its side off the south rail, a skiff thrown up on the east causeway's rocks
  if (dmg){ sea(m - 16, 34, .6); P('box', '#f2f2ee', 0, .2, 0, 2.4, 1.2, 8, 0, 0, 1.1); seg('#d8d8d4', 0, .6, 0, 7, 3.4, -1, .09); fr(R.br1 + 9, -(rh + wide(R.br1 + 9) + SH + 3.4), -1.2, .5); boat(0, 0, 0, '#e8e4d8', .5, 6); }
}

export function cervantes(){
  const XM = paving();
  bridge(XM);
  causeways();
  bayou();
  west();
  east();
  // sand and wrack the surge left on the causeways
  if (C.dmg) for (const [a, b] of [[R.br0 - 22, R.br0 - 2], [R.br1 + 2, R.br1 + 16]]) for (let s = a; s < b; s += rr(3, 6)){ fr(s, rr(-W.rh - wide(s) + 1, W.rh + SH)); P('drift', '#cbbd9a', 0, Y0 + .03, 0, rr(.5, 1.1), 1, rr(.8, 1.8), 0, rng() * 3, 0); }
}
