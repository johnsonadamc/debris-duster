// Pensacola Beach, Casino Beach to the park boundary: the beach ball water tower, condo and hotel
// towers, the gas station and the oyster bar beside it, stilt beach houses, beach parking lots and
// dune walkovers. Builders work in a lot frame (see ../12th-avenue/buildings.js): road toward local
// -x, the street along z; F(sd) is local z per meter forward. Brands are replaced with generic signs.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, signMat, defMat } from '../12th-avenue/kit.js';
import { C, lotFrame, sign, roof, win, car } from '../12th-avenue/buildings.js';
import { pad, F, SH, groundY } from './terrain.js';
import { lotLight } from './extras.js';

const X0 = () => W.rh + SH;
export function townTextures(){
  // the beach ball water tank (Adam's reference photo): red cap, a white band with the name in fat orange letters, blue below
  signMat('pbball', 1024, 512, (g, w, h) => {
    const top = g.createLinearGradient(0, 0, 0, h * .4); top.addColorStop(0, '#c9382a'); top.addColorStop(1, '#e2472f'); g.fillStyle = top; g.fillRect(0, 0, w, h * .4);
    g.fillStyle = '#f7f4ec'; g.fillRect(0, h * .385, w, h * .34); g.fillStyle = '#2a56a4'; g.fillRect(0, h * .715, w, h * .3); g.fillStyle = '#234a90'; g.fillRect(0, h * .86, w, h * .14);
    g.fillStyle = 'rgba(40,60,90,.07)'; for (let i = 0; i < 16; i++) g.fillRect(i * w / 16, 0, 2, h);                     // the tank's welded panels
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const u of [.25, .75]) for (const [txt, dx, y, px] of [['Pensacola', -14, .475, 74], ['Beach', 22, .632, 78]]){
      g.save(); g.translate(w * u + dx, h * y); g.rotate(-.09); g.font = `900 ${px}px "Cooper Black", "Rockwell Extra Bold", Georgia, "Times New Roman", serif`;
      g.lineWidth = 9; g.strokeStyle = '#a8401c'; g.strokeText(txt, 0, 0); g.fillStyle = '#f2811e'; g.fillText(txt, 0, 0); g.restore(); }
  });
  defMat('pbglass', new THREE.MeshLambertMaterial({color:'#5f9cc0', emissive:'#143848', flatShading:true}));
  signMat('jolly', 64, 48, (g, w, h) => { g.fillStyle = '#121212'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(32, 20, 9, 0, 7); g.fill(); g.fillRect(27, 26, 10, 6); g.strokeStyle = '#f2f2ee'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 30); g.lineTo(48, 42); g.moveTo(48, 30); g.lineTo(16, 42); g.stroke(); g.fillStyle = '#121212'; g.fillRect(27, 17, 4, 4); g.fillRect(34, 17, 4, 4); });
  signMat('usflag', 64, 40, (g, w, h) => { for (let i = 0; i < 13; i++){ g.fillStyle = i % 2 ? '#f2f2ee' : '#b8282c'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#28386a'; g.fillRect(0, 0, 28, 22); g.fillStyle = '#f2f2ee'; for (let y = 3; y < 22; y += 5) for (let x = 3; x < 28; x += 5) g.fillRect(x, y, 2, 2); });
}
// Cabbage palm at local (x, z) in the current frame.
export function palm(x, z, h = rr(5, 8), dmg = C.dmg){
  const lean = rr(-.1, .1), tx = x + lean * h; seg('#8a7e6c', x, 0, z, tx, h, z, .26, .2, 'bough'); P('ico', '#5d6a3a', tx, h + .2, z, .5, .6, .5);
  for (let i = 0; i < 11; i++){ const a = i / 11 * 6.283 + rr(-.2, .2), dead = rng() < .12 + dmg * .3, droop = dead ? rr(.9, 1.5) : rr(-.1, .6); P('frond', dead ? '#a08a54' : pickA(['#4d6e3a', '#587a40', '#46663a']), tx + Math.cos(a) * 1.2, h + .4 - droop * .8, z + Math.sin(a) * 1.2, 1.05, 2.5, .22, Math.PI / 2 + droop, Math.PI / 2 - a, 0); }
}
// Cars parked side by side along local z at x (nose along x), each slot filled with chance p.
export function carRow(x, z0, z1, p = .7, trucks = .3){ for (let z = Math.min(z0, z1) + 1.4; z < Math.max(z0, z1) - 1; z += 2.9) if (rng() < p) car(x + rr(-.25, .25), z, (rng() < .5 ? 1 : -1) * Math.PI / 2 + rr(-.04, .04), undefined, rng() < trucks); }

// The Pensacola Beach water tower, painted as a beach ball.
export function beachBall(s, sd, X){
  const f = F(sd), wh = '#f6f5f0'; lotFrame(s, sd, X);
  P('cyl', '#c9c6bd', 0, .12, 0, 5.4, .24, 5.4); P('cyl', '#e9e5d6', 0, .2, 0, 5, .2, 5);                                  // the planter island it stands in
  P('taper', wh, 0, 3, 0, 3.7, 6, 3.7); P('cyl', wh, 0, 15, 0, 2.05, 19, 2.05); P('cyl', '#dcdad2', 0, 6.05, 0, 2.34, .16, 2.34);   // flared foot, plain column
  P('taper', wh, 0, 26, 0, 3.3, 4, 3.3, Math.PI, 0, 0); P('ball', 'pbball', 0, 32.2, 0, 6.7, 6.7, 6.7, 0, sd > 0 ? 2.2 : .5, .08);  // the flare under the tank, then the ball
  P('cyl', '#b8b8b4', 0, 38.95, 0, .9, .14, .9); for (let a = 0; a < 6; a++) P('cyl', '#c8c8c4', Math.cos(a) * .85, 39.4, Math.sin(a) * .85, .03, .8, .03); P('cyl', '#8a8e92', 0, 40.1, 0, .05, 2.4, .05); P('ico', '#d0282c', 0, 41.4, 0, .16, .2, .16);
  P('box', '#3a3e42', -2.1, 1.1, 0, .1, 2, .9);                                                                              // the access door in the foot
  for (const k of [-1, 1]){ const z = f * k * 6.4; P('box', '#3d7a4a', 1.5, .9, z, 4.4, 1.8, 2.6); P('box', '#2f6a3e', 1.5, 1.84, z, 4.6, .1, 2.8); P('box', '#2a2e32', 1.5, 1.5, z, 3.6, 1, 1.9); }   // green dumpster pens
  for (const [x, z] of [[-3.6, 3], [3.4, -3.4], [-3, -3.6]]) palm(x, f * z, rr(3.4, 5));
}
// A balconied tower at local (x, z): w along the road, d deep, fl floors. Stacked slabs with solid rail
// bands in front of a recessed glass line, piers between bays, solid end walls with a window column.
export function tower(x, z, w, d, fl, o = {}){
  const fh = 3.05, base = o.base ?? 4, body = o.body || '#f2f0ea', slab = o.slab || '#ffffff', H = base + fl * fh, nb = Math.max(2, Math.round(w / (o.bay || 4.2)));
  P('box', body, x, base / 2, z, d + .6, base, w + .6); P('box', 'glass', x - d / 2 - .33, 1.7, z, .06, 2.6, w * .45);
  P('box', o.glass || 'glass', x, base + fl * fh / 2, z, d - 2.6, fl * fh, w - 1);
  for (let f = 0; f <= fl; f++){ const y = base + f * fh; P('box', slab, x, y, z, d, .24, w); if (f < fl) for (const sg of [-1, 1]) P('box', o.rail || slab, x + sg * (d / 2 - .06), y + .62, z, .1, 1, w - .3); }
  for (let i = 0; i <= nb; i++) P('box', body, x, base + fl * fh / 2, z - w / 2 + i * w / nb, d - .5, fl * fh, i % 2 ? .3 : .55);
  for (const sg of [-1, 1]){ P('box', body, x, H / 2, z + sg * (w / 2 - .15), d - 3, H, .5); for (let f = 0; f < fl; f++) P('box', 'glass', x, base + f * fh + 1.6, z + sg * (w / 2 + .11), 1.4, 1.5, .06); }
  P('box', body, x, H + .5, z, d - 1.6, 1, w - 1.6); P('box', o.cap || body, x + d * .1, H + 2.1, z, d * .4, 2.4, w * .3);
  if (C.dmg && fl < 12) for (let i = 0; i < 2; i++) P('box', '#2a64c8', x - d / 2 - .1, base + (fl - 1 - i) * fh + 1.5, z + rr(-w / 3, w / 3), .06, 2.2, rr(2, 4));   // tarped units
  return H;
}
// The resort hotel (photos 8-11): long white 8-story block with three gabled pavilions, navy awnings, a wall and palms on the road.
export function resort(s, sd){
  const f = F(sd), X = X0() + 46, white = '#f4f2ec';
  pad(s, sd, X0() + 12, X0() + 34, -40, 40, 'lot'); pad(s, sd, X0() + .4, X0() + 8.6, -44, 44, 'grass', .05, '#b8d890');
  lotFrame(s, sd, X); const H = tower(0, 0, 66, 18, 8, {body:white, base:5});
  for (const v of [-24, 0, 24]){
    P('box', white, -8, (H + 3) / 2, f * v, 4.5, H + 3, 9.5); P('gable', white, -8, H + 3, f * v, 9.5, 2.8, 4.5, 0, Math.PI / 2, 0); P('box', 'metal#8c9aa8', -8, H + 4.5, f * v, 5, .12, 5.6, 0, 0, 0);
    for (let k = 0; k < 8; k++) for (const z of [-2.2, 2.2]){ P('box', 'glass', -10.28, 6.6 + k * 3.05, f * v + z, .06, 1.7, 1.5); if (k % 2 === 0) P('box', '#24407a', -10.6, 7.7 + k * 3.05, f * v + z, .7, .08, 1.8, 0, 0, .5); }
  }
  P('box', white, -13, 2.4, 0, 8, .4, 12); for (const z of [-5, 5]) for (const x of [-16.5, -9.5]) P('box', white, x, 1.2, z, .5, 2.4, .5);   // porte-cochere
  // the low white wall along the road, a row of palms behind it, cars in the lot
  for (let v = -44; v < 44; v += 4){ P('box', white, -X + X0() + 9, .8, f * v, .3, 1.6, 4.02); }
  for (let v = -42; v < 44; v += 7) palm(-X + X0() + 11, f * v, rr(5, 7));
  lotFrame(s, sd, X0() + 23); carRow(-5.5, -38, 38, .6); carRow(5.5, -38, 38, .5);
}
// Santa Rosa Towers stand-in (photos 17-21): one tan 16-story slab with white balconies, entry drive, monument sign.
export function sandTower(s, sd){
  const f = F(sd), X = X0() + 52;
  for (const v of [-19, 19]) pad(s + v, sd, X0() + 9.5, X0() + 19.6, -13, 13, 'grass', .05, '#b8d890');
  pad(s, sd, X0(), X0() + 34, -5, 5, '#c9a890'); pad(s, sd, X0() + 20, X0() + 36, -30, 30, 'lot');
  lotFrame(s, sd, X); tower(0, 0, 32, 24, 16, {body:'#dcc6a4', slab:'#f8f5ec', bay:4});
  P('box', '#dcc6a4', -14, 2.2, 0, 6, .4, 10); for (const z of [-4, 4]) P('box', '#f8f5ec', -16.5, 1.1, z, .5, 2.2, .5);
  for (const v of [-22, -15, 15, 22, 29]) palm(-20 + rr(-2, 2), f * v);
  lotFrame(s, sd, X0() + 28); carRow(-4, -28, -7, .7); carRow(-4, 7, 28, .7);
  lotFrame(s, sd, X0() + 4); P('box', '#ece6d6', 0, .9, f * -8, .8, 1.8, 4.4); P('box', sign('GULF TOWERS', '#ece6d6', '#2a4a6a'), -.42, 1.1, f * -8, .04, .8, 3.8); for (const z of [-11, -5]) P('blob', '#47682f', 0, .4, f * z, .8, .5, .8);
}
// A slim white tower with blue glass, behind the gas station (photos 24, 26).
export function glassTower(s, sd, X = X0() + 78){ lotFrame(s, sd, X); tower(0, 0, 24, 20, 21, {glass:'pbglass', bay:6, base:6}); pad(s, sd, X - 32, X - 14, -14, 14, 'lot'); lotFrame(s, sd, X - 23); carRow(-4, -13, 13, .6); }
// Tristan Towers stand-in (photos 35-37): twin white 15-story towers with blue glass, set back behind the stilt condos.
export function twinTowers(s, sd, X = X0() + 92){ const f = F(sd); lotFrame(s, sd, X); tower(0, f * -17, 22, 22, 15, {glass:'pbglass', bay:5.5}); tower(4, f * 17, 22, 22, 15, {glass:'pbglass', bay:5.5}); P('box', '#f2f0ea', -6, 3, 0, 14, 6, 14); }
// A 4 to 8 story hotel slab with colored rail bands.
export function hotel(s, sd, X, w, fl, rail = '#4aa89a', name = ''){ const f = F(sd); lotFrame(s, sd, X); tower(0, 0, w, 15, fl, {rail, base:3.4}); pad(s, sd, X - 30, X - 10, -w / 2, w / 2, 'lot'); lotFrame(s, sd, X - 20); carRow(-4.5, -w / 2, w / 2, .6); carRow(4.5, -w / 2, w / 2, .45); if (name){ lotFrame(s, sd, X - 34); P('box', '#f2f0ea', 0, 1, f * (-w / 2), .6, 2, 3.6); P('box', sign(name, '#24407a', '#ffffff'), -.32, 1.3, f * (-w / 2), .04, .9, 3.2); } }

const PASTEL = ['#f2efe6', '#bcd4e6', '#f4e2a8', '#c8e0d0', '#f0c8b8', '#9ec0d8', '#e8e4d8', '#8ab4c8', '#f2efe6', '#a8c8b8'], ROOFS = ['metal#c8ccd0', 'metal#8c9aa8', 'metal#6a9a8a', 'metal#b8bcc0', 'metal#a85a48', 'metal#5a7a9a'];
// Beach house on pilings: parking underneath, decks facing the road, metal roof. o: w, d, fl, col, rc, roof, enclosed (garage level walled in)
export function beachHouse(s, sd, X, o = {}){
  lotFrame(s, sd, X);
  const w = o.w || rr(9, 12), d = o.d || rr(10, 13), fl = o.fl || (rng() < .65 ? 2 : 1), col = o.col || pickA(PASTEL), pil = 2.8, fh = 2.9, top = pil + fl * fh, dmg = C.dmg, trim = '#f6f4ee', wm = 'siding' + col, rc = o.rc || pickA(ROOFS);
  P('box', '#c9c6bd', 0, .05, 0, d + 1, .1, w + .6);
  if (o.enclosed){ P('box', wm, 0, pil / 2, 0, d, pil, w); for (const z of [-w / 4, w / 4]) P('box', '#e8e6de', -d / 2 - .04, 1.15, z, .06, 2.2, w / 2 - 1); }
  else {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) P('box', '#8a7a62', -d / 2 + .3 + i * (d - .6) / 3, pil / 2, -w / 2 + .3 + j * (w - .6) / 3, .28, pil, .28);
    P('box', wm, d / 4, pil / 2, w / 5, d / 2.4, pil, w / 2.2);                              // storage room between the pilings
    if (rng() < .75) car(-d / 6, -w / 4, Math.PI / 2 + rr(-.05, .05)); if (w > 10 && rng() < .4) car(-d / 6, w / 4 - 2.4, Math.PI / 2);
  }
  P('box', wm, 0, pil + fl * fh / 2, 0, d, fl * fh, w); P('box', trim, 0, pil, 0, d + .16, .22, w + .16);
  const tarp = dmg && rng() < .4 ? 1 : 0; roof(o.roof || pickA(['hip', 'hip', 'front', 'side']), d, w, top, o.rise || rr(1.8, 2.6), rc, wm, .6, tarp);
  for (let k = 0; k < fl; k++){
    const y = pil + k * fh, n = Math.max(2, Math.round(w / 3.4));
    P('box', trim, -d / 2 - 1.2, y, 0, 2.4, .14, w); for (const z of [-w / 4, w / 4]) P('box', 'rail', -d / 2 - 2.36, y + .55, z, .05, 1, w / 2);
    for (const z of [-w / 2 + .1, 0, w / 2 - .1]) P('box', trim, -d / 2 - 2.3, (k ? y - fh / 2 : y / 2) + (k ? 0 : 0), z, .16, k ? fh : y, .16);
    for (let i = 0; i < n; i++){ const z = (i + .5) / n * w - w / 2; if (i === (n >> 1)) P('box', 'glass', -d / 2 - .04, y + 1.15, z, .06, 2.1, 1.7); else win(-d / 2, y + 1.5, z, -1, 0, trim, 1, 1.4, dmg && rng() < .25 ? (rng() * 4 | 0) : -1); }
    for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) win(-d / 4 + i * d / 2, y + 1.5, sg * w / 2, 0, sg, trim);
  }
  P('box', trim, -d / 2 - 1.2, top - .1, 0, 2.6, .12, w + .3, 0, 0, .1);                     // shade roof over the top deck
  // stairs down the side to the sand (the storm took the bottom flight of some)
  const lost = dmg && rng() < .3, sz = (rng() < .5 ? 1 : -1) * (w / 2 - .7);
  for (let k = 0; k < (lost ? 6 : 11); k++) P('box', '#b8a888', -d / 2 - 2.6 - k * .3, pil - .1 - k * .255, sz, .32, .08, 1.1);
  if (lost) P('box', '#b8a888', -d / 2 - 6, .2, sz + rr(-1, 1), 1.6, .1, 1.1, .1, rr(-.6, .6), .2);
  if (dmg && rng() < .35) P('box', '#3a3630', d * rr(-.3, .3), pil + rr(.8, fl * fh - 1), -w / 2 - .03, rr(1.5, 3), rr(1, 1.8), .05);   // siding stripped
}
// A row of narrow stilt condos (photo 33): white, three levels, cars under each.
export function condoRow(s, sd, X, n, col = '#f2f0ea'){ for (let i = 0; i < n; i++) beachHouse(s + i * 8.6, sd, X, {w:8.2, d:12, fl:2, col, roof:'front', rise:1.6, rc:'metal#b8bcc0'}); }

