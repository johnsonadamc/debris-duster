// Static road hazard meshes. Collision boxes (h.w across, h.d along) are set in world/level.js.
// Rolling trash cans are dynamic: see entities/props.js makeCan().
import { W } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame, at, tp, tr } from './track.js';
import { OAKS, MOSS } from './scenery.js';
import { skin } from './skins.js';
import { cone, drum, barricade, workSign, wheel, worker, seg, cable, vseed, vr } from './roadkit.js';

// Bucket (line) truck: white utility cab and service body, outriggers down, two-piece boom with an
// insulated upper section and a lineman in the bucket. Faces -z, ~7.2 m long. lane = side the traffic passes on.
function bucketTruck(lane){
  const WHT = '#ecece6', BODY = '#e2e2dc', DK = '#2c2e34';
  put('box', DK, 0, .72, .1, .9, .2, 6.8);
  wheel(-.98, -2.55, .46, .3); wheel(.98, -2.55, .46, .3); wheel(-.9, 1.9, .46, .55); wheel(.9, 1.9, .46, .55);
  // hood, fenders, grille, bumper
  put('box', WHT, 0, 1.3, -3, 1.9, .62, 1.15); put('box', WHT, 0, 1.63, -2.95, 1.8, .1, 1.05, .08, 0, 0);
  for (const k of [-1, 1]){ put('box', WHT, k * .98, 1.02, -2.6, .34, .2, 1.2); put('box', '#fff6c0', k * .72, 1.3, -3.59, .3, .2, .04); put('box', '#ffb020', k * .93, 1.3, -3.58, .1, .14, .04); }
  put('box', '#3a3c42', 0, 1.3, -3.59, 1.0, .46, .04); put('box', '#c4c8d0', 0, .74, -3.62, 2.2, .26, .22);
  // cab
  put('box', WHT, 0, 1.75, -1.75, 2.1, 1.5, 1.5); put('box', WHT, 0, 2.55, -1.7, 2, .1, 1.4);
  put('box', '#1e2a36', 0, 2.08, -2.51, 1.8, .6, .05, -.16, 0, 0); put('box', '#3d5268', 0, 2.28, -2.52, 1.8, .14, .04, -.16, 0, 0);
  for (const k of [-1, 1]){ put('box', '#1e2a36', k * 1.06, 2.1, -1.85, .03, .56, .85); put('box', '#1d6a3e', k * 1.065, 1.5, -1.75, .02, .16, 1.4); put('box', '#f0b020', k * 1.065, 1.36, -1.75, .02, .06, 1.4);
    put('box', '#18181a', k * 1.3, 2.1, -2.4, .08, .4, .18); put('box', '#3a3c42', k * 1.05, .9, -1.7, .3, .06, .8); }
  for (const k of [-.6, .6]) put('box', 'amber', k, 2.7, -1.7, .4, .16, .26);
  // service body: side bins with door seams and handles, tool deck, cone holder on the bumper
  for (const k of [-1, 1]){ put('box', BODY, k * .82, 1.45, 1.15, .62, 1.25, 4.3); 
    for (const z of [-.3, .75, 1.85, 2.7]) put('box', '#a8aca8', k * 1.135, 1.45, z, .02, 1.1, .04);
    for (const z of [-.7, .2, 1.3, 2.3]) put('box', '#3a3c42', k * 1.14, 1.55, z, .03, .06, .2);
    put('box', '#a8aca8', k * 1.135, 1.1, 1.15, .02, .03, 4.2); put('box', '#e03030', k * 1.13, .9, 1.15, .02, .08, 4.2); }
  put('box', '#3a3c42', 0, 1.02, 1.15, 1.1, .1, 4.3); put('box', BODY, 0, 1.45, -.92, 2.26, 1.25, .16);
  put('box', '#3a3c42', 0, .7, 3.4, 2.2, .12, .3); for (const k of [-1, 1]){ put('box', '#ff2a22', k * .9, .95, 3.31, .3, .14, .04); put('box', 'amber', k * .9, 2.12, 3.25, .22, .12, .1); }
  put('cone', '#ff6a14', -.4, 1.05, 3.4, .16, .65, .16); put('cone', '#ff6a14', -.4, 1.2, 3.4, .16, .65, .16);
  // outriggers down on pads
  for (const k of [-1, 1]) for (const z of [-.55, 2.95]){ seg(k * .9, 1.1, z, k * 1.55, .12, z, .09, '#ffd23a', 'box'); put('box', '#3a3c42', k * 1.6, .05, z, .5, .08, .5); }
  // turret, lower boom, knuckle, insulated upper boom, bucket with lineman
  put('cyl', '#d0d2d6', 0, 1.75, 2.3, .42, .5, .42); put('box', '#d0d2d6', 0, 2.15, 2.3, .5, .5, .6);
  const a = 1.0, b = .45, ex = 0, ey = 2.3 + 4.6 * Math.sin(a), ez = 2.3 - 4.6 * Math.cos(a), bx = lane * 1.1, by = ey + 3.3 * Math.sin(b), bz = ez + 3.3 * Math.cos(b);
  seg(0, 2.3, 2.3, ex, ey, ez, .32, WHT, 'box', .36); seg(0, 2.1, 1.7, 0, 2.3 + 2.2 * Math.sin(a) - .2, 2.3 - 2.2 * Math.cos(a), .07, '#c4c8d0');
  put('cyl', '#3a3c42', ex, ey, ez, .22, .5, .22, 0, 0, Math.PI / 2);
  seg(ex, ey, ez, bx * .5, (ey + by) / 2, (ez + bz) / 2, .26, WHT, 'box', .28); seg(bx * .5, (ey + by) / 2, (ez + bz) / 2, bx, by, bz, .26, '#ff8a1f', 'box', .28);
  put('box', '#f4f4ee', bx, by - .25, bz + .45, .8, 1.05, .8); put('box', '#c9ccd0', bx, by + .28, bz + .45, .84, .05, .84); put('box', '#1d6a3e', bx, by - .2, bz + .86, .5, .2, .02);
  put('box', '#d4ff3a', bx, by + .5, bz + .45, .42, .5, .26); put('sph', '#a8714a', bx, by + .92, bz + .45, .12, .14, .12); put('sph', '#f4f4ee', bx, by + 1.03, bz + .45, .15, .08, .16);
  seg(bx - .2, by + .55, bz + .4, bx - .5, by + 1.05, bz + .1, .05, '#d4ff3a', 'box');
  // work zone
  for (const z of [-4.6, -2, .6, 3.2, 5.2]) cone(lane * (z > 4 || z < -4 ? .9 : 1.75), z);
  put('box', '#ffd23a', -lane * .9, .12, 2.5, .3, .22, .2); put('box', '#ffd23a', -lane * .9, .12, 1.35, .3, .22, .2);   // wheel chocks
}

