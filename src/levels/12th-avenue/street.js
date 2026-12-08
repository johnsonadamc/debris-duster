// The street itself: curbs, grass verges, sidewalks, lawns, cross streets with their curbs and
// sidewalks, lane markings, crosswalks, stop and street-name signs, traffic signals (dark after
// the storm, with temporary stop signs), and the utility poles with their wires.
import * as THREE from 'three';
import { W } from '../../state.js';
import { rng, rr } from '../../rng.js';
import { at, tp, tf, tr, frame } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { P, seg, fr, strip, flat, TX, ROADV, signMat, defMat, tex, ground } from './kit.js';

// Offsets from the road center (m). The real 12th Ave: ~9 m curb to curb, 2 m grass verge, 1.5 m walk.
export const LAY = {curb:.2, verge:2.2, walk:1.5};
export const edge = rh => ({curb:rh + LAY.curb, walk0:rh + LAY.curb + LAY.verge, walk1:rh + LAY.curb + LAY.verge + LAY.walk});

// A flat rectangle in the track frame at s: x from xa to xb, z from za to zb (local), UVs in meters / rep.
export function quad(s, xa, xb, za, zb, y, mat, rep = 4, face = 0){
  frame(s, 0, 0, face);
  const g = new THREE.PlaneGeometry(Math.abs(xb - xa), Math.abs(zb - za)).rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.abs(xb - xa) / rep, uv.getY(i) * Math.abs(zb - za) / rep);
  g.translate((xa + xb) / 2, y, (za + zb) / 2); g.applyMatrix4(FR);
  ground(g, mat);
}
const TM = {};
export const texMat = (name, col = '#ffffff') => TM[name + col] || (TM[name + col] = new THREE.MeshLambertMaterial({color:col, map:TX[name]}));

// Frontage spans between intersections: [{a, b}], with the corner clearance taken off.
export function spans(XS, len){
  const out = []; let a = -30;
  for (const x of XS){ const b = x.s - x.hw - .2; if (b > a + 1) out.push({a, b}); a = x.s + x.hw + .2; }
  out.push({a, b:len + 40}); return out;
}
export const inX = (XS, s, pad = 0) => XS.find(x => Math.abs(s - x.s) < x.hw + pad);

export function buildStreet(ctx){
  const {rh, len, XS, ST} = ctx, E = edge(rh), SP = spans(XS, len);
  const grass = texMat('grass'), walk = texMat('walk'), asph = texMat('asph');
  strip(-40, len + 40, -rh, rh, 0, '#ffffff', TX.road, 1, ROADV);                       // the road itself
  // lawns run the whole way under everything; cross streets and lots sit on top
  for (const sd of [-1, 1]) strip(-40, len + 40, sd * E.walk1, sd * 70, .05, '#ffffff', TX.grass, 10, 10);
  for (const sp of SP) for (const sd of [-1, 1]){
    const noWalk = (ctx.noWalk || []).some(([a, b, s]) => (s === sd || s === 0) && sp.a < b && sp.b > a);
    strip(sp.a, sp.b, sd * rh, sd * E.curb, .14, '#b3b1a8');                         // curb
    strip(sp.a, sp.b, sd * E.curb, sd * E.walk0, .1, '#ffffff', TX.grass, 1, 4);      // verge
    if (!noWalk) strip(sp.a, sp.b, sd * E.walk0, sd * E.walk1, .12, '#ffffff', TX.walk, 1, 4);
    else strip(sp.a, sp.b, sd * E.walk0, sd * E.walk1, .09, '#ffffff', TX.grass, 1, 4);
  }
  // center line (double yellow north of Lee St, single dashed-looking faded yellow south of it)
  const leeS = XS.find(x => x.name === 'E LEE ST').s;
  for (const sp of SP){
    const a = Math.max(0, sp.a), b = Math.min(len, sp.b); if (b <= a) continue;
    strip(a, b, -.2, -.08, .013, '#d8b23a'); strip(a, b, .08, .2, .013, '#d8b23a');
    if (a > leeS * .8){ strip(a, b, -rh + .25, -rh + .37, .013, '#d9d9d2'); strip(a, b, rh - .37, rh - .25, .013, '#d9d9d2'); }
  }
  // cross streets
  for (const x of XS){
    for (const sd of [-1, 1]){
      const z0 = sd < 0 ? x.jog : 0;
      quad(x.s, sd * rh, sd * 75, -x.hw + z0, x.hw + z0, .075, asph, 6);
      frame(x.s, 0); fr(x.s, 0);
      for (const zz of [-1, 1]){
        // cross-street curbs and sidewalks
        P('box', '#b3b1a8', sd * (rh + 37.5), .1, zz * (x.hw + .1) + z0, 75, .12, .2);
        P('box', '#c9c6bd', sd * (E.walk0 + 36), .11, zz * (x.hw + 2.6) + z0, 72, .04, 1.4);
      }
      // stop bar and center line on the side street (not on the signalized ones: they get crosswalks)
      if (!x.signal){ P('box', '#e8e6dc', sd * (rh + 1.2), .09, (sd > 0 ? -1 : 1) * x.hw / 2 + z0, .45, .01, x.hw * .9); P('box', '#d8b23a', sd * (rh + 30), .085, z0, 50, .01, .12); }
    }
    // crosswalks on 12th at signals, Scott St and the school blocks
    if (x.signal || x.stop.lm === 'xwalk' || ['E LLOYD ST', 'E MORENO ST', 'E BLOUNT ST'].includes(x.name)){
      fr(x.s, 0);
      for (const zz of [-1, 1]) for (let k = -rh + .4; k < rh; k += 1.1) P('box', '#e8e6dc', k, .016, zz * (x.hw + 1.6), .55, .01, 2.6);
    }
    // stop bars on 12th only at the signals
    if (x.signal){ fr(x.s, 0); P('box', '#e8e6dc', rh / 2, .016, x.hw + 3.3, rh, .01, .45); P('box', '#e8e6dc', -rh / 2, .016, -x.hw - 3.3, rh, .01, .45); }
    corner(x, rh, E);
  }
  poles(ctx, E, SP);
  // speed limit and school signs where the walk saw them
  sign30(ST[2].s + 2, rh + 1.4); sign30(ST[23].s, -(rh + 1.4)); sign30(ST[39].s + 3, rh + 1.4); sign30(ST[60].s + 1, -(rh + 1.4));
  schoolSign(ST[10].s - 12, rh + 1.4); schoolSign(ST[18].s, rh + 1.4); schoolSign(ST[14].s - 4, -(rh + 1.4));
  pedSign(ST[34].s - 6, rh + 1.4);
}

