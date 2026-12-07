// 12th Avenue, East Hill: the real N 12th Ave from Cervantes St north to Fairfield Dr, rebuilt
// from Adam's Street View walk (see 12th-avenue/route.js), the week after Isaias. First street, two flags.
// Uses the level hooks: scenery() replaces the default houses/oaks, tick() runs every frame,
// pileOk() keeps debris piles out of the intersections.
import { W, G } from '../state.js';
import { trackPoints } from './12th-avenue/route.js';
import { buildTwelfth, XS, CANOPY, showChunks } from './12th-avenue/build.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { inX } from './12th-avenue/street.js';

const HEMI = 1.15;
export default {
  name:'12TH AVENUE', hood:'EAST HILL: CERVANTES TO FAIRFIELD', kind:'street', rh:4.6, speed:9, flags:[0,1], labels:'flag', shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', HEMI], sun:['#fff0d8', 2.1],
  piles:{limbs:5, fronds:2, fence:3, drywall:2, awning:1, roofing:1}, haz:{limb:3, puddle:1, truck:1, pothole:1}, pg:[16, 24], hg:[40, 58], singers:0, joggers:0,
  trucks:[{t:'load', at:.47, side:1}],
  pups:['tea', 'battery', 'jet'],
  lines:['N 12TH AVE, CERVANTES TO FAIRFIELD.', 'THE OAKS MOSTLY HELD. THEIR LIMBS DID NOT.'],
  learn:'JUST TWO FLAGS. GREEN FOR ANYTHING THAT GREW. ORANGE FOR EVERYTHING ELSE. POTHOLES WILL NOT POP A TIRE, BUT THEY KILL YOUR SPEED. A DEBRIS CREW IS ALREADY LOADING UP THE STREET: GO AROUND THEIR CONES.',
  scenery: buildTwelfth,
  pileOk: p => !inX(XS, p.s, 3),
  tick(){
    tickSky(); showChunks(G.ps - 60, G.ps + 330, G.ps - 30, G.ps + 66);
    // a little darker under the full canopy blocks
    let c = 0, bd = 1e9; for (const [s, k] of CANOPY){ const d = Math.abs(s - G.ps); if (d < bd){ bd = d; c = k; } }
    W.hemi.intensity += (HEMI * (1 - .12 * c) - W.hemi.intensity) * .05;
  }
};
