// The I-10 stretch of Scenic Highway, rebuilt stop by stop from Adam's second set of photos
// (i10_focus_streetview.zip: 40 stops about 48 m apart, a left, center and right shot at each).
// South to north: the pine bank and the hotel on the left, the park and ride lot and the gas station
// with the dairy bar on the right, the south ramp signal, the overpass between tan parapets with the
// interstate below and the bay bridge off to the right, the north ramp signal, the blue-canopy station,
// the trailer lot and the dollar store, condos, side streets, the open field and rail yard, the rail
// crossing signal, the cypress wetland, and the blue townhouses. Things are placed by stop: pt(k).
// Left is inland (west), right is the bay. Real brands are replaced with generic signs.
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp } from '../../world/track.js';
import { P, seg, fr, strip, signMat } from '../12th-avenue/kit.js';
import { C, lotFrame, car, sign, shopBlock, house, roof, win, drive, monument, resLot } from '../12th-avenue/buildings.js';
import { liveOak, uprooted, crape, sabal, shrub, hedge, backdrop } from '../12th-avenue/flora.js';
import { sAt, pt } from './route.js';
import { R, SH, groundY, patch, sideRoad, guardrail, roadFence, band } from './terrain.js';
import { F, slash, scrub, reeds, snag, datePalm, fallTree, veg, warn } from './zones.js';
import { gasStation, signals, pitch, deck, blade, barrel, barricade, globes } from './landmarks.js';

const W1 = () => C.E.walk1;
const TAN = '#cdbd8c', GREEN = '#1f7a5a', STEEL = '#a8acb0', CONC = '#e4e2d8';
export let NOP = [];                            // [s0, s1, side] where curb piles can't sit on this stretch

export function i10Textures(){
  const plate = (key, w, h, bg, draw) => signMat(key, w, h, (g, ww, hh) => { g.fillStyle = bg; g.fillRect(0, 0, ww, hh); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, ww, hh); });
  plate('spd45', 64, 80, '#f4f4f0', (g, w, h) => { g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.font = 'bold 11px Arial, sans-serif'; g.fillText('SPEED', w / 2, 16); g.fillText('LIMIT', w / 2, 29); g.font = 'bold 36px Arial, sans-serif'; g.fillText('45', w / 2, 56); });
  plate('exit17', 256, 128, '#16703a', (g, w, h) => { g.strokeStyle = '#f4f4f4'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = 'bold 26px Arial, sans-serif'; g.fillText('EXIT 17', w / 2, 30); g.font = 'bold 34px Arial, sans-serif'; g.fillText('SCENIC HWY', w / 2, 70); g.font = 'bold 24px Arial, sans-serif'; g.fillText('1/4 MILE', w / 2, 106); });
  plate('ramps', 256, 128, '#16703a', (g, w, h) => { g.strokeStyle = '#f4f4f4'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = 'bold 30px Arial, sans-serif'; g.fillText('I-10 EAST  >', w / 2, 38); g.fillText('<  I-10 WEST', w / 2, 90); g.fillRect(16, 62, w - 32, 3); });
  plate('airport', 64, 64, '#16703a', (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 8); g.lineTo(37, 26); g.lineTo(56, 38); g.lineTo(56, 43); g.lineTo(37, 37); g.lineTo(36, 50); g.lineTo(42, 55); g.lineTo(42, 58); g.lineTo(32, 55); g.lineTo(22, 58); g.lineTo(22, 55); g.lineTo(28, 50); g.lineTo(27, 37); g.lineTo(8, 43); g.lineTo(8, 38); g.lineTo(27, 26); g.fill(); });
  plate('pnr', 128, 96, '#1f4a9a', (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#fff'; g.font = 'bold 30px Arial, sans-serif'; g.fillText('PARK', w / 2, 28); g.font = 'bold 16px Arial, sans-serif'; g.fillText('&', w / 2, 49); g.font = 'bold 30px Arial, sans-serif'; g.fillText('RIDE', w / 2, 72); });
  plate('dblarrow', 128, 64, '#f2c21a', (g, w, h) => { g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.fillRect(34, 26, 60, 12); for (const k of [-1, 1]){ g.beginPath(); g.moveTo(64 + k * 54, 32); g.lineTo(64 + k * 28, 12); g.lineTo(64 + k * 28, 52); g.fill(); } });
  plate('xing', 128, 32, '#f4f4f0', (g, w, h) => { g.fillStyle = '#111'; g.font = 'bold 20px Arial, sans-serif'; g.fillText('RAILROAD', w / 2, h / 2 + 1); });
  plate('xing2', 128, 32, '#f4f4f0', (g, w, h) => { g.fillStyle = '#111'; g.font = 'bold 20px Arial, sans-serif'; g.fillText('CROSSING', w / 2, h / 2 + 1); });
  plate('gate', 128, 16, '#f4f4f0', (g, w, h) => { g.fillStyle = '#c8202a'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h); });
  plate('bluefascia', 128, 32, '#f4f4f0', (g, w, h) => { g.fillStyle = '#1f4aa8'; g.fillRect(0, 0, w, 20); g.fillStyle = '#c8202a'; g.fillRect(0, 22, w, 4); });
}

