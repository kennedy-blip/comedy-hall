import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Headless smoke-test bundle (IIFE) — not part of the shipped app.
export default defineConfig({
  plugins: [svelte()],
  resolve: { alias: { $lib: '/src/lib' } },
  build: {
    outDir: 'dist-harness',
    emptyOutDir: true,
    minify: false,
    cssCodeSplit: false,
    lib: { entry: 'src/main.js', formats: ['iife'], name: 'LaughLoomHarness', fileName: () => 'harness.js' }
  }
});
