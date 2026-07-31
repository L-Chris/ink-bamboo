import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BAMBOO, PALETTE, WIND } from '../config.js';
import { bambooVert } from '../shaders/bamboo.vert.glsl.js';
import { bambooFrag } from '../shaders/bamboo.frag.glsl.js';
import { leafVert } from '../shaders/leaf.vert.glsl.js';
import { leafFrag } from '../shaders/leaf.frag.glsl.js';

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * BambooForest — 竹竿 + 竹叶，各 1 个 draw call
 *
 * 竹竿：InstancedMesh + 世界空间弯曲 shader（严格顺风）。
 * 竹叶：InstancedBufferGeometry，每叶继承所属竹竿的完整变换矩阵
 *       （aCaneMatrix，含倾斜/微弯/scale/位移）+ 与竹竿逐字一致的风弯曲公式
 *       （含 aCaneFlex），故叶随竿动、严丝合缝。
 *
 * 布局：成丛构图（cluster）+ 随机补竹 + 前景斜竹框景，打破均匀环形，
 *       左侧前景留白给竖排标题，远景竹影横贯画面制造纵深。
 */
export class BambooForest {
  constructor(wind) {
    this.wind = wind;
    this.group = new THREE.Group();
    this._canes = [];

    this._buildCanes();
    this._buildLeaves();
  }

  // ---------- 单竿几何：7 节 + 节环，aHeight 归一化高度 ----------
  _caneGeometry() {
    const { segments, segHeight, baseRadius, topRadius } = BAMBOO;
    const totalH = segments * segHeight;
    const parts = [];
    let driftX = 0;
    let driftZ = 0;

    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const rBottom = THREE.MathUtils.lerp(baseRadius, topRadius, t0);
      const rTop = THREE.MathUtils.lerp(baseRadius, topRadius, t1);

      driftX += rand(-0.03, 0.03);
      driftZ += rand(-0.03, 0.03);

      const seg = new THREE.CylinderGeometry(
        rTop,
        rBottom,
        segHeight * 0.94,
        7,
        3,
        true
      );
      seg.translate(driftX, i * segHeight + segHeight / 2, driftZ);
      parts.push(seg);

      const node = new THREE.CylinderGeometry(
        rTop * 1.22,
        rTop * 1.28,
        segHeight * 0.09,
        7,
        1,
        true
      );
      node.translate(driftX, (i + 1) * segHeight, driftZ);
      parts.push(node);
    }

