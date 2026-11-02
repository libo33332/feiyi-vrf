// 场景 17：集水坑。地下室一个集水坑，两台排水泵互备，FQ24 采集液位传感器、控制泵启停。
// 方案 1：FQ24 单机控制；方案 2：FQ24 + 4G 开关远程遥控、报警推送。
import { createExhibit } from "../../src/exhibit-kit.js";
import { M as MAT, CABLE, block, cyl, pipe, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "液位联动排水泵", targets: ["B","F"], products: ["FQ24"], rule: "FQ24 读液位传感器，高水位自动启泵，低水位停泵；两台泵自动轮换，互为备用" },
  { id: 2, name: "液位联动 + 远程报警", targets: ["B","F"], products: ["FQ24", "4G开关"], rule: "高水位同时触发 4G 开关推送报警短信；运维人员可远程确认并手动强启泵" },
];

function solve(st) {
  const lvl = st.level / 100;
  const pumpOn = lvl > 0.75 || st.forceRun;
  const alarm = lvl > 0.90;
  return {
    pumpOn, alarm, lvl,
    flowSpeed: pumpOn ? 1.2 : 0,
    stats: [
      ["液位", `${st.level}%`],
      ["排水泵", pumpOn ? "运行" : "待机"],
      ["报警状态", alarm ? "高水位报警" : "正常"],
    ],
    screens: {
      lvl: `${st.level}%`,
      pump: pumpOn ? "运行" : "待机",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { level: 50, forceRun: false },
  view: { pos: [10, 10, 16], target: [0, -1.5, 0] },
  inputs: [
    { type: "range", key: "level", label: "液位", min: 0, max: 100, unit: " %" },
    { type: "button", key: "forceRun", label: "远程强启", on: "强制运行中", off: "自动模式" },
  ],
  legend: ["排水管", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

// 集水坑坑体（B1 地下室）
const PIT_W = 2.4, PIT_D = 1.8, PIT_H = 1.6;
// 地板
block(world, [-PIT_W / 2 - 1, -PIT_H - 0.12, -PIT_D / 2 - 1], [PIT_W / 2 + 1, -PIT_H, PIT_D / 2 + 1], MAT.conc);
// 坑壁（左右）
[-PIT_W / 2 - 0.06, PIT_W / 2].forEach((x) =>
  block(world, [x, -PIT_H, -PIT_D / 2 - 0.12], [x + 0.12, 0, PIT_D / 2 + 0.12], MAT.conc)
);
// 坑壁（前后）
[-PIT_D / 2 - 0.06, PIT_D / 2].forEach((z) =>
  block(world, [-PIT_W / 2, -PIT_H, z], [PIT_W / 2, 0, z + 0.12], MAT.conc)
);
// 液位传感器（坑内侧）
const sensorTag = tag(world, `液位传感器 <b data-screen="lvl"></b>`, [0, 0.3, 0]);
const sens = piece("FQ24");
sens.position.set(-0.8, -0.5, 0.9);
cyl(sens, 0.04, 0.7, [0, 0, 0], MAT.steel);
focusable(sens, { dir: [0, 0.3, 1], dist: 1.5, tag: sensorTag });

// 两台排水泵
[-0.5, 0.5].forEach((x, i) => {
  const p = piece("FQ24");
  p.position.set(x, -PIT_H + 0.15, 0);
  // 泵壳
  cyl(p, 0.18, 0.28, [0, 0, 0], MAT.steel);
  // 泵电机
  cyl(p, 0.11, 0.22, [0, 0.28, 0], MAT.dark);
  const pTag = tag(p, `${i + 1}# 排水泵 <b data-screen="pump"></b>`, [0, 0.6, 0]);
  focusable(p, { dir: [0, 0.3, 1], dist: 1.2, tag: pTag });
  // 排水管（向上出坑）
  pipe(world, [[x, -PIT_H + 0.43, 0], [x, 0.8, 0], [2.0, 0.8, 0]], 0.06, MAT.steel, { circuit: `drain${i}` });
  X.flowing(`drain${i}`, (r) => r.pumpOn);
});

// 控制柜（坑边）
const CAB = cabinet({ at: [1.5, 0.7, 0.8], w: 0.6, h: 0.8, d: 0.25, plate: ["集水坑", "控制柜"] });
din(CAB, "FQ24", [0, 0.18], { scale: 2.8, text: `FQ24 变频控制器 <b data-screen="pump"></b>` });
// 方案 2 增加 4G 开关
const sw = piece("4G开关");
sw.position.set(1.82, 1.3, 0.82);
sw.add(X.product("4G开关", 2.2));
const swTag = tag(sw, "4G 开关", [0, 0.3, 0]);
focusable(sw, { dir: [0.3, 0.2, 1], dist: 0.8, tag: swTag });

// 通讯线：柜 → 泵
[-0.5, 0.5].forEach((x) =>
  pipe(world, [[1.5, 0.3, 0.8], [1.5, -0.1, 0.8], [x, -0.1, 0.8], [x, -PIT_H + 0.43, 0]], 0.008, CABLE)
);
// 坑边标签
label(world, "B1 集水坑", [-1.2, 0.15, -0.8], "tag tag-floor");

X.start();
