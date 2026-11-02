// 飞奕产品与第三方配套的 3D 模型。有照片的按《飞奕产品解决方案矩阵（群控+氟机）》里的产品照片重建，
// 有现成模型的用模型，两者都没有的按同类产品常见外形做示意。
// 单位：毫米；底面 y = 0，正面朝 +z，左右居中。展示时整体缩到米（× 0.001）。
import { THREE, mat, canvasTexture, loadModel, fit } from "./scene-kit.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import logoUrl from "./assets/feiyi-logo.svg";

// ---------- 材质 ----------
const M = {
  black: () => mat("#1d1f22", { rough: 0.55 }),
  dark: () => mat("#2b2e32", { rough: 0.5 }),
  grey: () => mat("#55595e", { rough: 0.5 }),
  white: () => mat("#f1f1ee", { rough: 0.45 }),
  light: () => mat("#d9dcdd", { rough: 0.45 }),
  green: () => mat("#3fb34b", { rough: 0.5 }),
  lime: () => mat("#8fd12a", { rough: 0.5 }),
  brass: () => mat("#c9a94a", { rough: 0.3, metal: 0.85 }),
  steel: () => mat("#b8bec2", { rough: 0.3, metal: 0.8 }),
  alu: () => mat("#c9ccce", { rough: 0.35, metal: 0.7 }),
  rubber: () => mat("#141516", { rough: 0.9 }),
  screen: () => mat("#0d1013", { rough: 0.2, metal: 0.1 }),
};

// ---------- 飞奕标识：图片到了再重画所有用到它的贴图 ----------
let logo = null;
const waiting = [];
{
  const image = new Image();
  image.onload = () => ((logo = image), waiting.splice(0).forEach((redraw) => redraw()));
  image.src = logoUrl;
}
// 标识 SVG（viewBox 890 × 475，标志加“飞奕”两字），按宽 w 画到 (x, y)
function drawLogo(g, x, y, w) {
  if (!logo) return;
  g.drawImage(logo, x, y, w, (w * 475) / 890);
}

// 面板贴图：w × h 毫米，每毫米 s 像素；draw 在毫米坐标里画
const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
function face(w, h, draw, { s = 14, bg = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * s);
  canvas.height = Math.round(h * s);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const g = canvas.getContext("2d");
  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.scale(s, s);
    if (bg) (g.fillStyle = bg), g.fillRect(0, 0, w, h);
    g.textBaseline = "middle";
    draw(g, { text: (t, x, y, size, color = "#ddd", align = "left", weight = "") => ((g.font = `${weight} ${size}px ${FONT}`), (g.fillStyle = color), (g.textAlign = align), g.fillText(t, x, y)) });
    texture.needsUpdate = true;
  };
  paint();
  if (!logo) waiting.push(paint);
  return texture;
}

// 贴在某个面上的贴图平面（略微浮起，避免闪烁）
function decal(parent, w, h, texture, [x, y, z], { rotY = 0, rotX = 0, transparent = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, transparent, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, rotY, 0);
  parent.add(mesh);
  return mesh;
}

// ---------- 零件 ----------
function rbox(parent, [w, h, d], [x, y, z], material, r = 1) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
// 按底面中心、背面贴 z0 放盒子：x 居中，y 从 y0 往上，z 从 z0 往前
const slab = (parent, w, h, d, x, y0, z0, material, r = 1) => rbox(parent, [w, h, d], [x, y0 + h / 2, z0 + d / 2], material, r);

function cylinder(parent, r, h, [x, y, z], material, { axis = "y", segments = 24, r2 = r } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, segments), material);
  mesh.position.set(x, y, z);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// 绿色插拔端子：n 位、5 mm 间距，螺钉朝 +z，进线孔朝 dir（+1 向上、-1 向下）
function terminal(parent, n, [x, y, z], { dir = 1, color = M.green(), pitch = 5 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const w = n * pitch;
  rbox(g, [w, 9, 9], [0, (dir * 9) / 2, 0], color, 0.6);
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + pitch / 2 + i * pitch;
    const screw = cylinder(g, 1.6, 1, [cx, dir * 3.4, 4.7], M.steel(), { axis: "z", segments: 16 });
    const slot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.3), M.black());
    slot.position.set(cx, dir * 3.4, 5.25);
    slot.rotation.z = 0.5;
    g.add(slot);
    void screw;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.6), M.black());
    hole.position.set(cx, dir * 9.02, -1);
    g.add(hole);
  }
  return g;
}

// 黑色接线端子座（白色端子盒、螺钉）
function screwRow(parent, n, [x, y, z], { pitch = 6.5, r = 2.6, color = M.light() } = {}) {
  for (let i = 0; i < n; i++) {
    const cx = x - ((n - 1) * pitch) / 2 + i * pitch;
    cylinder(parent, r, 1.2, [cx, y, z + 0.6], color, { axis: "z", segments: 20 });
    const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, 0.45, 0.3), M.grey());
    slot.position.set(cx, y, z + 1.3);
    slot.rotation.z = 0.7;
    parent.add(slot);
  }
}

function led(parent, [x, y, z], color = "#4dff7a", on = true) {
  const m = new THREE.MeshStandardMaterial({ color: on ? color : "#3a3d41", emissive: on ? color : "#000", emissiveIntensity: on ? 1.6 : 0, roughness: 0.3 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 0.4), m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// SMA 天线座 + 黑色胶棒天线，沿 dir 伸出
function antenna(parent, [x, y, z], { dir = [0, 1, 0], length = 28, stub = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  parent.add(g);
  cylinder(g, 3.2, 3, [0, 1.5, 0], M.brass(), { segments: 6 });
  cylinder(g, 2.4, 6, [0, 6, 0], M.brass(), { segments: 16 });
  if (!stub) cylinder(g, 1.6, length, [0, 9 + length / 2, 0], M.rubber(), { segments: 12 });
  return g;
}

// 导轨卡扣（背面）
function dinClip(parent, w, z0 = 0) {
  rbox(parent, [Math.min(w - 2, 30), 8, 4], [0, 6, z0 - 2], M.black(), 0.5);
  rbox(parent, [Math.min(w - 2, 30), 8, 4], [0, 84, z0 - 2], M.black(), 0.5);
  rbox(parent, [Math.min(w - 4, 12), 4, 6], [0, -1.5, z0 + 6], M.black(), 0.5);
}

function rj45(parent, [x, y, z], { facing = "z" } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (facing === "y") g.rotation.x = -Math.PI / 2;
  parent.add(g);
  rbox(g, [12, 10, 2], [0, 0, 0], M.steel(), 0.3);
  rbox(g, [9, 7, 1], [0, -0.3, 0.6], M.black(), 0.2);
  return g;
}

// 二维码（小程序码样式：外圈放射点、中间标识）
function qrTexture(size, { round = true, caption = "" } = {}) {
  return face(size, size + (caption ? 4 : 0), (g, { text }) => {
    g.fillStyle = "#f4f4f2";
    g.fillRect(0, 0, size, size + (caption ? 4 : 0));
    const c = size / 2;
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = "#2a2a2a";
    if (round) {
      for (let ring = 0; ring < 5; ring++) {
        const r = size * (0.24 + ring * 0.05);
        const count = 22 + ring * 8;
        for (let i = 0; i < count; i++) {
          if (rand() < 0.35) continue;
          const a = (i / count) * Math.PI * 2;
          g.fillRect(c + Math.cos(a) * r - 0.35, c + Math.sin(a) * r - 0.35, 0.7, 0.7 + rand() * 0.8);
        }
      }
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1]]) {
        g.beginPath();
        g.arc(c + dx * size * 0.33, c + dy * size * 0.33, size * 0.06, 0, Math.PI * 2);
        g.lineWidth = 0.5;
        g.strokeStyle = "#2a2a2a";
        g.stroke();
      }
      drawLogo(g, c - size * 0.16, c - size * 0.1, size * 0.32);
    } else {
      const n = 17;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rand() > 0.55) g.fillRect((i * size) / n, (j * size) / n, size / n, size / n);
    }
    if (caption) text(caption, c, size + 2, 2.2, "#555", "center");
  });
}

