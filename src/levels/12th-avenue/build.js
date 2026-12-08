// Assembles N 12th Ave: street, lots and landmarks per the Street View walk, trees per the canopy
// notes, a distant tree line, then the storm damage on top (the imagery is from before Isaias).
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, flushKit, buildKitTextures, showChunks, withOffset } from './kit.js';
import { stops, crossings } from './route.js';
import { buildStreet, signTextures, spans, inX, edge, LAY } from './street.js';
import { SOUTH } from './blocks-south.js';
import { ZONES, initBuildings, buildingTextures, lotFrame, car, sign, bucketTruck } from './buildings.js';
import { liveOak, uprooted, crape, sabal, magnolia, cedar, backdrop, shrub } from './flora.js';
import { makeSky } from './sky.js';

Object.assign(ZONES, SOUTH);
const COMMERCIAL = new Set(['pubcorner', 'cornerOff', 'stripRed', 'lotOffices', 'desotoW', 'retail', 'grocery', 'office', 'brickoff', 'brickoff2', 'strip', 'stripgreen', 'gas', 'salon', 'mansard', 'patio', 'pizza', 'mural', 'equip', 'metal', 'carts', 'daycare', 'school', 'castle', 'civic', 'apts', 'ballfield']);
export const DMG = 1;                         // storm damage level for this street (0 = Street View as-is)
export let XS = [], ST = [], CANOPY = [];

// The food and drink spots (Adam: one item right as you pass the real place): [pickup, s, x, sign words].
// A beer at the bar just past Gonzalez (left), a beer at the brewery between Scott and Hatton (right),
// a taco at the cafe past Barcia (right), a beer at the tavern where the oak tunnel ends at Fairfield (left). Generic signs, no real names.
export function spots(){
  const x = W.rh - 1.5, at = (name, d = 0) => ST.find(st => st.x === name).s + d, mid = (a, b) => (at(a) + at(b)) / 2;
  return [['ipa', at('E GONZALEZ ST', 16), -x, 'BEER GARDEN'], ['ale', mid('E SCOTT ST', 'E HATTON ST'), x, 'BREWERY'], ['taco', mid('BARCIA DR', 'STOW AVE'), x, 'TACOS'], ['ipa', at('E FAIRFIELD DR', -26), -x, 'TAVERN']];
}

