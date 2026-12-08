// Entry point: builds the scene in a fixed order, waits for the pixel font, then runs the loop.
import './styles.css';
import { W, G, keys, touch } from './state.js';
import { scene, resize, renderer } from './render/renderer.js';
import { buildTextures } from './render/materials.js';
import { render, snapCam } from './render/camera.js';
import { initWorld, buildLevel } from './world/level.js';
import { makeBike } from './entities/bike.js';
import { makeJets, buildJets } from './entities/jets.js';
import { makeMarker } from './entities/props.js';
import { update } from './game/update.js';
import { setSt, startLevel, advance, land } from './game/flow.js';
import { startFinale } from './game/finale.js';
import { PILES } from './config.js';
import { worldAt } from './world/track.js';
import { LEVELS, ALL } from './levels/index.js';
import { setButtons, showClue } from './ui/hud.js';
import { initInput, flagPress } from './input.js';
import * as share from './ui/share.js';
import * as music from './music.js';
import * as tutorial from './ui/tutorial.js';

initWorld();
W.bike = makeBike(); scene.add(W.bike);
W.jets = makeJets(); scene.add(W.jets);
initInput();

let last = performance.now();
function loop(now){ const dt = Math.min(.05, (now - last) / 1000); last = now; G.time += dt; G.stTime += dt; update(dt); render(dt); music.musicTick(); requestAnimationFrame(loop); }
(async () => {
  try { await Promise.race([document.fonts.load('18px "Press Start 2P"'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  buildTextures(); buildJets(W.jets); W.marker = makeMarker(); scene.add(W.marker);
  resize(); buildLevel(0); setButtons(); snapCam(); setSt('title'); if (G.clueTest) showClue();
  // Test hook (used by scripts/smoke.mjs and manual console testing).
  window.__dd = {get st(){ return G.st; }, get ps(){ return G.ps; }, set ps(v){ G.ps = v; }, get score(){ return G.score; }, get tires(){ return G.tires; }, get piles(){ return W.piles; }, startLevel, flagPress, advance, land, PILES, LEVELS, ALL, worldAt, keys, touch, G, W, share, music, tutorial, snapCam, get info(){ return renderer.info; }};
  window.__dd.startFinale = startFinale;
  requestAnimationFrame(loop);
})();
