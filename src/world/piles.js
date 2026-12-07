// Curbside debris pile meshes. Pile types and their correct flags are in config.js PILES.
// Each type keeps one dominant read at low res so the flag call stays fair:
//   VEG (green): brown limbs + green leaves, or yellow-green fan fronds
//   VEG also: uprooted shrubs with root balls, cut oak rounds (big, but still green)
//   OTHER (orange): tan boards and fence panels, white drywall, pink insulation, striped awnings,
//     shingle bundles + blue tarp, soggy couch + mattress, big white appliances
//   CRANE (red, street 4): trunks far too thick for the claw, or a tree lying on a power line
//   MIXED: a bit of everything in one pile
// Local frame: x across (fx = toward the road), y up, z along the street. Footprint ~1.6 x 3.4 m.
import { W } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame, at, tp, tr } from './track.js';
import { BROWN, MOSS } from './scenery.js';
import { skin } from './skins.js';

const LEAF = ['#2e5e2a', '#3f7a33', '#22471f'];
// One branch with two side shoots, lying roughly along z.
function branch(x, y, z, len, r, yaw, tilt){
  const bark = skin('bark');
  put('cyl', bark, x, y, z, r, len, r, tilt, Math.PI / 2 + yaw, Math.PI / 2);
  for (const k of [-1, 1]){ const t = rr(.1, .4) * k; put('cyl', bark, x + k * len * .12, y + .1, z + t * len, r * .55, len * .45, r * .55, 0, Math.PI / 2 + yaw + k * .7, Math.PI / 2); }
}
function leafClump(x, y, z, r){
  put('ico', LEAF[(x * 10 & 3) % 3], x, y, z, r * .7, r * .5, r * .7);
  put('box', skin('leaf'), x, y + .05, z, r * 2, .02, r * 2, 0, rr(0, 3), 0);
  put('box', skin('leaf'), x, y, z, r * 1.8, r * 1.4, .02, rr(-.3, .3), rr(0, 3), 0);
}
function brush(ox, oy, n){
  for (let i = 0; i < n; i++) branch(ox + rr(-.5, .5), oy + .2 + i * .14, rr(-.6, .6), rr(1.6, 2.6), rr(.07, .13), rr(-.35, .35), rr(-.15, .15));
  for (let i = 0; i < n - 1; i++) leafClump(ox + rr(-.6, .6), oy + rr(.4, 1), rr(-1.2, 1.2), rr(.45, .7));
}
function round(x, y, z, r, len, ry = 0){ put('cyl', skin('bark'), x, y, z, r, len, r, 0, Math.PI / 2 + ry, Math.PI / 2); put('cyl', 'rings', x + Math.sin(ry) * (len / 2 + .01), y, z + Math.cos(ry) * (len / 2 + .01), r * .95, .03, r * .95, 0, Math.PI / 2 + ry, Math.PI / 2); }
function frond(x, y, z, yaw, tilt, dead){ put('box', skin(dead ? 'frondd' : 'frond'), x, y, z, 1.4, .02, 1.6, tilt, yaw, rr(-.2, .2)); put('cyl', '#b5a060', x + Math.sin(yaw) * .9, y - .02, z + Math.cos(yaw) * .9, .025, 1.2, .025, tilt * .5, Math.PI / 2 + yaw, Math.PI / 2); }
function board(x, y, z, len, yaw, col = '#c8a165'){ put('box', col, x, y, z, .14, .05, len, 0, yaw, rr(-.1, .1)); }
function bag(x, z, r = .32){ put('sph', '#1c1c1e', x, r * .6, z, r, r * .75, r * 1.1, 0, rr(0, 3), 0); put('cone', '#1c1c1e', x, r * 1.35, z, .07, .2, .07); }
function sheets(x, y, z, n){ for (let i = 0; i < n; i++) put('box', skin('dry'), x + rr(-.08, .08), y + i * .07, z, 1.15, .05, i % 3 === 2 ? 1.1 : 2.2, rr(-.06, .06), rr(-.25, .25), rr(-.08, .08)); }
function fridge(x, z, fx, h = 1.75, lie = 0){
  if (lie){ put('box', '#f2f2ec', x, .4, z, .8, .78, h); put('box', skin('fdoor'), x + fx * .4, .4, z, .03, .74, h * .97, Math.PI / 2, 0, 0); return; }
  put('box', '#f2f2ec', x, h / 2, z, .78, h, .78); put('box', skin('fdoor'), x + fx * .4, h / 2, z, .03, h * .98, .74); put('box', '#d8d8d0', x, h + .01, z, .8, .03, .8);
}

