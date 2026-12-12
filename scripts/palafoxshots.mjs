// Rider's-view screenshots on Palafox (the downtown street) by Street View stop number (after a build):
//   node scripts/palafoxshots.mjs [outdir] [stop,stop,...] [x]      e.g. 9.5,16,22   (x: the rider's place across, default 1.5)
// Stop N is photo N of Adam's drive (palafox_bayfront_17th_streetview zips); the rider is put 12 m before it.
// A stop written like 11c is the same place 30 m back with the camera held there (to watch the crane lift).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/palafox';
const stops = (process.argv[3] || '0,3,6,8.5,10,11.5,13,15,16.5,18,20,22,24,26,28,30,32,34,36,37.5').split(',');
const px = +(process.argv[4] || 1.5);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'PALAFOX STREET'); d.G.explore = true; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5, null, { timeout: 120000 }); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
await page.addStyleTag({ content: '#ui,#pad,.hint,#touch{display:none!important}' }).catch(() => {});
for (const st of stops){
  const k = parseFloat(st);
  await page.evaluate(([k, px]) => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.G.px = px; d.ps = d.W.sv.sAt(k) - 12; }, [k, px]);
  await page.waitForTimeout(500); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(900);
  const info = await page.evaluate(() => { const r = window.__dd.info; return r ? `${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls` : ''; });
  const name = `${out}/stop${String(st).padStart(5, '0')}.png`; await page.screenshot({ path: name, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(name, info);
}
await browser.close();
