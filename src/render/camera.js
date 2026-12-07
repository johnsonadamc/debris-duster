// Chase camera, bike placement, target marker/label, jets flyover, and the two-pass render (scene > low-res rt > CRT).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { PILES } from '../config.js';
import { renderer, scene, cam } from './renderer.js';
import { rt, post, postScene, postCam } from './crt.js';
import { textSprite } from './materials.js';
import { at, tp, tf, tr, yawOf, worldAt } from '../world/track.js';
import { target } from '../game/flow.js';
import { poseBike } from '../entities/bike.js';

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), _f = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3();
function bikeTransform(dt = 0){
  const bike = W.bike;
  at(G.ps); const base = yawOf(tf); bike.position.copy(tp).addScaledVector(tr, G.px); bike.rotation.set(0, base - G.ph, 0);
  poseBike(dt);
  bike.visible = !(G.inv > 0 && (G.time * 14 | 0) % 2);
  const cy = base - G.ph * .5; _f.set(-Math.sin(cy), 0, -Math.cos(cy));
}
// Look-around (explore mode): yaw spins the view around the rider, pitch raises/lowers it, dist zooms.
const _d = new THREE.Vector3();
function lookDir(){ const L = G.look; return _d.copy(_f).applyAxisAngle(THREE.Object3D.DEFAULT_UP, L.yaw); }
function desiredCam(){ const L = G.look; _b.copy(W.bike.position).addScaledVector(lookDir(), -L.dist); _b.y = W.bike.position.y + Math.max(.6, 2.5 + L.pitch * 5) * L.dist / 5.4; return _b; }
function desiredLook(out){ out.copy(W.bike.position).addScaledVector(lookDir(), 6); out.y += .9 - G.look.pitch * 2.5; return out; }
export function snapCam(){ bikeTransform(); camPos.copy(desiredCam()); desiredLook(camLook); }
export function render(dt){
  const time = G.time, bike = W.bike, marker = W.marker;
  bikeTransform(dt);
  // the view eases back behind the rider once you ride at full speed again, or when explore is off
  const L = G.look; if (!G.explore || (G.pv > 6 && !L.drag)){ const e = 1 - Math.exp(-2.5 * dt); L.yaw -= L.yaw * e; L.pitch -= L.pitch * e; L.dist += (5.4 - L.dist) * e; }
  const k = 1 - Math.exp(-6 * dt); camPos.lerp(desiredCam(), k);
  camLook.lerp(desiredLook(_v), k);
  cam.position.copy(camPos); if (G.shake > 0){ cam.position.x += (Math.random() - .5) * G.shake; cam.position.y += (Math.random() - .5) * G.shake; }
  cam.lookAt(camLook);
  if (W.debugCam) W.debugCam(cam);   // test hook: screenshot scripts can aim the camera
  const tg = G.st === 'play' ? target() : null;
  marker.visible = !!tg;
  if (tg){
    worldAt(tg.s, tg.side * (W.rh + 1.8), 3.1 + Math.sin(time * 6) * .2, marker.position); marker.rotation.y += dt * 4;
    if (W.level.labels){ const txt = PILES[tg.t].label; let label = W.label; if (!label || label.userData.t !== txt){ if (label) scene.remove(label); label = W.label = textSprite(txt); label.scale.set(4, .75, 1); label.userData.t = txt; scene.add(label); } label.visible = true; label.position.copy(marker.position); label.position.y += 1; }
  } else if (W.label) W.label.visible = false;
  if (G.jetT >= 0){ const jets = W.jets; G.jetT += dt; jets.visible = true; at(G.ps); jets.position.copy(tp).addScaledVector(tf, -30 + G.jetT * 34); jets.position.y += 15; jets.rotation.y = yawOf(tf); if (G.jetT > 3){ G.jetT = -1; jets.visible = false; } }
  post.uniforms.uTime.value = time; post.uniforms.uFlash.value = G.flash;
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