export function buildPile(p){
  const rh = W.rh, side = p.side; frame(p.s, side * (rh + 1.8)); const fx = -side;
  put('cyl', '#3a3a2e', 0, .01, 0, 1.3, .02, 1.9);
  switch (p.t){
    case 'limbs':
      brush(0, 0, 6); brush(.2, .45, 3);
      round(fx * .3, .22, 1.3, .22, .5, .3); round(fx * .45, .2, -1.2, .2, .45, -.4);
      break;
    case 'fronds':
      for (let i = 0; i < 9; i++) frond(rr(-.45, .45), .1 + i * .07, rr(-1, 1), rr(-.6, .6) + (i % 2) * Math.PI, rr(-.25, .25), i % 3 === 1);
      for (let i = 0; i < 4; i++) put('cyl', '#9c8a6a', rr(-.3, .3), .12 + i * .1, rr(-.4, .4), .05, 1.8, .05, 0, Math.PI / 2 + rr(-.4, .4), Math.PI / 2);
      break;
    case 'fence':
      for (let i = 0; i < 3; i++) put('box', skin('fen'), rr(-.15, .15), .12 + i * .1, rr(-.2, .2), 1.8, .05, 2.4, rr(-.05, .05), rr(-.2, .2), 0);
      put('box', skin('fen'), -fx * .35, .75, 0, .05, 1.5, 2.4, 0, 0, fx * .35);
      for (const z of [-1.3, 1.25]){ put('box', '#8a6a46', fx * .2, .35, z, .1, .1, 1.9, 0, 0, 0); put('ico', '#a8a49a', fx * .2, .25, z + Math.sign(z) * .9, .22, .2, .22); }
      for (let i = 0; i < 4; i++) board(rr(-.4, .4), .45 + i * .05, rr(-.3, .3), rr(1.4, 2.2), rr(-.6, .6));
      break;
    case 'drywall':
      sheets(0, .06, -.2, 6);
      put('box', '#f2a7b8', fx * .15, .55, .7, .55, .22, 1.2, 0, .2, .1); put('box', '#e8909f', fx * .1, .75, .5, .5, .2, 1.1, 0, -.3, 0);
      put('cyl', '#7a8a96', fx * .45, .22, -.5, .22, 1.9, .22, Math.PI / 2, .15, 0); put('cyl', skin('carp'), fx * .45, .22, -1.46, .2, .02, .2, Math.PI / 2, .15, 0);
      bag(-fx * .4, 1.2); bag(-fx * .1, 1.45, .28);
      for (let i = 0; i < 3; i++) board(rr(-.3, .3), .5 + i * .05, rr(-.6, .2), rr(1.6, 2.3), rr(-.4, .4), '#d8c39a');
      break;
    case 'awning':
      put('box', 'awn', 0, .5, -.1, .06, 1.3, 2.6, .15, 0, side * 1.05);
      put('box', 'awn', fx * .2, .2, .6, 1.2, .05, 1.4, .3, .5, 0);
      for (const z of [-1.1, .9]) put('cyl', '#b4b8c0', 0, .4, z, .04, 2, .04, .2, 0, Math.PI / 2 - .2);
      put('cyl', '#b4b8c0', -fx * .3, .6, 0, .04, 2.6, .04, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) board(rr(-.4, .4), .08 + i * .07, rr(-.5, .5), rr(1.3, 1.8), rr(-.4, .4));
      put('box', '#f0f0ea', fx * .4, .1, -1, .2, .08, 1.6, 0, .3, 0); // torn soffit
      break;
    case 'fridge':
      fridge(-fx * .05, -.4, fx, rr(1.7, 1.85)); fridge(fx * .05, .9, fx, 1, 1);
      put('box', '#f2f2ec', -fx * .1, .2, .9, .6, .4, .5); // freezer drawer
      put('box', '#8a8d92', fx * .3, 1.4, -.4, .04, .05, .9, .6, 0, 0); // tape tail
      break;
    case 'washer':
      for (const [z, t] of [[-.75, .2], [.15, -.1]]){ put('box', '#f2f2ec', 0, .48, z, .8, .96, .8, 0, t, 0); put('box', skin('wfront'), fx * .41, .48, z, .02, .92, .76, 0, t, 0); put('box', '#d0d4da', -fx * .2, 1, z, .3, .1, .78, 0, t, 0); }
      put('cyl', '#efefe8', fx * .05, .7, 1.1, .32, 1.4, .32); put('cyl', '#b4b8c0', fx * .05, 1.42, 1.1, .12, .06, .12);
      put('box', '#e4e4de', 0, 1.13, -.3, .5, .3, .38, 0, .5, 0); // microwave on top
      break;
    case 'trunk':
      round(0, .9, -.2, .9, 3, rr(-.1, .1)); round(-fx * .1, 2.15, .2, .55, 2, rr(-.2, .2)); round(fx * .2, .55, 1.65, .55, 1, .2);
      put('ico', '#5a4630', -fx * .1, 1, -2.2, 1.3, 1.1, .7); // root ball with dirt
      for (let i = 0; i < 5; i++) put('cyl', '#4a3020', rr(-.8, .8), rr(.4, 1.6), -2.4, .07, 1.2, .07, rr(-.8, .8), 0, rr(-1, 1));
      put('cone', MOSS, .3, 1.6, .5, .12, 1, .12, Math.PI); leafClump(fx * .3, .3, 1.2, .6);
      break;
    case 'linetree': {
      put('cyl', skin('bark'), 0, 1.1, -.4, .35, 4.2, .35, Math.PI / 2 - .55, 0, 0);
      brush(0, 0, 4); for (let i = 0; i < 5; i++) leafClump(-side * rr(.2, 1.2), rr(1.4, 2.6), rr(.4, 1.8), rr(.6, .9));
      put('cyl', '#6b5135', side * 1.3, 3, 0, .15, 6, .15, 0, 0, side * .12); put('box', '#6b5135', side * 1.6, 5.7, 0, .12, .12, 1.8);
      const dx = -side * 2.7, dy = -4.7, L = Math.hypot(dx, dy); put('cyl', '#111111', side * .45, 2.55, 0, .04, L, .04, 0, 0, Math.atan2(-dx, dy));
      put('cyl', '#111111', side * .3, 2.9, .9, .035, L * .9, .035, .2, 0, Math.atan2(-dx, dy));
      at(p.s); W.sparks.push({pos:tp.clone().addScaledVector(tr, side * (rh + 1.8) - side * 1.6).setY(tp.y + .35)}); break; }
    case 'shrubs': // uprooted azaleas and hedge: green balls with dirt root balls
      for (let i = 0; i < 5; i++){ const x = rr(-.5, .5), z = -1.2 + i * .6, r = rr(.45, .7);
        put('ico', LEAF[i % 3], x, r * .8, z, r, r * .8, r); put('box', skin('leaf'), x, r * .9, z, r * 2, .02, r * 2, 0, rr(0, 3), 0);
        put('ico', '#5a4630', x + fx * r * .8, .25, z, .3, .25, .3); }
      for (let i = 0; i < 3; i++) put('cyl', '#4a3020', rr(-.4, .4), .3, rr(-1, 1), .03, .8, .03, rr(-1, 1), 0, Math.PI / 2);
      break;
    case 'logs': // oak cut into rounds by a homeowner: big, but the claw can take it
      for (let i = 0; i < 3; i++) round(rr(-.15, .15), .32, -1.1 + i * 1.05, .32, .8, rr(-.2, .2));
      for (let i = 0; i < 2; i++) round(rr(-.1, .1), .85, -.55 + i * 1.05, .28, .75, rr(-.2, .2));
      brush(fx * .3, 0, 2);
      break;
    case 'roofing': // shingle bundles, torn tar paper, a blue tarp, a strip of drip edge
      put('box', '#2a64c8', 0, .12, 0, 1.6, .2, 2.8, rr(-.1, .1), rr(-.2, .2), 0);
      for (let i = 0; i < 5; i++) put('box', skin('shg', '#5a5550'), rr(-.4, .4), .28 + i * .08, rr(-.9, .9), .9, .06, 1.1, rr(-.15, .15), rr(-.6, .6), rr(-.1, .1));
      put('box', '#1c1c1c', fx * .2, .55, .8, .9, .04, 1.3, .3, .4, 0); // tar paper
      put('box', '#c8ccd0', -fx * .3, .5, -.6, .05, .05, 2.2, .1, .2, 0); // drip edge
      bag(fx * .45, -1.4, .3);
      break;
    case 'furniture': // a soaked couch, a mattress leaning on it, a chair
      put('box', '#6a5a7a', 0, .32, -.2, .9, .45, 2.1); put('box', '#5e4e6c', -fx * .32, .7, -.2, .26, .5, 2.1); for (const z of [-1.2, .8]) put('box', '#5e4e6c', 0, .55, z, .9, .3, .22);
      put('box', '#ece6d6', fx * .35, .75, .1, .2, 1.4, 1.9, 0, 0, fx * .5); put('box', '#d8cfb8', fx * .44, .75, .1, .02, 1.3, 1.8, 0, 0, fx * .5);
      put('box', '#8a6040', 0, .35, 1.45, .5, .06, .5, .4, .3, 0); for (const [a, b] of [[-.2, -.2], [.2, .2]]) put('box', '#8a6040', a, .2, 1.45 + b, .05, .4, .05);
      break;
    case 'mixed':
      brush(-fx * .2, 0, 3); sheets(fx * .2, .08, -.6, 3); fridge(fx * .2, .9, fx, 1.1);
      put('box', 'awn', -fx * .1, .3, -.2, .5, .06, .9, 0, 1, 0); bag(-fx * .3, -1.3); board(0, .6, .2, 2, .3);
      break;
  }
}
