import * as THREE from 'three';
import { rt, post } from './crt.js';

export const screenEl = document.getElementById('screen'), canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(65, 1, .1, 420);

// The scene renders into a low-res target (rt, 320-500 px tall), then the CRT pass scales it up.
export function resize(){
  const w = screenEl.clientWidth, h = screenEl.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 80 : 62; cam.updateProjectionMatrix();
  const lh = Math.round(Math.max(320, Math.min(500, h / 1.5))), lw = Math.round(lh * w / h);
  rt.setSize(lw, lh); post.uniforms.uLow.value.set(lw, lh); post.uniforms.uRes.value.set(w, h);
}
new ResizeObserver(resize).observe(screenEl);