export function buildTwelfth(){
  const T = W.T, rh = W.rh, len = T.len, E = edge(rh);
  buildKitTextures(); signTextures(); buildingTextures();
  ST = stops(T); XS = crossings(ST);
  initBuildings({rh, E, dmg:DMG});
  buildStreet({rh, len, XS, ST, noWalk:[[ST[57].s - 6, ST[60].s + 4, 0]]});
  const SP = spans(XS, len), near = s => { let b = ST[0]; for (const st of ST) if (Math.abs(st.s - s) < Math.abs(b.s - s)) b = st; return b; };

  // lots: each stop's notes cover the stretch closest to it; runs break at intersections and merge when the zone repeats
  for (const sd of [-1, 1]){
    const key = sd < 0 ? 'L' : 'R';
    for (const sp of SP){
      const runs = [];
      for (let i = 0; i < ST.length; i++){
        const a = Math.max(sp.a, i ? (ST[i - 1].s + ST[i].s) / 2 : -30), b = Math.min(sp.b, i < ST.length - 1 ? (ST[i].s + ST[i + 1].s) / 2 : len + 40);
        if (b - a < 2) continue; const z = ST[i][key];
        if (runs.length && runs[runs.length - 1].z === z) runs[runs.length - 1].b = b; else runs.push({a, b, z});
      }
      for (const r of runs) if (ZONES[r.z]) ZONES[r.z](r.a, r.b, sd);
    }
  }
  // one-offs
  for (const st of ST){
    if (st.lm === 'bigoakL' || st.lm === 'bigoakR'){ const sd = st.lm === 'bigoakL' ? -1 : 1; const x = inX(XS, st.s - 10, 3) ? st.s + 2 : st.s - 8; liveOak(x, sd * (E.walk1 + 3), 1.6, 1, DMG); }
    if (st.lm === 'gates') ZONES.gates(st.s - 4, st.s + 10, -1);
    if (st.lm === 'marker'){ fr(st.s - 4, -(E.walk1 + .8)); P('box', '#6a6e72', 0, 1, 0, .1, 2, .1); P('box', sign('HISTORIC SITE', '#2a3a2a', '#e8dca8', 'bold 18px Georgia, serif'), 0, 2.1, 0, .9, .7, .06); }
    if (st.lm === 'boat'){ lotFrame(st.s + 6, 1, E.walk1 + 4); P('box', '#6a6e72', 0, .5, 0, 2, .15, 6.5); P('box', '#f2f2ee', .6, 1.2, -.3, 2.3, 1.1, 6.6, 0, 0, .55); P('box', '#2a4a8a', .6, 1.6, -.3, 2.32, .2, 6.62, 0, 0, .55); }
  }
  // trees by canopy level
  for (const sd of [-1, 1]) for (const sp of SP){
    let s = sp.a + rr(1, 5);
    while (s < sp.b - 1){
      const st = near(s), oak = st.oak, z = sd < 0 ? st.L : st.R, com = COMMERCIAL.has(z);
      const step = oak === 3 ? rr(7, 10) : oak === 2 ? rr(10, 15) : oak === 1 ? rr(13, 20) : rr(18, 26);
      if (oak === 3) liveOak(s, sd * rr(E.walk0 + .6, E.walk1 + 3), rr(1.05, 1.4), rr(.65, 1), DMG);
      else if (oak === 2 && com){ if (rng() < .5) crape(s, sd * (E.walk0 - 1), DMG); }
      else if (oak === 2){ if (rng() < .65) liveOak(s, sd * rr(E.walk1 + 2, E.walk1 + 7), rr(.95, 1.3), rr(.3, .8), DMG); else if (rng() < .5) sabal(s, sd * rr(E.walk1 + 1, E.walk1 + 5), DMG); else magnolia(s, sd * rr(E.walk1 + 3, E.walk1 + 7)); }
      else if (oak === 1){ const r = rng(); if (com){ if (r < .5) crape(s, sd * (E.walk0 - 1), DMG); else if (r < .7) sabal(s, sd * (E.walk0 - 1), DMG); }
        else if (r < .35) liveOak(s, sd * rr(E.walk1 + 3, E.walk1 + 8), rr(.8, 1.1), rr(.1, .4), DMG); else if (r < .65) crape(s, sd * rr(E.walk1 + 1, E.walk1 + 4), DMG); else if (r < .85) sabal(s, sd * rr(E.walk1 + 1, E.walk1 + 5), DMG); else cedar(s, sd * rr(E.walk1 + 2, E.walk1 + 6), rr(1, 1.6)); }
      else if (rng() < .4) crape(s, sd * rr(E.walk0 - 1.2, E.walk1 + 3), DMG);
      s += step;
    }
  }
  // the neighborhood beyond: back-row roofs and a tree line
  for (const sd of [-1, 1]) for (let s = -30; s < len + 40; s += rr(6, 10)){
    if (!inX(XS, s, 3) && rng() < .45){ fr(s, sd * rr(40, 48), 0, rr(-.2, .2)); const w = rr(8, 12), d = rr(8, 11), c = pickA(['#e8e2d4', '#c8b8a0', '#a85a48', '#d8d4cc']); P('box', c, 0, 1.6, 0, d, 3.2, w); P('cone4', pickA(['#4a4a4e', '#5a4a40', '#6a6a6e']), 0, 4.1, 0, (d + 1) / 1.414, 1.8, (w + 1) / 1.414); }
    backdrop(s, sd * rr(50, 68));
  }
  endCap(len, rh, E);
  if (DMG) damage(E, SP, len, rh);
  makeSky();
  // a sign board at each food and drink spot, facing the rider
  for (const [t, s, x, words] of spots()){ fr(s + 4, Math.sign(x) * (E.walk0 + .1), 0, Math.PI / 2); P('box', '#3a3c40', 0, 1.5, 0, .12, 3, .12); P('box', sign(words, t === 'taco' ? '#e8641a' : '#1f4a34', '#fff6d8'), 0, 3, 0, .14, 1.1, 3); }
  CANOPY = ST.map(st => [st.s, st.oak / 3]); W.stops = ST;   // test hook: photo stops by index (stop N in the zip = W.stops[N - 1])
  flushKit(W.LG); showChunks(-60, 300);
}