// ---------- 导轨式模块（FQ 系列） ----------
// 窄模块：三级台阶外壳，中间凸出的面窗带指示灯、型号和蓝牙键
function fqNarrow(model, { rows = ["运行", "上行", "下行"], antennas = 0, top = "DC24V", bottom = ["下行485", "A    B"], bottom2 = ["上行HBS", "P1  P2"] } = {}) {
  const g = new THREE.Group();
  const W = 26;
  slab(g, W, 90, 40, 0, 0, 0, M.dark(), 1);
  slab(g, W, 64, 14, 0, 13, 40, M.dark(), 1);
  slab(g, W, 36, 10, 0, 26, 54, M.black(), 1.2);
  const win = face(22, 32, (c, { text }) => {
    c.fillStyle = "#3b3e43";
    c.beginPath();
    c.roundRect(0, 0, 22, 32, 2);
    c.fill();
    text(model, 20.5, 4, 3, "#b9e6c3", "right", "bold");
    rows.forEach((t, i) => {
      text(t, 2, 4 + i * 6.2, 2.6, "#b9e6c3");
      c.fillStyle = "#606469";
      c.fillRect(8.4, 3.4 + i * 6.2, 1.6, 1.1);
    });
    c.strokeStyle = "#b9e6c3";
    c.lineWidth = 0.35;
    c.beginPath();
    c.arc(6.5, 26.5, 3, 0, Math.PI * 2);
    c.stroke();
    text("蓝牙", 6.5, 26.6, 2, "#b9e6c3", "center");
  });
  decal(g, 22, 32, win, [0, 44, 64.05]);
  // 上下标签条
  const tag = (lines, y, z) => decal(g, 18, 7, face(18, 7, (c, { text }) => ((c.fillStyle = "#47494d"), c.fillRect(0, 0, 18, 7), lines.forEach((t, i) => text(t, 9, 1.9 + i * 3.2, 2.4, "#c9cccf", "center")))), [0, y, z]);
  tag(["+      −", top], 82, 40.05);
  tag(bottom, 18, 54.05);
  tag(bottom2, 6, 40.05);
  rj45(g, [-3, 70, 54.05]);
  terminal(g, 2, [0, 90, 20], { dir: 1 });
  terminal(g, 2, [0, 13, 47], { dir: -1 });
  terminal(g, 2, [0, 0, 20], { dir: -1 });
  for (let i = 0; i < antennas; i++) antenna(g, [-6 + i * 9, 90, 8], { length: 26 });
  dinClip(g, W);
  return g;
}

// FQ22 IO 管理单元的扩展子模块（NO / NC / YY / II / IO），外形同 FQ22-KZ
export const fqSub = (label) => fqNarrow(`FQ22-${label}`, { rows: ["运行", "蓝牙", "故障"] });

// W01P 水机控制器：窄导轨模块，正面上部浅灰标识牌、中部深色指示灯窗、下部二维码牌；顶部黑色插头，底部绿色端子和 4G 天线
function w01p() {
  const g = new THREE.Group();
  const W = 22;
  slab(g, W, 90, 58, 0, 0, 0, mat("#4a4d51", { rough: 0.5 }), 1);
  decal(g, 18, 82, face(18, 82, (c, { text }) => {
    c.fillStyle = "#dcdcda";
    c.fillRect(0, 0, 18, 15);
    drawLogo(c, 1.2, 3.6, 15.6);
    c.fillStyle = "#232427";
    c.fillRect(0, 17, 18, 41);
    ["电源", "运行", "4G", "故障"].forEach((t, i) => {
      text(t, 10, 33 + i * 5, 2.2, "#cfd2d4", "right");
      c.fillStyle = "#4a4d51";
      c.fillRect(11, 32.5 + i * 5, 2, 1);
    });
    c.strokeStyle = "#cfd2d4";
    c.lineWidth = 0.3;
    c.beginPath();
    c.arc(12, 53.5, 2.6, 0, Math.PI * 2);
    c.stroke();
    text("蓝牙", 12, 53.6, 1.8, "#cfd2d4", "center");
  }), [0, 46, 58.05]);
  decal(g, 15, 15, qrTexture(15), [0, 13, 58.1]);
  slab(g, 10, 6, 14, 0, 90, 22, M.black(), 0.5);
  terminal(g, 2, [0, 0, 30], { dir: -1, color: mat("#7aa11c", { rough: 0.5 }) });
  antenna(g, [0, -8, 30], { dir: [0, -1, 0], length: 14 });
  dinClip(g, W);
  return g;
}

