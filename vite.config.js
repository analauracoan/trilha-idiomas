import { defineConfig } from 'vite';

// base relativa: funciona em https://usuario.github.io/nome-do-repositorio/ sem configurar nada.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 }
});
