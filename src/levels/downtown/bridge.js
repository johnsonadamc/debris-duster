// The Graffiti Bridge on 17th Ave (Adam: "a large box truck coming the opposite direction hits the top of the bridge and
// gets stuck, blocking one of the lanes", and "tag the graffiti bridge as you drive by"). Rebuilt from the drive's photos
// (stops 315 to 318) after his first ride: "render this graffiti bridge in the highest fidelity", "make up your own
// graffiti... same with the truck", and the green slopes must not cut into the road.
// As photographed: the railroad crosses on a slight skew on a steel span, two green plate girders on the outside (ribbed
// with stiffeners, a picket railing on top) and rusty stringers and cross frames underneath, resting on concrete abutments
// that stand along the road with wing walls running back into the embankment in line with the bridge. The embankment
// comes down to the road as a steep grass cut from the curb; the walls hold it back at the bridge. Every face a person
// can reach is layered in paint: buffed patches of old color, big bubble-letter pieces with outlines, drop shadows,
// shines and drips, throw-ups and marker tags over them (all made up here), a celebration mural on the right wing.
// Low clearance, so trucks get stuck: a white box truck heading the other way sits under it in the oncoming lane, its
// roof peeled back, hazard lights going, cardboard and aluminum in the road.
// The action button is TAG here: each press sprays a piece on the nearest bare spot ahead (the painted block on the bank,
// both wing walls, both abutments, both halves of the girder) for points x combo.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, TX, setLift } from '../12th-avenue/kit.js';
import { liveOak, sabal, pine, backdrop } from '../12th-avenue/flora.js';
import { initFlora, FLORA } from '../pensacola-beach/flora.js';
import { groundY } from './base.js';
import { FR } from '../../render/batch.js';
import { at, tp, tf, yawOf, place, worldAt } from '../../world/track.js';
import { Solid, paintMat, cab, bar } from '../../world/models.js';
import { SPECIAL } from '../../render/materials.js';
import { tone } from '../../audio.js';
import { sAt } from './route.js';
import { RH } from './street.js';
import { addZone, win } from './action.js';
import { spray, initMist, tickMist } from './mist.js';
import { gesture } from '../../entities/bike.js';

export const BRIDGE = {k:317.9, skew:.3, clear:3.75, deck:4.8};
const sm = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- where things are
// Around the bridge, u is meters along the road from where the rail line crosses at that place across (the line is skewed,
// so it crosses the left curb before the right one), e is meters out from the curb line of that side (the left: the curb
// itself; the right: past the walk, which runs on under the bridge). The bank's height is the berm (a 4.8 m top, 1 on 1.5
// sides) cut back from the road at about 45 degrees; behind the abutment and its wing walls the berm stands at full height.
let Q = null;                                                     // sb, y0 (the road's height under the bridge), tk, cs
const XC = [RH + .3, RH + .3 + .8 + 1.5], EW = [.6, .25];          // the curb line and the abutment face's set-back, left and right
const si = sd => sd < 0 ? 0 : 1;
const ABH = () => (BRIDGE.deck / 2 + 1.6) / Math.cos(BRIDGE.skew); // half the abutment's length along the road
const H0 = () => BRIDGE.clear + 1.95;                              // the rail bed over the road
const ry = a => (at(Q.sb + a), tp.y);                              // the road's height a m along
const xOf = (e, sd) => sd * (XC[si(sd)] + e);
const aOf = (u, e, sd) => u + xOf(e, sd) * Q.tk;
const berm = u => Q.y0 + H0() - Math.max(0, Math.abs(u) * Q.cs - 2.4) / 1.5;
const cut = (a, e) => ry(a) + .12 + Math.max(0, e - .2) * .95;
// The berm runs on along the rail line well past where the rider can see (full height to e 74, gone by 86). Its floor is
// the road's height near the road and the ground's (base.js) away from it, and the mesh's rims dip under the ground.
const EMAX = 90, UMAX = 17;
const _g = new THREE.Vector3();
function floorY(u, e, sd){
  const a = aOf(u, e, sd), road = ry(a) + .03; worldAt(Q.sb + a, xOf(e, sd), 0, _g); const f = road + (groundY(_g.x, _g.z) + .06 - road) * sm(9, 20, e);
  return f - .9 * Math.min(1, sm(15.2, UMAX, Math.abs(u)) + sm(86, EMAX, e));
}
function bankY(u, e, sd){
  const a = aOf(u, e, sd), floor = floorY(u, e, sd), b = floor + Math.max(0, berm(u) - floor) * (1 - sm(74, 86, e));
  if (Math.abs(u) < ABH()) return e < EW[si(sd)] ? floor : Math.max(floor, b);
  return Math.max(floor, Math.min(b, cut(a, e)));
}
const bp = (u, e, sd, y, out = new THREE.Vector3()) => { worldAt(Q.sb + aOf(u, e, sd), xOf(e, sd), 0, out); out.y = y; return out; };
// Is a track spot (s, x) clear of the rail embankment (its toe is 11.5 m either side of the rail line, measured along the
// road) by pad m? For the builders up 17th Ave.
export const offBank = (s, x, pad = 4) => Math.abs(s - sAt(BRIDGE.k) - x * Math.tan(BRIDGE.skew)) > 11.5 + pad || Math.abs(x) > 64;

