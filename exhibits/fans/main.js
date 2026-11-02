// 场景 13：风机控制。地下室一组送风机 + 排风机，FQ24 变频控制，4G 开关做远程遥控/报警。
// 典型场景：地库通风、机房排风、楼道加压送风。
import { createExhibit } from "../../src/exhibit-kit.js";
import { M as MAT, CABLE, block, cyl, pipe, label, fanStack } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "变频调速控制", targets: ["B","C"], products: ["FQ24"], rule: "FQ24 按 CO₂ / 时间表控制风机转速；高峰期满速运行，低谷时降至 30% 额定频率" },
  { id: 2, name: "变频 + 远程遥控", targets: ["B","C","F"], products: ["FQ24", "4G开关"], rule: "4G 开关叠加远程开关控制；消防联动时 4G 开关强制满速，报警推送到运维手机" },
  { id: 3, name: "变频 + CO₂ 传感 + 远程遥控", targets: ["B","C"], products: ["FQ24", "4G温湿度", "4G开关"], rule: "4G 温湿度计测 CO₂，FQ24 按浓度自动调速；节假日实际 CO₂ 低，节能 30%~50%" },
  { id: 4, name: "变频 + 手动开关就地控制", targets: ["B","C"], products: ["FQ24"], rule: "FQ24 就地手动 / 自动双模，物业人员直接在盘面按键操作；变频器保护记录上传云端" },
];

const fmt = (v, d = 0) => v.toFixed(d);
function solve(st) {
  const co2High = st.co2 > 800;
  let freq = st.mode === 3 ? (co2High ? 50 : Math.max(15, 50 * (st.co2 - 400) / 400)) : st.freq;
  const pct = freq / 50;
  const kw = 5.5 * Math.pow(pct, 3); // 变频节能：功率∝转速³
  const saved = (5.5 - kw) / 5.5;
  return {
    freq, pct, kw, saved,
    flowSpeed: pct,
    stats: [
      ["运行频率", `${fmt(freq)} Hz`],
      ["功率", `${fmt(kw, 1)} kW`],
      ["比额定节能", `${fmt(saved * 100, 0)}%`],
    ],
    screens: {
      hz: `${fmt(freq)} Hz`,
      kw: `${fmt(kw, 1)} kW`,
      co2: `${st.co2} ppm`,
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { freq: 40, co2: 600 },
  view: { pos: [12, 8, 14], target: [0, 1.5, 0] },
  inputs: [
    { type: "range", key: "freq", label: "手动设定频率", min: 15, max: 50, unit: " Hz" },
    { type: "range", key: "co2", label: "CO₂ 浓度", min: 400, max: 1200, unit: " ppm" },
  ],
  legend: ["送风", "排风", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

// 机房底板（地下室地面）
block(world, [-5, -0.06, -3], [5, 0.08, 3], MAT.conc);
label(world, "B1 通风机房", [-4, 0.15, 2.5], "tag tag-floor");

// 送风机（左侧）
const supFan = fanStack(world, [-2.5, 0, 0], { w: 1.2, h: 0.9, d: 0.9 });
const supTag = tag(supFan.g, `送风机 <b data-screen="hz"></b>`, [0, 1.0, 0.5], "tag tag-main");
focusable(supFan.g, { dir: [0, 0.3, 1], dist: 2.5, tag: supTag });
// 送风管道
pipe(world, [[-2.5, 0.95, 0], [-2.5, 0.95, -2.5], [3.5, 0.95, -2.5]], 0.18, MAT.panel, { circuit: "sup" });
X.flowing("sup", (r) => r.pct > 0.1);

// 排风机（右侧）
const exhFan = fanStack(world, [2.5, 0, 0], { w: 1.2, h: 0.9, d: 0.9 });
const exhTag = tag(exhFan.g, `排风机 <b data-screen="hz"></b>`, [0, 1.0, 0.5], "tag tag-main");
focusable(exhFan.g, { dir: [0, 0.3, 1], dist: 2.5, tag: exhTag });
// 排风管道
pipe(world, [[2.5, 0.95, 0], [2.5, 0.95, -2.5], [-0.5, 0.95, -2.5]], 0.18, MAT.panel, { circuit: "exh" });
X.flowing("exh", (r) => r.pct > 0.1);

// 控制柜
const CAB = cabinet({ at: [0, 0.7, 1.5], w: 0.9, h: 1.2, d: 0.3, plate: ["风机", "控制柜"] });
din(CAB, "FQ24", [-0.15, 0.35], { scale: 2.6, text: `送风 FQ24 <b data-screen="hz"></b>` });
din(CAB, "FQ24", [0.2, 0.35], { scale: 2.6, text: `排风 FQ24` });

// 4G 开关 / CO₂ 仪表
const sw = piece("4G开关");
sw.position.set(0.8, 1.3, 1.52);
sw.add(X.product("4G开关", 2.2));
tag(sw, "4G 开关", [0, 0.3, 0]);

const co2 = piece("4G温湿度");
co2.position.set(-0.8, 1.3, 1.52);
co2.add(X.product("4G温湿度", 2.0));
const co2Tag = tag(co2, `CO₂ <b data-screen="co2"></b>`, [0, 0.32, 0]);
focusable(co2, { dir: [0, 0.3, 1], dist: 1.2, tag: co2Tag });

// 通讯线
pipe(world, [[0, 0.7, 1.5], [-2.5, 0.7, 1.5], [-2.5, 0.7, 0.5]], 0.008, CABLE);
pipe(world, [[0, 0.7, 1.5], [2.5, 0.7, 1.5], [2.5, 0.7, 0.5]], 0.008, CABLE);

X.running(supFan.g, (r) => r.pct > 0.1);
X.running(exhFan.g, (r) => r.pct > 0.1);
X.start();
