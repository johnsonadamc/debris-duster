// Painted surfaces for downtown Palafox: the street's asphalt (lanes where Palafox has them, no gutter on the left
// where the pavement runs on), stucco, Spanish barrel tile, the rock-faced coquina of the retaining walls on the hill,
// rough granite, brick pavers and the green paint of the bike lanes. Drawn per pixel from a seeded noise like the
// 12th Ave surfaces, so they are the same on every load. dtTextures() makes the materials once.
import * as THREE from 'three';
import { defMat, tex } from '../12th-avenue/kit.js';

const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (d, w) => Math.exp(-d * d / (w * w));
function vnoise(nx, ny, R){
  const g = new Float32Array(nx * ny); for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    const x = (u % 1 + 1) % 1 * nx, y = (v % 1 + 1) % 1 * ny, x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny, a = g[y0 * nx + x0], b = g[y0 * nx + x1], c = g[y1 * nx + x0], d = g[y1 * nx + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
function paint(w, h, fn){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, o = [0, 0, 0, 1];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4){ o[3] = 1; fn((x + .5) / w, (y + .5) / h, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3] * 255; }
  g.putImageData(im, 0, 0); return c;
}
function crack(g, R, w, h, x, y, len, along, col, lw){
  const pts = [[x, y]]; let a = along ? Math.PI / 2 : 0;
  for (let k = 0; k < len; k += 6){ a += (R() - .5) * .9; a += ((along ? Math.PI / 2 : 0) - a) * .25; x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); }
  g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round';
  for (const dy of [-h, 0, h]){ g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py + dy) : g.moveTo(px, py + dy)); g.stroke(); }
}
const ctex = (canvas, aniso = 8) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// The rider's band of Palafox, 8.8 m across (u 0 = the left edge, where the street goes on into the other lanes;
// u 1 = the right curb) and 24 m along: wheel paths where the lanes run on the hill, oil between them, grit along the
// right curb only, sealed cracks, a utility cut patched across it.
export function palafoxRoad(w = 512, h = 1024){
  const R = rnd(29), big = vnoise(5, 12, R), mid = vnoise(20, 48, R), fine = vnoise(64, 128, R), edge = vnoise(3, 30, R);
  const B = [122, 124, 129];
  const c = paint(w, h, (u, v, p) => {
    let k = (big(u, v) - .5) * 15 + (mid(u, v) - .5) * 9 + (fine(u, v) - .5) * 6;
    for (const wp of [.12, .31, .52, .72]) k += 4.5 * gauss(u - wp, .035);                     // wheel paths of the two lanes
    for (const oil of [.215, .62]) k -= 6 * gauss(u - oil, .022) * (.4 + mid(u + .3, v));       // oil down the middle of each lane
    const gut = sstep(.94, 1, u + (edge(u, v) - .5) * .04); k -= 12 * gut;
    const n = R(); k += n < .06 ? 12 + R() * 16 : n < .12 ? -(10 + R() * 12) : (R() - .5) * 9;
    p[0] = B[0] + k + gut * 5; p[1] = B[1] + k + gut * 2; p[2] = B[2] + k - gut * 4;
  });
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(70,71,76,.5)'; g.fillRect(w * .05, h * .63, w * .6, h * .05);                 // a trench patch across the lanes
  g.strokeStyle = 'rgba(40,40,44,.55)'; g.lineWidth = 2; g.strokeRect(w * .05, h * .63, w * .6, h * .05);
  for (let i = 0; i < 4; i++) crack(g, R, w, h, w * (.1 + R() * .8), h * R(), h * (.15 + R() * .3), true, 'rgba(34,34,38,.8)', 2.5);   // sealed with tar
  for (let i = 0; i < 6; i++) crack(g, R, w, h, w * R(), h * R(), w * (.08 + R() * .2), false, 'rgba(60,60,64,.55)', 1);
  return c;
}
// Stucco (tinted per building): soft trowel marks and stains running down from the sills.
function stucco(w = 64, h = 64){ const R = rnd(7), big = vnoise(4, 4, R), mid = vnoise(16, 16, R); return paint(w, h, (u, v, p) => { const k = 236 + (big(u, v) - .5) * 18 + (mid(u, v) - .5) * 12 + (R() - .5) * 8; p[0] = k; p[1] = k; p[2] = k * .985; }); }
// Spanish barrel tile, courses running down the roof (u across, v down the slope): rounded caps with shadowed pans.
function barrel(w = 64, h = 64){ const R = rnd(13), mid = vnoise(8, 8, R); return paint(w, h, (u, v, p) => { const x = (u * 8) % 1, cap = Math.cos((x - .5) * Math.PI), y = (v * 5) % 1, lap = y < .08 ? .7 : 1; const k = (140 + 110 * cap * cap) * lap * (.9 + mid(u, v) * .2) + (R() - .5) * 10; p[0] = k; p[1] = k * .97; p[2] = k * .95; }); }
// Coquina / rock-faced block (the retaining walls on the hill): courses of rough blocks, pitted, dark joints.
function rockface(w, h, rows, seed, base){
  const R = rnd(seed), mid = vnoise(16, 8, R), fine = vnoise(48, 24, R), cut = []; for (let r = 0; r < rows; r++){ const n = 3 + (R() * 3 | 0), xs = [0]; for (let i = 1; i < n; i++) xs.push(i / n + (R() - .5) * .12); cut.push(xs); }
  return paint(w, h, (u, v, p) => {
    const r = Math.min(rows - 1, v * rows | 0), y = v * rows - r, xs = cut[r]; let dx = 1; for (const x of xs) dx = Math.min(dx, Math.abs(u - x), Math.abs(u - x - 1));
    const joint = Math.min(y, 1 - y) < .07 || dx < .012, bulge = Math.sin(y * Math.PI) * .5 + .5, pit = fine(u, v) < .18 ? -34 : 0;
    const k = joint ? base * .45 : base * (.78 + bulge * .22) + (mid(u, v) - .5) * 34 + pit + (R() - .5) * 14;
    p[0] = k; p[1] = k * .97; p[2] = k * .9;
  });
}
// Brick pavers, running bond (the plazas and the walks downtown): 8 bricks across a tile, 16 courses along it.
function pavers(w = 128, h = 128){
  const R = rnd(19), mid = vnoise(6, 6, R);
  return paint(w, h, (u, v, p) => {
    const Y = v * 16, row = Y | 0, X = u * 8 + (row % 2) * .5, col = Math.floor(X), fx = X - col, fy = Y - row;
    const edge = fx < .07 || fy < .12, tone = [[150, 66, 48], [166, 78, 56], [138, 60, 44], [176, 92, 66]][((col * 7 + row * 3) % 4 + 4) % 4];
    const k = (mid(u, v) - .5) * 20 + (R() - .5) * 12;
    if (edge){ p[0] = 120 + k; p[1] = 112 + k; p[2] = 100 + k; } else { p[0] = tone[0] + k; p[1] = tone[1] + k * .6; p[2] = tone[2] + k * .5; }
  });
}

