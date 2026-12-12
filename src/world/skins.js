// Procedural textures for houses, debris piles, hazards and poles, made lazily and cached in
// SPECIAL so they work as put() material keys. Tinted kinds take a color:
//   skin('sid', '#e8d9b0') -> lap siding in that color, skin('shg', '#6b4a3a') -> shingles
// Plain kinds: skin('win'), skin('ply'), skin('shut'), skin('rail') ...
// Textures are tiny (16-64 px) and drawn for the 320-500 px CRT render, so keep them bold.
import * as THREE from 'three';
import { SPECIAL, TINT, ctex } from '../render/materials.js';

const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
// Noise that doesn't depend on Math.random, so textures are identical every load.
let ns = 7; const nz = () => (ns = (ns * 16807) % 2147483647) / 2147483647;

// Mipmapped so stripes don't shimmer when they're small on screen.
function soft(t){ t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; }

const DRAW = {
  // lap siding: 8 boards, shadow line under each (grayscale; the material color tints it)
  sid: { w:16, h:32, f(g){ for (let i = 0; i < 8; i++){ R(g, '#ffffff', 0, i * 4, 16, 4); R(g, '#d6d6d6', 0, i * 4 + 3, 16, 1); } R(g, '#e6e6e6', 0, 0, 1, 32); } },
  // board and batten (vertical)
  bnb: { w:32, h:16, f(g){ R(g, '#f4f4f4', 0, 0, 32, 16); for (let x = 0; x < 32; x += 6) R(g, '#c8c8c8', x, 0, 1, 16); } },
  // brick
  brk: { w:32, h:32, f(g){ R(g, '#d8d4cc', 0, 0, 32, 32); for (let y = 0; y < 32; y += 4) for (let x = (y / 4 % 2) * 4 - 4; x < 32; x += 8){ const v = 200 + nz() * 55 | 0; R(g, `rgb(${v},${v * .92 | 0},${v * .88 | 0})`, x, y, 7, 3); } } },
  // asphalt shingles, rows across U (for roof slabs that slope along x)
  shg: { w:32, h:32, f(g){ for (let x = 0; x < 32; x += 4){ const v = 225 + nz() * 30 | 0; R(g, `rgb(${v},${v},${v})`, x, 0, 4, 32); R(g, '#9a9a9a', x + 3, 0, 1, 32); for (let y = (x / 4 % 2) * 3; y < 32; y += 6) R(g, '#b5b5b5', x, y, 3, 1); } } },
  // same, rows across V (for slabs that slope along z)
  shgv: { w:32, h:32, f(g){ for (let y = 0; y < 32; y += 4){ const v = 225 + nz() * 30 | 0; R(g, `rgb(${v},${v},${v})`, 0, y, 32, 4); R(g, '#9a9a9a', 0, y + 3, 32, 1); for (let x = (y / 4 % 2) * 3; x < 32; x += 6) R(g, '#b5b5b5', x, y, 1, 3); } } },
  // 5V crimp metal roof, ribs running down the slope (U slope)
  mtl: { w:32, h:16, f(g){ R(g, '#e8e8e8', 0, 0, 32, 16); for (let y = 0; y < 16; y += 4){ R(g, '#ffffff', 0, y, 32, 1); R(g, '#a8a8a8', 0, y + 1, 32, 1); } } },
  mtlv: { w:16, h:32, f(g){ R(g, '#e8e8e8', 0, 0, 16, 32); for (let x = 0; x < 16; x += 4){ R(g, '#ffffff', x, 0, 1, 32); R(g, '#a8a8a8', x + 1, 0, 1, 32); } } }
};
const PLAIN = {
  // double-hung window, 3-over-1 craftsman sash, white trim, dark glass with a sky glint
  win: { w:16, h:24, f(g){ R(g, '#f2f0e8', 0, 0, 16, 24); R(g, '#1c2530', 2, 2, 12, 20); R(g, '#3d5268', 2, 2, 12, 5); R(g, '#2a3644', 2, 7, 12, 4); R(g, '#f2f0e8', 2, 11, 12, 2); R(g, '#f2f0e8', 6, 2, 1, 9); R(g, '#f2f0e8', 10, 2, 1, 9); R(g, '#4a6a88', 3, 14, 3, 6); } },
  // window with lights on behind it (for night streets)
  winlit: { w:16, h:24, emissive:'#5a4320', f(g){ R(g, '#f2f0e8', 0, 0, 16, 24); R(g, '#e9c27a', 2, 2, 12, 20); R(g, '#f2f0e8', 2, 11, 12, 2); R(g, '#f2f0e8', 6, 2, 1, 9); R(g, '#f2f0e8', 10, 2, 1, 9); R(g, '#c79a52', 2, 13, 12, 2); } },
  // plain plywood over a window, with grain and screw dots
  ply: { w:16, h:16, f(g){ R(g, '#c8a165', 0, 0, 16, 16); for (let y = 1; y < 16; y += 3) R(g, '#b38c52', 0, y, 16, 1); R(g, '#d8b47a', 3, 5, 6, 1); for (const [x, y] of [[1,1],[14,1],[1,14],[14,14],[8,1],[8,14]]) R(g, '#5a4a3a', x, y, 1, 1); } },
  // corrugated aluminum hurricane shutter
  shut: { w:16, h:16, f(g){ for (let x = 0; x < 16; x += 2){ R(g, '#c9ccd2', x, 0, 1, 16); R(g, '#9ca1aa', x + 1, 0, 1, 16); } R(g, '#80858e', 0, 0, 16, 1); R(g, '#80858e', 0, 15, 16, 1); } },
  // porch railing with balusters (alpha cutout)
  rail: { w:32, h:16, alpha:true, f(g){ R(g, '#f2f0e8', 0, 0, 32, 3); R(g, '#f2f0e8', 0, 13, 32, 2); for (let x = 1; x < 32; x += 4) R(g, '#f2f0e8', x, 3, 2, 10); } },
  // lattice skirt under a raised house (alpha cutout)
  lat: { w:16, h:16, alpha:true, f(g){ g.strokeStyle = '#e8e4d8'; g.lineWidth = 1.6; for (let k = -16; k < 32; k += 5){ g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 16, 16); g.stroke(); g.beginPath(); g.moveTo(k + 16, 0); g.lineTo(k, 16); g.stroke(); } } },
  // wood privacy fence panel: dog-ear boards with gaps (alpha cutout)
  fen: { w:32, h:32, alpha:true, f(g){ for (let x = 0; x < 32; x += 4){ const v = 175 + nz() * 50 | 0; R(g, `rgb(${v},${v * .82 | 0},${v * .6 | 0})`, x, 2, 3, 30); R(g, `rgb(${v},${v * .82 | 0},${v * .6 | 0})`, x + 1, 1, 1, 1); } R(g, '#8a6a46', 0, 8, 32, 2); R(g, '#8a6a46', 0, 24, 32, 2); } },
  // white picket fence (alpha cutout)
  // slatted dune fence (thin weathered slats with gaps, held by twisted wire): Gulf Islands sand fence, unlike a yard's board fence
  sandf: { w:64, h:32, alpha:true, f(g){ for (let x = 0; x < 64; x += 4){ const v = 150 + nz() * 60 | 0; R(g, `rgb(${v},${v * .74 | 0},${v * .56 | 0})`, x, nz() * 3 | 0, 2, 32); } for (const y of [5, 16, 27]) R(g, '#4c4a46', 0, y, 64, 1); } },
  // crab trap: coated wire mesh
  trap: { w:32, h:32, alpha:true, f(g){ for (let k = 0; k < 32; k += 6){ R(g, '#27402e', k, 0, 2, 32); R(g, '#27402e', 0, k, 32, 2); } R(g, '#1c2c20', 0, 0, 32, 2); R(g, '#1c2c20', 0, 30, 32, 2); R(g, '#1c2c20', 0, 0, 2, 32); R(g, '#1c2c20', 30, 0, 2, 32); } },
  pick: { w:32, h:16, alpha:true, f(g){ for (let x = 0; x < 32; x += 4){ R(g, '#f2f0e8', x, 3, 2, 13); R(g, '#f2f0e8', x + .5, 2, 1, 1); } R(g, '#e2ded2', 0, 6, 32, 1); R(g, '#e2ded2', 0, 12, 32, 1); } },
  // fan palm frond, the cabbage palms on every Pensacola curb (alpha cutout)
  frond: { w:32, h:32, alpha:true, f(g){ g.translate(16, 31); for (let i = -9; i <= 9; i++){ const a = i * .16; g.strokeStyle = i % 2 ? '#7da33a' : '#93b847'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -6); g.lineTo(Math.sin(a) * 15, -6 - Math.cos(a) * (24 - Math.abs(i) * .5)); g.stroke(); } g.fillStyle = '#b5a060'; g.fillRect(-1, -8, 2, 8); } },
  frondd: { w:32, h:32, alpha:true, f(g){ g.translate(16, 31); for (let i = -9; i <= 9; i++){ const a = i * .17 + (i % 3) * .04; g.strokeStyle = i % 2 ? '#b09a52' : '#c8b064'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -6); g.lineTo(Math.sin(a) * 14, -6 - Math.cos(a) * (22 - Math.abs(i) * .7)); g.stroke(); } g.fillStyle = '#8a7444'; g.fillRect(-1, -8, 2, 8); } },
  // leafy clump for oak limbs and brush (alpha cutout, reads as foliage instead of a gem)
  leaf: { w:32, h:32, alpha:true, f(g){ for (let i = 0; i < 70; i++){ const a = nz() * 6.28, r = Math.sqrt(nz()) * 13; const v = nz(); g.fillStyle = v < .33 ? '#2e5e2a' : v < .66 ? '#3f7a33' : '#22471f'; g.fillRect(16 + Math.cos(a) * r - 1.5, 16 + Math.sin(a) * r - 1, 3, 2); } } },
  // drywall sheet face: paper white with tape seams and a water line
  dry: { w:32, h:32, f(g){ R(g, '#e9e6dc', 0, 0, 32, 32); R(g, '#d4cfc0', 0, 15, 32, 2); for (let i = 0; i < 30; i++) R(g, '#cfc7b0', nz() * 32 | 0, 18 + nz() * 14 | 0, 2, 1); R(g, '#a39a82', 0, 20, 32, 1); } },
  // rolled carpet end
  carp: { w:16, h:16, f(g){ R(g, '#6a7a8a', 0, 0, 16, 16); g.strokeStyle = '#8a9aa8'; for (let r = 7; r > 0; r -= 2){ g.beginPath(); g.arc(8, 8, r, 0, 7); g.stroke(); } } },
  // fridge door: textured white, recessed handle, duct tape X
  fdoor: { w:16, h:32, f(g){ R(g, '#f4f4ee', 0, 0, 16, 32); R(g, '#d8d8d0', 0, 10, 16, 1); R(g, '#9aa0a8', 13, 3, 1, 6); R(g, '#9aa0a8', 13, 13, 1, 10); g.strokeStyle = '#8a8d92'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(1, 12); g.lineTo(15, 30); g.moveTo(15, 12); g.lineTo(1, 30); g.stroke(); } },
  // washer front: porthole door and control strip
  wfront: { w:16, h:16, f(g){ R(g, '#f4f4ee', 0, 0, 16, 16); R(g, '#c4c8cf', 0, 0, 16, 3); R(g, '#3a6a9a', 10, 1, 4, 1); g.fillStyle = '#8a9099'; g.beginPath(); g.arc(8, 9.5, 5, 0, 7); g.fill(); g.fillStyle = '#2c3e52'; g.beginPath(); g.arc(8, 9.5, 3.6, 0, 7); g.fill(); } },
  // tree bark (vertical furrows), for trunks and limbs
  bark: { w:16, h:16, f(g){ R(g, '#5e3c22', 0, 0, 16, 16); for (let i = 0; i < 26; i++) R(g, nz() < .5 ? '#4a2e18' : '#74502e', nz() * 16 | 0, nz() * 16 | 0, 1, 3 + nz() * 5 | 0); } },
  // cobra-head streetlight / transformer gray
  xfmr: { w:16, h:16, f(g){ R(g, '#8a9096', 0, 0, 16, 16); R(g, '#6e747a', 0, 3, 16, 1); R(g, '#6e747a', 0, 12, 16, 1); R(g, '#b0b6bc', 2, 5, 2, 6); } },
  // car glass: dark with a glint
  glass: { w:16, h:8, f(g){ R(g, '#1a222c', 0, 0, 16, 8); R(g, '#4c6278', 2, 1, 5, 2); } },
  // downtown storm boards, spray-painted by the shop owners
  plyopen: { w:64, h:32, f(g){ R(g, '#c8a165', 0, 0, 64, 32); for (let y = 2; y < 32; y += 5) R(g, '#b38c52', 0, y, 64, 1); g.fillStyle = '#1e4ad8'; g.font = 'bold 13px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('OPEN', 32, 15); g.font = 'bold 8px Arial, sans-serif'; g.fillText('WE ARE', 32, 26); } },
  plygo: { w:64, h:32, f(g){ R(g, '#c8a165', 0, 0, 64, 32); for (let y = 2; y < 32; y += 5) R(g, '#b38c52', 0, y, 64, 1); g.fillStyle = '#d81e1e'; g.font = 'bold 9px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('GO AWAY', 32, 13); g.fillText('ISAIAS', 32, 25); } },
  // a shop's hanging sign, face down in the gutter, and a chalkboard sandwich board
  shopsign: { w:64, h:32, f(g){ R(g, '#1e3a5a', 0, 0, 64, 32); R(g, '#e8d8a8', 2, 2, 60, 2); R(g, '#e8d8a8', 2, 28, 60, 2); g.fillStyle = '#f2e8c8'; g.font = 'bold 12px Georgia, serif'; g.textAlign = 'center'; g.fillText('CAFE', 32, 21); } },
  chalk: { w:32, h:48, f(g){ R(g, '#6a4a2a', 0, 0, 32, 48); R(g, '#22282a', 3, 3, 26, 42); g.fillStyle = '#f2f2ea'; g.font = 'bold 6px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('OPEN', 16, 14); g.fillText('COFFEE', 16, 24); R(g, '#e8b8d0', 7, 30, 18, 1); R(g, '#a8e0f0', 9, 36, 14, 1); } },
  // orange spray paint "X" code that crews put on checked houses
  xcode: { w:32, h:32, alpha:true, f(g){ g.strokeStyle = '#ff6a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, 5); g.lineTo(27, 27); g.moveTo(27, 5); g.lineTo(5, 27); g.stroke(); g.fillStyle = '#ff6a1a'; g.font = 'bold 7px monospace'; g.fillText('10/9', 9, 8); g.fillText('0', 3, 19); g.fillText('OK', 21, 19); } }
};

const tex = {};
function texOf(kind){
  if (tex[kind]) return tex[kind];
  const d = DRAW[kind] || PLAIN[kind]; ns = 7 + kind.length * 131;
  const t = ctex(d.w, d.h, g => d.f(g, d.w, d.h)); if (!d.alpha) soft(t);
  return tex[kind] = t;
}
// Material key for a skin. For DRAW kinds pass a '#hex' tint.
function make(kind, color){
  const d = DRAW[kind] || PLAIN[kind], o = {map:texOf(kind)};
  if (color) o.color = color;
  if (d.alpha){ o.alphaTest = .5; o.side = THREE.DoubleSide; }
  if (d.emissive){ o.emissive = new THREE.Color(d.emissive); o.emissiveMap = o.map; }
  return new THREE.MeshLambertMaterial(o);
}
export function skin(kind, color){
  const key = color ? kind + color : kind;
  if (!SPECIAL[key]){
    SPECIAL[key] = make(kind, color);
    if (color){ if (!SPECIAL[kind + '*']) SPECIAL[kind + '*'] = make(kind, null); TINT.set(key, [kind + '*', color]); }
  }
  return key;
}
