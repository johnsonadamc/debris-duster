// W Jackson Street, the bonus street: the real W Jackson St riding west from N A St, past Pace Blvd and W St,
// over the railroad tracks to New Warrington Rd, rebuilt from Adam's Street View drive (jackson-street/route.js),
// the week after Isaias. "The real Pensacola": worn houses under tarps, vacant lots, block churches and corner
// stores, bigger piles that spill off the curb. Two flags, no labels. Not in LEVELS: it is listed in BONUS
// (levels/index.js) and comes after the Fort Pickens ride.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { rr } from '../rng.js';
import { put } from '../render/batch.js';
import { frame } from '../world/track.js';
import { buildPile } from '../world/piles.js';
import { PILES } from '../config.js';
import { inX } from './12th-avenue/street.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { trackPoints } from './jackson-street/route.js';
import { buildJackson, XS, NOPILE, showChunks } from './jackson-street/build.js';
import { tickRiders, riderState } from './jackson-street/riders.js';
import { throwBag, tickCameras, nearCamera, camStat, CAMS } from './jackson-street/cameras.js';
import { buildFade, tickFade, fading, fadeState } from './jackson-street/fadeout.js';

const SUN = new THREE.Vector3(.2, .8, .56).normalize();   // midday, from the south: the rider heads west with the sun on the left
export default {
  name:'JACKSON STREET', hood:'BONUS: A STREET TO NEW WARRINGTON', kind:'street', bonus:true, seed:11, rh:4.6, speed:11, flags:[0,1], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', 1.12], sun:['#fff0d8', 2.1],
  piles:{limbs:4, fronds:2, logs:2, shrubs:1, fence:2, drywall:2, roofing:3, furniture:3, fridge:2, washer:1, awning:1, mixed:2}, haz:{pothole:4, limb:3, puddle:1, nails:2, flood:1},
  pg:[24, 34], hg:[30, 46], singers:0, joggers:0,
  trucks:[{t:'oncoming', at:.07, kind:'lift'}, {t:'pass', at:.2, kind:'lift3'}, {t:'load', at:.36, side:1}, {t:'pass', at:.44, kind:'coal1'}, {t:'oncoming', at:.58}, {t:'oncoming', at:.7, kind:'lift2'}, {t:'pass', at:.8, kind:'lift'}],
  pups:[null, 'battery', 'jet', null],
  brag:'Jackson Street got its turn.',
  learn:'THE PILES ARE BIGGER OUT HERE. SAME TWO FLAGS.',
  scenery(){ buildJackson(); buildFade(); },
  pileOk: p => !inX(XS.filter(x => !x.side || x.side === p.side), p.s, 6) && !NOPILE.some(([a, b]) => p.s > a && p.s < b) && !nearCamera(p.s, p.side),
  throwHook: throwBag, stat: camStat, cams: () => CAMS, riders: riderState, fade: fadeState,
  // Bigger piles (Adam: "bigger and somewhat spilling out into the streets"): a second heap of the same kind right behind
  // the first, and loose pieces of it off the curb into the edge of the lane. The spill is the same stuff as the pile.
  pileBuilt(p){
    if (fading(p.s)) p.done = true;   // the street fades out from here (fadeout.js): the pile is still there, but nobody is asked to flag it
    buildPile({...p, s:p.s + 2.7}); const f = PILES[p.t].f, side = p.side, rh = W.rh;
    for (let i = 0; i < 7; i++){
      frame(p.s + rr(-2.2, 4.6), side * (rh + rr(-1.25, .7)));
      if (f === 0 || (f < 0 && i % 2)){ put('cyl', '#5a4a3a', 0, .07, 0, rr(.04, .08), rr(.8, 1.7), rr(.04, .08), 0, rr(0, 3), Math.PI / 2); if (i % 2) put('ico', i % 3 ? '#3f7a33' : '#2e5e2a', rr(-.3, .3), .12, rr(-.3, .3), rr(.2, .34), .12, rr(.2, .34)); }
      else put('box', ['#d8c39a', '#e8e4da', '#8a6a46', '#3e3e42', '#f2a7b8'][i % 5], 0, .05, 0, rr(.3, .9), .05, rr(.15, .5), 0, rr(0, 3), 0);
    }
  },
  tick(dt){ tickSky(SUN); showChunks(G.ps - 60, G.ps + 330, G.ps - 30, G.ps + 66); tickCameras(dt); tickRiders(dt); tickFade(dt); }
};
