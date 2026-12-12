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
import { rr, pickA } from '../rng.js';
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

// Seashore pieces. A palm trunk is grey-tan with ring scars and a pale cut end, so it does not read as an oak round.
function palmSec(x, y, z, r, len, ry = 0){
  const sx = Math.sin(ry), cz = Math.cos(ry);
  put('cyl', '#8f8068', x, y, z, r, len, r, 0, Math.PI / 2 + ry, Math.PI / 2);
  for (let k = -1; k <= 1; k++) put('cyl', '#6a5c46', x + sx * k * len * .3, y, z + cz * k * len * .3, r * 1.06, .07, r * 1.06, 0, Math.PI / 2 + ry, Math.PI / 2);
  for (const e of [-1, 1]) put('cyl', '#dccba0', x + sx * e * (len / 2 + .01), y, z + cz * e * (len / 2 + .01), r * .93, .03, r * .93, 0, Math.PI / 2 + ry, Math.PI / 2);
}
// One uprooted clump of dune grass lying on its side: sandy root ball, long blades, seed heads at the tips.
function oatClump(x, z, yaw, n = 6){
  put('ico', '#cdbf98', x, .22, z, .36, .26, .36); for (let i = 0; i < 3; i++) put('cyl', '#5a4a34', x - Math.sin(yaw) * .25 + rr(-.15, .15), .16, z - Math.cos(yaw) * .25 + rr(-.15, .15), .015, .5, .015, rr(-.6, .6), Math.PI / 2 + yaw, Math.PI / 2);
  for (let i = 0; i < n; i++){ const a = yaw + rr(-.6, .6), L = rr(1.4, 2.1), up = rr(.15, .7), h = Math.cos(up) * L / 2;
    put('cyl', i % 3 ? '#c9b667' : '#93a557', x + Math.sin(a) * h, .2 + Math.sin(up) * L / 2, z + Math.cos(a) * h, .04, L, .04, up, Math.PI / 2 + a, Math.PI / 2);
    if (i % 2 === 0) put('ico', '#e0bf62', x + Math.sin(a) * h * 2, .22 + Math.sin(up) * L, z + Math.cos(a) * h * 2, .1, .1, .28, 0, a, 0); }
}
// Sun-bleached driftwood: silver-grey, no bark, no leaves.
function drift(x, y, z, r, len, ry, tilt = 0){
  put('cyl', '#9d9484', x, y, z, r, len, r * .8, tilt, Math.PI / 2 + ry, Math.PI / 2);
  put('cyl', '#857c6c', x + Math.sin(ry + .8) * len * .22, y + .12, z + Math.cos(ry + .8) * len * .22, r * .45, len * .45, r * .4, .3, Math.PI / 2 + ry + .8, Math.PI / 2);
}
function buoy(x, y, z, col, r = .2){ put('sph', col, x, y, z, r, r * 1.25, r); put('cyl', '#f0f0ea', x, y + r * 1.2, z, .03, .5, .03, rr(-.5, .5), 0, rr(-.5, .5)); put('cyl', '#22262c', x, y, z, r * 1.02, .06, r * 1.02); }
function crabTrap(x, y, z, ry, tilt = 0){ put('box', skin('trap'), x, y, z, .8, .5, .8, tilt, ry, 0); put('box', '#1c2c20', x, y - .24, z, .82, .03, .82, tilt, ry, 0); put('box', '#d8d2c0', x, y, z, .2, .2, .2, tilt, ry, 0); }
function rope(x, z){ for (let i = 0; i < 5; i++) put('cyl', '#d9c88e', x + rr(-.25, .25), .05 + i * .02, z + rr(-.3, .3), .028, rr(.7, 1.2), .028, 0, Math.PI / 2 + rr(-1.5, 1.5), Math.PI / 2); }
const DECK = ['#a39a86', '#b5ac98', '#958d7a', '#aaa692'];
const MGC = ['#8a3ac8', '#2aa84a', '#f0c020', '#e04a8a', '#d8dce4', '#2a7ae0'];   // Mardi Gras beads: purple, green, gold, then pink, silver, blue
const CUPS = ['#7a2aa8', '#2a9a3a', '#e8b820', '#f2f0ea', '#c83a3a'];         // throw cups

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
    case 'palmlog': // a cabbage palm the claw crew cut up: ringed grey trunk sections and the crown of fronds
      palmSec(0, .27, -.75, .27, 1.5, .12); palmSec(fx * .1, .27, .95, .26, 1.3, -.2); palmSec(-fx * .05, .76, -.1, .25, 1.2, .3);
      put('ico', '#7a6a48', fx * .35, .32, 1.55, .34, .3, .36);
      for (let i = 0; i < 5; i++) frond(fx * .35 + rr(-.3, .3), .35 + i * .06, 1.5 + rr(-.2, .3), rr(-.9, .9), rr(-.2, .2), i % 2 === 1);
      for (let i = 0; i < 3; i++) put('cyl', '#9c8a6a', rr(-.4, .4), .08, rr(-1.2, .4), .05, 1.5, .05, 0, Math.PI / 2 + rr(-.5, .5), Math.PI / 2);
      break;
    case 'seaoats': // dune plants the surge tore out: sea oats and beach grass with sandy roots, a tangle of vine
      for (let i = 0; i < 5; i++) oatClump(rr(-.45, .45), -1.25 + i * .6, rr(-.5, .5) + (i % 2) * Math.PI, 8);
      put('box', skin('leaf'), fx * .2, .5, -.3, 1.2, .02, 1.5, rr(-.1, .1), rr(0, 3), 0); put('box', skin('leaf'), -fx * .2, .62, .7, 1, .02, 1.1, rr(-.1, .1), rr(0, 3), 0);
      for (const [x, z] of [[.25, -.9], [-.3, .2], [.1, 1.1]]) put('ico', '#5d8a3c', x, .5, z, .38, .3, .42);
      put('ico', '#e6dcc0', -fx * .35, .1, 0, .7, .14, 1.3);
      break;
    case 'driftwood': // bleached trunks and root wads the Gulf threw over the dunes
      drift(0, .32, -.3, .32, 3.1, .12); drift(fx * .25, .26, .5, .25, 2.6, -.35); drift(-fx * .15, .78, .1, .22, 2.5, .5, .12); drift(fx * .1, 1.05, -.5, .14, 2, -.7, -.2);
      put('ico', '#8c8474', -fx * .05, .5, -1.9, .62, .6, .4);
      for (let i = 0; i < 5; i++) put('cyl', '#b8b1a2', rr(-.5, .5), rr(.3, 1), -2.15, .05, .9, .05, rr(-.9, .9), 0, rr(-1, 1));
      put('ico', '#e6dcc0', fx * .3, .08, 1.2, .5, .1, .6);
      break;
    case 'sandfence': // slatted dune fence: one run still half up on its posts, one flat, one rolled by the surf
      put('box', skin('sandf'), -fx * .4, .62, -.1, .03, 1.2, 2.6, 0, 0, fx * .45);
      for (const z of [-1.35, -.1, 1.15]) put('cyl', '#6e5a40', -fx * .5, .6, z, .045, 1.5, .045, 0, 0, fx * .45);
      put('box', skin('sandf'), fx * .15, .1, .3, 1.2, .03, 2.4, rr(-.06, .06), rr(-.2, .2), 0);
      put('box', skin('sandf'), fx * .3, .2, -.7, 1.2, .03, 1.6, .12, .9, .1);
      put('cyl', skin('sandf'), fx * .35, .3, 1.1, .3, 1.2, .3, 0, .5, Math.PI / 2); put('cyl', '#5a4630', fx * .35, .3, 1.1, .27, 1.16, .27, 0, .5, Math.PI / 2);
      put('ico', '#e6dcc0', 0, .1, -.9, .8, .16, .9);
      break;
    case 'boardwalk': { // a dune walkover the surge broke up: a run of grey deck planks on stringers, posts and handrail
      const tl = fx * .22;
      for (const x of [-.5, .5]) put('box', '#7d7563', x, .2, 0, .08, .2, 3, 0, 0, tl);
      for (let i = 0; i < 9; i++){ if (i === 3 || i === 6) continue; put('box', DECK[i % 4], 0, .34, -1.28 + i * .32, 1.5, .05, .27, 0, rr(-.06, .06), tl); }
      for (const z of [-1.2, 1.1]) put('box', '#8a8270', -fx * .7, .8, z, .12, 1.6, .12, 0, 0, fx * .3);
      put('box', '#b5ac98', -fx * .93, 1.55, -.05, .16, .06, 2.7, 0, 0, fx * .3); put('box', '#958d7a', -fx * .78, 1.05, -.05, .1, .05, 2.5, 0, 0, fx * .3);
      for (let i = 0; i < 4; i++) board(rr(-.3, .5) * fx, .42 + i * .06, rr(-.6, .6), rr(1.3, 1.6), Math.PI / 2 + rr(-.5, .5), DECK[i]);
      put('cyl', '#6a6252', fx * .55, .4, 1.45, .13, .8, .13, .3, 0, .2);
      break; }
    case 'washup': // gear off the boats and docks: crab traps, floats, a coil of line, a dock box lid
      crabTrap(-fx * .1, .28, -1, .3); crabTrap(fx * .15, .28, -.1, -.4); crabTrap(0, .78, -.55, .8, .25);
      buoy(fx * .35, .3, .8, '#ff7a1a', .3); buoy(-fx * .25, .27, 1.15, '#f2f0e8', .26); buoy(fx * .1, .25, 1.55, '#f0c81e', .24); buoy(-fx * .3, .9, -.3, '#ff7a1a', .22);
      put('cyl', '#e8e4d8', -fx * .4, .2, .45, .19, .9, .19, 0, .4, Math.PI / 2); put('cyl', '#2a64c8', -fx * .4, .2, .45, .195, .25, .195, 0, .4, Math.PI / 2);
      rope(fx * .35, -.2); put('box', '#3f78b8', fx * .4, .1, -1.35, .7, .12, .5, 0, .5, .1);
      break;
    // Downtown (Palafox to the bay): what came off the shops and out of the streetscape.
    case 'plywood': // storm boards off the shop windows, some still spray-painted, with the 2x4s that braced them
      for (let i = 0; i < 4; i++) put('box', skin('ply'), rr(-.1, .1), .05 + i * .045, rr(-.25, .25), 1.2, .03, 2.4, rr(-.04, .04), rr(-.18, .18), 0);
      put('box', skin(rr(0, 1) < .5 ? 'plyopen' : 'plygo'), -fx * .45, .78, -.1, .04, 1.2, 2.4, 0, 0, fx * .32);
      put('box', skin('ply'), fx * .3, .62, .9, .03, 1.1, 1.3, .2, .3, -fx * .5);
      for (let i = 0; i < 4; i++) board(rr(-.4, .4), .3 + i * .05, rr(-.4, .4), rr(1.8, 2.5), rr(-.5, .5), '#b8925a');
      for (let i = 0; i < 2; i++) put('cyl', '#8a8e94', rr(-.3, .3), .25, rr(-1, 1), .012, .2, .012, rr(-1, 1), 0, rr(-1, 1));   // screws
      break;
    case 'cafe': // the patio set off a sidewalk cafe: bistro tables, a tangle of chairs, a broken umbrella
      for (const [z, t] of [[-1.05, .3], [.95, -1.2]]){ put('cyl', '#1e3a2c', 0, .38, z, .34, .04, .34, t, 0, .2); put('cyl', '#2a2a2c', 0, .2, z + .05, .03, .4, .03, t + 1.2, 0, .2); put('cyl', '#2a2a2c', fx * .2, .03, z + .2, .2, .03, .2, t, 0, 0); }
      for (let i = 0; i < 5; i++){ const z = -1.3 + i * .62, ry = rr(-1, 1), tl = rr(-.9, .9), y = .25 + (i % 2) * .2, c = i % 3 ? '#2a2a2c' : '#6a7078';
        put('box', c, rr(-.25, .25), y, z, .42, .04, .42, tl, ry, 0); put('box', c, rr(-.25, .25), y + .2, z + .18, .42, .38, .03, tl, ry, 0);
        for (const [a, b] of [[-.18, -.18], [.18, .18], [-.18, .18], [.18, -.18]]) put('cyl', c, a, y - .2, z + b, .012, .42, .012, tl, ry, 0); }
      put('cone', pickA(['#c83a3a', '#1e5a8a', '#e8dcc0', '#2a6a4a']), fx * .3, .55, .2, .9, .5, .9, Math.PI / 2 - .3, .4, 0);
      put('cyl', '#d8d4c8', fx * .1, .45, -.3, .025, 2.2, .025, Math.PI / 2 - .3, .4, 0);
      put('box', '#c8c0b0', -fx * .4, .15, 1.6, .5, .3, .5, 0, .4, .3);   // a cracked planter
      break;
    case 'signs': // shop signs and street furniture the wind took: a blade sign, a sandwich board, a banner on its bent arm
      put('box', skin('shopsign'), -fx * .2, .12, -.4, 1.0, .05, 2.2, .06, .15, 0); put('box', '#2a2a2c', -fx * .2, .08, -.4, 1.06, .04, 2.26, .06, .15, 0);
      put('box', skin('chalk'), fx * .2, .5, .9, .05, .9, .62, 0, .4, fx * .9); put('box', skin('chalk'), fx * .45, .4, .95, .05, .9, .62, 0, .4, -fx * .2);
      put('cyl', '#1a1a1c', 0, .1, .2, .03, 2.6, .03, Math.PI / 2, .2, 0); put('box', pickA(['#5a2a8a', '#1e5a8a', '#c8a020', '#2a7a4a']), .04, .35, -.2, .02, .6, .9, .3, .2, .2);
      put('box', '#b9bcc0', fx * .3, .22, -1.4, .7, .05, .5, .2, .3, 0); put('cyl', '#9ea2a6', fx * .1, .05, -.9, .03, 1.6, .03, Math.PI / 2, .9, 0);
      for (let i = 0; i < 3; i++) board(rr(-.4, .4), .2 + i * .05, rr(-.6, .6), rr(1.2, 1.8), rr(-.5, .5), '#a8885a');
      break;
    case 'wrack': // seagrass and marsh grass the surge rolled up the shore: dark wet mats, reeds, a few fronds
      for (let i = 0; i < 7; i++) put('ico', pickA(['#3e4428', '#4a4a2a', '#36381f', '#5a5434']), rr(-.4, .4), .12, -1.4 + i * .45, rr(.45, .7), rr(.16, .26), rr(.4, .6), 0, rr(0, 3), 0);
      for (let i = 0; i < 12; i++){ const a = rr(-.8, .8), L = rr(.8, 1.4); put('cyl', pickA(['#8a8450', '#a09a5a', '#6a6a3a']), rr(-.4, .4), .28, rr(-1.3, 1.3), .02, L, .02, rr(-.3, .3), Math.PI / 2 + a, Math.PI / 2); }
      for (let i = 0; i < 3; i++) frond(rr(-.3, .3), .3 + i * .06, rr(-1, 1), rr(-.6, .6), rr(-.2, .2), true);
      put('box', skin('leaf'), fx * .15, .32, .3, 1.1, .02, 1.6, rr(-.1, .1), rr(0, 3), 0);
      break;
    // What the Mardi Gras parade leaves in the gutter on Palafox (downtown.js deals them there; Adam flags them orange)
    case 'cups': // a city trash can knocked over and spilling toward the street: throw cups by the dozen, bags, a case box stamped flat, cans, napkins
      put('cyl', '#2a4a3a', -fx * .3, .31, -.75, .31, .9, .31, Math.PI / 2, 0, 0); put('cyl', '#141614', -fx * .3, .31, -.29, .27, .02, .27, Math.PI / 2, 0, 0); put('cyl', '#3a5a4a', -fx * .3, .31, -.31, .33, .05, .33, Math.PI / 2, 0, 0);
      bag(fx * .1, -1.45, .34); put('sph', '#ecece4', fx * .35, .22, .95, .28, .22, .34, 0, rr(0, 3), 0); put('cone', '#ecece4', fx * .35, .46, .95, .06, .16, .06);
      put('box', '#b08a52', -fx * .05, .05, 1.4, .8, .06, .6, .04, rr(-.4, .4), .06);
      for (let i = 0; i < 22; i++){ const up = i % 6 === 0; put('cyl', CUPS[i % CUPS.length], -fx * .25 + rr(-.45, .5), up ? .1 : .065, rr(-.25, 1.65), .065, .19, .065, 0, rr(0, 6.3), up ? 0 : Math.PI / 2); }
      put('cyl', '#eceae2', fx * .3, .07, -.2, .07, .55, .07, 0, rr(-.6, .6), Math.PI / 2);   // a sleeve of cups nobody threw
      for (let i = 0; i < 4; i++) put('cyl', pickA(['#c8ccd2', '#c83a3a', '#2a5ab8']), rr(-.5, .5), .035, rr(-1.2, 1.2), .034, .12, .034, 0, rr(0, 6.3), Math.PI / 2);   // cans
      for (let i = 0; i < 5; i++) put('box', '#f4f2ea', rr(-.5, .5), .02, rr(-1.5, 1.5), .22, .01, .18, 0, rr(0, 3), 0);   // napkins and a flyer
      for (let i = 0; i < 2; i++) put('torus', MGC[i], rr(-.3, .3), .04, rr(-.2, 1.2), .14, .14, .14, Math.PI / 2, 0, 0);
      break;
    case 'beadtangle': // strands by the hundred in a knot nobody will ever undo, the box they came in split open, a medallion
      put('box', '#c8a878', -fx * .35, .22, -.95, .55, .4, .6, 0, rr(-.4, .4), fx * .25); put('box', '#b8986a', -fx * .1, .04, -.4, .5, .06, .55, 0, rr(-.4, .4), 0);
      for (let i = 0; i < 7; i++) put('ico', MGC[i % 3], rr(-.3, .3), .1, -1.1 + i * .38, rr(.35, .5), rr(.12, .18), rr(.3, .45), 0, rr(0, 3), 0);
      for (let i = 0; i < 9; i++){ const r = rr(.11, .17); put('torus', MGC[i % MGC.length], rr(-.45, .45), rr(.12, .26), rr(-1.3, 1.3), r, r, r, Math.PI / 2 + rr(-.8, .8), rr(-.6, .6), 0); }
      for (let i = 0; i < 12; i++) put('cyl', MGC[i % MGC.length], rr(-.4, .4), rr(.1, .26), rr(-1.3, 1.3), .028, rr(.6, 1.1), .028, rr(-.2, .2), rr(0, 6.3), Math.PI / 2 + rr(-.25, .25));   // strands pulled straight across the heap
      for (let i = 0; i < 16; i++) put('sph', MGC[i % MGC.length], rr(-.65, .65), .03, rr(-1.6, 1.6), .036, .036, .036);   // loose beads off a broken strand
      put('cyl', '#e8b820', fx * .35, .2, .95, .15, .025, .15, Math.PI / 2 - .4, rr(0, 3), 0);   // a krewe medallion
      break;
    case 'floatbits': // pieces off a float: a painted panel with gold trim, half a giant jester's mask, a crown, skirt fringe, the frame
      put('box', '#6a2a98', -fx * .35, .55, -.6, .06, 1.0, 1.5, 0, 0, fx * .3); put('box', '#e8b820', -fx * .2, 1.02, -.6, .08, .1, 1.55, 0, 0, fx * .3); put('box', '#2a8a3a', -fx * .45, .3, -.6, .07, .12, 1.52, 0, 0, fx * .3);
      put('sph', '#f4ead0', fx * .2, .28, .7, .5, .42, .22, -1.1, rr(-.5, .5), 0); for (const z of [-.16, .16]) put('box', '#1a1a1c', fx * .2, .44, .62 + z, .12, .06, .1, -1.1, 0, 0);
      put('box', '#e8b820', fx * .1, .1, 1.45, .7, .14, .14, 0, .3, 0); for (let i = 0; i < 4; i++) put('cone', '#e8b820', fx * .1 + (i - 1.5) * .17, .24, 1.45 + (i - 1.5) * .05, .07, .26, .07, 0, .3, rr(-.3, .3));
      for (let i = 0; i < 10; i++) put('box', MGC[i % 3], rr(-.15, .15) + fx * .1, .03, -1.6 + i * .2, .42, .02, .19, 0, rr(-.15, .15), 0);
      for (let i = 0; i < 3; i++) board(rr(-.3, .3), .12 + i * .06, rr(-.4, .6), rr(1.4, 2.1), rr(-.6, .6), '#b8925a');
      put('box', '#e8b820', fx * .4, .1, -.1, .08, .08, 1.6, 0, .5, .15);   // a bent gold rail
      break;
    case 'mixed':
      if (p.wild){ // seashore mix: fronds, deck planks, a buoy and a tangle of sand fence in one heap
        for (let i = 0; i < 4; i++) frond(-fx * .25 + rr(-.3, .3), .12 + i * .07, rr(-1.2, -.2), rr(-.6, .6), rr(-.2, .2), i % 2 === 1);
        oatClump(-fx * .2, .2, .4, 4); put('box', skin('sandf'), fx * .2, .14, .8, 1.1, .03, 1.6, .08, .5, 0);
        for (let i = 0; i < 4; i++) board(fx * .2 + rr(-.2, .2), .2 + i * .06, rr(-.6, .2), rr(1.3, 1.6), rr(-.6, .6), DECK[i]);
        buoy(fx * .1, .5, -.2, '#ff7a1a', .2); crabTrap(-fx * .1, .26, 1.25, .4); break; }
      brush(-fx * .2, 0, 3); sheets(fx * .2, .08, -.6, 3); fridge(fx * .2, .9, fx, 1.1);
      put('box', 'awn', -fx * .1, .3, -.2, .5, .06, .9, 0, 1, 0); bag(-fx * .3, -1.3); board(0, .6, .2, 2, .3);
      break;
  }
}
