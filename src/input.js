// Keyboard, on-screen buttons and overlay taps.
// Keys: arrows steer, Up/Space boost, Down brake, A S D (or 1-3) flags, P/Esc pause, M sound (all > no music > mute), X explore mode, Enter continue.
import { W, G, keys, touch } from './state.js';
import { au, cycleSound, soundLabel } from './audio.js';
import { ov, flagBtns, overlay, hud, crawlBtn, showClue } from './ui/hud.js';
import { initClue } from './ui/clue.js';
import { throwFlag, advance, setSt, startGame } from './game/flow.js';
import { doShare, doCopy } from './ui/share.js';

const $ = id => document.getElementById(id);
export function flagPress(f){ au(); if (G.st === 'play') throwFlag(f); else advance(); }
export function cycleCrawl(){ if (!G.explore) return; G.crawl = (G.crawl + 1) % 3; hud(); }
export function resetLook(){ Object.assign(G.look, {yaw:0, pitch:0, dist:5.4}); }
// Explore mode is chosen on the title screen only (Adam: nobody may tour most of a street and then switch scoring on for the end).
// A run is one or the other from its first street to its last.
export function toggleExplore(){ if (G.st !== 'title') return; G.explore = !G.explore; G.crawl = 0; resetLook(); try { localStorage.setItem('dd3_explore', G.explore ? '1' : '0'); } catch (e) {} if (G.st !== 'play' && G.st !== 'intro') overlay(); hud(); }
export function togglePause(){ if (G.st === 'play'){ for (const k in keys) keys[k] = false; touch.left = touch.right = touch.boost = false; setSt('paused'); } else if (G.st === 'paused'){ G.stTime = 1; advance(); } }
const KF = {a:0, s:1, d:2, '1':0, '2':1, '3':2};

export function initInput(){
  flagBtns.forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); flagPress(+b.dataset.f); }));
  for (const id of ['left', 'right', 'boost']){
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); au(); if (G.st !== 'play' && G.st !== 'title'){ advance(); return; } touch[id] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    const off = () => { touch[id] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
  // overlay: street-picker buttons jump to a level, anywhere else advances
  ov.addEventListener('pointerdown', e => { if (e.target.closest('.sh,[data-keep]')) return;   // share buttons act on click (the share sheet needs a real click)
    e.preventDefault(); au(); if (e.target.closest('[data-clue]')){ showClue(); return; } if (e.target.closest('[data-explore]')){ toggleExplore(); return; } const b = e.target.closest('[data-lv]'); if (b && 'locked' in b.dataset) return;   // locked street: finish the one before it first
    if (b){ startGame(+b.dataset.lv); return; } advance(); });
  initClue(ov, overlay);
  ov.addEventListener('click', e => { if (e.target.closest('[data-share]')) doShare(); else if (e.target.closest('[data-copy]')) doCopy(); });
  crawlBtn.addEventListener('pointerdown', e => { e.preventDefault(); au(); if (G.st === 'play') cycleCrawl(); else advance(); });
  // explore mode: drag the game screen to look around, wheel to zoom, double-tap to reset
  const scr = $('screen'); let drag = null, lastTap = 0;
  scr.addEventListener('pointerdown', e => { if (G.st !== 'play' || !G.explore || e.target.closest('button')) return; drag = {x:e.clientX, y:e.clientY, id:e.pointerId}; G.look.drag = true; try { scr.setPointerCapture(e.pointerId); } catch (_) {} const now = performance.now(); if (now - lastTap < 300) resetLook(); lastTap = now; });
  scr.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const L = G.look, h = scr.clientHeight || 400;
    L.yaw += (e.clientX - drag.x) / h * 3; L.pitch = Math.max(-.35, Math.min(1.2, L.pitch + (e.clientY - drag.y) / h * 1.5)); drag.x = e.clientX; drag.y = e.clientY; });
  const endDrag = () => { drag = null; G.look.drag = false; };
  scr.addEventListener('pointerup', endDrag); scr.addEventListener('pointercancel', endDrag);
  scr.addEventListener('wheel', e => { if (G.st !== 'play' || !G.explore) return; e.preventDefault(); G.look.dist = Math.max(2.5, Math.min(16, G.look.dist * (e.deltaY > 0 ? 1.12 : .89))); }, {passive:false});
  const sndB = $('snd'), setSnd = () => { sndB.textContent = soundLabel(); };
  setSnd();
  sndB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); au(); cycleSound(true); setSnd(); });
  $('pau').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); togglePause(); });
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k in KF){ if (!e.repeat) flagPress(KF[k]); e.preventDefault(); return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)){ keys[k] = true; e.preventDefault(); return; }
    if (k === 'p' || k === 'Escape'){ togglePause(); return; }
    if (k === 'x'){ toggleExplore(); return; }
    if (k === 'c'){ cycleCrawl(); return; }
    if (k === 'r'){ resetLook(); return; }
    if (k === 'q' || k === 'e'){ keys[k] = true; return; }
    if (k === 'm'){ cycleSound(false); setSnd(); return; }
    if (k === ' '){ e.preventDefault(); if (G.st === 'play') keys.Space = true; else advance(); return; }
    if (k === 'Enter'){ e.preventDefault(); if (G.st !== 'play') advance(); }
  });
  addEventListener('keyup', e => { keys[e.key] = false; keys[e.key.toLowerCase()] = false; if (e.key === ' ') keys.Space = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.st === 'play') togglePause(); });
}
