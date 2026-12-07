// The small things that make the island read as a real place: street furniture along the town
// stretch, the Gulf pier at Casino Beach, lifeguard towers and a few beach umbrellas, the brown park
// signs, shorebird nesting posts on the overwash flats, an osprey platform, and the far shore of the sound.
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr } from '../12th-avenue/kit.js';
import { C, sign } from '../12th-avenue/buildings.js';
import { SH, landAt } from './terrain.js';

const BROWN = '#5a3e2a';
// One piece of street furniture at (s, x): k picks which.
function piece(s, x, k){
  const sd = Math.sign(x), dmg = C.dmg, tip = dmg && rng() < .2;
  fr(s, x, 0, sd > 0 ? 0 : Math.PI);
  if (k === 'box'){ P('box', '#4a6a4e', 0, .55, 0, .9, 1.1, 1.3); P('box', '#3a563e', 0, 1.13, 0, .96, .06, 1.36); }
  else if (k === 'hydrant'){ P('cyl', '#c8a020', 0, .35, 0, .13, .7, .13); P('sph', '#c8a020', 0, .72, 0, .14, .12, .14); P('cyl', '#c8a020', 0, .45, 0, .07, .34, .07, Math.PI / 2, 0, 0); }
  else if (k === 'cans'){ for (const [z, c] of [[-.45, '#2b4a6a'], [.45, '#3a3a34']]) P('box', c, 0, tip ? .33 : .55, z, tip ? 1.05 : .62, tip ? .62 : 1.05, .7, 0, 0, 0); }
  else if (k === 'bench'){ P('box', '#8a7a62', 0, .45, 0, .5, .07, 1.8); P('box', '#8a7a62', .24, .78, 0, .06, .5, 1.8); for (const z of [-.7, .7]) P('box', '#3a3a3a', 0, .22, z, .5, .44, .07); }
  else if (k === 'access'){ P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035, 0, 0, tip ? rr(-.4, .4) : 0); P('box', sign('BEACH ACCESS', '#1f5aa8', '#ffffff'), -.02, 2.1, 0, .04, .5, 1.5); }
  else if (k === 'speed'){ P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035, 0, 0, tip ? rr(-.4, .4) : 0); P('box', 'spd30', 0, 2.2, 0, .03, .75, .6); }
  else if (k === 'shelter'){ for (const z of [-1.4, 1.4]) P('box', '#3a5a6a', .6, 1.2, z, .08, 2.4, .08); P('box', '#3a5a6a', 0, 2.45, 0, 1.8, .08, 3.2); P('box', 'glass', .62, 1.3, 0, .04, 1.8, 2.7); P('box', '#8a7a62', .3, .45, 0, .4, .06, 2.4); P('box', sign('TROLLEY STOP', '#f2f0ea', '#1f5aa8'), -.5, 2.2, 1.5, .04, .4, 1.1); }
  else if (k === 'shower'){ P('box', '#c9c6bd', 0, .05, 0, 1.6, .1, 1.6); P('cyl', '#b8bcc0', 0, 1.1, 0, .05, 2.2, .05); P('cyl', '#b8bcc0', -.2, 2.15, 0, .03, .4, .03, 0, 0, Math.PI / 2); }
}
export function streetFurniture(a, b){
  const rh = W.rh;
  for (let s = a; s < b; s += rr(14, 26)){ piece(s, rh + SH + rr(8, 9.4), pickA(['box', 'hydrant', 'cans', 'bench', 'speed', 'box', 'cans', 'shelter'])); if (rng() < .55) piece(s + rr(4, 10), -(rh + SH + rr(2.6, 4)), pickA(['access', 'cans', 'shower', 'access', 'hydrant'])); }
}
// The Gulf fishing pier at Casino Beach: concrete deck on pile bents running out over the surf; the storm took a span.
export function gulfPier(s, x0, len = 260){
  const sd = -1;
  for (let d = 0; d < len; d += 9){
    const gone = C.dmg && d > 120 && d < 150; fr(s, sd * (x0 + d), 0, 0); const lift = 0;
    for (const z of [-2.2, 2.2]) P('cyl', '#a8a498', 0, -1.5, z, .3, 10, .3); P('box', '#989488', 0, 3.2, 0, .7, .6, 5.6);
    if (gone){ if (d < 135) P('box', '#b8b4a8', 3, 1.2, 1, 9, .5, 5, 0, .2, .5); continue; }
    P('box', '#c4c0b4', 4.5, 3.75, 0, 9.04, .5, 6); for (const z of [-2.9, 2.9]){ P('box', '#b8b4a8', 4.5, 4.6, z, 9, .08, .1); for (const u of [0, 3, 6]) P('box', '#b8b4a8', u + 1.5, 4.3, z, .1, .7, .1); }
    if (d % 54 === 27) P('cyl', '#9a9ea2', 4.5, 6.4, 2.6, .07, 5, .07);
  }
  fr(s, sd * (x0 + len), 0, 0); P('box', '#c4c0b4', 4, 3.75, 0, 16, .5, 16);
}
export function lifeguard(s, x, col = '#d8382a'){
  fr(s, x, 0, x < 0 ? Math.PI : 0);
  for (const u of [-.9, .9]) for (const z of [-.9, .9]) seg('#e8e4d8', u * 1.3, 0, z * 1.3, u, 2.4, z, .07, .07, 'cyl5');
  P('box', '#e8e4d8', 0, 2.45, 0, 2.6, .1, 2.6); P('box', col, .3, 3.3, 0, 1.6, 1.6, 2); P('box', '#e8e4d8', .3, 4.2, 0, 2.2, .1, 2.6, 0, 0, .08); P('box', 'glass', -.52, 3.4, 0, .04, .7, 1.4);
  for (let k = 0; k < 7; k++) P('box', '#e8e4d8', 1.5 + k * .3, 2.3 - k * .33, 0, .3, .06, 1);
  P('cyl', '#d8d8d4', -1.2, 3.6, 1.2, .03, 2.4, .03); P('box', C.dmg ? '#c8282c' : '#e8c020', -1.2, 4.5, 1.6, .03, .5, .8);
}
// A few umbrellas and chairs left on the beach (some blown inside out).
export function umbrellas(a, b, sd, x0, n = 6){
  for (let i = 0; i < n; i++){ const s = rr(a, b), x = sd * (x0 + rr(0, 12)), c = pickA(['#e83a3a', '#2a7ad8', '#f2c21a', '#2aa87a', '#f07a1a']); fr(s, x, 0, rng() * 6); const down = C.dmg && rng() < .45;
    if (down){ P('cone', c, 0, .5, 0, 1.2, .9, 1.2, 1.9, 0, .3); seg('#e8e4d8', 0, .3, 0, 1.6, .5, .4, .03, .03, 'cyl5'); }
    else { P('cyl', '#e8e4d8', 0, 1.05, 0, .03, 2.1, .03, 0, 0, .12); P('cone', c, -.26, 2.1, 0, 1.25, .5, 1.25, 0, 0, .12); }
    for (const k of [-.7, .7]){ P('box', pickA(['#2a64c8', '#e8e4d8', '#3aa0a8']), k, .28, .9, .55, .06, .9, .25); P('box', '#b8bcc0', k, .14, .9, .5, .28, .05); } }
}
// Brown park signs on timber posts.
export function parkBoard(s, x, text, w = 2.6){ fr(s, x, 0, 0); for (const u of [-w / 2 + .1, w / 2 - .1]) P('box', BROWN, u, .8, 0, .12, 1.6, .12, 0, 0, 0); P('box', sign(text, BROWN, '#f2ead0'), 0, 1.35, .05, w, .62, .06, 0, 0, C.dmg && rng() < .3 ? rr(-.12, .12) : 0); }
// Shorebird nesting area: thin posts with twine and small white signs across the overwash flat.
export function nesting(a, b, sd, x0){
  let prev = null;
  for (let s = a; s < b; s += 7){ const x = sd * (x0 + Math.sin(s * .1) * 1.5); fr(s, x, 0, 0); P('cyl', '#b8a888', 0, .6, 0, .03, 1.2, .03, rr(-.1, .1), 0, rr(-.1, .1)); P('box', '#f2f2ee', 0, 1.05, 0, .04, .32, .4); P('box', '#3a3a3a', -.03, 1.08, 0, .01, .1, .28); P('box', '#c8c0a0', 0, .9, -3.5, .012, .012, 7); }
}
export function ospreyPole(s, x){ fr(s, x); P('cyl', '#7a6a56', 0, 5, 0, .14, 10, .14); P('box', '#7a6a56', 0, 10, 0, 1.4, .1, 1.4); P('ico', '#5a4a38', 0, 10.35, 0, .8, .35, .8); P('ico', '#f2f0ea', .1, 10.75, 0, .16, .2, .16); P('ico', '#3a3028', .1, 10.62, .05, .22, .16, .3); }
// The mainland across the sound: a low dark tree line with a few pale buildings, on the horizon.
export function farShore(len){
  for (let s = -40; s < len + 40; s += rr(16, 30)){ const d = landAt(Math.max(1, Math.min(len - 1, s)), 1); if (d > 100) continue; fr(s, W.rh + d + 470, 0, 0); const y = -(W.T.P[0].y); const w = rr(26, 50); P('blob', pickA(['#3d5a3a', '#35523a', '#456240']), 0, y + 2, 0, 14, rr(5, 9), w, 0, 0, 0); if (rng() < .22) P('box', pickA(['#e8e4da', '#d8d4c8', '#c8d0d8']), -14, y + rr(4, 9), rr(-10, 10), 6, rr(8, 18), rr(8, 16)); }
}