// ---- small pieces ----
// Street light: aluminium pole with a cobra-head arm reaching over the road. The storm bent a few.
function cobra(s, sd, onDeck = false, lean = C.dmg && rng() < .15 ? rr(.15, .4) : 0){
  (onDeck ? deck : fr)(s, sd * (W.rh + SH + (onDeck ? .1 : .8)), 0, 0);
  P('cyl', STEEL, 0, 4.6 * Math.cos(lean), 4.6 * Math.sin(lean), .09, 9.2, .09, lean);
  const ty = 9.2 * Math.cos(lean), tz = 9.2 * Math.sin(lean);
  P('box', STEEL, -sd * 1.3, ty + .1, tz, 2.6, .08, .1, lean, 0, sd * -.08); P('box', '#d8dce0', -sd * 2.5, ty + .16, tz, .7, .14, .3, lean);
}
// Pond cypress: buttressed grey trunk, a narrow crown in green, rust or bare (photos 31-34 are from November).
function cypress(s, x, kind = rng() < .45 ? 1 : rng() < .6 ? 0 : 2, k = 1){
  fr(s, x, 0, rng() * 6); const h = rr(6, 11) * k, lean = C.dmg && rng() < .2 ? rr(-.3, .3) : rr(-.04, .04);
  P('taper', '#7c7266', Math.sin(lean) * h / 2, h / 2, 0, .2 * k, h, .2 * k, 0, 0, -lean); P('cone', '#7c7266', 0, .55, 0, .55 * k, 1.1, .55 * k);
  if (kind === 2){ for (let i = 0; i < 4; i++){ const y = h * rr(.45, .9), a = rng() * 6.28, r = rr(.6, 1.4); seg('#8a8478', Math.sin(lean) * y, y, 0, Math.sin(lean) * y + Math.cos(a) * r, y + rr(.1, .6), Math.sin(a) * r, .05, .02); } return; }
  const cols = kind ? ['#a8643c', '#b47a46', '#96583a', '#a88a4a'] : ['#4f7038', '#5a7a3c', '#46663a'];
  for (let i = 0; i < 3; i++){ const u = i / 3, y = h * (.5 + u * .42), r = (1.25 - u * .6) * k * rr(.85, 1.15); P('blob', pickA(cols), Math.sin(lean) * y + rr(-.2, .2), y, rr(-.2, .2), r, h * .2, r, 0, rng() * 3, -lean); }
}
// Sago palm: a low rosette of stiff fronds.
function sago(s, x){ fr(s, x, 0, rng() * 6); P('cyl', '#5e5446', 0, .3, 0, .22, .6, .22); for (let i = 0; i < 9; i++){ const a = i / 9 * 6.283; P('cone', pickA(['#3f6a34', '#4a7a3a']), Math.cos(a) * .7, .75, Math.sin(a) * .7, .3, 1.5, .08, Math.PI / 2 - .5, Math.PI / 2 - a, 0); } }
// A sign on one or two steel posts, facing the rider. w, h in meters; y is the sign's center height.
function post(s, x, key, w, h, y = 2.3, twin = false){ fr(s, x); const tilt = C.dmg && rng() < .25 ? rr(-.25, .25) : 0; for (const k of twin ? [-w * .35, w * .35] : [0]) P('cyl', '#8e9296', k, (y + h / 2) / 2, 0, .045, y + h / 2, .045, 0, 0, tilt); P('box', key, -Math.sin(tilt) * y, y * Math.cos(tilt), 0, w, h, .04, 0, 0, tilt); }
// Low concrete traffic barrier along offset x.
function barrierWall(s0, s1, x, col = CONC, h = .8){ for (let s = s0; s < s1; s += 3){ fr(s, x); P('box', col, 0, h / 2, -1.5, .34, h, 3.04); P('box', col, 0, .12, -1.5, .6, .24, 3.04); } }
// A semi trailer (nose toward local -z before the turn), on its wheels or blown onto its side.
function trailer(x, z, ry = 0, over = false, col = '#eeeeea'){
  const sy = Math.sin(ry), cy = Math.cos(ry), B = (c, u, y, v, a, b, d, g = 'box', rz = 0) => P(g, c, x + u * cy + v * sy, y, z - u * sy + v * cy, a, b, d, 0, ry, rz);
  if (over){ B(col, 0, 1.32, 0, 2.6, 2.8, 13, 'box', Math.PI / 2); B('#3a3c40', -1.5, 1.3, 4.8, .5, 2.2, 2.6); B('#c8ccd0', 1.42, 1.3, 0, .06, 2.4, 12.6); return; }
  B(col, 0, 2.55, 0, 2.6, 2.8, 13); B('#3a3c40', 0, 1.05, 0, 2.3, .22, 12.6); B('#1f4aa8', 1.31, 3.2, -3, .03, .7, 3.2); B('#1f4aa8', -1.31, 3.2, -3, .03, .7, 3.2);
  for (const v of [4.2, 5.4]) for (const u of [-1.05, 1.05]) B('#1a1a1a', u, .52, v, .52, .36, .52, 'cyl', Math.PI / 2);
  for (const u of [-.8, .8]) B('#5a5e62', u, .5, -4.6, .12, 1, .12);
}
// The tractor that pulls them: a white day cab.
function semiCab(x, z, ry = 0){
  const sy = Math.sin(ry), cy = Math.cos(ry), B = (c, u, y, v, a, b, d, g = 'box', rz = 0) => P(g, c, x + u * cy + v * sy, y, z - u * sy + v * cy, a, b, d, 0, ry, rz);
  B('#3a3c40', 0, .9, .6, 2.2, .3, 6.4); B('#f2f2ee', 0, 2.1, -1.2, 2.4, 2.4, 2.2); B('#f2f2ee', 0, 1.5, -2.9, 2.2, 1.3, 1.4); B('glass', 0, 2.6, -2.33, 2.1, .9, .06); B('#c8ccd0', 0, 1.3, -3.62, 1.5, .9, .06);
  for (const v of [-2.6, 1.6, 2.8]) for (const u of [-1.05, 1.05]) B('#1a1a1a', u, .52, v, .52, .36, .52, 'cyl', Math.PI / 2);
  for (const u of [-1.25, 1.25]) B('#b8bcc0', u, 2.8, -.2, .12, 3.2, .12, 'cyl');
}
// A flatcar on the yard tracks (local z along the rails).
function flatcar(x, z, load = 0){ P('box', '#6a3e30', x, 1.25, z, 2.8, .3, 17); for (const v of [-6, 6]) P('box', '#2a2a2c', x, .7, z + v, 2.2, .7, 2.6); if (load === 1) for (const k of [-.7, .7]) P('cyl', '#8a8e92', x + k, 1.95, z, .55, 14, .55, Math.PI / 2); if (load === 2) for (const k of [-5, 0, 5]) P('box', pickA(['#8a4a3a', '#3a5a7a', '#c8c2b4']), x, 2.6, z + k, 2.5, 2.4, 4.6); }

// A smooth path through control points [s, x] (Catmull-Rom), n pieces per span.
function curve(cp, n = 9){
  const out = [], g = i => cp[Math.max(0, Math.min(cp.length - 1, i))];
  for (let i = 0; i < cp.length - 1; i++) for (let k = 0; k < n; k++){
    const t = k / n, p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), q = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
    out.push([q(0), q(1)]);
  }
  out.push(cp[cp.length - 1].slice()); return out;
}
let RAMPS = [];
// A ramp: one continuous band of asphalt with a yellow line on its left edge and a white one on its right.
function ramp(cp, flip = 1){
  const pts = curve(cp); RAMPS.push(pts);
  band(pts, -4, 4, .07); const far = pts.slice(5);
  band(far, flip * -3.7, flip * -3.55, .1, '#d8b23a'); band(far, flip * 3.55, flip * 3.7, .1, '#e2e2da');
  return pts;
}
// How far the fill under the road reaches from the center line at s (the toe of its slope).
const toe = s => W.rh + SH + 1.9 * Math.max(0, -groundY(s, 60)) + 2.5;
// Is (s, x) clear of the road fill, the interstate and every ramp?
function clear(s, x, pad = 7){
  if (Math.abs(x) < toe(s)) return false;
  if (Math.abs(s - R.ov) < 31) return false;
  for (const pts of RAMPS) for (const q of pts) if (Math.abs(q[0] - s) < pad && Math.abs(q[1] - x) < pad) return false;
  return true;
}
// Scatter plants over a rectangle of track ground, keeping off the pavement. mix: {oak, scrub, pine, sabal, back, cyp, fall}
function woods(s0, s1, x0, x1, n, mix){
  const tot = Object.values(mix).reduce((p, c) => p + c, 0);
  for (let i = 0; i < n; i++){
    const s = rr(s0, s1), x = rr(x0, x1); let r = rng() * tot, k = 'scrub'; for (const m in mix){ r -= mix[m]; if (r <= 0){ k = m; break; } }
    if (!clear(s, x, k === 'oak' || k === 'back' ? 10 : 7)) continue;
    if (k === 'oak') liveOak(s, x, rr(.8, 1.2), 0, C.dmg); else if (k === 'pine') slash(s, x); else if (k === 'sabal') sabal(s, x, C.dmg); else if (k === 'back') backdrop(s, x);
    else if (k === 'cyp') cypress(s, x); else if (k === 'fall') fallTree(s, x); else scrub(s, x);
  }
}

// ---- the stretch ----
export function i10Stretch(){
  const rh = W.rh, dmg = C.dmg, a = R.sigS, b = R.sigN, o = R.ov, X0 = W1(), s0 = sAt(6.9), s1 = sAt(8);
  NOP = []; RAMPS = [];
  approach(s0, a, rh, X0, dmg);
  interchange(a, b, o, rh, dmg);
  northSide(b, rh, X0, dmg);
  bayside(s1, rh, X0, dmg);
  return NOP;
}

