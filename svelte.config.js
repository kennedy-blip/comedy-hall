import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** Pure ES2024 + Svelte 5. No TypeScript, ever. */
export default {
  preprocess: vitePreprocess(),
  compilerOptions: { runes: true }
};
