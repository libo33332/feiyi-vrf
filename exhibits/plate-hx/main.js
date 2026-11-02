// 场景 15：板式换热器。一次侧市政供热 / 锅炉，二次侧末端供暖，板换做热量转换和隔离。
// W01P 代 W03G 网关，FQ23 代 FQ23S 做温度压力采集，4G 温湿度计做室外温度补偿。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, block, cyl, pump, pipe, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "供热量监测 + 换热效率分析", targets: ["B","C"], products: ["W03G", "FQ51", "4G温湿度"], rule: "W03G 读调节阀、泵频；FQ51 控制二次侧泵变频，按室外温度曲线调节供水温度" },
  { id: 2, name: "两侧温压四点采集", targets: ["B","C"], products: ["W03G", "FQ51", "FQ23S", "4G温湿度"], rule: "FQ23S 采集一次侧进出水温度和二次侧进出水温度；计算换热效率，判断结垢或堵塞" },
];

const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const primIn = 80 - clamp((30 - st.outdoor) * 0.5, 0, 20); // 一次侧进水温度
  const eff = 0.88 * (1 - st.fouling / 100 * 0.3); // 换热效率（结垢降低）
  const secOut = 45 + (primIn - 80) * eff; // 二次侧出水
  const secIn = secOut - st.delta;
  const primOut = primIn - (secOut - secIn) / eff;
  const q = st.delta * 4.2 * st.flow / 3600;
  return {
    primIn, primOut, secOut, secIn, q, eff,
    flowSpeed: 0.9,
    stats: [
      ["一次侧进水", `${fmt(primIn)} ℃`],
      ["二次侧出水", `${fmt(secOut)} ℃`],
      ["换热效率", `${fmt(eff * 100, 0)}%`],
    ],
    screens: {
      p1: `${fmt(primIn)} ℃`,
      p2: `${fmt(primOut)} ℃`,
      s1: `${fmt(secOut)} ℃`,
      s2: `${fmt(secIn)} ℃`,
      gw: "W03G 在线",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 0, delta: 10, flow: 20, fouling: 0 },
  view: { pos: [12, 9, 14], target: [0, 1.8, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: -10, max: 20, unit: " ℃" },
    { type: "range", key: "delta", label: "二次侧温差", min: 5, max: 20, unit: " ℃" },
    { type: "range", key: "fouling", label: "结垢程度", min: 0, max: 100, unit: " %" },
  ],
  legend: ["一次侧供热", "二次侧供暖", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

// 地面
block(world, [-5.5, -0.06, -3.25], [5.5, 0.08, 3.25], MAT.conc);
label(world, "换热站机房", [-4.5, 0.15, 2.5], "tag tag-floor");

// 板式换热器本体（中央）
const hx = piece("W01P");
hx.position.set(0, 0, -0.5);
block(hx, [0, 1.05, 0], [0.25, 2.1, 0.7], MAT.steel);  // 板片主体（扁薄高）
block(hx, [-0.13, 1.05, 0], [0.1, 2.1, 0.7], MAT.panel);
block(hx, [0.10, 1.05, 0], [0.16, 2.1, 0.7], MAT.panel);
const hxTag = tag(hx, "板式换热器", [0, 2.3, 0.5], "tag tag-main");
focusable(hx, { dir: [0, 0.2, 1], dist: 2.5, tag: hxTag });

// 一次侧循环泵（左）
const pp = pump(world, [-3.0, 0, -0.5]);
const ppTag = tag(pp.g, `一次侧泵 <b data-screen="p1"></b>`, [0, 0.65, 0.5]);
focusable(pp.g, { dir: [0.2, 0.3, 1], dist: 1.5, tag: ppTag });
X.running(pp.g, () => true);

// 二次侧循环泵（右）
const sp = pump(world, [3.0, 0, -0.5]);
const spTag = tag(sp.g, `二次侧泵 <b data-screen="s1"></b>`, [0, 0.65, 0.5]);
focusable(sp.g, { dir: [0.2, 0.3, 1], dist: 1.5, tag: spTag });
X.running(sp.g, () => true);

// 一次侧管路（进出板换上方）
pipe(world, [[-5.5, 1.8, -0.5], [-3.0, 1.8, -0.5], [-0.13, 1.8, -0.5]], 0.07, SUP, { circuit: "p1" });
pipe(world, [[-0.13, 1.3, -0.5], [-3.0, 1.3, -0.5], [-5.5, 1.3, -0.5]], 0.06, RET, { circuit: "p2" });
X.flowing("p1", () => true);
X.flowing("p2", () => true);

// 二次侧管路
pipe(world, [[0.13, 1.8, -0.5], [3.0, 1.8, -0.5], [5.5, 1.8, -0.5]], 0.06, MAT.HEAT_S ?? SUP, { circuit: "s1" });
pipe(world, [[5.5, 1.3, -0.5], [3.0, 1.3, -0.5], [0.13, 1.3, -0.5]], 0.055, MAT.HEAT_R ?? RET, { circuit: "s2" });
X.flowing("s1", () => true);
X.flowing("s2", () => true);

// 一次侧进出水温度传感器（对称）
[-0.25, -5.0].forEach((x, i) => {
  cyl(world, 0.025, 0.08, [x, 1.55, -0.5], MAT.steel);
  tag(world, i === 0 ? `一次出水 <b data-screen="p2"></b>` : `一次进水 <b data-screen="p1"></b>`, [x, 1.78, -0.15]);
});
// 二次侧进出水温度传感器
[0.25, 5.0].forEach((x, i) => {
  cyl(world, 0.025, 0.08, [x, 1.55, -0.5], MAT.steel);
  tag(world, i === 0 ? `二次出水 <b data-screen="s1"></b>` : `二次回水 <b data-screen="s2"></b>`, [x, 1.78, -0.15]);
});

// 控制柜
const CAB = cabinet({ at: [1.5, 0.7, 1.8], w: 1.0, h: 1.2, d: 0.3, plate: ["换热站", "控制柜"] });
din(CAB, "W01P", [-0.2, 0.5], { scale: 2.6, text: `W03G 换热网关 <b data-screen="gw"></b>`, labelAt: [0, 0.35, 0.25] });
din(CAB, "FQ31", [0.18, 0.5], { scale: 2.8, text: "FQ51 泵变频" });
din(CAB, "FQ23", [-0.2, 0.05], { scale: 2.8, text: "FQ23S 温度采集" });

// 室外温度补偿
const th = piece("4G温湿度");
th.position.set(-1.2, 1.5, 1.9);
th.add(X.product("4G温湿度", 2.0));
tag(th, "室外 4G 温湿度", [0, 0.32, 0]);

// 通讯线
pipe(world, [[1.5, 0.7, 1.8], [-3.0, 0.7, 1.8], [-3.0, 0.7, -0.1]], 0.008, CABLE);
pipe(world, [[1.5, 0.7, 1.8], [3.0, 0.7, 1.8], [3.0, 0.7, -0.1]], 0.008, CABLE);
pipe(world, [[1.5, 0.7, 1.8], [0, 0.7, 1.8], [0, 0.7, 0.1]], 0.008, CABLE);

X.start();
