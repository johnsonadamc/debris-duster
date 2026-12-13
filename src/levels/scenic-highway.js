// Scenic Highway: the real drive from 17th Ave & E Cervantes St east over the Bayou Texar bridge, then
// north along the bluffs over Escambia Bay, across I-10, to US 90: rebuilt from Adam's Street View
// shots (see scenic-highway/route.js), the week after Isaias. Second street: adds the red crane flag,
// washouts, tree crews and a flagger (the debris, hazard and event lists below are from that work).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { trackPoints } from './scenic-highway/route.js';
import { buildScenic, NOPILE, PEANUTS, showChunks } from './scenic-highway/build.js';
import { sAt } from './scenic-highway/route.js';
import { R } from './scenic-highway/terrain.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { actionOk, tickAction } from './scenic-highway/action.js';

// Midday sun from the south-southeast, high: storefronts on both sides of the road catch light, as in the photos.
const SUN = new THREE.Vector3(.34, .78, .52).normalize();
export default {
  name:'SCENIC HIGHWAY', hood:'CERVANTES TO US 90, ON THE BLUFFS', kind:'scenic', seed:3, rh:5, speed:12, flags:[0,1,2], labels:true, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 90, 400], hemi:['#dce8f2', '#6a7650', 1.1], sun:['#fff0d8', 2.1],
  piles:{limbs:3,fronds:2,logs:2,fence:1,drywall:1,awning:1,roofing:1,furniture:1,fridge:1,trunk:3,linetree:2,mixed:2}, haz:{limb:2,line:2,truck:1,puddle:1,washout:3,nails:1,crew:2,flagger:1},
  events:[{t:'claw', at:.2}, {t:'squall', at:.6}], trucks:[{t:'load', at:.42, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.8}], pg:[26,40], hg:[38,58], singers:0, joggers:0,
  pups:[null,'battery','jet',null,null],
  // one bag of boiled peanuts at the roadside stand on the gravel pull-off, one soft serve at the dairy bar by I-10 (both on the right)
  treats(){ const x = W.rh - 1.5; return [['peanuts', sAt(PEANUTS) + 3, x], ['softserve', R.gas + 40, x]]; },
  brag:'The bluffs are clear.',
  learn:'LIMBS AND JUNK IN ONE PILE? NO FLAG, RIDE PAST IT. KEEP RIGHT FOR TRUCKS.',
  scenery: buildScenic,
  pileOk: p => !NOPILE.some(([a, b, sd]) => p.s > a && p.s < b && (!sd || sd === p.side)),
  hazOk: actionOk,   // no generated hazard inside a set piece's stretch (action.js)
  tick(dt){ tickSky(SUN); showChunks(G.ps - 80, G.ps + 420, G.ps - 30, G.ps + 70); tickAction(dt); }
};
