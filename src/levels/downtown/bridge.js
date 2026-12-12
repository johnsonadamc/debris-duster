// The Graffiti Bridge on 17th Ave (Adam: "a large box truck coming the opposite direction hits the top of the bridge and
// gets stuck, blocking one of the lanes", and "tag the graffiti bridge as you drive by"). From the drive's photos
// (stops 315 to 318): a single steel girder span carrying the railroad over the road on a slight skew, painted green with
// a rail along the top, on tall concrete abutments; the embankment is grass with a low painted wall at its foot; every
// face that can be reached is covered in layers of paint (messages, names, a bowling mural; the game paints its own,
// all made up). Low clearance, so trucks get stuck: a white box truck heading the other way sits under it in the
// oncoming lane, its roof peeled back, hazard lights going, cardboard and aluminum in the road.
// The action button is TAG here: each press sprays a piece on the nearest bare spot ahead (the painted rock, the low
// wall, both abutments, both halves of the girder) for points x combo.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { rr, pickA } from '../../rng.js';
import { P, fr, TX } from '../12th-avenue/kit.js';
import { at, tp, tf, tr, yawOf, place, worldAt } from '../../world/track.js';
import { Solid, paintMat, cab } from '../../world/models.js';
import { SPECIAL } from '../../render/materials.js';
import { tone, noise } from '../../audio.js';
import { sAt } from './route.js';
import { RH, flatMap } from './street.js';
import { addZone, win } from './action.js';

