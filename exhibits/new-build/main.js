// 场景 01：全品类空调群控（原名「新建项目群控」，2026-11-06 用户改名；同日 02 高效机房改造/搭建撤掉，它的方案并入这里当方案 3）。两栋楼接进同一套群控：
// A 楼（水机）：B1 制冷机房复刻外滩源一期制冷机房（2 台离心机、3 台冷冻泵、3 台冷却泵，各留一台备用；回水先进冷冻泵、再进主机，
// 主机出水上供水立管），1F～2F 组合式空调箱，3F～4F 风机盘管客房，屋面 4 台冷却塔（塔出水 → 冷却泵 → 冷凝器下进上出 → 回塔顶布水槽）。
// B 楼（多联机，无地下室）：每层隔出一间会议室，会议室里一台天花机、外面大开间一台；1F、2F 各自一台外机放在本层西头靠外的角落，
// 3F、4F 由屋面 8 台外机供（前排 1～4 号组合供 3F、后排 5～8 号组合供 4F）；1F、2F 外机电控舱里装 S75G（舱门可开），屋面外机不开舱；
// 屋面一台控制柜：电源（空开、防雷、24V 电源、插座）+ 两台 A02 + 一台 A03FG + 8 块电表 + 底部接线端子排。
// C 楼（分体机）：1F、2F 各一台柜机（FD01G 装在柜机前面板里），3F、4F 各一台挂机（墙上插座插 FD02G，挂机插头插在 FD02G 上）；
// 外机都放在西墙外的空调外机平台上。
// D / E / F 楼（2026-11-05 用户：把 03 风冷模块类小机房、09 直膨机控制、10 风管机控制合进 01，表现全场景，不要那么细；又说不用排成一排，E、F 各做 3 个场景）：
// 园区排成前后两排，前排 A / B / C，后排 D / E / F（11-06 用户定），中间一条园区大道。D 楼 3 层客房 + 屋面 6 台风冷模块和两台水泵（W01G、FQ24、F18G、FQ71A）；
// E 楼三层：1F 门店、2F 办公室按日程开关，3F 机房两台风管机互为备用（每台旁边 B25LG，机房 FQ12）；F 楼三层恒温恒湿：1F 医药阴凉库、2F 档案库、3F 精密仪器室
// （每层一台直膨机 + 电箱里的 W01P、30W开关电源、4G 温湿度，1F FQ12 本地控制箱）。三栋都写在 campus-east.js。
// 能耗参数为教学示意：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；多联机 COP 3.2；泵、塔、组空风机按定频估算。
import { createExhibit, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { markProducts } from "./p1-cabinets.js";
import { mountSensorDemo } from "./sensor-demo.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sensorModel, meterRow } from "./waitanyuan-parts.js";
import { eValve } from "./valve-glb.js";
import { mountEast, EAST_X1, DEF_Z0 } from "./campus-east.js";
import { mountCampus } from "./campus.js";
import { buildLibA, LIB_MODES, LIB } from "./lib-a.js";
import { buildCabinetInterior } from "./kit/cabinet-interior.js";
import { mountLibrary } from "./plan-library.js";
import { mountEquipmentNameplates } from '../../src/equipment-nameplates.js';
import { mountCloudInteraction } from '../../src/cloud-interaction.js';
import { hotelRoom } from "./plans/room-kit.js"; // 酒店客房（11-09 01-1：原来的 guestRoom 只有一张床和一个床头柜，太简陋）
import { buildChillerCabs } from "./chiller-cabs.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（和控制柜门上的是同一个文件）。?inline：直接嵌在代码里，遮罩一出来标识就在，不用再等一次下载
import { pumpStation } from "./ctrl-parts.js"; // 4# 柜门每台变频器一个转换开关（11-10，照 04）
import { M as MAT, SUP, RET, COOL_S, COOL_R, REFRIG, DRAIN, CABLE, building, outdoorUnit, chiller, pump, coolingTower, ceilingFcu, guestRoom, officeDesk, ahu, duct, cassette, fanStack, tee, pipe, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "./kit/equipment.js";

// 网址带 lib=N（首页方案库「看 3D 演示」跳过来）：直接打开 A 楼方案库第 N 条。
// 先盖一层加载遮罩，园区全景和面板都不露出来；模型加载完再把镜头直接摆到位，把这一层淡出（11-10 用户：不要先闪一下园区全景再跳过去）
// 遮罩中间是飞奕标识 + 一条进度 + 一行小字（11-11 用户：加载要体现飞奕的名称；原来只有一个转圈和「正在打开方案库…」）
const URLQ = new URLSearchParams(location.search);
const LIB_SEQ = URLQ.has("thumb") ? 0 : Number(URLQ.get("lib")) || 0;
// 轻量打开（2026-11-12 用户：01 一打开内存飙升，老电脑带不动；索引的场景没必要把整个 01 都加载出来）：网址带 lib=N 时只看 A 楼方案库第 N 条，
// 所以只建 A 楼和第 N 条——B / C 楼、D / E / F 楼（campus-east.js）、B 楼智能传感演示、园区底座、方案库别的条都不建（11-12 实测这些占了建出来的东西九成，打开第 1 条时一直藏着）。
// 方案库里换别的条、退出方案库、回园区，plan-library.js 整页打开对应网址（不带 lib 的完整 01）
const LITE = LIB_SEQ > 0;
const LIB_VEIL = LIB_SEQ > 0 ? document.createElement("div") : null;
if (LIB_VEIL) {
  LIB_VEIL.className = "lib-veil";
  LIB_VEIL.innerHTML = `<div class="lib-veil-box"><img src="${feiyiLogo}" alt="飞奕 · 专注中央空调接入"><div class="lib-veil-bar"><i class="creep"></i><i class="real"></i></div><p>正在加载 3D 演示…</p></div>`;
  document.body.append(LIB_VEIL);
  window.__libBoot = { veil: performance.now() }; // 调试：遮罩出现、方案库打开的时间（毫秒）和当时的模型加载数
  // 先让浏览器把遮罩画到屏幕上，再往下搭场景：下面搭楼、摆设备会占住页面两秒左右，不先让这一下，这两秒里遮罩画不出来，露着的是场景外壳。
  // 等两帧（第二帧开始时第一帧已经上屏）；标签页在后台时不出帧，最多等 150 毫秒
  await new Promise((go) => {
    const t = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => (clearTimeout(t), go())));
  });
}
// 模型（GLB）都走 three.js 默认的加载管理器：数每一个开始、结束（它的 onStart 只在第一个开始时报一次，不能拿来数），用来判断「都加载完了」
const LOADS = { total: 0, done: 0, last: performance.now() };
// 遮罩上的进度条：已加载数 ÷ 已知总数。只进不退（模型里的贴图会接着开始加载，总数还会涨）；方案库没摆好之前最多到 96%，摆好了才到 100%。
// 头一两秒页面忙着搭场景、模型也还没到，这里一次都跑不了：那一段由样式里的 .creep 自己慢慢走到三成（fullscreen.css），两段同色、取长的那段。
// 不显示百分比数字：页面忙的时候数字更新不了，会停在 0 再一下跳到三四十
let veilPct = 0;
const veilProgress = (full) => {
  if (!LIB_VEIL) return;
  veilPct = full ? 1 : Math.max(veilPct, Math.min(0.96, LOADS.total ? LOADS.done / LOADS.total : 0));
  LIB_VEIL.querySelector(".lib-veil-bar .real").style.transform = `translateX(${(veilPct - 1) * 100}%)`;
};
if (LIB_VEIL) {
  const mgr = THREE.DefaultLoadingManager;
  const { itemStart, itemEnd } = mgr;
  mgr.itemStart = function (url) {
    LOADS.total++;
    LOADS.last = performance.now();
    return itemStart.call(this, url);
  };
  mgr.itemEnd = function (url) { // 加载失败时 three.js 也会调 itemEnd
    LOADS.done++;
    LOADS.last = performance.now();
    veilProgress();
    return itemEnd.call(this, url);
  };
}

const ALL = ["W01G", "FQ11", "FQ12", "FQ31", "FQ22", "FQ24", "F18G", "FQ71A", "S75G", "A02S/F/EG", "A03FG", "B25LG", "W01P", "30W开关电源", "4G温湿度", "热量表", "变频器", "电表", "温度传感器", "压力传感器", "FD01G", "FD02G"];
const MODES = [
  { id: 1, name: "全品类空调主机采集 + 末端温控 + 能源管理", targets: ["A","B","C","D"], products: ALL, rule: "A 楼水冷主机、组合式空调箱、风盘，B 楼 10 台多联机外机全部接进一个平台；1F、2F 外机里的 S75G 直接上云，屋面控制柜里 A02 / A03FG 汇总外机和内机，8 块电表计屋面外机用电；A 楼机房照外滩源一期：3 台智能模块控制柜（FQ12 + W01G + FQ31 / FQ22 模块）做机房群控，冷却塔 2 台控制柜；D 楼风冷模块类小机房 W01G + FQ24 管模块和水泵、客房 F18G + FQ71A；E 楼门店 / 办公室 / 机房风管机每台一台 B25LG、机房 FQ12 主备；F 楼阴凉库 / 档案库 / 精密仪器室恒温恒湿直膨机各一台 W01P（配 30W开关电源）+ 4G 温湿度，FQ12 本地闭环" },
  { id: 2, name: "空调状态检测 + 故障统计", targets: ["B","E"], products: ["W01G", "E51", "FQ22"], rule: "W01G 读主机运行和故障码，FQ22 IO 单元（KZ + NO / NC / YY 子模块）读各设备运行 / 故障干接点；出现故障自动计数，维修人员带 E51 到现场读冷媒压力、温度定位原因" },
  // 方案 3：原 02 高效机房改造/搭建的方案（11-06 用户：「移动过来，先不用展示具体内容」）——只有方案按钮和产品卡片，三维里不加新东西；
  //   场景里已经有的同型号产品（W01G、FQ11、FQ31、FQ22、电表、温度 / 压力传感器）切到方案 3 时照常显示。名字、卖给谁、产品照矩阵
  { id: 3, name: "从能效诊断到方案、群控系统搭建、验收、运营全流程", targets: ["A","B","D"], products: ["W01G", "E51", "FQ11", "FQ31", "FQ22", "电表", "温度传感器", "压力传感器"], rule: "原 02 高效机房改造/搭建的方案，11-06 并入 01；具体演示还没做" },
  // 方案 4～8：方案库（plan-library.js、lib-a.js）的四条水冷机组小投资方案和「改造前」，不出按钮，从 A 楼面板的「方案库 · 水系统」进
  ...LIB_MODES,
];
const fmt = (v, d = 1) => v.toFixed(d);
let EASTR = null; // D / E / F 楼（campus-east.js），读数和功率并进来
let A_LIB = null, LIBUI = null; // 方案库：A 楼的三维件和每条方案的内容（lib-a.js）、界面（plan-library.js）
const DEVICES = [["水冷主机", 2], ["冷冻水泵", 3], ["冷却水泵", 3], ["冷却塔", 4], ["组合式空调箱", 2], ["风机盘管", 2], ["多联机外机", 10], ["多联机内机", 8], ["分体机", 4]];

function solve(st) {
  const k = clamp(0.3 + (0.7 * (st.outdoor - 20)) / 15, 0.2, 1.1);
  const plantQ = 420 * k, cop = 5.2 * (1 - 0.02 * (st.outdoor - 32));
  const chillerKw = plantQ / cop, auxKw = 2 * 4 + 2 * 5.5 + 4 * 1.5 + 2 * 5.5; // 两台冷冻泵、两台冷却泵、四台冷却塔风机、两台组空风机
  const dxCop = 3.2 * (1 - 0.03 * (st.outdoor - 35));
  const roofKw = (8 * 12.5 * k) / dxCop, dxKw = roofKw + (2 * 10 * k) / dxCop;
  const total = chillerKw + auxKw + dxKw + (EASTR ? EASTR.kw({ k }) : 0);
  const faults = st.fault ? 1 : 0;
  return { k, plantQ, cop, chillerKw, auxKw, roofKw, dxKw, total, plantCop: plantQ / (chillerKw + auxKw), faults, online: DEVICES.reduce((n, [, c]) => n + c, 0) };
}

// 默认镜头：园区全景，前排 A / B / C、后排 D / E / F 落在右侧园区面板左边、底部方案面板上方（俯角约 38°，后排楼的上面几层和屋面越过前排露出来；园区边缘出画）
const VIEW = new URLSearchParams(location.search).has("thumb")
  ? { pos: [17.9, 69.7, 71.0], target: [5, 3, -13] } // 首页缩略图（?thumb，760×534，不带面板）：六栋楼放画面正中
  : { pos: [40.1, 124.1, 115.2], target: [20.6, 23.4, -11.6] };