// ---------------------------------------------------------------- paint
// Layers like the real thing: buffed patches of old color, big pieces in bubble letters (a black outline, a colored
// second line, a 3D drop, a two-tone fill with a shine on each letter, drips and sparkles), throw-ups, marker tags.
// Every word is made up. Fonts fall back to whatever bold sans and hand fonts the phone has.
const BRIGHT = ['#ff3a6a', '#3ad0ff', '#ffd23a', '#7aff4a', '#ff7a1a', '#c84aff', '#ffffff', '#2a6aff', '#ff4ad8', '#1ae8a8'];
const PAL = [['#ff6aa8', '#ff8a1a', '#1ac8d8'], ['#7ae8ff', '#2a6aff', '#ffe23a'], ['#b8ff5a', '#1aa85a', '#ff3a6a'], ['#ffe85a', '#ff7a1a', '#7a2aff'], ['#e8a0ff', '#c83aff', '#3affd0'], ['#ffffff', '#c8d8e8', '#ff3a8a'], ['#ffb03a', '#e8321a', '#ffe23a']];
const SCRAWL = ['JT+MK', 'SKATE 850', 'BAYOU', 'KILO', 'NEON', 'MISS U BUD', 'ZEKE', 'LUV U MOM', 'GULF', 'HI MOM', 'TOO SALTY', 'MOJO', 'BIRDIE', 'DUSTY', 'ACE', 'KAI 08', 'PAX', 'WAVY', 'SUNNY', 'LOLA', 'CJ', 'EASTSIDE', 'RUDY', 'SK8'];
const FB = sz => `900 ${sz | 0}px 'Arial Rounded MT Bold', 'Arial Black', 'Trebuchet MS', Arial, sans-serif`;
const FH = sz => `700 ${sz | 0}px 'Marker Felt', 'Chalkboard SE', 'Segoe Print', 'Comic Sans MS', cursive`;
const shade = (hex, f) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, f); return '#' + c.getHexString(); };
function canvas(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(c){ const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function layers(g, w, h, base, n){
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++){
    g.globalAlpha = rr(.4, .95); g.fillStyle = pickA([shade(base, rr(-.12, .1)), shade(base, rr(-.12, .1)), pickA(BRIGHT), '#8e8c84', '#d8d4c8', '#3a3a3a', '#5a4a6a']);
    const x = rr(-w * .1, w), y = rr(-h * .1, h), ww = rr(w * .05, w * .3), hh = rr(h * .15, h * .6);
    if (rng() < .55) g.fillRect(x, y, ww, hh); else { g.beginPath(); g.ellipse(x, y, ww / 2, hh / 2, rr(0, 3), 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
}
function star(g, x, y, r){ g.beginPath(); for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4, q = i % 2 ? r * .28 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function heart(g, x, y, r, col){ g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .7, y - r * 1.3, x, y - r * .45); g.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); g.fill(); }
function piece(g, text, x, y, sz, [f1, f2, ln], o = {}){
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.sx || 1, 1); g.font = FB(sz); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const d = sz * .1; g.fillStyle = o.drop || '#1a1024'; for (let i = 1; i <= 5; i++) g.fillText(text, d * i / 5, d * i / 5);   // the 3D block
  g.lineWidth = sz * .27; g.strokeStyle = '#120c18'; g.strokeText(text, 0, 0);
  g.lineWidth = sz * .14; g.strokeStyle = ln; g.strokeText(text, 0, 0);
  const gr = g.createLinearGradient(0, -sz * .45, 0, sz * .45); gr.addColorStop(0, f1); gr.addColorStop(.55, f2); gr.addColorStop(1, shade(f2, -.14));
  g.fillStyle = '#ffffff'; g.fillText(text, -sz * .028, -sz * .032); g.fillStyle = gr; g.fillText(text, sz * .008, sz * .01);
  const m = g.measureText(text).width;
  g.fillStyle = f2; for (let i = 0; i < (o.drips ?? 5); i++){ const dx = rr(-m / 2, m / 2), dl = rr(sz * .12, sz * .5); g.fillRect(dx, sz * .28, sz * .045, dl); g.beginPath(); g.arc(dx + sz * .022, sz * .28 + dl, sz * .035, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; for (let i = 0; i < (o.stars ?? 3); i++) star(g, rr(-m / 2, m / 2), rr(-sz * .62, -sz * .3), sz * .1);
  g.restore();
}
function scrawl(g, text, x, y, sz, col, rot = 0){ g.save(); g.translate(x, y); g.rotate(rot); g.font = FH(sz); g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, sz * .07); g.strokeStyle = col; g.strokeText(text, 0, 0); g.restore(); }
function throwup(g, text, x, y, sz, fill, line){ g.save(); g.translate(x, y); g.rotate(rr(-.12, .12)); g.font = FB(sz); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = sz * .22; g.strokeStyle = line; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); }
function scatter(g, w, h, n, y0 = 0, y1 = h){ for (let i = 0; i < n; i++) scrawl(g, pickA(SCRAWL), rr(0, w * .9), rr(y0, y1), rr(h * .05, h * .11), pickA(['#141414', '#ffffff', '#141414', pickA(BRIGHT)]), rr(-.25, .2)); }
// The south girder's face: the long green fascia over the lanes.
function fasciaTex(words){
  const [c, g] = canvas(2048, 160), w = 2048, h = 160;
  layers(g, w, h, '#2e5a3a', 26);
  for (let x = 0; x < w; x += 96){ g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 4, h); }   // the stiffeners' lines
  const [a, b, d] = words;
  piece(g, a, 320, 82, 74, pickA(PAL), {sx:.95}); piece(g, b, 1024, 80, 96, PAL[0], {sx:.9, drips:8}); piece(g, d, 1730, 84, 70, pickA(PAL));
  for (let i = 0; i < 4; i++) heart(g, rr(80, w - 80), rr(30, 130), rr(10, 18), pickA(['#ff3a6a', '#ff4ad8', '#ffffff']));
  scatter(g, w, h, 22, 20, 150);
  g.fillStyle = 'rgba(80,40,20,.35)'; for (let i = 0; i < 40; i++) g.fillRect(rr(0, w), rr(h * .75, h), rr(2, 5), rr(6, 30));   // rust weeping from the bottom flange
  return texOf(c);
}
// A wing wall facing the approaching rider: one big piece, a proposal, a throw-up, tags. `road` is the side of the canvas
// that stands by the road (the tall end of the wall).
function wingTex(big, road){
  const [c, g] = canvas(1024, 640), w = 1024, h = 640, near = road === 'right' ? x => w - x : x => x;
  layers(g, w, h, '#8e8c84', 30);
  piece(g, big, near(340), 230, 210, PAL[0], {sx:.82, drips:9, stars:5});
  throwup(g, '850', near(760), 120, 120, '#ffe23a', '#141414');
  piece(g, 'MARRY ME KAT?', near(330), 470, 62, PAL[4], {drips:4, stars:2}); heart(g, near(640), 470, 44, '#ff2a4a'); heart(g, near(640), 470, 26, '#ff8aa8');
  scatter(g, w, h, 26, 30, 620);
  return texOf(c);
}
// The right wing's mural: a celebration painted over everything (as the bridge is used for birthdays and proposals).
function muralTex(){
  const [c, g] = canvas(1024, 640), w = 1024, h = 640;
  layers(g, w, h, '#7a7a74', 18);
  const sky = g.createLinearGradient(0, 40, 0, 420); sky.addColorStop(0, '#2a3a8a'); sky.addColorStop(.45, '#e85a8a'); sky.addColorStop(.8, '#ffb03a'); sky.addColorStop(1, '#ffe27a');
  g.fillStyle = sky; g.fillRect(40, 40, 900, 400);
  g.fillStyle = '#ffe85a'; g.beginPath(); g.arc(420, 380, 110, Math.PI, 0); g.fill(); g.fillStyle = '#ff9a3a'; for (let i = 0; i < 4; i++) g.fillRect(310, 330 + i * 14, 220, 5);
  for (let i = 0; i < 4; i++){ g.fillStyle = ['#1a6aa8', '#2a8ac8', '#1a5a98', '#3aa8d8'][i]; g.beginPath(); g.moveTo(40, 380 + i * 18); for (let x = 40; x <= 940; x += 30) g.quadraticCurveTo(x + 15, 368 + i * 18 + (i % 2 ? 10 : -10), x + 30, 380 + i * 18); g.lineTo(940, 440); g.lineTo(40, 440); g.closePath(); g.fill(); }
  g.fillStyle = '#141418'; for (const [x, y, s] of [[640, 150, 1], [760, 210, .7]]){ g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-90, 0); g.quadraticCurveTo(-45, -36, 0, -4); g.quadraticCurveTo(45, -36, 90, 0); g.quadraticCurveTo(45, -18, 0, 6); g.quadraticCurveTo(-45, -18, -90, 0); g.fill(); g.fillRect(-4, -8, 34, 8); g.restore(); }   // pelicans gliding
  g.strokeStyle = '#141418'; g.lineWidth = 10; g.strokeRect(40, 40, 900, 400);
  piece(g, 'HAPPY 50TH RAY!', 480, 520, 84, PAL[6], {sx:.86, drips:6, stars:4});
  scrawl(g, 'love, the bayou crew', 560, 600, 34, '#ffffff');
  scatter(g, w, h, 10, 590, 630);
  return texOf(c);
}
// An abutment face along the road (seen while passing under): layered pieces and tags floor to girder.
function abutTex(words){
  const [c, g] = canvas(1024, 640), w = 1024, h = 640;
  layers(g, w, h, '#8a8a82', 34);
  piece(g, words[0], 300, 210, 150, pickA(PAL), {sx:.85, drips:7}); piece(g, words[1], 740, 380, 120, pickA(PAL), {sx:.85}); throwup(g, words[2], 260, 470, 96, pickA(BRIGHT), '#141414');
  heart(g, rr(600, 900), rr(120, 200), 40, '#ff3a6a');
  scatter(g, w, h, 30, 30, 620);
  return texOf(c);
}
// The picket railing on top: pale bars with gaps you can see through, sprayed across.
function picketTex(){
  const [c, g] = canvas(1024, 128), w = 1024, h = 128;
  g.fillStyle = '#d4d8d2'; for (let x = 2; x < w; x += 14) g.fillRect(x, 0, 7, h);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 7; i++) throwup(g, pickA(['PCOLA', '850', 'GO', 'XO', 'SK8', 'BAYOU', 'JT']), rr(40, w - 40), rr(40, 90), rr(40, 70), pickA(BRIGHT), '#141414');
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 20, w, 20);
  const t = texOf(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function blockTex(){ const [c, g] = canvas(256, 96); layers(g, 256, 96, '#a4a098', 8); throwup(g, 'PEACE', 128, 50, 54, '#7ae8ff', '#141414'); scatter(g, 256, 96, 5, 10, 90); return texOf(c); }

// The rider's own piece: a bright word in bubble letters with an outline and a shine, on a clear background.
const TAGS = [['PICKUP CREW', '#ff3a6a', '#ffd23a'], ['850', '#3ad0ff', '#ffffff'], ['STAY SALTY', '#7aff4a', '#141414'], ['PCOLA', '#ffd23a', '#c84aff'], ['WE ROLL ON', '#ff7a1a', '#ffffff'], ['BIKE LIFE', '#ff4ad8', '#141414'], ['ROLL ON', '#ffe23a', '#2a6aff']];
function tagTex([word, fill, line]){
  const [c, g] = canvas(512, 192), sz = word.length > 6 ? 92 : 140;
  g.font = FB(sz); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26; g.strokeStyle = '#141414'; g.strokeText(word, 256, 100); g.lineWidth = 12; g.strokeStyle = line; g.strokeText(word, 256, 100);
  g.fillStyle = fill; g.fillText(word, 256, 100); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(word, 250, 93); g.fillStyle = fill; g.fillText(word, 256, 100 + 6);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++){ g.beginPath(); g.arc(rr(60, 450), rr(40, 160), rr(3, 7), 0, 7); g.fill(); }
  return texOf(c);
}

