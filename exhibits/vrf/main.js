// 场景 11：多联机控制。四层楼，每层 2 台多联机外机（A/B 两套系统）各带 4 台天花机；
// A03FG 网关经 X1Y1～X4Y4 四条总线接入，每层两台外机挂在同一条总线上
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PRODUCTS } from "../../src/product-models.js";

// 页面壳（顶栏、箭头、底部面板）由 build-scenes.mjs 统一生成；本场景额外的大屏标题、数据看板、控制面板在这里补上
document.body.insertAdjacentHTML("beforeend", `
<div class="hd"><span class="hd-num">11 · 多联机控制</span><h1>中央空调智慧管理平台</h1></div>
<div class="hd-date"><span data-k="date"></span><span class="hd-wx"><span class="hd-wx-i" data-wx></span><b data-k="outdoorT"></b> 室外</span></div>
<aside class="dash" data-dash></aside>
<div class="tip" data-tipbox hidden></div>
<aside class="vp" data-vp>
  <div class="vp-head"><h2>多联机集中控制</h2><span class="vp-clock">模拟时间 <b data-k="clock"></b></span></div>
  <label class="vp-outdoor">室外温度 <input type="range" min="-5" max="40" step="1" data-outdoor><b data-k="outdoorT"></b></label>
  <div data-dyn></div>
</aside>`);

const $ = (s, el = document) => el.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- 建筑尺寸 ----------
// 楼层分层展开（层距大于净高），否则斜上方视角下吊顶内机会被上层楼板挡住
const W = 22, D = 11, H = 4.8, RH = 3.2, NF = 4;
const ROOMS = [-8.25, -2.75, 2.75, 8.25]; // 每间 5.5 m 宽
// 每层 4 间：A 系统管西侧两间、B 系统管东侧两间；2F/4F 每家公司正好一套系统
// gain：房间自身发热（℃，人员/设备/厨房），base：照明与设备用电（kW，仅商铺计量）
const FLOORS = [
  { name: "商铺", rooms: [
    { name: "商铺 1 · 便利店", kind: "store", gain: 1.0, base: 3.2 },
    { name: "商铺 2 · 咖啡店", kind: "cafe", gain: 1.6, base: 4.6 },
    { name: "商铺 3 · 餐饮", kind: "restaurant", gain: 3.0, base: 8.4 },
    { name: "商铺 4 · 服装店", kind: "fashion", gain: 0.5, base: 2.1 },
  ], co: [] },
  { name: "公司办公", rooms: [
    { name: "云启科技 · 开放办公", kind: "open", gain: 1.2 },
    { name: "云启科技 · 会议室", kind: "meeting", gain: 0.6 },
    { name: "原点设计 · 会议室", kind: "meetingRound", gain: 0.6 },
    { name: "原点设计 · 工作室", kind: "studio", gain: 1.0 },
  ], co: ["云启科技", "原点设计"] },
  { name: "人才公寓", rooms: [1, 2, 3, 4].map((n) => ({ name: `公寓 ${n}`, kind: "apt", gain: 0.3 })), co: [] },
  { name: "公司办公", rooms: [
    { name: "恒信律所 · 独立办公", kind: "cells", gain: 0.8 },
    { name: "恒信律所 · 会议室", kind: "boardroom", gain: 0.6 },
    { name: "博远咨询 · 培训室", kind: "training", gain: 1.4 },
    { name: "博远咨询 · 开放办公", kind: "open2", gain: 1.1 },
  ], co: ["恒信律所", "博远咨询"] },
];
const SHOP = 0; // 1F 商铺层
const PER = 8; // 每层内机数：每间 2 台
const unitX = (j) => ROOMS[j >> 1] + (j % 2 ? 1.4 : -1.4);
const OX = W / 2 + 1.5; // 外机平台中心 x
// 1F/2F 外机在各层侧面平台；3F/4F 外机集中放到屋面（RY 为屋面标高，RX 为屋面外机列 x）
const RY = 4 * 4.8, RX = 22 / 2 - 1.0;
// 屋面外机沿 x 横向排成一排（由东向西：4F-A、4F-B、3F-A、3F-B），正面朝 +z
// 冷媒管沿屋面后沿走到东北角（参考 参考/10.png），四组立管并排沿楼角竖直下楼
// k：屋面管道高度档 + 立管由内向外的顺序（4F-A、4F-B、3F-A、3F-B）；3F 立管在最外侧，不会和 4F 进楼的水平管相交
const ROOF_UZ = -(11 / 2 - 0.95); // 靠屋面后沿（画面上方）
const ROOF_RZ = -11 / 2 + 0.5; // 立管 z：贴后墙
const ROOF = { 6: { x: RX, k: 0 }, 7: { x: RX - 1.5, k: 1 }, 4: { x: RX - 3, k: 2 }, 5: { x: RX - 4.5, k: 3 } };
const onRoof = (o) => o.f >= 2;
const oduPos = (o) => (onRoof(o) ? { x: ROOF[o.s].x, y: RY, z: ROOF_UZ, roof: true } : { x: OX, y: o.f * 4.8, z: o.k ? 0.75 : -0.75, roof: false });
const CZ = 1.0; // 天花机 z
// 两套系统的总管都沿后墙走：A 贴墙，B 在内侧一道；B 出外机后先向楼内偏出 jog，避开 A 的立管
const SYS = [
  { name: "A", zk: -0.75, lane: -D / 2 + 0.8, jog: 0, side: "西侧" },
  { name: "B", zk: 0.75, lane: -D / 2 + 1.45, jog: 0.5, side: "东侧" },
];
const ceil = (f) => f * H + RH;
const APT = 2; // 3F 为人才公寓：每间一套，左客厅右卧室，前侧是公共走廊
const APT_WALL = D / 2 - 1.8; // 公寓入户墙 z
const doorX = (r) => ROOMS[r] - 0.6;
const floorName = (f) => FLOORS[f].name;
const unitName = (f, j) => (f === APT ? `公寓 ${(j >> 1) + 1} · ${j % 2 ? "卧室" : "客厅"}` : FLOORS[f].rooms[j >> 1].name);

// 天气：切换时带出典型室外温度；sun 为日照得热（℃），影响灯光与粒子
const WEATHER = {
  sunny: { name: "晴", t: 34, sun: 1.5, light: 1.9, sky: "#eef2f6" },
  cloudy: { name: "多云", t: 27, sun: 0.5, light: 1.2, sky: "#e6eaef" },
  rain: { name: "雨", t: 23, sun: 0, light: 0.75, sky: "#dfe4ea", fx: "rain" },
  snow: { name: "雪", t: -3, sun: 0, light: 0.95, sky: "#eef1f5", fx: "snow" },
};
// 天气联动策略：按天气和室外温度给出全楼建议工况
function wxPlan(w, t) {
  if (w === "snow" || t < 14) return { mode: "heat", set: 20, why: `${WEATHER[w].name} ${t} ℃，转制热 20 ℃` };
  if (w === "rain" && t >= 20) return { mode: "dry", set: 26, why: `下雨湿度大，转除湿 26 ℃` };
  if (t >= 20 && t <= 26) return { mode: "fan", set: 26, why: `${t} ℃ 体感舒适，转送风省电` };
  return { mode: "cool", set: w === "sunny" && t >= 33 ? 25 : 26, why: `${WEATHER[w].name} ${t} ℃，制冷 ${w === "sunny" && t >= 33 ? "25 ℃（日照强，提前降温）" : "26 ℃"}` };
}

const MODES = { cool: "制冷", heat: "制热", dry: "除湿", fan: "送风" };
const AIR = { cool: "#2f8bff", heat: "#ff6a26", dry: "#1fb98f", fan: "#9aa0a8" };
const FANS = { auto: "自动", low: "低", mid: "中", high: "高" };
const FANK = { low: 0.45, mid: 0.65, high: 0.9 };

// ---------- 状态 ----------
const S = {
  outdoorT: 34, clock: 9 * 60, seq: 0, weather: "sunny", wxLink: false,
  limit: false, lock: false,
  floor: 0, sel: 0, gMode: "cool", gSet: 26, strategy: 0,
  units: [], odu: [], log: [],
};
for (let f = 0; f < NF; f++) {
  for (let k = 0; k < 2; k++) S.odu.push({ s: S.odu.length, f, k, fault: false, fcode: "E4", finfo: "高压保护", freq: 0, kw: 0, mode: null });
  for (let j = 0; j < PER; j++) {
    const on = rnd() > 0.3;
    S.units.push({ i: S.units.length, f, j, r: j >> 1, s: f * 2 + (j < 4 ? 0 : 1), no: `${f + 1}0${j + 1}`, name: unitName(f, j),
      on, onAt: on ? ++S.seq : 0, mode: "cool", set: 26, fan: "auto", swing: true, temp: 27.5 + rnd() * 3, st: "off", demand: 0, kw: 0,
      gain: FLOORS[f].rooms[j >> 1].gain });
  }
}
// 商铺用电：照明设备 base + 本铺两台内机分摊的空调电量；today 为 09:00 前已用的示意值
S.shops = FLOORS[SHOP].rooms.map((r, k) => ({ ...r, k, kw: 0, today: [14.8, 21.5, 38.6, 7.9][k] }));
const oduName = (o) => `${o.f + 1}F-${SYS[o.k].name} 外机`;
// 某台内机的故障（内机自身优先，其次所属外机）
const faultOf = (u) => (u.fault ? { ...u.fault, by: "内机" } : u.on && S.odu[u.s].fault ? { code: S.odu[u.s].fcode, info: S.odu[u.s].finfo, by: "外机" } : null);

// 能耗与日曲线（教学示意值）：前 6 天为固定样本，今天随模拟功率累计
const DAY0 = new Date();
DAY0.setHours(0, 0, 0, 0);
const dayAt = (k) => new Date(DAY0.getTime() + k * 86400000);
S.energy = {
  today: 46.2, kwHist: [],
  days: [158.4, 171.2, 149.6, 62.3, 55.1, 166.8].map((kwh, i) => ({ d: dayAt(i - 6), kwh })),
};
// 日使用详情：每 10 分钟一个采样点（平均设定温度、平均室内温度）；00:00～09:00 为夜间关机的示意数据
S.hist = Array.from({ length: 144 }, (_, k) => (k < 54 ? { set: k >= 51 ? 26 : null, room: 28.4 + 0.6 * Math.sin(k / 9) } : null));
S.faults = [];
// 故障代码（示意）：外机故障整套系统停机；内机故障只停这一台，关机状态下也照样上报
const ODU_FAULTS = [["E4", "高压保护"], ["E5", "低压保护"], ["P1", "压缩机过流"], ["E6", "外机通讯故障"]];
const IDU_FAULTS = [["E1", "室温传感器故障"], ["E2", "盘管传感器故障"], ["EE", "排水泵故障"], ["E9", "内外机通讯故障"]];
const pick = (a) => a[Math.floor(rnd() * a.length)];
function sample() {
  const on = S.units.filter((u) => u.on);
  S.hist[Math.floor(S.clock / 10)] = {
    set: on.length ? on.reduce((a, u) => a + u.set, 0) / on.length : null,
    room: S.units.reduce((a, u) => a + u.temp, 0) / S.units.length,
  };
}

const log = (text, l = "info") => { S.log.unshift({ t: S.clock, text, l }); S.log.length = Math.min(S.log.length, 8); };

// 外机模式由最早开机的非送风内机决定；普通热泵多联机不能同时制冷和制热
function sysMode(s) {
  let best = null;
  for (const u of S.units) if (u.s === s && u.on && u.mode !== "fan" && (!best || u.onAt < best.onAt)) best = u;
  return best ? (best.mode === "heat" ? "heat" : "cool") : null;
}
function status(u) {
  if (u.fault) return "fault";
  if (!u.on) return "off";
  if (S.odu[u.s].fault) return "fault";
  const m = sysMode(u.s);
  if (m && u.mode !== "fan" && (u.mode === "heat") !== (m === "heat")) return "conflict";
  return "run";
}
// 节能限温：制冷/除湿不低于 26 ℃，制热不高于 20 ℃
function limitSet(u) {
  const before = u.set;
  u.set = clamp(u.set, 16, 30);
  if (S.limit) u.set = u.mode === "heat" ? Math.min(u.set, 20) : u.mode === "fan" ? u.set : Math.max(u.set, 26);
  return u.set !== before;
}

function step(dt) {
  if (S.clock + dt >= 1440) { // 过零点：今天归档，开始新的一天
    S.energy.days.push({ d: dayAt(S.energy.days.length - 6), kwh: S.energy.today });
    S.energy.days.shift();
    S.energy.today = 0;
    S.hist = S.hist.map(() => null);
  }
  S.clock = (S.clock + dt) % 1440; // 1 秒 = 1 分钟
  S.energy.today += (S.odu.reduce((a, o) => a + o.kw, 0) * dt) / 60;
  if (dt) sample();
  const t = S.outdoorT, wx = WEATHER[S.weather];
  const idle0 = t >= 20 ? 25 + (t - 25) * 0.55 : 21 + (t - 20) * 0.5; // 不开空调时的室温
  const sum = S.odu.map(() => 0), fans = S.odu.map(() => 0);
  for (const u of S.units) {
    const idle = idle0 + u.gain + wx.sun; // 房间发热 + 日照得热
    u.st = status(u);
    u.demand = 0;
    if (u.st === "run") {
      fans[u.s]++;
      if (u.mode !== "fan") {
        const heat = u.mode === "heat";
        const gap = heat ? u.set - u.temp : u.temp - u.set;
        u.demand = gap < -0.3 ? 0.12 : clamp(gap / 3 + 0.25, 0.2, 1);
        const fan = u.fan === "auto" ? (gap > 2 ? "high" : gap > 0.8 ? "mid" : "low") : u.fan;
        if (gap > 0) u.temp += (u.set - u.temp) * FANK[fan] * (u.mode === "dry" ? 0.04 : 0.09) * dt;
        sum[u.s] += u.demand;
      }
    }
    u.temp += (idle - u.temp) * 0.01 * dt;
  }
  S.odu.forEach((o, s) => {
    const m = sysMode(s);
    const cop = m === "heat" ? clamp(3.3 - 0.05 * (7 - t), 2.2, 3.8) : clamp(4.2 - 0.07 * (t - 27), 2.6, 4.5);
    const freqT = o.fault || !sum[s] ? 0 : clamp(28 + (62 * sum[s]) / 2.4, 28, 90);
    const kwT = (o.fault ? 0 : (sum[s] * 2.8) / cop) + fans[s] * 0.04;
    o.freq += (freqT - o.freq) * Math.min(1, dt * 1.5);
    o.kw += (kwT - o.kw) * Math.min(1, dt * 1.5);
    o.mode = m;
    // 外机电量按需求分摊到各台内机（风机部分平均分）
    const us = S.units.filter((u) => u.s === s);
    for (const u of us) u.kw = o.fault ? 0 : (sum[s] ? ((o.kw - fans[s] * 0.04) * u.demand) / sum[s] : 0) + (u.st === "run" ? 0.04 : 0);
  });
  for (const sh of S.shops) {
    const ac = S.units.filter((u) => u.f === SHOP && u.r === sh.k).reduce((a, u) => a + u.kw, 0);
    sh.kw = sh.base * (0.85 + 0.15 * Math.sin(S.clock / 37 + sh.k)) + ac; // 设备负荷有小幅波动
    sh.today += (sh.kw * dt) / 60;
  }
}