// South approach (stops 1-8): pine bank, hotel lawn and hotel on the left; guardrail and woods, the park and ride
// lot, then the gas station and dairy bar on the right.
function approach(s0, a, rh, X0, dmg){
  // left: a grassy bank of young pines (1-3), a concrete apron, the hotel's access road, lawn with small trees (4-5)
  veg(s0, pt(2.9), -1, {pine:5, scrub:4, oak:1}, {step:2.3, near:X0 + 3.5, deep:22, tree:1});
  sideRoad(pt(1), -1, 6, 9, 'conc'); NOP.push([pt(1) - 5, pt(1) + 5, -1]);
  blade('BAYSIDE LN'); sideRoad(pt(3) + 6, -1, 7, 70, 'asph', 'blade:BAYSIDE LN'); NOP.push([pt(3) - 1, pt(3) + 13, -1]);
  for (let s = pt(3.5); s < pt(5.4); s += rr(9, 15)){ const x = -(X0 + rr(6, 22)); if (rng() < .5) crape(s, x, dmg); else liveOak(s, x, rr(.45, .6), 0, dmg); }
  for (let s = pt(3.4); s < pt(5.6); s += rr(7, 11)) liveOak(s, -(X0 + rr(34, 48)), rr(.9, 1.2), 0, dmg);
  // the hotel (6-7): a long low building behind palms, its tall pylon sign, a monument sign at the drive
  { const s = pt(6.1); patch(s, -1, X0 + 14, X0 + 30, -24, 24, 'lot'); lotFrame(s, -1, 0); for (let z = -21; z < 22; z += 2.9) if (rng() < .45) car(X0 + 26, z, Math.PI / 2);
    lotFrame(s, -1, X0 + 37); P('box', '#a7a398', 0, .15, 0, 12.4, .3, 48.4); P('box', 'siding#d6ccb4', 0, 1.9, 0, 12, 3.2, 48); roof('hip', 12, 48, 3.5, 2.6, 'shing#6a5a52', '#d6ccb4', .6, dmg ? 1 : 0);
    for (let z = -21; z <= 21; z += 3.5){ win(-6, 1.7, z, -1, 0, '#e8e4da', 1.2, 1.3, dmg && rng() < .25 ? 3 : -1); P('box', pickA(['#7a2a2a', '#7a2a2a', '#2a3a5a']), -6.04, 1.25, z + 1.4, .06, 2.1, .9); }
    P('box', '#d6ccb4', -8.5, 3.3, 0, 5, .25, 9); for (const z of [-4, 4]) P('box', 'brk#b8a48c', -10.6, 1.65, z, .5, 3.3, .5);          // the porte-cochere
    if (dmg){ P('box', '#6a5a52', -9, .2, 14, 5, .12, 3.4, .05, .6, .04); P('box', '#2a64c8', 2, 4.9, -12, 5, .08, 9, 0, 0, -.4); }
    lotFrame(pt(5.75), -1, X0 + 6); const tl = dmg ? .07 : 0; P('cyl', '#3a3e42', 0, 6.5, 0, .22, 13, .22, 0, 0, tl); P('box', sign('BAYSIDE INN', '#1f6a4a', '#ffffff'), -13 * Math.sin(tl), 13.2, 0, .5, 2.2, 5.2, 0, 0, tl);
    if (dmg) P('box', '#1f6a4a', 5, .14, 3, 2.2, .06, 5, 0, .7, 0);
    for (const [v, x] of [[-7, 7], [-3, 10], [4, 8], [9, 12], [14, 7]]) sabal(pt(6.2) + v, -(X0 + x), dmg);
    sideRoad(pt(7.05), -1, 7, 34, 'asph'); NOP.push([pt(7.05) - 6, pt(7.05) + 6, -1]);
    lotFrame(pt(7.05) - 6, -1, X0 + 4); monument(0, 0, 'BAYSIDE INN', '#1f6a4a', '#ffffff'); for (const z of [-2.2, 2.2]) shrub(.2, 0, z, .6);
    for (let s = pt(7.2); s < a - 8; s += rr(7, 10)) liveOak(s, -(X0 + rr(8, 26)), rr(.8, 1.1), 0, dmg);
  }
  // right: guardrail along the woods (1-2), speed limit and guide signs, woods behind everything down to the station
  guardrail(s0, pt(2.3), X0 + .9); veg(s0, pt(3.5), 1, {oak:4, scrub:4, pine:2}, {step:2.4, near:X0 + 2.8, deep:34, tree:2});
  post(pt(2.05), X0 + 1.6, 'spd45', .62, .78, 2.2); post(pt(2.7), X0 + 3.2, 'ramps', 4.2, 2.1, 3, true);
  veg(pt(3.5), pt(6.2), 1, {oak:5, scrub:3, pine:2, sabal:1}, {step:2, near:X0 + 30, deep:40, tree:1});
  // the park and ride lot (4-6): one long row of cars, solar lights along the road side, a bus shelter, the blue sign
  { const p0 = pt(3.75), p1 = a - 96, sc = (p0 + p1) / 2, L = p1 - p0;
    patch(sc, 1, X0 + 7, X0 + 26, -L / 2, L / 2, 'lot'); for (const v of [-L / 2 + 6, L / 2 - 6]){ patch(sc + v, 1, rh, X0 + 7, -3.6, 3.6, 'asph', .075, '#c4c4c8'); NOP.push([sc + v - 6, sc + v + 6, 1]); }
    lotFrame(sc, 1, 0); const Z = v => F(1) * v;
    for (let v = -L / 2 + 3; v < L / 2 - 2; v += 2.9) if (rng() < .62) car(X0 + 22, Z(v), Math.PI / 2 + (rng() < .2 ? Math.PI : 0));
    for (let v = -L / 2 + 14; v < L / 2 - 6; v += 21){ const bent = dmg && rng() < .3 ? rr(.3, .6) : 0; P('cyl', '#5a5e62', X0 + 8, 2.4 * Math.cos(bent), Z(v) + 2.4 * Math.sin(bent), .07, 4.8, .07, bent); P('box', '#26303e', X0 + 8, 4.9 * Math.cos(bent), Z(v) + 4.9 * Math.sin(bent), 1.1, .06, .8, bent + .5); P('box', '#d8dce0', X0 + 8.4, 4.3 * Math.cos(bent), Z(v) + 4.3 * Math.sin(bent), .5, .12, .25, bent); }
    // bus shelter: four posts, a hip roof, a bench
    { const x = X0 + 4.6, z = Z(L / 2 - 16); for (const i of [-1.3, 1.3]) for (const j of [-.9, .9]) P('box', '#7a5e42', x + j, 1.2, z + i, .14, 2.4, .14); P('cone4', 'shing#5a6a4a', x, 2.75, z, 2.6, .9, 3.4); P('box', '#8a6e4e', x + .5, .5, z, .5, .08, 2.2); }
    post(sc - L / 2 + 1.5, X0 + 3.6, 'pnr', 1.3, 1, 2.4);
    if (dmg){ uprooted(sc + L * .18, X0 + 31, 1); lotFrame(sc, 1, 0); P('box', '#5a5e62', X0 + 14, .1, Z(-L * .2), 1.4, .06, 2.4, 0, .5, 0); P('box', '#e8e4da', X0 + 12, .08, Z(L * .3), 2, .05, 1.2, 0, 1.2, 0); }
    cobra(p0 - 12, 1); cobra(sc + 8, 1); cobra(pt(4.2), -1); cobra(pt(6.6), -1);
  }
  // the gas station with its canopy and roof blown off, the dairy bar at its north end (Adam's must-haves)
  const g = a - 66; gasStation(g, 1); NOP.push([g - 26, g - 10, 1], [g + 44, g + 62, 1]); R.gas = g;
}

