// Sound: WebAudio synth, no files. au() must run inside a user gesture to unlock audio.
let ac = null, muted = false;
try { muted = localStorage.getItem('dd_mute') === '1'; } catch (e) {}
let music = true;
try { music = localStorage.getItem('dd_music') !== '0'; } catch (e) {}
export const isMuted = () => muted;
export const musicOn = () => music;
export const ctx = () => ac;
export function setMuted(m, persist){ muted = m; if (persist){ try { localStorage.setItem('dd_mute', muted ? '1' : '0'); } catch (_) {} } }
// The sound button steps through: everything (SND) > effects only, no music (SFX) > silent (MUTE).
export const soundLabel = () => muted ? 'MUTE' : music ? 'SND' : 'SFX';
export function cycleSound(persist){ if (muted){ muted = false; music = true; } else if (music) music = false; else muted = true;
  if (persist){ try { localStorage.setItem('dd_mute', muted ? '1' : '0'); localStorage.setItem('dd_music', music ? '1' : '0'); } catch (_) {} } }
// Phones only unlock sound on the END of a tap (touchend / pointerup / click), not on pointerdown, which is what the
// game's buttons act on. So the first tap or key anywhere, even on a locked street, also unlocks it from here.
if (typeof window !== 'undefined'){
  const evs = ['pointerup', 'touchend', 'click', 'keydown'];
  const unlock = () => { au(); if (ac && ac.state === 'running') evs.forEach(e => window.removeEventListener(e, unlock, true)); };
  evs.forEach(e => window.addEventListener(e, unlock, true));
}
export function au(){ if (!ac){ try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); }
export function tone(f, d, type = 'square', f2 = 0, vol = .05, delay = 0){ if (!ac || muted) return; const t = ac.currentTime + delay, o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + d + .03); }
export function noise(d, vol = .12, f = 800){ if (!ac || muted) return; const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * d | 0, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = b; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(120, t + d); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl).connect(gn).connect(ac.destination); s.start(t); }
// A jet going over (the Blue Angels; Adam: "more of a roar, almost like consistent, like a small static thing. Keep the
// volume low... a jet roar just for a second or two"): deep brown-noise rumble under a low-pass that swells in and dies
// away, the filter opening a little as it passes, with a faint hiss on top for the engines' tear.
export function roar(d = 2, vol = .07){
  if (!ac || muted) return; const t = ac.currentTime, n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
  let w = 0; for (let i = 0; i < n; i++){ w = (w + .02 * (Math.random() * 2 - 1)) / 1.02; a[i] = w * 3.5; }
  const env = (g, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .38); g.gain.setValueAtTime(v, t + d * .52); g.gain.exponentialRampToValueAtTime(.0001, t + d); };
  const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = b; lp.type = 'lowpass'; lp.Q.value = .6;
  lp.frequency.setValueAtTime(320, t); lp.frequency.linearRampToValueAtTime(620, t + d * .45); lp.frequency.exponentialRampToValueAtTime(240, t + d); env(gn, vol);
  s.connect(lp).connect(gn).connect(ac.destination); s.start(t);
  const hb = ac.createBuffer(1, n, ac.sampleRate), h = hb.getChannelData(0); for (let i = 0; i < n; i++) h[i] = Math.random() * 2 - 1;
  const hs = ac.createBufferSource(), bp = ac.createBiquadFilter(), hg = ac.createGain(); hs.buffer = hb; bp.type = 'bandpass'; bp.frequency.setValueAtTime(1400, t); bp.frequency.exponentialRampToValueAtTime(700, t + d); bp.Q.value = .8; env(hg, vol * .16);
  hs.connect(bp).connect(hg).connect(ac.destination); hs.start(t);
}
export const jingle = (ns, step = .11) => ns.forEach((n, i) => n && tone(n, step * .9, 'square', 0, .045, i * step));
// The finale's fanfare (game/finale.js): a short brass-style call, a lower voice under it, and a held chord.
export function fanfare(){
  const call = [[523, .13], [523, .13], [523, .13], [659, .4], [587, .13], [659, .13], [784, .55], [659, .13], [784, .13], [1047, 1.1]]; let t = 0;
  for (const [f, d] of call){ tone(f, d * .95, 'square', 0, .05, t); tone(f / 2, d * .95, 'triangle', 0, .06, t); t += d; }
  for (const f of [523, 659, 784]) tone(f, 1.1, 'triangle', 0, .035, t - 1.1);
}
// The hoodie singer's tune (played by distance in game/update.js).
export const MEL = [392, 440, 523, 440, 392, 0, 330, 392, 440, 392, 330, 0, 294, 330, 392, 330, 294, 0, 262, 0];
