import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { PALETTE, FOG, QUALITY } from '../config.js';
import { WindField } from '../fx/WindField.js';
import { InkPass } from '../fx/InkPass.js';
import { BambooForest } from './BambooForest.js';
import { Mountains } from './Mountains.js';
import { Ground } from './Ground.js';
import { LeavesParticles } from './LeavesParticles.js';

/**
 * SceneManager — 组装渲染管线
 *
 * 色彩链路（关键）：
 *   场景(线性空间材质) → RenderPass → InkPass(线性空间水墨化)
 *   → OutputPass(唯一一次 linear→sRGB + tone mapping)
 * 故 renderer.toneMapping = NoToneMapping，所有颜色 uniform 预先转线性。
 */
export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;

    // ---- Renderer ----
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.pixelRatio = Math.min(window.devicePixelRatio, QUALITY.dprMax);
    this.renderer.setPixelRatio(this.pixelRatio);

    // ---- Scene / Camera ----
    this.scene = new THREE.Scene();
    const paper = new THREE.Color(PALETTE.paper);
    this.scene.background = paper.clone();
    this.scene.fog = new THREE.FogExp2(paper, FOG.density);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(0, 4.2, 16);
    this.camera.lookAt(0, 4.5, -6);
    this._camBase = this.camera.position.clone();
    this._camTarget = new THREE.Vector2();

    // ---- 风场（共享 uniforms）----
    this.wind = new WindField();

    // ---- 场景模块 ----
    this.mountains = new Mountains(this.wind);
    this.ground = new Ground(this.wind);
    this.forest = new BambooForest(this.wind);
    this.particles = new LeavesParticles(this.wind, this.renderer);

    this.scene.add(this.mountains.group);
    this.scene.add(this.ground.group);
    this.scene.add(this.forest.group);
    this.scene.add(this.particles.group);

    // ---- 后期：RenderPass → InkPass → OutputPass ----
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.inkPass = new InkPass();
    this.composer.addPass(this.inkPass);
    this.composer.addPass(new OutputPass());

    this.resize();

    // ---- 相机视差：鼠标位置驱动轻微偏移 ----
    this._lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this._onPointer = (e) => {
      this._lastPointer.x = e.clientX;
      this._lastPointer.y = e.clientY;
      this._camTarget.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -((e.clientY / window.innerHeight) * 2 - 1)
      );
    };
    window.addEventListener('pointermove', this._onPointer, { passive: true });

    // ---- 粒子惊起：快速划过（风强度陡升）时触发 ----
    this._lastStartle = 0;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.inkPass.setSize(w * this.pixelRatio, h * this.pixelRatio);
  }

  update(dt, elapsed) {
    this.wind.update(dt, elapsed);

    // 快速划过 → 惊起附近落叶（节流 400ms）
    const now = performance.now();
    if (this.wind.uniforms.uWindStrength.value > 0.55 && now - this._lastStartle > 400) {
      this._lastStartle = now;
      const wp = this.wind.screenToWorld(
        this._lastPointer.x,
        this._lastPointer.y,
        this.camera,
        4
      );
      this.particles.startle(wp);
    }

    // 相机视差：缓慢跟随鼠标，画面有呼吸感（reduced-motion 关闭）
    if (!QUALITY.reducedMotion) {
      const k = 1 - Math.exp(-dt * 1.6);
      this.camera.position.x += (this._camBase.x + this._camTarget.x * 1.4 - this.camera.position.x) * k;
      this.camera.position.y += (this._camBase.y + this._camTarget.y * 0.7 - this.camera.position.y) * k;
      this.camera.lookAt(0, 4.5, -6);
    }

    this.forest.update();
    this.particles.update(dt, this.pixelRatio);
    this.inkPass.uniforms.uTime.value = elapsed;
  }

  render() {
    this.composer.render();
  }

  dispose() {
    this.wind.dispose();
    window.removeEventListener('pointermove', this._onPointer);
    this.renderer.dispose();
  }
}
