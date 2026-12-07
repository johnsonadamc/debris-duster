// Pedestrians. Moved in game/update.js (which also swings l1/l2 and sways b); they collide like
// hazards (crash(n) with n.t). Each model is ~1.75 m tall with hip, knee, shoulder and elbow
// pivots; userData.anim(t) adds the secondary motion (knees, arms) and is called every frame.
// Models face local -z (their direction of travel).
import * as THREE from 'three';
import { mk, textSprite } from '../render/materials.js';
import { pickA } from '../rng.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SKIN = ['#8d5a3b', '#c58c62', '#e0b08a', '#5a3a28', '#f1c9a5', '#a8714a'];
const pivot = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// Merge each pivot's own meshes into one vertex-colored mesh, so a person is ~10 draw calls, not ~30.
const VCOL = new THREE.MeshLambertMaterial({ vertexColors:true, flatShading:true });
function bake(root){
  const nodes = []; root.traverse(o => { if (!o.isMesh) nodes.push(o); });
  for (const n of nodes){
    const ms = n.children.filter(c => c.isMesh); if (ms.length < 2) continue;
    const gs = ms.map(m => { m.updateMatrix(); const g = m.geometry.toNonIndexed(); g.deleteAttribute('uv'); g.applyMatrix4(m.matrix);
      const c = m.material.color, a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3){ a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
    for (const m of ms) n.remove(m);
    n.add(new THREE.Mesh(mergeGeometries(gs), VCOL));
  }
  return root;
}

// Leg hanging from a hip pivot: upper (shorts/pants) + knee pivot with shin and shoe.
function leg(x, parent, upper, lower, shoe, shortLen = .46){
  const hip = pivot(x, .92, 0, parent);
  mk('box', upper, .15, shortLen, .16, 0, -shortLen / 2, 0, hip);
  if (shortLen < .44) mk('box', lower, .12, .46 - shortLen, .13, 0, -shortLen - (.46 - shortLen) / 2, 0, hip);
  const knee = pivot(0, -.46, 0, hip);
  mk('box', lower, .12, .42, .13, 0, -.21, 0, knee);
  mk('box', shoe, .12, .08, .27, 0, -.44, -.05, knee); mk('box', '#f2f2ec', .125, .03, .28, 0, -.475, -.05, knee);
  return { hip, knee };
}
// Arm from a shoulder pivot: upper arm + elbow pivot with forearm and hand.
function arm(x, parent, sleeve, fore, hand){
  const sh = pivot(x, 1.42, 0, parent);
  mk('box', sleeve, .1, .3, .11, 0, -.15, 0, sh);
  const el = pivot(0, -.3, 0, sh);
  mk('box', fore, .085, .26, .09, 0, -.13, 0, el); mk('sph', hand, .055, .06, .055, 0, -.29, 0, el);
  return { sh, el };
}

// Faceless black-hoodie singer with big headphones (Bayview Park only). Hood up, no face, one
// hand holding the phone up like a mic. Walks slowly, sways, notes float up.
export function makeSinger(){
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const HD = '#121214', HD2 = '#1c1c20';
  const L = leg(-.1, b, '#1a1a1d', '#1a1a1d', '#f2f2ec'), R = leg(.1, b, '#1a1a1d', '#1a1a1d', '#f2f2ec');
  mk('box', HD, .46, .6, .29, 0, 1.18, 0, b);                       // hoodie body
  mk('box', '#0c0c0e', .46, .08, .3, 0, .9, 0, b);                  // waistband
  mk('box', HD2, .28, .15, .02, 0, 1.03, -.15, b);                  // kangaroo pocket
  for (const x of [-.05, .05]) mk('box', '#d8d8d0', .015, .16, .015, x, 1.34, -.15, b); // drawstrings
  mk('box', HD, .5, .12, .3, 0, 1.43, 0, b);                        // shoulders
  const head = pivot(0, 1.62, 0, b);
  mk('sph', HD, .17, .19, .18, 0, 0, 0, head);                     // hood
  mk('box', HD, .2, .12, .14, 0, .02, .1, head);                    // hood back drape
  mk('sph', '#000000', .11, .14, .05, 0, -.02, -.15, head);         // the void where a face would be
  const band = mk('torus', '#2a2a2e', .2, .2, .2, 0, .01, 0, head);  // headphone band
  band.scale.z = .25;
  for (const x of [-.2, .2]){ const c = mk('cyl', '#cc2222', .1, .08, .1, x, -.01, 0, head); c.rotation.z = Math.PI / 2; }
  const A = arm(-.27, b, HD, HD, '#0c0c0e'), B = arm(.27, b, HD, HD, '#0c0c0e');
  B.sh.rotation.set(-.4, 0, .25); B.el.rotation.x = 2.2;            // phone-as-mic hand up by the face
  mk('box', '#222428', .03, .14, .07, 0, -.32, -.02, B.el);
  const notes = []; for (let i = 0; i < 3; i++){ const s = textSprite(i % 2 ? '♫' : '♪', '#ffd23a', false); s.material = s.material.clone(); s.scale.set(2.4, .45, 1); g.add(s); notes.push(s); }
  g.userData = { b, notes, anim(t){
    const w = Math.sin(t * 1.6);
    L.hip.rotation.x = w * .25; R.hip.rotation.x = -w * .25; L.knee.rotation.x = -Math.max(0, -w) * .4; R.knee.rotation.x = -Math.max(0, w) * .4;
    A.sh.rotation.x = -w * .2; A.el.rotation.x = .2;
    B.sh.rotation.x = -.4 + Math.sin(t * 4.4) * .12; head.rotation.x = Math.sin(t * 4.4) * .12 - .05; head.rotation.z = Math.sin(t * 2.2) * .1;
  } };
  bake(b); return g;
}

// Jogger: running shirt or tank, shorts, bright shoes, cap or ponytail, skin tone varies.
export function makeJogger(){
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const shirt = pickA(['#ff4fa0', '#3ad1ff', '#d4ff3a', '#ff8a1f', '#f2f2ec', '#5a6a8a']), shorts = pickA(['#222222', '#2a3550', '#3a3a3a', '#6a2a3a']);
  const skin = pickA(SKIN), shoe = pickA(['#ff5a3a', '#3ad1ff', '#f2f2ec', '#c4ff3a']), tank = Math.random() < .4;
  const L = leg(-.1, b, shorts, skin, shoe, .2), R = leg(.1, b, shorts, skin, shoe, .2);
  mk('box', shirt, .36, .52, .22, 0, 1.18, 0, b);
  mk('box', shirt, .42, .1, .22, 0, 1.4, 0, b);
  mk('cyl', skin, .05, .08, .05, 0, 1.49, 0, b);
  const head = pivot(0, 1.62, 0, b);
  mk('sph', skin, .11, .13, .12, 0, 0, 0, head);
  mk('box', '#1a1a1a', .12, .02, .02, 0, .03, -.11, head);          // sunglasses
  if (Math.random() < .5){ const cap = pickA(['#f2f2ec', '#1a1a1a', '#c8202a', '#2a4a7a']); mk('sph', cap, .12, .07, .13, 0, .07, 0, head); mk('box', cap, .16, .015, .12, 0, .06, -.14, head); }
  else { const hair = pickA(['#2a1a10', '#5a3a1a', '#c8a060', '#111111']); mk('sph', hair, .12, .1, .13, 0, .05, .01, head); mk('box', hair, .05, .18, .05, 0, -.02, .15, head); }
  const sleeve = tank ? skin : shirt;
  const A = arm(-.25, b, sleeve, skin, skin), B = arm(.25, b, sleeve, skin, skin);
  b.rotation.x = -.1;
  const u = { b, l1:L.hip, l2:R.hip, anim(t){
    const w = Math.sin(t * 9);
    L.knee.rotation.x = -(.3 + Math.max(0, -w) * 1.3); R.knee.rotation.x = -(.3 + Math.max(0, w) * 1.3);
    A.sh.rotation.x = -w * .8; B.sh.rotation.x = w * .8; A.el.rotation.x = B.el.rotation.x = 1.5;
    head.rotation.x = .08;
  } };
  g.userData = u; bake(b); return g;
}
