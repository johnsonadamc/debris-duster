// The ride into Fort Pickens ends in a sunset (Adam: "riding into a beautiful sunset... right to the end of the level";
// later: start it earlier, "maybe 1/3 to 1/2 through the gulf islands seashore section... a more gradual sunset, but
// higher rendering quality"). So the afternoon now runs down over the last kilometer and more of the island: the sun
// leaves the south and sinks toward the road ahead, the light goes gold, the clouds pick up color from underneath,
// and by the fort gate it is the full sunset, with the sun on the horizon at the pier.
// Nothing is cross-faded: the one sky shader (12th-avenue/sky.js) is steered through the stages in KEYS, along with
// the fog, the two lights, the sea and a path of glitter on the water. The sun keeps to the rider's heading at the
// end, so it is still ahead after the road turns north to the bay.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { cam, scene } from '../../render/renderer.js';
import { at, tf } from '../../world/track.js';
import { sAt, stopS } from './route.js';
import { look, setLook, tickSky, skyNoise } from '../12th-avenue/sky.js';

// Stages of the evening, by k (0 = the day sky the street starts with, filled in by makeSunset). el = how high the sun is (radians).
const KEYS = [
  { k:0 },
  { k:.22, under:.0, el:.62, zen:'#2463b2', mid:'#78a9da', warm:'#fff0d0', anti:'#d8dfe8', band:.35, glow:'#fff0d0', glowK:.42, sunCol:'#fff6da', disc:.024, lit:'#fffaf0', dark:'#93a0b8', below:'#b9d0d4', cover:.34, cirrus:.55,
    fog:'#dcdfe0', sky:'#f2f0ea', gnd:'#e6dcc4', hi:1.6, sun:'#fff0d2', si:2.5, sea:'#2f80a0', seaGlow:'#113a4a' },
  { k:.45, under:.15, el:.36, zen:'#2f62a8', mid:'#8fb0d2', warm:'#ffdca0', anti:'#dcd6e2', band:.7, glow:'#ffe2b0', glowK:.62, sunCol:'#ffeab8', disc:.032, lit:'#fff0d4', dark:'#8e94b2', below:'#c8cfd0', cover:.34, cirrus:.6,
    fog:'#ead8c4', sky:'#fbe8cc', gnd:'#dcc8b0', hi:1.6, sun:'#ffdda6', si:2.6, sea:'#35789c', seaGlow:'#1c3848' },
  { k:.64, under:.6, el:.2, zen:'#365096', mid:'#b8a2b8', warm:'#ffc070', anti:'#d8b4cc', band:.95, glow:'#ffb866', glowK:.85, sunCol:'#ffd890', disc:.044, lit:'#ffd0a0', dark:'#7c6c9a', below:'#d8bcb0', cover:.28, cirrus:.7,
    fog:'#f0c4a0', sky:'#ffdcb8', gnd:'#b89c98', hi:1.55, sun:'#ffc27c', si:2.5, sea:'#3a6690', seaGlow:'#3a3238' },
  { k:.8, under:.9, el:.125, zen:'#3a3f86', mid:'#e08c84', warm:'#ffb04e', anti:'#c890b4', band:1, glow:'#ffa040', glowK:1, sunCol:'#ffd27a', disc:.058, lit:'#ffa878', dark:'#644a80', below:'#e0a488', cover:.2, cirrus:.8,
    fog:'#efb288', sky:'#ffd4b0', gnd:'#9a8488', hi:1.5, sun:'#ffb066', si:2.4, sea:'#3c5c84', seaGlow:'#5c3226' },
  { k:1, under:1, el:.075, zen:'#262a68', mid:'#cc6a78', warm:'#ff9438', anti:'#a878a8', band:1, glow:'#ff8436', glowK:1.05, sunCol:'#ffb85c', disc:.066, lit:'#ff8c6c', dark:'#4c3a70', below:'#d88c74', cover:.2, cirrus:.8,
    fog:'#e8a07c', sky:'#f8c0a4', gnd:'#8c7890', hi:1.4, sun:'#ffa058', si:2.3, sea:'#3a5078', seaGlow:'#6a3428' },
];
const COLS = ['zen', 'mid', 'warm', 'anti', 'glow', 'sunCol', 'lit', 'dark', 'below', 'fog', 'sky', 'gnd', 'sun', 'sea', 'seaGlow'], NUMS = ['under', 'el', 'band', 'glowK', 'disc', 'cover', 'cirrus', 'hi', 'si'];
const LIGHT_EL = .17;                           // the light never comes from lower than this, or flat ground would go dark
let path = null, PU = null, ready = false, sA = 0, sB = 1, sC = 2;
const az = new THREE.Vector3(), dayAz = new THREE.Vector3(), _a = new THREE.Vector3(), _dir = new THREE.Vector3(), _light = new THREE.Vector3(), _c = new THREE.Color(), cur = {};

