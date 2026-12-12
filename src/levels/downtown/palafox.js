// Palafox St from Wright St to Main St, front by front from Adam's photos (Adam, after the first playtest: "go back and
// revisit the source pictures and try to render the buildings as closely as you can"). Each side is a table of
// [from stop, to stop, builder, options] read off the left90 / left45 / right90 / right45 shots of
// palafox_bayfront_17th_streetview_part1 to 3; the builders draw in the FRONT frame of fronts.js (street toward local
// -x, the front along z, the building from x 0 to its depth). Every name on a sign is made up or generic.
//
// Right side (west), Wright to Garden: the cream mission-style day school and its arcade behind a wall and an iron
// fence, the glass office, the blue glass bank at Gregory, parking lots under crape myrtles, a row of one-story shops
// with green metal awnings, the Gothic church at Chase with its copper spire, the rectory, the limestone federal
// courthouse and its plaza. Left side: across the median and the northbound lanes, low shops, lots, the brick hotel at
// Chase and a row of two-story restaurants.
// Garden to Main, right: the tall tan office on the corner, the long three-story block with big arched windows, the
// beige two-story with striped awnings, empty shops with posters at Romana, the teal-trimmed corner block, the flag
// court, modern infill, the red brick corner at Intendencia under its canopy, the columned stone bank, the white
// Second Empire courthouse on its lawn with the clock kiosk at Government, then the cast-iron galleries and arcades
// down to Main. Left: the music hall with its marquee, the brick beer hall, the iron-gallery rows, the old bank on
// the Romana corner, more galleries, the brick corner at Intendencia, the pizza place under a green metal awning, the
// long canopied brick row, the pink terra-cotta tower at Government, the park, and the galleries at Main.
import { rng, pickA } from '../../rng.js';
import { P } from '../12th-avenue/kit.js';
import { sign } from '../12th-avenue/buildings.js';
import { crape, liveOak } from '../12th-avenue/flora.js';
import { sAt, crossings } from './route.js';
import { vstrip } from './street.js';
import { frontS, stack, opening, awning, shop, tower, civic } from './fronts.js';
import { board, asph } from './streets.js';
import { missionGeo, mission } from './blocks.js';

// ---------------------------------------------------------------- small parts (FRONT frame)
// A run of alpha railing panels along z (lace, iron) at x, from z0 to z1, h tall from y0.
function railZ(mat, x, y0, z0, z1, h = 1){ const L = Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 1.5)), d = L / n; for (let i = 0; i < n; i++) P('box', mat, x, y0 + h / 2, Math.min(z0, z1) + (i + .5) * d, .03, h, d); }
function railX(mat, z, y0, x0, x1, h = 1){ const L = Math.abs(x1 - x0), n = Math.max(1, Math.round(L / 1.5)), d = L / n; for (let i = 0; i < n; i++) P('box', mat, Math.min(x0, x1) + (i + .5) * d, y0 + h / 2, z, d, h, .03); }
// Plate-glass shop fronts across w: piers, glass, a transom over a bar, kick plates, a door every other bay.
function shopFront(w, fh, o = {}){
  const bays = o.bays || Math.max(1, Math.round(w / 3.6)), bw = w / bays, pier = o.pier || '#e6dfcc', frame = o.frame || '#26221e';
  for (let i = 0; i <= bays; i++) P('box', pier, -.08, fh / 2, -w / 2 + i * bw, .18, fh, .34);
  for (let i = 0; i < bays; i++){
    const z = -w / 2 + (i + .5) * bw;
    P('box', o.glass || 'glass', -.04, .55 + (fh - 1.55) / 2, z, .05, fh - 1.55, bw - .5); P('box', frame, -.06, fh - .98, z, .07, .07, bw - .42);
    P('box', 'glass', -.04, fh - .62, z, .05, .5, bw - .5); P('box', o.kick || '#3a302a', -.06, .27, z, .07, .54, bw - .42);
    if (i % 2 === (o.doorOdd ? 1 : 0)){ P('box', o.door || '#2a2420', -.02, 1.3, z + bw * .22, .07, 2.6, 1.0); P('box', '#c8b070', -.05, 1.25, z + bw * .22 + .38, .03, .3, .03); }
  }
  P('box', o.band || pier, -.1, fh - .06, 0, .15, .28, w);
}
// Upper windows on a floor: n across w at sill height y.
function row(w, y, n, ww, wh, o = {}){ for (let i = 0; i < n; i++) opening(y, -w / 2 + (i + .5) * w / n, ww, wh, {trim:o.trim || '#f2ece0', arch:o.arch, lintel:o.lintel, mullion:o.mullion, shutter:o.shutter, fill:o.fill}); }
// Cornice and parapet over a wall H tall: a molded band, brackets, the parapet and its coping.
function cornice(w, d, H, mat, trim, o = {}){
  const ph = o.ph ?? .9;
  P('box', mat, d / 2, H + ph / 2, 0, d, ph, w); P('box', trim, -.22, H + .05, 0, .46, .3, w + .3); P('box', trim, -.08, H + ph - .02, 0, .2, .14, w + .1);
  if (o.brackets !== false) for (let z = -w / 2 + .5; z <= w / 2 - .4; z += 1.2) P('box', trim, -.14, H - .3, z, .24, .34, .15);
}
// A sign board on the wall face at height y.
const wallSign = (text, y, z, bg, fg, len, font = 'bold 24px Georgia, serif', h = .62, w = 99) => P('box', sign(text, bg, fg, font), -.12, y, z, .05, h, Math.min(w - .8, len ?? Math.min(9, text.length * .42 + 1.4)));
// Patio umbrellas, tables and chairs on the walk in front (x from -1 to -3), from z0 to z1.
function patio(z0, z1, col, o = {}){
  for (let z = z0 + 1.2; z < z1 - .8; z += o.every || 2.6){
    const x = -(o.x || 2.1);
    P('cyl', '#3a3a3a', x, .37, z, .04, .74, .04); P('cyl', o.table || '#2a2a2c', x, .75, z, .38, .04, .38);
    for (const dz of [-.6, .6]) P('box', o.chair || '#2a2a2c', x, .45, z + dz, .4, .9, .4);
    if (col){ P('cyl', '#e8e4d8', x, 1.3, z, .03, 2.6, .03); P('cone', col, x, 2.5, z, 1.25, .5, 1.25); }
  }
}
// A flat steel canopy over the walk, out gx from the wall at height y, hung on rods or on posts at the curb.
function canopy(w, y, gx, col, o = {}){
  P('box', col, -gx / 2, y, 0, gx, .16, w); P('box', col, -gx + .04, y - .14, 0, .08, .3, w);
  if (o.posts){ const n = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i <= n; i++) P('cyl', o.postCol || col, -gx + .2, y / 2, -w / 2 + .2 + i * (w - .4) / n, .07, y, .07); }
  else for (let z = -w / 2 + .6; z < w / 2; z += 3) P('box', '#2a2a2a', -gx * .55, y + .7, z, .04, 1.5, .04, 0, 0, -.9);
}
// Standing-seam metal awning along the front, sloping out over the walk.
function metalAwn(w, y, col, out = 1.8){ P('box', 'seam' + col, -out / 2, y, 0, out, .06, w, 0, 0, .35); P('box', col, -out + .04, y - .33, 0, .05, .14, w); }
// A cast-iron gallery over the walk: slim posts at the curb with lace brackets, a deck at each upper floor with a lace
// rail and a fringe under it, and a light roof on top (gx: out to the curb).
function gallery(w, fh, uh, floors, o = {}){
  const gx = o.gx || 3.3, iron = o.iron || '#1e2022', n = Math.max(2, Math.round(w / 3.1)), top = fh + uh * (floors - 1) + uh * .92, lace = 'lace' + iron;
  for (let i = 0; i <= n; i++){
    const z = -w / 2 + .2 + i * (w - .4) / n; P('cyl', iron, -gx + .12, top / 2, z, .055, top, .055); P('box', iron, -gx + .12, .12, z, .16, .24, .16);
    for (let f = 0; f < floors; f++){ const y = fh + f * uh; for (const dz of [-.35, .35]) if (Math.abs(z + dz) < w / 2) P('box', iron, -gx + .12, y - .35, z + dz, .03, .45, .35, Math.sign(dz) * .7, 0, 0); }
  }
  for (let f = 0; f < floors; f++){
    const y = fh + f * uh;
    P('box', o.deck || '#4a423a', -gx / 2, y, 0, gx, .16, w); P('box', 'fringe' + iron, -gx + .12, y - .2, 0, .02, .26, w - .1);
    railZ(lace, -gx + .12, y + .08, -w / 2 + .1, w / 2 - .1, 1.0); for (const zz of [-1, 1]) railX(lace, zz * (w / 2 - .04), y + .08, -gx + .12, -.1, 1.0);
    P('box', iron, -gx + .12, y + 1.12, 0, .08, .07, w);
  }
  P('box', o.roof || '#4e5256', -gx / 2 + .05, top + .08, 0, gx + .3, .1, w + .1, 0, 0, .05); P('box', iron, -gx + .12, top - .05, 0, .07, .16, w);
}
// Upper-floor balconies on brackets at each window (no posts to the walk).
function balconies(w, y, n, iron, out = .9){ const bw = w / n; for (let i = 0; i < n; i++){ const z = -w / 2 + (i + .5) * bw; P('box', '#5a524a', -out / 2, y, z, out, .12, bw * .7); railZ('lace' + iron, -out + .04, y + .06, z - bw * .35, z + bw * .35, .9); for (const dz of [-.35, .35]) P('box', iron, -.3, y - .3, z + dz * bw * .8, .5, .05, .05, 0, 0, .6); } }
const flag = (x, z, h, cols, ry = 0) => { P('cyl', '#d8dade', x, h / 2, z, .05, h, .05); P('sph', '#d8b84a', x, h + .08, z, .08, .08, .08); cols.forEach((c, i) => P('box', c, x, h - .4 - i * .2, z - .8, .02, .2, 1.5, 0, ry, 0)); };