// ---------- 三维 ----------
const stage = $(".stage");
const thumb = new URLSearchParams(location.search).has("thumb");
if (thumb) document.body.classList.add("is-thumb");
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: thumb });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
stage.append(renderer.domElement);
const css = new CSS2DRenderer();
css.domElement.className = "labels";
stage.append(css.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#eef2f6");
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const hemi = new THREE.HemisphereLight("#ffffff", "#d8d4cc", 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#ffffff", 1.8);
sun.position.set(20, 36, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 26, bottom: -10, far: 110 });
sun.shadow.bias = -0.0005;
scene.add(sun);
const world = new THREE.Group();
scene.add(world);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 3;
controls.maxDistance = 100;
const HOME = { pos: new THREE.Vector3(36, 24, 49), target: new THREE.Vector3(1.5, 9.6, 0) }; // 视角含屋面外机
// ?view=x,y,z,tx,ty,tz 指定初始视角（截图用）
const qv = new URLSearchParams(location.search).get("view")?.split(",").map(Number);
if (qv?.length === 6) { HOME.pos.set(qv[0], qv[1], qv[2]); HOME.target.set(qv[3], qv[4], qv[5]); }
camera.position.copy(HOME.pos);
controls.target.copy(HOME.target);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0,
  transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined });
const MT = {
  ground: mat("#e3e8ee"), slab: mat("#d3d1cb"), wall: mat("#e4e2dc"), glass: mat("#cfe0ea", { opacity: 0.16, rough: 0.1 }),
  part: mat("#d9e4ea", { opacity: 0.22, rough: 0.2 }), ceil: mat("#ffffff", { opacity: 0.12 }), unit: mat("#f4f6f8", { rough: 0.4 }), white: mat("#ffffff", { rough: 0.35 }),
  grille: mat("#d2d3d2", { rough: 0.6 }), slot: mat("#3a3d42"), dark: mat("#55595f", { rough: 0.6, metal: 0.3 }),
  oduBody: mat("#eef0f2", { rough: 0.45, metal: 0.1 }), oduPanel: mat("#f7f8fa", { rough: 0.4, metal: 0.05 }), oduCap: mat("#fbfbfc", { rough: 0.35 }),
  oduFrame: mat("#e2e4e7", { rough: 0.5, metal: 0.2 }), oduGrille: mat("#c4c8cd", { rough: 0.5, metal: 0.3 }), oduGrilleBg: mat("#8e949b", { rough: 0.7 }), blade: mat("#8a8f96", { rough: 0.5 }), rail: mat("#9ea3a8", { metal: 0.4, rough: 0.5 }),
  // 与空调无关的家具统一弱化：浅灰、半透明、不投影
  desk: mat("#dfe4ea", { opacity: 0.55 }), screen: mat("#c9d0d9", { opacity: 0.55 }), chair: mat("#d7dde5", { opacity: 0.55 }), sofa: mat("#d7dde5", { opacity: 0.55 }),
  aptWall: mat("#e9edf2", { opacity: 0.28 }), door: mat("#dcd6ce", { opacity: 0.55 }), bed: mat("#dde3ea", { opacity: 0.55 }), corridor: mat("#dfe3e8"),
  skin: mat("#e8c4a0", { rough: 0.6 }), shirt: mat("#ef8a26", { rough: 0.7 }), pants: mat("#3a3f47"), cab: mat("#dcdcd8", { rough: 0.5, metal: 0.2 }),
  gas: mat("#ef8a26", { rough: 0.45 }), liq: mat("#2f7fe0", { rough: 0.45 }), comm: mat("#1f1f23"),
  pcab: mat("#d5dae0", { rough: 0.5, metal: 0.25 }), pcabDoor: mat("#e4e8ed", { rough: 0.45, metal: 0.2 }), warn: mat("#eda100", { rough: 0.6 }), power: mat("#b03a2e", { rough: 0.6 }),
};

function box(w, h, d, m, [x, y, z], parent = world) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = m.opacity === 1;
  parent.add(mesh);
  return mesh;
}
// 标签随镜头远近显隐：far 为显示距离上限（米），不传则一直显示
const LOD = [];
function tag(parent, html, pos, cls = "tag", far = Infinity) {
  const el = document.createElement("div");
  el.className = cls;
  el.innerHTML = html;
  const o = new CSS2DObject(el);
  o.position.set(...pos);
  parent.add(o);
  if (far < Infinity) LOD.push({ o, far });
  return o;
}
const FAR = { unit: 24, odu: 30, cab: 30, cloud: 45 };
const _wp = new THREE.Vector3();
function updateLod() {
  for (const t of LOD) {
    const show = t.always?.() || t.o.getWorldPosition(_wp).distanceTo(camera.position) < t.far;
    t.o.element.style.opacity = show ? "" : "0"; // 用行内样式，不和 tag-off 等状态类冲突
  }
}
// 折线转成圆角曲线：每个拐点用二次贝塞尔过渡，圆角不超过相邻两段各一半
function bend(pts, rb) {
  const v = pts.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let from = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1], b = v[i], c = v[i + 1];
    const r = Math.min(rb, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p1 = b.clone().addScaledVector(a.clone().sub(b).normalize(), r);
    const p2 = b.clone().addScaledVector(c.clone().sub(b).normalize(), r);
    if (from.distanceTo(p1) > 1e-4) path.add(new THREE.LineCurve3(from, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, b, p2));
    from = p2;
  }
  path.add(new THREE.LineCurve3(from, v.at(-1)));
  return path;
}
function pipe(pts, r, m, rb = r * 7) {
  const path = bend(pts, rb);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(4, Math.ceil(path.getLength() / 0.05)), r, 10), m);
  tube.castShadow = true;
  world.add(tube);
  return path;
}
function fitting(p, r, m) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m);
  s.position.set(...p);
  world.add(s);
}
// 沿曲线流动的光点：预先等距采样，每帧线性插值
function flow(path, color, spacing = 0.45, size = 0.09) {
  const len = path.getLength(), m = Math.max(16, Math.ceil(len / 0.05));
  const sp = path.getSpacedPoints(m);
  const n = Math.max(2, Math.round(len / spacing));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false; // 位置每帧改写，包围球不可靠
  world.add(pts);
  let off = 0;
  const tmp = new THREE.Vector3();
  return {
    pts,
    update(dt, speed, reverse) {
      off = (off + dt * speed) % len;
      const a = geo.attributes.position;
      for (let k = 0; k < n; k++) {
        let d = ((k / n) * len + off) % len;
        if (reverse) d = len - d;
        const q = (d / len) * m, i = Math.min(m - 1, Math.floor(q));
        tmp.lerpVectors(sp[i], sp[i + 1], q - i);
        a.setXYZ(k, tmp.x, tmp.y, tmp.z);
      }
      a.needsUpdate = true;
    },
  };
}

// 地面、立柱
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), MT.ground);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.26;
ground.receiveShadow = true;
world.add(ground);
// 天气效果：雨用短线段下落，雪用光点飘落；范围覆盖整栋楼和外机平台
const FX = (() => {
  const N = 1600, X0 = -16, X1 = 19, Y1 = 22, Z0 = -9, Z1 = 11;
  const p = new Float32Array(N * 3), drift = new Float32Array(N);
  for (let i = 0; i < N; i++) { p[i * 3] = X0 + rnd() * (X1 - X0); p[i * 3 + 1] = rnd() * Y1; p[i * 3 + 2] = Z0 + rnd() * (Z1 - Z0); drift[i] = rnd() * 6.28; }
  const rainPos = new Float32Array(N * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#7d9ab8", transparent: true, opacity: 0.45, depthWrite: false }));
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 0.14, transparent: true, opacity: 0.95, depthWrite: false }));
  for (const o of [rain, snow]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
  let t = 0;
  return {
    set(fx) { rain.visible = fx === "rain"; snow.visible = fx === "snow"; },
    update(dt) {
      if (!rain.visible && !snow.visible) return;
      t += dt;
      const sp = rain.visible ? 16 : 1.4;
      for (let i = 0; i < N; i++) {
        let y = p[i * 3 + 1] - sp * dt;
        if (y < -0.2) y += Y1;
        p[i * 3 + 1] = y;
        if (snow.visible) p[i * 3] += Math.sin(t * 0.8 + drift[i]) * 0.006;
      }
      if (rain.visible) {
        for (let i = 0; i < N; i++) {
          const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
          rainPos.set([x, y, z, x - 0.04, y + 0.45, z], i * 6);
        }
        rainGeo.attributes.position.needsUpdate = true;
      } else snowGeo.attributes.position.needsUpdate = true;
    },
  };
})();
function applyWeather() {
  const w = WEATHER[S.weather];
  scene.background.set(w.sky);
  sun.intensity = w.light;
  hemi.intensity = S.weather === "rain" ? 0.75 : 0.9;
  MT.ground.color.set(S.weather === "snow" ? "#f4f6f9" : S.weather === "rain" ? "#d5dbe2" : "#e3e8ee");
  FX.set(w.fx);
}
const TOP = (NF - 1) * H + RH;
for (const [x, z] of [[-W / 2 - 0.1, -D / 2 - 0.1], [W / 2 + 0.1, -D / 2 - 0.1], [-W / 2 - 0.1, D / 2 - 0.1], [0, -D / 2 - 0.1]]) box(0.3, RY + 0.26, 0.3, MT.wall, [x, RY / 2 - 0.13, z]);

// 配电柜：落地柜，柜门朝外（+x），门上警示牌、指示灯、散热百叶；电源线沿地面接到各台外机侧面
const CABS = [];
const CAB_ROT = -Math.PI / 2; // 柜门（本地 +x）转到朝 +z
function powerCab(name, x, y, z, odus, { rotY = 0, route } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  box(0.42, 0.1, 0.78, MT.dark, [0, 0.05, 0], g); // 底座
  box(0.42, 1.55, 0.78, MT.pcab, [0, 0.88, 0], g);
  box(0.012, 1.42, 0.72, MT.pcabDoor, [0.216, 0.88, 0], g);
  for (let i = 0; i < 5; i++) box(0.012, 0.018, 0.4, MT.slot, [0.224, 0.32 + i * 0.05, 0], g); // 下部百叶
  const warn = new THREE.Mesh(new THREE.CircleGeometry(0.07, 3), MT.warn); // 三角警示牌
  warn.rotation.set(0, Math.PI / 2, Math.PI / 2);
  warn.position.set(0.226, 1.32, 0);
  g.add(warn);
  box(0.012, 0.03, 0.03, MT.slot, [0.226, 1.32, 0], g);
  box(0.02, 0.14, 0.03, MT.dark, [0.232, 0.9, -0.3], g); // 门把手
  const leds = [-0.12, 0, 0.12].map((dz, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: ["#22c06b", "#f0a020", "#e0372b"][i], emissive: i ? "#000" : "#22c06b" }));
    m.position.set(0.228, 1.12, dz);
    g.add(m);
    return m;
  });
  world.add(g);
  const label = tag(g, `${name} <b></b>`, [0, 1.95, 0], "tag tag-pcab", FAR.odu);
  odus.forEach((o, i) => {
    const P = oduPos(o), h = y + 0.22 + i * 0.07, xc = x + 0.6 + i * 0.07;
    const pts = route ? route(P, i, h) : [[x + 0.22, h, z - 0.2 + i * 0.05], [xc, h, z - 0.2 + i * 0.05], [xc, h, P.z], [P.x + 0.38, h, P.z]];
    pipe(pts, 0.02, MT.power, 0.15);
  });
  CABS.push({ odus, label, leds });
}

