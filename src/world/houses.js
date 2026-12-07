// Reusable house kit: Pensacola house styles plus storm damage, built from instanced primitives.
//
//   houseAt(s, side, spec)    builds one house on the lot at s (meters along the street) on side -1/+1
//   randomHouse(r, opts)      makes a spec from a random function r() in [0,1)
//   house(s, side)            what world/level.js calls: a random house, stable per lot
//
// A street rebuild (e.g. from Street View) can write its own specs, e.g.
//   houseAt(120, 1, {...randomHouse(seeded(5)), style:'craftsman', wall:'#b9d3c8', storm:{tarp:true}})
// or call the parts (gableRoof, porch, windowAt, car, fenceRun, mailbox) inside its own frame.
//
// Spec fields (all optional except style; randomHouse fills everything):
//   style     'bungalow' (side gable, full porch) | 'craftsman' (front gable, gabled porch, brackets)
//             | 'ranch' (low hip roof, brick, garage) | 'folk' (2-story, wraparound porch) | 'cottage' (narrow, raised, metal roof)
//   w, d      width along the street, depth (m);  h: wall height per floor;  floors: 1 | 2
//   raise     floor height above grade (raised on piers with lattice when > .4)
//   setback   distance from the curb to the front wall (m)
//   wall, trim, roof, door   '#hex' colors;  siding 'sid' | 'bnb' | 'brk';  roofMat 'shg' | 'mtl' | null (flat color)
//   lit       some windows glow (generator running)
//   drive     driveway side -1/0/+1 along the street;  car: '#hex' or null;  mailbox: bool
//   storm     {tarp, boarded:0..1, shutters, awning:'down'|'hang'|null, holes:n, limb, gutter, xcode, fence:'down'|'lean'|'up'|null, yard:n}
import { W } from '../state.js';
import { seeded } from '../rng.js';
import { put } from '../render/batch.js';
import { MSGS } from '../render/materials.js';
import { frame } from './track.js';
import { skin } from './skins.js';

export const HOUSE_STYLES = ['bungalow', 'craftsman', 'ranch', 'folk', 'cottage'];
export const HOUSE_WALLS = ['#e8dcb5', '#b9d3c8', '#e6b9a3', '#f0eee6', '#a9c2d9', '#e9d27a', '#c9c4b5', '#8fa69a', '#d9c2e0'];
export const HOUSE_ROOFS = ['#5b4a40', '#4a4c54', '#6e6a62', '#7a3b2e', '#556052'];
export const CAR_COLORS = ['#c8ccd2', '#2a2f3a', '#8a1f22', '#f0f0ec', '#2d4f7a', '#5a5f52', '#b8a27a'];
const TRIM = '#f2f0e8', CONC = '#c9c5b8', TARP = '#2f6fd6';

// ---- house-space put: u = toward the street (front wall at u = d/2), y up, v = along the street.
let S = 1;
function hp(g, c, u, y, v, su, sy, sv, rx = 0, ry = 0, rz = 0){ put(g, c, -S * u, y, v, su, sy, sv, rx, -S * ry, -S * rz); }

// ---- parts (call inside a house frame set by houseAt, or after setHouseFrame) ----
export function setHouseFrame(s, side, centerX){ S = side; frame(s, centerX); }

