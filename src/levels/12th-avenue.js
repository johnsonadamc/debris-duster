// 12th Avenue, East Hill: the real N 12th Ave from Cervantes St north to Fairfield Dr, rebuilt
// from Adam's Street View walk (see 12th-avenue/route.js), the week after Isaias. First street, two flags.
// Uses the level hooks: scenery() replaces the default houses/oaks, tick() runs every frame,
// pileOk() keeps debris piles out of the intersections.
import { W, G } from '../state.js';
import { trackPoints } from './12th-avenue/route.js';
import { buildTwelfth, XS, CANOPY, ZRUNS, showChunks } from './12th-avenue/build.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { inX } from './12th-avenue/street.js';

const HEMI = 1.15;
export default {
  name:'12TH AVENUE', hood:'EAST HILL: CERVANTES TO FAIRFIELD', kind:'street', rh:4.6, speed:9, flags:[0,1], labels:'flag', shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', HEMI], sun:['#fff0d8', 2.1],
  piles:{limbs:5, fronds:2, fence:3, drywall:2, awning:1, roofing:1}, haz:{limb:3, puddle:1, truck:1, pothole:1}, pg:[16, 24], hg:[40, 58], singers:0, joggers:0,
  trucks:[{t:'load', at:.47, side:1}],
  pups:['ipa', 'ale', 'taco', 'chips', 'battery', 'battery', 'jet', 'jet'],
  // a short trail of each by the place it comes from: ale at the corner pub, tacos at the taco shop, chips at the gas station, IPA at the grill & bar
  treats(){
    const out = [], row = (zone, t, n = 2) => { const r = ZRUNS.find(r => r.z === zone); if (!r) return; const m = Math.max(24, (r.a + r.b) / 2); for (let i = 0; i < n; i++) out.push([t, m + (i - (n - 1) / 2) * 7, r.sd * (W.rh - 1.5)]); };
    row('pubcorner', 'ale'); row('pizza', 'taco', 3); row('stripgreen', 'ipa', 1); row('gas', 'chips', 3); row('patio', 'ipa'); row('cafe', 'taco', 1);
    return out;
  },
  how:true, examples:['LIMBS, PALM FRONDS', 'FENCE, DRYWALL, AWNINGS'],
  brag:'East Hill is looking better.',
  learn:'STEER AROUND EVERYTHING ELSE IN THE ROAD.',
  scenery: buildTwelfth,
  pileOk: p => !inX(XS, p.s, 3),
  tick(){
    tickSky(); showChunks(G.ps - 60, G.ps + 330, G.ps - 30, G.ps + 66);
    // a little darker under the full canopy blocks
    let c = 0, bd = 1e9; for (const [s, k] of CANOPY){ const d = Math.abs(s - G.ps); if (d < bd){ bd = d; c = k; } }
    W.hemi.intensity += (HEMI * (1 - .12 * c) - W.hemi.intensity) * .05;
  }
};
