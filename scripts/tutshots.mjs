// Screenshots of the first-play tutorial on 12th Ave, played through by script: node scripts/tutshots.mjs [outdir] [phone,app,desktop]
// Three layouts: phone browser, home-screen app (phone, standalone) and desktop. Needs a build (npm run build).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'test-results/tutorial'; mkdirSync(out, { recursive: true });
const url = 'file://' + resolve('dist/index.html') + '?tutorial=1';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const LAYOUTS = {
  phone: { ...devices['iPhone 14'] },
  app: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, standalone: true },   // no browser bars: the page is the whole screen
  desktop: { viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2 }
};
let failed = false;
const only = process.argv[3] ? process.argv[3].split(',') : Object.keys(LAYOUTS);
for (const [name, opt] of Object.entries(LAYOUTS)){
  if (!only.includes(name)) continue;
  const { standalone, ...ctxOpt } = opt, ctx = await browser.newContext(ctxOpt), page = await ctx.newPage();
  if (standalone) await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); });
  page.on('pageerror', e => { failed = true; console.log('page error:', e.message); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(url);
  await page.addStyleTag({ content: '.tut{animation-delay:-.4s!important;animation-play-state:paused!important}' });   // hold the button pulse at its brightest for the pictures
  await page.waitForFunction(() => window.__dd && __dd.st === 'title', null, { timeout: 60000 });
  await page.evaluate(() => __dd.startLevel(0));
  await page.waitForFunction(() => __dd.st === 'intro' && __dd.G.stTime > .5, null, { timeout: 30000 });
  await page.evaluate(() => __dd.advance());
  const line = () => page.evaluate(() => document.querySelector('#tut.on') ? document.getElementById('tutx').innerText.replace(/\s+/g, ' ') : '');
  const pulsing = () => page.evaluate(() => [...document.querySelectorAll('.tut')].map(b => b.id || 'flag' + b.dataset.f).join(','));
  const until = (re, ms = 60000) => page.waitForFunction(s => { const e = document.querySelector('#tut.on'); return e && new RegExp(s).test(e.innerText); }, re, { timeout: ms, polling: 50 });
  const shot = async n => { await page.screenshot({ path: `${out}/${name}-${n}.png` }); console.log(`${name} ${n}: "${await line()}" pulsing [${await pulsing()}]`); };
  await until('STEER'); await shot('1-steer');
  await until('GREW: '); await page.waitForTimeout(250); await shot('2-green'); await page.evaluate(() => __dd.flagPress(0));
  await until('NEVER GREW'); await page.waitForTimeout(250); await shot('3-orange'); await page.evaluate(() => __dd.flagPress(1));
  await until('BOOST'); await page.waitForTimeout(250); await shot('4-boost');
  const t0 = await page.evaluate(() => __dd.G.lt);
  await page.evaluate(() => { __dd.keys.ArrowUp = true; });
  await page.waitForFunction(() => !__dd.tutorial.tutLive(), null, { timeout: 30000, polling: 50 });
  await page.evaluate(() => { __dd.keys.ArrowUp = false; });
  const end = await page.evaluate(() => ({ lt: __dd.G.lt, st: __dd.st, on: !!document.querySelector('#tut.on'), saved: (() => { try { return localStorage.getItem('dd3_tut'); } catch (e) { return 'blocked'; } })(), ok: __dd.G.stats.ok }));
  console.log(`${name} done: boost line cleared ${(end.lt - t0).toFixed(1)} s after it showed; state ${end.st}, right calls ${end.ok}, line showing ${end.on}, saved ${end.saved}`);
  if (end.on || end.ok !== 2) failed = true;
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