// 4 模数 IO 单元（FQ23 / FQ24）：上排电源、HBS、下行端子，功能表，4 × 6 指示灯，下面 4 个白色插座
function fqWide(model) {
  const g = new THREE.Group();
  const W = 72;
  slab(g, W, 90, 30, 0, 0, 0, M.black(), 1);
  slab(g, W, 62, 18, 0, 14, 30, M.black(), 1);
  slab(g, W, 34, 10, 0, 20, 48, M.black(), 1.4);
  // 上排标签
  decal(g, 64, 9, face(64, 9, (c, { text }) => {
    c.fillStyle = "#121315";
    c.fillRect(0, 0, 64, 9);
    const items = [["+  −", "DC24V", 6], ["P1  P2", "上行HBS", 19], ["Y X − +", "下行", 31], ["运行 蓝牙 故障", "", 44], ["LAN", "", 59]];
    for (const [a, b, x] of items) (text(a, x, 2.6, 2.1, "#cfd2d4", "center"), b && text(b, x, 6.3, 2.1, "#cfd2d4", "center"));
    for (const x of [40.5, 44, 47.5]) (c.fillStyle = "#4a4e53"), c.fillRect(x - 0.8, 5.6, 1.6, 1);
  }), [0, 82, 30.05]);
  // 功能表
  decal(g, 64, 15, face(64, 15, (c, { text }) => {
    c.fillStyle = "#121315";
    c.fillRect(0, 0, 64, 15);
    text(model, 2, 3, 2.8, "#e6e6e6", "left", "bold");
    drawLogo(c, 2, 6, 9);
    const cols = ["指示灯", "互锁开关", "常开触点", "常闭触点", "干接点检测", "24V检测", "启停控制", "旋钮控制"];
    c.strokeStyle = "#8b8f93";
    c.lineWidth = 0.15;
    const x0 = 14, cw = 6.2, rh = 1.7;
    cols.forEach((t, i) => text(t, x0 + i * cw + cw / 2, 1.2, 1, "#cfd2d4", "center"));
    for (let r = 0; r <= 7; r++) (c.beginPath(), c.moveTo(x0, 0.3 + r * rh), c.lineTo(x0 + cw * 8, 0.3 + r * rh), c.stroke());
    for (let k = 0; k <= 8; k++) (c.beginPath(), c.moveTo(x0 + k * cw, 0.3), c.lineTo(x0 + k * cw, 0.3 + 7 * rh), c.stroke());
    const checks = [[1, 1], [1, 7], [2, 2], [2, 7], [3, 3], [4, 4], [5, 5], [6, 6]];
    for (const [r, k] of checks) text("√", x0 + k * cw + cw / 2, 0.3 + r * rh + rh / 2, 1.3, "#cfd2d4", "center");
    for (let r = 1; r <= 6; r++) text(String(r), x0 + cw / 2, 0.3 + r * rh + rh / 2, 1.1, "#cfd2d4", "center");
  }), [0, 62, 48.05]);
  // 4 × 6 指示灯窗
  decal(g, 66, 30, face(66, 30, (c, { text }) => {
    c.fillStyle = "#0c0d0f";
    c.beginPath();
    c.roundRect(0, 0, 66, 30, 1.5);
    c.fill();
    for (let col = 0; col < 4; col++) for (let row = 0; row < 6; row++) {
      c.fillStyle = "#4b4f54";
      c.fillRect(9 + col * 15.5, 3.2 + row * 4.4, 2, 1.1);
      text(String(row + 1), 12.6 + col * 15.5, 3.8 + row * 4.4, 2, "#d5d7d9");
    }
  }), [0, 37, 58.05]);
  // 上排端子、网口
  for (const x of [-26, -17]) terminal(g, 2, [x, 90, 14], { dir: 1, color: mat("#3b3f44", { rough: 0.5 }) });
  rbox(g, [12, 5, 9], [-4, 92.5, 14], M.black(), 0.4);
  // 下面 4 个白色插座
  for (let i = 0; i < 4; i++) slab(g, 9, 6, 9, -27 + i * 18, 8, 30, mat("#a9adb0", { rough: 0.5 }), 0.4);
  // 角上安装孔
  for (const [x, y] of [[-31, 82], [31, 82], [-31, 8], [31, 8]]) cylinder(g, 2.6, 0.6, [x, y, 30.1], M.screen(), { axis: "z" });
  dinClip(g, W);
  return g;
}

