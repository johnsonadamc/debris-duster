// Cervantes St to Moreno St, block by block from the Street View stops 1-16 (L = west, R = east).
// Each zone fills [a, b] along the street on side sd, in lot frames (road toward local -x).
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr } from './kit.js';
import { quad, texMat } from './street.js';
import { C, lotFrame, house, roof, win, winsFront, shopBlock, lot, car, sign, resLot, fenceRun, monument, STYLE, drive } from './buildings.js';
import { liveOak, crape, sabal, magnolia, pine, cedar, shrub, hedge } from './flora.js';

const mid = (a, b) => (a + b) / 2;
const W1 = () => C.E.walk1;
// black acorn-top lamp post (grocery lot, school)
function lamp(x, z, h = 4){ P('cyl', '#1e1e20', x, h / 2, z, .07, h, .07); P('box', '#1e1e20', x, h + .2, z, .32, .4, .32); P('cone', '#1e1e20', x, h + .55, z, .26, .3, .26); }
// low red brick wall with piers and caps along local z at x
function brickWall(x, z0, z1, h = .9, lattice = null){
  const L = Math.abs(z1 - z0), zc = (z0 + z1) / 2; P('box', 'brk#9a4a36', x, h / 2, zc, .35, h, L); P('box', '#c8b8a0', x, h + .04, zc, .42, .08, L);
  for (let z = Math.min(z0, z1); z <= Math.max(z0, z1) + .01; z += 3.5){ P('box', 'brk#8a4030', x, (h + .4) / 2, z, .55, h + .4, .55); P('box', '#c8b8a0', x, h + .45, z, .62, .1, .62); }
  if (lattice) P('box', 'rail#f4f4ee', x - .02, h + .6, lattice, .05, 1, 2.6);
}
// red-mulch planted island with curb
function island(x, z, w, d){ P('box', '#b3b1a8', x, .1, z, w + .3, .18, d + .3); P('box', '#7a3a26', x, .17, z, w, .06, d); for (let i = 0; i < 3; i++) shrub(x + rr(-w / 3, w / 3), .18, z + rr(-d / 3, d / 3), .35); }

