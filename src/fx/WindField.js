import * as THREE from 'three';
import { WIND } from '../config.js';

/**
 * WindField — 鼠标/触摸划过 → 世界风向 + 强度
 *
 * 暴露共享 uniforms，竹竿/竹叶/粒子 shader 直接引用同一对象，
 * 摇摆完全在 GPU 完成，JS 每帧只更新 3 个 uniform。
 *
 * 映射规则：
 *  - NDC 位移增量 dx → 世界 +X（屏幕右 = 世界右）
 *  - NDC 位移增量 dy（向上为正）→ 世界 -Z（屏幕上方 = 画面深处）
 *  - 划过速度 → 风强度，无输入时指数衰减 → 风渐停
 */
export class WindField {
  constructor() {
    this.uniforms = {
      uWind: { value: new THREE.Vector2(0, 0) },
      uWindStrength: { value: 0 },
      uTime: { value: 0 },
    };

    this._target = new THREE.Vector2(); // 目标风向（单位向量）
    this._current = new THREE.Vector2(); // 平滑后的当前风向
    this._strength = 0;
    this._strengthTarget = 0;
    this._lastNdc = null;
    this._announced = false; // 是否已广播过"起风"

    this._onPointerMove = this._onPointerMove.bind(this);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
  }

  _onPointerMove(e) {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -((e.clientY / window.innerHeight) * 2 - 1);

    if (this._lastNdc) {
      const dx = nx - this._lastNdc.x;
      const dy = ny - this._lastNdc.y;
      // NDC y 向上 → 世界 -Z（相机朝 -Z 看，屏幕上方是远处）
      const dir = new THREE.Vector2(dx, -dy);
      const speed = dir.length();
      if (speed > 1e-5) {
        this._target.copy(dir.normalize());
        this._strengthTarget = Math.min(
          WIND.maxStrength,
          speed * WIND.speedScale
        );
      }
    }
    this._lastNdc = { x: nx, y: ny };
  }

  /** 供粒子"惊起"用：把屏幕点反投到世界 XZ 平面（y = planeY） */
  screenToWorld(clientX, clientY, camera, planeY = 4) {
    const ndc = new THREE.Vector3(
      (clientX / window.innerWidth) * 2 - 1,
      -((clientY / window.innerHeight) * 2 - 1),
      0.5
    );
    ndc.unproject(camera);
    const dir = ndc.sub(camera.position).normalize();
    // 射线几乎平行于平面时（鼠标贴近地平线），退化为相机正前方固定距离
    if (Math.abs(dir.y) < 0.05) {
      return camera.position.clone().add(dir.multiplyScalar(18));
    }
    const t = (planeY - camera.position.y) / dir.y;
    return camera.position.clone().add(dir.multiplyScalar(t));
  }

  update(dt, elapsed) {
    // 帧率无关的指数平滑
    const k = 1 - Math.exp(-dt * WIND.follow);
    this._current.lerp(this._target, k);
    this._strength += (this._strengthTarget - this._strength) * k;

    // 无输入时强度自然衰减 → 风渐停
    this._strengthTarget *= Math.exp(-dt * WIND.decay);

    // uWind = 纯方向（单位向量），强度单独走 uWindStrength，
    // 避免 shader 里 uWind(已含强度) × uWindStrength 造成 strength² 衰减
    if (this._current.lengthSq() > 1e-6) {
      this.uniforms.uWind.value.copy(this._current).normalize();
    }
    this.uniforms.uWindStrength.value = this._strength;
    this.uniforms.uTime.value = elapsed;

    // 首次明显起风 → 广播给 DOM 层（提示淡出等）
    if (!this._announced && this._strength > 0.4) {
      this._announced = true;
      window.dispatchEvent(new CustomEvent('ink-wind'));
    }
  }

  dispose() {
    window.removeEventListener('pointermove', this._onPointerMove);
  }
}
