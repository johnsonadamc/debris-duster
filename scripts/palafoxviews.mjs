// Free camera views on Palafox (after a build), each "name:camStop,camX,camY,lookStop,lookX,lookY,riderStop[,fov]":
//   node scripts/palafoxviews.mjs <outdir> "mon:11.2,3,1.7,11.2,-16.5,6,7" "lift:7.5,2,1.7,11.5,-8,10,10.5,60"
// The rider is parked at riderStop (the crane's lift follows the rider's place on the street), the camera is put at
// (camStop, camX, camY) and aimed at (lookStop, lookX, lookY); x is meters across the street (+ right), y above the road.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/palafox-views';
const views = process.argv.slice(3).map(v => { const [name, rest] = v.split(':'); return [name, rest.split(',').map(Number)]; });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'PALAFOX STREET'); d.G.explore = true; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5, null, { timeout: 120000 }); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
await page.addStyleTag({ content: '#ui,#pad,.hint,#touch,#hud{display:none!important}' }).catch(() => {});
for (const [name, [ck, cx, cy, lk, lx, ly, rk, fov]] of views){
  await page.evaluate(([ck, cx, cy, lk, lx, ly, rk, fov]) => { const d = window.__dd, S = d.W.sv.sAt; d.G.crawl = 2; d.G.pv = 0; d.G.px = 1.5; d.ps = S(rk);
    d.W.debugCam = cam => { d.worldAt(S(ck), cx, cy, cam.position); const t = d.worldAt(S(lk), lx, ly, cam.position.clone()); cam.lookAt(t); cam.fov = fov || 54; cam.updateProjectionMatrix(); }; }, [ck, cx, cy, lk, lx, ly, rk, fov]);
  await page.waitForTimeout(1300);
  const info = await page.evaluate(() => { const d = window.__dd, c = d.W.level.crane && d.W.level.crane(); return c ? JSON.stringify(c) : ''; });
  const file = `${out}/${name}.png`; await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(file, info);
}
await browser.close();