function desk(x, y, z) {
  box(1.2, 0.04, 0.6, MT.desk, [x, y + 0.74, z]);
  for (const [dx, dz] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) box(0.04, 0.72, 0.04, MT.dark, [x + dx, y + 0.36, z + dz]);
  box(0.45, 0.28, 0.03, MT.screen, [x, y + 0.92, z - 0.17]);
  box(0.44, 0.45, 0.44, MT.chair, [x, y + 0.23, z + 0.6]);
}
function cyl(r, h, m, [x, y, z], seg = 20) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  c.position.set(x, y, z);
  world.add(c);
  return c;
}
const chair = (x, y0, z) => box(0.44, 0.45, 0.44, MT.chair, [x, y0 + 0.23, z]);
const backZ = -D / 2;
// 会议桌：长桌 + 两侧椅子 + 墙上屏幕
function meetingTable(cx, y0, len, seats) {
  box(len, 0.05, 1.5, MT.desk, [cx, y0 + 0.74, 0.4]);
  for (const s of [-1, 1]) box(0.1, 0.72, 1.0, MT.dark, [cx + s * (len / 2 - 0.5), y0 + 0.36, 0.4]);
  for (let i = 0; i < seats; i++) { const x = cx - len / 2 + 0.45 + ((len - 0.9) * i) / Math.max(1, seats - 1); chair(x, y0, -0.75); chair(x, y0, 1.55); }
  box(2.4, 1.3, 0.05, MT.screen, [cx, y0 + 1.5, backZ + 0.05]);
}
// 每间房按用途摆放（家具都用弱化材质，只做场景识别）
function furnish(kind, cx, y0) {
  switch (kind) {
    case "store": // 便利店：货架 3 排 + 后墙冷柜 + 收银台
      for (const dz of [-2.0, -0.3, 1.4]) box(3.4, 1.5, 0.45, MT.desk, [cx - 0.3, y0 + 0.75, dz]);
      box(4.6, 2.0, 0.7, MT.screen, [cx, y0 + 1.0, backZ + 0.4]);
      box(1.6, 1.0, 0.6, MT.desk, [cx + 1.6, y0 + 0.5, D / 2 - 1.3]);
      break;
    case "cafe": // 咖啡店：吧台 + 6 张小圆桌
      box(3.2, 1.05, 0.6, MT.desk, [cx - 0.6, y0 + 0.53, backZ + 0.9]);
      box(0.6, 1.05, 1.8, MT.desk, [cx + 1.3, y0 + 0.53, backZ + 1.5]);
      for (const [dx, dz] of [[-1.6, 0], [0, 0], [1.6, 0.4], [-1.6, 2.4], [0, 2.4], [1.6, 2.6]]) {
        cyl(0.38, 0.04, MT.desk, [cx + dx, y0 + 0.74, dz]);
        cyl(0.04, 0.72, MT.dark, [cx + dx, y0 + 0.36, dz], 8);
        chair(cx + dx - 0.55, y0, dz); chair(cx + dx + 0.55, y0, dz);
      }
      break;
    case "restaurant": // 餐饮：后厨灶台 + 排烟罩 + 6 张四人桌
      box(5.0, 0.9, 0.8, MT.white, [cx, y0 + 0.45, backZ + 0.5]);
      box(3.0, 0.5, 0.9, MT.screen, [cx, y0 + 2.5, backZ + 0.5]);
      box(5.2, RH, 0.06, MT.part, [cx, y0 + RH / 2, backZ + 1.6]); // 后厨玻璃隔断
      for (const dx of [-1.7, 0, 1.7]) for (const dz of [-0.6, 2.0]) {
        box(1.0, 0.04, 0.8, MT.desk, [cx + dx, y0 + 0.74, dz]);
        box(0.08, 0.72, 0.5, MT.dark, [cx + dx, y0 + 0.36, dz]);
        for (const [ox, oz] of [[-0.3, -0.6], [0.3, -0.6], [-0.3, 0.6], [0.3, 0.6]]) chair(cx + dx + ox, y0, dz + oz);
      }
      break;
    case "fashion": // 服装店：两侧挂衣杆 + 中岛 + 试衣间
      for (const s of [-1, 1]) {
        box(0.04, 0.04, 5.0, MT.dark, [cx + s * 2.2, y0 + 1.6, -0.5]);
        for (let i = 0; i < 9; i++) box(0.36, 0.9, 0.06, MT.sofa, [cx + s * 2.2, y0 + 1.1, -2.8 + i * 0.55]);
      }
      box(1.6, 0.8, 1.0, MT.desk, [cx, y0 + 0.4, 0.2]);
      for (const dx of [-0.8, 0.8]) box(1.2, 2.2, 1.2, MT.aptWall, [cx + dx, y0 + 1.1, backZ + 0.8]);
      break;
    case "open": // 开放办公：2 列 × 3 排
      for (const dx of [-1.4, 1.4]) for (const dz of [-3.2, -0.4, 2.6]) desk(cx + dx, y0, dz);
      break;
    case "meeting": // 长条会议桌（8 人）
      meetingTable(cx, y0, 3.6, 4);
      break;
    case "meetingRound": // 圆桌会议室（8 人）+ 白板
      cyl(1.2, 0.05, MT.desk, [cx, y0 + 0.74, 0.3], 32);
      cyl(0.3, 0.72, MT.dark, [cx, y0 + 0.36, 0.3], 12);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; chair(cx + Math.cos(a) * 1.6, y0, 0.3 + Math.sin(a) * 1.6); }
      box(2.0, 1.1, 0.04, MT.white, [cx, y0 + 1.5, backZ + 0.05]);
      break;
    case "studio": // 设计工作室：两张长工作台 + 绘图板
      for (const dz of [-2.4, 1.0]) {
        box(4.2, 0.05, 1.2, MT.desk, [cx, y0 + 0.9, dz]);
        for (const s of [-1, 1]) box(0.08, 0.88, 0.9, MT.dark, [cx + s * 1.9, y0 + 0.44, dz]);
        for (const dx of [-1.5, -0.5, 0.5, 1.5]) { chair(dx + cx, y0, dz + 1.0); box(0.6, 0.4, 0.04, MT.screen, [cx + dx, y0 + 1.15, dz - 0.3]); }
      }
      break;
    case "cells": // 律所独立办公：后侧三间玻璃小办公室 + 前台
      for (const dx of [-1.8, 0, 1.8]) {
        box(0.05, RH, 2.6, MT.part, [cx + dx - 0.9, y0 + RH / 2, backZ + 1.3]);
        desk(cx + dx, y0, backZ + 0.9);
      }
      box(5.4, RH, 0.05, MT.part, [cx, y0 + RH / 2, backZ + 2.6]);
      box(2.4, 1.05, 0.6, MT.desk, [cx, y0 + 0.53, 1.8]);
      box(2.2, 0.45, 0.8, MT.sofa, [cx, y0 + 0.23, 3.6]);
      break;
    case "boardroom": // 大会议室（12 人）
      meetingTable(cx, y0, 4.4, 6);
      break;
    case "training": // 培训室：讲台 + 4 排课桌朝向侧墙屏幕
      box(0.05, 1.6, 3.0, MT.screen, [cx + 2.68, y0 + 1.5, -0.5]);
      box(0.6, 1.0, 0.5, MT.desk, [cx + 2.0, y0 + 0.5, 1.8]);
      for (const dx of [-2.2, -1.2, -0.2, 0.8]) for (const dz of [-3.0, -0.8, 1.4]) { box(0.5, 0.04, 1.4, MT.desk, [cx + dx, y0 + 0.74, dz]); chair(cx + dx - 0.45, y0, dz - 0.35); chair(cx + dx - 0.45, y0, dz + 0.35); }
      break;
    case "open2": // 咨询公司：两组 4 人工位岛 + 休息区
      for (const dz of [-2.8, 0]) for (const dx of [-0.65, 0.65]) for (const s of [-1, 1]) {
        box(1.2, 0.04, 0.7, MT.desk, [cx + dx, y0 + 0.74, dz + s * 0.36]);
        box(0.45, 0.28, 0.03, MT.screen, [cx + dx, y0 + 0.92, dz]);
        chair(cx + dx, y0, dz + s * 0.95);
      }
      box(2.6, 0.45, 0.85, MT.sofa, [cx, y0 + 0.23, 3.3]);
      box(1.0, 0.4, 0.6, MT.desk, [cx, y0 + 0.2, 2.3]);
      break;
  }
}
const SHOP3 = []; // 商铺门头标签
function floorRooms(f, y0) {
  const fl = FLOORS[f];
  fl.rooms.forEach((rm, r) => { furnish(rm.kind, ROOMS[r], y0); roomGlow(f, r, y0); });
  if (f === SHOP) {
    // 商铺：铺间实墙、临街玻璃橱窗、门头灯箱
    for (const x of [-5.5, 0, 5.5]) box(0.08, RH, D, MT.aptWall, [x, y0 + RH / 2, 0]);
    ROOMS.forEach((cx, r) => {
      for (const s of [-1, 1]) box(1.9, RH - 0.6, 0.04, MT.glass, [cx + s * 1.6, y0 + (RH - 0.6) / 2, D / 2 - 0.02]);
      box(5.2, 0.5, 0.1, MT.screen, [cx, y0 + RH - 0.3, D / 2 - 0.05]);
      SHOP3.push(tag(world, `${fl.rooms[r].name} <b></b>`, [cx, y0 + RH - 0.3, D / 2 + 0.1], "tag tag-shop"));
    });
  } else {
    // 公司层：两家公司之间实墙，公司内部玻璃隔断；公司名牌挂在前侧
    box(0.1, RH, D, MT.aptWall, [0, y0 + RH / 2, 0]);
    for (const x of [-5.5, 5.5]) box(0.05, RH, D - 2.2, MT.part, [x, y0 + RH / 2, -1.1]);
    fl.co.forEach((name, k) => tag(world, name, [k ? 5.5 : -5.5, y0 + RH - 0.2, D / 2 - 0.2], "tag tag-co"));
  }
}

// 房间悬停高亮（所有楼层）：竖向渐变体，底部不透明度 GLOW_A，向上到 GLOW_H 处渐变为 0；颜色跟随这间房的空调状态
const GLOW_H = 1.2, GLOW_A = 0.6;
const GLOW_C = { heat: "#FFD27E", cool: "#7EE3FF", dry: "#7EE3FF", fan: "#69FE62", off: "#cfd4da", alert: "#C9B8FF", fault: "#FE6264", seen: "#FFA4C9" }; // seen：故障已查看、待处理 // 冲突淡紫、故障红，和制热淡黄区分
const GLOW_N = { heat: "制热", cool: "制冷", dry: "除湿", fan: "送风", off: "关闭", alert: "模式冲突", fault: "故障", seen: "故障（已查看）" };
// 每间房两台内机：取正在运行的那台决定颜色
const faultSeen = (u) => (u.fault ? !!u.fault.seen : !!S.odu[u.s].fseen);
function roomState(f, r) {
  // 故障优先：房间里有没查看的故障就是 fault，全部查看过就是 seen
  const bad = S.units.filter((u) => u.f === f && u.r === r && u.st === "fault");
  if (bad.length) return bad.every(faultSeen) ? "seen" : "fault";
  const us = S.units.filter((u) => u.f === f && u.r === r && u.on);
  if (!us.length) return "off";
  const u = us.find((x) => x.st === "run") ?? us[0];
  return u.st === "run" ? u.mode : "alert";
}
const aptState = (r) => roomState(APT, r);
const roomName = (f, r) => (f === APT ? `公寓 ${r + 1}` : FLOORS[f].rooms[r].name);
const APTS = [], APT_TAGS = [];
const APT_TXT = { heat: "#c2410c", cool: "#1d5fb3", dry: "#1d5fb3", fan: "#15803d", off: "#8a94a6", alert: "#6b4fc2", fault: "#d1242f", seen: "#c2417a" }; // 门牌上状态文字颜色
// 公寓只覆盖入户墙以内；其他楼层覆盖整间房进深
function roomGlow(f, r, y0) {
  const back = -D / 2, w = 5.5 - 0.1, d = (f === APT ? APT_WALL : D / 2) - back - 0.06;
  const geo = new THREE.BoxGeometry(w, GLOW_H, d);
  geo.translate(0, GLOW_H / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 }, uColor: { value: new THREE.Color(GLOW_C.off) }, uH: { value: GLOW_H }, uA: { value: GLOW_A } },
    vertexShader: "varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uOn, uH, uA; uniform vec3 uColor; varying float vY; void main(){ gl_FragColor = vec4(uColor, uA * (1.0 - clamp(vY / uH, 0.0, 1.0)) * uOn); }",
    transparent: true, depthWrite: false, side: THREE.BackSide, // 只画远侧面，避免多层叠加
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(ROOMS[r], y0 + 0.01, back + 0.03 + d / 2);
  m.renderOrder = 2;
  world.add(m);
  // 悬停命中用整套公寓高度的隐形盒（渐变只画到 GLOW_H）
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, RH, d), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(ROOMS[r], y0 + RH / 2, m.position.z);
  hit.userData.room = { f, r };
  world.add(hit);
  APTS.push({ f, r, m, hit, on: 0, col: new THREE.Color(GLOW_C.off) });
}

// 人才公寓层：4 套，套内隔墙分客厅/卧室，入户墙开门，门外公共走廊
function apartments(y0) {
  ROOMS.forEach((_, r) => roomGlow(APT, r, y0));
  const back = -D / 2, wz = APT_WALL, half = RH / 2;
  box(W, 0.012, D / 2 - wz, MT.corridor, [0, y0 + 0.007, (wz + D / 2) / 2]); // 走廊地面
  for (const x of [-5.5, 0, 5.5]) box(0.08, RH, wz - back, MT.aptWall, [x, y0 + half, (back + wz) / 2]); // 分户墙
  ROOMS.forEach((cx, r) => {
    const l = cx - 2.75, rr = cx + 2.75, dx = doorX(r);
    // 入户墙 + 门洞（门宽 1 m，上方门楣）
    box(dx - 0.5 - l, RH, 0.08, MT.aptWall, [(l + dx - 0.5) / 2, y0 + half, wz]);
    box(rr - dx - 0.5, RH, 0.08, MT.aptWall, [(rr + dx + 0.5) / 2, y0 + half, wz]);
    box(1.0, RH - 2.1, 0.08, MT.aptWall, [dx, y0 + 2.1 + (RH - 2.1) / 2, wz]);
    const door = new THREE.Group(); // 开着的入户门
    door.position.set(dx - 0.5, y0, wz - 0.04);
    box(0.96, 2.08, 0.04, MT.door, [0.48, 1.04, 0], door);
    door.rotation.y = 1.2;
    world.add(door);
    APT_TAGS.push(tag(world, `公寓 ${r + 1}`, [dx, y0 + 2.35, wz + 0.1], "tag tag-apt"));
    // 套内隔墙：留出靠门一侧的通道
    box(0.06, RH, 1.8 - back, MT.part, [cx, y0 + half, (back + 1.8) / 2]);
    // 客厅：沙发 + 茶几 + 电视柜 + 餐桌 + 厨房台面
    const lx = cx - 1.4;
    box(2.0, 0.42, 0.85, MT.sofa, [lx, y0 + 0.21, back + 0.6]);
    box(2.0, 0.5, 0.2, MT.sofa, [lx, y0 + 0.6, back + 0.15]);
    box(0.9, 0.35, 0.5, MT.desk, [lx, y0 + 0.18, back + 1.9]);
    box(1.6, 0.45, 0.4, MT.desk, [lx, y0 + 0.23, back + 3.2]);
    box(1.3, 0.72, 0.05, MT.screen, [lx, y0 + 0.85, back + 3.2]);
    box(1.1, 0.04, 0.7, MT.desk, [lx, y0 + 0.74, 1.4]);
    box(0.08, 0.72, 0.5, MT.dark, [lx, y0 + 0.36, 1.4]);
    for (const zz of [0.85, 1.95]) box(0.4, 0.45, 0.4, MT.chair, [lx, y0 + 0.23, zz]);
    box(1.4, 0.9, 0.6, MT.white, [cx - 2.0, y0 + 0.45, wz - 0.4]);
    box(1.4, 0.04, 0.62, MT.dark, [cx - 2.0, y0 + 0.92, wz - 0.4]);
    // 卧室：双人床 + 床头柜 + 衣柜 + 书桌
    const bx = cx + 1.4;
    box(1.6, 0.45, 2.1, MT.bed, [bx, y0 + 0.23, back + 1.15]);
    box(1.5, 0.12, 0.5, MT.white, [bx, y0 + 0.51, back + 0.45]);
    box(1.7, 0.9, 0.1, MT.desk, [bx, y0 + 0.45, back + 0.06]);
    for (const s of [-1, 1]) box(0.45, 0.5, 0.4, MT.desk, [bx + s * 1.1, y0 + 0.25, back + 0.3]);
    box(0.6, 2.1, 1.6, MT.desk, [rr - 0.35, y0 + 1.05, -0.6]);
    desk(bx - 0.2, y0, 1.7);
  });
}

const U3 = []; // 每台内机的三维对象
const O3 = []; // 每台外机的三维对象
const BUS = []; // 每层的通讯总线
const pickables = [];

function outdoorUnit(o) {
  const y0 = o.f * H, g = new THREE.Group();
  const P = oduPos(o);
  g.position.set(P.x, P.y, P.z);
  g.rotation.y = P.roof ? 0 : Math.PI / 2; // 检修门板一面朝外（屋面一排朝 +z）
  // 顶出风模块机（参考 参考/多联机外机.png）：宽 1.1 × 深 0.75 × 高 1.37
  const UW = 1.1, UD = 0.75, fz = UD / 2;
  box(UW, 0.12, UD, MT.oduFrame, [0, 0.06, 0], g); // 底座
  for (const x of [-0.3, 0.3]) box(0.3, 0.06, 0.01, MT.slot, [x, 0.06, fz + 0.002], g); // 叉车孔
  for (const x of [-0.5, 0.5]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), MT.slot); h.position.set(x, 0.06, fz + 0.003); g.add(h); }
  const mBody = MT.oduBody.clone(), mPanel = MT.oduPanel.clone(), mCap = MT.oduCap.clone();
  const mats = [mBody, mPanel, mCap].map((m) => [m, m.color.clone()]);
  box(UW, 1.18, UD, mBody, [0, 0.71, 0], g); // 箱体
  for (const x of [-0.27, 0.27]) box(0.5, 1.08, 0.012, mPanel, [x, 0.72, fz + 0.006], g); // 两块检修门板
  box(0.03, 1.12, 0.02, mBody, [0, 0.72, fz + 0.01], g); // 中间立筋
  box(0.1, 0.035, 0.01, MT.slot, [-0.27, 0.48, fz + 0.013], g); // 拉手
  box(0.1, 0.035, 0.01, MT.slot, [0.36, 0.56, fz + 0.013], g);
  box(0.15, 0.14, 0.006, MT.oduBody, [0.4, 0.98, fz + 0.014], g); // 检修小盖
  for (const x of [-0.42, 0.4]) box(0.13, 0.08, 0.006, MT.oduBody, [x, 0.2, fz + 0.014], g); // 配管口盖
  // 两侧进风格栅：深色底 + 网格条，上方两道百叶
  for (const s of [-1, 1]) {
    const sx = s * (UW / 2 + 0.004), gz = -0.08, gw = 0.5, gh = 0.86, gy = 0.58;
    box(0.008, gh, gw, MT.oduGrilleBg, [sx, gy, gz], g);
    for (let i = 0; i <= 10; i++) box(0.012, 0.012, gw, MT.oduGrille, [sx + s * 0.004, gy - gh / 2 + (gh * i) / 10, gz], g);
    for (let i = 0; i <= 3; i++) box(0.012, gh, 0.012, MT.oduGrille, [sx + s * 0.004, gy, gz - gw / 2 + (gw * i) / 3], g);
    for (const y of [1.08, 1.2]) box(0.02, 0.07, 0.42, MT.oduPanel, [sx + s * 0.006, y, -0.12], g);
  }
  box(UW - 0.06, 0.07, UD - 0.05, mCap, [0, 1.335, 0], g); // 顶盖
  const rotors = []; // 顶出风机藏在顶盖下，运行状态看指示灯和标签
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: "#888" }));
  led.position.set(0.44, 1.2, fz + 0.016);
  g.add(led);
  world.add(g);
  g.traverse((x) => (x.userData.pick = { type: "odu", s: o.s }));
  pickables.push(g);
  const label = tag(g, `${oduName(o)} <b></b>`, [0, 1.8, 0], "tag tag-main", FAR.odu);
  return { g, rotors, led, label, spin: 0, mats };
}

