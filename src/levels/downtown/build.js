// Assembles the downtown street: the whole route's ground and bay (base.js), Palafox from Cervantes down Gage Hill to
// Wright St (piece 1: the street, the square and its set piece, the monument coming down, the blocks on both sides, the
// toppled pelican statues), then everything from Wright St to the end, stretch by stretch (layout.js), and the sky.
// Downtown got its power back first, so the signals work and nothing here is a curb pile: this street is about other
// things (see downtown.js).
import { W } from '../../state.js';
import { flushKit, buildKitTextures, showChunks, TX } from '../12th-avenue/kit.js';
import { signTextures, edge } from '../12th-avenue/street.js';
import { buildingTextures, initBuildings } from '../12th-avenue/buildings.js';
import { makeSky } from '../12th-avenue/sky.js';
import { initRoute, sAt, stopAt, crossings } from './route.js';
import { buildStreet, flatMap, P1 } from './street.js';
import { dtTextures } from './paint.js';
import { buildSquare, resetCrane } from './square.js';
import { buildPelicans } from './pelicans.js';
import { buildBlocks } from './blocks.js';
import { buildBase } from './base.js';
import { buildLayout } from './layout.js';
import { RB } from './ring.js';
import { resetAction } from './action.js';
import { buildMarket } from './market.js';
import { buildParade } from './parade.js';
import { POSTS } from './streets.js';
import { buildBirds } from './birds.js';
import { buildBayfront } from './bayfront.js';
import { buildBridge } from './bridge.js';

export let XS = [];
export function buildPalafox(){
  const rh = W.rh;
  buildKitTextures(); signTextures(); buildingTextures(); const TXD = dtTextures();
  initRoute(); XS = crossings(); initBuildings({rh, E:edge(rh), dmg:0}); resetCrane(); resetAction(); POSTS.length = 0;
  buildBase(TXD.road);
  buildStreet({XS, pavers:TXD.pavers});
  buildSquare(TXD);
  buildBlocks(sAt(P1), TXD, {coq:TXD.coqMat, grass:flatMap(TX.grass)}, XS);
  buildPelicans();
  buildLayout(XS, TXD);
  buildMarket(); buildParade(XS); buildBirds(); buildBayfront(); buildBridge();
  makeSky(undefined, { cover:.4 });
  W.sv = {sAt, stopAt, RB};                      // test hook: photo N of the drive is at W.sv.sAt(N); RB: the roundabout (ring.js)
  flushKit(W.LG); showChunks(-60, 300);
}
export { showChunks };
