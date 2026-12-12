// The roundabout under the bay bridge's approach, stops 297 to 301 (photos 294 to 302; Adam, after his first ride: "add
// the highway overpass and the roundabout under it"). As photographed: the circulatory roadway round a big island of
// white rock with tan muhly grass and a few low palms, black chevron boards facing the traffic, a band of red pavers
// (the truck apron) round the island, a splitter island where Bayfront's median meets the ring; overhead, the approach to
// the bay bridge: two white box-girder decks on white piers with flared caps, standing in the island and out in the
// water, white barriers and tall light poles on top, coming off an embankment with white panel walls on the left.
// The ride goes round the south and east of the ring (route.js puts those stops on a true circle, RING). The rest of the
// ring and the two legs' mouths are ONE sheet of asphalt laid just under the lanes, with the island as a hole in it;
// curbs and walks that do not follow the track are laid as world polylines here.
import * as THREE from 'three';
import { rng, rr, pickA } from '../../rng.js';
import { P, fr, ground, TX, signMat, defMat } from '../12th-avenue/kit.js';
import { FR } from '../../render/batch.js';
import { at, tp, tf, tr, worldAt } from '../../world/track.js';
import { sAt, stopAt, RING } from './route.js';
import { RH, flatMap, flatCol } from './street.js';
import { asph } from './streets.js';
import { groundY } from './base.js';
import { medW, westW } from './corner.js';

// C: the ring's center; R: the ride's radius round it; Ro, Ri: the ring's outer edge and the island's edge; Y: the
// sheet's height; sIn, sOut: the ride's entry and exit; sCut: where Bayfront's left side stops short of the ring; sN:
// where 17th Ave's left side starts. D: the decks' direction (south-east, out over the bay), N: across them.
export const RB = {ok:false, C:new THREE.Vector3(), R:20, Ro:0, Ri:0, Y:0, sIn:0, sOut:0, sCut:0, sN:0, sSp:0, sSx:0, D:new THREE.Vector3(), N:new THREE.Vector3()};
const DECK = {off:8.5, w:13, under:7.2, depth:1.9, side:45, out:660};   // twin decks: center offsets, width, clearance above the ring, girder depth; the embankment's line left of Bayfront; how far out over the bay
// The approach's center line, sampled every 2 m from its west end: the embankment along the north side of Bayfront (photos
// 288 to 295: the white panel wall beyond the westbound lanes), the abutment, then the decks curving over the ring and out
// over the bay to the south-east. Each sample [x, z, length so far, direction x, z]; TAB: the abutment's place on it.
let AXS = [], TAB = 0;
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const dist = (s, x) => { worldAt(s, x, 0, _v); return Math.hypot(_v.x - RB.C.x, _v.z - RB.C.z); };
const westOuter = k => RH + .9 + medW(k) + westW(k);       // Bayfront's westbound roadway's far curb line, from the track
const NLEFT = RH + 3.8;                                     // 17th Ave's southbound lane's far curb line
const SPI = RH + .15, SPW = 1.4;                            // 17th Ave's concrete splitter: inner edge from the track, width
const spU = s => Math.min(1, Math.max(0, (RB.sN - s) / 9));  // 1 by the ring, tapering to a point at sN
const NL = s => NLEFT + (.15 + SPW) * spU(s);               // the southbound lane's far curb: out round the splitter, in to 17th Ave's own line at sN

