// Jackson St's moving traffic (behavior: game/trucks.js). Both are built from Adam's reference photos, with no real
// badges, agency names or unit numbers:
//   makeLifted(n, stacks)   a white crew-cab pickup on a huge lift: tall tires on neon wheels, the axles, links and shocks
//                   in the same neon, a matching slash on the doors, a light bar, and underglow on the road.
//   makeSheriff()   a full-size patrol SUV: dark green with white doors, gold SHERIFF lettering and a gold star,
//                   black push bumper and wheels, a roof light bar that flashes red and blue (userData.tick(time)).
// Nose at -z, wheels on y = 0, like the debris truck. userData.dims = {front, back, width} for the game.
import * as THREE from 'three';
import { Solid, paintMat, body } from '../world/models.js';

const TRIM = '#1b1c20', GL0 = '#101820', GL1 = '#3d586c', SG0 = '#0f161d', SG1 = '#2a3c4c';
const inR = (z, a, b) => z > a && z < b;
let soft = null;
function softTex(){ if (soft) return soft; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#8a8a8a'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); soft = new THREE.CanvasTexture(cv); return soft; }
// op 1: a lamp. Less: a soft pool of light on the road (additive, fading to nothing at its edge).
const glow = (col, op = 1) => op >= 1 ? new THREE.MeshBasicMaterial({ color:col }) : new THREE.MeshBasicMaterial({ color:col, map:softTex(), transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false, fog:false });
const flat = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.noShadow = true; return m; };

export const NEON = ['#b6ff1a', '#ff7a12', '#ff2fa0', '#19d8ff'];

