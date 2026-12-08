// Jackson St's fade-out ending (after a build): node scripts/fadeshots.mjs [outdir] [phone]
// Puts the rider at steps through the last stretch and photographs the picture losing its pixels, the black beat at
// the end and the cleared card; prints how much is gone and the music's and the static's level at each step.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { useRealFont } from './realfont.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/fade', phone = process.argv[3] === 'phone';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 763 } : { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: phone, isMobile: phone });
const page = await ctx.newPage(); page.on('pageerror', e => console.log('PAGE ERROR', e.message)); await useRealFont(page);
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.mouse.click(5, 5).catch(() => {});
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'JACKSON STREET'); d.ALL[i].trucks = []; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.evaluate(() => window.__dd.advance()); await page.waitForFunction(() => window.__dd.st === 'play');
const f = await page.evaluate(() => { const d = window.__dd; d.G.px = d.W.rh / 2; d.piles.forEach(p => { if (p.s < d.W.level.fade().s0) p.done = true; }); return d.W.level.fade(); });
const clip = phone ? undefined : { x: 0, y: 0, width: 1000, height: 490 };
for (const p of [-.12, .15, .35, .55, .75, .92]){
  await page.evaluate(([p, f]) => { const d = window.__dd; d.G.pv = 0; d.G.crawl = 2; d.ps = f.s0 + p * (f.s1 - f.s0); }, [p, f]);
  await page.waitForTimeout(400); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(500);
  const info = await page.evaluate(() => { const d = window.__dd, m = d.music.debug(); return { gone: +d.W.gone.toFixed(2), music: m ? +m.level.toFixed(2) : null, hiss: +d.W.level.fade().vol.toFixed(3), hud: getComputedStyle(document.getElementById('hud')).opacity, st: d.st, tires: d.G.tires }; });
  const name = `${out}/${p < 0 ? '0-before' : 'gone-' + String(Math.round(p * 100)).padStart(2, '0')}.png`; await page.screenshot({ path: name, clip }); console.log(name, JSON.stringify(info));
}
await page.evaluate(f => { window.__dd.ps = f.s1 + 1; }, f); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/black.png`, clip });
// on black: the static swells, cuts, then quiet. Sample its level until the card comes.
const swell = []; for (let i = 0; i < 60; i++){ const v = await page.evaluate(() => { const d = window.__dd, f = d.W.level.fade(); return d.st === 'play' ? [+f.hold.toFixed(2), +f.vol.toFixed(3)] : null; }); if (!v) break; swell.push(v.join(':')); await page.waitForTimeout(120); }
console.log(`${out}/black.png`, 'static on black (seconds:level)', swell.join(' '));
await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1.2, null, { timeout: 90000 });
await page.screenshot({ path: `${out}/card.png` }); console.log(`${out}/card.png`, JSON.stringify(await page.evaluate(() => { const d = window.__dd; const m = d.music.debug(); return { st: d.st, ps: Math.round(d.ps), len: Math.round(d.W.T.len), gone: d.W.gone, music: m ? m.level : null }; })));
await page.evaluate(() => window.__dd.advance()); await page.waitForTimeout(600);
console.log('after the card:', JSON.stringify(await page.evaluate(() => ({ st: window.__dd.st, gone: window.__dd.W.gone, hud: document.getElementById('screen').style.getPropertyValue('--gone') }))));
await browser.close();
