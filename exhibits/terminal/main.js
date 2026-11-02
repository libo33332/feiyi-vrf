// 场景 05：末端控制。1F 大堂由组合式空调箱（组空）送风；2F、3F 各一间客房，吊顶卧式风机盘管 + F18G 温控器 + 门卡取电。
// 八种方案分两类：组空的三种启停 / 闭环方式，以及客房风盘的定时、门卡、计费和脏堵检测。
// 教学示意参数：大堂 CO2 室外基准 420 ppm，每人约增加 4 ppm（按新风量折算）；回风温度设定 26 ℃。
// 风盘制冷 2.2 kW；时间型 1.2 元 / 小时；能量型 0.6 元 / kWh（冷量）；设定温度每低 1 ℃，冷量约多 10%。
// 滤网脏堵时风量下降，出风温度升高：风量 = 1 − 0.5 × 脏堵度，出风温度 = 14 ℃ + 6 ℃ × (1 − 风量)/0.5。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, ahu, duct, ceilingFcu, guestRoom, ductSensor, pipe, tee, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "组空通过回风温度 / CO2 浓度等传感器控制启停", targets: ["B"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"], rule: "回风温度高于 26 ℃ 或 CO2 超过 800 ppm 才开组空，人少、温度达标就停" },
  { id: 2, name: "组空简单通过温度干接点输出启停", targets: ["F"], products: ["F18G", "FQ22", "FQ23"], rule: "大堂墙上的 F18G 按温度输出一路干接点，直接控制组空启停；只看温度，不看人多人少" },
  { id: 3, name: "组空本地闭环控制 + 云端", targets: ["B","D"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "FQ12", "温度传感器", "压力传感器"], rule: "FQ12 在现场按送风静压调风机转速、按送风温度调水阀；云端只下发设定值，断网照常运行" },
  { id: 4, name: "4G 空开 + 电量计量 + 云端定时", targets: ["B","F"], products: ["4G开关"], rule: "客房风盘的电源接 4G 空开：云端按时间表 8:00～23:00 送电，其余时间断电，同时计量用电" },
  { id: 5, name: "门卡控制功能（干接点输入）", targets: ["B","C","F"], products: ["F18G", "FQ22", "FQ23"], rule: "门口取电开关接 F18G 的干接点输入：拔卡 30 秒后风盘关闭，插卡恢复到上次设定" },
  { id: 6, name: "计费功能（时间型）", targets: ["B","C"], products: ["F18G", "E90A"], rule: "按风盘运行时间计费，1.2 元 / 小时；设定温度高低不影响费用" },
  { id: 7, name: "计费功能（能量型）", targets: ["B","C"], products: ["F18G", "E90A", "FQ31", "FQ32", "热量表"], rule: "每间客房回水支管上的热量表计冷量，0.6 元 / kWh；温度设得低、用冷多，费用就高" },
  { id: 8, name: "风盘脏堵检测", targets: ["B","F"], products: ["F18G", "蓝牙温度计"], rule: "蓝牙温度计贴在风口测出风温度；风盘开着、出风温度却超过 17 ℃，就提示清洗滤网" },
];
const fmt = (v, d = 1) => v.toFixed(d);
const SETS = [24, 27]; // 两间客房的设定温度

