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
import { sAt, crossings } from './route.js';
import { RH } from './street.js';
import { board, SLOTS, PARKED } from './streets.js';
import { MEDTREES, BLVD } from './layout.js';
import { figure, figGeo, Mob, cup, phone, walkFrame, WALK } from './people.js';

const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const SKIN = ['#e8c0a0', '#c89070', '#a06a48', '#6a4430', '#d8a888', '#8a5a3a'];
const SHIRT = ['#2a6a9a', '#c83a3a', '#e8e4d8', '#3a7a4a', '#d8a020', '#7a4a8a', '#e87a3a', '#2a2a30', '#5ab0c8', '#f2f0ea', '#9a2a4a', '#4a6a2a'];
const CANOPY = ['#f4f4f0', '#f4f4f0', '#f4f4f0', '#2a5aa0', '#3a8a4a', '#c83a32', '#f4f4f0', '#e8c840'];

// ---------------------------------------------------------------- looks
// Static shoppers and vendors (one instanced shape per look, the shirt takes the color). Adam, after the first playtest:
// the market's people "slightly higher fidelity", so these are drawn in full (faces, short sleeves, hats, bags, what
// they bought), not the crowd's low version.
const bag = (S, h) => { const p = h[1]; S.box('#e8dcc0', .3, .34, .14, p[0], p[1] - .2, p[2]); S.ball('#3a8a2a', .06, .07, .05, p[0] - .06, p[1] - .01, p[2], 5, 3); S.ball('#c82a22', .05, .05, .05, p[0] + .07, p[1] - .02, p[2] + .02, 5, 3); };   // a paper bag of vegetables
const bouquet = (S, h) => { const p = h[1]; S.cyl('#4a7a3a', .015, .04, [p[0], p[1] - .05, p[2]], [p[0], p[1] + .22, p[2] - .05], 5); for (const [dx, dy, c] of [[-.05, .26, '#e83a6a'], [.05, .27, '#f4d020'], [0, .31, '#f4f0f0'], [-.02, .22, '#e86a1a'], [.03, .2, '#a83ac8']]) S.ball(c, .045, .04, .045, p[0] + dx, p[1] + dy, p[2] - .06, 5, 3); };
function looks(){
  const L = [], f = (n, o) => L.push(figure(n, o));
  f('dtM1', {skin:'#c89070', hair:'#2a1e16', pants:'#8a7a5a', pose:'hold', extra:bag});
  f('dtM2', {skin:'#e8c0a0', hair:'#8a5a2a', hairStyle:'long', pants:'#3a3a48', pose:'phone', extra:phone, bag:'cross', bagCol:'#7a4a2a'});
  f('dtM3', {skin:'#6a4430', hairStyle:'cap', cap:'#c83a3a', pants:'#4a4a4a', shorts:1, pose:'stand', extra:cup, glasses:1});
  f('dtM4', {skin:'#d8a888', hair:'#d8c090', hairStyle:'bun', skirt:'#3a5a7a', pose:'hips', bag:'tote', bagCol:'#d8c8a0'});
  f('dtM5', {skin:'#a06a48', hair:'#1a1410', pants:'#c8b896', pose:'point'});
  f('dtM6', {skin:'#e8c0a0', hairStyle:'bald', pants:'#2c3a52', pose:'arms', build:1.15, glasses:1});
  f('dtM7', {skin:'#e8c0a0', hair:'#b8743a', hairStyle:'sunhat', dress:1, pose:'stand', bag:'tote', bagCol:'#e8d8b0', glasses:1});
  f('dtM8', {skin:'#8a5a3a', hair:'#1a1410', hairStyle:'curly', shorts:1, pants:'#5a6a4a', pose:'stand', bag:'pack', bagCol:'#2a4a6a'});
  f('dtM9', {skin:'#d8a888', hair:'#c8c4bc', hairStyle:'fedora', pants:'#6a6a70', sleeves:'long', pose:'hold', extra:bouquet});
  f('dtM10', {skin:'#c89070', hair:'#3a2418', hairStyle:'pony', pants:'#1e2a44', pose:'stand', extra:cup, glasses:1, bag:'cross', bagCol:'#2a2a2a'});
  return L;
}
// The vendors behind their tables, in aprons.
function vendorLooks(){
  return [figure('dtV1', {skin:'#a06a48', hairStyle:'cap', cap:'#2a4a2a', pants:'#3a3a40', vest:'#3a5a3a', pose:'hold'}),
    figure('dtV2', {skin:'#e8c0a0', hair:'#5a3a22', hairStyle:'pony', pants:'#2a2a30', vest:'#e8e4d8', pose:'arms'}),
    figure('dtV3', {skin:'#6a4430', hair:'#1a1410', hairStyle:'sunhat', cap:'#c8b078', pants:'#4a4a4a', vest:'#8a4a2a', pose:'point'})];
}
let LOOK = [], VLOOK = [];
const shopper = (x, z, ry, sc = 1) => P(pickA(LOOK), 'cloth' + pickA(SHIRT), x, 0, z, sc, sc, sc, 0, ry, 0);
const vendor = (x, z, ry) => P(pickA(VLOOK), 'cloth' + pickA(SHIRT), x, 0, z, 1, 1, 1, 0, ry, 0);

