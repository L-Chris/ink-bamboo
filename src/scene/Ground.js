import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { groundVert, groundFrag } from '../shaders/ground.glsl.js';

/**
 * Ground — 地面淡墨晕染
 * 大平面铺在 y=0，径向 + 噪声墨晕，把竹子"种"在宣纸上。
 */
export class Ground {
  constructor(wind) {
    this.wind = wind;
    this.group = new THREE.Group();
    this._build();
  }

  _build() {
    const geo = new THREE.PlaneGeometry(140, 140);
    const mat = new THREE.ShaderMaterial({
      vertexShader: groundVert,
      fragmentShader: groundFrag,
      uniforms: {
        uPaper: { value: new THREE.Color(PALETTE.paper) },
        uOchre: { value: new THREE.Color(PALETTE.groundOchre) },
      },
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0;
    mesh.renderOrder = -20;
    this.group.add(mesh);
  }

  update() {}
}
