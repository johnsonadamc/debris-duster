// The T onto Bayfront Pkwy. Adam, after his second ride: no gradual right bend before the corner, "continue going straight
// and then just hit a T intersection, a T-shaped intersection. At that T intersection, you see the road continue to the
// left, but you turn to the right. At that point, you are on Bayfront Parkway and that segment begins." After his third:
// no curve off the pier either, the ship on the right, "a brief straightaway... into the intersection where you turn
// right onto Bayfront Parkway immediately".
// S Jefferson St runs straight into the T at Main St (route.js): the ride turns right through a quarter circle of TJ.r m
// onto Main St, which is the parkway from there; to the left Main St runs on west one block to Palafox, with its lanes,
// parking, curbs, walks, oaks and poles, and meets Palafox's own end of W Main St (laid by streets.js sideStreet(), MAINX.Ls
// m out from Palafox's curb line): the leg's far end is cut to that street's end. Across the top of the T: the far curb,
// a walk, a lawn and an old house looking down Jefferson, and a yellow double arrow sign. Signals over the junction, a T
// sign and a guide sign before it, turn arrows in the lane and the blades on the corner name the turn.
// Everything here is laid in the T's own frame: a along Jefferson from where the turn starts (stop 196), b to the right of
// it. The ride runs along b = 0, turns round (0, TJ.r) and runs down the cross street along a = TJ.r. The junction and the
// leg to the left are ONE sheet of asphalt laid just under the lanes, and the corner lots are lawn sheets laid just under
// the grass strips (no two surfaces share a plane, so nothing can flicker).
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, ground, TX, signMat } from '../12th-avenue/kit.js';
import { FR } from '../../render/batch.js';
import { worldAt } from '../../world/track.js';
import { car } from '../12th-avenue/buildings.js';
import { sAt, stopAt, gp, CORNER, BAYF, TJ } from './route.js';
import { RH, blade, acorn, flatMap } from './street.js';
import { asph, board, mats } from './streets.js';
import { cottage, opening, stack } from './fronts.js';

const WR = RH + 1.4, WL = RH + 3.6, WK = 2.4;       // Jefferson's pavement right of the ride (the bike lane) and left (the southbound lane), its left walk
const aN = TJ.r - WR, aF = TJ.r + WL;               // the cross street's near and far curb lines (a)
const rL = aN;                                       // the left corner's curb radius: its return starts right where Main St's left curb ends
const LC = [0, -(WL + rL)];                          // ... round this point
// sA0, sA1: the track at the start and the end of the turn; kA: the stop where the parkway's own left side starts (layout.js);
// seam: the far end of the leg to the left, its two corners [a, b] (the near side's first), where Palafox's W Main St takes
// over; bE: its b.
export const MAIN = {ok:false, sA0:0, sA1:0, kA:CORNER + 1, bE:0, seam:null};
export const MAINX = {k:102.3, Ls:10};               // Palafox's crossing at W Main St, and how far out from its curb line its own street runs
const O = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3(), _q = new THREE.Vector3();
let Y = 0;
const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
// The parkway's median and its westbound roadway by stop (layout.js lays them): no median until med0, then a nose that
// widens to the full median by med1 while the westbound side grows from one lane to two.
export const medW = k => (6.5 + 3 * sm(250, 256, k)) * sm(BAYF.med0, BAYF.med1, k);
export const westW = k => k < BAYF.med0 ? 3.8 + .9 * sm(BAYF.med0 - .8, BAYF.med0, k) : 3.8 + 3.4 * sm(BAYF.med0, BAYF.med1, k);

// A world point at (a, b) in the T's frame, at the junction's height.
const tw = (a, b, out = new THREE.Vector3()) => out.copy(O).addScaledVector(F, a).addScaledVector(R, b).setY(Y);
// The kit's frame at (a, b), facing up Main St (local -z along +a, +x along +b); face turns it as in fr().
function tfr(a, b, y = 0, face = 0){ fr(MAIN.sA0 + 8, 0); const p = tw(a, b); FR.makeRotationY(Math.atan2(-F.x, -F.z) + face); FR.setPosition(p.x, Y + y, p.z); }
// The T's frame of a world point: [a, b].
const tab = p => [(p.x - O.x) * F.x + (p.z - O.z) * F.z, (p.x - O.x) * R.x + (p.z - O.z) * R.z];
// The track spot nearest a world point, searched from s0 to s1.
function sOf(p, s0, s1){ let best = 1e9, bs = s0; for (let s = s0; s <= s1; s += .05){ worldAt(s, 0, 0, _q); const d = (_q.x - p.x) ** 2 + (_q.z - p.z) ** 2; if (d < best){ best = d; bs = s; } } return bs; }

