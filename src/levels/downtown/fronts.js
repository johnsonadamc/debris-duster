// Buildings for the downtown stretches past piece 1, made from a few parameters so a block of Palafox reads like the
// photos: two- to four-story brick and stucco storefronts with big shop windows, transoms, cornices on brackets, sign
// bands, fabric awnings and the cast-iron galleries over the walk; taller old office blocks at the big corners; the
// civic buildings; newer brick condos with balconies down by the bay; warehouses on the port side; houses on Main St
// and 17th Ave. Every name on a sign is made up.
// A builder works in a FRONT frame: origin on the ground at the middle of the front wall, the street toward local -x,
// the street running along z; the building fills x from 0 to its depth. front(k, sd, X) sets that frame X m from the
// track on side sd at stop k.
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, seg } from '../12th-avenue/kit.js';
import { sign, car } from '../12th-avenue/buildings.js';
import { sAt } from './route.js';

export const front = (k, sd, X, face = 0) => fr(sAt(k), sd * X, 0, (sd > 0 ? 0 : Math.PI) + face);
export const frontS = (s, sd, X, face = 0) => fr(s, sd * X, 0, (sd > 0 ? 0 : Math.PI) + face);
// A box as slabs no taller than about 3.4 m so brick and stucco keep their scale on a tall wall.
export function stack(mat, x, y0, z, sx, h, sz, dh = 3.4){ const n = Math.max(1, Math.round(h / dh)), d = h / n; for (let i = 0; i < n; i++) P('box', mat, x, y0 + d * (i + .5), z, sx, d, sz); }
// An opening on the front wall (facing -x) at height y (sill) and z: frame, glass, sill; round head if arched.
export function opening(y, z, w, h, o = {}){
  const trim = o.trim || '#f2ece0', fill = o.fill || 'glass';
  P('box', trim, -.03, y + h / 2, z, .07, h + .2, w + .2); P('box', fill, -.06, y + h / 2, z, .06, h, w);
  if (o.arch){ P('cyl', trim, -.03, y + h, z, w / 2 + .1, .07, w / 2 + .1, 0, 0, Math.PI / 2); P('cyl', fill, -.06, y + h, z, w / 2, .06, w / 2, 0, 0, Math.PI / 2); }
  else if (o.lintel !== false) P('box', o.lintelCol || trim, -.06, y + h + .16, z, .12, .2, w + .36);
  P('box', trim, -.1, y - .06, z, .18, .1, w + .3);
  if (o.mullion !== false && h > 1.2){ P('box', trim, -.08, y + h * .55, z, .04, .05, w); if (w > 1) P('box', trim, -.08, y + h / 2, z, .04, h, .05); }
  if (o.shutter) for (const d of [-1, 1]) P('box', o.shutter, -.05, y + h / 2, z + d * (w / 2 + .28), .05, h, .5);
}
// Fabric awning over a shop window, sloping down to the street, with its valance.
export function awning(y, z, w, col, out = 1.7){ P('box', col, -out / 2, y, z, out, .05, w, 0, 0, .32); P('box', col, -out + .02, y - .32, z, .03, .26, w); }

