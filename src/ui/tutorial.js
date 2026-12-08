// First-play coach on street 1 (Adam, Dec 2026: "a quick tutorial at the beginning of the first level").
// One small line at the bottom of the screen, and the button it talks about pulses: steer, the first green pile,
// the first orange pile, then boost. It never pauses or slows the ride, so it costs nothing against par.
// Shown once per device (`dd3_tut`; players with a saved score or an unlocked street have plainly played already),
// SKIP ends it for good. Inside a frame (the artifact, where Adam tests) it runs once per page load and is not saved;
// `?tutorial=1` forces it on the site. Never in explore mode.
import { W, G, keys, touch } from '../state.js';
import { FL, PILES } from '../config.js';
import { target } from '../game/flow.js';
import { flagBtns } from './hud.js';

const $ = id => document.getElementById(id);
const el = $('tut'), txt = $('tutx');
const BTN = {steer:[$('left'), $('right')], boost:[$('boost')], f0:[flagBtns[0]], f1:[flagBtns[1]]};
const TRIES = 3;          // each flag is coached on up to this many piles, until one right throw
const NEAR = 17;          // m: the flag line appears when the next pile is this close (the white arrow shows at 24)

let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
const forced = /[?&]tutorial=1\b/.test(location.search);
let seen = false;
try { seen = !framed && !forced && (localStorage.getItem('dd3_tut') === '1' || +localStorage.getItem('dd3_hi') > 0 || +localStorage.getItem('dd3_unlock') > 1); } catch (e) {}
let T = null, cur = '';

// touch screens read the .tt wording, keyboards the .tk wording (styles.css switches on hover:none, like the other key hints)
const both = (t, k) => `<span class="tt">${t}</span><span class="tk">${k}</span>`;
const col = (f, s) => `<span style="color:${FL[f].c}">${s}</span>`;
const LINES = {
  steer: () => both('HOLD THE ARROWS TO STEER', 'LEFT AND RIGHT ARROW KEYS STEER') + '<small>DODGE WHAT IS IN THE ROAD</small>',
  f0: p => `${PILES[p.t].label} GREW: ` + both('TAP ' + col(0, 'GREEN'), 'PRESS A FOR ' + col(0, 'GREEN')),
  f1: p => `${PILES[p.t].label} NEVER GREW: ` + both('TAP ' + col(1, 'ORANGE'), 'PRESS S FOR ' + col(1, 'ORANGE')),
  boost: () => both('HOLD BOOST TO GO FAST', 'HOLD UP OR SPACE TO BOOST') + '<small>A FAST FINISH EARNS A TIME BONUS</small>'
};
function show(k, p){
  const id = k ? k + (p ? p.s : '') : '';
  if (id !== cur){ cur = id; for (const n in BTN) for (const b of BTN[n]) b.classList.toggle('tut', n === k); if (k) txt.innerHTML = LINES[k](p); }
  el.classList.toggle('on', !!k && G.st === 'play');
}
function finish(){ seen = true; T = null; show(''); if (!framed) try { localStorage.setItem('dd3_tut', '1'); } catch (e) {} }
export const tutLive = () => !!T;
export function tutSkip(){ if (!seen) finish(); }

// Called every frame from game/update.js.
export function tutTick(dt){
  if (seen) return;
  if (W.li !== 0 || G.explore || G.st === 'title' || G.st === 'intro'){ T = null; show(''); return; }
  if (G.st === 'clear'){ finish(); return; }                       // rode the whole street: they have it
  if (G.st !== 'play'){ el.classList.remove('on'); return; }       // paused or shift over: hide, pick up again on resume
  if (!T || G.lt < T.lt) T = {steer:0, steered:false, tries:[0, 0], ok:[false, false], pile:null, boost:0, boostT:0};
  T.lt = G.lt; G.tutShown = true;                                  // this replaces the one-off first-pile banner
  // the pile being coached was flagged or passed: a right throw settles that color
  if (T.pile && (T.pile.tg || T.pile.done)){ const q = T.pile, o = W.flagsOut.find(o => o.p === q); if (o && o.c === PILES[q.t].f) T.ok[o.c] = true; T.pile = null; }
  const p = target();
  if (!T.pile && p && p.s - G.ps < NEAR){ const f = PILES[p.t].f; if ((f === 0 || f === 1) && !T.ok[f] && T.tries[f] < TRIES){ T.tries[f]++; T.pile = p; T.steered = true; } }
  if (T.pile){ show('f' + PILES[T.pile.t].f, T.pile); return; }
  if (!T.steered){
    if (keys.ArrowLeft || keys.ArrowRight || touch.left || touch.right) T.steer += dt;
    if (T.steer > .5) T.steered = true; else { show('steer'); return; }
  }
  if ([0, 1].every(f => T.ok[f] || T.tries[f] >= TRIES)){
    if (G.boosting) T.boost += dt; T.boostT += dt;
    if (T.boost > .6 || T.boostT > 9) finish(); else show('boost');
    return;
  }
  show('');
}
$('tutskip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tutSkip(); });