// Stops 8-15: the south ramp signal, the fill between tan parapets, the bridge with its green rail and globe lamps,
// I-10 below (three lanes each way and a concrete median barrier), the ramps, the infield basins and their cypress,
// the trestle out over Escambia Bay on the right, the north ramp signal.
function interchange(a, b, o, rh, dmg){
  const drop = -groundY(o, 0), WL = 318, WR = 85;
  // the interstate: one band of pavement from the far west to the head of the bay bridge, passing under the deck
  { const pts = []; for (let x = -WL; x <= WR; x += 13.4) pts.push([o, Math.min(WR, x)]); band(pts, -19, 19, .06);
    for (const k of [-1, 1]){
      for (const [v, c] of [[4.6, '#d8b23a'], [18.4, '#e2e2da']]){ fr(o + k * v, (WR - WL) / 2); P('box', c, 0, .1, 0, WL + WR, .01, .15); }
      for (const v of [9.2, 13.8]) for (let x = -WL + 6; x < WR; x += 11){ fr(o + k * v, x); P('box', '#e2e2da', 0, .1, 0, 3.2, .01, .13); }
    }
    for (let x = -WL + 2; x < WR; x += 3){ fr(o, x); P('box', '#b8b4a8', 0, .45, 0, 3.04, .9, .5); }
  }
  // ramps. South signal: the eastbound exit arrives from the left, the entrance to the bay bridge leaves to the right.
  // North signal: the westbound exit and entrance are both on the left; the right side there is only woods (stop 15).
  ramp([[a, -rh], [a, -26], [a + 12, -62], [a + 46, -122], [o - 46, -190], [o - 27, -250], [o - 23.2, -WL]], -1);
  ramp([[b, -rh], [b, -26], [b - 12, -62], [b - 46, -122], [o + 46, -190], [o + 27, -250], [o + 23.2, -WL]]);
  ramp([[a, rh], [a, 24], [a + 13, 45], [a + 50, 60], [o - 62, 64], [o - 36, 70], [o - 23.4, WR - 3]]);
  NOP.push([a - 14, a + 14, 0], [b - 14, b + 14, 0]);
  signals(a, 5, 'SCENIC HWY'); signals(b, 5, 'SCENIC HWY');
  // shields and arrows at the two signals, the airport sign past the first one (stop 8, right)
  for (const [s, sd, txt] of [[a - 13, 1, 'EAST  >'], [a - 13, -1, '<  EAST'], [b - 13, -1, '<  WEST']]){ fr(s, sd * (rh + SH + 1.3)); P('cyl', '#9ea2a6', 0, 1.4, 0, .04, 2.8, .04); P('box', 'i10', 0, 2.55, 0, .8, .8, .03); P('box', sign(txt, '#f2f2ee', '#111111', 'bold 28px Arial, sans-serif'), 0, 1.85, 0, .8, .32, .03); }
  post(a + 13, rh + SH + 1.6, 'airport', .7, .7, 2.3);
  // the bay bridge is out, so the entrance ramp to I-10 east is shut off at its mouth
  fr(a, rh + SH + 5.5, 0, Math.PI / 2); barricade(0, -2.2, 0, 'closed'); barricade(0, 2.2, 0); barrel(-1.2, -4.4); barrel(.9, 4.6, dmg ? 1 : 0);
  // the road on its fill and bridge: sidewalk slabs, a tan concrete parapet on both sides, the green rail only over the lanes
  const f0 = a + 24, f1 = b - 24;
  strip(R.ov0 - 2, R.ov1 + 2, -(rh + SH), -rh, .1, '#d8d6cc'); strip(R.ov0 - 2, R.ov1 + 2, rh, rh + SH, .1, '#d8d6cc');
  for (let s = f0; s < f1; s += 3){ const p = pitch(s), dy = Math.tan(p) * 1.5, on = s > R.ov0 - 3 && s < R.ov1;
    deck(s, 0); if (on) P('box', '#b8b4a4', 0, -.7 + dy, -1.5, 2 * (rh + SH) + .8, 1.3, 3.04, p);
    for (const sd of [-1, 1]){ P('box', TAN, sd * (rh + SH + .1), .36 + dy, -1.5, .45, .72, 3.04, p); if (on) P('box', 'railg', sd * (rh + SH + .1), 1.04 + dy, -1.5, .05, .64, 3.04, p); } }
  for (const sd of [-1, 1]) for (const s of [f0, f1]){ deck(s, sd * (rh + SH + .1)); P('box', TAN, 0, .25, 0, .7, .5, 1.6); }
  // piers and caps under the deck, at the median and beside the outer shoulders
  for (const v of [-22.5, 0, 22.5]){ deck(o + v, 0); for (const x of [-5, 0, 5]) P('cyl', '#b8b4a4', x, -1.3 - (drop - 1.3) / 2, 0, .55, drop - 1.3, .55); P('box', '#a8a494', 0, -1.7, 0, 2 * rh + 3, .8, 1.3); }
  // green three-globe lamps along the bridge parapets (stop 12), tall street lights on the fills
  for (const sd of [-1, 1]) for (const v of [-20, -7, 7, 20]){ deck(o + v + sd * 3, sd * (rh + SH + .1), 0, .7); const hit = dmg && sd < 0 && v === 7; globes(0, 0, 3, GREEN, 4, hit ? .5 : 0); }
  for (const [s, sd] of [[a + 34, 1], [a + 78, -1], [o - 38, 1], [o + 38, -1], [o + 80, 1], [b - 36, -1]]) cobra(s, sd, true);
  // high-mast lights standing in the infields (stop 11, left); the storm dropped one across the grass
  for (const [v, x, down] of [[-52, -44, 0], [58, -52, 0], [-70, -150, 1], [44, 46, 0]]){ fr(o + v, x); if (down && dmg){ P('cyl', '#8f9396', 6, .5, -9, .28, 24, .28, Math.PI / 2 - .03, .6, 0); P('cyl', '#8f9396', 0, 1, 0, .34, 2, .34); P('cyl', '#6a6e72', 12.6, .8, -18.4, 1.5, .25, 1.5, Math.PI / 2, .6, 0); continue; } P('cyl', '#8f9396', 0, 12, 0, .28, 24, .28); P('cyl', '#6a6e72', 0, 24.2, 0, 1.5, .25, 1.5); for (let k = 0; k < 6; k++){ const a2 = k / 6 * 6.283; P('box', '#e8e8e2', Math.cos(a2) * 1.5, 24, Math.sin(a2) * 1.5, .5, .25, .5); } }
  // the exit sign bridge over the westbound lanes, west of the overpass
  { const x = -84; for (const v of [2.4, 21]){ fr(o + v, x); P('cyl', '#8f9396', 0, 3.9, 0, .2, 7.8, .2); } fr(o + 11.7, x); P('box', '#8f9396', 0, 7.7, 0, .3, .3, 19); P('box', '#8f9396', 0, 6.7, 0, .2, .2, 19); for (let z = -9; z <= 9; z += 3) P('box', '#8f9396', 0, 7.2, z, .12, 1, .12, .5); P('box', 'exit17', .25, 6.6, -2, .1, 3, 6, 0, 0, dmg ? .12 : 0); }
  // infield basins left of the road: rain-filled retention ponds ringed with reeds and young pond cypress (stops 9-14)
  for (const k of [-1, 1]){ const sc = o + k * 86;
    for (const [v, x, r1, r2] of [[0, -46, 20, 12], [k * 14, -58, 14, 10], [-k * 12, -40, 12, 8]]){ fr(sc + v, x); P('disc', '#4e6068', 0, .09, 0, r1, 1, r2, 0, .4 * k, 0); }
    for (let i = 0; i < 16; i++){ const t = i / 16 * 6.283; reeds(sc + Math.sin(t) * rr(20, 24) + (i % 3) * 2, -48 + Math.cos(t) * rr(15, 19), rr(.7, 1)); }
    woods(sc - 44, sc + 44, -100, -22, 46, {cyp:7, fall:1, scrub:1.5});
    woods(sc - 40, sc + 40, -78, -24, 5, {oak:1});
  }
  // beyond the ramps on the left: more basin trees, then the tree line the interstate cuts through
  woods(a - 4, o - 34, -215, -112, 26, {cyp:3, pine:3, scrub:3, oak:2}); woods(o + 34, b + 4, -215, -112, 26, {cyp:3, pine:3, scrub:3, oak:2});
  for (const k of [-1, 1]) for (let x = -300; x < -40; x += rr(6, 9)) backdrop(o + k * rr(150, 190) + (x + 300) * -k * .12, x);
  for (const k of [-1, 1]) for (let x = -300; x < -150; x += rr(7, 10)) backdrop(o + k * rr(40, 60), x);
  // right of the road: trees crowd both fills (stops 9-10, 13-14), with a gap at the bridge that shows the bay
  woods(a + 16, o - 33, toe(a + 40) - 3, 56, 90, {oak:5, scrub:4, back:3, sabal:1}); woods(a + 30, o - 44, 70, 84, 16, {oak:3, scrub:4, pine:2});
  woods(o + 33, b + 6, toe(b - 40) - 3, 80, 150, {oak:5, scrub:4, back:3, pine:1, sabal:1});
  // traffic stranded on the interstate; I-10 east is shut at the bay bridge
  for (const [v, x, ry, tk] of [[-14, -62, 0, false], [-8, -98, .1, true], [-15, 24, 0, false], [-9, -170, 0, false], [8, -24, Math.PI, false], [14, -70, Math.PI, true], [9, 38, Math.PI + .3, false], [15, 70, Math.PI, false], [10, -140, Math.PI, false], [15, -205, Math.PI, true]]){ fr(o + v, x); car(0, 0, Math.PI / 2 + ry, undefined, tk); }
  fr(o - 11.5, 62); barricade(0, -2.6, 0, 'closed'); barricade(0, 2.6, 0); for (const z of [-6.4, 6.4]) barrel(0, z); barrel(-3, 5, 1);
  fr(o + 11.5, -46, 0, .5); P('box', '#e8e8e6', 0, 2.2, 0, 2.6, 2.9, 12); P('box', '#2a2a2c', 0, .9, 0, 2.4, .4, 12); P('box', '#8a1e22', 1.6, 1.7, -8, 2.5, 2.8, 3, 0, .9, 0); for (const z of [-4, 4, 5]) for (const x of [-1.2, 1.2]) P('cyl', '#1a1a1a', x, .5, z, .5, .35, .5, 0, 0, Math.PI / 2);
  // the bay bridge: low trestle spans out over the water; the surge knocked a run of eastbound spans off their caps
  const y0 = (x, v) => -groundY(o + v, x) - drop;                 // lifts a frame back up to interstate grade
  for (const v of [-11.5, 11.5]){ const eb = v < 0;
    for (let x = WR + 8; x < 420; x += 16){
      const gone = dmg && eb && x > 180 && x < 250, tilt = gone ? rr(.25, .5) * (rng() < .5 ? -1 : 1) : 0;
      fr(o + v, x, y0(x, v)); const hg = tp.y - drop;
      for (const z of [-4, 4]) P('cyl', '#b0aea4', 8, -hg / 2 - .9, z, .5, hg, .5); P('box', '#a8a69c', 8, -1.2, 0, 1.4, .8, 12);
      if (gone && rng() < .4) continue;
      P('box', '#c4c2b8', 0, gone ? -hg * rr(.5, .9) : -.4, gone ? rr(-3, 3) : 0, 16.1, .9, 11.4, tilt, 0, gone ? rr(-.2, .2) : 0);
      if (!gone) for (const z of [-5.5, 5.5]) P('box', '#d0cec4', 0, .4, z, 16.1, .8, .3);
    } }
}

