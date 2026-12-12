// The Mardi Gras parade, Garden St to Main St (Adam: "the bike joins a small mardi gras parade, complete with floats and
// bead throwers, for this stretch, the bike rider can then throw beads to children on the side of the streets").
// The street is one lane each way here (Adam: "much narrower"); the parking is cleared (layout.js) and the crowd stands
// on the walk behind steel barricades at the curb on both sides, front row arms up. The floats come up the street AT the
// rider down the MIDDLE (Adam, after his third ride: "come down the center of the street, so you have to go left or right
// around them"), wider than a lane, tow trucks in front, masked krewe on the decks throwing to both crowds: they are as
// solid as a truck. The action button is BEADS here: each press throws a strand to the nearest person ahead with their
// arms up, who catches it (points x combo) and wears it. The cleared parking in front of the barricades is where the
// parade's trash lands, curb piles of cups, tangled beads and broken float pieces flagged orange like any other
// (Adam's pick for "something else to do" in the parade; downtown.js deals them). Nobody comes out into the street (Adam:
// "I don't like the little children that come out onto the street in front of the barriers"); the kids in the crowd stay
// behind the barricades. Every krewe name is made up.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr } from '../12th-avenue/kit.js';
import { at, tp, tf, tr, yawOf, place, worldAt } from '../../world/track.js';
import { Solid, paintMat, carGeo } from '../../world/models.js';
import { tone, noise } from '../../audio.js';
import { sAt } from './route.js';
import { RH } from './street.js';
import { board } from './streets.js';
import { figure, figGeo, clothMat } from './people.js';
import { POSTS } from './streets.js';
import { addZone, win } from './action.js';

export const PARADE = {k0:65.6, k1:101.8};
const SKIN = ['#e8c0a0', '#c89070', '#a06a48', '#6a4430', '#d8a888', '#8a5a3a', '#f0d0b0'];
const SHIRT = ['#5a2a8a', '#2a8a3a', '#d8a820', '#f2f0ea', '#c83a3a', '#2a5a9a', '#7a3a9a', '#e87a3a', '#2a2a30', '#3a9a5a', '#e8c840', '#9a2a6a'];
const MG = ['#7a2aa8', '#2a9a3a', '#e8b820'];                 // purple, green and gold
const XR = RH + 3.4, XL = -XR;                              // the barricade lines: on the walk just behind the curb (the parking is cleared, the trash lands there)
const FX = 0, FW = 1.4;                                      // the floats' line, the middle of the street, and how much wider than a lane-sized float they are
const FSAY = [['PARADE FLOAT!', 'IT HAD THE RIGHT OF WAY.'], ['PARADE FLOAT!', 'THE KREWE SAYS SORRY. NOT REALLY.'], ['PARADE FLOAT!', 'GO LEFT OR RIGHT AROUND IT.'], ['PARADE FLOAT!', 'THAT WAS A KING CAKE.']];
let S0 = 0, XS = [];
let TARGETS = [], beads = [], floats = [], neck = null, nN = 0, beadGeo = null, beadMats = null, throwT = 0;
// The walk's height where a person stands: the crowd fills the side streets' mouths too, at road level.
const walkY = (s, sd) => XS.some(x => (!x.side || x.side === sd) && Math.abs(s - x.s) < x.hw + 1.5) ? 0 : .14;
// Nobody stands inside a lamp post or a street tree (streets.js keeps where each one went).
const clear = (s, x) => !POSTS.some(([ps, px]) => Math.abs(ps - s) < .75 && Math.abs(px - x) < .75);

