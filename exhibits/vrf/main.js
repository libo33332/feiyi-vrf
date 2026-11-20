// 场景 11：多联机控制。四层楼，每层 2 台多联机外机（A/B 两套系统）各带 4 台天花机；
// A03FG 网关经 X1Y1～X4Y4 四条总线接入，每层两台外机挂在同一条总线上
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import ctUrl from "./models/ct.glb?url"; // 11-18 用户给的互感器模型（场景自己的素材，放在本场景文件夹里）
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PRODUCTS } from "../../src/product-models.js";
import { COLORS } from "../../src/scene-kit.js";
import { buildCabinetInterior, cabinetLights } from "./kit/cabinet-interior.js";
import logoUrl from "../../src/assets/feiyi-logo.svg";
import { mountLibrary, LIB } from "./plan-library.js";
import plan1 from "./plans/v1.js";
import plan2 from "./plans/v2.js";

// 方案库第 3 条「传感器联动」（?lib=3）：场景整栋换成 01 的 B 楼（11-12 用户：「整栋 B 楼原样搬过来」），在 b01/main.js 里画；
// 这里的四层楼一概不画——跑完 b01 就停在这一行（等一个永远不来的结果，后面的代码都不执行，也不报错）
if (new URLSearchParams(location.search).get("lib") === "3") {
  await import("./b01/main.js");
  await new Promise(() => {});
}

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
    { name: "公司1 · 开放办公", kind: "open", gain: 1.2 },
    { name: "公司1 · 会议室", kind: "meeting", gain: 0.6 },
    { name: "公司2 · 会议室", kind: "meetingRound", gain: 0.6 },
    { name: "公司2 · 工作室", kind: "studio", gain: 1.0 },
  ], co: ["公司1", "公司2"] },
  { name: "人才公寓", rooms: [1, 2, 3, 4].map((n) => ({ name: `公寓 ${n}`, kind: "apt", gain: 0.3 })), co: [] },
  { name: "公司办公", rooms: [
    { name: "公司3 · 独立办公", kind: "cells", gain: 0.8 },
    { name: "公司3 · 会议室", kind: "boardroom", gain: 0.6 },
    { name: "公司4 · 培训室", kind: "training", gain: 1.4 },
    { name: "公司4 · 开放办公", kind: "open2", gain: 1.1 },
  ], co: ["公司3", "公司4"] },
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
  for (let k = 0; k < 2; k++) S.odu.push({ s: S.odu.length, f, k, fault: false, fcode: "W1", finfo: "冷凝压力偏高", freq: 0, kw: 0, mode: null });
  for (let j = 0; j < PER; j++) {
    const on = rnd() > 0.3;
    S.units.push({ i: S.units.length, f, j, r: j >> 1, s: f * 2 + (j < 4 ? 0 : 1), no: `${f + 1}0${j + 1}`, name: unitName(f, j),
      on, onAt: on ? ++S.seq : 0, mode: "cool", set: 26, fan: "auto", swing: true, temp: 27.5 + rnd() * 3, st: "off", demand: 0, kw: 0,
      gain: FLOORS[f].rooms[j >> 1].gain });
  }
}
// 商铺用电：照明设备 base + 本铺两台内机分摊的空调电量；today 为 09:00 前已用的示意值
// 分户计费：多联机只有外机一块总电表，A03FG 读出每台内机的运行和负荷，按内机实际耗电把外机电量分摊到户。
// 户：1F 每间商铺、2F / 4F 每家公司（两间房）、3F 每套公寓。电价为峰平谷示意价（元 / kWh），非真实合同价。
const TARIFF = [
  { name: "谷", price: 0.38, hours: [23, 24, 0, 1, 2, 3, 4, 5, 6] },
  { name: "峰", price: 1.18, hours: [8, 9, 10, 18, 19, 20, 21, 22] },
];
const FLAT = { name: "平", price: 0.72 };
const tariffAt = (min) => TARIFF.find((t) => t.hours.includes(Math.floor(min / 60))) ?? FLAT;
S.houses = FLOORS.flatMap((fl, f) =>
  fl.co.length
    ? fl.co.map((name, k) => ({ f, rooms: [k * 2, k * 2 + 1], name }))
    : fl.rooms.map((rm, r) => ({ f, rooms: [r], name: rm.name })),
).map((h, n) => ({ ...h, n, kw: 0, today: 0, todayCost: 0, month: 0, monthCost: 0 }));
// 本月 1 日至昨天的示意累计（按户型给一个基数，加一点差异）
S.houses.forEach((h) => {
  const base = { 0: 26, 1: 48, 2: 9, 3: 44 }[h.f] * (0.7 + rnd() * 0.6) * h.rooms.length;
  h.month = base * (new Date().getDate() - 1);
  h.monthCost = h.month * 0.78;
});
const houseOf = (u) => S.houses.find((h) => h.f === u.f && h.rooms.includes(u.r));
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
// 预警（示意）：室外温度过高 → 冷凝器散热变差 → 冷凝压力偏高。系统照常运行，平台提前提示，避免发展成高压保护停机
const ODU_FAULTS = [["W1", "冷凝压力偏高 3.6 MPa（预警值 3.4）"], ["W2", "排气温度偏高 98 ℃（预警值 95）"], ["W3", "冷凝器散热不良，压力持续上升"]];
const IDU_FAULTS = [["W4", "所属外机冷凝压力偏高，制冷效果下降"], ["W5", "出风温度偏高，室温降不下来"]];
const WARN_WHY = (t) => `室外 ${t} ℃，温度过高`;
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
  if (!u.on) return "off";
  if (u.fault || S.odu[u.s].fault) return "fault"; // 预警态：照常运行，只是标出来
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
    S.houses.forEach((h) => { h.today = 0; h.todayCost = 0; });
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
    if (u.st === "run" || u.st === "fault") {
      fans[u.s]++;
      if (u.mode !== "fan") {
        const heat = u.mode === "heat";
        const gap = heat ? u.set - u.temp : u.temp - u.set;
        u.demand = gap < -0.3 ? 0.12 : clamp(gap / 3 + 0.25, 0.2, 1) * (heat ? 1 : clamp(1 + (26 - u.set) * 0.12, 0.7, 1.8)); // 制冷设定越低负荷越大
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
    // 预警时外机仍运行，但冷凝压力高、能效下降约 15%
    const freqT = !sum[s] ? 0 : clamp(28 + (62 * sum[s]) / 2.4, 28, 90);
    const kwT = (sum[s] * 2.8) / (o.fault ? cop * 0.85 : cop) + fans[s] * 0.04;
    o.freq += (freqT - o.freq) * Math.min(1, dt * 1.5);
    o.kw += (kwT - o.kw) * Math.min(1, dt * 1.5);
    o.mode = m;
    // 外机电量按需求分摊到各台内机（风机部分平均分）
    const us = S.units.filter((u) => u.s === s);
    for (const u of us) u.kw = (sum[s] ? ((o.kw - fans[s] * 0.04) * u.demand) / sum[s] : 0) + (u.st === "run" ? 0.04 : 0);
  });
  const tf = tariffAt(S.clock);
  for (const h of S.houses) {
    h.kw = S.units.filter((u) => u.f === h.f && h.rooms.includes(u.r)).reduce((a, u) => a + u.kw, 0);
    const kwh = (h.kw * dt) / 60;
    h.today += kwh; h.month += kwh;
    h.todayCost += kwh * tf.price; h.monthCost += kwh * tf.price;
  }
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
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: thumb, stencil: true }); // stencil：电缆沟在屋面板上挖口子（11-19）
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
  oduFrame: mat("#e2e4e7", { rough: 0.5, metal: 0.2 }), oduGrille: mat("#c4c8cd", { rough: 0.5, metal: 0.3 }), oduGrilleBg: mat("#24493f", { rough: 0.7 }) /* 参考 52：换热器翅片深绿 */, blade: mat("#8a8f96", { rough: 0.5 }), rail: mat("#9ea3a8", { metal: 0.4, rough: 0.5 }),
  // 与空调无关的家具统一弱化：浅灰、半透明、不投影
  desk: mat("#dfe4ea", { opacity: 0.55 }), fleg: mat("#cfd5dc", { opacity: 0.5 }), fwhite: mat("#eef1f4", { opacity: 0.5 }), /* 家具腿、台面也弱化成浅灰半透明 */ screen: mat("#c9d0d9", { opacity: 0.55 }), chair: mat("#d7dde5", { opacity: 0.55 }), sofa: mat("#d7dde5", { opacity: 0.55 }),
  aptWall: mat("#e9edf2", { opacity: 0.28 }), door: mat("#dcd6ce", { opacity: 0.55 }), bed: mat("#dde3ea", { opacity: 0.55 }), corridor: mat("#dfe3e8"),
  skin: mat("#e8c4a0", { rough: 0.6 }), shirt: mat("#ef8a26", { rough: 0.7 }), pants: mat("#3a3f47"), cab: mat("#dcdcd8", { rough: 0.5, metal: 0.2 }),
  gas: mat("#ef8a26", { rough: 0.45 }), liq: mat("#2f7fe0", { rough: 0.45 }), comm: mat("#1f1f23"),
  pcab: mat("#d5dae0", { rough: 0.5, metal: 0.25 }), meter: new THREE.MeshStandardMaterial({ color: "#1f3b2c", emissive: "#2fd27a", emissiveIntensity: 0.6 }), pcabDoor: mat("#e4e8ed", { rough: 0.45, metal: 0.2 }), warn: mat("#eda100", { rough: 0.6 }), power: mat("#b03a2e", { rough: 0.6 }),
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
const _wp = new THREE.Vector3(), _dir = new THREE.Vector3();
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
  if (typeof m === "function") m = m(path.getLength());
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(4, Math.ceil(path.getLength() / 0.05)), r, 10), m);
  tube.castShadow = true;
  world.add(tube);
  return path;
}
// 冷媒管流动：每套系统一组 uniform（气管、液管各一个相位 + 开关），每帧推进；管子上画沿管走的亮条纹
const SYSF = [];
function flowMat(base, t, on) {
  return (len) => {
    const m = base.clone();
    Object.assign(m, { roughness: 0.38, metalness: 0.15 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uT: t, uOn: on, uLen: { value: len } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vAlong;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvAlong = uv.x;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vAlong; uniform float uT, uOn, uLen;")
        .replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.75), diffuseColor.rgb, uOn);`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float phase = fract((vAlong * uLen - uT) / 0.9);
        float dash = smoothstep(0.0, 0.25, phase) * (1.0 - smoothstep(0.25, 0.42, phase));
        totalEmissiveRadiance += diffuseColor.rgb * dash * 0.55 * uOn;`);
    };
    m.customProgramCacheKey = () => "vrf-flow";
    return m;
  };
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
  sun.color.set("#ffffff");
  hemi.color.set("#ffffff");
  hemi.intensity = S.weather === "rain" ? 0.75 : 0.9;
  MT.ground.color.set(S.weather === "snow" ? "#f4f6f9" : S.weather === "rain" ? "#d5dbe2" : "#e3e8ee");
  FX.set(w.fx);
}
const TOP = (NF - 1) * H + RH;
for (const [x, z] of [[-W / 2 - 0.1, -D / 2 - 0.1], [W / 2 + 0.1, -D / 2 - 0.1], [-W / 2 - 0.1, D / 2 - 0.1], [0, -D / 2 - 0.1]]) box(0.3, RY + 0.26, 0.3, MT.wall, [x, RY / 2 - 0.13, z]);

// 配电柜：落地柜，柜门朝外（+x），门上警示牌、指示灯、散热百叶；电源线沿地面接到各台外机侧面
const CABS = [];
const CAB_ROT = 0; // 柜门朝 +z，和屋面外机正面同向
// 柜门贴纸（照搬仓库 kit/exhibit-kit.js 的 doorDecal）：铭牌 + 飞奕标识 + 有电危险
let logoImage = null;
const logoWaiting = [];
{
  const image = new Image();
  image.onload = () => ((logoImage = image), logoWaiting.splice(0).forEach((draw) => draw()));
  image.src = logoUrl;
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
    if (logoImage) g.drawImage(logoImage, 34, 225, 248, 132);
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
const blk = (parent, min, max, m) => box(max[0] - min[0], max[1] - min[1], max[2] - min[2], m, [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], parent);
function knob(parent, r, len, at, m) {
  const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), m);
  k.rotation.x = Math.PI / 2;
  k.position.set(...at);
  parent.add(k);
  return k;
}
// 网关：用产品库造型；A02SG 是 A02S/F/EG 的现名（S74G 11-09 用户要求从本场景删掉）
function gateway(id, mmScale) {
  const m = PRODUCTS.find((p) => p.id === (id === "A02SG" ? "A02S/F/EG" : id)).build();
  m.scale.setScalar(0.001 * mmScale);
  return m;
}
// A02SG 接线（参考 参考/20.png）：顶部右侧电源两孔红蓝线向上进上方线槽；底部空调 X Y、电表 A1 B1 / A2 B2、RTU A B 红蓝成对向下进下方线槽；
// 右下角 4G 天线头接黑色馈线向下。坐标取自模型（毫米，原点在底面中心、背面贴导轨），P 是网关在柜内的位置（米）。
// 每根线是一根管子，演示时用 drawRange 从端子一头慢慢长出来；平时整根显示。
const WIRE_M = {};
// o：线的去处 { up, down, z }（父组坐标，米）；不给就是配电柜第二排上下两道线槽
function a02Wires(g, P, o = {}) {
  const k = CW / 600, plateZ = -CD / 2 + 18 * k;
  const inDuct = o.z ?? plateZ + 34 * k;
  const ductUp = o.up ?? CH / 2 + (190 - 20) * k + 0.001, ductDown = o.down ?? CH / 2 + (-55 + 20) * k - 0.001; // 上方线槽下沿、下方线槽上沿
  const at = (x, y, z) => [P.x + x * 0.001, P.y + y * 0.001, P.z + z * 0.001];
  const RED = "#c8302b", BLUE = "#2457c5";
  const mk = (pts, color, r = 0.0011) => {
    const geo = new THREE.TubeGeometry(bend(pts, 0.006), 60, r, 6);
    const m = new THREE.Mesh(geo, (WIRE_M[color] ??= mat(color, { rough: 0.5 })));
    g.add(m);
    return { m, n: geo.index.count };
  };
  const out = [];
  // 电源 DC12~24V：顶部右侧两孔（x = 34.4 / 41.4，孔在 y = 115.5 的前台阶上），先往前出一点再向上
  [34.4, 41.4].forEach((x, i) => out.push({ grp: "电源", ...mk([at(x, 115.5, 8), at(x, 115.5, 15 + i * 3), at(x, 138 + i * 4, 15 + i * 3), [P.x + x * 0.001, ductUp, inDuct]], i ? BLUE : RED) }));
  // 底部端子：空调 X Y、电表 A1 B1 A2 B2、RTU A B（端子孔在 y ≈ 12，线从底面向下引出）
  const bus = [["空调", [-56.8, -49.7]], ["电表", [-36.2, -29.3, -21.9, -14.8]], ["RTU", [-0.2, 6.5]]];
  for (const [grp, xs] of bus) xs.forEach((x, i) => {
    const xx = x + (i % 2 ? 0.6 : -0.6);
    out.push({ grp, ...mk([at(x, 8, 10), at(x, -6 - i * 2, 10), at(xx, -22 - i * 2, 16), [P.x + xx * 0.001, ductDown, inDuct]], i % 2 ? BLUE : RED) });
  });
  // 4G 天线：右下角 SMA 金色接头 + 黑色馈线向下进线槽
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.011, 12), mat("#c9a33a", { rough: 0.35, metal: 0.7 }));
  ant.position.set(...at(50, -4, 22));
  g.add(ant);
  out.push({ grp: "4G 天线", cap: ant, ...mk([at(50, -9, 22), at(50, -20, 22), at(53, -34, 18), [P.x + 0.053, ductDown, inDuct]], "#1d1f22", 0.0019) });
  return out;
}
// S75G 接线（参考 参考/33.png，11-13 用户）：机身宽 102、高 152、厚 44 mm（模型毫米，原点在底面中心、背面贴导轨）；
//   底边左边一组绿色端子「电源」、中间一组绿色端子「空调」（X Y），右下角 ANT 天线口；线都从底边向下进电控仓下方线槽。
function s75Wires(g, P, o = {}) {
  // 11-13 用户（参考 参考/34.png）：线要接进 S75G 自己底下那排绿色端子，不另外画端子块、中间不留空。
  //   按模型量的位置（毫米，网关组局部）：机身下沿 y ≈ 25；绿色端子排 x -29～20、y 16～42、z 17～39（底面 y ≈ 16）；ANT 接头 x 32～43，最下面的针脚 x 36～39、y 0～14、z 27～30。
  const ductDown = o.down, inDuct = o.z;
  const at = (x, y, z) => [P.x + x * 0.001, P.y + y * 0.001, P.z + z * 0.001];
  const mk = (pts, color, r = 0.0013) => {
    const geo = new THREE.TubeGeometry(bend(pts, 0.006), 60, r, 6);
    const m = new THREE.Mesh(geo, (WIRE_M[color] ??= mat(color, { rough: 0.5 })));
    g.add(m);
    return { m, n: geo.index.count };
  };
  const out = [];
  // 从端子排里面（y 20，插进端子底面以上）往下出，再往前一点、往下进线槽
  // 11-18 用户：分户计费加一个 4G 空开，电源先接到空开、再从空开接到 S75G——空开装在 S75G 左边导轨上（原来的 2P 断路器位置，x -0.39），
  //   两根线从空开底部出线口往下、往右走，插进 S75G 底部「电源」端子（S75G 局部 x -24 / -16）
  { const K = new THREE.Vector3(-0.39, o.ky ?? 0.765, P.z); // 空开底部出线口（父组坐标；ky：空开整排挪过时传进来）
    [-0.006, 0.006].forEach((dx, i) => {
      const xs = P.x + (i ? -16 : -24) * 0.001, c = i ? "#1d1f22" : "#c8302b";
      out.push({ grp: "电源", ...mk([[K.x + dx, K.y, K.z + 0.03], [K.x + dx, K.y - 0.05 - i * 0.008, K.z + 0.03], [xs, K.y - 0.05 - i * 0.008, K.z + 0.03], [xs, P.y + 0.004, P.z + 0.028], [xs, P.y + 0.02, P.z + 0.028]], c) });
    }); }
  for (const [grp, xs, cols] of [["空调", [4, 12], ["#2457c5", "#e9e9e9"]]]) {
    xs.forEach((x, i) => {
      const c = cols[i], xx = x + (i ? 1 : -1);
      out.push({ grp, ...mk([at(x, 20, 28), at(x, 4 - i * 3, 28), at(xx, -14 - i * 3, 26), [P.x + xx * 0.001, ductDown, inDuct]], c) });
    });
  }
  // ANT：黑色馈线接在模型自带的天线针脚下端
  out.push({ grp: "4G 天线", ...mk([at(37.5, 2, 28.5), at(37.5, -10, 28.5), at(40, -24, 24), [P.x + 0.04, ductDown, inDuct]], "#1d1f22", 0.0019) });
  return out;
}
const S75_STEPS = [[["电源"], "电源：先进 4G 空开，再从空开接 S75G"], [["空调"], "空调 X Y"], [["4G 天线"], "ANT 4G 天线"]];
// A03FG 接线（参考 参考/22.png）：模块窄长（宽 29、高 130、深 102 mm），侧面朝外、正面贴牌朝 +z。
// 顶部后侧绿色电源插头（z ≈ 28～36）红蓝线向上进上方线槽；底部两组绿色端子（z 28～50、58～92）接 X1Y1～X4Y4 四路总线，红蓝成对向下进下方线槽。
function a03Wires(g, P) {
  const k = CW / 600, plateZ = -CD / 2 + 18 * k, inDuct = plateZ + 34 * k;
  const ductUp = CH / 2 + (190 - 20) * k + 0.001, ductDown = CH / 2 + (-55 + 20) * k - 0.001;
  const at = (x, y, z) => [P.x + x * 0.001, P.y + y * 0.001, P.z + z * 0.001];
  const RED = "#c8302b", BLUE = "#2457c5";
  const mk = (pts, color, r = 0.0011) => {
    const geo = new THREE.TubeGeometry(bend(pts, 0.006), 60, r, 6);
    const m = new THREE.Mesh(geo, (WIRE_M[color] ??= mat(color, { rough: 0.5 })));
    g.add(m);
    return { m, n: geo.index.count };
  };
  const out = [];
  // 电源：插头顶上出线，先竖直向上，再往后退到线槽里（参考图里的线是弯回去的）
  [-3, 3].forEach((x, i) => out.push({ grp: "电源", ...mk([at(x, 130, 32), at(x, 146, 32), at(x, 160, 26 - i * 4), [P.x + x * 0.001, ductUp, inDuct]], i ? BLUE : RED) }));
  // 总线：X1Y1～X4Y4 四对，沿深度排在底部端子上（第一组 z 30～48，第二组 z 62～80），向下引出后往后收进线槽
  const zs = [31, 37, 43, 49, 63, 69, 75, 81];
  zs.forEach((z, i) => {
    const x = -6 + (i % 4) * 4;
    out.push({ grp: `X${(i >> 1) + 1}Y${(i >> 1) + 1}`, ...mk([at(0, 3, z), at(0, -10, z), at(x, -26 - (i % 4) * 2, z - 12), [P.x + x * 0.001, ductDown, inDuct]], i % 2 ? BLUE : RED) });
  });
  return out;
}
const GW_WIRES = { A02SG: a02Wires, A03FG: a03Wires };
// 接线长出来的比例 f（0～1）：按管子段数截取，天线头在线开始长时出现
function wireGrow(w, f) {
  w.m.geometry.setDrawRange(0, Math.round((w.n / 36) * f) * 36);
  w.m.visible = f > 0;
  if (w.cap) w.cap.visible = f > 0;
}
// 配电柜：仓库控制柜的外壳和柜门（柜子局部坐标宽 x、高 y、深 z，柜门朝 +z），落地支架 stand 高；
// 柜内用 cabinet-interior.js 的 PAR-1 布置（空开、滤波器、电源、模块、线槽、接线、指示灯）
const CW = 0.7, CH = 1.2, CD = 0.32, STAND = 0.3;
function powerCab(name, x, y, z, odus, { rotY = 0, route, gws = [], meter = true } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y + STAND, z);
  g.rotation.y = rotY;
  world.add(g);
  const steel = mat(COLORS.steel, { rough: 0.45, metal: 0.4 });
  const shell = mat("#c9cdcf", { rough: 0.5, metal: 0.1 });
  for (const sx of [-CW / 2 + 0.04, CW / 2 - 0.04]) for (const sz of [-CD / 2 + 0.04, CD / 2 - 0.04]) blk(g, [sx - 0.02, -STAND, sz - 0.02], [sx + 0.02, 0, sz + 0.02], steel);
  blk(g, [-CW / 2, 0, -CD / 2], [CW / 2, CH, -CD / 2 + 0.02], shell);
  blk(g, [-CW / 2, 0, -CD / 2], [-CW / 2 + 0.02, CH, CD / 2], shell);
  blk(g, [CW / 2 - 0.02, 0, -CD / 2], [CW / 2, CH, CD / 2], shell);
  blk(g, [-CW / 2, 0, -CD / 2], [CW / 2, 0.02, CD / 2], shell);
  blk(g, [-CW / 2 - 0.02, CH - 0.02, -CD / 2 - 0.02], [CW / 2 + 0.02, CH + 0.02, CD / 2 + 0.03], shell);
  const inner = buildCabinetInterior([CW, CH, CD], "PAR-VRF", scene.environment);
  inner.position.y = CH / 2;
  g.add(inner);
  // 总电表：产品库「电表」造型（72×100 mm），装在第三排导轨右侧（柜内布置图 y = -185 mm 那排）；读数跟着本柜所带外机累计
  const k = CW / 600, meterG = PRODUCTS.find((p) => p.id === "电表").build();
  meterG.scale.setScalar(0.001 * 1.25);
  meterG.position.set(0.215, CH / 2 - 185 * k - 0.075, -CD / 2 + 0.03); // 端子排右侧空位
  if (meter) g.add(meterG); // 屋面配电柜不装（11-09 用户：参考/21.png 删掉）
  // 第二排导轨左边原两只 FQ31 的位置换成电表（11-09 用户），卡在导轨上；电表 82 mm 宽，按导轨左端排开
  for (const at of new URLSearchParams(location.search).has("lib") ? [] : [-188, -96]) { // 11-19 用户：方案库里所有飞奕配电柜旁边这两个电表都去掉
    const em = PRODUCTS.find((p) => p.id === "电表").build();
    em.scale.setScalar(0.001);
    em.position.set(at * k, CH / 2 + 71 * k - 0.05, -CD / 2 + 0.03);
    g.add(em);
  }
  // 网关：装在柜内底部空位（接地排右侧），依次排开
  // 网关装在第二排导轨（柜内布置图 y = 71 mm）：at 是图纸 x（mm），参考 参考/11.png、12.png
  //   slot 71：原 FQ31/KZ/II/IO 那组的位置；slot 190：右端空位
  const gwList = [];
  gws.forEach(([id, label, at, row = 71]) => {
    const m = gateway(id, 1.0);
    m.position.set(at * k, CH / 2 + row * k - 0.06, -CD / 2 + 0.03);
    g.add(m);
    const t = tag(g, label, [at * k, CH / 2 + row * k + (at > 150 ? -0.2 : 0.1), 0.06], "tag tag-dim", 6); // 右端那个标在下方，免得和左边重叠
    // 演示用的检测光框：包住网关，默认隐藏
    const box3 = new THREE.Box3().setFromObject(m);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(...box3.getSize(new THREE.Vector3()).addScalar(0.03).toArray()), new THREE.MeshBasicMaterial({ color: "#2a9bff", transparent: true, opacity: 0, depthWrite: false }));
    ring.position.copy(box3.getCenter(new THREE.Vector3()));
    g.add(ring);
    gwList.push({ id, m, t, ring, base: m.position.clone(), wires: GW_WIRES[id]?.(g, m.position) ?? [] });
  });
  const meterTag = meter && tag(g, `总电表 <b></b>`, [0.215, CH / 2 - 185 * k + 0.12, 0.05], "tag tag-dim", 6);
  // 柜门：铰链在左边，开门绕 pivot 转
  const door = new THREE.Group();
  door.position.set(-CW / 2, 0, CD / 2);
  g.add(door);
  blk(door, [0.002, 0.004, 0], [CW - 0.002, CH - 0.004, 0.02], mat("#d3d6d8", { rough: 0.5, metal: 0.1 }));
  const decalW = CW * 0.62, decalH = Math.min((decalW * 860) / 512, CH * 0.78);
  const decal = new THREE.Mesh(new THREE.PlaneGeometry((decalH * 512) / 860, decalH), new THREE.MeshStandardMaterial({ map: doorDecal(["空调", "配电柜"]), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  decal.position.set(CW * 0.42, CH - 0.04 - decalH / 2, 0.0205);
  door.add(decal);
  blk(door, [CW * 0.92, CH * 0.45, 0.02], [CW * 0.92 + 0.02, CH * 0.45 + 0.07, 0.04], mat("#5a6066", { rough: 0.4 })); // 门把手
  for (const px of [CW * 0.38, CW * 0.65]) knob(door, 0.03, 0.025, [px, CH * 0.1, 0.032], mat("#9ea4a8", { rough: 0.4, metal: 0.3 }));
  knob(door, 0.022, 0.02, [CW * 0.38, CH * 0.1, 0.05], new THREE.MeshStandardMaterial({ color: COLORS.green, emissive: COLORS.green, emissiveIntensity: 1.6 })); // 电源灯
  const faultLamp = knob(door, 0.021, 0.02, [CW * 0.65, CH * 0.1, 0.05], new THREE.MeshStandardMaterial({ color: "#e0372b", roughness: 0.4 })); // 故障灯
  g.traverse((o) => (o.userData.pick = { type: "pcab", k: CABS.length }));
  pickables.push(g);
  const label = tag(g, `${name} <b></b><span class="hint-open">点击开门</span>`, [0, CH + 0.22, 0], "tag tag-pcab", FAR.odu);
  // 电源线：从柜背（z = -CD/2）出，沿地面走到各台外机
  const back = g.localToWorld(new THREE.Vector3(0, 0, -CD / 2));
  odus.forEach((o, i) => {
    const P = oduPos(o), h = y + 0.22 + i * 0.07;
    pipe(route ? route(P, i, h, back) : [[back.x - 0.2 + i * 0.12, h, back.z], [back.x - 0.2 + i * 0.12, h, P.z], [P.x + 0.38, h, P.z]], 0.013, MT.power, 0.15); // 11-19 用户：电源线细一点（0.02 → 0.013）
  });
  CABS.push({ g, odus, label, leds: [null, null, faultLamp], door, open: false, ang: 0, hold: false, meterTag, kwh: 1200 + odus.length * 3400, gwList });
}

function desk(x, y, z) {
  box(1.2, 0.04, 0.6, MT.desk, [x, y + 0.74, z]);
  for (const [dx, dz] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) box(0.04, 0.72, 0.04, MT.fleg, [x + dx, y + 0.36, z + dz]);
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
  for (const s of [-1, 1]) box(0.1, 0.72, 1.0, MT.fleg, [cx + s * (len / 2 - 0.5), y0 + 0.36, 0.4]);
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
        cyl(0.04, 0.72, MT.fleg, [cx + dx, y0 + 0.36, dz], 8);
        chair(cx + dx - 0.55, y0, dz); chair(cx + dx + 0.55, y0, dz);
      }
      break;
    case "restaurant": // 餐饮：后厨灶台 + 排烟罩 + 6 张四人桌
      box(5.0, 0.9, 0.8, MT.fwhite, [cx, y0 + 0.45, backZ + 0.5]);
      box(3.0, 0.5, 0.9, MT.screen, [cx, y0 + 2.5, backZ + 0.5]);
      box(5.2, RH, 0.06, MT.part, [cx, y0 + RH / 2, backZ + 1.6]); // 后厨玻璃隔断
      for (const dx of [-1.7, 0, 1.7]) for (const dz of [-0.6, 2.0]) {
        box(1.0, 0.04, 0.8, MT.desk, [cx + dx, y0 + 0.74, dz]);
        box(0.08, 0.72, 0.5, MT.fleg, [cx + dx, y0 + 0.36, dz]);
        for (const [ox, oz] of [[-0.3, -0.6], [0.3, -0.6], [-0.3, 0.6], [0.3, 0.6]]) chair(cx + dx + ox, y0, dz + oz);
      }
      break;
    case "fashion": // 服装店：两侧挂衣杆 + 中岛 + 试衣间
      for (const s of [-1, 1]) {
        box(0.04, 0.04, 5.0, MT.fleg, [cx + s * 2.2, y0 + 1.6, -0.5]);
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
      cyl(0.3, 0.72, MT.fleg, [cx, y0 + 0.36, 0.3], 12);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; chair(cx + Math.cos(a) * 1.6, y0, 0.3 + Math.sin(a) * 1.6); }
      box(2.0, 1.1, 0.04, MT.fwhite, [cx, y0 + 1.5, backZ + 0.05]);
      break;
    case "studio": // 设计工作室：两张长工作台 + 绘图板
      for (const dz of [-2.4, 1.0]) {
        box(4.2, 0.05, 1.2, MT.desk, [cx, y0 + 0.9, dz]);
        for (const s of [-1, 1]) box(0.08, 0.88, 0.9, MT.fleg, [cx + s * 1.9, y0 + 0.44, dz]);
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
const GLOW_N = { heat: "制热", cool: "制冷", dry: "除湿", fan: "送风", off: "关闭", alert: "模式冲突", fault: "预警", seen: "预警（稍后处理）" };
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
    box(0.08, 0.72, 0.5, MT.fleg, [lx, y0 + 0.36, 1.4]);
    for (const zz of [0.85, 1.95]) box(0.4, 0.45, 0.4, MT.chair, [lx, y0 + 0.23, zz]);
    box(1.4, 0.9, 0.6, MT.fwhite, [cx - 2.0, y0 + 0.45, wz - 0.4]);
    box(1.4, 0.04, 0.62, MT.fleg, [cx - 2.0, y0 + 0.92, wz - 0.4]);
    // 卧室：双人床 + 床头柜 + 衣柜 + 书桌
    const bx = cx + 1.4;
    box(1.6, 0.45, 2.1, MT.bed, [bx, y0 + 0.23, back + 1.15]);
    box(1.5, 0.12, 0.5, MT.fwhite, [bx, y0 + 0.51, back + 0.45]);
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
const RAILS = []; // 各层外机平台的栏杆（镜头靠近时隐藏）
const BILL_S = 3; // 计费演示那台外机：2F-B（带 205～208），里面装 A02SG

// 外机电控仓里原有的东西（11-09 用户：线路要丰富些）：仓内 x -0.52～-0.02、y 0.18～1.26，pz 是安装板正面 z（外机局部坐标，米）
//   上：主控板（绿色 PCB，芯片、电容、插座）→ 横线槽 → 导轨（2P 断路器、A02SG、24 V 电源）→ 横线槽 → 接线端子排（L1 L2 L3 N PE、X Y、P Q）→ 下：变频模块（散热器 + 两只电解电容）
//   左右两侧竖线槽；原有接线一直显示，A02SG 自己的线在演示里长出来
function oduBay(g, pz) {
  const B = (w, h, d, c, x, y, z = 0) => box(w, h, d, WIRE_M[c] ??= mat(c, { rough: 0.55 }), [x, y, pz + z + d / 2], g);
  const wire = (pts, c, r = 0.0011) => { const m = new THREE.Mesh(new THREE.TubeGeometry(bend(pts.map(([x, y, z]) => [x, y, pz + z]), 0.008), 40, r, 6), WIRE_M[c] ??= mat(c, { rough: 0.5 })); g.add(m); };
  const duct = (w, h, x, y) => { B(w, h, 0.045, "#c5c9cc", x, y); B(w + 0.002, h + 0.002, 0.003, "#d6d9db", x, y, 0.045); };
  // 线槽：上下两道横的（A02SG 上下）、左右两道竖的
  duct(0.42, 0.04, -0.27, 0.95);
  duct(0.42, 0.04, -0.27, 0.65);
  duct(0.03, 1.02, -0.495, 0.72);
  duct(0.03, 1.02, -0.045, 0.72);
  // 主控板
  B(0.38, 0.2, 0.002, "#2f7a4b", -0.27, 1.12, 0.006);
  for (const [w, h, x, y] of [[0.05, 0.05, -0.33, 1.15], [0.03, 0.03, -0.24, 1.17], [0.06, 0.025, -0.16, 1.08], [0.025, 0.025, -0.4, 1.08]]) B(w, h, 0.004, "#1d1f22", x, y, 0.008); // 芯片
  for (const [x, y] of [[-0.2, 1.17], [-0.18, 1.17], [-0.42, 1.18]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 12).rotateX(Math.PI / 2), WIRE_M["#20365e"] ??= mat("#20365e", { rough: 0.4 })); c.position.set(x, y, pz + 0.019); g.add(c); }
  const plugX = [-0.42, -0.37, -0.32, -0.25, -0.2, -0.15, -0.12];
  plugX.forEach((x) => B(0.022, 0.012, 0.01, "#e8e4d8", x, 1.03, 0.008)); // 插座
  const HC = ["#c8302b", "#e3e5e6", "#1d1f22", "#2457c5", "#e0a02b", "#8a9197", "#c8302b"];
  plugX.forEach((x, i) => wire([[x, 1.03, 0.014], [x, 1.0, 0.02], [x, 0.97, 0.03]], HC[i])); // 主控板线束下到横线槽
  for (const y of [1.06, 1.12, 1.18]) wire([[-0.08, y, 0.012], [-0.06, y, 0.03]], "#1d1f22"); // 右侧几根进竖线槽
  // 导轨上：左边 2P 断路器、右边 24 V 电源（A02SG 在中间）
  B(0.036, 0.085, 0.06, "#eceef0", -0.39, 0.8, 0.0075);
  B(0.012, 0.02, 0.012, "#2457c5", -0.39, 0.81, 0.067); // 手柄
  B(0.054, 0.09, 0.055, "#d9dcdf", -0.15, 0.8, 0.0075);
  B(0.03, 0.012, 0.002, "#2f7a4b", -0.15, 0.83, 0.063); // 电源指示条
  for (const [x, c] of [[-0.398, "#c8302b"], [-0.382, "#2457c5"]]) { wire([[x, 0.845, 0.04], [x, 0.9, 0.04], [x, 0.93, 0.03]], c); wire([[x, 0.755, 0.04], [x, 0.7, 0.04], [x, 0.67, 0.03]], c, 0.0016); }
  for (const [x, c] of [[-0.16, "#c8302b"], [-0.14, "#2457c5"]]) { wire([[x, 0.848, 0.04], [x, 0.9, 0.04], [x, 0.93, 0.03]], c); wire([[x, 0.752, 0.04], [x, 0.7, 0.04], [x, 0.67, 0.03]], c); }
  // 接线端子排：L1 L2 L3 N PE（电源）、X Y（总线）、P Q（室内外通讯）
  const TC = ["#8a9197", "#8a9197", "#8a9197", "#2457c5", "#3f9a3a", "#e0a02b", "#e0a02b", "#e0a02b", "#e0a02b"];
  const PW = ["#6b4a2b", "#1d1f22", "#8a9197", "#2457c5", "#3f9a3a", "#c8302b", "#2457c5", "#c8302b", "#2457c5"];
  B(0.36, 0.008, 0.006, "#c9ced2", -0.27, 0.53); // 端子导轨
  TC.forEach((c, i) => {
    const x = -0.42 + i * 0.036 + (i > 4 ? 0.012 : 0);
    B(0.03, 0.07, 0.04, c, x, 0.53, 0.004);
    for (const y of [0.555, 0.505]) { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10).rotateX(Math.PI / 2), WIRE_M["#b0b4b8"] ??= mat("#b0b4b8", { rough: 0.35, metal: 0.6 })); sc.position.set(x, y, pz + 0.046); g.add(sc); }
    wire([[x, 0.565, 0.025], [x, 0.6, 0.028], [x, 0.63, 0.03]], i < 5 ? PW[i] : PW[i], i < 5 ? 0.0022 : 0.0012); // 上出线进横线槽
    wire([[x, 0.495, 0.025], [x, 0.44, 0.03], [x + (i < 5 ? 0 : 0.004), 0.19, 0.03]], PW[i], i < 5 ? 0.003 : 0.0013); // 下出线到仓底穿线孔
  });
  // 变频模块：散热器 + 驱动板 + 两只电解电容，U V W 三根线从右侧竖线槽上去
  B(0.2, 0.12, 0.03, "#7f868c", -0.33, 0.32);
  for (let i = 0; i < 9; i++) B(0.004, 0.11, 0.012, "#9aa1a6", -0.42 + i * 0.022, 0.32, 0.03); // 散热片
  B(0.16, 0.1, 0.002, "#1f5c3a", -0.33, 0.32, 0.042);
  for (const x of [-0.17, -0.11]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 18).rotateX(Math.PI / 2), WIRE_M["#20365e"]); c.position.set(x, 0.3, pz + 0.035); g.add(c); B(0.03, 0.002, 0.002, "#c9ced2", x, 0.3, 0.071); }
  ["#c8302b", "#e3e5e6", "#1d1f22"].forEach((c, i) => wire([[-0.27 + i * 0.02, 0.37, 0.045], [-0.27 + i * 0.02, 0.4, 0.05], [-0.06, 0.4 + i * 0.01, 0.04], [-0.05, 0.42 + i * 0.01, 0.03]], c, 0.0022));
}
const ODU_H = 2.0; // 方案库里外机高 2 m（11-19 用户）
const OLD_ROOF_BUS = [];
function outdoorUnit(o) {
  const y0 = o.f * H, g = new THREE.Group();
  const P = oduPos(o);
  g.position.set(P.x, P.y, P.z);
  g.rotation.y = P.roof ? (new URLSearchParams(location.search).has("lib") ? Math.PI : 0) : Math.PI / 2; // 检修门板一面朝外（屋面一排朝 +z）；11-19 用户：方案库里屋面外机转 180°，换热器滤网朝前
  // 顶出风模块机（参考 参考/多联机外机.png）：宽 1.1 × 深 0.75 × 高 1.37
  const UW = 1.1, UD = 0.75, fz = UD / 2;
  box(UW, 0.12, UD, MT.oduFrame, [0, 0.06, 0], g); // 底座
  for (const x of [-0.3, 0.3]) box(0.3, 0.06, 0.01, MT.slot, [x, 0.06, fz + 0.002], g); // 叉车孔
  for (const x of [-0.5, 0.5]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), MT.slot); h.position.set(x, 0.06, fz + 0.003); g.add(h); }
  MT.oduFin ??= null;
  const mBody = MT.oduBody.clone(), mPanel = MT.oduPanel.clone(), mCap = MT.oduCap.clone();
  const mats = [mBody, mPanel, mCap].map((m) => [m, m.color.clone()]);
  const bay = o.s === BILL_S; // 计费演示那台：左门板后面做一个电控仓，装 A02SG（参考 参考/23.png）
  const RD = 0.12; // 电控仓深度
  if (!bay) box(UW, 1.18, UD, mBody, [0, 0.71, 0], g); // 箱体
  else {
    // 箱体分块：后部整块 + 前部右半 + 仓口四周的边框，左门板后面空出 0.5 × 1.08 × 0.12 的仓
    box(UW, 1.18, UD - RD, mBody, [0, 0.71, -RD / 2], g);
    box(0.57, 1.18, RD, mBody, [0.265, 0.71, fz - RD / 2], g);
    box(0.03, 1.18, RD, mBody, [-0.535, 0.71, fz - RD / 2], g);
    box(0.5, 0.04, RD, mBody, [-0.27, 1.28, fz - RD / 2], g);
    box(0.5, 0.06, RD, mBody, [-0.27, 0.15, fz - RD / 2], g);
    box(0.5, 1.08, 0.004, mat("#b8bec2", { rough: 0.5, metal: 0.3 }), [-0.27, 0.72, fz - RD + 0.002], g); // 安装板
    box(0.32, 0.035, 0.0075, mat(COLORS.steel, { rough: 0.45, metal: 0.4 }), [-0.27, 0.8, fz - RD + 0.008], g); // 35 mm 导轨
    oduBay(g, fz - RD + 0.004);
  }
  const doorL = new THREE.Group(); // 左门板 + 拉手：计费演示时拆下来
  g.add(doorL);
  box(0.5, 1.08, 0.012, mPanel, [-0.27, 0.72, fz + 0.006], doorL);
  box(0.5, 1.08, 0.012, mPanel, [0.27, 0.72, fz + 0.006], g); // 右门板
  box(0.03, 1.12, 0.02, mBody, [0, 0.72, fz + 0.01], g); // 中间立筋
  box(0.1, 0.035, 0.01, MT.slot, [-0.27, 0.48, fz + 0.013], doorL); // 拉手
  box(0.1, 0.035, 0.01, MT.slot, [0.36, 0.56, fz + 0.013], g);
  box(0.15, 0.14, 0.006, MT.oduBody, [0.4, 0.98, fz + 0.014], g); // 检修小盖
  for (const x of [-0.42, 0.4]) box(0.13, 0.08, 0.006, MT.oduBody, [x, 0.2, fz + 0.014], g); // 配管口盖
  // 两侧进风格栅：深色底 + 网格条，上方两道百叶
  // 11-19 用户：照「多联机外机.glb」改外观（不用那个模型）——侧面几乎满高的换热器方格网 + 上面两道斜百叶；前面双门板、两边竖压条、顶边一排铆钉、
  //   门下部散热百叶、左下两个截止阀、右上检修盖；顶盖整块略出檐；四角支脚
  for (const s of [-1, 1]) {
    const sx = s * (UW / 2 + 0.004), gz = -0.02, gw = UD - 0.14, gh = 0.9, gy = 0.62;
    box(0.008, gh, gw, MT.oduGrilleBg, [sx, gy, gz], g);
    for (let i = 0; i <= 14; i++) box(0.01, 0.01, gw, MT.oduGrille, [sx + s * 0.004, gy - gh / 2 + (gh * i) / 14, gz], g);
    for (let i = 0; i <= 7; i++) box(0.01, gh, 0.01, MT.oduGrille, [sx + s * 0.004, gy, gz - gw / 2 + (gw * i) / 7], g);
    for (const y of [1.15, 1.25]) { const l = box(0.016, 0.075, gw - 0.04, MT.oduPanel, [sx + s * 0.008, y, gz], g); l.rotation.z = s * 0.25; }
    for (const z of [-UD / 2 + 0.02, UD / 2 - 0.02]) box(0.02, 1.22, 0.03, mBody, [sx, 0.72, z], g); // 侧面两边立柱
  }
  for (const x of [-UW / 2 + 0.02, UW / 2 - 0.02]) box(0.035, 1.16, 0.02, mBody, [x, 0.72, fz + 0.012], g); // 前面两边竖压条
  // 参考 52（11-19 用户）：背面（进风面）整面换热器滤网——深绿色翅片底 + 白色方格护网，四边留白色边框（和两侧格栅一样的做法）
  { const bz = -UD / 2 - 0.004, gw = UW - 0.1, gh = 1.05, gy = 0.7;
    box(gw, gh, 0.008, (MT.oduFin ??= mat("#24493f", { rough: 0.7 })), [0, gy, bz], g);
    for (let i = 0; i <= 12; i++) box(gw, 0.01, 0.012, MT.oduGrille, [0, gy - gh / 2 + (gh * i) / 12, bz - 0.004], g);
    for (let i = 0; i <= 8; i++) box(0.01, gh, 0.012, MT.oduGrille, [-gw / 2 + (gw * i) / 8, gy, bz - 0.004], g);
    box(gw * 0.9, 0.02, 0.02, MT.oduPanel, [0, gy + gh / 2 - 0.05, bz - 0.01], g); } // 上沿拉手条
  for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.CircleGeometry(0.006, 8), MT.slot); r.position.set(-UW / 2 + 0.08 + (i * (UW - 0.16)) / 9, 1.255, fz + 0.0135); g.add(r); } // 顶边铆钉
  for (const [x, y] of [[-0.42, 0.33], [0.42, 0.28]]) for (let k = 0; k < 5; k++) box(0.06, 0.006, 0.004, MT.slot, [x, y + k * 0.014, fz + 0.0135], g); // 门下部散热百叶
  for (const x of [-0.44, -0.33]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 12), MT.oduPanel); v.rotation.x = Math.PI / 2; v.position.set(x, 0.17, fz + 0.03); g.add(v); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), MT.slot); c.rotation.x = Math.PI / 2; c.position.set(x, 0.17, fz + 0.06); g.add(c); } // 截止阀（气、液）
  for (const x of [-UW / 2 + 0.06, UW / 2 - 0.06]) for (const z of [-UD / 2 + 0.06, UD / 2 - 0.06]) box(0.08, 0.03, 0.08, MT.oduFrame, [x, 0.015, z], g); // 支脚
  box(UW + 0.02, 0.06, UD + 0.02, mCap, [0, 1.33, 0], g); // 顶盖：整块，四周略出檐（参考模型顶是平的）
  const rotors = []; // 顶出风机藏在顶盖下，运行状态看指示灯和标签
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: "#888" }));
  led.position.set(0.44, 1.2, fz + 0.016);
  g.add(led);
  world.add(g);
  g.traverse((x) => (x.userData.pick = { type: "odu", s: o.s }));
  pickables.push(g);
  const label = tag(g, `${oduName(o)} <b></b>`, [0, 1.8, 0], "tag tag-main", FAR.odu);
  let gw = null;
  if (bay) {
    // A02SG 卡在仓内导轨上（导轨中心 y = 0.8，网关高 123 mm），线向上、向下收进仓口上下边框里
    const m = gateway("A02SG", 1.0), back = fz - RD + 0.0115;
    m.position.set(-0.27, 0.8 - 0.061, back);
    g.add(m);
    const t = tag(g, "A02SG 网关", [-0.27, 0.97, fz], "tag tag-dim tag-keep", 6);
    const box3 = new THREE.Box3().setFromObject(m);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.09), new THREE.MeshBasicMaterial({ color: "#2a9bff", transparent: true, opacity: 0, depthWrite: false }));
    ring.position.set(-0.27, 0.8, back + 0.037);
    g.add(ring);
    gw = { id: "A02SG", m, t, ring, parent: g, door: doorL, base: m.position.clone(), wires: a02Wires(g, m.position, { up: 0.93, down: 0.67, z: fz - RD + 0.012 }), wireOpt: { down: 0.67, z: fz - RD + 0.012 } }; // 线收进 A02 上下两道横线槽
  }
  if (new URLSearchParams(location.search).has("lib")) {
    g.scale.y = ODU_H / 1.37; // 原造型 1.37 m 高
    g.userData.sc = g.scale.clone(); // 11-19 用户：外机统一 2 m——出场动画按这个比例缩放，不变回 1.37 m
    if (gw) gw.m.scale.y /= g.scale.y;
  }
  return { g, rotors, led, label, spin: 0, mats, gw, doorL };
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
    // 栏杆：镜头靠近这个平台时隐藏（11-09 用户），免得挡住外机和配电柜
    const rail = { at: new THREE.Vector3(OX, y0 + 0.7, 0), ms: [] };
    RAILS.push(rail);
    const rb = (...a) => rail.ms.push(box(...a));
    for (const y of [0.5, 1.0]) {
      rb(0.04, 0.04, PD, MT.rail, [OX + PW / 2 - 0.02, y0 + y, 0]);
      for (const z of [PD / 2 - 0.02, -PD / 2 + 0.02]) rb(PW, 0.04, 0.04, MT.rail, [OX, y0 + y, z]);
    }
    for (const z of [-PD / 2 + 0.02, -0.8, 0.8, PD / 2 - 0.02]) rb(0.04, 1.0, 0.04, MT.rail, [OX + PW / 2 - 0.02, y0 + 0.5, z]);
    for (const z of [-PD / 2 + 0.02, PD / 2 - 0.02]) rb(0.04, 1.0, 0.04, MT.rail, [OX, y0 + 0.5, z]);
    // 平台外机门板朝 +x、背面在 x = OX - 0.375：电源线从柜背绕到外机背后再接入
    const at0 = world.children.length;
    powerCab(`${f + 1}F 配电柜`, OX, y0, 1.85, [oA, oB], {
      rotY: CAB_ROT,
      route: (P, i, h, back) => [[back.x - 0.2 + i * 0.12, h, back.z], [back.x - 0.2 + i * 0.12, h, 1.5], [OX - 0.5 - i * 0.07, h, 1.5], [OX - 0.5 - i * 0.07, h, P.z], [OX - 0.375, h, P.z]],
    });
    // 11-18 用户：分户计费（lib=2）把 1F、2F 平台上的配电柜取消掉——柜子、柜子到外机的电源线都拿掉，也不能再点
    if (new URLSearchParams(location.search).has("lib")) { // 11-19 用户：方案库所有方案都删掉 1F、2F 的配电柜（原来只在分户计费删）
      const c = CABS.pop();
      for (const o of world.children.slice(at0)) o.removeFromParent();
      pickables.splice(pickables.indexOf(c.g), 1);
    }
  }
  O3[oA.s] = outdoorUnit(oA);
  O3[oB.s] = outdoorUnit(oB);

  // 通讯总线：控制柜 A03FG → 本层 A 外机 → B 外机（同一条总线串接）
  // 屋面外机：总线沿后墙一直上到屋面，再沿屋面走到外机列
  const cx0 = -W / 2 + 0.65 + f * 0.1, bz = -D / 2 + 0.14, PA = oduPos(oA), PB = oduPos(oB), xb = PA.x + 0.12;
  const hb = PA.roof ? PA.y + 0.35 : y0 + RH - 0.45;
  const nb0 = world.children.length;
  const cv = pipe([[cx0, 2.0, bz], [cx0, hb, bz], [xb, hb, bz], [xb, hb, PA.z - 0.1], [xb, PA.y + 1.37, PA.z - 0.1]], 0.016, MT.comm, 0.2);
  const hl = PA.y + (PA.roof ? 1.5 : 1.68); // 屋面跨线压在冷媒管高度档（≥1.66）以下
  pipe([[PA.x + 0.25, PA.y + 1.37, PA.z + 0.1], [PA.x + 0.25, hl, PA.z + 0.1], [PB.x + 0.25, hl, PB.z + 0.1], [PB.x + 0.25, PB.y + 1.37, PB.z + 0.1]], 0.016, MT.comm, 0.08);
  BUS.push(flow(cv, "#8fd6ff", 0.7, 0.07));
  if (PA.roof) OLD_ROOF_BUS.push(...world.children.slice(nb0)); // 参考 46：屋面外机原来那根通讯总线（1F 控制柜拉上来的黑线），集中方案用外机端子线，不用它；掀开的电缆沟盖板会撞上它
}

