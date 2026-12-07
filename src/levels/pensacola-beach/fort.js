// The last stretch of Fort Pickens Rd, rebuilt stop by stop from Adam's detail drive (fort_pickens_detail_stretch.zip,
// 37 stops about 30 m apart, a left / center / right shot each): the parking loop in the pine flatwoods, the marsh
// ponds, the gate through the fort's outer brick wall, the fort's south wall and bastions on the right with the
// outwork and the long concrete seawall on the left, the fenced concrete batteries, the intersection, then the
// north road past the visitor center to the lot, green rail and fishing pier on Pensacola Bay.
// Places are given by stop number (stopS(k), fractions allowed), so each can be checked against its photo.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tr, frame } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { P, seg, fr, ground, flat, TX } from '../12th-avenue/kit.js';
import { C, lotFrame, sign, car, fenceX } from '../12th-avenue/buildings.js';
import { reeds } from '../scenic-highway/zones.js';
import { F, SH, PT, overwash } from './terrain.js';
import { FLORA, scatter } from './flora.js';
import { palm } from './town.js';
import { stopS } from './route.js';

const BROWN = '#5a3e2a', CONC = ['#8a8880', '#7c7a72', '#94928a', '#6e6c66'], DCONC = ['#4a4a48', '#55544f', '#3e3e3c', '#605e58'], SEAW = ['#6e6c66', '#7a7870', '#62605a', '#84827a'];
const BRICK = ['brk#845a4a', 'brk#74503f', 'brk#8e6654', 'brk#7c5646', 'brk#8a6a5c'], DARK = ['brk#5a4238', 'brk#4e3a32', 'brk#66483c', 'brk#584038'], CAP = ['#b8b4a8', '#a8a498', '#c4c0b4'];
const GRASSC = ['#84a04e', '#8aa654', '#7c9a4c', '#94a458'], TURF = ['#9aa868', '#a2ac70'], VINE = ['#4a6a30', '#587a36', '#3f5c2c'];
const L = -1, R = 1;

// A flat textured patch in the road frame at s: centered cx meters right of the road center and cv meters ahead,
// w across and l along, y above the road surface, turned ry.
const SM = {};
function slab(s, cx, cv, w, l, y, tx, tint = '#ffffff', ry = 0){
  frame(s, 0); const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 9.6, u.getY(i) * l / 9.6);
  if (ry) g.rotateY(ry); g.translate(cx, y, -cv); g.applyMatrix4(FR);
  const map = TX[tx] || PT[tx], k = tx + tint; ground(g, SM[k] ||= (map ? new THREE.MeshLambertMaterial({map, color:tint}) : flat(tx)));
}
// A band of ground that follows the road from s0 to s1 between the offsets fa(t) and fb(t), t = 0..1 (ponds).
function ribbon(s0, s1, fa, fb, y, col){
  const pos = [], idx = [], n = Math.max(2, Math.ceil((s1 - s0) / 2.5));
  for (let i = 0; i <= n; i++){ const t = i / n; at(s0 + (s1 - s0) * t); for (const o of [fa(t), fb(t)]) pos.push(tp.x + tr.x * o, tp.y + y, tp.z + tr.z * o); if (i < n){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); ground(g, flat(col));
}
// A masonry wall along the points [[x, z], ...] of the current frame, h high. The outside face is on the right of the
// direction of travel along the points when face = 1. Options: th, cols, panel (m), ports (every n-th panel has an
// embrasure), stain, vine, grass (m of turf behind the top), jag (ragged top), cap.
function wallRun(pts, h, o = {}){
  const th = o.th ?? 1.4, face = o.face ?? 1, cols = o.cols || BRICK, y0 = o.y0 ?? -1.6;
  for (let i = 0; i < pts.length - 1; i++){
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / (o.panel ?? 5))), ry = Math.atan2(dx, dz), nx = dz / len * face, nz = -dx / len * face, l = len / n;
    for (let k = 0; k < n; k++){
      const t = (k + .5) / n, cx = x0 + dx * t, cz = z0 + dz * t, hh = h + (o.jag ? rr(-o.jag, o.jag) : 0), fx = cx + nx * (th / 2 + .03), fz = cz + nz * (th / 2 + .03);
      P('box', pickA(cols), cx, y0 + (hh - y0) / 2, cz, th, hh - y0, l + .03, 0, ry, 0);
      if (o.cap !== false) P('box', pickA(CAP), cx, hh + .1, cz, th + .25, .22, l + .05, 0, ry, 0);
      if (o.ports && k % o.ports === 0) P('box', '#141416', fx, o.portY ?? hh * .36, fz, .06, .8, .6, 0, ry, 0);
      if (o.stain && rng() < o.stain) P('box', pickA(['#5a4a40', '#6a5a50', '#4e4038', '#7a6a5e']), fx, hh * rr(.5, .9), fz, .05, rr(.4, 1.5), rr(.4, 1.3), 0, ry, 0);
      if (o.vine && rng() < o.vine){ const r = rr(1, 2.2); P('blob', pickA(VINE), fx, hh - rr(.2, 1.8), fz, r * 1.2, r, .35, 0, ry + Math.PI / 2, 0); }
      if (o.grass){ P('box', pickA(GRASSC), cx - nx * (o.grass / 2 + th / 2 - .1), hh + .2 + i * .02, cz - nz * (o.grass / 2 + th / 2 - .1), o.grass, .5, l + .4, 0, ry, 0); if (rng() < .8) P('tuft', pickA(GRASSC), cx - nx * rr(.3, 2), hh + .45, cz - nz * rr(.3, 2), rr(.9, 1.6), rr(.5, 1), rr(.9, 1.6), 0, rng() * 6, 0); }
    }
  }
}
const post = (x, z, h = 2.2, c = '#9ea2a6') => P('cyl', c, x, h / 2, z, .035, h, .035);
const utilBox = (s, x) => { fr(s, x, 0, rr(-.3, .3)); P('box', '#2f8a4a', 0, .5, 0, .8, 1, .6); P('box', '#27763e', 0, 1.03, 0, .86, .06, .66); };
const marker = (s, x, c = '#3a9a5a') => { fr(s, x); P('box', c, 0, .6, 0, .09, 1.2, .03); };
function stopSign(s, x, face = 0){ fr(s, x, 0, face); post(0, 0, 2.3, BROWN); P('cyl', 'stop', 0, 2.1, -.06, .4, .03, .4, Math.PI / 2, 0, 0); }
function noEntry(s, x, face = 0){ fr(s, x, 0, face); post(0, 0, 2.2, BROWN); P('cyl', '#c8282a', 0, 2, -.06, .38, .03, .38, Math.PI / 2, 0, 0); P('box', '#f4f4f0', 0, 2, -.09, .5, .12, .02); }
function board(s, x, text, w = 2.4, face = 0, y = 1.5){ fr(s, x, 0, face); for (const u of [-w / 2 + .12, w / 2 - .12]) P('box', BROWN, u, y / 2 + .2, 0, .12, y + .4, .12); P('box', sign(text, BROWN, '#f2ead0'), 0, y, -.07, w, .62, .06, 0, 0, C.dmg ? rr(-.04, .04) : 0); }
function whiteHouse(w, d, fl = 1, rc = 'shing#5a5e62'){ const h = fl * 3; P('box', '#c9c6bd', 0, .25, 0, d + .4, .5, w + .4); P('box', 'siding#f2f0ea', 0, .5 + h / 2, 0, d, h, w); P('cone4', rc, 0, .5 + h + 1.3, 0, d / 1.414 * 1.22, 2.6, w / 1.414 * 1.22); for (let z = -w / 2 + 1.6; z < w / 2 - 1; z += 2.6) for (let k = 0; k < fl; k++) P('box', 'glass', -d / 2 - .03, 2 + k * 3, z, .06, 1.3, 1); }

