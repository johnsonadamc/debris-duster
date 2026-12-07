// Gulf Islands National Seashore, Fort Pickens area: the entrance sign and fee station, the red-roofed
// ranger quarters, Battery Langdon and Langdon Beach, the campground loops, Batteries Worth and Cooper,
// and Fort Pickens itself with the ferry landing at the end of the road. Lot-frame builders (see town.js).
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr } from '../12th-avenue/kit.js';
import { C, lotFrame, sign, roof, win, car } from '../12th-avenue/buildings.js';
import { liveOak } from '../12th-avenue/flora.js';
import { slash } from '../scenic-highway/zones.js';
import { pad, F, SH } from './terrain.js';
import { FLORA } from './flora.js';
import { palm, carRow } from './town.js';
import { endGreens, bollards } from './extras.js';

const X0 = () => W.rh + SH, BROWN = '#5a3e2a', CONC = ['#8a8880', '#7c7a72', '#94928a', '#6e6c66'], BRICK = ['brk#845a4a', 'brk#74503f', 'brk#8e6654', 'brk#66483c', 'brk#7c5646', 'brk#8a6a5c'];
// The park's entrance sign (photos 43-46): two brown routed-wood boards on timber posts, with wayside panels and a rail fence.
export function parkSign(s, sd){
  const f = F(sd), dmg = C.dmg; pad(s, sd, X0() - .2, X0() + 9, -12, 12, 'asph', .05, '#c4c4c8');
  lotFrame(s, sd, X0() + 13, -.5 * f);
  for (const z of [-3.3, 3.3]) P('box', BROWN, 0, 1.7, z, .4, 3.4, .4, 0, 0, dmg ? .05 : 0);
  P('box', sign('Gulf Islands National Seashore', BROWN, '#f2ead0', 'bold 17px Georgia, serif'), -.1, 1.75, 0, .22, 1.15, 7.4, 0, 0, dmg ? .05 : 0);
  P('box', sign('Fort Pickens Area', BROWN, '#f2ead0', 'bold 22px Georgia, serif'), -.1, 2.95, -1.2, .22, .8, 4.2, 0, 0, dmg ? .05 : 0);
  P('box', '#4a3222', -.1, 3.1, 2.4, .26, 1.5, 1.2); P('cone4', '#7a3a22', -.26, 3.1, 2.4, .5, .1, .5, 0, 0, Math.PI / 2);                                     // emblem board
  for (const z of [-7, -9.5]){ P('box', '#3a3a3a', -2, .5, z, .1, 1, .1); P('box', '#d8d4c4', -2, 1.1, z, .7, .06, 1.2, 0, 0, .5); }
  for (let z = -12; z < 12; z += 3) FLORA.oats(s + rr(-8, 8), sd * (X0() + rr(14, 22)));
}
// The fee station (photos 52-57): a small block booth with a standing-seam hip roof beside the inbound lane,
// a flagpole, stop sign, hours board, gate arm, bollards, and the turnaround on the Gulf side.
export function feeStation(s){
  const rh = W.rh, dmg = C.dmg;
  pad(s - 6, -1, rh - .1, rh + 15, -26, 22, 'asph', .03, '#c0c0c4'); pad(s, 1, rh - .1, rh + 6, -16, 22, 'asph', .03, '#c0c0c4');
  fr(s, -(rh + 2.9));
  P('box', '#c9c6bd', 0, .1, 0, 5, .2, 9.5); P('box', 'stone#a9a79f', 0, 1.55, 0, 3.8, 2.9, 4.8); roof('hip', 3.8, 4.8, 3, 1.5, 'metal#aeb4b8', '#a9a79f', .9);
  for (const x of [-1.93, 1.93]) P('box', 'glass', x, 1.8, -.2, .06, 1.1, 2.2); P('box', 'glass', 0, 1.8, -2.43, 1.8, 1.1, .06); P('box', 'glass', 0, 1.8, 2.43, 1.8, 1.1, .06);
  P('box', sign('PARK OPEN  5 AM - 9 PM', '#16241a', '#7af08a', 'bold 16px monospace'), -.3, 2.25, 2.5, 2.6, .7, .1);
  for (const x of [2.6, -2.6]) for (const z of [3.6, -3.6]) P('cyl', '#d8c020', x, .55, z, .1, 1.1, .1);
  P('cyl', '#9ea2a6', 2.7, 1.1, 3.2, .04, 2.2, .04); P('cyl', 'stop', 2.7, 2.1, 3.25, .38, .03, .38, Math.PI / 2, 0, 0);
  P('box', '#f2f2ee', 2.6, .6, 1.2, .5, 1.2, .5); P('box', dmg ? '#e8641a' : '#f2f2ee', 2.9 + (dmg ? 0 : 2), dmg ? 2.6 : 1.1, 1.2, dmg ? .1 : 4, dmg ? 4 : .1, .1, 0, 0, dmg ? .15 : 0);   // gate arm (left up after the storm)
  P('cyl', '#d8d8d4', -3.4, 5, 5.5, .06, 10, .06); P('box', 'usflag', -2.5, 9.2, 5.5, 1.8, 1.1, .04);
  P('box', BROWN, 3.2 + 2 * rh + 1.6, 1.2, 9, .12, 2.4, .12); P('box', sign('ENTRANCE FEE', BROWN, '#f2ead0'), 3.2 + 2 * rh + 1.6, 2.1, 9, 1.8, .8, .06);
  car(-4.6, -9, Math.PI / 2, '#e8e8e6', true);                                                 // ranger pickup behind the booth
  if (dmg){ P('box', sign('PARK CLOSED', '#f2f2ee', '#c8282a'), 6.9, 1.2, 12, 2.4, .9, .06); for (const k of [-1, 1]) P('box', '#f2f2ee', 6.9 + k * 1.1, .6, 12, .08, 1.2, .5); for (const x of [5.2, 8.6]) P('cone', '#ff6a1a', x, .35, 13, .22, .7, .22); }
}
// Ranger quarters near Langdon (photos 77, 79): white two-story with a red hip roof, dormers, chimney, a tall mast.
export function rangerHouse(s, sd, X){
  lotFrame(s, sd, X); const white = '#f4f2ec', red = 'shing#a8443a';
  P('box', '#c9c6bd', 0, .4, 0, 12.4, .8, 16.4); P('box', 'siding' + white, 0, 3.7, 0, 12, 5.8, 16); roof('hip', 12, 16, 6.6, 3.4, red, white, .9, C.dmg ? 1 : 0);
  for (const z of [-4, 4]){ P('box', 'siding' + white, -3.6, 8.1, z, 2, 1.4, 2); P('gable', red, -3.6, 8.8, z, 2.4, .9, 2.6, 0, Math.PI / 2, 0); P('box', 'glass', -4.63, 8.1, z, .06, .9, 1); }
  P('box', white, -7.3, 2.2, 0, 2.6, .14, 16); for (let z = -7.6; z <= 7.6; z += 3.8) P('box', white, -8.4, 1.5, z, .18, 3, .18); P('box', red, -7.4, 3.5, 0, 3, .12, 16.6, 0, 0, .2);
  for (const y of [1.9, 5]) for (let z = -6; z <= 6; z += 3) win(-6, y, z, -1, 0, white, 1, 1.5);
  P('box', 'brk#8a4a3a', 2, 9.4, 3, .9, 3.4, .9); P('cyl', '#b8bcc0', 9, 9, -10, .08, 18, .08);
  P('box', 'siding' + white, 4, 1.6, 15, 6, 3.2, 5);
}
// Battery Langdon (photos 80-84): a casemated gun battery buried under a huge sand mound, now grown over
// with scrub oak. A concrete portal shows on the road side; Langdon Beach's pavilion faces it across the road.
export function batteryLangdon(s, sd, X){
  const f = F(sd); lotFrame(s, sd, X);
  P('sph', '#e9e5d6', -1, -1, 0, 26, 7, 44); P('sph', '#5f7340', 1, .2, 0, 24.5, 10.8, 42); P('sph', '#55683a', 4, 2.2, f * 6, 17, 9.6, 26);
  for (let i = 0; i < 46; i++){ const a = rng() * 6.283, d = Math.sqrt(rng()), x = Math.cos(a) * d * 21, z = Math.sin(a) * d * 38, y = 10.4 * Math.sqrt(Math.max(0, 1 - (x / 23) ** 2 - (z / 40) ** 2)), r = rr(2, 4.2); P('blob', pickA(['#3f5a30', '#4a6434', '#39522c', '#52683a', '#5c7040']), x + 2, y + r * .2, z, r, r * .6, r, 0, rng() * 3, 0); }
  // the casemate portal and wing walls, stained concrete
  P('box', CONC[0], -23, 3.2, 0, 3, 6.4, 13); P('box', CONC[2], -24.2, 6.7, 0, 1.4, .7, 14); P('box', '#1a1a1c', -24.55, 2.4, 0, .1, 4.4, 5); P('box', CONC[1], -24.6, 4.9, 0, .2, .7, 6.2);
  for (const sg of [-1, 1]) P('box', CONC[1], -22.5, 2, sg * 10, 4, 4, 8, 0, sg * .5, 0);
  pad(s, sd, X0() - .2, X - 26, -9, 9, 'asph', .05, '#c0c0c4'); lotFrame(s, sd, X - 34); carRow(0, -9, 9, .4); bollards(-(X - 34 - X0()) + .6, -9, -3.6); bollards(-(X - 34 - X0()) + .6, 3.6, 9);
  lotFrame(s, sd, X0() + 3); P('box', BROWN, 0, .9, f * -11, .12, 1.8, .12); P('box', sign('BATTERY LANGDON', BROWN, '#f2ead0'), 0, 1.5, f * -11, .06, .6, 2.6);
}
// Langdon Beach (photo 85): a long open-sided wooden pavilion on the Gulf side with a ramp to the sand, and its parking loop.
export function langdonBeach(s, sd){
  const f = F(sd), wood = '#a89a82', dmg = C.dmg;
  pad(s, sd, X0() - .2, X0() + 26, -24, 24, 'asph', .05, '#c0c0c4'); lotFrame(s, sd, X0() + 13); carRow(-7, -22, 22, .35); carRow(7, -22, 22, .3);
  lotFrame(s, sd, X0() + 38);
  P('box', wood, 0, 1.1, 0, 10, .2, 30); for (let z = -14; z <= 14; z += 4) for (const x of [-4.6, 4.6]){ P('box', '#8a7a62', x, 2.2, z, .3, 4.4, .3); }
  for (let z = -14; z < 14; z += 4) for (const x of [-4.9, 4.9]) P('box', 'rail#b8a888', x, 1.7, z + 2, .05, 1, 4);
  P('box', 'metal#8a8c84', -2.7, 5, 0, 5.8, .14, 31, 0, 0, .32); if (!dmg) P('box', 'metal#8a8c84', 2.7, 5, 0, 5.8, .14, 31, 0, 0, -.32); else { P('box', 'metal#8a8c84', 2.7, 5, f * -8, 5.8, .14, 14, 0, 0, -.32); for (let z = 0; z < 14; z += 2) P('box', '#8a7a62', 2.6, 4.9, f * z, 5.6, .12, .14, 0, 0, -.32); P('box', 'metal#8a8c84', 9, .3, f * 6, 5, .1, 9, .1, .4, .1); }
  for (const z of [-8, 0, 8]){ P('box', wood, 0, 1.95, z, 1.8, .08, .8); for (const k of [-.7, .7]) P('box', wood, k, 1.6, z, .3, .06, 1.8); }
  P('box', wood, -9, .55, f * 10, 9, .14, 2, 0, 0, -.12); P('box', wood, 9, .6, 0, 9, .14, 2.2, 0, 0, .1);
}
// Fort Pickens Campground (photos 90-95): loop road under slash pines and sand live oaks; RVs, trailers, tents, tables, a bathhouse.
function rv(x, z, ry){ const sy = Math.sin(ry), cy = Math.cos(ry), B = (c, u, y, v, sx, h, sz) => P('box', c, x + u * cy + v * sy, y, z - u * sy + v * cy, sx, h, sz, 0, ry, 0);
  const col = pickA(['#f2f0ea', '#e8e4d8', '#f4f2ec', '#d8d4c8']), L = rr(6.5, 9); B(col, 0, 1.75, 0, 2.5, 2.6, L); B(pickA(['#6a7a8a', '#8a6a4a', '#4a6a7a', '#7a2a2a']), 0, 1.2, 0, 2.54, .35, L + .02); B('glass', -1.27, 2.1, -L * .2, .04, .7, 1.6); B('glass', 1.27, 2.1, L * .15, .04, .7, 1.3); B('#c8c8c4', 0, 3.2, L * .15, 1, .3, 1.4);
  for (const v of [-L * .25, L * .2]) for (const u of [-1.2, 1.2]) P('cyl', '#17181a', x + u * cy + v * sy, .38, z - u * sy + v * cy, .38, .26, .38, 0, ry, Math.PI / 2);
  if (rng() < .6) B(pickA(['#c8a878', '#3a6a9a', '#a83a3a']), -2.6, 2.75, 0, 2.8, .06, L * .6); }