let spots = [], truck = null, lamps = null, PT = null, GIR = null;   // GIR: the south fascia girder (its +z face is painted)
// ---------------------------------------------------------------- the banks and walls
// One mesh of world points in rows (each row a list of points), grass with patches of dry growth.
function grid(rows, mat){
  const pos = [], uv = [], col = [], idx = [], n = rows[0].length, c = new THREE.Color(), dry = new THREE.Color('#d8c898'), dark = new THREE.Color('#b8c8a0');
  for (const row of rows) for (const p of row){
    pos.push(p.x, p.y, p.z); uv.push(p.x / 5, p.z / 5);
    const q = .5 + .5 * Math.sin(p.x * .13 + p.z * .09) * Math.sin(p.x * .07 - p.z * .11); c.set('#ffffff'); if (q > .55) c.lerp(dry, Math.min(1, (q - .55) * 2.2)); else if (q < .25) c.lerp(dark, (.25 - q) * 2.5);
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++){ const a = j * n + i, b = a + 1, d = a + n, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; W.LG.add(m); return m;
}
// A wall face: columns of [bottom point, top point, u], v from height (vTop at yRef, 0 at yRef - vH).
function face(cols, mat, yRef, vH){
  const pos = [], uv = [], idx = [];
  cols.forEach(([p, q, u], i) => { pos.push(p.x, p.y, p.z, q.x, q.y, q.z); uv.push(u, 1 - (yRef - p.y) / vH, u, 1 - (yRef - q.y) / vH); if (i){ const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; W.LG.add(m); return m;
}
const lin = (a, b, n) => Array.from({length:n + 1}, (_, i) => a + (b - a) * i / n);
function buildBanks(){
  const grass = new THREE.MeshLambertMaterial({map:TX.grass, vertexColors:true, side:THREE.DoubleSide}), A = ABH();
  const ES = [0, .3, .7, 1.2, 1.8, 2.5, 3.3, 4.2, 5.2, 6.4, 7.8, 9.4, 11.2, 13.4, 16, 19, 22.5, 26.5, 31, 36, 41, 47, 53, 59, 65, 71, 76, 80, 83, 86, 88, EMAX];
  const US = [A, 5, 6, 7, 8, 9, 10, 10.8, 11.5, 12.3, 13.2, 14.2, 15.2, 16.1, UMAX];
  for (const sd of [-1, 1]){
    const ew = EW[si(sd)], rowsAt = us => us.map(u => ES.map(e => bp(u, e, sd, bankY(u, e, sd))));
    grid(rowsAt([...US].reverse().map(u => -u)), grass);                                       // south of the bridge
    grid(rowsAt(US), grass);                                                                       // north of it
    const EM = [...ES.filter(e => e < ew), ew - .001, ew + .001, ...ES.filter(e => e > ew + .2)];   // behind the abutment: the floor in front of it, the berm behind
    grid(lin(-A, A, 8).map(u => EM.map(e => bp(u, e, sd, e < ew ? ry(aOf(u, e, sd)) + .03 : bankY(u, e, sd)))), grass);
  }
}
function buildWalls(){
  const A = ABH(), conc = new THREE.MeshLambertMaterial({color:'#a6a29a'}), yTop = Q.y0 + H0();
  const mat = t => new THREE.MeshLambertMaterial({map:t, side:THREE.DoubleSide});
  const T = {abL:mat(abutTex(['FREE HUGS', 'BIG BRO 30', 'WAVY'])), abR:mat(abutTex(['BAYOU KINGS', 'STAY GOLD', 'ROLL'])), wgL:mat(wingTex('SALTY', 'right')), wgR:mat(muralTex()), back:mat(abutTex(['SUMMER 26', 'GO BIG', 'XO']))};
  const spotsOut = {};
  for (const sd of [-1, 1]){
    const ew = EW[si(sd)], e0 = ew - .02;
    // the abutment face along the road, floor to just over the bank, its top following the berm
    const cols = lin(-A, A, 10).map(u => { const a = aOf(u, e0, sd), top = bankY(u, ew + .05, sd) + .22; return [bp(u, e0, sd, ry(a) - .3), bp(u, e0, sd, top), sd < 0 ? (u + A) / (2 * A) : (A - u) / (2 * A)]; });
    face(cols, sd < 0 ? T.abL : T.abR, yTop + .2, 6.6);
    // the coping along its top
    face(lin(-A, A, 10).map(u => { const top = bankY(u, ew + .05, sd) + .22; return [bp(u, e0, sd, top), bp(u, ew + .4, sd, top), 0]; }), conc, yTop, 1);
    // the wing walls at both ends, in line with the bridge: from the abutment out until the cut slope reaches their top
    for (const su of [-1, 1]){
      const u = su * (A + .02), top = berm(A) + .18; let eEnd = ew; while (eEnd < 30 && cut(aOf(u, eEnd, sd), eEnd) < top - .05) eEnd += .25;
      const es = lin(ew - .02, eEnd, 10), south = su < 0, tex = south ? (sd < 0 ? T.wgL : T.wgR) : T.back;
      face(es.map(e => [bp(u, e, sd, Math.min(top - .05, bankY(u + su * .3, e, sd)) - .25), bp(u, e, sd, top), sd < 0 ? (eEnd - e) / (eEnd - ew) : (e - ew) / (eEnd - ew)]), tex, top, 5.8);
      face(es.map(e => [bp(u, e, sd, top), bp(u - su * .35, e, sd, top), 0]), conc, top, 1);
      if (south) spotsOut[sd] = {u: u - .06, e:ew + (eEnd - ew) * .3, y:top - 1.5, len:eEnd - ew};
    }
  }
  return spotsOut;
}

// ---------------------------------------------------------------- the span
function buildSpan(){
  const B = BRIDGE, cl = B.clear, A = ABH(), dz = B.deck / 2;
  // the span's frame: on the road's center under the rail line, turned by the skew; local x runs along the rail line
  at(Q.sb); const yaw = yawOf(tf) + B.skew, o = tp.clone(); o.y = Q.y0;
  const xL = -(XC[0] + EW[0]) / Q.cs - 1.6, xR = (XC[1] + EW[1]) / Q.cs + 1.6, span = xR - xL, cx = (xL + xR) / 2;
  const frame = new THREE.Group(); frame.position.copy(o); frame.rotation.y = yaw; W.LG.add(frame);
  const green = new THREE.MeshLambertMaterial({color:'#2e5a3a'}), fS = new THREE.MeshLambertMaterial({map:fasciaTex(['CLASS OF 27', 'PENSACOLA STRONG', 'HAPPY 18TH JO!'])}), fN = new THREE.MeshLambertMaterial({map:fasciaTex(['850 4EVER', 'BAYOU KIDS', 'SUMMER 26'])});
  // the two fascia girders, painted on their outer faces (+z faces the rider coming up from the south)
  for (const [z, f, idx] of [[dz + .15, fS, 4], [-dz - .15, fN, 5]]){ const m = new THREE.Mesh(new THREE.BoxGeometry(span, 1.8, .3), [0, 1, 2, 3, 4, 5].map(i => i === idx ? f : green)); if (idx === 4) GIR = m; m.position.set(cx, cl + .9, z); m.castShadow = m.receiveShadow = true; frame.add(m); }
  // everything else is batched in the same frame
  fr(Q.sb, 0); const put = fn => { FR.makeRotationY(yaw); FR.setPosition(o); fn(); };
  put(() => {
    for (const z of [dz + .15, -dz - .15]){
      for (const y of [cl + .02, cl + 1.82]) P('box', '#2a5236', cx, y, z, span, .07, .62);                                   // flanges
      for (let x = xL + .8; x < xR; x += 1.45) P('box', '#2c5638', x, cl + .9, z + Math.sign(z) * .17, .09, 1.7, .05);          // stiffeners
    }
    // rusty stringers and cross frames underneath
    for (const z of [-1.2, 0, 1.2]){ P('box', '#6a4028', cx, cl + 1.12, z, span, 1.3, .05); P('box', '#5a3620', cx, cl + .48, z, span, .05, .42); P('box', '#7a4a2a', cx, cl + 1.76, z, span, .05, .42); }
    const bays = [[-dz - .15, -1.2], [-1.2, 0], [0, 1.2], [1.2, dz + .15]];
    for (let x = xL + 1.2; x < xR - .6; x += 2.3) for (const [z0, z1] of bays){ const zm = (z0 + z1) / 2, L = Math.hypot(z1 - z0, 1.1), a = Math.atan2(1.1, z1 - z0);
      P('box', '#5a3a26', x, cl + 1.12, zm, .06, .06, L, a, 0, 0); P('box', '#5a3a26', x, cl + 1.12, zm, .06, .06, L, -a, 0, 0); P('box', '#4a3020', x, cl + .55, zm, .07, .07, z1 - z0); }
    for (let i = 0; i < 26; i++) P('box', pickA(['#8a4a22', '#9a5a2a', '#6a3a1a', '#3a6a48']), rr(xL + 1, xR - 1), cl + rr(.5, 1.7), pickA([-1.2, 0, 1.2]) + .03, rr(.3, 1.4), rr(.1, .5), .02);   // rust blooms and old green paint
    // the deck, the ballast, ties and rails, on out along the berm both ways
    P('box', '#4a3a2e', cx, cl + 1.9, 0, span, .1, B.deck + .6);
    const run0 = xL - 76, run1 = xR + 76;
    P('box', '#8e897e', (run0 + run1) / 2, cl + 2.06, 0, run1 - run0, .26, B.deck - .6); P('box', '#7e796e', (run0 + run1) / 2, cl + 2.0, 0, run1 - run0, .2, B.deck + .4);   // the ballast, its foot spread
    for (let x = run0 + .3; x < run1; x += .62) P('box', pickA(['#5a4030', '#4a3628', '#62483a']), x, cl + 2.33, 0, .24, .12, 2.6);
    for (const z of [-.72, .72]){ P('box', '#5a4a40', (run0 + run1) / 2, cl + 2.45, z, run1 - run0, .14, .08); P('box', '#9a9a98', (run0 + run1) / 2, cl + 2.53, z, run1 - run0, .025, .07); }
    // the picket railing: green top and bottom rails and posts, the pickets themselves are one see-through panel each side
    for (const z of [dz + .32, -dz - .32]){
      P('box', '#2e5a3a', cx, cl + 3.2, z, span + 2, .1, .12); P('box', '#2e5a3a', cx, cl + 2.0, z, span + 2, .1, .1);
      for (let x = xL - 1; x <= xR + 1; x += 2.5) P('box', '#2e5a3a', x, cl + 2.6, z, .12, 1.3, .12);
      for (const x of [xL - 1.1, xR + 1.1]){ P('box', '#2e5a3a', x, cl + 2.7, z, .5, 1.6, .5); P('box', '#e8c21a', x, cl + 2.8, z + Math.sign(z) * .26, .3, .3, .02); }
    }
  });
  for (const z of [dz + .32, -dz - .32]){ const m = new THREE.Mesh(new THREE.PlaneGeometry(span + 2, 1.15), new THREE.MeshLambertMaterial({map:PT, alphaTest:.5, side:THREE.DoubleSide})); m.material.map.repeat.set((span + 2) / 8, 1); m.position.set(cx, cl + 2.6, z); frame.add(m); }
  // the clearance sign on the south girder over the lanes
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .6), new THREE.MeshLambertMaterial({map:signTex('LOW CLEARANCE 12\'-3"')})); sg.position.set(0, cl + .9, dz + .33); frame.add(sg);
  return {xL, xR, cx};
}
const TEXC = {};
function signTex(t){ if (TEXC[t]) return TEXC[t]; const [c, g] = canvas(256, 80); g.fillStyle = '#f2c81a'; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#141414'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 72); g.fillStyle = '#141414'; g.font = 'bold 26px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 41); return TEXC[t] = texOf(c); }
// What grows and lies on the banks: palmettos and scrub at the top, a painted concrete block and a leaning painted board
// at the foot of the left bank (photo 317).
function bankProps(){
  for (const sd of [-1, 1]) for (let i = 0; i < 16; i++){
    const u = (rng() < .5 ? -1 : 1) * rr(ABH() + 2, 30), e = rr(3, 30), y = bankY(u, e, sd), p = bp(u, e, sd, y); if (y < ry(aOf(u, e, sd)) + .4) continue;
    FR.makeRotationY(rng() * 6); FR.setPosition(p.x, p.y, p.z);
    if (rng() < .45) P('tuft', pickA(['#5a7a3a', '#4a6a30', '#6a8a44']), 0, 0, 0, rr(1.4, 2.2), rr(1, 1.5), rr(1.4, 2.2)); else P('blob', pickA(['#3c5a2c', '#46622f', '#52683a', '#5a6a3a']), 0, .35, 0, rr(.8, 1.6), rr(.5, .9), rr(.8, 1.6));
  }
  const bl = bp(-11, 2.2, -1, 0); bl.y = bankY(-11, 2.2, -1);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(2.4, .8, .6), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshLambertMaterial({map:blockTex()}) : new THREE.MeshLambertMaterial({color:'#9a968e'})));
  at(Q.sb - 11); blk.position.copy(bl); blk.position.y += .3; blk.rotation.set(-.15, yawOf(tf) + BRIDGE.skew, 0); blk.castShadow = true; W.LG.add(blk);
  const bd = bp(-7.2, 3.4, -1, bankY(-7.2, 3.4, -1)), board = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .04), new THREE.MeshLambertMaterial({map:signTex('CAR WASH SAT')}));
  board.position.copy(bd); board.position.y += .5; board.rotation.set(-.5, yawOf(tf) + .7, .35); W.LG.add(board);
  return {s:Q.sb + aOf(-11, 2.2, -1) - .32, x:xOf(2.2, -1), y:bl.y - ry(aOf(-11, 2.2, -1)) + .32, m:blk};
}

