// 场景 12：分体机控制。两层小楼，每层 3 间：1F 弱电机房（A/B/C 三台互为备用）、值班室、便利店；2F 经理室、会议室、开放办公。
// 每台挂墙分体机旁一只 FD02G：红外发射头接管遥控器，4G 直接上云，同时采集房间温度和空调用电；外机挂在东侧外墙的机位上。
//   方案 01 快速上云远程控制，支持日程：FD02G 插电即上云，云端远程开关、调温、改模式，按日程自动开关机
//   方案 02 多机互为备用：机房加一台 FQ12，经 RTU 接三只 FD02G，2 用 1 备、定时轮换；主机故障自动启动备机，超温备机加开；断网照常在现场跑
// 页面布局、面板和效果沿用 11 号多联机控制（大屏标题、左侧数据看板、右侧控制面板、故障弹窗、房间状态发光）。
// 教学示意参数：机房服务器发热 9 kW，机房空调每台制冷 6 kW（2.5 匹）——2 台够、1 台不够；办公室、值班室 3.5 kW（1.5 匹），便利店 5 kW（2 匹）。
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PRODUCTS } from "../../src/product-models.js";
import SCENARIOS from "../../data/scenarios.json";

// 页面壳（顶栏、箭头、底部面板）由 build-scenes.mjs 统一生成；大屏标题、数据看板、控制面板在这里补上
document.body.insertAdjacentHTML("beforeend", `
<div class="hd"><span class="hd-num">12 · 分体机控制</span><h1>分体机控制云平台</h1></div>
<div class="hd-date"><span data-k="date"></span><span class="hd-wx"><span class="hd-wx-i" data-wx></span><b data-k="outdoorT"></b> 室外</span></div>
<aside class="dash" data-dash></aside>
<div class="tip" data-tipbox hidden></div>
<aside class="vp" data-vp>
  <div class="vp-head"><h2>分体机集中控制</h2><span class="vp-clock">模拟时间 <b data-k="clock"></b></span></div>
  <div class="vp-row"><span class="seg" data-speeds></span><span class="cc-hint">1 秒 = <b data-k="speed"></b></span></div>
  <label class="vp-outdoor">室外温度 <input type="range" min="-5" max="40" step="1" data-outdoor><b data-k="outdoorT"></b></label>
  <div data-dyn></div>
</aside>`);

const $ = (s, el = document) => el.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
let seed = 12;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- 建筑和房间 ----------
// 楼层分层展开（层距大于净高），斜上方视角下能看清每层的挂机
const W = 22, D = 11, H = 4.8, RH = 3.2, NF = 2;
const RW = W / 3; // 每层 3 间，每间约 7.3 m 宽
const ROOMS = [-RW, 0, RW];
// 房间热模型：C 热容（kW·min/℃），ua 围护传热（kW/℃），gain(t, 星期) 室内发热（kW），cap 每台空调制冷量（kW），xs 本间空调位置（相对房间中心）
const open = (a, b) => (t) => t >= a * 60 && t < b * 60;
const workday = (w) => w >= 1 && w <= 5;
const FLOORS = [
  { name: "机房 / 门店", rooms: [
    { name: "弱电机房", kind: "server", C: 18, ua: 0.12, gain: () => 9, cap: 6, xs: [-2.2, 0, 2.2], set: 24 },
    { name: "值班室", kind: "duty", C: 8, ua: 0.15, gain: () => 0.5, cap: 3.5, xs: [0.8] },
    { name: "便利店", kind: "store", C: 11, ua: 0.26, gain: (t) => (open(7, 23)(t) ? 1.3 : 0.4), cap: 5, xs: [0.8] },
  ] },
  { name: "办公", rooms: [
    { name: "经理室", kind: "office", C: 8, ua: 0.15, gain: (t, w) => (workday(w) && open(8.5, 18)(t) ? 0.6 : 0), cap: 3.5, xs: [0.8] },
    { name: "会议室", kind: "meeting", C: 8, ua: 0.17, gain: (t, w) => (workday(w) && open(9, 17)(t) ? 1.1 : 0), cap: 3.5, xs: [0.8] },
    { name: "开放办公", kind: "open", C: 15, ua: 0.3, gain: (t, w) => (workday(w) && open(8.5, 18)(t) ? 2.6 : 0.1), cap: 3.5, xs: [-1.8, 1.8] },
  ] },
];
const MR = { f: 0, r: 0 }; // 弱电机房
const isMr = (u) => u.f === MR.f && u.r === MR.r;

// 天气：切换时带出典型室外温度；sun 为日照得热（kW，每间房），影响灯光与粒子
const WEATHER = {
  sunny: { name: "晴", t: 34, sun: 0.5, light: 1.9, sky: "#eef2f6" },
  cloudy: { name: "多云", t: 27, sun: 0.2, light: 1.2, sky: "#e6eaef" },
  rain: { name: "雨", t: 23, sun: 0, light: 0.75, sky: "#dfe4ea", fx: "rain" },
  snow: { name: "雪", t: -3, sun: 0, light: 0.95, sky: "#eef1f5", fx: "snow" },
};
const MODES = { cool: "制冷", heat: "制热", dry: "除湿", fan: "送风" };
const AIR = { cool: "#2f8bff", heat: "#ff6a26", dry: "#1fb98f", fan: "#9aa0a8" };
const FANS = { auto: "自动", low: "低", mid: "中", high: "高" };
const FANK = { auto: 1, high: 1, mid: 0.85, low: 0.7 };
// FD02G 能看出来的故障（示意）：开机无电流、开机但出风不降温、红外指令无响应
const FAULTS = [["F1", "开机无电流（压缩机未启动）"], ["F2", "出风温差过小（制冷不足）"], ["F3", "红外指令无响应"]];
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---------- 状态 ----------
const DAY0 = new Date();
DAY0.setHours(0, 0, 0, 0);
const dayAt = (k) => new Date(DAY0.getTime() + k * 86400000);
const S = {
  outdoorT: 34, weather: "sunny", day: 0, clock: 8 * 60 + 20, speed: 1,
  strategy: 0, floor: 0, sel: 0, ctlView: "unit", gMode: "cool", gSet: 26, cloud: true,
  rooms: [], units: [], log: [], faults: [],
  // 方案 02：rot 前两台主用、最后一台备用；每 rotH 小时轮换
  rot: ["A", "B", "C"], rotH: 8, nextRot: 16 * 60, boost: false, mrSet: 24, mrHot: false,
};
const wd = () => dayAt(S.day).getDay();
const now = () => S.day * 1440 + S.clock;
FLOORS.forEach((fl, f) => fl.rooms.forEach((rm, r) => {
  const room = { ...rm, f, r, i: S.rooms.length, T: rm.kind === "server" ? 23.8 : 28.2 + rnd() * 1.2 };
  S.rooms.push(room);
  rm.xs.forEach((dx, j) => {
    const mr = rm.kind === "server";
    const n = S.units.filter((u) => u.f === f).length + 1;
    S.units.push({
      i: S.units.length, f, r, j, room, x: ROOMS[r] + dx, id: mr ? "ABC"[j] : `${f + 1}0${n}`,
      no: mr ? `机房 ${"ABC"[j]}` : `${f + 1}0${n}`, name: mr ? `弱电机房 · ${"ABC"[j]} 机` : rm.xs.length > 1 ? `${rm.name} · ${j ? "东" : "西"}` : rm.name,
      cap: rm.cap, on: mr && j < 2, mode: "cool", set: rm.set ?? 26, fan: "auto", swing: true,
      fault: null, st: "off", q: 0, kw: 0, kwh: mr ? [15.8, 15.6, 0][j] : 0, hours: mr ? [3120, 3086, 2954][j] : 600 + Math.floor(rnd() * 900),
    });
  });
}));
const U = Object.fromEntries(S.units.map((u) => [u.id, u]));
const MRU = S.units.filter(isMr);
const mrRoom = S.rooms[0];
const roomOf = (f, r) => S.rooms.find((x) => x.f === f && x.r === r);
// 日程：时间走过开机 / 关机点时执行一次
const DAYS = { work: "工作日", all: "每天", end: "周末" };
const dayOk = (days, w) => days === "all" || (days === "work" ? workday(w) : !workday(w));
S.schedules = [
  { name: "2F 办公", ids: ["201", "202", "203", "204"], days: "work", on: "08:30", off: "18:00", set: 26, en: true },
  { name: "便利店营业", ids: ["105"], days: "all", on: "07:00", off: "23:00", set: 25, en: true },
  { name: "会议室午休关", ids: ["202"], days: "work", on: "13:30", off: "12:00", set: 26, en: false },
];

// 能耗与日曲线（教学示意值）：前 6 天为固定样本，今天随模拟功率累计；机房夜里一直在跑
S.energy = { today: 31.4, kwHist: [], days: [212.6, 236.1, 198.4, 121.3, 117.8, 225.0].map((kwh, i) => ({ d: dayAt(i - 6), kwh })) };
// 日使用详情：每 10 分钟一个采样点（机房温度、其他房间平均室温）；00:00～08:20 为示意数据
S.hist = Array.from({ length: 144 }, (_, k) => (k < 50 ? { mr: 23.6 + 0.4 * Math.sin(k / 5), room: 28.2 + 0.5 * Math.sin(k / 9) } : null));
const others = () => S.rooms.filter((r) => r.kind !== "server");
function sample() {
  S.hist[Math.floor(S.clock / 10)] = { mr: mrRoom.T, room: others().reduce((a, r) => a + r.T, 0) / others().length };
}
const log = (text, l = "info") => { S.log.unshift({ t: S.clock, text, l }); S.log.length = Math.min(S.log.length, 9); };
const status = (u) => (u.fault ? "fault" : u.on ? "run" : "off");
const roleOf = (u) => {
  if (S.strategy !== 1 || !isMr(u)) return null;
  if (u.fault) return ["故障", "fault"];
  if (!u.on) return ["备用", "idle"];
  return S.rot.indexOf(u.id) < 2 ? ["主用 · 运行", "run"] : S.boost ? ["备机加开", "boost"] : ["备机顶替", "boost"];
};

// ---------- 控制逻辑 ----------
function runSchedules(t0, t1) {
  if (S.demo) return;
  for (const s of S.schedules) {
    if (!s.en) continue;
    for (const [key, on] of [["on", true], ["off", false]]) {
      const m = toMin(s[key]);
      const at = m + Math.ceil((t0 - m) / 1440 + 1e-9) * 1440; // (t0, t1] 里最近的这一时刻
      if (at > t1 || !dayOk(s.days, dayAt(Math.floor(at / 1440)).getDay())) continue;
      const list = s.ids.map((id) => U[id]);
      for (const u of list) { u.on = on; if (on) { u.set = s.set; u.mode = S.outdoorT < 16 ? "heat" : "cool"; } ir(u); }
      log(`日程「${s.name}」：${list.length} 台${on ? `开机 ${s.set} ℃` : "关机"}（云端 → FD02G 红外）`, on ? "ok" : "info");
    }
  }
}
function nextEvent(t) {
  let best = Infinity, which = null;
  for (const s of S.schedules) if (s.en) for (const key of ["on", "off"]) {
    const m = toMin(s[key]);
    for (let k = Math.ceil((t - m) / 1440 + 1e-9), n = 0; n < 8; k++, n++) {
      const at = m + k * 1440;
      if (at > t && dayOk(s.days, dayAt(Math.floor(at / 1440)).getDay())) { if (at < best) (best = at), (which = { s, key }); break; }
    }
  }
  return { at: best, ...which };
}
// FQ12：2 用 1 备；主用有故障就用备机顶上；机房超 27 ℃ 健康机组全开，回到 25 ℃ 退回
function fq12() {
  const T = mrRoom.T;
  if (!S.boost && T > 27) { S.boost = true; log(`机房 ${T.toFixed(1)} ℃ 超过 27 ℃，FQ12 备机加开`, "warn"); }
  if (S.boost && T < 25) { S.boost = false; log(`机房回到 ${T.toFixed(1)} ℃，退回 2 用 1 备`, "ok"); }
  if (now() >= S.nextRot) {
    const off = S.rot.shift();
    S.rot.push(off);
    S.nextRot = now() + S.rotH * 60;
    log(`定时轮换：机房 ${off} 转备用，机房 ${S.rot[1]} 投入运行（均衡运行时长）`, "ok");
  }
  const healthy = S.rot.filter((id) => !U[id].fault);
  const want = new Set(S.boost ? healthy : healthy.slice(0, 2));
  for (const u of MRU) {
    const on = want.has(u.id);
    if (u.on !== on || u.set !== S.mrSet || u.mode !== "cool") { u.on = on; u.set = S.mrSet; u.mode = "cool"; ir(u); }
  }
}
// 物理：各房间温度、每台空调制冷量和电功率（dt 为模拟分钟）
function physics(dt) {
  const t = S.outdoorT, sunKw = WEATHER[S.weather].sun;
  const copC = clamp(4.0 - 0.07 * (t - 27), 2.4, 4.4), copH = clamp(3.3 - 0.05 * (7 - t), 2.2, 3.8);
  for (const u of S.units) {
    u.st = status(u);
    const T = u.room.T, run = u.st === "run";
    let q = 0;
    if (run && u.mode !== "fan") {
      const heat = u.mode === "heat";
      const need = clamp(((heat ? u.set - T : T - u.set) + 0.6) / 1.2, 0.1, 1);
      q = u.cap * need * FANK[u.fan] * (u.mode === "dry" ? 0.55 : 1) * (heat ? -1 : 1);
    }
    u.q = q;
    u.kw = u.on ? (u.fault ? 0.02 : Math.abs(q) / (q < 0 ? copH : copC) + 0.04) : 0;
    u.kwh += (u.kw * dt) / 60;
    if (run) u.hours += dt / 60;
  }
  for (const r of S.rooms) {
    const q = S.units.filter((u) => u.room === r).reduce((a, u) => a + u.q, 0);
    r.T += ((r.ua * (t - r.T) + r.gain(S.clock, wd()) + (r.kind === "server" ? 0 : sunKw) - q) / r.C) * dt;
  }
  S.energy.today += (S.units.reduce((a, u) => a + u.kw, 0) * dt) / 60;
}
function step(dtReal) {
  let left = dtReal * S.speed;
  while (left > 1e-6) {
    const dt = Math.min(left, 0.5), t0 = now();
    if (S.clock + dt >= 1440) { // 过零点：今天归档，开始新的一天
      S.energy.days.push({ d: dayAt(S.day), kwh: S.energy.today });
      S.energy.days.shift();
      S.energy.today = 0;
      S.hist = S.hist.map(() => null);
      S.units.forEach((u) => (u.kwh = 0));
    }
    S.clock += dt;
    if (S.clock >= 1440) { S.clock -= 1440; S.day++; }
    runSchedules(t0, now());
    if (S.strategy === 1 && !S.demo) fq12();
    physics(dt);
    if (Math.floor(t0 / 10) !== Math.floor(now() / 10)) sample();
    left -= dt;
  }
  // 方案 01 没有自动备用：机房超温只能推送告警，等人去开备机
  if (S.strategy === 0 && !S.mrHot && mrRoom.T > 28) {
    S.mrHot = true;
    log(`机房 ${mrRoom.T.toFixed(1)} ℃ 超温，已推送告警，需人工开启备机`, "alarm");
    toast({ kind: "room" }, "1F · 弱电机房", "机房温度过高", `${mrRoom.T.toFixed(1)} ℃，超过 28 ℃ 告警线；方案 02 可自动启动备机`);
  }
  if (S.mrHot && mrRoom.T < 26) S.mrHot = false;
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
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -10, far: 110 });
sun.shadow.bias = -0.0005;
scene.add(sun);
const world = new THREE.Group();
scene.add(world);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2;
controls.maxDistance = 100;
const HOME = { pos: new THREE.Vector3(27, 15, 33), target: new THREE.Vector3(1.6, 4.0, 0) };
const qv = new URLSearchParams(location.search).get("view")?.split(",").map(Number);
if (qv?.length === 6) { HOME.pos.set(qv[0], qv[1], qv[2]); HOME.target.set(qv[3], qv[4], qv[5]); }
camera.position.copy(HOME.pos);
controls.target.copy(HOME.target);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0,
  transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined });
