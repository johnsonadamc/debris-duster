// Score sharing: the SHARE and COPY buttons on the cleared / shift-over / win cards.
// SHARE hands a generated score-card picture to the phone's share sheet (Web Share API). Where that is missing
// or blocked (desktop browsers, sandboxed iframes such as the Claude artifact) the picture is shown on the card
// to save or screenshot. COPY puts one line of text plus the link on the clipboard, with the same kind of fallbacks.
// Everything up to navigator.share() is synchronous on purpose: Safari drops the tap's permission after an await.
import { W, G } from '../state.js';
import { STORM_NAME, fmtTime } from '../config.js';
import { LEVELS } from '../levels/index.js';
import { canvas } from '../render/renderer.js';
import { render, heroShot } from '../render/camera.js';

const NAME = 'Pensacola Pickup';
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/(\d)Th\b/, '$1th');
const num = n => Number(n).toLocaleString('en-US');
// Where the game lives. The build bakes in SITE_URL (see vite.config.js); otherwise use the page's own address,
// unless we are inside someone else's frame (the artifact), whose address is not a link people can open.
export function siteUrl(){
  if (__SITE__) return __SITE__;
  try { if (window.top === window && /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.host)) return location.origin + location.pathname; } catch (e) {}
  return '';
}
// The link in the copied or shared line. On the public site it ends in /share, which opens the same game (a rewrite in
// vercel.json) so the visitor count can tell people who came from a shared score. The picture keeps the plain address.
const shareUrl = () => __SITE__ ? __SITE__ + 'share' : siteUrl();
// What this screen is reporting, in one object: used by both the text and the picture.
export function result(){
  const st = G.st, run = G.run, all = st === 'win' && run.from === 0 && run.streets.length === LEVELS.length;
  const r = G.report || {};
  return {st, all, flagged:run.streets.reduce((n, s) => n + (s.ok || 0), 0), ok:G.stats.ok, score:G.score, street:title(W.level.name), grade:r.grade, acc:r.acc, combo:G.best, streets:run.streets, time:r.time, total:run.time};
}
// The line people post. Adam: keep it local and about the cleanup ("my e-bike ran out of tires" read as nonsense).
// No real business names. Each outcome has its own wording; the street's `brag` opens a cleared street.
const piles = n => n + (n === 1 ? ' debris pile' : ' debris piles');
export function shareText(){
  const r = result(), u = shareUrl(), storm = 'Hurricane ' + title(STORM_NAME), pts = num(r.score) + ' points'; let t;
  if (r.all) t = `Pensacola is picked up. I flagged the storm debris on ${r.streets.map(s => title(s.name)).join(', ').replace(/, ([^,]*)$/, ' and $1')} after ${storm} in ${fmtTime(r.total)}: ${pts} in ${NAME}. Beat that.`;
  else if (r.st === 'over') t = `${storm} won this round. I flagged ${piles(r.ok)} on ${r.street} in ${NAME} before my shift ended: ${pts}. Think you can clean up better?`;
  else if (r.st === 'win') t = `Shift done. ${pts} flagging storm debris after ${storm} in ${NAME}. Beat that.`;
  else t = `${W.level.brag || 'Street cleared.'} I flagged ${piles(r.ok)} on ${r.street} after ${storm} in ${fmtTime(r.time)}: ${pts}, grade ${r.grade} in ${NAME}. Can you beat it?`;
  return t + (u ? '\n' + u : '');
}

