// Jackson St's company on the road (all things Adam saw there), none of it a hazard and none of it scored:
//   the club     five cruisers parked on the clubhouse apron (a made-up club, the IRON PELICANS). As the rider comes up
//                they fire up, pull out and ride around the rider in a loose pack, then leave them behind past the tracks.
//   cyclists     west of the tracks, people on bicycles in the grass beside the road carrying things: the first has a
//                trident slung on his back, then a box fan, fishing rods and a bucket, bags of cans.
//   the train    a freight train on the crossing. Where it is depends on how far away the rider is, so its last car
//                clears the road just before they get there, however fast they ride (no braking in this game).
// They steer around the rider and pass through nothing the rider can hit; riding into one costs nothing.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { place } from '../../world/track.js';
import { Solid, paintMat } from '../../world/models.js';
import { showBanner } from '../../ui/hud.js';
import { tone, noise } from '../../audio.js';
import { sAt, RAIL } from './route.js';

const CHROME = '#c9ccd2', BLK = '#17181b', TYRE = '#141416';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rb = (a, b) => a + (b - a) * rnd();
function wheel2(S, z, r, w, rim){ S.wheel(w / 4, z, r, w / 2, 1, rim, 12, 6); S.wheel(-w / 4, z, r, w / 2, -1, rim, 12, 6); }

// A seated figure. hip [y, z], lean forward (radians), hands and feet as [x, y, z] for the right side (mirrored), colors,
// head: 'helmet' | 'cap' | 'rag' | 'bare'. back(S) draws in the torso's own frame (y up the spine, +z behind the back).
function seated(S, o){
  const [hy, hz] = o.hip, L = o.lean, cs = Math.cos(L), sn = Math.sin(L), skin = o.skin || '#8d5a3b';
  S.at(0, hy, hz, -L, 0, 0, () => {
    S.stack([[-.04, .16, .12], [.1, .18, .125], [.36, .2, .135], [.48, .185, .125], [.53, .09, .08]], [o.pants, o.top, o.top, o.top], 10);
    S.stack([[.51, .055, .055], [.6, .05, .052]], [skin], 6);
    S.ball(skin, .1, .122, .112, 0, .7, 0, 8, 5); S.box('#141416', .17, .035, .03, 0, .72, -.1);
    if (o.head === 'helmet'){ S.ball(BLK, .13, .11, .14, 0, .75, .01, 8, 3, 2, 0, 1); }
    else if (o.head === 'cap'){ S.ball(o.hat || '#b8322a', .118, .08, .125, 0, .76, .005, 8, 3, 0, 0, 1); S.box(o.hat || '#b8322a', .16, .015, .12, 0, .765, -.15); }
    else if (o.head === 'rag'){ S.ball(o.hat || '#b8322a', .112, .07, .12, 0, .765, .005, 8, 3, 0, 0, 1); S.box(o.hat || '#b8322a', .05, .03, .14, .03, .74, .15, .5); }
    if (o.beard) S.ball('#d8d4c8', .07, .09, .05, 0, .63, -.08, 6, 4);
    if (o.back) o.back(S);
  });
  for (const sx of [-1, 1]){
    const sh = [sx * .215, hy + .45 * cs, hz - .45 * sn], ha = [sx * o.hands[0], o.hands[1], o.hands[2]], el = [(sh[0] + ha[0]) / 2 + sx * .05, (sh[1] + ha[1]) / 2 - .09, (sh[2] + ha[2]) / 2 + .05];
    S.cyl(o.sleeve || o.top, .06, .05, sh, el, 6, 0, 0); S.ball(o.sleeve || o.top, .065, .065, .065, sh[0], sh[1], sh[2], 6, 3); S.cyl(o.sleeve ? o.sleeve : skin, .045, .038, el, ha, 6, 0, 0); S.ball(skin, .05, .055, .05, ha[0], ha[1], ha[2], 6, 3);
    const ft = o.feet[sx < 0 ? 0 : o.feet.length - 1], hp = [sx * .1, hy, hz], fo = [sx * Math.abs(ft[0]), ft[1], ft[2]], kn = [(hp[0] + fo[0]) / 2 + sx * .05, (hp[1] + fo[1]) / 2 + .16, (hp[2] + fo[2]) / 2 - .16];
    S.cyl(o.pants, .095, .075, hp, kn, 7, 0, 0); S.cyl(o.pants, .072, .06, kn, [fo[0], fo[1] + .06, fo[2]], 7, 0, 0); S.box('#2a2622', .11, .1, .27, fo[0], fo[1], fo[2] - .05);
  }
}

