<script>
  import { onMount } from 'svelte';
  import { hall, SHOWS, COMEDIANS, openDrawer, selectBit, toast } from '../state/hall.svelte.js';
  import { scoreVenue } from '../engines/seatSight.js';
  import { VENUE } from '../state/hall.svelte.js';

  let { onclose } = $props();
  let q = $state('');
  let input = $state(null);

  const seats = scoreVenue(VENUE);

  let results = $derived.by(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const out = [];
    for (const show of SHOWS) {
      if (show.title.toLowerCase().includes(term) || show.night.includes(term)) {
        out.push({ kind: 'show', label: show.title, sub: `${show.night} · ${show.time}`, run: () => { hall.selectedShowId = show.id; onclose(); } });
      }
    }
    for (const comic of COMEDIANS) {
      if (comic.name.toLowerCase().includes(term) || comic.style.join(' ').includes(term)) {
        out.push({ kind: 'comic', label: comic.name, sub: comic.style.join(' · '), run: () => { hall.selectedShowId = SHOWS[0].id; toast(`${comic.name} — open Tonight's lineup to view the profile.`, 'info'); onclose(); } });
      }
    }
    for (const bit of hall.bits) {
      if (bit.title.toLowerCase().includes(term) || bit.tags.join(' ').includes(term) || bit.body.toLowerCase().includes(term)) {
        out.push({ kind: 'bit', label: bit.title, sub: bit.tags.join(' · '), run: () => { selectBit(bit.id); openDrawer('studio'); onclose(); } });
      }
    }
    for (const seat of seats) {
      if (seat.id.toLowerCase().includes(term)) {
        out.push({ kind: 'seat', label: seat.id, sub: `sightline ${seat.score.toFixed(1)}`, run: () => { hall.seatSelection = [seat.id]; toast(`${seat.id} selected.`, 'ok'); onclose(); } });
      }
    }
    return out.slice(0, 9);
  });

  onMount(() => {
    setTimeout(() => input?.focus(), 30);
  });

  function onKey(e) {
    if (e.key === 'Escape') onclose();
    if (e.key === 'Enter' && results[0]) results[0].run();
  }
</script>

<div class="drawer-layer" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="drawer" style="max-width:520px; height:auto" role="dialog" aria-label="Search the hall">
    <div style="padding:14px">
      <input
        class="input"
        style="height:46px; font-size:15px"
        bind:this={input}
        bind:value={q}
        onkeydown={onKey}
        placeholder="Search shows, comics, bits, seats…"
        aria-label="Search"
      />
      <div class="col" style="gap:4px; margin-top:10px">
        {#each results as r, i (r.kind + r.label + i)}
          <button class="result" onclick={r.run}>
            <span class="badge idle" style="font-size:8px">{r.kind}</span>
            <span style="flex:1; text-align:left">{r.label}</span>
            <span class="tiny">{r.sub}</span>
          </button>
        {/each}
        {#if q && !results.length}<div class="muted" style="padding:8px">No matches in the demo hall.</div>{/if}
        {#if !q}<div class="tiny" style="padding:8px">Try “airline”, “loft”, “R1C3”, or a comic's name. <span class="kbd">Esc</span> closes.</div>{/if}
      </div>
    </div>
  </div>
</div>

<style>
  .result {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    border: 1px solid var(--glass-brd);
    background: var(--glass);
    font-size: 12.5px;
  }
  .result:hover { background: var(--glass-2); }
</style>