// Past Fairfield the track ends, but 12th keeps going north: draw the road, lawns, houses and trees
// straight ahead in the end frame so the view doesn't stop at a green void.
function endCap(len, rh, E){
  fr(len, 0);
  P('box', '#55575d', 0, -.005, -60, rh * 2, .01, 120); P('box', '#d8b23a', -.14, .01, -60, .1, .01, 120); P('box', '#d8b23a', .14, .01, -60, .1, .01, 120);
  for (const sd of [-1, 1]){ P('box', '#b3b1a8', sd * (rh + .1), .07, -60, .2, .14, 120); P('box', '#7f9a4f', sd * (rh + 35), .03, -60, 70, .04, 120); P('box', '#c9c6bd', sd * (E.walk0 + .75), .1, -60, 1.5, .04, 120); }
  for (let z = -8; z > -120; z -= rr(7, 12)) for (const sd of [-1, 1]){
    withOffset(sd * rr(E.walk1 + 2, E.walk1 + 6), z, () => liveOak(len, sd * .01, rr(.9, 1.3), rr(.3, .8), DMG));
    if (rng() < .7) withOffset(sd * (E.walk1 + 14), z - 4, () => { fr(len, 0); const c = pickA(['#e8e2d4', '#d6b8a8', '#c9d6c0', '#a85a48']); P('box', c, 0, 1.7, 0, 10, 3.4, 9); P('cone4', '#4a4a4e', 0, 4.2, 0, 11 / 1.414, 1.8, 10 / 1.414); });
    withOffset(sd * rr(40, 60), z, () => backdrop(len, 0));
  }
}
// Storm damage on top of the pre-storm street.
function damage(E, SP, len, rh){
  // leaves, twigs and moss blown into the gutters and across the lanes
  for (const sd of [-1, 1]) for (let s = 0; s < len; s += rr(.5, 1.4)){ if (inX(XS, s, 1)) continue; fr(s, sd * rr(rh - 1, rh - .15)); P('litter', pickA(['#5a6238', '#5e5440', '#6a6046', '#4e5832', '#6e6a58']), 0, .015, 0, rr(.25, .6) * 1.6, 1, rr(.3, .8) * 1.6, 0, rng() * 3, 0); }
  // shingles and siding scraps on lawns
  for (const sd of [-1, 1]) for (let s = 0; s < len; s += rr(2, 5)){ fr(s, sd * rr(E.walk1 + 1, E.walk1 + 16)); P('box', pickA(['#3e3e42', '#4a4038', '#e8e4da', '#5a5a5e']), 0, .08, 0, rr(.25, .45), .03, rr(.2, .32), rr(-.2, .2), rng() * 3, 0); }
  // oaks the storm pulled out of the ground (in back yards and side yards, clear of the road)
  for (const [i, sd] of [[13, 1], [21, -1], [27, 1], [45, -1], [55, 1], [59, 1]]) uprooted(ST[i].s + rr(-3, 3), sd * (E.walk1 + rr(14, 20)), rr(.9, 1.2));
  // a car under a big limb
  for (const [i, sd] of [[20, 1], [56, -1]]){ lotFrame(ST[i].s + 4, sd, E.walk1 + 9); car(0, 0, Math.PI / 2, '#b8bcc0', false); seg('#4a4038', -3, 2.4, -2, 3, .9, 2.2, .35, .22); P('blob', '#46652f', 2, 1.6, 1.6, 2.2, 1.1, 2.2); P('blob', '#3c5a2a', -1, 2.3, -.5, 1.6, .9, 1.6); }
  // utility crews parked on side streets: bucket truck + cones
  for (const name of ['E LEE ST', 'E HATTON ST', 'BARCIA DR']){
    const x = XS.find(q => q.name === name); if (!x) continue; const sd = name === 'E HATTON ST' ? -1 : 1;
    fr(x.s - 1.6, sd * (rh + 14), 0, Math.PI / 2); bucketTruck();
    for (const k of [-4, 4]) P('cone', '#ff6a1a', sd * 1.6, .35, k, .22, .7, .22);
  }
  // brush piles stacked along the side streets (not flaggable: the claw trucks get those later)
  for (const x of XS){ if (x.big) continue; for (const sd of [-1, 1]) for (let k = 0; k < 2; k++){ if (rng() < .4) continue; fr(x.s + (k ? 1 : -1) * (x.hw + 1.6), sd * rr(rh + 9, rh + 26), 0, Math.PI / 2); for (let i = 0; i < 6; i++) seg(pickA(['#4a4038', '#5a4a3a']), rr(-1.5, 1.5), .2, rr(-.5, .5), rr(-1.5, 1.5), rr(.4, 1.1), rr(-.5, .5), .09); for (let i = 0; i < 4; i++) P('blob', pickA(['#5a6a34', '#46652f', '#7a7442']), rr(-1.4, 1.4), rr(.4, .9), rr(-.4, .4), rr(.6, .9), .5, rr(.6, .9)); } }
  // blue tarps and roofing debris in a few corner yards (kept off the curb so they don't read as flaggable piles)
  for (let i = 0; i < 6; i++){ const st = ST[(i * 9 + 4) % ST.length], sd = i % 2 ? 1 : -1; fr(st.s + rr(-2, 2), sd * (E.walk1 + rr(6, 8))); P('box', '#2a64c8', 0, .15, 0, 1.6, .25, 2.4, rr(-.2, .2), rng() * 3, 0); P('box', '#e8e4da', .2, .45, .3, 1.2, .1, 1.8, .2, .5, 0); }
}
export { showChunks };
