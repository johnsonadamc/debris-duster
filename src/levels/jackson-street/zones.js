// What stands along W Jackson St, by stretch: worn shotgun houses and cottages behind chain-link, new infill
// beside vacant lots, block churches and corner stores, then the yards, shops and lots out toward New Warrington.
// Built with the 12th Ave kit (lot frames: road toward local -x, street along z). Real business names from the
// photos are replaced with plain made-up ones.
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, tex, defMat, signMat } from '../12th-avenue/kit.js';
import { quad, texMat } from '../12th-avenue/street.js';
import { C, lotFrame, sign, roof, win, car, fenceRun, STYLE, resLot, shopBlock, lot, poleSign, monument, ZONES as Z12 } from '../12th-avenue/buildings.js';
import { liveOak, sabal, magnolia, pine, cedar, shrub, hedge } from '../12th-avenue/flora.js';
import { palmetto } from '../12th-avenue/blocks-south.js';

const W1 = () => C.E.walk1, mid = (a, b) => (a + b) / 2;
export const F = sd => sd > 0 ? -1 : 1;          // local z per meter forward along the road, in a lot frame
const at = (s, sd, back, face = 0) => lotFrame(s, sd, W1() + back, face);

// ---------- textures ----------
let made = false;
export function jacksonTextures(){
  if (made) return; made = true;
  const R = (() => { let q = 4321; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  // clapboard that has not seen paint in a while: boards, grime under each lap, bare grey wood where it flaked
  defMat('peel', new THREE.MeshLambertMaterial({map:tex(64, 64, (g, w, h) => { g.fillStyle = '#f0ede6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8){ g.fillStyle = 'rgba(60,54,44,.35)'; g.fillRect(0, y + 7, w, 1); g.fillStyle = 'rgba(90,84,70,.12)'; g.fillRect(0, y + 5, w, 2); } for (let i = 0; i < 34; i++){ g.fillStyle = pickC(['rgba(138,128,112,.75)', 'rgba(120,112,100,.6)', 'rgba(170,160,140,.5)'], R); g.fillRect(R() * w | 0, (R() * 8 | 0) * 8 + 1, 3 + R() * 9, 2 + R() * 4); } for (let i = 0; i < 6; i++){ g.fillStyle = 'rgba(70,90,60,.18)'; g.fillRect(R() * w | 0, h - 14 + R() * 6, 6 + R() * 10, 14); } }, true)}));
  // painted concrete block
  defMat('block', new THREE.MeshLambertMaterial({map:tex(64, 64, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,66,58,.16)'; for (let y = 0; y < h; y += 8){ g.fillRect(0, y, w, 1); for (let x = (y / 8 % 2) * 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } for (let i = 0; i < 40; i++){ g.fillStyle = 'rgba(90,84,72,' + (.03 + R() * .07) + ')'; g.fillRect(R() * w | 0, R() * h | 0, 2 + R() * 10, 3 + R() * 14); } }, true)}));
  // corrugated metal going to rust
  defMat('rust', new THREE.MeshLambertMaterial({map:tex(64, 64, (g, w, h) => { g.fillStyle = '#e6e2da'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4){ g.fillStyle = 'rgba(40,40,44,.22)'; g.fillRect(x, 0, 1, h); } for (let i = 0; i < 46; i++){ g.fillStyle = pickC(['rgba(150,82,40,.55)', 'rgba(120,60,30,.45)', 'rgba(170,110,60,.35)'], R); g.fillRect((R() * 16 | 0) * 4, R() * h | 0, 3, 5 + R() * 26); } }, true)}));
  defMat('rollup', new THREE.MeshLambertMaterial({map:tex(32, 64, (g, w, h) => { g.fillStyle = '#e8e8e6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4){ g.fillStyle = 'rgba(30,30,34,.3)'; g.fillRect(0, y + 3, w, 1); } }, true)}));
  // a blue roof tarp: creases, and the wood strips that hold it down
  defMat('tarp', new THREE.MeshLambertMaterial({map:tex(64, 64, (g, w, h) => { g.fillStyle = '#2f6fd6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++){ g.strokeStyle = i % 2 ? 'rgba(160,200,255,.4)' : 'rgba(10,30,90,.35)'; g.beginPath(); g.moveTo(R() * w, 0); g.lineTo(R() * w, h); g.stroke(); } g.fillStyle = '#b89868'; for (const y of [3, 31, 59]) g.fillRect(0, y, w, 2); }, true)}));
  // security bars over a window (alpha cut-out)
  defMat('grille', new THREE.MeshLambertMaterial({map:tex(32, 32, (g, w, h) => { g.fillStyle = '#1c1c1e'; for (let x = 1; x < w; x += 6) g.fillRect(x, 0, 2, h); g.fillRect(0, 2, w, 2); g.fillRect(0, h - 4, w, 2); g.fillRect(0, h / 2 - 1, w, 2); }, true), alphaTest:.5, side:THREE.DoubleSide}));
  // the ocean mural on the corner store at A St
  signMat('jmural', 256, 128, (g, w, h) => { const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f6c66a'); sky.addColorStop(.45, '#f08a5a'); sky.addColorStop(.46, '#2a8ab8'); sky.addColorStop(1, '#134a7a'); g.fillStyle = sky; g.fillRect(0, 0, w, h); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(190, 50, 22, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 5; i++){ g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 70 + i * 12 + Math.sin(x * .06 + i) * 4); g.stroke(); } g.fillStyle = '#1a2a3a'; g.beginPath(); g.moveTo(40, 96); g.quadraticCurveTo(80, 60, 120, 92); g.quadraticCurveTo(96, 100, 104, 116); g.quadraticCurveTo(70, 104, 40, 96); g.fill(); });
  STYLE.shot = () => ({w:rr(4.8, 5.8), d:rr(12, 15), wall:pickA(FADED), mat:'peel', roof:'front', rise:rr(1.6, 2.1), raise:rr(.5, .8), porch:'full', pd:1.8, cols:'post', doorZ:rr(-.8, .8) > 0 ? 1 : -1});
}
const pickC = (a, R) => a[R() * a.length | 0];

// A hand-painted or printed board with one to three lines of text.
export function board(lines, bg = '#c9a46a', fg = '#1a1a1a', font = 'Impact, "Arial Black", sans-serif'){
  return signMat('jb:' + lines.join('|') + bg.replace('#', '_'), 128, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (bg === '#c9a46a'){ g.fillStyle = '#b08a52'; for (let y = 5; y < h; y += 9) g.fillRect(0, y, w, 1); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach((t, i) => { let px = Math.min(34, 88 / n); g.font = `bold ${px}px ${font}`; while (g.measureText(t).width > w - 8 && px > 8){ px -= 2; g.font = `bold ${px}px ${font}`; } g.fillText(t, w / 2, h * (i + .5) / n + 1); }); });
}

// A roadside billboard's face (Adam: witty takedowns of local government; made-up names and offices only, never a real
// politician or candidate). head is the big line, sub the small ones under it, tag a strip along the bottom.
export function bigBoard(head, sub, tag, bg, fg, accent){
  return signMat('jbb:' + head, 512, 224, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, h - 44, w, 44); g.fillRect(0, 0, w, 8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; let px = 60; g.font = `900 ${px}px "Arial Black", Impact, sans-serif`; while (g.measureText(head).width > w - 28 && px > 20){ px -= 2; g.font = `900 ${px}px "Arial Black", Impact, sans-serif`; }
    g.fillText(head, w / 2, 52); sub.forEach((t, i) => { let q = 30; g.font = `bold ${q}px Arial, Helvetica, sans-serif`; while (g.measureText(t).width > w - 28 && q > 12){ q -= 2; g.font = `bold ${q}px Arial, Helvetica, sans-serif`; } g.fillText(t, w / 2, 106 + i * 36); });
    g.fillStyle = bg; g.font = 'bold 22px Arial, Helvetica, sans-serif'; g.fillText(tag, w / 2, h - 21);
  });
}

// ---------- yard life ----------
const FADED = ['#d9d3c2', '#c9c2ae', '#b8c4b4', '#a9b6bd', '#d2c3a8', '#c7b0a2', '#e2ddd0', '#9fb0a4', '#cbb9c4', '#b5a98f', '#8fa7b8', '#d6c58a', '#7fb0a8', '#e6e0d2'];
const ROOFS = ['shing#5a5a5e', 'shing#6a5a50', 'rust#d0c4b4', 'metal#8c9196', 'shing#4a4a4e', 'rust#b8a48c'];
export function boatTrailer(x, z, ry = 0, col = pickA(['#f2f2ee', '#9ab4c8', '#e8dcc0', '#c8d8c0'])){
  const c = Math.cos(ry), s = Math.sin(ry), q = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  let p = q(0, 0); P('box', col, p[0], 1.05, p[1], 1.9, .7, 4.2, 0, ry, 0); P('box', '#3a4a5a', p[0], 1.42, p[1], 1.92, .08, 4.22, 0, ry, 0);
  p = q(0, -2.7); P('gable', col, p[0], .7, p[1], .7, 1.9, 1.3, Math.PI / 2, ry, Math.PI / 2);
  p = q(0, .4); P('box', '#e8e4d8', p[0], 1.65, p[1], 1.2, .5, 1, 0, ry, 0); P('box', 'glass', p[0], 2, p[1] - .45 * 1, 1.1, .4, .06, -.3, ry, 0);
  p = q(0, 2.3); P('box', '#26282c', p[0], 1.2, p[1], .4, .9, .5, 0, ry, 0);
  p = q(0, -.6); P('box', '#6a6e72', p[0], .5, p[1], .12, .12, 6.6, 0, ry, 0); for (const k of [-1, 1]){ const w = q(k * 1.05, .9); P('cyl', '#1a1a1a', w[0], .34, w[1], .34, .22, .34, 0, ry, Math.PI / 2); }
}
export function chicken(x, z, ry = rng() * 6, col = pickA(['#f2efe6', '#8a4a2a', '#2a2a2c', '#c8a070'])){
  P('ico', col, x, .26, z, .14, .16, .2, 0, ry, 0); P('ico', col, x + Math.sin(ry) * .17, .4, z + Math.cos(ry) * .17, .07, .09, .07); P('box', '#c8282a', x + Math.sin(ry) * .18, .5, z + Math.cos(ry) * .18, .03, .06, .08, 0, ry, 0);
  P('cone', col, x - Math.sin(ry) * .2, .36, z - Math.cos(ry) * .2, .07, .2, .07, -.9, ry, 0); for (const k of [-1, 1]) P('cyl', '#d8a82a', x + k * .05, .07, z, .012, .14, .012);
}
export function generator(x, z){ P('box', '#c8282a', x, .42, z, .7, .45, .5); P('box', '#26282c', x, .7, z, .5, .12, .4); for (const k of [-1, 1]) for (const j of [-1, 1]) P('cyl', '#2a2a2c', x + k * .38, .35, z + j * .28, .02, .7, .02); P('box', '#2a2a2c', x, .7, z + .28, .8, .03, .03); P('box', '#2a2a2c', x, .7, z - .28, .8, .03, .03); P('cyl', '#d8281a', x + .6, .22, z, .16, .4, .16); }
function cord(x0, z0, x1, z1){ const n = 4; for (let i = 0; i < n; i++){ const t0 = i / n, t1 = (i + 1) / n, w = k => Math.sin(k * 9) * .3; seg('#e8742a', x0 + (x1 - x0) * t0, .04, z0 + (z1 - z0) * t0 + w(t0), x0 + (x1 - x0) * t1, .04, z0 + (z1 - z0) * t1 + w(t1), .025, .025, 'cyl5'); } }
function tires(x, z){ const n = 2 + (rng() * 3 | 0); for (let i = 0; i < n; i++) P('cyl', '#1c1c1e', x + rr(-.05, .05), .11 + i * .22, z + rr(-.05, .05), .34, .2, .34); if (rng() < .5) P('cyl', '#1c1c1e', x + .7, .34, z + .2, .34, .2, .34, 0, rr(0, 3), Math.PI / 2 - .25); }
export function plySign(x, z, lines, ry = rr(-.3, .3)){ P('box', '#6e5a44', x, .5, z + .5, .08, 1, .08); P('box', '#6e5a44', x, .5, z - .5, .08, 1, .08); P('box', board(lines), x - .05, .95, z, .05, .95, 1.3, 0, ry * 0, rr(-.08, .08)); }
// What ends up in a front yard here. Everything stays behind the sidewalk, so nothing reads as a curb pile.
const YARD = [['STILL NO', 'POWER', 'DAY 12'], ['WE ARE OK', 'NEED ICE'], ['YOU LOOT', 'WE SHOOT'], ['FEMA', 'WHERE', 'ARE YOU'], ['ADJUSTER', 'PLEASE', 'KNOCK'], ['THANK YOU', 'LINEMEN']];
let yardN = 0;
function yardLife(X, o){
  const fx = -X + W1(), r = rng();     // local x of the back of the sidewalk
  if (r < .2) car(fx + rr(2.5, 4), rr(-o.w / 2, o.w / 2), rr(-.5, .5) + (rng() < .5 ? 0 : Math.PI / 2));
  else if (r < .3) boatTrailer(fx + rr(3, 4.5), (rng() < .5 ? -1 : 1) * (o.w / 2 + 2.2), rr(-.2, .2));
  else if (r < .4){ const z = rr(-o.w / 2, o.w / 2); generator(-o.d / 2 - (o.porch ? 3.2 : 1.2), z); cord(-o.d / 2 - (o.porch ? 2.8 : .8), z, -o.d / 2 + .2, z + 1.5); }
  else if (r < .52){ const n = 2 + (rng() * 3 | 0); for (let i = 0; i < n; i++) chicken(fx + rr(1.5, 5), rr(-o.w / 2, o.w / 2)); }
  else if (r < .62) tires(fx + rr(2.5, 4), (rng() < .5 ? -1 : 1) * (o.w / 2 + 1));
  else if (r < .76){ plySign(fx + 1.6, rr(-o.w / 3, o.w / 3), YARD[yardN++ % YARD.length]); }
  if (rng() < .3) P('box', '#c8ccce', -o.d / 4, (o.raise || .5) + 1.4, (rng() < .5 ? -1 : 1) * (o.w / 2 + .25), .6, .4, .5);   // a window unit hanging off the side
}
// One worn house on its lot. Returns the frontage it used.
export function wornLot(s, sd, style = 'cott', opt = {}){
  const brick = style === 'ranch' && rng() < .5;
  const o = {tarp:rng() < .62, board:rng() < .3, rc:pickA(ROOFS), ...(brick ? {} : {mat:'peel', wall:pickA(FADED)}), trim:pickA(['#e8e4da', '#d8d4c8', '#f2f0e8', '#c8c4b8']), ...(opt.o || {})};
  const yard = opt.yard ?? rr(4.5, 8), fence = opt.fence ?? (rng() < .5 ? 'chain' : rng() < .3 ? 'wood' : '');
  const used = resLot(s, sd, style, {yard, fence:fence === 'chain' ? '' : fence, noDrive:opt.noDrive ?? rng() < .35, o});
  const w = used - 4, X = W1() + yard + (o.d || 10) / 2;
  if (fence === 'chain'){ at(s, sd, .5); const g = rr(-w / 4, w / 4); fenceRun('chain', 0, -w / 2, g - .7, 1.2); fenceRun('chain', 0, g + .7, w / 2, 1.2); }
  // a second tarp, bigger than the first, on the roofs that took the worst of it
  lotFrame(s, sd, X); if (!opt.plain) yardLife(X, {w, d:o.d || 10, porch:o.porch ?? true, raise:o.raise});
  return used;
}
const fillW = (a, b, sd, styles, opt = {}) => { let s = a + rr(.5, 2.5); while (s < b - 4){ const st = typeof styles === 'string' ? styles : pickA(styles), half = (st === 'shot' ? 3.4 : st === 'ranch' ? 8 : 5); if (s + half > b - .5) break; s += half; const used = wornLot(s, sd, st, opt); s += Math.max(used - half - (st === 'shot' ? 3.5 : 2), 3.5); } };

// ---------- building pieces ----------
function bldg(s, sd, back, w, d, h, wall, o = {}){ at(s, sd, back + d / 2); shopBlock(-d / 2, 0, w, d, h, wall, o); return -d / 2; }
function shed(s, sd, back, w, d, h, wall, rc, o = {}){ at(s, sd, back + d / 2); P('box', wall, 0, h / 2, 0, d, h, w); roof(o.front ? 'front' : 'side', d, w, h, o.rise || 1.3, rc, wall, .3); for (const z of o.doors || [0]) P('box', 'rollup', -d / 2 - .04, 1.55, z, .06, 3.1, 3.2); if (o.trim) P('box', o.trim, -d / 2 - .03, h - .25, 0, .05, .5, w); return -d / 2; }
function sandLot(s, sd, x0, x1, L, mat = 'sand'){ quad(s, sd * (W1() + x0), sd * (W1() + x1), -L / 2, L / 2, .087, texMat(mat), 7); }
function steeple(x, z, y, h = 5){ P('box', '#f2f0ea', x, y + 1.2, z, 2, 2.4, 2); P('cone4', '#5a5e62', x, y + 2.4 + h / 2, z, 1.2, h, 1.2); P('box', '#f2f0ea', x, y + 2.4 + h + .5, z, .08, 1, .08); P('box', '#f2f0ea', x, y + 2.4 + h + .7, z, .08, .08, .5); }
function church(s, sd, back, w, d, wall, o = {}){
  at(s, sd, back + d / 2); const h = o.h || 4.4;
  P('box', wall, 0, h / 2, 0, d, h, w); roof('front', d, w, h, o.rise || 3, o.rc || 'shing#4a4a4e', wall, .4);
  P('box', '#e8e4da', -d / 2 - .05, 1.3, 0, .08, 2.6, 1.6); P('cyl', '#e8e4da', -d / 2 - .05, h + .9, 0, .55, .06, .55, 0, 0, Math.PI / 2); P('box', '#f2f0ea', -d / 2 - .1, h + .9, 0, .05, .8, .1); P('box', '#f2f0ea', -d / 2 - .1, h + 1.05, 0, .05, .1, .5);
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) win(-d / 2 + 2 + i * (d - 3) / 3, 2, k * w / 2, 0, k, '#e8e4da', .8, 2);
  for (const k of [-1, 1]) win(-d / 2, 2, k * w * .3, -1, 0, '#e8e4da', .8, 2);
  if (o.steeple) steeple(-d / 2 + 1.4, 0, h + (o.rise || 3) - .6);
  if (o.sign) monument(-d / 2 - back + 1.6, w / 2 + 1, o.sign);
  for (let k = 0; k < 3; k++) P('box', '#a7a398', -d / 2 - .4 - k * .3, .3 - k * .1, 0, .32, .2, 2.4);
}
function canopy(s, sd, back, band, stripe, o = {}){
  at(s, sd, back); const gone = o.gone;
  for (const z of [-4, 4]) for (const x of [-2.5, 2.5]) P('box', o.col || '#e8e8e8', x, 2.5, z, .35, 5, .35);
  if (!gone){ P('box', '#f4f4f2', 0, 5.25, 0, 9, .55, 13); P('box', band, -4.55, 5.25, 0, .06, .7, 13); P('box', band, 0, 5.25, 6.55, 9, .7, .06); P('box', band, 0, 5.25, -6.55, 9, .7, .06); if (stripe) P('box', stripe, -4.58, 4.95, 0, .06, .12, 13); }
  else { P('box', '#8f9396', 0, 5, 0, 5.4, .16, .2); P('box', '#8f9396', 0, 5, 4, .2, .16, 5.2); P('box', band, 3, 1.2, 8, 3, .06, 5, .2, .5, 1.2); }
  for (const z of [-4, 4]){ P('box', '#d8d8d4', 0, .9, z, .8, 1.8, 1.2); P('box', band, 0, 1.6, z, .82, .4, 1.22); P('box', '#bdb9ae', 0, .12, z, 1.4, .24, 2.6); }
}
function unitRow(s, sd, back, L, col, door){ at(s, sd, back + 3); P('box', 'rust' + col, 0, 1.4, 0, 6, 2.8, L); P('box', 'metal#b8bcbe', 0, 2.86, 0, 6.3, .12, L + .3, 0, 0, .04); for (let z = -L / 2 + 1.6; z < L / 2 - 1; z += 3) P('box', 'rollup' + door, -3.04, 1.2, z, .06, 2.3, 2.5); }
function headstones(a, b, sd, x0, x1){ for (let s = a; s < b; s += rr(1.6, 2.6)) for (let x = x0; x < x1; x += rr(2.4, 3.4)){ if (rng() < .3) continue; fr(s + rr(-.4, .4), sd * (W1() + x), 0, rr(-.1, .1)); const r = rng(), c = pickA(['#c8c4b8', '#b8b4a8', '#d8d4cc', '#9a968c']); if (r < .5){ P('box', c, 0, .4, 0, .7, .8, .16, rr(-.12, .12)); P('cyl', c, 0, .8, 0, .35, .16, .35, Math.PI / 2 + rr(-.1, .1)); } else if (r < .75) P('box', c, 0, .22, 0, .9, .44, .5); else { P('box', c, 0, .2, 0, .7, .4, .7); P('taper', c, 0, 1.2, 0, .2, 1.7, .2); } } }
const lawnTrees = (a, b, sd, n, deep = [4, 12]) => { for (let i = 0; i < n; i++){ const s = a + (b - a) * (i + .5) / n + rr(-2, 2), r = rng(); if (r < .5) liveOak(s, sd * (W1() + rr(deep[0], deep[1])), rr(.9, 1.3), rr(.2, .7), C.dmg); else if (r < .75) sabal(s, sd * (W1() + rr(deep[0], deep[1])), C.dmg); else magnolia(s, sd * (W1() + rr(deep[0], deep[1]))); } };
const brush = (a, b, sd, o = {}) => { for (let s = a + .5; s < b - .5; s += rr(3, 5.5)){ const x = sd * rr(W1() + (o.near ?? .8), W1() + (o.deep ?? 14)), r = rng(); if (r < .22) sabal(s, x, C.dmg); else if (r < .5) palmetto(s, x); else if (r < .62 && !o.low) cedar(s, x, rr(1.2, 2.2)); else { fr(s, x); shrub(0, 0, 0, rr(.8, 1.7)); } } if (!o.low) for (let s = a + 3; s < b - 2; s += rr(13, 19)) (rng() < .7 ? liveOak(s, sd * (W1() + rr(5, 13)), rr(.9, 1.3), rr(.2, .8), C.dmg) : pine(s, sd * (W1() + rr(4, 14)))); };
const slab = (s, sd, L, back = 3) => { at(s, sd, back + 4); P('box', '#b9b5aa', 0, .1, 0, 8, .14, Math.min(L, 12)); for (let i = 0; i < 4; i++) P('box', '#8a9a5a', rr(-3.5, 3.5), .19, rr(-L / 3, L / 3), rr(.2, .5), .04, rr(.8, 2.4), 0, rng() * 3, 0); };
const banditSign = (s, sd, lines, bg = '#f2e23a') => { fr(s, sd * (W1() - .9), 0, sd > 0 ? 0 : Math.PI); P('cyl', '#b8bcc0', 0, .5, .25, .012, 1, .012); P('cyl', '#b8bcc0', 0, .5, -.25, .012, 1, .012); P('box', board(lines, bg, '#111111', 'Arial, Helvetica, sans-serif'), 0, .95, 0, .03, .5, .7, 0, F(sd) * .5, 0); };

// ---------- zones ----------
export const ZONES = {
  // generic stretches
  shotgun: (a, b, sd) => fillW(a, b, sd, ['shot', 'shot', 'cott', 'bung']),
  worn: (a, b, sd) => fillW(a, b, sd, ['cott', 'cott', 'bung', 'ranch', 'shot']),
  wornOaks: (a, b, sd) => { fillW(a, b, sd, ['cott', 'bung', 'ranch'], {yard:rr(7, 10)}); for (let s = a + 4; s < b - 2; s += rr(11, 17)) liveOak(s, sd * (W1() + rr(1.5, 4)), rr(1.2, 1.6), rr(.7, 1), C.dmg); },
  picket: (a, b, sd) => fillW(a, b, sd, ['cott', 'bung'], {fence:'picket', o:{tarp:rng() < .4}}),
  picketOak: (a, b, sd) => { liveOak(a + 5, sd * (W1() + 5), 1.5, .8, C.dmg); sabal(a + 9, sd * (W1() + 3), C.dmg); fillW(a + 11, b, sd, ['cott', 'bung'], {fence:'picket'}); },
  ranches: (a, b, sd) => fillW(a, b, sd, 'ranch', {yard:rr(8, 12)}),
  // new infill: the crisp white houses going up between the old ones (they came through the storm fine)
  infill: (a, b, sd) => { let s = a + 6; while (s < b - 6){ resLot(s, sd, 'bb', {yard:5, fence:'', o:{tarp:false, board:false, wall:pickA(['#f4f4f0', '#e2e4e2', '#eef0ec']), rc:'metal#8a9096'}}); s += rr(10.5, 12); } },
  infillCott: (a, b, sd) => { let s = a + 6; while (s < b - 6){ resLot(s, sd, 'cott', {yard:6, fence:'', o:{tarp:false, board:false, wall:pickA(['#f1ecd8', '#f4f2ec', '#a9b9a0']), mat:'siding', porch:'part', rc:'metal#6a7076'}}); at(s, sd, 1.5); P('box', '#f2f2ee', 0, .6, 3.4, .06, .5, .7); P('box', board(['FOR', 'SALE'], '#c8282a', '#ffffff', 'Arial, sans-serif'), -.04, .6, 3.4, .03, .46, .66); s += rr(11, 13); } },
  thicket: (a, b, sd) => brush(a, b, sd),
  overgrown: (a, b, sd) => { brush(a, b, sd, {deep:11}); if (b - a > 12){ const s = mid(a, b); at(s, sd, 13); P('box', 'peel#b8b2a2', 0, 1.9, 0, 9, 3, 7); roof('side', 9, 7, 3.4, 1.8, 'rust#b8a48c', 'peel#b8b2a2', .4, 1); for (const z of [-2, 2]) win(-4.5, 2, z, -1, 0, '#c8c4b8', .9, 1.3, 1); } },
  vacantOak: (a, b, sd) => { liveOak(mid(a, b), sd * (W1() + rr(7, 10)), 1.6, .6, C.dmg); if (b - a > 14) slab(mid(a, b) + 6, sd, 9); for (let s = a + 2; s < b - 1; s += rr(4, 7)){ fr(s, sd * (W1() + rr(1, 14))); shrub(0, 0, 0, rr(.3, .6)); } banditSign(a + 3, sd, ['WE BUY', 'HOUSES', 'CASH']); },
  palmlot: (a, b, sd) => { for (let s = a + 2; s < b - 1; s += rr(3, 5)) (rng() < .6 ? sabal(s, sd * (W1() + rr(2, 12)), C.dmg) : palmetto(s, sd * (W1() + rr(1, 10)))); at(mid(a, b), sd, -2.4); car(0, -3, 0); if (b - a > 14) car(0, 3.2, 0); },
  slabLot: (a, b, sd) => { slab(a + 9, sd, 12, 4); brush(a + 18, b, sd, {low:true, deep:16}); banditSign(a + 4, sd, ['CASH FOR', 'YOUR LOT']); at(a + 9, sd, 9); tires(-2, 3); P('box', '#e8e4da', 1, .3, -2, 1.9, .3, 1.4, 0, .4, 0); },
  dirtlot: (a, b, sd) => { const L = b - a - 3; sandLot(mid(a, b), sd, .4, 22, L); at(mid(a, b), sd, 10); for (let z = -L / 2 + 3; z < L / 2 - 2; z += rr(4, 7)) if (rng() < .6) car(rr(-5, 5), z, rr(0, 3)); },
  // ---- A to Pace ----
  store: (a, b, sd) => {   // the block corner store at A St: ocean mural down the side, bars on everything
    const s = a + 9, x0 = bldg(s, sd, 1.2, 12, 10, 3.6, 'block#f0ece2', {glass:false, cap:'#26282c'});
    P('box', '#26282c', x0 - .03, 2.9, 0, .05, .9, 12); P('box', sign('CORNER STORE', '#26282c', '#f2f2ee'), x0 - .07, 2.9, 0, .05, .7, 6);
    for (const z of [-3.5, 3.5]){ P('box', 'glass', x0 - .04, 1.5, z, .05, 1.5, 2.2); P('box', 'grille', x0 - .1, 1.5, z, .04, 1.6, 2.3); } P('box', '#3a3a3a', x0 - .05, 1.1, 0, .06, 2.2, 1.1); P('box', 'grille', x0 - .11, 1.1, 0, .04, 2.2, 1.2);
    P('box', 'jmural', 0, 1.9, -F(sd) * 6.03, 9, 2.9, .05); P('box', sign('700', '#f0ece2', '#26282c'), x0 - .06, 3.25, 4.6, .04, .4, 1.1);
    P('box', '#e8e8ea', x0 - .5, .9, 5.2, .7, 1.8, .9); P('box', sign('ICE', '#2a64c8', '#ffffff'), x0 - .87, 1.3, 5.2, .03, .5, .8);
  },
  oldshot: (a, b, sd) => { wornLot(a + 6, sd, 'shot', {o:{wall:'#c8b48c', rc:'rust#d0c4b4', tarp:true}, fence:'chain'}); sabal(a + 11, sd * (W1() + 3), C.dmg); if (b - a > 18) wornLot(a + 16, sd, 'cott'); },
  churchLawn: (a, b, sd) => {   // big empty lawn with parking timbers, a red shipping container, the brick church with its steeple behind
    const s = mid(a, b); church(s, sd, 20, 11, 20, 'brk#9a4a3a', {steeple:true, rise:3.4});
    at(s, sd, 2); for (let z = -(b - a) / 2 + 2; z < (b - a) / 2 - 2; z += 4) P('box', '#6e5a44', 0, .14, z, .2, .2, 3.4);
    at(a + 5, sd, 12); P('box', 'rust#b0392a', 0, 1.3, 0, 2.4, 2.6, 6); banditSign(b - 4, sd, ['WE BUY', 'HOUSES', 'CASH']);
  },
  picketMix: (a, b, sd) => { let s = a + 6; resLot(s, sd, 'cott', {fence:'picket', o:{wall:'#f4f2ec', mat:'siding', tarp:false, rc:'metal#6a7076'}}); s += 11; wornLot(s, sd, 'cott', {fence:'picket', o:{wall:'#a8d8c0'}}); if (b - s > 22){ ZONES.vacantOak(s + 7, b - 11, sd); wornLot(b - 6, sd, 'bung', {fence:'picket', o:{wall:'#6f9cc8'}}); } },
  overgrownHouse: (a, b, sd) => { wornLot(a + 6, sd, 'cott', {fence:'picket', o:{mat:'siding', wall:'#e2ddd0'}}); liveOak(a + 13, sd * (W1() + 4), 1.3, .8, C.dmg); at(a + 16, sd, 9); P('box', 'rust#b0392a', 0, 1.3, 0, 2.4, 2.6, 6); ZONES.overgrown(a + 20, b, sd); },
  brick2: (a, b, sd) => {   // two-story red-brick commercial building: outside steel stair, roll-up doors, cracked slab beside it
    const s = a + 10, x0 = bldg(s, sd, 1.6, 14, 11, 7, 'brk#8a4636', {glass:false, upper:2, cap:'#7a3a2c'});
    for (const z of [-4, 0]) P('box', 'rollup#b8bcc0', x0 - .04, 1.5, z, .06, 3, 3); P('box', '#3a3a3a', x0 - .05, 1.1, 4.8, .06, 2.2, 1); P('box', 'grille', x0 - .1, 5, 4.8, .04, 1.4, 1.2);
    const zs = F(sd) * 7.6; for (let k = 0; k < 9; k++) P('box', '#3a3d42', x0 + 1 + k * .75, .35 + k * .4, zs, .75, .06, 1); P('box', '#3a3d42', x0 + 8, 3.7, zs, 1.6, .08, 1.2); for (const x of [x0 + 1, x0 + 7.4]) P('box', '#3a3d42', x, 1.9, zs + F(sd) * .5, .08, 3.8, .08);
    if (b - a > 24) slab(a + 22, sd, 10, 2);
  },
  shotgunBrick: (a, b, sd) => { wornLot(a + 5, sd, 'shot', {o:{wall:'#f2f0ea', pier:'#8a4a3a', tarp:true}, fence:''}); at(a + 5, sd, .5); fenceRun('iron', 0, -3, 3, 1); wornLot(a + 13, sd, 'cott', {o:{wall:'#6f9cc8'}}); sabal(a + 9, sd * (W1() + 2.5), C.dmg); if (b - a > 26) fillW(a + 19, b, sd, ['shot', 'cott']); },
  fourplex: (a, b, sd) => { const s = a + 9, x0 = bldg(s, sd, 5, 14, 9, 6.4, 'brk#9a5844', {glass:false, upper:2, cap:'#8a4a3a'}); for (const z of [-4.5, -1.5, 1.5, 4.5]){ win(x0, 1.7, z, -1, 0, '#e8e4da'); } for (const z of [-3, 3]) P('box', '#4a2a22', x0 - .05, 1.05, z, .06, 2.1, .9); P('box', '#2a64c8', x0 + 4.5, 6.75, 2, 7, .08, 6); if (b - a > 22) wornLot(b - 6, sd, 'cott', {o:{mat:'', wall:'#d8d0bc'}}); },
  church1: (a, b, sd) => { church(a + 9, sd, 5, 9, 15, 'brk#94483a', {sign:'SPRING HILL BAPTIST'}); at(a + 9, sd, 2.5); P('van', '#f2f2ee', 0, 0, F(sd) * 8, 1, 1, 1, 0, 0, 0); liveOak(a + 19, sd * (W1() + 3), 1.4, .9, C.dmg); },
  derelict: (a, b, sd) => {   // the gutted grey block building at F St and its old slab
    const s = a + 9, x0 = bldg(s, sd, 2, 13, 9, 3.8, 'block#9a968c', {glass:false, cap:'#8a867c'});
    for (const z of [-4, 0, 4]) P('box', z ? 'ply' + (z > 0 ? 2 : 1) : '#16181a', x0 - .04, 1.5, z, .06, 1.9, 2.2); P('box', '#8a867c', x0 + 3, 4.2, -2, 5, .1, 4, .5, .3, 0);
    for (let i = 0; i < 5; i++){ fr(s + rr(-6, 6), sd * (W1() + rr(.6, 2))); shrub(0, 0, 0, rr(.3, .7)); } if (b - a > 22) slab(a + 22, sd, 9, 2);
  },
  whitebrick: (a, b, sd) => { const s = a + 9, x0 = bldg(s, sd, 1.4, 14, 9, 4, 'brk#f0ece4', {glass:false, cap:'#f0ece4'}); for (const z of [-4.5, -1.5, 1.5, 4.5]) win(x0, 1.7, z, -1, 0, '#2a5a9a', 1.5, 1.6); P('box', '#2a5a9a', x0 - .05, 1.1, 0, .06, 2.2, 1); P('box', sign('W.J. HENDERSON', '#f0ece4', '#2a5a9a', 'bold 18px Georgia, serif'), x0 - .06, 3.4, 0, .04, .5, 5); },
  tudor: (a, b, sd) => { resLot(a + 8, sd, 'cott', {yard:7, o:{wall:'brk#8a4a3a', mat:'', roof:'front', rise:3.2, tarp:true, carport:true}}); at(a + 8, sd, 1.4); hedge(0, -5, 5, 1, .8); },
  bungVine: (a, b, sd) => { wornLot(a + 7, sd, 'bung', {o:{wall:'#e6dfc4'}}); at(a + 7, sd, 5.4); for (let i = 0; i < 5; i++) P('blob', '#3c5a2c', rr(-.3, .3), rr(1, 3), rr(-4, 4), rr(.6, 1.1), rr(.7, 1.3), rr(.6, 1.1)); if (b - a > 20) resLot(a + 18, sd, 'cott', {fence:'', o:{tarp:false, board:false, mat:'siding', wall:'#a9b9a0'}}); },
  infillSale: (a, b, sd) => { ZONES.infillCott(a, a + 13, sd); if (b - a > 20) wornLot(a + 19, sd, 'cott', {o:{mat:'', wall:'brk#9a5a44'}}); },
  construction: (a, b, sd) => {   // a house going up under a huge live oak: red sheathing, bare rafters, a portable toilet
    const s = a + 9; at(s, sd, 6 + 5); P('box', '#a7a398', 0, .2, 0, 10.4, .4, 9.4); P('box', '#b0483a', 0, 1.9, 0, 10, 3, 9); for (let z = -4; z <= 4; z += 1.6) for (const k of [-1, 1]) P('box', '#d8c39a', k * 2.6, 4.4, z, 5.6, .08, .12, 0, 0, -k * .5); for (const z of [-2.5, 2.5]) P('box', '#16181a', -5.03, 2, z, .05, 1.3, 1);
    at(s, sd, 2.4); P('box', '#3a7ab8', 0, 1.1, F(sd) * 7, 1.1, 2.2, 1.1); P('box', '#e8e8ea', 0, 2.25, F(sd) * 7, 1.2, .1, 1.2); for (let i = 0; i < 3; i++) P('box', '#d8c39a', 1.5, .12 + i * .12, -F(sd) * 5, 1.2, .1, 3.6);
    liveOak(a + 20, sd * (W1() + 3.5), 1.7, 1, C.dmg); if (b - a > 28) sabal(a + 26, sd * (W1() + 3), C.dmg);
  },
  ranchSide: (a, b, sd) => { resLot(a + 9, sd, 'ranch', {yard:6, o:{wall:'#cbb994', mat:'peel', tarp:true}}); liveOak(b - 4, sd * (W1() + 6), 1.4, .6, C.dmg); },
  shotgunJunk: (a, b, sd) => {   // small cottages behind chain-link, a couch on the porch-side lawn, a food trailer up on blocks
    wornLot(a + 5, sd, 'shot', {fence:'chain'}); wornLot(a + 13, sd, 'cott', {fence:'chain'});
    at(a + 20, sd, 4); P('box', '#e8e4d8', 0, 1.5, 0, 2.2, 2.2, 4.4); P('box', '#c8282a', -1.12, 1.6, 0, .04, .5, 4.4); P('box', '#26282c', -1.13, 1.7, -.6, .04, .9, 1.8); P('box', '#8f9396', -1.6, 2.3, -.6, 1, .06, 2, 0, 0, .3); for (const z of [-1.5, 1.5]) P('box', '#9a968c', 0, .2, z, 1.8, .4, .4);
    at(a + 9, sd, 3); P('box', '#7a5a4a', 0, .35, 0, .9, .5, 2); P('box', '#7a5a4a', .4, .75, 0, .25, .5, 2);
    if (b - a > 30) fillW(a + 25, b, sd, ['shot', 'cott']);
  },
  galleryOne: (a, b, sd) => { resLot(a + 8, sd, 'gal', {yard:5, o:{tarp:false, wall:'#f4f4f0'}}); sabal(a + 15, sd * (W1() + 2), C.dmg); if (b - a > 22){ const s = a + 21; wornLot(s, sd, 'cott', {fence:'chain', o:{wall:'#e8d070'}}); at(s, sd, 2); for (const z of [-3, 3]) P('box', '#c8282a', 0, .12, z, 2.4, .12, .16); P('box', '#f2f2ee', 0, 2.5, 4.4, .05, 5, .05); P('box', '#c8282a', -.05, 4.5, 4.9, .03, .7, 1); } },
  abandoned: (a, b, sd) => {   // overgrown lot with the house nobody came back to: roof caved at one end, every window boarded
    brush(a, b, sd, {deep:8, near:.6}); const s = mid(a, b); at(s, sd, 12); P('box', 'peel#a8a294', 0, 2, 0, 9, 3, 8); roof('front', 9, 8, 3.5, 2.2, 'shing#4a4a4e', 'peel#a8a294', .4, 1);
    P('box', '#2a2a2c', 1, 5, -2, 3.4, .1, 2.6, .5, 0, 0); for (const z of [-2.4, 2.4]) win(-4.5, 2.1, z, -1, 0, '#b8b4a8', .9, 1.3, z > 0 ? 3 : 0); P('box', 'ply2', -4.55, 1.5, 0, .06, 2.1, 1); P('box', board(['NO', 'TRESPASSING'], '#f2f2ee', '#c8282a', 'Arial, sans-serif'), -4.6, 2.3, 0, .03, .45, .7);
    for (let i = 0; i < 6; i++) P('blob', '#3c5a2c', -4.6 + rr(-.2, .6), rr(.8, 3.4), rr(-4, 4), rr(.6, 1.2), rr(.8, 1.5), rr(.6, 1.2));
  },
  ballfield: (a, b, sd) => { Z12.ballfield(a, b, sd); for (let s = a + 4; s < b - 2; s += rr(8, 12)) sabal(s, sd * (W1() + 2.6), C.dmg); },
  church2: (a, b, sd) => {   // the long brick church with a cupola, its lot, the curved brick sign
    const s = mid(a, b), w = Math.min(26, b - a - 8); lot(s - F(sd) * (w / 2 + 6) * 0, sd, W1() + .6, W1() + 9, b - a - 4, .25);
    at(s, sd, 10 + 7); P('box', 'brk#94483a', 0, 2.6, 0, 14, 5.2, w); roof('side', 14, w, 5.2, 2.6, 'shing#4a4a4e', 'brk#94483a', .4); P('box', '#f2f0ea', 0, 8.6, 0, 1.8, 1.6, 1.8); P('cone4', '#5a6a62', 0, 10.4, 0, 1.3, 2, 1.3);
    for (let z = -w / 2 + 2; z < w / 2; z += 3.2) win(-7, 2.2, z, -1, 0, '#e8e4da', 1, 2.2); P('box', '#e8e4da', -7.6, 2, 0, 1.2, 4, 4.6); P('box', '#4a2a22', -8.22, 1.2, 0, .06, 2.4, 1.8);
    at(s, sd, 1.6); P('box', 'brk#8a4e3e', 0, .7, F(sd) * (w / 2 + 3), .7, 1.4, 4.2); P('box', sign('FIRST MISSIONARY BAPTIST', '#ece6d6', '#2a3a5a', 'bold 15px Georgia, serif'), -.37, .85, F(sd) * (w / 2 + 3), .03, .6, 3.8);
  },
  awning: (a, b, sd) => { magnolia(a + 3, sd * (W1() + 4)); let s = a + 8; while (s < b - 5){ const u = wornLot(s, sd, 'cott', {fence:'chain', yard:7, o:{wall:'#f2f0ea', mat:'peel'}}); at(s, sd, 7 - .5); for (const z of [-2, 2]) P('box', 'awn', 0, 2.5, z, .9, .08, 1.5, 0, 0, .6); s += u + 1; } },
  victWall: (a, b, sd) => { const s = a + 9; resLot(s, sd, 'vict', {yard:7, fence:'', o:{tarp:true}}); at(s, sd, .6); P('box', 'stone#c8c2b4', 0, .4, 0, .35, .8, 16); for (let z = -8; z <= 8; z += 4){ P('box', 'stone#c8c2b4', 0, .55, z, .5, 1.1, .5); P('sph', '#d8d2c4', 0, 1.3, z, .24, .24, .24); } liveOak(b - 6, sd * (W1() + 5), 1.9, 1, C.dmg); },
  cemetery: (a, b, sd) => { const L = b - a; at(mid(a, b), sd, .7); fenceRun('chain', 0, -L / 2 + .5, L / 2 - .5, 1.3); headstones(a + 2, b - 2, sd, 2.4, 26); for (let s = a + 5; s < b - 3; s += rr(9, 14)) (rng() < .6 ? liveOak(s, sd * (W1() + rr(6, 20)), rr(1.2, 1.6), .4, C.dmg) : sabal(s, sd * (W1() + rr(4, 18)), C.dmg)); },
  warehouse: (a, b, sd) => { const s = mid(a, b), w = Math.min(18, b - a - 3); shed(s, sd, 6, w, 14, 5.4, 'metal#e8e8e6', 'metal#b8bcbe', {doors:[-w / 5]}); sandLot(s, sd, .4, 6, w, 'lot'); },
  paceLot: (a, b, sd) => { const s = mid(a, b), w = Math.min(26, b - a - 3); lot(s, sd, W1() + .6, W1() + 15, w, .35); shed(s, sd, 16, w - 4, 10, 4.4, 'metal#e8e6e0', 'metal#a8282a', {trim:'#a8282a', doors:[]}); P('box', 'glass', -5.05, 1.5, 0, .06, 2.2, 8); P('box', sign('PAWN  LOANS  TOOLS', '#a8282a', '#f2e23a'), -5.08, 3.6, 0, .05, .8, 9); },
  // ---- Pace to W St ----
  newbb: (a, b, sd) => {   // the board-and-batten building going up at Pace under teal roof wrap, then the new white cottages
    const s = a + 8; at(s, sd, 4 + 6); P('box', '#f0ecd4', 0, 2, 0, 12, 3.6, 9); for (let z = -4.2; z <= 4.2; z += .7) P('box', '#d8d2b8', -6.03, 2, z, .05, 3.6, .08); roof('side', 12, 9, 3.8, 2.4, '#3ab8b0', '#f0ecd4', .4); P('box', '#9a968c', 0, .2, 0, 12.3, .4, 9.3);
    if (b - a > 20) ZONES.infillCott(a + 15, b, sd);
  },
  stucchurch: (a, b, sd) => { church(a + 12, sd, 9, 11, 16, '#d8c8a4', {h:4.6, rise:2.6, sign:'LIFE FELLOWSHIP'}); at(a + 12, sd, 1.4); P('box', 'brk#8a4e3e', 0, .6, F(sd) * 9, .5, 1.2, .5); },
  bigoakLot: (a, b, sd) => { liveOak(a + 5, sd * (W1() + 3), 2, 1, C.dmg); at(a + 5, sd, .8); for (let z = -6; z < 6; z += 2){ P('box', '#ff7a1a', 0, .6, z, .04, 1.1, 1.96); P('cyl', '#6e6e70', 0, .6, z - 1, .03, 1.2, .03); } if (b - a > 16) wornLot(b - 6, sd, 'bung', {o:{mat:'', wall:'#d8ccb0'}}); },
  school: (a, b, sd) => Z12.school(a, b, sd),
  habitat: (a, b, sd) => { const s = a + 8; at(s, sd, 6 + 5); P('box', '#f2f2f0', 0, 1.9, 0, 10, 3.4, 8); roof('front', 10, 8, 3.6, 2.2, '#3a3a3e', '#f2f2f0', .4); for (const z of [-2.4, 2.4]) P('box', '#16181a', -5.03, 2, z, .05, 1.3, 1); P('box', sign('HOME WRAP', '#f2f2f0', '#3a6ab8'), -5.04, 3, 0, .03, .4, 3);
    at(s, sd, 2.5); P('box', '#3a6a4a', 0, .8, F(sd) * 7, 2.2, 1.6, 4.4); P('box', sign('BUILDING HOMES', '#2a5a9a', '#ffffff'), -.2, 1.6, -F(sd) * 5.5, .05, .8, 2.2); if (b - a > 18) brush(a + 16, b, sd); },
  church3: (a, b, sd) => { const s = a + 9; bldg(s, sd, 6, 12, 14, 7.4, 'brk#94402e', {glass:false, upper:2, cap:'#e6dccc'}); at(s, sd, 6); P('box', '#e6dccc', 0, 2, 0, 1, 4, 3.4); P('box', '#4a2a22', -.52, 1.2, 0, .05, 2.4, 1.6); P('box', '#f2f0ea', 0, 8.6, 0, .1, 1.4, .1); P('box', '#f2f0ea', 0, 8.9, 0, .1, .1, .8);
    if (b - a > 22){ at(a + 22, sd, 4); fenceRun('chain', -2.5, -4, 4, 1.1); for (let z = -3; z <= 3; z += 2){ P('box', '#6e5a44', 0, .2, z, 3, .4, 1.2); P('blob', '#55703a', 0, .5, z, 1.2, .3, .5); } } },
  carlot: (a, b, sd) => { const L = b - a - 3, s = mid(a, b); sandLot(s, sd, .4, 20, L); at(s, sd, 4); for (let z = -L / 2 + 2; z < L / 2 - 1.5; z += 2.9) if (rng() < .8) car(0, z, Math.PI / 2 + rr(-.1, .1)); bldg(s, sd, 14, 8, 6, 3.4, 'brk#8a4a3a', {signs:['USED CARS'], signBg:'#f2e23a', signFg:'#111111'}); at(a + 3, sd, 1); poleSign(0, 0, 'BUY HERE PAY HERE', '#c8282a', '#ffffff'); },
  // ---- W St to Wiggins (squeezed hard: one thing per stretch) ----
  gas: (a, b, sd) => Z12.gas(a, b, sd),
  ranchMag: (a, b, sd) => { magnolia(a + 3, sd * (W1() + 4)); fillW(a + 6, b, sd, 'ranch', {fence:'wood'}); },
  corridor: (a, b, sd) => {   // the power-line easement: open grass, tall steel poles with yellow guy guards
    const s = mid(a, b); for (const d of [-4, 5]){ fr(s + d, sd * (W1() + 9 + d)); P('taper', '#8f9396', 0, 11, 0, .45, 22, .45); for (const y of [17, 19, 21]){ P('box', '#8f9396', 0, y, 0, 3.4, .12, .12); for (const k of [-1, 1]) P('cyl', '#5a6a70', k * 1.6, y - .4, 0, .08, .8, .08); } seg('#8f9396', 0, 12, 0, 3.2, 0, 2, .03); P('cyl', '#f2c21a', 2.9, 1.1, 1.8, .05, 2.3, .05, .16, 0, -.26); }
    if (sd < 0){ at(s, sd, 14); P('box', '#f2f2ee', 0, 1.6, 0, 2.5, 2.7, 7.5); P('box', '#8a6a4a', -1.27, 1.6, 0, .04, .5, 7.5); P('box', 'glass', -1.27, 2.2, -1, .04, .7, 1.6); for (const z of [-2.4, 2.4]) P('cyl', '#1a1a1a', -1.1, .38, z, .38, .25, .38, 0, 0, Math.PI / 2); }
  },
  chapel: (a, b, sd) => { church(mid(a, b), sd, 6, 7, 11, 'brk#9a4a3a', {h:3.6, rise:2.6}); liveOak(a + 3, sd * (W1() + 5), 1.4, .6, C.dmg); },
  wall: (a, b, sd) => { at(mid(a, b), sd, 1.2); P('box', 'block#9a968c', 0, 1, 0, .25, 2, b - a - 2); sabal(mid(a, b), sd * (W1() + 5), C.dmg); wornLot(mid(a, b) + 2, sd, 'bung', {yard:9, fence:'', plain:true}); },
  oldstation: (a, b, sd) => {   // the 1960s service station: flat cantilever canopy, brick bays, mowers lined up on the apron
    const s = mid(a, b), L = Math.min(22, b - a - 2); sandLot(s, sd, .2, 20, L, 'walk'); const x0 = bldg(s, sd, 12, 12, 7, 3.8, 'brk#a04a3a', {glass:false, cap:'#f2f0ea'});
    for (const z of [-3.5, .5]) P('box', 'rollup#d8d8d4', x0 - .04, 1.5, z, .06, 3, 3.2); P('box', 'glass', x0 - .04, 1.6, 4.3, .06, 1.8, 2.4); P('box', '#f2f0ea', x0 - 3.5, 4, 0, 7, .3, 9); for (const z of [-3, 3]) P('box', '#e8e8e8', x0 - 6.4, 2, z, .3, 4, .3);
    at(s, sd, 4); for (let z = -4; z <= 4; z += 1.6){ P('box', pickA(['#c8282a', '#2a7a3a', '#e8a020']), 0, .45, z, 1.1, .5, .7); P('box', '#26282c', .3, .8, z, .5, .3, .5); } poleSign(-2, F(sd) * (L / 2 - 1), 'COMMERCIAL AVAILABLE', '#f2f2ee', '#c8282a');
  },
  cottSand: (a, b, sd) => { sandLot(mid(a, b), sd, .2, 9, b - a - 2); fillW(a, b, sd, ['cott', 'shot'], {yard:9, fence:''}); pine(mid(a, b), sd * (W1() + 3)); },
  truckRental: (a, b, sd) => { const s = mid(a, b), L = Math.min(20, b - a - 2); sandLot(s, sd, .2, 22, L); at(s, sd, 1.4); fenceRun('chain', 0, -L / 2, L / 2 - 4, 1.8); shed(s, sd, 14, 10, 8, 4, 'metal#3a9a94', 'metal#b8bcbe', {doors:[-2]}); P('box', sign('TRUCKS & TRAILERS FOR RENT', '#f2f2ee', '#e8742a', 'bold 15px Arial, sans-serif'), -4.06, 3.4, 0, .05, .6, 8);
    at(s, sd, 6); for (const z of [-5, -1.5, 2]){ P('box', '#f2f2ee', 1.4, 2, z, 4.6, 2.8, 2.3); P('box', '#e8742a', 1.4, 1.2, z + 1.16 * 0, 4.62, .3, 2.32); P('box', '#f2f2ee', -1.9, 1.3, z, 1.8, 1.7, 2.1); P('box', 'glass', -2.6, 1.8, z, .5, .7, 1.9); for (const x of [-2, 2.6]) for (const k of [-1, 1]) P('cyl', '#1a1a1a', x, .42, z + k * 1.05, .42, .25, .42, Math.PI / 2); } },
  woodfence: (a, b, sd) => { at(mid(a, b), sd, 1.3); fenceRun('wood', 0, -(b - a) / 2 + 1, (b - a) / 2 - 1, 1.8); fillW(a, b, sd, ['cott'], {yard:9, fence:'', plain:true}); },
  contractor: (a, b, sd) => { const s = mid(a, b), L = Math.min(22, b - a - 2); sandLot(s, sd, .2, 20, L); at(s, sd, 1.3); fenceRun('chain', 0, -L / 2, L / 2 - 4, 1.8); shed(s - F(sd) * 0, sd, 12, 9, 8, 4.2, 'rust#c8b48c', 'metal#b8bcbe'); at(s, sd, 6); boatTrailer(0, 5, 0); for (let i = 0; i < 5; i++) P('box', 'chain', 0, .2 + i * .09, -5, 2, .04, 3); },
  slavic: (a, b, sd) => { church(mid(a, b), sd, 10, 10, 15, 'brk#9a4a3a', {sign:'FIRST SLAVIC BAPTIST'}); liveOak(a + 3, sd * (W1() + 4), 1.3, .5, C.dmg); },
  tractors: (a, b, sd) => { const s = mid(a, b), L = Math.min(26, b - a - 2); sandLot(s, sd, .2, 24, L); at(s, sd, 1.3); fenceRun('chain', 0, -L / 2, L / 2 - 4, 1.8); shed(s, sd, 14, 12, 9, 4.6, 'metal#3a7a4a', 'metal#b8bcbe', {doors:[-2.5, 2.5]}); P('box', sign('TRACTORS  SALES  SERVICE', '#f2e23a', '#1a4a2a', 'bold 15px Arial, sans-serif'), -4.56, 4, 0, .05, .6, 9);
    at(s, sd, 6); for (const z of [-7, -3, 1, 5]){ const c = pickA(['#2a8a3a', '#2a8a3a', '#e87a1a']); P('box', c, 0, 1, z, 2.2, .8, 1.1); P('box', c, .5, 1.7, z, 1, .9, 1); P('box', '#26282c', .5, 2.3, z, 1.2, .08, 1.2); for (const k of [-1, 1]){ P('cyl', '#1a1a1a', .6, .7, z + k * .75, .7, .4, .7, Math.PI / 2); P('cyl', '#1a1a1a', -.8, .4, z + k * .65, .4, .25, .4, Math.PI / 2); P('cyl', '#f2e23a', .6, .7, z + k * .78, .3, .42, .3, Math.PI / 2); } } },
  // ---- Wiggins Ave to New Warrington Rd, stop by stop ----
  tanApts: (a, b, sd) => {   // stop 93: tan block two-story apartments on a sand lot behind a board fence, the brick two-story house, a row of mailboxes
    const s = a + 9; sandLot(s, sd, .2, 7, 16); const x0 = bldg(s, sd, 7, 15, 9, 6.2, 'block#c8b48c', {glass:false, upper:2, cap:'#b8a47c'}); for (const z of [-5, -1.6, 1.6, 5]){ win(x0, 1.7, z, -1, 0, '#e8e4da'); } for (const z of [-3.3, 3.3]) P('box', '#5a3a2a', x0 - .05, 1.05, z, .06, 2.1, .9); P('box', '#2a64c8', x0 + 4.5, 6.55, -2, 6, .08, 7);
    at(s, sd, 1.4); fenceRun('wood', 0, -8, -1, 1.6); for (let i = 0; i < 5; i++){ P('box', '#6e5a44', 0, .55, 2 + i * .45, .08, 1.1, .08); P('box', pickA(['#26282c', '#e8e8e8', '#8a8d92']), -.1, 1.15, 2 + i * .45, .42, .24, .22); }
    for (const k of [15, 22]) if (a + k < b - 2) liveOak(a + k, sd * (W1() + rr(4, 8)), 1.5, .7, C.dmg);
    if (b - a > 26) resLot(a + 21, sd, 'bb', {yard:7, fence:'', o:{wall:'brk#94483a', mat:'', tarp:true, rc:'shing#4a4a4e', porch:'full'}});
  },
  tudorPink: (a, b, sd) => { liveOak(a + 2, sd * (W1() - .6), 1.9, 1.2, C.dmg); resLot(a + 8, sd, 'cott', {yard:6, o:{wall:'brk#8a4a3a', mat:'', roof:'front', rise:3.2, tarp:true}}); if (b - a > 20){ const x0 = bldg(a + 20, sd, 6, 12, 8, 6, '#e8b8b8', {glass:false, upper:2, cap:'#d8a8a8'}); for (const z of [-4, 0, 4]) win(x0, 1.7, z, -1, 0, '#f2f0e8'); P('box', 'tarp', x0 + 4, 6.35, 2, 6, .08, 5); } },
  chainCott: (a, b, sd) => { let s = a + 5; while (s < b - 4){ wornLot(s, sd, 'cott', {fence:'chain', yard:6}); at(s, sd, 2.5); for (let i = 0; i < 4; i++) P('blob', pickA(['#55703a', '#47682f', '#8a7a3a']), rr(-1, 1), .3, rr(-3, 3), .5, .4, .5); s += rr(10, 12); } },
  foodmart: (a, b, sd) => {   // stop 95: the red-front food mart, its lot, banner flag and dumpster
    const s = mid(a, b), w = Math.min(15, b - a - 6); lot(s, sd, W1() - 2.2, W1() + 11, w + 5, .3); const x0 = bldg(s, sd, 11, w, 9, 4, 'block#f0ece2', {glass:false, cap:'#b8242a'});
    P('box', '#b8242a', x0 - .03, 3.1, 0, .05, 1.8, w); P('box', sign('FOOD MART', '#b8242a', '#ffffff', 'bold 30px "Arial Black", Arial, sans-serif'), x0 - .07, 3.2, 0, .05, 1, Math.min(8, w - 2)); P('box', '#1a1a1c', x0 - .03, .5, 0, .05, 1, w);
    for (const z of [-w / 4, w / 4]){ P('box', 'glass', x0 - .05, 1.5, z, .05, 1.5, w / 3); P('box', 'grille', x0 - .1, 1.5, z, .04, 1.6, w / 3 + .1); } P('box', '#3a3a3a', x0 - .06, 1.1, 0, .06, 2.2, 1.1);
    P('box', '#e8e8ea', x0 - .5, .9, w / 2 - 1, .7, 1.8, 1.6); P('box', sign('ICE', '#2a64c8', '#ffffff'), x0 - .87, 1.4, w / 2 - 1, .03, .5, 1.2); P('box', board(['NO POWER', 'CASH ONLY']), x0 - .08, 1.5, -w / 2 + .9, .04, .9, 1.2);
    at(s, sd, 1); P('cyl', '#c8ccd0', 0, 2.2, F(sd) * (w / 2 + 1.5), .03, 4.4, .03); P('box', '#c8282a', 0, 3, F(sd) * (w / 2 + 1.5) + .01, .7, 2.4, .03, 0, .4, 0); poleSign(0, -F(sd) * (w / 2 + 2), 'FOOD MART', '#b8242a', '#ffffff');
    at(s, sd, 16); P('box', '#2a5a3a', 0, .8, F(sd) * (w / 2 + 2), 1.8, 1.5, 2.6); P('box', '#1e3e2a', 0, 1.6, F(sd) * (w / 2 + 2), 1.9, .1, 2.7, 0, 0, .1);
  },
  worn3: (a, b, sd) => { let s = a + 6; wornLot(s, sd, 'bung', {fence:'chain', o:{wall:'#8f9396'}}); s += 11.5; if (s < b - 7){ wornLot(s, sd, 'ranch', {fence:'chain', yard:6, o:{mat:'', wall:'brk#9a5a44'}}); s += 14; } if (s < b - 5) wornLot(s, sd, 'cott', {fence:'chain', o:{wall:'#6f9cc8'}}); sabal(a + 12, sd * (W1() + 2), C.dmg); },
  sandlotJ: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.3, 26, L); bldg(s + F(sd) * 0, sd, 20, 8, 6, 3.2, 'block#a83a30', {glass:false}); at(s, sd, 26.5); P('box', 'block#9a968c', 0, 1.1, 0, .25, 2.2, L); banditSign(a + 3, sd, ['WE BUY', 'HOUSES', 'CASH']); at(s, sd, 9); tires(0, -3); for (let i = 0; i < 3; i++) chicken(rr(-4, 2), rr(0, 5)); },
  clubhouse: (a, b, sd) => {   // stops 96 and 97: the white metal-roof bar building, then the white block two-story clubhouse with its flag and roll-up door on a wide cracked apron
    const L = b - a, s0 = a + L * .26, s1 = a + L * .7; sandLot(mid(a, b), sd, -2.3, 9, L - 1, 'walk');
    shed(s0, sd, 9, Math.min(13, L * .4), 10, 3.4, 'block#f2f0ea', 'metal#c8ccd0', {doors:[], rise:1.5}); P('box', 'grille', -5.06, 1.6, 2.5, .04, 1.2, 1.6); P('box', 'glass', -5.04, 1.6, 2.5, .04, 1.1, 1.5); P('box', '#26282c', -5.05, 1.1, -1, .06, 2.2, 1.1); P('box', sign('IRON PELICANS', '#16181a', '#e8e4da', 'bold 24px Impact, "Arial Black", sans-serif'), -5.07, 2.9, -1, .05, .6, 4.2);
    const w = Math.min(9, L * .3), x0 = bldg(s1, sd, 6, w, 9, 6.4, 'block#f2f0ea', {glass:false, cap:'#e8e6e0'}); P('box', 'rollup#d8d8d4', x0 - .04, 1.6, -w / 2 + 2, .06, 3.2, 3); P('box', 'grille', x0 - .05, 4.8, 1.5, .04, 1.2, 1.4); P('box', '#26282c', x0 - .04, 4.8, 1.5, .03, 1.1, 1.3);
    P('box', 'jclub', x0 - .06, 2.2, w / 2 - 1.6, .04, 1.5, 1.5); P('box', '#f2f0ea', x0 - 2.5, 1.2, w / 2 + 2.4, 5, 2.4, .25);                 // the made-up club emblem, and the low wall beside the gate
    at(s1, sd, 2.4); P('cyl', '#c8ccd0', 0, 3.6, F(sd) * 1.5, .04, 7.2, .04); P('box', 'jflag', 0, 6.6, F(sd) * 1.5 + .75, .03, .9, 1.5); P('cyl', '#3a3a3c', 1.2, .03, -F(sd) * 2, .5, .04, .5);
    liveOak(b - 3, sd * (W1() + 14), 1.6, .4, C.dmg);
  },
  hedgeLot: (a, b, sd) => { at(mid(a, b), sd, 5); hedge(0, -(b - a) / 2 + 2, (b - a) / 2 - 2, 1.6, 1.2); for (let s = a + 3; s < b - 2; s += rr(5, 8)) (rng() < .6 ? pine(s, sd * (W1() + rr(9, 18))) : liveOak(s, sd * (W1() + rr(10, 18)), 1.2, .3, C.dmg)); },
  barred: (a, b, sd) => { const s = mid(a, b), w = Math.min(11, b - a - 4), x0 = bldg(s, sd, 2.4, w, 8, 3.8, 'brk#c8b08c', {glass:false, cap:'#b8a07c'}); for (const z of [-w / 4, w / 4]){ P('box', '#16181a', x0 - .04, 1.6, z, .05, 1.5, w / 3); P('box', 'grille', x0 - .1, 1.6, z, .04, 1.6, w / 3 + .1); } P('box', 'ply1', x0 - .05, 1.1, 0, .06, 2.2, 1.1); P('box', board(['FOR LEASE'], '#f2f2ee', '#c8282a', 'Arial, sans-serif'), x0 - .08, 3.1, 0, .04, .5, 2.4); liveOak(b - 2, sd * (W1() + 9), 1.6, .5, C.dmg); },
  boardfence: (a, b, sd) => { at(mid(a, b), sd, 1.3); fenceRun('wood', 0, -(b - a) / 2 + 1, (b - a) / 2 - 1, 1.8); wornLot(mid(a, b), sd, 'bung', {yard:7, fence:'', plain:true, o:{wall:'#8f9396'}}); brush(a, b, sd, {near:9, deep:16}); },
  railbrush: (a, b, sd) => brush(a, b, sd, {near:.6, deep:9, low:true}),
  mobile: (a, b, sd) => {   // the mobile home park under the oaks, behind a board fence
    const L = b - a; at(mid(a, b), sd, 1.4); fenceRun('wood', 0, -L / 2 + 1, -2, 1.6); fenceRun('wood', 0, 2, L / 2 - 1, 1.6);
    for (let s = a + 5, i = 0; s < b - 4; s += rr(6.5, 8), i++){ at(s, sd, 8 + (i % 2) * 9, rr(-.12, .12)); const c = pickA(['#f2f0ea', '#e6e0d2', '#c8d8c8', '#d8d0bc']); P('box', 'rust' + c, 0, 1.75, 0, 12, 2.5, 3.7); P('box', '#8f9396', 0, 3.06, 0, 12.2, .12, 3.9); P('box', '#9a968c', 0, .25, 0, 11.6, .5, 3.4); for (const x of [-3.5, 0, 3.5]) win(x, 1.9, F(sd) * -1.85, 0, -F(sd), '#c8c4b8', .9, .9, rng() < .3 ? 1 : -1); P('box', '#c8282a', -6.02, 1.9, 0, .04, .4, 3.7); if (rng() < .6) P('box', 'tarp', rr(-3, 3), 3.14, 0, 4.5, .05, 3.9); for (let k = 0; k < 3; k++) P('box', '#8a6a4a', 2, .15 + k * .2, -F(sd) * (2 + k * .3), 1.1, .2, .3); }
    for (let s = a + 4; s < b - 2; s += rr(9, 13)) liveOak(s, sd * (W1() + rr(3, 5)), rr(1.5, 1.9), rr(.8, 1.1), C.dmg);
    at(a + 3, sd, 1); P('box', board(['OAK GROVE', 'MOBILE HOMES'], '#f2f2ee', '#2a4a2a', 'Georgia, serif'), 0, 1.8, 0, .06, 1, 1.6); P('box', '#6e5a44', 0, .65, 0, .1, 1.3, .1);
  },
  storageChain: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, 2, 30, L, 'lot'); at(s, sd, 1.6); fenceRun('chain', 0, -L / 2, L / 2, 2); unitRow(s, sd, 6, L - 4, '#d8d4c8', '#e8742a'); unitRow(s, sd, 18, L - 4, '#d8d4c8', '#e8742a'); at(b - 4, sd, 3.6); for (const [z, c] of [[0, '#2a5a9a'], [-2.8, '#8a8d92']]) P('box', 'rust' + c, 0, 1.3, z, 2.4, 2.6, 2.5); },
  storageTan: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, 2, 30, L, 'lot'); at(s, sd, 1.6); fenceRun('chain', 0, -L / 2, L / 2, 2); unitRow(s, sd, 5, L - 3, '#c8b48c', '#d8c8a0'); unitRow(s, sd, 17, L - 3, '#c8b48c', '#d8c8a0'); },
  stump: (a, b, sd) => { const s = mid(a, b); liveOak(a + 4, sd * (W1() + 4), 2.2, 1, C.dmg); shed(s + 3, sd, 9, 9, 9, 3.8, 'metal#f2f2ee', 'metal#c8ccd0', {doors:[-1.5]}); P('box', sign('STUMP GRINDING', '#f2f2ee', '#2a6a2a', 'bold 20px Arial, sans-serif'), -4.56, 3.3, 1, .05, .5, 5); at(s + 3, sd, 4); for (let i = 0; i < 4; i++){ const r = rr(.35, .6); P('cyl', '#7a6248', rr(-2, 2), r * .4, rr(-5, -2) * 1, r, r * .8, r); } P('box', '#e8a020', 0, .8, 5, 1.2, 1, 2.2); P('cyl', '#1a1a1a', 0, .4, 4.6, .4, 1.4, .4, 0, 0, Math.PI / 2); },
  carlot2: (a, b, sd) => {   // the used-car lot at Old Corry Field Rd, packed bumper to bumper, with its red-trim white garage
    const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 28, L, 'lot'); at(s, sd, 2.4); for (let z = -L / 2 + 1.6; z < L / 2 - 1.4; z += 2.6) for (const x of [0, 5.4]) if (rng() < .9) car(x, z, Math.PI / 2 + rr(-.06, .06));
    shed(s - F(sd) * L / 5, sd, 15, 12, 9, 4.4, 'metal#f2f2ee', 'metal#a8282a', {doors:[-3, 1.5], trim:'#a8282a'}); P('box', sign('AUTO REPAIR  USED CARS', '#f2f2ee', '#a8282a', 'bold 17px Arial, sans-serif'), -4.57, 4.05, 0, .05, .5, 9);
    at(a + 3, sd, .2); poleSign(0, 0, 'USED CARS', '#f2e23a', '#111111'); for (let z = -L / 2 + 2; z < L / 2; z += 1.6){ at(s, sd, .2); P('box', pickA(['#c8282a', '#f2e23a', '#2a64c8', '#f2f2ee']), 0, 3.4 + Math.sin(z) * .2, z, .03, .34, .26, 0, 0, .2); }
  },
  welding: (a, b, sd) => {   // the tan block welding shop with a blue band, steel stock racked in a chain-link yard
    const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 22, L); const x0 = bldg(s - F(sd) * L / 5, sd, 7, Math.min(11, L * .5), 9, 4.2, 'block#c8b48c', {glass:false, cap:'#2a5a9a'}); P('box', '#2a5a9a', x0 - .03, 3.4, 0, .05, .7, Math.min(11, L * .5)); P('box', sign('WELDING & FABRICATION', '#2a5a9a', '#ffffff', 'bold 16px Arial, sans-serif'), x0 - .06, 3.4, 0, .05, .5, 7); P('box', 'rollup#d8d8d4', x0 - .04, 1.5, -2, .06, 3, 3); P('box', 'glass', x0 - .04, 1.6, 2.6, .05, 1.3, 2);
    at(s + F(sd) * L / 4, sd, 1.4); fenceRun('chain', 0, -L / 4, L / 4, 1.8); at(s + F(sd) * L / 4, sd, 6); for (let i = 0; i < 9; i++) P('box', pickA(['#7a4a2a', '#8a5a34', '#5a5e62']), rr(-2, 3), .25 + (i % 3) * .14, rr(-1.5, 1.5), rr(.08, .2), rr(.08, .16), rr(4, 6.5)); for (const z of [-2.5, 2.5]){ P('box', '#3a3d42', 0, .6, z, 5, .1, .1); for (const x of [-2.4, 2.4]) P('box', '#3a3d42', x, .3, z, .1, .6, .1); }
    P('box', '#26282c', 4, .5, 0, 1.6, .16, 4.2); for (const k of [-1, 1]) P('cyl', '#1a1a1a', 4, .34, k * 1.4, .34, .22, .34, 0, 0, Math.PI / 2);
  },
  stripOpen: (a, b, sd) => { const s = mid(a, b), w = Math.min(14, b - a - 4), x0 = bldg(s, sd, 6, w, 8, 3.6, 'block#f2f0ea', {signs:['VAPE  CBD', 'BAIL BONDS'], signBg:'#16181a', signFg:'#f2e23a', bay:w / 2}); sandLot(s, sd, -2.2, 6, w + 4); P('box', sign('OPEN', '#16181a', '#ff4a3a'), x0 - .08, 1.9, w / 4, .04, .4, 1.1); at(s, sd, 3); P('cone', '#9a968c', 0, .6, F(sd) * (w / 2 + 1), 1.6, 1.2, 1.6); if (b - a > 22) resLot(b - 5, sd, 'ranch', {yard:8, o:{mat:'', wall:'brk#9a5a44', tarp:true}}); },
  overflow: (a, b, sd) => { const L = b - a; at(mid(a, b), sd, 1.2); hedge(0, -L / 2 + 1, L / 2 - 1, 1.4, .9); at(mid(a, b), sd, 5); for (let z = -L / 2 + 2; z < L / 2 - 1.5; z += 2.8) if (rng() < .7) car(rr(0, 4), z, Math.PI / 2 + rr(-.3, .3)); for (let s = a + 3; s < b - 2; s += rr(7, 10)) liveOak(s, sd * (W1() + rr(8, 13)), rr(1.3, 1.7), .5, C.dmg); },
  smallhouses: (a, b, sd) => { sandLot(mid(a, b), sd, -2.2, 5, b - a - 2); fillW(a, b, sd, ['cott', 'shot'], {yard:8, fence:''}); sabal(a + 4, sd * (W1() + 2), C.dmg); sabal(b - 4, sd * (W1() + 3), C.dmg); },
  ice: (a, b, sd) => {   // stop 106: the bag-ice kiosk on an open sand lot, with the board fence behind
    const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 16, L); at(s, sd, 18); fenceRun('wood', 0, -L / 2, L / 2, 1.7);
    at(s, sd, 8); for (const [x, z] of [[-1.6, -1.8], [1.6, -1.8], [-1.6, 1.8], [1.6, 1.8]]) P('box', '#7a5a3a', x, 1.4, z, .16, 2.8, .16); roof('side', 3.8, 4.4, 2.8, .9, 'rust#b8a48c', '#7a5a3a', .4);
    P('box', '#e8e8ea', .4, 1, 0, 1.4, 2, 2.6); P('box', '#2a64c8', -.32, 1.5, 0, .04, .7, 2.2); P('box', sign('ICE', '#2a64c8', '#ffffff', 'bold 34px "Arial Black", sans-serif'), -.35, 1.5, 0, .03, .6, 1.6); P('cyl', '#2b5a3a', -1.2, .5, 2.6, .3, 1, .3);
    at(a + 4, sd, 1); P('box', '#6e5a44', 0, .8, -1.4, .1, 1.6, .1); P('box', '#6e5a44', 0, .8, 1.4, .1, 1.6, .1); P('box', sign('ICE 99¢', '#f2f2ee', '#c8282a', 'bold 34px "Arial Black", sans-serif'), -.05, 1.1, 0, .04, .8, 2.8); at(s, sd, 5); P('box', board(['SOLD OUT', 'TRUCK COMES', 'THURSDAY']), 0, .8, 3.4, .05, 1, 1.3, 0, .3, -.12);
  },
  storageRed: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 28, L, 'lot'); shed(a + 5, sd, 4, 6, 6, 3, 'metal#f2f2ee', 'metal#a8282a', {doors:[], trim:'#a8282a'}); P('box', 'glass', -3.04, 1.5, 0, .05, 1.2, 2.4); P('box', sign('STORAGE', '#f2f2ee', '#a8282a', 'bold 26px Arial, sans-serif'), -3.06, 2.7, 0, .05, .5, 4); unitRow(s + F(sd) * 3, sd, 14, L - 10, '#f2f2ee', '#a8282a'); at(s, sd, 1.6); fenceRun('chain', 0, -L / 2 + 9, L / 2, 2); },
  greySale: (a, b, sd) => { wornLot(a + 7, sd, 'cott', {yard:9, fence:'', o:{wall:'#8f9396'}}); at(a + 7, sd, 1.5); P('box', '#f2f2ee', 0, .6, 3.4, .06, .5, .7); P('box', board(['FOR', 'SALE'], '#c8282a', '#ffffff', 'Arial, sans-serif'), -.04, .6, 3.4, .03, .46, .66); for (let s = a + 14; s < b - 2; s += rr(6, 9)) liveOak(s, sd * (W1() + rr(6, 12)), 1.3, .5, C.dmg); },
  oakHouse: (a, b, sd) => { liveOak(a + 4, sd * (W1() + 3), 2, 1, C.dmg); wornLot(a + 10, sd, 'ranch', {yard:14, fence:''}); if (b - a > 20) shed(b - 5, sd, 10, 6, 6, 3, 'rust#c8ccce', 'metal#8c9196'); },
  oldgas: (a, b, sd) => {   // the closed station on the corner: red canopy, plywood over the doors. The white tent on its lot is serving hot meals
    const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 26, L, 'walk'); canopy(a + L * .3, sd, 8, '#b8242a', '', {col:'#3a6ab8'}); const x0 = bldg(a + L * .3, sd, 16, 9, 6, 3.6, 'block#f0ece2', {glass:false, cap:'#b8242a'}); for (const z of [-2.5, 2.5]) P('box', 'ply' + (z > 0 ? 0 : 3), x0 - .04, 1.5, z, .05, 1.8, 2.4); P('box', sign('CLOSED', '#f0ece2', '#c8282a'), x0 - .06, 3, 0, .04, .5, 3);
    const t = a + L * .74; at(t, sd, 7); for (const [x, z] of [[-2.8, -3.8], [2.8, -3.8], [-2.8, 3.8], [2.8, 3.8]]) P('cyl', '#c8ccd0', x, 1.3, z, .05, 2.6, .05); P('cone4', '#f6f6f2', 0, 3.3, 0, 4.4, 1.5, 5.8); P('box', '#f6f6f2', 0, 2.5, 0, 6, .3, 8);
    for (const z of [-2, 1.5]){ P('box', '#e8e4da', -1, .78, z, .8, .06, 2.4); for (const k of [-1, 1]) P('box', '#8f9396', -1, .39, z + k * 1.1, .7, .78, .05); P('box', '#c8ccd0', -1, .95, z, .5, .28, .8); P('box', '#c8282a', -1, .95, z + .9, .4, .3, .5); }
    P('box', board(['FREE', 'HOT MEALS', 'ALL WELCOME'], '#f2f2ee', '#1f3d6e', 'Arial, Helvetica, sans-serif'), -3.3, 1, -4.4, .06, 1.2, 1.6, 0, .3, -.12); P('box', '#4a4a4e', 1.6, .6, 3, .9, 1, 1.5); P('cyl', '#26282c', 1.6, 1.5, 3.4, .08, .9, .08);
  },
  ranchChain: (a, b, sd) => { wornLot(mid(a, b), sd, 'ranch', {fence:'chain', yard:7, o:{wall:'#f2f0ea', mat:'peel'}}); for (const k of [-5, -3.6, 4]){ at(mid(a, b) + k, sd, -3); P('cyl', '#ff6a1a', 0, .55, 0, .28, 1.1, .28); P('cyl', '#f2f2ee', 0, .7, 0, .29, .14, .29); } },
  gasGreen: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 28, L, 'walk'); canopy(s, sd, 9, '#2a8a4a', '#f2f2ee'); const x0 = bldg(s, sd, 18, Math.min(14, L - 2), 8, 4.2, '#f2f0ea', {awn:'#2a8a4a', signs:['FOOD STORE'], signBg:'#2a8a4a', signFg:'#ffffff'}); at(a + 3, sd, 1); poleSign(0, 0, 'GAS  NO POWER', '#16181a', '#ff4a3a'); },
  tires: (a, b, sd) => { const L = b - a - 2, s = mid(a, b), w = Math.min(18, L - 2); sandLot(s, sd, -2.2, 26, L, 'lot'); const x0 = bldg(s, sd, 12, w, 10, 5, 'block#e8e4dc', {glass:false, cap:'#1f3d6e'}); P('box', '#1f3d6e', x0 - .03, 4.2, 0, .05, 1.2, w); P('box', sign('AUTO & TIRES', '#1f3d6e', '#ffffff', 'bold 26px "Arial Black", sans-serif'), x0 - .06, 4.2, 0, .05, .8, Math.min(9, w - 2)); for (let z = -w / 2 + 2.4; z < w / 2 - 1.5; z += 4) P('box', 'rollup#c8ccd0', x0 - .04, 1.6, z, .06, 3.2, 3.4); at(s, sd, 9); for (const z of [-w / 2 - 1, w / 2 + 1]){ tires(0, z); tires(1, z + .4); } at(s, sd, 4); for (const z of [-4, 0, 4]) if (rng() < .7) car(0, z, Math.PI / 2); },
  gasRed: (a, b, sd) => { const L = b - a - 2, s = mid(a, b); sandLot(s, sd, -2.2, 28, L, 'walk'); canopy(s, sd, 9, '#c8282a', '#f2c21a', {gone:true}); bldg(s, sd, 18, Math.min(13, L - 2), 8, 4, '#e8e4dc', {awn:'#c8282a', signs:['DISCOUNT GAS'], signBg:'#c8282a', signFg:'#f2f2f2', board:1}); at(b - 3, sd, 1); poleSign(0, 0, 'GAS  CLOSED', '#16181a', '#f2c21a'); },
  slabOak: (a, b, sd) => { slab(a + 7, sd, 10, 3); brush(a + 12, b + 30, sd, {deep:12}); for (let s = a + 2; s < b + 30; s += rr(15, 20)) liveOak(s, sd * (W1() + rr(1.5, 4)), rr(1.3, 1.6), rr(.9, 1.2), C.dmg); },
  tanBlock: (a, b, sd) => { const s = a + 9; at(s, sd, 1.4); fenceRun('chain', 0, -7, 7, 1.8); bldg(s, sd, 9, 11, 8, 3.8, 'block#c8b48c', {glass:false}); P('box', 'rollup#d8d8d4', -4.04, 1.5, 0, .06, 3, 3); for (let t = a + 2; t < b + 30; t += rr(15, 20)) liveOak(t, sd * (W1() + rr(1.5, 4)), rr(1.3, 1.6), rr(.9, 1.2), C.dmg); brush(a + 18, b + 30, sd, {deep:12}); },
};
// The clubhouse emblem and flag are made up for the game: a pelican skull over crossed wrenches, and a plain striped flag.
export function clubTextures(){
  signMat('jclub', 64, 64, (g, w, h) => { g.fillStyle = '#16181a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8e4da'; g.lineWidth = 3; for (const k of [-1, 1]){ g.beginPath(); g.moveTo(32 - k * 22, 50); g.lineTo(32 + k * 22, 16); g.stroke(); } g.fillStyle = '#e8e4da'; g.beginPath(); g.arc(30, 28, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 24); g.lineTo(58, 34); g.lineTo(36, 34); g.fill(); g.fillStyle = '#16181a'; g.beginPath(); g.arc(28, 26, 3, 0, 7); g.fill(); g.fillStyle = '#e8e4da'; g.font = 'bold 9px Impact, sans-serif'; g.textAlign = 'center'; g.fillText('IRON PELICANS', 32, 61); });
  signMat('jflag', 64, 40, (g, w, h) => { for (let i = 0; i < 7; i++){ g.fillStyle = i % 2 ? '#f2f2ee' : '#b8242a'; g.fillRect(0, i * h / 7, w, h / 7 + 1); } g.fillStyle = '#24365c'; g.fillRect(0, 0, 26, 22); g.fillStyle = '#f2f2ee'; for (let y = 4; y < 20; y += 5) for (let x = 4; x < 24; x += 6) g.fillRect(x, y, 2, 2); });
  signMat('awn', 32, 32, (g, w, h) => { for (let x = 0; x < w; x += 8){ g.fillStyle = (x / 8) % 2 ? '#f2f2ee' : '#3a7a5a'; g.fillRect(x, 0, 8, h); } });
}
