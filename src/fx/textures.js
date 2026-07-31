import * as THREE from 'three';

/**
 * 程序化纹理 — 零外部图片依赖
 * 宣纸纤维图 + 颗粒噪声图，均用 canvas 生成。
 * 注意：数据纹理一律 NoColorSpace（线性），避免被当 sRGB 二次转换。
 */

/** 宣纸纤维：米黄底 + 随机短纤维 + 少量斑点 */
export function createPaperTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 底
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // 短纤维线（低对比）
  ctx.lineWidth = 1;
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 4 + Math.random() * 18;
    const ang = Math.random() * Math.PI;
    const g = 118 + Math.random() * 40;
    ctx.strokeStyle = `rgba(${g},${g},${g},${0.25 + Math.random() * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 斑点
  for (let i = 0; i < 260; i++) {
    const g = 100 + Math.random() * 60;
    ctx.fillStyle = `rgba(${g},${g},${g},${0.15 + Math.random() * 0.2})`;
    ctx.beginPath();
    ctx.arc(
      Math.random() * size,
      Math.random() * size,
      0.5 + Math.random() * 1.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** 颗粒噪声：逐像素随机灰度 */
export function createGrainTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