export function fortStretch(NOPILE){
  const rh = W.rh, X0 = rh + SH, len = W.T.len, st = stopS, dmg = C.dmg;

  // ---- stops 0-4: pine flatwoods; a sandy parking loop on the right ----
  { const a = st(-.6), b = st(4.6), s1 = st(.7), s2 = st(2.1), lp = s2 - s1;
    scatter(a, b, L, {pine:3.4, fan:4, scrub:3, thicket:1.2, tuft:6}, {x0:X0 + 2.5, x1:72, bias:1.2}); scatter(a, b, L, {tuft:5, dry:2}, {x0:X0 + .6, x1:X0 + 6});
    scatter(a, b, R, {tuft:5, dry:4, fan:.6}, {x0:X0 + .6, x1:rh + 34}); scatter(a, st(-.1), R, {pine:2, scrub:2}, {x0:X0 + 4, x1:rh + 34}); scatter(st(2.6), b, R, {pine:2.2, scrub:3, fan:2}, {x0:X0 + 3, x1:rh + 34});
    scatter(a, b, R, {pine:2.4, scrub:3, thicket:1, fan:2, oak:.25}, {x0:rh + 36, x1:88, bias:1});
    for (const s of [s1, s2]) slab(s, rh + 10.4, 0, 21.2, 5.4, .03, 'asph', '#b4b4b8'); slab((s1 + s2) / 2, rh + 23.4, 0, 5.4, lp + 5.4, .03, 'asph', '#b4b4b8');
    slab((s1 + s2) / 2, rh + 36, 0, 20, lp + 14, .02, 'wsand', '#f1eee2');
    board(st(.25), X0 + 2.2, 'PARKING', 1.6, -.5, 1.3); noEntry(s2 + 3.6, X0 + 2.6, Math.PI);
    lotFrame((s1 + s2) / 2, R, rh + 28.6); car(0, -3, rr(-.06, .06), '#e8e8e6', true); if (rng() < .7) car(.2, 5, Math.PI + rr(-.06, .06));
    P('box', '#9a8a70', 9, .75, 2, 1.8, .07, .8, 0, .4, 0); P('box', '#8a7a62', 9, .4, 2, 1.5, .06, 1.7, 0, .4, 0); P('cyl', '#3a3a3a', 6.5, .45, -6, .32, .9, .32);
    NOPILE.push([s1 - 5, s2 + 6, R]);
    FLORA.sabal(st(4.1), X0 + 5); utilBox(st(4.2), X0 + 3.4);
  }
  // ---- stops 5-9: the marsh. Open ponds with rushes behind a shrub hedge on the left, a grass meadow on the right ----
  { const a = st(4.6), b = st(9.6);
    for (const [k0, k1, wd, near] of [[4.8, 6.5, 30, 15], [6.6, 8.3, 34, 13.5], [8.6, 9.5, 14, 17]]){
      const s0 = st(k0), s1 = st(k1), fa = t => -(near + 2.5 * Math.sin(t * 9 + k0)), fb = t => -(near + 3 + wd * Math.pow(Math.sin(Math.PI * t), .55) * (1 + .18 * Math.sin(t * 13 + k0)));
      ribbon(s0 - 1.5, s1 + 1.5, t => fa(t) + 1.6, t => fb(t) - 2.4, -.2, '#e9e5d6'); ribbon(s0, s1, fa, fb, -.13, '#5b93ad'); ribbon(s0 + 4, s1 - 4, t => fa(t) - 3, t => fa(t) - 3 - (fa(t) - fb(t) - 6) * .5, -.115, '#7fb4c6');
      for (let s = s0; s < s1; s += rr(1.6, 3.2)){ const t = (s - s0) / (s1 - s0); reeds(s, (rng() < .5 ? fa(t) + rr(.3, 1.6) : fb(t) - rr(.3, 2.2)), rr(.7, 1.1)); if (rng() < .3) reeds(s, fa(t) + (fb(t) - fa(t)) * rr(.2, .8), .6); }
    }
    scatter(a, b, L, {thicket:1.3, scrub:3, tuft:5, fan:.8}, {x0:X0 + .8, x1:12.5, bias:1}); scatter(a, b, L, {tuft:11, dry:6, scrub:1}, {x0:50, x1:118, bias:1}); scatter(a, b, L, {pine:1.3, oak:.3, thicket:1}, {x0:96, x1:128, bias:1});
    scatter(a, b, R, {tuft:10, dry:7, scrub:1.3, pine:.28, thicket:.3}, {bias:1.2}); scatter(a, b, R, {pine:1.6, oak:.3}, {x0:70, x1:90, bias:1});
    fr(st(7), X0 + 1.5); post(0, 0, 2.3, BROWN); P('box', sign('SPEED LIMIT 25', '#f4f4f0', '#1a1a1a', 'bold 20px Arial, sans-serif'), 0, 2, -.06, .7, .85, .04);
    ribbon(st(8.7), st(9.6), t => 17 + 2 * Math.sin(t * 7), t => 20 + 9 * Math.sin(Math.PI * t), -.14, '#5b93ad'); for (let s = st(8.7); s < st(9.6); s += 2.4) reeds(s, rr(15, 17), .8);
    FLORA.sabal(st(9), X0 + 7);
  }
  // ---- stops 10-12: scrub and grass, the road climbing to the fort; the outer walls show on the skyline ----
  { const a = st(9.6), b = st(12.9);
    scatter(a, st(11.2), L, {thicket:2.6, scrub:4.5, tuft:6, oak:.3}, {x0:X0 + .8, bias:1.2}); scatter(st(11.2), b, L, {tuft:9, dry:5, scrub:1.2, pine:.2});
    scatter(a, b, R, {tuft:9, dry:5, scrub:2, pine:.35, thicket:.4}, {bias:1.3});
    utilBox(st(12), -(X0 + 6)); for (const k of [0, 1.2, 2.4]){ fr(st(12) + k, X0 + 5.5); P('cyl', '#f2f2ee', 0, .45, 0, .05, .9, .05); }
  }
  // ---- stops 13-14: the gate. The road passes between two brick pillars in the outer wall; turf banks run up to the wall on both sides ----
  { const s = st(13.85), px = rh + 3.4;
    lotFrame(s, R, 0);
    for (const sg of [-1, 1]){ const x = sg * px; P('box', pickA(BRICK), x, .9, 0, 1.6, 4.6, 1.6); P('box', BRICK[1], x, 3.12, 0, 1.85, .26, 1.85); P('box', CAP[0], x, 3.36, 0, 2.05, .22, 2.05); P('box', CAP[1], x, 3.54, 0, 1.3, .14, 1.3); if (dmg && sg > 0) for (let i = 0; i < 7; i++) P('box', pickA(BRICK), x + rr(-2.4, 1.6), .15, rr(-2.6, 2.6), rr(.3, .7), rr(.2, .4), rr(.3, .7), rr(-.3, .3), rng() * 3, 0); }
    wallRun([[px + .7, 0], [56, 13]], 2.7, {th:.9, stain:.35}); wallRun([[-64, 6], [-px - .7, 0]], 2.7, {th:.9, stain:.35});
    P('sph', TURF[0], 34, -.6, 10, 27, 3.1, 10, 0, -.29, 0); P('sph', TURF[1], 37, -.6, 2.5, 24, 2.6, 8, 0, -.29, 0);
    P('sph', TURF[0], -38, -.6, 7, 30, 3.1, 10, 0, .1, 0); P('sph', TURF[1], -39, -.6, -1, 27, 2.6, 8, 0, .1, 0);
    for (let i = 0; i < 26; i++){ const sg = rng() < .5 ? -1 : 1, x = sg * rr(11, 56); P('tuft', pickA(GRASSC), x, 1.4 + rr(0, 1), rr(-4, 12), rr(.9, 1.6), rr(.5, 1), rr(.9, 1.6), 0, rng() * 6, 0); }
    utilBox(s + 7, X0 + 4.5); NOPILE.push([s - 7, s + 7, 0]);
  }
  // ---- stops 15-20, right: Fort Pickens. The south-east bastion comes to a point by the road, then the casemated
  //      curtain with its gun ports, the dark south-west bastion, and the west wall running away north ----
  { const Z = pts => pts.map(([u, v]) => [u, -v]);                                   // (meters from the road center, meters ahead) -> frame x, z
    // the south-east bastion: its long face runs beside the road from just behind stop 15 to stop 16 (photos 47, 48, 51)
    lotFrame(st(15.4), R, 0);
    wallRun(Z([[66, -30], [18.5, -21], [19.5, 19], [35, 22]]), 7.4, {stain:.6, grass:9, vine:.14});
    P('sph', '#7c9a4c', 34, 7.2, 2, 13, 2.8, 19); for (let i = 0; i < 5; i++){ const r = rr(1.2, 2.2); P('blob', pickA(VINE), rr(24, 40), 9.4 + rr(0, .8), rr(-14, 14), r, r * .6, r, 0, rng() * 3, 0); }
    // the casemated curtain, set back, with its row of gun ports (photos 51, 54)
    lotFrame(st(17), R, 0);
    wallRun(Z([[36, -27], [37, 26]]), 6, {ports:1, stain:.5, vine:.35, grass:7, portY:1.9});
    P('box', '#869a52', 82, 5.1, -4, 88, .6, 132);                                                          // the parade and ramparts behind the walls
    for (let z = -30; z < 30; z += 6) P('box', pickA(DCONC), 76, 8, z + 3, 12, 5.4, 6.02); P('box', DCONC[2], 78, 12, 18, 3.6, 3, 3.6);   // Battery Pensacola, black concrete inside
    P('cyl', '#e8e8e4', 58, 12.6, -6, .09, 14, .09); P('box', 'usflag', 59.6, 18.5, -6, 2.8, 1.7, .05);
    for (const [x, z] of [[56, 34], [64, -40], [96, -10]]){ const r = rr(3, 4.4); seg('#4a4038', x, 5.4, z, x + 1.4, 8.2, z + 1, .4, .25); for (let i = 0; i < 4; i++) P('blob', pickA(['#46682e', '#3d5c2c', '#527636']), x + 1.5 + rr(-2.5, 3.5), 8.6 + rr(0, 1.4), z + 1 + rr(-3, 3), r, r * .55, r, 0, rng() * 3, 0); }
    if (dmg){ for (let i = 0; i < 12; i++) P('box', pickA(BRICK), 35 + rr(-2.6, 0), .1, rr(-3.5, 3.5), rr(.4, 1), rr(.3, .5), rr(.4, 1), rr(-.3, .3), rng() * 3, 0); P('box', '#1a1614', 37.3, 5.5, 0, .1, 1.4, 4.4); }   // a stretch of parapet came down
    // the south-west bastion: a tall, dark, weathered face beside the road at stop 19, then the west wall running away north (photos 56, 60, 63)
    lotFrame(st(19), R, 0);
    wallRun(Z([[37, -24], [22, -17], [23, 15], [62, 30], [132, 22]]), 8, {cols:['brk#6a6460', 'brk#5e5a56', 'brk#746c66', 'brk#66605a'], jag:.3, ports:2, stain:.8, grass:8, portY:2.6});
    P('sph', '#84a04e', 34, 7.9, 2, 9, 2.4, 13);
    marker(st(16.2), X0 + 9); marker(st(19), X0 + 8); utilBox(st(14.6), X0 + 6);
    scatter(st(14.2), st(20.5), R, {tuft:6, dry:3}, {x0:X0 + .8, x1:17, bias:1});
  }
  // ---- stops 14-16, left: the grassed dry ditch with its low brick counterscarp walls, and the outwork at the road's edge ----
  { lotFrame(st(15), L, 0);
    wallRun([[21, -10], [18, 12], [16.5, 30]], 1.25, {th:.8, cols:DARK, face:-1, panel:4, cap:false}); wallRun([[66, -30], [60, 20], [50, 64]], 1.7, {th:.8, cols:DARK, face:-1, cap:false});
    scatter(st(14.1), st(15.8), L, {tuft:7, dry:4}, {x0:X0 + .8, x1:60, bias:1});
    const s = st(16.05); lotFrame(s, L, X0 + 7.2);
    P('box', pickA(DARK), 0, 1, 0, 12, 4.4, 13); P('box', DARK[1], -6.3, .5, 0, .8, 3.4, 14); P('box', GRASSC[1], .6, 3.3, 0, 10.6, .4, 12.2, 0, 0, .09); P('box', CAP[1], -5.6, 3.3, 0, 1.2, .2, 13.2);
    for (const x of [-2.6, 2.4]){ P('box', '#141210', x, 1.1, 6.56, 2.6, 2.2, .1); P('cyl', '#141210', x, 2.2, 6.56, 1.3, .1, 1.3, Math.PI / 2, 0, 0); for (let i = 0; i <= 6; i++){ const an = i / 6 * Math.PI; P('box', i % 2 ? '#7a5a4c' : '#5c4238', x + Math.cos(an) * 1.5, 2.2 + Math.sin(an) * 1.5, 6.6, .5, .5, .14, 0, 0, an); } }
    for (let k = 0; k < 9; k++) P('box', pickA(DARK), -5.4 + k * .95, (k + 1) * .18 - .5, -7.7, .97, (k + 1) * .36 + 1, 2.4);
    P('box', DARK[2], 3.6, 2, -7.7, 1, 4.8, 2.6); for (let i = 0; i < 5; i++) P('tuft', pickA(GRASSC), rr(-4, 5), 3.5 + rr(0, .4), rr(-5, 5), rr(.9, 1.5), rr(.5, .9), rr(.9, 1.5), 0, rng() * 6, 0);
    if (dmg) for (let i = 0; i < 6; i++) P('box', pickA(DARK), -7.4 + rr(-.6, .6), .12, rr(-6, 6), rr(.3, .7), rr(.2, .4), rr(.3, .7), rr(-.3, .3), rng() * 3, 0);
    NOPILE.push([s - 9, s + 9, L]);
  }
  // ---- stops 17-28, left: the concrete seawall beside the road, scrub and then white sand flats to the Gulf beyond it ----
  { const OFF = [[16.4, 15], [17, 13.5], [18, 12], [19, 9.5], [20, 6], [21, 4.6], [22, 4.8], [23, 6], [24, 7.5], [25, 9.5], [26, 13], [27, 19], [28.2, 31]];
    const off = k => { for (let i = 1; i < OFF.length; i++) if (k <= OFF[i][0]){ const a = OFF[i - 1], b = OFF[i]; return a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0]); } return OFF[OFF.length - 1][1]; };
    for (let k = 16.4; k < 28.2; k += .11){
      const o = off(k), d = off(k + .11) - o, gone = dmg && k > 21 && rng() < .05; fr(st(k), -(X0 + o + d / 2)); if (gone) continue;
      P('box', pickA(SEAW), 0, -.15, -1.6, .85, 2.5, 3.5, 0, Math.atan2(d, 3.3), 0); if (rng() < .5) P('box', '#55534d', .44, rr(.2, .7), -1.6 + rr(-1, 1), .04, rr(.3, .8), rr(.5, 1.6), 0, Math.atan2(d, 3.3), 0);
      if (rng() < .35) FLORA.oats(st(k) + rr(0, 2), -(X0 + o + rr(-1.6, 1.8)));
    }
    scatter(st(16.6), st(28.4), L, {tuft:5, dry:4, hum:.4}, {x0:X0 + .8, x1:X0 + 9, bias:1.4});
    scatter(st(16.6), st(21), L, {scrub:5, thicket:2.4, tuft:5}, {x0:X0 + 17, x1:70, bias:1}); scatter(st(21), st(28.4), L, {tuft:3, oats:1.5, scrub:.5, hum:.8}, {x0:X0 + 12, x1:110, bias:1});
    for (const [k, u, w, l] of [[22.4, 62, 9, 16], [23.2, 80, 6, 7], [24.2, 70, 12, 5]]){ fr(st(k), -u, 0, rr(-.3, .3)); P('box', pickA(CONC), 0, .2, 0, w, 1.4, l); P('box', pickA(CONC), rr(-2, 2), .9, rr(-1, 1), w * .4, .8, l * .5); P('box', '#161618', -w / 2 - .02, .5, 0, .06, .7, 1.4); }
    { fr(st(24.05), -(X0 + off(24.05) - 1.3)); P('box', pickA(BRICK), 0, .3, 0, 1.1, 1.2, 1.1); P('box', BROWN, 0, 1.5, 0, .12, 1.4, .12); P('box', '#d8d4c4', 0, 2.1, -.08, .6, .4, .04); }
    { fr(st(26), -(X0 + off(26))); for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) P('box', '#9a8a70', sg * (.5 + i * .34), 1 - i * .3, 0, .34, .08, 1.3); P('box', '#9a8a70', 0, 1.15, 0, 1, .08, 1.3); for (const sg of [-1, 1]) P('box', '#7a6a56', sg * 1.2, .8, .65, .08, 1.6, .08); }
    { fr(st(28), -(X0 + 2.4)); P('box', BROWN, 0, 1.1, 0, .16, 2.2, .16); P('box', BROWN, 0, 1.9, .3, .9, .7, .08, .5, 0, 0); }
    if (dmg) overwash(st(20), st(26.5), L, 1.5, .7);
  }
  // ---- stops 20-33, right: open grassland, the fort walls falling behind ----
  scatter(st(20.5), st(28.5), R, {tuft:9, dry:5, scrub:.8, hum:.5}, {bias:1.25}); scatter(st(28.5), st(33.2), R, {tuft:8, dry:4, fan:1.3, scrub:.5}, {bias:1.25});
  for (const k of [24.3, 25.1, 30.1]) utilBox(st(k), X0 + (k === 25.1 ? 7 : 3)); marker(st(24.4), X0 + 1.6); marker(st(29.3), X0 + 1.4);
  // ---- stops 28.5-31, left: the vine-covered battery with its fire-control tower behind a chain-link fence and a rusty gate ----
  { const s = st(29.25); lotFrame(s, L, rh + 31);
    P('sph', '#5f7f3c', 5, -1, -2, 21, 8.4, 17); P('sph', '#6a8a44', -2, -1, -9, 13, 6, 11); for (let i = 0; i < 34; i++){ const an = rng() * 6.283, d = Math.sqrt(rng()), x = 5 + Math.cos(an) * d * 18, z = -2 + Math.sin(an) * d * 14, y = 7.6 * Math.sqrt(Math.max(0, 1 - ((x - 5) / 20) ** 2 - ((z + 2) / 16) ** 2)), r = rr(1.6, 3.2); P('blob', pickA(VINE.concat(['#52683a', '#6a8a44'])), x, y + r * .15, z, r, r * .6, r, 0, rng() * 3, 0); }
    P('box', pickA(DCONC), -7, 3.2, 4, 10, 8.4, 13); P('box', DCONC[1], -9.5, 2, 12, 6, 6, 5, 0, .3, 0); P('box', '#101012', -12.03, 2, 3, .06, 2.4, 1.6);
    P('box', DCONC[3], -8.6, 6.4, 8, 4.4, 14.8, 4.4); P('box', '#101012', -10.83, 12.3, 8, .06, .6, 3.2); P('box', '#101012', -8.6, 12.3, 10.23, 3.2, .6, .06); P('box', DCONC[0], -8.6, 13.95, 8, 5, .3, 5);
    for (let z = 10; z < 34; z += 6){ P('box', pickA(DCONC), -14.5, 1.8, z + 3, 7, 5.6, 6.02); if (rng() < .6) P('box', '#3a3a38', -18.03, rr(1.5, 3.4), z + 3 + rr(-2, 2), .05, rr(.6, 1.6), rr(.8, 2.4)); } P('box', DCONC[2], -13.5, 5.6, 14, 4.6, 2.2, 5); P('box', '#101012', -15.83, 5.8, 14, .06, .6, 3.4);
    for (const z of [38, 42.5, 47]){ for (const x of [-14.4, -11.6]) P('box', DCONC[0], x, 1.3, z, .5, 3.6, .5); P('box', DCONC[3], -13, 3.2, z, 3.6, .4, .6); P('box', DCONC[1], -13, .3, z, 3.4, 1.6, 3); }
    for (let k = 28.55; k < 31.35; k += .083){ const g = Math.abs(k - 30.02) < .1; fr(st(k), -(X0 + 3.6), 0, rr(-.03, .03)); P('cyl', g ? '#8a4a32' : '#8a8e92', 0, 1, 0, .04, 2, .04, 0, 0, dmg ? rr(-.1, .1) : 0); if (!(dmg && rng() < .1)) P('box', g ? '#8a4a32' : '#8a8e92', 0, 1.9, -1.25, .05, .05, 2.5); if (g){ P('box', '#8a4a32', 0, .9, -1.25, .05, .05, 2.5); P('box', '#8a4a32', 0, 1.4, -1.25, .04, .04, 2.7, .7, 0, 0); } P('box', 'chain', 0, .95, -1.25, .04, 1.9, 2.5); }
    scatter(st(28.4), st(31.6), L, {tuft:7, dry:4, scrub:1.5}, {x0:X0 + .8, x1:24, bias:1}); NOPILE.push([st(29.9), st(30.2), L]);
  }
  // ---- stops 31-33: the long concrete battery along the spur road on the left, the intersection, the side road and signs on the right ----
  { const s = st(32.45); lotFrame(s, L, 0);
    for (let x = 26; x < 98; x += 6){ const i = (x - 26) / 6; P('box', pickA(DCONC), x + 3, 1.6, -13.5, 6.02, 5.4, 10); if (i % 3 !== 1) P('box', pickA(DCONC), x + 3, 5.5, -15, 6.02, 2.6, 6); if (i % 2 === 0){ P('box', '#101012', x + 3, 1.5, -8.47, 2.2, 2.6, .06); P('box', '#2a2420', x + 3, 1.5, -8.44, 1.8, 2.6, .03); } P('box', DCONC[3], x + 3, 3.3, -8.4, 6, .5, .3); if (rng() < .5){ const r = rr(1.2, 2.2); P('blob', pickA(VINE), x + rr(0, 6), 4.6 + rr(0, 2), -13 + rr(-3, 3), r, r * .6, r, 0, rng() * 3, 0); } }
    P('box', DCONC[2], 41, 8.2, -15, 4.4, 3.6, 4.4); P('box', '#101012', 41, 8.6, -12.77, 3, .6, .06); P('box', DCONC[0], 41, 10.1, -15, 5, .25, 5);
    for (const x0 of [50, 80]) for (let k = 0; k < 10; k++) P('box', pickA(CONC), x0 + k * .5, (k + 1) * .22 - .3, -7.4, .52, (k + 1) * .44 + .6, 1.8);
    for (let x = 26; x < 98; x += 3){ P('box', '#2a2a2c', x, 4.9, -8.6, .05, 1, .05); P('box', '#2a2a2c', x + 1.5, 5.4, -8.6, 3, .05, .05); }
    fenceX('chain', 14, 98, -4.6, 1.9); for (let x = 14; x <= 98; x += 6) P('cyl', '#8a8e92', x, 1, -4.6, .04, 2, .04);
    slab(s, -(rh + 48), 0, 96.4, 5.6, .03, 'asph', '#aeaeb2'); slab(s, -(rh + 12), -4.4, 12, 3.2, .028, 'wsand', '#e6e2d4');
    lotFrame(s, L, rh + 13); car(0, -4.3, Math.PI / 2, '#6a6e76', false);
    noEntry(s + 4.2, -(X0 + 3), -Math.PI / 2); stopSign(s - 4.4, -(X0 + 1.6), Math.PI / 2);
    scatter(st(31.6), st(33.6), L, {tuft:7, dry:4}, {x0:X0 + 6, x1:70, bias:1});
    // right: the side road from the fort's lot comes in at an angle, leaving a grass triangle
    const s3 = st(33.05); slab(s3, rh + 44, 0, 88.4, 5.8, .03, 'asph', '#aeaeb2'); slab(s3 - 9, rh + 21, 0, 46, 5.4, .029, 'asph', '#aeaeb2', .42);
    stopSign(s3 - 4.2, X0 + 1.4, -Math.PI / 2); board(s3 + 6.5, X0 + 4.6, 'VISITOR CENTER  PIER', 3, -.25); board(s3 + 8.5, X0 + 9, 'FORT PICKENS', 2.2, -.25, 1.2);
    for (const [x, z] of [[14, 5.4], [17, 5.8]]){ fr(s3 + z, x); P('cone', '#ff6a1a', 0, .35, 0, .2, .7, .2); }
    board(st(31.2), X0 + 5, 'BATTERY SEVIER', 2.6, -.3, 1.2);
    NOPILE.push([st(31.9), s3 + 5, 0]);
  }
  // ---- the north road (no Street View; from the satellite frame): open ground, an old foundation, the visitor center and park housing ----
  { const a = st(33.5), b = len - 30;
    scatter(a, b, L, {tuft:8, dry:5, scrub:.7, fan:.4, hum:.4}, {bias:1.3}); scatter(a, b, R, {tuft:8, dry:5, scrub:.9, fan:.5}, {bias:1.3});
    lotFrame(st(34.25), R, rh + 44); for (const [x, z, w, l] of [[-10, 0, .6, 14], [10, 0, .6, 14], [0, -7, 20.6, .6], [0, 7, 20.6, .6], [0, 0, .5, 14]]) P('box', pickA(CONC), x, .2, z, w, 1.1, l); P('box', '#c9c6bd', 0, -.1, 0, 20, .3, 14);
    const sv = st(35); slab(sv, rh + 22, 0, 44.4, 6, .03, 'asph', '#aeaeb2'); slab(sv, rh + 33, 0, 20, 34, .028, 'asph', '#a8a8ac');
    lotFrame(sv, R, rh + 29); for (let z = -15; z <= 15; z += 3) if (rng() < .4) car(rr(-.2, .2), z, Math.PI / 2 * (rng() < .5 ? 1 : -1));
    lotFrame(sv, R, rh + 56); P('box', '#c9c6bd', 0, .2, 0, 13, .4, 28); P('box', 'brk#9a5a48', 0, 2.1, 0, 12, 3.8, 26); P('cone4', 'metal#4f8a62', 0, 5.8, 0, 16 / 1.414 * 1.25, 3.6, 30 / 1.414 * 1.25);
    for (let z = -10; z <= 10; z += 5){ P('box', '#f2f0ea', -7.4, 1.8, z, .3, 3.2, .3); P('box', 'glass', -6.03, 2.1, z + 2.5, .06, 1.5, 1.6); } P('box', 'metal#4f8a62', -8.2, 3.7, 0, 4, .12, 27, 0, 0, .25);
    P('box', sign('VISITOR CENTER', BROWN, '#f2ead0'), -6.06, 3.4, -2.5, .06, .6, 5); if (dmg) P('box', '#2a64c8', 2, 5.6, 6, 7, .1, 9, 0, 0, -.42);
    P('cyl', '#e8e8e4', -10, 6, 15, .08, 12, .08); P('box', 'usflag', -10, 11.2, 13.6, .05, 1.6, 2.6);
    for (const [k, X, w, fl] of [[34.5, 112, 12, 2], [35.05, 136, 11, 2], [35.6, 108, 12, 2]]){ lotFrame(st(k), L, rh + X); whiteHouse(w, 9, fl); }
    lotFrame(st(35.7), R, rh + 60); whiteHouse(10, 8, 1); lotFrame(st(34.6), R, rh + 84); whiteHouse(12, 9, 1);
    board(st(34.7), X0 + 2.4, 'FISHING PIER', 2.2, 0, 1.3);
  }
  bayFront(NOPILE);
}

