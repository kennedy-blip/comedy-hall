<script>
  import { hall, COMEDIANS, openLight, setPreset } from '../state/hall.svelte.js';

  let performer = $derived(COMEDIANS.find((c) => c.id === hall.runningOrder[hall.light.performerIndex]));
  let slotLabel = $derived(
    `${Math.floor(hall.light.slotSeconds / 60)}:${String(hall.light.slotSeconds % 60).padStart(2, '0')}`
  );
  let upNext = $derived(COMEDIANS.find((c) => c.id === hall.runningOrder[(hall.light.performerIndex + 1) % hall.runningOrder.length]));
</script>

<div class="stage-standby">
  <div class="glow"></div>
  <div class="content">
    <div class="eyebrow">STAGE MODE · CHROME COLLAPSED</div>
    <h1>THE <em>LIGHT</em></h1>
    <p class="muted" style="max-width:38ch; text-align:center">
      {performer?.name || 'Performer'} · {slotLabel} slot · haptics armed · Spotlight theme.
      Everything except the timer is silenced.
    </p>

    <button class="run-light" onclick={() => openLight(hall.light.slotSeconds)}>
      <span class="mic">🎤</span>
      <span>
        RUN THE LIGHT
        <small>{slotLabel} · green → yellow → red · blackout</small>
      </span>
      <span style="margin-left:auto; font-family:var(--font-mono); font-size:22px; opacity:.7">▶</span>
    </button>

    <div class="row" style="gap:10px; margin-top:4px">
      <span class="chip">Up next · <strong>{upNext?.name || '—'}</strong></span>
      <button class="btn sm" onclick={() => setPreset('professional')}>Exit stage mode</button>
    </div>

    <div class="tiny" style="margin-top:10px">
      Keyboard <span class="kbd">space</span> start/pause · <span class="kbd">N</span> next performer · <span class="kbd">Esc</span> leaves the light
    </div>
  </div>
</div>

<style>
  .stage-standby {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: grid;
    place-items: center;
    background: radial-gradient(80% 70% at 50% 0%, rgba(255, 91, 0, 0.16), transparent 65%), var(--bg);
    overflow: hidden;
  }
  .glow {
    position: absolute;
    width: 60vmax;
    height: 60vmax;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 91, 0, 0.18), transparent 60%);
    filter: blur(40px);
    animation: breathe 6s ease-in-out infinite;
    pointer-events: none;
  }
  @keyframes breathe {
    0%, 100% { transform: scale(1); opacity: 0.7; }
    50% { transform: scale(1.08); opacity: 1; }
  }
  .content {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 24px;
    width: min(520px, calc(100vw - 32px));
  }
  h1 {
    font-size: clamp(40px, 12vw, 76px);
    letter-spacing: -0.02em;
    line-height: 1;
    text-align: center;
  }
  h1 em { font-style: italic; color: #ff5b00; }
  .run-light { width: 100%; }
</style>
