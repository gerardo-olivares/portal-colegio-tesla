import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, Vite corre en :5173 y reenvía /api al backend de Express en :3000.
// En producción, Express sirve la carpeta dist/ y la API desde el mismo dominio.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