// ----- the score-card picture (1080 x 1080, a frame of the game on top, the numbers below) -----
const F = '"Press Start 2P", monospace', Y = '#ffc21a';
function fit(g, text, px, maxW){ do { g.font = px + 'px ' + F; } while (g.measureText(text).width > maxW && (px -= 2) > 10); return px; }
function line(g, text, x, y, px, color, maxW = 960, shadow){ fit(g, text, px, maxW); if (shadow){ g.fillStyle = shadow; g.fillText(text, x + 5, y + 5); } g.fillStyle = color; g.fillText(text, x, y); }
export function scoreCard(){
  if (G.st === 'win'){ const w = winnerCard(); if (w) return w; }
  const r = result(), S = 1080, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#0b0e1c'; g.fillRect(0, 0, S, S);
  // a fresh frame of the street behind the card (WebGL canvases can only be copied right after a render)
  const H = 600;
  try { const gone = W.gone; W.gone = 0; render(0); W.gone = gone; const k = Math.max(S / canvas.width, H / canvas.height), w = canvas.width * k, h = canvas.height * k; g.save(); g.beginPath(); g.rect(0, 0, S, H); g.clip(); g.drawImage(canvas, (S - w) / 2, (H - h) / 2, w, h); g.restore(); } catch (e) {}
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b0e1ce0'); gr.addColorStop(.38, '#0b0e1c30'); gr.addColorStop(.75, '#0b0e1c00'); gr.addColorStop(1, '#0b0e1cff'); g.fillStyle = gr; g.fillRect(0, 0, S, H);
  line(g, 'PENSACOLA PICKUP', S / 2, 92, 62, Y, 980, '#b34a00');
  line(g, `AFTER HURRICANE ${STORM_NAME}`, S / 2, 160, 22, '#f4efe0');
  // panel
  g.fillStyle = '#0c0f22'; g.fillRect(40, H - 40, S - 80, S - H); g.strokeStyle = Y; g.lineWidth = 8; g.strokeRect(40, H - 40, S - 80, S - H);
  const head = r.all ? `ALL ${LEVELS.length} STREETS CLEARED` : r.st === 'over' ? 'SHIFT OVER ON' : r.st === 'win' ? 'SHIFT FINISHED' : 'STREET CLEARED';
  line(g, head, S / 2, H + 26, 34, r.st === 'over' ? '#ff6060' : '#5be26a', 920);
  if (!r.all && r.st !== 'win') line(g, r.street.toUpperCase(), S / 2, H + 84, 30, '#f4efe0', 920);
  line(g, num(r.score), S / 2, H + 196, 120, '#fff', 900, '#b34a00');
  line(g, 'POINTS', S / 2, H + 284, 24, '#9fb0e8');
  let foot;
  if (r.all) foot = r.streets.map(s => s.grade).join('  ') + '   TIME ' + fmtTime(r.total);
  else if (r.st === 'clear') foot = `GRADE ${r.grade}   ${r.acc}% RIGHT   TIME ${fmtTime(r.time)}`;
  else foot = 'BEST COMBO ' + r.combo;
  line(g, foot, S / 2, H + 346, 28, Y, 920);
  const u = siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
  line(g, u ? 'PLAY FREE: ' + u.toUpperCase() : 'CAN YOU BEAT IT?', S / 2, H + 400, 22, '#f4efe0', 920);
  return c;
}
// ----- the winner picture (Adam: winners of the whole game get "an image of them at Ft Pickens in the sunset... with
// their scores"). The whole square is a fresh frame of the rider where the ride ended, fist up, the Blue Angels overhead
// (render/camera.js heroShot), with the title on the sky and the numbers on the dark at the bottom: every street's
// grade and time, the total time and the piles flagged. A run that started on a later street gets the same picture
// with only the streets it rode. Made once per run and kept (winPic), so SHARE sends the picture the card shows.
export function winnerCard(view){
  const r = result(), S = 1080, shot = heroShot(S, view); if (!shot) return null;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.drawImage(shot, 0, 0);
  let gr = g.createLinearGradient(0, 0, 0, 230); gr.addColorStop(0, '#0b0e1ce6'); gr.addColorStop(.6, '#0b0e1c66'); gr.addColorStop(1, '#0b0e1c00'); g.fillStyle = gr; g.fillRect(0, 0, S, 230);
  const B = 640; gr = g.createLinearGradient(0, B - 110, 0, B + 60); gr.addColorStop(0, '#0b0e1c00'); gr.addColorStop(1, '#0b0e1cf2'); g.fillStyle = gr; g.fillRect(0, B - 110, S, 170); g.fillStyle = '#0b0e1cf2'; g.fillRect(0, B + 60, S, S - B - 60);
  g.strokeStyle = Y; g.lineWidth = 10; g.strokeRect(5, 5, S - 10, S - 10);
  line(g, 'PENSACOLA PICKUP', S / 2, 78, 56, Y, 960, '#b34a00');
  line(g, `AFTER HURRICANE ${STORM_NAME}`, S / 2, 138, 21, '#f4efe0', 960);
  line(g, r.all ? `ALL ${LEVELS.length} STREETS CLEARED` : 'SHIFT FINISHED', S / 2, B + 22, 34, '#5be26a', 920, '#0b0e1c');
  line(g, num(r.score), S / 2, B + 112, 98, '#fff', 900, '#b34a00');
  line(g, 'POINTS', S / 2, B + 184, 20, '#9fb0e8');
  // one row per street: name on the left, grade in the middle, time on the right
  // (four streets since downtown joined: the rows close up a little so they still clear the total line)
  const rows = r.streets.slice(-LEVELS.length), gap = rows.length > 3 ? 31 : 36, y0 = B + 272 - (rows.length - 1) * gap / 2;
  rows.forEach((s, i) => { const y = y0 + i * gap; g.font = '22px ' + F;
    g.textAlign = 'left'; g.fillStyle = '#f4efe0'; g.fillText(s.name.toUpperCase(), 150, y);
    g.textAlign = 'center'; g.fillStyle = s.grade[0] === 'A' ? '#5be26a' : s.grade === 'F' ? '#ff6060' : Y; g.fillText(s.grade, 700, y);
    g.textAlign = 'right'; g.fillStyle = '#9fe8ff'; g.fillText(fmtTime(s.time), 930, y); });
  g.textAlign = 'center';
  line(g, `TOTAL TIME ${fmtTime(r.total)}   ${r.flagged} PILES FLAGGED`, S / 2, B + 356, 22, Y, 940);
  const u = siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
  line(g, u ? 'PLAY FREE: ' + u.toUpperCase() : 'CAN YOU BEAT IT?', S / 2, B + 404, 20, '#f4efe0', 920);
  return c;
}
// The winner picture as a JPEG address, made once per run. Empty for a run that used explore mode (it never counts) or if it fails.
export function winPic(){
  const run = G.run; if (G.st !== 'win' || G.explore || run.explored) return '';
  if (run.pic == null){ try { const c = winnerCard(); run.pic = c ? c.toDataURL('image/jpeg', .9) : ''; } catch (e) { run.pic = ''; } }
  return run.pic;
}
function toBlob(dataUrl){ const [h, b] = dataUrl.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], {type:h.match(/:(.*?);/)[1]}); }

