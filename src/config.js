/**
 * 全局配置 — 配色 / 竹林参数 / 质量开关
 * 水墨配色：宣纸为底，墨分五色（焦浓重淡清），朱红点睛。
 */

export const PALETTE = {
  paper: 0xf3ede0, // 宣纸底色（clear / fog / DOM 背景）
  paperHi: 0xf8f3e9, // 纸面高光
  // 墨骨（勾线 / 深影）
  inkDark: 0x1b1915, // 焦墨
  inkMid: 0x4a453d, // 浓墨
  inkLight: 0x8d867a, // 淡墨
  // 设色（彩色水墨）
  bambooGreen: 0x6f8a52, // 竹竿：竹青 / 汁绿
  leafGreen: 0x56703c, // 竹叶：浓叶绿
  leafDry: 0xb08a4a, // 枯叶 / 飘落叶：赭黄
  mountainBlue: 0x6f8896, // 远山：花青
  mountainFar: 0x9fb0b6, // 远山如黛（更淡的花青）
  groundOchre: 0x9a8258, // 地面：赭石淡染
  seal: 0xb3342a, // 朱砂印色
};

export const BAMBOO = {
  caneCount: 150, // 竹竿实例数（1 个 draw call）
  leafPerCane: 18, // 每竿叶片数（疏可走马）
  fieldRadius: 36, // 竹林分布半径
  clearingRadius: 10, // 中心留白半径
  segments: 7, // 每竿竹节数
  segHeight: 0.92, // 每节高度
  baseRadius: 0.11, // 底部半径（更细 = 中锋行笔）
  topRadius: 0.045, // 顶部半径
};

export const MOUNTAIN = {
  layers: [
    { z: -62, y: 6, width: 260, height: 46, layer: 0.0 }, // 最远
    { z: -48, y: 4, width: 230, height: 38, layer: 0.45 },
    { z: -36, y: 2.5, width: 200, height: 30, layer: 0.8 }, // 最近
  ],
};

export const PARTICLES = {
  count: 420, // 飘落竹叶粒子数
  area: { x: 44, yMin: 1, yMax: 16, z: 40 },
};

export const FOG = {
  density: 0.026,
};

export const QUALITY = {
  dprMax: 2,
  reducedMotion:
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches,
  // 移动端降低后期成本
  isMobile:
    typeof matchMedia !== 'undefined' && matchMedia('(max-width: 768px)').matches,
};

export const WIND = {
  follow: 3.0, // 风向平滑跟随系数
  decay: 1.2, // 无输入时强度衰减
  speedScale: 16, // 鼠标速度 → 强度
  maxStrength: QUALITY.reducedMotion ? 0.3 : 1.0,
  // 无风时竹子的微呼吸幅度
  idleSway: 0.045,
};