// The gas station and convenience store beside the oyster bar (photos 22-25): red canopy and fascia.
export function foodMart(s, sd){
  const f = F(sd), dmg = C.dmg, white = '#f4f3ee', red = '#c8282c', Z = v => f * v;
  pad(s, sd, X0() - .3, X0() + 48, -27, 27, 'asph', .07, '#b4b4b8');
  lotFrame(s, sd, X0() + 16);
  for (const v of [-6.5, 6.5]){
    P('box', '#bdb9ae', 0, .12, Z(v), 2.4, .24, 9);
    for (const k of [-2.4, 2.4]){ P('box', white, 0, 1.05, Z(v + k), .8, 1.7, 1.1); P('box', red, 0, 2, Z(v + k), .84, .3, 1.14); P('box', '#1a1a1a', -.42, 1.3, Z(v + k), .03, .6, .7); P('box', '#1a1a1a', .42, 1.3, Z(v + k), .03, .6, .7); if (dmg) P('box', '#f2d21a', 0, 1.5, Z(v + k), .9, .5, 1.2, rr(-.1, .1), 0, 0); }
    for (const k of [-4.1, 4.1]){ P('box', white, 0, 2.6, Z(v + k), .36, 5.2, .36); for (const u of [-.7, .7]) P('cyl', '#d8c020', u, .5, Z(v + k), .08, 1, .08); }
  }
  P('box', white, 0, 5.5, 0, 9.4, .5, 25);
  const fas = (x, z, sx, sz) => { if (dmg && rng() < .4){ if (rng() < .5) P('box', red, x * 1.6 + rr(-2, 2), .08, z + rr(-2, 2), sx || 3, .06, sz || 3, 0, rr(0, 3), 0); return; } P('box', red, x, 5.5, z, sx, .95, sz); };
  for (let v = -10; v <= 10; v += 5){ fas(-4.72, Z(v), .08, 5); fas(4.72, Z(v), .08, 5); } for (const u of [-2.35, 2.35]){ fas(u, Z(-12.52), 4.7, .08); fas(u, Z(12.52), 4.7, .08); }
  if (dmg){ P('box', '#c8ccd0', 7, .5, Z(-15), 3, .06, 6, .3, .5, .1); seg('#5a5e62', 0, 5.2, Z(11), 2, 3.4, Z(13), .06, .04); }
  // the store
  const bx = 23; P('box', white, bx, 2.1, 0, 12, 4.2, 26); P('box', red, bx - .2, 4.55, 0, 13, .9, 27); P('box', '#8f8c86', bx, 5.05, 0, 12, .1, 26);
  P('box', 'glass', bx - 6.04, 1.5, 0, .06, 2.4, 17); P('box', '#3a3a3a', bx - 6.06, 1.2, Z(1), .06, 2.4, 1.8);
  P('box', sign('FOOD MART', red, '#ffffff'), bx - 6.75, 4.55, 0, .06, .8, 9);
  P('box', '#e8eef2', bx - 6.6, 1, Z(-10.5), 1.1, 2, 2.4); P('box', sign('ICE', '#e8eef2', '#2a64c8'), bx - 7.17, 1.5, Z(-10.5), .04, .6, 1.6); P('box', '#8a8e92', bx - 6.5, .8, Z(10.5), .9, 1.6, 2);
  if (dmg){ for (const v of [-6, 5]) P('box', 'ply' + (v < 0 ? 1 : 3), bx - 6.09, 1.5, Z(v), .06, 2.3, 3.4); P('box', sign('OPEN  CASH ONLY', '#c9a46a', '#1a1a1a', 'bold 24px Impact, "Arial Black", sans-serif'), bx - 6.13, 1.5, Z(-2), .06, 1, 4.2); }
  for (const v of [-9, -5.5, 3.5, 7, 12]) if (rng() < .75) car(bx - 9.3, Z(v), Math.PI / 2 + rr(-.05, .05));
  car(-2.4, Z(-6.5), rr(-.05, .05) + (rng() < .5 ? Math.PI : 0)); if (rng() < .6) car(2.4, Z(6.5), Math.PI, undefined, true);
  // price sign by the road: generic
  lotFrame(s, sd, X0() + 2.4);
  for (const k of [-1.3, 1.3]) P('box', white, 0, 3, Z(-23 + k), .3, 6, .3, 0, 0, dmg ? .06 : 0); P('box', sign('FOOD MART', red, '#ffffff'), 0, 5.4, Z(-23), .3, 1.3, 3.2, 0, 0, dmg ? .06 : 0);
  if (dmg) P('box', sign('NO GAS', '#f2f2ee', '#c8282a'), 0, 3.7, Z(-23), .25, 1.3, 3.2, 0, 0, .06); else P('box', sign('REG 3.19', '#1a1a1a', '#f2d21a'), 0, 3.7, Z(-23), .25, 1.3, 3.2);
}
// The oyster bar next door (photos 27, 28): weathered wood on pilings, wraparound deck, metal hip roof with
// a cupola, rooftop sign, pirate flags, palms, and a crushed-shell lot full of pickups.
export function oysterBar(s, sd){
  const f = F(sd), dmg = C.dmg, wood = '#8c7a64', dark = '#6e5e4c', tin = 'metal#8a9690', Z = v => f * v;
  pad(s, sd, X0() - .3, X0() + 40, -30, 30, 'wsand', .06, '#f2efe6');
  lotFrame(s, sd, X0() + 52);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) P('box', dark, -11 + i * 5, 1.5, -12.5 + j * 5, .34, 3, .34);
  P('box', 'siding' + dark, 3, 1.5, 0, 9, 3, 16); P('box', sign('GIFT SHOP', '#3a2a1e', '#f2e6c4'), -1.54, 2.2, 0, .06, .7, 4);
  P('box', '#9a8a70', 0, 3, 0, 24, .2, 28);                                                    // the deck
  P('box', 'siding' + wood, 1.5, 4.8, 0, 16, 3.4, 22); for (let z = -9; z <= 9; z += 3.6) P('box', 'glass', -6.54, 4.9, Z(z), .06, 1.5, 2.4);
  for (let z = -12; z < 12; z += 4){ P('box', 'rail#b8a888', -11.9, 3.65, z + 2, .05, 1, 4); P('box', dark, -11.9, 4.6, z, .2, 3.2, .2); }
  for (let x = -10; x < 12; x += 4) for (const sg of [-1, 1]) P('box', 'rail#b8a888', x, 3.65, sg * 13.9, 4, 1, .05);
  P('box', tin, -9.4, 6.5, 0, 5.6, .12, 28.6, 0, 0, .2);                                       // porch roof over the deck
  roof('hip', 17, 23, 6.5, 3, tin, wood, .9, dmg ? 1 : 0);
  P('box', 'siding' + wood, 1.5, 9.6, 0, 5, 1.6, 6.5); for (const z of [-2, 0, 2]) P('box', 'glass', -1.03, 9.7, z, .06, .8, 1.3); P('cone4', tin, 1.5, 11.2, 0, 4.4, 1.6, 5.4);
  P('box', sign("PEG LEG'S OYSTER BAR", '#3a2a1e', '#f2d21a'), -7.2, 7.9, 0, .25, 1.3, 9, 0, 0, dmg ? .12 : 0); for (const z of [-3.5, 3.5]) P('box', dark, -7.1, 7.2, z, .14, 1.4, .14);
  for (const z of [-11, 11]){ P('cyl', '#d8d8d4', -11.6, 8, z, .05, 6, .05); P('box', 'jolly', -11.6, 10.3, z + .75, .04, 1, 1.5); }
  for (let k = 0; k < 12; k++) P('box', '#b8a888', -12.6 - k * .32, 2.9 - k * .25, Z(-6), .34, .1, 2.2);
  for (const [x, z] of [[-15, -14], [-16, 12], [-14, 3], [-15, -4], [10, -16], [9, 17]]) palm(x, Z(z), rr(5, 7.5));
  if (dmg){ P('box', tin, -17, .2, Z(9), 3, .06, 5, .1, .7, .2); P('box', '#b8a888', -15, .5, Z(-11), 3.4, .1, 1.2, .5, .3, 0); }
  lotFrame(s, sd, X0() + 20);
  carRow(-13, -27, 27, .75, .5); carRow(-2.5, -27, 27, .7, .5); carRow(3.4, -27, 27, .7, .45); carRow(13.5, -27, 9, .6, .5);
}
// Public beach parking (photos 12, 18, 19, 41): asphalt or sand lot with cars, an open pavilion and a restroom on stilts.
export function beachLot(s, sd, len, o = {}){
  const f = F(sd), depth = o.depth || 30, tx = o.sand ? 'wsand' : 'lot';
  pad(s, sd, X0() - .2, X0() + depth, -len / 2, len / 2, tx, .06, o.sand ? '#f0ede2' : '#ffffff');
  lotFrame(s, sd, X0() + depth / 2); const xs = depth > 26 ? [-depth / 2 + 3.6, -3, 3, depth / 2 - 3.6] : [-depth / 2 + 3.4, depth / 2 - 3.4];
  for (const x of xs) carRow(x, -len / 2, len / 2, o.cars ?? .55);
  if (!o.sand) for (let z = -len / 2 + 8; z < len / 2 - 4; z += 22) lotLight(0, z);
  if (o.pavilion){
    lotFrame(s + len / 2 + 9, sd, X0() + 16); const tin = 'metal#b8c4c8';
    for (const x of [-4, 4]) for (const z of [-5, 0, 5]) P('box', '#f2f0ea', x, 1.5, z, .3, 3, .3); roof('hip', 9.5, 12, 3, 1.8, tin, '#f2f0ea', .8, C.dmg ? 1 : 0);
    for (const z of [-3, 3]){ P('box', '#9a8a70', 0, .75, z, 1.8, .08, .8); for (const k of [-.7, .7]) P('box', '#9a8a70', k, .45, z, .3, .06, 1.8); }
    lotFrame(s + len / 2 + 9, sd, X0() + 34);                                                  // restrooms on stilts with a ramp
    for (const x of [-3, 3]) for (const z of [-3, 3]) P('box', '#8a7a62', x, 1.2, z, .3, 2.4, .3); P('box', 'siding#9ec4c8', 0, 3.8, 0, 7, 2.8, 7); roof('hip', 7, 7, 5.2, 1.6, tin, '#9ec4c8', .7);
    P('box', '#b8a888', -6.5, 1.2, 0, 7, .12, 1.6, 0, 0, -.33); P('box', 'rail#b8a888', -6.5, 1.8, .8, 7, 1, .05, 0, 0, -.33);
  }
}
// Dune walkover (photos 14, 16): a boardwalk from the shoulder over the dune toward the beach; the storm broke it up.
export function walkover(s, sd, x0, x1){
  for (let x = x0; x < x1; x += 2.4){
    const broken = C.dmg && x > x0 + 5 && rng() < .3; fr(s, sd * x, 0, 0); const y = .9;
    for (const z of [-.85, .85]) P('box', '#8a7a62', 0, y / 2 - .3, z, .14, y + 1.6, .14);
    if (broken){ if (rng() < .6) P('box', '#b8a888', rr(-1, 1), .15, rr(1.5, 4), 2.4, .08, 1.7, rr(-.2, .2), rr(0, 3), rr(-.3, .3)); continue; }
    P('box', '#b8a888', 0, y, 0, 2.42, .09, 1.7); for (const z of [-.85, .85]) P('box', '#a89878', 0, y + .95, z, 2.42, .08, .08);
  }
}
// Cars parked along the sand shoulder, parallel to the road (photos 18, 19, 29).
export function shoulderCars(a, b, sd, p = .5){ for (let s = a; s < b; s += 6.2) if (rng() < p){ fr(s, sd * (W.rh + SH + 2.6 + rr(-.3, .5)), 0, rr(-.06, .06)); car(0, 0, rng() < .8 ? 0 : Math.PI); } }
