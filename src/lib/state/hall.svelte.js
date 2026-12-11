/**
 * The hall's single source of truth. Svelte 5 runes, pure JS.
 * Local-first: every mutation lands in the IndexedDB vault immediately.
 */
import {
  COMEDIANS,
  SHOWS,
  BITS,
  SET_LISTS,
  LIGHT_SLOTS,
  RUNNING_ORDER,
  DEMO_BUCKET_NAMES,
  DEMO_NIGHT,
  buildLoftVenue
} from '../data/demoHall.js';
import { vault } from '../db/vault.js';
import { createSyncQueue } from '../db/syncQueue.js';
import { tick } from '../db/crdt.js';
import { draw, seedFor, seedHex } from '../engines/bucketLot.js';
import { detectLaughs } from '../engines/laughMeter.js';
import { setSeconds, lightSchedule, zoneAt, bitSeconds } from '../engines/setTimer.js';
import { encodePack, decodePack, packSummary } from '../share/packs.js';
import { micEngine } from '../audio/micEngine.js';

export const VENUE = buildLoftVenue();
export const LOTTERY_VENUE = 'LAUGH LOFT';

export const THEMES = [
  { id: 'obsidian', name: 'Dark Obsidian', hint: 'Club at midnight. Graphite glass.' },
  { id: 'daylight', name: 'Daylight Frost', hint: 'High-luminosity frosted white.' },
  { id: 'spotlight', name: 'Spotlight', hint: '620 nm amber — preserves night vision.' },
  { id: 'eco', name: 'Eco-Glass', hint: 'Low-GPU matte fallback. Locked 60 FPS.' }
];

export const CAPABILITIES = {
  standard: {
    label: 'Standard',
    blurb: 'Everything the paid apps gate — free.',
    features: ['browse', 'book', 'follow', 'bucket', 'light', 'calendar', 'oneSet', 'basicMeter']
  },
  pro: {
    label: 'Pro',
    blurb: 'Full LAUGH-TRACKER, SEAT-SIGHT picks, unlimited sets.',
    features: [
      'browse', 'book', 'follow', 'bucket', 'light', 'calendar', 'oneSet', 'basicMeter',
      'analytics', 'seatsRecommend', 'unlimitedSets', 'callbacks', 'share', 'seedReveal', 'export'
    ]
  },
  admin: {
    label: 'Admin',
    blurb: 'Engineering surfaces, parity board, internals.',
    features: [
      'browse', 'book', 'follow', 'bucket', 'light', 'calendar', 'oneSet', 'basicMeter',
      'analytics', 'seatsRecommend', 'unlimitedSets', 'callbacks', 'share', 'seedReveal', 'export',
      'inspector', 'micViewer', 'lotteryInternals', 'syncInternals', 'telemetry'
    ]
  }
};

export const PRESETS = [
  { id: 'guided', name: 'Guided', hint: 'Coach marks + confirmations' },
  { id: 'professional', name: 'Professional', hint: 'Default, quiet confidence' },
  { id: 'stage', name: 'Stage Mode', hint: 'Chrome collapses to THE LIGHT' }
];

const clone = (v) => JSON.parse(JSON.stringify(v));

export const hall = $state({
  ready: false,
  introOpen: true,
  view: 'desktop',
  theme: 'obsidian',
  themeAuto: false,
  rbac: 'standard',
  preset: 'professional',
  drawer: null,
  toasts: [],
  now: Date.now(),
  netOnline: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  dockIdle: false,
  today: new Date().toISOString().slice(0, 10),
  nightIndex: 0,
  selectedShowId: SHOWS[0].id,
  seatSelection: [],
  bookings: [],
  ticket: null,
  follows: [],
  runningOrder: RUNNING_ORDER.slice(),
  bucket: {
    date: DEMO_NIGHT.date,
    useDemoNight: true,
    signups: DEMO_BUCKET_NAMES.map((name, i) => ({
      id: `signup-${i + 1}`,
      name,
      minutes: [5, 3, 5, 7, 3, 5, 3, 5, 5, 3][i] ?? 5,
      newMaterial: i % 3 !== 0
    })),
    draw: null,
    overrides: [],
    revealOpen: false,
    drawnAt: null,
    confirmDraw: true
  },
  light: {
    open: false,
    running: false,
    paused: false,
    slotId: 'slot-5',
    slotSeconds: 300,
    elapsed: 0,
    zone: 'green',
    performerIndex: 0,
    nativeForeground: false,
    haptics: true,
    startedAt: 0,
    elapsedAtStart: 0
  },
  bits: clone(BITS),
  setLists: clone(SET_LISTS),
  activeSetId: 'set-tonight',
  selectedBitId: 'bit-airlines',
  wpm: 130,
  laughBuffer: 2.5,
  sessions: [],
  activeSessionId: null,
  meter: { mode: 'idle', frames: [], result: null, peak: -120, threshold: -40, live: false },
  permissions: {
    mic: 'prompt',
    notifications: 'prompt',
    motion: 'prompt',
    gamepad: 'prompt',
    haptics: 'prompt',
    camera: 'prompt',
    storage: 'prompt'
  },
  gamepad: { connected: false, id: null, seen: {} },
  sync: { online: true, items: [], pending: 0, lastDelay: null },
  parity: { results: [], timings: null, python: null, checkedAt: null, running: false },
  packs: { lastShare: null, lastImport: null },
  coach: { seen: false }
});

