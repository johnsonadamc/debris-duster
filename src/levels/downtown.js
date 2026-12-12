// Downtown Pensacola (Adam, Dec 2026): a street that is NOT about debris. The ride goes down Palafox from Cervantes St
// to the bay, round the plaza, up Jefferson St, along Bayfront Pkwy and up 17th Ave under the Graffiti Bridge to
// Cervantes again, and each stretch asks something different of the rider: dodge the decorated pelican statues the storm
// knocked into the street (the crane lifting the soldier off the old monument at the square), get through the Saturday
// market spilling off the median, throw beads from inside a Mardi Gras parade, duck the birds diving for the bay and
// catch the fish the osprey drops, high-five the run club on Bayfront under the Blue Angels, and tag the Graffiti
// Bridge past the box truck stuck under it. No flags: ONE action button changes its job by the stretch (action.js).
// Time and par as on every street. Still being built: listed in PREVIEW (levels/index.js), not LEVELS, so it is only
// offered where every street is open (the artifact, ?unlock=all).
import * as THREE from 'three';
import { G } from '../state.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { trackPoints, sAt } from './downtown/route.js';
import { showRanges } from './downtown/base.js';
import { buildPalafox, showChunks } from './downtown/build.js';
import { tickCrane, craneState } from './downtown/square.js';
import { actionHook, tickAction, tickDodges, tally, dodgeStat, zoneList } from './downtown/action.js';
import { tickMarket } from './downtown/market.js';
import { tickParade, paradeStat, paradePeek } from './downtown/parade.js';
import { tickBirds, fishGot, fishPeek } from './downtown/birds.js';
import { tickBayfront, fiveStat, fivePeek, showPeek, showLine } from './downtown/bayfront.js';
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
export default {
  name:'DOWNTOWN', hood:'PALAFOX ST, BAYFRONT PKWY, 17TH AVE', kind:'scenic', bonus:true, preview:true, seed:12, rh:4.4, speed:11, flags:[], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', 1.12], sun:['#fff0d8', 2.1],
  piles:{}, pileOk:() => false, haz:{}, hazOk:() => false, pg:[24, 34], hg:[30, 46], singers:0, joggers:0,
  pups:[null, 'battery', null],
  brag:'Downtown is open again.',
  learn:'NO FLAGS DOWNTOWN. DODGE WHAT THE STORM AND THE CROWDS LEFT IN THE STREET. ONE BUTTON DOES THE JOB OF EACH STRETCH.',
  scenery(){ LOW = null; buildPalafox(); },
  throwHook: actionHook,
  // the cleared card: what was done instead of piles
  card(){
    const [a, b] = dodgeStat('statue'), [c, d] = dodgeStat('bird'), [e] = paradeStat(), [f, g] = fiveStat(), [h, i] = tagStat();
    return [['STATUES DODGED', `${a} OF ${b}`], ['BEADS CAUGHT', e], ['BIRDS DUCKED', `${c} OF ${d}`], ['THE FISH', fishGot() ? 'CAUGHT' : 'DROPPED'], ['HIGH FIVES', `${f} OF ${g}`], ['BRIDGE TAGS', `${h} OF ${i}`]];
  },
  crane: craneState,
  evLine: showLine,                               // the HUD's small second line names each Blue Angels maneuver as it flies
  // test hook (scripts/downtownplay.mjs, smoke.mjs): where each action is and what has been done
  probe: () => ({zones:zoneList(), parade:paradePeek(), five:fivePeek(), fish:fishPeek(), tags:tagPeek(), show:showPeek(), statues:dodgeStat('statue'), birds:dodgeStat('bird'), tally:{five:tally('five'), tag:tally('tag'), beads:tally('beads'), fish:tally('fish')}}),
  tick(dt){ tickSky(SUN); show(); tickCrane(dt); tickAction(); tickDodges(); tickMarket(); tickParade(dt); tickBirds(dt); tickBayfront(dt); tickBridge(dt); }
};
