// 场景 08：能效检测。一个在用的老机房（B1 一台水冷主机、一台冷冻泵、一台冷却泵，屋面一台冷却塔），
// 不停机、不破管地加装采集设备：W01P 走 Modbus 读主机，E90 电压采集 + 电表（开口互感器）在配电柜里采电量，屋面 4G 温湿度计测室外；
// 方案 2 再在冷冻水总管上夹一台外夹式超声波热量表，直接测出冷量。
// 教学示意参数（典型“粗放运行”机房）：主机常开、泵和塔风机定频；冷冻泵 15 kW，冷却泵 18.5 kW，塔风机 7.5 kW；
// 主机 COP 在 60% 负荷、室外 32 ℃ 时约 4.6，室外每升 1 ℃ 约降 2%。高效机房常用的系统 COP 目标取 5.0。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, CABLE, building, chiller, pump, coolingTower, pipe, block, box, cyl, mat, label, ceilingFcu, tee } from "../../src/equipment.js";

const Q = 700, TARGET = 5.0;
const MODES = [
  { id: 1, name: "非侵入式安装，快速上云，出节能空间检测结果", targets: ["A","B","D"], products: ["W01P", "E90", "4G温湿度", "电表"], rule: "电量实测；冷量用主机自报的负载率估算（±15%）。一周数据就能出机房系统 COP 和节能空间的初步结论" },
  { id: 2, name: "非侵入式安装，增加热量采集，出能效评估和节能空间检测结果", targets: ["A","B","E"], products: ["W01P", "E90", "4G温湿度", "热量表", "电表"], rule: "冷冻水总管上加外夹式热量表，冷量也是实测（±5%）；能拆出主机、水泵、冷却塔各占多少电，评估结果可以直接做改造依据" },
];
const fmt = (v, d = 1) => v.toFixed(d);

