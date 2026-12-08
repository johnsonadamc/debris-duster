// Close-ups of the kit's vehicle models, lined up on 12th Ave: node scripts/modelshots.mjs [outdir] [shape,shape,...]
// (after a build). Each shape is shot from the front quarter, the side and the rear quarter.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/models';
const shapes = (process.argv[3] || 'sedan,hatch,suv,van,pickup,bus').split(',');
const COLS = ['#8a1e22', '#b8bcc0', '#24365c', '#e8e8e6', '#26282c', '#c8c2b4'];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 400)); });
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, L = d.LEVELS[0]; d.G.explore = true; L.pg = [9000, 9001]; L.hg = [9000, 9001]; L.trucks = []; L.treats = () => []; d.startLevel(0); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const S0 = 150;
await page.evaluate(([shapes, COLS, S0]) => { const d = window.__dd, k = d.W.kit; shapes.forEach((g, i) => { k.fr(S0 + i * 14, 0, 0, Math.PI / 2); k.P(g, COLS[i % COLS.length], 0, 0, 0, 1, 1, 1); }); k.flushKit(d.W.LG);
  d.W.LG.traverse(o => { if (o.isMesh && !o.userData.noShadow) o.castShadow = o.receiveShadow = true; }); d.G.crawl = 2; d.G.pv = 0; d.ps = 60; d.W.bike.visible = false; }, [shapes, COLS, S0]);
for (let i = 0; i < shapes.length; i++) for (const [name, ds, dx, dy] of [['front', -2, -6.5, 2.2], ['side', 7.5, .3, 1.7], ['rear', 2.5, 6.5, 2.6]]){
  await page.evaluate(([s, ds, dx, dy, big]) => { const d = window.__dd, f = big ? 1.9 : 1; d.W.debugCam = cam => { const b = d.worldAt(s, 0, big ? 1.5 : .8, cam.position.clone()); d.worldAt(s + ds * f, dx * f, dy * f, cam.position); cam.lookAt(b); cam.fov = 40; cam.updateProjectionMatrix(); }; }, [S0 + i * 14, ds, dx, dy, /bus|util|truck/.test(shapes[i])]);
  await page.waitForTimeout(500); await page.locator('#c').screenshot({ path: `${out}/${shapes[i]}-${name}.png` });
}
await browser.close();
