// The plate-reader cameras on Jackson St (Adam: between E and I streets, one or two a side, "featured prominently",
// and the rider throws something over them; he chose a black trash bag and wanted it "a little bit subversive").
// On these blocks the third button becomes BAG: it throws a trash bag over the nearest uncovered camera ahead.
// Bonus points only. A camera left alone is never a complaint, and a bag thrown with no camera near does nothing.
// Generic: a black pole, a solar panel and a camera on an arm, with no maker's name on it.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { place, worldAt } from '../../world/track.js';
import { Solid, paintMat } from '../../world/models.js';
import { pop, showBanner, altButton, flashBtn } from '../../ui/hud.js';
import { tone, noise } from '../../audio.js';
import { mult } from '../../game/flow.js';
import { sAt } from './route.js';

const SPOTS = [[10.1, 1], [12.3, -1], [14.4, 1], [16.3, -1]];   // [stop, side]: E St to I St
const SAID = ['OFF THE GRID', 'NOTHING TO SEE HERE', 'LENS CAP ON', 'PRIVACY RESTORED'];
const BTN = '<b><kbd>D</kbd> BAG</b><small>cover the camera</small>';
export let CAMS = [];
const SIZE = 1.3;   // a little larger than life so it reads at game resolution
let bags = [], zone = false, told = false, a0 = 0, a1 = 0, bagGeo = null, bagMat = null, ledMat = null, beamMat = null;

function camGeo(sd){
  const S = new Solid(), K = '#18191c';
  S.cyl(K, .07, .055, [0, 0, 0], [0, 4.1, 0], 8); S.box('#2a2c30', .3, .04, .3, 0, .02, 0);
  S.at(0, 4.22, 0, -.5, 0, 0, () => { S.box('#101a33', .62, .035, .46, 0, 0, 0, 0, 0, 0, 2); S.box('#c9ccd2', .66, .02, .5, 0, -.03, 0); });   // solar panel, tilted to the south sky
  S.box(K, .2, .26, .14, 0, 3.72, 0);                                                                                                // battery box
  S.cyl(K, .03, .03, [0, 3.36, 0], [-sd * .42, 3.36, .06], 6);                                                                      // the arm, out over the curb
  S.at(-sd * .42, 3.3, .06, .3, Math.atan2(-sd * .45, 1), 0, () => { S.box(K, .17, .17, .4, 0, 0, 0); S.box('#0a0a0c', .19, .02, .46, 0, .095, .02); S.cyl('#22303c', .06, .06, [0, 0, .2], [0, 0, .23], 8, 2); });
  S.box('#f4f4ee', .34, .26, .02, 0, 2.2, .075); S.box('#1d4fa8', .34, .07, .022, 0, 2.3, .076);                                     // the small notice plate
  return S.geometry();
}

// Called from buildJackson (before the piles are placed, so pileOk can keep the curb by each camera clear).
export function buildCameras(rh){
  CAMS = []; bags = []; zone = false; told = false; G.camsCov = 0;
  bagGeo = bagGeo || new THREE.IcosahedronGeometry(.3, 1); bagMat = bagMat || new THREE.MeshPhongMaterial({ color:'#131417', specular:'#5a5e66', shininess:60, flatShading:true });
  ledMat = ledMat || new THREE.MeshBasicMaterial({ color:'#ff2a22' });
  beamMat = beamMat || new THREE.MeshBasicMaterial({ color:'#ff3a30', transparent:true, opacity:.13, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false });
  for (const [k, side] of SPOTS){
    const s = sAt(k), x = side * (rh + 1.25), g = new THREE.Group(), m = new THREE.Mesh(camGeo(side), paintMat()); g.add(m);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 4), ledMat); led.position.set(-side * .42, 3.2, .3); led.userData.noShadow = true; g.add(led);
    // what it is looking at: a faint red cone from the lens down onto the lane behind it, so the rider sees it from a block away
    const head = new THREE.Vector3(-side * .42, 3.3, .2), aim = new THREE.Vector3(-side * (1.25 + rh * .55), 0, 9), H = head.distanceTo(aim);
    const cg = new THREE.ConeGeometry(2.3, H, 18, 1, true); cg.translate(0, -H / 2, 0);
    const beam = new THREE.Mesh(cg, beamMat); beam.position.copy(head); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim.clone().sub(head).normalize()); beam.userData.noShadow = true; beam.renderOrder = 3; g.add(beam);
    g.scale.setScalar(SIZE); place(g, s, x); W.LG.add(g); CAMS.push({ s, side, x, g, led, beam, done:false, tg:false });
  }
  a0 = CAMS[0].s - 55; a1 = CAMS[CAMS.length - 1].s + 6;
}
export const nearCamera = (s, side) => CAMS.some(c => c.side === side && Math.abs(c.s - s) < 7);
export const camStat = () => ['CAMERAS COVERED', `${G.camsCov || 0} OF ${CAMS.length}`];

