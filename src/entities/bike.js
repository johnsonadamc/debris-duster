// The player: rider on an e-bike. Built facing -z. userData: body (leans), wheels (spin), head (headlight).
import * as THREE from 'three';
import { mk } from '../render/materials.js';

export function makeBike(){
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const wheels = [];
  for (const z of [-.75, .75]){ const w = mk('torus', '#151515', .36, .36, .36, 0, .38, z, body); w.rotation.y = Math.PI / 2; wheels.push(w); }
  mk('box', '#2a8a8a', .08, .08, 1.5, 0, .7, 0, body).rotation.x = .1;
  mk('box', '#1d1d24', .2, .24, .6, 0, .62, .05, body);
  mk('box', '#5bff7a', .05, .05, .12, .11, .66, .05, body);
  mk('box', '#888888', .06, .6, .06, 0, .95, -.65, body);
  mk('box', '#cccccc', .7, .05, .05, 0, 1.25, -.65, body);
  mk('box', '#fff6c0', .16, .12, .08, 0, 1.12, -.78, body);
  mk('box', '#1d1d24', .3, .06, .4, 0, 1.05, .45, body);
  mk('box', '#ff7a1a', .5, .55, .32, 0, 1.45, .25, body).rotation.x = -.35;
  mk('box', '#ffd23a', .52, .06, .34, 0, 1.4, .25, body).rotation.x = -.35;
  mk('box', '#22305c', .16, .5, .16, -.14, .85, .1, body); mk('box', '#22305c', .16, .5, .16, .14, .85, .1, body);
  mk('box', '#e0b48a', .1, .45, .1, -.28, 1.4, -.25, body).rotation.x = -.9; mk('box', '#e0b48a', .1, .45, .1, .28, 1.4, -.25, body).rotation.x = -.9;
  mk('sph', '#f2f2ec', .2, .17, .22, 0, 1.88, -.05, body);
  const head = new THREE.SpotLight('#fff1c8', 0, 34, .5, .55, 1.2); head.position.set(0, 1.1, -.8); const tgt = new THREE.Object3D(); tgt.position.set(0, -1.2, -12); g.add(tgt); head.target = tgt; g.add(head);
  g.userData = {body, wheels, head}; return g;
}
