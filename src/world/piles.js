// Curbside debris pile meshes. Pile types and their correct flags are in config.js PILES.
import { W } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame, at, tp, tr } from './track.js';
import { BROWN, MOSS, limbsAt } from './scenery.js';

export function buildPile(p){
  const rh = W.rh, side = p.side; frame(p.s, side * (rh + 1.8)); const fx = -side;
  put('cyl', '#33362c', 0, .01, 0, 1.4, .02, 1.6);
  switch (p.t){
    case 'limbs': limbsAt(0, 0); limbsAt(.3, .4, 3); break;
    case 'fronds': for (let i = 0; i < 7; i++) put('cone', i % 3 ? '#a8c43a' : '#c9b45a', rr(-.6, .6), .2 + i * .06, rr(-.9, .9), .4, 2.2, .08, Math.PI / 2, rr(-1, 1), rr(-.2, .2)); break;
    case 'fence': for (let i = 0; i < 8; i++) put('box', i % 3 ? '#d8c39a' : '#b39a6e', rr(-.5, .5), .08 + i * .09, rr(-.3, .3), .2, .06, 1.8, 0, rr(-.5, .5), 0); put('box', '#d8c39a', .2, .6, 0, .08, 1.1, 1.6, 0, 0, side * .5); break;
    case 'drywall': for (let i = 0; i < 4; i++) put('box', i % 2 ? '#e0ddd0' : '#cfcabb', 0, .08 + i * .13, 0, 1.3, .1, 1.8, 0, rr(-.2, .2), 0); put('box', '#f2a7b8', .2, .75, .3, .7, .4, .6); put('cyl', '#8a6f9e', fx * .5, .25, -.2, .25, 1.8, .25, Math.PI / 2); break;
    case 'awning': put('box', 'awn', 0, .45, 0, .08, 1.4, 2.4, 0, 0, side * 1.1); put('cyl', '#9a9aa2', 0, .3, .8, .05, 2, .05, 0, 0, Math.PI / 2); put('cyl', '#9a9aa2', 0, .3, -.8, .05, 2, .05, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) put('box', '#c8a165', rr(-.5, .5), .1 + i * .08, rr(-.4, .4), .25, .06, 1.6, 0, rr(-.4, .4), 0); break;
    case 'fridge': put('box', '#f2f2ec', 0, .95, 0, .85, 1.9, .8, 0, rr(-.3, .3), 0); put('box', '#9aa0a8', fx * .43, 1.1, 0, .03, .12, .82); put('box', '#777777', fx * .43, 1.4, .25, .05, .5, .06); put('box', '#55585f', fx * .43, .9, 0, .02, .5, .7, 0, 0, .7); break;
    case 'washer': put('box', '#f2f2ec', 0, .45, .3, .85, .9, .85); put('cyl', '#5b6b80', fx * .44, .45, .3, .28, .04, .28, 0, 0, Math.PI / 2); put('box', '#9aa0a8', 0, .82, .3, .86, .1, .86); put('box', '#c4c8cf', .1, .35, -.6, .8, .7, .6); break;
    case 'trunk': put('cyl', BROWN, 0, .85, 0, .85, 3.4, .85, Math.PI / 2, 0, 0); put('cyl', 'rings', 0, .85, 1.71, .8, .03, .8, Math.PI / 2, 0, 0); put('cyl', 'rings', 0, .85, -1.71, .8, .03, .8, Math.PI / 2, 0, 0); put('cone', MOSS, .3, 1.1, .5, .12, 1, .12, Math.PI); limbsAt(.6, 0, 2); break;
    case 'linetree': { limbsAt(0, 0); limbsAt(0, .3, 3); put('cyl', '#6b5135', side * 1.3, 2.6, 0, .14, 5.2, .14, 0, 0, side * .12);
      const dx = -side * 2.7, dy = -4.7, L = Math.hypot(dx, dy); put('cyl', '#111111', side * .45, 2.55, 0, .04, L, .04, 0, 0, Math.atan2(-dx, dy));
      at(p.s); W.sparks.push({pos:tp.clone().addScaledVector(tr, side * (rh + 1.8) - side * 1.6).setY(tp.y + .35)}); break; }
    case 'mixed': limbsAt(-.2, 0, 4); put('box', '#e0ddd0', .2, .3, -.5, 1.2, .12, 1.1, 0, .4, .2); put('box', '#f2f2ec', side * .2, .55, .6, .6, 1.1, .55, .3, 0, 0); put('box', 'awn', 0, .2, -.2, .5, .06, .9, 0, 1, 0); break;
  }
}
