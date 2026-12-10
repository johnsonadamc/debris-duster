// The Reddit iPhone app's browser, which lays its vote and comment sheet over the bottom of the page (after a build):
//   node scripts/redditshots.mjs [outdir]
// Serves dist/index.html as pensacolapickup.com to an iPhone-sized page, draws a stand-in for the sheet (92 px here: the
// 126 px on Adam's phone less the 34 px home-indicator inset, which a headless page does not have) and shoots the game
// at `/` (no lift: the steering row is under the sheet) and at `/reddit` (lifted). Prints how much of the controls the
// sheet covers in each.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { useRealFont } from './realfont.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/reddit';
mkdirSync(out, { recursive: true });
const html = readFileSync('dist/index.html');
const SHEET = 92;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [tag, path, sheet] of [['1-reddit-before', '/', true], ['2-reddit-after', '/reddit', true], ['3-safari-unchanged', '/', false]]){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 710 }, hasTouch: true, isMobile: true, userAgent: UA, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('PAGE ERROR', e.message)); await useRealFont(page);
  await page.route('https://pensacolapickup.com/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('https://pensacolapickup.com' + path + '?unlock=all');
  await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
  await page.evaluate(() => window.__dd.startLevel(0));
  await page.waitForFunction(() => window.__dd.G.stTime > .5); await page.evaluate(() => window.__dd.advance()); await page.waitForFunction(() => window.__dd.st === 'play');
  await page.waitForTimeout(1500);
  if (sheet) await page.evaluate(h => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${h}px;background:#fff;border-radius:22px 22px 0 0;box-shadow:0 -2px 10px #0006;z-index:99;font:13px sans-serif;color:#444;padding:26px 18px;pointer-events:none`; d.textContent = 'r/Pensacola   ▲ 0 ▼    ◯ 0        (Reddit sheet)'; document.body.append(d); }, SHEET);
  const r = await page.evaluate(h => { const top = innerHeight - h; const b = id => Math.round(document.getElementById(id).getBoundingClientRect().bottom); return { lifted: document.documentElement.classList.contains('sheet'), flagsHidden: Math.max(0, b('flags') - top), steeringHidden: Math.max(0, b('drive') - top), screen: Math.round(document.getElementById('screen').getBoundingClientRect().height) }; }, sheet ? SHEET : 0);
  await page.screenshot({ path: `${out}/${tag}.png` });
  console.log(tag, JSON.stringify(r));
  await ctx.close();
}
await browser.close();
