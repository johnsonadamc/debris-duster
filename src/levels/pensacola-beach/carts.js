// Golf carts, the island's traffic (Adam, Dec 2026: "I want the beach traffic to be a golf cart... multiple golf carts
// throughout the initial part up to the Gulf Islands seashore part"). Between the Casino Beach lot and the park gate a
// handful of carts share the road with the rider, each doing one thing that beach carts do:
//   ahead     puttering along in the right lane well under the rider's speed: pass it on the left
//   oncoming  coming the other way in the left lane (the drifter wanders over the center line looking at the water,
//             then tucks back in); the kids on the back wave and the driver taps the horn
//   pullout   parked on the sand shoulder, pulls out into the lane in front of the rider, then putters on ahead
//   cross     crosses the road in front of the rider, from the store's lot to the beach lot
// They are hazards (a hit costs a tire, like a debris truck), and a cart that gets bumped pulls off onto the shoulder
// and stops, so it cannot be hit twice. Each one wakes when the rider comes within reach and then moves on its own
// clock. Models: one geometry per cart (body, canopy, people), built with models.js's Solid, colors baked in.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { place } from '../../world/track.js';
import { Solid, paintMat } from '../../world/models.js';
import { person } from '../downtown/people.js';
import { showBanner } from '../../ui/hud.js';
import { tone } from '../../audio.js';
import { groundY } from './terrain.js';

// ---------------------------------------------------------------- the model
const SKIN = ['#f0c8a8', '#d8a07a', '#b07a52', '#8a5a3a', '#5e3c28', '#e8b890'], HAIR = ['#2a1e16', '#6a4a2a', '#c8a060', '#1a1410', '#8a3a1a', '#e8d8a8'];
const TOPS = ['#ff6a8a', '#2ac8c8', '#ffd23a', '#f4f4f2', '#3a8ae8', '#ff8a2a', '#9ae85a', '#e83a5a', '#7a5ae8'];
const BODY = ['#f2f0ea', '#e8e4da', '#2a7a6a', '#c8282c', '#24407a', '#e8c020', '#1e1e22', '#7ac8e8'];
// Someone seated, facing -z, hips at (x, y, z). arms: [[swing, out, bend] left, right].
function rider(S, x, y, z, o, arms, back = false){
  S.at(x, y - .93, z, 0, back ? Math.PI : 0, 0, () => person(S, {legs:[[1.5, 1.45], [1.5, 1.45]], arms, shirt:o.top, pants:o.bottom, shorts:true, shoes:o.feet, skin:o.skin, hair:o.hair, hairStyle:o.hs, cap:o.cap, glasses:o.glasses, lo:false}));
}
const folk = (kid = false) => { const hs = pickA(kid ? ['short', 'cap', 'pony', 'curly'] : ['short', 'cap', 'sunhat', 'long', 'bald', 'pony', 'fedora']);
  return {top:pickA(TOPS), bottom:pickA(['#2a3a5a', '#e8a03a', '#3a7a5a', '#f2f0ea', '#c83a3a', '#1e1e22']), feet:pickA(['#f4f4f2', '#2a2a2a', '#e83a8a', '#3a8ae8']), skin:pickA(SKIN), hair:pickA(HAIR), hs, cap:pickA(['#e83a3a', '#f4f4f2', '#1c2c4a', '#ffd23a', '#e8d8a8']), glasses:rng() < .5}; };
