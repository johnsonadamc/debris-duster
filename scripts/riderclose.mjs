// Close-ups of the rider and e-bike from four sides: node scripts/riderclose.mjs [outdir]  (after a build)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/rider';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd; d.G.explore = true; d.startLevel(0); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
// [name, meters to the right, up, behind] of the camera relative to the rider
for (const [name, x, y, z] of [['behind', .5, 1.5, 2.6], ['side', 2.8, 1.1, -.2], ['front', -1.2, 1.3, -2.6], ['rear-left', -1.6, 1.2, 1.9]]){
  await page.evaluate(([x, y, z]) => { const d = window.__dd; d.G.crawl = 1; d.ps = 250; d.G.px = 1.5;
    d.W.debugCam = cam => { const s = d.G.ps, px = d.G.px, b = d.worldAt(s, px, .85, cam.position.clone()); d.worldAt(s - z, px + x, y, cam.position); cam.lookAt(b); }; }, [x, y, z]);
  await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}.png` }); console.log(`${out}/${name}.png`);
}
await browser.close();