function solve(st) {
  const r = { stats: [], screens: {} };
  // 组空（方案 1～3）
  const co2 = 420 + st.people * 4;
  const tRet = 25 + st.people * 0.012;
  let ahuOn = true, fan = 1;
  if (st.mode === 1) ahuOn = co2 > 800 || tRet > 26;
  if (st.mode === 2) ahuOn = tRet > 26;
  if (st.mode === 3) fan = clamp(0.35 + st.people / 250, 0.35, 1);
  if (st.mode > 3) ahuOn = true;
  r.ahuOn = ahuOn;
  r.fan = ahuOn ? fan : 0;
  r.co2 = ahuOn ? Math.min(co2, 780) : co2;
  // 客房（方案 4～8）
  const open = st.mode === 4 ? st.hour >= 8 && st.hour < 23 : true;
  r.rooms = SETS.map((_, i) => (st.mode === 5 ? st.cards[i] : open));
  const air = 1 - 0.5 * (st.filter / 100);
  r.outlet = 14 + (6 * (1 - air)) / 0.5;
  r.dirty = st.mode === 8 && r.outlet > 17;
  const hours = SETS.map((_, i) => (st.cards[i] ? 11 : 4) * 30);
  const kwh = SETS.map((set, i) => hours[i] * 2.2 * (1 + 0.1 * (26 - set)));
  r.timeCost = hours.map((h) => h * 1.2);
  r.energyCost = kwh.map((k) => k * 0.6);
  r.hours = hours;
  r.kwh = kwh;
  r.fcuKw = r.rooms.map((on) => (on ? 0.08 : 0));
  const head = st.mode <= 3
    ? [["CO2", `${fmt(r.co2, 0)} ppm`], ["回风温度", `${fmt(tRet)} ℃`], ["组空", ahuOn ? `运行 · 风机 ${fmt(r.fan * 100, 0)}%` : "停机"]]
    : st.mode === 4
      ? [["时间", `${st.hour}:00`], ["客房风盘电源", open ? "4G 空开合闸" : "4G 空开分闸"], ["本月用电（计量）", `${fmt(hours[0] * 0.08, 0)} kWh / 间`]]
      : st.mode === 5
        ? SETS.map((_, i) => [`${i + 2}F 客房`, st.cards[i] ? "插卡 · 风盘运行" : "拔卡 · 风盘已关"])
        : st.mode === 6
          ? SETS.map((s, i) => [`${i + 2}F（设定 ${s} ℃）`, `${hours[i]} h · ¥${fmt(r.timeCost[i], 0)}`])
          : st.mode === 7
            ? SETS.map((s, i) => [`${i + 2}F（设定 ${s} ℃）`, `${fmt(kwh[i], 0)} kWh · ¥${fmt(r.energyCost[i], 0)}`])
            : [["滤网脏堵", `${st.filter}%`], ["风量", `${fmt(air * 100, 0)}%`], ["出风温度", `${fmt(r.outlet)} ℃`], ["提示", r.dirty ? "出风偏热，请清洗滤网" : "正常"]];
  r.stats = head;
  r.screens = {
    co2: `CO2 ${fmt(r.co2, 0)} ppm · ${fmt(tRet)} ℃`,
    ahu: ahuOn ? `运行 ${fmt(r.fan * 100, 0)}%` : "停机",
    f18lobby: `${fmt(tRet)} ℃ · ${tRet > 26 ? "输出：开" : "输出：关"}`,
    sw: open ? "合闸" : "分闸",
    out: `${fmt(r.outlet)} ℃`,
    e90: `${hours[0]} h · ${hours[1]} h`,
    fq12: st.cloud ? "本地闭环 · 已联网" : "本地闭环 · 断网自治",
    ...Object.fromEntries(SETS.map((s, i) => [`r${i}`, r.rooms[i] ? `${s} ℃` : "关"])),
    ...Object.fromEntries(SETS.map((_, i) => [`hm${i}`, `${fmt(kwh[i], 0)} kWh`])),
    ...Object.fromEntries(SETS.map((_, i) => [`e9${i}`, `${hours[i]} h`])),
    ...Object.fromEntries(SETS.map((_, i) => [`card${i}`, st.cards[i] ? "已插卡" : "无卡"])),
  };
  return r;
}

