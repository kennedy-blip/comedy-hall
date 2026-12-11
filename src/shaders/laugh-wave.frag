#version 300 es
precision highp float;

out vec4 fragColor;

uniform sampler2D uFrames;   // 512x1, red channel = (dBFS + 80) / 80
uniform float uCount;
uniform vec2  uRes;
uniform float uTime;
uniform vec4  uEvents[8];    // (startFrac, endFrac, bloom, 0)
uniform int   uEventCount;
uniform float uThreshold;    // normalised
uniform float uLive;

vec3 warm = vec3(1.0, 0.62, 0.26);
vec3 cool = vec3(0.36, 0.9, 0.82);
vec3 violet = vec3(0.66, 0.55, 1.0);

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float x = uv.x;

  float idx = clamp(x, 0.0, 1.0) * (uCount - 1.0);
  float v = texture(uFrames, vec2((idx + 0.5) / 512.0, 0.5)).r;
  float y = 0.12 + v * 0.72;

  // ribbon: glow around the envelope curve
  float d = abs(uv.y - y) * (uRes.y / uRes.x) * 1.4;
  float glow = 1.0 - smoothstep(0.0, 0.16, d);
  float core = 1.0 - smoothstep(0.0, 0.035, d);

  // ghost trail below the curve fills the room with light
  float fill = (1.0 - smoothstep(0.0, max(y, 0.001), uv.y)) * 0.10;

  vec3 col = mix(violet, cool, uv.y);
  col = mix(col, warm, smoothstep(0.55, 0.95, v) * 0.85);

  // threshold line
  float ty = 0.12 + uThreshold * 0.72;
  float thrLine = (1.0 - smoothstep(0.0, 0.004, abs(uv.y - ty))) * 0.5;

  float flares = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uEventCount) break;
    vec4 e = uEvents[i];
    float inSpan = smoothstep(e.x, e.x + 0.008, x) * (1.0 - smoothstep(e.y - 0.008, e.y, x));
    float pulse = 0.6 + 0.4 * sin(uTime * 3.1 + float(i));
    flares += inSpan * pulse * e.z;
  }

  float shimmer = 0.92 + 0.08 * sin(uv.x * 42.0 - uTime * 2.0);

  vec3 outCol = col * (glow * 0.9 + core * 1.2 + fill) * shimmer;
  outCol += warm * flares * 0.2;
  outCol += vec3(0.9, 0.9, 1.0) * thrLine * 0.25;
  outCol *= mix(1.0, 1.15, uLive);

  fragColor = vec4(outCol, max(max(glow * 0.9, core), flares * 0.3));
}
