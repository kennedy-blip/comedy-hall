<script>
  import { onMount, untrack } from 'svelte';
  import {
    hall,
    initHall,
    openDrawer,
    closeDrawer,
    openLight,
    lightStart,
    lightPause,
    lightAdvancePerformer,
    openDrawer as open,
    bookSelected,
    toggleSeat,
    setRbac,
    setTheme,
    toast,
    VENUE
  } from '$lib/state/hall.svelte.js';
  import { scoreVenue } from '$lib/engines/seatSight.js';
  import { createUnderlay } from '$lib/gl/underlay.js';
  import HeaderBar from '$lib/components/HeaderBar.svelte';
  import TonightBoard from '$lib/components/TonightBoard.svelte';
  import GooeyDock from '$lib/components/GooeyDock.svelte';
  import BucketDrawer from '$lib/components/BucketDrawer.svelte';
  import SetStudio from '$lib/components/SetStudio.svelte';
  import LaughLab from '$lib/components/LaughLab.svelte';
  import AdminInspector from '$lib/components/AdminInspector.svelte';
  import Gatekeeper from '$lib/components/Gatekeeper.svelte';
  import DownloadHub from '$lib/components/DownloadHub.svelte';
  import TheLight from '$lib/components/TheLight.svelte';
  import StageStandby from '$lib/components/StageStandby.svelte';
  import CoachTour from '$lib/components/CoachTour.svelte';
  import ToastStack from '$lib/components/ToastStack.svelte';
  import IntroCurtain from '$lib/components/IntroCurtain.svelte';
  import PhoneFrame from '$lib/components/PhoneFrame.svelte';
  import QuickSearch from '$lib/components/QuickSearch.svelte';
  import Shortcuts from '$lib/components/Shortcuts.svelte';
  import { SHOWS } from '$lib/data/demoHall.js';

  let canvas = $state(null);
  let dockTicks = $state(0);
  let dockTimer;

  // the dock recesses after 6 s idle so persistent chrome stays header-only (<= 8vh)
  function wakeDock() {
    dockTicks += 1;
    hall.dockIdle = false;
    clearTimeout(dockTimer);
    dockTimer = setTimeout(() => {
      if (!hall.drawer && !hall.light.open) hall.dockIdle = true;
    }, 6000);
  }

  // re-arm whenever a drawer or the light closes
  $effect(() => {
    const clear = !hall.drawer && !hall.light.open;
    if (clear) untrack(wakeDock);
  });
  let underlay = null;
  let searchOpen = $state(false);
  let helpOpen = $state(false);
  let padSeatIndex = 0;
  let rmsTimer = null;
  let clockTimer = null;

  const seats = scoreVenue(VENUE);

  $effect(() => {
    document.documentElement.dataset.theme = hall.theme;
    const colors = { obsidian: '#08080d', daylight: '#e9edf3', spotlight: '#0d0604', eco: '#101216' };
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[hall.theme] || '#08080d');
  });

  $effect(() => {
    // Mode/theme side effects that need the DOM
    if (hall.theme === 'eco' && underlay) underlay.setIntensity(0.3);
    else if (underlay) underlay.setIntensity(1);
  });

  onMount(() => {
    initHall();
    setTimeout(() => (hall.introOpen = false), 1600);

    if (canvas) {
      underlay = createUnderlay(canvas, { lowPower: hall.theme === 'eco' });
    }

    rmsTimer = setInterval(() => {
      if (!underlay) return;
      const frames = hall.meter.frames;
      const last = frames.length ? frames[frames.length - 1] : -70;
      underlay.setRms(Math.max(0, Math.min(1, Math.pow(10, last / 20) * 6)));
      const hour = new Date().getHours() + new Date().getMinutes() / 60;
      // dusk violet (0.78) -> midnight blue (0.62) -> pre-dawn violet
      underlay.setHue(0.7 + 0.08 * Math.cos((hour / 24) * Math.PI * 2));
    }, 120);

    clockTimer = setInterval(() => (hall.now = Date.now()), 1000);

    wakeDock();
    const wakeEvents = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel'];
    for (const ev of wakeEvents) window.addEventListener(ev, wakeDock, { passive: true });

    const goOffline = () => {
      hall.netOnline = false;
      toast('Offline — the hall, vault and engines keep running. Sync queues.', 'warn', 4200);
    };
    const goOnline = () => {
      hall.netOnline = true;
      toast('Back online — outbox will drain.', 'ok');
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    const onPointer = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      document.documentElement.style.setProperty('--spec-x', `${x}px`);
      document.documentElement.style.setProperty('--spec-y', `${y}px`);
      underlay?.setPointer(x / window.innerWidth, 1 - y / window.innerHeight);
    };
    const onOrientation = (e) => {
      if (hall.permissions.motion !== 'active' && hall.permissions.motion !== 'simulated') return;
      const x = Math.max(0, Math.min(1, 0.5 + (e.gamma || 0) / 90));
      const y = Math.max(0, Math.min(1, 0.5 + (e.beta || 0) / 180));
      document.documentElement.style.setProperty('--spec-x', `${x * 100}%`);
      document.documentElement.style.setProperty('--spec-y', `${y * 100}%`);
      underlay?.setPointer(x, y);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('deviceorientation', onOrientation, true);

    let raf = null;
    const pollGamepad = () => {
      raf = requestAnimationFrame(pollGamepad);
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads ? Array.from(pads).find(Boolean) : null;
      if (!pad) {
        if (hall.gamepad.connected) {
          hall.gamepad.connected = false;
          hall.permissions.gamepad = 'denied';
        }
        return;
      }
      if (!hall.gamepad.connected) {
        hall.gamepad.connected = true;
        hall.gamepad.id = pad.id;
        hall.permissions.gamepad = 'active';
        toast(`Gamepad ACTIVE — ${pad.id}`, 'ok');
      }
      const edge = (key, pressed, fn) => {
        if (pressed && !hall.gamepad.seen[key]) fn();
        hall.gamepad.seen[key] = pressed;
      };
      edge('a', pad.buttons[0]?.pressed, () => {
        if (hall.light.open) {
          if (hall.light.running) lightPause();
          else lightStart();
        } else openLight(300);
      });
      edge('b', pad.buttons[1]?.pressed, () => {
        if (hall.light.open) lightAdvancePerformer();
      });
      edge('x', pad.buttons[2]?.pressed, () => {
        if (!hall.light.open && hall.seatSelection.length) bookSelected();
      });
      const move = (dir) => {
        if (hall.light.open) return;
        padSeatIndex = (padSeatIndex + dir + seats.length) % seats.length;
        hall.seatSelection = [seats[padSeatIndex].id];
      };
      edge('left', pad.buttons[14]?.pressed, () => move(-1));
      edge('right', pad.buttons[15]?.pressed, () => move(1));
      edge('up', pad.buttons[12]?.pressed, () => move(-6));
      edge('down', pad.buttons[13]?.pressed, () => move(6));
    };
    raf = requestAnimationFrame(pollGamepad);

    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'l') {
        e.preventDefault();
        openLight(300);
      } else if (e.key === ' ' && !hall.light.open) {
        e.preventDefault();
        openLight(300);
        lightStart();
      } else if (key === 'b') {
        openDrawer('bucket');
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const i = SHOWS.findIndex((s) => s.id === hall.selectedShowId);
        const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + SHOWS.length) % SHOWS.length;
        hall.selectedShowId = SHOWS[next].id;
      } else if (e.key === '/') {
        e.preventDefault();
        searchOpen = true;
      } else if (e.key === '?') {
        e.preventDefault();
        helpOpen = true;
      } else if (e.key === 'Escape') {
        searchOpen = false;
        helpOpen = false;
        if (hall.drawer) closeDrawer();
      }
    };
    window.addEventListener('keydown', onKey);

    if (navigator.getBattery) {
      navigator.getBattery().then((b) => {
        if (!b.charging && b.level < 0.2 && hall.theme !== 'eco') {
          setTheme('eco');
          toast('Battery saver detected — Eco-Glass engaged (locked 60 FPS, no backdrop-filter).', 'sim');
        }
      }).catch(() => {});
    }

    return () => {
      clearInterval(rmsTimer);
      clearInterval(clockTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('keydown', onKey);
      clearTimeout(dockTimer);
      for (const ev of wakeEvents) window.removeEventListener(ev, wakeDock);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      underlay?.dispose();
    };
  });
