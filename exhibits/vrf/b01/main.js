// 11 号方案库第 3 条「传感器联动」的场景：01 全品类空调群控里的 B 楼（多联机）原样搬过来（2026-11-12 用户：「整栋 B 楼原样搬过来」）。
// 网址 exhibits/vrf/?lib=3 时 ../main.js 一开头就转到这里，11 号原来的四层楼不画；不带 lib=3 一切照旧。
// 照 01 exhibits/new-build/main.js 的「B 楼」一节复制（楼体、各层会议室 + 大开间天花机、1F/2F 西头外机带 S75G、屋面 8 台外机、
//   屋面智能控制柜 A03FG + 两台 A02 + 8 块电表、通讯线），右侧「B 楼 · 智能传感」面板（sensor-demo.js：门窗磁 + 人在传感器）也原样带过来。
// 01 的场景框架、零件（kit/、parts.js、waitanyuan-parts.js、people.js、spot.js）都复制了一份放在这个文件夹，不 import 01 的文件。
// 01 里 B 楼是园区六栋楼里的一栋；这里只要这一栋：园区底座、别的楼、园区面板不带。坐标照 01 原样（B 楼 x 1.6～13.6、z -3～3，室外地坪 3.8）。
// 底部是 11 号自己的方案库播放条（../plan-library.js，和第 1、2 条同一份），方案内容在 ../plans/v3.js。
import { createExhibit, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { mountSensorDemo } from "./sensor-demo.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { meterRow } from "./waitanyuan-parts.js";
import { M as MAT, REFRIG, CABLE, building, cassette, fanStack, officeDesk, tee, pipe, block, box, cyl, mat, label } from "./kit/equipment.js";
import { mountLibrary, LIB } from "../plan-library.js";
import plan3 from "../plans/v3.js";
import B01_CSS from "./kit/fullscreen.css?inline";
import VRF_CSS from "../kit/fullscreen.css?inline";

// ---------- 样式：新框架进场景时挂的是 11 号的 kit/fullscreen.css；这一页的面板、标签都是 01 的写法，换成 01 那份，再接上 11 号方案库播放条那一节 ----------
{
  const el = document.querySelector("style[data-scene]");
  const libCss = VRF_CSS.slice(Math.max(0, VRF_CSS.indexOf("/* ---------- 方案库「播放条」")));
  if (el && el.textContent.startsWith(VRF_CSS)) el.textContent = B01_CSS + "\n" + libCss + el.textContent.slice(VRF_CSS.length);
  else {
    console.warn("传感器联动：没找到 11 号场景样式，01 的样式直接加在前面");
    const s = document.createElement("style");
    s.textContent = B01_CSS + "\n" + libCss;
    document.head.prepend(s);
  }
}

const MODES = [{ id: 1, name: "多联机 · 智能传感（照 01 B 楼）", targets: ["A", "B", "C", "D"], products: ["S75G", "A02S/F/EG", "A03FG", "电表"] }];
const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const k = clamp(0.3 + (0.7 * (st.outdoor - 20)) / 15, 0.2, 1.1);
  const dxCop = 3.2 * (1 - 0.03 * (st.outdoor - 35));
  const roofKw = (8 * 12.5 * k) / dxCop;
  return { k, roofKw };
}
// 默认镜头：只看 B 楼（01 点进 B 楼时的取景，拉近一点）
const VIEW = { pos: [33.5, 31.0, 41.0], target: [7.6, 11.6, -0.5] };
const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, fault: false },
  view: VIEW,
  inputs: [],
  legend: ["冷媒管", "送风", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    return { ...r, flowSpeed: 0.5 + 0.5 * r.k, screens: { roofkw: `${fmt(r.roofKw, 1)} kW`, odu: "运行", e51: "低压 0.92 MPa · 正常" } };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;
// 近平面跟着镜头到目标的距离走（照 01：远看时地面不忽闪，拉近看柜里时不切掉近处）
onFrame(() => {
  const near = clamp(X.camera.position.distanceTo(X.controls.target) * 0.01, 0.05, 2);
  if (Math.abs(near - X.camera.near) > near * 0.05) {
    X.camera.near = near;
    X.camera.updateProjectionMatrix();
  }
});
const FLOORS = [4.25, 7.55, 10.85, 14.15];
const ROOF = 17.45;
const GRADE = 3.8; // 室外地坪
const AIRS = [];
const PIRS = []; // 四层会议室吊顶上的人在传感器 { g, t：标签 }
// 阴影：太阳方向照 01，阴影相机只罩 B 楼这一栋
{
  const { sun, scene } = X;
  const C = new THREE.Vector3(7.6, 9, 0);
  sun.target.position.copy(C);
  scene.add(sun.target);
  sun.position.copy(C).add(new THREE.Vector3(-8, 22, 14).multiplyScalar(1.6));
  const view = new THREE.Matrix4().lookAt(sun.position, C, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const x of [-2.5, 16]) for (const y of [-0.6, 22]) for (const z of [-6.5, 6.5]) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(view);
    lo.min(p), hi.max(p);
  }
  Object.assign(sun.shadow.camera, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: Math.max(0.5, -hi.z), far: -lo.z });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(4096, 4096);
}

// ---------- 楼体（照 01）：B 楼没有地下室，整栋落在室外地坪上 ----------
const BG = new THREE.Group();
BG.position.y = GRADE;
world.add(BG);
building(BG, { x0: 1.6, x1: 13.6, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false, back: false });
block(world, [-2, -0.54, -5.79], [15, GRADE - 0.55, 3.81], MAT.soil); // B 楼底下的土层（01 里和 A 楼地下室东侧剖面共用这一块）
block(world, [-2, -0.54, 3.8], [15, GRADE - 0.1, 5.59], MAT.soil);
block(world, [-2, GRADE - 0.1, 3.8], [15, GRADE, 5.59], MAT.grass);
block(world, [-2, GRADE - 0.55, -5.79], [15, GRADE - 0.002, 3.8], MAT.soil); // 01 里这一截是 A 楼东侧地坪到 B 楼底座之间的土；这里单独一栋楼，补上免得底座悬空
block(BG, [1.6, 0, -3], [13.6, 0.2, 3], MAT.conc);
label(world, "B 楼 · 多联机", [7.6, ROOF + 2.9, 1.5], "tag tag-main");
[["1F · 本层外机供", FLOORS[0]], ["2F · 本层外机供", FLOORS[1]], ["3F · 楼顶外机供", FLOORS[2]], ["4F · 楼顶外机供", FLOORS[3]], ["屋面 · 8 台外机", ROOF]].forEach(([t, y]) => label(world, t, [1.4, y + 0.35, 3.1], "tag tag-floor"));

