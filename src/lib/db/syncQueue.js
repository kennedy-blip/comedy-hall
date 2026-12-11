/**
 * Outbox uploader with exponential backoff: 0.5 s -> 30 s cap, jittered ±20%.
 * Ops land in IndexedDB 'outbox' immediately, so closing the tab never loses one.
 */
import { vault } from './vault.js';

export const BASE_DELAY_MS = 500;
export const MAX_DELAY_MS = 30000;

export function backoffDelay(attempt) {
  const exp = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** Math.min(attempt, 8));
  const jitter = 0.8 + Math.random() * 0.4;
  return Math.min(MAX_DELAY_MS, Math.round(exp * jitter));
}

export function createSyncQueue({ deliver, onChange } = {}) {
  let timer = null;
  let running = false;
  let online = true;
  let items = [];

  async function refresh() {
    items = (await vault.all('outbox').catch(() => [])) || [];
    onChange?.({ items: items.slice(), online });
  }

  async function enqueue(kind, payload) {
    const op = { kind, payload, createdAt: Date.now(), attempts: 0, nextAttemptAt: 0, status: 'queued' };
    await vault.put('outbox', op);
    await refresh();
    schedule(0);
    return op;
  }

  function schedule(delay) {
    if (!running) return;
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }

  async function flush() {
    if (!running) return;
    await refresh();
    const due = items.find((it) => (it.nextAttemptAt || 0) <= Date.now());
    if (!due) {
      const next = items.reduce(
        (min, it) => Math.min(min, it.nextAttemptAt || Infinity),
        Date.now() + 1200
      );
      schedule(Math.max(200, Math.min(next - Date.now(), MAX_DELAY_MS)));
      return;
    }
    try {
      if (!online) throw new Error('offline');
      await (deliver ? deliver(due) : Promise.resolve());
      await vault.del('outbox', due.seq);
      await refresh();
      schedule(0);
    } catch {
      const attempts = (due.attempts || 0) + 1;
      const delay = backoffDelay(attempts);
      await vault.put('outbox', {
        ...due,
        attempts,
        nextAttemptAt: Date.now() + delay,
        status: online ? 'retrying' : 'offline',
        lastError: online ? 'transport' : 'offline',
        lastDelay: delay
      });
      await refresh();
      schedule(delay);
    }
  }

  return {
    async start() {
      running = true;
      await refresh();
      schedule(0);
    },
    stop() {
      running = false;
      clearTimeout(timer);
    },
    enqueue,
    setOnline(value) {
      online = value;
      onChange?.({ items: items.slice(), online });
      if (value) schedule(0);
    },
    get online() {
      return online;
    },
    snapshot() {
      return { items: items.slice(), online };
    },
    retryNow() {
      schedule(0);
    }
  };
}