// Where the T is (before any stretch is laid: Jefferson's sides stop where the turn starts). xm: Palafox's crossing at W
// Main St (MAINX.k), eM: its curb line on the left (layout.js), so the leg to the left ends where that street's end is.
export function prepCorner(xm, eM){
  const g = gp(CORNER), h = TJ.h0; F.set(Math.sin(h), 0, -Math.cos(h)); R.set(-F.z, 0, F.x);
  O.set(g[0], 0, g[1]); const s0 = sAt(CORNER); MAIN.sA0 = sOf(O, s0 - 3, s0 + 3); O.y = worldAt(MAIN.sA0, 0, 0, _q).y; Y = O.y - .05;
  const s1 = sAt(CORNER + 1); MAIN.sA1 = sOf(tw(TJ.r, TJ.r, _q.clone()), s1 - 3, s1 + 3);
  const xo = -(eM + MAINX.Ls), q = [xm.s + xm.hw, xm.s - xm.hw].map(s => tab(worldAt(s, xo, 0, new THREE.Vector3())));
  MAIN.seam = q[0][0] < q[1][0] ? q : [q[1], q[0]]; MAIN.bE = (q[0][1] + q[1][1]) / 2;
  MAIN.kA = stopAt(MAIN.sA1 + 2); MAIN.ok = true;
}
// Is track spot (s, x) clear of what this file builds (the leg to the left and its lots, the lots across the top of the T),
// by pad m? For the other stretches' builders.
export function offMain(s, x, pad = 2){
  if (!MAIN.ok) return true; const [a, b] = tab(worldAt(s, x, 0, _q));
  if (b < -(WL + 2.9) + pad && b > MAIN.bE - 14 - pad && a > aN - 2.9 - 16 - pad && a < aF + 4.3 + 18 + pad) return false;
  if (a > aF - pad && a < aF + 4.3 + 26 + pad && b > -(WL + 3) - pad && b < TJ.r + 2 + pad) return false;
  return true;
}