// ---------------------------------------------------------------- the storefront block
// w wide, d deep, fl floors. o: mat ('brk#hex' | 'stucco#hex' | '#hex'), trim, name (sign text), signBg, signFg, font,
// awn (awning color or null), gallery (0, 1 or 2 floors of cast-iron gallery over the walk), gx (gallery depth),
// arch (round-headed upper windows), bays (shop windows), fh (ground floor height), uh (upper floors), hang (blade sign).
export function shop(w, d, fl, o = {}){
  const mat = o.mat || 'brk#9a4e3a', trim = o.trim || '#efe6d2', fh = o.fh || 4.2, uh = o.uh || 3.5, H = fh + (fl - 1) * uh, bays = o.bays || Math.max(2, Math.round(w / 3.4)), bw = w / bays;
  stack(mat, d / 2, 0, 0, d, H, w);
  // parapet, cornice and brackets
  P('box', mat, d / 2, H + .45, 0, d, .9, w); P('box', trim, -.22, H + .02, 0, .48, .32, w + .3); P('box', trim, -.1, H + .86, 0, .24, .14, w + .1);
  for (let z = -w / 2 + .5; z <= w / 2 - .4; z += 1.25) P('box', trim, -.14, H - .32, z, .26, .38, .16);
  if (o.date) P('box', trim, -.1, H + .55, 0, .14, .5, 1.6);
  // the shop front: piers, glass, transoms, kick plates, a recessed door in one bay
  const pier = o.pier || trim, frame = o.frame || '#26221e', door = Math.floor(rng() * bays);
  for (let i = 0; i <= bays; i++) P('box', pier, -.08, fh / 2, -w / 2 + i * bw, .2, fh, .34);
  for (let i = 0; i < bays; i++){
    const z = -w / 2 + (i + .5) * bw;
    P('box', 'glass', -.05, .55 + (fh - 1.6) / 2, z, .06, fh - 1.6, bw - .5); P('box', frame, -.06, fh - .98, z, .08, .08, bw - .4);
    P('box', 'glass', -.05, fh - .62, z, .06, .55, bw - .5); P('box', o.kick || '#3a302a', -.06, .28, z, .08, .56, bw - .4);
    if (i === door){ P('box', '#2a2420', -.03, 1.35, z, .08, 2.6, 1.1); P('box', '#c8b070', -.06, 1.3, z + .4, .04, .3, .04); }
  }
  P('box', o.band || trim, -.09, fh - .1, 0, .14, .3, w);                    // the beam over the shop front
  if (o.name) P('box', sign(o.name, o.signBg || '#1e2a24', o.signFg || '#e8d8a8', o.font || 'bold 24px Georgia, serif'), -.17, fh + .42, 0, .05, .62, Math.min(w - 1, o.name.length * .42 + 1.4));
  if (o.awn) for (let i = 0; i < bays; i++) awning(fh - .55, -w / 2 + (i + .5) * bw, bw - .3, o.awn, o.awnOut || 1.6);
  // upper floors: windows in pairs per bay, arched or square-headed
  const per = o.per || (bw > 3 ? 2 : 1), ww = o.ww || (per === 2 ? .95 : 1.15), wh = o.wh || 2.0;
  for (let f = 1; f < fl; f++){
    const y = fh + (f - 1) * uh + .75;
    for (let i = 0; i < bays; i++) for (let j = 0; j < per; j++){ const z = -w / 2 + (i + .5) * bw + (per === 2 ? (j - .5) * (bw * .42) : 0); opening(y, z, ww, wh, {arch:o.arch && f === fl - 1, trim, shutter:o.shutter}); }
    if (o.belt !== false) P('box', trim, -.06, fh + (f - 1) * uh, 0, .12, .16, w);
  }
  // the cast-iron gallery over the walk (the New Orleans look on Palafox): thin posts at the curb, a deck at each floor
  // with an iron rail, a light roof on top
  if (o.gallery){
    const gx = o.gx || 2.7, iron = o.iron || '#1e2022', n = Math.max(2, Math.round(w / 3.2));
    for (let i = 0; i <= n; i++){ const z = -w / 2 + .25 + i * (w - .5) / n; P('cyl', iron, -gx, (fh + uh * (o.gallery - 1) + uh * .95) / 2, z, .07, fh + uh * (o.gallery - 1) + uh * .95, .07); }
    for (let f = 0; f < o.gallery; f++){
      const y = fh + f * uh; P('box', '#3a3430', -gx / 2, y + .04, 0, gx, .14, w); P('box', 'iron', -gx + .06, y + .55, 0, .05, .9, w - .1);
      for (const zz of [-1, 1]) P('box', 'iron', -gx / 2, y + .55, zz * (w / 2 - .03), gx, .9, .05);
      P('box', iron, -gx + .06, y + 1.03, 0, .08, .07, w); for (let i = 0; i < n; i++){ const z = -w / 2 + .25 + (i + .5) * (w - .5) / n; P('box', iron, -gx + .06, y - .28, z, .05, .3, (w - .5) / n - .2); }
    }
    const yr = fh + uh * (o.gallery - 1) + uh * .95; P('box', o.groof || '#5a5e62', -gx / 2 + .05, yr + .06, 0, gx + .25, .1, w + .1, 0, 0, .06);
  }
  if (o.hang) P('box', sign(o.hang, o.hangBg || '#7a2a22', '#f4ecd8', 'bold 22px Georgia, serif'), -1.1, fh + .9, w / 2 - .8, .9, .42, .04);
  return H;
}

