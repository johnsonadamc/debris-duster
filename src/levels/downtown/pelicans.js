// The pelican statues down the hill (Adam: decorated pelican statues the storm toppled into the street, "all decorated
// differently in different styles, colors", wings open, standing on the ground in a pose, now knocked over). Each is a
// fiberglass pelican on a square plinth, wings spread, head up, the long bill and pouch, painted with its own design.
// They lie where they fell: face down with the wings flat, on their backs with the plinth in the air, or on one side
// with a snapped-off wing beside them. Ride round them: each one passed clean is points and builds the combo; hitting
// one costs a tire like any crash. One mesh per statue (its own painted texture), one more that survived standing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, G } from '../../state.js';
import { rng, rr } from '../../rng.js';
import { place } from '../../world/track.js';
import { tone } from '../../audio.js';
import { pop } from '../../ui/hud.js';
import { mult } from '../../game/flow.js';
import { sAt, stopAt } from './route.js';
import { RH } from './street.js';

// ---------------------------------------------------------------- designs (the artists' paint jobs, all made up)
// Each is a 256 px square the statue is box-mapped onto (side view: z and y; front: x and y; top: x and z). The top
// right corner is left plain white for the plinth and the eyes, which take their color from the vertices.
const DESIGNS = {
  flag(g, w){ for (let i = 0; i < 13; i++){ g.fillStyle = i % 2 ? '#f4f2ee' : '#c8282e'; g.fillRect(0, i * w / 13, w, w / 13 + 1); } g.fillStyle = '#1c2c64'; g.fillRect(0, 0, w * .5, w * .54); g.fillStyle = '#f4f2ee'; for (let y = 0; y < 9; y++) for (let x = 0; x < (y % 2 ? 5 : 6); x++) star(g, 12 + x * 21 + (y % 2) * 10, 10 + y * 15, 4.5); },
  navy(g, w){ g.fillStyle = '#14285a'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f2c21a'; g.lineWidth = 14; for (let i = -2; i < 6; i++){ g.beginPath(); g.moveTo(i * 70, 0); g.lineTo(i * 70 + 160, w); g.stroke(); } g.fillStyle = '#f2c21a'; for (let i = 0; i < 7; i++) star(g, 30 + i * 34, 40 + (i % 2) * 120, 9); g.fillStyle = '#e8e8f0'; for (const [x, y] of [[60, 110], [150, 70], [190, 200]]) jet(g, x, y); },
  sunset(g, w){ const gr = g.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, '#3a1a5a'); gr.addColorStop(.45, '#e8508a'); gr.addColorStop(.7, '#ff9a3a'); gr.addColorStop(1, '#ffd84a'); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(w * .55, w * .62, 46, 0, 7); g.fill(); g.fillStyle = '#2a1430'; for (let i = 0; i < 6; i++) g.fillRect(0, w * .78 + i * 9, w, 3); for (const x of [40, 200]) palm(g, x, w * .8); },
  ocean(g, w){ g.fillStyle = '#1a8a9a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9; i++){ g.strokeStyle = i % 2 ? '#7adce0' : '#0e5a7a'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= w; x += 8){ const y = i * 30 + Math.sin(x / 22 + i) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.fillStyle = '#ff8a3a'; for (const [x, y] of [[50, 60], [170, 120], [90, 200], [210, 40]]) fish(g, x, y); g.fillStyle = '#f4f2ee'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 97) % w, 4, 4); },
  mardi(g, w){ const C = ['#6a2a9a', '#2a9a4a', '#f2c21a']; const d = 32; for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++){ g.fillStyle = C[(x + y * 2 + 30) % 3]; g.beginPath(); g.moveTo(x * d + d / 2, y * d); g.lineTo(x * d + d, y * d + d / 2); g.lineTo(x * d + d / 2, y * d + d); g.lineTo(x * d, y * d + d / 2); g.fill(); } g.fillStyle = '#f2c21a'; for (let i = 0; i < 30; i++){ g.beginPath(); g.arc((i * 71) % w, (i * 37) % w, 4, 0, 7); g.fill(); } },
  dots(g, w){ g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, w); const C = ['#e8383a', '#2a7ae8', '#f2c21a', '#2ab84a', '#e85aa8', '#8a4ae8', '#ff8a1a']; for (let i = 0; i < 60; i++){ g.fillStyle = C[i % C.length]; g.beginPath(); g.arc((i * 89) % w, (i * 53 + (i % 3) * 17) % w, 9 + (i % 4) * 4, 0, 7); g.fill(); } },
  tropic(g, w){ g.fillStyle = '#1e6a3a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++){ g.save(); g.translate((i * 67) % w, (i * 41) % w); g.rotate(i); g.fillStyle = i % 2 ? '#3a9a4a' : '#5ab84a'; g.beginPath(); g.ellipse(0, 0, 30, 10, 0, 0, 7); g.fill(); g.restore(); } for (let i = 0; i < 9; i++) flower(g, (i * 97 + 30) % w, (i * 61 + 20) % w, i % 2 ? '#ff4a6a' : '#ff9ac8'); },
  checker(g, w){ const d = 32; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++){ g.fillStyle = (x + y) % 2 ? '#141416' : '#f4f2ee'; g.fillRect(x * d, y * d, d, d); } g.fillStyle = '#d8282a'; g.fillRect(0, w * .42, w, 28); g.fillStyle = '#f4f2ee'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('No. 7', w * .5, w * .42 + 21); },
  tiedye(g, w){ const C = ['#e8383a', '#ff8a1a', '#f2d21a', '#3ac84a', '#2a8ae8', '#8a4ae8']; for (let r = 260; r > 0; r -= 14){ g.fillStyle = C[(r / 14 | 0) % C.length]; g.beginPath(); for (let a = 0; a <= 6.3; a += .2){ const rr2 = r + Math.sin(a * 5 + r * .05) * 10; const x = w * .4 + Math.cos(a) * rr2, y = w * .5 + Math.sin(a) * rr2; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill(); } },
  mosaic(g, w){ const C = ['#1a5a9a', '#2a8ac8', '#3ab8c8', '#1a3a6a', '#e8e4d8', '#f2c21a']; for (let y = 0; y < w; y += 16) for (let x = 0; x < w; x += 16){ g.fillStyle = C[((x * 7 + y * 13) / 16 | 0) % C.length]; g.fillRect(x + 1, y + 1, 14, 14); } g.fillStyle = '#c8c4b8'; for (let i = 0; i < w; i += 16){ g.fillRect(i, 0, 1, w); g.fillRect(0, i, w, 1); } },
};
function star(g, x, y, r){ g.beginPath(); for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr2 = i % 2 ? r * .45 : r; i ? g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) : g.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.fill(); }
function jet(g, x, y){ g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 3, y - 4); g.lineTo(x + 14, y + 4); g.lineTo(x + 3, y + 3); g.lineTo(x + 6, y + 12); g.lineTo(x, y + 9); g.lineTo(x - 6, y + 12); g.lineTo(x - 3, y + 3); g.lineTo(x - 14, y + 4); g.lineTo(x - 3, y - 4); g.fill(); }
function palm(g, x, y){ g.strokeStyle = '#2a1430'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 40, x + 4, y - 80); g.stroke(); g.lineWidth = 5; for (let i = 0; i < 6; i++){ const a = -Math.PI / 2 + (i - 2.5) * .55; g.beginPath(); g.moveTo(x + 4, y - 80); g.quadraticCurveTo(x + 4 + Math.cos(a) * 22, y - 80 + Math.sin(a) * 22 - 8, x + 4 + Math.cos(a) * 40, y - 80 + Math.sin(a) * 30 + 14); g.stroke(); } }
function fish(g, x, y){ g.beginPath(); g.ellipse(x, y, 14, 7, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 22, y - 7); g.lineTo(x + 22, y + 7); g.fill(); }
function flower(g, x, y, c){ g.fillStyle = c; for (let i = 0; i < 5; i++){ const a = i / 5 * 6.28; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 9, 6, a, 0, 7); g.fill(); } g.fillStyle = '#f2d21a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
const TEX = {};
function designTex(name){
  if (TEX[name]) return TEX[name];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); DESIGNS[name](g, 256);
  g.fillStyle = '#ffffff'; g.fillRect(240, 0, 16, 16);                                   // plain corner for the plinth and eyes
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return TEX[name] = t;
}