// ---------------------------------------------------------------- the club's cruisers
const TANKS = ['#7a1418', '#101113', '#1c3a6a', '#c9ccd2', '#3a1a5a'];
function cruiserGeo(i){
  const S = new Solid(), tank = TANKS[i % TANKS.length], zf = -.88, zr = .74, R = .33;
  wheel2(S, zf, R, .13, CHROME); wheel2(S, zr, R + .01, .2, CHROME);
  S.fender(tank, -.11, .11, R + .01, zr, .385, 1.1, Math.PI - .1, 7, 1); S.fender(tank, -.08, .08, R, zf, .37, 1.3, Math.PI - .7, 5, 1);
  S.box('#2a2c30', .28, .3, .46, 0, .44, -.04); for (const z of [-.16, .08]) S.cyl(CHROME, .085, .075, [0, .5, z], [0, .76, z + (z < 0 ? -.1 : .08)], 8, 2);        // engine, V-twin jugs
  S.ball(tank, .17, .13, .31, 0, .84, -.2, 10, 5, 1); S.box(BLK, .3, .08, .46, 0, .72, .3); S.box(BLK, .26, .05, .3, 0, .78, .64, -.12);                            // tank, seat, pillion
  for (const sx of [-1, 1]){ S.cyl(CHROME, .028, .028, [sx * .09, R, zf], [sx * .09, 1.02, -.5], 6, 2); S.cyl(CHROME, .02, .02, [sx * .09, 1.02, -.5], [sx * .34, 1.3, -.36], 6, 2); S.box(BLK, .13, .045, .045, sx * .38, 1.3, -.36); }
  S.cyl(CHROME, .02, .02, [-.34, 1.3, -.36], [.34, 1.3, -.36], 6, 2); S.ball('#f6f2dc', .09, .09, .07, 0, .98, -.62, 8, 5, 2); S.box('#c1201c', .1, .06, .04, 0, .68, 1.1, 0, 0, 0, 2);
  for (const y of [.3, .4]) S.cyl(CHROME, .045, .05, [.17, y, -.1], [.2, y - .04, 1.05], 8, 2); S.cyl('#2a2c30', .03, .03, [0, R, zr], [0, .44, 0], 6);
  seated(S, { hip:[.8, .3], lean:-.1 + (i % 3) * .06, hands:[.38, 1.3, -.34], feet:[[.2, .3, -.42]], top:BLK, sleeve:i % 2 ? '#5a5e66' : null, pants:'#2c3852', skin:['#c58c62', '#8d5a3b', '#e0b08a'][i % 3], head:i % 2 ? 'rag' : 'helmet', hat:'#b8322a', beard:i % 3 === 1,
    back: T => { T.box('#e8862a', .2, .15, .012, 0, .27, .14); T.box('#f4f4ee', .26, .05, .012, 0, .4, .138); T.box('#f4f4ee', .22, .045, .012, 0, .15, .14); } });      // the patch: two rockers and a center emblem
  return S.geometry();
}