const MT = {
  ground: mat("#e3e8ee"), slab: mat("#d3d1cb"), wall: mat("#e4e2dc"), glass: mat("#cfe0ea", { opacity: 0.16, rough: 0.1 }),
  ceil: mat("#ffffff", { opacity: 0.12 }), unit: mat("#f6f7f9", { rough: 0.35 }), white: mat("#ffffff", { rough: 0.35 }),
  slot: mat("#3a3d42"), dark: mat("#55595f", { rough: 0.6, metal: 0.3 }), rail: mat("#9ea3a8", { metal: 0.4, rough: 0.5 }),
  oduBody: mat("#eef0f2", { rough: 0.45, metal: 0.1 }), oduGrille: mat("#c4c8cd", { rough: 0.5, metal: 0.3 }), oduHole: mat("#2a2e33"), blade: mat("#8a8f96", { rough: 0.5 }),
  // 与空调无关的家具统一弱化：浅灰、半透明、不投影
  desk: mat("#dfe4ea", { opacity: 0.55 }), screen: mat("#c9d0d9", { opacity: 0.55 }), chair: mat("#d7dde5", { opacity: 0.55 }), sofa: mat("#d7dde5", { opacity: 0.55 }),
  roomWall: mat("#e9edf2", { opacity: 0.28 }), rack: mat("#2b3036", { rough: 0.5, metal: 0.2 }), board: mat("#3d5a4a", { opacity: 0.8 }),
  cord: mat("#eceeef", { rough: 0.5 }), gas: mat("#ef8a26", { rough: 0.45 }), liq: mat("#2f7fe0", { rough: 0.45 }), comm: mat("#1f1f23"), cab: mat("#dcdcd8", { rough: 0.5, metal: 0.2 }),
};

