/**
 * 竹影墨韵 — 入口
 * 组装：字体 → DOM 排版层 → SceneManager → RAF 循环
 */
import '@fontsource/ma-shan-zheng';
import '@fontsource/zcool-xiaowei';
import '@fontsource/noto-serif-sc/400.css';
import './dom/overlay.css';
import './style.css';

import { SceneManager } from './scene/SceneManager.js';
import { buildOverlay, enterOverlay } from './dom/overlay.js';

const canvas = document.getElementById('scene');
const overlayRoot = document.getElementById('overlay');

// ---- DOM 排版层 ----
buildOverlay(overlayRoot);
enterOverlay(overlayRoot);

// ---- 3D 场景 ----
const scene = new SceneManager(canvas);

window.addEventListener('resize', () => scene.resize());

// ---- 主循环 ----
const clock = { last: performance.now() };
let elapsed = 0;

function frame(now) {
  const dt = Math.min((now - clock.last) / 1000, 0.05); // 防切后台大跳帧
  clock.last = now;
  elapsed += dt;

  scene.update(dt, elapsed);
  scene.render();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
