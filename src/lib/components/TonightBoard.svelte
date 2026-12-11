<script>
  import { hall, VENUE, SHOWS, openLight, currentShow, can, setRbac, toast, toggleSeat } from '../state/hall.svelte.js';
  import { DEMO_NIGHT, comedianById } from '../data/demoHall.js';
  import ShowCard from './ShowCard.svelte';
  import LineupSheet from './LineupSheet.svelte';
  import SeatMap from './SeatMap.svelte';
  import BookingSheet from './BookingSheet.svelte';
  import VenuePanel from './VenuePanel.svelte';
  import TicketCard from './TicketCard.svelte';
  import ComedianProfile from './ComedianProfile.svelte';
  import { bestSeats } from '../engines/seatSight.js';

  let profileId = $state(null);
  let show = $derived(currentShow());
  let profile = $derived(profileId ? comedianById(profileId) : null);
  let best = $derived(bestSeats(VENUE, 4));

  function runLight() {
    if (hall.preset === 'stage') {
      // Stage Mode already collapses chrome
    }
    openLight(300);
    if (hall.theme !== 'spotlight') toast('THE LIGHT — Spotlight theme offered for night vision.', 'info', 2600);
  }

  function choose(showId) {
    hall.selectedShowId = showId;
    hall.seatSelection = [];
    toast(`Night switched — ${SHOWS.find((s) => s.id === showId)?.night}`, 'info', 1800);
  }

  function pickBestSeats() {
    if (!can('seatsRecommend')) {
      setRbac('pro');
    }
    hall.seatSelection = best.map((s) => s.id);
    toast('Best 4 seats selected: ' + best.map((s) => s.id).join(', '), 'ok');
  }
</script>

<div class="tonight-grid">
  <section class="glass hero">
    <div class="row" style="justify-content:space-between">
      <span class="eyebrow">TONIGHT · THE LAUGH LOFT · DEMO NIGHT</span>
      <span class="demo-tag">Demo Hall — delete anytime</span>
    </div>

    <h1>Late <em>Laughs</em><br />Open Mic + Feature</h1>
    <p class="hero-line">
      Four comics, one light, thirty seats. Doors {show.doors} · show {show.time} · {DEMO_NIGHT.label}.
      Everything below works offline.
    </p>

    <div class="meta-row">
      <span class="chip"><strong>{show.time}</strong> show</span>
      <span class="chip"><strong>{show.doors}</strong> doors</span>
      <span class="chip"><strong>30</strong> seats</span>
      <span class="chip"><strong>18+</strong></span>
      <span class="chip">2-drink min</span>
      <span class="chip">Free · demo</span>
      <span class="chip">No paywall · ad-free</span>
    </div>

    <button class="run-light" onclick={runLight} aria-label="Run the light — open the full-screen stage timer">
      <span class="mic">🎤</span>
      <span>
        RUN THE LIGHT
        <small>5:00 slot · green → yellow → red · haptics armed</small>
      </span>
      <span style="margin-left:auto; font-family:var(--font-mono); font-size:22px; opacity:.7">▶</span>
    </button>

    {#if hall.preset === 'guided'}
      <div class="honest" style="margin-top:2px">
        Guided mode: tap RUN THE LIGHT to start your first set. The clock turns yellow at 3:30 and red at 4:30.
      </div>
    {/if}
  </section>

  <aside class="col">
    <section class="glass" style="padding:16px 16px 18px; display:flex; flex-direction:column; gap:10px">
      <div class="row" style="justify-content:space-between">
        <span class="eyebrow">NIGHT BOARD</span>
        <span class="tiny">demo season</span>
      </div>
      <div class="scroll-x" role="group" aria-label="Night calendar">
        {#each SHOWS as s (s.id)}
          <button
            class="chip calendar-chip"
            class:on={s.id === hall.selectedShowId}
            onclick={() => choose(s.id)}
            title={`${s.title} · ${s.time}`}
          >
            {s.night === DEMO_NIGHT.date ? 'DEMO' : new Date(s.night + 'T20:00:00').toLocaleDateString([], { weekday: 'short', day: 'numeric' })}
          </button>
        {/each}
      </div>
      <div class="show-list">
        {#each SHOWS as s (s.id)}
          <ShowCard show={s} active={s.id === hall.selectedShowId} onselect={choose} />
        {/each}
      </div>
      <div class="tiny">Night calendar and offline schedule are stored in the vault — no network needed.</div>
    </section>
  </aside>
</div>

<div class="section-head">
  <h2>Tonight's running order</h2>
  <span class="hint">host → open mic → feature → closer</span>
</div>
<LineupSheet lineup={show.lineup} onselect={(id) => (profileId = id)} />

<div class="section-head" id="seats">
  <h2>Pick your seat</h2>
  <span class="hint">SEAT-SIGHT scores every seat · top-4 = {best.map((s) => s.id).join(' / ')}</span>
</div>

<div class="seatpanel">
  <SeatMap venue={VENUE} selected={hall.seatSelection} onselect={toggleSeat} />
  <div class="col" style="gap:14px">
    <BookingSheet venue={VENUE} show={show} />
    <VenuePanel venue={VENUE} />
  </div>
</div>

{#if hall.ticket}
  <div class="section-head">
    <h2>Your demo ticket</h2>
    <span class="hint">locally generated · scannable offline</span>
  </div>
  <TicketCard ticket={hall.ticket} onclose={() => (hall.ticket = null)} />
{/if}

{#if hall.bookings.length}
  <div class="section-head">
    <h2>Booked nights</h2>
    <span class="hint">{hall.bookings.length} demo booking{hall.bookings.length === 1 ? '' : 's'} in the vault</span>
  </div>
  <div class="grid-2">
    {#each hall.bookings.slice().reverse() as b (b.id)}
      <div class="panel">
        <div class="eyebrow">{b.night} · {b.time}</div>
        <h3>{b.showTitle}</h3>
        <div class="mono tiny">{b.seats.join(' · ')}</div>
        <div class="row" style="margin-top:8px">
          <button class="btn sm" onclick={() => (hall.ticket = b)}>Show QR</button>
          <span class="tiny">Demo booking — no payment wired.</span>
        </div>
      </div>
    {/each}
  </div>
{/if}

{#if profile}
  <ComedianProfile comic={profile} onclose={() => (profileId = null)} />
{/if}

<style>
  .seatpanel {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }
  @media (max-width: 880px) {
    .seatpanel { grid-template-columns: 1fr; }
  }
  .calendar-chip { cursor: pointer; }
  .calendar-chip.on {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--ink);
  }
</style>