const DRIVE = [[1.15, .22, .35], [1.15, .22, .35]], REST = [[.35, .2, .9], [.25, .25, 1.1]], WAVE = [[.25, .2, .9], [2.7, .4, .35]], WAVE2 = [[.25, .2, .9], [2.6, .65, .1]];
// o: body color, roof (canopy color), back ('seat' rear-facing seat | 'bag' golf bag | 'cooler'), riders (front 1-2, back 0-2), flag, board
function cartGeo(o, waveFrame = 0){
  const S = new Solid(), c = o.col, dk = '#232326', trim = '#3a3a3e', seat = o.seat || '#f2efe6';
  // chassis, floor, rocker panels
  S.box(dk, 1.0, .12, 2.3, 0, .3, 0); S.box('#5a5a5e', .9, .03, .8, 0, .38, -.4);
  for (const sx of [-1, 1]) S.box(c, .08, .26, 1.05, sx * .56, .42, -.05, 0, 0, 0, 1);
  // the rounded front cowl over the front wheels, a black bumper, headlights
  S.ball(c, .6, .34, .5, 0, .46, -.82, 14, 6, 1, 0, 1); S.box(c, 1.2, .2, .55, 0, .45, -.82, 0, 0, 0, 1);
  S.cyl(dk, .62, .62, [0, .32, -1.18], [0, .4, -1.18], 14, 0, 3, .22); S.box(dk, 1.18, .1, .12, 0, .32, -1.22);
  for (const sx of [-1, 1]){ S.ball('#fff6d8', .06, .05, .03, sx * .33, .6, -1.27, 8, 4, 2); S.ball('#c8282c', .045, .06, .02, sx * .5, .55, 1.2, 6, 3, 2); }
  S.box('#d8d8d4', .9, .02, .5, 0, .64, -.92, -.25, 0, 0, 2);   // dash top, a little shine
  // rear body under the seat
  S.box(c, 1.14, .5, 1.05, 0, .55, .62, 0, 0, 0, 1); S.box(trim, 1.16, .06, 1.07, 0, .8, .62);
  // front seat: cushion, back, hip rails
  S.box(seat, 1.04, .14, .5, 0, .86, .38); S.box(seat, 1.04, .5, .12, 0, 1.18, .66, -.12, 0, 0); S.box(trim, 1.06, .08, .14, 0, .92, .66);
  for (const sx of [-1, 1]) S.cyl('#c8ccd0', .02, .02, [sx * .54, .95, .2], [sx * .54, .95, .6], 6, 2);
  // the back: a rear-facing bench with a footrest, a golf bag rack or a cooler
  if (o.back === 'seat'){ S.box(seat, 1.0, .14, .45, 0, .86, 1.0); S.box(seat, 1.0, .38, .1, 0, 1.08, .76, .1, 0, 0); S.box('#c8ccd0', .9, .04, .3, 0, .52, 1.45); for (const sx of [-1, 1]) S.cyl('#c8ccd0', .02, .02, [sx * .46, .52, 1.32], [sx * .46, .8, 1.12], 6, 2); }
  else if (o.back === 'cooler'){ S.box('#f4f4f2', .7, .42, .44, 0, 1.03, 1.0); S.box('#2a6ac8', .74, .08, .48, 0, 1.27, 1.0); S.box(trim, .9, .04, .5, 0, .83, 1.0); }
  else { S.box(trim, .9, .04, .5, 0, .83, 1.0); S.cyl('#2a3a2a', .14, .14, [0, .85, 1.1], [0, 1.6, .95], 10); S.cyl('#e8e4d8', .15, .15, [0, 1.5, .97], [0, 1.6, .95], 10); for (const dx of [-.06, .06]) S.cyl('#b8bcc0', .015, .015, [dx, 1.6, .95], [dx, 1.82, .92], 4, 2); }
  // canopy: four raked struts, the roof with a lip, the windshield
  for (const sx of [-1, 1]){ S.cyl(trim, .025, .022, [sx * .5, .62, -.62], [sx * .55, 1.93, -.72], 6, 2); S.cyl(trim, .025, .022, [sx * .5, .82, .74], [sx * .55, 1.93, o.back === 'seat' ? 1.2 : .9], 6, 2); }
  const roofL = o.back === 'seat' ? 2.15 : 1.85, rz = o.back === 'seat' ? .25 : .1;
  S.box(o.roof, 1.26, .06, roofL, 0, 1.97, rz, 0, 0, 0, 1); S.box(o.roof, 1.3, .1, .06, 0, 1.94, rz - roofL / 2); S.box(o.roof, 1.3, .1, .06, 0, 1.94, rz + roofL / 2); for (const sx of [-1, 1]) S.box(o.roof, .05, .1, roofL, sx * .64, 1.94, rz);
  S.quad([-.52, 1.02, -.66], [.52, 1.02, -.66], [.54, 1.9, -.74], [-.54, 1.9, -.74], '#b8d4e4', 2); S.box(trim, 1.06, .04, .04, 0, 1.02, -.66);
  // steering column and wheel (US carts: the driver sits on the left)
  S.cyl(dk, .025, .025, [-.26, .5, -.62], [-.26, 1.02, -.28], 6); S.at(-.26, 1.03, -.27, -1.05, 0, 0, () => { S.cyl('#1a1a1c', .16, .16, [0, 0, 0], [0, .03, 0], 12); S.cyl('#3a3a3e', .05, .05, [0, .03, 0], [0, .05, 0], 8); });
  // wheels: small, fat, chrome hubs
  for (const sx of [-1, 1]) for (const z of [-.8, .82]) S.wheel(sx * .52, z, .23, .2, sx, '#d8dce0', 12, 6);
  // a flag on a whip, a surfboard on the roof
  if (o.flag){ S.cyl('#e8e4d8', .012, .008, [-.58, .9, .9], [-.6, 2.9, 1.0], 4); S.box(o.flag, .02, .32, .5, -.6, 2.7, 1.24, 0, 0, 0); S.box('#f4f4f2', .021, .08, .5, -.6, 2.72, 1.24); }
  if (o.board) S.ball(o.board, .22, .04, 1.05, 0, 2.05, rz, 12, 4, 1);
  // people: driver on the left, a passenger maybe, kids on the back seat facing back
  const [d, p, ...k] = o.folk;
  rider(S, -.27, .93, .48, d, DRIVE);
  if (p) rider(S, .27, .93, .48, p, o.wavers && o.wavers.includes(1) ? (waveFrame ? WAVE2 : WAVE) : REST);
  k.forEach((q, i) => rider(S, (i ? .24 : -.24) * (k.length > 1 ? 1 : 0), .93, .92, q, o.wavers && o.wavers.includes(2 + i) ? (waveFrame ? WAVE2 : WAVE) : REST, true));
  return S.geometry();
}