// ================= B 楼（以下照 01 exhibits/new-build/main.js 原样复制） =================
const ODUS = [];
// 翅片贴在机身外面只隔几毫米，离远了会和机身的面抢深度、闪花：自建材质（不用 mat() 的缓存）加 polygonOffset 让翅片总画在前面
const FIN = new THREE.MeshStandardMaterial({ color: "#5b6166", roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
const LID = mat("#f3f4f2", { rough: 0.45 });
// door = false：舱门封死、里面不装 S75G，点外机只拉近镜头
// rotY：整台外机绕自身中心转（屋面那 8 台转 180°，冷凝器翅片朝前）
function vrfOdu([cx, y, cz], { w = 1.0, h = 1.7, d = 0.8, name, s75Tag, door = true, rotY = 0 } = {}) {
  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;
  world.add(root);
  const g = new THREE.Group();
  g.position.set(-cx, 0, -cz);
  root.add(g);
  const x0 = cx - w / 2, x1 = cx + w / 2, zb = cz - d / 2, zf = cz + d / 2, zc = zf - 0.22, b0 = y + 0.18, b1 = y + 0.93;
  for (const z of [zb + 0.1, zf - 0.1]) block(g, [x0 + 0.05, y, z - 0.04], [x1 - 0.05, y + 0.1, z + 0.04], MAT.steel);
  block(g, [x0, y + 0.1, zb], [x1, y + h, zc], MAT.white); // 机身
  block(g, [x0, b1, zc], [x1, y + h, zf], MAT.white); // 电控舱上沿
  block(g, [x0, y + 0.1, zc], [x1, b0, zf], MAT.white); // 下沿
  for (const x of [x0, x1 - 0.06]) block(g, [x, b0, zc], [x + 0.06, b1, zf], MAT.white); // 两侧
  block(g, [x0 + 0.06, b0, zc], [x1 - 0.06, b1, zc + 0.006], MAT.panel); // 舱内安装板
  // 冷凝器：背面和两侧的深色翅片
  block(g, [x0 + 0.06, b1 + 0.08, zb - 0.006], [x1 - 0.06, y + h - 0.08, zb], FIN);
  for (const x of [x0 - 0.006, x1]) block(g, [x, b1 + 0.08, zb + 0.06], [x + 0.006, y + h - 0.08, zc - 0.04], FIN);
  const rotor = fanStack(g, [cx, y + h, cz], Math.min(w, d) * 0.4, 0.3);
  const lid = new THREE.Group();
  lid.position.set(x0, b0, zf);
  g.add(lid);
  block(lid, [0.004, 0.004, 0], [w - 0.004, b1 - b0 - 0.004, 0.018], LID);
  block(lid, [w - 0.12, (b1 - b0) / 2 - 0.05, 0.018], [w - 0.09, (b1 - b0) / 2 + 0.05, 0.035], MAT.dark); // 把手
  const rec = { g, rotor, lid, open: false, t: 0, v: 0, tagObj: label(g, name, [cx, y + h + 0.55, cz], "tag tag-dim") };
  if (!door) {
    focusable(g, { dir: [0.2, 0.35, 1], dist: 3 });
    ODUS.push(rec);
    return rec;
  }
  oduBoard(g, [x0 + 0.06, b0, zc + 0.006], [x1 - 0.06, b1]);
  // S75G 装在电控舱底部（照现场照片的位置），外形照 S74G 渲染图
  const s = piece("S75G");
  s.position.set(cx + w * 0.16, b0 + 0.026, zc + 0.006);
  s.userData.lift = 0.06;
  s.add(s74g());
  if (s75Tag) s.userData.label = tag(s, s75Tag, [0, 0.16, 0.05]);
  // 点外机：关着时镜头拉到电控舱前再开舱门；开着时只关门、镜头不动
  const entry = focusable(g, { dir: [0.15, 0.2, 1], dist: 2.8, lift: (b0 + b1) / 2 - (y + h / 2), action: () => ((rec.open = !rec.open), (entry.toggleOnly = rec.open)) });
  ODUS.push(rec);
  return rec;
}

// 多联机外机电控板（照现场照片）：蓝色主板，左上 4 位数码管、黄色按键，中间一排白色插座、黑色电解电容、蓝色继电器，
// 右下绿 / 黄接线端子；主板左边一束红蓝信号线、右边一排强电端子。[xa, ya, z] 为安装板左下角（z 为安装板正面），[xb, yb] 右上角
const PCB = mat("#1c4f9c", { rough: 0.55 }), PCB_W = mat("#e9ebea", { rough: 0.5 }), PCB_K = mat("#22262a", { rough: 0.5 });
const PCB_Y = mat("#f1c232", { rough: 0.45 }), PCB_G = mat("#3aa35a", { rough: 0.5 }), PCB_B = mat("#2a62c9", { rough: 0.45 }), PCB_R = mat("#c83a2c", { rough: 0.5 });
const SEG = new THREE.MeshStandardMaterial({ color: "#3a0b0b", emissive: "#ff3a2a", emissiveIntensity: 0.9 });
function oduBoard(g, [xa, ya, z], [xb, yb]) {
  const W = xb - xa, H = yb - ya, u = (fx, fy) => [xa + W * fx, ya + H * fy];
  const at = (fx0, fy0, fx1, fy1, z0, z1, m) => { const [x0, y0] = u(fx0, fy0), [x1, y1] = u(fx1, fy1); block(g, [x0, y0, z + z0], [x1, y1, z + z1], m); };
  at(0.12, 0.33, 0.97, 0.98, 0.008, 0.012, PCB); // 主板（立柱撑开 8 毫米）
  at(0.17, 0.85, 0.32, 0.94, 0.012, 0.02, PCB_K); // 数码管
  for (let k = 0; k < 4; k++) at(0.18 + k * 0.035, 0.865, 0.205 + k * 0.035, 0.925, 0.02, 0.021, SEG);
  for (let k = 0; k < 3; k++) at(0.2 + k * 0.06, 0.74, 0.235 + k * 0.06, 0.79, 0.012, 0.024, PCB_Y); // 按键
  for (let k = 0; k < 6; k++) at(0.4 + k * 0.08, 0.88, 0.46 + k * 0.08, 0.95, 0.012, 0.03, PCB_W); // 上排插座
  for (let k = 0; k < 4; k++) { const [cx, cy] = u(0.42 + k * 0.1, 0.7); cyl(g, 0.018, 0.04, [cx, cy, z + 0.032], PCB_K, { axis: "z", segments: 16 }); } // 电解电容
  at(0.4, 0.5, 0.62, 0.62, 0.012, 0.016, PCB_K); // 主控芯片区
  for (let k = 0; k < 3; k++) at(0.7 + k * 0.08, 0.5, 0.76 + k * 0.08, 0.64, 0.012, 0.04, PCB_B); // 继电器
  for (let k = 0; k < 5; k++) at(0.68 + k * 0.055, 0.36, 0.72 + k * 0.055, 0.44, 0.012, 0.03, k % 2 ? PCB_Y : PCB_G); // 接线端子
  for (let k = 0; k < 8; k++) at(0.16 + k * 0.03, 0.36, 0.18 + k * 0.03, 0.42, 0.012, 0.022, PCB_W); // 下排插针
  // 左边信号线束、右边强电端子排
  for (let k = 0; k < 5; k++) { const [lx] = u(0.03 + k * 0.016, 0); pipe(g, [[lx, ya + H * 0.3, z + 0.02], [lx, yb - 0.02, z + 0.02]], 0.0035, k % 2 ? "#d33a2c" : "#2f6fd8"); }
  for (let k = 0; k < 6; k++) at(0.86, 0.06 + k * 0.04, 0.97, 0.095 + k * 0.04, 0, 0.03, k % 2 ? PCB_W : mat("#b9bec2"));
  at(0.03, 0.02, 0.3, 0.05, 0, 0.012, PCB_K); // 舱底支架
}
// S74G（照产品渲染图）：深灰圆角外壳，正面一块浅灰白面板（中间 4G / DATA / BLE 三颗绿灯和下划线），
// 面板下沿一条橙线、下面深灰标签条（电源 ±、空调 X Y、ANT）；底边一排 8 位灰色插拔端子，右下角金色 SMA 天线座；
// 右侧面两道竖向凹槽。约 105 × 120 × 38 毫米，原点在背面底边中点
function s74g() {
  const g = new THREE.Group(), W = 0.105, H = 0.12, D = 0.038;
  const shell = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.009), new THREE.MeshStandardMaterial({ color: "#2c2f33", roughness: 0.45 }));
  shell.position.set(0, H / 2, D / 2);
  g.add(shell);
  const cv = document.createElement("canvas");
  cv.width = 384, cv.height = 432;
  const c = cv.getContext("2d");
  c.fillStyle = "#eeeff0"; c.fillRect(0, 0, 384, 330);
  c.fillStyle = "#e8692a"; c.fillRect(0, 330, 384, 6);
  c.fillStyle = "#6d7176"; c.fillRect(0, 336, 384, 96);
  c.fillStyle = "#5a5e62"; c.font = "24px sans-serif"; c.textAlign = "center";
  [["4G", 100], ["DATA", 192], ["BLE", 284]].forEach(([t, x]) => c.fillText(t, x, 244));
  c.fillRect(82, 262, 222, 4);
  c.fillStyle = "#f4f4f4"; c.font = "22px sans-serif";
  c.fillText("电源", 76, 368); c.fillText("空调", 230, 368);
  c.font = "20px sans-serif"; c.fillText("±◎  + −", 76, 406); c.fillText("X  Y", 230, 406); c.fillText("ANT", 336, 406);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.008, (W - 0.008) * 432 / 384), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  face.position.set(0, H / 2 + 0.002, D + 0.0006);
  g.add(face);
  for (const x of [-0.024, 0, 0.024]) block(g, [x - 0.0045, 0.0665, D + 0.0007], [x + 0.0045, 0.0685, D + 0.0012], new THREE.MeshStandardMaterial({ color: "#2fa05a", emissive: "#3fe07a", emissiveIntensity: 1.2 })); // 三颗绿灯
  // 底边 8 位插拔端子
  block(g, [-0.044, -0.014, D * 0.2], [0.03, 0.001, D * 0.85], mat("#7c8085", { rough: 0.5 }));
  for (let k = 0; k < 8; k++) cyl(g, 0.0028, 0.001, [-0.04 + k * 0.0096, -0.0065, D * 0.85 + 0.0005], mat("#55595d"), { axis: "z", segments: 12 });
  // 右下角 SMA 天线座
  cyl(g, 0.0035, 0.014, [0.04, -0.007, D * 0.5], mat("#c9a13b", { rough: 0.3, metal: 0.8 }), { segments: 12 });
  for (const z of [D * 0.3, D * 0.7]) block(g, [W / 2 - 0.0005, 0.015, z - 0.0025], [W / 2 + 0.0003, H - 0.015, z + 0.0025], mat("#202326")); // 侧面凹槽
  return g;
}

