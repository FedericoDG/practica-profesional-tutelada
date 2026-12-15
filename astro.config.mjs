import { defineConfig } from 'astro/config';

// Sitio 100% estatico: sin islas, sin runtime de framework, sin peticiones a terceros.
export default defineConfig({
  output: 'static',
  compressHTML: true,
  build: {
    inlineStylesheets: 'always',
  },
});
