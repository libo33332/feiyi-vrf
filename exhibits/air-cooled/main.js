// 展品 02：风冷模块类小机房。剖开的一栋小楼：B1 水泵房、1F～3F 各一间客房、屋面两台风冷模块（就是冷水主机）。
// 供水（7 ℃）蓝色，回水橙色。切换方案时，该方案用到的飞奕控制器装到各自位置，读数按 model.mjs 实时计算。
import { THREE, COLORS, mat, createStage, box, block, cyl, ball, pipe, flange, flow, loadModel, fit, label, canvasTexture } from "../../src/scene-kit.js";
import * as M from "./model.mjs";
import { narrowModule, wideModule } from "../../src/products.js";
import { PRODUCTS } from "../../src/product-models.js";

const host = document.querySelector(".stage");
const { renderer, labels, scene, camera, controls } = createStage(host);
camera.position.set(24, 18.5, 30);
controls.target.set(-0.6, 8.2, 0);
controls.update();

// ---------- 尺寸（米） ----------
const X0 = -6, X1 = 6, Z0 = -3, Z1 = 3;
const SHAFT_X = 3.6; // 管井：x 3.6～6，竖管穿过各层
const SLAB = 0.25;
const FLOORS = [4.25, 7.55, 10.85]; // 1F～3F 楼面
const ROOF = 14.15;
const GRADE = 3.8; // 室外地坪
const R_MAIN = 0.09;
const R_BR = 0.05;
const RISER_S = [4.3, -2.8]; // 供水立管
const RISER_R = [4.3, -1.9]; // 回水立管（各层回水下到 B1）
const RISER_P = [5.3, -2.4]; // 泵出口立管（送回屋面主机）
const FCU_PORT_X = 3.0; // 风机盘管接管端（+x 端）
const FCU_Z = -2.65; // 机身中心
const PIPE_DY = 2.68; // 吊顶里的支管高度（距本层楼面）
const CEIL_DY = 2.55; // 吊顶高度
const RET_Z = -2.5; // 回水接口
const RISER_D = [4.85, -2.2]; // 冷凝水排水立管

const world = new THREE.Group();
scene.add(world);
const pieces = {}; // 飞奕产品：方案切换时装上 / 拿走
const piece = (name, parent = world) => {
  if (!pieces[name]) pieces[name] = [];
  const group = new THREE.Group();
  parent.add(group);
  pieces[name].push(group);
  return group;
};

const M_WALL = mat(COLORS.wall, { rough: 0.95 });
const M_CONC = mat(COLORS.concrete, { rough: 0.95 });
const M_SLAB = mat(COLORS.slab, { rough: 0.9 });
const M_WHITE = mat(COLORS.white, { rough: 0.55 });
const M_PANEL = mat(COLORS.panel, { rough: 0.6 });
const M_STEEL = mat(COLORS.steel, { rough: 0.45, metal: 0.4 });
const M_DARK = mat(COLORS.dark, { rough: 0.6 });
const M_SUP = COLORS.supply;
const M_RET = COLORS.ret;

// ---------- 底座、土层、楼体 ----------
block(world, [-9.6, -0.55, -5.8], [7.4, -0.1, 3.8], mat("#e2dfd8", { rough: 0.9 }));
block(world, [-9.6, -0.1, -5.8], [-6.2, GRADE, 3.0], mat(COLORS.soil, { rough: 1 }));
block(world, [-6.2, -0.1, -5.8], [6.0, GRADE, -3.2], mat(COLORS.soil, { rough: 1 }));
block(world, [-9.6, GRADE, -5.8], [-6.2, GRADE + 0.06, 3.0], mat("#c7d1b4", { rough: 1 }));
block(world, [-6.2, GRADE, -5.8], [6.0, GRADE + 0.06, -3.2], mat("#c7d1b4", { rough: 1 }));
block(world, [-6.2, -0.1, -3.2], [X1, 0, Z1], M_SLAB); // B1 地面
// 外墙：地下部分混凝土色，地上白墙
block(world, [-6.2, 0, -3.2], [X1, GRADE, -3.0], M_CONC);
block(world, [-6.2, 0, -3.0], [-6.0, GRADE, Z1], M_CONC);
block(world, [-6.2, GRADE, -3.2], [X1, ROOF + 0.9, -3.0], M_WALL);
block(world, [-6.2, GRADE, -3.0], [-6.0, ROOF + 0.9, Z1], M_WALL);
// 楼板
for (const top of [...FLOORS, ROOF]) block(world, [X0, top - SLAB, Z0], [SHAFT_X, top, Z1], M_SLAB);
block(world, [SHAFT_X, ROOF - SLAB, 0], [X1, ROOF, Z1], M_SLAB);
// 屋面女儿墙（前、右两边做成矮栏杆，好往里看）
for (const x of [-5.6, -3, -0.4, 2.2, 4.8]) cyl(world, 0.03, 0.9, [x, ROOF + 0.45, Z1 - 0.1], M_STEEL, { segments: 8 });
block(world, [X0, ROOF + 0.86, Z1 - 0.14], [X1, ROOF + 0.92, Z1 - 0.06], M_STEEL);
// 楼层牌
[["B1 · 水泵房", 0], ["1F · 客房", FLOORS[0]], ["2F · 客房", FLOORS[1]], ["3F · 客房", FLOORS[2]], ["屋面 · 主机", ROOF]].forEach(([text, y]) => label(world, text, [X0 - 0.2, y + 0.35, Z1 + 0.1], "tag tag-floor"));
label(world, "室外地坪", [-8, GRADE + 0.2, 1.5], "tag tag-dim");

