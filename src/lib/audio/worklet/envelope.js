/**
 * AudioWorklet — envelope math on the audio thread so the hall never janks.
 * 50 ms RMS windows, 25 ms hop -> dBFS frame per hop.
 */
const WINDOW_MS = 50;
const HOP_MS = 25;

class EnvelopeProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.win = Math.max(1, Math.round((sampleRate * WINDOW_MS) / 1000));
    this.hop = Math.max(1, Math.round((sampleRate * HOP_MS) / 1000));
    this.ring = new Float32Array(this.win);
    this.writeIndex = 0;
    this.sinceHop = 0;
    this.peakSinceHop = 0;
    this.frameCount = 0;
    this.port.onmessage = (e) => {
      if (e.data === 'reset') {
        this.ring.fill(0);
        this.writeIndex = 0;
        this.sinceHop = 0;
        this.frameCount = 0;
      }
    };
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      const s = channel[i];
      this.ring[this.writeIndex] = s;
      this.writeIndex = (this.writeIndex + 1) % this.win;
      this.sinceHop += 1;
      const abs = Math.abs(s);
      if (abs > this.peakSinceHop) this.peakSinceHop = abs;
      if (this.sinceHop >= this.hop) {
        let acc = 0;
        for (let k = 0; k < this.win; k++) {
          const v = this.ring[k];
          acc += v * v;
        }
        const rms = Math.sqrt(acc / this.win);
        const db = 20 * Math.log10(rms + 1e-9);
        this.frameCount += 1;
        this.port.postMessage({ db, rms, peak: this.peakSinceHop, t: this.frameCount * HOP_MS });
        this.sinceHop = 0;
        this.peakSinceHop = 0;
      }
    }
    return true;
  }
}

registerProcessor('laughloom-envelope', EnvelopeProcessor);