// ---------------------------------------------------------------- the crowd
function crowdLooks(){
  const c = (n, o) => figure(n, {lo:1, ...o});
  return {
    cheer:[c('dtC1', {skin:'#c89070', hair:'#2a1e16', pose:'cheer'}), c('dtC2', {skin:'#e8c0a0', hair:'#8a5a2a', hairStyle:'long', skirt:'#3a2a4a', pose:'cheer'}), c('dtC3', {skin:'#6a4430', hairStyle:'cap', cap:'#5a2a8a', pants:'#4a4a4a', pose:'cheer'}), c('dtC4', {skin:'#d8a888', hair:'#d8c090', hairStyle:'bun', pants:'#2a3a5a', pose:'reach'})],
    stand:[c('dtS1', {skin:'#a06a48', hair:'#1a1410', pose:'phone', extra:(S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); }}), c('dtS2', {skin:'#e8c0a0', hairStyle:'bald', pants:'#3a3a40', pose:'arms', build:1.15}), c('dtS3', {skin:'#8a5a3a', hair:'#2a1e16', hairStyle:'long', pants:'#5a4a6a', pose:'wave'}), c('dtS4', {skin:'#f0d0b0', hair:'#c89a5a', hairStyle:'cap', cap:'#2a8a3a', pants:'#c8b896', pose:'hips'})],
  };
}
// A steel bike-rack barricade, 2.4 m, along z in the current frame.
function barricade(){ P('box', '#c4c8cc', 0, 1.05, 0, .05, .05, 2.4); P('box', '#c4c8cc', 0, .2, 0, .05, .05, 2.4); P('box', 'rail', 0, .62, 0, .03, .8, 2.36); for (const z of [-1.1, 1.1]){ P('box', '#b4b8bc', 0, .55, z, .05, 1.1, .05); P('box', '#b4b8bc', 0, .02, z, .9, .04, .06); } }
// One side's crowd from s0 to s1: the barricades at the curb, a front row on the walk behind them (about half of them
// want beads: arms up, the targets; kids among them), people behind, some kids on shoulders. Each person draws the same
// random numbers whether or not a post keeps them out, so the scenery built after the parade does not move.
function crowd(s0, s1, sd, LK){
  const xb = sd > 0 ? XR : XL;
  for (let s = s0; s < s1; s += 2.45){ fr(s, xb, walkY(s, sd)); barricade(); }
  for (let s = s0 + rr(.2, 1); s < s1; s += rr(1.5, 2.5)){
    const kid = rng() < .28, sc = kid ? rr(.58, .7) : rr(.94, 1.06), want = rng() < (kid ? .75 : .42), x = xb + sd * rr(.45, .8), face = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
    const look = pickA(want ? LK.cheer : LK.stand), shirt = pickA(SHIRT), ry = face + rr(-.35, .35), y = walkY(s, sd);
    if (!clear(s, x)) continue;
    fr(s, x, y); P(look, 'cloth' + shirt, 0, 0, 0, sc, sc, sc, 0, ry, 0);
    if (want) TARGETS.push({s, x, y, sd, sc, got:false, tg:false});
  }
  for (let s = s0 + rr(.5, 1.5); s < s1; s += rr(2.4, 4.2)){
    const x = xb + sd * rr(1.5, 3.6), face = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
    const look = pickA(rng() < .3 ? LK.cheer : LK.stand), shirt = pickA(SHIRT), ry = face + rr(-.5, .5), up = rng() < .12, kid = up ? [pickA(LK.cheer), pickA(SHIRT)] : null;
    if (!clear(s, x)) continue;
    fr(s, x, walkY(s, sd)); P(look, 'cloth' + shirt, 0, 0, 0, 1, 1, 1, 0, ry, 0);
    if (kid) P(kid[0], 'cloth' + kid[1], 0, 1.38, .05, .6, .6, .6, 0, face, 0);   // a kid up on someone's shoulders
  }
}