// ---------- 客房 ----------
const FCU_LED = [];
const AIR = [];
const FCU_GROUPS = [];
const PUMP_GROUPS = [];
// 送风气流：从吊顶条形风口吹出的一束流线，先贴着吊顶往前推、再弯下来散开；沿线有亮段往前流动
const airTime = { value: 0 };
const airMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: airTime, uOn: { value: 0 }, uPhase: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime; uniform float uOn; uniform float uPhase; varying vec2 vUv;
      void main(){
        float u = vUv.x;
        float head = fract(u * 1.6 - uTime * 0.55 + uPhase);
        float streak = smoothstep(0.0, 0.55, head) * (1.0 - smoothstep(0.55, 0.62, head));
        // 出风口处最浓，往前一路渐隐到全透明
        float ends = smoothstep(0.0, 0.04, u) * pow(1.0 - u, 1.6);
        float a = uOn * ends * (0.18 + 0.8 * streak);
        gl_FragColor = vec4(mix(vec3(0.30, 0.58, 0.93), vec3(0.78, 0.9, 1.0), streak * 0.6), a);
      }`,
  });
function airFlow([x, y, z]) {
  const lines = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const s = i / (count - 1) - 0.5; // 沿风口长度的位置
    const spread = 0.25 + Math.random() * 0.15;
    const drop = 1.3 + Math.random() * 0.4;
    const start = new THREE.Vector3(x + s * 0.9, y, z);
    const curve = new THREE.CatmullRomCurve3([
      start,
      new THREE.Vector3(x + s * 0.92, y - drop * 0.35, z + 0.04),
      new THREE.Vector3(x + s * 1.0, y - drop * 0.72, z + 0.35 + spread * 0.5),
      new THREE.Vector3(x + s * 1.15, y - drop, z + 1.0 + spread * 1.6),
    ]);
    const material = airMaterial();
    material.uniforms.uPhase.value = Math.random();
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 6, false), material);
    world.add(mesh);
    lines.push(material);
  }
  let level = 0;
  const step = (dt, on) => {
    level += ((on ? 1 : 0) - level) * (1 - Math.exp(-dt / 0.5));
    for (const material of lines) material.uniforms.uOn.value = level;
  };
  return { step };
}
const SCREENS = {};
const fabric = mat(COLORS.fabric, { rough: 1 });
const wood = mat(COLORS.wood, { rough: 0.8 });
FLOORS.forEach((y, index) => {
  // 床、床头板、枕头、床头柜、台灯
  block(world, [-3.2, y, -3.0], [-1.6, y + 0.3, -0.9], wood);
  block(world, [-3.15, y + 0.3, -2.95], [-1.65, y + 0.52, -0.95], mat("#fbfbf9", { rough: 1 }));
  block(world, [-3.25, y, -3.0], [-1.55, y + 1.05, -2.92], wood);
  for (const x of [-2.8, -2.0]) box(world, [0.6, 0.1, 0.32], [x, y + 0.58, -2.65], fabric);
  block(world, [-3.2, y + 0.52, -1.6], [-1.6, y + 0.55, -0.92], mat("#d9dde2", { rough: 1 }));
  block(world, [-1.45, y, -3.0], [-0.95, y + 0.55, -2.55], wood);
  cyl(world, 0.08, 0.22, [-1.2, y + 0.66, -2.8], mat("#f2e6cf", { rough: 0.7 }));
  // 沙发、茶几、地毯
  block(world, [-5.95, y, -1.6], [-5.25, y + 0.42, 0.6], fabric);
  block(world, [-5.98, y, -1.6], [-5.8, y + 0.85, 0.6], fabric);
  block(world, [-4.9, y, -0.9], [-4.1, y + 0.4, -0.1], wood);
  block(world, [-5.2, y, -1.4], [-3.6, y + 0.01, 0.4], mat("#e3ddd2", { rough: 1 }), { cast: false });
  // 风机盘管（卧式暗装）：吊杆挂在上层楼板下，藏在吊顶里；下方接送风静压箱和条形风口，旁边是回风口
  const top = y + 3.05 - 0.08; // 上层楼板底再留 8 cm
  const fcu = new THREE.Group();
  fcu.position.set(2.45, top - 0.3, FCU_Z);
  world.add(fcu);
  FCU_GROUPS.push(fcu);
  box(fcu, [1.1, 0.28, 0.6], [0, 0.14, 0], M_WHITE);
  box(fcu, [0.9, 0.04, 0.5], [0, -0.02, 0], mat("#d5d8d8"), { cast: false }); // 接水盘
  for (const x of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) cyl(fcu, 0.01, 0.08 + 0.28, [x, 0.14 + 0.04, z], M_STEEL, { segments: 6 }); // 吊杆
  // 送风静压箱 + 吊顶条形送风口
  block(world, [1.95, y + CEIL_DY, -2.35], [2.95, top - 0.3 + 0.2, -1.95], M_WHITE);
  block(world, [1.95, y + CEIL_DY - 0.015, -2.32], [2.95, y + CEIL_DY, -1.98], M_DARK, { cast: false });
  // 回风口
  block(world, [1.95, y + CEIL_DY - 0.015, -2.95], [2.95, y + CEIL_DY, -2.6], mat("#c8ccce"), { cast: false });
  // 局部吊顶（半透明，便于看到里面的风机盘管和管子）
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 1.4), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, roughness: 0.9, depthWrite: false }));
  ceiling.position.set(2.6, y + CEIL_DY - 0.03, -2.3);
  world.add(ceiling);
  const led = ball(fcu, 0.02, [0.5, 0.06, 0.301], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 0 }).clone());
  FCU_LED.push(led);
  // 送风：从吊顶风口往下的一片淡蓝色冷风
  AIR.push(airFlow([2.45, y + CEIL_DY - 0.02, -2.15]));
  // 冷凝水管：接水盘 → 带坡度引到管井排水立管
  pipe(world, [[2.95, top - 0.32, -2.4], [3.15, y + 2.5, -2.4], [3.15, y + 2.5, RISER_D[1]], [RISER_D[0], y + 2.46, RISER_D[1]]], 0.025, "#c9ced2");
  // 温控器底座（墙上接线盒），F18G 装在它前面
  block(world, [1.42, y + 1.35, -3.0], [1.58, y + 1.51, -2.99], M_PANEL);
  const tstat = piece("F18G");
  tstat.position.set(1.5, y + 1.43, -2.99);
  tstat.userData.label = label(tstat, `F18G <b data-screen="room${index}">26 ℃</b>`, [0, 0.22, 0.05], "tag tag-product");
  SCREENS[`room${index}`] = tstat.userData.label.element.querySelector("b");
  loadModel("../../models/thermostat.glb").then((model) => {
    const holder = fit(model, 0.2, { center: "middle" });
    // 模型最薄的方向是 x：转到 z，面板朝向房间（+z）
    holder.rotation.y = Math.PI / 2;
    tstat.add(holder);
  });
});
// 代表房间（2F）床头柜上的 4G 温湿度计
{
  const g = piece("4G");
  g.position.set(-1.2, FLOORS[1] + 0.55, -2.68);
  cyl(g, 0.07, 0.05, [0, 0.025, 0], M_WHITE);
  cyl(g, 0.045, 0.01, [0, 0.055, 0], M_DARK);
  cyl(g, 0.008, 0.14, [0.05, 0.12, 0], M_DARK, { segments: 8 });
  g.userData.tag = label(g, "4G 温湿度", [0, 0.3, 0], "tag tag-product");
}

// ---------- 屋面：两台风冷模块（冷水主机） ----------
const MOD_L = 2.2, MOD_W = 1.1, MOD_H = 2.0;
const MOD_BASE = ROOF + 0.16;
const MODS = [-4.3, -1.3];
const MOD_FRONT = -1.6 + MOD_W / 2; // 前面（+z）
const PORT_DX = 0.75;
const Y_SUP_HDR = MOD_BASE + 0.62;
const Y_RET_HDR = MOD_BASE + 0.3;
const HDR_Z = -0.45;
const FANS = [];
const meshTexture = canvasTexture(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "#e9ebec";
  g.lineWidth = 3;
  for (let i = 0; i <= w; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
  }
});
meshTexture.wrapS = meshTexture.wrapT = THREE.RepeatWrapping;
const finTexture = canvasTexture(256, 64, (g, w, h) => {
  g.fillStyle = "#4a5157";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#6f777d";
  g.lineWidth = 1.5;
  for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
});
finTexture.wrapS = finTexture.wrapT = THREE.RepeatWrapping;
const warnTexture = canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = "#e7e8e6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#f2c230"; g.strokeStyle = "#222"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(w / 2, 34); g.lineTo(w / 2 + 26, 80); g.lineTo(w / 2 - 26, 80); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#222"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.fillText("!", w / 2, 74);
});
const guardTexture = canvasTexture(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "#cfd3d5"; g.lineWidth = 3;
  for (let r = 20; r < 128; r += 18) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos((a * Math.PI) / 4) * 126, 128 + Math.sin((a * Math.PI) / 4) * 126); g.stroke(); }
});

function airCooledModule(cx, cz, index) {
  const g = new THREE.Group();
  g.position.set(cx, MOD_BASE, cz);
  world.add(g);
  const L = MOD_L, W = MOD_W, H = MOD_H, mid = H * 0.47;
  // 下半截：实心钣金面板（每个长面两块，中间立筋）
  box(g, [L - 0.08, mid, W - 0.08], [0, mid / 2, 0], M_PANEL);
  for (const z of [-W / 2 + 0.035, W / 2 - 0.035]) {
    for (const x of [-L / 4, L / 4]) box(g, [L / 2 - 0.12, mid - 0.12, 0.01], [x, mid / 2, z + Math.sign(z) * 0.01], mat("#e2e4e2", { rough: 0.5 }), { cast: false });
    box(g, [0.05, mid, 0.02], [0, mid / 2, z + Math.sign(z) * 0.015], M_WHITE);
  }
  // 上半截：V 形冷凝盘管（深色翅片）罩着网罩
  const coilH = H - mid - 0.1;
  for (const s of [-1, 1]) {
    const fins = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.16, coilH * 1.04), new THREE.MeshStandardMaterial({ map: finTexture.clone(), roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }));
    fins.material.map.repeat.set(6, 1);
    fins.material.map.needsUpdate = true;
    fins.position.set(0, mid + coilH / 2, s * (W / 2 - 0.2));
    fins.rotation.x = s * 0.28;
    g.add(fins);
    for (const x of [-L / 4, L / 4]) {
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(L / 2 - 0.1, coilH - 0.04), new THREE.MeshStandardMaterial({ map: meshTexture, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6 }));
      grille.position.set(x, mid + coilH / 2, s * (W / 2 - 0.02));
      g.add(grille);
    }
    box(g, [0.05, coilH, 0.04], [0, mid + coilH / 2, s * (W / 2 - 0.02)], M_WHITE);
  }
  // 框架：四角立柱、上下横梁
  for (const x of [-L / 2 + 0.03, L / 2 - 0.03]) for (const z of [-W / 2 + 0.03, W / 2 - 0.03]) box(g, [0.06, H, 0.06], [x, H / 2, z], M_WHITE);
  for (const y of [mid, H - 0.05]) for (const z of [-W / 2 + 0.03, W / 2 - 0.03]) box(g, [L, 0.06, 0.06], [0, y, z], M_WHITE);
  box(g, [L, 0.06, W], [0, H - 0.03, 0], M_WHITE);
  box(g, [L, 0.06, W], [0, 0.03, 0], M_WHITE);
  // 端面：上部电控箱（带警示牌），下部面板
  const endX = L / 2;
  box(g, [0.02, coilH, W - 0.08], [endX - 0.01, mid + coilH / 2, 0], M_PANEL);
  box(g, [0.22, 0.6, 0.5], [endX + 0.11, mid + coilH * 0.55, 0.18], M_WHITE);
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: warnTexture }));
  warn.position.set(endX + 0.222, mid + coilH * 0.6, 0.18);
  warn.rotation.y = Math.PI / 2;
  g.add(warn);
  // 顶部两台风机：圆筒导风罩、防护网、叶片
  for (const fx of [-L / 4, L / 4]) {
    cyl(g, 0.44, 0.4, [fx, H + 0.2, 0], M_WHITE, { segments: 48, open: true });
    cyl(g, 0.44, 0.02, [fx, H + 0.01, 0], M_DARK, { segments: 48 });
    const guard = new THREE.Mesh(new THREE.CircleGeometry(0.44, 48), new THREE.MeshStandardMaterial({ map: guardTexture, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    guard.rotation.x = -Math.PI / 2;
    guard.position.set(fx, H + 0.4, 0);
    g.add(guard);
    const rotor = new THREE.Group();
    rotor.position.set(fx, H + 0.22, 0);
    g.add(rotor);
    cyl(rotor, 0.06, 0.08, [0, 0, 0], M_DARK);
    for (let b = 0; b < 3; b++) {
      const blade = box(rotor, [0.36, 0.012, 0.11], [0, 0, 0], mat("#5c6369", { rough: 0.5 }));
      blade.geometry.translate(0.21, 0, 0);
      blade.rotation.set(0.25, (b * Math.PI * 2) / 3, 0);
    }
    FANS.push({ rotor, module: index, speed: 0 });
  }
  // 底座槽钢
  for (const z of [-0.35, 0.35]) block(world, [cx - L / 2 + 0.05, ROOF, cz + z - 0.06], [cx + L / 2 - 0.05, MOD_BASE, cz + z + 0.06], M_STEEL);
  // 接管：前面下部两根短管，供水在上
  for (const [y, color] of [[0.62, M_SUP], [0.3, M_RET]]) {
    cyl(g, R_MAIN, 0.12, [PORT_DX, y, W / 2 + 0.06], mat(color, { rough: 0.4 }), { axis: "z", segments: 20 });
    flange(g, [PORT_DX, y, W / 2 + 0.12], "z", R_MAIN, color);
  }
  g.userData.tag = label(g, `${index + 1}# 主机`, [0, H + 0.7, 0], "tag tag-main");
  return g;
}
const MOD_GROUPS = MODS.map((x, index) => airCooledModule(x, -1.6, index));


