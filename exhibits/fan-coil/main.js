// 场景 10：风管机控制（2026-11-04 第五版）。两个方案各用一个场景：
// 方案 1「快速上云远程控制，支持日程」：一间办公室，一拖一（1 台外机 ↔ 1 台风管机内机）。进场时 B25LG 已装好；点「▶ 播放安装接线演示」放一遍安装（照飞奕《B25LG 安装调试》视频 E08，不自动播放）：
//   断电 → 打开内机接线处外壳 → 2 芯屏蔽双绞线接到主板线控通讯端子（和原线控器的线并在一起）→ 从内机 L N 电源端子引出零火线 → 两根线穿出外壳
//   → 接到 B25LG（通讯线接空调口、电源线接 火L 零N）→ 装回外壳 → 上电指示灯亮 → 小程序蓝牙配置、扫码绑定房间 → 4G 上飞奕云。
//   之后按日程自动开关（工作日 08:30 开、18:00 关，周末不开）；右侧卡片点开关可以远程开关机。
// 方案 2「多机互为备用」：机房两套一拖一，每台内机旁一台 B25LG（接法同方案 1）。默认由飞奕云执行主备：每 4 小时轮换；B25LG 读到故障码，
//   经 4G 报到飞奕云，云端立即开另一套并把告警推到手机。点「＋ 加装 FQ12」后主备改由现场 FQ12 执行，这时才出现「模拟断网」：
//   断网时手机和云端收不到数据，FQ12 在现场照常切换，记录先存本地、联网后补传。
// 4G 链路：B25LG（或 FQ12）→ 4G → 飞奕云平台 （不画运营商基站）。右侧卡片面板是云平台上这台空调的控制卡片，可以点（不画成手机 App：不确定有没有客户 App）。
// 产品宣传片 C08 的卖点（场景里对应）：多品牌风管机一个控制器、4G 云端集中管控、随时远程开关机和调温（手机开关 + 设定温度 ±）、
//   蓝牙小程序快速对接、人在传感器联动人走自动关机（本场景方案里没有人在传感器，没画）、直接固定于室内机检修口、无需额外布线空间、
//   与原厂线控器共存、主从自适应零手动配置。
// B25LG 装在哪：不放进电控盒。电控盒在端板后半边，B25LG 用挂板挂在端板前半边、电控盒旁边，正面朝外，检修口下面看得见、够得着
//   （用户 2026-11-04 定的演示画法）。依据手册「安装在室内机检修口或预留好的智能箱内」「壁挂或扎带绑定」；
//   安装视频 E08 和宣传片 C08 里是放在内机顶上，演示时看不清，所以这里改成挂在旁边。
// 接线依据：同一手册的端子说明（上排电源 火L 零N、设备 A3 B3；下排空调 P1 P2 X Y A1 B1、设备 A2 B2、12V 输出）、指示灯说明
//   （RUN 绿灯常亮 = 搜到空调；STA 绿 = 4G 在线、空调正常；STA 红灯快闪 = 设备或 4G 离线；STA 红灯慢闪 = 空调异常）、
//   接线注意事项（接线时务必切断空调电源）和产品页典型架构图（内机线控总线同时接 B25LG 和原线控器；L N 给 B25LG 供电）。
//   通讯线接哪个口按机型查（视频：公众号「空调网关固件升级」查接线方法；手册第四章接线表）。这里照视频画：接主板上的线控通讯端子（照片里的 WIRED）。
// 待核：FQ12 和 B25LG 怎么连（这里画成通讯线接 B25LG 设备口 A2 B2）；机房温度从哪读；日程存在云端还是 B25LG 本机；轮换周期。
// 教学示意参数：夏季设定 26 ℃（国办发〔2007〕42 号：公共建筑夏季不低于 26 ℃）；机房设定 24 ℃；4 小时轮换（参照市售机房空调双机切换控制器默认值）；
//   场景时钟：方案 1 白天 1 小时约 1.6 秒，夜里、周末快进；方案 2 1 小时 4 秒。
import { createExhibit, modesOf, ease, THREE } from "./kit/exhibit-kit.js";
import { waves } from "./signals.js";
import { M as MAT, REFRIG, outdoorUnit, officeDesk, pipe, block, box, cyl, ball, mat, label } from "./kit/equipment.js";
// 方案库（网址带 lib=N）：底部讲解条照 09 号直膨机复制（plan-library.js），每条方案写在 plans/fN.js；不带 lib 就是原来的场景
import { mountLibrary, LIB } from "./plan-library.js";
import plan1 from "./plans/f1.js";
import plan2 from "./plans/f2.js";
import plan3 from "./plans/f3.js";
import plan4 from "./plans/f4.js";
const LIB_N = Number(new URLSearchParams(location.search).get("lib"));
// 方案库里的场景状态：live 这一块正在播（时钟照走、字幕照出）；不播的时候时钟停着、场景自己的字幕不出，画面就是这一块该有的样子
const LIBV = { live: false, bare: false, sens: false }; // sens：4G 温度传感器装好了（它的 4G 线才画） // bare：机房「原本状态」，B25LG、云平台、4G 线都不画
const libHold = () => LIB.open && !LIBV.live;
const LIB_FAST = 2.2; // 方案库里播演示比整段「▶ 演示」快：每步时长、场景时钟都乘这个（11-13 用户：推荐产品应该快一点）

// 方案名、卖给谁、产品读 data/scenarios.json（矩阵）：方案 1 B25LG；方案 2 B25LG + FQ12
const MODES = modesOf("风管机控制");
const fmt = (v, d = 1) => v.toFixed(d);
const hhmm = (m) => {
  const t = Math.floor(((m % 1440) + 1440) % 1440);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

// ---------- 日程和参数（教学示例） ----------
let SET = 26; // 办公室设定温度：手机上可以 ± 调（16–30 ℃），日程开机默认 26 ℃
const MR_SET = 24, ROTATE = 4 * 60;
const ON_AT = 510, OFF_AT = 1080; // 工作日 08:30 开、18:00 关；周六、周日不开
const DAYS = ["一", "二", "三", "四", "五", "六", "日"], START_DAY = 4; // 场景从周五早上开始：先看一个工作日，再看周末
const C_PWR = "#2f6fd6", C_BUS = "#1e2124", C_4G = "#3fb6ff", C_GO = "#2fbf71", C_BAD = "#e0372b"; // 电源线按 火L 芯线的蓝色，通讯线按黑护套
const SHEATH = "#1e2124", G_PWR = "#ff8a4a", G_BUS = "#7cc6ff"; // 线的黑护套；线「长出来」时发的光
const SCHED_SET = 26; // 预设日程开机时的设定温度

// 场景状态：机组 0 = 办公室，1 = 机房 1#，2 = 机房 2#；sent 是最近一次下发的开关，act 是机器实际开关（指令光点到了才变）
const SIM = {
  t: 8 * 60 + 18, // 周五 08:18
  mode: 0,
  hold: 0, // 故障处理时时钟停一下：现场是几秒钟的事
  sent: [false, false, false],
  act: [false, false, false],
  manual: null, // 手机远程：{ on, until }，到 until 回到日程
  reason: "",
  installed: true, // 方案 1 进场时 B25LG 已经装好、上线；点「▶ 播放安装接线演示」才从头放一遍安装（不自动播放）
  powered: true, powerT: 2, // 安装第 7 步上电之后 B25LG 指示灯才亮（RUN 先快闪「搜索空调」，再常亮）
  phase: "on", bleT: 0, //    安装演示里手机的样子：wait 等上线 / ble 小程序蓝牙配置 / bind 扫码绑定房间 / on 客户的飞奕云 App
  online: true, //    办公室这台 B25LG 上线没有（安装演示第 11 步之后）
  lead: 0, rotIdx: 0, fault: false, faultUnit: null,
  cloud: true, pending: 0, snap: null,
  mrT: MR_SET,
  hours: [1203, 1196], // 机房两台累计运行小时（示意）
  tapped: false, //       手机开关点过没有（点过就不再显示「点这里」提示）
  roomT: 28.8, //         办公室室温（示意，夏天早上）
  fq: false, fqWant: false, fqShow: false, cabT: 0, // 方案 2 是否加装了 FQ12（fq：主备由 FQ12 执行；fqShow：控制箱已上墙）
  alarms: [], pendingAlarms: [], // 手机上的告警记录；断网时先存在 FQ12 本地
};
window.__fc = SIM;
const minute = (t = SIM.t) => ((t % 1440) + 1440) % 1440;
const dayOf = (t = SIM.t) => (START_DAY + Math.floor(t / 1440)) % 7;
const weekend = (t = SIM.t) => dayOf(t) >= 5;
const schedOn = (t = SIM.t) => !weekend(t) && minute(t) >= ON_AT && minute(t) < OFF_AT;
const manualOn = () => !!SIM.manual && SIM.t < SIM.manual.until;
// 下一个日程切换点 / 下一次按日程开机（绝对分钟）
function nextBoundary(t) {
  const d0 = Math.floor(t / 1440);
  for (let d = d0; d < d0 + 9; d++) {
    if ((START_DAY + d) % 7 >= 5) continue;
    for (const b of [ON_AT, OFF_AT]) if (d * 1440 + b > t) return d * 1440 + b;
  }
  return t + 1440;
}
function nextOn(t) {
  const d0 = Math.floor(t / 1440);
  for (let d = d0; d < d0 + 9; d++) if ((START_DAY + d) % 7 < 5 && d * 1440 + ON_AT > t) return d * 1440 + ON_AT;
  return t + 1440;
}
function desired() {
  const want = [manualOn() ? SIM.manual.on : schedOn(), false, false];
  if (SIM.faultUnit !== SIM.lead) want[1 + SIM.lead] = true;
  return want;
}

function solve() {
  const screens = { mrT: `${fmt(SIM.mrT)} ℃`, rT: `${fmt(SIM.roomT)} ℃`, fq: SIM.cloud ? "" : "断网 · 本地照常", cloudR: "", cloudM: SIM.cloud ? "" : "· 断网", u0: SIM.waste ? "没人 · 还开着" : SIM.act[0] ? `运行 · ${SET} ℃` : "停机" };
  for (const k of [0, 1]) {
    const run = SIM.act[1 + k];
    screens[`u${k + 1}`] = SIM.faultUnit === k ? "故障" : run ? (k === SIM.lead ? "主用 · 运行" : "交接中") : k === SIM.lead ? "启动中" : "备用";
    screens[`b${k + 1}`] = SIM.faultUnit === k ? "故障码" : "";
  }
  return { act: [...SIM.act], flowSpeed: SIM.act.some(Boolean) ? 1 : 0, screens };
}

const VIEWS = {
  1: { pos: [9.6, 7.0, 13.0], target: [1.4, 3.05, -1.4] },
  2: { pos: [10.6, 7.3, 14.2], target: [1.7, 3.05, -1.3] },
};
const LEGENDS = {
  1: ["冷媒管", ["电源线（接 火L 零N）", C_PWR], ["通讯线（2 芯屏蔽双绞线，接 P1 P2）", C_BUS], ["4G 无线", C_4G]],
  2: ["冷媒管", ["4G 无线", C_4G], ["故障", C_BAD], ["通讯线（黑护套）", SHEATH], ["FQ12 本地指令", C_GO]],
};
const X = createExhibit({
  modes: MODES,
  state: { fault: false, fq: false, cloud: true, ids: true },
  view: VIEWS[1],
  views: VIEWS,
  inputs: [
    { type: "action", key: "replay", text: "▶ 演示：B25LG 解决什么问题", only: [1], run: () => story.start() },
    { type: "button", key: "fault", label: "", on: "修好故障机组", off: "模拟运行机组故障", only: [2] },
    { type: "button", key: "fq", label: "", on: "移除 FQ12（回到云端主备）", off: "＋ 加装 FQ12 本地控制", only: [2] },
    { type: "button", key: "cloud", label: "", on: "模拟断网", off: "恢复联网", only: [2], show: (st) => st.fq }, // 断网只在装了 FQ12 之后演示
  ],
  legend: LEGENDS,
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

// ---------- 小工具：画布贴图、电线（不带流动光带的普通材质）、冷媒管（气管粗、液管细） ----------
function texture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// ---------- 线（照安装视频）：黑色护套圆线，拐弯是圆的；两头剥开，两根芯线插进端子，线头露一点铜丝 ----------
// 冷媒管才是粗的铜管，线是细的、黑的（不走 pipe()，不当管子画）
const SHEATH_M = new THREE.MeshStandardMaterial({ color: SHEATH, roughness: 0.42 });
// 芯线颜色照素材特写：电源线 火L 蓝、零N 黑；2 芯屏蔽双绞线 P1 黑、P2 蓝，护套切口露一圈银色屏蔽层。原线控器的线用红、白芯区分
const CORE_L = "#2f6fd6", CORE_N = "#2b2d30", CORE_A = "#2b2d30", CORE_B = "#2f6fd6", CORE_R = "#c8352b", CORE_W = "#eceeef";
const FOIL = new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.3, metalness: 0.8 });
// 屏蔽层：护套切口那 5 mm 露出来的铝箔（at 是切口，d 是线往外的方向）
function foil(P, at, d) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0029, 0.0029, 0.005, 10), FOIL);
  const D = new THREE.Vector3(...d).normalize();
  m.position.set(...at).addScaledVector(D, 0.0025);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  P.add(m);
  return m;
}
const CORE_MATS = new Map();
const COPPER = new THREE.MeshStandardMaterial({ color: "#c98a4b", roughness: 0.35, metalness: 0.7 });
// 直段 + 圆角（bendR 是拐弯半径），按长度细分，拐弯处是顺滑的圆弧
function wireTube(P, pts, r, m, bendR) {
  const V = [];
  for (const p of pts) {
    const v = new THREE.Vector3(...p);
    if (!V.length || V[V.length - 1].distanceTo(v) > 1e-6) V.push(v);
  }
  const path = new THREE.CurvePath();
  let from = V[0].clone();
  for (let i = 1; i < V.length; i++) {
    const c = V[i];
    if (i === V.length - 1) {
      if (from.distanceTo(c) > 1e-6) path.add(new THREE.LineCurve3(from, c.clone()));
      break;
    }
    const a = c.clone().sub(V[i - 1]), b = V[i + 1].clone().sub(c);
    if (a.clone().normalize().dot(b.clone().normalize()) > 0.9999) continue; // 一条直线上的点不拐弯
    const cut = Math.min(bendR, a.length() * 0.5, b.length() * 0.5);
    const p0 = c.clone().addScaledVector(a.normalize(), -cut), p1 = c.clone().addScaledVector(b.normalize(), cut);
    if (from.distanceTo(p0) > 1e-6) path.add(new THREE.LineCurve3(from, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, c.clone(), p1));
    from = p1;
  }
  const len = path.getLength();
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.min(1600, Math.max(12, Math.ceil(len / 0.004))), r, 10, false), m);
  mesh.castShadow = true;
  P.add(mesh);
  return mesh;
}
// 护套线。own：这根线单独一份材质（要发光、要「长出来」的线）
function cable(P, pts, { r = 0.003, own = false, bend = 0.016 } = {}) {
  return wireTube(P, pts, r, own ? new THREE.MeshStandardMaterial({ color: SHEATH, roughness: 0.42, emissive: "#000000", emissiveIntensity: 0 }) : SHEATH_M, bend);
}
// 一根芯线：最后一段顺着插进端子，线头 6 mm 铜丝一半露在外面。返回 [芯线, 铜丝]
function core(P, pts, color) {
  if (!CORE_MATS.has(color)) CORE_MATS.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
  const a = new THREE.Vector3(...pts[pts.length - 2]), b = new THREE.Vector3(...pts[pts.length - 1]);
  const d = b.clone().sub(a).normalize(), end = b.clone().addScaledVector(d, -0.003);
  const m = wireTube(P, [...pts.slice(0, -1), end.toArray()], 0.0013, CORE_MATS.get(color), 0.004);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.006, 6), COPPER);
  tip.position.copy(end).addScaledVector(d, 0.003);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  P.add(tip);
  return [m, tip];
}
function refrig(P, pts, circuit) {
  pipe(P, pts, 0.026, REFRIG, { circuit });
  const liq = pts.map(([x, y, z]) => [x + 0.055, y - 0.06, z + 0.055]);
  liq[liq.length - 1][0] = pts[pts.length - 1][0]; // 液管也接到外机侧板上
  pipe(P, liq, 0.016, REFRIG, { circuit });
}
// 会「长出来」、会发光的线：f 是画出来的比例（安装演示用），hot 是发光强度（指令走过时亮一下）
// starts：起点那头的芯线（线一开始长就显示）；ends：终点那头的芯线（长完、并且 endOn 才显示，比如 B25LG 装上之后）
const CABLES = [];
function growable(mesh, color, { starts = [], ends = [] } = {}) {
  const p = mesh.geometry.parameters;
  const c = { mesh, segs: p.tubularSegments, idx: p.radialSegments * 6, f: 1, goal: 1, hot: 0, endOn: true, starts: starts.flat(), ends: ends.flat(), color: new THREE.Color(color), hotColor: new THREE.Color(color) };
  CABLES.push(c);
  return c;
}
function updateCables(dt) {
  for (const c of CABLES) {
    if (c.goal > c.f) (c.f = Math.min(c.goal, c.f + dt / 0.9)), (c.hot = 1), c.hotColor.copy(c.color);
    else if (c.goal < c.f) c.f = c.goal;
    c.mesh.geometry.setDrawRange(0, c.f >= 1 ? Infinity : Math.round(c.f * c.segs) * c.idx);
    c.mesh.visible = c.f > 0.001;
    for (const m of c.starts) m.visible = c.f > 0.001;
    for (const m of c.ends) m.visible = c.f > 0.999 && c.endOn;
    c.hot = Math.max(0, c.hot - dt / 0.7);
    c.mesh.material.emissive.copy(c.hotColor);
    c.mesh.material.emissiveIntensity = c.hot * 1.1;
  }
}

// 内机主板（照用户给的电控盒照片：黑色主板，下排插座 WATER / PRG / WIRED / FRESH / DISP，右边 WIFI）
const PCB_TEX = texture(1024, 352, (g, w, h) => {
  g.fillStyle = "#15191c";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#232a30";
  g.lineWidth = 4;
  for (let i = 0; i < 22; i++) {
    const y = 24 + ((i * 47) % (h - 48));
    g.beginPath();
    g.moveTo(14 + ((i * 89) % 260), y);
    g.lineTo(w - 14 - ((i * 57) % 240), y);
    g.stroke();
  }
  g.strokeStyle = "#c9d1d6";
  g.lineWidth = 2;
  g.strokeRect(10, 10, w - 20, h - 20);
  const cap = (x, y, r, body) => {
    g.fillStyle = body;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.fillStyle = "#aeb7be";
    g.beginPath();
    g.arc(x, y, r * 0.6, 0, 7);
    g.fill();
    g.strokeStyle = "#69747d";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x - r * 0.4, y);
    g.lineTo(x + r * 0.4, y);
    g.stroke();
  };
  cap(912, 92, 66, "#1b1d20");
  cap(86, 84, 34, "#24345e");
  cap(474, 66, 24, "#24345e");
  cap(530, 66, 24, "#24345e");
  for (const y of [168, 208]) cap(430, y, 17, "#3a3f45");
  g.fillStyle = "#e6cf45";
  g.fillRect(252, 30, 120, 104);
  g.fillStyle = "#c4ad33";
  g.fillRect(264, 42, 96, 16);
  g.fillStyle = "#2c55ad";
  g.fillRect(640, 104, 72, 56);
  g.fillStyle = "#0b0d0e";
  g.fillRect(70, 150, 110, 110);
  g.fillStyle = "#9aa3aa";
  for (let i = 0; i < 11; i++) {
    g.fillRect(62, 156 + i * 9.4, 8, 4);
    g.fillRect(180, 156 + i * 9.4, 8, 4);
    g.fillRect(76 + i * 9.4, 142, 4, 8);
    g.fillRect(76 + i * 9.4, 260, 4, 8);
  }
  g.fillStyle = "#c7a678";
  for (let i = 0; i < 36; i++) g.fillRect(230 + ((i * 37) % 540), 150 + ((i * 29) % 100), 14, 7);
  const conn = (x, wpx, color, name, y = 262) => {
    g.fillStyle = color;
    g.fillRect(x, y, wpx, 36);
    g.fillStyle = "rgba(0,0,0,.35)";
    for (let k = 0; k < Math.floor((wpx - 8) / 22); k++) g.fillRect(x + 8 + k * 22, y + 10, 12, 16);
    g.fillStyle = "#e7edf1";
    g.font = "bold 24px ui-monospace,Menlo,monospace";
    g.textAlign = "center";
    g.fillText(name, x + wpx / 2, y + 66);
  };
  conn(28, 74, "#e8ebe8", "WATER");
  conn(136, 86, "#2a2e31", "PRG");
  conn(256, 104, "#e8ebe8", "WIRED");
  conn(394, 104, "#e8892f", "FRESH");
  conn(532, 170, "#e8ebe8", "DISP");
  conn(760, 96, "#e8ebe8", "WIFI", 180);
});
// 端子排：从左到右 F1 F2（内外机通讯）| ⏚ 接地 | L N（内机电源）；线控通讯不在端子排上，在主板的线控通讯端子（WIRED）
const TERM_TEX = texture(1024, 160, (g, w, h) => {
  g.fillStyle = "#d3d8dc";
  g.fillRect(0, 0, w, h);
  for (const [a, b, cx] of [["F1", "F2", 185], ["⏚", "⏚", 512], ["L", "N", 838]]) {
    g.fillStyle = "#bcc2c7";
    g.fillRect(cx - 152, 6, 304, h - 12);
    for (const [t, dx] of [[a, -70], [b, 70]]) {
      g.fillStyle = "#8b949b";
      g.beginPath();
      g.arc(cx + dx, 56, 30, 0, 7);
      g.fill();
      g.strokeStyle = "#384046";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx + dx - 17, 56);
      g.lineTo(cx + dx + 17, 56);
      g.stroke();
      g.fillStyle = "#1c2125";
      g.font = "bold 46px ui-monospace,Menlo,monospace";
      g.textAlign = "center";
      g.fillText(t, cx + dx, 140);
    }
  }
});
const STICKER_TEX = texture(256, 144, (g) => {
  g.fillStyle = "#f6f7f5";
  g.fillRect(0, 0, 256, 144);
  g.fillStyle = "#f2c230";
  g.strokeStyle = "#222";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(52, 26);
  g.lineTo(90, 92);
  g.lineTo(14, 92);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = "#222";
  g.font = "bold 40px sans-serif";
  g.textAlign = "center";
  g.fillText("!", 52, 84);
  g.textAlign = "left";
  g.font = 'bold 34px "PingFang SC","Microsoft YaHei",sans-serif';
  g.fillText("电控盒", 106, 64);
  g.font = '22px "PingFang SC","Microsoft YaHei",sans-serif';
  g.fillStyle = "#555";
  g.fillText("检修前先断电", 106, 102);
});