const X = createExhibit({
  modes: MODES,
  state: { people: 120, hour: 14, cards: [true, false], filter: 20, cloud: true },
  view: { pos: [22, 14, 28], target: [-0.6, 4.6, 0] },
  inputs: [
    { type: "range", key: "people", label: "大堂人数", min: 0, max: 200, step: 10, unit: " 人", only: [1, 2, 3] },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）", only: [3] },
    { type: "range", key: "hour", label: "时间", min: 0, max: 23, unit: ":00", only: [4] },
    { type: "toggles", key: "cards", labels: ["2F 客房", "3F 客房"], on: "插卡", off: "拔卡", only: [5, 6, 7] },
    { type: "range", key: "filter", label: "滤网脏堵", min: 0, max: 100, step: 5, unit: " %", only: [8] },
  ],
  legend: ["供水", "回水", "送风", "冷凝水", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [0, 3.3, 6.6];
building(world, { floors: FLOORS.map((y) => ({ y })), roof: 9.9, b1: false });
[["1F · 大堂 / 空调机房", 0], ["2F · 客房", 3.3], ["3F · 客房", 6.6]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
// 1F 空调机房隔墙
block(world, [-1.2, 0, -3], [-1.05, 2.9, -0.6], MAT.wall);

// ---------- 组合式空调箱 ----------
const A = ahu(world, [-3.6, 0, -2.1]);
A.tagObj = tag(A.g, `组合式空调箱 <b data-screen="ahu"></b>`, [0, 2.1, 0], "tag tag-main");
focusable(A.g, { dir: [0.3, 0.4, 1], dist: 4.5, tag: A.tagObj });
// 送风管：送风段 → 上翻到吊顶 → 大堂两个散流器
duct(world, [[-1.5, 1.1, -2.1], [-0.6, 1.1, -2.1], [-0.6, 2.75, -2.1], [3.2, 2.75, -2.1]], [0.6, 0.4]);
const DIFF = [0.6, 2.4].map((x) => {
  block(world, [x - 0.3, 2.5, -2.4], [x + 0.3, 2.55, -1.8], MAT.dark);
  return airFlow([x, 2.5, -2.1], { width: 0.5, dir: [0, 0, 1], drop: 1.8 });
});
// 回风管：大堂 → 沿后墙 → 混合段
duct(world, [[3.2, 2.85, -2.73], [-5.9, 2.85, -2.73], [-5.9, 1.2, -2.73], [-5.9, 1.2, -2.1]], [0.5, 0.35], "#e7ebec");
// 大堂家具
for (const x of [0.2, 1.6]) (block(world, [x, 0, -0.6], [x + 1.0, 0.42, 0.2], MAT.fabric), block(world, [x, 0, -0.6], [x + 1.0, 0.8, -0.45], MAT.fabric));
block(world, [0.6, 0, 0.6], [2.2, 0.38, 1.3], MAT.wood);
block(world, [-0.6, 0, 1.6], [1.4, 1.05, 2.2], MAT.wood);
// 表冷段供回水（从管井来）
// 管井供回水立管：从地面（接冷源，略）一直上到 3F 支管；组空表冷段和客房风盘都从立管三通接出
pipe(world, [[4.3, 0, -2.8], [4.3, 6.6 + 2.72, -2.8]], 0.07, SUP);
pipe(world, [[4.5, 0, -1.9], [4.5, 6.6 + 2.6, -1.9]], 0.07, RET);
label(world, "供回水立管（接冷源）", [4.4, 1.6, -2.4], "tag tag-dim");
pipe(world, [A.coil.sup, [A.coil.sup[0], A.coil.sup[1], -0.9], [4.3, A.coil.sup[1], -0.9], [4.3, A.coil.sup[1], -2.8]], 0.07, SUP, { circuit: "ahu" });
pipe(world, [A.coil.ret, [A.coil.ret[0], A.coil.ret[1], -1.1], [4.5, A.coil.ret[1], -1.1], [4.5, A.coil.ret[1], -1.9]], 0.07, RET, { circuit: "ahu" });
tee(world, [4.3, A.coil.sup[1], -2.8], SUP, 0.07);
tee(world, [4.5, A.coil.ret[1], -1.9], RET, 0.07);
drainRiser(world, [4.85, -2.2], 6.6 + 2.48);
// 回风管上的温度 / CO2 传感器
{
  const g = piece("温度传感器");
  g.position.set(1.2, 2.85 - 0.25, -2.55);
  ductSensor(g, [0, 0, 0]);
  g.userData.tag = tag(g, `回风温度 / CO2 <b data-screen="co2"></b>`, [0, 0.35, 0]);
  focusable(g, { dir: [0.2, -0.2, 1], dist: 1.5, tag: g.userData.tag });
}
// 送风静压传感器（方案 3）
{
  const g = piece("压力传感器");
  g.position.set(2.6, 2.95, -2.1);
  ductSensor(g, [0, 0, 0], "#dfe3e5");
  g.userData.tag = tag(g, "送风静压", [0, 0.35, 0]);
}
// 大堂 F18G（方案 2：干接点控组空）
{
  const g = piece("F18G");
  g.position.set(-1.04, 1.3, -1.0);
  g.rotation.y = Math.PI / 2;
  g.userData.only = [2];
  g.add(X.product("F18G", 1.6));
  g.userData.tag = tag(g, `F18G <b data-screen="f18lobby"></b>`, [0, 0.32, 0.05]);
  focusable(g, { dir: [1, 0.1, 0.1], dist: 0.9, tag: g.userData.tag });
}
// 空调机房控制柜
const CAB = cabinet({ at: [-5.75, 0.5, 0.2], rotY: Math.PI / 2, w: 1.2, h: 1.4, d: 0.34, rails: [0.95, 0.45] });
[["FQ31", -0.4], ["FQ32", -0.28], ["FQ22", -0.16]].forEach(([n, x]) => din(CAB, n, [x, 0.9], { scale: 2.4, text: n, labelAt: [0, 0.32, 0.2] }));
din(CAB, "FQ23", [0.1, 0.9], { scale: 2.2, text: "FQ23", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ24", [0.38, 0.9], { scale: 2.2, text: "FQ24", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ12", [-0.2, 0.22], { scale: 2.2, text: `FQ12 <b data-screen="fq12"></b>`, labelAt: [0, 0.32, 0.25] });
pipe(world, [[-5.75, 0.5, 0.36], [-5.75, 0.03, 0.36], [-5.75, 0.03, -1.3]], 0.018, CABLE);

// ---------- 客房 ----------
const ROOMS = [3.3, 6.6].map((y, i) => {
  guestRoom(world, -3.2, y);
  const f = ceilingFcu(world, [2.45, y, -2.65], { slabUnder: 3.3 - 0.33 });
  f.air = airFlow(f.outlet);
  f.tagObj = tag(f.g, `${i + 2}F 风盘 <b data-screen="r${i}"></b>`, [0, 0.55, 0.4], "tag tag-main");
  focusable(f.g, { dir: [0.3, -0.25, 1], dist: 3, lift: -0.4, tag: f.tagObj });
  pipe(world, [f.drain, [3.15, y + 2.48, -2.7], [3.15, y + 2.48, -2.2], [4.85, y + 2.48, -2.2]], 0.025, DRAIN);
  tee(world, [4.3, y + 2.72, -2.8], SUP, 0.07);
  tee(world, [4.5, y + 2.6, -1.9], RET, 0.07);
  pipe(world, [f.supPort, [f.supPort[0] + 0.25, y + 2.72, f.supPort[2]], [f.supPort[0] + 0.25, y + 2.72, -2.8], [4.3, y + 2.72, -2.8]], 0.05, SUP, { circuit: `r${i}` });
  pipe(world, [f.retPort, [f.retPort[0] + 0.5, y + 2.6, f.retPort[2]], [f.retPort[0] + 0.5, y + 2.6, -1.9], [4.5, y + 2.6, -1.9]], 0.05, RET, { circuit: `r${i}` });
  // F18G 温控器
  const t = piece("F18G");
  t.position.set(1.5, y + 1.3, -2.99);
  t.userData.only = [5, 6, 7, 8];
  t.add(X.product("F18G", 1.6));
  t.userData.tag = tag(t, `F18G <b data-screen="r${i}"></b>`, [0, 0.32, 0.05]);
  focusable(t, { dir: [0.15, 0.1, 1], dist: 0.9, tag: t.userData.tag });
  // 门口取电开关（门卡）
  box(world, [0.09, 0.09, 0.02], [0.9, y + 1.25, -2.99], mat("#f1f1ee"));
  const card = box(world, [0.054, 0.085, 0.004], [0.9, y + 1.27, -2.975], mat("#2f7fe0"));
  tag(world, `门卡 <b data-screen="card${i}"></b>`, [0.9, y + 1.5, -2.95], "tag tag-dim");
  // 热量表（回水支管上，方案 7）
  const hm = piece("热量表");
  hm.add(inlineHeatMeter(world, [3.95, y + 2.6, -1.9], "x", 0.05));
  hm.userData.tag = tag(hm, `热量表 <b data-screen="hm${i}"></b>`, [0, 0.4, 0]);
  focusable(hm, { dir: [1, 0.4, 1], dist: 1.4, tag: hm.userData.tag });
  // 蓝牙温度计贴在送风口（方案 8）
  const bt = piece("蓝牙温度计");
  bt.position.set(2.45, y + 2.53, -2.0);
  const p = X.product("蓝牙温度计", 2.2);
  p.rotation.x = Math.PI / 2;
  bt.add(p);
  bt.userData.tag = tag(bt, `蓝牙温度计 · 出风 <b data-screen="out"></b>`, [0, -0.25, 0.2]);
  focusable(bt, { dir: [0.2, -0.5, 1], dist: 1.2, tag: bt.userData.tag });
  return { f, card };
});
// 楼层配电箱：4G 空开（方案 4）、E90A（方案 6、7）
const BOXC = cabinet({ at: [3.2, 3.3 + 1.0, -2.82], w: 0.7, h: 0.8, d: 0.25, plate: ["客房配电", "计量箱"], rails: [0.45] });
din(BOXC, "4G开关", [-0.18, 0.08], { scale: 2.6, text: `4G 空开 <b data-screen="sw"></b>`, labelAt: [0, 0.4, 0.25] });
din(BOXC, "E90A", [0.12, 0.42], { scale: 1.8, text: `E90A 运行时长 <b data-screen="e90"></b>`, labelAt: [0, -0.05, 0.25] });
pipe(world, [[3.2, 4.3, -2.66], [3.2, 3.33, -2.66], [2.0, 3.33, -2.66]], 0.012, CABLE);

// ---------- 动画 ----------
let wheel = 0;
onFrame((dt, r, st) => {
  wheel = ease(wheel, r.fan * 12, dt, 1.2);
  A.wheel.rotation.z += wheel * dt;
  DIFF.forEach((air) => air(dt, r.ahuOn));
  A.filter.material.color.setHSL(0.12, 0.45, 0.85 - (st.mode === 8 ? st.filter / 300 : 0));
  ROOMS.forEach(({ f, card }, i) => {
    const on = r.rooms[i];
    f.air(dt, on);
    f.led.material.emissiveIntensity = on ? 2 : 0;
    f.tagObj.element.classList.toggle("tag-alarm", r.dirty);
    card.visible = st.cards[i];
  });
});
// 运行时彩色、停止时灰黑；停机的组空 / 风盘支路（电动阀关）没有水流
X.flowing("ahu", (r) => r.ahuOn);
[0, 1].forEach((i) => X.flowing(`r${i}`, (r) => r.rooms[i]));
X.running(A.g, (r) => r.ahuOn);
ROOMS.forEach(({ f }, i) => X.running(f.g, (r) => r.rooms[i]));
X.start();
