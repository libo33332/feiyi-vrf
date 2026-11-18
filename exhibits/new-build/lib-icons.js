// 方案库共用的小工具（2026-11-09 从 lib-a.js 拆出来）：三维里的图标（Sprite，始终朝镜头）——云平台、天气卡片；复制三维物体（⑥ 主机一排用）。
import { THREE } from "./kit/exhibit-kit.js";

export const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

// 画布画好的图标，宽 w、高 h（米）；renderOrder 高、不被挡
export function sprite(draw, w, h, px = 600) {
  const cv = document.createElement("canvas");
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  draw(cv.getContext("2d"), cv.width, cv.height);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
  sp.scale.set(w, h, 1);
  sp.renderOrder = 30;
  sp.userData.noFrame = true;
  return sp;
}
// 圆角矩形（只加路径，不开新路径）
const rr = (c, x, y, w, h, r) => (c.moveTo(x + r, y), c.arcTo(x + w, y, x + w, y + h, r), c.arcTo(x + w, y + h, x, y + h, r), c.arcTo(x, y + h, x, y, r), c.arcTo(x, y, x + w, y, r), c.closePath());
const puff = (c, list, S) => list.forEach(([x, y, r]) => (c.moveTo(S * x + S * r, S * y), c.arc(S * x, S * y, S * r, 0, Math.PI * 2)));

// 蓝色云朵「飞奕云平台」（用 sprite(drawCloud, 0.7, 0.42)）
export function drawCloud(c, W, H) {
  c.clearRect(0, 0, W, H);
  const g = c.createLinearGradient(0, H * 0.1, 0, H * 0.9);
  g.addColorStop(0, "#5aa8ff");
  g.addColorStop(1, "#0151A4");
  c.save();
  c.shadowColor = "rgba(1, 81, 164, 0.35)";
  c.shadowBlur = H * 0.06;
  c.shadowOffsetY = H * 0.02;
  c.fillStyle = g;
  c.beginPath();
  for (const [x, y, r] of [[0.3, 0.58, 0.24], [0.48, 0.4, 0.3], [0.68, 0.52, 0.25]]) c.moveTo(W * x + H * r, H * y), c.arc(W * x, H * y, H * r, 0, Math.PI * 2);
  rr(c, W * 0.16, H * 0.5, W * 0.68, H * 0.34, H * 0.17);
  c.fill();
  c.restore();
  c.fillStyle = "#fff";
  c.font = `bold ${H * 0.15}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("飞奕云平台", W * 0.5, H * 0.67);
}

// 飞奕小程序：一部手机，屏幕上是小程序首页的样子，下面写「飞奕小程序」（用 sprite(drawMini, 0.3, 0.46)）。
//   2026-11-13 用户：3D 里说的「云平台 + 小程序」是飞奕公司的管理平台和小程序，会一起交付——云平台旁边放一部手机表示小程序
export function drawMini(c, W, H) {
  c.clearRect(0, 0, W, H);
  const pw = W * 0.62, ph = H * 0.72, px = (W - pw) / 2, py = H * 0.03;
  c.save();
  c.shadowColor = "rgba(20, 40, 80, 0.3)";
  c.shadowBlur = H * 0.04;
  c.fillStyle = "#1d2023";
  c.beginPath();
  rr(c, px, py, pw, ph, pw * 0.16);
  c.fill();
  c.restore();
  const sx = px + pw * 0.08, sy = py + ph * 0.07, sw = pw * 0.84, sh = ph * 0.84;
  c.fillStyle = "#f4f7fb";
  c.beginPath();
  rr(c, sx, sy, sw, sh, pw * 0.08);
  c.fill();
  c.fillStyle = "#0151A4"; // 顶栏
  c.fillRect(sx, sy + sh * 0.04, sw, sh * 0.16);
  c.fillStyle = "#fff";
  c.font = `bold ${sh * 0.08}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("飞奕", sx + sw / 2, sy + sh * 0.12);
  // 几张卡片：读数、开关
  for (let i = 0; i < 3; i++) {
    const y = sy + sh * (0.28 + i * 0.23);
    c.fillStyle = "#fff";
    c.beginPath();
    rr(c, sx + sw * 0.08, y, sw * 0.84, sh * 0.18, sw * 0.05);
    c.fill();
    c.fillStyle = i === 1 ? "#2fb35a" : "#5aa8ff";
    c.fillRect(sx + sw * 0.16, y + sh * 0.06, sw * 0.18, sh * 0.06);
    c.fillStyle = "#c9d2dc";
    c.fillRect(sx + sw * 0.42, y + sh * 0.05, sw * 0.38, sh * 0.03);
    c.fillRect(sx + sw * 0.42, y + sh * 0.1, sw * 0.26, sh * 0.03);
  }
  c.fillStyle = "#0151A4";
  c.font = `bold ${H * 0.11}px ${FONT}`;
  c.fillText("飞奕小程序", W / 2, H * 0.88);
}