export const SOUTH = {
  // NW corner of Cervantes: brick-paved walk, low brick wall with a white lattice panel, the grocery lot behind it
  pubcorner: (a, b, sd) => {
    const s = mid(a, b), L = b - a;
    quad(s, sd * (C.E.walk0), sd * (W1()), -L / 2, L / 2, .135, texMat('walk', '#b46a52'), 1.2);
    lotFrame(s, sd, W1() + .5); brickWall(0, -L / 2 + 1, L / 2 - 1, .9, -L / 2 + 4);
    for (let z = -L / 2 + 3; z < L / 2 - 2; z += 6) crape(s + z, sd * (W1() + 2), C.dmg);
    lot(s, sd, W1() + 1.2, W1() + 60, L, .6);
  },
  // the grocery lot: driveway with a red-mulch island and crosswalk, a live oak in the lot, lamp posts, store far back
  grocery: (a, b, sd) => {
    const s = mid(a, b), L = b - a, dz = -L / 2 + 8;
    lot(s, sd, W1() + 1.2, W1() + 60, L, .55);
    lotFrame(s, sd, W1() + .5); brickWall(0, dz + 5, L / 2 - 1, .9);
    lotFrame(s + dz, sd, 0); quad(s + dz, sd * C.rh, sd * (W1() + 1.2), -3.5, 3.5, .088, texMat('asph'), 6);
    island(W1() + 4, -5.2, 6, 3); for (let i = 0; i < 6; i++) P('box', '#e8e6dc', C.E.walk0 + .7, .095, -3 + i * 1.2, 1.4, .01, .5);
    lotFrame(s, sd, 0); for (let z = -L / 2 + 10; z < L / 2; z += 14) lamp(W1() + 2.2, z);
    liveOak(s + 4, sd * (W1() + 14), 1.35, .3, C.dmg); lotFrame(s + 4, sd, W1() + 14); P('box', '#7a3a26', 0, .14, 0, 5, .08, 5);
    for (const z of [-L / 2 + 14, L / 2 - 4]) crape(s + z, sd * (W1() + 1.6), C.dmg);
    lotFrame(s, sd, W1() + 78); shopBlock(-14, 0, 64, 28, 7.5, '#e4d8bc', {awn:'#2f6a3a', signs:['GROCERY'], signBg:'#2f6a3a', signFg:'#ffffff', bay:21, cap:'#d8c8a8'});
    P('box', '#e4d8bc', -15, 4.5, 0, 3, 9, 14); P('gable', 'tile#b8663a', -15, 9, 0, 14, 2, 3, 0, Math.PI / 2, 0);
  },
  // SE corner of Cervantes: small lot and a tan converted-house office under an oak
  cornerOff: (a, b, sd) => {
    const s = mid(a, b), L = b - a; lot(s - L / 4, sd, W1() + .5, W1() + 16, L / 2, .6);
    resLot(s + L / 4, sd, 'cott', {noDrive:true, yard:8, o:{wall:'#d8c8a8', roof:'hip', porch:'part'}});
    lotFrame(s + L / 4 - 6, sd, W1() + 1.4); monument(0, 0, 'OFFICES', '#f2efe4', '#2a3a5a');
  },
  // two-story craftsman houses (white, front gable, dark roofs, brick-pier porches)
  craft2: (a, b, sd) => { let s = a + 3; while (s < b - 7){ const o = STYLE.craft2(); s += o.w / 2 + 1; if (s + o.w / 2 > b) break; resLot(s, sd, 'craft2', {yard:rr(6, 8)}); s += o.w / 2 + rr(4, 6); } },
  // strip center at Strong: parking to the walk, cream block with a red-roofed center bay, palm at the corner
  stripRed: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(46, b - a - 4); lot(s, sd, W1() + .3, W1() + 18, w, .75);
    lotFrame(s, sd, W1() + 18 + 7); shopBlock(-7, 0, w, 14, 4.4, '#ece2cc', {awn:'metal#7a5a3a', signs:['CLEANERS', 'NAILS', 'SUBS', 'VAPE', 'INSURANCE'], board:1, bay:7});
    P('box', '#f2ece0', -7.2, 3, 0, 1.2, 6, 9); P('cone4', 'tile#a8442e', -6.4, 6.9, 0, 6.4, 2.2, 3.4);
    lotFrame(a + 2, sd, W1() + 1.5); island(0, 0, 2.6, 3.4); sabal(a + 2, sd * (W1() + 1.5), C.dmg);
  },
  // big lawn on the SE corner of Strong with an oak grove, a diagonal walk, the 2-story civic building set back
  civic: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(30, b - a - 4); lotFrame(s + 4, sd, W1() + 30 + 8);
    P('box', 'brk#9a4a36', 0, 1.8, 0, 16, 3.6, w); P('box', '#f2efe8', 0, 5.2, 0, 16, 3.2, w); roof('flat', 16, w, 6.8, 0, '', '#f2efe8');
    for (let f = 0; f < 2; f++) for (let i = 0; i < Math.round(w / 3); i++) win(-8, 1.8 + f * 3.4, -w / 2 + (i + .5) * w / Math.round(w / 3), -1, 0, '#f2efe8');
    for (const [z, x, k] of [[-10, 8, 1.3], [-2, 16, 1.2], [6, 10, 1.4], [12, 22, 1.1], [-14, 22, 1]]) liveOak(s + z, sd * (W1() + x), k, .3, C.dmg);
    lotFrame(a + 2, sd, 0); P('box', '#c9c6bd', W1() + 6, .12, 5, 1.4, .04, 15.6, 0, Math.atan2(12, 10), 0);
    lotFrame(a + 3, sd, C.E.walk0 - .8); P('cyl', '#c83020', 0, .35, 0, .14, .7, .14); P('sph', '#c83020', 0, .72, 0, .16, .12, .16);
  },
  // west side Strong-De Soto: a lot and low strip near the corner, then two white bungalow offices
  lotOffices: (a, b, sd) => {
    const s = mid(a, b), L = b - a; lot(a + L * .3, sd, W1() + .5, W1() + 22, L * .55, .7);
    lotFrame(a + L * .3, sd, W1() + 30); shopBlock(-7, 0, L * .5, 14, 3.6, '#ece6d8', {awn:'#8a6a4a', signs:['DENTAL', 'REALTY', 'STUDIO']}); P('gable', 'shing#6a5a4a', -1, 3.6, 0, 14, 1.4, L * .5);
    let z = a + L * .6 + 5; for (const wall of ['#f4f2ec', '#e8ecea']){ if (z > b - 5) break; resLot(z, sd, 'bung', {noDrive:true, yard:6, o:{wall, rc:'shing#5a5e62', porch:'full', board:false}}); lotFrame(z - 5, sd, W1() + 1.2); P('box', '#6a6e72', 0, .8, 0, .1, 1.6, .1); P('box', sign(pickA(['LAW', 'CPA', 'TITLE CO']), '#f4f2ec', '#2a3a5a'), 0, 1.6, 0, .05, .5, 1.6); z += 13; }
  },
  // east side Strong-De Soto: long two-story red brick office set far back, a huge live oak on the lawn, the white "900" sign
  brickoff2: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(64, b - a - 4); lotFrame(s, sd, W1() + 28 + 8);
    shopBlock(-8, 0, w, 16, 7, 'brk#8e3e2c', {glass:false, cap:'#d8ccb8'});
    for (let f = 0; f < 2; f++) for (let i = 0; i < Math.floor(w / 2.4); i++) win(-8, 1.8 + f * 3.4, -w / 2 + 1.2 + i * 2.4, -1, 0, '#efe8da', .9, 1.5);
    P('box', '#f2efe8', -8.6, 3.5, 0, 1.2, 7, 5); P('box', 'glass', -9.25, 1.6, 0, .05, 2.6, 2.4);
    lotFrame(s, sd, W1() + 18); for (let z = -w / 2; z < w / 2; z += 1.4) shrub(0, 0, z, .5);
    liveOak(s - 4, sd * (W1() + 9), 1.9, .9, C.dmg);
    lotFrame(a + 6, sd, W1() + 1.2); P('box', '#f2f2ee', 0, .9, 0, .5, 1.8, 1.2); P('box', sign('900', '#f2f2ee', '#2a2a2a', 'bold 30px Arial, sans-serif'), -.26, 1.2, 0, .02, .6, 1.1);
  },
  // west side De Soto-Gonzalez: a big open parking lot, a little beige stucco office at the corner, a long low office strip at the back
  desotoW: (a, b, sd) => {
    const s = mid(a, b), L = b - a; lot(s, sd, W1() + .3, W1() + 42, L, .25);
    lotFrame(a + 7, sd, W1() + 8 + 6); P('box', '#e4d6bc', 0, 1.8, 0, 12, 3.6, 10); roof('flat', 12, 10, 3.6, 0, '', '#e4d6bc'); for (const z of [-2.2, 2.2]) win(-6, 1.8, z, -1, 0, '#2a2a2a', 1.4, 1); P('box', '#8a3a2a', -7.5, .5, -3, 1.2, 1, 2);
    lotFrame(s, sd, W1() + 42 + 6); shopBlock(-6, 0, L - 2, 12, 3.4, 'brk#a85a40', {awn:'#6a4a32', signs:['MEDICAL', 'COUNSELING', 'TITLE']});
  },
  // the castellated stone school on the east side, with its parking bays, iron fence, lawn and grand stair
  castle: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(72, b - a - 4), D = 22, x0 = -D / 2, wall = 'stone#d6c49a', trim = 'stone#c8b48a';
    lot(s, sd, W1() + .2, W1() + 9, w * .8, .4); lotFrame(s, sd, W1() + 4.5); for (const z of [-w * .25, 0, w * .25]) P('box', '#6f9446', 0, .14, z, 6, .14, 1.6);
    lotFrame(s, sd, W1() + 26 + D / 2);
    P('box', wall, 0, 8, 0, D, 16, w);
    for (const z of [-w / 2 + 4, 0, w / 2 - 4]){ P('box', trim, x0 - 1.2, 8.8, z, 2.4, 17.6, z ? 8 : 12); for (let k = -3; k <= 3; k++) P('box', trim, x0 - 2.2, 18.1, z + k * (z ? .95 : 1.5), .5, 1, .6); }
    for (let z = -w / 2 + .5; z <= w / 2; z += 1.3) P('box', wall, x0 + .2, 16.5, z, .5, 1, .65);
    for (let f = 0; f < 4; f++){
      for (let i = 0; i < Math.floor(w / 2.4); i++){ const z = -w / 2 + 1.2 + i * 2.4; if (Math.abs(z) < 6.5 || Math.abs(Math.abs(z) - (w / 2 - 4)) < 4.5) continue; win(x0, 2 + f * 3.8, z, -1, 0, '#efe6d0', .8, 2, C.dmg && f === 0 && rng() < .25 ? 3 : -1); }
      for (const z of [-w / 2 + 4, w / 2 - 4]) for (const k of [-1.6, 0, 1.6]) win(x0 - 2.4, 2 + f * 3.8, z + k, -1, 0, '#efe6d0', .8, 2);
      for (const k of [-3.6, -1.2, 1.2, 3.6]) if (f || Math.abs(k) > 2) win(x0 - 2.4, 2 + f * 3.8, k, -1, 0, '#efe6d0', .9, 2.2);
    }
    P('box', '#3a2a22', x0 - 2.45, 2.2, 0, .05, 3.2, 2.2); P('cyl', trim, x0 - 2.45, 3.8, 0, 1.3, .1, 1.3, 0, 0, Math.PI / 2);
    for (let k = 0; k < 7; k++) P('box', 'stone#c4b08a', x0 - 2.6 - k * .55, .15 + k * .22, 0, .55, .3 + k * .44, 9 - k * .4);
    P('box', 'stone#b8a480', x0 - 7.5, .8, 0, 1.2, 1.6, 2.4);
    lotFrame(s, sd, W1() + 10); P('box', 'stone#9a8c74', 0, .3, 0, .5, .6, w * .9); fenceRun('iron', 0, -w * .45, -2.5, 1.7); fenceRun('iron', 0, 2.5, w * .45, 1.7);
    lotFrame(s + 10, sd, W1() + 14); P('cyl', '#c8ccd0', 0, 6, 0, .07, 12, .07); P('box', C.dmg ? '#9a3030' : '#b83030', 0, 11, -.7, .02, .9, 1.4, 0, 0, C.dmg ? .3 : 0);
    liveOak(a + 4, sd * (W1() + 5), 1.5, .5, C.dmg);
  },
  // the park lawn west of 12th between Gonzalez and Brainerd: scattered live oaks and crape myrtles, a curbside ADA bay
  parkG: (a, b, sd) => {
    for (let s = a + 3; s < b - 2; s += rr(5, 9)){ const x = sd * rr(W1() + 4, W1() + 45); if (rng() < .55) liveOak(s, x, rr(.75, 1.05), .1, C.dmg * .6); else crape(s, x, C.dmg); }
    const z = a + 8; quad(z, sd * C.rh, sd * C.E.walk0, -5, 5, .105, texMat('asph'), 6); lotFrame(z, sd, 0);
    for (let k = -4; k < 0; k += .8) P('box', '#e8e6dc', C.rh + 1.1, .11, k, 2, .01, .12, 0, .7, 0); P('box', '#2a5ad8', C.rh + 1.1, .11, 2, 1, .01, 1);
    P('box', '#9ea2a6', C.E.walk0 + .3, 1, 2, .06, 2, .06); P('box', '#2a5ad8', C.E.walk0 + .3, 1.9, 2, .04, .45, .35);
  },
  // red brick bungalow with a hip roof and a sabal palm on the NW corner of Brainerd
  brickbung: (a, b, sd) => { const s = a + 9; resLot(s, sd, 'cott', {noDrive:true, yard:9, o:{w:11, d:11, wall:'brk#94483a', mat:'', roof:'hip', rise:2, rc:'shing#4e5258', porch:'part', raise:.6}}); sabal(s + 8, sd * (W1() + 4), C.dmg); for (let t = s + 12; t < b - 3; t += rr(8, 12)) crape(t, sd * rr(W1() + 5, W1() + 20), C.dmg); },
  // blue craftsman cottage shop, then white bungalows
  cottBlue: (a, b, sd) => { let s = a + 6; resLot(s, sd, 'bung', {noDrive:true, yard:7, o:{w:9, wall:'#4f82c0', porch:'full', rc:'shing#5a5e62'}}); lotFrame(s - 6, sd, W1() + 1); P('box', '#6a6e72', 0, .9, 0, .08, 1.8, .08); P('box', sign('BOUTIQUE', '#f4f2ec', '#2a4a8a'), 0, 1.8, 0, .05, .5, 1.6); s += 14; while (s < b - 6){ resLot(s, sd, 'bung', {o:{wall:'#f4f2ec', rc:'shing#5a5e62'}}); s += 13; } },
  // small white stucco cottage with a gravel drive, then the 3-story tan apartment block end-on to the street
  aptsBig: (a, b, sd) => {
    resLot(a + 6, sd, 'cott', {noDrive:true, yard:6, o:{wall:'#f2efe8', mat:'', roof:'front', porch:'part'}});
    lotFrame(a + 13, sd, 0); quad(a + 13, sd * C.rh, sd * (W1() + 16), -1.6, 1.6, .087, texMat('sand', '#c8c2b4'), 3);
    const z = Math.min(b - 9, a + 24); lotFrame(z, sd, W1() + 6 + 20); P('box', '#d8c8a4', 0, 4.6, 0, 40, 9.2, 14); roof('flat', 40, 14, 9.2, 0, '', '#d8c8a4');
    for (let f = 0; f < 3; f++){ win(-20, 1.6 + f * 3, -3, -1, 0, '#efe8d8', .8, 1.2); for (let i = 0; i < 9; i++) win(-17 + i * 4, 1.6 + f * 3, 7, 0, 1, '#efe8d8'); }
    lotFrame(z + 10, sd, 0); quad(z + 10, sd * C.rh, sd * (W1() + 30), -3, 3, .087, texMat('asph'), 6); shrub(W1() + 3, 0, -4, 1.2);
  },
  // colorful bungalows north of Lloyd (yellow, teal, white) with white picket fences
  bungcolor: (a, b, sd) => { let s = a + 5, i = 0; const cols = ['#ead27a', '#5ab4c4', '#f4f2ec', '#e8d070', '#7ab8c8']; while (s < b - 6){ resLot(s, sd, i % 2 ? 'bung' : 'cott', {fence:rng() < .6 ? 'picket' : '', o:{wall:cols[i % cols.length], porch:'full'}}); s += 12.5; i++; } },
  // N.B. Cook Elementary: 2-story brick with tan stucco bands and a stepped center pavilion, front lot behind a clipped hedge, buses
  school: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(86, b - a - 6), x0 = -9, brick = 'brk#a2603e', tan = '#dcc8a4';
    lot(s + 4, sd, W1() + 2, W1() + 24, w * .8, .75);
    lotFrame(s, sd, W1() + 26 + 9);
    P('box', brick, 0, 4, 0, 18, 8, w); P('box', tan, 0, 8.3, 0, 18.1, .6, w + .1); P('box', tan, 0, 3.6, 0, 18.1, .4, w + .1); roof('hip', 18, w, 8.6, 1.4, 'metal#5a6068', tan, .4);
    for (let f = 0; f < 2; f++) for (let i = 0; i < Math.floor(w / 3.2); i++){ const z = -w / 2 + 1.6 + i * 3.2; if (Math.abs(z) < 6) continue; win(x0, 1.9 + f * 4, z, -1, 0, '#e8e2d4', 2, 1.4); }
    P('box', tan, x0 - 1.5, 5, 0, 3, 10, 11); P('box', tan, x0 - 1.5, 10.6, 0, 3, 1.2, 7); P('box', tan, x0 - 1.5, 11.6, 0, 3, .8, 3.4);
    win(x0 - 3, 7.2, 0, -1, 0, '#f2efe4', 2.4, 2.4); P('cyl', '#f2efe4', x0 - 3.05, 8.4, 0, 1.25, .06, 1.25, 0, 0, Math.PI / 2); P('box', 'glass', x0 - 3.05, 1.6, 0, .05, 2.6, 4);
    P('box', sign('N.B. COOK ELEMENTARY', tan, '#1f3d6e', 'bold 16px Arial, sans-serif'), x0 - 3.06, 4.2, 0, .03, .7, 7);
    lotFrame(s, sd, W1() + 7); P('cyl', '#c8ccd0', 0, 5, -9, .07, 10, .07); P('box', '#2a4a8a', 0, 9.3, -9.7, .02, .9, 1.4);
    lotFrame(s, sd, W1() + 20); for (let k = 0; k < 4; k++){ const z = -w * .35 + k * 11.5; P('box', '#e8b020', 0, 1.6, z, 2.5, 2.6, 10.5); P('box', 'glass', -1.27, 2.1, z, .04, .8, 9); P('box', 'glass', 1.27, 2.1, z, .04, .8, 9); P('box', '#1a1a1a', 0, .4, z, 2.52, .3, 10.6); P('box', sign('SCHOOL BUS', '#e8b020', '#1a1a1a', 'bold 20px Arial, sans-serif'), -1.28, 2.75, z, .02, .3, 3); for (const zz of [-3.4, 3.4]) for (const xx of [-1.1, 1.1]) P('cyl', '#1a1a1a', xx, .5, z + zz, .5, .3, .5, 0, 0, Math.PI / 2); }
    lotFrame(s, sd, W1() + 1); hedge(0, -w / 2 + 6, w / 2 - 2, 1, 1.2); for (let z = -w / 2 + 10; z < w / 2; z += 16){ lotFrame(s + z, sd, W1() + 2.4); P('cyl', '#9ea2a6', 0, 2.4, 0, .06, 4.8, .06); P('cyl', '#e8e8e4', 0, 4.9, 0, .45, .14, .45); }
    // curved bus loop at the Lloyd corner
    quad(a + 5, sd * C.rh, sd * (W1() + 4), -3, 3, .086, texMat('asph'), 6); lotFrame(a + 5, sd, W1() + 6); P('box', '#9ea2a6', 0, 1.2, 0, .08, 2.4, .08); P('box', sign('BUS ENTRANCE', '#f2f2f2', '#1a1a1a', 'bold 18px Arial, sans-serif'), 0, 2.3, 0, .04, .45, 1.8);
  },
  // Lee St: yards thick with saw palmettos, sabal palms and oaks; the house hidden behind
  palmyard: (a, b, sd) => { for (let s = a + 1; s < b - 1; s += rr(1.8, 3.2)){ const x = sd * rr(W1() + 1, W1() + 14); if (rng() < .5) palmetto(s, x); else if (rng() < .4) sabal(s, x, C.dmg); else { fr(s, x); shrub(0, 0, 0, rr(.9, 1.5)); } } resLot(mid(a, b), sd, 'cott', {yard:16, noDrive:true}); },
  // east of Lee: an open wooded lot with moss-hung cedars and oaks, school parking beyond
  cedarlot: (a, b, sd) => { for (let s = a + 3; s < b - 2; s += rr(4, 7)){ const x = sd * rr(W1() + 3, W1() + 24); if (rng() < .6){ fr(s, x); const h = rr(6, 9); seg('#4a3e34', 0, 0, 0, 0, h * .5, 0, .25, .2); for (let k = 0; k < 4; k++){ const r = rr(1.2, 1.8) * (1 - k * .15); P('blob', pickA(['#2f4628', '#35502c']), rr(-.3, .3), h * .35 + k * h * .18, rr(-.3, .3), r, r * .9, r); P('cone', '#9aa292', rr(-1, 1), h * .3 + k * h * .18, rr(-1, 1), .12, rr(1, 2), .12, Math.PI); } } else liveOak(s, x, rr(.8, 1.1), .2, C.dmg); } lot(mid(a, b), sd, W1() + 30, W1() + 60, b - a - 4, .5); },
  // brick and siding cottages with gabled porches behind hedges
  cottHedge: (a, b, sd) => { let s = a + 5; while (s < b - 6){ resLot(s, sd, 'cott', {o:{porch:'part', roof:'front'}}); lotFrame(s, sd, W1() + 1.2); hedge(0, -4.5, 3, .9, .8); s += 12; } },
  // overgrown lot with sabal palms; an older brick bungalow set back behind it
  overgrown: (a, b, sd) => { for (let s = a + 1; s < b - 1; s += rr(2.5, 4)){ const x = sd * rr(W1() + 1, W1() + 12); if (rng() < .35) sabal(s, x, C.dmg); else if (rng() < .5) palmetto(s, x); else { fr(s, x); shrub(0, 0, 0, rr(.8, 1.4)); } } resLot(mid(a, b), sd, 'cott', {yard:18, noDrive:true, o:{wall:'brk#8a4a3a', mat:''}}); },
};
// saw palmetto clump: fan fronds close to the ground
export function palmetto(s, x){ fr(s, x, 0, rng() * 6); const n = 7 + (rng() * 4 | 0); for (let i = 0; i < n; i++){ const a = i / n * 6.283 + rr(-.2, .2), t = rr(.4, .9); P('cone', pickA(['#4f6e3a', '#5a7a40', '#46663a', '#7a7a48']), Math.cos(a) * .6, .6 + rr(0, .4), Math.sin(a) * .6, .55, 1.4, .1, Math.PI / 2 - t, Math.PI / 2 - a, 0); } }