// 冷媒管：气管（粗）走 pts，液管（细）整体错开 OFF，任何走向上两根都不重叠
const OFF = [0.06, -0.07, 0.06];
const shift = ([x, y, z]) => [x + OFF[0], y + OFF[1], z + OFF[2]];
function refrig(pts) {
  pipe(world, pts, 0.03, REFRIG);
  pipe(world, pts.map(shift), 0.018, REFRIG);
}
const refTee = (at) => (tee(world, at, REFRIG, 0.03), tee(world, shift(at), REFRIG, 0.018));
// 每层：主管沿后墙 zm 走到会议室天花机，途中三通分一路去大开间天花机
const CAS_MAIN = [5.5, -0.4], CAS_MEET = [11.1, -1.6];
let MEET3 = null, PIR3 = null, DOOR3 = null; // 3F 会议室的天花机、人在传感器、门（演示用）
function floorRefrig(i, from, zm = -2.6) {
  const yc = FLOORS[i] + 2.95, yt = FLOORS[i] + 2.85; // 主管在吊顶上方，到天花机背后再落到机顶接口
  refrig([...from, [CAS_MEET[0], yc, zm], [CAS_MEET[0], yc, CAS_MEET[1] - 0.3], [CAS_MEET[0], yt, CAS_MEET[1] - 0.3]]);
  refrig([[CAS_MAIN[0], yc, zm], [CAS_MAIN[0], yc, CAS_MAIN[1] - 0.3], [CAS_MAIN[0], yt, CAS_MAIN[1] - 0.3]]);
  refTee([CAS_MAIN[0], yc, zm]);
}

