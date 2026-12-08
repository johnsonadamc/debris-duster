// Rider's-view screenshots on Jackson St by Street View stop number (after a build):
//   node scripts/jacksonshots.mjs [outdir] [stop,stop,...]      e.g. 9.5,96.5,99
// Stop N is photo N of Adam's drive (jackson_st_streetview zips); the rider is put 12 m before it, in the right lane.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/jackson';
const stops = (process.argv[3] || '1.5,6,9.5,11.5,16.5,20,27.5,33,45,63,93.5,95,96.6,98.5,99.4,100.5,103,106,108.6,110.5').split(',').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'JACKSON STREET'); d.G.explore = true; d.ALL[i].trucks = []; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
await page.addStyleTag({ content: '#ui,#pad,.hint,#touch{display:none!important}' }).catch(() => {});
for (const k of stops){
  await page.evaluate(k => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.G.px = d.W.rh / 2; d.ps = d.W.sv.sAt(k) - 12; }, k);
  await page.waitForTimeout(500); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(800);
  const info = await page.evaluate(() => { const r = window.__dd.info; return r ? `${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls` : ''; });
  const name = `${out}/stop${String(k).padStart(5, '0')}.png`; await page.screenshot({ path: name, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(name, info);
}
await browser.close();