// ---------------------------------------------------------------- floats
const KREWES = ['KREWE OF THE SALTY PELICAN', 'KREWE OF THE SAND DOLLAR', 'KREWE OF THE BAYOU MOON', 'KREWE OF THE KING CAKE'];
function floatGeo(theme){
  const S = new Solid(), gold = '#e8b820', pur = '#6a2a98', grn = '#2a8a3a';
  // the trailer: deck, a skirt of fringe in the three colors, rails
  S.box('#3a3a3e', 2.7, .3, 9.4, 0, .75, 0); for (let i = 0; i < 24; i++) S.box(MG[i % 3], .04, .7, .39, 1.37, .55, -4.5 + i * .39), S.box(MG[(i + 1) % 3], .04, .7, .39, -1.37, .55, -4.5 + i * .39);
  for (const z of [-3.2, 3.2]) S.wheel(1.1, z, .38, .3, 1, '#c8c8c8'), S.wheel(-1.1, z, .38, .3, -1, '#c8c8c8');
  S.box(gold, 2.8, .14, .1, 0, 1.6, -4.68); S.box(gold, 2.8, .14, .1, 0, 1.6, 4.68); for (const x of [-1.38, 1.38]) S.box(gold, .1, .14, 9.4, x, 1.6, 0);
  for (const x of [-1.38, 1.38]) for (let z = -4.6; z <= 4.6; z += 1.15) S.box(gold, .06, .7, .06, x, 1.25, z);
  if (theme === 0){   // a giant pelican in a jester's crown
    S.ball('#8a7a6a', 1.2, 1.0, 1.9, 0, 2.2, 1.2, 10, 6); S.cyl('#8a7a6a', .4, .32, [0, 2.8, -.2], [0, 4.4, -1.0], 8); S.ball('#f4f0e0', .55, .5, .6, 0, 4.6, -1.2, 8, 5);
    S.cyl('#e8a020', .16, .05, [0, 4.5, -1.7], [0, 4.0, -3.6], 6); S.ball('#c8803a', .3, .5, 1.0, 0, 4.0, -2.7, 6, 4);
    for (const sx of [-1, 1]) S.at(sx * 1.1, 2.6, 1.3, 0, 0, sx * .5, () => S.box('#6a5a4a', 2.6, .16, 1.4, sx * 1.1, 0, 0));
    for (let i = 0; i < 5; i++){ const a = (i / 4 - .5) * 1.6; S.cyl(MG[i % 3], .2, .05, [Math.sin(a) * .35, 5.0, -1.2], [Math.sin(a) * .8, 5.8, -1.2], 6); S.ball(gold, .1, .1, .1, Math.sin(a) * .8, 5.85, -1.2, 6, 3); }
  } else if (theme === 1){   // a sand dollar the size of a pool with a ship's wheel
    S.cyl('#e8dcc0', 2.0, 2.0, [0, 1.0, 0], [0, 1.6, 0], 16); S.cyl('#d8cca8', 1.9, 1.9, [0, 1.6, 0], [0, 1.65, 0], 16);
    for (let i = 0; i < 5; i++){ const a = i / 5 * 6.283; S.box('#b8a888', .18, .05, 1.2, Math.sin(a) * .9, 1.68, Math.cos(a) * .9, 0, a, 0); }
    S.cyl('#6a4a2a', .08, .08, [0, 1.6, 2.6], [0, 4.4, 2.6], 6); S.cyl('#8a5a2a', .9, .9, [0, 4.4, 2.5], [0, 4.4, 2.65], 12);
    S.box(pur, 2.5, 1.6, .1, 0, 3.0, -4.3); S.box(gold, 2.6, .2, .12, 0, 3.85, -4.3);
  } else if (theme === 2){   // a crescent moon over the bayou, stars on wires
    S.box('#2a5a8a', 2.6, .3, 8, 0, 1.05, 0); for (let i = 0; i < 9; i++){ const a = (i / 8 - .5) * 2.6; S.ball('#f4e8a0', .5, .5, .5, 0, 4 + Math.cos(a) * 2.2, .5 + Math.sin(a) * 2.2, 8, 4); }
    for (const [x, y, z] of [[.8, 5.6, -2], [-.8, 6.2, -3.4], [0, 6.8, 2.2], [.7, 5.0, 3.6]]){ S.cyl('#c8c8c8', .02, .02, [x, 1.6, z], [x, y, z], 4); S.ball('#fff4b0', .3, .3, .08, x, y, z, 6, 3); }
  } else {   // a king cake: a ring frosted in bands of purple, green and gold
    for (let i = 0; i < 18; i++){ const a = i / 18 * 6.283, b = (i + 1) / 18 * 6.283; S.cyl(MG[i % 3], .75, .75, [Math.sin(a) * 1.0, 2.1, Math.cos(a) * 3.2], [Math.sin(b) * 1.0, 2.1, Math.cos(b) * 3.2], 8); }
    S.ball('#f4d8c0', .3, .3, .3, 0, 2.9, -3.2, 8, 5); S.box('#f4f0f0', .5, .2, .5, 0, 2.7, -3.2);
  }
  return S.geometry();
}
// A krewe rider on the deck: mask, satin costume in the krewe's color, one arm up throwing.
const kreweGeo = (col, i) => figGeo({skin:'#e8c0a0', shirt:col, pants:'#2a2a30', hairStyle:'cap', cap:MG[(i + 1) % 3], pose:i % 2 ? 'throw' : 'cheer', extra:S => { S.box(MG[(i + 2) % 3], .2, .07, .04, 0, 1.68, -.11); S.box('#f4f4f4', .26, .04, .03, 0, 1.73, -.12); }});
// Spread down the parade so the rider meets each one inside it: they start rolling toward the rider 120 m out. Each is
// FW times as wide as the old lane-sized float (about 3.8 m), so a rider in the middle of either lane still has to move
// out to get by; the tow truck in front is its own, narrower footprint.
function buildFloats(){
  const s0 = sAt(PARADE.k0) + 75, gap = (sAt(PARADE.k1) - sAt(PARADE.k0) - 95) / 3;
  for (let i = 0; i < 4; i++){
    const g = new THREE.Group(), m = new THREE.Mesh(floatGeo(i), paintMat()); m.scale.x = FW; m.castShadow = true; g.add(m);
    const tow = new THREE.InstancedMesh(carGeo('pickup'), paintMat(), 1); tow.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -7.6)); tow.setColorAt(0, new THREE.Color(pickA(['#f2f0ea', '#2a2a30', '#5a2a8a', '#c8c8cc']))); tow.castShadow = true; g.add(tow);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(2.7, .5), new THREE.MeshBasicMaterial({map:boardTex(KREWES[i])})); name.position.set(1.43 * FW, 1.12, 0); name.rotation.y = Math.PI / 2; name.scale.x = 3.2; g.add(name);
    const name2 = name.clone(); name2.position.x = -1.43 * FW; name2.rotation.y = -Math.PI / 2; g.add(name2);   // facing out on its own side, so it reads the right way round
    for (const n of [name, name2]){ const b = new THREE.Mesh(n.geometry, BACK); b.position.copy(n.position); b.rotation.y = n.rotation.y + Math.PI; b.scale.copy(n.scale); g.add(b); }   // plain backs: seen across the deck, a board shows no mirror writing
    const riders = [];
    for (let j = 0; j < 4; j++){ const r = new THREE.Mesh(kreweGeo(MG[(i + j) % 3], j), clothMat()); r.position.set((j % 2 ? 1 : -1) * .7 * FW, .9, -3.6 + j * 2.3); r.rotation.y = (j % 2 ? -1 : 1) * .9; g.add(r); riders.push(r); }
    // its footprint: the trailer 4.7 m either side of its middle, and the tow truck that leads it toward the rider
    const s = s0 + i * gap, h = {t:'float', s, x:FX, w:2.7 * FW + .05, d:9.4, say:FSAY[i]}, ht = {t:'float', s:s - 7.6, x:FX, w:2.1, d:5.4, say:FSAY[i]}; W.haz.push(h, ht);
    W.LG.add(g); floats.push({g, s, x:FX, riders, t:rr(0, 1), h, ht});
  }
}
const TEX = {}, BACK = new THREE.MeshBasicMaterial({color:'#4a1670'});
function boardTex(text){ if (TEX[text]) return TEX[text]; const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#5a1a88'; g.fillRect(0, 0, 512, 64); g.strokeStyle = '#e8b820'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 58); g.fillStyle = '#f4d860'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return TEX[text] = t; }

// ---------------------------------------------------------------- beads
function beadMesh(c){ const m = new THREE.Mesh(beadGeo, beadMats[c]); m.castShadow = false; W.LG.add(m); return m; }
// The raised hands a strand can reach: 3 to 26 m ahead, the nearest first (across counts a little).
function pickBead(){
  let t = null, best = 1e9;
  for (const q of TARGETS){ const d = q.s - G.ps; if (q.got || q.tg || d < 3 || d > 26) continue; const v = d + Math.abs(q.x - G.px) * .35; if (v < best){ best = v; t = q; } }
  return t;
}
const aimBead = () => { const t = pickBead(); return t ? {s:t.s, x:t.x, y:2.05 * t.sc + t.y} : null; };
function throwBeads(){
  const t = pickBead();
  if (!t) return false;
  t.tg = true; const c = (Math.random() * 3) | 0, m = beadMesh(c);
  beads.push({m, from:worldAt(G.ps, G.px, 1.5, new THREE.Vector3()), to:worldAt(t.s, t.x, 1.75 * t.sc + .2 + t.y, new THREE.Vector3()), t:0, dur:.42 + (t.s - G.ps) * .008, q:t, c, up:2.2});
  tone(660, .05, 'triangle', 990, .035); return true;
}
// The floats throw too: strands arc from the decks to the crowd on either side (they are not the rider's, nothing scores).
function kreweThrow(f){
  const r = pickA(f.riders), p = r.getWorldPosition(new THREE.Vector3()); p.y += 1.8;
  const s = f.s + rr(-8, 8), sd = Math.random() < .5 ? -1 : 1, x = sd * (XR + rr(.6, 2.5)), c = (Math.random() * 3) | 0;
  beads.push({m:beadMesh(c), from:p, to:worldAt(s, x, 2.04, new THREE.Vector3()), t:0, dur:.9, q:null, c, up:3});
}
function caught(b){
  const q = b.q; q.got = true;
  win('beads', 40, pickA(['CAUGHT!', 'BEADS!', 'NICE THROW!', 'GOT EM!', 'HAPPY MARDI GRAS!']), '#d8a8ff', q.s, q.x, 2.4);
  tone(880, .06, 'square', 0, .035); tone(1175, .09, 'square', 0, .035, .06);
  // the strand around the catcher's neck
  if (nN < 120){ const M = new THREE.Matrix4(); at(q.s); const p = tp.clone().addScaledVector(tr, q.x); p.y += 1.36 * q.sc + q.y; M.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .25 * q.sd, yawOf(tf), 0, 'YXZ')), new THREE.Vector3(q.sc, q.sc, q.sc * 1.3)); neck.setMatrixAt(nN, M); neck.setColorAt(nN, new THREE.Color(MG[b.c])); nN++; neck.count = nN; neck.instanceMatrix.needsUpdate = true; neck.instanceColor.needsUpdate = true; }
}

