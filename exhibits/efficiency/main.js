// 场景 08：能效检测。一个在用的老机房（B1 两台水冷主机、两台冷冻泵、两台冷却泵，屋面两台冷却塔），
// 不停机、不破管地加装采集设备：W01P 走 Modbus 读主机，E90 电压采集 + 电表（开口互感器）在配电柜里采电量，屋面 4G 温湿度计测室外；
// 方案 2 再在冷冻水总管上夹一台外夹式超声波热量表，直接测出冷量。
// 教学示意参数（典型“粗放运行”机房）：两台主机常开、泵和塔风机定频；冷冻泵 15 kW × 2，冷却泵 18.5 kW × 2，塔风机 7.5 kW × 2；
// 主机 COP 在 60% 负荷、室外 32 ℃ 时约 4.6，室外每升 1 ℃ 约降 2%。高效机房常用的系统 COP 目标取 5.0。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, CABLE, building, chiller, pump, coolingTower, pipe, block, cyl, mat, label } from "../../src/equipment.js";

const Q = 1400, TARGET = 5.0;
const MODES = [
  { id: 1, name: "非侵入式安装，快速上云，出节能空间检测结果", products: ["W01P", "E90", "4G温湿度", "电表"], rule: "电量实测；冷量用主机自报的负载率估算（±15%）。一周数据就能出机房系统 COP 和节能空间的初步结论" },
  { id: 2, name: "非侵入式安装，增加热量采集，出能效评估和节能空间检测结果", products: ["W01P", "E90", "4G温湿度", "热量表", "电表"], rule: "冷冻水总管上加外夹式热量表，冷量也是实测（±5%）；能拆出主机、水泵、冷却塔各占多少电，评估结果可以直接做改造依据" },
];
const fmt = (v, d = 1) => v.toFixed(d);

function solve(st) {
  const lr = st.load / 100;
  const q = lr * Q;
  const chCop = 4.6 * (1 - 0.02 * (st.outdoor - 32)) * (1 - 0.6 * (lr - 0.6) ** 2);
  const chiller = q / chCop;
  const pumps = 2 * 15 + 2 * 18.5; // 定频常开
  const towers = 2 * 7.5;
  const total = chiller + pumps + towers;
  const cop = q / total;
  const measured = st.mode === 2;
  const est = measured ? cop : cop * (1 + 0.12 * Math.sin(st.load / 9)); // 估算值有偏差
  const space = clamp(1 - est / TARGET, 0, 0.6);
  return { lr, q, chCop, chiller, pumps, towers, total, cop, est, space, measured, kwh: total * 24 * 30 * space };
}