for (let f = 0; f < NF; f++) {
  const y0 = f * H;
  tag(world, `${f + 1}F · ${floorName(f)}`, [-W / 2 - 0.4, y0 + 0.4, D / 2], "tag tag-floor");
  box(W + 0.4, 0.25, D, MT.slab, [0, y0 - 0.125, 0]);
  box(W + 0.4, RH, 0.2, MT.wall, [0, y0 + RH / 2, -D / 2 - 0.1]);
  box(0.2, RH, D, MT.wall, [-W / 2 - 0.1, y0 + RH / 2, 0]);
  box(0.08, RH, D, MT.glass, [W / 2 + 0.04, y0 + RH / 2, 0]);
  box(W, 0.02, D, MT.ceil, [0, y0 + RH + 0.01, 0]); // 吊顶，半透明
  if (f === APT) apartments(y0);
  else floorRooms(f, y0);
  for (let j = 0; j < PER; j++) box(0.09, 0.13, 0.025, MT.white, [unitX(j) + 0.6, y0 + 1.45, -D / 2 + 0.02]); // 线控器

  const [oA, oB] = [S.odu[f * 2], S.odu[f * 2 + 1]];
  if (!onRoof(oA)) {
    // 外机平台 + 栏杆（两台外机并排 + 配电柜）
    const PW = 2.6, PD = 4.8;
    box(PW, 0.15, PD, MT.slab, [OX, y0 - 0.075, 0]);
    for (const y of [0.5, 1.0]) {
      box(0.04, 0.04, PD, MT.rail, [OX + PW / 2 - 0.02, y0 + y, 0]);
      for (const z of [PD / 2 - 0.02, -PD / 2 + 0.02]) box(PW, 0.04, 0.04, MT.rail, [OX, y0 + y, z]);
    }
    for (const z of [-PD / 2 + 0.02, -0.8, 0.8, PD / 2 - 0.02]) box(0.04, 1.0, 0.04, MT.rail, [OX + PW / 2 - 0.02, y0 + 0.5, z]);
    for (const z of [-PD / 2 + 0.02, PD / 2 - 0.02]) box(0.04, 1.0, 0.04, MT.rail, [OX, y0 + 0.5, z]);
    // 平台外机门板朝 +x、背面在 x = OX - 0.375：电源线从柜背绕到外机背后再接入
    powerCab(`${f + 1}F 配电柜`, OX, y0, 1.85, [oA, oB], {
      rotY: CAB_ROT,
      route: (P, i, h) => [[OX - 0.25 + i * 0.12, h, 1.64], [OX - 0.25 + i * 0.12, h, 1.5], [OX - 0.5 - i * 0.07, h, 1.5], [OX - 0.5 - i * 0.07, h, P.z], [OX - 0.375, h, P.z]],
    });
  }
  O3[oA.s] = outdoorUnit(oA);
  O3[oB.s] = outdoorUnit(oB);

  // 通讯总线：控制柜 A03FG → 本层 A 外机 → B 外机（同一条总线串接）
  // 屋面外机：总线沿后墙一直上到屋面，再沿屋面走到外机列
  const cx0 = -W / 2 + 0.65 + f * 0.1, bz = -D / 2 + 0.14, PA = oduPos(oA), PB = oduPos(oB), xb = PA.x + 0.12;
  const hb = PA.roof ? PA.y + 0.35 : y0 + RH - 0.45;
  const cv = pipe([[cx0, 2.0, bz], [cx0, hb, bz], [xb, hb, bz], [xb, hb, PA.z - 0.1], [xb, PA.y + 1.37, PA.z - 0.1]], 0.016, MT.comm, 0.2);
  const hl = PA.y + (PA.roof ? 1.5 : 1.68); // 屋面跨线压在冷媒管高度档（≥1.66）以下
  pipe([[PA.x + 0.25, PA.y + 1.37, PA.z + 0.1], [PA.x + 0.25, hl, PA.z + 0.1], [PB.x + 0.25, hl, PB.z + 0.1], [PB.x + 0.25, PB.y + 1.37, PB.z + 0.1]], 0.016, MT.comm, 0.08);
  BUS.push(flow(cv, "#8fd6ff", 0.7, 0.07));
}

// 屋面：楼板 + 女儿墙 + 3F/4F 外机的配电柜
box(W + 0.4, 0.25, D, MT.slab, [0, RY - 0.125, 0]);
for (const [w, d, x, z] of [[W + 0.4, 0.12, 0, -D / 2 + 0.06], [W + 0.4, 0.12, 0, D / 2 - 0.06], [0.12, D, -W / 2 - 0.14, 0], [0.12, D, W / 2 + 0.14, 0]]) box(w, 0.6, d, MT.wall, [x, RY + 0.3, z]);
tag(world, "屋面 · 3F / 4F 外机", [-W / 2 - 0.4, RY + 0.5, D / 2], "tag tag-floor");
{
  // 外机排西端，前沿与外机门板对齐；电源线从柜背出，沿外机背后走到各台
  const cx = RX - 4.5 - 1.1, cz = ROOF_UZ + 0.15;
  powerCab("屋面配电柜", cx, RY, cz, [5, 4, 7, 6].map((s) => S.odu[s]), {
    rotY: CAB_ROT,
    route: (P, i, h) => { const zc = cz - 0.75 - i * 0.07; return [[cx - 0.25 + i * 0.12, h, cz - 0.21], [cx - 0.25 + i * 0.12, h, zc], [P.x + 0.3, h, zc], [P.x + 0.3, h, P.z - 0.38]]; },
  });
}

// 冷媒管：每套系统一根总管（圆角转弯）+ 三通分支到每台内机
function sysPipes(o) {
  const sy = SYS[o.k], yp = ceil(o.f) - 0.14, P = oduPos(o);
  const us = S.units.filter((u) => u.s === o.s);
  const xs = us.map((u) => unitX(u.j)), xFar = Math.min(...xs);
  const endZ = CZ - 0.45;
  // 平台外机：直接从顶部下到本层吊顶
  // 屋面外机：出外机顶 → 升到本台高度档 → 退到后沿 → 沿后沿向东到楼角 → 沿楼角竖直下到本层吊顶
  const R = ROOF[o.s];
  const x0 = P.roof ? W / 2 + 0.45 + 0.2 * R.k : OX - 0.12, jog = P.roof ? 0 : sy.jog, xr = x0 - jog;
  const z = P.roof ? ROOF_RZ : P.z, hr = P.roof ? P.y + 1.75 + 0.18 * R.k : 0;
  const head = P.roof
    ? [[P.x - 0.12, P.y + 1.37, P.z], [P.x - 0.12, hr, P.z], [P.x - 0.12, hr, z], [x0, hr, z], [x0, yp, z]]
    : [[x0, P.y + 1.37, z], [x0, yp, z]];
  const trunk = [...head, ...(jog ? [[xr, yp, z]] : []), [xr, yp, sy.lane], [xFar, yp, sy.lane]];
  const LQ = [0.09, -0.09, 0.09]; // 液管整体平移，和气管并行
  const off = (p) => p.map(([x, y, z]) => [x + LQ[0], y + LQ[1], z + LQ[2]]);
  pipe(trunk, 0.035, MT.gas);
  pipe(off(trunk), 0.022, MT.liq);
  return us.map((u) => {
    const cx = unitX(u.j), tee = [cx, yp, sy.lane], end = [cx, yp, endZ];
    pipe([tee, end], 0.035, MT.gas);
    pipe(off([tee, end]), 0.022, MT.liq);
    fitting(tee, 0.055, MT.gas); // 分歧管
    fitting(off([tee])[0], 0.036, MT.liq);
    // 光点路线：外机 → 总管 → 分支 → 内机
    const route = [...trunk.slice(0, -1), tee, end];
    return { i: u.i, gas: bend(route, 0.25), liq: bend(off(route), 0.25) };
  });
}

// 天花机
const routes = S.odu.flatMap(sysPipes);
for (const u of S.units) {
  const g = new THREE.Group();
  g.position.set(unitX(u.j), ceil(u.f) - 0.14, CZ);
  // 每台内机独立材质：机身和面板按空调状态整体换色（纯色，不做渐变）
  const body = MT.unit.clone(), face = MT.white.clone();
  box(0.84, 0.24, 0.84, body, [0, 0.02, 0], g);
  box(0.96, 0.04, 0.96, face, [0, -0.12, 0], g);
  box(0.46, 0.012, 0.46, MT.grille, [0, -0.142, 0], g);
  for (const [x, z, v] of [[0.36, 0, 1], [-0.36, 0, 1], [0, 0.36, 0], [0, -0.36, 0]]) box(v ? 0.07 : 0.56, 0.012, v ? 0.56 : 0.07, MT.slot, [x, -0.142, z], g);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshStandardMaterial({ color: "#888" }));
  led.position.set(0.4, -0.15, 0.4);
  g.add(led);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.08, 0.34, 1.08)), new THREE.LineBasicMaterial({ color: "#ef8a26" }));
  frame.position.y = -0.02;
  frame.visible = false;
  g.add(frame);
  world.add(g);
  g.traverse((o) => (o.userData.pick = { type: "unit", i: u.i }));
  pickables.push(g);
  const label = tag(g, `${u.no} <b></b>`, [0, -0.85, 0.2], "tag", FAR.unit);
  LOD.at(-1).always = () => S.sel === u.i; // 选中的内机标签始终显示

  // 出风粒子：四面出风
  const N = 44, geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const air = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.1, transparent: true, opacity: 0.85, depthWrite: false }));
  air.position.copy(g.position);
  air.frustumCulled = false;
  world.add(air);
  const parts = Array.from({ length: N }, (_, k) => ({ t: k / N, side: k % 4, lat: rnd() - 0.5 }));
  const rt = routes.find((x) => x.i === u.i);
  U3.push({ g, led, frame, label, air, parts, body, face, gas: flow(rt.gas, "#ffd2a6"), liq: flow(rt.liq, "#bcdcff") });
}

// 控制柜 + A03FG 网关
const cab = new THREE.Group();
cab.position.set(-W / 2 + 0.9, 1.5, -D / 2 + 0.28);
box(0.9, 1.0, 0.32, MT.cab, [0, 0, 0], cab);
box(0.8, 0.9, 0.01, MT.white, [0, 0, 0.165], cab);
box(0.6, 0.03, 0.04, MT.dark, [0, 0.12, 0.18], cab); // 导轨
const door = new THREE.Group();
door.position.set(0.45, 0, 0.16);
box(0.9, 1.0, 0.03, MT.cab, [-0.45, 0, 0], door).geometry.translate(0, 0, 0.015);
door.rotation.y = -1.9;
cab.add(door);
world.add(cab);
tag(cab, `控制柜 · <b>A03FG</b> → 1F～4F 外机总线`, [0, -0.75, 0.3], "tag tag-cabinet", FAR.cab);
{
  // 公共产品库的 A03FG 造型（毫米，底面 y = 0、正面朝 +z），放大展示在柜内安装板上
  const m = PRODUCTS.find((p) => p.id === "A03FG").build();
  m.scale.setScalar(0.0038);
  m.position.set(0, -0.2, 0.17);
  cab.add(m);
}
tag(world, `☁ 飞奕云平台 <b>在线</b>`, [-W / 2 + 0.9, RY + 3.2, -D / 2 + 0.2], "tag tag-main", FAR.cloud);
pipe([[-W / 2 + 0.9, 2.0, -D / 2 + 0.14], [-W / 2 + 0.9, RY + 2.8, -D / 2 + 0.14]], 0.012, MT.comm);

// 住户：沿 3F 走廊走，依次进每套公寓停留一会儿再出来
const person = (() => {
  const g = new THREE.Group();
  const limb = (w, h, d, m, [x, y]) => { const p = new THREE.Group(); p.position.set(x, y, 0); box(w, h, d, m, [0, -h / 2, 0], p); g.add(p); return p; };
  box(0.38, 0.58, 0.22, MT.shirt, [0, 1.16, 0], g);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), MT.skin);
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);
  const legs = [limb(0.14, 0.86, 0.16, MT.pants, [-0.1, 0.87]), limb(0.14, 0.86, 0.16, MT.pants, [0.1, 0.87])];
  const arms = [limb(0.09, 0.58, 0.11, MT.shirt, [-0.25, 1.43]), limb(0.09, 0.58, 0.11, MT.shirt, [0.25, 1.43])];
  world.add(g);
  tag(g, "住户", [0, 2.0, 0], "tag tag-dim", FAR.unit);
  const y0 = APT * H, cz = (APT_WALL + D / 2) / 2;
  const path = [[-W / 2 + 1, cz, 0]];
  ROOMS.forEach((_, r) => path.push([doorX(r), cz, 0], [doorX(r), APT_WALL - 1.8, 3], [doorX(r), cz, 0]));
  path.push([W / 2 - 1, cz, 0]);
  let seg = 0, wait = 0, phase = 0, dir = 1;
  const [sx, sz] = path[0];
  g.position.set(sx, y0, sz);
  return {
    update(dt) {
      if (wait > 0) { wait -= dt; legs.forEach((l) => (l.rotation.x *= 0.85)); arms.forEach((a) => (a.rotation.x *= 0.85)); return; }
      const nxt = seg + dir;
      if (nxt < 0 || nxt >= path.length) { dir = -dir; return; } // 走到头折返
      const [tx, tz, pause] = path[nxt], dx = tx - g.position.x, dz = tz - g.position.z, dist = Math.hypot(dx, dz), sp = 1.2 * dt;
      if (dist <= sp) { g.position.set(tx, y0, tz); seg = nxt; wait = pause; return; }
      g.position.x += (dx / dist) * sp;
      g.position.z += (dz / dist) * sp;
      const yaw = Math.atan2(dx, dz); // 模型正面朝 +z
      g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 8);
      phase += dt * 7;
      const s = Math.sin(phase) * 0.55;
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms[0].rotation.x = -s * 0.8; arms[1].rotation.x = s * 0.8;
    },
  };
})();