// ---------------------------------------------------------------- the fronts
const B = {
  // The cream mission-style day school: stucco walls, a curved gable at the middle with lower shoulders, small paired
  // windows, a round-headed door. Set back behind its wall and fence (o.back).
  mission(w, o){
    const d = o.d || 22, H = o.h || 10.6, wall = 'stucco#ece2c8', trim = '#e0d4b4';
    stack(wall, d / 2, 0, 0, d, H, w, 3.5); P('box', trim, -.12, H, 0, .3, .3, w + .2); missionGeo();
    mission(wall, -.1, H - .4, 0, w * .46, 4.2, .45); for (const zz of [-1, 1]) mission(wall, -.1, H - .4, zz * w * .33, w * .26, 2.0, .45);
    P('box', '#c8b890', -.3, H + 3.1, 0, .2, .7, .7);                              // the plaque in the gable
    for (let f = 0; f < (o.fl || 3); f++) for (let i = 0; i < 5; i++){ const z = -w / 2 + (i + .5) * w / 5; if (f === 0 && i === 2) continue; opening(1 + f * 3.4, z, .9, 1.6, {trim:'#d8ccae', lintel:false}); }
    opening(.1, 0, 1.6, 2.6, {arch:true, fill:'#4a3424', trim:'#d8ccae', mullion:false});
  },
  // the low cream wall with the black iron fence on it, along the walk (o.x: how far back from the frontage)
  fence(w){ P('box', 'stucco#e8dcc0', 0, .45, 0, .4, .9, w); P('box', '#d8ccae', 0, .93, 0, .5, .08, w + .1); railZ('iron', 0, .95, -w / 2, w / 2, 1.3); for (let z = -w / 2; z <= w / 2 + .01; z += 3.2) P('box', 'stucco#e8dcc0', 0, 1.1, z, .55, 2.2, .55); },
  // the arcade in the school yard: round arches on square piers under a red tile roof, the play things behind it
  loggia(w){
    const n = 6, bw = w / n, d = 3.2, h = 3.4;
    for (let i = 0; i <= n; i++) P('box', 'stucco#ece2c8', 0, h / 2, -w / 2 + i * bw, .7, h, .7);
    for (let i = 0; i < n; i++){ const z = -w / 2 + (i + .5) * bw; P('box', 'stucco#ece2c8', 0, h + .55, z, .7, 1.1, bw); P('cyl', '#3a3430', -.36, h - .3, z, bw / 2 - .4, .04, bw / 2 - .4, 0, 0, Math.PI / 2); }
    P('box', 'btile#b8583a', d / 2 - .3, h + 1.3, 0, d + .4, .14, w + .5, 0, 0, -.28); P('box', 'stucco#ece2c8', d, h / 2 + .5, 0, .3, h + 1, w);
    for (const [z, c] of [[-w * .3, '#e83a3a'], [-w * .05, '#2a8ae8'], [w * .2, '#f2c21a']]){ P('box', c, d + 4, 1.4, z, 2, .2, 2); for (const dz of [-.9, .9]) P('cyl', '#6a6a6a', d + 4, .7, z + dz, .05, 1.4, .05); P('box', '#3ab86a', d + 4.8, .7, z, 1.4, .1, .6, 0, 0, .5); }
  },
  // the glass office: a white base with a canopy and a sign, the upper floor a box of blue-green glass in mullions
  glassOffice(w, o){
    const d = 16; stack('smooth#eeece6', d / 2, 0, 0, d, 4, w, 4); shopFront(w * .6, 3.6, {pier:'#e8e8e4', frame:'#3a3e42'});
    P('box', 'glass#8ab4c8', d / 2 - .4, 4 + 2.4, 0, d - .4, 4.8, w + .4); for (let z = -w / 2; z <= w / 2 + .01; z += 1.6) P('box', '#4a5258', -.62, 6.4, z, .1, 4.8, .1); for (const y of [4.1, 6.4, 8.7]) P('box', '#4a5258', -.62, y, 0, .1, .1, w + .4);
    P('box', '#5a4a3a', d / 2, 9, 0, d + .2, .5, w + .6); P('box', '#f2f2ee', -1.2, 3.7, -w * .25, 2.4, .14, 4); wallSign('OFFICES', 3.05, w * .2, '#1e5aa8', '#ffffff', 3.6, 'bold 24px Arial, sans-serif', .5);
  },
  // the blue glass bank on the Gregory corner: a tall framed panel of blue glass over a white base
  blueBank(w){
    const d = 14; stack('smooth#f2f2ee', d / 2, 0, 0, d, 7.6, w, 3.8); shopFront(w * .7, 3.4, {pier:'#f2f2ee', frame:'#3a3e42'});
    P('box', 'glass#3a7ae8', -.3, 6, -w * .15, .5, 8, w * .62); for (let z = -w * .46; z <= w * .16; z += 1.4) P('box', '#f4f4f0', -.6, 6, z, .14, 8, .12); for (const y of [2.2, 4.8, 7.4, 10]) P('box', '#f4f4f0', -.6, y, -w * .15, .14, .12, w * .62);
    P('box', '#f4f4f0', -1, 10.3, -w * .15, 2, .2, w * .66); P('box', sign('BANK', '#1e4ab8', '#ffffff', 'bold 28px Arial, sans-serif'), -.6, 4.3, w * .3, .05, .7, 2.6);
  },
  // a surface lot along the walk: asphalt, stall lines, cars, crape myrtles in a hedge strip at the walk
  lot(w, o){
    for (let z = -w / 2 + 1.4; z < w / 2 - 1; z += 2.7){ P('box', '#e8e6dc', 9.5, .135, z - 1.35, 5.2, .012, .1); if (rng() < (o.fill ?? .7)) P(pickA(['sedan', 'suv', 'pickup', 'hatch']), pickA(['#2a2c30', '#e8e8e4', '#8a8e94', '#6a1e22', '#1e2a4a', '#c8c8cc']), 9.5, .14, z, 1, 1, 1, 0, rng() < .5 ? -Math.PI / 2 : Math.PI / 2, 0); }
    P('box', '#3a5a2c', 1, .4, 0, 1.2, .8, w - 2);
  },
  // a row of one-story shops: o.metal (green standing-seam awning), o.canopy (flat corrugated metal), o.awn (fabric)
  one(w, o){
    const d = o.d || 16, H = o.h || 5.2, mat = o.mat || 'stucco#e0d4b8', trim = o.trim || '#ece4d0';
    stack(mat, d / 2, 0, 0, d, H, w); cornice(w, d, H, mat, trim, {ph:.7, brackets:false}); shopFront(w, 3.8, {pier:o.pier || trim, kick:o.kick});
    if (o.metal) metalAwn(w - .4, 3.7, o.metal, 1.6); else if (o.canopy) canopy(w - .4, 3.8, 1.8, o.canopy); else if (o.awn) for (let i = 0, n = Math.max(1, Math.round(w / 3.6)); i < n; i++) awning(3.7, -w / 2 + (i + .5) * w / n, w / n - .3, o.awn, 1.5);
    if (o.posters) P('box', 'posters', -.07, 2, 0, .04, 2.2, w - 1.2);
    if (o.patio !== undefined) patio(-w / 2, w / 2, o.patio, {x:2.2});
    if (o.name) wallSign(o.name, 4.45, 0, o.signBg || mat.replace(/^[a-z]+/, '') || '#e0d4b8', o.signFg || '#2a2a2a', null, undefined, undefined, w);
  },
  // the Gothic church on the Chase St corner: a cream nave whose gable faces Palafox, a steep green copper roof,
  // lancet doors and windows, buttresses, and the bell tower on the corner with pinnacles and an octagonal copper spire
  gothic(w, o){
    const d = 30, nw = w - 5.2, H = 10, wall = 'stucco#ece4cc', trim = '#d8ccb0', cu = '#6a9a86', fz = o.fz;
    const zn = fz * 2.6;                                        // the nave's middle (the tower takes the end toward Chase)
    stack(wall, d / 2, 0, zn, d, H, nw, 3.4); P('gable', cu, d / 2, H, zn, nw + .8, 8.2, d + .6, 0, Math.PI / 2, 0);   // the ridge runs back from the street
    P('gable', wall, -.15, H, zn, nw, 8, .3, 0, Math.PI / 2, 0); P('box', trim, -.3, H + .1, zn, .3, .3, nw + .4);
    const zb = zn - fz * (nw / 2 - .4), zt2 = zn + fz * (nw / 2 - .5);                       // a buttress by the tower; the turret at the far end
    P('box', wall, -.4, H / 2 + 1, zb, .9, H + 2, .9); P('cone4', trim, -.4, H + 2.6, zb, .5, 1.6, .5);
    stack(wall, .3, 0, zt2, 1.6, H + 4.6, 1.6, 3.4); P('box', trim, .3, H + 4.7, zt2, 1.9, .3, 1.9); for (const y of [H - 1.6, H + 2.2]) P('box', 'glass', -.52, y, zt2, .05, 1.3, .45);
    P('cone4', cu, .3, H + 6.9, zt2, 1.25, 4.2, 1.25); P('cyl', '#c8a850', .3, H + 9.3, zt2, .04, .9, .04); P('box', '#c8a850', .3, H + 9.4, zt2, .04, .04, .45);
    // the great door: a pointed arch of stone round twin wooden doors, steps up to it
    P('box', trim, -.22, 2.4, zn, .2, 4.8, 3.6); P('gable', trim, -.22, 4.8, zn, 3.6, 1.8, .2, 0, Math.PI / 2, 0); P('box', '#6a3a26', -.3, 2.1, zn, .12, 4.2, 2.6); P('gable', '#6a3a26', -.3, 4.2, zn, 2.6, 1.3, .12, 0, Math.PI / 2, 0); P('box', '#2a1a12', -.34, 2.1, zn, .05, 4.2, .06);
    for (let i = 0; i < 3; i++) P('box', '#d8d2c4', -1 - i * .4, .1 + i * .2, zn, 1.2, .2, 5 - i * .4);
    for (const zz of [-1, 1]){ P('box', '#4a3020', -.22, 2, zn + zz * 3.2, .1, 3, 1.2); P('gable', '#4a3020', -.22, 3.5, zn + zz * 3.2, 1.2, .8, .1, 0, Math.PI / 2, 0); }
    P('box', 'glass', -.2, 7.6, zn, .1, 2.6, 1.4); P('gable', 'glass', -.2, 8.9, zn, 1.4, 1, .1, 0, Math.PI / 2, 0); P('cyl', 'rose', -.25, 11.6, zn, 1.1, .08, 1.1, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++){ const x = 4 + i * 5; P('box', 'glass', x, 5.2, zn - fz * (nw / 2 + .04), 1.1, 3.6, .06); P('box', wall, x + 2.5, 4, zn - fz * (nw / 2 + .3), .7, 8, .7); }
    // the tower: square, four stages, louvered belfry, pinnacles, the copper spire and its cross
    const zt = -fz * (w / 2 - 2.6), tw = 5.2; stack(wall, tw / 2, 0, zt, tw, 21, tw, 3.5);
    for (const y of [7, 14, 21]) P('box', trim, tw / 2, y, zt, tw + .3, .3, tw + .3);
    for (let i = 0; i < 2; i++){ P('box', '#3a3a3a', -.05, 16.4, zt + (i - .5) * 1.6, .1, 3, .9); P('gable', '#3a3a3a', -.05, 17.9, zt + (i - .5) * 1.6, .9, .6, .1, 0, Math.PI / 2, 0); }
    for (const dz of [-.75, .75]){ P('box', 'glass', -.05, 9.6, zt + dz, .1, 3.2, .7); P('gable', 'glass', -.05, 11.2, zt + dz, .7, .5, .1, 0, Math.PI / 2, 0); }
    for (let i = 0; i < 2; i++) P('box', '#3a3a3a', tw / 2 + (i - .5) * 1.6, 16.4, zt - fz * (tw / 2 + .05), .9, 3, .1);
    for (const [a, b] of [[0, -1], [0, 1], [tw, -1], [tw, 1]]){ P('box', trim, a, 21.9, zt + b * tw / 2, .5, 1.8, .5); P('cone4', cu, a, 23.6, zt + b * tw / 2, .4, 1.8, .4); }
    P('oct', cu, tw / 2, 27.5, zt, 2.6, 11, 2.6); P('cyl', '#c8a850', tw / 2, 33.6, zt, .05, 1.4, .05); P('box', '#c8a850', tw / 2, 33.8, zt, .05, .05, .7);
    // iron rails up the steps and a low iron fence at the walk
    railZ('iron', -2.6, .1, zn - nw / 2, zn - 3.2, 1.0); railZ('iron', -2.6, .1, zn + 3.2, zn + nw / 2, 1.0);
  },
  // the parish house: two floors of cream stucco under a green hip roof, a porch, behind a lawn and an iron fence
  rectory(w){
    const d = 12, H = 7.2, x0 = 6; stack('stucco#ece4cc', x0 + d / 2, 0, 0, d, H, w - 2, 3.6); P('cone4', '#4e7a64', x0 + d / 2, H + 1.2, 0, (d + 1.2) / 1.414, 2.4, (w - .8) / 1.414);
    row(w - 2, 1, 4, 1, 1.8, {trim:'#e0d8c0'}); row(w - 2, 4.6, 4, 1, 1.8, {trim:'#e0d8c0'});
    for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) opening(1 + f * 3.6, -w / 2 + 1 + (i + .5) * (w - 2) / 4, 1, 1.8, {trim:'#e0d8c0'});   // on the front at x0
    P('box', '#e8e0cc', x0 - 1.2, 3.2, 0, 2.4, .2, 4); for (const zz of [-1.8, 1.8]) P('box', '#f2ece0', x0 - 2.2, 1.6, zz, .25, 3.2, .25);
    P('box', '#4a7a3a', x0 / 2, .03, 0, x0 - .6, .06, w - 1); railZ('iron', -.1, 0, -w / 2, w / 2, 1.3); for (const z of [-w * .3, w * .25]) P('blob', '#3a5a2c', 2.4, .6, z, 1.1, .6, 1.4, 0, rng() * 3, 0);
  },
  // the limestone federal courthouse: five floors of plain windows in a grid, a tall glass entrance between square piers
  // in a projecting bay, its name over the door, a raised plaza with planters and bollards (o.entry: z of the door)
  fedCourt(w, o){
    const d = 40, H = 21, stone = 'smooth#e8e0cc', trim = '#f2ecdc', x0 = 4.2, ez = o.entry || 0;
    stack(stone, x0 + d / 2, 0, 0, d, H, w, 3.5); P('box', trim, x0 - .25, H + .1, 0, .5, .5, w + .4); P('box', stone, x0 + d / 2, H + .9, 0, d, 1.2, w);
    for (let f = 0; f < 5; f++) for (let z = -w / 2 + 2; z < w / 2 - 1.5; z += 3.2){ if (Math.abs(z - ez) < 6.5 && f < 3) continue; P('box', '#d8d0bc', x0 - .04, 1.6 + f * 4 + .9, z, .08, 2.2, 1.4); P('box', 'glass#8aa8c8', x0 - .07, 1.6 + f * 4 + .9, z, .05, 1.9, 1.1); }
    // the entrance bay: piers and tall glass, the inscription
    const bx = x0 - 2.4; P('box', stone, bx + 1.2, 5.6, ez, 2.4, 11.2, 12.4); P('box', trim, bx - .1, 11.3, ez, .3, .3, 12.6);
    for (let i = 0; i < 6; i++) P('box', trim, bx - .2, 4.4, ez - 5 + i * 2, .6, 8.8, .9);
    for (let i = 0; i < 5; i++){ P('box', 'glass#7a98b8', bx - .05, 4.2, ez - 4 + i * 2, .06, 8, 1.1); for (const y of [2.4, 5.6]) P('box', '#3a3e42', bx - .08, y, ez - 4 + i * 2, .05, .08, 1.1); }
    P('box', board('court', 'COURTHOUSE', '#e8e0cc', '#8a8274', 'bold 24px Georgia, serif', 256, 32), bx - .06, 9.8, ez, .04, .55, 7);
    // the plaza: a raised slab, steps, planter walls with low hedges, a line of bollards at the walk
    P('box', '#d8d2c4', bx / 2 + .5, .25, 0, x0 + 1, .5, w); for (let i = 0; i < 3; i++) P('box', '#d0cabc', bx - .6 - i * .5, .08 + i * .12, ez, .6, .16 + i * .24, 9);
    for (const zz of [-1, 1]){ P('box', '#d8d2c4', 1.4, .75, ez + zz * 9, 2.6, .5, 8); P('blob', '#3a5a2c', 1.4, 1.1, ez + zz * 9, 1.1, .4, 3.6, 0, rng() * 3, 0); }
    for (let z = -w / 2 + 1; z < w / 2; z += 1.6) P('cyl', '#c8c4ba', -.6, .5, z, .17, 1, .17);
  },
  // the tall office on the Garden corner: a stone base with shop fronts, tan brick floors, a heavy cornice
  cornerTower(w, o){ tower(w, o.d || 22, o.fl || 8, {mat:'brk#b8956a', base:'smooth#d8ccb4', trim:'#e8dcc4', cols:Math.round(w / 2.6)}); patio(-w / 2, w / 2, '#c8282a', {x:2.4, every:3}); },
  // the long three-story block: shops under a dark bronze canopy, big segmental-arched windows (three lights and a
  // grid of transoms) on the second floor, pairs of plain windows on the third, pilasters, a plain cornice
  archBlock(w){
    const d = 24, fh = 4.6, H = 13.2, mat = 'stucco#e4d8c0', trim = '#efe6d2', bays = Math.round(w / 6), bw = w / bays;
    stack(mat, d / 2, 0, 0, d, H, w); cornice(w, d, H, mat, trim, {brackets:false, ph:.7}); shopFront(w, fh - .4, {pier:'#d8ccb4', frame:'#2a241e', bays:bays * 2});
    canopy(w, fh - .2, 1.6, '#3a2e24');
    for (let i = 0; i < bays; i++){
      const z = -w / 2 + (i + .5) * bw, ww = bw - 1.6;
      P('box', mat, -.1, (fh + H) / 2, -w / 2 + i * bw, .2, H - fh, .7);
      P('box', trim, -.03, fh + 2.2, z, .07, 3.2, ww + .3); P('box', 'glass#a8c8b8', -.06, fh + 2.1, z, .06, 2.8, ww); P('cyl', 'glass#a8c8b8', -.06, fh + 3.4, z, ww / 2, .06, .5, 0, 0, Math.PI / 2);
      for (let j = 1; j < 3; j++) P('box', '#f2f0e8', -.08, fh + 2.1, z - ww / 2 + j * ww / 3, .04, 2.8, .07); P('box', '#f2f0e8', -.08, fh + 2.9, z, .04, .06, ww);
      for (let j = 1; j < 6; j++) P('box', '#f2f0e8', -.08, fh + 3.25, z - ww / 2 + j * ww / 6, .04, .6, .05);
      for (const dz of [-.25, .25]) opening(fh + 4.7, z + dz * bw, 1.2, 1.9, {trim, lintel:false});
    }
    P('box', trim, -.08, fh + 4.2, 0, .14, .2, w);
  },
  // a two-story front with o.stripe awnings (striped canvas) or plain awnings, big dark windows upstairs
  two(w, o){
    const d = o.d || 18, fh = o.fh || 4.4, H = o.h || 8.4, mat = o.mat || 'stucco#d8ccb0', trim = o.trim || '#e8dcc4';
    stack(mat, d / 2, 0, 0, d, H, w); cornice(w, d, H, mat, trim, {ph:o.ph ?? .8, brackets:!!o.brackets}); shopFront(w, fh, {pier:o.pier || trim, kick:o.kick, frame:o.frame});
    if (o.stripe) awnRow(w, fh - .5, o.stripe); else if (o.awn) for (let i = 0, n = Math.max(1, Math.round(w / 3.6)); i < n; i++) awning(fh - .5, -w / 2 + (i + .5) * w / n, w / n - .3, o.awn, 1.6);
    else if (o.canopy) canopy(w, fh - .2, o.canopyOut || 2.4, o.canopy, {posts:o.posts});
    else if (o.metal) metalAwn(w - .4, fh - .4, o.metal, 1.7);
    if (o.big) for (let i = 0, n = o.big; i < n; i++){ const z = -w / 2 + (i + .5) * w / n; P('box', trim, -.03, fh + 1.9, z, .07, 2.4, w / n - 1.2); P('box', 'glass#5a6a74', -.06, fh + 1.9, z, .06, 2.1, w / n - 1.5); }
    else row(w, fh + .8, o.n || Math.max(2, Math.round(w / 2.2)), o.ww || 1.05, o.wh || 2, {trim:o.wtrim || trim, arch:o.arch});
    if (o.gallery) gallery(w, fh, H - fh, o.gallery, {iron:o.iron, gx:o.gx});
    if (o.balc) balconies(w, fh + .1, o.n || Math.max(2, Math.round(w / 2.2)), o.balc);
    if (o.hoods) for (let i = 0, n = o.n || Math.max(2, Math.round(w / 2.2)); i < n; i++) P('sph', o.hoods, -.35, fh + 2.9, -w / 2 + (i + .5) * w / n, .7, .55, .6);
    if (o.name) wallSign(o.name, fh + .35, o.signZ || 0, o.signBg || '#2a2420', o.signFg || '#e8d8a8', null, undefined, undefined, w);
    if (o.patio !== undefined) patio(-w / 2, w / 2, o.patio, {x:o.gallery ? 1.5 : 2.2});
  },
  // a three-story front (stucco, brick) with an optional two-story gallery
  three(w, o){
    const d = o.d || 20, fh = o.fh || 4.4, uh = 3.6, H = fh + uh * 2, mat = o.mat || 'stucco#ece4d2', trim = o.trim || '#f2ece0';
    stack(mat, d / 2, 0, 0, d, H, w); cornice(w, d, H, mat, trim, {ph:.9}); shopFront(w, fh, {pier:o.pier || trim, door:o.door, frame:o.frame});
    for (let f = 1; f < 3; f++) row(w, fh + (f - 1) * uh + .7, o.n || Math.max(2, Math.round(w / 2.3)), 1.0, 2.1, {trim:o.wtrim || trim, arch:o.arch && f === 2, shutter:o.shutter});
    if (o.gallery) gallery(w, fh, uh, o.gallery, {iron:o.iron, gx:o.gx});
    if (o.roofRail) railZ('lace' + (o.iron || '#1e2022'), .3, H + .9, -w / 2 + .3, w / 2 - .3, .9);
    if (o.patio !== undefined) patio(-w / 2, w / 2, o.patio, {x:1.4});
    if (o.name) wallSign(o.name, fh + .35, 0, o.signBg || '#2a2420', o.signFg || '#e8d8a8', null, undefined, undefined, w);
  },
  // a red brick two-story corner block: decorative brick bands, arched windows upstairs, a stepped parapet, and a flat
  // metal canopy on posts out over the walk
  brickCorner(w, o){
    const d = 20, fh = 4.4, H = 8.6, mat = 'brk#a8583e', trim = '#c88a6a';
    stack(mat, d / 2, 0, 0, d, H, w); shopFront(w, fh, {pier:'#8a4a34', frame:'#2a2420', kick:'#5a2a1e'});
    row(w, fh + .9, Math.round(w / 2.4), 1.0, 2.1, {trim:'#e8d8c0', arch:true});
    P('box', mat, d / 2, H + .5, 0, d, 1, w); for (let i = -1; i <= 1; i++) P('box', mat, .3, H + 1.3 + (i ? 0 : .5), i * w / 3, .6, i ? .8 : 1.8, w / 3 - .4);
    for (const y of [H - .3, H + .95]) P('box', trim, -.1, y, 0, .2, .18, w + .1);
    canopy(w, fh - .1, o.gx || 3.4, o.canopy || '#2a2a2c', {posts:true, postCol:o.posts || '#2a2a2c'});
    if (o.side) for (let i = 0; i < 4; i++) opening(fh + .9, o.side * (w / 2 + .04), 1, 2.1, {trim:'#e8d8c0', arch:true});
  },
  // a modern infill: dark metal panels, a tall glass bay, a recessed door
  modern(w, o){ const d = 18, H = o.h || 9; stack(o.mat || '#4a4e54', d / 2, 0, 0, d, H, w, 4.5); P('box', 'glass#7a8a98', -.05, H * .42, -w * .12, .06, H * .7, w * .5); for (let z = -w * .37; z <= w * .13; z += 1.3) P('box', '#2a2c30', -.08, H * .42, z, .06, H * .7, .08); P('box', '#2a2c30', -.4, 3.4, w * .32, .8, .2, 2.4); P('box', '#1a1c1e', -.03, 1.5, w * .32, .06, 3, 1.6); if (o.fin) P('box', o.fin, -.5, H + 1.5, w / 2 - .6, .6, H + 3, 1.4); if (o.name) wallSign(o.name, H - 1.2, 0, '#2a2c30', '#f2f2ee', null, 'bold 24px Arial, sans-serif', undefined, w); },
  // the stone bank: a front of tall columns two floors high on a base, an attic over them
  columns(w){ civic(w, 20, 11, {mat:'smooth#ece8dc', cols:Math.max(3, Math.round(w / 2.6)), porch:w - 1.4}); },
  // the white Second Empire courthouse on its lawn (o.x: set back): three pavilions under mansard roofs with dormers,
  // quoins, hooded windows, a two-story portico of paired columns at the middle with a balcony, stone steps
  oldCourt(w, o){
    const x0 = o.x || 9, d = 26, H = 16, stone = 'smooth#f0ece2', trim = '#f8f6f0', slate = '#4a4e56', pv = 9;
    stack(stone, x0 + d / 2, 0, 0, d, H, w - 1, 3.2); P('box', trim, x0 - .25, H + .1, 0, .5, .5, w);
    for (const [z, pw, ph] of [[0, pv, H + .8], [-(w / 2 - 3.6), 7.2, H + .4], [w / 2 - 3.6, 7.2, H + .4]]){
      P('box', stone, x0 - .6, ph / 2, z, 1.2, ph, pw); P('box', trim, x0 - 1.3, ph + .1, z, .4, .5, pw + .4);
      P('cone4', slate, x0 + 2.4, ph + 2.2, z, (pw + 1) / 1.414, 4.4, (pw + 1) / 1.414); for (const dz of [-pw / 4, pw / 4]){ P('box', trim, x0 - .9, ph + 1.4, z + dz, .6, 1.8, 1.1); P('box', 'glass', x0 - 1.22, ph + 1.3, z + dz, .05, 1.2, .6); P('gable', trim, x0 - .9, ph + 2.3, z + dz, .6, .5, 1.3, 0, 0, 0); }
      for (const dz of [-pw / 2, pw / 2]) for (let y = .6; y < ph; y += 1.2) P('box', trim, x0 - 1.22, y, z + dz, .1, .5, (y / 1.2 | 0) % 2 ? .9 : .6);   // quoins
    }
    P('box', slate, x0 + d / 2, H + 1.4, 0, d - 2, 2.6, w - 8);
    for (let f = 0; f < 4; f++) for (let z = -w / 2 + 1.6; z < w / 2 - 1; z += 2.4){ const xf = Math.abs(z) < pv / 2 || Math.abs(Math.abs(z) - (w / 2 - 3.6)) < 3.6 ? x0 - 1.22 : x0 - .04; P('box', trim, xf + .02, 1.6 + f * 3.6 + 1, z, .08, 2.3, 1.3); P('box', 'glass', xf, 1.6 + f * 3.6 + 1, z, .05, 2, 1); P('box', trim, xf - .1, 1.6 + f * 3.6 + 2.3, z, .2, .2, 1.6); }
    // the portico: paired columns two floors high, a balcony on it, the steps
    for (const dz of [-3.4, -2.6, 2.6, 3.4]) P('cyl', trim, x0 - 3.4, 4.2, dz, .3, 8.4, .3); P('box', trim, x0 - 2.3, 8.7, 0, 2.6, .6, 8.2); railZ('rail', x0 - 3.5, 9, -3.8, 3.8, .9);
    for (let i = 0; i < 5; i++) P('box', '#e0dcd2', x0 - 4 - i * .5, .1 + i * .2, 0, 1, .2 + i * .4, 7 - i * .3);
    P('box', '#4a7a3a', (x0 - 4) / 2, .04, -w * .3, x0 - 4.4, .08, w * .35); P('box', '#4a7a3a', (x0 - 4) / 2, .04, w * .3, x0 - 4.4, .08, w * .35);
    for (const z of [-w * .42, -w * .2, w * .2, w * .42]) P('blob', '#36522a', x0 - 1.8, .7, z, 1.2, .7, 1.5, 0, rng() * 3, 0);
    for (const z of [-w * .3, w * .3]){ P('box', '#5a3a6a', 1, 1.8, z, .05, 2.4, .9); P('cyl', '#2a2a2a', 1.05, 1.6, z + .5, .03, 3.2, .03); }   // event banners on lamp arms
  },
  // the green octagonal clock kiosk at the Government St corner
  kiosk(){ const g = '#3a5a4a'; P('cyl', '#d8d2c4', 0, .15, 0, 2.2, .3, 2.2); for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; P('box', g, Math.cos(a) * 1.5, 1.6, Math.sin(a) * 1.5, .16, 2.9, .16); } P('cyl', g, 0, 3.2, 0, 1.75, .35, 1.75); P('cyl', '#e8e4d8', 0, 3.7, 0, 1.3, .7, 1.3); for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2; P('cyl', '#f8f6ee', Math.cos(a) * 1.31, 3.7, Math.sin(a) * 1.31, .3, .04, .3, Math.PI / 2, -a, 0); } P('oct', g, 0, 4.8, 0, 1.9, 1.5, 1.9); P('cyl', '#c8a850', 0, 5.8, 0, .06, .8, .06); P('box', '#2a2a2a', 0, 1, 0, .8, 1.6, .8); },
  // the flag court: a brick wall left from an old building, tall poles with flags
  flags(w){ P('box', 'brk#9a4a34', 6, 3, 0, .6, 6, w); for (let z = -w / 2 + 1.5; z < w / 2; z += 1.6) P('box', '#3a2a22', 5.65, 3.4, z, .06, 1.6, .9); const F = [['#b8282e', '#f4f2ee', '#1c2c64'], ['#f4f2ee', '#c8282e', '#f4f2ee'], ['#1e4a9a', '#f2c21a', '#1e4a9a'], ['#c8282e', '#f2c21a', '#c8282e'], ['#1e5a3a', '#f4f2ee', '#1e5a3a']]; F.forEach((c, i) => flag(1.2 + (i % 2) * .6, -w / 2 + 1 + i * (w - 2) / 4, 9.5 - (i % 2), c)); },
  // the music hall on the Garden corner: four floors of cream stucco, arched windows on the third, a marquee of black
  // letter boards, the tall sign on the corner
  musicHall(w, o){
    const d = 26, fh = 4.8, uh = 3.5, H = fh + uh * 3, mat = 'stucco#e8dcc2', trim = '#f2ead8', fz = o.fz;
    stack(mat, d / 2, 0, 0, d, H, w); cornice(w, d, H, mat, trim, {ph:1.1}); shopFront(w, fh, {pier:'#2a2a2c', frame:'#1a1a1c', glass:'glass#5a6a78', bays:Math.round(w / 3)});
    for (let f = 1; f < 4; f++) row(w, fh + (f - 1) * uh + .6, Math.round(w / 2.4), 1.25, 2.2, {trim, arch:f === 2});
    P('box', '#1e1e20', -1.4, fh + .5, 0, 2.8, .9, w * .75); P('box', 'globe', -2.82, fh + .5, 0, .04, .7, w * .72);
    for (const [y, t] of [[fh + .72, 'TONIGHT  THE TIDE LINES'], [fh + .3, 'SAT  HURRICANE PARTY']]) P('box', board('mq' + y, t, '#f2f0e8', '#1a1a1a', 'bold 22px Arial, sans-serif', 256, 24), -2.86, y, 0, .03, .34, w * .66);
    const zc = fz * (w / 2 - .8); P('box', '#2a2a2c', -.9, fh + 6, zc, .5, 8, 1.6); P('box', board('vsignMH', 'MUSIC HALL', '#2a2a2c', '#f2d27a', 'bold 30px Georgia, serif', 256, 48), -.9, fh + 6, zc - fz * .82, 7.2, 1.2, .04, 0, 0, Math.PI / 2);
  },
  // the brick beer hall: a steel-framed patio roof over picnic tables and a deck upstairs with a rail
  beerHall(w){ const d = 20, H = 8.4; stack('brk#9a4a32', d / 2, 0, 0, d, H, w); cornice(w, d, H, 'brk#9a4a32', '#c8a080', {ph:.7}); shopFront(w, 4.2, {pier:'#6a3a2a', frame:'#2a2420', kick:'#4a2a1e'}); row(w, 5.2, Math.round(w / 2.2), 1.1, 2.2, {trim:'#e8d8c0'});
    canopy(w, 4.3, 3.6, '#3a3a3c', {posts:true}); railZ('iron', -3.5, 4.4, -w / 2 + .2, w / 2 - .2, 1); for (let z = -w / 2 + 1.4; z < w / 2 - 1; z += 2.4){ P('box', '#6a4a2a', -1.8, .76, z, .9, .06, 1.9); for (const dx of [-.7, .7]) P('box', '#6a4a2a', -1.8 + dx, .45, z, .3, .06, 1.9); } },
  // the steel saloon: a dark truss canopy across the walk and a deck on top of it, brick behind
  saloon(w){ const d = 20, H = 7.6; stack('brk#7a3a2a', d / 2, 0, 0, d, H, w); shopFront(w, 4.2, {pier:'#2a2a2c', frame:'#1a1a1c'}); wallSign('SALOON', 4.7, 0, '#1a1a1c', '#e8c870', null, undefined, undefined, w);
    const gx = 3.6; for (let i = 0; i <= 3; i++){ const z = -w / 2 + .3 + i * (w - .6) / 3; P('box', '#2a2c2e', -gx + .2, 2.6, z, .25, 5.2, .25); P('box', '#2a2c2e', -gx / 2, 5.1, z, gx, .25, .2); P('box', '#2a2c2e', -gx / 2, 4.4, z, gx * 1.05, .12, .12, 0, 0, .35); }
    P('box', '#3a3c3e', -gx / 2, 5.3, 0, gx + .2, .16, w); railZ('iron', -gx + .2, 5.4, -w / 2 + .2, w / 2 - .2, 1.1); },
  // the old bank on the Romana corner: a white stone ground floor with big windows and an arched door, tan brick above
  oldBank(w, o){
    const d = 22, fh = 5.4, uh = 3.5, H = fh + uh * 3, fz = o.fz; stack('smooth#f0ece2', d / 2, 0, 0, d, fh, w); stack('brk#c8a072', d / 2, fh, 0, d, H - fh, w); cornice(w, d, H, 'brk#c8a072', '#f0ece2', {ph:1});
    P('box', '#f0ece2', -.15, fh + .2, 0, .35, .5, w + .2); for (let i = 0; i < 2; i++){ const z = -fz * (w / 2 - 2.2 - i * 3.8); P('box', 'glass', -.05, 2.7, z, .06, 3.6, 3); P('box', '#2a2a2a', -.08, 2.7, z, .04, 3.6, .08); }
    const zd = fz * (w / 2 - 2.2); P('box', '#3a3a3a', -.06, 1.7, zd, .06, 3.4, 1.8); P('cyl', '#3a3a3a', -.06, 3.4, zd, .9, .06, .9, 0, 0, Math.PI / 2); P('box', '#f0ece2', -.2, 2.2, zd, .3, 4.4, 2.6);
    for (let f = 1; f < 4; f++) row(w, fh + (f - 1) * uh + .6, Math.round(w / 2.2), 1, 2, {trim:'#f0ece2', lintel:true});
  },
  // the pink tower at Government: salmon stucco shaft of piers with cream terra-cotta trim, arched windows at the top
  pink(w, o){ const d = 22, fl = o.fl || 10; tower(w, d, fl, {mat:'stucco#e09a84', base:'smooth#ecdccc', trim:'#f2e2c8', cols:Math.round(w / 2.4), arch:true}); for (let i = 0; i <= Math.round(w / 2.4); i++) P('box', '#f2e2c8', -.2, 6.4, -w / 2 + i * w / Math.round(w / 2.4), .3, 1, .5); },
  // a plaza or passage: paving, a few planters, flags or umbrellas (o.umb)
  plaza(w, o){ P('box', '#b06a4a', 4, .14, 0, 8, .04, w); if (o.umb) patio(-w / 2 + 4, w / 2 + 4, o.umb, {x:-3}); if (o.flags) for (let i = 0; i < 3; i++) flag(6, -w / 2 + 1 + i * (w - 2) / 2, 6, ['#b8282e', '#f4f2ee', '#1c2c64']); },
  // the tile-front cafe: a facade of blue and white tile under a stepped parapet, a green awning
  tile(w){ const d = 16, H = 6.4; stack('stucco#e8d8b0', d / 2, 0, 0, d, H, w); P('box', board('tilefront', '', '#2a5a9a', '#2a5a9a'), -.06, 5, 0, .05, 1.6, w - .8); for (let i = 0; i < 6; i++) P('box', '#f2ead0', -.07, 5, -w / 2 + .8 + (i + .5) * (w - 1.6) / 6, .04, .9, .5, 0, 0, 0); shopFront(w, 3.8, {pier:'#2a5a9a', frame:'#1e2a3a'}); awning(3.6, 0, w - .6, '#1e5a3a', 1.5); P('box', '#e8d8b0', .2, H + .6, 0, .4, 1.2, w * .4); },
};
// the striped canvas awnings over each bay
function awnRow(w, y, mat){ const n = Math.max(1, Math.round(w / 3.4)); for (let i = 0; i < n; i++){ const z = -w / 2 + (i + .5) * w / n; P('box', mat, -.85, y, z, 1.7, .05, w / n - .25, 0, 0, .32); P('box', mat, -1.68, y - .34, z, .03, .3, w / n - .25); } }