export function can(feature) {
  return CAPABILITIES[hall.rbac].features.includes(feature);
}

export function toast(message, kind = 'info', ms = 3400) {
  const id = Math.random().toString(36).slice(2, 8);
  hall.toasts.push({ id, message, kind, at: Date.now() });
  setTimeout(() => {
    hall.toasts = hall.toasts.filter((t) => t.id !== id);
  }, ms);
  return id;
}

export function currentShow() {
  return SHOWS.find((s) => s.id === hall.selectedShowId) || SHOWS[0];
}

export function tonightShow() {
  return SHOWS[0];
}

export function activeSet() {
  return hall.setLists.find((s) => s.id === hall.activeSetId) || hall.setLists[0];
}

export function bitsForSet(setList) {
  if (!setList) return [];
  return setList.bitIds.map((id) => hall.bits.find((b) => b.id === id)).filter(Boolean);
}

export function setTiming(setList = activeSet()) {
  const bits = bitsForSet(setList);
  const total = setSeconds(bits, hall.wpm, hall.laughBuffer);
  const slot = LIGHT_SLOTS.find((s) => s.id === (setList?.slotId || 'slot-5')) || LIGHT_SLOTS[1];
  return { bits, total, slotSeconds: slot.seconds, slot, schedule: lightSchedule(slot.seconds) };
}

export function bitTiming(bit) {
  return bitSeconds(bit.words, bit.laughLines, hall.wpm, hall.laughBuffer);
}

/* ------------------------------------------------------------------ settings */

export async function persistSetting(key, value) {
  await vault.setSetting(key, value).catch(() => {});
}

export async function setTheme(id) {
  hall.theme = id;
  hall.themeAuto = false;
  await persistSetting('theme', id);
}

export async function setRbac(tier) {
  hall.rbac = tier;
  await persistSetting('rbac', tier);
  toast(`${CAPABILITIES[tier].label} tier active — ${CAPABILITIES[tier].blurb}`, 'rbac');
}

export async function setPreset(preset) {
  hall.preset = preset;
  if (preset === 'stage') {
    hall.theme = 'spotlight';
    hall.light.open = true;
    toast('Stage Mode — chrome collapsed, Spotlight theme, haptics maxed.', 'stage');
  }
  await persistSetting('preset', preset);
}

export function openDrawer(name) {
  hall.drawer = name;
}

export function closeDrawer() {
  hall.drawer = null;
}

export function toggleView() {
  hall.view = hall.view === 'desktop' ? 'phone' : 'desktop';
}

/* --------------------------------------------------------------- permissions */

const PERMISSION_LABEL = {
  mic: 'Microphone',
  notifications: 'Notifications',
  motion: 'Gyroscope / IMU',
  gamepad: 'Gamepad',
  haptics: 'Haptics',
  camera: 'Camera',
  storage: 'Durable storage'
};