// ---------- 各层：隔间会议室（玻璃隔断、吊顶、人在传感器）+ 大开间，各一台天花机 ----------
const GLASS = new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
// 11 号方案库：每层两间会议室（11-12 用户：「一层两个会议室」）——01 原有的东头那间 + 西头新加一间（大开间后半段，01 大开间那台天花机正好在里面）。
// MROOMS：8 间会议室按 1F 东、1F 西、2F 东……排，每间记下它的墙、门、吊顶、桌椅、人在传感器（parts），配套数量里按会议室数由虚变实
const MROOMS = [];
const OUT_DESKS = []; // 会议室外面大开间的办公桌椅
// 西头会议室：x 3.25～8.55（东边和 01 那间共用侧墙），z -3～0.15；玻璃隔断在工位后面，门在东头靠侧墙
function westMeetRoom(y) {
  const top = y + 3.05, at = world.children.length;
  block(world, [3.15, y, -3], [3.25, top, 0.15], MAT.wall); // 西侧墙（离 1F/2F 冷媒管 x 2.95 留开）
  block(world, [3.29, y, 0.11], [7.45, top, 0.19], GLASS);
  block(world, [7.49, y + 2.15, 0.11], [8.51, top, 0.19], GLASS); // 门头亮子
  for (const x of [3.25, 5.35, 7.45, 8.51]) block(world, [x, y, 0.1], [x + 0.04, top, 0.2], MAT.steel);
  block(world, [7.49, y + 2.1, 0.1], [8.51, y + 2.15, 0.2], MAT.steel); // 门头横框
  const door = new THREE.Group(); // 铰链在东头 x = 8.49，门扇往西
  door.position.set(8.49, y, 0.15);
  world.add(door);
  block(door, [-0.98, 0.05, -0.025], [0, 2.09, 0.025], MAT.wood);
  for (const z of [-0.045, 0.045]) box(door, [0.025, 0.2, 0.025], [-0.85, 1.02, z], MAT.steel);
  for (const [y0, y1] of [[y, y + 0.05], [top - 0.05, top]]) block(world, [3.25, y0, 0.1], [8.55, y1, 0.2], MAT.steel); // 地轨、顶轨
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.02, 3.1), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, roughness: 0.9, depthWrite: false }));
  ceil.position.set(5.9, y + 2.54, -1.43);
  world.add(ceil);
  block(world, [4.4, y + 0.72, -2.3], [7.4, y + 0.76, -1.0], MAT.wood); // 会议桌椅（照东头那间）
  for (const [x, z] of [[4.5, -2.2], [7.3, -2.2], [4.5, -1.1], [7.3, -1.1]]) box(world, [0.05, 0.72, 0.05], [x, y + 0.36, z], MAT.steel);
  for (const x of [4.9, 5.9, 6.9]) for (const z of [-2.6, -0.7]) box(world, [0.45, 0.45, 0.45], [x, y + 0.22, z], MAT.fabric);
  const g = new THREE.Group(); // 人在传感器：吊顶上，避开天花机
  g.position.set(4.2, y + 2.49, -1.2);
  world.add(g);
  cyl(g, 0.07, 0.03, [0, 0.025, 0], MAT.white, { segments: 20 });
  cyl(g, 0.035, 0.02, [0, 0, 0], mat("#cfd3d5", { rough: 0.3 }), { segments: 16 });
  const t = tag(g, "人在传感器", [0, -0.22, 0]);
  focusable(g, { dir: [0.3, -0.45, 1], dist: 1.2, tag: t });
  PIRS.push({ g, t });
  return { parts: world.children.slice(at), at: [5.9, y + 3.35, -1.4], pir: { g, t } };
}
FLOORS.forEach((y, i) => {
  const top = y + 3.05, at0 = world.children.length;
  block(world, [8.55, y, -3], [8.65, top, -0.2], MAT.wall); // 会议室侧墙（冷媒管从这里穿过去）
  block(world, [9.69, y, -0.24], [13.6, top, -0.16], GLASS);
  block(world, [8.69, y + 2.15, -0.24], [9.65, top, -0.16], GLASS); // 门头亮子
  for (const x of [8.65, 9.65, 10.3, 12.0]) block(world, [x, y, -0.25], [x + 0.04, top, -0.15], MAT.steel);
  block(world, [8.69, y + 2.1, -0.25], [9.65, y + 2.15, -0.15], MAT.steel); // 门头横框
  // 会议室门：木门扇，两面拉手
  // 门扇挂在铰链组上（铰链在 x = 8.71），3F 那扇在人在传感器演示里会开关
  const door = new THREE.Group();
  door.position.set(8.71, y, -0.2);
  world.add(door);
  block(door, [0, 0.05, -0.025], [0.92, 2.09, 0.025], MAT.wood);
  for (const z of [-0.045, 0.045]) box(door, [0.025, 0.2, 0.025], [0.79, 1.02, z], MAT.steel);
  if (i === 2) DOOR3 = door;
  for (const [y0, y1] of [[y, y + 0.05], [top - 0.05, top]]) block(world, [8.65, y0, -0.25], [13.6, y1, -0.15], MAT.steel); // 地轨、顶轨
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.02, 2.76), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, roughness: 0.9, depthWrite: false }));
  ceil.position.set(11.125, y + 2.54, -1.62);
  world.add(ceil);
  // 会议桌椅
  block(world, [9.6, y + 0.72, -2.3], [12.6, y + 0.76, -1.0], MAT.wood);
  for (const [x, z] of [[9.7, -2.2], [12.5, -2.2], [9.7, -1.1], [12.5, -1.1]]) box(world, [0.05, 0.72, 0.05], [x, y + 0.36, z], MAT.steel);
  for (const x of [10.1, 11.1, 12.1]) for (const z of [-2.6, -0.7]) box(world, [0.45, 0.45, 0.45], [x, y + 0.22, z], MAT.fabric);
  // 人在传感器：会议室吊顶上
  {
    const g = new THREE.Group();
    g.position.set(12.6, y + 2.49, -0.9);
    world.add(g);
    cyl(g, 0.07, 0.03, [0, 0.025, 0], MAT.white, { segments: 20 });
    cyl(g, 0.035, 0.02, [0, 0, 0], mat("#cfd3d5", { rough: 0.3 }), { segments: 16 });
    const t = tag(g, "人在传感器", [0, -0.22, 0]);
    focusable(g, { dir: [0.3, -0.45, 1], dist: 1.2, tag: t });
    PIRS.push({ g, t }); // 11 号方案库：原本状态里没有人在传感器（藏掉），推荐产品里装上
    if (i === 2) PIR3 = g;
    MROOMS.push({ parts: world.children.slice(at0), at: [11.1, y + 3.35, -1.6], pir: { g, t } });
  }
  MROOMS.push(westMeetRoom(y));
  // 大开间办公（会议室外面的桌子：配套数量里藏掉，11-18 用户）
  { const d0 = world.children.length;
    for (const x of [3.6, 5.8]) officeDesk(world, x, y, 0.4);
    OUT_DESKS.push(...world.children.slice(d0)); }
  for (const [cx, cz] of [CAS_MAIN, CAS_MEET]) {
    const c = cassette(world, [cx, y, cz]);
    c.led.material.emissiveIntensity = 2;
    const airs = c.outlets.slice(0, 2).map(([ox, oy, oz, dir]) => airFlow([ox, oy, oz], { width: 0.55, dir, drop: 1.3, count: 6 }));
    // 3F 会议室那台交给人在传感器演示控制开关，其余照常一直吹
    if (i === 2 && cx === CAS_MEET[0]) MEET3 = { c, airs, on: true, t: 1 };
    else AIRS.push(...airs);
  }
  if (i === 0) label(world, "多联机内机（天花机）", [CAS_MAIN[0], y + 3.0, CAS_MAIN[1]], "tag tag-dim");
});

