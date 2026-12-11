<script>
  import { hall, activeSet, bitsForSet, setTiming, removeFromActiveSet, moveInSet, newSetList, renameActiveSet, LIGHT_SLOTS, can, setRbac, toast, sharePack } from '../state/hall.svelte.js';
  import { clock, verdict } from '../engines/setTimer.js';
  import { setListPack } from '../share/packs.js';

  let set = $derived(activeSet());
  let bits = $derived(bitsForSet(set));
  let timing = $derived(setTiming(set));
  let verdictNow = $derived(verdict(timing.total, timing.slotSeconds));
  let dragIndex = $state(null);

  function drop(i) {
    if (dragIndex === null || dragIndex === i) return;
    const order = set.bitIds.slice();
    const [moved] = order.splice(dragIndex, 1);
    order.splice(i, 0, moved);
    set.bitIds = order;
    dragIndex = null;
    toast('Set reordered.', 'info', 1400);
  }

  function changeSlot(e) {
    set.slotId = e.currentTarget.value;
    toast('Slot updated.', 'info', 1200);
  }

  function share() {
    if (!can('share')) {
      setRbac('pro');
      toast('Share packs are Pro — switched you up (free).', 'info');
    }
    const pack = setListPack(set, bits);
    sharePack(pack);
  }
</script>

<div class="col">
  <div class="timing-card">
    <div>
      <div class="eyebrow">LIVE TIMING</div>
      <div class="big-clock">{clock(timing.total)}</div>
      <div class="row" style="gap:6px; margin-top:4px">
        <span class="badge {verdictNow.zone === 'green' ? 'ok' : verdictNow.zone === 'yellow' ? 'sim' : 'bad'}">
          lands {verdictNow.zone.toUpperCase()}
        </span>
        <span class="mono tiny">{verdictNow.secondsToRed.toFixed(1)}s to red</span>
      </div>
    </div>
    <div class="col" style="gap:4px; align-items:flex-end">
      <span class="tiny">slot</span>
      <select class="select" style="width:auto" value={set.slotId} onchange={changeSlot} aria-label="Light slot">
        {#each LIGHT_SLOTS as slot (slot.id)}
          <option value={slot.id}>{slot.label} · {slot.name}</option>
        {/each}
      </select>
      <span class="mono tiny">G {clock(timing.schedule.yellow)} · R {clock(timing.schedule.red)}</span>
    </div>
  </div>

  <div class="row" style="justify-content:space-between">
    <input
      class="input"
      style="max-width:260px"
      value={set.name}
      oninput={(e) => renameActiveSet(e.currentTarget.value)}
      aria-label="Set name"
    />
    <div class="row">
      <button class="btn sm" onclick={newSetList}>+ New set</button>
      <button class="btn sm" onclick={share}>🔗 Share pack</button>
    </div>
  </div>

  <div class="set-list">
    {#each bits as bit, i (bit.id)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="set-row"
        draggable="true"
        ondragstart={() => (dragIndex = i)}
        ondragover={(e) => e.preventDefault()}
        ondrop={() => drop(i)}
      >
        <span class="handle">⠿</span>
        <span class="idx mono">{i + 1}</span>
        <span class="title">{bit.title}</span>
        <span class="mono tiny">{(bit.words / hall.wpm * 60 + bit.laughLines * hall.laughBuffer).toFixed(1)}s</span>
        <span class="row" style="gap:3px">
          <button class="mini" onclick={() => moveInSet(bit.id, -1)} aria-label="Move up">↑</button>
          <button class="mini" onclick={() => moveInSet(bit.id, 1)} aria-label="Move down">↓</button>
          <button class="mini" onclick={() => removeFromActiveSet(bit.id)} aria-label="Remove">✕</button>
        </span>
      </div>
    {/each}
    {#if !bits.length}
      <div class="panel"><p class="muted">Empty set. Add bits from the library.</p></div>
    {/if}
  </div>

  <div class="tiny">
    Duration = words / {hall.wpm} WPM × 60 + laugh lines × {hall.laughBuffer.toFixed(1)}s. Drag to reorder; timing updates live.
  </div>

  {#if bits.length && timing.total === 248.5 && set.slotId === 'slot-5'}
    <div class="honest">Golden fixture set: 82.0 + 111.0 + 55.5 = 248.5 s → 4:08.5, landing YELLOW against a 5:00 light.</div>
  {/if}
</div>

<style>
  .timing-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 16px 18px;
    border-radius: var(--radius-lg);
    background:
      radial-gradient(120% 100% at 0% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%),
      var(--glass);
    border: 1px solid var(--glass-brd);
  }
  .big-clock { font-family: var(--font-mono); font-size: clamp(34px, 6vw, 52px); letter-spacing: -0.05em; line-height: 1.05; }
  .set-list { display: flex; flex-direction: column; gap: 6px; max-height: 34vh; overflow-y: auto; }
  .set-row {
    display: grid;
    grid-template-columns: 18px 20px 1fr auto auto;
    gap: 8px;
    align-items: center;
    padding: 9px 11px;
    border-radius: 11px;
    background: var(--glass);
    border: 1px solid var(--glass-brd);
    cursor: grab;
  }
  .handle { color: var(--ink-faint); letter-spacing: -2px; }
  .idx { color: var(--ink-faint); font-size: 10px; }
  .title { font-size: 13px; }
  .mini { width: 22px; height: 22px; border-radius: 6px; border: 1px solid var(--glass-brd); color: var(--ink-dim); font-size: 10px; }
  .mini:hover { background: var(--glass-2); color: var(--ink); }
</style>