// ---------- 镜头 ----------
let anim = null;
function fly(target, pos) {
  anim = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
}
function focusUnit(i) {
  const p = U3[i].g.position.clone();
  fly(p.clone().add(new THREE.Vector3(0, -1.2, 0)), p.clone().add(new THREE.Vector3(5, 1.4, 9.5)));
}
function focusOdu(s) {
  const p = O3[s].g.position.clone().add(new THREE.Vector3(0, 0.8, 0));
  fly(p, p.clone().add(new THREE.Vector3(5, 1.6, 5)));
}
function focusFloor(f) {
  const t = new THREE.Vector3(1.5, f * H + 1.6, 0);
  fly(t, t.clone().add(new THREE.Vector3(15, 9, 22)));
}
$("[data-reset]").addEventListener("click", () => fly(HOME.target.clone(), HOME.pos.clone()));
$("[data-labels]")?.addEventListener("click", (e) => {
  const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(on));
  e.currentTarget.textContent = `标注：${on ? "开" : "关"}`;
  css.domElement.style.display = on ? "" : "none";
});

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null, hover = null; // { f, r }
function setNdc(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
renderer.domElement.addEventListener("pointermove", (e) => {
  if (e.buttons) return; // 拖拽旋转时不改高亮
  setNdc(e);
  const hit = ray.intersectObjects(APTS.map((a) => a.hit), false)[0];
  hover = hit ? hit.object.userData.room : null;
  renderer.domElement.style.cursor = hover ? "pointer" : "";
  // 悬停提示：这套公寓两台内机的状态
  const tb = $("[data-tipbox]");
  if (!hover) { tb.hidden = true; return; }
  const us = S.units.filter((u) => u.f === hover.f && u.r === hover.r);
  tb.textContent = `${hover.f + 1}F · ${roomName(hover.f, hover.r)} · ${GLOW_N[roomState(hover.f, hover.r)]}　` + us.map((u) => `${u.no} ${u.on ? `${MODES[u.mode]} ${u.set} ℃` : "关"}`).join("　");
  tb.hidden = false;
  tb.style.left = `${e.clientX + 14}px`;
  tb.style.top = `${e.clientY + 14}px`;
});
renderer.domElement.addEventListener("pointerleave", () => { hover = null; $("[data-tipbox]").hidden = true; });
renderer.domElement.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  setNdc(e);
  const hit = ray.intersectObjects(pickables, true)[0];
  const p = hit?.object.userData.pick;
  if (!p) {
    // 点在房间里：选中这间房的第一台内机
    if (!hover) return;
    S.floor = hover.f;
    S.sel = S.units.find((u) => u.f === hover.f && u.j === hover.r * 2).i;
    S.ctlView = "unit";
    focusUnit(S.sel);
    setSide("vp", true);
    render();
    return;
  }
  if (p.type === "unit") { S.sel = p.i; S.floor = S.units[p.i].f; focusUnit(p.i); }
  else { const o = S.odu[p.s]; S.floor = o.f; S.sel = S.units.find((u) => u.s === p.s).i; focusOdu(p.s); }
  setSide("vp", true); // 点设备时自动展开控制面板
  render();
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  css.setSize(w, h);
  camera.aspect = w / h;
  // 按展开的侧栏让位：左看板 356 px、右面板 376 px，画面中心移到两者之间
  const cl = document.body.classList, lw = cl.contains("dash-open") && w > 1280 ? 356 : 0, rw = cl.contains("vp-open") ? 376 : 0;
  if (w > 900 && !thumb) camera.setViewOffset(w, h, (rw - lw) / 2, cl.contains("panel-open") ? 70 : 20, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

// ---------- 每帧 ----------
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ledColor = { run: "#22c06b", conflict: "#f0a020", fault: "#e0372b", off: "#888888" };
let blink = 0;
const FAULT_C = new THREE.Color("#FE6264"), SEEN_C = new THREE.Color("#FFA4C9");
const pulse = () => 0.5 + 0.5 * Math.sin(blink * 7); // 约 1.1 次/秒
const _uc = new THREE.Color(), _white = new THREE.Color("#ffffff");
function frame(dt) {
  blink += dt;
  person.update(dt);
  FX.update(dt);
  for (const a of APTS) {
    a.on += ((hover && a.f === hover.f && a.r === hover.r ? 1 : 0) - a.on) * Math.min(1, dt * 10); // 淡入淡出
    // 故障房间：不用悬停，渐变一直亮并闪烁
    a.m.material.uniforms.uOn.value = ["fault", "seen"].includes(roomState(a.f, a.r)) ? Math.max(a.on, 0.25 + 0.75 * pulse()) : a.on;
    a.col.set(GLOW_C[roomState(a.f, a.r)]);
    a.m.material.uniforms.uColor.value.lerp(a.col, Math.min(1, dt * 8)); // 状态切换时颜色平滑过渡
  }
  S.units.forEach((u, i) => {
    const o = U3[i], run = u.st === "run";
    const c = u.st === "fault" && blink % 1 > 0.5 ? "#550000" : ledColor[u.st];
    o.led.material.color.set(c);
    o.led.material.emissive.set(u.st === "off" ? "#000" : c);
    o.frame.visible = S.sel === i && !thumb;
    // 机身颜色：制热淡红、制冷/除湿淡蓝、送风淡绿、关闭淡灰、冲突或故障淡黄；面板取同色的更浅一档
    _uc.set(GLOW_C[u.st === "run" ? u.mode : u.st === "off" ? "off" : u.st === "fault" ? (faultSeen(u) ? "seen" : "fault") : "alert"]);
    if (u.st === "fault") _uc.lerp(_white, 0.65 * pulse()); // 故障：红白交替闪烁
    o.body.color.lerp(_uc, Math.min(1, dt * 6));
    o.face.color.lerp(_uc.lerp(_white, 0.45), Math.min(1, dt * 6));
    o.air.visible = run;
    if (run) {
      o.air.material.color.set(AIR[u.mode]);
      const sp = u.fan === "auto" ? 0.5 + u.demand * 0.5 : FANK[u.fan];
      const a = o.air.geometry.attributes.position;
      o.parts.forEach((p, k) => {
        p.t += dt * sp * 0.7;
        if (p.t > 1) { p.t -= 1; p.lat = rnd() - 0.5; }
        const [dx, dz] = DIRS[p.side], sw = u.swing ? Math.sin(blink * 1.5 + p.side) * 0.25 : 0;
        const along = 0.45 + p.t * 1.3, drop = 0.15 + p.t * p.t * (u.mode === "heat" ? 2.2 : 1.6) * (1 + sw);
        a.setXYZ(k, dx * along + dz * p.lat * 0.9, -drop, dz * along + dx * p.lat * 0.9);
      });
      a.needsUpdate = true;
    }
    const pump = run && u.mode !== "fan";
    o.gas.pts.visible = o.liq.pts.visible = pump;
    if (pump) {
      const sp = 0.4 + S.odu[u.s].freq / 50, heat = u.mode === "heat";
      // 制冷：液管去内机、气管回外机；制热反过来
      o.gas.update(dt, sp, !heat);
      o.liq.update(dt, sp, heat);
    }
  });
  S.odu.forEach((o, s) => {
    const t = O3[s];
    t.spin += ((o.freq > 1 ? 4 + o.freq / 8 : 0) - t.spin) * Math.min(1, dt * 2);
    t.rotors.forEach((r) => (r.rotation.z -= t.spin * dt));
    const c = o.fault ? (blink % 1 > 0.5 ? "#550000" : "#e0372b") : o.freq > 1 ? "#22c06b" : "#888888";
    // 外机故障：机身整体在原色和 #FE6264 之间闪烁
    const fk = o.fault ? 0.25 + 0.75 * pulse() : 0;
    t.mats.forEach(([m, base]) => m.color.copy(base).lerp(o.fseen ? SEEN_C : FAULT_C, fk));
    t.led.material.color.set(c);
    t.led.material.emissive.set(c === "#888888" ? "#000" : c);
  });
  BUS.forEach((b, f) => {
    b.pts.visible = !(S.odu[f * 2].fault && S.odu[f * 2 + 1].fault);
    b.update(dt, 1.2, false);
  });
  if (anim) {
    anim.t = Math.min(1, anim.t + dt / 0.9);
    const e = 1 - Math.pow(1 - anim.t, 3);
    camera.position.lerpVectors(anim.p0, anim.p1, e);
    controls.target.lerpVectors(anim.t0, anim.t1, e);
    if (anim.t === 1) anim = null;
  }
}

// ---------- 面板 ----------
const stText = (u) => (u.st === "fault" ? `${faultOf(u)?.by ?? "外机"}故障 ${faultOf(u)?.code ?? ""}` : { off: "关机", run: MODES[u.mode], conflict: "模式冲突" }[u.st]);
function liveValues() {
  const L = { clock: hhmm(S.clock), outdoorT: `${S.outdoorT} ℃` };
  L.date = `${DAY0.getFullYear()}年${DAY0.getMonth() + 1}月${DAY0.getDate()}日 星期${WEEK[DAY0.getDay()]} ${L.clock}`;
  L.run = `${S.units.filter((u) => u.st === "run").length}`;
  L.kw = S.odu.reduce((a, o) => a + o.kw, 0).toFixed(1);
  L.avg = (S.units.reduce((a, u) => a + u.temp, 0) / S.units.length).toFixed(1);
  S.units.forEach((u, i) => { L[`u${i}.temp`] = u.temp.toFixed(1); L[`u${i}.st`] = stText(u); });
  S.odu.forEach((o, s) => {
    L[`o${s}.freq`] = `${Math.round(o.freq)}`;
    L[`o${s}.kw`] = o.kw.toFixed(2);
    L[`o${s}.n`] = `${S.units.filter((u) => u.s === s && u.st === "run").length}/4`;
    L[`o${s}.p`] = o.fault ? "—" : o.mode === "heat" ? "2.6 / 0.7" : o.freq > 1 ? "2.8 / 0.9" : "1.6 / 1.6";
  });
  S.shops.forEach((sh, i) => { L[`sh${i}.kw`] = sh.kw.toFixed(1); L[`sh${i}.kwh`] = sh.today.toFixed(1); });
  return L;
}
const dyn = $("[data-dyn]");
function live() {
  const L = liveValues();
  document.querySelectorAll("[data-k]").forEach((el) => { const v = L[el.dataset.k]; if (v !== undefined && el.textContent !== v) el.textContent = v; });
  S.units.forEach((u, i) => {
    const el = U3[i].label.element;
    el.querySelector("b").textContent = u.on ? `${L[`u${i}.temp`]}℃ ${u.st === "run" ? MODES[u.mode] : stText(u)}` : "关";
    el.className = `tag${u.st === "off" ? " tag-off" : u.st === "conflict" ? " tag-conflict" : u.st === "fault" ? " tag-alarm" : ""}`;
  });
  S.odu.forEach((o, s) => {
    const el = O3[s].label.element;
    el.querySelector("b").textContent = o.fault ? `故障 ${o.fcode}` : o.freq > 1 ? `${MODES[o.mode]} ${Math.round(o.freq)} Hz` : "待机";
    el.className = `tag ${o.fault ? "tag-alarm" : "tag-main"}`;
  });
  S.shops.forEach((sh, k) => (SHOP3[k].element.querySelector("b").textContent = `${sh.today.toFixed(0)} kWh`));
  // 配电柜：所带外机的总功率；有外机故障时红灯亮、标签报警
  for (const c of CABS) {
    const kw = c.odus.reduce((a, o) => a + o.kw, 0), bad = c.odus.some((o) => o.fault);
    c.label.element.querySelector("b").textContent = `${kw.toFixed(1)} kW`;
    c.label.element.classList.toggle("tag-alarm", bad);
    c.leds[2].material.emissive.set(bad ? "#e0372b" : "#000");
  }
  APT_TAGS.forEach((t, r) => {
    const st = aptState(r);
    t.element.innerHTML = `公寓 ${r + 1} · <b style="color:${APT_TXT[st]}">${GLOW_N[st]}</b>`;
  });
  const wx = $("[data-wx]");
  if (wx.dataset.w !== S.weather) { wx.dataset.w = S.weather; wx.innerHTML = `${WX_ICON[S.weather]}<span>${WEATHER[S.weather].name}</span>`; }
}
// 天气图标（顶部日期栏、右侧天气按钮共用）
const WX_ICON = {
  sunny: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#eda100"/><g stroke="#eda100" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>',
  cloudy: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="3.5" fill="#eda100"/><path d="M7 19h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 19z" fill="#b9c3cf"/></svg>',
  rain: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 15h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 15z" fill="#9aa8b8"/><g stroke="#2a78d6" stroke-width="2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g></svg>',
  snow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 15h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 15z" fill="#b9c3cf"/><g fill="#6da7ec"><circle cx="8" cy="19" r="1.3"/><circle cx="12" cy="21" r="1.3"/><circle cx="16" cy="19" r="1.3"/></g></svg>',
};
// 天气联动：按建议工况调整所有开机内机（关机的不动），受节能限温约束
function applyWxPlan(reason) {
  const p = wxPlan(S.weather, S.outdoorT);
  S.lastPlan = p.mode + p.set;
  const on = S.units.filter((u) => u.on);
  on.forEach((u) => { u.mode = p.mode; u.set = p.set; limitSet(u); });
  log(`天气联动${reason ? `（${reason}）` : ""}：${p.why}，调整 ${on.length} 台`);
}

const k = (key, L) => `<b data-k="${key}">${L[key]}</b>`;
const pressed = (b) => `aria-pressed="${b}"`;
function unitCard(x, L) {
  return `
    <div class="uc" role="button" tabindex="0" data-act="sel" data-i="${x.i}" data-s="${x.st}" ${pressed(S.sel === x.i)}>
      <span class="uc-top"><span class="uc-no">${x.no}</span><span class="uc-name">${x.name}</span></span>
      <span class="uc-temp">${k(`u${x.i}.temp`, L)} ℃ <span class="pill" data-s="${x.st === "run" ? (x.mode === "heat" ? "heat" : "cool") : x.st}" data-k="u${x.i}.st">${L[`u${x.i}.st`]}</span></span>
      <span class="uc-set">设定 ${x.set} ℃ · 风速 ${FANS[x.fan]}</span>
      <button class="pwr" data-act="power" data-i="${x.i}" ${pressed(x.on)} aria-label="${x.no} 开关">⏻</button>
    </div>`;
}
// ---------- 单台内机：状态控制 / 锁定控制 / 详细信息（参考 参考/5.png） ----------
// 状态控制和锁定控制都先改草稿，点「生效」才下发；切换到别的内机时草稿作废
const IC = {
  cool: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l1-3.5-3.4-1M20 13.5l-1 3.5 3.4 1M4 13.5l1 3.5-3.4 1M20 10.5l-1-3.5 3.4-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  heat: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g>',
  fan: '<circle cx="12" cy="12" r="1.9" fill="currentColor"/><path d="M12 10.1c-.6-3.6.6-6.6 3.2-7.1 2.3-.4 3.4 2.1 1.6 3.7-1.2 1.1-2.7 2.2-4.8 3.4zM13.7 13c3.4 1.3 5.4 3.8 4.5 6.3-.8 2.2-3.5 1.9-4-.5-.4-1.6-.6-3.5-.5-5.8zM10.3 13c-2.8 2.3-6 2.8-7.7.8-1.5-1.8.1-4 2.4-3.3 1.6.5 3.3 1.3 5.3 2.5z" fill="currentColor"/>',
  dry: '<path d="M12 2.8C9 7 6 10.4 6 14a6 6 0 0 0 12 0c0-3.6-3-7-6-11.2z" fill="currentColor"/>',
  auto: '<path d="M12 3 4.5 21h3.2l1.6-4.2h5.4l1.6 4.2h3.2L12 3zm-1.7 11.1L12 9.6l1.7 4.5h-3.4z" fill="currentColor"/>',
};
const icon = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${IC[k]}</svg>`;
const MODE_TILES = [["cool", "制冷"], ["heat", "制热"], ["fan", "送风"], ["dry", "除湿"], ["auto", "自动"]];
const FAN_TILES = [["high", "高风", 20], ["mid", "中风", 17], ["low", "低风", 14], ["auto", "自动", 17]];
const LOCK_MODES = [["cool", "制冷"], ["heat", "制热"], ["fan", "送风"], ["dry", "除湿"]];
const newLock = () => ({ hiOn: false, hi: 30, loOn: false, lo: 16, modes: [], noStart: false, noStop: false });
S.units.forEach((u) => (u.lk = newLock()));
function draftOf(u) {
  if (S.draft?.i !== u.i) S.draft = { i: u.i, on: u.on, set: u.set, mode: u.mode, fan: u.fan, swing: u.swing };
  return S.draft;
}
function ldraftOf(u) {
  if (S.ldraft?.i !== u.i) S.ldraft = { i: u.i, ...structuredClone(u.lk) };
  return S.ldraft;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sDirty = (u, d) => !same([d.on, d.set, d.mode, d.fan, d.swing], [u.on, u.set, u.mode, u.fan, u.swing]);
const lDirty = (u, d) => !same({ ...d, i: undefined }, { ...u.lk, i: undefined });
const chk = (act, on, label, extra = "") => `<button class="ck" data-act="${act}" ${extra} aria-pressed="${on}"><i></i>${label}</button>`;
const hexId = (u) => `fa00${(25500000 + u.i * 7919).toString(16).padStart(8, "0")}0${u.f + 1}${String(u.s).padStart(2, "0")}${String(u.j + 1).padStart(2, "0")}0000d${(1700 + u.i * 13).toString(16)}`;
const viewBtn = (to, text) => `<button class="swbtn" data-act="ctl-view" data-v="${to}">${text}</button>`;
// part = "status" 时只返回状态控制卡片（放在面板顶部），否则返回锁定控制 + 详细信息
function unitDetail(u, L, part) {
  const d = draftOf(u), ld = ldraftOf(u), o = S.odu[u.s];
  const fl = ["一层", "二层", "三层", "四层"][u.f];
  const lockRow = (key, label) => `
    <div class="lk-row"><span class="lk-l">${label}</span>${chk(`l-${key}On`, ld[`${key}On`], "锁定")}
      <span class="sl ${ld[`${key}On`] ? "" : "sl-off"}"><button class="sq" data-act="l-${key}" data-v="-1" aria-label="减">−</button><input type="range" min="16" max="32" step="1" value="${ld[key]}" data-lset="${key}" style="--p:${((ld[key] - 16) / 16) * 100}%"><button class="sq" data-act="l-${key}" data-v="1" aria-label="加">+</button></span>
      <b class="lk-v"><span data-lv="${key}">${ld[key]}</span><small>℃</small></b></div>`;
  const status = `
  <section class="cc cc-main">
    <header class="cc-h"><h3>状态控制<small>${u.no} ${u.name}</small></h3>${viewBtn("batch", "全楼批量")}<button class="pbtn ${sDirty(u, d) ? "pbtn-dirty" : ""}" data-act="d-apply">生效</button></header>
    <div class="onoff">
      <button class="oo oo-off" data-act="d-power" data-v="0" aria-pressed="${!d.on}"><b>Off</b><span>关机</span></button>
      <button class="oo oo-on" data-act="d-power" data-v="1" aria-pressed="${d.on}"><b>On</b><span>开机</span></button>
    </div>
    <div class="tset">
      <span class="sl"><button class="sq" data-act="d-set" data-v="-1" aria-label="降低温度">−</button><input type="range" min="16" max="30" step="1" value="${d.set}" data-dset style="--p:${((d.set - 16) / 14) * 100}%"><button class="sq" data-act="d-set" data-v="1" aria-label="升高温度">+</button></span>
      <b class="big"><span data-dv>${d.set}</span><small>℃</small></b>
    </div>
    <div class="tiles5">${MODE_TILES.map(([v, n]) => `<button class="tile tile-${v}" data-act="d-mode" data-v="${v}" aria-pressed="${d.mode === v}">${icon(v)}<span>${n}</span></button>`).join("")}</div>
    <div class="tiles4">${FAN_TILES.map(([v, n, s]) => `<button class="tile tile-speed" data-act="d-fan" data-v="${v}" aria-pressed="${d.fan === v}">${v === "auto" ? icon("auto", 18) : icon("fan", s)}<span>${n}</span></button>`).join("")}</div>
    <div class="cc-foot">${chk("d-swing", d.swing, "扫风")}<span class="cc-hint">室温 ${k(`u${u.i}.temp`, L)} ℃${sDirty(u, d) ? ' · <b class="dirty">有未生效的修改</b>' : ""}</span></div>
    ${u.st === "conflict" ? `<p class="note note-warn">模式冲突：${oduName(o)}正在${MODES[sysMode(u.s)]}，同一套系统不能同时制冷和制热，这台先待机。改成同模式或送风即可运行。</p>` : ""}
    ${u.st === "fault" ? `<p class="note note-alarm">${u.fault ? `本机报 ${u.fault.code} ${u.fault.info}，已停机${u.fault.seen ? "，已查看待处理" : "，平台已推送报警"}。` : `${oduName(o)}报 ${o.fcode} ${o.finfo}，这套系统停机${o.fseen ? "，已查看待处理" : "，平台已推送报警"}。`}<span class="fixacts">${faultSeen(u) ? "" : `<button class="laterbtn" data-act="flater" data-i="${u.i}">稍后处理</button>`}<button class="fixbtn" data-act="${u.fault ? "ufix" : "fault"}" data-i="${u.i}" data-s="${o.s}">已处理</button></span></p>` : ""}
  </section>`;
  if (part === "status") return status;
  return `
  <section class="cc">
    <header class="cc-h"><h3>锁定控制<small>作用于现场遥控器 / 线控器</small></h3><button class="gbtn" data-act="l-unlock">一键解锁</button><button class="pbtn ${lDirty(u, ld) ? "pbtn-dirty" : ""}" data-act="l-apply">生效</button></header>
    ${lockRow("hi", "温度上限")}${lockRow("lo", "温度下限")}
    <div class="lk-row"><span class="lk-l">模式锁定</span><span class="lk-ms">${LOCK_MODES.map(([v, n]) => chk("l-mode", ld.modes.includes(v), n, `data-v="${v}"`)).join("")}</span></div>
    <div class="lk-row"><span class="lk-l">开关锁定</span><button class="gbtn" data-act="l-noStart" aria-pressed="${ld.noStart}">禁止启动</button><button class="gbtn" data-act="l-noStop" aria-pressed="${ld.noStop}">禁止关机</button></div>
    <div class="lk-sim"><span>模拟现场操作</span><button class="gbtn" data-act="rm-set">遥控器调 18 ℃</button><button class="gbtn" data-act="rm-mode">遥控器切制热</button><button class="gbtn" data-act="rm-power">遥控器${u.on ? "关机" : "开机"}</button></div>
  </section>
  <section class="cc">
    <header class="cc-h"><h3>详细信息</h3></header>
    <div class="dt-box"><div><span>空调名称</span><b>${u.no} · ${u.name}</b></div><div><span>空调位置</span><b>多联机大厦 · ${fl} · ${u.name.split(" · ")[0]}</b></div></div>
    <dl class="dt-grid">
      <div><dt>空调品牌</dt><dd>模拟器</dd></div><div><dt>空调地址</dt><dd>${u.f + 1}-${u.s}-${u.j + 1}-0</dd></div>
      <div><dt>空调容量</dt><dd>2.8 kW（天花机）</dd></div><div><dt>故障代码</dt><dd class="${faultOf(u) ? "fcode" : ""}">${faultOf(u)?.code ?? "--"}</dd></div>
      <div><dt>所属系统</dt><dd>${oduName(o)}${onRoof(o) ? "（屋面）" : ""}</dd></div><div><dt>网关</dt><dd>A03FG · X${u.f + 1}Y${u.f + 1}</dd></div>
    </dl>
    <div class="dt-id"><span>主机编号</span><code>${hexId(u)}</code><button class="lnk" data-act="copy-id" data-v="${hexId(u)}">复制</button></div>
  </section>`;
}
// 现场操作校验：全楼锁遥控器 > 单台锁定 > 节能限温
function remoteOp(u, kind) {
  const lk = u.lk;
  if (S.lock) return log(`${u.no} 现场遥控器操作被拒绝：全楼遥控器已锁定`, "warn");
  if (kind === "power") {
    if (u.on && lk.noStop) return log(`${u.no} 现场遥控器关机 → 已禁止关机，拒绝`, "warn");
    if (!u.on && lk.noStart) return log(`${u.no} 现场遥控器开机 → 已禁止启动，拒绝`, "warn");
    powerOn(u, !u.on);
    return log(`${u.no} 现场遥控器${u.on ? "开机" : "关机"}`);
  }
  if (kind === "mode") {
    if (lk.modes.length && !lk.modes.includes("heat")) return log(`${u.no} 现场遥控器切制热 → 模式锁定为${lk.modes.map((m) => MODES[m]).join("/")}，拒绝`, "warn");
    u.mode = "heat";
    limitSet(u);
    return log(`${u.no} 现场遥控器切到制热`);
  }
  let v = 18, why = "";
  if (lk.loOn && v < lk.lo) { v = lk.lo; why = `锁定下限 ${lk.lo} ℃`; }
  if (lk.hiOn && v > lk.hi) { v = lk.hi; why = `锁定上限 ${lk.hi} ℃`; }
  u.set = v;
  if (limitSet(u) && S.limit) why = `节能限温 ${u.set} ℃`;
  log(`${u.no} 现场遥控器调 18 ℃${why ? ` → ${why}，实际 ${u.set} ℃` : ""}`, why ? "warn" : "info");
}
// 拖动滑块时只改草稿和数字，松手再整体重画（重画会打断拖动）
document.addEventListener("input", (e) => {
  const t = e.target, u = S.units[S.sel];
  if (t.matches("[data-dset]")) { draftOf(u).set = +t.value; $("[data-dv]").textContent = t.value; t.style.setProperty("--p", `${((t.value - 16) / 14) * 100}%`); }
  if (t.matches("[data-lset]")) { ldraftOf(u)[t.dataset.lset] = +t.value; $(`[data-lv="${t.dataset.lset}"]`).textContent = t.value; t.style.setProperty("--p", `${((t.value - 16) / 16) * 100}%`); }
});
document.addEventListener("change", (e) => { if (e.target.matches("[data-dset],[data-lset]")) render(); });
function render() {
  step(0);
  const L = liveValues();
  const f = S.floor, u = S.units[S.sel];
  const alarmF = (ff) => S.odu.some((o) => o.f === ff && o.fault) || S.units.some((x) => x.f === ff && (x.st === "conflict" || x.st === "fault"));
  const group = (o) => `
  <div class="odu" ${o.fault ? "data-fault" : ""}>
    <div class="odu-h">${oduName(o)}<small>${onRoof(o) ? "屋面 · " : ""}${SYS[o.k].side}${S.units.filter((x) => x.s === o.s).map((x) => x.no).join("、")}</small><span class="pill" data-s="${o.fault ? "fault" : o.mode ?? "off"}">${o.fault ? `故障 ${o.fcode}` : o.mode ? `${MODES[o.mode]}运行` : "待机"}</span></div>
    <dl>
      <div><dt>压缩机</dt><dd>${k(`o${o.s}.freq`, L)} Hz</dd></div>
      <div><dt>功率</dt><dd>${k(`o${o.s}.kw`, L)} kW</dd></div>
      <div><dt>运行内机</dt><dd>${k(`o${o.s}.n`, L)}</dd></div>
      <div><dt>高/低压</dt><dd>${k(`o${o.s}.p`, L)}</dd></div>
    </dl>
    <div class="vp-row"><button class="gbtn gbtn-warn" data-act="fault" data-s="${o.s}" ${pressed(o.fault)}>${o.fault ? "已处理" : "模拟外机故障"}</button></div>
  </div>
  <div class="units">${S.units.filter((x) => x.s === o.s).map((x) => unitCard(x, L)).join("")}</div>
  ${u.s === o.s ? unitDetail(u, L) : ""}`;
  const tabs = `<nav class="ftabs">${[0, 1, 2, 3].map((ff) => `<button data-act="floor" data-f="${ff}" aria-selected="${ff === f}" ${alarmF(ff) ? "data-alarm" : ""}>${ff + 1}F</button>`).join("")}</nav>`;
  const batchCard = () => `
  <section class="cc">
    <header class="cc-h"><h3>全楼批量控制<small>${S.lock ? "遥控器已锁定" : ""}${S.lock && S.limit ? " · " : ""}${S.limit ? "限温 26/20 ℃" : ""}</small></h3>${viewBtn("unit", "单台控制")}<button class="pbtn" data-act="g-apply">下发</button></header>
    <p class="cc-sub">${f + 1}F · ${floorName(f)} · 2 套系统 · 8 台内机</p>
    <div class="onoff onoff-sm">
      <button class="oo oo-off" data-act="floor-off" data-f="${f}"><b>Off</b><span>整层关机</span></button>
      <button class="oo oo-on" data-act="floor-on" data-f="${f}"><b>On</b><span>整层开机</span></button>
    </div>
    <div class="tset">
      <span class="sl"><button class="sq" data-act="g-set" data-v="-1" aria-label="降低温度">−</button><span class="sl-bar" style="--p:${((S.gSet - 16) / 14) * 100}%"></span><button class="sq" data-act="g-set" data-v="1" aria-label="升高温度">+</button></span>
      <b class="big big-sm">${S.gSet}<small>℃</small></b>
    </div>
    <div class="tiles4">${Object.entries(MODES).map(([v, n]) => `<button class="tile tile-${v}" data-act="g-mode" data-v="${v}" aria-pressed="${S.gMode === v}">${icon(v, 20)}<span>${n}</span></button>`).join("")}</div>
    ${tabs}
    <div class="cc-foot">${chk("lock", S.lock, "锁遥控器")}${chk("limit", S.limit, "节能限温")}</div>
  </section>`;
  dyn.innerHTML = `
  <dl class="vp-stats">
    <div><dt>在线</dt><dd>${S.units.length}/${S.units.length}</dd></div>
    <div><dt>运行台数</dt><dd>${k("run", L)}</dd></div>
    <div><dt>总功率 kW</dt><dd>${k("kw", L)}</dd></div>
    <div><dt>平均室温</dt><dd>${k("avg", L)}</dd></div>
  </dl>
  ${S.ctlView === "batch" ? batchCard() : unitDetail(u, L, "status")}
  <section class="cc">
    <header class="cc-h"><h3>天气联动<small>${S.wxLink ? "已开启 · 天气变化自动调整" : "未开启"}</small></h3><button class="pbtn ${S.wxLink ? "" : "pbtn-ghost"}" data-act="wx-link" ${pressed(S.wxLink)}>${S.wxLink ? "联动中" : "开启联动"}</button></header>
    <div class="tiles4">${Object.entries(WEATHER).map(([v, w]) => `<button class="tile tile-wx" data-act="wx" data-v="${v}" aria-pressed="${S.weather === v}">${WX_ICON[v].replace(/width="18" height="18"/, 'width="22" height="22"')}<span>${w.name} ${w.t} ℃</span></button>`).join("")}</div>
    <p class="note">建议工况：${wxPlan(S.weather, S.outdoorT).why}</p>
  </section>
  ${S.ctlView === "batch" ? "" : tabs}
  ${f === SHOP ? `<section><h3>商铺用电<small>今日 · 照明设备 + 空调分摊</small></h3><table class="ft"><thead><tr><th>商铺</th><th>实时 kW</th><th>今日 kWh</th></tr></thead><tbody>${S.shops.map((sh, i) => `<tr><td>${sh.name}</td><td>${k(`sh${i}.kw`, L)}</td><td>${k(`sh${i}.kwh`, L)}</td></tr>`).join("")}</tbody></table></section>` : ""}
  ${S.odu.filter((o) => o.f === f).map(group).join("")}
  <section class="cc">
    <header class="cc-h"><h3>运行记录</h3></header>
    <ol class="log">${S.log.map((e) => `<li data-l="${e.l}"><time>${hhmm(e.t)}</time><span>${e.text}</span></li>`).join("") || `<li><span style="color:var(--muted)">暂无</span></li>`}</ol>
  </section>`;
  renderBottom();
  live();
}

function pushFault(info, code) {
  S.faults.unshift({ t: S.clock, info, code });
  S.faults.length = Math.min(S.faults.length, 6);
}
function oduFault(o, [code, info]) {
  Object.assign(o, { fault: true, fseen: false, fcode: code, finfo: info });
  log(`${oduName(o)}故障 ${code} ${info}，系统停机`, "alarm");
  pushFault(`${oduName(o)} ${info}`, code);
  toast({ kind: "odu", s: o.s }, `${o.f + 1}F · ${onRoof(o) ? "屋面" : "外机平台"}`, `${oduName(o)}故障`, `${code} ${info}，整套系统停机`);
}
// 故障模式：每次随机出一处故障；kind 指定外机 / 内机，不指定就随机（外机约三成）
function nextFault(kind = rnd() < 0.3 ? "odu" : "unit") {
  const okO = S.odu.filter((o) => !o.fault);
  if (kind === "odu" && okO.length) return oduFault(pick(okO), pick(ODU_FAULTS));
  const okU = S.units.filter((x) => !x.fault && !S.odu[x.s].fault); // 避开已故障外机下的内机
  if (!okU.length) return;
  const x = pick(okU), [code, info] = pick(IDU_FAULTS);
  x.fault = { code, info, seen: false };
  log(`${x.no} ${x.name} 内机故障 ${code} ${info}`, "alarm");
  pushFault(`${x.no} ${info}`, code);
  toast({ kind: "unit", i: x.i }, `${x.f + 1}F · ${x.name}`, `${x.no} 内机故障`, `${code} ${info}`);
}
// ---------- 故障消息弹窗（右侧滑入） ----------
const toastBox = document.createElement("div");
toastBox.className = "toasts";
document.body.append(toastBox);
const TOASTS = [];
function toast(ref, where, title, text) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<i aria-hidden="true">!</i><div class="toast-b"><b>${title}</b><span>${where}</span><span>${text}</span><small>${hhmm(S.clock)} · 点击定位</small>
    <div class="toast-acts"><button type="button" class="toast-later">稍后处理</button><button type="button" class="toast-done">已处理</button></div></div><button type="button" class="toast-x" aria-label="关闭">×</button>`;
  toastBox.prepend(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in"))); // 先落位再触发过渡
  const t = { ref, el };
  TOASTS.push(t);
  const on = (sel, fn) => el.querySelector(sel).addEventListener("click", (e) => { e.stopPropagation(); fn(); });
  on(".toast-x", () => dropToast(t));
  on(".toast-later", () => handleFault(ref, "later"));
  on(".toast-done", () => handleFault(ref, "done"));
  el.addEventListener("click", () => locateFault(ref));
}
function dropToast(t) {
  if (!TOASTS.includes(t)) return;
  TOASTS.splice(TOASTS.indexOf(t), 1);
  // 退场：先滑出，再把占位高度收起，下面的消息顺势上移
  t.el.style.height = `${t.el.offsetHeight}px`;
  t.el.classList.add("out");
  setTimeout(() => t.el.classList.add("gone"), 260);
  setTimeout(() => t.el.remove(), 560);
}
const sameRef = (a, b) => a.kind === b.kind && (a.kind === "odu" ? a.s === b.s : a.i === b.i);
const dropToastsOf = (ref) => TOASTS.filter((t) => sameRef(t.ref, ref)).forEach(dropToast);
// 点消息正文：镜头飞过去、打开控制面板定位到这台（不改故障状态）
function locateFault(ref) {
  if (ref.kind === "odu") {
    const o = S.odu[ref.s];
    S.floor = o.f;
    S.sel = S.units.find((u) => u.s === o.s).i;
    focusOdu(o.s);
  } else {
    const u = S.units[ref.i];
    S.floor = u.f;
    S.sel = u.i;
    focusUnit(u.i);
  }
  S.ctlView = "unit";
  setSide("vp", true);
  render();
}
// 稍后处理：故障色 #FE6264 → #FFA4C9；已处理：清除故障，恢复正常颜色
function handleFault(ref, how) {
  if (ref.kind === "odu") {
    const o = S.odu[ref.s];
    if (o.fault && how === "later") { o.fseen = true; log(`${oduName(o)}故障 ${o.fcode} 稍后处理`, "warn"); }
    if (o.fault && how === "done") { o.fault = false; log(`${oduName(o)}故障已处理，系统恢复`); }
  } else {
    const u = S.units[ref.i];
    if (u.fault && how === "later") { u.fault.seen = true; log(`${u.no} 内机故障 ${u.fault.code} 稍后处理`, "warn"); }
    if (u.fault && how === "done") { u.fault = null; log(`${u.no} 内机故障已处理，恢复正常`); }
  }
  dropToastsOf(ref);
  render();
}
function powerOn(u, on) {
  if (u.on === on) return;
  u.on = on;
  if (on) u.onAt = ++S.seq;
}
function act(a, d) {
  const u = S.units[d.i ?? S.sel];
  if (!/^(d-|l-|ctl-)/.test(a)) S.draft = S.ldraft = null; // 其他操作可能改了这台内机，草稿作废
  switch (a) {
    case "ctl-view": S.ctlView = d.v; break;
    case "sel": S.sel = +d.i; S.ctlView = "unit"; focusUnit(S.sel); break;
    case "floor": S.floor = +d.f; S.sel = S.floor * PER; focusFloor(S.floor); break;
    case "power": powerOn(u, !u.on); log(`${u.no} ${u.on ? "开机" : "关机"}（平台）`); break;
    case "mode": u.mode = d.v; limitSet(u); log(`${u.no} 模式 → ${MODES[u.mode]}`); break;
    case "set": u.set += +d.v; if (limitSet(u) && S.limit) log(`${u.no} 已到限温边界 ${u.set} ℃`, "warn"); break;
    case "fan": u.fan = d.v; break;
    case "swing": u.swing = d.v === "1"; break;
    case "remote": remoteOp(u, "set"); break;
    case "rm-set": remoteOp(u, "set"); break;
    case "rm-mode": remoteOp(u, "mode"); break;
    case "rm-power": remoteOp(u, "power"); break;
    // 状态控制草稿
    case "d-power": draftOf(u).on = d.v === "1"; break;
    case "d-set": { const dr = draftOf(u); dr.set = clamp(dr.set + +d.v, 16, 30); break; }
    case "d-mode": draftOf(u).mode = d.v; break;
    case "d-fan": draftOf(u).fan = d.v; break;
    case "d-swing": draftOf(u).swing = !draftOf(u).swing; break;
    case "d-apply": {
      const dr = draftOf(u);
      if (!sDirty(u, dr)) break;
      // 「自动」按室温和设定温度选择制冷或制热
      const mode = dr.mode === "auto" ? (u.temp >= dr.set ? "cool" : "heat") : dr.mode;
      powerOn(u, dr.on);
      Object.assign(u, { set: dr.set, mode, fan: dr.fan, swing: dr.swing });
      const lim = limitSet(u);
      log(`${u.no} 生效：${u.on ? `开机 · ${dr.mode === "auto" ? `自动→${MODES[mode]}` : MODES[mode]} ${u.set} ℃ · ${FANS[u.fan]}风` : "关机"}${lim && S.limit ? "（受节能限温约束）" : ""}`);
      S.draft = null;
      break;
    }
    // 锁定控制草稿
    case "l-hiOn": case "l-loOn": { const ld = ldraftOf(u), key = a.slice(2); ld[key] = !ld[key]; break; }
    case "l-hi": case "l-lo": {
      const ld = ldraftOf(u), key = a.slice(2);
      ld[key] = clamp(ld[key] + +d.v, 16, 32);
      if (ld.lo > ld.hi) key === "hi" ? (ld.lo = ld.hi) : (ld.hi = ld.lo); // 下限不超过上限
      break;
    }
    case "l-mode": { const ld = ldraftOf(u); ld.modes = ld.modes.includes(d.v) ? ld.modes.filter((m) => m !== d.v) : [...ld.modes, d.v]; break; }
    case "l-noStart": case "l-noStop": { const ld = ldraftOf(u), key = a.slice(2); ld[key] = !ld[key]; break; }
    case "l-apply": {
      const ld = ldraftOf(u);
      if (!lDirty(u, ld)) break;
      if (ld.lo > ld.hi) [ld.lo, ld.hi] = [ld.hi, ld.lo];
      const { i, ...lk } = ld;
      u.lk = lk;
      const parts = [lk.hiOn && `上限 ${lk.hi} ℃`, lk.loOn && `下限 ${lk.lo} ℃`, lk.modes.length && `模式 ${lk.modes.map((m) => MODES[m]).join("/")}`, lk.noStart && "禁止启动", lk.noStop && "禁止关机"].filter(Boolean);
      log(`${u.no} 锁定生效：${parts.join("，") || "无锁定"}`);
      S.ldraft = null;
      break;
    }
    case "l-unlock": u.lk = newLock(); S.ldraft = null; log(`${u.no} 一键解锁`); break;
    case "copy-id":
      navigator.clipboard?.writeText(d.v).catch(() => {});
      log(`已复制 ${u.no} 主机编号`);
      break;
    case "all-on": S.units.forEach((x) => powerOn(x, true)); log("全楼开机"); break;
    case "all-off": S.units.forEach((x) => powerOn(x, false)); log("全楼关机"); break;
    case "floor-on": S.units.filter((x) => x.f === +d.f).forEach((x) => powerOn(x, true)); log(`${+d.f + 1}F 整层开机`); break;
    case "floor-off": S.units.filter((x) => x.f === +d.f).forEach((x) => powerOn(x, false)); log(`${+d.f + 1}F 整层关机`); break;
    case "g-mode": S.gMode = d.v; break;
    case "g-set": S.gSet = clamp(S.gSet + +d.v, 16, 30); break;
    case "g-apply":
      S.units.forEach((x) => { x.mode = S.gMode; x.set = S.gSet; limitSet(x); });
      log(`全楼下发：${MODES[S.gMode]} ${S.gSet} ℃${S.limit ? "（受限温约束）" : ""}`);
      break;
    case "lock": S.lock = !S.lock; log(S.lock ? "全楼遥控器锁定" : "遥控器解锁"); break;
    case "limit": S.limit = !S.limit; if (S.limit) S.units.forEach(limitSet); log(S.limit ? "开启节能限温：制冷 ≥ 26 ℃，制热 ≤ 20 ℃" : "关闭节能限温"); break;
    case "fault": {
      const o = S.odu[+d.s];
      if (o.fault) { o.fault = false; dropToastsOf({ kind: "odu", s: o.s }); log(`${oduName(o)}故障已处理，系统恢复`); break; }
      oduFault(o, ["E4", "高压保护"]);
      break;
    }
    case "ufix": { const x = S.units[+d.i]; x.fault = null; dropToastsOf({ kind: "unit", i: x.i }); log(`${x.no} 内机故障已处理，恢复正常`); break; }
    case "fault-random": nextFault(); break;
    case "flater": { const x = S.units[+d.i]; handleFault(x.fault ? { kind: "unit", i: x.i } : { kind: "odu", s: x.s }, "later"); return; }
    case "fault-clear":
      S.odu.forEach((o) => (o.fault = false));
      S.units.forEach((x) => (x.fault = null));
      [...TOASTS].forEach(dropToast);
      log("已处理全部故障");
      break;
    case "focus-cab": {
      const p = cab.position.clone();
      fly(p, p.clone().add(new THREE.Vector3(3, 1.2, 6)));
      return;
    }
    case "wx":
      S.weather = d.v;
      S.outdoorT = WEATHER[d.v].t;
      slider.value = S.outdoorT;
      applyWeather();
      log(`天气变为${WEATHER[d.v].name}，室外 ${S.outdoorT} ℃`);
      if (S.wxLink) applyWxPlan();
      break;
    case "wx-link":
      S.wxLink = !S.wxLink;
      if (S.wxLink) applyWxPlan("开启");
      else log("关闭天气联动");
      break;
    case "strategy": S.strategy = +d.v; setPanel(true); break; // 点方案时展开说明
    case "sched-on":
      S.clock = 8 * 60 + 30;
      S.units.forEach((x) => { powerOn(x, true); x.mode = S.outdoorT < 16 ? "heat" : "cool"; x.set = x.mode === "heat" ? 20 : 26; });
      log(`定时任务：上班前全楼开机（${S.outdoorT < 16 ? "制热 20" : "制冷 26"} ℃）`);
      break;
    case "sched-off":
      S.clock = 18 * 60 + 30;
      S.units.forEach((x) => powerOn(x, false));
      log("定时任务：下班全楼关机");
      break;
  }
  render();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b) { e.stopPropagation(); act(b.dataset.act, b.dataset); }
});
const slider = $("[data-outdoor]");
slider.value = S.outdoorT;
slider.addEventListener("input", () => {
  S.outdoorT = +slider.value;
  // 联动开启时，只有建议工况变了才下发，避免拖动滑块时反复刷日志
  if (S.wxLink) { const p = wxPlan(S.weather, S.outdoorT); if (p.mode + p.set !== S.lastPlan) applyWxPlan("室外温度变化"); }
  render();
});