// Scrub and trees on the embankment both ways (photos 313 to 317: palmettos and a cabbage palm on the left bank near the
// road, oaks and pines along the top beyond): low growth near the road so the painted walls show, thickening outward until
// the line of the rails runs into the woods out of sight.
function bankTrees(){
  initFlora(); const sb = Q.sb, tk = Q.tk;
  setLift((s, x) => { const sd = x < 0 ? -1 : 1, e = Math.abs(x) - XC[si(sd)], u = s - sb - x * tk; at(s); return bankY(u, e, sd) - tp.y - .05; });
  for (const sd of [-1, 1]){
    // weeds along both edges of the ballast, so from the road the rails are only glimpsed over the crest
    // (thicker on the south shoulder, the one the rider sees: scrub a meter or more tall over the rails' height)
    for (const su of [-1, 1]) for (let e = 1.5; e < 80; e += su < 0 ? rr(1, 1.6) : rr(2, 3.4)){
      const u = su * rr(2.4, 3.3), x = xOf(e, sd), s = sb + u + x * tk; fr(s, x, 0, rng() * 6);
      if (rng() < .45) P('tuft', pickA(['#6a8444', '#5a7a3a', '#8a9452', '#a09a5a']), 0, -.05, 0, rr(1.4, 2.2), rr(1, 1.6), rr(1.4, 2.2));
      else P('blob', pickA(['#4a6434', '#56683a', '#3c5a2c', '#5a6a3a']), 0, .45, 0, rr(.8, 1.4), rr(.8, 1.2), rr(.8, 1.4), 0, rng() * 3, 0);
    }
    for (let e = 8; e < 90; e += rr(3, 5)) for (const su of [-1, 1]){
      const near = e < 18, mid = e < 34; if (near && rng() < .4) continue;
      const u = su * rr(3.4, 10.4), x = xOf(e, sd), s = sb + u + x * tk, t = rng();
      if (near){ if (t < .65) FLORA.fan(s, x, rr(1, 1.6)); else if (t < .88) FLORA.scrub(s, x, rr(.6, .9)); else sabal(s, x, 0); continue; }
      if (mid){ if (t < .4) FLORA.fan(s, x, rr(1.1, 1.6)); else if (t < .62) FLORA.thicket(s, x, rr(.6, .9)); else if (t < .74) liveOak(s, x, rr(.6, .8), .3, 0); else if (t < .87) sabal(s, x, 0); else pine(s, x); continue; }
      if (t < .14) liveOak(s, x, rr(.8, 1.1), .3, 0); else if (t < .56) backdrop(s, x); else if (t < .7) pine(s, x); else if (t < .82) FLORA.thicket(s, x, rr(.8, 1.1)); else if (t < .9) sabal(s, x, 0); else FLORA.fan(s, x, 1.4);
      if (e > 46 && rng() < .4) backdrop(sb - su * rr(3.4, 9) + x * tk, x);   // the far slope too, out where both show
    }
  }
  setLift(null);
}

