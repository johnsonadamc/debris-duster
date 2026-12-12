// Scenic Highway's set pieces (Adam, Dec 2026: Scenic needed more action; he picked a bike lane with storm gawkers,
// lineman bucket trucks at the downed lines with a flagger who waves you through, a utility pole leaning over the lane
// to duck past, and rain puddles that splash and cost a little time).
//
//   bike lane     painted along the bluffs (BIKE): a lane line 1.6 m in from the edge, bike symbols, BIKE LANE signs
//   gawkers       people stopped in it to photograph the bay or the damage, bikes on kickstands or dropped in the lane;
//                 at most stops one of them backs out into the road to fit the whole bay in the frame as you come up
//   cyclists      gawkers still riding: slower than you, one of each pair filming the bay one-handed and drifting out of
//                 the lane as you come by. Where they are is a function of where the rider is (like Jackson St's train),
//                 so you always meet them at the same spot whatever your speed
//   line crews    a bucket truck parked in the lane, its lineman up on a new pole that replaces a snapped one, a reel
//                 trailer, ground hands, a cone taper and a flagger with SLOW (never a penalty, see game/update.js)
//   leaning poles a pole pushed over across the lane, held up by its own wires: low near the curb, high enough to pass
//                 under toward the center line. The rider ducks under it (bike.js `duck`); passing clean pays a little
//   puddles       rain puddles, mostly after the squall: each is a slow zone like the old puddle hazard (half speed while
//                 in it), now with a splash of spray, a ring on the water and a SPLASH! pop
//
// Everything is placed by route mile (PLAN) and drawn from its own random stream, so the piles do not move. Generated
// hazards that would land in a set piece's stretch are dropped (hazOk), which re-deals the hazards after them: that is
// meant, the street changed.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { seeded, useRng, rng, rr, pickA } from '../../rng.js';
import { at, tp, tf, tr, place, worldAt } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { GEOSET, textSprite } from '../../render/materials.js';
import { P, seg, fr, GEO, defMat, ground, tex, signMat, strip } from '../12th-avenue/kit.js';
import { Solid, paintMat, utilTruckGeo, workerGeo } from '../../world/models.js';
import { person, figure, clothMat, walkFrame, WALK } from '../downtown/people.js';
import { makeFlagger } from '../../entities/props.js';
import { makeJogger } from '../../entities/npcs.js';
import { showBanner, pop } from '../../ui/hud.js';
import { noise, tone } from '../../audio.js';
import { SPECIAL } from '../../render/materials.js';
import { sAt } from './route.js';
import { R, edge } from './terrain.js';

// [route mile, kind, option]. gawk: option = how many people; ride: 'pair' | 'one'; puddle: how many in the cluster.
const PLAN = [
  [1.17, 'gawk', 2],      // the apartments: photos of the damage
  [1.52, 'ride', 'one'],
  [1.75, 'crew'],
  [2.42, 'pole'],
  [2.93, 'gawk', 3],      // the bluff, the bay below
  [3.37, 'ride', 'pair'],
  [3.73, 'puddle', 2],
  [4.21, 'gawk', 4],      // the gravel pull-off on the bluff, just past the peanut stand
  [4.45, 'pole'],
  [4.62, 'puddle', 3],    // the low road by the marsh
  [5.21, 'gawk', 2],      // the park on the bluff
  [5.55, 'ride', 'pair'],
  [5.77, 'gawk', 3],      // the red bluff
  [6.45, 'crew'],
  [7.62, 'puddle', 2],    // after the squall
  [8.3, 'puddle', 3],
  [8.95, 'pole'],
  [9.6, 'puddle', 3],     // the dip at the bottom of the hill
  [9.72, 'gawk', 3],      // the Taj Mahal house
  [9.95, 'ride', 'pair'],
  [10.3, 'puddle', 2],
  [10.5, 'gawk', 2],
];
export const BIKE = [[1, 6.9], [8.05, 10.6]];   // route miles with a bike lane (not on Cervantes or through the I-10 interchange)
const BL = 1.62;                         // the bike lane line, meters in from the road edge

let RES = [], gawkers = [], steppers = [], riders = [], poles = [], puddles = [], crews = [], said = {};
// Generated hazards (level.js) are dropped inside a set piece's stretch.
export const actionOk = h => !RES.some(([a, b]) => h.s + h.d / 2 > a && h.s - h.d / 2 < b);

const reg = (name, make) => { if (!GEO[name]){ GEO[name] = make(); GEOSET.add(GEO[name]); } return name; };
const CHR = '#c9ccd2', TYRE = '#141416';

