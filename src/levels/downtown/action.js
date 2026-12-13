// The action button downtown (Adam, Dec 2026, after his first ride: the flag buttons stay up the whole street as on
// every other street, and "a third button pop in that is a separate mechanic for special situations"). The third (D)
// button becomes what a stretch asks: BEADS in the parade (Garden St to Main St), WAVE to the run club on Bayfront, TAG
// at the Graffiti Bridge. Between those stretches it is the red CRANE flag (Adam, later: street 2 has three buttons that
// never change, streets 3 and 4 three whose third changes when it is needed; the beach's WAVE works the same way), so a
// level's throwHook sends D here only inside a stretch. A and S are always the flags.
// Whatever a press would reach right now wears an arrow in the action's color with a small card naming it (Adam: "when
// there's an action, I want it to be highlighted with the arrow or with some sort of call out", like the white arrow
// over the next pile).
// Scoring for the actions goes through here too: win() for anything done right (points x the combo multiplier, a right
// call for the accuracy), lose() for anything hit or let go by. Dodges: a hazard with h.dodge set pays when it is
// passed clean (the statues, the diving birds) and counts against the accuracy when it is hit.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { altButton, showBanner, pop, flashBtn } from '../../ui/hud.js';
import { mult } from '../../game/flow.js';
import { worldAt } from '../../world/track.js';
import { cam } from '../../render/renderer.js';
import { tone } from '../../audio.js';

const BTN = 2;
export const TALLY = {};
let zones = [], cur = null;
export function resetAction(){ zones = []; cur = null; mark = null; card = null; for (const k of Object.keys(TALLY)) delete TALLY[k]; }
// z: {s0, s1, label, sub, color (the button), glow (the arrow), banner:[line, line], use(): true when the press did
// something, aim(): {s, x, y} of what a press would reach now (y: the top of it), or null}
export const addZone = z => { zones.push(z); return z; };
export const zoneAt = s => zones.find(z => s > z.s0 && s < z.s1) || null;
export const zoneList = () => zones.map(z => ({s0:z.s0, s1:z.s1, label:z.label}));   // for tests
export const markPeek = () => ({shown:!!(mark && mark.visible), label:cur ? cur.label : null, card:!!(card && card.visible)});   // for tests

// level.throwHook: D lands here; A and S go on to the flags (false = not ours).
export function actionHook(c){
  if (c !== BTN) return false;
  if (!cur || G.st !== 'play') return true;
  flashBtn(BTN); if (G.cd > 0) return true; G.cd = cur.cd || .18;
  if (!cur.use()) tone(240, .06, 'triangle', 200, .025);   // nobody in reach: a soft blip, no penalty
  return true;
}

// ---------------------------------------------------------------- the arrow and its card
let mark = null, card = null;
const CARDS = {};
function cardMat(z){
  const key = z.label + z.glow; if (CARDS[key]) return CARDS[key];
  const c = document.createElement('canvas'), w = 192, h = 48; c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = z.glow; g.fillRect(0, 0, w, h); g.fillStyle = '#0c0d12'; g.fillRect(3, 3, w - 6, h - 6); g.fillStyle = z.glow; g.fillRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#0c0d12'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 22; g.font = px + 'px "Press Start 2P", monospace';
  while (px > 10 && g.measureText(z.label).width > w - 24){ px--; g.font = px + 'px "Press Start 2P", monospace'; }
  g.fillText(z.label, w / 2, h / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
  const m = CARDS[key] = new THREE.SpriteMaterial({map:t, depthTest:false, depthWrite:false, transparent:true, fog:false}); m.userData.aspect = w / h; return m;
}
function ensureMarks(){
  if (mark && mark.parent === W.LG) return;
  // the same shape as the pile arrow (entities/props.js), in the action's color with a dark edge, drawn over everything
  const fill = new THREE.MeshBasicMaterial({color:'#ffffff', fog:false, depthTest:false, depthWrite:false, transparent:true});
  const edge = new THREE.MeshBasicMaterial({color:'#10131f', side:THREE.BackSide, fog:false, depthTest:false, depthWrite:false, transparent:true});
  mark = new THREE.Mesh(new THREE.ConeGeometry(.3, 1, 12), fill); mark.rotation.x = Math.PI; mark.renderOrder = 21;
  const o = new THREE.Mesh(new THREE.ConeGeometry(.3, 1, 12), edge); o.scale.set(1.3, 1.16, 1.3); o.renderOrder = 20; mark.add(o);
  mark.userData.noShadow = o.userData.noShadow = true; mark.visible = false; W.LG.add(mark);
  card = new THREE.Sprite(); card.renderOrder = 22; card.userData.noShadow = true; card.visible = false; W.LG.add(card);
}
function tickMark(){
  ensureMarks();
  const t = cur && cur.aim && G.st === 'play' ? cur.aim() : null;
  mark.visible = card.visible = !!t; if (!t) return;
  mark.material.color.set(cur.glow);
  worldAt(t.s, t.x, t.y + 1.15 + Math.sin(G.time * 6) * .18, mark.position); mark.rotation.y += .07;
  card.material = cardMat(cur); const dist = mark.position.distanceTo(cam.position);
  const h = Math.max(.55, Math.min(1.1, dist / 16)); card.scale.set(h * card.material.userData.aspect, h, 1);
  card.position.copy(mark.position); card.position.y += .95 + h * .5;
}
export function tickAction(){
  const z = G.st === 'play' ? zoneAt(G.ps) : null;
  if (z !== cur){
    cur = z;
    if (z) altButton(BTN, true, `<b><kbd>D</kbd> ${z.label}</b><small>${z.sub}</small>`, z.color); else altButton(BTN, false);
    if (z && !z.told){ z.told = true; showBanner(z.banner, '#ffd23a', 3.2); }
  }
  tickMark();
}

// Something done right: kind counts on the cleared card.
export function win(kind, base, text, col, s, x, y = 2){
  TALLY[kind] = (TALLY[kind] || 0) + 1;
  if (G.explore){ pop(text, col, s, x, y); return 0; }
  G.combo++; G.best = Math.max(G.best, G.combo); const pts = base * mult(); G.score += pts; G.stats.ok++;
  pop(`${text} +${pts}`, col, s, x, y); return pts;
}
export function lose(kind){ TALLY[kind + '-'] = (TALLY[kind + '-'] || 0) + 1; if (G.explore) return; G.stats.miss++; G.combo = 0; }
export const tally = k => TALLY[k] || 0;

// Dodges: any hazard with h.dodge = kind ('statue', 'bird') pays when passed clean.
export const DODGE = { statue:[50, 'DODGED', '#7dd8ff'], bird:[75, 'DUCKED', '#9fe8ff'] };
export function tickDodges(){
  if (G.st !== 'play') return;
  for (const h of W.haz){
    if (!h.dodge || h.passed) continue;
    if (h.live !== false && Math.abs(h.s - G.ps) < h.d / 2 + .7 && Math.abs(h.x - G.px) < h.w / 2 + .35) h.hit = true;
    if (G.ps - h.s > h.d / 2 + 1){
      h.passed = true; if (G.ps - h.s > h.d / 2 + 14){ h.skip = true; continue; }   // jumped past it (a restart point, a test): neither pays nor costs
      if (h.hit){ lose(h.dodge); continue; }
      const [base, txt, col] = DODGE[h.dodge]; win(h.dodge, base, txt, col, G.ps, G.px); tone(780, .06, 'triangle', 0, .04);
    }
  }
}
export const dodgeStat = kind => { const all = W.haz.filter(h => h.dodge === kind && !h.skip); return [all.filter(h => h.passed && !h.hit).length, all.length]; };
