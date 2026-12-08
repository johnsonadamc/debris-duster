// Fireworks for the finale (game/finale.js): a few bursts at a time over the water ahead of the rider.
// One Points object for all of them, drawn additively, so a dead spark is simply black. Each spark's place is a
// pure function of its burst's age, so nothing but the age is stored. Square points on purpose: they read as pixels.
import * as THREE from 'three';
import { scene } from '../render/renderer.js';
import { at, tp, tf, tr } from '../world/track.js';
import { G } from '../state.js';
import { tone, noise } from '../audio.js';

const NB = 8, NP = 64, COLS = ['#ffd24a', '#ffffff', '#ff6a4a', '#6fb6ff', '#7dff8a', '#ff9ad8', '#ffb020'];
const bursts = [], dirs = new Float32Array(NP * 3), _c = new THREE.Color(), _c2 = new THREE.Color();
let pts = null, pos = null, col = null;
function build(){
  // sparks leave evenly over a sphere (a golden-angle spiral), with a little scatter so no two bursts match
  for (let i = 0; i < NP; i++){ const y = 1 - 2 * (i + .5) / NP, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  const g = new THREE.BufferGeometry(); pos = new Float32Array(NB * NP * 3); col = new Float32Array(NB * NP * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  pts = new THREE.Points(g, new THREE.PointsMaterial({size:1.7, sizeAttenuation:true, vertexColors:true, blending:THREE.AdditiveBlending, transparent:true, depthWrite:false, fog:false}));
  pts.frustumCulled = false; pts.renderOrder = 6; pts.userData.noShadow = true; pts.visible = false; scene.add(pts);
  for (let i = 0; i < NB; i++) bursts.push({t:-1, o:new THREE.Vector3(), c:new THREE.Color(), c2:new THREE.Color(), v:20, dur:2, spin:0});
}
// One burst, 90 to 170 m down the street from the rider and up to 75 m either side, 30 to 62 m up.
export function fireBurst(quiet){
  if (!pts) build();
  let b = bursts[0]; for (const x of bursts){ if (x.t < 0){ b = x; break; } if (x.t > b.t) b = x; }
  at(G.ps); b.o.copy(tp).addScaledVector(tf, 90 + Math.random() * 80).addScaledVector(tr, (Math.random() - .5) * 150); b.o.y = tp.y + 30 + Math.random() * 32;
  const k = Math.random() * COLS.length | 0; b.c.set(COLS[k]); b.c2.set(Math.random() < .5 ? COLS[(k + 1 + (Math.random() * 3 | 0)) % COLS.length] : COLS[k]);
  b.t = 0; b.v = 15 + Math.random() * 12; b.dur = 1.7 + Math.random() * .7; b.spin = Math.random() * 6.28;
  if (!quiet){ noise(.5, .05, 500 + Math.random() * 500); tone(180 + Math.random() * 60, .25, 'triangle', 60, .04); }
}
export function tickFireworks(dt){
  if (!pts) return; let live = false;
  for (let n = 0; n < NB; n++){
    const b = bursts[n], o = n * NP * 3; if (b.t < 0) continue;
    b.t += dt; const t = b.t, k = t / b.dur;
    if (k >= 1){ b.t = -1; col.fill(0, o, o + NP * 3); continue; }
    live = true;
    const r = b.v * (1 - Math.exp(-2.6 * t)) / 2.6 * 2.2, drop = 1.9 * t * t, fade = Math.pow(1 - k, 1.4) * Math.min(1, t / .12),   // no flash at the start: every spark is in one place then, and it reads as a white block
       cs = Math.cos(b.spin), sn = Math.sin(b.spin);
    for (let i = 0; i < NP; i++){
      const d = i * 3, x = dirs[d], y = dirs[d + 1], z = dirs[d + 2], q = o + d, tw = k > .5 && ((i * 7 + (t * 18 | 0)) % 5 === 0) ? .25 : 1;
      pos[q] = b.o.x + (x * cs - z * sn) * r; pos[q + 1] = b.o.y + y * r - drop; pos[q + 2] = b.o.z + (x * sn + z * cs) * r;
      const c = i % 2 ? b.c : b.c2, f = fade * tw; col[q] = c.r * f; col[q + 1] = c.g * f; col[q + 2] = c.b * f;
    }
  }
  pts.visible = live; pts.geometry.attributes.position.needsUpdate = pts.geometry.attributes.color.needsUpdate = true;
}
// Hide or show the sparks for one frame (the winner picture leaves them out: a burst can land on the rider or the jets).
export function showFireworks(on){ if (pts) pts.visible = on && bursts.some(b => b.t >= 0); }
export function clearFireworks(){ if (!pts) return; for (const b of bursts) b.t = -1; col.fill(0); pts.geometry.attributes.color.needsUpdate = true; pts.visible = false; }
