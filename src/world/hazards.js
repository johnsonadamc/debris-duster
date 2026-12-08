// Static road hazard meshes. Collision boxes (h.w across, h.d along) are set in world/level.js.
// Rolling trash cans are dynamic: see entities/props.js makeCan().
import { W } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame, at, tp, tr } from './track.js';
import { OAKS, MOSS } from './scenery.js';
import { skin } from './skins.js';
import { cone, drum, barricade, workSign, worker, model, seg, cable, vseed, vr } from './roadkit.js';
import { utilTruckGeo, chipperGeo } from './models.js';

// Bucket (line) truck working a line: the shaped model from world/models.js (outriggers down, boom up, a lineman in
// the bucket swung out over the lane), coned off, wheels chocked. Faces -z, ~7.2 m long. lane = side the traffic passes on.
function bucketTruck(lane){
  put(model(lane > 0 ? 'utilUpR' : 'utilUpL', () => utilTruckGeo(lane)), 'paint', 0, 0, 0, 1, 1, 1);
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
      put(model('chipper', chipperGeo), 'paint', 0, 0, 0, 1, 1, 1);
      put('ico', '#d8b27a', .9, .08, 3.1, .5, .14, .4); put('ico', '#c8a165', 1.2, .07, 2.8, .3, .1, .3);                                               // chips
      put('cyl', skin('bark'), 0, .3, -2, .3, h.w * .7, .3, 0, 0, Math.PI / 2); put('cyl', 'rings', h.w * .35 + .01, .3, -2, .28, .03, .28, 0, 0, Math.PI / 2); put('cyl', 'rings', -h.w * .35 - .01, .3, -2, .28, .03, .28, 0, 0, Math.PI / 2);
      put('ico', OAKS[0], -h.w * .2, .55, -2.5, .5, .35, .5); put('ico', OAKS[2], h.w * .15, .5, -2.45, .4, .3, .4);
      worker(-.8, -2.85, Math.PI + .2, '#ff8a1f', 'saw');                                                                                             // sawyer with a chainsaw, bent to the log
      worker(1.05, -1.75, 2.3, '#f4f4ee', 'feed');                                                              // feeding a branch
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
