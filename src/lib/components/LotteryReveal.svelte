<script>
  import { hall, can, setRbac, seedHex, bucketSeed, LOTTERY_VENUE, applyOverrideOrder, runBucketDraw } from '../state/hall.svelte.js';
  import { verify } from '../engines/bucketLot.js';
  import golden from '../data/goldenVectors.json';

  let { onclose } = $props();

  let order = $derived(hall.bucket.draw?.order || []);
  let seed = $derived(hall.bucket.draw?.seed ?? bucketSeed());
  let revealed = $state(0);
  let confirmed = $state(false);

  let showSeed = $derived(can('seedReveal'));

  $effect(() => {
    // reveal one name at a time, spring-flip
    if (!order.length) return;
    revealed = 0;
    confirmed = false;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      revealed = i;
      if (i >= order.length) clearInterval(timer);
    }, 240);
    return () => clearInterval(timer);
  });

  let goldenMatch = $derived(
    order.length === golden.bucketlot.expectedOrder.length &&
      verify(hall.bucket.draw?.names || [], LOTTERY_VENUE, hall.bucket.date, order)
  );

  function accept() {
    if (hall.preset !== 'guided') {
      onclose?.();
      return;
    }
    confirmed = true;
    setTimeout(() => onclose?.(), 400);
  }

  function revealSeed() {
    if (!can('seedReveal')) {
      setRbac('pro');
    }
    showSeed = true;
  }
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div>
      <div class="eyebrow">SEEDED DRAW · {LOTTERY_VENUE} · {hall.bucket.date}</div>
      <h3 style="font-size:24px; margin-top:4px">The bucket speaks.</h3>
    </div>
    <span class="badge sim" title="Same seed + same list = same order on every device.">DETERMINISTIC</span>
  </div>

  <div class="reveal-list">
    {#each order as name, i (name + i)}
      <div class="reveal-row" class:shown={i < revealed}>
        <span class="num mono">{String(i + 1).padStart(2, '0')}</span>
        <span class="name">{name}</span>
        <span class="mins mono tiny">{hall.bucket.signups.find((s) => s.name === name)?.minutes ?? 5} min</span>
        {#if hall.bucket.overrides.length}
          <span class="badge idle" style="font-size:8px">override</span>
        {/if}
      </div>
    {/each}
  </div>

  <div class="row" style="justify-content:space-between">
    <div>
      <div class="label">Seed</div>
      <div class="mono" style="font-size:13px">
        {#if showSeed}
          {seedHex(seed)} <span class="tiny">({seed})</span>
        {:else}
          <button class="btn sm" onclick={revealSeed}>Reveal seed · Pro</button>
        {/if}
      </div>
    </div>
    <div class="row">
      <button class="btn sm" onclick={() => runBucketDraw()}>Redraw</button>
      <button class="btn primary" onclick={accept}>
        {hall.preset === 'guided' ? (confirmed ? 'Confirmed ✔' : 'Confirm order') : 'Done'}
      </button>
    </div>
  </div>

  <div class="honest">
    {#if goldenMatch && hall.bucket.date === golden.bucketlot.date}
      This list and night reproduce the committed golden order exactly — the same array on Python and JS.
    {:else}
      Same night + same list = same order on every device, every time. Change one name and the draw changes; change nothing and it never will.
    {/if}
  </div>
</div>

<style>
  .reveal-list { display: flex; flex-direction: column; gap: 7px; margin: 6px 0 10px; }
  .reveal-row {
    display: grid;
    grid-template-columns: 40px 1fr auto auto;
    gap: 10px;
    align-items: center;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--glass);
    border: 1px solid var(--glass-brd);
    opacity: 0;
    transform: translateY(8px) rotateX(-24deg) scale(0.97);
    transition: opacity 320ms var(--ease-spring), transform 420ms var(--ease-spring), background 300ms ease;
    transform-origin: top center;
  }
  .reveal-row.shown { opacity: 1; transform: none; background: color-mix(in srgb, var(--accent) 8%, var(--glass)); }
  .reveal-row .num { color: var(--ink-faint); font-size: 11px; }
  .reveal-row .name { font-family: var(--font-display); font-size: 19px; letter-spacing: -0.01em; }
  .reveal-row .mins { color: var(--ink-faint); }
</style>
