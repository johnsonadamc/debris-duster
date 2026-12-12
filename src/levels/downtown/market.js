// The Saturday market on the boulevard, Wright St to Garden St (Adam: "Palafox Market booths in the median spilling
// into the road"), and the street preachers on the corners at Garden St (Adam: two groups, signs generic and softer).
// Rows of pop-up tents under the median's oaks with tables of produce, plants, honey, art and T-shirts, vendors and
// shoppers; then what spilled into the rider's lanes: tents, crates, a T-shirt rack, flower buckets, a stroller, a
// knot of people talking, and three that move: a car backing out of an angled stall, a shopper crossing with her eyes
// on her phone, a man walking his dog across. A mover's place is a function of how far the rider is from it (like the
// train on Jackson St), so it is always where the rider first saw it heading, whatever the speed: dodgeable, never a
// matter of braking. Nothing here is scored except crashing.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr } from '../12th-avenue/kit.js';
import { at, tp, tf, tr, yawOf, place } from '../../world/track.js';
import { carGeo, paintMat } from '../../world/models.js';
import { makeDog } from '../../entities/props.js';
import { showBanner } from '../../ui/hud.js';
import { tone } from '../../audio.js';
import { sAt } from './route.js';
import { RH } from './street.js';
import { board, SLOTS, PARKED } from './streets.js';
import { MEDTREES, BLVD } from './layout.js';
import { figure, figGeo, Mob, STRIDE, cup, phone } from './people.js';

const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const SKIN = ['#e8c0a0', '#c89070', '#a06a48', '#6a4430', '#d8a888', '#8a5a3a'];
const SHIRT = ['#2a6a9a', '#c83a3a', '#e8e4d8', '#3a7a4a', '#d8a020', '#7a4a8a', '#e87a3a', '#2a2a30', '#5ab0c8', '#f2f0ea', '#9a2a4a', '#4a6a2a'];
const CANOPY = ['#f4f4f0', '#f4f4f0', '#f4f4f0', '#2a5aa0', '#3a8a4a', '#c83a32', '#f4f4f0', '#e8c840'];

// ---------------------------------------------------------------- looks
// Static shoppers and vendors (one instanced shape per look, the shirt takes the color).
function looks(){
  const L = [];
  L.push(figure('dtM1', {lo:1, skin:'#c89070', hair:'#2a1e16', pose:'hold', extra:(S, h) => { S.box('#e8dcc0', .3, .34, .14, h[1][0], h[1][1] - .2, h[1][2]); }}));   // a paper bag of vegetables
  L.push(figure('dtM2', {lo:1, skin:'#e8c0a0', hair:'#8a5a2a', hairStyle:'long', pants:'#3a3a48', pose:'phone', extra:phone}));
  L.push(figure('dtM3', {lo:1, skin:'#6a4430', hairStyle:'cap', cap:'#c83a3a', pants:'#4a4a4a', pose:'stand', extra:cup}));
  L.push(figure('dtM4', {lo:1, skin:'#d8a888', hair:'#d8c090', hairStyle:'bun', skirt:'#3a5a7a', pose:'hips'}));
  L.push(figure('dtM5', {lo:1, skin:'#a06a48', hair:'#1a1410', pants:'#c8b896', pose:'point'}));
  L.push(figure('dtM6', {lo:1, skin:'#e8c0a0', hairStyle:'bald', pants:'#2c3a52', pose:'arms', build:1.15}));
  return L;
}
let LOOK = [];
const shopper = (x, z, ry, sc = 1) => P(pickA(LOOK), 'cloth' + pickA(SHIRT), x, 0, z, sc, sc, sc, 0, ry, 0);