// ---------------------------------------------------------------- bicycles (nose toward -z, wheels on y = 0)
// style: 'cruiser' (swept bars, step-through, basket), 'road' (drops, skinny), 'hybrid' (flat bar). col = frame color.
// phase = crank angle (the pedals); returns where the pedals are, for the rider's feet.
function bicycle(S, style, col, phase = .6){
  const r = style === 'road' ? .34 : .35, zf = -.55, zr = .5, wheel = z => { for (const sx of [-1, 1]) S.wheel(sx * .012, z, r, .028, sx, '#9aa0a8', 14, 8); };
  wheel(zf); wheel(zr);
  const bb = [0, .29, 0], st = [0, .86, .16], ht = [0, style === 'cruiser' ? .78 : .9, -.38], hl = [0, .7, -.44], tube = (a, b, w = .019, c = col) => S.cyl(c, w, w, a, b, 6, 1);
  if (style === 'cruiser'){ tube(bb, [0, .62, -.4], .022); tube(st, bb, .02); tube([0, .5, -.42], [0, .4, -.05], .016); }   // step-through: a low swoop instead of a top tube
  else { tube(bb, hl); tube(st, ht, .017); tube(st, bb); }
  tube(ht, hl, .021); tube(bb, [0, r, zr], .013); tube(st, [0, r, zr], .011); tube(hl, [0, r, zf], .015, CHR); tube(ht, [0, ht[1] + .12, -.36], .014, CHR);
  const hb = [0, ht[1] + .12, -.36];
  if (style === 'road'){ S.cyl(CHR, .012, .012, [-.2, hb[1], hb[2]], [.2, hb[1], hb[2]], 6, 2); for (const sx of [-1, 1]) S.cyl('#1a1a1c', .014, .014, [sx * .2, hb[1], hb[2]], [sx * .2, hb[1] - .13, hb[2] - .1], 6); }
  else if (style === 'cruiser'){ for (const sx of [-1, 1]) S.cyl(CHR, .012, .012, [0, hb[1], hb[2]], [sx * .3, hb[1] + .06, hb[2] + .16], 6, 2); for (const sx of [-1, 1]) S.cyl('#f2efe6', .018, .018, [sx * .3, hb[1] + .06, hb[2] + .16], [sx * .34, hb[1] + .06, hb[2] + .26], 6); }
  else { S.cyl('#1a1a1c', .012, .012, [-.3, hb[1], hb[2]], [.3, hb[1], hb[2]], 6); }
  S.box('#1c1c1e', .13, .045, .26, 0, st[1] + .05, st[2] + .02); S.cyl(CHR, .012, .012, [0, st[1] + .03, st[2] + .02], st, 5, 2);
  if (style === 'cruiser'){ S.box('#b89058', .34, .2, .26, 0, .82, -.66); S.box('#d8b27a', .3, .02, .22, 0, .73, -.66); for (const sx of [-1, 1]) S.fender(col, sx * -.04, sx * .04, r + .03, sx > 0 ? zr : zf, .38, .3, Math.PI - .4, 6, 1); }
  else if (style === 'hybrid'){ S.box('#2a2c30', .14, .03, .34, 0, .74, .58); }   // rack
  S.cyl('#2a2c30', .09, .09, [-.03, bb[1], 0], [.03, bb[1], 0], 10);
  const ped = [];
  for (const sx of [-1, 1]){ const a = phase + (sx > 0 ? 0 : Math.PI), p = [sx * .13, bb[1] - .17 * Math.cos(a), -.17 * Math.sin(a)]; S.cyl(CHR, .012, .012, [sx * .05, bb[1], 0], p, 4, 2); S.box('#1a1a1c', .09, .02, .06, p[0] + sx * .03, p[1], p[2]); ped.push(p); }
  return { ped, hb, saddle:[0, st[1] + .08, st[2] + .02] };
}
// A rider on it. o: lean (forward, radians), top, pants, skin, head ('helmet' | 'cap' | 'sunhat' | 'bucket' | 'bare'), hat,
// film (the right hand holds a phone out toward the bay), pack.
function rider(S, b, o){
  const L = o.lean, H = [0, b.saddle[1] + .04, b.saddle[2] + .02], skin = o.skin, cs = Math.cos(L), sn = Math.sin(L);
  S.at(0, H[1], H[2], -L, 0, 0, () => {
    S.stack([[-.04, .155, .12], [.1, .17, .12], [.32, .19, .125], [.44, .18, .118], [.5, .09, .08]], [o.pants, o.top, o.top, o.top], 10);
    S.stack([[.48, .05, .05], [.57, .047, .05]], [skin], 6);
    S.ball(skin, .096, .118, .106, 0, .66, -.01, 8, 5); S.box('#2a1e18', .1, .014, .014, 0, .68, -.105);
    if (o.shades) S.box('#141416', .16, .03, .02, 0, .68, -.1);
    const hc = o.hat || '#2a2c30';
    if (o.head === 'helmet'){ S.ball(hc, .125, .1, .15, 0, .72, .01, 8, 3, 1, 0, 1); for (const x of [-.05, .05]) S.box('#141416', .02, .01, .2, x, .81, .01); }
    else if (o.head === 'cap'){ S.ball(hc, .108, .08, .114, 0, .72, 0, 8, 3, 0, 0, 1); S.box(hc, .16, .015, .11, 0, .72, -.14); }
    else if (o.head === 'sunhat'){ S.box(o.hair || '#6a4a2a', .19, .26, .08, 0, .58, .06); S.cyl(hc, .24, .24, [0, .74, 0], [0, .755, 0], 12); S.cyl(hc, .105, .09, [0, .745, 0], [0, .84, 0], 8); }
    else if (o.head === 'bucket'){ S.cyl(hc, .16, .16, [0, .73, 0], [0, .745, 0], 10); S.cyl(hc, .11, .1, [0, .74, 0], [0, .83, 0], 8); }
    else S.ball(o.hair || '#2a1e16', .104, .095, .112, 0, .69, .01, 8, 3, 0, -.1, 1);
    if (o.pack) S.box(o.pack, .28, .34, .13, 0, .3, .17);
  });
  // arms: shoulders to the grips (or a phone held out at the bay)
  for (const sx of [-1, 1]){
    const sh = [sx * .19, H[1] + .45 * cs, H[2] - .45 * sn];
    let ha = [sx * (o.road ? .19 : .27), b.hb[1] + (o.road ? -.06 : .02), b.hb[2] + (o.road ? -.04 : .08)];
    if (o.film && sx > 0) ha = [.5, sh[1] + .02, sh[2] - .22];
    const el = [(sh[0] + ha[0]) / 2 + sx * .06, (sh[1] + ha[1]) / 2 - .07, (sh[2] + ha[2]) / 2 + .06];
    S.ball(o.top, .062, .062, .062, sh[0], sh[1], sh[2], 6, 3); S.cyl(o.sleeve || o.top, .058, .05, sh, el, 6); S.cyl(skin, .043, .036, el, ha, 6); S.ball(skin, .046, .05, .046, ha[0], ha[1], ha[2], 6, 3);
    if (o.film && sx > 0){ S.box('#18191c', .016, .15, .08, ha[0] + .03, ha[1] + .05, ha[2], 0, 0, .2); S.box('#3a6a9a', .004, .13, .068, ha[0] + .04, ha[1] + .05, ha[2], 0, 0, .2, 2); }
  }
  // legs: hip to the pedal, knee forward and up (two-bone IK in the y-z plane)
  b.ped.forEach(p => {
    const sx = Math.sign(p[0]), hip = [sx * .1, H[1], H[2]], ft = [sx * .12, p[1] + .06, p[2]], dy = ft[1] - hip[1], dz = ft[2] - hip[2], d = Math.min(.86, Math.hypot(dy, dz));
    const uy = dy / Math.hypot(dy, dz), uz = dz / Math.hypot(dy, dz), A = .44, B = .44, along = (A * A - B * B + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, A * A - along * along));
    let py = uz, pz = -uy; if (pz > 0){ py = -py; pz = -pz; }
    const kn = [sx * .11, hip[1] + uy * along + py * hh, hip[2] + uz * along + pz * hh], fo = [ft[0], hip[1] + uy * d, hip[2] + uz * d];
    S.cyl(o.pants, .085, .065, hip, kn, 7); S.cyl(o.shorts ? skin : o.pants, .06, .05, kn, fo, 7); S.box(o.shoes || '#e8e6e0', .1, .08, .25, fo[0], fo[1] - .02, fo[2] - .05);
  });
}
// The riding gawkers: four looks, NF pedal frames each (picked by distance ridden, so the feet never slide).
const NF = 6;
const RIDERS = [
  { style:'cruiser', col:'#5ac0b8', lean:.12, top:'#f2a0b0', pants:'#e8e0cc', shorts:true, skin:'#e0b08a', head:'sunhat', hat:'#e8d8a8', hair:'#8a5a2a', film:true, shoes:'#f2f2ec' },
  { style:'road', col:'#d8262a', lean:.62, top:'#1f6ad8', sleeve:'#f2f2ec', pants:'#141416', shorts:true, skin:'#c58c62', head:'helmet', hat:'#f2f2ec', shades:true, road:true, shoes:'#f2f2ec' },
  { style:'hybrid', col:'#3a3e44', lean:.3, top:'#6a8a5a', pants:'#4a4638', skin:'#8d5a3b', head:'cap', hat:'#c8322a', pack:'#2a3a5a', film:true },
  { style:'cruiser', col:'#e8c040', lean:.1, top:'#2a8ac8', pants:'#c8b88a', shorts:true, skin:'#d8a070', head:'bucket', hat:'#e8e0c8', shoes:'#6a4a2a' },
];
const riderGeo = (k, f) => reg(`gkRide${k}_${f}`, () => { const S = new Solid(), o = RIDERS[k], b = bicycle(S, o.style, o.col, f / NF * Math.PI * 2); rider(S, b, o); return S.geometry(); });
const parkedBike = (style, col) => reg(`gkBike_${style}${col}`, () => { const S = new Solid(); bicycle(S, style, col, 1.2); S.cyl('#2a2c30', .01, .01, [-.02, .29, .05], [-.16, .01, .2], 4); return S.geometry(); });

