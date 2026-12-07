// Blue Angels diamond flyover (the 'jet' pickup). Positioned per frame in render/camera.js.
import * as THREE from 'three';
import { mk } from '../render/materials.js';

export function makeJets(){ const jets = new THREE.Group(); jets.visible = false; return jets; }
export function buildJets(jets){
  for (const [dx, dz] of [[0, 0], [-2.2, 2.2], [2.2, 2.2], [0, 4.4]]){
    const j = new THREE.Group(); j.position.set(dx, 0, dz);
    mk('cone', '#1b3a8a', .3, 2.2, .3, 0, 0, 0, j).rotation.x = -Math.PI / 2; mk('box', '#1b3a8a', 2, .06, .7, 0, 0, .3, j); mk('box', '#ffd23a', 2.02, .07, .14, 0, 0, .3, j); mk('box', '#1b3a8a', .06, .6, .5, 0, .3, .9, j);
    mk('box', 'trail', .12, .12, 16, 0, 0, 9, j); jets.add(j);
  }
}
