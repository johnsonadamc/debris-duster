// Pensacola Beach: the real ride from the Casino Beach lot under the beach ball water tower, west on
// Fort Pickens Rd past the condo towers, the gas station and the oyster bar, through the Gulf Islands
// National Seashore gate, along the stretch where the road runs on the beach, to the batteries, the
// campground and Fort Pickens: rebuilt from Adam's Street View shots (see pensacola-beach/route.js),
// the week after Isaias. The final street: all three flags, sand over the road, debris trucks.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { PILES } from '../config.js';
import { trackPoints } from './pensacola-beach/route.js';
import { buildBeach, NOPILE, showChunks } from './pensacola-beach/build.js';
import { sAt } from './pensacola-beach/route.js';
import { HORIZON } from './12th-avenue/sky.js';
import { makeSunset, tickSunset } from './pensacola-beach/sunset.js';
import { buildAction, hazOk, redOk, tickBeachAction, beachStat, beachProbe } from './pensacola-beach/action.js';
import { actionHook, zoneAt } from './downtown/action.js';

// Late-morning sun from the south (the Gulf side), high: the towers on the sound side face it, as in the photos.
const SUN = new THREE.Vector3(.22, .8, .56).normalize();
let dealt = [0, 0], swaps = 0;   // how many seashore piles of each flag have been dealt on this build of the street
export default {
  name:'PENSACOLA BEACH', hood:'CASINO BEACH TO FORT PICKENS', kind:'scenic', seed:4, rh:5, speed:12, flags:[0,1,2], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 120, 520], hemi:['#eef4f8', '#e8e2cc', 1.6], sun:['#fffaf0', 2.5],
  piles:{fronds:3,limbs:2,shrubs:1,logs:1,fence:3,drywall:2,roofing:2,furniture:2,fridge:1,washer:1,awning:1,trunk:2,mixed:2}, haz:{limb:1,puddle:2,flood:2,washout:3,nails:1,crew:1,flagger:1,truck:1},
  events:[{t:'squall', at:.55}], trucks:[{t:'load', at:.3, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.82}], pg:[26,40], hg:[38,58], singers:0, joggers:0,
  pups:[null,'battery','jet',null,null],
  // one bushwacker and one plate of blackened snapper as you pass PEG LEG'S OYSTER BAR (on the right)
  treats(){ const x = W.rh - 1.5, s = sAt(1.42) + 2; return [['bushwacker', s - 6, x], ['snapper', s + 8, x]]; },
  brag:'Rode the island to Fort Pickens at sunset.',
  learn:'RIDE TO THE FORT. GOLF CARTS, CRABS AND SAND ON THE ROAD. BOOST THROUGH SAND.',
  scenery(){ dealt = [0, 0]; swaps = 0; buildBeach(); makeSunset(this, SUN); buildAction(); },
  hazOk, stat: beachStat, probe: beachProbe,
  throwHook: c => c === 2 && !!zoneAt(G.ps) && actionHook(c),   // D is WAVE only where someone is waving; elsewhere it is the red flag
  // Inside Gulf Islands National Seashore nobody lives along the road (Adam: no appliances out there): past the park
  // sign every pile becomes a seashore one with the same flag, so the mix of calls stays as it was. They are dealt in
  // turn from these lists, not drawn from the rng. Big trunks keep the red flag; a mixed pile becomes a seashore mix.
  parkPiles:[['fronds', 'seaoats', 'palmlog', 'driftwood', 'fronds', 'seaoats', 'palmlog', 'fronds', 'driftwood', 'seaoats'],
             ['sandfence', 'boardwalk', 'washup', 'sandfence', 'boardwalk', 'washup', 'boardwalk', 'sandfence']],
  pileSwap(p){
    if (p.s < sAt(2.76) - 13) return; let f = PILES[p.t].f;
    if (f === 1 && swaps++ % 3 === 2) f = 0;   // town piles are mostly household; out here more of it is plants
    const deal = this.parkPiles[f]; if (f < 0) p.wild = true; else if (deal) p.t = deal[dealt[f]++ % deal.length];
  },
  pileOk: p => !NOPILE.some(([a, b, sd]) => p.s > a && p.s < b && (!sd || sd === p.side)) && redOk(p),
  tick(dt){ tickSunset(dt); tickBeachAction(dt); showChunks(G.ps - (G.ps > sAt(8.9) ? 240 : 80), G.ps + 500, G.ps - 30, G.ps + 70); }
};