// 屋面：楼板 + 女儿墙 + 3F/4F 外机的配电柜
// 屋面板单独一份材质：电缆沟开口（TRAY 里 renderOrder -1 的遮罩，模板值写 1）那一块不画，看起来是屋面陷下去一条沟（11-19 用户：电缆沟和屋面做布尔）
const ROOF_SLAB_M = MT.slab.clone();
Object.assign(ROOF_SLAB_M, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
box(W + 0.4, 0.25, D, ROOF_SLAB_M, [0, RY - 0.125, 0]);
for (const [w, d, x, z] of [[W + 0.4, 0.12, 0, -D / 2 + 0.06], [W + 0.4, 0.12, 0, D / 2 - 0.06], [0.12, D, -W / 2 - 0.14, 0], [0.12, D, W / 2 + 0.14, 0]]) box(w, 0.6, d, MT.wall, [x, RY + 0.3, z]);
tag(world, "屋面 · 3F / 4F 外机", [-W / 2 - 0.4, RY + 0.5, D / 2], "tag tag-floor");
// 方案库集中控制（网址 lib=1，11-17 用户）：屋面最左侧（西南角）加一间配电室；配电柜还在外机旁边（和配电室分开）；不带 lib 的场景照旧
const LIB_Q = new URLSearchParams(location.search).get("lib");
const CAB_ROOM = LIB_Q === "1" || LIB_Q === "2"; // 11-18 用户：分户计费（lib=2）上面也加配电室和配电柜
const BILL_ROOM = LIB_Q === "2"; // 分户计费：配电柜里不装 A03FG，装电表 + 互感器
const ROOM = { cx: -9.0, cz: -0.4, w: 5.4, d: 3.4, h: 2.8, rot: Math.PI / 2 }; // 11-17 用户：配电室放屋面最左侧，加大，向右转 90°（门朝东、对着外机）；w 是柜子那一排的长度（南北向），d 是进深（东西向）
const V3R = (x, y, z) => new THREE.Vector3(x, y, z);
if (CAB_ROOM) {
  const g = new THREE.Group();
  g.position.set(ROOM.cx, RY, ROOM.cz);
  g.rotation.y = ROOM.rot; // 局部 +z（门那面）→ 世界 +x（东）
  const w = ROOM.w, d = ROOM.d, H2 = ROOM.h, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  const glass = new THREE.MeshStandardMaterial({ color: "#dfe7ec", transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.2 });
  const top = new THREE.MeshStandardMaterial({ color: "#d4d9dd", transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.5 });
  const frame = new THREE.MeshStandardMaterial({ color: "#b9c0c6", roughness: 0.5, metalness: 0.2, transparent: true, opacity: 1 }); // 自己的材质，配套数量里要虚化
  // 11-18 用户：点配套数量时配电室外墙虚化（玻璃、屋顶、框都淡下去），看得清里面加减的柜子
  ROOM.fade = (on) => { glass.opacity = on ? 0.05 : 0.22; top.opacity = on ? 0.04 : 0.38; frame.opacity = on ? 0.12 : 1; frame.depthWrite = !on; };
  box(w, 0.08, d, ROOF_SLAB_M, [0, 0.04, 0], g); // 地台（电缆沟从这里过时一样挖开）
  box(w, 0.06, d, top, [0, H2, 0], g); // 屋顶（半透明，看得到里面）
  box(w, H2, 0.03, glass, [0, H2 / 2, z0], g); // 后墙（靠楼西边）
  box(0.03, H2, d, glass, [x0, H2 / 2, 0], g);
  box(0.03, H2, d, glass, [x1, H2 / 2, 0], g);
  const door = 1.2, dl = -door / 2, dr = door / 2; // 前墙中间留门洞
  box(dl - x0, H2, 0.03, glass, [(x0 + dl) / 2, H2 / 2, z1], g);
  box(x1 - dr, H2, 0.03, glass, [(dr + x1) / 2, H2 / 2, z1], g);
  box(door, H2 - 2.1, 0.03, glass, [0, 2.1 + (H2 - 2.1) / 2, z1], g);
  for (const [x, zs] of [[x0, [z0, z1]], [x1, [z0, z1]], [dl, [z1]], [dr, [z1]]]) for (const z of zs) box(0.06, H2, 0.06, frame, [x, H2 / 2, z], g); // 立柱、门框
  for (const z of [z0, z1]) box(w, 0.06, 0.06, frame, [0, H2, z], g);
  for (const x of [x0, x1]) box(0.06, 0.06, d, frame, [x, H2, 0], g);
  box(door, 0.06, 0.06, frame, [0, 2.1, z1], g);
  // 配电室里靠后墙一排 5 台配电柜（11-17 用户：配电室里应有多个配电柜）
  const cabM = mat("#c9cdcf", { rough: 0.5, metal: 0.15 }), doorM = mat("#d8dcde", { rough: 0.45, metal: 0.15 }), seam = mat("#8d9499", { rough: 0.6 });
  const lampG = new THREE.MeshBasicMaterial({ color: "#35c46a" }), lampR = new THREE.MeshBasicMaterial({ color: "#e0372b" });
  const xs = [-2.0, -1.0, 0, 1.0, 2.0], zc = z0 + 0.2 + 0.2;
  ROOM.parts = [];
  for (const x of xs) {
    box(0.86, 2.0, 0.4, cabM, [x, 0.08 + 1.0, zc], g);
    const dL = box(0.4, 1.88, 0.012, doorM, [x - 0.21, 0.08 + 1.0, zc + 0.206], g);
    const dR = box(0.4, 1.88, 0.012, doorM, [x + 0.21, 0.08 + 1.0, zc + 0.206], g);
    const sm = box(0.008, 1.88, 0.014, seam, [x, 0.08 + 1.0, zc + 0.207], g);
    const np = box(0.24, 0.12, 0.014, mat("#f2f2ef"), [x - 0.21, 1.66, zc + 0.214], g); // 柜名牌
    const ls = [];
    for (const [dx, m] of [[0.12, lampG], [0.21, lampR]]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.018, 14), m); l.position.set(x + dx, 1.66, zc + 0.215); g.add(l); ls.push(l); }
    ROOM.parts.push({ x, dL, dR, sm, np, ls });
  }
  if (BILL_ROOM) { // 11-18 用户：分户计费的电表、互感器装在配电室里原有的配电柜里（不是飞奕配电柜）——打开中间那台，两扇门往外开，里面装电表 + 3 只互感器
    const P = ROOM.parts[2], x = P.x, zf = zc + 0.2, yd = 0.08 + 1.0, A = 1.75, hz = zc + 0.206;
    // 11-18 用户：电表柜门跟着镜头开关——镜头靠近（点「电表」「互感器」飞过去）门打开，镜头离开门关上
    const setDoor = (a) => {
      P.dR.rotation.y = a; P.dR.position.set(x + 0.41 - 0.2 * Math.cos(a), yd, hz + 0.2 * Math.sin(a));
      P.dL.rotation.y = -a; P.dL.position.set(x - 0.41 + 0.2 * Math.cos(a), yd, hz + 0.2 * Math.sin(a));
      for (const o of [P.sm, P.np, ...P.ls]) o.visible = a < 0.05; // 门缝、名牌、指示灯只在关着时显示
    };
    const at = g.localToWorld(new THREE.Vector3(x, 1.2, zf + 0.3));
    ROOM.billDoor = { a: 0, tick(dt) { const goal = camera.position.distanceTo(at) < 3.2 ? A : 0; if (Math.abs(goal - this.a) < 1e-3) return; this.a += Math.sign(goal - this.a) * Math.min(Math.abs(goal - this.a), dt * 2.4); setDoor(this.a); } };
    setDoor(0);
    // 11-18 用户（参考 42）：电表柜里尽量丰富——上排 总开关 + 两边电表，总开关下面 3 只互感器，铜母排（黄绿红），
    //   中间一排 5 个塑壳断路器，下面再一段母排 + 4 个小断路器、端子排，两边走线槽，顶上百叶
    const M = (c, r = 0.5, m = 0.1) => mat(c, { rough: r, metal: m });
    const plate = M("#e6e9eb", 0.6), body = M("#f1f2f0", 0.45), dark = M("#2b2e31", 0.5), cu = M("#c9844a", 0.35, 0.6), duct = M("#9aa0a4", 0.55);
    const ph = [M("#e2b400"), M("#2e9d4f"), M("#d8342b")];
    const Z = (d) => zf + d; // 安装板前面 d 米
    box(0.8, 1.9, 0.006, plate, [x, yd, Z(0.003)], g); // 安装板
    for (const dx of [-0.36, 0.36]) { box(0.045, 1.75, 0.04, duct, [x + dx, yd - 0.02, Z(0.025)], g); for (let k = 0; k < 24; k++) box(0.047, 0.012, 0.002, dark, [x + dx, 0.22 + k * 0.07, Z(0.046)], g); } // 两边走线槽
    for (const sx of [-0.2, 0.2]) for (let k = 0; k < 4; k++) box(0.14, 0.012, 0.004, dark, [x + sx, 1.9 + k * 0.03, Z(0.007)], g); // 顶上百叶
    // 塑壳断路器：白壳、黑手柄、上下接线端子、蓝色铭牌条
    const mccb = (cx, cy, w, h) => {
      box(w, h, 0.07, body, [cx, cy, Z(0.04)], g);
      box(w * 0.86, h * 0.14, 0.004, M("#2b5fb8"), [cx, cy + h * 0.32, Z(0.077)], g);
      box(w * 0.22, h * 0.2, 0.03, dark, [cx, cy, Z(0.09)], g);
      for (const e of [-1, 1]) for (let q = 0; q < 3; q++) box(w * 0.2, h * 0.08, 0.02, M("#8d9398", 0.4, 0.6), [cx + (q - 1) * w * 0.3, cy + e * h * 0.46, Z(0.06)], g);
    };
    // 上排：总开关（中间）+ 两边电表（带透明表罩）
    mccb(x, 1.62, 0.17, 0.26);
    for (const dx of [-0.24, 0.24]) {
      box(0.15, 0.03, 0.03, duct, [x + dx, 1.47, Z(0.02)], g); // 表下面的小线槽
      const em = PRODUCTS.find((q) => q.id === "电表").build();
      em.scale.setScalar(0.0013);
      em.position.set(x + dx, 1.52, Z(0.01));
      g.add(em); (ROOM.billMeters ??= []).push(em);
      box(0.15, 0.2, 0.004, new THREE.MeshStandardMaterial({ color: "#dfe9f0", transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false }), [x + dx, 1.62, Z(0.11)], g); // 表罩
      for (let q = 0; q < 6; q++) g.add(new THREE.Mesh(new THREE.TubeGeometry(bend([[x + dx - 0.05 + q * 0.02, 1.53, Z(0.05)], [x + dx - 0.05 + q * 0.02, 1.47, Z(0.05)]], 0.01), 6, 0.0025, 5), dark)); // 表尾线：电表底部 → 表下线槽
    }
    tag(g, "电表", [x - 0.24, 1.8, Z(0.12)], "tag tag-dim", 8);
    // 总开关下面：3 根相排往下，穿过 3 只互感器
    const ctX = [x - 0.05, x, x + 0.05], ctY = 1.38;
    ctX.forEach((cx, i) => { const yb = 1.26 - i * 0.03, yt = 1.51; box(0.022, yt - yb, 0.008, ph[i], [cx, (yt + yb) / 2, Z(0.05)], g); }); // 总开关下端子 → 穿互感器 → 接到自己那根横母排
    const CT = { list: [] };
    new GLTFLoader().load(ctUrl, (gl) => {
      const src = gl.scene, bb = new THREE.Box3().setFromObject(src), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      const sc = 0.045 / Math.max(sz.x, sz.y, sz.z);
      ctX.forEach((cx) => {
        const w = new THREE.Group(), m = src.clone(true); // 孔沿 z，转 90° 让孔朝上，相排从中间穿过去
        m.scale.setScalar(sc);
        m.position.copy(c).multiplyScalar(-sc);
        w.add(m);
        w.rotation.x = Math.PI / 2;
        w.position.set(cx, ctY, Z(0.05));
        g.add(w);
        CT.list.push(w);
      });
    }, undefined, (err) => console.warn("互感器模型没加载出来，已跳过：", err));
    tag(g, "互感器 × 3", [x + 0.13, ctY, Z(0.12)], "tag tag-dim", 8);
    // 互感器二次线（细黑线）接到两边电表
    const thin = (pts, m = dark, r = 0.002) => g.add(new THREE.Mesh(new THREE.TubeGeometry(bend(pts, 0.01), 40, r, 5), m));
    ctX.forEach((cx, i) => [0, 1].forEach((k) => { // 互感器 → 左边电表（电流）
      const xe = x - 0.29 + i * 0.04 + k * 0.012, zz = Z(0.065 + k * 0.006);
      thin([[cx - 0.012, ctY, zz], [cx - 0.03 - i * 0.004, ctY, zz], [cx - 0.03 - i * 0.004, 1.44 + i * 0.006, zz], [xe, 1.44 + i * 0.006, zz], [xe, 1.53, Z(0.05)]], M(k ? "#2b5fb8" : "#d8342b"), 0.0018);
    }));
    ctX.forEach((cx, i) => thin([[cx + 0.011, 1.47, Z(0.055)], [cx + 0.011, 1.475, Z(0.075)], [x + 0.19 + i * 0.03, 1.475, Z(0.075)], [x + 0.19 + i * 0.03, 1.53, Z(0.05)]], ph[i].clone ? ph[i] : dark, 0.0022)); // 相排 → 右边电表（电压）
    // 铜母排（横的三根：黄绿红），绝缘子
    ph.forEach((m, i) => box(0.62, 0.022, 0.008, m, [x, 1.26 - i * 0.03, Z(0.055 + i * 0.012)], g));
    for (const dx of [-0.28, 0, 0.28]) box(0.03, 0.1, 0.04, M("#c23b2b"), [x + dx, 1.23, Z(0.03)], g);
    // 中间一排 5 个塑壳断路器（分路出线），从母排往下接
    const xs5 = [-0.24, -0.12, 0, 0.12, 0.24];
    xs5.forEach((dx) => {
      mccb(x + dx, 1.02, 0.1, 0.17);
      ph.forEach((m, i) => { const yt = 1.26 - i * 0.03, yb = 1.09; box(0.008, yt - yb, 0.006, m, [x + dx + (i - 1) * 0.025, (yt + yb) / 2, Z(0.07)], g); });
      const sx = dx < 0 ? -0.36 : dx > 0 ? 0.36 : -0.36, k = xs5.indexOf(dx);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(bend([[x + dx, 0.95, Z(0.06)], [x + dx, 0.84 - k * 0.012, Z(0.06)], [x + sx, 0.84 - k * 0.012, Z(0.04)], [x + sx, 0.16, Z(0.04)]], 0.025), 60, 0.006, 6), dark)); // 下口出线 → 线槽 → 柜底
    });
    // 下面：一段铜排 + 4 个小断路器 + 右边端子排
    box(0.3, 0.04, 0.012, cu, [x - 0.12, 0.66, Z(0.05)], g);
    ph.forEach((m, i) => box(0.3, 0.012, 0.006, m, [x - 0.12, 0.6 - i * 0.02, Z(0.06)], g));
    [-0.24, -0.16, -0.08, 0].forEach((dx) => { mccb(x + dx, 0.42, 0.07, 0.14); ph.forEach((m, i) => { const yt = 0.6 - i * 0.02, yb = 0.48; box(0.006, yt - yb, 0.005, m, [x + dx + (i - 1) * 0.02, (yt + yb) / 2, Z(0.075)], g); }); });
    ph.forEach((m, i) => box(0.01, 0.62 - (0.6 - i * 0.02) + 0.01, 0.006, m, [x - 0.27 + i * 0.012, (0.63 + 0.6 - i * 0.02) / 2, Z(0.055)], g)); // 铜排 → 三根相排
    box(0.14, 0.035, 0.02, duct, [x + 0.2, 0.58, Z(0.015)], g);
    for (let q = 0; q < 6; q++) box(0.016, 0.06, 0.03, q % 2 ? M("#2e7fd8") : M("#d0d4d6"), [x + 0.15 + q * 0.02, 0.48, Z(0.03)], g); // 端子排
    for (let q = 0; q < 3; q++) box(0.012, 0.1, 0.006, ph[q], [x + 0.17 + q * 0.03, 0.555, Z(0.03)], g); // 线槽 → 端子排上口
    // 出线：从下面的断路器往下到柜底
    [-0.24, -0.16, -0.08, 0].forEach((dx) => g.add(new THREE.Mesh(new THREE.TubeGeometry(bend([[x + dx, 0.36, Z(0.06)], [x + dx, 0.1, Z(0.06)]], 0.01), 8, 0.005, 6), dark))); // 下口 → 柜底
    // 柜门内侧贴的系统图（参考 42 右边门上那张）
    { const pl = box(0.26, 0.34, 0.003, M("#fbfbf8", 0.8), [0, 0, 0], P.dR); pl.position.set(0, 0.15, -0.009); }
    window.__ct = CT;
    ROOM.bill = { g, meter: [x - 0.24, 1.6, zf], ct: [x, ctY, zf] };
    tag(g, "原有配电柜（计量）", [x, 2.25, zf + 0.1], "tag tag-dim", 30);

  }
  tag(g, "屋面配电室", [0, H2 + 0.35, z1], "tag tag-floor");
  g.userData.libKeep = true; // 配套数量摆屋面时不藏（11-17 用户：配电室一直在）
  world.add(g);
  g.updateMatrixWorld(true);
  // 每台柜子背后出线的点（世界坐标）：柜背和后墙之间留了 0.2 m 走线
  ROOM.cabs = xs.map((x) => g.localToWorld(V3R(x, 1.0, zc - 0.2)));
  ROOM.gap = g.localToWorld(V3R(0, 0, z0 + 0.1)).x; // 柜背后那条走线道的世界 x
  // 集中控制（室内取电，11-18 用户）：飞奕配电柜放进配电室，靠北边那面墙、柜门朝南（世界里不用转）；电源从旁边那台电表柜（最北那台）底部取
  ROOM.fei = g.localToWorld(V3R(w / 2 - CD / 2 - 0.03, 0, 0.45));
  ROOM.fei.y = RY + 0.08 + STAND; // 配电室地台高 0.08
  ROOM.door = g.localToWorld(V3R(0, 0, d / 2 + 1.0)); // 门外，推柜子进来的起点
  ROOM.meterTag = tag(g, "电表柜", [xs[4], 2.3, zc + 0.2], "tag tag-dim", 30);
  ROOM.meterTag.visible = false;
}
const CAB_LINE_AT = world.children.length; // 下面 powerCab 往 world 里加的电源线（配电柜 → 各台外机），方案库 ① 原本状态里跟着柜子藏 / 显
{
  // 外机排西端，前沿与外机门板对齐；电源线从柜背出，沿外机背后走到各台
  const cx = RX - 4.5 - 1.1, cz = ROOF_UZ + 0.15;
  powerCab("屋面配电柜", cx, RY, cz, [5, 4, 7, 6].map((s) => S.odu[s]), {
    gws: [["A03FG", "A03FG 网关", 71]], // 11-10 用户：屋面柜去掉 A02SG，A03FG 挪到原 A02SG 的位置
    meter: false,
    rotY: CAB_ROT,
    route: (P, i, h, back) => { const zc = cz - 0.75 - i * 0.07; return [[back.x - 0.25 + i * 0.12, h, back.z], [back.x - 0.25 + i * 0.12, h, zc], [P.x + 0.3, h, zc], [P.x + 0.3, h, P.z - 0.38]]; },
  });
}