// Stops 15-20: a low concrete wall and woods on the right; on the left the blue-canopy station, Northpointe Pkwy,
// the trailer lot with its white metal building, and the dollar store.
function northSide(b, rh, X0, dmg){
  const end = pt(20.5);
  barrierWall(b + 12, end, X0 + 2.4); veg(b + 10, end, 1, {oak:5, scrub:4, pine:2, sabal:1}, {step:1.7, near:X0 + 4.5, deep:40, tree:1});
  for (const k of [16.2, 18, 19.6]) cobra(pt(k), 1); post(pt(19.1), X0 + 1.4, 'spd45', .62, .78, 2.2);
  // the second station (16-17): blue and white canopy on four columns, a small store, an iron fence along the walk
  { const s = pt(16.75), Z = v => F(-1) * v; patch(s, -1, X0 + 2, X0 + 36, -17, 17, 'asph', .07, '#c8c8cc');
    for (const v of [-14, 14]){ patch(s + v, -1, rh, X0 + 2, -3.2, 3.2, 'asph', .075, '#c8c8cc'); NOP.push([s + v - 5, s + v + 5, -1]); }
    roadFence(s - 9.6, s + 9.6, -(X0 + 1.2), 'iron', 1.1, 0);
    lotFrame(s, -1, X0 + 15);
    for (const x of [-4, 4]) for (const z of [-7.5, 7.5]) P('box', '#f1f0ea', x, 2.6, Z(z), .34, 5.2, .34);
    P('box', '#f1f0ea', 0, 5.5, 0, 11, .5, 19); for (const [x, z, sx, sz] of [[-5.5, 0, .1, 19], [5.5, 0, .1, 19], [0, -9.5, 11, .1], [0, 9.5, 11, .1]]){ if (dmg && x > 0) continue; P('box', 'bluefascia', x, 5.55, z, sx, .9, sz); }
    if (dmg){ P('box', '#1f4aa8', 9, .12, Z(4), .9, .06, 8, 0, .5, 0); P('box', '#8a8e92', 7.5, 5.2, Z(-5), 5, .08, 4, 0, 0, -.9); }
    for (const z of [-5, 5]){ P('box', '#bdb9ae', 0, .12, Z(z), 6.4, .24, 1.5); for (const x of [-1.8, 1.8]){ P('box', '#1f4aa8', x, 1.05, Z(z), .8, 1.7, 1); P('box', '#f1f0ea', x, 2, Z(z), .84, .3, 1.04); if (dmg) P('box', '#f2d21a', x, 1.7, Z(z), .9, .1, 1.1, .2, .3, 0); } }
    shopBlock(11, 0, 15, 7, 3.6, '#e8e2d0', {signs:['FOOD STORE'], signBg:'#f2d21a', signFg:'#1a1a1a', bay:7.5, board:dmg});
    car(1.9, Z(-1), 0, '#e8e8e6', false); car(8, Z(9), Math.PI / 2);
    lotFrame(s + 16, -1, X0 + 3.5); const tl = dmg ? -.05 : 0; P('cyl', '#f1f0ea', 0, 5.5, 0, .2, 11, .2, 0, 0, tl); if (dmg){ for (const y of [9.2, 11.4]) P('box', '#1f4aa8', 0, y, 0, 2.6, .12, .4); for (const k of [-1.3, 1.3]) P('box', '#1f4aa8', k, 10.3, 0, .12, 2.3, .4); } else P('box', sign('FUEL', '#1f4aa8', '#ffffff', 'bold 34px Arial, sans-serif'), 0, 10.3, 0, 2.6, 2.2, .4);
    P('box', sign('DISCOUNT TOBACCO', '#f2d21a', '#c8202a'), 2.2, .8, -1.5, .1, 1.2, 2.4, 0, .3, dmg ? .5 : 0);
    for (const v of [-22, -18]) sabal(s + v, -(X0 + rr(5, 9)), dmg); veg(s - 17, s + 17, -1, {oak:3, sabal:2, scrub:3}, {step:3, near:X0 + 38, deep:20});
  }
  // Northpointe Pkwy (18): a wide entrance split by a planted island
  { const s = pt(18); blade('NORTHPOINTE PKWY'); sideRoad(s, -1, 15, 80, 'asph', 'blade:NORTHPOINTE PKWY'); NOP.push([s - 10, s + 10, -1]);
    lotFrame(s, -1, X0 + 14); P('box', '#7f9a4f', 0, .16, 0, 16, .2, 3); P('box', '#b3b1a8', 0, .12, 0, 16.4, .16, 3.4); for (const x of [-4, 3]){ P('blob', '#3c5a2c', x, .5, 0, 1, .6, 1.1); } sabal(s, -(X0 + 12), dmg); sabal(s + .5, -(X0 + 19), dmg);
    post(s, -(X0 + 4.6), 'warn:side', .7, .7, 1.9); }
  // the trailer lot (18-19): semi trailers nose to the road, one blown onto its side, a day cab, the white metal building
  { const s = pt(19), Z = v => F(-1) * v; patch(s, -1, X0 + 2, X0 + 46, -15, 13, 'lot', .07, '#b8b8b4'); patch(s - 2, -1, rh, X0 + 2, -4, 4, 'asph', .075, '#c4c4c8'); NOP.push([s - 8, s + 4, -1]);
    lotFrame(s, -1, X0 + 20);
    trailer(-2, Z(-11), Math.PI / 2); trailer(-2, Z(-7.2), Math.PI / 2, dmg); trailer(14, Z(-12), Math.PI / 2, false, '#e4e6e8'); semiCab(-4, Z(8), -Math.PI / 2 + .3);
    // white metal shop: two roll-up doors, a low-slope roof (a sheet of it peeled back)
    P('box', 'metal#f0f0ec', 16, 2.2, Z(3), 9, 4.4, 14); P('box', 'metal#c8ccd0', 16, 4.55, Z(3), 9.6, .2, 14.6, 0, 0, .05); for (const z of [-1, 5]) P('box', '#d8dadc', 11.46, 1.6, Z(z), .06, 3.2, 3.6); P('box', '#3a3a3a', 11.46, 1.05, Z(8.6), .06, 2.1, .9);
    P('box', sign('TRAILER LEASING', '#f0f0ec', '#1f4aa8'), 11.44, 3.8, Z(2), .05, .7, 6);
    if (dmg){ P('box', 'metal#c8ccd0', 9, .2, Z(12), 4, .06, 2.6, .1, .8, .1); P('box', 'metal#c8ccd0', 15, 5.3, Z(8), 4, .06, 3, 0, 0, .7); }
    for (let k = 0; k < 5; k++) liveOak(s - 12 + k * 7, -(X0 + 52 + rr(0, 8)), rr(.9, 1.2), 0, dmg);
  }
  // the dollar store (19-20): lawn with small oaks out front, the yellow pylon sign, then a side street
  { const s = pt(20.05), w = 22; patch(s, -1, X0 + 9, X0 + 24, -w / 2 - 3, w / 2 + 3, 'lot'); lotFrame(s, -1, 0); for (let z = -w / 2; z < w / 2; z += 2.9) if (rng() < .4) car(X0 + 20, z, Math.PI / 2);
    lotFrame(s, -1, X0 + 32); shopBlock(-7, 0, w, 14, 5, '#d8d4c8', {signs:['DOLLAR STORE'], signBg:'#f2d21a', signFg:'#1a1a1a', bay:w, board:1});
    for (const v of [-8, -1, 7]) liveOak(s + v, -(X0 + 5), rr(.4, .5), 0, dmg);
    lotFrame(s + w / 2 + 3, -1, X0 + 3); P('box', '#26282c', 0, 3, 0, .22, 6, .22); P('box', sign('DOLLAR STORE', '#f2d21a', '#1a1a1a'), 0, 6, 0, .22, 1.8, 3, 0, 0, dmg ? .12 : 0);
    patch(s - w / 2 - 4, -1, rh, X0 + 9, -3, 3, 'asph', .075, '#c4c4c8'); NOP.push([s - w / 2 - 9, s - w / 2 + 1, -1]);
    sideRoad(pt(20.55), -1, 6, 60, 'asph'); NOP.push([pt(20.55) - 5, pt(20.55) + 5, -1]);
  }
}