    const geo = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());

    const pos = geo.attributes.position;
    const heights = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      heights[i] = THREE.MathUtils.clamp(pos.getY(i) / totalH, 0, 1);
    }
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));

    this._caneHeight = totalH;
    return geo;
  }

  // ---------- 艺术化布局：成丛 + 补竹 + 框景 ----------
  _layout() {
    const { caneCount, fieldRadius } = BAMBOO;
    const canes = [];

    // 手绘式丛心：[x, z, 数量, 散布半径, 基础尺度, 倾斜幅度]
    // 构图意图：右前主丛压角、中景成林、远景横陈、左侧前景留白、几竿斜出框景。
    const clusters = [
      [11, 3, 13, 3.2, 1.28, 0.10], // 右前主丛
      [4.5, 1, 9, 2.8, 1.12, 0.08], // 中前丛
      [14, -7, 15, 4.0, 0.96, 0.07], // 右中丛
      [5, -9, 13, 4.2, 0.92, 0.06], // 中丛
      [1.5, -6, 7, 2.4, 0.98, 0.06], // 标题右缘点缀
      [7, -19, 20, 7.0, 0.6, 0.04], // 远景横林
      [17, -17, 13, 6.0, 0.62, 0.04], // 远景右
      [-2, -18, 7, 4.0, 0.58, 0.04], // 远景左（标题后，制造纵深）
    ];

    const pushCane = (x, z, scaleBase, leanAmt) => {
      // 左侧前景留白：近景(z>-10)不允许进入左半，保证标题清晰；
      // 远景(z<=-10)允许横贯，作标题背后的淡竹影。
      if (z > -10 && x < 2) return false;
      if (Math.hypot(x, z) > fieldRadius * 1.25) return false;

      // 戏剧性尺度：少数拔高作主竿
      const tall = Math.random() < 0.12 ? rand(1.4, 1.75) : 1;
      const scale = scaleBase * rand(0.72, 1.22) * tall;

      canes.push({
        x,
        z,
        y: rand(-0.18, 0),
        scale,
        rotY: Math.random() * Math.PI * 2,
        leanX: rand(-leanAmt, leanAmt),
        leanZ: rand(-leanAmt, leanAmt),
        phase: Math.random() * Math.PI * 2,
        flex: rand(0.7, 1.3),
        tint: Math.random(),
        matrix: null,
      });
      return true;
    };

    // 1) 成丛
    for (const [cx, cz, n, spread, sb, lean] of clusters) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = spread * Math.sqrt(Math.random()) * rand(0.55, 1.25);
        pushCane(cx + Math.cos(a) * r * 1.1, cz + Math.sin(a) * r, sb, lean);
      }
    }

    // 2) 随机补竹，填满到目标数（仍受留白约束）
    let guard = 0;
    while (canes.length < caneCount && guard++ < caneCount * 12) {
      const x = rand(-4, 22);
      const z = rand(-26, 6);
      const depth = THREE.MathUtils.clamp((z + 26) / 32, 0, 1); // 0 远 .. 1 近
      const sb = THREE.MathUtils.lerp(0.6, 1.1, depth);
      pushCane(x, z, sb, THREE.MathUtils.lerp(0.04, 0.09, depth));
    }

    // 3) 前景斜竹框景：左右各 1~2 竿大尺度强倾斜，斜插画面边缘
    const frame = [
      [19, 7, 1.7, 0.22],
      [2.2, 8, 1.55, -0.2],
    ];
    for (const [x, z, sb, leanDir] of frame) {
      canes.push({
        x,
        z,
        y: -0.1,
        scale: sb * rand(1.0, 1.2),
        rotY: Math.random() * Math.PI * 2,
        leanX: 0,
        leanZ: leanDir,
        phase: Math.random() * Math.PI * 2,
        flex: rand(0.8, 1.1),
        tint: Math.random(),
        matrix: null,
      });
    }

    return canes;
  }

  _buildCanes() {
    const geo = this._caneGeometry();
    this._canes = this._layout();
    const count = this._canes.length;

    const phase = new Float32Array(count);
    const flex = new Float32Array(count);
    const tint = new Float32Array(count);

    const mat = new THREE.ShaderMaterial({
      vertexShader: bambooVert,
      fragmentShader: bambooFrag,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uTime: this.wind.uniforms.uTime,
        uWind: this.wind.uniforms.uWind,
        uWindStrength: this.wind.uniforms.uWindStrength,
        uIdleSway: { value: WIND.idleSway },
        uSegHeight: { value: BAMBOO.segHeight },
        uBone: { value: new THREE.Color(PALETTE.inkDark) }, // 墨骨勾线
        uGreen: { value: new THREE.Color(PALETTE.bambooGreen) }, // 竹青设色
        uPaper: { value: new THREE.Color(PALETTE.paper) }, // 飞白归纸
      },
      fog: true,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();

    this._canes.forEach((c, i) => {
      phase[i] = c.phase;
      flex[i] = c.flex;
      tint[i] = c.tint;

      e.set(c.leanZ, c.rotY, c.leanX);
      q.setFromEuler(e);
      p.set(c.x, c.y, c.z);
      s.setScalar(c.scale);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      c.matrix = m.clone(); // 留给叶子，确保叶随竿变换
    });

    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    geo.setAttribute('aFlex', new THREE.InstancedBufferAttribute(flex, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 1));

    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    this.caneMesh = mesh;
    this.group.add(mesh);
  }

  _buildLeaves() {
    const { leafPerCane } = BAMBOO;
    const count = this._canes.length;
    const total = count * leafPerCane;
    const caneH = this._caneHeight;

    const base = new THREE.PlaneGeometry(1, 0.32);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.uv = base.attributes.uv;
    geo.instanceCount = total;

    // 每叶继承竹竿 4x4 矩阵（拆成 4 个 vec4 attribute）
    const m0 = new Float32Array(total * 4);
    const m1 = new Float32Array(total * 4);
    const m2 = new Float32Array(total * 4);
    const m3 = new Float32Array(total * 4);
    const localRest = new Float32Array(total * 3); // 未缩放局部偏移（含高度）
    const canePhase = new Float32Array(total);
    const caneFlex = new Float32Array(total);
    const hOnCane = new Float32Array(total);
    const leafPhase = new Float32Array(total);
    const size = new Float32Array(total);
    const rot = new Float32Array(total);

    let idx = 0;
    this._canes.forEach((c) => {
      const el = c.matrix.elements; // 列主序
      for (let l = 0; l < leafPerCane; l++) {
        const hn = rand(0.32, 1.0); // 叶集中在竿中上部
        const la = Math.random() * Math.PI * 2;
        const lr = rand(0.12, 0.85); // 未缩放径向（矩阵会乘 scale）

        // 列 0..3 写入
        const o = idx * 4;
        m0[o] = el[0]; m0[o + 1] = el[1]; m0[o + 2] = el[2]; m0[o + 3] = el[3];
        m1[o] = el[4]; m1[o + 1] = el[5]; m1[o + 2] = el[6]; m1[o + 3] = el[7];
        m2[o] = el[8]; m2[o + 1] = el[9]; m2[o + 2] = el[10]; m2[o + 3] = el[11];
        m3[o] = el[12]; m3[o + 1] = el[13]; m3[o + 2] = el[14]; m3[o + 3] = el[15];

        const li = idx * 3;
        localRest[li] = Math.cos(la) * lr;
        localRest[li + 1] = hn * caneH; // 未缩放高度
        localRest[li + 2] = Math.sin(la) * lr;

        canePhase[idx] = c.phase;
        caneFlex[idx] = c.flex;
        hOnCane[idx] = hn;
        leafPhase[idx] = Math.random() * Math.PI * 2;
        size[idx] = rand(0.5, 1.05) * c.scale;
        rot[idx] = Math.random() * Math.PI * 2;
        idx++;
      }
    });

    geo.setAttribute('aCaneMatrix0', new THREE.InstancedBufferAttribute(m0, 4));
    geo.setAttribute('aCaneMatrix1', new THREE.InstancedBufferAttribute(m1, 4));
    geo.setAttribute('aCaneMatrix2', new THREE.InstancedBufferAttribute(m2, 4));
    geo.setAttribute('aCaneMatrix3', new THREE.InstancedBufferAttribute(m3, 4));
    geo.setAttribute('aLocalRest', new THREE.InstancedBufferAttribute(localRest, 3));
    geo.setAttribute('aCanePhase', new THREE.InstancedBufferAttribute(canePhase, 1));
    geo.setAttribute('aCaneFlex', new THREE.InstancedBufferAttribute(caneFlex, 1));
    geo.setAttribute('aHeightOnCane', new THREE.InstancedBufferAttribute(hOnCane, 1));
    geo.setAttribute('aLeafPhase', new THREE.InstancedBufferAttribute(leafPhase, 1));
    geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1));
    geo.setAttribute('aRot', new THREE.InstancedBufferAttribute(rot, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: leafVert,
      fragmentShader: leafFrag,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uTime: this.wind.uniforms.uTime,
        uWind: this.wind.uniforms.uWind,
        uWindStrength: this.wind.uniforms.uWindStrength,
        uIdleSway: { value: WIND.idleSway },
        uLeaf: { value: new THREE.Color(PALETTE.leafGreen) }, // 叶绿设色
        uLeafDry: { value: new THREE.Color(PALETTE.leafDry) }, // 枯叶
        uBone: { value: new THREE.Color(PALETTE.inkDark) },
      },
      fog: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    this.leafMesh = mesh;
    this.group.add(mesh);
  }

  update() {
    // uniforms 与 WindField 共享引用，无需每帧写入
  }
}