// level.throwHook: true when the press was ours (the BAG button), so no flag flies.
export function throwBag(c){
  if (c !== 2) return false;
  if (!zone) return true;
  flashBtn(2); if (G.cd > 0) return true; G.cd = .22;
  let cam = null; for (const k of CAMS){ const d = k.s - G.ps; if (k.done || k.tg || d < -1 || d > 34) continue; if (!cam || k.s < cam.s) cam = k; }
  const m = new THREE.Mesh(bagGeo, bagMat); m.castShadow = true; W.LG.add(m);
  const from = worldAt(G.ps, G.px, 1.4, new THREE.Vector3());
  const to = cam ? worldAt(cam.s - .12 * SIZE, cam.x - cam.side * .42 * SIZE, 3.3 * SIZE, new THREE.Vector3()) : worldAt(G.ps + 11, G.px + (G.px < 0 ? -3 : 3), .2, new THREE.Vector3());
  if (cam) cam.tg = true; bags.push({ m, from, to, t:0, cam }); tone(300, .09, 'square', 520, .04); noise(.12, .05, 2400);
  return true;
}

export function tickCameras(dt){
  const play = G.st === 'play', z = play && G.ps > a0 && G.ps < a1;
  if (z !== zone){ zone = z; altButton(2, z, BTN, '#2b2e35'); }
  if (z && !told){ told = true; showBanner(['PLATE CAMERAS ON THE NEXT BLOCKS.', 'THROW A TRASH BAG OVER EACH ONE.'], '#ffd23a', 3.4); }
  const blink = (G.time * 2.2 % 1) < .5; for (const c of CAMS){ c.led.visible = !c.done && blink; if (!c.done) c.beam.material.opacity = .11 + .04 * Math.sin(G.time * 3); }
  for (const b of bags){
    if (b.done) continue; b.t += dt / .42; const t = Math.min(1, b.t);
    b.m.position.lerpVectors(b.from, b.to, t); b.m.position.y += Math.sin(Math.PI * t) * 1.6; b.m.rotation.set(G.time * 9, G.time * 7, 0); b.m.scale.set(1, 1 + Math.sin(G.time * 30) * .15, 1);
    if (t < 1) continue; b.done = true;
    if (!b.cam){ b.m.rotation.set(0, 0, 0); b.m.scale.set(1.1, .5, 1.1); continue; }          // nothing to cover: it flops in the road
    const c = b.cam; c.done = true; c.led.visible = false; c.beam.visible = false; W.LG.remove(b.m);
    // the bag hangs over the camera: a lumpy hood with a drooping tail, a child of the camera so it turns with it
    const hood = new THREE.Mesh(bagGeo, bagMat), tail = new THREE.Mesh(bagGeo, bagMat); hood.position.set(-c.side * .42, 3.28, .1); hood.scale.set(1.0, 1.05, 1.35); tail.position.set(-c.side * .42, 2.93, .16); tail.scale.set(.75, .9, .95); tail.rotation.z = .4;
    for (const h of [hood, tail]){ h.castShadow = !!W.level.shadows; c.g.add(h); }
    G.camsCov = (G.camsCov || 0) + 1;
    if (!G.explore){ const pts = 150 * mult(); G.combo++; G.best = Math.max(G.best, G.combo); G.score += pts; pop(`${SAID[(G.camsCov - 1) % SAID.length]} +${pts}`, '#e8e8ee', c.s, c.x, 4.6); }
    else pop(SAID[(G.camsCov - 1) % SAID.length], '#e8e8ee', c.s, c.x, 4.6);
    tone(392, .07, 'square', 0, .05); tone(523, .07, 'square', 0, .05, .07); tone(784, .14, 'square', 0, .05, .14); noise(.18, .06, 1800);
  }
}