export function buildCorner(){
  const bE = MAIN.bE, bJ = TJ.r + 2, C = [0, TJ.r], ri = 9;   // bJ: where the parkway's own lanes take over; ri: the sheet's inside edge round the turn (under the ride's lanes)
  const arc = (c, r, f0, f1, n) => { const out = []; for (let i = 0; i <= n; i++){ const f = f0 + (f1 - f0) * i / n; out.push([c[0] + r * Math.sin(f), c[1] + r * Math.cos(f)]); } return out; };
  // the leg to the left runs from its corner (b = LC[1]) to the seam, where its curb lines move over a little to meet
  // Palafox's W Main St (its street is not quite as wide, and Palafox runs a few degrees off Jefferson's line)
  const [sN, sF] = MAIN.seam, at = (a0, a1, b) => a0 + (a1 - a0) * Math.min(1, Math.max(0, (b - LC[1]) / (bE - LC[1]))), aNb = b => at(aN, sN[0], b), aFb = b => at(aF, sF[0], b);
  const ok = (b, w) => b - w / 2 > bE + 9;                    // a lot along the leg, clear of Palafox's frontage past the seam

  // ---- the pavement: from Jefferson's left curb round the left corner, out along the leg to the left, across its end, back
  // along the far curb to the parkway, and round the inside of the turn (under the ride's lanes) back to Jefferson
  const pav = [[0, -WL], ...arc(LC, rL, 0, Math.PI / 2, 10).slice(1), sN, sF, [aF, LC[1]], [aF, bJ], [ri, bJ], ...arc(C, ri, Math.PI / 2, Math.PI, 10).map(([a, b]) => [a, b])];
  // arc(C, ri, PI/2..PI): a = ri sin f, b = TJ.r + ri cos f, from (ri, TJ.r) round to (0, TJ.r - ri)
  sheet(pav.map(([a, b]) => tw(a, b)), Y, asph());

  // ---- the corner lots' lawns, just under the grass strips
  const lawn = flatMap(TX.grass), LY = Y + .12;
  sheet([...arc(C, TJ.r - WR - .3 - 2.4, Math.PI, Math.PI / 2, 8), [TJ.r - WR - .3 - 2.4, 30], [-32, 30], [-32, WR + .3 + 2.4]].map(([a, b]) => tw(a, b)), LY, lawn);   // inside the turn
  sheet([...arc(LC, rL - .3 - WK, 0, Math.PI / 2, 8), [sN[0] - .3 - WK, bE], [-30, bE], [-30, -(WL + .3 + WK)]].map(([a, b]) => tw(a, b)), LY, lawn);           // the left corner
  sheet([[sF[0] + .3, bE], [aF + .3, LC[1]], [aF + .3, bJ], [aF + 32, bJ], [aF + 32, bE]].map(([a, b]) => tw(a, b)), LY, lawn);                                   // across the top

  // ---- curbs and walks: round the left corner, along both sides of the leg to the left, across the top of the T
  // along a curb line (pts in the T's frame, the street on the right of travel, the lot on the left): the curb, then a grass
  // strip and the walk as textured bands at the heights the stretches lay theirs
  const M = mats(), curbLine = (pts, walk, grass = 0) => {
    for (let i = 0; i + 1 < pts.length; i++){
      const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], l = Math.hypot(a1 - a0, b1 - b0), ry = Math.atan2(b1 - b0, a1 - a0);
      tfr((a0 + a1) / 2, (b0 + b1) / 2, 0, -ry); P('box', '#b9b6ac', -.15, .125, 0, .3, .15, l + .02);   // local -z along the segment, +x to its right
    }
    band(pts, .3, .3 + grass, Y + .15, M.grass); band(pts, .3 + grass, .3 + grass + walk, Y + .19, M.walk);
  };
  curbLine(arc(LC, rL, 0, Math.PI / 2, 10), WK);                                          // the left corner, Jefferson's walk round onto the leg's
  curbLine([[aN, LC[1]], sN], WK);                                                        // the leg's near side
  curbLine([sF, [aF, LC[1]], [aF, bJ]], 1.8, 2.2);                                        // the far curb, the grass strip and the walk, out to the parkway's

  // ---- paint: the stop bar and a ladder crosswalk across Main St, one across the leg to the left and one across the parkway
  tfr(-4.8, (WR - RH) / 2); P('box', '#e8e6dc', 0, .063, 0, WR + RH, .012, .45);
  tfr(-1.9, 0); for (let b = -WL + .5; b < WR - .3; b += 1.1) P('box', '#e8e6dc', b, .063, 0, .55, .012, 2.6);
  tfr(0, LC[1] - 1.7); for (let a = aN + .5; a < aF - .3; a += 1.1) P('box', '#e8e6dc', 0, .063, -a, 2.6, .012, .55);
  for (let x = -WL + .5; x < WR - .3; x += 1.1){ fr(MAIN.sA1 + 2.5, x); P('box', '#e8e6dc', 0, .013, 0, .55, .012, 2.6); }
  // the leg to the left: a double yellow down its middle, the parking lane lines, cars parked along both curbs
  const b0 = LC[1] - 3.6, b1 = bE + .6, line = (fa, off, w, col) => { const a0 = fa(b0), a1 = fa(b1), l = Math.hypot(a1 - a0, b1 - b0), ry = Math.atan2(b1 - b0, a1 - a0); tfr((a0 + a1) / 2, (b0 + b1) / 2, 0, -ry); P('box', col, off, .063, 0, w, .012, l); };
  const amb = b => (aNb(b) + aFb(b)) / 2;
  for (const d of [-.1, .1]) line(amb, d, .1, '#d8b23a'); line(b => aNb(b) + 2.4, 0, .12, '#e8e6dc'); line(b => aFb(b) - 2.4, 0, .12, '#e8e6dc');
  for (let b = b0 - rr(3, 8); b > bE + 6; b -= rr(6.2, 8.5)){ if (rng() < .5){ tfr(aNb(b) + 1.2, b, 0, -Math.PI / 2); car(0, 0, 0); } if (rng() < .5){ tfr(aFb(b - 3) - 1.2, b - 3, 0, Math.PI / 2); car(0, 0, 0); } }
  // turn arrows in Main St's lanes: left in the left half, right in the right half
  for (const a of [-11.5, -23.5]){ tfr(a, RH / 2 + .2); turnArrow(1); tfr(a, -RH / 2 - .2); turnArrow(-1); }

  // ---- signals: a mast arm from the far corner out over the junction, a pole on the far left corner, heads lit for the ride
  tfr(aF + 1.3, WR + 3.2); P('cyl', '#3a3c40', 0, 3.6, 0, .18, 7.2, .18); P('cyl', '#3a3c40', -5.6, 6.9, 0, .1, 11.2, .1, 0, 0, Math.PI / 2);
  for (const k of [3, 7, 10.6]) head(-k, 6.2, 'sigG');
  P('box', blade('E MAIN ST'), -8.8, 7.35, 0, 2.6, .4, .04);
  tfr(aF + 1.3, -WL - 2.4); P('cyl', '#3a3c40', 0, 1.9, 0, .14, 3.8, .14); head(0, 3.4, 'sigG');
  P('box', '#d8d6cc', 0, 1.3, .25, .3, .5, .3);

  // ---- signs: the T ahead, the guide sign, the double arrow across the top, the blades on the corner, a lamp
  tfr(-74, WR + .3 + 1.4); P('box', '#8a8e96', 0, 1.1, 0, .06, 2.2, .06); P('box', tSign(), 0, 2.55, 0, .95, .95, .03, 0, 0, Math.PI / 4);
  tfr(-40, WR + .3 + 1.6); for (const x of [-1.05, 1.05]) P('cyl', '#8a8e92', x, 2.05, 0, .07, 4.1, .07);
  P('box', board('gsBay', 'BAYFRONT PKWY  >', '#1e6a3a', '#ffffff', 'bold 26px Arial, sans-serif', 256, 48), 0, 3.75, .1, 2.6, .62, .05);
  P('box', board('gsMain2', '<  E MAIN ST', '#1e6a3a', '#ffffff', 'bold 26px Arial, sans-serif', 256, 48), 0, 3.08, .1, 2.6, .62, .05);
  tfr(aF + .3 + 1.1, -.6); for (const x of [-.75, .75]) P('box', '#8a8e96', x, .8, 0, .07, 1.6, .07); P('box', dblArrow(), 0, 1.95, .04, 2.0, .62, .03);
  tfr(-1.4, WR + .3 + 2.0); P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade('BAYFRONT PKWY'), 0, 3.05, 0, 1.9, .26, .03); P('box', blade('S JEFFERSON ST'), 0, 3.32, 0, .03, .26, 1.9);
  tfr(1.2, -(WL + .3 + 1.6)); acorn(0, 0, 4.2);
  tfr(aN - .3 - 1.4, LC[1] - 4); P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade('S JEFFERSON ST'), 0, 3.05, 0, .03, .26, 1.9); P('box', blade('E MAIN ST'), 0, 3.32, 0, 1.7, .26, .03);

  // ---- inside the turn: the lawn with a round marker on two posts and dark junipers (photo 195)
  tfr(-3.4, WR + .3 + 2.4 + 2.2, 0, -.6); for (const z of [-.5, .5]) P('cyl', '#3a3632', 0, 1, z, .06, 2, .06);
  P('cyl', '#3a3226', 0, 2.3, 0, .9, .08, .9, 0, 0, Math.PI / 2); P('cyl', '#c8b070', -.05, 2.3, 0, .62, .09, .62, 0, 0, Math.PI / 2);
  for (const [a, b] of [[-6.5, 11.2], [-4.6, 13.4], [-1.8, 12.2]]){ tfr(a, b); P('cone', pickA(['#24381e', '#2a3e22', '#1e3018']), 0, 2.4, 0, 1.1, 4.8, 1.1); P('blob', '#2a3e22', 0, .8, 0, 1.2, .9, 1.2); }

  // ---- across the top of the T: an old two-story frame house looking straight down Jefferson on its lawn, a picket fence,
  // oaks either side, then houses facing the leg to the left (as far as there is room before Palafox's lots)
  const ah = aF + .3 + 2.2 + 1.8 + 6.5;
  tfr(ah, 1, 0, Math.PI / 2); oldHouse();
  for (let b = -7.5; b < 9.6; b += 1.6) if (Math.abs(b - 1) > 1.4){ tfr(aF + .3 + 2.2 + 1.8 + 1.2, b + .8, 0, Math.PI / 2); P('box', 'picket', 0, .55, 0, .04, .9, 1.6); }
  for (const [a, b, sc] of [[ah + 3, -12.5, 1.35], [ah + 1, 14.5, 1.25], [ah + 20, -4, 1.5]]) oakAt(tw(a, b), sc);
  for (const [b, w] of [[-27, 10], [-45, 9], [-63, 11], [-81, 9.5]]){ if (!ok(b, w)) continue; tfr(aFb(b) + .3 + 2.2 + 1.8 + 3.5, b, 0, Math.PI / 2); cottage(w, rr(9, 12), {y0:.75, h:rng() < .3 ? 6.4 : 3.4, roof:rng() < .5 ? 'hip' : 'gable'}); }
  // the near side of the leg to the left: houses facing it, their backs to Jefferson's lots
  for (const [b, w] of [[-30, 9], [-49, 10], [-68, 8.5]]){ if (!ok(b, w)) continue; tfr(aNb(b) - .3 - WK - 3.2, b, 0, -Math.PI / 2); cottage(w, rr(9, 11), {y0:.75, h:rng() < .3 ? 6.4 : 3.4, roof:rng() < .5 ? 'hip' : 'gable'}); }
  // oaks along the leg and wood poles with the wires down its far side (the leg runs on into Palafox's W Main St)
  for (const [a, b] of [[aN - 9, -21], [aN - 14, -40], [aN - 8, -58], [aN - 15, -77], [aF + 13, -36], [aF + 9, -54], [aF + 14, -72], [aF + 8, -90]]) if (ok(b, 6)) oakAt(tw(a, b), rr(1, 1.3));
  let prev = null;
  for (let b = LC[1] - 6; b > bE + 4; b -= 28){ tfr(aFb(b) + .3 + .7, b); P('cyl', '#6a5848', 0, 4.6, 0, .13, 9.2, .13); P('box', '#5a4a3a', 0, 8.6, 0, .12, .12, 2.2); for (const z of [-.9, .9]) P('cyl', '#3a3a3a', 0, 8.75, z, .05, .16, .05); const top = tw(aFb(b) + 1, b); top.y = Y + 8.8; if (prev) wire(prev, top); prev = top; }
}