// Stops 21-37: condos below the road and the bay; houses, Piper Glen and Baybrook Dr; the open field and the rail yard;
// the signal at the rail crossing; the cypress wetland and wet meadow; chain-link and pines; the blue townhouses.
function bayside(s1, rh, X0, dmg){
  // ---- right ----
  // the condos (21): two tan buildings, a boat on its trailer, sago palms along the drive, the bay behind
  { const s = pt(21.2); guardrail(pt(20.6), s - 6, X0 + 1, 0); patch(s + 2, 1, rh, X0 + 30, -3, 3, 'asph', .07, '#c4c4c8'); patch(s + 2, 1, X0 + 14, X0 + 30, -14, 12, 'lot'); NOP.push([s - 4, s + 8, 1]);
    for (const [v, x, wd] of [[-9, 40, 18], [12, 44, 16]]){ lotFrame(s + v, 1, X0 + x); house({w:wd, d:9, fl:2, wall:'#d8c8a8', mat:'siding', roof:'hip', rise:2.2, raise:.3, rc:'shing#7a6a5a', tarp:dmg && v > 0}); }
    lotFrame(s, 1, X0 + 18); P('box', '#f2f2ee', 0, 1.1, F(1) * -6, 2, .9, 6, 0, .2, 0); P('box', '#b8262a', 0, .75, F(1) * -6, 2.04, .2, 6.04, 0, .2, 0); P('box', '#5a5e62', 0, .4, F(1) * -6, 1.6, .12, 6.6, 0, .2, 0); seg('#e8e8e2', 0, 1.5, F(1) * -6, 0, 5.5, F(1) * -6, .05);
    for (const v of [-3, 1, 6]) sago(s + v, X0 + 6 + rr(-1, 1)); crape(s - 5, X0 + 9, dmg); car(6, F(1) * 4, Math.PI / 2); car(6, F(1) * 7, Math.PI / 2);
  }
  // woods to the field (22-25), the T-intersection arrows across from Baybrook Dr (24)
  veg(pt(21.75), pt(25.3), 1, {oak:5, scrub:4, sabal:1, pine:1}, {step:1.7, near:X0 + 2.6, deep:36, tree:2});
  { const s = pt(24.05); post(s, X0 + 1.8, 'dblarrow', 1.5, .75, 1.7); for (const k of [-3.2, 3.2]){ fr(s + k, X0 + 1.5); P('cyl', '#8e9296', 0, .7, 0, .04, 1.4, .04); P('box', '#f2c21a', 0, 1.5, 0, .5, .5, .03, 0, 0, Math.PI / 4); } }
  // the open field (25-28): mown grass, clipped hedge rows, light poles; the rail yard and its flatcars beyond; guardrail from 27
  { const f0 = pt(25.35), f1 = pt(28.75), L = f1 - f0;
    for (const x of [14, 19, 24]) for (let s = f0 + 6 + (x % 5) * 2; s < f1 - 8; s += 12){ if (rng() < .2) continue; lotFrame(s, 1, X0 + x); hedge(0, -3.6, 3.6, .9, 1); }
    guardrail(pt(26.9), f1 - 2, X0 + 1);
    for (let s = f0 + 10; s < f1; s += 30){ fr(s, X0 + 9); P('taper', '#6a5a46', 0, 4.5, 0, .15, 9, .15, C.dmg && rng() < .3 ? rr(-.2, .2) : 0); P('box', '#d8dce0', -.8, 8.7, 0, 1.6, .12, .3); }
    // three yard tracks on ballast, 60-80 m off the road
    for (const x of [62, 70, 78]){ strip(f0 - 20, f1 + 30, X0 + x - 1.9, X0 + x + 1.9, .06 + groundY((f0 + f1) / 2, X0 + x), '#8a8478'); for (let s = f0 - 20; s < f1 + 30; s += 6){ fr(s, X0 + x); for (const k of [-.75, .75]) P('box', '#5a4a40', k, .16, -3, .1, .12, 6.04); } }
    for (const [x, t, ld] of [[62, .08, 0], [62, .34, 1], [62, .62, 0], [70, .2, 2], [70, .5, 0], [70, .8, 1], [78, .12, 0], [78, .44, 0], [78, .7, 2]]){ fr(f0 + L * t, X0 + x); flatcar(0, 0, ld); }
    for (let s = f0 - 10; s < f1 + 20; s += rr(5, 8)) backdrop(s, X0 + rr(96, 104));
  }
  // palms and planting at the plant entrance (29-30), then chain-link with pines behind (31-34) and a gate (33)
  { const s = pt(29); for (const [v, x] of [[10, 5], [18, 6], [26, 5], [34, 6.5], [42, 5.5]]) datePalm(s + v, X0 + x); for (let v = 8; v < 46; v += rr(2.5, 4)){ fr(s + v, X0 + rr(7, 11)); shrub(0, 0, 0, rr(.6, 1.1)); }
    for (const [v, x] of [[14, 9], [30, 10]]) sabal(s + v, X0 + x, dmg);
    // the plant behind: a long tan shed, tanks and a stack
    lotFrame(s + 30, 1, X0 + 58); P('box', 'metal#cfc6b0', 0, 4, 0, 16, 8, 44); P('box', 'metal#8c9196', 0, 8.3, 0, 16.6, .5, 44.6); for (const z of [-30, -36]){ P('cyl', '#d8dadc', -4, 4.5, z, 3.4, 9, 3.4); P('cone', '#b8bcc0', -4, 9.6, z, 3.5, 1.2, 3.5); } P('cyl', '#b8b4a8', 6, 9, -34, .8, 18, .8);
    patch(s + 28, 1, X0 + 12, X0 + 48, -22, 24, 'lot', .07, '#b0b0ac'); lotFrame(s + 28, 1, 0); for (let z = -18; z < 20; z += 2.9) if (rng() < .5) car(X0 + 40, z, Math.PI / 2);
  }
  { const c0 = pt(30.55), c1 = pt(34.6), g = pt(33.05); roadFence(c0, g - 2.4, X0 + 3.4, 'chain', 1.8); roadFence(g + 2.4, c1, X0 + 3.4, 'chain', 1.8);
    fr(g, X0 + 3.4); for (const k of [-2.4, 2.4]) P('cyl', '#9aa0a4', 0, 1.1, k, .06, 2.2, .06); P('box', 'chain', -1.2, .95, -1.6, 2.4, 1.8, .04, 0, dmg ? .5 : 0, 0); P('box', 'chain', 0, .95, 1.2, .04, 1.8, 2.4);
    veg(c0, c1, 1, {pine:4, scrub:4, oak:3, sabal:1}, {step:1.6, near:X0 + 5.5, deep:30, tree:1}); for (const k of [30.9, 31.2, 33.9]) sago(pt(k), X0 + 5); }
  // the blue townhouses (34.6-37): two rows of narrow three-story units, garages below, palms along the road
  { const t0 = pt(34.75), n = Math.max(6, Math.min(12, Math.floor((s1 - 4 - t0) / 5.3))), X = X0 + 19;
    for (let i = 0; i < n; i++){ if (i === Math.floor(n / 2)) continue; const s = t0 + 3 + i * 5.3, col = i < n / 2 ? pickA(['#8fb0d0', '#7fa3c8']) : pickA(['#5f86b4', '#557aa8']), wall = 'siding' + col, zb = (i % 2 ? .7 : 0);
      lotFrame(s, 1, X + zb); P('box', '#c9c6bd', 0, .1, 0, 11.2, .2, 5.4); P('box', wall, 0, 4.4, 0, 11, 8.4, 5.2); roof('front', 11, 5.2, 8.6, 2.1, 'shing#5a5e66', wall, .35, dmg && rng() < .35 ? 1 : 0);
      const tw = dmg && rng() < .2; P('box', '#f2f0e8', -5.54, 1.25, .7, .06, 2.3, 2.7, 0, 0, tw ? .25 : 0); P('box', '#f2f0e8', -5.54, 1.2, -1.75, .06, 2.1, .9); P('box', '#f2f0e8', -5.52, 2.75, 0, .1, .16, 5.3); P('box', '#f2f0e8', -5.52, 5.6, 0, .1, .16, 5.3);
      for (const [y, z] of [[4.2, -1.3], [4.2, 1.3], [7, -1.3], [7, 1.3]]) win(-5.5, y, z, -1, 0, '#f2f0e8', 1, 1.4, dmg && rng() < .15 ? 3 : -1); win(-5.5, 9.4, 0, -1, 0, '#f2f0e8', .7, .7);
      P('box', '#f2f0e8', -6.1, 3.1, 1.3, 1.2, .1, 2.2); P('box', 'rail', -6.68, 3.6, 1.3, .04, .9, 2.2);
      drive(X + zb, .7, -5.5, 3); if (rng() < .45) car(-9, .7, Math.PI / 2 + (rng() < .5 ? Math.PI : 0));
      fr(s, X0 + 15); shrub(0, 0, 2, .5); }
    for (let s = t0 + 1; s < s1 - 3; s += rr(8, 11)) sabal(s, X0 + rr(3.5, 5.5), dmg);
    for (let s = t0; s < s1; s += 6){ if (rng() < .6) liveOak(s, X0 + rr(40, 50), rr(.8, 1.1), 0, dmg); }
    post(t0 + n * 2.65, X0 + 2.2, sign('BAY POINTE', '#ece6d6', '#2a3a5a'), 1.8, .5, .8, true);
  }
  // ---- left ----
  // the creek culvert with its iron rail (21), a white two-story house behind a brick wall, Piper Glen and its brick ranch houses (22)
  { roadFence(pt(20.75), pt(21.25), -(X0 + 1.4), 'iron', 1.1, 0); veg(pt(20.7), pt(21.4), -1, {scrub:5, oak:3, fall:1}, {step:1.8, near:X0 + 3, deep:24});
    const s = pt(21.75); lotFrame(s, -1, X0 + 16); house({w:11, d:9, fl:2, wall:'#f1efe8', mat:'siding', roof:'hip', rise:2.4, raise:.4, rc:'shing#6a6a6e', porch:'part', cols:'post', pd:2, tarp:dmg});
    P('box', '#8a6a4a', -4.5, 3.2, 3, 2.2, .14, 4); P('box', 'rail#6a4a32', -5.6, 3.7, 3, .04, .9, 4);
    for (let z = -6; z <= 6; z += 3){ P('box', 'brk#9a5a48', -10, .5, z, .3, 1, 3); P('box', 'brk#9a5a48', -10, .65, z - 1.5, .42, 1.3, .42); }
    for (const z of [-4, -1, 2, 5]) P('cone', '#3c5a2c', -8.6, 1, z, .5, 2, .5);
    blade('PIPER GLEN'); sideRoad(pt(22.25), -1, 7, 70, 'asph', 'blade:PIPER GLEN'); NOP.push([pt(22.25) - 6, pt(22.25) + 6, -1]);
    resLot(pt(22.25) + 14, -1, 'ranch', {yard:12, o:{wall:'brk#a8684e', mat:''}});
  }
  // the brick apartment house (23): round clipped shrub, a pindo palm, a board fence along its cracked drive
  { const s = pt(23.1); lotFrame(s, -1, X0 + 20); house({w:15, d:9, fl:2, wall:'brk#9a5e4a', roof:'hip', rise:2, raise:.3, rc:'shing#5a5a5e', tarp:dmg});
    fr(s - 6, -(X0 + 6)); P('blob', '#47682f', 0, 1.3, 0, 2, 1.6, 2); datePalm(s - 11, -(X0 + 9));
    sideRoad(s + 10, -1, 5, 16, 'conc'); NOP.push([s + 6, s + 14, -1]); roadFence(s + 13.5, pt(24) - 8, -(X0 + 9), 'wood', 1.8);
    for (let k = 0; k < 4; k++) liveOak(s + 14 + k * 6, -(X0 + rr(14, 24)), rr(.9, 1.2), 0, dmg); }
  // Baybrook Dr (24): a divided entrance with a planted island and a low monument sign
  { const s = pt(24.1); blade('BAYBROOK DR'); sideRoad(s, -1, 14, 70, 'asph', 'blade:BAYBROOK DR'); NOP.push([s - 10, s + 10, -1]);
    lotFrame(s, -1, X0 + 13); P('box', '#b3b1a8', 0, .12, 0, 14.4, .16, 3.4); P('box', '#6a5a40', 0, .18, 0, 14, .2, 3); for (let x = -5; x <= 5; x += 2.5) shrub(x, .2, rr(-.4, .4), .55); monument(-5.5, 0, 'BAYBROOK', '#3a3a3a', '#e8e0c8'); crape(s + .3, -(X0 + 16), dmg);
    for (const k of [-9, 9]) crape(s + k, -(X0 + 6), dmg); }
  // a gravel drive (25), then a solid hedgerow of vines and scrub to the crossing (25-28)
  { const s = pt(25); sideRoad(s, -1, 3.6, 22, 'sand'); NOP.push([s - 4, s + 4, -1]); for (const k of [-2.6, 2.6]){ fr(s + k, -(X0 + 2)); P('cyl', '#d8b23a', 0, .9, 0, .05, 1.8, .05, 0, 0, k * .08); }
    for (const [u, v] of [[pt(24.35), s - 3], [s + 3, pt(28.6)]]){ for (let q = u; q < v; q += rr(1.6, 2.4)) scrub(q, -(X0 + rr(2.6, 4.2)), rr(1, 1.35)); veg(u, v, -1, {oak:4, fall:3, scrub:3, pine:1}, {step:2.2, near:X0 + 6, deep:24, tree:1}); } }
  // ---- the rail crossing and its signal (29) ----
  railCrossing(pt(29), rh, X0, dmg);
  // the cypress wetland (30-31): dark standing water, bare and rust-colored trunks
  { const c0 = pt(29.55), c1 = pt(31.7);
    for (let s = c0 + 6; s < c1 - 4; s += 9){ fr(s, -(X0 + 30)); P('disc', '#3c4a44', 0, .1, 0, 22, 1, 9, 0, rr(-.2, .2), 0); }
    for (let s = c0; s < c1; s += rr(1.1, 1.9)){ const x = -(X0 + rr(8, 52)); cypress(s, x, rng() < .5 ? 2 : rng() < .6 ? 1 : 0, rr(.9, 1.25)); }
    for (let s = c0; s < c1; s += rr(2, 3.4)){ if (rng() < .5) reeds(s, -(X0 + rr(3.5, 7))); else scrub(s, -(X0 + rr(3.5, 6)), rr(.6, .9)); if (rng() < .25) fallTree(s, -(X0 + rr(5, 8))); } }
  // the wet meadow (32-33): open grass and reeds, dead snags, the far tree line
  { const m0 = pt(31.7), m1 = pt(33.7); veg(m0, m1, -1, {reeds:6, snag:2.2, scrub:.8, fall:.4}, {step:1.5, near:X0 + 3, deep:46}); for (let s = m0; s < m1; s += rr(3, 5)) cypress(s, -(X0 + rr(40, 54)), 2); }
  // the cypress pond (34): green and orange crowns over the water, then the kudzu thicket (35-37)
  { const c0 = pt(33.7), c1 = pt(35.1); for (let s = c0 + 4; s < c1 - 2; s += 8){ fr(s, -(X0 + 22)); P('disc', '#3c4a44', 0, .1, 0, 13, 1, 8); }
    for (let s = c0; s < c1; s += rr(1.2, 2)) cypress(s, -(X0 + rr(7, 40)), rng() < .55 ? 1 : 0, rr(1, 1.3)); for (let s = c0; s < c1; s += rr(2.4, 4)) reeds(s, -(X0 + rr(3.5, 6))); }
  { const k0 = pt(35.1); for (let s = k0; s < s1; s += rr(1.5, 2.3)) scrub(s, -(X0 + rr(3, 7)), rr(1, 1.5)); veg(k0, s1, -1, {oak:4, scrub:4, pine:1, fall:1}, {step:2, near:X0 + 8, deep:26, tree:1}); }
}