export async function requestPermission(kind) {
  try {
    if (kind === 'mic') {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const t of stream.getTracks()) t.stop();
      hall.permissions.mic = 'active';
      toast('Microphone ACTIVE — LAUGH-TRACKER will analyse the room.', 'ok');
    } else if (kind === 'notifications') {
      if (!('Notification' in window)) throw new Error('unsupported');
      const result = await Notification.requestPermission();
      hall.permissions.notifications = result === 'granted' ? 'active' : 'denied';
      toast(result === 'granted' ? 'Bucket-call reminders ACTIVE.' : 'Notifications RESTRICTED — in-app badges only.', result === 'granted' ? 'ok' : 'warn');
    } else if (kind === 'motion') {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        hall.permissions.motion = r === 'granted' ? 'active' : 'denied';
      } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        hall.permissions.motion = 'active';
      } else {
        hall.permissions.motion = 'simulated';
      }
    } else if (kind === 'gamepad') {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      hall.permissions.gamepad = pads.length ? 'active' : 'denied';
      toast(pads.length ? `Gamepad ACTIVE — ${pads[0].id}` : 'No gamepad — keyboard and touch control THE LIGHT.', pads.length ? 'ok' : 'warn');
    } else if (kind === 'haptics') {
      hall.permissions.haptics = navigator.vibrate ? 'active' : 'denied';
      toast(navigator.vibrate ? 'Haptics ACTIVE — zone changes will pulse.' : 'Haptics unavailable — visual-only feedback.', navigator.vibrate ? 'ok' : 'warn');
    } else if (kind === 'camera') {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      for (const t of stream.getTracks()) t.stop();
      hall.permissions.camera = 'active';
    } else if (kind === 'storage') {
      const persisted = await navigator.storage?.persist?.();
      hall.permissions.storage = persisted ? 'active' : 'denied';
      toast(persisted ? 'Offline hall vault is durable.' : 'Storage not persisted — warning banner shown.', persisted ? 'ok' : 'warn');
    }
    await persistSetting('permissions', { ...hall.permissions });
  } catch (err) {
    if (kind === 'mic') {
      hall.permissions.mic = 'denied';
      toast('Microphone RESTRICTED — SIMULATOR ACTIVE will drive the meter.', 'warn');
    } else {
      hall.permissions[kind] = 'denied';
      toast(`${PERMISSION_LABEL[kind] || kind} RESTRICTED — retry from the Gatekeeper.`, 'warn');
    }
    await persistSetting('permissions', { ...hall.permissions });
  }
}

export async function simulatePermission(kind) {
  hall.permissions[kind] = 'simulated';
  await persistSetting('permissions', { ...hall.permissions });
  toast(`${PERMISSION_LABEL[kind] || kind} SIMULATOR ACTIVE.`, 'sim');
}

export function permissionBadge(kind) {
  const v = hall.permissions[kind];
  if (v === 'active') return { label: 'ACTIVE', cls: 'ok' };
  if (v === 'simulated') return { label: 'SIMULATOR ACTIVE', cls: 'sim' };
  if (v === 'denied') return { label: 'RESTRICTED', cls: 'bad' };
  return { label: 'ASK', cls: 'idle' };
}

/* -------------------------------------------------------------------- booking */

export function toggleSeat(seatId) {
  const idx = hall.seatSelection.indexOf(seatId);
  if (idx >= 0) hall.seatSelection.splice(idx, 1);
  else {
    if (hall.seatSelection.length >= 4) {
      toast('Demo booking caps at 4 seats.', 'warn');
      return;
    }
    hall.seatSelection.push(seatId);
  }
}

export async function bookSelected() {
  if (!hall.seatSelection.length) {
    toast('Tap a seat on the map first.', 'warn');
    return null;
  }
  const show = currentShow();
  const ticket = {
    id: 'tkt-' + Math.random().toString(36).slice(2, 8),
    showId: show.id,
    showTitle: show.title,
    night: show.night,
    time: show.time,
    seats: hall.seatSelection.slice().sort(),
    issuedAt: new Date().toISOString(),
    kind: 'ticket',
    label: 'Demo booking — no payment processing wired.'
  };
  hall.bookings.push(ticket);
  hall.ticket = ticket;
  hall.seatSelection = [];
  await vault
    .put('shows', { id: 'bookings', items: clone(hall.bookings), updatedAt: Date.now() })
    .catch(() => {});
  syncQueue.enqueue('booking', { ticketId: ticket.id, seats: ticket.seats }).catch(() => {});
  vibrate([18, 40, 22]);
  toast(`Demo booking confirmed — ${ticket.seats.join(', ')}. QR ticket issued.`, 'ok');
  return ticket;
}

export function closeTicket() {
  hall.ticket = null;
}

