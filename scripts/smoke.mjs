// Smoke test: build, open dist/index.html in headless Chromium, ride each street briefly.
// Fails on page errors, a missing test hook, or a bike that doesn't move.
// Playwright is not a project dependency; it must be installed globally (it is in Claude's cloud sandbox).
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
if (!process.argv.includes('--no-build')) execSync('npx vite build', { stdio: 'inherit' });

const file = 'file://' + resolve('dist/index.html');
mkdirSync('test-results', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 760 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
// Google Fonts may be unreachable in sandboxes; serve an empty stylesheet so the font fallback kicks in quietly.
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
if (process.env.SLOW){ const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW }); }
await page.goto(file);
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 30000 });
await page.screenshot({ path: 'test-results/title.png' });

let failed = false;
// Flag rules: every pile a street can spawn needs its correct flag on that street (or is 'mixed'),
// and land() must score the right flag as right and every other flag (or any flag on a mixed pile) as wrong.
const rules = await page.evaluate(() => {
  const { ALL: LEVELS, PILES, G, W, land } = window.__dd, bad = [];
  LEVELS.forEach((L, i) => { for (const t of [...Object.keys(L.piles), ...(L.parkPiles || []).flat()]){ const k = PILES[t]; if (!k) bad.push(`${L.name}: unknown pile ${t}`); else if (k.f >= 0 && !L.flags.includes(k.f)) bad.push(`${L.name}: ${t} needs flag ${k.f}, street has ${L.flags}`); } });
  const saved = { score:G.score, combo:G.combo, stats:G.stats, diamond:G.diamond, ev:G.ev };
  for (const dia of [0, 6]) for (const t in PILES) for (const c of [0, 1, 2]){
    G.stats = {ok:0, bad:0, miss:0}; G.diamond = dia; G.ev = null;
    land({ p:{t, s:10, side:1, done:false, tg:true}, c, fg:{visible:true} });
    const want = PILES[t].f === c; if ((G.stats.ok === 1) !== want) bad.push(`land(): ${t} + flag ${c}${dia ? ' (diamond)' : ''} scored ${G.stats.ok ? 'right' : 'wrong'}`);
  }
  Object.assign(G, saved); return bad;
});
if (rules.length){ failed = true; console.log('FAIL flag rules:\n  ' + rules.join('\n  ')); } else console.log('ok   flag rules: every pile accepts only its own flag');
// Street unlocks: a fresh visitor can start only street 1; tapping a locked street does nothing.
{
  const locked = await page.evaluate(() => document.querySelectorAll('#ov [data-locked]').length), all = await page.evaluate(() => window.__dd.LEVELS.length);
  await page.dispatchEvent('#ov [data-locked]', 'pointerdown'); await page.waitForTimeout(300);
  const st = await page.evaluate(() => window.__dd.st), ok = locked === all - 1 && st === 'title';
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} street unlocks: ${locked} of ${all} locked at first, tapping one leaves state ${st}`);
}
const levels = await page.evaluate(() => window.__dd.W.level && document.querySelectorAll('#ov [data-lv]').length);
for (let i = 0; i < levels; i++){
  await page.evaluate(i => window.__dd.startLevel(i), i);
  // advance() ignores input for the first 0.4 s of game time on each screen; slow CI frames stretch that (downtown most).
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const st = await page.evaluate(() => window.__dd.st);
  const before = await page.evaluate(() => window.__dd.ps);
  // Ride until the bike has covered 4 m (up to 20 s): software WebGL on CI runs at a few fps, so wall time alone isn't enough.
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(b => window.__dd.ps > b + 4 || window.__dd.st !== 'play', before, { timeout: 20000, polling: 250 }).catch(() => {});
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('a');
  const after = await page.evaluate(() => ({ ps: window.__dd.ps, st: window.__dd.st, name: window.__dd.W.level.name, piles: window.__dd.piles.length }));
  await page.screenshot({ path: `test-results/level-${i}.png` });
  // Debris trucks: a street that lists a parked truck must have built it, with no pile hidden on the curb behind it.
  const trucks = await page.evaluate(() => { const { W } = window.__dd, want = (W.level.trucks || []).filter(d => d.t === 'load').length, got = W.haz.filter(h => h.t === 'grapple');
    return { want, got: got.length, hidden: W.piles.filter(p => got.some(h => Math.abs(p.s - h.s) < h.d / 2 && Math.sign(h.x) === p.side)).length }; });
  // Food and drink: every pickup on the street has a model, and every hand-placed one (level.treats) was built.
  const food = await page.evaluate(() => { const { W } = window.__dd; return { n: W.pups.length, empty: W.pups.filter(u => !u.m || !u.m.children.length).length, want: W.level.treats ? W.level.treats().length : 0, got: W.pups.filter(u => u.fixed).length }; });
  const ok = st === 'play' && after.ps > before + 3 && after.piles > 0 && trucks.got === trucks.want && !trucks.hidden && food.n > 0 && !food.empty && food.got === food.want;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${after.name}: state ${st} -> ${after.st}, moved ${(after.ps - before).toFixed(1)} m, ${after.piles} piles, ${food.n} pickups (${food.got} of ${food.want} placed by a landmark)`);
}
// Downtown (street 3, Adam's action street): the third button takes each stretch's job and a press there scores, the
// parade's floats come down the middle with nobody running into the street, its trash is flagged orange, and clearing
// the street goes on to the next one. (scripts/downtownplay.mjs plays every action; this is the quick version.)
{
  const di = await page.evaluate(() => window.__dd.LEVELS.findIndex(l => l.probe)), un0 = await page.evaluate(() => [window.__dd.G.unlocked, localStorage.getItem('dd3_unlock')]);
  await page.evaluate(i => { const d = window.__dd; d.G.explore = false; d.G.run = {from:i, streets:[]}; d.startLevel(i); }, di);
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  const card = await page.evaluate(() => document.querySelector('#ov').textContent);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const par = await page.evaluate(() => { const d = window.__dd, L = d.W.level, P = L.probe().parade, S = d.W.sv.sAt, a = S(65.6), b = S(101.8), in_ = d.piles.filter(p => p.s > a && p.s < b);
    const red = d.piles.filter(p => d.PILES[p.t].f === 2), zones = L.probe().zones, fb = document.querySelectorAll('.fb');
    return { floats: P.floats, mid: P.fx.every(x => x === 0), wide: P.fw.every(w => w / 2 + .35 > d.W.rh / 2), kids: d.W.haz.filter(h => h.t === 'kid').length, trash: in_.length, orange: in_.every(p => d.PILES[p.t].f === 1 && /cups|beadtangle|floatbits/.test(p.t)),
      flags: L.flags.join(''), up: [0, 1, 2].filter(i => fb[i] && !fb[i].classList.contains('hide')).length, red: red.length, redIn: red.filter(p => zones.some(z => p.s > z.s0 - 4 && p.s < z.s1 + 26)).length }; });
  const pok = di === 2 && /STREET 3 OF/.test(card) && /CRANE/.test(card) && par.floats === 4 && par.mid && par.wide && !par.kids && par.trash >= 4 && par.orange && par.flags === '012' && par.up === 3 && par.red >= 6 && !par.redIn;
  if (!pok) failed = true;
  console.log(`${pok ? 'ok  ' : 'FAIL'} downtown: street ${di + 1}, ${par.up} flag buttons up, ${par.red} red piles (${par.redIn} in an action stretch), parade ${par.floats} floats ${par.mid ? 'down the middle' : 'OFF THE MIDDLE'}, ${par.kids} kids in the road, ${par.trash} trash piles ${par.orange ? 'all orange' : 'NOT ALL ORANGE'}`);
  // the third button: BEADS in the parade, TAG at the bridge, the red CRANE flag between them; a press scores in each
  const dt = await page.evaluate(async () => { const d = window.__dd, L = d.W.level, raf = () => new Promise(f => requestAnimationFrame(f)); if (!L.probe) return null;
    const P = L.probe, btn = () => { const b = document.querySelectorAll('.fb')[2]; return b && !b.classList.contains('hide') ? b.textContent : ''; }, out = { labels: [] };
    const go = s => { d.piles.forEach(p => { if (p.s < s + 26) p.done = true; }); d.ps = s; };
    d.G.inv = 1e6; d.G.cd = 0; const sc = d.G.score; d.W.LG.visible = false;   // logic only: software WebGL on CI draws the parade at a frame or two a second
    const z = P().zones.find(q => q.label === 'BEADS'); go(z.s0 + 40); d.G.px = 0; for (let n = 0; n < 3; n++) await raf(); out.labels.push(btn());
    d.G.cd = 0; d.flagPress(2); for (let n = 0; n < 240 && !P().tally.beads; n++) await raf(); out.beads = P().tally.beads;
    const sp = P().tags[0]; go(sp.s - 26); for (let n = 0; n < 3; n++) await raf(); out.labels.push(btn()); go(sp.s - 24); d.G.cd = 0; d.flagPress(2); for (let n = 0; n < 200 && !P().tally.tag; n++) await raf(); out.tag = P().tally.tag;
    go(300); for (let n = 0; n < 3; n++) await raf(); out.labels.push(btn());
    const rp = d.piles.find(p => !p.done && d.PILES[p.t].f === 2); d.piles.forEach(p => { if (p.s < rp.s) p.done = true; }); d.ps = rp.s - 12; for (let n = 0; n < 3; n++) await raf();
    d.G.cd = 0; d.flagPress(2); for (let n = 0; n < 200 && !rp.done; n++) await raf(); out.red = rp.done && rp.ok ? rp.t : 'missed';
    out.pts = d.G.score - sc; d.W.LG.visible = true; return out; });
  if (dt){ const ok = /BEADS/.test(dt.labels[0]) && /TAG/.test(dt.labels[1]) && /CRANE/.test(dt.labels[2]) && dt.beads > 0 && dt.tag > 0 && dt.red !== 'missed' && dt.pts > 0; if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} downtown actions: button ${dt.labels.map(t => t.replace(/\s+/g, ' ').trim() || '(hidden)').join(' / ')}, beads caught ${dt.beads}, tags ${dt.tag}, red flag on ${dt.red}, +${dt.pts}`); }
  // the end: it stops at the Cervantes light, the cleared card, then the beach's intro (the next street)
  await page.evaluate(() => { const d = window.__dd; d.W.LG.visible = false; d.G.inv = 99; d.piles.forEach(p => { p.done = true; }); d.G.stats.ok = 9; d.ps = d.W.T.len - 11; });
  await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 60000 }).catch(() => {});
  const cl = await page.evaluate(() => window.__dd.st);
  await page.evaluate(() => { window.__dd.advance(); window.__dd.W.LG.visible = true; });
  await page.waitForFunction(() => window.__dd.st === 'intro', null, { timeout: 60000 }).catch(() => {});
  const nx = await page.evaluate(() => ({ st: window.__dd.st, li: window.__dd.W.li, name: window.__dd.W.level.name, un: window.__dd.G.unlocked }));
  const ok = cl === 'clear' && nx.st === 'intro' && nx.li === di + 1 && nx.un >= di + 2;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} downtown flow: cleared ${cl}, then ${nx.st} on ${nx.name}, ${nx.un} streets open`);
  await page.evaluate(([u, ls]) => { window.__dd.G.unlocked = u; if (ls == null) localStorage.removeItem('dd3_unlock'); else localStorage.setItem('dd3_unlock', ls); }, un0);   // as it was, for the checks below
}
// Bonus and preview streets (Jackson St): not in the picker on the public page, ride, clear back to the title, open nothing.
{
  let listed = -1; const n = await page.evaluate(() => window.__dd.LEVELS.length);
  for (let i = n; i < await page.evaluate(() => window.__dd.ALL.length); i++){
    const un0 = await page.evaluate(i => { const d = window.__dd; d.G.explore = false; d.G.run = {from:i, streets:[]}; d.startLevel(i); return d.G.unlocked; }, i);
    await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
    const before = await page.evaluate(() => window.__dd.ps);
    await page.waitForFunction(b => window.__dd.ps > b + 4 || window.__dd.st !== 'play', before, { timeout: 20000, polling: 250 }).catch(() => {});
    const mid = await page.evaluate(() => ({ ps: window.__dd.ps, st: window.__dd.st, name: window.__dd.W.level.name, piles: window.__dd.piles.length, flags: window.__dd.W.level.flags.length, song: window.__dd.music && window.__dd.W.li }));
    await page.screenshot({ path: `test-results/level-${i}.png` });
    // its traffic: each moving vehicle in level.trucks (lifted pickups, the sheriff, the debris truck) gets built when the rider reaches it
    const cars = await page.evaluate(async () => { const d = window.__dd, out = []; d.G.inv = 99; d.piles.forEach(p => { p.done = true; });
      for (const r of d.W.trucks.filter(r => r.mode === 'wait' || r.mode === 'passwait')){ d.W.trucks.forEach(o => { if (o.truck && o.mode !== 'load' && !o.dead){ d.W.LG.remove(o.truck, o.trailer); o.dead = true; } }); d.ps = r.at + 1; for (let n = 0; n < 40 && !r.truck; n++) await new Promise(f => requestAnimationFrame(f)); let note = '';
        // the coal roller: once its tail is past the rider it blows the cloud (the smoky layer comes up over the picture) and a sheriff SUV is built behind to chase it
        if (r.truck && /^coal/.test(r.kind || '')){ d.G.px = d.W.rh / 2; r.s = d.ps + r.B + 2; const hz = d.W.haz.splice(0); let veil = 0, sh = null; for (let n = 0; n < 220 && !(sh && veil > .5); n++){ await new Promise(f => requestAnimationFrame(f)); const v = document.getElementById('coal'); veil = Math.max(veil, v ? +v.style.opacity : 0); sh = d.W.trucks.find(o => o.after === r && o.truck); }
          d.W.haz.push(...hz); const ok = r.coaled && veil > .5 && sh && sh.s < r.s; note = ok ? ' (rolled coal, sheriff chasing)' : ` COAL MISSING (coaled ${!!r.coaled}, veil ${veil}, sheriff ${!!sh})`; }
        out.push((r.kind || 'debris') + (r.truck ? '' : ' MISSING') + note); }
      d.W.trucks.forEach(o => { if (o.truck && o.mode !== 'load' && !o.dead){ d.W.LG.remove(o.truck, o.trailer); o.dead = true; } }); return out; });
    if (cars.some(c => / MISSING/.test(c))) failed = true;
    console.log(`${cars.some(c => / MISSING/.test(c)) ? 'FAIL' : 'ok  '} bonus traffic: ${cars.join(', ')}`);
    // its cameras: outside their blocks the third button does nothing; beside one it throws a bag that covers it for points
    const bag = await page.evaluate(async () => { const d = window.__dd, L = d.W.level, raf = () => new Promise(f => requestAnimationFrame(f)); if (!L.cams) return null;
      const c = L.cams()[0], n0 = d.W.flagsOut.length; d.flagPress(2); const stray = d.W.flagsOut.length - n0;
      d.ps = c.s - 12; d.G.pv = 0; d.G.crawl = 2; for (let n = 0; n < 6; n++) await raf(); const btn = document.querySelectorAll('.fb')[2], shown = !btn.classList.contains('hide') && /BAG/.test(btn.textContent), sc = d.G.score;
      d.G.cd = 0; d.flagPress(2); for (let n = 0; n < 60 && !c.done; n++) await raf(); d.G.crawl = 0;
      return { stray, shown, done: c.done, pts: d.G.score - sc, stat: L.stat().join(' ') }; });
    if (bag){ const ok = !bag.stray && bag.shown && bag.done && bag.pts > 0 && /1 OF/.test(bag.stat); if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} bonus cameras: BAG button ${bag.shown ? 'shown' : 'missing'} on the camera blocks, bag ${bag.done ? 'covered it' : 'missed'} for +${bag.pts}, card says ${bag.stat}, ${bag.stray} stray flags elsewhere`); }
    // its company: the club pulls out when the rider reaches the clubhouse, the train is off the crossing by the time they get there, the cyclists set off
    const co = await page.evaluate(async () => { const d = window.__dd, L = d.W.level, raf = () => new Promise(f => requestAnimationFrame(f)); if (!L.riders) return null; const r = L.riders();
      d.piles.forEach(p => { p.done = true; }); d.W.haz.length = 0; d.G.pv = 8; d.ps = r.clubS - 20; for (let n = 0; n < 40 && !r.club.some(b => b.mode === 'ride'); n++) await raf(); const out = r.st.out && r.club.some(b => b.mode === 'ride');
      d.ps = r.rail - 24; await raf(); await raf(); const tail = r.train.u - 9 * 14.2;
      d.ps = r.bikes[0].s - 30; for (let n = 0; n < 10 && !r.bikes[0].go; n++) await raf();
      return { out, tail, bikes: r.bikes.length, go: r.bikes[0].go }; });
    if (co){ const ok = co.out && co.tail > 6 && co.bikes >= 3 && co.go; if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} bonus company: club ${co.out ? 'rode out' : 'stayed parked'}, train's last car ${co.tail.toFixed(0)} m past the road with the rider 24 m away, ${co.bikes} cyclists, first one ${co.go ? 'riding' : 'still'}`); }
    // its ending: from New Warrington Rd the picture breaks up like a bad tape (W.gone), nothing in that stretch can be missed or hit, and it is over before the built end
    const fd = await page.evaluate(async () => { const d = window.__dd, L = d.W.level, raf = () => new Promise(f => requestAnimationFrame(f)); if (!L.fade) return null; const f = L.fade();
      d.G.inv = 99; d.piles.forEach(p => { if (p.s < f.s0) p.done = true; }); d.ps = f.s0 + .5 * (f.s1 - f.s0); for (let n = 0; n < 3; n++) await raf();
      return { mid: d.W.gone, haz: d.W.haz.filter(h => h.s > f.s0).length, open: d.piles.filter(p => p.s > f.s0 && !p.done).length, short: Math.round(d.W.T.len - f.s1) }; });
    if (fd){ const ok = fd.mid > .2 && fd.mid < .7 && !fd.haz && !fd.open && fd.short > 30; if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} bonus fade-out: ${Math.round(fd.mid * 100)}% of the picture gone halfway through, ${fd.haz} hazards and ${fd.open} piles to flag in that stretch, over ${fd.short} m before the built end`); }
    // the flow is what is tested from here, so the scenery is hidden: software WebGL on CI draws the oak tunnel at the end at under a frame a second
    await page.evaluate(() => { const d = window.__dd; d.W.LG.visible = false; d.G.inv = 99; d.piles.forEach(p => { p.done = true; }); d.G.stats.ok = 9; d.ps = d.W.T.len - 11; });
    await page.waitForFunction(() => window.__dd.st === 'clear' && window.__dd.G.stTime > 1, null, { timeout: 60000 }).catch(() => {});
    const cl = await page.evaluate(() => window.__dd.st), goneAt = await page.evaluate(() => window.__dd.W.gone);
    await page.evaluate(() => { window.__dd.advance(); window.__dd.W.LG.visible = true; }); await page.waitForTimeout(400);
    const end = await page.evaluate(() => ({ st: window.__dd.st, un: window.__dd.G.unlocked, li: window.__dd.W.li, gone: window.__dd.W.gone }));
    if (fd && !(goneAt === 1 && end.gone === 0)){ failed = true; console.log(`FAIL bonus fade-out: picture ${goneAt} gone on the cleared card (want 1), ${end.gone} back on the title (want 0)`); }
    listed = await page.evaluate(() => document.querySelectorAll('#ov [data-lv]').length);
    const ok = listed === n && mid.st === 'play' && mid.ps > before + 3 && (mid.piles > 0 || !mid.flags) && cl === 'clear' && end.st === 'title' && end.un === un0 && end.li === 0;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} bonus ${mid.name}: hidden from the public picker (${listed} listed), moved ${(mid.ps - before).toFixed(1)} m, ${mid.piles} piles, cleared ${cl} -> ${end.st}, unlocked ${un0} -> ${end.un}`);
  }
}
// Score sharing: finish the last street for real, then check the buttons, the text, the picture and COPY.
{
  await page.evaluate(() => { const d = window.__dd; d.G.explore = false; d.G.run = {from:0, streets:[]}; d.startLevel(d.LEVELS.length - 1); });
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.evaluate(() => { const d = window.__dd; d.G.inv = 99; d.piles.forEach(p => { p.done = true; }); d.G.stats.ok = 9; d.G.stats.miss = 1; d.ps = d.W.T.len - 11; });   // skipped piles would end the shift on complaints
  await page.waitForFunction(() => window.__dd.st === 'clear', null, { timeout: 30000 });
  await page.waitForFunction(() => window.__dd.G.stTime > 1.5, null, { timeout: 30000 });   // let the camera catch up with the jump to the finish
  const sh = await page.evaluate(() => { const s = window.__dd.share; return { buttons: document.querySelectorAll('#ov [data-share], #ov [data-copy]').length, text: s.shareText(), card: s.scoreCard().toDataURL('image/jpeg', .9) }; });
  writeFileSync('test-results/score-card.jpg', Buffer.from(sh.card.split(',')[1], 'base64'));
  await page.click('#ov [data-copy]');
  await page.waitForFunction(() => /COPIED|SELECT AND COPY/.test(document.querySelector('#ov .shout').textContent), null, { timeout: 5000 }).catch(() => {});
  const said = await page.evaluate(() => document.querySelector('#ov .shout').textContent), still = await page.evaluate(() => window.__dd.st);
  await page.screenshot({ path: 'test-results/cleared.png' });
  const un = await page.evaluate(() => [window.__dd.G.unlocked, +localStorage.getItem('dd3_unlock')]);
  const tm = await page.evaluate(() => { const r = window.__dd.G.report; return { time:r.time, par:r.par, tbonus:r.tbonus, card:/TIME BONUS/.test(document.querySelector('#ov').textContent), clock:document.querySelector('#clock').textContent }; });
  const timeOk = tm.time > 0 && tm.par > 60 && tm.tbonus === Math.max(0, Math.round(tm.par - tm.time)) * 20 && tm.tbonus > 0 && tm.card && /^\d+:\d\d$/.test(tm.clock) && /in \d+:\d\d/.test(sh.text);
  if (!timeOk){ failed = true; console.log('FAIL time: ' + JSON.stringify(tm)); } else console.log(`ok   time: ${tm.time.toFixed(1)} s against par ${tm.par} s, bonus +${tm.tbonus}, clock ${tm.clock}`);
  const nL = await page.evaluate(() => window.__dd.LEVELS.length);
  const ok = sh.buttons === 2 && un[0] === nL + 1 && un[1] === nL + 1 && /Pensacola Pickup/.test(sh.text) && /\d points/.test(sh.text) && /debris pile/.test(sh.text) && !/tires/i.test(sh.text) && sh.card.length > 20000 && /COPIED|SELECT AND COPY/.test(said) && still === 'clear';
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} score sharing: ${sh.buttons} buttons, card ${Math.round(sh.card.length * .75 / 1024)} KB, copy says "${said}", text "${sh.text.replace(/\n/g, ' ')}"`);
}
// Explore mode must never count: a run that used it sets no high score and gets no share buttons.
{
  const ex = await page.evaluate(() => { const d = window.__dd, G = d.G; G.run = {from:0, streets:[], explored:true}; const hi = G.hi; G.score = hi + 99999; d.advance(); d.G.stTime = 2; d.advance(); d.G.stTime = 1; return { hi }; });   // cleared > finale > win
  await page.waitForFunction(() => window.__dd.st === 'win', null, { timeout: 5000 }).catch(() => {});
  const r = await page.evaluate(() => ({ st: window.__dd.st, hi: window.__dd.G.hi, buttons: document.querySelectorAll('#ov [data-share]').length, saved: +localStorage.getItem('dd3_hi') || 0 }));
  const ok = r.st === 'win' && r.hi === ex.hi && r.saved <= ex.hi && r.buttons === 0;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} explore mode: state ${r.st}, high score ${ex.hi} -> ${r.hi}, share buttons ${r.buttons}`);
}
// The finale and the winner picture: after the last street the finale plays (titles, jets, fireworks, the rider's fist up),
// a tap brings the win card, and a scored run's card shows the winner picture; SHARE sends that same picture.
{
  await page.evaluate(() => { const d = window.__dd, G = d.G; G.explore = false; G.score = 31000; G.run = {from:0, explored:false, time:930, streets:[{name:'12TH AVENUE', grade:'A', acc:92, time:160, ok:30}, {name:'SCENIC HWY', grade:'B', acc:84, time:240, ok:35}, {name:'DOWNTOWN', grade:'B+', acc:88, time:330, ok:52}, {name:'PENSACOLA BEACH', grade:'A+', acc:97, time:200, ok:40}]}; d.startFinale(); });
  await page.waitForFunction(() => window.__dd.st === 'finale' && window.__dd.G.stTime > 2.5, null, { timeout: 60000 }).catch(() => {});
  const f = await page.evaluate(() => { const d = window.__dd; return { st:d.st, jets:d.G.jetT >= 0 && d.W.jets.visible, cheer:d.W.bike.userData.cheer, titles:!!document.querySelector('#ov .fin h1'), hud:document.querySelector('#hud').classList.contains('on') }; });
  await page.screenshot({ path: 'test-results/finale.png' });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'win', null, { timeout: 5000 }).catch(() => {});
  const w = await page.evaluate(() => { const d = window.__dd, img = document.querySelector('#ov .winpic img'); return { st:d.st, pic:(d.G.run.pic || '').length, shown:!!img && img.src === d.G.run.pic, buttons:document.querySelectorAll('#ov [data-share], #ov [data-copy]').length, text:d.share.shareText() }; });
  if (w.pic) writeFileSync('test-results/winner-card.jpg', Buffer.from((await page.evaluate(() => window.__dd.G.run.pic)).split(',')[1], 'base64'));
  await page.screenshot({ path: 'test-results/win.png' });
  await page.evaluate(() => { window.__dd.G.stTime = 1; window.__dd.advance(); });
  const back = await page.evaluate(() => ({ st:window.__dd.st, fin:!!window.__dd.W.fin, cheer:window.__dd.W.bike.userData.cheer }));
  const ok = f.st === 'finale' && f.jets && f.cheer === 1 && f.titles && !f.hud && w.st === 'win' && w.pic > 60000 && w.shown && w.buttons === 2 && /Pensacola is picked up/.test(w.text) && back.st === 'title' && !back.fin && !back.cheer;
  if (!ok){ failed = true; console.log('FAIL finale: ' + JSON.stringify({ f, w:{ ...w, text:undefined }, back })); }
  else console.log(`ok   finale: jets up, fist up, titles on, then the win card with a ${Math.round(w.pic * .75 / 1024)} KB winner picture; back to the title clean`);
}
// Complaints: the shift survives 9 missed piles and ends on the 10th.
{
  await page.evaluate(() => { const d = window.__dd; d.G.explore = false; d.startLevel(0); });
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 20000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  // Explore mode can only be switched on the title screen, never during a run (no touring a street and scoring the end of it).
  { await page.keyboard.press('x'); await page.keyboard.press('p'); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ st: window.__dd.st, ex: window.__dd.G.explore, btn: document.querySelectorAll('#ov [data-explore]').length }));
    await page.keyboard.press('x'); const ex2 = await page.evaluate(() => window.__dd.G.explore);
    await page.keyboard.press('p'); await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
    const ok = r.st === 'paused' && !r.ex && !ex2 && r.btn === 0; if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} explore lock: mid-run X leaves explore ${r.ex}/${ex2}, pause card has ${r.btn} explore buttons`); }
  const jump = n => page.evaluate(n => { const d = window.__dd, live = d.piles.filter(p => !p.done && p.t !== 'mixed'); d.G.inv = 99; d.G.comp = 0; live.slice(n).forEach(p => { p.done = true; }); d.ps = live[n - 1].s + 8; }, n);
  await jump(9); await page.waitForFunction(() => window.__dd.G.comp >= 9 || window.__dd.st !== 'play', null, { timeout: 20000 }).catch(() => {});
  const nine = await page.evaluate(() => [window.__dd.st, window.__dd.G.comp, document.querySelectorAll('#comp .pip').length]);
  await page.evaluate(() => { const d = window.__dd; d.startLevel(0); });
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 20000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  await jump(10); await page.waitForFunction(() => window.__dd.st === 'over', null, { timeout: 20000 }).catch(() => {});
  const ten = await page.evaluate(() => [window.__dd.st, document.querySelector('#ov').textContent]);
  const ok = nine[0] === 'play' && nine[1] === 9 && nine[2] === 10 && ten[0] === 'over' && /10 NEIGHBOR COMPLAINTS/.test(ten[1]);
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} complaints: 9 missed -> ${nine[0]} (${nine[1]} of ${nine[2]} marks), 10 missed -> ${ten[0]}`);
}
// Tester shortcut: ?unlock=all opens every street. Reuses the one page (a second page starves software WebGL on CI).
{
  await page.evaluate(() => localStorage.removeItem('dd3_unlock'));   // the sharing check above finished a street and saved progress
  await page.goto(file + '?unlock=all');
  await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 60000 });
  const n = await page.evaluate(() => document.querySelectorAll('#ov [data-locked]').length);
  if (n) failed = true;
  console.log(`${n ? 'FAIL' : 'ok  '} street unlocks: ?unlock=all leaves ${n} locked`);
}
// The bonus street's clue: offered once the game has been finished, wrong answers get a hint, JACKSON opens the street,
// and letters typed into the answer box never reach the game's own keys (A S D, X, M, Enter).
{
  await page.evaluate(() => localStorage.removeItem('dd3_bonus'));
  const before = await page.evaluate(() => ({ btn: document.querySelectorAll('#ov [data-clue]').length, lv: document.querySelectorAll('#ov [data-lv]').length, ex: window.__dd.G.explore }));
  await page.dispatchEvent('#ov [data-clue]', 'pointerdown'); await page.waitForSelector('#clueIn', { timeout: 5000 });
  await page.click('#clueIn'); await page.keyboard.type('max sadx'); await page.keyboard.press('Enter');
  const wrong = await page.evaluate(() => ({ msg: document.getElementById('clueMsg').textContent, st: window.__dd.st, ex: window.__dd.G.explore, bonus: window.__dd.G.bonus }));
  await page.fill('#clueIn', ' Andrew  jackson '); await page.keyboard.press('Enter');
  await page.screenshot({ path: 'test-results/clue.png' });
  const right = await page.evaluate(() => ({ bonus: window.__dd.G.bonus, saved: localStorage.getItem('dd3_bonus'), go: document.querySelectorAll('#clue [data-lv]').length, st: window.__dd.st }));
  await page.dispatchEvent('#clue [data-lv]', 'pointerdown'); await page.waitForFunction(() => window.__dd.st === 'intro', null, { timeout: 30000 }).catch(() => {});
  const ride = await page.evaluate(() => window.__dd.W.level.name);
  const ok = before.btn === 1 && /HINT/.test(wrong.msg) && wrong.st === 'title' && wrong.ex === before.ex && !wrong.bonus && right.bonus && right.saved === '1' && right.go === 1 && right.st === 'title' && ride === 'JACKSON STREET';
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} bonus clue: button ${before.btn ? 'offered' : 'missing'} after finishing, wrong answer says "${wrong.msg}" (state ${wrong.st}), JACKSON ${right.bonus ? 'unlocks' : 'does not unlock'} (saved ${right.saved}), the button starts ${ride}`);
  await page.evaluate(() => { const d = window.__dd; d.startLevel(0); });   // back on street 1 for the checks below
}
// Downed power lines take the red flag: thrown just before one, it flies to the pole and pays, and the next pile is left alone.
{
  await page.evaluate(() => window.__dd.startLevel(1));
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const r0 = await page.evaluate(() => { const d = window.__dd, h = d.W.haz.find(z => z.t === 'line'); if (!h) return null; d.piles.forEach(p => { if (p.s < h.s) p.done = true; }); d.G.inv = 99; d.G.cd = 0; d.G.explore = false; d.ps = h.s - 9; d.flagPress(2); return { score: d.G.score, s: h.s }; });
  await page.waitForFunction(() => window.__dd.G.score > 0 || window.__dd.st !== 'play', null, { timeout: 20000 }).catch(() => {});
  const r = await page.evaluate(() => { const d = window.__dd, h = d.W.haz.find(z => z.t === 'line'); return { score: d.G.score, rep: !!h.rep, bad: d.G.stats.bad, tg: d.piles.filter(p => p.tg && !p.done).length }; });
  const ok = r0 && r.rep && r.score > r0.score && !r.bad && !r.tg; if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} downed line: red flag reported it ${r.rep}, score ${r0 && r0.score} -> ${r.score}`);
}
// Pensacola Beach's set pieces (pensacola-beach/action.js): golf carts, crabs, drifts and umbrellas are on the street; D is
// WAVE by the tourists' deck (a press scores, no red flag flies) and the red flag again elsewhere; a sand drift slows a
// rider who is not boosting and not one who is.
{
  const lv = await page.evaluate(() => window.__dd.LEVELS.findIndex(l => l.name === 'PENSACOLA BEACH'));
  await page.evaluate(i => window.__dd.startLevel(i), lv);
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const raf = () => page.evaluate(() => new Promise(f => requestAnimationFrame(() => f())));
  const kinds = await page.evaluate(() => { const c = {}; for (const h of window.__dd.W.haz) c[h.t] = (c[h.t] || 0) + 1; return c; });
  const w = await page.evaluate(() => { const d = window.__dd, f = d.W.level.probe().waves[0]; d.G.explore = false; d.G.inv = 99; d.piles.forEach(p => { if (p.s < f.s + 60) p.done = true; }); d.ps = f.s - 30; d.G.px = 2.5; return { s: f.s, score: d.G.score, flags: d.W.flagsOut.length }; });
  for (let n = 0; n < 4; n++) await raf();
  const w2 = await page.evaluate(() => { const d = window.__dd; d.G.cd = 0; d.flagPress(2); const b = document.querySelectorAll('.fb')[2]; return { label: b ? b.textContent : '', score: d.G.score, flags: d.W.flagsOut.length, done: d.W.level.probe().waves.filter(f => f.done).length }; });
  const r = await page.evaluate(() => { const d = window.__dd; d.piles.forEach(p => { if (p.s < 2560) p.done = true; }); d.ps = 2500; d.G.cd = 0; d.flagPress(2); return d.W.flagsOut.length; });
  for (let n = 0; n < 4; n++) await raf();
  const r2 = await page.evaluate(() => document.querySelectorAll('.fb')[2].textContent);
  const dr = { wade: 0, boost: 0 };
  for (const k of ['wade', 'boost']){
    await page.evaluate(b => { const d = window.__dd, h = d.W.haz.find(z => z.t === 'drift' && z.w > 8); d.ps = h.s - h.d / 2 + .5; d.G.px = h.x; d.G.pv = 2; d.G.battery = 100; d.touch.boost = b; }, k === 'boost');
    for (let n = 0; n < 6; n++) await raf();
    dr[k] = await page.evaluate(() => window.__dd.G.wet ? 1 : 0);   // update() leaves G.wet set from the last frame's sand
    await page.evaluate(() => { window.__dd.touch.boost = false; });
  }
  const ok = kinds.cart >= 5 && kinds.crab >= 20 && kinds.drift >= 6 && kinds.umbrella >= 1 && /WAVE/.test(w2.label) && w2.score > w.score && w2.flags === w.flags && w2.done === 1 && r === w.flags + 1 && /CRANE/.test(r2) && dr.wade && !dr.boost;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} beach set pieces: ${kinds.cart} carts, ${kinds.crab} crabs, ${kinds.drift} drifts, ${kinds.umbrella} umbrellas; D by the deck said "${w2.label.trim()}" and scored ${w2.score - w.score}, elsewhere "${r2.trim()}" threw ${r - w.flags} red flag; sand slowed ${dr.wade ? 'the rider' : 'NOBODY'}, boost ${dr.boost ? 'DID NOT plow through' : 'plowed through'}`);
}
// Flaggers are scenery: riding straight past every one (phones cannot brake) costs no tire, and the paddle never reads STOP.
for (let lv = 0; lv < levels; lv++){
  if (!(await page.evaluate(i => !!window.__dd.LEVELS[i].haz.flagger, lv))) continue;
  await page.evaluate(i => window.__dd.startLevel(i), lv);
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const list = await page.evaluate(() => window.__dd.W.haz.filter(h => h.t === 'flagger').map(h => h.s));
  let hits = 0, stops = 0;
  for (const s of list){
    const t0 = await page.evaluate(s => { const d = window.__dd; d.G.explore = false; d.G.inv = 0; d.G.tires = 3; d.G.px = 0; d.G.ph = 0; d.ps = s - 2; return d.G.tires; }, s);
    await page.waitForFunction(s => window.__dd.ps > s + 1.5 || window.__dd.st !== 'play', s, { timeout: 20000 }).catch(() => {});
    const r = await page.evaluate(s => { const d = window.__dd, h = d.W.haz.find(z => z.t === 'flagger' && z.s === s); return { tires: d.G.tires, stop: h.mesh.userData.stop.visible }; }, s);
    if (r.tires < t0) hits++; if (r.stop) stops++;
  }
  const name = await page.evaluate(() => window.__dd.W.level.name), ok = !hits && !stops; if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} flaggers on ${name}: rode past ${list.length}, ${hits} cost a tire, ${stops} showed STOP`);
}
// Scenic Hwy's set pieces (levels/scenic-highway/action.js): a rider holding the left part of the lane (x = 0.6) gets past
// the first gawker group, riding gawkers, line crew and leaning pole without a crash, a rider in the middle of the lane
// (x = 2.6) hits the leaning pole, and a puddle splashes. Only the set pieces' own hazards are kept for this.
{
  const lv = await page.evaluate(() => window.__dd.ALL.findIndex(l => l.name === 'SCENIC HIGHWAY'));
  await page.evaluate(i => { const d = window.__dd; d.ALL[i]._ev = d.ALL[i].events; d.ALL[i].events = []; d.startLevel(i); }, lv);
  await page.waitForFunction(() => window.__dd.st === 'intro' && window.__dd.G.stTime > .5, null, { timeout: 60000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__dd.st === 'play', null, { timeout: 5000 }).catch(() => {});
  const plan = await page.evaluate(() => { const d = window.__dd, W = d.W; d.piles.forEach(p => { p.done = true; }); W.trucks.length = 0;
    W.haz = W.haz.filter(h => ['gawk', 'ride', 'pole', 'puddle'].includes(h.t) || (h.t === 'truck' && h.say) || (h.t === 'flagger' && h.d === .8 && W.sv.act.some(a => a.t === 'crew' && Math.abs(a.s - 24 - h.s) < 1)));
    const first = t => (W.sv.act.find(a => a.t === t) || {}).s; return { gawk:first('gawk'), ride:first('ride'), crew:first('crew'), pole:first('pole'), puddle:first('puddle') }; });
  const run = async (s0, s1, x) => {
    await page.evaluate(([s, x]) => { const d = window.__dd; d.G.explore = false; d.G.inv = 0; d.G.tires = 3; d.G.comp = 0; d.G.px = x; d.G.ph = 0; d.G.pv = 12; d.ps = s; }, [s0, x]);
    await page.waitForFunction(([s, x]) => { const d = window.__dd; d.G.px = x; d.G.ph = 0; return d.ps > s || d.st !== 'play'; }, [s1, x], { timeout: 60000, polling: 50 }).catch(() => {});
    return page.evaluate(() => ({ tires: window.__dd.G.tires, st: window.__dd.st }));
  };
  const bad = [];
  for (const k of ['gawk', 'ride', 'crew', 'pole']){ const s = plan[k]; if (s == null){ bad.push(k + ' missing'); continue; } const r = await run(s - (k === 'ride' ? 45 : 32), s + 4, .6); if (r.tires < 3) bad.push(`${k} at x 0.6 cost a tire`); }
  { const r = await run(plan.pole - 12, plan.pole + 2, 2.6); if (r.tires === 3) bad.push('the leaning pole did not stop a rider in the middle of the lane'); }
  { const h = await page.evaluate(s => window.__dd.W.haz.find(z => z.t === 'puddle' && Math.abs(z.s - s) < 10), plan.puddle);
    await run(h.s - 14, h.s + 1, h.x); const v = await page.evaluate(() => window.__dd.G.pv); if (v > 10.5) bad.push(`puddle did not slow the bike (${v.toFixed(1)} m/s)`); }
  await page.evaluate(i => { const L = window.__dd.ALL[i]; L.events = L._ev; delete L._ev; }, lv);
  if (bad.length) failed = true;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} Scenic set pieces: past gawkers, riding gawkers, line crew and leaning pole on the left of the lane, pole hits mid-lane, puddle slows${bad.length ? ': ' + bad.join('; ') : ''}`);
}
await browser.close();
if (errors.length){ failed = true; console.log('Page errors:\n  ' + errors.join('\n  ')); }
console.log(failed ? 'SMOKE FAILED' : 'SMOKE PASSED (screenshots in test-results/)');
process.exit(failed ? 1 : 0);
