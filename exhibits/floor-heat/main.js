// 场景 16：地暖系统。两层住宅，每层一组分集水器，每路一个电动温控阀，W01G 代 W03G 做控制网关，
// FQ23 代 FQ23S 做室内温度采集，4G 开关做远程开关控制，4G 温湿度计测室外温度。
import { createExhibit, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, block, cyl, pipe, label, building } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "温控阀分区控制", targets: ["B","C","E","F"], products: ["W03G", "FQ23S", "4G温湿度"], rule: "W03G 读各房间温度，按设定值控制温控阀开度；分房间独立控温，无人房间关阀节能" },
  { id: 2, name: "分区控制 + 远程操作", targets: ["B","C","E","F"], products: ["W03G", "FQ23S", "4G温湿度", "4G开关"], rule: "4G 开关叠加整层一键开关，回家前预热；与天气预报联动，室外升温时自动降低供水温度" },
  { id: 3, name: "分区 + 循环泵变频", targets: ["B","C","E","F"], products: ["W03G", "FQ23S", "FQ51", "4G温湿度"], rule: "FQ51 控制地暖循环泵变频；按区域阀门开度自动调整泵速，压差稳定，温控阀寿命延长" },
];

const fmt = (v, d = 1) => v.toFixed(d);
function solve(st) {
  const zones = st.rooms;
  const on = zones.filter(Boolean).length;
  const supT = 45 + (10 - st.outdoor) * 1.2; // 室外越冷供水越热
  const totalKw = on * 1.8 * clamp((supT - 20) / 25, 0.2, 1.2);
  return {
    zones, on, supT, totalKw,
    flowSpeed: on > 0 ? 0.6 : 0,
    stats: [
      ["开启分区", `${on} / ${zones.length}`],
      ["供水温度", `${fmt(supT)} ℃`],
      ["地暖热功率", `${fmt(totalKw, 1)} kW`],
    ],
    screens: {
      ...Object.fromEntries(zones.map((v, i) => [`z${i}`, v ? "开 " + fmt(supT) + "℃" : "关"])),
      sup: `${fmt(supT)} ℃`,
      gw: "W03G 在线",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 5, rooms: [true, false, true, false, true, false] },
  view: { pos: [22, 14, 26], target: [0, 3.0, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: -10, max: 20, unit: " ℃" },
    { type: "toggles", key: "rooms", labels: ["客厅", "卧室", "书房", "客卧", "主卧2", "卫生间"], on: "开暖", off: "关暖" },
  ],
  legend: ["地暖供水", "地暖回水", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable } = X;

const FLOORS = [0, 3.0];
const ROOF = 6.0;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
FLOORS.forEach((y, i) => label(world, `${i + 1}F · 住宅`, [-6.0, y + 0.35, 3.0], "tag tag-floor"));

// 每层分集水器 + 各路地暖盘管
FLOORS.forEach((y, fi) => {
  const zones = [0, 1, 2].map((j) => fi * 3 + j);

  // 分集水器本体（墙边）
  const mani = piece("W01G");
  mani.position.set(-4.5, y + 0.85, -2.6);
  block(mani, [0, 0, 0], [0.9, 0.12, 0.12], MAT.steel);  // 供水分集水器
  block(mani, [0, -0.18, 0], [0.9, 0.12, 0.12], MAT.steel);  // 回水分集水器
  zones.forEach((_, k) => {
    cyl(mani, 0.03, 0.2, [-0.3 + k * 0.3, 0.1, 0], MAT.steel);  // 各路温控阀
  });
  const maniTag = tag(mani, `${fi + 1}F 分集水器 <b data-screen="sup"></b>`, [0, 0.35, 0.25]);
  focusable(mani, { dir: [0, 0.2, 1], dist: 1.6, tag: maniTag });

  // 各路地暖示意管（嵌入楼板，y+0.03 贴地面）
  zones.forEach((zi, k) => {
    const x = -3.5 + k * 2.0;
    const mx = -4.5 - 0.3 + k * 0.3;
    pipe(world, [
      [mx, y + 0.85, -2.6],   // 从供水分集水器向下
      [mx, y + 0.03, -2.6],   // 落到地面
      [x,  y + 0.03, -2.6],   // 横穿到分区
      [x,  y + 0.03,  2.0],   // 纵向盘绕
      [mx, y + 0.03,  2.0],   // 横向返回
      [mx, y + 0.67, -2.6],   // 升回回水分集水器
    ], 0.02, SUP, { circuit: `z${zi}` });
    X.flowing(`z${zi}`, (r) => r.zones[zi]);
    tag(world, `${["客厅", "卧室", "书房", "客卧", "主卧2", "卫生间"][zi]} <b data-screen="z${zi}"></b>`, [x, y + 0.45, 0]);
  });

  // 立管（供回水）
  pipe(world, [[-4.5, y + 0.91, -2.6], [-4.5, y + 3.0, -2.6]], 0.045, SUP);
  pipe(world, [[-4.5, y + 0.73, -2.6], [-4.5, y + 3.0, -2.66]], 0.04, RET);
});

// 控制柜（W01G 代 W03G，FQ23 代 FQ23S）
const CAB = cabinet({ at: [3.0, 0.7, 0.5], w: 1.0, h: 1.2, d: 0.3, plate: ["地暖", "控制柜"] });
din(CAB, "W01G", [-0.2, 0.5], { scale: 2.6, text: `W03G 地暖网关 <b data-screen="gw"></b>`, labelAt: [0, 0.35, 0.25] });
din(CAB, "FQ23", [0.18, 0.5], { scale: 2.8, text: "FQ23S 温度采集" });

// 室外温度计
const th = piece("4G温湿度");
th.position.set(-1.0, 1.5, 1.0);
th.add(X.product("4G温湿度", 2.0));
tag(th, "室外 4G 温湿度", [0, 0.32, 0]);

// 4G 开关
const sw = piece("4G开关");
sw.position.set(4.2, 1.35, 0.52);
sw.add(X.product("4G开关", 2.2));
tag(sw, "4G 开关", [0, 0.3, 0]);

// 通讯线
pipe(world, [[3.0, 0.7, 0.5], [-4.5, 0.7, 0.5], [-4.5, 0.7, -2.5]], 0.008, CABLE);
pipe(world, [[3.0, 0.7, 0.5], [-4.5, 0.7 + 3.0, 0.5], [-4.5, 0.7 + 3.0, -2.5]], 0.008, CABLE);

X.start();