/* --------------------------------------------------------------------- social */

export async function toggleFollow(comedianId) {
  const idx = hall.follows.indexOf(comedianId);
  if (idx >= 0) hall.follows.splice(idx, 1);
  else hall.follows.push(comedianId);
  await vault
    .put('shows', { id: 'follows', ids: hall.follows.slice(), hlc: tick(), updatedAt: Date.now() })
    .catch(() => {});
  syncQueue.enqueue('follow', { comedianId, following: idx < 0 }).catch(() => {});
  const comic = COMEDIANS.find((c) => c.id === comedianId);
  toast(
    idx >= 0 ? `Unfollowed ${comic?.name}` : `Following ${comic?.name} — new-show alerts on.`,
    idx >= 0 ? 'info' : 'ok'
  );
}

export function isFollowing(comedianId) {
  return hall.follows.includes(comedianId);
}

/* --------------------------------------------------------------------- bucket */

export function bucketSeed() {
  return seedFor(LOTTERY_VENUE, hall.bucket.date);
}

export function bucketNames() {
  return hall.bucket.signups.map((s) => s.name);
}

export function signUpBucket({ name, minutes, newMaterial }) {
  const clean = String(name || '').trim();
  if (!clean) {
    toast('A name is required to enter the bucket.', 'warn');
    return null;
  }
  const signup = {
    id: 'signup-' + Math.random().toString(36).slice(2, 8),
    name: clean,
    minutes: Number(minutes) || 5,
    newMaterial: !!newMaterial,
    at: Date.now()
  };
  hall.bucket.signups.push(signup);
  hall.bucket.draw = null;
  toast(`${clean} is in the bucket (${signup.minutes} min${signup.newMaterial ? ', new material' : ''}).`, 'ok');
  return signup;
}

export function runBucketDraw() {
  const names = bucketNames();
  if (!names.length) {
    toast('The bucket is empty.', 'warn');
    return null;
  }
  const result = draw(names, LOTTERY_VENUE, hall.bucket.date);
  hall.bucket.draw = result;
  hall.bucket.overrides = [];
  hall.bucket.drawnAt = new Date().toISOString();
  hall.bucket.revealOpen = true;
  const log = {
    id: 'draw-' + Date.now().toString(36),
    kind: 'lottery',
    venue: LOTTERY_VENUE,
    date: hall.bucket.date,
    seed: result.seed,
    seedHex: seedHex(result.seed),
    order: result.order.slice(),
    names: names.slice(),
    trace: result.trace.slice(0, 6),
    at: Date.now()
  };
  hall.sessions.unshift(log);
  hall.sessions = hall.sessions.slice(0, 40);
  vault.put('sessions', log).catch(() => {});
  vibrate([10, 30, 10]);
  toast(`Seeded draw complete — seed ${seedHex(result.seed)}.`, 'ok');
  return result;
}

export function applyOverrideOrder(names) {
  hall.bucket.overrides = names.slice();
  toast('Running order overridden by host. Original seeded order is preserved in the Inspector.', 'info');
}

export function bucketCallNext() {
  if (hall.permissions.notifications === 'active' && 'Notification' in window) {
    const next = hall.bucket.overrides[0] || hall.bucket.draw?.order?.[0] || bucketNames()[0];
    new Notification('LAUGH LOFT — you are on in 5', { body: `${next}, you are next in the bucket.` });
  }
  toast('Bucket call sent to the next comic.', 'ok');
}

/* ---------------------------------------------------------------------- light */

export function lightScheduleNow() {
  return lightSchedule(hall.light.slotSeconds);
}

export function openLight(slotSeconds) {
  if (slotSeconds) {
    hall.light.slotSeconds = slotSeconds;
    const match = LIGHT_SLOTS.find((s) => s.seconds === slotSeconds);
    if (match) hall.light.slotId = match.id;
  }
  hall.light.open = true;
  hall.light.elapsed = 0;
  hall.light.elapsedAtStart = 0;
  hall.light.startedAt = 0;
  hall.light.zone = 'green';
  // Spotlight theme is auto-offered for the darkroom
  if (hall.theme !== 'spotlight' && hall.theme !== 'eco') {
    hall.themeAuto = true;
  }
}

export function closeLight() {
  hall.light.open = false;
  hall.light.running = false;
  hall.light.paused = false;
  hall.light.elapsed = 0;
  hall.light.zone = 'green';
}