// Pieces of the old road: Fort Pickens Rd has been rebuilt after every big storm, and the surge leaves
// slabs of broken asphalt tilted in the sand beside the new lanes.
export function brokenRoad(a, b, sd){
  for (let s = a; s < b; s += rr(5, 11)){ fr(s, sd * (W.rh + SH + rr(3.5, 9)), 0, rr(-.5, .5)); const n = 1 + (rng() * 3 | 0);
    for (let i = 0; i < n; i++){ const w = rr(1.4, 3.2), l = rr(1.6, 3.6), x = rr(-2, 2), z = rr(-2, 2), rx = rr(-.35, .35), rz = rr(-.3, .3); P('box', pickA(['#5a5c60', '#66686c', '#4e5054']), x, .12, z, w, .18, l, rx, 0, rz); P('box', '#8a8474', x, .02, z, w * .98, .1, l * .98, rx, 0, rz); if (rng() < .4) P('box', '#d8b23a', x, .225, z, .12, .012, l * .9, rx, 0, rz); } }
}
// Sand the surge carried into a paved lot: thin fans and low drifts (call after framing the lot's center).
export function sandFans(xw, zw, n = 8){ for (let i = 0; i < n; i++){ const x = rr(-xw / 2, xw / 2), z = rr(-zw / 2, zw / 2), r = rr(1.2, 3.2); P('disc', pickA(['#f6f3e9', '#f1eee2', '#eeeadc']), x, .035, z, r, 1, r * rr(1, 2.2), 0, rng() * 3, 0); if (rng() < .3) P('sph', '#f6f3e9', x, 0, z, r * .7, rr(.12, .3), r); } }
// Golf cart (the island's second car), in the current frame at local (x, z).
export function golfCart(x, z, ry = 0){ const sy = Math.sin(ry), cy = Math.cos(ry), col = pickA(['#f2f0ea', '#2a7a6a', '#c8282c', '#24407a', '#e8c020']), B = (c, u, y, v, sx, h, sz) => P('box', c, x + u * cy + v * sy, y, z - u * sy + v * cy, sx, h, sz, 0, ry, 0);
  B(col, 0, .5, 0, 1.2, .35, 2.4); B(col, 0, .75, -.9, 1.15, .3, .6); B('#e8e4d8', 0, .82, .3, 1.1, .12, .9); B('#e8e4d8', 0, 1.1, .7, 1.1, .5, .12); B('#f2f0ea', 0, 1.95, .1, 1.3, .07, 1.9); for (const u of [-.58, .58]) for (const v of [-.8, .9]) B('#2a2a2c', u, 1.35, v, .05, 1.2, .05);
  for (const u of [-.6, .6]) for (const v of [-.8, .8]) P('cyl', '#17181a', x + u * cy + v * sy, .24, z - u * sy + v * cy, .24, .2, .24, 0, ry, Math.PI / 2); }