// A tall old office block at a big corner: stone base, brick shaft of piers and windows, heavy cornice.
export function tower(w, d, fl, o = {}){
  const base = o.base || 'smooth#d8cfbe', mat = o.mat || 'brk#7a4a32', trim = o.trim || '#e8dcc4', fh = 4.6, uh = 3.4, H = fh + (fl - 1) * uh, cols = o.cols || Math.max(3, Math.round(w / 2.3)), cw = w / cols;
  stack(base, d / 2, 0, 0, d, fh + uh, w, 2.6); stack(mat, d / 2, fh + uh, 0, d, H - fh - uh, w, 3.4);
  for (let i = 0; i < cols; i++){ const z = -w / 2 + (i + .5) * cw; opening(.5, z, cw - .7, fh - 1.1, {trim:'#2a2a2a', mullion:false, lintel:false}); }
  for (let f = 1; f < fl; f++) for (let i = 0; i < cols; i++){ const z = -w / 2 + (i + .5) * cw, y = fh + (f - 1) * uh + .7; opening(y, z, cw * .62, 2.0, {trim, arch:o.arch && f === fl - 1}); }
  for (let i = 0; i <= cols; i++) P('box', mat, -.12, (fh + uh + H) / 2, -w / 2 + i * cw, .24, H - fh - uh, .42);
  P('box', trim, -.3, H + .1, 0, .7, .5, w + .6); P('box', mat, d / 2, H + .7, 0, d, 1.2, w); P('box', trim, -.12, H + 1.35, 0, .3, .2, w + .2);
  P('box', trim, -.12, fh + uh, 0, .24, .3, w + .1);
  if (o.name) P('box', sign(o.name, o.signBg || '#e8dcc4', o.signFg || '#4a3a2a', 'bold 22px Georgia, serif'), -.14, fh - .4, 0, .05, .55, Math.min(w - 1.5, o.name.length * .4 + 1.5));
  return H;
}

// Civic buildings: a stone front with a row of columns (courthouse, bank, the old city hall).
export function civic(w, d, h, o = {}){
  const mat = o.mat || 'smooth#e6e0d2', trim = o.trim || '#f2eee4', cols = o.cols || 6;
  stack(mat, d / 2, 0, 0, d, h, w, 3.2); P('box', trim, -.25, h + .15, 0, .6, .5, w + .5); P('box', mat, d / 2, h + .8, 0, d, 1.0, w);
  const pw = o.porch || Math.min(w - 2, cols * 2.6);
  for (let i = 0; i < 3; i++) P('box', '#d8d2c4', -1.6 - i * .45, .1 + i * .2, 0, 3.2 - i * .9 + 1.4, .2, pw + 1.4 - i * .3);
  for (let i = 0; i < cols; i++){ const z = -pw / 2 + (i + .5) * pw / cols; P('cyl', trim, -2.4, h * .45 + .6, z, .34, h * .9 - .4, .34); P('box', trim, -2.4, .55, z, .8, .3, .8); P('box', trim, -2.4, h - .15, z, .8, .3, .8); }
  P('box', trim, -1.3, h + .05, 0, 2.6, .7, pw + .6);
  if (o.pediment) P('gable', trim, -1.3, h + .4, 0, pw + .6, 1.6, 2.6, 0, Math.PI / 2, 0);
  const fl = Math.max(1, Math.round(h / 3.6)); for (let f = 0; f < fl; f++) for (let i = 0; i < cols - 1; i++){ const z = -pw / 2 + (i + 1) * pw / cols; opening(f * 3.6 + 1, z, 1.1, 2.2, {trim}); }
  for (const zz of [-1, 1]) for (let f = 0; f < fl; f++) for (let i = 0; i < 2; i++) opening(f * 3.6 + 1, zz * (pw / 2 + 1.6 + i * 2.2), 1.1, 2.2, {trim});
  if (o.name) P('box', sign(o.name, '#f2eee4', '#3a3430', 'bold 22px Georgia, serif'), -2.62, h - .05, 0, .05, .45, Math.min(pw, o.name.length * .38 + 1));
}

// Newer brick condos down by the bay: shops at the street, balconies with iron rails, a flat roof with a cornice.
export function condo(w, d, fl, o = {}){
  const mat = o.mat || 'brk#9a4a34', trim = o.trim || '#ece6da', fh = 4.2, uh = 3.2, H = fh + (fl - 1) * uh, bays = Math.max(3, Math.round(w / 4));
  stack(mat, d / 2, 0, 0, d, H, w); P('box', trim, -.2, H + .1, 0, .4, .4, w + .3); P('box', mat, d / 2, H + .55, 0, d, .7, w);
  P('box', o.base || 'smooth#e2dccc', -.05, fh / 2, 0, .1, fh, w);
  for (let i = 0; i < bays; i++){ const z = -w / 2 + (i + .5) * w / bays; P('box', 'glass', -.12, 1.9, z, .06, 2.8, w / bays - 1); if (o.awn) awning(3.6, z, w / bays - .8, o.awn, 1.3); }
  for (let f = 1; f < fl; f++){
    const y = fh + (f - 1) * uh;
    for (let i = 0; i < bays; i++){
      const z = -w / 2 + (i + .5) * w / bays;
      opening(y + .2, z, w / bays * .5, 2.3, {trim:'#e8e2d6', mullion:true, lintel:false});
      if ((i + f) % 2 === 0 || o.allBalc){ P('box', '#d6d0c4', -.7, y + .1, z, 1.4, .16, w / bays - .6); P('box', 'iron', -1.38, y + .65, z, .04, .9, w / bays - .7); P('box', '#1e2022', -1.38, y + 1.12, z, .06, .06, w / bays - .6); }
    }
  }
  if (o.name) P('box', sign(o.name, '#1e2022', '#e8e2d6', 'bold 22px Georgia, serif'), -.14, 3.95, 0, .05, .5, Math.min(w - 2, o.name.length * .4 + 1.5));
}

