#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uRes;
uniform float uTime;
uniform float uRms;      // live mic RMS (0..1) — the room makes the lights breathe
uniform float uHue;      // time-of-day: dusk violet -> midnight blue
uniform vec2  uPointer;  // specular / gyro position (0..1)
uniform float uIntensity;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

vec3 hue2rgb(float h) {
  vec3 k = vec3(1.0, 2.0 / 3.0, 1.0 / 3.0);
  vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
  return clamp(p - 1.0, 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv;
  p.x = (p.x - 0.5) * (uRes.x / uRes.y) + 0.5;

  float haze = fbm(p * 3.4 + vec2(uTime * 0.012, -uTime * 0.02));
  haze = pow(haze, 1.6);

  vec3 col = vec3(0.006, 0.006, 0.012);
  col += hue2rgb(uHue) * haze * (0.05 + uRms * 0.16);
  col += hue2rgb(fract(uHue + 0.06)) * haze * haze * 0.05;

  // two volumetric beams from the stage lip at the top center
  vec3 beamCol = mix(vec3(1.0, 0.86, 0.72), hue2rgb(uHue), 0.35);
  for (int b = 0; b < 2; b++) {
    float dir = b == 0 ? -1.0 : 1.0;
    float sway = sin(uTime * 0.23 + dir * 1.7) * (0.09 + uRms * 0.22) + uPointer.x * 0.06 * dir;
    vec2 origin = vec2(0.5 + dir * 0.16, 1.06);
    float angle = mix(0.16, 0.52, float(b)) * dir + sway;
    vec2 d = normalize(vec2(sin(angle), -cos(angle)));
    vec2 rel = p - origin;
    float along = dot(rel, d);
    float across = abs(dot(rel, vec2(-d.y, d.x)));
    float width = 0.035 + along * 0.22;
    float beam = (1.0 - smoothstep(0.0, width, across)) * smoothstep(0.0, 0.2, along) * (1.0 - smoothstep(0.2, 1.5, along));
    float flicker = 0.85 + 0.15 * noise(vec2(uTime * 0.9, float(b) * 12.0));
    col += beamCol * beam * flicker * (0.12 + uRms * 0.34) * uIntensity;
  }

  // haze motes catching the beam
  float mote = smoothstep(0.86, 1.0, noise(p * 44.0 + uTime * 0.22));
  col += beamCol * mote * (0.015 + uRms * 0.06);

  // specular bloom from the pointer / gyro
  vec2 gp = uPointer * uRes;
  float gd = length(gl_FragCoord.xy - gp) / max(uRes.x, uRes.y);
  col += hue2rgb(fract(uHue + 0.04)) * (1.0 - smoothstep(0.0, 0.34, gd)) * 0.05;

  // vignette, then a soft top glow where the stage is
  float vig = 1.0 - smoothstep(0.25, 1.25, length(uv - vec2(0.5, 0.55)));
  col *= mix(0.55, 1.0, vig);
  col += vec3(1.0, 0.86, 0.7) * (1.0 - smoothstep(0.0, 0.16, abs(uv.x - 0.5) * 0.9 + 0.02)) * smoothstep(0.02, 0.2, uv.y) * 0.02;

  fragColor = vec4(col, 1.0);
}
