// Rolling coal (Adam, Dec 2026, after playing Jackson St: one of the pickup drivers "rolls coal" as he goes by, "a cloud
// of black smoke comes out of their exhaust and makes the screen cloudy" for "a second or two"). Two parts:
//   the cloud   dark puffs out of the truck's two exhaust stacks that swell, drift over the rider's lane and thin out
//   the veil    a smoky layer over the game picture (under the HUD) that comes up as the cloud reaches the rider
// Nothing here is a hazard and nothing is scored. game/trucks.js calls rollCoal() and tickCoal().
import * as THREE from 'three';
import { W, G } from '../state.js';
import { worldAt } from '../world/track.js';
import { screenEl } from '../render/renderer.js';

export const STACKS = [[-.74, 3.22, 1.14], [.74, 3.22, 1.14]];   // stack tops in the pickup's own frame (entities/streetcars.js)
const LIFE = 3.1, EMIT = 1.5, VEIL = [.75, .5, .8, 1.25];        // veil: wait, come up, hold, clear (seconds)
let tex = null, puffs = [], src = null, veil = null, vt = -1;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

function puffTex(){
  if (tex) return tex; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  for (const [cx, cy, r, a] of [[32, 34, 30, 1], [21, 25, 18, .85], [43, 27, 17, .85], [29, 43, 19, .8]]){ const g = x.createRadialGradient(cx, cy, 1, cx, cy, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.6, `rgba(255,255,255,${a * .8})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  tex = new THREE.CanvasTexture(cv); return tex;
}
// The veil's picture: soot in drifts, thick in places and thin in others (three octaves of smooth noise), on a small
// canvas scaled up without smoothing so it is as chunky as the game.
function veilEl(){
  if (veil) return veil; const w = 96, h = 60, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h);
  const hash = (i, j, k) => { let n = Math.imul(i + k * 57, 374761393) ^ Math.imul(j + k * 131, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const val = (u, v, k) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, fa = a * a * (3 - 2 * a), fb = b * b * (3 - 2 * b); return (hash(i, j, k) * (1 - fa) + hash(i + 1, j, k) * fa) * (1 - fb) + (hash(i, j + 1, k) * (1 - fa) + hash(i + 1, j + 1, k) * fa) * fb; };
  const fbm = (u, v, k) => val(u, v, k) * .55 + val(u * 2.1, v * 2.1, k + 1) * .3 + val(u * 4.3, v * 4.3, k + 2) * .15;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
    const n = Math.min(1, Math.max(0, (fbm(i / 15, j / 12, 1) - .28) * 2.3)), g = 9 + 46 * fbm(i / 9, j / 9, 9) * n, o = (j * w + i) * 4;
    im.data[o] = g; im.data[o + 1] = g; im.data[o + 2] = g + 1; im.data[o + 3] = 255 * (.3 + .68 * n);
  }
  x.putImageData(im, 0, 0);
  veil = document.createElement('div'); veil.id = 'coal'; veil.style.backgroundImage = `url(${cv.toDataURL()})`;
  screenEl.insertBefore(veil, screenEl.querySelector('#pops')); return veil;
}

export function resetCoal(){ for (const p of puffs) if (p.m.parent) p.m.parent.remove(p.m); puffs = []; src = null; vt = -1; if (veil) veil.style.opacity = 0; }
// r: the pickup's rig from game/trucks.js (truck, s, x, v). The cloud leans toward wherever the rider is.
export function rollCoal(r){ src = { r, t:0, next:0 }; vt = 0; veilEl(); }
export const coalState = () => ({ puffs:puffs.length, veil:veil ? +veil.style.opacity : 0, on:vt >= 0 });

export function tickCoal(dt){
  if (!src && !puffs.length && vt < 0) return;
  if (G.st !== 'play' && G.st !== 'pause'){ resetCoal(); return; }
  if (src){
    const r = src.r; src.t += dt; src.next -= dt; r.truck.updateMatrixWorld();
    while (src.next <= 0 && src.t < EMIT){
      src.next += .05;
      for (const st of STACKS){
        const k = 6 + Math.random() * 22 | 0, m = new THREE.Sprite(new THREE.SpriteMaterial({ map:puffTex(), color:new THREE.Color(k / 255, k / 255, k / 255), transparent:true, depthWrite:false, opacity:0, rotation:Math.random() * 6.28 }));
        m.position.copy(r.truck.localToWorld(A.set(...st))); m.userData.noShadow = true; W.LG.add(m);
        // It leaves the stack at most of the truck's speed and drags to a stop, so the cloud hangs in the road ahead and the
        // rider rides into it; it also slides across toward the rider's side, a little up or down.
        worldAt(r.s, r.x, 0, A); worldAt(r.s + 1, r.x, 0, B).sub(A).normalize(); worldAt(r.s, r.x + 1, 0, C).sub(A).normalize();
        const v = B.multiplyScalar(r.v * (.72 + Math.random() * .22)).addScaledVector(C, (Math.sign(G.px - r.x) || 1) * (2.4 + Math.random() * 4.2)); v.y = -.9 + Math.random() * 1.6;
        puffs.push({ m, v:v.clone(), t:0, life:LIFE * (.75 + Math.random() * .5), big:3.6 + Math.random() * 3 });
      }
    }
    if (src.t >= EMIT) src = null;
  }
  for (const p of puffs){
    p.t += dt; const k = p.t / p.life;
    if (k >= 1){ W.LG.remove(p.m); p.m.material.dispose(); p.dead = true; continue; }
    p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - Math.min(1, 1.25 * dt)); if (p.m.position.y < 1) p.v.y = Math.abs(p.v.y) * .3;
    const sz = .6 + (p.big - .6) * (1 - (1 - k) * (1 - k)); p.m.scale.set(sz, sz, 1);
    p.m.material.opacity = Math.min(1, p.t / .1) * Math.min(1, (1 - k) / .6);
  }
  if (puffs.some(p => p.dead)) puffs = puffs.filter(p => !p.dead);
  if (vt >= 0){
    vt += dt; const [w, i, h, o] = VEIL, t = vt - w;
    const a = t < 0 ? 0 : t < i ? t / i : t < i + h ? 1 : Math.max(0, 1 - (t - i - h) / o);
    veil.style.opacity = (.88 * a * (2 - a)).toFixed(3);                       // eases out as it clears
    veil.style.transform = `translate(${(-3 + vt * 2.2).toFixed(2)}%, ${(2 - vt * 2.6).toFixed(2)}%) scale(${(1.08 + vt * .07).toFixed(3)})`;
    if (t > i + h + o){ vt = -1; veil.style.opacity = 0; }
  }
}
