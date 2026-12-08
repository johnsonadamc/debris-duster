// Jackson St camera blocks (after a build): node scripts/camshots.mjs [outdir] [phone]
// Rides up to each plate camera, photographs it, throws the bag and photographs it covered; then the cleared card.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/cameras', phone = process.argv[3] === 'phone';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(phone ? { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1000, height: 700 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'JACKSON STREET'); d.ALL[i].trucks = []; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const cams = await page.evaluate(() => window.__dd.W.level.cams().map(c => [c.s, c.side]));
for (let i = 0; i < cams.length; i++){
  await page.evaluate(([s, sd]) => { const d = window.__dd; d.G.inv = 0; d.W.haz.length = 0; d.piles.forEach(p => { p.done = true; }); d.G.crawl = 2; d.G.pv = 0; d.G.px = sd * d.W.rh * .4; d.ps = s - 13; }, cams[i]);
  await page.waitForTimeout(600); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/cam${i}-a.png` });
  await page.evaluate(() => window.__dd.flagPress(2));
  await page.waitForFunction(i => window.__dd.W.level.cams()[i].done, i, { timeout: 30000 }); await page.waitForTimeout(150);
  await page.screenshot({ path: `${out}/cam${i}-b.png` }); console.log(`${out}/cam${i}`);
}
await page.evaluate(() => { const d = window.__dd; d.G.crawl = 0; d.G.stats.ok = 9; d.W.LG.visible = false; d.ps = d.W.T.len - 11; });
await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 60000 });
await page.screenshot({ path: `${out}/cleared.png` });
await browser.close();
