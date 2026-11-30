import { defineConfig } from 'vite';

// Every page is listed here.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: { main: 'index.html', death: 'death.html' },
    },
  },
});