// Gable roof over a box footprint du x dv whose top is at y0. ridge: 'v' (side gable, ridge along street) or 'u' (front gable).
// Returns onSlab(k, t, c, lift, su, sy, sv, col): place a thing flat on slab k (-1/+1) at t (0 ridge .. 1 eave), c across.
export function gableRoof(cu, cv, y0, du, dv, pitch, ridge, roof, roofMat, gableCol, over = .45){
  const alongU = ridge === 'u', span = alongU ? dv : du, len = alongU ? du : dv, hs = span / 2, ph = hs * pitch, a = Math.atan(pitch), th = .14;
  if (alongU) hp('prism', gableCol, cu, y0 + ph / 2, cv, span, ph, len, 0, Math.PI / 2, 0);
  else hp('prism', gableCol, cu, y0 + ph / 2, cv, span, ph, len);
  const L = (hs + over) / Math.cos(a) + .1, mat = roofMat ? skin(alongU ? roofMat + 'v' : roofMat, roof) : roof;
  const slab = (k, t, c, lift, su, sy, sv, col) => {
    const d = t * (hs + over), off = th + lift + sy / 2, o1 = d + Math.sin(a) * off, y = y0 + ph - d * pitch + Math.cos(a) * off;
    if (alongU) hp('box', col, cu + c, y, cv + k * o1, su, sy, sv, k * a, 0, 0);
    else hp('box', col, cu + k * o1, y, cv + c, su, sy, sv, 0, 0, -k * a);
  };
  for (const k of [-1, 1]){
    const d = (hs + over) / 2 - .05, o1 = d + Math.sin(a) * th / 2, y = y0 + ph - d * pitch + Math.cos(a) * th / 2;
    if (alongU) hp('box', mat, cu, y, cv + k * o1, len + over * 1.2, th, L, k * a, 0, 0);
    else hp('box', mat, cu + k * o1, y, cv, L, th, len + over * 1.2, 0, 0, -k * a);
  }
  if (alongU) hp('box', roof, cu, y0 + ph + .08, cv, len + over * 1.2, .1, .22); else hp('box', roof, cu, y0 + ph + .08, cv, .22, .1, len + over * 1.2);
  return { slab, ph, a };
}
export function hipRoof(cu, cv, y0, du, dv, h, roof, over = .45){
  hp('pyr', roof, cu, y0 + h / 2, cv, (du + over * 2) / 1.414, h, (dv + over * 2) / 1.414);
  hp('box', roof, cu, y0 + .05, cv, du + over * 2, .1, dv + over * 2);
}
// A window on the front (face 'u') or a side wall (face 'v', sgn = which side). cover: null | 'ply' | 'msg' | 'shut' | 'lit'
export function windowAt(face, sgn, pu, pv, y, w = 1, h = 1.45, cover = null){
  const k = cover === 'ply' ? skin('ply') : cover === 'msg' ? 'ply' + ((pu * 7 + pv * 13 + y) & 7) % MSGS.length : cover === 'shut' ? skin('shut') : cover === 'lit' ? skin('winlit') : skin('win');
  const big = cover === 'ply' || cover === 'msg' || cover === 'shut' ? 1.12 : 1;
  if (face === 'u') hp('box', k, pu, y, pv, .08, h * big, w * big); else hp('box', k, pu, y, pv, w * big, h * big, .08);
}
// Porch deck across the front from v0 to v1, depth pd, floor at y; with posts, rail and steps at stepV.
export function porch(du, y, v0, v1, pd, postH, stepV, piers = true){
  const cu = du / 2 + pd / 2, w = v1 - v0, cv = (v0 + v1) / 2;
  hp('box', '#8a7f72', cu, y - .08, cv, pd, .16, w);
  if (y > .35) hp('box', skin('lat'), du / 2 + pd - .02, y / 2 - .08, cv, .04, y - .16, w);
  const n = Math.max(2, Math.round(w / 2.6)), posts = [];
  for (let i = 0; i <= n - 1; i++) posts.push(v0 + .2 + i * (w - .4) / (n - 1));
  for (const pv of posts){
    if (piers){ hp('box', skin('brk', '#b0634a'), du / 2 + pd - .25, y + .5, pv, .46, 1, .46); hp('box', TRIM, du / 2 + pd - .25, y + 1 + (postH - 1) / 2, pv, .24, postH - 1, .24); }
    else hp('box', TRIM, du / 2 + pd - .25, y + postH / 2, pv, .16, postH, .16);
  }
  for (let i = 0; i < posts.length - 1; i++){
    const a = posts[i] + .25, b = posts[i + 1] - .25; if (stepV > a - .6 && stepV < b + .6) continue;
    hp('box', skin('rail'), du / 2 + pd - .25, y + .45, (a + b) / 2, .05, .8, b - a);
  }
  for (let k = 0, steps = Math.max(1, Math.round(y / .2)); k < steps; k++) hp('box', CONC, du / 2 + pd + .2 + k * .3, (steps - k) * y / steps / 2, stepV, .3 + k * .02, (steps - k) * y / steps, 1.4);
}
// Simple low-poly car parked with its nose pointing toward the house (u), in house space.
export function car(cu, cv, color, ang = 0){
  hp('box', color, cu, .55, cv, 4.3, .62, 1.75, 0, ang, 0);
  hp('box', color, cu - .2, 1.08, cv, 2.2, .5, 1.6, 0, ang, 0);
  hp('box', skin('glass'), cu - .2, 1.08, cv, 2.0, .44, 1.64, 0, ang, 0);
  hp('box', skin('glass'), cu - .2, 1.08, cv, 2.24, .4, 1.4, 0, ang, 0);
  for (const a of [-1.35, 1.35]) for (const b of [-.8, .8]) hp('cyl', '#18181a', cu + a * Math.cos(ang) - b * Math.sin(ang), .33, cv + b * Math.cos(ang) + a * Math.sin(ang), .33, .22, .33, Math.PI / 2, ang, 0);
}
// Fence along v = pv from u0 to u1. state 'up' | 'lean' | 'down'
export function fenceRun(pv, u0, u1, state = 'up', key = 'fen'){
  const n = Math.max(1, Math.round((u1 - u0) / 2.4)), seg = (u1 - u0) / n, h = key === 'pick' ? 1 : 1.8;
  for (let i = 0; i < n; i++){
    const cu = u0 + seg * (i + .5), mid = i === (n >> 1);
    if (state === 'down' && mid) hp('box', skin(key), cu + .3, .08, pv + .9, seg, .05, h, Math.PI / 2 - .1, 0, 0);
    else if (state === 'lean' && mid) hp('box', skin(key), cu, h / 2 - .1, pv + .35, seg, h, .05, -.45, 0, 0);
    else hp('box', skin(key), cu, h / 2, pv, seg, h, .05);
    hp('box', '#7a5a3a', u0 + seg * i, h / 2 + .05, pv, .1, h + .1, .1);
  }
  hp('box', '#7a5a3a', u1, h / 2 + .05, pv, .1, h + .1, .1);
}
export function mailbox(cu, cv){ hp('box', '#6b5135', cu, .55, cv, .1, 1.1, .1); hp('box', '#2a2a2e', cu, 1.15, cv, .5, .22, .22); hp('box', '#d0302a', cu - .05, 1.3, cv + .12, .14, .1, .03); }
export function shrub(cu, y, cv, r, col = '#2f5a2a'){ hp('ico', col, cu, y + r * .55, cv, r, r * .75, r); }
// Spray-painted search code on a wall
export function xcode(cu, y, cv){ hp('box', skin('xcode'), cu, y, cv, .02, .8, .8); }
// Downed branch resting on a roof slab (pass the onSlab function from gableRoof)
function roofLimb(slab, k, len){
  slab(k, .45, 0, .1, 2.6, .22, .22, skin('bark')); slab(k, .55, len * .2, .15, .2, .2, 1.6, skin('bark'));
  slab(k, .35, -len * .25, .3, 1.2, .6, 1.4, skin('leaf')); slab(k, .6, len * .3, .25, 1.4, .5, 1.6, skin('leaf'));
}

