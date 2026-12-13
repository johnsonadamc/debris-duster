// Downtown Pensacola (Adam, Dec 2026): a ride down Palafox from Cervantes St to the bay, round the plaza, up Jefferson
// St, along Bayfront Pkwy and up 17th Ave under the Graffiti Bridge to Cervantes again. All three flags work the whole
// way (Adam, after his first ride: "it feels like we're missing something by not having buttons up the whole time"; and
// later: street 2 has three buttons that never change, streets 3 and 4 three whose third changes when it is needed), on
// curb piles of what a downtown storm leaves: storm boards off the shop windows, patio sets, signs and awnings, limbs and
// fronds on Palafox; seagrass, driftwood and gear off the docks on Bayfront; the usual house piles up 17th Ave; and every
// few piles an oak trunk too big for the claw or a tree on a line for the red flag (pileSwap deals them by stretch). On
// top of that each stretch asks something of its own: dodge the decorated
// pelican statues the storm knocked into the street (the crane lifting the soldier off the old monument at the square),
// get through the Saturday market spilling off the median, ride a Mardi Gras parade (floats down the middle of the street,
// beads to throw, its trash to flag), duck the birds
// diving for the bay and catch the fish the osprey drops, wave to the run club on Bayfront under the Blue Angels, and
// tag the Graffiti Bridge past the box truck stuck under it: the red CRANE button turns into BEADS, WAVE or TAG for
// those (action.js), with an arrow over whoever it is for, as the beach's turns into WAVE. Time and par as on every street. Street 3 of 4, before the beach (Adam, Dec 2026:
// "tentatively... level number 3, followed by Pensacola Beach").
import * as THREE from 'three';
import { W, G } from '../state.js';
import { PILES } from '../config.js';
import { useRng, seeded } from '../rng.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { trackPoints, sAt, stopAt, CORNER, BAYF } from './downtown/route.js';
import { SQ } from './downtown/street.js';
import { PARKS } from './downtown/streets.js';
import { HILL } from './downtown/layout.js';
import { PARADE } from './downtown/parade.js';
import { showRanges } from './downtown/base.js';
import { buildPalafox, showChunks, XS } from './downtown/build.js';
import { tickCrane, craneState } from './downtown/square.js';
import { actionHook, tickAction, tickDodges, tally, dodgeStat, zoneAt, zoneList, markPeek } from './downtown/action.js';
import { tickMarket } from './downtown/market.js';
import { tickParade, paradeStat, paradePeek } from './downtown/parade.js';
import { tickBirds, fishGot, fishPeek } from './downtown/birds.js';
import { tickBayfront, waveStat, wavePeek, showPeek, showLine } from './downtown/bayfront.js';
import { tickBridge, tagStat, tagPeek } from './downtown/bridge.js';
import { END, tickEnd, wid } from './downtown/hill.js';

// From the plaza and Jefferson St (and down E Main St from the T) the rider can see back across the block to lower
// Palafox, which is far behind on the track: those chunks stay shown there too.
let LOW = null;
function show(){
  const m = [G.ps - 60, G.ps + 300, G.ps - 30, G.ps + 66];
  if (!LOW) LOW = [sAt(139), sAt(197.5), [[sAt(96), sAt(139)]]];
  if (G.ps > LOW[0] && G.ps < LOW[1]) showRanges(m, LOW[2]); else showChunks(...m);
}
const SUN = new THREE.Vector3(-.3, .82, .48).normalize();   // late morning from the south-east: the rider heads south, the east side lit

