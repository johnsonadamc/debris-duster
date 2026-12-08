// The sky, drawn by a shader on a dome around the camera (all three streets), and the sun that casts shadows
// around the rider. Adam (Dec 2026) asked for a much higher fidelity sky with clouds that move, so nothing here is a
// painted picture any more: the blue deepens overhead and hazes out to the fog color at the horizon, the sun has a
// disc and a glow, and two layers of cloud drift on the wind (puffy cumulus lit on the side that faces the sun, grey
// underneath, and thin high cirrus). Everything the shader uses is in `look`, so a street can change the weather while
// you ride: the beach turns it into a sunset (pensacola-beach/sunset.js) and a rain squall thickens and greys the cloud.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { cam, scene } from '../../render/renderer.js';
import { at, tp, tf } from '../../world/track.js';

export const HORIZON = '#d3dee6';
// Direction toward the sun: SW, ~40 degrees up (north is -z, east is +x).
const SUN = new THREE.Vector3(-.49, .64, .59).normalize();
const C = h => new THREE.Color(h);
// A clear afternoon after the storm. cover: 0 = no cumulus, 1 = overcast. wind: cloud drift (x, z) in sky units a second.
export const DAY = { zen:'#1f5fb4', mid:'#69a2dc', below:'#8a9a7a', warm:'#fff4de', anti:'#d3dee6', band:.15, glow:'#fff6e0', glowK:.3, sunCol:'#fffbe6', disc:.022,
  lit:'#ffffff', dark:'#93a2b8', under:0, cover:.33, cirrus:.5, wind:[.0075, .0032] };
// What the shader draws this frame. Colors are THREE.Color; sun is the direction to the sun.
export const look = { zen:C(DAY.zen), mid:C(DAY.mid), below:C(DAY.below), warm:C(DAY.warm), anti:C(DAY.anti), band:DAY.band, glow:C(DAY.glow), glowK:DAY.glowK, sunCol:C(DAY.sunCol), disc:DAY.disc,
  lit:C(DAY.lit), dark:C(DAY.dark), under:0, cover:DAY.cover, cirrus:DAY.cirrus, wind:[...DAY.wind], sun:SUN.clone() };
export function setLook(o){ for (const k in o){ const v = o[k]; if (look[k] && look[k].isColor) look[k].set(v); else if (k === 'sun') look.sun.copy(v); else if (k === 'wind') look.wind = [...v]; else look[k] = v; } }

// One tiling noise picture, made once: red and green hold two different cloudy patterns (several sizes of soft blotch
// added together). The shader reads it at three scales that slide past each other, so the clouds change shape as they drift.
let noiseTex = null;
export function skyNoise(){
  if (noiseTex) return noiseTex;
  const N = 256, d = new Uint8Array(N * N * 4);
  const grid = (per, seed) => { let q = seed; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, g = []; for (let i = 0; i < per * per; i++){ const a = r() * 6.2832; g.push(Math.cos(a), Math.sin(a)); } return g; };
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  const perlin = (g, per, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, G2 = (ix, iy, dx, dy) => { const k = (((iy % per) + per) % per * per + ((ix % per) + per) % per) * 2; return g[k] * dx + g[k + 1] * dy; };
    const a = G2(x0, y0, fx, fy), b = G2(x0 + 1, y0, fx - 1, fy), c = G2(x0, y0 + 1, fx, fy - 1), e = G2(x0 + 1, y0 + 1, fx - 1, fy - 1), u = f(fx), v = f(fy); return a + (b - a) * u + (c + (e - c) * u - a - (b - a) * u) * v; };
  for (let ch = 0; ch < 2; ch++){
    const oct = [[4, .5], [8, .27], [16, .14], [32, .09]].map(([per, amp], i) => [grid(per, 101 + ch * 977 + i * 31), per, amp]), v = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      let q = 0; for (const [g, per, amp] of oct){ const n = perlin(g, per, x / N * per, y / N * per); q += amp * (ch ? n : -Math.abs(n)); }   // red: billows (rounded tops), green: plain
      v[y * N + x] = q;
    }
    const sorted = Float32Array.from(v).sort(), lo = sorted[N * N * .01 | 0], hi = sorted[N * N * .99 | 0];   // spread it over the whole 0..1 range
    for (let i = 0; i < N * N; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, (v[i] - lo) / (hi - lo) * 255));
  }
  noiseTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
  return noiseTex;
}

