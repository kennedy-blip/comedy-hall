<script>
  import { hall, updateBit, deleteBit, bitTiming, addBitToActiveSet, setLaughBuffer, toast } from '../state/hall.svelte.js';

  let { bitId } = $props();
  let bit = $derived(hall.bits.find((b) => b.id === bitId));
  let sentences = $derived(bit ? bit.body.split(/(?<=[.!?])\s+/).filter(Boolean) : []);
  let markers = $derived(bit?.laughMarker || {});
  let seconds = $derived(bit ? bitTiming(bit) : 0);

  function setBody(value) {
    const words = (value.trim().match(/\S+/g) || []).length;
    updateBit(bit.id, { body: value, words });
  }

  function toggleMarker(i) {
    const next = { ...(bit.laughMarker || {}) };
    next[i] = !next[i];
    const count = Object.values(next).filter(Boolean).length;
    updateBit(bit.id, { laughMarker: next, laughLines: count });
  }

  function setTags(value) {
    updateBit(bit.id, { tags: value.split(',').map((t) => t.trim()).filter(Boolean) });
  }
</script>

{#if bit}
  <div class="panel col">
    <div class="row" style="justify-content:space-between">
      <div class="label" style="margin:0">Bit editor</div>
      <span class="badge ok">{seconds.toFixed(1)}s · {bit.laughLines} laugh lines</span>
    </div>

    <input class="input" value={bit.title} oninput={(e) => updateBit(bit.id, { title: e.currentTarget.value })} aria-label="Bit title" />

    <textarea class="textarea" style="min-height:160px" value={bit.body} oninput={(e) => setBody(e.currentTarget.value)} aria-label="Bit body"></textarea>

    <div class="row" style="justify-content:space-between">
      <span class="mono tiny">{bit.words} words · {bit.laughLines} laughs · {bitTiming(bit).toFixed(1)}s @ {hall.wpm} WPM</span>
      <span class="tiny">tap a line to mark a laugh</span>
    </div>

    <div class="sentence-list">
      {#each sentences as sentence, i (i)}
        <button class="sentence" class:marked={markers[i]} onclick={() => toggleMarker(i)}>
          <span class="mark">{markers[i] ? '😄' : '○'}</span>
          <span>{sentence}</span>
        </button>
      {/each}
    </div>

    <div class="field">
      <label class="label" for="tags">Tags</label>
      <input id="tags" class="input" value={bit.tags.join(', ')} oninput={(e) => setTags(e.currentTarget.value)} placeholder="travel, callback" />
    </div>

    <div class="row">
      <button class="btn sm primary" onclick={() => addBitToActiveSet(bit.id)}>+ Add to set</button>
      <button class="btn sm" onclick={() => setLaughBuffer(hall.laughBuffer === 2.5 ? 3.5 : 2.5)}>
        Laugh buffer {hall.laughBuffer.toFixed(1)}s
      </button>
      <button class="btn sm ghost" onclick={() => { deleteBit(bit.id); toast('Bit deleted.', 'info'); }}>Delete</button>
    </div>
  </div>
{:else}
  <div class="panel"><p class="muted">Select a bit to edit it.</p></div>
{/if}

<style>
  .sentence-list { display: flex; flex-direction: column; gap: 5px; max-height: 200px; overflow-y: auto; padding-right: 4px; }
  .sentence {
    display: flex;
    gap: 8px;
    text-align: left;
    font-size: 12px;
    line-height: 1.5;
    color: var(--ink-dim);
    padding: 6px 8px;
    border-radius: 8px;
    border: 1px solid transparent;
    transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
  }
  .sentence:hover { background: var(--glass); color: var(--ink); }
  .sentence.marked { background: color-mix(in srgb, var(--warm) 9%, transparent); border-color: color-mix(in srgb, var(--warm) 26%, transparent); color: var(--ink); }
  .sentence .mark { flex: none; font-size: 11px; }
</style>