// ---------------------------------------------------------------- people on foot (downtown's figure kit)
const FIG = {
  phone:  { pose:'phone', hairStyle:'cap', cap:'#1c2c4a', pants:'#6a7a8a', shorts:true, skin:'#c58c62', extra:(S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); S.box('#3a6a9a', .064, .12, .004, p[0], p[1] + .07, p[2] - .038, -.35, 0, 0, 2); } },
  point:  { pose:'point', hairStyle:'sunhat', cap:'#e8d8a8', hair:'#6a4a2a', pants:'#e8e0cc', shorts:true, skin:'#e0b08a', glasses:true },
  selfie: { pose:'phone', hairStyle:'pony', hair:'#c89a5a', pants:'#2a2c30', skin:'#e8c09a', bag:'cross', bagCol:'#8a5a3a', extra:(S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .1, p[2] - .06, .3, 0, 0); } },
  fold:   { pose:'fold', hairStyle:'bald', pants:'#4a4638', skin:'#8d5a3b', build:1.12, bag:'pack', bagCol:'#2a3a5a', glasses:true },
  hips:   { pose:'hips', hairStyle:'curly', hair:'#1a1410', pants:'#3a4a6a', shorts:true, skin:'#6a4430' },
  helmet: { pose:'phone', hairStyle:'cap', cap:'#f2f2ec', pants:'#141416', shorts:true, skin:'#a8714a', glasses:true, extra:(S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); } },
};
const SHIRTS = ['#f2a0b0', '#3ad1ff', '#f2f2ec', '#ff8a1f', '#6a8a5a', '#d8262a', '#f4d03a', '#2a8ac8', '#b48ad8'];
const fig = k => figure('gk_' + k, FIG[k]);
// The one who backs into the road for the shot: a real mesh, walking backward (walkFrame), phone up in the right hand.
const STEP = ['#f4d03a', '#3ad1ff'];
function stepGeo(i, f){
  return reg(`gkStep${i}_${f}`, () => { const S = new Solid(), w = walkFrame(f, 8); person(S, { legs:w.legs, arms:[w.arms[0], [1, .12, 1.65]], ground:true, shirt:STEP[i], hairStyle:i ? 'cap' : 'long', cap:'#2a2c30', hair:'#3a2a1a', pants:i ? '#4a4638' : '#2a3a5a', shorts:!!i, skin:i ? '#8d5a3b' : '#e0b08a',
    extra:(S2, h) => { const p = h[1]; S2.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); S2.box('#3a6a9a', .064, .12, .004, p[0], p[1] + .07, p[2] - .038, -.35, 0, 0, 2); } }); return S.geometry(); });
}

