/**
 * 竹竿顶点 shader — 世界空间弯曲
 *
 * 关键决策：弯曲在"世界空间"做（先 instanceMatrix 放到世界，再弯，再 viewMatrix），
 * 这样所有竹子严格顺同一风向摆动；若先弯再乘 instanceMatrix，rotY 会把方向转乱。
 *
 * 注意：
 * - three 对 InstancedMesh 自动 #define USE_INSTANCING 并声明 attribute mat4 instanceMatrix，
 *   这里不可重复声明，只在 #ifdef 下使用。
 * - 雾 chunk fog_vertex 依赖名为 mvPosition 的 vec4 变量，必须保留该命名。
 * - aHeight 是归一化高度(0..1)，instanceMatrix 的缩放不影响弯曲曲线。
 */
export const bambooVert = /* glsl */ `
attribute float aHeight;   // 归一化高度 0..1
attribute float aPhase;    // 每实例随机相位
attribute float aFlex;     // 每实例柔韧度 0.7..1.3
attribute float aTint;     // 墨色浓淡 0..1

uniform float uTime;
uniform vec2  uWind;         // 世界 XZ 风向 × 强度
uniform float uWindStrength; // 0..1
uniform float uIdleSway;     // 无风微呼吸幅度

varying float vHeight;
varying float vTint;
varying float vSegY;   // 局部 y（竹节暗纹用）
varying float vBend;   // 弯曲量（片元里梢部飞白用）
varying vec3  vNormalV; // 视空间法线（双勾描边用）

#include <fog_pars_vertex>

void main() {
  vHeight = aHeight;
  vTint   = aTint;
  vSegY   = position.y;

  vec3 p = position;
  float h = aHeight;
  float t = uTime;

  // ---- 主弯曲曲线：底部几乎不动，梢部大幅摆 ----
  float bend = pow(h, 1.8);

  // ---- 双频时间摆动 + 每实例相位（防机械感）----
  float sway = sin(t * 1.3 + aPhase) * 0.6
             + sin(t * 2.7 + aPhase * 1.7) * 0.25;

  // ---- 梢部高频颤动 ----
  float flutter = sin(t * 9.0 + aPhase * 3.0 + h * 6.0) * 0.06 * h;

  // ---- 顺风主位移 ----
  float amp = uWindStrength * aFlex;
  vec2 windOff = uWind * (bend * amp * (0.6 + 0.4 * sway));

  // ---- 无风时的微呼吸（让画面永远活着）----
  vec2 idle = vec2(
    sin(t * 0.9 + aPhase),
    cos(t * 0.7 + aPhase * 1.3)
  ) * bend * uIdleSway;

  vec2 off = windOff + idle;
  off.x += flutter;
  off.y += flutter * 0.7;

  vBend = length(off);

  // 先放到世界（竹 group 在原点，modelMatrix ≈ I）
  vec4 wPos = instanceMatrix * vec4(p, 1.0);
  wPos.xz += off;
  // 梢部随弯曲略微下沉（二次效应）
  wPos.y -= vBend * 0.18 * h;

  // 视空间法线（实例仅绕 Y 旋转 + 均匀缩放，法线用旋转部分变换即可）
  vNormalV = normalize(mat3(viewMatrix) * mat3(instanceMatrix) * normal);

  vec4 mvPosition = viewMatrix * wPos;
  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
}
`;