// ---------- 水管 ----------
// 供水：主机出口 → 屋面集管 → 管井 → 立管往下，3F、2F 三通接风机盘管，到 1F 拐进去
const portX = MODS.map((x) => x + PORT_DX);
const portZ = MOD_FRONT + 0.18;
const hdr = (y) => [[portX[0], y, portZ], [portX[0], y, HDR_Z]];
pipe(world, [...hdr(Y_SUP_HDR), [RISER_S[0], Y_SUP_HDR, HDR_Z], [RISER_S[0], Y_SUP_HDR, RISER_S[1]], [RISER_S[0], FLOORS[0] + PIPE_DY, RISER_S[1]], [FCU_PORT_X, FLOORS[0] + PIPE_DY, RISER_S[1]]], R_MAIN, M_SUP);
pipe(world, [[portX[1], Y_SUP_HDR, portZ], [portX[1], Y_SUP_HDR, HDR_Z]], R_MAIN, M_SUP);
ball(world, R_MAIN * 1.35, [portX[1], Y_SUP_HDR, HDR_Z], mat(M_SUP, { rough: 0.4 }));
for (const y of FLOORS.slice(1)) {
  pipe(world, [[RISER_S[0], y + PIPE_DY, RISER_S[1]], [FCU_PORT_X, y + PIPE_DY, RISER_S[1]]], R_BR, M_SUP);
  ball(world, R_MAIN * 1.35, [RISER_S[0], y + PIPE_DY, RISER_S[1]], mat(M_SUP, { rough: 0.4 }));
}
// 回水：每间风机盘管 → 电动阀 → 回水立管 → B1
const VALVES = [];
const PUMP_Y = 0.44; // 泵进口（+x 端轴向吸入口）中心高，按 pump.glb 实测
const PUMP_IN_X = 2.15;
const OUT_X = 1.59; // 出水口：泵壳顶部竖直短管
const OUT_TOP = 0.7;
const OUT_DZ = -0.048;
FLOORS.forEach((y, index) => {
  const yr = y + PIPE_DY;
  const top = index === FLOORS.length - 1;
  const branch = [[FCU_PORT_X, yr, RET_Z], [3.75, yr, RET_Z], [3.75, yr, RISER_R[1]], [RISER_R[0], yr, RISER_R[1]]];
  if (top) pipe(world, [...branch, [RISER_R[0], PUMP_Y, RISER_R[1]], [3.0, PUMP_Y, RISER_R[1]], [3.0, PUMP_Y, -0.4], [PUMP_IN_X, PUMP_Y, -0.4]], R_MAIN, M_RET);
  else {
    pipe(world, branch, R_BR, M_RET);
    ball(world, R_MAIN * 1.35, [RISER_R[0], yr, RISER_R[1]], mat(M_RET, { rough: 0.4 }));
  }
  // 阀体（一直都在）：鼓形阀身 + 阀颈 + 安装盘；FQ71 执行器装在上面
  const vz = (RET_Z + RISER_R[1]) / 2;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), mat("#9aa1a6", { rough: 0.35, metal: 0.6 }));
  body.scale.set(1, 1, 1.4);
  body.position.set(3.75, yr, vz);
  world.add(body);
  cyl(world, 0.02, 0.09, [3.75, yr + 0.11, vz], M_STEEL, { segments: 12 });
  cyl(world, 0.05, 0.015, [3.75, yr + 0.16, vz], M_STEEL, { segments: 20 });
  const act = piece("FQ71");
  act.position.set(3.75, yr + 0.168, vz);
  box(act, [0.16, 0.13, 0.16], [0, 0.065, 0], mat("#f2f3f1", { rough: 0.5 }));
  box(act, [0.13, 0.01, 0.13], [0, 0.135, 0], mat("#d74e3b", { rough: 0.5 }));
  const pointer = new THREE.Group();
  pointer.position.set(0, 0.142, 0);
  act.add(pointer);
  box(pointer, [0.012, 0.008, 0.1], [0, 0, 0], M_DARK);
  VALVES.push(pointer);
  if (index === 1) act.userData.tag = label(act, "FQ71 阀门控制器", [0, 0.35, 0], "tag tag-product");
});

