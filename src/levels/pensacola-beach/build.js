// Assembles Pensacola Beach: the island and the road, then what the Street View drive saw on each side
// mile by mile (town first, then the National Seashore, then Fort Pickens), then Hurricane Isaias on
// top: sand over the Gulf-side lane, broken walkovers, tarped roofs, wrack and wreckage in the dunes.
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, flushKit, buildKitTextures, showChunks, setLift } from '../12th-avenue/kit.js';
import { initBuildings, buildingTextures, lotFrame, sign, car } from '../12th-avenue/buildings.js';
import { signTextures } from '../12th-avenue/street.js';
import { makeSky } from '../12th-avenue/sky.js';
import { initRoute, sAt, miAt, END, stopS, STOPS } from './route.js';
import { buildTerrain, buildRoad, groundY, edge, landAt, SH, railFence, sandFence, lightPole, overwash, terrainTextures, pad } from './terrain.js';
import { initFlora, scatter, FLORA } from './flora.js';
import { townTextures, beachBall, resort, sandTower, glassTower, twinTowers, hotel, beachHouse, condoRow, foodMart, oysterBar, beachLot, walkover, shoulderCars, palm } from './town.js';
import { streetFurniture, gulfPier, lifeguard, umbrellas, parkBoard, nesting, ospreyPole, farShore, brokenRoad, sandFans, golfCart, boatTrailer, gulls, pelicanPost } from './extras.js';
import { parkSign, feeStation, rangerHouse, batteryLangdon, langdonBeach, campground, batteryWorth, batteryCooper } from './park.js';
import { fortStretch } from './fort.js';
import { waveScenery } from './waves.js';
import { useRng, seeded } from '../../rng.js';

export const DMG = 1;                          // storm damage level (0 = Street View as-is, for comparing with the photos)
export let NOPILE = [];                        // [s0, s1, side (0 = both)] where curb piles can't sit
const L = -1, R = 1;                           // Gulf side, sound side

