// Shared materials, primitive geometry and canvas-drawn textures.
// Color keys: a '#hex' string gets a cached flat Lambert material (M); any other
// string names an entry in SPECIAL (textured or emissive materials).
import * as THREE from 'three';
import { STORM_NAME } from '../config.js';

const MATS = {};
export const M = c => MATS[c] || (MATS[c] = new THREE.MeshLambertMaterial({color:c, flatShading:true}));
export const GEO = {
  box:new THREE.BoxGeometry(1,1,1), cyl:new THREE.CylinderGeometry(1,1,1,7), ico:new THREE.IcosahedronGeometry(1,0),
  cone:new THREE.ConeGeometry(1,1,6), pyr:new THREE.ConeGeometry(1,1,4).rotateY(Math.PI/4), sph:new THREE.SphereGeometry(1,7,5),
  torus:new THREE.TorusGeometry(1,.28,5,12), prism:prism()
};
// Triangular prism in a 1x1x1 box: base on y=-.5, ridge at y=+.5 running along z (gable roofs, wedges).
function prism(){
  const g = new THREE.BufferGeometry(), a = -.5, b = .5;
  const v = [[a,a,a],[b,a,a],[0,b,a],[a,a,b],[b,a,b],[0,b,b]], f = [[0,2,1],[3,4,5],[0,1,4],[0,4,3],[1,2,5],[1,5,4],[2,0,3],[2,3,5]];
  const pos = [], uv = []; for (const t of f){ const end = v[t[0]][2] === v[t[1]][2] && v[t[1]][2] === v[t[2]][2]; for (const i of t){ pos.push(...v[i]); uv.push((end ? v[i][0] : v[i][2]) + .5, v[i][1] + .5); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
export const GEOSET = new Set(Object.values(GEO));
export function ctex(w, h, fn, rep){ const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
export const SPECIAL = {};
// Tinted material keys: key -> [base SPECIAL key with a white color, '#hex' tint]. batch.put() uses
// the base material with a per-instance color (see render/batch.js); mk() uses SPECIAL[key] directly.
export const TINT = new Map();
export const texMat = (name, tex) => { SPECIAL[name] = new THREE.MeshLambertMaterial({map:tex}); };
export const MSGS = [['GO AWAY', STORM_NAME], ["WE'RE", 'OK'], ['HURRY', 'UP!'], ['PCOLA', 'STRONG'], ['INSURED?', ''], ['NOPE', '']];
export function buildTextures(){
  texMat('asph', ctex(64, 64, (g, w, h) => { g.fillStyle = '#4a4c57'; g.fillRect(0,0,w,h); for (let i = 0; i < 500; i++){ g.fillStyle = Math.random() < .5 ? '#40424c' : '#555765'; g.fillRect(Math.random()*w|0, Math.random()*h|0, 2, 2); } g.fillStyle = '#2c2d35'; for (let i = 0; i < 4; i++){ let x = Math.random()*w, y = Math.random()*h; for (let k = 0; k < 12; k++){ g.fillRect(x|0, y|0, 1, 2); x += Math.random()*3-1.5; y += 2; } } }, true));
  texMat('path', ctex(32, 32, (g, w, h) => { g.fillStyle = '#a39d90'; g.fillRect(0,0,w,h); for (let i = 0; i < 160; i++){ g.fillStyle = Math.random() < .5 ? '#958f82' : '#b1ab9e'; g.fillRect(Math.random()*w|0, Math.random()*h|0, 2, 1); } g.fillStyle = '#6f6a60'; g.fillRect(0, 15, w, 1); }, true));
  texMat('awn', ctex(16, 16, g => { for (let i = 0; i < 4; i++){ g.fillStyle = i % 2 ? '#f2f2ec' : '#d9363e'; g.fillRect(i*4, 0, 4, 16); } }));
  texMat('barr', ctex(16, 16, g => { for (let i = 0; i < 8; i++){ g.fillStyle = i % 2 ? '#ffffff' : '#ff6a00'; g.fillRect(i*2, 0, 2, 16); } }));
  texMat('rings', ctex(32, 32, g => { g.fillStyle = '#5a3a1e'; g.fillRect(0,0,32,32); for (let r = 15; r > 0; r -= 3){ g.fillStyle = r % 2 ? '#d8b27a' : '#b88c55'; g.beginPath(); g.arc(16,16,r,0,7); g.fill(); } }));
  MSGS.forEach((m, i) => texMat('ply' + i, ctex(64, 64, g => { g.fillStyle = '#c8a165'; g.fillRect(0,0,64,64); g.fillStyle = '#b08a52'; for (let y = 4; y < 64; y += 7) g.fillRect(0, y, 64, 1); g.fillStyle = i % 2 ? '#e0401a' : '#1a1a1a'; g.font = 'bold 13px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText(m[0], 32, 26); g.fillText(m[1], 32, 44); })));
  texMat('waffle', ctex(64, 32, g => { g.fillStyle = '#ffd21f'; g.fillRect(0,0,64,32); g.fillStyle = '#111'; g.font = 'bold 12px "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('WAFFLES', 32, 14); g.fillStyle = '#c00'; g.font = 'bold 9px Arial, sans-serif'; g.fillText('CLOSED', 32, 27); }));
  SPECIAL.amber = new THREE.MeshLambertMaterial({color:'#ffb000', emissive:'#ff8800'});
  SPECIAL.spark = new THREE.MeshBasicMaterial({color:'#fff6a0'});
  SPECIAL.marker = new THREE.MeshBasicMaterial({color:'#ffffff', fog:false, depthTest:false, depthWrite:false, transparent:true});   // drawn over trees and trucks so it is never hidden
  SPECIAL.markerEdge = new THREE.MeshBasicMaterial({color:'#10131f', side:THREE.BackSide, fog:false, depthTest:false, depthWrite:false, transparent:true});
  SPECIAL.fleck = new THREE.MeshBasicMaterial({color:'#e9d58a', transparent:true, opacity:.12, depthWrite:false});
  SPECIAL.puddle = new THREE.MeshLambertMaterial({color:'#4f7fa8', emissive:'#1a3550'});
  SPECIAL.water = new THREE.MeshLambertMaterial({color:'#2b6e8c', emissive:'#0d2c3c', flatShading:true});
  SPECIAL.trail = new THREE.MeshBasicMaterial({color:'#ffffff', transparent:true, opacity:.45, depthWrite:false});
}
export const matOf = k => k[0] === '#' ? M(k) : SPECIAL[k];

const spriteCache = {};
export function textSprite(text, color = '#ffffff', bg = true){
  const key = text + color + bg;
  if (!spriteCache[key]){
    const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d');
    g.font = '18px "Press Start 2P", monospace'; const w = Math.min(250, g.measureText(text).width + 16);
    if (bg){ g.fillStyle = '#000000b0'; g.fillRect(128 - w/2, 6, w, 36); }
    g.fillStyle = color; g.textAlign = 'center'; g.fillText(text, 128, 33);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.NearestFilter;
    spriteCache[key] = new THREE.SpriteMaterial({map:t, depthTest:false, transparent:true});
  }
  return new THREE.Sprite(spriteCache[key]);
}

// One standalone mesh (for things that move: bike, NPCs, pickups, flags).
export function mk(geo, col, sx, sy, sz, x = 0, y = 0, z = 0, parent){ const m = new THREE.Mesh(GEO[geo], matOf(col)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