export function makeSunset(day, daySun){
  // stage 0 is the street's own daytime: the sky as makeSky left it and the level's fog and lights
  const sea = W.pbWater && W.pbWater.material;
  Object.assign(KEYS[0], { under:0, el:Math.asin(daySun.y), zen:look.zen.clone(), mid:look.mid.clone(), warm:look.warm.clone(), anti:look.anti.clone(), band:look.band, glow:look.glow.clone(), glowK:look.glowK, sunCol:look.sunCol.clone(), disc:look.disc,
    lit:look.lit.clone(), dark:look.dark.clone(), below:look.below.clone(), cover:look.cover, cirrus:look.cirrus, fog:day.fog[0], sky:day.hemi[0], gnd:day.hemi[1], hi:day.hemi[2], sun:day.sun[0], si:day.sun[1],
    sea:sea ? sea.color.clone() : '#2f86a4', seaGlow:sea ? sea.emissive.clone() : '#0f3a4c' });
  for (const K of KEYS) for (const c of COLS) if (!K[c].isColor) K[c] = new THREE.Color(K[c]);
  for (const c of COLS) cur[c] = new THREE.Color();
  dayAz.set(daySun.x, 0, daySun.z).normalize(); az.set(0, 0, 0);
  // glitter on the water under the sun: two layers of noise sliding against each other, a narrow bright streak far out that widens toward you
  PU = { uN:{value:skyNoise()}, uCol:{value:new THREE.Color()}, uK:{value:0}, uT:{value:0} };
  path = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms:PU, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false,
    vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D uN; uniform vec3 uCol; uniform float uK, uT;
      void main(){ float f = 1.0 - vUv.y, x = abs(vUv.x - .5) * 2.0, half_ = mix(.95, .1, pow(f, .6));
        vec2 q = vec2(vUv.x * 7.0, pow(f, .45) * 26.0);
        float a = texture2D(uN, q * vec2(.9, .5) + vec2(uT * .013, uT * .05)).r, b = texture2D(uN, q * vec2(1.7, .8) - vec2(uT * .021, uT * .034)).g;
        float sp = smoothstep(.2, .46, a * b * 1.9) + smoothstep(.1, .5, a) * .25;
        float m = smoothstep(half_, half_ * .2, x) * smoothstep(0.0, .06, vUv.y) * smoothstep(1.0, .8, vUv.y) * mix(.35, 1.0, f);
        gl_FragColor = vec4(uCol * sp * m * uK, 1.0);
        #include <colorspace_fragment>
      }` }));
  path.scale.set(64, 1, 420); path.renderOrder = 2; path.frustumCulled = false; path.userData.noShadow = true; path.visible = false; W.LG.add(path);
  // the evening starts about 36% of the way through the national seashore (Battery Langdon), is a full sunset at the
  // gate in the fort's outer wall, and the sun is on the horizon from the north road to the pier
  const park = sAt(2.76); sA = park + (W.T.len - park) * .36; sB = sAt(9.14); sC = stopS(33); ready = true;
}
// 0 = day, 1 = last light, by where the rider is: .8 (the full sunset) at the fort gate.
export const sunsetAt = s => { if (s <= sA) return 0; if (s < sB){ const t = (s - sA) / (sB - sA); return .8 * (t * .55 + .45 * t * t * (3 - 2 * t)); } const t = Math.min(1, (s - sB) / Math.max(1, sC - sB)); return .8 + .2 * t * t * (3 - 2 * t); };

export function tickSunset(dt = .016){
  if (!ready) return; const k = W.sv && W.sv.day ? 0 : sunsetAt(G.ps), hemi = W.hemi, sun = W.sun;
  let i = 0; while (i < KEYS.length - 2 && k > KEYS[i + 1].k) i++;
  const A = KEYS[i], B = KEYS[i + 1], t = Math.min(1, Math.max(0, (k - A.k) / (B.k - A.k)));
  for (const c of COLS) cur[c].copy(A[c]).lerp(B[c], t); for (const n of NUMS) cur[n] = A[n] + (B[n] - A[n]) * t;
  setLook({ zen:cur.zen, mid:cur.mid, warm:cur.warm, anti:cur.anti, band:cur.band, glow:cur.glow, glowK:cur.glowK, sunCol:cur.sunCol, disc:cur.disc, lit:cur.lit, dark:cur.dark, below:cur.below, cover:cur.cover, cirrus:cur.cirrus, under:cur.under });
  if (scene.fog && !(G.rain > 0)) scene.fog.color.copy(cur.fog);
  hemi.color.copy(cur.sky); hemi.groundColor.copy(cur.gnd); hemi.intensity = cur.hi; sun.color.copy(cur.sun); sun.intensity = cur.si;
  const sea = W.pbWater && W.pbWater.material; if (sea){ sea.color.copy(cur.sea); sea.emissive.copy(cur.seaGlow); }
  // where the sun is: from its daytime place in the south it swings round to the road ahead as it sinks
  at(G.ps); if (az.lengthSq() < .5) az.set(tf.x, 0, tf.z); else az.lerp(_a.set(tf.x, 0, tf.z), 1 - Math.exp(-Math.min(.1, dt) * 2.4)); az.y = 0; az.normalize();
  const turn = Math.min(1, k / .55), tw = turn * turn * (3 - 2 * turn); _a.copy(dayAz).lerp(az, tw); if (_a.lengthSq() < 1e-4) _a.copy(az); _a.normalize();
  const el = cur.el, le = Math.max(el, LIGHT_EL);
  _dir.set(_a.x * Math.cos(el), Math.sin(el), _a.z * Math.cos(el)); _light.set(_a.x * Math.cos(le), Math.sin(le), _a.z * Math.cos(le));
  tickSky(_dir, _light);
  const g = Math.min(1, Math.max(0, (k - .3) / .45)); path.visible = g > .002;
  if (path.visible){ PU.uK.value = g * g * (3 - 2 * g) * 1.15; PU.uT.value = G.time % 1000; PU.uCol.value.copy(_c.copy(cur.sunCol).lerp(cur.glow, .35));
    path.position.set(cam.position.x + _a.x * 222, .16, cam.position.z + _a.z * 222); path.rotation.y = Math.atan2(_a.x, _a.z); }
}
