// Assembles W Jackson St: the street, what the Street View drive saw on each side stop by stop, the trees,
// the neighborhood beyond, then Hurricane Isaias on top (the imagery is from before the storm).
import { buildCameras } from './cameras.js';
import { buildRiders } from './riders.js';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, flushKit, buildKitTextures, showChunks, withOffset } from '../12th-avenue/kit.js';
import { signTextures, inX, edge } from '../12th-avenue/street.js';
import { initBuildings, buildingTextures, lotFrame, car, bucketTruck } from '../12th-avenue/buildings.js';
import { liveOak, uprooted, sabal, backdrop } from '../12th-avenue/flora.js';
import { makeSky } from '../12th-avenue/sky.js';
import { initRoute, sAt, stopAt, crossings, RAIL, LAST } from './route.js';
import { buildStreet, sideSpans } from './street.js';
import { ZONES, jacksonTextures, clubTextures, board, bigBoard, boatTrailer, chicken, plySign } from './zones.js';

export const DMG = 1.25;                       // storm damage: this side of town took it harder and is getting fixed slower
// [from stop, to stop, south side (rider's left), north side (rider's right)]
const TABLE = [
  [1.15, 2, 'vacantOak', 'store'], [2, 3, 'shotgun', 'shotgun'], [3, 5, 'shotgun', 'picketOak'], [5, 7, 'infill', ''], [5, 5.9, '', 'oldshot'], [5.9, 7, '', 'churchLawn'],
  [7, 9, 'picketMix', 'overgrownHouse'],
  [9, 10, 'fourplex', 'brick2'], [10, 11, 'palmlot', 'shotgunBrick'], [11, 12, 'derelict', 'church1'], [12, 13, 'vacantOak', 'picket'], [13, 14, 'tudor', 'whitebrick'], [14, 15, 'bungVine', 'overgrown'],
  [15, 16, 'ranchSide', 'infillSale'], [16, 17, 'shotgunJunk', 'construction'],
  [17, 18, 'galleryOne', 'abandoned'], [18, 19, 'dirtlot', 'abandoned'], [19, 21, 'slabLot', 'ballfield'], [21, 23, 'shotgun', 'church2'], [23, 25, 'picket', 'awning'], [25, 27, 'shotgun', 'victWall'],
  [27, 29, 'cemetery', ''], [27, 27.9, '', 'warehouse'], [27.9, 29, '', 'paceLot'],
  [29, 31, 'newbb', 'stucchurch'], [31, 33, 'shotgun', 'bigoakLot'], [33, 37, 'school', 'habitat'], [37, 39, 'worn', 'wornOaks'], [39, 42, 'church3', 'wornOaks'], [42, 45, 'carlot', 'wornOaks'],
  [45, 49, 'shotgun', 'gas'], [49, 54, 'overgrown', 'ranchMag'], [54, 61.5, 'worn', 'wornOaks'], [61.5, 65, 'corridor', 'corridor'], [65, 69, 'thicket', 'chapel'], [69, 71, 'wall', 'overgrown'],
  [71, 74, 'oldstation', 'cottSand'], [74, 77, 'truckRental', 'worn'], [77, 81, 'thicket', 'worn'], [81, 85, 'woodfence', 'wornOaks'], [85, 87.5, 'worn', 'contractor'], [87.5, 90, 'vacantOak', 'slavic'], [90, 93, 'tractors', 'wornOaks'],
  [93, 94.1, 'chainCott', 'tanApts'], [94.1, 95.1, '', 'tudorPink'], [94.1, 95.6, 'foodmart', ''], [95.1, 96.15, '', 'worn3'], [95.6, 97.1, 'sandlotJ', ''], [96.15, 97.75, '', 'clubhouse'], [97.1, 98, 'hedgeLot', ''],
  [98, 98.75, 'barred', 'boardfence'], [98.75, 99.35, 'railbrush', 'railbrush'], [99.35, 100.6, 'mobile', 'storageChain'], [100.6, 102, 'stump', 'storageTan'],
  [102, 104.6, 'carlot2', ''], [102, 103.4, '', 'welding'], [103.4, 104.6, '', 'stripOpen'], [104.6, 105.6, 'overflow', 'smallhouses'], [105.6, 106.7, 'ice', 'storageRed'], [106.7, 107.6, 'greySale', 'oakHouse'],
  [107.6, 110, 'oldgas', ''], [107.6, 108.5, '', 'ranchChain'], [108.5, 110, '', 'gasGreen'], [110, 110.7, 'tires', 'gasRed'], [110.7, LAST, 'slabOak', 'tanBlock'],
];
// Canopy by stretch: [from stop, to stop, 0 open sky .. 3 oaks arching over the road]. Trees the zones plant are on top of this.
const OAKS = [[1, 9, 1], [9, 17, 1], [17, 23, 0], [23, 29, 1], [29, 31, 0], [31, 33, 2], [37, 45, 3], [49, 61, 3], [65, 69, 2], [77, 93, 2], [93, 95, 2], [99.5, 101.8, 3], [104.6, 108, 1]];
// [stop, side, headline, small lines, bottom strip, background, lettering, accent]. Every name and office is made up
// (the county has five districts, so there is no District 6), and none of it is about a real person.
const BILLBOARDS = [
  [24.5, 1, 'RE-ELECT BUCK MULLET', ['COUNTY COMMISSION, DISTRICT 6', '"THE DEBRIS IS ON THE SCHEDULE."'], 'PAID FOR BY FRIENDS OF THE SCHEDULE', '#12325c', '#ffffff', '#e8b21a'],
  [35, -1, 'CITY HALL IS LISTENING', ['PLEASE HOLD. YOUR CALL IS IMPORTANT.', 'ESTIMATED WAIT: 6 TO 8 WEEKS'], 'A MESSAGE FROM THE OFFICE OF MESSAGES', '#f2efe6', '#1a1a1a', '#b8322a'],
  [71.5, 1, 'PAT A. BACK FOR MAYOR', ['"I WILL FORM A COMMITTEE', 'TO STUDY THE POTHOLE."'], 'BOLD LEADERSHIP, PENDING REVIEW', '#7a1418', '#ffffff', '#f2efe6'],
  [102.8, -1, 'YOUR TAX DOLLARS AT REST', ['THIS ROAD: RESURFACING SOON SINCE 2009'], 'COUNTY ROAD DEPARTMENT', '#e8b21a', '#1a1a1a', '#1a1a1a'],
];
export let XS = [], NOPILE = [];