// ---------------------------------------------------------------- the carts and what they do
// [s (m along the track), kind, side the cart starts on (pullout / cross), speed m/s, drift]
export const CARTS = [[170, 'ahead', 1, 4.4], [335, 'oncoming', -1, 5.5], [470, 'pullout', 1, 4.4], [712, 'cross', 1, 3.6], [930, 'oncoming', -1, 6, true], [1260, 'pullout', -1, 4.2]];
const LANE = 2.5, CART = {w:1.3, d:2.45};
// The stretch of road each cart can be met on: the generated hazards there are dropped (action.js) so a cart never
// drives through a washout.
export const cartSpan = ([s, k]) => k === 'ahead' ? [s - 6, s + 85] : k === 'oncoming' ? [s - 55, s + 6] : k === 'pullout' ? [s - 8, s + 60] : [s - 26, s + 8];
let carts = [], told = false;
export function buildCarts(){
  carts = []; told = false; const mat = paintMat();
  for (const [s0, kind, side, v, drift] of CARTS){
    const n = kind === 'oncoming' ? 1 + (rng() < .7 ? 1 : 0) : 1 + (rng() < .6 ? 1 : 0), back = kind === 'oncoming' ? 'seat' : pickA(['seat', 'bag', 'cooler', 'seat']);
    const kids = back === 'seat' ? (rng() < .75 ? 1 + (rng() < .5 ? 1 : 0) : 0) : 0, people = [folk()]; for (let i = 1; i < n; i++) people.push(folk()); for (let i = 0; i < kids; i++) people.push(folk(true));
    if (n === 1 && kids) people.splice(1, 0, null);
    const wavers = kind === 'oncoming' ? [1, 2, 3] : [2, 3];
    const o = {col:pickA(BODY), roof:pickA(['#f2f0ea', '#1e1e22', '#e8e4da', '#24407a', '#c8282c']), back, folk:people, wavers, flag:rng() < .5 ? pickA(['#e83a3a', '#2a6ac8', '#1e1e22', '#ffd23a']) : null, board:rng() < .3 ? pickA(['#ffd23a', '#2ac8c8', '#ff6a8a', '#f4f4f2']) : null};
    if (o.roof === o.col) o.roof = '#f2f0ea';
    const g0 = cartGeo(o, 0), g1 = cartGeo(o, 1), m = new THREE.Mesh(g0, mat); m.castShadow = true; m.visible = false; W.LG.add(m);
    const c = {s0, kind, side, v, drift:!!drift, m, g:[g0, g1], st:'wait', t:0, s:s0, x:0, hd:0, out:false};
    if (kind === 'ahead'){ c.x = LANE; c.hd = 0; }
    else if (kind === 'oncoming'){ c.x = -LANE - .1; c.hd = Math.PI; }
    else if (kind === 'pullout'){ c.x = side * (W.rh + 2.4); c.hd = side * .5; }
    else { c.x = side * (W.rh + 5); c.hd = side * Math.PI / 2; }
    c.h = {t:'cart', s:c.s, x:99, w:CART.w, d:CART.d, say:pickA([['GOLF CART!', 'BEACH TRAFFIC. GIVE THEM ROOM.'], ['GOLF CART!', 'THEY WERE LOOKING AT THE WATER.'], ['GOLF CART!', 'NOBODY IN IT HAS A LICENSE.']])};
    W.haz.push(c.h); carts.push(c);
  }
}
const WAKE = {ahead:100, oncoming:95, pullout:30, cross:31};
export function tickCarts(dt){
  const play = G.st === 'play';
  for (const c of carts){
    const d = c.s - G.ps;
    c.m.visible = d < 150 && d > -60; if (!c.m.visible && c.st !== 'go'){ c.h.x = 99; continue; }
    if (c.st === 'wait' && play && c.s0 - G.ps < WAKE[c.kind]){ c.st = 'go'; c.t = 0; if (!told){ told = true; showBanner(['GOLF CARTS ON THE ROAD.', 'BEACH TRAFFIC. GO AROUND THEM.'], '#ffd23a', 2.8); } }
    if (c.st === 'go' && play){
      c.t += dt;
      // bumped: off onto the shoulder and stop
      if (!c.out && G.inv > 1.5 && Math.abs(d) < 3 && Math.abs(c.x - G.px) < 2.2) c.out = true;
      if (c.out){ const tx = (c.x < 0 ? -1 : 1) * (W.rh + 2.6); c.x += (tx - c.x) * Math.min(1, dt * 1.5); c.v = Math.max(0, c.v - dt * 4); c.s += c.v * dt * Math.cos(c.hd); }
      else if (c.kind === 'ahead'){ c.s += c.v * dt; c.x = LANE + Math.sin(c.t * .7) * .25; c.hd = -Math.cos(c.t * .7) * .04; }
      else if (c.kind === 'oncoming'){
        c.s -= c.v * dt; let tx = -LANE - .1;
        if (c.drift && d > 24 && c.t > 1) tx = -.4;                                  // over the line, eyes on the Gulf
        const dx = (tx - c.x) * Math.min(1, dt * (c.drift && d < 24 ? 2.4 : 1.1)); c.x += dx; c.hd = Math.PI - Math.atan2(dx / dt || 0, c.v) * .8;
        if (!c.beep && d < 26){ c.beep = true; tone(620, .09, 'square', 0, .02); tone(620, .12, 'square', 0, .02, .16); }
      }
      else if (c.kind === 'pullout'){
        // a curve from the shoulder into the lane over about 2.5 s, then on ahead
        const u = Math.min(1, c.t / 2.6), tx = c.side * LANE, x0 = c.side * (W.rh + 2.4); c.vs = Math.min(c.v, 1 + c.t * 1.8);
        const nx = x0 + (tx - x0) * u * u * (3 - 2 * u), dx = nx - c.x; c.x = nx; c.s += c.vs * dt; c.hd = -Math.atan2(dx / dt || 0, c.vs);
      }
      else {
        // across the road: out of the lot, across both lanes, into the lot on the other side
        const vx = -c.side * c.v * Math.min(1, c.t / 1.2); c.x += vx * dt; c.hd = c.side * Math.PI / 2;
        if (Math.abs(c.x) > W.rh + 6 && Math.sign(c.x) === -c.side) c.st = 'done';
      }
    }
    // hit box: turned sideways it is long across the road
    const ca = Math.abs(Math.cos(c.hd)), sa = Math.abs(Math.sin(c.hd)); c.h.w = ca * CART.w + sa * CART.d; c.h.d = ca * CART.d + sa * CART.w;
    c.h.s = c.s; c.h.x = c.out || Math.abs(c.x) > W.rh + .6 ? 99 : c.x;
    place(c.m, c.s, c.x, groundY(c.s, c.x) + Math.abs(Math.sin(G.time * 14 + c.s0)) * .012 * (c.st === 'go' ? 1 : 0), c.hd);
    c.m.geometry = c.g[(G.time * 2.6 | 0) % 2];                                               // the wavers wave
  }
}
export const cartPeek = () => carts.map(c => ({s0:c.s0, kind:c.kind, st:c.st, s:+c.s.toFixed(1), x:+c.x.toFixed(2), out:c.out}));   // for tests
void rr;