// A pop-up tent in the current frame: four legs, the canopy, its valance; a table across the front (+x) with goods, the
// vendor behind it. kind: what the table holds.
function tent(col, kind, o = {}){
  const w = o.w || 3, h = 2.6;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P('box', '#cfd2d4', a * (w / 2 - .04), h / 2, b * (w / 2 - .04), .045, h, .045);
  P('cone4', col, 0, h + .3, 0, w / 1.414 * 1.03, .6, w / 1.414 * 1.03);
  for (const [a, b, sx, sz] of [[w / 2, 0, .02, w], [-w / 2, 0, .02, w], [0, w / 2, w, .02], [0, -w / 2, w, .02]]) P('box', col, a, h - .08, b, sx, .2, sz);
  if (o.banner) P('box', board('mkt' + o.banner, o.banner, col === '#f4f4f0' ? '#2a5a3a' : '#f4f4f0', col === '#f4f4f0' ? '#f4f4f0' : '#2a2a2a', 'bold 22px Georgia, serif'), w / 2 + .015, h - .08, 0, .01, .18, w * .8);
  table(w * .38, 0, w * .82, kind);
  if (o.vendor !== false) vendor(-.5, rr(-.6, .6), -Math.PI / 2);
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
  [48.5, 1.7, 'stroller'], [50.2, -.4, 'dog'], [52.7, -2.9, 'tent'], [55.1, -.7, 'rack'], [56.1, 1.5, 'flowers'], [58.1, -2.8, 'tent'], [58.3, -.5, 'crates'], [60.5, .8, 'talkers'],
];
const SAY = {
  tent:['MARKET TENT!', 'THE MARKET SPILLED INTO THE STREET.'], crates:['PRODUCE CRATES!', 'TOMATOES EVERYWHERE.'], aboard:['SANDWICH BOARD!', 'FRESH EGGS, IT SAID.'],
  stroller:['STROLLER!', 'MOM GAVE YOU A LOOK.'], rack:['T-SHIRT RACK!', 'NOW YOU ARE WEARING ONE.'], flowers:['FLOWER BUCKETS!', 'THAT WAS SOMEBODY\'S CENTERPIECE.'],
  talkers:['NEIGHBORS CATCHING UP!', 'THEY DID NOT MOVE.'], car:['BACKING OUT!', 'NOBODY CHECKS THE MIRRORS.'], walker:['SHOPPER ON HER PHONE!', 'EYES UP, BOTH OF YOU.'], dog:['DOG WALKER!', 'THE DOG JUST WANTED TO SAY HI.'],
};
let MOVERS = [], mob = null, told = 0;   // MOVERS: {s, f(d)} with d the rider's distance to s
const hz = (t, s, x, w, d) => { const h = {t:'market', s, x, w, d, say:SAY[t]}; W.haz.push(h); return h; };

