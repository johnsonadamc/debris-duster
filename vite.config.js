import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` writes ONE self-contained file, dist/index.html (three.js, CSS and
// any imported assets inlined). That file is what gets published to the Claude artifact.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2020', assetsInlineLimit: () => true, chunkSizeWarningLimit: 5000 }
});
