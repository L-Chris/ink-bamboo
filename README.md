# 竹影墨韵 · 水墨竹林

一幅会呼吸的 Three.js WebGL 中国水墨风落地页。划过屏幕，听风穿林。

![preview](https://img.shields.io/badge/Three.js-0.185-049EF4) ![preview](https://img.shields.io/badge/Vite-7-646CFF)

## 效果

- **3D 竹林**：150 根竹竿 + 2700 片竹叶，InstancedMesh 合批（2 draw calls）
- **水墨后期**：全屏 InkPass — 宣纸底色、墨分五色、边缘晕染、颗粒噪声、暗角
- **鼠标交互**：划过屏幕 → 竹林顺风摇摆（世界空间弯曲，全林一致）
- **飘落竹叶**：420 片粒子循环下落，快速划过时"惊起"
- **远山如黛**：3 层程序化山形，墨色随距离淡出
- **挂轴排版**：竖排书法标题（逐字挥毫）、诗文、朱红印章、入场动画
- **性能**：DPR 上限 2、移动端降级、`prefers-reduced-motion` 适配

## 技术栈

| 层 | 技术 |
|---|---|
| 渲染 | Three.js 0.185 (WebGL2, InstancedMesh, ShaderMaterial) |
| 后期 | EffectComposer → RenderPass → InkPass → OutputPass |
| 字体 | @fontsource/ma-shan-zheng / zcool-xiaowei / noto-serif-sc |
| 构建 | Vite 7 (vanilla JS, 零框架) |
| 着色器 | GLSL 模板字符串 (.glsl.js)，零插件 |

## 快速开始

```bash
npm install
npm run dev    # http://localhost:5173
```

手机同局域网访问：`npm run dev` 已带 `--host`。

## 构建

```bash
npm run build  # → dist/
npm run preview
```

## 交互说明

| 操作 | 效果 |
|---|---|
| 鼠标划过 | 竹林顺风摇摆（方向 = 划过方向，强度 = 速度） |
| 快速划过 | 附近落叶被"惊起" |
| 鼠标静止 | 竹子微呼吸（idle sway），风渐停 |
| 鼠标移动 | 相机轻微视差（画面呼吸感） |
| 点击印章 | 盖印动画 |

## 项目结构

```
src/
├─ main.js              # 入口：组装 + RAF 循环
├─ config.js            # 配色 / 参数 / 质量开关
├─ style.css            # 全局样式
├─ dom/
│  ├─ overlay.js        # DOM 排版层构建 + 入场动画
│  └─ overlay.css       # 竖排 / 印章 / keyframes / 响应式
├─ scene/
│  ├─ SceneManager.js   # Renderer / Camera / Composer 管线
│  ├─ BambooForest.js   # 竹竿 + 竹叶 InstancedMesh
│  ├─ Mountains.js      # 3 层远山
│  ├─ Ground.js         # 地面淡墨晕染
│  └─ LeavesParticles.js# 飘落竹叶 Points
├─ fx/
│  ├─ WindField.js      # 鼠标 → 风向 + 强度 uniform
│  ├─ InkPass.js        # 全屏水墨后期 Pass
│  └─ textures.js       # 程序化宣纸纤维 + 颗粒噪声
└─ shaders/
   ├─ bamboo.vert/frag  # 竹竿：世界空间弯曲 + 双勾墨色
   ├─ leaf.vert/frag    # 竹叶：同步摇摆 + SDF 叶形
   ├─ mountain.glsl     # 远山程序化山脊
   ├─ ground.glsl       # 地面墨晕
   ├─ particles.glsl    # 飘落粒子
   └─ ink.glsl          # InkPass 水墨化
```

## 色彩空间说明

本项目对色彩空间做了严格管控：

1. `renderer.toneMapping = NoToneMapping`
2. 所有颜色 uniform 用 `new THREE.Color(hex)`（自动 sRGB→linear）
3. 3D pass 输出 **sRGB 直觉灰阶**（转 linear 写入 RT），作为 InkPass 的亮度控制信号
4. InkPass 在 **sRGB 空间**做墨量映射（避免线性空间压黑）
5. InkPass 输出转回 linear → OutputPass 做唯一一次 linear→sRGB

## License

MIT
