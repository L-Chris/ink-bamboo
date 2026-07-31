/**
 * 竹叶顶点 shader
 *
 * 关键修复：叶子不再"手算世界坐标"，而是继承所属竹竿的完整变换矩阵
 * （aCaneMatrix，含倾斜/微弯/scale/位移），把"未缩放局部偏移 aLocalRest"
 * 经该矩阵变换 → 叶与竿的倾斜、朝向、大小、几何微弯严丝合缝。
 *
 * 风弯曲：与竹竿 *逐字一致* 的公式（含 aCaneFlex），在世界 XZ 叠加，
 * 使叶随竿摆、幅度相同 → 不再脱节。再叠 aLeafPhase 高频自颤。
 * 面片用屏幕空间 billboard（view 空间加旋转角点）。
 */
export const leafVert = /* glsl */ `
// 竹竿变换矩阵（4 个 vec4 = 列主序 4x4）
attribute vec4  aCaneMatrix0;
attribute vec4  aCaneMatrix1;
attribute vec4  aCaneMatrix2;
attribute vec4  aCaneMatrix3;
attribute vec3  aLocalRest;    // 未缩放局部偏移（含高度）
attribute float aCanePhase;    // 继承竹竿相位 → 同步摇摆
attribute float aCaneFlex;     // 继承竹竿柔韧度 → 弯曲幅度同步
attribute float aHeightOnCane; // 归一化高度
attribute float aLeafPhase;    // 自身高频抖动相位
attribute float aSize;
attribute float aRot;

uniform float uTime;
uniform vec2  uWind;
uniform float uWindStrength;
uniform float uIdleSway;

varying vec2  vUv;
varying float vHeightOnCane;
varying float vFlutter;

#include <fog_pars_vertex>

void main() {
  vUv = uv;
  vHeightOnCane = aHeightOnCane;

  float h = aHeightOnCane;
  float t = uTime;

  // ---- 与竹竿 *逐字一致* 的弯曲公式（含 aCaneFlex）→ 同步 ----
  float bend = pow(h, 1.8);
  float sway = sin(t * 1.3 + aCanePhase) * 0.6
             + sin(t * 2.7 + aCanePhase * 1.7) * 0.25;
  vec2 caneOff = uWind * (bend * uWindStrength * aCaneFlex * (0.6 + 0.4 * sway));
  caneOff += vec2(sin(t * 0.9 + aCanePhase), cos(t * 0.7 + aCanePhase * 1.3))
           * bend * uIdleSway;
  float caneBendLen = length(caneOff);

  // ---- 经竹竿矩阵变换：叶继承竿的倾斜/微弯/scale/位移 ----
  mat4 caneMat = mat4(aCaneMatrix0, aCaneMatrix1, aCaneMatrix2, aCaneMatrix3);
  vec4 wPos = caneMat * vec4(aLocalRest, 1.0);

  // ---- 叠加风弯曲（世界 XZ，与竿同向同幅）+ 梢部下沉 ----
  wPos.xz += caneOff;
  wPos.y  -= caneBendLen * 0.18 * h;

  // ---- 叶片自身高频抖动：风大时更剧 ----
  float gust = 0.35 + uWindStrength;
  float fl = sin(t * 11.0 + aLeafPhase) * 0.10 * gust;
  wPos.x += fl;
  wPos.y += cos(t * 9.0 + aLeafPhase * 1.3) * 0.06 * gust;
  wPos.z += sin(t * 7.5 + aLeafPhase * 0.7) * 0.06 * gust;
  vFlutter = abs(fl) * 4.0;

  // ---- 屏幕空间 billboard：中心入 view 空间，再加旋转角点 ----
  vec4 mvPosition = viewMatrix * wPos;
  float c = cos(aRot), s = sin(aRot);
  vec2 corner = vec2(
    position.x * c - position.y * s,
    position.x * s + position.y * c
  ) * aSize;
  mvPosition.xy += corner;

  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
}
`;
