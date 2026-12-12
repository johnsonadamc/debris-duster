// Per-frame simulation: animation of world objects, then (in play) steering, speed,
// collisions, pickups, thrown flags, missed piles and level end.
import { W, G, keys, touch } from '../state.js';
import { BOOST_DRAIN, MAX_COMPLAINTS } from '../config.js';
import { SPECIAL } from '../render/materials.js';
import { place } from '../world/track.js';
import { tone, noise, jingle, MEL, roar } from '../audio.js';
import { tickBanner, pop, showBanner, hud } from '../ui/hud.js';
import { crash, jolt, land, target, gameOver, finishLevel } from './flow.js';
import { tickEvents } from './events.js';
import { tickTrucks } from './trucks.js';
import { tickFinale } from './finale.js';
import { tutTick } from '../ui/tutorial.js';
import { launchJets } from '../entities/jets.js';
import { TREATS, BONUS } from '../entities/treats.js';

let singT = 0, singI = 0;
export function update(dt){
  const time = G.time, rh = W.rh, T = W.T;
  tickBanner(dt);
  G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt * 2.5);
  if (W.waterMesh){ const a = W.waterMesh.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * .05 + time * 1.2) * .25 + Math.cos(a.getY(i) * .07 + time) * .25); a.needsUpdate = true; W.waterMesh.geometry.computeVertexNormals(); }
  if (W.level.tick) W.level.tick(dt);
  for (const sp of W.sparks){ sp.m.visible = Math.random() < .7; sp.m.scale.setScalar(.1 + Math.random() * .25); }
  SPECIAL.amber.emissive.set((time * 4 | 0) % 2 ? '#ff8800' : '#000000');
  for (const u of W.pups) if (!u.got){ place(u.m, u.s, u.x, 1.1 + Math.sin(time * 3 + u.s) * .15); u.m.rotation.y = time * 1.5 + u.s; }
  for (const n of W.npcs){
    if (n.t === 'singer'){
      if (G.st === 'play') n.s -= .7 * dt; n.x = Math.sin(time * .35 + n.ph) * (rh - .8);
      place(n.m, n.s, n.x, 0, Math.PI + Math.cos(time * .35 + n.ph) * .6);
      const b = n.m.userData.b; b.rotation.z = Math.sin(time * 2.2) * .12; b.position.y = Math.abs(Math.sin(time * 4.4)) * .06;
      n.m.userData.notes.forEach((s, i) => { const t = (time * .6 + i / 3) % 1; s.position.set(Math.sin(t * 6 + i) * .5, 2.2 + t * 1.8, 0); s.material.opacity = 1 - t; });
    } else {
      if (G.st === 'play'){ n.s -= 3.2 * dt; if (n.s < G.ps - 25) n.s = Math.min(T.len - 10, G.ps + 70 + Math.random() * 40); }
      place(n.m, n.s, n.x, Math.abs(Math.sin(time * 9 + n.ph)) * .12, Math.PI); const u = n.m.userData; u.l1.rotation.x = Math.sin(time * 9 + n.ph) * .7; u.l2.rotation.x = -u.l1.rotation.x;
    }
    if (n.m.userData.anim) n.m.userData.anim(time + n.ph);
  }
  for (const h of W.haz){
    if (h.t === 'can' || h.t === 'dog' || h.t === 'dragger'){
      const lim = h.t === 'dragger' ? rh + 2 : rh - .5;
      if (G.st === 'play' && Math.abs(h.s - G.ps) < 60){ h.x += h.vx * dt; if (Math.abs(h.x) > lim){ h.vx *= -1; h.x = Math.sign(h.x) * lim; } }
      const face = h.t === 'dog' ? (h.vx > 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
      place(h.mesh, h.s, h.x, 0, face);
      if (h.t === 'can') h.mesh.children[0].rotation.x += h.vx * dt * 2;
      else if (h.t === 'dog'){ const u = h.mesh.userData; u.legs.forEach((l, i) => { l.rotation.x = Math.sin(time * 16 + i * 1.6) * .7; }); u.b.position.y = Math.abs(Math.sin(time * 16)) * .05; }
      else { const u = h.mesh.userData, p = u.person, d = h.vx > 0 ? 1 : -1; p.rotation.y = -d * Math.PI / 2; u.br.position.x = -d * 1.5; p.userData.anim(time * .35); p.userData.l1.rotation.x = Math.sin(time * 3) * .4; p.userData.l2.rotation.x = -p.userData.l1.rotation.x; }
    } else if (h.t === 'flagger'){
      // Scenery only (Adam, Dec 2026: phones have no brake, so a STOP paddle could not be obeyed and cost a tire).
      // The paddle always reads SLOW and the rider is waved through; never make it a penalty again without a way to stop.
      h.stopNow = false; const u = h.mesh.userData; u.stop.visible = u.red.visible = false; u.slow.visible = u.org.visible = true;
      if (G.st === 'play' && !h.warned && h.s - G.ps < 32 && h.s > G.ps){ h.warned = true; showBanner(['ROAD CREW AHEAD.', 'THE FLAGGER WAVES YOU ON.'], '#ffb020', 2.6); }
    }
  }
  tickTrucks(dt);
  tutTick(dt);
  // title screen: the bike rides itself as an attract mode
  if (G.st === 'title'){ G.ps += 6 * dt; if (G.ps > T.len - 30) G.ps = 4; G.px = Math.sin(time * .4) * 1.5; G.ph = 0; G.pv = 6; return; }
  if (G.st === 'finale' || G.st === 'win'){ tickFinale(dt); return; }
  if (G.st !== 'play') return;
  G.lt += dt;
  const L = W.level;
  const steer = (keys.ArrowLeft || touch.left ? -1 : 0) + (keys.ArrowRight || touch.right ? 1 : 0);
  if (steer && G.pv > .3) G.ph += steer * 2.1 * dt; else G.ph -= G.ph * Math.min(1, 2.6 * dt);
  const turn = (keys.q ? 1 : 0) - (keys.e ? 1 : 0) - (G.explore && G.pv <= .3 ? steer : 0);   // stopped in explore: arrows look around
  if (G.explore && turn) G.look.yaw += turn * 1.6 * dt;
  G.ph = Math.max(-.75, Math.min(.75, G.ph));
  const boosting = (keys.ArrowUp || keys.Space || touch.boost) && G.battery > 0;
  G.boosting = !!boosting;   // the HUD meter and BOOST button pulse while this is on
  if (boosting && !G.explore){ G.battery -= BOOST_DRAIN * dt; if (G.battery <= 0){ G.battery = 0; pop('BATTERY EMPTY', '#ff5050', G.ps, G.px, 2.4); } }
  // explore mode: Down brakes to a full stop; C cycles RIDE / SLOW / STOP (Up still rides from SLOW or STOP)
  const cruise = !G.explore ? 1 : boosting ? 1 : [1, .3, 0][G.crawl];
  const brake = keys.ArrowDown ? (G.explore ? 0 : .4) : 1;
  const tv = L.speed * (boosting && !(G.explore && G.crawl) ? 1.6 : cruise * brake) * (G.wet ? .5 : 1) * (G.rain ? .85 : 1);
  G.pv += (tv - G.pv) * Math.min(1, (tv < G.pv && G.explore ? 4 : 2.2) * dt); if (tv === 0 && G.pv < .05) G.pv = 0;
  G.ps += G.pv * Math.cos(G.ph) * dt; G.px += G.pv * Math.sin(G.ph) * dt;
  if (Math.abs(G.px) > rh - .45){ G.px = Math.sign(G.px) * (rh - .45); G.ph *= .4; G.pv *= .97; }
  G.inv -= dt; G.diamond -= dt; G.cd -= dt; G.wet = false;
  for (const h of W.haz){
    if (Math.abs(h.s - G.ps) > h.d / 2 + .7 || Math.abs(h.x - G.px) > h.w / 2 + .35) continue;
    if (h.slow){ if (!(h.sand && G.boosting)) G.wet = true;   // a sand drift (the beach) only slows a rider who is not boosting
      if (h.drain && !G.explore) G.battery = Math.max(0, G.battery - 10 * dt); }
    else if (h.t === 'flagger') continue;   // never a crash, see above
    else if (h.t === 'pothole'){ if (!h.hit){ h.hit = true; jolt(); } }
    else if (G.inv <= 0){ crash(h); if (G.st !== 'play') return; }
  }
  for (const n of W.npcs) if (G.inv <= 0 && Math.abs(n.s - G.ps) < .9 && Math.abs(n.x - G.px) < .75){ crash(n); if (G.st !== 'play') return; }
  tickEvents(dt); if (G.st !== 'play') return;
  for (const u of W.pups){
    const ps = G.ps, px = G.px;
    if (u.got || Math.abs(u.s - ps) > 1.2 || Math.abs(u.x - px) > 1.1) continue; u.got = true; u.m.visible = false;
    const f = TREATS[u.t];
    if (f){ const pts = f.pts || BONUS; G.score += pts; const fix = !f.pts && G.tires < 3; if (fix) G.tires++; pop(`${u.name || f.name} +${pts}${fix ? ' +1 TIRE' : ''}`, f.col, ps, px, 2.4); jingle(f.notes, .07); }   // landmark food and drink: bonus points, and it patches a tire
    else if (u.t === 'tea'){ if (G.tires < 3){ G.tires++; pop('SWEET TEA!', '#ffd23a', ps, px, 2); } else { G.score += 100; pop('SWEET TEA +100', '#ffd23a', ps, px, 2); } jingle([784, 988, 1175], .07); }   // shelved streets only
    else if (u.t === 'battery'){ G.battery = Math.min(100, G.battery + 45); pop('CHARGED!', '#7dff8a', ps, px, 2); jingle([523, 784, 1047], .06); }
    else if (u.t === 'jet'){ G.diamond = 6; const show = launchJets(); pop('BLUE ANGELS! X2', '#6fb6ff', ps, px, 2); showBanner(['BLUE ANGELS', show], '#ffd23a', 2.6); roar(2); jingle([523, 784, 1047, 1568], .08); }
  }
  for (const o of W.flagsOut){
    if (o.done) continue; o.t += dt / .35; const t = Math.min(1, o.t);
    o.fg.position.lerpVectors(o.from, o.to, t); o.fg.position.y += Math.sin(Math.PI * t) * 2.2; o.fg.rotation.y = t < 1 ? time * 14 : 0;
    if (t >= 1){ o.done = true; land(o); }
  }
  if (!G.tutShown && W.li === 0 && target()){ G.tutShown = true; showBanner(['WHITE ARROW = NEXT PILE. THROW A FLAG:', 'GREEN IF IT GREW, ORANGE IF NOT.'], '#ffd23a', 3.5); }
  for (const p of W.piles){
    if (p.done || p.tg || p.s - G.ps > -7) continue; p.done = true;
    if (p.t === 'mixed'){ G.score += 50; G.stats.ok++; pop('GOOD EYE +50', '#ffd23a', G.ps, G.px, 2); tone(880, .1, 'triangle', 1320, .05); }
    else if (G.explore){ G.stats.miss++; }
    else { G.comp++; G.stats.miss++; G.combo = 0; pop('COMPLAINT!', '#ff5050', G.ps, G.px, 2.2); tone(330, .18, 'triangle', 180, .06); if (G.comp >= MAX_COMPLAINTS){ gameOver([MAX_COMPLAINTS + ' NEIGHBOR COMPLAINTS.', 'THE COMMISSIONER CALLED.']); return; } }
  }
  let near = 1e9; for (const n of W.npcs) if (n.t === 'singer') near = Math.min(near, Math.abs(n.s - G.ps) + Math.abs(n.x - G.px));
  if ((singT -= dt) <= 0){ singT = .3; const f = MEL[singI++ % MEL.length], vol = .07 * Math.max(0, 1 - near / 28); if (f && vol > .004) tone(f, .26, 'triangle', 0, vol); }
  if (G.ps >= T.len - (T.closed ? 2 : 10)) finishLevel();
  hud();
}
