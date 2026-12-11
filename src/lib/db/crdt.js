/**
 * Hybrid Logical Clock + last-writer-wins registers.
 * Follows, running orders and set edits merge deterministically across replicas
 * without a server: compare (wall, counter, node) lexicographically.
 */
let lastWall = 0;
let counter = 0;
export const NODE_ID = (() => {
  const key = 'laughloom-node';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = Math.random().toString(36).slice(2, 8);
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'web-' + Math.random().toString(36).slice(2, 6);
  }
})();

export function physicalNow() {
  return Date.now();
}

export function tick(now = physicalNow()) {
  if (now > lastWall) {
    lastWall = now;
    counter = 0;
  } else {
    counter += 1;
  }
  return { wall: lastWall, counter, node: NODE_ID };
}

export function observe(remote, now = physicalNow()) {
  if (!remote) return tick(now);
  if (remote.wall > lastWall) {
    lastWall = remote.wall;
    counter = remote.counter;
  } else if (remote.wall === lastWall) {
    counter = Math.max(counter, remote.counter);
  }
  return tick(now);
}

export function compareHlc(a, b) {
  if (!a) return -1;
  if (!b) return 1;
  if (a.wall !== b.wall) return a.wall < b.wall ? -1 : 1;
  if (a.counter !== b.counter) return a.counter < b.counter ? -1 : 1;
  if (a.node === b.node) return 0;
  return a.node < b.node ? -1 : 1;
}

export function hlcString(hlc) {
  if (!hlc) return '—';
  return `${hlc.wall.toString(36)}.${hlc.counter}.${hlc.node}`;
}

/** LWW register: {value, hlc}. Returns the winner (deterministic). */
export function lwwMerge(a, b) {
  if (!a) return b;
  if (!b) return a;
  return compareHlc(b.hlc, a.hlc) > 0 ? b : a;
}

/** Field-wise merge of two LWW-record maps. */
export function mergeRecords(a = {}, b = {}) {
  const out = { ...a };
  for (const [key, reg] of Object.entries(b)) out[key] = lwwMerge(out[key], reg);
  return out;
}

export function register(value, hlc = tick()) {
  return { value, hlc };
}

export function read(reg, fallback = null) {
  return reg ? reg.value : fallback;
}
