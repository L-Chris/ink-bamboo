/**
 * 竹叶片元 shader — 设色水墨（叶绿 + 枯叶赭黄）
 * SDF 柳叶形 + 飞白笔触，输出真实彩色。
 */
export const leafFrag = /* glsl */ `
uniform vec3 uLeaf;     // 叶绿（线性）
uniform vec3 uLeafDry;  // 枯叶赭黄（线性）
uniform vec3 uBone;     // 焦墨（线性，中脉）

varying vec2  vUv;
varying float vHeightOnCane;
varying float vFlutter;

#include <fog_pars_fragment>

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
  // ---- 叶形 SDF ----
  float t = vUv.x;
  float halfW = 0.5 * pow(max(sin(3.14159 * t), 0.0), 0.55);
  float d = abs(vUv.y - 0.5) - halfW * 0.5;
  float alpha = 1.0 - smoothstep(-0.015, 0.015, d);
  if (alpha < 0.02) discard;

  // ---- 飞白枯笔 ----
  float streak = 0.82 + 0.18 * sin(vUv.x * 42.0 + vUv.y * 9.0);
  alpha *= streak;
  alpha *= 0.92 - vFlutter * 0.25;

  // ---- 设色：sRGB 直觉 ----
  vec3 green = lin2srgb(uLeaf);
  vec3 dry   = lin2srgb(uLeafDry);
  vec3 bone  = lin2srgb(uBone);

  // 大部分叶绿，少数枯黄（用高度+uv 做伪随机）
  float dryMix = smoothstep(0.72, 0.92, fract(vUv.x * 7.3 + vHeightOnCane * 3.1));
  vec3 col = mix(green, dry, dryMix * 0.7);

  // 圆柱明暗感（叶面微起伏）
  col *= 0.75 + 0.4 * (0.5 + 0.5 * sin(vUv.y * 6.28));

  // 中脉：焦墨
  float vein = 1.0 - smoothstep(0.0, 0.06, abs(vUv.y - 0.5));
  col = mix(col, bone * 0.7, vein * 0.55);

  // 梢部嫩绿
  col = mix(col, green * 1.3, vHeightOnCane * 0.2);

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(srgb2lin(col), alpha);

  #include <fog_fragment>
}
`;
