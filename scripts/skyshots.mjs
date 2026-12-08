// Looks at the sky: node scripts/skyshots.mjs [outdir] [level] [s,s,s] (after a build)
// At each stop takes four views from the saddle's height, tipped up a little: ahead, right, behind, left.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/sky', lv = +(process.argv[3] || 0), stops = (process.argv[4] || '300').split(',').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message)); page.on('console', m => { if (m.type() === 'error' || /WebGL|shader/i.test(m.text())) console.log('CONSOLE', m.text().slice(0, 600)); });
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(i => { const d = window.__dd; d.G.explore = true; d.LEVELS[i].events = []; d.startLevel(i); }, lv);
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
for (const s of stops) for (const [k, name] of [[0, 'ahead'], [1, 'right'], [2, 'behind'], [3, 'left']]){
  await page.evaluate(([s, k, up]) => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.ps = s;
    d.W.debugCam = cam => { const p = d.worldAt(s, 0, 2.4, cam.position), a = d.worldAt(s + 10, 0, 2.4, cam.position.clone()).sub(p).normalize(); const yaw = Math.atan2(a.x, a.z) - k * Math.PI / 2; cam.lookAt(p.x + Math.sin(yaw) * 10, p.y + up, p.z + Math.cos(yaw) * 10); }; }, [s, k, +(process.env.UP || 2.2)]);
  await page.waitForTimeout(700);
  await page.locator('#c').screenshot({ path: `${out}/street${lv + 1}-${String(Math.round(s)).padStart(4, '0')}-${k}${name}.png` });
}
await browser.close();