// ---------------------------------------------------------------- the tables
// [from stop, to stop, builder, options]. o.x pushes a front back from the walk; o.fz is set to the local z sign of
// "further down the street" so a corner piece lands on the right end.
const RIGHT_A = [
  [37.25, 37.95, 'mission', {fl:2, h:7.4, d:14, x:.6}],
  [38.05, 39.6, 'mission', {x:3.4}],
  [37.25, 41.9, 'fence', {x:.25}],
  [39.65, 41.85, 'loggia', {x:3.6}],
  [41.95, 43.0, 'glassOffice', {x:5}],
  [43.45, 44.15, 'blueBank', {x:3}],
  [44.95, 49.2, 'lot', {fill:.8}],
  [49.35, 50.35, 'one', {mat:'stucco#e4d6b8', metal:'#5a8a6a', name:'PALAFOX DENTAL'}],
  [50.35, 51.0, 'one', {mat:'stucco#c87a5a', trim:'#e8d0b8', awn:'#7a2a22', name:'HEARING CENTER'}],
  [51.0, 51.6, 'one', {mat:'stucco#d8d0c0', canopy:'#9a9ea2', name:'COMPUTER REPAIR'}],
  [51.6, 52.3, 'one', {mat:'stucco#e8dcc0', metal:'#5a8a6a', name:'INSURANCE'}],
  [52.3, 53.6, 'one', {mat:'stucco#f2f0ea', trim:'#f4f2ee', metal:'#2a6a4a', name:'MUSIC & STRINGS'}],
  [54.3, 56.1, 'gothic', {x:.8}],
  [56.15, 57.3, 'rectory', {x:0}],
  [57.35, 62.25, 'fedCourt', {x:0, entry:0}],
];
const LEFT_A = [   // the far side, across the median and the northbound lanes
  [37.4, 40.6, 'two', {mat:'stucco#d8d0bc', h:5.6, fh:4.4, n:6, awn:'#2a3a4a'}],
  [40.7, 44.0, 'two', {mat:'brk#a8664a', h:7.6, n:8, awn:'#5a2a22'}],
  [44.9, 49.0, 'lot', {fill:.75}],
  [49.2, 52.6, 'two', {mat:'stucco#e8e0cc', h:7.4, n:7}],
  [52.7, 53.6, 'two', {mat:'stucco#f2f0ea', h:7.6, n:3}],
  [54.4, 56.3, 'three', {mat:'brk#a8583e', fh:4.4, n:8}],
  [56.4, 58.9, 'two', {mat:'brk#9a5a42', n:6, patio:'#c8282a'}],
  [59.0, 61.2, 'two', {mat:'stucco#e4d8c0', n:5, patio:'#c8282a', awn:'#7a2a22'}],
  [61.3, 63.3, 'two', {mat:'brk#8a4a34', n:5, awn:'#1e3a2a'}],
];
const RIGHT_C = [
  [64.95, 66.6, 'cornerTower', {fl:8}],
  [66.6, 72.4, 'archBlock', {}],
  [72.45, 75.0, 'two', {mat:'stucco#d6c8a8', trim:'#e4d8c0', stripe:'awnBrown', big:2, h:8.8}],
  [75.0, 76.5, 'one', {mat:'stucco#e8cc94', trim:'#f2dcae', posters:true, h:5.6}],
  [77.1, 78.0, 'three', {mat:'brk#d0ae7a', trim:'#5a9a8a', n:4, gallery:2, iron:'#3a7a6a', gx:2.2}],
  [78.05, 79.0, 'flags', {}],
  [79.05, 79.75, 'two', {mat:'stucco#e8dcc0', n:3, h:8.6}],
  [80.05, 81.0, 'modern', {mat:'stucco#d8c4a0', fin:'#2a2a2c'}],
  [81.0, 82.2, 'two', {mat:'smooth#e8e8e4', trim:'#d8d8d4', canopy:'#d8d8d4', canopyOut:1.6, n:5, name:'PALAFOX PLACE', signBg:'#d8d8d4', signFg:'#3a3a3a'}],
  [82.95, 84.4, 'brickCorner', {}],
  [84.45, 85.4, 'modern', {h:9.6}],
  [85.45, 86.4, 'columns', {}],
  [86.5, 89.4, 'oldCourt', {x:9}],
  [89.55, 89.85, 'kiosk', {x:2.2}],
  [90.35, 91.6, 'two', {mat:'stucco#e0a088', trim:'#f2dcd0', n:5, wtrim:'#2a3a5a', h:8.4}],
  [91.65, 92.9, 'two', {mat:'brk#9a5a42', trim:'#c8a080', n:5, gallery:1, iron:'#2a5a5a', gx:3.6}],
  [92.95, 93.9, 'two', {mat:'stucco#d8c4a0', n:4, gallery:1, iron:'#3a7a6a', gx:2.6, arch:true}],
  [93.95, 95.3, 'two', {mat:'stucco#ece4cc', trim:'#f4eee0', n:6, gallery:1, iron:'#1e2022', gx:3.4, arch:true, h:8.8}],
  [95.35, 96.3, 'one', {mat:'brk#8a4a34', awn:'#1e4a2a', name:'OYSTER BAR', h:5.4}],
  [96.35, 97.0, 'one', {mat:'stucco#f4f2ee', awn:'#6a6e72', h:5.6}],
  [97.6, 98.15, 'two', {mat:'stucco#f4f2ee', awn:'#6a6e72', n:3}],
  [98.7, 100.0, 'three', {mat:'stucco#ece4d0', n:6, gallery:2, iron:'#1e2022', roofRail:true}],
  [100.05, 101.0, 'two', {mat:'brk#a8664a', n:4, gallery:1, iron:'#f2f0ea', gx:2.8, patio:null}],
  [101.05, 102.0, 'two', {mat:'brk#b0603e', trim:'#f4f0e6', n:4, awn:'#a8282a', brackets:true, ph:1.2, patio:'#f2ece0'}],
];
const LEFT_C = [
  [64.95, 67.2, 'musicHall', {}],
  [67.25, 68.4, 'beerHall', {}],
  [68.45, 69.5, 'two', {mat:'stucco#f2f0ea', n:4, gallery:1, iron:'#1e2022', name:'BIERGARTEN', signBg:'#1e3a7a', signFg:'#f2f0ea'}],
  [69.55, 70.7, 'three', {mat:'brk#a8583e', n:4, patio:'#c8282a', arch:true}],
  [70.75, 72.0, 'saloon', {}],
  [72.05, 72.9, 'two', {mat:'brk#8a4a34', n:3, gallery:1, iron:'#1e2022'}],
  [72.95, 75.5, 'three', {mat:'stucco#f2ece0', n:9, gallery:2, iron:'#8ab4a8', door:'#9a3a2a', patio:'#f2d23a'}],
  [75.55, 76.55, 'oldBank', {}],
  [77.0, 78.6, 'two', {mat:'stucco#c8ccc8', trim:'#e8ece8', n:6, balc:'#1e2022'}],
  [78.65, 79.5, 'two', {mat:'stucco#f4f2ee', n:3, balc:'#1e2022', hoods:'#7a7e82'}],
  [79.55, 80.3, 'one', {mat:'stucco#e0b498', canopy:'#3a3a3c', h:6}],
  [80.35, 81.5, 'two', {mat:'stucco#e0a890', n:4, gallery:1, iron:'#1e2022'}],
  [81.55, 82.35, 'two', {mat:'brk#9a5a3a', n:3, gallery:1, iron:'#1e2022', arch:true, ph:1.4}],
  [82.9, 83.8, 'modern', {fin:'#1a1a1c', h:8}],
  [83.85, 84.6, 'plaza', {umb:'#f07a2a', flags:true}],
  [84.65, 85.6, 'one', {mat:'brk#a8664a', metal:'#4a8a6a', name:'PIZZA', patio:null}],
  [85.65, 86.1, 'one', {mat:'stucco#e8dcc0', metal:'#4a8a6a'}],
  [86.1, 86.7, 'tile', {}],
  [86.75, 89.0, 'two', {mat:'brk#c8a478', trim:'#e8dcc0', h:5.6, fh:5.6, n:1, canopy:'#9ab8a0', canopyOut:2.8, posts:true, d:16}],
  [89.05, 89.85, 'pink', {fl:10}],
  [98.7, 100.0, 'two', {mat:'brk#a8664a', n:5, awn:'#f2f0ea', patio:null}],
  [100.0, 100.55, 'two', {mat:'brk#b8784a', n:2, h:9}],
  [100.6, 102.0, 'two', {mat:'stucco#f4f2ee', trim:'#f8f6f0', n:5, gallery:1, iron:'#1e2022', arch:true, door:'#c86a2a'}],
];