// The old house across the top of the T: two stories of white siding under a hip roof, a full-width porch on turned posts,
// tall windows with dark shutters, a brick chimney (in the frame, its front faces -x).
function oldHouse(){
  const w = 15, d = 12, y0 = .8, h = 6.6;
  P('box', '#7a7066', d / 2, y0 / 2, 0, d, y0, w); stack('siding#eeeae0', d / 2, y0, 0, d, h, w, 3.3);
  P('cone4', '#4e5258', d / 2, y0 + h + 1.25, 0, (d + 1.2) / 1.414, 2.5, (w + 1.2) / 1.414); P('box', 'brk#8a4a3a', d * .7, y0 + h + 1.8, w * .3, .9, 3.4, .9);
  P('box', '#d8d2c6', -1.4, y0 - .05, 0, 2.8, .14, w); for (let i = 0; i < 6; i++) P('cyl', '#f4f2ee', -2.6, y0 + 1.5, -w / 2 + .5 + i * (w - 1) / 5, .09, 3, .09);
  P('box', '#4e5258', -1.4, y0 + 3.1, 0, 3.2, .14, w + .4, 0, 0, .1); P('box', 'picket', -2.6, y0 + .45, -w * .3, .04, .7, w * .38); P('box', 'picket', -2.6, y0 + .45, w * .3, .04, .7, w * .38);
  for (let i = 0; i < 3; i++) P('box', '#c8c2b6', -3 - i * .3, y0 - .25 - i * .2, 0, .3, .18, 2.2);
  for (const z of [-w * .34, -w * .12, w * .12, w * .34]){ opening(y0 + 3.3 + .7, z, .95, 1.8, {trim:'#f4f2ee', shutter:'#2e3e34'}); if (Math.abs(z) > 2) opening(y0 + .7, z, .95, 2.0, {trim:'#f4f2ee', shutter:'#2e3e34'}); }
  P('box', '#3a3430', -.05, y0 + 1.15, 0, .08, 2.2, 1.1); P('box', '#c8d0d8', -.07, y0 + 2.45, 0, .04, .35, 1.1);
}

