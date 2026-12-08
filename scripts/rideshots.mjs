// Rider's-view screenshots down each street, from the real chase camera (after a build):
//   node scripts/rideshots.mjs [outdir] [level,level...] [every-N-meters | s,s,s]
// Also prints how many triangles and draw calls are on screen at each stop (phone budget check).
// VIEW=phone uses a portrait phone screen. DSF sets the device scale factor. CLEAR=1 leaves out the rain squall and claw rush.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/ride';
const levels = (process.argv[3] || '0,1,2').split(',').map(Number);
const arg = process.argv[4] || '240';
mkdirSync(out, { recursive: true });
const phone = process.env.VIEW === 'phone';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 760 } : { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
for (const i of levels){
  await page.evaluate(([i, clear]) => { const d = window.__dd; d.G.explore = true; if (clear) d.LEVELS[i].events = []; d.startLevel(i); }, [i, !!process.env.CLEAR]);
  await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play');
  const len = await page.evaluate(() => window.__dd.W.T.len);
  const stops = arg.includes(',') ? arg.split(',').map(Number) : Array.from({ length: Math.floor((len - 40) / +arg) + 1 }, (_, k) => 30 + k * +arg);
  for (const s of stops){
    await page.evaluate(s => { const d = window.__dd; d.G.crawl = 2; d.G.pv = 0; d.G.px = d.W.rh / 2; d.ps = s; if (d.W.sv) d.W.sv.day = !!+('0' + (new URLSearchParams(location.search).get('day') || 0)); }, s);
    await page.waitForTimeout(600); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(900);
    const info = await page.evaluate(() => { const r = window.__dd.info; return r ? `${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls` : ''; });
    const name = `${out}/street${i + 1}-${String(Math.round(s)).padStart(4, '0')}.png`;
    await page.screenshot({ path: name });
    console.log(name, info);
  }
}
await browser.close();
