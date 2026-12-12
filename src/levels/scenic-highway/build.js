// Assembles Scenic Highway: terrain and road, what the Street View drive saw on each side mile by
// mile, the featured places, then Hurricane Isaias on top (the imagery is from before the storm).
import { W } from '../../state.js';
import { rng, rr, pickA, seeded, useRng, burn } from '../../rng.js';
import { at, tp } from '../../world/track.js';
import { P, seg, fr, flushKit, buildKitTextures, showChunks, setLift, setClip } from '../12th-avenue/kit.js';
import { initBuildings, buildingTextures, lotFrame, car } from '../12th-avenue/buildings.js';
import { uprooted, backdrop } from '../12th-avenue/flora.js';
import { makeSky } from '../12th-avenue/sky.js';
import { initRoute, sAt, landR } from './route.js';
import { initTerrain, buildTerrain, buildRoad, groundY, edge, R, onBayou, onI10, inBayou, poles, sideRoad, guardrail } from './terrain.js';
import { ZONES, warn, slash } from './zones.js';
import { i10Textures, i10Stretch } from './i10.js';
import { cervTextures, cervantes, stopS } from './cervantes.js';
import { buildAction } from './action.js';
import { landmarkTextures, runningWild, appleMarket, bayBluffs, chimneyPark, redBluff, tajMahal, startCap, endCap, messageBoard, peanutStand, chevrons, signals } from './landmarks.js';

export const DMG = 1;                          // storm damage level (0 = Street View as-is, for comparing with the photos)
// [from mile, to mile, left side, right side]: zone names from zones.js ('' = a featured place builds here).
// A number stands for roadside that cervantes.js now builds: it is how many random numbers the old roadside there used
// to draw, and they are still drawn and thrown away, so every pile and hazard on the street stays where it was.
const TABLE = [
  [0, .26, 'cervL', 'cervR'], [.26, .335, 1577, 358], [.5, .6, 800, 665], [.6, .77, 322, 465],
  [.77, .815, 'tanOffice', 'blueShops'], [.815, .9, '', 'blueShops'], [.9, .97, 'redRoof', 'billboardR'], [.97, 1.2, 'oakLot', 'apartments'], [1.2, 1.45, 'fenceHouses', 'apartments'],
  [1.45, 1.6, '', 'sandlot'], [1.6, 2, 'fenceCanopy', 'fenceCanopy'], [2, 2.16, 'bluffHouses', 'bayPines'], [2.16, 3.05, 'bluffHouses', 'bluffScrub'],
  [3.05, 3.2, 'cemetery', 'oakWoods'], [3.2, 3.33, 'cemetery', ''], [3.33, 3.85, 'ranchLawns', 'oakWoods'], [3.85, 4.25, 'gateHouses', 'overlook'],
  [4.25, 4.6, 'scrubPines', 'scrubPines'], [4.6, 5.05, 'clearzone', 'marsh'], [5.05, 5.3, 'woods', ''], [5.3, 5.66, 'woods', 'ironLawn'], [5.66, 5.84, 'lawnOaks', ''],
  [5.84, 6.1, 'construction', 'guardWoods'], [6.1, 6.9, 'picketLawns', 'guardWoods'],
  [8, 8.2, 'bank', 'bayIron'], [8.2, 8.5, 'housesOaks', 'bayOaks'], [8.5, 8.75, 'woods', 'cypressPoint'],
  [8.75, 9.4, 'housesOaks', 'guardWoods'], [9.4, 9.67, 'palmWall', 'scrubR'], [9.67, 9.7, 'palmWall', ''], [9.7, 9.82, 'guardWoods', ''], [9.82, 10.45, 'brickRanch', 'overgrown'], [10.45, 10.7, 'woods', 'lawn'],
];
// Side streets the drive passed: [mile, side, name]
const SIDE = [[.57, -1, 1], [2.12, -1, 'HYDE PARK RD'], [2.69, -1, 'LOGAN DR'], [6.07, -1, 'CREIGHTON RD'], [5.15, -1, 'LANGLEY AVE']];
export let NOPILE = [];                        // [s0, s1, side (0 = both)] where curb piles can't sit