let TXD = null;
export function dtTextures(){
  if (TXD) return TXD;
  TXD = { road:ctex(palafoxRoad()), pavers:ctex(pavers(), 4) };
  // tinted with 'name#hex' in P(): one material per shape however many colors
  defMat('stucco', new THREE.MeshLambertMaterial({map:ctex(stucco(), 2)}));
  defMat('btile', new THREE.MeshLambertMaterial({map:ctex(barrel(), 2)}));
  const coq = ctex(rockface(128, 64, 4, 23, 214), 2); defMat('coq', new THREE.MeshLambertMaterial({map:coq}));
  TXD.coqMat = new THREE.MeshLambertMaterial({map:coq, color:'#d6c8a4', side:THREE.DoubleSide});   // the same stone on a wall face (no instance tint there)
  defMat('rough', new THREE.MeshLambertMaterial({map:ctex(rockface(128, 128, 3, 31, 220), 2), flatShading:true}));
  defMat('smooth', new THREE.MeshLambertMaterial({map:ctex(stucco(), 2), flatShading:true}));
  // lamps that are lit: signal heads and the globes
  for (const [k, c] of [['sigR', '#ff3a2a'], ['sigY', '#ffb020'], ['sigG', '#3aff8a'], ['globe', '#fff4d8'], ['walkW', '#f4f4ee']]) defMat(k, new THREE.MeshLambertMaterial({color:'#000000', emissive:c}));
  defMat('sigOff', new THREE.MeshLambertMaterial({color:'#1a1c1e'}));
  // Palafox's fronts (palafox.js): cast-iron lace for the galleries (white, tinted per use: 'lace#1e2022' is black),
  // standing-seam metal for awnings and roofs, striped canvas, the posters in the empty shop windows
  const cut = (name, w, h, fn) => defMat(name, new THREE.MeshLambertMaterial({map:tex(w, h, fn, true), alphaTest:.5, side:THREE.DoubleSide}));
  cut('lace', 64, 32, (g, w, h) => {
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.lineWidth = 2;
    for (let x = 0; x <= w; x += 16){ g.fillRect(x - 1, 0, 2, h); g.beginPath(); g.arc(x + 8, h / 2, 5.5, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 8, h / 2, 2, 0, 7); g.fill();
      for (const sy of [-1, 1]){ g.beginPath(); g.moveTo(x + 1, h / 2 + sy * 11); g.quadraticCurveTo(x + 8, h / 2 + sy * 4, x + 15, h / 2 + sy * 11); g.stroke(); } }
  });
  cut('fringe', 64, 16, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 5); for (let x = 0; x < w; x += 8){ g.beginPath(); g.moveTo(x, 4); g.quadraticCurveTo(x + 4, h + 2, x + 8, 4); g.fill(); } });   // the scalloped lace under a gallery's deck
  defMat('seam', new THREE.MeshLambertMaterial({map:tex(32, 16, (g, w, h) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4){ g.fillStyle = '#ffffff'; g.fillRect(x, 0, 1, h); g.fillStyle = '#b4b4b4'; g.fillRect(x + 1, 0, 1, h); } }, true)}));
  for (const [k, a, b] of [['awnBrown', '#f0e8d8', '#5a3a26'], ['awnGreen', '#f0ece0', '#1e5a3a'], ['awnRed', '#f4ece0', '#a8282a']]) defMat(k, new THREE.MeshLambertMaterial({map:tex(32, 8, (g, w, h) => { for (let x = 0; x < w; x += 8){ g.fillStyle = a; g.fillRect(x, 0, 4, h); g.fillStyle = b; g.fillRect(x + 4, 0, 4, h); } }, true)}));
  defMat('posters', new THREE.MeshLambertMaterial({map:tex(128, 64, (g, w, h) => {
    g.fillStyle = '#1a1e22'; g.fillRect(0, 0, w, h); const C = [['#5ab83a', 'LIVE.'], ['#e8383a', 'PLAY.'], ['#f2c21a', 'WORK.'], ['#2a7ae8', 'SHOP.']];
    C.forEach(([c, t], i) => { const x = 4 + i * 31; g.fillStyle = c; g.fillRect(x, 8, 27, 48); g.fillStyle = '#ffffff'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText(t, x + 13.5, 22); g.fillRect(x + 4, 30, 19, 2); g.fillRect(x + 4, 36, 14, 2); g.fillRect(x + 4, 42, 17, 2); });
  })}));
  // the rose window of the brick church: a wheel of colored glass in stone tracery
  defMat('rose', new THREE.MeshLambertMaterial({map:tex(128, 128, (g, w, h) => {
    g.fillStyle = '#d8cfb8'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2;
    for (let i = 0; i < 12; i++){ const a0 = i / 12 * Math.PI * 2, a1 = (i + 1) / 12 * Math.PI * 2; g.fillStyle = ['#2a4a8a', '#8a2a3a', '#2a6a5a', '#c89a2a'][i % 4]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 58, a0 + .04, a1 - .04); g.closePath(); g.fill(); }
    g.fillStyle = '#d8cfb8'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = '#6a2a3a'; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill();
    g.strokeStyle = '#d8cfb8'; g.lineWidth = 4; for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, 11, 0, 7); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 60, 0, 7); g.stroke();
  })}));
  return TXD;
}
