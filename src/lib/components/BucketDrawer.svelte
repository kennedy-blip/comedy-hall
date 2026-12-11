<script>
  import GlassDrawer from './GlassDrawer.svelte';
  import LotteryReveal from './LotteryReveal.svelte';
  import RunningOrder from './RunningOrder.svelte';
  import { hall, closeDrawer, signUpBucket, runBucketDraw, bucketSeed, seedHex, LOTTERY_VENUE, DEMO_NIGHT, toast } from '../state/hall.svelte.js';
  import { DEMO_BUCKET_NAMES } from '../data/demoHall.js';

  let name = $state('');
  let minutes = $state(5);
  let newMaterial = $state(true);
  let tab = $state('signup');

  let seed = $derived(bucketSeed());
  let draw = $derived(hall.bucket.draw);

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) {
      toast('Add a name to the bucket.', 'warn');
      return;
    }
    signUpBucket({ name, minutes, newMaterial });
    name = '';
    newMaterial = true;
    tab = 'order';
  }

  function drawNow() {
    const result = runBucketDraw();
    if (result) tab = 'reveal';
  }

  function useGoldenNight() {
    hall.bucket.useDemoNight = true;
    hall.bucket.date = DEMO_NIGHT.date;
    hall.bucket.draw = null;
    toast('Pinned to the committed demo night — the draw will match the golden order.', 'info');
  }

  function useToday() {
    hall.bucket.useDemoNight = false;
    hall.bucket.date = hall.today;
    hall.bucket.draw = null;
    toast('Using today\'s date — still fully deterministic, different seed.', 'info');
  }
</script>

<GlassDrawer title="THE BUCKET" sub={`Open-mic sign-up & seeded lottery · ${LOTTERY_VENUE} · ${hall.bucket.date}`} onclose={closeDrawer}>
  {#snippet actions()}
    <span class="badge {hall.bucket.useDemoNight ? 'sim' : 'idle'}" title="Seed input is the date + venue">
      seed {seedHex(seed)}
    </span>
  {/snippet}

  <div class="col">
    <div class="row" style="justify-content:space-between">
      <div class="row">
        <button class="btn sm" class:primary={tab === 'signup'} onclick={() => (tab = 'signup')}>Sign up</button>
        <button class="btn sm" class:primary={tab === 'order'} onclick={() => (tab = 'order')}>Bucket · {hall.bucket.signups.length}</button>
        <button class="btn sm" class:primary={tab === 'reveal'} onclick={() => (tab = 'reveal')} disabled={!draw}>Reveal</button>
      </div>
      <div class="row">
        <div class="seg" style="height:30px" role="group" aria-label="Night for the draw">
          <button class:on={hall.bucket.useDemoNight} onclick={useGoldenNight} style="padding:0 9px">Demo night</button>
          <button class:on={!hall.bucket.useDemoNight} onclick={useToday} style="padding:0 9px">Today</button>
          </div>
        <button class="btn primary sm" onclick={drawNow}>🎲 Seeded draw</button>
      </div>
    </div>

    {#if tab === 'signup'}
      <form class="grid-2" onsubmit={submit}>
        <div class="panel col">
          <h3>Get in the bucket</h3>
          <div class="field">
            <label class="label" for="bucket-name">Stage name</label>
            <input id="bucket-name" class="input" bind:value={name} placeholder="e.g. Njeri M." autocomplete="off" />
          </div>
          <div class="row">
            <div class="field" style="flex:1">
              <label class="label" for="bucket-mins">Set length</label>
              <select id="bucket-mins" class="select" bind:value={minutes}>
                <option value={3}>3 min</option>
                <option value={5}>5 min</option>
                <option value={7}>7 min</option>
                <option value={10}>10 min</option>
              </select>
            </div>
            <label class="row" style="gap:7px; align-items:center; font-size:12px; padding-top:16px">
              <input type="checkbox" bind:checked={newMaterial} /> New material
            </label>
          </div>
          <button class="btn primary" type="submit">Add to bucket</button>
          <div class="tiny">No account, no fee, no paywall. The list is local-first and syncs when it can.</div>
        </div>

        <div class="panel col">
          <h3>How the draw works</h3>
          <p class="muted">
            The seed is <span class="mono">FNV-1a32("venue|date")</span> → <span class="mono">mulberry32</span> →
            one Fisher–Yates pass. Every device that enters the same night and the same list gets the same order —
            verifiable, no server needed.
          </p>
          <div class="mono tiny">seed = {seedHex(seed)} · {seed}</div>
          <div class="honest">
            The bundled list includes 10 demo names. The default demo night reproduces the committed golden vector
            exactly; adding a name produces a different (still deterministic) order.
          </div>
        </div>
      </form>
    {:else if tab === 'order'}
      <RunningOrder />
    {:else}
      {#if draw}
        <LotteryReveal onclose={() => (tab = 'order')} />
      {:else}
        <div class="panel">
          <h3>No draw yet</h3>
          <p class="muted">Run the seeded draw to reveal the running order name by name.</p>
          <button class="btn primary" onclick={drawNow}>🎲 Seeded draw</button>
        </div>
      {/if}
    {/if}

    <div class="divider"></div>
    <div class="row" style="justify-content:space-between">
      <span class="tiny">Bucket list: {hall.bucket.signups.length} names · {DEMO_BUCKET_NAMES.length} demo seeds</span>
      <span class="tiny">Overrides: {hall.bucket.overrides.length ? 'active' : 'none'}</span>
    </div>
  </div>
</GlassDrawer>
