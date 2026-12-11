<script>
  import GlassDrawer from './GlassDrawer.svelte';
  import {
    hall,
    closeDrawer,
    THEMES,
    setTheme,
    PRESETS,
    setPreset,
    requestPermission,
    simulatePermission,
    permissionBadge,
    persistSetting
  } from '../state/hall.svelte.js';

  const caps = [
    { id: 'mic', name: 'Microphone (unprocessed)', use: 'LAUGH-TRACKER live analytics', denied: 'Bundled demo crowd-audio feed drives the meter, labelled SIMULATOR ACTIVE; meter otherwise disabled with retry.' },
    { id: 'notifications', name: 'Notifications / exact alarms', use: 'Show reminders + bucket-call alerts', denied: 'In-app badges only; RESTRICTED with retry.' },
    { id: 'motion', name: 'Gyroscope / IMU (200 Hz)', use: 'Specular glass lighting', denied: 'Cursor tracking; SIMULATOR ACTIVE badge.' },
    { id: 'gamepad', name: 'Gamepad API', use: 'Light control + seat-map navigation', denied: 'Keyboard/touch; NO DEVICE badge.' },
    { id: 'haptics', name: 'Haptics', use: 'Light zones, booking confirm, lottery pulses', denied: 'Visual-only feedback.' },
    { id: 'camera', name: 'Camera (optional)', use: 'Scan LAUGH-LOOM://v1: QR codes', denied: 'Manual paste entry.' },
    { id: 'storage', name: 'Durable storage', use: 'Persistent offline hall vault', denied: 'Warning banner if denied.' }
  ];

  async function toggleCoach() {
    hall.coach.seen = !hall.coach.seen;
    await persistSetting('coach', hall.coach);
  }
</script>

<GlassDrawer title="Permission gatekeeper" sub="Hardware + OS sensors · everything degrades honestly" onclose={closeDrawer}>
  <div class="col">
    {#if hall.permissions.storage === 'denied'}
      <div class="honest" style="border-color:color-mix(in srgb, var(--bad) 40%, transparent); color:var(--bad); background:color-mix(in srgb, var(--bad) 8%, transparent)">
        Storage is not persisted — the vault may be evicted by the browser. Export anything you need to keep.
      </div>
    {/if}

    <div class="cap-list">
      {#each caps as cap (cap.id)}
        {@const badge = permissionBadge(cap.id)}
        <div class="cap">
          <div class="col" style="gap:2px">
            <strong style="font-size:12.5px">{cap.name}</strong>
            <span class="tiny">{cap.use}</span>
            <span class="tiny" style="opacity:.7">if denied: {cap.denied}</span>
          </div>
          <div class="col" style="align-items:flex-end; gap:6px">
            <span class="badge {badge.cls}">{badge.label}</span>
            <div class="row" style="gap:4px">
              <button class="btn sm" onclick={() => requestPermission(cap.id)}>
                {hall.permissions[cap.id] === 'denied' ? 'Retry' : 'Request'}
              </button>
              <button class="btn sm ghost" onclick={() => simulatePermission(cap.id)} title="1-tap simulator">Simulate</button>
            </div>
          </div>
        </div>
      {/each}
    </div>

    <div class="divider"></div>

    <div class="grid-2">
      <div class="panel col">
        <h3>Assist preset</h3>
        <div class="col" style="gap:5px">
          {#each PRESETS as p (p.id)}
            <button class="preset" class:on={hall.preset === p.id} onclick={() => setPreset(p.id)}>
              <div>
                <strong>{p.name}</strong>
                <div class="tiny">{p.hint}</div>
              </div>
              {#if hall.preset === p.id}<span class="ok-ink">✔</span>{/if}
            </button>
          {/each}
        </div>
      </div>

      <div class="panel col">
        <h3>Theme</h3>
        <div class="col" style="gap:5px">
          {#each THEMES as t (t.id)}
            <button class="preset" class:on={hall.theme === t.id} onclick={() => setTheme(t.id)}>
              <div>
                <strong>{t.name}</strong>
                <div class="tiny">{t.hint}</div>
              </div>
              {#if hall.theme === t.id}<span class="ok-ink">✔</span>{/if}
            </button>
          {/each}
        </div>
        <button class="btn sm" onclick={toggleCoach}>{hall.coach.seen ? 'Show coach marks' : 'Hide coach marks'}</button>
      </div>
    </div>

    <div class="panel">
      <h3>Accessibility & offline</h3>
      <p class="muted" style="font-size:12px">
        Keyboard: <span class="kbd">L</span> run the light · <span class="kbd">space</span> start/pause ·
        <span class="kbd">B</span> bucket · <span class="kbd">←/→</span> night · <span class="kbd">/</span> search ·
        <span class="kbd">?</span> shortcuts. Every module works offline; the vault is local-first.
      </p>
      <p class="tiny">Eco-Glass is auto-offered on low-power devices. Reduced-motion preferences are respected.</p>
    </div>
  </div>
</GlassDrawer>

<style>
  .cap-list { display: flex; flex-direction: column; gap: 7px; }
  .cap {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--glass);
    border: 1px solid var(--glass-brd);
    align-items: flex-start;
  }
  .preset {
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: left;
    padding: 9px 11px;
    border-radius: 10px;
    border: 1px solid var(--glass-brd);
    background: var(--glass);
    font-size: 12px;
  }
  .preset.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 9%, var(--glass)); }
</style>