// ----- the buttons -----
export const shareRow = () => G.explore || G.run.explored ? '<p class="dim">EXPLORE MODE: SCORE NOT COUNTED</p>' : `<div class="sh"><button class="mb" data-share>SHARE</button><button class="mb" data-copy>COPY</button></div><div class="shout" data-keep></div>`;
const out = () => document.querySelector('#ov .shout');
function say(html){ const o = out(); if (o) o.innerHTML = html; }
// Fallback when there is no share sheet: put the picture on the card.
function showPicture(url){ if (document.querySelector('#ov .winpic')){ say('<p class="dim">HOLD THE PICTURE ABOVE TO SAVE IT</p>'); return; }   // the win card already shows it
  say(`<img class="shot" src="${url}" alt="Score card"><a class="mb" download="pensacola-pickup-score.jpg" href="${url}">SAVE PICTURE</a><p class="dim">OR HOLD THE PICTURE TO SAVE IT</p>`); }
export async function doShare(){
  const text = shareText(); let url;
  try { url = winPic() || scoreCard().toDataURL('image/jpeg', .9); } catch (e) {}
  try {
    const file = url && new File([toBlob(url)], 'pensacola-pickup-score.jpg', {type:'image/jpeg'});
    if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text}); return 'shared'; }
    if (navigator.share){ await navigator.share({text}); return 'shared'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  if (url){ showPicture(url); return 'picture'; }
  return doCopy();
}
export async function doCopy(){
  const text = shareText();
  try { await navigator.clipboard.writeText(text); say('<p class="grn">COPIED!</p>'); return 'copied'; } catch (e) {}
  // older browsers and frames without clipboard permission
  const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = true; ta.className = 'shtext'; ta.rows = 4;
  say('<p class="dim">SELECT AND COPY:</p>'); const o = out(); if (!o) return 'none'; o.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  if (ok){ say('<p class="grn">COPIED!</p>'); return 'copied'; }
  return 'text';
}