// A pop-up tent in the current frame: four legs, the canopy, its valance; a table across the front (+x) with goods, the
// vendor behind it. kind: what the table holds.
function tent(col, kind, o = {}){
  const w = o.w || 3, h = 2.6;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P('box', '#cfd2d4', a * (w / 2 - .04), h / 2, b * (w / 2 - .04), .045, h, .045);
  P('cone4', col, 0, h + .3, 0, w / 1.414 * 1.03, .6, w / 1.414 * 1.03);
  for (const [a, b, sx, sz] of [[w / 2, 0, .02, w], [-w / 2, 0, .02, w], [0, w / 2, w, .02], [0, -w / 2, w, .02]]) P('box', col, a, h - .08, b, sx, .2, sz);
  if (o.banner) P('box', board('mkt' + o.banner, o.banner, col === '#f4f4f0' ? '#2a5a3a' : '#f4f4f0', col === '#f4f4f0' ? '#f4f4f0' : '#2a2a2a', 'bold 22px Georgia, serif'), w / 2 + .015, h - .08, 0, .01, .18, w * .8);
  table(w * .38, 0, w * .82, kind);
  if (o.vendor !== false) shopper(-.5, rr(-.6, .6), -Math.PI / 2);
}
// A table with a cloth to the ground and its goods on top, long side along z, at x.
function table(x, z, len, kind){
  P('box', pickA(['#f2f0ea', '#2a4a7a', '#7a2a2a', '#e8dcc0', '#3a6a3a']), x, .37, z, .72, .74, len);
  const top = .76, n = Math.max(3, Math.round(len / .62));
  for (let i = 0; i < n; i++){
    const zz = z - len / 2 + (i + .5) * len / n;
    if (kind === 'produce'){ P('box', '#a8844e', x, top + .07, zz, .36, .14, .34); P('ico', pickA(['#c82a22', '#e87a1a', '#3a8a2a', '#e8c020', '#6a2a6a', '#2a6a2a']), x, top + .17, zz, .15, .09, .14); }
    else if (kind === 'honey'){ for (const dx of [-.12, .12]) P('cyl', '#d89a1a', x + dx, top + .08, zz, .05, .16, .05); }
    else if (kind === 'plants'){ P('cyl', '#9a5a3a', x, top + .1, zz, .12, .2, .12); P('blob', pickA(['#3a6a2a', '#4a7a32', '#5a8a3a']), x, top + .3, zz, .18, .18, .18); }
    else if (kind === 'art'){ P('box', pickA(['#2a6a9a', '#c8602a', '#e8d8a8', '#3a8a6a', '#a83a5a']), x - .2, top + .35, zz, .04, .5, .36, 0, 0, .25); }
    else if (kind === 'bread'){ P('sph', pickA(['#c8904a', '#a8703a', '#d8a860']), x, top + .06, zz, .13, .07, .1); }
    else { P('box', pickA(SHIRT), x, top + .04, zz, .32, .08, .3); }
  }
}

// ---------------------------------------------------------------- the spill in the street
// [stop, x, kind]: what the rider has to steer round, laid out so there is always a way through.
const SPILL = [
  [38.6, -2.9, 'tent'], [39.9, 0, 'car'], [43.7, -1.2, 'crates'], [45.1, .8, 'walker'], [46.7, -3.0, 'tent'], [46.9, -.9, 'aboard'],
  [48.5, 1.7, 'stroller'], [50.2, -.4, 'dog'], [52.7, -2.9, 'tent'], [54.3, -.7, 'rack'], [56.1, 1.5, 'flowers'], [58.1, -2.8, 'tent'], [58.3, -.5, 'crates'], [60.5, .8, 'talkers'],
];
const SAY = {
  tent:['MARKET TENT!', 'THE MARKET SPILLED INTO THE STREET.'], crates:['PRODUCE CRATES!', 'TOMATOES EVERYWHERE.'], aboard:['SANDWICH BOARD!', 'FRESH EGGS, IT SAID.'],
  stroller:['STROLLER!', 'MOM GAVE YOU A LOOK.'], rack:['T-SHIRT RACK!', 'NOW YOU ARE WEARING ONE.'], flowers:['FLOWER BUCKETS!', 'THAT WAS SOMEBODY\'S CENTERPIECE.'],
  talkers:['NEIGHBORS CATCHING UP!', 'THEY DID NOT MOVE.'], car:['BACKING OUT!', 'NOBODY CHECKS THE MIRRORS.'], walker:['SHOPPER ON HER PHONE!', 'EYES UP, BOTH OF YOU.'], dog:['DOG WALKER!', 'THE DOG JUST WANTED TO SAY HI.'],
};
let MOVERS = [], mob = null, told = 0;   // MOVERS: {s, f(d)} with d the rider's distance to s
const hz = (t, s, x, w, d) => { const h = {t:'market', s, x, w, d, say:SAY[t]}; W.haz.push(h); return h; };