export const BRIDGE = {k:317.9, skew:.3, clear:3.75, deck:4.8, wall:RH + 1.2, rail:6.6};
const BRIGHT = ['#ff3a6a', '#3ad0ff', '#ffd23a', '#7aff4a', '#ff7a1a', '#c84aff', '#ffffff', '#2a6aff', '#ff4ad8', '#1ae8a8'];
const WORDS = ['PCOLA', '850', 'LOVE', 'CLASS OF 27', 'HAPPY BDAY', 'MARRY ME?', 'PEACE', 'FRESH', 'BAYOU', 'SURF', 'DREAM', 'WE ROLL', 'GO TEAM', 'ART', 'BIG MOOD', 'XOXO', 'SALTY', 'NICE', 'FOREVER'];
// Layers of paint on a face: blocks of old color, big outlined letters, drips, small tags.
function paintTex(w, h, base, n = 7){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++){ g.fillStyle = pickA(BRIGHT); g.globalAlpha = rr(.5, .95); const x = rr(0, w), y = rr(0, h), r = rr(h * .2, h * .6); g.beginPath(); g.ellipse(x, y, r * rr(1, 2.4), r, rr(0, 3), 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < n; i++){
    const sz = rr(h * .22, h * .46), word = pickA(WORDS); g.save(); g.translate(rr(0, w * .8), rr(sz, h - 4)); g.rotate(rr(-.15, .15));
    g.font = `italic 900 ${sz | 0}px Impact, 'Arial Black', sans-serif`; g.lineJoin = 'round'; g.lineWidth = sz * .16; g.strokeStyle = pickA(['#141414', '#ffffff', '#2a1a3a']); g.strokeText(word, 0, 0); g.fillStyle = pickA(BRIGHT); g.fillText(word, 0, 0);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(word, -sz * .04, -sz * .05); g.restore();
  }
  for (let i = 0; i < 30; i++){ g.fillStyle = pickA(BRIGHT); g.fillRect(rr(0, w), rr(h * .3, h), 2, rr(4, h * .25)); }
  g.lineWidth = 3; for (let i = 0; i < 14; i++){ g.strokeStyle = pickA(['#141414', '#ffffff', pickA(BRIGHT)]); g.beginPath(); let x = rr(0, w), y = rr(0, h); g.moveTo(x, y); for (let j = 0; j < 5; j++){ x += rr(-30, 30); y += rr(-14, 14); g.quadraticCurveTo(x + rr(-20, 20), y + rr(-20, 20), x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// The rider's own piece: a bright word in bubble letters with an outline and a shine, on a clear background.
const TAGS = [['PICKUP CREW', '#ff3a6a', '#ffd23a'], ['850', '#3ad0ff', '#ffffff'], ['STAY SALTY', '#7aff4a', '#141414'], ['PCOLA', '#ffd23a', '#c84aff'], ['WE ROLL ON', '#ff7a1a', '#ffffff'], ['BIKE LIFE', '#ff4ad8', '#141414']];
function tagTex([word, fill, line]){
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'), sz = word.length > 6 ? 92 : 140;
  g.font = `italic 900 ${sz}px Impact, 'Arial Black', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26; g.strokeStyle = '#141414'; g.strokeText(word, 256, 100); g.lineWidth = 12; g.strokeStyle = line; g.strokeText(word, 256, 100);
  g.fillStyle = fill; g.fillText(word, 256, 100); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(word, 250, 93); g.fillStyle = fill; g.fillText(word, 256, 100 + 6);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++){ g.beginPath(); g.arc(rr(60, 450), rr(40, 160), rr(3, 7), 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

let spots = [], sprays = [], truck = null, lamps = null, sprayGeo = null, painted = null;
// ---------------------------------------------------------------- the bridge
function buildSpan(sb){
  const B = BRIDGE, y0 = (at(sb), tp.y), tk = Math.tan(B.skew), span = (2 * B.wall + 2.4) / Math.cos(B.skew);
  const green = '#2e5a3a', mats = {girder:new THREE.MeshLambertMaterial({map:painted.girder}), wallL:new THREE.MeshLambertMaterial({map:painted.wallL}), wallR:new THREE.MeshLambertMaterial({map:painted.wallR}), low:new THREE.MeshLambertMaterial({map:painted.low})};
  const LG = W.LG, frame = new THREE.Group(); at(sb); frame.position.copy(tp); frame.rotation.y = yawOf(tf) + B.skew; LG.add(frame);
  // girders (two plate girders spanning across the road), the deck and ties on top, the rail along both sides
  for (const z of [-B.deck / 2, B.deck / 2]){
    const gm = new THREE.Mesh(new THREE.BoxGeometry(span, 1.8, .5), [new THREE.MeshLambertMaterial({color:green}), new THREE.MeshLambertMaterial({color:green}), new THREE.MeshLambertMaterial({color:green}), new THREE.MeshLambertMaterial({color:'#3a3a34'}), z > 0 ? new THREE.MeshLambertMaterial({color:green}) : mats.girder, z > 0 ? mats.girder : new THREE.MeshLambertMaterial({color:green})]);
    gm.position.set(0, B.clear + .9, z); gm.castShadow = gm.receiveShadow = true; frame.add(gm);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(span, .5, B.deck), new THREE.MeshLambertMaterial({color:'#4a3a2e'})); deck.position.set(0, B.clear + 1.55, 0); deck.castShadow = deck.receiveShadow = true; frame.add(deck);
  const under = new THREE.Mesh(new THREE.BoxGeometry(span - .2, .3, B.deck - .4), new THREE.MeshLambertMaterial({color:'#5a3a26'})); under.position.set(0, B.clear + .45, 0); frame.add(under);
  for (let x = -span / 2 + .6; x < span / 2; x += 1.1){ const b = new THREE.Mesh(new THREE.BoxGeometry(.25, .35, B.deck - .5), new THREE.MeshLambertMaterial({color:'#6a3e24'})); b.position.set(x, B.clear + .25, 0); frame.add(b); }
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(span, .35, B.deck - .6), new THREE.MeshLambertMaterial({color:'#6a6660'})); ballast.position.set(0, B.clear + 1.95, 0); frame.add(ballast);
  for (const z of [-.75, .75]){ const r = new THREE.Mesh(new THREE.BoxGeometry(span + 80, .16, .1), new THREE.MeshLambertMaterial({color:'#5a4a40'})); r.position.set(0, B.clear + 2.2, z); frame.add(r); }
  const railMat = new THREE.MeshLambertMaterial({color:'#3a6a48'});
  for (const z of [-B.deck / 2 + .1, B.deck / 2 - .1]){
    const top = new THREE.Mesh(new THREE.BoxGeometry(span, .08, .08), railMat); top.position.set(0, B.clear + 3.0, z); frame.add(top);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(span, .06, .06), railMat); mid.position.set(0, B.clear + 2.5, z); frame.add(mid);
    for (let x = -span / 2; x <= span / 2; x += 1.2){ const p = new THREE.Mesh(new THREE.BoxGeometry(.07, 1.2, .07), new THREE.MeshLambertMaterial({color:'#e8ece8'})); p.position.set(x, B.clear + 2.45, z); frame.add(p); }
  }
  // the clearance sign over the lanes (no number: generic)
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .55), new THREE.MeshLambertMaterial({map:signTex('LOW CLEARANCE'), side:THREE.DoubleSide})); sg.position.set(0, B.clear + .95, -B.deck / 2 - .27); sg.rotation.y = Math.PI; frame.add(sg);
  // the embankment both sides of the road: grass slopes up to the rail bed, running off along the line
  const berm = (x0, x1) => {
    const H = B.clear + 1.8, top = 3.2, base = top + 2 * 1.5 * (H + 1.2), pos = [], uv = [], idx = [], n = 2;
    const sec = x => [[x, -1.2, -base / 2], [x, H, -top / 2], [x, H, top / 2], [x, -1.2, base / 2]];
    const A = sec(x0), Bb = sec(x1); for (let i = 0; i < 4; i++){ pos.push(...A[i], ...Bb[i]); uv.push(A[i][2] / 3, x0 / 3, Bb[i][2] / 3, x1 / 3); }
    for (let i = 0; i < 3; i++){ const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    void n; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, flatMap(TX.grass, '#d8e8c0')); m.receiveShadow = true; frame.add(m);
  };
  berm(-span / 2 - 70, -span / 2 + .6); berm(span / 2 - .6, span / 2 + 70);
  // the abutments: tall painted concrete walls parallel to the road, with wing walls running back into the bank
  for (const sd of [-1, 1]){
    const x = sd * B.wall, s0 = sb + x * tk;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, B.clear + .2, 9), sd < 0 ? [mats.wallL, null, null, null, null, null].map(m => m || new THREE.MeshLambertMaterial({color:'#8a8a84'})) : [null, mats.wallR, null, null, null, null].map(m => m || new THREE.MeshLambertMaterial({color:'#8a8a84'})));
    at(s0); wall.position.copy(tp).addScaledVector(tr, x + sd * .6); wall.position.y += (B.clear + .2) / 2 - .1; wall.rotation.y = yawOf(tf); wall.castShadow = wall.receiveShadow = true; LG.add(wall);
    // the low painted wall at the foot of the bank (south side) and a painted boulder
    at(s0 - 9); const lw = new THREE.Mesh(new THREE.BoxGeometry(.35, .9, 8), [mats.low, mats.low, null, null, null, null].map(m => m || new THREE.MeshLambertMaterial({color:'#9a9a94'}))); lw.position.copy(tp).addScaledVector(tr, x + sd * 1.2); lw.position.y += .35; lw.rotation.y = yawOf(tf) + sd * .5; LG.add(lw);
  }
  // a painted boulder on the left bank before the bridge
  at(sb - 16); const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 1), new THREE.MeshLambertMaterial({map:painted.low, flatShading:true})); rock.position.copy(tp).addScaledVector(tr, -(RH + 2.4)); rock.position.y += .4; rock.scale.set(1.3, .8, 1); LG.add(rock);
  return y0;
}
const TEXC = {};
function signTex(t){ if (TEXC[t]) return TEXC[t]; const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#f2c81a'; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#141414'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 72); g.fillStyle = '#141414'; g.font = 'bold 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 42); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return TEXC[t] = x; }

// ---------------------------------------------------------------- the stuck truck
function truckGeo(){
  const S = new Solid(), WHT = '#f2f2ee', DK = '#2c2e34', AL = '#c8ccd0';
  S.box(DK, .9, .22, 8.6, 0, .72, 1.2);
  cab(S, { z0:-3.62, zc:-2.5, zw:-2.22, zb:-1.0, hw:1.1, hood:.98, y0:.84, hoodY:1.62, beltY:1.76, roofY:2.62, arches:[[-2.55, .48]] }, WHT, 1);
  for (const sx of [-1, 1]){
    S.wheel(sx * 1.0, -2.55, .48, .3, sx, '#d4d7dc'); S.wheel(sx * .92, 4.1, .48, .56, sx, '#d4d7dc'); S.fender(WHT, sx * .82, sx * 1.16, .48, -2.55, .62, .5, Math.PI - .5, 6, 1);
    S.box('#f8f4d8', .3, .2, .08, sx * .7, 1.36, -3.6, 0, -sx * .2, 0, 2); S.box('#18181a', .08, .4, .18, sx * 1.36, 2.2, -2.3);
  }
  // the box: aluminum sides with ribs, the front top crushed and the roof torn back to a crumpled roll
  const z0 = -.85, z1 = 5.7, top = 3.95;
  for (const sx of [-1, 1]){ S.box(WHT, .05, top - 1.0, z1 - z0, sx * 1.26, (top + 1.0) / 2, (z0 + z1) / 2, 0, 0, 0, 1); for (let z = z0 + .5; z < z1; z += .55) S.box(AL, .04, top - 1.05, .06, sx * 1.29, (top + 1) / 2, z); }
  S.box(WHT, 2.5, top - 1.0, .06, 0, (top + 1) / 2, z1); S.box(AL, 2.56, .12, .1, 0, 1.0, z1 + .02);
  S.box(WHT, 2.5, 2.3, .06, 0, 2.15, z0, -.12, 0, 0, 1);                                                               // the front wall, pushed in at the top
  S.box(AL, 2.52, .08, 3.3, 0, top, 4.05);                                                                             // the roof that is left
  for (let i = 0; i < 9; i++){ const a = i / 8 * 3.6, r = .55 - i * .03; S.box(AL, 2.3 - i * .06, .05, .5, rr(-.08, .08), top + .3 + Math.sin(a) * r * 1.6, 2.3 - Math.cos(a) * r * 1.4 + i * .02, a, rr(-.15, .15), rr(-.1, .1)); }   // the curl
  S.box(AL, .05, .5, 2.6, -1.3, top - .45, 1.0, .2, .1, .35);                                                         // a torn strip hanging down the side
  for (let i = 0; i < 5; i++) S.box(AL, rr(.3, .7), .04, rr(.3, .6), rr(-1, 1), top + rr(-.3, .1), rr(-.6, .6), rr(-.6, .6), rr(-1, 1), rr(-.6, .6));   // jagged edges
  return S.geometry();
}
function buildTruck(sb){
  const g = new THREE.Group(), m = new THREE.Mesh(truckGeo(), paintMat()); m.castShadow = true; g.add(m);
  lamps = []; for (const [x, z] of [[-.95, -3.55], [.95, -3.55], [-1.25, 5.72], [1.25, 5.72]]){ const l = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .06), SPECIAL.amber); l.position.set(x, z > 0 ? 1.25 : 1.25, z); g.add(l); lamps.push(l); }
  const st = sb - .1, x = -2.15; place(g, st, x, 0, Math.PI); W.LG.add(g); truck = {g, s:st, x};
  W.haz.push({t:'boxtruck', s:st + 1, x, w:2.7, d:9.8, say:['STUCK BOX TRUCK!', 'IT DID NOT FIT. NEITHER DO YOU.']});
  // what fell off it: cardboard boxes and a sheet of aluminum in the oncoming lane
  fr(st - 5.5, -2.6, 0, .3); P('box', '#b8946a', 0, .25, 0, .6, .5, .5, 0, .3, 0); P('box', '#c8a47a', .7, .2, .5, .5, .4, .4, .2, .9, 0); P('box', '#b8946a', -.4, .18, -.9, .45, .36, .45, 0, .2, .4);
  fr(st - 7.5, -1.7, .02, .8); P('box', '#c8ccd0', 0, .02, 0, .9, .03, 2.2, .05, 0, .08);
  W.haz.push({t:'boxtruck', s:st - 5.8, x:-2.3, w:1.6, d:1.6, say:['CARDBOARD BOXES!', 'FROM THE TRUCK UNDER THE BRIDGE.']});
  // cones set out behind it on the oncoming side
  for (const [ds, dx] of [[-10, -1.2], [-12.5, -1.5], [-15, -1.8]]){ fr(st + ds, dx); P('cone', '#ff6a1a', 0, .35, 0, .22, .7, .22); P('cyl', '#f2f2ee', 0, .42, 0, .16, .08, .16); }
}

// ---------------------------------------------------------------- tagging
function addSpot(s, x, y, ry, w, h){
  const t = TAGS[spots.length % TAGS.length], m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({map:tagTex(t), transparent:true, alphaTest:.05, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}));
  at(s); m.position.copy(tp).addScaledVector(tr, x); m.position.y += y; m.rotation.y = yawOf(tf) + ry; m.visible = false; m.renderOrder = 3; W.LG.add(m);
  spots.push({s, x, y, m, done:false, tg:false, word:t[0], col:t[1]});
}
function buildSpots(sb){
  const B = BRIDGE, tk = Math.tan(B.skew);
  addSpot(sb - 16, -(RH + 1.45), 1.0, -Math.PI / 2, 1.6, .6);                                       // the boulder
  addSpot(sb - B.wall * tk - 9 + .4, -(RH + 2.0), .55, -Math.PI / 2 + .5, 3.2, 1.1);               // the low wall, left
  addSpot(sb - B.wall * tk - 2.6, -(B.wall - .02), 1.9, -Math.PI / 2, 4.2, 1.6);                   // the left abutment
  addSpot(sb + B.wall * tk - 2.6, B.wall - .02, 1.9, Math.PI / 2, 4.2, 1.6);                       // the right abutment
  for (const x of [-2.3, 2.3]) addSpot(sb + x * tk - B.deck / 2 - .27, x, B.clear + .95, Math.PI, 3.4, 1.2);   // the girder's face, both halves
}
// The spot a press would paint: the nearest untagged one from 1 m behind to 36 m ahead.
function pickSpot(){ let q = null; for (const p of spots){ const d = p.s - G.ps; if (p.done || p.tg || d < -1 || d > 36) continue; if (!q || p.s < q.s || (p.s === q.s && Math.abs(p.x - G.px) < Math.abs(q.x - G.px))) q = p; } return q; }
const aimSpot = () => { const q = pickSpot(); return q ? {s:q.s, x:q.x, y:q.y + .8} : null; };
function tag(){
  const q = pickSpot();
  if (!q) return false;
  q.tg = true; const from = worldAt(G.ps, G.px, 1.5, new THREE.Vector3()), to = q.m.position.clone(), col = new THREE.MeshBasicMaterial({color:q.col});
  for (let i = 0; i < 10; i++){ const m = new THREE.Mesh(sprayGeo, col); W.LG.add(m); sprays.push({m, from, to, t:-i * .025, q, last:i === 9, off:new THREE.Vector3(rr(-.6, .6), rr(-.3, .3), rr(-.6, .6))}); }
  noise(.35, .05, 5200); return true;
}
function tickTags(dt){
  for (const p of sprays){
    if (p.done) continue; p.t += dt / .32; if (p.t < 0){ p.m.visible = false; continue; } const t = Math.min(1, p.t);
    p.m.visible = true; p.m.position.lerpVectors(p.from, p.to, t).addScaledVector(p.off, t); p.m.position.y += Math.sin(Math.PI * t) * .8;
    if (t < 1) continue; p.done = true; W.LG.remove(p.m);
    if (p.last){ const q = p.q; q.done = true; q.m.visible = true; q.m.scale.setScalar(.2); q.grow = 0; win('tag', 200, 'TAGGED! ' + q.word, q.col, q.s, q.x, q.y + 1); tone(523, .06, 'square', 0, .035); tone(784, .1, 'square', 0, .035, .07); }
  }
  for (const q of spots) if (q.done && q.grow < 1){ q.grow = Math.min(1, q.grow + dt * 5); q.m.scale.setScalar(.2 + .8 * q.grow); }
  if (sprays.length > 80) sprays = sprays.filter(p => !p.done);
  if (lamps) for (const l of lamps) l.visible = (G.time * 2.4 % 1) < .55;
}

export function buildBridge(){
  spots = []; sprays = []; truck = null; lamps = null;
  sprayGeo = sprayGeo || new THREE.SphereGeometry(.07, 5, 4);
  painted = { girder:paintTex(1024, 128, '#2e5a3a', 9), wallL:paintTex(512, 256, '#8a8a84', 6), wallR:paintTex(512, 256, '#7a7a74', 6), low:paintTex(256, 64, '#9a9a94', 3) };
  const sb = sAt(BRIDGE.k); buildSpan(sb); buildTruck(sb); buildSpots(sb);
  addZone({s0:sb - 70, s1:sb + 4, label:'TAG', sub:'spray the bridge', color:'#b8327a', glow:'#ff6ac0', banner:['THE GRAFFITI BRIDGE.', 'TAG IT AS YOU GO BY. MIND THE TRUCK.'], use:tag, aim:aimSpot});
}
export const tickBridge = tickTags;
export const tagStat = () => [spots.filter(p => p.done).length, spots.length];
export const tagPeek = () => spots.map(p => ({s:p.s, x:p.x, done:p.done}));   // for tests