export function makeLifted(n = 0, stacks = false){
  const g = new THREE.Group(), S = new Solid(), ac = NEON[n % NEON.length], W = '#f4f4f0';
  const L = 5.9, h = L / 2, hw = 1.04, lift = .95, R = .66, tw = .5, zf = -L * .3, zr = L * .3;
  const c = { belt:1.1, roof:1.72, cowl:-1.5, wt:-1.0, rt:.72, db:.86, deck:1.16, hood:[.98, 1.1], pil:[-.16], gEnd:.7 };
  S.at(0, lift, 0, 0, 0, 0, () => {
    body(S, {
      top: [[-h, c.hood[0] - .1], [-h + .12, c.hood[0]], [c.cowl, c.belt + .03], [c.wt, c.roof], [c.rt, c.roof - .02], [c.db, c.deck], [h - .12, c.deck - .03], [h, c.deck - .16]],
      belt: [[-h, c.hood[0] - .16], [-h + .14, c.hood[0] - .05], [c.cowl, c.belt], [c.db, c.belt + .02], [h - .12, c.deck - .06], [h, c.deck - .2]],
      wid: [[-h, hw * .84], [-h + .14, hw * .95], [-h + .6, hw], [h - .55, hw], [h - .14, hw * .96], [h, hw * .9]],
      gc: [[-h, .34], [-h + .2, .3], [h - .2, .3], [h, .36]], arches: [[zf, .5], [zr, .5]], tum: .26,
      cuts: [c.cowl + (c.wt - c.cowl) * .42, ...c.pil.flatMap(z => [z - .05, z + .05]), c.gEnd, -.9, .5],
      capA: [W, 1], capB: [W, 1],
      face: (i, j, z) => {
        const shield = inR(z, c.cowl, c.wt), back = inR(z, c.rt, c.db), bed = z > c.db;
        if (j === 0) return [TRIM, 0];
        if (j === 2){ const glass = inR(z, c.cowl + (c.wt - c.cowl) * .42, c.gEnd) && !c.pil.some(p => Math.abs(z - p) < .05); return glass ? [SG0, 2, SG1] : [W, 1]; }
        if (j === 4){ if (shield || back) return [GL0, 2, GL1]; if (bed) return ['#121316', 0]; }
        if (j === 3 && bed && z > c.db + .1 && z < h - .14) return ['#17181b', 0];
        return [W, 1];
      },
    });
    // the matching slash down the doors and bedside, black fender flares, grille, lamps, bumpers, mirrors, running boards
    for (const sx of [-1, 1]){
      for (const [z, w, y, t] of [[.25, 1.5, .78, .5], [.7, 1.1, .62, .5], [1.9, .9, .82, -.35]]) S.box(ac, .02, .13, w, sx * (hw + .012), y, z, t, 0, 0, 2);
      for (const z of [zf, zr]) S.fender('#141518', sx * (hw - .05), sx * (hw + .12), .5, z, .62, .45, Math.PI - .45, 7, 0, .07);
      S.box('#f6f2dc', .44, .2, .1, sx * (hw * .8 - .18), .86, -h + .05, 0, -sx * .3, 0, 2); S.box('#c1201c', .1, .34, .06, sx * (hw - .09), .92, h - .04, 0, 0, 0, 2);
      S.box(W, .15, .12, .09, sx * (hw + .08), c.belt + .1, -1.3, 0, 0, 0, 1); S.box('#18191c', .16, .05, 2.5, sx * (hw + .1), .16, .0);
    }
    S.box('#0e0f11', hw * 1.25, .34, .06, 0, .78, -h + .0); for (let i = -2; i <= 2; i++) S.box('#c9ccd2', .03, .3, .03, i * .2, .78, -h - .03, 0, 0, 0, 2);
    S.box('#c9ccd2', hw * 2.02, .2, .22, 0, .38, -h - .02, 0, 0, 0, 2); S.box('#c9ccd2', hw * 2.0, .2, .2, 0, .4, h + .02, 0, 0, 0, 2);
    S.box('#17181b', 1.5, .07, .1, 0, c.roof + .1, c.wt + .12); for (let i = -3; i <= 3; i++) S.box('#fff6c8', .16, .06, .04, i * .21, c.roof + .1, c.wt + .06, 0, 0, 0, 2);     // roof light bar
    S.box('#e9e9e3', .44, .13, .03, 0, .5, h + .125);
  });
  // what the lift shows off: axles, links, long shocks and a drive shaft, all neon
  S.box('#0c0c0e', 1.5, .22, L - 1.2, 0, lift + .2, 0);
  for (const z of [zf, zr]){
    S.cyl(ac, .09, .09, [-hw + .2, R, z], [hw - .2, R, z], 8, 2); S.ball(ac, .2, .2, .2, 0, R, z, 8, 5, 2);
    for (const sx of [-1, 1]){ S.cyl(ac, .05, .05, [sx * .5, R + .05, z], [sx * .62, lift + .32, z + (z < 0 ? .9 : -.9)], 6, 2); S.cyl(ac, .06, .045, [sx * .7, R + .05, z + .18], [sx * .66, lift + .5, z + .22], 6, 2); S.cyl('#d9dce2', .035, .035, [sx * .7, R + .3, z + .18], [sx * .67, lift + .36, z + .21], 6, 2); }
  }
  S.cyl(ac, .05, .05, [0, R, zf], [0, R + .08, zr], 6, 2);
  // the coal roller's two exhaust stacks, up through the bed behind the cab, sooty at the tip (game/coal.js blows the smoke from STACKS)
  if (stacks) for (const sx of [-1, 1]){ S.cyl('#c9ccd2', .085, .085, [sx * .74, lift + 1.0, 1.14], [sx * .74, lift + 2.12, 1.14], 8, 2); S.cyl('#c9ccd2', .085, .1, [sx * .74, lift + 2.12, 1.14], [sx * .74, lift + 2.27, 1.2], 8, 2); S.cyl('#0c0c0d', .075, .09, [sx * .74, lift + 2.2, 1.17], [sx * .74, lift + 2.28, 1.205], 8); S.box('#17181b', .1, .08, .26, sx * .74, lift + 1.2, 1.02); }
  for (const z of [zf, zr]) for (const sx of [-1, 1]) S.wheel(sx * (hw + .06), z, R, tw, sx, ac, 12, 6);
  g.add(new THREE.Mesh(S.geometry(), paintMat()));
  const ug = flat(hw * 2 + 2.6, L + 2.2, glow(ac, .5), 0, .03, 0); g.add(ug);
  g.userData.dims = { front:h + .2, back:h + .2, width:hw * 2 + tw };
  g.userData.tick = () => {};
  return g;
}