export const PEANUTS = 3.95;   // route mile of the boiled peanut stand (the overlook on the bluff, right side)
export function buildScenic(){
  const rh = W.rh, len = W.T.len, E = edge(rh);
  buildKitTextures(); buildingTextures(); landmarkTextures(); i10Textures(); cervTextures();
  initRoute(); initTerrain(); initBuildings({rh, E, dmg:DMG});
  buildTerrain(); buildRoad(); setLift(groundY);
  NOPILE = [[R.br0 - 4, R.br1 + 4, 0], [R.sigS + 14, R.sigN - 14, 0]];
  // cervantes.js owns the roadside from just short of 19th Ave to mile .77: whatever the old zones would put there is left out
  const C0 = sAt(.19), C1 = sAt(.77), mine = (s, x) => s > C0 - (x < 0 ? 10 : 42) && s < C1;
  setClip(mine);
  for (const [m0, m1, L, Rt] of TABLE){ const a = sAt(m0), b = Math.min(len + 20, sAt(m1)); for (const [z, sd] of [[L, -1], [Rt, 1]]){ if (typeof z === 'number') burn(z); else if (z) ZONES[z](a, b, sd); } }
  setClip(null);
  for (const [m, sd, name] of SIDE){ const s = sAt(m); if (typeof name === 'number') burn(name); else sideRoad(s, sd, m === 5.15 || m === 6.07 ? 10 : 7, 80, 'asph', 'blade:' + name); NOPILE.push([s - 7, s + 7, sd]); }
  // the featured places
  startCap(sAt(0) + 9); NOPILE.push([sAt(0), sAt(0) + 18, 0]);
  burn(1219); { const main = useRng(seeded(1909)); cervantes(); useRng(main); }   // the old bridge drew 1219
  runningWild(sAt(.855), -1);
  messageBoard(sAt(.97) + 15, rh + 4); chevrons(sAt(.93), sAt(1.02), rh + 2.6);
  appleMarket(sAt(1.515), -1);
  bayBluffs(sAt(3.265), 1);
  signals(sAt(5.15), 5.5, 'LANGLEY AVE'); chimneyPark(sAt(5.185), 1); NOPILE.push([sAt(5.15) - 9, sAt(5.15) + 9, 0]);
  redBluff(sAt(5.745), 1); signals(sAt(6.07), 5.5, 'SCENIC HWY'); NOPILE.push([sAt(6.07) - 9, sAt(6.07) + 9, 0]);
  // mile 6.9 to 8: the park and ride, the gas station and dairy bar, the I-10 interchange and on to the townhouses (i10.js)
  NOPILE.push(...i10Stretch());
  tajMahal(sAt(9.72), 1);
  endCap();
  // gravel pull-off on the bluff (photo 42), curve warnings (photos 38, 40)
  peanutStand(sAt(PEANUTS) + 4, E.walk1 + 3.2); NOPILE.push([sAt(PEANUTS) - 8, sAt(PEANUTS) + 14, 1]);
  { const s = sAt(4.21); for (let k = -9; k <= 9; k += 3){ fr(s + k, E.walk1 + 3.6); P('disc', pickA(['#bdb6a4', '#c8c0ac', '#b0aa9a']), 0, .05, 0, 3.4, 1, 3.4); } }
  warn(sAt(3.62), E.walk1 + 1, 'curve'); chevrons(sAt(4.04), sAt(4.1), E.walk1 + 2.6); warn(sAt(6.87), E.walk1 + 1, 'signal');
  // power lines: both sides on Cervantes, the inland side along Scenic (the bay side from Apple Market to Hyde Park)
  const runs = [[4, R.br0 - 6, -1], [R.br1 + 8, sAt(1.45), 1], [R.br1 + 8, sAt(.97), -1], [sAt(1.45), sAt(2.1), 1], [sAt(2.1), sAt(6.9), -1], [sAt(6.9), R.sigS - 20, 1], [R.sigN + 22, sAt(7.5), 1], [sAt(7.5), len - 10, -1]];
  setClip(s => s > R.z0 - 2 && s < R.z1 + 2);              // no poles in the lanes that swing out at the bridge
  for (const [a, b, sd] of runs) poles(a, b, sd * (E.walk1 + .7), 27);
  setClip(inBayou);
  W.sv = {sAt, R, stopS};                              // test hook: screenshot scripts place the camera by route mile
  farShores(len);
  if (DMG) damage(E, len, rh, mine);
  setClip(null);
  NOPILE.push(...buildAction());                     // bike lane, gawkers, line crews, leaning poles, puddles (action.js; its own random stream)
  setLift(null); makeSky('#c3d2dc', { cover:.4 });            // below the horizon is bay haze, not lawn
  flushKit(W.LG); showChunks(-80, 380);
}