// One flat polygon of world points at height y (x, z only), triangulated, laid as ground.
function sheet(pts, y, mat){
  const v2 = pts.map(p => new THREE.Vector2(p.x, p.z)), tris = THREE.ShapeUtils.triangulateShape(v2, []), pos = [], uv = [], idx = [];
  for (const p of pts){ pos.push(p.x, y, p.z); uv.push(p.x / 4, p.z / 4); }
  for (const t of tris) idx.push(...t);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }   // face up (an asphalt sheet is one-sided)
  ground(g, mat);
}
// A band left of a polyline in the T's frame (pts: [a, b]), from d0 to d1 m off it, flat at height y.
function band(pts, d0, d1, y, mat){
  if (d1 - d0 < .01) return; const pos = [], uv = [], idx = [], n = pts.length;
  for (let i = 0; i < n; i++){
    const q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(n - 1, i + 1)], ta = q1[0] - q0[0], tb = q1[1] - q0[1], l = Math.hypot(ta, tb), la = tb / l, lb = -ta / l;   // the left of travel
    for (const d of [d0, d1]){ const p = tw(pts[i][0] + la * d, pts[i][1] + lb * d); pos.push(p.x, y, p.z); uv.push(p.x / 4, p.z / 4); }
    if (i < n - 1){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  ground(g, mat);
}
// A live oak at a world point: a short trunk, boughs and leaf sprays round a dark core (the kit's oak takes a track spot).
function oakAt(p, sc){
  fr(MAIN.sA0 + 8, 0); FR.makeRotationY(rng() * 6); FR.setPosition(p.x, Y, p.z);
  const h = 3.4 * sc; P('trunk', '#4a4038', 0, h / 2, 0, .38 * sc, h, .38 * sc);
  for (let i = 0; i < 5; i++){ const a = i * 1.26 + rng(), r = rr(2.4, 3.6) * sc; P('bough', '#4a4038', Math.cos(a) * r * .45, h + .9 * sc, Math.sin(a) * r * .45, .16 * sc, 2.2 * sc, .16 * sc, Math.sin(a) * .9, 0, -Math.cos(a) * .9); P('spray', pickA(['#3d5530', '#36502c', '#455e34']), Math.cos(a) * r, h + rr(1.6, 2.6) * sc, Math.sin(a) * r, r * .8, r * .55, r * .8, 0, rng() * 3, 0); }
  P('ico', '#2a3a20', 0, h + 1.8 * sc, 0, 2.2 * sc, 1.4 * sc, 2.2 * sc);
}
// A sagging wire between two world points.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _qq = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
function wire(a, b){ const n = 8, sag = u => -Math.sin(u * Math.PI) * .9; for (let i = 0; i < n; i++){ const u0 = i / n, u1 = (i + 1) / n; _a.lerpVectors(a, b, u0).y += sag(u0); _b.lerpVectors(a, b, u1).y += sag(u1); const d = _b.clone().sub(_a), l = d.length(); _qq.setFromUnitVectors(_up, d.normalize()); FR.compose(_a.clone().lerp(_b, .5), _qq, _one); P('cyl', '#1a1a1a', 0, 0, 0, .015, l, .015); } }
// A turn arrow painted in the lane, in the current frame: the stem, the bend and the head pointing right (sd 1) or left.
function turnArrow(sd){ const c = '#e8e6dc'; P('box', c, 0, .063, .6, .22, .012, 2.6); P('box', c, sd * .32, .063, -.82, .22, .012, .9, 0, -sd * .9, 0); P('gable', c, sd * .95, .063, -1.15, .9, .9, .012, -Math.PI / 2, -sd * (Math.PI / 2 + .2), 0); }
// A signal head facing the ride (local +z) at (x, y) in the current frame: housing, backplate, three lamps, one lit.
function head(x, y, lit){
  P('box', '#20232a', x, y, 0, .4, 1.2, .34); P('box', '#20232a', x, y, -.22, .62, 1.4, .05);
  for (const [j, m] of [[.38, lit === 'sigR' ? 'sigR' : 'sigOff'], [0, 'sigOff'], [-.38, lit === 'sigG' ? 'sigG' : 'sigOff']]) P('cyl', m, x, y + j, .19, .12, .05, .12, Math.PI / 2, 0, 0);
}
// The yellow T-intersection sign before the corner and the double arrow across the top of the T.
const tSign = () => signMat('dtTsign', 64, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141416'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = '#141416'; g.fillRect(-15, -13, 30, 7); g.fillRect(-3.5, -13, 7, 27); g.restore(); });
const dblArrow = () => signMat('dtDblArrow', 128, 40, (g, w, h) => {
  g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141416'; g.lineWidth = 2.5; g.strokeRect(2.5, 2.5, w - 5, h - 5); g.fillStyle = '#141416';
  g.beginPath(); g.moveTo(10, h / 2); g.lineTo(30, 7); g.lineTo(30, 15); g.lineTo(w - 30, 15); g.lineTo(w - 30, 7); g.lineTo(w - 10, h / 2); g.lineTo(w - 30, h - 7); g.lineTo(w - 30, h - 15); g.lineTo(30, h - 15); g.lineTo(30, h - 7); g.closePath(); g.fill(); });