// ---------- 两个场景分区：方案 1 办公室（ZR），方案 2 机房（ZM）；同一位置，只显示当前方案那一个 ----------
const CEIL = 2.7, SB = 3.25, RT = 3.5, ZS = -1.25, Z0 = -2.5, Z1 = 2.5, UZ = -1.85, YB = 2.79;
const LU = 1.2, HU = 0.26, DU = 0.7; // 风管机内机：长、高、深
const ZR = new THREE.Group(), ZM = new THREE.Group();
world.add(ZR, ZM);

// 剖开的房间：后墙、西墙到顶；屋面只画后半跨（z < ZS），前半跨剖开，看得见吊顶里的风管机
function room(P, { x0, x1, floor = "#e6e1d7" }) {
  block(P, [x0 - 2.6, -0.55, Z0 - 1.8], [x1 + 1.8, -0.1, Z1 + 1.2], MAT.base);
  block(P, [x0 - 2.6, -0.1, Z0 - 1.8], [x1 + 1.8, 0, Z1 + 1.2], MAT.grass);
  block(P, [x0 - 0.2, 0, Z0 - 0.2], [x1, RT + 0.45, Z0], mat("#d9dfe5", { rough: 0.95 })); // 后墙浅灰蓝，白色的线控器才看得清
  block(P, [x0 - 0.2, 0, Z0], [x0, RT, Z1], MAT.wall);
  block(P, [x0, SB, Z0], [x1, RT, ZS], MAT.slab);
  if (floor) block(P, [x0, 0, Z0], [x1, 0.03, Z1], mat(floor, { rough: 0.85 }));
}
// 半透明吊顶（后半跨），留出检修口
function ceiling(P, x0, x1, zFront, holes) {
  const s = new THREE.Shape();
  s.moveTo(x0, -Z0);
  s.lineTo(x1, -Z0);
  s.lineTo(x1, -zFront);
  s.lineTo(x0, -zFront);
  s.closePath();
  for (const [a, b, c, d] of holes) {
    const h = new THREE.Path();
    h.moveTo(a, -c);
    h.lineTo(a, -d);
    h.lineTo(b, -d);
    h.lineTo(b, -c);
    h.closePath();
    s.holes.push(h);
  }
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
  mesh.position.y = CEIL - 0.01;
  P.add(mesh);
}

// ---------- 一套「一拖一」：风管机内机（带电控盒）+ B25LG + 接线 + 屋面外机 + 冷媒管 + 检修口 ----------
// 电控盒在内机 +x 端板的后半边（BZ：整盒往里挪，前半边空出来挂 B25LG）。TERM 是端子排上三组端子的位置（相对电控盒，米）
const BZ = -0.24;
const TERM = { x: 0.026, y: 0.071, F: 0.219, L: 0.002 };
// 主板上的线控通讯端子（照片里的 WIRED 插座）：原线控器的线插在这里，B25LG 的 2 芯屏蔽双绞线也并到这里（视频：拆下端子 → 并上新线 → 装回）
const WIRED = [0.008, 0.13, 0.17];
// B25LG：放大 1.7 倍，竖着挂在端板前半边、电控盒旁边，正面朝外（+x），上排电源口朝上、下排空调口朝下；模型坐标是毫米（宽 x ±43、高 y 0–86、厚 z 0–28.7）
// 绕 y 转 90°：模型 (x, y, z) → (z, y, -x)。bAt 把模型上的一个点换成相对端板中心的位置（B_AT 是机身底边、背面中点，背后有一块挂板）
const BS = 1.7, BK = 0.001 * BS, B_AT = [0.008, 0.03, 0.19];
const B_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
const bAt = (lx, ly, lz = 14) => new THREE.Vector3(lx, ly, lz).multiplyScalar(BK).applyQuaternion(B_Q).add(new THREE.Vector3(...B_AT)).toArray();
// 端子：芯线从机身顶边、底边的端子口插进去（正面那排孔是拧螺丝的）。位置从产品模型（main 11-05 换的 B25LG 模型）上量的，模型毫米：
//   上排 6 个绿色端子在顶边右半边，x = -1.25 起每 5.16 一个，口在 y 83.5（比顶面低 2.5）、z 7–15。
//     素材特写是把机身倒过来拍的：「强电注意 | 电源输入 火L 零N | 设备 A3 B3」，火L 第 1 位、零N 第 3 位，中间空一位。
//     机身正着挂、从正面看，从左到右是 B3 A3 空 零N 空 火L：火L 在 x 最大那一个
//   下排 11 个端子口在底面，x = -26.25 起每 5.15 一个（口宽 3.5）：P1 P2 | X Y | A1 B1 | 空 | A2 B2 | 12V 输出 + −，从正面看 P1 在最左
//     （2 芯总线接 P1 P2；FQ12 接 A2 B2，待核）
const TOP = [-1.25, 3.91, 9.07, 14.23, 19.39, 24.55], BOT = [-26.25, -21.25, -16.1, -10.9, -5.75, -0.75, 4.6, 9.75, 14.9, 20.1, 25.25], TZ = 11.5;
const B_L = bAt(TOP[5], 83.5, TZ), B_N = bAt(TOP[3], 83.5, TZ), B_P1 = bAt(BOT[0], 0.1, TZ), B_P2 = bAt(BOT[1], 0.1, TZ), B_A2 = bAt(BOT[7], 0.1, TZ), B_B2 = bAt(BOT[8], 0.1, TZ);
const B_TOP = bAt(0, 90, 14); // 机身顶上（内置 4G：电波从这里往上发，数据飞线从这里出去）
const B_485 = [B_A2[0], B_A2[1], (B_A2[2] + B_B2[2]) / 2];
const WX = B_L[0], WT = B_P1[0], WB = 0.046; // 电源线走在 WX（对着上排端子口）；端子口的进深 WT；通讯线在 B25LG 底下走 WB（比 FQ12 接 A2 B2 的线靠外，到了再往里拐进端子）
// 电控盒过线孔：前侧板两个对着 B25LG，走电源线（上）、通讯线（下）；顶板一个走内外机线；后侧板一个走原线控器的线。芯线在盒里横平竖直地走到端子
const ledMat = () => new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: C_GO, emissiveIntensity: 0, roughness: 0.35 });
const SETS = [];
// rise：冷媒管从内机西端往西多远再上屋面（立管放在剖切面后面一点，看得见它穿屋面接到外机）
function ductSet(P, { idx, ux, name, unitTagAt, oduX, oduName, oduCls = "tag tag-dim", only, wired = null, notes = false, rise = 0.75 }) {
  const z = UZ, yb = YB, ex = ux + LU / 2, rx = ux - rise, rz = ZS - 0.12;
  const R = (dx, dy, dz) => [ex + dx, yb + dy, z + dz];
  // 内机本体（运行时彩色、停机变灰）+ 吊架吊杆
  const body = new THREE.Group();
  body.position.set(ux, yb, z);
  P.add(body);
  box(body, [LU, HU, DU], [0, HU / 2, 0], mat("#eceeed", { rough: 0.5 }));
  box(body, [LU - 0.14, HU - 0.07, 0.02], [0, HU / 2, DU / 2 + 0.01], mat("#d4d8d9", { rough: 0.5 }));
  box(body, [LU - 0.14, HU - 0.07, 0.02], [0, HU / 2, -DU / 2 - 0.01], mat("#b8bfc3", { rough: 0.7 }));
  const led = ball(body, 0.012, [LU / 2 - 0.12, HU / 2, DU / 2 + 0.022], new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: C_GO, emissiveIntensity: 0 }));
  led.userData.keep = true; // 运行 / 停机变色不改它，颜色由动画自己管
  for (const bx of [-LU / 2 + 0.12, LU / 2 - 0.12]) {
    for (const bz of [-DU / 2 - 0.025, DU / 2 + 0.025]) {
      box(body, [0.09, 0.045, 0.03], [bx, HU - 0.03, bz], MAT.steel);
      const h = SB - (yb + HU - 0.03);
      cyl(body, 0.006, h, [bx, HU - 0.03 + h / 2, bz], MAT.steel, { segments: 6 });
    }
  }
  const tagObj = tag(body, `${name} <b data-screen="u${idx}"></b>`, unitTagAt, "tag tag-main");
  focusable(body, { dir: [0.3, -0.2, 1], dist: 3.0, lift: -0.3, tag: tagObj });
  // 送风静压箱 + 下送风口（前），回风箱 + 下回风口（后）
  block(P, [ux - 0.5, CEIL, z + DU / 2 + 0.02], [ux + 0.5, yb + 0.22, z + DU / 2 + 0.44], mat("#e4e7e7", { rough: 0.5 }));
  block(P, [ux - 0.48, CEIL - 0.016, z + DU / 2 + 0.05], [ux + 0.48, CEIL, z + DU / 2 + 0.41], mat("#3d4348"), { cast: false });
  block(P, [ux - 0.5, CEIL, z - DU / 2 - 0.27], [ux + 0.5, yb + 0.22, z - DU / 2 - 0.02], mat("#dfe3e4", { rough: 0.6 }));
  block(P, [ux - 0.48, CEIL - 0.016, z - DU / 2 - 0.25], [ux + 0.48, CEIL, z - DU / 2 - 0.04], mat("#6f777e"), { cast: false });
  const airs = [airFlow([ux, CEIL - 0.02, z + DU / 2 + 0.23], { parent: P, width: 0.8, count: 7 })];

  // 电控盒：外壳 + 安装板 + 主板 + 端子排 + 过线孔；盖板四颗螺丝固定，整块取下
  const bg = new THREE.Group();
  bg.position.set(ex, yb, z + BZ);
  P.add(bg);
  const shellM = mat("#e2e5e6", { rough: 0.5 });
  block(bg, [0, 0.232, -0.083], [0.12, 0.238, 0.303], shellM);
  block(bg, [0, 0.027, -0.083], [0.12, 0.033, 0.303], shellM);
  block(bg, [0, 0.033, -0.083], [0.12, 0.232, -0.077], shellM);
  block(bg, [0, 0.033, 0.297], [0.12, 0.232, 0.303], shellM);
  block(bg, [0, 0.033, -0.077], [0.004, 0.232, 0.297], mat("#cdd2d6"));
  const pcb = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.12), new THREE.MeshStandardMaterial({ map: PCB_TEX, roughness: 0.55 }));
  pcb.rotation.y = Math.PI / 2;
  pcb.position.set(0.0055, 0.166, 0.11);
  bg.add(pcb);
  block(bg, [0.004, 0.038, -0.06], [0.024, 0.09, 0.28], mat("#c3c8cc", { rough: 0.6 }));
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.052), new THREE.MeshStandardMaterial({ map: TERM_TEX, roughness: 0.6 }));
  strip.rotation.y = Math.PI / 2;
  strip.position.set(0.0245, 0.064, 0.11);
  bg.add(strip);
  const gm = mat("#2a2e31", { rough: 0.7 });
  // 过线孔上的黑色橡胶护线圈
  cyl(bg, 0.0065, 0.01, [0.075, 0.235, -0.06], gm, { segments: 16 });
  for (const [x, y] of [[WX, 0.215], [WB, 0.13]]) cyl(bg, 0.0065, 0.01, [x, y, 0.3], gm, { axis: "z", segments: 16 });
  cyl(bg, 0.0065, 0.01, [0.045, 0.1235, -0.08], gm, { axis: "z", segments: 16 });
  // 盖板（内机接线处外壳）：四颗螺丝固定，安装时拧下螺丝整块取下，接完线装回；材质单独一份，取下时淡出
  const lidMats = [new THREE.MeshStandardMaterial({ color: "#e2e5e6", roughness: 0.5, transparent: true }), new THREE.MeshStandardMaterial({ map: STICKER_TEX, roughness: 0.6, transparent: true }), new THREE.MeshStandardMaterial({ color: "#8d959b", roughness: 0.4, metalness: 0.4, transparent: true })];
  const lid = new THREE.Group();
  lid.position.set(0.12, 0.03, 0.11);
  bg.add(lid);
  box(lid, [0.006, 0.205, 0.386], [0.003, 0.1025, 0], lidMats[0]);
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.085), lidMats[1]);
  sticker.rotation.y = Math.PI / 2;
  sticker.position.set(0.0065, 0.12, 0);
  lid.add(sticker);
  const screws = new THREE.Group(); // 四颗螺丝：开盖时先拧出来
  lid.add(screws);
  for (const dy of [0.016, 0.189]) {
    for (const dz of [-0.175, 0.175]) {
      cyl(screws, 0.007, 0.004, [0.008, dy, dz], lidMats[2], { axis: "x", segments: 12 });
      cyl(screws, 0.0025, 0.012, [0, dy, dz], lidMats[2], { axis: "x", segments: 8 }); // 螺杆：拧出来时看得见
    }
  }
  // 点电控盒（或它的标签）开盖，再点一下盖上；开盖时吊顶检修口一起打开
  const lidToggle = () => {
    const open = S.coverGoal < 0.5;
    S.coverGoal = S.hatchGoal = open ? 1 : 0;
  };
  const inTags = [];
  let boxTag = null;
  if (!notes) focusable(bg, { dir: [0.85, 0.12, 0.5], dist: 0.85, action: lidToggle });
  if (notes) {
    boxTag = tag(bg, `电控盒 <i class="hint">点击开盖</i>`, [0.14, -0.035, 0.05], "tag tag-dim");
    focusable(bg, { dir: [0.85, 0.12, 0.5], dist: 0.85, tag: boxTag, action: lidToggle });
    // 盒里的两处接点：盖板装回后藏起来
    inTags.push(tag(bg, "主板线控通讯端子", [0.03, 0.1, 0.2], "tag tag-dim"), tag(bg, "L N 电源端子", [0.04, 0.035, -0.01], "tag tag-dim"));
  }

  // B25LG：竖着挂在端板前半边、电控盒旁边，正面朝外，检修口下面抬头就看得见；RUN / STA 两个指示灯（手册 3.3）
  const b = piece("B25LG", P);
  b.position.set(...R(...B_AT));
  b.quaternion.copy(B_Q);
  b.userData.only = only;
  b.userData.lift = 0.12;
  const pm = X.product("B25LG", BS);
  b.add(pm);
  const ledRun = ball(pm, 1.5, [-21.8, 60, 28.6], ledMat()); // 指示灯在 STA / RUN 字的右边（新模型的字在 x -30 ～ -24.5）
  const ledSta = ball(pm, 1.5, [-21.8, 67, 28.6], ledMat());
  b.userData.tag = tag(b, `B25LG <b data-screen="b${idx}"></b>`, [-0.14, 0.11, 0.03], "tag tag-hl"); // 本地坐标换算后在机身外侧（+z），不挡电控盒
  focusable(b, { dir: [0.85, 0.15, 0.5], dist: 0.75, tag: b.userData.tag });

  // 接线（照安装视频）：盒里的点用 Rb（电控盒往里挪了 BZ）。护套线穿过过线孔，两头剥开，芯线横平竖直走到端子
  //   电源线：L N 端子 → 蓝（火L）、黑（零N）芯沿端子排上方往前走 → 顺着前侧板往上 → 护套线从前侧板上孔出盒 → 走到 B25LG 顶上 → 芯线插进 火L 零N
  //   通讯线：主板线控通讯端子 → 黑、蓝芯往前 → 护套线从前侧板下孔出盒 → 往下绕到 B25LG 底下 → 芯线插进空调口 P1 P2
  //   原线控器的线也插在线控通讯端子上（视频：拆下端子 → 并上新线 → 装回），从后侧板出去，在墙里暗敷到面板；F1 F2 内外机线从顶板出去 → 外机
  const Rb = (dx, dy, dz) => R(dx, dy, dz + BZ);
  const sc = 0.0022; // 一对芯线的间距（半个）
  const zL = 0.025, zN = -0.0215, zF1 = 0.2418, zF2 = 0.1953, zWa = 0.186, zWb = 0.178; // 端子排、主板插座上各个接点（对着贴图）
  const [, yTop, zBL] = B_L, [, , zBN] = B_N, [, yBot, zP1] = B_P1, [, , zP2] = B_P2;
  const gz = (0.303 + BZ + B_AT[2] - 0.085) / 2; // 电控盒前侧板和 B25LG 挂板之间的空当（通讯线从这里往下）
  const screw = (y, zz) => [Rb(WX, y, zz), Rb(WX, TERM.y, zz), Rb(0.026, TERM.y, zz)];
  const pwIn = [core(P, [Rb(WX, 0.215 - sc, 0.268), Rb(WX, 0.215 - sc, 0.252), Rb(WX, 0.098, 0.252), Rb(WX, 0.098, zL), ...screw(0.098, zL).slice(1)], CORE_L), core(P, [Rb(WX, 0.215 + sc, 0.268), Rb(WX, 0.215 + sc, 0.246), Rb(WX, 0.102, 0.246), Rb(WX, 0.102, zN), ...screw(0.102, zN).slice(1)], CORE_N)];
  const pwOut = [core(P, [R(WX, 0.215 - sc, 0.127), R(WX, 0.215 - sc, zBL), R(WX, yTop, zBL)], CORE_L), core(P, [R(WX, 0.215 + sc, 0.127), R(WX, 0.215 + sc, zBN), R(WX, yTop, zBN)], CORE_N)];
  const pw = growable(cable(P, [Rb(WX, 0.215, 0.265), R(WX, 0.215, 0.13)], { own: true, r: 0.0034 }), G_PWR, { starts: pwIn, ends: pwOut });
  const busIn = [core(P, [Rb(WB, 0.13 + sc, 0.268), Rb(WB, 0.13 + sc, zWa), Rb(0.008, 0.13 + sc, zWa)], CORE_A), core(P, [Rb(WB, 0.13 - sc, 0.268), Rb(WB, 0.13 - sc, zWb), Rb(0.008, 0.13 - sc, zWb)], CORE_B), foil(P, Rb(WB, 0.13, 0.265), [0, 0, -1])];
  const busOut = [core(P, [R(WB, 0.008 - sc, 0.197), R(WB, 0.008 - sc, zP1), R(WT, 0.008 - sc, zP1), R(WT, yBot, zP1)], CORE_A), core(P, [R(WB, 0.008 + sc, 0.197), R(WB, 0.008 + sc, zP2), R(WT, 0.008 + sc, zP2), R(WT, yBot, zP2)], CORE_B), foil(P, R(WB, 0.008, 0.2), [0, 0, 1])];
  const busSheath = [Rb(WB, 0.13, 0.265), R(WB, 0.13, gz), R(WB, 0.008, gz), R(WB, 0.008, 0.2)];
  const bus = growable(cable(P, busSheath, { own: true, r: 0.003 }), G_BUS, { starts: busIn, ends: busOut });
  const busRoute = [Rb(0.008, 0.13, zWa), Rb(WB, 0.13, zWa), ...busSheath, R(WB, 0.008, (zP1 + zP2) / 2), R(WT, 0.008, (zP1 + zP2) / 2), R(WT, yBot, (zP1 + zP2) / 2)]; // 指令光点走的路
  // F1 F2：芯线从端子往外、往上一点，沿端子排上方往里走，顺着盒子里头往上，护套线从顶板出去接外机
  core(P, [Rb(0.026, TERM.y, zF1), Rb(0.075, TERM.y, zF1), Rb(0.075, 0.089, zF1), Rb(0.075, 0.089, -0.058), Rb(0.075, 0.205, -0.058)], "#3b6fc9");
  core(P, [Rb(0.026, TERM.y, zF2), Rb(0.075, TERM.y, zF2), Rb(0.075, 0.085, zF2), Rb(0.075, 0.085, -0.062), Rb(0.075, 0.205, -0.062)], "#e0b33a");
  cable(P, [Rb(0.075, 0.2, -0.06), Rb(0.075, 0.33, -0.06), [rx - 0.07, yb + 0.33, z + BZ - 0.06], [rx - 0.07, yb + 0.33, rz - 0.08], [rx - 0.07, RT + 0.22, rz - 0.08], [rx - 0.07, RT + 0.22, z - 0.24], [oduX + 0.475, RT + 0.22, z - 0.24]], { r: 0.0034, bend: 0.03 });
  if (wired) {
    // 原线控器（原厂线，红、白芯）也并在线控通讯端子上，护套线从后侧板出去，沿吊顶里走到后墙，钻进墙里（墙里暗敷到面板，面板那段画虚线）
    core(P, [Rb(0.008, 0.1257, zWa), Rb(0.045, 0.1257, zWa), Rb(0.045, 0.1257, -0.05)], CORE_R);
    core(P, [Rb(0.008, 0.1213, zWb), Rb(0.045, 0.1213, zWb), Rb(0.045, 0.1213, -0.05)], CORE_W);
    cable(P, [Rb(0.045, 0.1235, -0.047), Rb(0.045, 0.1235, -0.11), Rb(0.045, -0.035, -0.11), [ex + 0.045, yb - 0.035, Z0 + 0.03], [wired.x, yb - 0.035, Z0 + 0.03], [wired.x, yb - 0.035, Z0 - 0.06]], { bend: 0.03 });
  }

  // 屋面外机（一拖一）+ 冷媒管：内机西端接出 → 穿屋面 → 接外机侧板
  block(P, [oduX - 0.55, RT, z - 0.5], [oduX + 0.55, RT + 0.1, z + 0.3], MAT.conc);
  const odu = outdoorUnit(P, [oduX, RT + 0.1, z - 0.1], { w: 0.95, h: 0.78, d: 0.36, fans: 1 });
  odu.tagObj = label(odu.g, oduName, [0, 1.02, 0], oduCls);
  focusable(odu.g, { dir: [0.2, 0.4, 1], dist: 2.6, tag: odu.tagObj });
  odu.v = 0;
  refrig(P, [[ux - LU / 2, yb + 0.17, z - 0.12], [rx, yb + 0.17, z - 0.12], [rx, yb + 0.17, rz], [rx, RT + 0.3, rz], [rx, RT + 0.3, z - 0.12], [oduX + 0.475, RT + 0.3, z - 0.12]], `u${idx}`);

  // 吊顶检修口（电控盒、B25LG 正下方，伸手就够得着）：框 + 往下翻开的检修盖
  const hx0 = ex - 0.22, hx1 = ex + 0.28, hz0 = z - 0.36, hz1 = z + 0.32;
  const fm = mat("#cfd3d6", { rough: 0.7 });
  block(P, [hx0 - 0.02, CEIL - 0.03, hz0 - 0.02], [hx1 + 0.02, CEIL - 0.01, hz0], fm);
  block(P, [hx0 - 0.02, CEIL - 0.03, hz1], [hx1 + 0.02, CEIL - 0.01, hz1 + 0.02], fm);
  block(P, [hx0 - 0.02, CEIL - 0.03, hz0], [hx0, CEIL - 0.01, hz1], fm);
  block(P, [hx1, CEIL - 0.03, hz0], [hx1 + 0.02, CEIL - 0.01, hz1], fm);
  const hatch = new THREE.Group();
  hatch.position.set(hx1, CEIL - 0.02, (hz0 + hz1) / 2);
  P.add(hatch);
  box(hatch, [hx1 - hx0, 0.012, hz1 - hz0 - 0.008], [-(hx1 - hx0) / 2, 0, 0], mat("#f2f3f1", { rough: 0.85 }));
  if (notes) label(P, "检修口", [hx0 + 0.05, CEIL - 0.32, hz1], "tag tag-dim");

  const S = { idx, P, R, ex, z, ux, body, led, airs, tagObj, b, ledRun, ledSta, mountAt: new THREE.Vector3(...R(...B_AT)), showAt: new THREE.Vector3(...R(B_AT[0] + 0.34, B_AT[1] + 0.05, B_AT[2] - 0.04)), bShow: 0, bT: 0, lid, lidMats, inTags, hatch, hatchT: 1, hatchGoal: 1, coverT: 0, coverGoal: 0, odu, hole: [hx0, hx1, hz0, hz1], busPts: busRoute.slice().reverse(), at485: R(...B_485), a2b2: [R(...B_A2), R(...B_B2)], top: R(...B_TOP), pw, bus, screws, boxTag };
  SETS[idx] = S;
  return S;
}

