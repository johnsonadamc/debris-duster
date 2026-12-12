// More happening on the ride to the fort (Adam, Dec 2026: keep the beach as the sunset finale, but make it "a little bit
// more exciting"). Town, Casino Beach to the park gate: golf carts (carts.js), a beach umbrella cartwheeling across the
// road and sand drifts to boost through (wind.js), tourists and lifeguards to WAVE to (waves.js), pelicans overhead.
// The Gulf Islands National Seashore: ghost crabs darting across, sandpipers flying alongside (wildlife.js), more drifts
// and two lifeguards. Everything here is placed by meters along the track, not drawn from the street's random stream
// (scenery() swaps in its own), so the piles and the generated hazards did not move. Where one of these happens the
// generated hazards are dropped (hazOk), so a cart never drives through a washout and a crab never runs out of a flood.
import { W } from '../../state.js';
import { PILES } from '../../config.js';
import { useRng, seeded } from '../../rng.js';
import { resetAction, tickAction, tickDodges, DODGE } from '../downtown/action.js';
import { buildCarts, tickCarts, CARTS, cartSpan, cartPeek } from './carts.js';
import { buildWildlife, tickWildlife, CRABS, crabSpan, crabPeek, crabStat, birdPeek } from './wildlife.js';
import { buildWind, tickWind, DRIFTS, driftSpan, UMBRELLAS, umbSpan, windPeek } from './wind.js';
import { buildWaves, tickWaves, waveStat, wavePeek } from './waves.js';

DODGE.crab = [30, 'CRAB DODGED', '#f6f3e9'];
DODGE.umbrella = [50, 'DODGED', '#ffd23a'];
let SPANS = [], RED = [];
export function buildAction(){
  const main = useRng(seeded(2026));
  resetAction(); buildCarts(); buildWildlife(); buildWind(); const zones = buildWaves();
  useRng(main);
  SPANS = [...CARTS.map(cartSpan), ...CRABS.map(crabSpan), ...DRIFTS.map(driftSpan), ...UMBRELLAS.map(umbSpan)];
  RED = zones.map(([a, b]) => [a - 4, b + 26]);   // D is WAVE in a zone: no red pile in it or just past it
}
// level.hazOk: no generated hazard where a cart, a crab, a drift or the umbrella is (flaggers stay: they are scenery)
export const hazOk = h => h.t === 'flagger' || !SPANS.some(([a, b]) => h.s + h.d / 2 > a && h.s - h.d / 2 < b);
export const redOk = p => !(PILES[p.t] && PILES[p.t].f === 2) || !RED.some(([a, b]) => p.s > a && p.s < b);
export function tickBeachAction(dt){ tickCarts(dt); tickWildlife(dt); tickWind(dt); tickWaves(dt); tickAction(); tickDodges(); }
// the cleared card's extra rows
export function beachStat(){ const [a, b] = waveStat(), [c, d] = crabStat(); return ['WAVES', `${a} OF ${b}`, 'CRABS DODGED', `${c} OF ${d}`]; }
// test hook (scripts/beachshots.mjs)
export const beachProbe = () => ({carts:cartPeek(), crabs:crabPeek(), birds:birdPeek(), wind:windPeek(), waves:wavePeek(), spans:SPANS.length, haz:W.haz.length});