// Where things are: run before stretch H and I lay their bands (they stop short of the ring).
export function prepRing(){
  const a = worldAt(sAt(RING.k0), 0, 0, new THREE.Vector3()), b = worldAt(sAt((RING.k0 + RING.k1) / 2), 0, 0, new THREE.Vector3()), c = worldAt(sAt(RING.k1), 0, 0, new THREE.Vector3());
  // the circle through three of the ride's points
  const ax = a.x, az = a.z, bx = b.x, bz = b.z, cx = c.x, cz = c.z, d = 2 * (ax * (bz - cz) + bx * (cz - az) + cx * (az - bz));
  const ux = ((ax * ax + az * az) * (bz - cz) + (bx * bx + bz * bz) * (cz - az) + (cx * cx + cz * cz) * (az - bz)) / d;
  const uz = ((ax * ax + az * az) * (cx - bx) + (bx * bx + bz * bz) * (ax - cx) + (cx * cx + cz * cz) * (bx - ax)) / d;
  RB.C.set(ux, a.y, uz); RB.sIn = sAt(RING.k0); RB.sOut = sAt(RING.k1);
  let lo = 1e9, hi = 0; for (let s = RB.sIn; s <= RB.sOut; s += .5){ const r = dist(s, 0); lo = Math.min(lo, r); hi = Math.max(hi, r); }
  RB.R = (lo + hi) / 2; RB.Ro = hi + RH; RB.Ri = lo - RH - .4; RB.Y = a.y - .05;
  // Bayfront's left side stops where all of it is clear of the ring by 1.5 m; 17th Ave's starts where all of it is
  const clear = (s, x0, x1) => { for (let x = x0; x <= x1; x += 1) if (dist(s, -x) < RB.Ro + 1.5) return false; return true; };
  RB.sCut = RB.sIn; while (!clear(RB.sCut, RH, westOuter(stopAt(RB.sCut)) + 9.3) && RB.sCut > RB.sIn - 80) RB.sCut -= .5;
  RB.sN = RB.sOut; while (!clear(RB.sN, RH, NLEFT + 12.1) && RB.sN < RB.sOut + 80) RB.sN += .5;
  RB.sSp = RB.sCut; while (dist(RB.sSp, -(RH + .3)) > RB.Ro + 1.6 && RB.sSp < RB.sIn) RB.sSp += .5;          // where Bayfront's splitter (and its yellow line) ends
  RB.sSx = RB.sN; while (dist(RB.sSx, -SPI) > RB.Ro + 1.6 && RB.sSx > RB.sOut) RB.sSx -= .5;               // where 17th Ave's starts
  RB.D.set(Math.sin(135 * Math.PI / 180), 0, -Math.cos(135 * Math.PI / 180)).normalize(); RB.N.set(-RB.D.z, 0, RB.D.x);
  // the approach's line, laid out from the ring: straight over the ring heading south-east (D, 4 m to the south-west of the
  // center so the island's far side stays open), out over the bay; back the other way it bends (radius 110 m) onto a
  // straight line DECK.side m left of Bayfront and parallel to it, the embankment. The abutment is halfway round the bend.
  at(RB.sIn - 35); const h = new THREE.Vector3(tf.x, 0, tf.z).normalize(), lf = new THREE.Vector3(h.z, 0, -h.x), D = RB.D, Nn = new THREE.Vector3(-D.z, 0, D.x);
  const E = worldAt(RB.sIn, 0, 0, new THREE.Vector3()); E.y = 0; const Wp = E.clone().addScaledVector(lf, DECK.side), Ce = RB.C.clone().setY(0).addScaledVector(Nn, 4);
  // where the two lines cross: Wp + u h = Ce + v D
  const det = h.x * -D.z - h.z * -D.x, rx = Ce.x - Wp.x, rz = Ce.z - Wp.z, u = (rx * -D.z - rz * -D.x) / det, I = Wp.clone().addScaledVector(h, u);
  const th = Math.acos(Math.max(-1, Math.min(1, h.dot(D)))), rho = 110, T = rho * Math.tan(th / 2), A = I.clone().addScaledVector(h, -T), B = I.clone().addScaledVector(D, T);
  const O = A.clone().addScaledVector(new THREE.Vector3(-h.z, 0, h.x), rho), a0 = Math.atan2(A.x - O.x, A.z - O.z), sgn = h.x * D.z - h.z * D.x > 0 ? 1 : -1;
  AXS = []; let L = 0; const push = (x, z, dx, dz) => { if (AXS.length){ const q = AXS[AXS.length - 1]; L += Math.hypot(x - q[0], z - q[1]); } AXS.push([x, z, L, dx, dz]); };
  for (let d = 190; d > 0; d -= 2) push(A.x - h.x * d, A.z - h.z * d, h.x, h.z);
  const arcN = Math.max(4, Math.round(rho * th / 2)); for (let i = 0; i < arcN; i++){ const f = i / arcN, an = a0 - sgn * th * f; const dir = new THREE.Vector3().copy(h).applyAxisAngle(new THREE.Vector3(0, 1, 0), -sgn * th * f); push(O.x + Math.sin(an) * rho, O.z + Math.cos(an) * rho, dir.x, dir.z); if (i === Math.round(arcN / 2)) TAB = L; }
  const vB = (B.x - Ce.x) * D.x + (B.z - Ce.z) * D.z; for (let v = vB; v <= DECK.out; v += 2) push(Ce.x + D.x * v, Ce.z + D.z * v, D.x, D.z);
  RB.dbg = {AXS, A, B, I, TAB};
  RB.ok = true;
}
// Is the world point (x, z) clear of the decks (and the embankment) by pad m? For the builders of the land round them.
export function offDeck(wx, wz, pad = 4){
  if (!RB.ok) return true; const h = DECK.off + DECK.w / 2 + pad, h2 = h * h;
  for (const q of AXS){ const dx = q[0] - wx, dz = q[1] - wz; if (dx * dx + dz * dz < h2) return false; }
  return true;
}
// The line's sample at length t (clamped).
const axAt = t => { let lo = 0, hi = AXS.length - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (AXS[m][2] < t) lo = m; else hi = m; } return t - AXS[lo][2] < AXS[hi][2] - t ? AXS[lo] : AXS[hi]; };
export const offDeckAt = (s, x, pad = 4) => { worldAt(s, x, 0, _w); return offDeck(_w.x, _w.z, pad); };
// Clear of the ring's outer edge and of the decks by pad m (track spot)?
export const clearRing = (s, x, pad = 4) => !RB.ok || (dist(s, x) > RB.Ro + pad && offDeckAt(s, x, pad));
const onRing = (b, r, out = new THREE.Vector3()) => out.set(RB.C.x + Math.sin(b) * r, RB.Y, RB.C.z - Math.cos(b) * r);   // b: compass bearing from the center (rad)
const bearing = p => Math.atan2(p.x - RB.C.x, -(p.z - RB.C.z));