// ---- specs ----
export function randomHouse(r, opts = {}){
  const pick = a => a[r() * a.length | 0], ch = p => r() < p;
  const style = opts.style || pick(['bungalow', 'bungalow', 'craftsman', 'craftsman', 'ranch', 'folk', 'cottage']);
  const sp = { style, floors:1, h:2.9, raise:.7, siding:'sid', roofMat:'shg', trim:TRIM, wall:pick(HOUSE_WALLS), roof:pick(HOUSE_ROOFS), door:pick(['#5a3520', '#2d4f6a', '#8a2a24', '#2f4a32', '#f2f0e8']) };
  if (style === 'bungalow'){ sp.w = 6.6 + r() * .8; sp.d = 8 + r() * 2; sp.raise = .6 + r() * .4; }
  if (style === 'craftsman'){ sp.w = 6.2 + r() * .8; sp.d = 9 + r() * 2; sp.raise = .7 + r() * .4; if (ch(.3)) sp.siding = 'bnb'; }
  if (style === 'ranch'){ sp.w = 7 + r() * .4; sp.d = 7.5 + r() * 1.5; sp.raise = .25; sp.h = 2.6; sp.siding = ch(.6) ? 'brk' : 'sid'; if (sp.siding === 'brk') sp.wall = pick(['#b0634a', '#c08a6a', '#d8c8b0', '#9a5a4a']); sp.roofMat = null; }
  if (style === 'folk'){ sp.w = 6.8 + r() * .4; sp.d = 8 + r() * 1.5; sp.floors = 2; sp.raise = .8; sp.wall = pick(['#f0eee6', '#e8dcb5', '#b9d3c8', '#a9c2d9']); }
  if (style === 'cottage'){ sp.w = 5 + r() * .8; sp.d = 9 + r() * 2; sp.raise = 1 + r() * .3; sp.roofMat = 'mtl'; sp.roof = pick(['#b8bcc0', '#c8ccd0', '#8a8e92']); }
  sp.setback = 6 + r() * 3; sp.lit = !!opts.lit && ch(.3);
  sp.drive = ch(.75) ? (ch(.5) ? -1 : 1) : 0; sp.car = sp.drive && ch(.6) ? pick(CAR_COLORS) : null; sp.mailbox = ch(.7);
  const hit = opts.damage ?? .6; // 0 = barely touched, 1 = everything at once
  sp.storm = {
    tarp:ch(.45 * hit + .1), boarded:ch(.55) ? r() * hit + .2 : 0, shutters:ch(.25), awning:ch(.35 * hit) ? (ch(.5) ? 'down' : 'hang') : null,
    holes:ch(.6 * hit) ? 1 + (r() * 4 | 0) : 0, limb:ch(.2 * hit), gutter:ch(.3 * hit), xcode:ch(.12 * hit), fence:ch(.6) ? pick(['up', 'up', 'lean', 'down']) : null, yard:2 + (r() * 5 * hit | 0)
  };
  return sp;
}