export function buildMarket(){
  MOVERS = []; told = 0; LOOK = looks(); VLOOK = vendorLooks(); mob = new Mob(mobShapes(), 2, W.LG);
  const s0 = sAt(BLVD.k0 + 1), s1 = sAt(BLVD.k1 - 1.4), med0 = BLVD.medX0, med1 = BLVD.medX1;
  const xs = crossings().filter(x => x.k > BLVD.k0 && x.k < BLVD.k1), inX = (s, p, sd) => xs.some(x => (!x.side || x.side === sd) && Math.abs(s - x.s) < x.hw + p);   // Gregory and Chase cross the median
  const clearOfTrees = (s, x, r = 2.1) => !MEDTREES.some(([ts, tx]) => Math.abs(ts - s) < r && Math.abs(tx - x) < r);
  // the median's tents: a row facing the rider's road, a row facing the far roadway, shoppers in the aisle between
  for (let s = s0; s < s1; s += rr(3.3, 4.2)){
    if (inX(s, 4.5, -1)) continue;
    for (const [x, face, p] of [[-(med0 + 2.1), 0, .85], [-(med1 - 2.1), Math.PI, .75]]){
      if (rng() > p || !clearOfTrees(s, x)) continue;
      fr(s, x, .12, face); tent(pickA(CANOPY), pickA(['produce', 'produce', 'honey', 'plants', 'art', 'bread', 'shirts']), {banner:rng() < .25 ? pickA(['FARM FRESH', 'LOCAL HONEY', 'ART', 'PLANTS', 'BAKERY']) : null});
    }
    if (rng() < .8){ fr(s + rr(-1, 1), -rr(med0 + 4.5, med1 - 4.5), .12); shopper(0, 0, rr(-3, 3)); }
    if (rng() < .45){ fr(s + rr(-1.5, 1.5), -rr(med0 + 4.5, med1 - 4.5), .12); shopper(0, 0, rr(-3, 3)); }
    if (rng() < .35){ fr(s + rr(-1.5, 1.5), -(med0 + rr(.3, 1.2)), .14); shopper(0, 0, rr(-3, 3)); }           // on the median's walk
  }
  // shoppers on the right-hand walk too, with bags
  for (let s = s0; s < s1; s += rr(5, 9)){ if (inX(s, 3.5, 1)) continue; const x = s < sAt(45.2) ? RH + 5.9 + rr(.6, 2.6) : RH + 2.1 + rr(.6, 5.5); fr(s, x, .14); shopper(0, 0, rng() < .5 ? 0 : Math.PI); }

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

// The movers' shapes: a walk cycle of eight frames (walkFrame), standing with her phone, the man stopped with his dog.
function mobShapes(){
  const o = {skin:'#c89070', hair:'#3a2418', hairStyle:'long', pants:'#2a3a5a', bag:'cross', bagCol:'#7a4a2a', ground:1}, d = {skin:'#8a5a3a', hairStyle:'cap', cap:'#2a4a2a', pants:'#5a5048', shorts:1, ground:1};
  const out = { ph:figGeo({...o, pose:'phone', extra:phone}), ds:figGeo({...d, arms:[[.08, .14, .15], [.5, .12, .7]]}) };
  for (let i = 0; i < 8; i++){ const w = walkFrame(i); out['w' + i] = figGeo({...o, legs:w.legs, arms:[w.arms[0], [1, .12, 1.65]], extra:phone}); out['d' + i] = figGeo({...d, legs:w.legs, arms:[w.arms[0], [.5, .12, .7]]}); }
  return out;
}
// A shopper (or a man and his dog) crossing from the right-hand walk into the lane at x, where they stop (she looks at
// her phone; the dog stops to sniff). Where they are is a function of how far off the rider is, timed so that at the
// street's cruising speed they walk at an easy 1.35 m/s and have stopped by the time the rider is 16 m off; the stride
// follows the distance walked, so the feet never slide.
function walker(s, x, dog){
  const x0 = RH + 6.5, len = Math.abs(x - x0), D1 = 16, D0 = D1 + len / 1.35 * (W.level.speed || 11);
  const a = mob.add({s, x:x0, face:Math.PI / 2, shape:dog ? 'ds' : 'ph', col:dog ? '#e8e4d8' : '#c83a6a'});
  const h = hz(dog ? 'dog' : 'walker', s, a.x, dog ? 1.5 : .7, .8);
  const m = dog ? makeDog() : null; if (m){ W.LG.add(m); m.scale.setScalar(1.15); }
  MOVERS.push({s, f:d => {
    const u = Math.max(0, Math.min(1, (D0 - d) / (D0 - D1))), e = u * .7 + u * u * (3 - 2 * u) * .3, xx = x0 + (x - x0) * e, walked = len * e, walking = u > 0 && u < 1;
    a.x = xx; a.shape = walking ? (dog ? 'd' : 'w') + (Math.floor(walked / WALK * 8) % 8) : dog ? 'ds' : 'ph'; h.x = dog ? xx - .5 : xx;
    if (m){ place(m, s - .3, xx - 1.0, 0, Math.PI / 2); const ud = m.userData; ud.legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(walked / .55 * Math.PI * 2 + i * 1.6) * .6 : 0; }); ud.b.rotation.x = walking ? 0 : .15; }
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
  fr(sAt(66.4), -(RH + 2.6 + .3 + 1.6), .14, Math.PI / 2);
  P(SG, 'cloth#3a6a4a', 0, 0, -1.6, 1, 1, 1); P(SG, 'cloth#3a6a4a', 0, 0, 1.6, 1, 1, 1); P(BG, 'cloth#e8dcc0', .8, 0, 0, 1, 1, 1);
  P('box', board('prb', 'GOD LOVES YOU. YES, YOU.', '#f4f0e4', '#1e3a6a', 'bold 22px Arial, sans-serif', 512, 64), 0, 1.75, -.3, 3.4, .5, .02);
}

// ---------------------------------------------------------------- tick
export function tickMarket(){
  for (const m of MOVERS) m.f(m.s - G.ps);
  if (mob) mob.update(at, tp, tf, tr, yawOf, G.ps - 60, G.ps + 260);
  if (G.st === 'play' && !told && G.ps > sAt(61.6)){ told = 1; showBanner(['STREET PREACHERS AT GARDEN ST.', '"GOD LOVES YOU, BIKE RIDER!"'], '#9fe8ff', 2.8); tone(520, .25, 'sawtooth', 380, .02); tone(480, .3, 'sawtooth', 420, .02, .3); }
}