// ---------------------------------------------------------------- textures
function textures(){
  if (!GEO.__gkTex){
    GEO.__gkTex = true;
    const m = new THREE.MeshLambertMaterial({ map:tex(64, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#f2f2ec'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(32, 6); g.lineTo(16, 28); g.lineTo(26, 28); g.lineTo(26, 48); g.lineTo(38, 48); g.lineTo(38, 28); g.lineTo(48, 28); g.closePath(); g.fill();   // arrow
      g.lineWidth = 4;
      for (const x of [17, 47]){ g.beginPath(); g.arc(x, 104, 11, 0, Math.PI * 2); g.stroke(); }                                                                     // bicyclist, side view
      g.beginPath(); g.moveTo(17, 104); g.lineTo(28, 88); g.lineTo(44, 88); g.lineTo(47, 104); g.moveTo(28, 88); g.lineTo(34, 104); g.lineTo(44, 88); g.moveTo(26, 84); g.lineTo(31, 84); g.moveTo(44, 88); g.lineTo(42, 80); g.lineTo(47, 80); g.stroke();
      g.beginPath(); g.moveTo(29, 84); g.lineTo(36, 68); g.lineTo(44, 80); g.moveTo(36, 68); g.lineTo(38, 82); g.lineTo(34, 100); g.stroke(); g.beginPath(); g.arc(37, 61, 5, 0, Math.PI * 2); g.fill();
    }), transparent:true, alphaTest:.4, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 });
    defMat('gkLane', m);
    defMat('paint', paintMat());
  }
  signMat('gkSignBike', 64, 96, (g, w, h) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141416'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#141416'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('BIKE', 32, 22); g.fillText('LANE', 32, 38);
    g.lineWidth = 3; for (const x of [20, 44]){ g.beginPath(); g.arc(x, 70, 9, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(20, 70); g.lineTo(30, 56); g.lineTo(44, 70); g.moveTo(30, 56); g.lineTo(40, 56); g.lineTo(32, 70); g.stroke(); g.beginPath(); g.arc(30, 50, 3, 0, Math.PI * 2); g.fill(); });
  signMat('gkSignUtil', 128, 128, (g, w, h) => { g.fillStyle = '#00000000'; g.clearRect(0, 0, w, h); g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 64); g.lineTo(64, 126); g.lineTo(2, 64); g.closePath(); g.fill(); g.strokeStyle = '#141416'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 9); g.lineTo(119, 64); g.lineTo(64, 119); g.lineTo(9, 64); g.closePath(); g.stroke();
    g.fillStyle = '#141416'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('UTILITY', 64, 52); g.fillText('WORK', 64, 70); g.fillText('AHEAD', 64, 88); });
  signMat('gkSignLow', 128, 128, (g, w, h) => { g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 64); g.lineTo(64, 126); g.lineTo(2, 64); g.closePath(); g.fill(); g.strokeStyle = '#141416'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 9); g.lineTo(119, 64); g.lineTo(64, 119); g.lineTo(9, 64); g.closePath(); g.stroke();
    g.fillStyle = '#141416'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.fillText('LOW', 64, 60); g.fillText('WIRES', 64, 80); });
  signMat('gkSignFlag', 128, 128, (g, w, h) => { g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 64); g.lineTo(64, 126); g.lineTo(2, 64); g.closePath(); g.fill(); g.strokeStyle = '#141416'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 9); g.lineTo(119, 64); g.lineTo(64, 119); g.lineTo(9, 64); g.closePath(); g.stroke();
    g.fillStyle = '#141416'; g.beginPath(); g.arc(64, 40, 8, 0, Math.PI * 2); g.fill(); g.fillRect(58, 50, 12, 30); g.fillRect(58, 80, 5, 22); g.fillRect(65, 80, 5, 22); g.save(); g.translate(70, 54); g.rotate(-.7); g.fillRect(0, 0, 26, 5); g.restore(); g.fillRect(84, 32, 4, 20); g.fillRect(78, 26, 16, 10); });
}

// ---------------------------------------------------------------- the build
export function buildAction(){
  const main = useRng(seeded(1214));
  RES = []; gawkers = []; steppers = []; riders = []; poles = []; puddles = []; crews = []; said = {};
  W.bike.userData.duck = 0;
  textures();
  const rh = W.rh, nopile = [];
  bikeLane(rh);
  for (let k = 0; k < RIDERS.length; k++) for (let f = 0; f < NF; f++) riderGeo(k, f);
  for (let i = 0; i < 2; i++) for (let f = 0; f < 8; f++) stepGeo(i, f);
  for (const [m, kind, opt] of PLAN){
    const s = sAt(m);
    if (kind === 'gawk'){ RES.push([s - 22, s + 14]); nopile.push([s - 8, s + 8, 1]); gawkGroup(s, opt, rh); }
    else if (kind === 'ride'){ RES.push([s - 85, s + 30]); rideGroup(s, opt, rh); }
    else if (kind === 'crew'){ RES.push([s - 110, s + 40]); nopile.push([s - 26, s + 14, 1]); lineCrew(s, rh); }
    else if (kind === 'pole'){ RES.push([s - 40, s + 40]); nopile.push([s - 10, s + 10, 1]); leaningPole(s, rh); }
    else if (kind === 'puddle'){ RES.push([s - 16, s + 10 + opt * 7]); puddleRun(s, opt, rh); }
  }
  W.sv.act = PLAN.map(([m, t]) => ({ t, s:sAt(m) }));   // test hook (scripts/scenicaction.mjs)
  useRng(main);
  return nopile;
}

// The bike lane: one continuous line strip (no overlapping pieces to flicker), symbols every 60 m, a sign now and then.
function bikeLane(rh){
  const x = rh - BL, len = W.T.len, gaps = [[sAt(5.15) - 12, sAt(5.15) + 12], [sAt(6.07) - 12, sAt(6.07) + 12]], off = s => gaps.some(([g0, g1]) => s > g0 - 4 && s < g1 + 4);
  for (const [m0, m1] of BIKE){
    const a = sAt(m0), b = Math.min(len - 6, sAt(m1));
    let s0 = a; for (const [g0, g1] of gaps){ if (g1 < a || g0 > b) continue; strip(s0, g0, x - .06, x + .06, .014, '#e2e2da'); s0 = g1; } strip(s0, b, x - .06, x + .06, .014, '#e2e2da');
    for (let s = a + 12; s < b; s += 60){ if (off(s)) continue; fr(s, x + BL / 2 - .15); P('plane', 'gkLane', 0, .018, 0, .9, 1, 1.8); }
    for (let s = a + 4; s < b; s += 240){ if (off(s) || off(s + 6)) continue; fr(s, rh + 1.5); P('cyl', '#9a9aa2', 0, 1.1, 0, .04, 2.2, .04); P('box', 'gkSignBike', 0, 2.05, 0, .62, .92, .03); }
  }
}