let doorTex = null;
function sheriffDoor(){
  if (doorTex) return doorTex;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#e2a21c'; x.strokeStyle = '#7a5208'; x.lineWidth = 5; x.font = '900 104px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeText('SHERIFF', 256, 112); x.fillText('SHERIFF', 256, 112);
  x.fillStyle = '#0f5a44'; x.font = 'bold 34px Arial, Helvetica, sans-serif'; x.fillText('TO PROTECT AND SERVE', 256, 206);
  doorTex = new THREE.CanvasTexture(cv); doorTex.colorSpace = THREE.SRGBColorSpace; doorTex.anisotropy = 4; return doorTex;
}
function star(col){ const sh = new THREE.Shape(); for (let i = 0; i < 10; i++){ const r = i % 2 ? .075 : .17, t = i / 10 * 6.2832 + Math.PI / 2; i ? sh.lineTo(Math.cos(t) * r, Math.sin(t) * r) : sh.moveTo(Math.cos(t) * r, Math.sin(t) * r); } return new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color:col, side:THREE.DoubleSide })); }

export function makeSheriff(){
  const g = new THREE.Group(), S = new Solid(), GRN = '#0e5f49', WH = '#f6f6f2', BLK = '#121316';
  const L = 5.2, h = L / 2, hw = 1.02, R = .4, zf = -L * .3, zr = L * .29;
  const c = { belt:1.14, roof:1.86, cowl:-1.16, wt:-.56, rt:2.12, db:2.44, deck:1.22, hood:[1.0, 1.12], pil:[.2, 1.18], gEnd:2.08 }, d0 = -.62, d1 = 1.22;   // the white doors run d0..d1
  body(S, {
    top: [[-h, c.hood[0] - .1], [-h + .12, c.hood[0]], [c.cowl, c.belt + .03], [c.wt, c.roof], [c.rt, c.roof - .02], [c.db, c.deck], [h - .12, c.deck - .03], [h, c.deck - .16]],
    belt: [[-h, c.hood[0] - .16], [-h + .14, c.hood[0] - .05], [c.cowl, c.belt], [c.db, c.belt + .02], [h - .12, c.deck - .06], [h, c.deck - .2]],
    wid: [[-h, hw * .84], [-h + .14, hw * .95], [-h + .6, hw], [h - .55, hw], [h - .14, hw * .95], [h, hw * .86]],
    gc: [[-h, .34], [-h + .2, .28], [h - .2, .28], [h, .36]], arches: [[zf, R], [zr, R]], tum: .24,
    cuts: [c.cowl + (c.wt - c.cowl) * .42, ...c.pil.flatMap(z => [z - .05, z + .05]), c.gEnd, d0, d1],
    capA: [GRN, 1], capB: [GRN, 1],
    face: (i, j, z) => {
      const shield = inR(z, c.cowl, c.wt), back = inR(z, c.rt, c.db), door = inR(z, d0, d1);
      if (j === 0) return [TRIM, 0];
      if (j === 2){ const glass = inR(z, c.cowl + (c.wt - c.cowl) * .42, c.gEnd) && !c.pil.some(p => Math.abs(z - p) < .05); return glass ? [SG0, 2, SG1] : [GRN, 1]; }
      if (j === 4 && (shield || back)) return [GL0, 2, GL1];
      if (j === 1 && door) return [WH, 1];
      return [GRN, 1];
    },
  });
  S.box('#0c0c0e', hw * 1.7, .3, L - .5, 0, .38, 0);
  for (const z of [zf, zr]) for (const sx of [-1, 1]) S.wheel(sx * (hw - .14), z, R, .26, sx, '#2a2c30', 10, 5);
  // grille and lamps, then the push bumper: two uprights, three cross bars and wrap-around wings
  S.box('#0e0f11', hw * 1.2, .36, .05, 0, .8, -h + .0); S.box('#c9ccd2', hw * 1.3, .05, .04, 0, .8, -h - .02, 0, 0, 0, 2);
  for (const sx of [-1, 1]){
    S.box('#f4f1dc', .42, .2, .1, sx * (hw * .8 - .17), .86, -h + .06, 0, -sx * .32, 0, 2); S.box('#c1201c', .14, .5, .08, sx * (hw - .1), 1.2, h - .05, 0, 0, 0, 2);
    S.box(GRN, .15, .12, .09, sx * (hw + .08), c.belt + .1, -.95, 0, 0, 0, 1); S.box(BLK, .09, .9, .1, sx * .42, .78, -h - .2); S.box(BLK, .5, .07, .07, sx * (hw - .28), .95, -h - .14, 0, -sx * .5, 0);
    S.cyl(BLK, .045, .045, [sx * (hw + .05), c.belt + .2, -1.0], [sx * (hw + .22), c.belt + .34, -1.0], 6); S.ball('#e8e8e2', .09, .09, .05, sx * (hw + .24), c.belt + .36, -1.03, 8, 4, 2);   // spotlight
    S.box('#2c2e32', .045, .045, 2.0, sx * (hw * .62), c.roof + .06, .8);
  }
  for (const y of [.46, .78, 1.1]) S.box(BLK, 1.0, .08, .08, 0, y, -h - .22);
  S.box('#16171a', hw * 1.9, .2, .2, 0, .42, h + .02); S.box('#e9e9e3', .44, .13, .03, 0, .62, h + .125);
  S.box('#1c1d20', 1.36, .07, .34, 0, c.roof + .1, -.1);                                                   // light bar base
  g.add(new THREE.Mesh(S.geometry(), paintMat()));
  // lettering: one panel a side on the white doors, and a gold star on each front fender
  const dm = new THREE.MeshBasicMaterial({ map:sheriffDoor() });
  for (const sx of [-1, 1]){
    const p = new THREE.Mesh(new THREE.PlaneGeometry(d1 - d0 - .12, .62), dm); p.position.set(sx * (hw + .012), .79, (d0 + d1) / 2); p.rotation.y = sx * Math.PI / 2; p.userData.noShadow = true; g.add(p);
    const st = star('#e2a21c'); st.position.set(sx * (hw + .014), .93, -.92); st.rotation.y = sx * Math.PI / 2; st.userData.noShadow = true; g.add(st);
  }
  // the lights: red on the driver's side, blue on the other, wig-wag; a wash of each color on the road
  const red = glow('#ff2a22'), blue = glow('#2a6bff'), parts = [];
  for (const [sx, m, wash] of [[-1, red, '#ff2a22'], [1, blue, '#2a6bff']]){
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.66, .17, .34), m); lamp.position.set(sx * .34, c.roof + .21, -.1); lamp.userData.noShadow = true;
    const halo = flat(6, 9, glow(wash, .4), sx * 1.6, .035, -.4), fl = new THREE.Mesh(new THREE.BoxGeometry(.16, .08, .04), m); fl.position.set(sx * .3, .98, -h - .27); fl.userData.noShadow = true;
    g.add(lamp, halo, fl); parts.push([lamp, halo, fl]);
  }
  g.userData.dims = { front:h + .35, back:h + .15, width:hw * 2 + .1 };
  g.userData.tick = t => { const k = (t * 5.2 | 0) % 2, st = (t * 26 | 0) % 2; parts.forEach((p, i) => { const on = i === k && (st || (t * 5.2 % 1) > .5); p[0].material.color.set(i ? (on ? '#5a8cff' : '#0c1c44') : (on ? '#ff4a3a' : '#40100c')); p[1].visible = on; p[2].visible = on; }); };
  return g;
}
