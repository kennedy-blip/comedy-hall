<script>
  import { untrack } from 'svelte';
  import { spring } from 'svelte/motion';
  import {
    hall,
    closeLight,
    lightStart,
    lightPause,
    lightReset,
    lightAdvancePerformer,
    lightZoneTick,
    lightScheduleNow,
    setLightSlot,
    LIGHT_SLOTS,
    COMEDIANS,
    openDrawer,
    toast,
    vibrate,
    watchNativeLight
  } from '../state/hall.svelte.js';
  import LightRing from './LightRing.svelte';

  let bloom = spring(0, { stiffness: 0.16, damping: 0.6 });
  $effect(() => {
    if (hall.light.open) bloom.set(1);
    else bloom.set(0);
  });

  let light = $derived(hall.light);
  let remaining = $derived(Math.max(0, light.slotSeconds - light.elapsed));
  let performer = $derived(COMEDIANS.find((c) => c.id === hall.runningOrder[light.performerIndex]));
  let schedule = $derived(lightScheduleNow());
  let custom = $state('');
  let canNative = $state(false);

  function fmt(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds - m * 60;
    return `${m}:${s.toFixed(1).padStart(4, '0')}`;
  }

  $effect(() => {
    if (!hall.light.open) return;
    let raf;
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      untrack(() => {
        const l = hall.light;
        if (!l.open || !l.running || l.paused) return;
        const next = Math.min(l.slotSeconds, l.elapsed + dt);
        lightZoneTick(next);
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });

  $effect(() => {
    if (!hall.light.open) return;
    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!hall.light.running) lightStart();
        else lightPause();
      }
      if (e.key === 'Escape') closeLight();
      if (e.key === 'n' || e.key === 'N') lightAdvancePerformer();
      if (e.key === 'r' || e.key === 'R') lightReset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  $effect(() => {
    canNative = typeof window !== 'undefined' && !!window.Capacitor?.Plugins?.LaughTimer;
    if (!canNative) return;
    const off = watchNativeLight(() => {});
    return () => off();
  });

  function startPause() {
    if (!hall.light.running) {
      hall.light.running = true;
      hall.light.paused = false;
      vibrate(24);
      if (hall.preset === 'stage' && hall.theme !== 'spotlight') hall.theme = 'spotlight';
    } else lightPause();
  }

  function applyCustom() {
    const parts = custom.split(':');
    const secs = parts.length === 2 ? Number(parts[0]) * 60 + Number(parts[1]) : Number(custom);
    if (!secs || Number.isNaN(secs) || secs < 30 || secs > 3600) {
      toast('Custom slot: 0:30–60:00.', 'warn');
      return;
    }
    hall.light.slotSeconds = Math.round(secs);
    hall.light.elapsed = 0;
    hall.light.zone = 'green';
    hall.light.running = false;
  }

  async function toggleNative() {
    const plugin = window.Capacitor?.Plugins?.LaughTimer;
    if (!plugin) {
      toast('Native foreground service ships in the CI APK — the web build keeps the light alive while the tab is open.', 'warn', 4200);
      return;
    }
    try {
      if (!light.nativeForeground) {
        await plugin.startLight({ slotMillis: Math.round(light.slotSeconds * 1000) });
        light.nativeForeground = true;
        toast('Foreground light service ACTIVE — survives screen-off.', 'ok');
      } else {
        await plugin.stopLight();
        light.nativeForeground = false;
      }
    } catch (err) {
      toast('Native light service unavailable in this build.', 'warn');
    }
  }

  function useSpotlight() {
    hall.theme = 'spotlight';
    hall.themeAuto = false;
    toast('Spotlight theme — 620 nm amber, night-vision friendly.', 'ok');
  }
</script>

{#if hall.light.open}
  <div
    class="light-overlay zone-{light.zone}"
    style={`transform:scale(${0.94 + 0.06 * bloom.current}); opacity:${0.4 + 0.6 * bloom.current}`}
    role="dialog"
    aria-label="THE LIGHT stage timer"
  >
    <div class="light-top">
      <button class="light-btn" onclick={closeLight}>← Hall</button>
      <div class="chrome-spacer"></div>
      <div class="row" style="gap:6px">
        {#each LIGHT_SLOTS as slot (slot.id)}
          <button
            class="light-btn"
            style={`height:34px; padding:0 12px; font-size:10px; ${light.slotId === slot.id ? 'background:#fff;color:#08080d;' : ''}`}
            onclick={() => setLightSlot(slot.id)}
          >{slot.label}</button>
        {/each}
        <input
          class="input"
          style="width:76px; height:34px; background:rgba(255,255,255,.08); color:#fff; border-color:rgba(255,255,255,.24); text-align:center; font-family:var(--font-mono); font-size:11px"
          placeholder="m:ss"
          bind:value={custom}
          onchange={applyCustom}
          aria-label="Custom slot length"
        />
      </div>
      <div class="chrome-spacer"></div>
      <span class="badge sim" style="background:rgba(255,255,255,.06); color:#ffb27a">
        {hall.theme === 'spotlight' ? 'SPOTLIGHT' : 'NIGHT VISION OFF'}
      </span>
      {#if hall.theme !== 'spotlight'}
        <button class="light-btn" style="height:34px" onclick={useSpotlight}>Use Spotlight</button>
      {/if}
    </div>

    <div class="light-zone-label">
      {light.zone === 'green' ? 'GREEN · you have room' : light.zone === 'yellow' ? 'YELLOW · 1 minute' : light.zone === 'red' ? 'RED · wrap' : 'BLACKOUT'}
    </div>

    <div class="light-timer" aria-live="polite">{light.zone === 'blackout' ? '0:00.0' : fmt(remaining)}</div>

    <LightRing elapsed={light.elapsed} slotSeconds={light.slotSeconds} />

    <div class="mono" style="font-size:10.5px; color:rgba(255,255,255,.45); letter-spacing:.12em">
      ELAPSED {fmt(light.elapsed)} / {fmt(light.slotSeconds)} · YELLOW {fmt(schedule.yellow)} · RED {fmt(schedule.red)}
    </div>

    <div class="light-controls">
      <button class="light-btn primary" onclick={startPause}>
        {light.running ? (light.paused ? '▶ Resume' : '⏸ Pause') : '▶ Start light'}
      </button>
      <button class="light-btn" onclick={lightReset}>↺ Reset</button>
      <button class="light-btn" onclick={lightAdvancePerformer}>Next performer →</button>
      <button class="light-btn" onclick={() => (hall.light.haptics = !hall.light.haptics)}>
        {hall.light.haptics ? '◉ Haptics on' : '◌ Haptics off'}
      </button>
      <button class="light-btn" onclick={toggleNative} class:primary={light.nativeForeground}>
        {light.nativeForeground ? '⏻ Native service ON' : '⏻ Foreground service'}
      </button>
      <button class="light-btn" onclick={() => openDrawer('gatekeeper')}>Permissions</button>
    </div>

    <div class="light-performer">
      {performer ? `${performer.name} · ${performer.role}` : 'no performer'} · slot {fmt(light.slotSeconds)} ·
      <span style="color:#8f8a9c">{light.nativeForeground ? 'native service' : 'web timer'}</span>
    </div>

    {#if hall.preset === 'guided'}
      <div class="guide" style="bottom:64px">
        Space start/pause · N next performer · Esc back to the hall. Haptics fire on zone changes.
      </div>
    {/if}
  </div>
{/if}

<style>
  .guide {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.4);
    border: 1px dashed rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    padding: 7px 14px;
    white-space: nowrap;
    max-width: 92vw;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
