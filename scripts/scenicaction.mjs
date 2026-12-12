// Scenic Hwy's set pieces from the saddle (action.js): the bike lane and gawkers, the riding gawkers, the line crews, the
// leaning poles (rider ducking) and a puddle splash. node scripts/scenicaction.mjs [outdir] [phone]
// Prints each set piece's place, then takes rider's-view shots before each one.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { useRealFont } from './realfont.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/scenic-action', phone = process.argv[3] === 'phone';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 760 } : { width: 1000, height: 640 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await useRealFont(page);
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
const lv = await page.evaluate(() => window.__dd.ALL.findIndex(l => l.name === 'SCENIC HIGHWAY'));
await page.evaluate(i => { const d = window.__dd; d.ALL[i].events = []; d.startLevel(i); }, lv);
await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
const firsts = await page.evaluate(() => window.__dd.W.sv.act.map(a => { const h = window.__dd.W.haz.find(z => z.t === (a.t === 'crew' ? 'truck' : a.t === 'gawk' ? 'gawk' : a.t) && Math.abs(z.s - a.s) < 12); return { t: a.t === 'crew' ? 'truck' : a.t, s: Math.round(a.s), x: h ? +h.x.toFixed(1) : 0 }; }));
console.log(firsts.map(f => `${f.t}@${f.s}`).join(' '));
// Ride up to each set piece at cruise (explore: nothing costs a tire) and take pictures as the rider passes the marks:
// jumping the rider straight to a spot leaves the chase camera catching up for seconds under swiftshader.
const ride = async (tag, from, x, marks) => {
  await page.evaluate(([s, x]) => { const d = window.__dd; d.G.explore = true; d.G.crawl = 0; d.G.pv = 12; d.G.px = x; d.G.ph = 0; d.ps = s; d.snapCam(); }, [from, x]);
  for (const [name, s, steer] of marks){
    if (steer != null) await page.evaluate(x => { window.__dd.G.px = x; }, steer);
    await page.waitForFunction(s => window.__dd.ps > s, s, { timeout: 30000 }).catch(() => {});
    await page.screenshot({ path: `${out}/${tag}-${name}.png` }); console.log(`${out}/${tag}-${name}.png`);
  }
};
const only = (process.argv[4] || '').split(',').filter(Boolean);
for (const f of firsts){
  if (only.length && !only.includes(f.t)) continue;
  const tag = `${f.t}-${String(f.s).padStart(4, '0')}`;
  if (f.t === 'pole') await ride(tag, f.s - 70, 1.2, [['a', f.s - 28], ['b', f.s - 6], ['c', f.s - .5]]);
  else if (f.t === 'ride') await ride(tag, f.s - 90, 1, [['a', f.s - 40], ['b', f.s - 14], ['c', f.s - 2]]);
  else if (f.t === 'truck') await ride(tag, f.s - 90, 1.2, [['a', f.s - 50], ['b', f.s - 22], ['c', f.s - 4]]);
  else if (f.t === 'gawk') await ride(tag, f.s - 70, 1.2, [['a', f.s - 32], ['b', f.s - 12]]);
  else if (f.t === 'puddle') await ride(tag, f.s - 50, f.x, [['a', f.s - 18], ['splash', f.s - .5]]);
}
await browser.close();
