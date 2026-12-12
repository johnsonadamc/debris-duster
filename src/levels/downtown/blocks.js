// What stands along Palafox from Cervantes St down Gage Hill to Wright St (piece 1), placed by stop number from Adam's
// drive. Left (east): the motel on the Cervantes corner, the square (square.js), the tan brick church with the rose
// window and its bell tower, a low shop row past La Rua, a white office under an oak, a lawn lot and a tall narrow new
// house, Belmont St, a red brick office, the white house with two galleries, Wright St, then the median with the
// statue of a rider on a rearing horse. Right (west): the gas station on the corner, the shingled Victorian behind its
// picket fence, a lawn of oaks along the west fork, W Jackson St, palms over a hedge, the rock-faced terrace wall up to
// the white Victorian with the red roof, the fenced lot under the tall windowless block with the radio mast, Belmont
// St, the white mission chapel and the cream mission church with its domes, Wright St, the corner shop with red
// awnings. Every name on a sign is made up; the brands in the photos are not used.
// Builders work in a lot frame (buildings.js): origin on the ground, the road toward local -x, the street along z;
// down(sd) is the local z that points downhill, the way the rider is going.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, GEO, TX, signMat, withOffset } from '../12th-avenue/kit.js';
import { quad, texMat } from '../12th-avenue/street.js';
import { house, roof, win, sign, car, fenceRun } from '../12th-avenue/buildings.js';
import { liveOak, sabal, magnolia, crape, shrub, backdrop } from '../12th-avenue/flora.js';
import { sAt, stopAt, LAST } from './route.js';
import { RH, leftCurb, rightCurb, ANGLED, flatMap, flatCol, vstrip, vwall, acorn } from './street.js';

const down = sd => sd > 0 ? -1 : 1;
// distance from the track out to the back of the walk on side sd at stop k
export const backX = (sd, k) => sd > 0 ? rightCurb(k) + 2.4 : -(leftCurb(k) - 2.6);
const lot = (k, sd, X, yo = 0, face = 0) => fr(sAt(k), sd * X, yo, (sd > 0 ? 0 : Math.PI) + face);
// A box as slabs no taller than about 3 m, so a brick or stucco texture keeps a house's scale on a big wall.
function stack(mat, x, y0, z, sx, h, sz, dh = 3.2, rx = 0, ry = 0){ const n = Math.max(1, Math.round(h / dh)), d = h / n; for (let i = 0; i < n; i++) P('box', mat, x, y0 + d * (i + .5), z, sx, d, sz, rx, ry, 0); }
// An opening with a round head on a wall facing -x at x: glass (or a door color), a stone surround, a sill.
function arch(x, y, z, w, h, fill = 'glass', trim = '#e6dcc4', t = .06){
  P('box', trim, x - .02, y + h / 2, z, t, h + .2, w + .3); P('cyl', trim, x - .02, y + h, z, w / 2 + .15, t, w / 2 + .15, 0, 0, Math.PI / 2);
  P('box', fill, x - .05, y + h / 2, z, t, h, w); P('cyl', fill, x - .05, y + h, z, w / 2, t, w / 2, 0, 0, Math.PI / 2);
  P('box', trim, x - .12, y - .05, z, .22, .1, w + .4);
}
// The same on a side wall whose outward normal is nz (+-1) along z, centered at x.
function archZ(x, y, z, nz, w, h, fill = 'glass', trim = '#e6dcc4', t = .06){
  P('box', trim, x, y + h / 2, z + nz * .02, w + .3, h + .2, t); P('cyl', trim, x, y + h, z + nz * .02, w / 2 + .15, t, w / 2 + .15, Math.PI / 2, 0, 0);
  P('box', fill, x, y + h / 2, z + nz * .05, w, h, t); P('cyl', fill, x, y + h, z + nz * .05, w / 2, t, w / 2, Math.PI / 2, 0, 0);
  P('box', trim, x, y - .05, z + nz * .12, w + .4, .1, .22);
}
// local z (in a lot frame at stop kc on side sd) of the point along the street at stop k
const zk = (k, kc, sd) => (sAt(k) - sAt(kc)) * down(sd);
// run fn with the lot frame shifted along z (for roof() and house(), which build round the frame's origin)
// A grid of square-headed windows on a face toward -x: cols across w (centered on z), rows from y0 every dy.
function grid(x, y0, z, w, cols, rows, dy, ww = 1, wh = 1.5, trim = '#f2f0e8', fill = 'glass'){
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++){ const zz = z - w / 2 + (c + .5) * w / cols, y = y0 + r * dy; P('box', trim, x - .02, y, zz, .06, wh + .18, ww + .18); P('box', fill, x - .05, y, zz, .06, wh, ww); P('box', trim, x - .1, y - wh / 2 - .06, zz, .16, .08, ww + .3); }
}
// The same on a side wall (outward normal +-z) at z, windows spread along x from x0 to x1.
function gridSide(z, nz, x0, x1, y0, cols, rows, dy, ww = 1, wh = 1.5, trim = '#f2f0e8'){
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++){ const xx = x0 + (c + .5) * (x1 - x0) / cols, y = y0 + r * dy; P('box', trim, xx, y, z + nz * .02, ww + .18, wh + .18, .06); P('box', 'glass', xx, y, z + nz * .05, ww, wh, .06); }
}
// Paving in a lot frame is laid with the track-following strips so it sits on the slope like the walks do.
const asph = () => texMat('asph');
function pave(k0, k1, sd, x0, x1, y = .12, mat = asph()){ vstrip(sAt(k0), sAt(k1), sd * x0, sd * x1, y, mat, 'm', 'm', 4); }
// A row of parking stalls along z (cars nose in toward +x or -x), from z0 to z1 at x, in the current lot frame.
function stalls(x, z0, z1, deep = 5.2, nose = 1, fill = .6, w = 2.7){
  for (let z = Math.min(z0, z1); z <= Math.max(z0, z1) + .01; z += w) P('box', '#e8e6dc', x + nose * deep / 2, .135, z, deep, .012, .1);
  for (let z = Math.min(z0, z1) + w / 2; z < Math.max(z0, z1); z += w) if (rng() < fill) car(x + nose * (deep / 2 + .1), z, nose > 0 ? -Math.PI / 2 : Math.PI / 2);
}
// Italian cypress: a tall dark spire, a little ragged.
function cypress(x, z, h = rr(6.5, 9)){ P('trunk', '#4a4038', x, .5, z, .12, 1, .12); P('blob', pickA(['#24361f', '#2a3c22', '#203220']), x, h * .5 + .4, z, .62, h * .5, .62, 0, rng() * 3, 0); P('blob', '#2e4426', x + .1, h * .82, z, .42, h * .2, .42, 0, rng() * 3, 0); }
// A hedge row with a lumpy top along z.
function hedgeZ(x, z0, z1, h = 1.1, w = .9, col = '#34502a'){ const L = Math.abs(z1 - z0); P('box', col, x, h / 2, (z0 + z1) / 2, w, h, L); for (let z = Math.min(z0, z1) + .5; z < Math.max(z0, z1); z += rr(.8, 1.4)) P('blob', pickA(['#3c5a2c', '#36522a', '#42602f']), x + rr(-.1, .1), h, z, w * .62, .32, .7, 0, rng() * 3, 0); }
// A rock-faced (coquina) wall along z, in short panels so the blocks keep their size.
function rockWall(x, z0, z1, h, t = .45, mat = 'coq#d6c8a4'){ const L = Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 2.6)), d = L / n; for (let i = 0; i < n; i++) P('box', mat, x, h / 2, Math.min(z0, z1) + (i + .5) * d, t, h, d); P('box', '#c9c1ae', x, h + .05, (z0 + z1) / 2, t + .1, .1, L); }
function rockWallX(x0, x1, z, h, t = .45, mat = 'coq#d6c8a4'){ const L = Math.abs(x1 - x0), n = Math.max(1, Math.round(L / 2.6)), d = L / n; for (let i = 0; i < n; i++) P('box', mat, Math.min(x0, x1) + (i + .5) * d, h / 2, z, d, h, t); P('box', '#c9c1ae', (x0 + x1) / 2, h + .05, z, L, .1, t + .1); }
// A flagpole with the flag out on the breeze.
function flagpole(x, z, h = 9, flag = 'dtUSA'){ P('cyl', '#d8dade', x, h / 2, z, .06, h, .06); P('sph', '#d8b84a', x, h + .1, z, .1, .1, .1); P('box', flag, x, h - .75, z - .95, .02, 1.1, 1.8, 0, 0, 0); }
// A mission-style parapet (the curved gable over the chapels and the church on the right): its outline in a 1 by 1
// box, z across, y up, as one extruded shape. The scrolls step down to shoulders at y .5.
function missionGeo(){
  if (GEO.dtMission) return;
  const sh = new THREE.Shape(), pts = [];
  for (let i = 0; i <= 24; i++){ const u = i / 24, t = Math.min(1, u / .78), y = u < .14 ? 1 : .5 + .5 * (1 - t * t * (3 - 2 * t)) + .06 * Math.sin(Math.min(1, Math.max(0, (u - .45) / .4)) * Math.PI) ; pts.push([u * .5, u > .9 ? .5 : y]); }
  const all = [[-.5, 0], ...pts.slice().reverse().map(([x, y]) => [-x, y]), ...pts.slice(1), [.5, 0]];
  all.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  GEO.dtMission = new THREE.ExtrudeGeometry(sh, {depth:1, bevelEnabled:false, curveSegments:1}).translate(0, 0, -.5).rotateY(Math.PI / 2);
}
// The curved gable on a face toward -x at x: w wide along z, its top h above y.
const mission = (mat, x, y, z, w, h, t = .35) => P('dtMission', mat, x, y, z, t, h, w);

