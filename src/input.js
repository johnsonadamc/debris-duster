// Keyboard, on-screen buttons and overlay taps.
// Keys: arrows steer, Up/Space boost, Down brake, A S D F (or 1-4) flags, P/Esc pause, M mute, X explore mode, Enter continue.
import { W, G, keys, touch } from './state.js';
import { au, isMuted, setMuted } from './audio.js';
import { ov, flagBtns, overlay, hud } from './ui/hud.js';
import { throwFlag, advance, setSt, startLevel } from './game/flow.js';

const $ = id => document.getElementById(id);
export function flagPress(f){ au(); if (G.st === 'play') throwFlag(f); else advance(); }
export function toggleExplore(){ G.explore = !G.explore; try { localStorage.setItem('dd3_explore', G.explore ? '1' : '0'); } catch (e) {} if (G.st === 'title' || G.st === 'paused') overlay(); hud(); }
export function togglePause(){ if (G.st === 'play'){ for (const k in keys) keys[k] = false; touch.left = touch.right = touch.boost = false; setSt('paused'); } else if (G.st === 'paused'){ G.stTime = 1; advance(); } }
const KF = {a:0, s:1, d:2, f:3, '1':0, '2':1, '3':2, '4':3};

export function initInput(){
  flagBtns.forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); flagPress(+b.dataset.f); }));
  for (const id of ['left', 'right', 'boost']){
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); au(); if (G.st !== 'play' && G.st !== 'title'){ advance(); return; } touch[id] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    const off = () => { touch[id] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
  // overlay: street-picker buttons jump to a level, anywhere else advances
  ov.addEventListener('pointerdown', e => { e.preventDefault(); au(); if (e.target.closest('[data-explore]')){ toggleExplore(); return; } const b = e.target.closest('[data-lv]'); if (b){ G.score = 0; G.tires = 3; G.best = 0; startLevel(+b.dataset.lv); return; } advance(); });
  const sndB = $('snd'), setSnd = () => { sndB.textContent = isMuted() ? 'MUTE' : 'SND'; };
  setSnd();
  sndB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); au(); setMuted(!isMuted(), true); setSnd(); });
  $('pau').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); togglePause(); });
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k in KF){ if (!e.repeat) flagPress(KF[k]); e.preventDefault(); return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)){ keys[k] = true; e.preventDefault(); return; }
    if (k === 'p' || k === 'Escape'){ togglePause(); return; }
    if (k === 'x'){ toggleExplore(); return; }
    if (k === 'm'){ setMuted(!isMuted(), false); setSnd(); return; }
    if (k === ' '){ e.preventDefault(); if (G.st === 'play') keys.Space = true; else advance(); return; }
    if (k === 'Enter'){ e.preventDefault(); if (G.st !== 'play') advance(); }
  });
  addEventListener('keyup', e => { keys[e.key] = false; if (e.key === ' ') keys.Space = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.st === 'play') togglePause(); });
}
