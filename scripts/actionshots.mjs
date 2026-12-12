// Frames of the rider's WAVE (Bayfront run club) and TAG (Graffiti Bridge: the spray can and the paint mist) on the
// downtown street, after a build:   node scripts/actionshots.mjs [outdir] [wave,tag,wavec,tagc]
// wave / tag: the chase camera, a frame every so often after the press; wavec / tagc: the same from a camera beside
// the rider (a close look at the hand, the can and the mist). Prints the triangles and draw calls of each frame.
// The page runs on a fixed 1/60 s step and holds still for each picture, so a frame is at the time it says.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/actions';
const which = (process.argv[3] || 'wave,tag,wavec,tagc').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
// a fixed step, a hold (window.__hold, or once the game's clock reaches window.__stopAt), and no crashes or crash
// wobble while we jump about (G.inv held just under where the wobble starts)
await page.addInitScript(() => {
  let fake = 0; const raf0 = window.requestAnimationFrame.bind(window); window.__hold = false; window.__stopAt = null;
  window.requestAnimationFrame = cb => raf0(() => { const d = window.__dd;
    if (d && window.__stopAt != null && d.G.time >= window.__stopAt){ window.__hold = true; window.__stopAt = null; }
    if (window.__hold) return window.requestAnimationFrame(cb);
    if (d && d.st === 'play') d.G.inv = .9;
    fake += 1000 / 60; cb(fake); });
});
await page.goto('file://' + resolve('dist/index.html') + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title');
await page.evaluate(() => { const d = window.__dd, i = d.ALL.findIndex(l => l.name === 'DOWNTOWN'); d.G.explore = false; d.G.run = {from:i, streets:[]}; d.startLevel(i); });
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 120000 });
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play');
await page.addStyleTag({ content: '#pad,.hint,#touch{display:none!important}' }).catch(() => {});
await page.evaluate(() => {
  const d = window.__dd;
  window.__t = { raf: () => new Promise(f => requestAnimationFrame(f)), async frames(n){ for (let i = 0; i < n; i++) await this.raf(); },
    go(s){ d.piles.forEach(p => { if (p.s < s + 26) p.done = true; }); d.ps = s; d.snapCam(); } };
});
// the camera beside the rider, re-aimed every frame: from (ahead, across, up) of the rider at a point (ahead, across, up)
const side = (cam, look) => page.evaluate(([c, l]) => { const d = window.__dd;
  // (the bike blinks while G.inv is up: keep it shown)
  d.W.debugCam = c ? cam => { d.W.bike.visible = true; d.worldAt(d.ps + c[0], d.G.px + c[1], c[2], cam.position); cam.lookAt(d.worldAt(d.ps + l[0], d.G.px + l[1], l[2], cam.position.clone())); cam.fov = 40; cam.updateProjectionMatrix(); }
    : () => { d.W.bike.visible = true; }; }, [cam, look]);
async function shoot(name, times){
  const t0 = await page.evaluate(() => window.__dd.G.time);
  await page.evaluate(() => { const d = window.__dd; d.G.cd = 0; d.flagPress(2); });
  for (const t of times){
    await page.evaluate(([t0, t]) => { window.__stopAt = t0 + t; window.__hold = false; }, [t0, t]);
    await page.waitForFunction(() => window.__hold, null, { timeout: 60000, polling: 50 });
    const info = await page.evaluate(t0 => { const d = window.__dd, r = d.info, sp = d.W.bike.userData.rig.spray; return `t ${(d.G.time - t0).toFixed(2)} s, ${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls, score ${d.G.score}, can ${d.W.bike.userData.rig.can.visible}`; }, t0);
    const file = `${out}/${name}-${String(Math.round(t * 100)).padStart(3, '0')}.png`;
    await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1000, height: 490 } }); console.log(file, info);
  }
  await page.evaluate(() => { window.__hold = false; });
}
for (const w of which){
  if (w.startsWith('wave')){
    // the next runner with a hand up, well ahead, then ride up to 14 m short of them and wave
    await page.evaluate(async () => { const d = window.__dd, t = window.__t, z = d.W.level.probe().zones.find(q => q.label === 'WAVE');
      t.go(z.s0 + 5); await t.frames(2); const h = d.W.level.probe().wave.find(q => !q.done && q.s > d.ps + 60); t.go(h.s - 16); d.G.px = .5; await t.frames(3); });
    if (w === 'wavec') await side([3.2, 2.4, 1.7], [0, .1, 1.55]); else await side(null);
    await shoot(w, [.15, .35, .55, .75, .95, 1.2, 1.45]);
  } else {
    await page.evaluate(async (n) => { const d = window.__dd, t = window.__t, sp = d.W.level.probe().tags.filter(q => !q.done)[n]; t.go(sp.s - 30); d.G.px = 1.2; await t.frames(2); t.go(sp.s - 22); await t.frames(2); }, w === 'tagc' ? 2 : 0);
    if (w === 'tagc') await side([-2.2, -1.6, 2.1], [6, 1.6, 1.4]); else await side(null);
    await shoot(w, [.1, .2, .3, .4, .5, .6, .75, .9, 1.1, 1.4]);
  }
}
await page.evaluate(() => { window.__dd.W.debugCam = null; });
await browser.close();
