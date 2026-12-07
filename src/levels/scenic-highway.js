// Scenic Highway: the real drive from 17th Ave & E Cervantes St east over the Bayou Texar bridge, then
// north along the bluffs over Escambia Bay, across I-10, to US 90: rebuilt from Adam's Street View
// shots (see scenic-highway/route.js), the week after Isaias. Second street: adds the red crane flag,
// washouts, tree crews and a flagger (the debris, hazard and event lists below are from that work).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { at, tp, tf } from '../world/track.js';
import { trackPoints } from './scenic-highway/route.js';
import { buildScenic, NOPILE, showChunks } from './scenic-highway/build.js';
import { sAt } from './scenic-highway/route.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';

// Midday sun from the south-southeast, high: storefronts on both sides of the road catch light, as in the photos.
const SUN = new THREE.Vector3(.34, .78, .52).normalize(), _t = new THREE.Vector3();
export default {
  name:'SCENIC HIGHWAY', hood:'CERVANTES TO US 90, ON THE BLUFFS', kind:'scenic', seed:3, rh:5, speed:12, flags:[0,1,2], labels:true, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 90, 400], hemi:['#dce8f2', '#6a7650', 1.1], sun:['#fff0d8', 2.1],
  piles:{limbs:3,fronds:2,logs:2,fence:1,drywall:1,awning:1,roofing:1,furniture:1,fridge:1,trunk:3,linetree:2,mixed:2}, haz:{limb:2,line:2,truck:1,puddle:1,washout:3,nails:1,crew:2,flagger:1},
  events:[{t:'claw', at:.2}, {t:'squall', at:.6}], trucks:[{t:'load', at:.42, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.8}], pg:[26,40], hg:[38,58], singers:0, joggers:0,
  pups:['slush','battery','jet','peanuts','chips'],
  // boiled peanuts along the bay bluffs, snacks at the food mart, soft serve at the dairy bar by I-10 (both on the right)
  treats(){
    const x = W.rh - 1.5, out = [];
    for (const m of [.9, 1.5]) out.push(['peanuts', sAt(m) + 8, -x]);
    for (const m of [3.3, 5.8, 9.6]) for (const d of [0, 7]) out.push(['peanuts', sAt(m) + d, x]);
    for (const d of [-6, 1]) out.push(['chips', sAt(7.085) + d, x]), out.push(['slush', sAt(7.085) + 14 + d, x]);
    for (const d of [0, 7, 14]) out.push(['softserve', sAt(7.085) + 32 + d, x]);
    return out;
  },
  brag:'The bluffs are clear.',
  learn:'LIMBS AND JUNK IN ONE PILE? NO FLAG, RIDE PAST IT. KEEP RIGHT FOR TRUCKS.',
  scenery: buildScenic,
  pileOk: p => !NOPILE.some(([a, b, sd]) => p.s > a && p.s < b && (!sd || sd === p.side)),
  tick(){ tickSky(); at(G.ps); _t.copy(tp).addScaledVector(tf, 18); W.sun.position.copy(_t).addScaledVector(SUN, 70); showChunks(G.ps - 80, G.ps + 420, G.ps - 30, G.ps + 70); }
};