// 白色多模数导轨模块（E90）
function e90() {
  const g = new THREE.Group();
  const W = 106;
  slab(g, W, 90, 34, 0, 0, 0, M.white(), 1.2);
  slab(g, W, 50, 20, 0, 20, 34, M.white(), 1.4);
  decal(g, W - 4, 46, face(W - 4, 46, (c, { text }) => {
    c.fillStyle = "#eeeeeb";
    c.fillRect(0, 0, W - 4, 46);
    ["A", "B", "C", "N"].forEach((t, i) => text(t, 40 + i * 7, 4, 2.6, "#333", "center"));
    text("电压输入", 50.5, 8.5, 2.4, "#333", "center");
    text("（AC380V三相四线）", 50.5, 12, 2.4, "#333", "center");
    c.fillStyle = "#ef8a26";
    c.beginPath();
    [[78, 2], [76, 6.5], [78.5, 6.5], [76.5, 11], [80.5, 5.5], [78, 5.5], [79.5, 2]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
    text("强电注意", 78.5, 13, 2.2, "#333", "center");
    text("E90-A电压采集模块", 51, 23, 5.2, "#222", "center");
    text("(DC24V)", 23, 34, 2.3, "#333", "center");
    text("电压输出", 23, 37.5, 2.3, "#333", "center");
    text("V+   V-", 23, 41.5, 2.3, "#333", "center");
    text("电压输入指示", 50, 37.5, 2.3, "#333", "center");
    ["A", "B", "C"].forEach((t, i) => text(t, 43 + i * 7, 41.5, 2.3, "#333", "center"));
    text("电压信号输出", 82, 37.5, 2.3, "#333", "center");
    ["A", "B", "C", "N"].forEach((t, i) => text(t, 71.5 + i * 7, 41.5, 2.3, "#333", "center"));
    c.strokeStyle = "#555";
    c.lineWidth = 0.3;
    c.setLineDash([2, 3]);
    c.strokeRect(3, 32, 11, 10);
  }), [0, 45, 54.05]);
  // 上排 4 个大螺钉端子、下排 2 个
  screwRow(g, 4, [0, 82, 34], { pitch: 8, r: 3 });
  screwRow(g, 2, [-38, 8, 34], { pitch: 6.4, r: 2.6 });
  for (let i = 0; i < 3; i++) cylinder(g, 1.3, 0.8, [-16 + i * 7, 8, 34.4], M.screen(), { axis: "z" }); // 电压输入指示灯
  for (const [x, y] of [[-48, 82], [48, 82], [-48, 8], [48, 8]]) cylinder(g, 3, 0.6, [x, y, 34.2], M.light(), { axis: "z" });
  // 右下角黑色插头
  slab(g, 18, 6, 10, 38, -5, 20, M.black(), 0.4);
  for (let i = 0; i < 5; i++) slab(g, 1.8, 1, 1, 31 + i * 3.4, -5.6, 30, mat("#e07a2c"), 0.2);
  dinClip(g, W);
  return g;
}

// A02S / A02F / A02E：9 模数多联机网关，LCD + 5 键
function a02() {
  const g = new THREE.Group();
  const W = 142;
  slab(g, W, 90, 32, 0, 0, 0, M.light(), 1.4);
  slab(g, W, 54, 20, 0, 18, 32, M.white(), 1.6);
  decal(g, W - 4, 50, face(W - 4, 50, (c, { text }) => {
    c.fillStyle = "#f2f2f0";
    c.fillRect(0, 0, W - 4, 50);
    drawLogo(c, 4, 1, 18);
    text("A02E", W - 8, 5.5, 5, "#333", "right");
    c.fillStyle = "#33a8de";
    c.fillRect(0, 11, W - 4, 1);
    c.fillStyle = "#c8cacb";
    c.beginPath();
    c.moveTo(0, 12);
    c.lineTo(W - 4, 12);
    c.lineTo(W - 4, 38);
    c.lineTo(70, 38);
    c.lineTo(60, 48);
    c.lineTo(0, 48);
    c.fill();
    c.fillStyle = "#0e1114";
    c.beginPath();
    c.roundRect(10, 16, 26, 17, 1.5);
    c.fill();
    c.fillStyle = "#6fd3ff";
    text("26.0℃", 23, 22, 4, "#6fd3ff", "center");
    text("8 台在线", 23, 28.5, 2.6, "#6fd3ff", "center");
    ["PWR", "RUN", "NET", "ERR", "DEV"].forEach((t, i) => {
      c.fillStyle = "#9b9fa2";
      c.fillRect(63 + i * 12.8, 16, 3, 1);
      text(t, 64.5 + i * 12.8, 20.5, 2.4, "#555", "center");
    });
  }), [0, 45, 52.05]);
  const qr = qrTexture(10, { caption: "配置二维码" });
  decal(g, 10, 14, qr, [61, 61, 52.1]);
  // 五个按键
  const keys = ["<", ">", "OK", "∧", "∨"];
  keys.forEach((k, i) => {
    const x = -2 + i * 12.8;
    rbox(g, [9, 5.5, 2], [x, 38, 53], M.grey(), 0.8);
    decal(g, 8, 5, face(8, 5, (c, { text }) => text(k, 4, 2.6, 3.2, "#fff", "center", "bold")), [x, 38, 54.1]);
  });
  // 上排端子：RTU、电表、电源；USB、WAN、LAN
  screwRow(g, 2, [-48, 80, 32], { pitch: 5.6, r: 2.4, color: M.grey() });
  screwRow(g, 6, [-15, 80, 32], { pitch: 5.6, r: 2.4, color: M.grey() });
  screwRow(g, 2, [55, 80, 32], { pitch: 5.6, r: 2.4, color: M.grey() });
  rbox(g, [7, 4, 2], [-64, 80, 33], M.steel(), 0.3);
  rj45(g, [17, 80, 33]);
  rj45(g, [33, 80, 33]);
  decal(g, W - 6, 6, face(W - 6, 6, (c, { text }) => [["USB", 4], ["RTU", 23], ["电表", 56], ["WAN", 88], ["LAN", 104], ["电源 DC12~24V", 125]].forEach(([t, x]) => text(t, x, 3, 2.3, "#555", "center"))), [0, 73, 32.05]);
  // 下排 8 台空调的 X / Y 端子
  for (let i = 0; i < 16; i++) cylinder(g, 2.3, 1.2, [-60 + i * 7.9 + Math.floor(i / 4) * 0.8, 9, 32.6], M.grey(), { axis: "z", segments: 20 });
  decal(g, W - 6, 5, face(W - 6, 5, (c, { text }) => { for (let i = 0; i < 8; i++) text(`空调${i + 1}`, 10 + i * 15.8, 2.5, 2.3, "#555", "center"); }), [0, 15, 32.05]);
  antenna(g, [-62, 0, 20], { dir: [0, -1, 0], stub: true });
  dinClip(g, W);
  return g;
}

// A13FG / A03L：竖装窄机身，大侧面带竖向散热槽；正面窄条是标识、指示灯和二维码
function aSlim(model, color, { lit = ["运行", "网络", "蓝牙", "上行", "空调1", "空调2", "空调3", "空调4"] } = {}) {
  const g = new THREE.Group();
  const W = 24, H = 110, D = 92;
  slab(g, W, H, D, 0, 0, 0, color, 1.4);
  // 侧面散热槽（两侧）
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 48, 1.6), M.screen());
    slot.position.set(side * (W / 2 + 0.05), 58, 14 + i * 14 + j * 2.6);
    g.add(slot);
  }
  // 正面窄条
  const strip = face(20, H - 6, (c, { text }) => {
    c.fillStyle = "#f1f1ef";
    c.fillRect(0, 0, 20, 20);
    drawLogo(c, 2, 4, 16);
    text(model, 10, 17, 2.6, "#2463b0", "center", "bold");
    c.fillStyle = "#3a3d41";
    c.fillRect(0, 22, 20, 52);
    lit.forEach((t, i) => {
      text(t, 9, 26 + i * 6, 2.2, "#cfd2d4", "right");
      c.fillStyle = "#606469";
      c.fillRect(11, 25.4 + i * 6, 2, 1.1);
    });
  });
  decal(g, 20, H - 6, strip, [0, H / 2 + 3, D + 0.05]);
  decal(g, 18, 20, qrTexture(18, { caption: "扫码配网" }), [0, 15, D + 0.08]);
  // 底面端子：集控 A1B1、设备 A2B2、电表 A3B3，空调 X1Y1～X4Y4
  const bottom = new THREE.Group();
  bottom.position.set(0, 0, 0);
  g.add(bottom);
  for (const [n, z] of [[6, 40], [8, 72]]) {
    const t = terminal(bottom, n, [0, 0, z], { dir: -1, color: M.lime(), pitch: 3.8 });
    t.rotation.y = Math.PI / 2;
  }
  antenna(g, [0, 0, 14], { dir: [0, -1, 0], length: 24 });
  // 顶面：DC12V 端子、LAN、TypeC、蓝牙键
  const t = terminal(g, 2, [0, H, 20], { dir: 1, color: M.black(), pitch: 5 });
  t.rotation.y = Math.PI / 2;
  rj45(g, [0, H + 0.02, 55], { facing: "y" }).rotation.z = Math.PI / 2;
  rbox(g, [3, 1, 9], [0, H + 0.4, 72], M.black(), 0.3);
  cylinder(g, 1.4, 0.6, [0, H + 0.3, 82], M.grey());
  // 背面导轨卡扣
  rbox(g, [W - 4, 70, 6], [0, 55, -3], M.black(), 0.6);
  return g;
}