const X = createExhibit({
  modes: MODES,
  state: { load: 60, outdoor: 32 },
  view: { pos: [26, 19, 32], target: [-0.4, 6.6, -0.6] },
  inputs: [
    { type: "range", key: "load", label: "机房负荷率", min: 30, max: 100, step: 5, unit: " %" },
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
  ],
  legend: ["供水", "回水", "冷却水", "冷却回水", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    const share = (x) => `${fmt((x / r.total) * 100, 0)}%`;
    return {
      ...r,
      flowSpeed: 1,
      stats: [
        ["冷量", r.measured ? `${fmt(r.q, 0)} kW（热量表实测）` : `≈ ${fmt(r.q * (r.est / r.cop), 0)} kW（主机自报估算）`],
        ["机房总电功率", `${fmt(r.total, 0)} kW（实测）`],
        ["系统 COP", `${fmt(r.est, 2)}${r.measured ? "" : "（±15%）"}`],
        ["目标 COP", `${fmt(TARGET, 1)}`],
        ["节能空间", `${fmt(r.space * 100, 0)}%`],
        ["每月可省", `≈ ${fmt(r.kwh / 10000, 1)} 万 kWh`],
        ...(r.measured ? [["电耗构成", `主机 ${share(r.chiller)} · 水泵 ${share(r.pumps)} · 冷却塔 ${share(r.towers)}`]] : []),
      ],
      screens: {
        w01: `负载 ${fmt(r.lr * 100, 0)}%`,
        kw: `${fmt(r.total, 0)} kW`,
        v: "380 V",
        out: `${st.outdoor} ℃`,
        heat: `${fmt(r.q, 0)} kW`,
        rep: `系统 COP ${fmt(r.est, 2)} · 节能空间 ${fmt(r.space * 100, 0)}%`,
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, onFrame } = X;

const FLOORS = [4.25, 7.55];
const ROOF = 10.85;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF });
[["B1 · 制冷机房（在用）", 0], ["1F", FLOORS[0]], ["2F", FLOORS[1]], ["屋面 · 冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
const R = 0.11;

// 主机、泵
const CH = [-1.9, 0.4].map((z, i) => {
  block(world, [-4.0, 0, z - 0.8], [-0.6, 0.15, z + 0.8], MAT.conc);
  const c = chiller(world, [-2.3, 0.15, z]);
  c.tagObj = label(c.g, `${i + 1}# 主机`, [0, 1.9, 0], "tag tag-main");
  focusable(c.g, { dir: [0.5, 0.4, 1], dist: 5, tag: c.tagObj });
  return c;
});
const PUMPS = [-2.4, -1.4, -0.2, 0.8].map((z, i) => {
  const p = pump(world, [2.4, 0, z], { length: 1.3 });
  label(p.g, i < 2 ? `冷冻泵 ${i + 1}#` : `冷却泵 ${i - 1}#`, [0, 0.85, 0], "tag tag-dim");
  return p;
});
// 冷冻水总管：主机出水 → 供水立管；回水立管 → 冷冻泵 → 主机进水（简化走向）
pipe(world, [CH[0].ports.evapOut, [-4.9, CH[0].ports.evapOut[1], CH[0].ports.evapOut[2]], [-4.9, 3.3, CH[0].ports.evapOut[2]], [-4.9, 3.3, -2.8], [4.3, 3.3, -2.8], [4.3, FLOORS[1] + 1, -2.8]], R, SUP);
pipe(world, [[4.3, FLOORS[1] + 1, -1.9], [4.3, PUMPS[0].inlet[1], -1.9], [3.4, PUMPS[0].inlet[1], -1.9], [3.4, PUMPS[0].inlet[1], -2.4], PUMPS[0].inlet], R, RET);
pipe(world, [PUMPS[0].outlet, [PUMPS[0].outlet[0], 2.2, PUMPS[0].outlet[2]], [-4.55, 2.2, PUMPS[0].outlet[2]], [-4.55, CH[0].ports.evapIn[1], PUMPS[0].outlet[2]], [-4.55, CH[0].ports.evapIn[1], CH[0].ports.evapIn[2]], CH[0].ports.evapIn], R, RET);
// 冷却水：塔 → 冷却泵 → 主机冷凝器 → 塔
const TOW = [-2.6, 0.2].map((x, i) => {
  block(world, [x - 1.1, ROOF, -2.5], [x + 1.1, ROOF + 0.16, -0.3], MAT.conc);
  const t = coolingTower(world, [x, ROOF + 0.16, -1.4]);
  label(t.g, `${i + 1}# 冷却塔`, [0, 3.2, 0], "tag tag-dim");
  return t;
});
pipe(world, [TOW[1].outlet, [TOW[1].outlet[0], TOW[1].outlet[1], 0.3], [5.3, TOW[1].outlet[1], 0.3], [5.3, PUMPS[2].inlet[1], 0.3], [3.4, PUMPS[2].inlet[1], 0.3], [3.4, PUMPS[2].inlet[1], -0.2], PUMPS[2].inlet], R, COOL_S);
pipe(world, [CH[1].ports.condOut, [-5.4, CH[1].ports.condOut[1], CH[1].ports.condOut[2]], [-5.4, ROOF + 2.75, CH[1].ports.condOut[2]], [-5.4, ROOF + 2.75, TOW[0].inlet[2]], TOW[0].inlet], R, COOL_R);
pipe(world, [PUMPS[2].outlet, [PUMPS[2].outlet[0], 2.6, PUMPS[2].outlet[2]], [-4.2, 2.6, PUMPS[2].outlet[2]], [-4.2, CH[1].ports.condIn[1], PUMPS[2].outlet[2]], [-4.2, CH[1].ports.condIn[1], CH[1].ports.condIn[2]], CH[1].ports.condIn], R, COOL_S);
label(world, "（管路按示意简化）", [0.8, 3.1, 1.8], "tag tag-dim");

// ---------- 加装的采集设备 ----------
// 主机旁 4G 采集箱：W01P 走 Modbus 读 1#、2# 主机
const BOX = cabinet({ at: [-0.3, 0.9, -2.82], w: 0.6, h: 0.7, d: 0.25, plate: ["能效检测", "采集箱"] });
din(BOX, "W01P", [0, 0.12], { scale: 3, text: `W01P 读主机 <b data-screen="w01"></b>`, labelAt: [0, 0.42, 0.2] });
cyl(BOX.g, 0.012, 0.3, [0.2, 0.86, 0], MAT.dark, { segments: 8 });
pipe(world, [[-0.3, 0.9, -2.68], [-0.3, 0.6, -2.68], [-0.7, 0.6, -2.4]], 0.012, CABLE);
// 配电柜：E90 电压采集、电表（开口互感器套在出线上）
const PDB = cabinet({ at: [-5.8, 0.15, 1.6], rotY: Math.PI / 2, w: 0.9, h: 1.9, d: 0.5, plate: ["机房配电", "动力柜"], rails: [1.45, 1.0] });
for (let i = 0; i < 6; i++) cyl(PDB.inside, 0.02, 0.9, [-0.3 + i * 0.12, 0.5, 0.06], mat("#2b2f33"), { segments: 10 }); // 出线电缆
for (let i = 0; i < 6; i++) cyl(PDB.inside, 0.045, 0.05, [-0.3 + i * 0.12, 0.7, 0.06], mat("#f2f2ef"), { segments: 16 }); // 开口互感器
din(PDB, "E90", [-0.15, 1.42], { scale: 2.4, text: `E90 电压采集 <b data-screen="v"></b>`, labelAt: [0, 0.36, 0.2] });
din(PDB, "电表", [0.25, 0.95], { scale: 2.2, text: `电表 · 机房总功率 <b data-screen="kw"></b>`, labelAt: [0, 0.4, 0.2] });
// 屋面 4G 温湿度
{
  const g = piece("4G温湿度");
  g.position.set(3.6, ROOF, 1.2);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  g.userData.tag = tag(g, `4G 温湿度 · 室外 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}
// 冷冻水供水总管上的外夹式超声波热量表（方案 2）：两只换能器夹在管外 + 一只积算仪
{
  const g = piece("热量表");
  g.position.set(-4.9, 1.6, CH[0].ports.evapOut[2]);
  for (const dy of [-0.25, 0.25]) {
    cyl(g, R + 0.03, 0.08, [0, dy, 0], MAT.steel, { segments: 24 });
    const head = cyl(g, 0.04, 0.12, [0.15, dy, 0], MAT.dark, { segments: 16, axis: "x" });
    void head;
  }
  const meter = X.product("热量表", 1.6);
  meter.position.set(0.55, -0.4, 0);
  g.add(meter);
  g.userData.tag = tag(g, `外夹式热量表 · 冷量 <b data-screen="heat"></b>`, [0.3, 0.6, 0]);
  focusable(g, { dir: [1, 0.3, 0.6], dist: 2, tag: g.userData.tag });
}
// 检测报告牌
const rep = tag(world, `📈 检测结果 <b data-screen="rep"></b>`, [-0.3, 2.3, -2.4], "tag tag-main");
focusable(BOX.g, { dir: [0, 0.2, 1], dist: 1.6, tag: rep });

onFrame((dt) => {
  TOW.forEach((t) => (t.rotor.rotation.y += 10 * dt));
});
X.start();
