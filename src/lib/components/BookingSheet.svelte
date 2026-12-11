<script>
  import { hall, bookSelected, toggleSeat, can, setRbac, toast } from '../state/hall.svelte.js';
  import { seatReasons } from '../engines/seatSight.js';
  import { scoreVenue, bestSeats } from '../engines/seatSight.js';

  let { venue, show } = $props();

  const seats = $derived(scoreVenue(venue));
  const selectedSeats = $derived(seats.filter((s) => hall.seatSelection.includes(s.id)));
  const best = $derived(bestSeats(venue, 4));

  function pickBest() {
    if (!can('seatsRecommend')) {
      setRbac('pro');
      toast('SEAT-SIGHT recommendations are Pro — switched you to Pro (all free).', 'info');
    }
    hall.seatSelection = best.map((s) => s.id);
  }

  function book() {
    const ticket = bookSelected();
    if (ticket) hall.drawer = null;
  }
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div>
      <div class="label">Your seats</div>
      <div class="mono" style="font-size:13px" aria-live="polite">
        {hall.seatSelection.length ? hall.seatSelection.slice().sort().join(' · ') : 'none selected'}
      </div>
    </div>
    <button class="btn sm" onclick={pickBest}>★ Best 4 seats</button>
  </div>

  {#if selectedSeats.length}
    <div class="col" style="gap:6px">
      {#each selectedSeats as s (s.id)}
        <div class="row" style="justify-content:space-between; font-size:11px">
          <span class="mono">{s.id}</span>
          <span class="muted" style="font-size:10.5px">{seatReasons(s).join(' · ')}</span>
          <button class="link" onclick={() => toggleSeat(s.id)} aria-label={`Remove ${s.id}`}>✕</button>
        </div>
      {/each}
    </div>
  {/if}

  <div class="honest" style="margin-top:2px">
    {show.title} · {show.night} · {show.time}. Seats are free — this is a demo hall.
  </div>

  <button class="btn primary" onclick={book} disabled={!hall.seatSelection.length}>
    Book {hall.seatSelection.length || ''} seat{hall.seatSelection.length === 1 ? '' : 's'} · demo QR ticket
  </button>
  <div class="tiny">Demo booking — no payment processing wired. QR generated locally, valid offline.</div>
</div>

<style>
  .link { color: var(--ink-faint); font-size: 12px; }
  .link:hover { color: var(--bad); }
</style>
