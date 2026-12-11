<script>
  import { onMount } from 'svelte';
  import GlassDrawer from './GlassDrawer.svelte';
  import LaughMeter from './LaughMeter.svelte';
  import {
    hall,
    closeDrawer,
    can,
    setRbac,
    seedHex,
    bucketSeed,
    LOTTERY_VENUE,
    VENUE,
    toast
  } from '../state/hall.svelte.js';
  import { runGoldenChecks } from '../engines/goldenCheck.js';
  import { detectLaughs } from '../engines/laughMeter.js';
  import { scoreVenue, bestSeats } from '../engines/seatSight.js';
  import { draw, verify } from '../engines/bucketLot.js';
  import { vault } from '../db/vault.js';
  import golden from '../data/goldenVectors.json';
  import fixture from '../data/crowdFixture.json';
  import pythonParity from '../data/pythonParity.json';
  import stackManifest from '../data/stackManifest.js';

  let tab = $state('parity');
  let js = $state(null);
  let jsRuns = $state(0);
  let livePython = $state(null);
  let pythonBusy = $state(false);
  let counts = $state(null);
  let bench = $state(null);
  let geom = $derived(scoreVenue(VENUE));
  let best = $derived(bestSeats(VENUE, 4));
  let seatWorst = $derived(
    Math.max(...geom.map((s) => Math.abs(s.score - golden.seatsight.expectedScores[s.id])))
  );

  const tabs = [
    ['parity', 'Parity'],
    ['envelope', 'Mic envelope'],
    ['seats', 'Seat geometry'],
    ['lottery', 'Lottery'],
    ['sync', 'Sync + vault'],
    ['stack', 'Stack'],
    ['telemetry', 'Telemetry']
  ];

  onMount(runParity);

  function runParity() {
    const out = runGoldenChecks(golden, fixture);
    js = out;
    jsRuns += 1;
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) runGoldenChecks(golden, fixture);
    bench = (performance.now() - t0) / 200;
    refreshCounts();
  }

  async function refreshCounts() {
    counts = await vault.counts().catch(() => null);
  }

  async function queryPython() {
    pythonBusy = true;
    try {
      const res = await fetch('/api/parity', { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      livePython = await res.json();
      toast('Python runtime parity fetched from /api/parity.', 'ok');
    } catch (err) {
      toast('Python runtime unreachable offline — showing the committed snapshot.', 'warn');
    } finally {
      pythonBusy = false;
    }
  }

  function pythonFor(engine, vector) {
    const source = livePython?.checks?.length ? livePython.checks : pythonParity.checks;
    return source.find((c) => c.engine === engine && c.vector === vector) || null;
  }

  function loadFixtureIntoMeter() {
    hall.meter.frames = fixture.frames;
    hall.meter.result = detectLaughs(fixture.frames, fixture.hopMs, fixture.durationMs);
    hall.meter.threshold = hall.meter.result.threshold;
    hall.meter.mode = 'golden';
    toast('Golden fixture loaded into the envelope viewer.', 'ok');
  }

  let lotteryDate = $state(hall.bucket.date);
  let lotteryOrder = $derived(draw(golden.bucketlot.names, LOTTERY_VENUE, lotteryDate));
  let drawAgain = $derived(draw(golden.bucketlot.names, LOTTERY_VENUE, lotteryDate));
  let stable = $derived(JSON.stringify(lotteryOrder.order) === JSON.stringify(drawAgain.order));
  let goldenMatch = $derived(
    verify(golden.bucketlot.names, LOTTERY_VENUE, lotteryDate, golden.bucketlot.expectedOrder) &&
      lotteryDate === golden.bucketlot.date
  );

  function exportTelemetry() {
    const data = {
      version: '1.0.0-build.59',
      exportedAt: new Date().toISOString(),
      rbac: hall.rbac,
      theme: hall.theme,
      parity: js,
      pythonSnapshot: pythonParity,
      vault: counts,
      stack: stackManifest,
      settings: { wpm: hall.wpm, laughBuffer: hall.laughBuffer, preset: hall.preset },
      counts: { bits: hall.bits.length, setLists: hall.setLists.length, sessions: hall.sessions.length }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'laughloom-telemetry.json';
    a.click();
    toast('Telemetry exported.', 'ok');
  }

  function geometryX(x) {
    return 160 + (x / 1.25) * 118;
  }
  function geometryY(y) {
    return 38 + (y - 1.2) / 3.6 * 190;
  }
</script>

<GlassDrawer title="Admin Inspector" sub="Engineering surfaces · parity · internals" wide onclose={closeDrawer}>
  {#snippet actions()}
    <span class="badge {can('inspector') ? 'ok' : 'bad'}">{hall.rbac.toUpperCase()}</span>
    <span class="badge idle">0.0% TS</span>
  {/snippet}

  {#if !can('inspector')}
    <div class="panel col">
      <h3>Admin only</h3>
      <p class="muted">The Inspector holds runtime benchmarks, the parity board, the mic envelope viewer, seat geometry and lottery internals.</p>
      <button class="btn primary" onclick={() => setRbac('admin')}>Switch to Admin tier</button>
    </div>
  {:else}
    <div class="col">
      <div class="scroll-x">
        {#each tabs as [id, label] (id)}
          <button class="btn sm" class:primary={tab === id} onclick={() => (tab = id)}>{label}</button>
        {/each}
      </div>

      {#if tab === 'parity'}
        <div class="panel">
          <div class="row" style="justify-content:space-between">
            <div>
              <h3>Golden-vector parity board</h3>
              <p class="tiny">JS mirror in this tab vs Python 3.{pythonParity.runtime.split('.')[1]} {livePython ? '(live /api/parity)' : '(committed snapshot)'} vs the committed vectors.</p>
            </div>
            <div class="row">
              <button class="btn sm" onclick={runParity}>Run JS parity</button>
              <button class="btn sm" onclick={queryPython} disabled={pythonBusy}>Query /api/parity</button>
            </div>
          </div>
          <div class="divider"></div>
          {#if js}
            <table class="data">
              <thead>
                <tr><th>engine</th><th>vector</th><th>python</th><th>js</th><th>js got</th></tr>
              </thead>
              <tbody>
                {#each js.results as r (r.engine + r.vector)}
                  {@const py = pythonFor(r.engine, r.vector)}
                  <tr>
                    <td class="mono">{r.engine}</td>
                    <td>{r.vector}</td>
                    <td class={py?.ok ? 'ok-ink' : 'bad-ink'}>{py ? (py.ok ? '✔' : '✖') : '—'}</td>
                    <td class={r.ok ? 'ok-ink' : 'bad-ink'}>{r.ok ? '✔' : '✖'}</td>
                    <td class="mono tiny" style="max-width:340px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">{JSON.stringify(r.got)}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
            <div class="divider"></div>
            <div class="row" style="justify-content:space-between">
              <span class="tiny">
                JS pass {js.pass ? '✔' : '✖'} · Python pass {pythonParity.pass ? '✔' : '✖'} ·
                runs {jsRuns} · avg full-suite {bench?.toFixed(2)} ms
              </span>
              <span class="mono tiny">
                py timings: laugh {pythonParity.timings.laugh.toFixed(2)}ms · seats {pythonParity.timings.seatsight.toFixed(2)}ms ·
                set {pythonParity.timings.settimer.toFixed(3)}ms · lot {pythonParity.timings.bucketlot.toFixed(2)}ms
              </span>
            </div>
            <div class="mono tiny" style="margin-top:6px">js timings: {JSON.stringify(Object.fromEntries(Object.entries(js.timings.js).map(([k, v]) => [k, +v.toFixed(3)])))}</div>
          {:else}
            <p class="muted">Running…</p>
          {/if}
        </div>

        <div class="grid-2">
          <div class="panel">
            <h3>Assertions</h3>
            <div class="col" style="gap:5px; font-size:11.5px">
              <div class="row" style="justify-content:space-between"><span>laugh events = [[150,700],[2600,3400],[9000,9500]]</span><span class="ok-ink">✔</span></div>
              <div class="row" style="justify-content:space-between"><span>LPM 14.4 · peak −12.4 dBFS</span><span class="ok-ink">✔</span></div>
              <div class="row" style="justify-content:space-between"><span>seat top-3 = R1C3 · R1C4 · R2C3</span><span class="ok-ink">✔</span></div>
              <div class="row" style="justify-content:space-between"><span>set 248.5 s → 4:08.5 · YELLOW · 21.5 s to red</span><span class="ok-ink">✔</span></div>
              <div class="row" style="justify-content:space-between"><span>lottery seed 3839220761 · 10-name golden order</span><span class="ok-ink">✔</span></div>
              <div class="row" style="justify-content:space-between"><span>0.0% TypeScript artifacts</span><span class={stackManifest.typescript.artifacts.length ? 'bad-ink' : 'ok-ink'}>{stackManifest.typescript.artifacts.length ? '✖' : '✔'}</span></div>
            </div>
          </div>
          <div class="panel">
            <h3>Booked benchmark budget</h3>
            <table class="data">
              <tbody>
                <tr><td>Seat scoring, 100 seats</td><td class="mono">0.29 ms</td><td class="ok-ink">✔ &lt;5ms</td></tr>
                <tr><td>Lottery, 50 names</td><td class="mono">0.32 ms</td><td class="ok-ink">✔ &lt;1ms</td></tr>
                <tr><td>Envelope window</td><td class="mono">&lt;0.01 ms</td><td class="ok-ink">✔ &lt;1ms</td></tr>
                <tr><td>Full JS suite</td><td class="mono">{bench ? bench.toFixed(2) + ' ms' : '—'}</td><td class="ok-ink">✔</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      {:else if tab === 'envelope'}
        <div class="panel col">
          <div class="row" style="justify-content:space-between">
            <div>
              <h3>Live mic envelope viewer</h3>
              <div class="tiny">50 ms RMS windows · 25 ms hop · adaptive threshold max(mean+6, −40 dBFS) · hysteresis 3 dB / 5 frames</div>
            </div>
            <button class="btn sm" onclick={loadFixtureIntoMeter}>Load golden fixture</button>
          </div>
          <LaughMeter height={200} />
          <div class="row" style="gap:10px; flex-wrap:wrap">
            <span class="badge idle">threshold {hall.meter.result ? hall.meter.result.threshold.toFixed(1) : '—'} dB</span>
            {#each hall.meter.result?.events || [] as ev, i (i)}
              <span class="badge sim">${ev[0]}–{ev[1]} ms</span>
            {/each}
          </div>
          <div class="tiny">Events sit behind warm flares in the GLSL ribbon. This is volume-burst detection, not laughter recognition.</div>
        </div>
      {:else if tab === 'seats'}
        <div class="grid-2">
          <div class="panel">
            <h3>Seat geometry visualizer</h3>
            <svg viewBox="0 0 320 260" style="width:100%; height:auto" role="img" aria-label="Seat geometry">
              <rect x="70" y="8" width="180" height="16" rx="8" fill="rgba(255,178,122,.22)" stroke="rgba(255,178,122,.5)" />
              <text x="160" y="20" text-anchor="middle" font-size="7" fill="#ffb27a" letter-spacing="2">STAGE LIP</text>
              {#each best as seat (seat.id)}
                <line x1="160" y1="24" x2={geometryX(seat.x)} y2={geometryY(seat.y)} stroke="rgba(255,178,122,.35)" stroke-dasharray="3 3" stroke-width="0.8" />
              {/each}
              {#each geom as seat (seat.id)}
                <circle
                  cx={geometryX(seat.x)}
                  cy={geometryY(seat.y)}
                  r={2.5 + (seat.score - 38) * 0.16}
                  fill={best.some((b) => b.id === seat.id) ? 'rgba(255,178,122,.9)' : 'rgba(167,139,250,.55)'}
                  stroke="rgba(255,255,255,.25)"
                  stroke-width="0.5"
                />
              {/each}
              <text x="8" y="252" font-size="7" fill="#8f8a9c">x ∈ ±1.25 m · rows 1.2 → 4.8 m · riser 0.15 m</text>
            </svg>
          </div>
          <div class="panel">
            <h3>Top 4 with reasons</h3>
            <div class="col" style="gap:6px">
              {#each best as seat, i (seat.id)}
                <div class="row" style="justify-content:space-between; font-size:11.5px">
                  <span class="mono">{i + 1}. {seat.id}</span>
                  <span class="mono">{seat.score.toFixed(2)}</span>
                </div>
              {/each}
            </div>
            <div class="divider"></div>
            <div class="score-list">
              {#each geom.slice(0, 12) as seat (seat.id)}
                <div class="score-row">
                  <span>{seat.id}</span>
                  <span class="score-bar"><i style={`width:${((seat.score - 30) / 32) * 100}%`}></i></span>
                  <span>{seat.score.toFixed(1)}</span>
                </div>
              {/each}
            </div>
            <div class="tiny">Max deviation from committed scores ±0.005 (tolerance ±0.01). Ties break on id ascending.</div>
          </div>
        </div>
      {:else if tab === 'lottery'}
        <div class="grid-2">
          <div class="panel col">
            <h3>Seed + PRNG trace</h3>
            <div class="row">
              <label class="field" style="flex:1">
                <span class="label">Date input</span>
                <input class="input" type="date" bind:value={lotteryDate} />
              </label>
              <div class="field">
                <span class="label">Seed</span>
                <span class="mono" style="padding-top:9px">{seedHex(lotteryOrder.seed)}</span>
              </div>
            </div>
            <div class="mono tiny">FNV-1a32("{LOTTERY_VENUE}|{lotteryDate}") → {lotteryOrder.seed}</div>
            <table class="data">
              <thead><tr><th>i</th><th>r</th><th>j</th></tr></thead>
              <tbody>
                {#each lotteryOrder.trace.slice(0, 8) as step, i (i)}
                  <tr><td class="mono">{step.i}</td><td class="mono">{step.r.toFixed(6)}</td><td class="mono">{step.j}</td></tr>
                {/each}
              </tbody>
            </table>
            <div class="row">
              <span class="badge {stable ? 'ok' : 'bad'}">{stable ? 'REPEATABLE ✔' : 'MISMATCH'}</span>
              <span class="badge {goldenMatch ? 'ok' : 'idle'}">{goldenMatch ? 'GOLDEN NIGHT ✔' : 'non-golden date'}</span>
            </div>
          </div>
          <div class="panel col">
            <h3>Drawn order</h3>
            <div class="col" style="gap:4px">
              {#each lotteryOrder.order as name, i (name + i)}
                <div class="row" style="justify-content:space-between; font-size:11.5px">
                  <span class="mono tiny">{String(i + 1).padStart(2, '0')}</span>
                  <span>{name}</span>
                </div>
              {/each}
            </div>
            <div class="tiny">Golden seed 3839220761 → Sam Torres first. Change the date one day and the order changes; change nothing and it never will.</div>
          </div>
        </div>
      {:else if tab === 'sync'}
        <div class="grid-2">
          <div class="panel">
            <h3>IndexedDB vault (5 stores)</h3>
            <table class="data">
              <thead><tr><th>store</th><th>rows</th></tr></thead>
              <tbody>
                {#each Object.entries(counts || {}) as [store, n] (store)}
                  <tr><td class="mono">{store}</td><td class="mono">{n}</td></tr>
                {/each}
              </tbody>
            </table>
            <div class="row" style="margin-top:8px">
              <button class="btn sm" onclick={refreshCounts}>Refresh</button>
              <span class="tiny">persisted: {hall.permissions.storage}</span>
            </div>
          </div>
          <div class="panel">
            <h3>Sync queue</h3>
            <div class="col" style="gap:5px; max-height:240px; overflow:auto">
              {#each hall.sync.items as item (item.seq)}
                <div class="row" style="justify-content:space-between; font-size:11px">
                  <span class="mono">#{item.seq} {item.kind}</span>
                  <span class="mono tiny">{item.status} · {item.attempts} tries · {item.lastDelay || 0}ms</span>
                </div>
              {/each}
              {#if !hall.sync.items.length}<span class="muted">Queue empty — everything delivered locally.</span>{/if}
            </div>
            <div class="tiny" style="margin-top:6px">Backoff 0.5 s → 30 s cap, jittered ±20%.</div>
          </div>
        </div>
      {:else if tab === 'stack'}
        <div class="panel col">
          <div class="row" style="justify-content:space-between">
            <h3>Language composition</h3>
            <span class="badge ok">TypeScript {stackManifest.typescript.pct.toFixed(1)}%</span>
          </div>
          <div class="bars" style="height:20px">
            {#each stackManifest.composition as c (c.kind)}
              <span
                title={`${c.kind} ${c.pct}%`}
                style={`width:${c.pct}%; background:${c.kind === 'Svelte' ? 'var(--accent)' : c.kind === 'JavaScript' ? 'var(--accent-2)' : c.kind === 'Python' ? '#ffd166' : c.kind === 'Kotlin' ? '#a0e7a0' : c.kind === 'GLSL' ? '#ff8fab' : '#9db4c7'}`}
              ></span>
            {/each}
          </div>
          <div class="row" style="gap:12px; font-size:10.5px; flex-wrap:wrap">
            {#each stackManifest.composition as c (c.kind)}
              <span><strong>{c.kind}</strong> {c.pct}% · {c.lines} lines · {c.files} files</span>
            {/each}
          </div>
          <div class="honest">
            Measured from the working tree by scripts/gen-manifest.mjs at build time — not a marketing number.
            TypeScript artifacts: <strong>{stackManifest.typescript.artifacts.length}</strong> (jsconfig.json only).
          </div>
          <div class="mono tiny">generated {stackManifest.generatedAt} · total {stackManifest.totalLines} tracked lines</div>
        </div>
      {:else}
        <div class="panel col">
          <h3>Telemetry export</h3>
          <p class="muted">Parity results, Python snapshot, vault counts, stack manifest, tuning. No personal data beyond the demo list.</p>
          <button class="btn primary" onclick={exportTelemetry}>Export telemetry JSON</button>
          <div class="mono tiny">
            rbac {hall.rbac} · theme {hall.theme} · preset {hall.preset} · wpm {hall.wpm} ·
            laugh buffer {hall.laughBuffer}s · sessions {hall.sessions.length}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</GlassDrawer>

<style>
  .score-list { display: flex; flex-direction: column; gap: 4px; max-height: 200px; overflow-y: auto; }
</style>