// 冷凝水排水立管：3F 一直到 B1 地漏
pipe(world, [[RISER_D[0], FLOORS[2] + 2.46, RISER_D[1]], [RISER_D[0], 0.05, RISER_D[1]]], 0.035, "#c9ced2");
cyl(world, 0.09, 0.02, [RISER_D[0], 0.01, RISER_D[1]], M_DARK, { segments: 20 });
label(world, "冷凝水立管", [RISER_D[0], FLOORS[0] + 1.6, RISER_D[1]], "tag tag-dim");

// ---------- B1：一用一备两台水泵、控制柜 ----------
const PUMPS = [{ z: -1.6, duty: true }, { z: -0.4, duty: false }];
const PUMP_X = 1.4;
for (const p of PUMPS) {
  block(world, [0.4, 0, p.z - 0.4], [2.3, 0.12, p.z + 0.4], M_CONC);
  const g = new THREE.Group();
  g.position.set(PUMP_X, 0.12, p.z);
  world.add(g);
  loadModel("../../models/pump.glb").then((model) => {
    const holder = fit(model, 1.5);
    holder.rotation.y = Math.PI / 2;
    model.traverse((o) => o.isMesh && (o.material = mat("#7d8994", { rough: 0.45, metal: 0.35 })));
    g.add(holder);
  });
  PUMP_GROUPS.push(g);
  g.userData.tag = label(g, p.duty ? "冷冻水泵（用）" : "冷冻水泵（备）", [p.duty ? -0.5 : 0.5, 0.9, 0], "tag tag-dim");
}
// 吸入管：回水立管下来的管子已接到备用泵；用泵从三通取水
pipe(world, [[3.0, PUMP_Y, -1.6], [PUMP_IN_X, PUMP_Y, -1.6]], R_MAIN, M_RET);
ball(world, R_MAIN * 1.35, [3.0, PUMP_Y, -1.6], mat(M_RET, { rough: 0.4 }));
// 出水：两台泵出口向上 → 出水集管 → 泵出口立管 → 屋面回到主机
pipe(world, [[OUT_X, OUT_TOP, -0.4 + OUT_DZ], [OUT_X, 2.4, -0.4 + OUT_DZ], [OUT_X, 2.4, RISER_P[1]], [RISER_P[0], 2.4, RISER_P[1]], [RISER_P[0], Y_RET_HDR, RISER_P[1]], [RISER_P[0], Y_RET_HDR, HDR_Z], [portX[0], Y_RET_HDR, HDR_Z], [portX[0], Y_RET_HDR, portZ]], R_MAIN, M_RET);
pipe(world, [[OUT_X, OUT_TOP, -1.6 + OUT_DZ], [OUT_X, 2.4, -1.6 + OUT_DZ]], R_MAIN, M_RET);
ball(world, R_MAIN * 1.35, [OUT_X, 2.4, -1.6 + OUT_DZ], mat(M_RET, { rough: 0.4 }));
pipe(world, [[portX[1], Y_RET_HDR, HDR_Z], [portX[1], Y_RET_HDR, portZ]], R_MAIN, M_RET);
ball(world, R_MAIN * 1.35, [portX[1], Y_RET_HDR, HDR_Z], mat(M_RET, { rough: 0.4 }));
// 温度传感器：供水、回水主管各一支（在管井里，便于看）
for (const [x, y, z, color] of [[RISER_S[0], FLOORS[1] + 1.2, RISER_S[1], M_SUP], [RISER_R[0], FLOORS[0] - 0.9, RISER_R[1], M_RET]]) {
  const g = piece("TS");
  g.position.set(x, y, z);
  cyl(g, 0.012, 0.18, [0, 0, R_MAIN + 0.09], M_STEEL, { axis: "z", segments: 8 });
  cyl(g, 0.035, 0.06, [0, 0, R_MAIN + 0.2], mat("#f1f1ee"), { axis: "z", segments: 16 });
  void color;
}
pieces.TS[0].userData.tag = label(pieces.TS[0], "温度传感器", [0, 0.2, 0.3], "tag tag-product");

