/**
 * 竹竿片元 shader — 设色水墨（墨骨 + 竹青设色）
 *
 * 输出真实彩色（sRGB 直觉值再转线性）：
 *   竿身 = 竹青/汁绿，带圆柱明暗（中锋亮、两侧暗）；
 *   双勾轮廓 = 焦墨骨线；竹节环 = 褐绿压深；
 *   梢部 / 摆动处 = 飞白，绿色淡出归宣纸。
 * InkPass 仅做保色的宣纸质感处理，不再压成黑白。
 */
export const bambooFrag = /* glsl */ `
uniform float uSegHeight;
uniform vec3  uBone;   // 焦墨骨线（线性）
uniform vec3  uGreen;  // 竹青设色（线性）
uniform vec3  uPaper;  // 宣纸（线性，飞白归处）

varying float vHeight;
varying float vTint;
varying float vSegY;
varying float vBend;
varying vec3  vNormalV;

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
  vec3 n = normalize(vNormalV);
  float facing = abs(n.z);

  // sRGB 直觉色
  vec3 bone  = lin2srgb(uBone);
  vec3 green = lin2srgb(uGreen);
  vec3 paper = lin2srgb(uPaper);

  // ---- 竿身：竹青 + 圆柱明暗（中心中锋行笔偏亮）----
  vec3 col = green * mix(0.62, 1.22, facing);
  col *= 1.0 + (vTint - 0.5) * 0.28;          // 每竿浓淡有别
  col = mix(col, green * 1.28, vHeight * 0.3); // 梢部转嫩绿

  // ---- 竹节环：褐绿压深 ----
  float segFrac = fract(vSegY / uSegHeight);
  float node = (1.0 - smoothstep(0.0, 0.06, segFrac)) * smoothstep(0.0, 0.02, segFrac);
  node += 1.0 - smoothstep(0.0, 0.02, abs(segFrac - 0.98));
  node = clamp(node, 0.0, 1.0);
  col = mix(col, bone * 0.55 + green * 0.25, node * 0.65);

  // ---- 双勾骨线 ----
  float rim = 1.0 - smoothstep(0.05, 0.5, facing);
  col = mix(col, bone, rim * 0.9);

  // ---- 飞白：摆动 / 梢部，绿淡出归纸 ----
  col = mix(col, paper, clamp(vBend * 0.45, 0.0, 0.45) * vHeight);

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(srgb2lin(col), 1.0);

  #include <fog_fragment>
}
`;
