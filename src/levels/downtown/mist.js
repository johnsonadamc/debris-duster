// Spray paint for TAG at the Graffiti Bridge (Adam, after his second ride: "rather than just a couple of balls, I want
// it to go out almost as in like a mist, as if it's coming out of a spray can. It should be more realistic").
// A press puts a spray can in the rider's hand (gesture('spray') in entities/bike.js) and spray() throws paint from its
// nozzle while the hand is up: a dense jet that fans out of the nozzle in a narrow cone and slows within a meter or two
// (carried along with the rider), a haze of paint that comes out of it and drifts across to the piece in a stroke, a
// cloud that hangs where the can was and falls behind as the rider rides on, and overspray that blooms off the wall
// wherever paint lands and settles. The piece itself builds up where the paint lands (its mask), so it is painted on in
// the stroke, and is whole once the last of it is down.
// All of it is one pool of soft round points: one draw call, unlit, no shadows, fogged like everything else.
import * as THREE from 'three';
import { W } from '../../state.js';
import { ctx, isMuted } from '../../audio.js';

const N = 3072;                                         // the pool
const kind = new Uint8Array(N);                         // 0 free, 1 on its way to the wall, 2 the jet and the cloud at the can, 3 overspray
const age = new Float32Array(N), life = new Float32Array(N), ph = new Float32Array(N), sz0 = new Float32Array(N), sz1 = new Float32Array(N), al = new Float32Array(N), kd = new Float32Array(N), lift = new Float32Array(N);
const p0 = new Float32Array(N * 3), p1 = new Float32Array(N * 3), vel = new Float32Array(N * 3), uv = new Float32Array(N * 2), rgb = new Float32Array(N * 3);
const own = new Array(N).fill(null);
let pts = null, geo = null, mat = null, bursts = [], free = 0;
const last = new THREE.Vector3(), nv = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color(), WHITE = new THREE.Color('#ffffff'), UP = new THREE.Vector3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a), gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