// R7 空调换新模块：壁挂式黑色机身，两侧护边，中间散热筋、指示灯、二维码窗，底部 8 位端子和 4G 天线
function r7() {
  const g = new THREE.Group();
  const W = 100, H = 140, D = 32;
  rbox(g, [W, H, D], [0, H / 2, D / 2], M.black(), 6);
  for (const side of [-1, 1]) rbox(g, [16, H - 14, 6], [side * (W / 2 - 9), H / 2, D + 1], M.dark(), 4);
  // 散热筋
  for (const [y0, y1] of [[110, 128], [62, 98], [16, 24]]) for (let i = 0; i < 15; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2, y1 - y0, 1.4), M.dark());
    rib.position.set(-21 + i * 3, (y0 + y1) / 2, D + 0.6);
    g.add(rib);
  }
  decal(g, 50, 12, face(50, 12, (c, { text }) => {
    c.fillStyle = "#26292d";
    c.beginPath();
    c.roundRect(0, 0, 50, 12, 1.5);
    c.fill();
    ["网络", "蓝牙", "内机", "外机"].forEach((t, i) => text(t, 6.5 + i * 12.3, 8.3, 2.6, "#eee", "center"));
  }), [0, 104, D + 0.4]);
  for (let i = 0; i < 4; i++) led(g, [-18.5 + i * 12.3, 107.6, D + 0.6]);
  decal(g, 50, 32, face(50, 32, (c, { text }) => {
    c.fillStyle = "#0b0c0e";
    c.beginPath();
    c.roundRect(0, 0, 50, 32, 1.5);
    c.fill();
    text("扫码看详情", 46, 29.5, 2.4, "#ddd", "right");
  }), [0, 43, D + 0.4]);
  decal(g, 22, 22, qrTexture(22), [0, 45, D + 0.5]);
  // 挂耳
  rbox(g, [52, 14, 3], [0, H + 4, 3], M.black(), 2);
  for (const x of [-12, 12]) cylinder(g, 2.6, 3.4, [x, H + 5, 3], M.screen(), { axis: "z" });
  // 端子与标签
  terminal(g, 8, [-4, 0, D - 6], { dir: -1, pitch: 6 });
  decal(g, 48, 6, face(48, 6, (c, { text }) => [["电源", "+ -", 3], ["外机", "X1 Y1", 15], ["RS485", "A B", 27], ["内机", "X2 Y2", 39]].forEach(([a, b, x]) => (text(a, x + 3, 1.6, 2.2, "#eee", "center"), text(b, x + 3, 4.4, 2.2, "#eee", "center")))), [-4, 9, D + 0.5]);
  antenna(g, [32, 0, D - 6], { dir: [0, -1, 0], length: 20 });
  return g;
}

// FD01G / FD02G 分体空调智能控制器：扁长白色盒，两端安装耳，正面一排白色插座
function fd(model, ports = ["温度", "DC5V IR", "RTU", "电量"]) {
  const g = new THREE.Group();
  const W = 150, H = 34, D = 20;
  slab(g, W, H, D, 0, 0, 0, M.white(), 1.2);
  for (const side of [-1, 1]) {
    rbox(g, [12, 10, 2], [side * (W / 2 + 4), H - 6, 1], M.white(), 1.5);
    cylinder(g, 2, 2.4, [side * (W / 2 + 5), H - 6, 1], M.screen(), { axis: "z" });
  }
  decal(g, W - 4, H - 4, face(W - 4, H - 4, (c, { text }) => {
    c.fillStyle = "#f4f4f2";
    c.fillRect(0, 0, W - 4, H - 4);
    text("分体空调智能控制器", 8, 6, 4.6, "#333");
    text(model, 64, 6, 4.6, "#333");
    drawLogo(c, 82, 1.5, 15);
    c.strokeStyle = "#999";
    c.lineWidth = 0.25;
    for (const y of [10.6, 11.6]) (c.beginPath(), c.moveTo(6, y), c.lineTo(78, y), c.stroke());
    text("PWR", 107, 4, 2.6, "#444", "center");
    text("RST", 123, 4, 2.6, "#444", "center");
    ports.forEach((t, i) => text(t, 85 + i * 16, 17.5, 2.6, "#444", "center"));
  }), [0, H / 2, D + 0.05]);
  cylinder(g, 0.6, 0.4, [-35 + 107 - 71, H - 6, D + 0.3], M.black(), { axis: "z" });
  cylinder(g, 2.2, 1.6, [123 - 73, H - 7.5, D + 0.6], M.black(), { axis: "z" });
  ports.forEach((_, i) => {
    const x = 85 + i * 16 - 73;
    rbox(g, i === 3 ? [9, 7, 4] : [13, 7, 4], [x, 6, D + 1.5], M.white(), 0.5);
    rbox(g, i === 3 ? [7, 4, 1] : [11, 4, 1], [x, 6, D + 3.2], M.screen(), 0.3);
  });
  return g;
}

// B25LG 风管机控制器：86 盒尺寸白色方盒，上 6 孔、下 11 孔接线端子
function b25() {
  const g = new THREE.Group();
  rbox(g, [86, 86, 24], [0, 43, 12], M.white(), 10);
  decal(g, 80, 80, face(80, 80, (c, { text }) => {
    for (let i = 0; i < 6; i++) (c.fillStyle = "#c9cbcc"), c.beginPath(), c.arc(36 + i * 6.4, 7, 2.3, 0, Math.PI * 2), c.fill();
    for (let i = 0; i < 11; i++) (c.fillStyle = "#c9cbcc"), c.beginPath(), c.arc(8 + i * 6.4, 73, 2.3, 0, Math.PI * 2), c.fill();
    text("STA", 12, 22, 3, "#aaa", "right");
    text("RUN", 12, 29.5, 3, "#aaa", "right");
    c.fillStyle = "#222";
    for (const y of [22, 29.5]) (c.beginPath(), c.arc(15.5, y, 0.6, 0, Math.PI * 2), c.fill());
    c.strokeStyle = "#222";
    c.lineWidth = 0.6;
    c.beginPath();
    c.arc(65, 58, 5.5, Math.PI * 0.62, Math.PI * 2.38);
    c.moveTo(62.5, 63);
    c.lineTo(62.5, 68);
    c.moveTo(67.5, 63);
    c.lineTo(67.5, 68);
    c.stroke();
    text("SET", 65, 58, 2.6, "#bbb", "center");
  }), [0, 43, 24.05]);
  return g;
}

// FQ71 阀门控制器（矩阵里没有照片）：按 FQ 系列窄导轨模块示意
const fq71 = () => fqNarrow("FQ71", { rows: ["运行", "开到位", "关到位"], bottom: ["阀门输出", "开  关"] });

// S75G 多联机控制（没有照片）：按同类多联机网关 A13FG 的外形示意
const s75 = () => aSlim("S75G", mat("#3c4045", { rough: 0.5 }), { lit: ["运行", "网络", "4G", "上行", "下行", "故障"] });

// E51 空调掌上医生（没有照片）：手持诊断仪示意
function e51() {
  const g = new THREE.Group();
  rbox(g, [68, 128, 22], [0, 64, 11], M.white(), 8);
  rbox(g, [62, 64, 3], [0, 88, 22], M.black(), 4);
  decal(g, 54, 44, face(54, 44, (c, { text }) => {
    const grad = c.createLinearGradient(0, 0, 0, 44);
    grad.addColorStop(0, "#0e2a44");
    grad.addColorStop(1, "#08121c");
    c.fillStyle = grad;
    c.fillRect(0, 0, 54, 44);
    text("空调掌上医生", 27, 6, 3.6, "#9fd4ff", "center", "bold");
    text("高压 2.85 MPa", 4, 15, 3, "#e6f3ff");
    text("低压 0.92 MPa", 4, 21, 3, "#e6f3ff");
    text("排气 78.4 ℃", 4, 27, 3, "#e6f3ff");
    c.fillStyle = "#2fbf71";
    c.fillRect(4, 33, 46, 6);
    text("诊断：运行正常", 27, 36, 3, "#062", "center", "bold");
  }), [0, 88, 23.6]);
  rbox(g, [36, 18, 3], [0, 38, 22], mat("#e6e7e5"), 6);
  for (const [x, y] of [[-20, 38], [20, 38], [0, 50], [0, 26]]) cylinder(g, 3.6, 2.6, [x, y, 23], M.grey(), { axis: "z" });
  cylinder(g, 5, 2.6, [0, 38, 23.5], mat("#2f7fe0", { rough: 0.4 }), { axis: "z" });
  decal(g, 22, 8, face(22, 8, (c) => drawLogo(c, 3, 0, 16)), [0, 13, 22.1]);
  // 底部接口和挂绳孔
  cylinder(g, 3, 6, [-14, -3, 11], M.steel());
  rbox(g, [10, 3, 4], [10, -1, 11], M.black(), 0.6);
  return g;
}

