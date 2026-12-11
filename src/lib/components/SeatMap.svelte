<script>
  import { scoreVenue, bestSeats } from '../engines/seatSight.js';

  let { venue, selected = [], onselect, booked = [], showScores = true, interactive = true } = $props();

  const seats = $derived(scoreVenue(venue));
  const best = $derived(new Set(bestSeats(venue, 4).map((s) => s.id)));
  const rows = $derived(
    venue.rows.map((row) => ({
      row: row.row,
      seats: seats.filter((s) => s.row === row.row)
    }))
  );
  function scoreOf(id) {
    return seats.find((s) => s.id === id)?.score ?? 0;
  }
</script>

<div class="seatmap" role="group" aria-label="Seat map with sightline scores">
  <div class="stage-bar">S T A G E · center axis</div>

  {#each rows as row (row.row)}
    <div class="seat-row">
      <span class="aisle-label">R{row.row}</span>
      {#each row.seats as seat (seat.id)}
        <button
          class="seat"
          class:selected={selected.includes(seat.id)}
          class:best={best.has(seat.id)}
          class:booked={booked.includes(seat.id)}
          disabled={!interactive}
          onclick={() => onselect?.(seat.id)}
          title={`${seat.id} · sightline ${seat.score.toFixed(1)}${best.has(seat.id) ? ' · Best-seat pick' : ''}`}
          aria-pressed={selected.includes(seat.id)}
        >
          {#if showScores}
            <span class="score">{seat.score.toFixed(0)}</span>
          {/if}
          <span>{seat.col}</span>
        </button>
      {/each}
      <span class="aisle-label">R{row.row}</span>
    </div>
  {/each}

  <div class="legend">
    <span><i class="dot best"></i> Best seat (SEAT-SIGHT)</span>
    <span><i class="dot sel"></i> Selected</span>
    <span><i class="dot"></i> Available</span>
    <span class="mono">★ = top-4 recommendation · numbers are sightline scores</span>
  </div>
</div>

<style>
  .legend {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 14px;
    font-size: 9.5px;
    color: var(--ink-faint);
    letter-spacing: 0.04em;
  }
  .legend span { display: inline-flex; align-items: center; gap: 5px; }
  .dot { width: 9px; height: 9px; border-radius: 3px; background: var(--seat); border: 1px solid var(--glass-brd); display: inline-block; }
  .dot.sel { background: var(--accent); border-color: transparent; }
  .dot.best { background: transparent; border-color: var(--warm); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--warm) 50%, transparent); }
  .seat { flex-direction: column; gap: 0; }
  .seat .score { font-size: 7px; line-height: 1; opacity: 0.7; }
</style>