function solve(st) {
  const lr = st.load / 100;
  const q = lr * Q;
  const chCop = 4.6 * (1 - 0.02 * (st.outdoor - 32)) * (1 - 0.6 * (lr - 0.6) ** 2);
  const chiller = q / chCop;
  const pumps = 15 + 18.5; // 定频常开
  const towers = 7.5;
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
        ["系统 COP", `${fmt(r.est, 2)}${r.measured ? "（实测）" : "（估算 ±15%）"}`],
        ["节能空间", `${fmt(r.space * 100, 0)}%`],
        r.measured ? ["电耗构成", `主机 ${share(r.chiller)} · 泵 ${share(r.pumps)} · 塔 ${share(r.towers)}`] : ["每月可省", `≈ ${fmt(r.kwh / 10000, 1)} 万 kWh`],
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
block(world, [-4.0, 0, -1.9], [-0.6, 0.15, -0.3], MAT.conc);
const CHL = chiller(world, [-2.3, 0.15, -1.1]);
CHL.tagObj = label(CHL.g, "水冷主机", [0, 1.9, 0], "tag tag-main");
focusable(CHL.g, { dir: [0.5, 0.4, 1], dist: 5, tag: CHL.tagObj });
const CH = [CHL];
const [CHW, CWP] = [[0.6, "冷冻泵"], [-2.4, "冷却泵"]].map(([z, name]) => {
  const p = pump(world, [2.4, 0, z], { length: 1.3 });
  label(p.g, name, [0, 0.85, 0], "tag tag-dim");
  return p;
});
const P = CHL.ports;
pipe(world, [P.evapOut, [-4.9, P.evapOut[1], P.evapOut[2]], [-4.9, 3.3, P.evapOut[2]], [-4.9, 3.3, -2.8], [4.3, 3.3, -2.8], [4.3, FLOORS[1] + 2.72, -2.8]], R, SUP);
pipe(world, [[4.3, FLOORS[1] + 2.6, -1.9], [4.3, CHW.inlet[1], -1.9], [3.4, CHW.inlet[1], -1.9], [3.4, CHW.inlet[1], CHW.inlet[2]], CHW.inlet], R, RET);
pipe(world, [CHW.outlet, [CHW.outlet[0], 2.2, CHW.outlet[2]], [-4.55, 2.2, CHW.outlet[2]], [-4.55, P.evapIn[1], CHW.outlet[2]], [-4.55, P.evapIn[1], P.evapIn[2]], P.evapIn], R, RET);
block(world, [-3.9, ROOF, -2.5], [-1.7, ROOF + 0.16, -0.3], MAT.conc);
const TOWER = coolingTower(world, [-2.8, ROOF + 0.16, -1.4]);
label(TOWER.g, "冷却塔", [0, 3.2, 0], "tag tag-dim");
const TOW = [TOWER];
const OY = TOWER.outlet[1];
pipe(world, [TOWER.outlet, [TOWER.outlet[0], OY, 0.3], [5.3, OY, 0.3], [5.3, OY, -2.4], [5.3, CWP.inlet[1], -2.4], CWP.inlet], R, COOL_S);
pipe(world, [P.condOut, [-5.4, P.condOut[1], P.condOut[2]], [-5.4, ROOF + 2.75, P.condOut[2]], [-5.4, ROOF + 2.75, TOWER.inlet[2]], [TOWER.inlet[0], ROOF + 2.75, TOWER.inlet[2]], TOWER.inlet], R, COOL_R);
pipe(world, [CWP.outlet, [CWP.outlet[0], 2.6, CWP.outlet[2]], [-4.2, 2.6, CWP.outlet[2]], [-4.2, P.condIn[1], CWP.outlet[2]], [-4.2, P.condIn[1], P.condIn[2]], P.condIn], R, COOL_S);
label(world, "（管路按示意简化）", [0.8, 3.1, 1.8], "tag tag-dim");

// 1F、2F 末端风机盘管：从管井立管三通接出
const AIR = FLOORS.map((y) => {
  const f = ceilingFcu(world, [2.45, y, -2.65]);
  f.led.material.emissiveIntensity = 2;
  pipe(world, [f.supPort, [3.25, f.supPort[1], f.supPort[2]], [3.25, y + 2.72, f.supPort[2]], [3.25, y + 2.72, -2.8], [4.3, y + 2.72, -2.8]], 0.05, SUP);
  pipe(world, [f.retPort, [3.5, f.retPort[1], f.retPort[2]], [3.5, y + 2.6, f.retPort[2]], [3.5, y + 2.6, -1.9], [4.3, y + 2.6, -1.9]], 0.05, RET);
  if (y < FLOORS[1]) (tee(world, [4.3, y + 2.72, -2.8], SUP, R), tee(world, [4.3, y + 2.6, -1.9], RET, R));
  return X.airFlow(f.outlet);
});

// ---------- 加装的采集设备 ----------
// 主机旁 4G 采集箱：W01P 走 Modbus 读 1#、2# 主机
const BOX = cabinet({ at: [-0.3, 0.9, -2.75], w: 0.6, h: 0.7, d: 0.4, plate: ["能效检测", "采集箱"] });
din(BOX, "W01P", [0, 0.12], { scale: 3, text: `W01P 读主机 <b data-screen="w01"></b>`, labelAt: [0, 0.42, 0.2] });
cyl(BOX.g, 0.012, 0.3, [0.2, 0.86, 0], MAT.dark, { segments: 8 });
// 采集箱 → 主机顶部电控箱：从柜顶出线，沿墙上到 1.95 m，再水平走到电控箱正上方，往下接入箱顶
CHL.ready.then(({ boxTop: [bx, by, bz] }) => pipe(world, [[-0.3, 1.6, -2.82], [-0.3, 1.95, -2.82], [bx, 1.95, -2.82], [bx, 1.95, bz], [bx, by, bz]], 0.015, CABLE));
// 配电柜：E90 电压采集、电表（开口互感器套在出线上）
const PDB = cabinet({ at: [-5.74, 0.15, 1.6], rotY: Math.PI / 2, w: 0.9, h: 1.9, d: 0.5, plate: ["机房配电", "动力柜"], rails: [1.45, 1.0] });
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
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}
// 冷冻水供水总管上的外夹式超声波热量表（方案 2）：两只换能器夹在管外 + 一只积算仪
{
  const g = piece("热量表");
  g.position.set(-4.9, 1.6, P.evapOut[2]);
  for (const dy of [-0.25, 0.25]) {
    cyl(g, R + 0.03, 0.08, [0, dy, 0], MAT.steel, { segments: 24 });
    const head = cyl(g, 0.04, 0.12, [0.15, dy, 0], MAT.dark, { segments: 16, axis: "x" });
    void head;
  }
  // 积算仪：用抱箍和支架固定在管子 +x 侧，正面朝 +x；两根信号线从换能器接到积算仪
  cyl(g, R + 0.02, 0.05, [0, 0, 0], MAT.steel, { segments: 24 });
  box(g, [0.1, 0.06, 0.08], [R + 0.07, 0, 0], MAT.steel);
  box(g, [0.1, 0.3, 0.22], [R + 0.17, 0, 0], mat("#f1f1ee", { rough: 0.5 }));
  box(g, [0.005, 0.09, 0.14], [R + 0.223, 0.06, 0], mat("#13181c", { emissive: "#0d3b24", emissiveIntensity: 1 }));
  for (const dy of [-0.25, 0.25]) pipe(g, [[0.21, dy, 0], [0.26, dy, 0], [0.26, Math.sign(dy) * 0.15, 0]], 0.008, CABLE); // 跟着热量表一起装卸
  g.userData.tag = tag(g, `外夹式热量表 · 冷量 <b data-screen="heat"></b>`, [0.3, 0.6, 0]);
  focusable(g, { dir: [1, 0.3, 0.6], dist: 2, tag: g.userData.tag });
}
// 检测报告牌
const rep = tag(world, `📈 检测结果 <b data-screen="rep"></b>`, [-0.3, 2.3, -2.4], "tag tag-main");
focusable(BOX.g, { dir: [0, 0.2, 1], dist: 1.6, tag: rep });

onFrame((dt) => {
  AIR.forEach((a) => a(dt, true));
  TOW.forEach((t) => (t.rotor.rotation.y += 10 * dt));
});
// 运行时彩色、停止时灰黑
X.running(CHL.g, () => true, { on: "#35b56e" });
[CHW, CWP].forEach((p) => X.running(p.g, () => true, { on: "#2f6fd8" }));
X.running(TOWER.g, () => true);
X.start();
