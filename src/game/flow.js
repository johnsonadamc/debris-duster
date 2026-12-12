// Game flow and rules: state machine (boot > title > intro > play <> paused > clear/over > finale > win),
// flag throwing and scoring, crashes, level completion.
import * as THREE from 'three';
import { W, G } from '../state.js';
import { FL, PILES, TIME_BONUS, PAR_SLACK } from '../config.js';
import { LEVELS } from '../levels/index.js';
import { M } from '../render/materials.js';
import { worldAt } from '../world/track.js';
import { buildLevel } from '../world/level.js';
import { makeFlag } from '../entities/props.js';
import { au, tone, noise, jingle } from '../audio.js';
import { overlay, hud, pop, showBanner, setButtons, flashBtn } from '../ui/hud.js';
import { snapCam } from '../render/camera.js';
import { resetEvents, flagLanded } from './events.js';
import { startFinale, endFinale, SKIP } from './finale.js';

export function setSt(s){ G.st = s; G.stTime = 0; overlay(); }
export const mult = () => Math.min(5, 1 + Math.floor(G.combo / 3));
// A run starts on street `i` (0 from the title; the street picker can start later). G.run records it for the share card.
export function startGame(i = 0){ G.score = 0; G.tires = 3; G.best = 0; G.run = {from:i, streets:[], explored:G.explore, time:0}; startLevel(i); }
export function startLevel(i){ endFinale(); buildLevel(i); G.ps = W.level.start || 4; G.px = 0; G.ph = 0; G.pv = W.level.speed * .5; G.comp = 0; G.lt = 0; G.combo = 0; G.inv = 0; G.diamond = 0; G.battery = 100; G.stats = {ok:0, bad:0, miss:0}; G.tutShown = false; G.jetT = -1; resetEvents(); setButtons(); hud(); setSt('intro'); snapCam(); jingle([523, 659, 784, 1047], .12); }
// Explore mode has no crashes or complaints, so a run that used it at any point never sets the high score (Adam).
export function saveHi(){ if (G.explore || G.run.explored) return; if (G.score > G.hi){ G.hi = G.score; try { localStorage.setItem('dd3_hi', G.hi); } catch (e) {} } }
export function gameOver(why){ G.report = {why}; saveHi(); setSt('over'); jingle([392, 330, 262, 196], .18); }
// The pile currently marked for flagging: nearest unflagged pile from 1 m behind to 24 m ahead.
export function target(){ let b = null, bd = 1e9; for (const p of W.piles){ if (p.tg || p.done) continue; const d = p.s - G.ps; if (d < -1 || d > 24) continue; if (d < bd){ bd = d; b = p; } } return b; }
export function throwFlag(c){
  if (W.level.throwHook && W.level.throwHook(c)) return;   // a street's own use of a button (Jackson St's trash bag)
  if (!W.level.flags.includes(c)) return; flashBtn(c); if (G.cd > 0) return; G.cd = .22;
  const rh = W.rh, ps = G.ps, px = G.px;
  let p = target(); const fg = makeFlag(c); W.LG.add(fg);
  const from = worldAt(ps, px, 1.4, new THREE.Vector3());
  // A downed power line in the road takes the red flag too (Adam threw red at them and it flew past): the nearest unreported one
  // ahead, if it comes before the next pile. Bonus points only; riding by without flagging it is never a complaint.
  if (c === 2){ let h = null; for (const z of W.haz){ const d = z.s - ps; if (z.t !== 'line' || z.rep || d < -1 || d > 24 || (p && p.s <= z.s)) continue; if (!h || z.s < h.s) h = z; }
    if (h){ h.rep = true; W.flagsOut.push({fg, from, to:worldAt(h.s, h.side * (rh + 1.2), .2, new THREE.Vector3()), t:0, h, c}); tone(520, .07, 'square', 880, .04); return; } }
  const to = p ? worldAt(p.s, p.side * (rh + 1.2), .2, new THREE.Vector3()) : worldAt(ps + 10, px + (px < 0 ? -7 : 7), 0, new THREE.Vector3());
  if (p) p.tg = true; W.flagsOut.push({fg, from, to, t:0, p, c}); tone(520, .07, 'square', 880, .04);
}
// A thrown flag reached its pile: score it. The flag must match the pile (Blue Angels only double the points).
export function land(o){
  if (o.h){ const dia = G.diamond > 0, pts = 100 * mult() * (dia ? 2 : 1), lx = o.h.side * (W.rh + 1.2); G.combo++; G.best = Math.max(G.best, G.combo); G.score += pts; pop('LINE REPORTED +' + pts, FL[2].c, o.h.s, lx, 2.6); tone(660, .07, 'square', 0, .05); tone(990, .12, 'square', 0, .05, .07); return; }
  const p = o.p; if (!p){ o.fg.visible = false; return; }
  p.done = true; const k = PILES[p.t], dia = G.diamond > 0, ok = k.f === o.c; p.ok = ok;
  const lx = p.side * (W.rh + 1.2);
  if (ok){ G.combo++; G.best = Math.max(G.best, G.combo); const pts = 100 * mult() * (dia ? 2 : 1); G.score += pts; G.stats.ok++; pop('+' + pts, FL[o.c].c, p.s, lx, 2.2); if (dia) pop('DIAMOND X2', '#6fb6ff', p.s, lx, 3.2); tone(660, .07, 'square', 0, .05); tone(990, .12, 'square', 0, .05, .07); }
  else { G.combo = 0; G.score = Math.max(0, G.score - 50); G.stats.bad++; pop('-50', '#ff5050', p.s, lx, 2.2); showBanner(k.tip); tone(170, .28, 'sawtooth', 80, .06); }
  flagLanded(ok);
}
// Pothole: no tire lost, but it knocks your speed down and breaks the combo.
export function jolt(){
  G.shake = .3; G.pv *= .35; G.ph *= .3; noise(.15, .12, 600); tone(90, .15, 'square', 60, .05);
  if (G.explore) return;
  G.combo = 0; pop('POTHOLE!', '#ffd23a', G.ps, G.px, 2);
}
export function crash(h){
  if (G.explore){ G.inv = .6; G.shake = .2; G.pv *= .4; noise(.2, .08, 1400); return; }   // explore mode: bump, no damage
  G.tires--; G.inv = 1.8; G.shake = .35; G.flash = 1; G.combo = 0; G.pv *= .3; noise(.35, .16, 1400); tone(140, .3, 'square', 45, .05);
  if (h.t === 'line') showBanner(['DOWNED LINE! ALWAYS', 'ASSUME IT IS LIVE.'], '#ffd23a', 2.4);
  else if (h.t === 'singer') showBanner(["HE DIDN'T HEAR YOU.", 'HEADPHONES ON, HOOD UP.'], '#ffd23a', 2.4);
  else if (h.t === 'washout') showBanner(['WASHOUT! THE BLUFF', 'GAVE WAY HERE.'], '#ffd23a', 2.4);
  else if (h.t === 'nails') showBanner(['ROOFING NAILS!', 'FLAT TIRE.'], '#ffd23a', 2.4);
  else if (h.t === 'dog') showBanner(['LOOSE DOG!', 'HE IS FINE. YOUR TIRE IS NOT.'], '#ffd23a', 2.4);
  else if (h.t === 'dragger') showBanner(['NEIGHBOR DRAGGING A LIMB.', 'GIVE HIM ROOM.'], '#ffd23a', 2.4);
  else if (h.t === 'grapple') showBanner(['DEBRIS TRUCK!', 'GIVE THE CLAW ROOM.'], '#ffd23a', 2.4);
  else if (h.t === 'lift') showBanner(['LIFTED TRUCK!', 'HE NEVER SAW YOU DOWN THERE.'], '#ffd23a', 2.4);
  else if (h.t === 'sheriff') showBanner(['THAT WAS THE SHERIFF.', 'KEEP RIGHT NEXT TIME.'], '#ffd23a', 2.4);
  else if (h.t === 'truck') showBanner(['LINE CREW WORKING.', 'GO AROUND THE CONES.'], '#ffd23a', 2.4);
  else if (h.t === 'crew') showBanner(['TREE CREW WORKING.', 'GO AROUND THE CONES.'], '#ffd23a', 2.4);
  else if (h.say) showBanner(h.say, '#ffd23a', 2.4);   // a street's own obstacle brings its line (downtown: the statues, the runners, the stuck truck)
  pop('OUCH!', '#ff5050', G.ps, G.px, 2);
  if (G.tires <= 0) gameOver(['OUT OF TIRES.', 'THE E-BIKE IS TOAST.']);
}
// Par time for the current street: the ride at cruising speed with no boost, plus a little slack.
export const parTime = () => Math.round(((W.level.endAt || W.T.len) - (W.level.start || 0)) / W.level.speed * PAR_SLACK);   // endAt: a street that ends short of its track
export function finishLevel(){
  const stats = G.stats;
  for (const p of W.piles) if (!p.done && !p.tg){ p.done = true; if (p.t === 'mixed') stats.ok++; else stats.miss++; }
  const tot = stats.ok + stats.bad + stats.miss, acc = tot ? Math.round(stats.ok / tot * 100) : 100, bonus = G.tires * 150 + (acc >= 90 ? 500 : 0);
  // time bonus: every second under par pays. None in explore mode, where you can stop and nothing counts anyway.
  const time = G.lt, par = parTime(), tbonus = G.explore || G.run.explored ? 0 : Math.max(0, Math.round(par - time)) * TIME_BONUS;
  G.run.time = (G.run.time || 0) + time;
  G.score += bonus + tbonus; G.report = {acc, bonus, time, par, tbonus, grade:acc >= 95 ? 'A+' : acc >= 90 ? 'A' : acc >= 80 ? 'B' : acc >= 70 ? 'C' : acc >= 60 ? 'D' : 'F'};
  if (!W.level.bonus && !G.explore && W.li + 2 > G.unlocked){ G.unlocked = W.li + 2; try { localStorage.setItem('dd3_unlock', G.unlocked); } catch (e) {} }   // opens the next street in the picker (a scored ride only: Explore has every street open already)
  G.run.streets.push({name:W.level.name, grade:G.report.grade, acc, time, ok:stats.ok});
  saveHi(); setSt('clear'); if (!(W.gone >= 1)) jingle([523, 659, 784, 659, 784, 1047], .1);   // a street that faded out ends quietly
}
// Tap / Enter / any flag outside of play: move to the next screen.
export function advance(){
  au(); const st = G.st; if (G.stTime < .4 || st === 'boot') return;
  if (st === 'title') startGame();
  else if (st === 'intro' || st === 'paused') setSt('play');
  else if (st === 'clear' && W.level.bonus){ buildLevel(0); setButtons(); G.ps = 4; G.px = 0; G.ph = 0; snapCam(); setSt('title'); }   // a bonus street is its own short run: back to the title
  else if (st === 'clear'){ if (W.li + 1 < LEVELS.length){ G.tires = Math.min(3, G.tires + 1); startLevel(W.li + 1); } else startFinale(); }   // the last street: the finale plays, then the win card
  else if (st === 'finale'){ if (G.stTime >= SKIP) setSt('win'); }
  else if (st === 'over' || st === 'win'){ endFinale(); buildLevel(0); setButtons(); G.ps = 4; G.px = 0; G.ph = 0; snapCam(); setSt('title'); }
}