// A plain brick warehouse or shed on the port side: tall walls, a few high windows, a loading door, a low roof.
export function warehouse(w, d, h, o = {}){
  const mat = o.mat || 'brk#8a4a34', trim = o.trim || '#d8c8a8';
  stack(mat, d / 2, 0, 0, d, h, w, 3.6); P('box', trim, -.08, h - .2, 0, .16, .4, w + .1);
  if (o.gable) P('gable', o.roofCol || '#6a6e72', d / 2, h, 0, w + .4, 2.2, d + .4, 0, Math.PI / 2, 0); else P('box', '#5a5c5e', d / 2, h + .12, 0, d, .24, w);
  const n = Math.max(2, Math.round(w / 4.5));
  for (let i = 0; i < n; i++){ const z = -w / 2 + (i + .5) * w / n; if (i === Math.floor(n / 2) && o.door !== false){ P('box', '#5a5a58', -.05, 2.2, z, .08, 4.4, 3.6); P('box', trim, -.08, 4.5, z, .14, .25, 3.9); } else opening(h * .45, z, 1.4, 1.9, {trim, arch:!!o.arch}); }
  if (o.name) P('box', sign(o.name, o.signBg || '#f2ece0', o.signFg || '#3a3430', 'bold 22px Arial, sans-serif'), -.12, h - 1.2, 0, .05, .6, Math.min(w - 2, o.name.length * .45 + 1.5));
}

// A low frame house (Main St, 17th Ave): hip or gable roof, porch across the front, windows, steps.
export function cottage(w, d, o = {}){
  const wall = o.wall || pickA(['#e8e4d8', '#d8dcd0', '#e4d8c0', '#c8d4d8', '#f2f0ea', '#d8c8b8']), h = o.h || 3.4, rise = o.rise || 1.9, y0 = o.y0 ?? .7;
  P('box', '#7a7066', d / 2, y0 / 2, 0, d, y0, w); P('box', 'siding#' + wall.slice(1), d / 2, y0 + h / 2, 0, d, h, w);
  const rc = o.roofCol || pickA(['#4a4a4e', '#5a4a40', '#6a6e74', '#3a4a5a']), ov = .45;
  if ((o.roof || 'hip') === 'hip') P('cone4', rc, d / 2, y0 + h + rise / 2, 0, (d + 2 * ov) / 1.414, rise, (w + 2 * ov) / 1.414); else P('gable', rc, d / 2, y0 + h, 0, d + 2 * ov, rise, w + 2 * ov);
  const pd = o.porch ?? 2.4;
  if (pd){ P('box', '#d8d2c6', -pd / 2, y0 - .05, 0, pd, .12, w * .8); for (let i = 0; i < 4; i++) P('box', '#f2f0ea', -pd + .2, y0 + 1.3, -w * .4 + .15 + i * (w * .8 - .3) / 3, .18, 2.6, .18); P('box', rc, -pd / 2, y0 + 2.75, 0, pd + .4, .12, w * .8 + .3, 0, 0, .12); P('box', '#f2f0ea', -pd + .2, y0 + .5, 0, .06, .5, w * .8 - .2); for (let i = 0; i < 3; i++) P('box', '#c8c2b6', -pd - .3 - i * .3, y0 - .2 - i * .18, w * .25, .3, .18, 1.4); }
  for (const z of [-w * .3, w * .3]) opening(y0 + .9, z, 1.0, 1.6, {trim:'#f4f2ee', shutter:o.shutter});
  P('box', '#3a3430', -.05, y0 + 1.1, 0, .08, 2.1, .95);
}

// Small things along a walk: a sandwich board, a planter, a parking meter, a newspaper box.
export function walkProps(x, z){ const t = rng(); if (t < .3){ P('box', '#2a2a2a', x, .5, z, .5, .9, .04, 0, 0, .1); } else if (t < .6){ P('cyl', '#6a5a48', x, .3, z, .4, .6, .4); P('blob', '#3c5a2c', x, .75, z, .45, .35, .45, 0, rng() * 3, 0); } else { P('cyl', '#3a3c40', x, .6, z, .04, 1.2, .04); P('box', '#5a5e62', x, 1.25, z, .14, .3, .12); } }
export { rr, rng, pickA, car, seg };
