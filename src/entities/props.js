// Small dynamic objects: rolling trash can, power-up pickups, thrown flags, the target marker.
import * as THREE from 'three';
import { mk } from '../render/materials.js';
import { FL } from '../config.js';

export function makeCan(){ const g = new THREE.Group(); const c = mk('cyl', '#2e6b3e', .32, .9, .32, 0, .34, 0, g); c.rotation.z = Math.PI / 2; mk('box', '#f2f2ec', .3, .1, .3, .7, .1, .3, g); return g; }

// Pickups: tea (tire), battery (boost charge), jet (Blue Angels diamond), mullet, waffle (points).
export function makePup(t){
  const g = new THREE.Group();
  if (t === 'tea'){ mk('cyl', '#eef6f6', .22, .5, .22, 0, 0, 0, g); mk('cyl', '#a8642a', .19, .36, .19, 0, -.05, 0, g); mk('cyl', '#ff3b3b', .03, .5, .03, .08, .4, 0, g); }
  else if (t === 'battery'){ mk('box', '#2fd04a', .35, .6, .25, 0, 0, 0, g); mk('box', '#e8e8e8', .14, .1, .1, 0, .35, 0, g); mk('box', '#ffff80', .06, .35, .27, 0, 0, 0, g); }
  else if (t === 'jet'){ mk('torus', '#ffd23a', .35, .35, .35, 0, 0, 0, g); mk('cone', '#1b3a8a', .1, .5, .1, 0, 0, 0, g); mk('box', '#1b3a8a', .45, .05, .14, 0, -.05, 0, g); }
  else if (t === 'mullet'){ mk('ico', '#8c96a0', .5, .16, .16, 0, 0, 0, g); mk('cone', '#6f7983', .14, .25, .05, .55, 0, 0, g).rotation.z = Math.PI / 2; }
  else { mk('cyl', '#e0a83a', .32, .08, .32, 0, 0, 0, g).rotation.x = Math.PI / 2; mk('box', '#b07820', .5, .04, .04, 0, .1, .06, g); mk('box', '#b07820', .5, .04, .04, 0, -.1, .06, g); }
  return g;
}

export function makeFlag(c){ const fg = new THREE.Group(); mk('cyl', '#f2f2ec', .03, 1.8, .03, 0, .9, 0, fg); mk('box', FL[c].c, .03, .5, .7, 0, 1.55, .35, fg); return fg; }

export function makeMarker(){ const m = mk('cone', 'marker', .35, .6, .35); m.rotation.x = Math.PI; m.visible = false; return m; }
