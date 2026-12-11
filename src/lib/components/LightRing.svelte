<script>
  let { elapsed = 0, slotSeconds = 300 } = $props();
  let pct = $derived(Math.max(0, Math.min(100, (elapsed / slotSeconds) * 100)));
</script>

<div class="light-ring" aria-hidden="true">
  <i style={`width:${pct}%`}></i>
</div>
<style>
  .light-ring i { box-shadow: 0 0 18px currentColor; }
</style>
