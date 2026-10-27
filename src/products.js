// 飞奕导轨式控制器：没有 3D 模型的，按《飞奕产品解决方案矩阵》里的产品照片重建。
// 局部坐标：底面 y = 0，背面（贴导轨）z = 0，正面朝 +z，左右居中。尺寸按导轨产品常见规格（1 模数 18 mm 宽、高 90 mm）。
import { THREE, mat, box, canvasTexture } from "./scene-kit.js";

const SHELL = () => mat("#2a2d31", { rough: 0.55 });
const WINDOW = () => mat("#3a3d41", { rough: 0.35 });
const GREEN = () => mat("#3db34a", { rough: 0.5 });

// 正面贴图：型号、三颗灯（运行 / 蓝牙 / 故障，或运行 / 上行 / 下行）、蓝牙按键
function faceTexture(model, rows) {
  return canvasTexture(160, 260, (g, w, h) => {
    g.fillStyle = "#3a3d41";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#b7e3c1";
    g.font = "bold 22px sans-serif";
    g.fillText(model, w - 10 - g.measureText(model).width, 34);
    g.font = "20px sans-serif";
    rows.forEach((text, index) => {
      g.fillText(text, 14, 34 + index * 40);
      g.fillStyle = "#55595e";
      g.fillRect(64, 22 + index * 40, 12, 7);
      g.fillStyle = "#b7e3c1";
    });
    g.strokeStyle = "#b7e3c1";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(50, h - 46, 22, 0, Math.PI * 2);
    g.stroke();
    g.font = "16px sans-serif";
    g.fillText("蓝牙", 34, h - 40);
  });
}

function terminal(parent, x, y, z, flip = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  box(g, [0.011, 0.008, 0.012], [0, flip * 0.004, 0], GREEN());
  for (const dx of [-0.0028, 0.0028]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.002, 12), mat("#7d8a83", { rough: 0.4, metal: 0.5 }));
    screw.rotation.x = Math.PI / 2;
    screw.position.set(dx, flip * 0.004, 0.0065);
    g.add(screw);
  }
  return g;
}

// 窄导轨外壳（FQ31 / FQ32 / FQ22）：三级台阶，中间凸出的面窗带指示灯
export function narrowModule(model, { rows = ["运行", "上行", "下行"], antennas = 0 } = {}) {
  const g = new THREE.Group();
  const W = 0.027;
  box(g, [W, 0.09, 0.034], [0, 0.045, 0.017], SHELL());
  box(g, [W, 0.066, 0.012], [0, 0.045, 0.04], SHELL());
  box(g, [W + 0.002, 0.04, 0.012], [0, 0.043, 0.052], SHELL());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.002, 0.037), new THREE.MeshStandardMaterial({ map: faceTexture(model, rows), roughness: 0.4 }));
  face.position.set(0, 0.043, 0.0582);
  g.add(face);
  box(g, [0.01, 0.008, 0.002], [0, 0.071, 0.047], mat("#9ea3a6", { rough: 0.5 })); // 网口
  terminal(g, 0, 0.09, 0.024, 1);
  terminal(g, 0, 0, 0.03, -1);
  for (let i = 0; i < antennas; i++) {
    const x = -0.006 + i * 0.008;
    const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.008, 6), mat("#c9a94a", { rough: 0.35, metal: 0.8 }));
    sma.position.set(x, 0.094, 0.012);
    g.add(sma);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.03, 8), mat("#1d1f22"));
    rod.position.set(x, 0.113, 0.012);
    g.add(rod);
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}

// 4 模数 IO 单元外壳（FQ24 照片与 FQ23 同款）：上排端子、中间功能表、下面 4×6 指示灯
export function wideModule(model) {
  const g = new THREE.Group();
  const W = 0.072;
  box(g, [W, 0.09, 0.03], [0, 0.045, 0.015], SHELL());
  box(g, [W, 0.06, 0.016], [0, 0.048, 0.038], SHELL());
  box(g, [W, 0.034, 0.012], [0, 0.036, 0.052], SHELL());
  const tex = canvasTexture(288, 140, (c, w, h) => {
    c.fillStyle = "#16181b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#e8e8e8";
    c.font = "bold 18px sans-serif";
    c.fillText(model, 10, 22);
    c.font = "13px sans-serif";
    for (let col = 0; col < 4; col++)
      for (let row = 0; row < 6; row++) {
        c.fillStyle = "#4b4f54";
        c.fillRect(36 + col * 64, 36 + row * 17, 9, 6);
        c.fillStyle = "#cfd2d4";
        c.fillText(String(row + 1), 50 + col * 64, 43 + row * 17);
      }
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.004, 0.032), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
  face.position.set(0, 0.036, 0.0582);
  g.add(face);
  for (const x of [-0.022, -0.008]) {
    box(g, [0.011, 0.01, 0.012], [x, 0.095, 0.02], mat("#3b3f44"));
  }
  for (let i = 0; i < 4; i++) box(g, [0.01, 0.008, 0.01], [-0.027 + i * 0.018, -0.003, 0.034], mat("#a9adb0", { rough: 0.5 }));
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}
