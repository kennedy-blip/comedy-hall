<script>
  let { show, active = false, onselect } = $props();
  const day = $derived(new Date(show.night + 'T20:00:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }));
</script>

<button class="show-card" class:on={active} onclick={() => onselect?.(show.id)}>
  <h3>{show.title}</h3>
  <span class="when">{day} · {show.time}</span>
  <span class="tagline">{show.tagline}</span>
</button>
