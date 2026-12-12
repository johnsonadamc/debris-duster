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
  // running (two frames of the stride) and running with the left hand up for a high five
  runA:[[.75, .14, 1.5], [-.6, .14, 1.3]], runB:[[-.6, .14, 1.3], [.75, .14, 1.5]], fiveA:[[2.5, .55, .15], [-.6, .14, 1.3]], fiveB:[[2.5, .55, .15], [.75, .14, 1.5]],
  throw:[[.08, .14, .15], [2.4, .25, -.4]], beads:[[2.6, .3, .2], [.6, .14, .6]], sign:[[1.2, .25, 1.0], [1.2, .25, 1.0]], mega:[[.08, .14, .15], [1.0, .1, 1.9]],
};
export const STRIDE = { A:[[.55, .2], [-.45, 1.1]], B:[[-.45, 1.1], [.55, .2]] };
// A walk cycle in n frames (Adam, after the first playtest: the people walking across looked unnatural; two stride frames
// toggling on a timer slid the feet). Frame i is phase 2 PI i / n: legs swing about the hips and the knee folds through
// the swing, the arms swing against the legs; person() keeps the standing foot on the ground. Pick the frame from the
// distance walked (one cycle is two steps, about WALK m), never from the clock, and the feet do not slide.
export const WALK = 1.4;
export function walkFrame(i, n = 8){
  const f = i / n * Math.PI * 2, leg = p => [.4 * Math.sin(p), .08 + .9 * Math.max(0, Math.cos(p + Math.PI / 4)) ** 2], arm = p => [.06 - .32 * Math.sin(p), .12, .22 + .25 * Math.max(0, -Math.sin(p))];
  return { legs:[leg(f), leg(f + Math.PI)], arms:[arm(f), arm(f + Math.PI)] };
}
// o: skin, hair, hairStyle ('short' | 'long' | 'bun' | 'bald' | 'cap'), cap color, pants, shoes, skirt (color), pose, build (1 = average),
// shirt: 'tint' (takes the instance color) or a fixed '#hex'; vest: a second fixed color over the shirt; extra(S, hands) adds props.
// More (not in lo): face (eyes, brows, nose, mouth, ears; false for a statue), hairStyle also 'pony', 'curly', 'sunhat',
// 'fedora'; sleeves 'short' (the default when not lo) or 'long'; dress (the skirt in the shirt's color); bag 'tote',
// 'pack' or 'cross' in bagCol; glasses; arms = [[swing, out, bend], ...] instead of a pose (walkFrame); ground keeps the
// lower foot on y = 0 when the legs swing.
export function person(S, o = {}){
  const i0 = S.p.length;
  const skin = o.skin || '#b07a52', hair = o.hair || '#2a1e16', pants = o.pants || '#2c3a52', shoes = o.shoes || '#e8e6e0', b = o.build || 1, pose = o.arms || POSE[o.pose || 'stand'];
  const SH = o.shirt && o.shirt !== 'tint' ? o.shirt : '#ffffff', kS = o.shirt && o.shirt !== 'tint' ? 0 : 1, lo = !!o.lo;   // lo: fewer sides, for crowds
  const c7 = lo ? 5 : 7, c10 = lo ? 6 : 10, c6 = lo ? 4 : 6, sleeves = o.sleeves || (lo ? 'elbow' : 'short');
  let foot = 1e9;
  // legs and shoes (a skirt replaces the upper legs). o.legs = [[thigh, knee], [thigh, knee]] swings them (radians, + forward)
  // for a stride; o.shorts leaves the lower legs bare.
  [-1, 1].forEach((sx, i) => {
    const [th, kn] = o.legs ? o.legs[i] : [0, 0], hip = [sx * .1 * b, .93, 0], knee = [hip[0], hip[1] - Math.cos(th) * .41, -Math.sin(th) * .41], a2 = th - kn, ank = [sx * .1, knee[1] - Math.cos(a2) * .42, knee[2] - Math.sin(a2) * .42];
    S.cyl(o.skirt || o.dress || o.shorts ? skin : pants, .062, .078, ank, knee, c7, 0, 0); S.cyl(o.skirt || o.dress ? skin : pants, .078, .095 * b, knee, hip, c7, 0, 0);
    if (o.shorts && !lo) S.cyl(pants, .085, .1 * b, [knee[0], knee[1] + (hip[1] - knee[1]) * .25, knee[2] + (hip[2] - knee[2]) * .25], hip, c7, 0, 0);   // the hem above the knee
    const fy = ank[1] - .055; S.box(shoes, .1, .09, .26, ank[0], fy, ank[2] - .04, -a2 * .5); S.box('#2a2a2a', .105, .02, .27, ank[0], fy - .035, ank[2] - .04, -a2 * .5);
    foot = Math.min(foot, fy - .045);
  });
  if (o.skirt || o.dress) S.stack([[.5, .22 * b, .17 * b], [.97, .17 * b, .12 * b]], [o.dress ? SH : o.skirt], c10, o.dress ? kS : 0);
  S.stack([[.86, .165 * b, .115 * b], [.99, .18 * b, .125 * b]], [pants], c10);
  // torso: shirt (tinted), shoulders, a vest or apron over it if asked
  S.stack([[.97, .182 * b, .127 * b], [1.12, .178 * b, .125 * b], [1.3, .2 * b, .132 * b], [1.43, .19 * b, .124 * b], [1.48, .1, .085]], [SH], c10, kS);
  if (o.vest) S.stack([[1, .186 * b, .131 * b], [1.3, .204 * b, .136 * b], [1.4, .196 * b, .128 * b]], [o.vest], c10);
  S.stack([[1.46, .052, .052], [1.55, .048, .05]], [skin], c6);
  // arms
  const hands = [];
  pose.forEach(([f, out, bend], i) => { const sx = i ? 1 : -1, sh = [sx * .21 * b, 1.4, 0], up = [sx * Math.sin(out) * .29, -Math.cos(f) * Math.cos(out) * .29, -Math.sin(f) * .29], f2 = f + bend, el = [sh[0] + up[0], sh[1] + up[1], sh[2] + up[2]], ha = [el[0] + sx * Math.sin(out) * .06, el[1] - Math.cos(f2) * .26, el[2] - Math.sin(f2) * .26];
    if (sleeves === 'short'){ const mid = [sh[0] + up[0] * .45, sh[1] + up[1] * .45, sh[2] + up[2] * .45]; S.cyl(SH, .062, .058, sh, mid, c6, kS, 0); S.cyl(skin, .047, .043, mid, el, c6, 0, 0); }
    else S.cyl(SH, .058, .05, sh, el, c6, kS, 0);
    if (!lo) S.ball(SH, .064, .064, .064, sh[0], sh[1], sh[2], 6, 3, kS); S.cyl(sleeves === 'long' ? SH : skin, .043, .036, el, ha, c6, sleeves === 'long' ? kS : 0, 0); S.ball(skin, .045, .05, .045, ha[0], ha[1], ha[2], lo ? 4 : 6, lo ? 2 : 3);
    hands.push(ha); });
  // head and face
  S.ball(skin, .098, .12, .108, 0, 1.655, 0, lo ? 6 : 8, lo ? 4 : 5);
  if (lo || o.face === false){ if (o.face !== false) S.box('#3a2a22', .1, .012, .02, 0, 1.69, -.1); }
  else {
    for (const sx of [-1, 1]){ S.box('#2a1e18', .022, .016, .012, sx * .036, 1.678, -.1); S.box(hair, .036, .01, .014, sx * .036, 1.703, -.098, 0, 0, sx * -.12); S.ball(skin, .014, .03, .02, sx * .097, 1.655, .005, 4, 2); }
    S.box(skin, .026, .044, .03, 0, 1.648, -.112, -.2, 0, 0); S.box('#8a4a3e', .04, .009, .01, 0, 1.607, -.098);
  }
  if (o.glasses) S.box('#141416', .13, .03, .012, 0, 1.678, -.112);
  // hair, hats
  const hs = o.hairStyle || 'short';
  if (hs === 'cap'){ const c = o.cap || '#1c2c4a'; S.ball(c, .112, .085, .118, 0, 1.71, .005, 8, 3, 0, 0, 1); S.box(c, .17, .016, .12, 0, 1.712, -.15); }
  else if (hs === 'sunhat' || hs === 'fedora'){
    const c = o.cap || (hs === 'sunhat' ? '#e8d8a8' : '#d8c8a0'), w = hs === 'sunhat' ? .26 : .17;
    if (hs === 'sunhat') S.box(hair, .2, .3, .09, 0, 1.55, .07);
    S.cyl(c, w, w, [0, 1.735, 0], [0, 1.75, 0], lo ? 8 : 12); S.cyl(c, .11, .095, [0, 1.74, .005], [0, 1.84, .005], lo ? 6 : 8); S.cyl(o.band || '#3a2a22', .112, .108, [0, 1.75, .005], [0, 1.775, .005], lo ? 6 : 8, 0, 0);
  }
  else if (hs !== 'bald'){
    const big = hs === 'curly' ? 1.18 : 1;
    S.ball(hair, .108 * big, .1 * big, .116 * big, 0, 1.69, .012, lo ? 6 : 8, lo ? 2 : 3, 0, -.1, 1);
    if (hs === 'long') S.box(hair, .2, .34, .1, 0, 1.52, .07);
    if (hs === 'bun') S.ball(hair, .06, .06, .06, 0, 1.76, .1, 6, 3);
    if (hs === 'pony'){ S.ball(hair, .035, .035, .035, 0, 1.7, .115, 5, 3); S.cyl(hair, .035, .012, [0, 1.69, .13], [0, 1.5, .16], 5); }
  }
  // bags
  const bc = o.bagCol || '#c8a878';
  if (o.bag === 'tote'){ S.box(bc, .05, .34, .3, -.24 * b, 1.0, .02); S.cyl(bc, .012, .012, [-.24 * b, 1.16, -.06], [-.16 * b, 1.42, -.02], 4); S.cyl(bc, .012, .012, [-.24 * b, 1.16, .1], [-.16 * b, 1.42, .06], 4); }
  if (o.bag === 'pack'){ S.box(bc, .3 * b, .38, .14, 0, 1.18, .2); S.box(bc, .24 * b, .16, .06, 0, 1.08, .29); for (const sx of [-1, 1]) S.box('#2a2a2a', .03, .34, .2, sx * .12 * b, 1.3, .03, -.15, 0, 0); }
  if (o.bag === 'cross'){ S.box(bc, .2, .15, .07, .19 * b, 1.0, -.06); S.cyl('#3a2a22', .01, .01, [.17 * b, 1.06, -.1], [-.15 * b, 1.43, -.08], 4); }
  if (o.extra) o.extra(S, hands);
  if (o.ground && foot < 1e8) for (let i = i0 + 1; i < S.p.length; i += 3) S.p[i] -= foot;   // the lower foot stands on the ground
  return S;
}
// A cached geometry registered with the kit, so P(name, 'cloth#shirtcolor', ...) places it (one InstancedMesh per chunk).
export function figure(name, o){ if (!GEO[name]){ const S = new Solid(); person(S, o); GEO[name] = S.geometry(); defMat('cloth', clothMat()); } return name; }
// Props for extra(): a phone held up (filming), a coffee cup.
export const phone = (S, h) => { const p = h[1]; S.box('#18191c', .075, .14, .012, p[0], p[1] + .07, p[2] - .03, -.35, 0, 0); S.box('#3a6a9a', .064, .12, .004, p[0], p[1] + .07, p[2] - .038, -.35, 0, 0, 2); };
export const cup = (S, h) => { const p = h[0]; S.cyl('#f2efe6', .035, .04, [p[0], p[1] - .02, p[2]], [p[0], p[1] + .1, p[2]], 7); };

