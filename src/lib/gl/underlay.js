/** WebGL2 stage-light underlay: beams + haze, reactive to live mic RMS. */
import fragSource from '../../shaders/spotlight-underlay.frag?raw';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('shader compile failed', gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

export function createUnderlay(canvas, { lowPower = false } = {}) {
  if (!canvas || lowPower) return null;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSource);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('program link failed', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'uRes');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uRms = gl.getUniformLocation(program, 'uRms');
  const uHue = gl.getUniformLocation(program, 'uHue');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uIntensity = gl.getUniformLocation(program, 'uIntensity');

  let rms = 0;
  let targetRms = 0;
  let pointer = [0.5, 0.85];
  let hue = 0.78;
  let intensity = 1;
  let raf = null;
  let running = true;
  let visible = true;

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

  const start = performance.now();
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    resize();
    rms += (targetRms - rms) * 0.08;
    const t = (now - start) / 1000;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uRms, rms);
    gl.uniform1f(uHue, hue);
    gl.uniform2f(uPointer, pointer[0], pointer[1]);
    gl.uniform1f(uIntensity, intensity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    visible = !document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    ok: true,
    setRms(value) {
      targetRms = Math.max(0, Math.min(1, value));
    },
    setHue(value) {
      hue = value;
    },
    setPointer(x, y) {
      pointer = [x, y];
    },
    setIntensity(value) {
      intensity = value;
    },
    dispose() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    }
  };
}
