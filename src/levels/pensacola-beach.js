// Pensacola Beach: the real ride from the Casino Beach lot under the beach ball water tower, west on
// Fort Pickens Rd past the condo towers, the gas station and the oyster bar, through the Gulf Islands
// National Seashore gate, along the stretch where the road runs on the beach, to the batteries, the
// campground and Fort Pickens: rebuilt from Adam's Street View shots (see pensacola-beach/route.js),
// the week after Isaias. The final street: all three flags, sand over the road, debris trucks.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { at, tp, tf } from '../world/track.js';
import { trackPoints } from './pensacola-beach/route.js';
import { buildBeach, NOPILE, showChunks } from './pensacola-beach/build.js';
import { sAt } from './pensacola-beach/route.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';

// Late-morning sun from the south (the Gulf side), high: the towers on the sound side face it, as in the photos.
const SUN = new THREE.Vector3(.22, .8, .56).normalize(), _t = new THREE.Vector3();
export default {
  name:'PENSACOLA BEACH', hood:'CASINO BEACH TO FORT PICKENS', kind:'scenic', seed:4, rh:5, speed:12, flags:[0,1,2], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 120, 520], hemi:['#eef4f8', '#e8e2cc', 1.6], sun:['#fffaf0', 2.5],
  piles:{fronds:3,limbs:2,shrubs:1,logs:1,fence:3,drywall:2,roofing:2,furniture:2,fridge:1,washer:1,awning:1,trunk:2,mixed:2}, haz:{limb:1,puddle:2,flood:2,washout:3,nails:1,crew:1,flagger:1,truck:1},
  events:[{t:'squall', at:.55}], trucks:[{t:'load', at:.3, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.82}], pg:[26,40], hg:[38,58], singers:0, joggers:0,
  pups:['beer','battery','jet','snapper','grouper'],
  // chips at the food mart, bushwackers and fish at PEG LEG'S OYSTER BAR (both on the right), a beach beer at Langdon Beach and the campground
  treats(){
    const x = W.rh - 1.5, out = [];
    for (const d of [-5, 2]) out.push(['chips', sAt(1.36) + d, x]);
    for (const d of [-10, -3, 4]) out.push(['bushwacker', sAt(1.42) + 2 + d, x]);
    out.push(['snapper', sAt(1.42) + 14, x], ['grouper', sAt(1.42) + 21, x]);
    out.push(['beer', sAt(7.4), -x], ['beer', sAt(8.1), x]);
    return out;
  },
  brag:'Rode the island all the way to Fort Pickens.',
  learn:'RIDE TO THE FORT. SAND AND WATER ON THE ROAD. KEEP RIGHT.',
  scenery: buildBeach,
  pileOk: p => !NOPILE.some(([a, b, sd]) => p.s > a && p.s < b && (!sd || sd === p.side)),
  tick(){ tickSky(); at(G.ps); _t.copy(tp).addScaledVector(tf, 18); W.sun.position.copy(_t).addScaledVector(SUN, 70); showChunks(G.ps - 80, G.ps + 500, G.ps - 30, G.ps + 70); }
};
