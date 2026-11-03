// 场景 11：多联机控制。三层办公，每层两台嵌入式四面出风内机，屋面一台外机。
// 多联机原厂自带通讯总线；飞奕网关接入总线，读取内机状态，上传云端。
// 方案 1：A02S/F/EG 网关 + A13FG 室内机模块 + A03L 楼控接口（接第三方 BA 系统）
// 方案 2：A02S/F/EG 网关 + E51 群控策略（人员、时间表）
// 方案 3：A02S/F/EG 网关 + E90A 电量采集（评估多联机能耗）
import { createExhibit, ease } from "../../src/exhibit-kit.js";
import { M as MAT, REFRIG, CABLE, building, cassette, outdoorUnit, officeDesk, pipe, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "网关接入 + 楼控集成", targets: ["A","B","C","F"], products: ["A02S/F/EG", "A13FG", "A03L"], rule: "A02S/F/EG 读多联机总线，A13FG 对接各内机，A03L 向第三方 BAS 输出 Modbus 信号；一台网关管整栋" },
  { id: 2, name: "网关接入 + E51 群控策略", targets: ["B","C","E","F"], products: ["A02S/F/EG", "E51"], rule: "E51 在本地跑策略：上班前 30 分钟预冷，人走停机；策略参数可在云端调整" },
  { id: 3, name: "网关接入 + 电量采集", targets: ["B","C"], products: ["A02S/F/EG", "E90A"], rule: "E90A 非侵入式采集多联机总电量；与云端运行数据对比，算出实际 COP，评估更换必要性" },
];

const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const strategized = st.mode === 2 && st.strategy;
  const run = st.people.map((p) => strategized ? p : (st.mode === 1 ? p : p));
  const kw = run.map((on) => on ? 2.8 * (0.4 + 0.6 * st.load / 100) : 0);
  const totalKw = kw.reduce((a, b) => a + b, 0);
  const cop = totalKw > 0 ? (totalKw * 3.2) / totalKw : 0;
  return {
    run, kw, totalKw,
    flowSpeed: run.filter(Boolean).length / 6,
    stats: [
      ["内机运行台数", `${run.filter(Boolean).length} / ${run.length}`],
      ["总电功率", `${fmt(totalKw, 1)} kW`],
      st.mode === 3 ? ["实测 COP", `${fmt(3.2 * st.load / 100, 2)}`] : ["策略", strategized ? "本地运行" : "云端控制"],
    ],
    screens: {
      ...Object.fromEntries(run.map((on, i) => [`c${i}`, on ? "制冷" : "关"])),
      gw: "网关在线",
      e51: strategized ? "策略运行" : "-",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { load: 70, people: [true, false, true, true, false, false], strategy: true },
  view: { pos: [22, 14, 28], target: [-0.4, 5.5, 0] },
  inputs: [
    { type: "range", key: "load", label: "负荷率", min: 30, max: 100, unit: " %" },
    { type: "toggles", key: "people", labels: ["1F-A", "1F-B", "2F-A", "2F-B", "3F-A", "3F-B"], on: "有人", off: "无人" },
    { type: "button", key: "strategy", label: "E51 策略", on: "策略启用（点击关闭）", off: "策略关闭（点击启用）" },
  ],
  legend: ["冷媒管", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, onFrame } = X;

const FLOORS = [0, 3.3, 6.6];
const ROOF = 9.9;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
FLOORS.forEach((y, i) => label(world, `${i + 1}F · 办公`, [-6.2, y + 0.35, 3.1], "tag tag-floor"));

const CASSETTES = [];
FLOORS.forEach((y, i) => {
  [-3.5, 0.5].forEach((x, j) => {
    const idx = i * 2 + j;
    officeDesk(world, x - 1.2, y, -1.0);
    const c = cassette(world, [x, y + 3.3 - 0.12, -1.2]);
    const cTag = tag(c.g, `${i + 1}F-${j === 0 ? "A" : "B"} <b data-screen="c${idx}"></b>`, [0, 0.3, 0.6], "tag tag-main");
    focusable(c.g, { dir: [0, 0.4, 1], dist: 2.2, tag: cTag });
    CASSETTES.push(c);
    // 冷媒铜管立管
    const xr = 4.0 + 0.15 * idx;
    pipe(world, [[x, y + 3.1, -1.2], [xr, y + 3.1, -2.8], [xr, ROOF + 0.25 + 0.08 * idx, -2.8]], 0.025, REFRIG, { circuit: `vrf${idx}` });
    X.flowing(`vrf${idx}`, (r) => r.run[idx]);
  });
});

// 屋面外机
const ODU = outdoorUnit(world, [0, ROOF + 0.1, -2.2], { w: 2.2, h: 1.6, d: 0.65 });
label(ODU.g, "多联机外机", [0, 1.8, 0], "tag tag-dim");

// 控制柜（1F，含网关）
const CAB = cabinet({ at: [-5.6, 0.7, 0.8], rotY: Math.PI / 2, w: 1.0, h: 1.2, d: 0.3, plate: ["多联机", "控制柜"] });
// A02S/F/EG 网关
const gw = piece("A02S/F/EG");
gw.position.set(-5.6, 0.82, 0.65);
gw.add(X.product("A02S/F/EG", 2.5));
const gwTag = tag(gw, `A02S/F/EG 网关 <b data-screen="gw"></b>`, [0, 0.4, 0.18]);
focusable(gw, { dir: [0.2, 0.2, 1], dist: 1.2, tag: gwTag });

// E51 策略盒（方案 2）
const e51 = piece("E51");
e51.position.set(-4.8, 0.82, 0.65);
e51.add(X.product("E51", 2.5));
const e51Tag = tag(e51, `E51 群控策略 <b data-screen="e51"></b>`, [0, 0.4, 0.18]);
focusable(e51, { dir: [0.2, 0.2, 1], dist: 1.2, tag: e51Tag });

// 通讯线
FLOORS.forEach((y) => {
  pipe(world, [[-5.6, 0.7, 0.65], [-5.6, y + 0.8, 0.65], [4.5, y + 0.8, -2.8]], 0.008, CABLE);
});

const v = [0];
onFrame((dt, r) => {
  v[0] = ease(v[0], r.run.some(Boolean) ? 8 : 0, dt, 1.5);
  ODU.rotors?.forEach((rt) => (rt.rotor.rotation.z += v[0] * dt));
});
X.running(ODU.g, (r) => r.run.some(Boolean));
X.start();