// ---------------------------------------------------------------- the cyclists
function cyclistGeo(kind){
  const S = new Solid(), fr = ['#6a2a2a', '#2a4a6a', '#3a5a3a', '#8a7a3a'][kind], zf = -.56, zr = .5, R = .34, bar = (a, b, r = .018, c = fr) => S.cyl(c, r, r, a, b, 6);
  wheel2(S, zf, R, .05, '#8a8e96'); wheel2(S, zr, R, .05, '#8a8e96');
  const bb = [0, .3, .02], st = [0, .86, .2], ht = [0, .92, -.38], hb = [0, .72, -.42];
  bar(bb, st); bar(st, ht); bar(bb, hb); bar(ht, hb, .022); bar(bb, [0, R, zr], .014); bar(st, [0, R, zr], .012); bar(hb, [0, R, zf], .016); bar([0, 1.02, -.4], ht, .014);
  S.cyl(CHROME, .014, .014, [-.26, 1.03, -.38], [.26, 1.03, -.38], 6, 2); S.box(BLK, .13, .05, .26, 0, .93, .22); S.cyl('#2a2c30', .09, .09, [-.03, .3, .02], [.03, .3, .02], 8);
  const P = [
    { top:'#3a5a7a', pants:'#4a4638', head:'bare', skin:'#c58c62', beard:true },
    { top:'#e8e4da', pants:'#2c3852', head:'cap', hat:'#2a6a3a', skin:'#8d5a3b' },
    { top:'#b8322a', pants:'#5a4a3a', head:'cap', hat:'#d8c39a', skin:'#e0b08a' },
    { top:'#5a5e66', pants:'#2a2c30', head:'rag', hat:'#1c3a6a', skin:'#5a3a28' } ][kind];
  let back = null;
  if (kind === 0) back = T => {                                   // the trident: a long shaft slung across the back, three tines high over one shoulder
    T.at(0, .2, .19, 0, 0, -.34, () => { T.cyl('#7a5a36', .032, .032, [0, -.9, 0], [0, 1.25, 0], 6); T.box('#d9dce2', .66, .06, .05, 0, 1.25, 0, 0, 0, 0, 2);
      for (const x of [-.3, 0, .3]){ const top = 1.78 + (x ? 0 : .14); T.cyl('#d9dce2', .028, .028, [x, 1.25, 0], [x, top, 0], 5, 2); T.cyl('#f4f4f6', .06, 0, [x, top, 0], [x, top + .2, 0], 5, 2); } });
    T.cyl('#3a2a1a', .012, .012, [-.2, .5, -.13], [.18, .0, .14], 4);                                                                                              // the strap
  };
  seated(S, { ...P, hip:[.95, .2], lean:.42, hands:[.25, 1.04, -.36], feet:[[.1, .2, .08], [.1, .46, -.06]], back });
  if (kind === 1){ S.box('#e8e8e2', .52, .52, .14, 0, 1.1, .62); S.cyl('#3a3e44', .2, .2, [0, 1.1, .54], [0, 1.1, .7], 10); S.box('#5a8ad8', .34, .26, .3, 0, .78, .62); }                       // box fan on a milk crate
  if (kind === 2){ for (const [x, t] of [[-.06, .25], [.07, .4]]) S.cyl('#22262a', .012, .005, [x, .8, .5], [x, 2.9, .5 + t * 2], 4); S.cyl('#f2f2ec', .13, .11, [.2, .92, -.4], [.2, .66, -.4], 8); S.box('#3a6a8a', .3, .24, .4, 0, .76, .64); }   // rods, a bucket on the bars, a cooler
  if (kind === 3){ for (const sx of [-1, 1]) for (const [y, z, r] of [[.72, .55, .26], [.5, .7, .22], [.95, .7, .2]]) S.ball('#cfd6da', r, r * 1.05, r, sx * .28, y, z, 7, 4, 2); S.cyl('#2a5fb0', .09, .09, [-.42, 1.08, -.4], [.42, 1.08, -.4], 8); }   // bags of cans, a rolled tarp
  return S.geometry();
}

