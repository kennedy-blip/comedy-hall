<script>
  import GlassDrawer from './GlassDrawer.svelte';
  import LaughMeter from './LaughMeter.svelte';
  import SessionTimeline from './SessionTimeline.svelte';
  import SharePanel from './SharePanel.svelte';
  import SyncMonitor from './SyncMonitor.svelte';
  import {
    hall,
    closeDrawer,
    startMeter,
    stopMeter,
    saveSession,
    analyseMeterFrames,
    startReplayMeter,
    can,
    setRbac,
    toast
  } from '../state/hall.svelte.js';
  import { demoCrowdUrl } from '../audio/demoCrowd.js';
  import { clock } from '../engines/setTimer.js';

  let tab = $state('live');
  let selectedId = $state(null);
  let audioUrl = $state('');
  let audioEl = $state(null);
  let label = $state('Late Laughs · set 1');

  let selected = $derived(hall.sessions.find((s) => s.id === selectedId) || hall.sessions.find((s) => s.kind === 'laugh') || null);
  let laughSessions = $derived(hall.sessions.filter((s) => s.kind === 'laugh' || s.kind === 'rehearsal'));

  async function toggleMeter() {
    if (hall.meter.live) await stopMeter();
    else {
      try { audioUrl = demoCrowdUrl(); } catch { audioUrl = ''; }
      await startMeter();
    }
  }

  async function save() {
    await analyseMeterFrames(hall.meter.frames);
    await saveSession(label, hall.meter.frames);
  }

  async function playDemo() {
    audioUrl = audioUrl || demoCrowdUrl();
    await new Promise((r) => setTimeout(r, 30));
    try {
      await audioEl?.play();
    } catch {
      toast('Tap play again to allow audio.', 'warn');
    }
  }

  function exportSession(session) {
    if (!can('export')) {
      setRbac('pro');
    }
    const data = JSON.stringify({ ...session, frames: session.frames?.slice(0, 2000) }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Session exported as JSON.', 'ok');
  }

  function perBit() {
    const map = new Map();
    for (const s of laughSessions) {
      const key = s.bitId || 'whole set';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return [...map.entries()];
  }
</script>

<GlassDrawer
  title="LAUGH LAB & SHARE"
  sub="Microphone analytics · demo crowd · packs · sync"
  onclose={closeDrawer}
>
  <div class="col">
    <div class="row" style="justify-content:space-between">
      <div class="row">
        <button class="btn sm" class:primary={tab === 'live'} onclick={() => (tab = 'live')}>Live meter</button>
        <button class="btn sm" class:primary={tab === 'sessions'} onclick={() => (tab = 'sessions')}>Sessions · {laughSessions.length}</button>
        <button class="btn sm" class:primary={tab === 'share'} onclick={() => (tab = 'share')}>Share packs</button>
        <button class="btn sm" class:primary={tab === 'sync'} onclick={() => (tab = 'sync')}>Sync</button>
      </div>
      <span class="badge {hall.permissions.mic === 'active' ? 'ok' : 'sim'}">
        {hall.permissions.mic === 'active' ? 'MIC ACTIVE' : 'SIMULATOR ACTIVE'}
      </span>
    </div>

    {#if tab === 'live'}
      <LaughMeter height={190} />
      <div class="row">
        <button class="btn primary" onclick={toggleMeter}>{hall.meter.live ? '■ Stop meter' : '🎙 Start meter'}</button>
        <button class="btn" onclick={playDemo}>▶ Play demo crowd</button>
        <button class="btn" onclick={save} disabled={!hall.meter.frames.length}>Save session</button>
        <input class="input" style="max-width:220px" bind:value={label} aria-label="Session label" />
      </div>
      {#if audioUrl}
        <audio bind:this={audioEl} src={audioUrl} controls style="width:100%; height:36px; border-radius:8px" aria-label="Generated demo crowd audio"></audio>
      {/if}
      <div class="honest">
        The bundled crowd audio is synthetic demo content generated from the committed envelope fixture — not a real
        audience recording, and no streaming catalog is bundled. Laugh events are detected by volume bursts, not AI
        laughter recognition.
      </div>
    {:else if tab === 'sessions'}
      {#if !can('analytics')}
        <div class="panel col">
          <div class="row" style="justify-content:space-between">
            <h3>Full analytics · Pro</h3>
            <span class="badge idle">STANDARD</span>
          </div>
          <p class="muted">
            Standard includes the live LPM meter and one set list. Per-event timelines, per-bit breakdown,
            exports and the seed reveal are Pro — and Pro is free here, with no paywall and no ads.
          </p>
          <button class="btn primary" onclick={() => setRbac('pro')}>Switch to Pro (free)</button>
        </div>
      {:else}
      <div class="sessions-grid">
        <div class="col" style="gap:6px; max-height:52vh; overflow-y:auto">
          {#each laughSessions as s (s.id)}
            <button class="sess" class:on={selected?.id === s.id} onclick={() => (selectedId = s.id)}>
              <div class="row" style="justify-content:space-between">
                <strong style="font-size:12.5px">{s.label}</strong>
                <span class="mono tiny">{clock((s.durationMs || 0) / 1000)}</span>
              </div>
              <div class="row" style="gap:8px; margin-top:3px">
                <span class="badge sim" style="height:18px; font-size:8px">{s.source === 'mic' ? 'MIC' : 'DEMO'}</span>
                <span class="tiny">{s.events?.length ?? 0} events</span>
                <span class="tiny">{(s.lpm || 0).toFixed(1)} LPM</span>
              </div>
            </button>
          {/each}
          {#if !laughSessions.length}
            <div class="panel"><p class="muted">No sessions yet. Run the meter and save one.</p></div>
          {/if}
          {#if hall.sessions.some((s) => s.kind === 'lottery')}
            <div class="label" style="margin-top:8px">Lottery draw logs</div>
            {#each hall.sessions.filter((s) => s.kind === 'lottery') as s (s.id)}
              <button class="sess" onclick={() => (tab = 'sync')}>
                <div class="row" style="justify-content:space-between">
                  <strong style="font-size:12px">Draw · {s.date}</strong>
                  <span class="mono tiny">{s.seedHex}</span>
                </div>
                <div class="tiny">{s.order.length} names · {s.venue}</div>
              </button>
            {/each}
          {/if}
        </div>

        <div class="col">
          {#if selected}
            <div class="panel">
              <div class="row" style="justify-content:space-between">
                <h3>{selected.label}</h3>
                <div class="row" style="gap:4px">
                  <button class="btn sm" onclick={() => startReplayMeter(selected.frames)}>▶ Replay</button>
                  <button class="btn sm" onclick={() => exportSession(selected)}>Export JSON</button>
                </div>
              </div>
              <div class="mono tiny">{selected.id} · {selected.source} · {new Date(selected.at || Date.now()).toLocaleString()}</div>
              <div class="divider"></div>
              <SessionTimeline durationMs={selected.durationMs} events={selected.events} frames={selected.frames} height={74} />
              <div class="meter-stats">
                <div class="stat"><div class="v">{selected.lpm?.toFixed(1)}</div><div class="k">LPM</div></div>
                <div class="stat"><div class="v">{selected.events?.length ?? 0}</div><div class="k">events</div></div>
                <div class="stat"><div class="v">{selected.peak?.toFixed(1)}</div><div class="k">peak dB</div></div>
                <div class="stat"><div class="v">{selected.threshold?.toFixed(1)}</div><div class="k">threshold</div></div>
              </div>
              <div class="divider"></div>
              <div class="label">Per-event spans</div>
              <div class="col" style="gap:3px">
                {#each selected.events || [] as ev, i (i)}
                  <div class="row mono" style="justify-content:space-between; font-size:10.5px">
                    <span class="mono">#{i + 1}</span>
                    <span class="mono">{ev[0]} → {ev[1]} ms</span>
                    <span class="mono tiny">{ev[1] - ev[0]} ms</span>
                  </div>
                {/each}
              </div>
            </div>
          {:else}
            <div class="panel"><p class="muted">Pick a session.</p></div>
          {/if}

          <div class="panel">
            <h3>Per-bit breakdown</h3>
            <div class="col" style="gap:5px">
              {#each perBit() as [key, list] (key)}
                <div class="row" style="justify-content:space-between; font-size:11.5px">
                  <span>{hall.bits.find((b) => b.id === key)?.title || key}</span>
                  <span class="mono tiny">{list.length} session{list.length === 1 ? '' : 's'} · {Math.max(...list.map((s) => s.lpm || 0)).toFixed(1)} LPM</span>
                </div>
              {/each}
              {#if !laughSessions.length}<span class="muted">No per-bit data yet.</span>{/if}
            </div>
          </div>
        </div>
      </div>
      {/if}
    {:else if tab === 'share'}
      <SharePanel />
    {:else}
      <SyncMonitor />
    {/if}
  </div>
</GlassDrawer>

<style>
  .sessions-grid { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: 14px; align-items: start; }
  @media (max-width: 820px) { .sessions-grid { grid-template-columns: 1fr; } }
  .sess {
    text-align: left;
    padding: 9px 11px;
    border-radius: 11px;
    border: 1px solid var(--glass-brd);
    background: var(--glass);
  }
  .sess.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 9%, var(--glass)); }
</style>
