// Timed events: things that happen once per street at a set point along it (level.events).
//   {t:'claw', at:.3}    claw truck pulls in right behind you (game/trucks.js): flag the next 4 piles right within 25 s
//                        for +500. Either way it then passes you on the left, so keep right.
//   {t:'squall', at:.5}  a rain band: fog closes in, rain, everything slows a little for ~14 s
// The flagger (SLOW paddle) is roadside scenery placed with the hazards: see world/level.js and game/update.js.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { scene } from '../render/renderer.js';
import { at, tp } from '../world/track.js';
import { showBanner } from '../ui/hud.js';
import { jingle, noise, tone } from '../audio.js';
import { spawnChaser } from './trucks.js';

let fired = new Set(), rain = null, fog0 = null;
const GREY = new THREE.Color('#7c8590'), _c = new THREE.Color();
export function resetEvents(){ fired = new Set(); G.ev = null; G.rain = 0; rain = null; fog0 = null; }

function start(e){
  if (e.t === 'claw'){ G.ev = {t:'claw', need:4, got:0, time:25}; showBanner(['CLAW TRUCK RIGHT BEHIND YOU!', 'FLAG THE NEXT 4 PILES RIGHT: +500'], '#ffd23a', 3.2); jingle([392, 523, 392, 523], .09); spawnChaser(); }
  else if (e.t === 'squall'){ G.rain = 14; fog0 = [scene.fog.near, scene.fog.far, scene.fog.color.clone(), scene.background && scene.background.isColor ? scene.background.clone() : null]; showBanner(['RAIN SQUALL!', 'HARD TO SEE. EASY DOES IT.'], '#6fb6ff', 2.8); noise(1.5, .08, 3000); }
}

// Called from land() with whether the flag was right.
export function flagLanded(ok){
  const e = G.ev; if (!e || e.t !== 'claw') return;
  if (!ok){ G.ev = null; showBanner(['WRONG FLAG.', 'THE CLAW TRUCK DRIVES ON.'], '#ff5050', 1.6); return; }
  if (++e.got >= e.need){ G.ev = null; if (!G.explore) G.score += 500; showBanner(['CLAW TRUCK LOADED!', '+500'], '#7dff8a', 2.4); jingle([523, 659, 784, 1047, 1319], .08); }
}

function makeRain(){
  const n = 400, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++){ const x = (Math.random() - .5) * 30, y = Math.random() * 14, z = (Math.random() - .5) * 30; pos.set([x, y, z, x + .05, y - .7, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color:'#b8c8d8', transparent:true, opacity:.55})); m.frustumCulled = false; W.LG.add(m); return m;
}

export function tickEvents(dt){
  const L = W.level, len = W.T.len;
  for (const e of L.events || []){ const k = e.t + e.at; if (!fired.has(k) && G.ps >= e.at * len){ fired.add(k); start(e); } }
  const e = G.ev;
  if (e && e.t === 'claw'){ e.time -= dt; G.evText = `CLAW ${e.need - e.got} LEFT ${Math.ceil(Math.max(0, e.time))}S`; if (e.time <= 0){ G.ev = null; showBanner(['TOO SLOW.', 'THE CLAW TRUCK PASSED YOU.'], '#ff5050', 2.4); } }
  else G.evText = (W.level.evLine && W.level.evLine()) || '';    // a street can keep its own line there (downtown: the Blue Angels' maneuver)
  // squall: fade fog in over 2 s, hold, fade out over 3 s
  if (fog0){
    G.rain = Math.max(0, G.rain - dt); const k = Math.min(1, (14 - G.rain) / 2, G.rain / 3);
    scene.fog.near = fog0[0] + (6 - fog0[0]) * k; scene.fog.far = fog0[1] + (45 - fog0[1]) * k;
    scene.fog.color.copy(_c.copy(fog0[2]).lerp(GREY, k * .8)); if (fog0[3]) scene.background.copy(_c.copy(fog0[3]).lerp(GREY, k * .8));
    if (!rain) rain = makeRain();
    rain.visible = k > .05; rain.material.opacity = .55 * k;
    at(G.ps); rain.position.set(tp.x, tp.y, tp.z);
    const a = rain.geometry.attributes.position; for (let i = 0; i < a.count; i += 2){ let y = a.getY(i) - 22 * dt; if (y < 0) y += 14; a.setY(i, y); a.setY(i + 1, y - .7); } a.needsUpdate = true;
    if (Math.random() < dt * 1.5) noise(.8, .03 * k, 2500);
    if (G.rain <= 0){ scene.fog.near = fog0[0]; scene.fog.far = fog0[1]; scene.fog.color.copy(fog0[2]); if (fog0[3]) scene.background.copy(fog0[3]); fog0 = null; rain.visible = false; tone(660, .1, 'triangle', 880, .03); }
  }
}
