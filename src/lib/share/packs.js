/**
 * LAUGH-LOOM://v1: share codes — base64url JSON. Offline, no server required.
 * Packs: set lists, lineup sheets, venue packs.
 */
export const PREFIX = 'LAUGH-LOOM://v1:';

export function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  const b64 = btoa(binary);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodePack(pack) {
  return PREFIX + b64urlEncode(JSON.stringify(pack));
}

export function decodePack(code) {
  const trimmed = String(code || '').trim();
  if (!trimmed.startsWith(PREFIX)) throw new Error('Not a LAUGH-LOOM pack');
  const pack = JSON.parse(b64urlDecode(trimmed.slice(PREFIX.length)));
  if (!pack || typeof pack !== 'object' || !pack.kind) throw new Error('Malformed pack');
  return pack;
}

export function setListPack(setList, bits, venue = 'LAUGH LOFT') {
  return {
    kind: 'set',
    v: 1,
    name: setList.name,
    venue,
    bits: bits.map((b) => ({ title: b.title, body: b.body, tags: b.tags, laughLines: b.laughLines })),
    slotSeconds: setList.slotSeconds ?? null,
    createdAt: new Date().toISOString()
  };
}

export function lineupPack(show, comedians) {
  return {
    kind: 'lineup',
    v: 1,
    show: show.title,
    night: show.night,
    time: show.time,
    venue: 'LAUGH LOFT',
    lineup: comedians.map((c) => ({ name: c.name, role: c.role, style: c.style })),
    createdAt: new Date().toISOString()
  };
}

export function venuePack(venue) {
  return {
    kind: 'venue',
    v: 1,
    name: venue.name,
    capacity: venue.capacity,
    rows: venue.rows,
    agePolicy: venue.agePolicy,
    drinkMinimum: venue.drinkMinimum,
    accessibility: venue.accessibility,
    createdAt: new Date().toISOString()
  };
}

export function packSummary(pack) {
  if (pack.kind === 'set') return `Set list · ${pack.bits?.length || 0} bits · ${pack.name}`;
  if (pack.kind === 'lineup') return `Lineup · ${pack.show} · ${pack.lineup?.length || 0} comics`;
  if (pack.kind === 'venue') return `Venue pack · ${pack.name} · ${pack.capacity} seats`;
  return 'Unknown pack';
}