export function buildBeach(){
  const rh = W.rh, len = W.T.len, E = edge(rh), S = sAt, HX = rh + SH + 30;
  buildKitTextures(); buildingTextures(); signTextures(); terrainTextures(); townTextures(); initFlora();
  initRoute(); initBuildings({rh, E, dmg:DMG});
  buildTerrain(); buildRoad(); setLift(groundY);
  NOPILE = [[-10, S(0) + 6, 0]];
  const houses = (a, b, sd, o = {}, gap = 15) => { for (let s = a + gap * .5; s < b - 4; s += gap + rr(-1, 2)) beachHouse(s, sd, o.X || HX + rr(-2, 4), typeof o === 'function' ? o() : o); };

  // ---- Casino Beach: the lot, the beach ball, the first hotel ----
  beachLot(S(.035), L, 70, {depth:40, cars:.6}); beachBall(S(.035) + 33, L, rh + SH + 29.7); hotel(S(.105), R, rh + 52, 44, 4, '#4aa89a', 'BEACH HOTEL');
  for (let s = S(0) - 20; s < S(.15); s += 12){ lotFrame(s, L, rh + SH + 1.4); palm(0, 0); if (s > S(.06)){ lotFrame(s + 5, R, rh + SH + 9); palm(0, 0); } }
  // ---- scrub dunes, then the resort hotel on the Gulf ----
  scatter(S(.15), S(.38), L, {fan:5, dry:8, hum:2, scrub:3, sabal:.5, oats:2}); scatter(S(.15), S(.38), R, {dry:5, fan:2, sabal:.4, hum:1, scrub:1.5}, {x0:rh + 8.5});
  resort(S(.44), L); scatter(S(.38), S(.5), R, {dry:5, fan:2, scrub:2, sabal:.3}, {x0:rh + 8.5}); houses(S(.39), S(.5), R, {X:rh + 60});
  // ---- public beach lot, mid-rise hotel, beach houses, the walkover at mile 1 ----
  { const a = S(.5), b = S(1.13);
    railFence(a, a + 26, -(rh + SH + 3)); sandFence(a, a + 26, -(rh + SH + 9)); scatter(a, a + 26, L, {oats:6, hum:4, tuft:2});
    beachLot(a + 48, L, 40, {depth:32}); hotel(a + 48, L, rh + 82, 30, 8, '#e8e6de');
    houses(a + 74, a + 124, L, {}, 16);
    pad(a + 138, L, rh + SH - .2, rh + SH + 13, -10, 10, 'wsand', .05, '#f0ede2'); lotFrame(a + 138, L, rh + SH + 6); car(0, 3, .2, '#e8e8e6', false);
    walkover(a + 149, L, rh + SH + 4, rh + 70); railFence(a + 126, a + 160, -(rh + SH + 14.5)); scatter(a + 124, b, L, {dry:8, oats:4, hum:3, scrub:2}, {x0:rh + SH + 15});
    scatter(a, a + 58, R, {dry:5, fan:2, scrub:2, sabal:.3}, {x0:rh + 8.5}); houses(a + 4, a + 58, R, {X:rh + 48}, 18);
    houses(a + 60, a + 122, R, () => ({enclosed:true, fl:2, col:pickA(['#f2ead0', '#f4f0e0', '#e8e0c8']), rc:'metal#6a9a8a', roof:'side', w:11}), 12.5);
    for (let s = a + 126; s < b - 4; s += 6){ lotFrame(s, R, rh + rr(12, 30)); palm(0, 0, rr(4, 6)); } scatter(a + 124, b, R, {dry:6, tuft:3}, {x0:rh + 8.5});
  }
  // ---- the towers, the gas station and the oyster bar (sound side); sand beach parking (Gulf side) ----
  sandTower(S(1.2), R); glassTower(S(1.29), R); foodMart(S(1.36), R); oysterBar(S(1.42) + 2, R);
  beachLot(S(1.215), L, 56, {sand:true, depth:17, cars:.5}); walkover(S(1.28), L, rh + SH + 3, rh + 60);
  beachLot(S(1.39), L, 60, {sand:true, depth:17, cars:.55}); walkover(S(1.35), L, rh + SH + 3, rh + 60);
  scatter(S(1.13), S(1.45), L, {oats:5, hum:3, dry:5, scrub:1}, {x0:rh + SH + 19}); sandFence(S(1.13), S(1.45), -(rh + SH + 19));
  NOPILE.push([S(1.2) - 6, S(1.2) + 6, R], [S(1.36) - 28, S(1.36) - 12, R], [S(1.36) + 12, S(1.36) + 28, R]);
  // ---- beach houses and stilt condos, the twin towers behind them ----
  houses(S(1.45) + 8, S(1.7), R); condoRow(S(1.7), R, HX, 4); shoulderCars(S(1.45), S(1.8), L, .45);
  scatter(S(1.45), S(1.8), L, {oats:5, hum:3, dry:5, scrub:1.5, fan:1}, {x0:rh + SH + 7}); sandFence(S(1.47), S(1.78), -(rh + SH + 7));
  condoRow(S(1.8) + 4, R, HX, 5); twinTowers(S(1.89), R); houses(S(1.8) + 52, S(1.95), R);
  houses(S(1.8), S(1.95), L, {}, 17); houses(S(1.95), S(1.95) + 34, L, {col:'#8ab4d8', fl:2, w:12}, 16);
  railFence(S(1.95) + 36, S(2.35), -(rh + SH + 3.5)); scatter(S(1.95) + 34, S(2.35), L, {oats:6, hum:4, dry:5, scrub:2, fan:1}); houses(S(1.95), S(2.35) - 4, R);
  // ---- the last public lot (Park West), then open island to the park boundary ----
  beachLot(S(2.385), L, 36, {depth:30, pavilion:true, cars:.4}); scatter(S(2.35), S(2.45), R, {dry:6, oats:3, hum:2});
  for (let s = S(.02); s < S(2.44); s += 46) lightPole(s, rh + SH + 1.3, DMG);
  scatter(S(2.45), S(3.15), L, {oats:7, hum:5, dry:6, scrub:2.5, tuft:2}); scatter(S(2.45), S(3.15), R, {dry:7, oats:4, hum:2.5, scrub:1});
  parkSign(S(2.76), R); NOPILE.push([S(2.76) - 13, S(2.76) + 13, R]);
  feeStation(S(3.23)); NOPILE.push([S(3.23) - 34, S(3.23) + 24, 0]);
  // ---- Gulf Islands National Seashore ----
  const Z = [   // [from mile, to mile, Gulf-side mix, sound-side mix]
    [3.28, 4.6, {tuft:11, oats:3, hum:2, scrub:1, dry:3}, {tuft:8, dry:4, hum:1.5, oats:2}],
    [4.6, 5.3, {oats:2, hum:2, tuft:1}, {oats:4, dry:4, hum:2.5}],
    [5.3, 5.8, {thicket:3, scrub:6, tuft:8, fan:2.5}, {thicket:2.5, scrub:5, tuft:8, fan:2}],
    [5.8, 6.25, {hum:7, oats:6, tuft:3}, {hum:4, oats:5, tuft:3, dry:2}],
    [6.25, 6.8, {oats:.8, hum:.6}, {hum:5, oats:5, tuft:1.5}],
    [6.8, 7.32, {tuft:9, scrub:5, hum:2.5, fan:1.5, oats:2}, {tuft:7, hum:2.5, scrub:2.5, sabal:.12, oats:2}],
    [7.5, 8.1, {tuft:11, scrub:3, dry:5, thicket:.8, snag:.25}, {scrub:5, pine:1.3, oak:.5, tuft:5, hum:1.5, thicket:1}],
    [8.1, 8.35, {tuft:9, thicket:1.5, scrub:3, pine:.3, snag:.2}, {pine:2.6, oak:.5, fan:2.5, tuft:2}],
    [8.35, 8.93, {pine:2.4, oak:.5, fan:4, scrub:4, thicket:1.5, tuft:4, snag:.3}, {pine:3, oak:.7, fan:4, scrub:4, thicket:1.5, tuft:3}],
  ];
  for (const [m0, m1, a, b] of Z){ scatter(S(m0), S(m1), L, a); scatter(S(m0), S(m1), R, b); }
  for (const [m0, m1, sd, n] of [[.16, .36, L, .5], [2.45, 3.15, L, .7], [2.5, 3.1, R, .3], [3.3, 4.5, L, .4], [5.3, 6.25, L, .8], [5.3, 6.2, R, .5], [6.8, 7.3, L, 1], [6.85, 7.3, R, .5], [7.5, 8, R, .5]]) scatter(S(m0), S(m1), sd, {dune:n}, {x0:rh + SH + 9, bias:1});
  rangerHouse(S(7), R, rh + 44);
  batteryLangdon(S(7.41), R, rh + 64); langdonBeach(S(7.4), L); scatter(S(7.32), S(7.5), L, {tuft:6, oats:3, hum:2}, {x0:rh + SH + 54}); scatter(S(7.32), S(7.41) - 11, R, {scrub:4, tuft:5, thicket:1}, {x1:rh + 34}); scatter(S(7.41) + 11, S(7.5), R, {scrub:4, tuft:5, thicket:1}, {x1:rh + 34});
  campground(S(8.12), S(8.34), R); NOPILE.push([(S(8.12) + S(8.34)) / 2 - 5, (S(8.12) + S(8.34)) / 2 + 5, R]);
  batteryWorth(S(8.56), R, rh + SH + 36); batteryCooper(S(8.63), L, rh + 62);
  // ---- the last stretch: flatwoods, marsh, the fort, the seawall, the batteries, the bay pier (fort.js) ----
  fortStretch(NOPILE);
  // ---- the small things ----
  streetFurniture(S(.02), S(2.44)); gulfPier(S(.02), rh + 150); lifeguard(S(.03) + 24, -(rh + 118)); lifeguard(S(2.385), -(rh + landAt(S(2.385), L) - 6), '#2a6ac8'); lifeguard(S(7.4), -(rh + 62), '#d8382a');
  umbrellas(S(0), S(.1), L, rh + 122, 9); umbrellas(S(.56), S(.66), L, rh + 96, 6); umbrellas(S(2.36), S(2.42), L, rh + 78, 5); umbrellas(S(6.3), S(6.7), L, rh + 16, 4);
  for (const [m, text, w] of [[3.4, 'SPEED LIMIT 25', 2.4], [5.2, 'SHOREBIRD NESTING AREA', 3.4], [6.15, 'ROAD MAY FLOOD', 2.6], [7.3, 'LANGDON BEACH', 2.4], [8.05, 'CAMPGROUND 1/4 MI', 2.8], [8.45, 'BATTERY COOPER', 2.6], [8.88, 'FORT PICKENS 1/4 MI', 3]]) parkBoard(S(m), rh + SH + 1.6, text, w);
  nesting(S(4.7), S(5.25), L, rh + SH + 5); nesting(S(5.85), S(6.2), R, rh + SH + 4); ospreyPole(S(4.2), rh + 20); ospreyPole(S(7.75), -(rh + 30)); ospreyPole(S(8.8), rh + 40);
  farShore(len);
  gulls(S(0), S(.1), L, rh + 124, rh + 136, 5); gulls(S(4.6), S(5.3), L, rh + 12, rh + 34, 8); gulls(S(6.25), S(6.82), L, rh + 9, rh + 22, 12); gulls(S(6.3), S(6.8), R, rh + 8, rh + 26, 5); gulls(S(2.45), S(3.1), R, rh + 14, rh + 30, 5); gulls(S(7.38), S(7.44), L, rh + 56, rh + 70, 3);
  for (const [m, x] of [[2.6, 30], [3.9, 24], [5.05, 19], [6.45, 30], [6.7, -16]]) pelicanPost(S(m), x > 0 ? rh + x : -rh + x);
  // driveways: golf carts and boats on trailers beside the beach houses
  for (let s = S(.6); s < S(2.33); s += rr(16, 30)){ if (s > S(1.13) - 10 && s < S(1.45) + 8) continue; const sd = rng() < .5 ? L : R; lotFrame(s, sd, rh + SH + rr(13, 17)); if (rng() < .6) golfCart(0, 0, rr(-.4, .4) + Math.PI / 2); else boatTrailer(0, 0, Math.PI / 2 + rr(-.2, .2)); }
  if (DMG){
    brokenRoad(S(4.6), S(5.3), L); brokenRoad(S(6.25), S(6.82), R); brokenRoad(S(6.3), S(6.8), L); brokenRoad(S(2.5), S(3.1), L);
    for (const [m, sd, X, xw, zw, n] of [[.035, L, 20, 38, 66, 12], [1.36, R, 24, 44, 50, 10], [2.385, L, 15, 28, 34, 8], [.44, L, 23, 20, 76, 8], [1.2, R, 28, 14, 56, 6]]){ lotFrame(S(m), sd, rh + SH + X); sandFans(xw, zw, n); }
    for (const [m, X] of [[7.4, 13]]){ lotFrame(S(m), L, rh + SH + X); sandFans(24, 46, 10); }
  }
  W.sv = {sAt, miAt, END, stopS, STOPS};                       // test hook: screenshot scripts place the camera by route mile
  if (DMG) damage(S, len, rh);
  { const main = useRng(seeded(2027)); waveScenery(); useRng(main); }   // the stilt houses and lifeguard stands for WAVE (waves.js), from their own stream
  setLift(null); makeSky('#b7d2d8', { cover:.3, cirrus:.65 });            // below the horizon is sea haze
  flushKit(W.LG); showChunks(-80, 460);
}

