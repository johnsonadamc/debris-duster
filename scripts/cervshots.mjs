// Photo-spot and rider's-view shots of Scenic Hwy's Cervantes bridge stretch (after a build):
//   node scripts/cervshots.mjs <index.html> <outdir> <spec>     spec: "12C,12L,12R,r150,r200" (stop + view, or r<s> = rider's chase view at s)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [,, dist, out, spec] = process.argv;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 595 }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve(dist) + '?unlock=all');
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 30000 });
const li = await page.evaluate(() => window.__dd.LEVELS.findIndex(l => l.name === 'SCENIC HIGHWAY'));
await page.evaluate(i => { const d = window.__dd; d.G.explore = true; d.ALL[i].events = []; d.startLevel(i); }, li);
await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 8000 }).catch(() => {});
await page.addStyleTag({ content: '#hud, .hud, #ov, #touch, .btns, #hrow, #hsub { display:none !important }' });
const R = await page.evaluate(() => window.__dd.W.sv.R);
const SS = await page.evaluate(() => Array.from({ length: 57 }, (_, k) => window.__dd.W.sv.stopS(Math.max(1, k))));
const stopS = k => SS[k];
for (const it of spec.split(',')){
  let sh;
  if (it[0] === 'r'){ const s = +it.slice(1); sh = { s: s - 7, x: 2.5, h: 3.3, pitch: -8, fov: 60, bike: s }; }
  else if (it[0] === 't'){ const [s, top] = it.slice(1).split('/').map(Number); sh = { s, x: 0, top: top || 120, fov: 50 }; }
  else { const m = it.match(/^(\d+)([CLR])(-?\d+)?$/); sh = { s: stopS(+m[1]), x: 2.2, h: 2.6, yaw: (m[2] === 'L' ? -90 : m[2] === 'R' ? 90 : 0) + (+(m[3] || 0)), fov: 54 }; }
  await page.evaluate(sh => {
    const { W, G } = window.__dd; W.bike.visible = sh.bike != null; const s = sh.s;
    const V = W.sun.position.constructor, p = new V(), q = new V();
    W.debugCam = cam => {
      G.ps = Math.max(1, Math.min(W.T.len - 2, sh.bike ?? s)); G.px = 2.5; G.speed = 0; G.pv = 0; G.crawl = 2;
      window.__dd.worldAt(s, sh.x || 0, sh.h || 2.5, p); window.__dd.worldAt(s + 1, sh.x || 0, sh.h || 2.5, q);
      const hd = Math.atan2(q.x - p.x, -(q.z - p.z)) + (sh.yaw || 0) * Math.PI / 180, pt = (sh.pitch || 0) * Math.PI / 180;
      cam.position.copy(p);
      if (sh.top){ cam.position.set(p.x, p.y + sh.top, p.z); cam.up.set(Math.sin(hd), 0, -Math.cos(hd)); cam.lookAt(p.x, 0, p.z); } else { cam.up.set(0, 1, 0); cam.lookAt(p.x + Math.sin(hd) * Math.cos(pt), p.y + Math.sin(pt), p.z - Math.cos(hd) * Math.cos(pt)); }
      const f = sh.fov || 60; if (cam.fov !== f){ cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }, sh);
  await page.waitForTimeout(1100);
  await page.locator('canvas').first().screenshot({ path: `${out}/${it.replace('/', '_')}.png` });
}
const info = await page.evaluate(() => { const r = window.__dd.info; return `${Math.round(r.render.triangles / 1000)}k tris, ${r.render.calls} calls`; });
console.log('done', info);
await browser.close();