// Stopped gawkers: bikes against the shoulder or dropped in the lane, people facing the bay with phones up, pointing,
// posing; and maybe one who backs out into the road for the shot.
function gawkGroup(s, n, rh){
  const lane = rh - BL / 2, kinds = ['phone', 'point', 'selfie', 'fold', 'hips', 'helmet'], used = [];
  for (let i = 0; i < n; i++){
    let k; do k = pickA(kinds); while (used.includes(k) && used.length < kinds.length); used.push(k);
    const z = (i - (n - 1) / 2) * rr(1.3, 1.9) + rr(-.3, .3), x = i % 2 ? rh + rr(.3, .9) : lane + rr(-.25, .3);
    fr(s + z, x, 0, k === 'selfie' ? Math.PI / 2 + rr(-.3, .3) : -Math.PI / 2 + rr(-.45, .45)); P(fig(k), 'cloth' + pickA(SHIRTS), 0, 0, 0, 1, 1, 1);
  }
  // their bikes: on kickstands on the shoulder, one maybe dropped flat in the lane
  const nb = Math.max(1, n - 1);
  for (let i = 0; i < nb; i++){
    const st = pickA(['cruiser', 'road', 'hybrid']), col = pickA(['#5ac0b8', '#d8262a', '#3a3e44', '#e8c040', '#f2f2ec', '#2a6ad8']), z = (i - (nb - 1) / 2) * 2.1 + rr(-.3, .3);
    if (i === 0 && rng() < .55){ fr(s + z + 1.2, lane + .1, 0, rr(-.4, .4)); P(parkedBike(st, col), 'paint', 0, .3, 0, 1, 1, 1, 0, 0, Math.PI / 2 - .04); }
    else { fr(s + z, rh + rr(.5, .9), 0, rr(-.25, .25)); P(parkedBike(st, col), 'paint', 0, 0, 0, 1, 1, 1, 0, 0, .14); }
  }
  W.haz.push({ t:'gawk', s, x:lane, w:BL - .1, d:n * 1.7 + 1.2, say:pickA([['STORM GAWKER!', 'THE BAY WILL STILL BE THERE.'], ['STORM GAWKERS!', 'THEY GOT THE SHOT. YOU GOT A FLAT.'], ['BIKE LANE PHOTO SHOOT!', 'GO AROUND THE GAWKERS.']]) });
  gawkers.push({ s });
  if (n >= 3 || rng() < .5){   // the one who steps back into the road
    const i = steppers.length % 2, m = new THREE.Mesh(GEO[stepGeo(i, 0)], clothMat()); m.castShadow = true; W.LG.add(m);
    const z = s - n * .9 - 1.6, h = { t:'gawk', s:z, x:lane, w:.6, d:.6, say:['STEPPED BACK FOR THE SHOT!', 'NOBODY LOOKS BEHIND THEM.'] }; W.haz.push(h);
    steppers.push({ s:z, x0:lane, x1:rh - BL - 1.05, x:lane, m, i, h, walked:0 });
  }
}

// Riding gawkers. Each meets the rider at s (the rider's s when they come level): rider-relative, so it is always fair.
const F = .32;   // their speed as a share of the rider's (a gawker's pace: about 4 m/s at cruise)
function rideGroup(s, kind, rh){
  // a pair: one in the lane, the filmer riding beside on the outside; alone: a filmer in the lane
  const lane = rh - BL / 2, two = rng() < .5 ? [1, 0] : [3, 2], list = kind === 'pair' ? [[0, lane + .05, two[0]], [-1.4, lane - 1.05, two[1]]] : [[0, lane, pickA([0, 2])]];
  list.forEach(([dz, x, k]) => {
    const m = new THREE.Mesh(GEO[riderGeo(k, 0)], paintMat()); m.castShadow = true; W.LG.add(m);
    const h = { t:'ride', s, x, w:.62, d:1.75, say:pickA([['CYCLIST!', 'PASS WIDE ON THE LEFT.'], ['STORM GAWKER ON A BIKE!', 'FILMING THE BAY, NOT THE ROAD.']]) }; W.haz.push(h);
    riders.push({ sm:s + dz, x0:x, x, k, m, h, drift:RIDERS[k].film ? 1 : 0, ph:rr(0, 6) });
  });
}

