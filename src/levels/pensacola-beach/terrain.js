// The barrier island Fort Pickens Rd runs along: road and sand shoulders, the dune field on each side
// (heights, widths and how green it is come from the mile tables in route.js), the beach, the surf
// line and the water (Gulf on the left, sound on the right). Also flat pads for lots, and things that
// follow the road: the multi-use path, rail fences, light poles, sand the storm pushed across the lanes.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { at, tp, tr, frame } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { P, fr, strip, ground, TX, flat, tex } from '../12th-avenue/kit.js';
import { miAt, tab, sAt } from './route.js';

export const INL = 1.7;                         // height above the water of the flat ground inside the fort bend
export const SH = 2.2;                         // sand shoulder beside the road
export const edge = rh => ({curb:rh + .2, walk0:rh + .4, walk1:rh + SH});
export const F = sd => sd > 0 ? -1 : 1;        // local z per meter forward along the road, in a lot frame
const NP = 9, _o = new Float32Array(NP), _y = new Float32Array(NP);
const wob = (s, sd) => Math.max(.2, .62 + .45 * Math.sin(s * .083 + sd * 1.7) * Math.cos(s * .031 + sd) + .22 * Math.sin(s * .21 + sd * 4));
export const landAt = (s, sd) => tab(sd < 0 ? 'landL' : 'landR', miAt(s));
// Cross-section on one side at s: offsets from the road center and heights relative to the road surface.
export function prof(s, sd){
  at(s); const h = tp.y, rh = W.rh, m = miAt(s), land = tab(sd < 0 ? 'landL' : 'landR', m), dh = tab(sd < 0 ? 'duneL' : 'duneR', m) * wob(s, sd);
  const b = rh + SH + 2.4, span = Math.max(3, land - SH - 2.4);
  _o[0] = rh; _y[0] = 0; _o[1] = rh + SH; _y[1] = -.04; _o[2] = b; _y[2] = -.3;
  _o[3] = b + span * .22; _y[3] = -.18 + dh * .35;
  _o[4] = b + span * .5; _y[4] = -.12 + dh;
  _o[5] = b + span * .8; _y[5] = -.15 + dh * .4;
  _o[6] = b + span; _y[6] = -h + 1;
  _o[7] = _o[6] + 20; _y[7] = -h - .1;
  _o[8] = _o[7] + 240; _y[8] = -h - 8;
  // inside the bend around the fort there is no shore on the right: the land runs level to a fixed
  // edge (rh + land) and settles to INL above the water, where a flat fill takes over (buildTerrain)
  const w = sd > 0 ? tab('inR', m) : 0;
  if (w > 0) for (let k = 3; k < NP; k++){ const t = (k - 2) / 6, o = b + span * t, y = -.3 + (INL - h + .3) * t * t + dh * (k === 4 ? .6 : k === 5 ? .3 : 0); _o[k] += (o - _o[k]) * w; _y[k] += (y - _y[k]) * w; }
  return h;
}
// Ground height relative to the road at track (s, x): everything placed with fr() is lifted by this.
export function groundY(s, x){
  const ax = Math.abs(x); if (ax <= W.rh + SH) return 0;
  prof(s, x < 0 ? -1 : 1);
  for (let i = 1; i < NP; i++) if (ax <= _o[i]){ const t = (ax - _o[i - 1]) / Math.max(.001, _o[i] - _o[i - 1]); return _y[i - 1] + (_y[i] - _y[i - 1]) * t; }
  return _y[NP - 1];
}

