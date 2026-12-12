// Downtown Pensacola (Adam, Dec 2026): a ride down Palafox from Cervantes St to the bay, round the plaza, up Jefferson
// St, along Bayfront Pkwy and up 17th Ave under the Graffiti Bridge to Cervantes again. The two flags work the whole way
// as on every street (Adam, after his first ride: "it feels like we're missing something by not having buttons up the
// whole time"), on curb piles of what a downtown storm leaves: storm boards off the shop windows, patio sets, signs and
// awnings, limbs and fronds on Palafox; seagrass, driftwood and gear off the docks on Bayfront; the usual house piles up
// 17th Ave (pileSwap picks them by stretch). On top of that each stretch asks something of its own: dodge the decorated
// pelican statues the storm knocked into the street (the crane lifting the soldier off the old monument at the square),
// get through the Saturday market spilling off the median, throw beads from inside a Mardi Gras parade, duck the birds
// diving for the bay and catch the fish the osprey drops, wave to the run club on Bayfront under the Blue Angels, and
// tag the Graffiti Bridge past the box truck stuck under it: the third button pops in for those (action.js), with an
// arrow over whoever it is for. Time and par as on every street. Still being built: listed in PREVIEW
// (levels/index.js), not LEVELS, so it is only offered where every street is open (the artifact, ?unlock=all).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { PILES } from '../config.js';
import { useRng, seeded } from '../rng.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { trackPoints, sAt, stopAt } from './downtown/route.js';
import { SQ } from './downtown/street.js';
import { PARKS } from './downtown/streets.js';
import { HILL } from './downtown/layout.js';
import { PARADE } from './downtown/parade.js';
import { showRanges } from './downtown/base.js';
import { buildPalafox, showChunks, XS } from './downtown/build.js';
import { tickCrane, craneState } from './downtown/square.js';
import { actionHook, tickAction, tickDodges, tally, dodgeStat, zoneList, markPeek } from './downtown/action.js';
import { tickMarket } from './downtown/market.js';
import { tickParade, paradeStat, paradePeek } from './downtown/parade.js';
import { tickBirds, fishGot, fishPeek } from './downtown/birds.js';
import { tickBayfront, waveStat, wavePeek, showPeek, showLine } from './downtown/bayfront.js';
import { tickBridge, tagStat, tagPeek } from './downtown/bridge.js';

// From the plaza, Jefferson St and Main St the rider can see back across the block to lower Palafox, which is far behind
// on the track: those chunks stay shown there too.
let LOW = null;
function show(){
  const m = [G.ps - 60, G.ps + 300, G.ps - 30, G.ps + 66];
  if (!LOW) LOW = [sAt(139), sAt(196), [[sAt(96), sAt(139)]]];
  if (G.ps > LOW[0] && G.ps < LOW[1]) showRanges(m, LOW[2]); else showChunks(...m);
}
const SUN = new THREE.Vector3(-.3, .82, .48).normalize();   // late morning from the south-east: the rider heads south, the east side lit

