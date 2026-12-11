<script>
  import { hall, setOnline, syncQueue } from '../state/hall.svelte.js';
  import { backoffDelay, BASE_DELAY_MS, MAX_DELAY_MS } from '../db/syncQueue.js';

  let items = $derived(hall.sync.items);
  let nextDelay = $derived(items.length ? Math.min(...items.map((i) => i.lastDelay || backoffDelay(i.attempts || 0))) : 0);
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div>
      <div class="eyebrow">SYNC QUEUE · OUTBOX</div>
      <h3 style="font-size:18px; margin-top:2px">{items.length ? `${items.length} op${items.length === 1 ? '' : 's'} waiting` : 'Queue empty'}</h3>
    </div>
    <div class="row">
      <span class="badge {hall.sync.online ? 'ok' : 'bad'}">{hall.sync.online ? 'ONLINE' : 'OFFLINE'}</span>
      <button class="btn sm" onclick={() => setOnline(!hall.sync.online)}>{hall.sync.online ? 'Go offline' : 'Go online'}</button>
      <button class="btn sm" onclick={() => syncQueue.retryNow()}>Retry now</button>
    </div>
  </div>

  <div class="panel">
    <div class="row" style="justify-content:space-between">
      <span class="tiny">Exponential backoff · base {BASE_DELAY_MS} ms · cap {MAX_DELAY_MS} ms · ±20% jitter</span>
      <span class="mono tiny">{nextDelay ? `next retry ~${nextDelay} ms` : 'idle'}</span>
    </div>
    <div class="divider"></div>
    {#if items.length}
      <table class="data">
        <thead><tr><th>#</th><th>kind</th><th>attempts</th><th>status</th><th>next</th></tr></thead>
        <tbody>
          {#each items as item (item.seq)}
            <tr>
              <td class="mono">{item.seq}</td>
              <td>{item.kind}</td>
              <td class="mono">{item.attempts}</td>
              <td><span class="badge {item.status === 'offline' ? 'bad' : 'sim'}" style="height:18px; font-size:8px">{item.status}</span></td>
              <td class="mono tiny">{item.nextAttemptAt ? new Date(item.nextAttemptAt).toLocaleTimeString() : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else}
      <p class="muted">Everything is local-first. Mint a share pack or book a seat while offline to watch ops queue and back off.</p>
    {/if}
  </div>
  <div class="tiny">Queue lives in IndexedDB `outbox`. Closing the tab never loses an op.</div>
</div>