const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, fault: false },
  view: VIEW,
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
    { type: "button", key: "fault", label: "B 楼屋面 2 号外机", on: "缺氟故障（点击修复）", off: "正常（点击模拟故障）", only: [2] },
  ],
  legend: ["供水", "回水", "冷却水", "冷却回水", "冷媒管", "送风", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: (0.5 + 0.5 * r.k) * (A_LIB ? A_LIB.flowFactor(st.mode) : 1), // 方案库看水泵变频效果时水流慢一点
      stats: st.mode === 1
        ? [["接入设备", `${r.online} 台 · ${DEVICES.length} 类`], ["A 楼机房 COP", fmt(r.plantCop, 2)], ["全园区空调电功率", `${fmt(r.total, 0)} kW`]]
        : st.mode === 3
        ? [["方案 3", "具体演示还没做"]]
        : [["当前故障", st.fault ? "B 楼 2 号外机 · 缺氟" : "无"], ["本月故障", `${2 + r.faults} 次`], ["E51 诊断", st.fault ? "低压偏低，检漏补氟" : "—"]],
      screens: {
        w01: `${fmt(r.plantQ, 0)} kW · COP ${fmt(r.cop, 2)}`,
        hm: `${fmt(r.plantQ, 0)} kW`,
        kw: `${fmt(r.total, 0)} kW`,
        roofkw: `${fmt(r.roofKw, 1)} kW`,
        out: `${st.outdoor} ℃`,
        fq11: `${r.online} 台在线`,
        e51: st.fault ? "低压 0.38 MPa · 缺氟" : "低压 0.92 MPa · 正常",
        odu: st.mode === 2 && st.fault ? "故障 · 低压保护" : "运行",
        f18: !CARD.in ? "断电" : CARD.on ? "自动开机 · 制冷 26 ℃" : "已得电 · 正在开机",
        card: !CARD.in ? "已拔卡 · 断电，风盘关" : CARD.on ? "已插卡 · 温控器自动开空调" : "已插卡 · 温控器得电",
        cardstep: !CARD.in ? "拔卡 → 断电：温控器屏幕灭、风盘停" : CARD.on ? "② 温控器自动开空调 → 风盘出风制冷" : "① 插卡 → 温控器得电，屏幕亮（空调还没开）",
        ...(EASTR ? EASTR.screens(r) : {}),
        ...(A_LIB ? A_LIB.screens() : {}),
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;
// 默认镜头离园区约 141 米，比公共底层的最远拉远距离（120 米）远：本场景放宽到 180 米，再按默认镜头摆一次（建场景时已经被限到 120 米）
X.controls.maxDistance = 180;
// 地面忽闪（11-06 用户：「地面在移动角度的时候会忽闪」）：公共底层的镜头近平面固定 0.1 米，园区全景镜头离目标一百多米，那么远的地方深度精度只剩 1～2 厘米，
// 草地、路面、楼底座这几层只差几毫米到几厘米，转角度时就抢着显示。近平面改成跟着「镜头到目标的距离」走（距离的 1%，0.05～2 米）：
// 远看时深度精度提高到 1 毫米以内；拉近看柜里、端子时近平面还是 5 厘米左右，不会把近处的东西切掉
onFrame(() => {
  const near = clamp(X.camera.position.distanceTo(X.controls.target) * 0.01, 0.05, 2);
  if (Math.abs(near - X.camera.near) > near * 0.05) {
    X.camera.near = near;
    X.camera.updateProjectionMatrix();
  }
});
X.camera.position.set(...VIEW.pos);
X.controls.target.set(...VIEW.target);
X.controls.update();

const FLOORS = [4.25, 7.55, 10.85, 14.15];
const ROOF = 17.45;
const GRADE = 3.8; // 室外地坪
const R = 0.11, RB = 0.07;
const AIRS = [];
// 园区六栋楼排成前后两排（前排 A～C 横跨 x -24～27，后排 D～F 到 z -32，停车场到 x 42），默认的阴影范围（±14 米）罩不全：边上的楼没有阴影、边界上一道明暗分界。
// 太阳方向不变，阴影相机对准两栋楼中心，范围按整个场景的包围盒算
{
  const { sun, scene } = X;
  // 轻量打开只有 A 楼：阴影只罩 A 楼（x -24.5～0、z -6.5～6.5），贴图 2048 就比全园区 4096 还清楚，显存省四分之三
  const [SX0, SX1, SZ0] = LITE ? [-24.5, 0, -6.5] : [-24.5, Math.max(EAST_X1 + 1.5, 42), DEF_Z0 - 0.5];
  const C = new THREE.Vector3((SX0 + SX1) / 2, 9, (SZ0 + 6.5) / 2); // 东头到停车场（x 42）
  sun.target.position.copy(C);
  scene.add(sun.target);
  sun.position.copy(C).add(new THREE.Vector3(-8, 22, 14).multiplyScalar(1.6));
  const view = new THREE.Matrix4().lookAt(sun.position, C, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const x of [SX0, SX1]) for (const y of [-0.6, 22]) for (const z of [SZ0, 6.5]) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(view);
    lo.min(p), hi.max(p);
  }
  Object.assign(sun.shadow.camera, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: Math.max(0.5, -hi.z), far: -lo.z });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096);
}