// ---------- 底部方案栏 ----------
const STRATEGIES = [
  { name: "集中监控 + 远程控制", rule: "A03FG 的 X1Y1～X4Y4 各接一层的通讯总线，每层 2 台外机串在同一条总线上，共 8 套多联机、32 台内机；开关、模式、温度、风速、频率、故障都上云，能单台、整层或全楼控制" },
  { name: "定时启停", rule: "按上下班时间自动开关机，下班忘关的空调统一关掉；上班前按室外温度自动选择制冷或制热", acts: [["sched-on", "模拟 08:30 上班开机"], ["sched-off", "模拟 18:30 下班关机"]] },
  { name: "节能限温 + 锁遥控器", rule: "平台限定制冷不低于 26 ℃、制热不高于 20 ℃；锁定遥控器后现场改不了，避免温度被调得过低", acts: [["limit", "节能限温"], ["lock", "锁遥控器"]] },
  { name: "故障告警", rule: "内外机故障实时上报：外机故障整套系统停机，内机故障只停这一台；故障设备和所在房间以 #FE6264 持续闪烁，并推送到最近故障列表", acts: [["fault-random", "随机一处故障"], ["fault-clear", "处理全部故障"]] },
  { name: "天气联动", rule: "平台接入天气数据：晴天高温提前降温、雨天转除湿、20～26 ℃ 转送风、下雪或低于 14 ℃ 转制热；在右侧面板切换天气看效果", acts: [["wx-link", "天气联动"]] },
];
const ACT_ON = { limit: () => S.limit, lock: () => S.lock, "wx-link": () => S.wxLink };
function renderBottom() {
  const s = STRATEGIES[S.strategy];
  $("[data-modes]").innerHTML = STRATEGIES.map((x, i) => `<button class="mode" data-act="strategy" data-v="${i}" aria-selected="${i === S.strategy}"><span>0${i + 1}</span>${x.name}</button>`).join("");
  $("[data-inputs]").innerHTML = `<span class="rule">${s.rule}</span>${(s.acts ?? []).map(([a, n]) => `<button class="act" data-act="${a}" ${ACT_ON[a] ? pressed(ACT_ON[a]()) : ""}>${n}</button>`).join("")}`;
  $("[data-kit]").innerHTML = `<button type="button" class="pcard" data-act="focus-cab" title="A03FG"><img src="../../thumbs/A03FG.png" alt=""><span>A03FG</span><a href="../../products/?id=A03FG" aria-label="A03FG 产品详情">↗</a></button><span>多联机网关 · 4 路总线接入不同品牌多联机 · 4G / LAN 上云</span>`;
  $("[data-legend]").innerHTML = [["#ef8a26", "冷媒气管"], ["#2f7fe0", "冷媒液管"], ["#1f1f23", "通讯线"], ["#b03a2e", "电源线"], [AIR.cool, "制冷送风"], [AIR.heat, "制热送风"]]
    .map(([c, n]) => `<i class="sw" style="background:${c}"></i>${n}`).join("");
}
// 面板默认全部收起：左看板、右控制面板、底部方案栏，各自用按钮展开
const SIDE_NAME = { dash: "数据看板", vp: "控制面板" };
function setSide(k, open) {
  document.body.classList.toggle(`${k}-open`, open);
  const b = $(`[data-side="${k}"]`);
  b.setAttribute("aria-expanded", String(open));
  b.querySelector("span").textContent = `${open ? "收起" : "展开"}${SIDE_NAME[k]}`;
  resize();
}
for (const k of ["dash", "vp"]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `side-tab side-${k}`;
  b.dataset.side = k;
  b.innerHTML = `<i aria-hidden="true">${k === "dash" ? "‹" : "›"}</i><span></span>`;
  b.addEventListener("click", () => setSide(k, !document.body.classList.contains(`${k}-open`)));
  document.body.append(b);
  setSide(k, false);
}
function setPanel(open) {
  const p = $("[data-panel]"), b = $("[data-fold]");
  p.toggleAttribute("data-folded", !open);
  document.body.classList.toggle("panel-open", open);
  b.textContent = open ? "收起" : "展开";
  b.setAttribute("aria-expanded", String(open));
  resize();
}
$("[data-fold]").addEventListener("click", () => setPanel($("[data-panel]").hasAttribute("data-folded")));
setPanel(false);

