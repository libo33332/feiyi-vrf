// W03 中央空调智能控制器（飞奕）+ 导轨电源：代码画的示意造型，单位毫米，背面落在 z = 0（贴导轨），x 是宽、y 是高、z 是厚。
// 依据：《产品手册-水机-W03-V1.4_20240902》1.3 硬件规格（108 × 90 × 68 mm、DC12~24V、导轨安装）、2.1 端子说明，和用户 2026-11-05 给的产品图 W03.png：
//   黑色机壳，中间凸出的前脸上方一条红带（「飞奕」「W03」），左边液晶屏，PWR / RUN / NET 三个灯，下面三个白键（◀▶ / ▲▼ / OK）；
//   上排台阶：USB、WAN、LAN 两个网口、电源 + −（DC12~24V）；下排台阶：空调 X1 Y1、设备 1 A1 B1、设备 2 A2 B2、集控 A B，右下角 ANT 天线座。
// 公共产品库（data/products.json、src/product-models.js）里还没有 W03，先画在本场景里；主理人加了正式造型后换成 X.product("W03")。
import { THREE } from "./kit/exhibit-kit.js";

const tex = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const std = (color, rough = 0.5, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const blk = (g, [x0, y0, z0], [x1, y1, z1], m) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  b.castShadow = b.receiveShadow = true;
  g.add(b);
  return b;
};
// 贴在一个面上的图（朝 +z 或 +y）：x0..x1、y0..y1 是面上的范围（毫米），10 px / mm。贴图离机壳 0.4 mm、屏幕 0.7 mm：再近远看会和机壳抢着显示（忽闪）
const decal = (g, [x0, x1], [y0, y1], at, draw, { up = false } = {}) => {
  const w = x1 - x0, h = y1 - y0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(Math.round(w * 10), Math.round(h * 10), draw), roughness: 0.55, transparent: true }));
  if (up) m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + x1) / 2, ...at);
  g.add(m);
  return m;
};
const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const write = (c, s, x, y, size, color = "#e9ecee", align = "center", weight = "") => {
  c.font = `${weight} ${size}px ${FONT}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(s, x, y);
};
// 螺钉端子：绿色端子座 + 银色螺钉（朝 +z），返回螺钉
const screwTerm = (g, x, y, z, M) => {
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 1.2, 20), M.seat);
  seat.rotation.x = Math.PI / 2;
  seat.position.set(x, y, z + 0.6);
  g.add(seat);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.4, 16), M.screw);
  s.rotation.x = Math.PI / 2;
  s.position.set(x, y, z + 1.5);
  g.add(s);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 0.3), M.slot);
  slot.position.set(x, y, z + 2.25);
  slot.rotation.z = 0.5;
  g.add(slot);
  return s;
};
const hole = (g, x, y, z, M) => {
  const h = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.4, 3.4), M.hole);
  h.position.set(x, y, z);
  g.add(h);
};

// 端子位置（毫米，量自产品图）：上排开孔在顶面 y = 90、下排在底面 y = 0，进深 z = 36（螺钉在台阶正面 z = 42）
export const W03_T = {
  top: { "+": 24.2, "−": 29.8 },
  bottom: { X1: -41.5, Y1: -36.7, A1: -27.2, B1: -22.3, A2: -17.3, B2: -12.2, A: -2.1, B: 3.3 },
  holeZ: 36,
  rj45: { WAN: -7.3, LAN: 8.6 },
  rjZ: 20,
  ant: [43, 30],
};

export function w03Model() {
  const g = new THREE.Group();
  const M = { body: std("#3a3c3e", 0.55), front: std("#404244", 0.5), seat: std("#3f6b4f", 0.6), screw: std("#b9bec2", 0.3, 0.7), slot: std("#3a3f45", 0.5), hole: std("#0d0f10", 0.8), rj: std("#16181a", 0.7), gold: std("#d3a73a", 0.3, 0.8), key: std("#f4f5f4", 0.35) };
  // 机身：后半截上下两层台阶（端子在台阶正面）+ 中间凸出的前脸
  blk(g, [-52, 0, 0], [52, 90, 42], M.body);
  blk(g, [-54, 20, 42], [54, 68, 66], M.front);
  blk(g, [-54, 21, 66], [54, 67, 68], M.front);
  // 上排台阶正面：USB、WAN、LAN、+ −、◀ 电源 [DC12~24V]
  decal(g, [-52, 52], [68, 90], [79, 42.4], (c) => {
    c.fillStyle = "#3a3c3e";
    c.fillRect(0, 0, 1040, 220);
    const X = (x) => (x + 52) * 10;
    write(c, "USB", X(-36), 170, 46);
    write(c, "ψ", X(-36), 80, 60);
    for (const [n, x] of [["WAN", -7.3], ["LAN", 8.6]]) {
      write(c, n, X(x), 170, 46);
      c.strokeStyle = "#e9ecee";
      c.lineWidth = 5;
      c.strokeRect(X(x) - 22, 50, 44, 26);
      c.strokeRect(X(x) - 40, 92, 26, 22);
      c.strokeRect(X(x) + 14, 92, 26, 22);
    }
    write(c, "+", X(24.2), 30, 46);
    write(c, "−", X(29.8), 30, 46);
    write(c, "◀ 电源", X(43), 60, 40);
    write(c, "[DC12~24V]", X(40), 180, 34);
  });
  // 下排台阶正面：空调 / 设备1 / 设备2 / 集控 / ANT，下面是端子名
  decal(g, [-52, 52], [0, 20], [10, 42.4], (c) => {
    c.fillStyle = "#3a3c3e";
    c.fillRect(0, 0, 1040, 200);
    const X = (x) => (x + 52) * 10;
    const B = W03_T.bottom;
    for (const [n, a, b] of [["空调", "X1", "Y1"], ["设备1", "A1", "B1"], ["设备2", "A2", "B2"], ["集控", "A", "B"]]) write(c, n, X((B[a] + B[b]) / 2), 28, 40);
    write(c, "ANT", X(43), 40, 46);
    for (const [n, x] of Object.entries(B)) write(c, n, X(x), 172, 34);
  });
  for (const x of Object.values(W03_T.top)) screwTerm(g, x, 80, 42, M);
  for (const x of Object.values(W03_T.bottom)) screwTerm(g, x, 9.5, 42, M);
  // 接线孔（芯线从这里插进去）：上排在顶面、下排在底面
  for (const x of Object.values(W03_T.top)) hole(g, x, 90.1, W03_T.holeZ, M);
  for (const x of Object.values(W03_T.bottom)) hole(g, x, -0.1, W03_T.holeZ, M);
  // 两个 RJ45 网口：开口朝上
  for (const x of Object.values(W03_T.rj45)) {
    blk(g, [x - 8, 88, W03_T.rjZ - 7], [x + 8, 90.4, W03_T.rjZ + 7], M.rj);
  }
  // ANT：右下角金色天线座，往下伸出（手册：预留外接天线端子）
  {
    const [x, z] = W03_T.ant;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 12, 16), M.gold);
    a.position.set(x, -6, z);
    g.add(a);
    for (let k = 0; k < 4; k++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.35, 6, 16), M.gold);
      r.rotation.x = Math.PI / 2;
      r.position.set(x, -2 - k * 2.6, z);
      g.add(r);
    }
  }
  // 前脸：红带（飞奕 / W03）、屏幕框、PWR RUN NET 字、按键下面的符号
  decal(g, [-54, 54], [21, 67], [44, 68.4], (c) => {
    c.fillStyle = "#404244";
    c.fillRect(0, 0, 1080, 460);
    c.fillStyle = "#e8262b";
    c.fillRect(20, 10, 1040, 120);
    write(c, "飞奕", 150, 74, 96, "#ffffff", "center", "bold");
    write(c, "W03", 930, 70, 76, "#ffffff", "center", "bold");
    const X = (x) => (x + 54) * 10, Y = (y) => (67 - y) * 10;
    c.fillStyle = "#222426";
    c.fillRect(X(-46), Y(50.5), 340, 250);
    for (const [n, x] of [["PWR", -2.9], ["RUN", 10.9], ["NET", 25.3]]) {
      write(c, n, X(x), Y(50.5), 44);
      c.strokeStyle = "#1d1f21";
      c.lineWidth = 6;
      c.beginPath();
      c.arc(X(x), Y(45), 14, 0, Math.PI * 2);
      c.stroke();
    }
    write(c, "◀ ▶", X(-2.9), Y(28.5), 40);
    write(c, "▲▼", X(10.9), Y(28.5), 40);
    write(c, "OK", X(25.3), Y(28.5), 44);
    // 右边的小海豚标（只画个轮廓示意）
    c.fillStyle = "#c9cdd0";
    c.beginPath();
    c.ellipse(X(43), Y(37), 52, 34, -0.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#404244";
    c.beginPath();
    c.ellipse(X(45), Y(35), 30, 16, -0.5, 0, Math.PI * 2);
    c.fill();
  });
  // 三个白键
  for (const x of [-2.9, 10.9, 25.3]) blk(g, [x - 4.6, 33.2, 68], [x + 4.6, 40, 70], M.key);
  // 指示灯：PWR / RUN / NET（手册 2.2：PWR 绿常亮 = 供电正常；RUN 绿闪 = 系统正常；NET 绿闪 = 网络连接正常，灭 = 未连网）
  const led = (x) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: "#2fbf71", emissiveIntensity: 0, roughness: 0.35 }));
    m.position.set(x, 45, 68.9);
    g.add(m);
    return m;
  };
  const leds = { pwr: led(-2.9), run: led(10.9), net: led(25.3) };
  // 液晶屏（手册 2.3：显示通讯是否正常、正在控制的空调品牌和搜到几台、本机参数）；内容由 lcd(lines, on) 更新
  const lc = document.createElement("canvas");
  lc.width = 320;
  lc.height = 230;
  const lt = new THREE.CanvasTexture(lc);
  lt.colorSpace = THREE.SRGBColorSpace;
  const lm = new THREE.MeshStandardMaterial({ map: lt, emissive: "#ffffff", emissiveMap: lt, emissiveIntensity: 0.05, roughness: 0.3 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(32, 23), lm);
  screen.position.set(-29, 37.7, 68.7);
  g.add(screen);
  let lastKey = "";
  const lcd = (lines, on) => {
    const key = on ? lines.join("|") : "off";
    if (key === lastKey) return;
    lastKey = key;
    const c = lc.getContext("2d");
    c.fillStyle = on ? "#0f2a4a" : "#111315";
    c.fillRect(0, 0, 320, 230);
    if (on) {
      lines.forEach((s, i) => write(c, s, 160, 42 + i * 72, i ? 38 : 40, i === 0 ? "#9fd8ff" : "#e8f4ff", "center", i ? "" : "bold"));
    }
    lt.needsUpdate = true;
    lm.emissiveIntensity = on ? 0.6 : 0.05;
  };
  lcd([], false);
  return { g, leds, lcd };
}

// 导轨电源：220V 交流进、DC12V 出（手册 2.1：W03 电源 DC12~24V，推荐 12V；3.3：用设备自带或正规厂家的 DC12V 电源）。
// 宽 36、高 90、厚 56 mm；接线孔都在顶面：L N（交流进）、V+ V−（直流出）。品牌、型号由现场定，这里只是示意
export const PSU_T = { L: 13.5, N: 4.5, "V+": -4.5, "V−": -13.5, holeZ: 46 };
export function psuModel() {
  const g = new THREE.Group();
  const M = { body: std("#d9dcde", 0.5), seat: std("#3f6b4f", 0.6), screw: std("#b9bec2", 0.3, 0.7), slot: std("#3a3f45", 0.5), hole: std("#0d0f10", 0.8) };
  blk(g, [-18, 0, 0], [18, 90, 56], M.body);
  decal(g, [-18, 18], [8, 76], [42, 56.4], (c) => {
    c.fillStyle = "#d9dcde";
    c.fillRect(0, 0, 360, 680);
    write(c, "L  N   V+ V−", 180, 40, 34, "#333");
    write(c, "导轨电源", 180, 200, 50, "#222", "center", "bold");
    write(c, "AC 220V", 180, 300, 44, "#333");
    write(c, "↓", 180, 370, 50, "#333");
    write(c, "DC 12V", 180, 440, 50, "#1f5fbf", "center", "bold");
    write(c, "DC OK", 180, 600, 34, "#333");
  });
  for (const k of ["L", "N", "V+", "V−"]) {
    screwTerm(g, PSU_T[k], 84, 56, M);
    hole(g, PSU_T[k], 90.1, PSU_T.holeZ, M);
  }
  const ok = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: "#2fbf71", emissiveIntensity: 0, roughness: 0.35 }));
  ok.position.set(0, 19.5, 56.9);
  g.add(ok);
  return { g, led: ok };
}
