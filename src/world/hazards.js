// Static road hazard meshes. Collision boxes (h.w across, h.d along) are set in world/level.js.
// Rolling trash cans are dynamic: see entities/props.js makeCan().
import { W } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame, at, tp, tr } from './track.js';
import { BROWN, BROWN2, OAKS, MOSS } from './scenery.js';

export function buildHaz(h){
  frame(h.s, h.x);
  switch (h.t){
    case 'limb': put('cyl', BROWN, 0, .35, 0, .32, h.w, .32, 0, rr(-.15, .15), Math.PI / 2); put('cyl', BROWN2, h.w * .25, .6, .4, .14, 1.6, .14, .6, 0, 1); for (let i = 0; i < 4; i++){ const r = rr(.6, 1); put('ico', OAKS[i % 3], rr(-h.w / 2, h.w / 2), rr(.5, 1.1), rr(-.6, .6), r, r * .7, r); } put('cone', MOSS, -h.w * .3, .3, .2, .1, .8, .1, Math.PI); break;
    case 'line': { const sd = h.side, edge = sd * h.w / 2;
      put('cyl', '#6b5135', sd * (h.w / 2 + 1.4), 3.2, 0, .17, 6.6, .17, 0, 0, sd * .28);
      const tx = sd * (h.w / 2 + .5), ty = 6.1, dx = edge - tx, dy = .1 - ty, L = Math.hypot(dx, dy);
      put('cyl', '#111111', (edge + tx) / 2, (ty + .1) / 2, 0, .045, L, .045, 0, 0, Math.atan2(-dx, dy));
      put('cyl', '#111111', 0, .08, 0, .05, h.w, .05, 0, 0, Math.PI / 2);
      at(h.s); W.sparks.push({pos:tp.clone().addScaledVector(tr, h.x - edge).setY(tp.y + .25)}); break; }
    case 'puddle': put('cyl', 'puddle', 0, .03, 0, h.w / 2, .02, h.d / 2); break;
    case 'truck': put('box', '#e9e9e4', 0, 1.3, .6, 2.3, 1.9, 4.6); put('box', '#d8d8d0', 0, 1.2, -2.3, 2.3, 1.7, 1.6); put('box', '#26385e', 0, 1.55, -3.05, 2, .7, .1); put('box', 'amber', -.6, 2.15, -2.3, .5, .2, .3); put('box', 'amber', .6, 2.15, -2.3, .5, .2, .3);
      put('cyl', '#ffd23a', 0, 3.6, .8, .16, 4, .16, -.6, 0, 0); put('box', '#ffffff', 0, 5.3, -.4, .9, .9, .9); for (const z of [-3.6, 3.6]) put('cone', '#ff7a1a', h.x > 0 ? -1.6 : 1.6, .35, z, .25, .7, .25); break;
    case 'washout': put('box', '#16100b', 0, -.2, 0, h.w, .5, h.d); put('box', '#5a4630', 0, -.1, 0, h.w * .8, .3, h.d * .7); put('box', '#2f5e78', 0, -.02, 0, h.w * .6, .05, h.d * .4); put('box', 'barr', 0, .6, -h.d / 2 - .4, h.w, .3, .08); for (const sx of [-1, 1]) put('box', '#dddddd', sx * h.w / 2, .3, -h.d / 2 - .4, .08, .6, .08); break;
  }
}