// ---------- 方案 1：办公室，一拖一 ----------
room(ZR, { x0: -3.0, x1: 3.0 });
label(ZR, "办公室 · 一拖一", [-2.3, 0.12, 2.1], "tag tag-floor");
for (const x of [-2.75, -1.05]) officeDesk(ZR, x, 0.03, -0.35);
block(ZR, [1.55, 0.03, -2.48], [2.45, 1.15, -2.02], mat("#cfd4d6", { rough: 0.6 })); // 文件柜
// 坐在工位上的人（简单的人形：躯干 + 头）：工作日 08:30–18:00 在，下班就走了
const PEOPLE = [["#5f7fa3", -2.05], ["#9a7b62", -0.35]].map(([shirt, x]) => {
  const g = new THREE.Group();
  g.position.set(x, 0.48, 0.6);
  ZR.add(g);
  cyl(g, 0.14, 0.46, [0, 0.25, 0], mat(shirt, { rough: 0.8 }), { segments: 14 });
  ball(g, 0.1, [0, 0.6, -0.02], mat("#e2c4a6", { rough: 0.7 }));
  box(g, [0.3, 0.12, 0.26], [0, 0.02, -0.06], mat("#3e4650", { rough: 0.8 })); // 腿（坐着）
  g.userData.k = 1;
  return g;
});
const present = (t = SIM.t) => schedOn(t); // 有没有人在办公室：和预设日程一样，工作日 08:30–18:00
const WC = { x: 1.0, y: 1.4 };
const RS = ductSet(ZR, { idx: 0, ux: -0.4, name: "风管机内机", unitTagAt: [-0.25, -0.34, 0.75], oduX: -1.95, oduName: "外机", oduCls: "tag tag-main", only: [1], wired: WC, notes: true, rise: 1.0 });
ceiling(ZR, -3.0, 3.0, -0.55, [RS.hole]);
// 进场时已经装好：检修口、盖板关着，B25LG 挂在电控盒旁、线都接好（安装演示开始时才清空，一步步装上）
RS.hatchT = RS.hatchGoal = 0;
// 原线控器：风管机原厂配的墙上面板（86 盒大小，方形白壳、蓝色背光液晶、下排触摸键），人在房间里手动开关、调温用；
//   线在墙里暗敷，接到内机主板的线控通讯端子，和 B25LG 并在一起、两者共存（主从）。屏幕跟着内机实际状态：开机亮背光，显示制冷和设定温度
const wc = new THREE.Group();
wc.position.set(WC.x, WC.y, Z0);
ZR.add(wc);
const WCW = 0.125; // 86 mm 面板放大约 1.45 倍，房间全景里也看得清
box(wc, [WCW, WCW, 0.013], [0, 0, 0.0065], mat("#f3f4f2", { rough: 0.35 }));
const WC_FACE = texture(512, 512, (g, w, h) => {
  g.fillStyle = "#f6f7f5";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e1e4e3";
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - 6);
  g.strokeStyle = "#3a3f45";
  g.lineWidth = 9;
  g.lineCap = "round";
  // 右上角电源键
  g.beginPath();
  g.arc(420, 62, 24, -Math.PI * 0.32, Math.PI * 1.32);
  g.stroke();
  g.beginPath();
  g.moveTo(420, 30);
  g.lineTo(420, 60);
  g.stroke();
  // 下排触摸键：菜单、风速、温度 ∧ ∨、定时、模式
  g.lineWidth = 7;
  const y = 440;
  for (const dy of [-16, 0, 16]) (g.beginPath(), g.moveTo(52, y + dy), g.lineTo(96, y + dy), g.stroke());
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.ellipse(150 + Math.cos((k * Math.PI) / 2) * 13, y + Math.sin((k * Math.PI) / 2) * 13, 12, 6, (k * Math.PI) / 2, 0, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(208, y + 12);
  g.lineTo(228, y - 12);
  g.lineTo(248, y + 12);
  g.moveTo(278, y - 12);
  g.lineTo(298, y + 12);
  g.lineTo(318, y - 12);
  g.stroke();
  g.beginPath();
  g.arc(372, y, 20, 0, Math.PI * 2);
  g.moveTo(372, y - 11);
  g.lineTo(372, y);
  g.lineTo(381, y + 6);
  g.stroke();
  g.beginPath();
  g.moveTo(426, y - 18);
  g.lineTo(426, y + 4);
  g.quadraticCurveTo(436, y + 22, 458, y + 14);
  g.moveTo(436, y + 2);
  g.lineTo(460, y - 20);
  g.stroke();
});
const wcFace = new THREE.Mesh(new THREE.PlaneGeometry(WCW, WCW), new THREE.MeshStandardMaterial({ map: WC_FACE, roughness: 0.35 }));
wcFace.position.z = 0.0131;
wc.add(wcFace);
const lcdCan = document.createElement("canvas");
lcdCan.width = 480;
lcdCan.height = 360;
const lcdTex = new THREE.CanvasTexture(lcdCan);
lcdTex.colorSpace = THREE.SRGBColorSpace;
const lcdM = new THREE.MeshStandardMaterial({ map: lcdTex, emissive: "#ffffff", emissiveMap: lcdTex, emissiveIntensity: 0, roughness: 0.3 });
const lcd = new THREE.Mesh(new THREE.PlaneGeometry(WCW * 0.7, WCW * 0.525), lcdM);
lcd.position.set(0, WCW * 0.06, 0.0133);
wc.add(lcd);
let lcdKey = "";
function drawLcd(on, set) {
  const key = `${on}|${set}`;
  if (key === lcdKey) return;
  lcdKey = key;
  const g = lcdCan.getContext("2d"), w = lcdCan.width, h = lcdCan.height;
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, on ? "#c9dcff" : "#3a4048");
  bg.addColorStop(1, on ? "#a9c6ff" : "#30353c");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = on ? "#141c3d" : "#454b53";
  g.textAlign = "center";
  if (on) {
    for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) (g.beginPath(), g.arc(w / 2 + sx * (40 + i * 22), 30, 6 + i * 0.6, 0, Math.PI * 2), g.fill());
    g.font = "bold 34px 'PingFang SC','Microsoft YaHei',sans-serif";
    g.fillText("设定温度", w / 2, 96);
    g.font = "bold 136px ui-monospace,Menlo,monospace";
    g.fillText(String(set), w / 2 - 12, 250);
    g.font = "bold 34px 'PingFang SC',sans-serif";
    g.fillText("℃", w / 2 + 104, 146);
    g.font = "bold 27px 'PingFang SC','Microsoft YaHei',sans-serif";
    g.textAlign = "left";
    g.fillText("❄制冷", 8, 196);
  }
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(104, 70);
  g.lineTo(104, 330);
  g.moveTo(w - 96, 70);
  g.lineTo(w - 96, 330);
  g.globalAlpha = on ? 0.9 : 0.5;
  g.stroke();
  g.globalAlpha = 1;
  lcdTex.needsUpdate = true;
}
drawLcd(false, SET);
const wcTag = tag(wc, "原线控器（空调原厂墙上面板）", [0, 0.11, 0.03], "tag tag-dim");
focusable(wc, { dir: [0.2, 0.1, 1], dist: 0.9, tag: wcTag });
{
  // 墙里暗敷的线：吊顶下面画一条淡淡的虚线，表示线控器的线从墙里接到吊顶里的内机
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(WC.x, CEIL - 0.01, Z0 + 0.003), new THREE.Vector3(WC.x, WC.y + WCW / 2 + 0.005, Z0 + 0.003)]), new THREE.LineDashedMaterial({ color: "#8d969d", dashSize: 0.035, gapSize: 0.025, transparent: true, opacity: 0.75 }));
  ln.computeLineDistances();
  ZR.add(ln);
}
// 办公室室温：开机后往 26 ℃ 降，一眼看出空调在起作用
const rtTag = tag(ZR, `室温 <b data-screen="rT"></b>`, [-1.3, 1.75, 0.7], "tag tag-temp");

// ---------- 方案 2：机房，两套一拖一 + FQ12 主备控制箱 ----------
room(ZM, { x0: -3.6, x1: 3.6, floor: null });
{
  // 防静电架空地板：0.6 m 一块
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#d8dde1";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#b5bcc2";
  g.lineWidth = 2;
  g.strokeRect(1, 1, 62, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7.2 / 0.6, (Z1 - Z0) / 0.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, Z1 - Z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.035, 0);
  floor.receiveShadow = true;
  ZM.add(floor);
}
const LED = new THREE.MeshStandardMaterial({ color: "#2fbf71", emissive: "#2fbf71", emissiveIntensity: 1.4 });
for (const x of [-2.6, -1.95, -1.3]) {
  const g = new THREE.Group();
  g.position.set(x, 0.035, 0.55);
  ZM.add(g);
  box(g, [0.6, 2.0, 1.0], [0, 1.0, 0], mat("#2b3036", { rough: 0.5, metal: 0.25 }));
  box(g, [0.54, 1.86, 0.012], [0, 1.0, 0.505], mat("#3b434b", { rough: 0.7 }));
  for (let k = 0; k < 7; k++) {
    box(g, [0.36, 0.035, 0.006], [-0.04, 0.35 + k * 0.22, 0.513], mat("#59636c"));
    box(g, [0.025, 0.025, 0.006], [0.2, 0.35 + k * 0.22, 0.516], LED);
  }
}
label(ZM, "服务器机柜", [-1.95, 2.25, 0.55], "tag tag-dim");
tag(ZM, `机房 <b data-screen="mrT"></b>`, [-0.6, 0.12, 2.1], "tag tag-floor");
const M1 = ductSet(ZM, { idx: 1, ux: -1.7, name: "1# 风管机", unitTagAt: [-0.2, -0.34, 0.75], oduX: -3.0, oduName: "1# 外机", only: [2] });
const M2 = ductSet(ZM, { idx: 2, ux: 1.6, name: "2# 风管机", unitTagAt: [-0.2, -0.34, 0.75], oduX: 0.25, oduName: "2# 外机", only: [2] });
ceiling(ZM, -3.6, 3.6, -0.55, [M1.hole, M2.hole]);
const CAB = cabinet({ parent: ZM, at: [-0.35, 1.0, Z0 + 0.11], w: 0.55, h: 0.65, d: 0.22, plate: ["主备轮换", "控制箱"], name: "主备控制箱" });
const FQ = din(CAB, "FQ12", [0, 0.16], { scale: 2.6, text: `FQ12 <b data-screen="fq"></b>`, labelAt: [0, 0.42, 0.2] });
FQ.userData.label.userData.hidden = FQ.userData.label.userData.noId = true; // 柜外有一个常显的 FQ12 标签，柜里这个不再重复
X.toggle(CAB, true); // 门一直开着，FQ12 露出来
CAB.tag.userData.hidden = CAB.tag.userData.noId = true; // 柜子自带的「点击开门」标签不显示
const fqTag = tag(CAB.g, `FQ12 本地主备 <b data-screen="fq"></b>`, [0, -0.2, 0.12], "tag tag-hl"); // 放在箱子下面，远看也显示
// FQ12 → 两台 B25LG 的设备口 A2 B2：护套线从箱顶沿后墙上到吊顶，再分到两台内机旁，从 B25LG 底下剥开，芯线插进 A2 B2（接法待核）
const fqPath = (S, dx) => {
  const [ax, , az] = S.at485;
  return [[-0.2 + dx, 1.65, Z0 + 0.015], [-0.2 + dx, YB - 0.03, Z0 + 0.015], [ax, YB - 0.03, Z0 + 0.015], [ax, YB - 0.03, az], [ax, YB - 0.012, az]];
};
const FQC = [M1, M2].map((S, k) => {
  const [ax, , az] = S.at485, ends = S.a2b2.map(([, y, zz], j) => core(ZM, [[ax, YB - 0.014, az + (j ? -0.0015 : 0.0015)], [ax, YB + 0.008, az + (j ? -0.0015 : 0.0015)], [ax, YB + 0.008, zz], [ax, y, zz]], j ? CORE_B : CORE_A));
  return growable(cable(ZM, fqPath(S, k ? 0.012 : -0.012), { own: true, bend: 0.03 }), G_BUS, { ends });
});

// ---------- 飞奕云：B25LG 走 4G 上到飞奕云平台，再推到客户手机（运营商基站不画） ----------
FQC.forEach((c) => (c.f = c.goal = 0)); // FQ12 默认不装：点「加装 FQ12」才接线
function net(P, { cloud: [cx, cy, cz], name }) {
  // 云平台：几团白「云」+ 名字；断网时变灰
  const cg = new THREE.Group();
  cg.position.set(cx, cy, cz);
  cg.scale.set(1, 0.85, 0.7);
  P.add(cg);
  const cm = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#cfe5ff", emissiveIntensity: 0.45, roughness: 0.9 });
  for (const [x, y, z, r] of [[0, 0.05, 0, 0.42], [0.46, -0.06, 0.02, 0.32], [-0.46, -0.08, 0.02, 0.3], [0.18, 0.28, -0.02, 0.28], [-0.2, 0.24, 0.02, 0.26], [0.78, -0.14, 0, 0.2], [-0.76, -0.15, 0, 0.19]]) ball(cg, r, [x, y, z], cm).castShadow = false;
  const cloudTag = tag(cg, `☁ 云平台 <b data-screen="cloud${name}"></b>`, [0, 0.8, 0], "tag tag-main");
  return { at: [cx, cy - 0.1, cz], tag: cloudTag, cm, g: cg, k: 1 };
}
const NET_R = net(ZR, { cloud: [3.9, 4.9, -2.6], name: "R" }); // 放在画面右上，别让中上方的引导框挡住
const NET_M = net(ZM, { cloud: [3.9, 4.95, -2.6], name: "M" }); // 同方案 1，放画面右上

