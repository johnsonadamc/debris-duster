// The bonus street's clue (after a build): node scripts/clueshots.mjs [outdir]
// Phone-sized pictures of the title button, the clue card, a wrong answer, the unlock, and the clue on the win card.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/clue';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => localStorage.removeItem('dd3_bonus'));
const shot = async n => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${n}.png` }); console.log(`${out}/${n}.png`); };
await shot('1-title');
await page.dispatchEvent('#ov [data-clue]', 'pointerdown'); await page.waitForSelector('#clueIn'); await shot('2-clue');
await page.fill('#clueIn', 'De Soto'); await page.keyboard.press('Enter'); await shot('3-wrong');
await page.fill('#clueIn', 'Jackson'); await page.keyboard.press('Enter'); await shot('4-unlocked');
// the win card of a run, with the clue still unanswered
await page.evaluate(() => { const d = window.__dd; localStorage.removeItem('dd3_bonus'); d.G.bonus = false; d.G.explore = false; d.G.run = {from:0, streets:[], time:0}; d.startLevel(d.LEVELS.length - 1); });
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.evaluate(() => { const d = window.__dd; d.W.level.events = []; d.G.inv = 99; d.piles.forEach(p => { p.done = true; }); d.G.stats.ok = 9; d.ps = d.W.T.len - 11; });
await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 90000 });
await page.evaluate(() => { const d = window.__dd; d.advance(); d.G.stTime = 2; d.advance(); });
await page.waitForFunction(() => window.__dd.st === 'win', null, { timeout: 90000 }); await page.waitForTimeout(1500);
await page.evaluate(() => { const c = document.getElementById('clue'); if (c) c.scrollIntoView({ block: 'center' }); }); await shot('5-win-card');
await browser.close();