// ---------------------------------------------------------------- the freight train (cars are built along z, nose at -z)
const CARL = 13.2, GAP = 14.2;
function bogies(S){ for (const z of [-4.4, 4.4]){ S.box('#1c1c1e', 2.2, .5, 2.6, 0, .75, z); for (const dz of [-.85, .85]) for (const sx of [-1, 1]) S.wheel(sx * .78, z + dz, .46, .14, sx, '#3a3c40', 10, 0); } S.box('#232427', 2.5, .3, CARL, 0, 1.15, 0); for (const z of [-CARL / 2 - .25, CARL / 2 + .25]) S.box('#3a3c40', .3, .25, .5, 0, 1.05, z); }
function carGeo(kind, col){
  const S = new Solid(); bogies(S);
  if (kind === 'loco'){
    S.box(col, 2.7, 2.5, 9.2, 0, 2.55, 1.6); S.box(col, 2.9, 3.2, 2.6, 0, 2.9, -3.9); S.box(col, 2.5, 1.9, 1.9, 0, 2.25, -5.6); S.box('#f2c21a', 2.52, .5, 1.92, 0, 1.6, -5.6); S.box('#f2c21a', 2.72, .3, 9.22, 0, 1.5, 1.6);
    for (const sx of [-1, 1]){ S.box('#101820', .04, .7, 1.5, sx * 1.46, 3.6, -3.9, 0, 0, 0, 2); for (let z = -1; z < 5.5; z += 1.3) S.box('#17181b', .04, .9, .9, sx * 1.36, 2.9, z); }
    S.box('#101820', 2.2, .7, .04, 0, 3.6, -5.22, 0, 0, 0, 2); S.ball('#fff6c8', .2, .2, .1, 0, 3.0, -6.56, 8, 4, 2); S.box('#17181b', 1.2, .5, 1.6, 0, 4.0, 3);
    return S.geometry();
  }
  if (kind === 'tank'){ S.cyl(col, 1.42, 1.42, [0, 2.75, -CARL / 2 + .5], [0, 2.75, CARL / 2 - .5], 14, 1); S.cyl(col, .5, .5, [0, 4.0, 0], [0, 4.5, 0], 8, 1); S.box('#f4f4ee', .03, .5, 2.4, 1.43, 2.8, -2); S.box('#f4f4ee', .03, .5, 2.4, -1.43, 2.8, 2); return S.geometry(); }
  if (kind === 'hopper'){ S.box(col, 2.9, 2.5, CARL - .4, 0, 3.1, 0); for (const z of [-4, 0, 4]) S.box(col, 2.3, .9, 3.2, 0, 1.6, z); for (let z = -CARL / 2 + .6; z < CARL / 2; z += 1.2) for (const sx of [-1, 1]) S.box('#101012', .05, 2.4, .1, sx * 1.47, 3.1, z); return S.geometry(); }
  S.box(col, 2.9, 3.2, CARL - .3, 0, 2.9, 0); S.box('#3a3c40', 2.7, .12, CARL - .5, 0, 4.56, 0);
  for (const sx of [-1, 1]){ S.box('#101012', .04, 2.9, 2.6, sx * 1.46, 2.85, 0); S.box(col, .05, 2.7, 2.4, sx * 1.48, 2.85, .1);                                   // the door
    for (let n = 0; n < 5; n++){ const c = ['#ff2fa0', '#19d8ff', '#b6ff1a', '#ffd23a', '#f4f4ee', '#ff7a12', '#8a4ad8'][rnd() * 7 | 0], w = rb(.9, 2.6), z = rb(-5.2, 5.2); S.box(c, .03, rb(.5, 1.2), w, sx * 1.5, rb(1.7, 2.6), z, rb(-.2, .2)); if (n % 2) S.box('#17181b', .034, .12, w * .8, sx * 1.5, rb(1.6, 2.4), z + .2, rb(-.3, .3)); } }   // tags
  return S.geometry();
}
const CONSIST = [['loco', '#1f4f8f'], ['box', '#7a3a26'], ['tank', '#1c1d20'], ['box', '#3a5a4a'], ['hopper', '#8a8a86'], ['box', '#6a4a2a'], ['tank', '#e8e8e2'], ['hopper', '#7a5a4a'], ['box', '#4a5a7a']];
const TRAINL = CONSIST.length * GAP;