function tent(x, z){ const c = pickA(['#c8382a', '#2a6ac8', '#e8a020', '#3a8a5a', '#8a8e92']); P('gable', c, x, 0, z, 2.6, 1.6, 2.8, 0, rng() * 3, 0); }
function table(x, z, ry = rng() * 3){ P('box', '#9a8a70', x, .75, z, 1.8, .07, .8, 0, ry, 0); P('box', '#8a7a62', x, .4, z, 1.5, .06, 1.7, 0, ry, 0); }
export function campground(a, b, sd){
  const f = F(sd), dmg = C.dmg, mid = (a + b) / 2, L = b - a;
  pad(mid, sd, X0() - .2, X0() + 16, -3.2, 3.2, 'asph', .05, '#b8b8bc'); pad(mid, sd, X0() + 14, X0() + 20.5, -L / 2, L / 2, 'asph', .05, '#b8b8bc'); pad(mid, sd, X0() + 48, X0() + 54.5, -L / 2, L / 2, 'asph', .05, '#b8b8bc');
  for (const v of [-L / 2 + 3, L / 2 - 3]) pad(mid + v, sd, X0() + 14, X0() + 54.5, -3.2, 3.2, 'asph', .05, '#b8b8bc');
  for (let s = a + 6; s < b - 6; s += rr(11, 14)) for (const [X, dir] of [[X0() + 26, 1], [X0() + 42, -1], [X0() + 60, 1]]){
    lotFrame(s, sd, X); P('box', '#8a8a8e', -dir * 2, .04, 0, 9, .06, 3.4);
    const k = rng(); if (k < .45){ rv(-dir * 2, 0, Math.PI / 2 + rr(-.08, .08)); if (rng() < .6) car(dir * 4.5, rr(-1, 1), Math.PI / 2 + rr(-.2, .2), undefined, rng() < .6); }
    else if (k < .7){ tent(dir * 3, rr(-2, 2)); car(-dir * 2, 0, Math.PI / 2, undefined, rng() < .4); if (rng() < .5) tent(dir * 5.5, rr(2, 4)); }
    else if (k < .85 && dmg){ P('box', '#f2f0ea', -dir * 2, 1.2, 1, 2.5, 2.4, 7, 0, .3, 1.35); P('box', '#6a7a8a', -dir * 2, .3, 4, 1.4, .1, 2, 0, 1, 0); }   // a trailer the wind rolled
    table(dir * 2 + rr(-1, 1), f * 4.6); P('cyl', '#3a3a3a', dir * 4, .2, f * 3, .45, .4, .45);
  }
  // the bathhouse (photo 93): low white block with a flat metal roof
  lotFrame(b - 4, sd, X0() + 34); P('box', 'brk#f2f0ea', 0, 1.6, 0, 9, 3.2, 14); P('box', 'metal#c8ccd0', 0, 3.3, 0, 10, .2, 15); for (const z of [-4, 4]) P('box', '#6a8a9a', -4.54, 1.2, z, .06, 2.1, 1); P('box', sign('CAMPGROUND LOOP A', BROWN, '#f2ead0'), -4.56, 2.6, 0, .06, .5, 4);
  lotFrame(mid, sd, X0() + 3); P('box', BROWN, 0, .9, f * -5, .12, 1.8, .12); P('box', sign('CAMPGROUND', BROWN, '#f2ead0'), 0, 1.5, f * -5, .06, .6, 2.4);
}
// A two-level Endicott battery in weathered concrete (photos 99, 100): Battery Worth beside the road, with its lot.
export function batteryWorth(s, sd, X){
  const f = F(sd); pad(s, sd, X0() - .2, X - 12, -12, 12, 'asph', .05, '#c0c0c4'); lotFrame(s, sd, X - 20); carRow(0, -11, 11, .35); bollards(-(X - 20 - X0()) + .6, -12, -4); bollards(-(X - 20 - X0()) + .6, 4, 12);
  lotFrame(s, sd, X);
  for (let z = -24; z < 24; z += 6){ const c = pickA(CONC); P('box', c, 0, 2.2, z + 3, 12, 4.4, 6.02); P('box', pickA(CONC), 3, 6, z + 3, 6, 3.2, 6.02); if (((z + 24) / 6) % 2 === 0){ P('box', '#161618', -6.03, 1.5, z + 3, .08, 2.6, 2.2); P('box', '#3a2a22', -6.06, 1.5, z + 3, .04, 2.6, 1.8); } P('box', '#2a2a2c', -6.02, 3.6, z + 3, .05, .5, 5.4); }
  for (const z of [-27, 27]) P('box', CONC[1], 2, 1.6, z, 14, 3.2, 6, 0, z > 0 ? .3 : -.3, 0);
  for (let z = -24; z < 24; z += 3){ P('box', '#2a2a2c', -5.9, 5, z + 1.5, .05, 1, .05); P('box', '#2a2a2c', -5.9, 5.5, z + 1.5, .05, .05, 3); P('box', '#2a2a2c', 0, 8.2, z + 1.5, .05, 1.1, .05); P('box', '#2a2a2c', 0, 8.7, z + 1.5, .05, .05, 3); }
  for (let k = 0; k < 14; k++) P('box', CONC[2], -6.9, .3 + k * .31, f * (-12 - k * .34), 1.6, .16, .36);
  P('box', CONC[3], 3.5, 9.2, f * 12, 3.4, 3.2, 3.4); P('box', '#161618', 1.78, 9.6, f * 12, .06, .7, 2.4);                              // fire-control station on top
  for (let i = 0; i < 16; i++){ const r = rr(1.6, 3); P('blob', pickA(['#3f5a30', '#4a6434', '#52683a']), rr(8, 16), 2 + rr(0, 3), rr(-28, 28), r, r * .7, r, 0, rng() * 3, 0); }
  P('sph', '#6a7a44', 12, 0, 0, 12, 6.5, 34);
  lotFrame(s, sd, X0() + 3); P('box', BROWN, 0, .9, f * -13, .12, 1.8, .12); P('box', sign('BATTERY WORTH', BROWN, '#f2ead0'), 0, 1.5, f * -13, .06, .6, 2.6);
}
// Battery Cooper (photos 101, 102): a low concrete emplacement in the dunes on the Gulf side, with a round gun pit and a black gun on its carriage.
export function batteryCooper(s, sd, X){
  lotFrame(s, sd, X); P('sph', '#e9e5d6', 2, -.6, 0, 16, 4.6, 24); P('sph', '#7a8450', 4, 0, 0, 13, 4.4, 20);
  P('box', CONC[0], -8, 1.8, 0, 6, 3.6, 22); P('box', CONC[2], -6, 3.9, 0, 9, .7, 24); for (const z of [-6, 6]){ P('cyl', CONC[1], -9.5, 3.7, z, 3.4, 1.2, 3.4); P('cyl', '#3a3a3c', -9.5, 4.32, z, 2.8, .06, 2.8); }
  P('box', '#1c1c1e', -9.5, 5, -6, 1, 1.2, 1.6); seg('#1c1c1e', -9.5, 5.5, -6, -13.5, 6.6, -6.6, .28, .2, 'cyl'); for (const z of [-11, 0, 11]) P('box', '#161618', -11.03, 1.4, z, .08, 2.2, 1.6);
  for (let i = 0; i < 12; i++) FLORA.scrub(s + rr(-22, 22), sd * (X + rr(-6, 14)), 1.4);
}