// ---------- 数据流 ----------
// 4G 链路画成会流动的光带（数据一直往云上报）；有事发生时再走一颗带尾巴的光点（下发指令、故障码），光带同时变亮
// 电线上的指令（P1 P2、FQ12 通讯线）不另画线，光点沿真实电线走，走过的那根线亮一下
const C_CLOUD = new THREE.Color(C_4G), C_LOCAL = new THREE.Color(C_GO), C_FAULT = new THREE.Color(C_BAD);
const DOT_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(32, 32, 28, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
})();
const dot = (P, size) => {
  const p = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3)), new THREE.PointsMaterial({ size, sizeAttenuation: false, map: DOT_TEX, alphaTest: 0.05, transparent: true, depthTest: false, depthWrite: false }));
  p.renderOrder = 11;
  P.add(p);
  return p;
};
const lengths = (V) => V.reduce((L, v, k) => (k && L.push(L[k - 1] + v.distanceTo(V[k - 1])), L), [0]);
// 4G 上云的画法和 08 能效检测统一：发射点上方一组往上扩散的蓝色电波（signals.js 的 waves），一条往上拱的细弧线，
//   三颗小光点沿弧线一直往云上飞（数据在上报）；光点按镜头远近缩放，近看不挡东西、远看也找得到。
//   有事发生（下发指令、故障码）时再走一颗带尾巴的光点，弧线同时变亮、变成光点的颜色
const BEAMS = [];
const FLY = new THREE.SphereGeometry(1, 12, 8);
function beam(P, [from, to], show, { lift = 0.7 } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const mid = a.clone().lerp(b, 0.5);
  mid.y = Math.max(a.y, b.y) + lift;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const V = curve.getPoints(48);
  const color = new THREE.Color(C_4G);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(V), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  line.renderOrder = 10;
  line.raycast = () => {};
  P.add(line);
  const dots = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(FLY, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false }));
    m.renderOrder = 11;
    m.raycast = () => {};
    P.add(m);
    return m;
  });
  const wave = waves(P, from, { color: C_4G, size: 0.26 });
  const Lk = { V, L: lengths(V), P, line, dots, wave, color, curve, show, on: 0, boost: 0, t: Math.random() };
  BEAMS.push(Lk);
  return Lk;
}
const wire = (P, pts, cable) => {
  const V = pts.map((v) => new THREE.Vector3(...v));
  return { V, L: lengths(V), P, cable };
};
function along(Lk, u) {
  const d = u * Lk.L[Lk.L.length - 1];
  let k = 1;
  while (k < Lk.L.length - 1 && Lk.L[k] < d) k++;
  const f = (d - Lk.L[k - 1]) / (Lk.L[k] - Lk.L[k - 1] || 1);
  return Lk.V[k - 1].clone().lerp(Lk.V[k], f);
}
// 方案 1：B25LG ⇄（4G）⇄ 飞奕云；B25LG ⇄ 内机电控盒（P1 P2）
const R4G = beam(ZR, [RS.top, NET_R.at], () => SIM.online);
// ---- 方案库第 2 条「传感器联动」：后墙上的 4G 温度传感器（11-13 用户：温度传感器改成 4G 温度传感器，推荐产品里从无到有装上）----
// 产品库里对应的型号是 4G温湿度（造型、缩略图用它），讲解条上叫「4G 温度传感器」。挨着原线控器、和它一样高（照 09 号），读数直接走 4G 上云，不接 B25LG。
// 不用 piece()：场景方案 1 的产品里没有它，平时（不带 lib、别的方案）都不出现
const SNK = 1.5, SNP = [WC.x - 0.28, WC.y - 0.0645 * SNK, Z0 + 0.003];
const sens4g = new THREE.Group();
sens4g.position.set(...SNP);
sens4g.add(X.product("4G温湿度", SNK));
ZR.add(sens4g);
const sens4gTag = tag(sens4g, "4G 温度传感器", [0, 0.2, 0.03], "tag tag-hl");
sens4g.visible = false;
sens4gTag.userData.hidden = sens4gTag.userData.noId = true;
const SENS_TOP = [SNP[0], SNP[1] + 0.17, SNP[2] + 0.02];
const S4G = beam(ZR, [SENS_TOP, NET_R.at], () => LIBV.sens, { lift: 0.5 });
const RBUS = wire(ZR, RS.busPts, RS.bus);
const chip4g = tag(ZR, "4G 无线", R4G.curve.getPoint(0.42).toArray(), "tag tag-4g");
// 方案 2：没装 FQ12 时两台 B25LG 各自走 4G 到飞奕云，主备由云端执行；装了 FQ12 后 FQ12 接管，由它统一上云
const MBUS = [M1, M2].map((S) => wire(ZM, S.busPts, S.bus));
const MNET = [M1, M2].map((S) => beam(ZM, [S.top, NET_M.at], () => !SIM.fq && !LIBV.bare)); // 方案库「原本状态」还没装 B25LG：不画 4G
const MLOC = [M1, M2].map((S, k) => wire(ZM, [...fqPath(S, k ? 0.012 : -0.012), S.at485], FQC[k]));
const MFQ = beam(ZM, [[-0.35, 1.68, Z0 + 0.12], NET_M.at], () => SIM.fq); // FQ12 从控制箱顶上发
// 一次性的事件光点：头 + 三颗渐淡的尾巴，沿线跑一趟，到了执行 onArrive（可以接着发下一颗，串成一条链）
const PULSES = [];
const TAIL = [[15, 1], [11, 0.55], [8, 0.32], [5, 0.18]];
function pulse(Lk, { reverse = false, color = C_CLOUD, dur = 0.9, onArrive } = {}) {
  const parts = TAIL.map(([size, a], i) => {
    const p = dot(Lk.P, size);
    p.material.color.copy(color);
    p.material.opacity = a;
    p.renderOrder = 14 - i;
    return p;
  });
  PULSES.push({ Lk, reverse, t: 0, dur, parts, color, onArrive });
}
const killPulse = (e) => e.parts.forEach((p) => (e.Lk.P.remove(p), p.geometry.dispose(), p.material.dispose()));
function updatePulses(dt) {
  for (let k = PULSES.length - 1; k >= 0; k--) {
    const e = PULSES[k], Lk = e.Lk, len = Lk.L[Lk.L.length - 1];
    e.t = Math.min(1, e.t + dt / e.dur);
    const gap = Math.min(0.14, len * 0.05) / len;
    e.parts.forEach((p, i) => {
      const u = e.reverse ? 1 - e.t + i * gap : e.t - i * gap;
      p.visible = u >= 0 && u <= 1;
      p.geometry.attributes.position.setXYZ(0, ...along(Lk, Math.min(1, Math.max(0, u))).toArray());
      p.geometry.attributes.position.needsUpdate = true;
    });
    if (Lk.cable) (Lk.cable.hot = Math.max(Lk.cable.hot, Math.sin(Math.PI * e.t))), Lk.cable.hotColor.copy(e.color);
      if (Lk.line) (Lk.boost = 1), Lk.color.copy(e.color);
    if (e.t >= 1) {
      PULSES.splice(k, 1);
      killPulse(e);
      e.onArrive?.();
    }
  }
}
function updateBeams(dt, st) {
  const cam = X.camera;
  for (const B of BEAMS) {
    const zoneOn = (B.P === ZR) === (st.mode === 1);
    const cut = B.P === ZM && !SIM.cloud; // 断网：机房到云平台的 4G 链路断了，整条收掉（恢复联网时再亮起来）
    B.on = ease(B.on, zoneOn && B.show() && !cut ? 1 : 0, dt, 0.35);
    B.boost = Math.max(0, B.boost - dt / 0.6);
    if (B.boost === 0) B.color.copy(C_CLOUD);
    const show = B.on > 0.02;
    B.line.visible = show;
    B.line.material.opacity = (0.6 + 0.35 * B.boost) * B.on;
    B.line.material.color.copy(B.color);
    B.t = (B.t + dt * 0.3) % 1;
    B.dots.forEach((m, i) => {
      m.visible = show;
      if (!show) return;
      m.position.copy(B.curve.getPoint((B.t + i / 3) % 1));
      m.scale.setScalar(THREE.MathUtils.clamp(cam.position.distanceTo(m.position) * 0.0042, 0.018, 0.2));
      m.material.opacity = B.on;
      m.material.color.copy(B.color);
    });
    B.wave(dt, B.on, cam);
  }
}
// 清掉路上的光点（切方案、重放安装、加装 / 移除 FQ12 时）：机器直接到位，故障切换不会卡在半路
function clearPulses() {
  for (const e of PULSES.splice(0)) killPulse(e);
  linkAnim = null;
  SIM.act = [...SIM.sent];
  if (SIM.faultUnit != null && SIM.faultUnit === SIM.lead) SIM.lead = 1 - SIM.faultUnit;
}

// ---------- 右侧卡片面板：云平台上这台空调的控制卡片（可以点）。方案 1 远程开关机、调温、看预设日程；方案 2 看主备、收告警、手动切主用 ----------
// 不画成手机 App（不确定有没有客户 App，用户 11-04 要求换成卡片面板）；安装演示时卡片显示视频里的两个微信小程序
const phone = document.createElement("aside");
phone.className = "fc-phone";
phone.innerHTML = `<div class="ph-head"><span class="ph-who"></span><span class="ph-clock">场景时间 <b class="ph-time"></b> <span class="ph-day"></span></span></div><div class="ph-screen"><div class="ph-push"><i></i><span></span></div><div class="ph-body"></div></div>`;
document.body.appendChild(phone);
const phWho = phone.querySelector(".ph-who"), phTime = phone.querySelector(".ph-time"), phDay = phone.querySelector(".ph-day"), phBody = phone.querySelector(".ph-body"), phPush = phone.querySelector(".ph-push");
let phHtml = "", pushT = 0;
function push(text, kind = "info") {
  phPush.className = `ph-push show ${kind}`;
  phPush.querySelector("i").textContent = kind === "bad" ? "!" : "✓";
  phPush.querySelector("span").textContent = text;
  pushT = 3.8;
}
const POWER = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M12 3.5v8"/><path d="M6.7 6.9a7.4 7.4 0 1 0 10.6 0"/></svg>`;
const when = (t) => {
  const d = Math.floor(t / 1440) - Math.floor(SIM.t / 1440);
  return `${d === 0 ? "" : d === 1 ? "明天 " : `周${DAYS[dayOf(t)]} `}${hhmm(t)}`;
};
const busy = () => !!linkAnim || PULSES.length > 0 || fqSeq.running;
// 手机里会一直变的数字（温度、累计运行）单独刷新，不重画整块：重画会让正在点的按钮失效
function body1() {
  if (story.running && story.ch < 5) return storyCard();
  const head = `<div class="ph-title"><small>办公室 · 一拖一</small>办公室空调<i class="ph-rt">室温 <span data-ph-rt></span></i></div>`;
  // 安装时手机上用的两个微信小程序（视频里的叫法）：「VRF 网关蓝牙配置」配网关，「空调集中管理系统」扫码绑定房间
  if (!SIM.online && SIM.phase === "ble") {
    const done = SIM.bleT >= 1;
    return `<div class="ph-title"><small>微信小程序</small>VRF 网关蓝牙配置</div>
      <div class="ph-step ok">蓝牙已连接 B25LG</div>
      <div class="ph-step ok">选空调品牌，匹配程序</div>
      <div class="ph-step ${done ? "ok" : "run"}">程序升级 <i class="ph-prog"><i data-ph-prog></i></i></div>
      <div class="ph-step ${done ? "ok" : ""}">${done ? "网关重启完成 · 控制验证通过" : "升级完成后网关重启"}</div>`;
  }
  if (!SIM.online && SIM.phase === "bind")
    return `<div class="ph-title"><small>微信小程序</small>空调集中管理系统</div>
      <div class="ph-step ok">扫码添加设备 SN</div>
      <div class="ph-step ok">绑定空调与房间：办公室</div>
      <div class="ph-step run">等待上线云平台…</div>`;
  if (!SIM.online) return `${head}<div class="ph-wait"><i></i>${SIM.powered ? "等待配置…" : "等待安装上电…"}</div>`;
  const on = SIM.act[0], b = busy();
  const sub = b
    ? "指令发送中…"
    : manualOn()
      ? SIM.manual.on ? `远程开机 · ${hhmm(SIM.manual.until)} 自动关` : `远程关机 · ${when(nextOn(SIM.t))} 恢复日程`
      : on ? `按日程运行 · ${hhmm(OFF_AT)} 自动关` : `${when(nextOn(SIM.t))} 按日程开机`;
  const days = DAYS.map((d, i) => `<i class="${i >= 5 ? "off" : "w"}${i === dayOf() ? " now" : ""}">${d}</i>`).join("");
  const nb = nextBoundary(SIM.t), nextOnIs = minute(nb) === ON_AT; // 下一次日程动作是开机还是关机
  const inStory = story.running && story.ch === 5; // 演示第 ⑤ 章：上面加章节条，下面加「结束演示」
  return `${inStory ? chipsHtml() : ""}${head}
    <div class="ph-pw"><button type="button" class="ph-power ${on ? "on" : ""} ${b ? "busy" : ""}" data-ph="power" aria-label="远程开关机">${POWER}</button>${SIM.tapped || b ? "" : `<span class="ph-hint">点这里<br>远程开关</span>`}</div>
    <div class="ph-state">${on ? "<b>运行中</b> 制冷" : "<b>已关机</b>"}</div>
    <div class="ph-set ${on && !b ? "" : "dim"}"><button type="button" data-ph="dn" aria-label="调低">−</button><span>设定 <b>${SET}</b> ℃</span><button type="button" data-ph="up" aria-label="调高">+</button></div>
    <div class="ph-sub">${sub}</div>
    <div class="ph-card"><div class="ph-k">预设日程<em>已启用 · 到点自动执行</em></div>
      <div class="ph-note">提前在云平台设好，到点自动给空调下发开关机，不用人去按</div>
      <div class="ph-days">${days}</div>
      <div class="ph-plan${nextOnIs ? " next" : ""}"><span>工作日 ${hhmm(ON_AT)}</span>开机 ${SCHED_SET} ℃</div>
      <div class="ph-plan${nextOnIs ? "" : " next"}"><span>工作日 ${hhmm(OFF_AT)}</span>关机</div>
      <div class="ph-plan off"><span>周六、周日</span>不开机</div></div>${inStory ? endBtn : ""}`;
}
const snapshot = () => ({ mrT: SIM.mrT, act: [...SIM.act], lead: SIM.lead, faultUnit: SIM.faultUnit, hours: [...SIM.hours], alarms: [...SIM.alarms], at: hhmm(minute()) });
function body2() {
  const s = SIM.snap ?? SIM; // 断网时手机只能显示最后一次收到的数据
  const can = SIM.cloud && !busy();
  const row = (k) => {
    const bad = s.faultUnit === k, run = s.act[1 + k], lead = k === s.lead;
    const role = bad ? "故障 · 停机" : run ? (lead ? "主用 · 运行" : "交接中") : lead ? "主用 · 启动中" : "备用 · 待机";
    const right = !bad && !lead && !run && can ? `<button type="button" data-ph="lead" data-k="${k}">设为主用</button>` : `<em data-ph-h="${k}"></em>`;
    return `<div class="ph-u ${bad ? "bad" : run ? "on" : ""}"><b>${k + 1}#</b><span>${role}</span>${right}</div>`;
  };
  const al = s.alarms[0];
  return `<div class="ph-title"><small>机房 · 两套互为备用</small>机房空调</div>
    <div class="ph-temp"><b data-ph-mrt></b><span>℃</span></div>
    <div class="ph-sub">机房温度 · 设定 ${MR_SET} ℃</div>
    <div class="ph-mode ${SIM.fq ? "loc" : ""}">${SIM.fq ? "主备由现场 FQ12 执行 · 断网照常" : "主备由云平台执行 · 每 4 小时轮换"}</div>
    <div class="ph-units">${row(0)}${row(1)}</div>
    <div class="ph-alarm ${al ? "bad" : ""}"><b>最近告警</b><span>${al ? `${al.at} ${al.text}` : "暂无"}</span></div>
    ${SIM.snap ? `<div class="ph-off"><b>设备离线</b><span>最后更新 ${SIM.snap.at}</span></div>` : ""}`;
}
function renderPhone(st, dt) {
  phTime.textContent = hhmm(minute());
  phDay.textContent = `周${DAYS[dayOf()]}`;
  const html = st.mode === 1 ? body1() : body2();
  if (html !== phHtml) phBody.innerHTML = phHtml = html;
  const s = SIM.snap ?? SIM;
  const rt = phBody.querySelector("[data-ph-rt]");
  if (rt) (rt.textContent = `${fmt(SIM.roomT)} ℃`), rt.parentElement.classList.toggle("cool", SIM.roomT < 26.8);
  const pg = phBody.querySelector("[data-ph-prog]");
  if (pg) pg.style.width = `${Math.round(Math.min(1, SIM.bleT) * 100)}%`;
  phWho.textContent = st.mode === 1 && story.running ? "B25LG 演示" : "云平台 · 远程控制";
  const ws = phBody.querySelector("[data-st-waste]");
  if (ws) ws.textContent = `${fmt(Math.max(0, SIM.t - OFF_AT) / 60)} 小时`;
  const mt = phBody.querySelector("[data-ph-mrt]");
  if (mt) mt.textContent = fmt(s.mrT);
  phBody.querySelectorAll("[data-ph-h]").forEach((el) => (el.textContent = `${Math.floor(s.hours[+el.dataset.phH])} h`));
  if (pushT > 0 && (pushT -= dt) <= 0) phPush.classList.remove("show");
}
phone.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ph]");
  if (b?.dataset.ph === "power") phoneTap();
  if (b?.dataset.ph === "up") phoneSet(+1);
  if (b?.dataset.ph === "dn") phoneSet(-1);
  if (b?.dataset.ph === "lead") phoneSwitch(+b.dataset.k);
  const c = e.target.closest("[data-st]");
  if (c) e.stopPropagation();
  if (c?.dataset.st === "end") story.stop();
  else if (c) story.jump(+c.dataset.st);
});

// ---------- 一行字幕：安装步骤、到点开关机、轮换、故障；出现几秒就收起 ----------
const capEl = document.createElement("div");
capEl.className = "fc-cap";
document.body.appendChild(capEl);
let capT = 0;
function cap(text, { n = 0, sw = null, hold = 2.6 } = {}) {
  if (story.running) return; // 演示时由引导框说话（cap 只在运行时调用，story 早就定义好了）
  if (LIB_N && !LIBV.live) return; // 方案库：只有点了「推荐产品」在播的时候才出字幕（进场、切方案的提示不出）
  capEl.innerHTML = `${n ? `<span class="cap-n">${n}</span>` : ""}${sw ? `<i class="cap-sw" style="background:${sw}"></i>` : ""}<span>${text}</span>`;
  capEl.classList.add("on");
  capT = hold;
}
function updateCap(dt) {
  if (capT > 0 && (capT -= dt) <= 0) capEl.classList.remove("on");
  // 页面中上方、右侧卡片左边那块空地的正中
  const pr = phone.getBoundingClientRect();
  const cx = `${(innerWidth > 760 && pr.width ? pr.left - 12 : innerWidth) / 2}px`;
  capEl.style.left = guide.style.left = cx;
}
// 事件发生时，对应的标签闪一下
function flash(el) {
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

// ---------- 手机 ⇄ 飞奕云的连线：发指令、收推送的那一下才出现 ----------
const NS = "http://www.w3.org/2000/svg";
const linkSvg = document.createElementNS(NS, "svg");
linkSvg.setAttribute("class", "fc-link");
const linkPath = document.createElementNS(NS, "path"), linkHead = document.createElementNS(NS, "circle");
linkHead.setAttribute("r", "6");
linkSvg.append(linkPath, linkHead);
document.body.appendChild(linkSvg);
let linkAnim = null;
const lp = new THREE.Vector3();
function phoneLink({ toPhone = false, color = C_4G, at, from = null, done }) {
  linkAnim = { toPhone, color, at: new THREE.Vector3(...at), from, t: 0, dur: 0.8, done };
}
function updateLink(dt) {
  const a = linkAnim;
  linkSvg.style.opacity = a ? 1 : 0;
  if (!a) return;
  a.t = Math.min(1, a.t + dt / a.dur);
  const pr = phone.getBoundingClientRect();
  const br = (a.from ?? phone.querySelector('[data-ph="power"]'))?.getBoundingClientRect();
  const A = [pr.left - 4, br && br.height && !a.toPhone ? br.top + br.height / 2 : pr.top + 64];
  lp.copy(a.at).project(X.camera);
  const B = [((lp.x + 1) / 2) * innerWidth, ((1 - lp.y) / 2) * innerHeight];
  const C = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - 80];
  linkPath.setAttribute("d", `M${A[0].toFixed(1)},${A[1].toFixed(1)} Q${C[0].toFixed(1)},${C[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}`);
  linkPath.setAttribute("stroke", a.color);
  linkHead.setAttribute("fill", a.color);
  const u = a.toPhone ? 1 - a.t : a.t;
  const q = (i) => (1 - u) ** 2 * A[i] + 2 * (1 - u) * u * C[i] + u ** 2 * B[i];
  linkHead.setAttribute("cx", q(0).toFixed(1));
  linkHead.setAttribute("cy", q(1).toFixed(1));
  if (a.t >= 1) {
    linkAnim = null;
    a.done?.();
  }
}

// 顶栏加「编号」开关（和「标注」并排）；编号是给工程师对图用的
{
  const tools = document.querySelector(".fs-tools");
  const btn = document.createElement("button");
  btn.type = "button";
  const sync = () => ((btn.textContent = `编号：${X.state.ids ? "开" : "关"}`), btn.setAttribute("aria-pressed", String(X.state.ids)));
  btn.addEventListener("click", () => ((X.state.ids = !X.state.ids), sync()));
  sync();
  tools?.insertBefore(btn, tools.querySelector("[data-reset]"));
}

// ---------- 分步演示：一步一句字幕，到时间自动走下一步 ----------
function seq(steps, finish) {
  return {
    running: false,
    k: -1,
    t: 0,
    start() {
      this.running = true;
      this.k = -1;
      this.t = 0;
    },
    stop(done = true) {
      if (!this.running) return;
      this.running = false;
      if (done) finish?.();
    },
    tick(dt) {
      if (!this.running) return;
      this.t += dt;
      if (this.k >= 0 && this.t < steps[this.k].d) return;
      this.k++;
      this.t = 0;
      if (this.k >= steps.length) return this.stop();
      const s = steps[this.k];
      s.go?.();
      if (s.text) cap(s.text, { n: s.n, sw: s.sw, hold: s.d + 0.4 });
    },
  };
}