// Each side street takes its pavement and the walks round its corners (hw + 2.8 either side of its middle). Once the
// street is squeezed the photos' stops leave less room than that, so the fronts of each block (between two side
// streets) are fitted into the frontage the block really has, keeping their order and relative widths. fitter() returns
// the map from a photo position (s) to a built one; a point (a tree, the flagpole) is kept inside its block.
function fitter(tab, sd){
  const cs = crossings().filter(x => x.k > 36 && x.k < 103 && (!x.side || x.side === sd)).map(x => [x.s - x.hw - 2.8, x.s + x.hw + 2.8]).sort((a, b) => a[0] - b[0]);
  const blocks = []; let prev = -1e9; for (const [c0, c1] of cs){ blocks.push([prev, c0]); prev = c1; } blocks.push([prev, 1e9]);
  const blockOf = m => { let best = 0, bd = 1e9; blocks.forEach(([b0, b1], i) => { const d = m < b0 ? b0 - m : m > b1 ? m - b1 : 0; if (d < bd){ bd = d; best = i; } }); return best; };
  const ext = blocks.map(() => [1e9, -1e9]);
  for (const [k0, k1] of tab){ const a = sAt(k0), b = sAt(k1), e = ext[blockOf((a + b) / 2)]; e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], b); }
  const lin = (i, s) => { const [e0, e1] = ext[i], [b0, b1] = blocks[i]; if (e1 < e0) return s; const f0 = Math.max(e0, b0), f1 = Math.min(e1, b1); return f0 + (s - e0) * (f1 - f0) / Math.max(.01, e1 - e0); };
  const fit = (a, b) => { const i = blockOf((a + b) / 2); return [lin(i, a), lin(i, b)]; };
  fit.at = s => { const i = blockOf(s), [b0, b1] = blocks[i]; return Math.min(b1 - .5, Math.max(b0 + .5, lin(i, s))); };
  return fit;
}
// One side's fronts: X is the frontage line (the walk's outer edge) as a function of the stop.
function side(tab, sd, X){
  const fit = fitter(tab, sd);
  for (const [k0, k1, kind, o] of tab){
    const [a, b] = fit(sAt(k0), sAt(k1)), w = Math.abs(b - a) - .1, x = X((k0 + k1) / 2) + (o.x || 0);
    frontS((a + b) / 2, sd, x); const fz = sd > 0 ? -1 : 1;
    B[kind](w, {...o, fz});
  }
  return fit;
}
// Wright St to Garden St (stretch A): XR and XL are the frontage lines.
export function palafoxA(XR, XL){
  const fit = side(RIGHT_A, 1, XR); side(LEFT_A, -1, XL);
  // the school's yard trees and the courthouse lawn's crape myrtles, the flagpole and marker at the south end
  for (const k of [37.7, 41.1]) liveOak(fit.at(sAt(k)), XR(k) + 5, .9, .45, 0);
  for (let k = 57.8; k < 62; k += 1.1) crape(fit.at(sAt(k)), XR(k) + 1.4);
  frontS(fit.at(sAt(62.8)), 1, XR(62.8)); P('box', '#4a7a3a', 4, .05, 0, 8, .1, 7); flag(4, 0, 11, ['#b8282e', '#f4f2ee', '#1c2c64']); P('box', '#1e4a32', .6, 1.3, 2, .08, .9, 1.1); P('cyl', '#2a2a2a', .6, .6, 2, .05, 1.2, .05);
  const [ra, rb] = fit(sAt(43.05), sAt(43.4)); vstrip(ra, rb, XR(43.2) - .1, XR(43.2) + 14, .13, asph(), 'm', 'm', 4);       // the garage ramp
}
// Garden St to Main St (stretch C).
export function palafoxC(XR, XL){ side(RIGHT_C, 1, XR); side(LEFT_C, -1, XL); }
