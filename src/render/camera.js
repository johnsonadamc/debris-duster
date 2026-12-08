// Chase camera, bike placement, target marker/label, jets flyover, and the two-pass render (scene > low-res rt > CRT).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { renderer, scene, cam, screenEl } from './renderer.js';
let goneWas = 0;
import { rt, post, postScene, postCam } from './crt.js';
import { at, tp, tf, tr, yawOf, worldAt } from '../world/track.js';
import { target } from '../game/flow.js';
import { poseBike } from '../entities/bike.js';
import { tickPlacards } from '../ui/placards.js';
import { showFireworks } from '../entities/fireworks.js';
import { tickJets, thinSmoke } from '../entities/jets.js';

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
const FIN = {yaw:-.2, pitch:-.23, dist:6.6};
// The winner picture (ui/share.js): a square frame of the rider from a low camera, drawn off screen at the game's own
// look (a low-res scene through the CRT pass, exactly doubled), so it does not depend on the size or shape of the
// player's screen. `jets` puts the Blue Angels' Delta Flat Pass in the sky at that many seconds into the pass.
// `rise` slides the view down so the rider sits above the middle and leaves the bottom for the numbers.
// The rider's fist is up while the finale runs (bike.js `cheer`).
// Returns a 2D canvas, or null if the picture could not be read back.
export function heroShot(size = 1080, {yaw = .32, pitch = -.25, dist = 5.6, fov = 62, rise = .3, jets = 2.7} = {}){
  const low = size / 2, a = new THREE.WebGLRenderTarget(low, low, {minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, samples:4}), b = new THREE.WebGLRenderTarget(size, size);
  const L = G.look, keep = {yaw:L.yaw, pitch:L.pitch, dist:L.dist, pos:cam.position.clone(), q:cam.quaternion.clone(), aspect:cam.aspect, fov:cam.fov, jetT:G.jetT, inv:G.inv, mark:W.marker.visible,
    tex:post.uniforms.tDiffuse.value, low:post.uniforms.uLow.value.clone(), res:post.uniforms.uRes.value.clone(), flash:post.uniforms.uFlash.value};
  let out = null;
  try {
    G.inv = 0; bikeTransform(0); Object.assign(L, {yaw, pitch, dist});
    cam.position.copy(desiredCam()); cam.lookAt(desiredLook(_v)); cam.aspect = 1 / (1 + rise); cam.fov = fov; cam.setViewOffset(size, size * (1 + rise), 0, size * rise, size, size); cam.updateProjectionMatrix();
    W.marker.visible = false; tickPlacards(null); showFireworks(false);
    if (jets != null && W.launchJets){ W.launchJets(0); G.jetT = jets; } tickJets(0);
    if (jets != null){ W.jets.rotation.y += yaw * 1.5; W.jets.position.y -= 13.4; W.jets.updateMatrixWorld(true); thinSmoke(.3); }   // the real pass is too high for a square frame: bring it down into the sky beside the rider
    renderer.setRenderTarget(a); renderer.render(scene, cam);
    post.uniforms.tDiffuse.value = a.texture; post.uniforms.uLow.value.set(low, low); post.uniforms.uRes.value.set(size, size); post.uniforms.uFlash.value = 0;
    renderer.setRenderTarget(b); renderer.render(postScene, postCam);
    const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(b, 0, 0, size, size, px);
    out = document.createElement('canvas'); out.width = out.height = size; const g = out.getContext('2d'), im = g.createImageData(size, size), row = size * 4;
    for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * row, (size - y) * row), y * row);   // GL rows run bottom to top
    g.putImageData(im, 0, 0);
  } catch (e) { out = null; }
  showFireworks(true); renderer.setRenderTarget(null); Object.assign(L, {yaw:keep.yaw, pitch:keep.pitch, dist:keep.dist}); cam.clearViewOffset(); cam.position.copy(keep.pos); cam.quaternion.copy(keep.q); cam.aspect = keep.aspect; cam.fov = keep.fov; cam.updateProjectionMatrix();
  post.uniforms.tDiffuse.value = keep.tex; post.uniforms.uLow.value.copy(keep.low); post.uniforms.uRes.value.copy(keep.res); post.uniforms.uFlash.value = keep.flash;
  G.inv = keep.inv; G.jetT = keep.jetT < 0 ? -1 : keep.jetT; W.marker.visible = keep.mark; if (keep.jetT < 0) W.jets.visible = false;
  a.dispose(); b.dispose(); return out;
}
export function snapCam(){ bikeTransform(); camPos.copy(desiredCam()); desiredLook(camLook); }
export function render(dt){
  const time = G.time, bike = W.bike, marker = W.marker;
  bikeTransform(dt);
  // the view eases back behind the rider once you ride at full speed again, or when explore is off
  const L = G.look;
  // finale: the view drops low behind the rider and swings a little to one side, so the sky ahead fills the frame
  if (W.fin && (G.st === 'finale' || G.st === 'win')){ const e = 1 - Math.exp(-1.3 * dt); L.yaw += (FIN.yaw + Math.sin(time * .22) * .06 - L.yaw) * e; L.pitch += (FIN.pitch - L.pitch) * e; L.dist += (FIN.dist - L.dist) * e; }
  else if (!G.explore || (G.pv > 6 && !L.drag)){ const e = 1 - Math.exp(-2.5 * dt); L.yaw -= L.yaw * e; L.pitch -= L.pitch * e; L.dist += (5.4 - L.dist) * e; }
  const k = 1 - Math.exp(-6 * dt); camPos.lerp(desiredCam(), k);
  camLook.lerp(desiredLook(_v), k);
  cam.position.copy(camPos); if (G.shake > 0){ cam.position.x += (Math.random() - .5) * G.shake; cam.position.y += (Math.random() - .5) * G.shake; }
  cam.lookAt(camLook);
  if (W.debugCam) W.debugCam(cam);   // test hook: screenshot scripts can aim the camera
  const tg = G.st === 'play' ? target() : null;
  marker.visible = !!tg;
  if (tg){
    worldAt(tg.s, tg.side * (W.rh + 1.8), 3.5 + Math.sin(time * 6) * .25, marker.position); marker.rotation.y += dt * 4;
  }
  tickPlacards(tg);
  tickJets(dt);
  post.uniforms.uTime.value = time; post.uniforms.uFlash.value = G.flash;
  // W.gone (0 to 1): a street's picture dissolving (Jackson St's ending). The top bar, pops and banner fade with it (--gone in styles.css).
  const gone = W.gone || 0; post.uniforms.uGone.value = gone; if (gone !== goneWas){ goneWas = gone; screenEl.style.setProperty('--gone', gone.toFixed(3)); }
  renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