/** Wall-clock anchored elapsed time — no rAF accumulation drift. */
export function lightElapsedNow(now = performance.now()) {
  const l = hall.light;
  if (!l.running || l.paused || !l.startedAt) return l.elapsed;
  return Math.min(l.slotSeconds, l.elapsedAtStart + (now - l.startedAt) / 1000);
}

export function lightStart() {
  const l = hall.light;
  if (!l.running) {
    l.elapsedAtStart = l.elapsed;
    l.running = true;
    l.paused = false;
  } else if (l.paused) {
    l.elapsedAtStart = l.elapsed;
    l.startedAt = performance.now();
    l.paused = false;
  }
  if (!l.startedAt) l.startedAt = performance.now();
}

export function lightPause() {
  const l = hall.light;
  if (!l.running) return;
  if (!l.paused) {
    l.elapsed = lightElapsedNow();
    l.elapsedAtStart = l.elapsed;
    l.paused = true;
  } else {
    l.elapsedAtStart = l.elapsed;
    l.startedAt = performance.now();
    l.paused = false;
  }
}

export function lightReset() {
  hall.light.elapsed = 0;
  hall.light.elapsedAtStart = 0;
  hall.light.startedAt = 0;
  hall.light.zone = 'green';
  hall.light.running = false;
  hall.light.paused = false;
}

export function lightAdvancePerformer() {
  hall.light.performerIndex = (hall.light.performerIndex + 1) % hall.runningOrder.length;
  hall.light.elapsed = 0;
  hall.light.elapsedAtStart = 0;
  hall.light.startedAt = 0;
  hall.light.running = false;
  hall.light.paused = false;
  hall.light.zone = 'green';
  toast(`Handoff — ${COMEDIANS.find((c) => c.id === hall.runningOrder[hall.light.performerIndex])?.name} is up.`, 'info');
}

export function setLightSlot(slotId) {
  const slot = LIGHT_SLOTS.find((s) => s.id === slotId);
  if (!slot) return;
  hall.light.slotId = slot.id;
  hall.light.slotSeconds = slot.seconds;
  hall.light.elapsed = 0;
  hall.light.elapsedAtStart = 0;
  hall.light.startedAt = 0;
  hall.light.zone = 'green';
  hall.light.running = false;
  hall.light.paused = false;
}

export function lightZoneTick(elapsed) {
  hall.light.elapsed = elapsed;
  const zone = zoneAt(elapsed, hall.light.slotSeconds);
  if (zone !== hall.light.zone) {
    hall.light.zone = zone;
    if (hall.light.haptics) {
      if (zone === 'yellow') vibrate([60, 40, 60]);
      else if (zone === 'red') vibrate([180]);
      else if (zone === 'blackout') vibrate([320, 80, 320]);
    }
    if (zone === 'yellow') toast('YELLOW — one minute to wrap.', 'warn', 2200);
    if (zone === 'red') toast('RED — wrap it up.', 'bad', 2200);
    if (zone === 'blackout') {
      toast('BLACKOUT — hands together.', 'info', 2600);
      hall.light.running = false;
    }
  }
}

export function vibrate(pattern) {
  try {
    if (navigator.vibrate && hall.permissions.haptics !== 'denied') navigator.vibrate(pattern);
  } catch {}
}

/* --------------------------------------------------------------------- studio */

export async function persistBits() {
  const bits = hall.bits.map((b) => ({ ...b, updatedAt: Date.now() }));
  for (const bit of bits) await vault.put('bits', bit).catch(() => {});
  await vault
    .put('bits', { id: 'sets', kind: 'sets', setLists: clone(hall.setLists), updatedAt: Date.now() })
    .catch(() => {});
}

export function selectBit(id) {
  hall.selectedBitId = id;
}

export function addBit() {
  const bit = {
    id: 'bit-' + Math.random().toString(36).slice(2, 8),
    title: 'Untitled bit',
    body: '',
    words: 0,
    laughLines: 0,
    tags: [],
    setListId: null
  };
  hall.bits.unshift(bit);
  hall.selectedBitId = bit.id;
  persistBits();
  return bit;
}

export function updateBit(id, patch) {
  const bit = hall.bits.find((b) => b.id === id);
  if (!bit) return;
  Object.assign(bit, patch);
  if ('body' in patch && !('words' in patch)) {
    bit.words = (patch.body.trim().match(/\S+/g) || []).length;
  }
  persistBits();
}

