// Roadside fill for Scenic Highway between the featured places: what the Street View drive saw on
// each side (houses, fences, woods, bluff scrub, marsh), keyed by name in build.js's table.
// Every zone fills [a, b] along the road on side sd (-1 left / inland, +1 right / bay).
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp } from '../../world/track.js';
import { P, seg, fr } from '../12th-avenue/kit.js';
import { C, lotFrame, resLot, car, sign, shopBlock, lot, roof, win, monument, ZONES as Z12 } from '../12th-avenue/buildings.js';
import { liveOak, uprooted, crape, sabal, magnolia, pine, cedar, shrub } from '../12th-avenue/flora.js';
import { palmetto } from '../12th-avenue/blocks-south.js';
import { landR, landL } from './route.js';
import { roadFence, guardrail, groundY, patch, sideRoad } from './terrain.js';

const W1 = () => C.E.walk1, mid = (a, b) => (a + b) / 2;
export const F = sd => sd > 0 ? -1 : 1;        // local z per meter forward along the road, in a lot frame
const land = (s, sd) => W.rh + (sd > 0 ? landR(s) : landL(s));
// Put the frame at sea level (docks, boats, things out in the water).
export function sea(s, x, face = 0, y = 0){ const g = groundY(s, x); fr(s, x, -g - tp.y + y, face); }

// ---- plants the 12th Ave kit doesn't have ----
const PINE = ['#3f5a30', '#46622f', '#38522c'];
// Slash / longleaf pine. The storm snapped a lot of them halfway up.
export function slash(s, x, dmg = C.dmg){
  fr(s, x, 0, rng() * 6); const h = rr(8.5, 13.5), lx = rr(-.6, .6), lz = rr(-.6, .6);
  if (dmg && rng() < .22){ const k = rr(.3, .55); seg('#6a5040', 0, 0, 0, lx * k, h * k, lz * k, .24, .2, 'cyl5'); P('cone', '#d8c49a', lx * k, h * k + .25, lz * k, .2, .6, .2); const a = rng() * 6.28, L = h * (1 - k); seg('#6a5040', Math.cos(a) * 1.2, .3, Math.sin(a) * 1.2, Math.cos(a) * (L + 1.2), .5, Math.sin(a) * (L + 1.2), .2, .12, 'cyl5'); P('blob', '#5a6238', Math.cos(a) * (L + .5), .9, Math.sin(a) * (L + .5), 2, .9, 2); return; }
  seg('#6a5040', 0, 0, 0, lx, h, lz, .17, .1, 'trunk');
  for (let i = 0; i < 5; i++){ const a = rng() * 6.28, r = rr(.6, 2.2), y = h + rr(-3.2, .6); if (i > 1) seg('#5a4436', lx * y / h, y - .6, lz * y / h, lx + Math.cos(a) * r, y, lz + Math.sin(a) * r, .07, .04); P('spray', pickA(PINE), lx + Math.cos(a) * r, y + .3, lz + Math.sin(a) * r, rr(1.3, 2.1), rr(.6, .9), rr(1.3, 2.1), 0, rng() * 3, 0); }
}
// Dead snag (the airport clear zone is full of them).
export function snag(s, x){ fr(s, x, 0, rng() * 6); const h = rr(5, 10); seg('#8a8478', 0, 0, 0, rr(-.4, .4), h, rr(-.4, .4), .16, .05); for (let i = 0; i < 3; i++){ const y = h * rr(.45, .85), a = rng() * 6.28; seg('#8a8478', 0, y, 0, Math.cos(a) * rr(.8, 1.6), y + rr(.4, 1.2), Math.sin(a) * rr(.8, 1.6), .06, .02); } }
// Marsh grass / reeds, bent over by the surge.
export function reeds(s, x, big = 1){ fr(s, x, 0, rng() * 6); const n = 9 + (rng() * 5 | 0); for (let i = 0; i < n; i++){ const a = rng() * 6.28, r = rr(0, 1.7) * big, h = rr(1.3, 2.3) * big; P('cone', pickA(['#a8a05a', '#8f9450', '#b8ac68', '#7c8a48', '#6e8244', '#98a458']), Math.cos(a) * r, h * .45, Math.sin(a) * r, .3 * big, h, .3 * big, rr(-.3, .3), 0, rr(-.3, .3)); } P('blob', pickA(['#7c8a48', '#8a9450']), 0, .35, 0, 1.6 * big, .5, 1.6 * big); }
// Canary Island date palm: fat trunk, wide crown.
export function datePalm(s, x){
  fr(s, x, 0, rng() * 6); const h = rr(3.2, 4.6);
  P('cyl', '#6e6252', 0, h / 2, 0, .5, h, .5); P('sph', '#7a6a4a', 0, h + .2, 0, .8, .7, .8);
  for (let i = 0; i < 14; i++){ const a = i / 14 * 6.283, d = i % 2 ? rr(.2, .5) : rr(-.3, .1), dead = rng() < .25; P('plume', dead ? '#a08a54' : pickA(['#4d6e3a', '#587a40', '#46663a']), Math.cos(a) * 1.9, h + .7 - d * 1.3, Math.sin(a) * 1.9, .8, 3.8, .3, Math.PI / 2 + d, Math.PI / 2 - a, 0); }
}
// A tree in fall color (photos 48, 76).
export function fallTree(s, x){ fr(s, x, 0, rng() * 6); const h = rr(5, 8); seg('#5a4a3e', 0, 0, 0, rr(-.3, .3), h * .6, rr(-.3, .3), .18, .1); for (let i = 0; i < 4; i++) P('spray', pickA(['#b8623a', '#c8823a', '#a8482e', '#8a7a3a', '#c89a48']), rr(-1.4, 1.4), h * .6 + rr(0, 2.4), rr(-1.4, 1.4), rr(1.3, 2), rr(1, 1.5), rr(1.3, 2), 0, rng() * 3, 0); }
// Vine-covered scrub mound (the bluff edge is walls of this).
export function scrub(s, x, k = 1){ fr(s, x, 0, rng() * 6); const n = 2 + (rng() * 3 | 0); for (let i = 0; i < n; i++){ const r = rr(1.2, 2.4) * k; P('blob', pickA(['#4a6a30', '#587a36', '#3f5c2c', '#62803a', '#6e8a40']), rr(-1.5, 1.5) * k, r * .55, rr(-1.5, 1.5) * k, r, r * rr(.6, .95), r, 0, rng() * 3, 0); } }