// The signal where the rail spur crosses Scenic Highway (stop 29): the track across the road, a cantilever with red
// flashers over the lanes, crossbucks and gates, a side road on the left and the plant's entrance on the right.
function railCrossing(s, rh, X0, dmg){
  NOP.push([s - 14, s + 24, 0]);
  signals(s, 5, 'SCENIC HWY'); blade('LANGLEY AVE');
  sideRoad(s, -1, 9, 80, 'asph'); sideRoad(s, 1, 10, 56, 'asph');
  // the track: ballast shoulders beside the road, concrete panels across it, two rails
  const t = s + 13; for (const sd of [-1, 1]) strip(t - 2, t + 2, sd * (rh + SH), sd * (rh + (sd > 0 ? 58 : 34)), .07, '#8a8478');
  fr(t, 0); P('box', '#b8b6ac', 0, .03, 0, 2 * rh + 4.4, .05, 3.2); for (const k of [-.75, .75]){ fr(t + k, (58 - 34) / 2); P('box', '#4a4038', 0, .12, 0, 2 * rh + 92, .12, .1); }
  // cantilever on the right for northbound traffic, a plain flasher mast on the left for southbound
  fr(t - 5, X0 + 1.2); P('cyl', '#b8bcc0', 0, 3.6, 0, .2, 7.2, .2); P('box', '#b8bcc0', -5, 6.9, 0, 10, .14, .14); P('box', '#b8bcc0', -5, 6.1, 0, 10, .1, .1); for (let x = -9.5; x <= 0; x += 1.9) P('box', '#b8bcc0', x, 6.5, 0, .08, .9, .08, 0, 0, .5);
  for (const x of [-8.6, -4.6]) for (const k of [-.45, .45]){ P('cyl', '#1a1a1a', x + k, 5.6, .1, .34, .12, .34, Math.PI / 2); P('cyl', '#c8202a', x + k, 5.6, .18, .22, .06, .22, Math.PI / 2); }
  for (const [sd, v] of [[1, -5], [-1, 5]]){ fr(t + v, sd * (X0 + 1.2), 0, sd > 0 ? 0 : Math.PI);
    if (sd < 0) P('cyl', '#b8bcc0', 0, 2.4, 0, .1, 4.8, .1);
    P('box', 'xing', 0, 4.1, .12, 2.2, .34, .04, 0, 0, .6); P('box', 'xing2', 0, 4.1, .14, 2.2, .34, .04, 0, 0, -.6);
    for (const k of [-.5, .5]){ P('cyl', '#1a1a1a', k, 3.1, .1, .3, .12, .3, Math.PI / 2); P('cyl', '#c8202a', k, 3.1, .18, .2, .06, .2, Math.PI / 2); }
    // the gate: up on one side, snapped off and lying by the track on the other
    P('box', '#5a5e62', .5, 1.2, 0, .5, .9, .6); if (dmg && sd > 0){ fr(t - 3, X0 + 4, 0, .5); P('box', 'gate', 0, .12, 0, .14, .1, 6); } else P('box', 'gate', .5 - .8, 4.1, 0, .12, 5.4, .1, 0, 0, .3); }
  for (const k of [-1, 1]){ fr(t + k * 9, k * 1.6); P('box', '#e2e2da', 0, .016, 0, 2.6, .01, .5); }
  for (const x of [X0 + 14, X0 + 18]){ fr(s + 7, x); P('cone', '#ff6a1a', 0, .35, 0, .22, .7, .22); }
  cobra(s - 9, 1); cobra(s + 26, -1);
  // the wooded corner on the left, the side road bending away behind it
  veg(s + 6, s + 26, -1, {oak:4, scrub:4, fall:2}, {step:2, near:X0 + 4, deep:22, tree:1});
}