// ---------------------------------------------------------------- the statue
// Pieces are three.js shapes moved into place, then box-mapped (each triangle takes the projection its normal faces most)
// and merged. Facing -z, plinth on y = 0, about 1.65 m to the top of the head, wings 2.1 m tip to tip.
const PLAIN = [.97, .97];                           // uv of the plain corner (the canvas is flipped: its top is v = 1)
function part(g, mat4, col = [1, 1, 1], plain = false){
  g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(mat4); g.deleteAttribute('uv');
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), cl = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3){
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const f = b.clone().sub(a).cross(c.clone().sub(a)), ax = Math.abs(f.x), ay = Math.abs(f.y), az = Math.abs(f.z);
    for (let j = 0; j < 3; j++){
      const x = p.getX(i + j), y = p.getY(i + j), z = p.getZ(i + j); let u, v;
      if (plain){ [u, v] = PLAIN; } else if (ax >= ay && ax >= az){ u = z * .62 + .5; v = 1 - y * .58; } else if (az >= ay){ u = x * .44 + .5; v = 1 - y * .58; } else { u = x * .44 + .5; v = z * .62 + .5; }
      uv[(i + j) * 2] = u; uv[(i + j) * 2 + 1] = v; cl.set(col, (i + j) * 3);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); if (!n) g.computeVertexNormals(); return g;
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const between = (a, b, r0, r1, segs = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), segs); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return [g, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))]; };
function wingGeo(side){
  const O = [[0, 0], [0, .14], [.28, .36], [.6, .47], [.88, .52], [1.0, .47], [.97, .36], [.88, .28], [.86, .34], [.78, .18], [.73, .25], [.66, .08], [.6, .15], [.52, -.02], [.4, -.07], [.2, -.1], [.05, -.08]];
  const sh = new THREE.Shape(); O.forEach(([x, y], i) => i ? sh.lineTo(side * x * .86, y) : sh.moveTo(side * x * .86, y));
  return new THREE.ExtrudeGeometry(sh, {depth:.05, bevelEnabled:false, curveSegments:2}).translate(0, 0, -.025);
}
let BASE = null;
function statueParts(o = {}){
  if (!BASE){
    const S = (r1, r2, r3) => new THREE.SphereGeometry(1, 14, 10).scale(r1, r2, r3);
    BASE = { body:S(.25, .37, .29), chest:S(.21, .25, .2), head:S(.075, .085, .12), pouch:S(.05, .07, .2), eye:S(.018, .018, .018),
      tail:new THREE.ConeGeometry(.13, .32, 6), plinth:new THREE.BoxGeometry(.72, .16, .72), foot:new THREE.BoxGeometry(.12, .03, .17), wing:[wingGeo(-1), wingGeo(1)],
      neck:new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.0, -.1), new THREE.Vector3(0, 1.2, -.17), new THREE.Vector3(0, 1.34, -.1), new THREE.Vector3(0, 1.43, -.08)]), 10, .068, 7) };
  }
  const B = BASE, out = [], grey = [.5, .5, .52], bill = [.96, .72, .26], pouch = [.88, .52, .3], feet = [.85, .5, .25];
  out.push(part(B.plinth, M4(0, .08, 0), grey, true)); out.push(part(B.plinth, M4(0, .17, 0, 0, 0, 0, .86, .15, .86), [.62, .62, .64], true));
  for (const sx of [-1, 1]){ const [lg, lm] = between([sx * .09, .18, -.02], [sx * .1, .44, .02], .034, .038); out.push(part(lg, lm, feet, true)); out.push(part(B.foot, M4(sx * .1, .195, -.06, 0, 0, 0, 1.2, 1, 1.3), feet, true)); }
  out.push(part(B.body, M4(0, .8, .05, .28))); out.push(part(B.chest, M4(0, .98, -.11, .2))); out.push(part(B.tail, M4(0, .5, .33, 2.2)));
  out.push(part(B.neck, M4(0, 0, 0))); out.push(part(B.head, M4(0, 1.47, -.1, .15)));
  const [bg, bm] = between([0, 1.47, -.2], [0, 1.16, -.86], .05, .026, 6); out.push(part(bg, bm, bill, true)); out.push(part(B.pouch, M4(0, 1.25, -.52, -.5, 0, 0, 1, 1, 1.35), pouch, true));
  const [hk, hm] = between([0, 1.16, -.86], [0, 1.11, -.9], .026, .012, 5); out.push(part(hk, hm, [.7, .4, .2], true));   // the hook at the tip
  for (const sx of [-1, 1]) out.push(part(B.eye, M4(sx * .065, 1.49, -.14), [.05, .05, .06], true));
  for (const [i, sx] of [[0, -1], [1, 1]]){ if (o.broken === sx) continue; out.push(part(B.wing[i], M4(sx * .2, .92, .03, -.1, sx * -.32, sx * -.08, 1.15, 1.1, 1.6))); }
  return out;
}
export function statueGeo(o = {}){ const g = mergeGeometries(statueParts(o)); g.computeBoundingBox(); return g; }