function box(w, h, d, m, [x, y, z], parent = world) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = m.opacity === 1;
  parent.add(mesh);
  return mesh;
}
function cyl(r, h, m, [x, y, z], seg = 20, parent = world) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  c.position.set(x, y, z);
  parent.add(c);
  return c;
}
// 标签随镜头远近显隐：far 为显示距离上限（米），不传则一直显示；hidden() 为真时也藏起来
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
const FAR = { unit: 26, odu: 16, fd: 9, cab: 20 };
const _wp = new THREE.Vector3();
function updateLod() {
  for (const t of LOD) {
    const show = (t.always?.() || t.o.getWorldPosition(_wp).distanceTo(camera.position) < t.far) && !t.hidden?.();
    t.o.element.style.opacity = show ? "" : "0";
  }
}
// 折线转成圆角曲线：每个拐点用二次贝塞尔过渡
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
function pipe(pts, r, m, rb = r * 7, parent = world) {
  const path = bend(pts, rb);
  if (typeof m === "function") m = m(path.getLength());
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(4, Math.ceil(path.getLength() / 0.05)), r, 10), m);
  tube.castShadow = true;
  parent.add(tube);
  return path;
}
// 冷媒管流动：每台空调一组 uniform（气管、液管各一个相位 + 开关），管子上画沿管走的亮条纹
function flowMat(base, t, on) {
  return (len) => {
    const m = base.clone();
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uT: t, uOn: on, uLen: { value: len } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vAlong;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvAlong = uv.x;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vAlong; uniform float uT, uOn, uLen;")
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        float s = fract(vAlong * uLen / 0.6 - uT);
        float band = smoothstep(0.0, 0.18, s) * smoothstep(0.62, 0.36, s);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), band * 0.6 * uOn);`);
    };
    m.customProgramCacheKey = () => "split-flow";
    return m;
  };
}
// 沿曲线流动的光点
function flow(path, color, spacing = 0.45, size = 0.08, parent = world) {
  const len = path.getLength(), m = Math.max(16, Math.ceil(len / 0.05));
  const sp = path.getSpacedPoints(m);
  const n = Math.max(2, Math.round(len / spacing));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false;
  parent.add(pts);
  let o = 0;
  const tmp = new THREE.Vector3();
  return {
    pts,
    update(dt, speed, reverse) {
      o = (o + dt * speed) % len;
      const a = geo.attributes.position;
      for (let k = 0; k < n; k++) {
        let d = ((k / n) * len + o) % len;
        if (reverse) d = len - d;
        const q = (d / len) * m, i = Math.min(m - 1, Math.floor(q));
        tmp.lerpVectors(sp[i], sp[i + 1], q - i);
        a.setXYZ(k, tmp.x, tmp.y, tmp.z);
      }
      a.needsUpdate = true;
    },
  };
}
// 产品造型（公共产品库，毫米建模，底面 y = 0、正面朝 +z）
function product(id, scale) {
  const m = PRODUCTS.find((p) => p.id === id).build();
  m.scale.setScalar(scale);
  return m;
}

// 地面
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), MT.ground);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.26;
ground.receiveShadow = true;
world.add(ground);
// 天气效果：雨用短线段下落，雪用光点飘落
const FX = (() => {
  const N = 1400, X0 = -16, X1 = 19, Y1 = 18, Z0 = -9, Z1 = 11;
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
        for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; rainPos.set([x, y, z, x - 0.04, y + 0.45, z], i * 6); }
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
const RY = NF * H; // 屋面标高
for (const [x, z] of [[-W / 2 - 0.1, -D / 2 - 0.1], [W / 2 + 0.1, -D / 2 - 0.1], [-W / 2 - 0.1, D / 2 - 0.1], [0, -D / 2 - 0.1]]) box(0.3, RY + 0.26, 0.3, MT.wall, [x, RY / 2 - 0.13, z]);

// ---------- 家具（弱化材质，只做场景识别） ----------
const backZ = -D / 2;
const chair = (x, y0, z) => box(0.44, 0.45, 0.44, MT.chair, [x, y0 + 0.23, z]);
function desk(x, y, z) {
  box(1.2, 0.04, 0.6, MT.desk, [x, y + 0.74, z]);
  for (const [dx, dz] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) box(0.04, 0.72, 0.04, MT.dark, [x + dx, y + 0.36, z + dz]);
  box(0.45, 0.28, 0.03, MT.screen, [x, y + 0.92, z - 0.17]);
  chair(x, y, z + 0.6);
}
const BLINK = [];
function furnish(kind, cx, y0) {
  switch (kind) {
    case "server": // 弱电机房：两排服务器机柜，正面一列状态灯
      for (const dz of [-1.2, 1.6]) for (const dx of [-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8]) {
        box(0.56, 2.0, 1.0, MT.rack, [cx + dx, y0 + 1.0, dz]);
        for (let k = 0; k < 5; k++) BLINK.push(box(0.05, 0.02, 0.01, new THREE.MeshStandardMaterial({ color: "#38d27a", emissive: "#38d27a", emissiveIntensity: 1.2 }), [cx + dx - 0.18, y0 + 0.45 + k * 0.3, dz + 0.505]));
      }
      break;
    case "duty": // 值班室：值班桌 + 监控屏 + 行军床
      desk(cx - 1.0, y0, -1.6);
      box(1.6, 0.9, 0.05, MT.screen, [cx - 1.0, y0 + 1.6, backZ + 0.05]);
      box(0.9, 0.4, 2.0, MT.sofa, [cx + 1.6, y0 + 0.2, 1.4]);
      break;
    case "store": // 便利店：货架 3 排 + 后墙冷柜 + 收银台
      for (const dz of [-1.6, 0.1, 1.8]) box(3.4, 1.5, 0.45, MT.desk, [cx - 0.3, y0 + 0.75, dz]);
      box(4.6, 2.0, 0.7, MT.screen, [cx - 0.2, y0 + 1.0, backZ + 1.2]);
      box(1.6, 1.0, 0.6, MT.desk, [cx + 1.6, y0 + 0.5, D / 2 - 1.3]);
      break;
    case "cafe": // 奶茶店：吧台 + 小圆桌
      box(3.2, 1.05, 0.6, MT.desk, [cx - 0.6, y0 + 0.53, backZ + 1.4]);
      for (const [dx, dz] of [[-1.6, 0.6], [0, 0.6], [1.6, 0.8], [-1.6, 2.8], [0, 2.8], [1.6, 3.0]]) {
        cyl(0.38, 0.04, MT.desk, [cx + dx, y0 + 0.74, dz]);
        cyl(0.04, 0.72, MT.dark, [cx + dx, y0 + 0.36, dz], 8);
        chair(cx + dx - 0.55, y0, dz); chair(cx + dx + 0.55, y0, dz);
      }
      break;
    case "office": // 经理室：大班台 + 书柜 + 沙发
      box(2.0, 0.05, 0.9, MT.desk, [cx - 0.4, y0 + 0.76, -0.6]);
      box(1.8, 0.72, 0.5, MT.dark, [cx - 0.4, y0 + 0.36, -0.75]);
      chair(cx - 0.4, y0, -1.5);
      box(2.4, 2.0, 0.4, MT.desk, [cx - 1.2, y0 + 1.0, backZ + 1.0]);
      box(2.2, 0.45, 0.85, MT.sofa, [cx + 0.6, y0 + 0.23, 3.2]);
      break;
    case "office2": // 财务室：四个工位 + 文件柜
      for (const [dx, dz] of [[-1.3, -1.6], [1.3, -1.6], [-1.3, 1.0], [1.3, 1.0]]) desk(cx + dx, y0, dz);
      box(0.5, 1.8, 2.4, MT.desk, [cx + 2.3, y0 + 0.9, 3.2]);
      break;
    case "meeting": // 长条会议桌
      box(3.6, 0.05, 1.5, MT.desk, [cx, y0 + 0.74, 0.6]);
      for (const s of [-1, 1]) box(0.1, 0.72, 1.0, MT.dark, [cx + s * 1.3, y0 + 0.36, 0.6]);
      for (let i = 0; i < 4; i++) { const x = cx - 1.35 + 0.9 * i; chair(x, y0, -0.55); chair(x, y0, 1.75); }
      box(2.4, 1.3, 0.05, MT.screen, [cx - 1.2, y0 + 1.5, backZ + 0.05]);
      break;
    case "open": // 开放办公：2 列 × 3 排
      for (const dx of [-1.4, 1.4]) for (const dz of [-2.6, 0.2, 3.0]) desk(cx + dx, y0, dz);
      break;
    case "class": // 培训教室：讲台 + 黑板 + 4 排双人课桌
      box(3.6, 1.2, 0.05, MT.board, [cx - 0.6, y0 + 1.5, backZ + 0.05]);
      box(1.2, 1.0, 0.5, MT.desk, [cx - 0.6, y0 + 0.5, backZ + 1.2]);
      for (const dx of [-1.6, 0.4]) for (const dz of [-1.6, -0.2, 1.2, 2.6]) { box(1.4, 0.04, 0.5, MT.desk, [cx + dx, y0 + 0.74, dz]); chair(cx + dx - 0.35, y0, dz + 0.55); chair(cx + dx + 0.35, y0, dz + 0.55); }
      break;
  }
}

// ---------- 楼体 ----------
const APTS = []; // 房间状态发光体
const GLOW_H = 1.2, GLOW_A = 0.6;
const GLOW_C = { heat: "#FFD27E", cool: "#7EE3FF", dry: "#7EE3FF", fan: "#69FE62", off: "#cfd4da", fault: "#FE6264", seen: "#FFA4C9", hot: "#FFB36B" };
const GLOW_N = { heat: "制热", cool: "制冷", dry: "除湿", fan: "送风", off: "关闭", fault: "故障", seen: "故障（已查看）", hot: "超温" };
const TXT_C = { heat: "#c2410c", cool: "#1d5fb3", dry: "#1d5fb3", fan: "#15803d", off: "#8a94a6", fault: "#d1242f", seen: "#c2417a", hot: "#c2410c" };
function roomState(f, r) {
  const us = S.units.filter((u) => u.f === f && u.r === r);
  const bad = us.filter((u) => u.fault);
  if (bad.length) return bad.every((u) => u.fault.seen) ? "seen" : "fault";
  if (f === MR.f && r === MR.r && mrRoom.T > 27) return "hot";
  const on = us.find((u) => u.st === "run");
  return on ? on.mode : "off";
}
function roomGlow(f, r, y0) {
  const w = RW - 0.1, d = D - 0.06;
  const geo = new THREE.BoxGeometry(w, GLOW_H, d);
  geo.translate(0, GLOW_H / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 }, uColor: { value: new THREE.Color(GLOW_C.off) }, uH: { value: GLOW_H }, uA: { value: GLOW_A } },
    vertexShader: "varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uOn, uH, uA; uniform vec3 uColor; varying float vY; void main(){ gl_FragColor = vec4(uColor, uA * (1.0 - clamp(vY / uH, 0.0, 1.0)) * uOn); }",
    transparent: true, depthWrite: false, side: THREE.BackSide,
  }));
  m.position.set(ROOMS[r], y0 + 0.01, 0);
  m.renderOrder = 2;
  world.add(m);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, RH, d), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(ROOMS[r], y0 + RH / 2, 0);
  hit.userData.room = { f, r };
  world.add(hit);
  const t = tag(world, "", [ROOMS[r], y0 + RH - 0.2, D / 2 - 0.2], "tag tag-co");
  APTS.push({ f, r, m, hit, on: 0, col: new THREE.Color(GLOW_C.off), t });
}
for (let f = 0; f < NF; f++) {
  const y0 = f * H;
  tag(world, `${f + 1}F · ${FLOORS[f].name}`, [-W / 2 - 0.4, y0 + 0.4, D / 2], "tag tag-floor");
  box(W + 0.4, 0.25, D, MT.slab, [0, y0 - 0.125, 0]);
  box(W + 0.4, RH, 0.2, MT.wall, [0, y0 + RH / 2, -D / 2 - 0.1]);
  box(0.2, RH, D, MT.wall, [-W / 2 - 0.1, y0 + RH / 2, 0]);
  box(0.08, RH, D, MT.glass, [W / 2 + 0.04, y0 + RH / 2, 0]);
  box(W, 0.02, D, MT.ceil, [0, y0 + RH + 0.01, 0]);
  for (const x of [-RW / 2, RW / 2]) box(0.08, RH, D, MT.roomWall, [x, y0 + RH / 2, 0]);
  FLOORS[f].rooms.forEach((rm, r) => { furnish(rm.kind, ROOMS[r], y0); roomGlow(f, r, y0); });
}
// 屋面
box(W + 0.4, 0.25, D, MT.slab, [0, RY - 0.125, 0]);
for (const [w, d, x, z] of [[W + 0.4, 0.12, 0, -D / 2 + 0.06], [W + 0.4, 0.12, 0, D / 2 - 0.06], [0.12, D, -W / 2 - 0.14, 0], [0.12, D, W / 2 + 0.14, 0]]) box(w, 0.6, d, MT.wall, [x, RY + 0.3, z]);

// ---------- 空调：挂墙内机 + FD02G + 冷媒管 + 东墙外机 ----------
const U3 = [];
const pickables = [];
const ZW = -D / 2 + 0.08; // 冷媒管贴后墙
const XE = W / 2 + 0.2; // 东墙外侧立管
const LQ = [0.06, -0.05, 0.06]; // 液管相对气管整体平移，三个方向都错开
const shift = (p) => p.map(([x, y, z]) => [x + LQ[0], y + LQ[1], z + LQ[2]]);
function wallUnit(u) {
  const y0 = u.f * H, g = new THREE.Group();
  g.position.set(u.x, y0 + 2.28, -D / 2 + 0.14);
  const body = MT.unit.clone(), face = MT.white.clone();
  // 机身：圆润的长条壳 + 前面板 + 底部出风口 + 导风板
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.66, 6, 16), body);
  shell.rotation.z = Math.PI / 2;
  shell.scale.set(1, 1, 0.8);
  shell.castShadow = true;
  g.add(shell);
  box(0.86, 0.2, 0.012, face, [0, 0.03, 0.11], g);
  box(0.8, 0.03, 0.06, MT.slot, [0, -0.11, 0.06], g);
  const flap = new THREE.Group();
  flap.position.set(0, -0.12, 0.1);
  box(0.8, 0.012, 0.07, face, [0, 0, 0.035], flap);
  g.add(flap);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: "#888" }));
  led.position.set(0.3, -0.02, 0.118);
  g.add(led);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 0.36, 0.3)), new THREE.LineBasicMaterial({ color: "#ef8a26" }));
  frame.visible = false;
  g.add(frame);
  world.add(g);
  g.traverse((o) => (o.userData.pick = { type: "unit", i: u.i }));
  pickables.push(g);
  const label = tag(g, `${u.no} <b></b>`, [0, 0.42, 0.2], "tag", FAR.unit);
  LOD.at(-1).always = () => S.sel === u.i;
  // 供电链：墙上 86 插座 ← FD02G 套插式控制器插在插座上 ← 内机电源线插头插在 FD02G 上（插座、插头放大 2 倍便于看清）
  const sx = u.x + 0.75, sy = y0 + 1.72, wz = -D / 2;
  u.fdAt = new THREE.Vector3(sx, sy + 0.05, wz + 0.12); // 动画里信号从这里发出 / 收到
  box(0.172, 0.172, 0.012, MT.white, [sx, sy, wz + 0.006]);
  for (const dx of [-0.03, 0.03]) box(0.008, 0.026, 0.004, MT.slot, [sx + dx, sy + 0.02, wz + 0.013]);
  const fd = product("FD02G", 0.0015); // 套插控制器，长边约 170 mm，放大 1.5 倍
  u.fdG = fd;
  world.add(fd);
  fd.traverse((o) => (o.userData.pick = { type: "unit", i: u.i }));
  pickables.push(fd);
  let mounted = false;
  const mount = () => {
    const bx = new THREE.Box3().setFromObject(fd);
    if (mounted || bx.isEmpty()) return;
    mounted = true;
    const c = bx.getCenter(new THREE.Vector3()), h = bx.max.y - bx.min.y;
    fd.position.x += sx - c.x;
    fd.position.y += sy - c.y;
    fd.position.z += wz + 0.014 - bx.min.z;
    const front = wz + 0.014 + (bx.max.z - bx.min.z);
    // 内机电源插头：插在 FD02G 正面的插孔上，电源线沿墙上到内机右下角
    const py = sy + h * 0.18, pz = front + 0.03;
    box(0.07, 0.08, 0.06, MT.white, [sx, py, pz]);
    pipe([[sx, py + 0.04, pz], [sx, y0 + 2.04, pz], [u.x + 0.4, y0 + 2.04, pz], [u.x + 0.4, y0 + 2.18, wz + 0.12]], 0.007, MT.cord, 0.05);
    tag(fd, "FD02G", [0, (bx.max.y - bx.min.y) / fd.scale.y + 20, 0], "tag tag-fd", FAR.fd);
  };
  mount();
  fd.addEventListener("loaded", mount);
  fd.children[0]?.addEventListener?.("loaded", mount);
  // 红外指令：下发时从 FD02G 顶部到内机接收窗闪一下
  const a = new THREE.Vector3(sx, sy + 0.14, wz + 0.06), b = new THREE.Vector3(u.x + 0.32, y0 + 2.2, wz + 0.26);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, a.distanceTo(b), 8, 1, true), new THREE.MeshBasicMaterial({ color: "#ff3b30", transparent: true, opacity: 0, depthWrite: false }));
  beam.position.copy(a).add(b).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  world.add(beam);
  // 出风粒子：从底部出风口向前、向下吹
  const N = 40, geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const air = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
  air.position.set(u.x, y0 + 2.14, -D / 2 + 0.3);
  air.frustumCulled = false;
  world.add(air);
  const parts = Array.from({ length: N }, (_, k) => ({ t: k / N, lat: rnd() - 0.5 }));
  return { g, led, frame, label, air, parts, body, face, flap, beam, ir: 0 };
}
// 外机：东墙外机位，正面朝 +x（风扇面朝外）
function outdoorUnit(u, zO) {
  const y0 = u.f * H, g = new THREE.Group();
  g.position.set(W / 2 + 0.47, y0 + 0.28, zO);
  g.rotation.y = Math.PI / 2;
  const mBody = MT.oduBody.clone(), base = mBody.color.clone();
  const w = 0.82, h = 0.58, d = 0.3;
  box(w, h, d, mBody, [0, h / 2, 0], g);
  const ring = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), MT.oduHole);
  ring.position.set(-0.1, h / 2, d / 2 + 0.003);
  g.add(ring);
  const rotor = new THREE.Group();
  rotor.position.set(-0.1, h / 2, d / 2 + 0.01);
  g.add(rotor);
  for (let b = 0; b < 3; b++) {
    const bl = box(0.18, 0.06, 0.006, MT.blade, [0, 0, 0], rotor);
    bl.geometry.translate(0.09, 0, 0);
    bl.rotation.z = (b * Math.PI * 2) / 3;
  }
  for (let i = 0; i < 8; i++) box(0.2, 0.01, 0.008, MT.oduGrille, [0.26, 0.12 + i * 0.05, d / 2 + 0.005], g);
  // 机位托架：两根角钢从墙上伸出
  for (const x of [-0.3, 0.3]) { box(0.04, 0.04, 0.5, MT.rail, [x, -0.02, -0.08], g); box(0.04, 0.3, 0.04, MT.rail, [x, -0.17, -0.31], g); }
  world.add(g);
  g.traverse((o) => (o.userData.pick = { type: "unit", i: u.i }));
  pickables.push(g);
  tag(g, `${u.no} 外机`, [0, 0.85, 0], "tag tag-dim", FAR.odu);
  return { g, rotor, spin: 0, mBody, base };
}
const ROUTES = [];
for (let f = 0; f < NF; f++) {
  const y0 = f * H, us = S.units.filter((u) => u.f === f).sort((a, b) => a.x - b.x), n = us.length;
  const stepZ = Math.min(1.55, (D - 1.8) / (n - 1));
  us.forEach((u, k) => {
    // 靠西的空调管子走得高、外机放得靠前；这样各台的冷媒管在后墙和东墙上都不交叉
    const yp = y0 + RH - 0.12 - 0.11 * k, zO = -D / 2 + 0.9 + (n - 1 - k) * stepZ, yO = y0 + 0.28 + 0.4;
    const pts = [[u.x + 0.42, y0 + 2.34, ZW], [u.x + 0.42, yp, ZW], [XE, yp, ZW], [XE, yp, zO], [XE, yO, zO], [W / 2 + 0.33, yO, zO]];
    const F = { gas: { value: 0 }, liq: { value: 0 }, on: { value: 0 } };
    pipe(pts, 0.028, flowMat(MT.gas, F.gas, F.on));
    pipe(shift(pts), 0.018, flowMat(MT.liq, F.liq, F.on));
    ROUTES[u.i] = { F, zO, gas: flow(bend(pts, 0.2), "#ffd2a6", 0.5, 0.07), liq: flow(bend(shift(pts), 0.2), "#bcdcff", 0.5, 0.07) };
  });
}
const O3 = [];
for (const u of S.units) { U3[u.i] = wallUnit(u); O3[u.i] = outdoorUnit(u, ROUTES[u.i].zO); }

// 机房 FQ12 小控制箱（方案 02）：挂西墙，柜门开着；左边 FQ12，右边一块电表计量机房三台空调的总用电；RTU 总线沿墙接三只 FD02G
const FQ = new THREE.Group();
FQ.position.set(-W / 2 + 0.16, 1.2, -2.6);
FQ.rotation.y = Math.PI / 2;
// 箱体做成开口的：背板 + 四周侧板，柜门打开能看到里面的器件
box(0.8, 0.72, 0.02, MT.cab, [0, 0.36, -0.1], FQ);
for (const x of [-0.39, 0.39]) box(0.02, 0.72, 0.22, MT.cab, [x, 0.36, 0], FQ);
for (const y of [0.01, 0.71]) box(0.8, 0.02, 0.22, MT.cab, [0, y, 0], FQ);
box(0.74, 0.66, 0.01, MT.white, [0, 0.36, -0.085], FQ);
box(0.7, 0.03, 0.02, MT.rail, [0, 0.2, -0.09], FQ); // 导轨
{
  const door = new THREE.Group();
  door.position.set(-0.4, 0, 0.11);
  box(0.8, 0.72, 0.02, MT.cab, [0.4, 0.36, 0], door);
  door.rotation.y = -1.9;
  FQ.add(door);
  const m = product("FQ12", 0.0026);
  m.position.set(-0.15, 0.24, -0.08);
  FQ.add(m);
  const em = product("电表", 0.0026);
  em.position.set(0.2, 0.08, -0.09);
  FQ.add(em);
}
world.add(FQ);
FQ.traverse((o) => (o.userData.pick = { type: "fq" }));
pickables.push(FQ);
const fqTag = tag(FQ, `FQ12 小型边缘终端 <b></b>`, [-0.15, 1.0, 0], "tag tag-cabinet", FAR.cab);
LOD.at(-1).hidden = () => S.strategy !== 1;
const meterTag = tag(FQ, `电表 · 机房空调 <b></b>`, [0.2, 0.5, 0.05], "tag tag-fd", FAR.fd);
LOD.at(-1).hidden = () => S.strategy !== 1;
const BUSG = new THREE.Group();
world.add(BUSG);
const busPath = pipe([[-W / 2 + 0.08, 1.9, -2.6], [-W / 2 + 0.08, 2.95, -2.6], [-W / 2 + 0.08, 2.95, -D / 2 + 0.03], [MRU[2].x + 0.75, 2.95, -D / 2 + 0.03], [MRU[2].x + 0.75, 1.9, -D / 2 + 0.03]], 0.012, MT.comm, 0.15, BUSG);
for (const u of MRU.slice(0, 2)) pipe([[u.x + 0.75, 2.95, -D / 2 + 0.03], [u.x + 0.75, 1.9, -D / 2 + 0.03]], 0.012, MT.comm, 0.1, BUSG);
const busFlow = flow(busPath, "#8fd6ff", 0.6, 0.07, BUSG);
tag(BUSG, "RTU 总线", [-6, 3.1, -D / 2 + 0.2], "tag tag-dim", FAR.cab);
LOD.at(-1).hidden = () => S.strategy !== 1;
// 飞奕云：几团半透明的球拼成一朵云，收到 / 下发信号时亮一下
const CLOUD_AT = new THREE.Vector3(-W / 2 + 4, RY - 0.6, D / 2 + 1.6); // 楼前上空，低机位时不会被屋面挡住
const cloudMat = new THREE.MeshStandardMaterial({ color: "#e8f2ff", emissive: "#2a78d6", emissiveIntensity: 0.15, roughness: 0.6, transparent: true, opacity: 0.92 });
const CLOUD = new THREE.Group();
CLOUD.position.copy(CLOUD_AT);
for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.55, -0.1, 0, 0.42], [-0.55, -0.12, 0, 0.4], [0.2, 0.3, 0, 0.42], [-0.25, 0.25, 0.05, 0.38]]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), cloudMat);
  m.position.set(x, y, z);
  CLOUD.add(m);
}
world.add(CLOUD);
const cloudTag = tag(world, `☁ 飞奕云平台 <b></b>`, [CLOUD_AT.x, CLOUD_AT.y + 0.95, CLOUD_AT.z], "tag tag-main");
// ---------- 信号动画：发光光束沿弧线推进（亮头 + 渐隐拖尾 + 流动光点），到达后淡出 ----------
const FXS = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const glowTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,.75)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const BEAM_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
// uHead：光头走到哪（0～1）；uFade：整体淡出；沿线有细密的流动光点
const BEAM_FS = `uniform vec3 uColor; uniform float uHead, uFade, uTime, uCore; varying vec2 vUv;
  void main(){
    float a = vUv.x;
    if (a > uHead) discard;
    float trail = pow(clamp(1.0 - (uHead - a) / 0.35, 0.0, 1.0), 2.0);
    float dots = smoothstep(0.6, 1.0, fract(a * 26.0 - uTime * 2.4));
    float alpha = (0.22 + 0.55 * dots + trail) * uFade * uCore;
    vec3 col = mix(uColor, vec3(1.0), trail * 0.65 + dots * 0.25);
    gl_FragColor = vec4(col, alpha);
  }`;
function packet(from, to, color, sec = 1.6, lift = 1.5) {
  const mid = from.clone().lerp(to, 0.5);
  mid.y = Math.max(from.y, to.y) + lift;
  const curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());
  const time = { value: 0 }, head = { value: 0 }, fade = { value: 1 }, col = new THREE.Color(color);
  const tube = (r, core) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, r, 10, false), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: col }, uHead: head, uFade: fade, uTime: time, uCore: { value: core } },
      vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    }));
    m.renderOrder = 10;
    return m;
  };
  const core = tube(0.022, 1), glow = tube(0.075, 0.35);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  spark.renderOrder = 11;
  const spark2 = spark.clone();
  spark2.material = spark.material.clone();
  spark2.material.color = new THREE.Color("#ffffff");
  world.add(core, glow, spark, spark2);
  return new Promise((done) => {
    let arrived = false;
    FXS.push({ t: 0, update(t) {
      time.value = t;
      const k = Math.min(1, t / sec), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      head.value = e;
      spark.position.copy(curve.getPoint(e));
      spark2.position.copy(spark.position);
      spark.scale.setScalar(0.75 + 0.15 * Math.sin(t * 20));
      spark2.scale.setScalar(0.28);
      if (k >= 1 && !arrived) { arrived = true; done(); }
      if (k < 1) return false;
      fade.value = Math.max(0, 1 - (t - sec) / 1.2); // 到达后光路保留 1.2 秒再淡出
      spark.material.opacity = spark2.material.opacity = fade.value;
      if (fade.value > 0) return false;
      world.remove(core, glow, spark, spark2);
      return true;
    } });
  });
}
// 产品高亮：网格换成会发光的副本，外面套一个发光线框，呼吸闪烁 sec 秒后还原
function highlight(obj, color, sec = 3) {
  const swaps = [];
  obj.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData.noGlow) return;
    const orig = o.material;
    const copy = [].concat(orig).map((m) => { const c = m.clone(); if (!c.emissive) c.emissive = new THREE.Color(); c.emissive.set(color); return c; });
    o.material = Array.isArray(orig) ? copy : copy[0];
    swaps.push([o, orig, copy]);
  });
  const bx = new THREE.Box3().setFromObject(obj), size = bx.getSize(new THREE.Vector3()).addScalar(0.06);
  const frameM = new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false, blending: THREE.AdditiveBlending });
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)), frameM);
  frame.position.copy(bx.getCenter(new THREE.Vector3()));
  frame.renderOrder = 11;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(frame.position);
  halo.renderOrder = 9;
  world.add(frame, halo);
  FXS.push({ t: 0, update(t) {
    const p = 0.5 + 0.5 * Math.sin(t * 6), out = Math.min(1, Math.max(0, sec - t) / 0.4);
    for (const [, , copy] of swaps) for (const m of copy) m.emissiveIntensity = (0.35 + 0.65 * p) * out;
    frameM.opacity = (0.5 + 0.5 * p) * out;
    halo.material.opacity = 0.28 * p * out;
    halo.scale.setScalar(Math.max(size.x, size.y) * (1.3 + 0.2 * p));
    if (t < sec) return false;
    for (const [o, orig, copy] of swaps) { o.material = orig; copy.forEach((m) => m.dispose()); }
    world.remove(frame, halo);
    return true;
  } });
}
// 一圈圈向外扩散的波纹（FD02G 检测到故障、云端收到消息时）
function ripple(at, color, size = 0.6) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.12, 40), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthTest: false }));
  m.position.copy(at);
  m.renderOrder = 10;
  world.add(m);
  FXS.push({ t: 0, update(t) {
    const k = (t % 0.7) / 0.7;
    m.scale.setScalar(1 + k * size * 10);
    m.material.opacity = 1 - k;
    m.quaternion.copy(camera.quaternion);
    if (t < 2.1) return false;
    world.remove(m);
    return true;
  } });
}

// ---------- 镜头 ----------
let anim = null;
const fly = (target, pos) => (anim = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target });
function focusUnit(i) {
  const p = U3[i].g.position.clone();
  fly(p.clone().add(new THREE.Vector3(0, -0.9, 1.2)), p.clone().add(new THREE.Vector3(3.2, 0.6, 7.5)));
}
function focusFloor(f) {
  const t = new THREE.Vector3(1.5, f * H + 1.6, 0);
  fly(t, t.clone().add(new THREE.Vector3(15, 9, 22)));
}
const focusFq = () => { const p = FQ.position.clone().add(new THREE.Vector3(0, 0.4, 0)); fly(p, p.clone().add(new THREE.Vector3(3.2, 0.8, 2.6))); };
$("[data-reset]").addEventListener("click", () => fly(HOME.target.clone(), HOME.pos.clone()));
$("[data-labels]")?.addEventListener("click", (e) => {
  const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(on));
  e.currentTarget.textContent = `标注：${on ? "开" : "关"}`;
  css.domElement.style.display = on ? "" : "none";
});

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null, hover = null;
function setNdc(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
renderer.domElement.addEventListener("pointermove", (e) => {
  if (e.buttons) return;
  setNdc(e);
  const hit = ray.intersectObjects(APTS.map((a) => a.hit), false)[0];
  hover = hit ? hit.object.userData.room : null;
  renderer.domElement.style.cursor = hover ? "pointer" : "";
  const tb = $("[data-tipbox]");
  if (!hover) { tb.hidden = true; return; }
  const rm = roomOf(hover.f, hover.r), us = S.units.filter((u) => u.room === rm);
  tb.textContent = `${hover.f + 1}F · ${rm.name} · ${GLOW_N[roomState(hover.f, hover.r)]} · 室温 ${rm.T.toFixed(1)} ℃　` + us.map((u) => `${u.no} ${u.fault ? "故障" : u.on ? `${MODES[u.mode]} ${u.set} ℃` : roleOf(u)?.[0] ?? "关"}`).join("　");
  tb.hidden = false;
  tb.style.left = `${e.clientX + 14}px`;
  tb.style.top = `${e.clientY + 14}px`;
});
renderer.domElement.addEventListener("pointerleave", () => { hover = null; $("[data-tipbox]").hidden = true; });
renderer.domElement.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  setNdc(e);
  const p = ray.intersectObjects(pickables.filter((g) => g.visible), true)[0]?.object.userData.pick;
  if (p?.type === "fq") { focusFq(); return; }
  if (p?.type === "unit") { S.sel = p.i; S.floor = S.units[p.i].f; S.ctlView = "unit"; focusUnit(p.i); }
  else if (hover) { S.floor = hover.f; S.sel = S.units.find((u) => u.f === hover.f && u.r === hover.r).i; S.ctlView = "unit"; focusUnit(S.sel); }
  else return;
  setSide("vp", true);
  render();
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  css.setSize(w, h);
  camera.aspect = w / h;
  const cl = document.body.classList, lw = cl.contains("dash-open") && w > 1280 ? 356 : 0, rw = cl.contains("vp-open") ? 376 : 0;
  if (w > 900 && !thumb) camera.setViewOffset(w, h, (rw - lw) / 2, cl.contains("panel-open") ? 70 : 20, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

// ---------- 每帧 ----------
const ledColor = { run: "#22c06b", fault: "#e0372b", off: "#888888" };
let blink = 0;
const FAULT_C = new THREE.Color("#FE6264"), SEEN_C = new THREE.Color("#FFA4C9");
const pulse = () => 0.5 + 0.5 * Math.sin(blink * 7);
const _uc = new THREE.Color(), _uf = new THREE.Color(), _white = new THREE.Color("#ffffff");
// 下发红外指令：内机和 FD02G 之间闪一道红光
function ir(u) { if (U3[u.i]) U3[u.i].ir = 1; }
function frame(dt) {
  blink += dt;
  FX.update(dt);
  BLINK.forEach((l, k) => (l.material.emissiveIntensity = Math.sin(blink * (3 + (k % 5)) + k) > -0.3 ? 1.4 : 0.2));
  for (const a of APTS) {
    a.on += ((hover && a.f === hover.f && a.r === hover.r ? 1 : 0) - a.on) * Math.min(1, dt * 10);
    const st = roomState(a.f, a.r);
    a.m.material.uniforms.uOn.value = ["fault", "seen", "hot"].includes(st) ? Math.max(a.on, 0.25 + 0.75 * pulse()) : a.on;
    a.col.set(GLOW_C[st]);
    a.m.material.uniforms.uColor.value.lerp(a.col, Math.min(1, dt * 8));
  }
  S.units.forEach((u) => {
    const o = U3[u.i], od = O3[u.i], R = ROUTES[u.i], run = u.st === "run";
    const c = u.st === "fault" && blink % 1 > 0.5 ? "#550000" : ledColor[u.st];
    o.led.material.color.set(c);
    o.led.material.emissive.set(u.st === "off" ? "#000" : c);
    o.frame.visible = S.sel === u.i && !thumb;
    // 机身颜色跟随状态：制冷淡蓝、制热淡黄、送风淡绿、关闭淡灰、故障红白闪烁
    _uc.set(GLOW_C[run ? u.mode : u.st === "fault" ? (u.fault.seen ? "seen" : "fault") : "off"]);
    if (u.st === "fault") _uc.lerp(_white, 0.65 * pulse());
    o.body.color.lerp(_uf.copy(_uc).lerp(_white, 0.15), Math.min(1, dt * 6));
    o.face.color.lerp(_uc.lerp(_white, 0.4), Math.min(1, dt * 6));
    o.flap.rotation.x += ((run ? 0.75 + (u.swing ? Math.sin(blink * 1.2 + u.i) * 0.3 : 0) : 0) - o.flap.rotation.x) * Math.min(1, dt * 3);
    o.ir = Math.max(0, o.ir - dt * 1.2);
    o.beam.material.opacity = o.ir * (0.55 + 0.45 * Math.sin(blink * 40));
    o.air.visible = run;
    if (run) {
      o.air.material.color.set(AIR[u.mode]);
      const sp = FANK[u.fan] * (0.6 + Math.min(1, Math.abs(u.q) / u.cap) * 0.5), a = o.air.geometry.attributes.position;
      o.parts.forEach((p, k) => {
        p.t += dt * sp * 0.7;
        if (p.t > 1) { p.t -= 1; p.lat = rnd() - 0.5; }
        const sw = u.swing ? Math.sin(blink * 1.2 + u.i) * 0.3 : 0;
        a.setXYZ(k, p.lat * (0.7 + p.t * 0.9), -(0.05 + p.t * p.t * (u.mode === "heat" ? 1.9 : 1.3) * (1 + sw)), 0.05 + p.t * 2.0);
      });
      a.needsUpdate = true;
    }
    const pump = run && u.mode !== "fan", heat = u.mode === "heat", sp = 0.5 + Math.abs(u.q) / u.cap;
    R.F.on.value += ((pump ? 1 : 0) - R.F.on.value) * Math.min(1, dt * 3);
    R.F.liq.value += dt * (pump ? sp : 0) * (heat ? -1 : 1);
    R.F.gas.value += dt * (pump ? sp : 0) * (heat ? 1 : -1);
    R.gas.pts.visible = R.liq.pts.visible = pump;
    // 光点：制冷时液管去内机、气管回外机，制热反过来（路线方向为内机 → 外机）
    if (pump) { R.gas.update(dt, sp * 0.8, heat); R.liq.update(dt, sp * 0.8, !heat); }
    od.spin += ((pump ? 6 + (10 * Math.abs(u.q)) / u.cap : 0) - od.spin) * Math.min(1, dt * 2);
    od.rotor.rotation.z -= od.spin * dt;
    od.mBody.color.copy(od.base).lerp(u.fault?.seen ? SEEN_C : FAULT_C, u.fault ? 0.25 + 0.75 * pulse() : 0);
  });
  const fqOn = S.strategy === 1;
  FQ.visible = BUSG.visible = fqOn;
  if (fqOn) busFlow.update(dt, S.cloud ? 1.2 : 0.8, false);
  for (let i = FXS.length - 1; i >= 0; i--) { FXS[i].t += dt; if (FXS[i].update(FXS[i].t)) FXS.splice(i, 1); }
  cloudMat.emissiveIntensity += (0.15 - cloudMat.emissiveIntensity) * Math.min(1, dt * 2);
  if (anim) {
    anim.t = Math.min(1, anim.t + dt / 0.9);
    const e = 1 - Math.pow(1 - anim.t, 3);
    camera.position.lerpVectors(anim.p0, anim.p1, e);
    controls.target.lerpVectors(anim.t0, anim.t1, e);
    if (anim.t === 1) anim = null;
  }
}

// ---------- 面板 ----------
const stText = (u) => (u.fault ? `故障 ${u.fault.code}` : roleOf(u)?.[0] ?? (u.on ? MODES[u.mode] : "关机"));
const when = (t) => `周${"日一二三四五六"[dayAt(Math.floor(t / 1440)).getDay()]} ${hhmm(t % 1440)}`;
function liveValues() {
  const L = { clock: when(now()), outdoorT: `${S.outdoorT} ℃`, speed: S.speed === 1 ? "1 分钟" : S.speed === 60 ? "1 小时" : `${S.speed} 分钟` };
  const d = dayAt(S.day);
  L.date = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${"日一二三四五六"[d.getDay()]} ${hhmm(S.clock)}`;
  L.run = `${S.units.filter((u) => u.st === "run").length}`;
  L.kw = S.units.reduce((a, u) => a + u.kw, 0).toFixed(1);
  L.avg = (others().reduce((a, r) => a + r.T, 0) / others().length).toFixed(1);
  L.online = S.cloud ? `${S.units.length}/${S.units.length}` : `0/${S.units.length}`;
  L.mrT = `${mrRoom.T.toFixed(1)} ℃`;
  L.nextRot = `下次轮换 ${when(S.nextRot)}`;
  L.fq = S.cloud ? "2 用 1 备 · 已同步" : "断网 · 本地运行";
  S.units.forEach((u) => {
    L[`u${u.i}.temp`] = u.room.T.toFixed(1);
    L[`u${u.i}.st`] = stText(u);
    L[`u${u.i}.kw`] = u.kw.toFixed(2);
    L[`u${u.i}.kwh`] = u.kwh.toFixed(1);
    L[`u${u.i}.h`] = `${Math.floor(u.hours)} h`;
  });
  const ne = nextEvent(now());
  L.next = ne.s ? `下一个日程：${when(ne.at)} ${ne.s.name}${ne.key === "on" ? "开机" : "关机"}` : "没有启用的日程";
  return L;
}
const dyn = $("[data-dyn]");
function live() {
  const L = liveValues();
  document.querySelectorAll("[data-k]").forEach((el) => { const v = L[el.dataset.k]; if (v !== undefined && el.textContent !== v) el.textContent = v; });
  S.units.forEach((u) => {
    const el = U3[u.i].label.element, role = roleOf(u);
    el.querySelector("b").textContent = u.fault ? `故障 ${u.fault.code}` : u.on ? `${L[`u${u.i}.temp`]}℃ ${role ? role[0] : MODES[u.mode]}` : role ? "备用" : "关";
    el.className = `tag${u.st === "off" ? " tag-off" : u.st === "fault" ? " tag-alarm" : ""}`;
  });
  APTS.forEach((a) => {
    const st = roomState(a.f, a.r), rm = roomOf(a.f, a.r);
    const html = `${rm.name} · <b style="color:${TXT_C[st]}">${GLOW_N[st]}</b>`;
    if (a.t.element.innerHTML !== html) a.t.element.innerHTML = html;
  });
  fqTag.element.querySelector("b").textContent = L.fq;
  meterTag.element.querySelector("b").textContent = `${MRU.reduce((a, u) => a + u.kw, 0).toFixed(2)} kW · 今日 ${MRU.reduce((a, u) => a + u.kwh, 0).toFixed(1)} kWh`;
  cloudTag.element.querySelector("b").textContent = S.cloud ? `${S.units.length} 台 FD02G 在线（4G）` : "已断网 · FQ12 本地运行";
  cloudTag.element.classList.toggle("tag-alarm", !S.cloud);
  const wx = $("[data-wx]");
  if (wx.dataset.w !== S.weather) { wx.dataset.w = S.weather; wx.innerHTML = `${WX_ICON[S.weather]}<span>${WEATHER[S.weather].name}</span>`; }
}
const WX_ICON = {
  sunny: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#eda100"/><g stroke="#eda100" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>',
  cloudy: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="3.5" fill="#eda100"/><path d="M7 19h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 19z" fill="#b9c3cf"/></svg>',
  rain: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 15h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 15z" fill="#9aa8b8"/><g stroke="#2a78d6" stroke-width="2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g></svg>',
  snow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 15h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 15z" fill="#b9c3cf"/><g fill="#6da7ec"><circle cx="8" cy="19" r="1.3"/><circle cx="12" cy="21" r="1.3"/><circle cx="16" cy="19" r="1.3"/></g></svg>',
};