// ---------- 1F、2F：外机放在本层最左边（西头）靠外的角落，只供本层 ----------
// 接管从外机东侧出（先沿 +x），上到吊顶，沿 x = 2.95 往后走到后墙，再沿后墙往东去两台天花机
[0, 1].forEach((i) => {
  const y = FLOORS[i];
  vrfOdu([2.15, y, 2.5], { w: 0.9, h: 1.3, d: 0.7, name: `${i + 1}F 外机（西头角落）`, s75Tag: i ? null : "S75G" });
  floorRefrig(i, [[2.6, y + 0.35, 2.35], [2.95, y + 0.35, 2.35], [2.95, y + 2.95, 2.35], [2.95, y + 2.95, -2.6]]);
});

// ---------- 屋面：8 台外机，前排 1～4 号组合供 3F、后排 5～8 号组合供 4F ----------
const ODX = [3.6, 5.2, 6.8, 8.4];
const YH = ROOF + 0.35; // 屋面冷媒集管标高
[[0.2, -0.45], [-2.1, -2.75]].forEach(([cz, zh], row) => {
  ODX.forEach((cx, k) => {
    const n = row * 4 + k + 1;
    vrfOdu([cx, ROOF, cz], { name: n === 1 ? `多联机外机 ${n} 号` : `${n} 号`, door: false, rotY: Math.PI });
    if (k < 3) (refrig([[cx, YH, cz - 0.3], [cx, YH, zh]]), refTee([cx, YH, zh])); // 背面接管 → 集管
  });
});
const FAULTY = ODUS[3]; // 屋面 2 号外机（前排第 2 台；ODUS 前两台是 1F、2F 室内外机）
// 前排集管 → 西头冷媒井 x = 2.1 → 3F；后排集管 → x = 2.4 → 4F（主管贴后墙 z = -2.75）
floorRefrig(2, [[8.4, YH, -0.1], [8.4, YH, -0.45], [2.1, YH, -0.45], [2.1, YH, -2.6], [2.1, FLOORS[2] + 2.95, -2.6]]);
floorRefrig(3, [[8.4, YH, -2.4], [8.4, YH, -2.75], [2.4, YH, -2.75], [2.4, FLOORS[3] + 2.95, -2.75]], -2.75);
label(world, "冷媒立管", [2.25, ROOF + 0.7, -2.9], "tag tag-dim");

