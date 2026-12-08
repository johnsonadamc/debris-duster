// Shots of the finale and the winner picture: node scripts/finaleshots.mjs [outdir] [phone]
// Jumps to the end of the last street with a made-up three-street run, lets the street clear, then photographs the
// finale at a few moments, the win card, and saves the winner picture itself (winner-card.jpg). Needs a build in dist/.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/finale', phone = process.argv[3] === 'phone', tag = phone ? 'phone-' : '';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1100, height: 760 }, deviceScaleFactor: 2, hasTouch: phone });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 60000 });
const wait = (f, a) => page.waitForFunction(f, a, { timeout: 180000, polling: 100 });
await page.evaluate(() => { const d = window.__dd; d.G.explore = false; d.LEVELS[d.LEVELS.length - 1].events = []; d.startLevel(d.LEVELS.length - 1); d.G.score = 41250;   // no rain squall: jumping to the end would freeze it over the finale
  d.G.best = 14;
  d.G.run = { from: 0, explored: false, time: 163 + 248, streets: [{ name: '12TH AVENUE', grade: 'A', acc: 92, time: 163, ok: 31 }, { name: 'SCENIC HWY', grade: 'B', acc: 84, time: 248, ok: 38 }] }; });
await wait(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5);
await page.keyboard.press('Enter');
await page.evaluate(() => { const d = window.__dd; d.G.inv = 99; d.piles.forEach(p => { p.done = true; }); d.G.stats.ok = 42; d.G.stats.miss = 2; d.G.lt = 236; d.ps = d.W.T.len - 75; });   // ride the last stretch, so the sun has settled ahead
await wait(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 2);
await page.screenshot({ path: `${out}/${tag}0-cleared.png` });
await page.evaluate(() => window.__dd.advance());
for (const t of [1.6, 3.4, 5.2, 6.4, 8.2, 10.4]){
  await wait(t => window.__dd.st !== 'finale' || window.__dd.G.stTime >= t, t);
  await page.screenshot({ path: `${out}/${tag}finale-${String(t).replace('.', '_')}s.png` });
}
await wait(() => window.__dd.st === 'win' && window.__dd.G.stTime > 1);
await page.screenshot({ path: `${out}/${tag}win-card.png` });
const pic = await page.evaluate(() => window.__dd.G.run.pic || '');
if (pic) writeFileSync(`${out}/${tag}winner-card.jpg`, Buffer.from(pic.split(',')[1], 'base64'));
console.log(pic ? `winner picture ${Math.round(pic.length * .75 / 1024)} KB` : 'NO winner picture', await page.evaluate(() => window.__dd.share.shareText()));
await browser.close();
