// The cargo ship moored across the slip from S Jefferson St (Adam's photos, stops 144 to 152): a long dark navy hull with
// a red band at the waterline, hatch covers with four yellow deck cranes raised between them, and at the stern (the north
// end, past the rider's right shoulder by stop 151) the white house: decks of windows, the bridge across the top with its
// wings out past the sides, orange lifeboats in their davits, a funnel and a mast. No name or markings. One merged mesh.
import { W } from '../../state.js';
import { Solid, paintMat } from '../../world/models.js';
import { worldAt } from '../../world/track.js';
import * as THREE from 'three';

const NAVY = '#1e2838', BOOT = '#6e2a2c', DECK = '#3a4452', WHITE = '#eeeeea', YEL = '#e0a820', GLASS = '#24323e', HATCH = '#2e3a4a', ORANGE = '#ea6a20';
function shipGeo(){
  const S = new Solid(), L = 104, B = 9.4, D = 9.6, z0 = -L / 2, z1 = L / 2, zb = z1 + 15;
  const two = (a, b, c, d, col) => { S.quad(a, b, c, d, col); S.quad(d, c, b, a, col); };
  // the hull: the sides, the red band at the waterline, the deck
  S.box(NAVY, 2 * B, D - .5, L, 0, (D - .5) / 2 + .5, 0); S.box(BOOT, 2 * B + .1, 1.6, L - .4, 0, -.3, 0); S.box(DECK, 2 * B - .4, .1, L - .4, 0, D + .02, 0);
  S.box('#4a5462', 2 * B + .14, .22, L - .2, 0, D - .1, 0);                                     // the bulwark's capping, a faint line along the top
  // the bow: the sides sweep in to the stem, the band under them, the forecastle deck
  const t = 1.5 / (D + 2.2), zw = zb - 6 + 6 * t;
  for (const sx of [-1, 1]){ two([sx * B, .5, z1], [sx * B, D, z1], [0, D + 1.2, zb], [0, .5, zw], NAVY); two([sx * B, -1.1, z1], [sx * B, .5, z1], [0, .5, zw], [0, -1.1, zb - 6], BOOT); }
  S.tri([B, D, z1], [-B, D, z1], [0, D + 1.2, zb], DECK); S.tri([-B, D, z1], [B, D, z1], [0, D + 1.2, zb], DECK);
  S.box(NAVY, 2 * B, 1.6, 9, 0, D + .8, z1 - 4.5); S.cyl(WHITE, .18, .14, [0, D + 1.6, z1 - 3], [0, D + 10, z1 - 3], 6); S.box(WHITE, 3, .16, .16, 0, D + 8, z1 - 3);
  // hatch covers, and the cranes raised between them, alternating sides
  for (let i = 0; i < 5; i++) S.box(HATCH, 2 * B - 3.6, 1.5, 11.5, 0, D + .75, z0 + 26 + i * 14.5);
  for (let i = 0; i < 4; i++){
    const z = z0 + 33.25 + i * 14.5, sx = i % 2 ? 1 : -1, x = sx * 3.6, tip = [x + sx * 4.5, D + 25, z + 11];
    S.cyl(YEL, 1.15, 1.0, [x, D, z], [x, D + 6, z], 10); S.box(YEL, 3.2, 2.6, 3.4, x, D + 7.3, z); S.box(GLASS, 3.24, .9, 1.3, x, D + 7.8, z + 1.1, 0, 0, 0, 2);
    S.cyl(YEL, .5, .3, [x, D + 7.6, z + 1.4], tip, 6); S.cyl('#1e1e1e', .05, .05, tip, [tip[0], D + 11.5, tip[2]], 3); S.box('#1e1e1e', .5, .7, .4, tip[0], D + 11.2, tip[2]);
  }
  // the house at the stern: two blocks of decks, the bridge with its wings, the roof
  const zs = z0 + 2;
  S.box(WHITE, 2 * B - .6, 9, 14, 0, D + 4.5, zs + 7); S.box(WHITE, 2 * B - 4, 5, 11, 0, D + 11.5, zs + 6.5);
  S.box(WHITE, 2 * B + 2.4, 2.6, 4.6, 0, D + 15.3, zs + 10.4); S.box('#d4d4ce', 2 * B + 2.8, .3, 5.2, 0, D + 16.75, zs + 10.4);
  S.box(GLASS, 2 * B + 2.2, 1.1, .1, 0, D + 15.5, zs + 12.72, 0, 0, 0, 2);                                       // the bridge windows all the way across
  for (const sx of [-1, 1]) S.box(GLASS, .1, 1.1, 3.6, sx * (B + 1.22), D + 15.5, zs + 10.4, 0, 0, 0, 2);
  for (let f = 0; f < 3; f++) for (let i = 0; i < 8; i++) S.box(GLASS, 1.2, .9, .1, -7.7 + i * 2.2, D + 1.9 + f * 3, zs + 14.04, 0, 0, 0, 2);   // the front
  for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) S.box(GLASS, 1.1, .8, .1, -5.5 + i * 2.2, D + 10.2 + f * 2.4, zs + 12.04, 0, 0, 0, 2);
  for (const sx of [-1, 1]){
    for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) S.box(GLASS, .1, .9, 1.2, sx * (B - .25), D + 1.9 + f * 3, zs + 2 + i * 2.6, 0, 0, 0, 2);
    // lifeboats in their davits on the upper deck's sides, and the stair down the side
    S.ball(ORANGE, .95, .95, 3.3, sx * (B - 2.6), D + 10.6, zs + 6, 10, 5); S.box(WHITE, 2.1, .25, 6.4, sx * (B - 2.6), D + 11.5, zs + 6);
    for (const dz of [-2, 2]) S.box('#c8c8c4', .25, 2.2, .25, sx * (B - 1.4), D + 10.4, zs + 6 + dz);
    S.box('#c8c8c4', .1, .1, 9, sx * (B + .05), D + 5.5, zs + 7.5, .6, 0, 0);
  }
  // the funnel (a plain colored band, no company mark) and the mast with its radar
  S.box(WHITE, 3.8, 6.5, 4.6, 0, D + 17.2, zs + 2.8); S.box('#2a5a9a', 3.86, 1.1, 4.66, 0, D + 18.6, zs + 2.8); S.box('#1c1c1c', 3.86, .9, 4.66, 0, D + 20.1, zs + 2.8);
  S.cyl(WHITE, .22, .14, [0, D + 16.9, zs + 9.6], [0, D + 26, zs + 9.6], 6); S.box(WHITE, 4.2, .2, .2, 0, D + 23.4, zs + 9.6); S.box('#d4d4ce', 3.4, .3, .6, 0, D + 20.2, zs + 11.6); S.box(WHITE, .3, 1.4, .3, 0, D + 19.4, zs + 11.6);
  // mooring lines off the bow and the stern to the quay on the far side
  for (const [z, d] of [[z1 - 3, 12], [z0 + 1, 10]]) S.cyl('#d8d0b8', .06, .06, [B, D, z], [B + 6, 1.2, z + (z > 0 ? d : -d)], 3);
  return S.geometry();
}
// Moored parallel to the quay between track spots a (bow end) and b (stern end), x meters right of the road: the photos
// have it alongside from stop 146 (bow) to about 158 (the house at the stern, abeam by stop 152 in the squeezed street).
export function buildShip(a, b, x){
  const g = new THREE.Mesh(shipGeo(), paintMat()); g.castShadow = true; g.receiveShadow = true;
  const A = worldAt(a, x, 0, new THREE.Vector3()), B = worldAt(b, x, 0, new THREE.Vector3()), d = B.clone().sub(A);
  g.position.copy(A).add(B).multiplyScalar(.5); g.position.y = 0; g.rotation.y = Math.atan2(-d.x, -d.z); g.translateZ(-7.5);   // the hull's middle (stern -52 .. stem +67) on the midpoint
  W.LG.add(g); return g;
}