// ---------- 楼体：A 楼带地下室（往西、往前加大，给机房留够地方）；B 楼没有地下室，整栋落在室外地坪上，楼层标高和 A 楼对齐 ----------
const AX0 = -20, AZ1 = 4.8; // A 楼西墙、前沿
const CX0 = 17.8, CX1 = 25.8; // C 楼西墙、东沿
building(world, { x0: AX0, x1: -2, z1: AZ1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, back: false }); // 后墙在下面做成会落下的墙
block(world, [-2.2, GRADE - 0.55, -3.0], [-2, FLOORS[0] - 0.25, AZ1], MAT.conc); // A 楼东侧地坪到 1F 楼板之间的外墙（从后墙内皮起，不和后墙的面重合）
if (!LITE) { // B / C 楼楼体、底下的土层（轻量打开不建，见开头 LITE）
const BG = new THREE.Group();
BG.position.y = GRADE;
world.add(BG);
building(BG, { x0: 1.6, x1: 13.6, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false, back: false });
block(world, [-2, -0.54, -5.79], [15, GRADE - 0.55, 3.81], MAT.soil); // 底面、背面比 A 楼底座退 1 厘米，免得面重合闪烁
// A 楼比 B 楼往前出来的那一截：土层 + 草地。前沿比 A 楼底座退 1 厘米、底面抬 1 厘米，免得和底座的面重合闪烁
block(world, [-2, -0.54, 3.8], [15, GRADE - 0.1, AZ1 + 0.79], MAT.soil);
block(world, [-2, GRADE - 0.1, 3.8], [15, GRADE, AZ1 + 0.79], MAT.grass);
block(BG, [1.6, 0, -3], [13.6, 0.2, 3], MAT.conc);
// C 楼（分体机，无地下室）：同 B 楼落在室外地坪上；底座比 B 楼抬 3 毫米，两栋楼底座重叠的那一截不会面重合闪烁
const CG = new THREE.Group();
CG.position.y = GRADE + 0.003;
world.add(CG);
building(CG, { x0: CX0, x1: CX1, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false, back: false });
block(CG, [CX0, 0, -3], [CX1, 0.2, 3], MAT.conc);
block(world, [15, -0.54, -5.79], [CX1 + 1.39, GRADE - 0.55, 3.81], MAT.soil);
block(world, [15, -0.54, 3.8], [CX1 + 1.39, GRADE - 0.1, AZ1 + 0.79], MAT.soil);
block(world, [15, GRADE - 0.1, 3.8], [CX1 + 1.39, GRADE, AZ1 + 0.79], MAT.grass); // B 楼 1F 楼板下的基础 // B 楼底下的土层，同时封上 A 楼地下室东侧剖面
[["1F · 柜机", FLOORS[0]], ["2F · 柜机", FLOORS[1]], ["3F · 挂机", FLOORS[2]], ["4F · 挂机", FLOORS[3]]].forEach(([t, y]) => label(world, t, [CX1 + 0.3, y + 0.35, 3.1], "tag tag-floor"));
[["1F · 本层外机供", FLOORS[0]], ["2F · 本层外机供", FLOORS[1]], ["3F · 楼顶外机供", FLOORS[2]], ["4F · 楼顶外机供", FLOORS[3]], ["屋面 · 8 台外机", ROOF]].forEach(([t, y]) => label(world, t, [1.4, y + 0.35, 3.1], "tag tag-floor"));
} // if (!LITE)：B / C 楼楼体
// 楼名：campus.js 让它们能点（点了只看这栋楼）
const LBL_A = label(world, "A 楼 · 水机系统", [-11, ROOF + 4.4, 1.5], "tag tag-main");
const LBL_B = LITE ? null : label(world, "B 楼 · 多联机", [7.6, ROOF + 2.9, 1.5], "tag tag-main");
const LBL_C = LITE ? null : label(world, "C 楼 · 分体机", [21.8, ROOF + 1.6, 1.5], "tag tag-main");
[["B1 · 制冷机房", 0], ["1F · 组合式空调箱", FLOORS[0]], ["2F · 组合式空调箱", FLOORS[1]], ["3F · 客房（风机盘管）", FLOORS[2]], ["4F · 客房（风机盘管）", FLOORS[3]], ["屋面 · 4 台冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [AX0 - 0.2, y + 0.35, AZ1 + 0.1], "tag tag-floor"));

// ================= A 楼 =================
// ---------- B1 制冷机房：复刻外滩源一期制冷机房 ----------
// 2 台离心机（2# 备用）、3 台冷冻水泵 + 3 台冷却水泵（各 3# 备用）。机组靠后墙、长边沿 z、水室朝前；水泵一排在前面，前墙剖成 1 米矮墙（同一期东墙）。
// 六根总管在两者之间沿 x 走（标高 2.9 m），从后往前：冷冻水供水总管 → 冷却塔出水管 → 冷却回水管 → 冷却泵出水管 → 冷冻泵进水管 → 冷冻水回水总管（冷冻泵出口正上方）。
// 西头隔出配电室（8 台柜，4# 柜里两台变频器），后墙东段 3 台智能模块控制柜，1# 冷机西侧冷机配电柜 + 电表柜，东北角集水井；传感器信号线沿顶上的线缆桥架回控制柜。
const HY = 2.9, RC = 0.075, YT = 3.76; // 总管标高、支管半径、桥架里信号线的标高
const CABLE_R = 0.01;
const ROT = ([x, y, z], [gx, gz]) => [gx + z, y, gz - x]; // 绕 y 转 90°：局部 +x → 世界 -z
function turned(gx, gz, y = 0) {
  const g = new THREE.Group();
  g.position.set(gx, y, gz);
  g.rotation.y = Math.PI / 2;
  world.add(g);
  return g;
}
// 方案库（plan-library.js）的「改造前」：外滩源一期加装的群控件（智能模块控制柜、冷却塔控制柜、末端采集柜、群控传感器、线缆桥架、信号线）
// 建的时候登记进 RETRO，进方案库时藏起来、出来时恢复。MARK 打开的那几段里，wire / tray / 非产品件的 sensor 自动登记；柜子、标签用 mark() 手动登记。
// 产品件（piece）不用登记：方案库的方案只显示标了 userData.lib 的件（kit 的 shows()）
const RETRO = [];
let MARK = false;
const mark = (o) => (MARK && o && RETRO.push(o), o);
const marking = (fn) => (...a) => {
  const m = MARK;
  MARK = true;
  try {
    return fn(...a);
  } finally {
    MARK = m;
  }
};
const wire = (pts) => mark(pipe(world, pts, CABLE_R, CABLE));
// 会自动落下的墙（同外滩源机房）：墙面朝向镜头时落到底（low），免得挡住里面；背对镜头时升回整面墙。
// pieces 为各块墙的 [min, max, 材质?]，facing(镜头位置) 判断墙面是否朝着镜头；attached 里挂在墙上的东西，墙落到它下面时一起藏起来
const DROP_WALLS = [];
function dropWall(pieces, facing, material = MAT.wall, low = 0) {
  const meshes = pieces.map(([a, b, m2]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m2 ?? material);
    m.castShadow = m.receiveShadow = true;
    world.add(m);
    return { m, a, b };
  });
  const top = Math.max(...pieces.map(([, b]) => b[1]));
  const rec = { meshes, facing, low, h: top, top, attached: [] };
  DROP_WALLS.push(rec);
  layoutDropWall(rec);
  return rec;
}
function layoutDropWall(rec) {
  for (const { m, a, b } of rec.meshes) {
    const top = Math.min(b[1], rec.h);
    m.visible = top > a[1] + 0.005;
    m.scale.set(b[0] - a[0], Math.max(top - a[1], 0.001), b[2] - a[2]);
    m.position.set((a[0] + b[0]) / 2, (a[1] + top) / 2, (a[2] + b[2]) / 2);
  }
}
const FRONT = dropWall([[[AX0, 0, AZ1 - 0.2], [-2, 4.0, AZ1]]], (cam) => cam.z > AZ1); // 机房前墙（墙落下后水泵噪声传感器留在原处）
// 两栋楼的后墙：镜头转到楼后面时逐层落到本层楼板；地下室后墙连同墙外的土层、草皮一起落到底
{
  const behind = (cam) => cam.z < -3.2;
  dropWall([[[AX0 - 0.2, -0.1, -5.8], [-2, GRADE, -3.2], MAT.soil], [[AX0 - 0.2, GRADE, -5.8], [-2, GRADE + 0.06, -3.2], MAT.grass], [[AX0 - 0.2, 0, -3.2], [-2, GRADE, -3], MAT.conc]], behind, MAT.wall, -0.1);
  const LV = [GRADE, ...FLOORS, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[AX0 - 0.2, -2], [1.4, 13.6], [CX0 - 0.2, CX1]].map(([x0, x1]) => [[x0, LV[k], -3.2], [x1, LV[k + 1], -3]]), behind, MAT.wall, LV[k]);
}
const CHL_Z = -1.3;
const CHLS = [[-9.0, "1#"], [-15.0, "2#（备用）"]].map(([gx, n], i) => {
  const plinth = block(world, [gx - 0.85, 0, CHL_Z - 1.7], [gx + 0.85, 0.15, CHL_Z + 1.45], MAT.conc);
  const grp = turned(gx, CHL_Z);
  const c = chiller(grp, [0, 0.15, 0], { openPanels: true }); // 顶上两个整块的柜子挖掉，另做能开门的控制柜、配电柜（chiller-cabs.js，11-09 照 08）
  const p = Object.fromEntries(Object.entries(c.ports).map(([k, v]) => [k, ROT(v, [gx, CHL_Z])]));
  const tagObj = label(world, `离心式冷水机组 ${n}`, [gx, 2.0, CHL_Z], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.5, 0.4, 1], dist: 6, tag: tagObj });
  return { g: grp, ready: c.ready, gx, n: i + 1, p, W: c.W, panels: c.panels, plinth, tagObj }; // plinth / tagObj：方案库 ⑥ 配套数量换成一排复制的主机时藏起来
});
const PZ = 3.1;
const PUMPS = [[-4.6, "冷冻水泵 1#"], [-6.2, "冷冻水泵 2#"], [-7.8, "冷冻水泵 3#（备用）"], [-10.2, "冷却水泵 1#"], [-11.8, "冷却水泵 2#"], [-13.4, "冷却水泵 3#（备用）"]].map(([gx, name]) => {
  block(world, [gx - 0.4, 0, PZ - 0.85], [gx + 0.4, 0.12, PZ + 0.85], MAT.conc);
  const grp = turned(gx, PZ);
  const p = pump(grp, [0, 0, 0], { plinth: false });
  const tagObj = label(world, name, [gx, 1.45, PZ + 0.2], "tag tag-dim");
  focusable(grp, { dir: [0.4, 0.5, 1], dist: 3.2, tag: tagObj });
  return { g: grp, ready: p.ready, gx, name: name.replace(/（.*/, ""), inlet: ROT(p.inlet, [gx, PZ]), outlet: ROT(p.outlet, [gx, PZ]) };
});
const CHWP = PUMPS.slice(0, 3), CWP = PUMPS.slice(3);
const Z = { CS: 0.55, TW: 0.91, CW: 1.27, CD: 1.63, CR: 1.99, EV: CHWP[0].outlet[2] };
const RS = [-3.7, -2.8], RR = [-3.5, -1.9]; // 供水立管、回水立管（管井），一直通到屋面最不利末端
const RISER_TOP = ROOF + 0.5;
const [C1, C2] = CHLS.map((c) => c.p);
const hi = C1.evapOut[1], lo = C1.evapIn[1];
const E1 = C1.evapIn[0], E2 = C2.evapIn[0], K1 = C1.condIn[0], K2 = C2.condIn[0]; // 两台机组蒸发器、冷凝器接管的 x
const ZA = 0.9; // 蒸发器进水竖管的位置（在供水总管和冷却塔出水管之间，竖管只到 2.25 m）
// 六根总管都是两头封堵的直管，机组、水泵一律从总管上三通接支管；每段支管挂在自己设备的支路上，设备停机（备用）时这段支管变灰、不流动
const CHL_ON = (i) => !i, PUMP_ON = (k) => k % 3 < 2; // 2# 冷机、两组 3# 泵备用
const CHL_CABS = buildChillerCabs(X, { CHLS, ROT, CHL_Z, CHL_ON }); // 两台主机自己的控制柜、配电柜（能开门）
const cap = (at, axis, color, r = R) => cyl(world, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 });
function branch(pts, color, name, at = pts[pts.length - 1]) {
  pipe(world, pts, RC, color, { circuit: name });
  tee(world, at, color, R);
}
const P_ID = (P) => `pump-${PUMPS.indexOf(P)}`;
// 冷冻水：主机出水 → 冷冻水供水总管 → 供水立管 → 各层；各层回水 → 回水立管 → 冷冻泵进水管 → 冷冻泵 → 冷冻水回水总管 → 主机进水
const XW = E2 - 0.35, XK = Math.min(K2, CWP[2].outlet[0]) - 0.3;
pipe(world, [[XW, HY, Z.CS], [RS[0], HY, Z.CS], [RS[0], HY, RS[1]], [RS[0], RISER_TOP, RS[1]]], R, SUP);
cap([XW - 0.02, HY, Z.CS], "x", SUP);
pipe(world, [[RR[0], RISER_TOP, RR[1]], [RR[0], 3.55, RR[1]], [RR[0], 3.55, Z.CR], [RR[0], HY, Z.CR], [CHWP[2].gx - 0.3, HY, Z.CR]], R, RET);
cap([CHWP[2].gx - 0.32, HY, Z.CR], "x", RET);
const xe = CHWP[0].outlet[0] + 0.3;
pipe(world, [[xe, HY, Z.EV], [XW, HY, Z.EV]], R, RET);
cap([xe + 0.02, HY, Z.EV], "x", RET), cap([XW - 0.02, HY, Z.EV], "x", RET);
CHLS.forEach((c, i) => {
  const [e, k] = [[E1, K1], [E2, K2]][i], id = `chl-${i}`;
  branch([c.p.evapOut, [e, hi, Z.CS], [e, HY, Z.CS]], SUP, id);
  branch([c.p.evapIn, [e, lo, ZA], [e, 2.25, ZA], [e, 2.25, Z.EV], [e, HY, Z.EV]], RET, id);
  branch([c.p.condIn, [k, lo, Z.CD], [k, HY, Z.CD]], COOL_S, id);
  branch([c.p.condOut, [k, hi, Z.CW], [k, HY, Z.CW]], COOL_R, id);
  X.flowing(id, () => CHL_ON(i));
});
for (const P of CHWP) {
  branch([P.inlet, [P.gx, P.inlet[1], Z.CR], [P.gx, HY, Z.CR]], RET, P_ID(P));
  branch([P.outlet, [P.outlet[0], HY, Z.EV]], RET, P_ID(P));
}
// 冷机旁通：冷冻水回水总管 → 供水总管，从总管上方跨过去（只开一台主机时关着，不流动）
const XB = -8.25;
pipe(world, [[XB, HY, Z.EV], [XB, 3.35, Z.EV], [XB, 3.35, Z.CS], [XB, HY, Z.CS]], RC, SUP, { circuit: "bypass" });
tee(world, [XB, HY, Z.EV], RET, R);
tee(world, [XB, HY, Z.CS], SUP, R);
X.flowing("bypass", () => false);
// 冷却水：冷却塔出水 → 冷却塔出水管 → 冷却泵 → 冷却泵出水管 → 冷凝器（下进上出）→ 冷却回水管 → 冷却塔
const xk = Math.max(K1, CWP[0].outlet[0]) + 0.3;
pipe(world, [[xk, HY, Z.CD], [XK, HY, Z.CD]], R, COOL_S);
cap([xk + 0.02, HY, Z.CD], "x", COOL_S), cap([XK - 0.02, HY, Z.CD], "x", COOL_S);
for (const P of CWP) {
  branch([P.outlet, [P.outlet[0], 2.0, P.outlet[2]], [P.outlet[0], 2.0, Z.CD], [P.outlet[0], HY, Z.CD]], COOL_S, P_ID(P));
  branch([P.inlet, [P.gx, P.inlet[1], Z.TW], [P.gx, HY, Z.TW]], COOL_S, P_ID(P));
}
PUMPS.forEach((P, k) => X.flowing(P_ID(P), () => PUMP_ON(k)));
// 阀门：机组冷冻阀、冷却阀装在下行竖管上（执行器朝前），旁通阀、冷冻出水总管电动阀装在横管上
// 阀门模型照搬外滩源：axis 为管道走向；竖管上的阀执行器朝前（+z）。切换阀（冷机冷冻 / 冷却阀、旁通阀）带开关指示，关着的指示灯灭、手柄转 90°
// 阀门模型统一用飞奕百宝箱电动蝶阀（valve-glb.js）；axis 为管道走向，竖管上执行器朝前（+z）；关着的阀指针、阀片转 90°
function valve(at, axis, name, { pipeR = RC, open = true } = {}) {
  const g = new THREE.Group();
  g.position.set(...at);
  world.add(g);
  eValve(g, [0, 0, 0], axis, pipeR).set(open ? 1 : 0);
  const tagObj = tag(g, name, [0, 0.5, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
}
CHLS.forEach((c, i) => {
  valve([[E1, E2][i], 1.45, ZA], "y", `冷机 ${c.n}# 冷冻阀${i ? "（关）" : ""}`, { open: !i });
  valve([[K1, K2][i], 1.45, Z.CD], "y", `冷机 ${c.n}# 冷却阀${i ? "（关）" : ""}`, { open: !i });
});
valve([XB, 3.35, 1.73], "z", "冷机旁通阀（单供时关）", { open: false });
valve([-4.4, HY, Z.CS], "x", "冷冻出水总管电动阀", { pipeR: R });
[["冷冻水供水总管", -12.0, "CS"], ["冷却塔出水管", -12.6, "TW"], ["冷却回水管", -10.8, "CW"], ["冷却泵出水管", -11.4, "CD"], ["冷冻泵进水管", -7.0, "CR"], ["冷冻水回水总管", -9.6, "EV"]].forEach(([t, x, k]) => label(world, t, [x, 3.2, Z[k]], "tag tag-dim"));

// ---------- 线缆桥架：后墙一路（控制柜、冷机）、配电室一路、总管上方一路（总管传感器、流量计） ----------
MARK = true; // 从这里到 3 台智能模块控制柜：都是群控加装件，方案库「改造前」藏掉
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
function tray([x0, z0], [x1, z1], y = 3.72) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const [a, b] = alongX ? [[Math.min(x0, x1), z0 - 0.1], [Math.max(x0, x1), z0 + 0.1]] : [[x0 - 0.1, Math.min(z0, z1)], [x0 + 0.1, Math.max(z0, z1)]];
  mark(block(world, [a[0], y, a[1]], [b[0], y + 0.012, b[1]], TRAY));
  for (const s of [0, 1]) {
    if (alongX) mark(block(world, [a[0], y, s ? b[1] - 0.01 : a[1]], [b[0], y + 0.08, s ? b[1] : a[1] + 0.01], TRAY));
    else mark(block(world, [s ? b[0] - 0.01 : a[0], y, a[1]], [s ? b[0] : a[0] + 0.01, y + 0.08, b[1]], TRAY));
  }
  const L = alongX ? b[0] - a[0] : b[1] - a[1];
  for (let t = 0.3; t < L; t += 1.5) { // 吊杆
    const x = alongX ? a[0] + t : x0, z = alongX ? z0 : a[1] + t;
    for (const s of [-0.09, 0.09]) mark(cyl(world, 0.006, 4.0 - y, alongX ? [x, (4.0 + y) / 2, z + s] : [x + s, (4.0 + y) / 2, z], MAT.steel, { segments: 6 }));
  }
}
const TZ_BACK = -2.8, TZ_MID = 2.55, TX_DUTY = -19.6;
tray([TX_DUTY, TZ_BACK], [-4.1, TZ_BACK]);
tray([-4.2, TZ_BACK + 0.1], [-4.2, TZ_MID - 0.1], 3.722); // 东头一段把总管上方那路接到后墙那路（3 台智能模块控制柜）
tray([TX_DUTY, TZ_BACK - 0.1], [TX_DUTY, 4.3], 3.722); // 和另外两路交叉处错开 2 毫米，免得底板闪烁
tray([TX_DUTY, TZ_MID], [-3.2, TZ_MID]);
mark(label(world, "控制线缆桥架", [-12.3, 3.95, TZ_MID], "tag tag-dim"));
const toTray = (x, z, from, zt) => wire([from, [x, YT, z], [x, YT, zt]]);

// ---------- 机房里的传感器（模型照搬外滩源：按实物照片建的程序模型） ----------
// 插在总管上的温度 / 压力传感器（产品件）、插入式超声波流量计（两支探头 + 挂墙表头）、冷机机壳侧面的振动 / 噪声传感器、
// 水泵底座上的振动传感器和正对墙上的噪声传感器、集水井液位
// sensor(种类, 外滩源数据, 位置, 旋转, 标签)：返回 { g, exit }，exit 为信号线出线口的世界坐标
function sensor(kind, device, at, rot, name, piece_ = null) {
  // 产品库有的就用产品库的（11-09 用户）：插在总管上的温度 / 压力传感器用产品库模型，探杆插进管里；出线口：温度在接线盒侧面（-x），压力在顶上
  if (piece_ && !rot && (kind === "temperature" || kind === "pressure")) {
    const s = 1.3, temp = kind === "temperature", sink = (temp ? 0.1 : 0.02) * s, base = at[1] - sink;
    const g = piece(piece_);
    g.position.set(at[0], base, at[2]);
    g.userData.lift = 0;
    g.add(X.product(piece_, s));
    g.userData.tag = tag(g, name, [0, (temp ? 0.26 : 0.207) * s + 0.1, 0], "tag tag-product");
    focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
    return { g, exit: temp ? [at[0] - 0.0755 * s - 0.01, base + 0.2 * s, at[2]] : [at[0], base + 0.207 * s, at[2]] };
  }
  const { g: model, exit } = sensorModel({ sensorKind: kind, ...device });
  const g = piece_ ? piece(piece_) : new THREE.Group();
  if (!piece_) world.add(g), mark(g);
  g.position.set(...at);
  if (rot) g.quaternion.copy(rot);
  g.add(model);
  if (piece_) g.userData.lift = 0;
  g.userData.tag = tag(g, name, [0, 0.62, 0], piece_ ? "tag tag-product" : "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  g.updateMatrixWorld(true);
  return { g, exit: g.localToWorld(new THREE.Vector3(...exit)).toArray() };
}
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// 局部 y、z 两根轴指到给定方向（贴装件：y 顺着设备长边、z 朝外）
const basis = (y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...y).cross(new THREE.Vector3(...z)), new THREE.Vector3(...y), new THREE.Vector3(...z)));
const HDR = {}; // 冷冻水供水 / 回水总管温度（方案库第 3、4 条借用：位置一样，线另拉到水泵控制箱）
// 冷冻回水温度（黄色总管）：11-10 用户「往前移到总管位置」，从泵 1#、2# 两根支管中间挪到 3 台泵都汇进来以后（3# 泵支管和冷机旁通之间）
for (const [k, x, kind, name] of [["CS", -5.0, "temperature", "冷冻供水 温度"], ["CS", -5.4, "pressure", "冷冻供水 压力"], ["EV", -8.02, "temperature", "冷冻回水 温度"], ["EV", -5.6, "pressure", "冷冻回水 压力"], ["TW", -3.2, "temperature", "冷却供水 温度"], ["TW", -3.9, "pressure", "冷却供水 压力"], ["CW", -3.32, "temperature", "冷却回水 温度"], ["CW", -4.02, "pressure", "冷却回水 压力"]]) {
  const sn = sensor(kind, {}, [x, HY + R, Z[k]], null, name, kind === "pressure" ? "压力传感器" : "温度传感器");
  if (kind === "temperature" && (k === "CS" || k === "EV")) HDR[k] = sn;
  toTray(sn.exit[0], Z[k], sn.exit, TZ_MID); // 从出线口正上方上桥架
}
// 流量计：冷冻供水装在供水总管去立管的那段（沿 z 走），冷却供水装在冷却塔出水立管上；表头挂在东墙（土层剖面）上
[["冷冻供水 流量", [RS[0], HY, -0.3], Q(0, Math.PI / 2, 0), 1.9], ["冷却供水 流量", [-2.75, 3.3, Z.TW], Q(0, 0, Math.PI / 2), 2.35]].forEach(([name, at, rot, hz], i) => {
  const { exit } = sensor("flow", { flowStyle: "ultrasonic", pipeRadius: R }, at, rot, `${name}计（超声波探头）`);
  const head = sensor("flowHead", {}, [-2.0, 1.6, hz], Q(0, -Math.PI / 2, 0), `${name}计表头`);
  const wx = -2.06 - i * 0.04, wz = i ? 1.09 : exit[2]; // 冷却供水那根先往前让到冷却塔出水管和冷却回水管之间，再往上走
  wire([exit, [exit[0], exit[1], wz], [exit[0], YT - 0.04, wz], [wx, YT - 0.04, wz], [wx, YT - 0.04, head.exit[2]]]); // 探头线接到表头那根竖线上
  wire([head.exit, [wx, head.exit[1], head.exit[2]], [wx, YT, head.exit[2]], [wx, YT, TZ_MID - i * 0.04], [-3.2, YT, TZ_MID - i * 0.04]]);
});
// 冷机：振动传感器贴在 +x 侧机壳、噪声传感器贴在 -x 侧机壳（躺平、顺着机组长边），模型加载后水平求交找到机壳表面
const ray = new THREE.Raycaster();
CHLS.forEach((c) => {
  const z = CHL_Z - 0.4;
  c.ready.then(marking(({ boxTop: [, by] }) => {
    c.g.updateMatrixWorld(true);
    for (const [side, kind, name] of [[1, "vibration", "振动"], [-1, "noise", "噪声"]]) {
      ray.set(new THREE.Vector3(c.gx + side * 2, 0.75, z), new THREE.Vector3(-side, 0, 0));
      const hit = ray.intersectObject(c.g, true)[0];
      const at = hit ? hit.point.toArray() : [c.gx + side * 0.7, 0.75, z];
      const { exit } = sensor(kind, { mount: "side" }, at, basis([0, 0, 1], [side, 0, 0]), `冷机 ${c.n}# ${name}`);
      const out = [exit[0] + side * 0.05, exit[1], exit[2]];
      wire([exit, out, [out[0], YT, out[2]], [out[0], YT, TZ_BACK]]);
    }
    // 冷机通讯接线盒出线：盒顶引出，上桥架接 1# 智能模块控制柜
    const bz = CHL_Z - 0.06 * 3.2;
    block(world, [c.gx - 0.035, by, bz - 0.035], [c.gx + 0.035, by + 0.05, bz + 0.035], MAT.dark);
    toTray(c.gx, bz, [c.gx, by + 0.05, bz], TZ_BACK);
    c.box = [c.gx, by + 0.05, bz]; // 冷机通讯接线盒顶面（方案库 W01P 的 485 线接这里）
  }));
});
// 水泵：振动传感器在底座一侧（泵和电机旁边的混凝土基础上），噪声传感器挂在正对的前墙上；信号线都往上走到顶板下的桥架，回 3 台智能模块控制柜
PUMPS.forEach((P) => {
  // 振动传感器落在泵座表面（模型加载后自上而下求交）
  P.ready.then(marking(() => {
    P.g.updateMatrixWorld(true);
    const x = P.gx + 0.3, z = PZ + 0.7;
    ray.set(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(P.g, true)[0];
    const v = sensor("vibration", {}, [x, hit ? hit.point.y : 0.12, z], null, `${P.name} 振动`);
    toTray(v.exit[0], v.exit[2], v.exit, TZ_MID); // 往上走到顶板下的桥架，沿桥架回 3 台智能模块控制柜
  }));
  const n = sensor("noise", { mount: "wall" }, [P.gx + 0.25, 0.6, AZ1 - 0.2], Q(0, Math.PI, 0), `${P.name} 噪声`);
  wire([n.exit, [n.exit[0], YT, n.exit[2]], [n.exit[0], YT, TZ_MID]]); // 贴墙往上到顶板下，再进桥架

});

// ---------- 后墙东段：一期 1#～3# 智能模块控制柜（挂墙，1000×600×200，柜内按一期制冷图纸 1～3） ----------
const CTRL_X = [-5.0, -5.85, -6.7];
CTRL_X.forEach((x, i) => {
  const cab = cabinet({ fly: true, at: [x, 1.0, -3 + 0.13], w: 0.78, h: 1.3, d: 0.26, name: `${i + 1}# 智能模块控制柜`, near: true, tagY: i * 0.24, interior: `P1C-${i + 1}` });
  mark(cab.g);
  markProducts(X, cab, `P1C-${i + 1}`, i ? {} : { W01G: `W01G 水机控制器 × 2 <b data-screen="w01"></b>`, FQ12: `FQ12 边缘终端 <b data-screen="fq11"></b>` });
  wire([[x, 2.32, -2.85], [x, YT, -2.85]]);
});
MARK = false;
// 1# 冷机西侧：冷机配电柜 + 冷机电表柜（门上一块电表）
const SHELL = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
function shellCabinet([x0, z0], [x1, z1], h, face, name, at) {
  block(world, [x0, 0, z0], [x1, h, z1], SHELL);
  if (face === "z") block(world, [x0 + 0.03, 0.05, z1], [x1 - 0.03, h - 0.05, z1 + 0.015], DOOR), block(world, [x1 - 0.1, h * 0.45, z1 + 0.015], [x1 - 0.08, h * 0.45 + 0.15, z1 + 0.03], MAT.dark);
  else block(world, [x1, 0.05, z0 + 0.03], [x1 + 0.015, h - 0.05, z1 - 0.03], DOOR), block(world, [x1 + 0.015, h * 0.45, z0 + 0.08], [x1 + 0.03, h * 0.45 + 0.15, z0 + 0.1], MAT.dark);
  if (name) label(world, name, at, "tag tag-dim");
}
shellCabinet([-12.72, -3], [-11.12, -2.3], 2.0, "z", "冷机配电柜", [-11.92, 2.25, -2.65]);
shellCabinet([-11.1, -3], [-10.3, -2.3], 2.0, "z", "冷机电表柜", [-10.7, 2.25, -2.65]);
{
  const g = piece("电表");
  g.position.set(-10.7, 1.15, -2.285);
  g.add(meterRow(1));
  g.userData.tag = tag(g, "冷机电表", [0, 0.28, 0.05]);
  marking(wire)([[-10.7, 1.31, -2.27], [-10.7, 2.0, -2.27], [-10.7, YT, -2.27], [-10.7, YT, TZ_BACK]]);
}

// ---------- 西头配电室（同一期配电室）：隔墙开门；靠西墙 4#、5# 落地大柜和 8# 挂墙箱，4# 柜里两台变频器、门上 3 块电表，5# 门上 3 块电表 ----------
// 11-10 用户：1#～3# 落地柜、6# 半高柜、7# 箱是没用的柜子，不要了（4# 柜南边那段西墙空出来，方案库第 3、4 条的箱子挂在那里）。编号照旧叫 4#、5#、8#，和外滩源一期配电室对得上
const XP = -17.6; // 隔墙
dropWall([[[XP - 0.1, 0, -3], [XP + 0.1, 4.0, -2.65]], [[XP - 0.1, 0, -1.75], [XP + 0.1, 4.0, AZ1 - 0.2]], [[XP - 0.1, 2.1, -2.65], [XP + 0.1, 4.0, -1.75]]], (cam) => cam.x > XP); // 配电室隔墙：从机房这边看过去时落到底
dropWall([[[XP - 0.1 - 0.86, 0.01, -2.65], [XP - 0.1, 2.08, -2.6]]], (cam) => cam.x > XP, mat("#9aa3a8", { rough: 0.45, metal: 0.3 })); // 门扇（开着，贴在配电室一侧，随隔墙一起落下）
label(world, "配电室", [-18.8, 2.9, 3.6], "tag tag-dim");
const DUTY_Z = [4.0, 3.03, 2.06, 1.09, 0.12];
const DUTY4_SW = []; // 4# 柜门上两套转换开关（方案库 ctx.duty4Sw）
let DUTY4 = null; // 配电室 4# 柜（里面是客户原有的冷冻泵 / 冷却泵变频器；方案库第 3、4 条 FQ24 接它）
DUTY_Z.forEach((z, i) => {
  const n = i + 1;
  if (n < 4) return; // 1#～3# 不要了（11-10）
  if (n === 4 && (LIB_SEQ === 3 || LIB_SEQ === 4)) {
    // 方案库第 3 条（2026-11-13 用户：「柜子太大太空了，贴切实际一些，参考我给你的截图，包括布局」）：换成照现场照片的挂墙变频器柜，
    //   第 4 条「主机 + 已有变频器 + 室内温度计」也用这台（11-15 用户：照前三条的设定完善；plans/a4.js 同样按 cab.lay 摆）。
    //   800 宽 × 1200 高 × 500 深，底边离地 0.65 m，背贴西墙；柜里布置 kit/cabinet-interior.js 的 DUTY-4-LIB。别的条和完整 01 还是原来那台落地柜。
    //   柜里关键位置放在 cab.lay（柜子坐标，米：x 往北、y 从柜底算），plans/a3.js 按它摆加装件、拉线、取景
    const W4 = 0.8, H4 = 1.2, D4 = 0.5, Y4 = 0.65;
    const cab = cabinet({ fly: true, at: [AX0 + D4 / 2 + 0.005, Y4, z], rotY: Math.PI / 2, w: W4, h: H4, d: D4, plate: null, face: false, logo: false, name: "配电室 4# 柜", near: true, interior: "DUTY-4-LIB",
      decorate: (pivot, { w, h }) => {
        // 门面：左上角铭牌、右上角「有电危险」、把手（门上下半截留给每台变频器一组按钮）
        const cv = document.createElement("canvas");
        cv.width = 512;
        cv.height = 160;
        const g = cv.getContext("2d");
        g.fillStyle = "#f4f6f8";
        g.beginPath();
        g.roundRect(0, 0, 300, 150, 10);
        g.fill();
        g.fillStyle = "#e8762b";
        g.fillRect(0, 116, 300, 12);
        g.fillStyle = "#1f3f93";
        g.fillRect(0, 128, 300, 16);
        g.font = 'bold 42px "PingFang SC","Microsoft YaHei",sans-serif';
        g.textBaseline = "middle";
        g.fillText("一期配电室", 22, 38);
        g.fillText("4# 柜", 22, 86);
        const cx = 440, top = 6, side = 132, th = (side * Math.sqrt(3)) / 2;
        const tri = (inset, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(cx, top + inset * 1.6); g.lineTo(cx + side / 2 - inset * 1.4, top + th - inset * 0.8); g.lineTo(cx - side / 2 + inset * 1.4, top + th - inset * 0.8); g.closePath(); g.fill(); };
        tri(0, "#f2d21b"); tri(6, "#1c1c1c"); tri(11, "#f2d21b");
        g.fillStyle = "#d8261c";
        g.beginPath();
        [[cx - 3, top + 34], [cx + 10, top + 34], [cx + 4, top + 58], [cx + 11, top + 58], [cx - 2, top + 88], [cx - 1, top + 66], [cx - 8, top + 66]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
        g.closePath();
        g.fill();
        g.fillStyle = "#1c1c1c";
        g.textAlign = "center";
        g.font = 'bold 20px "PingFang SC","Microsoft YaHei",sans-serif';
        g.fillText("有电危险", cx, top + 132);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const pw = w * 0.86, ph = (pw * 160) / 512;
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        plate.position.set(w * 0.47, h - 0.05 - ph / 2, 0.0205);
        pivot.add(plate);
        block(pivot, [w * 0.92, h * 0.42, 0.02], [w * 0.92 + 0.02, h * 0.42 + 0.07, 0.04], mat("#5a6066", { rough: 0.4 })); // 把手
      } }); // 客户原有的柜子：不贴飞奕标
    markProducts(X, cab, "DUTY-4-LIB", { 变频器: "变频器 × 2 · 冷冻泵 1#、2#" });
    // 顶上风扇（照片里柜顶装着一台散热风扇）：柜顶板下面、上线槽上方
    { const fg = new THREE.Group(), FY = H4 - 0.05, FZ = -D4 / 2 + 0.06;
      block(fg, [-0.05, FY - 0.045, FZ - 0.03], [0.05, FY + 0.045, FZ + 0.02], mat("#2b2f33", { rough: 0.5 }));
      cyl(fg, 0.04, 0.004, [0, FY, FZ + 0.022], mat("#8d949a", { rough: 0.35, metal: 0.6 }), { axis: "z", segments: 24 });
      for (let i = 0; i < 4; i++) block(fg, [-0.042, FY - 0.0015 + 0, FZ + 0.025], [0.042, FY + 0.0015, FZ + 0.027], mat("#8d949a", { rough: 0.35, metal: 0.6 })).rotation.z = (i * Math.PI) / 4;
      cab.g.add(fg); }
    // 底板上的通风格栅（照片最下面那块黑色格栅）
    block(cab.g, [-0.1, 0.021, -0.02], [0.1, 0.026, 0.12], mat("#1d2023", { rough: 0.6 }));
    cab.lay = {
      rail: 0.6 + 0.38, ductUp: 0.6 + 0.49, ductLow: 0.6 + 0.25, ductBot: 0.6 - 0.48, sideX: 0.35, // 导轨、上 / 下 / 底线槽中心 y，左右竖线槽中心 |x|
      vfdX: [-0.15, 0.15], vfdTop: 0.6 + 0.2055, vfdBot: 0.6 - 0.2715, vfdFront: -D4 / 2 + 0.03 + 0.012 + 0.432, lcdY: 0.6 + 0.2055 - 0.029, // 两台变频器（模型 2.47 倍：宽 0.27、高 0.477、深 0.432）
      x1Y: 0.6 - 0.38, fanY: H4 - 0.05,
      spot: [-0.178, 0.05], // 导轨上客户留的空位（x 从南到北）
    };
    DUTY4 = cab;
    // 柜门外每台变频器一组按钮（照 11-13 用户给的柜门照片，ctrl-parts.js 的 pumpStation）
    for (const [u, n] of [[0.3, 1], [0.7, 2]]) {
      const S = pumpStation(cab.pivot, [W4 * u, 0.52, 0.02], `${n}# 变频器`);
      S.update(0, { running: true });
      DUTY4_SW.push(S);
    }
    marking(wire)([[AX0 + 0.33, Y4 + H4, z], [AX0 + 0.33, YT, z], [TX_DUTY, YT, z]]);
    return;
  }
  if (n === 4) {
    const cab = cabinet({ fly: true, at: [AX0 + 0.325, 0, z], rotY: Math.PI / 2, w: 0.95, h: 2.2, d: 0.65, plate: ["一期配电室", "4# 柜"], logo: false, name: "配电室 4# 柜", near: true, interior: "DUTY-4" }); // 客户原有的柜子：不贴飞奕标
    markProducts(X, cab, "DUTY-4", { 变频器: "变频器 × 2 · 冷冻泵 / 冷却泵" });
    DUTY4 = cab;
    // 方案库里 4# 柜是客户原有的柜子：换一套不带飞奕模块（FQ31 / FQ22 那一排）的柜内布置，园区里照旧（11-10 01-2 查到：柜里本来就印着 FQ31，看的人会以为原来就装了我们的产品）
    const innerNow = cab.g.children.find((o) => o.name === "cabinet-interior-DUTY-4");
    if (innerNow) {
      const innerOld = buildCabinetInterior([0.95, 2.2, 0.65], "DUTY-4-OLD");
      innerOld.position.copy(innerNow.position);
      innerOld.visible = false;
      cab.g.add(innerOld);
      RETRO.push(innerNow);
      X.onFrame(() => innerOld.visible !== LIB.open && (innerOld.visible = LIB.open));
    } else console.warn("4# 柜：找不到柜内布置，方案库里照旧显示园区那套");
    // 柜门外每台变频器一个转换开关（11-10 用户：「一个变频器对应箱子外部一个切换按钮」，照 04 的柜门操作单元）：门上电表下面左右各一套
    for (const [u, n] of [[0.3, 1], [0.7, 2]]) {
      const S = pumpStation(cab.pivot, [0.95 * u, 0.58, 0.02], `${n}# 变频器`);
      S.update(0, { running: true });
      DUTY4_SW.push(S);
    }
    const g = piece("电表", cab.pivot); // 柜门外 3 块电表（随门开合）
    g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
    g.userData.lift = 0;
    g.add(meterRow(3));
    g.userData.tag = tag(g, `电表 · 两栋楼总功率 <b data-screen="kw"></b>`, [0, 0.22, 0.05]);
  } else {
    shellCabinet([AX0, z - 0.475], [AX0 + 0.65, z + 0.475], 2.2, "x", `配电室 ${n}# 柜`, [AX0 + 0.35, 2.45, z]);
    if (n === 5) {
      const g = piece("电表");
      g.position.set(AX0 + 0.665, 2.2 * 0.42, z);
      g.rotation.y = Math.PI / 2;
      g.userData.lift = 0;
      g.add(meterRow(3));
    }
  }
  marking(wire)([[AX0 + 0.33, 2.2, z], [AX0 + 0.33, YT, z], [TX_DUTY, YT, z]]);
});
block(world, [AX0, 1.83, -2.4], [AX0 + 0.18, 2.05, -2.12], SHELL); // 8# 箱
label(world, "8# 箱", [AX0 + 0.1, 2.25, -2.26], "tag tag-dim");

// ---------- 东北角集水井：井内吊投入式液位传感器，信号线接东墙上的 4G 模块箱 ----------
// 井口一圈 0.35 m 高的混凝土井沿（展示用，代替地面以下的井身），井里是半透明的水面，液位传感器挂在东侧井沿上、吊进水里
const PIT = [-3.65, 2.95, -2.15, 4.45], CURB = 0.35;
for (const [x0, z0, x1, z1] of [[PIT[0], PIT[1], PIT[2], PIT[1] + 0.08], [PIT[0], PIT[3] - 0.08, PIT[2], PIT[3]], [PIT[0], PIT[1], PIT[0] + 0.08, PIT[3]], [PIT[2] - 0.08, PIT[1], PIT[2], PIT[3]]]) block(world, [x0, 0, z0], [x1, CURB, z1], MAT.conc);
block(world, [PIT[0] + 0.08, 0, PIT[1] + 0.08], [PIT[2] - 0.08, 0.2, PIT[3] - 0.08], new THREE.MeshStandardMaterial({ color: "#3d7f95", transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }));
label(world, "集水井", [-2.9, 0.6, 3.7], "tag tag-dim");
const LEVEL = marking(sensor)("level", { drop: 0.15 }, [PIT[2] - 0.04, CURB, 3.7], null, "集水井 液位");
{
  const cab = cabinet({ fly: true, at: [-2.1, 1.0, 3.7], rotY: -Math.PI / 2, w: 0.4, h: 0.5, d: 0.2, plate: ["液位", "4G 模块"], name: "集水井 4G 模块箱", near: true, interior: "SUMP-4G" });
  markProducts(X, cab, "SUMP-4G");
  RETRO.push(cab.g, cyl(world, 0.008, 0.18, [-2.1, 1.59, 3.82], MAT.dark, { segments: 8 })); // 4G 天线
  marking(wire)([LEVEL.exit, [-2.08, LEVEL.exit[1], 3.7], [-2.08, 0.8, 3.7], [-2.08, 0.8, 3.82], [-2.08, 1.0, 3.82]]);
}
// 补水：自来水从东墙穿进来贴地走，过补水表后竖直往上，穿过 B1 顶板和各层楼板，一直上到 4F 顶板（不接机房里的管子）
pipe(world, [[-2.0, 0.3, 2.3], [-3.4, 0.3, 2.3], [-3.4, ROOF - 0.1, 2.3]], 0.035, "#58b7e6");
sensor("waterMeter", { pipeBelow: 0.2, pipeAbove: 0.2 }, [-2.7, 0.3, 2.3], Q(0, 0, -Math.PI / 2), "补水表");
{
  const g = piece("热量表");
  g.position.set(RS[0], HY, -1.0); // 供水总管去供水立管的那段（两边没有别的总管）
  inlineHeatMeter(g, [0, 0, 0], "z", R);
  g.userData.tag = tag(g, `热量表 · 冷量 <b data-screen="hm"></b>`, [0, 0.45, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}

// ---------- 屋面：4 台冷却塔（照一期），进水总管在塔前、出水总管在塔后 ----------
// 冷却回水管从 B1 上来接进水总管；每台塔一根进水立管（带进水阀）翻过塔顶，分两路落进两侧布水槽；塔出水 → 出水总管 → 下到 B1 冷却塔出水管。
// 1#2#、3#4# 塔各一个集水盘温度（插在 2#、4# 塔出水管刚出塔处）；塔组西边两台冷却塔控制柜，屋面桥架把风机线、传感器线收进柜里。
const TGZ = 1.0, TWID = 1.7, TH = 2.1;
const YIN = ROOF + 0.45, YOUT = ROOF + 0.16 + 0.13 * TH * 0.6, YTOP = ROOF + 2.35;
const ZIN = TGZ + 1.3, ZOUT = TGZ - 1.3, RT = 0.08;
const ROOF_TRAY_Z = -1.5, YR = ROOF + 0.14;
const TOWERS = [-5.4, -8.0, -10.6, -13.2].map((tx, i) => {
  block(world, [tx - 0.95, ROOF, TGZ - 1.05], [tx + 0.95, ROOF + 0.16, TGZ + 1.05], MAT.conc);
  const grp = turned(tx, TGZ, ROOF + 0.16);
  const t = coolingTower(grp, [0, 0, 0], { w: TWID, d: TWID, h: TH });
  const tagObj = label(world, `冷却塔 ${i + 1}#`, [tx, ROOF + 2.8, TGZ], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.3, 0.6, 1], dist: 6, tag: tagObj });
  const rx = tx + 0.72, drop = ROOF + 0.16 + t.top + 0.1, bz = TWID / 2 - 0.2;
  pipe(world, [[rx, YIN, ZIN], [rx, YTOP, ZIN], [rx, YTOP, TGZ - bz], [rx, drop, TGZ - bz]], RT, COOL_R);
  pipe(world, [[rx, YTOP, TGZ + bz], [rx, drop, TGZ + bz]], RT, COOL_R);
  tee(world, [rx, YIN, ZIN], COOL_R, R);
  tee(world, [rx, YTOP, TGZ + bz], COOL_R, RT);
  valve([rx, ROOF + 1.2, ZIN], "y", `冷却塔 ${i + 1}# 进水阀`, { pipeR: RT });
  const ox = tx + TWID / 2 + 0.22;
  pipe(world, [[tx + TWID / 2 + 0.05, YOUT, TGZ], [ox, YOUT, TGZ], [ox, YOUT, ZOUT]], RT, COOL_S);
  tee(world, [ox, YOUT, ZOUT], COOL_S, R);
  // 风机电源线：屋面桥架 → 塔底
  marking(wire)([[tx, YR, ROOF_TRAY_Z], [tx, YR, TGZ - 1.12], [tx, ROOF + 0.3, TGZ - 1.12], [tx, ROOF + 0.3, TGZ - TWID / 2 + 0.01]]); // 接进塔底侧板
  return { ...t, g: grp, tx, ox };
});
[[1, "1#2# 冷却塔集水盘温度"], [3, "3#4# 冷却塔集水盘温度"]].forEach(([i, name]) => {
  const x = TOWERS[i].ox, z = TGZ - 0.5;
  const { exit } = sensor("temperature", {}, [x, YOUT + RT, z], Q(0, Math.PI / 2, 0), name, "温度传感器");
  marking(wire)([exit, [x, ROOF + 0.7, z], [x, ROOF + 0.7, ROOF_TRAY_Z], [x, YR, ROOF_TRAY_Z]]);
});
const XIN = TOWERS[3].tx + 0.72, XOUT = TOWERS[3].ox;
pipe(world, [[XW, HY, Z.CW], [-2.45, HY, Z.CW], [-2.45, YIN, Z.CW], [-2.45, YIN, ZIN], [XIN - 0.3, YIN, ZIN]], R, COOL_R);
cap([XW - 0.02, HY, Z.CW], "x", COOL_R), cap([XIN - 0.32, YIN, ZIN], "x", COOL_R);
pipe(world, [[XOUT - 0.3, YOUT, ZOUT], [-2.75, YOUT, ZOUT], [-2.75, YOUT, Z.TW], [-2.75, HY, Z.TW], [CWP[2].gx - 0.3, HY, Z.TW]], R, COOL_S);
cap([XOUT - 0.32, YOUT, ZOUT], "x", COOL_S), cap([CWP[2].gx - 0.32, HY, Z.TW], "x", COOL_S);
label(world, "冷却塔进水总管", [-3.6, ROOF + 0.85, ZIN], "tag tag-dim");
label(world, "冷却塔出水总管", [-3.6, ROOF + 0.75, ZOUT], "tag tag-dim");
// 屋面桥架（贴屋面）和两台冷却塔控制柜（户外落地，800×600×250，柜内按一期制冷图纸 4、5）
MARK = true; // 屋面桥架、冷却塔控制柜、最不利末端：群控加装件
mark(block(world, [-17.5, ROOF, ROOF_TRAY_Z - 0.1], [TOWERS[0].tx + 0.1, ROOF + 0.012 + 0.1, ROOF_TRAY_Z + 0.1], TRAY));
mark(label(world, "冷却塔线缆桥架", [-15.6, ROOF + 0.4, ROOF_TRAY_Z], "tag tag-dim"));
[-16.4, -17.3].forEach((x, i) => {
  const cab = cabinet({ fly: true, at: [x, ROOF + 0.45, -2.4], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["冷却塔", "控制柜"], name: `冷却塔 ${i + 1}# 控制柜`, near: true, tagY: i * 0.24, interior: `P1T-${i + 1}` });
  markProducts(X, cab, `P1T-${i + 1}`);
  mark(cab.g);
  wire([[x, ROOF + 0.45, -2.4], [x, YR, -2.4], [x, YR, ROOF_TRAY_Z]]);
});
// 最不利末端：供回水立管在屋面收头（管帽），管头外壁贴片式温度传感器，旁边一台采集柜（24V 电源 + FQ31 + 温度采集模块）
for (const [[x, z], name] of [[RS, "最不利末端供水温度"], [RR, "最不利末端回水温度"]]) {
  cyl(world, R * 1.25, 0.08, [x, RISER_TOP + 0.04, z], MAT.steel, { segments: 20 });
  sensor("surface", { pipeRadius: R }, [x, ROOF + 0.3, z], Q(0, -Math.PI / 2, 0), name);
}
{
  const cab = cabinet({ fly: true, at: [-4.6, ROOF + 0.45, -2.5], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["最不利末端", "温度采集柜"], name: "最不利末端温度采集柜", near: true, interior: "WT-1" });
  markProducts(X, cab, "WT-1");
  mark(cab.g);
  wire([[RS[0] - R - 0.01, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, -2.5], [-4.6, ROOF + 0.45, -2.5]]);
  wire([[RR[0] - R - 0.01, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, -2.5], [-4.5, ROOF + 0.45, -2.5]]);
}
MARK = false;

// ---------- 1F、2F：组合式空调箱 ----------
// 表冷段接管朝 +z：供水从供水立管往西出、沿组空前方 z = -0.2 走到表冷段正前方再接入；回水高一层，沿同一走廊回到回水立管
const AHUS = [0, 1].map((i) => {
  const y = FLOORS[i];
  const A = ahu(world, [-9, y, -1.2]);
  if (!i) A.tagObj = label(A.g, "组合式空调箱", [0, 2.1, 0], "tag tag-main");
  focusable(A.g, { dir: [0.3, 0.4, 1], dist: 4.5, tag: A.tagObj });
  const ys = y + 0.6, yr = y + 1.2;
  pipe(world, [[RS[0], ys, RS[1]], [-4.4, ys, RS[1]], [-4.4, ys, -0.2], [A.coil.sup[0], ys, -0.2], A.coil.sup], RB, SUP);
  pipe(world, [A.coil.ret, [A.coil.ret[0], yr, -0.2], [RR[0], yr, -0.2], [RR[0], yr, RR[1]]], RB, RET);
  tee(world, [RS[0], ys, RS[1]], SUP, R);
  tee(world, [RR[0], yr, RR[1]], RET, R);
  // 送风：送风段 → 上翻到吊顶 → 往前两个散流器；回风：吊顶 → 混合段
  duct(world, [[-6.9, y + 1.1, -1.2], [-6.3, y + 1.1, -1.2], [-6.3, y + 2.7, -1.2], [-6.3, y + 2.7, 1.9]], [0.6, 0.4]);
  for (const z of [0.4, 1.5]) {
    block(world, [-6.6, y + 2.47, z - 0.3], [-6.0, y + 2.5, z + 0.3], MAT.dark);
    AIRS.push(airFlow([-6.3, y + 2.47, z], { width: 0.5, dir: [1, 0, 0], drop: 1.8 }));
  }
  duct(world, [[-11.1, y + 1.1, -1.2], [-11.8, y + 1.1, -1.2], [-11.8, y + 2.75, -1.2], [-11.8, y + 2.75, 1.2]], [0.5, 0.35], "#e7ebec");
  block(world, [-12.05, y + 2.545, 0.85], [-11.55, y + 2.575, 1.35], MAT.dark); // 回风口
  return A;
});

// ---------- 3F、4F：客房风机盘管 + F18G ----------
// 4F 客房：F18G 旁边一个酒店插卡取电开关。演示循环（点卡槽也能手动插 / 拔）：
//   插卡 → F18G 得电、屏幕亮（「已得电 · 正在开机」）→ 1.4 秒后温控器自动开空调（「自动开机 · 制冷 26 ℃」），风盘才转、出风、水路流动；
//   拔卡 → 断电，屏幕灭、风盘停（11-10 用户：插卡后要体现温控器得电并自动开空调，不是一上电风盘就转）
// 11-11 用户：演示里只看得到上电、看不出自动开空调 —— 原来按钮镜头只框温控器和卡槽，吊顶风盘出风不在画面里。
//   改成：按钮从「拔卡」开始放一遍，镜头同时框住温控器、插卡开关和吊顶风盘；墙上一块步骤牌写当前是哪一步；得电到自动开机拉长到 2 秒，看得清两步
const CARD = { in: true, t: 1, timer: 0, period: 7, since: 9, on: true, AUTO: 2.0 };
const FCU_ON = (i) => i === 2 || CARD.on;
const CARD_CAM = { pos: [-5.9, FLOORS[3] + 2.0, 1.6], target: [-6.25, FLOORS[3] + 1.85, -2.85] }; // 4F：温控器、插卡开关（墙上 1.3 m）和吊顶风盘出风口（2.7 m）同框
const FCUS = [2, 3].map((i) => {
  const y = FLOORS[i];
  hotelRoom(world, -11.2, y, -3, { floor: [AX0 + 11.2, 9.2, 7.5], partition: null, lounge: { dx: -4.0, dz: 2.6 }, wardrobe: false }); // 11-10 用户：别「场景里套场景」，木地板、墙裙、墙布铺满整层（x AX0～-2，前沿留 0.3 m 楼板边；进深 7.5：地板中心 z 0.75 落在方案库 rooms 保留区里，虚化时跟着家具一起留下），不要隔墙；沙发往西摆开。留空：4G 温湿度 x -8.2～-7.4、F18G / 插卡 x -6.7～-6.2；衣柜不画：从南边看会挡住 F18G；立管在 z -2.8 以前，不碰墙布
  const F = ceilingFcu(world, [-5.55, y, -2.65]);
  F.led.material.emissiveIntensity = 2;
  const air = airFlow(F.outlet);
  F.air = air;
  const yp = F.supPort[1], circuit = `fcu-${i}`;
  // 接管朝 +x：供水沿后墙 z = -2.8 直通供水立管；回水在 z = -2.5，往前绕到回水立管。风盘停了这两段支管变灰、不流动
  pipe(world, [F.supPort, [RS[0], yp, F.supPort[2]]], 0.05, SUP, { circuit });
  pipe(world, [F.retPort, [-4.5, yp, F.retPort[2]], [-4.5, yp, RR[1]], [RR[0], yp, RR[1]]], 0.05, RET, { circuit });
  X.flowing(circuit, () => FCU_ON(i));
  tee(world, [RS[0], yp, RS[1]], SUP, R);
  tee(world, [RR[0], yp, RR[1]], RET, R);
  pipe(world, [F.drain, [-4.85, y + 2.6, -2.7], [-4.85, y + 2.6, -2.2], [-3.15, y + 2.6, -2.2]], 0.025, DRAIN);
  tee(world, [-3.15, y + 2.6, -2.2], DRAIN, 0.035);
  const g = piece("F18G");
  g.position.set(-6.5, y + 1.3, -2.99);
  if (i !== 3) g.add(X.product("F18G", 1.6));
  if (i === 3) {
    g.userData.tag = tag(g, `F18G <b data-screen="f18"></b>`, [0, 0.32, 0.05]);
    // 温控器屏幕：盖住模型上印的液晶区，亮屏时背光 + 读数，灭屏时整块暗下去
    const cv = document.createElement("canvas");
    cv.width = 360, cv.height = 252;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const model = X.product("F18G", 1.6);
    g.add(model);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.visible = false;
    g.add(scr);
    // 模型是异步加载的：加载完后量出正面，屏幕贴在正面上，盖住模型上印的液晶区（液晶区约占宽 88%、高 62%，中心在离顶 35% 处）
    F.fitScreen = () => {
      g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(model);
      if (b.isEmpty()) return false;
      b.translate(g.position.clone().negate());
      const W = b.max.x - b.min.x, H = b.max.y - b.min.y;
      scr.scale.set(W * 0.88, H * 0.62, 1);
      scr.position.set((b.min.x + b.max.x) / 2, b.max.y - H * 0.353, b.max.z + 0.0008);
      scr.visible = true;
      F.card.k.position.y = g.position.y + (b.min.y + b.max.y) / 2; // 卡槽和温控器并排、中心同高
      return true;
    };
    // F.screen(state)：0 断电（暗屏）、1 刚得电（亮屏、空调还没开）、2 自动开机后（制冷 26 ℃）
    F.screen = (state) => {
      const on = state === 2;
      const c = cv.getContext("2d");
      c.fillStyle = state ? "#d9f1ff" : "#3a3f43";
      c.fillRect(0, 0, 360, 252);
      if (state === 1) {
        c.fillStyle = "#16242e";
        c.textBaseline = "alphabetic";
        c.font = "bold 44px sans-serif";
        c.fillText("已通电", 16, 96);
        c.font = "28px sans-serif";
        c.fillText("空调 关 → 自动开机…", 16, 160);
        c.fillText("室内温度 29℃", 16, 220);
      }
      if (on) {
        c.fillStyle = "#16242e";
        c.textBaseline = "alphabetic";
        c.font = "26px sans-serif";
        c.fillText("空调 开", 16, 38);
        c.fillText("室内温度 29℃", 196, 38);
        c.fillText("设定", 16, 120);
        c.font = "bold 120px sans-serif";
        c.fillText("26", 92, 172);
        c.font = "bold 48px sans-serif";
        c.fillText("℃", 244, 172);
        c.font = "26px sans-serif";
        c.fillText("❄ 制冷    风速 自动", 16, 232);
      }
      tex.needsUpdate = true;
    };
    F.screen(2);
    // 插卡取电开关：白色面板 + 卡槽，房卡从上往下插进去
    const k = new THREE.Group();
    k.position.set(-6.36, y + 1.3, -2.99);
    world.add(k);
    // 面板下半截厚、上半截薄：卡从下半截顶上的槽口插进去，下半截挡住插进去的部分，上半截前面露出卡头
    const PLATE = mat("#f4f4f1", { rough: 0.4 });
    block(k, [-0.043, -0.043, 0], [0.043, 0.012, 0.012], PLATE);
    block(k, [-0.043, 0.012, 0], [0.043, 0.043, 0.003], PLATE);
    block(k, [-0.03, 0.011, 0.003], [0.03, 0.0125, 0.0115], MAT.dark); // 卡槽口
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), new THREE.MeshStandardMaterial({ color: "#3fd27a", emissive: "#3fd27a", emissiveIntensity: 1.5 }));
    lamp.position.set(0, -0.028, 0.0125);
    k.add(lamp);
    const card = new THREE.Group();
    k.add(card);
    // 卡片贴在面板表面后面（z 比面板正面浅），插进去的部分被面板挡住，只露出上面一截
    block(card, [-0.027, 0, 0.004], [0.027, 0.085, 0.006], mat("#ffffff", { rough: 0.35 }));
    block(card, [-0.027, 0.06, 0.0061], [0.027, 0.085, 0.0063], mat("#b8892f", { rough: 0.4 })); // 卡面的酒店标识条
    F.card = { card, lamp, k };
    const cardTag = tag(k, `插卡取电 <b data-screen="card"></b>`, [0, 0.16, 0.05]);
    const stepTag = tag(world, `<b data-screen="cardstep"></b>`, [-5.95, y + 2.05, -2.85]); // 步骤牌：温控器和吊顶风盘之间
    X.onFrame(() => (stepTag.userData.hidden = LIB.open)); // 只给园区的插卡演示用；方案库里不出（第 6 条是平台远程关风盘，没人拔卡，这句话会说错）
    focusable(k, { dir: [0.15, 0.1, 1], dist: 0.7, tag: cardTag, action: () => ((CARD.in = !CARD.in), (CARD.timer = 0)) });
  }
  focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, tag: g.userData.tag });
  return F;
});
drainRiser(world, [-3.15, -2.2], FLOORS[3] + 2.6);
{
  const g = piece("4G温湿度");
  g.position.set(-3.4, ROOF, 1.6);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  // 24V 供电线（11-06 用户：4G 温湿度除了能效检测用电池款，其他都要 24V 供电）：旁边最不利末端温度采集柜里的 24V 电源 →
  //   柜底出线、顺柜腿下到屋面 → 贴屋面走到立杆 → 顺立杆上到机身底边正中的出线口。画在 4G 温湿度件上，方案里没有它时一起不显示
  const P = (x, y, z) => [x + 3.4, y - ROOF, z - 1.6];
  pipe(g, [P(-4.35, ROOF + 0.45, -2.45), P(-4.35, ROOF + 0.015, -2.45), P(-4.35, ROOF + 0.015, 1.635), P(-3.4, ROOF + 0.015, 1.635), P(-3.4, ROOF + 1.355, 1.635), P(-3.4, ROOF + 1.355, 1.672), P(-3.4, ROOF + 1.39, 1.672)], 0.006, "#1e2124");
  label(g, "24V 供电（取自温度采集柜）", P(-4.35, ROOF + 0.25, -0.4), "tag tag-dim");
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}