const CAB_LINES = world.children.slice(CAB_LINE_AT).filter((o) => o !== CABS[CABS.length - 1].g);
// 配电室 → 配电柜的电源干线（lib=1）：从配电室后墙出，往后贴着屋面后沿走到配电柜背后（不从外机前面过），黑色
const ROOM_LINE = new THREE.Group();
ROOM_LINE.userData.libKeep = true;
// 配电室 → 飞奕配电柜那根电源线的效果：hot 时线发橙光、光点流动；k 控制线长出来时光点只在已长出的那段
const TRAY_API = { build: () => {} }; // 桥架重摆（配套数量联动）
const INDOOR = { on: false }; // 集中控制右上角选了「室内取电」（11-18 用户）
const ROOM_PWR = { m: new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.5, emissive: "#ff8a1f", emissiveIntensity: 0 }), dots: null, hot: false,
  oduM: new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.6, transparent: true, opacity: 1 }), trayMats: [],
  tick(dt) {
    const dim = this.hot || this.dimTray; // 取电、接外机端子时桥架透明度 10%，其他黑线弱化（11-18 用户）
    if (typeof CAB_FIT !== "undefined" && CAB_FIT.wall) CAB_FIT.wall.visible = !!CAB_FIT.wallOn && !this.dimTray && !CAB_FIT.wallHold; // 11-19 用户：演示接外机端子时屋面加高的后墙藏掉
    if (this.dimmed !== dim) {
      this.dimmed = dim;
      for (const m of this.trayMats) (m.opacity = dim ? 0.1 : 1), (m.depthWrite = !dim);
      this.oduM.opacity = dim ? 0.25 : 1;
      this.oduM.depthWrite = !dim;
    }
    // 11-19 用户：原本状态没有钢管，推荐产品才有——钢管跟着里面的线显示（取电线没接 / 端子线没接时都藏）
    { const pv = !!ROOM_LINE.children[0]?.visible && (ROOF_CAB.g.visible || !!ROW.cabs[0]?.visible), tv = TERM.lines.some((w) => w.m.visible);
      for (const g of TRAY_API.pipeGroup ? [TRAY_API.pipeGroup] : []) for (const c of g.children) { if (c.userData.kind === "pwr") c.visible = pv; else if (c.userData.kind === "term") c.visible = tv; else if (c.isCSS2DObject) c.visible = pv || tv; } }
    if (!this.dots) return;
    // 11-19 用户：接飞奕配电柜的电源线一直做流动动画（线整根显示、柜子在时）；取电那一步（hot）照旧整根发橙光、流得更快
    const pm = ROOM_LINE.children[0], full = !!pm && pm.visible && ROOM_LINE.visible && pm.geometry.drawRange.count >= (pm.geometry.index?.count ?? 0) && (ROOF_CAB.g.visible || !!ROW.cabs[0]?.visible);
    const flowOn = this.hot || (CAB_ROOM && !BILL_ROOM && LIB.open && full);
    this.dots.pts.visible = flowOn;
    // 11-19 用户：流动效果不明显——光点加大、更亮更快，线本身也一闪一闪发橙光
    if (flowOn && !this.hot) {
      this.dots.update(dt, 1.8);
      const mm = this.dots.pts.material;
      Object.assign(mm, { size: 0.22, opacity: 1, depthTest: false }); // 线在封闭桥架里时光点也要看得见（画在桥架上面）
      this.dots.pts.renderOrder = 10;
      mm.color.set("#ffb347");
      const b2 = 0.5 + 0.5 * Math.sin(performance.now() / 220);
      this.m.color.set("#3a2a18");
      this.m.emissiveIntensity = 0.35 + 0.45 * b2;
    } else { this.dots.pts.material.size = 0.28; this.dots.pts.material.color.set("#fff2a8"); }
    const b = 0.5 + 0.5 * Math.sin(performance.now() / 140);
    if (this.hot || !flowOn) { this.m.color.set(this.hot ? "#ff8a1f" : "#1d1f22"); this.m.emissiveIntensity = this.hot ? 0.8 + 0.8 * b : 0; } // 取电时整根线变亮橙、一闪一闪；平时流动时上面已经设好
    if (this.hot) this.dots.update(dt, 1.6);
  } };
