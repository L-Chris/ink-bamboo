import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { inkVert, inkFrag } from '../shaders/ink.glsl.js';
import { createPaperTexture, createGrainTexture } from './textures.js';
import { PALETTE, QUALITY } from '../config.js';

/**
 * InkPass — 全屏水墨后期
 * 在线性空间工作（EffectComposer 的 HalfFloat RT），sRGB 转换交给 OutputPass。
 * 宣纸色 uniform 需先转线性，数据纹理用 NoColorSpace。
 */
export class InkPass extends Pass {
  constructor() {
    super();

    const paperLinear = new THREE.Color(PALETTE.paper);

    this.uniforms = {
      tDiffuse: { value: null },
      uPaperTex: { value: createPaperTexture(QUALITY.isMobile ? 128 : 256) },
      uGrainTex: { value: createGrainTexture(QUALITY.isMobile ? 64 : 128) },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uPaper: { value: paperLinear },
      uTime: { value: 0 },
      uVignette: { value: 0.32 },
      uBleed: { value: QUALITY.isMobile ? 0.3 : 0.5 },
    };

    this.material = new THREE.ShaderMaterial({
      vertexShader: inkVert,
      fragmentShader: inkFrag,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });

    this.fsQuad = new FullScreenQuad(this.material);
  }

  setSize(w, h) {
    this.uniforms.uResolution.value.set(w, h);
  }

  render(renderer, writeBuffer, readBuffer /* , deltaTime, maskActive */) {
    this.uniforms.tDiffuse.value = readBuffer.texture;

    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
      this.fsQuad.render(renderer);
    } else {
      renderer.setRenderTarget(writeBuffer);
      renderer.clear();
      this.fsQuad.render(renderer);
    }
  }

  dispose() {
    this.material.dispose();
    this.fsQuad.dispose();
  }
}
