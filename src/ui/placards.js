// Pile placards: a small picture (+ name) card over the next debris pile once you are close to it, as a
// hint to what the pile is at CRT resolution. Controlled per street by level.labels:
//   'flag'  picture + name, framed and lettered in the pile's flag color (street 1: teaches the two flags)
//   true    picture + name, neutral frame (you still have to know the flag)
//   'icon'  picture only
//   false   nothing (Bayview and Scenic: read the pile itself)
import * as THREE from 'three';
import { W, G } from '../state.js';
import { PILES, FL } from '../config.js';
import { scene, cam } from '../render/renderer.js';
import { worldAt } from '../world/track.js';

const BARK = '#8a5a30', LEAF = '#4fc24a', LEAF2 = '#2f8f38', TAN = '#d8b27a', WOOD = '#a87a45', WHITE = '#f4f4ee', GREY = '#9aa0a8';
// Icons are drawn on a 16 x 16 grid (R = filled rect, C = filled circle).
const ICON = {
  limbs(R, C){ for (let i = 0; i < 11; i++) R(BARK, 2 + i, 12 - i * .8, 2.4, 2); for (let i = 0; i < 4; i++) R(BARK, 9 - i, 12.5 - i * 1.3 - 5, 1.4, 1.6);
    for (const [x, y, r] of [[12.5, 3, 2.6], [8.5, 3.2, 2.2], [4.5, 6.5, 2.4], [12.5, 8, 2], [3, 11.5, 1.8]]){ C(LEAF2, x, y, r); C(LEAF, x - .5, y - .5, r * .6); } },
  fronds(R, C, g){ g.lineCap = 'round'; for (let i = -4; i <= 4; i++){ const a = i * .36; g.strokeStyle = i % 2 ? '#8fd03f' : '#b5e04a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, 14); g.lineTo(8 + Math.sin(a) * 9, 14 - Math.cos(a) * 11); g.stroke(); } R('#c8b064', 7.3, 12, 1.4, 4); },
  shrubs(R, C){ C('#6a5238', 8, 13, 3); C(LEAF2, 8, 7.5, 5.5); C(LEAF, 5.5, 6, 2.6); C(LEAF, 10, 5, 2.2); C(LEAF, 9.5, 9.5, 2); R('#6a5238', 5, 14, 6, 1.4); },
  logs(R, C){ for (const [x, y] of [[4, 11.5], [12, 11.5], [8, 5.5]]){ C('#5a3a1e', x, y, 3.9); C(TAN, x, y, 3.1); C('#b88c55', x, y, 1.9); C(TAN, x, y, .9); } },
  fence(R, C, g){ for (let i = 0; i < 4; i++){ const x = 1.2 + i * 3.6; R(TAN, x, 4, 2.8, 11); g.fillStyle = TAN; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 1.4, 1.6); g.lineTo(x + 2.8, 4); g.fill(); R('#b88c55', x + 2.2, 4, .6, 11); } R(WOOD, .5, 6.5, 15, 1.6); R(WOOD, .5, 11.5, 15, 1.6); },
  drywall(R){ for (let i = 0; i < 4; i++){ R('#bdb6a4', 1.5 + i, 12.4 - i * 2.8, 12, 2.4); R(WHITE, 1.5 + i, 12 - i * 2.8, 12, 1.9); } R('#f2a7b8', 9, 1.2, 5.5, 2.4); },
  awning(R, C){ for (let i = 0; i < 5; i++){ R(i % 2 ? WHITE : '#e8404a', 1 + i * 2.8, 4, 2.8, 7); C(i % 2 ? WHITE : '#e8404a', 2.4 + i * 2.8, 11, 1.4); } R(GREY, 1, 3, 14, 1.2); R(GREY, 2, 4, .8, 11); R(GREY, 13.2, 4, .8, 11); },
  roofing(R, C, g){ g.fillStyle = '#6a6460'; g.beginPath(); g.moveTo(1, 10); g.lineTo(8, 2.5); g.lineTo(15, 10); g.fill(); for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) R(y % 2 ? '#8a8480' : '#4a4642', 2.5 + y * -.2 + x * 2 + (y % 2), 5 + y * 1.7, 1.6, .5); R('#3a8cf0', 2, 10, 12, 4.5); R('#2a64c8', 2, 13, 12, 1.5); },
  furniture(R){ R('#8a70a8', 1.5, 4, 13, 6); R('#a88cc8', 3.5, 8, 9, 3.5); R('#6a548a', 1, 7, 2.6, 6.5); R('#6a548a', 12.4, 7, 2.6, 6.5); R('#6a548a', 3.5, 11.5, 9, 2); R('#3a2c4a', 2, 13.5, 1.4, 1.5); R('#3a2c4a', 12.6, 13.5, 1.4, 1.5); },
  fridge(R){ R(GREY, 3.5, .8, 9, 14.6); R(WHITE, 4.2, 1.4, 7.6, 4.6); R(WHITE, 4.2, 6.6, 7.6, 8.2); R('#5a6068', 10, 2.4, .9, 2.6); R('#5a6068', 10, 7.6, .9, 4); },
  washer(R, C){ R(GREY, 2, 1.5, 12, 13.5); R(WHITE, 2.7, 2.2, 10.6, 12.1); R('#c4c8cf', 2.7, 2.2, 10.6, 2.4); R('#3a8cf0', 10.5, 2.9, 2, 1); C('#6a7078', 8, 9.6, 3.9); C('#3a6a9a', 8, 9.6, 2.8); C('#8fc0e8', 7, 8.6, .9); },
  trunk(R, C){ C('#4a2e16', 8, 8, 7.6); C(TAN, 8, 8, 6.4); C('#b88c55', 8, 8, 4.8); C(TAN, 8, 8, 3.4); C('#b88c55', 8, 8, 2); C('#6a4a2a', 8, 8, .8); R('#4a2e16', 8, 7.6, 6, .8); },
  linetree(R, C, g){ R('#8a7a62', 2.5, 1, 1.6, 14.5); R('#8a7a62', .8, 2.6, 5, 1.2); g.strokeStyle = '#e8e8e8'; g.lineWidth = .7; g.beginPath(); g.moveTo(3.4, 3); g.quadraticCurveTo(9, 8, 15.5, 5); g.stroke(); C(LEAF2, 11, 10.5, 3.6); C(LEAF, 10, 9.6, 1.8); R(BARK, 6, 12.5, 6, 1.6);
    g.fillStyle = '#ffe23a'; g.beginPath(); g.moveTo(12.5, .5); g.lineTo(9.2, 5.2); g.lineTo(11.4, 5.2); g.lineTo(10, 8.6); g.lineTo(14.4, 3.6); g.lineTo(12, 3.6); g.fill(); },
  palmlog(R, C){ R('#8f8068', 1, 9, 14, 5); for (const x of [4, 7.5, 11]) R('#6a5c46', x, 9, .8, 5); C('#dccba0', 14, 11.5, 2.4); for (const [x, y] of [[4, 5], [8, 3.5], [12, 5.5]]) R('#93b847', x - 2, y, 4, 1.4); },
  seaoats(R, C, g){ g.lineCap = 'round'; for (let i = -3; i <= 3; i++){ g.strokeStyle = i % 2 ? '#c9b667' : '#93a557'; g.lineWidth = 1; g.beginPath(); g.moveTo(8, 14); g.lineTo(8 + i * 2, 3 + Math.abs(i)); g.stroke(); C('#e0bf62', 8 + i * 2, 3 + Math.abs(i), 1); } C('#cdbf98', 8, 14, 2.2); },
  driftwood(R, C){ R('#b8b1a2', 1, 10, 14, 3); R('#a39c8e', 3, 6.5, 9, 2); R('#b8b1a2', 9, 3, 2, 4); R('#a39c8e', 4, 4, 1.6, 3); C('#a8a092', 2.5, 11.5, 2.6); },
  sandfence(R){ for (let x = 1; x < 15; x += 2.4) R('#a87a55', x, 2, 1.2, 12.5); R('#4c4a46', .5, 5, 15, .7); R('#4c4a46', .5, 11, 15, .7); },
  boardwalk(R){ for (let i = 0; i < 5; i++) R(i % 2 ? '#b5ac98' : '#958d7a', 1, 4 + i * 2.2, 14, 1.8); R('#7d7563', 2, 2, 1.6, 13); R('#7d7563', 12.4, 2, 1.6, 13); R('#a39a86', 1, 1.5, 14, 1.4); },
  washup(R, C){ R('#27402e', 1.5, 7, 8, 7); for (let k = 0; k < 3; k++){ R('#0c0d12', 3 + k * 2.4, 8, 1.2, 5); } C('#ff7a1a', 12, 10.5, 3); R('#f0f0ea', 11.6, 4, .8, 4); C('#f0c81e', 5, 4, 2.2); },
  plywood(R, C, g){ for (let i = 0; i < 3; i++) R(i % 2 ? '#b38c52' : '#c8a165', 1.5 + i, 3 + i * 3.6, 13, 3.2); R('#c8a165', 2, 2, 12, 12); for (let y = 3; y < 14; y += 3) R('#b38c52', 2, y, 12, .6); g.fillStyle = '#1e4ad8'; g.font = 'bold 5px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('OPEN', 8, 10); },
  cafe(R, C){ C('#1e3a2c', 5, 6, 3.4); R('#2a2a2c', 4.6, 6, .9, 7); R('#2a2a2c', 2.5, 12.6, 5, .9); R('#2a2a2c', 9.5, 7, 4.5, .9); R('#2a2a2c', 13.2, 3, .9, 4.5); R('#2a2a2c', 9.8, 7, .8, 6.5); R('#2a2a2c', 13.2, 7, .8, 6.5); R('#c83a3a', 6, .8, 9, 1.6); R('#d8d4c8', 10, 2, .7, 4); },
  signs(R, C, g){ R('#1e3a5a', 1, 3, 14, 6); R('#e8d8a8', 1.5, 3.5, 13, .7); g.fillStyle = '#f2e8c8'; g.font = 'bold 4px Georgia, serif'; g.textAlign = 'center'; g.fillText('CAFE', 8, 7.8); R('#22282a', 4, 10, 4, 5.5); R('#6a4a2a', 3.6, 10, .5, 5.8); R('#6a4a2a', 8, 10, .5, 5.8); R('#2a2a2c', 11, 9, .7, 6.5); R('#5a2a8a', 11.7, 9.2, 3.2, 4); },
  wrack(R, C){ for (const [x, y, r] of [[4, 12, 3], [9, 12.5, 3.4], [13, 11.5, 2.5], [6.5, 9, 2.4], [11, 8.8, 2.2]]) C(['#3e4428', '#4a4a2a', '#5a5434'][(x * 3 | 0) % 3], x, y, r); for (let i = 0; i < 6; i++) R('#a09a5a', 2 + i * 2.2, 3 + (i % 2) * 1.5, .7, 6); },
  cups(R, C, g){ const cup = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * .8, y + h); g.lineTo(x + w * .2, y + h); g.fill(); R('#ffffff', x + w * .25, y + 1, .8, h * .55); };
    R('#2a2a2e', .5, 13.2, 15, 2.3); cup(.8, 4.5, 5, 8.6, '#8a3ac8'); cup(5.6, 2, 5.2, 11.2, '#2aa84a'); cup(10.6, 5, 4.8, 8.2, '#f0c020'); },
  beadtangle(R, C){ const M = ['#9a4ad8', '#2ab84a', '#f0c020']; [[4.8, 9.5, 3.8], [10.8, 9, 3.8], [8, 4.6, 3.2]].forEach(([x, y, r], j) => { for (let i = 0; i < 12; i++){ const a = i / 12 * 6.283; C(M[(i + j) % 3], x + Math.cos(a) * r, y + Math.sin(a) * r * .8, 1); } }); C('#c89a10', 8, 13.2, 2.2); C('#f0c020', 8, 13, 1.5); },
  floatbits(R, C, g){ R('#6a2a98', .8, 8, 9.4, 6.4); R('#e8b820', .8, 7.2, 9.4, 1.3); R('#2a8a3a', .8, 11.6, 9.4, 1.1); g.fillStyle = '#e8b820'; g.beginPath(); g.moveTo(1.5, 6.6); g.lineTo(2.6, 1.4); g.lineTo(4.4, 4.6); g.lineTo(5.6, .8); g.lineTo(6.8, 4.6); g.lineTo(8.6, 1.4); g.lineTo(9.6, 6.6); g.fill();
    C('#f4ead0', 12.4, 11, 3.3); R('#1a1a1c', 10.6, 9.9, 1.4, 1); R('#1a1a1c', 13, 9.9, 1.4, 1); R('#c83a3a', 11.6, 12.6, 1.8, .7); },
  mixed(R, C, g){ C(LEAF2, 4, 11.5, 3); R(WHITE, 8, 9.5, 6.5, 5); R(TAN, 1.5, 13.4, 13, 1.4); g.fillStyle = '#ffe23a'; g.font = 'bold 10px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('?', 8, 8.6); }
};