export function deleteBit(id) {
  hall.bits = hall.bits.filter((b) => b.id !== id);
  for (const set of hall.setLists) set.bitIds = set.bitIds.filter((b) => b !== id);
  persistBits();
  toast('Bit deleted from the library.', 'info');
}

export function toggleLaughLine(id, lineIndex) {
  const bit = hall.bits.find((b) => b.id === id);
  if (!bit) return;
  bit.laughMarker = bit.laughMarker || {};
  bit.laughMarker[lineIndex] = !bit.laughMarker[lineIndex];
  bit.laughLines = Object.values(bit.laughMarker).filter(Boolean).length;
  persistBits();
}

export function setWpm(value) {
  hall.wpm = Math.max(80, Math.min(200, Number(value) || 130));
  persistSetting('wpm', hall.wpm);
}

export function setLaughBuffer(value) {
  hall.laughBuffer = Math.max(0, Math.min(10, Number(value) || 2.5));
  persistSetting('laughBuffer', hall.laughBuffer);
}

export function addBitToActiveSet(bitId) {
  if (!can('unlimitedSets') && hall.setLists.length >= 1 && !hall.setLists.find((s) => s.id === hall.activeSetId)?.bitIds.includes(bitId)) {
    const set = activeSet();
    if (set.bitIds.length >= 10) {
      toast('Standard tier: 1 set list, 10 bits max. Pro removes the cap.', 'warn');
      return;
    }
  }
  const set = activeSet();
  if (!set) return;
  if (set.bitIds.includes(bitId)) {
    toast('Already in this set.', 'info');
    return;
  }
  set.bitIds.push(bitId);
  persistBits();
  toast('Added to the set.', 'ok');
}

export function removeFromActiveSet(bitId) {
  const set = activeSet();
  set.bitIds = set.bitIds.filter((id) => id !== bitId);
  persistBits();
}

export function moveInSet(bitId, direction) {
  const set = activeSet();
  const i = set.bitIds.indexOf(bitId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= set.bitIds.length) return;
  [set.bitIds[i], set.bitIds[j]] = [set.bitIds[j], set.bitIds[i]];
  persistBits();
}

export function reorderSet(order) {
  const set = activeSet();
  set.bitIds = order.slice();
  persistBits();
}

export function newSetList() {
  if (!can('unlimitedSets') && hall.setLists.length >= 1) {
    toast('Standard tier includes 1 set list. Pro unlocks unlimited.', 'warn');
    return;
  }
  const set = {
    id: 'set-' + Math.random().toString(36).slice(2, 8),
    name: `Set ${hall.setLists.length + 1}`,
    bitIds: [],
    slotId: 'slot-5',
    note: ''
  };
  hall.setLists.push(set);
  hall.activeSetId = set.id;
  persistBits();
}

export function renameActiveSet(name) {
  const set = activeSet();
  if (!set) return;
  set.name = name;
  persistBits();
}

/* ------------------------------------------------------------------------ lab */

export async function startMeter() {
  hall.meter.frames = [];
  hall.meter.result = null;
  hall.meter.live = true;
  if (hall.permissions.mic === 'prompt') {
    // First run: ask for the mic once, then fall back honestly.
    await requestPermission('mic');
  }
  try {
    if (hall.permissions.mic === 'active') {
      await micEngine.startMic();
      hall.meter.mode = 'mic';
    } else {
      micEngine.startDemo({ loop: true });
      hall.meter.mode = 'demo';
    }
  } catch {
    hall.permissions.mic = 'denied';
    micEngine.startDemo({ loop: true });
    hall.meter.mode = 'demo';
  }
  toast(
    hall.meter.mode === 'mic'
      ? 'LAUGH-TRACKER listening — energy-based burst detection.'
      : 'SIMULATOR ACTIVE — generated demo crowd drives the meter.',
    hall.meter.mode === 'mic' ? 'ok' : 'sim'
  );
}

/** Replay a recorded session through the meter (per-bit timeline, live LPM). */
export async function startReplayMeter(frames) {
  if (!frames?.length) {
    toast('That session has no envelope to replay.', 'warn');
    return;
  }
  await micEngine.stop();
  hall.meter.frames = [];
  hall.meter.result = null;
  hall.meter.live = true;
  micEngine.startDemo({ frames, loop: false });
  hall.meter.mode = 'replay';
  toast('REPLAY — recorded set driving the meter.', 'sim');
}