// ---------- 屋面智能控制柜：上排电源（空开、防雷、24V 电源、插座）+ A03FG，往下两台 A02、两排 8 块电表，最下面接线端子排 ----------
const CABB = cabinet({ fly: true, at: [11.6, ROOF + 0.35, 1.7], w: 0.8, h: 1.6, d: 0.35, stand: 0.35, plate: ["多联机", "智能控制柜"], rails: [0.13, 0.98, 1.26] });
{
  const I = CABB.inside;
  const W = mat("#eef0ee", { rough: 0.5 });
  const red = mat("#d33a2c", { rough: 0.5 }), blue = mat("#2f6fd8", { rough: 0.5 });
  block(I, [-0.34, 1.19, 0.012], [-0.27, 1.37, 0.1], W); // 空开
  block(I, [-0.32, 1.27, 0.1], [-0.29, 1.31, 0.115], blue);
  for (const x of [-0.26, -0.215]) (block(I, [x, 1.19, 0.012], [x + 0.04, 1.37, 0.09], W), block(I, [x + 0.008, 1.29, 0.09], [x + 0.032, 1.31, 0.094], mat("#3fb34b"))); // 防雷
  block(I, [-0.165, 1.18, 0.012], [-0.055, 1.38, 0.1], mat("#3a3f45", { rough: 0.5 })); // 24V 电源
  block(I, [-0.15, 1.34, 0.1], [-0.13, 1.36, 0.104], mat("#4dff7a", { emissive: "#4dff7a", emissiveIntensity: 1.4 }));
  block(I, [-0.045, 1.19, 0.012], [0.02, 1.37, 0.09], W); // 插座
  block(I, [-0.035, 1.25, 0.09], [0.01, 1.31, 0.094], mat("#9aa1a6"));
  for (let k = 0; k < 8; k++) cyl(I, 0.004, 0.08, [-0.33 + k * 0.05, 1.42, 0.05], k % 2 ? blue : red, { segments: 6 });
  // 接线端子排
  for (let k = 0; k < 34; k++) {
    const x = -0.3385 + k * 0.02;
    block(I, [x, 0.09, 0.012], [x + 0.017, 0.2, 0.06], k % 2 ? mat("#b9bec2") : mat("#d9dde0"));
    cyl(I, 0.004, 0.07, [x + 0.0085, 0.235, 0.04], k % 2 ? blue : red, { segments: 6 });
  }
}
din(CABB, "A03FG", [0.25, 1.18], { scale: 1.6, text: "A03FG 多联机网关", labelAt: [0, 0.3, 0.15] });
[-0.17, 0.17].forEach((x, i) => din(CABB, "A02S/F/EG", [x, 0.92], { scale: 1.6, text: `A02 多联机网关 ${i + 1}#`, labelAt: [0, 0.24, 0.15] }));
// 两排 8 块电表（外滩源电表模型，一排 4 块，缩到柜宽里）
[0.62, 0.32].forEach((y, r) => {
  const g = piece("电表", CABB.inside);
  g.position.set(0, y, 0.012);
  g.userData.lift = 0;
  g.userData.cabinet = CABB;
  CABB.products.add("电表");
  const row = meterRow(4);
  row.scale.setScalar(0.92);
  g.add(row);
  if (!r) g.userData.label = tag(g, `电表 1#～8# · 屋面外机 <b data-screen="roofkw"></b>`, [0, 0.2, 0.12]);
});
// 控制柜 → 屋面外机通讯线：柜底出线，贴屋面走前排外机前面，再绕到后排外机前面
pipe(world, [[11.6, ROOF + 0.35, 1.6], [11.6, ROOF + 0.03, 1.6], [11.6, ROOF + 0.03, 0.75], [2.75, ROOF + 0.03, 0.75], [2.75, ROOF + 0.03, -1.55], [8.4, ROOF + 0.03, -1.55]], 0.014, CABLE);
// 每台外机一根分支，从电控舱下沿进去
for (const [z0, z1] of [[0.75, 0.57], [-1.55, -1.73]]) for (const cx of ODX) pipe(world, [[cx, ROOF + 0.03, z0], [cx, ROOF + 0.03, z1], [cx, ROOF + 0.3, z1]], 0.01, CABLE);
// E51 掌上医生（方案 2，维修人员带到屋面，放在 2 号外机前）
{
  const g = piece("E51");
  g.position.set(5.2, ROOF + 0.01, 1.1);
  const d = X.product("E51", 2.5);
  d.rotation.y = 0.15;
  g.add(d);
  g.userData.tag = tag(g, `E51 掌上医生 <b data-screen="e51"></b>`, [0, 0.4, 0]);
  focusable(g, { dir: [0.2, 0.8, 0.8], dist: 1.1, tag: g.userData.tag });
}
FAULTY.tagObj.element.innerHTML = `2 号 <b data-screen="odu"></b>`;

// ---------- 动画（照 01，只留 B 楼的：天花机送风、外机风扇、外机舱门） ----------
onFrame((dt, r, st) => {
  AIRS.forEach((air) => air(dt, true));
  ODUS.forEach((o) => {
    const bad = st.mode === 2 && st.fault && o === FAULTY;
    o.v = ease(o.v, bad ? 0 : 10, dt, 1.2);
    o.rotor.rotation.y += o.v * dt;
    o.t = ease(o.t, (st.mode === 2 ? o.open && o === FAULTY : o.open) ? 1 : 0, dt, 0.25);
    o.lid.rotation.y = -o.t * 1.9;
  });
  FAULTY.tagObj.element.classList.toggle("tag-alarm", st.mode === 2 && st.fault);
});
ODUS.forEach((o) => X.running(o.g, (r, st) => !(st.mode === 2 && st.fault && o === FAULTY)));
// 右侧「B 楼 · 智能传感」面板（01 进 B 楼时显示的那块），原样
// 人在传感器演示播到第 k 步（0～4）：方案库开着、在人在传感器这一边时，讲解条下面对应的小步骤亮起来（原本状态 = 0～1，推荐产品 = 2～4）
// 门磁演示同样：原本状态 = 0～1，推荐产品 = 2～4
const subOf = (k) => (LIB.stage === 1 ? k : LIB.stage === 3 ? k - 2 : -1);
const SENS = mountSensorDemo(X, { FLOORS, MEET3, PIR3, DOOR3, PIRS,
  onPirStep: (k) => { if (LIB.open && LIB.way !== "win" && subOf(k) >= 0) window.__lib?.setSub(subOf(k), true); },
  onWinStep: (k) => { if (LIB.open && LIB.way === "win" && subOf(k) >= 0) window.__lib?.setSub(subOf(k), true); },
});

