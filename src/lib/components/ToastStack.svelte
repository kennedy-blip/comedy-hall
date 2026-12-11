<script>
  import { hall } from '../state/hall.svelte.js';
</script>

<div class="toast-stack" aria-live="polite">
  {#each hall.toasts as t (t.id)}
    <div class="toast {t.kind}">
      <span>{t.kind === 'ok' ? '✔' : t.kind === 'warn' ? '⚠' : t.kind === 'bad' ? '✖' : t.kind === 'sim' ? '◉' : '•'}</span>
      <span>{t.message}</span>
    </div>
  {/each}
</div>
