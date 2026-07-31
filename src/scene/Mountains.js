import * as THREE from 'three';
import { MOUNTAIN, PALETTE } from '../config.js';
import { mountainVert, mountainFrag } from '../shaders/mountain.glsl.js';

/**
 * Mountains — 多层远山，"远山如黛"
 * 每层一个平面，shader 内程序化山脊；透明混合 + depthWrite 关闭，
 * 靠 z 位置天然分层，竹林在 z>-30 区域不会遮挡问题。
 */
export class Mountains {
  constructor(wind) {
    this.wind = wind;
    this.group = new THREE.Group();
    this._build();
  }

  _build() {
    // 设色：花青（远淡近浓），uniform 名沿用 uInkFar/uInkMid
    const inkFar = new THREE.Color(PALETTE.mountainFar);
    const inkMid = new THREE.Color(PALETTE.mountainBlue);
    const paper = new THREE.Color(PALETTE.paper);

    MOUNTAIN.layers.forEach((layer, i) => {
      const geo = new THREE.PlaneGeometry(layer.width, layer.height);
      const mat = new THREE.ShaderMaterial({
        vertexShader: mountainVert,
        fragmentShader: mountainFrag,
        uniforms: {
          uLayer: { value: layer.layer },
          uInkFar: { value: inkFar },
          uInkMid: { value: inkMid },
          uPaper: { value: paper },
          uTime: this.wind.uniforms.uTime,
          uSeed: { value: i * 13.7 + 3.1 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, layer.y + layer.height / 2 - 4, layer.z);
      mesh.renderOrder = -10 + i; // 远→近
      this.group.add(mesh);
    });
  }

  update() {}
}