// ---------------------------------------------------------------- placing them
// [stop, x, design, fall, yaw]. fall: 'face' (face down, wings flat), 'back' (on its back, plinth in the air),
// 'side' (on its side, the under wing snapped off and lying by it), 'up' (still standing: it rode the storm out).
const PELICANS = [
  [16.7, -2.2, 'flag', 'face', .5], [18.5, 2.1, 'sunset', 'side', -1.1], [20.5, -.6, 'mardi', 'back', 2.2], [23.3, 2.7, 'ocean', 'face', -.7],
  [25.2, -2.6, 'dots', 'side', .9], [27.1, .5, 'navy', 'back', -2.4], [28.7, 3.0, 'tropic', 'face', 2.7], [31.1, -2.9, 'checker', 'side', -2], [33.3, 1.2, 'tiedye', 'face', 1.4], [34.9, -1.4, 'mosaic', 'back', .3],
];
const OFFROAD = [[27.3, -13, 'flag', 'up', -1.9], [29.05, -8.3, 'sunset', 'side', 1.2]];   // one still standing on the lawn lot, one on the walk
const FALL = { face:new THREE.Euler(-Math.PI / 2 + .12, 0, 0), back:new THREE.Euler(Math.PI / 2 - .08, 0, 0), side:new THREE.Euler(0, 0, Math.PI / 2 - .05), up:new THREE.Euler(0, 0, 0) };
export let STATUES = [];
export function buildPelicans(){
  STATUES = [];
  for (const [k, x, design, fall, yaw] of [...PELICANS, ...OFFROAD]){
    const broken = fall === 'side' ? -1 : 0, g = statueGeo({broken});
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(FALL[fall]));
    if (broken){ const wg = mergeGeometries(statueParts({}).slice(-2, -1)); wg.applyMatrix4(M4(0, 0, 0, 0, 0, 0)); wg.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, rr(-.5, .5), 0))); wg.applyMatrix4(new THREE.Matrix4().makeTranslation(-.4, 0, .9)); const m = mergeGeometries([g, wg]); g.copy(m); }
    g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y + .005, -(bb.min.z + bb.max.z) / 2); g.computeBoundingBox(); g.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({map:designTex(design), vertexColors:true}), m = new THREE.Mesh(g, mat);
    const s = sAt(k); place(m, s, x, 0, yaw); W.LG.add(m);
    if (Math.abs(x) > RH) continue;               // scenery on the walks and lawns
    // footprint across and along the street, a little forgiving
    const ex = (bb.max.x - bb.min.x) / 2, ez = (bb.max.z - bb.min.z) / 2, c = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw));
    const h = {t:'pelican', s, x, w:2 * (c * ex + sn * ez) * .85, d:2 * (sn * ex + c * ez) * .85, say:['PELICAN STATUE!', 'IT WAS HERE FIRST.'], design};
    W.haz.push(h); STATUES.push(h);
  }
}
// Dodges score: a statue passed with nothing touched builds the combo. Touching one counts against you even
// while you are still flashing from the last crash.
export function tickPelicans(){
  if (G.st !== 'play') return;
  for (const h of STATUES){
    if (h.passed) continue;
    if (Math.abs(h.s - G.ps) < h.d / 2 + .7 && Math.abs(h.x - G.px) < h.w / 2 + .35) h.hit = true;
    if (G.ps - h.s > h.d / 2 + 1){
      h.passed = true; if (G.explore) continue;
      if (h.hit){ G.stats.miss++; continue; }
      G.combo++; G.best = Math.max(G.best, G.combo); const pts = 50 * mult(); G.score += pts; G.stats.ok++;
      pop('DODGED +' + pts, '#7dd8ff', G.ps, G.px, 2); tone(780, .06, 'triangle', 0, .04);
    }
  }
}
// [passed clean, all]; pelicanStat(true) = how many are still ahead (not passed yet)
export const pelicanStat = (ahead = false) => ahead ? STATUES.filter(h => !h.passed).length : [STATUES.filter(h => h.passed && !h.hit).length, STATUES.length];
export const nearStatue = (s, pad = 6) => STATUES.some(h => Math.abs(h.s - s) < pad);
void rng; void stopAt;