// ---- builder ----
export function houseAt(s, side, sp){
  const rh = W.rh, st = sp.storm || {}, D = sp.d || 8, Wd = sp.w || 6.5, fl = sp.floors || 1, H = (sp.h || 2.9) * fl, y0 = sp.raise ?? .7, top = y0 + H;
  const setback = sp.setback ?? 7, Xc = rh + setback + D / 2;
  setHouseFrame(s, side, side * Xc);
  let n = 0; const rr = () => ((Math.sin(s * 12.9898 + (n++) * 78.233 + side * 3.7) * 43758.5453) % 1 + 1) % 1; // cheap stable noise for small choices
  const wallK = sp.siding === 'brk' ? skin('brk', sp.wall) : skin(sp.siding || 'sid', sp.wall), trim = sp.trim || TRIM;
  const cover = () => { if (sp.lit && rr() < .35) return 'lit'; if (st.boarded && rr() < st.boarded) return st.shutters ? 'shut' : rr() < .35 ? 'msg' : 'ply'; return null; };

  // foundation and walls
  if (y0 > .4){
    hp('box', '#2a2622', 0, y0 / 2, 0, D - .2, y0, Wd - .2);
    hp('box', skin('lat'), D / 2 - .06, y0 / 2, 0, .04, y0, Wd - .4);
    for (const v of [-Wd / 2 + .2, 0, Wd / 2 - .2]) hp('box', skin('brk', '#b0634a'), D / 2 - .2, y0 / 2, v, .4, y0, .4);
  } else hp('box', '#9a958a', 0, y0 / 2, 0, D + .1, y0, Wd + .1);
  hp('box', wallK, 0, y0 + H / 2, 0, D, H, Wd);
  hp('box', trim, D / 2 + .02, y0 + .08, 0, .04, .16, Wd + .02); // skirt board
  for (const v of [-1, 1]) hp('box', trim, D / 2 - .06, y0 + H / 2, v * (Wd / 2 - .06), .16, H, .16); // corner boards
  if (fl === 2) hp('box', trim, D / 2 + .03, y0 + H / 2, 0, .06, .14, Wd);

  // roof
  let roof, slabK = 1;
  if (sp.style === 'ranch') hipRoof(0, 0, top, D, Wd, 1.5, sp.roof);
  else if (sp.style === 'craftsman' || sp.style === 'cottage') roof = gableRoof(0, 0, top, D, Wd, sp.style === 'cottage' ? .9 : .5, 'u', sp.roof, sp.roofMat, sp.style === 'craftsman' ? skin('sid', trim) : wallK, .55);
  else roof = gableRoof(0, 0, top, D, Wd, sp.style === 'folk' ? .75 : .55, 'v', sp.roof, sp.roofMat, wallK, .5);
  if (roof){
    slabK = rr() < .5 ? -1 : 1;
    if (st.tarp){ const ru = roof.ph; roof.slab(slabK, .5, rr() - .5, .01, sp.style === 'craftsman' || sp.style === 'cottage' ? 4.2 : 2.6, .04, sp.style === 'craftsman' || sp.style === 'cottage' ? 2.4 : 4.4, TARP); for (const t of [.2, .5, .8]) roof.slab(slabK, t, 0, .05, ru > 0 && (sp.style === 'craftsman' || sp.style === 'cottage') ? 4.4 : .12, .08, sp.style === 'craftsman' || sp.style === 'cottage' ? .12 : 4.6, '#c9b27a'); }
    for (let i = 0; i < (st.holes || 0); i++){ const k = st.tarp ? -slabK : (rr() < .5 ? -1 : 1), t = .2 + rr() * .6, c = (rr() - .5) * (sp.style === 'craftsman' || sp.style === 'cottage' ? D * .7 : Wd * .7); roof.slab(k, t, c, .0, .7, .03, .6, rr() < .5 ? '#3a3530' : '#b08a5a'); }
    if (st.limb) roofLimb(roof.slab, st.tarp ? -slabK : slabK, Wd);
    if (sp.style === 'craftsman') for (const v of [-1, 1]) hp('box', trim, D / 2 - .1, top + .25, v * (Wd / 2 + .3), .12, .7, .12, v * .7, 0, 0); // knee braces
  } else if (st.tarp){ hp('box', TARP, D / 4, top + .55, (rr() - .5) * 2, D * .35, .04, Wd * .45, 0, 0, -.55); }
  if (rr() < .35 && sp.style !== 'cottage') hp('box', skin('brk', '#9a5040'), -D * .2, top + 1.6, -Wd / 2 + .6, .7, 3.4, .7); // chimney

  // porch, door, steps
  const doorV = sp.style === 'cottage' || sp.style === 'craftsman' ? Wd * .22 : (rr() < .5 ? -1 : 1) * Wd * .12;
  if (sp.style === 'bungalow' || sp.style === 'folk'){
    porch(D, y0, -Wd / 2, Wd / 2, 2.4, 2.5, doorV, sp.style === 'bungalow');
    hp('box', sp.roof, D / 2 + 1.3, y0 + 2.6, 0, 2.8, .12, Wd + .4, 0, 0, -.25);
    if (sp.style === 'folk'){ hp('box', skin('rail'), D / 2 + 2.35, y0 + 3.1, 0, .05, .8, Wd - .4); }
  } else if (sp.style === 'craftsman'){
    porch(D, y0, -Wd / 2 + .4, Wd / 2 - .4, 2.6, 2.6, doorV, true);
    gableRoof(D / 2 + 1.3, 0, y0 + 2.6, 2.8, Wd - .4, .5, 'u', sp.roof, sp.roofMat, skin('sid', trim), .3);
  } else if (sp.style === 'cottage'){
    porch(D, y0, doorV - 1.4, doorV + 1.4, 1.8, 2.4, doorV, false);
    hp('box', sp.roofMat ? skin('mtl', sp.roof) : sp.roof, D / 2 + 1, y0 + 2.5, doorV, 2.2, .1, 3.2, 0, 0, -.3);
  } else {
    for (let k = 0; k < 2; k++) hp('box', CONC, D / 2 + .35 + k * .3, (2 - k) * y0 / 4, doorV, .35, (2 - k) * y0 / 2, 1.4);
    hp('box', sp.roof, D / 2 + .5, y0 + 2.4, doorV, 1, .1, 1.8, 0, 0, -.3);
  }
  hp('box', sp.door || '#5a3520', D / 2 + .04, y0 + 1.05, doorV, .08, 2.1, .95);
  hp('box', skin('win'), D / 2 + .09, y0 + 1.65, doorV, .02, .5, .62);
  hp('box', trim, D / 2 + .05, y0 + 1.05, doorV, .06, 2.3, 1.15);

  // windows: front then sides, every floor
  for (let f = 0; f < fl; f++){
    const wy = y0 + 1.55 + f * (sp.h || 2.9);
    const front = sp.style === 'ranch' ? [-Wd * .3, Wd * .3] : sp.style === 'cottage' ? [-Wd * .22] : [-Wd * .3, Wd * .3];
    for (const v of front){ if (f === 0 && Math.abs(v - doorV) < 1.2) continue; const c = cover();
      if (sp.style === 'craftsman' && f === 0 && c !== 'shut'){ windowAt('u', 1, D / 2 + .05, v - .48, wy, .9, 1.45, c); windowAt('u', 1, D / 2 + .05, v + .48, wy, .9, 1.45, c); }
      else windowAt('u', 1, D / 2 + .05, v, wy, 1, 1.45, c); }
    if (f === 1) windowAt('u', 1, D / 2 + .05, doorV, wy, 1, 1.45, cover());
    for (const sg of [-1, 1]) for (const u of [D * .28, -D * .2]) windowAt('v', sg, u, sg * (Wd / 2 + .05), wy, 1, 1.45, cover());
    if (sp.style === 'craftsman' && f === 0) hp('box', skin('win'), D / 2 + .06, top + .55, 0, .06, .45, .9); // attic vent window
  }
  if (sp.style === 'ranch'){ const gv = -Math.sign(doorV || 1) * Wd * .32; hp('box', skin('sid', '#efefe8'), D / 2 + .05, y0 + 1.05, gv, .08, 2.1, 2.5); }

  // storm extras on the house
  if (st.awning){ const v = Wd * .3 * (rr() < .5 ? -1 : 1), wy = y0 + 2.5;
    if (st.awning === 'hang') hp('box', 'awn', D / 2 + .5, wy - .7, v, .06, 1.5, 1.6, 0, 0, .25);
    else hp('box', 'awn', D / 2 + 1.6, .25, v + .3, 1.8, .05, 1.6, 0, .4, .2); }
  if (st.gutter){ const v = (rr() < .5 ? -1 : 1) * (Wd / 2); hp('cyl', '#d8d8d0', D / 2 + 1, top / 2, v, .06, Math.hypot(top, 2), .06, 0, 0, -Math.atan2(2, top)); }
  if (st.xcode) xcode(D / 2 + .07, y0 + 1.6, doorV + (doorV > 0 ? -1.2 : 1.2));
  if (sp.lit) hp('box', '#3a3d42', -D / 2 + 1, .4, Wd / 2 + .6, .9, .7, .6); // generator out back

  // yard: driveway + car, walk, mailbox, shrubs, fence, small debris
  const curbU = Xc - rh - .4, swU = Xc - rh - 3.1;
  if (sp.drive){ const dv = sp.drive * (Wd / 2 + 1.7), len = curbU + D / 2 - 1;
    hp('box', CONC, curbU - len / 2, .045, dv, len, .03, 2.8);
    if (sp.car) car(D / 2 + 1.8, dv, sp.car, (rr() - .5) * .1); }
  const walkLen = swU - D / 2 - 2.4;
  if (walkLen > .5 && sp.style !== 'ranch') hp('box', CONC, D / 2 + 2.4 + walkLen / 2, .04, doorV, walkLen, .03, 1.1);
  if (sp.mailbox) mailbox(swU - 1.1, sp.drive ? sp.drive * (Wd / 2 + .3) : -Wd / 2);
  for (let i = 0, nS = 2 + (rr() * 3 | 0); i < nS; i++){ const v = -Wd / 2 + .6 + rr() * (Wd - 1.2); if (Math.abs(v - doorV) > 1) shrub(D / 2 + (sp.style === 'ranch' || sp.style === 'cottage' ? .5 : 2.9), 0, v, .5 + rr() * .4, rr() < .5 ? '#2f5a2a' : '#3d6b30'); }
  if (st.fence){ const fv = (sp.drive ? -sp.drive : 1) * (Wd / 2 + 1.3); fenceRun(fv, -D / 2 - 1, D / 2 - 1.5, st.fence, rr() < .25 ? 'pick' : 'fen'); }
  for (let i = 0; i < (st.yard || 0); i++){ const u = D / 2 + 1 + rr() * (swU - D / 2 - 1.5), v = (rr() - .5) * Wd, k = rr();
    if (k < .4) hp('box', rr() < .5 ? '#6b4a3a' : '#c8a165', u, .06, v, .2 + rr() * .6, .06, .3 + rr() * 1.4, 0, rr() * 3, 0);
    else if (k < .7) hp('box', skin('leaf'), u, .12, v, 1, .02, 1, 0, rr() * 3, 0);
    else hp('box', '#3a3a3a', u, .05, v, .4, .05, .5, 0, rr() * 3, 0); }
  return Xc;
}

// Random house on a lot; the look is fixed by (level, s, side), independent of the level's rng stream.
export function house(s, side){
  const r = seeded((W.seed + 1) * 7919 + Math.round(s * 10) * 31 + (side > 0 ? 1 : 0));
  return houseAt(s, side, randomHouse(r, { lit:!!(W.level && W.level.head) }));
}
