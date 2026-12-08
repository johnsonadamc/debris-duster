// Rider's-view screenshots along a stretch of a Street View street (the view Adam judges streets from).
// usage: node scripts/ridershots.mjs <outdir> [level name] [mile0] [mile1] [step m] [shots.json]
// Without shots.json: the play camera (x 2.5, y 3.3, pitch -8, fov 60) every `step` meters from mile0 to mile1.
// shots.json: [{name, mile | s, ds, x, h, yaw | heading, pitch, fov, top}] for side looks and overheads.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [,, out = 'shots', level = 'SCENIC HIGHWAY', m0 = '6.88', m1 = '8.12', step = '60', file] = process.argv;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 595 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 30000 });
const li = await page.evaluate(n => window.__dd.LEVELS.findIndex(l => l.name === n), level);
await page.evaluate(i => window.__dd.startLevel(i), li);
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 8000 }).catch(() => {});
await page.addStyleTag({ content: '#hud, .hud, #ov, #touch, .btns { display:none !important }' });
let shots;
if (file) shots = JSON.parse(readFileSync(file, 'utf8'));
else {
  const [a, b, len] = await page.evaluate(([m0, m1]) => [window.__dd.W.sv.sAt(+m0), window.__dd.W.sv.sAt(+m1), window.__dd.W.T.len], [m0, m1]);
  console.log('track', len.toFixed(0), 'm; stretch', a.toFixed(0), 'to', b.toFixed(0));
  shots = []; for (let s = a, i = 0; s <= b; s += +step, i++) shots.push({ name: 'ride' + String(i).padStart(2, '0') + '_s' + Math.round(s), s, x: 2.5, h: 3.3, pitch: -8, fov: 60 });
}
for (const sh of shots){
  const info = await page.evaluate(sh => {
    const { W, G } = window.__dd; W.bike.visible = false; if (W.sv) W.sv.day = true;
    const s = (sh.s != null ? sh.s : W.sv.sAt(sh.mile)) + (sh.ds || 0);
    const V = W.sun.position.constructor, p = new V(), q = new V();
    W.debugCam = cam => {
      G.ps = Math.max(1, Math.min(W.T.len - 2, s)); G.speed = 0; if (G.v != null) G.v = 0;
      window.__dd.worldAt(s, sh.x || 0, sh.h || 2.5, p); window.__dd.worldAt(s + 1, sh.x || 0, sh.h || 2.5, q);
      const hd = sh.heading != null ? sh.heading * Math.PI / 180 : Math.atan2(q.x - p.x, -(q.z - p.z)) + (sh.yaw || 0) * Math.PI / 180, pt = (sh.pitch || 0) * Math.PI / 180;
      cam.position.copy(p);
      if (sh.top){ cam.position.set(p.x, p.y + sh.top, p.z); cam.up.set(Math.sin(hd), 0, -Math.cos(hd)); cam.lookAt(p.x, 0, p.z); } else { cam.up.set(0, 1, 0); cam.lookAt(p.x + Math.sin(hd) * Math.cos(pt), p.y + Math.sin(pt), p.z - Math.cos(hd) * Math.cos(pt)); }
      const f = sh.fov || 60; if (cam.fov !== f){ cam.fov = f; cam.updateProjectionMatrix(); }
    };
    return s;
  }, sh);
  await page.waitForTimeout(sh.wait || 1200);
  await page.locator('canvas').first().screenshot({ path: `${out}/${sh.name}.png` });
}
await browser.close();