// ---------- 方案 1 演示：五章的小故事（点「▶ 演示」才开始，不自动播放；右侧卡片上可以点章节跳着看、随时结束） ----------
// ① 原来：只有墙上的原线控器，下班人走了没人关，空调空转一整夜，人不在现场也没法管
// ② 需要：到点自动开关、人不在也能远程控制，最好不换空调、不重新布线
// ③ 引入 B25LG：在电控盒前亮个相，卡片讲清它是什么、能干什么
// ④ 安装：照飞奕安装调试视频压成 6 步（断电开壳 → 接通讯线、电源线 → 挂上 B25LG → 上电配置绑定 → 没问题再装回外壳）
// ⑤ 效果：上线 → 周一 08:30 按预设日程自动开 → 18:00 下班自动关（对比第 ① 章）→ 19:30 加班前云平台远程开机 → 交给观众自己点
const CLOSE = (() => {
  const tgt = new THREE.Vector3(RS.ex + 0.03, YB + 0.13, UZ - 0.02); // 电控盒（盖板打开后的盒内）和旁边挂着的 B25LG 一起入画
  const pos = tgt.clone().add(new THREE.Vector3(0.85, 0.12, 0.5).normalize().multiplyScalar(1.35)); // 差不多正对端板，镜头在楼板下面
  return { pos: pos.toArray(), target: tgt.toArray() };
})();
const MON = 3 * 1440; // 场景从周五开始：+3 天是下周一
const overview = () => X.flyTo(VIEWS[1].pos, VIEWS[1].target);
function goOnline() {
  // 镜头先拉回全景，再连上云平台：数据从 B25LG 走 4G 上去
  X.flyTo(VIEWS[1].pos, VIEWS[1].target, () => {
    if (story.running && story.ch !== 5) return; // 已经跳到别的章了
    SIM.online = true;
    pulse(R4G, { dur: 1.3, onArrive: () => (flash(NET_R.tag.element), push("办公室空调 已上线", "info")) });
  });
}
// 每一步：go 放这一步的动画；end 直接摆成这一步做完的样子（点「下一步」跳过动画、点「上一步」倒回去时用）；
//   clock 是这一步的场景时钟 [[每秒走几分钟, 走到哪]]；d 是这一步至少放几秒；wait：等指令光点走完
// 不自动往下走：这一步放完，「下一步」按钮亮起来，观众点了才往下（用户 11-06：看的人反应不过来，要手动上一步、下一步）
const showB = () => ((RS.b.userData.only = [1]), (RS.bGoal = RS.bT = 0));
const powerOff = () => ((SIM.act[0] = SIM.sent[0] = false), (RS.b.userData.only = [1]));
const runAt = (on) => (SIM.act[0] = SIM.sent[0] = on);
const CHAPTERS = [
  { name: "原来", steps: [
    { d: 1.6, text: "原来：只有墙上的原线控器，开关得走到墙边按", go: () => (overview(), flash(wcTag.element)) },
    { d: 3.0, text: "18:00 下班人走了，没人关，空调空转一整夜", clock: [[12, OFF_AT + 1], [110, 23 * 60]], end: () => (SIM.t = 23 * 60) },
    { d: 1.2, text: "人不在现场没法关，空调开没开也不知道" },
  ] },
  { name: "需要", steps: [
    { d: 2.2, text: "需要：到点自动开关、远程控制，不换空调不重新布线", go: overview },
  ] },
  { name: "B25LG", steps: [
    { d: 1.4, text: "飞奕 B25LG 风管机控制器，装在电控盒旁", go: () => (showB(), X.flyTo(CLOSE.pos, CLOSE.target)), end: showB },
    { d: 1.0, text: "接线控通讯口就能控制；内置 4G 上云，原面板照常用" },
  ] },
  { name: "安装", steps: [
    { d: 1.4, text: "B25LG 先固定到电控盒旁边", go: () => ((RS.b.userData.only = [1]), (RS.bGoal = 1), X.flyTo(CLOSE.pos, CLOSE.target)), end: () => ((RS.b.userData.only = [1]), (RS.bGoal = RS.bT = 1)) },
    { d: 1.8, text: "断电，打开检修口，取下电控盒外壳", go: () => (powerOff(), (RS.hatchGoal = RS.coverGoal = 1)), end: () => (powerOff(), (RS.hatchGoal = RS.coverGoal = RS.hatchT = RS.coverT = 1)) },
    { d: 1.8, text: "2 芯屏蔽线并到线控通讯端子，L N 引出电源", sw: C_BUS, go: () => (RS.bus.goal = RS.pw.goal = 1), end: () => (RS.bus.goal = RS.pw.goal = RS.bus.f = RS.pw.f = 1) },
    { d: 1.4, text: "接到 B25LG：通讯线接 P1 P2，电源接 火L 零N", go: () => (RS.pw.endOn = RS.bus.endOn = true), end: () => (RS.pw.endOn = RS.bus.endOn = true) },
    { d: 2.2, text: "上电（外壳先不装），小程序蓝牙配置", go: () => ((SIM.powered = true), (SIM.powerT = 0), (SIM.phase = "ble"), (SIM.bleT = 0)), end: () => ((SIM.powered = true), (SIM.powerT = 2), (SIM.phase = "ble"), (SIM.bleT = 1)) },
    { d: 1.0, text: "扫码绑定到「办公室」，试开关正常", go: () => (SIM.phase = "bind"), end: () => (SIM.phase = "bind") },
    { d: 1.6, text: "没问题了，装回外壳，盖上检修口", go: () => (RS.coverGoal = RS.hatchGoal = 0), end: () => (RS.coverGoal = RS.hatchGoal = RS.coverT = RS.hatchT = 0) },
  ] },
  { name: "效果", steps: [
    { d: 2.6, wait: true, text: "B25LG 走 4G 连上云平台", sw: C_4G, go: () => ((SIM.installed = true), (SIM.phase = "on"), goOnline()), end: () => ((SIM.installed = SIM.online = true), (SIM.phase = "on")) },
    { d: 1.0, wait: true, text: "快进到周一：08:30 按预设日程自动开机 26 ℃", go: () => ((SIM.t = MON + 8 * 60 + 22), (SIM.manual = null)), clock: [[4, MON + ON_AT + 1]], end: () => ((SIM.t = MON + ON_AT + 1), (SIM.manual = null), runAt(true), (SET = SCHED_SET)) },
    { d: 1.0, wait: true, text: "18:00 下班到点，云平台自动关机，不再空转", clock: [[260, MON + OFF_AT - 3], [3, MON + OFF_AT + 1]], end: () => ((SIM.t = MON + OFF_AT + 1), runAt(false)) },
    { d: 1.4, wait: true, text: "19:30 要回来加班？路上就能远程开机", go: () => ((SIM.t = MON + 19 * 60 + 30), phoneTap()), end: () => ((SIM.t = MON + 19 * 60 + 30), (SIM.manual = { on: true, until: SIM.t + 120 }), (SIM.tapped = true), runAt(true)) },
    { d: 0.5, text: "演示完了：右侧卡片可以自己点" },
  ] },
  // ---- 下面一章只给方案库第 3 条「多机互为备用 · 云端主备（4G）」的推荐产品用（11-13 用户：要像快速上云远程控制一样有安装 B25LG 的动画） ----
  // 机房两台风管机各装一个 B25LG（接法同办公室）→ 4G 上云 → 运行那台故障，云平台立即开另一台。前提：两台 B25LG 都还没装（libBare）
  { name: "机房装 B25LG", lib: true, prep: () => libMRoomPrep(), steps: [
    { d: 1.6, text: "断电，打开 1# 风管机检修口，取下电控盒外壳", go: () => (X.flyTo(...closeOf(M1)), mOpen(true)), end: () => mOpen(true, true) },
    { d: 1.8, text: "2 芯屏蔽线并到线控通讯端子，L N 引出电源", go: () => mWire(), end: () => mWire(true) },
    { d: 1.6, text: "挂上 B25LG：通讯线接 P1 P2，电源接 火L 零N", go: () => mHang(), end: () => mHang() },
    { d: 1.6, text: "装回外壳、盖上检修口；2# 风管机同样装好", go: () => (mOpen(false), X.flyTo(VIEWS[2].pos, VIEWS[2].target)), end: () => mOpen(false, true) },
    { d: 1.6, wait: true, text: "两台 B25LG 走 4G 连上云平台", go: () => mOnline(true), end: () => mOnline(false) },
    { d: 3.0, wait: true, text: "1# 运行中出故障：B25LG 读到故障码，经 4G 报到云平台", go: () => ((X.state.fault = true), X.sync()) },
    { d: 1.8, text: "云平台立即开 2#，并把告警推到手机；平时每 4 小时轮换主备" },
  ] },
  // ---- 下面一章只给方案库第 2 条「传感器联动」的推荐产品用：墙上原来没有传感器，从无到有装上 4G 温度传感器 ----
  // 11-13 用户：前面还要有 B25LG 的安装——这一章开头接上第 ④ 章「安装」的 7 步 + 上线一步（见 CHAPTERS 后面的 unshift），再装传感器
  { name: "装 B25LG + 4G 温度传感器", lib: true, prep: () => libSensPrep(), steps: [
    { d: 1.6, text: "接着装传感器：墙上只有原线控器，工位区没有测温点", go: () => (LIB_CAM.sens(), flash(wcTag.element)) },
    { d: 2.6, text: "4G 温度传感器装到后墙、挨着原线控器，测工位区实际温度", go: () => sensIn(true), end: () => sensIn(false) },
    { d: 1.8, wait: true, text: "内置 4G，不用布线：读数直接报到云平台", go: () => (LIB_CAM.all(), pulse(S4G, { dur: 1.3, onArrive: () => flash(NET_R.tag.element) })), end: () => LIB_CAM.all() },
    { d: 2.0, wait: true, text: "云平台按实际室温经 B25LG 调风管机：到了就停、偏了再开", go: () => pulse(R4G, { reverse: true, dur: 1.1, onArrive: () => flash(RS.tagObj.element) }) },
    { d: 1.4, text: "不再冷过头，没人时不白开，减少浪费" },
  ] },
];
// 传感器联动那一章：开头先放 B25LG 安装（第 ④ 章的步骤复制一份）和上线
CHAPTERS[6].steps.unshift(...CHAPTERS[3].steps.map((x) => ({ ...x })), {
  d: 2.0, wait: true, text: "B25LG 走 4G 连上云平台",
  go: () => (libB25Online(), overview(), pulse(R4G, { dur: 1.3, onArrive: () => flash(NET_R.tag.element) })),
  end: libB25Online,
});
// 本地主备（lib=4）的「预设安装」：机房装 B25L（照上面机房装 B25LG 的前 5 步）→ 后墙加装 FQ12
const fqDone = () => {
  fqSeq.stop(false);
  X.state.fq = true;
  SIM.fqWant = SIM.fq = SIM.fqShow = true;
  SIM.cabT = 1;
  FQC.forEach((c) => (c.goal = c.f = 1));
  X.sync();
};
CHAPTERS.push({ name: "机房装 B25L + FQ12", lib: true, prep: () => libMRoomPrep(), steps: [
  ...CHAPTERS[5].steps.slice(0, 5).map((x) => ({ ...x, text: x.text.replaceAll("B25LG", "B25L") })),
  { d: 5.5, wait: true, text: "后墙加装 FQ12 本地控制箱，通讯线接到两台 B25L 的 A2 B2 口", go: () => (LIB_CAM.fq(), (X.state.fq = true), X.sync()), end: fqDone },
  { d: 1.6, text: "主备改由现场 FQ12 执行：断网也照常切换", go: () => LIB_CAM.all() },
] });
const DEMO_N = CHAPTERS.filter((c) => !c.lib).reduce((n, c) => n + c.steps.length, 0); // 整段「▶ 演示」的步数（前 5 章）
// ---- 装 4G 温度传感器用的小工具 ----
function sensShow(on) {
  LIBV.sens = on;
  setVis(sens4g, on);
  sens4gTag.userData.hidden = !on;
}
// anim：放大 3.5 倍在墙前亮相、边缩小边贴到墙上（照 ⑥ 的 B25LG 飞入）；否则直接装好
function sensIn(anim) {
  if (!anim) return void (bFlyStop(), sensShow(true)); // 跳过动画（点「下一步」）：飞到一半的先收掉
  bFly(sens4g, "+1 4G 温度传感器", { mag: 2.2, off: 0.3, lift: 0.12, done: () => sensShow(true) }); // 贴到墙上了才有标签、4G 线
}
// 摆成「B25LG 在电控盒前亮相、还没装；墙上也没有传感器」（和第 ④ 章开头一样）
function libSensPrep() {
  prep(4);
  bFlyStop();
  sensShow(false);
}
function libB25Online() {
  SIM.installed = SIM.online = true;
  SIM.phase = "on";
}
// ---- 机房装 B25LG 用的小工具 ----
const closeOf = (S) => {
  const tgt = new THREE.Vector3(S.ex + 0.03, YB + 0.13, UZ - 0.02);
  const pos = tgt.clone().add(new THREE.Vector3(0.85, 0.12, 0.5).normalize().multiplyScalar(1.6));
  return [pos.toArray(), tgt.toArray()];
};
const MSETS = () => [M1, M2];
// 检修口、电控盒盖：open 打开 / 盖上；now 直接到位
function mOpen(open, now = false) {
  for (const S of MSETS()) {
    S.hatchGoal = S.coverGoal = open ? 1 : 0;
    if (now) S.hatchT = S.coverT = S.hatchGoal;
  }
}
function mWire(now = false) {
  for (const S of MSETS()) {
    S.pw.goal = S.bus.goal = 1;
    if (now) S.pw.f = S.bus.f = 1;
  }
}
function mHang() {
  for (const S of MSETS()) {
    S.b.userData.only = [2]; // 场景框架让它从上面落下来
    S.pw.endOn = S.bus.endOn = true;
  }
}
// 上云：云平台和 4G 线出来，两台各发一个光点到云平台
function mOnline(anim) {
  libBare(false);
  if (anim) MNET.forEach((L, k) => pulse(L, { dur: 1.2, onArrive: () => k === 1 && flash(NET_M.tag.element) }));
}
// 摆成「机房两台都还没装 B25LG」：开关、故障回到原样，云平台不显示
function libMRoomPrep() {
  const st = X.state;
  st.fault = false;
  st.fq = false;
  st.cloud = true;
  SIM.fault = false;
  SIM.faultUnit = null;
  SIM.hold = 0;
  const want = desired();
  SIM.sent = [...want];
  SIM.act = [...want];
  libBare(true);
  mOpen(false, true);
  X.sync();
  X.flyTo(VIEWS[2].pos, VIEWS[2].target);
}
const FLAT = CHAPTERS.flatMap((c, ci) => c.steps.map((st, si) => ({ ...st, ch: ci + 1, si })));
const firstOf = (ch) => FLAT.findIndex((x) => x.ch === ch);
// 摆成某一章开头的样子
function prep(ch) {
  if (CHAPTERS[ch - 1]?.lib) return void (clearPulses(), (linkAnim = null), CHAPTERS[ch - 1].prep?.());
  clearPulses();
  linkAnim = null;
  SIM.manual = null;
  SIM.reason = "";
  SIM.tapped = false;
  SIM.installed = SIM.powered = ch >= 5;
  SIM.online = false;
  SIM.powerT = 2;
  SIM.phase = ch >= 5 ? "on" : "wait";
  RS.b.userData.only = ch >= 3 ? [1] : [];
  RS.bGoal = RS.bT = ch >= 5 ? 1 : 0;
  const wired = ch >= 5 ? 1 : 0;
  RS.pw.f = RS.pw.goal = RS.bus.f = RS.bus.goal = wired;
  RS.pw.endOn = RS.bus.endOn = !!wired;
  RS.hatchGoal = RS.coverGoal = RS.hatchT = RS.coverT = 0;
  SIM.t = ch === 1 ? 17 * 60 + 35 : 23 * 60;
  SIM.act[0] = SIM.sent[0] = ch <= 3; // 第 ① ～ ③ 章空调一直开着；安装要断电
  SET = SCHED_SET;
  SIM.roomT = ch <= 3 ? SET : 27.6;
  if (ch === 3 || ch === 4) X.flyTo(CLOSE.pos, CLOSE.target);
  else overview();
}
const story = (window.__story = {
  running: false,
  ch: 0,
  k: -1,
  t: 0,
  ready: false,
  lib: null, // 方案库在放哪一段：{ from, to, title }（FLAT 里第几步到第几步）；null 是整段演示
  auto: false, // 自动播放：这一步放完停一会儿自动下一步；关着时等观众点「下一步」
  hold: 0,
  start() {
    this.jump(1);
  },
  jump(ch) {
    this.goto(firstOf(ch));
  },
  // 跳到第 k 步：先摆成这一章开头的样子，把这一章前面几步直接摆成做完的样子，再放第 k 步
  goto(k) {
    const ch = FLAT[k].ch;
    prep(ch);
    for (let i = firstOf(ch); i < k; i++) FLAT[i].end?.();
    clearPulses();
    linkAnim = null;
    this.running = true;
    this.play(k);
  },
  play(k) {
    this.k = k;
    this.t = 0;
    this.hold = 0;
    this.ready = false;
    const n = FLAT[k];
    this.ch = n.ch;
    n.go?.();
    guideDraw();
  },
  // 下一步：这一步还没放完就直接摆成做完的样子
  next() {
    if (!this.running || (this.lib && this.k >= this.lib.to)) return; // 方案库只放这一块的那几步，到头就停在那里
    if (!this.ready) FLAT[this.k].end?.(), clearPulses(), (linkAnim = null);
    if (!this.lib && this.k + 1 >= DEMO_N) return this.stop(); // 整段演示放到第 5 章完；方案库那一章到 lib.to 就停（上面已经挡住）
    this.play(this.k + 1);
  },
  prev() {
    if (this.running && this.k > (this.lib ? this.lib.from : 0)) this.goto(this.k - 1);
  },
  // 演示结束（或点「结束演示」、切到方案 2）：回到装好、上线的状态，时钟照常走
  stop() {
    if (!this.running) return;
    this.running = false;
    this.ch = 0;
    clearPulses();
    linkAnim = null;
    SIM.installed = SIM.online = SIM.powered = true;
    SIM.phase = "on";
    SIM.powerT = 2;
    RS.b.userData.only = [1];
    RS.bGoal = RS.bT = 1;
    RS.pw.f = RS.pw.goal = RS.bus.f = RS.bus.goal = 1;
    RS.pw.endOn = RS.bus.endOn = true;
    RS.hatchGoal = RS.coverGoal = 0;
    SIM.sent[0] = SIM.act[0];
    phHtml = "";
    guideDraw();
  },
  // 这一步的场景时钟：还没走到的第一段
  clock() {
    const c = this.running && FLAT[this.k];
    return c && c.clock ? c.clock.map(([rate, until]) => ({ rate: rate * (this.lib ? LIB_FAST : 1), until })).find((x) => SIM.t < x.until) ?? null : null;
  },
  tick(dt) {
    if (!this.running) return;
    if (this.ready) {
      if (this.auto && (this.hold += dt) > (this.lib ? 0.5 : 1.6)) this.next(); // 方案库步间只停 0.5 秒
      return;
    }
    this.t += dt * (this.lib ? LIB_FAST : 1);
    const c = FLAT[this.k];
    if (this.t >= c.d && !this.clock() && !(c.wait && busy())) (this.ready = true), guideDraw();
  },
});
const I_PLAY = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>`;
const I_PAUSE = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="2.2" y="1.8" width="2.6" height="8.4" rx=".6" fill="currentColor"/><rect x="7.2" y="1.8" width="2.6" height="8.4" rx=".6" fill="currentColor"/></svg>`;
// 页面中上方的引导框（毛玻璃）：这一步说什么 + 上一步 / 下一步
const guide = document.createElement("div");
guide.className = "fc-guide";
document.body.appendChild(guide);
let guideKey = "";
function guideDraw() {
  const n = story.running && FLAT[story.k];
  guide.classList.toggle("on", !!n);
  if (!n) return (guideKey = "");
  const key = `${story.k}|${story.ready}|${story.auto}|${story.lib?.from}`;
  if (key === guideKey) return;
  guideKey = key;
  const last = story.k === DEMO_N - 1;
  // 方案库：写「原本状态 · 第 i / n 步」，放到最后一步「下一步」变灰（不出「结束演示」，照 09 号）
  const L = story.lib;
  if (L) {
    const i = story.k - L.from;
    guide.innerHTML = `<b>${NO(i)}</b><span>${n.text}</span>`;
    libStepsMark();
    return;
  }
  guide.innerHTML = `<span class="cap-n">${n.ch}</span><div class="g-txt"><small>第 ${n.ch} 章 · ${CHAPTERS[n.ch - 1].name}<i>${story.k + 1} / ${DEMO_N}</i></small><span>${n.text}</span></div>
    <div class="g-btns"><button type="button" data-g="auto" class="g-auto ${story.auto ? "on" : ""}" title="${story.auto ? "暂停自动播放" : "自动播放"}">${story.auto ? `${I_PAUSE}暂停` : `${I_PLAY}自动播放`}</button><button type="button" data-g="prev" ${story.k ? "" : "disabled"}>‹ 上一步</button><button type="button" data-g="next" class="${story.ready && !story.auto ? "ready" : ""}">${last ? "结束演示" : "下一步 ›"}</button></div>`;
}
guide.addEventListener("click", (e) => {
  const b = e.target.closest("[data-g]");
  if (b?.dataset.g === "next") story.next();
  if (b?.dataset.g === "prev") story.prev();
  if (b?.dataset.g === "auto") (story.auto = !story.auto), (story.hold = 0), guideDraw();
});
// 卡片上的章节条：点哪章跳哪章
const chipsHtml = () => `<div class="st-chips">${CHAPTERS.filter((c) => !c.lib).map((c, i) => `<button type="button" data-st="${i + 1}" class="${i + 1 === story.ch ? "on" : i + 1 < story.ch ? "done" : ""}"><b>${i + 1}</b>${c.name}</button>`).join("")}</div>`;
const endBtn = `<button type="button" class="st-end" data-st="end">结束演示</button>`;
function storyCard() {
  const ch = story.ch, si = FLAT[story.k]?.si ?? 0;
  if (ch === 1) {
    const waste = SIM.act[0] && !present();
    return `${chipsHtml()}<div class="ph-title"><small>原来</small>只有墙上的原线控器</div>
      <div class="st-big ${waste ? "bad" : ""}"><b>${SIM.act[0] ? "空调 运行中" : "空调 已关"}</b><span>${present() ? "办公室有人" : "下班了 · 办公室没人"}</span></div>
      ${waste ? `<div class="st-waste">没人关，已经空转 <b data-st-waste></b></div>` : ""}
      <div class="st-note">开关只能走到墙边按；人走了常忘关，也不知道空调开没开</div>${endBtn}`;
  }
  if (ch === 2)
    return `${chipsHtml()}<div class="ph-title"><small>需要</small>想让这台空调做到</div>
      <div class="st-need">到点自动开、自动关（按上下班日程）</div>
      <div class="st-need">人不在现场，也能远程开关、调温</div>
      <div class="st-need">不换空调、不重新布线</div>${endBtn}`;
  if (ch === 3)
    return `${chipsHtml()}<div class="st-prod"><img src="../../thumbs/B25LG.png" alt=""><div><small>飞奕产品</small><b>B25LG</b><span>风管机控制器</span></div></div>
      <div class="st-fns">
        <div class="st-fn"><b>接线</b><span>接空调线控通讯口 P1 P2</span></div>
        <div class="st-fn"><b>共存</b><span>原线控器照常用，主从自适应</span></div>
        <div class="st-fn"><b>取电</b><span>从空调 L N 取电，不另拉电源</span></div>
        <div class="st-fn"><b>上云</b><span>内置 4G，直连云平台</span></div>
        <div class="st-fn"><b>控制</b><span>远程开关、调温、日程，读故障码</span></div>
      </div>${endBtn}`;
  const steps = CHAPTERS[3].steps;
  return `${chipsHtml()}<div class="ph-title"><small>安装（照飞奕安装调试视频）</small>装在风管机电控盒旁</div>
    ${steps.map((x, i) => `<div class="ph-step ${i < si ? "ok" : i === si ? "run" : ""}">${x.text.replace(/（.*?）/g, "")}</div>`).join("")}${endBtn}`;
}
// 方案 2 加装 FQ12：控制箱装上墙 → 通讯线接两台 B25LG → 主备改由现场执行（之后才出现「模拟断网」）
const fqSeq = seq(
  [
    { d: 1.5, n: 1, text: "后墙加装 FQ12 本地控制箱", go: () => ((SIM.fqShow = true), (SIM.cabT = 0)) },
    { d: 1.7, n: 2, text: "通讯线接到两台 B25LG 的 A2 B2 口", go: () => FQC.forEach((c) => (c.goal = 1)) },
    { d: 2.8, n: 3, text: "主备改由现场 FQ12 执行：断网也能照常切换", go: () => ((SIM.fq = true), pulse(MFQ, { dur: 1.1, onArrive: () => flash(NET_M.tag.element) })) },
  ],
  () => {
    SIM.fq = SIM.fqShow = true;
    FQC.forEach((c) => (c.goal = c.f = 1));
  },
);
function fqRemove(st) {
  fqSeq.stop(false);
  clearPulses();
  SIM.fq = SIM.fqShow = false;
  FQC.forEach((c) => (c.goal = c.f = 0));
  if (!st.cloud) (st.cloud = true), X.sync();
  SIM.cloud = true;
  SIM.snap = null;
  SIM.pending = 0;
  SIM.alarms.unshift(...SIM.pendingAlarms.splice(0));
  cap("移除 FQ12：主备回到云平台执行");
}
// 点产品卡片里的 FQ12：还没装就直接装上
document.addEventListener("click", (e) => {
  if (!e.target.closest('.pcard[data-product="FQ12"]') || e.target.closest("a") || X.state.mode !== 2 || X.state.fq) return;
  X.state.fq = true;
  X.sync();
});

