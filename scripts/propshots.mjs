// Rider's-view shots of the vehicles and road crews on each street (after a build):
//   node scripts/propshots.mjs [outdir] [levels]
// Stops a little short of every bucket truck, tree crew, flagger and loading debris truck, plus any extra
// stops in STOPS (lots full of parked cars). BACK=7 stops 7 m short instead of 13. Prints triangles and draw calls per frame like rideshots.mjs.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/props';
const levels = (process.argv[3] || '0,1,2').split(',').map(Number);
const STOPS = (process.env.STOPS || '').split(';').map(l => l.split(',').filter(Boolean).map(Number));   // STOPS="s,s;s,s;s" per level
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
for (const i of levels){
  await page.evaluate(([i, clear]) => { const d = window.__dd; d.G.explore = true; if (clear) d.LEVELS[i].events = []; d.startLevel(i); }, [i, !!process.env.CLEAR]);
  await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play');
  const list = (await page.evaluate(() => window.__dd.W.haz.filter(h => ['truck', 'crew', 'flagger', 'grapple'].includes(h.t)).map(h => [h.t, h.s, h.x]))).map(([t, s, x]) => [t, s - (t === 'grapple' ? 24 : +(process.env.BACK || 13)), x]);
  for (const s of STOPS[levels.indexOf(i)] || []) list.push(['cars', s, 0]);
  for (const [t, s, hx] of list){
    await page.evaluate(([s, hx]) => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.G.px = hx > 0 ? -d.W.rh / 2 : d.W.rh / 2; d.ps = s; if (d.W.sv) d.W.sv.day = !!+(new URLSearchParams(location.search).get('day') || 0); }, [s, hx]);
    await page.waitForTimeout(600); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(900);
    const info = await page.evaluate(() => { const r = window.__dd.info; return r ? `${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls` : ''; });
    const name = `${out}/street${i + 1}-${t}-${String(Math.round(s)).padStart(4, '0')}.png`;
    await page.screenshot({ path: name }); console.log(name, info);
  }
}
await browser.close();
