/**
 * Generated demo crowd audio — synthesised from the committed envelope fixture.
 * This is NOT a real audience recording and never claims to be. It exists so the
 * LAUGH-TRACKER can be demonstrated when the mic is denied (SIMULATOR ACTIVE).
 */
import fixture from '../data/crowdFixture.json';

export const DEMO_FIXTURE = fixture;

/** deterministic PRNG for the noise bed */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t) >>> 0;
    t = ((t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Render the fixture envelope to 16 kHz 16-bit mono WAV bytes. */
export function buildDemoWav(sampleRate = 16000) {
  const hop = Math.round((sampleRate * fixture.hopMs) / 1000);
  const frames = fixture.frames;
  const total = frames.length * hop;
  const samples = new Float32Array(total);
  const rng = mulberry32(0x1a5f3c);
  for (let f = 0; f < frames.length; f++) {
    const rms = Math.pow(10, frames[f] / 20);
    for (let k = 0; k < hop; k++) {
      // Box-Muller-ish gaussian, scaled so the block RMS tracks the fixture.
      const u = Math.max(1e-7, rng());
      const v = rng();
      const g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      samples[f * hop + k] = Math.max(-1, Math.min(1, g * rms * 0.8));
    }
  }
  const buffer = new ArrayBuffer(44 + total * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + total * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, total * 2, true);
  let offset = 44;
  for (let i = 0; i < total; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

let cachedUrl = null;
export function demoCrowdUrl() {
  if (cachedUrl) return cachedUrl;
  const bytes = buildDemoWav();
  try {
    cachedUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
  } catch {
    cachedUrl = '';
  }
  return cachedUrl;
}

export function fixtureFrames() {
  return fixture.frames.slice();
}