export function buildMarket(){
  MOVERS = []; told = 0; LOOK = looks(); mob = new Mob(mobShapes(), 4, W.LG);
  const s0 = sAt(BLVD.k0 + 1), s1 = sAt(BLVD.k1 - 1.4), gregory = sAt(42.2), med0 = BLVD.medX0, med1 = BLVD.medX1;
  const clearOfTrees = (s, x, r = 2.1) => !MEDTREES.some(([ts, tx]) => Math.abs(ts - s) < r && Math.abs(tx - x) < r);
  // the median's tents: a row facing the rider's road, a row facing the far roadway, shoppers in the aisle between
  for (let s = s0; s < s1; s += rr(3.3, 4.2)){
    if (Math.abs(s - gregory) < 9) continue;
    for (const [x, face, p] of [[-(med0 + 2.1), 0, .85], [-(med1 - 2.1), Math.PI, .75]]){
      if (rng() > p || !clearOfTrees(s, x)) continue;
      fr(s, x, .12, face); tent(pickA(CANOPY), pickA(['produce', 'produce', 'honey', 'plants', 'art', 'bread', 'shirts']), {banner:rng() < .25 ? pickA(['FARM FRESH', 'LOCAL HONEY', 'ART', 'PLANTS', 'BAKERY']) : null});
    }
    if (rng() < .8){ fr(s + rr(-1, 1), -rr(med0 + 4.5, med1 - 4.5), .12); shopper(0, 0, rr(-3, 3)); }
    if (rng() < .45){ fr(s + rr(-1.5, 1.5), -rr(med0 + 4.5, med1 - 4.5), .12); shopper(0, 0, rr(-3, 3)); }
    if (rng() < .35){ fr(s + rr(-1.5, 1.5), -(med0 + rr(.3, 1.2)), .14); shopper(0, 0, rr(-3, 3)); }           // on the median's walk
  }
  // shoppers on the right-hand walk too, with bags
  for (let s = s0; s < s1; s += rr(5, 9)){ if (Math.abs(s - gregory) < 8) continue; const x = s < sAt(45.2) ? RH + 5.9 + rr(.6, 2.6) : RH + 2.1 + rr(.6, 5.5); fr(s, x, .14); shopper(0, 0, rng() < .5 ? 0 : Math.PI); }

  // the spill
  for (const [k, x, t] of SPILL){
    const s = sAt(k);
    if (t === 'tent'){ fr(s, x, 0); tent(pickA(CANOPY), pickA(['produce', 'plants', 'bread', 'honey']), {vendor:true}); hz(t, s, x, 3.1, 3.1); }
    else if (t === 'crates'){ fr(s, x, 0); for (let i = 0; i < 5; i++) P('box', '#a8844e', (i % 2) * .5 - .25, .16 + (i > 2 ? .32 : 0), (i % 3) * .42 - .42, .46, .3, .4, 0, rr(-.2, .2), 0); for (let i = 0; i < 6; i++) P('ico', pickA(['#c82a22', '#e87a1a', '#3a8a2a']), rr(-.6, .7), .06, rr(-.8, .9), .07, .06, .07); P('box', '#4a4c50', .7, .6, .3, .05, 1.2, .05, 0, 0, .3); hz(t, s, x, 1.2, 1.4); }
    else if (t === 'aboard'){ fr(s, x, 0, .4); for (const d of [-1, 1]) P('box', '#2a2a2a', 0, .45, d * .18, .55, .9, .03, d * .2, 0, 0); P('box', board('eggs', 'FRESH EGGS', '#2a2a2a', '#f4f0e0', 'bold 22px Georgia, serif', 128, 96), 0, .5, -.21, .46, .5, .01, -.2, 0, 0); hz(t, s, x, .7, .6); }
    else if (t === 'stroller'){ fr(s, x, 0, Math.PI / 2); P('box', '#2a3a5a', 0, .55, 0, .45, .3, .7); P('cyl', '#2a3a5a', 0, .78, .2, .26, .4, .26, Math.PI / 2 - .4, 0, 0); for (const [a, b] of [[-.2, -.3], [.2, -.3], [-.2, .3], [.2, .3]]) P('cyl', '#18181a', a, .12, b, .12, .05, .12, 0, 0, Math.PI / 2); P('box', '#9a9a9a', 0, .85, -.45, .4, .04, .04); shopper(0, -1.0, 0); hz(t, s, x, 1.3, 1.8); }
    else if (t === 'rack'){ fr(s, x, 0, Math.PI / 2); P('box', '#b8bcc0', 0, 1.6, 0, 1.4, .04, .04); for (const d of [-.7, .7]) P('box', '#b8bcc0', d, .8, 0, .04, 1.6, .5); for (let i = 0; i < 9; i++) P('box', pickA(SHIRT), -.6 + i * .15, 1.2, 0, .04, .7, .5); hz(t, s, x, .8, 1.6); }
    else if (t === 'flowers'){ fr(s, x, 0); for (let i = 0; i < 6; i++){ const a = (i % 3) * .38 - .38, b = (i / 3 | 0) * .4 - .2; P('cyl', '#5a6a7a', a, .22, b, .16, .44, .16); P('blob', pickA(['#e83a6a', '#f4d020', '#e86a1a', '#f4f0f0', '#a83ac8']), a, .58, b, .2, .2, .2); } hz(t, s, x, 1.3, 1.0); }
    else if (t === 'talkers'){ fr(s, x, 0); shopper(-.6, .2, Math.PI / 2 + .3); shopper(.4, -.3, -Math.PI / 2 - .5); shopper(.6, .5, -Math.PI / 2 + .6, .62); hz(t, s, x, 2.0, 1.3); }
    else if (t === 'car'){ carMover(s); }
    else if (t === 'walker'){ walker(s, x, false); }
    else if (t === 'dog'){ walker(s, x, true); }
  }
  preachers();
}

