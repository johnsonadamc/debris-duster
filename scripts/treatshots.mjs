// Close-up of every food and drink pickup: node scripts/treatshots.mjs [outdir]  (after a build)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/treats';
mkdirSync(out, { recursive: true });
const ROWS = [['ipa', 'ale', 'chips', 'taco'], ['peanuts', 'softserve', 'slush'], ['bushwacker', 'snapper', 'grouper', 'beer']];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
for (let i = 0; i < ROWS.length; i++){
  await page.evaluate(([i, row]) => {
    const d = window.__dd, L = d.LEVELS[i], S = 60; d.G.explore = true;
    L.treats = () => row.map((t, k) => [t, S, (k - (row.length - 1) / 2) * 1.5]); L.pups = ['battery']; L.haz = {pothole:1}; L.hg = [9000, 9001];
    d.startLevel(i);
    d.W.debugCam = cam => { const b = d.worldAt(S, 0, 1.05, cam.position.clone()); d.worldAt(S - 4.6, 0, 1.5, cam.position); cam.lookAt(b); };
  }, [i, ROWS[i]]);
  await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play');
  await page.evaluate(() => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.ps = 20; });
  for (const k of [0, 1, 2]){ await page.waitForTimeout(700); await page.screenshot({ path: `${out}/street${i + 1}-${k}.png` }); }
}
await browser.close();