// Weighted plant mix over a band of ground. mix: {oak, pine, sabal, palmetto, scrub, shrub, cedar, magnolia, crape, snag, reeds, fall, date}
const PLANT = {
  oak: (s, x) => liveOak(s, x, rr(.8, 1.25), rr(.1, .7), C.dmg), pine: (s, x) => slash(s, x), sabal: (s, x) => sabal(s, x, C.dmg), palmetto,
  scrub: (s, x) => scrub(s, x), shrub: (s, x) => { fr(s, x); shrub(0, 0, 0, rr(.7, 1.4)); }, cedar: (s, x) => cedar(s, x, rr(1.2, 2)), magnolia, crape: (s, x) => crape(s, x, C.dmg),
  snag, reeds: (s, x) => reeds(s, x, rr(.8, 1.3)), fall: fallTree, date: datePalm, down: (s, x) => uprooted(s, x, rr(.8, 1.1)),
};
export function veg(a, b, sd, mix, o = {}){
  const tot = Object.values(mix).reduce((p, c) => p + c, 0), step = o.step || 4, near = o.near ?? W1() + 1.5, deep = o.deep ?? 24;
  for (let s = a + rr(0, step); s < b; s += rr(step * .6, step * 1.4)){
    const far = Math.min(near + deep, land(s, sd) + (o.over ?? -1.5)); if (far < near + .5) continue;
    let r = rng() * tot, k = 'shrub'; for (const n in mix){ r -= mix[n]; if (r <= 0){ k = n; break; } }
    let x = rr(near, far); if ((k === 'oak' || k === 'pine' || k === 'magnolia' || k === 'down') && x < near + (o.tree ?? 2.5)) x = Math.min(far, near + (o.tree ?? 2.5));
    PLANT[k](s, sd * x);
  }
}
// The bluff face below the edge: scrub and the odd pine clinging to the red clay.
export function bluffFace(a, b, sd, dens = 1){ for (let s = a; s < b; s += rr(3, 7) / dens){ const e = land(s, sd); at(s); if (tp.y < 7 || e > W.rh + 60) continue; const x = sd * (e + rr(1, tp.y * .9)); if (rng() < .75) scrub(s, x, rr(.7, 1.1)); else slash(s, x); } }

const fill = (a, b, sd, style, opt = {}, gap = [4, 8]) => { let s = a + 2; while (s < b - 6){ const o = resLot(s + 6, sd, typeof style === 'function' ? style() : style, opt); s += o + rr(gap[0], gap[1]); } };
// Raised coastal house on pilings.
export function stilt(s, sd, X, col = '#5a7ea8'){
  lotFrame(s, sd, X); const w = 9, d = 10;
  for (const x of [-4, 0, 4]) for (const z of [-3.5, 0, 3.5]) P('box', '#8a7a62', x, 1.4, z, .3, 2.8, .3);
  P('box', 'siding' + col, 0, 4.4, 0, d, 3.2, w); roof('front', d, w, 6, 2.4, 'metal#8c9196', 'siding' + col, .5, C.dmg && rng() < .5 ? 1 : 0);
  P('box', '#f2f0e8', -d / 2 - 1, 2.9, 0, 2, .15, w); for (const z of [-w / 2 + .2, w / 2 - .2]) P('box', '#f2f0e8', -d / 2 - 1.9, 1.45, z, .14, 2.9, .14); P('box', 'rail#f4f4ee', -d / 2 - 2, 3.45, 0, .05, 1, w);
  for (let k = 0; k < 8; k++) P('box', '#c8c2b4', -d / 2 - 2.3 - k * .3, 2.7 - k * .36, w / 2 - 1, .32, .1, 1.2);
  for (const z of [-2.5, 0, 2.5]) win(-d / 2, 4.5, z, -1, 0, '#f2f0e8', 1, 1.4, C.dmg && rng() < .3 ? 3 : -1);
}
const drv = (s, sd, tx = 'sand') => sideRoad(s, sd, 3.2, 16, tx);

