import * as THREE from 'three';
import { PARTICLES, PALETTE, QUALITY } from '../config.js';
import { particlesVert, particlesFrag } from '../shaders/particles.glsl.js';

/**
 * LeavesParticles — 飘落竹叶（Points，1 个 draw call）
 * 运动全在 GPU：循环下落 + 摇曳 + 顺风漂移；
 * 鼠标快速掠过时"惊起"——近处叶子被掀高（uStartlePos/uStartleAge）。
 */
export class LeavesParticles {
  constructor(wind, renderer) {
    this.wind = wind;
    this.renderer = renderer;
    this.group = new THREE.Group();
    this._startleAge = 999;

    this.uniforms = {
      uTime: this.wind.uniforms.uTime,
      uWind: this.wind.uniforms.uWind,
      uWindStrength: this.wind.uniforms.uWindStrength,
      uPixelRatio: { value: 1 },
      uSize: { value: 1.0 },
      uStartlePos: { value: new THREE.Vector3(0, 4, 0) },
      uStartleAge: { value: 999 },
      uLeaf: { value: new THREE.Color(PALETTE.leafGreen) },
      uLeafDry: { value: new THREE.Color(PALETTE.leafDry) },
    };

    this._build();
  }

  _build() {
    const count = QUALITY.isMobile ? Math.floor(PARTICLES.count * 0.6) : PARTICLES.count;
    const { x, yMin, yMax, z } = PARTICLES.area;

    const seeds = new Float32Array(count);
    const offsets = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      offsets[i * 3] = (Math.random() - 0.5) * x;
      offsets[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
      offsets[i * 3 + 2] = (Math.random() - 0.5) * z - 4;
    }

    const geo = new THREE.BufferGeometry();
    // position 必填（Points 需要），实际位置由 aOffset 在 shader 里算
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.group.add(this.points);
  }

  /** 鼠标快速掠过某屏幕点 → 惊起附近落叶 */
  startle(worldPos) {
    if (QUALITY.reducedMotion) return;
    this.uniforms.uStartlePos.value.copy(worldPos);
    this._startleAge = 0;
  }

  update(dt, pixelRatio) {
    this.uniforms.uPixelRatio.value = pixelRatio;
    this._startleAge += dt;
    this.uniforms.uStartleAge.value = this._startleAge;
  }
}
