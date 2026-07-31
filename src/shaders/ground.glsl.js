/**
 * 地面 shader — 设色水墨（赭石淡染）
 * 大片平面铺在竹林下方，径向 + 噪声调制的赭石晕，
 * 像宣纸上洇开的一滩淡彩，把竹子"种"在纸上。
 */
export const groundVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const groundFrag = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uOchre;   // 赭石（线性）

varying vec2 vUv;
varying vec3 vWorldPos;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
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
  float d = length(vWorldPos.xz) / 40.0;
  float blot = noise2(vWorldPos.xz * 0.22) * 0.6 + noise2(vWorldPos.xz * 0.9) * 0.4;
  float ring = smoothstep(0.05, 0.45, d) * (1.0 - smoothstep(0.55, 1.15, d));
  float ink = ring * (0.3 + 0.7 * blot) * 0.35;

  vec3 paper = lin2srgb(uPaper);
  vec3 ochre = lin2srgb(uOchre);
  vec3 col = mix(paper, ochre, ink);

  gl_FragColor = vec4(srgb2lin(col), 1.0);
}
`;
