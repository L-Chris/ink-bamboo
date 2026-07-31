/**
 * DOM 排版层 — 挂轴式构图
 * 左侧竖排书法标题（逐字浮现，如挥毫）+ 诗文 + 朱红印章，
 * 右上横排导航，底部交互提示（首次起风后淡出）。
 * 字体就绪后加 .in 类触发入场动画（防 FOUT）。
 */

const TITLE = '竹影墨韵';

export function buildOverlay(root) {
  root.innerHTML = `
    <nav class="nav reveal" style="--d:0">
      <a href="#" class="nav-link is-active">首页</a>
      <a href="#" class="nav-link">意境</a>
      <a href="#" class="nav-link">关于</a>
    </nav>

    <header class="scroll-head">
      <h1 class="title" aria-label="${TITLE}">
        ${[...TITLE]
          .map(
            (ch, i) =>
              `<span class="title-char" style="--cd:${i}" aria-hidden="true">${ch}</span>`
          )
          .join('')}
      </h1>

      <div class="poem-block reveal" style="--d:2">
        <p class="poem">独坐幽篁里，弹琴复长啸</p>
        <p class="poem-src">摩诘 · 竹里馆</p>
      </div>

      <div class="seal-wrap reveal" style="--d:3">
        <div class="seal" role="img" aria-label="朱红印章：竹坞印">
          <span class="seal-text">竹坞印</span>
        </div>
      </div>
    </header>

    <div class="hint reveal" style="--d:4">
      <span class="hint-stroke" aria-hidden="true"></span>
      <span class="hint-text">划过屏幕 · 竹随风动</span>
    </div>

    <p class="credit reveal" style="--d:5">Three.js · WebGL · 水墨竹林</p>
  `;

  // 导航点击：切换激活项（装饰性，不跳转）
  root.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      root
        .querySelectorAll('.nav-link')
        .forEach((l) => l.classList.remove('is-active'));
      link.classList.add('is-active');
    });
  });

  // 首次起风 → 提示淡出（用户已发现交互）
  window.addEventListener(
    'ink-wind',
    () => document.body.classList.add('wind-found'),
    { once: true }
  );
}

/** 字体就绪后触发入场动画 */
export async function enterOverlay(root) {
  try {
    await document.fonts.ready;
  } catch {
    /* 忽略，直接入场 */
  }
  // 下一帧再加类，保证动画延迟从可见状态起算
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.classList.add('in');
    })
  );
}