// The movers' shapes: walking frames, standing with a phone, walking a dog.
function mobShapes(){
  const o = {skin:'#c89070', hair:'#3a2418', hairStyle:'long', pants:'#2a3a5a'}, d = {skin:'#8a5a3a', hairStyle:'cap', cap:'#2a4a2a', pants:'#5a5048'};
  return { wA:figGeo({...o, legs:STRIDE.A.map(([a, b]) => [a * .6, b * .5]), pose:'phone', extra:phone}), wB:figGeo({...o, legs:STRIDE.B.map(([a, b]) => [a * .6, b * .5]), pose:'phone', extra:phone}), ph:figGeo({...o, pose:'phone', extra:phone}),
    dA:figGeo({...d, legs:STRIDE.A.map(([a, b]) => [a * .6, b * .5]), pose:'hold'}), dB:figGeo({...d, legs:STRIDE.B.map(([a, b]) => [a * .6, b * .5]), pose:'hold'}) };
}
// A shopper (or a man and his dog) crossing from the right-hand walk toward the median: starts when the rider is 42 m
// off and stops in the lane at x by the time they are 15 m off (she looks at her phone; the dog stops to sniff).
function walker(s, x, dog){
  const a = mob.add({s, x:RH + 6.5, face:Math.PI / 2, shape:dog ? 'dA' : 'wA', col:dog ? '#e8e4d8' : '#c83a6a'});
  const h = hz(dog ? 'dog' : 'walker', s, a.x, dog ? 1.5 : .7, .8);
  const m = dog ? makeDog() : null; if (m){ W.LG.add(m); m.scale.setScalar(1.15); }
  MOVERS.push({s, f:d => {
    const u = sm((42 - d) / 27), xx = RH + 6.5 + (x - RH - 6.5) * u, walking = u > 0 && u < 1;
    a.x = xx; a.shape = (dog ? (walking && (G.time * 3.4 % 1) < .5 ? 'dB' : 'dA') : walking ? ((G.time * 3.6 % 1) < .5 ? 'wB' : 'wA') : 'ph'); h.x = dog ? xx - .5 : xx;
    if (m){ place(m, s - .3, xx - 1.0, 0, Math.PI / 2); const ud = m.userData; ud.legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(G.time * 14 + i * 1.6) * .6 : 0; }); ud.b.rotation.x = walking ? 0 : .15; }
  }});
}
// A car backing out of an angled stall into the right lane, ending straight in the lane with its reverse lights on.
function carMover(sWant){
  let best = null; for (const [s, sd, x] of SLOTS){ if (sd < 0 || PARKED.some(p => Math.abs(p - s) < .5)) continue; if (!best || Math.abs(s - sWant) < Math.abs(best[0] - sWant)) best = [s, x]; }
  if (!best || Math.abs(best[0] - sWant) > 14) return;
  const [s0, x0] = best, g = new THREE.Group(), car = new THREE.InstancedMesh(carGeo('suv'), paintMat(), 1); car.setMatrixAt(0, new THREE.Matrix4()); car.setColorAt(0, new THREE.Color('#b8bcc4')); car.castShadow = true; g.add(car);
  const lamp = new THREE.MeshBasicMaterial({color:'#fff8ee'}); for (const sx of [-.6, .6]){ const l = new THREE.Mesh(new THREE.BoxGeometry(.18, .1, .04), lamp); l.position.set(sx, .95, 2.33); g.add(l); }
  W.LG.add(g); const h = hz('car', s0, x0, 2.4, 4.6); let beeped = false;
  MOVERS.push({s:s0, f:d => {
    const u = sm((44 - d) / 26), s = s0 - 3.6 * u, x = x0 + (RH - 1.55 - x0) * u, yaw = -.55 * (1 - u) * (1 - u * .4);
    place(g, s, x, 0, yaw); h.s = s; h.x = x - Math.sin(yaw) * .8; h.w = 2.0 + Math.abs(Math.sin(yaw)) * 3; h.d = 4.6 - Math.abs(Math.sin(yaw)) * 2;
    if (!beeped && u > .05 && u < .9 && G.st === 'play'){ beeped = true; tone(1250, .12, 'square', 0, .02); tone(1250, .12, 'square', 0, .02, .5); tone(1250, .12, 'square', 0, .02, 1); }
  }});
}

