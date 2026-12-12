// DOM HUD, banner, score pops and the overlay cards (title, intro, pause, clear, over, win).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { FL, STORM_NAME, MAX_COMPLAINTS, TIME_BONUS, fmtTime } from '../config.js';
import { LEVELS, BONUS, PREVIEW } from '../levels/index.js';
import { cam } from '../render/renderer.js';
import { worldAt } from '../world/track.js';
import { mult } from '../game/flow.js';
import { shareRow, winPic } from './share.js';
import { allStreets } from '../game/finale.js';
import { punch, gag } from './gags.js';
import { installHint } from './fullscreen.js';
import { bonusButtons, clueBlock, clueCard, finishedGame } from './clue.js';

const $ = id => document.getElementById(id);
export const ov = $('ov');
const hudEl = $('hud'), banner = $('banner'), popsEl = $('pops');
let bannerT = 0;
export function showBanner(lines, color = '#ff5050', t = 2.8){ banner.innerHTML = lines.map((l, i) => `<div style="color:${i ? color : '#fff'}">${l}</div>`).join(''); banner.style.borderColor = color; banner.classList.add('on'); bannerT = t; }
export function tickBanner(dt){ if (bannerT > 0 && (bannerT -= dt) <= 0) banner.classList.remove('on'); }
const _p = new THREE.Vector3();
// Floating text at a track position, projected to screen.
export function pop(text, color, s, x, y = 1.5){ worldAt(s, x, y, _p); _p.project(cam); const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.color = color; d.style.left = Math.max(12, Math.min(88, (_p.x + 1) / 2 * 100)) + '%'; d.style.top = Math.max(18, Math.min(85, (1 - _p.y) / 2 * 100)) + '%'; popsEl.appendChild(d); setTimeout(() => d.remove(), 1000); }
export const flagBtns = [...document.querySelectorAll('.fb')];
export const crawlBtn = $('crawl');
export function flashBtn(f){ const b = flagBtns[f]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); }
const btnHtml = flagBtns.map(b => [b.innerHTML, b.style.getPropertyValue('--c')]);
export function setButtons(){ const L = W.level; flagBtns.forEach((b, i) => { b.innerHTML = btnHtml[i][0]; b.style.setProperty('--c', btnHtml[i][1]); b.classList.toggle('hide', !L.flags.includes(i)); }); }
// A street can borrow a flag button for something of its own for a stretch (Jackson St: BAG, for the cameras). on = false puts it back.
export function altButton(i, on, html, color){ const b = flagBtns[i]; if (on){ b.innerHTML = html; b.style.setProperty('--c', color); b.classList.remove('hide'); } else { b.innerHTML = btnHtml[i][0]; b.style.setProperty('--c', btnHtml[i][1]); b.classList.toggle('hide', !W.level.flags.includes(i)); } }
export function hud(){
  const {battery, diamond} = G;
  // the street's name: in the row on a wide screen (#lvl), on the small second line in explore mode on a phone (#lvx); see styles.css
  $('lvl').textContent = W.level.name + (G.explore ? ' · EXPLORE' + ['', ' · SLOW', ' · STOPPED'][G.crawl] : ''); $('lvx').textContent = G.explore ? $('lvl').textContent : ''; hudEl.classList.toggle('expl', !!G.explore); hudEl.classList.toggle('nopile', !W.level.flags.length);
  $('drive').classList.toggle('ex', G.explore); crawlBtn.firstChild.textContent = ['RIDE', 'SLOW', 'STOP'][G.crawl]; $('score').textContent = G.explore ? 'NO SCORE' : String(G.score).padStart(6, '0'); $('clock').textContent = fmtTime(G.lt);
  $('tires').innerHTML = [0, 1, 2].map(i => `<span class="tire${i < G.tires ? '' : ' off'}"></span>`).join('');
  $('comp').innerHTML = Array.from({length:MAX_COMPLAINTS}, (_, i) => `<span class="pip${i < G.comp ? ' on' : ''}"></span>`).join('');
  // Boost battery, shown twice: in the HUD and inside the BOOST button under the thumb. Explore mode never drains it.
  const pct = G.explore ? 100 : Math.max(0, Math.ceil(battery)), low = pct < 25, out = pct <= 0, use = G.boosting && !G.explore && G.st === 'play';
  const bat = $('bat'), bb = $('boost');
  $('batfill').style.width = $('bfill').style.width = pct + '%'; $('battxt').textContent = G.explore ? 'FREE' : out ? 'EMPTY' : pct + '%';
  bat.classList.toggle('use', use); bat.classList.toggle('low', low); bat.classList.toggle('out', out);
  bb.classList.toggle('low', low); bb.classList.toggle('out', out); $('blab').textContent = out ? 'EMPTY' : 'BOOST';
  $('combo').textContent = mult() > 1 ? 'X' + mult() : ''; $('dia').textContent = diamond > 0 ? 'X2 ' + Math.ceil(diamond) : (G.evText || '');
  $('progf').style.width = Math.min(100, G.ps / (W.level.endAt || W.T.len) * 100) + '%';
}
const flagRow = (f, isNew, eg) => `<div class="fl"><span class="sw" style="background:${FL[f].c};color:${FL[f].c}"></span><span><span style="color:${FL[f].c}"><span class="key">${"ASD"[f]} = </span>${FL[f].n} FLAG</span>${isNew ? '<span class="new">NEW</span>' : ''}<br>${FL[f].ex}${eg ? `<br><span class="dim">${eg}</span>` : ''}</span></div>`;
// Street 1's how-to line: the white arrow in the game is the cone that hovers over the next pile (entities/props.js makeMarker).
const howRow = () => `<div class="fl"><span class="arw"></span><span>A WHITE ARROW POINTS AT THE NEXT PILE.<br><span style="color:#ffc21a">THROW THE FLAG THAT FITS IT:</span></span></div>`;
// Street 1's boost line: hold to go fast, and it costs battery (the bolt meter at the top and the bar in the BOOST button).
const boostRow = () => `<div class="fl"><svg class="blt" width="18" height="22" viewBox="0 0 9 13"><path d="M6 0 0 7h3.5L2.5 13 9 5H5z" fill="#7dff8a"/></svg><span>HOLD BOOST<span class="key"> (UP OR SPACE)</span> TO GO FAST.<br><span class="dim">IT USES BATTERY. GREEN PICKUPS RECHARGE IT.</span></span></div>`;
const LOCK = '<svg width="9" height="10" viewBox="0 0 9 10" style="vertical-align:-1px"><path d="M2 4V3a2.5 2.5 0 0 1 5 0v1h1v6H1V4zm1.5 0h2V3a1 1 0 0 0-2 0z" fill="currentColor"/></svg>';
function showOv(html){ ov.innerHTML = `<div class="card">${html}</div>`; ov.classList.remove('off'); }
// Streets still being built: only where everything is open (the artifact, ?unlock=all), never on the public page.
const previewButtons = () => G.unlocked >= 99 ? PREVIEW.map((L, i) => `<button data-lv="${LEVELS.length + BONUS.length + i}">PREVIEW: ${L.name}</button>`).join('') : '';
// Streets unlock one at a time in the game; Explore opens every street (Adam, Dec 2026: Explore "just lets you free roam
// into each level whenever you want"; the bonus street still waits behind its clue, bonusButtons in clue.js).
const streetPicker = () => `<div class="lv">${LEVELS.map((L, i) => i < G.unlocked || G.explore ? `<button data-lv="${i}">${i + 1}. ${L.name}</button>` : `<button data-lv="${i}" data-locked class="lock" aria-disabled="true" title="Finish ${LEVELS[i - 1].name} to unlock">${LOCK} ${i + 1}. ${L.name}</button>`).join('')}${G.st === 'title' ? bonusButtons() + previewButtons() : ''}</div>${G.st === 'title' ? exploreToggle() : ''}${G.st !== 'title' && G.explore ? '<p class="dim">EXPLORE MODE: SCORE NOT COUNTED</p>' : ''}`;
// Explore mode on the title (Adam, Dec 2026: with five streets it should "not sit in line with all of the rest... noticeable,
// but... a little bit distinct"): a switch of its own under the street buttons, not another street button.
const exploreToggle = () => `<button data-explore class="xp${G.explore ? ' on' : ''}" aria-pressed="${!!G.explore}" title="Tour a street: no crashes, no complaints, no score"><span class="sw"></span><span>EXPLORE MODE <b>${G.explore ? 'ON' : 'OFF'}</b><small>${G.explore ? 'EVERY STREET OPEN, NO SCORE' : 'OPENS EVERY STREET, NO SCORE'}</small></span></button>`;
export function overlay(){
  const st = G.st, li = W.li, {stats, report, hi, score} = G;
  if (st === 'title') showOv(`<h1>PENSACOLA<br>PICKUP</h1><p><span class="beta">BETA</span></p><p>NOTICE TO RESIDENTS:<br>HURRICANE ${STORM_NAME} DEBRIS PICKUP HAS BEGUN.<br>PLEASE DO NOT ASK WHEN IT WILL END.</p><p class="blink">TAP TO START</p>${streetPicker()}<p class="dim">HI ${hi}</p>${installHint()}`);
  else if (st === 'intro'){ const L = W.level, prev = L.bonus ? L.flags : LEVELS.slice(0, li).flatMap(l => l.flags); showOv(`<p class="dim">${L.preview ? 'NEW STREET: PREVIEW' : L.bonus ? 'BONUS STREET' : `STREET ${li + 1} OF ${LEVELS.length}`}</p><h2>${L.name}</h2><p class="dim">${L.hood}</p>${L.how ? howRow() : ''}${L.flags.map((f, n) => flagRow(f, li > 0 && !prev.includes(f), L.examples && L.examples[n])).join('')}${L.how ? boostRow() : ''}<p style="color:#ffc21a">${L.learn}</p><p class="blink">TAP TO RIDE</p>`); }
  else if (st === 'paused') showOv(`<h2>PAUSED</h2><p class="blink">TAP TO RESUME</p>${streetPicker()}`);
  else if (st === 'clear'){ const r = report; showOv(`<h2>STREET CLEARED!</h2><p>${W.level.name}</p><div class="stats">${W.level.card ? W.level.card().map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('') : `<span>RIGHT CALLS</span><span>${stats.ok}</span><span>WRONG FLAGS</span><span>${stats.bad}</span><span>MISSED PILES</span><span>${stats.miss}</span><span>BEST COMBO</span><span>${G.best}</span>`}${W.level.stat ? W.level.stat().map(t => `<span>${t}</span>`).join('') : ''}<span>BONUS</span><span>+${r.bonus}</span><span>ACCURACY</span><span>${r.acc}%</span><span>TIME (PAR ${fmtTime(r.par)})</span><span>${fmtTime(r.time)}</span><span>TIME BONUS</span><span>+${r.tbonus}</span></div><p class="dim" style="font-size:8px">${TIME_BONUS} POINTS FOR EVERY SECOND UNDER PAR</p><h1 class="${r.grade[0] === 'A' ? 'grn' : r.grade === 'F' ? 'red' : ''}" style="font-size:30px">${r.grade}</h1><p>SCORE ${score}</p>${shareRow()}<p class="blink">${li + 1 < LEVELS.length ? 'TAP FOR NEXT STREET' : 'TAP TO FINISH'}</p>`); }
  else if (st === 'over') showOv(`<h2 class="red">SHIFT OVER</h2><p>${report.why.join('<br>')}</p><p style="color:#ffc21a">SCORE ${score}</p><p class="dim">HI ${hi}</p>${shareRow()}<p class="blink">TAP TO TRY AGAIN</p>`);
  // The finale (game/finale.js): no card, only titles over the picture. They come up one after another (CSS delays); finale.js counts the score up.
  else if (st === 'finale'){ ov.innerHTML = `<div class="fin"><h1 class="f1">PENSACOLA<br>IS PICKED UP</h1><p class="f2" style="margin-top:auto">${allStreets() ? `ALL ${LEVELS.length} STREETS FLAGGED` : 'THE LAST STREET IS FLAGGED'}.<br>THE CLAW TRUCKS ARE ROLLING.</p>${G.explore || G.run.explored ? '<p class="f3 dim">EXPLORE MODE: NO SCORE</p>' : `<p class="f3">FINAL SCORE<br><span id="fsc">000000</span></p>`}<p class="f5">${punch()}</p><p class="f4 blink">TAP TO CONTINUE</p></div>`; ov.classList.remove('off'); }
  // The win card: for a scored run it is mostly the winner picture (ui/share.js), which carries the numbers.
  else if (st === 'win'){ const pic = winPic(), top = pic && score >= hi && score > 0;
    showOv(`<h1 style="font-size:clamp(18px,5.4vw,26px)">PENSACOLA THANKS YOU</h1>${pic ? `<div class="winpic" data-keep><img class="shot" src="${pic}" alt="Your winner picture: the rider at the end of the road at sunset, with your score, each street's grade and time"></div>${top ? '<p class="grn">NEW HIGH SCORE!</p>' : `<p class="dim">HI ${hi}</p>`}` : `<p>ALL STREETS FLAGGED.<br>THE CLAW TRUCKS ARE ROLLING.</p><p style="color:#ffc21a">FINAL ${score}</p><p>TOTAL TIME ${fmtTime(G.run.time)}</p><p class="dim">HI ${hi}</p>`}<p class="gag">${gag()}</p>${shareRow()}${!G.run.explored || G.bonus || finishedGame() ? clueBlock() : ''}${pic ? `<div data-keep><a class="mb" download="pensacola-pickup-winner.jpg" href="${pic}">SAVE PICTURE</a></div>` : ''}<p class="blink">TAP TO PLAY AGAIN</p>`); }
  else ov.classList.add('off');
  ov.classList.toggle('clr', st === 'finale');
  hudEl.classList.toggle('on', st !== 'title' && st !== 'finale' && st !== 'win');
}

// The title screen's clue card for the bonus street (ui/clue.js): the state stays 'title'.
export function showClue(){ showOv(clueCard()); const i = document.getElementById('clueIn'); if (i) try { i.focus({ preventScroll:true }); } catch (e) {} }