// ---------- 控制柜：飞奕控制器都装在柜里，点柜子开门 / 关门 ----------
// 柜子的局部坐标：宽 x、高 y（底面为 0）、深 z（-d/2 背板，+d/2 柜门）；inside 是背板上的安装板
const CABINETS = [];
// 柜门贴图（照外滩源项目的群控控制柜）：铭牌（橙蓝两道色条）、飞奕标识贴纸、「有电危险」警示
let logoImage = null;
const logoWaiting = [];
{
  const image = new Image();
  image.onload = () => ((logoImage = image), logoWaiting.splice(0).forEach((draw) => draw()));
  image.src = "../../models/feiyi-logo.svg";
}
function doorDecal(plate) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 860;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, canvas.width, canvas.height);
    const round = (x, y, w, h, r) => (g.beginPath(), g.roundRect(x, y, w, h, r));
    g.fillStyle = "#f4f6f8"; round(18, 24, 300, 150, 10); g.fill();
    g.fillStyle = "#e8762b"; g.fillRect(18, 140, 300, 12);
    g.fillStyle = "#1f3f93"; g.fillRect(18, 152, 300, 16);
    g.fillStyle = "#1f3f93"; g.font = 'bold 44px "PingFang SC","Microsoft YaHei",sans-serif'; g.textBaseline = "middle";
    g.fillText(plate[0], 40, 60); g.fillText(plate[1], 40, 108);
    g.fillStyle = "#f4f6f8"; round(18, 200, 280, 170, 26); g.fill();
    if (logoImage) g.drawImage(logoImage, 34, 220, 248, 132);
    const cx = 300, top = 430, side = 290, h = (side * Math.sqrt(3)) / 2;
    const tri = (inset, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(cx, top + inset * 1.6); g.lineTo(cx + side / 2 - inset * 1.4, top + h - inset * 0.8); g.lineTo(cx - side / 2 + inset * 1.4, top + h - inset * 0.8); g.closePath(); g.fill(); };
    tri(0, "#f2d21b"); tri(12, "#1c1c1c"); tri(22, "#f2d21b");
    g.fillStyle = "#d8261c"; g.beginPath();
    [[cx - 6, top + 70], [cx + 22, top + 70], [cx + 8, top + 118], [cx + 24, top + 118], [cx - 4, top + 176], [cx - 2, top + 132], [cx - 16, top + 132]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath(); g.fill();
    g.fillStyle = "#1c1c1c"; g.textAlign = "center";
    g.font = 'bold 40px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillText("有电危险", cx, top + 196);
    g.font = "bold 15px sans-serif"; g.fillText("DANGER! ELECTRIC", cx, top + 226);
    g.textAlign = "start";
    texture.needsUpdate = true;
  };
  draw();
  if (!logoImage) logoWaiting.push(draw);
  return texture;
}
function cabinet(name, { at, rotY = 0, w, h, d, stand = 0, plate = ["机房群控", "系统控制柜"] }) {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.y = rotY;
  world.add(g);
  const shell = mat("#c9cdcf", { rough: 0.5, metal: 0.1 });
  if (stand) {
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-d / 2 + 0.04, d / 2 - 0.04]) box(g, [0.04, stand, 0.04], [x, -stand / 2, z], M_STEEL);
  }
  const body = new THREE.Group();
  g.add(body);
  block(body, [-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + 0.02], shell);
  block(body, [-w / 2, 0, -d / 2], [-w / 2 + 0.02, h, d / 2], shell);
  block(body, [w / 2 - 0.02, 0, -d / 2], [w / 2, h, d / 2], shell);
  block(body, [-w / 2, 0, -d / 2], [w / 2, 0.02, d / 2], shell);
  block(body, [-w / 2 - 0.02, h - 0.02, -d / 2 - 0.02], [w / 2 + 0.02, h + 0.02, d / 2 + 0.03], shell); // 顶盖（带一点檐）
  block(body, [-w / 2 + 0.03, 0.03, -d / 2 + 0.02], [w / 2 - 0.03, h - 0.03, -d / 2 + 0.03], mat("#eef0ee")); // 安装板
  const inside = new THREE.Group();
  inside.position.set(0, 0, -d / 2 + 0.03);
  g.add(inside);
  const pivot = new THREE.Group();
  pivot.position.set(-w / 2, 0, d / 2);
  g.add(pivot);
  block(pivot, [0.002, 0.004, 0], [w - 0.002, h - 0.004, 0.02], mat("#d3d6d8", { rough: 0.5, metal: 0.1 }));
  // 门面贴图：占门宽六成，靠上
  const decalW = w * 0.62;
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(decalW, (decalW * 860) / 512), new THREE.MeshStandardMaterial({ map: doorDecal(plate), transparent: true, roughness: 0.6 }));
  decal.position.set(w * 0.42, h - 0.06 - (decalW * 860) / 512 / 2, 0.0205);
  pivot.add(decal);
  // 门锁把手、下部绿色运行灯和红色按钮
  block(pivot, [w * 0.92, h * 0.45, 0.02], [w * 0.92 + 0.02, h * 0.45 + 0.07, 0.04], mat("#5a6066", { rough: 0.4 }));
  for (const [px, color] of [[w * 0.38, "#9ea4a8"], [w * 0.65, "#9ea4a8"]]) cyl(pivot, 0.03, 0.025, [px, h * 0.13, 0.032], mat(color, { rough: 0.4, metal: 0.3 }), { axis: "z", segments: 20 });
  cyl(pivot, 0.022, 0.02, [w * 0.38, h * 0.13, 0.05], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 1.6 }), { axis: "z", segments: 20 });
  cyl(pivot, 0.021, 0.02, [w * 0.65, h * 0.13, 0.05], mat("#e0372b", { rough: 0.4 }), { axis: "z", segments: 20 });
  const tag = label(g, `${name}<span class="hint-open">点击开门</span>`, [0, h + 0.2, 0], "tag tag-cabinet");
  const record = { name, g, inside, pivot, w, h, d, open: false, t: 0, tag, products: [] };
  g.traverse((o) => o.isMesh && (o.userData.cabinet = record));
  CABINETS.push(record);
  queueMicrotask(() => focusable(g, { dir: [Math.sin(rotY), 0.25, Math.cos(rotY)], dist: Math.max(1.6, h * 1.6), lift: 0, action: () => toggle(record), tag }));
  return record;
}
function toggle(record, open = !record.open) {
  record.open = open;
  record.tag.element.querySelector(".hint-open").textContent = open ? "点击关门" : "点击开门";
}
const cabPiece = (cab, name) => {
  const group = piece(name, cab.inside);
  group.userData.lift = 0.12;
  group.userData.cabinet = cab;
  cab.products.push(name);
  return group;
};