export function buildHaz(h){
  frame(h.s, h.x); vseed(h.s);
  switch (h.t){
    case 'limb': { // whole oak limb down across the lane: bark, forks, twigs, leaves, moss, a torn end
      const bark = skin('bark');
      put('cyl', bark, 0, .38, 0, .3, h.w, .3, rr(-.06, .06), 0, Math.PI / 2);
      put('cyl', bark, h.w * .3, .45, .5, .16, 1.9, .16, 0, Math.PI / 2 + .9, Math.PI / 2 + .2);
      put('cyl', bark, -h.w * .15, .5, -.45, .13, 1.6, .13, 0, -.7, Math.PI / 2 + .3);
      put('cyl', 'rings', -h.w / 2 - .01, .38, 0, .28, .03, .28, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++){ const r = rr(.55, .9), x = rr(-h.w * .3, h.w / 2), z = rr(-.7, .7), y = rr(.6, 1.1);
        put('ico', OAKS[i % 3], x, y, z, r * .75, r * .55, r * .75); put('box', skin('leaf'), x, y + .1, z, r * 2.1, .02, r * 2.1, 0, rr(0, 3), 0); put('box', skin('leaf'), x, y, z, r * 1.8, r * 1.3, .02, 0, rr(0, 3), 0); }
      for (let i = 0; i < 3; i++) put('cone', MOSS, rr(-h.w * .4, h.w * .3), .25, rr(-.3, .3), .1, rr(.6, 1), .1, Math.PI);
      for (let i = 0; i < 5; i++) put('cone', '#d8b27a', -h.w / 2 - .12, .38 + vr(-.16, .16), vr(-.16, .16), .05, vr(.25, .5), .05, 0, 0, Math.PI / 2 + vr(-.3, .3));   // splintered break
      for (let i = 0; i < 7; i++){ const x = vr(-h.w * .35, h.w * .5); seg(x, .5, vr(-.2, .2), x + vr(-.5, .5), vr(.9, 1.6), vr(-1, 1), .035, '#4e2f18'); }
      for (let i = 0; i < 6; i++) put('box', skin('leaf'), vr(-h.w / 2, h.w / 2), .03, vr(-1.3, 1.3), vr(.3, .6), .01, vr(.3, .6), 0, vr(0, 3), 0);   // leaf litter
      break; }
    case 'line': { // pole snapped over toward the road: crossarm, insulators, transformer, conductors down across the lane
      const sd = h.side, edge = sd * h.w / 2, px = sd * (h.w / 2 + 1.4), lean = sd * .28, pole = skin('bark', '#8a7a62');
      put('cyl', pole, px, 3.4, 0, .16, 7, .16, 0, 0, lean);
      put('ico', '#5a4630', px + sd * .5, .1, 0, .9, .3, .8); for (let i = 0; i < 3; i++) put('box', '#6b5135', px + sd * vr(.2, .9), .2, vr(-.5, .5), .5, .12, .1, 0, vr(0, 3), .4);
      const tx = sd * (h.w / 2 + .5), ty = 6.1, ax = Math.cos(lean), ay = Math.sin(lean);
      put('box', '#6b5135', tx + sd * .1, ty + .15, 0, 2.2, .12, .12, 0, 0, lean); put('box', '#6b5135', tx + sd * .35, ty - .25, 0, .06, .9, .06, 0, 0, lean + sd * .9);
      const ins = [-.95, 0, .95].map(k => [tx + sd * .1 + k * ax, ty + .15 + k * ay]);
      for (const [x, y] of ins){ put('cyl', '#c8ccc4', x - ay * .14, y + ax * .14, 0, .07, .2, .07, 0, 0, lean); put('cyl', '#9aa0a8', x - ay * .25, y + ax * .25, 0, .1, .04, .1, 0, 0, lean); }
      // transformer can with bushings, hanging off the pole
      const cx = px - sd * .75, cy = 4.5;
      put('cyl', skin('xfmr'), cx, cy, .3, .32, .95, .32, 0, 0, lean * 1.6); put('cyl', '#8f949c', cx, cy + .5, .3, .34, .06, .34, 0, 0, lean * 1.6);
      for (const k of [-.14, .14]) put('cyl', '#c8ccc4', cx + k - sd * .12, cy + .62, .3, .04, .22, .04, 0, 0, lean * 1.6);
      put('box', '#3a3c42', cx + sd * .3, cy + .1, .15, .5, .08, .08, 0, 0, lean); put('cyl', '#1a1a1a', cx - sd * .2, .03, .5, .7, .02, .5);   // oil on the pavement
      // conductors: one across the whole lane on the pavement, one hanging short, one trailing off down the street
      const [a0, a1, a2] = sd > 0 ? ins : ins.slice().reverse();
      cable(a0[0], a0[1] + .2, 0, edge * .55, .09, .15, 1.1, .045, 5); seg(edge * .55, .09, .15, -edge, .07, -.1, .045);
      cable(a1[0], a1[1] + .2, 0, edge * .2, .08, .65, .9, .04, 5); seg(edge * .2, .08, .65, -edge * .55, .07, .35, .04);
      cable(a2[0], a2[1] + .2, 0, a2[0] - sd * .5, 1.6, -.4, .2, .035, 3);
      cable(a1[0], a1[1] + .2, 0, tx + sd * .3, 5.2, -9, 1.6, .035, 4); cable(a1[0], a1[1] + .2, 0, tx + sd * .2, 6.8, 9, .7, .035, 3);
      put('torus', '#111111', -edge * .7, .08, .5, .34, .34, .12, Math.PI / 2, 0, 0); put('torus', '#111111', -edge * .62, .1, .62, .26, .26, .12, Math.PI / 2, 0, 0);
      // coned off with caution tape and a red DANGER board
      const cz = [-1.6, 1.6]; for (const z of cz) cone(edge * 1.15, z); cone(edge * .1, -1.9); cone(-edge * .9, -1.7);
      seg(edge * 1.15, .62, -1.6, edge * .1, .62, -1.9, .03, '#ffd23a', 'box', .005); seg(edge * .1, .62, -1.9, -edge * .9, .62, -1.7, .03, '#ffd23a', 'box', .005);
      put('box', '#f4f4ee', edge * .62, .95, -1.9, .8, .6, .04); put('box', '#d8262a', edge * .62, 1.12, -1.87, .8, .26, .04); put('box', '#8f949c', edge * .62, .35, -1.9, .05, .7, .05);
      at(h.s); W.sparks.push({pos:tp.clone().addScaledVector(tr, h.x - edge).setY(tp.y + .25)});
      W.sparks.push({pos:tp.clone().addScaledVector(tr, h.x + edge * .55).setY(tp.y + .3)}); break; }
    case 'puddle': put('cyl', 'puddle', 0, .03, 0, h.w / 2, .02, h.d / 2); put('cyl', '#3d3f48', 0, .025, 0, h.w / 2 + .12, .02, h.d / 2 + .12);
      for (let i = 0; i < 4; i++) put('box', skin('leaf'), vr(-h.w / 3, h.w / 3), .045, vr(-h.d / 3, h.d / 3), .35, .01, .3, 0, vr(0, 3), 0); break;
    case 'truck': bucketTruck(h.x > 0 ? -1 : 1); frame(h.s - 15, (h.x > 0 ? 1 : -1) * (W.rh + .9)); workSign(h.x > 0 ? 1 : -1, 'signutil'); break;
    case 'nails': // roofing blown off: shingle scraps, a torn roof section, splintered decking, nails everywhere
      for (let i = 0; i < 12; i++) put('box', skin('shg', '#8a7a68'), rr(-h.w / 2, h.w / 2), .04, rr(-h.d / 2, h.d / 2), rr(.45, .8), .02, rr(.35, .55), 0, rr(0, 3), 0);
      for (let i = 0; i < 14; i++) put('box', '#e8ecf0', rr(-h.w / 2, h.w / 2), .05, rr(-h.d / 2, h.d / 2), .04, .04, .16, 0, rr(0, 3), 0);
      put('box', '#1c1c1c', rr(-.3, .3), .025, 0, .9, .01, .7, 0, rr(0, 3), 0);
      { const a = vr(0, 3), x = vr(-.3, .3); put('box', skin('shg', '#5a5550'), x, .16, 0, 1.2, .05, .9, .18, a, .1); put('box', skin('ply'), x, .12, 0, 1.2, .04, .9, .18, a, .1); }
      for (let i = 0; i < 3; i++){ const x = vr(-h.w / 2, h.w / 2), z = vr(-h.d / 2, h.d / 2), a = vr(0, 3); put('box', '#c8a165', x, .07, z, .09, .05, vr(.8, 1.3), 0, a, 0); for (const k of [-.3, .3]) put('box', '#e8ecf0', x + Math.sin(a) * k, .14, z + Math.cos(a) * k, .025, .12, .025); }
      for (let i = 0; i < 10; i++) put('box', '#f4f6f8', vr(-h.w / 2, h.w / 2), .1, vr(-h.d / 2, h.d / 2), .03, .14, .03, vr(-.5, .5), 0, vr(-.5, .5));   // nails pointing up
      break;
    case 'pothole': put('cyl', '#1a1a1e', 0, .05, 0, h.w / 2, .02, h.d / 2); put('cyl', '#2e2e34', 0, .055, 0, h.w / 2 * .8, .02, h.d / 2 * .8); put('cyl', 'puddle', 0, .065, 0, h.w / 2 * .5, .01, h.d / 2 * .5);
      for (let i = 0; i < 5; i++) put('box', '#3a3a40', rr(-h.w / 2, h.w / 2), .07, rr(-h.d / 2, h.d / 2), .2, .05, .15, 0, rr(0, 3), 0);
      for (let i = 0; i < 9; i++){ const a = i / 9 * 6.283 + vr(-.2, .2); put('box', i % 2 ? '#55575f' : '#44464e', Math.cos(a) * h.w / 2 * 1.02, .06, Math.sin(a) * h.d / 2 * 1.02, vr(.3, .5), .08, vr(.16, .26), vr(-.2, .2), -a + Math.PI / 2, 0); }   // broken lip
      put('box', '#e8e8e4', vr(-.2, .2), .012, -h.d / 2 - .9, .5, .01, .08, 0, .6, 0); put('box', '#e8e8e4', vr(-.2, .2), .012, -h.d / 2 - .9, .5, .01, .08, 0, -.6, 0);   // spray-paint X from the city
      break;
    case 'flood': put('box', 'puddle', 0, .03, 0, h.w, .03, h.d); put('box', '#6a5a40', 0, .025, 0, h.w + .6, .02, h.d + .8);
      for (let i = 0; i < 4; i++) put('box', '#3f7a33', rr(-h.w / 2, h.w / 2), .06, rr(-h.d / 2, h.d / 2), .4, .02, .3, 0, rr(0, 3), 0);
      for (let i = 0; i < 3; i++) put('cyl', '#6e4526', vr(-h.w / 3, h.w / 3), .07, vr(-h.d / 3, h.d / 3), .06, vr(.8, 1.5), .06, Math.PI / 2, vr(0, 3), 0);   // floating sticks
      { const k = h.x > 0 ? -1 : 1; for (const z of [-h.d / 2 - .8, h.d / 2 + .8]) cone(k * (h.w / 2 + .2), z); drum(-k * (h.w / 2 - .5), -h.d / 2 - 1); }
      break;
    case 'crew': { // tree crew working in the lane: chipper on its trailer, sawdust, two workers, a log in the road
      const Y = '#e8b020', Y2 = '#c89010';
      wheel(-.78, .9, .36, .24, '#3a3c42'); wheel(.78, .9, .36, .24, '#3a3c42'); put('box', '#2c2e34', 0, .5, .2, .9, .12, 3);
      put('box', Y, 0, 1.05, .7, 1.3, .95, 1.7); put('box', Y2, 0, 1.25, -.35, 1.1, .8, .5); put('box', '#2c2e34', 0, 1.62, .9, .9, .2, .9);   // drum housing, engine
      put('box', Y, 0, 1, -1.05, 1.5, .08, 1.1, -.15, 0, 0); for (const k of [-1, 1]) put('box', Y, k * .78, 1.3, -1.05, .08, .7, 1.1, 0, k * -.18, 0);   // infeed hopper
      put('box', '#18181a', 0, 1.3, -.62, 1.2, .6, .04); put('box', '#d8262a', 0, 1.72, -1.2, 1.5, .06, .06);                                          // feed opening, safety bar
      seg(0, 1.5, 1.3, 0, 2.7, 1.5, .16, Y, 'box'); seg(0, 2.7, 1.5, .9, 2.95, 2.3, .15, Y, 'box'); put('box', '#2c2e34', .98, 2.9, 2.38, .34, .3, .1, 0, -.8, 0);   // discharge chute
      put('cyl', '#3a3c42', .5, 2.0, .5, .05, .8, .05); put('box', '#2c2e34', 0, .5, 2.2, .1, .1, 1.2); put('cyl', '#8f949c', .25, .3, 2.5, .04, .6, .04);   // exhaust, tongue, jack
      put('ico', '#d8b27a', .9, .08, 3.1, .5, .14, .4); put('ico', '#c8a165', 1.2, .07, 2.8, .3, .1, .3);                                               // chips
      put('cyl', skin('bark'), 0, .3, -2, .3, h.w * .7, .3, 0, 0, Math.PI / 2); put('cyl', 'rings', h.w * .35 + .01, .3, -2, .28, .03, .28, 0, 0, Math.PI / 2); put('cyl', 'rings', -h.w * .35 - .01, .3, -2, .28, .03, .28, 0, 0, Math.PI / 2);
      put('ico', OAKS[0], -h.w * .2, .55, -2.5, .5, .35, .5); put('ico', OAKS[2], h.w * .15, .5, -2.45, .4, .3, .4);
      worker(-.8, -2.75, .2, '#ff8a1f'); put('box', '#ff6a14', -.8, 1, -2.45, .2, .2, .34); put('box', '#8f949c', -.8, 1, -2.1, .04, .1, .5);          // sawyer with a chainsaw
      worker(.95, -1.5, 2.6, '#f4f4ee'); seg(.9, 1.2, -1.4, .3, 1.15, -.9, .05, '#5e3c22');                                                              // feeding a branch
      for (const [x, z] of [[-h.w / 2, -3.3], [h.w / 2, -3.3], [-h.w / 2, 2.4], [h.w / 2, 2.4], [0, -3.7]]) cone(x, z);
      break; }
    case 'flagger': for (const x of [-W.rh + .4, W.rh - .4]) for (const z of [-3, 0, 3]) cone(x, z - 4);
      frame(h.s - 14, W.rh + 1.2); workSign(1); break;
    case 'washout': { // the road edge gave way: broken slabs tipped into the hole, layered dirt, water at the bottom
      put('box', '#16100b', 0, -.2, 0, h.w, .5, h.d); put('box', '#5a4630', 0, -.1, 0, h.w * .8, .3, h.d * .7); put('box', '#2f5e78', 0, -.02, 0, h.w * .6, .05, h.d * .4);
      for (let i = 0; i < 7; i++){ const a = i / 7 * 6.283, x = Math.cos(a) * h.w * .42, z = Math.sin(a) * h.d * .42; put('box', i % 2 ? '#4a4c57' : '#3d3f48', x, .02, z, vr(.6, 1), .1, vr(.5, .8), Math.sin(a) * .5, vr(0, 3), -Math.cos(a) * .5); }
      for (let i = 0; i < 5; i++) put('ico', '#6a5238', vr(-h.w / 2, h.w / 2) * 1.05, .08, vr(-h.d / 2, h.d / 2) * 1.05, vr(.2, .4), .12, vr(.2, .4));
      put('box', '#ffd23a', vr(-.3, .3), .03, h.d * .2, .12, .02, .8, .3, .4, 0);   // a piece of the center line went with it
      barricade(0, -h.d / 2 - .7, h.w + .4); drum(-h.w / 2 - .5, -h.d / 2 - .2); drum(h.w / 2 + .5, -h.d / 2 - .2); cone(-h.w / 2 - .4, h.d / 2 + .5); cone(h.w / 2 + .4, h.d / 2 + .5);
      break; }
  }
}