const setVis0 = (o, v) => o && o.traverse((x) => (x.visible = v));
// ---------- 11-19 用户：分布 / 混合（S75G）----------
//   分布：3F、4F 外机不在楼顶，像 1F、2F 一样在楼右侧（把 1F/2F 楼右侧那一整块——平台、外机、管子——复制一份抬高两层）；楼顶外机、去楼顶的冷媒管、桥架藏掉。
//   配套数量（分布，或混合切到「分布（S75G）」）：外机多了就加楼层——从 2F 和 3F 中间插（复制 2F 整层），3F 以上整体往上抬，楼层号自动加；减少反过来。
const FL = { up: null, k: 0, mid: [], dist: null, roofHide: [], f2: [], east: [] };
function flInit() {
  if (FL.up) return;
  const yCut = 2 * H - 0.3, up = new THREE.Group();
  world.add(up);
  const kids = [...world.children].filter((o) => o !== up);
  for (const o of kids) {
    if (o.isCSS2DObject) { const y = o.position.y; if (y >= yCut) up.attach(o); else if (y >= H - 0.3) FL.f2.push(o); if (o.position.x > W / 2 - 0.3 && y < yCut) FL.east.push(o); continue; }
    const b = new THREE.Box3().setFromObject(o);
    if (b.isEmpty()) continue;
    if (b.min.y >= -0.3 && b.max.y <= yCut + 0.6 && b.min.x > W / 2 - 0.3) FL.east.push(o); // 1F/2F 楼右侧那一块
    if (b.min.y >= yCut) up.attach(o);
    else if (b.min.y >= H - 0.3 && b.max.y <= yCut + 0.6) FL.f2.push(o); // 2F 整层
  }
  FL.up = up;
  FL.f2odu = [2, 3].map((s) => FL.f2.indexOf(O3[s].g)); // 2F-A、2F-B 在 FL.f2 里的位置
  S.odu.forEach((o, s) => { if (onRoof(o) && O3[s]) FL.roofHide.push(O3[s].g); });
  up.traverse((m) => { if (m.isMesh && (m.material === MT.gas || m.material === MT.liq)) { const b = new THREE.Box3().setFromObject(m); if (b.max.y > RY - 0.3) FL.roofHide.push(m); } }); // 去楼顶外机的冷媒管
}
// 楼层号：标签文字里的「nF」按 fn 换
function cloneTags(g) {
  g.traverse((o) => { if (o.isCSS2DObject && !o.userData.own) { const el = o.element.cloneNode(true); o.element = el; o.userData.own = true; o.userData.txt0 = el.innerHTML; } });
}
function flRename(root, fn) {
  root.traverse((o) => {
    if (!o.isCSS2DObject) return;
    o.userData.txt0 ??= o.element.innerHTML;
    o.element.innerHTML = o.userData.txt0.replace(/(\d+)F/g, (m, n) => `${fn(+n)}F`);
  });
}
function distSet(on) {
  flInit();
  if (on && !FL.dist) {
    FL.dist = new THREE.Group();
    FL.dist.position.y = 2 * H;
    for (const o of FL.east) FL.dist.add(o.clone(true));
    FL.up.add(FL.dist);
    cloneTags(FL.dist);
    FL.dist.traverse((o) => o.isCSS2DObject && (o.userData.txt0 = o.element.innerHTML = o.element.innerHTML.replace(/(\d+)F/g, (m, n) => `${+n + 2}F`))); // 1F/2F → 3F/4F
  }
  if (FL.dist) setVis0(FL.dist, on);
  for (const o of FL.roofHide) setVis0(o, !on);
  for (const o of TRAY_API.parts ?? []) setVis0(o, !on);
  if (!on) TRAY_API.pipes?.();
  flRename(FL.up, (n) => (n >= 3 ? n + FL.k : n));
}
function floorsSet(k, n = null) {
  flInit();
  k = Math.max(0, k | 0);
  const was = FL.shownU ?? 0;
  while (FL.mid.length < k) {
    const i = FL.mid.length, g = new THREE.Group();
    g.position.y = (i + 1) * H;
    for (const o of FL.f2) g.add(o.clone(true));
    g.userData.odu = FL.f2odu.map((k) => (k >= 0 ? g.children[k] : null)); // 这层的两台外机
    world.add(g);
    cloneTags(g);
    g.traverse((o) => o.isCSS2DObject && (o.userData.txt0 = o.element.innerHTML = o.element.innerHTML.replace(/2F/g, `${3 + i}F`).replace(/20(\d)/g, `${3 + i}0$1`)));
    FL.mid.push(g);
  }
  FL.mid.forEach((g, i) => setVis0(g, i < k));
  // 11-19 用户：S75G 配套数量加一个外机系统要看得到——每层 2 台，按台数显示（第 5 套只出 1 台），新出来的那台从上面落下来、闪蓝光
  const extra = n == null ? k * 2 : Math.max(0, n - 4);
  let idx = 0;
  FL.mid.forEach((g, i) => (g.userData.odu ?? []).forEach((u) => { if (!u) return; const show = i < k && idx < extra; if (show && idx >= was && FL.shownU != null) rowPop(u, true, { glow: [1.3, 1.6, 1.3] }); else setVis0(u, show); idx++; }));
  FL.shownU = extra;
  FL.up.position.y = k * H;
  FL.k = k;
  flRename(FL.up, (n) => (n >= 3 ? n + k : n));
  return k;
}
// 线按比例长出来（TubeGeometry 径向 8 段，每段 48 个索引）
const growTube = (g, f) => g.traverse((m) => { if (m.isMesh) { const ring = (m.geometry.parameters?.radialSegments ?? 8) * 6; m.geometry.setDrawRange(0, Math.round((m.geometry.index.count / ring) * f) * ring); m.visible = f > 0; } });
if (CAB_ROOM) {
  MT.power.color.set("#1d1f22"); // 11-17 用户：演示里的电源线用黑色，不用红色（只在方案库集中控制里改）
  const cb = CABS[CABS.length - 1].g, bx = cb.position.x, bz = cb.position.z - CD / 2, h = RY + 0.12;
  const line = (pts, parent) => parent.add(new THREE.Mesh(new THREE.TubeGeometry(bend(pts, 0.12), 240, 0.013, 8), ROOM_PWR.oduM));
  // 从配电室某台柜背后出线：落到地面 → 沿柜背后走线道往北 → 出配电室到屋面后沿 → 往东（外机后面）
  const fromRoom = (c, k, lane) => { const xr = ROOM.gap - k * 0.04; return [[c.x, c.y, c.z], [xr, c.y, c.z], [xr, h + k * 0.04, c.z], [xr, h + k * 0.04, lane]]; };
  // 飞奕配电柜的电源：配电室中间那台柜 → 屋面后沿 → 柜子背后（推荐产品里「配电室取电」那一步长出来）
  { const lane = -D / 2 + 0.42, p = fromRoom(ROOM.cabs[2], 0, lane), hh = p[3][1];
    const pts = [...p, [bx, hh, lane], [bx, hh, bz - 0.02], [bx, RY + STAND + 0.15, bz - 0.02]];
    // 11-17 用户：强化线的效果——这根比外机电源线粗一圈，自己的材质（取电时发橙光），沿线有电流光点
    ROOM_LINE.add(new THREE.Mesh(new THREE.TubeGeometry(bend(pts, 0.12), 240, 0.018, 10), ROOM_PWR.m));
    ROOM_PWR.dots = flow(bend(pts, 0.12), "#fff2a8", 0.3, 0.28);
    ROOM_PWR.dots.pts.visible = false;
    ROOM_PWR.geoOut = ROOM_LINE.children[0].geometry;
    ROOM_PWR.ptsHead = [...p, [bx, hh, lane]]; // 室外壁挂时这根线重接（roofCabFit → termRoute），前面这段不变
    ROOM_PWR.dotsOut = ROOM_PWR.dots;
    const c4 = ROOM.cabs[4], F = ROOM.fei, yl = RY + 0.14, xg = ROOM.gap - 0.02, xin = F.x + 0.22, zin = F.z - CD / 2 + 0.1, zl = F.z + 0.04;
    const z4 = F.z + 0.3; // 11-18 用户（参考 41）：从旁边那台柜子底部出线，贴着地面直接到飞奕配电柜底部，不走桥架
    const pin = [[c4.x + 0.2, RY + 0.5, z4], [c4.x + 0.2, yl, z4], [xin, yl, z4], [xin, yl, zin], [xin, F.y + 0.02, zin]];
    ROOM_PWR.geoIn = new THREE.TubeGeometry(bend(pin, 0.08), 240, 0.018, 10);
    ROOM_PWR.dotsIn = flow(bend(pin, 0.08), "#fff2a8", 0.3, 0.28);
    ROOM_PWR.dotsIn.pts.visible = false; }
  world.add(ROOM_LINE);
  // 屋面外机的电源：配电室北边两台柜 → 屋面后沿、从外机后面走 → 每台外机背面（原来就有，一直显示）
  const ODU_LINE = new THREE.Group();
  [5, 4, 7, 6].forEach((sIdx, i) => {
    const P = oduPos(S.odu[sIdx]), lane = -D / 2 + 0.3 - i * 0.045, p = fromRoom(ROOM.cabs[i < 2 ? 3 : 4], i + 1, lane), hh = p[3][1];
    line([...p, [P.x + 0.3, hh, lane], [P.x + 0.3, hh, P.z - 0.38], [P.x + 0.3, RY + 0.45, P.z - 0.38]], ODU_LINE);
  });
  ODU_LINE.userData.libKeep = true;
  world.add(ODU_LINE);
  // 11-18 用户：屋面上的黑色电源线用桥架包起来（参考 参考/36、37：镀锌钢板封闭桥架，架在矮支架上，中间没有隔断）。
  //   走法照线：配电室柜背后那段（南北向）→ 屋面后沿（东西向）→ 分到每台外机背后、飞奕配电柜背后的短支线；拐角处直角对接。
  //   配电室取电时（ROOM_PWR.hot）整个桥架降到 10% 透明、外机那几根黑线也淡下去，只突出取电那根线（11-18 用户）。
  //   配套数量里跟着外机台数、柜子一起重摆（TRAY_API.build，main.js libRow 调）。
  { const TRAY = new THREE.Group();
    TRAY.userData.libKeep = true;
    world.add(TRAY);
    const M = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, transparent: true, opacity: 1 });
    const zinc = M("#c3c9cf", 0.38, 0.6), lid = M("#cfd4d9", 0.35, 0.55), legM = M("#8d949b", 0.5, 0.4), plateM = M("#a9b0b7", 0.45, 0.5);
    const trM = M("#7d7b75", 0.95, 0), trWallM = M("#8f8c84", 0.95, 0);
    const MASK_M = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    ROOM_PWR.trayMats = [zinc, lid, legM, plateM, trM, trWallM];
    const y0 = RY + 0.07, y1 = h + 5 * 0.04 + 0.05, H = y1 - y0, T = 0.008;
    // 一段直桥架：沿 x（ax = "x"）或沿 z，从 a 到 b，宽 W，中心线在另一个坐标 c
    const run = (ax, a, b, c, W) => {
      const L = Math.abs(b - a), m = (a + b) / 2, at = (u, v, y) => (ax === "x" ? [u, y, v] : [v, y, u]), sz = (l, hh, w) => (ax === "x" ? [l, hh, w] : [w, hh, l]);
      if (L < 0.02) return;
      const bx = (l, hh, w, u, v, y, Mt) => box(...sz(l, hh, w), Mt, at(u, v, y), TRAY);
      if (TRAY_API.mode === "trench") {
        // 11-19 用户：盖子和室外壁挂的结构墙穿模——通到飞奕配电柜的那条支沟停在墙背后，这条上的盖板不掀
        let A0 = Math.min(a, b), B0 = Math.max(a, b);
        const WL = TRAY_API.wall, nearWall = !!WL?.visible && ax === "z" && Math.abs(c - WL.position.x) < 0.8;
        if (nearWall) B0 = Math.min(B0, WL.position.z - 0.12 - 0.03);
        if (B0 - A0 < 0.02) return;
        const m2 = (A0 + B0) / 2;
        const dd = 0.36, yb = RY - dd, Wt = W + 0.06, Lx = B0 - A0 + Wt; // 两头各多出半个宽度，拐角接上
        bx(Lx, 0.02, Wt, m2, c, yb, trM); // 沟底
        for (const sg of [-1, 1]) bx(Lx, dd, 0.03, m2, c + sg * (Wt / 2 + 0.015), yb + dd / 2, trWallM); // 沟壁
        const mk = bx(Lx, 0.002, Wt + 0.06, m2, c, RY + 0.002, MASK_M); // 开口遮罩（先画，写模板）
        mk.renderOrder = -1;
        const n = Math.max(1, Math.round(Lx / 0.6)), pl = Lx / n, pw = Wt + 0.06;
        for (let k = 0; k < n; k++) {
          const u = m2 - Lx / 2 + pl * (k + 0.5), pt = bx(pl - 0.012, 0.012, pw, u, c, RY + 0.006, lid);
          if (k % 4 === 1 && !nearWall) { // 可开启：这块掀起来，看得到沟里分层敷设的线
            const A = 1.15, hv = c - pw / 2; // 11-19 用户：盖子反了——铰边换到另一侧，往另一边掀
            if (ax === "x") { pt.rotation.x = -A; pt.position.z = hv + Math.cos(A) * pw / 2; } else { pt.rotation.z = A; pt.position.x = hv + Math.cos(A) * pw / 2; }
            pt.position.y = RY + 0.006 + Math.sin(A) * pw / 2;
          }
        }
        return;
      }
      bx(L, T, W, m, c, y0, zinc); // 槽底
      bx(L, H, T, m, c - W / 2, y0 + H / 2, zinc); // 两侧
      bx(L, H, T, m, c + W / 2, y0 + H / 2, zinc);
      bx(L + 0.02, T, W + 0.03, m, c, y1 + T / 2, lid); // 盖板（整根，中间不分段）
      const n = Math.max(1, Math.round(L / 1.6));
      for (let k = 0; k <= n; k++) {
        const u = Math.min(a, b) + (L * k) / n;
        bx(0.04, 0.05, W + 0.08, u, c, RY + 0.025, legM); // 支架横担（在桥架下面）
        if (k > 0 && k < n) for (const s of [-1, 1]) bx(0.07, H * 0.8, 0.004, u, c + s * (W / 2 + 0.004), y0 + H / 2, plateM); // 侧面连接片（在外面）
      }
    };
    const zs = [-D / 2 + 0.42, ...[0, 1, 2, 3].map((i) => -D / 2 + 0.3 - i * 0.045)], zLo = Math.min(...zs) - 0.07, zHi = Math.max(...zs) + 0.07, zc = (zLo + zHi) / 2, W = zHi - zLo;
    const xr = ROOM.gap, xLo = xr - 5 * 0.04 - 0.07, xHi = xr + 0.07, xc = (xLo + xHi) / 2, Wx = xHi - xLo;
    const czMax = Math.max(...ROOM.cabs.map((c) => c.z));
    let tagObj = null;
    // layout：rows [{ z: 这一排外机中心 z, xs: [外机中心 x…] }]，cabs [{ x, z: 柜背 z }]，cabFront：柜子是不是摆在外机前面一排（配套数量）
    const build = ({ rows, cabs, cabFront, room }) => {
      for (const o of [...TRAY.children]) { o.removeFromParent(); o.geometry?.dispose(); if (o.isCSS2DObject) o.element.remove(); }
      if (room) run("x", xLo, room.x1, room.z, 0.18); // 室内取电：配电室里沿北墙那段，走线道 → 飞奕配电柜脚下
      run("z", czMax + 0.1, zLo, xc, Wx); // 配电室柜背后 → 屋面后沿
      const allX = rows.flatMap((r) => r.xs), xEast = Math.max(...allX) + 0.3 + 0.08;
      run("x", xLo, xEast, zc, W); // 屋面后沿（东西向）
      rows.forEach((r, i) => {
        if (i === 0) { for (const x of r.xs) run("z", zHi, r.z - 0.38 + 0.05, x + 0.3, 0.12); return; } // 第一排：从后沿直接分支线
        // 后面几排：从后沿在这一排西头往前走一段，再沿这一排背后横着走，分到每台
        const zr = r.z - 0.75, xw = Math.min(...allX) - 0.85; // 竖着那段走在所有外机的西边外侧，不穿过前面几排的外机（11-18 bug：原来贴着这一排最西那台走，会穿过前面整排的外机）
        run("z", zHi, zr + 0.06, xw, 0.14);
        run("x", xw - 0.07, Math.max(...r.xs) + 0.38, zr, 0.14);
        for (const x of r.xs) run("z", zr + 0.07, r.z - 0.38 + 0.05, x + 0.3, 0.12);
      });
      const WL = TRAY_API.wall, wallOn = !!WL?.visible;
      TRAY.position.z = wallOn ? 0.05 : 0; // 11-19 用户：壁挂时后墙加高了，桥架离墙留一点缝 // 11-19 用户：室外壁挂时桥架到墙背面就行，不穿过墙
      if (!cabFront && !wallOn) for (const c of cabs) run("z", zHi, wallOn && Math.abs(c.x - WL.position.x) < 0.8 ? WL.position.z - 0.12 - 0.06 : c.z + 0.05, c.x, 0.12); // 飞奕配电柜在外机这一排：从后沿分支线
      else if (cabs.length) { // 配套数量：柜子在最前面一排——从后沿东头往前走，再沿柜背横着走，分到每台柜
        const zcb = Math.min(...cabs.map((c) => c.z)) - 0.25, xe = xEast + 0.25;
        run("x", xEast - 0.08, xe + 0.07, zc, W);
        run("z", zHi, zcb + 0.07, xe, 0.14);
        run("x", Math.min(...cabs.map((c) => c.x)) - 0.07, xe + 0.07, zcb, 0.14);
        for (const c of cabs) run("z", zcb + 0.07, c.z + 0.05, c.x, 0.12);
      }
      tagObj = tag(TRAY, "电缆桥架", [xLo + 2, y1 + 0.25, zHi], "tag tag-dim", 30);
    };
    const units0 = [5, 4, 7, 6].map((sI) => oduPos(S.odu[sI]));
    const DEFAULT = { rows: [{ z: units0[0].z, xs: units0.map((P) => P.x) }], cabs: BILL_ROOM ? [] : [{ x: bx, z: bz - 0.02 }], cabFront: false };
    const DEF_IN = { ...DEFAULT, cabs: [] }; // 11-18 用户：桥架进配电室就一条，不再加支线
    TRAY_API.build = (lay) => ((TRAY_API.last = lay), build(lay ?? (INDOOR.on ? DEF_IN : DEFAULT)), TRAY_API.pipes());
    // 无桥架（参考 43，11-19 用户）：桥架整组藏掉，屋面上每根线（配电室电源线、外机电源线、外机端子线）外面套一根镀锌钢管，管子顺着线走
    const steel = M("#9aa3ab", 0.35, 0.75), PIPE = new THREE.Group();
    ROOM_PWR.trayMats.push(steel); // 取电、接端子时和桥架一样淡到 10%，看得到管里的线
    PIPE.userData.libKeep = true;
    TRAY_API.pipeGroup = PIPE;
    world.add(PIPE);
    // 参考 44 的四种通讯线通道（11-19 用户）：share 借动力缆桥架（三样同槽，现在这套）/ ref 借冷媒管桥架（桥架只放通讯线，电源线另穿钢管）/
    //   trench 走电缆沟（桥架换成屋面上可开启的电缆沟，动力电缆、通讯线分层）/ pipe 走钢管（没有桥架，每根线各穿钢管）
    TRAY_API.mode = "share";
    TRAY_API.parts = [TRAY, ODU_LINE]; // 分布：屋面外机都挪走了，桥架和屋面外机电源线一起藏
    const LBL = { share: "动力缆 + 冷媒管 + 通讯线（同一桥架）", ref: "冷媒管桥架（单独，借给通讯线）", trench: "电缆沟（可开启）· 动力电缆、通讯线分层", pipe: "" };
    TRAY_API.pipes = () => {
      for (const o of [...PIPE.children]) { o.removeFromParent(); o.geometry?.dispose(); if (o.isCSS2DObject) o.element.remove(); }
      const md = TRAY_API.mode;
      TRAY.visible = md !== "pipe";
      // 电缆沟：动力电缆敷在沟里；借冷媒管桥架（11-19 用户）：电源线不进桥架，单独走钢管——整组抬到桥架外面（往上、往前各 0.3 m），外面套钢管
      ODU_LINE.position.set(0, md === "trench" ? -0.34 : 0, 0); // 外机自己的电源线：电缆沟时敷在沟里；配电室 → 飞奕配电柜那根由 termRoute 按路径算（不整组挪，免得和柜底脱开）
      zinc.color.set(md === "trench" ? "#8a8984" : "#c3c9cf"); // 电缆沟：水泥沟壁、盖板
      lid.color.set(md === "trench" ? "#a39f96" : "#cfd4d9");
      if (tagObj) tagObj.element.textContent = LBL[md] ?? "电缆桥架";
      // 11-19 用户：钢管只到墙底 / 柜脚 / 配电室门口就断开，出来的是线自己顺着墙接进柜子；借冷媒管桥架只有电源线那一根钢管，室内借冷媒管不要钢管
      const segs = [];
      if (!INDOOR.on && (md === "ref" || md === "pipe") && ROOM_PWR.pipePts) segs.push([ROOM_PWR.pipePts, 0.035, "pwr"]);
      if (md === "pipe") {
        // 11-19 用户：无桥架时飞奕配电柜 → 外机的端子线是裸露在外面的，不穿钢管；钢管只给配电室出来的电源线，两者区分开
        // 11-19 用户：室内（飞奕配电柜在配电室里）时，4 根端子通讯线从外机那排一起进配电室，共穿一根钢管（干线），到配电室北墙为止
        if (INDOOR.on && TERM.lines.length && TERM.lines.every((w) => w.pipePts?.length === 4)) { // 室内那套走法的点（刚切过来还没重接时跳过，免得报错）
          const P0 = TERM.lines.map((w) => w.pipePts), yC = P0.reduce((a, p) => a + p[1][1], 0) / P0.length, zC = P0.reduce((a, p) => a + p[1][2], 0) / P0.length, xC = P0.reduce((a, p) => a + p[2][0], 0) / P0.length;
          const xE = Math.max(...P0.map((p) => p[0][0])) + 0.05, zE = P0[0][3][2];
          segs.push([[[xE, yC, zC], [xC, yC, zC], [xC, yC, zE]], 0.05, "term"]);
          for (const p of P0) segs.push([[p[0], [p[0][0], p[0][1], zC]], 0.016, "term"]); // 每台外机下来的那一小段各自穿一根细管接到干线上
        }
        // 11-19 用户：外机自己的电源线不穿钢管（裸露），只有配电室取电到飞奕配电柜那根穿钢管，做对比
      }
      PIPE.visible = segs.length > 0;
      PIPE.position.copy(ODU_LINE.position).multiplyScalar(0);
      if (!PIPE.visible) return;
      for (const [pp, r, kind] of segs) { const pm = new THREE.Mesh(new THREE.TubeGeometry(Array.isArray(pp) ? bend(pp, 0.05) : pp, 160, r, 10), steel); pm.userData.kind = kind; PIPE.add(pm); }
      const t0 = tag(PIPE, md === "pipe" ? "钢管：配电室 → 飞奕配电柜的取电线（外机电源线、外机端子线明敷，不穿钢管）" : "电源线走钢管", [xLo + 2, y1 + (md === "pipe" ? 0.25 : 0.55), zHi], "tag tag-dim", 30);
      void t0;
    };
    build(DEFAULT); }
  CAB_LINES.forEach((o) => setVis0(o, false)); // 原来飞奕配电柜 → 各台外机的电源线：方案库集中控制里不要（外机不接飞奕配电柜）
  CABS[CABS.length - 1].label.element.firstChild.textContent = BILL_ROOM ? "配电柜（计量） " : "飞奕配电柜 ";
}
// 30W 开关电源（11-17 用户：A03 旁边配一个 30W 开关电源，底部接电源，顶部接 A03 顶部电源）——只在方案库集中控制（lib=1）
//   卡在 A03FG 左边同一根导轨上；底部两根黑线往下进下方线槽（配电室来的 220V），顶部红 / 蓝两根往上绕过来插进 A03FG 顶部电源插头（替掉 A03FG 原来往上进线槽的那两根）
// 外机端子线（11-18 用户：接外机总线改为接外机端子；线不从外机前面走，是从飞奕配电柜底部出来接上去的；一个一个接，参考 参考/38.png）
//   只在方案库集中控制（lib=1）：每台屋面外机背面装一个通讯端子（黑色小盒），一根线从配电柜底部 → 落到屋面 → 往后到外机背后 → 沿外机背后往东 → 往上接进端子
const TERM = { lines: [], boxes: [] };
const termName = (o) => oduName(o);
if (CAB_ROOM) {
  const cb = CABS[CABS.length - 1].g, black = mat("#1d1f22", { rough: 0.5 }), cols = ["#f2b705", "#7cc242", "#2a9bff", "#e8453c"];
  cb.updateMatrixWorld(true);
  [5, 4, 7, 6].forEach((sI, i) => {
    const o = S.odu[sI], P = oduPos(o), tz = P.z - 0.375, tx = P.x - 0.35, ty = RY + 1.05;
    const tb = box(0.07, 0.05, 0.025, black, [tx, ty, tz - 0.012]); // 外机背面的通讯端子
    tb.userData.libKeep = false;
    TERM.boxes.push(tb);
    const st = cb.localToWorld(new THREE.Vector3(-0.2 + i * 0.05, 0.02, -CD / 2 + 0.08)); // 配电柜底部出线口
    const zb = tz - 0.05 - i * 0.025, yb = RY + 0.05 + i * 0.012;
    const pts = [[st.x, st.y, st.z], [st.x, yb, st.z], [st.x, yb, zb], [tx, yb, zb], [tx, ty - 0.03, zb], [tx, ty - 0.03, tz - 0.025]];
    const path = bend(pts, 0.06), geo = new THREE.TubeGeometry(path, 200, 0.009, 8); // 11-19 用户：细一点
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.5, emissive: cols[i], emissiveIntensity: 0 }));
    world.add(m);
    // 室内取电那条（同一根线换路径；从外机这头长到配电室那头）
    const F = ROOM.fei, yT = RY + 0.095 + i * 0.012, zT = -D / 2 + 0.42 + 0.07 - 0.03 - i * 0.02, xL = ROOM.gap - 0.27 + 0.03 + i * 0.02, zR = F.z - 0.06 + i * 0.02;
    const sx = F.x - 0.2 + i * 0.05, sz = F.z - CD / 2 + 0.08;
    const pin = [[tx, ty - 0.03, tz - 0.025], [tx, ty - 0.03, zb], [tx, yT, zb], [tx, yT, zT], [xL, yT, zT], [xL, yT, zR], [sx, yT, zR], [sx, yT, sz], [sx, F.y + 0.02, sz]];
    const gIn = new THREE.TubeGeometry(bend(pin, 0.06), 400, 0.016, 8);
    TERM.lines.push({ m, n: geo.index.count, o, tb, name: termName(o), gOut: geo, gIn, rt: { i, tx, ty, tz, zb, yb } });
  });
  // 柜里那一段（参考 参考/39.png）：4 根线从柜底进线口上来，沿柜里右侧往上，拐到 A03FG 下面，接进 A03FG 底部总线端子；颜色和外面同一根对应
  const a03 = CABS[CABS.length - 1].gwList.find((x) => x.id === "A03FG"), B0 = a03.base;
  TERM.inner = [];
  cols.forEach((c, i) => {
    const xe = -0.2 + i * 0.05, zw = -CD / 2 + 0.07 + i * 0.004, xr = CW / 2 - 0.07 - i * 0.012, yt = B0.y - 0.06 - i * 0.008;
    const tx = B0.x + (-6 + i * 4) * 0.001, tz = B0.z + (31 + i * 14) * 0.001;
    const pts = [[xe, 0.0, zw], [xe, 0.07 + i * 0.01, zw], [xr, 0.07 + i * 0.01, zw], [xr, yt, zw], [tx, yt, zw], [tx, B0.y - 0.004, tz]];
    const geo = new THREE.TubeGeometry(bend(pts, 0.025), 200, 0.0035, 6);
    const m = new THREE.Mesh(geo, TERM.lines[i].m.material);
    cb.add(m);
    TERM.inner.push({ m, n: geo.index.count });
  });
}
const BILL_AT = {};
if (BILL_ROOM) {
  const cb = CABS[CABS.length - 1], g = cb.g, k = CW / 600;
  setTimeout(() => { // 等 A03FG、开关电源、端子线都建好、别的初始化（总线那段）跑完再藏
    const a03 = cb.gwList.find((x) => x.id === "A03FG");
    if (a03) { gwSet(a03, false); a03.wires = []; }
    if (PSU30.m) PSU30.m.visible = false;
    for (const w of TERM.lines) (w.m.visible = false), (w.tb.visible = false);
  }, 0);
}
const termGrow = (f, inner = f) => { TERM.lines.forEach((w) => wireGrow(w, f)); (TERM.inner ?? []).forEach((w) => wireGrow(w, inner)); };
if (CAB_ROOM) queueMicrotask(() => { const a03 = CABS[CABS.length - 1].gwList.find((x) => x.id === "A03FG"); if (ROOF_BUS?.wire) { ROOF_BUS.wire.m.visible = false; a03.wires = a03.wires.filter((w) => w !== ROOF_BUS.wire); } });
const PSU30 = { m: null, wires: [] };
if (CAB_ROOM) {
  const cb = CABS[CABS.length - 1], a03 = cb.gwList.find((x) => x.id === "A03FG"), g = cb.g;
  const k = CW / 600, plateZ = -CD / 2 + 18 * k, inDuct = plateZ + 34 * k, ductDown = CH / 2 + (-55 + 20) * k - 0.001;
  const P = a03.base.clone().add(new THREE.Vector3(-0.07, 0, 0)); // A03FG 宽 29 mm，左边隔 40 mm
  const m = PRODUCTS.find((x) => x.id === "30W开关电源").build();
  m.scale.setScalar(0.001);
  m.position.copy(P);
  g.add(m);
  PSU30.m = m;
  const at = (q, x, y, z) => [q.x + x * 0.001, q.y + y * 0.001, q.z + z * 0.001];
  const mk = (pts, color, r = 0.0012) => { const geo = new THREE.TubeGeometry(bend(pts, 0.006), 60, r, 6); const mesh = new THREE.Mesh(geo, (WIRE_M[color] ??= mat(color, { rough: 0.5 }))); g.add(mesh); return { m: mesh, n: geo.index.count }; };
  // 底部进线（L / N）：从电源底部往下进线槽
  [-6, 6].forEach((x, i) => PSU30.wires.push({ grp: "开关电源进线", ...mk([at(P, x, 2, 30), at(P, x, -10, 30), at(P, x + (i ? 2 : -2), -24, 22), [P.x + (x + (i ? 2 : -2)) * 0.001, ductDown, inDuct]], i ? "#2457c5" : "#8a4b2a") }));
  // 顶部出线 24V（+ / −）：往上出、往右拐、下到 A03FG 顶部电源插头（A03FG 插头在它顶上 x ±3、y 130、z 32）
  const B = a03.base;
  [-5, 5].forEach((x, i) => PSU30.wires.push({ grp: "电源", ...mk([at(P, x, 92, 30), at(P, x, 150 + i * 5, 30), at(B, -3 + i * 6, 150 + i * 5, 32), at(B, -3 + i * 6, 132, 32)], i ? "#2457c5" : "#c8302b") }));
  // A03FG 原来往上进线槽的电源线换成上面这两根
  a03.wires.filter((w) => w.grp === "电源").forEach((w) => { w.m.removeFromParent(); });
  a03.wires = a03.wires.filter((w) => w.grp !== "电源").concat(PSU30.wires);
  tag(g, "30W 开关电源", [P.x, P.y + 0.13, P.z + 0.06], "tag tag-dim", 6);
}
// 屋面配电柜 A03FG 的 X3Y3 总线：从离柜子最近的屋面外机（3F-B）通讯端子引一根总线进柜（参考 参考/27.png，预警动画里重点演示）
//   外机正面左下配管口 → 往前出 → 落到屋面 → 向西走到柜子底下 → 从柜底沿左侧上来 → 沿 A03FG 下方横线槽 → 上到 A03FG 底部 X3Y3 端子
const ROOF_BUS = (() => {
  const cb = CABS[CABS.length - 1], g = cb.g, a02 = cb.gwList.find((x) => x.id === "A03FG"); // 变量名沿用，现在接的是 A03FG
  g.updateMatrixWorld(true);
  const c = g.getWorldPosition(new THREE.Vector3()), d2 = (o) => (oduPos(o).x - c.x) ** 2 + (oduPos(o).z - c.z) ** 2;
  const o = S.odu.filter(onRoof).reduce((a, b) => (d2(a) <= d2(b) ? a : b)), P = oduPos(o);
  const k = CW / 600, inDuct = -CD / 2 + 52 * k, ductY = CH / 2 - 55 * k, top = CH / 2 + (-55 + 20) * k - 0.001, sx = -250 * k, xx = a02.base.x;
  const L = (x, y, z) => g.worldToLocal(new THREE.Vector3(x, y, z)).toArray();
  const p2 = L(P.x - 0.42, RY + 0.04, P.z + 0.55);
  const zf = -CD / 2 + 84 * k; // 柜内这段走在线槽盖板外面，演示时看得见
  const pts = [L(P.x - 0.42, RY + 0.2, P.z + 0.385), L(P.x - 0.42, RY + 0.2, P.z + 0.55), p2, [sx, p2[1], p2[2]], [sx, p2[1], zf], [sx, ductY, zf], [xx, ductY, zf], [xx, a02.base.y - 0.004, zf]]; // zf 正好对着 A03FG 底部第二组端子（X3Y3）
  const curve = bend(pts, 0.04);
  const m = new THREE.MeshStandardMaterial({ color: "#2b2f33", roughness: 0.5, emissive: "#ff9a1f", emissiveIntensity: 0 });
  const geo = new THREE.TubeGeometry(curve, 160, 0.0042, 6);
  const mesh = new THREE.Mesh(geo, m);
  g.add(mesh);
  const wire = { grp: "外机总线", m: mesh, n: geo.index.count };
  a02.wires.push(wire); // 跟着 A03FG 一起藏 / 显示
  const dots = flow(bend(pts.map((p) => g.localToWorld(new THREE.Vector3(...p)).toArray()), 0.04), "#ffd34d", 0.22, 0.05);
  dots.pts.visible = false;
  const name = oduName(o);
  const odTag = tag(world, `${name} · 通讯端子 <b>X Y</b>`, g.localToWorld(new THREE.Vector3(...pts[0])).add(new THREE.Vector3(0, 0.22, 0.05)).toArray(), "tag tag-main tag-keep");
  const gwTag = tag(g, `X3Y3 ← <b>${name}</b>`, [xx - 0.06, a02.base.y + 0.01, a02.base.z + 0.07], "tag tag-main tag-keep");
  odTag.visible = gwTag.visible = false;
  // X3Y3 端子高亮框
  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.03), new THREE.MeshBasicMaterial({ color: "#ff9a1f", transparent: true, opacity: 0, depthWrite: false }));
  ring.position.set(xx, a02.base.y + 0.004, a02.base.z + 0.068);
  ring.renderOrder = 30; // 柜内器件走透明队列（renderOrder 23），高亮框排在后面才不被盖住
  g.add(ring);
  let hot = false;
  return {
    o, name, wire, odTag, gwTag, ring, pts, g,
    set hot(v) { hot = v; dots.pts.visible = v; m.color.set(v ? "#ff8a1f" : "#2b2f33"); if (!v) { m.emissiveIntensity = 0; ring.material.opacity = 0; odTag.visible = gwTag.visible = false; } },
    tick(dt) {
      if (!hot) return;
      const b = 0.5 + 0.5 * Math.sin(performance.now() / 140);
      m.emissiveIntensity = 0.35 + 0.65 * b;
      ring.material.opacity = 0.25 + 0.5 * b;
      dots.update(dt, 0.7, false);
    },
  };
})();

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
  const F = (SYSF[o.s] = { gas: { value: 0 }, liq: { value: 0 }, on: { value: 0 } });
  const gasM = flowMat(MT.gas, F.gas, F.on), liqM = flowMat(MT.liq, F.liq, F.on);
  pipe(trunk, 0.035, gasM);
  pipe(off(trunk), 0.022, liqM);
  return us.map((u) => {
    const cx = unitX(u.j), tee = [cx, yp, sy.lane], end = [cx, yp, endZ];
    pipe([tee, end], 0.035, gasM);
    pipe(off([tee, end]), 0.022, liqM);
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
const OLD_CAB_AT = world.children.length; // 方案库里藏掉这一组（1F 西墙的旧控制柜、云平台牌、上屋面的线），用屋面配电柜里的 A03FG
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
const OLD_CAB = world.children.slice(OLD_CAB_AT);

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
// turn：方案库动画里指定往哪边绕（"left" / "right"），镜头沿弧线从那一侧绕过去，不走直线（11-18 用户：取电 → 接外机端子改成往左转）
function fly(target, pos, { turn, over, orbit, dur } = {}) {
  if (globalThis.__flyLog) globalThis.__flyLog.push(String(new Error().stack).split(String.fromCharCode(10)).slice(2, 5).map((l) => l.trim()).join(' < ')); // 调试：记下谁在动镜头
  if (globalThis.__flySkip?.()) { if (SUBJUMP.from >= 0) SUBJUMP.fly = [target, pos, { turn, over, orbit, dur }]; return; } // 带上镜头参数，到了那一步按原样飞（11-19：原来丢了 orbit，变成直线甩过去） // 跳到小步骤时：跳过的镜头记下最后一个，到了那一步再飞
  anim = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, dur: 0.9 };
  // 方案库里远距离换镜头（例如 推荐产品 柜里特写 → 配套数量 屋面全景）：不走直线，先往后退出来、抬高，再落到新位置，免得镜头穿过柜子、外机（11-12 用户：穿模）
  const d = anim.p0.distanceTo(pos);
  if (LIB.open && !DEMO.on && d > 2.5) { // 只在换块时走弧线；动画里的镜头照原样直飞（11-13：动画里也走弧线会一顿一顿）
    const back = anim.p0.clone().sub(anim.t0).setY(0);
    if (back.lengthSq() < 1e-6) back.set(0, 0, 1);
    back.normalize();
    anim.c = anim.p0.clone().lerp(pos, 0.5).addScaledVector(back, Math.min(5, d * 0.35));
    anim.c.y = Math.max(anim.p0.y, pos.y) + Math.min(6, 1.5 + d * 0.3);
    anim.dur = Math.min(1.6, 0.9 + d * 0.03);
  }
  if (LIB.open && DEMO.on && DEMO.only) { anim.dur = Math.min(2.4, 1.3 + d * 0.06); anim.smooth = true; } // 方案库动画里的镜头：按距离 1.3～2.4 秒，缓入缓出
  if (orbit) {
    // 11-18 用户：接外机端子 → 装 A03FG 转得晃眼——改成绕目标平稳转过去：看的点直线移过去，镜头相对看的点按球坐标（方位、仰角、距离）缓入缓出插值
    const sph = (o) => { const r = o.length(); return { r, th: Math.atan2(o.x, o.z), ph: Math.acos(Math.min(1, Math.max(-1, o.y / r))) }; };
    const a = sph(anim.p0.clone().sub(anim.t0)), b = sph(pos.clone().sub(target));
    let dth = b.th - a.th; while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI; // 走近的那一边
    if (orbit === "west" && dth > 0) dth -= 2 * Math.PI; // 指定从西边（往左）绕
    if (orbit === "east" && dth < 0) dth += 2 * Math.PI;
    anim.orbit = { a, b, dth };
    anim.dur = dur ?? 3.6;
    anim.smooth = true;
  } else if (over) {
    // 从楼顶上空翻过去：中间点在两端中点正上方，高度比两端都高 6 m，3.4 秒缓入缓出（11-18 用户：2→3 转得太晃眼）
    anim.c = anim.p0.clone().lerp(pos, 0.5);
    anim.c.y = Math.max(anim.p0.y, pos.y) + 6;
    anim.dur = 3.4;
    anim.smooth = true;
  } else if (turn) {
    // 从当前镜头看出去的左 / 右：right = 视线 × 上；往那一侧、往上各偏一段，作为弧线的中间点
    const fwd = anim.t0.clone().sub(anim.p0).setY(0).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const side = turn === "left" ? -1 : 1;
    anim.c = anim.p0.clone().lerp(pos, 0.5).addScaledVector(right, side * Math.max(4, d * 0.7));
    anim.c.y = Math.max(anim.p0.y, pos.y) + 2;
    anim.dur = Math.min(3.2, 1.8 + d * 0.06);
  }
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
const NO_HOVER = new URLSearchParams(location.search).has("lib"); // 11-19 用户：场景太卡——方案库里去掉鼠标悬停和房间空调联动（不做射线检测、不出悬停提示）
renderer.domElement.addEventListener("pointermove", (e) => {
  if (NO_HOVER) return;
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
  if (p?.type === "pcab") {
    const cb = CABS[p.k];
    cb.open = !cb.open;
    cb.hold = !cb.open; // 手动关门：镜头没离开前不再自动开
    if (cb.open) {
      cb.g.updateMatrixWorld(true);
      const at = cb.g.localToWorld(new THREE.Vector3(0.12, CH / 2, 0));
      const out = cb.g.localToWorld(new THREE.Vector3(0.3, CH / 2 + CH * 0.1, CD / 2 + Math.max(2.1, CH * 1.45) * Math.tan(THREE.MathUtils.degToRad(20)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
      fly(at, out);
    }
    log(`${cb.label.element.firstChild.textContent.trim()}${cb.open ? "已打开" : "已关闭"}`);
    render();
    return;
  }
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
const FAULT_C = new THREE.Color("#FE6264"), SEEN_C = new THREE.Color("#FFA4C9"), HEAT_C = new THREE.Color("#ff8a3d");
const SMS_PHONE = "138****6721"; // 示意号码
const DEMO = { on: false, s: -1, heat: 0, tick: null }; // s：演示中的外机；heat：0～1 发热程度
const pulse = () => 0.5 + 0.5 * Math.sin(blink * 7); // 约 1.1 次/秒
const _uc = new THREE.Color(), _white = new THREE.Color("#ffffff");
function frame(dt) {
  DEMO.tick?.(dt);
  blink += dt;
  cabinetLights.uTime.value = performance.now() / 1000;
  for (const cb of CABS) {
    cb.kwh += (cb.odus.reduce((a, o) => a + o.kw, 0) * dt) / 60; // 1 秒 = 1 分钟
    // 和镜头联动：镜头来到柜门正前方 4 m 以内自动开门，离开 8 m 以外自动关门；
    // 在柜前手动关了门就不再自动打开，直到镜头离开后再回来
    cb.g.getWorldPosition(_wp);
    const dist = _wp.distanceTo(camera.position);
    _dir.set(0, 0, 1).applyQuaternion(cb.g.quaternion); // 柜门朝向
    const front = _dir.dot(camera.position.clone().sub(_wp).normalize()) > 0.45;
    if (cb.lock) {} else if (dist > 8) { cb.open = false; cb.hold = false; }
    else if (dist < 4 && front && !cb.open && !cb.hold) cb.open = true;
    cb.ang += ((cb.open ? 1 : 0) - cb.ang) * (1 - Math.exp(-dt / 0.25));
    cb.door.rotation.y = (cb.doorSign ?? -1) * cb.ang * 1.95; // 约 112°；方案库的飞奕配电柜反过来开（doorSign = +1，铰链在右边，11-19 用户）
  }
  // 栏杆：镜头离平台中心 7 m 以内隐藏，离开后再显示
  for (const r of RAILS) {
    const show = camera.position.distanceTo(r.at) > 7;
    if (r.ms[0].visible !== show) r.ms.forEach((m) => (m.visible = show));
  }
  S.odu.forEach((o, s) => {
    const F = SYSF[s];
    if (!F) return;
    const run = o.freq > 1, sp = run ? 0.9 * (0.6 + o.freq / 45) : 0, heat = o.mode === "heat";
    F.on.value += ((run ? 1 : 0) - F.on.value) * Math.min(1, dt * 3);
    F.liq.value += dt * sp * (heat ? -1 : 1);
    F.gas.value += dt * sp * (heat ? 1 : -1);
  });
  person.update(dt);
  FX.update(dt);
  for (const a of APTS) {
    a.on += ((hover && a.f === hover.f && a.r === hover.r ? 1 : 0) - a.on) * Math.min(1, dt * 10); // 淡入淡出
    // 故障房间：不用悬停，渐变一直亮并闪烁
    a.m.material.uniforms.uOn.value = roomState(a.f, a.r) === "fault" ? Math.max(a.on, 0.25 + 0.75 * pulse()) : roomState(a.f, a.r) === "seen" ? 1 : a.on; // 稍后处理的常亮
    a.col.set(GLOW_C[roomState(a.f, a.r)]);
    a.m.material.uniforms.uColor.value.lerp(a.col, Math.min(1, dt * 8)); // 状态切换时颜色平滑过渡
  }
  S.units.forEach((u, i) => {
    const o = U3[i], run = u.st === "run";
    const c = u.st === "fault" && !faultSeen(u) && blink % 1 > 0.5 ? "#550000" : ledColor[u.st];
    o.led.material.color.set(c);
    o.led.material.emissive.set(u.st === "off" ? "#000" : c);
    o.frame.visible = S.sel === i && !thumb;
    // 机身颜色：制热淡红、制冷/除湿淡蓝、送风淡绿、关闭淡灰、冲突或故障淡黄；面板取同色的更浅一档
    _uc.set(GLOW_C[u.st === "run" ? u.mode : u.st === "off" ? "off" : u.st === "fault" ? (faultSeen(u) ? "seen" : "fault") : "alert"]);
    if (u.st === "fault" && !faultSeen(u)) _uc.lerp(_white, 0.65 * pulse()); // 未处理：红白交替闪烁；稍后处理：常亮
    o.body.color.lerp(_uc, Math.min(1, dt * 6));
    o.body.emissive.copy(o.body.color).multiplyScalar(u.st === "off" ? 0 : 0.28); // 运行中的内机带一点自发光，在弱化的室内里更醒目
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
    const fk = o.fault ? (o.fseen ? 1 : 0.25 + 0.75 * pulse()) : 0; // 稍后处理：常亮
    const hk = DEMO.s === s && !o.fault ? DEMO.heat * 0.75 : 0; // 演示升温：外机机身逐渐泛橙
    t.mats.forEach(([m, base]) => m.color.copy(base).lerp(HEAT_C, hk).lerp(o.fseen ? SEEN_C : FAULT_C, fk));
    t.led.material.color.set(c);
    t.led.material.emissive.set(c === "#888888" ? "#000" : c);
  });
  BUS.forEach((b, f) => {
    b.pts.visible = true;
    b.update(dt, 1.2, false);
  });
  if (anim) {
    anim.t = Math.min(1, anim.t + dt / (anim.dur ?? 0.9));
    const e = anim.c || anim.smooth ? anim.t * anim.t * (3 - 2 * anim.t) : 1 - Math.pow(1 - anim.t, 3);
    if (anim.orbit) {
      const { a, b, dth } = anim.orbit, r = a.r + (b.r - a.r) * e, th = a.th + dth * e, ph = a.ph + (b.ph - a.ph) * e;
      controls.target.lerpVectors(anim.t0, anim.t1, e);
      camera.position.set(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)).multiplyScalar(r).add(controls.target);
    } else if (anim.c) { const u = 1 - e; camera.position.copy(anim.p0).multiplyScalar(u * u).addScaledVector(anim.c, 2 * u * e).addScaledVector(anim.p1, e * e); } // 弧线
    else camera.position.lerpVectors(anim.p0, anim.p1, e);
    controls.target.lerpVectors(anim.t0, anim.t1, e);
    if (anim.t === 1) anim = null;
  }
}

// ---------- 面板 ----------
const stText = (u) => (u.st === "fault" ? `${faultOf(u)?.by ?? "外机"}预警 ${faultOf(u)?.code ?? ""}` : { off: "关机", run: MODES[u.mode], conflict: "模式冲突" }[u.st]);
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
    L[`o${s}.p`] = o.fault ? "3.6 / 1.1" : o.mode === "heat" ? "2.6 / 0.7" : o.freq > 1 ? "2.8 / 0.9" : "1.6 / 1.6";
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
    el.querySelector("b").textContent = o.fault ? `预警 ${o.fcode}` : o.freq > 1 ? `${MODES[o.mode]} ${Math.round(o.freq)} Hz` : "待机";
    el.className = `tag ${o.fault ? "tag-alarm" : "tag-main"}`;
  });
  S.shops.forEach((sh, k) => (SHOP3[k].element.querySelector("b").textContent = `${sh.today.toFixed(0)} kWh`));
  // 配电柜：所带外机的总功率；有外机故障时红灯亮、标签报警
  for (const c of CABS) {
    const kw = c.odus.reduce((a, o) => a + o.kw, 0), bad = c.odus.some((o) => o.fault);
    c.label.element.querySelector("b").textContent = `${kw.toFixed(1)} kW`;
    if (c.meterTag) c.meterTag.element.querySelector("b").textContent = `${c.kwh.toFixed(1)} kWh · ${kw.toFixed(1)} kW`;
    c.label.element.querySelector(".hint-open").textContent = c.open ? "点击关门" : "点击开门";
    c.label.element.classList.toggle("tag-alarm", bad);
    c.leds[2].material.emissive.set(bad ? "#e0372b" : "#000");
    c.leds[2].material.emissiveIntensity = bad ? 1.6 : 0;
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
    <div class="uc" role="button" tabindex="0" data-act="sel" data-pop="1" data-i="${x.i}" data-s="${x.st}" ${pressed(S.sel === x.i)}>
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
    ${u.st === "fault" ? `<p class="note note-alarm">${u.fault ? `本机预警 ${u.fault.code} ${u.fault.info}，仍在运行${u.fault.seen ? "，已查看待处理" : "，平台已推送预警"}。` : `${oduName(o)}预警 ${o.fcode} ${o.finfo}，系统仍在运行${o.fseen ? "，已查看待处理" : "，平台已推送预警"}。`}<span class="fixacts">${faultSeen(u) ? "" : `<button class="laterbtn" data-act="flater" data-i="${u.i}">稍后处理</button>`}<button class="fixbtn" data-act="${u.fault ? "ufix" : "fault"}" data-i="${u.i}" data-s="${o.s}">已处理</button></span></p>` : ""}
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
`;
}
// ---------- 房间详细信息弹窗 ----------
const pop = document.createElement("aside");
pop.className = "room-pop";
pop.setAttribute("role", "dialog");
document.body.append(pop);
const FLOOR_CN = ["一层", "二层", "三层", "四层"];
function roomPopHtml(i) {
  const u = S.units[i], o = S.odu[u.s], room = roomName(u.f, u.r);
  const st = u.st === "fault" ? (faultSeen(u) ? "seen" : "fault") : u.st === "run" ? u.mode : u.st === "off" ? "off" : "alert"; // 只看点中的这一台
  const row = (x) => {
    const fo = faultOf(x);
    return `<div class="rp-unit ${x.i === u.i ? "is-sel" : ""}">
      <div class="rp-unit-h"><b>${x.no}</b><span>${x.name.split(" · ").slice(1).join(" · ") || x.name}</span><i class="pill" data-s="${x.st === "run" ? (x.mode === "heat" ? "heat" : "cool") : x.st}">${stText(x)}</i></div>
      <dl class="rp-grid">
        <div><dt>室温</dt><dd>${x.temp.toFixed(1)} ℃</dd></div><div><dt>设定</dt><dd>${x.on ? `${x.set} ℃ · ${MODES[x.mode]}` : "--"}</dd></div>
        <div><dt>风速</dt><dd>${FANS[x.fan]}${x.swing ? " · 扫风" : ""}</dd></div><div><dt>空调地址</dt><dd>${x.f + 1}-${x.s}-${x.j + 1}-0</dd></div>
        <div><dt>预警代码</dt><dd class="${fo ? "fcode" : ""}">${fo ? `${fo.code} ${fo.info}` : "--"}</dd></div><div><dt>耗电</dt><dd>${x.kw.toFixed(2)} kW</dd></div>
      </dl>
      <div class="dt-id"><span>主机编号</span><code>${hexId(x)}</code><button class="lnk" data-act="copy-id" data-i="${x.i}" data-v="${hexId(x)}">复制</button></div>
    </div>`;
  };
  return `<header class="rp-h"><div><small>${u.f + 1}F · ${room}</small><h3>${u.no} ${u.name.split(" · ").slice(1).join(" · ") || ""}</h3></div><i class="rp-st" style="--c:${GLOW_C[st]}">${GLOW_N[st]}</i><button type="button" class="rp-x" data-act="pop-close" aria-label="关闭">×</button></header>
    <div class="dt-box"><div><span>空调位置</span><b>多联机大厦 · ${FLOOR_CN[u.f]} · ${room}</b></div><div><span>所属系统</span><b>${oduName(o)}${onRoof(o) ? "（屋面）" : ""} · A03FG X${u.f + 1}Y${u.f + 1}</b></div>
    <div><span>空调品牌</span><b>模拟器 · 天花机 2.8 kW</b></div></div>
    ${(() => { const h = houseOf(u); return `<div class="rp-bill"><div><small>计量户</small><b>${h.name}</b></div><div><small>本月</small><b>${h.month.toFixed(0)} kWh</b></div><div><small>今日</small><b>${h.today.toFixed(1)} kWh</b></div></div>`; })()}
    ${row(u)}`;
}
// 点开：先定位到点中的卡片旁边，再加 .open 触发过渡（透明度 + 轻微位移 + 缩放）
function openPop(i, anchor) {
  S.pop = i;
  pop.innerHTML = roomPopHtml(i);
  const r = anchor?.getBoundingClientRect(), h = pop.offsetHeight;
  pop.style.top = `${clamp((r ? r.top + r.height / 2 : innerHeight / 2) - h / 2, 76, innerHeight - h - 16)}px`;
  pop.classList.remove("open");
  void pop.offsetWidth; // 强制回流：让「未打开」的样式先生效，再加 .open 才有过渡
  pop.classList.add("open");
  document.body.classList.add("pop-open");
}
function closePop() {
  S.pop = null;
  pop.classList.remove("open");
  document.body.classList.remove("pop-open");
}
addEventListener("keydown", (e) => e.key === "Escape" && closePop());
document.addEventListener("pointerdown", (e) => { if (S.pop != null && !pop.contains(e.target) && !e.target.closest(".cc-pick .uc")) closePop(); });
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
    <div class="odu-h">${oduName(o)}<small>${onRoof(o) ? "屋面 · " : ""}${SYS[o.k].side}${S.units.filter((x) => x.s === o.s).map((x) => x.no).join("、")}</small><span class="pill" data-s="${o.fault ? "fault" : o.mode ?? "off"}">${o.fault ? `预警 ${o.fcode}` : o.mode ? `${MODES[o.mode]}运行` : "待机"}</span></div>
    <dl>
      <div><dt>压缩机</dt><dd>${k(`o${o.s}.freq`, L)} Hz</dd></div>
      <div><dt>功率</dt><dd>${k(`o${o.s}.kw`, L)} kW</dd></div>
      <div><dt>运行内机</dt><dd>${k(`o${o.s}.n`, L)}</dd></div>
      <div><dt>高/低压</dt><dd>${k(`o${o.s}.p`, L)}</dd></div>
    </dl>
    <div class="vp-row"><button class="gbtn gbtn-warn" data-act="fault" data-s="${o.s}" ${pressed(o.fault)}>${o.fault ? "已处理" : "模拟外机预警"}</button></div>
  </div>
  ${u.s === o.s ? unitDetail(u, L) : ""}`;
  if (S.pageSel !== S.sel) { S.page = u.j >= 4 ? 1 : 0; S.pageSel = S.sel; }
  const page = S.units.filter((x) => x.f === f).slice(S.page * 4, S.page * 4 + 4);
  const no = (j) => `${f + 1}0${j + 1}`;
  const picker = () => `
  <section class="cc cc-pick">
    <header class="cc-h"><h3>选择房间<small>${f + 1}F · ${floorName(f)}</small></h3>
      <span class="pager">${[0, 1].map((p) => `<button data-act="page" data-v="${p}" aria-pressed="${S.page === p}">${no(p * 4)}–${no(p * 4 + 3)}</button>`).join("")}</span></header>
    ${tabs}
    <div class="units">${page.map((x) => unitCard(x, L)).join("")}</div>
  </section>`;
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
  dyn.innerHTML = `${S.billDemo ? S.billDemo() : ""}
  <dl class="vp-stats">
    <div><dt>在线</dt><dd>${S.units.length}/${S.units.length}</dd></div>
    <div><dt>运行台数</dt><dd>${k("run", L)}</dd></div>
    <div><dt>总功率 kW</dt><dd>${k("kw", L)}</dd></div>
    <div><dt>平均室温</dt><dd>${k("avg", L)}</dd></div>
  </dl>
  ${S.ctlView === "batch" ? batchCard() : picker() + unitDetail(u, L, "status")}
  <section class="cc">
    <header class="cc-h"><h3>天气联动<small>${S.wxLink ? "已开启 · 天气变化自动调整" : "未开启"}</small></h3><button class="pbtn ${S.wxLink ? "" : "pbtn-ghost"}" data-act="wx-link" ${pressed(S.wxLink)}>${S.wxLink ? "联动中" : "开启联动"}</button></header>
    <div class="tiles4">${Object.entries(WEATHER).map(([v, w]) => `<button class="tile tile-wx" data-act="wx" data-v="${v}" aria-pressed="${S.weather === v}">${WX_ICON[v].replace(/width="18" height="18"/, 'width="22" height="22"')}<span>${w.name} ${w.t} ℃</span></button>`).join("")}</div>
    <p class="note">建议工况：${wxPlan(S.weather, S.outdoorT).why}</p>
  </section>
  ${f === SHOP ? `<section><h3>商铺用电<small>今日 · 照明设备 + 空调分摊</small></h3><table class="ft"><thead><tr><th>商铺</th><th>实时 kW</th><th>今日 kWh</th></tr></thead><tbody>${S.shops.map((sh, i) => `<tr><td>${sh.name}</td><td>${k(`sh${i}.kw`, L)}</td><td>${k(`sh${i}.kwh`, L)}</td></tr>`).join("")}</tbody></table></section>` : ""}
  ${S.odu.filter((o) => o.f === f).map(group).join("")}
  <section class="cc">
    <header class="cc-h"><h3>运行记录</h3></header>
    <ol class="log">${S.log.map((e) => `<li data-l="${e.l}"><time>${hhmm(e.t)}</time><span>${e.text}</span></li>`).join("") || `<li><span style="color:var(--muted)">暂无</span></li>`}</ol>
  </section>`;
  renderBottom();
  live();
  if (S.pop != null) pop.innerHTML = roomPopHtml(S.pop);
}

function pushFault(info, code) {
  S.faults.unshift({ t: S.clock, info, code });
  S.faults.length = Math.min(S.faults.length, 6);
}
function oduFault(o, [code, info], { quiet = false } = {}) {
  Object.assign(o, { fault: true, fseen: false, fcode: code, finfo: info });
  log(`${oduName(o)}预警 ${code} ${info}（${WARN_WHY(S.outdoorT)}），已短信通知 ${SMS_PHONE}`, "warn");
  pushFault(`${oduName(o)} ${info}`, code);
  if (!quiet) oduToast(o);
}
const oduToast = (o) => toast({ kind: "odu", s: o.s }, `${o.f + 1}F · ${onRoof(o) ? "屋面" : "外机平台"}`, `${oduName(o)}预警`, `${WARN_WHY(S.outdoorT)}，${o.finfo}，A03FG 检测上报，系统仍在运行`);
// 故障模式：每次随机出一处故障；kind 指定外机 / 内机，不指定就随机（外机约三成）
function nextFault(kind = rnd() < 0.3 ? "odu" : "unit") {
  const okO = S.odu.filter((o) => !o.fault);
  if (kind === "odu" && okO.length) return oduFault(pick(okO), pick(ODU_FAULTS));
  const okU = S.units.filter((x) => !x.fault && !S.odu[x.s].fault); // 避开已故障外机下的内机
  if (!okU.length) return;
  const x = pick(okU), [code, info] = pick(IDU_FAULTS);
  x.fault = { code, info, seen: false };
  log(`${x.no} ${x.name} 内机预警 ${code} ${info}`, "warn");
  pushFault(`${x.no} ${info}`, code);
  toast({ kind: "unit", i: x.i }, `${x.f + 1}F · ${x.name}`, `${x.no} 内机预警`, `${WARN_WHY(S.outdoorT)}，${info}`);
}
// ---------- 故障消息弹窗（右侧滑入） ----------
const toastBox = document.createElement("div");
toastBox.className = "toasts";
document.body.append(toastBox);
const TOASTS = [];
function toast(ref, where, title, text) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<i aria-hidden="true">!</i><div class="toast-b"><b>${title}</b><span>${where}</span><span>${text}</span><small class="toast-sms">✉ 已通过短信发送到值班手机 ${SMS_PHONE}</small><small>${hhmm(S.clock)} · 点击定位</small>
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
    if (o.fault && how === "later") { o.fseen = true; log(`${oduName(o)}预警 ${o.fcode} 稍后处理`, "warn"); }
    if (o.fault && how === "done") { o.fault = false; log(`${oduName(o)}预警已处理（已清洗冷凝器 / 加强散热）`); }
  } else {
    const u = S.units[ref.i];
    if (u.fault && how === "later") { u.fault.seen = true; log(`${u.no} 内机预警 ${u.fault.code} 稍后处理`, "warn"); }
    if (u.fault && how === "done") { u.fault = null; log(`${u.no} 内机预警已处理`); }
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
    case "page": S.page = +d.v; S.sel = S.units.find((x) => x.f === S.floor && x.j === S.page * 4).i; S.pageSel = S.sel; S.ctlView = "unit"; break;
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
    case "pop-close": closePop(); return;
    case "bill-open": setSide("dash", true); requestAnimationFrame(() => document.querySelector(".bill")?.scrollIntoView({ block: "center", behavior: "smooth" })); return;
    case "bill-floor": S.billFloor = +d.v; renderDash(); return;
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
      if (o.fault) { o.fault = false; dropToastsOf({ kind: "odu", s: o.s }); log(`${oduName(o)}预警已处理（已清洗冷凝器 / 加强散热）`); break; }
      oduFault(o, ODU_FAULTS[0]); // 冷凝压力偏高
      break;
    }
    case "ufix": { const x = S.units[+d.i]; x.fault = null; dropToastsOf({ kind: "unit", i: x.i }); log(`${x.no} 内机预警已处理`); break; }
    case "fault-random": nextFault(); break;
    case "flater": { const x = S.units[+d.i]; handleFault(x.fault ? { kind: "unit", i: x.i } : { kind: "odu", s: x.s }, "later"); return; }
    case "fault-clear":
      S.odu.forEach((o) => (o.fault = false));
      S.units.forEach((x) => (x.fault = null));
      [...TOASTS].forEach(dropToast);
      log("已处理全部预警");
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
  if (!b) return;
  e.stopPropagation();
  act(b.dataset.act, b.dataset);
  if (b.dataset.pop) openPop(+b.dataset.i, document.querySelector(`.cc-pick .uc[data-i="${b.dataset.i}"]`));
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
  { name: "集中监控 + 远程控制", rule: "A03FG 的 X1Y1～X4Y4 各接一层的通讯总线，每层 2 台外机串在同一条总线上，共 8 套多联机、32 台内机；开关、模式、温度、风速、频率、预警都上云，能单台、整层或全楼控制" },
  { name: "定时启停", rule: "按上下班时间自动开关机，下班忘关的空调统一关掉；上班前按室外温度自动选择制冷或制热", acts: [["sched-on", "模拟 08:30 上班开机"], ["sched-off", "模拟 18:30 下班关机"]] },
  { name: "节能限温 + 锁遥控器", rule: "平台限定制冷不低于 26 ℃、制热不高于 20 ℃；锁定遥控器后现场改不了，避免温度被调得过低", acts: [["limit", "节能限温"], ["lock", "锁遥控器"]] },
  { name: "高温预警", rule: "夏季室外温度过高时冷凝器散热变差、冷凝压力上升：平台按压力和排气温度提前预警，系统继续运行；预警设备和所在房间以 #FE6264 闪烁，推送到右侧消息，可选稍后处理或已处理", acts: [["fault-random", "模拟一条预警"], ["fault-clear", "处理全部预警"]] },
  { name: "分户计费", rule: "多联机只装一块外机总电表：A03FG 采集每台内机的开机时长和负荷，把外机电量按实际耗电分摊到各户；左侧数据看板展示各户用电记录", acts: [["bill-open", "打开分户用电记录"]] },
  { name: "天气联动", rule: "平台接入天气数据：晴天高温提前降温、雨天转除湿、20～26 ℃ 转送风、下雪或低于 14 ℃ 转制热；在右侧面板切换天气看效果", acts: [["wx-link", "天气联动"]] },
];
const ACT_ON = { limit: () => S.limit, lock: () => S.lock, "wx-link": () => S.wxLink };
function renderBottom() {
  if (LIB.open) return LIBUI?.renderKit(); // 方案库开着：底部面板是播放条，不重画方案按钮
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
  if (k === "vp" && NO_HOVER) open = false; // 11-19 用户：方案库里删掉右侧「多联机集中控制」控制面板
  document.body.classList.toggle(`${k}-open`, open);
  const b = $(`[data-side="${k}"]`);
  if (!b) return void document.body.classList.remove(`${k}-open`);
  b.setAttribute("aria-expanded", String(open));
  b.querySelector("span").textContent = `${open ? "收起" : "展开"}${SIDE_NAME[k]}`;
  resize();
}
for (const k of NO_HOVER ? ["dash"] : ["dash", "vp"]) {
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
function billCard() {
  const tf = tariffAt(S.clock), F = S.billFloor ?? 0;
  const hs = S.houses.filter((h) => h.f === F);
  const total = S.houses.reduce((sum, house) => sum + house.month, 0);
  return `<section class="dc bill"><h3>分户用电记录<small>本月合计 ${total.toFixed(0)} kWh</small></h3>
    <div class="bill-tf"><span class="tf tf-${tf.name}">${tf.name}时</span> 当前运行时段</div>
    <nav class="bill-tabs">${FLOORS.map((fl, f) => `<button data-act="bill-floor" data-v="${f}" aria-pressed="${f === F}">${f + 1}F${fl.co.length ? "" : ""}</button>`).join("")}</nav>
    <table class="bill-t"><thead><tr><th>户</th><th>本月 kWh</th></tr></thead><tbody>${hs.map((house) => `
      <tr><td><b>${house.name}</b><small>今日 ${house.today.toFixed(1)} kWh</small></td><td>${house.month.toFixed(0)}</td></tr>`).join("")}</tbody></table>
    <p class="bill-note">外机总电表电量按各内机实际耗电分摊到户，A03FG 实时采集</p></section>`;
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
    <div class="tiles">${tile("all", "总数", S.units.length, "t-all")}${tile("off", "关机", cnt("off"), "t-off")}${tile("warn", "模式冲突", cnt("conflict"), cnt("conflict") ? "t-warn" : "t-off")}${tile("fault", "预警", cnt("fault"), cnt("fault") ? "t-crit" : "t-off")}</div></section>
  <section class="dc"><h3>能耗</h3>
    <div class="kpis"><div><span>今日累计能耗</span><b>${e.today.toFixed(0)}<small>kWh</small></b></div><div><span>本月累计能耗</span><b>${month.toFixed(0)}<small>kWh</small></b></div></div>
    <div class="kpi-rt"><div><span>空调实时负荷</span><b>${kw.toFixed(1)}<small>kW</small></b></div>${spark(e.kwHist)}</div></section>
  <section class="dc"><h3>1F 商铺用电<small>今日 · kWh</small></h3>${shopBars()}</section>
  ${billCard()}
  <section class="dc"><h3>能耗趋势<small>近 7 天 · kWh</small></h3>${bars([...e.days, { d: now, kwh: e.today, today: true }])}</section>
  <section class="dc"><h3>日使用详情<small>今天 · ℃</small></h3><ul class="lg lg-row"><li><i style="background:${C.aqua}"></i>平均设定温度</li><li><i style="background:${C.blue}"></i>平均室内温度</li></ul>${lineChart(S.hist, hoverK)}</section>
  <section class="dc"><h3>最近预警</h3><table class="ft"><thead><tr><th>预警信息</th><th>预警码</th><th>发生时间</th></tr></thead><tbody>${S.faults.map((f) => `<tr><td>${f.info}</td><td><span class="fcode">${f.code}</span></td><td>${hhmm(f.t)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">暂无预警</td></tr>`}</tbody></table></section>`;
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
window.__vrf = { S, CABS, O3, ROOF_BUS, camera, controls, anim: () => anim, TERM, ROOM_LINE, ROOM_PWR, growTube, wireGrow, LIB_CAM: () => LIB_CAM, ROOM, THREE, CAB_FIT: () => CAB_FIT, TRAY_API: () => TRAY_API, INDOOR, FL: () => FL }; // 调试用（同其他场景的 window.__scene）
// 进页自动弹预警：先关掉（AUTO_WARN 改成 true 恢复）。演示动画和「模拟一条预警」按钮照常可用
const AUTO_WARN = false;
if (AUTO_WARN && !thumb) ["unit", "odu", "unit"].forEach((kind, k) => setTimeout(() => { if (!DEMO.on) { nextFault(kind); render(); } }, 8000 + k * 12000));

// ---------- 预警演示动画 ----------
// ① 室外持续升温 → ② 外机发热、冷凝压力上升 → ③ 超过预警值触发预警 → ④ 平台短信发到值班手机
const demoBtn = document.createElement("button");
demoBtn.type = "button";
demoBtn.className = "demo-btn";
demoBtn.innerHTML = "▶ 播放演示";
const demoWrap = document.createElement("span");
demoWrap.className = "demo-wrap";
demoWrap.innerHTML = `<span class="demo-menu"><button type="button" data-demo="warn">⚠ 预警动画</button><button type="button" data-demo="bill">分户计量动画</button></span>`;
demoWrap.prepend(demoBtn);
$(".fs-tools").prepend(demoWrap);
const cap = document.createElement("div");
cap.className = "demo-cap";
document.body.append(cap);
const phone = document.createElement("div");
phone.className = "phone";
phone.innerHTML = `<div class="ph-notch"></div><div class="ph-time">${"09:41"}</div><div class="ph-body"></div>`;
document.body.append(phone);
// 外机顶部的热浪粒子
const heatFx = (() => {
  const N = 90, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [rnd() - 0.5, rnd(), rnd() - 0.5]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#ff8a3d", size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
  pts.frustumCulled = false;
  world.add(pts);
  let t = 0;
  return (dt, at, k) => {
    t += dt;
    pts.material.opacity = 0.85 * k;
    if (!k) return;
    seed.forEach(([x, p, z], i) => {
      const y = (p + t * 0.45) % 1;
      pos.set([at.x + x * 1.0 + Math.sin(t * 3 + i) * 0.05, at.y + 1.4 + y * 1.6, at.z + z * 0.7], i * 3);
    });
    geo.attributes.position.needsUpdate = true;
  };
})();
// 环境升温：天空转暖黄、阳光更强更暖、地面发烫，屏幕四周一圈热浪光晕（k：0～1）
const veil = document.createElement("div");
veil.className = "heat-veil";
document.body.append(veil);
const HOT = { sky: new THREE.Color("#ffe2b8"), sun: new THREE.Color("#ffc47a"), hemi: new THREE.Color("#ffe6c4"), ground: new THREE.Color("#f1dcc0") };
const COOL = { sky: new THREE.Color(), ground: new THREE.Color() };
function heatEnv(k) {
  if (!heatEnv.base) { COOL.sky.set(WEATHER.sunny.sky); COOL.ground.set("#e3e8ee"); heatEnv.base = true; }
  scene.background.copy(COOL.sky).lerp(HOT.sky, k);
  sun.color.set("#ffffff").lerp(HOT.sun, k);
  sun.intensity = WEATHER.sunny.light * (1 + 0.45 * k);
  hemi.color.set("#ffffff").lerp(HOT.hemi, k);
  MT.ground.color.copy(COOL.ground).lerp(HOT.ground, k);
  veil.style.opacity = (0.9 * k).toFixed(3);
}
const CLOUD_AT = new THREE.Vector3(-W / 2 + 0.9, RY + 3.2, -D / 2 + 0.2);
const uplink = (() => {
  const N = 14, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#2a9bff", size: 0.32, transparent: true, opacity: 0, depthWrite: false }));
  pts.frustumCulled = false;
  world.add(pts);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), CLOUD_AT.clone());
  let t = 0, on = 0;
  return {
    from(v) { curve.v0.copy(v); curve.v1.copy(v).lerp(CLOUD_AT, 0.5).add(new THREE.Vector3(0, 5, 0)); },
    set(v) { on = v; },
    tick(dt) {
      pts.material.opacity += ((on ? 1 : 0) - pts.material.opacity) * Math.min(1, dt * 4);
      if (pts.material.opacity < 0.01) return;
      t += dt;
      for (let i = 0; i < N; i++) curve.getPoint(((t * 0.45 + i / N) % 1), _wp), pos.set([_wp.x, _wp.y, _wp.z], i * 3);
      geo.attributes.position.needsUpdate = true;
    },
  };
})();
function gwGlow(cb, on) {
  for (const x of cb.gwList) {
    const b = 0.5 + 0.5 * Math.sin(performance.now() / 120);
    x.ring.material.opacity = on ? 0.15 + 0.45 * b : 0;
    x.m.traverse((m) => { if (m.isMesh && m.material?.emissive) { m.material.emissive.set(on ? "#2a9bff" : "#000000"); m.material.emissiveIntensity = on ? 0.6 * b : 0; } });
    x.t.element.classList.toggle("tag-main", on);
    x.t.element.classList.toggle("tag-dim", !on);
  }
}
// 网关装好 / 拿掉：on 为 true 时回到导轨原位、接线整根显示；false 时网关、标签、接线都藏起来（安装动画开始前）
function gwPlace(cb, on) {
  for (const x of cb.gwList) if (x.wires.length) gwSet(x, on); // 有接线的网关（A02SG、A03FG）才做安装动画
}
function gwSet(x, on) {
  x.m.visible = x.t.visible = on;
  if (x.id === "A03FG" && PSU30.m) PSU30.m.visible = on;
  if (x.id === "A03FG" && TERM.lines.length) termGrow(on ? 1 : 0);
  x.m.position.copy(x.base);
  x.m.rotation.set(0, 0, 0);
  x.wires.forEach((w) => wireGrow(w, on ? 1 : 0));
  if (x.door) { x.door.visible = true; x.door.position.set(0, 0, 0); } // 外机门板装回去
}
// 一台网关的安装动画：镜头贴近 → （外机先拆门板）→ 网关从外面移进来卡到导轨上 → 按 steps 一组组接线，字幕逐项打勾 → （装回门板）
//   x：网关记录（m、base、wires、t，可选 door），parent：网关所在的组；look / cam：镜头目标、位置（相对网关，米）
async function installGw(x, parent, steps, look, cam, id, { no = "③", where = "卡装到第二排 35 mm 导轨上", camFly = true } = {}) {
  const L = (a) => parent.localToWorld(x.base.clone().add(new THREE.Vector3(...a)));
  const note = (n) => `<ul class="dc-steps">${steps.map(([, s], i) => `<li class="${i < n ? "done" : i === n ? "now" : ""}">${i < n ? "✓" : "○"} ${s}</li>`).join("")}</ul>`;
  caption(`${no} 安装`, `安装 ${x.id} 网关`, `<p class="dc-note">${where}</p>`);
  controls.minDistance = 0.05; // 平时镜头最近 3 m，特写时临时放开，演示镜头拉远 / 结束时恢复
  document.body.classList.add("gw-closeup"); // 特写时藏掉别的楼层、房间的标签，免得叠在网关上
  if (camFly) fly(L(look), L(cam));
  await wait(camFly ? 700 : 300, id);
  if (x.door) { // 拆下检修门板：往外拉出再移开
    await tween(500, id, (k) => x.door.position.set(-0.25 * Math.max(0, k * 2 - 1), 0, 0.12 * Math.min(1, k * 2)));
    x.door.visible = false;
  }
  x.m.visible = true;
  if (x.id === "A03FG" && PSU30.m) PSU30.m.visible = true; // 30W 开关电源跟着 A03FG 一起装上
  await tween(800, id, (k) => {
    x.m.position.copy(x.base).add(new THREE.Vector3(0.03 * (1 - k), 0.03 * (1 - k), 0.2 * (1 - k)));
    x.m.rotation.y = 0.35 * (1 - k);
  });
  await tween(160, id, (k) => (x.m.position.z = x.base.z - 0.004 * Math.sin(Math.PI * k))); // 卡扣按到位
  for (let n = 0; n < steps.length; n++) {
    caption(`${no} 接线`, `${x.id} 接线`, note(n));
    if (n === 0 && x.id === "A03FG" && id === demoRun && CAB_FIT.wallHold && CAB_FIT.wallM) { CAB_FIT.wallM.opacity = 0; CAB_FIT.wallHold = false; tween(1200, id, (k) => (CAB_FIT.wallM.opacity = k)).catch(() => {}).finally(() => (CAB_FIT.wallM.opacity = 1)); } // 11-19 用户：后墙到第 4 步才慢慢出现
    const ws = x.wires.filter((w) => steps[n][0].includes(w.grp));
    if (steps[n][2]) await steps[n][2](ws, note(n)); // 这一步有专门的演示（例如外机总线接过来）
    else await tween(520, id, (k) => ws.forEach((w) => wireGrow(w, k)));
    await wait(100, id);
  }
  document.body.classList.remove("gw-closeup");
  x.t.visible = true;
  caption(`${no} 接线`, `${x.id} 安装接线完成`, note(steps.length));
  await wait(700, id);
}
const A02_STEPS = [[["电源"], "电源 DC12~24V"], [["空调"], "空调 X Y"], [["电表"], "电表 A1 B1 / A2 B2"], [["RTU"], "RTU A B"], [["4G 天线"], "4G 天线"]];
let demoRun = 0; // 每次播放 +1，停止 / 重播时旧的计时自动作废
// 跳步（点下方步骤条）：从第 demoFrom 步开始看，前面的步骤照样执行一遍，但等待、动画瞬间做完，场景状态（升温、预警、接线、柜门……）和一路看下来一样
let demoFrom = 0, demoAt = 0;
// 方案库点讲解条里的小步骤（11-17 用户：点哪一步播哪一步）：subFrom 是要看的那一步，curSub 是动画已经讲到的那一步；没到之前一路瞬间做完
const SUBJUMP = { from: -1, cur: -1, fly: null, only: -1 }; // only：只播这一个小步骤（11-19 用户：点哪一步播哪一步，不往下接着播）
const skipping = () => demoAt < demoFrom || (SUBJUMP.from >= 0 && SUBJUMP.cur < SUBJUMP.from);
globalThis.__flySkip = skipping;
const wait = (ms, id) => new Promise((res, rej) => (skipping() ? (id === demoRun ? res() : rej("stop")) : setTimeout(() => (id === demoRun ? res() : rej("stop")), ms)));
const tween = (ms, id, fn) => new Promise((res, rej) => {
  if (skipping()) return id === demoRun ? (fn(1), res()) : rej("stop");
  const t0 = performance.now();
  const step = () => {
    if (id !== demoRun) return rej("stop");
    const k = Math.min(1, (performance.now() - t0) / ms);
    fn(k * k * (3 - 2 * k)); // 缓入缓出
    k < 1 ? requestAnimationFrame(step) : res();
  };
  step();
});
function caption(step, title, body = "") {
  if (GW_SWAP.on) [title, body] = [title, body].map((x) => x.replace(/A02SG/g, "S75G")); // 方案库分户计费：讲的是 S75G
  // 方案库：这一块的分步骤（stages[n].substeps，每项写 "关键字|显示文字" 或只写显示文字）里，标题含关键字的那一步亮起来
  const subs = LIB.open && (LIB.st ? LIB.st.substeps : LIB.plan?.stages?.[LIB.stage]?.substeps);
  if (subs) { let i = -1; subs.forEach((x, k) => { if (title.includes(x.split("|")[0])) i = k; }); if (i >= 0 && SUBJUMP.only >= 0 && i > SUBJUMP.only) { SUBJUMP.only = -1; demoRun++; ROOM_PWR.dimTray = false; ROOM_PWR.hot = false; document.body.classList.remove("gw-closeup"); window.__lib?.setSub(i - 1); return; } if (i >= 0) { window.__lib?.setSub(i, true); if (i > SUBJUMP.cur) SUBJUMP.cur = i; if (SUBJUMP.from >= 0 && SUBJUMP.cur >= SUBJUMP.from && SUBJUMP.fly) { const f = SUBJUMP.fly; SUBJUMP.fly = null; SUBJUMP.from = -1; fly(...f); } else if (SUBJUMP.cur >= SUBJUMP.from) SUBJUMP.from = -1; } } // 按标题认，同时含几个关键字取后面那一步
  cap.innerHTML = `<span class="dc-step">${step}</span><b>${title}</b>${body}`;
  cap.classList.add("show");
}
const gaugeHtml = (t, p) => `<div class="dc-meters">
  <div><small>室外温度</small><b>${t.toFixed(1)} ℃</b></div>
  <div class="dc-p ${p >= 3.4 ? "over" : ""}"><small>冷凝压力</small><b>${p.toFixed(2)} MPa</b><span class="dc-bar"><i style="width:${(((p - 2.4) / 1.4) * 100).toFixed(0)}%"></i><em style="left:${(((3.4 - 2.4) / 1.4) * 100).toFixed(0)}%">预警 3.4</em></span></div></div>`;
// 预警动画步骤条：演示时画面下方一排 ①～⑧，当前步高亮，点哪一步就从哪一步看
const WARN_STEPS = ["原本状态", "推荐产品", "检测", "上传", "短信", "预警"]; // 11-11 用户：天气 + 外机合并成「原本状态」并加快；引线 + 安装接线合并成「推荐产品」
const NO = "①②③④⑤⑥⑦⑧";
// 分户计费动画也拆成步骤（11-12 用户：和预警动画一样的逻辑）：① 原本状态（各户用电、收费难）② 推荐产品（A02 安装、接线、上云、出分户账单）
const BILL_STEPS = ["原本状态", "推荐产品"];
const demoSteps = document.createElement("nav");
demoSteps.className = "demo-steps";
document.body.append(demoSteps);
let stepsKind = "";
function setSteps(kind) { // kind：warn 预警 / bill 分户计费
  if (stepsKind === kind) return;
  stepsKind = kind;
  const list = kind === "bill" ? BILL_STEPS : WARN_STEPS;
  demoSteps.setAttribute("aria-label", kind === "bill" ? "分户计费动画步骤" : "预警动画步骤");
  demoSteps.innerHTML = list.map((t, i) => `<button type="button" data-warn-step="${i}"><span>${NO[i]}</span>${t}</button>`).join("");
}
setSteps("warn");
demoSteps.addEventListener("click", (e) => {
  const b = e.target.closest("[data-warn-step]");
  if (!b) return;
  e.stopPropagation();
  stopDemo(false);
  (stepsKind === "bill" ? playBill : playDemo)(Number(b.dataset.warnStep));
});
// 进到第 n 步（0 起）：更新步骤条
function mark(n) {
  demoAt = n;
  demoSteps.querySelectorAll("button").forEach((b, i) => {
    b.classList.toggle("on", i === n);
    b.classList.toggle("done", i < n);
  });
}
function stopDemo(reset = true) {
  ROOM_PWR.dimTray = false; ROOM_PWR.hot = false; TERM.lines.forEach((w) => (w.m.material.emissiveIntensity = 0)); // 中途停下：桥架、端子线恢复
  demoRun++;
  demoFrom = 0; // 分户计费动画也用 wait / tween，别带着上次的跳步
  SUBJUMP.from = -1; SUBJUMP.cur = -1; SUBJUMP.fly = null;
  demoSteps.classList.remove("show");
  document.body.classList.remove("demo-stepping");
  DEMO.on = false;
  DEMO.tick = null;
  heatFx(0, new THREE.Vector3(), 0);
  DEMO.heat = 0;
  DEMO.s = -1;
  cap.classList.remove("show", "right");
  phone.classList.remove("in", "buzz", "sms");
  veil.style.opacity = "0";
  billBadges.splice(0).forEach((b) => b.o.removeFromParent());
  S.billDemo = null;
  uplink.set(false);
  ROOF_BUS.hot = false;
  for (const cb of CABS) { gwGlow(cb, false); cb.lock = false; gwPlace(cb, true); }
  const bg = O3[BILL_S].gw;
  gwSet(bg, true);
  gwGlow({ gwList: [bg] }, false);
  controls.minDistance = 3;
  document.body.classList.remove("gw-closeup");
  O3[BILL_S].label.element.classList.remove("tag-keep");
  applyWeather(); // 环境恢复成当前天气
  demoBtn.innerHTML = "▶ 播放演示";
  demoBtn.setAttribute("aria-pressed", "false");
  if (reset) render();
}
// until：只播到第 until 步（0 起）就停在那里——方案库用（① 原本状态 = 0、③ 推荐产品 = 1）；方案库里不出步骤条、不藏底部播放条
async function playDemo(from = 0, { until = null } = {}) {
  const only = until != null;
  const id = ++demoRun;
  demoFrom = from;
  mark(0);
  DEMO.only = only;
  setSteps("warn");
  DEMO.t0 = S.outdoorT; // 方案库收掉时把室外温度还原
  if (!only) demoSteps.classList.add("show");
  if (!only) document.body.classList.add("demo-stepping");
  DEMO.on = true;
  demoBtn.innerHTML = "■ 停止演示";
  demoBtn.setAttribute("aria-pressed", "true");
  const roofCab0 = CABS[CABS.length - 1], cabAt = roofCab0.g.getWorldPosition(new THREE.Vector3());
  const o = S.odu.filter(onRoof).reduce((a, b) => (oduPos(a).x - cabAt.x) ** 2 + (oduPos(a).z - cabAt.z) ** 2 <= (oduPos(b).x - cabAt.x) ** 2 + (oduPos(b).z - cabAt.z) ** 2 ? a : b);
  const at = oduPos(o); // 离屋面配电柜最近的外机
  o.fault = false;
  dropToastsOf({ kind: "odu", s: o.s }); // 跳步重播时，上一遍弹出的预警消息先收掉
  DEMO.s = o.s;
  const roofCab = CABS[CABS.length - 1];
  let glow = false;
  DEMO.tick = (dt) => { heatFx(dt, new THREE.Vector3(at.x, at.y, at.z), DEMO.heat); uplink.tick(dt); gwGlow(roofCab, glow); ROOF_BUS.tick(dt); };
  setSide("vp", false); setSide("dash", false); closePop();
  S.weather = "sunny"; applyWeather();
  try {
    // ① 室外持续升温
    mark(0);
    fly(HOME.target.clone(), HOME.pos.clone());
    const t0 = 30, t1 = 39;
    caption("① 原本状态", "室外气温持续升高", gaugeHtml(t0, 2.8));
    await tween(1000, id, (k) => {
      if (!only) heatEnv(k); // 方案库里不变红（11-17 用户：把外面天气变红取消）
      S.outdoorT = Math.round(t0 + (t1 - t0) * k);
      slider.value = S.outdoorT;
      caption("① 原本状态", "室外气温持续升高", gaugeHtml(t0 + (t1 - t0) * k, 2.8 + 0.15 * k));
    });
    live();
    // 接着：镜头到屋面外机：机身发热、冷凝压力上升
    // （和上面同属 ① 原本状态）
    const p0 = new THREE.Vector3(at.x, at.y + 0.8, at.z);
    fly(p0, p0.clone().add(new THREE.Vector3(3.2, 2.2, 5.2)));
    await wait(250, id);
    let p = 2.95, fired = false;
    await tween(1300, id, (k) => {
      if (!only) DEMO.heat = k; // 方案库里外机也不发红
      p = 2.95 + 0.65 * k;
      caption("① 原本状态", `${oduName(o)} 散热变差，冷凝压力升高`, gaugeHtml(t1, p));
      // ③ 越过预警值：触发预警（机身转为预警红闪烁、推送消息）
      if (!only && !fired && p >= 3.4) { // 方案库里外机不转预警红
        fired = true;
        oduFault(o, ["W1", "冷凝压力超过预警值 3.4 MPa，仍在上升"], { quiet: true }); // 消息等短信发出后再弹
        render();
      }
    });
    if (until === 0) return; // 方案库 ① 原本状态：停在外机发热、冷凝压力超预警的画面
    mark(1);
    // ③ 安装 A03FG：镜头到屋面配电柜，柜门打开；网关从柜外移进来卡到导轨上，再一组组接线（参考 参考/22.png）
    roofCab.g.updateMatrixWorld(true);
    const ca = roofCab.g.localToWorld(new THREE.Vector3(0.05, CH / 2 + 0.25, 0));
    const cabView = roofCab.g.localToWorld(new THREE.Vector3(0.25, CH / 2 + 0.4, 1.9)); // 柜门正前方 1.9 m，网关看得清
    fly(ca, cabView);
    roofCab.open = true;
    roofCab.lock = true; // 演示中不受镜头远近自动开关门影响
    gwPlace(roofCab, false);
    const a03 = roofCab.gwList.find((v) => v.id === "A03FG");
    // 11-10 用户：先从外机引线，再装 A03FG（参考 参考/27.png）
    //   ③ 引线：镜头退到能同时看到外机和配电柜 → 总线从 3F-B 外机通讯端子沿屋面一路长进柜里，线头留在导轨下等网关
    const B = ROOF_BUS;
    // 11-17 用户：先从配电室引电，再从外机引通讯端子
    // 方案库集中控制：配电柜的电源从屋面配电室取（11-17 用户：不是取外机电源）——电源线从配电室柜背后出，沿屋面后沿、外机后面走到配电柜
    if (CAB_ROOM) {
      growTube(ROOM_LINE, 0);
      caption("② 推荐产品", "电源：从屋面配电室取电", INDOOR.on ? `<p class="dc-note">飞奕配电柜就装在配电室里：从旁边电表柜底部出线 → 柜背后桥架 → 飞奕配电柜底部进线</p>` : `<p class="dc-note">配电室一台配电柜出线 → 沿屋面后沿、从外机后面走 → 飞奕配电柜背后进线；外机自己的电源还是配电室直接供</p>`);
      if (INDOOR.on) LIB_CAM.roomPwr(); else LIB_CAM.room();
      await wait(INDOOR.on ? 2700 : 1700, id);
      ROOM_PWR.hot = true;
      await tween(2600, id, (k) => growTube(ROOM_LINE, k));
      caption("② 推荐产品", "电源：从屋面配电室取电 · 已接通", `<p class="dc-note">${INDOOR.on ? "电表柜" : "配电室"} → 飞奕配电柜的电源线接通，电流流到飞奕配电柜</p>`);
      await wait(1800, id);
      ROOM_PWR.hot = false;
    }
    if (CAB_ROOM) {
      // 一台一台接外机端子：线从飞奕配电柜底部长出来，沿外机背后走到这台的端子；接到哪台，哪台端子闪、线发亮
      termGrow(0);
      ROOM_PWR.dimTray = true;
      controls.minDistance = 0.05;
      caption("② 推荐产品", "接外机端子", `<p class="dc-note">从飞奕配电柜底部出线，一台一台接到外机背面的通讯端子</p>`); // 11-19 用户：点步骤 2 就从这里正常速度播（镜头转过去也在这一步里）
      const xs = [...TERM.lines.map((w) => w.tb.position.x), ROOF_CAB.g.position.x], mid = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2 - 0.6, RY + 0.4, TERM.lines[0].tb.position.z - 0.2);
      document.body.classList.add("gw-closeup"); // 楼下各层的标签先收起，免得叠在外机背面
      if (INDOOR.on) LIB_CAM.room(); // 11-18 用户（参考 41）：室内取电接外机端子用原来「配电室取电」的视角（整个屋面，外机 → 桥架 → 配电室都在画面里）
      else fly(mid, mid.clone().add(new THREE.Vector3(0.6, 8.6, -4.8)), { orbit: "west", dur: 3.8 }); // 11-18 用户：1→2 也用 2→3 那种绕着看的点平稳转（往左绕）； // 11-18：再高、更往下看，线不被女儿墙挡 // 11-18 照参考 40 调：楼后更高、更远，往下看外机背面一排端子，飞奕配电柜在画面右边 // 往左绕到楼后（11-18 用户）；参考 参考/40：楼后高处往下看，外机背面端子朝镜头，配电柜在画面右边，线沿外机背后走
      await wait(3900, id);
      for (const w of TERM.lines) {
        caption("② 推荐产品", `接外机端子：${w.name}`, INDOOR.on ? `<p class="dc-note">${w.name}背面通讯端子 X Y 出线 → 进屋面后沿桥架 → 顺着桥架进配电室 → 飞奕配电柜底部进线</p>` : `<p class="dc-note">飞奕配电柜底部出线 → 落到屋面、走外机背后 → 往上接进 ${w.name}背面的通讯端子 X Y</p>`);
        // 11-19 用户：接外机端子效果不明显——线发亮光、沿线跑光点、端子盒放大闪三下
        w.m.material.emissiveIntensity = 2.4;
        const fd = flow(w.m.geometry.parameters.path, w.m.material.color.getStyle(), 0.1, 0.16);
        fd.pts.material.depthTest = false; fd.pts.renderOrder = 10;
        let last = performance.now();
        try {
          await tween(1600, id, (k) => { wireGrow(w, k); const now = performance.now(); fd.update((now - last) / 1000, 2.2); last = now; const n = fd.pts.geometry.attributes.position.count, len = Math.round(n * k); fd.pts.geometry.setDrawRange(0, len); });
          await tween(900, id, (k) => { w.tb.scale.setScalar(1 + 1.8 * Math.abs(Math.sin(Math.PI * 3 * k))); const now = performance.now(); fd.update((now - last) / 1000, 2.2); last = now; });
        } finally { fd.pts.removeFromParent(); fd.pts.geometry.dispose(); }
        w.tb.scale.setScalar(1);
        w.m.material.emissiveIntensity = 0.6; // 接好的线保持亮着，看得出接了几台
      }
      await wait(700, id);
      await wait(500, id); // 最后一台接好，停一下再进下一步
      // 11-19 用户：2 → 3 视角过渡别扭——镜头转到柜子这一段算第 3 步「安装 A03FG」（先出字幕再转），点步骤 3 时镜头从这里正常速度转过去；后墙一直藏到第 4 步才出现
      caption("② 推荐产品", "安装 A03FG：转到飞奕配电柜", `<p class="dc-note">镜头转到飞奕配电柜正面，准备装 A03FG 和 30W 开关电源</p>`);
      CAB_FIT.wallHold = true;
      ROOM_PWR.dimTray = false;
      document.body.classList.remove("gw-closeup");
      TERM.lines.forEach((w) => (w.m.material.emissiveIntensity = 0));
      { roofCab.g.updateMatrixWorld(true); // 11-18：从楼后一路平稳绕到柜子正面、推近到 A03FG（和下面装 A03FG 的镜头同一个位置，接上不再跳）
        const L = (v) => roofCab.g.localToWorld(a03.base.clone().add(new THREE.Vector3(...v)));
        fly(L([-0.035, 0.07, 0.05]), L([0.1, 0.16, 1.15]), { orbit: true, dur: 3.8 });
        await wait(3900, id);
        for (let i = 0; i < 150 && anim; i++) await wait(100, id); } // 等镜头真的停稳再装（电脑慢时转得比 3.8 秒久）
    } else {
      caption("② 推荐产品", `从 ${B.name}引通讯总线到配电柜`, `<p class="dc-note">${B.name}通讯端子 X Y → 沿屋面 → 配电柜底部进线 → 线槽 → 留在导轨下，等装好 A03FG 接到 X3Y3</p>`);
      {
        const W0 = B.g.localToWorld(new THREE.Vector3(...B.pts[0])), W1 = B.g.localToWorld(new THREE.Vector3(...B.pts[4])), mid = W0.clone().lerp(W1, 0.5).add(new THREE.Vector3(0, 0.45, 0));
        controls.minDistance = 0.05;
        document.body.classList.add("gw-closeup"); // 只留外机通讯端子的标签
        fly(mid, mid.clone().add(new THREE.Vector3(0.5, 1.1, 2.9)));
        await wait(1000, id);
        B.odTag.visible = true;
        B.hot = true;
        await tween(1800, id, (k) => wireGrow(B.wire, k));
        await wait(900, id);
        B.hot = false;
        B.odTag.visible = false;
      }
      }
    // ④ 安装 A03FG 并接线；X3Y3 · X4Y4 这一步把刚引过来的总线接上：端子高亮、标注来自哪台外机
    const xyStep = async (ws, nt) => {
      if (CAB_ROOM) {
        caption("② 接线", "X3Y3：外机端子线接进 A03FG", nt + `<p class="dc-note">4 根外机端子线${INDOOR.on ? "顺桥架进配电室后" : ""}从柜底进线口上来，沿柜里右侧往上，接进 A03FG 底部总线端子</p>`);
        TERM.lines.forEach((w) => (w.m.material.emissiveIntensity = 0.6));
        await tween(1600, id, (k) => (TERM.inner.forEach((w) => wireGrow(w, k)), ws.forEach((w) => wireGrow(w, k))));
        await wait(1200, id);
        TERM.lines.forEach((w) => (w.m.material.emissiveIntensity = 0));
        return;
      }
      caption("② 接线", `X3Y3：接上 ${B.name}引过来的总线`, nt + `<p class="dc-note">${B.name}的总线接 A03FG 底部 X3Y3 端子</p>`);
      B.hot = true;
      B.gwTag.visible = true;
      await tween(700, id, (k) => ws.forEach((w) => wireGrow(w, k)));
      await wait(1500, id);
      B.hot = false;
    };
    // 从右前方稍微斜看，底部沿深度排开的总线端子看得清
    // （和上面的引线同属 ② 推荐产品）
    await installGw(a03, roofCab.g, [...(CAB_ROOM ? [[["开关电源进线"], "30W 开关电源底部进线（配电室来的 220V）"], [["电源"], "开关电源顶部 24V → A03FG 顶部电源"]] : [[["电源"], "电源"]]), [["X1Y1", "X2Y2"], "X1Y1 · X2Y2（1F / 2F 外机）"], [["X3Y3", "X4Y4"], CAB_ROOM ? "X3Y3 · X4Y4（3F / 4F 外机端子线）" : `X3Y3 · X4Y4（3F / 4F 外机）← ${B.name}`, xyStep]],
      [-0.035, 0.07, 0.05], [0.1, 0.16, 1.15], id, { no: "②", camFly: !CAB_ROOM }); // 集中控制：镜头上一段已经转到位，装的时候不再动 // 11-17 用户：镜头往后拉（原来 0.55 m 太近）
    if (until === 1) return; // 方案库 ③ 推荐产品：停在 A03FG 装好、接好线的画面
    // ⑤ A03FG 检测：镜头退回柜门前，网关高亮
    mark(2);
    fly(ca, cabView);
    glow = true;
    caption("③ 检测", "A03FG 检测到冷凝压力过高", gaugeHtml(t1, p) + `<p class="dc-note">A03FG 实时读取多联机外机总线：冷凝压力 ${p.toFixed(2)} MPa，超过预警值 3.4 MPa</p>`);
    await wait(2600, id);
    // ⑥ 上传云端：数据光点从配电柜飞到云平台
    mark(3);
    uplink.from(roofCab.g.localToWorld(new THREE.Vector3(0, CH + 0.1, 0)));
    const mid = roofCab.g.getWorldPosition(new THREE.Vector3()).lerp(CLOUD_AT, 0.5);
    fly(mid.clone().add(new THREE.Vector3(0, 1.5, 0)), mid.clone().add(new THREE.Vector3(6, 7, 18)));
    uplink.set(true);
    caption("④ 上传", "A03FG 将预警数据上传到飞奕云平台", `<div class="dc-up"><figure><img src="../../thumbs/A03FG.png" alt=""><figcaption>A03FG</figcaption></figure><div class="dc-flow dc-flow-h"><i></i><i></i><i></i><i></i></div><figure class="dc-cloud"><span>☁</span><figcaption>飞奕云平台</figcaption></figure></div><p class="dc-note">4G / LAN 上行 · 冷凝压力、排气温度、室外温度一并上报</p>`);
    await wait(1000, id);
    controls.minDistance = 3; // 镜头已拉远，恢复平时的最近 3 m
    await wait(2000, id);
    // ⑦ 云端下发短信到值班手机
    mark(4);
    caption("⑤ 短信", "云平台下发预警短信到值班人员手机", `<p class="dc-note">飞奕云平台 → 短信网关 → ${SMS_PHONE}</p><div class="dc-flow"><i></i><i></i><i></i><i></i></div>`);
    phone.querySelector(".ph-body").innerHTML = `<div class="ph-msg"><div class="ph-from">106900 · 飞奕云平台</div>
      <p>【飞奕】预警：A03FG 检测到多联机大厦 ${oduName(o)}冷凝压力 ${p.toFixed(1)} MPa，超过预警值 3.4 MPa（室外 ${t1} ℃）。系统仍在运行，请尽快清洗冷凝器、加强散热。</p><small>刚刚</small></div>`;
    phone.classList.add("in");
    cap.classList.add("right"); // 手机在左，字幕挪到右边
    await wait(600, id);
    phone.classList.add("buzz", "sms");
    await wait(400, id);
    phone.classList.remove("buzz");
    await wait(2500, id);
    // ⑧ 平台弹出预警信息
    mark(5);
    uplink.set(false);
    roofCab.lock = false;
    oduToast(o);
    render();
    caption("⑥ 预警", "平台弹出预警信息", `<p class="dc-note">系统继续运行，提前提醒处理，避免发展成高压保护停机</p>`);
    await wait(3200, id);
    caption("完成", "演示结束", `<p class="dc-note">预警仍保留在场景里，可在右侧消息里选「稍后处理」或「已处理」</p><p class="dc-note">点下方步骤条可以重看任一步，点右上角「停止演示」退出</p>`);
    mark(WARN_STEPS.length); // 放完：步骤条全部标成看过，留在画面上，等用户点某一步或停止演示
  } catch (e) {
    if (e !== "stop") throw e;
  }
}
demoBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (DEMO.on) return stopDemo();
  demoWrap.classList.toggle("open");
});
demoWrap.querySelectorAll("[data-demo]").forEach((b) => b.addEventListener("click", (e) => {
  e.stopPropagation();
  demoWrap.classList.remove("open");
  (b.dataset.demo === "warn" ? playDemo : playBill)();
}));
document.addEventListener("pointerdown", (e) => { if (!demoWrap.contains(e.target)) demoWrap.classList.remove("open"); });

// ---------- 分户计费动画 ----------
// 计费演示放在 2F（11-09 用户）：205 制冷、206 关闭、207 送风、208 制冷且设定更低 → 各内机头顶显示实时用电 → 在同层带这 4 台内机的 2F-B 外机里装 A02SG（拆门板、卡导轨、接线，参考 参考/23.png）→ A02SG 分户计量（高亮）→ 云端按房间出电费
const billBadges = [];
function badge(u) {
  const el = document.createElement("div");
  el.className = "kwh-badge";
  const o = new CSS2DObject(el);
  o.position.set(0, 0.75, 0);
  U3[u.i].g.add(o);
  billBadges.push({ u, o, el, kwh: 0 });
}
// from：从第几步开始（前面的瞬间做完）；until：只播到第几步就停（方案库用：① 原本状态 = 0、③ 推荐产品 = 1），方案库里不出步骤条
async function playBill(from = 0, { until = null } = {}) {
  const only = until != null;
  const id = ++demoRun;
  demoFrom = from;
  setSteps("bill");
  mark(0);
  if (!only) demoSteps.classList.add("show"), document.body.classList.add("demo-stepping");
  DEMO.only = only;
  DEMO.on = true;
  demoBtn.innerHTML = "■ 停止演示";
  demoBtn.setAttribute("aria-pressed", "true");
  setSide("vp", false); setSide("dash", false); closePop();
  const BF = 1; // 2F 公司办公（公司2：205、206 会议室，207、208 工作室）
  const us = [4, 5, 6, 7].map((j) => S.units.find((u) => u.f === BF && u.j === j)); // 205～208
  const plan = [["cool", 26, "开 · 制冷 26 ℃"], [null, 0, "关闭"], ["fan", 26, "开 · 送风"], ["cool", 20, "开 · 制冷 20 ℃（更低）"]];
  const odu = O3[BILL_S], bg = odu.gw;
  let glow = false;
  DEMO.tick = (dt) => {
    const tot = billBadges.reduce((a, b) => a + b.u.kw, 0) || 1, mx = Math.max(...billBadges.map((b) => b.u.kw), 0.01);
    for (const b of billBadges) {
      b.kwh += (b.u.kw * dt * 6) / 60; // 演示加速：1 秒 ≈ 6 分钟用电
      const kw = b.u.kw, lv = !b.u.on ? "off" : kw >= mx * 0.8 ? "fast" : kw >= mx * 0.3 ? "mid" : "slow";
      const word = { off: "不用电", fast: "用电最快", mid: "用电中等", slow: "用电很慢" }[lv];
      b.el.className = `kwh-badge lv-${lv}`;
      b.el.innerHTML = `<div class="kb-h"><b>${b.u.no}</b><i>${word}</i></div><span>${kw.toFixed(2)}<small> kW</small></span>
        <div class="kb-bar"><s style="width:${((kw / tot) * 100).toFixed(0)}%"></s></div><em>累计 ${b.kwh.toFixed(2)} kWh · 占 ${((kw / tot) * 100).toFixed(0)}%</em>`;
    }
    gwGlow({ gwList: [bg] }, glow);
  };
  try {
    // ① 原本状态：四个房间各用各的，外机只有一块总电表，分不清每户用了多少
    mark(0);
    S.floor = BF;
    const c3 = new THREE.Vector3((unitX(4) + unitX(7)) / 2, ceil(BF) - 0.4, CZ);
    fly(c3, c3.clone().add(new THREE.Vector3(0.5, 6, 13.5)));
    caption("① 原本状态", "205～208 各用各的空调，电费却只有一块总表", `<ul class="dc-list">${us.map((u, k) => `<li><b>${u.no}</b>${plan[k][2]}</li>`).join("")}</ul><p class="dc-note">多联机只有外机一块总电表，每一户用了多少电分不清，收费困难；想按每一户单独收费</p>`);
    us.forEach((u, k) => {
      const [m, set] = plan[k];
      powerOn(u, !!m);
      if (m) Object.assign(u, { mode: m, set, fan: m === "cool" && set < 24 ? "high" : "auto", temp: [28.4, 28, 28.8, 29.6][k] });
      u.fault = null;
      badge(u);
    });
    render();
    await wait(2500, id);
    caption("① 原本状态", "每户实际用电差别很大", `<p class="dc-note">制冷温度设得越低、压缩机分配给它的负荷越大，用电越多；关闭的 206 不用电。按面积平摊电费，用得少的户吃亏</p>`);
    await wait(3000, id);
    if (until === 0) return; // 方案库 ① 原本状态：停在各户用电不一样的画面
    // ② 推荐产品：在外机里装 A02SG → 接线 → 计量 → 上云出分户账单
    mark(1);
    // ③ 在同层 2F-B 外机（带 205～208）里装 A02SG：拆左门板 → 卡到电控仓导轨上 → 接线（镜头靠近，平台栏杆自动隐藏）
    odu.g.updateMatrixWorld(true);
    gwSet(bg, false);
    // 先飞到平台东面外侧，看到外机正面，再顺着正面往前推近；直接从内机视角斜飞过去会穿过楼体和 2F 配电柜
    // 外机这一段藏掉别的楼层、房间的标签（1F 的 101～107、商铺标签会叠在外机上），只留 2F-B 外机和 A02SG 的
    odu.label.element.classList.add("tag-keep");
    document.body.classList.add("gw-closeup");
    caption("② 推荐产品", `前往 ${oduName(S.odu[BILL_S])}`, `<p class="dc-note">205～208 的内机都接在这台外机上，在它的电控仓里装 A02SG</p>`);
    fly(odu.g.localToWorld(new THREE.Vector3(-0.2, 0.8, 0)), odu.g.localToWorld(new THREE.Vector3(0.8, 2.0, 5.0)));
    await wait(1300, id);
    await installGw(bg, odu.g, GW_SWAP.on ? S75_STEPS : A02_STEPS, [0, 0.03, 0.04], [0.1, 0.13, 1.25], id, { no: "②", where: `拆下 ${oduName(S.odu[BILL_S])}左侧检修门板，卡装到电控仓 35 mm 导轨上` });
    // ④ A02SG 分户计量（高亮）：镜头退到外机正前方
    document.body.classList.add("gw-closeup");
    glow = true;
    fly(odu.g.localToWorld(new THREE.Vector3(-0.1, 0.75, 0.3)), odu.g.localToWorld(new THREE.Vector3(0.3, 1.3, 2.4)));
    caption("② 计量", "A02SG 监测每个房间内机的用电量", `<p class="dc-note">A02SG 读取 ${oduName(S.odu[BILL_S])}总线上 205～208 每台内机的运行和负荷，把外机电量按实际耗电分摊到各房间</p>`);
    await wait(3000, id);
    // 上云：云端账单
    uplink.from(odu.g.localToWorld(new THREE.Vector3(0, 1.5, 0)));
    controls.minDistance = 3; // 镜头拉远回 2F，恢复平时的最近 3 m
    document.body.classList.remove("gw-closeup");
    uplink.set(true);
    fly(c3, c3.clone().add(new THREE.Vector3(0.5, 6, 13.5)));
    const rows = () => billBadges.map((record) => `<tr><td><b>${record.u.no}</b> ${record.u.name}</td><td>${record.u.on ? (MODES[record.u.mode] + (record.u.mode !== "fan" ? ` ${record.u.set} ℃` : "")) : "关闭"}</td><td>${record.kwh.toFixed(2)} kWh</td></tr>`).join("");
    caption("② 上云 · 效果", "飞奕云平台汇总各房间用电记录", `<p class="dc-note">记录显示在右侧「分户计量 · 云端记录」，每个房间的用电量单独汇总</p>`);
    S.billDemo = () => `<section class="cc demo-billcard"><header class="cc-h"><h3>分户计量 · 云端记录<small>2F 公司2 205～208</small></h3></header>
      <table class="dc-bill"><thead><tr><th>房间</th><th>状态</th><th>电量</th></tr></thead><tbody>${rows()}</tbody></table>
      <p class="note">2F-B 外机里的 ${GW_SWAP.on ? "S75G" : "A02SG"} 采集 → 飞奕云平台按房间汇总电量</p></section>`;
    setSide("vp", true);
    for (let n = 0; n < 12; n++) {
      render();
      $(".vp")?.scrollTo({ top: 0, behavior: "smooth" });
      await wait(500, id);
    }
    uplink.set(false);
    if (until === 1) return; // 方案库 ③ 推荐产品：停在账单出来的画面
    caption("完成", "演示结束", `<p class="dc-note">左侧数据看板「分户计费」里可以看各户本月账单；点下方步骤条可以重看任一步，点右上角「停止演示」退出</p>`);
    mark(BILL_STEPS.length); // 步骤条留着，等用户点某一步或停止演示
  } catch (e) {
    if (e !== "stop") throw e;
  }
}

// ---------- 方案库（网址带 lib=N，见 plan-library.js；不带 lib 就是原来的场景）----------
const LIB_N = Number(new URLSearchParams(location.search).get("lib"));
// 镜头（照「播放演示」里的取景）：home 全楼；odu 屋面 3F-B 外机通讯端子；bus 外机 → 屋面配电柜的总线；rcab 屋面配电柜正前方（柜门开着看 A03FG）；roof 屋面全景（外机、配电柜、云平台）
const ROOF_CAB = CABS[CABS.length - 1];
const roofPt = (x, y, z) => (ROOF_CAB.g.updateMatrixWorld(true), ROOF_CAB.g.localToWorld(new THREE.Vector3(x, y, z)));
const LIB_CAM = {
  home: () => fly(HOME.target.clone(), HOME.pos.clone()),
  room: () => { const c = new THREE.Vector3(-0.3, RY + 0.3, -3.2); fly(c, c.clone().add(new THREE.Vector3(0, 19.5, 13.5))); }, // 11-17：从更高处往下看，左边配电室、右边外机都在画面中间一条，不再是一大片空屋面 // 屋面全貌：左边配电室、右边外机和配电柜（11-17 配电室加大后整间都框进来） // 屋面配电室（集中控制 ① 原本状态）
  roomPwr: () => { const F = ROOM.fei, c = new THREE.Vector3(F.x - 0.7, RY + 0.55, F.z + 0.25); fly(c, c.clone().add(new THREE.Vector3(1.1, 0.9, 2.6)), { orbit: true, dur: 2.6 }); }, // 室内取电·配电室取电：近看电表柜底部 → 飞奕配电柜底部（参考 41）
  roomIn: () => { const c = new THREE.Vector3(ROOM.cx - 0.5, RY + 0.5, ROOM.cz - 2.2); fly(c, c.clone().add(new THREE.Vector3(3.2, 3.4, 4.2)), { orbit: true, dur: 2.6 }); }, // 室内取电：配电室里，电表柜和飞奕配电柜都在画面里（11-18）
  odu: () => { const B = ROOF_BUS, p = B.g.localToWorld(new THREE.Vector3(...B.pts[0])); p.y += 0.25; fly(p, p.clone().add(new THREE.Vector3(0.9, 1.3, 3.0))); },
  bus: () => { const B = ROOF_BUS, a = B.g.localToWorld(new THREE.Vector3(...B.pts[0])), b = B.g.localToWorld(new THREE.Vector3(...B.pts[4])), m = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.45, 0)); fly(m, m.clone().add(new THREE.Vector3(0.5, 1.1, 2.9))); },
  f2: () => { const c = new THREE.Vector3((unitX(4) + unitX(7)) / 2, ceil(1) - 0.4, CZ); fly(c, c.clone().add(new THREE.Vector3(0.5, 6, 13.5))); }, // 2F 公司2 205～208
  bodu0: () => { const g = O3[BILL_S].g; g.updateMatrixWorld(true); fly(g.localToWorld(new THREE.Vector3(-0.2, 0.8, 0)), g.localToWorld(new THREE.Vector3(0.8, 2.0, 5.0))); }, // 分户计费推荐产品：和动画第一个镜头（前往外机）一样，点了接着播不再前后拉一下
  s75: () => { const g = O3[BILL_S].g, bg = O3[BILL_S].gw, b = bg?.base ?? new THREE.Vector3(); g.updateMatrixWorld(true); fly(g.localToWorld(new THREE.Vector3(0, 0.03, 0.04).add(b)), g.localToWorld(new THREE.Vector3(0.1, 0.13, 1.25).add(b)), { orbit: true, dur: 1.8 }); }, // 2F-B 外机电控仓里的 S75G 近景（集中控制「分布」推荐产品）
  bodu: () => { const g = O3[BILL_S].g; g.updateMatrixWorld(true); fly(g.localToWorld(new THREE.Vector3(-0.1, 0.75, 0.3)), g.localToWorld(new THREE.Vector3(0.3, 1.3, 2.4))); }, // 2F-B 外机正面（A02 装在里面）
  rcab: (o) => fly(roofPt(0.05, CH / 2 + 0.1, 0), roofPt(0.3, CH / 2 + 0.45, 2.8), o), // 柜门正前方，整台柜子和开着的门都在画面里，A03FG 在正中
  meter: () => { const B = ROOM.bill, [x, y, z] = B.meter, L = (a, b, c) => B.g.localToWorld(new THREE.Vector3(a, b, c)); fly(L(x, y, z), L(x + 0.15, y + 0.15, z + 1.2), { orbit: true, dur: 1.8 }); }, // 分户计费：配电室原有配电柜里的电表 // 分户计费：屋面配电柜里的电表
  ct: () => { const B = ROOM.bill, [x, y, z] = B.ct, L = (a, b, c) => B.g.localToWorld(new THREE.Vector3(a, b, c)); fly(L(x, y, z), L(x + 0.12, y + 0.3, z + 0.95), { orbit: true, dur: 1.8 }); }, // 分户计费：电表下面的 3 只互感器 // 分户计费：电表下面的 3 只互感器
  roof: () => { const c = roofPt(2.5, 0.8, 0); fly(c, c.clone().add(new THREE.Vector3(4, 5, 9))); },
};
// 方案库 ① 原本状态：播预警动画的「① 原本状态」（室外升温 → 屋面外机发热、冷凝压力超预警），停在那里；离开 ① 就收掉（环境、外机预警都还原）
function libOriginStop() {
  if (!DEMO.on || !DEMO.only) return; // 只收方案库自己起的那段，用户手动点的「播放演示」不管
  if (DEMO.s >= 0) S.odu[DEMO.s].fault = false;
  setSide("vp", false); // 分户计费推荐产品会打开右侧账单
  S.outdoorT = DEMO.t0 ?? S.outdoorT;
  slider.value = S.outdoorT;
  stopDemo(true);
}
// 方案库分户计费（lib=2）：2F-B 外机电控仓里的 A02SG 换成 S75G（11-13 用户：S75G 就装在 A02 的位置上）。
//   做法：S75G 造型挂在 A02SG 那个网关组里（同样毫米、背面贴导轨），A02 自己的造型藏掉；安装动画、接线、闪光照旧用这个组。不在 lib=2 时换回 A02。
const GW_SWAP = { on: false, m: null };
function gwSwap(on) {
  const gw = O3[BILL_S]?.gw;
  if (!gw) return;
  if (on && !GW_SWAP.m) {
    GW_SWAP.m = PRODUCTS.find((p) => p.id === "S75G").build();
    gw.m.add(GW_SWAP.m);
    GW_SWAP.a02W = gw.wires;
    GW_SWAP.s75W = s75Wires(gw.parent, gw.base, gw.wireOpt);
    const k4 = PRODUCTS.find((p) => p.id === "4G开关").build();
    k4.scale.setScalar(0.001);
    k4.scale.y /= O3[BILL_S].g.scale.y; // 外机拉高了，空开压回原样
    k4.position.set(-0.39, 0.8 - 0.04, gw.base.z);
    gw.parent.add(k4);
    GW_SWAP.k4 = k4;
    GW_SWAP.k4tag = tag(gw.parent, "4G 空开", [-0.39, 0.87, gw.base.z + 0.07], "tag tag-dim tag-keep", 6);
    // 11-19 用户：S75G 场景里加电表和互感器，和 S75G 一样装在外机电控仓里——S75G 下面一排：左电表、右 3 只互感器，三根相线从仓底上来穿过互感器接进电表
    // 参考 49（11-19 用户）：S75G 那一排（4G 空开、S75G、端子）整体往下挪；空出来的左上角（绿框）装电表，电表下面是互感器
    if (CAB_ROOM && !BILL_ROOM) {
      const par = gw.parent, sy = 1 / (par.scale.y || 1), z = gw.base.z, DY = 0.04; // DY：外机局部坐标往下挪多少（11-19 用户：原来挪太多，往上回一点）
      gw.m.position.y -= DY;
      k4.position.y -= DY;
      // 11-19 用户：4G 空开上面的进线断了——空开往下挪以后，进线下端（原来空开顶上的接线口）离空开顶有一截空；每根往下接一段，插进空开顶部
      { par.updateMatrixWorld(true); const kb = new THREE.Box3().setFromObject(k4).applyMatrix4(new THREE.Matrix4().copy(par.matrixWorld).invert()), top = Number.isFinite(kb.max.y) && kb.max.y > 0.5 ? kb.max.y - 0.006 : 0.768; // 空开模型还没载好时按量好的顶边（0.774）
        const own = new Set(GW_SWAP.s75W.map((w) => w.m));
        for (const m of [...par.children]) {
          const pa = m.isMesh && !own.has(m) && m.geometry.parameters?.path ? m.geometry.parameters : null;
          if (!pa) continue;
          const e0 = pa.path.getPoint(0), e1 = pa.path.getPoint(1), e = e0.y < e1.y ? e0 : e1; // 往下的那一头
          if (Math.abs(e.x - (kb.min.x + kb.max.x) / 2) > 0.025 || e.y < top + 0.004 || e.y > top + 0.12) continue;
          const ext = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(e.clone().add(new THREE.Vector3(0, 0.002, 0)), new THREE.Vector3(e.x, top, e.z)), 4, pa.radius ?? 0.0013, 6), m.material);
          ext.userData.k4ext = true;
          par.add(ext);
          (GW_SWAP.k4ext ??= []).push(ext);
        } }
      gw.base.y -= DY;
      GW_SWAP.k4tag.position.y -= DY;
      // S75G 的接线按挪过的位置重新画（整根平移会和线槽脱开）
      for (const w of GW_SWAP.s75W) (w.m.removeFromParent(), w.m.geometry.dispose());
      GW_SWAP.s75W = s75Wires(par, gw.base, { ...gw.wireOpt, ky: 0.765 - DY });
      const MG = new THREE.Group(); // MG 里竖向是真实米数（抵消外机竖向拉高），外机局部 y = MG 的 y × sy
      par.add(MG);
      MG.scale.y = sy;
      const yRail = 1.34, xM = -0.28; // 绿框：仓顶边框和导轨之间、空开右边（让开空开往上的线）
      box(0.2, 0.035, 0.0075, mat(COLORS.steel, { rough: 0.45, metal: 0.4 }), [xM, yRail, z - 0.004], MG); // 电表那根短导轨
      const em = PRODUCTS.find((q) => q.id === "电表").build();
      em.scale.setScalar(0.001);
      em.position.set(xM, yRail - 0.05, z);
      MG.add(em);
      const ctX = [xM - 0.032, xM, xM + 0.032], ctY = 1.215;
      new GLTFLoader().load(ctUrl, (gl) => {
        const src = gl.scene, bb = new THREE.Box3().setFromObject(src), szz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), sc = 0.032 / Math.max(szz.x, szz.y, szz.z);
        for (const x of ctX) { const w = new THREE.Group(), m = src.clone(true); m.scale.setScalar(sc); m.position.copy(c).multiplyScalar(-sc); w.add(m); w.rotation.x = Math.PI / 2; w.position.set(x, ctY, z + 0.025); MG.add(w); }
      }, undefined, (e) => console.warn("互感器模型没加载出来，已跳过：", e));
      ["#f2b705", "#2e9d4f", "#d8342b"].forEach((col, i) => { // 三根相线从下面上来，穿过互感器，接到电表底部
        const x = ctX[i], xs = xM - 0.075 - i * 0.012, yl = ctY - 0.045 - i * 0.01;
        const pts = [[xs, 1.85, z + 0.025], [xs, yl, z + 0.025], [x, yl, z + 0.025], [x, yRail - 0.06, z + 0.025], [x, yRail - 0.045, z + 0.015]];
        MG.add(new THREE.Mesh(new THREE.TubeGeometry(bend(pts, 0.01), 80, 0.0025, 6), mat(col, { rough: 0.5 })));
      });
      GW_SWAP.meterG = MG;
      GW_SWAP.meterTag = tag(MG, "电表 + 互感器", [xM, yRail + 0.1, z + 0.07], "tag tag-dim tag-keep", 6);
      GW_SWAP.meterAt = { par, meter: [xM, (yRail - 0.02) * sy, z], ct: [xM, ctY * sy, z] };
    }
    // 原来那个 2P 断路器（白色小方块 + 蓝手柄，x -0.39）
    GW_SWAP.oldBrk = gw.parent.children.filter((o) => o.isMesh && Math.abs(o.position.x + 0.39) < 0.002 && o.position.y > 0.79 && o.position.y < 0.82);
    GW_SWAP.s75W.forEach((w) => wireGrow(w, 0));
  }
  if (GW_SWAP.m && GW_SWAP.on !== on) {
    const shown = gw.wires[0] ? (gw.wires[0].m.visible ? 1 : 0) : 1;
    gw.wires.forEach((w) => wireGrow(w, 0));
    gw.wires = on ? GW_SWAP.s75W : GW_SWAP.a02W;
    gw.wires.forEach((w) => wireGrow(w, shown));
  }
  GW_SWAP.on = on;
  gw.t.element.textContent = on ? "S75G 多联机控制器" : "A02SG 网关";
  gw.id = on ? "S75G" : "A02SG"; // 安装字幕「安装 S75G 网关」
}
// 每帧：A02 的造型是陆续加载的，按 GW_SWAP.on 把 A02 本体藏 / 显（复制出去的外机里的那份也一样）
function gwSwapTick() {
  if (GW_SWAP.k4) { // 4G 空开跟着 S75G 一起出现（安装动画里 S75G 卡上导轨时才有），原来的断路器在 S75G 模式下藏掉
    const gw = O3[BILL_S]?.gw, show = GW_SWAP.on && !!gw?.m.visible;
    if (GW_SWAP.meterG) { const sm = !!GW_SWAP.on && (LIB.ch === "dist" || LIB.ch === "mix") && LIB.stage !== 1; /* 11-19 用户：预设安装时电表、互感器已经装好了（原本状态里还没有） */ GW_SWAP.meterG.visible = sm; GW_SWAP.meterTag.visible = sm; }
    GW_SWAP.k4.visible = show;
    GW_SWAP.k4tag.visible = show;
    for (const o of GW_SWAP.oldBrk) o.visible = !GW_SWAP.on;
  }
  const hide = (grp, s75) => { for (const c of grp.children) if (c !== s75 && !c.isCSS2DObject) c.visible = !GW_SWAP.on; if (s75) s75.visible = GW_SWAP.on; };
  const gw = O3[BILL_S]?.gw;
  if (gw && GW_SWAP.m) hide(gw.m, GW_SWAP.m);
  for (const a of ROW.a02By?.a02 ?? []) if (a?.userData.s75) hide(a, a.userData.s75);
}
let LIB_PREV = null;
const asDist = (L) => L.ch === "dist" || (L.ch === "mix" && L.sub === 1); // 推荐产品 / 节能效益 / 预设安装 按 S75G 讲
function libScene(L) {
  const on = L.open && !!L.plan;
  // 11-19 用户：点节能效益不和场景里任何东西联动——场景保持上一块的样子，只出节能效益的 UI
  if (on && L.stage === 5 && CAB_ROOM && !BILL_ROOM && LIB_PREV && LIB_PREV.plan === L.plan && LIB_PREV.ch === L.ch && LIB_PREV.tab === L.tab && LIB_PREV.tray === L.tray && LIB_PREV.mount === L.mount) { libOriginStop(); return; }
  LIB_PREV = { plan: L.plan, ch: L.ch, tab: L.tab, tray: L.tray, mount: L.mount, stage: LIB_PREV?.stage };
  if (CAB_ROOM) {
    setIndoor(on && /室内/.test(L.tab ?? ""));
    if (!BILL_ROOM) roofCabFit(L.qty?.systems ?? 4, INDOOR.on ? "wall" : L.mount ?? "stand");

    { const md = on && L.ch !== "dist" ? (["share", "pipe"].includes(L.tray) ? L.tray : "share") : "share"; if (TRAY_API.mode !== md) { TRAY_API.mode = md; termRoute(!!CAB_FIT.wall?.visible); TRAY_API.build(TRAY_API.last ?? null); } }
    ROOM.fade?.(on && L.stage === 6);
    ROOF_CAB.g.position.copy(CAB_BASE);
    const noCab = on && L.plan?.cabStart && L.stage === 1;
    const DIST = on && L.ch === "dist"; // 11-19：集中控制选了「分布」——每台外机装 S75G，不要飞奕配电柜
    ROOF_CAB.g.visible = !noCab && !BILL_ROOM && !DIST && !(on && L.stage === 6 && L.ch !== "dist"); // 11-19 用户：配套数量里柜子跟着外机往左挪，原来位置那台不要留 // 分户计费没有飞奕配电柜（电表、互感器在配电室原有柜子里）
    if (DIST) for (const w of TERM.lines) (w.m.visible = false), (w.tb.visible = false);
    else if (!BILL_ROOM) for (const w of TERM.lines) w.tb.visible = true;
    ROOF_CAB.label.visible = ROOF_CAB.g.visible;
    growTube(ROOM_LINE, BILL_ROOM || (on && L.ch === "dist") || (on && L.stage === 1) ? 0 : 1); // 11-19 用户：配套数量里配电室取电线（无桥架时连钢管）也要在，接到配套数量的柜子上（row6Term 里重接）
    ROOM_PWR.hot = false;
  }
  const dist = on && asDist(L);
  gwSwap(on && (L.plan?.anim === "bill" || dist || L.ch === "mix"));
  if (on && LIB_PREV.stage !== undefined && LIB_PREV.stage !== L.stage) { libOriginStop(); CAB_FIT.wallHold = false; if (CAB_FIT.wallM) CAB_FIT.wallM.opacity = 1; } // 11-19：换块时先停掉上一块还在播的那一步，下面才能按这一块摆（例如推荐产品要开门、显示装好的 S75G）
  LIB_PREV.stage = L.stage;
  { const bg = O3[BILL_S]?.gw; if (bg?.door && !DEMO.on) (bg.door.visible = true), bg.door.position.set(0, 0, 0); } // 点 S75G 小卡拆掉的检修门板：换块时装回去
  document.body.classList.remove("gw-closeup");
  if (dist && !DEMO.on) { // 分布：推荐产品是装好的样子（拆掉检修门板看得到 S75G），别的块先不装
    const bg = O3[BILL_S].gw;
    gwSet(bg, L.stage === 3 || L.stage === 6 || L.stage === 5);
    if (L.stage === 3 || L.stage === 4 || L.stage === 5) { if (bg.door) bg.door.visible = false; document.body.classList.add("gw-closeup"); controls.minDistance = 0.3; } // 11-19 用户：推荐产品打开外机盖子显示装好的 S75G；预设安装、节能效益门也开着
  }
  libOriginStop();
  for (const o of OLD_CAB) o.traverse((x) => (x.visible = !on));
  // ③ ④ 屋面配电柜开着门、不受镜头远近自动开关；别的块交还给自动开关
  const st = on ? (L.stage === 4 && L.plan.steps?.length ? (L.plan.steps[L.step] ?? {}) : (L.plan.stages?.[L.stage] ?? {})) : {};
  ROOF_CAB.open = !!st.door;
  ROOF_CAB.lock = on;
  if (CAB_ROOM && !BILL_ROOM && on && !DEMO.on && L.ch !== "dist" && (L.stage === 3 || L.stage === 5 || L.stage === 6)) gwPlace(ROOF_CAB, true);
  if (CAB_ROOM && on && !DEMO.on && L.ch === "mix" && L.stage === 6) gwSet(O3[BILL_S].gw, true); // 混合配套数量：两边都按装好的摆 // 11-19：推荐产品是装好的样子——A03FG、30W 电源、外机端子线都要在 // 方案库里柜门只听方案的（③ ④ 开着，别的块关着），不跟镜头远近自动开关
  controls.minDistance = on ? 0.3 : 3; // 平时最近 3 m，方案库要贴近看外机端子、柜里的网关
  // 总线：引线那一步发橙光、光点流动；外机通讯端子牌在 ② 和引线那一步亮出来
  const busStep = on && L.stage === 4 && st.cam === "bus";
  if (ROOF_BUS.hot !== busStep) ROOF_BUS.hot = busStep;
  ROOF_BUS.odTag.visible = busStep || (on && L.stage === 2);
  // ① 原本状态、③ 推荐产品：播预警动画里对应的那一段（③ 先瞬间做完 ① 再播引线 + 安装接线），镜头、柜门由动画自己管
  // ① 原本状态、③ 推荐产品的动画不自己放（11-12 用户：进来先别播，点「▶ 播放」才播），见下面 libPlay
  // 进 ⑥ 时镜头要是贴着柜子、外机（推荐产品停在柜里特写）：先把镜头往后、往上退出来，退到外面再换成 ⑥ 的屋面摆法；
  //   不然 ⑥ 新摆的外机正好占在镜头跟前，一开始就像穿进外机里（11-12 用户：推荐产品到配套数量中间穿模）
  ROW.pending = null;
  // 分布 / 混合（S75G）：外机在楼右侧，配套数量按外机加楼层（每层 2 台，4 套以内不加）
  const DISTL = CAB_ROOM && on && L.ch === "dist", MIX6 = CAB_ROOM && on && L.stage === 6 && L.ch === "mix", s75row = CAB_ROOM && on && L.stage === 6 && (L.ch === "dist" || MIX6);
  ROW.keepSide = MIX6; // 混合：1F / 2F 楼右侧的 S75G 外机不藏
  if (CAB_ROOM && (DISTL || FL.dist)) distSet(DISTL);
  if (CAB_ROOM && (s75row || FL.k)) {
    const nD = MIX6 ? (L.qty.systemsD ?? 4) : L.qty.systems, kOld = FL.k, k = floorsSet(s75row ? Math.ceil(Math.max(0, nD - 4) / 2) : 0, s75row ? nD : 0);
    if (ROW.g.position.y !== k * H) ROW.shown = -1; // 楼层变了：配套数量那排按新高度重摆（牌子、端子线）
    ROW.g.position.y = k * H; // 屋面那排（配套数量摆的外机、柜子）跟着楼层一起抬高
    if (s75row && !MIX6 && (k !== kOld || !FL.cam)) { const top = (NF + k) * H, t = new THREE.Vector3(W / 2, top / 2 - 1, 0); fly(t, t.clone().add(new THREE.Vector3(16, 3, 18).multiplyScalar(Math.max(1, top / 19))), { orbit: true, dur: 1.6 }); }
    FL.cam = s75row;
  }
  const want = on && L.stage === 6 && (!s75row || MIX6) ? L.qty.systems : 0, mode = (L.plan?.row ?? "a03") + (INDOOR.on ? "-in" : L.mount === "wall" ? "-w" : ""); // 11-19 用户：左侧切壁挂 / 落地，配套数量的柜子要跟着重摆 // 分布：配套数量每台外机一个 S75G（和分户计费同一套摆法） // 室内 / 室外取电切换时 ⑥ 重摆
  if (false && want && ROW.shown <= 0 && camera.position.distanceTo(controls.target) < 3) { // 11-19 用户：进配套数量镜头回弹——不再先退一段再飞，直接一次平滑飞到屋面全景（libRow 里 orbit）
    const back = camera.position.clone().sub(controls.target).setY(0);
    if (back.lengthSq() < 1e-6) back.set(0, 0, 1);
    back.normalize();
    fly(controls.target.clone().add(new THREE.Vector3(0, 0.5, 0)), camera.position.clone().addScaledVector(back, 3.5).add(new THREE.Vector3(0, 3, 0)));
    ROW.pending = mode; // 退出来的这段镜头飞完（popTick 里看 anim 空了）再摆 ⑥
  } else libRow(want, mode);
  // 参考 50（11-19 用户）：混合点配套数量，默认看整栋楼（楼顶集中那排、楼右侧分布那几层都在画面里）；加了楼层就跟着往后拉、往上抬
  if (MIX6 && (LIB_PREV.mixCam !== FL.k || !LIB_PREV.mixOn)) {
    // 参考 51（11-19 用户）：从右前方高处往下看——整个屋面（配电室、集中那几排外机）和楼右侧分布的外机都在画面里
    const up = FL.k * H, t = new THREE.Vector3(1.0, 6.5 + up / 2, 0), dir = new THREE.Vector3(0.62, 0.95, 0.85).normalize();
    fly(t, t.clone().addScaledVector(dir, 82 + FL.k * 11), { orbit: true, dur: 1.6 });
  }
  LIB_PREV.mixCam = FL.k; LIB_PREV.mixOn = MIX6;
  // 11-19 用户：点配套数量第一次端子线不对、再点一次才对——libRow 台数没变时直接返回，前面 roofCabFit 又把端子线接回原柜位置；这里每次都按配套数量的柜子重接
  if (want && CAB_ROOM && !BILL_ROOM && L.ch !== "dist") row6Term();
}
// ---------- 方案库 ⑥ 配套数量：按填的外机系统数画（11-12 用户：每 4 个外机系统一个 A03FG，集中摆放；一开始 4 套；配电柜永远在外机前面；
//   新加的外机有冷媒气管 / 液管；不加楼层；点 + 要直观看到加了几台） ----------
// 规则：⑥ 里全部外机都摆在屋面上（1F、2F 侧面平台的 4 台先藏起来），填几套屋面就有几台，头顶号牌 1～n；屋面原有 4 台是 1～4，新加的从 5 起，往西、往屋面前沿一排排摆（一排 12 台）。
//   新加的每台外机头顶一块号牌（第几套），一对冷媒管（气管橙、液管蓝）架空越过后面几排，沿屋面后沿走到东北角，顺楼东侧下到它接的那一层（1F～4F 轮着接）。
//   点 + 新出现的外机、A03FG 从上面落下来、闪一下蓝光；点 − 收掉的缩回去。
// 配电柜（照屋面配电柜复制，门开着）一个柜子放 4 个 A03FG，排在屋面所有外机的前面一排，挨着往西排开。都是示意，不进场景原来的计算。
// 11-19 用户：配套数量（室外）飞奕配电柜不动、一直在外机左边；外机一排只放 10 台，多了另起一排——第 1 排是原来那 4 台（柜子右边），第 5 台起往前另起排
// 11-19 用户：壁挂时靠墙那一排先加满 10 台再另起一排，柜子跟着往左挪、一直在这排外机左边靠墙（ROW_F：第 1 排放几台，壁挂 10、落地 4）
let ROW_F = 4;
const ROW_N = 10, rowOf = (u) => (u < ROW_F ? 0 : 1 + Math.floor((u - ROW_F) / ROW_N)), colOf = (u) => (u < ROW_F ? u : (u - ROW_F) % ROW_N), unitXZ = (u) => [RX - 1.5 * colOf(u), ROOF_UZ + 1.85 * rowOf(u)];
const ROW = { unitsBy: {}, tagsBy: {}, a02By: {}, mode: "a03", shown: -1, g: new THREE.Group(), units: [], unitTags: [], cabs: [], gws: [], lines: [], roofHide: null, top: null, fx: [], view: "" };
world.add(ROW.g);
const LIB_SIDE = [0, 1, 2, 3], GW_PER = 4, GW_SLOTS = [71, 111, 151, 191];
// A03FG 有 4 路、8 路两种（同一个产品、同一个模型，11-18 用户）：满 8 套用一个 8 路，剩下不到 8 套的按 4 套一个 4 路
//   例：6 套 = 4 路 × 2；12 套 = 8 路 × 1 + 4 路 × 1；21 套 = 8 路 × 2 + 4 路 × 2（剩 5 套）
// 飞奕配电柜尺寸跟着外机套数（11-18 用户）：不到 12 套 500×600×200，12 套起 600×800×200（宽 × 高 × 深，mm）
const CAB_S = (n) => (n >= 12 ? [0.6, 0.8, 0.2] : [0.5, 0.6, 0.2]);
// 11-19 用户：只要用到两个 4 路就自动变成 8 路——4 套 = 4 路 × 1；5～8 套 = 8 路 × 1；9～12 套 = 8 路 + 4 路；13～16 套 = 8 路 × 2
const gw8 = (n) => Math.floor(n / 8) + (n % 8 > 4 ? 1 : 0), gw4 = (n) => (n % 8 >= 1 && n % 8 <= 4 ? 1 : 0), gwCount = (n) => (n ? gw8(n) + gw4(n) : 0);
const PORTS = (n, i = 0) => (i < gw8(n) ? 8 : 4); // 第 i 个 A03FG 是几路（8 路排在前面）
const gwText = (n) => [gw8(n) && `8 路 × ${gw8(n)}`, gw4(n) && `4 路 × ${gw4(n)}`].filter(Boolean).join(" + ");
const setVis = (o, v) => o && o.traverse((x) => (x.visible = v));
const stripTags = (g) => { const t = []; g.traverse((o) => o.isCSS2DObject && t.push(o)); t.forEach((o) => (o.element.remove(), o.removeFromParent())); g.traverse((o) => (o.userData.pick = null)); return g; };
const tube = (parent, pts, r, m) => { const path = bend(pts, r * 6); const t = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, Math.ceil(path.getLength() / 0.06)), r, 8), m); parent.add(t); return t; };
// 原来屋面上的东西（⑥ 里藏掉，换成复制件摆）：world 里整个在屋面标高以上的件，第一次用时记下来
function roofSet() {
  if (ROW.roofHide) return ROW.roofHide;
  const bb = new THREE.Box3(), list = [];
  for (const o of world.children) {
    if (o === ROW.g || o === rowTag || cabTags.includes(o) || o.userData.libKeep) continue; // libKeep：配电室、配电室出来的电源线
    if (o.isCSS2DObject) { if (o.position.y >= RY - 0.05) list.push(o); continue; }
    bb.setFromObject(o);
    if (!bb.isEmpty() && bb.min.y >= RY - 0.3) list.push(o);
  }
  return (ROW.roofHide = list);
}
let ODU_T = null;
const oduClone = () => { const g = stripTags((ODU_T ??= stripTags(O3[6].g.clone(true))).clone(true)); g.userData.sc = O3[6].g.scale.clone(); return g; }; // 屋面外机样板（4F-A），只当造型用
// 分户计费（a02）用 2F-B 那台的样子：左门板后面有电控仓，A02 装在仓里的导轨上（11-12 用户：A02 是装在外机里面的）；左门板拆掉，看得到里面的 A02
function oduCloneBay() {
  const src = O3[BILL_S];
  const g = src.g.clone(true);
  g.userData.sc = src.g.scale.clone(); // 外机统一 2 m
  const a02 = g.children[src.g.children.indexOf(src.gw.m)];
  if (GW_SWAP.m) a02.userData.s75 = a02.children[src.gw.m.children.indexOf(GW_SWAP.m)];
  const door = g.children[src.g.children.indexOf(src.doorL)]; // 左检修门板：平时关着；新加的那台先拆开，A02 飞进去后再关上（11-12 用户）
  door.position.set(0, 0, 0);
  a02.visible = true;
  stripTags(g);
  return { g, a02, door };
}
let CAB_T = null;
function cabClone() {
  if (!CAB_T) {
    const g = ROOF_CAB.g.clone(true);
    for (const m of [ROOF_BUS.wire.m, ROOF_BUS.ring]) { const i = ROOF_CAB.g.children.indexOf(m); if (i >= 0) g.children[i].visible = false; } // 外机引来的那根总线不跟着复制
    g.children[ROOF_CAB.g.children.indexOf(ROOF_CAB.door)].rotation.y = (ROOF_CAB.doorSign ?? -1) * 1.95; // 门开着（和原柜同一个方向）
    CAB_T = stripTags(g);
  }
  return CAB_T.clone(true);
}
// 屋面板 + 女儿墙 + 屋面牌（原来的屋面板在 roofSet 里一起藏了）
function topRoof() {
  if (!ROW.top) {
    const g = new THREE.Group();
    g.position.y = RY;
    box(W + 0.4, 0.25, D, ROOF_SLAB_M, [0, -0.125, 0], g);
    for (const [w, d, x, z] of [[W + 0.4, 0.12, 0, -D / 2 + 0.06], [W + 0.4, 0.12, 0, D / 2 - 0.06], [0.12, D, -W / 2 - 0.14, 0], [0.12, D, W / 2 + 0.14, 0]]) box(w, 0.6, d, MT.wall, [x, 0.3, z], g);
    tag(g, "屋面 · 外机", [-W / 2 - 0.4, 0.5, D / 2], "tag tag-floor");
    ROW.top = g;
    ROW.g.add(g);
  }
  return ROW.top;
}
// 出现 / 收起的动画：从 0.9 m 高处落下、放大到位，蓝光框闪两下；收起时缩回去
const POP_M = new THREE.MeshBasicMaterial({ color: "#2a9bff", transparent: true, opacity: 0, depthWrite: false });
// dur：动画几秒；pulses：光框闪几下；peak：光框最亮多少（A03FG 用更长、更亮、闪更多下，11-12 用户：加 A03FG 看不出来）
function rowPop(g, inOut, { glow = [1.25, 1.5, 0.95], drop = 0.9, dur = 0.55, pulses = 1, peak = 0.45 } = {}) {
  const fx = ROW.fx.find((f) => f.g === g) ?? (ROW.fx.push({ g, base: g.position.y, s0: g.scale.x, drop }), ROW.fx[ROW.fx.length - 1]);
  Object.assign(fx, { dur, pulses, peak });
  if (!fx.halo) { const k = 1 / fx.s0; fx.halo = new THREE.Mesh(new THREE.BoxGeometry(...glow.map((v) => v * k)), POP_M.clone()); fx.halo.position.y = (glow[1] / 2) * k; g.add(fx.halo); } // 产品造型是毫米、按比例缩小的，光框按比例放回来
  Object.assign(fx, { t: 0, dir: inOut, base: fx.base });
  if (inOut) setVis(g, true);
}
// 11-19 用户：方案库里除了空调相关的标识（内机、外机、公寓空调状态），其他标识都关掉——楼层、商铺、公司、住户、桥架 / 钢管 / 墙、配电室这些环境说明打上 tag-env，CSS 藏掉
const ENV_TAG = /住户|桥架|钢管|后墙|结构墙|屋面配电室|电表柜|原有配电柜|屋面 ·/;
let envT = 0;
function envTags(dt) {
  if (!LIB.open || (envT -= dt) > 0) return;
  envT = 1;
  document.querySelectorAll(".tag:not(.tag-env)").forEach((e) => { if (e.matches(".tag-floor, .tag-shop, .tag-co") || (e.matches(".tag-dim") && ENV_TAG.test(e.textContent))) e.classList.add("tag-env"); });
}
function popTick(dt) {
  envTags(dt);
  ROOM_PWR.tick(dt);
  ROOM.billDoor?.tick(dt);
  gwMergeTick(dt);
  bigMergeTick(dt);
  cabSizeTick(dt);
  gwSwapTick();
  if (ROW.pending && !anim) { const m = ROW.pending; ROW.pending = null; if (LIB.open && LIB.stage === 6) libRow(LIB.qty.systems, m); }
  gwFlyTick(dt);
  for (const f of ROW.fx) {
    if (f.t == null) continue;
    f.t = Math.min(1, f.t + dt / (f.dir ? f.dur : 0.3));
    const kt = f.dir ? Math.min(1, f.t * Math.max(1, f.dur / 0.55)) : f.t; // 落下用 0.55 秒，剩下的时间只闪光
    const k = f.dir ? 1 - (1 - kt) ** 3 : 1 - kt;
    if (f.g.userData.sc) f.g.scale.copy(f.g.userData.sc).multiplyScalar(Math.max(0.01, k)); else f.g.scale.setScalar(f.s0 * Math.max(0.01, k));
    f.g.position.y = f.base + (f.dir ? (1 - k) * f.drop : 0);
    f.halo.material.opacity = f.dir ? f.peak * Math.max(0, Math.sin(f.t * Math.PI * 2 * f.pulses)) : 0;
    if (f.t >= 1) {
      f.t = null;
      f.halo.material.opacity = 0;
      f.g.position.y = f.base;
      if (f.g.userData.sc) f.g.scale.copy(f.g.userData.sc); else f.g.scale.setScalar(f.s0);
      if (!f.dir) setVis(f.g, false);
      else f.halo.visible = true;
    }
  }
}
const rowTag = tag(world, "", [0, 0, 0], "tag tag-main tag-keep");
rowTag.visible = false;
const gwFlash = tag(world, "", [0, 0, 0], "tag tag-main tag-keep tag-gwnew");
gwFlash.visible = false;
// 放大飞入：flyer 是临时的 A03FG 造型（世界坐标），real 是柜里真的那个（到了才显示）
const GWF = { list: [], doors: [] }; // doors：A02 落位后正在关的门
window.__libRow = { ROW, GWF, GW_SWAP, O3, BILL_S, ROOM_PWR }; // 调试用
function gwFly(real, cab, text, id = "A03FG", door = null) {
  gwFlyStop();
  real.visible = false;
  cab.updateMatrixWorld(true);
  const to = cab.localToWorld(real.position.clone());
  const m = gateway(id, 1.0), s1 = real.getWorldScale(new THREE.Vector3()).y; // 柜子非等比缩放时，按世界里的真实大小
  const toCam = camera.position.clone().sub(to).setY(0).normalize();
  const from = to.clone().addScaledVector(toCam, 1.6).add(new THREE.Vector3(0, 1.1, 0)); // 柜子前上方、朝镜头这边
  world.add(m);
  m.position.copy(from);
  const mag = 6;
  m.scale.setScalar(s1 * mag);
  gwFlash.element.innerHTML = text;
  gwFlash.visible = true;
  GWF.list.push({ m, real, from, to, s1, mag, door, t: 0 });
}
const MERGE = { list: [], t: 0, real0: null, timer: 0 };
// 11-18 用户：两个 4 路合成 8 路看不出来——加一段放大版：两个大 A03FG（各带「4 路」牌）滑到一起，合成一个「8 路」，再缩小飞进柜里
const BIGM = { on: false, t: 0 };
const BIGM_GLOW = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshBasicMaterial({ color: "#22c55e", transparent: true, opacity: 0, depthWrite: false }));
BIGM_GLOW.visible = false;
world.add(BIGM_GLOW);
function bigMerge(real0, cab) {
  bigMergeStop();
  cab.updateMatrixWorld(true);
  const to = real0.getWorldPosition(new THREE.Vector3()), s1 = real0.getWorldScale(new THREE.Vector3()).y, mag = 7;
  const toCam = camera.position.clone().sub(to).setY(0).normalize(), side = new THREE.Vector3(toCam.z, 0, -toCam.x);
  const c = to.clone().addScaledVector(toCam, 1.7).add(new THREE.Vector3(0, 1.25, 0));
  const mk = (sgn) => { const m = gateway("A03FG", 1.0); m.scale.setScalar(s1 * mag); m.rotation.y = Math.atan2(toCam.x, toCam.z); world.add(m); const t = tag(world, "4 路", [0, 0, 0], "tag tag-main tag-keep tag-port"); return { m, t, from: c.clone().addScaledVector(side, 0.55 * sgn) }; };
  Object.assign(BIGM, { on: true, t: 0, a: mk(-1), b: mk(1), c, to, s1, mag });
  for (const x of [BIGM.a, BIGM.b]) x.m.position.copy(x.from);
}
function bigMergeStop() {
  if (!BIGM.on) return;
  for (const x of [BIGM.a, BIGM.b]) { x.m.removeFromParent(); x.t.removeFromParent(); x.t.element.remove(); }
  BIGM.on = false;
  BIGM_GLOW.visible = false;
}
function bigMergeTick(dt) {
  if (!BIGM.on) return;
  const B = BIGM, t = (B.t += dt), sm = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  const S0 = B.s1 * B.mag;
  // 0–0.35 冒出来；0.35–1.1 停着；1.1–1.9 滑到一起；1.9 合成（b 消失、a 鼓一下、牌子换 8 路、绿光炸开）；1.9–2.8 停着；2.8–3.6 缩小飞进柜里
  const pop = sm(t / 0.35), slide = sm((t - 1.1) / 0.8), fly = sm((t - 2.8) / 0.8);
  const merged = t >= 1.9;
  B.a.m.position.lerpVectors(B.a.from, B.c, slide);
  B.b.m.position.lerpVectors(B.b.from, B.c, slide);
  B.b.m.visible = !merged;
  B.b.t.visible = !merged && t < 1.7;
  const bump = merged ? 1 + 0.45 * Math.max(0, Math.sin(Math.min(1, (t - 1.9) / 0.5) * Math.PI)) : 1;
  B.a.m.scale.setScalar(S0 * pop * bump * (1 - fly) + B.s1 * fly);
  B.b.m.scale.setScalar(S0 * pop);
  if (fly > 0) B.a.m.position.lerpVectors(B.c, B.to, fly);
  if (merged && !B.done8) { B.done8 = true; B.a.t.element.textContent = "8 路"; B.a.t.element.classList.add("tag-port8"); }
  if (!merged) B.done8 = false;
  B.a.t.visible = fly < 0.6;
  for (const x of [B.a, B.b]) x.t.position.copy(x.m.position).add(new THREE.Vector3(0, 0.32 * (x.m.scale.x / S0) + 0.08, 0));
  const g = t - 1.9;
  BIGM_GLOW.visible = g > 0 && g < 0.9;
  if (BIGM_GLOW.visible) { BIGM_GLOW.position.copy(B.c); BIGM_GLOW.scale.setScalar(0.4 + 1.6 * (g / 0.9)); BIGM_GLOW.material.opacity = 0.55 * (1 - g / 0.9); }
  gwFlash.position.copy(B.c).add(new THREE.Vector3(0, 0.75, 0));
  if (t >= 3.6) bigMergeStop();
}
// 11-18 用户：根据数量换柜子看不出来——柜子换尺寸时：从旧尺寸鼓到比新尺寸大一圈再落回新尺寸，橙色光框闪几下，头顶一块大牌「换柜 旧 → 新」
const CABSZ = { list: [], timer: 0 };
const cabSzTag = tag(world, "", [0, 0, 0], "tag tag-main tag-keep tag-cabup");
cabSzTag.visible = false;
function cabSize(g, s0, s1, text) {
  if (!g.userData.szHalo) { const h = box(CW * 1.18, CH * 1.12, CD * 1.9, new THREE.MeshBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0, depthWrite: false }), [0, CH / 2, 0], g); g.userData.szHalo = h; }
  const floor = g.position.y - STAND * s1.y;
  CABSZ.list = CABSZ.list.filter((f) => f.g !== g);
  CABSZ.list.push({ g, s0: s0.clone(), s1: s1.clone(), floor, t: 0 });
  g.updateMatrixWorld(true);
  cabSzTag.element.innerHTML = text;
  CABSZ.tagY = g.localToWorld(new THREE.Vector3(0, CH + 0.45, 0)).y;
  cabSzTag.position.copy(g.localToWorld(new THREE.Vector3(0, CH + 0.45, 0)));
  cabSzTag.element.classList.remove("tag-cabup"); void cabSzTag.element.offsetWidth; cabSzTag.element.classList.add("tag-cabup"); // 每次升级重播一次标签动画
  cabSzTag.visible = !!text;
  CABSZ.timer = 3.2;
}
function cabSizeTick(dt) {
  for (const f of [...CABSZ.list]) {
    f.t += dt;
    const k = Math.min(1, f.t / 1.6), e = k * k * (3 - 2 * k), over = 1 + 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.25));
    const cur = f.s0.clone().lerp(f.s1, e).multiplyScalar(k < 0.8 ? over : 1 + (over - 1) * (1 - k) / 0.2);
    f.g.scale.copy(cur);
    f.g.position.y = f.floor + STAND * cur.y;
    f.g.userData.szHalo.material.color.set("#2a9bff"); // 升级：蓝光一圈圈闪
    f.g.userData.szHalo.material.opacity = 0.55 * Math.max(0, Math.sin(k * Math.PI * 6));
    f.g.updateMatrixWorld(true); cabSzTag.position.copy(f.g.localToWorld(new THREE.Vector3(0, CH, 0))); cabSzTag.position.y += 0.8 + 0.5 * e; // 标签在柜子正上方（比 A03FG 的「几路」牌高，免得叠在一起），跟着往上升
    if (k >= 1) { f.g.scale.copy(f.s1); f.g.position.y = f.floor + STAND * f.s1.y; f.g.userData.szHalo.material.opacity = 0; CABSZ.list.splice(CABSZ.list.indexOf(f), 1); }
  }
  if (CABSZ.timer > 0 && (CABSZ.timer -= dt) <= 0) cabSzTag.visible = false;
}
function gwMerge(a, b) {
  const idx0 = ROOF_CAB.g.children.indexOf(ROOF_CAB.gwList.find((x) => x.id === "A03FG").m);
  const objOf = (i) => (i % GW_PER === 0 ? ROW.cabs[Math.floor(i / GW_PER)]?.children[idx0] : ROW.gws[i]);
  const cab = ROW.cabs[Math.floor(a / GW_PER)], real0 = objOf(a), mb = objOf(b);
  MERGE.list = [];
  if (cab && real0 && !mb) { MERGE.real0 = real0; bigMerge(real0, cab); gwFlash.element.innerHTML = "2 个 4 路 → 合并成 1 个 8 路"; gwFlash.visible = true; MERGE.timer = 3.8; return; } // 原来只有一个 4 路：直接放「两个 4 路合成 8 路」的放大动画
  if (!cab || !real0 || !mb) return;
  setVis(mb, true);
  const from = mb.position.clone(), to = cab.worldToLocal(mb.parent.localToWorld(from.clone())); // b 可能在下一个柜子里
  MERGE.list.push({ m: mb, from, s: mb.scale.x });
  if (mb.parent !== cab) { MERGE.list[0].home = mb.parent; cab.add(mb); mb.position.copy(to); MERGE.list[0].from = to.clone(); }
  Object.assign(MERGE, { t: -2.5, real0, to: real0.position.clone(), timer: 0 });
  bigMerge(real0, cab);
  cab.updateMatrixWorld(true);
  gwFlash.element.innerHTML = "2 个 4 路 → 合并成 1 个 8 路";
  gwFlash.visible = true;
}
function gwMergeTick(dt) {
  if (!MERGE.list.length && !MERGE.timer) return;
  MERGE.t += dt;
  const k = Math.min(1, Math.max(0, MERGE.t) / 1.1), e = k * k * (3 - 2 * k);
  for (const f of MERGE.list) {
    f.m.position.lerpVectors(f.from, MERGE.to, e);
    f.m.scale.setScalar(f.s * (1 - 0.7 * e));
  }
  if (k >= 1 && MERGE.list.length) {
    for (const f of MERGE.list) { setVis(f.m, false); f.m.scale.setScalar(f.s); if (f.home) (f.home.add(f.m), f.m.position.copy(f.home.worldToLocal(f.m.parent ? f.m.getWorldPosition(new THREE.Vector3()) : f.from))); else f.m.position.copy(f.from); }
    MERGE.list = [];
    rowPop(MERGE.real0, true, { glow: [0.06, 0.2, 0.14], drop: 0, dur: 1.4, pulses: 4, peak: 0.9 });
    MERGE.timer = 2.2;
  }
  if (MERGE.timer && !MERGE.list.length) { MERGE.timer -= dt; if (MERGE.timer <= 0) (MERGE.timer = 0), (gwFlash.visible = false); }
}
function gwFlyStop() {
  bigMergeStop();
  for (const f of CABSZ.list) (f.g.scale.copy(f.s1), (f.g.position.y = f.floor + STAND * f.s1.y), (f.g.userData.szHalo.material.opacity = 0));
  CABSZ.list = [];
  cabSzTag.visible = false;
  for (const f of MERGE.list) (setVis(f.m, false), f.m.position.copy(f.from), f.m.scale.setScalar(f.s));
  MERGE.list = [];
  MERGE.timer = 0;
  for (const f of GWF.list) (f.m.removeFromParent(), (f.real.visible = true), f.door && (f.door.visible = true, f.door.position.set(0, 0, 0)));
  for (const d of GWF.doors) (d.door.visible = true), d.door.position.set(0, 0, 0);
  GWF.doors.length = 0;
  GWF.list.length = 0;
  gwFlash.visible = false;
}
function gwFlyTick(dt) {
  // 关门：门板从旁边移回来（先横移到门洞前，再贴上去），0.7 秒
  for (const d of [...GWF.doors]) {
    d.t += dt;
    if (d.t < 0) continue;
    d.door.visible = true;
    const k = Math.min(1, d.t / 0.7), kx = Math.min(1, k * 2), kz = Math.max(0, k * 2 - 1);
    d.door.position.set(-0.25 * (1 - kx), 0, 0.12 * (1 - kz));
    if (k >= 1) GWF.doors.splice(GWF.doors.indexOf(d), 1);
  }
  for (const f of [...GWF.list]) {
    f.t += dt;
    const HOLD = 0.9, GO = 0.9; // 先放大亮相 0.9 秒（转半圈），再 0.9 秒飞进去
    if (f.t < HOLD) {
      const k = Math.min(1, f.t / 0.25);
      f.m.scale.setScalar(f.s1 * f.mag * (0.6 + 0.4 * (1 - (1 - k) ** 3)));
      f.m.rotation.y = Math.PI * (1 - f.t / HOLD);
      f.m.position.copy(f.from).add(new THREE.Vector3(0, 0.05 * Math.sin(f.t * 6), 0));
    } else {
      const k = Math.min(1, (f.t - HOLD) / GO), e = k * k * (3 - 2 * k);
      f.m.rotation.y = 0;
      f.m.position.lerpVectors(f.from, f.to, e);
      f.m.scale.setScalar(f.s1 * (f.mag + (1 - f.mag) * e));
    }
    gwFlash.position.copy(f.m.position).add(new THREE.Vector3(0, 0.13 * (f.m.scale.x / f.s1) * 0.9 + 0.12, 0));
    if (f.t >= HOLD + GO) {
      f.m.removeFromParent();
      GWF.list.splice(GWF.list.indexOf(f), 1);
      setVis(f.real, true);
      rowPop(f.real, true, { glow: [0.085, 0.22, 0.16], drop: 0, dur: 1.2, pulses: 3, peak: 0.85 });
      if (f.door) GWF.doors.push({ door: f.door, t: -0.9 }); // 闪完光（约 0.9 秒）再关门
      gwFlash.visible = false;
    }
  }
}
const cabTags = [];
const cabTag = (j) => (cabTags[j] ??= tag(world, "", [0, 0, 0], "tag tag-main tag-keep"));
// mode：a03 集中摆放（配电柜里 A03FG，每 4 套一个）/ a02 分散布置（每台外机一个 A02，不要配电柜）
// 配套数量：原来那 4 根端子线接到配套数量里第一台柜子的柜底（柜子跟着外机往左挪了）
function row6Term() {
  const c = ROW.cabs[0];
  if (!c?.visible) return;
  const keep = CAB_BASE.clone(), keepP = ROOF_CAB.g.position.clone();
  CAB_BASE.copy(c.position);
  termRoute(false); // 11-19 用户：按「第二次点」的样子——柜子挂在加高的后墙上，线从柜底直接下来，不再绕墙头
  CAB_BASE.copy(keep);
  ROOF_CAB.g.position.copy(keepP); // termRoute 会把原柜挪到 CAB_BASE，挪回去
  for (const w of TERM.lines) { w.m.visible = true; wireGrow(w, 1); w.tb.visible = true; }
  growTube(ROOM_LINE, 1); // 配电室取电线接到配套数量里的柜子（无桥架时钢管跟着 pipes() 重套）
  TRAY_API.pipes?.();
}
function libRow(n, mode = "a03") {
  if (n === ROW.shown && mode === ROW.mode) return;
  if (mode !== ROW.mode && ROW.shown > 0) libRow(0, ROW.mode); // 换了方案：先按旧的全收掉
  ROW.mode = mode;
  const A02 = mode === "a02";
  const prev = ROW.shown > 0 ? ROW.shown : 0;
  ROW.shown = n;
  if (!n && !prev) return; // 没进过 ⑥：什么都不用动
  try {
    const on = !!n, anim = on && prev > 0; // 刚进 ⑥ 时直接摆好，之后每次加减才有动画
    const side = on && !ROW.keepSide ? 0 : 4; // 1F、2F 侧面平台的外机：⑥ 里藏掉（全部摆到屋面，好数）；混合时留着（那边是 S75G）
    const roofN = on ? n : 0; // 屋面上摆几台
    const gws = on && !A02 ? gwCount(n) : 0, cabs = Math.ceil(gws / GW_PER);
    const sideWas = prev && !ROW.keepSide ? 0 : 4;
    LIB_SIDE.forEach((s, i) => {
      setVis(O3[s].label, i < side);
      if (anim && (i < side) !== (i < sideWas)) rowPop(O3[s].g, i < side, { glow: [1.3, 1.6, 1.3] });
      else setVis(O3[s].g, i < side);
    });
    // 原来的屋面：藏之前记下每一件原来显不显示，退出 ⑥ 时照原样还原（不能一律设成显示：总线牌、演示用的光点本来就是藏着的）
    if (on && !ROW.saved) { ROW.saved = new Map(); for (const o of roofSet()) o.traverse((x) => ROW.saved.set(x, x.visible)); roofSet().forEach((o) => setVis(o, false)); }
    if (!on && ROW.saved) { for (const [x, v] of ROW.saved) x.visible = v; ROW.saved = null; }
    setVis(ROOF_CAB.label, !on);
    setVis(topRoof(), on);
    // 屋面外机：一排 12 台，由东往西，往屋面前沿排
    ROW.lines.forEach((l) => (l.geometry.dispose(), l.removeFromParent()));
    ROW.lines = [];
    const WALLM = on && !INDOOR.on && LIB.mount === "wall";
    ROW_F = ROW_N; // 11-19 用户：配套数量从原来那排（最后面靠墙那排）开始加，加满 10 台再另起第二排——壁挂、落地、室内都一样
    const rows = roofN ? rowOf(roofN - 1) + 1 : 1;
    const roofWas = prev;
    const UN = (ROW.unitsBy[mode] ??= []), UT = (ROW.tagsBy[mode] ??= []), UA = (ROW.a02By[mode] ??= []); // 两种方案各一套外机（分户计费的带电控仓）
    for (let u = 0; u < Math.max(roofN, UN.length); u++) {
      if (u >= roofN) {
        if (UN[u]?.visible) anim ? rowPop(UN[u], false) : setVis(UN[u], false);
        setVis(UT[u], false);
        continue;
      }
      if (!UN[u]) {
        if (A02) { const b = oduCloneBay(); UN[u] = b.g; UA[u] = b.a02; (ROW.doorBy ??= [])[u] = b.door; } else UN[u] = oduClone();
        ROW.g.add(UN[u]);
        UT[u] = tag(UN[u], "", [0, 1.75, 0], "tag tag-main tag-keep tag-unitno"); // 11-19 用户：新增外机的号牌小一点
      }
      const g = UN[u];
      const col = colOf(u), row = rowOf(u), [x, z] = unitXZ(u);
      g.position.set(x, RY, z);
      g.rotation.set(0, A02 ? 0 : Math.PI, 0); // 11-19 用户：屋面外机转 180°（滤网朝前），和原来那排一样
      const no = u + 1; // 第几套
      const t = UT[u];
      t.element.innerHTML = (u < 4 ? `<b>${no}</b>` : `<b>${no}</b> 新增`) + (A02 ? " · S75G" : "");
      t.element.style.background = u < 4 ? "" : "#0151A4";
      t.element.style.color = u < 4 ? "" : "#fff";
      setVis(t, true);
      const f = ROW.fx.find((x) => x.g === g);
      if (f) f.base = RY;
      if (anim && u >= roofWas) rowPop(g, true);
      else if (!f || f.t == null) setVis(g, true), f?.halo && (f.halo.material.opacity = 0);
      // A02：装在外机电控仓里（左门板拆了看得到）；新加的那台的 A02 放大飞进仓里
      if (A02 && anim && u >= roofWas && u === roofN - 1) {
        const d = ROW.doorBy[u];
        d.visible = false; // 门先拆开，A02 飞进去以后关门
        d.position.set(-0.25, 0, 0.12);
        gwFly(UA[u], g, `+1 S75G · 第 ${n} 个`, "S75G", d);
      }
      // 冷媒管：3F、4F 那 4 台用场景原来的管子；新加的每台一对，下到 1F～4F（轮着接）
      if (u < 4) continue;
      const fl = (u - 4) % NF, yo = RY + 1.7 + row * 0.22 + col * 0.03, lane = -D / 2 + 0.25 - col * 0.035, xr = W / 2 + 0.45 + u * 0.06, yc = fl * H + RH - 0.25;
      for (const [m, dz] of [[MT.gas, 0], [MT.liq, 0.028]]) {
        const zz = lane - dz, xx = x + (dz ? 0.12 : -0.12), xe = xr + dz;
        ROW.lines.push(tube(ROW.g, [[xx, RY + 1.3, z - 0.1], [xx, yo + dz, z - 0.1], [xx, yo + dz, zz], [xe, yo + dz, zz], [xe, yc, zz], [W / 2 - 0.4, yc, zz]], 0.022, m));
      }
    }
    // 配电柜一排：在最前面一排外机的前面（屋面前沿方向 +z），从东往西挨着排
    const cz = ROOF_UZ + 1.85 * (rows - 1) + 1.35;
    for (let j = 0; j < Math.max(cabs, ROW.cabs.length); j++) {
      if (j >= cabs && ROW.walls?.[j]) ROW.walls[j].visible = false;
      if (j >= cabs) { if (ROW.cabs[j]?.visible) anim ? rowPop(ROW.cabs[j], false, { glow: [0.9, 1.6, 0.6] }) : setVis(ROW.cabs[j], false); continue; }
      const isNew = !ROW.cabs[j] || !ROW.cabs[j].visible;
      if (!ROW.cabs[j]) { ROW.cabs[j] = cabClone(); ROW.g.add(ROW.cabs[j]); }
      const scOld = ROW.cabs[j].userData.sc?.clone(), szOld = ROW.cabs[j].userData.size;
      const [cw, chh, cd] = CAB_S(n), sc = new THREE.Vector3(cw / CW, chh / CH, cd / CD);
      if (INDOOR.on) { // 11-18 用户：室内取电的配套数量，柜子在配电室里加减——沿北墙从飞奕配电柜原位往东排，逻辑不变
        const F = ROOM.fei, wallZ = ROOM.cz - ROOM.w / 2;
        ROW.cabs[j].position.set(F.x - CW / 2 + cw / 2 + (cw + 0.12) * j, RY + 0.08 + 1.0, wallZ + cd / 2 + 0.03); // 11-19 bug：室内是壁挂在配电室墙上的，不是落地支架——柜底离地 1 m，不要支腿
      } else ROW.cabs[j].position.set(Math.min(CAB_OUT.x, RX - 1.5 * (Math.min(roofN, ROW_F) - 1) - 1.1) - (cw + 0.3 + 0.12) * j, RY + STAND * sc.y, CAB_OUT.z); // 壁挂：柜子跟着靠墙那排外机往左挪 // 11-19：柜子不动，就在原来外机左边那个位置，多的往左排 // 支腿跟着高度一起缩放了，柜子要往下放同样的量才落地（11-18 bug：柜子飘着）
      // 11-19 用户：室外壁挂时墙和飞奕配电柜强绑定——配套数量里每台柜子背后跟一段墙，柜子挂在墙上（不落地）
      { const WM = INDOOR.on || LIB.mount === "wall", c = ROW.cabs[j]; // 室内（配电间）一律壁挂
        ROW.walls ??= [];
        if (ROW.walls[j]) ROW.walls[j].visible = false; // 11-19：不再每台带一段墙，都挂在屋面后墙上
        if (WM && !INDOOR.on) { c.position.y = RY + 1.0; c.position.z = -D / 2 + 0.12 + cd / 2 + 0.01; }
        const legI = (CAB_FIT.legs ?? []).map((m) => ROOF_CAB.g.children.indexOf(m));
        for (const k of legI) if (c.children[k]) c.children[k].visible = !WM; }
      ROW.cabs[j].scale.copy(sc);
      ROW.cabs[j].userData.sc = sc.clone(); // 出场动画按这个比例缩放（不是等比）
      ROW.cabs[j].userData.size = `${cw * 1000}×${chh * 1000}×${cd * 1000}`;
      const f = ROW.fx.find((x) => x.g === ROW.cabs[j]);
      if (f) f.base = ROW.cabs[j].position.y;
      if (anim && isNew) rowPop(ROW.cabs[j], true, { glow: [0.9, 1.6, 0.6] });
      else setVis(ROW.cabs[j], true);
      if (INDOOR.on || LIB.mount === "wall") for (const k of (CAB_FIT.legs ?? []).map((m) => ROOF_CAB.g.children.indexOf(m))) if (ROW.cabs[j].children[k]) ROW.cabs[j].children[k].visible = false; // 壁挂：不要支腿
      if (anim && !isNew && scOld && szOld !== ROW.cabs[j].userData.size) cabSize(ROW.cabs[j], scOld, sc, sc.y > scOld.y ? `⬆ 升级成 <b>${ROW.cabs[j].userData.size}</b>` : ""); // 11-19 用户：黄色「换柜」标签删掉，只在升级时出「升级成 600×800×200」
    }
    // A03FG：复制的柜子里本来就有 1 个，其余按一个柜子 4 个补；新补的落下来闪一下
    const gwWas = prev && !A02 ? gwCount(prev) : 0;
    const merge = anim && !A02 && gw8(n) > gw8(prev) && gw4(prev) >= 1; // 4 路不够了：两个 4 路合并成一个 8 路
    for (let i = 0; i < Math.max(gws, ROW.gws.length); i++) {
      if (i % GW_PER === 0) continue;
      if (i >= gws) { setVis(ROW.gws[i], false); continue; }
      if (!ROW.gws[i]) {
        const k = CW / 600, m = (ROW.gws[i] = gateway("A03FG", 1.0));
        m.position.set(GW_SLOTS[i % GW_PER] * k, CH / 2 + 71 * k - 0.06, -CD / 2 + 0.03);
        ROW.cabs[Math.floor(i / GW_PER)].add(m);
      }
      setVis(ROW.gws[i], true);
    }
    // 柜里的 A03FG、30W 开关电源：反向缩放，保持真实大小
    { const idx0 = ROOF_CAB.g.children.indexOf(ROOF_CAB.gwList.find((x) => x.id === "A03FG").m), idxP = PSU30.m ? ROOF_CAB.g.children.indexOf(PSU30.m) : -1;
      ROW.cabs.forEach((cab, j) => {
        if (!cab?.userData.sc) return;
        const k = cab.userData.sc, inv = (m) => m && m.scale.set(0.001 / k.x, 0.001 / k.y, 0.001 / k.z);
        inv(cab.children[idx0]);
        if (idxP >= 0) inv(cab.children[idxP]);
        for (let q = 1; q < GW_PER; q++) inv(ROW.gws[j * GW_PER + q]);
      }); }
    // 多了 A03FG（11-12 用户：镜头不动，换成产品放大飞进去）：在柜子前上方先出一个放大 6 倍的 A03FG，转半圈亮相，
    //   带一块绿牌「+1 A03FG · 第 k 个」，再边缩小边飞进柜里它那个导轨位置，落位后闪蓝光；真的那个等它到了才出现
    const gwNew = anim && !merge && gws > gwWas ? gws - 1 : -1;
    if (merge) gwMerge(gw8(prev), gw8(prev) + 1);
    if (gwNew >= 0) {
      const cab = ROW.cabs[Math.floor(gwNew / GW_PER)];
      const real = gwNew % GW_PER === 0 ? cab.children[ROOF_CAB.g.children.indexOf(ROOF_CAB.gwList.find((x) => x.id === "A03FG").m)] : ROW.gws[gwNew];
      gwFly(real, cab, `+${gws - gwWas} A03FG（${PORTS(n, gwNew)} 路）· 第 ${gws} 个`);
    }
    // 桥架跟着配套数量重摆（11-18 用户：配套数量与桥架联动）：每排外机、柜子一排都有桥架接过去；离开配套数量换回原来的走法
    if (CAB_ROOM) {
      if (!on) TRAY_API.build(null);
      else if (!A02) {
        const rowsL = [];
        for (let u = 0; u < roofN; u++) { const r = rowOf(u), [ux, uz] = unitXZ(u); (rowsL[r] ??= { z: uz, xs: [] }).xs.push(ux); }
        const cabsL = ROW.cabs.slice(0, cabs).map((g) => ({ x: g.position.x, z: g.position.z - CAB_S(n)[2] / 2 - 0.02 }));
        TRAY_API.build(INDOOR.on ? { rows: rowsL, cabs: [], cabFront: false } : { rows: rowsL, cabs: cabsL, cabFront: false }); // 柜子在第 1 排（后沿），从后沿直接分支线 // 室内取电：柜子在配电室里，桥架不往外面分柜子支线
      }
    }
    // 11-19 用户：配套数量里端子线没了——原来那 4 根跟着原屋面一起藏了；这里给配套数量摆的每台外机都画一根端子线：
    //   从它所属飞奕配电柜的柜底出线 → 落到屋面 → 往后到这一排外机背后 → 沿外机背后横走 → 往上接进外机背面的通讯端子（黑色小盒）
    (ROW.tl ??= []).forEach((m) => (m.removeFromParent(), m.geometry.dispose()));
    ROW.tl = [];
    // 11-19 用户：新加的那套线不对（从桥架上冒出来、和原来的重复）——不另画，改成把原来那 4 根端子线留着、按配套数量里的柜子重接
    if (on && !A02 && CAB_ROOM && cabs > 0 && ROW.cabs[0]) row6Term();
    if (false) {
      const COLS = ["#f2b705", "#7cc242", "#2a9bff", "#e8453c"], blk = mat("#1d1f22", { rough: 0.5 }), UNm = ROW.unitsBy[mode] ?? [];
      const tm = (c) => (ROW.tmat ??= {})[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.25 });
      ROW.g.updateMatrixWorld(true);
      for (let u = 0; u < roofN; u++) {
        const g = UNm[u];
        if (!g) continue;
        const j = Math.min(cabs - 1, Math.floor((u * cabs) / roofN)), cab = ROW.cabs[j];
        if (!cab) continue;
        cab.updateMatrixWorld(true);
        const k = u % 8, st = cab.localToWorld(new THREE.Vector3(-0.2 + (k % 4) * 0.05 + (k >> 2) * 0.02, 0.0, -CD / 2 + 0.08));
        const gx = g.position.x, gz = g.position.z, ty = RY + 1.05, tx = gx - 0.35, tz = gz - 0.375;
        const yb = RY + 0.05 + (u % 12) * 0.008, zb = tz - 0.06 - (u % 6) * 0.012;
        const pts = [[st.x, st.y + 0.01, st.z], [st.x, yb, st.z], [st.x, yb, zb], [tx, yb, zb], [tx, ty, zb], [tx, ty, tz - 0.02]];
        const wl = new THREE.Mesh(new THREE.TubeGeometry(bend(pts, 0.05), 160, 0.009, 6), tm(COLS[u % 4]));
        wl.position.y -= ROW.g.position.y; // ROW.g 整体抬高时线跟着（点是世界坐标，挂在 ROW.g 下要减掉）
        ROW.g.add(wl);
        ROW.tl.push(wl);
        const tb = box(0.07, 0.05, 0.025, blk, [tx, ty - ROW.g.position.y, tz - 0.012], ROW.g); // 外机背面的通讯端子
        ROW.tl.push(tb);
      }
    }
    rowTag.visible = on;
    if (!on) gwFlyStop();
    cabTags.forEach((t, j) => (t.visible = on && j < cabs));
    if (!on) return;
    for (let j = 0; j < cabs; j++) {
      const g = ROW.cabs[j];
      g.updateMatrixWorld(true);
      const t = cabTag(j);
      t.visible = true;
      t.position.copy(g.localToWorld(new THREE.Vector3(0, CH * 0.62, CD / 2 + 0.6)));
      const cnt = Math.min(GW_PER, gws - j * GW_PER);
      if (anim && t.userData.cnt != null && t.userData.cnt !== cnt) (t.element.classList.remove("tag-bump"), void t.element.offsetWidth, t.element.classList.add("tag-bump"));
      t.userData.cnt = cnt;
      const p8 = Array.from({ length: cnt }, (_, k) => PORTS(n, j * GW_PER + k)).filter((x) => x === 8).length;
      t.element.innerHTML = `A03FG <b>${[p8 && `8 路 × ${p8}`, cnt - p8 && `4 路 × ${cnt - p8}`].filter(Boolean).join(" + ")}</b>`;
    }
    const d = n - prev;
    rowTag.element.innerHTML = `外机系统 <b>${n} 套</b>${n > 4 ? `（新增 ${n - 4} 台）` : ""} ${A02 ? ` · S75G <b>× ${n}</b>（每台外机一个）` : ""}${anim && d ? ` <span style="color:${d > 0 ? "#16a34a" : "#dc2626"}">${d > 0 ? "+" : "−"}${Math.abs(d)} 套</span>` : ""}`;
    rowTag.position.set(RX - 0.75 * (Math.min(ROW_N, roofN + 1) - 1), RY + 2.35 + ROW.g.position.y, ROOF_UZ + 0.9); // 混合加了楼层：屋面整体抬高，牌子跟着 // 别顶到页面大标题
    // 镜头：框住现有的外机、柜子，再多留下一台的位置（点 + 新的那台落在画面里）；底部面板占了下面一截，看的点往下放一点，东西在画面偏上
    const cols = Math.min(ROW_N, roofN + 1);
    const x0 = Math.min(RX - 1.5 * (cols - 1), RX - 0.4 - (CAB_S(n)[0] + 0.12) * (cabs - 1)) - 0.9;
    const box3 = new THREE.Box3(new THREE.Vector3(x0, RY - 0.2, ROOF_UZ - 0.8), new THREE.Vector3(RX + 1.2, RY + 2.4, cz + 0.6));
    const ctr = box3.getCenter(new THREE.Vector3()), size = box3.getSize(new THREE.Vector3()).length();
    ctr.y -= 1.0;
    // 镜头不跟着每一下加减动：刚进 ⑥、柜子数或排数变了、或者下一台会出画面时才重新取景（一次多留 3 台的位置）
    const key = `${rows}|${cabs}`;
    if (!ROW.keepSide && (!anim || key !== ROW.view || roofN + 1 > ROW.frameCols)) { // 混合：镜头看整栋楼（libScene 里管），这里不动
      ROW.view = key;
      ROW.frameCols = Math.min(ROW_N, roofN + 4);
      const fx0 = Math.min(RX - 1.5 * (ROW.frameCols - 1), RX - 0.4 - (CAB_S(n)[0] + 0.12) * (cabs - 1), CAB_ROOM ? ROOM.cx - 2.0 : 1e9) - 0.9; // 集中控制：配电室也框进来（11-17 用户：配电室一直在）
      const fb = new THREE.Box3(new THREE.Vector3(fx0, RY - 0.2, ROOF_UZ - 0.8), new THREE.Vector3(RX + 1.2, RY + 2.4, cz + 0.6));
      const fc = fb.getCenter(new THREE.Vector3()), fs = fb.getSize(new THREE.Vector3()).length();
      if (INDOOR.on) fc.x -= 2.5; // 11-19 用户：室内场景视角往左一点（柜子在配电室里）
      fc.y -= 1.0;
      fly(fc, fc.clone().add(new THREE.Vector3(0.3, 0.7, 1).normalize().multiplyScalar(Math.max(6.5, fs * 1.0))), anim ? {} : { orbit: true, dur: 2.2 }); // 11-19：刚进 ⑥ 用 orbit 缓入缓出，不走弧线（弧线中间抬高再落下，看着像回弹）
    }
  } catch (err) {
    console.warn("方案库 ⑥：加减外机、A03FG 出错，已跳过：", err);
  }
}
// 方案库底部产品小卡：点 A03FG → 镜头飞到屋面配电柜正面、柜门打开（点右上角 ↗ 还是去产品页）。换块 / 换步时柜门再按方案开关
$("[data-kit]").addEventListener("click", (e) => {
  if (!LIB.open || e.target.closest("a")) return;
  const card = e.target.closest(".pcard[data-product]");
  if (!card || card.dataset.libSwitch) return;
  if (LIB.ch === "mix" && (card.dataset.product === "A03FG" || card.dataset.product === "S75G")) window.__lib?.setProd(card.dataset.product === "S75G" ? 1 : 0); // 11-19：混合点哪张卡讲哪个
  if (card.dataset.product === "S75G" || card.dataset.product === "4G开关") { // 分户计费：看 2F-B 外机电控仓里的 S75G（11-18 用户：点了要看得到——拆掉检修门板，S75G、4G 空开按装好接好线的样子显示）
    const bg = O3[BILL_S]?.gw;
    if (bg && !DEMO.on) {
      gwSet(bg, true);
      if (bg.door) (bg.door.visible = false);
      document.body.classList.add("gw-closeup");
    }
    controls.minDistance = 0.3;
    const g = O3[BILL_S].g; g.updateMatrixWorld(true);
    return fly(g.localToWorld(new THREE.Vector3(0, 0.03, 0.04).add(bg?.base ?? new THREE.Vector3())), g.localToWorld(new THREE.Vector3(0.1, 0.13, 1.25).add(bg?.base ?? new THREE.Vector3())), { orbit: true, dur: 1.8 });
  }
  if (!BILL_ROOM && GW_SWAP.meterAt && (card.dataset.product === "电表" || card.dataset.product === "互感器")) { // 11-19：分布 / 混合，电表、互感器在外机电控仓里
    const bg = O3[BILL_S]?.gw, A = GW_SWAP.meterAt, v = card.dataset.product === "电表" ? A.meter : A.ct;
    if (bg && !DEMO.on) { gwSet(bg, true); if (bg.door) bg.door.visible = false; document.body.classList.add("gw-closeup"); }
    controls.minDistance = 0.3;
    A.par.updateMatrixWorld(true);
    return fly(A.par.localToWorld(new THREE.Vector3(...v)), A.par.localToWorld(new THREE.Vector3(v[0] + 0.08, v[1] + 0.08, v[2] + 0.85)), { orbit: true, dur: 1.6 });
  }
  if (BILL_ROOM && (card.dataset.product === "电表" || card.dataset.product === "互感器")) { // 11-18 用户：没有安装动画，点了镜头到屋面配电柜里看
    controls.minDistance = 0.3;
    return LIB_CAM[card.dataset.product === "电表" ? "meter" : "ct"]();
  }
  if (card.dataset.product !== "A03FG") return;
  ROOF_CAB.open = true;
  ROOF_CAB.lock = true;
  LIB_CAM.rcab();
});
// 点底部讲解条的「▶ 播放」：① 播预警动画的「原本状态」（升温 + 外机发热），③ 播「推荐产品」（引线 + 装 A03FG 接线），播完停在那里
// 集中控制 ① 原本状态（11-17 用户：删掉原来的升温动画）：屋面原来没有配电柜 → 在配电室里装一台配电柜 → 装好后接着放「推荐产品」
const CAB_BASE = ROOF_CAB.g.position.clone();
// 11-19 用户：飞奕配电柜柜门开反了——铰链挪到右边，门往另一边（原来 -112° 改成 +112°）向外打开；只在方案库里
if (LIB_N && ROOF_CAB.door) {
  const d = ROOF_CAB.door;
  d.position.x += CW;
  for (const c of d.children) c.position.x -= CW;
  ROOF_CAB.doorSign = 1;
}
const CAB_OUT = CAB_BASE.clone(); // 室外取电：外机旁边原来那个位置
// 11-19 用户：飞奕配电柜按真实尺寸（≤ 12 套 500×600×200，12 套起 600×800×200，宽 × 高 × 深 mm），外机 2 m 高，比例对上；
//   mount：wall 壁挂（室外贴结构墙 / 配电间室内贴墙，没有支腿，柜底离地 1.0 m）/ stand 室外支架落地（支腿落在屋面上）
const CAB_FIT = { legs: null, wall: null };
function termRoute(onWall) {
  if (!CAB_ROOM || BILL_ROOM) return;
  const cb = ROOF_CAB.g, md = TRAY_API.mode, IN = INDOOR.on, WL = CAB_FIT.wall, zEdge = ROOM.cz - ROOM.w / 2; // zEdge：配电室北墙（线出配电室的地方）
  cb.position.copy(CAB_BASE); // 先把柜子放到这次的位置再算出线口（原来按挪之前的位置算，线和柜底中间空一截）
  cb.updateMatrixWorld(true);
  const tube = (pts, r, seg = 260) => new THREE.TubeGeometry(bend(pts, 0.05), seg, r, 8);
  // ① 电源线：配电室 → 飞奕配电柜底部
  const cin = cb.localToWorld(new THREE.Vector3(0.18, 0, -CD / 2 + 0.06));
  let pp = null, pipeP = null;
  if (IN) { // 室内：旁边电表柜底部 → 贴地 → 往上进柜底（四种通道都一样，不穿钢管）
    const c4 = ROOM.cabs[4], z4 = ROOM.fei.z + 0.3, yl = RY + 0.14;
    pp = [[c4.x + 0.2, RY + 0.5, z4], [c4.x + 0.2, yl, z4], [cin.x, yl, z4], [cin.x, yl, cin.z], [cin.x, cin.y + 0.01, cin.z]];
  } else if (ROOM_PWR.ptsHead) {
    const dy = md === "trench" ? -0.3 : md === "ref" ? 0.36 : 0; // 电缆沟：沟里；借冷媒管：抬到桥架上面单独走钢管
    const H0 = ROOM_PWR.ptsHead, hh = H0.at(-1)[1], bxp = cin.x, xr = H0[2][0], hu = hh + dy; // 11-19 用户：沿屋面后沿只走到柜子那里——柜子往左（靠配电室）线就变短，往右就变长
    const head = H0.map(([x, y, z], k) => [k === H0.length - 1 ? cin.x : x, k < 2 ? y : y + dy, z]);
    if (onWall) { // 壁挂：到墙背面底部（钢管 / 沟到这里为止），出来的线绕过墙东头、贴墙走到柜子下面、顺墙往上进柜底
      const zw = WL.position.z - 0.12 - 0.07, xe = WL.position.x + (WL.scale.x * 1.4) / 2 + 0.16, zf = cin.z;
      pp = [...head, [bxp, hu, zw], [bxp, hh, zw], [xe, hh, zw], [xe, hh, zf], [cin.x, hh, zf], [cin.x, cin.y + 0.01, zf]];
      pipeP = [[xr, hu, zEdge], ...head.slice(3), [bxp, hu, zw]];
    } else { // 支架落地：钢管 / 沟到柜脚下为止，线往上进柜底
      const zl = H0.at(-1)[2];
      pp = [...head, [cin.x, hu, zl], [cin.x, hu, cin.z], [cin.x, cin.y + 0.01, cin.z]];
      pipeP = [[xr, hu, zEdge], ...head.slice(3), [cin.x, hu, zl], [cin.x, hu, cin.z]];
    }
  }
  ROOM_PWR.pipePts = pipeP;
  if (pp) {
    const pm = ROOM_LINE.children[0], vis = pm.visible, g2 = tube(pp, 0.018);
    ROOM_LINE.position.set(0, 0, 0);
    pm.geometry = ROOM_PWR.geoOut = ROOM_PWR.geoIn = g2;
    growTube(ROOM_LINE, vis ? 1 : 0);
    const hot = ROOM_PWR.dots?.pts.visible;
    for (const d of new Set([ROOM_PWR.dots, ROOM_PWR.dotsIn, ROOM_PWR.dotsOut])) d?.pts.removeFromParent();
    ROOM_PWR.dots = ROOM_PWR.dotsIn = ROOM_PWR.dotsOut = flow(bend(pp, 0.05), "#fff2a8", 0.3, 0.28);
    ROOM_PWR.dots.pts.visible = !!hot;
  }
  // ② 外机端子线：每根都接进柜底出线口
  for (const w of TERM.lines) {
    if (!w.rt) continue;
    const { i, tx, ty, tz, zb, yb } = w.rt;
    const st = cb.localToWorld(new THREE.Vector3(-0.2 + i * 0.05, 0, -CD / 2 + 0.08));
    let pts, pip;
    if (IN) { // 室内：外机端子 → 屋面后沿 → 进配电室 → 贴地到柜子下面 → 顺墙往上进柜底；钢管只到配电室门口
      const yT = RY + 0.095 + i * 0.012, zT = -D / 2 + 0.42 + 0.07 - 0.03 - i * 0.02, xL = ROOM.gap - 0.27 + 0.03 + i * 0.02, zR = st.z - 0.14 + i * 0.02;
      pts = [[tx, ty - 0.03, tz - 0.025], [tx, ty - 0.03, zb], [tx, yT, zb], [tx, yT, zT], [xL, yT, zT], [xL, yT, zR], [st.x, yT, zR], [st.x, yT, st.z], [st.x, st.y + 0.01, st.z]];
      pip = [[tx, yT, zb], [tx, yT, zT], [xL, yT, zT], [xL, yT, zEdge]];
    } else if (onWall) { // 壁挂：柜底 → 顺墙下来 → 贴墙到墙东头（钢管从这里起）→ 外机背后
      const xe = WL.position.x + (WL.scale.x * 1.4) / 2 + 0.05 + i * 0.022, zf = st.z + 0.005 * i;
      pts = [[st.x, st.y + 0.01, st.z], [st.x, yb, zf], [xe, yb, zf], [xe, yb, zb], [tx, yb, zb], [tx, ty - 0.03, zb], [tx, ty - 0.03, tz - 0.025]];
      pip = [[xe, yb, zf], [xe, yb, zb], [tx, yb, zb]];
    } else { // 落地：柜底 → 下到柜脚（钢管从这里起）→ 外机背后
      pts = [[st.x, st.y + 0.01, st.z], [st.x, yb, st.z], [st.x, yb, zb], [tx, yb, zb], [tx, ty - 0.03, zb], [tx, ty - 0.03, tz - 0.025]];
      pip = [[st.x, yb, st.z], [st.x, yb, zb], [tx, yb, zb]];
    }
    const shown = w.m.visible, geo = tube(pts, 0.009, 240);
    w.gOut = w.gIn = geo;
    w.m.geometry = geo;
    w.n = geo.index.count;
    wireGrow(w, shown ? 1 : 0);
    w.pipePts = pip;
  }
  TRAY_API.pipes?.();
}
function roofCabFit(n, mount) {
  const g = ROOF_CAB.g, [cw, ch, cd] = CAB_S(n), sc = new THREE.Vector3(cw / CW, ch / CH, cd / CD);
  g.scale.copy(sc);
  const inv = (m) => m && m.scale.set(0.001 / sc.x, 0.001 / sc.y, 0.001 / sc.z); // 柜里的产品保持真实大小
  for (const x of ROOF_CAB.gwList) { inv(x.m); if (x.id === "A03FG") x.m.scale.multiplyScalar(0.88); } // 11-19 用户：A03FG 稍微小一点
  inv(PSU30.m);
  if (PSU30.m && !CAB_FIT.psuUp) { CAB_FIT.psuUp = true; for (const o of [PSU30.m, ...PSU30.wires.map((w) => w.m)]) o.position.y += 0.05; } // 11-19 用户：30W 开关电源往上一点
  // 11-19 用户：A03FG、30W 开关电源和柜子穿模——柜子按真实尺寸压矮了，它们保持真实大小，顶上戳进上面的线槽；整组（连同接线）往下挪到这一排中间
  { const dy = (1 - sc.y) * 0.15, d = dy - (CAB_FIT.dy ?? 0), a03 = ROOF_CAB.gwList.find((x) => x.id === "A03FG");
    if (Math.abs(d) > 1e-6 && a03) {
      const objs = new Set([a03.m, PSU30.m, ...a03.wires.map((w) => w.m), ...PSU30.wires.map((w) => w.m), ...(TERM.inner ?? []).map((w) => w.m)]);
      for (const o of objs) if (o) o.position.y -= d;
      a03.base.y -= d;
      CAB_FIT.dy = dy;
    } }
  CAB_FIT.legs ??= g.children.filter((m) => m.isMesh && (m.geometry.computeBoundingBox(), m.geometry.boundingBox.max.y + m.position.y <= 0.001));
  const wall = mount === "wall";
  for (const m of CAB_FIT.legs) m.visible = !wall;
  const floor = INDOOR.on ? RY + 0.08 : RY;
  CAB_BASE.y = wall ? floor + 1.0 : floor + STAND * sc.y;
  // 室外壁挂：柜子背后一段结构墙（1.4 × 2.4 m，240 墙）
  if (!CAB_FIT.wall) {
    // 11-19 用户：室外壁挂不要另起一面墙——把屋面后面那道女儿墙（高 0.6）整段加高到 2.4 m，柜子挂在它上面
    CAB_FIT.wall = box(W + 0.4, 1.8, 0.12, (CAB_FIT.wallM = MT.wall.clone()), [0, 0, 0]); // 自己的材质：要慢慢淡入，不能动到别的墙
    CAB_FIT.wallM.transparent = true;
    CAB_FIT.wall.userData.libKeep = true;
    CAB_FIT.wallTag = tag(CAB_FIT.wall, "屋面后墙（加高）", [-W / 2 + 3, 1.0, 0.1], "tag tag-dim", 30);
  }
  const wv = wall && !INDOOR.on, changed = CAB_FIT.wall.visible !== wv || TRAY_API.wall !== CAB_FIT.wall;
  CAB_FIT.wall.visible = wv;
  CAB_FIT.wallOn = wv;
  TRAY_API.wall = CAB_FIT.wall;
  CAB_FIT.wall.position.set(0, RY + 0.6 + 0.9, -D / 2 + 0.06); // 接在原来女儿墙上面
  if (wall && !INDOOR.on) { CAB_BASE.x = CAB_OUT.x; CAB_BASE.z = -D / 2 + 0.12 + cd / 2 + 0.01; } else if (!INDOOR.on) { CAB_BASE.x = CAB_OUT.x; CAB_BASE.z = CAB_OUT.z; } // 壁挂：柜子贴到后墙上
  for (const o of OLD_ROOF_BUS) o.visible = false; // 方案库集中控制不用这根旧总线
  if (changed) TRAY_API.build(TRAY_API.last ?? null);
  termRoute(false); // 后墙上的柜子：线从柜底直接下来，不用再绕墙 // 电源线、端子线按柜子现在的位置重新接（柜子挪了、缩放了，原来线和柜底之间有空隙；室内也一样）
  ROOF_CAB.label.element.firstChild.textContent = `飞奕配电柜 ${cw * 1000}×${ch * 1000}×${cd * 1000}${wall ? "（壁挂）" : "（落地）"} `;
}
// 集中控制 室外取电 / 室内取电切换（11-18 用户）：飞奕配电柜挪位置，配电室电源线、外机端子线换成对应的走法，桥架重摆
function setIndoor(on) {
  if (!CAB_ROOM || !ROOM.fei || INDOOR.on === on) return;
  INDOOR.on = on;
  CAB_BASE.copy(on ? ROOM.fei : CAB_OUT);
  ROOF_CAB.g.position.copy(CAB_BASE);
  const pm = ROOM_LINE.children[0];
  if (pm) {
    const shown = pm.visible;
    pm.geometry = on ? ROOM_PWR.geoIn : ROOM_PWR.geoOut;
    growTube(ROOM_LINE, shown ? 1 : 0);
    ROOM_PWR.dots.pts.visible = false;
    ROOM_PWR.dots = on ? ROOM_PWR.dotsIn : ROOM_PWR.dotsOut;
  }
  for (const w of TERM.lines) {
    const shown = w.m.visible;
    w.m.geometry = on ? w.gIn : w.gOut;
    w.n = w.m.geometry.index.count;
    wireGrow(w, shown ? 1 : 0);
  }
  ROOM.meterTag.visible = on;
  TRAY_API.build(null); // 里面会重套钢管
}
// 集中控制「分布」（11-19 用户）：分户计费里安装 S75G 那段，去掉前面的分户计费动画。install=false 是原本状态（看外机、原来没有 S75G，接着翻到推荐产品），true 是预设安装
async function playDist(install) {
  const id = ++demoRun;
  demoFrom = 0;
  demoAt = 0;
  Object.assign(DEMO, { on: true, only: true, t0: S.outdoorT, s: -1 });
  setSide("vp", false); setSide("dash", false); closePop();
  const odu = O3[BILL_S], bg = odu.gw, name = oduName(S.odu[BILL_S]);
  const L = (v) => odu.g.localToWorld(new THREE.Vector3(...v));
  try {
    odu.g.updateMatrixWorld(true);
    gwSet(bg, false);
    if (bg.door) (bg.door.visible = true), bg.door.position.set(0, 0, 0);
    odu.label.element.classList.add("tag-keep");
    document.body.classList.add("gw-closeup");
    controls.minDistance = 0.05;
    if (install) { // 镜头停在电控仓近景（和推荐产品一样），门板开着、仓里先空着，直接演 S75G 装上去、接线
      if (bg.door) bg.door.visible = false;
      const b0 = bg.base;
      if (camera.position.distanceTo(L([b0.x, b0.y, b0.z])) > 2) LIB_CAM.s75();
      caption("③ 预设安装", `前往 ${name}`, `<p class="dc-note">${name}电控仓门板已拆下，准备在 35 mm 导轨上装 S75G</p>`);
      await wait(900, id);
      await installGw({ ...bg, door: null }, odu.g, S75_STEPS, [0, 0.03, 0.04], [0.1, 0.13, 1.25], id, { no: "③", where: `卡装到 ${name}电控仓 35 mm 导轨上`, camFly: false });
      return;
    }
    caption("① 原本状态", `前往 ${name}`, `<p class="dc-note">分布：每个外机系统一个 S75G，装在外机电控仓里，接外机的空调总线</p>`);
    fly(L([-0.2, 0.8, 0]), L([0.8, 2.0, 5.0]));
    await wait(1600, id);
    if (!install) {
      caption("① 原本状态", "电控仓里原来没有 S75G", `<p class="dc-note">外机没有联网：平台看不到运行状态，也没法统一开关机、限温。接着看「推荐产品」</p>`);
      await wait(2400, id);
      DEMO.on = false; DEMO.only = false; // 播完停在这里（11-19：不自动翻下一块）
      return;
    }
    await installGw(bg, odu.g, S75_STEPS, [0, 0.03, 0.04], [0.1, 0.13, 1.25], id, { no: "③", where: `拆下 ${name}左侧检修门板，卡装到电控仓 35 mm 导轨上` });
  } catch (e) {
    if (e !== "stop") throw e;
  }
}
async function playCabInstall() {
  const id = ++demoRun;
  demoFrom = 0;
  demoAt = 0;
  Object.assign(DEMO, { on: true, only: true, t0: S.outdoorT, s: -1 });
  setSide("vp", false); setSide("dash", false); closePop();
  gwPlace(ROOF_CAB, false); // 新柜子里还没有网关
  ROOF_CAB.open = false;
  const IN = INDOOR.on, from = IN ? ROOM.door.clone().setY(CAB_BASE.y) : CAB_BASE.clone().add(new THREE.Vector3(0, 0, 2.4)); // 从门洞外推进来
  const via = IN ? new THREE.Vector3(CAB_BASE.x, CAB_BASE.y, from.z) : null; // 室内：先推进门，再往北推到墙边
  try {
    LIB_CAM.room();
    growTube(ROOM_LINE, 0);
    caption("① 原本状态", IN ? "配电室里原来没有飞奕配电柜" : "外机旁边原来没有飞奕配电柜", `<p class="dc-note">屋面最左侧是配电室，里面几台配电柜给屋面外机供电（电源线从外机后面走）；${IN ? "配电室里没有放网关的柜子" : "外机旁边没有放网关的柜子"}，通讯总线也没地方接</p>`);
    await wait(1600, id);
    caption("① 原本状态", IN ? "在配电室里装一台飞奕配电柜" : "在外机旁边装一台飞奕配电柜", `<p class="dc-note">飞奕配电柜推到${IN ? "配电室里、电表柜旁边靠墙" : "外机旁边"}立好，用来装网关、接通讯总线</p>`);
    if (id !== demoRun) throw "stop"; // 只播第 1 步时，到这里已经停了
    ROOF_CAB.g.position.copy(from); // 11-19 用户：第 1 步停下时画面里不能有柜子——到「装一台」这一步才出来
    ROOF_CAB.g.visible = true;
    if (!IN && LIB.mount === "wall") { // 壁挂：柜子落在屋面上推过来，到墙前再抬上去挂好（不在半空里飘）
      const low = from.clone().setY(RY + 0.3), front = CAB_BASE.clone().setY(RY + 0.3).add(new THREE.Vector3(0, 0, 0.5));
      ROOF_CAB.g.position.copy(low);
      await tween(1000, id, (k) => ROOF_CAB.g.position.lerpVectors(low, front, k));
      await tween(900, id, (k) => ROOF_CAB.g.position.lerpVectors(front, CAB_BASE, k));
    } else if (IN) {
      await tween(900, id, (k) => ROOF_CAB.g.position.lerpVectors(from, via, k));
      await tween(1100, id, (k) => ROOF_CAB.g.position.lerpVectors(via, CAB_BASE, k));
    } else await tween(1500, id, (k) => ROOF_CAB.g.position.lerpVectors(from, CAB_BASE, k));
    await wait(400, id);
    caption("① 原本状态", "配电柜装好了", `<p class="dc-note">接着看「推荐产品」：${IN ? "从电表柜取电、外机端子线顺桥架进配电室" : "从外机引总线、从配电室取电"}，装 A03FG 并接线</p>`);
    await wait(1400, id);
  } catch (e) {
    if (e !== "stop") throw e;
    return;
  }
  ROOF_CAB.g.position.copy(CAB_BASE);
  DEMO.on = false; DEMO.only = false; // 11-19：播完停在这里，不自动翻到推荐产品（点哪一步播哪一步；「▶ 播放演示」会接着翻）
}
function libPlay(L, sub = -1, { only = false } = {}) {
  libOriginStop();
  SUBJUMP.from = sub; SUBJUMP.cur = -1; SUBJUMP.fly = null; // sub：从这一块的第几个小步骤开始看（-1 从头）
  SUBJUMP.only = only && sub >= 0 ? sub : -1;
  ROOM_PWR.dimTray = false; // 上一段只播一步停下时可能还留着「桥架变淡、后墙藏起」
  if (typeof CAB_FIT !== "undefined") { CAB_FIT.wallHold = false; if (CAB_FIT.wallM) CAB_FIT.wallM.opacity = 1; }
  ROOM_PWR.hot = false;
  window.__lib?.setSub(-1);
  // 返回 Promise：「▶ 播放演示」等这一块播完再翻下一块
  if (asDist(L) && !(L.ch === "mix" && L.stage === 1)) { if (L.stage === 1) return playDist(false); if (L.stage === (L.plan?.installStage ?? 3)) return playDist(true); return Promise.resolve(); }
  if (L.stage === 1 && L.plan?.cabStart) return playCabInstall();
  const play = L.plan?.anim === "bill" ? playBill : playDemo; // 分户计费（lib=2）播分户计费动画
  if (L.stage === 1) return play(0, { until: 0 });
  if (L.stage === (L.plan?.installStage ?? 3)) return play(1, { until: 1 });
  return Promise.resolve();
}
var LIBUI = mountLibrary({ PLANS: { 1: plan1, 2: plan2 }, fly: (k) => LIB_CAM[k]?.(), onChange: libScene, onPlay: libPlay });
if (LIB_N) LIBUI.open(LIB_N);

const clock = new THREE.Clock();
let acc = 0, lastDash = performance.now();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  step(dt);
  popTick(dt); // 方案库 ⑥ 加减外机的动画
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
