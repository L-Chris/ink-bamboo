/**
 * 远山 shader — 设色水墨（花青设色，"远山如黛"）
 * 每层一个平面，片元里用多层 value-noise 叠加出山脊线；
 * uLayer 越大（越近）色越浓、轮廓越锐。山脚向纸色淡出，与雾融为一体。
 */
export const mountainVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const mountainFrag = /* glsl */ `
uniform float uLayer;   // 0=最远 .. 1=最近
uniform vec3  uInkFar;  // 远山花青淡（线性）
uniform vec3  uInkMid;  // 近山花青浓（线性）
uniform vec3  uPaper;
uniform float uTime;
uniform float uSeed;

varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash(i + uSeed), hash(i + 1.0 + uSeed), f);
}
float ridge(float x) {
  float v = 0.0;
  v += noise1(x * 1.0) * 0.55;
  v += noise1(x * 2.3) * 0.28;
  v += noise1(x * 5.1) * 0.17;
  return v;
}

vec3 lin2srgb(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(0.0031308, c));
}
vec3 srgb2lin(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(lo, hi, step(0.04045, c));
}

void main() {
  float freq = mix(2.2, 4.6, uLayer);
  float amp  = mix(0.45, 0.72, uLayer);
  float r = ridge(vUv.x * freq) * amp;

  float peak = smoothstep(0.0, 0.35, vUv.x) * (1.0 - smoothstep(0.6, 1.0, vUv.x));
  float crest = r * 0.55 + peak * 0.45 * mix(0.7, 1.0, noise1(vUv.x * 1.3 + 7.0));

  float body = 1.0 - smoothstep(crest - 0.06, crest, vUv.y);

  // sRGB 直觉色：花青设色
  vec3 far  = lin2srgb(uInkFar);
  vec3 mid  = lin2srgb(uInkMid);
  vec3 ink = mix(far, mid, uLayer * 0.6);

  // 山脊线略深
  float edge = smoothstep(crest - 0.06, crest - 0.01, vUv.y) * body;
  ink = mix(ink, ink * 0.7, edge * 0.7);

  // 山脚向纸色淡出
  float footFade = smoothstep(0.0, 0.42, vUv.y);
  float alpha = body * mix(0.35, 0.8, uLayer) * footFade;

  vec3 col = srgb2lin(ink);
  gl_FragColor = vec4(col, alpha);
}
`;