export function buildJackson(){
  const rh = W.rh, len = W.T.len, E = edge(rh);
  buildKitTextures(); signTextures(); buildingTextures(); jacksonTextures(); clubTextures();
  initRoute(); XS = crossings(); initBuildings({rh, E, dmg:DMG});
  buildStreet({rh, len, XS});
  const rail = sAt(RAIL); NOPILE = [[rail - 9, rail + 9, 0], [-20, sAt(1) + 6, 0]];
  // each row fills its stretch, cut at the cross streets on that side
  for (const [k0, k1, L, R] of TABLE) for (const [z, sd] of [[L, -1], [R, 1]]){
    if (!z) continue; const a = sAt(k0), b = k1 >= LAST ? len + 6 : sAt(k1);
    for (const sp of sideSpans(XS, len, sd)){ const a2 = Math.max(a, sp.a), b2 = Math.min(b, sp.b); if (b2 - a2 > 4.5) ZONES[z](a2, b2, sd); }
  }
  // street trees by canopy level
  for (const [k0, k1, lv] of OAKS) for (const sd of [-1, 1]){
    if (!lv) continue; const a = sAt(k0), b = Math.min(len + 40, k1 > LAST ? len + 40 : sAt(k1));
    for (let s = a + rr(1, 6); s < b; s += lv === 3 ? rr(12, 16) : lv === 2 ? rr(13, 19) : rr(20, 30)){
      if (inX(XS, s, 4) || Math.abs(s - rail) < 12) continue;
      if (lv === 3) liveOak(s, sd * rr(E.walk0 + .5, E.walk1 + 2.5), rr(1.2, 1.6), rr(.8, 1.1), DMG * .6);
      else if (rng() < .7) liveOak(s, sd * rr(E.walk1 + 2, E.walk1 + 6), rr(1, 1.4), rr(.3, .8), DMG * .7); else sabal(s, sd * rr(E.walk1 + 1, E.walk1 + 4), DMG);
    }
  }
  // the neighborhood beyond: back-row roofs (more than a few under tarps) and a tree line
  for (const sd of [-1, 1]) for (let s = -30; s < len + 50; s += rr(6, 10)){
    if (!inX(XS, s, 3) && rng() < .4){ fr(s, sd * rr(42, 50), 0, rr(-.2, .2)); const w = rr(7, 11), d = rr(8, 11), c = pickA(['#d9d3c2', '#c9c2ae', '#b8c4b4', '#a85a48', '#d2c3a8']); P('box', c, 0, 1.6, 0, d, 3.2, w); P('cone4', pickA(['#4a4a4e', '#5a4a40', '#6a6a6e']), 0, 4.1, 0, (d + 1) / 1.414, 1.8, (w + 1) / 1.414); if (rng() < .5) P('box', 'tarp', -d * .2, 4.2, 0, d * .5, .06, w * .5, 0, 0, .5); }
    backdrop(s, sd * rr(54, 70));
  }
  buildCameras(rh); buildRiders(rh);
  // billboards (no rng, so adding one moves nothing else): two steel posts and a face turned toward the oncoming rider
  for (const [k, sd, head, sub, tag, bg, fg, ac] of BILLBOARDS){
    lotFrame(sAt(k), sd, E.walk1 + 7.5); const ry = sd * .62;
    for (const z of [-2.3, 2.3]) P('cyl', '#5a5e66', Math.sin(ry) * z * 0, 3.1, z, .16, 6.2, .16);
    P('box', '#3a3c40', 0, 6.3, 0, .3, .2, 8.4, 0, ry, 0); P('box', bigBoard(head, sub, tag, bg, fg, ac), -.2, 8.1, 0, .12, 3.5, 8, 0, ry, 0); P('box', '#2a2c30', -.06, 8.1, 0, .14, 3.7, 8.2, 0, ry, 0);
  }
  endCap(len, rh, E);
  damage(E, len, rh);
  makeSky(undefined, { cover:.5 });
  W.sv = {sAt, stopAt};                          // test hook: photo N of the drive is at W.sv.sAt(N)
  flushKit(W.LG); showChunks(-60, 300);
}

