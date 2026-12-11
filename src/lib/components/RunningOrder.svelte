<script>
  import { hall, applyOverrideOrder, bucketCallNext, toast } from '../state/hall.svelte.js';
  import { comedianById } from '../data/demoHall.js';

  let overrides = $state([]);
  let base = $derived(hall.bucket.draw?.order || hall.bucket.signups.map((s) => s.name));

  $effect(() => {
    overrides = hall.bucket.overrides.length ? hall.bucket.overrides.slice() : base.slice();
  });

  let dragIndex = $state(null);

  function onDragStart(i) {
    dragIndex = i;
  }
  function onDrop(i) {
    if (dragIndex === null || dragIndex === i) return;
    const next = overrides.slice();
    const [moved] = next.splice(dragIndex, 1);
    next.splice(i, 0, moved);
    overrides = next;
    dragIndex = null;
    applyOverrideOrder(next);
  }
  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= overrides.length) return;
    const next = overrides.slice();
    [next[i], next[j]] = [next[j], next[i]];
    overrides = next;
    applyOverrideOrder(next);
  }
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div class="label" style="margin:0">Host running order — drag to reorder</div>
    <button class="btn sm" onclick={bucketCallNext}>📣 Send bucket call</button>
  </div>

  <div class="order-list">
    {#each overrides as name, i (name + i)}
      <div
        class="order-row"
        draggable="true"
        ondragstart={() => onDragStart(i)}
        ondragover={(e) => e.preventDefault()}
        ondrop={() => onDrop(i)}
        role="listitem"
      >
        <span class="handle" aria-hidden="true">⠿</span>
        <span class="num mono">{i + 1}</span>
        <span class="name">{name}</span>
        <span class="row" style="gap:4px">
          <button class="mini" onclick={() => move(i, -1)} aria-label="Move up">↑</button>
          <button class="mini" onclick={() => move(i, 1)} aria-label="Move down">↓</button>
        </span>
      </div>
    {/each}
  </div>

  <div class="honest">
    Overrides are last-writer-wins per field via HLC. The original seeded order stays visible in the Admin Inspector.
  </div>
</div>

<style>
  .order-list { display: flex; flex-direction: column; gap: 6px; }
  .order-row {
    display: grid;
    grid-template-columns: 20px 24px 1fr auto;
    gap: 8px;
    align-items: center;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--glass);
    border: 1px solid var(--glass-brd);
    cursor: grab;
  }
  .order-row:active { cursor: grabbing; }
  .handle { color: var(--ink-faint); letter-spacing: -2px; }
  .num { color: var(--ink-faint); font-size: 11px; }
  .name { font-size: 13px; }
  .mini {
    width: 24px; height: 24px; border-radius: 7px;
    border: 1px solid var(--glass-brd);
    color: var(--ink-dim); font-size: 11px;
  }
  .mini:hover { background: var(--glass-2); color: var(--ink); }
</style>