// ---------- 第三方配套 ----------
function btThermometer() {
  const g = new THREE.Group();
  rbox(g, [42, 42, 14], [0, 21, 7], M.white(), 8);
  decal(g, 30, 22, face(30, 22, (c, { text }) => {
    c.fillStyle = "#cfd8d2";
    c.fillRect(0, 0, 30, 22);
    text("23.6", 15, 9, 9, "#1a1a1a", "center", "bold");
    text("℃   ᛒ", 15, 18, 3.4, "#1a1a1a", "center");
  }), [0, 24, 14.05], { transparent: false });
  return g;
}
function th4g() {
  const g = new THREE.Group();
  rbox(g, [70, 86, 26], [0, 43, 13], M.white(), 6);
  decal(g, 52, 34, face(52, 34, (c, { text }) => {
    c.fillStyle = "#d6dfd9";
    c.fillRect(0, 0, 52, 34);
    text("26.3℃", 26, 11, 9, "#1a1a1a", "center", "bold");
    text("58%RH", 26, 25, 7, "#1a1a1a", "center");
    text("4G ▮▮▮", 50, 3, 2.6, "#1a1a1a", "right");
  }), [0, 56, 26.05], { transparent: false });
  for (let i = 0; i < 8; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 0.6), M.light());
    v.position.set(0, 10 + i * 2.4, 26.1);
    g.add(v);
  }
  cylinder(g, 1.6, 30, [27, 99, 8], M.rubber());
  return g;
}
function switch4g() {
  const g = new THREE.Group();
  const W = 36;
  slab(g, W, 90, 44, 0, 0, 0, M.white(), 1);
  slab(g, W, 46, 14, 0, 22, 44, M.white(), 1.4);
  rbox(g, [12, 18, 10], [0, 45, 62], mat("#1f8f5a"), 2);
  decal(g, W - 4, 12, face(W - 4, 12, (c, { text }) => (text("4G 智能空开", (W - 4) / 2, 3.5, 2.8, "#333", "center", "bold"), text("C32  2P  计量", (W - 4) / 2, 8.5, 2.4, "#666", "center"))), [0, 30, 58.05]);
  led(g, [-10, 62, 58.1], "#4dff7a");
  led(g, [10, 62, 58.1], "#4dbbff");
  screwRow(g, 2, [0, 82, 44], { pitch: 14, r: 3.4 });
  screwRow(g, 2, [0, 8, 44], { pitch: 14, r: 3.4 });
  antenna(g, [12, 90, 20], { length: 30 });
  dinClip(g, W);
  return g;
}
function vfd() {
  const g = new THREE.Group();
  rbox(g, [140, 220, 150], [0, 110, 75], mat("#30353a", { rough: 0.55 }), 5);
  rbox(g, [130, 70, 6], [0, 150, 151], mat("#24282c"), 3);
  rbox(g, [70, 44, 4], [0, 158, 154], M.grey(), 2);
  decal(g, 52, 14, face(52, 14, (c, { text }) => ((c.fillStyle = "#081a10"), c.fillRect(0, 0, 52, 14), text("50.00", 50, 7.5, 11, "#3cff7c", "right", "bold"))), [0, 168, 156.1], { transparent: false });
  const keys = ["RUN", "STOP", "▲", "▼", "M"];
  keys.forEach((k, i) => {
    const x = -24 + i * 12;
    rbox(g, [9, 7, 2], [x, 148, 157], M.black(), 1);
    decal(g, 9, 6, face(9, 6, (c, { text }) => text(k, 4.5, 3, 2.4, "#ddd", "center")), [x, 148, 158.1]);
  });
  cylinder(g, 7, 4, [44, 158, 155], M.black(), { axis: "z" });
  for (let i = 0; i < 12; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(100, 2, 1), M.screen());
    slot.position.set(0, 20 + i * 6, 150.3);
    g.add(slot);
  }
  for (let i = 0; i < 14; i++) slab(g, 2, 200, 22, -60 + i * 9.2, 10, -22, M.alu(), 0.4); // 背面散热片
  decal(g, 40, 10, face(40, 10, (c, { text }) => text("变频器 · 第三方", 20, 5, 4, "#d0d4d7", "center")), [0, 200, 150.2]);
  return g;
}
function meter() {
  const g = new THREE.Group();
  const W = 72;
  slab(g, W, 100, 44, 0, 0, 0, M.white(), 1.2);
  slab(g, W, 52, 16, 0, 24, 44, M.white(), 1.6);
  rbox(g, [44, 18, 2], [0, 58, 60], M.screen(), 1);
  decal(g, 40, 14, face(40, 14, (c, { text }) => ((c.fillStyle = "#b9d8c2"), c.fillRect(0, 0, 40, 14), text("012345.6", 38, 7.5, 7.6, "#132", "right", "bold"), text("kWh", 2, 11.5, 2.4, "#132"))), [0, 58, 61.1], { transparent: false });
  decal(g, 60, 14, face(60, 14, (c, { text }) => (text("三相电子式电能表", 30, 4, 3.2, "#333", "center", "bold"), text("RS485 · DL/T645 · Modbus", 30, 9.5, 2.6, "#555", "center"))), [0, 38, 60.05]);
  led(g, [-16, 44, 60.1], "#ff4d4d");
  rbox(g, [W - 6, 14, 8], [0, 8, 46], M.light(), 1);
  screwRow(g, 8, [0, 8, 50], { pitch: 7.8, r: 2.4, color: M.steel() });
  dinClip(g, W);
  return g;
}
// 插入式温度传感器：接线盒（铝壳、电缆密封头）+ 不锈钢套管
function tempSensor() {
  const g = new THREE.Group();
  cylinder(g, 3, 70, [0, 35, 0], M.steel(), { segments: 20 });
  cylinder(g, 7, 10, [0, 75, 0], M.steel(), { segments: 6 });
  cylinder(g, 18, 26, [0, 93, 0], M.alu(), { segments: 32 });
  cylinder(g, 19, 4, [0, 108, 0], M.alu(), { segments: 32 });
  cylinder(g, 5, 14, [22, 93, 0], M.black(), { axis: "x" });
  decal(g, 20, 8, face(20, 8, (c, { text }) => text("PT1000 · 485", 10, 4, 2.6, "#333", "center")), [0, 93, 18.2]);
  return g;
}
// 压力变送器：不锈钢圆筒 + 六角接头 + 顶部航空插头
function pressureSensor() {
  const g = new THREE.Group();
  cylinder(g, 4, 14, [0, 7, 0], M.steel(), { segments: 20 });
  cylinder(g, 12, 10, [0, 19, 0], M.steel(), { segments: 6 });
  cylinder(g, 13, 52, [0, 50, 0], M.steel(), { segments: 32 });
  cylinder(g, 10, 14, [0, 83, 0], M.black(), { segments: 24 });
  cylinder(g, 4, 20, [0, 100, 0], M.rubber(), { segments: 12 });
  decal(g, 22, 26, face(22, 26, (c, { text }) => (text("压力变送器", 11, 6, 3, "#333", "center", "bold"), text("0~1.6 MPa", 11, 13, 2.6, "#333", "center"), text("4~20mA / 485", 11, 19, 2.6, "#333", "center"))), [0, 50, 13.1]);
  return g;
}