const VS = `
attribute float psize; attribute float palpha; attribute vec3 pcol;
uniform float uScale; varying float vA; varying vec3 vC;
#include <fog_pars_vertex>
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float d = -mvPosition.z;
  gl_PointSize = clamp(psize * uScale / max(d, .05), 1.0, 256.0);
  vA = palpha * smoothstep(.8, 2.6, d); vC = pcol;      // nothing smears right over the lens
  #include <fog_vertex>
}`;
const FS = `
varying float vA; varying vec3 vC;
#include <fog_pars_fragment>
void main(){
  vec2 q = gl_PointCoord - .5; float r = dot(q, q) * 4.0;
  float a = vA * exp(-3.2 * r) * (1.0 - r);            // a soft round droplet cloud, no hard edge
  if (a < .004) discard;
  gl_FragColor = vec4(vC, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// Called by buildBridge: an empty pool in the new level group.
export function initMist(){
  if (!geo){
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('palpha', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('pcol', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uScale: {value: 400}}]), vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, fog: true });
    pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; pts.userData.noShadow = true;
    // the points are sized in meters: scale by the picture's height and the camera's field of view
    pts.onBeforeRender = (r, s, cam) => { if (!cam.isPerspectiveCamera) return; const rt = r.getRenderTarget(), h = rt ? rt.height : r.domElement.height; mat.uniforms.uScale.value = h / (2 * Math.tan(cam.fov * Math.PI / 360)); };
  }
  kind.fill(0); own.fill(null); bursts = []; geo.setDrawRange(0, 0); W.LG.add(pts);
}

// A press of TAG. o: {to (the piece's center), right, up, out (unit vectors: across the piece, up it, off the wall toward
// the road), w, h (the piece's size), col, from() (where the paint leaves while the can is not up in the rider's hand),
// land(u, v) (paint landed there on the piece), done() (enough is down to count), end() (all of it is down)}
export function spray(o){
  bursts.push(Object.assign({t: 0, n: 340, dur: .5, delay: .14, emitted: 0, landed: 0, counted: false, ended: false}, o));
  hiss();
}

function take(){ for (let k = 0; k < N; k++){ const i = (free + k) % N; if (!kind[i]){ free = (i + 1) % N; return i; } } return -1; }

// A drifting particle (the jet, the cloud): from p, velocity v, slowing at rate k, rising at r, life L, swelling from a
// to b, alpha c, in the paint's color lightened by w.
function drift(p, vx, vy, vz, k, r, L, a, b, c, col, w){
  const j = take(); if (j < 0) return;
  kind[j] = 2; age[j] = 0; life[j] = L; kd[j] = k; lift[j] = r; ph[j] = Math.random() * 6.28; own[j] = null;
  p0.set([p.x, p.y, p.z], j * 3); vel.set([vx, vy, vz], j * 3); sz0[j] = a; sz1[j] = b; al[j] = c;
  _c.copy(col).lerp(WHITE, w); rgb.set([_c.r, _c.g, _c.b], j * 3);
}
const _d = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _s = new THREE.Vector3();
function emit(b, from, nzV){
  const p = Math.min(1, b.emitted / b.n);                 // where the stroke is: left to right across the piece, wavering
  let u = -.08 + 1.16 * p + gauss() * .14, v = .5 + .26 * Math.sin(p * Math.PI * 5) + gauss() * .2;
  u = Math.max(-.12, Math.min(1.12, u)); v = Math.max(-.15, Math.min(1.15, v));
  const T = _v.copy(b.to).addScaledVector(b.right, (u - .5) * b.w).addScaledVector(b.up, (v - .5) * b.h).addScaledVector(b.out, rnd(.03, .12));
  // the jet: two droplets a stream particle, fast out of the nozzle in a narrow cone, slowing within a meter or two
  _d.subVectors(T, from).normalize(); _e1.crossVectors(_d, UP).normalize(); _e2.crossVectors(_e1, _d);
  for (let k = 0; k < 2; k++){
    const sp = rnd(9, 15), cx = gauss() * .15 * sp, cy = gauss() * .15 * sp;
    drift(from, nzV.x + _d.x * sp + _e1.x * cx + _e2.x * cy, nzV.y + _d.y * sp + _e1.y * cx + _e2.y * cy, nzV.z + _d.z * sp + _e1.z * cx + _e2.z * cy,
      rnd(6, 9), .1, rnd(.22, .42), rnd(.012, .02), rnd(.12, .22), rnd(.26, .4), b.col, rnd(0, .15));
  }
  // every third, a bit of cloud that hangs where the can was and falls behind
  if (b.emitted % 3 === 0){ const sp = rnd(1, 3); drift(from, nzV.x * .6 + _d.x * sp + gauss() * .4, nzV.y * .6 + _d.y * sp + gauss() * .3, nzV.z * .6 + _d.z * sp + gauss() * .4, 4, .18, rnd(.5, .9), rnd(.04, .07), rnd(.24, .38), rnd(.07, .15), b.col, rnd(.1, .25)); }
  // the paint that carries across: out of the jet, drifting over to its place on the piece
  const i = take(); if (i < 0) return;
  _s.copy(from).addScaledVector(_d, rnd(.5, 1.1)); const D = _s.distanceTo(T);
  kind[i] = 1; age[i] = 0; life[i] = (.18 + D / 80) * rnd(.85, 1.15); ph[i] = Math.random() * 6.28; own[i] = b;
  p0.set([_s.x, _s.y, _s.z], i * 3); p1.set([T.x, T.y, T.z], i * 3); uv[i * 2] = u; uv[i * 2 + 1] = v;
  sz0[i] = rnd(.08, .14); sz1[i] = (.2 + .013 * D) * rnd(.8, 1.3); al[i] = rnd(.16, .3);
  _c.copy(b.col).lerp(WHITE, rnd(0, .15)).multiplyScalar(rnd(.88, 1)); rgb.set([_c.r, _c.g, _c.b], i * 3);
}

// Each frame (tickTags): emit, fly, land, settle, then write the live ones to the front of the buffers.
export function tickMist(dt){
  if (!pts) return;
  const rig = W.bike && W.bike.userData.rig, sp = rig && rig.spray;
  // the nozzle's velocity, so the puff leaves the can moving with the rider
  if (sp && dt > 0){ nv.subVectors(sp.pos, last).divideScalar(dt); if (nv.lengthSq() > 900) nv.set(0, 0, 0); last.copy(sp.pos); }
  for (const b of bursts){
    b.t += dt;
    const want = Math.round(Math.max(0, Math.min(1, (b.t - b.delay) / b.dur)) * b.n);
    const from = sp && sp.on ? sp.pos : b.from();
    while (b.emitted < want){ emit(b, from, nv); b.emitted++; }
    if (!b.counted && b.landed >= b.n * .6){ b.counted = true; b.done(); }
    if (!b.ended && (b.landed >= b.n || b.t > b.delay + b.dur + 1.2)){ b.ended = true; if (!b.counted){ b.counted = true; b.done(); } b.end(); }
  }
  if (bursts.length && bursts.every(b => b.ended)) bursts = [];
  const pos = geo.attributes.position.array, ps = geo.attributes.psize.array, pa = geo.attributes.palpha.array, pc = geo.attributes.pcol.array;
  let n = 0;
  for (let i = 0; i < N; i++){
    const k = kind[i]; if (!k) continue;
    age[i] += dt; const a = age[i], L = life[i], i3 = i * 3;
    let x, y, z, s, al1;
    if (k === 1){                                       // on its way: fast off the nozzle, slowing, wandering most mid-way
      const f = Math.min(1, (1 - Math.exp(-2.5 * a)) / (1 - Math.exp(-2.5 * L))), wob = Math.sin(Math.PI * f) * .1 * Math.sqrt(p0Dist(i3)), q = ph[i];
      x = p0[i3] + (p1[i3] - p0[i3]) * f + Math.sin(q + a * 7) * wob;
      y = p0[i3 + 1] + (p1[i3 + 1] - p0[i3 + 1]) * f + Math.sin(q * 1.7 + a * 5) * wob * .6;
      z = p0[i3 + 2] + (p1[i3 + 2] - p0[i3 + 2]) * f + Math.cos(q * 1.3 + a * 6) * wob;
      s = sz0[i] + (sz1[i] - sz0[i]) * Math.pow(f, .8); al1 = al[i] * (1 - .4 * f) * Math.min(1, a / .06);
      if (a >= L){                                      // it lands: paint on the piece, and it turns to overspray off the wall
        const b = own[i]; if (b){ b.landed++; b.land(uv[i * 2], uv[i * 2 + 1]); }
        kind[i] = 3; age[i] = 0; life[i] = rnd(.7, 1.5); p0[i3] = p1[i3]; p0[i3 + 1] = p1[i3 + 1]; p0[i3 + 2] = p1[i3 + 2];
        const o = b ? b.out : _v.set(0, 0, 0), r = b ? b.right : _v, up = b ? b.up : _v, e = rnd(.2, .7), th = Math.random() * 6.28;
        vel[i3] = o.x * rnd(.15, .45) + (r.x * Math.cos(th) + up.x * Math.sin(th)) * e; vel[i3 + 1] = o.y * rnd(.15, .45) + (r.y * Math.cos(th) + up.y * Math.sin(th)) * e - .08; vel[i3 + 2] = o.z * rnd(.15, .45) + (r.z * Math.cos(th) + up.z * Math.sin(th)) * e;
        sz0[i] = sz1[i]; sz1[i] *= rnd(1.4, 2); al[i] = rnd(.1, .18);
      }
    } else {                                            // the jet, the cloud and the overspray: drift, slow, swell, thin out
      const r = k === 2 ? kd[i] : 2.2, f = (1 - Math.exp(-r * a)) / r, t = a / L;
      x = p0[i3] + vel[i3] * f; y = p0[i3 + 1] + vel[i3 + 1] * f + (k === 2 ? lift[i] * a : 0); z = p0[i3 + 2] + vel[i3 + 2] * f;
      s = sz0[i] + (sz1[i] - sz0[i]) * (1 - (1 - t) * (1 - t)); al1 = al[i] * (1 - t) * Math.sqrt(1 - t) * Math.min(1, a / .04 + (k === 3 ? 1 : 0));
      if (a >= L){ kind[i] = 0; own[i] = null; continue; }
    }
    const n3 = n * 3; pos[n3] = x; pos[n3 + 1] = y; pos[n3 + 2] = z; ps[n] = s; pa[n] = al1; pc[n3] = rgb[i3]; pc[n3 + 1] = rgb[i3 + 1]; pc[n3 + 2] = rgb[i3 + 2]; n++;
  }
  geo.setDrawRange(0, n);
  if (n) for (const k of ['position', 'psize', 'palpha', 'pcol']){ const at = geo.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; }
}
const p0Dist = i3 => Math.hypot(p1[i3] - p0[i3], p1[i3 + 1] - p0[i3 + 1], p1[i3 + 2] - p0[i3 + 2]);

// The can: the ball rattles twice as it comes up, then a steady hiss for the stroke (filtered white noise).
function hiss(){
  const ac = ctx(); if (!ac || isMuted()) return; const t0 = ac.currentTime;
  const buf = (d) => { const b = ac.createBuffer(1, ac.sampleRate * d | 0, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return b; };
  for (const dt of [0, .075]){                           // clack, clack
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf(.04); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 4;
    g.gain.setValueAtTime(.09, t0 + dt); g.gain.exponentialRampToValueAtTime(.0001, t0 + dt + .035); s.connect(f).connect(g).connect(ac.destination); s.start(t0 + dt);
  }
  const d = .62, s = ac.createBufferSource(), hp = ac.createBiquadFilter(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = t0 + .14;
  s.buffer = buf(d); hp.type = 'highpass'; hp.frequency.value = 3200; bp.type = 'peaking'; bp.frequency.value = 7000; bp.gain.value = 6;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .04); g.gain.setValueAtTime(.045, t + d - .12); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(hp).connect(bp).connect(g).connect(ac.destination); s.start(t);
}
