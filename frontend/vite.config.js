import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5200',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5200',
        changeOrigin: true,
      },
      '/sitemap.xml': { target: 'http://localhost:5200', changeOrigin: true },
      '/robots.txt': { target: 'http://localhost:5200', changeOrigin: true },
      '/llms.txt': { target: 'http://localhost:5200', changeOrigin: true },
    },
  },
});
