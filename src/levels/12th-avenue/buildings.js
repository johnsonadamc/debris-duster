// Houses, shops and the landmarks of N 12th Ave. Every builder works in a "lot frame": origin at
// the building's center on the ground, the road toward local -x, the street running along z.
// lotFrame(s, sd, X) sets it up for side sd (-1 west/left, +1 east/right) at X meters from the
// road center. ZONES[name](a, b, sd) fills one side of the street from s=a to s=b.
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, seg, fr, tex, defMat, signMat } from './kit.js';
import { quad, texMat } from './street.js';
import { liveOak, crape, sabal, magnolia, pine, cedar, shrub, hedge } from './flora.js';
import { STORM_NAME } from '../../config.js';

export let C = null;                                 // {rh, E (edges), dmg}
export function initBuildings(ctx){ C = ctx; }
const H = 2.9;                                // floor height
export const lotFrame = (s, sd, X, face = 0) => fr(s, sd * X, 0, (sd > 0 ? 0 : Math.PI) + face);

export function buildingTextures(){
  const siding = tex(32, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c9c9'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); g.fillStyle = '#e4e4e4'; for (let y = 1; y < h; y += 6) g.fillRect(0, y, w, 1); });
  defMat('siding', new THREE.MeshLambertMaterial({map:siding}));
  const brick = tex(32, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++){ g.fillStyle = ['#e6dcd6', '#f4eeea', '#d8ccc4'][i % 3]; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 3, 1); } g.fillStyle = '#b8b2aa'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); });
  defMat('brk', new THREE.MeshLambertMaterial({map:brick}));
  const stone = tex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8c2b6'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1); for (let i = 0; i < 300; i++){ g.fillStyle = ['#ece6da', '#ddd5c6'][i % 2]; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2); } });
  defMat('stone', new THREE.MeshLambertMaterial({map:stone}));
  const tile = tex(64, 32, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4c4c4'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1); });
  defMat('tile', new THREE.MeshLambertMaterial({map:tile}));
  const metal = tex(64, 16, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#bcbcbc'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); });
  defMat('metal', new THREE.MeshLambertMaterial({map:metal}));
  const shing = tex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++){ g.fillStyle = ['#d8d8d8', '#ececec', '#c8c8c8'][i % 3]; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 3, 2); } g.fillStyle = '#a8a8a8'; for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1); });
  defMat('shing', new THREE.MeshLambertMaterial({map:shing}));
  const msgs = [['GO AWAY', STORM_NAME], ["WE'RE", 'OK'], ['PCOLA', 'STRONG'], ['', '']];
  msgs.forEach((m, i) => signMat('ply' + i, 64, 64, g => { g.fillStyle = '#c9a46a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b08a52'; for (let y = 3; y < 64; y += 6) g.fillRect(0, y, 64, 1); g.fillStyle = i === 0 ? '#c0301a' : '#1a1a1a'; g.font = 'bold 12px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText(m[0], 32, 28); g.fillText(m[1], 32, 44); }));
  // the brewery corner at Scott St (Adam's reference photo; the name is made up)
  signMat('mural', 512, 256, (g, w, h) => {
    g.fillStyle = '#c9a56a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16233c'; g.fillRect(12, 12, w - 24, h - 24);
    const sky = g.createLinearGradient(0, 12, 0, h - 12); sky.addColorStop(0, '#1d3a66'); sky.addColorStop(.6, '#2f6fa8'); sky.addColorStop(1, '#e8c98a'); g.fillStyle = sky; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#f2e6c4'; g.fillRect(12, h - 50, w - 24, 38); g.fillStyle = '#3f9ab8'; g.fillRect(12, h - 62, w - 24, 14);
    g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(330, 44); g.lineTo(400, 30); g.lineTo(392, 42); g.lineTo(430, 40); g.lineTo(396, 52); g.closePath(); g.fill(); g.fillStyle = '#ffffff90'; g.fillRect(250, 48, 90, 4);
    g.textBaseline = 'alphabetic'; g.font = 'italic bold 34px Georgia, serif'; g.fillStyle = '#ffd84a'; g.fillText('Greetings', 30, 56); g.font = 'bold 15px Arial, sans-serif'; g.fillStyle = '#ffffff'; g.fillText('FROM', 208, 56);
    g.font = 'bold 118px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#f6f2e6'; g.strokeText('PENSACOLA', w / 2, 182, w - 56); g.lineWidth = 5; g.strokeStyle = '#16233c'; g.strokeText('PENSACOLA', w / 2, 182, w - 56);
    const fl = g.createLinearGradient(0, 90, 0, 184); fl.addColorStop(0, '#9fd8f0'); fl.addColorStop(.55, '#58aee0'); fl.addColorStop(.56, '#f0c060'); fl.addColorStop(1, '#e8804a'); g.fillStyle = fl; g.fillText('PENSACOLA', w / 2, 182, w - 56);
    g.font = 'bold 30px Georgia, serif'; g.fillStyle = '#ffd84a'; g.textAlign = 'right'; g.fillText('FLA.', w - 30, 228);
  });
  signMat('ehletters', 512, 64, (g, w, h) => { g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5c5022'; g.fillRect(0, 2, w, 6); g.fillRect(0, h - 8, w, 6); g.font = 'bold 36px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EAST HILL BEER COMPANY', w / 2, h / 2 + 2, w - 16); });
  signMat('ehwin', 64, 96, (g, w, h) => { g.fillStyle = '#1b282c'; g.fillRect(0, 0, w, h); g.fillStyle = '#263c40'; g.fillRect(4, 50, 22, 40); g.fillRect(38, 58, 20, 32); g.fillStyle = '#f4f2ec'; g.fillRect(29, 0, 6, h); g.fillStyle = '#cfe2d2'; for (const x of [14, 49]) g.fillRect(x, 0, 2, h); });
  signMat('ehhex', 128, 64, (g, w, h) => { g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h); g.beginPath(); g.moveTo(4, 32); g.lineTo(24, 5); g.lineTo(104, 5); g.lineTo(124, 32); g.lineTo(104, 59); g.lineTo(24, 59); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#4a1c2a'; g.stroke(); g.fillStyle = '#4a1c2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 24px "Arial Black", Impact, sans-serif'; g.fillText('EAST HILL', 64, 25, 86); g.font = 'bold 13px "Arial Black", Arial, sans-serif'; g.fillText('BEER CO.', 64, 46); });
}
const SIGNS = {};
export function sign(text, bg = '#f4f1e8', fg = '#1b2a44', font = 'bold 22px Arial, Helvetica, sans-serif'){
  return SIGNS[text + bg] ||= signMat('sg:' + text + bg.replace('#', '_'), 256, 48, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 1); });
}

// ---------- pieces ----------
// Gable or hip roof over a d (x) by w (z) footprint whose eaves are at height y.
// type 'side' (ridge along z), 'front' (ridge along x, gable faces the road), 'hip', 'flat'.
export function roof(type, d, w, y, rise, col, wall, ov = .45, tarp = 0){
  if (type === 'flat'){ P('box', '#8f8c86', 0, y + .08, 0, d, .16, w); P('box', wall, 0, y + .35, -w / 2 + .1, d, .7, .2); P('box', wall, 0, y + .35, w / 2 - .1, d, .7, .2); P('box', wall, -d / 2 + .1, y + .35, 0, .2, .7, w); P('box', wall, d / 2 - .1, y + .35, 0, .2, .7, w); return; }
  if (type === 'hip'){ P('cone4', col, 0, y + rise / 2, 0, (d + ov * 2) / 1.414, rise, (w + ov * 2) / 1.414); if (tarp) P('box', '#2a64c8', -d * .18, y + rise * .45, rr(-w / 5, w / 5), d * .3, .06, w * .35, 0, 0, Math.atan2(rise, d / 2)); return; }
  const front = type === 'front', span = front ? w : d, len = front ? d : w, hs = span / 2, a = Math.atan2(rise, hs), sl = Math.hypot(hs, rise) + ov;
  if (front) P('gable', wall, 0, y, 0, span, rise, len, 0, Math.PI / 2, 0); else P('gable', wall, 0, y, 0, span, rise, len);
  for (const sg of [-1, 1]){
    const c = sg * (hs + ov * Math.cos(a)) / 2, cy = (y - ov * Math.sin(a) + y + rise) / 2 + .08;
    if (front) P('box', col, 0, cy, c, len + ov * 2, .14, sl, sg * a, 0, 0);
    else P('box', col, c, cy, 0, sl, .14, len + ov * 2, 0, 0, -sg * a);
    if (tarp && sg === -1){ const tl = sl * rr(.4, .7);
      if (front) P('box', '#2a64c8', rr(-len / 4, len / 4), cy + .1, c, len * .45, .06, tl, sg * a, 0, 0);
      else P('box', '#2a64c8', c, cy + .1, rr(-len / 4, len / 4), tl, .06, len * .4, 0, 0, -sg * a);
    }
  }
}
// A window on the wall whose outward normal is (nx, nz), centered at (x, y, z).
export function win(x, y, z, nx, nz, trim = '#f2f0e8', ww = .9, wh = 1.3, boarded = -1){
  const ax = nx ? .06 : ww + .2, az = nz ? .06 : ww + .2;
  P('box', trim, x + nx * .03, y, z + nz * .03, ax, wh + .2, az);
  const gx = nx ? .05 : ww, gz = nz ? .05 : ww;
  P('box', boarded >= 0 ? 'ply' + boarded : 'glass', x + nx * .07, y, z + nz * .07, gx, wh, gz);
}
// A row of windows across the front (x = -d/2) or a side (z = ±w/2).
export function winsFront(d, w, y, n, trim, board){ for (let i = 0; i < n; i++){ const z = (i + .5) / n * w - w / 2; win(-d / 2, y, z, -1, 0, trim, .9, 1.3, board && rng() < .6 ? (rng() * 4 | 0) : -1); } }
export function winsSide(d, w, y, n, trim){ for (const sg of [-1, 1]) for (let i = 0; i < n; i++){ const x = (i + .5) / n * d - d / 2; win(x, y, sg * w / 2, 0, sg, trim); } }

// Generic house. o: w (along street), d (deep), fl, wall, mat ('siding'|'brk'|''), trim, roof, rise, rc,
// raise (floor height), porch ('', 'part', 'full', 'wrap', 'double'), cols ('craft'|'post'|'round'), chimney, tarp, board
export function house(o){
  const {w, d, fl = 1, wall, trim = '#f2f0e8', raise = .5, rise = 2.2} = o, top = raise + fl * H, wm = o.mat ? o.mat + wall : wall;
  if (raise > .3){ P('box', o.pier || '#7d5444', 0, raise / 2, 0, d - .1, raise, w - .1); }
  else P('box', '#a7a398', 0, raise / 2, 0, d + .2, raise, w + .2);
  P('box', wm, 0, raise + fl * H / 2, 0, d, fl * H, w);
  if (fl > 1) P('box', trim, 0, raise + H, 0, d + .06, .12, w + .06);
  roof(o.roof || 'side', d, w, top, rise, o.rc || 'shing#5a5a5e', wall, .45, o.tarp);
  if (o.chimney) P('box', 'brk#8a4a3a', d * .2, top + rise * .6, w * .3, .7, rise + 1.4, .9);
  for (let f = 0; f < fl; f++){
    const y = raise + f * H + 1.55, n = Math.max(2, Math.round(w / 3.2));
    if (f === 0){ const n0 = Math.max(2, n - 1); for (let i = 0; i < n0; i++){ const z = (i + .5) / n0 * w - w / 2; if (Math.abs(z - (o.doorZ || 0)) < 1) continue; win(-d / 2, y, z, -1, 0, trim, o.picture && i === 0 ? 2.2 : .9, 1.3, o.board && rng() < .6 ? (rng() * 4 | 0) : -1); } }
    else winsFront(d, w, y, n, trim, false);
    winsSide(d, w, y, Math.max(1, Math.round(d / 4)), trim);
  }
  P('box', o.door || pickA(['#6a3a2a', '#2f4a3a', '#7a1f1f', '#2b3550', '#f2f0e8']), -d / 2 - .05, raise + 1.05, o.doorZ || 0, .06, 2.1, 1);
  if (o.shutters) for (let i = 0; i < 2; i++){ const z = (i ? 1 : -1) * w * .3; for (const k of [-1, 1]) P('box', o.shutters, -d / 2 - .06, raise + 1.55, z + k * .72, .05, 1.4, .4); }
  const pd = o.pd || 2.4, pw = o.porch === 'part' ? w * .55 : w, pz = o.porch === 'part' ? (o.doorZ || 0) : 0;
  if (o.porch){
    const floors = o.porch === 'double' ? 2 : 1;
    for (let f = 0; f < floors; f++){
      const py = raise + f * H;
      P('box', f ? trim : '#b8b2a6', -d / 2 - pd / 2, py - .06, pz, pd, .14, pw);
      const n = Math.max(2, Math.round(pw / 2.6) + 1);
      for (let i = 0; i < n; i++){
        const z = pz - pw / 2 + .25 + i / (n - 1) * (pw - .5), x = -d / 2 - pd + .25;
        if (o.cols === 'craft' && f === 0){ P('box', 'brk#8a4e3e', x, py + .55, z, .5, 1.1, .5); P('taper', trim, x, py + 1.1 + (H - 1.1) / 2, z, .2, H - 1.1, .2); }
        else P(o.cols === 'round' ? 'cyl' : 'box', trim, x, py + H / 2, z, o.cols === 'round' ? .12 : .18, H, o.cols === 'round' ? .12 : .18);
      }
      if (f || o.rail) P('box', 'rail', -d / 2 - pd + .25, py + .5, pz, .04, .9, pw - .3);
      if (o.porch === 'wrap'){ P('box', '#b8b2a6', -pd / 2 + .6, py - .06, w / 2 + pd / 2, d + pd - .6, .14, pd); for (let i = 0; i < 4; i++) P('cyl', trim, -d / 2 + i / 3 * d, py + H / 2, w / 2 + pd - .25, .12, H, .12); }
    }
    const ry = raise + floors * H;
    if (o.porch !== 'double' || fl === 2) P('box', o.rc || 'shing#5a5a5e', -d / 2 - pd / 2 - .1, ry + .12, pz, pd + .5, .12, pw + .4, 0, 0, .18);
    if (o.porch === 'wrap') P('box', o.rc || 'shing#5a5a5e', -pd / 2 + .6, ry + .12, w / 2 + pd / 2, d + pd, .12, pd + .4, -.18, 0, 0);
    for (let k = 0; k < Math.ceil(raise / .2); k++) P('box', '#a7a398', -d / 2 - pd - .3 - k * .3, raise - .1 - k * .2, pz, .32, .2, 1.4);
  } else if (raise > .3) for (let k = 0; k < Math.ceil(raise / .2); k++) P('box', '#a7a398', -d / 2 - .3 - k * .3, raise - .1 - k * .2, o.doorZ || 0, .32, .2, 1.3);
  // foundation plantings
  for (let z = -w / 2 + .8; z < w / 2; z += rr(1.2, 2)) if (Math.abs(z - pz) > pw / 2 || !o.porch) shrub(-d / 2 - .7, 0, z, rr(.45, .7)); else shrub(-d / 2 - pd - .7, 0, z, rr(.4, .6));
}

// ---------- yard props ----------
const CARS = ['#e8e8e6', '#b8bcc0', '#26282c', '#6a6e74', '#24365c', '#8a1e22', '#c8c2b4', '#3a4a3a', '#e8e8e6'];
// Parked car at local (x, z), nose toward local -z before the ry turn: sedan, SUV or pickup. The bodies are extruded
// side profiles (raked windshield, sloped hood, roof), with a glass cabin, pillars, bumpers, grille, lights, mirrors,
// dark wheel arches and tires with hubcaps.
export function car(x, z, ry = 0, col = pickA(CARS), truck = rng() < .3){
  const suv = !truck && rng() < .4, kind = truck ? 'pickup' : suv ? 'suv' : 'sedan', l = truck ? 5.5 : suv ? 4.8 : 4.6, hw = truck ? .97 : suv ? .95 : .92, sy = Math.sin(ry), cy = Math.cos(ry);
  const B = (c, u, y, v, sx, h, sz, g = 'box') => P(g, c, x + u * cy + v * sy, y, z - u * sy + v * cy, sx, h, sz, 0, ry, 0);
  B(col, 0, 0, 0, 1, 1, 1, kind); B('glass', 0, 0, 0, 1, 1, 1, kind + 'Glass'); B(col, 0, 0, 0, 1, 1, 1, kind + 'Roof');
  const belt = truck || suv ? 1.08 : .93, top = truck ? 1.6 : suv ? 1.6 : 1.4, zf = truck ? -1.5 : suv ? -1.05 : -.95, zr = truck ? .4 : suv ? 2.25 : 1.55;
  // pillars: door posts between the side windows
  for (const v of truck ? [-.55] : suv ? [-.1, 1.1] : [.3]) B(col, 0, (belt + top) / 2, v, hw * 2 - .18, top - belt, .1);
  // bumpers, grille, lights, plate
  B('#26282c', 0, .46, -l / 2 + .02, hw * 2 + .02, .2, .16); B('#26282c', 0, .46, l / 2 - .02, hw * 2 + .02, .2, .16); B('#141517', 0, .68, -l / 2 + .03, hw * 1.1, .2, .06);
  for (const u of [-hw + .3, hw - .3]){ B('#f6f2dc', u, .72, -l / 2 + .05, .4, .13, .08); B('#c4201c', u, belt - .16, l / 2 - .03, .34, .16, .06); }
  B('#e8e8e2', 0, .56, l / 2 - .01, .5, .14, .04);
  // mirrors
  for (const u of [-hw - .07, hw + .07]) B(col, u, belt + .1, zf + .25, .16, .12, .1);
  if (truck){ B('#141517', 0, 1.105, 1.6, hw * 2 - .24, .02, 2.1); for (const u of [-hw + .05, hw - .05]) B(col, u, 1.2, 1.6, .1, .2, 2.2); B(col, 0, 1.2, 2.68, hw * 2, .2, .1); B(col, 0, 1.2, .5, hw * 2, .2, .1); }
  else if (suv){ for (const u of [-.6, .6]) B('#3a3c40', u, 1.69, .7, .05, .05, 2.2); }
  // wheel arches and wheels
  for (const [u, v] of [[-1, l * .31], [1, l * .31], [-1, -l * .31], [1, -l * .31]]){
    const px = x + u * (hw - .1) * cy + v * sy, pz = z - u * (hw - .1) * sy + v * cy, r = truck || suv ? .38 : .33;
    P('cyl', '#101112', x + u * (hw - .05) * cy + v * sy, r + .02, z - u * (hw - .05) * sy + v * cy, r + .1, .14, r + .1, 0, ry, Math.PI / 2);
    P('cyl', '#17181a', px, r, pz, r, .26, r, 0, ry, Math.PI / 2); P('cyl', '#aeb2b6', px, r, pz, r * .52, .29, r * .52, 0, ry, Math.PI / 2);
  }
}
export const drive = (X, z, xEnd, w = 3) => P('box', '#bdb9ae', (-X + C.rh + xEnd) / 2, .132, z, xEnd + X - C.rh, .03, w);
function mailbox(X, z){ const x = -X + C.E.walk1 + .4, c = pickA(['#222222', '#e8e8e8', '#2a3a5a']); P('box', '#6a5a48', x, .55, z, .1, 1.1, .1); P('box', '#6a5a48', x - .12, .95, z, .3, .06, .08); P('box', c, x, 1.16, z, .46, .16, .22); P('cyl', c, x, 1.24, z, .11, .46, .11, 0, 0, Math.PI / 2); P('box', '#c4201c', x + .05, 1.3, z + .13, .14, .08, .02); }
// Wheelie bin: tapered body, overhanging lid with a handle bar, two wheels; tipped ones spill a bag.
export function bin(x, z, tipped = false, col = pickA(['#2b5a3a', '#2b5a3a', '#26282c', '#2a4a7a'])){
  if (!tipped){ P('bin', col, x, .56, z, .66, 1, .7); P('box', col, x, 1.09, z, .7, .07, .76); P('box', '#1a1b1d', x + .3, 1.05, z, .05, .05, .6); for (const k of [-.3, .3]) P('cyl', '#17181a', x + .28, .13, z + k, .13, .08, .13, Math.PI / 2, 0, 0); }
  else { P('bin', col, x, .34, z, .66, 1, .7, 0, 0, Math.PI / 2); P('box', col, x + .62, .2, z, .07, .5, .76, 0, 0, .5); P('ico', '#1c1c1e', x + 1.1, .22, z + .2, .3, .22, .3); P('ico', '#e8e8e2', x + 1.5, .16, z - .25, .22, .16, .22); }
}
function bins(x, z){ if (rng() < .5){ bin(x, z); if (rng() < .5) bin(x, z + .85, false, '#2a4a7a'); } else bin(x, z, true); }
// School bus (nose toward local -z): hooded cab, window band, black rub rails, stop arm, roof hatches, red and amber flashers.
export function schoolBus(x, z, flip = false){
  const k = flip ? -1 : 1, Y = '#e8b020', ry = flip ? Math.PI : 0;
  P('bus', Y, x, 0, z, 1, 1, 1, 0, ry, 0); P('busGlass', 'glass', x, 0, z, 1, 1, 1, 0, ry, 0);
  for (const u of [-1.235, 1.235]){ P('box', 'glass', x + u, 2.25, z + k * .7, .03, .72, 8.4); for (let i = 0; i < 11; i++) P('box', Y, x + u * 1.002, 2.25, z + k * (-3.4 + i * .82), .03, .76, .09); for (const y of [1.25, 1.62, 1.82]) P('box', '#1a1a1a', x + u * 1.004, y, z + k * .9, .03, .07, 8.6); }
  P('box', 'glass', x, 2.3, z + k * 5.26, 1.5, .7, .03); P('box', '#1a1a1a', x, .6, z - k * 5.27, 2.3, .26, .1); P('box', '#1a1a1a', x, .6, z + k * 5.27, 2.47, .26, .1); P('box', '#1a1a1a', x, 1.05, z - k * 5.26, 1.3, .5, .04);
  for (const u of [-.85, .85]){ P('box', '#f6f2dc', x + u, 1.1, z - k * 5.27, .3, .22, .04); P('box', '#c4201c', x + u, 1.3, z + k * 5.27, .3, .3, .04); P('sph', '#c4201c', x + u, 2.85, z - k * 3.72, .11, .11, .06); P('sph', '#e8a020', x + u * .6, 2.85, z - k * 3.72, .11, .11, .06); P('sph', '#c4201c', x + u, 2.85, z + k * 5.26, .11, .11, .06); }
  P('cyl', '#c4201c', x - k * 1.3, 2, z - k * 2.9, .26, .04, .26, 0, 0, Math.PI / 2); P('box', '#f2f2ee', x - k * 1.33, 2, z - k * 2.9, .01, .1, .3);
  for (const v of [-1.5, 2.5]) P('box', '#f2f2ee', x, 3.08, z + k * v, .8, .07, .8);
  for (const v of [-3.5, 3.2]) for (const u of [-1.08, 1.08]){ P('cyl', '#17181a', x + u, .5, z + k * v, .5, .32, .5, 0, 0, Math.PI / 2); P('cyl', Y, x + u, .5, z + k * v, .2, .35, .2, 0, 0, Math.PI / 2); }
  P('box', sign('SCHOOL BUS', '#e8b020', '#1a1a1a', 'bold 20px Arial, sans-serif'), x, 2.84, z - k * 3.82, 1.4, .2, .02);
}
// Utility bucket truck (nose toward local -z): cab, service body with bins, outriggers, folded boom and bucket, amber beacon.
export function bucketTruck(x = 0, z = 0){
  const Wt = '#f2f2ee';
  P('utilCab', Wt, x, 0, z - 3.2, 1, 1, 1); P('utilGlass', 'glass', x, 0, z - 3.2, 1, 1, 1); for (const u of [-1.16, 1.16]) P('box', 'glass', x + u, 1.82, z - 3.75, .03, .6, .9);
  P('box', '#26282c', x, .62, z - 4.85, 2.34, .3, .14); for (const u of [-.8, .8]) P('box', '#f6f2dc', x + u, 1, z - 4.83, .34, .2, .05); P('box', '#141517', x, 1, z - 4.83, 1, .3, .05); P('box', '#e8b020', x, 2.33, z - 3.7, .9, .12, .3);
  P('box', Wt, x, 1.35, z + .7, 2.4, 1.3, 6.2); P('box', '#26282c', x, .6, z + .7, 2.2, .3, 6.2); for (const u of [-1.21, 1.21]) for (let i = 0; i < 4; i++){ P('box', '#d8d8d2', x + u, 1.4, z - 1.6 + i * 1.5, .03, .95, 1.3); P('box', '#3a3c40', x + u * 1.01, 1.45, z - 1.6 + i * 1.5, .03, .06, .3); }
  for (const u of [-1.5, 1.5]){ P('box', '#e8b020', x + u * .9, .7, z + 2.4, .5, .16, .16); P('box', '#3a3c40', x + u, .35, z + 2.4, .14, .7, .14); P('box', '#3a3c40', x + u, .03, z + 2.4, .5, .06, .5); }
  P('cyl', '#d8d8d2', x, 2.3, z + 2.2, .45, .7, .45); seg(Wt, x, 2.6, z + 2.2, x, 7.4, z - 1.4, .2, .16); seg(Wt, x, 7.4, z - 1.4, x, 7.9, z - 2.4, .14, .12); P('box', Wt, x, 8, z - 2.9, .95, 1.05, .95); P('box', '#3a3c40', x, 8.55, z - 2.9, 1, .06, 1);
  for (const v of [-3.9, .9, 2.1]) for (const u of [-1.08, 1.08]){ P('cyl', '#17181a', x + u, .48, z + v, .48, .3, .48, 0, 0, Math.PI / 2); P('cyl', '#d8d8d2', x + u, .48, z + v, .2, .33, .2, 0, 0, Math.PI / 2); }
}
// Alpha-textured fences are laid in short panels so the bars, pickets and mesh keep their real spacing
// (one long box would stretch a single texture over the whole run and read as a solid wall).
const PANEL = {picket:1.6, iron:1.6, chain:2};
function panels(type, L, f){ const n = Math.max(1, Math.round(L / PANEL[type])), d = L / n; for (let i = 0; i < n; i++) f(-L / 2 + (i + .5) * d, d); }
export function fenceRun(type, x, z0, z1, h){ const L = Math.abs(z1 - z0); if (L < .3) return; const zc = (z0 + z1) / 2;
  if (type === 'picket') panels(type, L, (o, d) => P('box', 'picket', x, h / 2, zc + o, .04, h, d));
  else if (type === 'iron'){ panels(type, L, (o, d) => P('box', 'iron', x, h / 2, zc + o, .04, h, d)); for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z += 3.2){ P('box', 'brk#8a4e3e', x, h / 2 + .15, z, .45, h + .3, .45); P('box', '#c8c2b4', x, h + .35, z, .5, .1, .5); } }
  else if (type === 'chain'){ panels(type, L, (o, d) => P('box', 'chain', x, h / 2, zc + o, .04, h, d)); for (let z = Math.min(z0, z1); z <= Math.max(z0, z1) + .01; z += 3) P('cyl', '#9aa0a4', x, h / 2, z, .035, h, .035); }
  else { P('box', '#8a7256', x, h / 2, zc, .06, h, L); for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z += 2.4) P('box', '#6e5a44', x, h / 2, z, .12, h + .1, .12); }
}
// fence along local x (perpendicular to the road) at z
export function fenceX(type, x0, x1, z, h){ const L = Math.abs(x1 - x0), xc = (x0 + x1) / 2; if (type === 'picket' || type === 'chain') panels(type, L, (o, d) => P('box', type, xc + o, h / 2, z, d, h, .04)); else P('box', '#8a7256', xc, h / 2, z, L, h, .06); }

// ---------- residential styles ----------
const PAINT = ['#f2efe6', '#efe4c4', '#c9d6c0', '#b9cdd6', '#d8d4cc', '#e8d2b4', '#a9b9a0', '#f4f2ec', '#d6b8a8', '#9db2c4'];
const BRICK = ['brk#8a4a3a', 'brk#9a5a44', 'brk#b08068', 'brk#a8684e'];
export const STYLE = {
  bung: () => ({w:rr(8, 10), d:rr(11, 13), wall:pickA(PAINT), mat:'siding', roof:rng() < .7 ? 'front' : 'side', rise:rr(2, 2.8), raise:rr(.5, .8), porch:rng() < .6 ? 'full' : 'part', cols:'craft', rail:rng() < .4, chimney:rng() < .4}),
  cott: () => { const b = rng() < .3; return {w:rr(7, 8.5), d:rr(9, 10), wall:b ? pickA(BRICK) : pickA(PAINT), mat:b ? '' : 'siding', roof:pickA(['side', 'front', 'hip']), rise:rr(1.8, 2.4), raise:b ? .3 : .5, porch:rng() < .5 ? 'part' : '', pd:1.8, cols:'post', shutters:rng() < .4 ? pickA(['#2a3a2a', '#1e2a3a', '#4a2a22']) : 0}; },
  ranch: () => { const b = rng() < .6; return {w:rr(13, 16), d:rr(9, 10.5), wall:b ? pickA(BRICK) : pickA(['#f2efe6', '#e8c8c0', '#d8d4cc', '#c9d6c0', '#efe4c4']), mat:b ? '' : 'siding', roof:rng() < .6 ? 'side' : 'hip', rise:rr(1.3, 1.8), raise:.2, picture:true, doorZ:rr(-1, 1), carport:rng() < .5, shutters:rng() < .5 ? pickA(['#2a3a2a', '#1e2a3a', '#f2f0e8']) : 0}; },
  gal: () => ({w:rr(12, 14), d:12, fl:2, wall:'#f4f2ec', mat:'siding', roof:rng() < .5 ? 'hip' : 'side', rise:2.8, raise:.8, porch:'double', cols:'round', rail:true, pd:2.6, chimney:true, rc:'metal#8c9196'}),
  vict: () => ({w:9.5, d:12, fl:2, wall:pickA(['#f4f2ec', '#dfe8ee', '#f0e4c8']), mat:'siding', roof:'front', rise:3.6, raise:.8, porch:'wrap', cols:'round', rail:true, pd:2.2}),
  bb: () => ({w:rr(8, 9.5), d:12, fl:2, wall:pickA(['#f4f4f0', '#e2e4e2', '#5a6068', '#d8dcd8']), roof:'front', rise:3.4, raise:.5, porch:rng() < .5 ? 'double' : 'full', cols:'post', rail:true, rc:'metal#8a9096', fence:'wood'}),
  craft2: () => ({w:rr(9, 10.5), d:12, fl:2, wall:pickA(['#f4f2ec', '#eef0ec', '#e8e4d8']), mat:'siding', roof:'front', rise:3, raise:.7, porch:'full', cols:'craft', rail:true, rc:'shing#3a3a3e', chimney:rng() < .5}),
  farm: () => ({w:16, d:14, fl:2, wall:'#f6f6f2', mat:'siding', trim:'#26282a', roof:'side', rise:3.4, raise:.5, porch:'full', cols:'post', rc:'metal#3a3d42', door:'#26282a'}),
  wrapbig: () => ({w:15, d:14, fl:2, wall:'#f6f5f0', mat:'siding', roof:'hip', rise:3, raise:1, porch:'wrap', cols:'round', rail:true, pd:2.8, chimney:true}),
};
// One residential lot at s on side sd. Returns its frontage (m along the street).
export function resLot(s, sd, style, opt = {}){
  const o = STYLE[style](); if (C.dmg){ o.tarp = rng() < C.dmg * .55; o.board = rng() < .2; }
  Object.assign(o, opt.o || {});
  const yard = opt.yard ?? rr(6, 11), X = C.E.walk1 + yard + o.d / 2;
  lotFrame(s, sd, X); house(o);
  const dz = (rng() < .5 ? -1 : 1) * (o.w / 2 + 1.8);
  if (style !== 'gal' && style !== 'vict' && !opt.noDrive){ drive(X, dz, o.d / 2 - 1); if (rng() < .65) car(-o.d / 2 - 1.5 + (rng() < .5 ? 0 : -4), dz, Math.PI / 2 + (rng() < .5 ? 0 : Math.PI)); mailbox(X, dz + 2 * Math.sign(dz)); if (rng() < .5) bins(-X + C.E.walk1 + 1, dz - Math.sign(dz) * 1.6); }
  if (o.carport){ const cz = -dz * 0 + Math.sign(dz) * (o.w / 2 + 1.7); P('box', '#8f8c86', -1, 2.6, cz, 6, .15, 3.4); for (const k of [-1, 1]) for (const j of [-1, 1]) P('box', '#e8e6de', -1 + k * 2.7, 1.3, cz + j * 1.5, .12, 2.6, .12); }
  const fence = opt.fence ?? o.fence ?? (rng() < .25 ? pickA(['picket', 'wood', 'chain']) : '');
  const half = o.w / 2 + 3;
  if (fence === 'picket') fenceRun('picket', -X + C.E.walk1 + .5, -half, half, 1);
  if (fence === 'wood' || fence === 'chain'){ fenceX(fence, -o.d / 2 + 1, o.d / 2 + 8, -half, fence === 'wood' ? 1.8 : 1.2); }
  if (rng() < .3) shrub(-X + C.E.walk1 + 2, 0, rr(-o.w / 2, o.w / 2), rr(.6, 1));
  return o.w + rr(4, 7);
}

// The brewery on the corner of Scott St (Adam's reference photo): white painted brick, block lettering between two
// stripes, four tall grid windows, black awnings, a clipped corner with the door and a hexagon sign, and the
// "Greetings from Pensacola" postcard mural on the Scott St wall, which faces the rider coming up the street.
function brewery(a, b, sd){
  const w = Math.min(24, b - a - 3), d = 14, H = 5.6, c = 2.4, x0 = -d / 2, SZ = BREW_SOUTH, Z0 = SZ * w / 2, wall = '#f1efe8', blk = '#17181c', q = Math.SQRT1_2;
  const s = a + 1.5 + w / 2; BREW.s = s - w / 2; BREW.sd = sd;
  lot(s + 2, sd, C.E.walk1 + .5, C.E.walk1 + 6.6, w - 6, .5);
  lotFrame(s, sd, C.E.walk1 + 7 + d / 2);
  P('box', wall, 0, H / 2, -SZ * c / 2, d, H, w - c); P('box', wall, x0 + c + (d - c) / 2, H / 2, Z0 - SZ * c / 2, d - c, H, c); P('box', wall, x0 + c, H / 2, Z0 - SZ * c, c * 1.414, H, c * 1.414, 0, Math.PI / 4, 0);
  P('box', '#8f8c86', .6, H - .3, 0, d - 1.4, .1, w - .6);
  // 12th Ave front: lettering band, four tall windows, then the tap room door under a black awning
  const sp = 3.1, n = Math.max(1, Math.min(4, Math.floor((w - c - 5.3) / sp))), zw = i => Z0 - SZ * (c + 2.2 + i * sp);
  P('box', 'ehletters', x0 - .04, 4.5, (zw(0) + zw(n - 1)) / 2, .06, 1.25, n * sp - .2);
  for (let i = 0; i < n; i++){ P('box', '#f6f4ee', x0 - .03, 2.05, zw(i), .08, 3.4, 2.7); P('box', C.dmg && i === 2 ? 'ply2' : 'ehwin', x0 - .06, 2.05, zw(i), .08, 3.1, 2.4); P('box', '#dedad0', x0 - .1, .32, zw(i), .22, .1, 2.9); }
  const zt = Z0 - SZ * (w - 2.4); P('box', '#f6f4ee', x0 - .03, 1.5, zt, .08, 3, 2.6); P('box', 'glass', x0 - .06, 1.45, zt, .08, 2.8, 2.3); P('box', '#f6f4ee', x0 - .08, 1.45, zt, .08, 2.8, .1);
  P('box', blk, x0 - .75, C.dmg ? 2.7 : 3.35, zt, 1.6, .12, 3.8, 0, 0, C.dmg ? 1 : .38); P('box', sign('TAP ROOM', '#f1efe8', '#c89a1a', 'bold 30px "Arial Black", Impact, sans-serif'), x0 - .04, 4.5, zt, .06, .9, 3.2);
  // the clipped corner: door, awning, hexagon sign
  const cx = x0 + c / 2, cz = Z0 - SZ * c / 2, out = (o, y, sx, sy, sz, col, rz = 0) => P('box', col, cx - o * q, y, cz + SZ * o * q, sx, sy, sz, 0, SZ * Math.PI / 4, rz);
  out(.03, 1.5, .08, 3, 2.4, '#f6f4ee'); out(.06, 1.45, .08, 2.8, 2.1, 'glass'); out(.09, 1.45, .08, 2.8, .1, '#f6f4ee'); out(.75, 3.4, 1.5, .12, 3.1, blk, .38); out(.05, 4.6, .08, 1.25, 2.5, 'ehhex');
  // Scott St wall: window under a black awning, the gold disc, the postcard mural in its frame
  const zs = Z0 + SZ * .04, xa = x0 + c + 1.5;
  P('box', '#f6f4ee', xa, 1.9, zs, 1.5, 1.9, .08); P('box', 'glass', xa, 1.9, zs + SZ * .03, 1.2, 1.6, .08); P('box', blk, xa, 3.3, Z0 + SZ * .65, 2.3, .12, 1.4, -SZ * .38, 0, 0);
  P('cyl', '#d8a82a', xa, 4.75, zs, .5, .08, .5, Math.PI / 2, 0, 0);
  P('box', 'mural', x0 + c + 7.3, 2.75, zs + SZ * .02, 7.8, 3.9, .08); for (const k of [-2.5, 0, 2.5]) P('box', '#2a2a2c', x0 + c + 7.3 + k, .45, Z0 + SZ * .5, .08, .9, .9);
}
const BREW_SOUTH = -1;
export const BREW = {s:0, sd:-1};   // where the brewery's corner is, for the beer that sits in front of it

// ---------- commercial pieces ----------
// A flat-roof commercial building, front face at local x0 (toward the road), centered at z.
export function shopBlock(x0, z, w, d, h, wall, o = {}){
  const xc = x0 + d / 2;
  P('box', wall, xc, h / 2, z, d, h, w);
  P('box', o.cap || wall, xc, h + .3, z, d + .1, .6, w + .1);
  P('box', '#8f8c86', xc, h + .05, z, d - .4, .1, w - .4);
  const bays = Math.max(1, Math.round(w / (o.bay || 7)));
  for (let i = 0; i < bays; i++){
    const bz = z - w / 2 + (i + .5) * w / bays, bw = w / bays;
    if (o.glass !== false){ P('box', o.board && rng() < .4 ? 'ply' + (rng() * 4 | 0) : 'glass', x0 - .04, 1.4, bz, .06, 2.2, bw * .7); P('box', '#3a3a3a', x0 - .05, 1.15, bz + bw * .25, .06, 2.3, .9); }
    if (o.awn){ const torn = C.dmg && rng() < .35; P('box', o.awn, x0 - 1, torn ? 1.9 : 2.75, bz, 2.2, .1, bw * .9, 0, 0, torn ? 1.1 : .3); }
    if (o.signs) P('box', sign(o.signs[i % o.signs.length], o.signBg, o.signFg), x0 - .06, h - .55, bz, .05, .8, Math.min(bw * .75, 5));
  }
  if (o.upper) for (let f = 1; f < o.upper; f++) for (let i = 0; i < Math.round(w / 3); i++) win(x0, f * 3.4 + 1.6, z - w / 2 + (i + .5) * w / Math.round(w / 3), -1, 0, '#e8e4da');
}
// Parking lot: from local x xa to xb (road side first), z span; cars parked nose-in.
export function lot(s, sd, xa, xb, zw, cars = .6, face = 0){
  const a = Math.min(xa, xb), b = Math.max(xa, xb);
  quad(s, sd * a, sd * b, -zw / 2, zw / 2, .085, texMat('lot'), 9.6);
  lotFrame(s, sd, 0, face);
  for (let z = -zw / 2 + 1.5; z < zw / 2 - 1; z += 2.9) if (rng() < cars){ const x = a + 3.2 + (rng() < .5 ? 0 : Math.min(6, b - a - 6)); car(x * 1, z, rng() < .5 ? Math.PI / 2 : -Math.PI / 2); }
}
// Pole sign (business sign on a post near the walk).
export function poleSign(x, z, text, bg, fg){ P('box', '#6a6e72', x, 2, z, .14, 4, .14); P('box', sign(text, bg, fg), x, 4.2, z, .2, 1.1, 2.6); }
export function monument(x, z, text, bg = '#ece6d6', fg = '#2a3a5a'){ P('box', 'brk#8a4e3e', x, .5, z, .7, 1, 3); P('box', sign(text, bg, fg), x - .36, .65, z, .03, .6, 2.6); }

// ---------- zones ----------
// Each zone fills [a, b] on side sd. Positions along the street are s; the lot frame's z is along s.
const fill = (a, b, sd, style, opt) => { let s = a + rr(1, 4); while (s < b - 5){ const o = STYLE[style](); const half = o.w / 2 + 1; if (s + half > b) break; s += half; const used = resLot(s, sd, style, opt); s += used - half; } };
const mid = (a, b) => (a + b) / 2;
export const ZONES = {
  bung: (a, b, sd) => fill(a, b, sd, 'bung'),
  cott: (a, b, sd) => fill(a, b, sd, rng() < .7 ? 'cott' : 'bung'),
  ranch: (a, b, sd) => fill(a, b, sd, 'ranch', {yard:rr(9, 14)}),
  gal: (a, b, sd) => { const s = mid(a, b); if (b - a > 16) resLot(s, sd, 'gal', {yard:12}); else fill(a, b, sd, 'cott'); },
  vict: (a, b, sd) => { let s = a + 6; resLot(s, sd, 'vict', {fence:'picket'}); fill(s + 9, b, sd, 'bung'); },
  bb: (a, b, sd) => fill(a, b, sd, 'bb', {yard:rr(4, 7)}),
  picket: (a, b, sd) => fill(a, b, sd, 'cott', {fence:'picket'}),
  wrap: (a, b, sd) => { resLot(a + 10, sd, 'wrapbig', {yard:9}); fill(a + 20, b, sd, 'bung'); },
  gazebo: (a, b, sd) => { const s = mid(a, b); resLot(s - 5, sd, 'gal', {yard:16, fence:'picket'}); lotFrame(s + 8, sd, C.E.walk1 + 6); P('box', '#e8e6de', 0, .2, 0, 3.4, .3, 3.4); for (let i = 0; i < 6; i++){ const t = i / 6 * 6.28; P('cyl', '#f4f2ec', Math.cos(t) * 1.5, 1.4, Math.sin(t) * 1.5, .07, 2.4, .07); } P('oct', 'shing#6a6a6a', 0, 3.2, 0, 2.2, 1.3, 2.2); },
  apts: (a, b, sd) => { const s = mid(a, b), w = Math.min(28, b - a - 4); lotFrame(s, sd, C.E.walk1 + 12 + 6); shopBlock(-6, 0, w, 12, 6.2, pickA(['#d8c8a8', '#c8b898']), {glass:false, upper:2}); for (let i = 0; i < Math.round(w / 3); i++) win(-6, 1.6, -w / 2 + (i + .5) * w / Math.round(w / 3), -1, 0, '#e8e4da'); P('box', '#e8e4da', -6.8, 3.1, 0, 1.4, .15, w); P('box', 'rail', -7.5, 3.7, 0, .04, 1, w); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 11, w, .5); },
  retail: (a, b, sd) => { const s = mid(a, b), w = Math.min(34, b - a - 4); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 16, w, .7); lotFrame(s, sd, C.E.walk1 + 16 + 7); shopBlock(-7, 0, w, 14, 4.6, pickA(['#e8e2d2', '#d6c8b0', '#c9ccd0']), {awn:'#6a7a8a', signs:['NAILS', 'MATTRESS', 'CELL REPAIR', 'TAX & NOTARY'], board:1}); lotFrame(s, sd, C.E.walk1); P('box', 'brk#8a4e3e', 0, .45, 0, .45, .7, w * .8); },
  grocery: (a, b, sd) => { const s = mid(a, b); lot(s, sd, C.E.walk1 + 5, 70, b - a - 2, .5); lotFrame(s, sd, C.E.walk1 + 2.5); P('box', '#bdb9ae', 0, .15, 0, 4, .2, (b - a) * .7); crape(s - 6, sd * (C.E.walk1 + 2.5), C.dmg); crape(s + 6, sd * (C.E.walk1 + 2.5)); P('box', '#8a6a4a', 0, .28, 0, 3, .06, (b - a) * .6); lotFrame(s, sd, 72); shopBlock(-10, 0, 60, 30, 7.5, '#e6dcc4', {awn:'#2f6a3a', signs:['MARKET'], signBg:'#2f6a3a', signFg:'#ffffff', bay:20}); },
  office: (a, b, sd) => { const s = mid(a, b), w = Math.min(18, b - a - 6); lotFrame(s, sd, C.E.walk1 + 9 + 6); const brick = rng() < .5; P('box', brick ? 'brk#9a5a44' : '#e2dccc', 0, 1.7, 0, 12, 3.4, w); roof(rng() < .5 ? 'hip' : 'flat', 12, w, 3.4, 1.8, 'shing#4a4a4e', brick ? 'brk#9a5a44' : '#e2dccc'); winsFront(12, w, 1.7, Math.round(w / 2.6), '#e8e4da', true); monument(-12, 0, pickA(['INSURANCE', 'LAW OFFICE', 'DENTAL', 'REALTY', 'CPA'])); lot(s + w / 2 + 4, sd, C.E.walk1 + .5, C.E.walk1 + 20, 7, .6); for (let z = -w / 2; z < w / 2; z += 1.6) shrub(-6.7, 0, z, .5); },
  brickoff: (a, b, sd) => { const s = mid(a, b), w = Math.min(26, b - a - 4); lotFrame(s, sd, C.E.walk1 + 14 + 7); P('box', 'brk#8a4a3a', 0, 1.8, 0, 14, 3.6, w); roof('hip', 14, w, 3.6, 2.2, 'shing#4e4a46', 'brk#8a4a3a'); winsFront(14, w, 1.8, Math.round(w / 2.4), '#ece8dc', false); lotFrame(s, sd, C.E.walk1 + 9); hedge(-1, -w / 2, w / 2, .8, .8); quad(s, sd * (C.E.walk1 + 3), sd * (C.E.walk1 + 8), -w / 2, w / 2, .085, texMat('lot'), 9.6); if (rng() < .5) { lotFrame(s, sd, C.E.walk1 + 4); car(0, rr(-w / 3, w / 3), Math.PI / 2); } monument(-2.5, w / 2 - 2, pickA(['OFFICE PARK', 'MEDICAL ARTS', 'SUITES 100-400'])); },
  bungoff: (a, b, sd) => { fill(a, b, sd, 'bung', {o:{board:true}}); },
  park: (a, b, sd) => { for (let s = a + 4; s < b - 3; s += rr(7, 12)) if (rng() < .5) crape(s, sd * rr(C.E.walk1 + 4, C.E.walk1 + 20), C.dmg); lotFrame(mid(a, b), sd, C.E.walk1 + 3); P('box', '#6a5034', 0, .45, 0, .5, .08, 1.8); P('box', '#6a5034', .22, .75, 0, .06, .5, 1.8); },
  vacant: (a, b, sd) => { for (let s = a + 3; s < b; s += rr(6, 10)) if (rng() < .4) cedar(s, sd * rr(C.E.walk1 + 6, C.E.walk1 + 25), rr(.8, 1.4)); },
  gates: (a, b, sd) => { lotFrame(a + 6, sd, C.E.walk1 + 1.5); for (const z of [-2.2, 2.2]){ P('box', 'brk#8a4e3e', 0, 1, z, .8, 2, .8); P('ico', '#c8c2b4', 0, 2.2, z, .35, .35, .35); } },
  thicket: (a, b, sd) => { for (let s = a + 1; s < b - 1; s += rr(2, 4)){ const x = sd * rr(C.E.walk1 + .8, C.E.walk1 + 12); if (rng() < .25) sabal(s, x, C.dmg); else if (rng() < .3) cedar(s, x, rr(1.2, 2)); else { fr(s, x); shrub(0, 0, 0, rr(1, 1.8)); shrub(rr(-1, 1), .4, rr(-1, 1), rr(.8, 1.4)); } } },
  woods: (a, b, sd) => { for (let s = a + 2; s < b - 2; s += rr(4, 7)) if (rng() < .5) pine(s, sd * rr(C.E.walk1 + 3, C.E.walk1 + 16)); else cedar(s, sd * rr(C.E.walk1 + 3, C.E.walk1 + 16), rr(1.2, 2)); lotFrame(mid(a, b), sd, C.E.walk1 + 1); fenceRun('wood', 0, -(b - a) / 2 + 2, (b - a) / 2 - 2, 1.8); },
  shop: (a, b, sd) => { const s = mid(a, b); const o = STYLE.bung(); resLot(s, sd, 'bung', {noDrive:true, o:{porch:'full', wall:pickA(['#9fc4b0', '#e8c070', '#a8c8e0', '#c8a0c0'])}}); lotFrame(s + o.w / 2 + 5, sd, 0); quad(s + o.w / 2 + 5, sd * (C.E.walk1 + .3), sd * (C.E.walk1 + 16), -4, 4, .084, texMat('sand', '#b8ae96'), 4); lotFrame(s - 5, sd, C.E.walk1 + 1.2); poleSign(0, 0, pickA(['ART & GIFTS', 'VINTAGE', 'BARBER', 'TATTOO', 'FLORIST']), '#f4efe0', '#3a2a5a'); },
  metal: (a, b, sd) => { const s = mid(a, b), w = Math.min(20, b - a - 4); lotFrame(s, sd, C.E.walk1 + 12 + 8); P('box', 'metal#9ea4a8', 0, 2.5, 0, 16, 5, w); roof('side', 16, w, 5, 1.2, 'metal#b8bcbe', 'metal#9ea4a8', .3); P('box', '#c8ccce', -8.05, 2, 0, .06, 4, 4.5); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 12, w, .3); },
  // ---- landmarks ----
  civic: (a, b, sd) => { const s = mid(a, b), w = Math.min(34, b - a - 4); lotFrame(s, sd, C.E.walk1 + 16 + 8); shopBlock(-8, 0, w, 16, 7, 'brk#9a5040', {glass:false, upper:3, cap:'#e6dccc'}); for (let i = 0; i < 8; i++) win(-8, 1.7, -w / 2 + (i + .5) * w / 8, -1, 0, '#e8e4da'); P('box', '#e6dccc', -8.5, 3.5, 0, 1, 7, 5); liveOak(s - 7, sd * (C.E.walk1 + 7), 1.1, .3, C.dmg); liveOak(s + 8, sd * (C.E.walk1 + 9), 1, .2, C.dmg); },
  brickoff2: (a, b, sd) => { const s = mid(a, b), w = Math.min(26, b - a - 6); lotFrame(s, sd, C.E.walk1 + 14 + 8); shopBlock(-8, 0, w, 16, 6.6, 'brk#94402e', {glass:false, upper:3}); for (let i = 0; i < 7; i++) win(-8, 1.7, -w / 2 + (i + .5) * w / 7, -1, 0, '#e8e4da'); lotFrame(s - w / 2, sd, C.E.walk1 + 1.5); P('box', sign('900', '#1b2a44', '#ffffff'), 0, .6, 0, .3, .9, 1.4); },
  castle: (a, b, sd) => {
    // the 4-story castellated stone school building at De Soto: iron fence, grand stair, flagpole
    const s = mid(a, b), w = Math.min(56, b - a - 2), D = 20, x0 = -D / 2; lotFrame(s, sd, C.E.walk1 + 12 + D / 2);
    P('box', 'stone#d8c49a', 0, 7.4, 0, D, 14.8, w);
    for (const z of [-w / 2 + 3, 0, w / 2 - 3]){ P('box', 'stone#ccb68a', x0 - .8, 8.2, z, 2, 16.4, 6); for (let k = -2; k <= 2; k++) P('box', 'stone#ccb68a', x0 - 1.7, 16.9, z + k * 1.2, .5, 1, .6); }
    for (let z = -w / 2 + .5; z <= w / 2; z += 1.3) P('box', 'stone#d8c49a', x0 + .2, 15.3, z, .5, 1, .65);
    for (let f = 0; f < 4; f++) for (let i = 0; i < Math.floor(w / 2.6); i++){ const z = -w / 2 + 1.3 + i * 2.6; if (Math.abs(z) < 3.5 || Math.abs(Math.abs(z) - (w / 2 - 3)) < 3.2) continue; win(x0, 1.9 + f * 3.5, z, -1, 0, '#efe6d0', .9, 1.9, C.dmg && f === 0 && rng() < .3 ? 3 : -1); }
    for (const z of [-w / 2 + 3, 0, w / 2 - 3]) for (let f = 0; f < 4; f++) win(x0 - 1.8, 1.9 + f * 3.5, z, -1, 0, '#efe6d0', 1.2, 2);
    for (let k = 0; k < 6; k++) P('box', 'stone#c8b48c', x0 - 2.2 - k * .5, .2 + k * .25, 0, .5, .4 + k * .5, 7 - k * .3);
    P('box', 'glass', x0 - 1.85, 2.1, 0, .05, 2.6, 2.2);
    lotFrame(s, sd, C.E.walk1 + 1); fenceRun('iron', 0, -w / 2, -4.5, 1.6); fenceRun('iron', 0, 4.5, w / 2, 1.6);
    lotFrame(s + 9, sd, C.E.walk1 + 6); P('cyl', '#c8ccd0', 0, 6, 0, .07, 12, .07); P('box', C.dmg ? '#9a3030' : '#b83030', 0, 11, -.7, .02, .9, 1.4, 0, 0, C.dmg ? .3 : 0);
    liveOak(a + 4, sd * (C.E.walk1 + 4), 1.2, .5, C.dmg);
  },
  strip: (a, b, sd) => { const s = mid(a, b), w = Math.min(36, b - a - 4); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 12, w, .6); lotFrame(s, sd, C.E.walk1 + 12 + 6); shopBlock(-6, 0, w, 12, 4.2, 'brk#8a4a36', {awn:'metal#3a4a5a', signs:['PHOTO STUDIO', 'BARBER', 'INSURANCE', 'TAILOR'], board:1}); },
  school: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(60, b - a - 2); lotFrame(s, sd, C.E.walk1 + 22 + 9);
    shopBlock(-9, 0, w, 18, 7.4, 'brk#a0583e', {glass:false, upper:3, cap:'#d8c8a8'});
    for (let i = 0; i < Math.floor(w / 3); i++) win(-9, 1.8, -w / 2 + 1.5 + i * 3, -1, 0, '#e8e4da', 1.6, 1.4);
    P('box', '#d8c8a8', -9.1, 3.6, 0, .2, .5, w); P('box', '#d8c8a8', -10, 2, -w / 4, 2, 4, 6); P('box', sign('ELEMENTARY SCHOOL', '#1f3d6e', '#f2f2f2', 'bold 18px Arial, sans-serif'), -11.05, 3.2, -w / 4, .05, .8, 5.6);
    quad(s, sd * (C.E.walk1 + 1), sd * (C.E.walk1 + 12), -w / 2, w / 2, .086, texMat('asph'), 6);
    lotFrame(s, sd, C.E.walk1 + 7); for (let i = 0; i < 3; i++) schoolBus(0, -w / 3 + i * 11.4, i === 1 && false);
    lotFrame(s, sd, C.E.walk1 + 13); hedge(0, -w / 2, w / 2, 1.1, .9);
    lotFrame(a + 3, sd, C.E.walk1 + 2); P('box', '#9ea2a6', 0, 1.2, 0, .1, 2.4, .1); P('box', sign('SCHOOL BUS ENTRANCE', '#f2f2f2', '#1a1a1a', 'bold 16px Arial, sans-serif'), 0, 2.3, 0, .04, .5, 2);
  },
  gallery: (a, b, sd) => { const s = mid(a, b); resLot(s, sd, 'gal', {yard:10, noDrive:true, o:{w:Math.min(24, b - a - 10)}}); lotFrame(s, sd, C.E.walk1 + .9); P('box', 'brk#8a4e3e', 0, .45, 0, .4, .9, b - a - 4); for (let z = -(b - a) / 2 + 2; z < (b - a) / 2 - 2; z += 3.2){ P('box', 'brk#8a4030', 0, .65, z, .55, 1.3, .55); P('box', '#c8b8a0', 0, 1.33, z, .62, .08, .62); } P('box', 'rail#f4f4ee', 0, 1.15, 0, .05, .5, b - a - 4); magnolia(a + 3, sd * (C.E.walk1 + 4)); },
  cathedral: (a, b, sd) => {
    // Mediterranean-style cathedral: cream stucco, red tile roofs, arcade, square bell tower with arched openings
    const s = mid(a, b), w = Math.min(44, b - a - 2), wall = '#e8dcc0', tile = 'tile#b0563a';
    lotFrame(s, sd, C.E.walk1 + 12 + 9);
    P('box', wall, 0, 4.5, 0, 18, 9, w * .7); roof('side', 18, w * .7, 9, 4, tile, wall, .6);
    for (let i = 0; i < 6; i++){ const z = -w * .35 + (i + .5) * w * .7 / 6; P('box', 'glass', -9.05, 5.5, z, .06, 3.4, 1.1); P('cyl', '#c8b8a0', -9.05, 7.2, z, .55, .06, .55, 0, 0, Math.PI / 2); }
    // arcade along the front
    P('box', tile, -11, 3.6, 0, 4, .3, w * .7, 0, 0, .25); for (let i = 0; i <= 8; i++) P('box', wall, -12.6, 1.6, -w * .35 + i * w * .7 / 8, .5, 3.2, .5);
    P('box', wall, -12.6, 3.3, 0, .5, .4, w * .7);
    // bell tower at the south corner
    const tz = -w * .35 - 3; P('box', wall, -6, 9, tz, 5, 18, 5); P('box', '#d8ccb0', -6, 18.3, tz, 5.4, .6, 5.4);
    for (const [nx, nz] of [[-1, 0], [0, -1], [0, 1]]){ P('box', '#2a2420', -6 + nx * 2.52, 15.5, tz + nz * 2.52, nx ? .05 : 1.8, 3, nz ? .05 : 1.8); P('cyl', wall, -6 + nx * 2.52, 17, tz + nz * 2.52, .9, .07, .9, nx ? 0 : Math.PI / 2, 0, nx ? Math.PI / 2 : 0); }
    P('cone4', tile, -6, 20.2, tz, 3.8, 3.2, 3.8); P('box', '#d8c8a0', -6, 22.4, tz, .12, 1.4, .12); P('box', '#d8c8a0', -6, 22.6, tz, .12, .12, .7);
    // parish hall wing
    P('box', wall, 4, 3.2, w * .35 + 4, 12, 6.4, 9); roof('side', 12, 9, 6.4, 2.6, tile, wall);
    lotFrame(s, sd, C.E.walk1 + 4); P('box', sign('CATHEDRAL OF THE SACRED HEART', '#5a2a22', '#f2e8d0', 'bold 14px Georgia, serif'), 0, 1, w / 4, .3, 1.2, 3.4); P('box', 'brk#8a4e3e', 0, .3, w / 4, .5, .6, 3.6);
  },
  cathschool: (a, b, sd) => { const s = mid(a, b), w = Math.min(34, b - a - 4); lotFrame(s, sd, C.E.walk1 + 10 + 8); shopBlock(-8, 0, w, 16, 7, 'brk#9a4a36', {glass:false, upper:3}); for (let i = 0; i < 8; i++) win(-8, 1.8, -w / 2 + (i + .5) * w / 8, -1, 0, '#e8e4da'); P('box', '#f2f0e8', -8.1, 4.5, -w / 2 + 3, .1, 2.4, .35); P('box', '#f2f0e8', -8.1, 5, -w / 2 + 3, .1, .35, 1.4); lotFrame(s, sd, C.E.walk1 + 1); fenceRun('iron', 0, -w / 2, w / 2, 1.5); },
  estate: (a, b, sd) => { const s = mid(a, b); lotFrame(s, sd, C.E.walk1 + .9); P('box', 'stone#8a8070', 0, .45, 0, .6, .9, b - a - 3); fenceRun('iron', 0, -2, 2, 1.6); for (let t = a + 3; t < b - 2; t += rr(5, 8)) magnolia(t, sd * rr(C.E.walk1 + 3, C.E.walk1 + 8)); resLot(s, sd, 'gal', {yard:20, noDrive:true, o:{porch:'full', wall:'#f6f5f0'}}); },
  pizza: (a, b, sd) => { const s = mid(a, b), w = Math.min(30, b - a - 4); lot(s, sd, C.E.walk1 - 1.5, C.E.walk1 + 8, w, .8); lotFrame(s, sd, C.E.walk1 + 8 + 6); shopBlock(-6, 0, w, 12, 4.2, '#f2f0ea', {awn:'#2a6a3a', signs:['PIZZA', 'BOUTIQUE', 'COFFEE'], signBg:'#f2f0ea', signFg:'#b02a1a'}); lotFrame(s + w / 2 - 2, sd, C.E.walk1 + 4); P('box', '#e8e4dc', 0, 1.6, 0, 2.3, 2.6, 6); P('box', '#c03020', -1.16, 1.8, 0, .04, .9, 4); for (const z of [-2, 2]) P('cyl', '#1a1a1a', -1, .45, z, .45, .3, .45, 0, 0, Math.PI / 2); },
  stmark: (a, b, sd) => {
    // brick church with a white columned portico and tall white steeple
    const s = mid(a, b), wall = 'brk#8a4234'; lotFrame(s, sd, C.E.walk1 + 14 + 10);
    P('box', wall, 0, 4.5, 0, 22, 9, 15); roof('front', 22, 15, 9, 4.2, 'shing#3e3e42', wall, .4);
    P('box', '#f2f0e8', -12.5, .3, 0, 3, .6, 12); for (let i = 0; i < 4; i++) P('cyl', '#f4f2ec', -13.4, 4.8, -4.5 + i * 3, .4, 8.4, .4);
    P('box', '#f2f0e8', -12.5, 9.3, 0, 3.4, .8, 12.4); P('gable', '#f4f2ec', -12.5, 9.7, 0, 12.4, 2.6, 3.4, 0, Math.PI / 2, 0);
    for (let f = 0; f < 2; f++) for (const z of [-4.5, 4.5]) win(-11, 2.6 + f * 3.5, z, -1, 0, '#f2f0e8', 1, 2);
    P('box', '#f4f2ec', -6, 13, 0, 4.4, 4, 4.4); P('box', '#f4f2ec', -6, 16.2, 0, 3.4, 2.6, 3.4); P('oct', '#f4f2ec', -6, 18.6, 0, 1.8, 2.4, 1.8); P('cone', '#f4f2ec', -6, 23.6, 0, 1.4, 7.8, 1.4); for (const [nx, nz] of [[-1, 0], [0, 1], [0, -1]]) P('box', '#3a3a3a', -6 + nx * 1.72, 16.3, nz * 1.72, nx ? .05 : 1, 1.6, nz ? .05 : 1);
    // education wing with balconies
    P('box', wall, -2, 3.6, 15, 14, 7.2, 13); roof('flat', 14, 13, 7.2, 0, '', wall); for (let f = 0; f < 2; f++){ for (let i = 0; i < 4; i++) win(-9, 1.8 + f * 3.4, 10 + i * 3, -1, 0, '#f2f0e8'); P('box', 'rail', -9.8, 4.1 + f * 3.4 - 3.4, 15, .04, .9, 12); }
    lot(s - 18, sd, C.E.walk1 + 2, C.E.walk1 + 26, 12, .4);
    lotFrame(s - 9, sd, C.E.walk1 + 2); P('box', '#f2f0e8', 0, 1.4, 0, .4, 2.4, 3.4); P('box', sign('ST. MARK UMC', '#f6f4ea', '#2a2a5a', 'bold 22px Georgia, serif'), -.21, 1.9, 0, .02, .7, 3); P('box', sign('ALL ARE WELCOME', '#1a1a1a', '#f2f2f2', 'bold 18px Arial, sans-serif'), -.21, 1.1, 0, .02, .6, 3);
    liveOak(s + 12, sd * (C.E.walk1 + 8), 1.3, .4, C.dmg);
  },
  // photos 31/32: open ballfield behind a low chain-link fence: red clay infield, tall backstop, dugouts, light poles
  ballfield: (a, b, sd) => { const s = mid(a, b), L = b - a; lotFrame(s, sd, C.E.walk1 + 1.2); fenceRun('chain', 0, -L / 2 + 1, L / 2 - 1, 1.3);
    lotFrame(s, sd, C.E.walk1 + 28); P('plane', '#b8683e', 0, .085, 0, 20, 1, 20, 0, Math.PI / 4, 0); P('plane', '#6f9446', 0, .09, 0, 12.5, 1, 12.5, 0, Math.PI / 4, 0); P('disc', '#b8683e', 0, .095, 0, 1.4, 1, 1.4);
    for (const [x, z] of [[-13.6, 0], [0, 13.6], [13.6, 0], [0, -13.6]]) P('box', '#f4f4f0', x, .1, z, .5, .04, .5, 0, Math.PI / 4, 0);
    for (const y of [1.25, 3.75]){ for (const z of [-2, 0, 2]) P('box', 'chain', -17.5, y, z, .04, 2.5, 2); for (const g of [-1, 1]) for (const k of [0, 1]) P('box', 'chain', -17.5 + .71 * (1 + 2 * k), y, g * (3 + .71 * (1 + 2 * k)), .04, 2.5, 2, 0, g * Math.PI / 4, 0); }
    for (const z of [-3, 3]) P('cyl', '#9aa0a4', -17.5, 2.5, z, .05, 5, .05); for (const z of [-5.84, 5.84]) P('cyl', '#9aa0a4', -14.66, 2.5, z, .05, 5, .05);
    for (const z of [-13, 13]){ P('box', '#3a6a8a', -10, 1.1, z, 2.2, 2.2, 6); P('box', '#2a2c30', -8.9, 1.2, z, .06, 1.4, 5.4); P('box', '#c8ccd0', -10, 2.25, z, 2.6, .1, 6.4); }
    for (let k = 0; k < 4; k++) P('box', '#b9bec2', -20.5 - k * .7, .4 + k * .4, 0, .6, .08, 7);
    for (const z of [-L / 2 + 3, L / 2 - 3]){ P('box', '#6a6e72', 15, 9, z, .4, 18, .4); P('box', '#c8ccd0', 15, 18, z, .6, 1.4, 3); } },
  // photo 33: modern two-story white board-and-batten building, black windows and awnings, black metal stair to the upper floor, sabal palms
  bbmod: (a, b, sd) => { const s = mid(a, b), w = Math.min(22, b - a - 4); lotFrame(s, sd, C.E.walk1 + 7 + 7); P('box', '#f6f6f2', 0, 3.2, 0, 14, 6.4, w); roof('side', 14, w, 6.4, 2.2, 'metal#c8ccd0', '#f6f6f2', .5);
    for (let z = -w / 2 + .6; z < w / 2; z += .6) P('box', '#e4e4de', -7.03, 3.2, z, .05, 6.4, .06);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++){ const z = -w / 2 + (i + .5) * (w - 5) / 5; if (!f && i === 2){ P('box', '#1e2022', -7.06, 1.15, z, .08, 2.3, 1.1); continue; } P('box', '#1e2022', -7.06, 1.9 + f * 3.1, z, .08, 1.7, 1.15); P('box', 'glass', -7.09, 1.9 + f * 3.1, z, .06, 1.5, .95); if (!f) P('box', '#26282a', -7.5, 3, z, .9, .08, 1.5, 0, 0, .3); }
    P('box', '#26282a', -7.6, 2.9, -w / 2 + 2 * (w - 5) / 5 + (w - 5) / 10, 1.3, .1, 2, 0, 0, .25);
    const z0 = w / 2 - 4.4; for (let k = 0; k < 9; k++) P('box', '#1e2022', -7.7, .35 + k * .34, z0 + k * .42, 1.1, .06, .34); P('box', '#1e2022', -7.7, 3.2, w / 2 - .5, 1.2, .08, 1.4); P('box', '#1e2022', -7.1, 4.3, w / 2 - .55, .08, 2.1, 1); seg('#1e2022', -8.25, 1.3, z0, -8.25, 4.2, z0 + 3.6, .04); for (const k of [0, 3, 6, 8.6]) P('box', '#1e2022', -8.25, (.35 + k * .34) / 2 + .5, z0 + k * .42, .05, .35 + k * .34 + 1, .05);
    sabal(s - w / 2 - 2, sd * (C.E.walk1 + 3), C.dmg); sabal(s + w / 2 + 1.5, sd * (C.E.walk1 + 4), 0); for (let z = -w / 2 + 1; z < w / 2 - 5; z += 1.8) { lotFrame(s, sd, C.E.walk1 + 7 + 7); shrub(-7.8, 0, z, .45); } },
  mural: (a, b, sd) => brewery(a, b, sd),
  // photo 37: power-equipment dealer: long dark storefront with an orange band and sign, mowers lined up on the concrete apron
  equip: (a, b, sd) => { const s = mid(a, b), w = Math.min(32, b - a - 3); lotFrame(s, sd, C.E.walk1 + 12 + 7); shopBlock(-7, 0, w, 14, 5, '#2a2c30', {signs:['POWER EQUIPMENT'], signBg:'#2a2c30', signFg:'#ff7a1a'}); P('box', '#e86a1a', -7.08, 4.1, 0, .1, .5, w); P('box', '#e86a1a', -7.6, 3.2, 0, 1.2, .1, w, 0, 0, .12);
    quad(s, sd * (C.E.walk1 + .3), sd * (C.E.walk1 + 12), -w / 2, w / 2, .085, texMat('walk'), 3);
    for (let z = -w / 2 + 2; z < w / 2 - 1; z += 2.3){ const zt = rng() < .5, c = pickA(['#e8741a', '#d8281e', '#e8741a', '#2a7a3a']); P('box', c, -10.5, .5, z, 1.5, .45, 1); P('box', '#1a1a1a', -10.5, .85, z, .7, .35, .6); P('box', '#2a2a2a', -9.9, zt ? .9 : 1.1, z, .08, zt ? .5 : .9, .6); P('box', '#3a3a3a', -11.1, .3, z, .5, .2, 1.2); for (const u of [-.55, .55]){ P('cyl', '#1a1a1a', -10, .28, z + u, .28, .2, .28, 0, 0, Math.PI / 2); P('cyl', '#1a1a1a', -11, .16, z + u, .16, .14, .16, 0, 0, Math.PI / 2); } } },
  artcot: (a, b, sd) => { const s = mid(a, b); resLot(s + 4, sd, 'cott', {noDrive:true, o:{wall:'#e0a8c8'}}); lotFrame(s - 6, sd, C.E.walk1 + 2); for (const z of [-1.4, 1.4]) P('box', '#6a4a2e', 0, 1.6, z, .35, 3.2, .35); P('box', '#6a4a2e', 0, 3.3, 0, .5, .4, 3.8); P('box', '#6a4a2e', 0, 3.7, 0, .3, .3, 3); P('cyl', '#9ab0a8', 2.5, 1, 2.8, .25, 2, .25); P('sph', '#9ab0a8', 2.5, 2.2, 2.8, .3, .3, .3); sabal(s - 9, sd * (C.E.walk1 + 4), C.dmg); },
  stripgreen: (a, b, sd) => { const s = mid(a, b), w = Math.min(38, b - a - 4); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 18, w, .75); lotFrame(s, sd, C.E.walk1 + 18 + 7); shopBlock(-7, 0, w, 14, 4.6, '#f0ece2', {awn:'#1f6a4a', signs:['WINE BAR', 'SALON', 'YOGA', 'DELI', 'PHARMACY'], signBg:'#1f6a4a', signFg:'#f2f0e8', board:1}); },
  gas: (a, b, sd) => {
    const s = mid(a, b), w = Math.min(26, b - a - 4); quad(s, sd * (C.E.walk1 - 2.5), sd * (C.E.walk1 + 30), -w / 2, w / 2, .086, texMat('walk', '#d8d4ca'), 6);
    lotFrame(s, sd, C.E.walk1 + 10);
    for (const z of [-5, 0, 5]) for (const x of [-3, 3]) P('box', '#e8e8e8', x, 2.6, z, .4, 5.2, .4);
    const torn = C.dmg;
    P('box', '#f4f4f2', 0, 5.4, 0, 11, .5, 15); P('box', '#c8282a', -5.55, 5.4, 0, .06, .8, 15); P('box', '#f2c21a', -5.58, 5.05, 0, .06, .14, 15);
    if (torn){ P('box', '#c8282a', -5.4, 4.3, 4, .06, .8, 5, .9, 0, 0); P('box', '#5a5a5a', -5, 5.2, 4.5, 1, .1, 4); }
    for (const z of [-5, 0, 5]){ P('box', '#d8d8d4', 0, .9, z, .8, 1.8, 1.2); P('box', '#c8282a', 0, 1.6, z, .82, .4, 1.22); P('box', '#bdb9ae', 0, .12, z, 1.4, .24, 2.4); }
    lotFrame(s, sd, C.E.walk1 + 24); shopBlock(-4, 0, 16, 8, 4.2, '#e8e4dc', {awn:'#c8282a', signs:['FOOD MART'], signBg:'#c8282a', signFg:'#f2f2f2'});
    lotFrame(s - w / 2 + 1, sd, C.E.walk1 + .8); P('box', '#6a6e72', 0, 3, 0, .3, 6, .3); P('box', sign('GAS  3.19', '#1a1a1a', '#f2c21a', 'bold 28px Arial, sans-serif'), 0, 6, 0, .3, 1.2, 2.8); P('box', sign('NO POWER', '#1a1a1a', '#ff4a3a', 'bold 26px Arial, sans-serif'), 0, 4.9, 0, .3, .8, 2.8);
  },
  daycare: (a, b, sd) => { const s = mid(a, b), w = Math.min(22, b - a - 4); lotFrame(s, sd, C.E.walk1 + 9 + 6); P('box', '#c83a2a', 0, 2, -w / 3, 12, 4, w / 3); P('box', '#3a9a4a', 0, 2, 0, 12, 4, w / 3); P('box', '#f2c21a', 0, 2, w / 3, 12, 4, w / 3); roof('flat', 12, w, 4, 0, '', '#f2efe4'); for (let i = 0; i < 5; i++){ const z = -w / 2 + (i + .5) * w / 5; win(-6, 1.7, z, -1, 0, '#f2efe4', 1.1, 1.6); P('cyl', '#f2efe4', -6.05, 2.6, z, .65, .06, .65, 0, 0, Math.PI / 2); } P('box', sign('LITTLE LEARNERS ACADEMY', '#f2efe4', '#2a4a8a', 'bold 16px Arial, sans-serif'), -6.06, 3.6, 0, .04, .7, 7); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 9, w, .3); },
  salon: (a, b, sd) => { const s = mid(a, b), w = Math.min(22, b - a - 4); lot(s, sd, C.E.walk1 - 1.5, C.E.walk1 + 10, w, .6); lotFrame(s, sd, C.E.walk1 + 10 + 6); shopBlock(-6, 0, w, 12, 4.4, '#d8b048', {awn:'#5a3a22', signs:['SALON', 'NAILS & SPA']}); liveOak(s + w / 2 + 2, sd * (C.E.walk1 + 6), 1.1, .6, C.dmg); },
  mansard: (a, b, sd) => { const s = mid(a, b), w = Math.min(22, b - a - 4); lot(s, sd, C.E.walk1 + .5, C.E.walk1 + 10, w, .5); lotFrame(s, sd, C.E.walk1 + 10 + 7); shopBlock(-7, 0, w, 14, 3.8, 'brk#f0eee8', {glass:true}); P('box', 'metal#3a3a3e', -7.4, 4.6, 0, 1.4, 1.6, w + .4, 0, 0, -.5); },
  patio: (a, b, sd) => { const s = mid(a, b), w = Math.min(24, b - a - 4); lotFrame(s, sd, C.E.walk1 + 12 + 6); shopBlock(-6, 0, w, 12, 4.4, '#f4f2ee', {awn:'#2a2a2a', signs:['GRILL & BAR']}); lotFrame(s, sd, C.E.walk1 + 3); P('plane', '#b8a890', 3, .09, -w / 4, 8, 1, w / 2.2); for (let i = 0; i < 4; i++){ const z = -w / 2 + 2 + i * 2.6, tilt = C.dmg && i === 2; P('cyl', '#3a3a3a', 3, 1.2, z, .04, 2.4, .04, tilt ? 1.3 : 0); P('cone', '#c02828', 3, tilt ? .5 : 2.3, z, 1.2, .5, 1.2, tilt ? 1.3 : 0); P('cyl', '#5a4a3a', 3, .7, z, .5, .05, .5); } lot(s + w / 2 + 5, sd, C.E.walk1 + .5, C.E.walk1 + 14, 8, .7); },
  parkE: (a, b, sd) => { const s = mid(a, b); for (let t = a + 5; t < b - 3; t += rr(3, 6)) pine(t, sd * rr(C.E.walk1 + 22, C.E.walk1 + 34)); lotFrame(s, sd, C.E.walk1 + 14); P('box', '#c8282a', 0, 1.6, -4, 2, .2, 2); for (const [x, z] of [[-1, -5], [1, -5], [-1, -3], [1, -3]]) P('box', '#2a5aa8', x, .8, z, .1, 1.6, .1); seg('#f2c21a', 1, 1.6, -3, 3, .2, -1, .3); P('box', '#f4f2ec', 4, 1.2, 6, 3, 2.4, 4); roof('hip', 3, 4, 2.4, 1, 'shing#5a5a5e', '#f4f2ec'); lotFrame(s + 8, sd, C.E.walk1 + 10); for (const [x, z] of [[-2, -3], [2, -3], [-2, 3], [2, 3]]) P('box', '#6a4a2e', x, 1.3, z, .2, 2.6, .2); roof('side', 5.4, 7.4, 2.6, 1.2, 'metal#4a6a4a', '#6a4a2e', .2); },
  stchris: (a, b, sd) => { const s = mid(a, b); lotFrame(s, sd, C.E.walk1 + 26 + 8); P('box', '#f2f0ea', 0, 3.6, 0, 16, 7.2, 12); roof('front', 16, 12, 7.2, 4.5, 'shing#4a4a4e', '#f2f0ea'); for (let i = 0; i < 4; i++) win(0, 3.2, -6, 0, -1, '#f2f0ea', 1, 3); P('box', '#f2f0ea', -9, 5, -3, 4, 10, 4); P('cone4', '#3a6a5a', -9, 12.5, -3, 3, 5, 3); lotFrame(s - 6, sd, C.E.walk1 + 3); monument(0, 0, "ST. CHRISTOPHER'S", '#f2f0ea', '#2a3a6a'); liveOak(s + 4, sd * (C.E.walk1 + 10), 1.4, .5, C.dmg); },
  carts: (a, b, sd) => {
    // golf-cart and e-bike dealer with two cell towers behind it
    const s = mid(a, b), w = Math.min(22, b - a - 4); lotFrame(s, sd, C.E.walk1 + 12 + 6); shopBlock(-6, 0, w, 12, 4, '#e8e8e4', {awn:'metal#3a5a8a', signs:['GOLF CARTS', 'E-BIKES']}); roof('side', 12, w, 4, 1, 'metal#9aa2aa', '#e8e8e4');
    lotFrame(s, sd, C.E.walk1 + 4); for (let z = -w / 2 + 2; z < w / 2 - 1; z += 2.8){ const col = pickA(['#c8282a', '#f2f2f2', '#2a2a2a', '#2a6ad8']); P('box', col, 0, .6, z, 1.2, .6, 2.4); P('box', '#2a2a2a', 0, 1.9, z, 1.3, .08, 2.2); for (const zz of [-.9, .9]) P('box', '#8a8a8a', 0, 1.25, z + zz, .06, 1.3, .06); }
    const tube = C.dmg ? .9 : .1; P('cyl', '#2a5ad8', -2.5, 1.5, w / 2 - 1, .3, 3, .3, 0, 0, tube); P('sph', '#2a5ad8', -2.5 - Math.sin(tube) * 1.6, 3.1 - (1 - Math.cos(tube)) * 1.6, w / 2 - 1, .35, .35, .35);
    for (const z of [-4, 5]){ lotFrame(s + z, sd, C.E.walk1 + 40); P('cyl', '#b8bcc0', 0, 17, 0, .45, 34, .45); for (const y of [30, 33]){ P('cyl', '#9ea2a6', 0, y, 0, 1.4, .15, 1.4); for (let i = 0; i < 3; i++) P('box', '#e8e8e8', Math.cos(i * 2.1) * 1.3, y + .9, Math.sin(i * 2.1) * 1.3, .3, 1.8, .5, 0, -i * 2.1, 0); } }
  },
  cafe: (a, b, sd) => { const s = mid(a, b); resLot(s, sd, 'cott', {noDrive:true, o:{wall:'#e8d8b0', porch:'full'}}); quad(s - 10, sd * (C.E.walk1 + .3), sd * (C.E.walk1 + 14), -5, 5, .084, texMat('sand'), 4); lotFrame(s + 7, sd, C.E.walk1 + 6); for (let i = 0; i < 3; i++){ P('cyl', '#3a3a3a', 0, 1.2, i * 2.6 - 2.6, .04, 2.4, .04); P('cone', '#c02828', 0, 2.3, i * 2.6 - 2.6, 1.1, .5, 1.1); } P('box', 'rail#c8b090', -1.5, .9, 0, .04, 1.8, 8); pine(s + 10, sd * (C.E.walk1 + 12)); },
  farmiron: (a, b, sd) => { const s = mid(a, b); resLot(s, sd, 'farm', {yard:12, noDrive:true}); lotFrame(s, sd, C.E.walk1 + .3); fenceRun('iron', 0, -(b - a) / 2 + 1, (b - a) / 2 - 1, 1.5); },
  wall: (a, b, sd) => { lotFrame(mid(a, b), sd, C.E.walk1 + 2.5); P('box', '#cfc8b8', 0, 1.1, 0, .3, 2.2, b - a - 2); for (let t = a + 2; t < b - 1; t += rr(5, 8)) magnolia(t, sd * (C.E.walk1 + 5)); },
};