// 屋面控制柜：W01P 水机控制器，Modbus 线接 2# 主机电控箱，4G 上云。五种方案都有它
const ROOF_CAB = cabinet("控制柜", { at: [0.75, ROOF + 0.55, -2.55], w: 0.6, h: 0.75, d: 0.25, stand: 0.55, plate: ["屋面群控", "控制柜"] });
{
  const g = cabPiece(ROOF_CAB, "W01P");
  g.position.set(-0.05, 0.38, 0.02);
  const w01p = PRODUCTS.find((p) => p.id === "W01P").build();
  w01p.scale.setScalar(0.001 * 2.5); // 放大 2.5 倍，柜里看得清
  w01p.position.set(0, -0.11, 0.01);
  g.add(w01p);
  cyl(ROOF_CAB.g, 0.012, 0.3, [0.2, ROOF_CAB.h + 0.17, 0], M_DARK, { segments: 8 }); // 4G 天线
  g.userData.label = label(g, `W01P 水机控制器 <b data-screen="w01">7.0 ℃</b>`, [0, 0.3, 0.2], "tag tag-product");
  SCREENS.w01 = g.userData.label.element.querySelector("b");
}
// Modbus 通讯线：控制柜底 → 屋面 → 2# 主机电控箱
pipe(world, [[0.75, ROOF + 0.55, -2.55], [0.75, ROOF + 0.03, -2.55], [MODS[1] + MOD_L / 2 + 0.25, ROOF + 0.03, -1.42], [MODS[1] + MOD_L / 2 + 0.25, MOD_BASE + 1.2, -1.42]], 0.012, "#2b2f33");