// ---------------------------------------------------------------- the stuck truck
// A white box truck with a blue stripe (no name on it), cab facing the rider: grille and bumper, mirrors on arms, a fuel
// tank and steps, dual rear wheels, mud flaps; the box ribbed, its roll-up door at the back over an underride bar. Its
// front top is crushed under the girder and the roof is torn back in a crumpled roll, strips of skin hanging down.
function truckGeo(){
  const S = new Solid(), WHT = '#f2f2ee', DK = '#2c2e34', AL = '#c8ccd0', BLU = '#2a5aa8', CH = '#d8dce0';
  S.box(DK, .9, .22, 8.6, 0, .72, 1.2);                                                                                 // frame rails
  cab(S, { z0:-3.62, zc:-2.5, zw:-2.22, zb:-1.0, hw:1.1, hood:.98, y0:.84, hoodY:1.62, beltY:1.76, roofY:2.62, arches:[[-2.55, .48]] }, WHT, 1);
  S.box('#1a1c20', 1.5, .52, .06, 0, 1.22, -3.66); for (let i = 0; i < 5; i++) S.box(CH, 1.42, .03, .02, 0, 1.02 + i * .1, -3.7, 0, 0, 0, 2);   // grille and its bars
  S.box(CH, 1.62, .06, .06, 0, 1.5, -3.68, 0, 0, 0, 2); S.box(CH, 2.3, .26, .22, 0, .72, -3.72, 0, 0, 0, 2);       // the grille's surround, the bumper
  for (const sx of [-1, 1]){
    S.wheel(sx * 1.0, -2.55, .48, .3, sx, '#d4d7dc'); S.wheel(sx * .92, 4.1, .48, .56, sx, '#d4d7dc'); S.fender(WHT, sx * .82, sx * 1.16, .48, -2.55, .62, .5, Math.PI - .5, 6, 1);
    S.box('#f8f4d8', .3, .2, .08, sx * .7, 1.36, -3.6, 0, -sx * .2, 0, 2);                                             // headlights
    bar(S, '#18181a', [sx * 1.1, 2.15, -2.25], [sx * 1.42, 2.05, -2.3], .03); S.box('#18181a', .1, .42, .2, sx * 1.46, 2.0, -2.3); S.box('#9ab0c0', .02, .36, .16, sx * 1.51, 2.0, -2.3, 0, 0, 0, 2);   // mirrors on arms
    S.box('#1a1a1c', .3, .06, .5, sx * 1.12, .62, -1.75);                                                              // the step
    S.box('#141416', .5, .55, .04, sx * .92, .55, 4.7);                                                                // mud flaps
    S.box('#ffb21a', .05, .08, .12, sx * 1.3, 1.1, .2, 0, 0, 0, 2); S.box('#ffb21a', .05, .08, .12, sx * 1.3, 1.1, 3.0, 0, 0, 0, 2);   // side markers
  }
  S.cyl(AL, .27, .27, [-.98, .74, -1.5], [-.98, .74, -.35], 12, 2);                                                    // the fuel tank
  // the box: white sides with aluminum ribs and rails, a blue stripe, the roll-up door
  const z0 = -.85, z1 = 5.7, top = 3.95;
  for (const sx of [-1, 1]){
    S.box(WHT, .05, top - 1.0, z1 - z0, sx * 1.26, (top + 1.0) / 2, (z0 + z1) / 2, 0, 0, 0, 1);
    for (let z = z0 + .5; z < z1; z += .55) S.box(AL, .04, top - 1.05, .06, sx * 1.29, (top + 1) / 2, z);
    for (const y of [1.02, top - .02]) S.box(AL, .06, .1, z1 - z0, sx * 1.29, y, (z0 + z1) / 2);
    S.box(BLU, .02, .32, z1 - z0 - .2, sx * 1.3, 1.55, (z0 + z1) / 2, 0, 0, 0, 1); S.box(BLU, .02, .08, z1 - z0 - .2, sx * 1.3, 1.82, (z0 + z1) / 2, 0, 0, 0, 1);
  }
  S.box(WHT, 2.5, top - 1.0, .06, 0, (top + 1) / 2, z1);
  for (let y = 1.15; y < top - .1; y += .26) S.box('#e2e2dc', 2.3, .03, .03, 0, y, z1 + .04);                         // the door's slats
  S.box(AL, .06, top - 1.0, .08, -1.2, (top + 1) / 2, z1 + .04); S.box(AL, .06, top - 1.0, .08, 1.2, (top + 1) / 2, z1 + .04); S.box(DK, .3, .06, .06, 0, 1.3, z1 + .07);
  for (const sx of [-1, 1]) S.box('#c81e1e', .14, .3, .05, sx * 1.1, 1.0, z1 + .05, 0, 0, 0, 2);                       // tail lights
  S.box(DK, 2.3, .12, .1, 0, .55, z1 + .2); for (const sx of [-1, 1]) S.box(DK, .08, .5, .08, sx * .8, .78, z1 + .12);  // the underride bar
  S.box(AL, 2.56, .12, .1, 0, 1.0, z1 + .02);
  S.box(WHT, 2.5, 2.3, .06, 0, 2.15, z0, -.12, 0, 0, 1);                                                               // the front wall, pushed in at the top
  for (let i = 0; i < 4; i++) S.box(AL, 2.4, .05, .05, rr(-.05, .05), 3.0 + i * .2, z0 + .1 + i * .06, rr(-.3, .3), rr(-.1, .1), rr(-.06, .06));   // its crumpled top rail
  S.box(AL, 2.52, .08, 3.3, 0, top, 4.05);                                                                             // the roof that is left
  for (let i = 0; i < 9; i++){ const a = i / 8 * 3.6, r = .55 - i * .03; S.box(AL, 2.3 - i * .06, .05, .5, rr(-.08, .08), top + .3 + Math.sin(a) * r * 1.6, 2.3 - Math.cos(a) * r * 1.4 + i * .02, a, rr(-.15, .15), rr(-.1, .1)); }   // the curl
  S.box(AL, .05, .5, 2.6, -1.3, top - .45, 1.0, .2, .1, .35); S.box(AL, .05, .9, .4, 1.31, top - .5, .3, .1, 0, -.2);   // torn strips hanging down the sides
  for (let i = 0; i < 6; i++) S.box(AL, rr(.3, .7), .04, rr(.3, .6), rr(-1, 1), top + rr(-.3, .1), rr(-.6, .6), rr(-.6, .6), rr(-1, 1), rr(-.6, .6));   // jagged edges
  for (let i = 0; i < 5; i++) S.box('#3a3a3a', rr(.2, .8), rr(.02, .05), .01, 1.29 * (rng() < .5 ? -1 : 1), rr(2.6, 3.8), rr(-.6, 1.6));               // scrapes
  return S.geometry();
}
function buildTruck(){
  const sb = Q.sb, g = new THREE.Group(), m = new THREE.Mesh(truckGeo(), paintMat()); m.castShadow = true; g.add(m);
  lamps = []; for (const [x, z] of [[-.95, -3.55], [.95, -3.55], [-1.25, 5.72], [1.25, 5.72]]){ const l = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .06), SPECIAL.amber); l.position.set(x, 1.25, z); g.add(l); lamps.push(l); }
  const st = sb - .1, x = -2.15; place(g, st, x, 0, Math.PI); W.LG.add(g); truck = {g, s:st, x};
  W.haz.push({t:'boxtruck', s:st + 1, x, w:2.7, d:9.8, say:['STUCK BOX TRUCK!', 'IT DID NOT FIT. NEITHER DO YOU.']});
  // what fell off it: cardboard boxes, a sheet of aluminum, a strip of roof in the oncoming lane
  fr(st - 5.5, -2.6, 0, .3); P('box', '#b8946a', 0, .25, 0, .6, .5, .5, 0, .3, 0); P('box', '#c8a47a', .7, .2, .5, .5, .4, .4, .2, .9, 0); P('box', '#b8946a', -.4, .18, -.9, .45, .36, .45, 0, .2, .4); P('box', '#a8845a', .3, .5, -.2, .4, .3, .4, .3, .5, .1);
  fr(st - 7.5, -1.7, .02, .8); P('box', '#c8ccd0', 0, .02, 0, .9, .03, 2.2, .05, 0, .08); P('box', '#d8dcd8', .5, .04, 1.4, .3, .02, 1.2, .2, .6, .1);
  W.haz.push({t:'boxtruck', s:st - 5.8, x:-2.3, w:1.6, d:1.6, say:['CARDBOARD BOXES!', 'FROM THE TRUCK UNDER THE BRIDGE.']});
  // cones set out behind it on the oncoming side
  for (const [ds, dx] of [[-10, -1.2], [-12.5, -1.5], [-15, -1.8]]){ fr(st + ds, dx); P('cone', '#ff6a1a', 0, .35, 0, .22, .7, .22); P('cyl', '#f2f2ee', 0, .42, 0, .16, .08, .16); }
}

