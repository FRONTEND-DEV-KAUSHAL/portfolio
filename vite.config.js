import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import blog from './blog/build.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), blog()],
  build: {
    rollupOptions: {
      // /services/ and /demo/ pages are plain HTML pages: no React is shipped to them.
      input: {
        main: 'index.html',
        services: 'services/index.html',
        textile: 'demo/textile/index.html',
        export: 'demo/export/index.html',
      },
    },
  },
});