// A line crew: the snapped pole on the ground, a new pole up beside the lane, the bucket truck parked in the lane with its
// lineman at the crossarm, the reel trailer behind it, two hands on the ground, a cone taper and a flagger out in front.
function lineCrew(s, rh){
  const tx = rh - 1.15, E = edge(rh);
  fr(s, tx); P(reg('gkUtilUp', () => utilTruckGeo(1)), 'paint', 0, 0, 0, 1, 1, 1);
  P('box', '#ffd23a', -.95, .12, 2.5, .3, .22, .2); P('box', '#ffd23a', -.95, .12, 1.35, .3, .22, .2);   // chocks
  // the new pole on the shoulder, crossarm, insulators, a fresh transformer
  const px = tx + 2.05, pz = 3.2, top = 9.2;
  fr(s, px); P('taper', '#7a6448', 0, top / 2, pz, .16, top, .16);
  P('box', '#6a543a', 0, top - .55, pz, 2.4, .12, .12); for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, top - .38, pz, .05, .2, .05);
  P('cyl', '#9aa0a6', -.36, top - 2.1, pz, .28, .9, .28); P('box', '#2a2c30', -.36, top - 1.55, pz, .06, .2, .06);
  P('cyl', '#5a4630', 0, .08, pz, .42, .16, .42);   // fresh dirt round the base
  const tops = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, top - .25, pz).applyMatrix4(FR));
  // the old pole, snapped at the base and dragged off onto the grass, its crossarm still on
  fr(s + 6, E.walk1 + 1.6, 0, .18); P('taper', '#5e4e3a', 0, .2, 0, .17, 8.6, .17, Math.PI / 2, 0, 0); P('box', '#4e4030', 0, .22, -4, 2.2, .12, .12, 0, 0, 0);
  for (let i = 0; i < 5; i++) P('cone', '#c8a165', rr(-.1, .1), .2, 4.3 + rr(0, .2), .05, rr(.25, .5), .05, -Math.PI / 2 + rr(-.4, .4), 0, 0);
  fr(s + pz + .6, px + .3); P('cyl', '#5e4e3a', 0, .35, 0, .19, .7, .19); for (let i = 0; i < 6; i++) P('cone', '#c8a165', rr(-.12, .12), .75, rr(-.12, .12), .05, rr(.2, .45), .05);
  // the line: along the right side to a pole up the road, or across to the run on the left
  fr(s + 30, px); P('taper', '#6a5a46', 0, top / 2, 0, .17, top, .17); P('box', '#5e4e3a', 0, top - .55, 0, 2.4, .12, .12); for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, top - .38, 0, .05, .2, .05);
  const fw = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, top - .25, 0).applyMatrix4(FR));
  for (let k = 0; k < 3; k++) wire(tops[k], fw[k], k === 1 ? .9 : .6, .02);
  // slack wire from the reel, coiled on the shoulder
  fr(s + 9.5, tx); P(reg('gkReel', reelGeo), 'paint', 0, 0, 0, 1, 1, 1);
  const rt = new THREE.Vector3(0, 1.35, 0).applyMatrix4(FR); wire(rt, tops[2], 2.2, .018);
  // ground hands: one feeding the line up, one watching the bucket
  fr(s + 4.2, px - .9, 0, -.7); P(reg('gkWkReach', () => workerGeo('reach', '#f4f4ee')), 'paint', 0, 0, 0, 1, 1, 1);
  fr(s - 1.2, px + .2, 0, Math.PI + .4); P(reg('gkWkStand', () => workerGeo('stand', '#ffd23a')), 'paint', 0, 0, 0, 1, 1, 1);
  // cone taper from the curb out round the truck, a cone each side behind, the signs up the road
  for (let i = 0; i < 7; i++){ fr(s - 20 + i * 2.6, rh - .35 - Math.min(1, i / 5) * 2.1); P(reg('gkCone', coneGeoK), 'paint', 0, 0, 0, 1, 1, 1); }
  for (const z of [5, 9, 13]){ fr(s + z, rh - 2.55); P(GEO.gkCone ? 'gkCone' : reg('gkCone', coneGeoK), 'paint', 0, 0, 0, 1, 1, 1); }
  fr(s - 46, rh + 1.3); P('cyl', '#9a9aa2', 0, .9, 0, .04, 1.8, .04); P('box', 'gkSignUtil', 0, 1.75, 0, 1, 1, .03, 0, 0, 0);
  fr(s - 34, rh + 1.3); P('cyl', '#9a9aa2', 0, .9, 0, .04, 1.8, .04); P('box', 'gkSignFlag', 0, 1.75, 0, 1, 1, .03, 0, 0, 0);
  // the flagger (game/update.js: always SLOW, waves you on, never a penalty)
  const fm = makeFlagger(makeJogger(), textSprite('STOP', '#ff4040'), textSprite('SLOW', '#ffb020')); W.LG.add(fm); place(fm, s - 24, rh - .7);
  const fh = { t:'flagger', s:s - 24, x:0, w:2 * rh, d:.8, ph:rr(0, 8), mesh:fm }; W.haz.push(fh);
  // one hazard for the coned-off lane: the cones, the truck, the trailer
  const x0 = rh - 2.55; W.haz.push({ t:'truck', s:s - 3, x:(x0 + rh) / 2, w:rh - x0, d:28, say:['LINE CREW WORKING.', 'GO AROUND THE CONES.'] });
  crews.push({ s, fh });
}
const coneGeoK = () => { const S = new Solid(); S.box('#141416', .4, .035, .4, 0, .018, 0); S.stack([[.035, .15, .15], [.24, .108, .108], [.32, .092, .092], [.42, .072, .072], [.49, .058, .058], [.7, .022, .022]], ['#ff6a14', '#f6f6f0', '#ff6a14', '#f6f6f0', '#ff6a14'], 8); return S.geometry(); };
// Cable reel trailer: drum of black conductor on a two-wheel stand, tongue toward -z.
function reelGeo(){
  const S = new Solid(), Y = '#e8b020';
  for (const sx of [-1, 1]){ S.wheel(sx * .95, .3, .38, .22, sx, '#3a3c42', 10, 0); S.box(Y, .1, 1.1, .12, sx * .7, .9, .3, 0, 0, 0, 1); }
  S.box(Y, 1.5, .1, .14, 0, .42, .3, 0, 0, 0, 1); S.box(Y, .1, .1, 2.2, 0, .42, -.8, 0, 0, 0, 1); S.cyl('#2a2c30', .07, .07, [0, .35, -1.9], [0, .35, -2.05], 6);
  S.cyl('#8a6a42', .78, .78, [-.62, 1.35, .3], [-.56, 1.35, .3], 16); S.cyl('#8a6a42', .78, .78, [.56, 1.35, .3], [.62, 1.35, .3], 16); S.cyl('#1a1a1c', .6, .6, [-.56, 1.35, .3], [.56, 1.35, .3], 16);
  for (const sx of [-1, 1]) S.box('#ff2a22', .12, .08, .04, sx * .6, .55, .92, 0, 0, 0, 2);
  return S.geometry();
}
// A wire between two world points, sagging, drawn in world space.
function wire(a, b, sag, r){ FR.identity(); let p0 = a; for (let i = 1; i <= 6; i++){ const t = i / 6, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; seg('#1b1b1b', p0.x, p0.y, p0.z, p.x, p.y, p.z, r, r, 'cyl5'); p0 = p; } }

