// Palafox Street, downtown Pensacola (Adam, Dec 2026): a street that is NOT about debris. The ride goes down Palafox from
// Cervantes St to the bay, along Bayfront Pkwy and up 17th Ave, and each stretch asks something different of the rider.
// It is being built a piece at a time and is only offered where every street is open (the artifact, ?unlock=all): it is
// listed in PREVIEW (levels/index.js), not LEVELS. Piece 1 is the top of the hill: the square where a crane is lifting
// the soldier off the old monument, then the decorated pelican statues the storm knocked into the street on the way
// down to Wright St. No flags; points for every statue passed clean, the clock and par as on every street.
import * as THREE from 'three';
import { G } from '../state.js';
import { tickSky, HORIZON } from './12th-avenue/sky.js';
import { trackPoints } from './downtown/route.js';
import { buildPalafox, showChunks } from './downtown/build.js';
import { tickCrane, craneState } from './downtown/square.js';
import { tickPelicans, pelicanStat } from './downtown/pelicans.js';

const SUN = new THREE.Vector3(-.3, .82, .48).normalize();   // late morning from the south-east: the rider heads south, the east side lit
export default {
  name:'PALAFOX STREET', hood:'DOWNTOWN: CERVANTES DOWN THE HILL', kind:'scenic', bonus:true, preview:true, seed:12, rh:4.4, speed:11, flags:[], labels:false, shadows:true,
  pts:trackPoints(),
  sky:'#9cc0e0', fog:[HORIZON, 70, 340], hemi:['#d8e6f2', '#5a6a40', 1.12], sun:['#fff0d8', 2.1],
  piles:{}, pileOk:() => false, haz:{}, hazOk:() => false, pg:[24, 34], hg:[30, 46], singers:0, joggers:0,
  pups:[null, 'battery', null],
  brag:'Palafox is open again.',
  learn:'NO FLAGS DOWNTOWN. THE STORM KNOCKED THE PELICAN STATUES INTO THE STREET: STEER CLEAR OF EVERY ONE.',
  scenery(){ buildPalafox(); },
  // the cleared card: statues instead of piles
  card(){ const [a, b] = pelicanStat(); return [['STATUES DODGED', `${a} OF ${b}`], ['STATUES HIT', b - a - pelicanStat(true)], ['BEST COMBO', G.best]]; },
  crane: craneState,
  tick(dt){ tickSky(SUN); showChunks(G.ps - 60, G.ps + 330, G.ps - 30, G.ps + 66); tickCrane(dt); tickPelicans(); }
};
