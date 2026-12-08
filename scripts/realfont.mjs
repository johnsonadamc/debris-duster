// The sandbox cannot reach Google Fonts, so headless shots fall back to a plain monospace that is much NARROWER than the
// game's real font (Press Start 2P is a full em per letter). Layout that fits in a fallback shot can wrap on a real
// phone. useRealFont(page) answers the Google Fonts stylesheet with the same font from node_modules
// (@fontsource/press-start-2p, a dev dependency used only by these scripts), so shots match what players see.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export async function useRealFont(page){
  let css = '';
  try { const f = readFileSync(require.resolve('@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')); css = `@font-face{font-family:"Press Start 2P";font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${f.toString('base64')}) format("woff2")}`; }
  catch (e) { console.log('real font not installed (npm i): shots use the narrower fallback font'); }
  await page.route(/fonts\.googleapis/, r => r.fulfill({ body: css, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' } }));
  await page.route(/fonts\.gstatic/, r => r.fulfill({ body: '', contentType: 'text/css' }));
}
