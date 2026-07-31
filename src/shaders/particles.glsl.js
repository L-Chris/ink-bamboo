/**
 * 飘落竹叶粒子 shader（Points）
 * 每粒子只有 aSeed + aOffset，运动全部在 GPU 上算：
 * 循环下落 + 左右摇曳 + 顺风漂移 + 鼠标靠近"惊起"（uStartlePos/Age）。
 */
export const particlesVert = /* glsl */ `
attribute float aSeed;
attribute vec3  aOffset;

uniform float uTime;
uniform vec2  uWind;
uniform float uWindStrength;
uniform float uPixelRatio;
uniform float uSize;
uniform vec3  uStartlePos;  // 惊起中心（世界坐标）
uniform float uStartleAge;  // 惊起后经过的秒数（很大=无）

varying float vSeed;
varying float vFade;

void main() {
  float seed = aSeed;
  float t = uTime;

  // ---- 循环下落：每片叶子速度/相位不同 ----
  float fallSpeed = 0.35 + fract(seed * 7.13) * 0.5;
  float range = 15.0;
  float y = aOffset.y - mod(t * fallSpeed + seed * range, range);

  // ---- 左右摇曳 + 旋转下落 ----
  float swayAmp = 0.6 + fract(seed * 3.7) * 0.9;
  vec3 pos = vec3(
    aOffset.x + sin(t * (0.6 + fract(seed * 5.1)) + seed * 40.0) * swayAmp,
    y,
    aOffset.z + cos(t * (0.5 + fract(seed * 2.9)) + seed * 23.0) * swayAmp * 0.6
  );

  // ---- 顺风漂移：风把落叶往风向推 ----
  pos.xz += uWind * uWindStrength * (0.4 + fract(seed * 9.3)) * 1.6;

  // ---- 惊起：鼠标掠过，近处的叶子被掀起来 ----
  float age = uStartleAge;
  float dist = distance(pos, uStartlePos);
  float radius = 6.0;
  float hit = (1.0 - smoothstep(0.0, radius, dist)) * exp(-age * 1.8) * step(age, 3.0);
  vec3 away = normalize(pos - uStartlePos + vec3(0.001));
  pos += away * hit * 2.2;
  pos.y += hit * (1.5 + fract(seed * 4.7) * 1.5);

  vSeed = seed;

  vec4 mvPosition = viewMatrix * vec4(pos, 1.0);
  float depth = -mvPosition.z;

  // 近大远小 + 每片叶子大小略不同
  float size = uSize * (0.7 + fract(seed * 6.1) * 0.6);
  gl_PointSize = size * uPixelRatio * (26.0 / max(depth, 1.0));

  // 太远的淡出
  vFade = 1.0 - smoothstep(20.0, 55.0, depth);

  gl_Position = projectionMatrix * mvPosition;
}
`;

export const particlesFrag = /* glsl */ `
uniform vec3 uLeaf;     // 叶绿（线性）
uniform vec3 uLeafDry;  // 枯叶赭黄（线性）
uniform float uTime;

varying float vSeed;
varying float vFade;

void main() {
  // ---- 旋转的小叶片：在点精灵内转 ----
  vec2 pc = gl_PointCoord - 0.5;
  float ang = uTime * (1.5 + fract(vSeed * 8.3) * 3.0) + vSeed * 20.0;
  float c = cos(ang), s = sin(ang);
  pc = vec2(pc.x * c - pc.y * s, pc.x * s + pc.y * c);
  pc += 0.5;

  // ---- 叶形 SDF ----
  float t = pc.x;
  float halfW = 0.5 * pow(max(sin(3.14159 * t), 0.0), 0.6);
  float d = abs(pc.y - 0.5) - halfW * 0.42;
  float alpha = 1.0 - smoothstep(-0.02, 0.03, d);
  if (alpha < 0.03) discard;

  // 落叶：多为枯黄，少数尚绿
  vec3 col = mix(uLeafDry, uLeaf, step(0.7, fract(vSeed * 3.7)));
  gl_FragColor = vec4(col, alpha * 0.8 * vFade);
}
`;
