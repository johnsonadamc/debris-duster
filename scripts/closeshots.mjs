// Close-ups of road crews, bucket trucks, flaggers and the loading debris truck, from standing height a few meters
// away: node scripts/closeshots.mjs [outdir] [level] [how many of each]   (after a build)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/close', lv = +(process.argv[3] || 1), each = +(process.argv[4] || 1);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(i => { const d = window.__dd; d.G.explore = true; d.LEVELS[i].events = []; d.startLevel(i); }, lv);
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const list = await page.evaluate(() => window.__dd.W.haz.filter(h => ['truck', 'crew', 'flagger', 'grapple'].includes(h.t)).map(h => [h.t, h.s, h.x]));
const seen = {};
for (const [t, s, x] of list){
  seen[t] = (seen[t] || 0) + 1; if (seen[t] > each) continue;
  const views = t === 'crew' ? [[-9, -3.5, 2.2, -2], [3, 4.5, 1.9, -1.5]] : t === 'flagger' ? [[5, -2.5, 1.7, 0]] : t === 'truck' ? [[-11, -5, 2.6, 0], [9, 5, 3, 0]] : [[-16, -6, 3, -2], [14, -5.5, 3.2, -4]];
  for (let v = 0; v < views.length; v++){
    const [ds, dx, dy, ls] = views[v];
    await page.evaluate(([s, x, ds, dx, dy, ls, t]) => { const d = window.__dd, hx = t === 'flagger' ? d.W.rh - .7 : x; d.G.crawl = 2; d.G.pv = 0; d.ps = s - 40; d.W.bike.visible = false;
      d.W.debugCam = cam => { const b = d.worldAt(s + ls, hx, t === 'truck' || t === 'grapple' ? 1.8 : 1.1, cam.position.clone()); d.worldAt(s + ds, hx + dx, dy, cam.position); cam.lookAt(b); cam.fov = 42; cam.updateProjectionMatrix(); }; }, [s, x, ds, dx, dy, ls, t]);
    await page.waitForTimeout(700); await page.locator('#c').screenshot({ path: `${out}/street${lv + 1}-${t}${seen[t]}-${v}.png` });
  }
}
await browser.close();