// Past the last stop Jackson St keeps going west under the oaks: draw it on so the ride does not end at a void.
function endCap(len, rh, E){
  fr(len, 0);
  P('box', '#55575d', 0, -.005, -70, rh * 2, .01, 140); for (const k of [-.14, .14]) P('box', '#cfa838', k, .01, -70, .1, .01, 140);
  for (const sd of [-1, 1]){ P('box', '#b3b1a8', sd * (rh + .1), .07, -70, .2, .14, 140); P('box', '#7f9a4f', sd * (rh + 40), .03, -70, 80, .04, 140); }
  for (let z = -6; z > -100; z -= rr(12, 16)) for (const sd of [-1, 1]){ withOffset(sd * rr(E.walk0 + .5, E.walk1 + 3), z, () => liveOak(len, sd * .01, rr(1.2, 1.6), rr(.8, 1.1), DMG * .5)); withOffset(sd * rr(46, 60), z, () => backdrop(len, 0)); }
}

// A big oak the storm put on its side, since cut back from the road: the root plate still standing, the trunk
// sawn off clean, the rounds stacked beside it. It stays behind the sidewalk so it never reads as a curb pile.
export function sawnOak(s, x, sz = 1){
  const sd = Math.sign(x), bark = pickA(['#5a4a3e', '#4e4238', '#62524a']); fr(s, x, 0, rr(-.25, .25) + (sd > 0 ? 0 : Math.PI));
  P('disc', '#3b2f24', 0, .075, 0, 1.9 * sz, 1, 1.9 * sz);                                             // the hole it came out of
  P('cyl', '#4a3a2a', 0, 1.25 * sz, 0, 1.6 * sz, .55, 1.6 * sz, 0, 0, Math.PI / 2);                  // root plate, standing up
  for (let i = 0; i < 7; i++){ const a = i / 7 * 6.28; seg('#5a4834', -.3, 1.25 * sz, 0, -.9, 1.25 * sz + Math.cos(a) * 1.8 * sz, Math.sin(a) * 1.8 * sz, .09, .03); }
  for (let i = 0; i < 4; i++) P('ico', '#4a3a2a', -.45, rr(.4, 2) * sz, rr(-1.2, 1.2) * sz, .35, .3, .35);
  const L = rr(3.2, 4.6) * sz, r = .55 * sz, tilt = rr(.03, .12);
  seg(bark, .2, 1.15 * sz, 0, .2 + L, 1.15 * sz - L * tilt, rr(-.4, .4), r, r * .92, 'bough');
  P('cyl', '#d8b888', .2 + L + .02, 1.15 * sz - L * tilt, 0, r * .9, .05, r * .9, 0, 0, Math.PI / 2); P('cyl', '#b89462', .2 + L + .05, 1.15 * sz - L * tilt, 0, r * .45, .05, r * .45, 0, 0, Math.PI / 2);   // the fresh cut and its rings
  for (let i = 0; i < 2; i++){ const t = rr(.35, .8); seg(bark, .2 + L * t, 1.3 * sz, 0, .2 + L * t + rr(.2, .6), 1.9 * sz, (i ? 1 : -1) * rr(.8, 1.3), r * .4, r * .36, 'bough'); P('cyl', '#d8b888', .2 + L * t + .4, 1.95 * sz, (i ? 1 : -1) * 1.1, r * .34, .04, r * .34); }
  const n = 3 + (rng() * 3 | 0); for (let i = 0; i < n; i++){ const rx = .2 + L + 1 + (i % 2) * .9, rz = rr(-1.4, 1.4), rad = r * rr(.75, .95); P('cyl', bark, rx, .32, rz, rad, .64, rad); P('cyl', '#d8b888', rx, .65, rz, rad * .92, .02, rad * .92); }
  P('litter', '#d8c08a', .2 + L + .6, .09, 0, 1.8, 1, 1.6);                                            // sawdust
}

