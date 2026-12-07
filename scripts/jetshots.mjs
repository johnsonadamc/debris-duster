// Screenshot every Blue Angels maneuver: node scripts/jetshots.mjs [level] [outdir]  (after a build)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const lv = +(process.argv[2] || 3), out = process.argv[3] || 'test-results/jets';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(lv => { const d = window.__dd; d.G.explore = true; d.startLevel(lv); }, lv);
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const n = await page.evaluate(() => 7);
for (let i = 0; i < n; i++){
  await page.evaluate(i => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.W.launchJets(i); }, i);
  for (const t of [1.2, 2.2, 3, 3.8, 4.6, 5.6]){
    await page.evaluate(t => { window.__dd.G.jetT = t; }, t);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/m${i}-${t}.png` });
  }
}
await browser.close();
