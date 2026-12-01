import { defineConfig } from 'vite';

// Every page is listed here.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: { main: 'index.html', star: 'star.html', birth: 'birth.html', death: 'death.html' },
    },
  },
});
