// The top bar in the three page layouts, with the game's real font (after a build):
//   node scripts/hudshots.mjs [outdir]
// Shots: 12th Ave in a scored run, the same with a combo, a low battery and complaints, then with the widest numbers
// the row can hold (EMPTY, a 12 minute clock, a 7 digit score), Scenic Hwy in explore mode, and Jackson St on the
// camera blocks, each on a phone browser, the home-screen app and a desktop window.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { useRealFont } from './realfont.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/hud';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const LAYOUTS = { phone: { width: 390, height: 763, touch: true }, small: { width: 360, height: 640, touch: true }, app: { width: 390, height: 844, touch: true, app: true }, desktop: { width: 1100, height: 700 } };
for (const [name, L] of Object.entries(LAYOUTS)){
  if (process.argv[3] && !process.argv[3].split(',').includes(name)) continue;
  const ctx = await browser.newContext({ viewport: { width: L.width, height: L.height }, hasTouch: !!L.touch, isMobile: !!L.touch, deviceScaleFactor: +(process.env.DSF || 2) });
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('PAGE ERROR', e.message)); await useRealFont(page);
  await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
  await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
  if (L.app) await page.evaluate(() => document.documentElement.classList.add('installed'));
  const start = async (street, explore) => {
    await page.evaluate(([street, explore]) => { const d = window.__dd; d.G.explore = explore; d.startLevel(d.ALL.findIndex(l => l.name === street)); }, [street, explore]);
    await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.evaluate(() => window.__dd.advance()); await page.waitForFunction(() => window.__dd.st === 'play');
    await page.evaluate(() => { const d = window.__dd; d.G.inv = 0; d.ps = 60; }); await page.waitForTimeout(900);
  };
  const shot = async tag => { const f = `${out}/${name}-${tag}.png`; await page.screenshot({ path: f }); const top = await page.evaluate(() => { const h = document.getElementById('hud'), kids = [...h.querySelectorAll('*')].filter(e => e.getClientRects().length && e.id !== 'prog' && e.id !== 'progf'); return Math.round(Math.max(...kids.map(e => e.getBoundingClientRect().bottom)) - h.getBoundingClientRect().top); }); const slack = await page.evaluate(() => Math.round(document.getElementById('hsp').getBoundingClientRect().width)); console.log(f, 'top bar height', top, 'px, spare width in the row', slack, 'px'); };
  await start('12TH AVENUE', false); await page.evaluate(() => { window.__dd.G.score = 200; window.__dd.G.lt = 11; }); await shot('1-play');
  await page.evaluate(() => { const G = window.__dd.G; G.score = 123450; G.lt = 187; G.combo = 12; G.comp = 7; G.tires = 1; G.battery = 18; G.diamond = 9; }); await page.waitForTimeout(200); await shot('2-busy');
  await page.evaluate(() => { const G = window.__dd.G; G.score = 1234560; G.lt = 754; G.battery = 0; G.combo = 0; G.diamond = 0; }); await page.waitForTimeout(200); await shot('5-widest');
  await start('SCENIC HIGHWAY', true); await shot('3-explore');
  await start('JACKSON STREET', false); await page.evaluate(() => { const d = window.__dd; d.ps = d.W.level.cams()[0].s - 30; }); await page.waitForTimeout(900); await shot('4-jackson');
  await ctx.close();
}
await browser.close();