const cache = {};
function material(t, mode){
  const key = t + '|' + mode; if (cache[key]) return cache[key];
  const k = PILES[t], icon = mode === 'icon', W_ = icon ? 64 : 224, H = 64, S = 3;
  const c = document.createElement('canvas'); c.width = W_; c.height = H; const g = c.getContext('2d');
  const col = mode === 'flag' && k.f >= 0 ? FL[k.f].c : mode === 'flag' ? '#ffe23a' : '#ffffff';
  g.fillStyle = col; g.fillRect(0, 0, W_, H); g.fillStyle = '#0c0d12'; g.fillRect(3, 3, W_ - 6, H - 6);
  g.fillStyle = '#1b1d26'; g.fillRect(6, 6, 52, 52);
  g.save(); g.translate(8, 8); g.scale(S, S);
  (ICON[t] || ICON.mixed)((cl, x, y, w, h) => { g.fillStyle = cl; g.fillRect(x, y, w, h); }, (cl, x, y, r) => { g.fillStyle = cl; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, g);
  g.restore();
  if (!icon){
    const txt = k.label; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 20; g.font = px + 'px "Press Start 2P", monospace'; while (px > 9 && g.measureText(txt).width > 150){ px--; g.font = px + 'px "Press Start 2P", monospace'; }
    if (mode === 'flag'){ g.fillRect(62, 6, 156, 52); g.fillStyle = '#0c0d12'; }
    g.fillText(txt, 140, 34);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const m = cache[key] = new THREE.SpriteMaterial({ map:tex, depthTest:false, depthWrite:false, transparent:true, fog:false }); m.userData.aspect = W_ / H; return m;
}

// Adam (PR 8 feedback): the cards made it too easy. Now one small card, only for the next pile, only once it is close.
// Adam (Dec 2026 playtest): 12th Ave gets the flag colors back ('flag'), still one small card at a time.
const MAXN = 1, NEAR = 15, pool = [], _p = new THREE.Vector3();
// Called every frame from render/camera.js with the pile currently marked for flagging (or null).
export function tickPlacards(tg){
  const mode = W.level.labels === true ? 'name' : W.level.labels, on = mode && (G.st === 'play' || G.st === 'paused');
  let n = 0;
  if (on){
    // the next few unflagged piles ahead, nearest first (W.piles is in street order)
    for (const p of W.piles){
      if (n >= MAXN) break; if (p.done || p.tg) continue; const d = p.s - G.ps; if (d < -1 || d > NEAR) continue;
      let sp = pool[n]; if (!sp){ sp = pool[n] = new THREE.Sprite(material(p.t, mode)); sp.renderOrder = 20; sp.userData.noShadow = true; scene.add(sp); }
      sp.material = material(p.t, mode);
      const isT = p === tg, dist = worldAt(p.s, p.side * (W.rh + 1.8), 0, _p).distanceTo(cam.position);
      const h = Math.max(.8, Math.min(1.6, dist / 13));
      sp.scale.set(h * sp.material.userData.aspect, h, 1);
      sp.position.copy(_p); sp.position.y += (isT ? 4.3 : 2.9 + n * h * 1.05) + h * .5;   // later cards step up so a row of piles on one curb doesn't stack them
      sp.material.opacity = .88 * Math.min(1, (NEAR - d) / 3);
      sp.visible = true; sp.renderOrder = 22 - n; n++;
    }
  }
  for (let i = n; i < pool.length; i++) pool[i].visible = false;
}
