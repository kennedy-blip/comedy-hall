/**
 * THE BUCKET LOTTERY — deterministic seeded draw.
 * Mirror of python_laugh/bucketlot.py (FNV-1a 32 -> mulberry32 -> Fisher-Yates).
 */
export const FNV_OFFSET = 0x811c9dc5;
export const FNV_PRIME = 0x01000193;
export const MASK32 = 0xffffffff;

const encoder = new TextEncoder();

export function fnv1a32(text) {
  let h = FNV_OFFSET;
  const bytes = encoder.encode(text);
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, FNV_PRIME) >>> 0;
  }
  return h >>> 0;
}

export function seedFor(venue, date) {
  return fnv1a32(`${venue}|${date}`);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t) >>> 0;
    t = ((t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0) ^ t;
    t = t >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function draw(names, venue = 'LAUGH LOFT', date = '2025-01-06') {
  const seed = seedFor(venue, date);
  const rng = mulberry32(seed);
  const order = names.slice();
  const trace = [];
  for (let i = order.length - 1; i > 0; i--) {
    const r = rng();
    const j = Math.floor(r * (i + 1));
    trace.push({ i, j, r });
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return { seed, order, trace };
}

/** Same night + same list = same order. Always. Verify against another device. */
export function verify(names, venue, date, expectedOrder) {
  const out = draw(names, venue, date).order;
  return out.length === expectedOrder.length && out.every((n, i) => n === expectedOrder[i]);
}

export function seedHex(seed) {
  return '0x' + seed.toString(16).padStart(8, '0');
}
