// Pedestrians. Animated in game/update.js; they collide like hazards (crash(n) with n.t).
import * as THREE from 'three';
import { mk, textSprite } from '../render/materials.js';
import { pickA } from '../rng.js';

// Faceless black-hoodie singer with headphones (Bayview Park only).
export function makeSinger(){
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  mk('box', '#2a2f45', .17, .8, .17, -.12, .4, 0, b); mk('box', '#2a2f45', .17, .8, .17, .12, .4, 0, b);
  mk('box', '#121214', .6, .75, .36, 0, 1.18, 0, b);
  mk('box', '#121214', .14, .6, .14, -.36, 1.2, 0, b); const arm = mk('box', '#121214', .14, .55, .14, .34, 1.55, 0, b); arm.rotation.z = 2.4;
  mk('sph', '#121214', .27, .3, .27, 0, 1.78, 0, b); mk('box', '#020202', .26, .3, .06, 0, 1.75, -.24, b);
  mk('box', '#cc2222', .09, .16, .16, -.28, 1.78, 0, b); mk('box', '#cc2222', .09, .16, .16, .28, 1.78, 0, b); mk('box', '#333333', .6, .05, .06, 0, 2.02, 0, b);
  const notes = []; for (let i = 0; i < 3; i++){ const s = textSprite(i % 2 ? '♫' : '♪', '#ffd23a', false); s.material = s.material.clone(); s.scale.set(2.4, .45, 1); g.add(s); notes.push(s); }
  g.userData = {b, notes}; return g;
}
export function makeJogger(){
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const shirt = pickA(['#ff4fa0', '#3ad1ff', '#d4ff3a', '#ff8a1f']);
  const l1 = mk('box', '#222222', .15, .75, .15, -.12, .4, 0, b), l2 = mk('box', '#222222', .15, .75, .15, .12, .4, 0, b);
  mk('box', shirt, .5, .65, .3, 0, 1.15, 0, b); mk('sph', '#c58c62', .2, .22, .2, 0, 1.68, 0, b); mk('box', '#f2f2ec', .42, .08, .3, 0, 1.88, 0, b);
  g.userData = {b, l1, l2}; return g;
}
