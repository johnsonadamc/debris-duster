import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` writes ONE self-contained file, dist/index.html (three.js, CSS and
// any imported assets inlined). That file is what gets published to the Claude artifact.
// Share previews (og:image) need an absolute URL. SITE_URL (or Vercel's own production URL) fills it in;
// without one the path stays relative, which is fine for the artifact and local builds.
const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '');
const site = { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE%', host ? host.replace(/\/?$/, '/') : './') };

export default defineConfig({
  base: './',
  define: { __SITE__: JSON.stringify(host ? host.replace(/\/?$/, '/') : '') },   // the link in shared scores (ui/share.js)
  plugins: [site, viteSingleFile()],
  build: { target: 'es2020', assetsInlineLimit: () => true, chunkSizeWarningLimit: 5000 }
});