// ---------- 状态推进：时钟、日程、手机远程、轮换、故障、断网（每帧一次） ----------
function phoneTap() {
  if (!SIM.online || busy()) return;
  SIM.tapped = true;
  const on = !SIM.act[0];
  cap(`远程${on ? "开机" : "关机"}：云平台 → 4G → B25LG → 风管机`, { hold: 3.6 });
  phoneLink({
    at: NET_R.at,
    done: () => {
      flash(NET_R.tag.element);
      SIM.manual = { on, until: on ? Math.min(nextBoundary(SIM.t), SIM.t + 120) : nextBoundary(SIM.t) };
      SIM.reason = "phone";
    },
  });
}
// 方案 1 手机上调设定温度：手机 → 飞奕云 → 4G → B25LG →（线控通讯线）→ 内机；到了内机设定才变，室温跟着往新设定走
function phoneSet(d) {
  if (!SIM.online || !SIM.act[0] || busy()) return;
  const v = Math.max(16, Math.min(30, SET + d));
  if (v === SET) return;
  SIM.tapped = true;
  cap(`远程调温：设定 ${v} ℃ · 云平台 → 4G → B25LG → 风管机`, { hold: 3.4 });
  phoneLink({
    at: NET_R.at,
    from: phone.querySelector(`[data-ph="${d > 0 ? "up" : "dn"}"]`),
    done: () => {
      flash(NET_R.tag.element);
      pulse(R4G, { reverse: true, dur: 1.1, onArrive: () => (flash(RS.b.userData.tag.element), pulse(RBUS, { dur: 0.55, onArrive: () => ((SET = v), flash(RS.tagObj.element)) })) });
    },
  });
}
// 方案 2 手机上点「设为主用」：手机 → 飞奕云 →（没装 FQ12）4G 直接下发 /（装了 FQ12）先到 FQ12，再由它在现场切换
function phoneSwitch(k) {
  if (!SIM.cloud || busy() || k === SIM.lead || SIM.faultUnit === k) return;
  cap(`远程：${k + 1}# 设为主用 · 云平台 → ${SIM.fq ? "FQ12 → " : "4G → "}B25LG`, { hold: 3.6 });
  phoneLink({
    at: NET_M.at,
    from: phone.querySelector(`[data-ph="lead"][data-k="${k}"]`),
    done: () => {
      flash(NET_M.tag.element);
      if (SIM.fq) pulse(MFQ, { reverse: true, dur: 1.1, onArrive: () => (flash(fqTag.element), (SIM.lead = k)) });
      else SIM.lead = k;
    },
  });
}
// 故障码到了「做决定的那一方」（没装 FQ12 是飞奕云，装了是 FQ12）：马上开另一套，告警推到手机
function decide(k) {
  if (SIM.faultUnit !== k) return;
  SIM.lead = 1 - k;
  const who = SIM.fq ? "FQ12" : "云平台";
  const alarm = { at: hhmm(minute()), text: `${k + 1}# 故障，${who}已切到 ${2 - k}#` };
  const toPhone = () => (flash(NET_M.tag.element), phoneLink({ toPhone: true, color: C_BAD, at: NET_M.at, done: () => (SIM.alarms.unshift(alarm), push(`${k + 1}# 风管机故障，${who}已自动切换到 ${2 - k}#`, "bad")) }));
  if (!SIM.fq) {
    cap(`云平台收到故障码 → 立即开 ${2 - k}#，并发出告警`, { hold: 3 });
    toPhone();
  } else if (SIM.cloud) {
    flash(fqTag.element);
    cap(`FQ12 在现场立即开 ${2 - k}#，告警上报云平台`, { hold: 3 });
    pulse(MFQ, { color: C_FAULT, onArrive: toPhone });
  } else {
    flash(fqTag.element);
    SIM.pending++;
    SIM.pendingAlarms.unshift(alarm);
    cap(`断网 · FQ12 在现场照常开 ${2 - k}#，告警先存本地`, { hold: 3.2 });
  }
}
function enterMode(st) {
  SIM.mode = st.mode;
  clearPulses();
  story.stop();
  fqSeq.stop(false);
  let dirty = false;
  if (st.mode === 1 && st.fault) (st.fault = false), (dirty = true);
  if ((st.mode === 1 || !st.fq) && !st.cloud) (st.cloud = true), (dirty = true);
  SIM.fault = st.fault;
  SIM.faultUnit = null;
  SIM.cloud = st.cloud;
  SIM.pending = 0;
  SIM.alarms.unshift(...SIM.pendingAlarms.splice(0));
  SIM.hold = 0;
  SIM.snap = null;
  SIM.fqWant = SIM.fq = SIM.fqShow = st.fq;
  SIM.cabT = st.fq ? 1 : 0;
  FQC.forEach((c) => (c.goal = c.f = st.fq ? 1 : 0));
  SIM.rotIdx = Math.floor(SIM.t / ROTATE);
  SIM.lead = SIM.rotIdx % 2;
  const want = desired();
  SIM.sent = [...want];
  SIM.act = [...want];
  for (const S of [M1, M2]) (S.hatchT = S.hatchGoal = 0), (S.coverT = S.coverGoal = 0);
  if (dirty) X.sync();
  if (st.mode === 1) SIM.hold = 3.5; // 时钟先停一下，让进场提示看清楚，再走到 08:30 自动开机
  if (st.mode === 1) cap("一拖一 · 装了 B25LG：按预设日程自动开关，云平台远程控制；想看它解决什么问题，点「▶ 演示」", { hold: 4 }); // 切走时演示直接结束（story.stop）
  if (st.mode === 2) cap(st.fq ? "两套一拖一互为备用 · 现场 FQ12 管主备，断网照常" : "两套一拖一互为备用 · 云平台管主备：定时轮换，故障自动切换", { hold: 3.2 });
}
const speed = (st) => (st.mode === 2 ? 15 : manualOn() ? 37.5 : weekend() ? 180 : minute() >= 420 && minute() < 1200 ? 37.5 : 120);
function step(dt, st) {
  dt = Math.max(0, dt); // 第一帧浏览器给的间隔可能是负数，别让时钟倒走
  if (st.mode !== SIM.mode) enterMode(st);
  // 时钟：指令光点在路上、手机连线、故障处理、分步演示时停一下，切换时刻才和日程对得上
  const t0 = SIM.t;
  if (SIM.hold > 0) SIM.hold -= dt;
  else if (!busy()) {
    if (!story.running) SIM.t += libHold() ? 0 : speed(st) * dt; // 方案库不播的时候时钟停着
    else if (story.clock()) SIM.t = Math.min(story.clock().until, SIM.t + story.clock().rate * dt); // 演示时时钟由演示的这一步定
  }
  const dm = SIM.t - t0;
  if (st.mode === 1 && SIM.installed && !story.running && Math.floor(SIM.t / 1440) > Math.floor(t0 / 1440)) {
    if (weekend()) cap(`周${DAYS[dayOf()]} · 休息日，日程不开机`);
    else if (dayOf() === 0) cap(`周一 · 工作日，${hhmm(ON_AT)} 自动开机`);
  }
  let expired = false;
  if (SIM.manual && SIM.t >= SIM.manual.until) (SIM.manual = null), (expired = true);
  // 方案 2：加装 / 移除 FQ12、轮换、故障、断网（断网只在装了 FQ12 之后）
  if (st.mode === 2) {
    if (st.fq !== SIM.fqWant) {
      SIM.fqWant = st.fq;
      if (st.fq) clearPulses(), fqSeq.start();
      else fqRemove(st);
    }
    const idx = Math.floor(SIM.t / ROTATE);
    if (idx !== SIM.rotIdx) {
      SIM.rotIdx = idx;
      if (SIM.faultUnit == null) {
        SIM.lead ^= 1;
        cap(`${hhmm(minute())} · ${SIM.fq ? "FQ12" : "云平台"}定时轮换：${SIM.lead + 1}# 接班，${2 - SIM.lead}# 休息`);
        if (SIM.fq && !SIM.cloud) SIM.pending++;
      }
    }
    if (st.fault !== SIM.fault) {
      SIM.fault = st.fault;
      if (st.fault) {
        const k = SIM.lead;
        SIM.faultUnit = k;
        SIM.hold = 2.4;
        SIM.act[1 + k] = SIM.sent[1 + k] = false; // 机器自己停了（不是指令）
        cap(`${k + 1}# 故障 · B25LG 读到故障码`, { hold: 2.2 });
        // 故障码：内机 → B25LG（红点）→ 没装 FQ12：走 4G 到飞奕云；装了：沿通讯线到 FQ12
        pulse(MBUS[k], {
          reverse: true,
          color: C_FAULT,
          dur: 0.55,
          onArrive: () => (SIM.fq ? pulse(MLOC[k], { reverse: true, color: C_FAULT, onArrive: () => decide(k) }) : pulse(MNET[k], { color: C_FAULT, dur: 1.2, onArrive: () => decide(k) })),
        });
      } else if (SIM.faultUnit != null) {
        cap(`${SIM.faultUnit + 1}# 修好 · 转为备用`);
        SIM.faultUnit = null;
      }
    }
    if (SIM.fq && st.cloud !== SIM.cloud) {
      SIM.cloud = st.cloud;
      if (!st.cloud) {
        SIM.snap = snapshot();
        cap("断网 · 云平台收不到数据；FQ12 在现场照常切换，记录先存本地", { hold: 3.4 });
      } else {
        const n = SIM.pending;
        SIM.pending = 0;
        cap(n ? `联网 · FQ12 补传 ${n} 条记录` : "联网 · 恢复同步");
        pulse(MFQ, {
          onArrive: () => {
            flash(NET_M.tag.element);
            phoneLink({ toPhone: true, at: NET_M.at, done: () => ((SIM.snap = null), SIM.alarms.unshift(...SIM.pendingAlarms.splice(0)), n && push(`已补传 ${n} 条记录`, "info")) });
          },
        });
      }
    }
  }
  // 下发：想要的开关变了 → 光点送过去，到了机器才动
  //   方案 1：飞奕云 →（4G）→ B25LG →（线控总线 P1 P2）→ 内机电控盒
  //   方案 2：没装 FQ12：飞奕云 →（4G）→ B25LG → 内机；装了 FQ12：FQ12 →（通讯线）→ B25LG → 内机
  const want = desired();
  for (let i = 0; i < 3; i++) {
    if (want[i] === SIM.sent[i]) continue;
    if (i === 0 && !SIM.installed) {
      if (st.mode !== 1) SIM.sent[0] = SIM.act[0] = want[0];
      continue; // 安装演示还没放完：办公室这台先不动
    }
    SIM.sent[i] = want[i];
    if ((st.mode === 1) !== (i === 0)) {
      SIM.act[i] = want[i]; // 不在画面里的那一区，直接生效
      continue;
    }
    if (i === 0) {
      const sched = SIM.reason !== "phone" && !expired && want[0]; // 预设日程开机：带上预设的设定温度
      if (SIM.reason !== "phone" && !story.running) cap(`${hhmm(minute())} · ${expired ? "远程开机到点，自动关机" : want[0] ? `到了预设日程，云平台自动下发开机（制冷 ${SCHED_SET} ℃）` : "到了预设日程，云平台自动下发关机"}`);
      flash(NET_R.tag.element);
      pulse(R4G, {
        reverse: true,
        dur: 1.1,
        onArrive: () => {
          flash(RS.b.userData.tag.element);
          pulse(RBUS, { dur: 0.55, onArrive: () => ((SIM.act[0] = SIM.sent[0]), sched && (SET = SCHED_SET), flash(RS.tagObj.element)) });
        },
      });
    } else {
      const k = i - 1, S = SETS[i], color = SIM.fq ? C_LOCAL : C_CLOUD;
      const deliver = () => (flash(S.b.userData.tag.element), pulse(MBUS[k], { color, dur: 0.55, onArrive: () => ((SIM.act[i] = SIM.sent[i]), flash(S.tagObj.element)) }));
      if (SIM.fq) pulse(MLOC[k], { color, onArrive: deliver });
      else pulse(MNET[k], { reverse: true, color, dur: 1.1, onArrive: deliver });
    }
  }
  SIM.reason = "";
  // 办公室室温（按场景分钟算）：开机时往 26 ℃ 降，关机时慢慢热回去
  if (st.mode === 1) SIM.roomT += ((SIM.act[0] ? SET : 30.2) - SIM.roomT) * (1 - Math.exp(-dm / (SIM.act[0] ? 25 : 140)));
  // 机房温度（实时）：有一套在制冷就回到设定，都停了就往上走
  const cooling = SIM.act[1] || SIM.act[2];
  SIM.mrT = cooling ? SIM.mrT + (MR_SET - SIM.mrT) * (1 - Math.exp(-dt / 2.5)) : Math.min(35, SIM.mrT + 0.45 * dt);
  for (const k of [0, 1]) if (SIM.act[1 + k]) SIM.hours[k] += dm / 60;
}

// ---------- 编号：每个标签前加 #n；等模型加载完，先方案 1 的办公室、再方案 2 的机房，各自按「从西到东 → 从后到前 → 从下到上」排号，每次打开都一样 ----------
const IDS = [];
window.__ids = IDS;
let numbered = false;
const zoneOf = (o) => {
  while (o && o !== ZR && o !== ZM) o = o.parent;
  return o === ZM ? 1 : 0;
};
setTimeout(() => {
  const list = [];
  const p = new THREE.Vector3();
  world.traverse((o) => {
    if (!o.isCSS2DObject || o.element.classList.contains("tag-callout") || o.userData.noId) return;
    o.getWorldPosition(p);
    const name = [...o.element.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    list.push({ o, name, zone: zoneOf(o), key: [Math.round(p.x * 2), Math.round(p.z * 2), Math.round(p.y * 2)] });
  });
  list.sort((a, b) => a.zone - b.zone || a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2] || a.name.localeCompare(b.name));
  list.forEach(({ o, name, zone }, i) => {
    const badge = document.createElement("span");
    badge.className = "id-badge";
    badge.textContent = `#${i + 1}`;
    o.element.prepend(badge);
    IDS.push({ n: i + 1, mode: zone + 1, text: name, at: o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) });
  });
  numbered = true;
}, 1500);

