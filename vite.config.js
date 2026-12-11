import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// 0.0% TypeScript invariant: this project has no *.ts / *.tsx / tsconfig.json.
export default defineConfig({
  // GitHub Pages serves project sites from a sub-path; VITE_BASE keeps one build config.
  base: process.env.VITE_BASE || '/',
  plugins: [svelte()],
  resolve: { alias: { $lib: '/src/lib' } },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    hmr: { clientPort: 443 }
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 }
});
