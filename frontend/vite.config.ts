import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/identify': {
        target: 'http://localhost:7200',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:7200',
        changeOrigin: true,
      },
    },
  },
});
