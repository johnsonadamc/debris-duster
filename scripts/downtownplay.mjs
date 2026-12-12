// Plays the downtown street's actions headless (after a build) and checks each one does what it says:
//   node scripts/downtownplay.mjs [outdir]
// the action button's job on each stretch (and hidden between them), beads to a raised hand in the parade, a dodged
// statue, a ducked bird, the osprey's fish, a high five on Bayfront, the Blue Angels show starting there, a tag on the
// Graffiti Bridge, and the cleared card's rows. Normal (scored) mode; the rider is put where each thing happens.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/downtown';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
const errors = []; page.on('pageerror', e => { errors.push(e.message); console.log('PAGE ERROR', e.message); });
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'DOWNTOWN'); d.G.explore = false; d.G.run = {from:i, streets:[]}; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 120000 });
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
let failed = false;
const report = (ok, line) => { if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`); };
// helpers that run in the page
await page.evaluate(() => {
  const d = window.__dd;
  window.__t = {
    raf: () => new Promise(f => requestAnimationFrame(f)),
    async frames(n){ for (let i = 0; i < n; i++) await this.raf(); },
    async until(fn, max = 600){ for (let i = 0; i < max; i++){ if (fn()) return true; await this.raf(); } return false; },
    btn(){ const b = document.querySelectorAll('.fb')[1]; return b ? { shown: !b.classList.contains('hide') && getComputedStyle(b).display !== 'none', text: b.textContent.replace(/\s+/g, ' ').trim() } : { shown: false, text: '' }; },
    probe: () => d.W.level.probe(),
  };
  d.G.inv = 1e6;                                    // nothing here should end the run while we jump about
});

// 3. a statue: passed clean it pays DODGED
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, h = d.W.haz.find(h => h.dodge === 'statue' && !h.passed), b0 = t.probe().statues[0];
    d.ps = h.s - 14; d.G.px = h.x > 0 ? h.x - 2.4 : h.x + 2.4; await t.until(() => h.passed, 400); return { passed: h.passed, hit: !!h.hit, n: t.probe().statues[0] - b0 }; });
  report(r.passed && !r.hit && r.n === 1, `statue: ${r.passed ? (r.hit ? 'hit' : 'dodged') : 'never passed'}, dodge count +${r.n}`);
}
// 2. beads in the parade: a press throws a strand to the nearest raised hand ahead, which scores
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones.find(q => q.label === 'BEADS'), sc = d.G.score;
    d.ps = z.s0 + 40; d.G.px = 0; await t.frames(2); d.G.cd = 0; d.flagPress(1); const ok = await t.until(() => t.probe().tally.beads > 0, 240);
    return { ok, pts: d.G.score - sc, p: t.probe().parade }; });
  report(r.ok && r.pts > 0, `beads: ${r.ok ? 'caught' : 'not caught'} for +${r.pts} (${r.p.targets} raised hands, ${r.p.floats} floats, ${r.p.kids} kids darting out)`);
}
// 4. a diving bird: it aims where the rider is when it sets off; moving over ducks it
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, h = d.W.haz.find(h => h.dodge === 'bird' && !h.passed), b0 = t.probe().birds[0];
    d.ps = h.s - 60; d.G.px = 1.5; await t.until(() => d.ps > h.s - 44, 300); d.G.px = -1.6; await t.until(() => h.passed, 400); return { passed: h.passed, hit: !!h.hit, n: t.probe().birds[0] - b0 }; });
  report(r.passed && !r.hit && r.n === 1, `bird: ${r.passed ? (r.hit ? 'hit the rider' : 'ducked') : 'never passed'}, count +${r.n}`);
}
// 5. the osprey drops its fish in the road; riding over it catches it
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, f0 = t.probe().fish, sc = d.G.score;
    d.ps = f0.s - 70; d.G.px = f0.x; await t.until(() => t.probe().fish.got || d.ps > f0.s + 6, 900); const f = t.probe().fish; return { ...f, pts: d.G.score - sc }; });
  report(r.got && r.dropped, `fish: ${r.dropped ? 'dropped' : 'never dropped'}, ${r.got ? 'caught' : 'missed'} (+${r.pts})`);
}
await page.screenshot({ path: `${out}/after-fish.png` });
// 6. Bayfront: a high five, and the Blue Angels start their show
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones.find(q => q.label === 'HIGH FIVE'), sc = d.G.score;
    d.ps = z.s0 + 5; await t.frames(2); const h = t.probe().five.find(q => !q.done && q.s > d.ps + 20); d.ps = h.s - 2.5; d.G.px = h.x - 1.3; await t.frames(1);
    const q = t.probe().five.find(q => Math.abs(q.s - h.s) < 1 && !q.done) || h; d.ps = q.s - .5; d.G.px = Math.min(q.x - 1.2, 1); d.G.cd = 0; d.flagPress(1); await t.frames(2);
    const five = t.probe().tally.five, pts = d.G.score - sc; await t.until(() => t.probe().show.showOn, 200);
    return { five, pts, show: t.probe().show, ev: d.G.evText, hands: t.probe().five.length }; });
  report(r.five > 0 && r.pts > 0, `high five: ${r.five ? 'slapped' : 'missed'} (+${r.pts}), ${r.hands} hands up along Bayfront`);
  report(r.show.showOn && /BLUE ANGELS/.test(r.ev || ''), `Blue Angels: ${r.show.showOn ? 'flying' : 'not started'} (${r.ev || 'no event line'}), maneuver ${r.show.prog} of ${r.show.n}`);
}
await page.screenshot({ path: `${out}/bayfront.png` });
// 7. the Graffiti Bridge: a press tags the nearest bare spot ahead
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, sp = t.probe().tags[0], sc = d.G.score;
    d.ps = sp.s - 26; d.G.px = 1.5; await t.frames(2); d.ps = sp.s - 24; d.G.cd = 0; d.flagPress(1); await t.until(() => t.probe().tally.tag > 0, 200);
    return { n: t.probe().tally.tag, pts: d.G.score - sc, spots: t.probe().tags.length }; });
  report(r.n > 0 && r.pts > 0, `tag: ${r.n} of ${r.spots} spots tagged (+${r.pts})`);
}
await page.screenshot({ path: `${out}/bridge.png` });
// 1. the button's job by stretch, and hidden between
{
  const res = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones, out = [];
    for (const q of z){ d.ps = (q.s0 + q.s1) / 2; await t.frames(3); out.push([q.label, t.btn()]); }
    d.ps = 300; await t.frames(3); out.push(['(none)', t.btn()]); return out; });
  for (const [label, b] of res) report(label === '(none)' ? !b.shown : b.shown && b.text.includes(label), `button on ${label}: ${b.shown ? 'shown, "' + b.text + '"' : 'hidden'}`);
}
// 8. the end: the cleared card shows what was done instead of piles, and the time
{
  await page.evaluate(() => { const d = window.__dd; d.W.LG.visible = false; d.ps = d.W.T.len - 11; });
  await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 120000 }).catch(() => {});
  const c = await page.evaluate(() => ({ st: window.__dd.st, text: document.querySelector('#ov').textContent.replace(/\s+/g, ' ') }));
  const rows = ['STATUES DODGED', 'BEADS CAUGHT', 'BIRDS DUCKED', 'THE FISH', 'HIGH FIVES', 'BRIDGE TAGS'];
  report(c.st === 'clear' && rows.every(r => c.text.includes(r)) && /TIME/.test(c.text), `cleared card: ${c.st}; ${rows.filter(r => !c.text.includes(r)).join(', ') || 'all rows there'}`);
  await page.evaluate(() => { window.__dd.W.LG.visible = true; });
  await page.screenshot({ path: `${out}/cleared.png` });
  console.log('     ' + c.text.slice(0, 400));
}
report(!errors.length, `no page errors (${errors.length})`);
await browser.close();
process.exit(failed ? 1 : 0);