// ---------------------------------------------------------------- the preachers at Garden St
// Two groups, one on each side of the corner, with hand-lettered signs (generic and kind, Adam's ask) and a megaphone.
const SIGNS = ['GOD LOVES YOU', 'YOU ARE LOVED', 'BE KIND TODAY', 'PRAY FOR PENSACOLA', 'HAVE A BLESSED DAY', 'JESUS LOVES YOU'];
function preachers(){
  const sign = (x, z, text, i) => { P('cyl', '#a8845a', x, 1.3, z - .05, .025, 2.6, .025); P('box', board('pr' + i, text, '#f4f0e4', i % 2 ? '#2a3a7a' : '#8a2a2a', 'bold 20px Arial, sans-serif', 256, 64), x, 2.35, z - .08, 1.3, .36, .02); };
  const SG = figure('dtPr1', {lo:1, skin:'#e8c0a0', hair:'#5a3a22', pants:'#2a2a30', pose:'sign'}), MG = figure('dtPr2', {lo:1, skin:'#6a4430', hairStyle:'short', pants:'#3a3a40', shirt:'#f2f0ea', pose:'mega', extra:(S, h) => { const p = h[1]; S.cyl('#e8e8e2', .03, .1, [p[0], p[1] + .04, p[2]], [p[0], p[1] + .08, p[2] - .3], 8); }}), BG = figure('dtPr3', {lo:1, skin:'#c89070', hair:'#d8c090', hairStyle:'bun', skirt:'#4a5a7a', pose:'arms', extra:(S, h) => { S.box('#2a2a30', .16, .22, .05, h[0][0] + .1, h[0][1] + .05, h[0][2] - .02); }});
  // the near corner, on the right before Garden St: three signs and the man with the megaphone, facing the street
  fr(sAt(63.2), RH + 2.1 + 1.6, .14, -Math.PI / 2);
  [[-1.4, 0], [0, .3], [1.4, 0]].forEach(([z, x], i) => { P(SG, 'cloth' + pickA(['#2a5a8a', '#f2f0ea', '#8a2a3a']), x, 0, z, 1, 1, 1); sign(x, z - .25, SIGNS[i], i); });
  P(MG, 'cloth#f2f0ea', .4, 0, 2.6, 1, 1, 1);
  // across Garden, on the left corner: a long banner held between two, a woman with a Bible
  fr(sAt(66.4), -(RH + 4 + 2.6 + .3 + 1.6), .14, Math.PI / 2);
  P(SG, 'cloth#3a6a4a', 0, 0, -1.6, 1, 1, 1); P(SG, 'cloth#3a6a4a', 0, 0, 1.6, 1, 1, 1); P(BG, 'cloth#e8dcc0', .8, 0, 0, 1, 1, 1);
  P('box', board('prb', 'GOD LOVES YOU. YES, YOU.', '#f4f0e4', '#1e3a6a', 'bold 22px Arial, sans-serif', 512, 64), 0, 1.75, -.3, 3.4, .5, .02);
}

// ---------------------------------------------------------------- tick
export function tickMarket(){
  for (const m of MOVERS) m.f(m.s - G.ps);
  if (mob) mob.update(at, tp, tf, tr, yawOf, G.ps - 60, G.ps + 260);
  if (G.st === 'play' && !told && G.ps > sAt(61.6)){ told = 1; showBanner(['STREET PREACHERS AT GARDEN ST.', '"GOD LOVES YOU, BIKE RIDER!"'], '#9fe8ff', 2.8); tone(520, .25, 'sawtooth', 380, .02); tone(480, .3, 'sawtooth', 420, .02, .3); }
}
