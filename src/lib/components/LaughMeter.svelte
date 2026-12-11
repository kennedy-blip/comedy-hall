<script>
  import { onMount } from 'svelte';
  import { createLaughWave } from '../gl/laughWave.js';
  import { detectLaughs } from '../engines/laughMeter.js';
  import { micEngine } from '../audio/micEngine.js';
  import { hall } from '../state/hall.svelte.js';

  let { height = 180, showStats = true, compact = false } = $props();

  let canvas = $state(null);
  let fallback = $state(null);
  let wave = null;
  let frames = $state([]);
  let dirty = 0;
  let mode = $derived(hall.meter.mode);

  const result = $derived(frames.length ? detectLaughs(frames, 25, frames.length * 25) : null);

  let buffer = [];
  let flushTimer = null;

  onMount(() => {
    let usingWebgl = false;
    try {
      const probe = document.createElement('canvas');
      usingWebgl = !!probe.getContext('webgl2');
    } catch {
      usingWebgl = false;
    }
    if (usingWebgl && canvas) {
      wave = createLaughWave(canvas);
      if (!wave) usingWebgl = false;
    }
    if (!usingWebgl) {
      requestAnimationFrame(() => {
        try {
          fallback = canvas?.getContext('2d') || null;
        } catch {
          fallback = null;
        }
        draw2d();
      });
    }

    const off = micEngine.on('frame', (f) => {
      buffer.push(Math.round(f.db * 100) / 100);
      if (buffer.length > 720) buffer.shift();
      dirty++;
    });

    flushTimer = setInterval(() => {
      if (!dirty) return;
      dirty = 0;
      frames = buffer.slice(-500);
      hall.meter.frames = frames;
      if (result) {
        hall.meter.result = result;
        hall.meter.threshold = result.threshold;
        hall.meter.peak = result.peak;
      }
      if (wave) wave.setFrames(frames, result?.threshold ?? -40, result?.events ?? [], hall.meter.live);
      else draw2d();
    }, 120);

    return () => {
      off();
      clearInterval(flushTimer);
      wave?.dispose();
    };
  });

  function draw2d() {
    if (!fallback) return;
    const ctx = fallback;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || 600;
    const chh = canvas.clientHeight || height;
    if (canvas.width !== cw * dpr || canvas.height !== chh * dpr) {
      canvas.width = cw * dpr;
      canvas.height = chh * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, chh);
    const data = frames.length ? frames : new Array(120).fill(-70);
    const n = data.length;
    const dbToY = (db) => chh - ((Math.max(-80, Math.min(0, db)) + 80) / 80) * chh;

    // grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (chh / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }

    // threshold
    const thr = result?.threshold ?? -40;
    ctx.strokeStyle = 'rgba(255,204,102,0.45)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, dbToY(thr));
    ctx.lineTo(cw, dbToY(thr));
    ctx.stroke();
    ctx.setLineDash([]);

    // events
    for (const [s, e] of result?.events ?? []) {
      const dur = (frames.length || 1) * 25;
      const x1 = (s / dur) * cw;
      const x2 = (e / dur) * cw;
      const grad = ctx.createLinearGradient(x1, 0, x2, 0);
      grad.addColorStop(0, 'rgba(255,178,122,0.05)');
      grad.addColorStop(0.5, 'rgba(255,178,122,0.22)');
      grad.addColorStop(1, 'rgba(255,178,122,0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(x1, 0, Math.max(2, x2 - x1), chh);
    }

    // envelope
    const grad = ctx.createLinearGradient(0, 0, cw, 0);
    grad.addColorStop(0, 'rgba(167,139,250,0.9)');
    grad.addColorStop(1, 'rgba(62,224,196,0.9)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    data.forEach((db, i) => {
      const x = (i / Math.max(1, n - 1)) * cw;
      const y = dbToY(db);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // fill
    ctx.lineTo(cw, chh);
    ctx.lineTo(0, chh);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, 0, 0, chh);
    fill.addColorStop(0, 'rgba(167,139,250,0.20)');
    fill.addColorStop(1, 'rgba(167,139,250,0.02)');
    ctx.fillStyle = fill;
    ctx.fill();
  }
</script>

<div class="meter">
  <div class="row" style="justify-content:space-between; margin-bottom:8px">
    <span class="eyebrow">LAUGH-TRACKER · ENVELOPE</span>
    <span class="badge {mode === 'mic' ? 'ok' : mode === 'demo' || mode === 'replay' ? 'sim' : 'idle'}">
      {mode === 'mic' ? 'MIC ACTIVE' : mode === 'demo' ? 'SIMULATOR ACTIVE' : mode === 'replay' ? 'REPLAY · RECORDED SET' : 'MIC IDLE'}
    </span>
  </div>
  <canvas bind:this={canvas} class="meter-canvas" style={`height:${height}px`} aria-label="Laugh tracker envelope"></canvas>
  {#if showStats}
    <div class="meter-stats">
      <div class="stat"><div class="v">{result ? result.lpm.toFixed(1) : '0.0'}</div><div class="k">LPM</div></div>
      <div class="stat"><div class="v">{result?.events.length ?? 0}</div><div class="k">laugh events</div></div>
      <div class="stat"><div class="v">{result ? result.peak.toFixed(1) : '—'}</div><div class="k">peak dBFS</div></div>
      <div class="stat"><div class="v">{result ? ((frames.length * 25) / 1000).toFixed(1) : '0.0'}s</div><div class="k">analysed</div></div>
      {#if !compact}
        <div class="stat"><div class="v mono" style="font-size:12px; padding-top:6px">{result ? result.threshold.toFixed(1) : '—'}</div><div class="k">threshold dB</div></div>
      {/if}
    </div>
    <div class="tiny" style="margin-top:6px">
      Laugh events detected by volume bursts — not AI laughter recognition. RMS 50 ms windows / 25 ms hop.
    </div>
  {/if}
</div>