export let PT = null;
export function terrainTextures(){
  if (PT) return PT;
  const noise = (g, w, h, cols, n, sz = 2) => { for (let i = 0; i < n; i++){ g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, sz, sz); } };
  PT = {
    wsand: tex(128, 128, (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); noise(g, w, h, ['#f1eee4', '#ffffff', '#ece8dc', '#f6f3ea'], 2600, 2); noise(g, w, h, ['#ddd8c8', '#e6e1d2'], 260, 3); }, true),
  };
  return PT;
}
const SANDC = new THREE.Color('#f6f3e9'), GRASS = [new THREE.Color('#84a04e'), new THREE.Color('#a09c5c'), new THREE.Color('#739848')], SHLD = new THREE.Color('#ece7d8'), BEACH = new THREE.Color('#fbfaf4'), WET = new THREE.Color('#d2cab2'), BED = new THREE.Color('#58b8ae'), BED2 = new THREE.Color('#3f7f9a');
const _c = new THREE.Color();
export function buildTerrain(){
  const T = W.T, step = 2, LG = W.LG; terrainTextures();
  const mat = new THREE.MeshLambertMaterial({map:PT.wsand, vertexColors:true, flatShading:true});
  for (const sd of [-1, 1]){
    const pos = [], col = [], uv = [], idx = [], rows = [], sh = [], shI = [], fo = [], foI = []; const rim = [];
    for (let i = 0; i <= T.N; i += step){
      const s = i * T.len / T.N; prof(s, sd); const base = pos.length / 3; rows.push(base);
      const mi = miAt(s), veg0 = tab(sd < 0 ? 'vegL' : 'vegR', mi), far = sd < 0 ? tab('farL', mi) : -1, inl = sd > 0 ? tab('inR', mi) : 0;
      if (inl > .99){ if (!rim.length) rim.push(tp.x + tr.x * (_o[NP - 1] + 170), tp.z + tr.z * (_o[NP - 1] + 170)); rim.push(tp.x + tr.x * _o[NP - 1], tp.z + tr.z * _o[NP - 1]); if (i + step > T.N) rim.push(tp.x + tr.x * (_o[NP - 1] + 170), tp.z + tr.z * (_o[NP - 1] + 170)); }
      for (let k = 0; k < NP; k++){
        const veg = k >= 4 && far >= 0 ? far : veg0;
        pos.push(tp.x + tr.x * sd * _o[k], tp.y + _y[k], tp.z + tr.z * sd * _o[k]);
        if (k < 2) _c.copy(SHLD);
        else { const n = .5 + .5 * Math.sin(s * .37 + k * 2.1 + sd) * Math.cos(s * .13 + k), v = Math.min(1, Math.max(0, veg * (k === 2 ? .7 : k === 4 ? .75 : 1.15) + (n - .5) * .5)); _c.copy(SANDC).lerp(GRASS[(i / step + k) % 3 | 0], v);
          if (k >= 6) _c.lerpColors(k === 6 ? BEACH : k === 7 ? WET : sd < 0 ? BED : BED2, _c, inl); }
        col.push(_c.r, _c.g, _c.b); uv.push(_o[k] / 7, s / 7);
      }
      // shallows and the surf line, just above the water
      const q = sh.length / 3; for (const o of [_o[7] - 1.5, _o[7] + 46]) sh.push(tp.x + tr.x * sd * o, .06, tp.z + tr.z * sd * o);
      // foam: the swash line, and on the Gulf side two lines of breakers further out
      const sw = Math.sin(s * .19 + sd) * 1.2, lines = sd < 0 ? [[-2.4 + sw, -.4 + sw], [7 + Math.sin(s * .07) * 2.5, 8.3 + Math.sin(s * .07) * 2.5], [17 + Math.cos(s * .05) * 3, 17.9 + Math.cos(s * .05) * 3]] : [[-1.6 + sw * .4, -.6 + sw * .4]];
      const fq = fo.length / 3; for (const [o0, o1] of lines) for (const o of [_o[7] + o0, _o[7] + o1]) fo.push(tp.x + tr.x * sd * o, .1, tp.z + tr.z * sd * o);
      if (i + step <= T.N && inl < .5){ const quad = (q, n) => sd > 0 ? [q, q + 1, q + n, q + 1, q + n + 1, q + n] : [q, q + n, q + 1, q + 1, q + n, q + n + 1]; shI.push(...quad(q, 2)); lines.forEach((_, k) => { if (k === 0 || Math.sin(s * .045 + k * 2) > -.2) foI.push(...quad(fq + k * 2, lines.length * 2)); }); }
    }
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < NP - 1; k++){
      const a = rows[r] + k, b = rows[r + 1] + k;
      if (sd > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.noShadow = true; LG.add(m);
    if (rim.length > 4){   // the flat fill inside the bend: a fan from the middle of the chord that closes the rim
      const n = rim.length / 2, mx = (rim[0] + rim[2 * n - 2]) / 2, mz = (rim[1] + rim[2 * n - 1]) / 2, fp = [mx, INL - .04, mz], fc = [], fi = [], fu = [mx / 7, mz / 7];
      _c.copy(SANDC).lerp(GRASS[0], .8); fc.push(_c.r, _c.g, _c.b);
      for (let k = 0; k < n; k++){ fp.push(rim[2 * k], INL - .04, rim[2 * k + 1]); _c.copy(SANDC).lerp(GRASS[k % 3], .7 + .25 * Math.sin(k * .7)); fc.push(_c.r, _c.g, _c.b); fu.push(rim[2 * k] / 7, rim[2 * k + 1] / 7); if (k) fi.push(0, k + 1, k); }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(fi); fg.computeVertexNormals();
      const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({map:PT.wsand, vertexColors:true, side:THREE.DoubleSide})); fm.frustumCulled = false; fm.receiveShadow = true; fm.userData.noShadow = true; LG.add(fm);
    }
    for (const [p, ix, c, op] of [[sh, shI, sd < 0 ? '#9fe6d6' : '#7fc0c8', .55], [fo, foI, '#ffffff', .9]]){
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setIndex(ix); g2.computeVertexNormals();
      const m2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:op, side:THREE.DoubleSide, depthWrite:false})); m2.frustumCulled = false; m2.userData.noShadow = true; m2.renderOrder = 1; LG.add(m2);
    }
  }
  // the Gulf and the sound (one sheet of water; the shallows above tint the Gulf side emerald)
  let cx = 0, cz = 0; for (const p of T.P){ cx += p.x; cz += p.z; } cx /= T.P.length; cz /= T.P.length;
  const w = new THREE.Mesh(new THREE.PlaneGeometry(6400, 5200, 1, 1), new THREE.MeshLambertMaterial({color:'#2f86a4', emissive:'#0f3a4c'})); w.rotation.x = -Math.PI / 2; w.position.set(cx, 0, cz); w.frustumCulled = false; w.userData.noShadow = true; LG.add(w); W.pbWater = w;
}