// ---------------------------------------------------------------- the curb piles
// What each stretch's piles are made of, by flag; pileSwap deals them in turn (no rng). Green or orange still comes from
// the generator's random pick, but every few piles (REDGAP) outside the action stretches is dealt red: an oak trunk too
// big for the claw or a tree on a line, for the CRANE button (Adam: street 2 has three buttons that never change, streets
// 3 and 4 three whose third changes for an action). Inside an action stretch D is BEADS, WAVE or TAG, so no red pile lies
// there or within a throw past its end (nearZone; the beach keeps its WAVE stretches clear the same way).
const KIT = {
  parade:{veg:[], other:['cups', 'beadtangle', 'floatbits'], red:[]},   // all orange (Adam: "flag them orange like curb piles")
  palafox:{veg:['limbs', 'fronds', 'shrubs', 'logs'], other:['plywood', 'awning', 'signs', 'cafe'], red:['trunk', 'linetree', 'trunk']},
  port:{veg:['fronds', 'limbs', 'shrubs'], other:['plywood', 'signs', 'washup', 'awning'], red:['linetree', 'trunk']},
  bay:{veg:['wrack', 'fronds', 'driftwood', 'palmlog', 'limbs'], other:['washup', 'boardwalk', 'signs'], red:['trunk']},   // on the median: no lines
  hill:{veg:['limbs', 'fronds', 'shrubs', 'logs'], other:['fence', 'roofing', 'furniture', 'drywall', 'fridge', 'washer'], red:['linetree', 'trunk']},
};
const REDGAP = [3, 5, 4, 3, 5, 4];   // the 3rd pile out of the action stretches is red, then the 8th, the 12th, the 15th...
let deal = {}, nth = 0, gap = 0, nextRed = REDGAP[0];
// The parade's trash: Garden St to Main St, inside the barricades (parade.js).
const inParade = k => k > PARADE.k0 + .5 && k < PARADE.k1 - .5;
// in an action stretch, or close enough after one that the rider is still in it when the pile comes into reach (24 m)
const nearZone = s => zoneList().some(z => s > z.s0 - 4 && s < z.s1 + 26);
function pileSwap(p){
  const k = stopAt(p.s), par = inParade(k), kit = par ? 'parade' : k < 137 ? 'palafox' : k < 196.6 ? 'port' : k < 312 ? 'bay' : 'hill';
  let c = par || PILES[p.t].f !== 0 ? 'other' : 'veg';
  if (!par && !nearZone(p.s) && ++nth === nextRed){ c = 'red'; nextRed += REDGAP[++gap % REDGAP.length]; }
  const key = kit + c, list = KIT[kit][c];
  deal[key] = (deal[key] || 0) + 1; p.t = list[(deal[key] - 1) % list.length];
}
// Where a pile may lie: at the curb on the right (the rider's side) almost everywhere, on the median of Bayfront instead
// (the run club has the right side there), on the square's edge and round the plaza on the left too, on both sides in the
// parade (its trash, in the cleared parking in front of the barricades; Adam picked it as the parade's second job) and on
// both sides up the hill past the Graffiti Bridge (the house piles). None at the parade's two ends, at the explorer's
// statue, in the roundabout, at the bridge, next to a parked car or in a side street, and none in the last stretch,
// where the ride stops behind the cars at the light (END, hill.js). So that the flags stay busy the whole way (Adam: "too
// many empty stretches"), a pile the generator drops in a side street is moved to the nearer corner past it, and one on a
// side with no room goes to the other side (p.s and p.side are changed here). On Bayfront there are fewer, at least
// 60 m apart: the run club and the Blue Angels have that stretch.
let lastS = -1e9;
const inStreet = s => XS.find(x => Math.abs(s - x.s) < x.hw + 4);
function pileOk(p){
  const x = inStreet(p.s);
  if (x){ const fwd = x.s + x.hw + 4.5, back = x.s - x.hw - 4.5; p.s = fwd - p.s < p.s - back || back - lastS < 24 ? fwd : back; if (inStreet(p.s)) return false; }
  const k = stopAt(p.s), sb = sAt(HILL.bridge);
  if (p.s < START() + 20 || p.s > END.s - 14 || p.s - lastS < 22) return false;
  if ((k > PARADE.k0 - 2 && k < PARADE.k1 + 1.5 && !inParade(k)) || (k > 138.4 && k < 141.6) || (k > 295.2 && k < 303.5) || (p.s > sb - 75 && p.s < sb + 12)) return false;
  if (k > CORNER - 1.2 && k < CORNER + 1.5) return false;                 // nothing in the T or the turn
  const bay = k > BAYF.med1 && k < 292, left = (k > SQ.n + .4 && k < SQ.s - .4) || inParade(k) || (k > 137.2 && k < 146.8) || bay || (k > 319.8 && wid(k) < .02), right = !bay;   // the left curb moves out where 17th Ave widens for the light
  if (bay && p.s - lastS < 60) return false;
  if (p.side < 0 ? !left : !right){ if (!(p.side < 0 ? right : left)) return false; p.side = -p.side; }
  if (p.side > 0 && PARKS.some(([s, side]) => side > 0 && Math.abs(s - p.s) < 3.4)) return false;
  lastS = p.s; return true;
}
// The ride starts just past the Cervantes intersection (Adam: cut the first half second, "start off across the initial
// intersection").
const START = () => sAt(1) + 15;
export default {
  name:'DOWNTOWN', hood:'PALAFOX ST, BAYFRONT PKWY, 17TH AVE', kind:'scenic', seed:12, rh:4.4, speed:11, flags:[0, 1, 2], labels:true, shadows:true,
  get start(){ return START(); },
  get endAt(){ return END.s; },                   // the street ends behind the cars at the Cervantes light (hill.js), short of the track's end
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', 1.12], sun:['#fff0d8', 2.1],
  piles:{limbs:1, plywood:1}, pileOk, pileSwap, parkPiles:[...new Set(Object.values(KIT).flatMap(o => [...o.veg, ...o.other, ...o.red]))],
  haz:{}, hazOk:() => false, pg:[28, 40], hg:[30, 46], singers:0, joggers:0,
  pups:[null, 'battery', null],
  brag:'Downtown is open again.',
  learn:'THE RED CRANE BUTTON TURNS INTO BEADS, WAVE OR TAG FOR THE PARADE, THE RUN CLUB AND THE BRIDGE.',
  scenery(){ LOW = null; deal = {}; nth = gap = 0; nextRed = REDGAP[0]; lastS = -1e9; const main = useRng(seeded(1559)); buildPalafox(); useRng(main); },   // its own stream: the piles dealt after it do not move when the scenery changes
  throwHook: c => c === 2 && !!zoneAt(G.ps) && actionHook(c),   // D is BEADS, WAVE or TAG in its stretch; everywhere else it is the red flag
  // the cleared card: the piles, then what each stretch asked
  card(){
    const [a, b] = dodgeStat('statue'), [c, d] = dodgeStat('bird'), [e] = paradeStat(), [f, g] = waveStat(), [h, i] = tagStat();
    return [['PILES FLAGGED', `${W.piles.filter(p => p.ok).length} OF ${W.piles.length}`], ['WRONG FLAGS', G.stats.bad], ['STATUES DODGED', `${a} OF ${b}`], ['BEADS CAUGHT', e], ['BIRDS DUCKED', `${c} OF ${d}`], ['THE FISH', fishGot() ? 'CAUGHT' : 'DROPPED'], ['WAVES', `${f} OF ${g}`], ['BRIDGE TAGS', `${h} OF ${i}`], ['BEST COMBO', G.best]];
  },
  crane: craneState,
  evLine: showLine,                               // the HUD's small second line names each Blue Angels maneuver as it flies
  // test hook (scripts/downtownplay.mjs, smoke.mjs): where each action is and what has been done
  probe: () => ({zones:zoneList(), mark:markPeek(), parade:paradePeek(), wave:wavePeek(), fish:fishPeek(), tags:tagPeek(), show:showPeek(), statues:dodgeStat('statue'), birds:dodgeStat('bird'), tally:{wave:tally('wave'), tag:tally('tag'), beads:tally('beads'), fish:tally('fish')}}),
  tick(dt){ tickSky(SUN); show(); tickCrane(dt); tickAction(); tickDodges(); tickMarket(); tickParade(dt); tickBirds(dt); tickBayfront(dt); tickBridge(dt); tickEnd(dt); }
};