// ---------------------------------------------------------------- state
let club = [], bikes = [], train = null, lamps = [], rail = 0, clubS = 0, st = {};
const mesh = (geo, sh) => { const m = new THREE.Mesh(geo, paintMat()); m.castShadow = m.receiveShadow = sh; return m; };
const SLOTS = [[12, 1.7], [8, -.3], [3.6, 3.5], [-4.6, .7], [-7.5, 2.9]];
export const riderState = () => ({ club, bikes, train, st, rail, clubS });

export function buildRiders(rh){
  seed = 7; const sh = !!W.level.shadows, len = W.T.len; rail = sAt(RAIL); clubS = sAt(96.85);
  st = { out:false, t:0, left:false, horn:false, bell:0, rumble:0, told:false };
  club = SLOTS.map(([ds, x], i) => { const g = new THREE.Group(); g.add(mesh(cruiserGeo(i), sh)); const b = { g, i, s:clubS - 3.4 + i * 1.75, x:rh + 3.3 + (i % 2) * 1.5, v:0, face:-.75, ds, lx:x, mode:'park', wait:.25 + i * .32, lean:0 }; place(g, b.s, b.x, 0, b.face); W.LG.add(g); return b; });
  bikes = [35, 150, 290, 420].map((d, i) => ({ s:rail + d, side:i === 1 ? -1 : 1, i })).filter(c => c.s < len - 50).map(c => { const g = new THREE.Group(); g.add(mesh(cyclistGeo(c.i), sh)); const b = { ...c, g, x:c.side * (rh + 3.1), v:rb(5.6, 7), go:false, ph:rb(0, 6) }; place(g, b.s, b.x); W.LG.add(g); return b; });
  // the train rides a group laid along the track (the crossing is drawn at .62 radians to the road in street.js)
  const tg = new THREE.Group(); place(tg, rail, 0, .14, .62 + Math.PI / 2); W.LG.add(tg);
  train = { g:tg, cars:CONSIST.map(([k, c]) => { const m = mesh(carGeo(k, c), false); tg.add(m); return m; }), u:-999 };
  lamps = []; const lm = new THREE.MeshBasicMaterial({ color:'#ff2418' });
  for (const sd of [-1, 1]){ const g = new THREE.Group(); place(g, rail - sd * 6.5, sd * (rh + 1.6)); for (const k of [-1, 1]) for (const z of [-.17, .17]){ const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), lm); m.position.set(k * .45, 2.7, z); m.scale.z = .3; m.userData.k = k; g.add(m); lamps.push(m); } W.LG.add(g); }
  tickTrain(0);
}

function tickTrain(dt){
  const d = rail - G.ps, u = 138 + (28 - d) * 1.113, on = d < 260 && u - TRAINL < 220; train.g.visible = on; train.u = u;
  const crossing = u > -30 && u - TRAINL < 14, fl = (G.time * 2.4 | 0) % 2; for (const m of lamps) m.visible = crossing && (m.userData.k > 0 ? fl : !fl);
  if (!on) return;
  train.cars.forEach((m, i) => { m.position.set(0, Math.sin(G.time * 7 + i) * .012, -(u - GAP / 2 - i * GAP)); });
  if (G.st !== 'play') return;
  if (!st.horn && d < 185 && d > 60){ st.horn = true; for (const [t, L] of [[0, .9], [1.1, .9], [2.2, .3], [2.7, 1.3]]) for (const f of [311, 370, 466]) tone(f, L, 'sawtooth', 0, .011, t); }   // Adam: the train was too loud; horn, bell and rumble are at about 40% of the first version
  if (!st.told && d < 150 && d > 40){ st.told = true; showBanner(['FREIGHT TRAIN ON THE CROSSING.', 'IT CLEARS JUST IN TIME. KEEP RIDING.'], '#ffd23a', 3); }
  if (crossing && d > -20 && d < 150){ st.bell -= dt; if (st.bell <= 0){ st.bell = .38; tone(fl ? 880 : 740, .16, 'triangle', 0, .012 * (1 - d / 190)); } st.rumble -= dt; if (st.rumble <= 0){ st.rumble = .5; noise(.5, .02 * Math.max(.15, 1 - d / 150), 180); } }
}

