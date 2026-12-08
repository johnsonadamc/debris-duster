// Jackson St's club riders, freight train and cyclists (after a build): node scripts/companyshots.mjs [outdir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/company';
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
const shot = async name => { await page.screenshot({ path: `${out}/${name}.png`, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(`${out}/${name}.png`); };
const park = async (ps, px) => { await page.evaluate(([ps, px]) => { const d = window.__dd; d.W.haz.length = 0; d.G.crawl = 2; d.G.pv = 0; d.G.px = px; d.ps = ps; }, [ps, px]); await page.waitForTimeout(500); await page.evaluate(() => window.__dd.snapCam()); await page.waitForTimeout(900); };
const R = await page.evaluate(() => { const r = window.__dd.W.level.riders(); return { clubS: r.clubS, rail: r.rail, bikes: r.bikes.map(b => [b.s, b.side]) }; });
await page.evaluate(() => { window.__dd.W.level.riders().st.out = true; }); await park(R.clubS - 13, 3.6); await shot('1-club-parked'); await page.evaluate(() => { window.__dd.W.level.riders().st.out = false; });
// ride into them and let the pack form
await page.evaluate(([s]) => { const d = window.__dd; d.G.crawl = 0; d.ps = s - 30; d.G.pv = 10; }, [R.clubS]);
await page.waitForFunction(() => window.__dd.W.level.riders().st.t > 2.2, null, { timeout: 120000 }); await shot('2-club-pulling-out');
await page.waitForFunction(() => window.__dd.W.level.riders().st.t > 5.5, null, { timeout: 120000 }); await shot('3-club-pack');
// the train, from far and near
await page.evaluate(() => { const r = window.__dd.W.level.riders(); r.st.left = true; r.club.forEach(b => { b.mode = 'gone'; b.g.visible = false; }); });
await park(R.rail - 105, 2.3); await shot('4-train-crossing');
await park(R.rail - 42, 2.3); await shot('5-train-tail');
for (let i = 0; i < R.bikes.length; i++){ await page.evaluate(i => { const b = window.__dd.W.level.riders().bikes[i]; b.go = false; b.g.visible = true; }, i); const [s, sd] = R.bikes[i]; await page.evaluate(([i, s]) => { const d = window.__dd, b = d.W.level.riders().bikes[i]; b.s = s; b.v = 0; }, [i, s]); await park(s - 4.2, sd * 4.2); await shot(`6-cyclist-${i}`); }
await browser.close();