// 天气卡片：太阳 + 小云，右边三行字（用 sprite(drawWeather("今天 · 室外", "26 ℃", "多云"), 0.8, 0.28)）
export function drawWeather(head, big, sub) {
  return (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const m = H * 0.06;
    c.save();
    c.shadowColor = "rgba(20, 40, 80, 0.25)";
    c.shadowBlur = H * 0.08;
    c.fillStyle = "rgba(255, 255, 255, 0.97)";
    c.beginPath();
    rr(c, m, m, W - 2 * m, H - 2 * m, H * 0.16);
    c.fill();
    c.restore();
    c.strokeStyle = "#ffb43d";
    c.lineWidth = H * 0.025;
    c.beginPath();
    rr(c, m, m, W - 2 * m, H - 2 * m, H * 0.16);
    c.stroke();
    const cx = H * 0.5, cy = H * 0.44, r = H * 0.16;
    c.fillStyle = c.strokeStyle = "#ffb627";
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = H * 0.035;
    c.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4);
      c.lineTo(cx + Math.cos(a) * r * 1.8, cy + Math.sin(a) * r * 1.8);
      c.stroke();
    }
    c.fillStyle = "#c5d3e5";
    c.beginPath();
    puff(c, [[0.58, 0.66, 0.12], [0.74, 0.58, 0.16], [0.9, 0.66, 0.12]], H);
    rr(c, H * 0.46, H * 0.64, H * 0.56, H * 0.14, H * 0.07);
    c.fill();
    const tx = H * 1.16;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#6b7686";
    c.font = `${H * 0.15}px ${FONT}`;
    c.fillText(head, tx, H * 0.26);
    c.fillStyle = "#1b2430";
    c.font = `bold ${H * 0.3}px ${FONT}`;
    c.fillText(big, tx, H * 0.55);
    c.fillStyle = "#c2410c";
    c.font = `${H * 0.14}px ${FONT}`;
    c.fillText(sub, tx, H * 0.81);
  };
}

// 复制一棵三维物体：只复制网格（共用几何体和材质），不复制标签、着色器动画；虚化中的网格用它原来的材质。map 记下「原件 → 复制件」
// （不用 Object3D.clone：它会把 userData 转成 JSON，柜子 userData 里引用了自己，会报错）
export function cloneVisual(src, map) {
  if (src.isCSS2DObject || (src.isMesh && src.material?.isShaderMaterial)) return null;
  const o = src.isMesh ? new THREE.Mesh(src.geometry, src.userData.preGhost ?? src.material) : src.isLine ? new THREE.Line(src.geometry, src.material) : new THREE.Group();
  if (src.isMesh) (o.castShadow = true), (o.receiveShadow = src.receiveShadow);
  o.position.copy(src.position);
  o.quaternion.copy(src.quaternion);
  o.scale.copy(src.scale);
  o.visible = src.visible;
  o.renderOrder = src.renderOrder;
  map.set(src, o);
  for (const c of src.children) {
    const k = cloneVisual(c, map);
    if (k) o.add(k);
  }
  return o;
}