// B / C 楼的设备：下面每帧动画、园区面板要用，轻量打开时都是空的（B / C 楼不建，见开头 LITE）
const ODUS = [], SPLIT_ODUS = [], SPLITS = [], CAB_DOORS = [];
let MEET3 = null, PIR3 = null, DOOR3 = null, FAULTY = null; // 3F 会议室的天花机、人在传感器、门（演示用）；屋面 2 号外机（模拟故障）
if (!LITE) { // B 楼、C 楼（到「动画」之前）
// ================= B 楼 =================
// ---------- 多联机外机：顶出风；正面下部是电控舱，S75G 装在里面，舱门铰在左边（点外机开 / 关舱门） ----------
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
function floorRefrig(i, from, zm = -2.6) {
  const yc = FLOORS[i] + 2.95, yt = FLOORS[i] + 2.85; // 主管在吊顶上方，到天花机背后再落到机顶接口
  refrig([...from, [CAS_MEET[0], yc, zm], [CAS_MEET[0], yc, CAS_MEET[1] - 0.3], [CAS_MEET[0], yt, CAS_MEET[1] - 0.3]]);
  refrig([[CAS_MAIN[0], yc, zm], [CAS_MAIN[0], yc, CAS_MAIN[1] - 0.3], [CAS_MAIN[0], yt, CAS_MAIN[1] - 0.3]]);
  refTee([CAS_MAIN[0], yc, zm]);
}

// ---------- 各层：隔间会议室（玻璃隔断、吊顶、人在传感器）+ 大开间，各一台天花机 ----------
const GLASS = new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
FLOORS.forEach((y, i) => {
  const top = y + 3.05;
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
    focusable(g, { dir: [0.3, -0.45, 1], dist: 1.2, tag: tag(g, "人在传感器", [0, -0.22, 0]) });
    if (i === 2) PIR3 = g;
  }
  // 大开间办公
  for (const x of [3.6, 5.8]) officeDesk(world, x, y, 0.4);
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
FAULTY = ODUS[3]; // 屋面 2 号外机（前排第 2 台；ODUS 前两台是 1F、2F 室内外机）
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

// ================= C 楼 =================
// 分体机外机都放在西墙外每层一个的空调外机平台上（混凝土板 + 栏杆），冷媒管穿西墙进室内
const CREAM = mat("#efe8d6", { rough: 0.5 }), IVORY = mat("#f6f3ea", { rough: 0.45 });
function splitOdu(y, cz) {
  const px0 = CX0 - 0.2 - 0.85, px1 = CX0 - 0.2;
  block(world, [px0, y - 0.1, cz - 0.6], [px1, y, cz + 0.6], MAT.conc); // 外机平台
  for (const z of [cz - 0.58, cz + 0.58]) block(world, [px0, y, z - 0.02], [px0 + 0.03, y + 0.9, z + 0.02], MAT.steel);
  block(world, [px0, y + 0.88, cz - 0.6], [px0 + 0.03, y + 0.92, cz + 0.6], MAT.steel); // 栏杆
  const o = outdoorUnit(world, [px1 - 0.3, y + 0.06, cz], { w: 0.8, h: 0.55, d: 0.3, rotY: -Math.PI / 2 });
  SPLIT_ODUS.push(o);
  return [px1 - 0.3, y + 0.28, cz + 0.42]; // 外机接管口（+z 侧板）
}
// 1F、2F 柜机：上段出风百叶 + 显示窗，下段奶白色前面板（可开，里面装 FD01G 和主板）
function floorCabinetAc([x, y, z], i) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  world.add(g);
  const W = 0.5, D = 0.32, H = 1.75, ys = 1.05;
  // 机身：上段实心；下段是空腔（背板、两侧、底板），开了前面板能看到里面
  block(g, [-W / 2, ys, -D / 2], [W / 2, H, D / 2 - 0.02], IVORY);
  block(g, [-W / 2, 0, -D / 2], [W / 2, 0.04, D / 2 - 0.02], IVORY);
  for (const x of [-W / 2, W / 2 - 0.015]) block(g, [x, 0, -D / 2], [x + 0.015, ys, D / 2 - 0.02], IVORY);
  block(g, [-W / 2 + 0.03, 1.38, D / 2 - 0.02], [W / 2 - 0.03, H - 0.05, D / 2 - 0.005], mat("#2a2e33")); // 出风口
  for (let k = 0; k < 3; k++) block(g, [-W / 2 + 0.035, 1.42 + k * 0.1, D / 2 - 0.01], [W / 2 - 0.035, 1.47 + k * 0.1, D / 2 + 0.02], IVORY); // 导风百叶
  block(g, [-W / 2, ys, D / 2 - 0.02], [W / 2, 1.38, D / 2], IVORY); // 上段面板
  block(g, [-0.09, 1.22, D / 2], [0.09, 1.27, D / 2 + 0.004], new THREE.MeshStandardMaterial({ color: "#10233a", emissive: "#ff7a2a", emissiveIntensity: 0.25 })); // 显示窗
  block(g, [-W / 2, 0, -D / 2], [W / 2, ys, -D / 2 + 0.02], mat("#2c3034")); // 下段背板（深色内衬，原来和奶白背板的正面重合会闪）
  // 下段里（照现场照片）：上沿一块奶白色塑料托板，FD01G 横装在上面，4 个插座在底边；下面一只灰色钣金电控盒：
  // 左边米白色主板（一排黑色继电器、白 / 红插座、电解电容、黄色变压器），右边黑色接线端子排和接触器，左下黑色风机电容（4μF 450V）；
  // 线都收进底部黑色线槽
  const zb = -D / 2 + 0.022; // 背板正面再往前 2 毫米，器件底面不和背板重合
  const at = (x0, y0, x1, y1, z0, z1, m) => block(g, [x0, y0, zb + z0], [x1, y1, zb + z1], m);
  at(-W / 2 + 0.015, ys - 0.2, W / 2 - 0.015, ys - 0.02, 0, 0.03, CREAM); // FD01G 托板
  const f = piece("FD01G", g);
  f.position.set(0.03, ys - 0.175, zb + 0.03);
  f.userData.lift = 0;
  f.add(X.product("FD01G", 1.6));
  if (!i) f.userData.label = tag(f, "FD01G 分体空调智能控制器", [0, 0.12, 0.08]);
  const GREY = mat("#9ea4a8", { rough: 0.5, metal: 0.4 }), PCBC = mat("#ece6d2", { rough: 0.6 }), BLK = mat("#1d2023", { rough: 0.5 });
  at(-0.21, 0.24, 0.21, 0.74, 0, 0.012, GREY); // 电控盒底板
  for (const x of [-0.21, 0.2]) at(x, 0.24, x + 0.01, 0.74, 0, 0.05, GREY); // 两侧翻边
  at(-0.18, 0.5, 0.04, 0.72, 0.012, 0.018, PCBC); // 主板
  for (let k = 0; k < 6; k++) at(-0.12 + k * 0.026, 0.65, -0.1 + k * 0.026, 0.69, 0.018, 0.045, BLK); // 继电器
  at(-0.12, 0.7, -0.05, 0.715, 0.018, 0.03, mat("#f1f1ee")); // 白色排插
  at(-0.03, 0.695, -0.015, 0.715, 0.018, 0.03, mat("#b8423a")); // 红色插座
  for (const [x0, y0] of [[-0.075, 0.535], [-0.055, 0.535]]) at(x0, y0, x0 + 0.014, y0 + 0.012, 0.018, 0.028, mat("#d24a3c"));
  at(-0.17, 0.66, -0.14, 0.7, 0.018, 0.05, mat("#3a3e42")); // 左上电源座
  at(-0.165, 0.57, -0.14, 0.6, 0.018, 0.04, mat("#d9b03a")); // 变压器
  for (const [cx, cy, r] of [[-0.11, 0.6, 0.009], [-0.08, 0.6, 0.007], [-0.04, 0.57, 0.007], [0.0, 0.56, 0.006], [0.02, 0.6, 0.005]]) cyl(g, r, 0.025, [cx, cy, zb + 0.031], BLK, { axis: "z", segments: 14 });
  at(-0.03, 0.62, 0.02, 0.645, 0.018, 0.024, mat("#3a3e42")); // 主控芯片
  at(0.06, 0.64, 0.19, 0.69, 0.012, 0.035, BLK); // 接线端子排
  for (let k = 0; k < 7; k++) at(0.068 + k * 0.017, 0.665, 0.078 + k * 0.017, 0.7, 0.035, 0.038, mat("#c9a13b", { metal: 0.6 }));
  at(0.07, 0.5, 0.13, 0.58, 0.012, 0.05, BLK); // 接触器
  at(0.14, 0.45, 0.19, 0.51, 0.012, 0.04, BLK);
  at(0.15, 0.462, 0.18, 0.478, 0.04, 0.042, mat("#efe6c6")); // 白色接线座
  at(-0.17, 0.33, -0.08, 0.38, 0.012, 0.04, BLK); // 风机电容
  at(-0.15, 0.35, -0.1, 0.36, 0.04, 0.041, mat("#e8e8e4"));
  at(-0.2, 0.25, 0.2, 0.29, 0.012, 0.045, BLK); // 底部线槽
  // 主板 → 端子 / 电容 / 线槽的线束
  const w = (pts, c) => pipe(g, pts.map(([x, y, z]) => [x, y, zb + z]), 0.0025, c);
  w([[-0.1, 0.65, 0.05], [-0.1, 0.6, 0.06], [-0.15, 0.5, 0.06], [-0.15, 0.38, 0.06]], "#e07a2a");
  w([[-0.07, 0.65, 0.05], [-0.07, 0.48, 0.06], [-0.07, 0.29, 0.06]], "#c83a2c");
  w([[-0.04, 0.65, 0.05], [-0.04, 0.47, 0.065], [-0.04, 0.29, 0.065]], "#2f6fd8");
  w([[0.0, 0.7, 0.05], [0.0, 0.72, 0.055], [0.12, 0.72, 0.055], [0.12, 0.7, 0.04]], "#c83a2c");
  w([[-0.02, 0.72, 0.05], [0.16, 0.72, 0.06], [0.16, 0.7, 0.04]], "#d9dbdc");
  w([[0.02, 0.55, 0.05], [0.04, 0.5, 0.06], [0.04, 0.29, 0.06]], "#1d2023");
  w([[0.1, 0.64, 0.05], [0.1, 0.58, 0.055]], "#1d2023");
  w([[0.17, 0.64, 0.05], [0.17, 0.51, 0.05]], "#3aa35a");
  // FD01G 接线：底边 4 个插座出线，沿托板下沿往左并成一束，过左边白色线卡往下进主板左上角
  const fy = ys - 0.18, fz = 0.04;
  [[0.09, "#d8a428"], [0.07, "#f2f2ee"], [0.05, "#c83a2c"], [0.12, "#1d2023"]].forEach(([fx, c], k) => {
    const yy = fy - 0.008 - k * 0.004;
    w([[fx, fy + 0.01, fz], [fx, yy, fz + 0.004 * k], [-0.17 + k * 0.004, yy, fz + 0.004 * k], [-0.17 + k * 0.004, 0.72, fz], [-0.155, 0.68, 0.05]], c);
  });
  at(-0.185, fy - 0.035, -0.145, fy - 0.025, 0.035, 0.06, mat("#f4f4f1")); // 线卡
  const lid = new THREE.Group();
  lid.position.set(-W / 2, 0.04, D / 2 - 0.02);
  g.add(lid);
  block(lid, [0.004, 0, 0], [W - 0.004, ys - 0.045, 0.02], CREAM);
  const rec = { g, lid, open: false, t: 0 };
  CAB_DOORS.push(rec);
  const entry = focusable(g, { dir: [0.25, 0.12, 1], dist: 1.4, lift: -0.05, action: () => ((rec.open = !rec.open), (entry.toggleOnly = rec.open)) });
  label(g, `${i + 1}F 柜机`, [0, H + 0.25, 0], "tag tag-dim");
  SPLITS.push({ led: null, air: airFlow([x, y + 1.5, z + D / 2 + 0.02], { width: 0.36, dir: [0, 0, 1], drop: 0.35, count: 4 }) });
  return g;
}
// 分体挂机（照参考图）：圆角长方体白色机身，正面平整，右侧圆形黑色显示屏（亮着显示 26℃），左下角小标；
// 底部一条灰色出风口和导风板。原点在背面中线，宽 0.9、高 0.3、深 0.2
function wallUnit([x, y, z]) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  world.add(g);
  const W = 0.9, H = 0.3, D = 0.2;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.045), mat("#f7f7f5", { rough: 0.35 }));
  body.position.set(0, 0.02, D / 2);
  body.castShadow = true;
  g.add(body);
  block(g, [-W / 2 + 0.03, -H / 2 + 0.02, D * 0.35], [W / 2 - 0.03, -H / 2 + 0.06, D + 0.002], mat("#4a4f54", { rough: 0.6 })); // 出风口
  const vane = block(g, [-W / 2 + 0.035, -0.012, 0], [W / 2 - 0.035, 0.012, 0.008], mat("#c9ccce", { rough: 0.4 })); // 导风板
  vane.position.set(0, -H / 2 + 0.05, D + 0.01);
  vane.rotation.x = -0.9;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d");
  c.fillStyle = "#0d0f12"; c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#f2f2f2"; c.font = "bold 50px sans-serif"; c.textAlign = "center"; c.fillText("26", 58, 80);
  c.font = "18px sans-serif"; c.fillText("℃", 96, 62);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const disp = new THREE.Mesh(new THREE.CircleGeometry(0.03, 40), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  disp.position.set(W * 0.3, 0.06, D + 0.0015);
  g.add(disp);
  block(g, [-W / 2 + 0.05, -0.04, D], [-W / 2 + 0.06, -0.03, D + 0.001], mat("#b9bdc0")); // 小标
  return { g, outlet: [x, y - H / 2 + 0.04, z + D + 0.02] };
}

