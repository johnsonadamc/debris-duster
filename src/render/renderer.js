import * as THREE from 'three';
import { rt, post } from './crt.js';

export const screenEl = document.getElementById('screen'), canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.info.autoReset = false;   // camera.js resets it once per frame, so the count covers the shadow, scene and CRT passes
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // used by levels with shadows:true
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(65, 1, .1, 420);

// The scene renders into a low-res target (rt, 360-600 px tall, 4x MSAA), then the CRT pass scales it up.
export function resize(){
  const w = screenEl.clientWidth, h = screenEl.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 80 : 62; cam.updateProjectionMatrix();
  const lh = Math.round(Math.max(360, Math.min(600, h / 1.25))), lw = Math.round(lh * w / h);
  rt.setSize(lw, lh); post.uniforms.uLow.value.set(lw, lh); post.uniforms.uRes.value.set(w, h);
}
new ResizeObserver(resize).observe(screenEl);
