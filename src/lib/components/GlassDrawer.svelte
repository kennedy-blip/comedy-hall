<script>
  let { title, sub = '', wide = false, onclose, children, actions } = $props();
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="drawer-layer" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose?.()}>
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <section class="drawer" class:wide role="dialog" aria-modal="true" aria-label={title} tabindex="-1">
    <header class="drawer-head">
      <div>
        <h2>{title}</h2>
        {#if sub}<div class="sub">{sub}</div>{/if}
      </div>
      <div class="chrome-spacer"></div>
      {#if actions}{@render actions()}{/if}
      <button class="close-x" onclick={() => onclose?.()} aria-label="Close">✕</button>
    </header>
    <div class="drawer-body">
      {@render children?.()}
    </div>
  </section>
</div>

<style>
  .drawer.wide { width: min(1120px, 100%); }
</style>