// A pole pushed over across the lane, held up by its own wires. Its base is past the shoulder on the right; it leans
// left at TH from vertical, so it is only low near the curb: the rider passes under it toward the center line.
const TH = 1.218, PL = 9.4, PX = 2.9;    // lean (rad), length, base: meters past the road edge
export const POLE_CLEAR = 2.2;           // left of this x (track meters) the pole is high enough to duck under
function leaningPole(s, rh){
  const xb = rh + PX, sn = Math.sin(TH), cs = Math.cos(TH);
  fr(s, xb);
  P('taper', '#6a5a46', -sn * PL / 2, cs * PL / 2, 0, .2, PL, .2, 0, 0, TH);
  // red rags the city tied on so it shows from up the road, and a wrap of caution tape
  for (const k of [3.2, 5.4, 7.6]){ const x = -sn * k, y = cs * k; P('box', '#e8262a', x, y - .32, 0, .05, .55, .42, 0, 0, .06); P('box', '#c81e22', x + .03, y - .5, .06, .05, .3, .3, .2, .3, .1); }
  for (const k of [4.3, 6.5]) P('cyl', '#ffd23a', -sn * k, cs * k, 0, .215, .12, .215, 0, 0, TH);
  // root ball torn up on the far side, cracked soil
  P('ico', '#5a4630', .5, .12, 0, .9, .35, .8); for (let i = 0; i < 4; i++) P('box', '#6b5135', rr(.2, .9), .2, rr(-.5, .5), .5, .12, .1, 0, rr(0, 3), .4);
  // crossarm near the top, square to the pole, insulators, a transformer hanging off it
  const A = [-sn * (PL - .7), cs * (PL - .7)], d = [-sn, cs], c = [cs, sn];
  P('box', '#5e4e3a', A[0], A[1], 0, .12, .12, 2.4, 0, 0, TH);
  const ins = [-1.05, 0, 1.05].map(k => [A[0] + d[0] * .16, A[1] + d[1] * .16, k]);
  for (const [x, y, z] of ins) P('cyl', '#cfd6d8', x, y, z, .05, .2, .05, 0, 0, TH);
  P('cyl', '#9aa0a6', .9, .3, 1.6, .3, .9, .3, Math.PI / 2, .5, 0); P('cyl', '#1a1a1a', .5, .015, 1.3, .9, .01, .7);   // its transformer tore off and lies by the base, leaking oil
  // red tag and caution tape the city tied on
  const tops = ins.map(([x, y, z]) => new THREE.Vector3(x + d[0] * .1, y + d[1] * .1, z).applyMatrix4(FR));
  // the poles either side, still standing, the wires pulled down into a V to the leaning one
  for (const dz of [-27, 27]){
    fr(s + dz, xb); P('taper', '#6a5a46', 0, 5, 0, .17, 10, .17, 0, 0, dz > 0 ? .04 : -.04); P('box', '#5e4e3a', 0, 9.4, 0, .12, .12, 2.4);
    for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', 0, 9.55, k, .05, .18, .05);
    const far = [-1.05, 0, 1.05].map(k => new THREE.Vector3(0, 9.62, k).applyMatrix4(FR));
    for (let k = 0; k < 3; k++) wire(far[k], tops[k], .25, .02);
  }
  // cones the city dropped at the curb, a sign under it
  for (const z of [-3.2, 0, 3.2]){ fr(s + z, rh - .4); P(reg('gkCone', coneGeoK), 'paint', 0, 0, 0, 1, 1, 1); }
  fr(s - 14, rh + 1.3); P('cyl', '#9a9aa2', 0, .9, 0, .04, 1.8, .04); P('box', 'gkSignLow', 0, 1.75, 0, 1, 1, .03);
  // the low part, for collisions: from the edge of the road in to POLE_CLEAR
  const w = rh - POLE_CLEAR; W.haz.push({ t:'pole', s, x:POLE_CLEAR + w / 2, w, d:.5, say:['LEANING POLE!', 'DUCK UNDER IT NEAR THE CENTER LINE.'] });
  poles.push({ s, passed:false });
}

