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
