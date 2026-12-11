/**
 * Mic capture -> AudioWorklet envelope feed. Falls back to SIMULATOR ACTIVE
 * (the generated demo crowd fixture) when the microphone is denied.
 *
 * Honest labelling: detection is audio-energy based, not laughter recognition.
 */
import { detectLaughs } from '../engines/laughMeter.js';
import { fixtureFrames } from './demoCrowd.js';

export class MicEngine {
  constructor() {
    this.mode = 'idle'; // idle | mic | demo
    this.frames = [];
    this.ctx = null;
    this.stream = null;
    this.node = null;
    this.source = null;
    this.timer = null;
    this.listeners = { frame: [], status: [] };
    this.sessionStart = 0;
    this.headRoomFrames = 0;
  }

  on(event, fn) {
    this.listeners[event]?.push(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    this.listeners[event] = (this.listeners[event] || []).filter((f) => f !== fn);
  }

  emit(event, payload) {
    for (const fn of this.listeners[event] || []) fn(payload);
  }

  status() {
    return {
      mode: this.mode,
      frames: this.frames.length,
      durationMs: this.frames.length * 25,
      result: this.frames.length ? detectLaughs(this.frames, 25, this.frames.length * 25) : null
    };
  }

  async startMic() {
    await this.stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('getUserMedia unavailable');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1
      }
    });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx({ sampleRate: 48000 });
    await ctx.audioWorklet.addModule(new URL('./worklet/envelope.js', import.meta.url));
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'laughloom-envelope', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1]
    });
    // keep the graph alive without feeding back to the speakers
    const mute = ctx.createGain();
    mute.gain.value = 0;
    node.connect(mute).connect(ctx.destination);
    node.port.onmessage = (e) => this.pushFrame(e.data.db, e.data.peak);
    source.connect(node);
    this.ctx = ctx;
    this.stream = stream;
    this.source = source;
    this.node = node;
    this.mode = 'mic';
    this.sessionStart = Date.now();
    this.emit('status', this.status());
    return this.status();
  }

  /**
   * SIMULATOR ACTIVE — replays the committed demo crowd envelope in real time.
   * Passing `frames` replays a recorded session instead (mode: 'replay').
   */
  startDemo({ loop = true, frames = null } = {}) {
    this.stop();
    this.mode = frames ? 'replay' : 'demo';
    this.demoFrames = frames ? frames.slice() : fixtureFrames();
    this.demoIndex = 0;
    this.demoLoop = loop;
    this.sessionStart = Date.now();
    this.timer = setInterval(() => this.demoTick(), 25);
    this.emit('status', this.status());
    return this.status();
  }

  demoTick() {
    if (!this.demoFrames?.length) return;
    const db = this.demoFrames[this.demoIndex % this.demoFrames.length];
    this.demoIndex += 1;
    if (!this.demoLoop && this.demoIndex >= this.demoFrames.length) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.pushFrame(db, Math.pow(10, db / 20));
  }

  pushFrame(db, peak = 0) {
    this.frames.push(Math.round(db * 100) / 100);
    if (this.frames.length > 4000) this.frames.shift();
    this.emit('frame', { db, peak, index: this.frames.length });
  }

  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.node) {
      try {
        this.node.port.postMessage('reset');
      } catch {}
      this.node.disconnect();
    }
    if (this.source) this.source.disconnect();
    if (this.stream) for (const track of this.stream.getTracks()) track.stop();
    if (this.ctx && this.ctx.state !== 'closed') await this.ctx.close().catch(() => {});
    this.node = null;
    this.source = null;
    this.stream = null;
    this.ctx = null;
    this.mode = 'idle';
    this.emit('status', this.status());
  }

  reset() {
    this.frames = [];
    this.emit('status', this.status());
  }
}

export const micEngine = new MicEngine();