// ---------------------------------------------------------------- tagging
// Each spot's piece is drawn through a mask that starts black (nothing shows) and takes the paint where it lands
// (mist.js), so the piece is painted on in the stroke; the plane is in the scene from the start so its shader is ready.
function addSpot(s, x, y, ry, w, h){
  const t = TAGS[spots.length % TAGS.length], mk = maskOf(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({map:tagTex(t), alphaMap:mk.tex, transparent:true, alphaTest:.05, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, side:THREE.DoubleSide}));
  at(s); m.position.copy(tp).addScaledVector(new THREE.Vector3(-tf.z, 0, tf.x), x); m.position.y += y; m.rotation.y = yawOf(tf) + ry; m.renderOrder = 3; W.LG.add(m);
  spots.push({s, x, y, w, h, m, mk, done:false, tg:false, word:t[0], col:t[1]});
}
function maskOf(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 64);
  const tex = new THREE.CanvasTexture(c); return {c, g, tex, dirty:false};
}
// paint landed at (u, v) on the piece: a soft dab in the mask, more where more lands
function dab(q, u, v){
  const {g} = q.mk, x = u * 128, y = (1 - v) * 64, r = 7 + Math.random() * 7, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(.55, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); q.mk.dirty = true;
}
// Where the rider can paint: the block on the left bank, both south wing walls, both abutment faces, the girder's halves.
function buildSpots(blk, wings){
  const B = BRIDGE, A = ABH(), sk = B.skew;
  addSpot(blk.s, blk.x, blk.y, sk, 1.7, .6);
  { const m = spots[0].m; blk.m.updateMatrixWorld(); m.position.copy(blk.m.localToWorld(new THREE.Vector3(0, 0, .312))); m.quaternion.copy(blk.m.quaternion); }   // flat on the block's painted face (it leans back)
  for (const sd of [-1, 1]){ const w = wings[sd]; if (!w) continue; const a = aOf(w.u, w.e, sd); addSpot(Q.sb + a - .05, xOf(w.e, sd), w.y - ry(a), sk, Math.min(3.4, w.len * 1.1), 1.2); }
  for (const sd of [-1, 1]){ const e = EW[si(sd)] - .06, u = -A * .35; addSpot(Q.sb + aOf(u, e, sd), xOf(e, sd), 1.9, sd < 0 ? Math.PI / 2 : -Math.PI / 2, 3.6, 1.4); }
  // the girder's halves over each lane, laid flat on its painted face just proud of the stiffeners (worked out from the
  // track alone they came out turned a little and partly inside the girder, so the piece never showed)
  GIR.updateWorldMatrix(true, false);
  for (const x of [-2.3, 2.3]){ const a = x * Q.tk - (B.deck / 2 + .34) / Q.cs; addSpot(Q.sb + a, x, Q.y0 + B.clear + .95 - ry(a), sk, 3.2, 1.1);
    const m = spots[spots.length - 1].m, p = GIR.worldToLocal(m.position.clone()); p.z = .2; m.position.copy(GIR.localToWorld(p)); GIR.getWorldQuaternion(m.quaternion); }
}
// The spot a press would paint: the nearest untagged one from 1 m behind to 36 m ahead.
function pickSpot(){ let q = null; for (const p of spots){ const d = p.s - G.ps; if (p.done || p.tg || d < -1 || d > 36) continue; if (!q || p.s < q.s || (p.s === q.s && Math.abs(p.x - G.px) < Math.abs(q.x - G.px))) q = p; } return q; }
const aimSpot = () => { const q = pickSpot(); return q ? {s:q.s, x:q.x, y:q.y + .8} : null; };
// A press: the rider holds a can out at the piece (gesture) and the mist paints it (spray); it counts once most of the
// paint is down, and the piece is whole when all of it is.
function tag(){
  const q = pickSpot();
  if (!q) return false;
  q.tg = true; const m = q.m, sd = q.x >= G.px ? 1 : -1, fb = new THREE.Vector3();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion), out = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion);
  if (out.dot(worldAt(G.ps, G.px, 1.5, fb).sub(m.position)) < 0) out.negate();        // off the wall toward the road
  gesture('spray', m.position, .95, q.col);
  spray({to:m.position, right, up, out, w:q.w, h:q.h, col:new THREE.Color(q.col), from:() => worldAt(G.ps, G.px + sd * .45, 1.45, fb), land:(u, v) => dab(q, u, v),
    done:() => { q.done = true; win('tag', 200, 'TAGGED! ' + q.word, q.col, q.s, q.x, q.y + 1); tone(523, .06, 'square', 0, .035); tone(784, .1, 'square', 0, .035, .07); },
    end:() => { q.mk.g.fillStyle = '#fff'; q.mk.g.fillRect(0, 0, 128, 64); q.mk.dirty = true; }});
  return true;
}
function tickTags(dt){
  tickMist(dt);
  for (const q of spots) if (q.mk.dirty){ q.mk.dirty = false; q.mk.tex.needsUpdate = true; }
  if (lamps) for (const l of lamps) l.visible = (G.time * 2.4 % 1) < .55;
}

export function buildBridge(){
  spots = []; truck = null; lamps = null; GIR = null;
  const sb = sAt(BRIDGE.k); at(sb); Q = {sb, y0:tp.y, tk:Math.tan(BRIDGE.skew), cs:Math.cos(BRIDGE.skew)};
  PT = picketTex();
  buildBanks(); const wings = buildWalls(); buildSpan(); const blk = bankProps(); bankTrees(); buildTruck(); buildSpots(blk, wings); initMist();
  addZone({s0:sb - 70, s1:sb + 4, label:'TAG', sub:'spray the bridge', color:'#b8327a', glow:'#ff6ac0', banner:['THE GRAFFITI BRIDGE.', 'TAG IT AS YOU GO BY. MIND THE TRUCK.'], use:tag, aim:aimSpot});
}
export const tickBridge = tickTags;
export const tagStat = () => [spots.filter(p => p.done).length, spots.length];
export const tagPeek = () => spots.map(p => ({s:p.s, x:p.x, done:p.done}));   // for tests
