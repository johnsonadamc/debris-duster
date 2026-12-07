// Full-screen play on phones (Adam: no browser bars under the game).
// Three cases:
//   installed to the home screen (manifest.webmanifest + the apple-mobile-web-app tags in index.html):
//     the phone opens the game with no browser bars at all. This is the only way on an iPhone.
//   Android and iPad browsers: the first tap asks the browser for full screen.
//   iPhone browsers: sites cannot hide the bars, so the title card shows `installHint()` once.
// None of it runs inside a frame (the Claude artifact) or on a desktop.
let framed = true; try { framed = window.top !== window; } catch (e) {}
const touch = matchMedia('(hover:none)').matches;
export const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const root = document.documentElement;
const ask = root.requestFullscreen || root.webkitRequestFullscreen;
const HINT_KEY = 'dd3_fshint';
// iPhone browsers (Safari, Chrome and the rest are all WebKit there) cannot go full screen from a page, whatever
// their APIs claim, so they are picked out by name.
const iphone = /iPhone|iPod/.test(navigator.userAgent);

// Installed: tell the stylesheet, and on an iPhone give it the real screen height (see html.installed in styles.css).
if (installed){
  root.classList.add('installed');
  if (iphone){
    const fit = () => root.style.setProperty('--app-h', (matchMedia('(orientation:portrait)').matches ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width)) + 'px');
    fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
  }
}
if (touch && !framed && !installed && !iphone && ask){
  // pointerup is the event that counts as a real tap for touch; the game's own buttons act on pointerdown.
  const go = () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try { const p = ask.call(root, { navigationUI:'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  };
  window.addEventListener('pointerup', go, { capture:true, once:true });
}

// One short line for the title card, iPhone browsers only, on the player's first three visits.
let counted = false;
export function installHint(){
  if (!iphone || framed || installed) return '';
  let n = 0; try { n = +localStorage.getItem(HINT_KEY) || 0; } catch (e) {}
  if (!counted){ counted = true; try { localStorage.setItem(HINT_KEY, n + 1); } catch (e) {} n++; }
  if (n > 3) return '';
  return '<p class="dim fs">FULL SCREEN: TAP SHARE, THEN<br>ADD TO HOME SCREEN</p>';
}