// ---------------------------------------------------------------- the curb piles
// What each stretch's piles are made of, by flag; pileSwap deals them in turn (no rng), the flag color still comes from
// the generator's random pick.
const KIT = {
  palafox:{veg:['limbs', 'fronds', 'shrubs', 'logs'], other:['plywood', 'awning', 'signs', 'cafe']},
  port:{veg:['fronds', 'limbs', 'shrubs'], other:['plywood', 'signs', 'washup', 'awning']},
  bay:{veg:['wrack', 'fronds', 'driftwood', 'palmlog', 'limbs'], other:['washup', 'boardwalk', 'signs']},
  hill:{veg:['limbs', 'fronds', 'shrubs', 'logs'], other:['fence', 'roofing', 'furniture', 'drywall', 'fridge', 'washer']},
};
let deal = {};
function pileSwap(p){
  const k = stopAt(p.s), kit = k < 137 ? 'palafox' : k < 196.6 ? 'port' : k < 312 ? 'bay' : 'hill', c = PILES[p.t].f === 0 ? 'veg' : 'other', key = kit + c, list = KIT[kit][c];
  deal[key] = (deal[key] || 0) + 1; p.t = list[(deal[key] - 1) % list.length];
}
// Where a pile may lie: at the curb on the right (the rider's side) almost everywhere, on the median of Bayfront instead
// (the run club has the right side there), on the square's edge and round the plaza on the left too. None in the parade
// (barricades and the crowd), at the explorer's statue, in the roundabout, at the bridge, next to a parked car or in a
// side street, and none in the last stretch, where the ride stops behind the cars at the light.
function pileOk(p){
  const k = stopAt(p.s), sd = p.side, sb = sAt(HILL.bridge);
  if (p.s < START() + 20 || p.s > W.T.len - 50) return false;
  if (XS.some(x => Math.abs(p.s - x.s) < x.hw + 4)) return false;
  if ((k > PARADE.k0 - 2 && k < PARADE.k1 + 1.5) || (k > 138.4 && k < 141.6) || (k > 293 && k < 302) || (p.s > sb - 75 && p.s < sb + 12)) return false;
  const bay = k > 198 && k < 292, left = (k > SQ.n + .4 && k < SQ.s - .4) || (k > 137.2 && k < 146.8) || bay;
  if (sd < 0 ? !left : bay) return false;
  if (sd > 0 && PARKS.some(([s, side]) => side > 0 && Math.abs(s - p.s) < 3.4)) return false;
  return true;
}
// The ride starts just past the Cervantes intersection (Adam: cut the first half second, "start off across the initial
// intersection").
const START = () => sAt(1) + 15;
export default {
  name:'DOWNTOWN', hood:'PALAFOX ST, BAYFRONT PKWY, 17TH AVE', kind:'scenic', bonus:true, preview:true, seed:12, rh:4.4, speed:11, flags:[0, 1], labels:true, shadows:true,
  get start(){ return START(); },
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', 1.12], sun:['#fff0d8', 2.1],
  piles:{limbs:1, plywood:1}, pileOk, pileSwap, parkPiles:[...new Set(Object.values(KIT).flatMap(o => [...o.veg, ...o.other]))],
  haz:{}, hazOk:() => false, pg:[24, 34], hg:[30, 46], singers:0, joggers:0,
  pups:[null, 'battery', null],
  brag:'Downtown is open again.',
  learn:'FLAG THE PILES AS ALWAYS. A THIRD BUTTON POPS UP FOR THE PARADE, THE RUN CLUB AND THE BRIDGE.',
  scenery(){ LOW = null; deal = {}; const main = useRng(seeded(1559)); buildPalafox(); useRng(main); },   // its own stream: the piles dealt after it do not move when the scenery changes
  throwHook: actionHook,
  // the cleared card: the piles, then what each stretch asked
  card(){
    const [a, b] = dodgeStat('statue'), [c, d] = dodgeStat('bird'), [e] = paradeStat(), [f, g] = waveStat(), [h, i] = tagStat();
    return [['PILES FLAGGED', `${W.piles.filter(p => p.ok).length} OF ${W.piles.length}`], ['WRONG FLAGS', G.stats.bad], ['STATUES DODGED', `${a} OF ${b}`], ['BEADS CAUGHT', e], ['BIRDS DUCKED', `${c} OF ${d}`], ['THE FISH', fishGot() ? 'CAUGHT' : 'DROPPED'], ['WAVES', `${f} OF ${g}`], ['BRIDGE TAGS', `${h} OF ${i}`], ['BEST COMBO', G.best]];
  },
  crane: craneState,
  evLine: showLine,                               // the HUD's small second line names each Blue Angels maneuver as it flies
  // test hook (scripts/downtownplay.mjs, smoke.mjs): where each action is and what has been done
  probe: () => ({zones:zoneList(), mark:markPeek(), parade:paradePeek(), wave:wavePeek(), fish:fishPeek(), tags:tagPeek(), show:showPeek(), statues:dodgeStat('statue'), birds:dodgeStat('bird'), tally:{wave:tally('wave'), tag:tally('tag'), beads:tally('beads'), fish:tally('fish')}}),
  tick(dt){ tickSky(SUN); show(); tickCrane(dt); tickAction(); tickDodges(); tickMarket(); tickParade(dt); tickBirds(dt); tickBayfront(dt); tickBridge(dt); }
};