// 按产品渲染图重建的模型（tools/recon.py 生成，单位毫米、底面 y = 0、正视面朝 +z）；
// 用原始毫米尺寸，不再缩放；rotY 把真正朝外的那一面转到 +z
function recon(id, { rotY = 0 } = {}) {
  return () => {
    const g = new THREE.Group();
    loadModel(`recon/${id}.glb`).then((model) => {
      model.rotation.y = rotY;
      // 重建模型的原点在厚度中间；和其余产品一样让背面落在 z = 0，装进柜里贴着导轨而不是半截埋进背板
      model.updateMatrixWorld(true);
      model.position.z -= new THREE.Box3().setFromObject(model).min.z;
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        o.material.roughness = 0.55;
        o.material.color.setScalar(0.82); // 贴图本身已带光影，压一点亮度免得被场景灯光洗白
        o.material.map.colorSpace = THREE.SRGBColorSpace;
        o.material.map.anisotropy = 8;
      });
      g.add(model);
      g.dispatchEvent({ type: "loaded" });
    });
    return g;
  };
}

// GLB 模型：放到底面，长边缩到 length 毫米；rot 是绕 y 的转角；back：背面落在 z = 0（导轨产品装进柜里贴着安装板）
function glb(url, length, { rotY = 0, rotX = 0, back = false } = {}) {
  return () => {
    const g = new THREE.Group();
    loadModel(url).then((model) => {
      // 有些 SolidWorks 导出的材质全标成 BLEND，实际不透明：按不透明画，否则排序错乱、外壳看着是透的
      model.traverse((o) => {
        for (const m of [].concat(o.material ?? [])) if (m.transparent && m.opacity >= 0.99) Object.assign(m, { transparent: false, depthWrite: true, alphaTest: m.map ? 0.5 : 0 });
      });
      const holder = fit(model, length);
      holder.rotation.set(rotX, rotY, 0);
      const box = new THREE.Box3().setFromObject(holder);
      holder.position.y -= box.min.y;
      if (back) holder.position.z -= box.min.z;
      g.add(holder);
      g.dispatchEvent({ type: "loaded" });
    });
    return g;
  };
}