export async function stopMeter() {
  await micEngine.stop();
  hall.meter.live = false;
  hall.meter.mode = 'idle';
}

export async function analyseMeterFrames(frames) {
  if (!frames.length) return null;
  const result = detectLaughs(frames, 25, frames.length * 25);
  hall.meter.result = result;
  return result;
}

export async function saveSession(label, frames, extra = {}) {
  if (!frames?.length) {
    toast('No envelope to save yet — run the meter first.', 'warn');
    return null;
  }
  const result = detectLaughs(frames, 25, frames.length * 25);
  const session = {
    id: 'ses-' + Date.now().toString(36),
    kind: 'laugh',
    label,
    frames: frames.slice(),
    durationMs: frames.length * 25,
    events: result.events,
    lpm: result.lpm,
    peak: result.peak,
    threshold: result.threshold,
    source: hall.meter.mode,
    ...extra,
    at: Date.now()
  };
  hall.sessions = [session, ...hall.sessions].slice(0, 40);
  await vault.put('sessions', session).catch(() => {});
  hall.activeSessionId = session.id;
  toast(`Session saved — ${result.events.length} laugh events, ${result.lpm.toFixed(1)} LPM.`, 'ok');
  return session;
}

/* ---------------------------------------------------------------------- share */

export const syncQueue = createSyncQueue({
  deliver: async (op) => {
    await new Promise((r) => setTimeout(r, 120));
    if (!hall.sync.online) throw new Error('offline');
    return op;
  },
  onChange: (snap) => {
    hall.sync.items = snap.items;
    hall.sync.pending = snap.items.length;
    const last = snap.items[snap.items.length - 1];
    hall.sync.lastDelay = last?.lastDelay || null;
  }
});

export async function setOnline(value) {
  hall.sync.online = value;
  syncQueue.setOnline(value);
  toast(value ? 'Sync online — outbox draining.' : 'Sync offline — everything stays local and queues.', value ? 'ok' : 'warn');
}

export async function sharePack(pack) {
  const code = encodePack(pack);
  hall.packs.lastShare = { code, summary: packSummary(pack), at: Date.now() };
  await syncQueue.enqueue('share', { code, kind: pack.kind });
  await vault.setSetting('lastShare', hall.packs.lastShare).catch(() => {});
  toast('Share code minted — QR ready.', 'ok');
  return code;
}

export async function importPack(code) {
  try {
    const pack = decodePack(code);
    hall.packs.lastImport = pack;
    if (pack.kind === 'set' && pack.bits) {
      for (const b of pack.bits) {
        const existing = hall.bits.find((x) => x.title === b.title && x.body === b.body);
        if (!existing) {
          hall.bits.unshift({
            id: 'bit-' + Math.random().toString(36).slice(2, 8),
            title: b.title,
            body: b.body,
            tags: b.tags || [],
            laughLines: b.laughLines || 0,
            words: (b.body.trim().match(/\S+/g) || []).length,
            setListId: null
          });
        }
      }
      const set = {
        id: 'set-' + Math.random().toString(36).slice(2, 8),
        name: pack.name || 'Imported set',
        bitIds: hall.bits
          .filter((b) => pack.bits.some((p) => p.title === b.title))
          .map((b) => b.id),
        slotId: 'slot-5',
        note: 'Imported pack'
      };
      hall.setLists.push(set);
      hall.activeSetId = set.id;
      persistBits();
      toast(`Imported set “${set.name}” — ${set.bitIds.length} bits.`, 'ok');
    } else if (pack.kind === 'lineup' || pack.kind === 'venue') {
      toast(`Imported ${packSummary(pack)}.`, 'ok');
    } else {
      toast('Pack imported.', 'ok');
    }
    await syncQueue.enqueue('import', { code });
    return pack;
  } catch (err) {
    toast(`Could not read pack — ${err.message}`, 'warn');
    return null;
  }
}

/* ------------------------------------------------------------------- reminders */

/**
 * Show reminders + bucket calls.
 * Native: Capacitor LaughAlarm (setExactAndAllowWhileIdle, boot-rescheduled).
 * Web: Notification API via a local timer; in-app badge when denied.
 */