// ---------------------------------------------------------------- left side (east)
// The motel on the Cervantes corner (stops 1.5 to 6.8): tan stucco, two floors of rooms along a parking lot, brown
// tile roofs, an entry portico by Cervantes, a row of Italian cypress and sabal palms along the walk.
function motel(){
  const sd = -1, X = backX(sd, 3), dn = down(sd), k0 = 1.45, k1 = 6.9, sa = sAt(k0), sb = sAt(k1), L = sb - sa, km = (k0 + k1) / 2, wall = 'stucco#d9bc8e', tile = 'btile#8a5838';
  pave(k0 + .2, k1, sd, X + 2.4, X + 17, .12);
  // the rooms: a long two-story block at the back of the lot, its doors on a gallery facing the street
  const d = 11, Xb = X + 19 + d / 2, wB = L - 10; lot(km + .35, sd, Xb);
  P('box', '#a29a88', 0, .15, 0, d + .4, .3, wB + .4); stack(wall, 0, .3, 0, d, 5.8, wB, 2.9);
  P('box', '#efe6d2', -d / 2 - 1.1, 3.1, 0, 2.2, .22, wB);   // the upper gallery
  for (let z = -wB / 2 + .6; z < wB / 2; z += 3.6){ P('box', '#efe6d2', -d / 2 - 2.05, 1.6, z, .22, 3, .22); P('box', '#efe6d2', -d / 2 - 2.05, 4.6, z, .22, 3, .22); }
  P('box', '#3a2e26', -d / 2 - 2.1, 3.85, 0, .05, 1, wB - .2); P('box', '#efe6d2', -d / 2 - 2.1, 4.35, 0, .12, .1, wB);   // rail
  roof('hip', d + 2.4, wB + .4, 6.1, 2.2, tile, wall, .5);
  for (let f = 0; f < 2; f++) for (let z = -wB / 2 + 1.6; z < wB / 2 - 1; z += 3.6){ const y = .3 + f * 2.9; P('box', pickA(['#6a3a26', '#7a4a2e', '#5a3424']), -d / 2 - .04, y + 1.05, z - .55, .06, 2.05, .9); P('box', '#efe6d2', -d / 2 - .03, y + 1.55, z + .75, .06, 1.15, 1.35); P('box', 'glass', -d / 2 - .06, y + 1.55, z + .75, .06, .95, 1.15); P('box', '#c8c2b4', -d / 2 - .4, y + .5, z + .75, .5, .6, .8); }
  for (let i = 0; i < 3; i++) P('box', '#efe6d2', -d / 2 - 1.2, .3 + 1.5 * i, -dn * (wB / 2 - .8), 2, .16, 1.3, 0, 0, 0);   // the stair
  // the office and its portico toward Cervantes, a cupola on the hip roof
  fr(sa + 6, sd * (X + 15), 0, Math.PI);           // the office's own frame, 6 m in from the Cervantes end
  stack(wall, 0, 0, 0, 9, 4.2, 10); roof('hip', 9, 10, 4.2, 2.2, tile, wall, .6);
  for (const z of [-4, 0, 4]) P('box', wall, -6.9, 1.9, z, .5, 3.8, .5);
  P('box', '#e8dcc0', -5.8, 4.0, 0, 3, .5, 9); P('cone4', tile, -5.8, 4.9, 0, 2.6 / 1.414 * 1.414, 1.3, 9.4 / 1.414);
  P('box', 'glass', -4.55, 1.5, 1.5, .08, 2.3, 3.2); P('box', '#5a3a26', -4.55, 1.2, -1.8, .08, 2.4, 1.6);
  P('box', wall, 0, 7.0, 0, 2.4, 1.6, 2.4); P('cone4', tile, 0, 8.5, 0, 2.1, 1.4, 2.1);
  // the sign on its pole by the corner (made-up name)
  lot(1.9, sd, X + 2.2); P('box', '#8a8478', 0, 3.6, 0, .35, 7.2, .35); P('box', signMat('dtInn', 128, 64, (g, w, h) => { g.fillStyle = '#1e3460'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c86a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#f4ecd8'; g.textAlign = 'center'; g.font = 'bold 22px Georgia, serif'; g.fillText('HILLTOP', w / 2, 29); g.font = 'bold 18px Arial, sans-serif'; g.fillStyle = '#e8c86a'; g.fillText('INN', w / 2, 52); }), -.05, 7.6, 0, .3, 2, 3.6);
  // the planting strip along the walk: a low stucco wall, hedge, cypress, palms; a sabal cluster at the lot's mouth
  lot(km, sd, X + 1.3); P('box', wall, .2, .3, 0, .3, .6, L - 4); hedgeZ(.9, -L / 2 + 3, L / 2 - 1, .9, .9);
  for (let z = -L / 2 + 4; z < L / 2 - 1; z += rr(2.6, 3.4)) cypress(1.6, z);
  for (const kk of [2.6, 4.1, 5.4, 6.3]) sabal(sAt(kk), sd * (X + rr(3, 5)));
  for (let z = -wB / 2 + 2; z < wB / 2; z += rr(5, 8)){ lot(km + .35, sd, Xb - d / 2 - 3); P('blob', '#3c5a2c', 0, .5, z, .9, .6, .9, 0, rng() * 3, 0); }
}
// The church (stops 16.4 to 20.3): tan brick, the gable front with a rose window over three arched doors at the top of
// broad steps, the tall bell tower at its south corner with an open belfry and a cross, a lower wing to the north with
// arched windows and a drive-through porch in front of it, tall arched windows down the nave.
function church(){
  const sd = -1, dn = down(sd), kc = 18.45, X = backX(sd, kc) + 5.6, brick = 'brk#c9a66e', stone = '#e6dcc4', h = 15, w = 17, d = 34, xf = -d / 2;
  lot(kc, sd, X + d / 2);
  P('box', '#b8ad96', 0, .3, 0, d + .6, .6, w + .6);                                   // the base course
  stack(brick, 0, .6, 0, d, h - .6, w);
  P('gable', brick, xf + .3, h, 0, w, 6.2, .6, 0, Math.PI / 2, 0);                   // the gable over the front
  P('box', stone, xf - .05, h + .1, 0, .3, .3, w + .2);
  for (const sg of [-1, 1]){ const a = Math.atan2(6.2, w / 2), L = Math.hypot(w / 2, 6.2); P('box', stone, xf + .1, h + 3.1, sg * w / 4, .5, .4, L + .5, sg * a, 0, 0); }
  roof('front', d - .6, w, h, 6.2, 'tile#7a5e4a', brick, .3);
  P('box', stone, xf - .1, h + 6.9, 0, .3, 1.4, .3); P('box', stone, xf - .1, h + 7.2, 0, .3, .3, 1);   // the cross on the peak
  // the front: pilasters, string courses, the rose window in its stone ring, three arched doors, two small windows
  for (const z of [-w / 2 + .5, -2.9, 2.9, w / 2 - .5]) stack(brick, xf - .25, .6, z, .5, h - .6, 1.0);
  P('box', stone, xf - .12, 6.6, 0, .25, .35, w); P('box', stone, xf - .1, 9.8, 0, .2, .2, w);
  P('cyl', stone, xf - .05, 11.6, 0, 2.75, .1, 2.75, 0, 0, Math.PI / 2); P('cyl', 'rose', xf - .12, 11.6, 0, 2.35, .04, 2.35, 0, 0, Math.PI / 2);
  for (const z of [-4.4, 0, 4.4]){
    P('box', stone, xf - .06, 2.8, z, .12, 4.4, 2.8); P('cyl', stone, xf - .06, 5.0, z, 1.4, .12, 1.4, 0, 0, Math.PI / 2);
    P('box', '#3a2c24', xf - .15, 2.3, z, .06, 3.4, 2.1); P('cyl', '#3a2c24', xf - .15, 4.0, z, 1.05, .06, 1.05, 0, 0, Math.PI / 2);
    P('box', '#5a4636', xf - .19, 2.1, z, .02, 3, .07); for (const k of [-.55, .55]) P('box', '#c8a050', xf - .2, 2.2, z + k * .4, .03, .05, .14);
  }
  for (const z of [-6.6, 6.6]) arch(xf, 7.4, z, 1.1, 2.2, 'glass', stone);
  // steps from the walk up to the doors, iron handrails
  P('box', '#cfc6b2', xf - 1.0, .3, 0, 2, .6, 13.4);
  for (let i = 0; i < 4; i++){ const top = .6 - (i + 1) * .115; P('box', '#cfc6b2', xf - 2.2 - i * .4, top / 2, 0, .4, top, 13 - i * .25); }
  for (const z of [-2.2, 2.2]){ seg('#1c1c1e', xf - 3.6, .95, z, xf - 1.6, 1.45, z, .03, .03); seg('#1c1c1e', xf - 3.6, .1, z, xf - 3.6, .95, z, .025, .025); }
  // the bell tower at the south corner: 6 m square, open belfry arches on three sides, a stone cap, a tile pyramid, a cross
  const zt = dn * (w / 2 + 2.6), th = 31, xt = xf + 3;
  P('box', '#b8ad96', xt, .3, zt, 6.4, .6, 6.4); stack(brick, xt, .6, zt, 6, th - 6.6, 6); P('box', stone, xt, th - 6, zt, 6.3, .3, 6.3); stack(brick, xt, th - 5.85, zt, 6, 5.05, 6, 5.1);
  for (const k of [-1.7, 0, 1.7]){ arch(xf, th - 5.2, zt + k, .9, 2.4, '#1a1612', stone); archZ(xt + k, th - 5.2, zt + 3, 1, .9, 2.4, '#1a1612', stone); archZ(xt + k, th - 5.2, zt - 3, -1, .9, 2.4, '#1a1612', stone); }
  P('box', stone, xt, th - .55, zt, 6.25, .5, 6.25); P('box', stone, xt, th - .15, zt, 6.5, .3, 6.5);
  P('cone4', 'tile#7a5e4a', xt, th + 1.1, zt, 4.5, 2.2, 4.5); P('box', stone, xt, th + 3.2, zt, .2, 2.2, .2); P('box', stone, xt, th + 3.7, zt, .2, .2, 1.1);
  for (const k of [1.6, 1.6 + 7.4]) archZ(xt, k + 4, zt + dn * 3, dn, .9, 2.6, 'glass', stone);   // tall windows up its south face
  P('box', '#e6dcc4', xf - .06, 1.9, zt, .12, 3, 1.5); P('box', '#2e2620', xf - .14, 1.6, zt, .06, 2.4, 1.1); P('cyl', '#2e2620', xf - .14, 2.8, zt, .55, .06, .55, 0, 0, Math.PI / 2);   // the little door at its foot
  P('box', signMat('dtChurchSign', 128, 64, (g, W2, H2) => { g.fillStyle = '#1e3a6a'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#f2f0e8'; g.font = 'bold 14px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('WELCOME', W2 / 2, 26); g.font = '11px Arial, sans-serif'; g.fillText('SUNDAY 8 & 10:30', W2 / 2, 46); }), xf - .05, 2.4, zt + dn * 1.8, .06, .8, 1.3);
  // nave windows down its south side
  for (let i = 0; i < 6; i++) archZ(xf + 9 + i * 4, 5.2, dn * w / 2, dn, 1.3, 4.6, 'glass', stone);
  // the north wing, set back, with three tall arched windows over three more, and the drive-through porch before it
  const zw = zk(16.95, kc, sd), xw = xf + 4;
  stack(brick, xw + 6, .6, zw, 12, 11.4, 9.4); P('box', stone, xw + 6, 12.1, zw, 12.3, .3, 9.7); P('box', '#8f8c86', xw + 6, 12.3, zw, 12, .2, 9.4);
  for (const z of [-2.7, 0, 2.7]){ arch(xw, 7.2, zw + z, 1.3, 2.6, 'glass', stone); arch(xw, 2.6, zw + z, 1.3, 2.2, 'glass', stone); }
  const pd = 8.4, px = xw - pd / 2; P('box', '#ece6d6', px, 4.0, zw, pd, .7, 8.8); P('box', '#2a2622', px, 3.6, zw, pd + .1, .1, 8.9); P('box', '#8f8c86', px, 4.4, zw, pd - .2, .1, 8.6);
  for (const [x, z] of [[xw - pd + .4, zw - 4], [xw - pd + .4, zw + 4]]) P('box', '#ece6d6', x, 1.8, z, .5, 3.6, .5);
  pave(16.25, 17.6, sd, backX(sd, 17) + .1, backX(sd, 17) + 22, .12);
  // forecourt, shrubs along the walk to the south; the big oak on the north lawn by the square's tip
  pave(kc - .75, kc + .75, sd, backX(sd, kc) + .1, backX(sd, kc) + 2.2, .125, flatMap(TXDref.pavers));
  lot(kc, sd, backX(sd, kc) + .9); for (let z = 8.4; z < 19; z += 1.3) shrub(.2, 0, dn * z, rr(.5, .7));
  liveOak(sAt(15.75), sd * 19, 1.35, .7, 0); liveOak(sAt(16.1), sd * 32, 1.1, .5, 0);
}
let TXDref = null;
// The church's south lawn, the hedges round it (stops 20.3 to 21.4).
function churchLawn(){ const sd = -1; lot(20.85, sd, backX(sd, 20.85) + 6); for (const z of [-4, 0, 4]) P('blob', '#36522a', z * .3, .45, z, 1.1, .5, 1.3, 0, rng() * 3, 0); hedgeZ(-5.4, -5.5, 5.5, .8, .8); }
// A low shop row past La Rua (stops 22.3 to 24.6): one story, red brick under a cream band, big windows.
function shopRow(){
  const sd = -1, k0 = 22.35, k1 = 24.55, sa = sAt(k0), sb = sAt(k1), w = sb - sa, d = 14, X = backX(sd, 23.4) + .2 + d / 2; lot((k0 + k1) / 2, sd, X);
  P('box', 'brk#9a4e3a', 0, 1.9, 0, d, 3.8, w); P('box', '#e8dcc4', -.1, 4.35, 0, d + .3, 1.1, w + .3); P('box', '#8f8c86', 0, 4.5, 0, d - .3, .1, w - .3); P('box', '#cfc4aa', -d / 2 - .2, 3.85, 0, .25, .12, w + .3);
  const n = Math.round(w / 3.6); for (let i = 0; i < n; i++){ const z = -w / 2 + (i + .5) * w / n; if (i % 3 === 1){ P('box', '#2a2622', -d / 2 - .04, 1.15, z, .06, 2.3, 1.1); P('box', 'glass', -d / 2 - .05, 2.75, z, .06, .6, 1.1); continue; } P('box', '#1e2226', -d / 2 - .03, 1.7, z, .06, 2.4, w / n * .78); P('box', 'glass', -d / 2 - .06, 1.7, z, .06, 2.2, w / n * .72); P('box', '#cfc4aa', -d / 2 - .12, .45, z, .2, .1, w / n * .8); }
  P('box', sign('ARCHITECTS  LLC', '#e8dcc4', '#3a3a3a', 'bold 20px Arial, sans-serif'), -d / 2 - .25, 4.35, -w * .2, .05, .5, 3.6);
}
// White two-story office under a big oak (stops 24.6 to 26.7), white townhouses behind it.
function whiteOffice(){
  const sd = -1, km = 25.65, d = 13, w = sAt(26.6) - sAt(24.75), X = backX(sd, km) + 4 + d / 2; lot(km, sd, X);
  P('box', '#f2f0ea', 0, 3.6, 0, d, 7.2, w); P('box', '#e4e2dc', -.1, 7.45, 0, d + .2, .5, w + .2); P('box', '#8f8c86', 0, 7.5, 0, d - .4, .1, w - .4);
  for (const y of [1.7, 5.1]) { P('box', '#1e2226', -d / 2 - .03, y, 0, .06, 1.9, w - 2.4); for (let z = -w / 2 + 1.2; z <= w / 2 - 1.2; z += (w - 2.4) / 5) P('box', '#f2f0ea', -d / 2 - .06, y, z, .06, 1.9, .18); }
  P('box', '#d8d4cc', -d / 2 - 1.4, 3.2, w / 2 - 3, 2.8, .2, 3.4); P('box', 'glass', -d / 2 - .05, 1.3, w / 2 - 3, .06, 2.4, 2);
  liveOak(sAt(25.2), sd * (backX(sd, 25.2) + 1.2), 1.45, .8, 0);
  for (let i = 0; i < 3; i++){ lot(25 + i * .7, sd, X + d / 2 + 12); P('box', pickA(['#f4f4f0', '#e8e8e4']), 0, 4.2, 0, 9, 8.4, 6.4); P('box', '#4a4a50', 0, 8.6, 0, 9.2, .3, 6.6); grid(-4.5, 2, 0, 5, 2, 3, 2.6, .9, 1.4, '#ffffff'); }
}
// A lawn lot, a white board-and-batten building behind it, then a tall narrow new house (stops 26.7 to 29).
function lawnAndTall(){
  const sd = -1;
  lot(27.2, sd, backX(sd, 27.2) + 22); P('box', 'siding#f4f4f0', 0, 3.2, 0, 10, 6.4, 12); roof('side', 10, 12, 6.4, 2.2, 'metal#9aa0a6', '#f4f4f0', .4); grid(-5, 1.6, 0, 9, 4, 2, 3, .9, 1.4, '#ffffff');
  const X = backX(sd, 28.4) + 3.8, d = 9; lot(28.45, sd, X + d / 2);
  P('box', '#a8a49a', 0, .2, 0, d, .4, 6.6); P('box', 'siding#f6f6f2', 0, 5, 0, d, 9.2, 6.2); P('box', '#f6f6f2', 0, 9.75, 0, d + .1, .5, 6.3);
  for (const y of [1.6, 4.6, 7.6]) grid(-d / 2, y, 0, 4.4, 2, 1, 0, .8, 1.6, '#1c1c1e');
  for (const y of [3.2, 6.2]){ P('box', '#1c1c1e', -d / 2 - .7, y, 0, 1.4, .1, 3); P('box', '#1c1c1e', -d / 2 - 1.38, y + .5, 0, .04, 1, 3); P('box', '#1c1c1e', -d / 2 - .7, y + 1, 0, 1.4, .04, 3); }
  P('box', '#1c1c1e', -d / 2 - .05, 1.2, 1.8, .06, 2.2, 1);
  P('box', '#d8d4cc', -d / 2 - 1.6, .07, 1.8, 3.2, .1, 1.2);
  lot(27.5, sd, backX(sd, 27.5) + 3); P('box', '#6a6e72', 0, 1, 0, .08, 2, .08); P('box', signMat('dtSold', 64, 48, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8282a'; g.fillRect(0, 0, w, 14); g.fillStyle = '#fff'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('FOR SALE', w / 2, 11); g.fillStyle = '#1c1c1e'; g.font = 'bold 10px Arial'; g.fillText('LOT', w / 2, 30); g.fillText('READY', w / 2, 42); }), -.05, 2, 0, .04, .6, .8);
}
// Red brick office, two floors of white-framed windows, a lawn and oaks before it (stops 29.9 to 31.6).
function brickOffice(){
  const sd = -1, km = 30.75, d = 14, w = sAt(31.55) - sAt(29.95), X = backX(sd, km) + 5.5 + d / 2; lot(km, sd, X);
  P('box', '#7a7468', 0, .25, 0, d + .2, .5, w + .2); stack('brk#9a4a36', 0, .5, 0, d, 7.3, w, 3.65); P('box', '#d8d0c0', -.1, 7.9, 0, d + .3, .3, w + .3); P('box', '#8f8c86', 0, 7.9, 0, d - .3, .1, w - .3);
  grid(-d / 2, 2.2, 0, w - 2, Math.max(3, Math.round(w / 2.6)), 2, 3.4, 1.1, 1.7, '#f2f0e8');
  P('box', '#e8e0d0', -d / 2 - .5, 3.5, -w * .15, 1, .2, 2.6); P('box', '#3a2e26', -d / 2 - .05, 1.3, -w * .15, .06, 2.3, 1.6);
  liveOak(sAt(30.3), sd * (backX(sd, 30.3) + 2), 1.15, .7, 0); liveOak(sAt(31.3), sd * (backX(sd, 31.3) + 2.5), 1.05, .6, 0);
  lot(30.15, sd, backX(sd, 30.15) + 1.5); P('box', '#5a5048', 0, .7, 0, .25, 1.4, 1.2); P('box', sign('CPA OFFICES', '#f2f0e8', '#2a3a2a', 'bold 22px Georgia, serif'), -.14, 1.1, 0, .04, .4, 1.1);
}
// The white house with two galleries (stops 31.7 to 34.3): columns up both floors, a hip roof, a palm and magnolias.
function galleryHouse(){
  const sd = -1, km = 33, X = backX(sd, km) + 9.5 + 6; lot(km, sd, X);
  house({w:15, d:12, fl:2, wall:'#f6f5f0', mat:'siding', trim:'#ffffff', roof:'hip', rise:3, raise:.9, porch:'double', cols:'round', rail:true, pd:2.8, chimney:true, rc:'shing#5a5e64', door:'#1c2a3a'});
  for (const z of [-3.4, 3.4]){ P('box', '#f6f5f0', -2.7, 8.3, z, 2, 1.5, 1.6); P('box', 'glass', -3.72, 8.25, z, .06, .8, .9); P('gable', 'shing#5a5e64', -2.7, 9.05, z, 1.9, .8, 2.2, 0, Math.PI / 2, 0); }   // dormers
  sabal(sAt(33.5), sd * (backX(sd, 33.5) + 4.5), 0); magnolia(sAt(32.1), sd * (backX(sd, 32.1) + 3.5)); magnolia(sAt(34.0), sd * (backX(sd, 34) + 6));
  lot(km, sd, backX(sd, km) + .3); P('box', '#d8d4cc', 4.5, .14, 0, 9, .04, 1.4);   // the front walk
  for (let z = -7; z <= 7; z += 1.4) if (Math.abs(z) > 1) shrub(9.6 - 1.4, 0, z, rr(.45, .6));
}
// A lawn and a young oak on the corner before Wright St (34.3 to 36).
function wrightCorner(){ const sd = -1; liveOak(sAt(35.1), sd * (backX(sd, 35.1) + 5), 1.0, .5, 0); lot(35.4, sd, backX(sd, 35.4) + 1); P('box', '#2a5a3a', 0, .7, 0, .2, 1.4, .2); P('box', signMat('dtHist', 96, 64, (g, w, h) => { g.fillStyle = '#1e4a32'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8c070'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#d8c070'; g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center'; g.fillText('HISTORIC', w / 2, 24); g.fillText('NORTH HILL', w / 2, 40); }), -.12, 1.5, 0, .05, .7, 1.05); }

// ---------------------------------------------------------------- right side (west)
// The gas station on the corner (1.5 to 4.5): a wide apron, a canopy with a hipped top over two pump islands, the
// store at the back, a price sign by the corner; a tan three-story office behind it. Generic: FUEL, no brand.
function gasStation(){
  const sd = 1, k0 = 1.55, k1 = 4.45, km = (k0 + k1) / 2, X = backX(sd, km), sa = sAt(k0), sb = sAt(k1), L = sb - sa;
  pave(k0, k1, sd, X + .1, X + 34, .12, flatCol('#b4b2aa'));
  lot(km, sd, X + 12); const cw = 16, cd = 10;
  P('box', '#f2f2ee', 0, 5.0, 0, cd, .9, cw); P('box', '#2a6a4a', -cd / 2 - .02, 4.85, 0, .05, .22, cw); P('box', '#f2f2ee', 0, 5.5, 0, cd - .6, .1, cw - .6); P('cone4', '#6a6e74', 0, 6.1, 0, (cd - 1) / 1.414, 1.1, (cw - 1) / 1.414);
  P('box', '#fff8e0', 0, 4.53, 0, cd - .4, .04, cw - .4);
  for (const z of [-4, 4]){ P('box', '#c8c6c0', 0, .2, z, 7, .3, 1.4); for (const x of [-2.4, 2.4]){ P('box', '#e8e8e4', x, 1.1, z, .55, 1.7, .9); P('box', '#2a6a4a', x, 1.75, z, .58, .3, .92); P('box', '#1c1c1e', x - .29, 1.2, z, .02, .5, .6); } for (const x of [-3.2, 0, 3.2]) P('box', '#f2f2ee', x, 2.5, z, .35, 4.7, .35); }
  car(-1.4, -5.8, 0, '#b8bcc0'); car(1.6, 1.8, Math.PI, '#24365c');
  lot(km + .3, sd, X + 27); P('box', 'stucco#d8c8a8', 0, 2.2, 0, 9, 4.4, 16); P('box', '#2a6a4a', -4.55, 3.9, 0, .06, .7, 16); P('box', '#e8e4da', -4.6, 4.45, 0, .1, .3, 16.2); P('box', 'glass', -4.55, 1.55, 2, .06, 2.4, 7); P('box', '#3a3a3a', -4.56, 1.2, -3.5, .06, 2.3, 1.8);
  P('box', sign('FOOD MART', '#2a6a4a', '#f4f2ea', 'bold 24px Arial, sans-serif'), -4.6, 3.9, 2, .05, .55, 4);
  lot(k0 + .45, sd, X + 4.2); P('box', '#7a7468', 0, .35, 0, .6, .7, 1.7); P('box', '#3a3c40', 0, 1.9, 0, .3, 2.4, 1.5); P('box', signMat('dtFuel', 96, 128, (g, w, h) => { g.fillStyle = '#2a6a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ea'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('FUEL', w / 2, 26); ['3.09', '3.49', '3.89'].forEach((t, i) => { g.fillStyle = '#141416'; g.fillRect(8, 38 + i * 29, w - 16, 24); g.fillStyle = '#ff4a2a'; g.font = 'bold 20px monospace'; g.fillText(t, w / 2, 57 + i * 29); }); }), -.17, 2.0, 0, .05, 1.95, 1.38);
  // the tan office building behind (the photos show it over the canopy)
  lot(km - .2, sd, X + 48); stack('brk#c8b088', 0, 0, 0, 16, 11, 22, 3.6); P('box', '#e8e0cc', -.1, 11.2, 0, 16.3, .45, 22.3); grid(-8, 2.2, 0, 20, 8, 3, 3.6, 1.2, 1.8, '#f2ecd8');
  for (let z = -L / 2; z < L / 2; z += rr(3, 5)){ lot(km, sd, X + 35); P('blob', '#3c5a2c', 0, .6, z, 1, .7, 1, 0, rng() * 3, 0); }
}
// The shingled Victorian (4.6 to 7.4): two front gables over a porch on black and white posts, grey shingle walls with
// white trim, a picket fence on a low rock-faced wall along the walk, hedges; the big oak by Gadsden.
function shingleHouse(){
  const sd = 1, km = 6, d = 13, X = backX(sd, km) + 7 + d / 2; lot(km, sd, X);
  house({w:15, d, fl:2, wall:'#8e9294', mat:'shing', trim:'#f4f4f0', roof:'side', rise:3.6, raise:1.0, porch:'full', cols:'post', rail:true, pd:2.6, rc:'shing#3a3c40', door:'#1c1c1e', chimney:true});
  for (const z of [-4.2, 3.6]){ P('gable', 'shing#8e9294', -d / 2 + .2, 1 + 5.8, z, 5.6, 2.8, .4, 0, Math.PI / 2, 0); P('box', '#f4f4f0', -d / 2 + .05, 1 + 5.85, z, .08, .14, 5.8); for (const sg of [-1, 1]) P('box', 'shing#3a3c40', -d / 2 + 1.1, 1 + 7.3, z + sg * 1.55, 2.6, .12, 3.6, sg * .78, 0, 0); P('box', '#f4f4f0', -d / 2 + .02, 1 + 7.3, z, .08, 1.1, 1.3); P('box', 'glass', -d / 2 - .01, 1 + 7.3, z, .06, .9, 1.1); }
  P('box', '#1c1c1e', -d / 2 - 2.6 + .25, 1 + 2.75, 0, .08, .3, 14.4);   // the black frieze over the porch
  P('box', '#c8a060', -d / 2 - 1.3, 1 + 2.4, 4.6, 2.2, .06, 3.6, 0, 0, .28); P('box', '#8a3a2a', -d / 2 - 1.3, 1 + 2.42, 4.6, 2.2, .07, .5, 0, 0, .28);   // a striped awning on the side bay
  const xw = -X + backX(sd, km) + .3; rockWall(xw, -9.5, 9.5, .55); fenceRun('picket', xw + .35, -9.5, 9.5, 1.0);
  hedgeZ(xw + 1.1, -9, -1.2, 1.0); hedgeZ(xw + 1.1, 1.2, 9, 1.0); P('box', '#cfc8b8', (xw + (-d / 2 - 2.6)) / 2, .13, 0, Math.abs(xw + d / 2 + 2.6), .05, 1.3);
  for (let i = 0; i < 3; i++) P('box', '#b8b2a6', xw + .2, .14 + i * .12, 0, .4, .12, 1.4);
  liveOak(sAt(7.35), sd * (backX(sd, 7.35) + 2.6), 1.5, .9, 0); crape(sAt(4.9), sd * (backX(sd, 4.9) + 3));
}
// The lawn of oaks along the west fork (8.7 to 14.6): brick paths, a little plaza with clipped hedges, acorn lamps,
// low brick buildings beyond.
function westLawn(){
  const sd = 1;
  for (const [k, x, sz] of [[9.2, 12, 1.3], [10.1, 24, 1.2], [11.4, 15, 1.35], [12.6, 26, 1.15], [13.4, 11, 1.25], [14.2, 20, 1.1], [9.6, 36, 1.0], [12.0, 40, 1.1]]) liveOak(sAt(k), sd * x, sz, .7, 0);
  const pv = flatMap(TXDref.pavers);
  vstrip(sAt(10.7), sAt(11.5), backX(sd, 11) + .1, backX(sd, 11) + 9, .125, pv, 'm', 'm', 2.4);
  lot(11.1, sd, backX(sd, 11) + 5); for (const z of [-3.6, 3.6]){ P('box', '#34502a', 0, .45, z, 6, .9, 1.2); for (let x = -2.6; x <= 2.6; x += 1.3) P('blob', '#3c5a2c', x, .9, z, .7, .3, .7, 0, rng() * 3, 0); }
  P('box', '#3a2a22', 3.6, .45, 0, .5, .5, 2); P('box', '#7a5a3a', 3.6, .75, 0, .6, .08, 2);   // a bench
  quad(sAt(12.9), backX(sd, 12.9) + .1, 34, -1, 1, .125, pv, 2.4);
  for (const k of [9.4, 11.0, 12.6, 14.0]){ fr(sAt(k), sd * (backX(sd, k) + .7)); acorn(); }
  for (const [k, w] of [[9.3, 20], [11.8, 26], [14.3, 14]]){ lot(k, sd, 52); stack('brk#9a5040', 0, 0, 0, 12, 4.4, w, 4.4); P('box', '#8f8c86', 0, 4.5, 0, 12.2, .2, w + .2); grid(-6, 2, 0, w - 2, Math.round(w / 3.4), 1, 0, 1.3, 1.6, '#e8e4da'); }
}
// Palms over a clipped hedge on a low wall, a low brick building behind (15.6 to 17.6).
function palmHedge(){
  const sd = 1, km = 16.6, a = sAt(15.65), b = sAt(17.6), L = b - a, xw = backX(sd, km) + .3; lot(km, sd, 0);
  P('box', '#c9c3b4', xw, .3, 0, .4, .6, L); hedgeZ(xw + .7, -L / 2, L / 2, 1.5, 1.2);
  for (const kk of [15.9, 16.4, 17.2]) sabal(sAt(kk), sd * (xw + rr(2.5, 4)));
  lot(km, sd, xw + 14); P('box', 'brk#9a4e3a', 0, 2.1, 0, 12, 4.2, L - 2); P('box', '#8f8c86', 0, 4.3, 0, 12.2, .2, L - 1.8); grid(-6, 2, 0, L - 4, 4, 1, 0, 1.2, 1.5, '#e8e4da');
  lot(15.75, sd, backX(sd, 15.75) + .5); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', 'spd30', 0, 2.2, 0, .6, .75, .03, 0, -Math.PI / 2, 0);
}
// A raised lawn behind a rock-faced wall along the walk: the wall, the lawn on top, the ends turned in.
function terrace(k0, k1, h, depth){
  const sd = 1, a = sAt(k0), b = sAt(k1), xw = backX(sd, (k0 + k1) / 2) + .15, coq = DTM.coq, grass = DTM.grass;
  vwall(a, b, xw, 0, h, coq, 3.2); vstrip(a, b, xw + .45, xw + depth, h, grass, 0, 4, 4, 2); vstrip(a, b, xw, xw + .45, h + .05, flatCol('#c9c1ae'), 0, 1, 4, 2);
  for (const s of [a, b]){ fr(s, sd * xw, 0, 0); rockWallX(0, depth, 0, h, .45); }
}
// The oaks on the first terrace (17.6 to 21.4) and the brick building at its back.
function oakTerrace(){
  const sd = 1; terrace(17.65, 21.3, .95, 30);
  for (const [k, x, sz] of [[18.0, 12, 1.3], [19.2, 17, 1.4], [20.4, 11, 1.2], [21.0, 22, 1.1]]) liveOak(sAt(k), sd * x, sz, .7, 0);
  for (let k = 17.9; k < 21.2; k += .55){ lot(k, sd, backX(sd, k) + 1.2, .95); shrub(0, 0, 0, rr(.45, .65)); }
  lot(18.6, sd, 40); stack('brk#a05840', 0, .95, 0, 14, 7, 22, 3.5); P('box', '#d8d0c0', -.1, 8.1, 0, 14.3, .3, 22.3); grid(-7, 3, 0, 20, 7, 2, 3.4, 1.2, 1.6, '#e8e4da');
}
// The white Victorian with the red roof up on its terrace (22.3 to 24.8): wrap porch on columns, a tower with a
// pointed cap at the corner, steps up the middle of the wall; the tall windowless block with the radio mast behind.
function redRoofHouse(){
  const sd = 1, km = 23.5, h = 1.15, d = 13; terrace(22.35, 24.75, h, 34);
  const X = backX(sd, km) + 7.5 + d / 2; lot(km, sd, X, h);
  house({w:14, d, fl:2, wall:'#f6f5f0', mat:'siding', trim:'#ffffff', roof:'hip', rise:3.6, raise:.9, porch:'wrap', cols:'round', rail:true, pd:2.6, rc:'shing#a8382c', door:'#5a2a22', chimney:true});
  const zt = down(sd) * 5.6; P('cyl', 'siding#f6f5f0', -d / 2 + 1.2, 6.2, zt, 1.7, 9.4, 1.7); P('oct', 'shing#a8382c', -d / 2 + 1.2, 12.6, zt, 2.0, 3.4, 2.0); P('sph', '#e8c050', -d / 2 + 1.2, 14.4, zt, .12, .2, .12);
  for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; if (Math.cos(a) > .3) continue; P('box', 'glass', -d / 2 + 1.2 + Math.cos(a) * 1.7, 8.6, zt + Math.sin(a) * 1.7, .06, 1.3, .7, 0, -a, 0); }
  P('gable', 'siding#f6f5f0', -d / 2 + .25, .9 + 5.8, -down(sd) * 2.5, 6, 3, .4, 0, Math.PI / 2, 0); P('box', 'glass', -d / 2 + .02, .9 + 6.9, -down(sd) * 2.5, .06, 1.1, 1);
  lot(km, sd, backX(sd, km) + .3); for (let i = 0; i < 6; i++) P('box', '#c9c1ae', .3 + i * .34, h * (i + .5) / 6, 0, .34, h * (i + 1) / 6, 2.4);   // steps up through the wall
  P('box', '#cfc8b8', 6, h + .03, 0, 7, .05, 1.4);
  for (const kk of [22.6, 24.5]) sabal(sAt(kk), sd * (backX(sd, kk) + 3)); lot(22.6, sd, backX(sd, 22.6) + 3, h); lot(24.5, sd, backX(sd, 24.5) + 3, h);
  for (let k = 22.5; k < 24.7; k += .45){ if (Math.abs(k - km) < .4) continue; lot(k, sd, backX(sd, k) + 1.1, h); shrub(0, 0, 0, rr(.45, .6)); }
  // the tall block behind: plain tan, no windows, a lattice radio mast on its roof
  lot(26.2, sd, 46); stack('stucco#d6c6a2', 0, 0, 0, 18, 21, 22, 3.5); P('box', '#c8b894', -.1, 21.2, 0, 18.4, .4, 22.4);
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) seg('#5a5e64', x, 21.4, z, x * .25, 33, z * .25, .07, .05);
  for (let y = 22.5; y < 33; y += 1.6){ const t = (y - 21.4) / 11.6, r = 1.6 - t * 1.2; for (const [ax, az, bx, bz] of [[-r, -r, r, r], [r, -r, -r, r]]){ seg('#5a5e64', ax, y, az, bx, y + 1.6, bz, .03, .03); } }
  P('cyl', '#5a5e64', 0, 34.5, 0, .05, 3, .05); P('box', '#c8282a', 0, 36.1, 0, .2, .2, .2);
  for (const [y, z] of [[28, .5], [31, -.4]]) P('cyl', '#e8e8e4', .45, y, z, .45, .2, .45, 0, 0, Math.PI / 2);
}
// The fenced lot (24.8 to 29.1): black iron fence on a concrete curb, a gate, cars; the long two-story hall with a
// red tile roof at its back along Belmont St.
function ironLot(){
  const sd = 1, km = 27, a = sAt(24.85), b = sAt(29.1), L = b - a, X = backX(sd, km);
  pave(24.85, 29.1, sd, X + .1, X + 24, .12);
  lot(km, sd, 0); const xf = X + .4; P('box', '#bdb8ac', xf, .2, 0, .35, .4, L); fenceRun('iron', xf, -L / 2, -L / 2 + L * .18, 1.4); fenceRun('iron', xf, -L / 2 + L * .18 + 6.5, L / 2, 1.4);
  lot(km, sd, X); stalls(5.8, -L / 2 + 8, L / 2 - 2, 5.2, -1, .7); stalls(11.8, -L / 2 + 3, L / 2 - 2, 5.2, 1, .55); stalls(22.2, -L / 2 + 3, L / 2 - 2, 5.2, -1, .65);
  lot(28.2, sd, X + 35); stack('stucco#dcc8a0', 0, 0, 0, 12, 6.6, 30, 3.3); roof('hip', 12, 30, 6.6, 2.4, 'btile#b8583a', '#dcc8a0', .6);
  grid(-6, 1.7, 0, 27, 9, 2, 3.3, 1, 1.5, '#f2ecd8');
}
// The white mission chapel (30.0 to 31.6): its curved gable to the street with a cross on top, an arched door, a
// round window, shrubs; the flag on its pole at the corner.
function chapel(){
  const sd = 1, km = 30.8, d = 16, w = 10, X = backX(sd, km) + 6 + d / 2, wall = 'stucco#f4f2ea'; lot(km, sd, X);
  P('box', '#b8b2a6', 0, .2, 0, d + .3, .4, w + .3); stack(wall, 0, .4, 0, d, 6.4, w, 3.2);
  roof('front', d, w, 6.8, 2.8, 'btile#b8583a', '#f4f2ea', .35); missionGeo(); mission(wall, -d / 2 - .1, 5.4, 0, w + .6, 4.4);
  P('box', '#e8e4d8', -d / 2 - .1, 10.3, 0, .2, 1.2, .2); P('box', '#e8e4d8', -d / 2 - .1, 10.55, 0, .2, .2, .7);
  const xp = -d / 2 - .1 - .175; arch(-d / 2, .4, 0, 1.8, 2.6, '#5a3a26', '#e8e2d0'); P('cyl', '#e8e2d0', xp - .05, 7.2, 0, .75, .1, .75, 0, 0, Math.PI / 2); P('cyl', 'glass', xp - .12, 7.2, 0, .55, .04, .55, 0, 0, Math.PI / 2);
  for (const z of [-3.6, 3.6]) arch(-d / 2, 1.8, z, .8, 1.8, 'glass', '#e8e2d0');
  for (let i = 0; i < 4; i++) P('box', '#d8d2c4', -d / 2 - .6 - i * .35, .3 - i * .08, 0, .35, .16, 3.2 - i * .1);
  for (const z of [-4.2, 4.2]){ P('blob', '#3c5a2c', -d / 2 - 1.6, .8, z, 1.3, 1.1, 1.3, 0, rng() * 3, 0); crape(sAt(km) + down(sd) * z, sd * (X - d / 2 - 3.4)); }
  lot(31.45, sd, backX(sd, 31.45) + 2.2); flagpole(0, 0, 9.5, flagMat());
}
const flagMat = () => signMat('dtUSA', 96, 64, (g, w, h) => { for (let i = 0; i < 13; i++){ g.fillStyle = i % 2 ? '#f4f2ee' : '#b8282e'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#1c2c64'; g.fillRect(0, 0, w * .42, h * .54); g.fillStyle = '#f4f2ee'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(3 + x * 6.4, 3 + y * 6.5, 2, 2); });
// The cream mission church (31.7 to 36): a long nave with a curved gable and a round window toward the street, a bell
// tower with a dome, a small white dome over the corner porch, a cream wing with its own curved gable, red tile
// roofs, palms and hedges, a blue notice board by the walk.
function missionChurch(){
  const sd = 1, dn = down(sd), km = 34, wall = 'stucco#ecdcb8', tile = 'btile#b8583a', d = 26, w = 14, X = backX(sd, km) + 7 + d / 2; lot(km, sd, X);
  P('box', '#b8ae98', 0, .25, 0, d + .3, .5, w + .3); stack(wall, 0, .5, 0, d, 10.5, w, 3.5);
  roof('front', d, w, 11, 4, tile, '#ecdcb8', .4); missionGeo(); mission(wall, -d / 2 - .12, 9.4, 0, w + .8, 6.4, .5);
  const xp = -d / 2 - .12 - .25; P('cyl', '#e2d2ae', xp - .05, 12.2, 0, 1.9, .1, 1.9, 0, 0, Math.PI / 2); P('cyl', 'rose', xp - .12, 12.2, 0, 1.55, .04, 1.55, 0, 0, Math.PI / 2);
  P('box', '#e2d2ae', -d / 2 - .12, 16.4, 0, .25, 1.4, .25); P('box', '#e2d2ae', -d / 2 - .12, 16.7, 0, .25, .25, .9);
  arch(-d / 2, .5, 0, 2.4, 3.2, '#5a3a26', '#e2d2ae'); for (const z of [-4.6, 4.6]) arch(-d / 2, 3.4, z, 1.2, 2.6, 'glass', '#e2d2ae');
  for (const z of [-w / 2 - .3, w / 2 + .3]) stack(wall, -d / 2 + .5, .5, z, 1.6, 13, 1.2, 3.3);   // buttress-towers at the front corners
  for (const z of [-w / 2 - .3, w / 2 + .3]){ P('sph', '#f2ead8', -d / 2 + .5, 13.9, z, .9, .9, .9); P('box', '#e2d2ae', -d / 2 + .5, 15, z, .12, .8, .12); }
  for (let i = 0; i < 5; i++) archZ(-d / 2 + 4 + i * 4.4, 4.6, dn * w / 2, dn, 1.1, 3.2, 'glass', '#e2d2ae');
  // the bell tower at the back corner toward Wright, its dome and lantern
  const xt = d / 2 - 3, zt = dn * (w / 2 + 2.2);
  stack(wall, xt, .5, zt, 5, 18, 5, 3.6); P('box', '#e2d2ae', xt, 18.6, zt, 5.4, .4, 5.4);
  for (const [nx, nz] of [[-1, 0], [0, 1], [0, -1]]) for (const k of [-1.1, 1.1]){ if (nx) P('box', '#2a2420', xt - 2.52, 15.6, zt + k, .1, 2.6, 1); else P('box', '#2a2420', xt + k, 15.6, zt + nz * 2.52, 1, 2.6, .1); }
  P('cyl', wall, xt, 19.6, zt, 2, 1.6, 2); P('sph', 'btile#c8683a', xt, 20.4, zt, 2.1, 2.2, 2.1); P('cyl', '#f2ead8', xt, 22.9, zt, .45, 1, .45); P('box', '#e2d2ae', xt, 24, zt, .12, 1.2, .12); P('box', '#e2d2ae', xt, 24.2, zt, .12, .12, .6);
  // the white dome over the porch on the corner by Wright, on short columns
  const xd = -d / 2 - 1.5, zd = dn * (w / 2 + 4.5); P('cyl', '#f2ece0', xd, 1.8, zd, 2.2, 3.6, 2.2); P('sph', '#f4f2ec', xd, 3.6, zd, 2.3, 2.1, 2.3); P('box', '#e2d2ae', xd, 6, zd, .1, .9, .1);
  for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; P('box', '#2a2420', xd + Math.cos(a) * 2.15, 1.6, zd + Math.sin(a) * 2.15, .3, 2.4, .9, 0, -a, 0); }
  // the cream wing north of the nave (toward Belmont): two floors, a curved gable with a small bell arch
  lot(32.2, sd, backX(sd, 32.2) + 5 + 7); stack(wall, 0, 0, 0, 14, 7.6, 11, 3.8); roof('hip', 14, 11, 7.6, 2.4, tile, '#ecdcb8', .5); mission(wall, -7.12, 6.6, 0, 6, 4.4, .4); arch(-7.2, 8.3, 0, 1, 1.3, '#2a2420', '#e2d2ae');
  grid(-7, 2, -3.4, 3, 1, 2, 3.4, 1, 1.6, '#e2d2ae'); grid(-7, 2, 3.4, 3, 1, 2, 3.4, 1, 1.6, '#e2d2ae');
  // grounds: palms, hedges, a notice board, a walk to the door
  for (const kk of [33.2, 35.4, 35.9]) sabal(sAt(kk), sd * (backX(sd, kk) + rr(2.5, 4.5)));
  for (let k = 32.6; k < 35.8; k += .4){ if (Math.abs(k - km) < .5) continue; lot(k, sd, backX(sd, k) + 1.5); P('blob', pickA(['#36522a', '#3c5a2c']), 0, .55, 0, .9, .55, 1.1, 0, rng() * 3, 0); }
  lot(35.2, sd, backX(sd, 35.2) + 1.2); for (const z of [-.7, .7]) P('box', '#3a3c40', 0, .7, z, .12, 1.4, .12); P('box', signMat('dtNotice', 96, 64, (g, W2, H2) => { g.fillStyle = '#1e4a8a'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#f2f0e8'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('ALL ARE', W2 / 2, 24); g.fillText('WELCOME', W2 / 2, 40); }), -.07, 1.7, 0, .06, 1, 1.6);
  lot(km, sd, backX(sd, km) + .2); P('box', '#d8d2c4', (7 - 1.6) / 2, .14, 0, 7 - 1.4, .05, 2.4);
}
// Past Wright St on the right: the corner shop with red awnings on a brick corner plaza, then a mission-style hall
// behind angled parking (37 on).
function pastWright(){
  const sd = 1, X = backX(sd, 37.5);
  lot(37.55, sd, X + .1 + 7); stack('stucco#e4d4b4', 0, 0, 0, 14, 7.4, 13, 3.7); P('box', '#d0c09c', -.1, 7.7, 0, 14.3, .5, 13.3); grid(-7, 5.4, 0, 11, 4, 1, 0, 1.1, 1.6, '#f2ecd8');
  for (let i = 0; i < 3; i++){ const z = -4.3 + i * 4.3; P('box', 'glass', -7.05, 1.6, z, .06, 2.4, 3); P('box', '#b8282a', -7.9, 2.95, z, 1.8, .08, 3.4, 0, 0, .35); P('box', '#a8222a', -8.75, 2.65, z, .04, .4, 3.4); }
  P('box', sign('CAFE  &  BAKERY', '#e4d4b4', '#8a1e22', 'bold 24px Georgia, serif'), -7.06, 4, 0, .05, .7, 6);
  pave(36.95, 37.0 + .3, sd, X + .1, X + 7, .125, flatMap(TXDref.pavers));
  crape(sAt(37.1), sd * (X + 1.6)); fr(sAt(37.25), sd * (X + .6)); acorn();
  const X2 = backX(sd, 39.4); lot(39.4, sd, X2 + 3 + 8); stack('stucco#ecdcb8', 0, 0, 0, 16, 7.4, 24, 3.7); roof('hip', 16, 24, 7.4, 2.2, 'btile#b8583a', '#ecdcb8', .5); missionGeo(); mission('stucco#ecdcb8', -8.12, 6.2, 0, 10, 3.6, .4);
  for (let i = 0; i < 5; i++) arch(-8.1, .1, -8 + i * 4, 2.6, 2.4, '#3a3028', '#e2d2ae');
}

// The bronze: a horse up on its hind legs, a rider in a cocked hat with his arm out. One merged shape, about 4 m tall.
export function horseGeo(){
  if (GEO.dtHorse) return;
  const parts = [], add = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); parts.push(g.index ? g.toNonIndexed() : g); };
  const B = (rx, ry, rz) => new THREE.SphereGeometry(1, 10, 7).scale(rx, ry, rz), C = (r0, r1, h) => new THREE.CylinderGeometry(r1, r0, h, 7);
  add(B(.45, .5, 1.1), 0, 1.6, 0, -.75);                                 // barrel, reared up
  add(C(.28, .2, .9), 0, 2.45, -.62, -.25); add(B(.18, .2, .42), 0, 2.85, -.95, -.6);   // neck, head
  for (const sx of [-1, 1]){ add(C(.1, .08, 1.1), sx * .2, .55, .45, .15); add(C(.09, .07, .7), sx * .2, 1.65, -.75, -1.3); add(C(.06, .06, .5), sx * .2, 1.35, -1.05, -.2); }   // hind legs down, forelegs tucked
  add(C(.12, .04, .8), 0, 1.0, .85, .9);                                 // tail
  add(C(.17, .2, .7), 0, 2.55, -.05, -.2); add(B(.13, .15, .13), 0, 3.05, -.12); add(C(.05, .3, .12), 0, 3.22, -.12);   // rider: torso, head, hat
  add(C(.05, .045, .7), .32, 2.85, -.35, -1.1, 0, -.5);                  // the arm out
  for (const sx of [-1, 1]) add(C(.07, .06, .6), sx * .3, 2.15, -.1, -.6);
  const g = mergeGeoms(parts); GEO.dtHorse = g;
}
const mergeGeoms = list => { const pos = []; for (const g of list){ const p = g.attributes.position; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };

// ---------------------------------------------------------------- the corners at Cervantes, the back rows, the far end
function cervantes(){
  // the white bank with columns on the north-west corner, behind the start; a white two-story block on the north-east
  lot(-.2, 1, 26); stack('stucco#f2f0ea', 0, 0, 0, 16, 7.6, 20, 3.8); P('box', '#e4e2dc', -.1, 8, 0, 16.4, .8, 20.4); P('box', '#f4f4f0', -8.7, 7.3, 0, 1.4, .5, 14);
  for (let i = 0; i < 6; i++) P('cyl', '#f4f4f0', -8.9, 3.6, -6.25 + i * 2.5, .32, 7.2, .32); P('box', 'glass', -8.05, 2.4, 0, .06, 3.4, 9);
  lot(-.4, -1, 24); stack('stucco#eeeae0', 0, 0, 0, 14, 7, 18, 3.5); P('box', '#8f8c86', 0, 7.1, 0, 14, .2, 18); grid(-7, 1.8, 0, 16, 5, 2, 3.4, 1.4, 1.7, '#ffffff');
  // Cervantes itself runs off both ways: its far curbs and walks
  const x = XSref.find(q => q.name === 'E CERVANTES ST');
  for (const sd of [-1, 1]) for (const zz of [-1, 1]){ fr(x.s + zz * (x.hw + 1.4), 0); P('box', '#c9c6bd', sd * 60, .07, 0, 100, .14, 2.6); }
}
// Behind the frontage: the next row of roofs and trees, so the hill does not end at the lots.
function backRows(len){
  for (const sd of [-1, 1]) for (let s = -30; s < len + 40; s += rr(7, 12)){
    const k = stopAt(s); if (sd < 0 && k > 7 && k < 15.5) continue;   // the square
    if (rng() < .5){ fr(s, sd * rr(64, 78), 0, rr(-.2, .2)); const w = rr(8, 14), d = rr(9, 13), h = rr(3.4, 7.5); P('box', pickA(['#d9d3c2', '#c9c2ae', '#e8e4d8', 'brk#9a5040', 'stucco#e4d4b4', '#f2f0ea']), 0, h / 2, 0, d, h, w); if (rng() < .6) P('cone4', pickA(['#4a4a4e', '#5a4a40', 'btile#a8503a', '#6a6e74']), 0, h + 1, 0, (d + .8) / 1.414, 2, (w + .8) / 1.414); else P('box', '#8f8c86', 0, h + .1, 0, d, .2, w); }
    backdrop(s, sd * rr(84, 110));
  }
}
let DTM = null, XSref = [];
export function buildBlocks(len, TXD, mats, XS){
  TXDref = TXD; DTM = mats; XSref = XS;
  motel(); church(); churchLawn(); shopRow(); whiteOffice(); lawnAndTall(); brickOffice(); galleryHouse(); wrightCorner();
  gasStation(); shingleHouse(); westLawn(); palmHedge(); oakTerrace(); redRoofHouse(); ironLot(); chapel(); missionChurch(); pastWright();
  cervantes(); backRows(len);
  // parked cars along the far curb below La Rua, where the drive shows the parking lane
  for (let k = 22.4; k < 35.8; k += rr(.9, 1.6)){ const s = sAt(k); if (XSref.some(x => Math.abs(s - x.s) < x.hw + 3)) continue; fr(s, leftCurb(k) + 1.15, 0, Math.PI); if (rng() < .75) car(0, 0, 0); }
  void LAST; void seg;
}
