/**
 * InkPass 片元 shader — 设色水墨的"宣纸质感"滤镜（保色）
 *
 * 与旧版的关键区别：旧版用亮度→墨量把一切压成黑白；本版 *保留场景设色*
 * （竹青/叶绿/花青/赭石），只在 sRGB 空间叠加宣纸性格：
 *   (A) 留白归纸：极亮区(飞白/天空)拉向宣纸色，中调色彩完整保留；
 *   (B) 墨骨加深：极暗勾线略微压深，增"骨力"，不改色相；
 *   (C) 纸纤维 + 斑驳：整图乘性中性调制；
 *   (D) 颗粒：中性灰砂感，墨重处稍强；
 *   (E) 边缘微洇：高对比边缘轻向纸色晕开（湿边感），不替换颜色；
 *   (F) 暗角 + 旧纸暖调。
 * 输入线性，输出转回线性交 OutputPass。
 */
export const inkVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const inkFrag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D uPaperTex;
uniform sampler2D uGrainTex;
uniform vec2  uResolution;
uniform vec3  uPaper;        // 宣纸色（线性）
uniform float uTime;
uniform float uVignette;
uniform float uBleed;

varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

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
  vec2 uv = vUv;
  vec3 col = lin2srgb(texture2D(tDiffuse, uv).rgb); // 转到 sRGB 做感知处理
  float L = luma(col);
  vec3 paper = lin2srgb(uPaper);

  // ---- (A) 留白归纸：极亮区拉向纸色，中调色彩不动 ----
  float toPaper = smoothstep(0.80, 0.97, L);
  col = mix(col, paper, toPaper * 0.7);

  // ---- (B) 墨骨加深：极暗处压深，不改色相 ----
  float deepen = smoothstep(0.32, 0.06, L);
  col *= 1.0 - deepen * 0.16;

  // ---- (C) 纸纤维 + 斑驳（中性乘性，保色）----
  float fiber = texture2D(uPaperTex, uv * 2.5).r;
  col *= 0.95 + 0.06 * fiber;
  float mottle = texture2D(uPaperTex, uv * 0.6 + 0.37).g;
  col *= 0.985 + 0.03 * mottle;

  // ---- (D) 颗粒：中性灰，墨重处稍强 ----
  float grain = texture2D(uGrainTex, uv * uResolution / 220.0 + uTime * 0.008).r;
  col += (grain - 0.5) * 0.04 * (0.4 + (1.0 - L) * 0.6);

  // ---- (E) 边缘微洇：高对比边缘轻向纸色晕开（湿边）----
  vec2 px = 1.0 / uResolution;
  float nb = 0.0;
  nb += luma(lin2srgb(texture2D(tDiffuse, uv + px * vec2( 1.6, 0.0)).rgb));
  nb += luma(lin2srgb(texture2D(tDiffuse, uv + px * vec2(-1.6, 0.0)).rgb));
  nb += luma(lin2srgb(texture2D(tDiffuse, uv + px * vec2( 0.0, 1.6)).rgb));
  nb += luma(lin2srgb(texture2D(tDiffuse, uv + px * vec2( 0.0,-1.6)).rgb));
  nb *= 0.25;
  float edge = abs(L - nb);
  col = mix(col, paper, edge * uBleed * 0.5);

  // ---- (F) 暗角 ----
  vec2 q = uv - 0.5;
  float vig = 1.0 - dot(q, q) * uVignette;
  col *= clamp(vig, 0.0, 1.0);

  // 旧纸暖调：极轻的偏暖
  col *= vec3(1.015, 1.0, 0.97);

  gl_FragColor = vec4(srgb2lin(clamp(col, 0.0, 1.0)), 1.0);
}
`;
