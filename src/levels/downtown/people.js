// People downtown (the worker in world/models.js is always in hi-vis): onlookers now, and the market, the parade
// crowd and the run club in later pieces. A figure is ONE geometry with its colors baked in; the shirt is the one part
// that takes the instance color (paint = 1 in models.js terms), so a crowd needs only a few shapes. Drawn with
// clothMat(): the same trick as paintMat() but matte, because a T-shirt should not shine like a car.
// Facing local -z, feet on y = 0, about 1.75 m tall.
import * as THREE from 'three';
import { Solid } from '../../world/models.js';
import { GEO, defMat } from '../12th-avenue/kit.js';

let CLOTH = null;
export function clothMat(){
  if (CLOTH) return CLOTH;
  CLOTH = new THREE.MeshLambertMaterial({ vertexColors:true });
  CLOTH.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float paint;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, 1.0 - min(abs(paint - 1.0), 1.0));\n#endif');
  };
  return CLOTH;
}

// Arm poses, [forward swing, outward, elbow bend] for the left then the right arm (0 = hanging at the side).
const POSE = {
  stand:[[.08, .14, .15], [.08, .14, .15]], phone:[[.08, .14, .2], [1, .12, 1.65]], point:[[.08, .14, .15], [1.45, .25, .05]],
  hips:[[.25, .7, -1.5], [.25, .7, -1.5]], wave:[[.08, .14, .15], [2.7, .35, .35]], cheer:[[2.75, .4, .2], [2.75, .4, .2]], reach:[[.08, .14, .2], [2.2, .2, .3]],
  arms:[[.35, .1, 1.9], [.35, .1, 1.9]], fold:[[.45, .05, 2.2], [.45, .05, 2.2]], hold:[[.6, .12, .9], [.6, .12, .9]],
};
// o: skin, hair, hairStyle ('short' | 'long' | 'bun' | 'bald' | 'cap'), cap color, pants, shoes, skirt (color), pose, build (1 = average),
// shirt: 'tint' (takes the instance color) or a fixed '#hex'; vest: a second fixed color over the shirt; extra(S, hands) adds props.
export function person(S, o = {}){
  const skin = o.skin || '#b07a52', hair = o.hair || '#2a1e16', pants = o.pants || '#2c3a52', shoes = o.shoes || '#e8e6e0', b = o.build || 1, pose = POSE[o.pose || 'stand'];
  const SH = o.shirt && o.shirt !== 'tint' ? o.shirt : '#ffffff', kS = o.shirt && o.shirt !== 'tint' ? 0 : 1;
  // legs and shoes (a skirt replaces the upper legs)
  for (const sx of [-1, 1]){
    S.cyl(o.skirt ? skin : pants, .062, .078, [sx * .1, .1, .01], [sx * .1 * b, .52, 0], 7, 0, 0); S.cyl(o.skirt ? skin : pants, .078, .095 * b, [sx * .1 * b, .52, 0], [sx * .1 * b, .93, 0], 7, 0, 0);
    S.box(shoes, .1, .09, .26, sx * .1, .045, -.04); S.box('#2a2a2a', .105, .02, .27, sx * .1, .01, -.04);
  }
  if (o.skirt) S.stack([[.5, .22 * b, .17 * b], [.97, .17 * b, .12 * b]], [o.skirt], 10);
  S.stack([[.86, .165 * b, .115 * b], [.99, .18 * b, .125 * b]], [pants], 10);
  // torso: shirt (tinted), shoulders, a vest or apron over it if asked
  S.stack([[.97, .182 * b, .127 * b], [1.12, .178 * b, .125 * b], [1.3, .2 * b, .132 * b], [1.43, .19 * b, .124 * b], [1.48, .1, .085]], [SH], 10, kS);
  if (o.vest) S.stack([[1, .186 * b, .131 * b], [1.3, .204 * b, .136 * b], [1.4, .196 * b, .128 * b]], [o.vest], 10);
  S.stack([[1.46, .052, .052], [1.55, .048, .05]], [skin], 6);
  // arms
  const hands = [];
  pose.forEach(([f, out, bend], i) => { const sx = i ? 1 : -1, sh = [sx * .21 * b, 1.4, 0], up = [sx * Math.sin(out) * .29, -Math.cos(f) * Math.cos(out) * .29, -Math.sin(f) * .29], f2 = f + bend, el = [sh[0] + up[0], sh[1] + up[1], sh[2] + up[2]], ha = [el[0] + sx * Math.sin(out) * .06, el[1] - Math.cos(f2) * .26, el[2] - Math.sin(f2) * .26];
    S.cyl(SH, .058, .05, sh, el, 6, kS, 0); S.ball(SH, .064, .064, .064, sh[0], sh[1], sh[2], 6, 3, kS); S.cyl(skin, .043, .036, el, ha, 6, 0, 0); S.ball(skin, .045, .05, .045, ha[0], ha[1], ha[2], 6, 3);
    hands.push(ha); });
  // head and hair
  S.ball(skin, .098, .12, .108, 0, 1.655, 0, 8, 5); S.box('#3a2a22', .1, .012, .02, 0, 1.69, -.1);
  const hs = o.hairStyle || 'short';
  if (hs === 'cap'){ const c = o.cap || '#1c2c4a'; S.ball(c, .112, .085, .118, 0, 1.71, .005, 8, 3, 0, 0, 1); S.box(c, .17, .016, .12, 0, 1.712, -.15); }
  else if (hs !== 'bald'){
    S.ball(hair, .108, .1, .116, 0, 1.69, .012, 8, 3, 0, -.1, 1);
    if (hs === 'long') S.box(hair, .2, .34, .1, 0, 1.52, .07);
    if (hs === 'bun') S.ball(hair, .06, .06, .06, 0, 1.76, .1, 6, 3);
  }
  if (o.extra) o.extra(S, hands);
  return S;
}
// A cached geometry registered with the kit, so P(name, 'cloth#shirtcolor', ...) places it (one InstancedMesh per chunk).
export function figure(name, o){ if (!GEO[name]){ const S = new Solid(); person(S, o); GEO[name] = S.geometry(); defMat('cloth', clothMat()); } return name; }
// Props for extra(): a phone held up (filming), a coffee cup.
export const phone = (S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); S.box('#3a6a9a', .064, .12, .004, p[0], p[1] + .07, p[2] - .038, -.35, 0, 0, 2); };
export const cup = (S, h) => { const p = h[0]; S.cyl('#f2efe6', .035, .04, [p[0], p[1] - .02, p[2]], [p[0], p[1] + .1, p[2]], 7); };