const VERT = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
precision highp float;
varying vec3 vDir;
uniform sampler2D uN;
uniform vec3 uSun, uZen, uMid, uHor, uBelow, uWarm, uAnti, uGlow, uSunCol, uLit, uDark;
uniform vec2 uO1, uO2, uO3, uO4;
uniform float uBand, uGlowK, uDisc, uCover, uCirrus, uStorm, uUnder;
float puff(vec2 uv){ return texture2D(uN, uv + uO1).r * .64 + texture2D(uN, uv * 2.9 + uO2).g * .26 + texture2D(uN, uv * 7.3 + uO3).r * .10; }
float puff2(vec2 uv){ return texture2D(uN, uv).r * .7 + texture2D(uN, uv * 3.1 + uO3).g * .3; }
// One bank of cumulus standing on the horizon, seen from the side: flat bases at one height, heaped tops.
// a = compass direction (0..1 round the sky), h = height above the horizon. Returns (how solid, how lit).
vec2 bank(float a, float h, float n0, float base, float tall, float drift, float th, float sunSide){
  float t = (h - base) / tall; if (t < 0.0 || t > 1.25) return vec2(0.0);
  vec2 uv = vec2(a * n0 + drift, t * .3 + n0 * .137);
  float n = puff2(uv) - t * .34, dens = smoothstep(th, th + .09, n) * smoothstep(0.0, .07, t);
  float n2 = puff2(uv + vec2(sunSide * .012, .035)) - (t + .12) * .34;      // toward the sun and up: thinner there = lit
  float top = clamp(t * 1.15 + (n - n2) * 3.2, 0.0, 1.0);
  return vec2(dens, mix(top, 1.0 - top * .85, uUnder));                    // by day the tops are lit; at sunset the light comes from underneath
}
void main(){
  vec3 d = normalize(vDir); float h = max(d.y, 0.0), cs = max(dot(d, uSun), 0.0);
  vec2 sa = normalize(uSun.xz + vec2(1e-4)), da = normalize(d.xz + vec2(1e-5)); float az = dot(da, sa) * .5 + .5;   // 1 = looking toward the sun
  // clear sky: fog color at the horizon, paler blue above it, deep blue overhead
  vec3 col = mix(uHor, uMid, smoothstep(0.0, .22, h)); col = mix(col, uZen, smoothstep(.14, .8, h));
  // the low sky warms toward the sun and (at sunset) blushes on the far side
  float low = pow(1.0 - h, 5.0);
  col = mix(col, uWarm, low * az * az * uBand); col = mix(col, uAnti, low * (1.0 - az) * (1.0 - az) * uBand * .7);
  col += uGlow * uGlowK * (pow(cs, 4.0) * .3 + pow(cs, 24.0) * .4 + pow(cs, 160.0) * .55);
  float ang = acos(min(dot(d, uSun), 1.0)), disc = smoothstep(uDisc, uDisc * .82, ang), halo = exp(-ang / (uDisc * 1.6));
  col += uSunCol * halo * .55; col = mix(col, uSunCol * 1.45, disc);
  float clearing = 1.0 - .9 * smoothstep(uDisc * 4.5, uDisc * 1.2, ang);     // the cloud thins out right around the sun
  float cover = clamp(uCover + uStorm * .5, 0.0, 1.0), fade = smoothstep(.0, .05, d.y);
  vec3 lit = mix(uLit, uSunCol, pow(cs, 3.0) * .5), rim = uGlow * uGlowK * pow(cs, 6.0);
  // high cirrus on a flat layer far overhead: thin streaks, slow
  vec2 p = d.xz / (d.y + .11);
  vec2 cu = p * vec2(.035, .012) + uO4; float ci = texture2D(uN, cu).g * .6 + texture2D(uN, cu * vec2(2.3, 3.1) + uO2).g * .4;
  float cd = smoothstep(.5, .78, ci) * uCirrus * (1.0 - uStorm) * smoothstep(.02, .2, d.y);
  vec3 cic = mix(mix(uLit, uWarm, low * uBand), mix(lit + rim * .6, uDark, smoothstep(.66, .9, ci)), uUnder);   // at sunset: plum where it is thick, lit along its thin edges
  col = mix(col, cic, cd * mix(.5, .8, uUnder) * clearing);
  // cumulus overhead (what you see when you look up): the same flat layer, lower
  float up = smoothstep(.2, .42, d.y);
  if (up > .001){
    vec2 uv = p * .085; float n = puff(uv), th = mix(.66, .2, cover), dens = smoothstep(th, th + .13, n);
    float n2 = puff(uv + sa * .028), sun = clamp((n - n2) * 5.5 + .55, 0.0, 1.0), core = smoothstep(th + .08, th + .42, n);
    vec3 cc = mix(uDark, lit, sun * (1.0 - core * .62)) + rim * (1.0 - core) * .55;
    col = mix(col, cc, dens * up * .94 * clearing);
  }
  // cumulus toward the horizon (what you see from the saddle): three banks, far to near
  if (d.y < .6){
    float a = atan(d.x, d.z) / 6.2832 + .5, side = (da.x * sa.y - da.y * sa.x) > 0.0 ? 1.0 : -1.0, th = mix(.62, .3, cover), lowFade = 1.0 - up;
    for (int i = 0; i < 3; i++){
      float fi = float(i);
      vec2 b = bank(a, d.y, 9.0 - fi * 3.0, .018 + fi * fi * .042, .09 + fi * .1, uO1.x * (1.0 + fi * .8) + fi * .31, th + .05 - fi * .025, side);
      if (b.x > .001){
        vec3 cc = mix(uDark, lit, b.y) + rim * (1.0 - b.x * .7) * .8;
        cc = mix(cc, uHor, (.62 - fi * .22) * (1.0 - uUnder * .5));          // the far banks sit in the haze
        col = mix(col, cc, b.x * fade * lowFade * clearing);
      }
    }
  }
  col = mix(col, vec3(dot(col, vec3(.3, .5, .2))) * .7, uStorm * .75 * smoothstep(-.02, .1, d.y));   // a squall greys the whole sky
  col = mix(col, uBelow, smoothstep(0.0, -.07, d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

let dome = null, U = null, storm = 0;
const off = [[0, 0], [0, 0], [0, 0], [0, 0]];
// below: the color under the horizon (lawn haze, bay haze, sea haze). o: any DAY values to change for this street.
export function makeSky(below = DAY.below, o = {}){
  setLook({ ...DAY, ...o, below, sun:SUN }); storm = 0;
  U = { uN:{value:skyNoise()}, uSun:{value:look.sun}, uZen:{value:look.zen}, uMid:{value:look.mid}, uHor:{value:new THREE.Color(HORIZON)}, uBelow:{value:look.below}, uWarm:{value:look.warm}, uAnti:{value:look.anti}, uGlow:{value:look.glow}, uSunCol:{value:look.sunCol},
    uLit:{value:look.lit}, uDark:{value:look.dark}, uO1:{value:new THREE.Vector2()}, uO2:{value:new THREE.Vector2()}, uO3:{value:new THREE.Vector2()}, uO4:{value:new THREE.Vector2()},
    uBand:{value:0}, uGlowK:{value:0}, uDisc:{value:.02}, uCover:{value:0}, uCirrus:{value:0}, uStorm:{value:0}, uUnder:{value:0} };
  dome = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.ShaderMaterial({uniforms:U, vertexShader:VERT, fragmentShader:FRAG, side:THREE.BackSide, fog:false, depthWrite:false, depthTest:false}));
  dome.renderOrder = -1; dome.frustumCulled = false; dome.userData.noShadow = true; W.LG.add(dome);
  const sun = W.sun; sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -42; c.right = 42; c.top = 42; c.bottom = -42; c.near = 1; c.far = 160; c.updateProjectionMatrix();
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
}
const _t = new THREE.Vector3(), _d = new THREE.Vector3();
let last = 0;
// Call every frame. dir: direction to the sun (for the sky and the light). light: where the light itself comes from,
// when that differs (at sunset the light stays a little higher than the sun you see, so the ground is not left dark).
export function tickSky(dir = SUN, light = dir){
  if (!dome) return; const t = G.time, dt = Math.min(.1, Math.max(0, t - last)); last = t;
  dome.position.copy(cam.position); look.sun.copy(dir);
  storm += ((G.rain > 0 ? 1 : 0) - storm) * (1 - Math.exp(-dt * .9));
  const [wx, wz] = look.wind, sp = [1, 1.9, 3.4, .55];
  for (let i = 0; i < 4; i++){ off[i][0] = (off[i][0] + wx * sp[i] * dt * (i === 1 ? 1.3 : 1)) % 1; off[i][1] = (off[i][1] + wz * sp[i] * dt * (i === 2 ? -.6 : 1)) % 1; }
  U.uO1.value.set(off[0][0], off[0][1]); U.uO2.value.set(off[1][0], off[1][1]); U.uO3.value.set(off[2][0], off[2][1]); U.uO4.value.set(off[3][0], off[3][1]);
  if (scene.fog) U.uHor.value.copy(scene.fog.color);
  U.uBand.value = look.band; U.uGlowK.value = look.glowK; U.uDisc.value = look.disc; U.uCover.value = look.cover; U.uCirrus.value = look.cirrus; U.uStorm.value = storm; U.uUnder.value = look.under;
  const sun = W.sun; at(G.ps); _t.copy(tp).addScaledVector(tf, 18);
  sun.target.position.copy(_t); sun.target.updateMatrixWorld();
  sun.position.copy(_t).addScaledVector(_d.copy(light), 70);
}