// ---------- 目录 ----------
// id 与矩阵表头的型号写法一致，便于和 data/scenarios.json 对上
export const PRODUCTS = [
  { id: "W01P", name: "水机控制器", cat: "水机控制", photo: "W01G", build: glb("cad/W01P.glb", 135, { rotY: Math.PI / 2, back: true }), desc: "1、全品牌兼容\n2、极简快速现场调试，远程配合调试\n3、监听模式（已有集控），只监不控模式（诊断使用，不控制下发）", source: "model", ports: ["DC 电源", "Modbus / RS485（接水机）", "4G 天线（SMA）", "蓝牙配置键"], leds: ["电源", "运行", "4G", "故障"] },
  { id: "F18G", name: "末端温控器", cat: "末端控制", build: glb("thermostat.glb", 86, { rotY: Math.PI / 2 }), desc: "1、4G温控器\n2、干接点功能\n3、可接直流风盘", source: "model-related", note: "用的是 F16G 外壳模型，矩阵里没有 F18G 照片", ports: ["风机三速输出", "水阀输出", "干接点输入（门卡）", "RS485 / 4G 上云"] },
  { id: "FQ24", name: "电机控制器", cat: "电机控制", photo: "FQ24", build: () => fqWide("FQ24"), desc: "1、内置主流变频器参数，可快速配置，轻松上云控制\n2、标配本地远程切换（逻辑自动匹配更改变频控制源），适合现场快速改造\n3、适合作为水泵、变频器等快速上云配套方案", source: "photo", ports: ["DC24V", "上行 HBS（P1 P2）", "下行（Y X − +）", "LAN", "4 路 × 6 点 IO：互锁开关、常开 / 常闭触点、干接点检测、24V 检测、启停控制、旋钮控制"], leds: ["运行", "蓝牙", "故障", "24 路 IO 指示"] },
  { id: "FQ71", name: "阀门控制器", cat: "阀门控制", photo: "FQ71A", build: fq71, desc: "1、开关型阀门用\n2、兼容各种电源形式\n3、可检测启动电流曲线，实现阀门寿命检测", source: "sketch", note: "矩阵里没有 FQ71A 照片，按 FQ 系列导轨模块外形示意" },
  { id: "E90", name: "电压采集模块", cat: "电表采集", photo: "E90A", build: glb("cad/E90A.glb", 108.5, { back: true }), desc: "1、内置4G，可直接上云\n2、只需采集一路电压，最多支持多个E90b模块", source: "model", ports: ["电压输入 A B C N（AC380V 三相四线）", "电压信号输出 A B C N", "DC24V 电压输出 V+ V−"], leds: ["电压输入指示 A B C"] },
  { id: "S75G", name: "多联机控制器", cat: "多联机控制", build: s75, desc: "1、单路多联机直接上云控制\n2、可直接安装在多联机外机内施工方便", source: "sketch", note: "矩阵里没有 S75G 照片，按同类多联机网关外形示意" },
  { id: "R7", name: "空调换新模块", cat: "空调换新模块", photo: "R7", build: recon("R7"), desc: "1、可实现A品牌多联外机适配B品牌多联内机\n2、支持外机详细参数", source: "render", ports: ["电源 + −", "外机 X1 Y1", "RS485 A B", "内机 X2 Y2", "4G 天线（SMA）"], leds: ["网络", "蓝牙", "内机", "外机"] },
  { id: "FD01G", name: "分体空调智能控制器", cat: "分体机控制", photo: "FD01G", build: recon("FD01G"), source: "render", ports: ["温度探头", "DC5V IR（红外发射）", "RTU", "电量"], leds: ["PWR", "RST 复位键"] },
  { id: "FD02G", name: "分体空调智能控制器", cat: "分体机控制", build: () => fd("FD02G"), desc: "1、套插形式，快速安装\n2、成本低、适合批量安装工程", source: "sketch", note: "矩阵里没有 FD02G 照片，按 FD01G 外形示意" },
  { id: "A02S/F/EG", name: "多联机网关", cat: "多联机控制", photo: "A02S_F_EG", build: a02, source: "photo", ports: ["USB", "RTU A B", "电表 A1 B1～A3 B3", "WAN / LAN", "电源 DC12~24V", "空调 1～8（X Y）", "4G 天线"], leds: ["PWR", "RUN", "NET", "ERR", "DEV", "LCD + 5 键"] },
  { id: "A13FG", name: "多联机网关", cat: "多联机控制", photo: "A13FG", build: recon("A13FG", { rotY: -Math.PI / 2 }), source: "render", ports: ["DC12V", "LAN", "TypeC", "集控 A1 B1", "设备 A2 B2", "电表 A3 B3", "空调 X1 Y1～X4 Y4", "4G 天线"], leds: ["运行", "网络", "蓝牙", "上行", "空调 1～4"] },
  { id: "A03L", name: "多联机网关", cat: "多联机控制", build: recon("A03L", { rotY: -Math.PI / 2 }), desc: "多联机网关：接集控、设备、电表三路总线，最多 4 路空调", source: "render" },
  { id: "A03FG", name: "多联机网关", cat: "多联机控制", photo: "A03FG", build: glb("cad/A03FG.glb", 130, { rotY: Math.PI / 2, back: true }), desc: "1、支持4路不同品牌多联机控制\n2、适合集中摆放的多联机\n3、支持外机参数、故障诊断预警", source: "model", ports: ["DC12V", "LAN", "TypeC", "集控 A1 B1", "设备 A2 B2", "电表 A3 B3", "空调 X1 Y1～X4 Y4", "4G 天线"], leds: ["运行", "网络", "蓝牙", "上行", "空调 1～4"] },
    { id: "E51", name: "空调掌上医生", cat: "空调掌上医生", build: glb("E51.glb", 140, { rotX: -Math.PI / 2 }), source: "model", note: "尺寸按长边 140 mm 估算" },
  { id: "B25LG", name: "风管机控制器", cat: "风管机控制", photo: "B25LG", build: recon("B25LG"), desc: "1、已匹配大部分风管机，可直接上云台控制\n2、可远程配合快速匹配新机型", source: "render", ports: ["上排 6 位接线孔", "下排 11 位接线孔", "SET 配置键"], leds: ["STA", "RUN"] },
  { id: "FQ31", name: "万能通讯模块", cat: "万能通讯模块", photo: "FQ31", build: () => fqNarrow("FQ31-TX"), desc: "1、设备通过通讯点表的形式接入上云\n2、可将各种协议（HBS,Modbus RTU,645）转换成需要的网口形式或4G模式", source: "photo", ports: ["DC24V", "网口", "下行 485（A B）", "上行 HBS（P1 P2）"], leds: ["运行", "上行", "下行", "蓝牙键"] },
  { id: "FQ32", name: "万能通讯模块", cat: "万能通讯模块", photo: "FQ32", build: glb("cad/FQ32.glb", 128, { back: true }), desc: "1、支持WIFI\n2、支持BACNET\n3、FQ31所有功能", source: "model", ports: ["DC24V", "两路天线（SMA）", "网口", "485（A B）", "HBS（P1 P2）"], leds: ["运行", "上行", "下行", "蓝牙键"] },
  { id: "FQ22", name: "IO管理单元", cat: "IO管理单元", photo: "FQ22", build: () => fqNarrow("FQ22-KZ", { rows: ["运行", "蓝牙", "故障"] }), source: "photo", ports: ["DC24V", "网口", "下行 485（A B）", "上行 HBS（P1 P2）"], leds: ["运行", "蓝牙", "故障", "蓝牙键"] },
  { id: "FQ23", name: "IO管理单元", cat: "IO管理单元", photo: "FQ23", build: glb("cad/FQ23.glb", 104, { rotY: -Math.PI / 2, back: true }), desc: "I/O快速接入", source: "model", ports: ["DC24V", "上行 HBS（P1 P2）", "下行（Y X − +）", "LAN", "4 路 × 6 点 IO"], leds: ["运行", "蓝牙", "故障", "24 路 IO 指示"] },
  { id: "FQ12", name: "小型边缘终端", cat: "小型边缘终端", build: glb("FQ12.glb", 120, { rotY: Math.PI }), desc: "1、本地大脑，可搭配飞奕其他产品，整合好一起上云\n2、灵活链接本地设备和4G设备\n3、支持复杂脚本逻辑开发，离线正常执行逻辑\n4、建议200个点以内", source: "model", note: "用的是 FQ12 钣金外壳模型" },
  { id: "FQ11", name: "大型边缘终端", cat: "大型边缘终端", photo: "FQ11", build: glb("cad/FQ11.glb", 140, { rotY: -Math.PI / 2, back: true }), desc: "1、支持定期快照冷备、双机热备，满足苛刻可靠性需求\n2、大型项目可下挂多个设备，实现多点位任意扩展\n3、FQ12所有功能", source: "model", ports: ["DC 电源端子", "网口 × 2", "USB", "两路天线"], leds: [] },
  // 第三方配套
  { id: "蓝牙温度计", name: "蓝牙温度计", cat: "第三方配套", third: true, iface: "蓝牙", build: btThermometer, desc: "低功耗、自带电池，可通过蓝牙与4G温控器通讯，快速实现多区域温度采集", source: "sketch" },
  { id: "4G温湿度", name: "4G 温湿度计", cat: "第三方配套", third: true, iface: "API 对接", build: th4g, desc: "4G温湿度室外直接安装，免布线", source: "sketch" },
  { id: "4G开关", name: "4G 空开", cat: "第三方配套", third: true, iface: "Http 对接", build: switch4g, desc: "1、可远程通断对应电流范围内设备\n2、可计量电量", source: "sketch" },
  { id: "热量表", name: "热量表", cat: "第三方配套", third: true, iface: "485", build: glb("heatmeter.glb", 200), desc: "热量表的采集、计量", source: "model" },
  { id: "变频器", name: "变频器", cat: "第三方配套", third: true, iface: "485 / 模拟量", build: vfd, desc: "支持变频器的485控制或者模拟量控制", source: "sketch" },
  { id: "电表", name: "电表", cat: "第三方配套", third: true, iface: "645 / Modbus / M-Bus", build: meter, desc: "支持4G直接上云对接，支持对接客户现有能管平台API，支持本地485/645对接", source: "sketch" },
  { id: "温度传感器", name: "温度传感器", cat: "第三方配套", third: true, iface: "485 / 模拟量", build: tempSensor, desc: "传感器的采集、计量", source: "sketch" },
  { id: "压力传感器", name: "压力传感器", cat: "第三方配套", third: true, iface: "485 / 模拟量", build: pressureSensor, desc: "传感器的采集、计量", source: "sketch" },
];

export const SOURCE_TEXT = { render: "按产品渲染图重建（多视图）", photo: "按产品照片重建", model: "产品 3D 模型", "model-related": "相近产品的 3D 模型", sketch: "示意造型（暂无照片）" };
