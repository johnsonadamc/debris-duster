// The coal roller and the sheriff chasing it on Jackson St (after a build): node scripts/coalshots.mjs [outdir] [phone]
// Rides to the coal truck, lets it pass, and photographs the cloud, the smoky screen and the sheriff going after it.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/coal', phone = process.argv[3] === 'phone';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 760 } : { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: phone });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'JACKSON STREET'); d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const i = await page.evaluate(() => { const d = window.__dd, i = d.W.trucks.findIndex(r => /^coal/.test(r.kind || '')); d.piles.forEach(p => { p.done = true; }); d.W.haz.length = 0; d.W.trucks.forEach((r, k) => { if (k !== i && r.mode !== 'load') r.dead = true; }); d.G.px = d.W.rh / 2; d.ps = d.W.trucks[i].at + 1; return i; });
const shot = async tag => { const name = `${out}/${tag}.png`; await page.screenshot({ path: name, clip: phone ? undefined : { x: 0, y: 0, width: 1000, height: 490 } }); console.log(name); };
const when = (cond, arg) => page.waitForFunction(new Function('a', `const d = window.__dd, r = d.W.trucks[${i}], sh = d.W.trucks.find(o => o.after); return ${cond};`), arg, { timeout: 240000, polling: 50 });
await when('r.truck && r.s + r.F > d.ps - 1'); await shot('0-beside');
await when('r.coaled'); const t0 = await page.evaluate(() => window.__dd.G.time);
for (const [tag, t] of [['1-puff', .25], ['2-cloud', .7], ['3-smoky', 1.15], ['4-smoky', 1.6], ['5-clearing', 2.2]]){ await when('d.G.time > a', t0 + t); await shot(tag); }
await when('sh && sh.s + sh.F > d.ps - 3'); await shot('6-sheriff-beside');
await when('sh && sh.s - sh.B > d.ps + 6'); await shot('7-chase');
await when('sh && sh.s - sh.B > d.ps + 22'); await shot('8-chase-far');
console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dd, sh = d.W.trucks.find(o => o.after); return { gap: +(sh.after.s - sh.s).toFixed(1), truckDead: !!sh.after.dead, st: d.st, tires: d.G.tires }; })));
await browser.close();