// Storm damage on top of the pre-storm island.
function damage(S, len, rh){
  // sand over the road: light through town, heavy where the road runs on the beach
  overwash(S(.5), S(.62), L, 1.1, .5); overwash(S(1.13), S(1.8), L, 1, .35); overwash(S(2.45), S(3.15), L, 1.5, .6); overwash(S(4.6), S(5.3), L, 1.8, .8); overwash(S(4.9), S(5.2), R, 1.2, .5);
  overwash(S(5.8), S(6.25), L, 1.4, .6); overwash(S(6.25), S(6.82), L, 2.9, 1.7); overwash(S(6.4), S(6.75), R, 1.2, .6); overwash(S(7.32), S(7.5), L, 1.2, .5);
  // sand the loaders pushed off the lanes, in windrows along the shoulder; one loader still at it
  for (let s = S(6.25); s < S(6.82); s += rr(3, 6)) for (const sd of [L, R]){ if (sd === R && rng() < .5) continue; fr(s, sd * (rh + SH + rr(1.4, 3))); P('sph', pickA(['#f6f3e9', '#f1eee2', '#fbfaf4']), 0, 0, 0, rr(1.2, 2.2), rr(.5, 1.1), rr(1.6, 3.4), 0, rr(-.3, .3), 0); }
  { fr(S(6.6), rh + SH + 5.5, 0, .5); const y = '#e8b020';
    P('box', y, 0, 1.5, .6, 2.3, 1.3, 3.4); P('box', y, 0, 2.7, 1, 1.7, 1.2, 1.6); P('box', 'glass', 0, 2.75, .18, 1.5, .9, .06); P('box', '#2a2a2c', 0, 3.34, 1, 1.9, .1, 1.8);
    for (const x of [-1.25, 1.25]) for (const z of [-1, 2]) P('cyl', '#17181a', x, .75, z, .75, .55, .75, 0, 0, Math.PI / 2);
    for (const x of [-.8, .8]) seg('#2a2a2c', x, 1.6, -1, x, .9, -2.8, .12, .12, 'cyl5'); P('box', y, 0, .6, -3.2, 2.7, 1, .9, .3, 0, 0); P('sph', '#f6f3e9', 0, .5, -3.2, 1.1, .5, .5); }
  // warning boards
  for (const [m, t] of [[6.2, 'SAND ON ROAD'], [4.55, 'SAND ON ROAD'], [2.5, 'ROAD DAMAGE AHEAD']]){ fr(S(m), rh + SH + .9); P('box', '#f2f2ee', 0, .7, 0, .08, 1.4, 1.5); P('box', sign(t, '#f08a1a', '#1a1a1a'), 0, 1.5, .0, 2.6, .8, .08, 0, 0, rr(-.06, .06)); }
  // wrack line and wreckage in the dunes, well back from the curb: lumber, siding, roofing, deck sections
  for (const sd of [L, R]) for (let s = S(.15); s < S(3.1); s += rr(2.5, 6)){ const x = rr(rh + SH + 7, rh + SH + 30); fr(s, sd * x, 0, rng() * 6); const k = rng();
    if (k < .5) P('box', pickA(['#b8a888', '#9a8a70', '#e8e4da', '#8c9196', '#2a64c8', '#c8ccd0', '#5a5a5e']), 0, .08, 0, rr(.3, 2.4), .05, rr(.2, .9), rr(-.15, .15), 0, rr(-.1, .1));
    else if (k < .8){ for (let i = 0; i < 4; i++) P('box', '#a89878', rr(-.6, .6), .08 + i * .05, rr(-.6, .6), rr(1.6, 3.2), .05, .14, 0, rng() * 3, 0); }
    else if (k < .9){ P('box', '#b8a888', 0, .25, 0, 2.4, .1, 3.4, rr(-.2, .2), 0, rr(-.25, .25)); for (const u of [-1.1, 1.1]) P('box', '#8a7a62', u, .5, 1.5, .14, 1.4, .14, rr(-.5, .5)); }
    else seg('#8a7e6c', 0, .25, 0, rr(4, 6), .35, rr(-1, 1), .24, .18, 'cyl5');                    // a palm trunk, down
  }
  for (let s = S(3.3); s < S(8.9); s += rr(9, 22)){ const sd = rng() < .7 ? L : R, x = rr(rh + SH + 4, rh + 6 + landAt(s, sd) * .6); fr(s, sd * x, 0, rng() * 6); if (rng() < .6) for (let i = 0; i < 3; i++) P('box', '#a89878', rr(-.6, .6), .08 + i * .05, rr(-.6, .6), rr(1.6, 3.6), .06, .16, 0, rng() * 3, 0); else P('box', pickA(['#e8e4da', '#8c9196', '#5a8ac8']), 0, .1, 0, rr(.8, 2), .05, rr(.5, 1.2), rr(-.2, .2), 0, rr(-.2, .2)); }
  // boats and a dock section the surge left in the dunes
  for (const [m, sd, x, col] of [[2.2, L, 22, '#f2f2ee'], [2.62, R, 16, '#9ab4c8'], [5.6, R, 14, '#f2f2ee'], [8.02, L, 18, '#e8d8a8']]){ fr(S(m), sd * (rh + x), 0, rr(.3, 2.6)); P('box', col, 0, .75, 0, 2.2, 1, 6.5, 0, 0, .42); P('box', '#e8e4d8', .3, 1.45, .5, 1.5, .6, 2.6, 0, 0, .42); P('box', '#2a4a8a', -.1, 1.02, 0, 2.24, .14, 6.54, 0, 0, .42); }
  // leaves and sand grit in the gutters all the way
  for (const sd of [L, R]) for (let s = 0; s < len; s += rr(1.2, 3)){ fr(s, sd * rr(rh - 1, rh + .5)); P('litter', pickA(['#f1eee2', '#e6e0cc', '#a89c62', '#8a7448', '#d8d2be']), 0, .034, 0, rr(.25, .7) * 1.6, 1, rr(.3, 1) * 1.6, 0, rng() * 3, 0); }
}
export { showChunks };
