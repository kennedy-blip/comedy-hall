<script>
  import { hall, persistSetting, openDrawer, openLight, setPreset } from '../state/hall.svelte.js';

  let step = $state(0);

  const steps = [
    {
      title: 'You are already at the show',
      body: 'This is the demo hall’s live night: running order, seat map, and one pill that starts a set. No menus, no sign-up.',
      cta: 'Show me the seats',
      ico: '🏮'
    },
    {
      title: 'Every seat has a sightline score',
      body: 'Tap a seat to select it, or use “Best 4 seats” for the SEAT-SIGHT recommendation. Booking ends in a local QR ticket — no payment is wired.',
      cta: 'Open the bucket',
      ico: '🎟',
      action: () => document.getElementById('seats')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    {
      title: 'The bucket is provably fair',
      body: 'Sign up, then run the seeded draw. Same night + same list = same order on every device — and you can verify the seed in the Inspector.',
      cta: 'Run the light',
      ico: '🎲',
      action: () => openDrawer('bucket')
    },
    {
      title: 'That is the whole onboarding',
      body: 'THE LIGHT is a full-screen green → yellow → red timer with haptics and gamepad control. Everything else lives in the dock.',
      cta: 'Start a set',
      ico: '🔴',
      action: () => openLight(300)
    }
  ];

  async function finish() {
    hall.coach.seen = true;
    await persistSetting('coach', { seen: true });
    setPreset('professional');
  }

  async function next() {
    step += 1;
    if (step >= steps.length) {
      await finish();
    }
  }
</script>

{#if step < steps.length}
  {@const current = steps[step]}
  <div class="tour">
    <div class="tour-card glass">
      <div class="tour-head">
        <span class="tour-ico">{current.ico}</span>
        <div>
          <div class="eyebrow">GUIDED · {step + 1} / {steps.length}</div>
          <strong>{current.title}</strong>
        </div>
        <button class="close-x" onclick={finish} aria-label="Skip tour">✕</button>
      </div>
      <p class="muted" style="font-size:12px">{current.body}</p>
      <div class="row" style="justify-content:space-between">
        <div class="dots">
          {#each steps as _, i (i)}<span class:on={i <= step}></span>{/each}
        </div>
        <div class="row" style="gap:6px">
          <button class="btn sm ghost" onclick={finish}>Skip</button>
          <button
            class="btn sm primary"
            onclick={() => {
              current.action?.();
              next();
            }}
          >{current.cta} →</button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .tour {
    position: fixed;
    left: 50%;
    bottom: 92px;
    transform: translateX(-50%);
    z-index: 110;
    width: min(440px, calc(100vw - 24px));
  }
  .tour-card {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    border-radius: 18px;
    background: color-mix(in srgb, var(--bg-2) 92%, transparent);
  }
  .tour-head { display: flex; gap: 10px; align-items: flex-start; }
  .tour-head strong { font-size: 13.5px; display: block; margin-top: 2px; }
  .tour-ico {
    width: 30px; height: 30px; border-radius: 10px;
    display: grid; place-items: center;
    background: color-mix(in srgb, var(--accent) 20%, transparent);
    border: 1px solid var(--glass-brd);
    flex: none;
  }
  .tour-head > div { flex: 1; }
  .dots { display: flex; gap: 4px; }
  .dots span { width: 16px; height: 3px; border-radius: 2px; background: var(--glass-brd); }
  .dots span.on { background: var(--accent); }
</style>