// ---------- 左侧数据看板（白色大屏风格） ----------
// 配色：分类色前四位（已过 validate_palette，青/黄对比度不足 3:1，均配可见数值标签）
const C = { blue: "#2a78d6", orange: "#eb6834", aqua: "#1baf7a", yellow: "#eda100", track: "#e6ebf2", grid: "#e1e0d9", axis: "#c3c2b7", crit: "#d03b3b", warn: "#fab219", good: "#0ca30c" };
const MODE_C = { cool: C.blue, heat: C.orange, dry: C.aqua, fan: C.yellow };
const WEEK = "日一二三四五六";
const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
const f1 = (v) => (v == null ? "—" : v.toFixed(1));
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
function arcD(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
// 270° 仪表，量程 16～32 ℃
function gauge(v, label, color) {
  const a0 = Math.PI * 0.75, sw = Math.PI * 1.5, fr = v == null ? 0 : clamp((v - 16) / 16, 0.002, 1);
  return `<svg class="gauge" viewBox="0 0 120 112" role="img" aria-label="${label} ${f1(v)} ℃">
    <path d="${arcD(60, 58, 46, a0, a0 + sw)}" stroke="${C.track}" stroke-width="9" fill="none" stroke-linecap="round"/>
    ${v == null ? "" : `<path d="${arcD(60, 58, 46, a0, a0 + sw * fr)}" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"/>`}
    <text x="60" y="62" text-anchor="middle" class="g-v">${f1(v)}<tspan class="g-u" dx="2">℃</tspan></text>
    <text x="60" y="82" text-anchor="middle" class="g-l">${label}</text>
    <text x="24" y="108" text-anchor="middle" class="g-t">16</text><text x="96" y="108" text-anchor="middle" class="g-t">32</text></svg>`;
}
// 运行环：各模式运行台数占全部内机的比例，段间留 2px 缝
function donut(parts, total) {
  const r = 40, c = 2 * Math.PI * r, n = parts.reduce((a, p) => a + p.n, 0);
  let off = 0;
  const segs = parts.filter((p) => p.n).map((p) => {
    const len = (c * p.n) / total;
    const s = `<circle cx="55" cy="55" r="${r}" fill="none" stroke="${p.c}" stroke-width="12" stroke-dasharray="${Math.max(0.5, len - 2).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 55 55)" data-tip="${p.name}：${p.n} 台"/>`;
    off += len;
    return s;
  }).join("");
  return `<svg class="donut" viewBox="0 0 110 110" role="img" aria-label="运行 ${n} / ${total} 台">
    <circle cx="55" cy="55" r="${r}" fill="none" stroke="${C.track}" stroke-width="12"/>${segs}
    <text x="55" y="56" text-anchor="middle" class="d-v">${n}</text><text x="55" y="73" text-anchor="middle" class="d-l">运行 / ${total}</text></svg>`;
}
const ICON = {
  all: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  run: '<path d="M8 5v14l11-7z"/>',
  off: '<path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  warn: '<path d="M12 3 2 20h20zM11 9h2v6h-2zm0 7.5h2v2h-2z"/>',
  fault: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 5h2v7h-2zm0 9h2v2h-2z"/>',
};
const tile = (k, label, v, cls) => `<div class="tl ${cls}"><i><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[k]}</svg></i><span>${label}</span><b>${v}</b></div>`;
function spark(vals) {
  if (vals.length < 2) return "";
  const W = 120, H = 34, mx = Math.max(1, ...vals) * 1.15;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - (v / mx) * H]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${W} ${H}L0 ${H}Z" fill="${C.blue}" opacity=".12"/><path d="${d}" fill="none" stroke="${C.blue}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function bars(days) {
  const W = 300, H = 128, l = 34, r = 6, t = 10, b = 20, mx = Math.ceil(Math.max(...days.map((d) => d.kwh)) / 50) * 50 || 50;
  const iw = (W - l - r) / days.length, bw = Math.min(22, iw * 0.55), y = (v) => t + (H - t - b) * (1 - v / mx), base = H - b;
  const grid = [0, mx / 2, mx].map((v) => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? C.grid : C.axis}" stroke-width="1"/><text x="${l - 6}" y="${y(v) + 3.5}" text-anchor="end" class="ax">${v}</text>`).join("");
  const rects = days.map((d, i) => {
    const x = l + iw * i + (iw - bw) / 2, yt = y(d.kwh), rr = Math.min(4, base - yt);
    const lab = d.today ? "今天" : md(d.d);
    return `<path d="M${x} ${base}V${yt + rr}Q${x} ${yt} ${x + rr} ${yt}H${x + bw - rr}Q${x + bw} ${yt} ${x + bw} ${yt + rr}V${base}Z" fill="${C.blue}" opacity="${d.today ? 1 : 0.78}"/>
      <rect x="${l + iw * i}" y="${t}" width="${iw}" height="${base - t}" fill="transparent" data-tip="${lab}：${d.kwh.toFixed(1)} kWh"/>
      <text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle" class="ax">${lab}</text>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="近 7 天能耗">${grid}${rects}</svg>`;
}
const LN = { W: 300, H: 150, l: 30, r: 40, t: 10, b: 20, lo: 18, hi: 34 };
const lnX = (k) => LN.l + ((LN.W - LN.l - LN.r) * k) / 143;
const lnY = (v) => LN.t + (LN.H - LN.t - LN.b) * (1 - (clamp(v, LN.lo, LN.hi) - LN.lo) / (LN.hi - LN.lo));
function lineChart(hist, hk) {
  const { W, H, l, r, t, b } = LN;
  const series = [["set", "平均设定", C.aqua], ["room", "平均室内", C.blue]];
  // 末端数值标签：两条线里数值高的标在点上方，低的标在点下方，避免重叠
  const lastOf = (key) => { for (let k = hist.length - 1; k >= 0; k--) if (hist[k]?.[key] != null) return hist[k][key]; return null; };
  const hiKey = (lastOf("set") ?? -1) > (lastOf("room") ?? -1) ? "set" : "room";
  const grid = [18, 22, 26, 30, 34].map((v) => `<line x1="${l}" x2="${W - r}" y1="${lnY(v)}" y2="${lnY(v)}" stroke="${v === 18 ? C.axis : C.grid}"/><text x="${l - 6}" y="${lnY(v) + 3.5}" text-anchor="end" class="ax">${v}</text>`).join("")
    + [0, 6, 12, 18, 24].map((h) => `<text x="${lnX(Math.min(143, h * 6))}" y="${H - 5}" text-anchor="middle" class="ax">${String(h).padStart(2, "0")}:00</text>`).join("");
  const paths = series.map(([key, name, c]) => {
    let d = "", pen = false, last = null;
    hist.forEach((p, k) => {
      const v = p?.[key];
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${lnX(k).toFixed(1)} ${lnY(v).toFixed(1)}`;
      pen = true; last = [k, v];
    });
    const end = last ? `<circle cx="${lnX(last[0])}" cy="${lnY(last[1])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${lnX(last[0]) + 7}" y="${lnY(last[1]) + (key === hiKey ? -6 : 13)}" class="dl">${f1(last[1])}</text>` : "";
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>${end}`;
  }).join("");
  const hp = hk != null && hist[hk];
  const cross = hp ? `<line x1="${lnX(hk)}" x2="${lnX(hk)}" y1="${t}" y2="${H - b}" stroke="${C.axis}"/>` + series.map(([key, , c]) => (hp[key] == null ? "" : `<circle cx="${lnX(hk)}" cy="${lnY(hp[key])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>`)).join("") : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="今天平均设定温度与平均室内温度">${grid}${paths}${cross}<rect x="${l}" y="${t}" width="${W - l - r}" height="${H - t - b}" fill="transparent" data-line/></svg>`;
}

// 商铺用电：横向条形，一个量纲用单一蓝色，数值直接标在条尾
function shopBars() {
  const W = 300, rowH = 26, l = 92, r = 64, mx = Math.max(...S.shops.map((s) => s.today)) || 1;
  const rows = S.shops.map((sh, i) => {
    const y = i * rowH + 4, w = Math.max(3, ((W - l - r) * sh.today) / mx);
    return `<text x="${l - 8}" y="${y + 13}" text-anchor="end" class="ax ax-l">${sh.name.split(" · ")[1]}</text>
      <path d="M${l} ${y + 4}H${l + w - 4}Q${l + w} ${y + 4} ${l + w} ${y + 8}V${y + 14}Q${l + w} ${y + 18} ${l + w - 4} ${y + 18}H${l}Z" fill="${C.blue}"/>
      <text x="${l + w + 6}" y="${y + 15}" class="dl">${sh.today.toFixed(1)}</text>
      <rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent" data-tip="${sh.name}：今日 ${sh.today.toFixed(1)} kWh · 实时 ${sh.kw.toFixed(1)} kW（照明设备 ${(sh.kw - S.units.filter((u) => u.f === SHOP && u.r === i).reduce((a, u) => a + u.kw, 0)).toFixed(1)} kW）"/>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${S.shops.length * rowH + 6}" role="img" aria-label="商铺今日用电">${rows}</svg>`;
}
const dashEl = $("[data-dash]"), tipEl = $("[data-tipbox]");
let hoverK = null;
function renderDash() {
  const on = S.units.filter((u) => u.on), run = S.units.filter((u) => u.st === "run");
  const avgSet = on.length ? on.reduce((a, u) => a + u.set, 0) / on.length : null;
  const avgRoom = S.units.reduce((a, u) => a + u.temp, 0) / S.units.length;
  const kw = S.odu.reduce((a, o) => a + o.kw, 0);
  const e = S.energy, now = dayAt(0);
  const month = e.days.filter((d) => d.d.getMonth() === now.getMonth()).reduce((a, d) => a + d.kwh, 0) + e.today;
  const parts = Object.entries(MODES).map(([m, name]) => ({ name, c: MODE_C[m], n: run.filter((u) => u.mode === m).length }));
  const cnt = (st) => S.units.filter((u) => u.st === st).length;
  dashEl.innerHTML = `
  <section class="dc"><h3>温度概览</h3><div class="gauges">${gauge(avgSet, "平均设定温度", C.aqua)}${gauge(avgRoom, "平均室内温度", C.blue)}</div></section>
  <section class="dc"><h3>空调状态总览<small>${S.odu.length} 套系统 · A03FG 4 路总线</small></h3>
    <div class="st-wrap">${donut(parts, S.units.length)}<ul class="lg">${parts.map((p) => `<li><i style="background:${p.c}"></i>${p.name}<b>${p.n}</b></li>`).join("")}</ul></div>
    <div class="tiles">${tile("all", "总数", S.units.length, "t-all")}${tile("off", "关机", cnt("off"), "t-off")}${tile("warn", "模式冲突", cnt("conflict"), cnt("conflict") ? "t-warn" : "t-off")}${tile("fault", "故障", cnt("fault"), cnt("fault") ? "t-crit" : "t-off")}</div></section>
  <section class="dc"><h3>能耗</h3>
    <div class="kpis"><div><span>今日累计能耗</span><b>${e.today.toFixed(0)}<small>kWh</small></b></div><div><span>本月累计能耗</span><b>${month.toFixed(0)}<small>kWh</small></b></div></div>
    <div class="kpi-rt"><div><span>空调实时负荷</span><b>${kw.toFixed(1)}<small>kW</small></b></div>${spark(e.kwHist)}</div></section>
  <section class="dc"><h3>1F 商铺用电<small>今日 · kWh</small></h3>${shopBars()}</section>
  <section class="dc"><h3>能耗趋势<small>近 7 天 · kWh</small></h3>${bars([...e.days, { d: now, kwh: e.today, today: true }])}</section>
  <section class="dc"><h3>日使用详情<small>今天 · ℃</small></h3><ul class="lg lg-row"><li><i style="background:${C.aqua}"></i>平均设定温度</li><li><i style="background:${C.blue}"></i>平均室内温度</li></ul>${lineChart(S.hist, hoverK)}</section>
  <section class="dc"><h3>最近故障</h3><table class="ft"><thead><tr><th>故障信息</th><th>故障码</th><th>发生时间</th></tr></thead><tbody>${S.faults.map((f) => `<tr><td>${f.info}</td><td><span class="fcode">${f.code}</span></td><td>${hhmm(f.t)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">暂无故障</td></tr>`}</tbody></table></section>`;
}
// 悬停提示：柱、环段用 data-tip；折线图按横坐标找最近的采样点
dashEl.addEventListener("mousemove", (ev) => {
  const t = ev.target;
  let text = t.dataset?.tip;
  if (t.hasAttribute?.("data-line")) {
    const svg = t.ownerSVGElement, rc = svg.getBoundingClientRect();
    const vx = ((ev.clientX - rc.left) / rc.width) * LN.W;
    const k = clamp(Math.round(((vx - LN.l) / (LN.W - LN.l - LN.r)) * 143), 0, 143);
    const p = S.hist[k];
    if (k !== hoverK) { hoverK = k; renderDash(); }
    text = p ? `${hhmm(k * 10)}　平均设定 ${f1(p.set)} ℃　平均室内 ${f1(p.room)} ℃` : `${hhmm(k * 10)}　暂无数据`;
  } else if (hoverK != null) { hoverK = null; renderDash(); }
  if (!text) { tipEl.hidden = true; return; }
  tipEl.textContent = text;
  tipEl.hidden = false;
  tipEl.style.left = `${ev.clientX + 14}px`;
  tipEl.style.top = `${ev.clientY + 14}px`;
});
dashEl.addEventListener("mouseleave", () => { tipEl.hidden = true; if (hoverK != null) { hoverK = null; renderDash(); } });

// 初始演示：4F-B 系统里有一台被人在现场开成制热，与外机制冷冲突
const demo = S.units.find((u) => u.f === 3 && u.j === 5);
Object.assign(demo, { on: true, mode: "heat", set: 24, onAt: ++S.seq });
for (const o of S.odu) {
  if (o.f === APT) continue;
  const sysM = o.s === demo.s ? "cool" : rnd() < 0.55 ? "cool" : "heat"; // 4F-B 固定制冷，保留 406 的模式冲突演示
  for (const r of [...new Set(S.units.filter((u) => u.s === o.s).map((u) => u.r))]) {
    const m = rnd() < 0.3 ? "fan" : sysM;
    S.units.filter((u) => u.s === o.s && u.r === r && u !== demo).forEach((u) => Object.assign(u, { mode: m, set: m === "heat" ? 22 : 26 }));
  }
}
// 3F 公寓初始状态（参考 参考/4.png）：公寓 1 制冷、公寓 2 送风、公寓 3 制热、公寓 4 关闭
[["cool", 26], ["fan", 26], ["heat", 22], null].forEach((st, r) => S.units.filter((u) => u.f === APT && u.r === r).forEach((u) => {
  u.on = !!st;
  if (st) Object.assign(u, { mode: st[0], set: st[1], onAt: ++S.seq });
}));
applyWeather();
log(`系统上线：A03FG 接入 8 套多联机，${S.units.length} 台内机在线`);
render();
renderDash();
if (!thumb) ["unit", "odu", "unit"].forEach((kind, k) => setTimeout(() => { nextFault(kind); render(); }, 8000 + k * 12000));

const clock = new THREE.Clock();
let acc = 0, lastDash = performance.now();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  step(dt);
  frame(dt);
  if (performance.now() - lastDash > 1000) { // 按真实时间每秒刷新看板
    lastDash = performance.now();
    S.energy.kwHist.push(S.odu.reduce((a, o) => a + o.kw, 0));
    if (S.energy.kwHist.length > 60) S.energy.kwHist.shift();
    renderDash();
  }
  if ((acc += dt) > 0.25) {
    acc = 0;
    live();
    // 状态变化（如故障、冲突解除）时重画对应卡片样式
    const sig = S.units.map((u) => u.st).join();
    if (sig !== render.sig) { render.sig = sig; render(); }
  }
  controls.update();
  updateLod();
  renderer.render(scene, camera);
  css.render(scene, camera);
});
