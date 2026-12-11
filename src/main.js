import { mount } from 'svelte';
import './app.css';
import Page from './routes/+page.svelte';

const app = mount(Page, { target: document.getElementById('app') });

// Offline hall shell: production only, so HMR is untouched in dev.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}

export default app;
