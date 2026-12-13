// Plays the downtown street's actions headless (after a build) and checks each one does what it says:
//   node scripts/downtownplay.mjs [outdir]
// the curb piles and the three flags, the third button's job on each stretch (the red flag between them) with its arrow
// over the target, beads to a raised hand in the parade, a dodged statue, a ducked bird, the osprey's fish, a wave on
// Bayfront, the Blue Angels show starting there, a tag on the Graffiti Bridge, and the cleared card's rows. Normal
// (scored) mode; the rider is put where each thing happens (piles jumped over are marked done, so no complaints).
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
    btn(){ const b = document.querySelectorAll('.fb')[2]; return b ? { shown: !b.classList.contains('hide') && getComputedStyle(b).display !== 'none', text: b.textContent.replace(/\s+/g, ' ').trim() } : { shown: false, text: '' }; },
    probe: () => d.W.level.probe(),
    go(s){ d.piles.forEach(p => { if (p.s < s + 26) p.done = true; }); d.ps = s; },   // jump to s; the piles up to the next flag's reach are let off
  };
  d.G.inv = 1e6;                                    // nothing here should end the run while we jump about
});

// 0. the piles: all three flag buttons up from the start, piles along the whole street dressed by stretch, red ones
// (too big, on a line) only outside the action stretches, and D throws the red flag there
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, P = d.PILES, L = d.W.level, fb = document.querySelectorAll('.fb'), zones = t.probe().zones;
    const shown = [0, 1, 2].map(i => !fb[i].classList.contains('hide')), by = {}; for (const p of d.piles){ const k = d.W.sv.stopAt(p.s), st = k < 137 ? 'palafox' : k < 196.6 ? 'port' : k < 312 ? 'bayfront' : '17th'; (by[st] = by[st] || new Set()).add(p.t); }
    const red = d.piles.filter(q => P[q.t].f === 2), redIn = red.filter(q => zones.some(z => q.s > z.s0 - 4 && q.s < z.s1 + 26)).length, gaps = red.slice(1).map((q, i) => Math.round(q.s - red[i].s));
    const p = red.find(q => q.s > d.ps + 30 && !q.done); d.piles.forEach(q => { if (q.s < p.s) q.done = true; }); d.ps = p.s - 14; d.G.px = 0; await t.frames(2); const lab = t.btn().text;
    const ok0 = d.G.stats.ok; d.G.cd = 0; d.flagPress(2); await t.until(() => p.done, 200);
    return { shown, n: d.piles.length, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, [...v].join(' ')])), red: red.length, redIn, gaps, lab, done: p.done, right: p.ok, t: p.t, ok: d.G.stats.ok - ok0, start: Math.round(d.W.level.start) }; });
  report(r.shown.every(Boolean) && r.n > 30, `piles: ${r.n} along the street, VEG, OTHER and CRANE buttons ${r.shown.every(Boolean) ? 'up' : 'missing'}; the ride starts ${r.start} m in, past Cervantes`);
  for (const [k, v] of Object.entries(r.by)) console.log(`       ${k}: ${v}`);
  report(r.red >= 6 && !r.redIn, `red piles: ${r.red}, ${r.redIn} inside an action stretch; meters between them ${r.gaps.join(' ')}`);
  report(r.done && r.right && r.ok === 1 && /CRANE/.test(r.lab), `flag: D ("${r.lab}") on the ${r.t}: ${r.right ? 'flagged right' : 'flagged wrong'}`);
}
// 3. a statue: passed clean it pays DODGED
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, h = d.W.haz.find(h => h.dodge === 'statue' && !h.passed), b0 = t.probe().statues[0];
    t.go(h.s - 14); d.G.px = h.x > 0 ? h.x - 2.4 : h.x + 2.4; await t.until(() => h.passed, 400); return { passed: h.passed, hit: !!h.hit, n: t.probe().statues[0] - b0 }; });
  report(r.passed && !r.hit && r.n === 1, `statue: ${r.passed ? (r.hit ? 'hit' : 'dodged') : 'never passed'}, dodge count +${r.n}`);
}
// 2. beads in the parade: a press throws a strand to the nearest raised hand ahead, which scores
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones.find(q => q.label === 'BEADS'), sc = d.G.score;
    t.go(z.s0 + 40); d.G.px = 0; await t.frames(2); const mk = t.probe().mark; d.G.cd = 0; d.flagPress(2); const ok = await t.until(() => t.probe().tally.beads > 0, 240);
    return { ok, mk, pts: d.G.score - sc, p: t.probe().parade }; });
  report(r.ok && r.pts > 0, `beads: ${r.ok ? 'caught' : 'not caught'} for +${r.pts} (${r.p.targets} raised hands, ${r.p.floats} floats down the middle at x ${r.p.fx.join('/')})`);
  report(r.mk.shown && r.mk.card && r.mk.label === 'BEADS', `beads arrow: ${r.mk.shown ? 'over the next raised hand' : 'missing'}, card ${r.mk.card ? r.mk.label : 'missing'}`);
}
// 4. a diving bird: it aims where the rider is when it sets off; moving over ducks it
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, h = d.W.haz.find(h => h.dodge === 'bird' && !h.passed), b0 = t.probe().birds[0];
    t.go(h.s - 60); d.G.px = 1.5; await t.until(() => d.ps > h.s - 44, 300); d.G.px = -1.6; await t.until(() => h.passed, 400); return { passed: h.passed, hit: !!h.hit, n: t.probe().birds[0] - b0 }; });
  report(r.passed && !r.hit && r.n === 1, `bird: ${r.passed ? (r.hit ? 'hit the rider' : 'ducked') : 'never passed'}, count +${r.n}`);
}
// 5. the osprey drops its fish in the road; riding over it catches it
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, f0 = t.probe().fish, sc = d.G.score;
    t.go(f0.s - 70); d.G.px = f0.x; await t.until(() => t.probe().fish.got || d.ps > f0.s + 6, 900); const f = t.probe().fish; return { ...f, pts: d.G.score - sc }; });
  report(r.got && r.dropped, `fish: ${r.dropped ? 'dropped' : 'never dropped'}, ${r.got ? 'caught' : 'missed'} (+${r.pts})`);
}
await page.screenshot({ path: `${out}/after-fish.png` });
// 6. Bayfront: a wave to a runner with a hand up, from flag distance, and the Blue Angels start their show
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones.find(q => q.label === 'WAVE'), sc = d.G.score;
    t.go(z.s0 + 5); await t.frames(2); const h = t.probe().wave.find(q => !q.done && q.s > d.ps + 40); t.go(h.s - 30); d.G.px = 0; await t.frames(2); await t.until(() => t.probe().mark.shown, 160);
    const mk = t.probe().mark, q = t.probe().wave.filter(q => !q.done && q.s > d.ps - 1).sort((a, b) => a.s - b.s)[0] || h, far = q.s - d.ps; d.G.cd = 0; d.flagPress(2); await t.frames(2);
    const wave = t.probe().tally.wave, pts = d.G.score - sc; await t.until(() => t.probe().show.showOn, 200);
    return { wave, pts, far, mk, show: t.probe().show, ev: d.G.evText, hands: t.probe().wave.length }; });
  report(r.wave > 0 && r.pts > 0 && r.far > 8, `wave: ${r.wave ? 'waved back' : 'missed'} from ${r.far.toFixed(0)} m off (+${r.pts}), ${r.hands} hands up along Bayfront`);
  report(r.mk.shown && r.mk.label === 'WAVE', `wave arrow: ${r.mk.shown ? 'over the runner' : 'missing'}, card ${r.mk.card ? r.mk.label : 'missing'}`);
  report(r.show.showOn && /BLUE ANGELS/.test(r.ev || ''), `Blue Angels: ${r.show.showOn ? 'flying' : 'not started'} (${r.ev || 'no event line'}), maneuver ${r.show.prog} of ${r.show.n}`);
}
await page.screenshot({ path: `${out}/bayfront.png` });
// 7. the Graffiti Bridge: a press tags the nearest bare spot ahead
{
  const r = await page.evaluate(async () => { const d = window.__dd, t = window.__t, sp = t.probe().tags[0], sc = d.G.score;
    t.go(sp.s - 26); d.G.px = 1.5; await t.frames(2); t.go(sp.s - 24); d.G.cd = 0; d.flagPress(2); await t.until(() => t.probe().tally.tag > 0, 200);
    return { n: t.probe().tally.tag, pts: d.G.score - sc, spots: t.probe().tags.length }; });
  report(r.n > 0 && r.pts > 0, `tag: ${r.n} of ${r.spots} spots tagged (+${r.pts})`);
}
await page.screenshot({ path: `${out}/bridge.png` });
// 1. the button's job by stretch, and the red flag between
{
  const res = await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = t.probe().zones, out = [];
    for (const q of z){ t.go((q.s0 + q.s1) / 2); await t.frames(3); out.push([q.label, t.btn()]); }
    t.go(300); await t.frames(3); out.push(['CRANE', t.btn()]); return out; });
  for (const [label, b] of res) report(b.shown && b.text.includes(label), `button on ${label === 'CRANE' ? 'Palafox, between the stretches' : label}: ${b.shown ? 'shown, "' + b.text + '"' : 'hidden'}`);
}
// 8. the end: the rider coasts to a stop behind the cars at the Cervantes light (the level's endAt, short of the track's
// end), and the cleared card shows what was done and the time
{
  await page.evaluate(() => { const d = window.__dd; d.W.LG.visible = false; window.__t.go(d.W.level.endAt - 40); d.G.px = 1.6; });
  await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 120000 }).catch(() => {});
  const c = await page.evaluate(() => { const d = window.__dd; return { st: d.st, text: document.querySelector('#ov').textContent.replace(/\s+/g, ' '), off: d.G.ps - d.W.level.endAt, short: d.W.T.len - d.G.ps }; });
  report(c.st === 'clear' && Math.abs(c.off) < .3, `the end: ${c.st === 'clear' ? 'stopped' : 'not stopped'} ${c.off.toFixed(2)} m from the stop behind the cars, ${c.short.toFixed(0)} m short of the track's end`);
  const rows = ['PILES FLAGGED', 'STATUES DODGED', 'BEADS CAUGHT', 'BIRDS DUCKED', 'THE FISH', 'WAVES', 'BRIDGE TAGS'];
  report(c.st === 'clear' && rows.every(r => c.text.includes(r)) && /TIME/.test(c.text), `cleared card: ${c.st}; ${rows.filter(r => !c.text.includes(r)).join(', ') || 'all rows there'}`);
  await page.evaluate(() => { window.__dd.W.LG.visible = true; });
  await page.screenshot({ path: `${out}/cleared.png` });
  console.log('     ' + c.text.slice(0, 400));
}
report(!errors.length, `no page errors (${errors.length})`);
await browser.close();
process.exit(failed ? 1 : 0);