const k = (key, L) => `<b data-k="${key}">${L[key]}</b>`;
const pressed = (b) => `aria-pressed="${b}"`;
function unitCard(x, L) {
  const st = x.fault ? "fault" : x.on ? "run" : "off", role = roleOf(x);
  return `
    <div class="uc" role="button" tabindex="0" data-act="sel" data-i="${x.i}" data-s="${st}" ${pressed(S.sel === x.i)}>
      <span class="uc-top"><span class="uc-no">${x.no}</span><span class="uc-name">${isMr(x) ? "弱电机房" : x.name}</span></span>
      <span class="uc-temp">${k(`u${x.i}.temp`, L)} ℃ <span class="pill" data-s="${role ? role[1] : st === "run" ? (x.mode === "heat" ? "heat" : "cool") : st}" data-k="u${x.i}.st">${L[`u${x.i}.st`]}</span></span>
      <span class="uc-set">设定 ${x.set} ℃ · ${k(`u${x.i}.kw`, L)} kW</span>
      <button class="pwr" data-act="power" data-i="${x.i}" ${pressed(x.on)} aria-label="${x.no} 开关">⏻</button>
    </div>`;
}
// ---------- 单台：状态控制（先改草稿，点「生效」才经 FD02G 红外下发） ----------
const IC = {
  cool: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l1-3.5-3.4-1M20 13.5l-1 3.5 3.4 1M4 13.5l1 3.5-3.4 1M20 10.5l-1-3.5 3.4-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  heat: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g>',
  fan: '<circle cx="12" cy="12" r="1.9" fill="currentColor"/><path d="M12 10.1c-.6-3.6.6-6.6 3.2-7.1 2.3-.4 3.4 2.1 1.6 3.7-1.2 1.1-2.7 2.2-4.8 3.4zM13.7 13c3.4 1.3 5.4 3.8 4.5 6.3-.8 2.2-3.5 1.9-4-.5-.4-1.6-.6-3.5-.5-5.8zM10.3 13c-2.8 2.3-6 2.8-7.7.8-1.5-1.8.1-4 2.4-3.3 1.6.5 3.3 1.3 5.3 2.5z" fill="currentColor"/>',
  dry: '<path d="M12 2.8C9 7 6 10.4 6 14a6 6 0 0 0 12 0c0-3.6-3-7-6-11.2z" fill="currentColor"/>',
  auto: '<path d="M12 3 4.5 21h3.2l1.6-4.2h5.4l1.6 4.2h3.2L12 3zm-1.7 11.1L12 9.6l1.7 4.5h-3.4z" fill="currentColor"/>',
};
const icon = (key, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${IC[key]}</svg>`;
const MODE_TILES = [["cool", "制冷"], ["heat", "制热"], ["fan", "送风"], ["dry", "除湿"], ["auto", "自动"]];
const FAN_TILES = [["high", "高风", 20], ["mid", "中风", 17], ["low", "低风", 14], ["auto", "自动", 17]];
function draftOf(u) {
  if (S.draft?.i !== u.i) S.draft = { i: u.i, on: u.on, set: u.set, mode: u.mode, fan: u.fan, swing: u.swing };
  return S.draft;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sDirty = (u, d) => !same([d.on, d.set, d.mode, d.fan, d.swing], [u.on, u.set, u.mode, u.fan, u.swing]);
const chk = (act, on, label, extra = "") => `<button class="ck" data-act="${act}" ${extra} aria-pressed="${on}"><i></i>${label}</button>`;
const viewBtn = (to, text) => `<button class="swbtn" data-act="ctl-view" data-v="${to}">${text}</button>`;
const sn = (u) => `FD02G-${(0x3a2f00 + u.i * 4099).toString(16).toUpperCase()}`;
const BRAND = ["格力", "美的", "海尔", "格力", "美的", "大金"];
function unitDetail(u, L, part) {
  const d = draftOf(u), held = S.strategy === 1 && isMr(u);
  const status = `
  <section class="cc cc-main">
    <header class="cc-h"><h3>状态控制<small>${u.no} ${isMr(u) ? "" : u.name}</small></h3>${viewBtn("batch", "全楼批量")}<button class="pbtn ${sDirty(u, d) ? "pbtn-dirty" : ""}" data-act="d-apply">生效</button></header>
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
    ${held ? `<p class="note">方案 02 下机房三台由 FQ12 自动托管（2 用 1 备），手动下发会被下一轮策略覆盖。</p>` : ""}
    ${u.fault ? `<p class="note note-alarm">FD02G 检测到 ${u.fault.code} ${u.fault.info}${u.fault.seen ? "，已查看待处理" : "，平台已推送报警"}。<span class="fixacts">${u.fault.seen ? "" : `<button class="laterbtn" data-act="flater" data-i="${u.i}">稍后处理</button>`}<button class="fixbtn" data-act="ufix" data-i="${u.i}">已处理</button></span></p>` : ""}
  </section>`;
  if (part === "status") return status;
  const fl = ["一层", "二层"][u.f];
  return `
  <section class="cc">
    <header class="cc-h"><h3>详细信息<small>FD02G 采集</small></h3></header>
    <div class="dt-box"><div><span>空调名称</span><b>${u.no} · ${u.name}</b></div><div><span>空调位置</span><b>${fl} · ${u.room.name}</b></div></div>
    <dl class="dt-grid">
      <div><dt>空调品牌</dt><dd>${BRAND[u.i % BRAND.length]}（红外码库已匹配）</dd></div><div><dt>制冷量</dt><dd>${u.cap} kW · ${u.cap >= 6 ? "2.5" : u.cap >= 5 ? "2" : u.cap >= 3.5 ? "1.5" : "1"} 匹</dd></div>
      <div><dt>实时功率</dt><dd>${k(`u${u.i}.kw`, L)} kW</dd></div><div><dt>今日用电</dt><dd>${k(`u${u.i}.kwh`, L)} kWh</dd></div>
      <div><dt>累计运行</dt><dd>${k(`u${u.i}.h`, L)}</dd></div><div><dt>故障代码</dt><dd class="${u.fault ? "fcode" : ""}">${u.fault?.code ?? "--"}</dd></div>
      <div><dt>联网方式</dt><dd>${S.cloud ? "4G · 信号良好" : "4G · 云端断开"}</dd></div><div><dt>接线</dt><dd>${isMr(u) && S.strategy === 1 ? "RTU → FQ12" : "无需布线"}</dd></div>
    </dl>
    <div class="dt-id"><span>设备编号</span><code>${sn(u)}</code><button class="lnk" data-act="copy-id" data-v="${sn(u)}">复制</button></div>
  </section>`;
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.matches("[data-dset]")) { draftOf(S.units[S.sel]).set = +t.value; $("[data-dv]").textContent = t.value; t.style.setProperty("--p", `${((t.value - 16) / 14) * 100}%`); }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches("[data-dset]")) return render();
  const sc = t.closest("[data-sc]");
  if (!sc) return;
  const s = S.schedules[+sc.dataset.sc], f = t.dataset.f;
  if (f === "set") s.set = clamp(+t.value || 26, 16, 30);
  else if (t.value) s[f] = t.value;
  log(`日程「${s.name}」已修改：${DAYS[s.days]} ${s.on} 开 / ${s.off} 关 · ${s.set} ℃`);
  render();
});
function scheduleCard(L) {
  return `
  <section class="cc">
    <header class="cc-h"><h3>日程<small>云端定时 → FD02G 红外执行</small></h3><button class="gbtn" data-act="next">跳到下一个日程</button></header>
    <p class="cc-sub" data-k="next">${L.next}</p>
    <div class="sch">${S.schedules.map((s, i) => `
      <div class="sc" data-sc="${i}" ${s.en ? "" : "data-off"}>${chk("sc-en", s.en, "", `data-n="${i}"`)}<span class="sc-name">${s.name}</span>
        <span class="sc-who">${s.ids.map((id) => U[id].no).join("、")}</span>
        <span class="seg">${Object.entries(DAYS).map(([v, t]) => `<button type="button" data-act="sc-days" data-n="${i}" data-v="${v}" aria-pressed="${s.days === v}">${t}</button>`).join("")}</span>
        <label>开 <input type="time" data-f="on" value="${s.on}"></label><label>关 <input type="time" data-f="off" value="${s.off}"></label>
        <label><input type="number" min="16" max="30" data-f="set" value="${s.set}"> ℃</label></div>`).join("")}</div>
  </section>`;
}
function backupCard(L) {
  return `
  <section class="cc cc-main">
    <header class="cc-h"><h3>机房互为备用<small>FQ12 · 2 用 1 备</small></h3><button class="gbtn" data-act="rotate">立即轮换</button><button class="gbtn gbtn-warn" data-act="cloud" ${pressed(!S.cloud)}>${S.cloud ? "模拟断网" : "恢复联网"}</button></header>
    <div class="mrk"><div><small>机房温度</small><b data-k="mrT" ${mrRoom.T > 27 ? "data-alarm" : ""}>${L.mrT}</b></div><div><small>设定</small><b>${S.mrSet} ℃</b></div><div><small>加开线</small><b>27 ℃</b></div><div><small>FQ12</small><b data-k="fq">${L.fq}</b></div></div>
    <div class="vp-row"><span class="cc-hint">轮换周期</span><span class="seg">${[4, 8, 24].map((h) => `<button type="button" data-act="roth" data-v="${h}" aria-pressed="${S.rotH === h}">${h} h</button>`).join("")}</span><span class="cc-hint" data-k="nextRot">${L.nextRot}</span></div>
    <div class="bk">${MRU.map((u) => { const r = roleOf(u); return `<div class="bc" data-act="sel" data-i="${u.i}" ${u.fault ? "data-fault" : ""} ${pressed(S.sel === u.i)}>
      <span class="bc-h"><b>机房 ${u.id}</b><span class="pill" data-s="${r[1]}">${r[0]}</span></span>
      <dl><div><dt>电功率</dt><dd>${k(`u${u.i}.kw`, L)} kW</dd></div><div><dt>今日用电</dt><dd>${k(`u${u.i}.kwh`, L)} kWh</dd></div><div><dt>累计运行</dt><dd>${k(`u${u.i}.h`, L)}</dd></div></dl>
      <button class="gbtn gbtn-warn" data-act="${u.fault ? "ufix" : "mrfault"}" data-i="${u.i}">${u.fault ? "已处理" : "模拟故障"}</button></div>`; }).join("")}</div>
    <p class="note">FQ12 每 30 秒读一次三只 FD02G 的温度和电流：开机没电流就判故障、马上启动备机；机房超 27 ℃ 备机加开，降到 25 ℃ 退回；每 ${S.rotH} 小时轮换一次，三台运行时长拉平；断网也照常运行，联网后再同步到云端。</p>
  </section>`;
}
function render() {
  const L = liveValues();
  const f = S.floor, u = S.units[S.sel];
  const alarmF = (ff) => S.units.some((x) => x.f === ff && x.fault);
  const tabs = `<nav class="ftabs ftabs-2">${[0, 1].map((ff) => `<button data-act="floor" data-f="${ff}" aria-selected="${ff === f}" ${alarmF(ff) ? "data-alarm" : ""}>${ff + 1}F</button>`).join("")}</nav>`;
  const batchCard = () => `
  <section class="cc">
    <header class="cc-h"><h3>全楼批量控制<small>${S.units.length} 台 · 云端群发</small></h3>${viewBtn("unit", "单台控制")}<button class="pbtn" data-act="g-apply">下发</button></header>
    <p class="cc-sub">${f + 1}F · ${FLOORS[f].name} · ${S.units.filter((x) => x.f === f).length} 台</p>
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
    <p class="note">下发时跳过机房三台${S.strategy === 1 ? "（FQ12 托管）" : "（机房保持全年运行）"}。</p>
  </section>`;
  dyn.innerHTML = `
  <dl class="vp-stats">
    <div><dt>在线</dt><dd>${k("online", L)}</dd></div>
    <div><dt>运行台数</dt><dd>${k("run", L)}</dd></div>
    <div><dt>总功率 kW</dt><dd>${k("kw", L)}</dd></div>
    <div><dt>平均室温</dt><dd>${k("avg", L)}</dd></div>
  </dl>
  ${S.strategy === 0 ? `<ol class="qs"><li><b>1</b>红外头贴在空调旁，对准接收窗</li><li><b>2</b>通电，4G 自动连上云平台</li><li><b>3</b>扫码绑定，马上能远程控</li></ol>` : ""}
  ${S.strategy === 1 ? backupCard(L) : ""}
  ${S.ctlView === "batch" ? batchCard() : unitDetail(u, L, "status")}
  ${S.strategy === 0 ? scheduleCard(L) : ""}
  <section class="cc">
    <header class="cc-h"><h3>室外天气<small>影响各房间负荷</small></h3></header>
    <div class="tiles4">${Object.entries(WEATHER).map(([v, w]) => `<button class="tile tile-wx" data-act="wx" data-v="${v}" aria-pressed="${S.weather === v}">${WX_ICON[v].replace(/width="18" height="18"/, 'width="22" height="22"')}<span>${w.name} ${w.t} ℃</span></button>`).join("")}</div>
  </section>
  ${S.ctlView === "batch" ? "" : tabs}
  <div class="units">${S.units.filter((x) => x.f === f).map((x) => unitCard(x, L)).join("")}</div>
  ${u.f === f ? unitDetail(u, L) : ""}
  ${S.strategy === 1 ? scheduleCard(L) : ""}
  <section class="cc">
    <header class="cc-h"><h3>运行记录</h3></header>
    <ol class="log">${S.log.map((e) => `<li data-l="${e.l}"><time>${hhmm(e.t)}</time><span>${e.text}</span></li>`).join("") || `<li><span style="color:var(--muted)">暂无</span></li>`}</ol>
  </section>`;
  $("[data-speeds]").innerHTML = [[1, "×60"], [10, "×600"], [60, "×3600"]].map(([v, n]) => `<button type="button" data-act="speed" data-v="${v}" aria-pressed="${S.speed === v}">${n}</button>`).join("");
  renderBottom();
  live();
}

// ---------- 故障 ----------
function pushFault(info, code) {
  S.faults.unshift({ t: S.clock, info, code });
  S.faults.length = Math.min(S.faults.length, 6);
}
function unitFault(x, [code, info] = pick(FAULTS)) {
  x.fault = { code, info, seen: false };
  let extra = "";
  if (S.strategy === 1 && isMr(x)) {
    const wasOn = x.on;
    fq12();
    const back = MRU.find((v) => v !== x && v.on && S.rot.indexOf(v.id) === 2);
    extra = wasOn ? (back ? `，FQ12 已启动备机 ${back.id}` : "，已无可用备机") : "（备用机，暂不影响运行）";
  }
  log(`${x.no}${isMr(x) ? "" : ` ${x.name}`} 故障 ${code} ${info}${extra}${S.cloud ? "" : "（断网，联网后补报）"}`, "alarm");
  pushFault(`${x.no} ${info}`, code);
  toast({ kind: "unit", i: x.i }, `${x.f + 1}F · ${x.room.name}`, `${x.no} 故障`, `${code} ${info}${extra}`);
}
const toastBox = document.createElement("div");
toastBox.className = "toasts";
document.body.append(toastBox);
const TOASTS = [];
function toast(ref, where, title, text) {
  const el = document.createElement("div");
  el.className = "toast";
  const unit = ref.kind === "unit";
  el.innerHTML = `<i aria-hidden="true">!</i><div class="toast-b"><b>${title}</b><span>${where}</span><span>${text}</span><small>${hhmm(S.clock)} · 点击定位</small>
    ${unit ? `<div class="toast-acts"><button type="button" class="toast-later">稍后处理</button><button type="button" class="toast-done">已处理</button></div>` : ""}</div><button type="button" class="toast-x" aria-label="关闭">×</button>`;
  toastBox.prepend(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
  const t = { ref, el };
  TOASTS.push(t);
  const on = (sel, fn) => el.querySelector(sel)?.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
  on(".toast-x", () => dropToast(t));
  on(".toast-later", () => handleFault(ref, "later"));
  on(".toast-done", () => handleFault(ref, "done"));
  el.addEventListener("click", () => locateFault(ref));
  if (!unit) setTimeout(() => dropToast(t), 9000);
}
function dropToast(t) {
  if (!TOASTS.includes(t)) return;
  TOASTS.splice(TOASTS.indexOf(t), 1);
  t.el.style.height = `${t.el.offsetHeight}px`;
  t.el.classList.add("out");
  setTimeout(() => t.el.classList.add("gone"), 260);
  setTimeout(() => t.el.remove(), 560);
}
const dropToastsOf = (i) => TOASTS.filter((t) => t.ref.kind === "unit" && t.ref.i === i).forEach(dropToast);
function locateFault(ref) {
  const u = ref.kind === "unit" ? S.units[ref.i] : MRU[0];
  S.floor = u.f;
  S.sel = u.i;
  S.ctlView = "unit";
  focusUnit(u.i);
  setSide("vp", true);
  render();
}
function handleFault(ref, how) {
  const u = S.units[ref.i];
  if (u.fault && how === "later") { u.fault.seen = true; log(`${u.no} 故障 ${u.fault.code} 稍后处理`, "warn"); }
  if (u.fault && how === "done") fixUnit(u);
  dropToastsOf(u.i);
  render();
}
function fixUnit(x) {
  x.fault = null;
  dropToastsOf(x.i);
  log(`${x.no} 故障已处理，恢复正常${S.strategy === 1 && isMr(x) ? "，回到轮换队列" : ""}`, "ok");
}

// ---------- 操作 ----------
function command(u, apply, text) {
  if (!S.cloud) return log(`云端已断开，${u.no} 的指令没有下发`, "warn");
  apply();
  ir(u);
  log(`${u.no} ${text}（云端 → FD02G 红外）`);
}
function act(a, d) {
  const u = S.units[d.i ?? S.sel];
  if (!/^(d-|ctl-)/.test(a)) S.draft = null;
  switch (a) {
    case "ctl-view": S.ctlView = d.v; break;
    case "sel": S.sel = +d.i; S.floor = S.units[S.sel].f; S.ctlView = "unit"; focusUnit(S.sel); break;
    case "floor": S.floor = +d.f; S.sel = S.units.find((x) => x.f === S.floor).i; focusFloor(S.floor); break;
    case "power":
      if (S.strategy === 1 && isMr(u)) { log(`${u.no} 由 FQ12 托管，切到方案 01 可手动开关`, "warn"); break; }
      command(u, () => (u.on = !u.on), u.on ? "关机" : "开机");
      break;
    case "d-power": draftOf(u).on = d.v === "1"; break;
    case "d-set": { const dr = draftOf(u); dr.set = clamp(dr.set + +d.v, 16, 30); break; }
    case "d-mode": draftOf(u).mode = d.v; break;
    case "d-fan": draftOf(u).fan = d.v; break;
    case "d-swing": draftOf(u).swing = !draftOf(u).swing; break;
    case "d-apply": {
      const dr = draftOf(u);
      if (!sDirty(u, dr)) break;
      const mode = dr.mode === "auto" ? (u.room.T >= dr.set ? "cool" : "heat") : dr.mode;
      command(u, () => Object.assign(u, { on: dr.on, set: dr.set, mode, fan: dr.fan, swing: dr.swing }), `生效：${dr.on ? `开机 · ${dr.mode === "auto" ? `自动→${MODES[mode]}` : MODES[mode]} ${dr.set} ℃ · ${FANS[dr.fan]}风` : "关机"}`);
      S.draft = null;
      break;
    }
    case "copy-id": navigator.clipboard?.writeText(d.v).catch(() => {}); log(`已复制 ${u.no} 设备编号`); break;
    case "floor-on": case "floor-off": {
      if (!S.cloud) { log("云端已断开，指令没有下发", "warn"); break; }
      const on = a === "floor-on", list = S.units.filter((x) => x.f === +d.f && !isMr(x));
      list.forEach((x) => { x.on = on; ir(x); });
      log(`${+d.f + 1}F 整层${on ? "开机" : "关机"}：${list.length} 台`);
      break;
    }
    case "g-mode": S.gMode = d.v; break;
    case "g-set": S.gSet = clamp(S.gSet + +d.v, 16, 30); break;
    case "g-apply": {
      if (!S.cloud) { log("云端已断开，指令没有下发", "warn"); break; }
      const list = S.units.filter((x) => !isMr(x));
      list.forEach((x) => { x.mode = S.gMode; x.set = S.gSet; ir(x); });
      log(`全楼下发：${MODES[S.gMode]} ${S.gSet} ℃，${list.length} 台`);
      break;
    }
    case "speed": S.speed = +d.v; break;
    case "next": {
      const ne = nextEvent(now());
      if (ne.s) { S.day = Math.floor((ne.at - 0.3) / 1440); S.clock = (ne.at - 0.3) % 1440; }
      break;
    }
    case "sc-en": { const s = S.schedules[+d.n]; s.en = !s.en; log(`日程「${s.name}」${s.en ? "已启用" : "已停用"}`); break; }
    case "sc-days": { const s = S.schedules[+d.n]; s.days = d.v; log(`日程「${s.name}」改为${DAYS[s.days]}`); break; }
    case "sched-on": jumpTo("08:29"); break;
    case "sched-off": jumpTo("17:59"); break;
    case "rotate": S.nextRot = now(); break;
    case "roth": S.rotH = +d.v; S.nextRot = now() + S.rotH * 60; log(`轮换周期改为 ${S.rotH} 小时`); break;
    case "cloud": S.cloud = !S.cloud; log(S.cloud ? "联网恢复，FQ12 补传断网期间的记录" : "云端断开：FQ12 在现场继续 2 用 1 备", S.cloud ? "ok" : "warn"); break;
    case "mrfault": unitFault(u, FAULTS[0]); break;
    case "mrfault-main": { const x = MRU.find((v) => v.on && !v.fault); if (x) unitFault(x, FAULTS[0]); break; }
    case "fault-random": { const ok = S.units.filter((x) => !x.fault && x.on && !isMr(x)); if (ok.length) unitFault(pick(ok)); break; }
    case "ufix": fixUnit(S.units[+d.i]); break;
    case "flater": handleFault({ kind: "unit", i: +d.i }, "later"); return;
    case "focus": d.v === "FQ12" ? focusFq() : focusUnit(S.sel); break;
    case "wx": S.weather = d.v; S.outdoorT = WEATHER[d.v].t; slider.value = S.outdoorT; applyWeather(); log(`天气变为${WEATHER[d.v].name}，室外 ${S.outdoorT} ℃`); break;
    case "strategy": setStrategy(+d.v); setPanel(true); break;
    case "demo-backup": playBackup(); break;
    case "demo-sched": playSchedule(); break;
    case "demo-stop": demoRun++; S.demo = false; hideDemo(); document.querySelectorAll(".tag-pop").forEach((e) => e.remove()); S.speed = 1; break;
  }
  render();
}
// ---------- 多机互为备用演示：A、B 运行、C 备用 → A 故障 → FD02G 上报云端 → 云端下发开 C → 预警消息弹出 ----------
const capEl = document.createElement("div");
capEl.className = "demo-cap";
capEl.hidden = true;
document.body.append(capEl);
const msgEl = document.createElement("div");
msgEl.className = "demo-msg";
msgEl.hidden = true;
document.body.append(msgEl);
const say = (n, text) => { capEl.hidden = false; capEl.innerHTML = `<b>${n}</b>${text}`; };
let demoRun = 0;
async function playBackup() {
  const run = ++demoRun, alive = () => run === demoRun;
  if (S.strategy !== 1) setStrategy(1);
  hideDemo();
  S.demo = true; renderBottom();
  S.speed = 1;
  msgEl.hidden = true;
  const [A, B, C] = MRU;
  for (const u of MRU) { u.fault = null; dropToastsOf(u.i); }
  A.on = true; B.on = true; C.on = false;
  S.rot = ["A", "B", "C"];
  S.boost = false;
  S.sel = A.i; S.floor = 0; S.ctlView = "unit";
  render();
  // 镜头：三台内机近景、单只 FD02G 特写、机房 + 云的全景
  const trio = () => fly(new THREE.Vector3(ROOMS[0], 2.05, -D / 2 + 0.3), new THREE.Vector3(ROOMS[0] + 0.6, 2.75, 1.6));
  const close = (u) => fly(u.fdAt.clone().add(new THREE.Vector3(-0.2, 0.25, 0)), u.fdAt.clone().add(new THREE.Vector3(0.45, 0.45, 1.6)));
  const wide = () => fly(new THREE.Vector3(-8.8, 5.6, -1.5), new THREE.Vector3(1.5, 5.6, 22));
  trio();
  say("①", "弱电机房三台分体机：A、B 正常运行，C 为备用机（灰色，未开启）");
  await wait(1200); if (!alive()) return;
  highlight(U3[A.i].g, "#22c06b", 2.2);
  highlight(U3[B.i].g, "#22c06b", 2.2);
  await wait(2400); if (!alive()) return;
  A.fault = { code: "F1", info: "开机无电流（压缩机未启动）", seen: false };
  render();
  highlight(U3[A.i].g, "#ff4d4f", 2.6);
  say("②", "运行中机房 A 突然故障：压缩机停转，不再制冷");
  await wait(2800); if (!alive()) return;
  close(A);
  say("③", "A 的 FD02G 检测到「开着却没电流」，判定故障");
  await wait(1100); if (!alive()) return;
  highlight(A.fdG, "#00e5ff", 3.2);
  ripple(A.fdAt, "#ff4d4f", 0.12);
  await wait(2200); if (!alive()) return;
  wide();
  say("③", "FD02G 经 4G 把故障上报到飞奕云平台");
  await wait(700); if (!alive()) return;
  await packet(A.fdAt, CLOUD_AT, "#ff4d4f", 2.2, 2.5); if (!alive()) return;
  cloudMat.emissiveIntensity = 1.2;
  ripple(CLOUD_AT, "#00e5ff", 1.2);
  log("FD02G 上报：机房 A 故障 F1 开机无电流", "alarm");
  pushFault("机房 A 开机无电流（压缩机未启动）", "F1");
  say("④", "云端收到故障：A 停用，下发指令启动备用机 C");
  await wait(1200); if (!alive()) return;
  await packet(CLOUD_AT, C.fdAt, "#00e5ff", 2.2, 1.0); if (!alive()) return;
  close(C);
  say("⑤", "C 的 FD02G 收到指令，用红外打开 C");
  await wait(1000); if (!alive()) return;
  highlight(C.fdG, "#00e5ff", 3);
  ripple(C.fdAt, "#22c06b", 0.12);
  A.on = false;
  C.on = true;
  ir(C);
  S.rot = ["B", "C", "A"];
  log("云端 → FD02G 红外：备用机 C 开机制冷 24 ℃", "ok");
  render();
  await wait(2000); if (!alive()) return;
  trio();
  await wait(900); if (!alive()) return;
  highlight(U3[C.i].g, "#22c06b", 2.6);
  say("⑤", "备用机 C 投入运行，机房恢复 2 台制冷");
  await wait(2400); if (!alive()) return;
  // 预警消息：从右侧滑入，停在画面中心偏右
  // 手机锁屏上弹出推送通知
  msgEl.innerHTML = `<div class="dm-phone"><div class="dm-notch"></div><div class="dm-time">${hhmm(S.clock)}</div><div class="dm-date">${dayAt(S.day).getMonth() + 1}月${dayAt(S.day).getDate()}日 星期${"日一二三四五六"[wd()]}</div>
    <div class="dm-note"><div class="dm-h"><i>飞</i><span>飞奕云</span><small>现在</small></div><b>⚠ 弱电机房 · 机房 A 故障</b><p>F1 开机无电流（压缩机未启动），FD02G 已检测上报。已自动启用备用机 C，请安排维修。</p></div></div>`;
  msgEl.hidden = false;
  msgEl.classList.remove("in");
  requestAnimationFrame(() => requestAnimationFrame(() => msgEl.classList.add("in")));
  say("⑥", "故障预警由云端推送给运维人员");
  await wait(5500); if (!alive()) return;
  say("✓", "切换完成：B、C 运行，A 等待维修；修好后在面板点「已处理」，A 回到备用队列");
  S.demo = false; renderBottom();
  S.nextRot = now() + S.rotH * 60;
  await wait(5000); if (!alive()) return;
  capEl.hidden = true;
  msgEl.hidden = true;
}

// ---------- 日程演示：手机上设「工作日 11:30～13:30 开、休息日关」→ 上传云端 → 下发到 2F 四只 FD02G → 到点红外开关机 ----------
const schedEl = document.createElement("div");
schedEl.className = "demo-sched";
schedEl.hidden = true;
document.body.append(schedEl);
const clockEl = document.createElement("div");
clockEl.className = "demo-clock";
clockEl.hidden = true;
document.body.append(clockEl);
let clockTimer = 0;
function hideDemo() {
  capEl.hidden = msgEl.hidden = schedEl.hidden = clockEl.hidden = true;
  clearInterval(clockTimer);
}
// 屏幕上某点（像素）对应到镜头前 dist 米处的三维点：信号从手机屏幕飞出去用
function screenToWorld(x, y, dist) {
  const v = new THREE.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, 0.5).unproject(camera);
  return camera.position.clone().add(v.sub(camera.position).normalize().multiplyScalar(dist));
}
const NOON = { name: "2F 午间", ids: ["201", "202", "203", "204"], days: "work", on: "11:30", off: "13:30", set: 26, en: true };
async function playSchedule() {
  const run = ++demoRun, alive = () => run === demoRun;
  if (S.strategy !== 0) { setStrategy(0); return; } // setStrategy 会再调一次本函数
  document.querySelectorAll(".tag-pop").forEach((e) => e.remove());
  hideDemo();
  S.demo = true; renderBottom();
  S.speed = 1;
  const list = NOON.ids.map((id) => U[id]);
  for (const u of list) { u.on = false; u.fault = null; }
  S.sel = list[0].i; S.floor = 1; S.ctlView = "unit";
  render();
  const wide = () => fly(new THREE.Vector3(-8.8, 5.6, -1.5), new THREE.Vector3(1.5, 5.6, 22));
  const floor2 = () => fly(new THREE.Vector3(0.5, H + 1.9, -D / 2 + 0.8), new THREE.Vector3(2, H + 3.6, 12));
  floor2();
  // 手机里的日程设置页：每一项先空着，手指点一下再填上
  schedEl.innerHTML = `<div class="dm-phone dm-app"><div class="dm-notch"></div>
    <div class="ap-bar">‹ 日程设置<small>飞奕云</small></div>
    <div class="ap-row" data-v="2F 办公 · 4 台"><span>设备</span><b>请选择</b></div>
    <div class="ap-row ap-week"><span>重复</span><span class="ap-days">${"一二三四五六日".split("").map((d) => `<i>${d}</i>`).join("")}</span></div>
    <div class="ap-row" data-v="11:30"><span>开启</span><b>--:--</b></div>
    <div class="ap-row" data-v="13:30"><span>关闭</span><b>--:--</b></div>
    <div class="ap-row ap-rest"><span>休息日</span><em>自动关闭</em><i class="ap-sw"></i></div>
    <div class="ap-row" data-v="制冷 26 ℃"><span>模式</span><b>--</b></div>
    <button type="button" class="ap-save">保存并下发</button><i class="ap-finger"></i></div>`;
  schedEl.hidden = false;
  schedEl.classList.remove("in");
  requestAnimationFrame(() => requestAnimationFrame(() => schedEl.classList.add("in")));
  const finger = schedEl.querySelector(".ap-finger");
  const tap = async (el, apply) => {
    finger.style.top = `${el.offsetTop + el.offsetHeight / 2 - 13}px`;
    finger.style.left = `${el.offsetLeft + el.offsetWidth - 46}px`;
    finger.style.opacity = 1;
    await wait(520);
    finger.classList.add("press");
    el.classList.add("tap");
    await wait(200);
    finger.classList.remove("press");
    apply();
    await wait(650);
    el.classList.remove("tap");
  };
  const fill = (el) => () => { el.classList.add("set"); el.querySelector("b").textContent = el.dataset.v; };
  const rows = schedEl.querySelectorAll(".ap-row");
  say("①", "运维人员在手机上打开飞奕云，给 2F 办公 4 台分体机设置日程");
  await wait(1600); if (!alive()) return;
  await tap(rows[0], fill(rows[0])); if (!alive()) return;
  say("②", "重复：工作日（周一至周五）");
  await tap(rows[1], () => rows[1].querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k < 5))); if (!alive()) return;
  say("③", "工作日中午 11:30 开启、13:30 关闭");
  await tap(rows[2], fill(rows[2])); if (!alive()) return;
  await tap(rows[3], fill(rows[3])); if (!alive()) return;
  say("④", "休息日：自动关闭，不开机");
  await tap(rows[4], () => rows[4].querySelector(".ap-sw").classList.add("on")); if (!alive()) return;
  await tap(rows[5], fill(rows[5])); if (!alive()) return;
  const save = schedEl.querySelector(".ap-save");
  await tap(save, () => { save.classList.add("done"); save.textContent = "✓ 已保存，正在下发…"; }); if (!alive()) return;
  finger.style.opacity = 0;
  // 上传：信号从手机屏幕飞到云端
  say("⑤", "日程上传到飞奕云平台");
  wide();
  await wait(1000); if (!alive()) return;
  const r = save.getBoundingClientRect();
  await packet(screenToWorld(r.left + r.width / 2, r.top + r.height / 2, 9), CLOUD_AT, "#00e5ff", 2.0, 1.2); if (!alive()) return;
  cloudMat.emissiveIntensity = 1.2;
  ripple(CLOUD_AT, "#00e5ff", 1.2);
  schedEl.classList.remove("in");
  // 日程写进平台：替换原来的 2F 办公全天日程
  const k = S.schedules.findIndex((s) => s.name === "2F 办公" || s.name === NOON.name);
  if (k >= 0) S.schedules[k] = { ...NOON }; else S.schedules.unshift({ ...NOON });
  log(`手机设置日程「${NOON.name}」：工作日 11:30 开 / 13:30 关，休息日关闭`, "ok");
  render();
  say("⑥", "云端保存日程，到点自动下发指令给 FD02G");
  await wait(600); if (!alive()) return;
  schedEl.hidden = true;
  await wait(1800); if (!alive()) return;
  floor2();
  // 到点执行：时钟快进到触发前 2 分钟，再一分钟一分钟走到点；到点由云端下发指令给 FD02G，FD02G 红外开关空调
  clockEl.hidden = false;
  const showClock = () => {
    const d = dayAt(S.day), wk = workday(wd());
    clockEl.innerHTML = `<span class="dc-d">${d.getMonth() + 1}月${d.getDate()}日 周${"日一二三四五六"[wd()]}</span><b>${hhmm(S.clock)}</b><small class="${wk ? "" : "rest"}">${wk ? "工作日" : "休息日"}</small>${clockEl.dataset.note ? `<em>${clockEl.dataset.note}</em>` : ""}`;
  };
  clockTimer = setInterval(showClock, 100);
  const ff = async (day, min, ms = 1800) => {
    const t0 = now(), t1 = day * 1440 + min, st = performance.now();
    S.speed = 0;
    clockEl.classList.add("ff");
    clockEl.dataset.note = "⏩ 快进";
    for (;;) {
      const k = Math.min(1, (performance.now() - st) / ms), t = t0 + (t1 - t0) * (1 - (1 - k) ** 3);
      S.day = Math.floor(t / 1440);
      S.clock = t % 1440;
      if (k >= 1) break;
      await wait(30);
    }
    clockEl.classList.remove("ff");
    clockEl.dataset.note = "";
    S.speed = 1;
  };
  const until = async (min) => { while (S.clock < min && alive()) await wait(50); };
  const pops = [];
  const pop = (u, text, cls) => pops.push(tag(U3[u.i].g, `<span>${text}</span>`, [0, 0.7, 0.25], `tag-pop ${cls}`));
  const clearPops = () => pops.splice(0).forEach((t) => t.removeFromParent());
  const trigger = async (on) => {
    clockEl.classList.add("hit");
    clockEl.dataset.note = on ? "⏰ 日程触发：开机" : "⏰ 日程触发：关机";
    say(on ? "⑦" : "⑧", on ? "工作日 11:30 到点：云端下发开机指令到 4 只 FD02G" : "13:30 到点：云端下发关机指令到 4 只 FD02G");
    await Promise.all(list.map((u, i) => wait(i * 150).then(() => packet(CLOUD_AT, u.fdAt, on ? "#00e5ff" : "#9ab4ff", 1.8, 0.8)))); if (!alive()) return;
    say(on ? "⑦" : "⑧", on ? "FD02G 收到指令，发红外：4 台空调开机制冷 26 ℃" : "FD02G 收到指令，发红外：4 台空调关机");
    for (const [i, u] of list.entries()) {
      await wait(220); if (!alive()) return;
      highlight(u.fdG, "#00e5ff", 1.6);
      u.on = on;
      if (on) { u.set = NOON.set; u.mode = "cool"; }
      ir(u);
      highlight(U3[u.i].g, on ? "#22c06b" : "#9aa6b2", 2.4);
      pop(u, on ? "● 已开机" : "○ 已关机", on ? "on" : "off");
    }
    log(`日程「${NOON.name}」：云端 → FD02G 红外，4 台${on ? "开机 26 ℃" : "关机"}`, on ? "ok" : "info");
    render();
    await wait(3200);
    clearPops();
    clockEl.classList.remove("hit");
    clockEl.dataset.note = "";
  };
  await ff(S.clock < 11 * 60 + 28 ? S.day : S.day + 1, 11 * 60 + 28); if (!alive()) return;
  while (!workday(wd())) S.day++;
  say("⑦", "快进到工作日中午……");
  await until(11 * 60 + 30); if (!alive()) return;
  await trigger(true); if (!alive()) return;
  await ff(S.day, 13 * 60 + 28, 1600); if (!alive()) return;
  say("⑧", "运行两小时，到午休结束……");
  await until(13 * 60 + 30); if (!alive()) return;
  await trigger(false); if (!alive()) return;
  let sat = S.day;
  while (dayAt(sat).getDay() !== 6) sat++;
  await ff(sat, 11 * 60 + 28, 2200); if (!alive()) return;
  say("⑨", "周六休息日……");
  await until(11 * 60 + 30); if (!alive()) return;
  clockEl.dataset.note = "休息日 · 不执行";
  say("⑨", "周六 11:30：休息日规则生效，云端不下发，空调保持关闭");
  list.forEach((u) => { highlight(u.fdG, "#9aa6b2", 1.8); pop(u, "休息日 · 保持关闭", "rest"); });
  await wait(3800); if (!alive()) return;
  clearPops();
  say("✓", "日程生效：工作日午间自动开、休息日自动关，全程不用人到现场");
  S.demo = false; renderBottom();
  await wait(5000); if (!alive()) return;
  hideDemo();
}
// 跳到下一个工作日（或今天）的某个时刻，看日程执行
function jumpTo(t) {
  if (toMin(t) <= S.clock) S.day++;
  while (!workday(wd())) S.day++;
  S.clock = toMin(t);
  log(`时间跳到 ${when(now())}`);
}
function setStrategy(i) {
  if (S.strategy === i) return;
  S.strategy = i;
  if (i === 1) { S.nextRot = now() + S.rotH * 60; fq12(); log("方案 02：机房 A/B/C 2 用 1 备", "ok"); }
  else { demoRun++; S.demo = false; hideDemo(); S.cloud = true; S.boost = false; log("方案 01：机房空调交还云端手动控制"); }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b) { e.stopPropagation(); act(b.dataset.act, b.dataset); }
});
const slider = $("[data-outdoor]");
slider.value = S.outdoorT;
slider.addEventListener("input", () => { S.outdoorT = +slider.value; render(); });
addEventListener("keydown", (e) => { if (/^[12]$/.test(e.key) && document.activeElement?.tagName !== "INPUT") act("strategy", { v: +e.key - 1 }); });

// ---------- 底部方案栏：方案名、卖给谁、产品读矩阵 data/scenarios.json ----------
const MATRIX = SCENARIOS.find((s) => s.name === "分体机控制").solutions;
const BUYER = { A: "工程总包", B: "节能分包", C: "渠道商", D: "机电厂家", E: "售后服务", F: "终端客户" };
const STRATEGIES = [
  { rule: "FD02G 用红外接管分体机遥控器，4G 直接上云，不改空调线路、不用布线；云端单台或全楼远程开关、调温、改模式，按日程自动开关机，同时看到每台的室温和用电",
    acts: [["sched-on", "跳到 08:29 看上班开机"], ["sched-off", "跳到 17:59 看下班关机"], ["fault-random", "随机一台故障"]] },
  { rule: "机房三台分体机由 FQ12 经 RTU 接三只 FD02G 本地控制：2 用 1 备、定时轮换；主机故障自动启动备机，超温备机加开；断网照常在现场运行",
    acts: [["mrfault-main", "模拟主用机故障"], ["rotate", "立即轮换"], ["cloud", "模拟断网"]] },
];
const ACT_ON = { cloud: () => !S.cloud };
function renderBottom() {
  const s = STRATEGIES[S.strategy], m = MATRIX[S.strategy];
  $("[data-modes]").innerHTML = MATRIX.map((x, i) => `<button class="mode" data-act="strategy" data-v="${i}" aria-selected="${i === S.strategy}"><span>0${i + 1}</span>${x.name}<span class="mode-targets">${x.targets.map((t) => `<span class="mode-target">${BUYER[t]}</span>`).join("")}</span></button>`).join("")
    + (S.demo ? `<button class="play play-stop" data-act="demo-stop">■ 停止演示</button>` : `<button class="play" data-act="${S.strategy ? "demo-backup" : "demo-sched"}">▶ 播放${S.strategy ? "备用切换" : "日程"}动画</button>`);
  $("[data-inputs]").innerHTML = `<span class="rule">${s.rule}</span>${s.acts.map(([a, n]) => `<button class="act" data-act="${a}" ${ACT_ON[a] ? pressed(ACT_ON[a]()) : ""}>${a === "cloud" && !S.cloud ? "恢复联网" : n}</button>`).join("")}`;
  $("[data-kit]").innerHTML = m.products.map((p) => (p === "FD01G" ? "FD02G" : p)).map((id) => `<button type="button" class="pcard" data-act="focus" data-v="${id}" title="${id}"><img src="../../thumbs/${id}.png" alt=""><span>${id}</span><a href="../../products/?id=${id}" aria-label="${id} 产品详情">↗</a></button>`).join("")
    + `<span>${S.strategy ? "FD02G 分体空调智能控制器 + FQ12 小型边缘终端（本地逻辑、断网自治）" : "FD02G 分体空调智能控制器 · 套插式，插在插座上、空调插头插在它上面 · 红外接管 · 4G 上云 · 测温测电"}</span>`;
  $("[data-legend]").innerHTML = [["#ef8a26", "冷媒气管"], ["#2f7fe0", "冷媒液管"], ["#ff3b30", "红外指令"], ...(S.strategy ? [["#1f1f23", "RTU 总线"]] : []), [AIR.cool, "制冷送风"], [AIR.heat, "制热送风"]]
    .map(([c, n]) => `<i class="sw" style="background:${c}"></i>${n}`).join("");
}
// 面板默认全部收起：左看板、右控制面板、底部方案栏，各自用按钮展开
const SIDE_NAME = { dash: "数据看板", vp: "控制面板" };
function setSide(key, isOpen) {
  document.body.classList.toggle(`${key}-open`, isOpen);
  const b = $(`[data-side="${key}"]`);
  b.setAttribute("aria-expanded", String(isOpen));
  b.querySelector("span").textContent = `${isOpen ? "收起" : "展开"}${SIDE_NAME[key]}`;
  resize();
}
for (const key of ["dash", "vp"]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `side-tab side-${key}`;
  b.dataset.side = key;
  b.innerHTML = `<i aria-hidden="true">${key === "dash" ? "‹" : "›"}</i><span></span>`;
  b.addEventListener("click", () => setSide(key, !document.body.classList.contains(`${key}-open`)));
  document.body.append(b);
  setSide(key, false);
}
function setPanel(isOpen) {
  const p = $("[data-panel]"), b = $("[data-fold]");
  p.toggleAttribute("data-folded", !isOpen);
  document.body.classList.toggle("panel-open", isOpen);
  b.textContent = isOpen ? "收起" : "展开";
  b.setAttribute("aria-expanded", String(isOpen));
  resize();
}
$("[data-fold]").addEventListener("click", () => setPanel($("[data-panel]").hasAttribute("data-folded")));
setPanel(false);

// ---------- 左侧数据看板（白色大屏风格，图表画法同 11 号） ----------
const C = { blue: "#2a78d6", orange: "#eb6834", aqua: "#1baf7a", yellow: "#eda100", track: "#e6ebf2", grid: "#e1e0d9", axis: "#c3c2b7", crit: "#d03b3b" };
const MODE_C = { cool: C.blue, heat: C.orange, dry: C.aqua, fan: C.yellow };
const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
const f1 = (v) => (v == null ? "—" : v.toFixed(1));
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
function arcD(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function gauge(v, label, color) {
  const a0 = Math.PI * 0.75, sw = Math.PI * 1.5, fr = v == null ? 0 : clamp((v - 16) / 16, 0.002, 1);
  return `<svg class="gauge" viewBox="0 0 120 112" role="img" aria-label="${label} ${f1(v)} ℃">
    <path d="${arcD(60, 58, 46, a0, a0 + sw)}" stroke="${C.track}" stroke-width="9" fill="none" stroke-linecap="round"/>
    ${v == null ? "" : `<path d="${arcD(60, 58, 46, a0, a0 + sw * fr)}" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"/>`}
    <text x="60" y="62" text-anchor="middle" class="g-v">${f1(v)}<tspan class="g-u" dx="2">℃</tspan></text>
    <text x="60" y="82" text-anchor="middle" class="g-l">${label}</text>
    <text x="24" y="108" text-anchor="middle" class="g-t">16</text><text x="96" y="108" text-anchor="middle" class="g-t">32</text></svg>`;
}
function donut(parts, total) {
  const r = 40, c = 2 * Math.PI * r, n = parts.reduce((a, p) => a + p.n, 0);
  let o = 0;
  const segs = parts.filter((p) => p.n).map((p) => {
    const len = (c * p.n) / total;
    const s = `<circle cx="55" cy="55" r="${r}" fill="none" stroke="${p.c}" stroke-width="12" stroke-dasharray="${Math.max(0.5, len - 2).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-o).toFixed(2)}" transform="rotate(-90 55 55)" data-tip="${p.name}：${p.n} 台"/>`;
    o += len;
    return s;
  }).join("");
  return `<svg class="donut" viewBox="0 0 110 110" role="img" aria-label="运行 ${n} / ${total} 台">
    <circle cx="55" cy="55" r="${r}" fill="none" stroke="${C.track}" stroke-width="12"/>${segs}
    <text x="55" y="56" text-anchor="middle" class="d-v">${n}</text><text x="55" y="73" text-anchor="middle" class="d-l">运行 / ${total}</text></svg>`;
}
const ICON = {
  all: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  off: '<path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  warn: '<path d="M12 3 2 20h20zM11 9h2v6h-2zm0 7.5h2v2h-2z"/>',
  fault: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 5h2v7h-2zm0 9h2v2h-2z"/>',
};
const tile = (key, label, v, cls) => `<div class="tl ${cls}"><i><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[key]}</svg></i><span>${label}</span><b>${v}</b></div>`;
function spark(vals) {
  if (vals.length < 2) return "";
  const w = 120, h = 34, mx = Math.max(1, ...vals) * 1.15;
  const d = vals.map((v, i) => `${i ? "L" : "M"}${((i / (vals.length - 1)) * w).toFixed(1)} ${(h - (v / mx) * h).toFixed(1)}`).join("");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${w} ${h}L0 ${h}Z" fill="${C.blue}" opacity=".12"/><path d="${d}" fill="none" stroke="${C.blue}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function bars(days) {
  const w = 300, h = 128, l = 34, r = 6, t = 10, b = 20, mx = Math.ceil(Math.max(...days.map((d) => d.kwh)) / 50) * 50 || 50;
  const iw = (w - l - r) / days.length, bw = Math.min(22, iw * 0.55), y = (v) => t + (h - t - b) * (1 - v / mx), base = h - b;
  const grid = [0, mx / 2, mx].map((v) => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? C.grid : C.axis}" stroke-width="1"/><text x="${l - 6}" y="${y(v) + 3.5}" text-anchor="end" class="ax">${v}</text>`).join("");
  const rects = days.map((d, i) => {
    const x = l + iw * i + (iw - bw) / 2, yt = y(d.kwh), rr = Math.min(4, base - yt), lab = d.today ? "今天" : md(d.d);
    return `<path d="M${x} ${base}V${yt + rr}Q${x} ${yt} ${x + rr} ${yt}H${x + bw - rr}Q${x + bw} ${yt} ${x + bw} ${yt + rr}V${base}Z" fill="${C.blue}" opacity="${d.today ? 1 : 0.78}"/>
      <rect x="${l + iw * i}" y="${t}" width="${iw}" height="${base - t}" fill="transparent" data-tip="${lab}：${d.kwh.toFixed(1)} kWh"/>
      <text x="${x + bw / 2}" y="${h - 5}" text-anchor="middle" class="ax">${lab}</text>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="近 7 天空调用电">${grid}${rects}</svg>`;
}
const LN = { W: 300, H: 150, l: 30, r: 40, t: 10, b: 20, lo: 18, hi: 34 };
const lnX = (i) => LN.l + ((LN.W - LN.l - LN.r) * i) / 143;
const lnY = (v) => LN.t + (LN.H - LN.t - LN.b) * (1 - (clamp(v, LN.lo, LN.hi) - LN.lo) / (LN.hi - LN.lo));
const SERIES = [["mr", "机房温度", C.orange], ["room", "其他房间平均", C.blue]];
function lineChart(hist, hk) {
  const { W: w, H: h, l, r, t, b } = LN;
  const lastOf = (key) => { for (let i = hist.length - 1; i >= 0; i--) if (hist[i]?.[key] != null) return hist[i][key]; return null; };
  const hiKey = (lastOf("mr") ?? -1) > (lastOf("room") ?? -1) ? "mr" : "room";
  const grid = [18, 22, 26, 30, 34].map((v) => `<line x1="${l}" x2="${w - r}" y1="${lnY(v)}" y2="${lnY(v)}" stroke="${v === 18 ? C.axis : C.grid}"/><text x="${l - 6}" y="${lnY(v) + 3.5}" text-anchor="end" class="ax">${v}</text>`).join("")
    + `<line x1="${l}" x2="${w - r}" y1="${lnY(27)}" y2="${lnY(27)}" stroke="${C.crit}" stroke-dasharray="3 3" opacity=".6"/><text x="${w - r + 4}" y="${lnY(27) + 3.5}" class="ax">27</text>`
    + [0, 6, 12, 18, 24].map((hh) => `<text x="${lnX(Math.min(143, hh * 6))}" y="${h - 5}" text-anchor="middle" class="ax">${String(hh).padStart(2, "0")}:00</text>`).join("");
  const paths = SERIES.map(([key, , c]) => {
    let d = "", pen = false, last = null;
    hist.forEach((p, i) => {
      const v = p?.[key];
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${lnX(i).toFixed(1)} ${lnY(v).toFixed(1)}`;
      pen = true; last = [i, v];
    });
    const end = last ? `<circle cx="${lnX(last[0])}" cy="${lnY(last[1])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${lnX(last[0]) + 7}" y="${lnY(last[1]) + (key === hiKey ? -6 : 13)}" class="dl">${f1(last[1])}</text>` : "";
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>${end}`;
  }).join("");
  const hp = hk != null && hist[hk];
  const cross = hp ? `<line x1="${lnX(hk)}" x2="${lnX(hk)}" y1="${t}" y2="${h - b}" stroke="${C.axis}"/>` + SERIES.map(([key, , c]) => (hp[key] == null ? "" : `<circle cx="${lnX(hk)}" cy="${lnY(hp[key])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>`)).join("") : "";
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="今天机房温度与其他房间平均室温">${grid}${paths}${cross}<rect x="${l}" y="${t}" width="${w - l - r}" height="${h - t - b}" fill="transparent" data-line/></svg>`;
}
// 各区域今日用电：横向条形，数值标在条尾
const AREAS = [["弱电机房", (u) => isMr(u)], ["值班室", (u) => u.room.kind === "duty"], ["便利店", (u) => u.room.kind === "store"], ["2F 办公", (u) => u.f === 1]];
function areaBars() {
  const w = 300, rowH = 26, l = 92, r = 64;
  const vals = AREAS.map(([name, fn]) => ({ name, kwh: S.units.filter(fn).reduce((a, u) => a + u.kwh, 0), kw: S.units.filter(fn).reduce((a, u) => a + u.kw, 0) }));
  const mx = Math.max(...vals.map((v) => v.kwh)) || 1;
  const rows = vals.map((v, i) => {
    const y = i * rowH + 4, bw = Math.max(3, ((w - l - r) * v.kwh) / mx);
    return `<text x="${l - 8}" y="${y + 13}" text-anchor="end" class="ax ax-l">${v.name}</text>
      <path d="M${l} ${y + 4}H${l + bw - 4}Q${l + bw} ${y + 4} ${l + bw} ${y + 8}V${y + 14}Q${l + bw} ${y + 18} ${l + bw - 4} ${y + 18}H${l}Z" fill="${C.blue}"/>
      <text x="${l + bw + 6}" y="${y + 15}" class="dl">${v.kwh.toFixed(1)}</text>
      <rect x="0" y="${y}" width="${w}" height="${rowH}" fill="transparent" data-tip="${v.name}：今日 ${v.kwh.toFixed(1)} kWh · 实时 ${v.kw.toFixed(2)} kW（FD02G 计量）"/>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${w} ${vals.length * rowH + 6}" role="img" aria-label="各区域今日空调用电">${rows}</svg>`;
}
const dashEl = $("[data-dash]"), tipEl = $("[data-tipbox]");
let hoverK = null;
function renderDash() {
  const on = S.units.filter((u) => u.on && !u.fault), run = S.units.filter((u) => u.st === "run");
  const avgSet = on.length ? on.reduce((a, u) => a + u.set, 0) / on.length : null;
  const avgRoom = others().reduce((a, r) => a + r.T, 0) / others().length;
  const kw = S.units.reduce((a, u) => a + u.kw, 0);
  const e = S.energy, today = dayAt(S.day);
  const month = e.days.filter((d) => d.d.getMonth() === today.getMonth()).reduce((a, d) => a + d.kwh, 0) + e.today;
  const parts = Object.entries(MODES).map(([m, name]) => ({ name, c: MODE_C[m], n: run.filter((u) => u.mode === m).length }));
  const standby = S.strategy === 1 ? MRU.filter((u) => !u.on && !u.fault).length : 0;
  const cnt = (st) => S.units.filter((u) => u.st === st).length;
  dashEl.innerHTML = `
  <section class="dc"><h3>温度概览</h3><div class="gauges">${gauge(avgSet, "平均设定温度", C.aqua)}${gauge(avgRoom, "平均室内温度", C.blue)}</div></section>
  <section class="dc"><h3>空调状态总览<small>${S.units.length} 台分体机 · FD02G 4G 直连</small></h3>
    <div class="st-wrap">${donut(parts, S.units.length)}<ul class="lg">${parts.map((p) => `<li><i style="background:${p.c}"></i>${p.name}<b>${p.n}</b></li>`).join("")}</ul></div>
    <div class="tiles">${tile("all", "总数", S.units.length, "t-all")}${tile("off", "关机", cnt("off") - standby, "t-off")}${tile("warn", "备用", standby, standby ? "t-warn" : "t-off")}${tile("fault", "故障", cnt("fault"), cnt("fault") ? "t-crit" : "t-off")}</div></section>
  <section class="dc"><h3>能耗<small>FD02G 逐台计量</small></h3>
    <div class="kpis"><div><span>今日累计能耗</span><b>${e.today.toFixed(0)}<small>kWh</small></b></div><div><span>本月累计能耗</span><b>${month.toFixed(0)}<small>kWh</small></b></div></div>
    <div class="kpi-rt"><div><span>空调实时负荷</span><b>${kw.toFixed(1)}<small>kW</small></b></div>${spark(e.kwHist)}</div></section>
  <section class="dc"><h3>各区域用电<small>今日 · kWh</small></h3>${areaBars()}</section>
  <section class="dc"><h3>机房温度<small>今天 · ℃ · 虚线为 27 ℃ 加开线</small></h3><ul class="lg lg-row">${SERIES.map(([, n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join("")}</ul>${lineChart(S.hist, hoverK)}</section>
  <section class="dc"><h3>能耗趋势<small>近 7 天 · kWh</small></h3>${bars([...e.days, { d: today, kwh: e.today, today: true }])}</section>
  <section class="dc"><h3>最近故障</h3><table class="ft"><thead><tr><th>故障信息</th><th>故障码</th><th>发生时间</th></tr></thead><tbody>${S.faults.map((x) => `<tr><td>${x.info}</td><td><span class="fcode">${x.code}</span></td><td>${hhmm(x.t)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">暂无故障</td></tr>`}</tbody></table></section>`;
}
dashEl.addEventListener("mousemove", (ev) => {
  const t = ev.target;
  let text = t.dataset?.tip;
  if (t.hasAttribute?.("data-line")) {
    const svg = t.ownerSVGElement, rc = svg.getBoundingClientRect();
    const vx = ((ev.clientX - rc.left) / rc.width) * LN.W;
    const i = clamp(Math.round(((vx - LN.l) / (LN.W - LN.l - LN.r)) * 143), 0, 143);
    const p = S.hist[i];
    if (i !== hoverK) { hoverK = i; renderDash(); }
    text = p ? `${hhmm(i * 10)}　机房 ${f1(p.mr)} ℃　其他房间 ${f1(p.room)} ℃` : `${hhmm(i * 10)}　暂无数据`;
  } else if (hoverK != null) { hoverK = null; renderDash(); }
  if (!text) { tipEl.hidden = true; return; }
  tipEl.textContent = text;
  tipEl.hidden = false;
  tipEl.style.left = `${ev.clientX + 14}px`;
  tipEl.style.top = `${ev.clientY + 14}px`;
});
dashEl.addEventListener("mouseleave", () => { tipEl.hidden = true; if (hoverK != null) { hoverK = null; renderDash(); } });

// ---------- 启动 ----------
// 初始：机房 A/B 运行、C 关着；值班室开着；便利店一早就开门了
Object.assign(U["104"], { on: true, set: 26 });
Object.assign(U["105"], { on: true, set: 25 });
// 开场时已经到了开机点、还没到关机点的日程（如 07:00 开门的便利店），按已执行处理
for (const s of S.schedules) if (s.en && dayOk(s.days, wd()) && toMin(s.on) <= S.clock && S.clock < toMin(s.off)) s.ids.forEach((id) => Object.assign(U[id], { on: true, set: s.set }));
let started = false;
const urlMode = Number(new URLSearchParams(location.search).get("mode"));
if (urlMode === 2) setStrategy(1);
applyWeather();
log(`系统上线：${S.units.length} 只 FD02G 经 4G 接入云平台`, "ok");
render();
renderDash();
// 演示：开场 12 秒后机房 A（主用）报开机无电流——方案 01 只能告警，机房会慢慢升温；方案 02 由 FQ12 立刻启动备机
started = true;
window.__scene = { THREE, scene, camera, controls, S, act };

const clock = new THREE.Clock();
let acc = 0, lastDash = performance.now();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  step(dt);
  frame(dt);
  if (performance.now() - lastDash > 1000) {
    lastDash = performance.now();
    S.energy.kwHist.push(S.units.reduce((a, u) => a + u.kw, 0));
    if (S.energy.kwHist.length > 60) S.energy.kwHist.shift();
    renderDash();
  }
  if ((acc += dt) > 0.25) {
    acc = 0;
    live();
    // 状态变化（日程执行、故障、轮换）时重画面板；正在改日程时间时先不重画，免得打断输入
    const sig = S.units.map((u) => `${u.st}${u.on}${u.set}${u.mode}`).join() + S.boost;
    if (sig !== render.sig && !document.activeElement?.matches?.("input[type=time],input[type=number]")) { render.sig = sig; render(); }
  }
  controls.update();
  updateLod();
  renderer.render(scene, camera);
  css.render(scene, camera);
});
