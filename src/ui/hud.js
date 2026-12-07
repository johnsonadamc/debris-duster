// DOM HUD, banner, score pops and the overlay cards (title, intro, pause, clear, over, win).
import * as THREE from 'three';
import { W, G } from '../state.js';
import { FL, STORM_NAME, STORM_DATE } from '../config.js';
import { LEVELS } from '../levels/index.js';
import { cam } from '../render/renderer.js';
import { worldAt } from '../world/track.js';
import { mult } from '../game/flow.js';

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
export function setButtons(){ const L = W.level; flagBtns.forEach((b, i) => b.classList.toggle('hide', !L.flags.includes(i))); }
export function hud(){
  const {battery, diamond} = G;
  $('lvl').textContent = W.level.name + (G.explore ? ' · EXPLORE' + ['', ' · SLOW', ' · STOPPED'][G.crawl] : '');
  $('drive').classList.toggle('ex', G.explore); crawlBtn.firstChild.textContent = ['RIDE', 'SLOW', 'STOP'][G.crawl]; $('score').textContent = String(G.score).padStart(6, '0');
  $('tires').innerHTML = [0, 1, 2].map(i => `<span class="tire${i < G.tires ? '' : ' off'}"></span>`).join('');
  $('comp').innerHTML = [0, 1, 2, 3, 4].map(i => `<span class="pip${i < G.comp ? ' on' : ''}"></span>`).join('');
  $('batfill').style.width = Math.max(0, battery) + '%'; $('batfill').style.background = battery < 25 ? '#ff5050' : '#7dff8a';
  $('combo').textContent = mult() > 1 ? 'X' + mult() : ''; $('dia').textContent = diamond > 0 ? 'X2 ' + Math.ceil(diamond) : (G.evText || '');
  $('progf').style.width = Math.min(100, G.ps / W.T.len * 100) + '%';
}
const flagRow = (f, isNew) => `<div class="fl"><span class="sw" style="background:${FL[f].c};color:${FL[f].c}"></span><span><span style="color:${FL[f].c}">${"ASD"[f]} = ${FL[f].n}</span>${isNew ? '<span class="new">NEW</span>' : ''}<br>${f === 1 && W.level.flags.includes(2) ? 'EVERYTHING ELSE THE CLAW CAN LIFT' : FL[f].ex}</span></div>`;
function showOv(html){ ov.innerHTML = `<div class="card">${html}</div>`; ov.classList.remove('off'); }
const streetPicker = () => `<div class="lv">${LEVELS.map((L, i) => `<button data-lv="${i}">${i + 1}. ${L.name}</button>`).join('')}</div><div class="lv"><button data-explore style="${G.explore ? 'background:#1f6a3a;color:#fff' : ''}">EXPLORE MODE: ${G.explore ? 'ON' : 'OFF'} (X)</button></div><p class="dim" style="font-size:8px">EXPLORE: NO COMPLAINTS, NO CRASHES, FULL BATTERY. C (OR THE RIDE BUTTON) SWITCHES RIDE / SLOW / STOP. DOWN STOPS. DRAG THE SCREEN TO LOOK AROUND, R RESETS.</p>`;
export function overlay(){
  const st = G.st, li = W.li, {stats, report, hi, score} = G;
  if (st === 'title') showOv(`<h1>DEBRIS<br>DUSTER</h1><p class="dim">HURRICANE, HURRY UP!</p><p>HURRICANE ${STORM_NAME} HIT ${STORM_DATE}.<br>102 MPH GUST AT CITY HALL.</p><p>HOP ON YOUR E-BIKE. FLAG THE CURB PILES SO THE CLAW TRUCKS KNOW WHAT TO GRAB. DODGE EVERYTHING ELSE.</p><p class="blink">TAP TO START</p><p class="dim" style="margin-top:14px">OR PICK A STREET:</p>${streetPicker()}<p class="dim">HI ${hi}</p>`);
  else if (st === 'intro'){ const L = W.level, prev = li ? LEVELS[li - 1].flags : []; showOv(`<p class="dim">STREET ${li + 1} OF ${LEVELS.length}</p><h2>${L.name}</h2><p class="dim">${L.hood}</p><p>${L.lines.join('<br>')}</p>${L.flags.map(f => flagRow(f, li > 0 && !prev.includes(f))).join('')}<p style="color:#ffc21a">${L.learn}</p><p class="dim">ARROWS STEER. UP OR SPACE BOOSTS. WHEN A PILE GETS A WHITE MARKER, PRESS ITS KEY (A S D) OR TAP ITS BUTTON.</p><p class="blink">TAP TO RIDE</p>`); }
  else if (st === 'paused') showOv(`<h2>PAUSED</h2><p class="blink">TAP TO RESUME</p><p class="dim" style="margin-top:14px">JUMP TO A STREET:</p>${streetPicker()}`);
  else if (st === 'clear'){ const r = report; showOv(`<h2>STREET CLEARED!</h2><p>${W.level.name}</p><div class="stats"><span>RIGHT CALLS</span><span>${stats.ok}</span><span>WRONG FLAGS</span><span>${stats.bad}</span><span>MISSED PILES</span><span>${stats.miss}</span><span>BEST COMBO</span><span>${G.best}</span><span>BONUS</span><span>+${r.bonus}</span><span>ACCURACY</span><span>${r.acc}%</span></div><h1 class="${r.grade[0] === 'A' ? 'grn' : r.grade === 'F' ? 'red' : ''}" style="font-size:30px">${r.grade}</h1><p>SCORE ${score}</p><p class="blink">${li + 1 < LEVELS.length ? 'TAP FOR NEXT STREET' : 'TAP TO FINISH'}</p>`); }
  else if (st === 'over') showOv(`<h2 class="red">SHIFT OVER</h2><p>${report.why.join('<br>')}</p><p style="color:#ffc21a">SCORE ${score}</p><p class="dim">HI ${hi}</p><p class="blink">TAP TO TRY AGAIN</p>`);
  else if (st === 'win') showOv(`<h1>PENSACOLA<br>THANKS YOU</h1><p>ALL STREETS FLAGGED.<br>THE CLAW TRUCKS ARE ROLLING.</p><p style="color:#ffc21a">FINAL ${score}</p><p class="dim">HI ${hi}</p><p class="blink">TAP TO PLAY AGAIN</p>`);
  else ov.classList.add('off');
  hudEl.classList.toggle('on', st !== 'title');
}
