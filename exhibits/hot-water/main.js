// 场景 14：生活热水系统。空气源热泵热水机组 + 储热水箱 + 两台循环泵。
// W01P 在场景中代替 W03G（热水专用型号），FQ31 代替 FQ51（热水泵变频），FQ23 做温度采集。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, block, cyl, pump, pipe, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "热水机组 + 温控循环", targets: ["B","C","E","F"], products: ["W03G", "FQ51", "4G温湿度"], rule: "W03G 读热泵机组 Modbus，FQ51 控制循环泵变频，保持管网热水 ≥ 55 ℃；过热自动降频节电" },
  { id: 2, name: "机组 + 循环 + 温度采集", targets: ["B","C","E","F"], products: ["W03G", "FQ51", "FQ23S", "4G温湿度"], rule: "FQ23S 分采进出水和储箱三点温度，云端核算供热量和机组 COP，为改造决策提供依据" },
  { id: 3, name: "机组 + 远程开关控制", targets: ["B","C","E","F"], products: ["W03G", "FQ51", "4G开关", "4G温湿度"], rule: "4G 开关叠加远程强制开关机；无人值守机房远程运维，高温报警自动推送" },
];

const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const supplyT = 60;
  const returnT = supplyT - st.delta;
  const pumpHz = clamp(20 + st.users * 0.4, 25, 50);
  const heaterOn = returnT < 52;
  const cop = 3.8 * (1 - 0.015 * Math.max(0, 30 - st.outdoor));
  const heaterKw = heaterOn ? st.users * 0.05 * 4.2 * st.delta / 3.6 / cop : 0;
  return {
    supplyT, returnT, pumpHz, heaterOn, heaterKw,
    flowSpeed: 0.8,
    stats: [
      ["供水温度", `${fmt(supplyT)} ℃`],
      ["回水温度", `${fmt(returnT)} ℃`],
      ["热泵功率", heaterOn ? `${fmt(heaterKw, 1)} kW` : "关机"],
    ],
    screens: {
      sup: `${fmt(supplyT)} ℃`,
      ret: `${fmt(returnT)} ℃`,
      hz: `${fmt(pumpHz)} Hz`,
      gw: "W03G 在线",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 20, users: 30, delta: 8 },
  view: { pos: [12, 9, 15], target: [0, 2.0, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: -5, max: 35, unit: " ℃" },
    { type: "range", key: "users", label: "用水人数", min: 5, max: 80, step: 5, unit: " 人" },
    { type: "range", key: "delta", label: "供回水温差", min: 4, max: 15, unit: " ℃" },
  ],
  legend: ["热水供水", "热水回水", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

// 地面
block(world, [-6, -0.06, -3.5], [6, 0.08, 3.5], MAT.conc);
label(world, "热水机房", [-4.8, 0.15, 2.8], "tag tag-floor");

// 热泵热水机组（左侧）
const heater = piece("W01P");
heater.position.set(-3.5, 0, -1.0);
block(heater, [0, 0.9, 0], [1.5, 1.8, 0.8], MAT.steel);
block(heater, [0.1, 1.72, 0.35], [1.4, 1.86, 0.5], MAT.panel);
cyl(heater, 0.55, 0.35, [0, 1.95, 0], MAT.steel);
const htTag = tag(heater, "空气源热泵机组", [0, 2.35, 0.55], "tag tag-main");
focusable(heater, { dir: [0.2, 0.2, 1], dist: 3.0, tag: htTag });
X.running(heater, (r) => r.heaterOn);

// 储热水箱（竖式，中间位置）
const tank = piece("4G温湿度");
tank.position.set(0.8, 0, -1.0);
cyl(tank, 0.62, 2.8, [0, 1.4, 0], MAT.steel);
cyl(tank, 0.64, 0.12, [0, 2.82, 0], MAT.steel);
const tnkTag = tag(tank, `储热水箱 <b data-screen="sup"></b>`, [0, 3.1, 0.7]);
focusable(tank, { dir: [0, 0.2, 1], dist: 2.5, tag: tnkTag });

// 两台循环泵（右侧）
[-0.45, 0.45].forEach((z, i) => {
  const p = pump(world, [3.6, 0, z]);
  const pTag = tag(p.g, `${i + 1}# 循环泵 <b data-screen="hz"></b>`, [0, 0.65, 0.5]);
  focusable(p.g, { dir: [0, 0.3, 1], dist: 1.4, tag: pTag });
  X.running(p.g, () => true);
});

// 热水供回水管
pipe(world, [[-2.75, 1.5, -1.0], [0.8, 1.5, -1.0], [3.6, 1.5, -0.45], [5.0, 1.5, -0.45]], 0.06, SUP, { circuit: "hw" });
pipe(world, [[5.0, 1.2, -0.45], [3.6, 1.2, -0.45], [0.8, 1.2, -1.0], [-2.75, 1.2, -1.0]], 0.05, RET, { circuit: "hwr" });
X.flowing("hw", () => true);
X.flowing("hwr", () => true);

// 控制柜（W01P 代 W03G，FQ31 代 FQ51，FQ23 代 FQ23S）
const CAB = cabinet({ at: [2.0, 0.7, 1.8], w: 1.1, h: 1.3, d: 0.3, plate: ["热水机房", "控制柜"] });
din(CAB, "W01P", [-0.22, 0.55], { scale: 2.6, text: `W03G 热水网关 <b data-screen="gw"></b>`, labelAt: [0, 0.35, 0.25] });
din(CAB, "FQ31", [0.18, 0.55], { scale: 2.8, text: `FQ51 变频泵 <b data-screen="hz"></b>` });
din(CAB, "FQ23", [-0.22, 0.1], { scale: 2.8, text: `FQ23S 温度 <b data-screen="ret"></b>` });

// 4G 温湿度计（机房环境）
const th = piece("4G温湿度");
th.position.set(-1.2, 1.5, 1.9);
th.add(X.product("4G温湿度", 2.0));
tag(th, "4G 温湿度计", [0, 0.32, 0]);

// 方案 3：4G 开关
const sw = piece("4G开关");
sw.position.set(3.2, 1.3, 1.82);
sw.add(X.product("4G开关", 2.2));
tag(sw, "4G 开关", [0, 0.3, 0]);

// 通讯线
pipe(world, [[2.0, 0.7, 1.8], [-3.5, 0.7, 1.8], [-3.5, 0.7, -0.5]], 0.008, CABLE);
pipe(world, [[2.0, 0.7, 1.8], [3.6, 0.7, 1.8], [3.6, 0.7, 0.0]], 0.008, CABLE);

X.start();
