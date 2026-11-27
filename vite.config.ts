import { defineConfig } from 'vite';

export default defineConfig({
  base: './',   // rutas relativas: funciona en cualquier subdirectorio del servidor
  server: {
    port: 3001,
    open: false
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    emptyOutDir: true
  }
});