// B1 控制柜：挂在左墙，正面朝 +x。变频器和导轨式控制器装在里面
const CAB = cabinet("控制柜", { at: [X0 + 0.02 + 0.18, 0.7, -0.7], rotY: Math.PI / 2, w: 1.3, h: 1.45, d: 0.36 });
for (const y of [0.42, 0.9]) block(CAB.inside, [-0.2, y, 0], [0.6, y + 0.03, 0.012], M_STEEL); // 导轨
{
  const vfd = cabPiece(CAB, "VFD");
  vfd.position.set(-0.4, 0.3, 0);
  box(vfd, [0.24, 0.48, 0.2], [0, 0.24, 0.1], mat("#2f3439", { rough: 0.6 }));
  box(vfd, [0.13, 0.08, 0.005], [0, 0.36, 0.201], mat("#13181c", { emissive: "#0d3b24", emissiveIntensity: 1 }));
  vfd.userData.label = label(vfd, `变频器 <b data-screen="vfd">50.0 Hz</b>`, [0, 0.62, 0.2], "tag tag-product");
  SCREENS.vfd = vfd.userData.label.element.querySelector("b");
  // 导轨式控制器：按产品照片重建，放大 3 倍展示，便于在柜里看清
  const SCALE = 3;
  const din = (name, x, y, build, text, labelAt = [0, 0.24, 0.16]) => {
    const g = cabPiece(CAB, name);
    g.position.set(x, y, 0);
    const body = build();
    body.scale.setScalar(SCALE);
    g.add(body);
    g.userData.label = label(g, text, labelAt, "tag tag-product");
    return g;
  };
  din("FQ22", -0.12, 0.78, () => narrowModule("FQ22-KZ", { rows: ["运行", "蓝牙", "故障"] }), "FQ22 IO管理单元", [-0.06, 0.4, 0.2]);
  din("FQ23", 0.1, 0.78, () => wideModule("FQ23"), "FQ23 IO管理单元", [0.04, 0.32, 0.2]);
  din("FQ24", 0.37, 0.78, () => wideModule("FQ24"), "FQ24 电机控制器", [0.04, 0.4, 0.2]);
  din("FQ31", -0.06, 0.3, () => narrowModule("FQ31-TX"), "FQ31 万能通讯模块", [-0.04, -0.06, 0.2]);
  din("FQ32", 0.1, 0.3, () => narrowModule("FQ32-TX", { antennas: 2 }), "FQ32 万能通讯模块", [0.1, 0.44, 0.2]);
}
// 电缆：柜底沿墙脚、地面到两台泵
pipe(world, [[X0 + 0.15, 0.7, -0.6], [X0 + 0.15, 0.03, -0.6], [0.8, 0.03, -0.6], [0.8, 0.03, -1.0]], 0.018, "#2b2f33");

// ---------- 交互与状态 ----------
const state = { mode: 1, outdoor: 30, rooms: [true, true, true] };
const install = Object.fromEntries(Object.keys(pieces).map((name) => [name, 1]));
const PRODUCT_OF = { W01P: "W01P", FQ24: "FQ24", F18G: "F18G", "4G温湿度": "4G", FQ71: "FQ71", FQ31: "FQ31", FQ32: "FQ32", FQ22: "FQ22", FQ23: "FQ23", 变频器: "VFD", 温度传感器: "TS" };
const productsOf = (mode) => new Set(M.MODES[mode - 1].products.map((name) => PRODUCT_OF[name]));
const valveOpen = VALVES.map(() => 1);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function syncPanel() {
  const mode = M.MODES[state.mode - 1];
  $$(".mode").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.mode) === state.mode)));
  $("[data-rule]").textContent = mode.rule;
  $("[data-kit]").innerHTML = mode.products.map((name) => `<span class="chip">${name}</span>`).join("");
  state.rooms.forEach((on, index) => {
    const b = $(`[data-room="${index}"]`);
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("b").textContent = on ? "空调开" : "空调关";
  });
}
$("[data-modes]").innerHTML = M.MODES.map((m) => `<button type="button" class="mode" data-mode="${m.id}"><span>${String(m.id).padStart(2, "0")}</span>${m.name}</button>`).join("");
$("[data-rooms]").innerHTML = ["1F", "2F", "3F"].map((f, i) => `<button type="button" class="room" data-room="${i}">${f} 客房 <b>空调开</b></button>`).join("");
function setMode(mode) {
  const before = productsOf(state.mode);
  const after = productsOf(mode);
  state.mode = mode;
  for (const cab of CABINETS) if (cab.products.some((name) => before.has(name) !== after.has(name))) toggle(cab, true);
  syncPanel();
}
$$(".mode").forEach((b) => b.addEventListener("click", () => setMode(Number(b.dataset.mode))));
// 点柜子开 / 关门（拖拽旋转不算点击）
const ray = new THREE.Raycaster();
// 点击聚焦：镜头平滑飞到目标前方。dir 为目标看过去的方向（从目标指向相机），dist 为距离
const FOCUS = [];
function focusable(root, { dir, dist, lift = 0.15, action, tag }) {
  const entry = { root, dir: new THREE.Vector3(...dir).normalize(), dist, lift, action };
  root.userData.focus = entry;
  FOCUS.push(entry);
  if (tag) {
    tag.element.style.pointerEvents = "auto";
    tag.element.style.cursor = "pointer";
    tag.element.addEventListener("click", () => focusOn(entry));
  }
  return entry;
}
let flight = null;
// 可点击的设备：主机、F18G、4G 温湿度计、FQ71、温度传感器、水泵、风机盘管（控制柜在 cabinet() 里登记）
MOD_GROUPS.forEach((g) => focusable(g, { dir: [0.35, 0.45, 1], dist: 5.2, lift: 0.3, tag: g.userData.tag }));
pieces.F18G.forEach((g) => focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, lift: 0, tag: g.userData.label }));
pieces["4G"].forEach((g) => focusable(g, { dir: [0.4, 0.6, 1], dist: 1.1, lift: 0, tag: g.userData.tag }));
pieces.FQ71.forEach((g) => focusable(g, { dir: [1, 0.5, 0.8], dist: 1.2, lift: 0, tag: g.userData.tag }));
pieces.TS.forEach((g) => focusable(g, { dir: [1, 0.3, 1], dist: 1.4, lift: 0, tag: g.userData.tag }));
PUMP_GROUPS.forEach((g) => focusable(g, { dir: [0.6, 0.55, 1], dist: 3.2, lift: 0, tag: g.userData.tag }));
FCU_GROUPS.forEach((g) => focusable(g, { dir: [0.3, -0.25, 1], dist: 3, lift: -0.4 }));
function focusOn(entry) {
  const box = new THREE.Box3().setFromObject(entry.root);
  const centre = box.getCenter(new THREE.Vector3());
  centre.y += entry.lift;
  const to = centre.clone().add(entry.dir.clone().multiplyScalar(entry.dist));
  flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: to, toTarget: centre };
  entry.action?.();
}
let downAt = null;
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
  const box = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
  for (const hit of ray.intersectObjects(FOCUS.map((f) => f.root), true)) {
    let node = hit.object;
    while (node && !node.userData.focus) node = node.parent;
    if (node && node.visible !== false) return focusOn(node.userData.focus);
  }
});
$$(".room").forEach((b) => b.addEventListener("click", () => {
  const i = Number(b.dataset.room);
  state.rooms[i] = !state.rooms[i];
  syncPanel();
}));
const slider = $("[data-outdoor]");
slider.addEventListener("input", () => (state.outdoor = Number(slider.value)));
addEventListener("keydown", (e) => {
  if (/^[1-5]$/.test(e.key) && document.activeElement?.tagName !== "INPUT") setMode(Number(e.key));
});
$("[data-reset]").addEventListener("click", () => {
  camera.position.set(24, 18.5, 30);
  controls.target.set(-0.6, 8.2, 0);
});

