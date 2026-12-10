// The share preview picture (og:image), 1200x630: a still of the game with the title in the real font.
//   node scripts/ogcard.mjs <still.png> [out.jpg]
// Link previews are cached by the sites that show them (Reddit keeps its copy per post), so when the picture changes
// give it a NEW file name in public/ and in index.html's og:image / twitter:image.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [src, out = 'public/og-sunset.jpg'] = process.argv.slice(2);
if (!src){ console.log('usage: node scripts/ogcard.mjs <still.png> [out.jpg]'); process.exit(1); }
const b64 = f => readFileSync(f).toString('base64');
const font = b64(require.resolve('@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2'));
const html = `<style>
@font-face{font-family:P;src:url(data:font/woff2;base64,${font}) format("woff2")}
*{margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:P;background:#000}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,8,30,.0) 45%,rgba(20,8,30,.55) 100%)}
.t{position:absolute;left:44px;bottom:98px;font-size:56px;line-height:1.18;color:#ffc629;text-shadow:5px 5px 0 #a8480c,0 0 22px rgba(0,0,0,.55)}
.s{position:absolute;left:46px;bottom:44px;font-size:21px;color:#fff;text-shadow:3px 3px 0 #000;display:flex;align-items:center;gap:18px}
.b{background:#ffc629;color:#1b1020;text-shadow:none;padding:7px 9px 5px 11px}
</style><img src="data:image/png;base64,${b64(src)}"><div class="sh"></div>
<div class="t">PENSACOLA<br>PICKUP</div><div class="s">FLAG THE STORM DEBRIS <span class="b">BETA</span></div>`;
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
writeFileSync(out, await pg.screenshot({ type: 'jpeg', quality: 88 }));
await br.close(); console.log('wrote', out);
