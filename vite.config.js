import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` writes ONE self-contained file, dist/index.html (three.js, CSS and
// any imported assets inlined). That file is what gets published to the Claude artifact.
// Share previews (og:image) need an absolute URL. SITE_URL (or Vercel's own production URL) fills it in;
// without one the path stays relative, which is fine for the artifact and local builds.
const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '');
// Visitor counts (Adam, Dec 2026: how many people come and from where, with no cookie banner): Vercel Web Analytics, one
// small script that sets no cookies and stores nothing on the device. Only the public site's production build gets the tag;
// the artifact and local builds have no /_vercel/ address to load it from, so they are left alone.
const count = process.env.VERCEL && process.env.VERCEL_ENV === 'production'
  ? '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}</script><script defer src="/_vercel/insights/script.js"></script>\n</head>' : '</head>';
const site = { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE%', host ? host.replace(/\/?$/, '/') : './').replace('</head>', count) };

// On the public site (Vercel sets VERCEL; SPLIT_MUSIC=1 does the same by hand) the three music tracks are separate
// hashed files beside index.html, fetched when their street needs them: a visitor downloads about 0.3 MB before the title
// shows instead of 2 MB. Everything else is still inlined, and without the flag (the artifact build) so is the music.
const split = !!(process.env.VERCEL || process.env.SPLIT_MUSIC);
// The single-file plugin forces every asset inline, so this runs after it and lets the mp3s out.
const music = { name: 'split-music', enforce: 'post', config(c){ if (split){ c.build.assetsInlineLimit = file => !/\.mp3$/.test(file); } } };

export default defineConfig({
  base: './',
  define: { __SITE__: JSON.stringify(host ? host.replace(/\/?$/, '/') : '') },   // the link in shared scores (ui/share.js)
  plugins: [site, viteSingleFile(), music],
  build: { target: 'es2020', assetsInlineLimit: () => true, chunkSizeWarningLimit: 5000 }
});