// A crowd of people who move (runners, shoppers crossing, kids): one InstancedMesh per figure shape, its instances set
// every frame from track coordinates. An actor: {s, x, y, face, shape (a key of shapes), col (shirt color), hide}.
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _p4 = new THREE.Vector3(), _s4 = new THREE.Vector3(1, 1, 1), _c4 = new THREE.Color(), _Y = new THREE.Vector3(0, 1, 0);
export class Mob {
  constructor(shapes, max, parent){
    this.list = []; this.meshes = {};
    for (const [k, g] of Object.entries(shapes)){ const m = new THREE.InstancedMesh(g, clothMat(), max); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.setColorAt(0, _c4.set('#ffffff')); parent.add(m); this.meshes[k] = m; }
  }
  add(a){ this.list.push(a); return a; }
  // place every actor within [s0, s1] of the track (others are skipped)
  update(at, tp, tf, tr, yawOf, s0 = -1e9, s1 = 1e9){
    for (const m of Object.values(this.meshes)) m.count = 0;
    for (const a of this.list){
      if (a.hide || a.s < s0 || a.s > s1) continue; const m = this.meshes[a.shape]; if (!m) continue;
      at(a.s); _p4.copy(tp).addScaledVector(tr, a.x); _p4.y += a.y || 0; _q4.setFromAxisAngle(_Y, yawOf(tf) + (a.face || 0)); _s4.setScalar(a.sc || 1);
      _m4.compose(_p4, _q4, _s4); const i = m.count++; m.setMatrixAt(i, _m4); m.setColorAt(i, _c4.set(a.col || '#ffffff'));
    }
    for (const m of Object.values(this.meshes)){ m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
// One figure's geometry (not registered with the kit), for a Mob.
export const figGeo = o => { const S = new Solid(); person(S, o); return S.geometry(); };