// The end of the road (stop 36): the waterfront road, the lot with its yellow stalls, the seawall with the green timber
// rail, the fishing pier and the floating dock, Pensacola Bay and the mainland beyond.
function bayFront(NOPILE){
  const len = W.T.len, rh = W.rh, dmg = C.dmg, green = ['#5f9a72', '#6aa87e', '#58906a'];
  slab(len, -35, -16.5, 270, 7, .034, 'asph', '#aeaeb2'); slab(len, -35, -16.5, 270, .14, .04, '#d8b23a');
  slab(len, 14, -7, 82, 12.2, .036, 'asph', '#a4a4a8'); slab(len, -30, -1.9, 252, 2.6, .05, 'walk');
  fr(len, 0);
  for (let x = -25; x <= 54; x += 2.8) if (Math.abs(x) > rh - 1) P('box', '#d8b23a', x, .05, 6.6, .12, .012, 5.4);
  for (let x = -214; x < 98; x += 8) P('box', pickA(CONC), x + 4, -1.2, -.5, 8.02, 2.9, 1);
  for (let x = -150; x <= 94; x += 2.4){ if (x > 7.5 && x < 15.5) continue; const gone = dmg && rng() < .09; P('box', pickA(green), x, .65, .7, .18, 1.2, .18, gone ? rr(-.4, .4) : 0, 0, 0); if (gone || (x + 2.4 > 7.5 && x + 2.4 < 15.5)) continue; for (const y of [.55, 1.02]) P('box', pickA(green), x + 1.2, y, .7, 2.4, .16, .1); }
  for (const x of [5.4, 7.2, 15.8, 17.6, 19.4]) P('cyl', '#e2b020', x, .55, 3.7, .12, 1.1, .12);
  // the pier: a ramp down to the deck, a long run out, a T head; green rails
  const deck = ['#b8a88a', '#ac9c80', '#c2b294'];
  for (let z = 0; z < 66; z += 3){ P('box', pickA(deck), 11.5, .12, -z - 1.5, 3.4, .16, 3.02); for (const k of [-1.6, 1.6]){ if (z % 6 === 0) P('cyl', '#6e5e4c', 11.5 + k, -1.2, -z, .17, 2.6, .17); P('box', pickA(green), 11.5 + k, .65, -z, .12, 1.1, .12); if (!(dmg && z > 40 && rng() < .3)) for (const y of [.55, 1]) P('box', pickA(green), 11.5 + k, y, -z - 1.5, .08, .12, 3); } }
  P('box', deck[0], 11.5, .12, -69.5, 26, .16, 7); for (const x of [0, 6, 17, 23]) for (const z of [-67, -72.5]) P('cyl', '#6e5e4c', x, -1.2, z, .17, 2.6, .17);
  for (let x = -1.5; x <= 24.5; x += 2.6){ P('box', pickA(green), x, .65, -73, .12, 1.1, .12); if (x < 24) for (const y of [.55, 1]) P('box', pickA(green), x + 1.3, y, -73, 2.6, .12, .08); }
  P('box', '#c8b898', 46, -1.72, -44, 13, .36, 8); for (const [x, z] of [[40, -40.5], [52, -47.5]]) P('cyl', '#6e5e4c', x, -1, z, .16, 2.4, .16);
  if (dmg){ P('box', sign('PIER CLOSED', '#f2f2ee', '#c8282a'), 11.5, 1, 1.6, 2.6, .8, .06); for (const k of [-1.1, 1.1]) P('box', '#f2f2ee', 11.5 + k, .5, 1.6, .08, 1, .5); P('box', deck[1], 16, -1.5, -52, 3.4, .16, 6, .2, .5, .1); }
  // parked cars: in the stalls on the right, and nose-in along the waterfront road to the left
  for (let x = 8.4 + 2.8 * 4; x < 54; x += 2.8) if (rng() < .45) car(x + rr(-.1, .1), 7.2, rng() < .5 ? 0 : Math.PI);
  for (let x = -9.8; x > -24; x -= 2.8) if (rng() < .5) car(x, 7.2, 0); for (let x = -34; x > -96; x -= 6.4) if (rng() < .5) car(x, 10.6, Math.PI / 2 + rr(-.04, .04));
  P('box', BROWN, 22, 1, 12.4, .1, 2, .1); P('box', '#f4f4f0', 22, 1.8, 12.34, .5, .6, .04); P('cyl', '#3a3a3a', 3.6, .5, 3.6, .3, 1, .3);
  palm(-33, 27, 6.5); palm(-38.5, 31, 5.4); palm(-44, 25, 4.6);
  for (const [x, z, w, d, fl] of [[66, 42, 12, 9, 1], [-118, 40, 12, 10, 2], [-150, 44, 11, 10, 2], [-186, 40, 12, 10, 2]]){ const h = fl * 3; P('box', 'siding#f2f0ea', x, .4 + h / 2, z, w, h, d); P('cone4', 'shing#5a5e62', x, .4 + h + 1.2, z, w / 1.414 * 1.22, 2.4, d / 1.414 * 1.22); for (let u = -w / 2 + 1.6; u < w / 2 - 1; u += 2.6) for (let k = 0; k < fl; k++) P('box', 'glass', x + u, 1.9 + k * 3, z - d / 2 - .03, 1, 1.3, .06); }
  for (let i = 0; i < 46; i++){ const x = rr(-190, 95), z = rr(22, 60); if (Math.abs(x) < 12 || (x > 54 && x < 78 && z > 34) || (x < -108 && z > 30)) continue; P('tuft', pickA(GRASSC), x, -.15, z, rr(.8, 1.6), rr(.5, 1), rr(.8, 1.6), 0, rng() * 6, 0); }
  // across the bay: the mainland tree line, pale buildings, the lighthouse
  for (let x = -760; x < 760; x += rr(30, 52)){ const w = rr(30, 54); P('blob', pickA(['#3d5a3a', '#35523a', '#456240']), x, -.4, -392 + rr(-8, 8), w, rr(5, 9), 14); if (rng() < .3) P('box', pickA(['#e8e4da', '#d8d4c8', '#c8d0d8']), x + rr(-10, 10), 2 + rr(0, 5), -384, rr(8, 18), rr(8, 14), 6); }
  P('cyl', '#f2f0ea', -150, 9, -380, 2.2, 16, 2.6); P('cyl', '#1c1c1e', -150, 23, -380, 1.9, 12, 2.2); P('cyl', '#2a2a2c', -150, 30, -380, 1.3, 2.4, 1.3);
  NOPILE.push([len - 42, len + 20, 0]);
}