export async function scheduleReminder({ id, atMillis, title, body }) {
  const plugin = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.LaughAlarm : null;
  if (plugin) {
    try {
      const res = await plugin.schedule({ id, atMillis, title, body });
      toast(res?.exact === false ? 'Alarm scheduled (inexact — exact alarms restricted).' : 'Exact alarm scheduled natively.', 'ok');
      return { native: true, exact: res?.exact !== false };
    } catch {
      toast('Native alarm unavailable — falling back to the in-app reminder.', 'warn');
    }
  }
  const delay = atMillis - Date.now();
  if (delay <= 0) {
    toast('That reminder time has already passed.', 'warn');
    return { native: false };
  }
  if (hall.permissions.notifications === 'active' || (typeof Notification !== 'undefined' && Notification.permission === 'granted')) {
    setTimeout(() => {
      try {
        new Notification(title, { body });
      } catch {}
    }, Math.min(delay, 2147483000));
    toast(`Reminder set — ${title} in ${Math.max(1, Math.round(delay / 60000))} min.`, 'ok');
    return { native: false, scheduled: true };
  }
  toast('Notifications RESTRICTED — the reminder is an in-app badge only.', 'warn');
  return { native: false, scheduled: false };
}

export function watchNativeLight(onZone) {
  const plugin = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.LaughTimer : null;
  if (!plugin?.addListener) return () => {};
  const handle = plugin.addListener('lightZone', (data) => {
    if (data?.zone) {
      hall.light.zone = data.zone;
      hall.light.elapsed = (data.elapsedMillis || 0) / 1000;
      if (hall.light.haptics) vibrate(data.zone === 'red' ? [180] : data.zone === 'blackout' ? [320, 80, 320] : [60, 40, 60]);
      if (onZone) onZone(data.zone);
    }
  });
  return () => {
    Promise.resolve(handle).then((h) => h?.remove?.()).catch(() => {});
  };
}

/* ------------------------------------------------------------------ bootstrap */

export async function initHall() {
  await vault.ready();
  const settings = await vault.settings().catch(() => ({}));
  if (settings.theme) hall.theme = settings.theme;
  if (settings.rbac) hall.rbac = settings.rbac;
  if (settings.preset) hall.preset = settings.preset;
  if (settings.wpm) hall.wpm = settings.wpm;
  if (settings.laughBuffer) hall.laughBuffer = settings.laughBuffer;
  if (settings.permissions) hall.permissions = { ...hall.permissions, ...settings.permissions };
  if (settings.coach) hall.coach = settings.coach;
  if (settings.lastShare) hall.packs.lastShare = settings.lastShare;

  const storedBits = (await vault.all('bits').catch(() => [])) || [];
  const bitDocs = storedBits.filter((b) => b.kind !== 'sets' && b.kind !== 'running-order');
  if (bitDocs.length) {
    hall.bits = bitDocs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } else {
    await persistBits();
  }
  const setsDoc = storedBits.find((b) => b.id === 'sets');
  if (setsDoc?.setLists?.length) hall.setLists = setsDoc.setLists;

  const followsDoc = await vault.get('shows', 'follows').catch(() => null);
  if (followsDoc?.ids) hall.follows = followsDoc.ids;
  const bookingsDoc = await vault.get('shows', 'bookings').catch(() => null);
  if (bookingsDoc?.items) hall.bookings = bookingsDoc.items;
  const orderDoc = await vault.get('bits', 'running-order').catch(() => null);
  if (orderDoc?.order) hall.runningOrder = orderDoc.order;

  const sessions = (await vault.all('sessions').catch(() => [])) || [];
  hall.sessions = sessions.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 40);

  hall.permissions.gamepad = navigator.getGamepads && Array.from(navigator.getGamepads()).filter(Boolean).length ? 'active' : 'prompt';
  hall.permissions.haptics = navigator.vibrate ? 'active' : 'prompt';
  try {
    if (navigator.storage?.persist) {
      const persisted = await navigator.storage.persisted();
      hall.permissions.storage = persisted ? 'active' : await navigator.storage.persist() ? 'active' : 'denied';
    }
  } catch {}
  hall.ready = true;
  await syncQueue.start();
}

export { seedHex, lightSchedule, bitSeconds };
export { LIGHT_SLOTS, SHOWS, COMEDIANS, DEMO_NIGHT, DEMO_BUCKET_NAMES };