export function buildParade(xs){
  TARGETS = []; beads = []; floats = []; nN = 0; throwT = 0; XS = xs || [];
  beadGeo = beadGeo || new THREE.TorusGeometry(.17, .03, 4, 14); beadMats = beadMats || MG.map(c => new THREE.MeshPhongMaterial({color:c, specular:'#ffffff', shininess:80}));
  neck = new THREE.InstancedMesh(new THREE.TorusGeometry(.15, .022, 4, 14), new THREE.MeshPhongMaterial({color:'#ffffff', specular:'#ffffff', shininess:80}), 120); neck.count = 0; neck.setColorAt(0, new THREE.Color('#ffffff')); neck.frustumCulled = false; W.LG.add(neck);
  const LK = crowdLooks(), s0 = sAt(PARADE.k0), s1 = sAt(PARADE.k1); S0 = s0;
  crowd(s0, s1, 1, LK); crowd(s0, s1, -1, LK);
  // strands left lying in the street and over the lamps
  for (let s = s0; s < s1; s += rr(3, 7)){ fr(s, rr(-RH - .3, RH + .3), .02, rng() * 6); const c = pickA(MG); for (let i = 0; i < 7; i++) P('sph', c, Math.cos(i * .9) * .18, 0, Math.sin(i * .9) * .14, .03, .03, .03); }
  buildFloats();
  for (let i = 0; i < 4; i++) rng();   // the four kids who ran out for beads drew these (their shirts); still drawn, so the scenery after the parade stays put
  addZone({s0:s0 - 8, s1:s1 + 4, cd:.35, label:'BEADS', sub:'throw to raised hands', color:'#5a2a8a', glow:'#c98aff', banner:['MARDI GRAS PARADE! THROW BEADS', 'TO EVERYONE WITH THEIR HANDS UP.'], use:throwBeads, aim:aimBead});
}