const fmt = (v, d = 1) => v.toFixed(d);
function render(result) {
  const base = M.baseline(state);
  const save = base > 0 ? (1 - result.totalKw / base) * 100 : 0;
  $("[data-outdoor-value]").textContent = `${fmt(state.outdoor, 0)} ℃`;
  const stats = [
    ["出水 / 回水", `${fmt(result.lwt)} / ${result.flow ? fmt(result.rws) : "—"} ℃`],
    ["冷负荷", `${fmt(result.load, 0)} kW`],
    ["主机", `${result.modules} / 2 台 · COP ${fmt(result.cop, 2)}`],
    ["水泵", result.hz ? `${fmt(result.hz, 0)} Hz · ${fmt(result.flow)} L/s` : "停"],
    ["总电功率", `${fmt(result.totalKw)} kW`],
    ["比方案 01", state.mode === 1 ? "基准" : save >= 0.05 ? `省 ${fmt(save, 0)}%` : "持平"],
  ];
  const html = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  if ($("[data-stats]").innerHTML !== html) $("[data-stats]").innerHTML = html;
  const set = (el, text) => el && el.textContent !== text && (el.textContent = text);
  set(SCREENS.w01, `${fmt(result.lwt)} ℃`);
  set(SCREENS.vfd, `${result.hz ? fmt(result.hz) : "0.0"} Hz`);
  state.rooms.forEach((on, i) => set(SCREENS[`room${i}`], on ? `${M.ROOM_SET} ℃` : "关"));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  const result = M.solve(state);
  render(result);
  const wanted = productsOf(state.mode);
  for (const [name, groups] of Object.entries(pieces)) {
    const goal = wanted.has(name) ? 1 : 0;
    install[name] += (goal - install[name]) * (1 - Math.exp(-dt / 0.18));
    const s = install[name];
    for (const g of groups) {
      if (g.userData.home === undefined) g.userData.home = g.position.y;
      g.position.y = g.userData.home + (1 - s) * (g.userData.lift ?? 0.9);
      g.visible = s > 0.02;
      g.scale.setScalar(0.6 + 0.4 * s);
      const shut = g.userData.cabinet && g.userData.cabinet.t < 0.85;
      if (g.userData.label) g.userData.label.visible = s > 0.6 && !shut;
      g.traverse((o) => o.isCSS2DObject && (o.element.style.opacity = s > 0.6 && !shut ? 1 : 0));
    }
  }
  for (const cab of CABINETS) {
    cab.t += ((cab.open ? 1 : 0) - cab.t) * (1 - Math.exp(-dt / 0.25));
    cab.pivot.rotation.y = -cab.t * 1.95;
  }
  for (const fan of FANS) {
    const goal = fan.module < result.modules ? 9 : 0;
    fan.speed += (goal - fan.speed) * (1 - Math.exp(-dt / 1.2));
    fan.rotor.rotation.y += fan.speed * dt;
  }
  VALVES.forEach((pointer, i) => {
    valveOpen[i] += ((result.valves[i] ? 1 : 0) - valveOpen[i]) * (1 - Math.exp(-dt / 0.6));
    pointer.rotation.y = (1 - valveOpen[i]) * (Math.PI / 2);
  });
  FCU_LED.forEach((led, i) => {
    const on = state.rooms[i] && result.pumpOn;
    led.material.emissiveIntensity = on ? 2 : 0;
    AIR[i].step(dt, on);
  });
  airTime.value += dt;
  flow.speed.value = result.hz / 50;
  flow.time.value += dt * 0.9 * (result.hz / 50);
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 1.1);
    const e = flight.t < 0.5 ? 4 * flight.t ** 3 : 1 - (-2 * flight.t + 2) ** 3 / 2;
    camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
    controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
    if (flight.t >= 1) flight = null;
  }
  controls.update();
  renderer.render(scene, camera);
  labels.render(scene, camera);
  requestAnimationFrame(frame);
}
syncPanel();
requestAnimationFrame(frame);
window.__scene = { scene, camera, controls, state };
