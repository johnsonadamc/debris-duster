// One action button downtown (Adam, Dec 2026: one button whose job changes with the stretch; no braking, no extra
// buttons). The middle flag button turns into what the block needs: BEADS in the parade (Garden St to Main St), HIGH FIVE
// along the run club on Bayfront, TAG at the Graffiti Bridge. A, S and D all press it. Between those stretches it is
// hidden and a press does nothing (there are no flags on this street).
// Scoring for the whole street goes through here too: win() for anything done right (points x the combo multiplier,
// a right call for the accuracy), lose() for anything hit or let go by. Dodges: a hazard with h.dodge set pays when it
// is passed clean (the statues, the diving birds) and counts against the accuracy when it is hit.
import { W, G } from '../../state.js';
import { altButton, showBanner, pop, flashBtn } from '../../ui/hud.js';
import { mult } from '../../game/flow.js';
import { tone } from '../../audio.js';

const BTN = 1;
export const TALLY = {};
let zones = [], cur = null;
export function resetAction(){ zones = []; cur = null; for (const k of Object.keys(TALLY)) delete TALLY[k]; }
// z: {s0, s1, label, sub, color, banner:[line, line], use(): true when the press did something}
export const addZone = z => { zones.push(z); return z; };
export const zoneAt = s => zones.find(z => s > z.s0 && s < z.s1) || null;
export const zoneList = () => zones.map(z => ({s0:z.s0, s1:z.s1, label:z.label}));   // for tests

// level.throwHook: every flag key lands here; nothing ever flies on this street.
export function actionHook(){
  if (!cur || G.st !== 'play') return true;
  flashBtn(BTN); if (G.cd > 0) return true; G.cd = cur.cd || .18;
  if (!cur.use()) tone(240, .06, 'triangle', 200, .025);   // nobody in reach: a soft blip, no penalty
  return true;
}
export function tickAction(){
  const z = G.st === 'play' ? zoneAt(G.ps) : null;
  if (z === cur) return;
  cur = z;
  if (z) altButton(BTN, true, `<b><kbd>S</kbd> ${z.label}</b><small>${z.sub}</small>`, z.color); else altButton(BTN, false);
  if (z && !z.told){ z.told = true; showBanner(z.banner, '#ffd23a', 3.2); }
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
const DODGE = { statue:[50, 'DODGED', '#7dd8ff'], bird:[75, 'DUCKED', '#9fe8ff'] };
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