export const ZONES = {
  none: () => {},
  // Cervantes west of the bayou: older houses close to the walk (photo 2: white hip-roof bungalow behind a low white wall)
  cervL: (a, b, sd) => { fill(a - 30, a + 3, sd, 'bung', {yard:6}); fill(a + 15, b, sd, () => pickA(['bung', 'cott', 'bung']), {yard:rr(5, 8)}); veg(a + 16, b, sd, {oak:2, crape:2, sabal:1}, {step:11, near:W1() + 1, deep:5}); },
  cervR: (a, b, sd) => {
    // the teal bungalow on the 17th Ave corner under its big oak, then the white house with the low wall
    fill(a - 30, a + 3, sd, 'cott', {yard:6}); resLot(a + 27, sd, 'bung', {yard:7, noDrive:true, o:{w:13, wall:'#7fc4b4', roof:'hip', porch:'part', rc:'shing#5a5e62'}}); liveOak(a + 20, sd * (W1() + 5), 1.4, .6, C.dmg);
    let s = a + 50; resLot(s, sd, 'bung', {yard:6, noDrive:true, o:{w:11, d:13, wall:'#f4f4f0', roof:'hip', rise:2.6, porch:'', rc:'shing#6a6e66', tarp:true}}); roadFence(s - 9, s + 12, sd * (W1() + .6), 'wall', .8, 0);
    fill(s + 12, b, sd, () => pickA(['cott', 'bung']), {yard:rr(5, 8)}); veg(s + 12, b, sd, {oak:1, crape:2, sabal:2}, {step:12, near:W1() + 1, deep:5});
  },
  // bridge approach (photo 3): Canary palms and sabals, a marina sign, the bayou opening up
  approachL: (a, b, sd) => { veg(a, b - 34, sd, {oak:3, sabal:1, scrub:5, cedar:1}, {step:2.2, deep:22, near:W1() + 1, tree:2}); veg(b - 34, b, sd, {oak:2, sabal:1, scrub:5}, {step:2.6, deep:14, near:W1() + 13}); },
  approachR: (a, b, sd) => { for (let s = a + 3; s < b - 2; s += 5.5) (rng() < .5 ? datePalm : sabal)(s, sd * (W1() + rr(3, 12)), C.dmg); roadFence(a + 8, b, sd * (W1() + 1.2), 'iron', 1.2); lotFrame(b - 8, sd, W1() + 2); P('box', '#f2f2ee', 0, 1.2, 0, .12, 1.4, 2.2); P('box', sign('BAYOU MARINA', '#f2f2ee', '#1f4a7a'), -.07, 1.3, 0, .02, .5, 2); for (const z of [-1, 1]) P('box', '#8a8e92', 0, .4, z, .1, .8, .1); },
  // east bank: thicket and an iron fence on the left, low white wall and a restaurant lot on the right (photos 7, 8)
  eastL: (a, b, sd) => { roadFence(a + 4, a + 30, sd * (W1() + 12.5), 'iron', 1.5); veg(a, a + 34, sd, {oak:2, scrub:4, sabal:2}, {step:3, deep:12, near:W1() + 14}); veg(a + 34, b, sd, {oak:2, scrub:4, sabal:2, cedar:1}, {step:3, deep:22, near:W1() + 3}); },
  eastR: (a, b, sd) => { roadFence(a + 2, b - 2, sd * (W1() + .8), 'wall', 1, 0); const s = mid(a, b); lot(s, sd, W1() + 2, W1() + 16, b - a - 6, .5); lotFrame(s, sd, W1() + 24); shopBlock(-6, 0, Math.min(26, b - a - 8), 12, 4, '#3a4e7a', {awn:'#e8e4d8', signs:['OYSTER BAR', 'BAIT & ICE'], board:1}); veg(a, b, sd, {sabal:3, oak:1}, {step:9, near:W1() + 1.2, deep:1}); },
  // small gas station on the left (photo 9: green sign), brick shop on the right
  gasL: (a, b, sd) => { Z12.gas(a, Math.min(b, a + 30), sd); veg(a + 30, b, sd, {oak:3, scrub:2}, {step:6}); },
  shopsR: (a, b, sd) => { const s = a + 14; lot(s, sd, W1() + .5, W1() + 9, 22, .5); lotFrame(s, sd, W1() + 15); shopBlock(-6, 0, 16, 10, 3.6, 'brk#a8684e', {awn:'#3a3a3a', signs:['BARBER', 'TACOS'], board:1}); veg(a + 28, b, sd, {oak:3, crape:1}, {step:9, deep:14}); fill(a + 30, b, sd, 'cott', {yard:9}); },
  // photo 10 left: tan two-story stucco-over-stone building behind an iron fence with crape myrtles
  tanOffice: (a, b, sd) => { const s = mid(a, b), w = Math.min(22, b - a - 4); lotFrame(s, sd, W1() + 5 + 7); P('box', 'stone#c8b89a', 0, 1.6, 0, 14, 3.2, w); P('box', '#d8ceb8', 0, 4.9, 0, 14.2, 3.4, w + .2); roof('hip', 14.2, w + .2, 6.6, 1.6, 'shing#6a6660', '#d8ceb8'); for (let i = 0; i < 4; i++){ win(-7.1, 5, -w / 2 + (i + .5) * w / 4, -1, 0, '#f4f2ea', 1.6, 1.5, C.dmg && i === 1 ? 2 : -1); win(-7, 1.7, -w / 2 + (i + .5) * w / 4, -1, 0, '#f4f2ea', 1.4, 1.4); } roadFence(a + 1, b - 1, sd * (W1() + .7), 'iron', 1.5); for (let t = a + 3; t < b - 2; t += 5) crape(t, sd * (W1() + 2.2), C.dmg); },
  // photo 10 right: small shops with blue metal roofs, signs on poles
  blueShops: (a, b, sd) => { let s = a + 9; while (s < b - 8){ lotFrame(s, sd, W1() + 10 + 5); const w = rr(11, 15); P('box', pickA(['#e8e6de', '#d8dce0', '#ece4d0']), 0, 1.7, 0, 10, 3.4, w); roof('side', 10, w, 3.4, 2, 'metal#4a7ab0', '#e8e6de', .5, C.dmg && rng() < .5 ? 1 : 0); P('box', 'glass', -5.03, 1.4, 0, .05, 2, w * .6); P('box', sign(pickA(['SURF SHOP', 'VAPE', 'TIRES', 'PAWN', 'LAUNDRY']), '#f2f2ee', '#1f4a7a'), -5.05, 3, 0, .05, .7, w * .7); lot(s, sd, W1() + .4, W1() + 9, w + 4, .5); s += w + rr(8, 14); } veg(a, b, sd, {sabal:1, crape:1}, {step:14, near:W1() + .6, deep:.5}); },
  // photo 13: white stucco restaurant with a red metal roof and arched windows, palms, parking all round
  redRoof: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(24, b - a - 6); lot(s, sd, W1() + .4, W1() + 34, b - a - 2, .35); lotFrame(s, sd, W1() + 11 + 8);
    P('box', '#f2ede2', 0, 1.9, 0, 16, 3.8, w); P('cone4', 'metal#c8322e', 0, 5.2, 0, 17.6 / 1.414, 2.8, (w + 1.6) / 1.414); P('box', 'metal#c8322e', 0, 3.95, 0, 17.4, .3, w + 1.4);
    for (let i = 0; i < 5; i++){ const z = -w / 2 + (i + .5) * w / 5; P('box', '#4a2a22', -8.03, 1.5, z, .05, 2, 1.5); P('cyl', '#4a2a22', -8.03, 2.5, z, .75, .05, .75, 0, 0, Math.PI / 2); }
    if (C.dmg){ P('box', '#2a64c8', -4, 5.1, w * .2, 5, .06, 6, 0, 0, .33); P('box', 'metal#c8322e', -13, .2, -3, 4, .08, 2.2, 0, .6, 0); }
    lotFrame(s, sd, W1() + 1.2); for (const z of [-w / 2, 0, w / 2]){ P('box', '#b3b1a8', 0, .1, z, 2, .18, 3); shrub(0, .15, z, .8); } sabal(s - 9, sd * (W1() + 1.2), C.dmg);
  },
  // photos 13/14 right: shops and a billboard, power poles on this side
  billboardR: (a, b, sd) => { ZONES.blueShops(a, b, sd); lotFrame(mid(a, b), sd, W1() + 26); billboard(0, 0, 'WE BUY HOUSES'); },
  // photo 15 left: big live oak over a car lot and a low white building
  oakLot: (a, b, sd) => { const s = mid(a, b); lot(s, sd, W1() + 1, W1() + 22, Math.min(40, b - a - 4), .8); liveOak(s - 6, sd * (W1() + 9), 1.7, .5, C.dmg); lotFrame(s + 6, sd, W1() + 32); shopBlock(-5, 0, 22, 10, 3.6, '#eeeae0', {signs:['AUTO SALES'], signBg:'#1f3d6e', signFg:'#ffffff'}); veg(a, b, sd, {oak:1, sabal:1}, {step:16, near:W1() + 24, deep:20}); },
  // photos 15/16 right: two-story apartment blocks, tan and grey, with long balconies; a wooden fence; sandy verge
  apartments: (a, b, sd) => {
    let s = a + 16, i = 0; while (s < b - 12){ const w = Math.min(34, b - s - 4), col = i % 2 ? '#d8c8a4' : '#d6d2c6'; lotFrame(s, sd, W1() + 12 + 6); P('box', col, 0, 3, 0, 12, 6, w); P('box', 'brk#b08a6a', 0, 1.45, 0, 12.1, 2.9, w + .1); roof('flat', 12, w, 6, 0, '', col);
      for (let f = 0; f < 2; f++){ P('box', '#e8e4da', -6.9, 2.9 + f * 3, 0, 1.6, .16, w); P('box', 'rail#f4f4ee', -7.65, 3.5 + f * 3 - 3, 0, .04, 1, w); for (let k = 0; k < Math.floor(w / 4); k++){ const z = -w / 2 + 2 + k * 4; P('box', '#4a3a30', -6.03, 1.1 + f * 3, z, .05, 2.1, .9); win(-6, 1.6 + f * 3, z + 1.6, -1, 0, '#f2f0e8', 1.1, 1.2, C.dmg && rng() < .15 ? 3 : -1); } }
      for (let z = -w / 2; z <= w / 2; z += w / 4) P('box', '#e8e4da', -7.6, 3, z, .14, 6, .14);
      lot(s, sd, W1() + .5, W1() + 9, w, .6); s += w + rr(10, 16); i++; }
    veg(a, b, sd, {oak:2, sabal:1, crape:1}, {step:12, near:W1() + .8, deep:1.5});
  },
  // photos 16/17 left: wooden privacy fence, a pale yellow house with a palm, live oaks
  fenceHouses: (a, b, sd) => { roadFence(a + 2, mid(a, b) - 2, sd * (W1() + 1.2), 'wood', 1.8); resLot(mid(a, b) + 10, sd, 'ranch', {yard:10, o:{wall:'#e8dc9a', mat:'siding', roof:'hip'}}); sabal(mid(a, b) + 2, sd * (W1() + 4), C.dmg); veg(a, b, sd, {oak:3, crape:1, sabal:1}, {step:8, near:W1() + 3, deep:22}); },
  // photos 18/22 right opposite Apple Market: sandy vacant lot, small grey building, then the palmetto thicket
  sandlot: (a, b, sd) => { const m = a + (b - a) * .55; patch(mid(a, m), sd, W1() + .5, W1() + 26, -(m - a) / 2 + 2, (m - a) / 2 - 2, 'sand', .06); lotFrame(a + 14, sd, W1() + 30); P('box', '#9a9c9c', 0, 1.8, 0, 10, 3.6, 16); roof('side', 10, 16, 3.6, 1.6, 'shing#4e5258', '#9a9c9c'); lotFrame(a + 8, sd, W1() + 6); P('box', '#3a3a3a', 0, .5, 0, .08, 1, .08); P('box', sign('FOR LEASE', '#f2f2ee', '#c8282a'), 0, 1.1, 0, .04, .6, 1.2);
    for (let s = m; s < b - 1; s += rr(1.6, 2.6)){ const x = sd * rr(W1() + 1.5, W1() + 12); if (rng() < .65) palmetto(s, x); else sabal(s, x, C.dmg); } veg(a, b, sd, {oak:2, pine:1}, {step:10, near:W1() + 14, deep:22}); },
  // photo 23: tree tunnel with board fences both sides, a brick building tucked on the left
  fenceCanopy: (a, b, sd) => { roadFence(a + 1, b - 1, sd * (W1() + 1.6), 'wood', 1.8); veg(a, b, sd, {oak:5, pine:1, magnolia:1}, {step:5, near:W1() + 2.5, deep:20, tree:1}); if (sd < 0){ lotFrame(a + 12, sd, W1() + 16); P('box', 'brk#a8684e', 0, 2.4, 0, 12, 4.8, 18); roof('flat', 12, 18, 4.8, 0, '', 'brk#a8684e'); } },
  // photo 24: mown grass, then slash pines on the bluff edge with the bay showing between the trunks
  bayPines: (a, b, sd) => { for (let s = a + 1; s < b; s += rr(2.2, 4)){ const e = land(s, sd); slash(s, sd * rr(Math.max(W1() + 5, e - 6), e + 2)); } veg(a, b, sd, {scrub:5, palmetto:1}, {step:1.8, near:W1() + 7, deep:14, over:4}); bluffFace(a, b, sd); },
  // photo 26: white cottage, raised screened-porch house, red board fence, hedge, live oaks, leaning power pole
  bluffHouses: (a, b, sd) => {
    let s = a + 4, i = 0; while (s < b - 10){ const k = i % 3;
      if (k === 0){ resLot(s + 7, sd, 'cott', {yard:14, o:{wall:'#f4f4f0', mat:'siding', roof:'side', chimney:true, rc:'shing#5a5e62'}}); roadFence(s - 2, s + 14, sd * (W1() + 2), 'wood', 1.5); }
      else if (k === 1){ resLot(s + 8, sd, 'ranch', {yard:16, noDrive:true, o:{wall:'#e8ece8', mat:'siding', roof:'hip', raise:1.3, porch:'full', rail:true, rc:'shing#7a7e7a'}}); roadFence(s - 1, s + 17, sd * (W1() + 2.4), 'red', 1.5); lotFrame(s + 8, sd, W1() + 4); P('box', '#34502a', 0, 1.1, 0, 1.4, 2.2, 16); }
      else { resLot(s + 8, sd, 'ranch', {yard:rr(12, 18)}); roadFence(s, s + 15, sd * (W1() + 1.8), pickA(['wood', 'hedge', 'chain']), 1.5); }
      s += rr(20, 26); i++; }
    veg(a, b, sd, {oak:5, pine:1, magnolia:1, down:.5}, {step:7, near:W1() + 5, deep:26});
  },
  // photos 27/28/31: the undeveloped bluff: pines, vines, scrub, a sandy shoulder
  bluffScrub: (a, b, sd) => { veg(a, b, sd, {scrub:5, pine:2, palmetto:2, sabal:1, oak:1}, {step:2.6, near:W1() + 3, deep:18, over:2}); bluffFace(a, b, sd); },
  oakWoods: (a, b, sd) => { veg(a, b, sd, {oak:5, scrub:3, palmetto:2, sabal:1, magnolia:1}, {step:3, near:W1() + 3.5, deep:22, over:1, tree:.5}); bluffFace(a, b, sd); },
  // photo 30: Bayview memorial park: monument sign in a mulched island, headstones in rows on the lawn, oaks, a magnolia
  cemetery: (a, b, sd) => {
    sideRoad(a + 9, sd, 6, 60, 'asph'); lotFrame(a + 17, sd, W1() + 5);
    P('box', '#7a3a26', 0, .12, 0, 5, .12, 7); P('box', '#26282c', 0, 1.3, 0, .5, 2.2, 3.4); P('cyl', '#26282c', 0, 2.4, 0, 1.7, .5, 1.7, 0, 0, Math.PI / 2); P('box', sign('BAYVIEW MEMORIAL PARK', '#26282c', '#f0f0ea', 'bold 17px Georgia, serif'), -.27, 1.5, 0, .03, .7, 3.1); for (const z of [-2.6, 2.6]) P('blob', '#6a4a3a', 0, .6, z, 1, .7, 1);
    for (let s = a + 26; s < b - 3; s += 3.4) for (let x = W1() + 10; x < W1() + 44; x += 4.2){ if (rng() < .3) continue; fr(s + rr(-.3, .3), sd * (x + rr(-.3, .3))); const t = rng(), tip = C.dmg && rng() < .12 ? 1.3 : 0; if (t < .5) P('box', pickA(['#a8aaa8', '#8e9092', '#c8c8c2']), 0, .4, 0, .2, .8, .9, 0, 0, tip); else if (t < .8) P('box', '#9a9c9c', 0, .12, 0, .5, .24, 1); else { P('box', '#c8c8c2', 0, .7, 0, .25, 1.4, .5, 0, 0, tip); P('box', '#c8c8c2', 0, 1.05, 0, .25, .22, 1); } }
    veg(a + 22, b, sd, {oak:3, magnolia:2, sabal:2, crape:1, down:.6}, {step:11, near:W1() + 6, deep:40});
  },
  // photos 35/38: ranch houses set back on wide lawns, driveways, pines
  ranchLawns: (a, b, sd) => { fill(a, b, sd, 'ranch', {yard:rr(14, 20)}, [10, 18]); veg(a, b, sd, {oak:3, pine:3, sabal:1, down:.5}, {step:9, near:W1() + 4, deep:26}); },
  // photos 39/41: brick gate posts and long drives on the left, houses hidden under oaks
  gateHouses: (a, b, sd) => { for (let s = a + 8; s < b - 8; s += rr(24, 34)){ drv(s, sd, 'walk'); lotFrame(s, sd, W1() + 2.5); for (const z of [-2.4, 2.4]){ P('box', 'brk#8a4e3e', 0, 1, z, .8, 2, .8); P('box', '#c8c2b4', 0, 2.05, z, .95, .12, .95); } resLot(s + 12, sd, 'ranch', {yard:22, noDrive:true}); lotFrame(s - 4, sd, W1() + .8); P('box', '#f2f2ee', 0, .55, 0, .1, 1.1, .1); P('box', '#f2f2ee', 0, 1.15, 0, .5, .25, .25); } veg(a, b, sd, {oak:6, magnolia:1, shrub:2}, {step:5, near:W1() + 4, deep:28}); },
  // photos 39/40/42: the open bluff: guardrail at the edge, a few wind-shaped live oaks, the bay beyond
  overlook: (a, b, sd) => { guardrail(a, b, sd * (W1() + 1.4)); for (let s = a + 6; s < b - 4; s += rr(13, 22)) liveOak(s, sd * (land(s, sd) + rr(1, 4)), rr(.75, 1), 0, C.dmg); veg(a, b, sd, {scrub:1, palmetto:1}, {step:7, near:W1() + 3, deep:6, over:5}); bluffFace(a, b, sd, .5); },
  // photos 43/44: low scrub both sides, tall pines on the right
  scrubPines: (a, b, sd) => { veg(a, b, sd, {scrub:5, pine:sd > 0 ? 3 : 1, fall:1, palmetto:1}, {step:2.8, near:W1() + 2.5, deep:22, over:2}); bluffFace(a, b, sd); },
  // photos 45/46/49: the airport clear zone: cleared scrub and tall grass, dead snags, guardrail by Langley
  clearzone: (a, b, sd) => { for (let s = a; s < b; s += 2.6) for (let x = W1() + 3; x < W1() + 30; x += 2.8) if (rng() < .7) reeds(s + rr(-1, 1), sd * (x + rr(-1, 1)), rr(.9, 1.4)); veg(a, b, sd, {scrub:5, snag:4, fall:1}, {step:1.6, near:W1() + 3, deep:34}); guardrail(b - (b - a) * .35, b - 4, sd * (W1() + 1.2)); },
  // photos 47/48: marsh grass running out to the bay, a cell tower in the pines
  marsh: (a, b, sd) => { for (let s = a; s < b; s += 2.3) for (let x = W1() + 2.5; x < land(s, sd) + 16; x += 2.5) if (rng() < .85) reeds(s + rr(-1, 1), sd * (x + rr(-1, 1)), rr(1, 1.5)); veg(a, b, sd, {scrub:3, snag:.5, fall:.5}, {step:5, near:W1() + 4, deep:30}); const s = a + (b - a) * .7; veg(s - 8, s + 12, sd, {pine:3, fall:2, palmetto:2}, {step:2.5, near:W1() + 5, deep:8}); lotFrame(s, sd, W1() + 9); P('cyl', '#b8bcc0', 0, 13, 0, .28, 26, .28, C.dmg ? .05 : 0); for (const y of [23, 24.4]) for (let k = 0; k < 3; k++) P('box', '#d8dcde', Math.cos(k * 2.09) * .7, y, Math.sin(k * 2.09) * .7, .3, 1.6, .5, 0, -k * 2.09, 0); },
  woods: (a, b, sd) => { veg(a, b, sd, {oak:4, scrub:3, pine:2, cedar:1, palmetto:1}, {step:3, near:W1() + 2.5, deep:24, tree:1.5}); },
  // photo 53: lawn behind a black iron fence north of Chimney Park
  ironLawn: (a, b, sd) => { roadFence(a, a + (b - a) * .5, sd * (W1() + 3), 'iron', 1.5); veg(a, b, sd, {oak:4, scrub:2, pine:1}, {step:4.5, near:W1() + 6, deep:20, over:1}); bluffFace(a, b, sd); },
  // photo 56: open lawn with scattered oaks, a row of white posts along the verge
  lawnOaks: (a, b, sd) => { veg(a, b, sd, {oak:1}, {step:12, near:W1() + 10, deep:30}); for (let s = a + 2; s < b; s += 3){ fr(s, sd * (W1() + 1.5)); P('cyl', '#f2f2ee', 0, .5, 0, .08, 1, .08, C.dmg && rng() < .15 ? rr(-.8, .8) : 0); } },
  // photo 58: a cleared construction lot: bare sand, silt fence, drain pipe, a parked truck
  construction: (a, b, sd) => { const s = mid(a, b), L = b - a - 6; patch(s, sd, W1() + 1, W1() + 40, -L / 2, L / 2, 'sand', .06); roadFence(a + 4, b - 4, sd * (W1() + 1.6), 'chain', .9, 0); lotFrame(s, sd, W1() + 12); for (let k = 0; k < 4; k++) P('cyl', '#3a3a3e', rr(-3, 3), .5, -8 + k * 1.1, .5, 6, .5, Math.PI / 2, 1.57, 0); car(6, 6, .5, '#e8e8e6', true); P('box', '#e8b020', 10, 1.3, -6, 2.6, 2.2, 5); P('box', '#2a2a2a', 10, .5, -6, 2.8, .8, 5.6); seg('#e8b020', 10, 2, -9, 10, 3.4, -13, .25); veg(a, b, sd, {pine:2, scrub:2, down:1}, {step:7, near:W1() + 42, deep:14}); },
  // photos 58-63: guardrail hard against the road, solid canopy behind it
  guardWoods: (a, b, sd) => { guardrail(a, b, sd * (W1() + .9)); veg(a, b, sd, {oak:4, scrub:4, pine:1, palmetto:1}, {step:2.6, near:W1() + 2.5, deep:14, over:2, tree:.5}); bluffFace(a, b, sd); },
  // photo 60: white picket fence along a deep lawn, big houses under the oaks
  picketLawns: (a, b, sd) => { roadFence(a + 2, b - 2, sd * (W1() + 2), 'picket', 1.1); fill(a, b, sd, () => pickA(['gal', 'ranch', 'wrapbig']), {yard:rr(18, 24), noDrive:true}, [12, 20]); veg(a, b, sd, {oak:5, magnolia:1, pine:1}, {step:7, near:W1() + 4, deep:30}); },
  // photo 64 left: apartments / motel past a wide lot, Park & Ride sign
  hotel: (a, b, sd) => { const s = mid(a, b), w = Math.min(34, b - a - 4); lot(s, sd, W1() + 2, W1() + 20, w, .4); lotFrame(s, sd, W1() + 28); shopBlock(-6, 0, w, 12, 6.4, '#d8d0bc', {glass:false, upper:2}); for (let i = 0; i < Math.round(w / 3.4); i++) win(-6, 1.6, -w / 2 + (i + .5) * w / Math.round(w / 3.4), -1, 0, '#e8e4da'); P('box', sign('BAYSIDE INN', '#1f3d6e', '#ffffff'), -6.05, 5.6, 0, .05, .9, 6); veg(a, b, sd, {oak:1, sabal:2}, {step:10, near:W1() + .8, deep:1}); },
  lawn: (a, b, sd) => { veg(a, b, sd, {sabal:1, crape:1}, {step:14, near:W1() + 6, deep:20}); },
  // photo 69 left: low shops with a red roof across from the station
  stripRed: (a, b, sd) => { const s = mid(a, b), w = Math.min(40, b - a - 4); lot(s, sd, W1() + 1, W1() + 16, w, .4); lotFrame(s, sd, W1() + 16 + 6); shopBlock(-6, 0, w, 12, 4, '#ece2cc', {awn:'metal#b83a2e', signs:['SEAFOOD', 'LIQUOR', 'WAFFLES', 'BAIT'], board:1, bay:8}); },
  // photo 75 left: dollar store with a yellow sign; right: the second station
  dollar: (a, b, sd) => { const s = mid(a, b), w = Math.min(28, b - a - 4); lot(s, sd, W1() + 1, W1() + 18, w + 6, .4); lotFrame(s, sd, W1() + 18 + 7); shopBlock(-7, 0, w, 14, 5, '#d8d4c8', {signs:['DOLLAR STORE'], signBg:'#f2d21a', signFg:'#1a1a1a', bay:w, board:1}); lotFrame(s - w / 2 - 2, sd, W1() + 2); P('box', '#6a6e72', 0, 3, 0, .2, 6, .2); P('box', sign('DOLLAR STORE', '#f2d21a', '#1a1a1a'), 0, 6, 0, .2, 1.2, 3.4, 0, 0, C.dmg ? .12 : 0); },
  gas2: (a, b, sd) => { Z12.gas(a, Math.min(b, a + 30), sd); veg(a + 30, b, sd, {oak:2, sabal:2, scrub:2}, {step:5}); },
  // photo 76: fall color on the left, palms and pines on the right
  fallWoods: (a, b, sd) => { veg(a, b, sd, {fall:4, oak:3, scrub:3, pine:1}, {step:3, near:W1() + 2.5, deep:22}); },
  palmWoods: (a, b, sd) => { veg(a, b, sd, {sabal:3, pine:3, scrub:3, oak:2, date:.5}, {step:3, near:W1() + 3, deep:20, over:1}); bluffFace(a, b, sd); },
  // photo 78 left: a cut bank with a thicket on top
  bank: (a, b, sd) => { veg(a, b, sd, {scrub:5, oak:3, cedar:1}, {step:2.4, near:W1() + 2, deep:16, tree:2}); },
  // photos 77/78 right: iron fence and oaks with the bay and the I-10 bridge beyond, a raised blue house, then the long white wall with Canary palms
  // photos 77/78: black iron fence with oaks behind it and the bay beyond, a raised blue house further back, then the long white block wall with Canary palms
  bayIron: (a, b, sd) => { const m = a + (b - a) * .5; roadFence(a + 2, m - 9, sd * (W1() + 3.2), 'iron', 1.4); roadFence(m - 5, m + 6, sd * (W1() + 3.2), 'iron', 1.4); patch(m - 7, sd, W1(), W1() + 9, 0, 4, 'conc'); for (let s = a + 5; s < m + 4; s += 7.5) liveOak(s + rr(-1, 1), sd * (W1() + rr(6, 9)), rr(.6, .85), 0, C.dmg); stilt(m + 30, sd, W1() + 19); roadFence(m + 9, b - 1, sd * (W1() + 6), 'wall', 1.9, 0); for (let s = m + 13; s < b - 3; s += 8) datePalm(s, sd * (W1() + 3.2)); bluffFace(a, b, sd, .6); },
  // photos 79/80: tall oaks and palmettos on the edge, water in the gaps
  bayOaks: (a, b, sd) => { for (let s = a + 3; s < b - 2; s += rr(9, 15)) liveOak(s, sd * (land(s, sd) - rr(0, 3)), rr(.9, 1.2), 0, C.dmg); veg(a, b, sd, {scrub:4, palmetto:3, sabal:1}, {step:3.2, near:W1() + 4, deep:10, over:3}); bluffFace(a, b, sd, .7); },
  housesOaks: (a, b, sd) => { fill(a, b, sd, () => pickA(['ranch', 'cott', 'ranch', 'bb']), {yard:rr(12, 18)}, [8, 16]); veg(a, b, sd, {oak:6, pine:1, magnolia:1, down:.6}, {step:6, near:W1() + 3.5, deep:28}); },
  // photo 82: Cypress Point East: wooden subdivision sign, crape myrtle, raised coastal houses down the side street
  cypressPoint: (a, b, sd) => { const s = mid(a, b); sideRoad(s, sd, 6, 36, 'asph'); lotFrame(s - 6, sd, W1() + 3); for (const z of [-1, 1]) P('box', '#6a5034', 0, 1.2, z, .16, 2.4, .16); P('box', sign('CYPRESS POINT EAST', '#6a4a30', '#f0e6c8', 'bold 19px Georgia, serif'), 0, 1.7, 0, .1, 1, 2.2, 0, 0, C.dmg ? .1 : 0); crape(s - 9, sd * (W1() + 5), 0);
    let i = 0; for (const [v, x] of [[-16, 16], [12, 15], [-18, 30], [14, 29]]){ if (W.rh + x + 8 < land(s + v, sd)) stilt(s + v, sd, x + W1(), ['#e8e4d4', '#9ab4c8', '#d8c8a0', '#b8c8b0'][i]); i++; }
    veg(a, b, sd, {oak:2, pine:3, scrub:2, sabal:1}, {step:6, near:W1() + 3, deep:8}); bluffFace(a, b, sd, .5); },
  // photo 88 left: a long pale wall far back behind a mown slope and a row of sabal palms
  palmWall: (a, b, sd) => { roadFence(a, b, sd * (W1() + 24), 'wall', 2.2, 0); for (let s = a + 3; s < b - 2; s += 6.5){ sabal(s, sd * (W1() + 7.5), rng() < .25 ? C.dmg : 0); fr(s + 4, sd * (W1() + 12)); shrub(0, 0, 0, .9); } veg(a, b, sd, {oak:4}, {step:8, near:W1() + 27, deep:16}); },
  scrubR: (a, b, sd) => { veg(a, b, sd, {scrub:6, pine:1, fall:1, sabal:1}, {step:2.4, near:W1() + 3, deep:12, over:2}); bluffFace(a, b, sd); },
  // photo 91 left: tall oaks and pines across from the Taj Mahal house
  oakHouses: (a, b, sd) => { fill(a, b, sd, 'ranch', {yard:rr(16, 22)}, [14, 22]); veg(a, b, sd, {oak:6, pine:2, magnolia:1}, {step:5, near:W1() + 3, deep:26}); },
  // photos 92/94/95: brick ranch houses on deep lawns under oaks, brick mailbox posts, a clipped hedge, pink ground flowers
  brickRanch: (a, b, sd) => {
    let s = a + 6; while (s < b - 12){ resLot(s + 8, sd, 'ranch', {yard:rr(18, 24), o:{wall:pickA(['brk#8a4a3a', 'brk#9a5a44', 'brk#a8684e']), mat:''}}); lotFrame(s, sd, W1() + .9); P('box', 'brk#8a4e3e', 0, .6, 0, .5, 1.2, .5); P('box', '#2a2a2a', -.1, 1.05, 0, .5, .22, .3);
      if (rng() < .5){ fr(s + 12, sd * (W1() + 5)); for (let k = 0; k < 9; k++) P('disc', pickA(['#e87ab8', '#f09ac8', '#d868a8']), rr(-2, 2), .09, rr(-3, 3), rr(.5, 1), 1, rr(.5, 1)); } else roadFence(s + 4, s + 20, sd * (W1() + 3), 'hedge', 1.3, 0);
      s += rr(24, 32); }
    veg(a, b, sd, {oak:6, pine:1, magnolia:1, down:.7}, {step:6, near:W1() + 4, deep:30});
  },
  // photo 93: overgrown bank with a leaning board fence and a side-road warning sign
  overgrown: (a, b, sd) => { roadFence(a + 4, a + 22, sd * (W1() + 6), 'wood', 1.6); veg(a, b, sd, {scrub:6, oak:2, pine:1, cedar:1}, {step:2.6, near:W1() + 3, deep:20}); warn(a + 2, sd * (W1() + 1.2), 'side'); },
};
// Yellow diamond warning sign (text or a simple symbol).
export function warn(s, x, kind = 'curve'){ fr(s, x); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035, 0, 0, C.dmg && rng() < .3 ? rr(-.3, .3) : 0); P('box', 'warn:' + kind, 0, 2.3, 0, .8, .8, .03, 0, 0, Math.PI / 4); }
// Billboard on a steel pole; the storm shredded most of the face.
export function billboard(x, z, text){
  P('cyl', '#6a6e72', x, 6, z, .35, 12, .35); P('box', '#4a4e52', x, 12.2, z, .5, .4, 12);
  for (let k = -2; k <= 2; k++) P('box', '#4a4e52', x - .3, 14.4, z + k * 2.9, .1, 4.2, .1);
  for (const y of [12.6, 16.4]) P('box', '#4a4e52', x - .3, y, z, .1, .12, 12);
  P('box', sign(text, '#f2d21a', '#1a1a1a'), x - .4, 14.5, z - 3.4, .06, 3.8, 4.8); if (!C.dmg) P('box', '#f2d21a', x - .4, 14.5, z + 2.4, .06, 3.8, 6.8); else { P('box', '#e8e4d8', x - .4, 15.4, z + 1.6, .06, 1.8, 2.2, 0, 0, .2); P('box', '#f2d21a', x - 2, .15, z + 5, 3, .06, 4, 0, .7, 0); }
}
