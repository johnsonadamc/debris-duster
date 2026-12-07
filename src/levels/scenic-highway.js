// Scenic Highway: the real drive from 17th Ave & E Cervantes St east over the Bayou Texar bridge, then
// north along the bluffs over Escambia Bay, across I-10, to US 90: rebuilt from Adam's Street View
// shots (see scenic-highway/route.js), the week after Isaias. Last street: adds the red crane flag,
// washouts, tree crews and a flagger (the debris, hazard and event lists below are from that work).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { at, tp, tf } from '../world/track.js';
import { trackPoints } from './scenic-highway/route.js';
import { buildScenic, NOPILE, showChunks } from './scenic-highway/build.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';

// Midday sun from the south-southeast, high: storefronts on both sides of the road catch light, as in the photos.
const SUN = new THREE.Vector3(.34, .78, .52).normalize(), _t = new THREE.Vector3();
export default {
  name:'SCENIC HIGHWAY', hood:'CERVANTES TO US 90, ON THE BLUFFS', kind:'scenic', rh:5, speed:12, flags:[0,1,2], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 90, 400], hemi:['#dce8f2', '#6a7650', 1.1], sun:['#fff0d8', 2.1],
  piles:{limbs:3,fronds:2,logs:2,fence:1,drywall:1,awning:1,roofing:1,furniture:1,fridge:1,trunk:3,linetree:2,mixed:2}, haz:{limb:2,line:2,truck:1,puddle:1,washout:3,nails:1,crew:2,flagger:1},
  events:[{t:'claw', at:.2}, {t:'squall', at:.6}], trucks:[{t:'load', at:.42, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.8}], pg:[18,28], hg:[30,46], singers:0, joggers:0,
  pups:['tea','battery','jet','mullet','mullet'],
  lines:['THE BAY BRIDGE IS CLOSED.','SCENIC IS THE WAY THROUGH.'],
  learn:'NEW: RED FLAG (D) FOR THE CRANE CREW: TRUNKS TOO BIG FOR THE CLAW AND TREES ON POWER LINES. CUT LOGS STAY GREEN. WATCH FOR WASHOUTS AND TREE CREWS, AND STOP WHEN THE FLAGGER SAYS STOP. LOADED DEBRIS TRUCKS COME THE OTHER WAY DOWN THE LEFT LANE: KEEP RIGHT.',
  scenery: buildScenic,
  pileOk: p => !NOPILE.some(([a, b, sd]) => p.s > a && p.s < b && (!sd || sd === p.side)),
  tick(){ tickSky(); at(G.ps); _t.copy(tp).addScaledVector(tf, 18); W.sun.position.copy(_t).addScaledVector(SUN, 70); showChunks(G.ps - 80, G.ps + 420, G.ps - 30, G.ps + 70); }
};