// ---------- 动画 ----------
let T = 0;
const setLed = ({ material: m }, color, lit) => (m.color.set(lit ? color : "#4a5055"), m.emissive.set(color), (m.emissiveIntensity = lit ? 2.2 : 0)); // 灭的时候是暗灰色
onFrame((dt, r, st) => {
  T += dt;
  step(dt, st);
  story.tick(dt);
  if (SIM.powered) SIM.powerT += dt;
  if (SIM.phase === "ble") SIM.bleT += dt / 2.0;
  fqSeq.tick(dt);
  ZR.visible = st.mode === 1;
  ZM.visible = st.mode === 2;
  updatePulses(dt);
  updateBeams(dt, st);
  updateCables(dt);
  for (const S of SETS) {
    if ((S.idx === 0) !== (st.mode === 1)) continue;
    const on = SIM.act[S.idx];
    const bad = S.idx > 0 && SIM.faultUnit === S.idx - 1;
    S.airs.forEach((air) => air(dt, on));
    setLed(S.led, bad ? C_BAD : C_GO, bad ? T % 1 < 0.5 : on);
    if (S.idx > 0) S.tagObj.element.classList.toggle("tag-alarm", bad);
    S.b.userData.tag.element.classList.toggle("tag-alarm", bad);
    // B25LG 指示灯（手册 3.3）：RUN 绿灯常亮 = 搜到空调；STA 绿 = 正常，红灯慢闪 = 空调异常，红灯快闪 = 4G 离线
    const up = S.idx > 0 || SIM.powered;
    setLed(S.ledRun, C_GO, up && (S.idx > 0 || SIM.powerT > 1.2 || T % 0.5 < 0.25));
    if (!up) setLed(S.ledSta, C_GO, false);
    else if (bad) setLed(S.ledSta, C_BAD, T % 1 < 0.5);
    else if (S.idx > 0 && !SIM.cloud) setLed(S.ledSta, C_BAD, T % 0.5 < 0.25);
    else setLed(S.ledSta, C_GO, true);
    S.odu.v = ease(S.odu.v, on ? 12 : 0, dt, 1);
    S.odu.rotors.forEach((rt) => (rt.axis === "z" ? (rt.rotation.z += S.odu.v * dt) : (rt.rotation.y += S.odu.v * dt)));
    S.hatchT = ease(S.hatchT, S.hatchGoal, dt, 0.25);
    S.hatch.rotation.z = 1.2 * S.hatchT;
    // 盖板：先拧出四颗螺丝，再往外拔出 5 cm，再挪开、淡出（拿走了）；盖上时倒着来
    S.coverT = S.coverGoal > S.coverT ? Math.min(S.coverGoal, S.coverT + dt / 1.5) : Math.max(S.coverGoal, S.coverT - dt / 1.0);
    const unscrew = Math.min(1, S.coverT / 0.25), pull = Math.min(1, Math.max(0, (S.coverT - 0.25) / 0.3)), away = Math.max(0, (S.coverT - 0.55) / 0.45);
    S.screws.position.x = 0.012 * unscrew;
    S.lid.position.set(0.12 + 0.05 * (1 - (1 - pull) ** 2) + 0.16 * away, 0.03 - 0.08 * away, 0.11);
    if (S.boxTag) S.boxTag.element.querySelector(".hint").textContent = S.coverGoal > 0.5 ? "点击盖上" : "点击开盖";
    S.lidMats.forEach((m) => (m.opacity = 1 - away));
    S.lid.visible = away < 0.99;
    for (const t of S.inTags) t.userData.hidden = S.coverT < 0.6;
  }
  // FQ12 控制箱：加装时从上往下落到墙上
  SIM.cabT = ease(SIM.cabT, SIM.fqShow ? 1 : 0, dt, 0.25);
  CAB.g.visible = st.mode === 2 && SIM.fqShow;
  CAB.g.position.y = 1.0 + 0.4 * (1 - SIM.cabT);
  // 断网：机房这边的飞奕云变灰
  NET_M.cm.color.set(SIM.cloud ? "#ffffff" : "#c9cdd1");
  NET_M.cm.emissiveIntensity = SIM.cloud ? 0.45 : 0;
  NET_M.tag.element.classList.toggle("tag-off", !SIM.cloud);
  chip4g.userData.hidden = !SIM.online;
  // 办公室里的人：上班在、下班走（缩放淡入淡出）
  for (const g of PEOPLE) {
    g.userData.k = ease(g.userData.k, present() ? 1 : 0, dt, 0.25);
    g.scale.setScalar(Math.max(0.001, g.userData.k));
    g.visible = g.userData.k > 0.02;
  }
  // 云平台：B25LG 上线了才有（原来的办公室里没有）
  NET_R.k = ease(NET_R.k, SIM.online ? 1 : 0, dt, 0.3);
  NET_R.g.scale.set(NET_R.k, 0.85 * NET_R.k, 0.7 * NET_R.k);
  NET_R.g.visible = NET_R.k > 0.02;
  // B25LG：第 ③ 章在电控盒前面亮相、慢慢转；安装时挪过去挂到端板上（bT 0 = 亮相，1 = 挂好）
  RS.bT = RS.bGoal > RS.bT ? Math.min(1, RS.bT + dt / 1.1) : RS.bGoal;
  {
    const u = RS.bT * RS.bT * (3 - 2 * RS.bT);
    const p = RS.showAt.clone().lerp(RS.mountAt, u);
    RS.b.position.x = p.x;
    RS.b.position.z = p.z;
    RS.b.userData.home = p.y; // 套件每帧按 home 算高度（出场时从上面落下来）
    const spin = story.running && story.ch === 3 ? 0.35 * Math.sin(T * 1.4) : 0;
    if (u < 1) RS.b.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-0.55 + spin) * (1 - u)).multiply(B_Q);
    else RS.b.quaternion.copy(B_Q);
  }
  // 第 ① 章：下班了没人，空调还开着 → 内机标签变红
  SIM.waste = story.running && story.ch === 1 && SIM.act[0] && !present();
  RS.tagObj.element.classList.toggle("tag-alarm", SIM.waste);
  rtTag.element.classList.toggle("cool", SIM.roomT < 26.8);
  drawLcd(SIM.act[0], SET);
  lcdM.emissiveIntensity = SIM.act[0] ? 0.55 : 0.04;
  renderPhone(st, dt);
  updateCap(dt);
  updateLink(dt);
  document.body.classList.toggle("show-ids", st.ids && numbered);
});
SETS.forEach((S) => {
  X.flowing(`u${S.idx}`, (r) => r.act[S.idx]);
  X.running(S.body, (r) => r.act[S.idx]);
  X.running(S.odu.g, (r) => r.act[S.idx]);
});
// ---------- 方案库（网址带 lib=N，见 plan-library.js、plans/f1～f4.js；不带 lib 就是原来的场景）----------
// 照 09 号直膨机：底部换成讲解条，进到一块先停在这块的画面，点进度条上这一块才播。4 条方案分两个画面：
//   第 1、2 条用场景方案 1（办公室一拖一），第 3、4 条用场景方案 2（机房两套一拖一），讲解条右上角只在同一个画面的两条之间切换。
//   第 1 条：① 播演示第 ① 章「原来」，③ 播第 ③ 章「B25LG」→ 第 ④ 章「安装」→ 第 ⑤ 章「效果」前 4 步（引导框讲每一步，放完停在最后一步）。
//   第 3 条 ③：模拟运行机组故障，云平台切到另一台；第 4 条 ③：装 FQ12 → 模拟断网 → 运行机组故障，FQ12 在现场切换（都是场景原来的按钮，这里按时间点一下）。
//   第 2 条（传感器联动）场景里还没有温度传感器的造型，只停镜头；⑥ 配套数量三维里还不加机组（都待做）。
//   场景自己的右侧云平台卡片在方案库里藏掉（fullscreen.css 末尾）
// ---- 方案库步骤条（11-13 用户：集中控制的步骤照 12 号分体机 316 的样子——讲解条里一排步骤按钮，当前步品牌蓝，看过的灰蓝；字幕在讲解条上面）----
const NO = (i) => "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳"[i] ?? String(i + 1);
// 按钮上的短名字（按这一步讲解的开头认；没列的取第一个逗号 / 冒号前面）
const STEP_SHORT = [
  ["原来：只有墙上", "只有原线控器"], ["18:00 下班人走了", "下班没人关"], ["人不在现场没法关", "管不着"],
  ["飞奕 B25LG 风管机控制器", "B25LG 出现"], ["接线控通讯口就能控制", "能做什么"],
  ["B25LG 先固定", "固定 B25LG"], ["断电，打开检修口", "断电开壳"], ["2 芯屏蔽线", "接线"], ["接到 B25LG", "接到 B25LG"],
  ["上电", "上电配置"], ["扫码绑定", "扫码绑定"], ["没问题了", "装回外壳"], ["B25LG 走 4G", "上云"],
  ["快进到周一", "08:30 自动开"], ["18:00 下班到点", "18:00 自动关"], ["19:30", "远程开机"],
  ["断电，打开 1#", "断电开壳"], ["挂上 B25LG", "挂上 B25LG"], ["装回外壳、盖上", "装回外壳"], ["两台 B25LG 走 4G", "上云"],
  ["1# 运行中出故障", "1# 故障"], ["云平台立即开 2#", "开 2#"],
  ["挂上 B25L：", "挂上 B25L"], ["两台 B25L 走 4G", "上云"], ["后墙加装 FQ12", "加装 FQ12"], ["主备改由现场 FQ12", "FQ12 接管主备"],
  ["接着装传感器", "墙上没测温点"], ["4G 温度传感器装到", "装传感器"], ["内置 4G，不用布线", "4G 上云"], ["云平台按实际室温", "联动风管机"], ["不再冷过头", "减少浪费"],
];
const shortOf = (t) => STEP_SHORT.find(([p]) => t.startsWith(p))?.[1] ?? t.split(/[，：]/)[0].slice(0, 10);
const libRange = (L) => L?.open && L.plan && LIB_PLAY[window.__lib?.S.seq]?.[L.stage];
function libStepsHtml(L) {
  const r = libRange(L);
  if (!r) return "";
  return `<div class="lib-dsteps" aria-label="动画步骤">${FLAT.slice(r.from, r.to + 1).map((x, i) => `<button type="button" data-lib-dstep="${r.from + i}"><span>${NO(i)}</span>${shortOf(x.text)}</button>`).join("")}</div>`;
}
// 当前步品牌蓝、放过的灰蓝（演示没开始时都不亮）
function libStepsMark() {
  const k = story.running && story.lib ? story.k : -1;
  document.querySelectorAll("[data-lib-dstep]").forEach((b) => {
    const n = +b.dataset.libDstep;
    b.classList.toggle("on", n === k);
    b.classList.toggle("done", k >= 0 && n < k);
  });
}
// 点步骤条上的某一步：从这一步接着放（没开始放就先进到这一块的那一段）
document.querySelector("[data-panel]")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lib-dstep]");
  if (!b || !LIB.open) return;
  const r = libRange(LIB);
  if (!r) return;
  story.lib = r;
  story.auto = true;
  story.goto(+b.dataset.libDstep);
});
const LIB_CAM = {
  all: () => X.flyTo(VIEWS[LIB.plan?.mode ?? X.state.mode].pos, VIEWS[LIB.plan?.mode ?? X.state.mode].target),
  close: () => X.flyTo(CLOSE.pos, CLOSE.target),
  // 机房 1# 风管机旁装好的 B25LG（主备轮换的推荐产品：看装好后的效果，11-18 用户）
  // 后墙控制箱里的 FQ12（点 FQ12 小卡）
  fqClose: () => X.flyTo([0.25, 1.55, Z0 + 1.25], [-0.35, 1.3, Z0 + 0.12]),
  mb: () => {
    const t = M1.mountAt.clone().add(new THREE.Vector3(0, 0.08, 0));
    X.flyTo(t.clone().add(new THREE.Vector3(0.85, 0.15, 0.55).normalize().multiplyScalar(0.95)).toArray(), t.toArray());
  },
  // 机房后墙的 FQ12 控制箱：加装时镜头凑近看它落到墙上、接线（11-13 用户：FQ12 加入动画要看得到）
  fq: () => X.flyTo([2.0, 4.4, 4.6], [0.0, 1.9, Z0 + 0.3]),
  // 后墙原线控器旁的 4G 温度传感器
  sens: () => X.flyTo([WC.x + 0.6, WC.y + 0.45, Z0 + 2.1], [WC.x - 0.15, WC.y + 0.05, Z0]),
};
// 第 1 条点哪一块播哪几步
const LIB_PLAY = {
  1: { 1: { from: firstOf(1), to: firstOf(2) - 1, title: "原本状态" }, 3: { from: firstOf(3), to: firstOf(5) + 3, title: "推荐产品" } },
  3: { 4: { from: firstOf(6), to: firstOf(6) + 4, title: "预设安装" } }, // 机房装 B25LG → 上云（故障切换放到推荐产品，按场景按钮演示）
  4: { 4: { from: firstOf(8), to: FLAT.length - 1, title: "预设安装" } }, // 机房装 B25L → 加装 FQ12
  2: { 3: { from: firstOf(7), to: firstOf(8) - 1, title: "推荐产品" } }, // 从无到有装 4G 温度传感器 → 4G 上云 → 联动风管机
};
// 第 3、4 条「推荐产品」点了按时间点场景原来的按钮：[几秒后, 改哪个开关, 改成什么]，或 [几秒后, 函数]（挪镜头）
const LIB_ACT = {
  // 第 4 条：镜头凑近后墙 → 场景原来的「＋ 加装 FQ12」三步（控制箱落到墙上 → 接线 → 主备改由 FQ12）→ 拉回全景 → 断网 → 故障
  // 推荐产品 = 装好以后的效果：云端主备直接演示故障切换；本地主备 FQ12 已装好，断网 → 故障，FQ12 在现场切换
  3: { 3: [[0.8, "fault", true]] },
  4: { 3: [[0.8, "cloud", false], [3.4, "fault", true]] },
};
const LIBQ = []; // 排着的动作 { t, key, v }
// 装好、上线的样子（和演示结束时一样）
function libInstalled() {
  story.lib = null;
  story.running = true; // stop() 只在演示开着时才收，借它摆成装好的样子
  story.stop();
}
// 机房 B25LG 和云平台：「原本状态」还没装
function libBare(bare) {
  for (const S of [M1, M2]) {
    S.b.userData.only = bare ? [] : [2];
    S.pw.f = S.pw.goal = S.bus.f = S.bus.goal = bare ? 0 : 1; // 还没装：B25LG 的电源线、通讯线也没有
    S.pw.endOn = S.bus.endOn = !bare;
  }
  NET_M.g.visible = !bare;
  NET_M.tag.userData.hidden = bare;
  LIBV.bare = bare;
}
let libKey = "";
function libScene(L) {
  const on = L.open && !!L.plan;
  const seq = on ? window.__lib.S.seq : 0;
  const key = on ? `${seq}|${L.stage}` : "";
  if (key === libKey) return;
  libKey = key;
  LIBQ.length = 0;
  LIBV.live = false;
  capEl.classList.remove("on"); // 换块时把上一块的字幕收掉
  capT = 0;
  story.lib = null;
  story.auto = false;
  story.running = false;
  if (!on) return void (libBare(false), sensShow(false), bName("B25LG"), fqRow(0), guideDraw());
  // 换到这条方案的画面，开关回到原样（第 4 条配套数量时 FQ12 已经装好）；enterMode 把场景摆成这个画面刚进来的样子
  const st = X.state;
  st.mode = L.plan.mode;
  st.fault = false;
  st.cloud = true;
  st.fq = seq === 4 && (L.stage === 3 || L.stage === 6); // 本地主备：推荐产品（效果）、配套数量时 FQ12 已装好
  enterMode(st);
  libBare(L.plan.mode === 2 && (L.stage === 1 || L.stage === 4)); // 原本状态没装；预设安装点了才装
  sensShow(false); // 4G 温度传感器只在「传感器联动」推荐产品点了播放才装上
  bName(seq === 4 ? "B25L" : "B25LG"); // 本地主备按原文用 B25L（11-13 用户）
  fqRow(0);
  if (seq === 1 && L.stage === 1) prep(1); //      原来：还没装 B25LG，下班前的办公室
  else if ((seq === 1 || seq === 2) && L.stage === 3) prep(3); // B25LG 在电控盒前亮相，等点了再装
  else if (seq === 2 && L.stage === 1) prep(1); // 传感器联动原本状态：B25LG、传感器都还没有（11-13 用户：推荐产品里要有 B25LG 安装）
  else if (L.plan.mode === 1) libInstalled(); //   其余办公室的块：装好、上线
  X.sync();
  guideDraw();
}
// 台数变了（⑥ 里 − / +）也走 onChange：块没换时 libScene 不动，只按台数刷三维
function libChange(L) {
  libScene(L);
  libStepsMark();
  const on = L.open && L.plan && L.stage === 6 && L.qty?.units;
  libRow(on ? L.qty.units : 0, L.plan?.mode ?? 0, L.plan?.bom(L.qty, null)[0]?.[0] ?? "B25LG");
  fqRow(on && L.qty.points ? Math.ceil(L.qty.points / 200) : 0);
}
// 机房两台（及 ⑥ 复制出来的）控制器标签上的型号
function bName(name) {
  for (const S of [M1, M2]) {
    const el = S.b.userData.tag?.element;
    const t = el && [...el.childNodes].find((x) => x.nodeType === 3 && /B25L/.test(x.textContent)); // 前面可能插了编号小牌
    if (t) t.textContent = `${name} `;
  }
}
// ⑥ 第 4 条：FQ12 每 200 个点一个——后墙原来那个控制箱右边挨着排（照 01 的约定：新加的柜子挨着原有柜子、排成一排），最多画 FQ_MAX 个，多的写在牌子上
const FQ_PER = 2, FQ_MAX = FQ_PER * 4, FQ_GAP = 0.68; // 一间机房最多装 2 个 FQ12（11-13 用户），最多画 4 间（和 ROOMS_MAX 一样；ROOMS_MAX 定义在后面）
const FQR = { n: 0, cabs: [], tag: tag(ZM, "", [-0.35 + FQ_GAP / 2, 0.5, Z0 + 0.2], "tag tag-main") };
const fqX = (i) => -0.35 + FQ_GAP * (i % FQ_PER) + ROOM_DEF[2].W * Math.floor(i / FQ_PER); // 第 i 个 FQ12 控制箱的 x（第 0 个是原来那个）
FQR.tag.userData.hidden = FQR.tag.userData.noId = true;
function fqCab(i) {
  if (FQR.cabs[i]) return FQR.cabs[i];
  const c = cabinet({ parent: ZM, at: [fqX(i), 1.0, Z0 + 0.11], w: 0.55, h: 0.65, d: 0.22, plate: ["主备轮换", "控制箱"], name: `FQ12 控制箱 ${i + 1}` });
  X.toggle(c, true);
  c.tag.userData.hidden = c.tag.userData.noId = true;
  c.tag.visible = false;
  const p = new THREE.Group();
  p.position.set(0, 0.16, 0.012);
  p.add(X.product("FQ12", 2.6)); // 不用 din()：它会登记成方案 2 的产品，云端主备那条也冒出来
  c.inside.add(p);
  setVis(c.g, false);
  return (FQR.cabs[i] = c);
}
function fqRow(n) {
  if (n === FQR.n) return;
  const prev = FQR.n;
  FQR.n = n;
  try {
    const drawn = Math.min(n, FQ_MAX);
    for (let i = 1; i < FQ_MAX; i++) {
      const want = i < drawn;
      if (!want && !FQR.cabs[i]) continue;
      const c = fqCab(i);
      if (want && !c.g.visible) prev > 0 ? rowPop(c.g, true, { drop: 0.4 }) : setVis(c.g, true);
      else if (!want && c.g.visible) prev > 0 && n > 0 ? rowPop(c.g, false) : setVis(c.g, false);
    }
    // 机房间数跟着 FQ12 个数走（超过 2 个右边新建机房）：按当前画的风管机台数重算一次
    if (ROW.mode === 2 || n) extraRooms(2, Math.min(ROW.mode === 2 ? ROW.shown : 2, ROW_SLOTS[2].base + ROW_SLOTS[2].slots.length), prev > 0 && n > 0);
    FQR.tag.userData.hidden = !n;
    FQR.tag.element.innerHTML = `FQ12 <b>× ${n}</b>（每 200 个点一个）${n > FQ_MAX ? `<br><small>画了 ${FQ_MAX} 个（每间机房 2 个），其余 ${n - FQ_MAX} 个一样装在后面的机房</small>` : ""}`;
  } catch (err) {
    console.warn("方案库 ⑥：加减 FQ12 出错，已跳过：", err);
  }
}
function libPlay(L) {
  const seq = window.__lib.S.seq;
  const r = LIB_PLAY[seq]?.[L.stage];
  if (r) {
    story.lib = r;
    story.auto = true; // 一步放完停 1.6 秒自动下一步；引导框上也能自己点上一步 / 下一步
    story.goto(r.from);
    return;
  }
  const acts = LIB_ACT[seq]?.[L.stage];
  if (!acts) return;
  // 重播：先回到这一块刚进来的样子
  libKey = "";
  libScene(L);
  LIBV.live = true;
  for (const [t, key, v] of acts) LIBQ.push({ t, key, v });
}
// 底部产品小卡：点哪个产品镜头就凑近看哪个（B25LG / B25L 看 1# 电控盒旁那台，FQ12 看后墙控制箱里那个）；右上角 ↗ 还是去产品页
document.querySelector("[data-kit]")?.addEventListener("click", (e) => {
  if (!LIB.open || e.target.closest("a")) return;
  const card = e.target.closest(".pcard[data-product]");
  if (!card) return;
  e.stopImmediatePropagation();
  // 11-18 用户：点小卡就聚焦到这个产品（不再跳块、不播动画）
  const id = card.dataset.product;
  if (id === "FQ12") return LIB_CAM.fqClose();
  if (id === "4G温湿度") return LIB_CAM.sens();
  if (/^B25L/.test(id)) return LIB.plan?.mode === 1 ? LIB_CAM.close() : LIB_CAM.mb();
  LIB_CAM.all();
}, true);
// ---------- 方案库 ⑥ 配套数量：按台数加减机组（照 09 号 libRow）----------
// 办公室（第 1 条，主机台数）：原来那台 + 东头 1 台 + 西头 1 台，最多画 3 台；机房（第 3、4 条，风管机台数）：1#、2# + 中间 1 台 + 东头 1 台，最多画 4 台。
//   每台：吊顶上的内机（带电控盒）+ 旁边挂的 B25LG + 屋面外机 + 冷媒管，都从场景里原有那套复制（不进场景原来的计算，只是示意）。
//   点 + 新机组落下来闪一下蓝光，B25LG 放大 3.5 倍在电控盒旁亮相、边缩小边飞到位；点 − 收掉的缩回去。镜头不跟着动。超过能画的台数只在标签上说明。
// slot：ux 内机中心、oduX 外机中心、back 冷媒管在屋面上从外机后面绕（前面挡着原来的外机）
const ROW = { mode: 0, shown: 0, built: {}, fx: [], fly: [], rooms: 1 };
window.__fcRow = ROW; // 调试用
const setVis = (o, v) => o && o.traverse((x) => (x.visible = v));
const showTag = (t, on) => t && ((t.userData.hidden = !on), (t.userData.noId = true)); // 标签显不显示归场景框架每帧管，只能用 userData.hidden
// 复制造型：userData 里有点击聚焦的记录（互相引用），three 复制时会 JSON 化报错——先拿掉，复制完再放回去；复制出来的标签去掉
function cloneBare(g) {
  const saved = [];
  g.traverse((o) => (saved.push([o, o.userData]), (o.userData = {})));
  const c = g.clone(true);
  for (const [o, u] of saved) o.userData = u;
  const t = [];
  c.traverse((o) => o.isCSS2DObject && t.push(o));
  t.forEach((o) => o.removeFromParent());
  return c;
}
// 满了往旁边接着加房间（11-13 用户）：办公室满 3 台往右（+x）加办公室，每间 3 台；机房满 4 台也往右加机房，每间 4 台（11-13 用户先说向左，后改成向右）
//   （B25LG / B25L 每个风管机一个，云端主备、本地主备都一样）。每种最多 ROOMS_MAX 间
const ROOMS_MAX = 4;
const OFFICE_AT = [{ ux: -0.4, oduX: -1.95 }, { ux: 1.7, oduX: 2.35 }, { ux: -2.2, oduX: 0.2, back: true }];
const MROOM_AT = [{ ux: -1.7, oduX: -3.0 }, { ux: 1.6, oduX: 0.25 }, { ux: -0.05, oduX: -1.5 }, { ux: 3.0, oduX: 1.6 }];
// W 相邻两间同一位置差多少、inner 一间里面多宽（西墙内皮到东边）、dir 往哪边加、x0 原来那间的西墙
const ROOM_DEF = {
  1: { P: ZR, W: 6, inner: 6, dir: 1, x0: -3.0, at: OFFICE_AT, name: "办公室", tagX: 0.9 },
  2: { P: ZM, W: 7.4, inner: 7.2, dir: 1, x0: -3.6, at: MROOM_AT, name: "机房", tagX: 0.3 },
};
const slotsOf = (mode) => {
  const D = ROOM_DEF[mode], per = D.at.length;
  return Array.from({ length: ROOMS_MAX * per }, (_, k) => {
    const r = Math.floor(k / per), o = D.dir * D.W * r, a = D.at[k % per];
    return { ...a, ux: a.ux + o, oduX: a.oduX + o, room: r, x0: D.x0 + o };
  });
};
const ROW_SLOTS = {
  1: { P: ZR, T: RS, base: 1, per: 3, slots: slotsOf(1).slice(1) }, // 原来那台不算
  2: { P: ZM, T: M1, base: 2, per: 4, slots: slotsOf(2).slice(2) }, // 1#、2# 不算
};
// 机房的地板、机柜：从原来那间找出来复制
const MR_FLOOR = ZM.children.find((o) => o.isMesh && o.geometry?.type === "PlaneGeometry" && Math.abs(o.position.y - 0.035) < 1e-6);
const MR_RACKS = ZM.children.filter((o) => o.isGroup && Math.abs(o.position.z - 0.55) < 1e-6 && Math.abs(o.position.y - 0.035) < 1e-6);
// 加出来的房间：后墙、西墙、后半跨屋面、地面、草地（接着原来那间，不重叠）、半透明吊顶；办公室两张工位，机房一排机柜；地上写「办公室 n · 新增」
const ROOMS = { 1: [], 2: [] };
function extraRoom(mode, r) {
  if (ROOMS[mode][r]) return ROOMS[mode][r];
  const D = ROOM_DEF[mode], o = D.dir * D.W * r, g = new THREE.Group();
  D.P.add(g);
  // 这一间的西墙内皮 x0、东边 x1；草地接着左边那间（原来那间铺到东边外 1.8），不重叠
  const x0 = D.x0 + o, x1 = x0 + D.inner;
  const gx0 = D.x0 + D.inner + 1.8 + D.W * (r - 1), gx1 = gx0 + D.W;
  block(g, [gx0, -0.55, Z0 - 1.8], [gx1, -0.1, Z1 + 1.2], MAT.base);
  block(g, [gx0, -0.1, Z0 - 1.8], [gx1, 0, Z1 + 1.2], MAT.grass);
  block(g, [x0 - 0.2, 0, Z0 - 0.2], [x1, RT + 0.45, Z0], mat("#d9dfe5", { rough: 0.95 }));
  block(g, [x0 - 0.2, 0, Z0], [x0, RT, Z1], MAT.wall);
  block(g, [x0, SB, Z0], [x1, RT, ZS], MAT.slab);
  ceiling(g, x0, x1, -0.55, []);
  if (mode === 1) {
    block(g, [x0, 0, Z0], [x1, 0.03, Z1], mat("#e6e1d7", { rough: 0.85 }));
    for (const x of [-2.75, -1.05]) officeDesk(g, x + o, 0.03, -0.35);
  } else {
    if (MR_FLOOR) {
      const f = MR_FLOOR.clone();
      f.position.x += o;
      g.add(f);
    }
    for (const rk of MR_RACKS) {
      const c = cloneBare(rk);
      c.position.x += o;
      g.add(c);
    }
  }
  const t = tag(g, `${D.name} ${r + 1} · 新增`, [x0 + 0.7, 0.12, 2.1], "tag tag-floor");
  ROOMS[mode][r] = { g, tag: t };
  setVis(g, false);
  showTag(t, false);
  return ROOMS[mode][r];
}
// 要几间：按画出来的台数；变了就把镜头拉开（或拉回）框住所有房间
function extraRooms(mode, drawn, anim) {
  const D = ROOM_DEF[mode], want = Math.min(ROOMS_MAX, Math.max(1, Math.ceil(drawn / D.at.length), mode === 2 ? Math.ceil(FQR.n / FQ_PER) : 0));
  for (let r = 1; r < ROOMS_MAX; r++) {
    const on = r < want, rm = on ? extraRoom(mode, r) : ROOMS[mode][r];
    if (!rm) continue;
    if (on && !rm.g.visible) anim ? rowPop(rm.g, true, { drop: 0.8, dur: 0.7 }) : setVis(rm.g, true);
    else if (!on && rm.g.visible) anim ? rowPop(rm.g, false) : setVis(rm.g, false);
    showTag(rm.tag, on);
  }
  if (want !== ROW.rooms) {
    ROW.rooms = want;
    const v = VIEWS[mode], cx = (D.dir * D.W * (want - 1)) / 2, k = 1 + 0.5 * (want - 1);
    rowTag[mode].position.x = D.tagX + cx; // 总数牌子摆在所有房间的中间上方
    const tgt = new THREE.Vector3(...v.target).add(new THREE.Vector3(cx, 0, 0));
    const pos = new THREE.Vector3(...v.pos).sub(new THREE.Vector3(...v.target)).multiplyScalar(k).add(tgt);
    X.flyTo(pos.toArray(), tgt.toArray());
  }
}
// 外机的风扇：复制件里按遍历顺序找回和原件对应的那几个
const T_ROTORS = new Set([...RS.odu.rotors, ...M1.odu.rotors]);
function rotorsOf(orig, copy) {
  const a = [], b = [];
  orig.traverse((o) => a.push(o));
  copy.traverse((o) => b.push(o));
  return a.map((o, i) => (T_ROTORS.has(o) && b[i] ? Object.assign(b[i], { axis: o.axis }) : null)).filter(Boolean);
}
const refrigPlain = (P, pts) => {
  pipe(P, pts, 0.026, REFRIG);
  const liq = pts.map(([x, y, z]) => [x + 0.055, y - 0.06, z + 0.055]);
  liq[liq.length - 1][0] = pts[pts.length - 1][0];
  pipe(P, liq, 0.016, REFRIG);
};
function makeSlot(mode, i) {
  const { P, T, slots } = ROW_SLOTS[mode], { ux, oduX, back, x0: rx0 } = slots[i], dx = ux - T.ux, z = UZ;
  const s = { lines: new THREE.Group() };
  P.add(s.lines);
  s.unit = new THREE.Group(); // 内机 + 电控盒 + 送回风箱
  P.add(s.unit);
  const body = cloneBare(T.body);
  body.position.x += dx;
  const bg = cloneBare(T.lid.parent);
  bg.position.x += dx;
  s.unit.add(body, bg);
  block(s.unit, [ux - 0.5, CEIL, z + DU / 2 + 0.02], [ux + 0.5, YB + 0.22, z + DU / 2 + 0.44], mat("#e4e7e7", { rough: 0.5 }));
  block(s.unit, [ux - 0.5, CEIL, z - DU / 2 - 0.27], [ux + 0.5, YB + 0.22, z - DU / 2 - 0.02], mat("#dfe3e4", { rough: 0.6 }));
  s.b = cloneBare(T.b);
  s.b.position.copy(T.mountAt).add(new THREE.Vector3(dx, 0, 0));
  s.b.quaternion.copy(B_Q);
  P.add(s.b);
  s.odu = new THREE.Group();
  P.add(s.odu);
  block(s.odu, [oduX - 0.55, RT, z - 0.5], [oduX + 0.55, RT + 0.1, z + 0.3], MAT.conc);
  const og = cloneBare(T.odu.g);
  og.position.x = oduX;
  s.odu.add(og);
  s.rotors = rotorsOf(T.odu.g, og);
  // 冷媒管：内机西头 → 吊顶前面往上穿屋面 → 接外机侧板（back：在屋面上沿后墙绕过原来的外机）
  const rx = Math.max(ux - LU / 2 - 0.25, rx0 + 0.22), y0 = YB + 0.17, rz = ZS - 0.12, side = oduX > rx ? oduX - 0.475 : oduX + 0.475;
  const up = [[ux - LU / 2, y0, z - 0.12], [rx, y0, z - 0.12], [rx, y0, rz], [rx, RT + 0.3, rz]];
  refrigPlain(s.lines, back ? [...up, [rx, RT + 0.3, Z0 + 0.08], [side, RT + 0.3, Z0 + 0.08], [side, RT + 0.3, z - 0.12]] : [...up, [rx, RT + 0.3, z - 0.12], [side, RT + 0.3, z - 0.12]]);
  s.tag = tag(P, "", [ux, CEIL - 0.3, z + 0.75], "tag tag-main");
  showTag(s.tag, false);
  for (const o of [s.unit, s.b, s.odu, s.lines]) setVis(o, false);
  return s;
}
const rowTag = { 1: tag(ZR, "", [0.9, RT + 1.35, ZS], "tag tag-main"), 2: tag(ZM, "", [0.3, RT + 1.25, ZS], "tag tag-main") };
const rowFlash = tag(world, "", [0, 0, 0], "tag tag-main tag-gwnew");
[rowTag[1], rowTag[2], rowFlash].forEach((t) => showTag(t, false));
// 出现 / 收起：从上面落下、放大到位，蓝光框闪一下；收起时缩回去（照 09 号 rowPop）。缩放绕着这一件的包围盒底部中心
const POP_M = new THREE.MeshBasicMaterial({ color: "#2a9bff", transparent: true, opacity: 0, depthWrite: false });
function rowPop(g, inOut, { drop = 0.5, dur = 0.55, pulses = 1, peak = 0.45 } = {}) {
  let f = ROW.fx.find((x) => x.g === g);
  if (!f) {
    setVis(g, true);
    g.parent.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g), size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const pivot = g.parent.worldToLocal(new THREE.Vector3(c.x, bb.min.y, c.z));
    f = { g, pivot, base: g.position.clone(), halo: new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.08, size.y + 0.08, size.z + 0.08), POP_M.clone()) };
    f.halo.position.set(pivot.x, pivot.y + size.y / 2, pivot.z);
    g.parent.add(f.halo);
    ROW.fx.push(f);
  }
  Object.assign(f, { t: 0, dir: inOut, drop, dur, pulses, peak });
  if (inOut) setVis(g, true);
}
// 绕 pivot 缩放：整组的 position = pivot - pivot·k（+ 落下的高度）
// 绕 pivot 缩放 k 倍：position = pivot + (base − pivot)·k（base 是这件原来的位置）
const popAt = (f, k, y) => (f.g.scale.setScalar(k), f.g.position.copy(f.base).sub(f.pivot).multiplyScalar(k).add(f.pivot), (f.g.position.y += y));
function popTick(dt) {
  for (const f of ROW.fx) {
    if (f.t == null) continue;
    f.t = Math.min(1, f.t + dt / (f.dir ? f.dur : 0.3));
    const k = f.dir ? 1 - (1 - f.t) ** 3 : 1 - f.t;
    popAt(f, Math.max(0.01, k), f.dir ? (1 - k) * f.drop : 0);
    f.halo.material.opacity = f.dir ? f.peak * Math.max(0, Math.sin(f.t * Math.PI * 2 * f.pulses)) : 0;
    if (f.t >= 1) {
      f.t = null;
      f.halo.material.opacity = 0;
      popAt(f, 1, 0);
      if (!f.dir) setVis(f.g, false);
    }
  }
  // B25LG 放大飞入：先在电控盒旁前上方摆一摆亮相 0.9 秒，再 0.9 秒边缩小边飞到挂板上；到了真的那个才出现
  for (const f of [...ROW.fly]) {
    f.t += dt;
    const HOLD = 0.9, GO = 0.9;
    if (f.t < HOLD) {
      const k = Math.min(1, f.t / 0.25);
      f.m.scale.setScalar(f.mag * (0.6 + 0.4 * (1 - (1 - k) ** 3)));
      f.m.quaternion.copy(f.q).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.45 * Math.sin(f.t * 5) * (1 - f.t / HOLD)));
      f.m.position.copy(f.from).add(new THREE.Vector3(0, 0.03 * Math.sin(f.t * 6), 0));
    } else {
      const k = Math.min(1, (f.t - HOLD) / GO), e = k * k * (3 - 2 * k);
      f.m.quaternion.copy(f.q);
      f.m.position.lerpVectors(f.from, f.to, e);
      f.m.scale.setScalar(f.mag + (1 - f.mag) * e);
    }
    rowFlash.position.copy(f.m.position).add(new THREE.Vector3(0, 0.1 * f.m.scale.x + 0.12, 0));
    if (f.t >= HOLD + GO) {
      f.m.removeFromParent();
      ROW.fly.splice(ROW.fly.indexOf(f), 1);
      setVis(f.real, true);
      showTag(rowFlash, false);
      f.done?.();
    }
  }
}
// mag 放大几倍、off 离落点往镜头那边多远、lift 往上多高（墙上的小传感器镜头凑得近，要小一点、近一点）
function bFly(real, text, { mag = 3.5, off = 0.8, lift = 0.45, done } = {}) {
  bFlyStop();
  setVis(real, false);
  real.parent.updateMatrixWorld(true);
  const to = real.getWorldPosition(new THREE.Vector3());
  const toCam = X.camera ? X.camera.position.clone() : new THREE.Vector3(...VIEWS[1].pos);
  const dir = toCam.sub(to).setY(0).normalize();
  const from = to.clone().addScaledVector(dir, off).add(new THREE.Vector3(0, lift, 0));
  const m = cloneBare(real);
  setVis(m, true);
  world.add(m);
  m.position.copy(from);
  rowFlash.element.innerHTML = text;
  showTag(rowFlash, true);
  ROW.fly.push({ m, real, from, to, q: real.getWorldQuaternion(new THREE.Quaternion()), mag, t: 0, done });
}
function bFlyStop() {
  for (const f of ROW.fly) (f.m.removeFromParent(), setVis(f.real, true));
  ROW.fly.length = 0;
  showTag(rowFlash, false);
}
// n：这一条方案填的台数（不在 ⑥ 时 0）；mode：哪个画面；name：控制器型号
function libRow(n, mode, name) {
  if (n === ROW.shown && mode === ROW.mode) return;
  const prev = mode === ROW.mode ? ROW.shown : 0;
  if (ROW.mode && (mode !== ROW.mode || !n)) bFlyStop(), libRowClear(ROW.mode);
  ROW.mode = n ? mode : 0;
  ROW.shown = n;
  if (!n) return;
  try {
    const R = ROW_SLOTS[mode], base = R.base, max = base + R.slots.length;
    const anim = prev > 0; // 刚进 ⑥ 直接摆好，之后每次加减才有动画
    const drawn = Math.min(n, max), was = Math.min(prev, max);
    const built = (ROW.built[mode] ??= []);
    extraRooms(mode, drawn, anim); // 办公室满 3 台往右加办公室，机房满 4 台往左加机房
    R.slots.forEach((_, i) => {
      const no = base + i + 1, want = no <= drawn, had = no <= was;
      if (!want && !built[i]) return;
      const s = (built[i] ??= makeSlot(mode, i));
      if (want) {
        s.tag.element.innerHTML = `<b>${no}</b> 新增机组 · ${name} × 1`;
        s.tag.element.style.background = "#0151A4";
        s.tag.element.style.color = "#fff";
        s.tag.element.className = ROW.rooms > 1 ? "tag tag-near" : "tag tag-main"; // 加了办公室、镜头拉远：每台的牌子只在近看时出，免得挤成一片
        setVis(s.lines, true);
        showTag(s.tag, true);
        if (anim && !had) {
          rowPop(s.unit, true);
          rowPop(s.odu, true);
          if (no === drawn) bFly(s.b, `+1 ${name} · 第 ${n} 个`); // 新加的最后一台：控制器放大飞到位
          else setVis(s.b, true);
        } else if (!had || !anim) {
          for (const o of [s.unit, s.odu]) if (ROW.fx.find((f) => f.g === o)?.t == null) setVis(o, true);
          if (!ROW.fly.some((f) => f.real === s.b)) setVis(s.b, true);
        }
      } else if (had || !anim) {
        setVis(s.lines, false);
        showTag(s.tag, false);
        if (ROW.fly.some((f) => f.real === s.b)) bFlyStop();
        setVis(s.b, false);
        for (const o of [s.unit, s.odu]) anim ? rowPop(o, false) : setVis(o, false);
      }
    });
    const d = n - prev;
    showTag(rowTag[mode], true);
    rowTag[mode].element.innerHTML = `${mode === 1 ? "主机" : "风管机"} <b>${n} 台</b> · ${name} <b>× ${n}</b>（每 1 个${mode === 1 ? "机组" : "风管机"}一个）${anim && d ? ` <span style="color:${d > 0 ? "#16a34a" : "#dc2626"}">${d > 0 ? "+" : "−"}${Math.abs(d)} 台</span>` : ""}${n > max ? `<br><small>画了 ${max} 台，其余 ${n - max} 台一样每台一个 ${name}</small>` : ""}`;
  } catch (err) {
    console.warn("方案库 ⑥：加减机组出错，已跳过：", err);
  }
}
function libRowClear(mode) {
  for (const s of ROW.built[mode] ?? []) {
    if (!s) continue;
    for (const o of [s.unit, s.b, s.odu, s.lines]) setVis(o, false);
    showTag(s.tag, false);
  }
  showTag(rowTag[mode], false);
  ROOMS[mode].forEach((rm) => rm && (setVis(rm.g, false), showTag(rm.tag, false)));
  if (ROW.rooms > 1) LIB_CAM.all(); // 加过房间：镜头拉回原来那间
  ROW.rooms = 1;
}

