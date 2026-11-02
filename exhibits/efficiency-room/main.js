// 场景 09：高效机房改造/搭建。B1 水冷机房：一台主机、两台变频冷冻泵、两台变频冷却泵、两台冷却塔。
// E51 做群控策略（加减机、变频优化、冷却塔联控），W01P 读主机 Modbus，FQ11 做精密控制，FQ31 变频泵，电表和温压传感器采集。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, CABLE, building, chiller, pump, coolingTower, pipe, block, cyl, box, label, tee } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "E51 群控 + W01P 读主机 + FQ11 精密控制", targets: ["A","B","D"], products: ["W01G", "E51", "FQ11", "FQ31", "电表", "温度传感器", "压力传感器"], rule: "E51 统筹主机、水泵、冷却塔联动策略：负荷低时降频或切机，冷却塔风机随冷却水温自动调速；W01P 读主机参数做保护连锁" },
];

const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const lr = st.load / 100;
  const Q = 700 * lr; // kW 冷量
  const chillerCop = 5.2 * (1 - 0.02 * (st.outdoor - 28)) * (1 - 0.5 * (lr - 0.8) ** 2);
  const chillerKw = Q / chillerCop;
  const pumpHz = clamp(25 + lr * 25, 25, 50); // 变频泵
  const pumpKw = 2 * (15 * (pumpHz / 50) ** 3) + 2 * (18.5 * (pumpHz / 50) ** 3);
  const towerHz = clamp(20 + (st.outdoor - 20) * 1.5, 20, 50);
  const towerKw = 2 * 7.5 * (towerHz / 50) ** 3;
  const total = chillerKw + pumpKw + towerKw;
  const cop = Q / total;
  const saving = clamp(1 - cop / 3.2, 0, 0.6); // 比定频基准节能
  return {
    lr, Q, chillerCop, chillerKw, pumpHz, towerHz, total, cop, saving,
    flowSpeed: lr,
    stats: [
      ["系统 COP", `${fmt(cop, 2)}`],
      ["主机 COP", `${fmt(chillerCop, 2)}`],
      ["比定频基准节能", `${fmt(saving * 100, 0)}%`],
    ],
    screens: {
      w01: `负载 ${fmt(lr * 100, 0)}%`,
      hz: `${fmt(pumpHz, 0)} Hz`,
      cop: `COP ${fmt(cop, 2)}`,
      twr: `${fmt(towerHz, 0)} Hz`,
      e51: st.load < 60 ? "策略：降频" : "策略：满负荷",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { load: 70, outdoor: 30 },
  view: { pos: [28, 20, 34], target: [-0.5, 5.0, -0.5] },
  inputs: [
    { type: "range", key: "load", label: "冷负荷率", min: 30, max: 100, step: 5, unit: " %" },
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
  ],
  legend: ["冷冻水供水", "冷冻水回水", "冷却水", "冷却回水", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

const B1 = -4.5;
const ROOF = 4.5;

// 楼板
block(world, [-12, B1 - 0.15, -6], [12, B1, 6], MAT.conc);
block(world, [-12, -0.15, -6], [12, 0, 6], MAT.conc);
label(world, "B1 机房", [-8, B1 + 0.3, 4.5], "tag tag-floor");
label(world, "屋面", [-8, ROOF + 0.3, 4.5], "tag tag-floor");

// 水冷主机（B1）
const CH = chiller(world, [0, B1, 0]);
const chTag = tag(CH.g, `水冷主机 <b data-screen="w01"></b>`, [0, 1.5, 1.5], "tag tag-main");
focusable(CH.g, { dir: [0.3, 0.3, 1], dist: 4.0, tag: chTag });
X.running(CH.g, (r) => r.lr > 0.1);

// 冷冻泵（B1，主机旁）
[-1.2, 1.2].forEach((x, i) => {
  const p = pump(world, [x - 6.5, B1, 1.8]);
  const pTag = tag(p.g, `${i + 1}# 冷冻泵 <b data-screen="hz"></b>`, [0, 0.7, 0.6]);
  focusable(p.g, { dir: [0, 0.3, 1], dist: 1.4, tag: pTag });
  X.running(p.g, (r) => r.lr > 0);
});

// 冷却泵（B1）
[-1.2, 1.2].forEach((x, i) => {
  const p = pump(world, [x + 6.5, B1, 1.8]);
  tag(p.g, `${i + 1}# 冷却泵`, [0, 0.7, 0.6]);
  X.running(p.g, (r) => r.lr > 0);
});

// 冷冻水管（主机 → 泵 → 用户侧）
pipe(world, [[-3.5, B1 + 0.8, 1.2], [-6.5, B1 + 0.8, 1.2], [-9.0, B1 + 0.8, 1.2]], 0.08, SUP, { circuit: "chs" });
pipe(world, [[-9.0, B1 + 0.6, 1.2], [-6.5, B1 + 0.6, 1.2], [-3.5, B1 + 0.6, 1.2]], 0.07, RET, { circuit: "chr" });
X.flowing("chs", (r) => r.lr > 0.1);
X.flowing("chr", (r) => r.lr > 0.1);

// 冷却水管（主机 ↔ 屋面冷却塔）
pipe(world, [[3.5, B1 + 0.8, 1.2], [6.5, B1 + 0.8, 1.2], [6.5, ROOF + 0.5, 1.2]], 0.08, COOL_S, { circuit: "twrs" });
pipe(world, [[6.5, ROOF + 0.3, 1.2], [6.5, B1 + 0.6, 1.2], [3.5, B1 + 0.6, 1.2]], 0.07, COOL_R, { circuit: "twrr" });
X.flowing("twrs", (r) => r.lr > 0.1);
X.flowing("twrr", (r) => r.lr > 0.1);

// 屋面冷却塔（两台）
[-2.0, 2.0].forEach((x, i) => {
  const t = coolingTower(world, [x + 6.5, ROOF, 0]);
  const tTag = tag(t.g, `${i + 1}# 冷却塔 <b data-screen="twr"></b>`, [0, 2.5, 0.8], "tag tag-main");
  focusable(t.g, { dir: [0.2, 0.3, 1], dist: 3.0, tag: tTag });
  X.running(t.g, (r) => r.lr > 0.1);
});

// 控制柜（B1 侧墙）
const CAB = cabinet({ at: [-9.0, B1 + 0.8, -2.0], w: 1.4, h: 1.8, d: 0.4, plate: ["高效机房", "群控柜"] });
// E51 群控主机（顶部，有 din-rail）
const e51 = piece("E51");
e51.position.set(-9.0, B1 + 0.85, -2.2);
e51.add(X.product("E51", 2.8));
const e51Tag = tag(e51, `E51 群控策略 <b data-screen="e51"></b>`, [0, 0.42, 0.22]);
focusable(e51, { dir: [0.1, 0.2, 1], dist: 1.4, tag: e51Tag });
// W01P（主机网关）
din(CAB, "W01P", [-0.35, 1.1], { scale: 2.5, text: `W01G 主机网关 <b data-screen="w01"></b>`, labelAt: [0, 0.32, 0.25] });
// FQ11 精密控制
din(CAB, "FQ11", [0.05, 1.1], { scale: 2.4, text: "FQ11 精密控制" });
// FQ31 变频泵
din(CAB, "FQ31", [-0.35, 0.55], { scale: 2.6, text: `FQ31 泵变频 <b data-screen="hz"></b>` });
// 电表
din(CAB, "电表", [0.1, 0.55], { scale: 2.6, text: "电表" });

// 温压传感器（冷冻水供回水管）
[[-5.5, B1 + 0.95, 1.5], [-5.5, B1 + 0.75, 1.5]].forEach(([x, y, z], i) => {
  cyl(world, 0.025, 0.1, [x, y, z], MAT.steel);
  tag(world, i === 0 ? "供水温度传感器" : "回水温度传感器", [x, y + 0.22, z + 0.15], "tag tag-dim");
});

// 通讯线（柜 → 主机 → 泵 → 冷却塔）
pipe(world, [[-9.0, B1 + 0.5, -2.0], [0, B1 + 0.5, -2.0], [0, B1 + 0.5, 1.2]], 0.008, CABLE);
pipe(world, [[-9.0, B1 + 0.5, -2.0], [-6.5, B1 + 0.5, -2.0], [-6.5, B1 + 0.5, 1.8]], 0.008, CABLE);
pipe(world, [[-9.0, B1 + 0.5, -2.0], [-9.0, ROOF + 0.5, -2.0], [6.5, ROOF + 0.5, -2.0], [6.5, ROOF + 0.5, 0]], 0.008, CABLE);

X.start();
