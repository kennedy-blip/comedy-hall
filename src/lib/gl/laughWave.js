/** WebGL2 envelope ribbon behind the LAUGH-TRACKER meter. */
import fragSource from '../../shaders/laugh-wave.frag?raw';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BUCKETS = 512;

function compile(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

export function createLaughWave(canvas) {
  if (!canvas) return null;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSource);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, BUCKETS, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(BUCKETS));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = {
    res: gl.getUniformLocation(program, 'uRes'),
    time: gl.getUniformLocation(program, 'uTime'),
    frames: gl.getUniformLocation(program, 'uFrames'),
    count: gl.getUniformLocation(program, 'uCount'),
    threshold: gl.getUniformLocation(program, 'uThreshold'),
    events: gl.getUniformLocation(program, 'uEvents'),
    eventCount: gl.getUniformLocation(program, 'uEventCount'),
    live: gl.getUniformLocation(program, 'uLive')
  };
  gl.uniform1i(u.frames, 0);

  const pixels = new Uint8Array(BUCKETS);
  let count = 0;
  let threshold = (-40 + 80) / 80;
  let events = [];
  let live = 0;
  let raf = null;
  let running = true;
  let last = 0;

  function setFrames(frames, thr = -40, evts = [], isLive = false) {
    count = frames.length;
    events = evts.slice(0, 8);
    threshold = Math.max(0, Math.min(1, (thr + 80) / 80));
    live = isLive ? 1 : 0;
    for (let i = 0; i < BUCKETS; i++) {
      const srcIdx = count ? Math.min(count - 1, Math.floor((i / BUCKETS) * count)) : 0;
      const db = count ? frames[srcIdx] : -80;
      pixels[i] = Math.max(0, Math.min(255, Math.round(((db + 80) / 80) * 255)));
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BUCKETS, 1, gl.RED, gl.UNSIGNED_BYTE, pixels);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = Math.max(1, w);
      canvas.height = Math.max(1, h);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    last = now;
    resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.time, now / 1000);
    gl.uniform1f(u.count, Math.max(1, count));
    gl.uniform1f(u.threshold, threshold);
    gl.uniform1i(u.eventCount, events.length);
    gl.uniform1f(u.live, live);
    const flat = new Float32Array(32);
    events.forEach((e, i) => {
      const startFrac = count ? e.startMs / (count * 25) : 0;
      const endFrac = count ? e.endMs / (count * 25) : 0;
      flat[i * 4] = Math.max(0, Math.min(1, startFrac));
      flat[i * 4 + 1] = Math.max(0, Math.min(1, endFrac));
      flat[i * 4 + 2] = 1;
      flat[i * 4 + 3] = 0;
    });
    gl.uniform4fv(u.events, flat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  raf = requestAnimationFrame(frame);

  return {
    ok: true,
    setFrames,
    dispose() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
    }
  };
}