// What you see past the lots: a tree line inland, and tree lines on the far banks of the bayou.
function farShores(len){
  for (let s = -30; s < len + 20; s += rr(5, 8)){ if (onBayou(s, -4) || (s > R.sigS - 20 && s < R.sigN + 20)) continue; backdrop(s, -rr(58, 100)); if (landR(s) > 70) backdrop(s, rr(58, 80)); }
  for (const s of [R.br0 - 6, R.br1 + 6]) for (let x = 20; x < 260; x += rr(5, 8)){ backdrop(s + rr(-4, 4), -x); if (x < 120 || s > R.br1) backdrop(s + rr(-4, 4), x); }
}
// Storm damage on top of the pre-storm road.
function damage(E, len, rh, mine){
  // leaves, pine straw and sand blown across the lanes and into the gutters
  for (const sd of [-1, 1]) for (let s = 0; s < len; s += rr(.6, 1.6)){ if (onBayou(s) || onI10(s)) continue; fr(s, sd * rr(rh - 1.1, rh + .6)); P('litter', pickA(['#5a6238', '#6e5e40', '#8a7448', '#4e5832', '#c8b88a', '#7a6a48']), 0, .035, 0, rr(.25, .7) * 1.6, 1, rr(.3, .9) * 1.6, 0, rng() * 3, 0); }
  // sand washed over the road on the low stretch by the marsh, and wrack on the shoulder
  for (let s = sAt(4.62); s < sAt(4.95); s += rr(4, 9)){ fr(s, rr(-rh, rh)); P('drift', '#cbbd9a', 0, .02, 0, rr(.5, 1.3) * 1.3, 1, rr(.8, 2) * 1.3, 0, rng() * 3, 0); if (rng() < .3){ fr(s, rh + rr(3, 9)); P('box', pickA(['#8a7a62', '#6a5a46']), 0, .15, 0, rr(.15, .3), .1, rr(1.5, 3.5), 0, rng() * 3, 0); } }
  // shingles, siding and sheet metal scattered over the lawns (well back from the curb)
  for (const sd of [-1, 1]) for (let s = 0; s < len; s += rr(3, 7)){ if (onBayou(s) || onI10(s, 20)) continue; const x = rr(E.walk1 + 5, E.walk1 + 20); if (sd > 0 && x > rh + landR(s) - 2) continue; fr(s, sd * x); P('box', pickA(['#3e3e42', '#4a4038', '#e8e4da', '#5a5a5e', '#8c9196', '#2a64c8']), 0, .1, 0, rr(.3, 1.2), .04, rr(.25, .8), rr(-.2, .2), rng() * 3, 0); }
  // big trees down in yards and woods (cervantes.js places its own)
  setClip(mine);
  for (let m = .2; m < 10.4; m += rr(.25, .5)){ const s = sAt(m), sd = rng() < .7 ? -1 : 1; if (onBayou(s, 10) || onI10(s, 40)) continue; if (sd > 0 && landR(s) < 30) continue; uprooted(s, sd * (E.walk1 + rr(14, 22)), rr(.9, 1.2)); }
  setClip(inBayou);
  // utility crews and bucket trucks staged on side streets
  for (const m of [2.12, 2.69]){ fr(sAt(m) - 1.6, -(rh + 16), 0, Math.PI / 2); P('box', '#f2f2ee', 0, 1.5, 0, 2.4, 2, 7); P('box', '#f2f2ee', 0, 1.3, -4.2, 2.3, 1.7, 1.7); P('box', 'glass', 0, 1.7, -5.06, 2, .7, .06); P('box', '#e8b020', 0, 2.65, -4.2, .9, .15, .3); seg('#f2f2ee', 0, 2.6, 2, 0, 7.5, -1, .18); P('box', '#f2f2ee', 0, 7.9, -1.4, .9, .9, .9); for (const k of [-4, 4]) P('cone', '#ff6a1a', -1.6, .35, k, .22, .7, .22); for (const k of [-1, 1]) for (const z of [-2.8, 2.6]) P('cyl', '#1a1a1a', k * 1.1, .45, z, .45, .3, .45, 0, 0, Math.PI / 2); }
  // boats the surge carried off: one in the marsh, one in the pines above the beach
  for (const [m, x, col] of [[4.78, 16, '#f2f2ee'], [8.3, 12, '#9ab4c8']]){ fr(sAt(m), x + rh, 0, rr(.3, 1)); P('box', col, 0, .7, 0, 2.2, 1, 6.5, 0, 0, .45); P('box', '#e8e4d8', .3, 1.4, .5, 1.5, .6, 2.6, 0, 0, .45); }
}
export { showChunks };