export function buildRing(){
  const C = RB.C, Y = RB.Y, Ro = RB.Ro, Ri = RB.Ri, M = {curbC:flatCol('#b9b6ac'), curbF:flatCol('#a29f96'), walk:flatMap(TX.walk), grass:flatMap(TX.grass), sand:flatCol('#cfc3a0'), rock:flatCol('#e4e2dc'), pave:flatCol('#9a5a48')};
  fr(sAt(299), 0);                                          // everything here shows with the ring's chunk
  // ---- where the legs' far curbs meet the ring
  const kc = stopAt(RB.sCut), wo = westOuter(kc);
  let sW = RB.sCut; while (dist(sW, -wo) > Ro && sW < RB.sIn + 10) sW += .25;           // Bayfront's westbound far curb reaches the ring
  let sNm = RB.sN; while (dist(sNm, -NL(sNm)) > Ro && sNm > RB.sOut - 10) sNm -= .25;     // 17th Ave's southbound far curb leaves it
  const pW = worldAt(sW, -wo, 0, new THREE.Vector3()), pN = worldAt(sNm, -NL(sNm), 0, new THREE.Vector3());
  const bW = bearing(pW), bN = bearing(pN) + (bearing(pN) < bW ? Math.PI * 2 : 0);       // the unused side of the ring runs clockwise from bW to bN
  // ---- the sheet: Bayfront's mouth from the cut, round the ring's far side, 17th Ave's mouth, back down the ride's right edge
  const pts = [worldAt(RB.sCut, RH, 0, new THREE.Vector3())];
  for (let s = RB.sCut; s <= sW; s += 1.5) pts.push(worldAt(s, -wo, 0, new THREE.Vector3()));
  for (let b = bW; b < bN; b += .08) pts.push(onRing(b, Ro));
  for (let s = sNm; s < RB.sN; s += 1.5) pts.push(worldAt(s, -NL(s), 0, new THREE.Vector3()));
  pts.push(worldAt(RB.sN, -NLEFT, 0, new THREE.Vector3()), worldAt(RB.sN, RH, 0, new THREE.Vector3()));
  for (let s = RB.sN - 1; s > RB.sCut + .5; s -= 1) pts.push(worldAt(s, RH, 0, new THREE.Vector3()));
  const hole = []; for (let b = 0; b < Math.PI * 2 - .01; b += .06) hole.push(onRing(b, Ri));
  sheet(pts, [hole.reverse()], Y, asph());
  // ---- the island: the red paver apron, its curb, white rock, grasses, palms, chevrons
  const Ra = Ri - 1.5, ring = (r, y, mat, r2) => { const o = [], h = []; for (let b = 0; b < Math.PI * 2 - .01; b += .06){ o.push(onRing(b, r)); h.push(onRing(b, r2)); } sheet(o, r2 ? [h.reverse()] : [], y, mat); };
  ring(Ri + .02, Y + .06, M.pave, Ra);                                                     // the truck apron, a hand's height over the ring
  ring(Ra, Y + .24, M.rock);                                                               // the island, a curb's height up
  circleWall(Ra, Y + .06, Y + .24, M.curbF); circleWall(Ri, Y, Y + .06, M.curbF);
  // the island's planting as photographed (296, 297): soft tan mounds of muhly grass in drifts, a few spiky ones, low shrubs
  for (let i = 0; i < 56; i++){ const b = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (Ra - 1.2); at2(onRing(b, r), Y + .24, rng() * 6); P('blob', pickA(['#c8a070', '#b89060', '#d2b080', '#a88454', '#c09868', '#b49a74']), 0, .32, 0, rr(.7, 1.05), rr(.55, .8), rr(.7, 1.05), 0, rng() * 3, 0); }
  for (let i = 0; i < 18; i++){ const b = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (Ra - 1.2); at2(onRing(b, r), Y + .24, rng() * 6); P('tuft', pickA(['#c8a878', '#b89868', '#d0b488', '#a88a5a', '#c0a070']), 0, 0, 0, rr(1, 1.6), rr(.7, 1.1), rr(1, 1.6)); }
  for (let i = 0; i < 26; i++){ const b = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (Ra - 1.5); at2(onRing(b, r), Y + .24, rng() * 6); P('blob', pickA(['#4a6a34', '#3e5c2c', '#56743a']), 0, .25, 0, rr(.5, .9), rr(.3, .5), rr(.5, .9)); }
  for (const [b, r] of [[.6, Ra * .55], [2.4, Ra * .6], [4.3, Ra * .5]]){ at2(onRing(b, r), Y + .24, 0); palm(); }
  // chevron boards round the island's edge, each facing traffic coming round to it (counter-clockwise)
  const chev = signMat('dtChev', 64, 80, (g, w, h) => { g.fillStyle = '#121212'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f0'; for (const x0 of [10, 32]){ g.beginPath(); g.moveTo(x0, 14); g.lineTo(x0 + 10, 14); g.lineTo(x0 + 24, 40); g.lineTo(x0 + 10, 66); g.lineTo(x0, 66); g.lineTo(x0 + 14, 40); g.closePath(); g.fill(); } });
  for (let b = 0; b < Math.PI * 2 - .1; b += Math.PI / 4){ const p = onRing(b, Ra - .6); at2(p, Y + .24, Math.PI - b); P('cyl', '#8a8e92', 0, 1.1, 0, .035, 2.2, .035); P('box', chev, 0, 1.9, .03, .62, .76, .03); }
  // ---- the splitters, each nose following the ring: Bayfront's median runs on from the cut to just short of it (sand and
  // grasses, as in photo 296); 17th Ave's is a narrow concrete island from the ring out to a point at sN (photos 299, 300)
  const wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  const splitter = (s0, dir, xIn, xOut, y, mat) => {
    const a = [], b = [];
    for (let s = s0; Math.abs(s - s0) < 90; s += dir * .5){ if (dist(s, xIn(s)) < Ro + 1.6) break; a.push(worldAt(s, xIn(s), 0, new THREE.Vector3())); }
    for (let s = s0; Math.abs(s - s0) < 90; s += dir * .5){ if (dist(s, xOut(s)) < Ro + 1.6) break; b.push(worldAt(s, xOut(s), 0, new THREE.Vector3())); }
    if (a.length < 2 || b.length < 2) return null;
    const b0 = bearing(a[a.length - 1]), db = wrap(bearing(b[b.length - 1]) - b0), arc = []; for (let i = 1; i < 8; i++) arc.push(onRing(b0 + db * i / 8, Ro + 1.6));
    const outline = [...a, ...arc, ...[...b].reverse()]; sheet(outline, [], y, mat); wallLine(outline, Y, y, M.curbF); return [a, b];
  };
  const bay = splitter(RB.sCut, 1, () => -(RH + .3), s => -(RH + .9 + medW(stopAt(s))), Y + .15, M.sand);
  if (bay){ const [sp, sb] = bay; for (let i = 0; i < 9; i++){ const q = sp[Math.floor(rng() * sp.length)].clone().lerp(sb[Math.floor(rng() * sb.length)], rr(.2, .8)); at2(q, Y + .15, rng() * 6); P('tuft', pickA(['#8a9a5a', '#a0a468', '#7c8e50']), 0, 0, 0, rr(1.2, 1.8), rr(.8, 1.2), rr(1.2, 1.8)); } }
  splitter(RB.sN, -1, () => -SPI, s => -(SPI + Math.max(.04, SPW * spU(s))), Y + .2, M.curbC);
  // ---- curbs and walks where nothing that follows the track lays them: Bayfront's westbound far side from the cut to
  // the ring, round the ring's far side, 17th Ave's southbound far side from the ring to where its own bands start
  const edge = []; for (let s = RB.sCut; s <= sW; s += 1) edge.push(worldAt(s, -wo, 0, new THREE.Vector3()));
  for (let b = bW; b < bN; b += .06) edge.push(onRing(b, Ro));
  for (let s = sNm; s <= RB.sN; s += 1) edge.push(worldAt(s, -NL(s), 0, new THREE.Vector3()));
  curbWalk(edge, Y, M);
  // ---- the bay bridge's approach overhead
  buildDecks();
}

// One flat polygon of world points at height y (x, z only), with holes, triangulated, laid as ground facing up.
function sheet(pts, holes, y, mat){
  const v2 = pts.map(p => new THREE.Vector2(p.x, p.z)), h2 = holes.map(h => h.map(p => new THREE.Vector2(p.x, p.z)));
  const tris = THREE.ShapeUtils.triangulateShape(v2, h2), all = [...pts, ...holes.flat()], pos = [], uv = [], idx = [];
  for (const p of all){ pos.push(p.x, y, p.z); uv.push(p.x / 4, p.z / 4); }
  for (const t of tris) idx.push(...t);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  ground(g, mat);
}
// A vertical face along a polyline of world points, from y0 to y1.
function wallLine(pts, y0, y1, mat){
  const pos = [], uv = [], idx = []; let u = 0;
  pts.forEach((p, i) => { if (i) u += p.distanceTo(pts[i - 1]); pos.push(p.x, y0, p.z, p.x, y1, p.z); uv.push(u / 4, 0, u / 4, (y1 - y0) / 2); if (i){ const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); ground(g, mat);
}
function circleWall(r, y0, y1, mat){ const pts = []; for (let b = 0; b <= Math.PI * 2 + .001; b += .06) pts.push(onRing(b, r)); wallLine(pts, y0, y1, mat); }
// A curb along a polyline (its face on the line, its top .3 m wide outward), then grass, a walk and more grass beyond it,
// as on the far sides of Bayfront and 17th Ave. "Outward" is to the left of the line's direction, away from the ring.
function curbWalk(pts, y, M){
  const off = (d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return new THREE.Vector3(p.x + dz / l * d, y, p.z - dx / l * d); });
  const c0 = pts.map(p => new THREE.Vector3(p.x, y, p.z)), c1 = off(.3), g1 = off(2.5), w1 = off(4.3), g2 = off(9.3);
  wallLine(c0, y, y + .2, M.curbF); band(c0, c1, y + .2, M.curbC); band(c1, g1, y + .15, M.grass); band(g1, w1, y + .19, M.walk); band(w1, g2, y + .15, M.grass);
}
function band(A, B, y, mat){
  const pos = [], uv = [], idx = []; let u = 0;
  A.forEach((p, i) => { if (i) u += p.distanceTo(A[i - 1]); pos.push(p.x, y, p.z, B[i].x, y, B[i].z); uv.push(0, u / 4, 1, u / 4); if (i){ const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  ground(g, mat);
}
// The kit's frame at a world point, turned ry (rad) about the vertical.
function at2(p, y, ry){ FR.makeRotationY(ry); FR.setPosition(p.x, y, p.z); }
function palm(){ const h = rr(3.2, 4.4); P('trunk', '#8a7a66', 0, h / 2, 0, .2, h, .2); for (let i = 0; i < 9; i++){ const a = i * .7 + rng() * .3; P('frond', '#5a7a3a', Math.cos(a) * .9, h + .1, Math.sin(a) * .9, 1.1, .5, 1.8, -.5, -a + Math.PI / 2, 0); } }

// ---------------------------------------------------------------- the decks
// Each deck is a white box girder under a slab with a barrier on each edge, carried on bents: a single white column with
// flared arms under a cap (photos 296, 297). Bents stand in the island and every SPAN m or so beyond the ring, never on a
// road; the decks run level from the abutment, where the embankment between its white panel walls comes down to the west.
const SPAN = 42;
let CONC = false;
function buildDecks(){
  if (!CONC){ defMat('dtConc', new THREE.MeshLambertMaterial({color:'#ffffff', emissive:'#4a4a4e'})); CONC = true; }   // white concrete: the undersides catch light off the water and the pale ground
  const C = RB.C, Y = RB.Y, yb = Y + DECK.under, yt = yb + DECK.depth, w = DECK.w, ew = 2 * DECK.off + w + 1, TEND = AXS[AXS.length - 1][2];
  // the frame at length t along the line, n m to its right, turned to run along it
  const at3 = (t, n) => { const q = axAt(t); return [q[0] - q[4] * n, q[1] + q[3] * n, Math.atan2(-q[3], -q[4])]; };
  const piece = (t, n, fn) => { const [x, z, yaw] = at3(t, n); FR.makeRotationY(yaw); FR.setPosition(x, 0, z); fn(x, z); };
  // where a bent may stand: the island, or clear of every road by 3 m (the water is fine)
  const okBent = (x, z) => { const r = Math.hypot(x - C.x, z - C.z); if (r < RB.Ri - 2.5) return true; if (r < RB.Ro + 8) return false; return clearOfRoads(new THREE.Vector3(x, 0, z), 3); };
  for (const side of [-1, 1]){
    const n = side * DECK.off;
    // spans, laid in 12 m pieces so they follow the curve and the long boxes keep their shading
    for (let t = TAB; t < TEND; t += 12){
      const L = Math.min(12.1, TEND - t), tm = t + L / 2;
      piece(tm, n, () => {
        P('box', 'dtConc#dddbd4', 0, yb + .95, 0, w * .62, 1.5, L + .1);                         // the girder's box
        P('box', 'dtConc#d2d0ca', 0, yb + .1, 0, w * .5, .2, L + .1);                             // its soffit
        for (const e of [-1, 1]) P('box', 'dtConc#d8d6d0', e * w * .34, yb + .95, 0, .3, 1.5, L + .1, 0, 0, e * .32);   // sloped webs
        P('box', 'dtConc#ecebe6', 0, yt - .2, 0, w, .4, L + .1);                                  // the slab, its white fascia on each side
        P('box', '#5a5c5e', 0, yt + .04, 0, w - 1, .08, L + .1);                            // the road on top
        for (const e of [-1, 1]){ P('box', 'dtConc#f0efea', e * (w / 2 - .25), yt + .45, 0, .5, .9, L + .1); P('box', 'dtConc#e4e3de', e * (w / 2 - .1), yt + .2, 0, .2, .4, L + .1); }   // barriers
      });
    }
    // bents: every SPAN m or so, nudged up to 12 m either way to find ground clear of the roads
    for (let t0 = TAB + SPAN * .7; t0 < TEND - 6; t0 += SPAN){
      let tb = -1; for (const d of [0, 4, -4, 8, -8, 12, -12]){ const [x, z] = at3(t0 + d, n); if (okBent(x, z)){ tb = t0 + d; break; } } if (tb < 0) continue;
      piece(tb, n, (x, z) => {
        const r = Math.hypot(x - C.x, z - C.z), g = groundY(x, z), wet = r > RB.Ro + 8 && g < -.5, g0 = wet ? -1.2 : (r < RB.Ri ? Y + .24 : g), hcol = yb - 1.7 - g0;
        P('box', 'dtConc#e2e0da', 0, g0 + hcol / 2, 0, 1.6, hcol, 2.2);                          // the column
        for (const e of [-1, 1]) P('box', 'dtConc#e2e0da', e * 2.1, yb - 1.05, 0, 3.6, .9, 2.0, 0, 0, -e * .45);   // the flared arms
        P('box', 'dtConc#e8e6e0', 0, yb - .35, 0, w * .66, .7, 2.2);                               // the cap
        if (wet) P('cyl', '#9a9488', 0, -.6, 0, 1.6, 1.4, 1.6);                             // a footing at the waterline
      });
    }
    // light poles on the outer barrier
    for (let t = TAB + 18; t < TEND; t += 40) piece(t, n + side * (w / 2 - .3), () => { P('cyl', '#b8bcc0', 0, yt + 5.6, 0, .1, 10.2, .1); P('cyl', '#b8bcc0', -side * .9, yt + 10.6, 0, .05, 1.9, .05, 0, 0, side * (Math.PI / 2 - .25)); P('box', '#c8ccd0', -side * 1.8, yt + 10.75, 0, .7, .16, .32); });
  }
  // the abutment: a white wall across the end of the embankment under the first span
  const mse = signMat('dtMse', 128, 64, (g, W2, H2) => { g.fillStyle = '#e6e2d6'; g.fillRect(0, 0, W2, H2); for (let y = 0; y < H2; y += 16) for (let x = (y / 16 % 2) * 10; x < W2 + 21; x += 21){ g.fillStyle = ['#ece8dc', '#e0dccf', '#e8e4d8'][(x * 7 + y) % 3]; g.fillRect(x - 21 + 1, y + 1, 19, 14); } g.fillStyle = 'rgba(90,80,60,.12)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * W2, H2 * .7 + Math.random() * H2 * .3, 2, 6); });
  piece(TAB - .4, 0, (x, z) => { const g = groundY(x, z) - .6; P('box', mse, 0, (g + yb) / 2, 0, ew, yb - g, .8); P('box', 'dtConc#e8e6e0', 0, yb - .3, -.3, ew, .6, 1.4); });
  // the embankment it comes off: white panel walls on both faces, the road on top, coming down to the west at 5 percent
  for (let t = TAB - 10; t > 0; t -= 10){
    const tm = t + 5, top = yt - (TAB - tm) * .05;
    piece(tm, 0, (x, z) => {
      const g = groundY(x, z) - 1, hh = top - g; if (hh < 1.4) return;
      const a = Math.atan(.05);
      P('box', '#8a9a5a', 0, g + hh / 2, 0, ew - .6, hh, 10.05, a, 0, 0);
      for (const e of [-1, 1]){ P('box', mse, e * ew / 2, g + hh / 2, 0, .4, hh + .1, 10.05, a, 0, 0); P('box', 'dtConc#f0efea', e * (ew / 2 - .3), top + .45, 0, .5, .9, 10.05, a, 0, 0); P('box', '#5a5c5e', e * DECK.off, top + .03, 0, w - 1, .06, 10.05, a, 0, 0); }
    });
  }
}
// Is world point p at least pad m beyond the edge of every road near the ring (the ride's track with its bands)?
function clearOfRoads(p, pad){
  for (let s = RB.sIn - 420; s < RB.sOut + 320; s += 2){ worldAt(s, 0, 0, _v); const d = Math.hypot(_v.x - p.x, _v.z - p.z); if (d > 70) { s += Math.max(0, d - 72); continue; }
    at(s); const x = (p.x - tp.x) * tr.x + (p.z - tp.z) * tr.z, along = (p.x - tp.x) * tf.x + (p.z - tp.z) * tf.z; if (Math.abs(along) > 2.5) continue;
    const k = stopAt(s), left = k < RING.k0 ? westOuter(k) + 9.3 : NLEFT + 12.1, right = 30;
    if (x > -(left + pad) && x < right + pad) return false; }
  return true;
}