export function tickParade(dt){
  const play = G.st === 'play';
  // floats roll down the middle of the street at a walk once the rider is near, krewe arms pump, strands fly to both crowds
  for (const f of floats){
    if (play && f.s - G.ps < 120 && f.s > S0 - 30) f.s -= 2.3 * dt;
    place(f.g, f.s, f.x, 0, Math.PI); f.h.s = f.s; f.ht.s = f.s - 7.6; f.t += dt;
    f.riders.forEach((r, j) => { r.rotation.z = Math.sin(f.t * 3 + j) * .08; r.position.y = .9 + Math.abs(Math.sin(f.t * 2.4 + j)) * .05; });
    if (play && Math.abs(f.s - G.ps) < 70 && (f.tt = (f.tt || 0) - dt) <= 0){ f.tt = rr(.35, .8); kreweThrow(f); }
  }
  // strands in the air
  for (const b of beads){
    if (b.done) continue; b.t += dt / b.dur; const t = Math.min(1, b.t);
    b.m.position.lerpVectors(b.from, b.to, t); b.m.position.y += Math.sin(Math.PI * t) * b.up; b.m.rotation.set(G.time * 11, G.time * 7, 0);
    if (t < 1) continue; b.done = true; W.LG.remove(b.m);
    if (b.q) caught(b);
  }
  if (beads.length > 60) beads = beads.filter(b => !b.done);
  void throwT; void noise; void board; void rr;
}
export const paradeStat = () => [TARGETS.filter(q => q.got).length, TARGETS.length];
export const paradePeek = () => ({targets:TARGETS.length, got:TARGETS.filter(q => q.got).length, floats:floats.length, fx:floats.map(f => f.x), fw:floats.map(f => f.h.w)});   // for tests
