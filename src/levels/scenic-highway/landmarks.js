// The featured places on Scenic Highway, each rebuilt from its Street View shots (photo numbers
// in the comments are the files in scenic_hwy_streetview.zip), then hit by Hurricane Isaias.
// Lot frames: local x runs away from the road, local z = F(sd) per meter forward along the road.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp } from '../../world/track.js';
import { P, seg, fr, strip, TX, tex, defMat, signMat, withOffset } from '../12th-avenue/kit.js';
import { C, lotFrame, car, sign, shopBlock, lot, roof, win, fenceRun } from '../12th-avenue/buildings.js';
import { liveOak, uprooted, crape, sabal, shrub, backdrop } from '../12th-avenue/flora.js';
import { sAt } from './route.js';
import { R, SH, groundY, patch, sideRoad, guardrail, roadFence, band } from './terrain.js';
import { F, sea, slash, scrub, reeds, datePalm, warn, billboard, veg } from './zones.js';

const W1 = () => C.E.walk1;
const CONC = '#b9b7ae', GREEN = '#1f7a5a', GOLD = 'gold', GOLD2 = 'gold#fff0b0';

export function landmarkTextures(){
  const alpha = (name, w, h, fn) => defMat(name, new THREE.MeshLambertMaterial({map:tex(w, h, fn, true), alphaTest:.5, side:THREE.DoubleSide}));
  // the Bayou Texar bridge railing: green pickets with a wave along the top (photo 6)
  alpha('railg', 64, 32, (g, w, h) => { g.fillStyle = GREEN; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); for (let x = 1; x < w; x += 5) g.fillRect(x, 0, 2, h); g.lineWidth = 2; g.strokeStyle = GREEN; g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, 9 + Math.sin(x / w * Math.PI * 4) * 3); g.stroke(); });
  signMat('rwild', 512, 64, (g, w, h) => { g.fillStyle = '#26323e'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8b4a8'; g.fillRect(252, 0, 8, h); g.fillStyle = '#ecd28a'; g.font = 'bold 44px Georgia, "Times New Roman", serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('R U N N I N G', 128, 34); g.fillText('W I L D', 384, 34); });
  signMat('apple', 512, 64, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0282c'; g.font = 'bold 54px Georgia, "Times New Roman", serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('APPLE MARKET', w / 2, 35, 490); });
  signMat('awn', 256, 32, (g, w, h) => { for (let x = 0; x < w; x += 16){ g.fillStyle = '#f4f2ec'; g.fillRect(x, 0, 8, h); g.fillStyle = '#c8282c'; g.fillRect(x + 8, 0, 8, h); } });
  signMat('awn1', 64, 32, (g, w, h) => { for (let x = 0; x < w; x += 16){ g.fillStyle = '#f4f2ec'; g.fillRect(x, 0, 8, h); g.fillStyle = '#c8282c'; g.fillRect(x + 8, 0, 8, h); } });
  signMat('applepylon', 96, 128, (g, w, h) => { g.fillStyle = '#f6f5f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c0282c'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#c8282c'; g.beginPath(); g.arc(38, 62, 24, 0, 7); g.arc(58, 62, 24, 0, 7); g.fill(); g.fillStyle = '#3a7a2a'; g.beginPath(); g.ellipse(58, 30, 12, 5, -.6, 0, 7); g.fill(); g.fillStyle = '#5a3a22'; g.fillRect(46, 26, 4, 14); g.fillStyle = '#fff'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.fillText('APPLE', 48, 60); g.fillText('MARKET', 48, 76); g.fillStyle = '#c0282c'; g.font = 'bold 12px Arial, sans-serif'; g.fillText('MEATS · DELI', 48, 112); });
  // generic ice-cream sign: a red lozenge (no real logo)
  signMat('dairy', 128, 64, (g, w, h) => { g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262c'; g.beginPath(); g.ellipse(w / 2, h / 2, 58, 24, -.12, 0, 7); g.fill(); g.strokeStyle = '#2a5ac8'; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h / 2, 60, 27, -.12, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = 'italic bold 19px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DAIRY BAR', w / 2, h / 2 + 1); });
  signMat('dne', 64, 64, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202a'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(12, 27, 40, 10); });
  signMat('i10', 64, 64, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4a9a'; g.beginPath(); g.moveTo(6, 16); g.lineTo(58, 16); g.quadraticCurveTo(58, 48, 32, 60); g.quadraticCurveTo(6, 48, 6, 16); g.fill(); g.fillStyle = '#c8202a'; g.fillRect(6, 6, 52, 12); g.fillStyle = '#fff'; g.font = 'bold 8px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('INTERSTATE', 32, 15); g.font = 'bold 26px Arial, sans-serif'; g.fillText('10', 32, 46); });
  signMat('guide', 256, 96, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#fff'; g.font = 'bold 24px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('I-10 EAST', w / 2, 38); g.fillText('BAY BRIDGE', w / 2, 74); });
  signMat('closed', 128, 64, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.font = 'bold 24px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('BRIDGE', w / 2, 28); g.fillText('OUT', w / 2, 54); });
  signMat('barr', 64, 16, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8641a'; for (let x = -16; x < w; x += 16){ g.beginPath(); g.moveTo(x, h); g.lineTo(x + 8, h); g.lineTo(x + 24, 0); g.lineTo(x + 16, 0); g.fill(); } });
  for (const [k, draw] of [['curve', g => { g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath(); g.moveTo(24, 52); g.lineTo(24, 30); g.quadraticCurveTo(24, 18, 40, 16); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(38, 8); g.lineTo(52, 16); g.lineTo(38, 24); g.fill(); }], ['side', g => { g.fillStyle = '#111'; g.fillRect(28, 12, 8, 42); g.fillRect(34, 28, 20, 7); }], ['signal', g => { g.fillStyle = '#111'; g.fillRect(24, 10, 16, 44); for (const [y, c] of [[18, '#d82a2a'], [32, '#f2c21a'], [46, '#2a9a3a']]){ g.fillStyle = c; g.beginPath(); g.arc(32, y, 5, 0, 7); g.fill(); } }]])
    signMat('warn:' + k, 64, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4); g.translate(-32, -32); draw(g); g.restore(); });
  signMat('chev', 64, 64, (g, w, h) => { g.fillStyle = '#f2c21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.beginPath(); g.moveTo(14, 6); g.lineTo(30, 6); g.lineTo(52, 32); g.lineTo(30, 58); g.lineTo(14, 58); g.lineTo(36, 32); g.fill(); });
  signMat('stop', 64, 64, (g, w, h) => { g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = 'bold 18px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('STOP', w / 2, 39); });
  signMat('msg', 128, 64, (g, w, h) => { g.fillStyle = '#16140e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffa41a'; g.font = 'bold 20px "Courier New", monospace'; g.textAlign = 'center'; g.fillText('CURFEW', w / 2, 20); g.fillText('8PM-6AM', w / 2, 40); g.fillText('BOIL H2O', w / 2, 60); });
  // the Taj Mahal house: walls of blue-grey stone set in pale grout, gold-framed glass block, gold roofs
  defMat('mosaic', new THREE.MeshLambertMaterial({map:tex(64, 64, (g, w, h) => { g.fillStyle = '#e4dcc4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 170; i++){ g.fillStyle = pickA(['#8a98ac', '#9aa6b6', '#74849c', '#aab2bc', '#66768e', '#b8b09a', '#a89a78']); const x = Math.random() * w, y = Math.random() * h, r = 1.6 + Math.random() * 2; g.beginPath(); g.ellipse(x, y, r, r * .8, Math.random() * 3, 0, 7); g.fill(); } g.fillStyle = '#d8b030'; g.fillRect(0, 0, w, 2); g.fillRect(0, 31, w, 2); }, true)}));
  defMat('goldgrid', new THREE.MeshLambertMaterial({emissive:'#3a2a00', map:tex(64, 64, (g, w, h) => { g.fillStyle = '#e2b424'; g.fillRect(0, 0, w, h); for (let y = 2; y < h; y += 8) for (let x = 2; x < w; x += 8){ g.fillStyle = pickA(['#cfe0e0', '#b8d0d4', '#e0ecea', '#a8c4cc']); g.fillRect(x, y, 5, 5); } }, true)}));
  defMat('gold', new THREE.MeshLambertMaterial({color:'#eeb820', emissive:'#5a3c00', flatShading:true}));
}

// ---- small shared pieces ----
// Road pitch at s (radians) and the rise over half a 3 m panel, so bridge panels tilt with the deck instead of stepping.
function pitch(s){ at(s); const y0 = tp.y; at(s + 3); return Math.atan2(tp.y - y0, 3); }
const blade = name => signMat('blade:' + name, 256, 40, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = 'bold 26px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 1); });
function head(x, y, z, ry, twist = 0){ P('box', '#d4a62a', x, y, z, .38, 1.15, .32, twist, ry, 0); P('box', '#222222', x, y + .58, z, .44, .05, .38, twist, ry, 0); for (const k of [-.36, 0, .36]) P('cyl', '#2a2a2a', x, y + k, z + (ry ? -1 : 1) * .17, .11, .06, .11, Math.PI / 2, ry, 0); }
// Frame on the road deck / at road level even where the ground falls away (overpass).
const deck = (s, x, face = 0, y = 0) => fr(s, x, y - groundY(s, x), face);
// Dark mast-arm signals at s for both directions (power is out), the street name on the arm, temporary stop signs.
export function signals(s, hw, name, onDeck = false){
  const rh = W.rh, f = onDeck ? deck : fr;
  for (const [sd, zz] of [[1, 1], [-1, -1]]){
    f(s + zz * (hw + 2.2), sd * (rh + SH + .6));
    P('cyl', '#8f9396', 0, 3.6, 0, .17, 7.2, .17); P('cyl', '#8f9396', -sd * 4.6, 6.9, 0, .09, 9.2, .09, 0, 0, Math.PI / 2);
    for (const k of [2.2, 5.2, 8]){ const dang = rng() < .25; head(-sd * k, dang ? 5.7 : 6.2, 0, zz > 0 ? 0 : Math.PI, dang ? rr(.4, .9) : 0); }
    if (name) P('box', blade(name), -sd * 6.6, 7.3, 0, 2.6, .42, .04);
  }
  for (const sd of [1, -1]){ f(s + sd * (hw + 4.6), sd * 1.7); P('cyl', '#333333', 0, .55, 0, .03, 1.1, .03); P('box', '#e8742a', 0, .05, 0, .9, .1, .9, 0, .8, 0); P('cyl', 'stop', 0, 1.35, 0, .38, .03, .38, Math.PI / 2, sd > 0 ? 0 : Math.PI, 0); }
  f(s, 0); for (const zz of [-1, 1]) for (let k = -rh + .5; k < rh; k += 1.2) P('box', '#e2e2da', k, .016, zz * (hw + 1.4), .6, .01, 2.4);
}
function barrel(x, z, tip = 0){ P('cyl', '#e8641a', x, tip ? .3 : .5, z, .3, 1, .3, 0, 0, tip ? 1.57 : 0); if (!tip){ P('cyl', '#f2f2ee', x, .62, z, .31, .14, .31); P('cyl', '#f2f2ee', x, .32, z, .31, .14, .31); } }
function barricade(x, z, ry = 0, text = ''){ for (const y of [.5, .9, 1.3]) P('box', 'barr', x, y, z, .06, .26, 2.4, 0, ry, 0); for (const k of [-1, 1]) P('box', '#f2f2ee', x + Math.sin(ry) * k * 1.1, .75, z + Math.cos(ry) * k * 1.1, .5, 1.5, .08, 0, ry, 0); if (text) P('box', text, x, 1.95, z, .05, .8, 1.5, 0, ry, 0); }
function globes(x, z, h = 3.2, col = '#f2f2ee', n = 5, bent = 0){ P('cyl', col, x, h / 2, z, .07, h, .07, bent); const ty = h * Math.cos(bent), tz = z - h * Math.sin(bent); for (let i = 0; i < n; i++){ const a = i / (n - 1 || 1) * 6.283, r = i === 0 ? 0 : .45; if (bent && rng() < .5) continue; P('sph', '#f8f6ec', x + Math.cos(a) * r, ty + (i === 0 ? .35 : 0), tz + Math.sin(a) * r, .22, .22, .22); if (i) seg(col, x, ty - .3, tz, x + Math.cos(a) * r, ty - .1, tz + Math.sin(a) * r, .03); } }
function boat(x, z, ry, col = '#f2f2ee', tilt = 0, L = 6){ P('box', col, x, .5, z, 2, .9, L, 0, ry, tilt); P('box', '#e8e4d8', x, 1.15, z, 1.5, .6, L * .4, 0, ry, tilt); P('box', '#2a4a8a', x, .86, z, 2.04, .14, L + .04, 0, ry, tilt); }

// ---- Bayou Texar bridge (photos 3-7): twin spans, concrete parapets with green railings, triple-globe lamps ----
export function bayouBridge(){
  // Adam's call: keep it a plain four-lane road. Two lanes with traffic on the right (the rider's side), a double yellow,
  // two oncoming lanes on the left, and only the green rails and lamps at the outer edges. No median, nothing else on the deck.
  const rh = W.rh, a = R.br0 - 3, b = R.br1 + 3, xl = rh + 11.6, dmg = C.dmg;
  strip(a, b, -(xl - .4), -rh, .004, '#c2c0b8', TX.asph, 2, 5); strip(R.br0, R.br1, -rh, rh, .006, '#c2c0b8', TX.asph, 2, 5);   // concrete deck
  strip(R.br0, R.br1, -.5, .5, .03, '#c2c0b8', TX.asph, 1, 5);                                                                    // same-direction lanes here: no double yellow
  for (let s = R.br0 + 2; s < R.br1 - 3; s += 9){ strip(s, s + 3, -.07, .07, .04, '#f2f2ee'); strip(s, s + 3, -(rh + 6.07), -(rh + 5.93), .03, '#f2f2ee'); }
  strip(a, b, -(xl - .9), -(xl - 1.04), .03, '#f2f2ee'); for (const x of [.36, .64]) strip(a, b, -(rh + x + .07), -(rh + x - .07), .03, '#e8c23a');   // double yellow between the two directions
  // the oncoming carriageway runs out onto the land at both ends and narrows away (Cervantes is four lanes there; the game road is two)
  for (const [s0, dir] of [[a, -1], [b, 1]]) for (let k = 0; k < 14; k++){ const w = 10.2 * (1 - (k + .5) / 14), u = s0 + dir * k * 2, v = u + dir * 2; strip(Math.min(u, v), Math.max(u, v), -(rh + .9 + w), -(rh + .9), .16, '#ffffff', TX.asph, 2, 5); }
  for (let s = a; s < b; s += 3){
    const p = pitch(s), dy = Math.tan(p) * 1.5; fr(s, 0);
    for (const x of [-xl, rh + .3]){ P('box', CONC, x, .42 + dy, -1.5, .5, .84, 3.04, p); P('box', 'railg', x, 1.2 + dy, -1.5, .05, .72, 3.04, p); P('box', GREEN, x, 1.2, 0, .12, .78, .12); }
    P('box', '#a8a69e', -(xl - rh) / 2, -.72 + dy, -1.5, xl + rh + 1.2, 1.2, 3.04, p);
  }
  for (let s = R.br0 + 6; s < R.br1; s += 17){ fr(s, 0); const h = tp.y; for (const x of [3.4, -2.4, -8.4, -14]) P('cyl', '#a8a69e', x, -h / 2 - .6, 0, .55, h + 1, .55); P('box', '#9c9a92', -(xl - rh) / 2, -1.5, 0, xl + rh, .8, 1.3); }
  let i = 0;
  for (let s = a + 6; s < b; s += 19){ for (const x of [-xl, rh + .3]){
    fr(s, x); const bent = 0, lost = dmg && ++i % 3 === 0;
    P('box', CONC, 0, .75, 0, .8, 1.5, .8); P('box', '#a9a79e', 0, 1.55, 0, .95, .12, .95);
    P('cyl', GREEN, 0, 3.3 * Math.cos(bent) + .3, -3.3 * Math.sin(bent) * .5, .08, 3.6, .08, bent); if (bent) continue;
    P('box', GREEN, 0, 4.4, 0, .1, .1, 1.7); for (const z of [-.8, .8]){ P('cyl', GREEN, 0, 4.6, z, .05, .4, .05); if (!(lost && z > 0)) P('sph', '#f8f6ec', 0, 5.05, z, .36, .36, .36); } P('cyl', GREEN, 0, 4.9, 0, .05, 1, .05); P('sph', '#f8f6ec', 0, 5.65, 0, .38, .38, .38);
  } }
  // the bayou: docks and boathouses along both banks to the north, a marsh spit and red-roofed condos to the south
  const dock = (s, x, dir, L, house) => { sea(s, x, dir > 0 ? 0 : Math.PI); const wrecked = dmg && rng() < .45;
    for (let z = -1; z > -L; z -= 3) for (const k of [-.9, .9]) P('cyl', '#6a5a46', k, .2, z, .1, 2.4, .1, rr(-.1, .1), 0, rr(-.1, .1));
    if (!wrecked) P('box', '#9a8a6e', 0, .9, -L / 2, 1.8, .12, L); else { P('box', '#9a8a6e', 0, .9, -L * .15, 1.8, .12, L * .3); P('box', '#9a8a6e', rr(1, 3), .1, -L * .6, 1.8, .12, 4, .1, rr(0, 1), .2); }
    if (house){ for (const k of [-2.2, 2.2]) for (const z of [-L - 1, -L - 6]) P('cyl', '#6a5a46', k, 1.2, z, .14, 4.4, .14); if (!wrecked || rng() < .5){ P('gable', pickA(['metal#8c9196', 'metal#6a8a7a', 'metal#b83a2e']), 0, 3.3, -L - 3.5, 5.6, 1.4, 7); P('box', '#8a7a62', 0, 3.25, -L - 3.5, 5.2, .12, 6.6); } else P('box', 'metal#8c9196', 2, .2, -L - 3, 5, .1, 6, .3, .5, .2); boat(0, -L - 3.5, 0, '#f2f2ee', wrecked ? .7 : 0, 5); } };
  for (let k = 0; k < 6; k++){ dock(R.br0 + 1, -(22 + k * 19 + rr(-3, 3)), 1, rr(10, 20), k % 2 === 0); dock(R.br1 - 1, -(26 + k * 21 + rr(-3, 3)), -1, rr(8, 18), k % 2 === 1); }
  const m = (R.br0 + R.br1) / 2;
  sea(m + 4, 62); P('disc', '#8a9450', 0, .8, 0, 16, 1, 34); P('disc', '#d8cca4', 0, .62, 0, 19, 1, 38); for (let k = 0; k < 26; k++) { sea(m + 4 + rr(-28, 28), 62 + rr(-11, 11), 0, .8); const n = 6; for (let i = 0; i < n; i++) P('cone', pickA(['#a8a05a', '#8f9450', '#7c8a48']), rr(-1, 1), .8, rr(-1, 1), .4, 1.6, .4, rr(-.3, .3), 0, rr(-.3, .3)); } for (let k = 0; k < 4; k++){ sea(m + rr(-14, 18), 62 + rr(-6, 6), 0, .8); for (let i = 0; i < 3; i++) P('blob', pickA(['#4a6a30', '#587a36']), rr(-2, 2), 1, rr(-2, 2), 2, 1.5, 2); }
  for (let k = 0; k < 3; k++) dock(R.br1 - 1, 30 + k * 24, -1, rr(10, 16), k === 1);
  // a sailboat on its side off the south rail, another boat thrown up on the east bank
  sea(m - 14, 40, .6); P('box', '#f2f2ee', 0, .2, 0, 2.4, 1.2, 8, 0, 0, 1.1); seg('#d8d8d4', 0, .6, 0, 7, 3.4, -1, .09);
  fr(R.br1 + 9, -(rh + 12), 0, .5); boat(0, 0, 0, '#e8e4d8', .5, 7);
  for (const [v, x] of [[18, 58], [46, 84]]){ lotFrame(R.br1 + v, 1, x + W1()); P('box', '#ecdcc0', 0, 4.5, 0, 12, 9, 24); P('gable', 'tile#b8482e', 0, 9, 0, 13.4, 2.6, 25.4); for (let f = 0; f < 3; f++){ P('box', '#d8c8a8', -6.6, 2.7 + f * 3, 0, 1.3, .14, 24); for (let k = 0; k < 6; k++) win(-6, 1.6 + f * 3, -10 + k * 4, -1, 0, '#f4f0e4', 1.4, 1.5); } if (dmg) P('box', '#2a64c8', -3.6, 10.2, 5, 6.6, .08, 8, 0, 0, .37); }
}

// ---- Running Wild (photos 10-12, 14): white block store, light-blue awning, big serif letters, shuttle bus, billboard behind ----
export function runningWild(s, sd){
  const X = W1() + 17, w = 26, d = 14, h = 5.2, f = F(sd), dmg = C.dmg;
  lot(s, sd, W1() + .6, X - 1.2, 50, .55); lotFrame(s, sd, X);
  P('box', 'brk#f4f3ee', d / 2, h / 2, 0, d, h, w); P('box', '#f8f7f2', d / 2, h + .25, 0, d + .2, .5, w + .2); P('box', '#8f8c86', d / 2, h + .05, 0, d - .5, .12, w - .5);
  P('box', 'rwild', -.1, 2.5, 2, .06, 1, 8);   // gold letters on the glass, as on the real storefront
  for (let i = 0; i < 5; i++){ const z = -8 + i * 4, brd = dmg && (i === 1 || i === 4); P('box', brd ? 'ply' + (i % 4) : 'glass', -.06, 1.6, z, .06, 2.8, 3.3); P('box', '#e4e2da', -.07, 3.05, z, .07, .1, 3.5); P('box', '#e4e2da', -.07, 1.6, z + 1.72, .07, 2.9, .14); }
  for (const z of [-10.6, 10.6]){ P('box', '#f4f3ee', -.07, 1.2, z, .08, 2.4, 1.5); P('box', 'glass', -.1, 1.1, z, .06, 2, 1); P('cyl', 'glass', -.1, 2.1, z, .5, .06, .5, 0, 0, Math.PI / 2); }
  // awning in three runs; the storm tore the middle one loose
  for (const [z, torn] of [[-f * 8.4, 0], [0, 0], [f * 8.4, dmg]]){ if (!torn) P('box', '#8ecbe0', -.95, 4.35, z, 2.1, .1, 8.3, 0, 0, .34); else { P('box', '#8ecbe0', -.5, 3.3, z + f * 4.6, 2.1, .1, 3.4, .5, 0, 1.4); P('box', '#8ecbe0', -7, .12, z + f * 6, 2.1, .08, 4, 0, .8, 0); for (const k of [-3.5, 0, 3.5]) seg('#9aa0a4', 0, 4.7, z + k, -1.9, 4, z + k, .03); } P('box', '#f4f3ee', -.1, 4.75, z, .2, .5, 8.3); }
  // the neighbors: a second white building to the east, a shop with a blue metal roof to the west
  P('box', 'brk#f0efe8', d / 2 + 2, 2.3, f * (w / 2 + 8.5), 11, 4.6, 14); P('box', '#3a3a3e', 1.4, 2.9, f * (w / 2 + 8.5), 1.6, .1, 9, 0, 0, .3); P('box', 'glass', 1.9, 1.3, f * (w / 2 + 8.5), .06, 2, 8); P('box', sign('SHOE REPAIR', '#f0efe8', '#2a2a2c'), 1.9, 3.9, f * (w / 2 + 8.5), .06, .7, 6);
  P('box', '#e8eaea', d / 2 - 1, 1.8, -f * (w / 2 + 9), 10, 3.6, 12); P('gable', 'metal#6a9ac8', d / 2 - 1, 3.6, -f * (w / 2 + 9), 11, 2, 13);
  // the store's shuttle bus (white, dark window band, yellow stripe)
  const bz = f * 10.5; P('box', '#f2f2ee', -5.2, 1.55, bz, 2.3, 2.3, 6.6); P('box', 'glass', -5.2, 2, bz, 2.34, .7, 5.4); P('box', '#e8c21a', -5.2, 1.05, bz, 2.34, .22, 6.64); P('box', '#f2f2ee', -5.2, 1.2, bz + f * 4, 2.1, 1.4, 1.5); for (const k of [-2, 2.6]) for (const x of [-6.2, -4.2]) P('cyl', '#1a1a1a', x, .42, bz + f * k, .42, .3, .42, 0, 0, Math.PI / 2);
  billboard(d + 8, f * 12, 'PCOLA STRONG');
  sabal(s - f * 0 - 20, sd * (W1() + 1.4), dmg); crape(s + 21, sd * (W1() + 1.4), dmg);
}

// ---- Apple Market (photos 18-21): long white store, red-and-white striped awning end to end, apple pylon sign ----
export function appleMarket(s, sd){
  const X = W1() + 27, w = 48, d = 20, h = 4.6, f = F(sd), dmg = C.dmg;
  lot(s, sd, W1() + 1.5, X - 4, 62, .45); patch(s, sd, X - 4, X, -w / 2 - 2, w / 2 + 2, 'walk', .1);
  lotFrame(s, sd, X);
  P('box', '#f4f3ee', d / 2, h / 2, 0, d, h, w); P('box', '#8f8c86', d / 2, h + .05, 0, d - .5, .12, w - .5);
  P('box', '#fbfaf6', .25, h + 1.05, 0, .5, 2.5, w + .3); P('box', '#c0282c', -.02, h + 2.3, 0, .06, .16, w + .3); P('box', '#c0282c', -.02, h - .1, 0, .06, .16, w + .3);
  P('box', 'apple', -.03, h + 1.1, 0, .06, 2, 17);
  P('box', 'glass', -.05, 1.35, 0, .06, 2.3, w * .86); for (let z = -w / 2 + 3; z < w / 2; z += 6) P('box', '#f2f1ec', -.07, 1.4, z, .1, 2.6, .35);
  if (dmg){ for (const z of [-15, 3, 9]) P('box', 'ply' + ((z + 20) % 4 | 0), -.09, 1.35, z, .06, 2.2, 2.6); P('box', sign('OPEN  CASH ONLY', '#c9a46a', '#1a1a1a', 'bold 24px Impact, "Arial Black", sans-serif'), -.11, 1.4, -5.5, .06, 1.1, 4.4); }
  // the awning, in 6 m runs: two ripped away (bare frame left), one lying in the lot
  for (let i = 0; i < 8; i++){ const z = -w / 2 + 3 + i * 6, gone = dmg && (i === 2 || i === 5);
    for (const k of [-3, 3]){ P('cyl', '#f2f1ec', -2.9, 1.4, z + k, .05, 2.8, .05); seg('#d8d8d4', -.1, 3.9, z + k, -2.9, 2.8, z + k, .03); }
    if (!gone){ P('box', 'awn1', -1.5, 3.42, z, 3.05, .08, 6, 0, 0, .37); P('box', 'awn1', -2.93, 2.62, z, .06, .45, 6); } else if (i === 2) P('box', 'awn1', -9, .14, z - 2, 3, .08, 6, 0, .9, 0); else P('box', 'awn1', -2.4, 2.1, z, 3, .08, 5, .3, 0, 1.35); }
  // produce bins and hanging ferns along the walk
  for (let z = -w / 2 + 5; z < w / 2 - 3; z += 6){ P('blob', '#4f7a34', -1.4, 2.5, z, .45, .5, .45); if (rng() < .6){ P('box', '#8a6a44', -1.1, .45, z + 1.5, .9, .9, 1.6); P('box', pickA(['#e8782a', '#c8282c', '#6aa83a', '#f2c21a']), -1.1, .95, z + 1.5, .8, .2, 1.5); } }
  // palm in a mulched island, the apple pylon by the road, cart corral
  lotFrame(s - 7, sd, W1() + 10); P('box', '#b3b1a8', 0, .1, 0, 3, .18, 5); P('box', '#7a3a26', 0, .17, 0, 2.6, .08, 4.6); sabal(s - 7, sd * (W1() + 10), dmg);
  lotFrame(s - 16, sd, W1() + 4.5); P('box', 'awn1', 0, .9, 0, 1.7, 1.8, .5); P('box', '#f6f5f0', 0, 3.2, 0, 2, 2.9, .5, 0, 0, dmg ? .08 : 0); for (const k of [-.27, .27]) P('box', 'applepylon', 0, 3.2, k, 1.9, 2.8, .03, 0, 0, dmg ? .08 : 0); P('box', '#7a3a26', 0, .08, 0, 4, .1, 3);
  // neighbors: a low grey building with a drive-through canopy to the south, the pharmacy and its sign to the north
  lotFrame(s - 44, sd, W1() + 26); P('box', '#a8aaa8', 0, 1.8, 0, 12, 3.6, 16); roof('flat', 12, 16, 3.6, 0, '', '#a8aaa8'); P('box', '#c8cac8', -9, 3.3, 0, 6, .3, 9); for (const z of [-4, 4]) P('box', '#c8cac8', -11.5, 1.6, z, .3, 3.2, .3); car(-9, 0, 0, '#e8e8e6', true);
  lotFrame(s + 46, sd, W1() + 30); shopBlock(-7, 0, 24, 14, 5, 'brk#b08068', {signs:['PHARMACY'], signBg:'#c8282c', signFg:'#ffffff', bay:24, board:1}); lot(s + 46, sd, W1() + 6, W1() + 21, 26, .4);
  lotFrame(s + 34, sd, W1() + 3); P('box', 'stone#d8ceb8', 0, 3, 0, 1.4, 6, 1.4); P('box', sign('PHARMACY', '#c8282c', '#ffffff'), 0, 5, 0, 2.6, 1.6, .5, 0, 0, dmg ? -.1 : 0);
  roadFence(s + 37, s + 58, sd * (W1() + 2.6), 'hedge', .9, 0); warn(s + 31, sd * (W1() + .8), 'signal');
}

// ---- Bay Bluffs Park (photos 32-36): gravel lot, wooden pavilion and boardwalk down the bluff, park sign, plaque ----
export function bayBluffs(s, sd){
  const X = W1() + 25, f = F(sd), dmg = C.dmg;
  sideRoad(s - 12, sd, 6, 9, 'asph'); patch(s, sd, W1() + 5, W1() + 19, -15, 15, 'lot', .07);
  lotFrame(s, sd, X);
  const wood = '#8a765a', dark = '#6a5a46';
  P('box', wood, 0, .85, 0, 7.4, .2, 9.4); for (const x of [-3.5, 0, 3.5]) for (const z of [-4.5, 0, 4.5]) P('box', dark, x, .4, z, .22, .8, .22);
  for (const x of [-3.5, 3.5]) for (const z of [-4.5, 4.5]) P('box', dark, x, 2.4, z, .2, 3, .2);
  P('gable', 'shing#6e6256', 0, 3.9, 0, 9.2, 1.9, 10.6, 0, 0, 0); P('box', wood, 0, 3.85, 0, 7.6, .14, 9.8);
  for (const y of [1.25, 1.6, 1.95]){ for (const z of [-4.6, 4.6]) P('box', wood, 0, y, z, 7.4, .16, .06); P('box', wood, 3.6, y, 0, .06, .16, 9.2); for (const z of [-3, 3]) P('box', wood, -3.6, y, z, .06, .16, 3.2); }
  for (let k = 0; k < 4; k++) P('box', wood, -3.9 - k * .32, .75 - k * .2, 0, .34, .1, 2.6);
  // boardwalk and stairs going down the bluff behind the pavilion
  for (let k = 0; k < 16; k++){ fr(s, sd * (X + 4.2 + k * 1.5)); P('box', wood, 0, .5, 0, 1.56, .12, 1.9); if (k % 2 === 0) for (const z of [-.9, .9]){ P('box', dark, 0, .2, z, .14, 1.8, .14); P('box', wood, .75, 1.3, z, 1.6, .1, .06, 0, 0, -.5); } }
  // long rail fence along the bluff edge, park sign, plaque, barrels
  lotFrame(s, sd, X - 4.6); for (const [z0, z1] of [[-22, -5.2], [5.2, 16]]){ for (const y of [.5, .9, 1.25]) P('box', wood, 0, y, (z0 + z1) / 2, .07, .16, z1 - z0); for (let z = z0; z <= z1; z += 2.4) P('box', dark, 0, .7, z, .16, 1.4, .16); }
  for (const z of [-1, 1]) P('box', dark, -1.2, 1.1, f * 8 + z, .12, 2.2, .12); P('box', sign('BAY BLUFFS PARK', '#f2f2ee', '#2a4a2a'), -1.2, 1.7, f * 8, .06, .9, 2, 0, 0, dmg ? .15 : 0);
  P('box', '#c8c6bc', -2.2, .45, -f * 3.4, .7, .9, .9); P('box', '#3a3a34', -2.2, .93, -f * 3.4, .6, .06, .8, 0, 0, .3); P('cyl', '#2a5ac8', -1.6, .5, -f * 5, .32, 1, .32); P('box', '#2b5a3a', -1.4, .55, f * 4, .5, 1.1, .5);
  barrel(-5, -f * 6);
  if (dmg){ barricade(-8, 0, 0, sign('PARK CLOSED', '#f2f2ee', '#c8282a')); seg('#4a4038', 6.6, 4.6, -3, 14.6, 6.4, 2, .3, .16); P('blob', '#46652f', 13.4, 6.2, 1, 2.2, 1.2, 2.2); P('blob', '#3c5a2a', 10, 5.4, -1, 1.6, 1, 1.6); }
  liveOak(s - 15, sd * (X - 1), 1.3, .2, dmg); liveOak(s + 16, sd * (X + 2), 1.1, 0, dmg); for (const v of [-22, -8, 9, 22]) slash(s + v, sd * (X + rr(6, 12)));
}

// ---- Chimney Park (photos 50-53): the Hyer-Knowles mill chimney inside an iron fence, kiosk, small lot, crape myrtles ----
export function chimneyPark(s, sd){
  const X = W1() + 26, f = F(sd), dmg = C.dmg;
  sideRoad(s - 18, sd, 6, 12, 'asph'); patch(s - 6, sd, W1() + 8, W1() + 20, -16, 16, 'lot', .07);
  lotFrame(s - 6, sd, W1() + 14); car(0, 4, Math.PI / 2, '#b8bcc0', false); P('cyl', '#9ea2a6', -6.4, 1.2, f * 9, .04, 2.4, .04); P('cyl', 'dne', -6.4, 2.3, f * 9, .45, .03, .45, 0, 0, Math.PI / 2);
  lotFrame(s + 12, sd, X);
  P('box', 'brk#9a5038', 0, .6, 0, 3.6, 1.2, 3.6); P('box', 'brk#a8583c', 0, 1.5, 0, 3.1, .6, 3.1);
  const H = 15, n = 10; for (let k = 0; k < n; k++){ const t = k / (n - 1), w = 2.55 - t * .95; P('box', k % 3 === 1 ? 'brk#a25438' : 'brk#ae5e40', 0, 1.8 + (k + .5) * H / n, 0, w, H / n + .02, w); }
  P('box', 'brk#8a4830', .3, H + 2.1, -.2, .9, .7, 1); P('box', 'brk#8a4830', -.45, H + 1.95, .4, .6, .4, .6); P('box', '#3a2a22', 0, H + 1.82, 0, 1.2, .06, 1.2);
  for (const k of [-4.2, 4.2]){ P('box', 'iron', k, .8, 0, .04, 1.6, 8.4); P('box', 'iron', 0, .8, k, 8.4, 1.6, .04); } for (const x of [-4.2, 4.2]) for (const z of [-4.2, 4.2]) P('box', '#16181a', x, .9, z, .14, 1.8, .14);
  // kiosk, bench, marker
  for (const z of [-.9, .9]) P('box', '#5a4a3a', -8, 1.2, -f * 9 + z, .14, 2.4, .14); P('box', sign('HYER-KNOWLES MILL 1854', '#efe8d4', '#3a2a22', 'bold 15px Georgia, serif'), -8, 1.6, -f * 9, .08, 1.1, 1.7); P('gable', 'shing#5a4a3a', -8, 2.4, -f * 9, 1, .5, 2.4, 0, Math.PI / 2, 0);
  P('box', '#6a5034', -7, .45, -f * 7, .5, .08, 1.8); P('box', '#6a5034', -6.8, .75, -f * 7, .06, .5, 1.8);
  for (let v = -30; v <= 34; v += 7.5) if (Math.abs(v + 18) > 5) crape(s + v, sd * (W1() + 3.2), dmg * .6);
  for (const [v, x, k] of [[-4, 12, 1.3], [24, 8, 1.2], [36, 16, 1.1], [-20, 22, 1.2], [8, 26, 1.4]]) liveOak(s + v, sd * (X + x), k, 0, dmg); for (const v of [-12, 18, 30]) slash(s + v, sd * (X + rr(14, 24)));
  if (dmg) uprooted(s - 22, sd * (W1() + 34), 1);
}

// ---- Red Bluff overlook (photo 57): guardrail, open bay, a white condo block just north ----
export function redBluff(s, sd){
  const f = F(sd), dmg = C.dmg;
  guardrail(s - 14, s + 34, sd * (W1() + 1.2)); lotFrame(s + 6, sd, W1() + 2.4); P('cyl', '#8f9396', 0, 4, 0, .1, 8, .1, 0, 0, dmg ? .12 : 0); P('box', '#8f9396', -.9, 7.8, 0, 2, .12, .2);
  lotFrame(s - 34, sd, W1() + 16); P('box', '#f0eee6', 0, 5, 0, 14, 10, 22); roof('flat', 14, 22, 10, 0, '', '#f0eee6'); for (let fl = 0; fl < 3; fl++){ P('box', '#e0ded4', -7.8, 3.2 + fl * 3.2, 0, 1.6, .15, 22); P('box', 'rail#f4f4ee', -8.55, 3.8 + fl * 3.2 - 3.2 + 3.2, 0, .04, 1, 22); for (let k = 0; k < 5; k++) win(-7, 1.8 + fl * 3.2, -8.8 + k * 4.4, -1, 0, '#f4f2ea', 2.2, 1.8, dmg && rng() < .2 ? 3 : -1); }
  roadFence(s - 48, s - 20, sd * (W1() + 2.5), 'wall', 1.1, 0); for (const v of [-22, -46]) datePalm(s + v, sd * (W1() + 4.5));
  for (let v = -12; v < 34; v += 3) scrub(s + v, sd * (W1() + rr(5, 8)), .6);
}

// ---- The gas station and Dairy Queen at I-10 (photos 65-69). Isaias took the pump canopy and the roof. ----
export function gasStation(s, sd){
  const f = F(sd), dmg = C.dmg, X0 = W1(), white = '#f1f0ea', red = '#d02a2a';
  patch(s, sd, X0 + 9, X0 + 58, -24, 60, 'asph', .07, '#c4c4c8');
  for (const v of [-18, 52]) patch(s + v, sd, W.rh, X0 + 9, -5, 5, 'asph', .065, '#c4c4c8');
  lotFrame(s, sd, X0 - 8);
  const Z = v => f * v;
  // pumps and canopy columns: 3 islands, 2 columns each
  for (const v of [-12, -3, 6]){
    P('box', '#bdb9ae', 36, .12, Z(v), 9.5, .24, 1.6);
    for (const x of [33, 39]){ P('box', '#2a5ac8', x, 1.05, Z(v), .8, 1.7, 1.1); P('box', white, x, 2, Z(v), .84, .3, 1.14); P('box', '#1a1a1a', x - .42, 1.3, Z(v), .03, .6, .7); P('box', '#f2d21a', x, 1.45, Z(v), .86, .12, 1.16); }
    for (const x of [31.4, 40.6]){ const lean = dmg ? rr(-.18, .18) : 0; P('box', white, x, 2.75, Z(v), .36, 5.5, .36, lean, 0, rr(-.1, .1) * dmg); if (dmg){ seg('#5a5e62', x, 5.4, Z(v), x + rr(-1.6, 1.6), 5.9 + rr(-.4, .6), Z(v) + rr(-2, 2), .09, .05); seg('#5a5e62', x, 5.4, Z(v), x + rr(-2, 2), 5.2, Z(v) + rr(-1.5, 1.5), .07, .04); } }
    for (const x of [30.6, 41.4]) for (const k of [-.6, .6]) P('cyl', red, x, .5, Z(v + k), .08, 1, .08);
  }
  if (!dmg){ P('box', white, 36, 5.8, Z(-3), 13, .7, 26); for (const x of [29.5, 42.5]) P('box', red, x, 5.85, Z(-3), .08, .5, 26); }
  else {
    // the canopy came down in two pieces: one folded over the south pumps, one flipped onto the lawn
    P('box', white, 37.5, 2.3, Z(-13), 12.5, .5, 13, 0, .12, .5); P('box', red, 32.2, 5.05, Z(-13.6), .1, .6, 13, 0, .12, .5); P('box', '#8a8e92', 37.4, 2, Z(-13), 12, .12, 12.4, 0, .12, .5);
    for (let k = -2; k <= 2; k++) P('box', '#5a5e62', 37.5 + k * 2.6, 2.62, Z(-13), .16, .2, 12.6, 0, .12, .5);
    P('box', '#8a8e92', 15, .45, Z(-9), 9, .5, 11, .06, .7, .04); for (let k = -2; k <= 2; k++) P('box', '#5a5e62', 15 + k * 1.7, .78, Z(-9) + k * 1.4, .16, .2, 10, .06, .7, .04); P('box', red, 11, .5, Z(-12.6), .1, .55, 10, .06, .7, .04); P('box', white, 15.4, .2, Z(-9.4), 9.4, .1, 11.4, .06, .7, .04);
    P('box', white, 47, .25, Z(8), 6, .4, 7, .1, 1.1, .2); P('box', red, 22, .12, Z(2), .5, .08, 6, 0, .4, 0);
    for (const v of [-12, -3, 6]) for (const x of [33, 39]) P('box', '#f2d21a', x, 1.75, Z(v), .9, .1, 1.2, .2, .3, 0);   // pumps bagged and taped off
  }
  // the building: convenience store at the south end, the ice-cream counter at the north end
  const bx = 30, bw = 40, bd = 15, bh = 4.4, bz = 32;
  P('box', '#8f8c86', bx + bd / 2, .1, Z(bz), bd, .16, bw);
  const wall = (x, v, d, w, col, hh = bh, y0 = 0) => P('box', col, x, y0 + hh / 2, Z(v), d, hh, w);
  wall(bx + bd, bz, .35, bw, 'brk#eeede8'); wall(bx + bd / 2, bz - bw / 2, bd, .35, 'brk#eeede8'); wall(bx + bd / 2, bz + bw / 2, bd, .35, 'brk#eeede8'); wall(bx + bd / 2, 26, bd, .25, '#d8d6cc', 3.4);
  // front wall, store part: tan panels, red sign band, glass with posters
  wall(bx, 19, .35, 14, '#d8cdb8'); P('box', red, bx - .2, 3.75, Z(19), .08, .8, 9); P('box', sign('FOOD MART', red, '#ffffff'), bx - .25, 3.75, Z(19), .05, .7, 5, 0, 0, dmg ? .06 : 0); P('box', dmg ? 'ply1' : 'glass', bx - .2, 1.5, Z(20), .06, 2.2, 7.5); P('box', '#3a3a3a', bx - .22, 1.2, Z(15.2), .06, 2.3, 1);
  P('box', white, bx - .9, .9, Z(13), .7, 1.8, 1.4); P('box', sign('ICE', white, red, 'bold 30px Arial, sans-serif'), bx - 1.27, 1.1, Z(13), .03, .8, 1.1);
  // front wall, ice-cream part: white brick with two red stripes, red awning, the lozenge sign
  wall(bx, 39, .35, 26, 'brk#f1f0ea'); for (const y of [.5, 3.3]) P('box', red, bx - .19, y, Z(39), .04, .1, 26);
  P('box', 'dairy', bx - .22, 2.6, Z(47.5), .06, 1.7, 3.4, dmg ? .25 : 0); P('box', sign('GRILL & SHAKES', '#1a1a1a', '#ffffff'), bx - .22, 2.5, Z(42), .06, .75, 4.4);
  P('box', red, bx - 1, 3, Z(35.5), 1.8, .1, 4.4, 0, 0, dmg ? 1.2 : .4); P('box', dmg ? 'ply2' : 'glass', bx - .2, 1.4, Z(35.5), .06, 2, 3.8); P('box', dmg ? 'ply0' : 'glass', bx - .2, 1.4, Z(29.2), .06, 2, 3);
  P('box', '#34502a', bx - 1, 1, Z(51.5), 1.6, 2, 2);
  if (!dmg){ P('box', '#8f8c86', bx + bd / 2, bh, Z(bz), bd + .4, .3, bw + .4); P('box', white, bx - .1, bh + .4, Z(bz), .3, .8, bw); }
  else {
    // roof gone: bare bar joists, a slab of roof deck hanging in, ceiling tiles and pink insulation on the shelves, a tarp over the kitchen
    for (let v = bz - bw / 2 + 2.5; v < bz + bw / 2; v += 4){ const drop = rng() < .3; P('box', '#4a4e52', bx + bd / 2 + (drop ? 2 : 0), drop ? bh - 1.4 : bh - .2, Z(v), drop ? bd - 4 : bd, .3, .14, 0, 0, drop ? .35 : 0); }
    P('box', '#7a7c7e', bx + 10, 2.6, Z(22), 9, .15, 8, 0, .1, -.7); P('box', '#2a64c8', bx + 8, bh + .1, Z(45), bd * .8, .08, 11, 0, 0, .1); for (const k of [-5, 5]) P('box', '#c8b89a', bx + 2, bh + .2, Z(45 + k), .5, .3, .7);
    for (let k = 0; k < 4; k++){ const v = 14 + k * 3.2; P('box', '#c8ccd0', bx + 7, .9, Z(v), 8, 1.8, .7, 0, 0, k === 2 ? .5 : 0); P('box', pickA(['#e8782a', '#c8282c', '#2a64c8', '#f2c21a']), bx + 7, 1.5, Z(v), 7.6, .5, .74); }
    for (let k = 0; k < 14; k++) P('box', k % 3 ? '#e8e6de' : '#e8a8b8', bx + rr(1, bd - 1), rr(.2, 1.6), Z(rr(bz - bw / 2 + 1, bz + bw / 2 - 1)), rr(.5, 1.1), .08, rr(.5, 1), rr(-.5, .5), rr(0, 3), rr(-.5, .5));
    // roof deck and flashing thrown north and east; siding on the lawn (well back from the curb)
    P('box', '#7a7c7e', bx + 20, .3, Z(58), 10, .14, 7, .08, .5, .12); P('box', '#8f8c86', 13, .16, Z(40), 5, .1, 3.4, 0, 1.1, .05); P('box', white, 13, .12, Z(24), 3.6, .06, 1.6, 0, .5, 0); P('box', '#e8a8b8', 16, .2, Z(30), 1.6, .3, 1.2, 0, .9, 0);
    for (const v of [28, 37, 46]) P('box', white, bx - .5, bh + .2 + rr(-.3, .1), Z(v), .3, .7, rr(4, 7), rr(-.2, .2), 0, rr(-.4, .1));   // what's left of the parapet
  }
  // pylon sign by the road (the faces blew out), dumpster, ice cooler, a pickup at the pumps
  lotFrame(s - 22, sd, X0 + 4); P('box', '#f1f0ea', 0, 4.5, 0, .5, 9, .5, 0, 0, dmg ? .06 : 0); if (!dmg){ P('box', sign('FUEL', white, red, 'bold 34px Arial, sans-serif'), 0, 8, 0, 3.2, 1.8, .4); P('box', sign('REG 3.19', '#1a1a1a', '#f2c21a'), 0, 6.2, 0, 3.2, 1.2, .4); } else { for (const y of [7.1, 8.9]) P('box', red, 0, y, 0, 3.3, .12, .42); for (const k of [-1.6, 1.6]) P('box', red, k, 8, 0, .12, 1.9, .42); P('box', sign('NO GAS', '#c9a46a', '#1a1a1a', 'bold 30px Impact, sans-serif'), 0, 2.2, 0, 2.2, 1, .06); P('box', white, 5, .14, 3, 3, .06, 1.8, 0, .8, 0); }
  lotFrame(s, sd, X0 - 8); P('box', '#2a5a9a', 26, .9, Z(58), 2.2, 1.6, 4, 0, .1, 0); car(35.8, Z(-3) + 0, 0, '#c8282c', true); car(24, Z(22), Math.PI / 2, '#b8bcc0', false); car(24, Z(40), Math.PI / 2, '#e8e8e6', false);
  // trees behind (photo 65/66: a wall of oaks south of the canopy), the bay beyond
  for (const [v, x] of [[-30, 30], [-34, 44], [-24, 54], [-38, 20]]) liveOak(s + v, sd * (X0 + x), 1.2, 0, dmg); for (let k = 0; k < 8; k++) scrub(s - 26 + rr(-6, 6), sd * (X0 + rr(22, 60)));
}

// ---- I-10: Scenic Hwy crosses over the interstate, which runs out onto the Escambia Bay bridge (photos 64, 69-74) ----
export function interchange(){
  const rh = W.rh, o = R.ov, dmg = C.dmg, lanes = [[-19, -4], [4, 19]], LW = 112, RW = 85;
  const drop = -groundY(o, 0);
  // the overpass deck: slab, tan parapets with green rails, lamp posts, piers in the median and at the shoulders
  strip(R.ov0 - 2, R.ov1 + 2, -(rh + SH), -rh, .1, '#d8d6cc'); strip(R.ov0 - 2, R.ov1 + 2, rh, rh + SH, .1, '#d8d6cc');
  for (let s = R.ov0 - 2; s < R.ov1 + 2; s += 3){ const p = pitch(s), dy = Math.tan(p) * 1.5; deck(s, 0); P('box', '#b8b4a4', 0, -.7 + dy, -1.5, 2 * (rh + SH) + .8, 1.3, 3.04, p); for (const sd of [-1, 1]){ P('box', '#cdbd8c', sd * (rh + SH + .1), .32 + dy, -1.5, .45, .64, 3.04, p); P('box', 'railg', sd * (rh + SH + .1), .96 + dy, -1.5, .05, .64, 3.04, p); } }
  // the approach fills: plain guardrail, low enough to see the interstate and ramps from the saddle
  for (const [s0, s1] of [[R.ramp0 + 26, R.ov0 - 2], [R.ov1 + 2, R.ramp1 - 36]]) for (const sd of [-1, 1]) guardrail(s0, s1, sd * (rh + SH - .1), 0);
  for (const v of [-22, 0, 22]){ deck(o + v, 0); for (const x of [-5, 0, 5]) P('cyl', '#b8b4a4', x, -1.3 - (drop - 1.3) / 2, 0, .55, drop - 1.3, .55); P('box', '#a8a494', 0, -1.7, 0, 2 * rh + 3, .8, 1.3); }
  for (const [v, sd] of [[-24, 1], [0, -1], [24, 1]]){ deck(o + v, sd * (rh + SH + .1)); const bent = dmg && v === 0 ? .35 : 0; P('cyl', '#9ea2a6', 0, 5, 0, .11, 9, .11, 0, 0, sd * bent); P('box', '#9ea2a6', -sd * (1.1 + bent * 3), 9.4 - bent * 2, 0, 2.4, .1, .14, 0, 0, sd * bent); P('box', '#c8ccd0', -sd * (2.2 + bent * 3), 9.3 - bent * 2.6, 0, .7, .14, .3); }
  // the interstate: two carriageways with a grass median, striped, running west under the deck and east to the bay
  for (const [v0, v1] of lanes){ patch(o, -1, rh, LW, v0, v1, 'asph', .06); patch(o, 1, rh, RW, v0, v1, 'asph', .06); patch(o, 1, -rh, rh, v0, v1, 'asph', .06);
    for (const [v, c] of [[v0 + .5, '#d8b23a'], [v1 - .5, '#e2e2da']]){ fr(o + (v0 < 0 ? v : v0 + v1 - v), 0); P('box', c, (RW - LW) / 2, .1, 0, LW + RW, .01, .14); }
    for (let x = -LW + 4; x < RW; x += 10){ fr(o + (v0 + v1) / 2, x); P('box', '#e2e2da', 0, .1, 0, 3.2, .01, .13); } }
  // ramps: one continuous band of asphalt each, with white edge lines, curving from the two signals down to the lanes
  const ramp = (s0, v1, sd) => { const pts = []; for (let i = 0; i <= 26; i++){ const u = i / 26; pts.push([s0 + (o + v1 - s0) * (1 - (1 - u) * (1 - u)), sd * (rh - .6 + u * u * 76)]); } band(pts, -3.6, 3.6, .05); const far = pts.slice(7); band(far, -3.4, -3.25, .07, '#e2e2da'); band(far, 3.25, 3.4, .07, '#e2e2da'); };
  const sS = sAt(7.122), sN = sAt(7.362);
  for (const sd of [-1, 1]){ ramp(sS + 4, -11.5, sd); ramp(sN - 4, 11.5, sd); }
  signals(sS, 5, 'SCENIC HWY'); signals(sN, 5, 'SCENIC HWY');
  for (const [s, sd] of [[sS - 9, 1], [sN + 9, -1]]){ fr(s, sd * (rh + SH + 1.2)); P('cyl', '#9ea2a6', 0, 1.3, 0, .04, 2.6, .04); P('box', 'i10', 0, 2.4, 0, .8, .8, .03); P('box', sign(sd > 0 ? 'EAST  >' : '<  WEST', '#f2f2ee', '#111111', 'bold 28px Arial, sans-serif'), 0, 1.7, 0, .8, .32, .03); }
  fr(sS - 30, rh + SH + 1.4); for (const k of [-1.3, 1.3]) P('cyl', '#7a7e82', k, 1.8, 0, .07, 3.6, .07); P('box', 'guide', 0, 3.2, 0, 3.6, 1.5, .06, 0, 0, dmg ? .06 : 0);
  // concrete median barrier down the middle, and tall high-mast lights in the four quadrants (they stand well above the deck)
  for (let x = -LW + 2; x < RW; x += 3){ if (Math.abs(x) < rh + 1) continue; fr(o, x); P('box', '#b8b4a8', 0, .45, 0, 3.04, .9, .5); }
  for (const [v, x] of [[-34, -52], [34, -58], [-34, 50], [36, 56]]){ fr(o + v, x); P('cyl', '#8f9396', 0, 12, 0, .28, 24, .28); P('cyl', '#6a6e72', 0, 24.2, 0, 1.5, .25, 1.5); for (let k = 0; k < 6; k++){ const a2 = k / 6 * 6.283; P('box', '#e8e8e2', Math.cos(a2) * 1.5, 24, Math.sin(a2) * 1.5, .5, .25, .5); } }
  for (const [v, x, ry, tk] of [[-14, -62, 0, false], [-8, -78, .1, true], [-15, 24, 0, false], [8, -24, Math.PI, false], [14, -70, Math.PI, true], [9, 38, Math.PI + .3, false], [15, 70, Math.PI, false]]){ fr(o + v, x); car(0, 0, Math.PI / 2 + ry, undefined, tk); }
  // I-10 east is shut: barricades and barrels across the lanes, a jackknifed semi, a few abandoned cars
  fr(o - 11.5, 62); barricade(0, -2.6, 0, 'closed'); barricade(0, 2.6, 0); for (const z of [-6.4, 6.4]) barrel(0, z); barrel(-3, 5, 1);
  fr(o + 11.5, -46, 0, .5); P('box', '#e8e8e6', 0, 2.2, 0, 2.6, 2.9, 12); P('box', '#2a2a2c', 0, .9, 0, 2.4, .4, 12); P('box', '#8a1e22', 1.6, 1.7, -8, 2.5, 2.8, 3, 0, .9, 0); for (const z of [-4, 4, 5]) for (const x of [-1.2, 1.2]) P('cyl', '#1a1a1a', x, .5, z, .5, .35, .5, 0, 0, Math.PI / 2);
  // the bay bridge: low trestle spans out over the water; the surge knocked a run of eastbound spans off their caps
  const y0 = (x, v) => -groundY(o + v, x) - drop;                 // lifts a frame back up to interstate grade
  for (const [v0, v1] of lanes){ const v = (v0 + v1) / 2, eb = v < 0;
    for (let x = RW + 8; x < 420; x += 16){
      const gone = dmg && eb && x > 180 && x < 250, tilt = gone ? rr(.25, .5) * (rng() < .5 ? -1 : 1) : 0;
      fr(o + v, x, y0(x, v)); const hg = tp.y - drop;
      for (const z of [-4, 4]) P('cyl', '#b0aea4', 8, -hg / 2 - .9, z, .5, hg, .5); P('box', '#a8a69c', 8, -1.2, 0, 1.4, .8, 12);
      if (gone && rng() < .4) continue;
      P('box', '#c4c2b8', 0, gone ? -hg * rr(.5, .9) : -.4, gone ? rr(-3, 3) : 0, 16.1, .9, 11.4, tilt, 0, gone ? rr(-.2, .2) : 0);
      if (!gone) for (const z of [-5.5, 5.5]) P('box', '#d0cec4', 0, .4, z, 16.1, .8, .3);
    } }
}

// ---- The "Taj Mahal" house (photos 88-91): stone-mosaic walls, stacked gold roofs, onion domes, globe lamps, lantern towers on the bay ----
export function tajMahal(s, sd){
  const f = -F(sd), dmg = C.dmg, X = W1() + 24, Z = v => f * v, st = 'mosaic';   // v runs south (back down the road): the tower is on the south corner
  const gwin = (x, y, z, nx, ww = 1, wh = 1.5) => { P('box', GOLD, x + nx * .02, y, z, nx ? .1 : ww + .3, wh + .3, nx ? ww + .3 : .1); P('box', '#d4e0de', x + nx * .06, y, z, nx ? .1 : ww, wh, nx ? ww : .1); P('box', GOLD, x + nx * .08, y, z, nx ? .1 : .08, wh, nx ? .08 : .1); };
  patch(s - 14, sd, W.rh, X - 9, -1.6, 1.6, 'sand', .07); patch(s, sd, X - 10, X - 6.5, -5, 5, 'walk', .07, '#e8dcc0');
  lotFrame(s, sd, X);
  // main two-story block with the two-tier gold roof
  P('box', st, 2.5, 3.2, Z(-1), 9, 6.4, 10); P('box', GOLD, 2.5, 3.25, Z(-1), 9.15, .22, 10.15); P('box', GOLD, 2.5, 6.4, Z(-1), 9.5, .3, 10.5);
  P('cone4', GOLD, 2.5, 7.05, Z(-1), 11.6 / 1.414, 1.1, 12.6 / 1.414); P('box', GOLD2, 2.5, 6.58, Z(-1), 11.7, .1, 12.7);
  P('box', st, 2.5, 8, Z(-1), 6, 1.5, 7); P('box', GOLD, 2.5, 8.75, Z(-1), 6.5, .22, 7.5); P('cone4', GOLD, 2.5, 9.55, Z(-1), 8 / 1.414, 1.5, 9 / 1.414); P('box', GOLD2, 2.5, 8.9, Z(-1), 8.1, .1, 9.1);
  P('cyl', GOLD, 2.5, 10.9, Z(-1), .06, 1.4, .06); P('sph', GOLD2, 2.5, 11.6, Z(-1), .16, .16, .16);
  for (const v of [-4.2, -1.8, .6, 3]){ gwin(-2, 4.8, Z(v - 1), -1); if (v < 0) gwin(-2, 1.7, Z(v - 1), -1); } for (const v of [-2, 0, 2]) gwin(-.5, 8, Z(v - 1), -1, .8, .8);
  for (const x of [.5, 4.5]){ gwin(x, 4.8, Z(-6), 0); gwin(x, 4.8, Z(4), 0); }
  // octagonal tower with the big onion dome and spire, at the corner nearest the road
  const tx = -3.6, tz = Z(5.4);
  P('cyl', st, tx, 3.7, tz, 2.35, 7.4, 2.35, 0, .39, 0); P('cyl', GOLD, tx, 7.45, tz, 2.7, .3, 2.7, 0, .39, 0); P('cyl', GOLD, tx, 3.7, tz, 2.42, .22, 2.42, 0, .39, 0);
  P('sph', GOLD, tx, 8.75, tz, 2.75, 1.75, 2.75); P('oct', GOLD, tx, 10.9, tz, 1.5, 2.6, 1.5, 0, .39, 0); P('sph', GOLD2, tx, 8.1, tz, 2.85, .5, 2.85); P('cyl', GOLD, tx, 12.9, tz, .05, 1.8, .05); P('sph', GOLD2, tx, 12.3, tz, .2, .2, .2);
  for (let k = 0; k < 5; k++){ const a = Math.PI + (k - 2) * .785, cx = tx + Math.cos(a) * 2.2, cz = tz + Math.sin(a) * 2.2; for (const y of [2, 5.3]){ P('box', GOLD, cx, y, cz, .12, 1.7, 1.15, 0, -a, 0); P('box', '#d4e0de', cx + Math.cos(a) * .05, y, cz + Math.sin(a) * .05, .1, 1.4, .85, 0, -a, 0); P('box', GOLD, cx + Math.cos(a) * .08, y, cz + Math.sin(a) * .08, .1, 1.4, .08, 0, -a, 0); } }
  // glass-block entry pavilion with its own gold roof and the golden door
  P('box', 'goldgrid', -4.4, 1.9, Z(-1.6), 4.6, 3.8, 6.4); P('box', GOLD, -4.4, 3.9, Z(-1.6), 5, .3, 6.8); P('cone4', GOLD, -4.4, 4.75, Z(-1.6), 6.2 / 1.414, 1.4, 8 / 1.414); P('box', GOLD2, -4.4, 4.08, Z(-1.6), 6.3, .1, 8.1);
  P('box', '#b8862a', -6.75, 1.3, Z(-1.6), .1, 2.6, 1.5); P('box', GOLD, -6.78, 1.3, Z(-1.6), .1, 2.2, .1); P('cyl', GOLD, -6.75, 2.9, Z(-1.6), .95, .12, .95, 0, 0, Math.PI / 2); P('cyl', '#6a4a2a', -6.8, 2.9, Z(-1.6), .6, .12, .6, 0, 0, Math.PI / 2);
  for (let k = 0; k < 3; k++) P('box', '#d8ceb8', -7.2 - k * .4, .3 - k * .1, Z(-1.6), .45, .2, 3 + k * .5);
  // the smaller gold dome at the south end and the low wing between
  P('cyl', st, .5, 1.9, Z(-9.6), 2.5, 3.8, 2.5); P('cyl', GOLD, .5, 3.85, Z(-9.6), 2.8, .25, 2.8); P('sph', GOLD, .5, 4.5, Z(-9.6), 2.7, 1.9, 2.7); P('oct', GOLD, .5, 6.6, Z(-9.6), .7, 1.3, .7); if (dmg) P('box', '#2a64c8', -.6, 5.3, Z(-9.2), 2.6, .08, 3.2, .3, 0, .5);
  P('box', st, -1.5, 1.6, Z(-6.4), 5, 3.2, 3.4); P('box', GOLD, -1.5, 3.3, Z(-6.4), 5.6, .2, 4);
  // globe lamp posts, blue-domed stone pillars along the frontage, little white spires on the lawn
  for (const [x, v, b] of [[-8.6, 4.5, 0], [-8.6, -8, 0], [-6.5, 9.5, dmg ? .5 : 0], [5.5, 8, 0], [9, -4, 0]]) globes(x, Z(v), 3.3, '#f2f2ee', 5, b);
  for (const [x, v] of [[-17.5, -17], [-17.5, -27], [-12, -13], [-17.5, 12]]){ P('cyl', st, x, 1.2, Z(v), .6, 2.4, .6); P('cyl', GOLD, x, 2.45, Z(v), .75, .14, .75); P('sph', '#3558c8', x, 3, Z(v), .85, .62, .85); P('oct', '#3558c8', x, 3.75, Z(v), .4, .9, .4); P('sph', GOLD2, x, 4.25, Z(v), .1, .1, .1); }
  for (const [x, v] of [[-12, 8], [-10, -18], [8, 12], [12, 3], [-14, 20]]){ P('cone', '#f2f2ee', x, 1.1, Z(v), .28, 2.2, .28, dmg && v === 8 ? .9 : 0); P('sph', '#f2f2ee', x, .3, Z(v), .32, .3, .32); }
  // palms, the oak and dark fence to the south, bins by the road, storm scraps on the lawn
  sabal(s + 7, sd * (X - 14), 0); sabal(s + 9, sd * (X - 11), 0); sabal(s + 13, sd * (X - 6), 0); for (const [v, x] of [[9, -6], [-11, -9], [13, -10]]){ fr(s - v, sd * (X + x)); for (let i = 0; i < 9; i++){ const a = i / 9 * 6.283; P('cone', pickA(['#4d6e3a', '#587a40']), Math.cos(a) * .9, 1.1, Math.sin(a) * .9, .5, 2.2, .1, Math.PI / 2 - .7, Math.PI / 2 - a, 0); } }
  liveOak(s + 31, sd * (X - 6), 1.5, .2, dmg); liveOak(s + 40, sd * (X + 4), 1.2, 0, dmg); lotFrame(s + 30, sd, X - 2); P('box', '#33332f', 0, 1, 0, 14, 2, .12); P('box', '#33332f', -7, 1, f * 5, .12, 2, 10);
  lotFrame(s + 21, sd, W1() + 1.6); for (const z of [0, .9]) P('box', '#2b5a3a', 0, .55, z, .62, 1.05, .7, 0, 0, dmg && z ? 1.5 : 0);
  if (dmg){ lotFrame(s, sd, X); P('box', GOLD, 12, .2, Z(-10), 3, .08, 2, .1, .7, .1); P('box', GOLD, -11, .15, Z(15), 2, .06, 1.4, 0, 1.2, 0); seg('#4a4038', 10, .3, Z(10), 16, .5, Z(16), .2, .1); P('blob', '#5a6238', 15, .8, Z(15), 1.6, .8, 1.6); }
  // out in the bay: the old pier's pilings (the storm took what decking was left) and the white lantern towers
  const sx = W.rh + 54;
  for (let k = 0; k < 16; k++){ sea(s - 4, sd * (sx + 8 + k * 3.6)); for (const z of [-1, 1]) if (rng() < .8) P('cyl', '#5a4a3a', 0, .5, z, .13, rr(1.6, 2.8), .13, rr(-.15, .15), 0, rr(-.15, .15)); if (!dmg && k < 12) P('box', '#8a7a62', 0, 1.5, 0, 3.6, .12, 2); }
  for (const [v, x, lean] of [[4, 30, 0], [-12, 44, dmg ? .3 : 0], [-34, 36, 0], [22, 52, 0]]){ sea(s - v, sd * (sx + x)); for (const a of [-.5, .5]) for (const b of [-.5, .5]) P('cyl', '#5a4a3a', a, .9, b, .1, 2.6, .1); P('box', '#8a7a62', 0, 2.1, 0, 1.6, .12, 1.6, lean); P('cyl', '#f4f4f0', 0, 3 - lean, lean * 2, .5, 1.7, .5, lean); P('cone', '#f4f4f0', 0, 4.3 - lean * 1.6, lean * 3.4, .7, 1, .7, lean); P('sph', '#f4f4f0', 0, 4.95 - lean * 2, lean * 4, .16, .16, .16); }
  for (let k = 0; k < 9; k++){ sea(s + 26 + rr(-4, 4), sd * (sx + 14 + k * 4)); P('cyl', '#5a4a3a', 0, .4, 0, .12, rr(1.4, 2.4), .12, rr(-.2, .2), 0, rr(-.2, .2)); }
}

// ---- 17th Ave at the start (photo 1) and the US 90 junction at the end (photos 96-99) ----
export function startCap(s){ sideRoad(s, -1, 9, 80, 'asph'); sideRoad(s, 1, 9, 80, 'asph'); signals(s, 4.5, 'N 17TH AVE');
}
export function endCap(){
  const len = W.T.len, rh = W.rh, dmg = C.dmg, E = C.E;
  // Scenic runs into US 90: four lanes and a concrete median crossing ahead, a grass cut bank on the right, a station across the road
  fr(len, 0); P('box', '#55575d', 0, -.01, -24, 2 * rh, .02, 48);
  P('box', '#5a5c63', -40, .02, -62, 260, .02, 30, 0, .32, 0); P('box', '#c8c6bc', -40, .14, -62, 260, .22, 2.4, 0, .32, 0);
  for (const sd of [-1, 1]) P('box', '#7f9a4f', sd * (rh + 60), -.03, -20, 120, .04, 80);
  P('box', '#7f9a4f', 60, -.03, -110, 400, .04, 100); P('box', '#7f9a4f', -150, -.03, -40, 200, .04, 200);
  // cut bank on the right (photo 97)
  for (let k = 0; k < 9; k++) P('box', '#7f9a4f', rh + 9 + k * 1.6, .25 + k * .5, -20, 3.4, .1, 44, 0, 0, .31);
  P('box', '#c9c6bd', rh + 4, .1, -20, 1.4, .08, 40, 0, 0, 0);
  withOffset(0, 0, () => signals(len - 2, 3, 'US 90 ALT'));
  // across US 90: a station with a red canopy (still standing, pumps bagged), woods behind
  withOffset(-70, -96, () => { fr(len, 0, 0, .32); P('box', '#55575d', 0, 0, 0, 44, .04, 30); for (const x of [-6, 6]) for (const z of [-4, 4]) P('box', '#f1f0ea', x, 2.6, z, .36, 5.2, .36); P('box', '#f1f0ea', 0, 5.5, 0, 16, .6, 11); P('box', '#d02a2a', 0, 5.5, 5.52, 16, .5, .06); P('box', '#d02a2a', 0, 5.5, -5.52, 16, .5, .06); P('box', '#e8e4dc', 0, 2, -12, 18, 4, 8); P('box', sign('FOOD MART', '#d02a2a', '#ffffff'), 0, 3.4, -7.95, 6, .8, .06); });
  for (let x = -220; x < 200; x += rr(5, 9)) withOffset(x, -118 - x * .33 + rr(-6, 10), () => { rng() < .5 ? backdrop(len, 0) : slash(len, .01); });
  for (let z = -6; z > -44; z -= rr(6, 10)) for (const sd of [-1, 1]) withOffset(sd * rr(26, 50), z, () => liveOak(len, sd * .01, rr(.9, 1.2), 0, dmg));
}
// Message-board trailer where Cervantes bends into Scenic (photo 15), now showing the curfew.
export function messageBoard(s, x){ fr(s, x, 0, -.25); P('box', '#e8641a', 0, .6, 0, 1.6, .3, 3); for (const z of [-1, 1]) P('cyl', '#1a1a1a', .9, .35, z, .35, .25, .35, 0, 0, Math.PI / 2); P('cyl', '#e8641a', 0, 1.6, 0, .1, 2, .1); P('box', '#16140e', 0, 3.2, 0, .2, 1.8, 3.4); P('box', 'msg', -.11, 3.2, 0, .02, 1.7, 3.3, 0, 0, 0); P('box', '#2a2a2c', 0, 4.25, 0, 1, .06, 1.6, 0, 0, .2); for (const z of [-2.6, 2.8]) barrel(.3, z); }
// Roadside boiled peanut stand: pop-up tent, table with the pot, hand-painted sign facing the rider.
export function peanutStand(s, x){
  fr(s, x, 0, 0);
  for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) P('cyl', '#d8d8d4', a, 1.15, b, .04, 2.3, .04);
  P('box', '#c8282c', 0, 2.36, 0, 3.1, .12, 3.1); P('cone4', '#f4f2ec', 0, 2.8, 0, 2.2, .8, 2.2);
  P('box', '#8a6a42', 0, .8, 0, 1, .08, 2.2); for (const [a, b] of [[-.4, -1], [.4, -1], [-.4, 1], [.4, 1]]) P('box', '#6e5434', a, .4, b, .07, .8, .07);
  P('cyl', '#3a3c40', 0, 1.1, -.4, .32, .5, .32); P('cyl', '#b89058', 0, 1.36, -.4, .29, .04, .29); P('box', '#2a5ac8', 0, 1.02, .6, .5, .36, .7); P('box', '#f4f2ec', 0, 1.22, .6, .52, .06, .72);
  fr(s - 3.4, x - 1.2, 0, Math.PI / 2);
  for (const k of [-1, 1]) P('box', sign('BOILED P-NUTS', '#f6efd8', '#b02a1a', 'bold 20px Arial, Helvetica, sans-serif'), k * .32, .75, 0, .05, 1, 2.2, 0, 0, k * .3);
}
// Chevron boards on the outside of a bend.
export function chevrons(s0, s1, x){ for (let s = s0; s < s1; s += 9){ fr(s, x, 0, -.5 * Math.sign(x)); P('cyl', '#9ea2a6', 0, .9, 0, .035, 1.8, .035, 0, 0, C.dmg && rng() < .3 ? rr(-.5, .5) : 0); P('box', 'chev', 0, 1.7, 0, .6, .75, .03); } }