// FD02G（照产品介绍页的渲染图）：竖向圆角机身，背部插脚插进墙面插座；正面上半白色、带一个三孔插座（挂机插头插这里），
// 下半一块黑色亮面小面板（红外发射窗），其余壳体白色，右侧一个小按键和指示灯。约 62 × 108 × 38 毫米，原点在背面中心
const FD_W = 0.062, FD_H = 0.108, FD_D = 0.038;
function fd02Plug(parent) {
  const g = new THREE.Group();
  parent.add(g);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(FD_W, FD_H, FD_D, 4, 0.01), new THREE.MeshStandardMaterial({ color: "#f6f6f4", roughness: 0.4 }));
  shell.position.z = FD_D / 2;
  g.add(shell);
  // 正面：上半白色面板（含插座区），下半黑色亮面
  // 正面下半的黑色亮面小面板（红外窗），其余壳体都是白色
  const glass = new THREE.Mesh(new RoundedBoxGeometry(FD_W - 0.008, FD_H * 0.4, 0.002, 3, 0.004), new THREE.MeshStandardMaterial({ color: "#0b0c0e", roughness: 0.08, metalness: 0.3 }));
  glass.position.set(0, -FD_H * 0.265, FD_D);
  g.add(glass);
  // 三孔插座：浅灰方形凹位 + 三个插孔
  block(g, [-0.019, 0.018, FD_D + 0.0025], [0.019, 0.05, FD_D + 0.003], mat("#eeeeec", { rough: 0.5 }));
  const hole = MAT.dark;
  block(g, [-0.001, 0.037, FD_D + 0.003], [0.001, 0.045, FD_D + 0.0032], hole);
  for (const s of [-1, 1]) {
    const h = block(g, [-0.001, -0.004, 0], [0.001, 0.004, 0.0002], hole);
    h.position.set(s * 0.008, 0.026, FD_D + 0.003);
    h.rotation.z = s * 0.6;
  }
  // 右侧按键和指示灯
  block(g, [FD_W / 2, 0.0, FD_D * 0.45], [FD_W / 2 + 0.0008, 0.012, FD_D * 0.62], mat("#b9bdc0"));
  block(g, [FD_W / 2, -0.008, FD_D * 0.5], [FD_W / 2 + 0.0008, -0.006, FD_D * 0.55], new THREE.MeshStandardMaterial({ color: "#3fd27a", emissive: "#3fd27a", emissiveIntensity: 1.4 }));
  return g;
}
[0, 1, 2, 3].forEach((i) => {
  const y = FLOORS[i];
  // 住宿房间：双人床 + 床头柜（靠后墙）、小茶几和两把椅子
  hotelRoom(world, 21.6, y, -3, { floor: [-3.75, 4.15, 6], desk: { dx: 2.45 }, wardrobe: false, lounge: false, partition: null }); // C 楼：西边有柜机 / 挂机、FD02G、茶几椅子，不画沙发、衣柜、隔墙
  block(world, [19.6, y, 0.2], [20.4, y + 0.45, 0.8], MAT.wood); // 茶几
  for (const x of [19.25, 20.75]) box(world, [0.5, 0.45, 0.5], [x, y + 0.22, 0.5], MAT.fabric);
  if (i < 2) {
    floorCabinetAc([18.5, y, -2.7], i);
    const port = splitOdu(y, -1.6);
    // 柜机背面下部出管，贴后墙往西穿西墙，到平台上再接外机侧面
    // 气管贴后墙走（z = -2.95），液管错开 6 厘米后仍在柜机背板后面
    refrig([[18.5, y + 0.25, -2.95], [17.45, y + 0.25, -2.95], [17.45, y + 0.25, -0.95], [port[0], y + 0.25, -0.95], [port[0], y + 0.25, port[2]]]);
  } else {
    const ws = wallUnit([19.3, y + 2.35, -3.0]);
    SPLITS.push({ air: airFlow(ws.outlet, { width: 0.7, dir: [0, 0, 1], drop: 1.4, count: 7 }) });
    focusable(ws.g, { dir: [0.2, -0.1, 1], dist: 2.2 });
    label(ws.g, `${i + 1}F 挂机`, [0, 0.4, 0.1], "tag tag-dim");
    const port = splitOdu(y, -1.6);
    refrig([[18.86, y + 2.3, -2.94], [17.45, y + 2.3, -2.9], [17.45, y + 0.25, -2.9], [17.45, y + 0.25, -0.95], [port[0], y + 0.25, -0.95], [port[0], y + 0.25, port[2]]]);
    // 墙上五孔插座 → 插着 FD02G → 挂机电源线插头插在 FD02G 上
    const sx = 19.92, sy = y + 2.24; // 插座就在挂机右侧旁边
    block(world, [sx - 0.043, sy - 0.043, -3.0], [sx + 0.043, sy + 0.043, -2.988], mat("#f4f4f1", { rough: 0.4 }));
    const fd = piece("FD02G");
    fd.position.set(sx, sy, -2.988);
    fd.userData.lift = 0;
    fd02Plug(fd);
    if (i === 3) fd.userData.label = tag(fd, "FD02G 分体空调智能控制器（插座上）", [0, 0.14, 0.05]);
    focusable(fd, { dir: [0.2, 0.15, 1], dist: 0.7, tag: fd.userData.label });
    // 挂机插头：白色插头插在 FD02G 正面插座上，电源线从插头往下绕一个弯再沿墙上到挂机右端
    const pz = -2.988 + FD_D;
    block(world, [sx - 0.013, sy + 0.017, pz + 0.003], [sx + 0.013, sy + 0.047, pz + 0.03], mat("#f2f2ef", { rough: 0.5 }));
    pipe(world, [[sx, sy + 0.032, pz + 0.03], [sx, sy + 0.032, pz + 0.045], [sx, sy - 0.09, pz + 0.045], [19.81, sy - 0.09, pz + 0.045], [19.81, y + 2.3, pz + 0.045], [19.74, y + 2.3, pz + 0.045]], 0.004, "#f2f2ef");
  }
});

} // if (!LITE)：B 楼、C 楼
// ---------- 动画 ----------
onFrame((dt, r, st) => {
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
    for (const [o, y] of w.attached) o.visible = w.h > y;
  }
  TOWERS.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  AIRS.forEach((air) => air(dt, true));
  SPLITS.forEach((sp) => sp.air(dt, true));
  SPLIT_ODUS.forEach((o) => o.rotors.forEach((r) => (r.rotation.z += 10 * dt)));
  CAB_DOORS.forEach((c) => ((c.t = ease(c.t, c.open ? 1 : 0, dt, 0.25)), (c.lid.rotation.y = -c.t * 1.7)));
  // 4F 房卡：每 5 秒自动插 / 拔一次；卡平滑滑进滑出（插到底后露出 2 厘米）
  if ((CARD.timer += dt) > CARD.period) (CARD.in = !CARD.in), (CARD.timer = 0);
  CARD.t = ease(CARD.t, CARD.in ? 1 : 0, dt, 0.18);
  CARD.since = CARD.in ? CARD.since + dt : 0; // 插卡（得电）后过了几秒
  CARD.on = CARD.in && CARD.since >= CARD.AUTO; // 温控器自动开空调：得电后 1.4 秒
  FCUS.forEach((F, k) => {
    const on = FCU_ON(k + 2);
    F.air(dt, on);
    F.led.material.emissiveIntensity = on ? 2 : 0;
    if (!F.card) return;
    if (!F.fitted) F.fitted = F.fitScreen();
    F.card.card.position.y = -0.035 + (1 - CARD.t) * 0.09; // 插到底：槽口上露出约 3 厘米；拔出：整张卡悬在槽口上方
    const cardLampMaterial = F.card.lamp.userData.preGhost ?? F.card.lamp.material;
    cardLampMaterial.emissiveIntensity = CARD.in ? 1.5 : 0;
    if (F.card.lampOn !== CARD.in) cardLampMaterial.color.set(CARD.in ? "#3fd27a" : "#4a4f52"), (F.card.lampOn = CARD.in);
    const scr = !CARD.in ? 0 : on ? 2 : 1;
    if (F.lit !== scr) F.screen(scr), (F.lit = scr);
  });
  ODUS.forEach((o) => {
    const bad = st.mode === 2 && st.fault && o === FAULTY;
    o.v = ease(o.v, bad ? 0 : 10, dt, 1.2);
    o.rotor.rotation.y += o.v * dt;
    o.t = ease(o.t, (st.mode === 2 ? o.open && o === FAULTY : o.open) ? 1 : 0, dt, 0.25); // 方案 2 没有 S75G，只开故障那台给 E51 看
    o.lid.rotation.y = -o.t * 1.9;
  });
  FAULTY?.tagObj.element.classList.toggle("tag-alarm", st.mode === 2 && st.fault);
});
CHLS.forEach((c, i) => X.running(c.g, () => CHL_ON(i), { on: "#35b56e" }));
PUMPS.forEach((p, k) => X.running(p.g, () => PUMP_ON(k), { on: "#2f6fd8" }));
TOWERS.forEach((t) => X.running(t.g, () => true));
AHUS.forEach((A) => X.running(A.g, () => true));
FCUS.forEach((F, k) => X.running(F.g, () => FCU_ON(k + 2)));
ODUS.forEach((o) => X.running(o.g, (r, st) => !(st.mode === 2 && st.fault && o === FAULTY)));
SPLIT_ODUS.forEach((o) => X.running(o.g, () => true));
EASTR = LITE ? null : mountEast(X, { FLOORS, GRADE, dropWall }); // D / E / F 楼：轻量打开不建
A_LIB = buildLibA(X, { only: URLQ.has("libAll") ? 0 : LITE ? LIB_SEQ : -1, world, // libAll：调试用，方案库 11 条全建（看各条之间的借用 __libA.deps()）
  CHLS, CHL_CABS, HDR, DUTY4, duty4Sw: DUTY4_SW, FLOORS, ROOF, AX0, Z, PUMPS, CHWP, CWP, PUMP_ON, FCUS, FCU_ON, CARD }); // 方案文件从 ctx 里拿：水泵（CHWP 冷冻泵 3 台）、客房风盘（FCUS：3F、4F，F18G 在上面）