// Rain puddles: irregular blobs (one mesh per surface, a dark wet rim under the water), each a slow zone.
function puddleRun(s, n, rh){
  for (let i = 0; i < n; i++){
    const w = rr(2.2, 3.6), d = rr(2.2, 3.4), x = i % 2 ? rr(-1.2, .6) : rr(1.2, rh - w / 2 - .2), z = s + i * rr(6, 9);
    blob(z, x, w / 2 + .25, d / 2 + .3, .012, SPECIAL.wetRim || (SPECIAL.wetRim = new THREE.MeshLambertMaterial({ color:'#2b2d33' })));
    blob(z, x, w / 2, d / 2, .024, SPECIAL.rainPud || (SPECIAL.rainPud = new THREE.MeshLambertMaterial({ color:'#7f98ac', emissive:'#1e2c38' })));   // grey sky in the water
    for (let k = 0; k < 3; k++){ fr(z + rr(-d / 3, d / 3), x + rr(-w / 3, w / 3)); P('box', pickA(['#5a6238', '#6e5e40', '#8a7448']), 0, .03, 0, rr(.2, .35), .01, rr(.15, .3), 0, rr(0, 3), 0); }
    const h = { t:'puddle', s:z, x, w, d, slow:true }; W.haz.push(h); puddles.push({ h, hit:false });
  }
}
function blob(s, x, a, b, y, mat){
  const n = 16, pos = [], r = []; for (let i = 0; i < n; i++) r.push(rr(.78, 1.05));
  const c = worldAt(s, x, y, new THREE.Vector3());
  for (let i = 0; i < n; i++){
    const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, p = (t, k) => worldAt(s - Math.sin(t) * b * r[k], x + Math.cos(t) * a * r[k], y, new THREE.Vector3());
    const p0 = p(t0, i), p1 = p(t1, (i + 1) % n), up = (p1.x - c.x) * (p0.z - c.z) - (p1.z - c.z) * (p0.x - c.x) < 0;   // keep every triangle facing up
    if (up) pos.push(c.x, c.y, c.z, p1.x, p1.y, p1.z, p0.x, p0.y, p0.z); else pos.push(c.x, c.y, c.z, p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  ground(g, mat);
}

// ---------------------------------------------------------------- every frame
const drops = { mesh:null, list:[] }, rings = [];
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function fx(){
  if (drops.mesh && drops.mesh.parent === W.LG) return;
  drops.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0), new THREE.MeshLambertMaterial({ color:'#d8e6ee', emissive:'#2a3a48' }), 220);
  drops.mesh.count = 0; drops.mesh.frustumCulled = false; drops.mesh.userData.noShadow = true; W.LG.add(drops.mesh); drops.list = [];
  rings.length = 0;
  for (let i = 0; i < 4; i++){ const m = new THREE.Mesh(new THREE.RingGeometry(.32, .42, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:'#e8f2f8', transparent:true, opacity:0, depthWrite:false })); m.visible = false; m.userData.noShadow = true; W.LG.add(m); rings.push({ m, t:9 }); }
}
const mr = (a, b) => a + Math.random() * (b - a);   // visual noise only: the street's random stream is not touched in play
function splash(h){
  fx();
  at(G.ps); const fwd = _v.copy(tf), v = G.pv;
  for (const [dz, n] of [[-.5, 26], [.5, 34]]){
    const base = worldAt(G.ps - dz, G.px, .06, new THREE.Vector3());
    for (let i = 0; i < n && drops.list.length < 220; i++){
      const sd = i % 2 ? 1 : -1, side = mr(1.2, 3.4) * sd;
      drops.list.push({ p:base.clone().addScaledVector(tr, sd * .05), v:new THREE.Vector3().addScaledVector(tr, side).addScaledVector(fwd, v * mr(.15, .5)).setY(mr(1.4, 3.6)), t:0, life:mr(.45, .8), sc:mr(.6, 1.4) });
    }
  }
  const r = rings.find(o => o.t > .8) || rings[0]; r.t = 0; worldAt(G.ps, G.px, .03, r.m.position); r.m.visible = true;
  noise(.32, .13, 2600); noise(.5, .07, 700); tone(220, .12, 'sine', 120, .02);
  pop('SPLASH!', '#8fd0ff', G.ps, G.px, 1.6);
  if (!said.puddle){ said.puddle = true; showBanner(['RAIN PUDDLES.', 'THEY SLOW YOU DOWN. STEER AROUND.'], '#8fd0ff', 2.4); }
}
export function tickAction(dt){
  const play = G.st === 'play', ps = G.ps, rh = W.rh;
  // riders: placed from the rider's own position, pedaling by distance
  for (const r of riders){
    const s = r.sm + (ps - r.sm) * F, near = ps - r.sm;   // near: rider's distance past the meeting point (negative before it)
    let tx = r.x0; if (r.drift && near > -26 && near < 4) tx = r.x0 - 1.25 * Math.sin(Math.min(1, (near + 26) / 14) * Math.PI / 2);
    r.x += (tx - r.x) * Math.min(1, 2.2 * dt);
    const wob = Math.sin(G.time * 2.3 + r.ph) * (r.drift ? .09 : .03), x = r.x + wob;
    const f = ((Math.floor((s - r.sm) / 1.9 * NF) % NF) + NF) % NF; r.m.geometry = GEO[riderGeo(r.k, f)];
    place(r.m, s, x, 0, Math.cos(G.time * 2.3 + r.ph) * (r.drift ? -.05 : -.015)); r.m.rotation.z = -wob * .25;
    r.m.visible = s > ps - 60 && s < ps + 170; r.h.s = s; r.h.x = x;
    if (play && !said.ride && s - ps < 40 && s > ps){ said.ride = true; showBanner(['STORM GAWKERS ON BIKES.', 'PASS THEM WIDE ON THE LEFT.'], '#ffd23a', 2.4); }
  }
  // the one who backs out into the road for the photo
  for (const t of steppers){
    const gap = t.s - ps; let tx = t.x0; if (gap < 30 && gap > -6) tx = t.x1;
    const was = t.x; t.x += Math.sign(tx - t.x) * Math.min(Math.abs(tx - t.x), .85 * dt); t.walked += Math.abs(t.x - was);
    const f = ((Math.floor(-t.walked / WALK * 8) % 8) + 8) % 8; t.m.geometry = GEO[stepGeo(t.i, f)];
    place(t.m, t.s, t.x, 0, -Math.PI / 2); t.h.x = t.x; t.m.visible = Math.abs(gap) < 320;
    if (play && !said.gawk && gap < 42 && gap > 0){ said.gawk = true; showBanner(['STORM GAWKERS IN THE BIKE LANE.', 'EVERYONE WANTS THE BAY IN THE SHOT.'], '#ffd23a', 2.6); }
  }
  if (play && !said.gawk) for (const g of gawkers) if (g.s - ps < 42 && g.s > ps){ said.gawk = true; showBanner(['STORM GAWKERS IN THE BIKE LANE.', 'EVERYONE WANTS THE BAY IN THE SHOT.'], '#ffd23a', 2.6); }
  // line crews: their own line on the flagger's banner (update.js shows the stock one when warned is unset)
  for (const c of crews) if (play && !c.fh.warned && c.fh.s - ps < 34 && c.fh.s > ps){ c.fh.warned = true; showBanner(['LINE CREW RESTRINGING THE POWER.', 'THE FLAGGER WAVES YOU ON. KEEP LEFT.'], '#ffb020', 2.8); }
  // leaning poles: warn, duck under, pay a clean pass
  let duck = 0;
  for (const p of poles){
    const gap = p.s - ps;
    if (gap < 7 && gap > -1.5 && G.px < POLE_CLEAR + .8) duck = 1;
    if (play && !said.pole && gap < 40 && gap > 0){ said.pole = true; showBanner(['LEANING POLE OVER THE LANE!', 'DUCK UNDER IT NEAR THE CENTER LINE.'], '#ffd23a', 2.8); }
    if (play && !p.passed && gap < -.6){ p.passed = true; if (G.inv <= 0 && G.px < POLE_CLEAR + .35 && !G.explore){ G.score += 50; pop('DUCKED! +50', '#7dff8a', ps, G.px, 2.1); tone(660, .08, 'triangle', 990, .04); } }
  }
  W.bike.userData.duck = duck;
  // puddles: a splash the moment a wheel goes in
  for (const q of puddles){ const h = q.h, inn = Math.abs(h.s - ps) < h.d / 2 + .4 && Math.abs(h.x - G.px) < h.w / 2 + .2; if (play && inn && !q.hit) splash(h); q.hit = inn; }
  // spray and rings
  if (drops.mesh && drops.list.length){
    let n = 0; const L = drops.list;
    for (let i = L.length - 1; i >= 0; i--){ const d = L[i]; d.t += dt; if (d.t > d.life){ L.splice(i, 1); continue; } d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); const k = d.sc * (1 - d.t / d.life * .5); _m.compose(d.p, _q, _s.set(k, k * 1.4, k)); drops.mesh.setMatrixAt(n++, _m); }
    drops.mesh.count = n; drops.mesh.instanceMatrix.needsUpdate = true;
  } else if (drops.mesh) drops.mesh.count = 0;
  for (const r of rings){ if (r.t > .8){ r.m.visible = false; continue; } r.t += dt; const k = 1 + r.t * 4.5; r.m.scale.set(k, 1, k); r.m.material.opacity = .55 * (1 - r.t / .8); }
}
