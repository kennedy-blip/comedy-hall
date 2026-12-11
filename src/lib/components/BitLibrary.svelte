<script>
  import { hall, selectBit, addBit, addBitToActiveSet, bitTiming, can, setRbac, toast } from '../state/hall.svelte.js';

  let query = $state('');
  let filtered = $derived(
    hall.bits.filter((b) => {
      const q = query.toLowerCase();
      return !q || b.title.toLowerCase().includes(q) || b.tags.join(' ').toLowerCase().includes(q) || b.body.toLowerCase().includes(q);
    })
  );

  function create() {
    if (!can('unlimitedSets') && hall.bits.filter((b) => !b.setListId).length >= 12) {
      setRbac('pro');
      toast('Unlimited bit library is Pro — switched you up.', 'info');
    }
    addBit();
  }
</script>

<div class="col">
  <div class="row">
    <input class="input" bind:value={query} placeholder="Search bits, tags, lines…" aria-label="Search bits" />
    <button class="btn sm" onclick={create}>+ New bit</button>
  </div>

  <div class="bit-list">
    {#each filtered as bit (bit.id)}
      <button
        class="bit-card"
        class:on={hall.selectedBitId === bit.id}
        onclick={() => selectBit(bit.id)}
      >
        <div class="row" style="justify-content:space-between">
          <strong>{bit.title}</strong>
          <span class="mono tiny">{bitTiming(bit).toFixed(1)}s</span>
        </div>
        <div class="tiny clamp">{bit.body.slice(0, 96)}…</div>
        <div class="row" style="gap:4px; margin-top:2px">
          {#each bit.tags.slice(0, 3) as tag (tag)}<span class="tag">{tag}</span>{/each}
          <span class="mono tiny" style="margin-left:auto">{bit.words}w · {bit.laughLines} laughs</span>
        </div>
        <span
          class="add"
          role="button"
          tabindex="0"
          onclick={(e) => { e.stopPropagation(); addBitToActiveSet(bit.id); }}
          onkeydown={(e) => e.key === 'Enter' && addBitToActiveSet(bit.id)}
          aria-label={`Add ${bit.title} to set`}
        >+ set</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .bit-list { display: flex; flex-direction: column; gap: 7px; max-height: 52vh; overflow-y: auto; padding-right: 4px; }
  .bit-card {
    text-align: left;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--glass-brd);
    background: var(--glass);
    display: flex;
    flex-direction: column;
    gap: 4px;
    position: relative;
    transition: transform 160ms var(--ease-spring), border-color 160ms ease;
  }
  .bit-card:hover { transform: translateX(2px); border-color: color-mix(in srgb, var(--accent) 40%, var(--glass-brd)); }
  .bit-card.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 9%, var(--glass)); }
  .clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .add {
    position: absolute;
    right: 10px;
    bottom: 9px;
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--accent-2);
    border: 1px solid color-mix(in srgb, var(--accent-2) 35%, transparent);
    border-radius: 999px;
    padding: 2px 7px;
    opacity: 0;
    transition: opacity 160ms ease;
  }
  .bit-card:hover .add, .bit-card.on .add { opacity: 1; }
</style>