// Boat on a trailer in a driveway.
export function boatTrailer(x, z, ry = 0){ const sy = Math.sin(ry), cy = Math.cos(ry), B = (c, u, y, v, sx, h, sz, tilt = 0) => P('box', c, x + u * cy + v * sy, y, z - u * sy + v * cy, sx, h, sz, tilt, ry, 0);
  B('#8a8e92', 0, .45, 0, 1.6, .1, 6); B('#8a8e92', 0, .45, -3.6, .1, .1, 1.6); for (const u of [-.95, .95]) P('cyl', '#17181a', x + u * cy + 1 * sy, .32, z - u * sy + 1 * cy, .32, .22, .32, 0, ry, Math.PI / 2);
  const c = pickA(['#f2f2ee', '#e8e4d8', '#9ab4c8']); B(c, 0, 1.05, .2, 2.1, .9, 5.6); B(c, 0, 1.1, -3, 1.3, .7, 1.2, .25); B('#2a4a8a', 0, 1.2, .2, 2.14, .14, 5.64); B('#e8e4d8', 0, 1.75, .6, 1.3, .6, 1.4); B('glass', 0, 2.15, .1, 1.2, .4, .06); B('#2a2a2c', 0, 1.3, 3.2, .5, .9, .4); }

// Gulls loafing on the sand and a pelican or two on posts.
export function gulls(a, b, sd, x0, x1, n){ for (let i = 0; i < n; i++){ const s = rr(a, b), x = sd * rr(x0, x1); fr(s, x, 0, rng() * 6); const m = 1 + (rng() * 4 | 0); for (let k = 0; k < m; k++){ const u = rr(-1.5, 1.5), v = rr(-1.5, 1.5), ry = rng() * 6; P('ico', '#f4f4f0', u, .2, v, .1, .1, .19, 0, ry, 0); P('box', '#9aa0a6', u, .24, v, .17, .05, .2, 0, ry, 0); P('ico', '#f4f4f0', u - Math.sin(ry) * .15, .32, v - Math.cos(ry) * .15, .06, .06, .06); P('box', '#e8b020', u - Math.sin(ry) * .23, .31, v - Math.cos(ry) * .23, .02, .02, .07, 0, ry, 0); } } }
export function pelicanPost(s, x){ fr(s, x, 0, rng() * 6); P('cyl', '#7a6a56', 0, .9, 0, .13, 1.8, .13); P('ico', '#8a8478', 0, 2.05, 0, .2, .26, .34); P('ico', '#e8e4d8', 0, 2.42, -.22, .1, .12, .1); P('box', '#c8a060', 0, 2.3, -.45, .05, .06, .38, .5); }
// Timber bollards along the local z edge of a lot (call after framing the lot).
export function bollards(x, z0, z1, step = 2.2){ for (let z = z0; z <= z1; z += step) P('cyl5', '#7a6a56', x, .4, z, .11, .8, .11, rr(-.08, .08), 0, rr(-.08, .08)); }
// Parking lot light: a tall dark pole with two heads.
export function lotLight(x, z){ const lean = C.dmg && rng() < .3 ? rr(-.2, .2) : 0; P('cyl', '#3a3e42', x, 4.5, z, .1, 9, .1, lean, 0, 0); P('box', '#3a3e42', x, 9 * Math.cos(lean), z - 9 * Math.sin(lean), 2.2, .1, .3); for (const k of [-1, 1]) P('box', '#c8ccd0', x + k * 1, 8.9 * Math.cos(lean), z - 9 * Math.sin(lean), .6, .12, .4); P('cyl', '#b8b4a8', x, .4, z, .3, .8, .3); }
// Loose tufts, shrubs and a few wind-bent oaks over the flat ground past the end of the track (local coords in the current frame).
export function endGreens(n, xr, z0, z1, skip){ for (let i = 0; i < n; i++){ const x = rr(-xr, xr), z = rr(z0, z1); if (skip(x, z)) continue; const k = rng(); if (k < .6) P('tuft', pickA(['#7c9a4c', '#6c8c44', '#8aa654', '#a89c62']), x, 0, z, rr(.8, 1.6), rr(.5, 1), rr(.8, 1.6), 0, rng() * 6, 0); else if (k < .9){ const r = rr(.8, 1.8); P('blob', pickA(['#5a6a3a', '#4a5c34', '#6a7440']), x, r * .4, z, r, r * .6, r, 0, rng() * 3, 0); } else { seg('#4a4038', x, 0, z, x + 1.2, 2.6, z + .5, .3, .2); for (let j = 0; j < 4; j++){ const r = rr(2, 3.2); P('blob', pickA(['#46682e', '#3d5c2c', '#527636']), x + 1.5 + rr(-2, 3), 3 + rr(0, 1.4), z + rr(-2.5, 2.5), r, r * .5, r, 0, rng() * 3, 0); } } } }
