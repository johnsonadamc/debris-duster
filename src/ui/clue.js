// The bonus street's lock (Adam: after the end of the game a clue, "Which Pensacola resident had the famous nickname
// Old Hickory?", and the player types JACKSON to unlock the ride down Jackson Street).
// The clue is on the win card, and afterwards behind a BONUS STREET button on the title screen for anyone who has finished
// the last street. A right answer is saved on the device (dd3_bonus). Inside a frame (the Claude artifact) nothing is
// saved, so the clue is asked once per page load there, which is how Adam can try it. ?bonus=1 skips it.
import { G } from '../state.js';
import { LEVELS, BONUS } from '../levels/index.js';
import { jingle, tone } from '../audio.js';

const Q = 'WHICH PENSACOLA RESIDENT HAD THE FAMOUS NICKNAME &ldquo;OLD HICKORY&rdquo;?';
const HINTS = ['NOT HIM. HINT: HE IS ON THE $20 BILL.', 'NO. HINT: FIRST GOVERNOR OF THE FLORIDA TERRITORY, 1821.', 'NO. HINT: THERE IS A STREET HERE NAMED FOR HIM. YOU ARE ABOUT TO RIDE IT.'];
let tries = 0;
// Any capitalization, with or without his first name or rank: "jackson", "Andrew Jackson", "Gen. Jackson".
export const rightAnswer = t => /^(?:(?:general|gen|president|andrew|andy)\.?\s+)*jackson$/.test(String(t).trim().toLowerCase().replace(/\s+/g, ' '));
export const finishedGame = () => G.unlocked > LEVELS.length;
const open = () => `<p class="grn">BONUS STREET UNLOCKED</p><div class="lv" style="grid-template-columns:1fr"><button data-lv="${LEVELS.length}">RIDE ${BONUS[0].name}</button></div>`;
const form = () => `<div data-keep><p class="ck">ONE MORE STREET, IF YOU KNOW YOUR LOCAL HISTORY:</p><p class="cq">${Q}</p><form class="cf" data-clue-form><input id="clueIn" type="text" name="a" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="28" placeholder="TYPE A NAME" aria-label="Your answer"><button type="submit">UNLOCK</button></form><p class="cr" id="clueMsg" aria-live="polite"></p></div>`;
// The block for the win card, or for the title screen's clue card.
export const clueBlock = () => `<div class="clue" id="clue">${G.bonus ? open() : form()}</div>`;
export const clueCard = () => `<h2>BONUS STREET</h2>${clueBlock()}<div data-keep><button class="mb" data-clue-back style="width:100%">BACK</button></div>`;
// The picker's button for it: nothing until the game has been finished once, then the clue, then the street itself.
export const bonusButtons = () => G.bonus ? BONUS.map((L, i) => `<button data-lv="${LEVELS.length + i}">BONUS: ${L.name}</button>`).join('') : finishedGame() ? '<button data-clue>BONUS STREET: ANSWER THE CLUE</button>' : '';

export function answer(text){
  const box = document.getElementById('clue'), msg = document.getElementById('clueMsg');
  if (!rightAnswer(text)){ if (msg) msg.textContent = String(text).trim() ? HINTS[tries++ % HINTS.length] : 'TYPE A NAME FIRST.'; tone(170, .2, 'sawtooth', 90, .05); return false; }
  G.bonus = true; try { if (window.top === window) localStorage.setItem('dd3_bonus', '1'); } catch (e) {}
  if (box) box.innerHTML = open(); jingle([523, 659, 784, 1047, 1319], .09); return true;
}
// Keys typed into the answer box must not reach the game (A S D throw flags, X and M are switches, Enter continues).
export function initClue(ov, redraw){
  for (const ev of ['keydown', 'keyup', 'keypress']) ov.addEventListener(ev, e => { if (e.target.closest && e.target.closest('.clue')) e.stopPropagation(); });
  ov.addEventListener('submit', e => { if (!e.target.closest('[data-clue-form]')) return; e.preventDefault(); const i = e.target.querySelector('input'); answer(i.value); if (!G.bonus){ i.select(); } });
  ov.addEventListener('click', e => { if (e.target.closest('[data-clue-back]')) redraw(); });
}