export function tickRiders(dt){
  const play = G.st === 'play', time = G.time, rh = W.rh, len = W.T.len;
  tickTrain(dt);
  // the club
  if (play && !st.out && G.ps > clubS - 34 && G.ps < clubS + 10){ st.out = true; showBanner(['THE IRON PELICANS ARE RIDING OUT.', 'HOLD YOUR LINE. THEY GO AROUND YOU.'], '#ffd23a', 3.2); for (let i = 0; i < 4; i++){ tone(52 + i * 6, .8, 'sawtooth', 120, .045, i * .28); } noise(1.2, .06, 240); }
  if (play && st.out){
    st.t += dt; if (!st.left && (G.ps > rail + 55 || st.t > 17 || G.ps > len - 140)) st.left = true;
    st.pot = (st.pot || 0) - dt; if (st.pot <= 0 && club.some(b => b.mode === 'ride' && Math.abs(b.s - G.ps) < 30)){ st.pot = .21 + (st.t * 7 % 1) * .06; tone(46 + (st.t * 3 % 1) * 8, .11, 'sawtooth', 38, .02); }
    for (const b of club){
      if (b.mode === 'gone') continue;
      if (b.mode === 'park'){ b.wait -= dt; if (b.wait > 0) continue; b.mode = 'ride'; }
      const tx0 = b.lx + Math.sin(time * .7 + b.i * 2.1) * .45; let ts = G.ps + b.ds + Math.sin(time * .45 + b.i * 1.7) * 1.6, tv = G.pv, tx = tx0;
      if (st.left){ tv = 25; ts = b.s + 20; }
      if (Math.abs(b.s - G.ps) < 2.6 && Math.abs(tx - G.px) < 1.25) tx = G.px + (tx0 >= G.px ? 1.35 : -1.35);       // give the rider room
      b.v += ((ts - b.s) * 1.6 + (tv - b.v) * 2.4) * dt; b.v = Math.max(0, Math.min(27, b.v)); b.s += b.v * dt;
      const dx = (Math.max(-.5, Math.min(rh + 1.2, tx)) - b.x) * Math.min(1, 1.5 * dt); b.x += dx; const yaw = b.v > 1 ? -Math.atan2(dx / Math.max(dt, .001), b.v) : b.face; b.face += (yaw - b.face) * Math.min(1, 5 * dt);
      b.lean += (-(dx / Math.max(dt, .001)) * .12 - b.lean) * Math.min(1, 6 * dt); b.g.children[0].rotation.z = Math.max(-.4, Math.min(.4, b.lean));
      if (b.s - G.ps > 150 || b.s > len - 6){ b.mode = 'gone'; b.g.visible = false; continue; }
      place(b.g, b.s, b.x, 0, b.face);
    }
  }
  // the cyclists: each sets off when the rider is half a block behind, and is slow enough to be passed
  for (const b of bikes){
    if (!b.g.visible) continue;
    if (!b.go){ if (play && b.s - G.ps < 62) b.go = true; else continue; }
    if (!play) continue;
    b.s += b.v * dt; if (b.s > len - 12 || b.s < G.ps - 70){ b.g.visible = false; continue; }
    const wob = Math.sin(time * 1.3 + b.ph); place(b.g, b.s, b.x + wob * .28, 0, -Math.cos(time * 1.3 + b.ph) * .05); b.g.children[0].rotation.z = wob * .05;
  }
}
