// Small work-zone props shared by hazards and trucks. All instanced via put(); call frame() first.
// Coordinates are local to the current frame: x across, y up, z along the street (-z = forward).
import * as THREE from 'three';
import { put } from '../render/batch.js';
import { SPECIAL, GEO, GEOSET, texMat, ctex } from '../render/materials.js';
import { paintMat, coneGeo, drumGeo, workerGeo } from './models.js';

// Shaped models (world/models.js) go through put() like any primitive: put(model(name, make), 'paint', x, 0, z, 1, 1, 1, 0, ry).
SPECIAL.paint = paintMat();
export const model = (name, make) => { if (!GEO[name]){ GEO[name] = make(); GEOSET.add(GEO[name]); } return name; };

// Deterministic visual noise that does not touch the level rng (so props can vary without moving a street).
let vs = 1;
export const vseed = s => { vs = (Math.abs(s * 7919) | 0) % 2147483647 || 1; };
export const vr = (a = 0, b = 1) => a + ((vs = (vs * 16807) % 2147483647) / 2147483647) * (b - a);

// 28" traffic cone: black foot, orange body, two white reflective collars. tip = knocked over.
export function cone(x, z, tip = 0){
  if (tip) put(model('tcone', coneGeo), 'paint', x - .3, .16, z, 1, 1, 1, 0, 0, -Math.PI / 2 + .12); else put(model('tcone', coneGeo), 'paint', x, 0, z, 1, 1, 1);
}
// Orange drum with white bands.
export function drum(x, z){ put(model('tdrum', drumGeo), 'paint', x, 0, z, 1, 1, 1); }
// Type III barricade across x, width w: three striped rails on two legs, amber lamps on top.
export function barricade(x, z, w = 2.4, ry = 0){
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const y of [.55, .95, 1.35]) put('box', 'barr', x, y, z, w, .22, .05, 0, ry, 0);
  for (const k of [-1, 1]){ const px = x + k * (w / 2 - .25) * c, pz = z - k * (w / 2 - .25) * s; put('box', '#e8e8e4', px, .75, pz, .07, 1.5, .07, 0, ry, 0); put('box', '#e8e8e4', px, .04, pz, .08, .08, 1.1, 0, ry, 0); put('box', 'amber', px, 1.58, pz, .16, .16, .1, 0, ry, 0); }
}
// Orange diamond work sign on a spring stand, facing riders coming up the street. side = which curb it stands on.
export function workSign(side = 1, key = 'signwork'){
  if (!SPECIAL[key]) texMat(key, ctex(48, 48, g => { g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, 48, 48); g.strokeStyle = '#141416'; g.lineWidth = 3; g.strokeRect(3, 3, 42, 42); g.save(); g.translate(24, 24); g.rotate(Math.PI / 4); g.fillStyle = '#141416'; g.font = 'bold 11px Arial, sans-serif'; g.textAlign = 'center'; if (key === 'signwork'){ g.fillText('DEBRIS', 0, -3); g.fillText('CREW', 0, 9); } else { g.fillText('UTILITY', 0, -3); g.fillText('WORK', 0, 9); } g.restore(); }));
  put('box', '#8a8e96', 0, .65, 0, .05, 1.3, .05); for (const k of [-1, 1]) put('box', '#8a8e96', k * .3, .05, 0, .7, .05, .05, 0, k * .8, 0);
  put('box', key, 0, 1.75, .03, 1.15, 1.15, .03, 0, 0, Math.PI / 4);
  put('box', '#ff6a14', -side * .5, 2.55, 0, .3, .3, .02, 0, 0, .3); put('cyl', '#8a8e96', -side * .42, 2.35, 0, .015, .4, .015, 0, 0, .3);   // little orange flag
}
// A wheel lying on the frame's x axis (axle across the street).
export function wheel(x, z, r = .45, w = .3, hub = '#c9ccd2'){ put('cyl', '#141416', x, r, z, r, w, r, 0, 0, Math.PI / 2); put('cyl', hub, x, r, z, r * .55, w + .03, r * .55, 0, 0, Math.PI / 2); }
// Hi-vis worker at (x, z), facing local -z turned by ry. pose: 'stand', 'saw' (chainsaw in hand), 'feed' (a branch held out).
export function worker(x, z, ry = 0, hat = '#ffd23a', pose = 'stand'){ put(model('wk' + pose + hat, () => workerGeo(pose, hat)), 'paint', x, 0, z, 1, 1, 1, 0, ry, 0); }

// A rod (cable, pipe, boom) between two local points.
const _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
export function seg(x0, y0, z0, x1, y1, z1, r = .04, col = '#111111', geo = 'cyl', rz2 = r){
  _a.set(x1 - x0, y1 - y0, z1 - z0); const L = _a.length(); _q.setFromUnitVectors(UP, _a.divideScalar(L || 1)); _e.setFromQuaternion(_q);
  put(geo, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, r, L, rz2, _e.x, _e.y, _e.z);
}
// A cable hanging between two points with `sag` meters of droop, in n straight pieces.
export function cable(x0, y0, z0, x1, y1, z1, sag = .6, r = .04, n = 4, col = '#111111'){
  let px = x0, py = y0, pz = z0;
  for (let i = 1; i <= n; i++){ const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z = z0 + (z1 - z0) * t; seg(px, py, pz, x, y, z, r, col); px = x; py = y; pz = z; }
}