</script>

<canvas class="stage-canvas" bind:this={canvas} aria-hidden="true"></canvas>
<div class="underlay"></div>
<div class="grain"></div>

<!-- gooey metaball filter defs: exact spec -->
<svg class="defs-svg" aria-hidden="true" focusable="false">
  <defs>
    <filter id="gooey-dock">
      <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
      <feColorMatrix
        in="blur"
        mode="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -9"
        result="goo"
      />
      <feComposite in="SourceGraphic" in2="goo" operator="atop" />
    </filter>
  </defs>
</svg>

{#if !hall.ready}
  <div class="boot">
    <div class="boot-mark">🎤</div>
    <div class="brand" style="letter-spacing:.3em">LAUGH-LOOM</div>
    <div class="tiny">opening the vault…</div>
   </div>
{/if}

{#if hall.view === 'phone'}
  <PhoneFrame>
    {@render shell()}
  </PhoneFrame>
{:else}
  {@render shell()}
{/if}

{#snippet shell()}
  <div class="app" class:stage={hall.preset === 'stage'}>
    <HeaderBar />
    <main class="hall-surface" class:pushed={hall.drawer !== null}>
      <TonightBoard />
    </main>
    {#if hall.preset === 'stage' && !hall.light.open}
      <StageStandby />
    {/if}
    <GooeyDock hidden={hall.dockIdle} />

    {#if hall.drawer === 'bucket'}
      <BucketDrawer />
    {:else if hall.drawer === 'studio'}
      <SetStudio />
    {:else if hall.drawer === 'lab'}
      <LaughLab />
    {:else if hall.drawer === 'inspector'}
      <AdminInspector />
    {:else if hall.drawer === 'gatekeeper'}
      <Gatekeeper />
    {:else if hall.drawer === 'download'}
      <DownloadHub />
    {/if}

    <TheLight />
    {#if hall.preset === 'guided' && !hall.coach.seen && hall.ready && !hall.light.open}
      <CoachTour />
    {/if}
    <ToastStack />
  </div>
{/snippet}

{#if hall.introOpen}
  <IntroCurtain onskip={() => (hall.introOpen = false)} />
{/if}

{#if searchOpen}
  <QuickSearch onclose={() => (searchOpen = false)} />
{/if}

{#if helpOpen}
  <Shortcuts onclose={() => (helpOpen = false)} />
{/if}

<style>
  .boot {
    position: fixed;
    inset: 0;
    z-index: 150;
    display: grid;
    place-items: center;
    align-content: center;
    gap: 10px;
    background: var(--bg);
    text-align: center;
  }
  .boot-mark {
    font-size: 34px;
    filter: drop-shadow(0 0 22px color-mix(in srgb, var(--accent) 60%, transparent));
    animation: bob 1.6s ease-in-out infinite;
  }
  @keyframes bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-6px); }
  }

  :global(.phone-screen .app) {
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
  }
  :global(.phone-screen .hall-surface) {
    padding-bottom: 130px;
  }
  :global(.phone-screen .chrome-bar) {
    position: sticky;
  }
  :global(.phone-screen .dock-wrap) {
    position: absolute;
  }
  :global(.phone-screen .stage-standby),
  :global(.phone-screen .light-overlay) {
    position: absolute;
  }
  .app.stage :global(.chrome-bar),
  .app.stage :global(.dock-wrap),
  .app.stage :global(.hall-surface) {
    display: none;
  }
</style>
