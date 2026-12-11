<script>
  import { hall, SHOWS, THEMES, setTheme, setRbac, toggleView, openDrawer, can, CAPABILITIES } from '../state/hall.svelte.js';
  import { DEMO_NIGHT } from '../data/demoHall.js';

  let time = $derived(new Date(hall.now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  let show = $derived(SHOWS.find((s) => s.id === hall.selectedShowId) || SHOWS[0]);
  let themeMeta = $derived(THEMES.find((t) => t.id === hall.theme));

  function cycleNight(dir) {
    const i = SHOWS.findIndex((s) => s.id === hall.selectedShowId);
    const next = (i + dir + SHOWS.length) % SHOWS.length;
    hall.selectedShowId = SHOWS[next].id;
    hall.nightIndex = next;
  }

  function cycleTheme() {
    const i = THEMES.findIndex((t) => t.id === hall.theme);
    setTheme(THEMES[(i + 1) % THEMES.length].id);
  }

  function cycleRbac() {
    const tiers = ['standard', 'pro', 'admin'];
    const i = tiers.indexOf(hall.rbac);
    setRbac(tiers[(i + 1) % tiers.length]);
  }

  function openInspector() {
    if (!can('inspector')) {
      setRbac('admin');
    }
    openDrawer('inspector');
  }
</script>

<header class="chrome-bar">
  <button class="brand" onclick={() => openDrawer('gatekeeper')} title="Permissions gatekeeper">
    <span class="brand-mark">🎤</span>
    <span>LAUGH-LOOM</span>
    <span class="build">59</span>
  </button>

  <span class="demo-tag hide-sm" title="Bundled venue, shows and comics are demo content.">Demo Hall — delete anytime</span>

  <div class="chrome-spacer"></div>

  <div class="chrome-group hide-sm">
    <span class="clock mono">{time}</span>
    {#if !hall.netOnline}
      <span class="badge bad" title="Everything still works locally">OFFLINE</span>
    {:else}
      <span class="live-dot" title="Local-first hall — offline capable"></span>
    {/if}
  </div>

  <div class="night-switch" role="group" aria-label="Night switcher">
    <button class="arrow" onclick={() => cycleNight(-1)} aria-label="Previous night">‹</button>
    <span class="night-label">
      <strong>{show.time}</strong>
      <span class="mono night-date">{show.night === DEMO_NIGHT.date ? 'DEMO NIGHT' : show.night}</span>
    </span>
    <button class="arrow" onclick={() => cycleNight(1)} aria-label="Next night">›</button>
  </div>

  <div class="seg" role="group" aria-label="View mode">
    <button class:on={hall.view === 'desktop'} onclick={() => (hall.view = 'desktop')} title="Desktop hall">🖥 Desktop</button>
    <button class:on={hall.view === 'phone'} onclick={() => (hall.view = 'phone')} title="Mobile APK frame preview">📱 APK Frame</button>
  </div>

  <button class="rbac-badge" onclick={cycleRbac} title="Switch RBAC tier (Standard → Pro → Admin)">
    <span>{CAPABILITIES[hall.rbac].label}</span>
    <strong>{hall.rbac === 'standard' ? 'FREE' : hall.rbac === 'pro' ? 'PRO' : 'ROOT'}</strong>
  </button>

  <button class="icon-btn" onclick={cycleTheme} title={`Theme: ${themeMeta?.name} — ${themeMeta?.hint}`} aria-label="Cycle theme">
    {hall.theme === 'obsidian' ? '🌑' : hall.theme === 'daylight' ? '☀️' : hall.theme === 'spotlight' ? '🔆' : '🍃'}
  </button>

  <button class="icon-btn" onclick={openInspector} title="Admin Inspector" aria-label="Admin Inspector">⌘</button>
  <button class="icon-btn hub" onclick={() => openDrawer('download')} title="Download Hub — APK" aria-label="Download Hub">⬇</button>
  <button class="icon-btn" onclick={toggleView} title="Toggle phone frame" aria-label="Toggle phone frame">📱</button>
</header>

<style>
  .brand { padding: 0; background: none; border: 0; color: inherit; }
  .build {
    font-family: var(--font-mono);
    font-size: 8.5px;
    color: var(--accent-2);
    border: 1px solid color-mix(in srgb, var(--accent-2) 35%, transparent);
    border-radius: 4px;
    padding: 1px 4px;
    letter-spacing: 0;
  }
  .clock { font-size: 10.5px; color: var(--ink-faint); }
  .night-switch { padding: 0 4px; gap: 2px; }
  .arrow {
    width: 20px; height: 24px;
    display: grid; place-items: center;
    color: var(--ink-faint);
    font-size: 15px;
    border-radius: 6px;
  }
  .arrow:hover { color: var(--ink); background: var(--glass-2); }
  .night-label { display: flex; flex-direction: column; line-height: 1.05; align-items: center; padding: 0 4px; }
  .night-date { font-size: 8px; color: var(--ink-faint); letter-spacing: 0.08em; }
  .rbac-badge strong { font-size: 9px; letter-spacing: 0.12em; }
  .hub { color: var(--accent-2); }

  @media (max-width: 1180px) {
    .hide-sm { display: none; }
  }
  @media (max-width: 900px) {
    .chrome-bar { gap: 7px; padding: 8px 10px; }
    .build, .night-date { display: none; }
    .seg button { padding: 0 7px; font-size: 10px; }
  }
  @media (max-width: 640px) {
    .rbac-badge span:first-child { display: none; }
    .night-switch { display: none; }
  }
</style>