// Storm damage, and the weeks after it, on top of the pre-storm street.
function damage(E, len, rh){
  const rail = sAt(RAIL), clear = (s, pad = 3) => !inX(XS, s, pad) && Math.abs(s - rail) > 10;
  // leaves, twigs and sand in the gutters and across the lanes
  for (const sd of [-1, 1]) for (let s = 0; s < len + 30; s += rr(.5, 1.3)){ if (inX(XS, s, 1)) continue; fr(s, sd * rr(rh - 1.1, rh - .1)); P('litter', pickA(['#5a6238', '#5e5440', '#6a6046', '#4e5832', '#b8a880', '#6e6a58']), 0, .015, 0, rr(.25, .7) * 1.6, 1, rr(.3, .9) * 1.6, 0, rng() * 3, 0); }
  for (let s = sAt(93); s < len; s += rr(5, 11)){ fr(s, rr(-rh, rh)); P('drift', '#cbbd9a', 0, .02, 0, rr(.5, 1.2), 1, rr(.8, 2), 0, rng() * 3, 0); }
  // shingles, siding and sheet metal on the lawns
  for (const sd of [-1, 1]) for (let s = 0; s < len; s += rr(2, 4.5)){ fr(s, sd * rr(E.walk1 + 1.5, E.walk1 + 16)); P('box', pickA(['#3e3e42', '#4a4038', '#e8e4da', '#5a5a5e', '#8c9196', '#b0704a']), 0, .09, 0, rr(.25, .9), .03, rr(.2, .6), rr(-.2, .2), rng() * 3, 0); }
  // the big oaks that went over, sawn back from the road (Adam: uprooted trunks, pushed over and sawed off, all along the street)
  let sd = 1; for (let k = 2.5; k < LAST; k += k < 45 ? rr(2.2, 3.4) : k < 92 ? rr(7, 11) : rr(1.6, 2.4)){ const s = sAt(k) + rr(-3, 3); if (!clear(s, 7)) continue; sawnOak(s, sd * (E.walk1 + rr(2.2, 4.5)), rr(.9, 1.25)); sd = -sd; }
  for (let k = 6; k < LAST; k += rr(9, 15)){ const s = sAt(k); if (clear(s, 8)) uprooted(s, (rng() < .5 ? -1 : 1) * (E.walk1 + rr(15, 22)), rr(.9, 1.2)); }
  // a car under a limb, and bucket trucks working the side streets
  for (const [k, d] of [[12.5, -1], [40, 1], [94.6, 1]]){ lotFrame(sAt(k), d, E.walk1 + 9); car(0, 0, Math.PI / 2, '#b8bcc0', false); seg('#4a4038', -3, 2.4, -2, 3, .9, 2.2, .35, .22); P('blob', '#46652f', 2, 1.6, 1.6, 2.2, 1.1, 2.2); P('blob', '#3c5a2a', -1, 2.3, -.5, 1.6, .9, 1.6); }
  for (const [name, d] of [['N D ST', 1], ['N K ST', -1], ['N T ST', 1], ['N OLD CORRY FIELD RD', -1]]){ const x = XS.find(q => q.name === name); fr(x.s - 1.5, d * (rh + 15), 0, Math.PI / 2); bucketTruck(); for (const k of [-4, 4]) P('cone', '#ff6a1a', d * 1.6, .35, k, .22, .7, .22); }
  // signs of the weeks since: bandit signs on the verge, hand-painted plywood, boats and chickens where the drive had none
  const BANDIT = [['WE BUY', 'HOUSES', 'CASH'], ['ROOF', 'REPAIR', 'CALL NOW'], ['TREE', 'REMOVAL', 'CHEAP'], ['CASH FOR', 'HOUSES', 'ANY SHAPE'], ['TARPS', 'INSTALLED']]; let bi = 0;
  for (let k = 4; k < LAST; k += rr(5, 9)){ const s = sAt(k) + 2, d = bi % 2 ? 1 : -1; if (!clear(s)) continue; fr(s, d * (E.walk0 - .8), 0, d > 0 ? 0 : Math.PI); for (const z of [-.25, .25]) P('cyl', '#b8bcc0', 0, .4, z, .012, .8, .012); P('box', board(BANDIT[bi % BANDIT.length], pickA(['#f2e23a', '#f2f2ee', '#ff8a2a']), '#111111', 'Arial, Helvetica, sans-serif'), 0, .8, 0, .03, .5, .7, 0, .5, 0); bi++; }
  for (const [k, d, x] of [[26.3, -1, 7], [58, 1, 8], [100.2, -1, 4]]){ lotFrame(sAt(k), d, E.walk1 + x); boatTrailer(0, 0, rr(-.3, .3)); }
  for (const [k, d] of [[10.4, -1], [36, 1], [96.6, -1], [104.2, 1]]){ lotFrame(sAt(k), d, E.walk1 + 2.5); for (let i = 0; i < 4; i++) chicken(rr(-1.5, 1.5), rr(-3, 3)); }
  for (const [k, d, lines] of [[22.4, -1, ['STILL NO', 'POWER', 'DAY 12']], [43.5, 1, ['THANK YOU', 'LINEMEN']], [107.2, -1, ['STILL NO', 'POWER', 'DAY 12']]]){ lotFrame(sAt(k), d, E.walk1 + 1.8); plySign(0, 0, lines); }
}
export { showChunks };
