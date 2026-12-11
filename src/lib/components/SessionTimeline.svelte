<script>
  let { durationMs = 0, events = [], frames = null, height = 62 } = $props();
  let bars = $derived(
    events.map(([s, e]) => ({
      left: durationMs ? (s / durationMs) * 100 : 0,
      width: durationMs ? Math.max(0.5, ((e - s) / durationMs) * 100) : 0
    }))
  );
  let path = $derived.by(() => {
    if (!frames?.length) return '';
    const n = frames.length;
    const pts = frames.map((db, i) => {
      const x = (i / Math.max(1, n - 1)) * 100;
      const y = 100 - ((Math.max(-80, Math.min(0, db)) + 80) / 80) * 100;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    });
    return 'M' + pts.join(' L');
  });
</script>

<div class="timeline" style={`height:${height}px`}>
  {#if path}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={path} fill="none" stroke="rgba(167,139,250,.55)" stroke-width="0.7" vector-effect="non-scaling-stroke" />
    </svg>
  {/if}
  {#each bars as bar, i (i)}
    <span class="evt" style={`left:${bar.left}%; width:${bar.width}%`} title="laugh event"></span>
  {/each}
</div>

<style>
  .timeline {
    position: relative;
    border-radius: 8px;
    background: color-mix(in srgb, var(--bg-3) 60%, transparent);
    border: 1px solid var(--glass-brd);
    overflow: hidden;
  }
  .timeline svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .evt {
    position: absolute;
    top: 0;
    bottom: 0;
    background: linear-gradient(180deg, color-mix(in srgb, var(--warm) 42%, transparent), color-mix(in srgb, var(--warm) 10%, transparent));
    border-left: 1px solid color-mix(in srgb, var(--warm) 55%, transparent);
    min-width: 2px;
  }
</style>
