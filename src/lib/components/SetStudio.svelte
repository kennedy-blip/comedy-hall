<script>
  import GlassDrawer from './GlassDrawer.svelte';
  import BitLibrary from './BitLibrary.svelte';
  import BitEditor from './BitEditor.svelte';
  import SetBuilder from './SetBuilder.svelte';
  import CallbackMap from './CallbackMap.svelte';
  import LaughMeter from './LaughMeter.svelte';
  import { hall, closeDrawer, activeSet, bitsForSet, startMeter, stopMeter, saveSession, selectBit, setWpm, can, setRbac, toast } from '../state/hall.svelte.js';
  import { clock } from '../engines/setTimer.js';
  import { setTiming } from '../state/hall.svelte.js';

  let tab = $state('library');
  let rehearsalBitId = $state(null);
  let timing = $derived(setTiming(activeSet()));
  let bits = $derived(bitsForSet(activeSet()));
  let rehearsalBit = $derived(hall.bits.find((b) => b.id === rehearsalBitId) || bits[0] || hall.bits[0]);

  async function toggleMeter() {
    if (hall.meter.live) await stopMeter();
    else await startMeter();
  }

  async function save() {
    const frames = hall.meter.frames;
    await saveSession(`Rehearsal · ${rehearsalBit?.title || 'set'}`, frames, {
      bitId: rehearsalBit?.id || null,
      kind: 'rehearsal'
    });
  }
</script>

<GlassDrawer
  title="SET-LOOM"
  sub={`Set writing studio · ${hall.wpm} WPM · ${hall.laughBuffer.toFixed(1)}s laugh buffer`}
  onclose={closeDrawer}
>
  {#snippet actions()}
    <span class="badge ok">{clock(timing.total)} · {timing.bits.length} bits</span>
    <span class="badge idle">lands {timing.total > timing.slotSeconds ? 'OVER' : 'in slot'}</span>
  {/snippet}

  <div class="col">
    <div class="row" style="justify-content:space-between">
      <div class="row">
        <button class="btn sm" class:primary={tab === 'library'} onclick={() => (tab = 'library')}>Bit library</button>
        <button class="btn sm" class:primary={tab === 'set'} onclick={() => (tab = 'set')}>Set builder</button>
        <button class="btn sm" class:primary={tab === 'callbacks'} onclick={() => (tab = 'callbacks')}>Callbacks</button>
        <button class="btn sm" class:primary={tab === 'rehearse'} onclick={() => (tab = 'rehearse')}>Rehearse</button>
      </div>
      <div class="row" style="gap:6px">
        <label class="tiny" for="wpm">WPM</label>
        <input
          id="wpm"
          class="input"
          type="number"
          min="80"
          max="200"
          style="width:74px; height:32px; padding:4px 8px"
          value={hall.wpm}
          oninput={(e) => setWpm(e.currentTarget.value)}
        />
      </div>
    </div>

    {#if tab === 'library'}
      <div class="studio-grid">
        <BitLibrary />
        <BitEditor bitId={hall.selectedBitId} />
      </div>
    {:else if tab === 'set'}
      <SetBuilder />
    {:else if tab === 'callbacks'}
      <CallbackMap />
    {:else}
      <div class="studio-grid">
        <div class="col">
          <div class="panel col">
            <h3>Rehearsal bit</h3>
            <select class="select" bind:value={rehearsalBitId} aria-label="Rehearsal bit">
              {#each hall.bits as bit (bit.id)}
                <option value={bit.id}>{bit.title}</option>
              {/each}
            </select>
            <div class="row">
              <button class="btn primary" onclick={toggleMeter}>{hall.meter.live ? '■ Stop' : '🎙 Rehearse with mic'}</button>
              <button class="btn" onclick={save} disabled={!hall.meter.frames.length}>Save session</button>
            </div>
            <div class="tiny">
              {hall.meter.mode === 'demo'
                ? 'SIMULATOR ACTIVE — generated demo crowd. Grant mic in the Gatekeeper for the real room.'
                : hall.meter.mode === 'mic'
                  ? 'Microphone ACTIVE — energy-based laugh detection.'
                  : 'Mic idle.'}
            </div>
            {#if rehearsalBit}
              <div class="honest">
                {rehearsalBit.title} · {rehearsalBit.words} words · {rehearsalBit.laughLines} laugh lines · lands at {clock(timing.total)}
              </div>
            {/if}
          </div>
          <div class="panel">
            <h3>Set under rehearse</h3>
            <div class="col" style="gap:5px">
              {#each bits as b (b.id)}
                <button class="row" style="justify-content:space-between; font-size:12px; text-align:left" onclick={() => { rehearsalBitId = b.id; selectBit(b.id); }}>
                  <span>{b.title}</span>
                  <span class="mono tiny">{b.words}w</span>
                </button>
              {/each}
              {#if !bits.length}<span class="muted">No bits in the active set.</span>{/if}
            </div>
          </div>
        </div>
        <LaughMeter height={200} />
      </div>
    {/if}
  </div>
</GlassDrawer>

<style>
  .studio-grid {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 14px;
    align-items: start;
  }
  @media (max-width: 820px) {
    .studio-grid { grid-template-columns: 1fr; }
  }
</style>