// The road with its markings and white-sand shoulders; the concrete multi-use path on the sound side through town.
export function buildRoad(){
  const rh = W.rh, len = W.T.len, a = -40, b = len + 40;
  strip(a, b, -rh, rh, 0, '#ffffff', TX.asph, 2, 5);
  strip(a, b, -.2, -.08, .013, '#d8b23a'); strip(a, b, .08, .2, .013, '#d8b23a');
  strip(a, b, -rh + .3, -rh + .42, .013, '#e2e2da'); strip(a, b, rh - .42, rh - .3, .013, '#e2e2da');
  for (const sd of [-1, 1]) strip(a, b, sd * rh, sd * (rh + SH), .02, '#f4f1e6', PT.wsand, 1, 4);
  strip(sAt(.16), sAt(2.44), rh + 4.4, rh + 7, -.1, '#ffffff', TX.walk, 1, 4);
  // zebra crosswalks where the photos show them (resort, towers, gas station, Park West), worn thin
  for (const m of [.47, 1.2, 1.345, 1.8, 2.395]){ const s = sAt(m); for (let x = -rh + .9; x < rh - .4; x += 1.25){ fr(s, x); P('box', pickA(['#e2e2da', '#d4d4cc', '#c8c8c2']), 0, .014, 0, .62, .012, 3); } for (const sd of [-1, 1]){ fr(s - 4, sd * (rh + 1.2)); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', '#c6e03a', 0, 2.2, 0, .62, .62, .03, 0, 0, Math.PI / 4); } }
  // the divided start by the Casino Beach lot: a short raised median strip (photo 6), left of the lanes
  strip(-30, sAt(.05), -rh - 2.2, -rh - .9, .1, '#b9b6a8');
}
const MAT = {};
// A flat patch of ground in the lot frame on side sd: from offset xa to xb, v0..v1 along the road (forward +).
export function pad(s, sd, xa, xb, v0, v1, tx = 'lot', y = .07, tint = '#ffffff'){
  frame(s, 0); const w = Math.abs(xb - xa), l = Math.abs(v1 - v0), g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 9.6, u.getY(i) * l / 9.6);
  g.translate(sd * (xa + xb) / 2, y + groundY(s, sd * (xa + xb) / 2), -(v0 + v1) / 2); g.applyMatrix4(FR);
  const map = TX[tx] || PT[tx], k = tx + tint; ground(g, MAT[k] ||= (map ? new THREE.MeshLambertMaterial({map, color:tint}) : flat(tx)));
}
// Split-rail dune fence along offset x (posts and two rails); the storm took some panels.
export function railFence(s0, s1, x, dmg = 1){
  for (let s = s0; s < s1; s += 2.6){ fr(s, x); const gone = dmg && rng() < .16; P('box', '#8a7a62', 0, .55, 0, .14, 1.1, .14, 0, 0, gone ? rr(-.4, .4) : 0); if (gone){ if (rng() < .5) P('box', '#9a8a70', rr(-.6, .6), .06, -1.3, .1, .08, 2.5, 0, rr(-.5, .5), 0); continue; } for (const y of [.45, .9]) P('box', '#9a8a70', 0, y, -1.3, .07, .1, 2.6); }
}
// Slatted sand fence (the low wooden kind that builds dunes), leaning and half buried.
export function sandFence(s0, s1, x){ for (let s = s0; s < s1; s += 2.4){ if (rng() < .2) continue; fr(s, x); P('box', 'picket#b09a78', 0, .45, -1.2, .04, .9, 2.4, 0, 0, rr(-.35, .35)); } }
// Street light: gray pole with an arm over the road (a few lean or lost their heads).
export function lightPole(s, x, dmg = 1){
  const sd = Math.sign(x); fr(s, x); const lean = dmg && rng() < .25 ? rr(-.3, .3) : 0;
  P('cyl', '#9a9ea2', 0, 4.2 * Math.cos(lean), -4.2 * Math.sin(lean), .09, 8.4, .09, lean, 0, 0);
  const ty = 8.3 * Math.cos(lean), tz = -8.3 * Math.sin(lean); P('box', '#9a9ea2', -sd * 1.1, ty, tz, 2.2, .08, .08, lean, 0, sd * .12); if (!(dmg && rng() < .2)) P('box', '#c8ccd0', -sd * 2.1, ty + .1, tz, .7, .14, .3, lean);
}
// White sand blown and washed across the pavement between s0 and s1: drifts on the Gulf-side lane edge
// (how far in is 'reach' meters), thin fans further out, and tire tracks left clear in the middle.
export function overwash(s0, s1, sd, reach = 1.6, dens = 1){
  const rh = W.rh;
  for (let s = s0; s < s1; s += rr(1.2, 2.6) / dens){
    const r = reach * rr(.5, 1.2); fr(s, sd * (rh - r * .45));
    P('disc', pickA(['#f6f3e9', '#f1eee2', '#fbfaf4']), 0, .03 + rng() * .01, 0, r, 1, rr(1.4, 3.2), 0, rr(-.3, .3), 0);
    if (rng() < .35) P('sph', '#f6f3e9', sd * r * .7, -.02, rr(-1, 1), r * .8, rr(.1, .2), rr(1.2, 2.4));
    if (rng() < .3 * dens){ fr(s, sd * rr(-1, rh - r)); P('disc', '#f3f0e6', 0, .028, 0, rr(.3, .9), 1, rr(.8, 2.4), 0, rr(-.5, .5), 0); }
  }
}
