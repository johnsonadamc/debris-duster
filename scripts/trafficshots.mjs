// Jackson St traffic close-ups (after a build): node scripts/trafficshots.mjs [outdir]
// Rides to each moving vehicle in level.trucks (lifted pickups, the sheriff) and photographs it as it comes by.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/traffic';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all&bonus=1');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'JACKSON STREET'); d.G.explore = true; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const n = await page.evaluate(() => window.__dd.W.trucks.length);
for (let i = 0; i < n; i++){
  const mode = await page.evaluate(i => { const d = window.__dd, r = d.W.trucks[i]; if (r.mode !== 'wait' && r.mode !== 'passwait') return null; d.W.trucks.forEach(o => { if (o.truck && o.mode !== 'load' && !o.dead){ d.W.LG.remove(o.truck, o.trailer); o.dead = true; } }); d.G.px = d.W.rh / 2; d.ps = r.at + 1; return r.mode; }, i);
  if (!mode) continue;
  // oncoming: when its nose is 14 m ahead. passing: when it is level with the rider, and again when it has pulled 9 m ahead.
  const want = mode === 'wait' ? [['coming', 'r.s - r.F - d.ps < 14']] : [['beside', 'r.s + r.F > d.ps - 2'], ['ahead', 'r.s - r.B > d.ps + 5']];
  for (const [tag, cond] of want){
    await page.waitForFunction(([i, cond]) => { const d = window.__dd, r = d.W.trucks[i]; return r.truck && !r.dead && new Function('r', 'd', 'return ' + cond)(r, d); }, [i, cond], { timeout: 120000, polling: 100 });
    const kind = await page.evaluate(i => window.__dd.W.trucks[i].kind || 'debris', i);
    const name = `${out}/${i}-${kind}-${tag}.png`; await page.screenshot({ path: name, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(name);
  }
}
await browser.close();