// 讲解条右上角两个按钮 = 场景原来的两个方案（名字、产品读矩阵 MODES）：方案 1 开第 1 条，方案 2「多机互为备用」开第 3 条
// 11-13 用户：第 2 条「传感器联动」放在「多机互为备用」后面，第三个按钮
const LIB_TABS = [
  ...[{ seqs: [1], mode: 1 }, { seqs: [3, 4], mode: 2 }].map(({ seqs, mode }) => ({ seq: seqs[0], seqs, name: MODES[mode - 1]?.name ?? "", sub: (MODES[mode - 1]?.products ?? []).join(" + ") })),
  { seq: 2, seqs: [2], name: plan2.name, sub: "4G温度传感器" },
];
const LIBUI = mountLibrary({ PLANS: { 1: plan1, 2: plan2, 3: plan3, 4: plan4 }, modeTabs: LIB_TABS, fly: (k) => LIB_CAM[k]?.(), onChange: libChange, onPlay: libPlay, extra: libStepsHtml });
// 场景框架重画底部面板（X.sync）会把产品小卡换回场景方案的卡片：方案库开着就再画回讲解条的小卡
{
  const sync = X.sync;
  X.sync = () => (sync(), LIB.open && LIBUI.renderKit());
}
// 等第一帧跑完（场景先按默认方案摆好）再打开方案库第 N 条，免得进场的初始化把方案库摆的样子盖掉
let libBoot = LIB_N;
onFrame((dt) => {
  if (libBoot) (LIBUI.open(libBoot), (libBoot = 0));
  popTick(dt);
  for (const s of ROW.built[ROW.mode] ?? []) if (s?.odu.visible) s.rotors.forEach((rt) => (rt.axis === "z" ? (rt.rotation.z += 12 * dt) : (rt.rotation.y += 12 * dt)));
  // 按真实时间走（慢电脑上一帧被限到 1/20 秒，按帧算会拖很久才到）
  const nowS = performance.now() / 1000, rdt = Math.max(0, nowS - (LIBQ.last ?? nowS));
  LIBQ.last = nowS;
  for (const q of [...LIBQ]) {
    if ((q.t -= rdt) > 0) continue;
    LIBQ.splice(LIBQ.indexOf(q), 1);
    if (typeof q.key === "function") {
      q.key();
      continue;
    }
    X.state[q.key] = q.v;
    X.sync();
  }
});

X.start();
