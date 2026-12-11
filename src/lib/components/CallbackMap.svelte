<script>
  import { hall, activeSet, bitsForSet, can, setRbac, selectBit, toast } from '../state/hall.svelte.js';

  let set = $derived(activeSet());
  let bits = $derived(bitsForSet(set));

  let shared = $derived.by(() => {
    const out = [];
    for (let i = 0; i < bits.length; i++) {
      for (let j = i + 1; j < bits.length; j++) {
        const common = bits[i].tags.filter((t) => bits[j].tags.includes(t));
        if (common.length) out.push({ a: bits[i], b: bits[j], common });
      }
    }
    return out;
  });

  let echoes = $derived.by(() => {
    const all = hall.bits;
    const map = new Map();
    for (const bit of all) for (const tag of bit.tags) {
      if (!map.has(tag)) map.set(tag, []);
      map.get(tag).push(bit);
    }
    return [...map.entries()].filter(([, list]) => list.length > 1).sort((a, b) => b[1].length - a[1].length);
  });

  function gate() {
    if (!can('callbacks')) {
      setRbac('pro');
      toast('Callback matcher is Pro — switched you up (all features free).', 'info');
    }
  }
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div>
      <div class="eyebrow">CALLBACK MATCHER</div>
      <h3 style="font-size:18px; margin-top:3px">Shared tags echo across your set.</h3>
    </div>
    {#if !can('callbacks')}<button class="btn sm" onclick={gate}>Unlock with Pro</button>{/if}
  </div>

  <div class="grid-2">
    <div class="panel">
      <h3>Inside “{set.name}”</h3>
      {#if shared.length}
        <div class="col" style="gap:7px">
          {#each shared as pair (pair.a.id + pair.b.id)}
            <div class="pair">
              <div class="row" style="justify-content:space-between">
                <button class="link-strong" onclick={() => selectBit(pair.a.id)}>{pair.a.title}</button>
                <span class="tiny">↔</span>
                <button class="link-strong" onclick={() => selectBit(pair.b.id)}>{pair.b.title}</button>
              </div>
              <div class="row" style="gap:4px; margin-top:4px">
                {#each pair.common as tag (tag)}<span class="tag hit">{tag}</span>{/each}
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <p class="muted">No shared tags in this set yet. Add a callback by tagging a line in two bits.</p>
      {/if}
    </div>

    <div class="panel">
      <h3>Library echoes</h3>
      <div class="col" style="gap:6px; max-height:260px; overflow-y:auto">
        {#each echoes as [tag, list] (tag)}
          <div class="row" style="justify-content:space-between; font-size:11.5px; gap:8px">
            <span class="tag hit">{tag}</span>
            <span class="tiny" style="text-align:right">{list.map((b) => b.title).join(' · ')}</span>
          </div>
        {/each}
      </div>
      <div class="tiny" style="margin-top:8px">Callbacks land hardest twice: plant early, return late.</div>
    </div>
  </div>
</div>

<style>
  .pair { padding: 9px 10px; border-radius: 10px; background: var(--glass); border: 1px solid var(--glass-brd); }
  .link-strong { font-size: 12.5px; font-weight: 650; color: var(--ink); }
  .link-strong:hover { color: var(--accent); }
  .tag.hit { background: color-mix(in srgb, var(--warm) 14%, transparent); border-color: color-mix(in srgb, var(--warm) 34%, transparent); color: var(--warm); }
</style>