// Street-name blades + stop sign on the NE and SW corners; signals at the big ones.
function corner(x, rh, E){
  const nm = signMat('blade:' + x.name, 256, 40, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = 'bold 26px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(x.name, w / 2, h / 2 + 1); });
  const tw = signMat('blade:N 12TH AVE', 256, 40, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = 'bold 26px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N 12TH AVE', w / 2, h / 2 + 1); });
  for (const sd of [1, -1]){
    const s = x.s - sd * (x.hw + 1.4) + (sd < 0 ? x.jog : 0), xx = sd * (rh + 1.1);
    fr(s, xx);
    P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04);
    P('box', nm, 0, 3.05, 0, 1.7, .26, .03); P('box', tw, 0, 3.32, 0, .03, .26, 1.7);
    if (!x.big){                                                     // stop sign for side-street traffic
      const leanOut = rng() < .2 ? rr(-.25, .25) : 0;              // a few got bent by the wind
      P('cyl', 'stop', sd * .05, 2.2, 0, .38, .03, .38, 0, 0, sd * Math.PI / 2 + leanOut);
    }
  }
  if (x.signal) signals(x, rh);
}
// Mast-arm signals (Cervantes, Fairfield) or a span wire (Cross St). Power is out: heads are dark,
// and a pair of temporary stop signs stands in the lanes.
function signals(x, rh){
  const span = x.name === 'E CROSS ST';
  if (span){
    for (const [sd, zz] of [[1, -1], [-1, 1]]){ fr(x.s + zz * (x.hw + 2), sd * (rh + 1.3)); P('taper', '#6b5a44', 0, 4.5, 0, .2, 9, .2); }
    frame(x.s - x.hw - 2, rh + 1.3); const a = new THREE.Vector3(0, 7.6, 0).applyMatrix4(FR); frame(x.s + x.hw + 2, -rh - 1.3); const b = new THREE.Vector3(0, 7.6, 0).applyMatrix4(FR);
    fr(x.s, 0); const inv = FR.clone().invert(); a.applyMatrix4(inv); b.applyMatrix4(inv);
    seg('#222222', a.x, a.y, a.z, b.x, b.y - .3, b.z, .025);
    for (const t of [.3, .45, .55, .7]){ const px = a.x + (b.x - a.x) * t, pz = a.z + (b.z - a.z) * t, py = a.y + (b.y - .3 - a.y) * t - Math.sin(t * Math.PI) * .5; head(px, py - .7, pz, t > .5 ? 0 : Math.PI, rng() < .3 ? rr(.3, .7) : 0); }
  } else {
    for (const [sd, zz] of [[1, 1], [-1, -1]]){
      fr(x.s + zz * (x.hw + 2.2), sd * (rh + 1.6));
      P('cyl', '#8f9396', 0, 3.6, 0, .17, 7.2, .17);
      P('cyl', '#8f9396', -sd * 4.2, 6.9, 0, .09, 8.4, .09, 0, 0, Math.PI / 2);
      for (const k of [1.8, 4.8, 7.4]) head(-sd * k, 6.2, 0, zz > 0 ? 0 : Math.PI, 0);
      P('box', 'blade:' + x.name, -sd * 6, 7.25, 0, 2.4, .4, .04);
    }
  }
  // temporary stop signs on tripods in each approach lane
  for (const sd of [1, -1]){ fr(x.s + sd * (x.hw + 4.6), sd * 1.6); P('cyl', '#333333', 0, .55, 0, .03, 1.1, .03); P('box', '#e8742a', 0, .05, 0, .9, .1, .9, 0, .8, 0); P('cyl', 'stop', 0, 1.35, 0, .38, .03, .38, Math.PI / 2, sd > 0 ? 0 : Math.PI, 0); }
}
function head(x, y, z, ry, twist){
  P('box', '#d4a62a', x, y, z, .38, 1.15, .32, twist, ry, 0); P('box', '#222222', x, y + .58, z, .44, .05, .38, twist, ry, 0);
  for (const k of [-.36, 0, .36]) P('cyl', '#2a2a2a', x, y + k, z + (ry ? -1 : 1) * .17, .11, .06, .11, Math.PI / 2, ry, 0);
}
function sign30(s, x){ fr(s, x); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', 'spd30', 0, 2.2, 0, .6, .75, .03); }
function schoolSign(s, x){ fr(s, x); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', 'school', 0, 2.25, 0, .65, .65, .03, 0, 0, Math.PI / 4); }
function pedSign(s, x){ fr(s, x); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', 'ped', 0, 2.25, 0, .65, .65, .03, 0, 0, Math.PI / 4); }
export function signTextures(){
  signMat('stop', 64, 64, (g, w, h) => { g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = 'bold 18px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('STOP', w / 2, 39); });
  signMat('spd30', 48, 64, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 8px Arial, sans-serif'; g.fillText('SPEED', w / 2, 16); g.fillText('LIMIT', w / 2, 25); g.font = 'bold 26px Arial, sans-serif'; g.fillText('30', w / 2, 54); });
  signMat('school', 64, 64, (g, w, h) => { g.fillStyle = '#c6e03a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#111'; for (const [cx, sc] of [[24, 1], [42, .85]]){ g.beginPath(); g.arc(cx, 20, 5 * sc, 0, 7); g.fill(); g.fillRect(cx - 4 * sc, 26, 8 * sc, 16 * sc); g.fillRect(cx - 5 * sc, 42, 4 * sc, 12 * sc); g.fillRect(cx + 1, 42, 4 * sc, 12 * sc); } });
  signMat('ped', 64, 64, (g, w, h) => { g.fillStyle = '#c6e03a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#111'; g.beginPath(); g.arc(34, 16, 5, 0, 7); g.fill(); g.fillRect(29, 23, 9, 18); g.save(); g.translate(30, 40); g.rotate(.4); g.fillRect(0, 0, 4, 16); g.restore(); g.save(); g.translate(36, 40); g.rotate(-.4); g.fillRect(0, 0, 4, 16); g.restore(); });
}

// Wooden utility poles on the side(s) the walk saw them, with three primaries, a comms line and the
// odd transformer. The storm left some leaning, one snapped with its wires in the verge.
function poles(ctx, E, SP){
  const {ST, rh} = ctx; const sideAt = s => { let b = ST[0]; for (const st of ST) if (Math.abs(st.s - s) < Math.abs(b.s - s)) b = st; return b.pw; };
  for (const sd of [-1, 1]){
    let prev = null;
    for (const sp of SP){
      for (let s = sp.a + 2; s < sp.b - 1; s += 14){
        const pw = sideAt(s); if (!(pw === 'B' || (pw === 'L' && sd < 0) || (pw === 'R' && sd > 0))){ prev = null; continue; }
        const lean = rng() < .2 ? rr(-.22, .22) : rr(-.03, .03), x = sd * (E.walk1 + .5);
        fr(s, x); P('taper', '#6a5a46', 0, 5, 0, .17, 10, .17, lean, 0, 0);
        const ty = 9.4 * Math.cos(lean), tz = -9.4 * Math.sin(lean);
        P('box', '#5e4e3a', 0, ty, tz, 2.4, .12, .12, lean);
        for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, ty + .15, tz, .05, .18, .05);
        if (rng() < .3) P('cyl', '#8e9497', sd * -.35, ty - 1.4, tz, .28, .9, .28);
        if (rng() < .25){ P('cyl', '#9ea2a6', -sd * 1.2, ty - 2.2, tz, .04, 2.6, .04, 0, 0, Math.PI / 2); P('box', '#55585c', -sd * 2.5, ty - 2.3, tz, .6, .12, .3); }
        const w = new THREE.Vector3(0, ty, tz).applyMatrix4(FR);
        const tops = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, ty + .22, tz).applyMatrix4(FR)), low = new THREE.Vector3(0, ty - 2.8, tz).applyMatrix4(FR);
        if (prev) for (let k = 0; k < 4; k++) wire(prev[k], k < 3 ? tops[k] : low, k < 3 ? .45 : .7, k === 3 ? .03 : .018);
        prev = [...tops, low];
      }
      prev = null;
    }
  }
}
// A sagging wire between two world points (four segments), drawn in world space.
const IDM = new THREE.Matrix4();
function wire(a, b, sag, r){
  FR.copy(IDM); let p0 = a;
  for (let i = 1; i <= 4; i++){ const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; seg('#1b1b1b', p0.x, p0.y, p0.z, p.x, p.y, p.z, r, r, 'cyl5'); p0 = p; }
}