// ---------- 方案库播放条（11 号自己的 plan-library.js）----------
// 镜头：home 整栋 B 楼；room 3F 会议室；pir 会议室吊顶人在传感器；win 2F 东墙窗户（门窗磁）；winNear 贴近门窗磁
const LIB_CAM = {
  home: () => X.flyTo(VIEW.pos, VIEW.target),
  room: () => SENS.fly("room"),
  pir: () => SENS.fly("pir"),
  win: () => SENS.fly("win"),
  winNear: () => SENS.fly("winNear"),
};
// 点进度条上的块才播（同第 1、2 条），11-12 用户定的分法（人在传感器演示的五步）：
//   原本状态 = ① 有人开会 ② 散会离开（没有人在传感器，人走了天花机还开着）；推荐产品 = ③ 安装人在传感器 ④ 判定无人 ⑤ 自动关机
// 11-12 用户：门窗磁也一样分——原本状态 = 人在传感器 ①② + 门窗磁 ①（没有门磁）；推荐产品 = 人在传感器 ③④⑤ + 门窗磁 ②③④（安装、开窗报警、关窗解除）
let libRun = 0;
// sub：点讲解条下面第几个小步骤（11-18 用户：人在传感器演示的步骤放在下面）——从那一步开始播；不传就从这一块第一步播
async function libPlay(L, sub = 0) {
  libRun++;
  const st = L.stage;
  SENS.stop();
  const win = L.way === "win"; // 讲解条右上角切到「门磁」（11-13 用户）
  // 门磁（11-18 用户也分步骤）：原本状态 = ① 有人开窗 ② 冷气外跑；推荐产品 = ③ 安装门磁 ④ 开窗报警 ⑤ 关窗解除
  if (st === 1) await (win ? SENS.playWin(Math.min(1, sub), 1) : SENS.playPir(Math.min(1, sub), 1));
  if (st === 3) await (win ? SENS.playWin(2 + Math.min(2, sub), 4) : SENS.playPir(2 + Math.min(2, sub), 4));
}
// 换块：停掉正在播的；原本状态里没有人在传感器，别的块都装着
// ---------- 配套数量：填几间会议室，就有几间由虚变实（11-12 用户：「一层两个会议室，根据会议室数量增加，由虚变实」）----------
// 8 间按 1F 东、1F 西、2F 东、2F 西……的顺序排，前 n 间实、后面的半透明（虚）；每间头顶一块「会议室 n」牌。
// 实 / 虚之间 0.6 秒渐变；会议室数超过 8 间时 8 间全实（清单照填的数算）。不在配套数量这一块时 8 间全实、牌子藏起来
const GHOST = 0.1; // 虚的时候的不透明度
// 楼板：B 楼 2F～4F 楼板和屋面板（building() 画的，厚 0.25、横跨整栋楼的那几块）
const SLABS = [];
BG.traverse((o) => { const p = o.geometry?.parameters; if (o.isMesh && p && Math.abs(p.height - 0.25) < 0.01 && p.width > 11) SLABS.push(o); });
// 会议室吊顶（白色半透明薄板，厚 0.02）：每间 parts 里找
const CEILS = [];
MROOMS.forEach((r) => r.parts.forEach((o) => { const p = o.geometry?.parameters; if (o.isMesh && p && Math.abs(p.height - 0.02) < 0.005 && p.width > 4) CEILS.push(o); }));
const PIR_BIG = 3.6; // 配套数量里人在传感器放大显示（强化；11-18 用户再强化：2.5 → 3.6）
MROOMS.forEach((r, k) => {
  r.mats = [];
  r.home = r.pir.g.position.clone(); // 人在传感器的安装位置（吊顶上）
  for (const o of r.parts) o.traverse((m) => {
    if (!m.isMesh) return;
    for (let p = m; p; p = p.parent) if (p === r.pir.g) return; // 人在传感器不跟着虚实换材质，它单独藏 / 出场
    const orig = m.material, ghost = orig.clone();
    Object.assign(ghost, { transparent: true, depthWrite: false });
    r.mats.push({ m, orig, ghost, o0: orig.transparent ? orig.opacity : 1 });
  });
  r.k = r.goal = 1;
  r.label = label(world, `会议室 ${k + 1}`, r.at, "tag tag-main lib-room demo-hidden");
  // 实的会议室地面铺一层浅蓝（远看也分得清哪几间算进去了），只在配套数量里出现，跟着虚实渐变
  const [x0, x1, z1] = k % 2 ? [3.25, 8.55, 0.11] : [8.65, 13.6, -0.24], y = r.at[1] - 3.35;
  r.floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 + 3), new THREE.MeshBasicMaterial({ color: "#5b9be0", transparent: true, opacity: 0, depthWrite: false }));
  r.floor.rotation.x = -Math.PI / 2;
  r.floor.position.set((x0 + x1) / 2, y + 0.012, (z1 - 3) / 2);
  r.floor.visible = false;
  world.add(r.floor);
});
onFrame((dt) => {
  for (const r of MROOMS) {
    if (r.k === r.goal && r.done) continue;
    r.k = r.goal > r.k ? Math.min(r.goal, r.k + dt / 0.6) : Math.max(r.goal, r.k - dt / 0.6);
    r.done = r.k === r.goal;
    const solid = r.k >= 1;
    for (const x of r.mats) {
      x.m.material = solid ? x.orig : x.ghost;
      if (!solid) x.ghost.opacity = GHOST + (x.o0 - GHOST) * r.k;
    }
    r.pir.t?.element.classList.toggle("lib-ghost", r.k < 0.5); // 虚的那间不出「人在传感器」标签
    r.floor.material.opacity = 0.35 * r.k;
    r.label.element.classList.toggle("off", r.goal < 1);
  }
  // 人在传感器入场（11-12 用户：「会议室数量增加，每间配套一个人在传感器，入场动画，放大缩小到安装位置」）：
  //   在会议室中间半空出现、放大到约 8 倍（整栋楼的远景也看得见）→ 一边缩小一边飞到吊顶安装位置 → 到位闪一圈蓝光
  for (const r of MROOMS) {
    const f = r.fly;
    if (!f) {
      // 配套数量里、实的会议室：人在传感器保持放大，脚下蓝光圈一呼一吸（SENS.setFit 每次改台数会把大小重置成 1，这里每帧补回来）
      if (roomsShown && r.goal === 1) {
        r.pir.g.visible = true;
        r.pir.g.scale.setScalar(PIR_BIG);
        const b = 0.5 + 0.5 * Math.sin(performance.now() / 260);
        r.ring.visible = true;
        r.ring.scale.setScalar(PIR_BIG * (1.4 + 1.2 * b));
        r.ring.material.opacity = 0.5 + 0.45 * (1 - b);
        r.cone.visible = true; // 探测范围：从传感器往下的半透明光锥
        r.cone.material.opacity = 0.22 + 0.2 * b;
      }
      continue;
    }
    f.t += dt;
    const g = r.pir.g, T0 = 0.35, T1 = 1.0; // 放大 0.35 秒，缩回去 1.0 秒
    if (f.t < 0) { g.visible = false; continue; } // 排队等前面那间先出场
    g.visible = true;
    if (f.t < T0) {
      const k = f.t / T0, e = 1 - (1 - k) * (1 - k);
      g.position.copy(f.from);
      g.scale.setScalar(0.2 + 7.8 * e);
    } else if (f.t < T0 + T1) {
      const k = (f.t - T0) / T1, e = k * k * (3 - 2 * k);
      g.position.lerpVectors(f.from, r.home, e);
      g.scale.setScalar(8 + (PIR_BIG - 8) * e);
    } else {
      g.position.copy(r.home);
      g.scale.setScalar(PIR_BIG);
      r.ring.visible = true;
      const k = (f.t - T0 - T1) / 0.6; // 到位后蓝光圈扩散一下
      r.ring.scale.setScalar(PIR_BIG * (1 + 2.5 * k));
      r.ring.material.opacity = 0.9 * (1 - k);
      if (k >= 1) (r.ring.visible = false), (r.fly = null);
    }
  }
});
// 每间一个到位时的蓝光圈（贴在吊顶下面），和一道往下照到地面的探测光锥（11-18 用户：强化人在传感器效果）
const RING_GEO = new THREE.RingGeometry(0.09, 0.13, 40);
const CONE_GEO = new THREE.ConeGeometry(1.5, 2.4, 40, 1, true);
MROOMS.forEach((r) => {
  r.cone = new THREE.Mesh(CONE_GEO, new THREE.MeshBasicMaterial({ color: "#1f7ae0", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  r.cone.position.copy(r.home).add(new THREE.Vector3(0, -1.22, 0)); // 锥尖在传感器，底面到地
  r.cone.visible = false;
  world.add(r.cone);
  r.ring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: "#3fa0ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  r.ring.rotation.x = Math.PI / 2;
  r.ring.position.copy(r.home).add(new THREE.Vector3(0, -0.02, 0));
  r.ring.visible = false;
  world.add(r.ring);
});
// 出场：从会议室中间、离地 1.4 米处开始；delay 秒后才出现（一次加好几间时一间接一间）
const pirIn = (r, delay = 0) => (r.fly = { t: -delay, from: new THREE.Vector3(r.at[0], r.at[1] - 3.35 + 1.4, r.at[2] + 0.4) });
const pirAway = (r) => { r.fly = null; r.ring.visible = false; r.pir.g.position.copy(r.home); r.pir.g.scale.setScalar(1); };
let roomsShown = false;
function setRooms(n, show) {
  const enter = show && !roomsShown; // 刚进配套数量：已有的几间也挨个出场一次
  roomsShown = show;
  let q = 0;
  MROOMS.forEach((r, k) => {
    const goal = !show || k < n ? 1 : 0;
    if (show && goal && (enter || r.goal < 1)) pirIn(r, 0.25 * q++); // 新变实的会议室：人在传感器入场
    r.cone.visible = false; // 光锥每帧在实的会议室里再打开
    if (show && !goal) (pirAway(r), (r.pir.g.visible = false)); // 虚的会议室：还没装，不显示
    if (!show) pirAway(r); // 别的块：装没装由 SENS.setFit 管
    if (goal !== r.goal) (r.goal = goal), (r.done = false);
    r.label.element.classList.toggle("demo-hidden", !show);
    r.label.element.classList.toggle("off", goal < 1);
    r.floor.visible = show;
    r.pir.t?.element.classList.toggle("lib-pir-hi", show); // 人在传感器标签：配套数量里一直显示、品牌蓝
    r.pir.t?.element.classList.toggle("tag-product", !show); // 框架按 tag-product 拉远就藏（12 米），配套数量里去掉这个类，远看整栋楼也显示
  });
  for (const o of [...SLABS, ...CEILS]) o.visible = !show;
  for (const o of OUT_DESKS) o.visible = !show; // 会议室外面的桌子：配套数量里藏掉
}
function libScene(L) {
  libRun++;
  SENS.stop();
  SENS.setFit(!(L.open && L.stage === 1));
  SENS.setWinFit(!(L.open && L.stage === 1)); // 原本状态没有门窗磁
  const six = L.open && L.stage === 6 && L.way !== "win"; // 门磁的配套数量不摆会议室
  if (six) SENS.empty(); // 配套数量看整栋楼：会议室里的人先藏起来，免得站在虚的会议室里
  setRooms(L.qty?.rooms ?? 8, six);
}
const LIBUI = mountLibrary({ PLANS: { 3: plan3 }, fly: (k) => LIB_CAM[k]?.(), onChange: libScene, onPlay: libPlay });
// 01 的框架换方案时会重画底部产品卡：方案库开着时换回播放条的卡片
X.onPanel(() => LIB.open && LIBUI.renderKit());
// 底部产品小卡：点人体存在传感器 → 会议室吊顶；点门磁 → 窗户（点右上角 ↗ 还是去产品页）
X.$("[data-kit]").addEventListener("click", (e) => {
  if (!LIB.open || e.target.closest("a")) return;
  const card = e.target.closest(".pcard[data-product]");
  if (card?.dataset.product === "人体存在传感器") LIB_CAM.pir();
  if (card?.dataset.product === "门磁") LIB_CAM.winNear();
});
window.__b01 = { X, SENS, LIB, MROOMS }; // 调试用
X.start();
LIBUI.open(3);
