// Small dynamic objects: rolling trash can, power-up pickups, thrown flags, the target marker.
import * as THREE from 'three';
import { mk } from '../render/materials.js';
import { FL } from '../config.js';
import { TREATS, makeTreat } from './treats.js';

export function makeCan(){ const g = new THREE.Group(); const c = mk('cyl', '#2e6b3e', .32, .9, .32, 0, .34, 0, g); c.rotation.z = Math.PI / 2; mk('box', '#f2f2ec', .3, .1, .3, .7, .1, .3, g); return g; }

// Loose dog: runs back and forth across the road (moved in game/update.js like the cans).
export function makeDog(){
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const c = ['#b8864a', '#2a2420', '#e8e0d0', '#8a5a2a'][Math.random() * 4 | 0];
  mk('box', c, .26, .26, .7, 0, .45, 0, b); mk('box', c, .2, .2, .26, 0, .62, -.42, b); mk('box', '#1a1a1a', .08, .08, .1, 0, .6, -.58, b);
  for (const x of [-.09, .09]) mk('box', c, .05, .1, .05, x, .78, -.38, b);
  const legs = []; for (const [x, z] of [[-.09, -.25], [.09, -.25], [-.09, .25], [.09, .25]]) legs.push(mk('box', c, .07, .34, .07, x, .17, z, b));
  mk('box', c, .05, .05, .3, 0, .6, .45, b).rotation.x = .6; mk('box', '#c8202a', .22, .05, .05, 0, .6, -.3, b);
  g.userData = { b, legs }; return g;
}

// Resident dragging a limb to the curb: walks across the road and back, slowly.
export function makeDragger(person){
  const g = new THREE.Group(); g.add(person);
  const br = new THREE.Group(); br.position.set(-1.5, 0, 0); g.add(br);
  mk('cyl', '#5e3c22', .07, 2.4, .07, 0, .35, 0, br).rotation.z = Math.PI / 2 - .25;
  for (const x of [-.8, -.3, .3]) mk('ico', '#3f7a33', .45, .35, .45, x, .35, (x * 7 | 0) % 2 ? .2 : -.2, br);
  g.userData = { person, br }; return g;
}

// Road crew flagger with a STOP / SLOW paddle (street 4). The paddle flips on a timer.
export function makeFlagger(person, stop, slow){
  const g = new THREE.Group(); g.add(person); person.rotation.y = Math.PI;
  mk('box', '#d4ff3a', .52, .56, .34, 0, 1.2, 0, person); mk('box', '#f2f2ec', .53, .05, .35, 0, 1.1, 0, person);   // hi-vis vest
  mk('sph', '#ffd23a', .14, .08, .15, 0, 1.76, 0, person);                                                       // hard hat
  mk('cyl', '#9a9aa2', .03, 2, .03, .35, 1, 0, g);
  const red = mk('cyl', '#d8262a', .36, .03, .36, .35, 2.15, 0, g); red.rotation.x = Math.PI / 2;
  const org = mk('box', '#ff9a1a', .5, .5, .03, .35, 2.15, 0, g); org.rotation.z = Math.PI / 4;
  stop.position.set(.35, 2.75, 0); slow.position.copy(stop.position); stop.scale.set(2.6, .49, 1); slow.scale.copy(stop.scale); g.add(stop, slow);
  g.userData = { stop, slow, red, org }; return g;
}

// Pickups: tire (a spare, +1 tire), battery (boost charge), jet (Blue Angels diamond), and the landmark food and drink in entities/treats.js.
export function makePup(t){
  if (TREATS[t]) return makeTreat(t);
  const g = new THREE.Group();
  if (t === 'tire' || t === 'tea'){ mk('torus', '#23252b', .42, .42, .5, 0, 0, 0, g); mk('torus', '#c9ccd2', .3, .3, .16, 0, 0, 0, g); mk('cyl', '#c9ccd2', .07, .1, .07, 0, 0, 0, g).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) mk('box', '#9a9da4', .6, .02, .02, 0, 0, 0, g).rotation.z = i * Math.PI / 4; }
  else if (t === 'battery'){ mk('box', '#2fd04a', .35, .6, .25, 0, 0, 0, g); mk('box', '#e8e8e8', .14, .1, .1, 0, .35, 0, g); mk('box', '#ffff80', .06, .35, .27, 0, 0, 0, g); }
  else { mk('torus', '#ffd23a', .35, .35, .35, 0, 0, 0, g); mk('cone', '#1b3a8a', .1, .5, .1, 0, 0, 0, g); mk('box', '#1b3a8a', .45, .05, .14, 0, -.05, 0, g); }
  return g;
}

export function makeFlag(c){ const fg = new THREE.Group(); mk('cyl', '#f2f2ec', .03, 1.8, .03, 0, .9, 0, fg); mk('box', FL[c].c, .03, .5, .7, 0, 1.55, .35, fg); return fg; }

// The white arrow over the next pile. Adam asked for it bigger and easier to see: on the beach it is the only hint,
// so it has a dark outline (a slightly larger back-face shell) to stand out against sand and sky.
export function makeMarker(){ const m = mk('cone', 'marker', .6, 1, .6); m.rotation.x = Math.PI; m.visible = false; m.userData.noShadow = true; const o = mk('cone', 'markerEdge', 1.3, 1.16, 1.3, 0, 0, 0, m); o.userData.noShadow = true; o.renderOrder = 18; m.renderOrder = 19; return m; }