DEVICES.push(...(EASTR?.devices ?? []));
if (!LITE) mountSensorDemo(X, { FLOORS, MEET3, PIR3, DOOR3 }); // B 楼「智能传感」演示

// ---------- 园区：底座 + 点楼号只看一栋楼（campus.js）。A / B / C 楼的演示面板在这里写，D / E / F 楼的在 campus-east.js ----------
// 物体按包围盒中心归楼：后排（z < -12）按 x 分 D / E / F，前排分 A / B / C
const zone = (x, z) => (z < -12 ? (x < -1.0 ? "D" : x < 13.35 ? "E" : "F") : x < -1.0 ? "A" : x < 15.7 ? "B" : "C");
const SHORT = {
  A: "冷水机组 + 冷却塔，组空 / 风盘 · W01G、FQ12",
  B: "屋面 8 台外机 + 天花机 · 门窗磁、人在传感器",
  C: "柜机 / 挂机 · FD01G、FD02G",
  D: "8 台风冷模块 + 水泵 + 四台柜 · W01G、FQ24",
  E: "门店 / 办公室 / 机房 · B25LG、FQ12",
  F: "阴凉库 / 档案库 / 仪器室 · W01P",
};
const BUILDINGS = [
  {
    id: "A", label: LBL_A, title: "A 楼 · 水机系统", dir: [0.3, 0.26, 1],
    sys: "B1 制冷机房（照外滩源一期：2 台离心机、冷冻 / 冷却泵各 3 台），屋面 4 台冷却塔；1–2F 组合式空调箱，3–4F 客房风机盘管 + F18G。3 台智能模块控制柜里 W01G + FQ12 做机房群控。",
    ops: [
      ["方案库 · 水系统（按索引）›", () => location.assign(`${location.pathname}?lib=1`)], // 完整的 01 不建方案库（见开头 LITE）：整页打开轻量的方案库
      ["看 B1 制冷机房", () => X.flyTo([-7.5, 6.0, 13.0], [-10.5, 1.2, 0.8])],
      ["看屋面冷却塔", () => X.flyTo([-4.5, 25.0, 11.5], [-9.3, 18.3, 0.6])],
      ["看组合式空调箱", () => X.flyTo([-6.0, 7.2, 6.0], [-9.0, 5.2, -1.0])],
      ["看 4F 客房插卡取电（自动开空调）", () => ((CARD.in = false), (CARD.timer = CARD.period - 1.6), X.flyTo(CARD_CAM.pos, CARD_CAM.target))], // 先拔卡，1.6 秒后插卡，从头看一遍
    ],
    rows: (r) => [["冷量", `${fmt(r.plantQ, 0)} kW`], ["机房 COP", fmt(r.plantCop, 2)], ["冷水机组", "1# 运行 · 2# 备用"], ["4F 客房", !CARD.in ? "已拔卡 · 断电" : CARD.on ? "插卡 · 温控器自动开空调" : "插卡 · 温控器得电"]],
  },
  { id: "B", label: LBL_B, title: "B 楼 · 多联机" }, // B 楼用 sensor-demo.js 原来的「智能传感」面板
  {
    id: "C", label: LBL_C, title: "C 楼 · 分体机", dir: [-0.45, 0.36, 1], // 从西南角看：西墙外的外机平台也看得见
    sys: "1F、2F 柜机，FD01G 装在柜机前面板里；3F、4F 挂机，墙上插座插 FD02G、挂机插头插在 FD02G 上；外机在西墙外的空调平台上。",
    ops: [
      ["看柜机里的 FD01G（打开前面板）", () => ((CAB_DOORS[0].open = true), X.flyTo([18.95, 5.55, -1.35], [18.5, 5.0, -2.6]))],
      ["看插座上的 FD02G", () => X.flyTo([19.65, 13.25, -2.25], [19.92, 13.09, -2.99])],
      ["看西墙外的外机平台", () => X.flyTo([13.8, 9.2, 4.5], [17.0, 6.4, -1.6])],
    ],
    rows: () => [["1F / 2F", "柜机 · FD01G 在面板里"], ["3F / 4F", "挂机 · FD02G 在插座上"], ["外机", "4 台 · 西墙外平台"]],
  },
  ...(EASTR?.huds ?? []),
].filter((b) => !LITE || b.id === "A").map((b) => ({ ...b, short: SHORT[b.id] })); // 轻量打开只有 A 楼
const CAMPUS = mountCampus(X, {
  GRADE, home: VIEW, zone, buildings: BUILDINGS, lite: LITE,
  bHud: document.querySelector(".demo-hud"),
  totals: (r) => [["接入设备", `${r.online} 台 · ${DEVICES.length} 类`], ["A 楼机房 COP", fmt(r.plantCop, 2)], ["全园区空调电功率", `${fmt(r.total, 0)} kW`]],
});
LIBUI = mountLibrary(X, { A: A_LIB, retro: RETRO, campus: CAMPUS, lite: LITE });
if (LITE) LIBUI.prehide(LIB_SEQ);
mountEquipmentNameplates(X, { library: LIB, enabled: () => [10, 12].includes(LIB.plan?.mode) });
mountCloudInteraction(X, { library: LIB, anchors: () => LIB.plan?.cloudAnchors?.() });
X.start();
// 网址带 lib=N：模型都加载完（连续 0.3 秒没有新的开始加载；最多等 10 秒）→ 进 A 楼、打开方案库第 N 条、镜头直接到位 → 下一帧淡出遮罩
if (LIB_VEIL) {
  const t0 = performance.now();
  const ready = () => {
    const now = performance.now();
    const idle = LOADS.done >= LOADS.total && now - LOADS.last > 300;
    if (!(idle && now - t0 > 200) && now - t0 < 10000) return void setTimeout(ready, 100);
    CAMPUS.setFocus("A", { instant: true });
    LIBUI.open(LIB_SEQ, { instant: true });
    veilProgress(true);
    Object.assign(window.__libBoot, { open: performance.now(), loads: `${LOADS.done} / ${LOADS.total}` });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      LIB_VEIL.classList.add("out");
      setTimeout(() => LIB_VEIL.remove(), 400);
    }));
  };
  ready();
}
