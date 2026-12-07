// Sky dome (clear post-storm afternoon with fair-weather cumulus) and a sun that casts shadows
// around the rider, so the oak canopy throws dappled shade on the road.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { cam } from '../../render/renderer.js';
import { at, tp, tf } from '../../world/track.js';
import { tex } from './kit.js';

export const HORIZON = '#d3dee6';
// Direction toward the sun: SW, ~40 degrees up (north is -z, east is +x).
const SUN = new THREE.Vector3(-.49, .64, .59).normalize();
let dome = null;
export function makeSky(below = '#8a9a7a'){
  const t = tex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h / 2); gr.addColorStop(0, '#2f6db4'); gr.addColorStop(.6, '#77a9d8'); gr.addColorStop(1, HORIZON);
    g.fillStyle = gr; g.fillRect(0, 0, w, h / 2); g.fillStyle = below; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 110; i++){
      const cx = Math.random() * w, cy = 70 + Math.random() * 52, s = 3 + Math.random() * 8 * (cy / 120);
      for (let k = 0; k < 7; k++){ const x = cx + (Math.random() - .5) * s * 3.5, y = cy - Math.random() * s * .8; g.fillStyle = '#c8d2dc'; g.beginPath(); g.ellipse(x, y + s * .25, s, s * .55, 0, 0, 7); g.fill(); g.fillStyle = '#f8fafc'; g.beginPath(); g.ellipse(x - s * .1, y, s * .9, s * .55, 0, 0, 7); g.fill(); }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  dome = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 12), new THREE.MeshBasicMaterial({map:t, side:THREE.BackSide, fog:false, depthWrite:false}));
  dome.renderOrder = -1; dome.frustumCulled = false; dome.userData.noShadow = true; W.LG.add(dome);
  const sun = W.sun; sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -42; c.right = 42; c.top = 42; c.bottom = -42; c.near = 1; c.far = 160; c.updateProjectionMatrix();
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
}
const _t = new THREE.Vector3();
export function tickSky(){
  if (dome) dome.position.copy(cam.position);
  const sun = W.sun; at(G.ps); _t.copy(tp).addScaledVector(tf, 18);
  sun.target.position.copy(_t); sun.target.updateMatrixWorld();
  sun.position.copy(_t).addScaledVector(SUN, 70);
}
