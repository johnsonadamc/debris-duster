// The new things on Pensacola Beach in the rider's view, after a build: golf carts, the loose umbrella, sand drifts,
// WAVE to the tourists and the lifeguards, pelicans, sandpipers, ghost crabs.
//   node scripts/beachshots.mjs [outdir] [names] [phone]
// names: comma list from SHOTS below (default all). The page runs on a fixed 1/60 s step and holds still for each
// picture, so each one is at the time it says after the rider starts from `s` at cruising speed. The rider rides
// straight in the right lane, never crashes (G.inv is held), and a WAVE shot presses D on its own schedule.
// Prints what each set piece was doing (level.probe()) and the triangles and draw calls on screen.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { useRealFont } from './realfont.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/beach';
const phone = process.argv[4] === 'phone';
// [name, start s, rider x, [seconds after the start to shoot], press D at these seconds, boost]
const SHOTS = [
  ['cart-ahead', 120, 2.4, [5.6, 7.0]],
  ['wave-house', 238, 2.5, [.8, 2.0, 3.2], [1.2]],
  ['cart-oncoming', 262, 2.5, [3.0, 3.9]],
  ['umbrella', 366, 1.2, [1.6, 2.4, 2.9]],
  ['cart-pullout', 432, 2.5, [1.6, 2.6]],
  ['cart-cross', 676, 2.5, [1.8, 2.6]],
  ['cart-drifter', 820, 2.5, [3.5, 5.5]],
  ['pelicans-across', 990, 2.5, [4.0, 5.2]],
  ['drift-wade', 1190, 2.5, [2.5, 3.2]],
  ['drift-boost', 1190, 2.5, [1.7, 2.3], [], true],
  ['pelicans-past', 1410, 2.5, [5.8, 7.2]],
  ['sandpipers', 2025, 2.5, [2.5, 4.5, 6.5]],
  ['crabs', 1620, 2.5, [2.0, 2.8, 3.4]],
  ['lifeguard', 1800, 2.5, [1.6, 3.2], [2.2]],
  ['crabs-dusk', 2980, 2.5, [1.8, 2.5]],
];
const want = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : SHOTS.map(s => s[0]);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(phone ? { viewport: { width: 390, height: 760 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await useRealFont(page);
await page.addInitScript(() => {
  let fake = 0; const raf0 = window.requestAnimationFrame.bind(window); window.__hold = false; window.__stopAt = null;
  window.requestAnimationFrame = cb => raf0(() => { const d = window.__dd;
    if (d && window.__stopAt != null && d.G.time >= window.__stopAt && !((d.G.time * 14 | 0) % 2)){   // on a frame where the bike shows (G.inv makes it blink)
      window.__hold = true; window.__stopAt = null; }
    if (window.__hold) return window.requestAnimationFrame(cb);
    if (d && d.st === 'play'){ d.G.inv = .9; if (window.__px != null){ d.G.px = window.__px; d.G.ph = 0; } }
    fake += 1000 / 60; cb(fake); });
});
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd; d.G.explore = false; window.__bi = d.ALL.findIndex(l => l.name === 'PENSACOLA BEACH'); d.ALL[window.__bi].events = []; d.startLevel(window.__bi); });
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 900000 });
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
await page.addStyleTag({ content: '#pad,.hint{display:none!important}' }).catch(() => {});
let fresh = false;
for (const [name, s, x, times, press = [], boost = false] of SHOTS){
  if (!want.includes(name)) continue;
  // a fresh street for each set piece, so earlier ones do not leave it half done
  if (fresh){ await page.evaluate(() => { window.__hold = false; const d = window.__dd; d.startLevel(window.__bi); });
    await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .6, null, { timeout: 900000 });
    await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 60000 }); }
  fresh = true;
  const t0 = await page.evaluate(([s, x, boost]) => { const d = window.__dd; d.piles.forEach(p => { if (p.s < s + 40) p.done = true; }); d.ps = s; d.G.px = x; window.__px = x; d.G.pv = 12; d.G.battery = 100; d.touch.boost = boost; d.snapCam(); return d.G.time; }, [s, x, boost]);
  const marks = [...times.map(t => ['shot', t]), ...press.map(t => ['press', t])].sort((a, b) => a[1] - b[1]);
  for (const [what, t] of marks){
    await page.evaluate(t => { window.__stopAt = t; window.__hold = false; }, t0 + t);
    for (let k = 0; k < 2000 && !(await page.evaluate(() => window.__hold)); k++){ await page.waitForTimeout(500); if (k % 20 === 19) console.log('  ..', await page.evaluate(() => [window.__dd.st, window.__dd.G.time, window.__stopAt])); }
    if (what === 'press'){ await page.evaluate(() => { window.__dd.G.cd = 0; window.__dd.flagPress(2); }); continue; }
    const file = `${out}/${name}-${t.toFixed(1)}s${phone ? '-phone' : ''}.png`;
    await page.evaluate(() => { const b = window.__dd.W.bike; if (b) b.visible = true; }); await page.waitForTimeout(150); await page.screenshot({ path: file });
    const info = await page.evaluate(() => { const d = window.__dd, r = d.info.render, p = d.W.level.probe(); return { tris: Math.round(r.triangles / 1000) + 'k', calls: r.calls, ps: Math.round(d.ps), pv: +d.G.pv.toFixed(1), score: d.G.score, near: { carts: p.carts.filter(c => Math.abs(c.s - d.ps) < 60), crabs: p.crabs.filter(c => Math.abs(c.s - d.ps) < 40), umb: p.wind.umbrellas.filter(u => Math.abs(u.s - d.ps) < 60) }, birds: p.birds, bike: d.W.bike.position.toArray().map(v => +v.toFixed(1)) }; });
    console.log(file, JSON.stringify(info));
  }
  await page.evaluate(() => { window.__dd.touch.boost = false; window.__px = null; });
}
await browser.close();
