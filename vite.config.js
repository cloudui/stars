import { defineConfig } from 'vite';
import { PAGES, sitePlugin, cssOrderPlugin } from './site.js';

// Pages are listed in site.js, which also writes their shared head tags and nav.
export default defineConfig({
  base: './',
  plugins: [sitePlugin(), cssOrderPlugin()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.keys(PAGES).map((f) => [f === 'index.html' ? 'main' : f.replace('.html', ''), f])),
    },
  },
});
