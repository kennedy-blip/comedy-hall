/**
 * LAUGH-TRACKER — RMS envelope + adaptive-threshold burst clustering.
 * Mirror of python_laugh/laugh.py. Same float64 op order, bit-identical.
 *
 * Honest labelling: laugh events are detected by VOLUME BURSTS — an audio-energy
 * approximation, not AI laughter recognition.
 */
export const HOP_MS = 25.0;
export const WINDOW_MS = 50.0;
export const ONSET_MARGIN_DB = 6.0;
export const FLOOR_DB = -40.0;
export const HYSTERESIS_DB = 3.0;
export const RELEASE_FRAMES = 5;
export const MERGE_GAP_MS = 400.0;
export const MIN_EVENT_MS = 200.0;
export const EPS = 1e-9;

/** 20*log10(rms + 1e-9) */
export function dbfs(rms) {
  return 20.0 * Math.log10(rms + EPS);
}

/** thr = max(meanDb + margin, floor) */
export function adaptiveThreshold(frames, margin = ONSET_MARGIN_DB, floor = FLOOR_DB) {
  let sum = 0;
  for (let i = 0; i < frames.length; i++) sum += frames[i];
  const mean = sum / frames.length;
  return Math.max(mean + margin, floor);
}

/**
 * @param {number[]} frames dBFS per 25 ms frame
 * @returns {{events:number[][], lpm:number, peak:number, peakPerEvent:number[], threshold:number, durationMs:number}}
 */
export function detectLaughs(frames, hopMs = HOP_MS, durationMs = null) {
  const n = frames.length;
  if (n === 0) {
    return { events: [], lpm: 0, peak: -120, peakPerEvent: [], threshold: FLOOR_DB, durationMs: 0 };
  }
  const thr = adaptiveThreshold(frames);
  const raw = [];
  let i = 0;
  while (i < n) {
    if (frames[i] > thr) {
      const start = i;
      let lastAbove = i;
      let below = 0;
      let j = i + 1;
      while (j < n) {
        if (frames[j] > thr) {
          lastAbove = j;
          below = 0;
        } else {
          below += 1;
          if (below >= RELEASE_FRAMES) break;
        }
        j += 1;
      }
      raw.push([start, lastAbove]);
      i = j;
    } else {
      i += 1;
    }
  }

  // frame i occupies [i*hop, (i+1)*hop)
  const spans = raw.map(([s, e]) => [s * hopMs, (e + 1) * hopMs]);
  const merged = [];
  for (const span of spans) {
    const prev = merged[merged.length - 1];
    if (prev && span[0] - prev[1] < MERGE_GAP_MS) {
      prev[1] = Math.max(prev[1], span[1]);
    } else {
      merged.push([span[0], span[1]]);
    }
  }

  const events = merged.filter(([s, e]) => e - s >= MIN_EVENT_MS);
  const peakPerEvent = events.map(([startMs, endMs]) => {
    const a = Math.round(startMs / hopMs);
    const b = Math.round(endMs / hopMs);
    const slice = b > a ? frames.slice(a, b) : frames.slice(a, a + 1);
    return Math.max(...slice);
  });

  const totalMs = durationMs === null ? n * hopMs : durationMs;
  const minutes = totalMs / 60000.0;
  return {
    events,
    lpm: minutes > 0 ? events.length / minutes : 0,
    peak: Math.max(...frames),
    peakPerEvent,
    threshold: thr,
    durationMs: totalMs
  };
}

/** Mono PCM (-1..1) -> per-window dBFS. Reference path used by tests + simulator. */
export function envelopeDb(samples, sampleRate = 48000, windowMs = WINDOW_MS, hopMs = HOP_MS) {
  const win = Math.round((sampleRate * windowMs) / 1000);
  const hop = Math.round((sampleRate * hopMs) / 1000);
  const out = [];
  for (let start = 0; start <= samples.length - win; start += hop) {
    let acc = 0;
    for (let k = 0; k < win; k++) {
      const s = samples[start + k];
      acc += s * s;
    }
    out.push(dbfs(Math.sqrt(acc / win)));
  }
  return out;
}

/** Live LPM from an envelope (used by the meter's fast path). */
export function laughsPerMinute(events, durationMs) {
  const minutes = durationMs / 60000.0;
  return minutes > 0 ? events.length / minutes : 0;
}