// Fort Pickens (photos 107-114, 117): long weathered brick scarp walls with a concrete cap and grass on the
// terreplein, the arched sally port, bastions at the corners, wind-shaped live oaks on the ramparts, a Rodman
// cannon and the flag, and black concrete Battery Pensacola rising inside. The glacis wall runs along the Gulf side.
export function fortPickens(a, b){
  const rh = W.rh, f = -1, L = b - a, X = rh + 19, dmg = C.dmg, mid = (a + b) / 2;
  const wallPanel = (z, h, x = 0, ry = 0, len = 5) => { P('box', pickA(BRICK), x, h / 2, z, 1.6, h, len + .02, 0, ry, 0); P('box', pickA(['#b8b4a8', '#a8a498', '#c4c0b4']), x - .05, h + .15, z, 1.9, .3, len + .04, 0, ry, 0); if (rng() < .5) P('box', '#3a2a24', x - .82, h * rr(.35, .7), z + rr(-1.4, 1.4), .05, rr(.5, 1.2), rr(.6, 1.6), 0, ry, 0); };
  lotFrame(mid, 1, X);
  const H = 5.6, gate = 10;
  for (let z = -L / 2; z < L / 2; z += 5){ if (Math.abs(z + 2.5 - gate) < 4.5) continue; wallPanel(z + 2.5, H + (Math.abs(z) % 20 < 5 ? .5 : 0)); if (Math.abs(z % 15) < 5) P('box', '#141416', -.83, 1.6, z + 2.5, .06, .9, .5); }
  // sally port: a deep brick arch with a lit tunnel
  P('box', BRICK[1], 0, (H + 1) / 2, gate, 1.9, H + 1, 9.02); P('box', '#c4c0b4', -.05, H + 1.15, gate, 2.2, .3, 9.3);
  P('box', '#141210', -.96, 1.5, gate, .1, 3, 4); P('cyl', '#141210', -.96, 3, gate, 2, .1, 2, 0, 0, Math.PI / 2); P('box', '#c89a4a', -1, 1.2, gate, .1, 2, 1.5); P('cyl', '#c89a4a', -1, 2.2, gate, .75, .1, .75, 0, 0, Math.PI / 2);
  for (let i = 0; i <= 10; i++){ const an = i / 10 * Math.PI; P('box', i % 2 ? '#9a6a56' : '#7a5040', -1, 3 + Math.sin(an) * 2.3, gate + Math.cos(an) * 2.3, .16, .7, .66, Math.PI / 2 - an, 0, 0); }
  for (const sg of [-1, 1]) P('box', '#b8b4a8', -1, 1.5, gate + sg * 2.25, .16, 3, .5);
  // terreplein: grass on top of the earth behind the scarp, parade wall beyond
  P('box', '#8a9658', 6.5, H - .2, 0, 11.5, .5, L); P('box', '#7c8a50', 13, H / 2 - .4, 0, 2.5, H - .6, L, 0, 0, -.5);
  // bastions at both ends, pointing at the road
  for (const sg of [-1, 1]){ const z0 = sg * (L / 2 + 2); for (const [dx, dz, ry] of [[-5, 5, .8], [-5, -5, -.8]]){ wallPanel(z0 + sg * 7 + dz, H + .6, dx - 2, dz > 0 ? .78 : -.78, 14.2); } P('box', '#8a9658', -1, H + .3, z0 + sg * 7, 9, .5, 9, 0, .78, 0); }
  // oaks on the ramparts, cannon, flag
  for (const z of [-L * .38, -L * .12, L * .3, L * .44]){ const r = rr(3, 4.6); seg('#4a4038', 7, H, z, 8.5, H + 3, z + 1, .4, .25); for (let i = 0; i < 4; i++) P('blob', pickA(['#46682e', '#3d5c2c', '#527636', '#365228']), 8.5 + rr(-2.5, 3.5), H + 3.4 + rr(0, 1.6), z + 1 + rr(-3, 3), r, r * .55, r, 0, rng() * 3, 0); }
  P('box', '#b8b4a8', 4, H + .15, -L * .25, 4, .3, 4); P('box', '#3a3a3c', 4, H + .9, -L * .25, 1, 1, 2); seg('#141416', 4, H + 1.6, -L * .25 + 1.4, 4, H + 2.2, -L * .25 - 2.8, .48, .3, 'cyl');
  P('cyl', '#e8e8e4', 5, H + 7, L * .08, .08, 14, .08); P('box', 'usflag', 6.5, H + 12.9, L * .08, 2.8, 1.7, .05);
  // Battery Pensacola inside the walls: two levels of black concrete with stairs and an observation station
  for (let z = -18; z < 18; z += 6){ P('box', pickA(['#3a3a3c', '#333336', '#444446', '#2e2e30']), 30, 4.2, z + 3 - 14, 12, 8.4, 6.02); P('box', pickA(['#3a3a3c', '#444446']), 33, 10, z + 3 - 14, 6, 3.2, 6.02); P('box', '#101012', 23.97, 5.6, z + 3 - 14, .06, 2.4, 3.6); }
  P('box', '#2e2e30', 31, 13.6, -22, 3.6, 4, 3.6); P('box', '#101012', 29.17, 14.2, -22, .06, .8, 2.6); for (let z = -32; z < 4; z += 3){ P('box', '#b8bcc0', 24.1, 9, z + 1.5, .05, 1.1, .05); P('box', '#b8bcc0', 24.1, 9.5, z + 1.5, .05, .05, 3); }
  // the Gulf side: brick-faced glacis wall following the road, grass bank behind
  for (let s = a - 20; s < b + 10; s += 4){ fr(s, -(rh + SH + 5.5)); P('box', pickA(BRICK), 0, .7, -2, .8, 1.5, 4.02); P('box', '#b8b4a8', 0, 1.5, -2, .95, .16, 4.04); P('box', '#8a9658', -5, .9, -2, 9.4, .5, 4.02, 0, 0, -.12); }
  // visitor lot outside the walls, a sign, and people's cars
  pad(mid + 4, 1, rh + SH - .2, X - 2.2, -22, 22, 'asph', .05, '#c0c0c4'); lotFrame(mid + 4, 1, rh + SH + 7); carRow(0, -21, -4, .5); carRow(0, 6, 21, .5);
  lotFrame(a - 14, 1, rh + SH + 2.6); for (const z of [-1.6, 1.6]) P('box', BROWN, 0, 1.2, z, .3, 2.4, .3); P('box', sign('FORT PICKENS', BROWN, '#f2ead0', 'bold 24px Georgia, serif'), -.05, 1.5, 0, .2, 1, 3.6);
  if (dmg){ lotFrame(mid - 30, 1, X - 3); for (let i = 0; i < 9; i++) P('box', pickA(BRICK), rr(-2.5, 0), .2, rr(-4, 4), rr(.4, 1), rr(.3, .5), rr(.4, 1), rr(-.3, .3), rng() * 3, 0); P('box', '#1a1614', 1.7, H - 1, 0, .1, 2.2, 4); }   // a stretch of parapet came down
}
// End of the road: the ferry landing pavilion (photo 116: red brick, green hip roof), the seawall and pier, Pensacola Bay.
export function ferryLanding(){
  const len = W.T.len, rh = W.rh; fr(len, 0);
  P('box', '#74767b', 0, -.02, -55, 70, .1, 90); P('box', '#b4b684', 0, -.1, -60, 420, .1, 210); P('box', '#c9c79a', 0, -.12, 80, 320, .1, 120);
  for (let i = 0; i < 40; i++){ const x = rr(-150, 150), z = rr(-98, 10); if (Math.abs(x) < 40) continue; const h = rr(8, 13); seg('#6a5040', x, 0, z, x + rr(-.5, .5), h, z, .2, .12, 'cyl5'); for (let k = 0; k < 4; k++) P('blob', pickA(['#3f5a30', '#46622f', '#4f6c36']), x + rr(-2, 2), h + rr(-2.5, .6), z + rr(-2, 2), rr(1.3, 2.1), rr(.6, .9), rr(1.3, 2.1), 0, rng() * 3, 0); }
  P('box', '#b8b4a8', 0, .2, -101, 140, 1.6, 1.2); for (let x = -60; x <= 60; x += 6) P('box', '#a8a498', x, 1.2, -101, .5, .6, .5);
  for (let z = -104; z > -150; z -= 5){ P('box', '#a89a82', 14, .9, z - 2.5, 4, .2, 5.02); for (const k of [-1.9, 1.9]){ P('cyl', '#6e5e4c', 14 + k, -1, z, .18, 4.4, .18); P('box', 'rail#f4f4ee', 14 + k, 1.5, z - 2.5, .05, 1, 5); } }
  P('box', 'brk#9a5a48', -16, 1.7, -62, 12, 3.4, 26); P('cone4', 'metal#4f8a62', -16, 5.3, -62, 16 / 1.414 * 1.25, 3.8, 30 / 1.414 * 1.25);
  for (let z = -72; z <= -52; z += 5){ P('box', '#f2f0ea', -8.5, 1.6, z, .3, 3.2, .3); P('box', '#6e5e4c', -7, .5, z + 2.5, .6, .08, 2); }
  P('box', 'metal#4f8a62', -9.5, 3.5, -62, 4, .12, 27, 0, 0, .25);
  P('box', 'siding#f2f0ea', 34, 2, -58, 12, 4, 22); P('cone4', 'metal#a8443a', 34, 5.6, -58, 16 / 1.414 * 1.2, 3.2, 26 / 1.414 * 1.2); for (let z = -66; z <= -50; z += 4) P('box', 'glass', 27.96, 2, z, .06, 1.6, 1.6); P('box', sign('VISITOR CENTER', BROWN, '#f2ead0'), 27.9, 3.5, -58, .06, .6, 5);
  for (const x of [-44, -50, -56]){ P('box', '#b8b4a8', x, .2, -20, 3, .4, 3); P('box', '#3a3a3c', x, .9, -20, 1, 1, 1.8); seg('#141416', x, 1.5, -19, x, 2, -23, .42, .28, 'cyl'); }
  P('box', '#c9c6bd', -30, .02, -20, 60, .06, 2); P('box', '#c9c6bd', 20, .02, -58, 16, .06, 2);
  P('cyl', '#e8e8e4', 2, 6, -80, .08, 12, .08); P('box', 'usflag', 3.4, 11.2, -80, 2.6, 1.6, .05);
  endGreens(240, 150, -98, 30, (x, z) => (Math.abs(x) < 37 && z < -9 && z > -101) || Math.abs(x) < 9 || (x > 26 && x < 42 && z < -44 && z > -72) || (x < -40 && x > -60 && z > -24 && z < -16)); P('box', sign('FERRY LANDING', BROWN, '#f2ead0'), 6, 1.6, -42, 3, .8, .1); for (const x of [4.7, 7.3]) P('box', BROWN, x, .8, -42, .14, 1.6, .14);
  for (const [x, z, ry] of [[-22, -30, 0], [-26, -30, 0], [18, -34, 1.57], [18, -40, 1.57], [22, -70, 0], [-30, -90, 1.57]]) car(x, z, ry);
}
